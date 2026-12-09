-- Read only, after supabase/tx/rate_media_20261209.sql. Yes/no answers only (the deploy log is public); every answer must be true.
select to_regclass('public.fn_rate') is not null as counter_there,
       (select relrowsecurity from pg_class where oid = 'public.fn_rate'::regclass) as counter_rls_on,
       not has_table_privilege('authenticated', 'public.fn_rate', 'select') as people_cannot_read_counter,
       not has_function_privilege('authenticated', 'public.fn_rate_take(text,text,int,int)', 'execute') as people_cannot_count,
       not has_function_privilege('anon', 'public.fn_rate_take(text,text,int,int)', 'execute') as guests_cannot_count,
       has_function_privilege('service_role', 'public.fn_rate_take(text,text,int,int)', 'execute') as server_can_count,
       (select file_size_limit = 20971520 and allowed_mime_types = array['image/*', 'audio/*', 'video/*'] from storage.buckets where id = 'media') as media_limited,
       (select public from storage.buckets where id = 'media') as media_still_public;
