-- The Studio's text engine (10 Dec 2026, owner message 13: "the texts are still not smart ... I should be able to see what it's
-- doing in the back end"). Two tables the edge function studio-ai writes with the service role:
--   studio_blueprints: the cached study of a viral example ('bp1:<sha256>', its hook, turn and punchline) and a creator's
--                      DNA ('dna1:<sha256>'). Made-up or public text only; no policies, nobody but the server reads or writes it.
--   studio_runs:       one row per Generate: its live events, the final texts and the counts. A signed-in person may read their
--                      own runs (a phone that slept picks the run up again); nobody but the server writes.
-- Idempotent (run it twice: nothing changes), no data loss (nothing is dropped or deleted), no secrets.
create table if not exists public.studio_blueprints (
  key text primary key,
  kind text not null check (kind in ('bp','dna')),
  src text, data jsonb not null, model text,
  created_at timestamptz not null default now());
alter table public.studio_blueprints enable row level security;
revoke all on public.studio_blueprints from public, anon, authenticated;

create table if not exists public.studio_runs (
  id uuid primary key, subject text not null, uid uuid,
  kind text not null check (kind in ('broll','spoken')),
  status text not null default 'run' check (status in ('run','done','fail','stop')),
  ask text, events jsonb not null default '[]'::jsonb, done jsonb,
  donors text[] not null default '{}', angles text[] not null default '{}',
  fails jsonb not null default '{}'::jsonb, model text, calls int not null default 0, ms int not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
alter table public.studio_runs enable row level security;
drop policy if exists studio_runs_own on public.studio_runs;
create policy studio_runs_own on public.studio_runs for select to authenticated using (uid = (select auth.uid()));
revoke all on public.studio_runs from public, anon;
revoke insert, update, delete, truncate, references, trigger on public.studio_runs from authenticated;
grant select on public.studio_runs to authenticated;
create index if not exists studio_runs_subject_at on public.studio_runs (subject, created_at desc);
create index if not exists studio_runs_uid on public.studio_runs (uid);

select to_regclass('public.studio_blueprints') is not null as blueprints_ready, to_regclass('public.studio_runs') is not null as runs_ready;
