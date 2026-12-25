-- 25 Dec 2026, the networks' boxes can change places (DECISIONS.md "channels change places").
-- The owner, after the editor became the box ("you edit the page on the page"): "Always fix the things you might trip over.
-- Always." In "Move" every link could change places, but Instagram, TikTok and YouTube answered "keeps its place": their order
-- was fixed by the app. A creator whose main channel is TikTok wants TikTok first.
--
-- Run AFTER supabase/tx/page_kit_20261224.sql, page_kit_pics_20261225.sql and page_kit_box_20261225.sql (it replaces their
-- page_kit_clean and uses page_kit_fail / page_kit_txt / page_kit_url of the first). Safe to run twice: create or replace only.
-- No table, no row, no grant changes; nothing existing changes meaning: every kit without the new key is accepted or refused
-- exactly as before.
--
-- What this adds: public.page_kit_clean(kit, uid) keeps ONE more OPTIONAL key at the top of the kit. The function is the
-- definition of page_kit_box_20261225.sql, line for line, plus one block marked "25 Dec 2026 (order)"
-- (tests/page-order-20261225.test.cjs compares the two texts).
--   no  the order of the networks' boxes: a list of network names (instagram, tiktok, youtube, pinterest, facebook, x, threads,
--       twitch, spotify; never website), each at most once. Not a list: page_kit|no|shape. An unknown name, a name twice,
--       anything that is not text and everything after the 20th entry is dropped without an error. An empty result stores
--       nothing. The page shows the networks named here first, in this order, then the others in the app's usual order; a
--       name whose network the person does not have changes nothing.
-- page_kit_set / page_kit_me / page_kit_of / public_page are untouched: they call page_kit_clean or return what it stored.
-- The app's own rule (page-kit-core.js clean()) knows no from the same release on; an older app drops it before it saves.
-- No XP is paid for anything here. No health data is read or stored here.

create or replace function public.page_kit_clean(k jsonb, p_uid uuid)
returns jsonb language plpgsql immutable set search_path = '' as $$
declare
  o jsonb := '{}'::jsonb; x jsonb; e jsonb; arr jsonb; i int; s text; u text; t text; feat boolean := false; mode text; g jsonb; key text; mm text[];
  cx jsonb; ce jsonb; carr jsonb; cg jsonb; j int; ckey text; inside int := 0;   -- 25 Dec 2026 (box): the things inside a link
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
      -- 25 Dec 2026: a small label shown on the big tile ("My brand"), text, at most 16 characters
      s := public.page_kit_txt(e->'g', 16, key || '.g');
      if s is not null then g := g || jsonb_build_object('g', s); end if;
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
      -- 25 Dec 2026: the link's own picture in OUR storage (copied there by the page-import function, or uploaded by the person):
      -- only this person's own folder, only a link-... picture file. A link carries m or p; when both are sent, p is kept.
      if e->'p' is not null and jsonb_typeof(e->'p') <> 'null' and e->>'p' <> '' then
        mm := case when jsonb_typeof(e->'p') = 'string' then regexp_match(e->>'p',
          '^https://vnfwmifmsfecascwaody\.supabase\.co/storage/v1/object/public/media/([A-Za-z0-9_-]{6,64})/link-[A-Za-z0-9_-]{4,80}\.(?:jpe?g|webp|png)$') else null end;
        if mm is null or p_uid is null or mm[1] <> p_uid::text then perform public.page_kit_fail(key || '.p', 'photo'); end if;
        g := (g - 'm') || jsonb_build_object('p', e->>'p');
      end if;
      -- 25 Dec 2026 (box): what is inside this link: 1 to 6 things (name, https link, line, picture, Ad), 24 on the whole page; no box inside a box
      cx := e->'c';
      if cx is not null and jsonb_typeof(cx) <> 'null' then
        if jsonb_typeof(cx) <> 'array' then perform public.page_kit_fail(key || '.c', 'shape'); end if;
        if jsonb_array_length(cx) > 6 then perform public.page_kit_fail(key || '.c', 'many'); end if;
        inside := inside + jsonb_array_length(cx);
        if inside > 24 then perform public.page_kit_fail(key || '.c', 'many'); end if;
        carr := '[]'::jsonb;
        for j in 0 .. jsonb_array_length(cx) - 1 loop
          ce := cx->j; ckey := key || '.c.' || j;
          if jsonb_typeof(ce) <> 'object' then perform public.page_kit_fail(ckey, 'shape'); end if;
          if ce->'c' is not null and jsonb_typeof(ce->'c') <> 'null' then perform public.page_kit_fail(ckey || '.c', 'shape'); end if;
          u := public.page_kit_url(ce->'u', ckey || '.u');
          if u is null then perform public.page_kit_fail(ckey || '.u', 'need'); end if;
          t := public.page_kit_txt(ce->'t', 60, ckey || '.t');
          if t is null then perform public.page_kit_fail(ckey || '.t', 'need'); end if;
          cg := jsonb_build_object('t', t, 'u', u);
          s := public.page_kit_txt(ce->'s', 40, ckey || '.s');
          if s is not null then cg := cg || jsonb_build_object('s', s); end if;
          if ce->'ad' = 'true'::jsonb then cg := cg || jsonb_build_object('ad', true); end if;
          if ce->'m' is not null and jsonb_typeof(ce->'m') <> 'null' and ce->>'m' <> '' then
            mm := case when jsonb_typeof(ce->'m') = 'string' then regexp_match(ce->>'m',
              '^https://vnfwmifmsfecascwaody\.supabase\.co/storage/v1/object/public/media/([A-Za-z0-9_-]{6,64})/meal-[A-Za-z0-9_-]{4,80}\.(?:jpe?g|webp|png)$') else null end;
            if mm is null or p_uid is null or mm[1] <> p_uid::text then perform public.page_kit_fail(ckey || '.m', 'photo'); end if;
            cg := cg || jsonb_build_object('m', ce->>'m');
          end if;
          if ce->'p' is not null and jsonb_typeof(ce->'p') <> 'null' and ce->>'p' <> '' then
            mm := case when jsonb_typeof(ce->'p') = 'string' then regexp_match(ce->>'p',
              '^https://vnfwmifmsfecascwaody\.supabase\.co/storage/v1/object/public/media/([A-Za-z0-9_-]{6,64})/link-[A-Za-z0-9_-]{4,80}\.(?:jpe?g|webp|png)$') else null end;
            if mm is null or p_uid is null or mm[1] <> p_uid::text then perform public.page_kit_fail(ckey || '.p', 'photo'); end if;
            cg := (cg - 'm') || jsonb_build_object('p', ce->>'p');
          end if;
          carr := carr || jsonb_build_array(cg);
        end loop;
        if jsonb_array_length(carr) > 0 then g := g || jsonb_build_object('c', carr); end if;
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

  -- 25 Dec 2026 (order): no = the order of the networks' boxes, as the person arranged them in the editor ("Move").
  -- Known network names only (never 'website'), each once, read from the first 20 entries; anything else in the list is
  -- dropped, not refused: an order is never a reason to lose a save.
  x := k->'no';
  if x is not null and jsonb_typeof(x) <> 'null' then
    if jsonb_typeof(x) <> 'array' then perform public.page_kit_fail('no', 'shape'); end if;
    arr := '[]'::jsonb;
    for i in 0 .. least(jsonb_array_length(x), 20) - 1 loop
      e := x->i;
      if jsonb_typeof(e) = 'string' and (e #>> '{}') in ('instagram', 'tiktok', 'youtube', 'pinterest', 'facebook', 'x', 'threads', 'twitch', 'spotify')
         and not arr @> jsonb_build_array(e #>> '{}') then
        arr := arr || jsonb_build_array(e #>> '{}');
      end if;
    end loop;
    if jsonb_array_length(arr) > 0 then o := o || jsonb_build_object('no', arr); end if;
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

notify pgrst, 'reload schema';
