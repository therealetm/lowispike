-- 28 Nov 2026 fix: the daily cap in the insert policy read world_notes itself, which Postgres refuses ("infinite recursion detected
-- in policy"), so every note was refused (the app showed "You sent a lot today"). The count now runs in a security definer function.
create or replace function public.world_notes_sent_today()
returns integer language sql stable security definer set search_path to '' as $$
  select count(*)::int from public.world_notes w where w.from_uid = (select auth.uid()) and w.created_at > now() - interval '1 day';
$$;
revoke all on function public.world_notes_sent_today() from public, anon;
grant execute on function public.world_notes_sent_today() to authenticated;
drop policy if exists "world notes send" on public.world_notes;
create policy "world notes send" on public.world_notes for insert to authenticated
  with check (
    from_uid = (select auth.uid())
    and not exists (select 1 from public.community_kicks k where k.user_id = (select auth.uid()))
    and not exists (select 1 from public.community_blocks b where b.user_id = to_uid and b.blocked_user_id = (select auth.uid()))
    and public.world_notes_sent_today() < 30
  );
notify pgrst, 'reload schema';
