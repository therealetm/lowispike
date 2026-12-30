-- 30 Dec 2026 (night), a page filled for somebody who ALREADY has an account (DECISIONS.md "the owner fills a member's link page").
-- The owner: "Let's do the same for [her], but she already has a login, so we don't have to create an email password ... I want to do
-- this manually for everyone that I know has a Linktree ... I do have their consent." Safe to run twice; changes no page by itself.
--
-- What it adds: the owner can put links on a member's page (public.page_kits). What it can NOT do, by construction: read or change a
-- sign-in, an e-mail, a password, a name, a picture, a meal, a message; switch a page public or give it a link name (that stays the
-- person's own tap, page_public_set); take anything away that the person put there (the new page is only accepted when every link,
-- network, contact address, sentence and legal text that was there is still there, unchanged).
--
-- public.page_fills: one row per person whose page was filled.
--   before / after   the page before the first filling and after the last one, so it can be put back exactly (only while the page is
--                    still what we stored: as soon as the person changes something it is theirs and nobody can "undo" over it)
--   n                how many things came onto the page
--   seen_at          the person read the note on "My page" that says who put them there
-- Row level security is ON with no policy; every right is taken from public, anon and authenticated. The owner's functions run only
-- for the service role (the edge function creator-prep, which has asked is_app_owner() with the caller's own token before). A member
-- reaches only page_fill_me() and page_fill_answer(), and only for the page of the session itself.
create table if not exists public.page_fills (
  user_id uuid primary key references auth.users (id) on delete cascade,
  by_user uuid not null,
  at timestamptz not null default now(),
  before jsonb not null default '{}'::jsonb,
  after jsonb not null default '{}'::jsonb,
  n int not null default 0,
  seen_at timestamptz
);
alter table public.page_fills enable row level security;
revoke all on public.page_fills from public, anon, authenticated;
grant select, insert, update, delete on public.page_fills to service_role;

-- how many things stand on a page: links and network symbols
create or replace function public.page_fill_count(k jsonb)
returns int language sql immutable set search_path = '' as $$
  select (case when jsonb_typeof(k->'links') = 'array' then jsonb_array_length(k->'links') else 0 end)
       + (case when jsonb_typeof(k->'social') = 'object' then (select count(*)::int from jsonb_object_keys(k->'social')) else 0 end)
$$;
revoke all on function public.page_fill_count(jsonb) from public, anon, authenticated;
grant execute on function public.page_fill_count(jsonb) to service_role;

-- everything that was on the page is still there: each old link unchanged, each network, and every other part as it was
create or replace function public.page_fill_keeps(old jsonb, new jsonb)
returns boolean language sql immutable set search_path = '' as $$
  select not exists (select 1 from jsonb_array_elements(case when jsonb_typeof(old->'links') = 'array' then old->'links' else '[]'::jsonb end) o(x)
                     where not (coalesce(new->'links', '[]'::jsonb) @> jsonb_build_array(o.x)))
     and coalesce(new->'social', '{}'::jsonb) @> coalesce(old->'social', '{}'::jsonb)
     and not exists (select 1 from jsonb_each(old) e where e.key not in ('links', 'social', 'contact', 'legal') and (new->e.key) is distinct from e.value)
     and coalesce(new->'contact', '{}'::jsonb) @> coalesce(old->'contact', '{}'::jsonb)
     and (coalesce(old->'legal'->>'mode', 'none') = 'none' or coalesce(new->'legal', '{}'::jsonb) @> (old->'legal'))
$$;
revoke all on function public.page_fill_keeps(jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.page_fill_keeps(jsonb, jsonb) to service_role;

-- the owner's search: members with a real sign-in whose name or link name holds what was typed; at most 12, the closest first
create or replace function public.page_fill_find(p_q text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare q text := lower(btrim(coalesce(p_q, ''))); e text;
begin
  q := left(regexp_replace(q, '^@', ''), 40);
  if char_length(q) < 2 then return '[]'::jsonb; end if;
  e := replace(replace(replace(q, '\', '\\'), '%', '\%'), '_', '\_');
  return (select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'name', s.name, 'handle', s.handle, 'public', s.pub, 'n', s.n, 'at', s.at) order by s.r, s.name, s.id), '[]'::jsonb) from (
    select p.id, left(btrim(p.name), 60) as name, coalesce(p.handle, '') as handle, (coalesce(p.page_public, false) and p.handle is not null) as pub,
           public.page_fill_count(coalesce(k.kit, '{}'::jsonb)) as n, f.at,
           case when lower(btrim(p.name)) = q or p.handle = q then 0 when lower(btrim(p.name)) like e || '%' or p.handle like e || '%' then 1 else 2 end as r
    from public.profiles p join auth.users u on u.id = p.id and not coalesce(u.is_anonymous, false)
    left join public.page_kits k on k.user_id = p.id left join public.page_fills f on f.user_id = p.id
    where (lower(p.name) like '%' || e || '%' or p.handle like '%' || e || '%') and public.page_person_ok(p.id)
    order by r, p.name, p.id limit 12) s);
end $$;
revoke all on function public.page_fill_find(text) from public, anon, authenticated;
grant execute on function public.page_fill_find(text) to service_role;

-- one person's page as it is now, for adding to it
create or replace function public.page_fill_get(p_user uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare p public.profiles; k jsonb; f public.page_fills;
begin
  select x.* into p from public.profiles x join auth.users u on u.id = x.id and not coalesce(u.is_anonymous, false) where x.id = p_user;
  if p.id is null or not public.page_person_ok(p.id) then return jsonb_build_object('ok', false, 'why', 'gone'); end if;
  select q.kit into k from public.page_kits q where q.user_id = p.id; select * into f from public.page_fills x where x.user_id = p.id;
  k := coalesce(k, '{}'::jsonb);
  return jsonb_build_object('ok', true, 'kit', k, 'name', left(btrim(p.name), 60), 'handle', coalesce(p.handle, ''), 'public', coalesce(p.page_public, false) and p.handle is not null,
    'n', public.page_fill_count(k), 'undo', f.user_id is not null and f.after = k and f.before <> k);
end $$;
revoke all on function public.page_fill_get(uuid) from public, anon, authenticated;
grant execute on function public.page_fill_get(uuid) to service_role;

-- put it on the page: p_was is the page the caller read. Changed since then: "again", nothing is stored.
create or replace function public.page_fill_set(p_by uuid, p_user uuid, p_was jsonb, p_kit jsonb)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare k jsonb; cur jsonb; f public.page_fills; parts text[]; had boolean;
begin
  if p_by is null or not exists (select 1 from public.app_admins a where a.user_id = p_by) then return jsonb_build_object('ok', false, 'why', 'no'); end if;
  if not exists (select 1 from auth.users u where u.id = p_user and not coalesce(u.is_anonymous, false)) or not public.page_person_ok(p_user) then return jsonb_build_object('ok', false, 'why', 'gone'); end if;
  perform pg_advisory_xact_lock(hashtext('page_fill'), hashtext(p_user::text));
  select q.kit into cur from public.page_kits q where q.user_id = p_user for update; had := found; cur := coalesce(cur, '{}'::jsonb);
  if cur <> coalesce(p_was, '{}'::jsonb) then return jsonb_build_object('ok', false, 'why', 'again'); end if;
  begin
    k := public.page_kit_clean(p_kit, p_user);
  exception when sqlstate 'PKIT1' then
    parts := string_to_array(sqlerrm, '|');
    return jsonb_build_object('ok', false, 'why', 'kit', 'at', coalesce(parts[2], ''), 'what', coalesce(parts[3], 'shape'));
  end;
  if not public.page_fill_keeps(cur, k) then return jsonb_build_object('ok', false, 'why', 'keep'); end if;
  if public.page_fill_count(k) + (case when k ? 'contact' then 1 else 0 end) <= public.page_fill_count(cur) + (case when cur ? 'contact' then 1 else 0 end) then return jsonb_build_object('ok', false, 'why', 'none'); end if;
  if had then update public.page_kits set kit = k, updated_at = now() where user_id = p_user;
  else
    insert into public.page_kits (user_id, kit, updated_at) values (p_user, k, now()) on conflict (user_id) do nothing;
    if not found then return jsonb_build_object('ok', false, 'why', 'again'); end if;
  end if;
  select * into f from public.page_fills x where x.user_id = p_user;
  /* filled twice in a row with nothing changed in between: "take it back" still means the page before the first time */
  insert into public.page_fills (user_id, by_user, at, before, after, n, seen_at)
    values (p_user, p_by, now(), case when f.user_id is not null and f.after = cur then f.before else cur end, k,
            public.page_fill_count(k) - public.page_fill_count(case when f.user_id is not null and f.after = cur then f.before else cur end), null)
    on conflict (user_id) do update set by_user = excluded.by_user, at = excluded.at, before = excluded.before, after = excluded.after, n = excluded.n, seen_at = null;
  return jsonb_build_object('ok', true, 'kit', k, 'n', public.page_fill_count(k), 'was', public.page_fill_count(cur));
end $$;
revoke all on function public.page_fill_set(uuid, uuid, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.page_fill_set(uuid, uuid, jsonb, jsonb) to service_role;

-- take it back: the page is again what it was, but only while nobody has changed it since
create or replace function public.page_fill_undo(p_user uuid)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare cur jsonb; f public.page_fills;
begin
  perform pg_advisory_xact_lock(hashtext('page_fill'), hashtext(p_user::text));
  select * into f from public.page_fills x where x.user_id = p_user;
  if f.user_id is null then return jsonb_build_object('ok', false, 'why', 'gone'); end if;
  select q.kit into cur from public.page_kits q where q.user_id = p_user for update;
  if coalesce(cur, '{}'::jsonb) <> f.after then return jsonb_build_object('ok', false, 'why', 'changed'); end if;
  if f.before = '{}'::jsonb then delete from public.page_kits where user_id = p_user;
  else update public.page_kits set kit = f.before, updated_at = now() where user_id = p_user; end if;
  delete from public.page_fills where user_id = p_user;
  return jsonb_build_object('ok', true, 'kit', f.before, 'n', public.page_fill_count(f.before));
end $$;
revoke all on function public.page_fill_undo(uuid) from public, anon, authenticated;
grant execute on function public.page_fill_undo(uuid) to service_role;

-- the person's own side: was something put on MY page that I have not read about yet?
create or replace function public.page_fill_me()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me uuid := (select auth.uid()); f public.page_fills; k jsonb;
begin
  if me is null then return null; end if;
  select * into f from public.page_fills x where x.user_id = me and x.seen_at is null;
  if f.user_id is null then return null; end if;
  select q.kit into k from public.page_kits q where q.user_id = me;
  return jsonb_build_object('n', f.n, 'undo', coalesce(k, '{}'::jsonb) = f.after);
end $$;
revoke all on function public.page_fill_me() from public, anon;
grant execute on function public.page_fill_me() to authenticated;
-- ... keep it (the note goes) or take it out again
create or replace function public.page_fill_answer(p_keep boolean)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := (select auth.uid());
begin
  if me is null then raise exception 'sign in' using errcode = '42501'; end if;
  if coalesce(p_keep, true) then update public.page_fills set seen_at = now() where user_id = me and seen_at is null; return jsonb_build_object('ok', true); end if;
  return public.page_fill_undo(me);
end $$;
revoke all on function public.page_fill_answer(boolean) from public, anon;
grant execute on function public.page_fill_answer(boolean) to authenticated;
