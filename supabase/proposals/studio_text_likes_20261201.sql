-- 1 Dec 2026 (Emmanuel): Studio > Clip and Spoken. A ♥ on a generated text, and every text someone saves (Clip part saved to the
-- phone, Spoken text recorded and saved), is kept as TEXT ONLY: no video, photo, thumbnail or link. Each person keeps their own
-- liked texts on their Studio account (studio_accounts, own row only). This table is the app owner's private overview: which texts
-- people like and save, shown without names. It is never read by text generation.
--
-- REVIEWED PROPOSAL. Nothing here runs by itself: the owner pastes it into the Supabase dashboard (SQL Editor > New query > Run).
-- Safe to run twice. Needs owner_admin_20261018.sql (public.is_app_owner) to be in place already.
--
-- Security (Row Level Security):
--   * Signed-in people may add, read and remove only their own rows (user_id = auth.uid()).
--   * The app owner (public.is_app_owner(), checked on the server) may read every row. Nobody else can.
--   * anon has no access. No service_role key anywhere.
--   * One row per person, kind and text (unique on a hash of the text), so liking or saving the same text twice adds nothing.

begin;

create table if not exists public.studio_text_likes (
  id         bigint generated always as identity primary key,
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind       text not null check (kind in ('like', 'save')),
  src        text not null check (src in ('clip', 'spoken')),
  text       text not null check (char_length(text) between 1 and 600),
  text_hash  text generated always as (md5(text)) stored,
  created_at timestamptz not null default now(),
  constraint studio_text_likes_once unique (user_id, kind, text_hash)
);
create index if not exists studio_text_likes_created on public.studio_text_likes (created_at desc);

alter table public.studio_text_likes enable row level security;
revoke all on public.studio_text_likes from anon, authenticated;
grant select, insert, delete on public.studio_text_likes to authenticated;

drop policy if exists studio_text_likes_own_insert on public.studio_text_likes;
drop policy if exists studio_text_likes_own_delete on public.studio_text_likes;
drop policy if exists studio_text_likes_read on public.studio_text_likes;
create policy studio_text_likes_own_insert on public.studio_text_likes for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy studio_text_likes_own_delete on public.studio_text_likes for delete to authenticated
  using (user_id = (select auth.uid()));
create policy studio_text_likes_read on public.studio_text_likes for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_app_owner()));

commit;
