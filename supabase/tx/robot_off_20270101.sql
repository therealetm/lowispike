-- 1 Jan 2027, the owner: "Why would something be running in the background that isn't even working". The old recipe robot wrote three
-- recipes a day that nobody saw (hidden in the chat and For You since 11 Nov 2026, its notifications off since 23 Nov). Its clock stops.
-- Its old posts, its menu and its functions stay, so nothing is lost. Safe to run twice.
select cron.unschedule(jobid) from cron.job where jobname = 'nibblo-meals';
-- what is still running, and whether it works (names and numbers only)
select 'jobs: ' || coalesce(string_agg(x.t, ' | ' order by x.t), 'none') || ' || log rows ' || (select count(*) from cron.job_run_details) || ', oldest ' || coalesce((select min(start_time)::date::text from cron.job_run_details), '-') || ', size ' || pg_size_pretty(pg_total_relation_size('cron.job_run_details')) || ', database ' || pg_size_pretty(pg_database_size(current_database())) as state
from (select j.jobname || ' (' || j.schedule || ', ' || case when j.active then 'on' else 'off' end || ', last day ok ' ||
  (select count(*) from cron.job_run_details d where d.jobid = j.jobid and d.status = 'succeeded' and d.start_time > now() - interval '1 day') || ' failed ' ||
  (select count(*) from cron.job_run_details d where d.jobid = j.jobid and d.status = 'failed' and d.start_time > now() - interval '1 day') || ')' as t from cron.job j) x;
