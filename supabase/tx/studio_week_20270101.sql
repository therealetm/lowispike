-- 1 Jan 2027 (evening): the last seven days of clips, and the weekly limit (DECISIONS.md "The week has a limit too"). The assistant's video tool
-- refused with "Your video limit for the last 7 days has been reached" (video_daily_budget_exhausted). Nobody publishes how big that
-- week is, so nothing here names a size: every clip that arrives is written down with its time and its seconds, and a refusal is kept.
--   studio_clip_log   one line for each clip that arrived, also when the video is deleted or the clip is made once more
--   studio_ai_week    when the week was refused last (at), on which plan, and the earliest moment room can come back: the oldest known
--                     clip of the last seven days turns seven days old (back; null when no clip is known)
--   studio_video_plan also answers clips [{at, sec, pro}] and week {at, back} | null
-- Comes after studio_seconds_plan_20270101.sql and studio_job_break_20261231.sql. Service role only. Safe to run twice.
create table if not exists public.studio_clip_log (
  id bigint generated always as identity primary key,
  uid uuid not null references auth.users(id) on delete cascade,
  job uuid, n integer, sec numeric not null default 0, pro boolean not null default false, at timestamptz not null default now()
);
create index if not exists studio_clip_log_uid on public.studio_clip_log (uid, at);
create table if not exists public.studio_ai_week (
  uid uuid primary key references auth.users(id) on delete cascade,
  at timestamptz not null default now(), back timestamptz, pro boolean not null default false
);
alter table public.studio_clip_log enable row level security;
alter table public.studio_ai_week enable row level security;
revoke all on public.studio_clip_log, public.studio_ai_week from public, anon, authenticated;
grant select, insert, update, delete on public.studio_clip_log, public.studio_ai_week to service_role;

-- one clip. The same one sent again within ten minutes is one clip. Made more than ten minutes after a refusal: there is room again
create or replace function public.studio_clip_seen(p_uid uuid, p_job uuid, p_n integer, p_sec numeric)
returns void language plpgsql security definer set search_path = '' as $f$
begin
  if exists (select 1 from public.studio_clip_log l where l.uid = p_uid and l.job = p_job and l.n = p_n and l.sec = round(greatest(0, least(coalesce(p_sec, 0), 180)), 1) and l.at > now() - interval '10 minutes') then return; end if;
  insert into public.studio_clip_log (uid, job, n, sec, pro) values (p_uid, p_job, p_n, round(greatest(0, least(coalesce(p_sec, 0), 180)), 1),
    coalesce((select r.more from public.studio_video_room r where r.uid = p_uid), false));
  delete from public.studio_ai_week w where w.uid = p_uid and w.at < now() - interval '10 minutes';
end $f$;

-- the week was refused. Said again while it is still full: only the time moves on. -> the earliest moment, or null
create or replace function public.studio_week_cap(p_uid uuid)
returns timestamptz language plpgsql security definer set search_path = '' as $f$
declare m boolean; b timestamptz;
begin
  select coalesce((select r.more from public.studio_video_room r where r.uid = p_uid), false) into m;
  select min(l.at) + interval '7 days' into b from public.studio_clip_log l where l.uid = p_uid and l.pro = m and l.at > now() - interval '7 days';
  insert into public.studio_ai_week as w (uid, at, back, pro) values (p_uid, now(), b, m)
  on conflict (uid) do update set at = excluded.at, back = excluded.back, pro = excluded.pro;
  return b;
end $f$;

create or replace function public.studio_video_plan(p_uid uuid, p_more boolean) returns jsonb language plpgsql security definer set search_path = '' as $f$
declare m boolean;
begin
  if p_more is not null then insert into public.studio_video_room (uid, more) values (p_uid, p_more) on conflict (uid) do update set more = excluded.more, at = now(); end if;
  m := coalesce((select r.more from public.studio_video_room r where r.uid = p_uid), false);
  return jsonb_build_object('more', m,
    'used', coalesce((select jsonb_agg(jsonb_build_object('sec', v.sec, 'at', v.at, 'made', v.made, 'pro', coalesce(v.pro, false), 'job', v.job) order by v.at) from public.studio_video_seconds v
      where v.uid = p_uid and v.sec > 0 and v.at > now() - interval '7 days'), '[]'::jsonb),
    'clips', coalesce((select jsonb_agg(jsonb_build_object('at', l.at, 'sec', l.sec, 'pro', l.pro) order by l.at) from public.studio_clip_log l
      where l.uid = p_uid and l.at > now() - interval '7 days'), '[]'::jsonb),
    'week', (select jsonb_build_object('at', w.at, 'back', w.back) from public.studio_ai_week w where w.uid = p_uid and w.pro = m and w.at > now() - interval '7 days'));
end $f$;

-- studio_job_clip as in studio_job_break_20261231.sql, with two differences: every clip is written down, and a clip sent within ten minutes
-- after the word that the week is full was made before it: the break stays a break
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
  held := coalesce(r.progress->>'stage' = 'stuck' and case
    when r.progress->>'why' ~* '(video_daily_budget|week|woche|seman|7[ -]?(day|tage|d[ií]as))' then (r.progress->>'at')::timestamptz > now() - interval '10 minutes'
    when r.progress->>'why' ~* '(hour|stund|hora)' then (r.progress->>'at')::timestamptz + make_interval(secs => coalesce((r.progress->>'left')::integer, 3900)) > now() else false end, false);
  update public.studio_assistant_jobs j
     set reports = j.reports || jsonb_build_object('clips', c), seen_at = now(), updated_at = now(),
         official_started_at = case when j.state = 'approved' then coalesce(j.official_started_at, now()) else j.official_started_at end,
         progress = case when j.state = 'approved' and held then j.progress || jsonb_build_object('done', n)
                         when j.state = 'approved' then jsonb_strip_nulls(jsonb_build_object('stage', 'video', 'at', now(), 'by', 'say', 'done', n, 'of', case when p_of between 1 and 99 then greatest(p_of, n) end)) else j.progress end
   where j.id = r.id;
  perform public.studio_clip_seen(p_uid, p_id, p_n, p_sec);
  return jsonb_build_object('state', r.state, 'here', n);
end $f$;

-- the clips of the last seven days that are here already, once. Their plan: the one their video was booked with, else the one chosen now
insert into public.studio_clip_log (uid, job, n, sec, pro, at)
select j.uid, j.id, k.key::integer, coalesce((k.value->>'sec')::numeric, 0),
       coalesce((select v.pro from public.studio_video_seconds v where v.uid = j.uid and v.job = j.id order by v.at desc limit 1), (select r.more from public.studio_video_room r where r.uid = j.uid), false), (k.value->>'at')::timestamptz
  from public.studio_assistant_jobs j, jsonb_each(case when jsonb_typeof(j.reports->'clips') = 'object' then j.reports->'clips' else '{}'::jsonb end) k
 where k.key ~ '^[0-9]{1,2}$' and (k.value->>'at')::timestamptz > now() - interval '7 days'
   and not exists (select 1 from public.studio_clip_log l where l.job = j.id and l.n = k.key::integer);

revoke all on function public.studio_clip_seen(uuid,uuid,integer,numeric), public.studio_week_cap(uuid), public.studio_video_plan(uuid,boolean), public.studio_job_clip(uuid,uuid,integer,text,numeric,integer) from public, anon, authenticated;
grant execute on function public.studio_clip_seen(uuid,uuid,integer,numeric), public.studio_week_cap(uuid), public.studio_video_plan(uuid,boolean), public.studio_job_clip(uuid,uuid,integer,text,numeric,integer) to service_role;
notify pgrst, 'reload schema';
select 'week: clips written down ' || (select count(*) from public.studio_clip_log) || ', closed to people ' ||
  not (has_function_privilege('authenticated', 'public.studio_week_cap(uuid)', 'execute') or has_function_privilege('anon', 'public.studio_video_plan(uuid,boolean)', 'execute')
    or has_table_privilege('authenticated', 'public.studio_clip_log', 'select') or has_table_privilege('anon', 'public.studio_ai_week', 'select')) as done;
