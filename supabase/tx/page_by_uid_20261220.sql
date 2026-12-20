-- 20 Dec 2026 (one-door, part A): an old profile link keeps working.
-- Emmanuel, 20 Dec 2026: "https://lowispike.com/#u=<a member id> / The tree isn't working even on a private page. The link tree is
-- supposed to work, only when a person clicks on the picture to read the recipe as well the signup pops up."
-- Until today "Share profile" handed out lowispike.com/#u=<member id>. Opened without an account that link showed the start screen
-- and never the person. The app now shares lowispike.com/@handle; this function lets the OLD links find the same page.
--
--   public.page_by_uid(uuid)  for anyone (anon too): {"handle": "..."} only while that person's page is switched on (the same rule
--                             as public_page: page_public, a handle, page_person_ok), {"private": true} when the person exists and
--                             their page is off, {"missing": true} otherwise. Nothing else leaves: no name, no picture, no id.
--
-- Safe to run twice (create or replace). Needs supabase/tx/public_page_20261220.sql (profiles.handle, profiles.page_public,
-- page_person_ok). It reads only; it changes no row. No XP.

create or replace function public.page_by_uid(p_uid uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare h text; pub boolean;
begin
  if p_uid is null then return jsonb_build_object('missing', true); end if;
  select p.handle, coalesce(p.page_public, false) into h, pub from public.profiles p where p.id = p_uid;
  if not found or not public.page_person_ok(p_uid) then return jsonb_build_object('missing', true); end if;
  if pub and h is not null then return jsonb_build_object('handle', h); end if;
  return jsonb_build_object('private', true);
end $$;
revoke all on function public.page_by_uid(uuid) from public;
grant execute on function public.page_by_uid(uuid) to anon, authenticated;
