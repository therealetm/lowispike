-- 1 Jan 2027 (late): the owner's day totals were entered with the wrong time zone, one hour early; the clock in the Studio counts to that hour.
-- Only rows that start exactly at that wrong midnight move, so running it twice changes nothing. Needs studio_usage_20270101.sql.
update public.studio_clip_log l set at = l.at + interval '1 hour', ref = 'd:' || split_part(l.ref, ':', 2) || ':' || (split_part(l.ref, ':', 3)::bigint + case when split_part(l.ref, ':', 3)::bigint = extract(epoch from l.at + interval '1 day')::bigint then 3600 else 0 end) || ':' || split_part(l.ref, ':', 4)
 where l.ref like 'd:%' and (select count(*) from public.app_admins) = 1 and l.uid = (select a.user_id from public.app_admins a limit 1)
   and split_part(l.ref, ':', 2)::date between '2026-12-30' and '2027-01-01' and l.at = (split_part(l.ref, ':', 2)::date)::timestamp at time zone 'Europe/Berlin';
-- the refusal was told one hour early as well
update public.studio_ai_week w set at = w.at + interval '1 hour' where w.uid in (select a.user_id from public.app_admins a) and date_trunc('minute', w.at) = '2027-01-01 16:35+00';
update public.studio_ai_week w set back = (select min(l.at) + interval '7 days' from public.studio_clip_log l where l.uid = w.uid and l.pro = w.pro and l.at > now() - interval '7 days')
 where w.uid in (select a.user_id from public.app_admins a);
select 'day totals at the right midnight' as done, count(*) filter (where extract(minute from at) = 0 and extract(hour from at) = 0) as rows from public.studio_clip_log where ref like 'd:%';
