-- 9 Dec 2026, security and scale review (TICKETS.md LS-SECURITY-2026-12). Safe to run twice; changes no data.
--
-- 1. Rights nobody uses through the API. Supabase grants every right on a new public table to anon and authenticated; row level
--    security covers select/insert/update/delete, but TRUNCATE ignores it. No app path uses truncate, triggers or references
--    from a browser, so those three are taken back everywhere, now and for tables made later.
revoke truncate, trigger, references on all tables in schema public from anon, authenticated;
alter default privileges in schema public revoke truncate, trigger, references on tables from anon, authenticated;

-- 2. Indexes on the columns that name a person (found without one by the read-only look of 9 Dec 2026). Deleting an account
--    and the "own rows" policies look rows up by these columns; without an index every such look reads the whole table,
--    which is fine at 200 messages and breaks at 10,000 people. Only made where the table and column exist.
do $$
declare r record;
begin
  for r in select * from (values
    ('messages','user_id'), ('posts','user_id'), ('post_likes','user_id'), ('reactions','user_id'), ('products','caught_by'),
    ('product_catches','user_id'), ('product_deals','user_id'), ('product_reports','user_id'), ('credit_purchases','uid'),
    ('n1_energy_log','to_uid'), ('user_rooms','owner_id'), ('app_feedback','user_id'), ('life_tree_links','b'), ('ai_jobs','uid'),
    ('legacy_claims','claimer'), ('vip_messages','user_id'), ('mentoring_requests','user_id'), ('community_kicks','kicked_by')
  ) as v(t, c) loop
    if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = r.t and column_name = r.c) then
      execute format('create index if not exists %I on public.%I (%I)', r.t || '_' || r.c || '_idx', r.t, r.c);
    end if;
  end loop;
end $$;

-- 3. App reviews: a member who changes anything of an approved review (also its transcript or language, which the website shows
--    when there are no words) goes back to waiting for the owner. Before, only words, stars and the voice note did.
create or replace function public.app_reviews_guard() returns trigger language plpgsql as $$
begin
  if not public.is_app_owner() then
    if new.body is distinct from old.body or new.voice_url is distinct from old.voice_url or new.stars is distinct from old.stars
       or new.transcript is distinct from old.transcript or new.lang is distinct from old.lang then
      new.approved := false; new.approved_at := null; new.hidden := false;
    else new.approved := old.approved; new.approved_at := old.approved_at; new.hidden := old.hidden; end if;
  elsif new.approved and not coalesce(old.approved, false) then new.approved_at := now();
  end if;
  new.updated_at := now();
  return new;
end $$;

-- 4. World notes: the server sets the time, the seen mark and the sender's name. A note's created_at could be sent from the phone,
--    so back-dated notes slipped past the 30-a-day count; the name was any text the phone sent. The name is now the sender's
--    Community name (profiles.name), or what the phone sent when they have none yet.
create or replace function public.world_notes_stamp() returns trigger language plpgsql security definer set search_path = '' as $$
declare n text;
begin
  select left(btrim(p.name), 40) into n from public.profiles p where p.id = new.from_uid;
  new.from_name := coalesce(nullif(n, ''), left(coalesce(new.from_name, ''), 40));
  new.created_at := now();
  new.seen_at := null;
  return new;
end $$;
revoke all on function public.world_notes_stamp() from public, anon, authenticated;
drop trigger if exists world_notes_stamp on public.world_notes;
create trigger world_notes_stamp before insert on public.world_notes for each row execute function public.world_notes_stamp();
