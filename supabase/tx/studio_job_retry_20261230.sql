-- 30 Dec 2026 (night, Emmanuel, voice call): the Tinder-style picture check. The person swiped through the preview's
-- pictures (right = keep, down = wrong) and tapped "Retry the wrong ones": exactly the rejected slots are kept with the
-- job (reports.retry {n, slots: [{slot, position}], at}) and the job goes back to queued, so the assistant remakes ONLY
-- those pictures (same file names, same places) and sends the whole preview again. Images only: no video seconds, and
-- the preview before stays until the new one takes its place. p_retry is checked by the server function
-- (connect-core retryFrom): only stills that are really on this job, each once, in the order of the video.
-- -> {state, n, watching} or {error: 'not_there' | 'limit' | 'bad'}
create or replace function public.studio_job_retry(p_uid uuid, p_id uuid, p_retry jsonb, p_max integer)
returns jsonb language plpgsql security definer set search_path = '' as $f$
declare r public.studio_assistant_jobs%rowtype; n integer;
begin
  if p_retry is null or jsonb_typeof(p_retry) <> 'object' or jsonb_typeof(p_retry->'slots') is distinct from 'array'
     or jsonb_array_length(p_retry->'slots') not between 1 and 24 or octet_length(p_retry::text) > 3000 then return jsonb_build_object('error','bad'); end if;
  select * into r from public.studio_assistant_jobs j where j.id = p_id and j.uid = p_uid and j.state = 'preview_ready' for update;
  if not found then return jsonb_build_object('error','not_there'); end if;
  n := public.studio_video_num(r.reports->'retry'->'n')::integer; if n >= least(greatest(coalesce(p_max, 0), 1), 20) then return jsonb_build_object('error','limit'); end if;
  update public.studio_assistant_jobs j
     set state = 'queued', started_at = null, preview_at = null, progress = null, updated_at = now(),
         reports = (j.reports - 'preview' - 'stuck') || jsonb_build_object('retry', jsonb_build_object('n', n + 1, 'at', now(), 'slots', p_retry->'slots'))
   where j.id = r.id;
  return jsonb_build_object('state','queued','n', n + 1, 'watching', coalesce(r.seen_at > now() - interval '90 seconds', false));
end $f$;
revoke all on function public.studio_job_retry(uuid,uuid,jsonb,integer) from public, anon, authenticated;
grant execute on function public.studio_job_retry(uuid,uuid,jsonb,integer) to service_role;
