-- 28 Dec 2026: XP on the shared list is no longer held at 2,000.
-- What was wrong: public.profiles_fairplay() (supabase/proposals/leaderboard_fairplay_20261023.sql, live on the server) cut a NEW row's
-- XP to 2,000 and let a row grow by at most 1,000 XP a day. The app writes its row with an upsert (index.html pushProfile), and an upsert
-- runs the INSERT half of the trigger first, on every write. So everyone above 2,000 XP was written back as exactly 2,000 and stayed
-- there on everybody else's Ranking, whatever they earned. A read-only count on 28 Dec 2026 found 70 rows at exactly 2,000, five of
-- them at level 6 or higher (level 6 starts at 3,000 XP).
-- What changes: all-time XP is kept between 0 and the board's own ceiling (ranking-core.js XP_MAX), nothing else. The owner wants no
-- cap on XP (27 Dec 2026: "I actually don't want any cap"), and the daily rule stopped nobody who meant it: every write got its own
-- allowance. Forged XP is still an open point; it needs the server to count XP itself, not a limit here.
-- Levels, the week and month sunbeam rules, updated_at and who is exempt are word for word as before.
-- Each phone sends its real XP again the next time the app opens, so the numbers correct themselves; no row is edited here.
-- State on 28 Dec 2026: written and tested here; it goes on the server only with the owner's go. Until then the app writes an existing
-- row as an update (index.html writeProfile), so nobody is cut back to 2,000 any more, but the old daily rule still applies.
-- Safe to run twice: it only replaces the function, and only when the server holds the text this file was written against.

do $$
declare h text := md5(regexp_replace((select prosrc from pg_proc where oid = to_regprocedure('public.profiles_fairplay()')), '\s+', ' ', 'g'));
begin
  if h is null or h not in ('8074f8f04fdf09cff8430f7cfac8797b', '7db3eef2345ef487b3f683d70cad36c2') then
    raise exception 'profiles_fairplay on the server is not the text this file replaces (%)', h;
  end if;
end $$;

create or replace function public.profiles_fairplay() returns trigger
language plpgsql set search_path = '' as $$
declare
  sun_day   constant int := 12;    -- sunbeams a day (full sun)
  xp_max    constant int := 10000000;  -- the board's own ceiling (ranking-core.js XP_MAX)
  max_lv    constant int := 25;    -- levels
  m         text[];
  pkey      date;
  days      int;
  cap       int;
  full_days int;
  req_role  text := coalesce(current_setting('request.jwt.claim.role', true), '');
begin
  if req_role = '' then
    begin req_role := coalesce((nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role'), ''); exception when others then req_role := ''; end;
  end if;
  if req_role not in ('authenticated', 'anon') then return new; end if;

  new.updated_at := now();

  -- level: 1..25
  if new.lv is not null then new.lv := greatest(1, least(max_lv, new.lv)); end if;

  -- all-time XP: never negative, never above the board's own ceiling. No limit per day, per write or for a new row (see the top of this file).
  if new.xp is not null then new.xp := greatest(0, least(xp_max, new.xp)); end if;

  -- week sunbeams: tag care1:<Monday>:<full days>; at most 12 x days of this week so far (+1 day slack), never above 84
  if new.xp_week is not null and new.xp_week < 0 then new.xp_week := 0; end if;
  m := regexp_match(coalesce(new.wk, ''), '^care1:([0-9]{4}-[0-9]{2}-[0-9]{2}):([0-9]{1,3})$');
  if m is not null then
    begin pkey := m[1]::date; exception when others then pkey := null; end;
    days := case when pkey is null then 0 else least(7, greatest(0, (current_date - pkey) + 2)) end;
    if pkey is not null and pkey > current_date + 1 then days := 0; end if;   -- a week that has not started
    cap := days * sun_day;
    if coalesce(new.xp_week, 0) > cap then new.xp_week := cap; end if;
    full_days := least(m[2]::int, days, ceil(coalesce(new.xp_week, 0) / sun_day::numeric)::int);
    new.wk := 'care1:' || m[1] || ':' || full_days;
  elsif new.xp_week is not null and new.xp_week > 7 * sun_day then
    new.xp_week := 7 * sun_day;                                                -- untagged rows: one full week at most
  end if;

  -- month sunbeams: tag care1:<YYYY-MM>:<full days>; at most 12 x days of this month so far (+1 day slack), never above 372
  if new.xp_month is not null and new.xp_month < 0 then new.xp_month := 0; end if;
  m := regexp_match(coalesce(new.mo, ''), '^care1:([0-9]{4}-[0-9]{2}):([0-9]{1,3})$');
  if m is not null then
    begin pkey := (m[1] || '-01')::date; exception when others then pkey := null; end;
    days := case when pkey is null then 0 else least(31, greatest(0, (current_date - pkey) + 2)) end;
    if pkey is not null and pkey > current_date + 1 then days := 0; end if;   -- a month that has not started
    cap := days * sun_day;
    if coalesce(new.xp_month, 0) > cap then new.xp_month := cap; end if;
    full_days := least(m[2]::int, days, ceil(coalesce(new.xp_month, 0) / sun_day::numeric)::int);
    new.mo := 'care1:' || m[1] || ':' || full_days;
  elsif new.xp_month is not null and new.xp_month > 31 * sun_day then
    new.xp_month := 31 * sun_day;                                              -- untagged rows: one full month at most
  end if;

  return new;
end $$;

select position('xp_day' in prosrc) as old_rule, position('xp_max' in prosrc) as new_rule from pg_proc where oid = to_regprocedure('public.profiles_fairplay()');
