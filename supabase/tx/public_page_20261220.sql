-- 20 Dec 2026, the creator page: a person's own link-in-bio page at https://lowispike.com/@handle (profile-page.js, u/index.html;
-- DECISIONS.md "their own link tree").
-- Emmanuel, 20 Dec 2026: "And then when we click on the profile ... This is what becomes their link tree, their own link tree ... The
-- goal is to have food creators want to use our app so that they can have their recipes very simply found within our app ... the
-- creator can put the link in the description ... When people click on it, they get on the profile where they see the birthday, like
-- all that stuff that we already have, and the pictures, which are not just pictures. When you click on it, you get the full detail."
--
-- What this adds (safe to run twice: add column if not exists / create or replace / drop ... if exists; nothing existing is deleted):
--   profiles.handle       the person's own link name (lowispike.com/@handle): 3 to 24 small letters, numbers, . or _, starting with a
--                         letter or number, unique, never a reserved word (a top-level folder of the site and a few service words).
--                         Kept when the page is switched off, so nobody else takes it.
--   profiles.page_public  the "Public page" switch, default OFF. Only while it is on can anyone without an account read the page.
--   public.page_me()                 my own handle and switch (members).
--   public.page_handle_free(handle)  'ok' | 'mine' | 'taken' | 'bad' | 'reserved' for the live check while typing (members).
--   public.page_set(on, handle)      switch my page on or off and/or choose my handle; answers {ok, on, handle} or {ok:false, why}.
--   public.page_link(target)         another member's handle, only while their page is on (members).
--   public.public_page(handle)       the page itself, for anyone (anon too): only the fields listed below, or {private:true} /
--                                    {missing:true}. A signed-in caller also gets the person's id (to open the in-app page).
--   public.public_recipe(id, lang)   the recipe already written for one of those meals (public.meal_recipes), only while the poster's
--                                    page is on. It never asks for a new recipe (that stays a members' feature, lowi-ai photorecipe).
-- What a public page shows (the same list the switch sheet tells the person): name, profile picture (https only), companion look,
-- star sign, birthday as day and month (profiles.bday is stored as 0004-MM-DD: never a year), personality type (only with a birthday,
-- as the Community card does), level, follower count, and the food photos posted to the Community chat (room 'all') with their dish
-- name, label and photo-check numbers. Never public: chat text, photo captions, voice notes, whom they follow, health, cycle, sleep,
-- weight, anything logged privately. No XP is paid for anything here.

alter table public.profiles add column if not exists handle text;
alter table public.profiles add column if not exists page_public boolean not null default false;

-- the words nobody can take: every top-level folder of the site (a handle must never shadow a real page) and a few service words
create or replace function public.page_reserved(h text)
returns boolean language sql immutable set search_path = '' as $$
  select coalesce(h, '') = any (array[
    'u', 'app', 'admin', 'lowispike', 'api', 'help', 'www', 'index', 'support', 'privacy', 'impressum', 'login', 'signup', 'settings',
    'me', 'official', 'team', 'owner', 'root', 'null', 'undefined',
    'affiliates', 'app-voice', 'behealthy', 'camera', 'chat', 'claim', 'companion', 'create', 'dac', 'data', 'docs', 'doors', 'fakeaway', 'fhp',
    'fonts', 'fy-img', 'gap', 'handoff', 'home-stream', 'ios', 'kitchen', 'last-words-voice', 'launch', 'list', 'mail', 'media', 'move',
    'mystore', 'playtest', 'pmos', 'post', 'review-voice', 'santa', 'scripts', 'seller-zone-img', 'share-in', 'sleep', 'startup',
    'steps', 'store', 'stream-ride', 'studio', 'supabase', 'tests', 'tools', 'tutorial-img', 'tutorial-voice', 'vendor', 'voices', 'water'])
$$;
revoke all on function public.page_reserved(text) from public;
grant execute on function public.page_reserved(text) to anon, authenticated;

-- the rules live on the column itself, so a direct profile write can never store a bad or reserved handle either
alter table public.profiles drop constraint if exists profiles_handle_ok;
alter table public.profiles add constraint profiles_handle_ok
  check (handle is null or (handle ~ '^[a-z0-9][a-z0-9._]{2,23}$' and not public.page_reserved(handle)));
create unique index if not exists profiles_handle_unique on public.profiles (handle) where handle is not null;

-- the one way a typed handle is read: trimmed, a leading @ and a pasted link dropped, small letters
create or replace function public.page_norm(h text)
returns text language sql immutable set search_path = '' as $$
  select lower(regexp_replace(btrim(coalesce(h, '')), '^(https?://)?([a-z0-9.-]+\.[a-z]+/)?(lowispike/)?(u/\?)?@?', '', 'i'))
$$;
revoke all on function public.page_norm(text) from public;
grant execute on function public.page_norm(text) to anon, authenticated;

create or replace function public.page_why(h text, me uuid)
returns text language plpgsql stable security definer set search_path = '' as $$
declare who uuid;
begin
  if h is null or h !~ '^[a-z0-9][a-z0-9._]{2,23}$' then return 'bad'; end if;
  if public.page_reserved(h) then return 'reserved'; end if;
  select p.id into who from public.profiles p where p.handle = h;
  if who is null then return 'ok'; end if;
  if who = me then return 'mine'; end if;
  return 'taken';
end $$;
revoke all on function public.page_why(text, uuid) from public, anon, authenticated;

-- a person who may have a public page at all: a real member (not a bot, not a test account, not removed from the Community)
create or replace function public.page_person_ok(p_id uuid)
returns boolean language plpgsql stable security definer set search_path = '' as $$
declare kicked boolean := false;
begin
  if p_id is null then return false; end if;
  if not exists (select 1 from public.profiles p where p.id = p_id and not coalesce(p.bot, false) and not coalesce(p.test, false)) then return false; end if;
  if to_regclass('public.community_kicks') is not null then
    execute 'select exists (select 1 from public.community_kicks k where k.user_id = $1)' into kicked using p_id;
    if kicked then return false; end if;
  end if;
  return true;
end $$;
revoke all on function public.page_person_ok(uuid) from public, anon, authenticated;

create or replace function public.page_me()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me uuid := (select auth.uid()); p public.profiles;
begin
  if me is null then raise exception 'sign in' using errcode = '42501'; end if;
  select * into p from public.profiles x where x.id = me;
  return jsonb_build_object('handle', p.handle, 'on', coalesce(p.page_public, false) and p.handle is not null, 'ok', public.page_person_ok(me));
end $$;
revoke all on function public.page_me() from public, anon;
grant execute on function public.page_me() to authenticated;

create or replace function public.page_handle_free(p_handle text)
returns text language plpgsql stable security definer set search_path = '' as $$
declare me uuid := (select auth.uid());
begin
  if me is null then raise exception 'sign in' using errcode = '42501'; end if;
  return public.page_why(public.page_norm(p_handle), me);
end $$;
revoke all on function public.page_handle_free(text) from public, anon;
grant execute on function public.page_handle_free(text) to authenticated;

create or replace function public.page_set(p_on boolean, p_handle text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := (select auth.uid()); h text; why text; cur public.profiles;
begin
  if me is null then raise exception 'sign in' using errcode = '42501'; end if;
  select * into cur from public.profiles x where x.id = me;
  if cur.id is null then return jsonb_build_object('ok', false, 'why', 'noprofile'); end if;
  if not public.page_person_ok(me) then return jsonb_build_object('ok', false, 'why', 'notallowed'); end if;
  h := cur.handle;
  if p_handle is not null and btrim(p_handle) <> '' then
    h := public.page_norm(p_handle);
    why := public.page_why(h, me);
    if why not in ('ok', 'mine') then return jsonb_build_object('ok', false, 'why', why); end if;
  end if;
  if coalesce(p_on, false) and h is null then return jsonb_build_object('ok', false, 'why', 'bad'); end if;
  begin
    update public.profiles set handle = h, page_public = coalesce(p_on, page_public) where id = me;
  exception when unique_violation then
    return jsonb_build_object('ok', false, 'why', 'taken');
  end;
  select * into cur from public.profiles x where x.id = me;
  return jsonb_build_object('ok', true, 'on', cur.page_public and cur.handle is not null, 'handle', cur.handle);
end $$;
revoke all on function public.page_set(boolean, text) from public, anon;
grant execute on function public.page_set(boolean, text) to authenticated;

create or replace function public.page_link(target uuid)
returns text language sql stable security definer set search_path = '' as $$
  select case when (select auth.uid()) is null then null else
    (select p.handle from public.profiles p where p.id = target and p.page_public and p.handle is not null and public.page_person_ok(p.id)) end
$$;
revoke all on function public.page_link(uuid) from public, anon;
grant execute on function public.page_link(uuid) to authenticated;

-- one meal post as the page shows it: only the meal link of the body (photo, label, dish name), never the caption typed with it,
-- and only the photo-check fields the app already whitelists (LowiMealDetailCore.clean)
create or replace function public.page_meal(m_id text, m_uid uuid, m_body text, m_meal jsonb, m_at timestamptz)
returns jsonb language plpgsql immutable set search_path = '' as $$
declare x text[]; md jsonb := null;
begin
  x := regexp_match(coalesce(m_body, ''),
    '(https://vnfwmifmsfecascwaody\.supabase\.co/storage/v1/object/public/media/([A-Za-z0-9_-]{6,64})/meal-[A-Za-z0-9_-]{4,80}\.(jpe?g|webp|png))#l=(low|mid|high)&n=([A-Za-z0-9%._~!*''()-]+)');
  if x is null or x[2] <> m_uid::text or length(x[5]) > 400 then return null; end if;
  if m_meal is not null and jsonb_typeof(m_meal) = 'object' then
    md := jsonb_strip_nulls(jsonb_build_object(
      'v', 1, 'name', m_meal->'name', 'lvl', m_meal->'lvl', 'bs', m_meal->'bs', 'net', m_meal->'net', 'drink', m_meal->'drink',
      'verdict', m_meal->'verdict', 'rule', m_meal->'rule', 'low', m_meal->'low', 'note', m_meal->'note', 'energy', m_meal->'energy',
      'items', m_meal->'items', 'total', m_meal->'total'));
    if length(md::text) > 6000 then md := null; end if;
  end if;
  return jsonb_build_object('id', m_id, 'src', x[1], 'lvl', x[4], 'n', x[5], 'md', md, 'ts', (extract(epoch from m_at) * 1000)::bigint);
end $$;
revoke all on function public.page_meal(text, uuid, text, jsonb, timestamptz) from public, anon, authenticated;

create or replace function public.public_page(p_handle text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me uuid := (select auth.uid()); h text := public.page_norm(p_handle); p public.profiles; meals jsonb; n bigint := 0; fol bigint := 0; bd text;
begin
  if h !~ '^[a-z0-9][a-z0-9._]{2,23}$' then return jsonb_build_object('missing', true); end if;
  select * into p from public.profiles x where x.handle = h;
  if p.id is null or not public.page_person_ok(p.id) then return jsonb_build_object('missing', true); end if;
  if not p.page_public then
    return case when me is null then jsonb_build_object('private', true) else jsonb_build_object('private', true, 'uid', p.id) end;
  end if;
  select coalesce(jsonb_agg(j order by (j->>'ts')::bigint desc), '[]'::jsonb) into meals from (
    select public.page_meal(m.id::text, m.user_id, m.body, m.meal, m.created_at) as j
    from public.messages m
    where m.user_id = p.id and m.room = 'all' and left(coalesce(m.body, ''), 2) = (U&'\+01F37D' || ' ')
    order by m.created_at desc limit 60) s where j is not null;
  select count(*) into n from public.messages m where m.user_id = p.id and m.room = 'all' and left(coalesce(m.body, ''), 2) = (U&'\+01F37D' || ' ')
    and public.page_meal(m.id::text, m.user_id, m.body, null, m.created_at) is not null;
  if to_regclass('public.meal_follows') is not null then
    execute 'select count(*) from public.meal_follows f where f.followee = $1' into fol using p.id;
  end if;
  bd := case when coalesce(p.bday, '') ~ '^0004-[01][0-9]-[0-3][0-9]$' then p.bday else null end;
  return jsonb_strip_nulls(jsonb_build_object(
    'handle', p.handle, 'uid', case when me is null then null else p.id end,
    'name', left(coalesce(p.name, ''), 40),
    'avatar', case when coalesce(p.avatar, '') ~ '^https://' and length(p.avatar) <= 500 then p.avatar else null end,
    'look', case when length(coalesce(p.look, '')) between 1 and 200 then p.look else null end,
    'bday', bd, 'mbti', case when bd is not null and coalesce(p.mbti, '') ~ '^[IE][NS][TF][JP]$' then p.mbti else null end,
    'lv', greatest(1, coalesce(p.lv, 1)), 'followers', fol, 'meals_n', n, 'meals', meals));
end $$;
revoke all on function public.public_page(text) from public;
grant execute on function public.public_page(text) to anon, authenticated;

create or replace function public.public_recipe(p_id text, p_lang text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select r.recipe from public.meal_recipes r
  join public.messages m on m.id::text = r.message_id
  join public.profiles p on p.id = m.user_id
  where r.message_id = p_id and r.lang = p_lang and m.room = 'all' and p.page_public and p.handle is not null and public.page_person_ok(p.id)
  limit 1
$$;
revoke all on function public.public_recipe(text, text) from public;
grant execute on function public.public_recipe(text, text) to anon, authenticated;

notify pgrst, 'reload schema';
