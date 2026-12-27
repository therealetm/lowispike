-- 27 Dec 2026 (Remix, lead's review): a started AI video remembers the name its request was given by the phone (rid).
-- Why: the phone saves that name BEFORE it asks. If the page is reloaded in the moment between asking and the answer, it asks
-- ai-media "video_find" for the job with that name and fetches the video, instead of losing a video that was already paid for.
-- Only the ai-media function (service role) reads or writes this table; row level security stays on with no policies.
-- Safe to run twice: add column if not exists, create index if not exists.
alter table public.ai_jobs add column if not exists rid text;
create index if not exists ai_jobs_uid_rid on public.ai_jobs (uid, rid) where rid is not null;
