-- 1 Jan 2027: "Not a meal". The owner, about photos of one food after the other: "He wants to get points for the pictures to rank up. We need
-- to fix that", and yes to a button only for him in Report message that turns such a photo into a snack.
--   snack_give(message)   the app owner only: the posted meal photo counts as a snack (messages.meal gets snack: true), nobody is notified
--   snack_back(message)   the app owner only: it is a meal again, its details are as they were
--   snack_state(message)  the app owner only: is it one now?
--   my_snacks()           a signed-in person reads their own, each with the other meal photos around that day; the phone works out what the
--                         photo had paid more than a snack does and corrects its one XP ledger (photo-penalty.js)
-- The photo stays. Deleting it changes nothing here. Comes after photo_penalty_20261231.sql. Safe to run twice.
create or replace function public.lowi_meal_detail_ok(j jsonb) returns boolean
language sql immutable parallel safe set search_path = pg_catalog as $$
  select j is null or (
    jsonb_typeof(j) = 'object'
    and octet_length(j::text) <= 4096
    and not exists (select 1 from jsonb_object_keys(j) k
      where k not in ('v','name','lvl','bs','net','drink','verdict','rule','low','note','energy','items','total','snack'))
    and (not (j ? 'snack') or jsonb_typeof(j->'snack') = 'boolean')
    and (not (j ? 'energy') or (
      jsonb_typeof(j->'energy') = 'object'
      and not exists (select 1 from jsonb_each(j->'energy') e
        where e.key not in ('rule','name','portion') or jsonb_typeof(e.value) <> 'string')))
    and (not (j ? 'items') or (
      jsonb_typeof(j->'items') = 'array' and jsonb_array_length(j->'items') <= 8
      and not exists (select 1 from jsonb_array_elements(j->'items') e
        where jsonb_typeof(e) <> 'object'
           or exists (select 1 from jsonb_object_keys(e) k where k not in ('name','portion','v')))))
    and (not (j ? 'total') or (
      jsonb_typeof(j->'total') = 'object'
      and not exists (select 1 from jsonb_each(j->'total') t
        where t.key not in ('kcal','carbs','protein','fiber','sugar','fat') or jsonb_typeof(t.value) <> 'number')))
  )
$$;

create table if not exists public.photo_snacks (
  message_id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  meal jsonb,                       -- the details as they were, for the way back
  lvl text not null default '',
  posted_at timestamptz not null,
  created_at timestamptz not null default now(),
  lifted_at timestamptz
);
create index if not exists photo_snacks_user on public.photo_snacks (user_id, created_at desc);
alter table public.photo_snacks enable row level security;
revoke all on public.photo_snacks from public, anon, authenticated;
grant all on public.photo_snacks to service_role;

create or replace function public.snack_give(p_msg text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare m record; r public.photo_snacks;
begin
  if auth.uid() is null or not public.is_app_owner() then raise exception 'owner only' using errcode = '42501'; end if;
  select x.id::text as id, x.user_id, x.body::text as body, x.meal::jsonb as meal, x.created_at into m from public.messages x where x.id::text = p_msg;
  if not found then return jsonb_build_object('ok', false, 'why', 'gone'); end if;
  if left(coalesce(m.body, ''), 2) <> (U&'\+01F37D' || ' ') then return jsonb_build_object('ok', false, 'why', 'photo'); end if;
  if m.user_id is null or not exists (select 1 from auth.users u where u.id = m.user_id) then return jsonb_build_object('ok', false, 'why', 'who'); end if;
  insert into public.photo_snacks as t (message_id, user_id, meal, lvl, posted_at)
    values (m.id, m.user_id, m.meal, coalesce(substring(m.body from '#l=([a-z]{2,6})'), ''), m.created_at)
    on conflict (message_id) do update set created_at = now(), lifted_at = null where t.lifted_at is not null
    returning t.* into r;
  if r.message_id is not null then
    update public.messages x set meal = coalesce(x.meal::jsonb, '{"v":1}'::jsonb) || '{"snack":true}'::jsonb where x.id::text = p_msg;
  end if;
  return jsonb_build_object('ok', true, 'on', true, 'new', r.message_id is not null);
end $$;

create or replace function public.snack_back(p_msg text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r public.photo_snacks;
begin
  if auth.uid() is null or not public.is_app_owner() then raise exception 'owner only' using errcode = '42501'; end if;
  update public.photo_snacks t set lifted_at = now() where t.message_id = p_msg and t.lifted_at is null returning t.* into r;
  if r.message_id is not null then update public.messages x set meal = r.meal where x.id::text = p_msg; end if;
  return jsonb_build_object('ok', true, 'on', false);
end $$;

create or replace function public.snack_state(p_msg text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null or not public.is_app_owner() then raise exception 'owner only' using errcode = '42501'; end if;
  return exists (select 1 from public.photo_snacks t where t.message_id = p_msg and t.lifted_at is null);
end $$;

create or replace function public.my_snacks() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', t.message_id, 'meal', t.meal, 'lvl', t.lvl,
    'posted', floor(extract(epoch from t.posted_at) * 1000), 'at', floor(extract(epoch from t.created_at) * 1000), 'back', floor(extract(epoch from t.lifted_at) * 1000),
    'rest', (select coalesce(jsonb_agg(jsonb_build_object('at', floor(extract(epoch from o.created_at) * 1000), 'meal', o.meal,
        'lvl', coalesce(substring(o.body::text from '#l=([a-z]{2,6})'), ''), 'src', split_part(split_part(o.body::text, ' ', 2), '#', 1))), '[]'::jsonb)
      from (select * from public.messages x where x.user_id = t.user_id and x.id::text <> t.message_id and left(x.body::text, 2) = (U&'\+01F37D' || ' ')
        and x.created_at between t.posted_at - interval '24 hours' and t.posted_at + interval '24 hours'
        and not exists (select 1 from public.photo_snacks s where s.message_id = x.id::text and s.lifted_at is null)
        order by x.created_at desc limit 40) o)) order by t.created_at), '[]'::jsonb)
  from (select * from public.photo_snacks p where p.user_id = auth.uid() order by p.created_at desc limit 40) t;
$$;

revoke all on function public.snack_give(text), public.snack_back(text), public.snack_state(text), public.my_snacks() from public, anon;
grant execute on function public.snack_give(text), public.snack_back(text), public.snack_state(text), public.my_snacks() to authenticated;
notify pgrst, 'reload schema';
select 'snack key accepted ' || public.lowi_meal_detail_ok('{"v":1,"snack":true}'::jsonb) || ', other keys refused ' || (not public.lowi_meal_detail_ok('{"v":1,"weight":80}'::jsonb))
  || ', closed to visitors ' || not has_function_privilege('anon', 'public.snack_give(text)', 'execute') as done;
