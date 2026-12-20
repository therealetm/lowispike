-- 20 Dec 2026: read-only check after friends_aquarium_20261220.sql. Every line should answer true.
select to_regclass('public.aquarium_prefs') is not null as table_there;
select (select relrowsecurity from pg_class where oid = 'public.aquarium_prefs'::regclass) as rls_on;
select not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'aquarium_prefs') as no_policy;
select not has_table_privilege('authenticated', 'public.aquarium_prefs', 'select') as no_direct_read;
select not has_table_privilege('anon', 'public.aquarium_prefs', 'select') as no_anon_read;
select has_function_privilege('authenticated', 'public.aquarium_visitors(uuid[])', 'execute') as members_may_ask;
select not has_function_privilege('anon', 'public.aquarium_visitors(uuid[])', 'execute') as anon_may_not_ask;
select not has_function_privilege('anon', 'public.aquarium_visit_set(boolean)', 'execute') as anon_may_not_set;
select (select prosecdef from pg_proc where oid = 'public.aquarium_visitors(uuid[])'::regprocedure) as security_definer;
