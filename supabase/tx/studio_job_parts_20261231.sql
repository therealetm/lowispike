-- 31 Dec 2026: every part of a talking video is checked by itself (DECISIONS.md). studio_job_check: what the assistant saw in one part and
-- whether it passed, kept with the job as reports.checks {"2": {ok, why, made, tool, sync, saw, tries, at}}. tries counts since the video was
-- sent back the last time. The bar counts only parts that passed since then. A part that fails leaves the clips that are kept alone.
create or replace function public.studio_job_check(p_uid uuid, p_id uuid, p_n integer, p_check jsonb, p_of integer)
returns jsonb language plpgsql security definer set search_path = '' as $f$
declare r public.studio_assistant_jobs%rowtype; c jsonb; old jsonb; since timestamptz; t integer; n integer; held boolean;
begin
  if p_n is null or p_n not between 1 and 24 or p_check is null or jsonb_typeof(p_check) <> 'object' or jsonb_typeof(p_check->'ok') is distinct from 'boolean'
     or octet_length(p_check::text) > 4000 then return jsonb_build_object('error','bad'); end if;
  select * into r from public.studio_assistant_jobs j where j.id = p_id and j.uid = p_uid and j.state in ('approved','official_ready') for update;
  if not found then return jsonb_build_object('error','not_approved'); end if;
  since := coalesce((r.reports->'redo'->>'at')::timestamptz, '-infinity'::timestamptz);
  c := coalesce(case when jsonb_typeof(r.reports->'checks') = 'object' then r.reports->'checks' end, '{}'::jsonb); old := c->p_n::text;
  t := 1 + case when jsonb_typeof(old->'tries') = 'number' and (old->>'at')::timestamptz >= since then (old->>'tries')::integer else 0 end;
  c := c || jsonb_build_object(p_n::text, p_check || jsonb_build_object('tries', least(t, 99), 'at', now()));
  n := (select count(*) from jsonb_each(c) e where e.value->'ok' = 'true'::jsonb and (e.value->>'at')::timestamptz >= since);
  held := coalesce(r.progress->>'stage' = 'stuck' and r.progress->>'why' ~* '(hour|stund|hora)'
    and (r.progress->>'at')::timestamptz + make_interval(secs => coalesce((r.progress->>'left')::integer, 3900)) > now(), false);
  update public.studio_assistant_jobs j
     set reports = j.reports || jsonb_build_object('checks', c), seen_at = now(), updated_at = now(),
         official_started_at = case when j.state = 'approved' then coalesce(j.official_started_at, now()) else j.official_started_at end,
         progress = case when j.state = 'approved' and held then j.progress || jsonb_build_object('done', n)
                         when j.state = 'approved' then jsonb_strip_nulls(jsonb_build_object('stage', 'video', 'at', now(), 'by', 'say', 'done', n, 'of', case when p_of between 1 and 99 then greatest(p_of, n) end)) else j.progress end
   where j.id = r.id;
  return jsonb_build_object('state', r.state, 'tries', t, 'passed', n);
end $f$;
revoke all on function public.studio_job_check(uuid,uuid,integer,jsonb,integer) from public, anon, authenticated;
grant execute on function public.studio_job_check(uuid,uuid,integer,jsonb,integer) to service_role;

notify pgrst, 'reload schema';
select 'parts: closed to people ' || not has_function_privilege('authenticated', 'public.studio_job_check(uuid,uuid,integer,jsonb,integer)', 'execute') as done;
