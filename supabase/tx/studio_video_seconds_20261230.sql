-- 30 Dec 2026: the week's video seconds (DECISIONS.md "the maths of the free plan"). Emmanuel: "Track used seconds per user in the app,
-- warn before, block or require explicit confirm when it would overuse". One row for every finished video a person said yes to: booked
-- with that yes, corrected to what it really took when the video is here, counted for seven days. The numbers of the plan itself stand in
-- studio/connect-core.js (PLAN); only the 45 seconds are here once more (studio_video_week), and a test keeps the two equal.
-- A deleted video still counts: its seconds are gone all the same. Goes with the account.
-- Comes after studio_job_official_20261230.sql and BEFORE the function studio-mcp of the same day; the function of before works on with
-- it (every new argument may be left out). Service role only. Safe to run twice.

create table if not exists public.studio_video_seconds (
  uid uuid not null references auth.users(id) on delete cascade,
  job uuid not null,
  turn integer not null default 0,
  sec numeric not null default 0,
  made boolean not null default false,
  at timestamptz not null default now(),
  primary key (uid, job, turn),
  constraint studio_video_seconds_sec check (sec between 0 and 3600));
create index if not exists studio_video_seconds_at on public.studio_video_seconds (uid, at desc);
alter table public.studio_video_seconds enable row level security;
revoke all on public.studio_video_seconds from public, anon, authenticated;
grant all on public.studio_video_seconds to service_role;

-- They have more room than the free plan (an upgrade): then nothing is stopped, only counted.
create table if not exists public.studio_video_room (
  uid uuid primary key references auth.users(id) on delete cascade,
  more boolean not null default false,
  at timestamptz not null default now());
alter table public.studio_video_room enable row level security;
revoke all on public.studio_video_room from public, anon, authenticated;
grant all on public.studio_video_room to service_role;

create or replace function public.studio_video_week() returns integer language sql immutable set search_path = '' as $f$ select 45 $f$;
create or replace function public.studio_video_num(p jsonb) returns numeric language sql immutable set search_path = '' as $f$
  select case when jsonb_typeof(p) = 'number' then least(greatest(p::text::numeric, 0), 3600) else 0 end $f$;

-- Does a video of p_need seconds still fit this week? p_job: its own booking does not count against it.
create or replace function public.studio_video_fits(p_uid uuid, p_need numeric, p_job uuid) returns boolean language sql stable security definer set search_path = '' as $f$
  select coalesce((select r.more from public.studio_video_room r where r.uid = p_uid), false) or coalesce(p_need, 0) <= 0
    or coalesce(p_need, 0) + coalesce((select sum(v.sec) from public.studio_video_seconds v where v.uid = p_uid and v.at > now() - interval '7 days' and (v.made or v.job is distinct from p_job)), 0) <= public.studio_video_week() $f$;

-- What the page shows. p_more: null = only look. -> {more, used: [{sec, at, made}]}
create or replace function public.studio_video_plan(p_uid uuid, p_more boolean) returns jsonb language plpgsql security definer set search_path = '' as $f$
begin
  if p_more is not null then insert into public.studio_video_room (uid, more) values (p_uid, p_more) on conflict (uid) do update set more = excluded.more, at = now(); end if;
  return jsonb_build_object('more', coalesce((select r.more from public.studio_video_room r where r.uid = p_uid), false),
    'used', coalesce((select jsonb_agg(jsonb_build_object('sec', v.sec, 'at', v.at, 'made', v.made) order by v.at) from public.studio_video_seconds v
      where v.uid = p_uid and v.sec > 0 and v.at > now() - interval '7 days'), '[]'::jsonb));
end $f$;

-- Every way a video takes (the person's tap, "Always approve", sent back once more, a new video in place of the old one, deleted) goes
-- through the state of its row, so the counting hangs there and no way can miss it.
create or replace function public.studio_video_count() returns trigger language plpgsql security definer set search_path = '' as $f$
declare n integer := public.studio_video_num(new.reports->'redo'->'n')::integer; need numeric; took numeric;
begin
  if coalesce(new.payload->>'make','') = 'photo' then return null; end if;
  if new.state = 'approved' and old.state <> 'approved' then
    need := case when n > 0 then public.studio_video_num(new.reports->'redo'->'need') else public.studio_video_num(new.reports->'preview'->'need') end;
    insert into public.studio_video_seconds as v (uid, job, turn, sec, made, at) values (new.uid, new.id, n, need, false, now())
      on conflict (uid, job, turn) do update set sec = excluded.sec, at = now() where not v.made;
    delete from public.studio_video_seconds v where v.uid = new.uid and v.at < now() - interval '60 days';
  elsif new.state = 'official_ready' and old.state = 'approved' then
    /* what the assistant says it generated, every try counted; without a word from it what was agreed to */
    took := public.studio_video_num(new.reports->'official'->'video_seconds');
    update public.studio_video_seconds v set made = true, at = now(), sec = greatest(v.sec, least(took, 900)) where v.uid = new.uid and v.job = new.id and v.turn = n;
  elsif new.state = 'deleted' and old.state = 'approved' and old.official_started_at is null then
    delete from public.studio_video_seconds v where v.uid = new.uid and v.job = new.id and v.turn = n and not v.made;      /* nobody had begun: nothing was used */
  end if;
  return null;
end $f$;
drop trigger if exists studio_video_count on public.studio_assistant_jobs;
create trigger studio_video_count after update of state on public.studio_assistant_jobs for each row when (old.state is distinct from new.state) execute function public.studio_video_count();

-- As before, and "Always approve" does not go over the week.
create or replace function public.studio_job_deliver(p_uid uuid, p_id uuid, p_phase text, p_files jsonb, p_report jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $f$
declare r public.studio_assistant_jobs%rowtype; alw boolean; fs jsonb; rep jsonb; secs integer; nx text; begun timestamptz; pr jsonb; stg text; held boolean := false; want numeric;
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

-- The person's tap: "Approve". New: p_need, the seconds the finished video needs (the server function measures the preview); p_loop, only
-- that many of them move; p_sure: false = say it when it would go over the week, true = they were told and want it all the same.
-- Left out (an app or a function from before): as it was. -> {state, watching} | {error: 'over', need} | null
drop function if exists public.studio_job_approve(uuid,uuid);
create or replace function public.studio_job_approve(p_uid uuid, p_id uuid, p_need numeric default null, p_loop integer default null, p_sure boolean default null)
returns jsonb language plpgsql security definer set search_path = '' as $f$
declare r public.studio_assistant_jobs%rowtype; need numeric; lp integer := case when p_loop between 5 and 45 then p_loop end;
begin
  select * into r from public.studio_assistant_jobs j where j.id = p_id and j.uid = p_uid and j.state in ('preview_ready','approved') for update;
  if not found then return null; end if;
  if r.state = 'preview_ready' then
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

-- As before, with the seconds it takes once more (need), and it says so when that goes over the week (sure: false).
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
  if p_redo->'sure' = 'false'::jsonb and not public.studio_video_fits(p_uid, public.studio_video_num(p_redo->'need'), null) then return jsonb_build_object('error','over','need', public.studio_video_num(p_redo->'need')); end if;
  foreach k in array array['images','videos','credits','money'] loop
    v := case when jsonb_typeof(old->'before'->k) = 'number' then (old->'before'->>k)::numeric else 0 end
       + case when jsonb_typeof(off->k) = 'number' then (off->>k)::numeric else 0 end;
    if v > 0 then sums := sums || jsonb_build_object(k, v); end if;
  end loop;
  if coalesce(off->>'currency', old->'before'->>'currency') is not null then sums := sums || jsonb_build_object('currency', coalesce(off->>'currency', old->'before'->>'currency')); end if;
  update public.studio_assistant_jobs j
     set state = 'approved', approved_at = now(), approved_by = 'person', official_started_at = null, official_at = null, progress = null, updated_at = now(),
         reports = (j.reports - 'official' - 'stuck') || jsonb_build_object('redo', jsonb_strip_nulls(jsonb_build_object('n', n + 1, 'why', p_redo->'why',
           'note', nullif(left(coalesce(p_redo->>'note',''), 300), ''), 'at', now(), 'need', public.studio_video_num(p_redo->'need'), 'before', case when sums <> '{}'::jsonb then sums end)))
   where j.id = r.id;
  return jsonb_build_object('state','approved','n', n + 1, 'watching', coalesce(r.seen_at > now() - interval '90 seconds', false));
end $f$;
revoke all on function public.studio_job_redo(uuid,uuid,jsonb,integer) from public, anon, authenticated;
grant execute on function public.studio_job_redo(uuid,uuid,jsonb,integer) to service_role;

-- "Something to change?" and "Make it 15 seconds": a preview goes back and is made once more, for no video seconds at all. p_change
-- {why: [...], note, short}, checked by the server function. The preview before stays until the new one takes its place.
-- -> {state, n, watching} or {error: 'not_there' | 'limit' | 'bad'}
create or replace function public.studio_job_again(p_uid uuid, p_id uuid, p_change jsonb, p_max integer)
returns jsonb language plpgsql security definer set search_path = '' as $f$
declare r public.studio_assistant_jobs%rowtype; n integer; sh integer := public.studio_video_num(p_change->'short')::integer;
begin
  if p_change is null or jsonb_typeof(p_change) <> 'object' or octet_length(p_change::text) > 3000 then return jsonb_build_object('error','bad'); end if;
  select * into r from public.studio_assistant_jobs j where j.id = p_id and j.uid = p_uid and j.state = 'preview_ready' for update;
  if not found then return jsonb_build_object('error','not_there'); end if;
  n := public.studio_video_num(r.reports->'change'->'n')::integer; if n >= least(greatest(coalesce(p_max, 0), 1), 20) then return jsonb_build_object('error','limit'); end if;
  update public.studio_assistant_jobs j
     set state = 'queued', started_at = null, preview_at = null, progress = null, updated_at = now(),
         payload = case when sh >= 5 then j.payload || jsonb_build_object('short', least(sh, 90)) else j.payload end,
         reports = (j.reports - 'preview' - 'stuck') || jsonb_build_object('change', jsonb_strip_nulls(jsonb_build_object('n', n + 1, 'at', now(),
           'why', case when jsonb_typeof(p_change->'why') = 'array' and jsonb_array_length(p_change->'why') between 1 and 8 then p_change->'why' end,
           'note', nullif(left(coalesce(p_change->>'note',''), 300), ''), 'short', case when sh >= 5 then least(sh, 90) end)))
   where j.id = r.id;
  return jsonb_build_object('state','queued','n', n + 1, 'watching', coalesce(r.seen_at > now() - interval '90 seconds', false));
end $f$;
revoke all on function public.studio_job_again(uuid,uuid,jsonb,integer) from public, anon, authenticated;
grant execute on function public.studio_job_again(uuid,uuid,jsonb,integer) to service_role;

revoke all on function public.studio_video_week() from public, anon, authenticated;
revoke all on function public.studio_video_num(jsonb) from public, anon, authenticated;
revoke all on function public.studio_video_fits(uuid,numeric,uuid) from public, anon, authenticated;
revoke all on function public.studio_video_plan(uuid,boolean) from public, anon, authenticated;
revoke all on function public.studio_video_count() from public, anon, authenticated;
grant execute on function public.studio_video_week() to service_role;
grant execute on function public.studio_video_num(jsonb) to service_role;
grant execute on function public.studio_video_fits(uuid,numeric,uuid) to service_role;
grant execute on function public.studio_video_plan(uuid,boolean) to service_role;

notify pgrst, 'reload schema';
select 'video seconds: rls ' || (select relrowsecurity from pg_class where oid = 'public.studio_video_seconds'::regclass) || ', closed to people ' ||
  not (has_table_privilege('authenticated', 'public.studio_video_seconds', 'select') or has_table_privilege('anon', 'public.studio_video_seconds', 'select') or has_function_privilege('authenticated', 'public.studio_video_plan(uuid,boolean)', 'execute')) as done;
