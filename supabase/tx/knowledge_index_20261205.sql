-- 5 Dec 2026 (Emmanuel: "How many founders and how many apps are inside the knowledge? ... it's still claiming it doesn't know";
-- "make it so broad that it works for any channel: relationship, food, spiritual ... cheaper, smarter and better").
-- A library index for Misty's content chat, built once per video / PDF section (knowledge function, action "build"):
--   knowledge_items   one row per unique video (deduped across sets) or PDF section: people, topics, key points, numbers, named things,
--                     the main number as a value, and 3 to 5 extra fields picked for its source (JSON). Count / list / rank / filter
--                     questions are answered from this table with no AI at all.
--   knowledge_fields  per source (a channel set or a PDF): its category and the extra fields picked once from a small sample.
--   knowledge_chunks  the text in pieces with Postgres full-text search (free) and an optional 384-number meaning vector from
--                     Supabase's built-in gte-small model (free, runs inside the edge function), for everything else.
--   knowledge_cache   the Gemini context cache of the whole library (deep answers only, paid tier only).
-- Only the knowledge function (service role) reads and writes these: RLS on, no policies.
create extension if not exists vector with schema extensions;

create table if not exists public.knowledge_items (
  key text primary key,                       -- 'yt:<video id>' / 'url:<url>' / 'pdf:<doc id>#<section>'
  kind text not null,                         -- video | pdf
  sids text[] not null default '{}',          -- the Knowledge sources (tx:<job> / pdf:<doc>) it is in
  ref text,                                   -- tx:<job>:<pos> or pdf:<doc>#<section>
  title text, url text,
  people text[] not null default '{}', topics text[] not null default '{}', category text,
  key_points text[] not null default '{}',
  numbers jsonb not null default '[]'::jsonb, -- [{value, text, meaning}]
  named jsonb not null default '[]'::jsonb,   -- [{type, name}]  (app, business, dish, book, place, ...)
  extra jsonb not null default '{}'::jsonb,   -- the source's own fields
  summary text,
  main_value numeric, main_text text, main_meaning text, main_unit text,
  search text not null default '',
  tsv tsvector generated always as (to_tsvector('simple', search)) stored,
  status text not null default 'new',         -- new | done | failed
  tries int not null default 0,
  chars int not null default 0,
  chunked boolean not null default false,
  built_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists knowledge_items_tsv on public.knowledge_items using gin (tsv);
create index if not exists knowledge_items_sids on public.knowledge_items using gin (sids);
create index if not exists knowledge_items_status on public.knowledge_items (status);

create table if not exists public.knowledge_fields (
  sid text primary key,
  category text,
  fields jsonb not null default '[]'::jsonb,  -- [{name, hint}]
  created_at timestamptz not null default now()
);

create table if not exists public.knowledge_chunks (
  key text not null references public.knowledge_items(key) on delete cascade,
  n int not null,
  text text not null,
  tsv tsvector generated always as (to_tsvector('simple', text)) stored,
  emb extensions.vector(384),
  primary key (key, n)
);
create index if not exists knowledge_chunks_tsv on public.knowledge_chunks using gin (tsv);

create table if not exists public.knowledge_cache (
  id int primary key default 1,
  hash text, name text, model text, tokens int, expires_at timestamptz
);

alter table public.knowledge_items enable row level security;
alter table public.knowledge_fields enable row level security;
alter table public.knowledge_chunks enable row level security;
alter table public.knowledge_cache enable row level security;
revoke all on public.knowledge_items, public.knowledge_fields, public.knowledge_chunks, public.knowledge_cache from public, anon, authenticated;

-- hybrid search: full-text rank and meaning (when vectors exist), merged by reciprocal rank. Only items in `allowed` sources.
create or replace function public.knowledge_search(tsq text, qemb text, lim int, allowed text[])
returns table(key text, n int, text text, score float8)
language sql stable security definer set search_path = public, extensions as $$
  with base as (
    select c.key, c.n, c.text, c.tsv, c.emb from public.knowledge_chunks c join public.knowledge_items i on i.key = c.key
    where i.sids && allowed
  ), ft as (
    select b.key, b.n, row_number() over (order by ts_rank_cd(b.tsv, to_tsquery('simple', tsq)) desc) r
    from base b where coalesce(tsq, '') <> '' and b.tsv @@ to_tsquery('simple', tsq)
  ), ve as (
    select b.key, b.n, row_number() over (order by b.emb <=> qemb::extensions.vector) r
    from base b where qemb is not null and b.emb is not null
  )
  select b.key, b.n, b.text, coalesce(1.0 / (60 + ft.r), 0) + coalesce(1.0 / (60 + ve.r), 0) as score
  from base b left join (select * from ft where r <= 80) ft on ft.key = b.key and ft.n = b.n
              left join (select * from ve where r <= 80) ve on ve.key = b.key and ve.n = b.n
  where ft.r is not null or ve.r is not null
  order by score desc limit lim
$$;
revoke all on function public.knowledge_search(text, text, int, text[]) from public, anon, authenticated;

select 'knowledge index ok' as done, (select count(*) from public.knowledge_items) as items,
  (select extversion from pg_extension where extname = 'vector') as pgvector;
