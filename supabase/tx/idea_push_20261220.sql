-- 20 Dec 2026, meal ideas from others (n1-push idea.ts, action "ideas" from the 5-minute cron; DECISIONS.md "one idea a day").
-- The owner, 20 Dec 2026: "I want someone to enter my app and within a month get healthier ... Fyp sends you notifications of what
-- someone shared to give you ideas."
--
-- What this adds (safe to run twice: if not exists / create or replace; nothing existing is changed or deleted):
--   public.n1_idea_log      the push function's own book: ONE row per person and local day (primary key), written as the claim before
--                           any idea is sent, so a person never gets two ideas on one day. Service role only.
--   n1_idea_posts(since)    the fresh Community meal posts (room 'all', the plate mark) that may become an idea: never a bot, never a
--                           person removed from the Community, never someone who switched "People can follow my meals" off. Only what
--                           every member can already read in the Community. Service role only.
--   n1_idea_ties(to, from)  for the people who may get an idea now and the people who posted: who is close (I follow their meals, they
--                           are in my tree, or we joined trees) and who is blocked (either way, in the chat or for following). Only the
--                           pairs that matter come back. Service role only.
-- Needs supabase/tx/follow_meals_20261219.sql (meal_follows, meal_follow_prefs, meal_follow_bans). The tree tables and the chat block
-- list are used when they are there. No schedule to add: the existing 5-minute cron that calls n1-push {"a":"cron"} runs the ideas.
-- No health data is stored here. No XP.

create table if not exists public.n1_idea_log (
  to_uid uuid not null,
  day text not null,
  message_id text,
  from_uid uuid,
  at timestamptz not null default now(),
  primary key (to_uid, day),
  constraint n1_idea_log_day check (day ~ '^\d{4}-\d\d-\d\d$')
);
create index if not exists n1_idea_log_at on public.n1_idea_log (at);
alter table public.n1_idea_log enable row level security;
revoke all on public.n1_idea_log from public, anon, authenticated;

create or replace function public.n1_idea_posts(p_since timestamptz)
returns table (id text, user_id uuid, who text, body text, meal jsonb, created_at timestamptz, test boolean)
language plpgsql stable security definer set search_path = '' as $$
declare gone uuid[] := '{}';
begin
  if to_regclass('public.community_kicks') is not null then
    execute 'select coalesce(array_agg(k.user_id), ''{}'') from public.community_kicks k' into gone;
  end if;
  return query
  select m.id::text, p.id, left(coalesce(m.who::text, p.name::text, ''), 40), m.body::text,
         case when jsonb_typeof(to_jsonb(m.meal)) = 'object' then to_jsonb(m.meal) else null end,
         m.created_at, coalesce(p.test, false)
  from public.messages m
  join public.profiles p on p.id::text = m.user_id::text
  where m.room = 'all'
    and m.created_at >= greatest(coalesce(p_since, now() - interval '24 hours'), now() - interval '2 days')
    and left(coalesce(m.body::text, ''), 2) = (U&'\+01F37D' || ' ')
    and not coalesce(p.bot, false)
    and not (p.id = any(gone))
    and not exists (select 1 from public.meal_follow_prefs f where f.user_id = p.id and not f.allow)
  order by m.created_at desc
  limit 300;
end $$;
revoke all on function public.n1_idea_posts(timestamptz) from public, anon, authenticated;
grant execute on function public.n1_idea_posts(timestamptz) to service_role;

create or replace function public.n1_idea_ties(p_to uuid[], p_from uuid[])
returns table (to_uid uuid, from_uid uuid, close boolean, blocked boolean)
language plpgsql stable security definer set search_path = '' as $$
declare t uuid[] := coalesce(p_to[1:500], '{}'); f uuid[] := coalesce(p_from[1:500], '{}');
begin
  -- close: I follow their meals
  return query select m.follower, m.followee, true, false from public.meal_follows m where m.follower = any(t) and m.followee = any(f);
  -- blocked from following, either way
  return query select b.user_id, b.banned, false, true from public.meal_follow_bans b where b.user_id = any(t) and b.banned = any(f);
  return query select b.banned, b.user_id, false, true from public.meal_follow_bans b where b.banned = any(t) and b.user_id = any(f);
  -- close: they are in my tree (an app account), or we joined trees
  if to_regclass('public.life_tree') is not null then
    return query execute 'select l.owner, l.person, true, false from public.life_tree l where l.owner = any($1) and l.person = any($2)' using t, f;
  end if;
  if to_regclass('public.life_tree_links') is not null then
    return query execute 'select l.a, l.b, true, false from public.life_tree_links l where l.status = ''joined'' and l.a = any($1) and l.b = any($2)
                          union all select l.b, l.a, true, false from public.life_tree_links l where l.status = ''joined'' and l.b = any($1) and l.a = any($2)' using t, f;
  end if;
  -- blocked in the chat, either way (app-store-moderation.sql)
  if to_regclass('public.community_blocks') is not null then
    return query execute 'select c.user_id, c.blocked_user_id, false, true from public.community_blocks c where c.user_id = any($1) and c.blocked_user_id = any($2)
                          union all select c.blocked_user_id, c.user_id, false, true from public.community_blocks c where c.blocked_user_id = any($1) and c.user_id = any($2)' using t, f;
  end if;
end $$;
revoke all on function public.n1_idea_ties(uuid[], uuid[]) from public, anon, authenticated;
grant execute on function public.n1_idea_ties(uuid[], uuid[]) to service_role;

-- the book is kept short
delete from public.n1_idea_log where at < now() - interval '14 days';

notify pgrst, 'reload schema';
