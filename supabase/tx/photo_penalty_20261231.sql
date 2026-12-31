-- 31 Dec 2026: the same meal posted twice. The owner: "he gets a penalty. Send him a notification that he gets a penalty, and he gets
-- 100 points deducted, and he has to remove the image to get his points back" and "just the admin can do that" (from Report message).
--   penalty_give(message)   the app owner only: 100 XP off for one posted meal photo, once per photo; asks n1-push for the notification
--   penalty_back(message)   the app owner only: taken back, the XP return
--   penalty_state(message)  the app owner only: is there one on this photo?
--   my_penalties()          a signed-in person reads their own, and the phone books them in its XP ledger (photo-penalty.js)
--   trigger on messages     the photo is deleted, by whoever: the penalty ends by itself
-- profiles.xp follows at once, so the Ranking is right before that phone opens the app again; the phone then writes its own total, which
-- is the same number. Nothing here says anything to anybody but the person and the owner. Safe to run twice.
create table if not exists public.photo_penalties (
  message_id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  amt int not null default 100 check (amt between 1 and 500),
  pic text not null default '',
  created_at timestamptz not null default now(),
  lifted_at timestamptz,
  pushed_at timestamptz
);
create index if not exists photo_penalties_user on public.photo_penalties (user_id, created_at desc);
alter table public.photo_penalties enable row level security;
revoke all on public.photo_penalties from public, anon, authenticated;
grant all on public.photo_penalties to service_role;

-- the number on the shared list. profiles_fairplay() stamps updated_at ("last seen") on every write by a signed-in person; this write is
-- not that person being here, so it goes as the server's own.
create or replace function public.penalty_xp(p_user uuid, p_by int) returns void
language plpgsql security definer set search_path = '' as $$
declare was text := coalesce(current_setting('request.jwt.claim.role', true), '');
begin
  perform set_config('request.jwt.claim.role', 'service_role', true);
  update public.profiles p set xp = greatest(0, coalesce(p.xp, 0) + p_by) where p.id = p_user;
  perform set_config('request.jwt.claim.role', was, true);
end $$;
revoke all on function public.penalty_xp(uuid, int) from public, anon, authenticated;

create or replace function public.penalty_give(p_msg text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare m record; r public.photo_penalties;
begin
  if auth.uid() is null or not public.is_app_owner() then raise exception 'owner only' using errcode = '42501'; end if;
  select x.id::text as id, x.user_id, x.body::text as body into m from public.messages x where x.id::text = p_msg;
  if not found then return jsonb_build_object('ok', false, 'why', 'gone'); end if;
  if left(coalesce(m.body, ''), 2) <> (U&'\+01F37D' || ' ') then return jsonb_build_object('ok', false, 'why', 'photo'); end if;
  if m.user_id is null or m.user_id = auth.uid() or not exists (select 1 from auth.users u where u.id = m.user_id) then
    return jsonb_build_object('ok', false, 'why', 'who');
  end if;
  insert into public.photo_penalties as t (message_id, user_id, pic)
    values (m.id, m.user_id, split_part(split_part(m.body, ' ', 2), '#', 1))
    on conflict (message_id) do update set created_at = now(), lifted_at = null, pushed_at = null where t.lifted_at is not null
    returning t.* into r;
  if r.message_id is null then return jsonb_build_object('ok', true, 'on', true, 'new', false); end if;
  perform public.penalty_xp(r.user_id, -r.amt);
  begin
    perform net.http_post(url := 'https://vnfwmifmsfecascwaody.supabase.co/functions/v1/n1-push',
      headers := '{"Content-Type":"application/json"}'::jsonb, body := '{"a":"penalty"}'::jsonb, timeout_milliseconds := 20000);
  exception when others then null;   -- the 5-minute cron sends it
  end;
  return jsonb_build_object('ok', true, 'on', true, 'new', true);
end $$;

create or replace function public.penalty_back(p_msg text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r public.photo_penalties;
begin
  if auth.uid() is null or not public.is_app_owner() then raise exception 'owner only' using errcode = '42501'; end if;
  update public.photo_penalties t set lifted_at = now() where t.message_id = p_msg and t.lifted_at is null returning t.* into r;
  if r.message_id is not null then perform public.penalty_xp(r.user_id, r.amt); end if;
  return jsonb_build_object('ok', true, 'on', false);
end $$;

create or replace function public.penalty_state(p_msg text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null or not public.is_app_owner() then raise exception 'owner only' using errcode = '42501'; end if;
  return exists (select 1 from public.photo_penalties t where t.message_id = p_msg and t.lifted_at is null);
end $$;

create or replace function public.my_penalties() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', t.message_id, 'amt', t.amt, 'pic', t.pic,
    'at', floor(extract(epoch from t.created_at) * 1000), 'back', floor(extract(epoch from t.lifted_at) * 1000)) order by t.created_at), '[]'::jsonb)
  from (select * from public.photo_penalties p where p.user_id = auth.uid() order by p.created_at desc limit 50) t;
$$;

create or replace function public.photo_penalty_end() returns trigger
language plpgsql security definer set search_path = '' as $$
declare r public.photo_penalties;
begin
  begin   -- everything inside: deleting a post must never fail because of this
    update public.photo_penalties t set lifted_at = now() where t.message_id = old.id::text and t.lifted_at is null returning t.* into r;
    if r.message_id is not null then perform public.penalty_xp(r.user_id, r.amt); end if;
  exception when others then null;
  end;
  return null;
end $$;
drop trigger if exists photo_penalty_end on public.messages;
create trigger photo_penalty_end after delete on public.messages for each row execute function public.photo_penalty_end();

revoke all on function public.penalty_give(text), public.penalty_back(text), public.penalty_state(text), public.my_penalties(), public.photo_penalty_end() from public, anon;
grant execute on function public.penalty_give(text), public.penalty_back(text), public.penalty_state(text), public.my_penalties() to authenticated;
notify pgrst, 'reload schema';
