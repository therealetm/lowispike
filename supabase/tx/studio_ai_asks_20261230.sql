-- 30 Dec 2026: every AI action of the Creator Studio is done by the person's OWN assistant (DECISIONS.md "30 Dec 2026: the Creator
-- Studio has no AI of its own"). One tap in the Studio is one ask: what to do in plain words, the exact input, the language, the shape
-- of the answer and where it lands. The assistant takes it over the connection it already has, answers it, and the Studio shows it in place.
--   studio_ai_asks   one row per step of an ask. ask: the name the phone gave the tap (the same request with the same name never makes
--                    a second row). body: {prompt, format, lang, files, links, out (a file the
--                    assistant makes and puts in the store itself: a voice)}. keep: what the server needs again when the answer is in.
--                    state: queued, working (an assistant took it), done, failed, stopped. A row an assistant took and then left
--                    silent for five minutes goes back in line by itself, three times at most; then it is failed, "silent".
--   studio_ai_line   one row per person: when their assistant last asked for work, how long that request stays open (until), how long
--                    it usually is away between two requests (gap), when the person was last in the Studio (open_at: then the assistant
--                    is told to stay on the line), and the address it can be woken at, if it has one.
-- Reached ONLY by the server functions with the service role: row level security on, no policies, nobody else granted anything.
-- Deleting an account removes both (on delete cascade). An ask and its answer are forgotten after two days. Safe to run twice.

create table if not exists public.studio_ai_asks (
  id uuid primary key default gen_random_uuid(),
  uid uuid not null references auth.users(id) on delete cascade,
  ask uuid not null,
  step text not null,
  kind text not null,
  place text not null default '',
  title text not null default '',
  body jsonb not null,
  keep jsonb,
  state text not null default 'queued',
  note text not null default '',
  answer jsonb,
  why text,
  tries integer not null default 0,
  created_at timestamptz not null default now(),
  picked_at timestamptz,
  heard_at timestamptz,
  done_at timestamptz,
  seen_at timestamptz not null default now(),
  constraint studio_ai_asks_state check (state in ('queued', 'working', 'done', 'failed', 'stopped')),
  constraint studio_ai_asks_step check (step ~ '^[a-z0-9_-]{1,40}$' and kind ~ '^[a-z0-9_-]{1,40}$'),
  constraint studio_ai_asks_size check (pg_column_size(body) <= 600000 and pg_column_size(coalesce(answer, 'null'::jsonb)) <= 400000 and pg_column_size(coalesce(keep, 'null'::jsonb)) <= 400000),
  constraint studio_ai_asks_once unique (uid, ask, step)
);
create index if not exists studio_ai_asks_line on public.studio_ai_asks (uid, state, created_at);
alter table public.studio_ai_asks enable row level security;
revoke all on public.studio_ai_asks from public, anon, authenticated;
grant select, insert, update, delete on public.studio_ai_asks to service_role;

create table if not exists public.studio_ai_line (
  uid uuid primary key references auth.users(id) on delete cascade,
  at timestamptz not null default now(),
  until timestamptz not null default now(),
  gap integer,
  open_at timestamptz,
  wake text,
  woke_at timestamptz,
  constraint studio_ai_line_wake check (wake is null or (length(wake) <= 400 and wake ~ '^https://'))
);
alter table public.studio_ai_line enable row level security;
revoke all on public.studio_ai_line from public, anon, authenticated;
grant select, insert, update, delete on public.studio_ai_line to service_role;

-- sounds too: a recording's words are asked for with the sound itself (a private file under <uid>/asks/, signed for one hour)
update storage.buckets b set allowed_mime_types = (select array_agg(distinct m) from unnest(coalesce(b.allowed_mime_types, '{}'::text[]) || array['video/mp4','image/jpeg','image/png','image/webp','audio/wav','audio/mpeg','audio/mp4','text/plain']) m)
  where b.id = 'studio-assistant' and b.allowed_mime_types is not null;

-- What was taken and then left silent goes back in line, or ends honestly. Inside the other functions only.
create or replace function public.studio_ask_tidy(p_uid uuid) returns void language plpgsql security definer set search_path = '' as $f$
begin
  update public.studio_ai_asks a set state = case when a.tries >= 3 then 'failed' else 'queued' end, why = case when a.tries >= 3 then 'silent' else a.why end,
      done_at = case when a.tries >= 3 then now() else null end, note = ''
    where a.uid = p_uid and a.state = 'working' and a.heard_at < now() - interval '5 minutes';
  update public.studio_ai_asks a set state = 'failed', why = 'old', done_at = now() where a.uid = p_uid and a.state in ('queued', 'working') and a.created_at < now() - interval '1 day';
end $f$;
revoke all on function public.studio_ask_tidy(uuid) from public, anon, authenticated;
grant execute on function public.studio_ask_tidy(uuid) to service_role;

-- A tap in the Studio. -> the row as {id, state, answer, keep, why, new} or {error: 'connect' (nobody is connected) | 'full' | 'day' | 'bad'}.
-- With `old`: files of asks that were forgotten just now (the caller deletes them), and `wake`: the address to knock at.
create or replace function public.studio_ask_put(p_uid uuid, p_ask uuid, p_step text, p_kind text, p_place text, p_title text, p_body jsonb, p_keep jsonb, p_open integer, p_day integer)
returns jsonb language plpgsql security definer set search_path = '' as $f$
declare r public.studio_ai_asks%rowtype; old jsonb; w text; fresh boolean := false;
begin
  if p_uid is null or p_ask is null or p_body is null or jsonb_typeof(p_body) <> 'object' then return jsonb_build_object('error', 'bad'); end if;
  perform pg_advisory_xact_lock(hashtextextended('studio_ask:' || p_uid::text, 0));
  perform public.studio_ask_tidy(p_uid);
  select * into r from public.studio_ai_asks a where a.uid = p_uid and a.ask = p_ask and a.step = p_step;
  if not found then
    if not exists (select 1 from public.studio_connect_links l where l.uid = p_uid and l.off_at is null) then return jsonb_build_object('error', 'connect'); end if;
    with gone as (delete from public.studio_ai_asks a where a.uid = p_uid and a.created_at < now() - interval '2 days' returning a.body)
      select jsonb_agg(f->>'path') into old from gone g, jsonb_array_elements((case when jsonb_typeof(g.body->'files') = 'array' then g.body->'files' else '[]'::jsonb end) || (case when g.body ? 'out' then jsonb_build_array(g.body->'out') else '[]'::jsonb end)) f where f->>'path' is not null;
    if (select count(*) from public.studio_ai_asks a where a.uid = p_uid and a.state in ('queued', 'working')) >= greatest(coalesce(p_open, 0), 1) then return jsonb_build_object('error', 'full', 'old', old); end if;
    if (select count(*) from public.studio_ai_asks a where a.uid = p_uid and a.created_at > now() - interval '1 day') >= greatest(coalesce(p_day, 0), 1) then return jsonb_build_object('error', 'day', 'old', old); end if;
    begin
      insert into public.studio_ai_asks (uid, ask, step, kind, place, title, body, keep)
        values (p_uid, p_ask, p_step, p_kind, left(coalesce(p_place, ''), 60), left(coalesce(p_title, ''), 160), p_body, p_keep) returning * into r;
    exception when check_violation then return jsonb_build_object('error', 'bad', 'old', old); end;
    fresh := true;
    /* knocked at most every 20 seconds */
    update public.studio_ai_line l set woke_at = now() where l.uid = p_uid and l.wake is not null and l.until < now() and (l.woke_at is null or l.woke_at < now() - interval '20 seconds') returning l.wake into w;
  end if;
  return jsonb_build_object('id', r.id, 'step', r.step, 'state', r.state, 'answer', r.answer, 'keep', r.keep, 'why', r.why, 'new', fresh, 'old', old, 'wake', w);
end $f$;
revoke all on function public.studio_ask_put(uuid, uuid, text, text, text, text, jsonb, jsonb, integer, integer) from public, anon, authenticated;
grant execute on function public.studio_ask_put(uuid, uuid, text, text, text, text, jsonb, jsonb, integer, integer) to service_role;

-- Where one tap stands, for the page that waits and for the server that finishes it. p_seen: the page is looking (no notification then).
create or replace function public.studio_ask_state(p_uid uuid, p_ask uuid, p_seen boolean, p_full boolean) returns jsonb language plpgsql security definer set search_path = '' as $f$
declare rows jsonb; l public.studio_ai_line%rowtype;
begin
  perform public.studio_ask_tidy(p_uid);
  if p_seen then update public.studio_ai_asks a set seen_at = now() where a.uid = p_uid and a.ask = p_ask; end if;
  select jsonb_agg(jsonb_build_object('id', a.id, 'step', a.step, 'kind', a.kind, 'place', a.place, 'title', a.title, 'state', a.state, 'note', a.note, 'why', a.why, 'tries', a.tries,
      'created', a.created_at, 'picked', a.picked_at, 'done', a.done_at) || case when p_full then jsonb_build_object('answer', a.answer, 'keep', a.keep) else '{}'::jsonb end order by a.created_at)
    into rows from public.studio_ai_asks a where a.uid = p_uid and a.ask = p_ask;
  select * into l from public.studio_ai_line x where x.uid = p_uid;
  return jsonb_build_object('asks', coalesce(rows, '[]'::jsonb), 'now', now(), 'line', jsonb_build_object('at', l.at, 'until', l.until, 'gap', l.gap, 'wake', l.wake is not null,
    'on', exists (select 1 from public.studio_connect_links k where k.uid = p_uid and k.off_at is null)));
end $f$;
revoke all on function public.studio_ask_state(uuid, uuid, boolean, boolean) from public, anon, authenticated;
grant execute on function public.studio_ask_state(uuid, uuid, boolean, boolean) to service_role;

-- The person is in the Studio: from now on their assistant is told to stay on the line. -> the address to knock at, when it is not there
create or replace function public.studio_ask_open(p_uid uuid) returns text language plpgsql security definer set search_path = '' as $f$
declare w text;
begin
  insert into public.studio_ai_line as l (uid, at, until, open_at) values (p_uid, 'epoch', 'epoch', now()) on conflict (uid) do update set open_at = now();
  update public.studio_ai_line l set woke_at = now() where l.uid = p_uid and l.wake is not null and l.until < now() and (l.woke_at is null or l.woke_at < now() - interval '20 seconds') returning l.wake into w;
  return w;
end $f$;
revoke all on function public.studio_ask_open(uuid) from public, anon, authenticated;
grant execute on function public.studio_ask_open(uuid) to service_role;

-- The assistant asks for work. p_hold: for how many seconds its request will stay open from now; p_first: the first look of a request
-- (the time since the last one ended is how long it was away). -> {asks: up to p_n, oldest first, now "working"; busy: the person is in
-- the Studio}. An ask that was handed out more than 90 seconds ago without a word since is handed out again when the assistant comes
-- for more: the answer to its last request may never have arrived.
create or replace function public.studio_ask_next(p_uid uuid, p_n integer, p_hold integer, p_first boolean) returns jsonb language plpgsql security definer set search_path = '' as $f$
declare got jsonb; busy boolean; h interval := make_interval(secs => greatest(0, least(coalesce(p_hold, 0), 60)));
begin
  insert into public.studio_ai_line as l (uid, at, until) values (p_uid, now(), now() + h)
    on conflict (uid) do update set gap = case when p_first and l.until < now() and l.until > now() - interval '1 day' then round(extract(epoch from (now() - l.until)))::integer when p_first and l.until >= now() then 0 when p_first then null else l.gap end,
      at = now(), until = case when p_first then now() + h else greatest(l.until, now() + h) end;
  perform public.studio_ask_tidy(p_uid);
  with pick as (select a.id from public.studio_ai_asks a where a.uid = p_uid and (a.state = 'queued' or (p_first and a.state = 'working' and a.tries < 3 and a.heard_at < now() - interval '90 seconds'))
      order by a.created_at limit greatest(0, least(coalesce(p_n, 0), 8)) for update skip locked),
    took as (update public.studio_ai_asks a set state = 'working', tries = a.tries + 1, picked_at = coalesce(a.picked_at, now()), heard_at = now() from pick where a.id = pick.id
      returning a.id, a.kind, a.place, a.title, a.body, a.created_at, a.tries)
    select jsonb_agg(jsonb_build_object('id', t.id, 'kind', t.kind, 'place', t.place, 'title', t.title, 'body', t.body, 'created', t.created_at, 'tries', t.tries) order by t.created_at) into got from took t;
  busy := exists (select 1 from public.studio_ai_line l where l.uid = p_uid and l.open_at > now() - interval '6 minutes') or exists (select 1 from public.studio_ai_asks a where a.uid = p_uid and a.seen_at > now() - interval '3 minutes');
  return jsonb_build_object('asks', coalesce(got, '[]'::jsonb), 'busy', busy);
end $f$;
revoke all on function public.studio_ask_next(uuid, integer, integer, boolean) from public, anon, authenticated;
grant execute on function public.studio_ask_next(uuid, integer, integer, boolean) to service_role;

-- The shape an answer must have (the server checks it before it is taken).
create or replace function public.studio_ask_one(p_uid uuid, p_id uuid) returns jsonb language sql stable security definer set search_path = '' as $f$
  select jsonb_build_object('id', a.id, 'ask', a.ask, 'step', a.step, 'kind', a.kind, 'title', a.title, 'state', a.state, 'format', a.body->'format', 'files', a.body->'files', 'out', a.body->'out', 'away', a.seen_at < now() - interval '45 seconds')
    from public.studio_ai_asks a where a.uid = p_uid and a.id = p_id $f$;
revoke all on function public.studio_ask_one(uuid, uuid) from public, anon, authenticated;
grant execute on function public.studio_ask_one(uuid, uuid) to service_role;

-- The answer, or why it cannot be done, or a word about where the assistant is (p_note: the row stays taken). The first answer counts;
-- the same one sent twice changes nothing. -> 'ok' | 'had' (it is answered already) | 'gone' (unknown, or the person stopped it)
create or replace function public.studio_ask_answer(p_uid uuid, p_id uuid, p_answer jsonb, p_why text, p_note text) returns text language plpgsql security definer set search_path = '' as $f$
declare s text;
begin
  select a.state into s from public.studio_ai_asks a where a.uid = p_uid and a.id = p_id for update;
  if s is null or s = 'stopped' then return 'gone'; end if;
  if s = 'done' then return 'had'; end if;
  if p_answer is not null then
    update public.studio_ai_asks a set state = 'done', answer = p_answer, why = null, note = '', done_at = now(), heard_at = now() where a.id = p_id; return 'ok';
  end if;
  if s = 'failed' then return 'had'; end if;
  if p_why is not null then
    update public.studio_ai_asks a set state = 'failed', why = left(p_why, 300), note = '', done_at = now(), heard_at = now() where a.id = p_id; return 'ok';
  end if;
  update public.studio_ai_asks a set state = 'working', note = left(coalesce(p_note, ''), 120), heard_at = now(), picked_at = coalesce(a.picked_at, now()), tries = greatest(a.tries, 1) where a.id = p_id;
  return 'ok';
end $f$;
revoke all on function public.studio_ask_answer(uuid, uuid, jsonb, text, text) from public, anon, authenticated;
grant execute on function public.studio_ask_answer(uuid, uuid, jsonb, text, text) to service_role;

-- The person taps Stop. -> the files of what was stopped (the caller deletes them)
create or replace function public.studio_ask_stop(p_uid uuid, p_ask uuid) returns jsonb language plpgsql security definer set search_path = '' as $f$
declare f jsonb;
begin
  with s as (update public.studio_ai_asks a set state = 'stopped', done_at = now() where a.uid = p_uid and a.ask = p_ask and a.state in ('queued', 'working') returning a.body)
    select jsonb_agg(x->>'path') into f from s, jsonb_array_elements((case when jsonb_typeof(s.body->'files') = 'array' then s.body->'files' else '[]'::jsonb end) || (case when s.body ? 'out' then jsonb_build_array(s.body->'out') else '[]'::jsonb end)) x where x->>'path' is not null;
  return coalesce(f, '[]'::jsonb);
end $f$;
revoke all on function public.studio_ask_stop(uuid, uuid) from public, anon, authenticated;
grant execute on function public.studio_ask_stop(uuid, uuid) to service_role;

-- Where the assistant can be knocked at (its own incoming address), or null to forget it.
create or replace function public.studio_ask_wake(p_uid uuid, p_wake text) returns boolean language plpgsql security definer set search_path = '' as $f$
begin
  if p_wake is not null and (length(p_wake) > 400 or p_wake !~ '^https://') then return false; end if;
  insert into public.studio_ai_line as l (uid, at, until, wake) values (p_uid, 'epoch', 'epoch', p_wake) on conflict (uid) do update set wake = excluded.wake, woke_at = null;
  return true;
end $f$;
revoke all on function public.studio_ask_wake(uuid, text) from public, anon, authenticated;
grant execute on function public.studio_ask_wake(uuid, text) to service_role;

-- What the last statement prints in the deploy log: only that everything is there (no person, no count of people).
select 'studio_ai_asks: rls ' || (select relrowsecurity from pg_class where oid = 'public.studio_ai_asks'::regclass)
  || ', line rls ' || (select relrowsecurity from pg_class where oid = 'public.studio_ai_line'::regclass)
  || ', closed to people ' || not (has_table_privilege('authenticated', 'public.studio_ai_asks', 'select') or has_table_privilege('anon', 'public.studio_ai_asks', 'select') or has_function_privilege('authenticated', 'public.studio_ask_next(uuid,integer,integer,boolean)', 'execute')) as result;
