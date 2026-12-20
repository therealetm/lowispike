-- read-only, counts and yes/no only (public log): is the creator page (public_page_20261220.sql) in place? No handle and no person is shown.
select
  (select count(*) from public.profiles where handle is not null) as people_with_a_handle,
  (select count(*) from public.profiles where page_public) as public_pages,
  (select count(*) from pg_constraint where conname = 'profiles_handle_ok') as handle_rule,
  to_regclass('public.profiles_handle_unique') is not null as handle_unique,
  has_function_privilege('anon', 'public.public_page(text)', 'execute') as anon_reads_pages,
  has_function_privilege('anon', 'public.public_recipe(text, text)', 'execute') as anon_reads_written_recipes,
  has_function_privilege('anon', 'public.page_set(boolean, text)', 'execute') as anon_can_switch_should_be_false,
  has_function_privilege('anon', 'public.page_link(uuid)', 'execute') as anon_reads_links_should_be_false,
  has_function_privilege('authenticated', 'public.page_why(text, uuid)', 'execute') as members_call_inner_should_be_false,
  (public.public_page('u') ->> 'missing') = 'true' as reserved_word_is_nobody;
