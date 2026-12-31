-- 31 Dec 2026 (late), Emmanuel: "my hourly thingy got reset, but I'm not even getting a notification that it got a reset or seeing that it
-- got a reset" (DECISIONS.md "What you used, and when it is free again"). The assistant's video tool allows about ten clips an hour
-- (measured, not official). One row per person keeps when the last break began and when it is over, also after the assistant went on.
-- A cron job looks once a minute and wakes studio-mcp only when somebody's break has just ended: one message, once.
-- Reached ONLY by the server functions with the service role. Deleting an account removes the row. Safe to run twice.
create table if not exists public.studio_ai_hour (
  uid uuid primary key references auth.users(id) on delete cascade,
  at timestamptz not null default now(),
  back timestamptz not null,
  told_at timestamptz
);
create index if not exists studio_ai_hour_due on public.studio_ai_hour (back) where told_at is null;
alter table public.studio_ai_hour enable row level security;
revoke all on public.studio_ai_hour from public, anon, authenticated;
grant select, insert, update, delete on public.studio_ai_hour to service_role;

-- a break began (p_left: seconds until it goes on, by the assistant's own word). Said again during the same break: only the end moves.
create or replace function public.studio_hour_cap(p_uid uuid, p_left integer)
returns void language sql security definer set search_path = '' as $f$
  insert into public.studio_ai_hour as h (uid, at, back) values (p_uid, now(), now() + make_interval(secs => case when p_left between 60 and 7200 then p_left else 3900 end))
  on conflict (uid) do update set
    at = case when h.back > now() then h.at else now() end,
    back = case when h.back > now() and p_left is null then h.back else excluded.back end,
    told_at = null;
$f$;
create or replace function public.studio_hour_get(p_uid uuid)
returns jsonb language sql stable security definer set search_path = '' as $f$
  select jsonb_build_object('at', h.at, 'back', h.back) from public.studio_ai_hour h where h.uid = p_uid and h.back > now() - interval '1 day';
$f$;
-- whose break has just ended: each one is handed out once; older than two hours is no news any more
create or replace function public.studio_hour_due()
returns jsonb language sql security definer set search_path = '' as $f$
  with d as (update public.studio_ai_hour h set told_at = now() where h.told_at is null and h.back <= now() returning h.uid, h.back)
  select coalesce(jsonb_agg(d.uid) filter (where d.back > now() - interval '2 hours'), '[]'::jsonb) from d;
$f$;
revoke all on function public.studio_hour_cap(uuid,integer), public.studio_hour_get(uuid), public.studio_hour_due() from public, anon, authenticated;
grant execute on function public.studio_hour_cap(uuid,integer), public.studio_hour_get(uuid), public.studio_hour_due() to service_role;

-- the breaks of the last day that were noted on a video: shown, never rung for afterwards
insert into public.studio_ai_hour (uid, at, back, told_at)
select distinct on (j.uid) j.uid, (j.reports->'caps'->>'at')::timestamptz, (j.reports->'caps'->>'at')::timestamptz + interval '65 minutes', now()
  from public.studio_assistant_jobs j
 where j.reports->'caps'->>'text' ~* '(hour|stund|hora)' and (j.reports->'caps'->>'at')::timestamptz > now() - interval '1 day'
 order by j.uid, (j.reports->'caps'->>'at')::timestamptz desc
on conflict (uid) do nothing;

select cron.unschedule('studio-hour') where exists (select 1 from cron.job where jobname = 'studio-hour');
select cron.schedule('studio-hour', '* * * * *', $cron$
  select net.http_post(
    url := 'https://vnfwmifmsfecascwaody.supabase.co/functions/v1/studio-mcp',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-tick', (select tick from public.tx_cfg where id = 1)),
    body := '{"action":"hour_tick"}'::jsonb,
    timeout_milliseconds := 5000)
  where exists (select 1 from public.studio_ai_hour h where h.told_at is null and h.back <= now());
$cron$);
notify pgrst, 'reload schema';
select 'hour: closed to people ' || not (has_function_privilege('authenticated', 'public.studio_hour_due()', 'execute') or has_function_privilege('anon', 'public.studio_hour_get(uuid)', 'execute') or has_table_privilege('authenticated', 'public.studio_ai_hour', 'select')) as done;
