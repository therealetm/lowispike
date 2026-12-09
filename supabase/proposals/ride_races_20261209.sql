-- 9 Dec 2026, race a friend on the stream ride (ride-race.js). The table and its two functions are deployed (9 Dec 2026, tx-deploy);
-- the push (n1-push) and the app's use of the table are not yet: see TICKETS.md LS-RIDE-RACE-SERVER. Safe to run twice.
-- What works today without this file: invitations, answers and results travel as private world notes (public.world_notes, live),
-- and each phone keeps its own list. This table adds what the phone cannot do alone:
--   1. a push to both phones when the race opens (n1-push action "races", supabase/proposals/ride_races_push_20261209.ts),
--   2. the list on every phone of the account (not only the one that sent or got the note),
--   3. each result written once by its own rider, never changed afterwards (a note can be sent again with another number).
-- Results stay what each phone says (a game between friends, not a ranking); no XP is paid for any of it.
create table if not exists public.ride_races (
  id uuid primary key default gen_random_uuid(),
  from_uid uuid not null default auth.uid() references auth.users(id) on delete cascade,
  to_uid uuid not null references auth.users(id) on delete cascade,
  seed integer not null default 7,
  starts_at timestamptz not null,
  status text not null default 'asked',
  from_score integer, from_stars smallint, from_time real, from_at timestamptz,
  to_score integer, to_stars smallint, to_time real, to_at timestamptz,
  pushed_at timestamptz,
  created_at timestamptz not null default now(),
  constraint ride_races_not_self check (from_uid <> to_uid),
  constraint ride_races_status check (status in ('asked', 'on', 'no')),
  constraint ride_races_seed check (seed between 1 and 2147483646),
  constraint ride_races_scores check (coalesce(from_score, 0) between 0 and 10000000 and coalesce(to_score, 0) between 0 and 10000000
    and coalesce(from_stars, 0) between 0 and 3 and coalesce(to_stars, 0) between 0 and 3)
);
create unique index if not exists ride_races_one on public.ride_races (from_uid, to_uid, seed, starts_at);
create index if not exists ride_races_to on public.ride_races (to_uid, starts_at desc);
create index if not exists ride_races_due on public.ride_races (starts_at) where pushed_at is null and status = 'on';
alter table public.ride_races enable row level security;
-- 9 Dec 2026 (server-deploy review): nothing but reading and inviting for people. Supabase grants every right on a new table to anon
-- and authenticated, so all of it is taken back first. Only the four columns of an invitation can be written: status, scores,
-- pushed_at and created_at always start at their defaults (created_at could otherwise be back-dated past the 20-a-day count).
revoke all on public.ride_races from public, anon, authenticated;
grant select on public.ride_races to authenticated;
grant insert (id, from_uid, to_uid, seed, starts_at) on public.ride_races to authenticated;
drop policy if exists "ride races read own" on public.ride_races;
create policy "ride races read own" on public.ride_races for select to authenticated
  using (from_uid = (select auth.uid()) or to_uid = (select auth.uid()));
-- the same rules as a world note: not when kicked, not to someone who blocked you, 20 a day, at most 60 days ahead.
-- The count runs in a security definer function: a policy that reads its own table is refused by Postgres ("infinite recursion
-- detected in policy"), the bug world_notes_fix_20261128.sql fixed for notes (found again here by tools/sqltest/ride_races.mjs).
create or replace function public.ride_races_sent_today()
returns integer language sql stable security definer set search_path to '' as $$
  select count(*)::int from public.ride_races r where r.from_uid = (select auth.uid()) and r.created_at > now() - interval '1 day';
$$;
revoke all on function public.ride_races_sent_today() from public, anon;
grant execute on function public.ride_races_sent_today() to authenticated;
drop policy if exists "ride races invite" on public.ride_races;
create policy "ride races invite" on public.ride_races for insert to authenticated
  with check (
    from_uid = (select auth.uid()) and status = 'asked' and from_score is null and to_score is null and pushed_at is null
    and starts_at > now() - interval '5 minutes' and starts_at < now() + interval '60 days'
    and not exists (select 1 from public.community_kicks k where k.user_id = (select auth.uid()))
    and not exists (select 1 from public.community_blocks b where b.user_id = to_uid and b.blocked_user_id = (select auth.uid()))
    and public.ride_races_sent_today() < 20
  );
-- the invited one answers (once the answer is "no" it stays no)
create or replace function public.ride_race_answer(p_id uuid, p_yes boolean)
returns boolean language sql security definer set search_path to '' as $$
  update public.ride_races set status = case when p_yes then 'on' else 'no' end
   where id = p_id and to_uid = (select auth.uid()) and status = 'asked' returning true;
$$;
-- each rider writes their own result once, from the start time on and for two days
create or replace function public.ride_race_result(p_id uuid, p_score integer, p_stars integer, p_time real)
returns boolean language plpgsql security definer set search_path to '' as $$
declare me uuid := (select auth.uid()); n integer;
begin
  if p_score is null or p_score < 0 or p_score > 10000000 or p_stars < 0 or p_stars > 3 or p_time < 0 or p_time > 36000 then return false; end if;
  update public.ride_races set from_score = p_score, from_stars = p_stars, from_time = p_time, from_at = now()
   where id = p_id and from_uid = me and from_score is null and status <> 'no' and now() between starts_at and starts_at + interval '48 hours';
  get diagnostics n = row_count;
  if n = 0 then
    update public.ride_races set to_score = p_score, to_stars = p_stars, to_time = p_time, to_at = now()
     where id = p_id and to_uid = me and to_score is null and status = 'on' and now() between starts_at and starts_at + interval '48 hours';
    get diagnostics n = row_count;
  end if;
  return n > 0;
end $$;
revoke all on function public.ride_race_answer(uuid, boolean) from public, anon;
revoke all on function public.ride_race_result(uuid, integer, integer, real) from public, anon;
grant execute on function public.ride_race_answer(uuid, boolean) to authenticated;
grant execute on function public.ride_race_result(uuid, integer, integer, real) to authenticated;
-- the push when a race opens: the existing 5-minute n1-push cron also posts {"a":"races"} (ride_races_push_20261209.ts claims each
-- due race once by setting pushed_at, then pushes both riders' phones in their language, quiet hours respected)
notify pgrst, 'reload schema';
