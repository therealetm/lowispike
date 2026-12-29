-- 29 Dec 2026: the Connect page's first call failed for everybody with two or more connected assistants.
-- studio_connect_state was written on 27 Dec for one link per person ("since" and "used" read one row); since the same
-- day's change to many named links those two readings found several rows and the whole call stopped with an error, so the
-- page said "That did not work". Now: since = the oldest link still on, used = the latest use of any of them.
create or replace function public.studio_connect_state(p_uid uuid) returns jsonb language sql stable security definer set search_path = '' as $f$
  select jsonb_build_object(
    'on', exists (select 1 from public.studio_connect_links l where l.uid = p_uid and l.off_at is null),
    'since', (select min(l.created_at) from public.studio_connect_links l where l.uid = p_uid and l.off_at is null),
    'used', (select max(l.last_used) from public.studio_connect_links l where l.uid = p_uid and l.off_at is null),
    'waiting', (select count(*) from public.studio_connect_queue q where q.uid = p_uid and q.state = 'waiting')) $f$;
revoke all on function public.studio_connect_state(uuid) from public, anon, authenticated;
grant execute on function public.studio_connect_state(uuid) to service_role;
select 'connect state for many links ok' as done, (select count(*) from (select uid from public.studio_connect_links where off_at is null group by uid having count(*) > 1) x) as people_with_several;
