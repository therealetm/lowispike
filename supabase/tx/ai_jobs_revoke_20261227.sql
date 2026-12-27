-- 27 Dec 2026 (night): the check of ai_jobs_provider_20261227.sql answered "nothing_granted_to_the_phone: false".
-- Row level security is on with no policies, so no phone could read or write a row; the table still carried the default
-- grants for anon and authenticated. Only the ai-media function (service role) uses this table, so the grants go.
-- Safe to run twice.
revoke all on table public.ai_jobs from anon, authenticated;
