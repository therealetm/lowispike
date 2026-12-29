-- 29 Dec 2026 (night): where a person's AI videos are filmed, and the voices they may listen to
-- (DECISIONS.md "Your place, your voice, and speech made in the video"). Adds to studio_me_20261229.sql:
--   places  up to four places of their own: [{"id": "p-1a2b3c4d", "kind": "kitchen", "style": "", "photos": ["place-1a2b3c4d.jpg"]}]
--   place   the id of the one new videos get
--   offer   voices their assistant offered: {"list": [{"name", "id", "about", "path"}], "more": false}; empty once one was taken
-- The photos lie beside the others in the private bucket studio-assistant under <uid>/me/, the sounds in the job they came with.
-- Service role only. Safe to run twice.

alter table public.studio_assistant_me add column if not exists places jsonb not null default '[]'::jsonb;
alter table public.studio_assistant_me add column if not exists place text;
alter table public.studio_assistant_me add column if not exists offer jsonb;
alter table public.studio_assistant_me drop constraint if exists studio_assistant_me_place;
alter table public.studio_assistant_me add constraint studio_assistant_me_place check (
  jsonb_typeof(places) = 'array' and jsonb_array_length(places) <= 4 and pg_column_size(places) <= 3000
  and (place is null or place ~ '^p-[0-9a-f]{8}$') and (offer is null or pg_column_size(offer) <= 2500));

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
      offer = case when p_patch ? 'offer' then nullif(p_patch->'offer', 'null'::jsonb) else m.offer end
    where m.uid = p_uid;
  end if;
  select * into r from public.studio_assistant_me m where m.uid = p_uid;
  if not found then return '{}'::jsonb; end if;
  return jsonb_build_object('photos', r.photos, 'voice', r.voice, 'sample', r.sample, 'used', r.used, 'places', r.places, 'place', r.place, 'offer', r.offer);
end $f$;
revoke all on function public.studio_me(uuid,jsonb) from public, anon, authenticated;
grant execute on function public.studio_me(uuid,jsonb) to service_role;

-- a video that still waits and was ordered without a place gets the one that was just added; one that is being made is not touched
create or replace function public.studio_job_place(p_uid uuid, p_kind text, p_place text)
returns integer language plpgsql security definer set search_path = '' as $f$
declare n integer;
begin
  if p_uid is null or p_place is null or p_place !~ '^p-[0-9a-f]{8}$' then return 0; end if;
  update public.studio_assistant_jobs j set payload = jsonb_set(j.payload, '{place}', to_jsonb(p_place))
   where j.uid = p_uid and j.kind = p_kind and j.state = 'queued' and j.payload->>'place' = '';
  get diagnostics n = row_count; return n;
end $f$;
revoke all on function public.studio_job_place(uuid,text,text) from public, anon, authenticated;
grant execute on function public.studio_job_place(uuid,text,text) to service_role;

select 'place ok, rows ' || (select count(*) from public.studio_assistant_me) || ', open to phones ' ||
  (has_function_privilege('authenticated','public.studio_me(uuid,jsonb)','execute') or has_function_privilege('anon','public.studio_job_place(uuid,text,text)','execute')
   or has_function_privilege('authenticated','public.studio_job_place(uuid,text,text)','execute')) as result;
