-- 11 Dec 2026 (Emmanuel: "you can just go and spy on someone else's account … four numbers, me as an admin I can see the numbers";
-- "skip the timer"; "rearrange the pairs"). Only adds: new columns, PINs for people who have none, replaced functions.
-- No event, person, wish or pairing is deleted or reset.
-- - every person gets a 4-digit PIN; seeing your own wishes needs the PIN (or this phone's old person key), seeing who you gift needs the PIN.
-- - 10 wrong PINs in a row lock that name for 15 minutes (the admin can reset the PIN).
-- - admin actions: reveal_now, secrets (PINs and pairs, only on tap), pairs_set (a full new pairing), pin_reset.
alter table public.santa_people add column if not exists pin text;
alter table public.santa_people add column if not exists pin_fails int not null default 0;
alter table public.santa_people add column if not exists pin_fail_at timestamptz;
alter table public.santa_people alter column pin set default lpad((floor(random() * 10000))::int::text, 4, '0');
update public.santa_people set pin = lpad((floor(random() * 10000))::int::text, 4, '0') where pin is null;

-- p_pin is new: the old 4-argument functions go so PostgREST is never unsure which one to call
drop function if exists public.santa_state(text, uuid, text, text);
drop function if exists public.santa_save(text, uuid, text, jsonb);

-- 1 = right PIN, 0 = wrong (counted), -1 = locked or no PIN given
create or replace function public.santa_pin_ok(p_id uuid, p_pin text) returns int language plpgsql security definer set search_path = public as $$
declare p santa_people;
begin
  select * into p from santa_people where id = p_id;
  if not found or p_pin is null or p_pin = '' then return -1; end if;
  if p.pin_fails >= 10 and p.pin_fail_at > now() - interval '15 minutes' then return -1; end if;
  if p.pin is not null and p.pin = trim(p_pin) then
    if p.pin_fails > 0 then update santa_people set pin_fails = 0 where id = p_id; end if;
    return 1;
  end if;
  update santa_people set pin_fails = case when pin_fail_at > now() - interval '15 minutes' then pin_fails + 1 else 1 end, pin_fail_at = now() where id = p_id;
  return 0;
end $$;

create or replace function public.santa_state(p_token text, p_person uuid default null, p_key text default null, p_admin text default null, p_pin text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare e santa_events; me santa_people; r santa_people; adm boolean; rev boolean; out jsonb; pk int := -1; keyok boolean;
begin
  select * into e from santa_events where token = p_token;
  if not found then raise exception 'santa: no event'; end if;
  adm := (p_admin is not null and p_admin = e.admin_key) or (e.owner is not null and e.owner = auth.uid());
  rev := e.draw_at is not null and e.draw_at <= now();
  out := jsonb_build_object('title', e.title, 'cap', e.cap, 'draw_at', e.draw_at, 'now', now(), 'revealed', rev, 'admin', adm, 'pins', true,
    'people', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'age', p.age, 'done', p.submitted_at is not null,
       'n', jsonb_array_length(p.wishes), 'claimed', p.person_key is not null) order by p.pos, p.name) from santa_people p where p.event_id = e.id), '[]'::jsonb));
  if p_person is not null then
    select * into me from santa_people where id = p_person and event_id = e.id;
    if found then
      if p_pin is not null and p_pin <> '' then pk := santa_pin_ok(me.id, p_pin); end if;
      keyok := me.person_key is not null and me.person_key = p_key;
      if pk = 0 then out := out || jsonb_build_object('pin_bad', true); end if;
      if pk = -1 and p_pin is not null and p_pin <> '' then out := out || jsonb_build_object('pin_locked', true); end if;
      if pk = 1 or keyok then
        out := out || jsonb_build_object('me', jsonb_build_object('id', me.id, 'wishes', me.wishes, 'budget', santa_budget(me.age, e.cap), 'claimed', me.person_key is not null, 'pin_ok', pk = 1));
        if rev and pk = 1 and me.recipient is not null then
          select * into r from santa_people where id = me.recipient;
          out := out || jsonb_build_object('gift', jsonb_build_object('name', r.name, 'age', r.age, 'wishes', r.wishes, 'budget', coalesce(me.budget, santa_budget(me.age, e.cap))));
        end if;
      end if;
    end if;
  end if;
  if adm then out := out || jsonb_build_object('admin_key', e.admin_key); end if;
  return out;
end $$;

create or replace function public.santa_save(p_token text, p_person uuid, p_key text, p_wishes jsonb, p_pin text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare e santa_events; p santa_people; w jsonb := '[]'::jsonb; x jsonb; k text; t text; u text;
begin
  select * into e from santa_events where token = p_token;
  if not found then raise exception 'santa: no event'; end if;
  select * into p from santa_people where id = p_person and event_id = e.id;
  if not found then raise exception 'santa: no person'; end if;
  if not ((p.person_key is not null and p.person_key = p_key) or santa_pin_ok(p.id, p_pin) = 1) then raise exception 'santa: pin'; end if;
  k := coalesce(p.person_key, santa_rand());
  if e.draw_at is null and jsonb_typeof(p_wishes) = 'array' then
    for x in select * from jsonb_array_elements(p_wishes) limit 3 loop
      t := left(trim(coalesce(x->>'t', '')), 120); u := left(trim(coalesce(x->>'u', '')), 500);
      if u !~* '^https?://' then u := ''; end if;
      if t <> '' or u <> '' then w := w || jsonb_build_array(jsonb_build_object('t', t, 'u', u, 'n', left(trim(coalesce(x->>'n', '')), 200))); end if;
    end loop;
    update santa_people set wishes = w, person_key = k, submitted_at = case when jsonb_array_length(w) > 0 then now() else null end where id = p.id;
  else
    update santa_people set person_key = k where id = p.id;
  end if;
  return jsonb_build_object('key', k);
end $$;

create or replace function public.santa_admin(p_token text, p_admin text, p_action text, p_args jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare e santa_events; ids uuid[]; bud int[]; perm uuid[]; best uuid[]; n int; t int; i int; j int; sc int; bs int := 1000000; ok boolean; rb int; undone int;
  px jsonb; cnt int;
begin
  select * into e from santa_events where token = p_token;
  if not found then raise exception 'santa: no event'; end if;
  if not ((p_admin is not null and p_admin = e.admin_key) or (e.owner is not null and e.owner = auth.uid())) then raise exception 'santa: not admin'; end if;
  if p_action = 'secrets' then
    return jsonb_build_object('people', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'age', p.age, 'pin', p.pin,
      'to', p.recipient, 'budget', coalesce(p.budget, santa_budget(p.age, e.cap))) order by p.pos, p.name) from santa_people p where p.event_id = e.id), '[]'::jsonb));
  elsif p_action = 'pin_reset' then
    update santa_people set pin = lpad((floor(random() * 10000))::int::text, 4, '0'), pin_fails = 0 where id = (p_args->>'id')::uuid and event_id = e.id;
  elsif p_action = 'reveal_now' then
    if e.draw_at is null then raise exception 'santa: not drawn'; end if;
    if e.draw_at > now() then update santa_events set draw_at = now() where id = e.id; end if;
  elsif p_action = 'pairs_set' then
    if e.draw_at is null then raise exception 'santa: not drawn'; end if;
    -- p_args.pairs = [{"g": giver id, "r": recipient id}, …] for EVERY person: each gives once, receives once, never to themselves
    select count(*) into n from santa_people where event_id = e.id;
    if jsonb_typeof(p_args->'pairs') <> 'array' or jsonb_array_length(p_args->'pairs') <> n then raise exception 'santa: pairs'; end if;
    select count(distinct (y->>'g')), count(distinct (y->>'r')) into cnt, t from jsonb_array_elements(p_args->'pairs') y;
    if cnt <> n or t <> n then raise exception 'santa: pairs'; end if;
    if exists (select 1 from jsonb_array_elements(p_args->'pairs') y where y->>'g' = y->>'r'
      or not exists (select 1 from santa_people q where q.event_id = e.id and q.id::text = y->>'g')
      or not exists (select 1 from santa_people q where q.event_id = e.id and q.id::text = y->>'r')) then raise exception 'santa: pairs'; end if;
    for px in select * from jsonb_array_elements(p_args->'pairs') loop
      update santa_people set recipient = (px->>'r')::uuid, budget = coalesce(budget, santa_budget(age, e.cap)) where id = (px->>'g')::uuid and event_id = e.id;
    end loop;
  elsif p_action = 'unlock' then
    update santa_people set person_key = null where id = (p_args->>'id')::uuid and event_id = e.id;
  elsif p_action = 'undraw' then
    if e.draw_at is not null and e.draw_at <= now() then raise exception 'santa: already revealed'; end if;
    update santa_events set draw_at = null where id = e.id;
    update santa_people set recipient = null, budget = null where event_id = e.id;
  elsif e.draw_at is not null then
    raise exception 'santa: already drawn';
  elsif p_action = 'cap' then
    update santa_events set cap = greatest(0, least(1000, coalesce((p_args->>'cap')::int, 50))) where id = e.id;
  elsif p_action = 'add' then
    if trim(coalesce(p_args->>'name', '')) = '' then raise exception 'santa: name'; end if;
    insert into santa_people(event_id, pos, name, age) values (e.id, (select coalesce(max(pos), 0) + 1 from santa_people where event_id = e.id),
      left(trim(p_args->>'name'), 40), greatest(0, least(120, coalesce((p_args->>'age')::int, 30))));
  elsif p_action = 'remove' then
    if (select count(*) from santa_people where event_id = e.id) <= 3 then raise exception 'santa: 3 to 40 people'; end if;
    delete from santa_people where id = (p_args->>'id')::uuid and event_id = e.id;
  elsif p_action = 'draw' then
    select array_agg(id order by pos), array_agg(santa_budget(age, e.cap) order by pos), count(*) filter (where submitted_at is null)
      into ids, bud, undone from santa_people where event_id = e.id;
    n := coalesce(array_length(ids, 1), 0);
    if n < 3 then raise exception 'santa: 3 to 40 people'; end if;
    if undone > 0 and coalesce((p_args->>'force')::boolean, false) is not true then raise exception 'santa: not everyone is done'; end if;
    for t in 1..600 loop
      perm := array(select x from unnest(ids) x order by random());
      ok := true; sc := 0;
      for i in 1..n loop
        if perm[i] = ids[i] then ok := false; exit; end if;
        rb := bud[array_position(ids, perm[i])];
        -- a child (no money) receiving from someone with no money gets no bought gift: avoid it hard
        if rb = 0 and bud[i] = 0 then sc := sc + 100; end if;
        -- a child receiving from a teen is fine but an adult is better
        if rb = 0 and bud[i] > 0 and bud[i] < e.cap then sc := sc + 5; end if;
        -- two people gifting each other is less of a surprise
        j := array_position(ids, perm[i]);
        if perm[j] = ids[i] then sc := sc + 1; end if;
      end loop;
      if ok and sc < bs then bs := sc; best := perm; end if;
      exit when bs = 0;
    end loop;
    if best is null then raise exception 'santa: no pairing'; end if;
    for i in 1..n loop
      update santa_people set recipient = best[i], budget = bud[i] where id = ids[i];
    end loop;
    update santa_events set draw_at = now() + interval '6 hours' where id = e.id;
  else
    raise exception 'santa: unknown action';
  end if;
  return santa_state(p_token, null, null, e.admin_key, null);
end $$;

revoke all on function public.santa_pin_ok(uuid, text) from public, anon, authenticated;
revoke all on function public.santa_state(text, uuid, text, text, text), public.santa_save(text, uuid, text, jsonb, text) from public;
grant execute on function public.santa_state(text, uuid, text, text, text), public.santa_save(text, uuid, text, jsonb, text) to anon, authenticated;
grant execute on function public.santa_admin(text, text, text, jsonb) to anon, authenticated;
