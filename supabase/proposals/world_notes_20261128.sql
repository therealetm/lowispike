-- 25-28 Nov 2026 (Emmanuel: "turn the chat button into a button where I can basically message the person, but not in a chat. That
-- message then appears in their world. We once had this before, where my companion basically travels into their world, and texts
-- them."). A short private note from one member to another. It is never in the Community room: only the sender and the recipient can
-- read it. The recipient's Home shows it as a visit (home-visit.js): the sender's companion flies into their world with the words.
create table if not exists public.world_notes (
  id uuid primary key default gen_random_uuid(),
  from_uid uuid not null default auth.uid() references auth.users(id) on delete cascade,
  to_uid uuid not null references auth.users(id) on delete cascade,
  from_name text not null default '',
  body text not null,
  created_at timestamptz not null default now(),
  seen_at timestamptz,
  constraint world_notes_body check (char_length(btrim(body)) between 1 and 280),
  constraint world_notes_name check (char_length(from_name) <= 40),
  constraint world_notes_not_self check (from_uid <> to_uid)
);
create index if not exists world_notes_to on public.world_notes (to_uid, created_at desc);
create index if not exists world_notes_from on public.world_notes (from_uid, created_at desc);
alter table public.world_notes enable row level security;
revoke all on public.world_notes from anon;
grant select, insert on public.world_notes to authenticated;
drop policy if exists "world notes read own" on public.world_notes;
create policy "world notes read own" on public.world_notes for select to authenticated
  using (to_uid = (select auth.uid()) or from_uid = (select auth.uid()));
drop policy if exists "world notes send" on public.world_notes;
create policy "world notes send" on public.world_notes for insert to authenticated
  with check (
    from_uid = (select auth.uid())
    and not exists (select 1 from public.community_kicks k where k.user_id = (select auth.uid()))
    and not exists (select 1 from public.community_blocks b where b.user_id = to_uid and b.blocked_user_id = (select auth.uid()))
    and (select count(*) from public.world_notes w where w.from_uid = (select auth.uid()) and w.created_at > now() - interval '1 day') < 30
  );
-- the recipient marks a note as seen (nothing else can change)
create or replace function public.world_note_seen(p_id uuid)
returns boolean language sql security definer set search_path to '' as $$
  update public.world_notes set seen_at = coalesce(seen_at, now()) where id = p_id and to_uid = (select auth.uid()) returning true;
$$;
revoke all on function public.world_note_seen(uuid) from public, anon;
grant execute on function public.world_note_seen(uuid) to authenticated;
notify pgrst, 'reload schema';
