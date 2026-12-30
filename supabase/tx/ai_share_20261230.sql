-- The daily free share of the app's own AI (30 Dec 2026, Emmanuel: "They should be able to see how many free credits they still have for
-- that day. And I guess the more people use the free credits, the less they get"; DECISIONS.md "instant things: the app's own AI").
-- Safe to run twice.
-- One number for everything a person can ask the app's AI for by tapping: a photo of their food, the words of a video, a translation, a
-- text. One tap is one. How big the number is: the day's pot, divided by the people who are here (yesterday's or today's, whichever is
-- more), never below `lo` and never above `hi`; whoever pays gets `member_x` times that. It is fixed for a person with their first tap of
-- the day, so it never shrinks while they look at it. The day is the calendar day in Berlin, the same for everyone.
-- Hard stop: when the pot is empty nobody without a membership gets more that day; members have half a pot more. `on_` = false stops it all.
-- The app's owner is counted and never stopped. Nothing about what was asked is kept, only how often and of which kind.
create table if not exists public.ai_share_set (
  id int primary key default 1 check (id = 1), on_ boolean not null default true,
  pot int not null default 700 check (pot between 0 and 20000), lo int not null default 6 check (lo between 0 and 500), hi int not null default 20 check (hi between 1 and 500),
  member_x numeric not null default 4 check (member_x between 1 and 50));
insert into public.ai_share_set (id) values (1) on conflict (id) do nothing;
create table if not exists public.ai_share_day (
  day date not null, uid uuid not null references auth.users(id) on delete cascade, cap int not null, used int not null default 0, kinds jsonb not null default '{}'::jsonb, primary key (day, uid));
alter table public.ai_share_set enable row level security;
alter table public.ai_share_day enable row level security;
revoke all on public.ai_share_set, public.ai_share_day from public, anon, authenticated;

create or replace function public.ai_share_today() returns date language sql stable set search_path = '' as $f$ select (now() at time zone 'Europe/Berlin')::date $f$;
/* what a person gets today: {of, member}. A guest gets the smallest share. */
create or replace function public.ai_share_size(p_uid uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $f$
declare s public.ai_share_set; d date := public.ai_share_today(); here int; tier int; n int;
begin
  select * into s from public.ai_share_set where id = 1;
  tier := public.ai_tier(p_uid::text);
  select greatest((select count(*) from public.ai_share_day where day = d - 1 and used > 0), (select count(*) from public.ai_share_day where day = d), 1) into here;
  n := least(s.hi, greatest(s.lo, s.pot / here));
  if tier = 0 then n := least(n, s.lo); elsif tier = 2 then n := ceil(n * s.member_x); end if;
  return jsonb_build_object('of', n, 'member', tier = 2);
end $f$;
/* how it stands. Reading does not start a person's day: only a tap fixes their number. */
create or replace function public.ai_share_state(p_uid uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $f$
declare s public.ai_share_set; d date := public.ai_share_today(); r public.ai_share_day; z jsonb; boss boolean; of_ int; used_ int; total int; room int;
begin
  select * into s from public.ai_share_set where id = 1;
  select * into r from public.ai_share_day where day = d and uid = p_uid;
  z := public.ai_share_size(p_uid);
  boss := exists (select 1 from public.app_admins a where a.user_id = p_uid);
  of_ := greatest(coalesce(r.cap, 0), (z->>'of')::int); used_ := coalesce(r.used, 0);
  if r.cap is not null and not (z->>'member')::boolean then of_ := r.cap; end if;
  select coalesce(sum(used), 0) into total from public.ai_share_day where day = d;
  room := case when (z->>'member')::boolean then s.pot + s.pot / 2 else s.pot end - total;
  return jsonb_build_object('of', of_, 'used', used_, 'left', case when boss then of_ when not s.on_ then 0 else greatest(0, least(of_ - used_, room)) end,
    'member', (z->>'member')::boolean, 'owner', boss, 'on', s.on_, 'until', to_char(((d + 1)::timestamp at time zone 'Europe/Berlin') at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'));
end $f$;
/* one tap: counted when it starts. {ok, why?: 'mine' | 'all' | 'off', left, of, until, member, owner} */
create or replace function public.ai_share_take(p_uid uuid, p_kind text) returns jsonb language plpgsql security definer set search_path = '' as $f$
declare s public.ai_share_set; d date := public.ai_share_today(); z jsonb; k text := left(coalesce(nullif(regexp_replace(lower(coalesce(p_kind, '')), '[^a-z]', '', 'g'), ''), 'other'), 20); boss boolean; mine int; why text;
begin
  perform pg_advisory_xact_lock(hashtext('ai_share' || d::text));
  z := public.ai_share_state(p_uid); boss := (z->>'owner')::boolean; mine := (z->>'of')::int - (z->>'used')::int;
  if not boss then
    if not (z->>'on')::boolean then why := 'off'; elsif mine <= 0 then why := 'mine'; elsif (z->>'left')::int <= 0 then why := 'all'; end if;
    if why is not null then return z || jsonb_build_object('ok', false, 'why', why); end if;
  end if;
  insert into public.ai_share_day as t (day, uid, cap, used, kinds) values (d, p_uid, (z->>'of')::int, 1, jsonb_build_object(k, 1))
    on conflict (day, uid) do update set used = t.used + 1, cap = greatest(t.cap, excluded.cap), kinds = t.kinds || jsonb_build_object(k, coalesce((t.kinds->>k)::int, 0) + 1);
  delete from public.ai_share_day where day < d - 30;
  return public.ai_share_state(p_uid) || jsonb_build_object('ok', true);
end $f$;
/* it did not work: the tap is given back */
create or replace function public.ai_share_give(p_uid uuid, p_kind text) returns jsonb language plpgsql security definer set search_path = '' as $f$
declare d date := public.ai_share_today(); k text := left(coalesce(nullif(regexp_replace(lower(coalesce(p_kind, '')), '[^a-z]', '', 'g'), ''), 'other'), 20);
begin
  update public.ai_share_day t set used = greatest(0, t.used - 1), kinds = t.kinds || jsonb_build_object(k, greatest(0, coalesce((t.kinds->>k)::int, 0) - 1)) where t.day = d and t.uid = p_uid;
  return public.ai_share_state(p_uid);
end $f$;
/* the signed-in person asks for their own number */
create or replace function public.ai_share_me() returns jsonb language sql stable security definer set search_path = '' as $f$
  select case when (select auth.uid()) is null then null else public.ai_share_state((select auth.uid())) end $f$;

revoke all on function public.ai_share_today() from public, anon, authenticated;
revoke all on function public.ai_share_size(uuid) from public, anon, authenticated;
revoke all on function public.ai_share_state(uuid) from public, anon, authenticated;
revoke all on function public.ai_share_take(uuid, text) from public, anon, authenticated;
revoke all on function public.ai_share_give(uuid, text) from public, anon, authenticated;
revoke all on function public.ai_share_me() from public, anon;
grant execute on function public.ai_share_today() to service_role;
grant execute on function public.ai_share_size(uuid) to service_role;
grant execute on function public.ai_share_state(uuid) to service_role;
grant execute on function public.ai_share_take(uuid, text) to service_role;
grant execute on function public.ai_share_give(uuid, text) to service_role;
grant execute on function public.ai_share_me() to authenticated, service_role;
