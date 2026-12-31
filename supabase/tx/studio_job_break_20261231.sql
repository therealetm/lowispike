-- 31 Dec 2026: a break is shown as a break (DECISIONS.md "Silence looks like silence"). studio_job_progress as in
-- studio_job_official_20261230.sql, with one difference: "stuck" keeps the seconds until the assistant goes on by itself (left) and a
-- fresh count (done, of). Before, both were thrown away, so the app could not say when it goes on.
create or replace function public.studio_job_progress(p_uid uuid, p_id uuid, p_stage text, p_left integer, p_done integer, p_of integer, p_why text default null)
returns jsonb language plpgsql security definer set search_path = '' as $f$
declare r public.studio_assistant_jobs%rowtype; stuck boolean := p_stage = 'stuck'; was text; told integer; tell boolean := false; st text;
begin
  if p_stage is null or p_stage !~ '^[a-z_]{2,24}$' then return null; end if;
  select * into r from public.studio_assistant_jobs j where j.id = p_id and j.uid = p_uid and j.state in ('queued','working','preview_ready','approved') for update;
  if not found then return null; end if;
  if stuck then
    was := case when r.progress->>'stage' = 'stuck' then r.progress->>'was' else r.progress->>'stage' end;
    told := case when jsonb_typeof(r.reports->'stuck') = 'number' then (r.reports->>'stuck')::integer else 0 end;
    tell := r.state <> 'preview_ready' and r.progress->>'stage' is distinct from 'stuck' and told < 3;
  end if;
  update public.studio_assistant_jobs j
     set progress = jsonb_strip_nulls(jsonb_build_object('stage', p_stage, 'at', now(), 'by', 'say',
           'was', case when stuck then was end, 'why', case when stuck then nullif(left(trim(coalesce(p_why,'')), 200), '') end,
           'left', case when p_left between 1 and 7200 then p_left end,
           'done', case when p_done between 0 and 999 then to_jsonb(p_done) when stuck then r.progress->'done' end,
           'of', case when p_of between 1 and 999 then to_jsonb(p_of) when stuck then r.progress->'of' end)),
         reports = case when tell then j.reports || jsonb_build_object('stuck', told + 1) else j.reports end,
         state = case when j.state = 'queued' then 'working' else j.state end,
         started_at = case when j.state in ('queued','working') then coalesce(j.started_at, now()) else j.started_at end,
         official_started_at = case when j.state = 'approved' then coalesce(j.official_started_at, now()) else j.official_started_at end,
         seen_at = now(), updated_at = now()
   where j.id = r.id returning j.state into st;
  return jsonb_build_object('state', st, 'tell', tell);
end $f$;
revoke all on function public.studio_job_progress(uuid,uuid,text,integer,integer,integer,text) from public, anon, authenticated;
grant execute on function public.studio_job_progress(uuid,uuid,text,integer,integer,integer,text) to service_role;

-- studio_job_clip as in studio_job_six_20261231.sql, with one difference: a clip that is sent in the middle of the announced break of an
-- hour was made before it. It is kept and counted, and the break stays a break until it is over or the assistant says its next step.
create or replace function public.studio_job_clip(p_uid uuid, p_id uuid, p_n integer, p_name text, p_sec numeric, p_of integer)
returns jsonb language plpgsql security definer set search_path = '' as $f$
declare r public.studio_assistant_jobs%rowtype; c jsonb; n integer; held boolean;
begin
  if p_n is null or p_n not between 1 and 24 or p_name !~ '^clip-[0-9]{1,2}\.mp4$' then return jsonb_build_object('error','bad'); end if;
  select * into r from public.studio_assistant_jobs j where j.id = p_id and j.uid = p_uid and j.state in ('approved','official_ready') for update;
  if not found then return jsonb_build_object('error','not_approved'); end if;
  c := coalesce(case when jsonb_typeof(r.reports->'clips') = 'object' then r.reports->'clips' end, '{}'::jsonb)
    || jsonb_build_object(p_n::text, jsonb_build_object('name', p_name, 'sec', round(greatest(0, least(coalesce(p_sec, 0), 60)), 1), 'at', now()));
  n := (select count(*) from jsonb_object_keys(c));
  held := coalesce(r.progress->>'stage' = 'stuck' and r.progress->>'why' ~* '(hour|stund|hora)'
    and (r.progress->>'at')::timestamptz + make_interval(secs => coalesce((r.progress->>'left')::integer, 3900)) > now(), false);
  update public.studio_assistant_jobs j
     set reports = j.reports || jsonb_build_object('clips', c), seen_at = now(), updated_at = now(),
         official_started_at = case when j.state = 'approved' then coalesce(j.official_started_at, now()) else j.official_started_at end,
         progress = case when j.state = 'approved' and held then j.progress || jsonb_build_object('done', n)
                         when j.state = 'approved' then jsonb_strip_nulls(jsonb_build_object('stage', 'video', 'at', now(), 'by', 'say', 'done', n, 'of', case when p_of between 1 and 99 then greatest(p_of, n) end)) else j.progress end
   where j.id = r.id;
  return jsonb_build_object('state', r.state, 'here', n);
end $f$;
revoke all on function public.studio_job_clip(uuid,uuid,integer,text,numeric,integer) from public, anon, authenticated;
grant execute on function public.studio_job_clip(uuid,uuid,integer,text,numeric,integer) to service_role;

notify pgrst, 'reload schema';
select 'break: closed to people ' || not (has_function_privilege('authenticated', 'public.studio_job_clip(uuid,uuid,integer,text,numeric,integer)', 'execute') or has_function_privilege('authenticated', 'public.studio_job_progress(uuid,uuid,text,integer,integer,integer,text)', 'execute')) as check;
