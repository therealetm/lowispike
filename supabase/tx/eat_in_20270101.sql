-- The Kitchen, heard by the person's own assistant (1 Jan 2027). The owner: "it's always their coins being used to generate stuff".
-- The phone makes a long random address, this table knows only its hash. The assistant opens the address, listens to what the person
-- eats, and leaves the meals here; the phone fetches them, says so, and they are wiped. Nothing stays longer than a day either way.
-- Never in here: allergies to medicine, illnesses, blood results (supabase/functions/eat-in drops them; the phone asks for them itself).
-- Safe to run twice. Service role only: nobody reads or writes these rows from a phone.
create table if not exists public.eat_in (
  hash text primary key check (hash ~ '^[0-9a-f]{64}$'), uid uuid not null references auth.users(id) on delete cascade,
  lang text not null default 'en' check (lang in ('en','de','es')), created_at timestamptz not null default now(), expires_at timestamptz not null default now() + interval '1 day',
  seen_at timestamptz, calls int not null default 0, heard jsonb, heard_at timestamptz, done_at timestamptz);
create index if not exists eat_in_uid on public.eat_in (uid, created_at desc);
create index if not exists eat_in_old on public.eat_in (expires_at);
alter table public.eat_in enable row level security;
revoke all on table public.eat_in from public, anon, authenticated;

-- the person taps the button -> 'ok' | 'bad' | 'limit'
create or replace function public.eat_in_open(p_uid uuid, p_hash text, p_lang text) returns text language plpgsql security definer set search_path = '' as $f$
begin
  if p_uid is null or p_hash is null or p_hash !~ '^[0-9a-f]{64}$' then return 'bad'; end if;
  perform pg_advisory_xact_lock(hashtextextended('eat_in:' || p_uid::text, 0));
  delete from public.eat_in e where e.expires_at < now();
  if exists (select 1 from public.eat_in e where e.hash = p_hash) then return case when exists (select 1 from public.eat_in e where e.hash = p_hash and e.uid = p_uid) then 'ok' else 'bad' end; end if;
  if (select count(*) from public.eat_in e where e.uid = p_uid) >= 20 then return 'limit'; end if;
  insert into public.eat_in (hash, uid, lang) values (p_hash, p_uid, case when p_lang in ('de','es') then p_lang else 'en' end);
  return 'ok';
end $f$;
-- the assistant opens the address. -> {lang, state: 'open' | 'sent' | 'done', over} or null (unknown or too old). p_real false: only a link preview
create or replace function public.eat_in_see(p_hash text, p_real boolean) returns jsonb language plpgsql security definer set search_path = '' as $f$
declare r public.eat_in%rowtype;
begin
  select * into r from public.eat_in e where e.hash = p_hash for update; if not found or r.expires_at <= now() then return null; end if;
  if p_real and r.calls < 200 then update public.eat_in e set calls = r.calls + 1, seen_at = coalesce(r.seen_at, now()) where e.hash = p_hash; end if;
  return jsonb_build_object('lang', r.lang, 'state', case when r.done_at is not null then 'done' when r.heard is not null then 'sent' else 'open' end, 'over', r.calls >= 200);
end $f$;
-- the assistant leaves the meals; said again before the phone took them: the newer ones count. -> 'ok' | 'done' | 'bad' | null
create or replace function public.eat_in_put(p_hash text, p_heard jsonb) returns text language plpgsql security definer set search_path = '' as $f$
declare r public.eat_in%rowtype;
begin
  if p_heard is null or jsonb_typeof(p_heard) <> 'object' or length(p_heard::text) > 16000 then return 'bad'; end if;
  select * into r from public.eat_in e where e.hash = p_hash for update; if not found or r.expires_at <= now() then return null; end if;
  if r.done_at is not null then return 'done'; end if;
  update public.eat_in e set heard = p_heard, heard_at = now() where e.hash = p_hash; return 'ok';
end $f$;
-- the phone asks. -> {state: 'gone' | 'open' | 'seen' | 'here', seen_at, heard}
create or replace function public.eat_in_get(p_uid uuid, p_hash text) returns jsonb language sql stable security definer set search_path = '' as $f$
  select coalesce((select jsonb_build_object('state', case when e.heard is not null then 'here' when e.seen_at is not null then 'seen' else 'open' end, 'seen_at', e.seen_at, 'heard', e.heard)
    from public.eat_in e where e.hash = p_hash and e.uid = p_uid and e.expires_at > now() and e.done_at is null), jsonb_build_object('state', 'gone')) $f$;
-- the phone has them: wiped. Also how a person takes the address back
create or replace function public.eat_in_done(p_uid uuid, p_hash text) returns boolean language plpgsql security definer set search_path = '' as $f$
begin update public.eat_in e set heard = null, done_at = now() where e.hash = p_hash and e.uid = p_uid and e.done_at is null; return found; end $f$;

do $g$ declare f text; begin
  foreach f in array array['eat_in_open(uuid,text,text)','eat_in_see(text,boolean)','eat_in_put(text,jsonb)','eat_in_get(uuid,text)','eat_in_done(uuid,text)'] loop
    execute 'revoke all on function public.' || f || ' from public, anon, authenticated'; execute 'grant execute on function public.' || f || ' to service_role';
  end loop; end $g$;
-- what nobody fetched goes once an hour, when its day is over
do $c$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then perform cron.schedule('eat-in-old', '17 * * * *', 'delete from public.eat_in where expires_at < now()'); end if;
end $c$;
select 'eat in ok' as done, has_function_privilege('authenticated', 'public.eat_in_get(uuid,text)', 'execute') as open_to_phones;
