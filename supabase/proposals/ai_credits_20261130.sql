-- 30 Nov 2026 (Emmanuel: "the people in my app ... generate AI videos ... ideally I wouldn't carry the cost. They would carry the cost,
-- and I would make money with it"): AI pictures and videos cost credits. The owner (is_app_owner) uses them free; everyone else spends
-- credits, which only the server can add (later: a purchase). Nobody can give themselves credits.
create table if not exists public.ai_credits (
  uid uuid primary key references auth.users(id) on delete cascade,
  credits integer not null default 0 check (credits >= 0),
  updated_at timestamptz not null default now()
);
alter table public.ai_credits enable row level security;
drop policy if exists ai_credits_read on public.ai_credits;
create policy ai_credits_read on public.ai_credits for select to authenticated using (uid = auth.uid());

-- spend n credits, all or nothing (service role only: the ai-media function)
create or replace function public.ai_credit_take(p_uid uuid, n integer) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  update ai_credits set credits = credits - n, updated_at = now() where uid = p_uid and credits >= n;
  return found;
end $$;
revoke all on function public.ai_credit_take(uuid, integer) from public, anon, authenticated;

create or replace function public.ai_credits_mine() returns integer
language sql stable security definer set search_path = public as $$ select coalesce((select credits from ai_credits where uid = auth.uid()), 0) $$;
revoke all on function public.ai_credits_mine() from public, anon;
grant execute on function public.ai_credits_mine() to authenticated;

-- a picture that failed gives its credit back (service role only)
create or replace function public.ai_credit_give(p_uid uuid, n integer) returns void
language sql security definer set search_path = public as $$
  insert into ai_credits(uid, credits) values (p_uid, greatest(0, n)) on conflict (uid) do update set credits = ai_credits.credits + greatest(0, n), updated_at = now()
$$;
revoke all on function public.ai_credit_give(uuid, integer) from public, anon, authenticated;
