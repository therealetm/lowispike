-- 7 Dec 2026 (Emmanuel: "Secret Santa, LOWiSPIKE Edition" in Circle): family Secret Santa events.
-- Tables are closed (RLS on, no policies, no grants). Everything goes through the functions below:
-- the event link token opens one event, the admin key (or the signed-in creator) runs admin actions,
-- a person key (made on first save, kept on that phone) opens that person's wishes and, after the reveal, only their own pairing.
create table if not exists public.santa_events(
  id uuid primary key default gen_random_uuid(),
  token text unique not null,
  admin_key text not null,
  owner uuid,
  title text not null default 'Secret Santa',
  cap int not null default 50,
  draw_at timestamptz,
  created_at timestamptz not null default now()
);
create table if not exists public.santa_people(
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.santa_events(id) on delete cascade,
  pos int not null default 0,
  name text not null,
  age int not null default 30,
  wishes jsonb not null default '[]'::jsonb,
  person_key text,
  submitted_at timestamptz,
  recipient uuid,
  budget int
);
create index if not exists santa_people_ev on public.santa_people(event_id);
create index if not exists santa_events_owner on public.santa_events(owner);
alter table public.santa_events enable row level security;
alter table public.santa_people enable row level security;
revoke all on public.santa_events from anon, authenticated;
revoke all on public.santa_people from anon, authenticated;

create or replace function public.santa_budget(p_age int, p_cap int) returns int language sql immutable as $$
  select case when p_age < 12 then 0 when p_age < 18 then least(p_cap, round(p_cap * 0.3)::int) else p_cap end $$;

create or replace function public.santa_rand() returns text language sql volatile as $$
  select replace(gen_random_uuid()::text, '-', '') $$;

create or replace function public.santa_state(p_token text, p_person uuid default null, p_key text default null, p_admin text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare e santa_events; me santa_people; r santa_people; adm boolean; rev boolean; out jsonb;
begin
  select * into e from santa_events where token = p_token;
  if not found then raise exception 'santa: no event'; end if;
  adm := (p_admin is not null and p_admin = e.admin_key) or (e.owner is not null and e.owner = auth.uid());
  rev := e.draw_at is not null and e.draw_at <= now();
  out := jsonb_build_object('title', e.title, 'cap', e.cap, 'draw_at', e.draw_at, 'now', now(), 'revealed', rev, 'admin', adm,
    'people', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'age', p.age, 'done', p.submitted_at is not null,
       'n', jsonb_array_length(p.wishes), 'claimed', p.person_key is not null) order by p.pos, p.name) from santa_people p where p.event_id = e.id), '[]'::jsonb));
  if p_person is not null then
    select * into me from santa_people where id = p_person and event_id = e.id;
    if found and (me.person_key is null or me.person_key = p_key) then
      out := out || jsonb_build_object('me', jsonb_build_object('id', me.id, 'wishes', me.wishes, 'budget', santa_budget(me.age, e.cap), 'claimed', me.person_key is not null));
      if rev and me.person_key is not null and me.recipient is not null then
        select * into r from santa_people where id = me.recipient;
        out := out || jsonb_build_object('gift', jsonb_build_object('name', r.name, 'age', r.age, 'wishes', r.wishes, 'budget', coalesce(me.budget, santa_budget(me.age, e.cap))));
      end if;
    end if;
  end if;
  if adm then out := out || jsonb_build_object('admin_key', e.admin_key); end if;
  return out;
end $$;

create or replace function public.santa_create(p_title text, p_cap int, p_people jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare e santa_events; x jsonb; i int := 0; nm text;
begin
  if jsonb_typeof(p_people) <> 'array' or jsonb_array_length(p_people) < 3 or jsonb_array_length(p_people) > 40 then raise exception 'santa: 3 to 40 people'; end if;
  insert into santa_events(token, admin_key, owner, title, cap)
    values (substr(santa_rand(), 1, 20), santa_rand(), auth.uid(), left(coalesce(nullif(trim(p_title), ''), 'Secret Santa'), 60), greatest(0, least(1000, coalesce(p_cap, 50))))
    returning * into e;
  for x in select * from jsonb_array_elements(p_people) loop
    nm := left(trim(coalesce(x->>'name', '')), 40);
    if nm <> '' then
      insert into santa_people(event_id, pos, name, age) values (e.id, i, nm, greatest(0, least(120, coalesce((x->>'age')::int, 30))));
      i := i + 1;
    end if;
  end loop;
  if i < 3 then raise exception 'santa: 3 to 40 people'; end if;
  return jsonb_build_object('token', e.token, 'admin_key', e.admin_key);
end $$;

create or replace function public.santa_save(p_token text, p_person uuid, p_key text, p_wishes jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare e santa_events; p santa_people; w jsonb := '[]'::jsonb; x jsonb; k text; t text; u text;
begin
  select * into e from santa_events where token = p_token;
  if not found then raise exception 'santa: no event'; end if;
  select * into p from santa_people where id = p_person and event_id = e.id;
  if not found then raise exception 'santa: no person'; end if;
  if p.person_key is not null and p.person_key is distinct from p_key then raise exception 'santa: claimed'; end if;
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
begin
  select * into e from santa_events where token = p_token;
  if not found then raise exception 'santa: no event'; end if;
  if not ((p_admin is not null and p_admin = e.admin_key) or (e.owner is not null and e.owner = auth.uid())) then raise exception 'santa: not admin'; end if;
  if p_action = 'unlock' then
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
  return santa_state(p_token, null, null, e.admin_key);
end $$;

create or replace function public.santa_mine()
returns jsonb language sql security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('token', e.token, 'admin_key', e.admin_key, 'title', e.title) order by e.created_at desc), '[]'::jsonb)
  from santa_events e where auth.uid() is not null and e.owner = auth.uid() $$;

revoke all on function public.santa_state(text, uuid, text, text), public.santa_create(text, int, jsonb), public.santa_save(text, uuid, text, jsonb),
  public.santa_admin(text, text, text, jsonb), public.santa_mine(), public.santa_rand(), public.santa_budget(int, int) from public;
grant execute on function public.santa_state(text, uuid, text, text), public.santa_create(text, int, jsonb), public.santa_save(text, uuid, text, jsonb),
  public.santa_admin(text, text, text, jsonb), public.santa_mine() to anon, authenticated;
