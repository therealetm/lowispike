-- Creator School (20 Dec 2026, Emmanuel: "I want to sell the concept of make yourself your own everyday app ... your own video
-- school ... ever growing ... Maybe it should be a one-time purchase ... you buy it once and you own the keys forever to
-- everything." / "Creator Studio is for content creation. Creator School is for money making.").
-- Safe to run twice. Needs public.is_app_owner() (owner_admin_20261018.sql, live).
--
--  * public.school_settings, one row 'main': the price of the keys (cents, currency), the price it will cost later (shown beside
--    the founding price; null = not shown) and selling (false until the owner opens the sale in the app). The price lives here
--    and nowhere else: the app and the checkout read this row.
--  * public.school_lessons: the owner's lessons in order (pos). A lesson belongs to a module (a plain title), has a title, a short
--    text, a video link, a length in seconds and up to 12 "do this now" steps. Nobody reads or writes this table directly: the
--    video links of locked lessons must never reach someone who has not bought. supabase/functions/school answers with the
--    service role and hands out the first lesson to everyone, the rest to people with access and the owner.
--  * public.school_access: who holds the keys, one row per person, for good (no end date). how = 'paid' (written once per Stripe
--    checkout session by school_paid_apply, called by stripe-webhook and by the school function's "confirm") or 'gift' (the
--    owner's "Give access"). A person may read their own row and nothing else; nobody writes it from the app.

create table if not exists public.school_settings (
  id text primary key,
  price_cents integer not null default 49900 check (price_cents between 100 and 10000000),
  currency text not null default 'eur' check (currency in ('eur', 'usd', 'gbp', 'chf')),
  later_cents integer default 99900 check (later_cents is null or later_cents between 100 and 10000000),
  selling boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.school_settings enable row level security;
revoke all on public.school_settings from public, anon, authenticated;
insert into public.school_settings (id) values ('main') on conflict (id) do nothing;

create table if not exists public.school_lessons (
  id uuid primary key default gen_random_uuid(),
  pos integer not null default 0,
  module text not null default '' check (char_length(module) <= 80),
  title text not null check (char_length(title) between 1 and 120),
  body text not null default '' check (char_length(body) <= 4000),
  video text not null default '' check (video = '' or (video ~ '^https://' and char_length(video) <= 500)),
  secs integer not null default 0 check (secs between 0 and 86400),
  steps jsonb not null default '[]'::jsonb check (jsonb_typeof(steps) = 'array' and jsonb_array_length(steps) <= 12),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists school_lessons_pos on public.school_lessons (pos, created_at);
alter table public.school_lessons enable row level security;
revoke all on public.school_lessons from public, anon, authenticated;

create table if not exists public.school_access (
  user_id uuid primary key references auth.users (id) on delete cascade,
  how text not null check (how in ('paid', 'gift')),
  session text unique,
  amount integer,
  currency text,
  created_at timestamptz not null default now()
);
alter table public.school_access enable row level security;
revoke all on public.school_access from public, anon, authenticated;
grant select on public.school_access to authenticated;
drop policy if exists school_access_own on public.school_access;
create policy school_access_own on public.school_access for select to authenticated using (user_id = (select auth.uid()));

-- a paid checkout gives the keys, once per session; a gift that was there before becomes 'paid' (so taking gifts back never
-- takes away what someone bought). Returns true when the person holds the keys afterwards.
create or replace function public.school_paid_apply(p_session text, p_uid uuid, p_amount integer, p_currency text) returns boolean
language plpgsql volatile security definer set search_path = '' as $f$
begin
  if p_session is null or p_session = '' or p_uid is null then return false; end if;
  if exists (select 1 from public.school_access a where a.session = p_session) then return true; end if;
  if not exists (select 1 from auth.users u where u.id = p_uid) then return false; end if;
  insert into public.school_access (user_id, how, session, amount, currency) values (p_uid, 'paid', p_session, p_amount, p_currency)
    on conflict (user_id) do update set how = 'paid', session = coalesce(public.school_access.session, excluded.session),
      amount = coalesce(public.school_access.amount, excluded.amount), currency = coalesce(public.school_access.currency, excluded.currency);
  return true;
end $f$;
revoke all on function public.school_paid_apply(text, uuid, integer, text) from public, anon, authenticated;
grant execute on function public.school_paid_apply(text, uuid, integer, text) to service_role;

-- the owner's order of the lessons: the ids in the order they should show
create or replace function public.school_lessons_order(p_ids uuid[]) returns integer
language plpgsql volatile security definer set search_path = '' as $f$
declare n integer;
begin
  update public.school_lessons l set pos = o.ord::integer
    from unnest(p_ids) with ordinality as o(id, ord) where l.id = o.id;
  get diagnostics n = row_count;
  return n;
end $f$;
revoke all on function public.school_lessons_order(uuid[]) from public, anon, authenticated;
grant execute on function public.school_lessons_order(uuid[]) to service_role;
