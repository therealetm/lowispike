-- 29 Dec 2026: Muse bridge. Permanent named assistant links (a new link never kills an old one),
-- food-video jobs queued for the person's own assistant (no Google/Gemini billing), and return-upload:
-- the assistant uploads the finished MP4/images into a private bucket, the person previews/downloads/posts
-- from Studio Ready with their own tap. Assistant never posts, never spends.
-- Run once in Supabase SQL editor, then deploy: supabase functions deploy studio-mcp
-- Safe to run twice.

alter table public.studio_connect_links add column if not exists name text not null default 'My assistant';
drop index if exists public.studio_connect_links_one_on;
create index if not exists studio_connect_links_on on public.studio_connect_links (uid) where off_at is null;

create table if not exists public.studio_assistant_jobs (
  id uuid primary key default gen_random_uuid(),
  uid uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  kind text not null default 'food_video',
  state text not null default 'queued',
  title text not null default '',
  payload jsonb not null default '{}'::jsonb,
  files jsonb not null default '[]'::jsonb,
  constraint studio_assistant_jobs_state check (state in ('queued','working','ready','posted','deleted')),
  constraint studio_assistant_jobs_size check (pg_column_size(payload) <= 64000 and pg_column_size(files) <= 16000)
);
create index if not exists studio_assistant_jobs_uid on public.studio_assistant_jobs (uid, state, created_at desc);
alter table public.studio_assistant_jobs enable row level security;
revoke all on public.studio_assistant_jobs from public, anon, authenticated;
grant select, insert, update, delete on public.studio_assistant_jobs to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('studio-assistant', 'studio-assistant', false, 104857600,
          array['video/mp4','image/jpeg','image/png','image/webp'])
  on conflict (id) do update set public = false, file_size_limit = 104857600,
    allowed_mime_types = array['video/mp4','image/jpeg','image/png','image/webp'];

-- Named permanent link: older links stay on. Max 10 on, p_max new a day.
create or replace function public.studio_connect_new_named(p_uid uuid, p_hash text, p_name text, p_max integer)
returns jsonb language plpgsql security definer set search_path = '' as $f$
declare made timestamptz; new_id uuid;
begin
  if p_uid is null or p_hash is null or p_hash !~ '^[0-9a-f]{64}$' then return jsonb_build_object('error','bad'); end if;
  perform pg_advisory_xact_lock(hashtextextended('studio_connect:' || p_uid::text, 0));
  if (select count(*) from public.studio_connect_links l where l.uid = p_uid and l.created_at > now() - interval '1 day') >= greatest(coalesce(p_max,0),1) then
    return jsonb_build_object('error','limit'); end if;
  if (select count(*) from public.studio_connect_links l where l.uid = p_uid and l.off_at is null) >= 10 then
    return jsonb_build_object('error','full'); end if;
  insert into public.studio_connect_links (uid, token_hash, name)
    values (p_uid, p_hash, left(coalesce(nullif(trim(p_name),''),'My assistant'), 60))
    returning id, created_at into new_id, made;
  return jsonb_build_object('id', new_id, 'since', made);
end $f$;
revoke all on function public.studio_connect_new_named(uuid,text,text,integer) from public, anon, authenticated;
grant execute on function public.studio_connect_new_named(uuid,text,text,integer) to service_role;

create or replace function public.studio_connect_off_id(p_uid uuid, p_id uuid)
returns boolean language plpgsql security definer set search_path = '' as $f$
declare n integer;
begin
  update public.studio_connect_links l set off_at = now()
   where l.uid = p_uid and l.id = p_id and l.off_at is null;
  get diagnostics n = row_count; return n > 0;
end $f$;
revoke all on function public.studio_connect_off_id(uuid,uuid) from public, anon, authenticated;
grant execute on function public.studio_connect_off_id(uuid,uuid) to service_role;

create or replace function public.studio_connect_links_list(p_uid uuid)
returns jsonb language sql stable security definer set search_path = '' as $f$
  select coalesce(jsonb_agg(jsonb_build_object('id',l.id,'name',l.name,'since',l.created_at,'used',l.last_used)
    order by l.created_at desc), '[]'::jsonb)
  from public.studio_connect_links l where l.uid = p_uid and l.off_at is null $f$;
revoke all on function public.studio_connect_links_list(uuid) from public, anon, authenticated;
grant execute on function public.studio_connect_links_list(uuid) to service_role;

create or replace function public.studio_job_create(p_uid uuid, p_kind text, p_title text, p_payload jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $f$
declare new_id uuid; w integer;
begin
  if p_uid is null or p_payload is null or jsonb_typeof(p_payload) <> 'object' then return jsonb_build_object('error','bad'); end if;
  perform pg_advisory_xact_lock(hashtextextended('studio_job:' || p_uid::text, 0));
  select count(*) into w from public.studio_assistant_jobs j where j.uid = p_uid and j.state in ('queued','working');
  if w >= 20 then return jsonb_build_object('error','full'); end if;
  insert into public.studio_assistant_jobs (uid, kind, title, payload)
    values (p_uid, left(coalesce(nullif(trim(p_kind),''),'food_video'),40), left(coalesce(p_title,''),120), p_payload)
    returning id into new_id;
  return jsonb_build_object('id', new_id, 'waiting', w + 1);
end $f$;
revoke all on function public.studio_job_create(uuid,text,text,jsonb) from public, anon, authenticated;
grant execute on function public.studio_job_create(uuid,text,text,jsonb) to service_role;

-- state change by owner or assistant; 'posted'/'deleted' only ever called from the person's own session door.
create or replace function public.studio_job_set(p_uid uuid, p_id uuid, p_state text, p_files jsonb default null)
returns boolean language plpgsql security definer set search_path = '' as $f$
declare n integer;
begin
  if p_state not in ('queued','working','ready','posted','deleted') then return false; end if;
  update public.studio_assistant_jobs j
     set state = p_state, updated_at = now(),
         files = case when p_files is null then j.files else p_files end
   where j.id = p_id and j.uid = p_uid and j.state <> 'deleted';
  get diagnostics n = row_count; return n > 0;
end $f$;
revoke all on function public.studio_job_set(uuid,uuid,text,jsonb) from public, anon, authenticated;
grant execute on function public.studio_job_set(uuid,uuid,text,jsonb) to service_role;

select 'claude bridge ok' as done,
  (select count(*) from public.studio_assistant_jobs) as jobs,
  (select public from storage.buckets where id = 'studio-assistant') as bucket_public;
