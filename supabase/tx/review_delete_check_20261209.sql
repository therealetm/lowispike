-- Read only, before and after supabase/proposals/app_reviews_delete_20261209.sql (TICKETS.md LS-REVIEW-DELETE-SQL).
-- Yes/no answers only (the deploy log is public). After the deploy every answer must be true; before it the first three are false.
select has_table_privilege('authenticated', 'public.app_reviews', 'delete') as owner_can_delete_rows,
       exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'owner deletes review voice notes') as owner_can_delete_voice,
       exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'owner reads review voice notes') as owner_can_see_voice,
       (select count(*) from pg_policies where schemaname = 'public' and tablename = 'app_reviews' and cmd in ('DELETE', 'ALL')) = 1 as only_one_policy_can_delete,
       exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'app_reviews' and policyname = 'app_reviews_owner_all' and cmd = 'ALL' and qual like '%is_app_owner%') as that_policy_is_the_owners,
       not has_table_privilege('anon', 'public.app_reviews', 'delete') as guests_cannot_delete;
