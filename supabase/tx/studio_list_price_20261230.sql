-- The list price over the member price (30 Dec 2026, night, Emmanuel): the real price is EUR 299, members pay EUR 277.
-- The list price is display only (it is struck through on the pay page); what is charged is always price_cents.
-- Safe to run twice. Needs studio_price_20261220.sql (public.studio_settings, studio_price(), live).

alter table public.studio_settings add column if not exists list_cents integer;
alter table public.studio_settings drop constraint if exists studio_settings_list_ok;
alter table public.studio_settings add constraint studio_settings_list_ok check (list_cents is null or list_cents between 100 and 100000);

create or replace function public.studio_price() returns jsonb language sql stable security definer set search_path = '' as $f$
  select coalesce((select jsonb_build_object('cents', s.price_cents, 'currency', s.currency, 'open', s.open, 'list', s.list_cents)
    from public.studio_settings s where s.id = 'main'), jsonb_build_object('cents', null, 'currency', 'eur', 'open', false, 'list', null)) $f$;
revoke all on function public.studio_price() from public;
grant execute on function public.studio_price() to anon, authenticated, service_role;

create or replace function public.studio_list_set(p_list integer) returns jsonb
language plpgsql volatile security definer set search_path = '' as $f$
begin
  if not public.is_app_owner() then raise exception 'owner only'; end if;
  if p_list is not null and (p_list < 100 or p_list > 100000) then raise exception 'bad list price'; end if;
  update public.studio_settings set list_cents = p_list where id = 'main';
  return jsonb_build_object('ok', true, 'list', p_list);
end $f$;
revoke all on function public.studio_list_set(integer) from public;
grant execute on function public.studio_list_set(integer) to authenticated, service_role;
