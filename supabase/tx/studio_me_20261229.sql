-- 29 Dec 2026 (late): the person in their own AI videos (DECISIONS.md "Your face and your voice, never a stranger's").
--   photos  the names of the person's own photos, the first one counts most: [{"name": "photo-1a2b3c4d.jpg", "at": "..."}]
--   voice   what they chose: {"who": "woman|man|neutral", "type": "ENFP", "lang": "de"}
--   sample  their own voice, only with their yes: {"name": "voice-1a2b3c4d.wav", "sec": 34, "yes_at": "...", "at": "..."}
--   used    the voice the last video had, so the next one has the same: {"name": "...", "id": "...", "kind": "own|fitting", "at": "..."}
-- The files lie in the private bucket studio-assistant under <uid>/me/. They are never copied into a job: a job points at them, so
-- what the person deletes is gone from every open job in the same moment.
-- Service role only: nobody reads or writes this from a phone. Safe to run twice.

create table if not exists public.studio_assistant_me (
  uid uuid primary key references auth.users(id) on delete cascade,
  photos jsonb not null default '[]'::jsonb,
  voice jsonb not null default '{}'::jsonb,
  sample jsonb,
  used jsonb,
  changed_at timestamptz not null default now(),
  constraint studio_assistant_me_size check (jsonb_typeof(photos) = 'array' and jsonb_array_length(photos) <= 5 and pg_column_size(photos) <= 1500
    and pg_column_size(voice) <= 600 and (sample is null or pg_column_size(sample) <= 600) and (used is null or pg_column_size(used) <= 600)),
  constraint studio_assistant_me_yes check (sample is null or sample ? 'yes_at')
);
alter table public.studio_assistant_me enable row level security;
revoke all on table public.studio_assistant_me from public, anon, authenticated;
grant select, insert, update, delete on public.studio_assistant_me to service_role;

-- p_patch null: only read. Otherwise the keys that are in it are written; a key with null empties that part.
create or replace function public.studio_me(p_uid uuid, p_patch jsonb default null)
returns jsonb language plpgsql security definer set search_path = '' as $f$
declare r public.studio_assistant_me%rowtype;
begin
  if p_uid is null then return '{}'::jsonb; end if;
  if p_patch is not null and jsonb_typeof(p_patch) = 'object' then
    insert into public.studio_assistant_me (uid) values (p_uid) on conflict (uid) do nothing;
    update public.studio_assistant_me m set changed_at = now(),
      photos = case when p_patch ? 'photos' then case when jsonb_typeof(p_patch->'photos') = 'array' then p_patch->'photos' else '[]'::jsonb end else m.photos end,
      voice = case when p_patch ? 'voice' then case when jsonb_typeof(p_patch->'voice') = 'object' then p_patch->'voice' else '{}'::jsonb end else m.voice end,
      sample = case when p_patch ? 'sample' then nullif(p_patch->'sample', 'null'::jsonb) else m.sample end,
      used = case when p_patch ? 'used' then nullif(p_patch->'used', 'null'::jsonb) else m.used end
    where m.uid = p_uid;
  end if;
  select * into r from public.studio_assistant_me m where m.uid = p_uid;
  if not found then return '{}'::jsonb; end if;
  return jsonb_build_object('photos', r.photos, 'voice', r.voice, 'sample', r.sample, 'used', r.used);
end $f$;
revoke all on function public.studio_me(uuid,jsonb) from public, anon, authenticated;
grant execute on function public.studio_me(uuid,jsonb) to service_role;

-- the store takes sound now too (a voice sample); still private, still the same size limit
update storage.buckets set allowed_mime_types = array['video/mp4','image/jpeg','image/png','image/webp','audio/wav','audio/x-wav','audio/mp4','audio/x-m4a','audio/mpeg','audio/ogg','audio/webm','audio/aac']
 where id = 'studio-assistant';

select 'me ok, rows ' || (select count(*) from public.studio_assistant_me) || ', open to phones ' ||
  (has_table_privilege('anon','public.studio_assistant_me','select') or has_table_privilege('authenticated','public.studio_assistant_me','select')
   or has_function_privilege('authenticated','public.studio_me(uuid,jsonb)','execute')) ||
  ', bucket public ' || (select public from storage.buckets where id = 'studio-assistant') as result;
