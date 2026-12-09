-- Read only, after supabase/tx/hardening_20261209.sql. Yes/no answers only (the deploy log is public); every answer must be true.
select not exists (select 1 from information_schema.role_table_grants where table_schema = 'public' and grantee in ('anon', 'authenticated') and privilege_type = 'TRUNCATE') as nobody_can_truncate,
       to_regclass('public.messages_user_id_idx') is not null as messages_indexed,
       to_regclass('public.posts_user_id_idx') is not null as posts_indexed,
       position('transcript' in pg_get_functiondef('public.app_reviews_guard()'::regprocedure)) > 0 as review_edit_waits_again,
       exists (select 1 from pg_trigger where tgname = 'world_notes_stamp' and not tgisinternal) as notes_stamped_by_server,
       not has_function_privilege('authenticated', 'public.world_notes_stamp()', 'execute') as stamp_not_callable;
