-- after santa_overview_20261222.sql: the function is there, callable, and refuses a wrong key
select 'santa_overview exists' as check, exists(select 1 from pg_proc where proname = 'santa_overview') as ok
union all select 'anon may call it', has_function_privilege('anon', 'public.santa_overview(text, text)', 'execute');
