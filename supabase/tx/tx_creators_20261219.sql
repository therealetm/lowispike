-- 19 Dec 2026 (Emmanuel: "I want to be able to click on the creator's face, which then opens their profile ... every new YouTube video
-- that I send in gets automatically organized and put into whoever channel it belongs to").
-- What the knowledge function has looked up once about a creator: the channel's own name, its handle and its round picture, and
-- "same" when two keys are one channel (a video's author name -> the channel's handle). The creators themselves are worked out from
-- tx_jobs / tx_items every time (nothing is copied), so this table only holds the looked-up extras. Without it the app still works:
-- faces show initials and a channel shows its handle as its name.
-- Only the knowledge function (service role) reads and writes it: RLS on, no policies.
create table if not exists public.tx_creators (
  key text primary key,               -- yt:@handle | yt:UC... | yt:n:<name> | tt:@user | ig:@user
  name text not null default '',
  handle text not null default '',
  avatar text not null default '',    -- https picture address on Google's picture hosts
  url text not null default '',
  same text not null default '',      -- this key is the same creator as that key
  checked_at timestamptz not null default now()
);
alter table public.tx_creators enable row level security;
revoke all on public.tx_creators from public, anon, authenticated;
select 'tx creators ok' as done, (select count(*) from public.tx_creators) as creators;
