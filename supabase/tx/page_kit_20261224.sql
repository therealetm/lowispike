-- 24 Dec 2026, the creator page: links, social, codes, contact, Impressum (page-kit-core.js, page-kit.js, profile-page.js,
-- u/index.html; DECISIONS.md "the creator page: links, social, codes, contact, Impressum").
-- Emmanuel, 24 Dec 2026: "I want it to be a link tree alternative for food creators ... in Germany, everyone needs a Impressum, there
-- was no place to be able to add our own Impressum ... I want it to be a beacon alternative."
--
-- Run AFTER supabase/tx/public_page_20261220.sql (it uses page_norm, page_person_ok, page_meal and the handle / page_public columns).
-- Safe to run twice: create table if not exists / create or replace; nothing existing is deleted or changed in meaning.
--
-- What this adds:
--   public.page_kits            one row per person: user_id, kit jsonb, updated_at. Row level security is ON with NO policy, and anon /
--                               authenticated have no rights on the table: it is read and written only by the functions below.
--                               (Why a table and not a column on profiles: members can read each other's profiles rows; a kit may hold
--                               a postal address, which must not be readable by a plain profiles select while the page is private.)
--   public.page_kit_clean(kit, uid)  the ONE rule for what a kit may hold. It mirrors page-kit-core.js clean() (same limits, same
--                               patterns; tests/page-kit-20261224.test.cjs compares them). It keeps only known keys and raises
--                               SQLSTATE 'PKIT1' with the message page_kit|<field>|<why> for anything not allowed.
--   public.page_kit_set(p_kit)  save my kit (members; auth.uid() only). Answers {ok:true, kit:<the cleaned kit>} or
--                               {ok:false, why:'long'|'url'|'mail'|'many'|'need'|'kind'|'photo'|'shape'|'big'|'notallowed'|'noprofile', at:<field>}.
--   public.page_kit_me()        my own kit: {kit, on (my page is public), ok}.
--   public.page_kit_of(target)  another member's kit, only while their page is public (members).
--   public.public_page(handle)  REPLACED: exactly the 20 Dec 2026 definition plus one more key, kit, only in the answer for a page
--                               that is public. The private and missing answers are unchanged.
-- The kit, every part optional (see page-kit-core.js for the same list):
--   { v:1, bio <=160,
--     links:[{t <=60, u https, s? <=40, k? shop|news|podcast, ad? true, f? true (one), m? the person's own meal photo}] (max 24),
--     social:{instagram|tiktok|youtube|pinterest|facebook|x|threads|twitch|spotify|website: https},
--     contact:{email?, show? true, form? true (reserved for the relayed contact form)},
--     codes:[{brand <=40, code <=30, note? <=60, u? https}] (max 8),
--     legal:{mode form|link|none, name <=80, stage <=60, biz? true, co <=80, street <=80, zip <=12, city <=60, country <=60, email,
--            email_show? false, phone <=30, vat <=20, small? true, resp <=120, url? https, privacy_url? https} }
-- Text is stored as text (control characters out, spaces collapsed) and escaped by the page when drawn; it is never HTML.
-- A link is https only (never javascript:, data:, http:), at most 500 characters, a real host, plain URL characters.
-- No XP is paid for anything here. No health data is read or stored here.

create table if not exists public.page_kits (
  user_id uuid primary key references auth.users(id) on delete cascade,
  kit jsonb not null,
  updated_at timestamptz not null default now(),
  constraint page_kits_kit_ok check (jsonb_typeof(kit) = 'object' and length(kit::text) <= 42000)
);
alter table public.page_kits enable row level security;
revoke all on table public.page_kits from public, anon, authenticated;

create or replace function public.page_kit_fail(at text, why text)
returns void language plpgsql immutable set search_path = '' as $$
begin
  raise exception 'page_kit|%|%', at, why using errcode = 'PKIT1';
end $$;
revoke all on function public.page_kit_fail(text, text) from public, anon, authenticated;

-- text as stored: control characters become a space, runs of spaces one space, trimmed; null when empty; too long is refused
create or replace function public.page_kit_txt(v jsonb, mx int, at text)
returns text language plpgsql immutable set search_path = '' as $$
declare s text;
begin
  if v is null or jsonb_typeof(v) = 'null' then return null; end if;
  if jsonb_typeof(v) <> 'string' then perform public.page_kit_fail(at, 'shape'); end if;
  s := btrim(regexp_replace(regexp_replace(v #>> '{}', '[\u0001-\u001F\u007F-\u009F\u00A0\u2028\u2029]+', ' ', 'g'), ' +', ' ', 'g'), ' ');
  if char_length(s) > mx then perform public.page_kit_fail(at, 'long'); end if;
  return nullif(s, '');
end $$;
revoke all on function public.page_kit_txt(jsonb, int, text) from public, anon, authenticated;

-- an https link, or null when none was given; anything else is refused (page-kit-core.js URL_RE, the same pattern)
create or replace function public.page_kit_url(v jsonb, at text)
returns text language plpgsql immutable set search_path = '' as $$
declare s text;
begin
  if v is null or jsonb_typeof(v) = 'null' then return null; end if;
  if jsonb_typeof(v) <> 'string' then perform public.page_kit_fail(at, 'url'); end if;
  s := v #>> '{}';
  if s = '' then return null; end if;
  if char_length(s) > 500
     or s !~* '^https://[a-z0-9]([a-z0-9.-]{0,251}[a-z0-9])?\.[a-z]{2,24}(:[0-9]{1,5})?([/?#][A-Za-z0-9._~:/?#@!$&()*+,;=%\[\]-]*)?$' then
    perform public.page_kit_fail(at, 'url');
  end if;
  return s;
end $$;
revoke all on function public.page_kit_url(jsonb, text) from public, anon, authenticated;

-- an e-mail address, or null when none was given (page-kit-core.js MAIL_RE, the same pattern)
create or replace function public.page_kit_mail(v jsonb, at text)
returns text language plpgsql immutable set search_path = '' as $$
declare s text;
begin
  if v is null or jsonb_typeof(v) = 'null' then return null; end if;
  if jsonb_typeof(v) <> 'string' then perform public.page_kit_fail(at, 'mail'); end if;
  s := btrim(v #>> '{}', ' ');
  if s = '' then return null; end if;
  if char_length(s) > 120 or s !~* '^[a-z0-9._%+-]{1,64}@[a-z0-9]([a-z0-9.-]{0,251}[a-z0-9])?\.[a-z]{2,24}$' then
    perform public.page_kit_fail(at, 'mail');
  end if;
  return s;
end $$;
revoke all on function public.page_kit_mail(jsonb, text) from public, anon, authenticated;

create or replace function public.page_kit_clean(k jsonb, p_uid uuid)
returns jsonb language plpgsql immutable set search_path = '' as $$
declare
  o jsonb := '{}'::jsonb; x jsonb; e jsonb; arr jsonb; i int; s text; u text; t text; feat boolean := false; mode text; g jsonb; key text; mm text[];
begin
  if k is null or jsonb_typeof(k) = 'null' then return '{}'::jsonb; end if;
  if jsonb_typeof(k) <> 'object' then perform public.page_kit_fail('', 'shape'); end if;

  s := public.page_kit_txt(k->'bio', 160, 'bio');
  if s is not null then o := o || jsonb_build_object('bio', s); end if;

  -- links: max 24; each needs a title (<= 60) and an https link
  x := k->'links';
  if x is not null and jsonb_typeof(x) <> 'null' then
    if jsonb_typeof(x) <> 'array' then perform public.page_kit_fail('links', 'shape'); end if;
    if jsonb_array_length(x) > 24 then perform public.page_kit_fail('links', 'many'); end if;
    arr := '[]'::jsonb;
    for i in 0 .. jsonb_array_length(x) - 1 loop
      e := x->i; key := 'links.' || i;
      if jsonb_typeof(e) <> 'object' then perform public.page_kit_fail(key, 'shape'); end if;
      u := public.page_kit_url(e->'u', key || '.u');
      if u is null then perform public.page_kit_fail(key || '.u', 'need'); end if;
      t := public.page_kit_txt(e->'t', 60, key || '.t');
      if t is null then perform public.page_kit_fail(key || '.t', 'need'); end if;
      g := jsonb_build_object('t', t, 'u', u);
      s := public.page_kit_txt(e->'s', 40, key || '.s');
      if s is not null then g := g || jsonb_build_object('s', s); end if;
      if e->'k' is not null and jsonb_typeof(e->'k') <> 'null' and e->>'k' <> '' then
        if jsonb_typeof(e->'k') <> 'string' or e->>'k' not in ('shop', 'news', 'podcast') then perform public.page_kit_fail(key || '.k', 'kind'); end if;
        g := g || jsonb_build_object('k', e->>'k');
      end if;
      if e->'ad' = 'true'::jsonb then g := g || jsonb_build_object('ad', true); end if;
      if e->'f' = 'true'::jsonb and not feat then g := g || jsonb_build_object('f', true); feat := true; end if;
      -- the picture: only one of this person's own meal photos (the media folder is their member id)
      if e->'m' is not null and jsonb_typeof(e->'m') <> 'null' and e->>'m' <> '' then
        mm := case when jsonb_typeof(e->'m') = 'string' then regexp_match(e->>'m',
          '^https://vnfwmifmsfecascwaody\.supabase\.co/storage/v1/object/public/media/([A-Za-z0-9_-]{6,64})/meal-[A-Za-z0-9_-]{4,80}\.(?:jpe?g|webp|png)$') else null end;
        if mm is null or p_uid is null or mm[1] <> p_uid::text then perform public.page_kit_fail(key || '.m', 'photo'); end if;
        g := g || jsonb_build_object('m', e->>'m');
      end if;
      arr := arr || jsonb_build_array(g);
    end loop;
    if jsonb_array_length(arr) > 0 then o := o || jsonb_build_object('links', arr); end if;
  end if;

  -- social: one https link per known network
  x := k->'social';
  if x is not null and jsonb_typeof(x) <> 'null' then
    if jsonb_typeof(x) <> 'object' then perform public.page_kit_fail('social', 'shape'); end if;
    g := '{}'::jsonb;
    foreach key in array array['instagram', 'tiktok', 'youtube', 'pinterest', 'facebook', 'x', 'threads', 'twitch', 'spotify', 'website'] loop
      u := public.page_kit_url(x->key, 'social.' || key);
      if u is not null then g := g || jsonb_build_object(key, u); end if;
    end loop;
    if g <> '{}'::jsonb then o := o || jsonb_build_object('social', g); end if;
  end if;

  -- contact: an e-mail; show = it is shown under the name; form = reserved for the relayed contact form
  x := k->'contact';
  if x is not null and jsonb_typeof(x) <> 'null' then
    if jsonb_typeof(x) <> 'object' then perform public.page_kit_fail('contact', 'shape'); end if;
    g := '{}'::jsonb;
    s := public.page_kit_mail(x->'email', 'contact.email');
    if s is not null then
      g := g || jsonb_build_object('email', s);
      if x->'show' = 'true'::jsonb then g := g || jsonb_build_object('show', true); end if;
    end if;
    if x->'form' = 'true'::jsonb then g := g || jsonb_build_object('form', true); end if;
    if g <> '{}'::jsonb then o := o || jsonb_build_object('contact', g); end if;
  end if;

  -- codes: max 8; each needs a brand (<= 40) and a code (<= 30)
  x := k->'codes';
  if x is not null and jsonb_typeof(x) <> 'null' then
    if jsonb_typeof(x) <> 'array' then perform public.page_kit_fail('codes', 'shape'); end if;
    if jsonb_array_length(x) > 8 then perform public.page_kit_fail('codes', 'many'); end if;
    arr := '[]'::jsonb;
    for i in 0 .. jsonb_array_length(x) - 1 loop
      e := x->i; key := 'codes.' || i;
      if jsonb_typeof(e) <> 'object' then perform public.page_kit_fail(key, 'shape'); end if;
      t := public.page_kit_txt(e->'brand', 40, key || '.brand');
      if t is null then perform public.page_kit_fail(key || '.brand', 'need'); end if;
      s := public.page_kit_txt(e->'code', 30, key || '.code');
      if s is null then perform public.page_kit_fail(key || '.code', 'need'); end if;
      g := jsonb_build_object('brand', t, 'code', s);
      s := public.page_kit_txt(e->'note', 60, key || '.note');
      if s is not null then g := g || jsonb_build_object('note', s); end if;
      u := public.page_kit_url(e->'u', key || '.u');
      if u is not null then g := g || jsonb_build_object('u', u); end if;
      arr := arr || jsonb_build_array(g);
    end loop;
    if jsonb_array_length(arr) > 0 then o := o || jsonb_build_object('codes', arr); end if;
  end if;

  -- legal: the Impressum. mode form = the page builds it from the fields; link = the person's own; none = nothing shown
  x := k->'legal';
  if x is not null and jsonb_typeof(x) <> 'null' then
    if jsonb_typeof(x) <> 'object' then perform public.page_kit_fail('legal', 'shape'); end if;
    if x->'mode' is null or jsonb_typeof(x->'mode') = 'null' then mode := 'none';
    elsif jsonb_typeof(x->'mode') = 'string' and x->>'mode' in ('form', 'link', 'none') then mode := x->>'mode';
    else perform public.page_kit_fail('legal.mode', 'kind'); end if;
    g := jsonb_build_object('mode', mode);
    s := public.page_kit_txt(x->'name', 80, 'legal.name');       if s is not null then g := g || jsonb_build_object('name', s); end if;
    s := public.page_kit_txt(x->'stage', 60, 'legal.stage');     if s is not null then g := g || jsonb_build_object('stage', s); end if;
    s := public.page_kit_txt(x->'co', 80, 'legal.co');           if s is not null then g := g || jsonb_build_object('co', s); end if;
    s := public.page_kit_txt(x->'street', 80, 'legal.street');   if s is not null then g := g || jsonb_build_object('street', s); end if;
    s := public.page_kit_txt(x->'zip', 12, 'legal.zip');         if s is not null then g := g || jsonb_build_object('zip', s); end if;
    s := public.page_kit_txt(x->'city', 60, 'legal.city');       if s is not null then g := g || jsonb_build_object('city', s); end if;
    s := public.page_kit_txt(x->'country', 60, 'legal.country'); if s is not null then g := g || jsonb_build_object('country', s); end if;
    s := public.page_kit_txt(x->'phone', 30, 'legal.phone');     if s is not null then g := g || jsonb_build_object('phone', s); end if;
    s := public.page_kit_txt(x->'vat', 20, 'legal.vat');         if s is not null then g := g || jsonb_build_object('vat', s); end if;
    s := public.page_kit_txt(x->'resp', 120, 'legal.resp');      if s is not null then g := g || jsonb_build_object('resp', s); end if;
    s := public.page_kit_mail(x->'email', 'legal.email');        if s is not null then g := g || jsonb_build_object('email', s); end if;
    if x->'email_show' = 'false'::jsonb then g := g || jsonb_build_object('email_show', false); end if;
    if x->'biz' = 'true'::jsonb then g := g || jsonb_build_object('biz', true); end if;
    if x->'small' = 'true'::jsonb then g := g || jsonb_build_object('small', true); end if;
    u := public.page_kit_url(x->'url', 'legal.url');                 if u is not null then g := g || jsonb_build_object('url', u); end if;
    u := public.page_kit_url(x->'privacy_url', 'legal.privacy_url'); if u is not null then g := g || jsonb_build_object('privacy_url', u); end if;
    if mode = 'link' and not g ? 'url' then perform public.page_kit_fail('legal.url', 'need'); end if;
    if mode = 'form' then
      foreach key in array array['name', 'street', 'zip', 'city'] loop
        if not g ? key then perform public.page_kit_fail('legal.' || key, 'need'); end if;
      end loop;
    end if;
    if mode <> 'none' or g <> jsonb_build_object('mode', 'none') then o := o || jsonb_build_object('legal', g); end if;
  end if;

  if o <> '{}'::jsonb then o := o || jsonb_build_object('v', 1); end if;
  if length(o::text) > 40000 then perform public.page_kit_fail('', 'big'); end if;
  return o;
end $$;
revoke all on function public.page_kit_clean(jsonb, uuid) from public, anon, authenticated;

create or replace function public.page_kit_set(p_kit jsonb)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := (select auth.uid()); k jsonb; parts text[];
begin
  if me is null then raise exception 'sign in' using errcode = '42501'; end if;
  if not exists (select 1 from public.profiles x where x.id = me) then return jsonb_build_object('ok', false, 'why', 'noprofile'); end if;
  if not public.page_person_ok(me) then return jsonb_build_object('ok', false, 'why', 'notallowed'); end if;
  begin
    k := public.page_kit_clean(p_kit, me);
  exception when sqlstate 'PKIT1' then
    parts := string_to_array(sqlerrm, '|');
    return jsonb_build_object('ok', false, 'why', coalesce(parts[3], 'shape'), 'at', coalesce(parts[2], ''));
  end;
  if k = '{}'::jsonb then
    delete from public.page_kits where user_id = me;
  else
    insert into public.page_kits (user_id, kit, updated_at) values (me, k, now())
    on conflict (user_id) do update set kit = excluded.kit, updated_at = now();
  end if;
  return jsonb_build_object('ok', true, 'kit', k);
end $$;
revoke all on function public.page_kit_set(jsonb) from public, anon;
grant execute on function public.page_kit_set(jsonb) to authenticated;

create or replace function public.page_kit_me()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me uuid := (select auth.uid()); p public.profiles; k jsonb;
begin
  if me is null then raise exception 'sign in' using errcode = '42501'; end if;
  select * into p from public.profiles x where x.id = me;
  select q.kit into k from public.page_kits q where q.user_id = me;
  return jsonb_build_object('kit', coalesce(k, '{}'::jsonb), 'on', coalesce(p.page_public, false) and p.handle is not null, 'ok', public.page_person_ok(me));
end $$;
revoke all on function public.page_kit_me() from public, anon;
grant execute on function public.page_kit_me() to authenticated;

-- another member's kit, inside the app: only while their page is public (the same condition as page_link)
create or replace function public.page_kit_of(target uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select case when (select auth.uid()) is null then null else
    (select q.kit from public.page_kits q join public.profiles p on p.id = q.user_id
     where q.user_id = target and p.page_public and p.handle is not null and public.page_person_ok(p.id)) end
$$;
revoke all on function public.page_kit_of(uuid) from public, anon;
grant execute on function public.page_kit_of(uuid) to authenticated;

-- public_page: the 20 Dec 2026 definition (supabase/tx/public_page_20261220.sql, the newest one in this repository) with ONE addition:
-- the key kit in the answer for a public page. Every other line is unchanged.
create or replace function public.public_page(p_handle text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me uuid := (select auth.uid()); h text := public.page_norm(p_handle); p public.profiles; meals jsonb; n bigint := 0; fol bigint := 0; bd text; pk jsonb;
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
  select q.kit into pk from public.page_kits q where q.user_id = p.id;
  return jsonb_strip_nulls(jsonb_build_object(
    'handle', p.handle, 'uid', case when me is null then null else p.id end,
    'name', left(coalesce(p.name, ''), 40),
    'avatar', case when coalesce(p.avatar, '') ~ '^https://' and length(p.avatar) <= 500 then p.avatar else null end,
    'look', case when length(coalesce(p.look, '')) between 1 and 200 then p.look else null end,
    'bday', bd, 'mbti', case when bd is not null and coalesce(p.mbti, '') ~ '^[IE][NS][TF][JP]$' then p.mbti else null end,
    'lv', greatest(1, coalesce(p.lv, 1)), 'followers', fol, 'meals_n', n, 'meals', meals, 'kit', pk));
end $$;
revoke all on function public.public_page(text) from public;
grant execute on function public.public_page(text) to anon, authenticated;

notify pgrst, 'reload schema';
