-- Read only: yes/no answers about supabase/tx/ai_jobs_provider_20261227.sql. Nothing is stored, no row of the table is read.
select
  (select count(*) = 5 from information_schema.columns where table_schema = 'public' and table_name = 'ai_jobs' and column_name in ('provider', 'model', 'own', 'ref', 'result')) as the_five_columns_are_there,
  exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'ai_jobs' and column_name = 'own' and data_type = 'boolean' and is_nullable = 'NO' and column_default = 'false') as own_is_yes_or_no_and_starts_as_no,
  (select count(*) = 4 from information_schema.columns where table_schema = 'public' and table_name = 'ai_jobs' and column_name in ('provider', 'model', 'ref', 'result') and data_type = 'text' and is_nullable = 'YES') as old_rows_need_nothing,
  not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'ai_jobs' and column_name ~* 'key|secret|token') as no_column_could_hold_a_key,
  (select relrowsecurity from pg_class where oid = 'public.ai_jobs'::regclass) as row_security_still_on,
  (select count(*) = 0 from pg_policies where schemaname = 'public' and tablename = 'ai_jobs') as still_no_policies,
  not exists (select 1 from information_schema.role_table_grants where table_schema = 'public' and table_name = 'ai_jobs' and grantee in ('anon', 'authenticated')) as nothing_granted_to_the_phone;
