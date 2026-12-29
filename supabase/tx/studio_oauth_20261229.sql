-- 29 Dec 2026: OAuth assistant door daily stop (docs/studio-oauth-setup.md).
-- One row per (person, OAuth client): the client id is kept only as its SHA-256.
-- Reached ONLY by the studio-mcp function with the service role: RLS on, no policies, nothing granted.
-- Run once in the Supabase SQL editor, then deploy studio-mcp. Safe to run twice.
create table if not exists public.studio_oauth_use (
  uid uuid not null,
  client_hash text not null,
  day date not null default current_date,
  calls int not null default 0,
  primary key (uid, client_hash)
);
alter table public.studio_oauth_use enable row level security;
revoke all on public.studio_oauth_use from public, anon, authenticated;

create or replace function public.studio_oauth_use(p_uid uuid, p_client text, p_max int)
returns jsonb language plpgsql security definer set search_path = public as $$
declare n int;
begin
  insert into public.studio_oauth_use (uid, client_hash, day, calls) values (p_uid, p_client, current_date, 1)
  on conflict (uid, client_hash) do update
    set day = current_date,
        calls = case when public.studio_oauth_use.day = current_date then public.studio_oauth_use.calls + 1 else 1 end
  returning calls into n;
  return jsonb_build_object('ok', n <= p_max, 'calls', n);
end $$;
revoke all on function public.studio_oauth_use(uuid, text, int) from public, anon, authenticated;
grant execute on function public.studio_oauth_use(uuid, text, int) to service_role;
