-- Read only, after the Studio engine SQL: is everything where it should be? Yes/no answers only, never a row (the deploy log is
-- public). Every answer must be true.
select to_regclass('public.studio_blueprints') is not null as blueprints_table,
       to_regclass('public.studio_runs') is not null as runs_table,
       (select relrowsecurity from pg_class where oid = 'public.studio_blueprints'::regclass) as blueprints_rls_on,
       (select relrowsecurity from pg_class where oid = 'public.studio_runs'::regclass) as runs_rls_on,
       not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'studio_blueprints') as blueprints_no_policies,
       exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'studio_runs' and policyname = 'studio_runs_own' and cmd = 'SELECT') as runs_own_select_policy,
       (select count(*) from pg_policies where schemaname = 'public' and tablename = 'studio_runs') = 1 as runs_one_policy,
       not exists (select 1 from information_schema.role_table_grants where table_schema = 'public' and table_name in ('studio_blueprints','studio_runs') and grantee in ('anon','PUBLIC')) as guests_hold_nothing,
       not exists (select 1 from information_schema.role_table_grants where table_schema = 'public' and table_name = 'studio_blueprints' and grantee = 'authenticated') as people_cannot_touch_blueprints,
       not exists (select 1 from information_schema.role_table_grants where table_schema = 'public' and table_name = 'studio_runs' and grantee = 'authenticated' and privilege_type <> 'SELECT') as people_only_read_runs,
       not (has_table_privilege('anon', 'public.studio_runs', 'select') or has_table_privilege('anon', 'public.studio_blueprints', 'select')) as guests_cannot_read,
       not (has_table_privilege('authenticated', 'public.studio_runs', 'insert') or has_table_privilege('authenticated', 'public.studio_runs', 'update') or has_table_privilege('authenticated', 'public.studio_runs', 'delete')) as people_cannot_write_runs,
       not (has_table_privilege('authenticated', 'public.studio_blueprints', 'select') or has_table_privilege('authenticated', 'public.studio_blueprints', 'insert')) as people_cannot_use_blueprints,
       has_table_privilege('authenticated', 'public.studio_runs', 'select') as people_can_read_own_runs,
       has_table_privilege('service_role', 'public.studio_runs', 'insert') and has_table_privilege('service_role', 'public.studio_blueprints', 'insert') as server_can_write,
       to_regclass('public.studio_runs_subject_at') is not null as runs_index;
