-- 30 Nov 2026 (Emmanuel): one title per person (Mom, Dad, Sister ...), a person can be marked as passed away without a year, and two
-- family members can join their trees: when you add someone from LOWiSPIKE to your family tree they are asked; only when they say yes
-- do both of you see each other's tree (life_tree_joined). Either of you can undo it at any time (delete the link).
alter table public.life_tree drop constraint if exists life_tree_rel_check;
alter table public.life_tree add constraint life_tree_rel_check check (rel in ('mother','father','stepmother','stepfather','grandmother','grandfather','great_grandmother','great_grandfather','great_great_grandmother','great_great_grandfather','aunt','uncle','mother_in_law','father_in_law','wife','husband','partner','sister','brother','half_sister','half_brother','stepsister','stepbrother','cousin_f','cousin','sister_in_law','brother_in_law','daughter','son','stepdaughter','stepson','niece','nephew','daughter_in_law','son_in_law','granddaughter','grandson','great_granddaughter','great_grandson','other_family','friend','parent','child','sibling','grandparent','grandchild','great_grandparent','great_great_grandparent','great_grandchild','aunt_uncle','niece_nephew'));
alter table public.life_tree add column if not exists gone boolean not null default false;

create table if not exists public.life_tree_links (
  a uuid not null references auth.users(id) on delete cascade,   -- who asked (added b to their tree)
  b uuid not null references auth.users(id) on delete cascade,   -- who is asked
  status text not null default 'asked' check (status in ('asked','joined','declined')),
  created_at timestamptz not null default now(),
  answered_at timestamptz,
  primary key (a, b),
  check (a <> b)
);
alter table public.life_tree_links enable row level security;
drop policy if exists ltl_read on public.life_tree_links;
create policy ltl_read on public.life_tree_links for select to authenticated using (auth.uid() in (a, b));
drop policy if exists ltl_ask on public.life_tree_links;
-- you may only ask someone who is in your own family tree
create policy ltl_ask on public.life_tree_links for insert to authenticated with check (
  a = auth.uid() and status = 'asked'
  and exists (select 1 from public.life_tree t where t.owner = auth.uid() and t.person = b and t.rel <> 'friend'));
drop policy if exists ltl_undo on public.life_tree_links;
create policy ltl_undo on public.life_tree_links for delete to authenticated using (auth.uid() in (a, b));

-- the asked person answers (yes / no); nobody else can change a link
create or replace function public.life_tree_answer(asker uuid, yes boolean) returns text
language plpgsql security definer set search_path = public as $$
begin
  update life_tree_links set status = case when yes then 'joined' else 'declined' end, answered_at = now()
   where a = asker and b = auth.uid() and status = 'asked';
  if not found then raise exception 'no question'; end if;
  return case when yes then 'joined' else 'declined' end;
end $$;
revoke all on function public.life_tree_answer(uuid, boolean) from public, anon;
grant execute on function public.life_tree_answer(uuid, boolean) to authenticated;

-- open questions for me, with the asker's name and picture and how they called me
create or replace function public.life_tree_asks() returns table (asker uuid, name text, avatar text, rel text, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select l.a, coalesce(p.name, ''), coalesce(p.avatar, ''), t.rel, l.created_at
    from life_tree_links l
    left join life_tree t on t.owner = l.a and t.person = l.b
    left join profiles p on p.id = l.a
   where l.b = auth.uid() and l.status = 'asked'
$$;
revoke all on function public.life_tree_asks() from public, anon;
grant execute on function public.life_tree_asks() to authenticated;

-- the trees of everyone I joined with (both ways), never their keepers or last words
create or replace function public.life_tree_joined() returns table (via uuid, id uuid, person uuid, name text, rel text, born smallint, died smallint, gone boolean, photo text)
language sql stable security definer set search_path = public as $$
  select t.owner, t.id, t.person, t.name, t.rel, t.born, t.died, t.gone, t.photo
    from life_tree_links l
    join life_tree t on t.owner = case when l.a = auth.uid() then l.b else l.a end
   where l.status = 'joined' and auth.uid() in (l.a, l.b) and t.rel <> 'friend'
$$;
revoke all on function public.life_tree_joined() from public, anon;
grant execute on function public.life_tree_joined() to authenticated;

-- pictures and names for the app people in my tree, in the trees I joined, and of whoever asked me
create or replace function public.life_tree_people() returns table(id uuid, name text, avatar text, last_seen timestamptz)
language sql stable security definer set search_path = public as $$
  select p.id, p.name, p.avatar, p.last_seen from profiles p where p.id in (
    select person from life_tree where owner = auth.uid() and person is not null
    union select j.person from life_tree_joined() j where j.person is not null
    union select j.via from life_tree_joined() j)
$$;
alter table public.life_tree_links add column if not exists pushed_at timestamptz;
