-- read-only, counts and yes/no only (public log): are the meal ideas (idea_push_20261220.sql) in place and closed to members?
select
  (select count(*) from public.n1_idea_log) as ideas_logged,
  (select count(*) from public.n1_idea_log where at > now() - interval '1 day') as ideas_last_day,
  (select relrowsecurity from pg_class where oid = 'public.n1_idea_log'::regclass) as idea_log_rls,
  has_table_privilege('authenticated', 'public.n1_idea_log', 'select') as members_read_idea_log,
  has_function_privilege('authenticated', 'public.n1_idea_posts(timestamptz)', 'execute') as members_call_posts,
  has_function_privilege('anon', 'public.n1_idea_ties(uuid[], uuid[])', 'execute') as anon_call_ties,
  (select count(*) from public.n1_idea_posts(now() - interval '24 hours')) as meal_posts_last_day;
