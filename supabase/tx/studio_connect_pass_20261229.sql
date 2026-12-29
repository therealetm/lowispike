-- 29 Dec 2026: the hand-off. "They simply click a button, send it, and click another button that opens their assistant."
-- The Studio makes a pass: one long random address the person pastes to their own AI assistant. Opening it tells the
-- assistant everything (the job, the photos, how to send the video back); it needs no sign-in, no code and no second Yes:
-- the person's tap on "Send" was the Yes. A pass works for a limited time and for one person's jobs only. It can be traded
-- ONCE for a key that stays (the same kind of key the Connect page lists and switches off).
-- Only the hash of the address is kept. Service role only: nobody reads or writes these rows from a phone.
create table if not exists public.studio_connect_passes (
  id uuid primary key default gen_random_uuid(),
  uid uuid not null references auth.users(id) on delete cascade,
  hash text not null unique,
  job uuid,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  calls integer not null default 0,
  key_at timestamptz,
  constraint studio_connect_passes_hash_form check (hash ~ '^[0-9a-f]{64}$')
);
create index if not exists studio_connect_passes_uid on public.studio_connect_passes (uid, created_at desc);
alter table public.studio_connect_passes enable row level security;
revoke all on table public.studio_connect_passes from public, anon, authenticated;

-- The person taps Send: a pass for one job (or for none: "just connect"). -> {ok, minutes} or {error: 'bad' | 'members' | 'job' | 'limit'}
create or replace function public.studio_connect_pass_open(p_uid uuid, p_hash text, p_job uuid, p_minutes integer, p_max integer)
returns jsonb language plpgsql security definer set search_path = '' as $f$
declare m integer := least(greatest(coalesce(p_minutes, 0), 10), 1440);
begin
  if p_uid is null or p_hash is null or p_hash !~ '^[0-9a-f]{64}$' then return jsonb_build_object('error','bad'); end if;
  if not public.studio_member_uid(p_uid) then return jsonb_build_object('error','members'); end if;
  if p_job is not null and not exists (select 1 from public.studio_assistant_jobs j where j.id = p_job and j.uid = p_uid and j.state in ('queued','working')) then
    return jsonb_build_object('error','job'); end if;
  perform pg_advisory_xact_lock(hashtextextended('studio_connect:' || p_uid::text, 0));
  delete from public.studio_connect_passes p where p.expires_at < now() - interval '1 day';
  if (select count(*) from public.studio_connect_passes p where p.uid = p_uid and p.created_at > now() - interval '1 day') >= greatest(coalesce(p_max, 0), 1) then
    return jsonb_build_object('error','limit'); end if;
  insert into public.studio_connect_passes (uid, hash, job, expires_at) values (p_uid, p_hash, p_job, now() + make_interval(mins => m));
  return jsonb_build_object('ok', true, 'minutes', m);
end $f$;
revoke all on function public.studio_connect_pass_open(uuid,text,uuid,integer,integer) from public, anon, authenticated;
grant execute on function public.studio_connect_pass_open(uuid,text,uuid,integer,integer) to service_role;

-- An assistant opens the address. -> {uid, job, owner, keyed, minutes, over} or null (unknown, too old, membership ended)
create or replace function public.studio_connect_pass_use(p_hash text, p_max integer) returns jsonb language plpgsql security definer set search_path = '' as $f$
declare r public.studio_connect_passes%rowtype; cap integer := greatest(coalesce(p_max, 0), 1);
begin
  if p_hash is null or p_hash !~ '^[0-9a-f]{64}$' then return null; end if;
  select * into r from public.studio_connect_passes p where p.hash = p_hash for update;
  if not found or r.expires_at <= now() then return null; end if;
  if not public.studio_member_uid(r.uid) then return null; end if;
  if r.calls < cap then update public.studio_connect_passes p set calls = r.calls + 1 where p.id = r.id; end if;
  return jsonb_build_object('uid', r.uid, 'job', r.job, 'owner', exists (select 1 from public.app_admins a where a.user_id = r.uid),
    'keyed', r.key_at is not null, 'minutes', greatest(1, ceil(extract(epoch from (r.expires_at - now())) / 60)::integer), 'over', r.calls >= cap);
end $f$;
revoke all on function public.studio_connect_pass_use(text,integer) from public, anon, authenticated;
grant execute on function public.studio_connect_pass_use(text,integer) to service_role;

-- The assistant trades the pass for a key that stays: once. The same rules as every other key (30 new a day, 10 on at a
-- time: the one unused longest goes). -> {state: 'ok' | 'taken' | 'gone' | 'members' | 'limit'}
create or replace function public.studio_connect_pass_key(p_hash text, p_token_hash text, p_name text) returns jsonb language plpgsql security definer set search_path = '' as $f$
declare r public.studio_connect_passes%rowtype;
begin
  if p_hash is null or p_hash !~ '^[0-9a-f]{64}$' or p_token_hash is null or p_token_hash !~ '^[0-9a-f]{64}$' then return jsonb_build_object('state','gone'); end if;
  select * into r from public.studio_connect_passes p where p.hash = p_hash for update;
  if not found or r.expires_at <= now() then return jsonb_build_object('state','gone'); end if;
  if r.key_at is not null then return jsonb_build_object('state','taken'); end if;
  if not public.studio_member_uid(r.uid) then return jsonb_build_object('state','members'); end if;
  perform pg_advisory_xact_lock(hashtextextended('studio_connect:' || r.uid::text, 0));
  if (select count(*) from public.studio_connect_links l where l.uid = r.uid and l.created_at > now() - interval '1 day') >= 30 then
    return jsonb_build_object('state','limit'); end if;
  if (select count(*) from public.studio_connect_links l where l.uid = r.uid and l.off_at is null) >= 10 then
    update public.studio_connect_links l set off_at = now()
     where l.id = (select o.id from public.studio_connect_links o where o.uid = r.uid and o.off_at is null
                    order by coalesce(o.last_used, o.created_at) asc limit 1);
  end if;
  insert into public.studio_connect_links (uid, token_hash, name) values (r.uid, p_token_hash, left(coalesce(nullif(trim(p_name),''),'My assistant'), 60));
  update public.studio_connect_passes p set key_at = now() where p.id = r.id;
  return jsonb_build_object('state','ok');
end $f$;
revoke all on function public.studio_connect_pass_key(text,text,text) from public, anon, authenticated;
grant execute on function public.studio_connect_pass_key(text,text,text) to service_role;

-- A person switches every assistant off, or one: passes that are still open go too (see the Studio's "Switch off").
create or replace function public.studio_connect_pass_end(p_uid uuid) returns integer language plpgsql security definer set search_path = '' as $f$
declare n integer;
begin
  update public.studio_connect_passes p set expires_at = now() where p.uid = p_uid and p.expires_at > now();
  get diagnostics n = row_count; return n;
end $f$;
revoke all on function public.studio_connect_pass_end(uuid) from public, anon, authenticated;
grant execute on function public.studio_connect_pass_end(uuid) to service_role;

select 'connect pass ok' as done, (select count(*) from public.studio_connect_passes) as passes;
