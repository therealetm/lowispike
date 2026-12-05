-- 5 Dec 2026 (Emmanuel: Studio > Knowledge, "that's where then all the PDFs live", and "Talk to Misty about content").
-- Only the knowledge function (service role) reads and writes these: RLS on, no policies, so nobody else (signed in or not) can read
-- them. The transcription tables (tx_jobs / tx_items) are not changed: Knowledge reads their finished transcripts.
create table if not exists public.knowledge_docs (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null,
  title text not null default '',
  file_name text not null default '',
  path text not null,                 -- private storage bucket "knowledge": <owner>/<id>.pdf
  bytes int not null default 0,
  pages int not null default 0,
  text text not null default '',      -- read on the phone with pdf.js when it was added
  chars int not null default 0,
  status text not null default 'ready',   -- ready | no_text (a scan: no text the chat can read)
  created_at timestamptz not null default now()
);
create table if not exists public.knowledge_hidden (
  job uuid primary key,               -- a tx_jobs id the owner left out of Knowledge (the transcripts stay in Words from a video)
  owner uuid not null,
  created_at timestamptz not null default now()
);
alter table public.knowledge_docs enable row level security;
alter table public.knowledge_hidden enable row level security;
revoke all on public.knowledge_docs, public.knowledge_hidden from public, anon, authenticated;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('knowledge', 'knowledge', false, 26214400, array['application/pdf']) on conflict (id) do nothing;
select 'knowledge ok' as done, (select count(*) from public.knowledge_docs) as docs, (select public from storage.buckets where id = 'knowledge') as bucket_public;
