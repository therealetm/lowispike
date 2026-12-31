-- 31 Dec 2026, evening: as few and as long clips as the tool can make (DECISIONS.md). studio_talk_route: one row per person, the longest
-- speaking clip their assistant's video tool has really delivered: measured, never assumed. studio_job_route: what the tool offers, kept with the job;
-- the words are cut by it, so checks from before it do not count (studio_job_check, below, is the same as before but for that).
-- Reached ONLY by the server functions with the service role. Deleting an account removes the row. Safe to run twice.
create table if not exists public.studio_talk_routes (
  uid uuid primary key references auth.users(id) on delete cascade,
  tool text not null default '' check (length(tool) <= 60),
  offers numeric not null, max numeric not null check (max between 4 and 180), is_most boolean not null default false,
  at timestamptz not null default now()
);
alter table public.studio_talk_routes enable row level security;
revoke all on public.studio_talk_routes from public, anon, authenticated;
grant select, insert, update, delete on public.studio_talk_routes to service_role;

create or replace function public.studio_talk_route(p_uid uuid, p_set jsonb default null)
returns jsonb language plpgsql security definer set search_path = '' as $f$
begin
  if p_set is not null then
    insert into public.studio_talk_routes as r (uid, tool, offers, max, is_most)
    values (p_uid, left(coalesce(p_set->>'tool', ''), 60), (p_set->>'offers')::numeric, (p_set->>'max')::numeric, coalesce((p_set->>'full')::boolean, false))
    on conflict (uid) do update set tool = excluded.tool, offers = excluded.offers, max = greatest(r.max, excluded.max), is_most = excluded.is_most, at = now();
  end if;
  return (select jsonb_build_object('tool', r.tool, 'offers', r.offers, 'max', r.max, 'full', r.is_most, 'at', r.at) from public.studio_talk_routes r where r.uid = p_uid);
end $f$;
create or replace function public.studio_job_route(p_uid uuid, p_id uuid, p_route jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $f$
declare o jsonb;
begin
  if p_route is null or jsonb_typeof(p_route) <> 'object' or jsonb_typeof(p_route->'max') is distinct from 'number' or octet_length(p_route::text) > 600 then return jsonb_build_object('error','bad'); end if;
  o := p_route || jsonb_build_object('at', now());
  update public.studio_assistant_jobs j set reports = j.reports || jsonb_build_object('route', o), seen_at = now(), updated_at = now()
   where j.id = p_id and j.uid = p_uid and j.state = 'approved';
  if not found then return jsonb_build_object('error','not_approved'); end if;
  return jsonb_build_object('route', o);
end $f$;
revoke all on function public.studio_talk_route(uuid,jsonb), public.studio_job_route(uuid,uuid,jsonb) from public, anon, authenticated;
grant execute on function public.studio_talk_route(uuid,jsonb), public.studio_job_route(uuid,uuid,jsonb) to service_role;

create or replace function public.studio_job_check(p_uid uuid, p_id uuid, p_n integer, p_check jsonb, p_of integer)
returns jsonb language plpgsql security definer set search_path = '' as $f$
declare r public.studio_assistant_jobs%rowtype; c jsonb; old jsonb; since timestamptz; t integer; n integer; held boolean;
begin
  if p_n is null or p_n not between 1 and 24 or p_check is null or jsonb_typeof(p_check) <> 'object' or jsonb_typeof(p_check->'ok') is distinct from 'boolean'
     or octet_length(p_check::text) > 4000 then return jsonb_build_object('error','bad'); end if;
  select * into r from public.studio_assistant_jobs j where j.id = p_id and j.uid = p_uid and j.state in ('approved','official_ready') for update;
  if not found then return jsonb_build_object('error','not_approved'); end if;
  since := greatest(coalesce((r.reports->'redo'->>'at')::timestamptz, '-infinity'::timestamptz), coalesce((r.reports->'route'->>'at')::timestamptz, '-infinity'::timestamptz));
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
select 'talk route: closed to people ' || not (has_function_privilege('authenticated', 'public.studio_talk_route(uuid,jsonb)', 'execute') or has_function_privilege('anon', 'public.studio_job_route(uuid,uuid,jsonb)', 'execute') or has_table_privilege('authenticated', 'public.studio_talk_routes', 'select')) as done;
