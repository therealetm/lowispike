-- The Studio's monthly price, set by the owner in the app (20 Dec 2026, Emmanuel: "make it so creator studio can be viewed but only
-- used by members who pay (let me set the price)"). Safe to run twice. Needs studio_lock_20261208.sql (public.studio_settings, live).
--
--  * public.studio_settings, row 'main', gets the price: price_cents (null = not set yet: the member function then shows Stripe's own
--    current price), currency (eur, usd, gbp, chf; the same four as the Creator School) and stripe_price (the Stripe price the member
--    function made for exactly that amount and currency; the checkout charges this one, so what the paywall shows is what is charged).
--  * studio_price(): everyone may read the amount and the currency (and whether the payment lock is open). Never the Stripe id.
--  * studio_price_set(): the owner only. The member function calls it with the owner's own session right after Stripe made the price;
--    nobody writes the table directly.

alter table public.studio_settings add column if not exists price_cents integer;
alter table public.studio_settings add column if not exists currency text not null default 'eur';
alter table public.studio_settings add column if not exists stripe_price text;
alter table public.studio_settings drop constraint if exists studio_settings_price_ok;
alter table public.studio_settings add constraint studio_settings_price_ok check (
  (price_cents is null or price_cents between 100 and 100000) and currency in ('eur', 'usd', 'gbp', 'chf')
  and (stripe_price is null or stripe_price ~ '^price_[A-Za-z0-9]{6,64}$'));
insert into public.studio_settings (id, open) values ('main', false) on conflict (id) do nothing;

create or replace function public.studio_price() returns jsonb language sql stable security definer set search_path = '' as $f$
  select coalesce((select jsonb_build_object('cents', s.price_cents, 'currency', s.currency, 'open', s.open)
    from public.studio_settings s where s.id = 'main'), jsonb_build_object('cents', null, 'currency', 'eur', 'open', false)) $f$;
revoke all on function public.studio_price() from public;
grant execute on function public.studio_price() to anon, authenticated, service_role;

create or replace function public.studio_price_set(p_cents integer, p_currency text, p_stripe_price text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $f$
declare c text := lower(coalesce(p_currency, ''));
begin
  if not public.is_app_owner() then raise exception 'owner only'; end if;
  if p_cents is null or p_cents < 100 or p_cents > 100000 then raise exception 'bad_price'; end if;
  if c not in ('eur', 'usd', 'gbp', 'chf') then raise exception 'bad_currency'; end if;
  if p_stripe_price is null or p_stripe_price !~ '^price_[A-Za-z0-9]{6,64}$' then raise exception 'bad_stripe_price'; end if;
  insert into public.studio_settings (id, open, price_cents, currency, stripe_price, updated_at) values ('main', false, p_cents, c, p_stripe_price, now())
    on conflict (id) do update set price_cents = excluded.price_cents, currency = excluded.currency, stripe_price = excluded.stripe_price, updated_at = excluded.updated_at;
  return public.studio_price();
end $f$;
revoke all on function public.studio_price_set(integer, text, text) from public, anon;
grant execute on function public.studio_price_set(integer, text, text) to authenticated;
