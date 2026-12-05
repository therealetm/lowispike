-- 5 Dec 2026: review ask diagnosis, read only (2)
select json_build_object(
 'buckets', (select json_agg(id||':'||public::text) from storage.buckets where id in ('media','feedback')),
 'media_policies', (select json_agg(policyname||':'||cmd||':'||left(coalesce(with_check,qual,''),220)) from pg_policies where schemaname='storage' and tablename='objects' and coalesce(with_check,qual,'') like '%media%'),
 'owner_fn', left((select pg_get_functiondef(p.oid) from pg_proc p where proname='is_app_owner' limit 1),600),
 'feedback_tables', (select json_agg(table_name) from information_schema.tables where table_schema='public' and table_name ilike '%feedback%'),
 'review_media_objects', (select count(*) from storage.objects where bucket_id='media' and name like '%/review-%')
) as diag;
