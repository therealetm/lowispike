-- Studio membership (3 Dec 2026, Emmanuel: only members see the Swipe file; the owner always can).
-- Members: app_metadata.lowi_member_grant = true (owner let them in) or lowi_member_until in the future (paid, set by the member function).
-- Safe to run twice.
create or replace function public.is_studio_member() returns boolean language sql stable security definer set search_path = '' as $f$
  select coalesce((auth.jwt()->'app_metadata'->>'lowi_member_grant')::boolean, false)
      or coalesce((auth.jwt()->'app_metadata'->>'lowi_member_until')::timestamptz > now(), false)
      or public.is_app_owner() $f$;
grant execute on function public.is_studio_member() to anon, authenticated;
drop policy if exists "studio config readable by everyone" on public.studio_config;
drop policy if exists "studio config members" on public.studio_config;
create policy "studio config members" on public.studio_config for select to authenticated using (public.is_studio_member());
