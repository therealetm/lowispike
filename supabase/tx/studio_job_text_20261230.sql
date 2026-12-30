-- 30 Dec 2026 (night, Emmanuel, side chat): the text picker. Three small functions on public.studio_assistant_jobs:
-- studio_job_pick: the person confirmed a text in the app. It is kept in the payload (pick {script_id, words, lang})
--   and is the only text a preview may use. On a job whose preview is already here, the job goes back to queued and
--   the old preview is marked old (reports.pick.stale): a new preview is made with the new words, never silently the
--   old voiceover. On a job that still waits or is being made, only the payload changes.
-- studio_job_textask: translate / remix / other videos of this creator: work for the person's assistant, kept in
--   reports.textask {kind, lang, n, at}; the state does not change (the assistant sees it in the job's status).
-- studio_job_textback: the assistant's answer, kept in reports.textback {words|candidates, at}; the picker shows it
--   as the current suggestion until the person taps "Use this text" (studio_job_pick).
-- All three are checked by the server function first (connect-core pickFrom / textaskFrom / textbackFrom).
create or replace function public.studio_job_pick(p_uid uuid, p_id uuid, p_pick jsonb, p_max integer)
returns jsonb language plpgsql security definer set search_path = '' as $f$
declare r public.studio_assistant_jobs%rowtype; n integer;
begin
  if p_pick is null or jsonb_typeof(p_pick) <> 'object' or coalesce(p_pick->>'words','') = '' or octet_length(p_pick::text) > 4000 then return jsonb_build_object('error','bad'); end if;
  select * into r from public.studio_assistant_jobs j where j.id = p_id and j.uid = p_uid and j.state in ('queued','working','preview_ready') for update;
  if not found then return jsonb_build_object('error','not_there'); end if;
  n := public.studio_video_num(r.reports->'pick'->'n')::integer; if n >= least(greatest(coalesce(p_max, 0), 1), 30) then return jsonb_build_object('error','limit'); end if;
  update public.studio_assistant_jobs j
     set state = case when j.state = 'preview_ready' then 'queued' else j.state end,
         started_at = case when j.state = 'preview_ready' then null else j.started_at end,
         preview_at = case when j.state = 'preview_ready' then null else j.preview_at end,
         progress = case when j.state = 'preview_ready' then null else j.progress end,
         payload = j.payload || jsonb_build_object('pick', p_pick),
         reports = (case when j.state = 'preview_ready' then j.reports - 'preview' - 'stuck' else j.reports end)
           || jsonb_build_object('pick', jsonb_build_object('n', n + 1, 'at', now(), 'stale', j.state = 'preview_ready', 'script_id', coalesce(p_pick->>'script_id','')))
           - 'textask' - 'textback',
         updated_at = now()
   where j.id = r.id;
  return jsonb_build_object('state', case when r.state = 'preview_ready' then 'queued' else r.state end, 'n', n + 1,
    'watching', coalesce(r.seen_at > now() - interval '90 seconds', false));
end $f$;
revoke all on function public.studio_job_pick(uuid,uuid,jsonb,integer) from public, anon, authenticated;
grant execute on function public.studio_job_pick(uuid,uuid,jsonb,integer) to service_role;

create or replace function public.studio_job_textask(p_uid uuid, p_id uuid, p_ask jsonb, p_max integer)
returns jsonb language plpgsql security definer set search_path = '' as $f$
declare r public.studio_assistant_jobs%rowtype; n integer;
begin
  if p_ask is null or jsonb_typeof(p_ask) <> 'object' or coalesce(p_ask->>'kind','') not in ('translate','remix','creator') then return jsonb_build_object('error','bad'); end if;
  select * into r from public.studio_assistant_jobs j where j.id = p_id and j.uid = p_uid and j.state in ('queued','working','preview_ready') for update;
  if not found then return jsonb_build_object('error','not_there'); end if;
  n := public.studio_video_num(r.reports->'textask'->'n')::integer; if n >= least(greatest(coalesce(p_max, 0), 1), 30) then return jsonb_build_object('error','limit'); end if;
  update public.studio_assistant_jobs j
     set reports = (j.reports - 'textback') || jsonb_build_object('textask', jsonb_strip_nulls(jsonb_build_object('n', n + 1, 'at', now(), 'kind', p_ask->>'kind', 'lang', nullif(coalesce(p_ask->>'lang',''), '')))),
         updated_at = now()
   where j.id = r.id;
  return jsonb_build_object('state', r.state, 'n', n + 1, 'watching', coalesce(r.seen_at > now() - interval '90 seconds', false));
end $f$;
revoke all on function public.studio_job_textask(uuid,uuid,jsonb,integer) from public, anon, authenticated;
grant execute on function public.studio_job_textask(uuid,uuid,jsonb,integer) to service_role;

create or replace function public.studio_job_textback(p_uid uuid, p_id uuid, p_back jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $f$
declare r public.studio_assistant_jobs%rowtype;
begin
  if p_back is null or jsonb_typeof(p_back) <> 'object' or octet_length(p_back::text) > 12000 then return jsonb_build_object('error','bad'); end if;
  select * into r from public.studio_assistant_jobs j where j.id = p_id and j.uid = p_uid and j.state in ('queued','working','preview_ready') for update;
  if not found then return jsonb_build_object('error','not_there'); end if;
  if jsonb_typeof(r.reports->'textask') is distinct from 'object' then return jsonb_build_object('error','no_ask'); end if;
  update public.studio_assistant_jobs j
     set reports = (j.reports - 'textask') || jsonb_build_object('textback', p_back || jsonb_build_object('at', now(), 'kind', r.reports->'textask'->>'kind')),
         updated_at = now()
   where j.id = r.id;
  return jsonb_build_object('state', r.state);
end $f$;
revoke all on function public.studio_job_textback(uuid,uuid,jsonb) from public, anon, authenticated;
grant execute on function public.studio_job_textback(uuid,uuid,jsonb) to service_role;
