-- 28 Dec 2026: read-only check, counts only (no names, no ids). Is the fair-play trigger on profiles, and are people held at exactly 2,000 XP?
select
  (select string_agg(t.tgname, ',' order by t.tgname) from pg_trigger t join pg_class c on c.oid = t.tgrelid join pg_namespace n on n.oid = c.relnamespace
    where c.relname = 'profiles' and n.nspname = 'public' and not t.tgisinternal) as trigs,
  (select count(*) from public.profiles where xp = 2000) as at_2000,
  (select count(*) from public.profiles where xp = 2000 and lv >= 6) as at_2000_lv6,
  (select count(*) from public.profiles where xp > 2000) as over_2000,
  (select count(*) from public.profiles where xp between 1500 and 1999) as from_1500,
  (select coalesce(position('xp_day * 2' in pg_get_functiondef(to_regprocedure('public.profiles_fairplay()'))), -1)) as insert_clamp_at,
  (select coalesce(substring(pg_get_functiondef(to_regprocedure('public.profiles_fairplay()')) from 'xp_day +constant int := ([0-9]+)'), '')) as xp_day;
