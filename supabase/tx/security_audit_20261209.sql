-- read only: the security and scale look of 9 Dec 2026. Ran once (tx-deploy a68ff0e8) from a one-off tx-after.sh that encrypted the
-- answer with a key held outside the repo, because the workflow log is public. Never list it in tx-sql.txt (it would print in clear).
select json_build_object(
 'no_rls', (select json_agg(n.nspname||'.'||c.relname) from pg_class c join pg_namespace n on n.oid=c.relnamespace where c.relkind in ('r','p') and n.nspname in ('public','storage','private') and not c.relrowsecurity),
 'policies', (select json_agg(json_build_object('s',schemaname,'t',tablename,'p',policyname,'cmd',cmd,'roles',roles,'q',left(qual,400),'w',left(with_check,400))) from pg_policies where schemaname in ('public','storage','realtime')),
 'grants', (select json_agg(json_build_object('t',table_name,'g',grantee,'p',privs)) from (select table_name, grantee, string_agg(privilege_type, ',' order by privilege_type) privs from information_schema.role_table_grants where table_schema='public' and grantee in ('anon','authenticated') group by 1,2) x),
 'col_grants', (select json_agg(json_build_object('t',table_name,'c',column_name,'g',grantee,'p',privilege_type)) from information_schema.column_privileges where table_schema='public' and grantee in ('anon','authenticated') and privilege_type in ('INSERT','UPDATE') and (table_name, grantee) not in (select table_name, grantee from information_schema.role_table_grants where table_schema='public' and privilege_type=column_privileges.privilege_type)),
 'views', (select json_agg(json_build_object('v',c.relname,'opts',c.reloptions,'anon',has_table_privilege('anon',c.oid,'select'),'auth',has_table_privilege('authenticated',c.oid,'select'))) from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind in ('v','m')),
 'definer_fns', (select json_agg(json_build_object('f',p.proname||'('||pg_get_function_identity_arguments(p.oid)||')','anon',has_function_privilege('anon',p.oid,'execute'),'auth',has_function_privilege('authenticated',p.oid,'execute'),'path',p.proconfig)) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.prosecdef),
 'invoker_fns_anon', (select json_agg(p.proname) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and not p.prosecdef and has_function_privilege('anon',p.oid,'execute') and p.prokind='f'),
 'buckets', (select json_agg(json_build_object('id',id,'public',public,'size',file_size_limit,'mime',allowed_mime_types)) from storage.buckets),
 'realtime', (select json_agg(schemaname||'.'||tablename) from pg_publication_tables where pubname='supabase_realtime'),
 'cron', (select json_agg(json_build_object('j',jobname,'s',schedule,'active',active)) from cron.job),
 'tables', (select json_agg(json_build_object('t',relname,'rows',n_live_tup,'seq',seq_scan,'seq_rows',seq_tup_read,'idx',idx_scan,'mb',pg_total_relation_size(relid)/1048576)) from pg_stat_user_tables where schemaname='public'),
 'fk_no_index', (select json_agg(c.conrelid::regclass::text||'('||a.attname||')') from pg_constraint c join pg_attribute a on a.attrelid=c.conrelid and a.attnum=c.conkey[1] where c.contype='f' and c.connamespace='public'::regnamespace and not exists (select 1 from pg_index i where i.indrelid=c.conrelid and i.indkey[0]=c.conkey[1])),
 'indexes', (select json_agg(tablename||': '||indexdef) from pg_indexes where schemaname='public'),
 'auth_users', (select count(*) from auth.users),
 'auth_anon_users', (select count(*) from auth.users where is_anonymous),
 'conn', (select json_build_object('max', current_setting('max_connections'), 'now', (select count(*) from pg_stat_activity)))
) as audit;
