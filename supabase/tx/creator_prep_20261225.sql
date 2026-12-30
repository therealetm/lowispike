-- 25 Dec 2026, Creator pages: the owner prepares a finished page in a real account and hands the account over
-- (DECISIONS.md "the owner prepares a creator's page and hands it over"). Safe to run twice; changes no data.
--
-- public.creator_preps is the ONLY list of accounts the edge function "creator-prep" may ever change: an account that is not in
-- it cannot be given a password, a new e-mail or be removed by that function. One row per prepared account:
--   user_id     the account (the row goes when the account goes)
--   created_by  the owner who made it
--   label       his working name for it, at most 60 characters
--   username    what he signs in with before hand-over; the account's e-mail is then <username>@prep.lowispike.com, an address of
--               ours that has no mailbox. 3 to 30: small letters and numbers, with single . _ - in between.
--   claim_hash  SHA-256 (hex) of the hand-over link's token while a link is open. The token itself is stored nowhere.
--   claim_lock  set for the seconds a claim is being carried out, so two people can never both win (older than 2 minutes = free)
--   handed_at   when she made the account hers. From then on the function refuses everything for this row.
-- Her e-mail is never stored here, a password never anywhere in readable form.
--
-- Row level security is ON and there is NO policy, and every right is taken from public, anon and authenticated: only the
-- service role (the function) reads and writes this table. A member, a guest and the owner's own app session see nothing of it.
create table if not exists public.creator_preps (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_by uuid not null,
  label text not null default '' check (char_length(label) <= 60),
  username text not null check (username ~ '^[a-z0-9]+([._-][a-z0-9]+)*$' and char_length(username) between 3 and 30),
  created_at timestamptz not null default now(),
  claim_hash text check (claim_hash is null or claim_hash ~ '^[0-9a-f]{64}$'),
  claim_lock timestamptz,
  handed_at timestamptz
);
alter table public.creator_preps enable row level security;
revoke all on public.creator_preps from public, anon, authenticated;
grant select, insert, update, delete on public.creator_preps to service_role;
create unique index if not exists creator_preps_username on public.creator_preps (username);
create unique index if not exists creator_preps_claim on public.creator_preps (claim_hash) where claim_hash is not null;

-- End every sign-in of a prepared account (after hand-over the owner's still-open session must stop renewing; after a new
-- password the old one must not keep a phone signed in). It does nothing for an id that is not in creator_preps, so it cannot be
-- used to sign any other member out. Service role only. Answers how many sign-ins it ended.
create or replace function public.creator_prep_end_sessions(p_user uuid)
returns int language plpgsql security definer set search_path = '' as $$
declare n int := 0;
begin
  if p_user is null or not exists (select 1 from public.creator_preps c where c.user_id = p_user) then return 0; end if;
  delete from auth.sessions s where s.user_id = p_user;
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.creator_prep_end_sessions(uuid) from public, anon, authenticated;
grant execute on function public.creator_prep_end_sessions(uuid) to service_role;

-- A prepared page's first content, written by the function (service role) for a LISTED account that is not handed over, and for
-- nobody else. Two things:
--   1. the account's profiles row. The app makes that row at a person's first sign-in (index.html pushProfile, an upsert of
--      id and name and what the phone knows); a page cannot be saved before it exists (page_kit_set answers "noprofile"). So it
--      is made here once, with the owner's name for the page. A row that exists is left alone. The account carries no
--      lowi_test mark and no bot address, so the row's own trigger leaves test and bot false and page_person_ok is true.
--   2. when p_kit is given: the kit, by EXACTLY the rules of page_kit_set: page_person_ok, then page_kit_clean(kit, that
--      account), then the same upsert. Nothing is stored that the check refused; the answer carries what was stored.
create or replace function public.creator_prep_page(p_user uuid, p_name text, p_kit jsonb)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare k jsonb; parts text[];
begin
  if p_user is null or not exists (select 1 from public.creator_preps c where c.user_id = p_user and c.handed_at is null) then
    return jsonb_build_object('ok', false, 'why', 'no');
  end if;
  insert into public.profiles (id, name) values (p_user, left(btrim(coalesce(p_name, '')), 60)) on conflict (id) do nothing;
  if p_kit is null then return jsonb_build_object('ok', true); end if;
  if not public.page_person_ok(p_user) then return jsonb_build_object('ok', false, 'why', 'notallowed'); end if;
  begin
    k := public.page_kit_clean(p_kit, p_user);
  exception when sqlstate 'PKIT1' then
    parts := string_to_array(sqlerrm, '|');
    return jsonb_build_object('ok', false, 'why', coalesce(parts[3], 'shape'), 'at', coalesce(parts[2], ''));
  end;
  if k = '{}'::jsonb then
    delete from public.page_kits where user_id = p_user;
  else
    insert into public.page_kits (user_id, kit, updated_at) values (p_user, k, now())
    on conflict (user_id) do update set kit = excluded.kit, updated_at = now();
  end if;
  return jsonb_build_object('ok', true, 'kit', k);
end $$;
revoke all on function public.creator_prep_page(uuid, text, jsonb) from public, anon, authenticated;
grant execute on function public.creator_prep_page(uuid, text, jsonb) to service_role;

-- The hand-over page is a new top-level folder of the site (claim/). Every top-level folder is a word nobody can take as their link
-- name (public_page_20261220.sql page_reserved, the same list, now with 'claim'; profile-page.js RESERVED holds it for the app).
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
