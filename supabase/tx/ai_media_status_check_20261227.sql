-- Read only: has an AI picture or an AI video ever been asked for and finished? Counts only, no row is shown, nothing is stored.
select
  (select coalesce(sum(n), 0) from public.ai_usage where feature like 'image_%') as pictures_asked_ever,
  (select coalesce(sum(n), 0) from public.ai_usage where feature like 'video_%') as videos_asked_ever,
  (select count(*) from public.ai_jobs) as videos_started,
  (select count(*) from public.ai_jobs where state = 'done') as videos_finished,
  (select count(*) from public.ai_jobs where state = 'failed') as videos_failed,
  (select count(*) from public.ai_jobs where state = 'running') as videos_never_fetched,
  (select max(created_at)::date from public.ai_jobs) as last_video_started_on,
  (select max(day) from public.ai_usage where feature like 'image_%' or feature like 'video_%') as last_asked_on;
