-- Read only: yes/no answers about supabase/tx/studio_connect_20261227.sql. Nothing is stored and no row of either table is read.
select
  to_regclass('public.studio_connect_links') is not null as links_table_is_there,
  to_regclass('public.studio_connect_queue') is not null as queue_table_is_there,
  coalesce((select relrowsecurity from pg_class where oid = to_regclass('public.studio_connect_links')), false) as links_row_security_on,
  coalesce((select relrowsecurity from pg_class where oid = to_regclass('public.studio_connect_queue')), false) as queue_row_security_on,
  (select count(*) = 0 from pg_policies where schemaname = 'public' and tablename in ('studio_connect_links', 'studio_connect_queue')) as no_policies,
  (select count(*) = 0 from information_schema.role_table_grants where table_schema = 'public' and table_name in ('studio_connect_links', 'studio_connect_queue') and grantee in ('anon', 'authenticated', 'PUBLIC')) as nothing_granted_to_visitors,
  exists (select 1 from pg_indexes where schemaname = 'public' and tablename = 'studio_connect_links' and indexname = 'studio_connect_links_hash' and indexdef ilike '%unique%') as one_row_per_link_hash,
  exists (select 1 from pg_indexes where schemaname = 'public' and tablename = 'studio_connect_links' and indexname = 'studio_connect_links_one_on') as one_link_on_per_person,
  not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'studio_connect_links' and column_name in ('token', 'secret', 'url')) as the_link_itself_is_not_stored,
  (select count(*) = 2 from pg_constraint where contype = 'f' and confdeltype = 'c' and confrelid = 'auth.users'::regclass and conrelid in (to_regclass('public.studio_connect_links'), to_regclass('public.studio_connect_queue'))) as deleting_an_account_removes_both,
  (select count(*) = 6 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname in ('studio_connect_use', 'studio_connect_new', 'studio_connect_off', 'studio_connect_state', 'studio_connect_queue_add', 'studio_connect_queue_set') and p.prosecdef) as six_functions_are_there,
  (select count(*) = 0 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'studio\_connect\_%' and (has_function_privilege('anon', p.oid, 'execute') or has_function_privilege('authenticated', p.oid, 'execute'))) as visitors_cannot_call_them,
  to_regprocedure('public.studio_member_uid(uuid)') is not null as member_check_is_there;
