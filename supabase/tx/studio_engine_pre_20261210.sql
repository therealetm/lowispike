-- Read only, before the Studio engine SQL: what is live right now. Yes/no answers only (the deploy log is public).
select to_regclass('public.studio_blueprints') is not null as blueprints_already_there,
       to_regclass('public.studio_runs') is not null as runs_already_there,
       exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'auth' and p.proname = 'uid') as auth_uid_exists,
       exists (select 1 from pg_roles where rolname = 'service_role' and rolbypassrls) as server_bypasses_rls;
