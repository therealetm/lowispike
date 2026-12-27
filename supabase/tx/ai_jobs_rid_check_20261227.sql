-- Read only: yes/no answers about supabase/tx/ai_jobs_rid_20261227.sql. Nothing is stored, no row of the table is read.
select
  exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'ai_jobs' and column_name = 'rid' and data_type = 'text') as rid_column_is_there,
  exists (select 1 from pg_indexes where schemaname = 'public' and tablename = 'ai_jobs' and indexname = 'ai_jobs_uid_rid') as index_is_there,
  (select relrowsecurity from pg_class where oid = 'public.ai_jobs'::regclass) as row_security_still_on,
  (select count(*) = 0 from pg_policies where schemaname = 'public' and tablename = 'ai_jobs') as still_no_policies,
  (select is_nullable = 'YES' from information_schema.columns where table_schema = 'public' and table_name = 'ai_jobs' and column_name = 'rid') as old_rows_need_no_name;
