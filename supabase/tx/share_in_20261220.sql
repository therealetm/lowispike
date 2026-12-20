-- 20 Dec 2026, share-in (supabase/functions/share-in; DECISIONS.md "a video into For You without opening the app").
-- Emmanuel, 19 Dec 2026: "I want the shortest of shortcuts from, you watch a video on TikTok and then you can just copy a link and
-- you don't have to open the app. To post this video into the shared cross-platform FYP."
--
-- What this adds (safe to run twice: if not exists / create or replace; nothing existing is changed or deleted):
--   public.share_keys       one row per person who made a personal share key: the SHA-256 of the key (never the key), when it was
--                           made, when it was last used and how often. The key lets an Apple Shortcut post ONE link to For You as
--                           that person and nothing else. Nobody reads or writes this table through the API: only the edge function
--                           share-in (service role). Deleting the row (Switch off) or replacing it (New key) ends the old key at once.
--   public.share_in_config  one row: the iCloud link of the signed shortcut, set by the owner through the edge function.
--   public.share_key_used() counts one use of a key (service role only).
-- No health data is stored here. No XP is paid for anything here. Posts themselves go into public.posts, the table For You reads.

create table if not exists public.share_keys (
  user_id uuid primary key references auth.users(id) on delete cascade,
  key_hash text not null unique,
  created_at timestamptz not null default now(),
  used_at timestamptz,
  uses int not null default 0,
  constraint share_keys_hash check (key_hash ~ '^[0-9a-f]{64}$')
);
alter table public.share_keys enable row level security;
revoke all on public.share_keys from public, anon, authenticated;

create table if not exists public.share_in_config (
  k text primary key,
  v text not null default '',
  updated_at timestamptz not null default now(),
  constraint share_in_config_k check (k in ('shortcut')),
  constraint share_in_config_v check (v = '' or v ~ '^https://www\.icloud\.com/shortcuts/[a-f0-9]{32}$')
);
alter table public.share_in_config enable row level security;
revoke all on public.share_in_config from public, anon, authenticated;

create or replace function public.share_key_used(p_hash text)
returns void language sql security definer set search_path = '' as $$
  update public.share_keys set used_at = now(), uses = uses + 1 where key_hash = p_hash;
$$;
revoke all on function public.share_key_used(text) from public, anon, authenticated;
grant execute on function public.share_key_used(text) to service_role;

-- the same link from the same person is looked up before every post
create index if not exists posts_user_url on public.posts (user_id, url) where url <> '';
