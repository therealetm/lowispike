-- The owner's invite code for the assistant (2 Jan 2027, DECISIONS.md "The invite code is on the front page").
-- invite_get(): what the app shows, for everybody. invite_set(): the owner only. invite_tap(): one tap, counted per code, kind and day: no
-- person, no phone, no address is stored (the phone itself remembers that it told it once). invite_count(): the sums, the owner only.
-- Safe to run twice: the code the owner has set since is never overwritten.
create table if not exists public.invite_code (
  id text primary key default 'main' check (id = 'main'),
  code text not null check (code ~ '^[A-Z0-9]{4,16}$'),
  url text not null check (url ~* '^https://[a-z0-9.-]+\.[a-z]{2,}(/[a-z0-9_./?=&%-]*)?$' and length(url) <= 200),
  gift boolean not null default true,
  changed_at timestamptz not null default now()
);
create table if not exists public.invite_taps (
  code text not null, kind text not null check (kind in ('copy', 'open', 'have')), day date not null default current_date, n integer not null default 0,
  primary key (code, kind, day)
);
alter table public.invite_code enable row level security;
alter table public.invite_taps enable row level security;
revoke all on public.invite_code, public.invite_taps from public, anon, authenticated;
insert into public.invite_code (id, code, url) values ('main', 'W73XF8', 'https://muse.ai/join') on conflict (id) do nothing;

create or replace function public.invite_get() returns jsonb language sql stable security definer set search_path = '' as $f$
  select jsonb_build_object('code', c.code, 'url', c.url, 'gift', c.gift) from public.invite_code c where c.id = 'main' $f$;

create or replace function public.invite_set(p_code text, p_url text, p_gift boolean) returns jsonb
language plpgsql volatile security definer set search_path = '' as $f$
begin
  if not coalesce(public.is_app_owner(), false) then raise exception 'owner only'; end if;
  update public.invite_code set code = upper(btrim(p_code)), url = btrim(p_url), gift = coalesce(p_gift, true), changed_at = now() where id = 'main';
  return public.invite_get();
end $f$;

-- only for the code that is on show now, and at most 2000 a day of a kind: a counter, nothing anybody decides by
create or replace function public.invite_tap(p_code text, p_kind text) returns void
language plpgsql volatile security definer set search_path = '' as $f$
begin
  if p_kind is null or p_kind not in ('copy', 'open', 'have') or not exists (select 1 from public.invite_code c where c.id = 'main' and c.code = p_code) then return; end if;
  insert into public.invite_taps as t (code, kind, day, n) values (p_code, p_kind, current_date, 1)
    on conflict (code, kind, day) do update set n = t.n + 1 where t.n < 2000;
end $f$;

create or replace function public.invite_count() returns jsonb
language plpgsql stable security definer set search_path = '' as $f$
begin
  if not coalesce(public.is_app_owner(), false) then raise exception 'owner only'; end if;
  return public.invite_get() || (select jsonb_build_object('copy', coalesce(sum(t.n) filter (where t.kind = 'copy'), 0), 'open', coalesce(sum(t.n) filter (where t.kind = 'open'), 0), 'have', coalesce(sum(t.n) filter (where t.kind = 'have'), 0))
    from public.invite_taps t join public.invite_code c on c.id = 'main' and c.code = t.code);
end $f$;

revoke all on function public.invite_get(), public.invite_set(text, text, boolean), public.invite_tap(text, text), public.invite_count() from public, anon, authenticated;
grant execute on function public.invite_get() to anon, authenticated, service_role;
grant execute on function public.invite_tap(text, text) to anon, authenticated, service_role;
grant execute on function public.invite_set(text, text, boolean) to authenticated, service_role;
grant execute on function public.invite_count() to authenticated, service_role;
