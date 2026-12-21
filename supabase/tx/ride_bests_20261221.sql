-- 21 Dec 2026, the stream ride's board for everyone (ride-board.js). The owner: "why isn't my highest score in the board. Everyone
-- should see who's on the highest score. No one goes on twice tho, just always your highest."
-- One row per member: their best score. Signed-in members read the board; nobody writes the table directly. A score goes in through
-- ride_best_put(), which only ever raises a member's own row. Scores are what each phone says (a game, not a ranking that pays
-- anything): no XP. Safe to run twice.
create table if not exists public.ride_bests (
  uid uuid primary key references auth.users(id) on delete cascade,
  name text not null default '',
  score integer not null,
  stars smallint not null default 0,
  secs real not null default 0,
  at timestamptz not null default now(),
  constraint ride_bests_score check (score between 0 and 10000000),
  constraint ride_bests_stars check (stars between 0 and 3)
);
create index if not exists ride_bests_top on public.ride_bests (score desc, at asc);
alter table public.ride_bests enable row level security;
revoke all on public.ride_bests from public, anon, authenticated;
grant select on public.ride_bests to authenticated;
drop policy if exists "ride bests read" on public.ride_bests;
create policy "ride bests read" on public.ride_bests for select to authenticated using (true);

create or replace function public.ride_best_put(p_score integer, p_stars integer, p_time real, p_name text)
returns integer language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_best integer;
begin
  if v_uid is null then raise exception 'signin'; end if;
  if p_score is null or p_score < 0 or p_score > 10000000 then raise exception 'score'; end if;
  insert into public.ride_bests as b (uid, name, score, stars, secs)
  values (v_uid, left(btrim(coalesce(p_name, '')), 40), p_score, greatest(0, least(3, coalesce(p_stars, 0))), greatest(0, least(36000, coalesce(p_time, 0))))
  on conflict (uid) do update set
    name = case when excluded.name <> '' then excluded.name else b.name end,
    stars = case when excluded.score > b.score then excluded.stars else b.stars end,
    secs = case when excluded.score > b.score then excluded.secs else b.secs end,
    at = case when excluded.score > b.score then now() else b.at end,
    score = greatest(b.score, excluded.score)
  returning b.score into v_best;
  return v_best;
end $$;
revoke all on function public.ride_best_put(integer, integer, real, text) from public, anon;
grant execute on function public.ride_best_put(integer, integer, real, text) to authenticated;
