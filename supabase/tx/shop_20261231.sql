-- The shop, the sellers and what they are owed (31 Dec 2026, Emmanuel: "the app itself becomes the shop, the affiliate system and the
-- payout tracker"). One product: 'muse-diary' ("Mach Videos wie meine"), US$49, a PDF and a starter prompt.
--  * Everything is closed; only the function `shop` (service role) reads and writes. It asks Stripe whether a sale is paid.
--  * A sale stands once: its key is the Stripe checkout session.
--  * The share of a sale is fixed when the sale comes in, from what the seller had sold BEFORE it: under 10 sales 10%, from 10: 15%,
--    from 50: 25%, from 150: 45%. So a new share starts with the next sale after the milestone.
--  * start_sales is the number the owner enters by hand for sales made elsewhere. It counts for the share, never for the month's fee.
--  * Two sales in one month (Berlin time) take that month's membership fee away (public.shop_waivers).
--  * Payouts are written down by hand (method 'hand'); another method can be added later without changing the sums.
-- Safe to run twice.
create table if not exists public.shop_products (
  id text primary key, price_cents integer not null check (price_cents between 100 and 100000), currency text not null check (currency in ('eur', 'usd', 'gbp', 'chf'))
);
insert into public.shop_products (id, price_cents, currency) values ('muse-diary', 4900, 'usd') on conflict (id) do nothing;
create table if not exists public.shop_files (
  product text not null references public.shop_products(id), kind text not null check (kind in ('pdf', 'prompt', 'video')),
  path text not null, name text not null default '', at timestamptz not null default now(), primary key (product, kind)
);
create table if not exists public.shop_sellers (
  uid uuid primary key references auth.users(id) on delete cascade,
  code text not null unique check (code ~ '^[a-z0-9]{8}$'),
  start_sales integer not null default 0 check (start_sales between 0 and 100000),
  created_at timestamptz not null default now()
);
create table if not exists public.shop_sales (
  id text primary key,                     -- the Stripe checkout session
  product text not null references public.shop_products(id),
  buyer uuid references auth.users(id) on delete set null,
  seller uuid references auth.users(id) on delete set null,
  amount_cents integer not null, currency text not null,
  rate integer not null default 0, commission_cents integer not null default 0,
  intent text, at timestamptz not null default now(), refunded_at timestamptz
);
create index if not exists shop_sales_seller on public.shop_sales (seller, at desc);
create index if not exists shop_sales_buyer on public.shop_sales (buyer);
create table if not exists public.shop_payouts (
  id uuid primary key default gen_random_uuid(), seller uuid references auth.users(id) on delete set null,
  cents integer not null check (cents > 0), currency text not null default 'usd', method text not null default 'hand', ref text not null default '', at timestamptz not null default now()
);
create table if not exists public.shop_waivers (
  uid uuid not null references auth.users(id) on delete cascade, month date not null,
  credit_cents integer not null, currency text not null, at timestamptz not null default now(), primary key (uid, month)
);
alter table public.shop_products enable row level security; alter table public.shop_files enable row level security; alter table public.shop_sellers enable row level security;
alter table public.shop_sales enable row level security; alter table public.shop_payouts enable row level security; alter table public.shop_waivers enable row level security;
revoke all on public.shop_products, public.shop_files, public.shop_sellers, public.shop_sales, public.shop_payouts, public.shop_waivers from public, anon, authenticated;
grant select, insert, update, delete on public.shop_products, public.shop_files, public.shop_sellers, public.shop_sales, public.shop_payouts, public.shop_waivers to service_role;
insert into storage.buckets (id, name, public) values ('shop', 'shop', false) on conflict (id) do nothing;

create or replace function public.shop_rate(p_sold integer) returns integer language sql immutable set search_path = '' as $f$
  select case when p_sold >= 150 then 45 when p_sold >= 50 then 25 when p_sold >= 10 then 15 else 10 end $f$;
create or replace function public.shop_month(p_at timestamptz) returns date language sql immutable set search_path = '' as $f$
  select date_trunc('month', p_at at time zone 'Europe/Berlin')::date $f$;
create or replace function public.shop_sold(p_uid uuid) returns integer language sql stable security definer set search_path = '' as $f$
  select coalesce((select s.start_sales from public.shop_sellers s where s.uid = p_uid), 0) + (select count(*)::integer from public.shop_sales x where x.seller = p_uid and x.refunded_at is null) $f$;
create or replace function public.shop_month_sales(p_uid uuid) returns integer language sql stable security definer set search_path = '' as $f$
  select count(*)::integer from public.shop_sales x where x.seller = p_uid and x.refunded_at is null and public.shop_month(x.at) = public.shop_month(now()) $f$;

-- the personal link: made the first time it is asked for
create or replace function public.shop_seller(p_uid uuid) returns text language plpgsql volatile security definer set search_path = '' as $f$
declare c text;
begin
  for i in 1..6 loop
    select s.code into c from public.shop_sellers s where s.uid = p_uid; if c is not null then return c; end if;
    insert into public.shop_sellers (uid, code) values (p_uid, substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)) on conflict do nothing;
  end loop;
  raise exception 'no code';
end $f$;

-- a paid checkout, once. Buying through the own link is no sale of one's own.
create or replace function public.shop_sale_apply(p_session text, p_product text, p_buyer uuid, p_seller uuid, p_amount integer, p_currency text, p_intent text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $f$
declare s uuid; r integer := 0; n integer := 0;
begin
  if p_seller is not null and p_seller is distinct from p_buyer then
    select x.uid into s from public.shop_sellers x where x.uid = p_seller for update;   /* one sale of a seller after the other */
  end if;
  if not exists (select 1 from public.shop_sales where id = p_session) then
    if s is not null then r := public.shop_rate(public.shop_sold(s)); end if;
    insert into public.shop_sales (id, product, buyer, seller, amount_cents, currency, rate, commission_cents, intent)
      values (p_session, p_product, (select u.id from auth.users u where u.id = p_buyer), s, p_amount, p_currency, r, round(p_amount * r / 100.0)::integer, p_intent) on conflict (id) do nothing;
    get diagnostics n = row_count;
  end if;
  return (select jsonb_build_object('new', n > 0, 'buyer', x.buyer, 'seller', x.seller, 'month', case when x.seller is null then 0 else public.shop_month_sales(x.seller) end) from public.shop_sales x where x.id = p_session);
end $f$;
-- money given back: the sale stops counting. By its session or its Stripe payment.
create or replace function public.shop_sale_undo(p_key text) returns boolean language plpgsql volatile security definer set search_path = '' as $f$
begin
  update public.shop_sales set refunded_at = now() where refunded_at is null and p_key <> '' and (id = p_key or intent = p_key);
  return found;
end $f$;
create or replace function public.shop_owned(p_uid uuid) returns boolean language sql stable security definer set search_path = '' as $f$
  select exists (select 1 from public.shop_sales x where x.buyer = p_uid and x.refunded_at is null) $f$;

create or replace function public.shop_sums(p_uid uuid) returns jsonb language sql stable security definer set search_path = '' as $f$
  select jsonb_build_object('start', coalesce((select s.start_sales from public.shop_sellers s where s.uid = p_uid), 0), 'sold', public.shop_sold(p_uid), 'rate', public.shop_rate(public.shop_sold(p_uid)),
    'month', public.shop_month_sales(p_uid), 'waived', public.shop_month_sales(p_uid) >= 2,
    'credit', (select jsonb_build_object('cents', w.credit_cents, 'currency', w.currency) from public.shop_waivers w where w.uid = p_uid and w.month = public.shop_month(now())),
    'earned', coalesce((select sum(x.commission_cents) from public.shop_sales x where x.seller = p_uid and x.refunded_at is null), 0),
    'paid', coalesce((select sum(o.cents) from public.shop_payouts o where o.seller = p_uid), 0)) $f$;
-- a buyer has a link at once, everybody else when they ask for one (p_make), so the owner's list holds sellers, not visitors
create or replace function public.shop_me(p_uid uuid, p_make boolean default false) returns jsonb language plpgsql volatile security definer set search_path = '' as $f$
declare c text := (select s.code from public.shop_sellers s where s.uid = p_uid);
begin
  if c is null and (p_make or public.shop_owned(p_uid)) then c := public.shop_seller(p_uid); end if;
  return public.shop_sums(p_uid) || jsonb_build_object('code', c, 'owned', public.shop_owned(p_uid), 'sales', coalesce((select jsonb_agg(jsonb_build_object('at', q.at, 'cents', q.amount_cents, 'rate', q.rate, 'commission', q.commission_cents, 'refunded', q.refunded_at is not null) order by q.at desc)
    from (select * from public.shop_sales x where x.seller = p_uid order by x.at desc limit 30) q), '[]'::jsonb));
end $f$;
create or replace function public.shop_overview() returns jsonb language sql stable security definer set search_path = '' as $f$
  select jsonb_build_object('sellers', coalesce((select jsonb_agg(public.shop_sums(s.uid) || jsonb_build_object('uid', s.uid, 'code', s.code, 'name', coalesce(p.name, ''),
      'sales', coalesce((select jsonb_agg(jsonb_build_object('id', q.id, 'at', q.at, 'cents', q.amount_cents, 'rate', q.rate, 'commission', q.commission_cents, 'refunded', q.refunded_at is not null) order by q.at desc)
        from (select * from public.shop_sales x where x.seller = s.uid order by x.at desc limit 50) q), '[]'::jsonb))
      order by public.shop_sold(s.uid) desc, s.created_at) from public.shop_sellers s left join public.profiles p on p.id = s.uid), '[]'::jsonb),
    'all', (select count(*) from public.shop_sales x where x.refunded_at is null), 'cents', (select coalesce(sum(x.amount_cents), 0) from public.shop_sales x where x.refunded_at is null)) $f$;
create or replace function public.shop_start_set(p_uid uuid, p_n integer) returns boolean language plpgsql volatile security definer set search_path = '' as $f$
begin
  if p_n is null or p_n < 0 or p_n > 100000 then return false; end if;
  perform public.shop_seller(p_uid);
  update public.shop_sellers set start_sales = p_n where uid = p_uid; return found;
end $f$;
-- never more than what is owed, so a second tap pays nothing twice
create or replace function public.shop_payout_add(p_uid uuid, p_cents integer) returns boolean language plpgsql volatile security definer set search_path = '' as $f$
declare j jsonb;
begin
  perform 1 from public.shop_sellers s where s.uid = p_uid for update;
  j := public.shop_sums(p_uid);
  if coalesce(p_cents, 0) < 1 or p_cents > (j ->> 'earned')::integer - (j ->> 'paid')::integer then return false; end if;
  insert into public.shop_payouts (seller, cents) values (p_uid, p_cents); return true;
end $f$;
create or replace function public.shop_waiver_add(p_uid uuid, p_cents integer, p_currency text) returns boolean language plpgsql volatile security definer set search_path = '' as $f$
begin
  insert into public.shop_waivers (uid, month, credit_cents, currency) values (p_uid, public.shop_month(now()), p_cents, p_currency) on conflict do nothing; return found;
end $f$;
do $$ declare f regprocedure; begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname in
    ('shop_rate','shop_month','shop_sold','shop_month_sales','shop_seller','shop_sale_apply','shop_sale_undo','shop_owned','shop_sums','shop_me','shop_overview','shop_start_set','shop_payout_add','shop_waiver_add') loop
    execute 'revoke all on function ' || f || ' from public, anon, authenticated'; execute 'grant execute on function ' || f || ' to service_role';
  end loop;
end $$;
select 'shop ok' as done, (select price_cents from public.shop_products where id = 'muse-diary') as price_cents, (select count(*) from public.shop_files) as files, (select public from storage.buckets where id = 'shop') as bucket_public;
