-- 24 Dec 2026, read-only: the creator-page kit is in place. No personal data.
select (select count(*) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in ('page_kit_set','page_kit_me','page_kit_of','page_kit_clean')) as fns,
       (select relrowsecurity from pg_class where oid='public.page_kits'::regclass) as rls,
       (select count(*) from pg_policies where schemaname='public' and tablename='page_kits') as policies,
       has_table_privilege('anon','public.page_kits','select') as anon_reads,
       has_table_privilege('authenticated','public.page_kits','select') as member_reads,
       has_function_privilege('anon','public.page_kit_me()','execute') as anon_me,
       has_function_privilege('authenticated','public.page_kit_set(jsonb)','execute') as member_set,
       (select prosrc like '%''kit''%' from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='public_page') as page_has_kit,
       (select count(*) from public.page_kits) as rows;
