-- read-only, counts and yes/no only (public log): is the Creator School (school_20261220.sql) in place?
-- Every yes/no answer must be true; the counts are just counts.
select
  (select count(*) from public.school_settings) = 1 as one_settings_row,
  (select not selling from public.school_settings where id = 'main') as sale_starts_closed,
  (select count(*) from public.school_lessons) as lessons,
  (select count(*) from public.school_access) as people_with_keys,
  (select relrowsecurity from pg_class where oid = 'public.school_settings'::regclass) as settings_rls,
  (select relrowsecurity from pg_class where oid = 'public.school_lessons'::regclass) as lessons_rls,
  (select relrowsecurity from pg_class where oid = 'public.school_access'::regclass) as access_rls,
  (select count(*) from pg_policies where schemaname = 'public' and tablename = 'school_access') = 1 as one_access_policy,
  not has_table_privilege('authenticated', 'public.school_lessons', 'select') as people_cannot_read_lessons_directly,
  not has_table_privilege('anon', 'public.school_lessons', 'select') as guests_cannot_read_lessons_directly,
  not has_table_privilege('authenticated', 'public.school_settings', 'update') as people_cannot_set_the_price,
  has_table_privilege('authenticated', 'public.school_access', 'select') as people_read_their_own_row,
  not has_table_privilege('authenticated', 'public.school_access', 'insert') as people_cannot_give_themselves_keys,
  not has_table_privilege('authenticated', 'public.school_access', 'update') as people_cannot_change_keys,
  not has_table_privilege('anon', 'public.school_access', 'select') as guests_read_no_keys,
  not has_function_privilege('authenticated', 'public.school_paid_apply(text, uuid, integer, text)', 'execute') as people_cannot_call_paid,
  not has_function_privilege('authenticated', 'public.school_lessons_order(uuid[])', 'execute') as people_cannot_reorder,
  has_function_privilege('service_role', 'public.school_paid_apply(text, uuid, integer, text)', 'execute') as server_can_give_keys;
