-- 31 Dec 2026: another number of B-rolls (DECISIONS.md "How many B-rolls"). studio_job_again as in studio_voice_again_20261231.sql, with one
-- difference: rolls (0 to 8) is kept in the job as broll_n, and the pictures above the new number no longer belong to the preview.
create or replace function public.studio_job_again(p_uid uuid, p_id uuid, p_change jsonb, p_max integer)
returns jsonb language plpgsql security definer set search_path = '' as $f$
declare r public.studio_assistant_jobs%rowtype; n integer; sh integer := public.studio_video_num(p_change->'short')::integer; old jsonb;
  ro integer := case when jsonb_typeof(p_change->'rolls') = 'number' and (p_change->>'rolls')::numeric between 0 and 8 then round((p_change->>'rolls')::numeric)::integer end;
begin
  if p_change is null or jsonb_typeof(p_change) <> 'object' or octet_length(p_change::text) > 3000 then return jsonb_build_object('error','bad'); end if;
  select * into r from public.studio_assistant_jobs j where j.id = p_id and j.uid = p_uid and j.state = 'preview_ready' for update;
  if not found then return jsonb_build_object('error','not_there'); end if;
  n := public.studio_video_num(r.reports->'change'->'n')::integer; if n >= least(greatest(coalesce(p_max, 0), 1), 20) then return jsonb_build_object('error','limit'); end if;
  old := jsonb_strip_nulls(jsonb_build_object('words', nullif(left(coalesce(r.reports->'preview'->>'words',''), 4000), ''), 'voice', nullif(left(coalesce(r.reports->'preview'->>'voice',''), 60), ''),
    'voice_id', nullif(left(coalesce(r.reports->'preview'->>'voice_id',''), 100), '')));
  update public.studio_assistant_jobs j
     set state = 'queued', started_at = null, preview_at = null, progress = null, updated_at = now(),
         payload = j.payload || case when sh >= 5 then jsonb_build_object('short', least(sh, 90)) else '{}'::jsonb end || case when ro is not null then jsonb_build_object('broll_n', ro) else '{}'::jsonb end,
         files = case when ro is null or jsonb_typeof(j.files) <> 'array' then j.files else coalesce((select jsonb_agg(f.x order by f.o) from jsonb_array_elements(j.files) with ordinality f(x, o)
           where coalesce(substring(coalesce(f.x->>'name', regexp_replace(f.x->>'path', '^.*/', '')) from '^still-([0-9]{1,2})[.]')::integer, 0) <= ro + 1), '[]'::jsonb) end,
         reports = (j.reports - 'preview' - 'stuck' - 'retry') || jsonb_build_object('change', jsonb_strip_nulls(jsonb_build_object('n', n + 1, 'at', now(),
           'why', case when jsonb_typeof(p_change->'why') = 'array' and jsonb_array_length(p_change->'why') between 1 and 8 then p_change->'why' end,
           'before', case when old <> '{}'::jsonb then old end,
           'note', nullif(left(coalesce(p_change->>'note',''), 300), ''), 'short', case when sh >= 5 then least(sh, 90) end, 'rolls', ro)))
   where j.id = r.id;
  return jsonb_build_object('state','queued','n', n + 1, 'watching', coalesce(r.seen_at > now() - interval '90 seconds', false));
end $f$;
revoke all on function public.studio_job_again(uuid,uuid,jsonb,integer) from public, anon, authenticated;
grant execute on function public.studio_job_again(uuid,uuid,jsonb,integer) to service_role;

notify pgrst, 'reload schema';
select 'b-rolls: closed to people ' || not has_function_privilege('authenticated', 'public.studio_job_again(uuid,uuid,jsonb,integer)', 'execute') as done;
