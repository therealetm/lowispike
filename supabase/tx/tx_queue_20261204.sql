-- 4 Dec 2026 (Emmanuel: "I can also just send a profile link, and then that happens in the backend, and creates me the PDF ... the option
-- to either download or copy"): the owner's transcription queue. Only the tx function (service role) reads and writes these tables:
-- RLS is on with no policies, so nobody else (signed in or not) can read them. A cron job wakes the tx function every minute, so the
-- work goes on while the app is closed.
create extension if not exists pg_net;
create extension if not exists pg_cron;

create table if not exists public.tx_jobs (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null,
  kind text not null,                 -- channel | playlist | links
  source text not null,               -- the link that was pasted (links: the first one)
  title text not null default '',
  want int not null default 50,       -- how many of the newest videos (channel/playlist); 0 = all
  status text not null default 'listing',   -- listing | working | done | stopped
  cursor text,                        -- YouTube's next page while listing
  total int not null default 0, done int not null default 0, failed int not null default 0,
  note text not null default '',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.tx_items (
  id bigserial primary key,
  job uuid not null references public.tx_jobs(id) on delete cascade,
  pos int not null,
  platform text not null,             -- youtube | tiktok | instagram
  url text not null, vid text not null default '', title text not null default '', secs int,
  status text not null default 'pending',   -- pending | done | failed
  how text not null default '',       -- spoken | caption
  text text not null default '',
  next_at int not null default 0,     -- YouTube: seconds already written down (resume point)
  step int not null default 300,      -- YouTube: seconds per AI call
  tries int not null default 0,
  error text not null default '',
  updated_at timestamptz not null default now(),
  unique (job, url)
);
create index if not exists tx_items_todo on public.tx_items (job, status, pos);
create table if not exists public.tx_cfg (
  id int primary key default 1,
  tick text not null default md5(random()::text || clock_timestamp()::text) || md5(random()::text),
  busy_until timestamptz not null default now(),
  wait_until timestamptz, wait_kind text   -- Google's free limit: reset (daily, known time) | retry (next try)
);
alter table public.tx_jobs enable row level security;
alter table public.tx_items enable row level security;
alter table public.tx_cfg enable row level security;
revoke all on public.tx_jobs, public.tx_items, public.tx_cfg from anon, authenticated;
insert into public.tx_cfg (id) values (1) on conflict do nothing;

select cron.unschedule('tx-tick') where exists (select 1 from cron.job where jobname = 'tx-tick');
select cron.schedule('tx-tick', '* * * * *', $cron$
  select net.http_post(
    url := 'https://vnfwmifmsfecascwaody.supabase.co/functions/v1/tx',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-tick', (select tick from public.tx_cfg where id = 1)),
    body := '{"action":"tick"}'::jsonb,
    timeout_milliseconds := 5000)
  where exists (select 1 from public.tx_jobs where status in ('listing', 'working'))
$cron$);
select jobname, schedule from cron.job where jobname = 'tx-tick';
