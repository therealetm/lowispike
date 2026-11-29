-- Tree of Life (29 Nov 2026, Emmanuel): a family + friends tree, and "last words" that stay locked until the person has passed away.
-- "If you're seeing this video, basically that means I'm dead. People don't do that. People should do that."
--
-- Release rule (proposed by the agent, from Emmanuel's idea):
--   * Only people the owner marked as keepers (app accounts in the owner's tree) can report the owner's passing.
--   * A report never opens anything at once. The owner is told (push + a banner in the app) and can tap "I'm still here",
--     which cancels every open report.
--   * One keeper's report: the last words open 7 days later if the owner did not answer.
--   * Two different keepers: they open 2 days after the second report (still a short window against a prank or a mistake).
--   * Opened words are readable only by the people in the owner's tree (app accounts), and per item only by the people it is for.
-- Nobody reads anything before that: the tables have no select policy for anyone but the owner, files sit in a private bucket
-- whose read policy asks the same release function. (The project's database admins could still technically read the rows.)

create table if not exists public.life_tree (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  person uuid references auth.users(id) on delete set null,
  name text not null check (char_length(btrim(name)) between 1 and 60),
  rel text not null check (rel in ('parent','child','sibling','partner','grandparent','grandchild','aunt_uncle','cousin','niece_nephew','other_family','friend')),
  born smallint check (born between 1600 and 2100),
  died smallint check (died between 1600 and 2100),
  photo text check (photo is null or char_length(photo) < 600),
  keeper boolean not null default false,
  created_at timestamptz not null default now(),
  check (not keeper or person is not null),
  check (person is null or person <> owner)
);
create unique index if not exists life_tree_owner_person on public.life_tree(owner, person) where person is not null;
create index if not exists life_tree_person on public.life_tree(person) where person is not null;
alter table public.life_tree enable row level security;
drop policy if exists life_tree_owner on public.life_tree;
create policy life_tree_owner on public.life_tree for all to authenticated using (owner = auth.uid()) with check (owner = auth.uid());

create table if not exists public.legacy_items (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null check (kind in ('wish','message','file')),
  qkey text check (qkey is null or qkey ~ '^[a-z_]{1,24}$'),
  title text check (title is null or char_length(title) <= 120),
  body text check (body is null or char_length(body) <= 20000),
  file_path text check (file_path is null or file_path like (owner::text || '/%')),
  file_name text check (file_name is null or char_length(file_name) <= 160),
  file_type text check (file_type is null or char_length(file_type) <= 100),
  file_size integer check (file_size is null or file_size between 0 and 52428800),
  to_all boolean not null default true,
  to_people uuid[] not null default '{}' check (cardinality(to_people) <= 50),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists legacy_items_wish on public.legacy_items(owner, qkey) where kind = 'wish';
alter table public.legacy_items enable row level security;
drop policy if exists legacy_items_owner on public.legacy_items;
create policy legacy_items_owner on public.legacy_items for all to authenticated using (owner = auth.uid()) with check (owner = auth.uid());

create table if not exists public.legacy_claims (
  id bigint generated always as identity primary key,
  owner uuid not null references auth.users(id) on delete cascade,
  claimer uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  cancelled_at timestamptz,
  cancelled_by text check (cancelled_by in ('owner','claimer'))
);
create index if not exists legacy_claims_open on public.legacy_claims(owner) where cancelled_at is null;
alter table public.legacy_claims enable row level security;
drop policy if exists legacy_claims_read on public.legacy_claims;
create policy legacy_claims_read on public.legacy_claims for select to authenticated using (owner = auth.uid() or claimer = auth.uid());
-- no insert / update / delete policy: only the functions below write here

-- when the owner's last words open (null = no open report)
create or replace function public.legacy_release_at(o uuid) returns timestamptz
language sql stable security definer set search_path = public as $$
  with c as (
    select claimer, min(created_at) at from legacy_claims
    where owner = o and cancelled_at is null
      and exists (select 1 from life_tree t where t.owner = o and t.person = legacy_claims.claimer and t.keeper)
    group by claimer order by 2
  ), r as (select at, row_number() over (order by at) n from c)
  select least(
    (select at from r where n = 1) + interval '7 days',
    (select at from r where n = 2) + interval '2 days')
$$;

create or replace function public.legacy_released(o uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.legacy_release_at(o) <= now(), false)
$$;

-- may the caller read this item of o (after release, in o's tree, and the item is for them)?
create or replace function public.legacy_can_read(o uuid, all_ boolean, ppl uuid[]) returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and public.legacy_released(o)
     and exists (select 1 from life_tree t where t.owner = o and t.person = auth.uid())
     and (all_ or auth.uid() = any(ppl))
$$;

-- a keeper reports the owner's passing (one open report per keeper)
create or replace function public.legacy_report(o uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'login'; end if;
  if not exists (select 1 from life_tree where owner = o and person = me and keeper) then raise exception 'not a keeper'; end if;
  if not exists (select 1 from legacy_claims where owner = o and claimer = me and cancelled_at is null) then
    insert into legacy_claims(owner, claimer) values (o, me);
  end if;
  return public.legacy_state(o);
end $$;

-- the keeper takes back their own report
create or replace function public.legacy_withdraw(o uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  update legacy_claims set cancelled_at = now(), cancelled_by = 'claimer' where owner = o and claimer = auth.uid() and cancelled_at is null;
  return public.legacy_state(o);
end $$;

-- the owner: "I'm still here" (cancels every open report)
create or replace function public.legacy_alive() returns integer
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  update legacy_claims set cancelled_at = now(), cancelled_by = 'owner' where owner = auth.uid() and cancelled_at is null;
  get diagnostics n = row_count; return n;
end $$;

-- what the owner or one of their keepers may know about the reports
create or replace function public.legacy_state(o uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select case when auth.uid() = o or exists (select 1 from life_tree where owner = o and person = auth.uid() and keeper) then
    jsonb_build_object(
      'open', (select count(distinct claimer) from legacy_claims where owner = o and cancelled_at is null),
      'mine', exists (select 1 from legacy_claims where owner = o and claimer = auth.uid() and cancelled_at is null),
      'first', (select min(created_at) from legacy_claims where owner = o and cancelled_at is null),
      'release_at', public.legacy_release_at(o),
      'released', public.legacy_released(o),
      'by', case when auth.uid() = o then (select coalesce(jsonb_agg(distinct coalesce(p.name, '?')), '[]'::jsonb) from legacy_claims c left join profiles p on p.id = c.claimer where c.owner = o and c.cancelled_at is null) else '[]'::jsonb end)
  else null end
$$;

-- the people whose keeper I am
create or replace function public.legacy_keepings() returns table(owner uuid, name text, avatar text, state jsonb)
language sql stable security definer set search_path = public as $$
  select t.owner, p.name, p.avatar, public.legacy_state(t.owner)
  from life_tree t left join profiles p on p.id = t.owner
  where t.person = auth.uid() and t.keeper
$$;

-- the words that have opened for me
create or replace function public.legacy_inbox() returns table(owner uuid, owner_name text, owner_avatar text, released_at timestamptz,
  id uuid, kind text, qkey text, title text, body text, file_path text, file_name text, file_type text, file_size integer, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select i.owner, p.name, p.avatar, public.legacy_release_at(i.owner), i.id, i.kind, i.qkey, i.title, i.body, i.file_path, i.file_name, i.file_type, i.file_size, i.created_at
  from legacy_items i left join profiles p on p.id = i.owner
  where i.owner in (select t.owner from life_tree t where t.person = auth.uid())
    and public.legacy_can_read(i.owner, i.to_all, i.to_people)
  order by i.owner, i.kind, i.created_at
$$;

-- names and photos of my tree's app accounts (the People list already shows them; this keeps the tree screen to one call)
create or replace function public.life_tree_people() returns table(id uuid, name text, avatar text, last_seen timestamptz)
language sql stable security definer set search_path = public as $$
  select p.id, p.name, p.avatar, p.last_seen from profiles p where p.id in (select person from life_tree where owner = auth.uid() and person is not null)
$$;

revoke all on function public.legacy_release_at(uuid), public.legacy_released(uuid), public.legacy_can_read(uuid, boolean, uuid[]) from public, anon;
grant execute on function public.legacy_release_at(uuid), public.legacy_released(uuid), public.legacy_can_read(uuid, boolean, uuid[]) to authenticated;
revoke all on function public.legacy_report(uuid), public.legacy_withdraw(uuid), public.legacy_alive(), public.legacy_state(uuid), public.legacy_keepings(), public.legacy_inbox(), public.life_tree_people() from public, anon;
grant execute on function public.legacy_report(uuid), public.legacy_withdraw(uuid), public.legacy_alive(), public.legacy_state(uuid), public.legacy_keepings(), public.legacy_inbox(), public.life_tree_people() to authenticated;

-- private bucket for videos, voice, photos and documents (50 MB a file)
insert into storage.buckets (id, name, public, file_size_limit) values ('legacy', 'legacy', false, 52428800)
  on conflict (id) do update set public = false, file_size_limit = 52428800;
drop policy if exists legacy_obj_write on storage.objects;
create policy legacy_obj_write on storage.objects for insert to authenticated with check (bucket_id = 'legacy' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists legacy_obj_update on storage.objects;
create policy legacy_obj_update on storage.objects for update to authenticated using (bucket_id = 'legacy' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists legacy_obj_delete on storage.objects;
create policy legacy_obj_delete on storage.objects for delete to authenticated using (bucket_id = 'legacy' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists legacy_obj_read on storage.objects;
create policy legacy_obj_read on storage.objects for select to authenticated using (bucket_id = 'legacy' and (
  (storage.foldername(name))[1] = auth.uid()::text
  or exists (select 1 from public.legacy_items i where i.file_path = storage.objects.name and public.legacy_can_read(i.owner, i.to_all, i.to_people))));

-- phone messages (supabase/functions/legacy-notify): once per report, owner reminders, one "words opened" push per tree member
alter table public.legacy_claims add column if not exists pushed_at timestamptz;
alter table public.legacy_claims add column if not exists remind_at timestamptz;
alter table public.legacy_claims add column if not exists release_pushed_at timestamptz;
select cron.unschedule('legacy-notify-tick') where exists (select 1 from cron.job where jobname = 'legacy-notify-tick');
select cron.schedule('legacy-notify-tick', '17 * * * *', $$select net.http_post(url := 'https://vnfwmifmsfecascwaody.supabase.co/functions/v1/legacy-notify', body := '{"a":"tick"}'::jsonb, headers := '{"Content-Type":"application/json"}'::jsonb)$$);
grant execute on function public.legacy_release_at(uuid) to service_role;
