-- The owner's helper fills in Kitchens (1 Jan 2027, evening). The owner: "I don't want to do anything manually. I approve you to do everything
-- by yourself ... you should be able to do it just like [the assistant's]." Two kinds of key, both only ever stored as a hash:
--   'fill'   the helper the owner works with: may send the meals of a Kitchen (eat-in gift_put without a video) and make a 'bring' key
--   'bring'  the owner's assistant: may bring the before and after video, and the meals, for the people named in it, and nothing else
-- A key ends by itself. It reads nothing about anybody: no meals, no profile, no account. What a person deleted stays deleted only until
-- something new is sent. Needs kitchen_gifts_20270101.sql. Service role only. Safe to run twice.
create table if not exists public.kitchen_keys (
  hash text primary key check (hash ~ '^[0-9a-f]{64}$'), kind text not null check (kind in ('fill','bring')), who jsonb not null default '[]'::jsonb check (pg_column_size(who) <= 4000),
  uses int not null default 0, created_at timestamptz not null default now(), expires_at timestamptz not null);
alter table public.kitchen_keys enable row level security;
revoke all on table public.kitchen_keys from public, anon, authenticated;
grant select, insert, update, delete on table public.kitchen_keys to service_role;
-- -> {kind, who, by} | null; at most 200 uses
create or replace function public.kitchen_key(p_hash text) returns jsonb language plpgsql security definer set search_path = '' as $f$
declare r public.kitchen_keys%rowtype;
begin
  update public.kitchen_keys k set uses = k.uses + 1 where k.hash = p_hash and k.expires_at > now() and k.uses < 200 returning * into r; if not found then return null; end if;
  return jsonb_build_object('kind', r.kind, 'who', r.who, 'by', (select a.user_id from public.app_admins a order by a.user_id limit 1));
end $f$;
-- a 'bring' key for a week: who = [{uid, name, video: true, meals: true}]
create or replace function public.kitchen_key_bring(p_hash text, p_who jsonb) returns boolean language plpgsql security definer set search_path = '' as $f$
begin
  if p_hash !~ '^[0-9a-f]{64}$' or jsonb_typeof(p_who) <> 'array' or jsonb_array_length(p_who) not between 1 and 10 then return false; end if;
  insert into public.kitchen_keys (hash, kind, who, expires_at) values (p_hash, 'bring', p_who, now() + interval '7 days') on conflict (hash) do nothing; return found;
end $f$;
-- a video that has arrived goes into the person's Kitchen, whatever the phone has taken already; the note goes out with it -> {old} | null
create or replace function public.kitchen_gift_video(p_by uuid, p_uid uuid, p_video text) returns jsonb language plpgsql security definer set search_path = '' as $f$
declare o text;
begin
  if p_video !~ ('^' || p_uid::text || '/kitchen/[0-9a-f-]{36}\.mp4$') or not exists (select 1 from auth.users u where u.id = p_uid) or not exists (select 1 from public.app_admins a where a.user_id = p_by) then return null; end if;
  select g.video into o from public.kitchen_gifts g where g.uid = p_uid for update;
  insert into public.kitchen_gifts as g (uid, by_uid, video, note, ready_at) values (p_uid, p_by, p_video, true, now())
    on conflict (uid) do update set video = p_video, note = true, ready_at = now(), taken_at = null, pushed_at = case when g.video = p_video then g.pushed_at end;
  return jsonb_build_object('old', case when o is distinct from p_video then o end);
end $f$;
-- meals only: the helper's way in. The video that is there stays
create or replace function public.kitchen_gift_meals(p_by uuid, p_uid uuid, p_heard jsonb, p_note boolean) returns jsonb language plpgsql security definer set search_path = '' as $f$
begin
  if p_heard is null or jsonb_typeof(p_heard) <> 'object' then return null; end if; return public.kitchen_gift_put(p_by, p_uid, p_heard, false, p_note);
end $f$;
do $g$ declare f text; begin
  foreach f in array array['kitchen_key(text)','kitchen_key_bring(text,jsonb)','kitchen_gift_video(uuid,uuid,text)','kitchen_gift_meals(uuid,uuid,jsonb,boolean)'] loop
    execute 'revoke all on function public.' || f || ' from public, anon, authenticated'; execute 'grant execute on function public.' || f || ' to service_role';
  end loop; end $g$;
do $c$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then perform cron.schedule('kitchen-keys-old', '27 3 * * *', 'delete from public.kitchen_keys where expires_at < now()'); end if;
end $c$;
-- today's helper key, for two days (the key itself is 256 random bits and was never written down here)
insert into public.kitchen_keys (hash, kind, expires_at) select 'ec5420147c99965529d428a8c675adac1dce1fd4cb39f26f6652c4afe4968476', 'fill', '2027-01-03 18:00+00' where '2027-01-03 18:00+00'::timestamptz > now() on conflict (hash) do nothing;
select 'kitchen helper ok' as done, has_function_privilege('authenticated', 'public.kitchen_key(text)', 'execute') as open_to_phones, (select count(*) from public.kitchen_keys) as keys;
