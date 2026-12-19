-- 19 Dec 2026, "copy their plate" (follow-meals.js; DECISIONS.md "follow what they cook").
-- Emmanuel, 17 Dec 2026: "everyone can follow everyone else's meal prep ... all the user has to do is post the picture of the food
-- into the community ... That then gets converted into a recipe ... if you follow someone, you get a notification and see exactly
-- what they cooked and what they bought ... you can just trade what they're trading. I want that for food."
--
-- What this adds (safe to run twice: if not exists / create or replace / drop ... if exists; nothing existing is changed or deleted):
--   public.meal_follows       who follows whose Community meals. A person inserts and deletes only their OWN rows and reads only
--                             their own; counts come from the functions below. Following shows nothing new: only what the other
--                             person already posted to the Community (messages, room 'all').
--   public.meal_follow_prefs  one row per person: allow (people can follow my meals, default true), share_shop (share my weekly
--                             shopping with followers, default FALSE), shop (the last shared shop: names and rough amounts only)
--                             and when. Read by its owner only; written only through the functions below.
--   public.meal_follow_bans   someone I blocked may not follow me. Read by its owner only; written through meal_follow_ban().
--   public.meal_recipes       the recipe written once from a meal photo, per photo and language. Read by signed-in people only
--                             while the post itself is readable (so a removed person's or a deleted post's recipe is gone too);
--                             written only by the edge function lowi-ai (service role).
--   public.n1_follow_done / n1_follow_log   the push function's own books (one fan-out per post; one push per followed person
--                             per day and three a day per follower). Service role only.
--   trigger messages -> n1-push {"a":"follow"}: asks for the follow pushes right after a meal post lands (pg_net, never blocks the
--                             post). No secret: the function only handles a post the database already accepted, once.
-- No health data is stored here. No XP is paid for anything here.

-- ---------- tables ----------
create table if not exists public.meal_follows (
  follower uuid not null references auth.users(id) on delete cascade,
  followee uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower, followee),
  constraint meal_follows_not_self check (follower <> followee)
);
create index if not exists meal_follows_followee on public.meal_follows (followee);

create table if not exists public.meal_follow_prefs (
  user_id uuid primary key references auth.users(id) on delete cascade,
  allow boolean not null default true,
  share_shop boolean not null default false,
  shop jsonb,
  shop_at timestamptz,
  updated_at timestamptz not null default now(),
  constraint meal_follow_prefs_shop check (shop is null or (jsonb_typeof(shop) = 'array' and length(shop::text) <= 6000))
);

create table if not exists public.meal_follow_bans (
  user_id uuid not null references auth.users(id) on delete cascade,
  banned uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, banned),
  constraint meal_follow_bans_not_self check (user_id <> banned)
);

create table if not exists public.meal_recipes (
  message_id text not null,
  lang text not null,
  recipe jsonb not null,
  created_at timestamptz not null default now(),
  primary key (message_id, lang),
  constraint meal_recipes_id check (char_length(message_id) between 1 and 64),
  constraint meal_recipes_lang check (lang in ('en', 'de', 'es')),
  constraint meal_recipes_size check (jsonb_typeof(recipe) = 'object' and length(recipe::text) <= 6000)
);

create table if not exists public.n1_follow_done (
  message_id text primary key,
  at timestamptz not null default now()
);
create table if not exists public.n1_follow_log (
  id bigint generated always as identity primary key,
  to_uid uuid not null,
  from_uid uuid not null,
  message_id text,
  at timestamptz not null default now()
);
create index if not exists n1_follow_log_to on public.n1_follow_log (to_uid, at);

-- ---------- who may follow whom (the one rule, used by the insert policy and by the state function) ----------
create or replace function public.meal_follow_ok(a uuid, b uuid)
returns boolean language plpgsql stable security definer set search_path = '' as $$
declare kicked boolean := false;
begin
  if a is null or b is null or a = b then return false; end if;
  if not exists (select 1 from public.profiles p where p.id = b and not coalesce(p.bot, false)) then return false; end if;
  if exists (select 1 from public.meal_follow_prefs f where f.user_id = b and not f.allow) then return false; end if;
  if exists (select 1 from public.meal_follow_bans x where x.user_id = b and x.banned = a) then return false; end if;
  -- people removed from the Community (community_kicks, 25 Oct 2026) neither follow nor are followed
  if to_regclass('public.community_kicks') is not null then
    execute 'select exists (select 1 from public.community_kicks k where k.user_id = $1 or k.user_id = $2)' into kicked using a, b;
    if kicked then return false; end if;
  end if;
  if (select count(*) from public.meal_follows m where m.follower = a) >= 300 then return false; end if;
  return true;
end $$;
revoke all on function public.meal_follow_ok(uuid, uuid) from public, anon;
grant execute on function public.meal_follow_ok(uuid, uuid) to authenticated;

-- ---------- row level security ----------
alter table public.meal_follows enable row level security;
revoke all on public.meal_follows from public, anon, authenticated;
grant select, insert, delete on public.meal_follows to authenticated;
drop policy if exists "meal follows read own" on public.meal_follows;
create policy "meal follows read own" on public.meal_follows for select to authenticated using (follower = (select auth.uid()));
drop policy if exists "meal follows insert own" on public.meal_follows;
create policy "meal follows insert own" on public.meal_follows for insert to authenticated
  with check (follower = (select auth.uid()) and public.meal_follow_ok(follower, followee));
drop policy if exists "meal follows delete own" on public.meal_follows;
create policy "meal follows delete own" on public.meal_follows for delete to authenticated using (follower = (select auth.uid()));

alter table public.meal_follow_prefs enable row level security;
revoke all on public.meal_follow_prefs from public, anon, authenticated;
grant select on public.meal_follow_prefs to authenticated;
drop policy if exists "meal follow prefs read own" on public.meal_follow_prefs;
create policy "meal follow prefs read own" on public.meal_follow_prefs for select to authenticated using (user_id = (select auth.uid()));

alter table public.meal_follow_bans enable row level security;
revoke all on public.meal_follow_bans from public, anon, authenticated;
grant select on public.meal_follow_bans to authenticated;
drop policy if exists "meal follow bans read own" on public.meal_follow_bans;
create policy "meal follow bans read own" on public.meal_follow_bans for select to authenticated using (user_id = (select auth.uid()));

alter table public.meal_recipes enable row level security;
revoke all on public.meal_recipes from public, anon, authenticated;
grant select on public.meal_recipes to authenticated;
drop policy if exists "meal recipes read while the post is readable" on public.meal_recipes;
-- the sub-select runs under the reader's own rights on public.messages, so whatever hides a post there hides its recipe here
create policy "meal recipes read while the post is readable" on public.meal_recipes for select to authenticated
  using (exists (select 1 from public.messages m where m.id = message_id));

alter table public.n1_follow_done enable row level security;
revoke all on public.n1_follow_done from public, anon, authenticated;
alter table public.n1_follow_log enable row level security;
revoke all on public.n1_follow_log from public, anon, authenticated;

-- ---------- functions the app calls ----------
-- my own state: my two switches, how many follow me, whom I follow
create or replace function public.meal_follow_me()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me uuid := (select auth.uid()); p public.meal_follow_prefs;
begin
  if me is null then raise exception 'sign in' using errcode = '42501'; end if;
  select * into p from public.meal_follow_prefs f where f.user_id = me;
  return jsonb_build_object(
    'allow', coalesce(p.allow, true),
    'share_shop', coalesce(p.share_shop, false),
    'shop_at', p.shop_at,
    'followers', (select count(*) from public.meal_follows m where m.followee = me),
    'following', coalesce((select jsonb_agg(jsonb_build_object('id', m.followee, 'name', coalesce(pr.name, '')) order by m.created_at desc)
                           from public.meal_follows m left join public.profiles pr on pr.id = m.followee where m.follower = me), '[]'::jsonb));
end $$;
revoke all on function public.meal_follow_me() from public, anon;
grant execute on function public.meal_follow_me() to authenticated;

-- one other person, as the Follow control needs it: do I follow them, may I, how many do, do they share their shop
create or replace function public.meal_follow_state(target uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me uuid := (select auth.uid()); isf boolean;
begin
  if me is null then raise exception 'sign in' using errcode = '42501'; end if;
  if target is null then raise exception 'no target' using errcode = '22023'; end if;
  isf := exists (select 1 from public.meal_follows m where m.follower = me and m.followee = target);
  return jsonb_build_object(
    'following', isf,
    'allowed', isf or public.meal_follow_ok(me, target),
    'followers', (select count(*) from public.meal_follows m where m.followee = target),
    'shares_shop', exists (select 1 from public.meal_follow_prefs f where f.user_id = target and f.share_shop and f.shop is not null));
end $$;
revoke all on function public.meal_follow_state(uuid) from public, anon;
grant execute on function public.meal_follow_state(uuid) to authenticated;

-- my two switches. Turning "people can follow my meals" off ends every follow of me; turning the shop switch off forgets the shop.
create or replace function public.meal_follow_prefs_set(p_allow boolean, p_share boolean)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := (select auth.uid());
begin
  if me is null then raise exception 'sign in' using errcode = '42501'; end if;
  insert into public.meal_follow_prefs (user_id, allow, share_shop)
    values (me, coalesce(p_allow, true), coalesce(p_share, false) and coalesce(p_allow, true))
  on conflict (user_id) do update set
    allow = coalesce(p_allow, public.meal_follow_prefs.allow),
    share_shop = coalesce(p_share, public.meal_follow_prefs.share_shop) and coalesce(p_allow, public.meal_follow_prefs.allow),
    updated_at = now();
  update public.meal_follow_prefs set shop = null, shop_at = null where user_id = me and not share_shop and shop is not null;
  if exists (select 1 from public.meal_follow_prefs f where f.user_id = me and not f.allow) then
    delete from public.meal_follows m where m.followee = me;
  end if;
  return public.meal_follow_me();
end $$;
revoke all on function public.meal_follow_prefs_set(boolean, boolean) from public, anon;
grant execute on function public.meal_follow_prefs_set(boolean, boolean) to authenticated;

-- my last proven weekly shop, kept only while my shop switch is on: [{n: name, q: rough amount}] and nothing else
create or replace function public.meal_follow_shop_set(p_items jsonb)
returns boolean language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := (select auth.uid()); clean jsonb;
begin
  if me is null then raise exception 'sign in' using errcode = '42501'; end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or length(p_items::text) > 12000 then raise exception 'bad items' using errcode = '22023'; end if;
  if not exists (select 1 from public.meal_follow_prefs f where f.user_id = me and f.share_shop and f.allow) then return false; end if;
  select coalesce(jsonb_agg(jsonb_build_object('n', n, 'q', q)), '[]'::jsonb) into clean from (
    select left(btrim(regexp_replace(coalesce(x->>'n', ''), '[[:cntrl:]<>]', '', 'g')), 60) as n,
           left(btrim(regexp_replace(coalesce(x->>'q', ''), '[[:cntrl:]<>]', '', 'g')), 24) as q
    from jsonb_array_elements(p_items) with ordinality as t(x, i)
    where jsonb_typeof(x) = 'object' and btrim(coalesce(x->>'n', '')) <> ''
    order by i limit 60) s;
  if jsonb_array_length(clean) = 0 then return false; end if;
  update public.meal_follow_prefs set shop = clean, shop_at = now(), updated_at = now() where user_id = me;
  return true;
end $$;
revoke all on function public.meal_follow_shop_set(jsonb) from public, anon;
grant execute on function public.meal_follow_shop_set(jsonb) to authenticated;

-- the shared shops of the people I follow (only those who switched sharing on, and only while I follow them)
create or replace function public.meal_follow_shops()
returns table (user_id uuid, name text, items jsonb, shop_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select f.user_id, coalesce(pr.name, ''), f.shop, f.shop_at
  from public.meal_follows m
  join public.meal_follow_prefs f on f.user_id = m.followee and f.allow and f.share_shop and f.shop is not null
  left join public.profiles pr on pr.id = m.followee
  where m.follower = (select auth.uid())
  order by f.shop_at desc nulls last limit 60;
$$;
revoke all on function public.meal_follow_shops() from public, anon;
grant execute on function public.meal_follow_shops() to authenticated;

-- blocking someone (the app's own block list is on the phone): they stop following me and cannot follow me again; unblock lifts it
create or replace function public.meal_follow_ban(target uuid, p_on boolean)
returns boolean language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := (select auth.uid());
begin
  if me is null then raise exception 'sign in' using errcode = '42501'; end if;
  if target is null or target = me then raise exception 'no target' using errcode = '22023'; end if;
  if coalesce(p_on, true) then
    if (select count(*) from public.meal_follow_bans b where b.user_id = me) >= 500 then return false; end if;
    insert into public.meal_follow_bans (user_id, banned) values (me, target) on conflict do nothing;
    delete from public.meal_follows m where (m.follower = target and m.followee = me) or (m.follower = me and m.followee = target);
  else
    delete from public.meal_follow_bans b where b.user_id = me and b.banned = target;
  end if;
  return true;
end $$;
revoke all on function public.meal_follow_ban(uuid, boolean) from public, anon;
grant execute on function public.meal_follow_ban(uuid, boolean) to authenticated;

-- ---------- a deleted post takes its recipes with it ----------
create or replace function public.meal_recipes_drop() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  begin
    delete from public.meal_recipes r where r.message_id = old.id::text;
  exception when others then null;   -- a chat delete must never fail because of this
  end;
  return null;
end $$;
drop trigger if exists meal_recipes_drop on public.messages;
create trigger meal_recipes_drop after delete on public.messages for each row execute function public.meal_recipes_drop();

-- ---------- a fresh meal post asks for the follow pushes ----------
create or replace function public.n1_follow_meal_push() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  begin   -- everything inside: a chat post must never fail because of this
    if new.room is distinct from 'all' or left(coalesce(new.body, ''), 2) <> (U&'\+01F37D' || ' ') then return null; end if;
    if not exists (select 1 from public.meal_follows m where m.followee = new.user_id) then return null; end if;
    perform net.http_post(
      url := 'https://vnfwmifmsfecascwaody.supabase.co/functions/v1/n1-push',
      headers := '{"Content-Type":"application/json"}'::jsonb,
      body := jsonb_build_object('a', 'follow', 'id', new.id::text),
      timeout_milliseconds := 20000);
  exception when others then null;
  end;
  return null;
end $$;
drop trigger if exists n1_follow_meal_push on public.messages;
create trigger n1_follow_meal_push after insert on public.messages for each row execute function public.n1_follow_meal_push();

-- the push function's books are kept short
delete from public.n1_follow_log where at < now() - interval '14 days';
delete from public.n1_follow_done where at < now() - interval '14 days';

notify pgrst, 'reload schema';
