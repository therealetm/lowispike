-- 9 Dec 2026, letters on stone (stone-letters.js, mail/; DECISIONS.md "letters on stone").
-- Emmanuel: "instead of it being instant, the letter actually has to take time to arrive ... The higher the level, the stronger your
-- companion, the faster it arrives. Max speed is ... 1 hour ... 8 hours, 24 hours ... 3 business days ... a week ... you can use your
-- points, or you can buy points ... a handwritten letter on stone ... they can place that stone somewhere in their cave ... an interface
-- like Ask FM, but for the companion ... they can do it anonymous, or they can sign in".
--
-- What this adds (safe to run twice: if not exists / create or replace / drop policy if exists; nothing is dropped or deleted):
--   public.letter_boxes        one per member: the handle of their public letter page (lowispike.com/mail/#<handle>), the companion's
--                               name and two colours to draw her there, and whether strangers may write (open).
--   public.stone_letters       the letters. Nobody inserts or updates rows directly: every write goes through the functions below,
--                               which compute the travel time on the server from the SENDER's level (never from the client).
--   public.stone_letter_blocks who a member blocked (an account, or an anonymous writer's hashed address).
-- Reading: the receiver reads their arrived letters through RLS (select only, and only columns without the writer's hashed address);
-- the sender sees their own letters on the way through stone_letters_sent(). Anonymous letters come only through the edge function
-- stone-letter (service role), which hashes the IP address and rate-limits by it.
-- No XP is paid for anything here. Credits (public.ai_credits) are only ever taken, never given.

-- ---------- tables ----------
create table if not exists public.letter_boxes (
  uid uuid primary key references auth.users(id) on delete cascade,
  handle text not null unique,
  name text not null default '',
  ca text not null default '#b89cff',
  cb text not null default '#7fe9db',
  open boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint letter_boxes_handle check (handle ~ '^[a-z0-9][a-z0-9-]{2,30}[a-z0-9]$'),
  constraint letter_boxes_name check (char_length(name) <= 24),
  constraint letter_boxes_colours check (ca ~ '^#[0-9a-f]{6}$' and cb ~ '^#[0-9a-f]{6}$')
);
alter table public.letter_boxes enable row level security;
revoke all on public.letter_boxes from anon, authenticated;
grant select on public.letter_boxes to authenticated;
drop policy if exists "letter boxes read own" on public.letter_boxes;
create policy "letter boxes read own" on public.letter_boxes for select to authenticated using (uid = (select auth.uid()));

create table if not exists public.stone_letters (
  id uuid primary key default gen_random_uuid(),
  to_uid uuid not null references auth.users(id) on delete cascade,
  from_uid uuid references auth.users(id) on delete set null,
  from_name text not null default '',
  to_name text not null default '',
  body text not null,
  via text not null default 'app',
  tier smallint not null default 4,
  sent_at timestamptz not null default now(),
  arrive_at timestamptz not null,
  state text not null default 'new',
  x real, z real,
  read_at timestamptz,
  reported_at timestamptz,
  boost_sun smallint not null default 0,
  boost_credits smallint not null default 0,
  ip_hash text,
  constraint stone_letters_body check (char_length(btrim(body)) between 1 and 500),
  constraint stone_letters_names check (char_length(from_name) <= 30 and char_length(to_name) <= 40),
  constraint stone_letters_via check (via in ('app', 'web')),
  constraint stone_letters_tier check (tier between 0 and 4),
  constraint stone_letters_state check (state in ('new', 'kept', 'hidden')),
  constraint stone_letters_not_self check (from_uid is null or from_uid <> to_uid),
  constraint stone_letters_spot check ((x is null or x between -15 and 15) and (z is null or z between -15 and 15))
);
create index if not exists stone_letters_to on public.stone_letters (to_uid, arrive_at desc);
create index if not exists stone_letters_from on public.stone_letters (from_uid, sent_at desc);
create index if not exists stone_letters_ip on public.stone_letters (ip_hash, sent_at desc) where ip_hash is not null;
alter table public.stone_letters enable row level security;
revoke all on public.stone_letters from anon, authenticated;
-- every column but the anonymous writer's hashed address
grant select (id, to_uid, from_uid, from_name, to_name, body, via, tier, sent_at, arrive_at, state, x, z, read_at, reported_at)
  on public.stone_letters to authenticated;
drop policy if exists "stone letters arrived" on public.stone_letters;
create policy "stone letters arrived" on public.stone_letters for select to authenticated
  using (to_uid = (select auth.uid()) and arrive_at <= now());

create table if not exists public.stone_letter_blocks (
  id bigserial primary key,
  owner uuid not null references auth.users(id) on delete cascade,
  blocked_uid uuid references auth.users(id) on delete cascade,
  blocked_hash text,
  created_at timestamptz not null default now(),
  constraint stone_letter_blocks_one check ((blocked_uid is null) <> (blocked_hash is null))
);
create unique index if not exists stone_letter_blocks_uid on public.stone_letter_blocks (owner, blocked_uid) where blocked_uid is not null;
create unique index if not exists stone_letter_blocks_hash on public.stone_letter_blocks (owner, blocked_hash) where blocked_hash is not null;
alter table public.stone_letter_blocks enable row level security;
revoke all on public.stone_letter_blocks from anon, authenticated;

-- ---------- the rules (stone-letters-core.js has the same numbers; tests/stone-letters.test.cjs compares them) ----------
-- travel hours of the five speeds: 0 = the strongest companion (1 hour) .. 4 = the weakest, and every anonymous letter (7 days)
create or replace function public.stone_letter_hours(p_tier integer) returns integer
language sql immutable set search_path to '' as $$
  select (array[1, 8, 24, 72, 168])[greatest(0, least(4, coalesce(p_tier, 4))) + 1];
$$;
-- the level a member's all-time XP really reaches (world-home-core.js STAGES); the profile's own lv is trusted only up to this
create or replace function public.stone_letter_level_of_xp(p_xp integer) returns integer
language sql immutable set search_path to '' as $$
  select count(*)::int from unnest(array[0, 100, 300, 700, 1500, 3000, 5000, 7500, 10500, 14000, 17500, 21200, 25100, 29200, 33500,
    38000, 42700, 47600, 52700, 58000, 63500, 69200, 75100, 81200, 87500]) as t(xp) where t.xp <= greatest(0, coalesce(p_xp, 0));
$$;
create or replace function public.stone_letter_tier_of_level(p_lv integer) returns integer
language sql immutable set search_path to '' as $$
  select case when p_lv >= 25 then 0 when p_lv >= 15 then 1 when p_lv >= 8 then 2 when p_lv >= 3 then 3 else 4 end;
$$;
-- the sender's tier from the server's own copy of their profile (profiles_fairplay clamps lv and xp)
create or replace function public.stone_letter_tier_of(p_uid uuid) returns integer
language sql stable security definer set search_path to '' as $$
  select case when p_uid is null then 4 else public.stone_letter_tier_of_level(coalesce((
    select least(greatest(1, coalesce(p.lv, 1)), public.stone_letter_level_of_xp(p.xp)) from public.profiles p where p.id = p_uid), 1)) end;
$$;
-- '' = fine; else why not: 'empty' | 'long' | 'lines' | 'link' | 'number' | 'words'
create or replace function public.stone_letter_why(p_body text) returns text
language sql immutable set search_path to '' as $$
  select case
    when char_length(btrim(coalesce(p_body, ''))) = 0 then 'empty'
    when char_length(btrim(p_body)) > 500 then 'long'
    when array_length(regexp_split_to_array(btrim(p_body), E'\n'), 1) > 12 then 'lines'
    when p_body ~* '(https?:|www\.|[a-z0-9-]+\.(com|net|org|de|es|io|ly|me|gg|xyz|ru|info|biz|app|link|tk|co|tv|to|sh|cc|ws)(/|\M)|[a-z0-9._%+-]+@[a-z0-9-]+\.[a-z]{2,}|t\.me/|discord\.gg)' then 'link'
    when regexp_replace(p_body, '[\s().+/-]', '', 'g') ~ '[0-9]{8,}' then 'number'
    when lower(p_body) ~ '(^|[^[:alnum:]])(fu+c?k\w*|shit|shits|shitty|bullshit|bitch\w*|cunt\w*|dick|dicks|pussy|whore\w*|slut\w*|nigg\w*|fag|fags|faggot\w*|retard\w*|rape|raped|rapist\w*|kys|kill yourself|fotze\w*|hure|huren\w*|schlampe\w*|wichser\w*|arschloch\w*|missgeburt\w*|spast\w*|schwuchtel\w*|neger\w*|bring dich um|puta|putas|puto|putos|pendej\w*|cabr[oó]n\w*|co[nñ]o|maric[oó]n\w*|zorra\w*|gilipollas|m[aá]tate)($|[^[:alnum:]])' then 'words'
    else '' end;
$$;
create or replace function public.stone_letter_clean_name(p text) returns text
language sql immutable set search_path to '' as $$
  select left(btrim(regexp_replace(regexp_replace(coalesce(p, ''), '[[:cntrl:]<>"`\\{}]', '', 'g'), '\s+', ' ', 'g')), 30);
$$;

-- ---------- the one place a letter is written ----------
-- p_from: the signed-in writer, or null (anonymous, web only). Returns {ok, id, arrive_at, tier, hours} or {error}.
create or replace function public.stone_letter__put(p_to uuid, p_from uuid, p_body text, p_name text, p_to_name text, p_via text, p_hash text)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare why text; tier int; nm text; nid uuid; at timestamptz;
begin
  if p_to is null or not exists (select 1 from auth.users u where u.id = p_to) then return jsonb_build_object('error', 'who'); end if;
  if p_from is not null and p_from = p_to then return jsonb_build_object('error', 'self'); end if;
  why := public.stone_letter_why(p_body); if why <> '' then return jsonb_build_object('error', why); end if;
  nm := public.stone_letter_clean_name(p_name);
  if nm <> '' and public.stone_letter_why(nm) in ('link', 'number', 'words') then return jsonb_build_object('error', 'name'); end if;
  -- blocked, kicked
  if p_from is not null and exists (select 1 from public.community_kicks k where k.user_id = p_from) then return jsonb_build_object('error', 'blocked'); end if;
  if exists (select 1 from public.stone_letter_blocks b where b.owner = p_to and ((p_from is not null and b.blocked_uid = p_from) or (p_hash is not null and b.blocked_hash = p_hash))) then return jsonb_build_object('error', 'blocked'); end if;
  if p_from is not null and exists (select 1 from public.community_blocks b where b.user_id = p_to and b.blocked_user_id = p_from) then return jsonb_build_object('error', 'blocked'); end if;
  -- how many: 10 a day per writer's account, 2 a day to the same person, 3 an hour and 8 a day per anonymous address,
  -- 30 web letters a day into one box, and at most 60 letters waiting for the receiver to look at them
  if p_from is not null and (select count(*) from public.stone_letters s where s.from_uid = p_from and s.sent_at > now() - interval '1 day') >= 10 then return jsonb_build_object('error', 'limit'); end if;
  if p_from is not null and (select count(*) from public.stone_letters s where s.from_uid = p_from and s.to_uid = p_to and s.sent_at > now() - interval '1 day') >= 2 then return jsonb_build_object('error', 'limit'); end if;
  if p_hash is not null and (select count(*) from public.stone_letters s where s.ip_hash = p_hash and s.sent_at > now() - interval '1 hour') >= 3 then return jsonb_build_object('error', 'limit'); end if;
  if p_hash is not null and (select count(*) from public.stone_letters s where s.ip_hash = p_hash and s.sent_at > now() - interval '1 day') >= 8 then return jsonb_build_object('error', 'limit'); end if;
  if p_via = 'web' and (select count(*) from public.stone_letters s where s.to_uid = p_to and s.via = 'web' and s.sent_at > now() - interval '1 day') >= 30 then return jsonb_build_object('error', 'full'); end if;
  if (select count(*) from public.stone_letters s where s.to_uid = p_to and s.state = 'new') >= 60 then return jsonb_build_object('error', 'full'); end if;
  -- the travel time: the sender's companion, on the server
  tier := public.stone_letter_tier_of(p_from);
  at := now() + make_interval(hours => public.stone_letter_hours(tier));
  insert into public.stone_letters (to_uid, from_uid, from_name, to_name, body, via, tier, arrive_at, ip_hash)
  values (p_to, p_from, nm, left(btrim(coalesce(p_to_name, '')), 40), btrim(p_body), case when p_via = 'web' then 'web' else 'app' end, tier, at, p_hash)
  returning stone_letters.id into nid;
  return jsonb_build_object('ok', true, 'id', nid, 'arrive_at', at, 'tier', tier, 'hours', public.stone_letter_hours(tier));
end $$;
revoke all on function public.stone_letter__put(uuid, uuid, text, text, text, text, text) from public, anon, authenticated;

-- a member writes from the app (a Community card)
create or replace function public.stone_letter_send(p_to uuid, p_body text, p_name text, p_to_name text)
returns jsonb language sql security definer set search_path to '' as $$
  select case when (select auth.uid()) is null then jsonb_build_object('error', 'signin')
    else public.stone_letter__put(p_to, (select auth.uid()), p_body, p_name, p_to_name, 'app', null) end;
$$;
-- the public page (edge function stone-letter, service role only): a handle, maybe a signed-in writer, the hashed address
create or replace function public.stone_letter_web(p_handle text, p_body text, p_name text, p_hash text, p_from uuid)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare b public.letter_boxes;
begin
  select * into b from public.letter_boxes where handle = lower(btrim(coalesce(p_handle, '')));
  if not found then return jsonb_build_object('error', 'who'); end if;
  if not b.open then return jsonb_build_object('error', 'closed'); end if;
  if p_hash is null or p_hash !~ '^[0-9a-f]{64}$' then return jsonb_build_object('error', 'bad'); end if;
  return public.stone_letter__put(b.uid, p_from, p_body, p_name, b.name, 'web', p_hash);
end $$;
revoke all on function public.stone_letter_web(text, text, text, text, uuid) from public, anon, authenticated;
-- what the public page shows about a box (service role only): the companion's name and colours, how strong she is
create or replace function public.stone_letter_box_public(p_handle text)
returns jsonb language sql stable security definer set search_path to '' as $$
  select coalesce((select jsonb_build_object('ok', true, 'name', b.name, 'ca', b.ca, 'cb', b.cb, 'open', b.open,
    'lv', least(greatest(1, coalesce(p.lv, 1)), public.stone_letter_level_of_xp(p.xp)))
    from public.letter_boxes b left join public.profiles p on p.id = b.uid where b.handle = lower(btrim(coalesce(p_handle, '')))),
    jsonb_build_object('error', 'who'));
$$;
revoke all on function public.stone_letter_box_public(text) from public, anon, authenticated;

-- my box: made on first use with a handle from the companion's name and 4 random letters; name and colours follow the app
create or replace function public.stone_letter_box(p_name text, p_ca text, p_cb text)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare me uuid := (select auth.uid()); nm text; base text; h text; i int := 0; b public.letter_boxes;
begin
  if me is null then return jsonb_build_object('error', 'signin'); end if;
  nm := left(public.stone_letter_clean_name(p_name), 24);
  if public.stone_letter_why(nm) in ('link', 'number', 'words') then nm := ''; end if;
  select * into b from public.letter_boxes where uid = me;
  if not found then
    base := left(btrim(regexp_replace(lower(translate(nm, 'äöüßáéíóúñàèìòùçïëâêîôû', 'aousaeiounaeioucieaeiou')), '[^a-z0-9]+', '-', 'g'), '-'), 16);
    if char_length(base) < 2 then base := 'friend'; end if;
    loop
      h := base || '-' || substr(md5(gen_random_uuid()::text), 1, 4);
      begin
        insert into public.letter_boxes (uid, handle, name) values (me, h, nm);
        exit;
      exception when unique_violation then
        if exists (select 1 from public.letter_boxes where uid = me) then exit; end if;
        i := i + 1; if i > 8 then return jsonb_build_object('error', 'busy'); end if;
      end;
    end loop;
  end if;
  update public.letter_boxes set name = case when nm <> '' then nm else name end,
    ca = case when lower(coalesce(p_ca, '')) ~ '^#[0-9a-f]{6}$' then lower(p_ca) else ca end,
    cb = case when lower(coalesce(p_cb, '')) ~ '^#[0-9a-f]{6}$' then lower(p_cb) else cb end, updated_at = now()
   where uid = me returning * into b;
  return jsonb_build_object('ok', true, 'handle', b.handle, 'open', b.open, 'name', b.name);
end $$;
create or replace function public.stone_letter_box_open(p_open boolean)
returns boolean language sql security definer set search_path to '' as $$
  update public.letter_boxes set open = coalesce(p_open, true), updated_at = now() where uid = (select auth.uid()) returning open;
$$;

-- the sender's letters of the last 30 days (no words of anyone else, nothing about what the receiver did with them)
create or replace function public.stone_letters_sent()
returns table (id uuid, to_name text, body text, tier smallint, sent_at timestamptz, arrive_at timestamptz)
language sql stable security definer set search_path to '' as $$
  select s.id, s.to_name, s.body, s.tier, s.sent_at, s.arrive_at from public.stone_letters s
   where s.from_uid = (select auth.uid()) and s.sent_at > now() - interval '30 days' order by s.sent_at desc limit 50;
$$;

-- faster: 'sun' = one speed faster for 5 of this week's sunbeams (the week's sunbeams the server knows: profiles.xp_week, clamped
-- by profiles_fairplay, minus what letters already took this week); 'credit' = straight to 1 hour for 3 credits (the owner: free)
create or replace function public.stone_letter_boost(p_id uuid, p_with text)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare me uuid := (select auth.uid()); s public.stone_letters; nt int; have int; at timestamptz; owner boolean := false;
begin
  if me is null then return jsonb_build_object('error', 'signin'); end if;
  select * into s from public.stone_letters where id = p_id and from_uid = me for update;
  if not found then return jsonb_build_object('error', 'who'); end if;
  if s.arrive_at <= now() + interval '1 minute' or s.tier <= 0 then return jsonb_build_object('error', 'fastest'); end if;
  if p_with = 'sun' then
    have := coalesce((select p.xp_week from public.profiles p where p.id = me), 0)
          - coalesce((select sum(x.boost_sun) from public.stone_letters x where x.from_uid = me and x.sent_at > now() - interval '7 days'), 0);
    if have < 5 then return jsonb_build_object('error', 'sun', 'have', greatest(0, have)); end if;
    nt := s.tier - 1;
    update public.stone_letters set boost_sun = boost_sun + 5 where id = s.id;
  elsif p_with = 'credit' then
    begin owner := coalesce(public.is_app_owner(), false); exception when others then owner := false; end;
    if not owner then
      update public.ai_credits set credits = credits - 3, updated_at = now() where uid = me and credits >= 3;
      if not found then return jsonb_build_object('error', 'credits'); end if;
    end if;
    nt := 0;
    update public.stone_letters set boost_credits = boost_credits + 3 where id = s.id;
  else
    return jsonb_build_object('error', 'bad');
  end if;
  at := least(s.arrive_at, greatest(now() + interval '1 minute', s.sent_at + make_interval(hours => public.stone_letter_hours(nt))));
  update public.stone_letters set tier = nt, arrive_at = at where id = s.id;
  return jsonb_build_object('ok', true, 'tier', nt, 'arrive_at', at);
end $$;

-- the receiver: keep it (put it somewhere in the cave), hide it, block the writer, report it
create or replace function public.stone_letter_keep(p_id uuid, p_x real, p_z real)
returns boolean language sql security definer set search_path to '' as $$
  update public.stone_letters set state = 'kept', read_at = coalesce(read_at, now()),
    x = case when p_x is null then null else greatest(-15, least(15, p_x)) end, z = case when p_z is null then null else greatest(-15, least(15, p_z)) end
   where id = p_id and to_uid = (select auth.uid()) and arrive_at <= now() returning true;
$$;
create or replace function public.stone_letter_hide(p_id uuid)
returns boolean language sql security definer set search_path to '' as $$
  update public.stone_letters set state = 'hidden', read_at = coalesce(read_at, now()) where id = p_id and to_uid = (select auth.uid()) and arrive_at <= now() returning true;
$$;
create or replace function public.stone_letter_block(p_id uuid, p_report boolean)
returns boolean language plpgsql security definer set search_path to '' as $$
declare me uuid := (select auth.uid()); s public.stone_letters;
begin
  select * into s from public.stone_letters where id = p_id and to_uid = me and arrive_at <= now();
  if not found then return false; end if;
  if s.from_uid is not null then
    insert into public.stone_letter_blocks (owner, blocked_uid) values (me, s.from_uid) on conflict do nothing;
    update public.stone_letters set state = 'hidden' where to_uid = me and from_uid = s.from_uid;
  elsif s.ip_hash is not null then
    insert into public.stone_letter_blocks (owner, blocked_hash) values (me, s.ip_hash) on conflict do nothing;
    update public.stone_letters set state = 'hidden' where to_uid = me and ip_hash = s.ip_hash;
  end if;
  update public.stone_letters set state = 'hidden', read_at = coalesce(read_at, now()),
    reported_at = case when coalesce(p_report, false) then coalesce(reported_at, now()) else reported_at end where id = s.id;
  return true;
end $$;

revoke all on function public.stone_letter_send(uuid, text, text, text) from public, anon;
revoke all on function public.stone_letter_box(text, text, text) from public, anon;
revoke all on function public.stone_letter_box_open(boolean) from public, anon;
revoke all on function public.stone_letters_sent() from public, anon;
revoke all on function public.stone_letter_boost(uuid, text) from public, anon;
revoke all on function public.stone_letter_keep(uuid, real, real) from public, anon;
revoke all on function public.stone_letter_hide(uuid) from public, anon;
revoke all on function public.stone_letter_block(uuid, boolean) from public, anon;
revoke all on function public.stone_letter_tier_of(uuid) from public, anon, authenticated;
grant execute on function public.stone_letter_send(uuid, text, text, text) to authenticated;
grant execute on function public.stone_letter_box(text, text, text) to authenticated;
grant execute on function public.stone_letter_box_open(boolean) to authenticated;
grant execute on function public.stone_letters_sent() to authenticated;
grant execute on function public.stone_letter_boost(uuid, text) to authenticated;
grant execute on function public.stone_letter_keep(uuid, real, real) to authenticated;
grant execute on function public.stone_letter_hide(uuid) to authenticated;
grant execute on function public.stone_letter_block(uuid, boolean) to authenticated;
grant execute on function public.stone_letter__put(uuid, uuid, text, text, text, text, text) to service_role;
grant execute on function public.stone_letter_web(text, text, text, text, uuid) to service_role;
grant execute on function public.stone_letter_box_public(text) to service_role;
notify pgrst, 'reload schema';
