-- 1 Jan 2027: the overnight 3D video (DECISIONS.md). The person's figure and world stand in their own row (studio_assistant_me.axiom), and
-- five functions learn one thing each, everything else in them is as it was:
--   studio_me            keeps and answers axiom: {"figure": {...}, "world": {...}}
--   studio_job_progress  the time left may be a whole day (was two hours)
--   studio_job_deliver   "Always approve" never starts a render of hours
--   studio_job_approve   only one render at a time for a person: {error: 'one_render'}
--   studio_job_expect    a render of hours says nothing about how long the other videos take
-- and one is new: studio_job_simple, the person takes the simple version of a render that cannot be finished.
-- Service role only. Safe to run twice. Comes after studio_day_film_20270101.sql.
alter table public.studio_assistant_me add column if not exists axiom jsonb;
alter table public.studio_assistant_me drop constraint if exists studio_assistant_me_axiom;
alter table public.studio_assistant_me add constraint studio_assistant_me_axiom check (axiom is null or (jsonb_typeof(axiom) = 'object' and pg_column_size(axiom) <= 4000));

create or replace function public.studio_me(p_uid uuid, p_patch jsonb default null)
returns jsonb language plpgsql security definer set search_path = '' as $f$
declare r public.studio_assistant_me%rowtype;
begin
  if p_uid is null then return '{}'::jsonb; end if;
  if p_patch is not null and jsonb_typeof(p_patch) = 'object' then
    insert into public.studio_assistant_me (uid) values (p_uid) on conflict (uid) do nothing;
    update public.studio_assistant_me m set changed_at = now(),
      photos = case when p_patch ? 'photos' then case when jsonb_typeof(p_patch->'photos') = 'array' then p_patch->'photos' else '[]'::jsonb end else m.photos end,
      voice = case when p_patch ? 'voice' then case when jsonb_typeof(p_patch->'voice') = 'object' then p_patch->'voice' else '{}'::jsonb end else m.voice end,
      sample = case when p_patch ? 'sample' then nullif(p_patch->'sample', 'null'::jsonb) else m.sample end,
      used = case when p_patch ? 'used' then nullif(p_patch->'used', 'null'::jsonb) else m.used end,
      places = case when p_patch ? 'places' then case when jsonb_typeof(p_patch->'places') = 'array' then p_patch->'places' else '[]'::jsonb end else m.places end,
      place = case when p_patch ? 'place' then p_patch->>'place' else m.place end,
      offer = case when p_patch ? 'offer' then nullif(p_patch->'offer', 'null'::jsonb) else m.offer end,
      scan = case when p_patch ? 'scan' then nullif(p_patch->'scan', 'null'::jsonb) else m.scan end,
      talk = case when p_patch ? 'talk' then nullif(p_patch->'talk', 'null'::jsonb) else m.talk end,
      axiom = case when p_patch ? 'axiom' then nullif(p_patch->'axiom', 'null'::jsonb) else m.axiom end
    where m.uid = p_uid;
  end if;
  select * into r from public.studio_assistant_me m where m.uid = p_uid;
  if not found then return '{}'::jsonb; end if;
  return jsonb_build_object('photos', r.photos, 'voice', r.voice, 'sample', r.sample, 'used', r.used, 'places', r.places, 'place', r.place, 'offer', r.offer, 'scan', r.scan, 'talk', r.talk, 'axiom', r.axiom);
end $f$;
revoke all on function public.studio_me(uuid,jsonb) from public, anon, authenticated;
grant execute on function public.studio_me(uuid,jsonb) to service_role;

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
           'left', case when p_left between 1 and 86400 then p_left end,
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

create or replace function public.studio_job_deliver(p_uid uuid, p_id uuid, p_phase text, p_files jsonb, p_report jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $f$
declare r public.studio_assistant_jobs%rowtype; alw boolean; fs jsonb; rep jsonb; secs integer; nx text; begun timestamptz; pr jsonb; stg text; held boolean := false; want numeric;
begin
  if p_files is null or jsonb_typeof(p_files) <> 'array' or p_phase not in ('preview','official','still','final') then return jsonb_build_object('error','gone'); end if;
  select * into r from public.studio_assistant_jobs j where j.id = p_id and j.uid = p_uid and j.state not in ('deleted','posted') for update;
  if not found then return jsonb_build_object('error','gone'); end if;
  alw := public.studio_assistant_always(p_uid, null) and r.kind <> 'axiom_video';      /* hours of work never start without the person's own tap */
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
  /* "Always approve" stays inside the week: a video that would go over it waits for the person like any other */
  if p_phase = 'preview' and alw and r.state not in ('approved','official_ready') then
    want := public.studio_video_num(rep->'preview'->'need'); held := want > 0 and not public.studio_video_fits(p_uid, want, r.id);
    rep := jsonb_set(rep, '{preview,held}', to_jsonb(held)); alw := not held;
  end if;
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
  return jsonb_build_object('state', nx, 'always', alw, 'sec', secs, 'held', held);
end $f$;
revoke all on function public.studio_job_deliver(uuid,uuid,text,jsonb,jsonb) from public, anon, authenticated;
grant execute on function public.studio_job_deliver(uuid,uuid,text,jsonb,jsonb) to service_role;

create or replace function public.studio_job_approve(p_uid uuid, p_id uuid, p_need numeric default null, p_loop integer default null, p_sure boolean default null)
returns jsonb language plpgsql security definer set search_path = '' as $f$
declare r public.studio_assistant_jobs%rowtype; need numeric; lp integer := case when p_loop between 5 and 45 then p_loop end;
begin
  select * into r from public.studio_assistant_jobs j where j.id = p_id and j.uid = p_uid and j.state in ('preview_ready','approved') for update;
  if not found then return null; end if;
  if r.state = 'preview_ready' then
    if r.kind = 'axiom_video' then
      perform pg_advisory_xact_lock(hashtextextended('studio_axiom:' || p_uid::text, 0));
      if exists (select 1 from public.studio_assistant_jobs j where j.uid = p_uid and j.kind = 'axiom_video' and j.state = 'approved' and j.id <> r.id) then return jsonb_build_object('error','one_render'); end if;
    end if;
    need := greatest(coalesce(p_need, public.studio_video_num(r.reports->'preview'->'need')), 0);
    if p_sure is false and not public.studio_video_fits(p_uid, need, r.id) then return jsonb_build_object('error','over','need', need); end if;
    update public.studio_assistant_jobs j set state = 'approved', approved_at = now(), approved_by = 'person', progress = null, updated_at = now(),
        payload = case when p_loop is null then j.payload when lp is null then j.payload - 'loop' else j.payload || jsonb_build_object('loop', lp) end,
        reports = case when j.reports ? 'preview' then jsonb_set(j.reports, '{preview,need}', to_jsonb(least(need, 3600))) else j.reports || jsonb_build_object('preview', jsonb_build_object('need', least(need, 3600))) end
     where j.id = r.id;
  end if;
  return jsonb_build_object('state','approved','watching', coalesce(r.seen_at > now() - interval '90 seconds', false));
end $f$;
revoke all on function public.studio_job_approve(uuid,uuid,numeric,integer,boolean) from public, anon, authenticated;
grant execute on function public.studio_job_approve(uuid,uuid,numeric,integer,boolean) to service_role;

create or replace function public.studio_job_expect()
returns jsonb language sql stable security definer set search_path = '' as $f$
  select jsonb_strip_nulls(jsonb_build_object('preview', (select case when count(*) >= 3 then percentile_disc(0.5) within group (order by v.s) end from (
      select (j.reports->'preview'->>'sec')::integer as s from public.studio_assistant_jobs j where j.kind <> 'axiom_video' and j.reports ? 'preview' and (j.reports->'preview'->>'sec')::integer between 60 and 7200 order by j.preview_at desc nulls last limit 30) v),
    'official', (select case when count(*) >= 3 then percentile_disc(0.5) within group (order by v.s) end from (
      select (j.reports->'official'->>'sec')::integer as s from public.studio_assistant_jobs j where j.kind <> 'axiom_video' and j.reports ? 'official' and (j.reports->'official'->>'sec')::integer between 60 and 7200 order by j.official_at desc nulls last limit 30) v))) $f$;
revoke all on function public.studio_job_expect() from public, anon, authenticated;
grant execute on function public.studio_job_expect() to service_role;

create or replace function public.studio_job_simple(p_uid uuid, p_id uuid) returns jsonb language plpgsql security definer set search_path = '' as $f$
declare st text;
begin
  update public.studio_assistant_jobs j set payload = j.payload || '{"way":"zoom"}'::jsonb, progress = null, official_started_at = null, approved_at = now(), updated_at = now(), reports = j.reports - 'stuck' - 'sent'
   where j.id = p_id and j.uid = p_uid and j.kind = 'axiom_video' and j.state = 'approved' returning j.state into st;
  return case when st is null then null else jsonb_build_object('state', st) end;
end $f$;
revoke all on function public.studio_job_simple(uuid,uuid) from public, anon, authenticated;
grant execute on function public.studio_job_simple(uuid,uuid) to service_role;

select 'overnight ok, open to phones ' || (has_function_privilege('authenticated','public.studio_job_simple(uuid,uuid)','execute') or has_function_privilege('anon','public.studio_me(uuid,jsonb)','execute')) as result;
