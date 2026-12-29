-- 29 Dec 2026 (afternoon): "Connect your AI" by one Yes (DECISIONS.md "29 Dec 2026: Connect your AI: one Yes, then for good").
-- Emmanuel: "One time, yes, this is my agent, and then it has access forever ... takes no work for the user."
-- An assistant no longer needs a secret link pasted into it. It asks at one fixed public address, the person says Yes once in
-- the Studio, and only then the assistant is handed its own key (a row in studio_connect_links, as before: hashed, named,
-- switched off by name). This file holds the asking:
--   studio_connect_asks   one row per "may I connect?". Short-lived (10 minutes), never holds a secret in the clear:
--        code_hash   the short code a person reads or copies (ABCD-EFGH), hashed
--        poll_hash   the asker's own secret, with which it fetches the answer, hashed
--        grant_hash  for the browser sign-in way: the one-time code handed back to the asker, hashed
--        state       open (the Studio made a code, no assistant has used it yet) -> waiting (an assistant asked) ->
--                    approved | denied (the person answered) -> granted (browser way: the one-time code was handed out) -> done
--        kind        device (the assistant asks and waits) or oauth (the assistant opens a page and gets a one-time code back)
--        oauth       for kind oauth: {client_id, redirect_uri, challenge, host}
--        uid         whose Studio. Empty until a person claims the ask with its code; set from the start when the Studio made the code.
-- Reached ONLY by the studio-mcp function with the service role: row level security on, no policies, nothing granted to anyone else.
-- Deleting an account removes its asks (on delete cascade). Safe to run twice.

create table if not exists public.studio_connect_asks (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  kind text not null default 'device',
  state text not null default 'waiting',
  code_hash text not null,
  poll_hash text,
  grant_hash text,
  granted_at timestamptz,
  uid uuid references auth.users(id) on delete cascade,
  name text not null default '',
  oauth jsonb,
  constraint studio_connect_asks_kind check (kind in ('device','oauth')),
  constraint studio_connect_asks_state check (state in ('open','waiting','approved','granted','denied','done')),
  constraint studio_connect_asks_code_form check (code_hash ~ '^[0-9a-f]{64}$'),
  constraint studio_connect_asks_poll_form check (poll_hash is null or poll_hash ~ '^[0-9a-f]{64}$'),
  constraint studio_connect_asks_grant_form check (grant_hash is null or grant_hash ~ '^[0-9a-f]{64}$')
);
create unique index if not exists studio_connect_asks_code on public.studio_connect_asks (code_hash);
create unique index if not exists studio_connect_asks_poll on public.studio_connect_asks (poll_hash) where poll_hash is not null;
create unique index if not exists studio_connect_asks_grant on public.studio_connect_asks (grant_hash) where grant_hash is not null;
create index if not exists studio_connect_asks_uid on public.studio_connect_asks (uid, state);
alter table public.studio_connect_asks enable row level security;
revoke all on public.studio_connect_asks from public, anon, authenticated;
grant select, insert, update, delete on public.studio_connect_asks to service_role;

-- The Studio makes a code for the person to hand to their assistant. One open code per person; older ones go.
-- -> {id} or {error: 'limit'}
create or replace function public.studio_connect_ask_open(p_uid uuid, p_code_hash text, p_max integer)
returns jsonb language plpgsql security definer set search_path = '' as $f$
declare new_id uuid;
begin
  if p_uid is null or p_code_hash is null or p_code_hash !~ '^[0-9a-f]{64}$' then return jsonb_build_object('error','bad'); end if;
  delete from public.studio_connect_asks a where a.expires_at < now() - interval '10 minutes';
  perform pg_advisory_xact_lock(hashtextextended('studio_connect:' || p_uid::text, 0));
  if (select count(*) from public.studio_connect_asks a where a.uid = p_uid and a.created_at > now() - interval '1 day') >= greatest(coalesce(p_max,0),1) then
    return jsonb_build_object('error','limit'); end if;
  delete from public.studio_connect_asks a where a.uid = p_uid and a.state = 'open';
  insert into public.studio_connect_asks (expires_at, kind, state, code_hash, uid)
    values (now() + interval '10 minutes', 'device', 'open', p_code_hash, p_uid) returning id into new_id;
  return jsonb_build_object('id', new_id);
end $f$;
revoke all on function public.studio_connect_ask_open(uuid,text,integer) from public, anon, authenticated;
grant execute on function public.studio_connect_ask_open(uuid,text,integer) to service_role;

-- An assistant asks without a code from the Studio: the function made a code for it to show its person.
-- At most p_max such asks wait unclaimed at one time, for everyone together. -> {id} or {error: 'busy'}
create or replace function public.studio_connect_ask_new(p_kind text, p_code_hash text, p_poll_hash text, p_name text, p_oauth jsonb, p_max integer)
returns jsonb language plpgsql security definer set search_path = '' as $f$
declare new_id uuid;
begin
  if p_kind not in ('device','oauth') or p_code_hash !~ '^[0-9a-f]{64}$' or p_poll_hash !~ '^[0-9a-f]{64}$' then return jsonb_build_object('error','bad'); end if;
  delete from public.studio_connect_asks a where a.expires_at < now() - interval '10 minutes';
  if (select count(*) from public.studio_connect_asks a where a.uid is null and a.state = 'waiting' and a.expires_at > now()) >= greatest(coalesce(p_max,0),1) then
    return jsonb_build_object('error','busy'); end if;
  insert into public.studio_connect_asks (expires_at, kind, state, code_hash, poll_hash, name, oauth)
    values (now() + interval '10 minutes', p_kind, 'waiting', p_code_hash, p_poll_hash, left(coalesce(nullif(trim(p_name),''),'My assistant'), 60), p_oauth)
    returning id into new_id;
  return jsonb_build_object('id', new_id);
end $f$;
revoke all on function public.studio_connect_ask_new(text,text,text,text,jsonb,integer) from public, anon, authenticated;
grant execute on function public.studio_connect_ask_new(text,text,text,text,jsonb,integer) to service_role;

-- An assistant presents a code the Studio made: the ask now waits for that person's Yes. -> true when the code was open
create or replace function public.studio_connect_ask_join(p_code_hash text, p_poll_hash text, p_name text)
returns boolean language plpgsql security definer set search_path = '' as $f$
declare n integer;
begin
  if p_code_hash !~ '^[0-9a-f]{64}$' or p_poll_hash !~ '^[0-9a-f]{64}$' then return false; end if;
  update public.studio_connect_asks a
     set state = 'waiting', poll_hash = p_poll_hash, name = left(coalesce(nullif(trim(p_name),''),'My assistant'), 60)
   where a.code_hash = p_code_hash and a.state = 'open' and a.uid is not null and a.expires_at > now();
  get diagnostics n = row_count; return n > 0;
end $f$;
revoke all on function public.studio_connect_ask_join(text,text,text) from public, anon, authenticated;
grant execute on function public.studio_connect_ask_join(text,text,text) to service_role;

-- A person typed (or followed a link with) the code their assistant showed them: that ask is now theirs to answer.
-- -> {id, name, kind, host} or null
create or replace function public.studio_connect_ask_claim(p_uid uuid, p_code_hash text)
returns jsonb language plpgsql security definer set search_path = '' as $f$
declare r public.studio_connect_asks%rowtype;
begin
  if p_uid is null or p_code_hash is null or p_code_hash !~ '^[0-9a-f]{64}$' then return null; end if;
  update public.studio_connect_asks a set uid = p_uid
   where a.code_hash = p_code_hash and a.state = 'waiting' and a.expires_at > now() and (a.uid is null or a.uid = p_uid)
   returning * into r;
  if not found then return null; end if;
  return jsonb_build_object('id', r.id, 'name', r.name, 'kind', r.kind, 'host', coalesce(r.oauth->>'host',''), 'state', r.state);
end $f$;
revoke all on function public.studio_connect_ask_claim(uuid,text) from public, anon, authenticated;
grant execute on function public.studio_connect_ask_claim(uuid,text) to service_role;

-- What the person's "Connect your AI" page shows: their asks that are still alive, newest first.
create or replace function public.studio_connect_ask_mine(p_uid uuid)
returns jsonb language sql stable security definer set search_path = '' as $f$
  select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'name', a.name, 'kind', a.kind, 'host', coalesce(a.oauth->>'host',''), 'state', a.state)
    order by a.created_at desc), '[]'::jsonb)
  from public.studio_connect_asks a where a.uid = p_uid and a.expires_at > now() $f$;
revoke all on function public.studio_connect_ask_mine(uuid) from public, anon, authenticated;
grant execute on function public.studio_connect_ask_mine(uuid) to service_role;

-- The person's answer. Yes gives the assistant ten more minutes to fetch its key. -> true when an ask of theirs was waiting
create or replace function public.studio_connect_ask_answer(p_uid uuid, p_id uuid, p_yes boolean)
returns boolean language plpgsql security definer set search_path = '' as $f$
declare n integer;
begin
  update public.studio_connect_asks a
     set state = case when p_yes then 'approved' else 'denied' end,
         expires_at = case when p_yes then now() + interval '10 minutes' else a.expires_at end
   where a.id = p_id and a.uid = p_uid and a.state = 'waiting' and a.expires_at > now();
  get diagnostics n = row_count; return n > 0;
end $f$;
revoke all on function public.studio_connect_ask_answer(uuid,uuid,boolean) from public, anon, authenticated;
grant execute on function public.studio_connect_ask_answer(uuid,uuid,boolean) to service_role;

-- The browser way: the page that asked looks whether the person has answered. After a Yes the one-time code (p_grant_hash is its
-- hash) is recorded and the page may hand it to the assistant. -> {state}: waiting | denied | granted | done | gone
create or replace function public.studio_connect_ask_grant(p_poll_hash text, p_grant_hash text)
returns jsonb language plpgsql security definer set search_path = '' as $f$
declare r public.studio_connect_asks%rowtype;
begin
  if p_poll_hash is null or p_poll_hash !~ '^[0-9a-f]{64}$' or p_grant_hash !~ '^[0-9a-f]{64}$' then return jsonb_build_object('state','gone'); end if;
  select * into r from public.studio_connect_asks a where a.poll_hash = p_poll_hash and a.kind = 'oauth' for update;
  if not found or r.expires_at <= now() then return jsonb_build_object('state','gone'); end if;
  if r.state in ('approved','granted') then
    update public.studio_connect_asks a set state = 'granted', grant_hash = p_grant_hash, granted_at = now() where a.id = r.id;
    return jsonb_build_object('state','granted');
  end if;
  return jsonb_build_object('state', case when r.state = 'open' then 'waiting' else r.state end);
end $f$;
revoke all on function public.studio_connect_ask_grant(text,text) from public, anon, authenticated;
grant execute on function public.studio_connect_ask_grant(text,text) to service_role;

-- The assistant fetches its key, once. p_kind 'device': p_hash is its poll secret's hash. p_kind 'oauth': p_hash is the one-time
-- code's hash, and the challenge it first asked with must match (the function has already turned the assistant's verifier into
-- p_challenge); the address and the client must match too when the assistant names them again. On success a new link row is made for the person (p_token_hash; the token itself never
-- reaches the database) and the ask is done. Ten links on per person: the one unused the longest makes room.
-- -> {state}: ok (+ name) | pending | denied | gone | members | limit
create or replace function public.studio_connect_ask_take(p_kind text, p_hash text, p_challenge text, p_redirect text, p_client text, p_token_hash text)
returns jsonb language plpgsql security definer set search_path = '' as $f$
declare r public.studio_connect_asks%rowtype;
begin
  if p_hash is null or p_hash !~ '^[0-9a-f]{64}$' or p_token_hash is null or p_token_hash !~ '^[0-9a-f]{64}$' then return jsonb_build_object('state','gone'); end if;
  if p_kind = 'device' then
    select * into r from public.studio_connect_asks a where a.poll_hash = p_hash and a.kind = 'device' for update;
    if not found or r.expires_at <= now() then return jsonb_build_object('state','gone'); end if;
    if r.state in ('open','waiting') then return jsonb_build_object('state','pending'); end if;
    if r.state = 'denied' then return jsonb_build_object('state','denied'); end if;
    if r.state <> 'approved' then return jsonb_build_object('state','gone'); end if;
  elsif p_kind = 'oauth' then
    select * into r from public.studio_connect_asks a where a.grant_hash = p_hash and a.kind = 'oauth' for update;
    if not found or r.state <> 'granted' or r.granted_at < now() - interval '5 minutes' then return jsonb_build_object('state','gone'); end if;
    if coalesce(r.oauth->>'challenge','') = '' or r.oauth->>'challenge' is distinct from p_challenge
       or (p_redirect is not null and r.oauth->>'redirect_uri' is distinct from p_redirect)
       or (p_client is not null and r.oauth->>'client_id' is distinct from p_client) then
      update public.studio_connect_asks a set state = 'denied' where a.id = r.id;      /* a wrong try ends the code */
      return jsonb_build_object('state','gone');
    end if;
  else
    return jsonb_build_object('state','gone');
  end if;
  if r.uid is null then return jsonb_build_object('state','gone'); end if;
  if not public.studio_member_uid(r.uid) then return jsonb_build_object('state','members'); end if;
  perform pg_advisory_xact_lock(hashtextextended('studio_connect:' || r.uid::text, 0));
  if (select count(*) from public.studio_connect_links l where l.uid = r.uid and l.created_at > now() - interval '1 day') >= 30 then
    return jsonb_build_object('state','limit'); end if;
  if (select count(*) from public.studio_connect_links l where l.uid = r.uid and l.off_at is null) >= 10 then
    update public.studio_connect_links l set off_at = now()
     where l.id = (select o.id from public.studio_connect_links o where o.uid = r.uid and o.off_at is null
                    order by coalesce(o.last_used, o.created_at) asc limit 1);
  end if;
  insert into public.studio_connect_links (uid, token_hash, name) values (r.uid, p_token_hash, left(coalesce(nullif(trim(r.name),''),'My assistant'), 60));
  update public.studio_connect_asks a set state = 'done', poll_hash = null, grant_hash = null where a.id = r.id;
  return jsonb_build_object('state','ok','name', r.name);
end $f$;
revoke all on function public.studio_connect_ask_take(text,text,text,text,text,text) from public, anon, authenticated;
grant execute on function public.studio_connect_ask_take(text,text,text,text,text,text) to service_role;

select 'connect by one yes ok' as done, (select count(*) from public.studio_connect_asks) as asks;
