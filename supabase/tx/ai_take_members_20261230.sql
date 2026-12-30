-- The app's own daily AI stop is one number for everybody again (30 Dec 2026, Emmanuel: "Legacy members and €99 members must not
-- spend my Gemini quota"; DECISIONS.md "the Creator Studio has no AI of its own"). Safe to run twice.
-- Since 8 Dec 2026 (studio_lock_20261208.sql) every paying member added 60 requests a day to the app's stop of 400, so the Studio's
-- AI never ran out for them. The Studio asks each member's own assistant now, so that room is not needed: a member counts like any
-- other account, up to the 400 and not one more. Guests still stop at three quarters of it. The rest of the function is unchanged.
create or replace function public.ai_take(p_subject text, p_feature text, p_user_max int, p_global_max int)
returns text language plpgsql security definer set search_path = '' as $$
declare d date := (now() at time zone 'utc')::date; mine int; total int;
begin
  perform pg_advisory_xact_lock(hashtext('ai_take' || d::text));
  select coalesce(sum(n), 0) into total from public.ai_usage where day = d and feature <> 'profile';
  if p_feature <> 'profile' then
    if total >= p_global_max then return 'global'; end if;
    if p_global_max < 1000000000 and total >= p_global_max::bigint * 3 / 4 and public.ai_tier(p_subject) = 0 then return 'global'; end if;
  end if;
  select coalesce(n, 0) into mine from public.ai_usage where day = d and subject = p_subject and feature = p_feature;
  if coalesce(mine, 0) >= p_user_max then return 'user'; end if;
  insert into public.ai_usage (day, subject, feature, n) values (d, p_subject, p_feature, 1)
    on conflict (day, subject, feature) do update set n = public.ai_usage.n + 1;
  delete from public.ai_usage where day < d - 14;
  return 'ok';
end $$;
revoke execute on function public.ai_take(text, text, int, int) from public, anon, authenticated;
grant execute on function public.ai_take(text, text, int, int) to service_role;
