-- Studio payment lock: the owner's own switch (8 Dec 2026, Emmanuel: "Do I even have the power to just unlock it? Give me the
-- power ... I want to be able to click on the button that locks it in the payment, or turn it off, and then it's open for
-- everyone else"). Safe to run twice. Needs studio_members_20261203.sql and studio_tighten_20261203.sql (live since 3 Dec 2026).
--
--  * public.studio_settings, one row 'main'. open = false: the payment lock is on (members and the owner only, as before).
--    open = true: everyone signed in with a real account counts as a member: the full Swipe file, the knowledge chat and the
--    Studio AI, inside the same daily limits. Guest sessions (anonymous sign-in) stay outside either way, so nobody can mint
--    accounts in a loop to use up the AI.
--  * Only the owner changes it (studio_open_set). Everyone may read it (studio_open).
--  * ai_take only counts again. On 3 Dec the Studio's members-only rule was put inside it for every subject that is a person's
--    id. The app's own AI (lowi-ai: ask, meal fix, translate, voice review) counts by the person's id too, so that rule also
--    stopped every app user who is not a Studio member. The rule now sits where it belongs: studio-ai asks
--    studio_member_uid() itself, knowledge and knowledge-voice ask is_studio_member(), pictures and videos keep it in
--    ai_credit_take().
--  * The whole-app stop (p_global_max, 400 requests a day) now has three steps (ai_tier), so nobody can use the AI up for
--    the people behind them:
--      - guest sessions and callers without a session stop when the day has reached three quarters of it (300 of 400): a
--        script that mints guest accounts or invents addresses can never use up the AI for people with an account;
--      - people with an account stop at the full 400, as before;
--      - people who pay, or whom the owner let in, go on past it: 60 more a day for every paying member. Free use can never
--        stop a paying client. Open access and free grants add nothing to that reserve: nobody pays for them, so the owner's
--        cost stays capped while the Studio is open.

create table if not exists public.studio_settings (
  id text primary key,
  open boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.studio_settings enable row level security;
revoke all on public.studio_settings from public, anon, authenticated;
insert into public.studio_settings (id, open) values ('main', false) on conflict (id) do nothing;

create or replace function public.studio_open() returns boolean language sql stable security definer set search_path = '' as $f$
  select coalesce((select s.open from public.studio_settings s where s.id = 'main'), false) $f$;
revoke all on function public.studio_open() from public;
grant execute on function public.studio_open() to anon, authenticated, service_role;

create or replace function public.studio_open_set(p_open boolean) returns boolean language plpgsql volatile security definer set search_path = '' as $f$
begin
  if not public.is_app_owner() then raise exception 'owner only'; end if;
  insert into public.studio_settings (id, open, updated_at) values ('main', coalesce(p_open, false), now())
    on conflict (id) do update set open = excluded.open, updated_at = excluded.updated_at;
  return coalesce(p_open, false);
end $f$;
revoke all on function public.studio_open_set(boolean) from public, anon;
grant execute on function public.studio_open_set(boolean) to authenticated;

-- a member by the session token (row level security on studio_config and studio_cards_full, knowledge, knowledge-voice)
create or replace function public.is_studio_member() returns boolean language sql stable security definer set search_path = '' as $f$
  select coalesce((auth.jwt()->'app_metadata'->>'lowi_member_grant')::boolean, false)
      or coalesce((auth.jwt()->'app_metadata'->>'lowi_member_until')::timestamptz > now(), false)
      or public.is_app_owner()
      or (public.studio_open() and (select auth.uid()) is not null and not coalesce((auth.jwt()->>'is_anonymous')::boolean, false)) $f$;
grant execute on function public.is_studio_member() to anon, authenticated;

-- a member by id, read fresh from the account (the Studio AI functions, with the service role)
create or replace function public.studio_member_uid(p uuid) returns boolean language sql stable security definer set search_path = '' as $f$
  select exists (select 1 from public.app_admins a where a.user_id = p) or exists (select 1 from auth.users u where u.id = p and (
    coalesce((u.raw_app_meta_data->>'lowi_member_grant')::boolean, false) or coalesce((u.raw_app_meta_data->>'lowi_member_until')::timestamptz > now(), false)
    or (public.studio_open() and not coalesce(u.is_anonymous, false)))) $f$;
revoke all on function public.studio_member_uid(uuid) from public, anon, authenticated;
grant execute on function public.studio_member_uid(uuid) to service_role;

-- how many people pay right now (never fails: a broken value in one account must not stop the app's AI)
create or replace function public.studio_paid_count() returns int language plpgsql stable security definer set search_path = '' as $f$
declare n int;
begin
  select count(*)::int into n from auth.users u
   where (u.raw_app_meta_data->>'lowi_member_until') is not null and (u.raw_app_meta_data->>'lowi_member_until')::timestamptz > now();
  return coalesce(n, 0);
exception when others then return 0;
end $f$;
revoke all on function public.studio_paid_count() from public, anon, authenticated;
grant execute on function public.studio_paid_count() to service_role;

-- whose request is it? 0 = a guest session or no session at all, 1 = a person with an account, 2 = pays or was let in by the
-- owner. Subjects are a person's id (sometimes with ":deep" behind it), "ip:..." or "owner". Never fails: unreadable -> 1.
create or replace function public.ai_tier(p_subject text) returns int language plpgsql stable security definer set search_path = '' as $f$
declare guest boolean; let_in boolean;
begin
  if p_subject is null or p_subject !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(:.*)?$' then return 0; end if;
  select coalesce(u.is_anonymous, false),
         coalesce((u.raw_app_meta_data->>'lowi_member_grant')::boolean, false) or coalesce((u.raw_app_meta_data->>'lowi_member_until')::timestamptz > now(), false)
    into guest, let_in from auth.users u where u.id = left(p_subject, 36)::uuid;
  if not found then return 0; end if;
  if let_in then return 2; end if;
  return case when guest then 0 else 1 end;
exception when others then return 1;
end $f$;
revoke all on function public.ai_tier(text) from public, anon, authenticated;
grant execute on function public.ai_tier(text) to service_role;

create or replace function public.ai_take(p_subject text, p_feature text, p_user_max int, p_global_max int)
returns text language plpgsql security definer set search_path = '' as $$
declare d date := (now() at time zone 'utc')::date; mine int; total int; tier int;
begin
  perform pg_advisory_xact_lock(hashtext('ai_take' || d::text));
  select coalesce(sum(n), 0) into total from public.ai_usage where day = d and feature <> 'profile';
  if p_feature <> 'profile' then
    if p_global_max >= 1000000000 then
      if total >= p_global_max then return 'global'; end if;          -- the owner's calls: never reached
    elsif total >= p_global_max::bigint * 3 / 4 then                   -- the last quarter: who is asking?
      tier := public.ai_tier(p_subject);
      if tier = 0 then return 'global'; end if;
      if total >= p_global_max and (tier < 2 or total >= p_global_max::bigint + 60 * public.studio_paid_count()) then return 'global'; end if;
    end if;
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
