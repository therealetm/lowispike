-- 5 Dec 2026 (Emmanuel: "when I talk to Misty about the content there's no chat history. It disappears.").
-- One saved chat per user and per scope: 'all' (the whole Knowledge) or one source opened with Ask ('tx:<job>' / 'pdf:<doc>').
-- Only the knowledge function (service role) reads and writes it, always for the signed-in caller's own id: RLS on, no policies,
-- so nobody else (signed in or not) can read anyone's chat.
create table if not exists public.knowledge_chats (
  owner uuid not null,
  scope text not null,
  msgs jsonb not null default '[]'::jsonb,   -- [{role: me|misty, text, cites?, at}], the newest 80
  updated_at timestamptz not null default now(),
  primary key (owner, scope)
);
alter table public.knowledge_chats enable row level security;
revoke all on public.knowledge_chats from public, anon, authenticated;
select 'knowledge chats ok' as done, (select count(*) from public.knowledge_chats) as chats;
