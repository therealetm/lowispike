-- one-off test (5 Dec 2026): one short YouTube video + the 2 newest videos of one channel, owned by the app owner.
with o as (select user_id from public.app_admins order by user_id limit 1),
j1 as (insert into public.tx_jobs (owner, kind, source, want, status, total, note) select user_id, 'links', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', 1, 'working', 1, 'test' from o returning id),
i1 as (insert into public.tx_items (job, pos, platform, url, vid) select id, 1, 'youtube', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'dQw4w9WgXcQ' from j1 returning job),
j2 as (insert into public.tx_jobs (owner, kind, source, title, want, status, note) select user_id, 'channel', 'https://www.youtube.com/@mkbhd', '@mkbhd (test)', 2, 'listing', 'test' from o returning id)
select (select count(*) from public.app_admins) admins, (select id from j1) j1, (select id from j2) j2;
