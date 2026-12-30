-- 30 Dec 2026: "the finished video is the approved one, moving" (DECISIONS.md). What the database keeps for it:
--   the whole spoken text of a preview (reports may be larger), "stuck" with one sentence why, a finished video that is sent back once
--   more (studio_job_redo), and a difference between "it opened the page" and "it said something".
-- Comes after studio_job_flow_20261229.sql and BEFORE the function studio-mcp of the same day. The function of the day before works on
-- with it: everything here has the names and the arguments it knows, the new one (p_why) may be left out.
-- Service role only: nobody reads or writes these rows from a phone. Safe to run twice.

alter table public.studio_assistant_jobs drop constraint if exists studio_assistant_jobs_notes;
alter table public.studio_assistant_jobs add constraint studio_assistant_jobs_notes
  check (pg_column_size(reports) <= 16000 and (progress is null or pg_column_size(progress) <= 2000));

-- As before, and the first note says that it only opened the page (by: open). Nothing came for four minutes after that? Then it has
-- not started (connect-core.js barOf).
create or replace function public.studio_job_seen(p_uid uuid, p_id uuid, p_pick boolean)
returns jsonb language plpgsql security definer set search_path = '' as $f$
declare r public.studio_assistant_jobs%rowtype; pick jsonb := jsonb_build_object('stage','picked_up','at',now(),'by','open');
begin
  select * into r from public.studio_assistant_jobs j where j.id = p_id and j.uid = p_uid and j.state <> 'deleted' for update;
  if not found then return null; end if;
  if p_pick and r.state = 'queued' then
    update public.studio_assistant_jobs j set state = 'working', started_at = coalesce(j.started_at, now()), seen_at = now(), progress = pick, updated_at = now() where j.id = r.id returning * into r;
  elsif p_pick and r.state = 'approved' and r.official_started_at is null then
    update public.studio_assistant_jobs j set official_started_at = now(), seen_at = now(), progress = pick, updated_at = now() where j.id = r.id returning * into r;
  else
    update public.studio_assistant_jobs j set seen_at = now() where j.id = r.id;
  end if;
  return jsonb_build_object('state', r.state, 'always', public.studio_assistant_always(p_uid, null));
end $f$;
revoke all on function public.studio_job_seen(uuid,uuid,boolean) from public, anon, authenticated;
grant execute on function public.studio_job_seen(uuid,uuid,boolean) to service_role;

-- "I am at this step now", and from today also "I cannot go on": p_stage 'stuck' with p_why, one plain sentence. The step it was at stays
-- known (was). -> {state, tell} or null. tell: the person's phones may be told now. That is true once for every time it stops, three
-- times for one video at most, and never while a preview waits for their OK.
drop function if exists public.studio_job_progress(uuid,uuid,text,integer,integer,integer);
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
           'left', case when not stuck and p_left between 1 and 7200 then p_left end,
           'done', case when stuck then r.progress->'done' when p_done between 0 and 999 then to_jsonb(p_done) end,
           'of', case when stuck then r.progress->'of' when p_of between 1 and 999 then to_jsonb(p_of) end)),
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

-- As before, with two differences. Single pictures that arrive are a word too: the clock of "nothing has come" starts again and a stop is
-- over. And with more than 24 files the oldest go, no longer the ones that just came.
create or replace function public.studio_job_deliver(p_uid uuid, p_id uuid, p_phase text, p_files jsonb, p_report jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $f$
declare r public.studio_assistant_jobs%rowtype; alw boolean; fs jsonb; rep jsonb; secs integer; nx text; begun timestamptz; pr jsonb; stg text;
begin
  if p_files is null or jsonb_typeof(p_files) <> 'array' or p_phase not in ('preview','official','still','final') then return jsonb_build_object('error','gone'); end if;
  select * into r from public.studio_assistant_jobs j where j.id = p_id and j.uid = p_uid and j.state not in ('deleted','posted') for update;
  if not found then return jsonb_build_object('error','gone'); end if;
  alw := public.studio_assistant_always(p_uid, null);
  if p_phase = 'official' and r.state not in ('approved','official_ready') then return jsonb_build_object('error','not_approved','state',r.state); end if;
  select coalesce(jsonb_agg(x.f order by x.o), '[]'::jsonb) into fs from (
    select f, o from (
      select e.f, e.o from jsonb_array_elements(r.files) with ordinality as e(f, o)
       where not exists (select 1 from jsonb_array_elements(p_files) n(f) where n.f->>'path' = e.f->>'path')
         -- a new preview (or official video) takes the place of the one before
         and not (e.f->>'kind' = 'video' and coalesce(e.f->>'of','') = p_phase and exists (select 1 from jsonb_array_elements(p_files) n(f) where n.f->>'kind' = 'video'))
      union all
      select n.f, 1000 + n.o from jsonb_array_elements(p_files) with ordinality as n(f, o)) y
    order by (f->>'kind' = 'video') desc nulls last, o desc limit 24) x;
  if p_phase = 'still' then
    pr := r.progress;
    if r.state in ('working','approved') then
      stg := coalesce(case when pr->>'stage' = 'stuck' then pr->>'was' else pr->>'stage' end, 'picked_up');
      if stg = 'picked_up' then stg := case when r.state = 'approved' then 'video' else 'images' end; end if;
      pr := (coalesce(pr, '{}'::jsonb) - 'why' - 'was' - 'left') || jsonb_build_object('stage', stg, 'at', now(), 'by', 'say');
    end if;
    update public.studio_assistant_jobs j set files = fs, progress = pr, seen_at = now(), updated_at = now() where j.id = r.id;
    return jsonb_build_object('state', r.state, 'always', alw);
  end if;
  begun := case when p_phase = 'official' then coalesce(r.official_started_at, r.approved_at) else coalesce(r.started_at, r.created_at) end;
  /* the same video sent once more keeps its first time */
  secs := coalesce((r.reports->p_phase->>'sec')::integer, greatest(1, least(604800, round(extract(epoch from (now() - begun)))::integer)));
  rep := r.reports || jsonb_build_object(p_phase, coalesce(r.reports->p_phase, '{}'::jsonb) || case when jsonb_typeof(p_report) = 'object' then p_report else '{}'::jsonb end || jsonb_build_object('sec', secs));
  nx := case p_phase when 'final' then 'ready' when 'official' then 'official_ready'
        else case when r.state in ('approved','official_ready') then r.state when alw then 'approved' else 'preview_ready' end end;
  update public.studio_assistant_jobs j
     set files = fs, reports = rep, state = nx, seen_at = now(), updated_at = now(), progress = null,
         started_at = coalesce(j.started_at, j.created_at),
         preview_at = case when p_phase in ('preview','final') then coalesce(j.preview_at, now()) else j.preview_at end,
         approved_at = case when nx = 'approved' then coalesce(j.approved_at, now()) else j.approved_at end,
         approved_by = case when nx = 'approved' then coalesce(j.approved_by, 'always') else j.approved_by end,
         official_at = case when p_phase = 'official' then coalesce(j.official_at, now()) else j.official_at end
   where j.id = r.id;
  return jsonb_build_object('state', nx, 'always', alw, 'sec', secs);
end $f$;
revoke all on function public.studio_job_deliver(uuid,uuid,text,jsonb,jsonb) from public, anon, authenticated;
grant execute on function public.studio_job_deliver(uuid,uuid,text,jsonb,jsonb) to service_role;

-- "Something is wrong": the person sends a finished video back. It is approved again, with a note of what is wrong (reports.redo); its
-- clock starts anew, and what the video before it took is kept (before), so the numbers at the end stay true. The old video stays until
-- the new one takes its place. p_redo {why: [...], note}, checked by the server function. -> {state, n, watching} or {error: 'not_there' | 'limit' | 'bad'}
create or replace function public.studio_job_redo(p_uid uuid, p_id uuid, p_redo jsonb, p_max integer)
returns jsonb language plpgsql security definer set search_path = '' as $f$
declare r public.studio_assistant_jobs%rowtype; n integer; old jsonb; off jsonb; k text; sums jsonb := '{}'::jsonb; v numeric;
begin
  if p_redo is null or jsonb_typeof(p_redo) <> 'object' or jsonb_typeof(p_redo->'why') is distinct from 'array' or jsonb_array_length(p_redo->'why') not between 1 and 8
     or octet_length(p_redo::text) > 3000 then return jsonb_build_object('error','bad'); end if;
  select * into r from public.studio_assistant_jobs j where j.id = p_id and j.uid = p_uid and j.state = 'official_ready' for update;
  if not found then return jsonb_build_object('error','not_there'); end if;
  old := coalesce(r.reports->'redo', '{}'::jsonb); off := coalesce(r.reports->'official', '{}'::jsonb);
  n := case when jsonb_typeof(old->'n') = 'number' then (old->>'n')::integer else 0 end;
  if n >= least(greatest(coalesce(p_max, 0), 1), 20) then return jsonb_build_object('error','limit'); end if;
  foreach k in array array['images','videos','credits','money'] loop
    v := case when jsonb_typeof(old->'before'->k) = 'number' then (old->'before'->>k)::numeric else 0 end
       + case when jsonb_typeof(off->k) = 'number' then (off->>k)::numeric else 0 end;
    if v > 0 then sums := sums || jsonb_build_object(k, v); end if;
  end loop;
  if coalesce(off->>'currency', old->'before'->>'currency') is not null then sums := sums || jsonb_build_object('currency', coalesce(off->>'currency', old->'before'->>'currency')); end if;
  update public.studio_assistant_jobs j
     set state = 'approved', approved_at = now(), approved_by = 'person', official_started_at = null, official_at = null, progress = null, updated_at = now(),
         reports = (j.reports - 'official' - 'stuck') || jsonb_build_object('redo', jsonb_strip_nulls(jsonb_build_object('n', n + 1, 'why', p_redo->'why',
           'note', nullif(left(coalesce(p_redo->>'note',''), 300), ''), 'at', now(), 'before', case when sums <> '{}'::jsonb then sums end)))
   where j.id = r.id;
  return jsonb_build_object('state','approved','n', n + 1, 'watching', coalesce(r.seen_at > now() - interval '90 seconds', false));
end $f$;
revoke all on function public.studio_job_redo(uuid,uuid,jsonb,integer) from public, anon, authenticated;
grant execute on function public.studio_job_redo(uuid,uuid,jsonb,integer) to service_role;

notify pgrst, 'reload schema';
select 'official video ok' as done, (select count(*) from public.studio_assistant_jobs) as jobs;
