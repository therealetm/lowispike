-- 9 Dec 2026 (Emmanuel, in his Feedback inbox > Reviews: "some of them I rejected, and it still stayed there ... I want to be able to
-- delete those ones"). Run this once in the Supabase SQL editor. It is safe to run again.
--
-- What it changes:
-- 1. The owner may delete a review for good. Until now `authenticated` had no DELETE right on public.app_reviews at all, so the
--    owner policy (app_reviews_owner_all, for all) could never pass for a delete. Members still cannot delete: no policy of theirs
--    covers delete, only the owner's does.
-- 2. The owner may delete a review's voice file from the public 'media' bucket: only files named <account id>/review-<number>.<ext>,
--    never any other media. (Storage's remove call also needs to see the object, hence the select policy for the same files.)
-- 3. A person whose review was rejected and who then writes a new one is waiting for approval again (not stuck under Rejected).
--    The new review ask (review-ask.js, 9 Dec 2026) asks everyone once more, so this will happen.
--
-- Until this has run, the app does what today's rules allow: Delete takes the review off the website (hidden), removes it from
-- the owner's inbox on that phone for good, and finishes the real delete by itself the next time the inbox opens (feedback.js).

grant delete on public.app_reviews to authenticated;   -- only passes the owner policy (app_reviews_owner_all)

drop policy if exists "owner reads review voice notes" on storage.objects;
create policy "owner reads review voice notes" on storage.objects for select to authenticated
  using (bucket_id = 'media' and public.is_app_owner() and name ~ '^[0-9a-f-]{36}/review-[0-9]{6,20}\.(m4a|webm|ogg)$');
drop policy if exists "owner deletes review voice notes" on storage.objects;
create policy "owner deletes review voice notes" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and public.is_app_owner() and name ~ '^[0-9a-f-]{36}/review-[0-9]{6,20}\.(m4a|webm|ogg)$');

-- the guard of app_reviews_approve_20261129.sql, plus: a changed review is no longer hidden (it waits; it is not public)
create or replace function public.app_reviews_guard() returns trigger language plpgsql as $$
begin
  if not public.is_app_owner() then
    -- a person who changes their words, stars or voice note goes back to waiting for approval
    if new.body is distinct from old.body or new.voice_url is distinct from old.voice_url or new.stars is distinct from old.stars then
      new.approved := false; new.approved_at := null; new.hidden := false;
    else new.approved := old.approved; new.approved_at := old.approved_at; new.hidden := old.hidden; end if;
  elsif new.approved and not coalesce(old.approved, false) then new.approved_at := now();
  end if;
  new.updated_at := now();
  return new;
end $$;
