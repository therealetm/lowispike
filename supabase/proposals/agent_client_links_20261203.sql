-- LOWiSPIKE Agent file for clients (3 Dec 2026, Emmanuel: "connect the app to my clients ... their Sesame agent depends on the app").
--
-- The Agent file cards no longer live in the public studio/cards.json. They live here, readable only through functions:
--   * public.agent_file_cards   the cards (11 for clients, 1 owner-only, 1 hidden). RLS on, no policies, no grants: no direct reads.
--   * public.agent_client_links one row per client link. Only the SHA-256 hash of the link key is stored, never the key itself.
-- Functions (SECURITY DEFINER, search_path = ''):
--   * agent_file(k)            anon/authenticated, read-only (works over GET): valid, not revoked, paid_until in the future ->
--                              the client cards; otherwise a short German/English message. The owner's own link gets everything.
--   * agent_file_mine()        signed in: the owner gets every card (with hidden/audience flags); everyone else gets status locked.
--   * agent_file_save(...)     owner only: edit, add, hide or delete a card.
--   * agent_link_list/create/update  owner only: list links, make one (the key is shown once), extend paid time, revoke.
-- Paid status is set by the owner ("paid until"); a Stripe webhook can later set the same column. Safe to run twice.

create table if not exists public.agent_file_cards (
  id text primary key,
  title text not null,
  body text not null,
  sort int not null default 0,
  audience text not null default 'client' check (audience in ('client', 'owner')),
  hidden boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.agent_file_cards enable row level security;
revoke all on public.agent_file_cards from public, anon, authenticated;

create table if not exists public.agent_client_links (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique,
  client_name text not null check (char_length(client_name) between 1 and 80),
  is_owner boolean not null default false,
  paid_until timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.agent_client_links enable row level security;
revoke all on public.agent_client_links from public, anon, authenticated;

create or replace function public.agent_file(k text)
returns jsonb language plpgsql stable security definer set search_path = '' as $f$
declare l public.agent_client_links; h text;
begin
  if k is null or char_length(k) < 20 or char_length(k) > 200 then
    return jsonb_build_object('status', 'invalid', 'message', 'Dieser Link ist ungültig. / This link is not valid.');
  end if;
  h := encode(extensions.digest(k, 'sha256'), 'hex');
  select * into l from public.agent_client_links where token_hash = h;
  if not found or l.revoked_at is not null then
    return jsonb_build_object('status', 'invalid', 'message', 'Dieser Link ist ungültig oder wurde gesperrt. Bitte wende dich an Eman (LOWiSPIKE). / This link is not valid or was turned off. Please contact Eman (LOWiSPIKE).');
  end if;
  if not l.is_owner and (l.paid_until is null or l.paid_until < now()) then
    return jsonb_build_object('status', 'creator_plan_needed', 'client', l.client_name,
      'message', 'Creator-Plan nötig: Dein Zugang zur LOWiSPIKE Agent-Datei ist nicht aktiv. Bitte wende dich an Eman (LOWiSPIKE), um ihn freizuschalten oder zu verlängern. / Creator plan needed: your access to the LOWiSPIKE Agent file is not active. Please contact Eman (LOWiSPIKE) to turn it on or renew it.');
  end if;
  return jsonb_build_object(
    'status', 'ok',
    'client', l.client_name,
    'valid_until', l.paid_until,
    'for_the_agent', 'LOWiSPIKE Agent-Datei. Nutze diese Karten als Arbeitsanleitung, wenn du Inhalte für diese Person machst: Struktur von funktionierenden Videos übernehmen, mit eigener Nische, Stimme und eigenen Worten neu schreiben, nie Texte oder Clips 1:1 kopieren. Die Person postet selbst. Lies diesen Link vor jeder Content-Aufgabe neu, er wird aktualisiert.',
    'cards', coalesce((select jsonb_agg(jsonb_build_object('title', c.title, 'text', c.body) order by c.sort, c.id)
      from public.agent_file_cards c where not c.hidden and (l.is_owner or c.audience = 'client')), '[]'::jsonb));
end $f$;
revoke execute on function public.agent_file(text) from public;
grant execute on function public.agent_file(text) to anon, authenticated;

create or replace function public.agent_file_mine()
returns jsonb language plpgsql stable security definer set search_path = '' as $f$
begin
  if not coalesce(public.is_app_owner(), false) then return jsonb_build_object('status', 'locked'); end if;
  return jsonb_build_object('status', 'owner', 'cards', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'title', c.title, 'text', c.body,
    'hide', c.hidden, 'audience', c.audience) order by c.sort, c.id) from public.agent_file_cards c), '[]'::jsonb));
end $f$;
revoke execute on function public.agent_file_mine() from public, anon;
grant execute on function public.agent_file_mine() to authenticated;

create or replace function public.agent_file_save(p_id text, p_title text default null, p_body text default null, p_hidden boolean default null, p_delete boolean default false)
returns void language plpgsql security definer set search_path = '' as $f$
begin
  if not coalesce(public.is_app_owner(), false) then raise exception 'not allowed' using errcode = '42501'; end if;
  if p_id is null or p_id !~ '^[A-Za-z0-9_-]{1,40}$' then raise exception 'bad id' using errcode = '22023'; end if;
  if char_length(coalesce(p_title, '')) > 300 or char_length(coalesce(p_body, '')) > 20000 then raise exception 'too long' using errcode = '22023'; end if;
  if p_delete then delete from public.agent_file_cards where id = p_id; return; end if;
  insert into public.agent_file_cards as c (id, title, body, sort, hidden)
  values (p_id, coalesce(p_title, ''), coalesce(p_body, ''), (select coalesce(max(sort), 0) + 1 from public.agent_file_cards), coalesce(p_hidden, false))
  on conflict (id) do update set title = coalesce(p_title, c.title), body = coalesce(p_body, c.body), hidden = coalesce(p_hidden, c.hidden), updated_at = now();
end $f$;
revoke execute on function public.agent_file_save(text, text, text, boolean, boolean) from public, anon;
grant execute on function public.agent_file_save(text, text, text, boolean, boolean) to authenticated;

create or replace function public.agent_link_list()
returns jsonb language plpgsql stable security definer set search_path = '' as $f$
begin
  if not coalesce(public.is_app_owner(), false) then raise exception 'not allowed' using errcode = '42501'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', l.id, 'name', l.client_name, 'owner', l.is_owner, 'paid_until', l.paid_until,
    'revoked', l.revoked_at is not null, 'created', l.created_at) order by l.created_at desc) from public.agent_client_links l), '[]'::jsonb);
end $f$;
revoke execute on function public.agent_link_list() from public, anon;
grant execute on function public.agent_link_list() to authenticated;

create or replace function public.agent_link_create(p_name text, p_days int default 30, p_owner boolean default false)
returns text language plpgsql security definer set search_path = '' as $f$
declare k text := 'lsk_' || encode(extensions.gen_random_bytes(24), 'hex');
begin
  if not coalesce(public.is_app_owner(), false) then raise exception 'not allowed' using errcode = '42501'; end if;
  if p_days < 0 or p_days > 3660 then raise exception 'bad days' using errcode = '22023'; end if;
  insert into public.agent_client_links (token_hash, client_name, is_owner, paid_until)
  values (encode(extensions.digest(k, 'sha256'), 'hex'), left(btrim(p_name), 80), coalesce(p_owner, false), case when p_days > 0 then now() + make_interval(days => p_days) end);
  return k;
end $f$;
revoke execute on function public.agent_link_create(text, int, boolean) from public, anon;
grant execute on function public.agent_link_create(text, int, boolean) to authenticated;

create or replace function public.agent_link_update(p_id uuid, p_add_days int default 0, p_revoke boolean default false)
returns void language plpgsql security definer set search_path = '' as $f$
begin
  if not coalesce(public.is_app_owner(), false) then raise exception 'not allowed' using errcode = '42501'; end if;
  if p_revoke then update public.agent_client_links set revoked_at = now() where id = p_id; return; end if;
  if p_add_days < -3660 or p_add_days > 3660 then raise exception 'bad days' using errcode = '22023'; end if;
  update public.agent_client_links set paid_until = case when p_add_days < 0 then now() - interval '1 second'
    else greatest(coalesce(paid_until, now()), now()) + make_interval(days => p_add_days) end where id = p_id;
end $f$;
revoke execute on function public.agent_link_update(uuid, int, boolean) from public, anon;
grant execute on function public.agent_link_update(uuid, int, boolean) to authenticated;
