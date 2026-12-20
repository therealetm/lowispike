-- 20 Dec 2026, "their companions in your water" (friends-aquarium.js; DECISIONS.md, 20 Dec 2026).
-- Emmanuel, 17 Dec 2026: "an actual aquarium where I could also see my friend's companion in my world ... How they're feeling, if
-- they're getting neglected ... if someone hasn't logged into their app for like a week, their companion then is dying."
--
-- What this adds (safe to run twice: if not exists / create or replace; nothing existing is changed or deleted):
--   public.aquarium_prefs      one row per person who ever touched the switch "My companion visits others" (default: it visits).
--                              No policy and no grant: read and written only through the functions below.
--   aquarium_me()              my own switch.
--   aquarium_visit_set(on)     set my switch.
--   aquarium_visitors(ids)     the companions that may swim in MY aquarium: of the people in `ids` that I follow (meal_follows) and of
--                              the family I joined trees with (life_tree_links, status 'joined'). Per person: the look they already
--                              publish (profiles.look), their level, their name, kin (joined family) and ONE coarse number: whole
--                              days since their app was last open, never more than 30. Nothing for: someone I am not connected to,
--                              a hidden companion (no published look), someone who switched visiting off, someone who blocked me
--                              from following, bots, test accounts, people removed from the Community. At most 24 rows.
-- No table policy is opened. No health data. No XP. Needs supabase/tx/follow_meals_20261219.sql (meal_follows, meal_follow_bans).
-- Note: people_seen() (23 Nov 2026) already gives every signed-in person everyone's exact last-seen time; this is coarser and narrower.

create table if not exists public.aquarium_prefs (
  user_id uuid primary key references auth.users(id) on delete cascade,
  visit boolean not null default true,
  updated_at timestamptz not null default now()
);
alter table public.aquarium_prefs enable row level security;
revoke all on public.aquarium_prefs from public, anon, authenticated;

create or replace function public.aquarium_me()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me uuid := (select auth.uid());
begin
  if me is null then raise exception 'sign in' using errcode = '42501'; end if;
  return jsonb_build_object('visit', coalesce((select a.visit from public.aquarium_prefs a where a.user_id = me), true));
end $$;
revoke all on function public.aquarium_me() from public, anon;
grant execute on function public.aquarium_me() to authenticated;

create or replace function public.aquarium_visit_set(p_on boolean)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := (select auth.uid());
begin
  if me is null then raise exception 'sign in' using errcode = '42501'; end if;
  insert into public.aquarium_prefs (user_id, visit) values (me, coalesce(p_on, true))
  on conflict (user_id) do update set visit = coalesce(p_on, true), updated_at = now();
  return public.aquarium_me();
end $$;
revoke all on function public.aquarium_visit_set(boolean) from public, anon;
grant execute on function public.aquarium_visit_set(boolean) to authenticated;

create or replace function public.aquarium_visitors(p_ids uuid[])
returns table (id uuid, name text, look text, lv integer, days integer, kin boolean)
language plpgsql stable security definer set search_path = '' as $$
declare me uuid := (select auth.uid()); kin_ids uuid[] := '{}'; tree_ids uuid[] := '{}'; gone_ids uuid[] := '{}'; ask uuid[];
begin
  if me is null then raise exception 'sign in' using errcode = '42501'; end if;
  -- at most 40 asked for at a time
  ask := coalesce(p_ids[1:40], '{}');
  -- the family I joined trees with, either way round (life_tree_family_20261130.sql)
  if to_regclass('public.life_tree_links') is not null then
    execute 'select coalesce(array_agg(case when l.a = $1 then l.b else l.a end), ''{}'') from public.life_tree_links l where l.status = ''joined'' and $1 in (l.a, l.b)'
      into kin_ids using me;
  end if;
  -- 20 Dec 2026 (the visitors swim in the cave): the people I put in my own tree who have an account, of those asked about
  if to_regclass('public.life_tree') is not null then
    execute 'select coalesce(array_agg(t.person), ''{}'') from public.life_tree t where t.owner = $1 and t.person = any($2)'
      into tree_ids using me, ask;
  end if;
  -- people removed from the Community (community_kicks, 25 Oct 2026) visit nobody
  if to_regclass('public.community_kicks') is not null then
    execute 'select coalesce(array_agg(k.user_id), ''{}'') from public.community_kicks k' into gone_ids;
  end if;
  return query
  select p.id,
         left(coalesce(p.name::text, ''), 40),
         p.look::text,
         case when p.lv::text ~ '^[0-9]{1,2}$' then least(25, greatest(1, p.lv::text::integer)) else 1 end,
         case when s.seen is null then null
              else least(30, greatest(0, floor(extract(epoch from (now() - s.seen)) / 86400)))::integer end,
         p.id = any(kin_ids)
  from public.profiles p
  left join lateral (
    select nullif(greatest(
      coalesce(p.last_seen, 'epoch'),
      coalesce((select u.last_sign_in_at from auth.users u where u.id = p.id), 'epoch'),
      coalesce((select max(greatest(x.refreshed_at, x.updated_at, x.created_at)) from auth.sessions x where x.user_id = p.id), 'epoch')
    ), 'epoch'::timestamptz) as seen
  ) s on true
  where p.id <> me
    and (p.id = any(kin_ids)
         or p.id = any(tree_ids)
         or (p.id = any(ask) and exists (select 1 from public.meal_follows m where m.follower = me and m.followee = p.id)))
    and p.look is not null and p.look::text <> ''
    and not coalesce(p.bot, false) and not coalesce(p.test, false)
    and not (p.id = any(gone_ids))
    and not exists (select 1 from public.aquarium_prefs a where a.user_id = p.id and not a.visit)
    and not exists (select 1 from public.meal_follow_bans b where b.user_id = p.id and b.banned = me)
  order by (p.id = any(kin_ids)) desc, s.seen desc nulls last, p.id
  limit 24;
end $$;
revoke all on function public.aquarium_visitors(uuid[]) from public, anon;
grant execute on function public.aquarium_visitors(uuid[]) to authenticated;
