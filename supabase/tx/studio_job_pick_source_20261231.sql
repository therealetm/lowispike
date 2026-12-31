-- 31 Dec 2026: studio_job_pick once more, with room for where the picked text is from (pick.source: any saved video of the person).
-- Only the size limit changed (4000 -> 9000 bytes); everything else is as in studio_job_text_20261230.sql.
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
