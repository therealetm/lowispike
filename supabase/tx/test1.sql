-- one-off test (5 Dec 2026): one short YouTube video and the 2 newest videos of one channel, as the owner; shows the owner check and table locks
with o as (select id from auth.users u where exists (select 1 from pg_proc where proname='is_app_owner') order by created_at limit 0)
select pg_get_functiondef('public.is_app_owner'::regproc) as def;
