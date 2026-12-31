-- 31 Dec 2026: "Scan yourself" and the character sheet (DECISIONS.md). Adds to studio_me_place_20261229.sql:
--   scan  {"shots": [{"k": "teeth", "name": "scan-1a2b3c4d.jpg"}], "sheet": {"name": "sheet-1a2b3c4d.png", "notes": {...}}, "draft": the same}
-- draft: drawn by the person's assistant, waits for their yes; sheet: they said yes, every video gets it.
--   talk  {"text": "...", "sample": "..."}: how the person talks, written by their assistant after a chat ("Sounds like me")
-- The files lie beside the others in the private bucket studio-assistant under <uid>/me/. Service role only. Safe to run twice.

alter table public.studio_assistant_me add column if not exists scan jsonb;
alter table public.studio_assistant_me drop constraint if exists studio_assistant_me_scan;
alter table public.studio_assistant_me add constraint studio_assistant_me_scan check (scan is null or (jsonb_typeof(scan) = 'object' and pg_column_size(scan) <= 8000));
alter table public.studio_assistant_me add column if not exists talk jsonb;
alter table public.studio_assistant_me drop constraint if exists studio_assistant_me_talk;
alter table public.studio_assistant_me add constraint studio_assistant_me_talk check (talk is null or (jsonb_typeof(talk) = 'object' and octet_length(talk::text) <= 20000));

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
      used = case when p_patch ? 'used' then nullif(p_patch->'used', 'null'::jsonb) else m.used end,
      places = case when p_patch ? 'places' then case when jsonb_typeof(p_patch->'places') = 'array' then p_patch->'places' else '[]'::jsonb end else m.places end,
      place = case when p_patch ? 'place' then p_patch->>'place' else m.place end,
      offer = case when p_patch ? 'offer' then nullif(p_patch->'offer', 'null'::jsonb) else m.offer end,
      scan = case when p_patch ? 'scan' then nullif(p_patch->'scan', 'null'::jsonb) else m.scan end,
      talk = case when p_patch ? 'talk' then nullif(p_patch->'talk', 'null'::jsonb) else m.talk end
    where m.uid = p_uid;
  end if;
  select * into r from public.studio_assistant_me m where m.uid = p_uid;
  if not found then return '{}'::jsonb; end if;
  return jsonb_build_object('photos', r.photos, 'voice', r.voice, 'sample', r.sample, 'used', r.used, 'places', r.places, 'place', r.place, 'offer', r.offer, 'scan', r.scan, 'talk', r.talk);
end $f$;
revoke all on function public.studio_me(uuid,jsonb) from public, anon, authenticated;
grant execute on function public.studio_me(uuid,jsonb) to service_role;

select 'scan ok, open to phones ' || (has_function_privilege('authenticated','public.studio_me(uuid,jsonb)','execute') or has_function_privilege('anon','public.studio_me(uuid,jsonb)','execute')) as result;
