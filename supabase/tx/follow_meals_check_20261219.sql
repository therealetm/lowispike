-- read-only, counts and yes/no only (public log): is "copy their plate" (follow_meals_20261219.sql) in place?
select
  (select count(*) from public.meal_follows) as follows,
  (select count(*) from public.meal_follow_prefs where not allow) as people_with_follow_off,
  (select count(*) from public.meal_follow_prefs where share_shop) as people_sharing_shop,
  (select count(*) from public.meal_recipes) as recipes_written,
  (select count(*) from pg_policies where schemaname = 'public' and tablename = 'meal_follows') as follow_policies,
  (select relrowsecurity from pg_class where oid = 'public.meal_follow_prefs'::regclass) as prefs_rls,
  (select relrowsecurity from pg_class where oid = 'public.meal_recipes'::regclass) as recipes_rls,
  has_table_privilege('anon', 'public.meal_follows', 'select') as anon_reads_follows,
  has_table_privilege('authenticated', 'public.meal_follow_prefs', 'update') as members_write_prefs_directly,
  has_table_privilege('authenticated', 'public.meal_recipes', 'insert') as members_write_recipes,
  has_table_privilege('authenticated', 'public.n1_follow_log', 'select') as members_read_push_log,
  has_function_privilege('anon', 'public.meal_follow_state(uuid)', 'execute') as anon_can_call_state,
  (select count(*) from pg_trigger where tgname in ('n1_follow_meal_push', 'meal_recipes_drop') and not tgisinternal) as triggers;
