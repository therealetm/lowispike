-- 30 Nov 2026: AI videos take a minute; each started video is remembered (who started it, how many credits it cost) so only that person
-- can fetch it and a failed one gives the credits back. Only the ai-media function (service role) reads or writes this table.
create table if not exists public.ai_jobs (
  op text primary key,
  uid uuid not null references auth.users(id) on delete cascade,
  paid integer not null default 0,
  state text not null default 'running' check (state in ('running','done','failed')),
  created_at timestamptz not null default now()
);
alter table public.ai_jobs enable row level security;   -- no policies: nobody but the service role

-- every paid Stripe checkout once (the webhook can arrive twice): credits are added only for a session not seen before
create table if not exists public.credit_purchases (
  session_id text primary key,
  uid uuid not null references auth.users(id) on delete cascade,
  credits integer not null check (credits > 0),
  amount_cents integer not null default 0,
  currency text not null default 'eur',
  created_at timestamptz not null default now()
);
alter table public.credit_purchases enable row level security;
drop policy if exists credit_purchases_read on public.credit_purchases;
create policy credit_purchases_read on public.credit_purchases for select to authenticated using (uid = auth.uid());

-- one paid checkout -> its credits, in one step (a second call for the same session changes nothing); service role only
create or replace function public.credit_purchase_apply(p_session text, p_uid uuid, p_credits integer, p_amount integer, p_currency text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  insert into credit_purchases(session_id, uid, credits, amount_cents, currency) values (p_session, p_uid, p_credits, coalesce(p_amount, 0), coalesce(p_currency, 'eur'));
  perform ai_credit_give(p_uid, p_credits);
  return true;
exception when unique_violation then return false;
end $$;
revoke all on function public.credit_purchase_apply(text, uuid, integer, integer, text) from public, anon, authenticated;
