-- 29 Nov 2026 (Emmanuel: "As an admin I should be able to approve & review these. Put it next to the feedback"): a review shows on the
-- website only after the owner approves it. Existing reviews (none yet) stay as they are.
alter table public.app_reviews add column if not exists approved boolean not null default false;
alter table public.app_reviews add column if not exists approved_at timestamptz;
create or replace function public.app_reviews_guard() returns trigger language plpgsql as $$
begin
  if not public.is_app_owner() then
    new.hidden := old.hidden;
    -- a person who changes their words or voice note goes back to waiting for approval
    if new.body is distinct from old.body or new.voice_url is distinct from old.voice_url or new.stars is distinct from old.stars then new.approved := false; new.approved_at := null;
    else new.approved := old.approved; new.approved_at := old.approved_at; end if;
  elsif new.approved and not coalesce(old.approved, false) then new.approved_at := now();
  end if;
  new.updated_at := now();
  return new;
end $$;
create or replace function public.app_reviews_guard_ins() returns trigger language plpgsql as $$
begin
  if not public.is_app_owner() then new.approved := false; new.approved_at := null; end if;
  return new;
end $$;
drop trigger if exists app_reviews_guard_ins on public.app_reviews;
create trigger app_reviews_guard_ins before insert on public.app_reviews for each row execute function public.app_reviews_guard_ins();
grant update (approved) on public.app_reviews to authenticated;   -- only passes the owner policy's check (the trigger resets it for others)
create or replace view public.app_reviews_public as
  select r.stars, r.body, r.voice_url, r.transcript, r.lang, r.created_at,
         coalesce(nullif(split_part(trim(p.name), ' ', 1), ''), 'LOWiSPIKE member') as name, p.avatar
  from public.app_reviews r join public.profiles p on p.id = r.user_id
  where r.approved and not r.hidden and coalesce(p.bot, false) = false and coalesce(p.test, false) = false;
grant select on public.app_reviews_public to anon, authenticated;
-- the owner's inbox: every review with the reviewer's name and picture
create or replace function public.app_reviews_inbox() returns table (user_id uuid, stars smallint, body text, voice_url text, transcript text, lang text, hidden boolean, approved boolean, created_at timestamptz, updated_at timestamptz, name text, avatar text)
language sql security definer set search_path = public as $$
  select r.user_id, r.stars, r.body, r.voice_url, r.transcript, r.lang, r.hidden, r.approved, r.created_at, r.updated_at, coalesce(nullif(trim(p.name), ''), '—'), p.avatar
  from public.app_reviews r left join public.profiles p on p.id = r.user_id
  where public.is_app_owner() order by r.approved asc, r.updated_at desc;
$$;
revoke all on function public.app_reviews_inbox() from public, anon;
grant execute on function public.app_reviews_inbox() to authenticated;
