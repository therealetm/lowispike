-- 27 Dec 2026 (evening): "Connect your AI" (DECISIONS.md "27 Dec 2026 (evening): Connect your AI").
-- A creator gives their own AI assistant a private link to their Studio. Two tables, both reached ONLY by the studio-mcp
-- function with the service role: row level security is on with no policies (as public.ai_jobs), and nobody else is granted
-- anything.
--   studio_connect_links   one row per link a person ever made. The link's secret is never stored: only its SHA-256
--                          (token_hash). At most one link per person is on (off_at is null). day + calls: how many requests the
--                          link made today (UTC), the daily stop.
--   studio_connect_queue   the video scripts an assistant queued for a person. state: waiting (to be made in the Studio),
--                          taken (the Studio took it), removed (the assistant took it back). body: the cleaned script.
-- Deleting an account removes both (on delete cascade from auth.users), so public.lowi_delete_account() and the
-- delete-my-account function need no change.
-- The functions below are the only way rows change. Each takes the person's id as its first argument and touches that person's
-- rows only; the function gets that id from the link's own row or from the checked session, never from a request.
-- Safe to run twice: create ... if not exists, create or replace.

create table if not exists public.studio_connect_links (
  id uuid primary key default gen_random_uuid(),
  uid uuid not null references auth.users(id) on delete cascade,
  token_hash text not null,
  created_at timestamptz not null default now(),
  last_used timestamptz,
  off_at timestamptz,
  day date,
  calls integer not null default 0,
  constraint studio_connect_links_hash_form check (token_hash ~ '^[0-9a-f]{64}$')
);
create unique index if not exists studio_connect_links_hash on public.studio_connect_links (token_hash);
create unique index if not exists studio_connect_links_one_on on public.studio_connect_links (uid) where off_at is null;
create index if not exists studio_connect_links_uid on public.studio_connect_links (uid, created_at desc);
alter table public.studio_connect_links enable row level security;
revoke all on public.studio_connect_links from public, anon, authenticated;
grant select, insert, update, delete on public.studio_connect_links to service_role;

create table if not exists public.studio_connect_queue (
  id uuid primary key default gen_random_uuid(),
  uid uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  state text not null default 'waiting',
  body jsonb not null,
  constraint studio_connect_queue_state check (state in ('waiting', 'taken', 'removed')),
  constraint studio_connect_queue_size check (pg_column_size(body) <= 16000)
);
create index if not exists studio_connect_queue_uid on public.studio_connect_queue (uid, state, created_at desc);
alter table public.studio_connect_queue enable row level security;
revoke all on public.studio_connect_queue from public, anon, authenticated;
grant select, insert, update, delete on public.studio_connect_queue to service_role;

-- A request came in with a link. p_hash: the SHA-256 of the link's secret. Answers null when there is no such link, when it
-- is switched off or when its person is no member any more (the function then answers 404 to all three alike). Otherwise
-- {uid, owner, over}: whose Studio it is, whether that is the owner, and whether today's calls (p_max) are used up. Counts the call.
create or replace function public.studio_connect_use(p_hash text, p_max integer) returns jsonb language plpgsql security definer set search_path = '' as $f$
declare r public.studio_connect_links%rowtype; today date := (now() at time zone 'utc')::date; n integer;
begin
  if p_hash is null or p_hash !~ '^[0-9a-f]{64}$' then return null; end if;
  select * into r from public.studio_connect_links l where l.token_hash = p_hash and l.off_at is null for update;
  if not found then return null; end if;
  if not public.studio_member_uid(r.uid) then return null; end if;
  n := case when r.day = today then r.calls else 0 end;
  if n < greatest(coalesce(p_max, 0), 0) then
    update public.studio_connect_links l set day = today, calls = n + 1, last_used = now() where l.id = r.id;
  end if;
  return jsonb_build_object('uid', r.uid, 'owner', exists (select 1 from public.app_admins a where a.user_id = r.uid), 'over', n >= greatest(coalesce(p_max, 0), 0));
end $f$;
revoke all on function public.studio_connect_use(text, integer) from public, anon, authenticated;
grant execute on function public.studio_connect_use(text, integer) to service_role;

-- A person makes a link: every older link of theirs is switched off, the new one is on. At most p_max new links a day;
-- links switched off for more than 30 days are forgotten. -> {since} or {error: 'limit'}
create or replace function public.studio_connect_new(p_uid uuid, p_hash text, p_max integer) returns jsonb language plpgsql security definer set search_path = '' as $f$
declare made timestamptz;
begin
  if p_uid is null or p_hash is null or p_hash !~ '^[0-9a-f]{64}$' then return jsonb_build_object('error', 'bad'); end if;
  perform pg_advisory_xact_lock(hashtextextended('studio_connect:' || p_uid::text, 0));
  if (select count(*) from public.studio_connect_links l where l.uid = p_uid and l.created_at > now() - interval '1 day') >= greatest(coalesce(p_max, 0), 1) then
    return jsonb_build_object('error', 'limit');
  end if;
  delete from public.studio_connect_links l where l.uid = p_uid and l.off_at < now() - interval '30 days';
  update public.studio_connect_links l set off_at = now() where l.uid = p_uid and l.off_at is null;
  insert into public.studio_connect_links (uid, token_hash) values (p_uid, p_hash) returning created_at into made;
  return jsonb_build_object('since', made);
end $f$;
revoke all on function public.studio_connect_new(uuid, text, integer) from public, anon, authenticated;
grant execute on function public.studio_connect_new(uuid, text, integer) to service_role;

-- A person switches their link off. -> whether one was on
create or replace function public.studio_connect_off(p_uid uuid) returns boolean language plpgsql security definer set search_path = '' as $f$
declare n integer;
begin
  update public.studio_connect_links l set off_at = now() where l.uid = p_uid and l.off_at is null;
  get diagnostics n = row_count;
  return n > 0;
end $f$;
revoke all on function public.studio_connect_off(uuid) from public, anon, authenticated;
grant execute on function public.studio_connect_off(uuid) to service_role;

-- What the Studio page shows about a person's link: {on, since, used, waiting}. Never the link, never its hash.
create or replace function public.studio_connect_state(p_uid uuid) returns jsonb language sql stable security definer set search_path = '' as $f$
  select jsonb_build_object(
    'on', exists (select 1 from public.studio_connect_links l where l.uid = p_uid and l.off_at is null),
    'since', (select l.created_at from public.studio_connect_links l where l.uid = p_uid and l.off_at is null),
    'used', (select l.last_used from public.studio_connect_links l where l.uid = p_uid and l.off_at is null),
    'waiting', (select count(*) from public.studio_connect_queue q where q.uid = p_uid and q.state = 'waiting')) $f$;
revoke all on function public.studio_connect_state(uuid) from public, anon, authenticated;
grant execute on function public.studio_connect_state(uuid) to service_role;

-- An assistant queues a script for a person. At most p_waiting wait at a time and p_day are queued in 24 hours (taken and
-- removed ones count: they are kept two days for that, then forgotten). -> {id, waiting} or {error: 'full' | 'day' | 'bad'}
create or replace function public.studio_connect_queue_add(p_uid uuid, p_body jsonb, p_waiting integer, p_day integer) returns jsonb language plpgsql security definer set search_path = '' as $f$
declare w integer; new_id uuid;
begin
  if p_uid is null or p_body is null or jsonb_typeof(p_body) <> 'object' or pg_column_size(p_body) > 16000 then return jsonb_build_object('error', 'bad'); end if;
  perform pg_advisory_xact_lock(hashtextextended('studio_connect:' || p_uid::text, 0));
  delete from public.studio_connect_queue q where q.uid = p_uid and q.state <> 'waiting' and q.created_at < now() - interval '2 days';
  select count(*) into w from public.studio_connect_queue q where q.uid = p_uid and q.state = 'waiting';
  if w >= greatest(coalesce(p_waiting, 0), 1) then return jsonb_build_object('error', 'full'); end if;
  if (select count(*) from public.studio_connect_queue q where q.uid = p_uid and q.created_at > now() - interval '1 day') >= greatest(coalesce(p_day, 0), 1) then
    return jsonb_build_object('error', 'day');
  end if;
  insert into public.studio_connect_queue (uid, body) values (p_uid, p_body) returning id into new_id;
  return jsonb_build_object('id', new_id, 'waiting', w + 1);
end $f$;
revoke all on function public.studio_connect_queue_add(uuid, jsonb, integer, integer) from public, anon, authenticated;
grant execute on function public.studio_connect_queue_add(uuid, jsonb, integer, integer) to service_role;

-- A waiting script of this person leaves the queue: 'taken' (the Studio took it) or 'removed' (the assistant took it back).
-- -> whether a waiting script of theirs had that id
create or replace function public.studio_connect_queue_set(p_uid uuid, p_id uuid, p_state text) returns boolean language plpgsql security definer set search_path = '' as $f$
declare n integer;
begin
  if p_state is null or p_state not in ('taken', 'removed') then return false; end if;
  update public.studio_connect_queue q set state = p_state where q.id = p_id and q.uid = p_uid and q.state = 'waiting';
  get diagnostics n = row_count;
  return n > 0;
end $f$;
revoke all on function public.studio_connect_queue_set(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.studio_connect_queue_set(uuid, uuid, text) to service_role;
