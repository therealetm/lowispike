-- 31 Dec 2026: only the voice of a preview is made again, or all its pictures are checked (DECISIONS.md "The assistant checks the pictures").
-- New in studio_job_again: `before` keeps the words and the voice of the preview that goes back, because its report is dropped here; and the
-- newest wish is the only one that counts (an older list of marked pictures goes). studio_job_pick: a new text ends an older wish.
create or replace function public.studio_job_again(p_uid uuid, p_id uuid, p_change jsonb, p_max integer)
returns jsonb language plpgsql security definer set search_path = '' as $f$
declare r public.studio_assistant_jobs%rowtype; n integer; sh integer := public.studio_video_num(p_change->'short')::integer; old jsonb;
begin
  if p_change is null or jsonb_typeof(p_change) <> 'object' or octet_length(p_change::text) > 3000 then return jsonb_build_object('error','bad'); end if;
  select * into r from public.studio_assistant_jobs j where j.id = p_id and j.uid = p_uid and j.state = 'preview_ready' for update;
  if not found then return jsonb_build_object('error','not_there'); end if;
  n := public.studio_video_num(r.reports->'change'->'n')::integer; if n >= least(greatest(coalesce(p_max, 0), 1), 20) then return jsonb_build_object('error','limit'); end if;
  old := jsonb_strip_nulls(jsonb_build_object('words', nullif(left(coalesce(r.reports->'preview'->>'words',''), 4000), ''), 'voice', nullif(left(coalesce(r.reports->'preview'->>'voice',''), 60), ''),
    'voice_id', nullif(left(coalesce(r.reports->'preview'->>'voice_id',''), 100), '')));
  update public.studio_assistant_jobs j
     set state = 'queued', started_at = null, preview_at = null, progress = null, updated_at = now(),
         payload = case when sh >= 5 then j.payload || jsonb_build_object('short', least(sh, 90)) else j.payload end,
         reports = (j.reports - 'preview' - 'stuck' - 'retry') || jsonb_build_object('change', jsonb_strip_nulls(jsonb_build_object('n', n + 1, 'at', now(),
           'why', case when jsonb_typeof(p_change->'why') = 'array' and jsonb_array_length(p_change->'why') between 1 and 8 then p_change->'why' end,
           'before', case when old <> '{}'::jsonb then old end,
           'note', nullif(left(coalesce(p_change->>'note',''), 300), ''), 'short', case when sh >= 5 then least(sh, 90) end)))
   where j.id = r.id;
  return jsonb_build_object('state','queued','n', n + 1, 'watching', coalesce(r.seen_at > now() - interval '90 seconds', false));
end $f$;
revoke all on function public.studio_job_again(uuid,uuid,jsonb,integer) from public, anon, authenticated;
grant execute on function public.studio_job_again(uuid,uuid,jsonb,integer) to service_role;

create or replace function public.studio_job_pick(p_uid uuid, p_id uuid, p_pick jsonb, p_max integer)
returns jsonb language plpgsql security definer set search_path = '' as $f$
declare r public.studio_assistant_jobs%rowtype; n integer;
begin
  if p_pick is null or jsonb_typeof(p_pick) <> 'object' or coalesce(p_pick->>'words','') = '' or octet_length(p_pick::text) > 9000 then return jsonb_build_object('error','bad'); end if;
  select * into r from public.studio_assistant_jobs j where j.id = p_id and j.uid = p_uid and j.state in ('queued','working','preview_ready') for update;
  if not found then return jsonb_build_object('error','not_there'); end if;
  n := public.studio_video_num(r.reports->'pick'->'n')::integer; if n >= least(greatest(coalesce(p_max, 0), 1), 30) then return jsonb_build_object('error','limit'); end if;
  update public.studio_assistant_jobs j
     set state = case when j.state = 'preview_ready' then 'queued' else j.state end,
         started_at = case when j.state = 'preview_ready' then null else j.started_at end,
         preview_at = case when j.state = 'preview_ready' then null else j.preview_at end,
         progress = case when j.state = 'preview_ready' then null else j.progress end,
         payload = j.payload || jsonb_build_object('pick', p_pick),
         -- the count of changes stays (its limit), the wish itself goes
         reports = (case when j.state = 'preview_ready' then j.reports - 'preview' - 'stuck' - 'retry' || case when j.reports ? 'change' then jsonb_build_object('change', jsonb_build_object('n', coalesce(j.reports->'change'->'n', '1'::jsonb))) else '{}'::jsonb end else j.reports end)
           || jsonb_build_object('pick', jsonb_build_object('n', n + 1, 'at', now(), 'stale', j.state = 'preview_ready', 'script_id', coalesce(p_pick->>'script_id','')))
           - 'textask' - 'textback',
         updated_at = now()
   where j.id = r.id;
  return jsonb_build_object('state', case when r.state = 'preview_ready' then 'queued' else r.state end, 'n', n + 1,
    'watching', coalesce(r.seen_at > now() - interval '90 seconds', false));
end $f$;
revoke all on function public.studio_job_pick(uuid,uuid,jsonb,integer) from public, anon, authenticated;
grant execute on function public.studio_job_pick(uuid,uuid,jsonb,integer) to service_role;

notify pgrst, 'reload schema';
select 'voice again: closed to people ' || not has_function_privilege('authenticated', 'public.studio_job_again(uuid,uuid,jsonb,integer)', 'execute') as done;
