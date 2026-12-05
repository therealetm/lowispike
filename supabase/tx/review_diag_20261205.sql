-- 5 Dec 2026: review ask diagnosis, read only
select json_build_object(
 'table', (select count(*) from information_schema.tables where table_schema='public' and table_name='app_reviews'),
 'cols', (select json_agg(column_name) from information_schema.columns where table_schema='public' and table_name='app_reviews'),
 'policies', (select json_agg(policyname||':'||cmd) from pg_policies where tablename='app_reviews'),
 'triggers', (select json_agg(tgname) from pg_trigger where tgrelid='public.app_reviews'::regclass and not tgisinternal),
 'inbox_fn', (select count(*) from pg_proc where proname='app_reviews_inbox'),
 'view', (select count(*) from information_schema.views where table_name='app_reviews_public'),
 'rows', (select count(*) from public.app_reviews),
 'grants', (select json_agg(grantee||':'||privilege_type) from information_schema.role_table_grants where table_name='app_reviews'),
 'colgrants', (select json_agg(grantee||':'||privilege_type||':'||column_name) from information_schema.column_privileges where table_name='app_reviews' and grantee='authenticated'),
 'media_policies', (select json_agg(policyname||':'||cmd||':'||coalesce(with_check,qual,'')) from pg_policies where schemaname='storage' and tablename='objects'),
 'owner_fn', (select pg_get_functiondef(p.oid) from pg_proc p where proname='is_app_owner' limit 1),
 'feedback_tables', (select json_agg(table_name) from information_schema.tables where table_schema='public' and table_name ilike '%feedback%')
) as diag;
