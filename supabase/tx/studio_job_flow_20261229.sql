-- 29 Dec 2026 (night): a video by the person's own assistant, end to end (DECISIONS.md "preview first, then your OK").
--   queued -> working -> preview_ready -> approved -> official_ready -> posted
-- The assistant first makes a FREE preview (its picture maker and its voice, no video generation). Only the person's tap on
-- "Approve" (or their own switch "Always approve") lets the official video in: studio_job_deliver refuses it before that.
-- Every step says when it happened, so the app can show a bar, a time and, at the end, how long it took and what it cost.
-- Older jobs and single photos keep the short way: queued -> working -> ready -> posted.
-- Service role only: nobody reads or writes these rows from a phone. Safe to run twice (done twice on a copy before it went live).

alter table public.studio_assistant_jobs
  add column if not exists progress jsonb,
  add column if not exists seen_at timestamptz,
  add column if not exists started_at timestamptz,
  add column if not exists preview_at timestamptz,
  add column if not exists approved_at timestamptz,
  add column if not exists approved_by text,
  add column if not exists official_started_at timestamptz,
  add column if not exists official_at timestamptz,
  add column if not exists reports jsonb not null default '{}'::jsonb,
  add column if not exists day date;
alter table public.studio_assistant_jobs drop constraint if exists studio_assistant_jobs_state;
alter table public.studio_assistant_jobs add constraint studio_assistant_jobs_state
  check (state in ('queued','working','preview_ready','approved','official_ready','ready','posted','deleted'));
alter table public.studio_assistant_jobs drop constraint if exists studio_assistant_jobs_notes;
alter table public.studio_assistant_jobs add constraint studio_assistant_jobs_notes
  check (pg_column_size(reports) <= 4000 and (progress is null or pg_column_size(progress) <= 1000));
-- one video a day by itself, never two
create unique index if not exists studio_assistant_jobs_day on public.studio_assistant_jobs (uid, day) where day is not null;

-- "Always approve": off until the person switches it on
create table if not exists public.studio_assistant_settings (
  uid uuid primary key references auth.users(id) on delete cascade,
  always_approve boolean not null default false,
  changed_at timestamptz not null default now()
);
alter table public.studio_assistant_settings enable row level security;
revoke all on table public.studio_assistant_settings from public, anon, authenticated;
grant select, insert, update, delete on public.studio_assistant_settings to service_role;

-- p_on null: only read it
create or replace function public.studio_assistant_always(p_uid uuid, p_on boolean default null)
returns boolean language plpgsql security definer set search_path = '' as $f$
begin
  if p_uid is null then return false; end if;
  if p_on is not null then
    insert into public.studio_assistant_settings as s (uid, always_approve, changed_at) values (p_uid, p_on, now())
      on conflict (uid) do update set always_approve = excluded.always_approve, changed_at = now();
  end if;
  return coalesce((select s.always_approve from public.studio_assistant_settings s where s.uid = p_uid), false);
end $f$;
revoke all on function public.studio_assistant_always(uuid,boolean) from public, anon, authenticated;
grant execute on function public.studio_assistant_always(uuid,boolean) to service_role;

-- what waits counts, whichever step it is at
create or replace function public.studio_job_create(p_uid uuid, p_kind text, p_title text, p_payload jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $f$
declare new_id uuid; w integer;
begin
  if p_uid is null or p_payload is null or jsonb_typeof(p_payload) <> 'object' then return jsonb_build_object('error','bad'); end if;
  perform pg_advisory_xact_lock(hashtextextended('studio_job:' || p_uid::text, 0));
  select count(*) into w from public.studio_assistant_jobs j where j.uid = p_uid and j.state in ('queued','working','preview_ready','approved');
  if w >= 20 then return jsonb_build_object('error','full'); end if;
  insert into public.studio_assistant_jobs (uid, kind, title, payload)
    values (p_uid, left(coalesce(nullif(trim(p_kind),''),'food_video'),40), left(coalesce(p_title,''),120), p_payload)
    returning id into new_id;
  return jsonb_build_object('id', new_id, 'waiting', w + 1);
end $f$;
revoke all on function public.studio_job_create(uuid,text,text,jsonb) from public, anon, authenticated;
grant execute on function public.studio_job_create(uuid,text,text,jsonb) to service_role;

-- "Always approve" is on, the assistant comes by and nothing is open: one video for today. -> {id} or {none: why}
create or replace function public.studio_job_create_daily(p_uid uuid, p_title text, p_payload jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $f$
declare new_id uuid; today date := (now() at time zone 'utc')::date;
begin
  if p_uid is null or p_payload is null or jsonb_typeof(p_payload) <> 'object' then return jsonb_build_object('none','bad'); end if;
  if not public.studio_member_uid(p_uid) then return jsonb_build_object('none','members'); end if;
  if not public.studio_assistant_always(p_uid, null) then return jsonb_build_object('none','off'); end if;
  perform pg_advisory_xact_lock(hashtextextended('studio_job:' || p_uid::text, 0));
  if exists (select 1 from public.studio_assistant_jobs j where j.uid = p_uid and j.state in ('queued','working','preview_ready','approved')) then
    return jsonb_build_object('none','open'); end if;
  if exists (select 1 from public.studio_assistant_jobs j where j.uid = p_uid and j.day = today) then return jsonb_build_object('none','today'); end if;
  insert into public.studio_assistant_jobs (uid, kind, title, payload, day) values (p_uid, 'food_video', left(coalesce(p_title,''),120), p_payload, today)
    returning id into new_id;
  return jsonb_build_object('id', new_id);
end $f$;
revoke all on function public.studio_job_create_daily(uuid,text,jsonb) from public, anon, authenticated;
grant execute on function public.studio_job_create_daily(uuid,text,jsonb) to service_role;

-- The person's own changes (posted, deleted) and the short way of older jobs. The steps in between belong to the functions below.
create or replace function public.studio_job_set(p_uid uuid, p_id uuid, p_state text, p_files jsonb default null)
returns boolean language plpgsql security definer set search_path = '' as $f$
declare n integer;
begin
  if p_state not in ('queued','working','ready','posted','deleted') then return false; end if;
  update public.studio_assistant_jobs j
     set state = p_state, updated_at = now(),
         files = case when p_files is null then j.files else p_files end
   where j.id = p_id and j.uid = p_uid and j.state <> 'deleted'
     and (p_state in ('posted','deleted') or j.state in ('queued','working','ready'));
  get diagnostics n = row_count; return n > 0;
end $f$;
revoke all on function public.studio_job_set(uuid,uuid,text,jsonb) from public, anon, authenticated;
grant execute on function public.studio_job_set(uuid,uuid,text,jsonb) to service_role;

-- The assistant looked at the job. p_pick: it now knows what to do, so its work starts here (the clock of the preview, or, once
-- the person approved, the clock of the official video). -> {state, always} or null
create or replace function public.studio_job_seen(p_uid uuid, p_id uuid, p_pick boolean)
returns jsonb language plpgsql security definer set search_path = '' as $f$
declare r public.studio_assistant_jobs%rowtype; pick jsonb := jsonb_build_object('stage','picked_up','at',now());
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

-- "I am at this step now." p_left: seconds it still expects to need, when it says so. -> {state} or null
create or replace function public.studio_job_progress(p_uid uuid, p_id uuid, p_stage text, p_left integer, p_done integer, p_of integer)
returns jsonb language plpgsql security definer set search_path = '' as $f$
declare st text;
begin
  if p_stage is null or p_stage !~ '^[a-z_]{2,24}$' then return null; end if;
  update public.studio_assistant_jobs j
     set progress = jsonb_strip_nulls(jsonb_build_object('stage', p_stage, 'at', now(),
           'left', case when p_left between 1 and 7200 then p_left end,
           'done', case when p_done between 0 and 999 then p_done end, 'of', case when p_of between 1 and 999 then p_of end)),
         state = case when j.state = 'queued' then 'working' else j.state end,
         started_at = case when j.state in ('queued','working') then coalesce(j.started_at, now()) else j.started_at end,
         official_started_at = case when j.state = 'approved' then coalesce(j.official_started_at, now()) else j.official_started_at end,
         seen_at = now(), updated_at = now()
   where j.id = p_id and j.uid = p_uid and j.state in ('queued','working','preview_ready','approved')
   returning j.state into st;
  return case when st is null then null else jsonb_build_object('state', st) end;
end $f$;
revoke all on function public.studio_job_progress(uuid,uuid,text,integer,integer,integer) from public, anon, authenticated;
grant execute on function public.studio_job_progress(uuid,uuid,text,integer,integer,integer) to service_role;

-- Files come back. p_phase: 'preview' | 'official' | 'still' (pictures only: no step changes) | 'final' (the short way).
-- p_files are the NEW files; they join what is there (the same path replaces itself), so pictures may arrive one by one or at once.
-- p_report: what the assistant says it used. The time is measured here, never taken from the assistant.
-- -> {state, always, sec} or {error: 'gone' | 'not_approved'}
create or replace function public.studio_job_deliver(p_uid uuid, p_id uuid, p_phase text, p_files jsonb, p_report jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $f$
declare r public.studio_assistant_jobs%rowtype; alw boolean; fs jsonb; rep jsonb; secs integer; nx text; begun timestamptz;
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
    order by o limit 24) x;
  if p_phase = 'still' then
    update public.studio_assistant_jobs j set files = fs, seen_at = now(), updated_at = now() where j.id = r.id;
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

-- What it used, said later (or corrected). Only for a step that is already there. -> true | false
create or replace function public.studio_job_report(p_uid uuid, p_id uuid, p_phase text, p_report jsonb)
returns boolean language plpgsql security definer set search_path = '' as $f$
declare n integer;
begin
  if p_phase not in ('preview','official','final') or jsonb_typeof(p_report) is distinct from 'object' then return false; end if;
  update public.studio_assistant_jobs j
     set reports = j.reports || jsonb_build_object(p_phase, (j.reports->p_phase) || (p_report - 'sec')), updated_at = now()
   where j.id = p_id and j.uid = p_uid and j.state <> 'deleted' and j.reports ? p_phase;
  get diagnostics n = row_count; return n > 0;
end $f$;
revoke all on function public.studio_job_report(uuid,uuid,text,jsonb) from public, anon, authenticated;
grant execute on function public.studio_job_report(uuid,uuid,text,jsonb) to service_role;

-- The person's tap: "Approve". -> {state, watching}: watching = the assistant looked within the last 90 seconds, so it sees this by itself
create or replace function public.studio_job_approve(p_uid uuid, p_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $f$
declare r public.studio_assistant_jobs%rowtype;
begin
  select * into r from public.studio_assistant_jobs j where j.id = p_id and j.uid = p_uid and j.state in ('preview_ready','approved') for update;
  if not found then return null; end if;
  if r.state = 'preview_ready' then
    update public.studio_assistant_jobs j set state = 'approved', approved_at = now(), approved_by = 'person', progress = null, updated_at = now() where j.id = r.id;
  end if;
  return jsonb_build_object('state','approved','watching', coalesce(r.seen_at > now() - interval '90 seconds', false));
end $f$;
revoke all on function public.studio_job_approve(uuid,uuid) from public, anon, authenticated;
grant execute on function public.studio_job_approve(uuid,uuid) to service_role;

-- How long it usually takes, from the last finished ones (seconds only, nobody's data): the middle one, once there are three.
create or replace function public.studio_job_expect()
returns jsonb language sql stable security definer set search_path = '' as $f$
  select jsonb_strip_nulls(jsonb_build_object('preview', (select case when count(*) >= 3 then percentile_disc(0.5) within group (order by v.s) end from (
      select (j.reports->'preview'->>'sec')::integer as s from public.studio_assistant_jobs j where j.reports ? 'preview' and (j.reports->'preview'->>'sec')::integer between 60 and 7200 order by j.preview_at desc nulls last limit 30) v),
    'official', (select case when count(*) >= 3 then percentile_disc(0.5) within group (order by v.s) end from (
      select (j.reports->'official'->>'sec')::integer as s from public.studio_assistant_jobs j where j.reports ? 'official' and (j.reports->'official'->>'sec')::integer between 60 and 7200 order by j.official_at desc nulls last limit 30) v))) $f$;
revoke all on function public.studio_job_expect() from public, anon, authenticated;
grant execute on function public.studio_job_expect() to service_role;

-- ---------- the pass ----------
-- It now lives as long as its video is open (7 days at most): the tap on "Approve" may come the next morning. And its key can be
-- fetched again: an assistant that could not keep it asks once more and gets a new one in the same place (the one before ends).
alter table public.studio_connect_passes add column if not exists link uuid, add column if not exists keys integer not null default 0;

create or replace function public.studio_connect_pass_live(p_job uuid, p_uid uuid, p_created timestamptz, p_expires timestamptz)
returns boolean language sql stable security definer set search_path = '' as $f$
  select p_expires > now() or (p_job is not null and p_expires > p_created and p_created > now() - interval '7 days'
    and exists (select 1 from public.studio_assistant_jobs j where j.id = p_job and j.uid = p_uid and j.state in ('queued','working','preview_ready','approved'))) $f$;
revoke all on function public.studio_connect_pass_live(uuid,uuid,timestamptz,timestamptz) from public, anon, authenticated;
grant execute on function public.studio_connect_pass_live(uuid,uuid,timestamptz,timestamptz) to service_role;

create or replace function public.studio_connect_pass_open(p_uid uuid, p_hash text, p_job uuid, p_minutes integer, p_max integer)
returns jsonb language plpgsql security definer set search_path = '' as $f$
declare m integer := least(greatest(coalesce(p_minutes, 0), 10), 1440);
begin
  if p_uid is null or p_hash is null or p_hash !~ '^[0-9a-f]{64}$' then return jsonb_build_object('error','bad'); end if;
  if not public.studio_member_uid(p_uid) then return jsonb_build_object('error','members'); end if;
  if p_job is not null and not exists (select 1 from public.studio_assistant_jobs j where j.id = p_job and j.uid = p_uid and j.state in ('queued','working','preview_ready','approved')) then
    return jsonb_build_object('error','job'); end if;
  perform pg_advisory_xact_lock(hashtextextended('studio_connect:' || p_uid::text, 0));
  delete from public.studio_connect_passes p where p.expires_at < now() - interval '1 day' and p.created_at < now() - interval '8 days';
  if (select count(*) from public.studio_connect_passes p where p.uid = p_uid and p.created_at > now() - interval '1 day') >= greatest(coalesce(p_max, 0), 1) then
    return jsonb_build_object('error','limit'); end if;
  insert into public.studio_connect_passes (uid, hash, job, expires_at) values (p_uid, p_hash, p_job, now() + make_interval(mins => m));
  return jsonb_build_object('ok', true, 'minutes', m);
end $f$;
revoke all on function public.studio_connect_pass_open(uuid,text,uuid,integer,integer) from public, anon, authenticated;
grant execute on function public.studio_connect_pass_open(uuid,text,uuid,integer,integer) to service_role;

create or replace function public.studio_connect_pass_use(p_hash text, p_max integer) returns jsonb language plpgsql security definer set search_path = '' as $f$
declare r public.studio_connect_passes%rowtype; cap integer := greatest(coalesce(p_max, 0), 1);
begin
  if p_hash is null or p_hash !~ '^[0-9a-f]{64}$' then return null; end if;
  select * into r from public.studio_connect_passes p where p.hash = p_hash for update;
  if not found or not public.studio_connect_pass_live(r.job, r.uid, r.created_at, r.expires_at) then return null; end if;
  if not public.studio_member_uid(r.uid) then return null; end if;
  if r.calls < cap then update public.studio_connect_passes p set calls = r.calls + 1 where p.id = r.id; end if;
  return jsonb_build_object('uid', r.uid, 'job', r.job, 'owner', exists (select 1 from public.app_admins a where a.user_id = r.uid),
    'keyed', r.key_at is not null, 'minutes', greatest(1, ceil(extract(epoch from (r.expires_at - now())) / 60)::integer), 'over', r.calls >= cap);
end $f$;
revoke all on function public.studio_connect_pass_use(text,integer) from public, anon, authenticated;
grant execute on function public.studio_connect_pass_use(text,integer) to service_role;

-- -> {state: 'ok' (+ again) | 'off' (the person switched that key off) | 'many' | 'gone' | 'members' | 'limit'}
create or replace function public.studio_connect_pass_key(p_hash text, p_token_hash text, p_name text) returns jsonb language plpgsql security definer set search_path = '' as $f$
declare r public.studio_connect_passes%rowtype; made uuid;
begin
  if p_hash is null or p_hash !~ '^[0-9a-f]{64}$' or p_token_hash is null or p_token_hash !~ '^[0-9a-f]{64}$' then return jsonb_build_object('state','gone'); end if;
  select * into r from public.studio_connect_passes p where p.hash = p_hash for update;
  if not found or not public.studio_connect_pass_live(r.job, r.uid, r.created_at, r.expires_at) then return jsonb_build_object('state','gone'); end if;
  if not public.studio_member_uid(r.uid) then return jsonb_build_object('state','members'); end if;
  if r.keys >= 50 then return jsonb_build_object('state','many'); end if;
  perform pg_advisory_xact_lock(hashtextextended('studio_connect:' || r.uid::text, 0));
  if r.link is not null then
    update public.studio_connect_links l set token_hash = p_token_hash where l.id = r.link and l.uid = r.uid and l.off_at is null returning l.id into made;
    if made is null then return jsonb_build_object('state','off'); end if;
    update public.studio_connect_passes p set keys = p.keys + 1 where p.id = r.id;
    return jsonb_build_object('state','ok','again',true);
  end if;
  if (select count(*) from public.studio_connect_links l where l.uid = r.uid and l.created_at > now() - interval '1 day') >= 30 then
    return jsonb_build_object('state','limit'); end if;
  if (select count(*) from public.studio_connect_links l where l.uid = r.uid and l.off_at is null) >= 10 then
    update public.studio_connect_links l set off_at = now()
     where l.id = (select o.id from public.studio_connect_links o where o.uid = r.uid and o.off_at is null
                    order by coalesce(o.last_used, o.created_at) asc limit 1);
  end if;
  insert into public.studio_connect_links (uid, token_hash, name) values (r.uid, p_token_hash, left(coalesce(nullif(trim(p_name),''),'My assistant'), 60)) returning id into made;
  update public.studio_connect_passes p set key_at = now(), link = made, keys = p.keys + 1 where p.id = r.id;
  return jsonb_build_object('state','ok');
end $f$;
revoke all on function public.studio_connect_pass_key(text,text,text) from public, anon, authenticated;
grant execute on function public.studio_connect_pass_key(text,text,text) to service_role;

-- "Switch off" ends every open address: expires_at goes before created_at, so an open video does not keep it alive
create or replace function public.studio_connect_pass_end(p_uid uuid) returns integer language plpgsql security definer set search_path = '' as $f$
declare n integer;
begin
  update public.studio_connect_passes p set expires_at = p.created_at - interval '1 second' where p.uid = p_uid and p.expires_at > p.created_at;
  get diagnostics n = row_count; return n;
end $f$;
revoke all on function public.studio_connect_pass_end(uuid) from public, anon, authenticated;
grant execute on function public.studio_connect_pass_end(uuid) to service_role;

select 'job flow ok' as done, (select count(*) from public.studio_assistant_jobs) as jobs,
  (select count(*) from public.studio_assistant_settings where always_approve) as always_on;
