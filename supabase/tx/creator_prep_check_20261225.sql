-- Read only, after creator_prep_20261225.sql: yes/no answers only (the deploy log is public). Every answer must be true.
-- It reads the catalogue and counts rows; it writes nothing and shows no row.
select
  to_regclass('public.creator_preps') is not null as table_exists,
  coalesce((select c.relrowsecurity from pg_class c where c.oid = to_regclass('public.creator_preps')), false) as row_security_on,
  (select count(*) from pg_policies p where p.schemaname = 'public' and p.tablename = 'creator_preps') = 0 as no_policy,
  not has_table_privilege('anon', 'public.creator_preps', 'select') as guests_cannot_read,
  not has_table_privilege('anon', 'public.creator_preps', 'insert, update, delete') as guests_cannot_write,
  not has_table_privilege('authenticated', 'public.creator_preps', 'select') as members_cannot_read,
  not has_table_privilege('authenticated', 'public.creator_preps', 'insert, update, delete') as members_cannot_write,
  has_table_privilege('service_role', 'public.creator_preps', 'select, insert, update, delete') as the_function_can,
  not has_function_privilege('anon', 'public.creator_prep_end_sessions(uuid)', 'execute') as guests_cannot_end_sessions,
  not has_function_privilege('authenticated', 'public.creator_prep_end_sessions(uuid)', 'execute') as members_cannot_end_sessions,
  (select p.prosecdef and p.prosrc like '%public.creator_preps%' from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.proname = 'creator_prep_end_sessions') as sessions_end_only_for_listed_accounts,
  not has_function_privilege('authenticated', 'public.fn_rate_take(text, text, int, int)', 'execute') as members_cannot_touch_the_counter,
  (select count(*) from public.creator_preps where claim_hash is not null and claim_hash !~ '^[0-9a-f]{64}$') = 0 as links_are_kept_as_hashes_only,
  public.page_reserved('claim') as claim_is_no_link_name,
  not has_function_privilege('anon', 'public.creator_prep_page(uuid, text, jsonb)', 'execute') as guests_cannot_fill_a_page,
  not has_function_privilege('authenticated', 'public.creator_prep_page(uuid, text, jsonb)', 'execute') as members_cannot_fill_a_page,
  (select p.prosecdef and p.prosrc like '%public.creator_preps%handed_at is null%' and p.prosrc like '%public.page_person_ok(p_user)%'
     and p.prosrc like '%public.page_kit_clean(p_kit, p_user)%' from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.proname = 'creator_prep_page') as a_page_is_filled_only_for_listed_accounts_and_checked_first,
  (select count(*) from information_schema.columns c where c.table_schema = 'public' and c.table_name = 'creator_preps'
     and c.column_name in ('email', 'password', 'token', 'claim_token')) = 0 as no_email_password_or_token_column;
