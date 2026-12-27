-- 27 Dec 2026 (night; DECISIONS.md "which model makes it, and your own key"): an AI video job remembers who makes it.
-- Why: a video can now be made by a second provider (a model marketplace) and on a person's own key. The job is written down
-- BEFORE its provider is asked, under a short name of ours (op), so a request that dies on the way leaves a row that still holds
-- what was taken. What the provider calls the job and where its result is are kept here, not handed to the phone.
--   provider  'google' or 'fal'; empty for rows from before (they are named after Google's own job and fetched as they were)
--   model     the model's id in studio/remix-core.js (MODELS)
--   own       yes: it runs on the person's own key (paid is 0); it is fetched with that key and no other. NEVER the key itself.
--   ref       what the provider calls the job: Google's job name, or the marketplace's address to ask about it
--   result    the marketplace's address to fetch the result from
-- Only the ai-media function (service role) reads or writes this table; row level security stays on with no policies.
-- Safe to run twice: add column if not exists. Old rows need nothing.
alter table public.ai_jobs add column if not exists provider text;
alter table public.ai_jobs add column if not exists model text;
alter table public.ai_jobs add column if not exists own boolean not null default false;
alter table public.ai_jobs add column if not exists ref text;
alter table public.ai_jobs add column if not exists result text;
