-- 5 Dec 2026 (Emmanuel: a member said the review ("Bewertung") ask doesn't work, so no review ever arrived. "It has to work ... for me
-- to then see it and approve it."). Cause: review-ask.js saved with upsert (INSERT ... ON CONFLICT DO UPDATE). Postgres needs UPDATE
-- rights on every column of the row for that, and members have no UPDATE right on user_id, so every send failed with
-- 42501 "permission denied for table app_reviews" (0 rows saved; 2 voice notes were uploaded and then lost).
-- Fix: one server function saves the member's own review (insert or change), checks the input, and keeps the approval rules of
-- app_reviews_approve_20261129.sql (its triggers still run: a new or changed review waits for the owner's approval).
create or replace function public.submit_app_review(p_stars int, p_body text, p_voice_url text, p_transcript text, p_lang text)
returns json language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); r public.app_reviews;
begin
  if uid is null then raise exception 'signin' using errcode = '28000'; end if;
  if p_stars is null or p_stars < 1 or p_stars > 5 then raise exception 'stars' using errcode = '22023'; end if;
  p_body := left(coalesce(btrim(p_body), ''), 1000);
  p_transcript := left(coalesce(btrim(p_transcript), ''), 2000);
  if p_voice_url = '' then p_voice_url := null; end if;
  if p_body = '' and p_voice_url is null then raise exception 'empty' using errcode = '22023'; end if;
  if p_voice_url is not null and p_voice_url not like 'https://vnfwmifmsfecascwaody.supabase.co/storage/v1/object/public/media/' || uid::text || '/review-%' then
    raise exception 'voice' using errcode = '22023'; end if;
  insert into public.app_reviews (user_id, stars, body, voice_url, transcript, lang)
  values (uid, p_stars, p_body, p_voice_url, p_transcript, case when p_lang in ('en', 'de', 'es') then p_lang else 'en' end)
  on conflict (user_id) do update set stars = excluded.stars, body = excluded.body, voice_url = excluded.voice_url,
    transcript = excluded.transcript, lang = excluded.lang
  returning * into r;
  return json_build_object('ok', true, 'approved', r.approved, 'updated_at', r.updated_at);
end $$;
revoke all on function public.submit_app_review(int, text, text, text, text) from public, anon;
grant execute on function public.submit_app_review(int, text, text, text, text) to authenticated;
