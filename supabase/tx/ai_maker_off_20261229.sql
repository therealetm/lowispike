-- 29 Dec 2026: is the app's own picture and video maker off? (DECISIONS.md "Make a video: always a way that works")
-- One row per provider, written by the ai-media function when the provider refuses the app's key for a picture or a video
-- (no billing, no model), with the time. ai-media "models" answers the rows of the last two hours, so the Studio's
-- "Make a video" room knows it before a tap and offers a way that works. A picture or video that worked deletes the row.
-- No user, no key and no word of a provider's answer is kept. Only the service role reads or writes it.
-- Safe to run twice.

create table if not exists public.ai_maker_off (
  provider text primary key,
  what text not null default 'all',
  at timestamptz not null default now(),
  constraint ai_maker_off_provider check (provider in ('google', 'fal')),
  constraint ai_maker_off_what check (what in ('all', 'video'))
);
alter table public.ai_maker_off enable row level security;
revoke all on public.ai_maker_off from public, anon, authenticated;
grant select, insert, update, delete on public.ai_maker_off to service_role;
