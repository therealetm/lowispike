-- read-only, counts and yes/no only (public log): is share-in (share_in_20261220.sql) in place? No key, no hash, no person is shown.
select
  (select count(*) from public.share_keys) as people_with_a_key,
  (select coalesce(sum(uses), 0) from public.share_keys) as links_posted_with_a_key,
  (select count(*) from public.share_in_config where k = 'shortcut' and v <> '') as shortcut_link_set,
  (select relrowsecurity from pg_class where oid = 'public.share_keys'::regclass) as keys_rls,
  (select count(*) from pg_policies where schemaname = 'public' and tablename = 'share_keys') as key_policies_should_be_0,
  has_table_privilege('anon', 'public.share_keys', 'select') as anon_reads_keys,
  has_table_privilege('authenticated', 'public.share_keys', 'select') as members_read_keys,
  has_table_privilege('authenticated', 'public.share_in_config', 'insert') as members_write_config,
  has_function_privilege('authenticated', 'public.share_key_used(text)', 'execute') as members_can_count,
  to_regclass('public.posts_user_url') is not null as posts_indexed;
