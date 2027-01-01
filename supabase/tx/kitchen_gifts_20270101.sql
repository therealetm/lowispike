-- The owner fills in somebody's Kitchen (1 Jan 2027): "I want to be able to do this for other people manually too ... the video where we
-- can see the before and after, you can already upload that into where it's supposed to be ... fill out all the stats and the grocery list".
-- One gift per person: what they eat (until their phone has it, then it is wiped here) and, if there is one, a private video file
-- (bucket studio-assistant, <their id>/kitchen/<gift>.mp4; it goes with the account, owner-delete-account).
-- Never in here: illnesses, medicine, blood results (supabase/functions/eat-in drops them). Service role only. Safe to run twice.
create table if not exists public.kitchen_gifts (
  uid uuid primary key references auth.users(id) on delete cascade, id uuid not null default gen_random_uuid(), by_uid uuid not null,
  heard jsonb check (pg_column_size(heard) <= 24000), video text, pending text, note boolean not null default false,
  created_at timestamptz not null default now(), ready_at timestamptz, pushed_at timestamptz, taken_at timestamptz);
alter table public.kitchen_gifts enable row level security;
revoke all on table public.kitchen_gifts from public, anon, authenticated;
grant select, insert, update, delete on table public.kitchen_gifts to service_role;

-- the owner sends it -> {id, pending, stale: a file nobody waits for any more} | null. A video that is there stays until a new one has arrived; with a new video the gift waits for it
create or replace function public.kitchen_gift_put(p_by uuid, p_uid uuid, p_heard jsonb, p_video boolean, p_note boolean) returns jsonb language plpgsql security definer set search_path = '' as $f$
declare n uuid := gen_random_uuid(); f text; o text;
begin
  if p_by is null or p_uid is null or (p_heard is null and not coalesce(p_video, false)) or not exists (select 1 from public.app_admins a where a.user_id = p_by) or not exists (select 1 from auth.users u where u.id = p_uid) then return null; end if;
  f := case when p_video then p_uid::text || '/kitchen/' || n::text || '.mp4' end;
  select g.pending into o from public.kitchen_gifts g where g.uid = p_uid for update;
  insert into public.kitchen_gifts as g (uid, id, by_uid, heard, pending, note, ready_at) values (p_uid, n, p_by, p_heard, f, coalesce(p_note, false), case when f is null then now() end)
    on conflict (uid) do update set id = n, by_uid = p_by, heard = coalesce(p_heard, g.heard), pending = f, note = coalesce(p_note, false), created_at = now(), ready_at = case when f is null then now() end, pushed_at = null, taken_at = null;
  return jsonb_build_object('id', n, 'pending', f, 'stale', o);
end $f$;
-- the file has arrived -> {old: the file it replaces} | null
create or replace function public.kitchen_gift_ready(p_uid uuid, p_id uuid) returns jsonb language plpgsql security definer set search_path = '' as $f$
declare o text;
begin
  select g.video into o from public.kitchen_gifts g where g.uid = p_uid and g.id = p_id and g.pending is not null for update; if not found then return null; end if;
  update public.kitchen_gifts g set video = g.pending, pending = null, ready_at = now() where g.uid = p_uid and g.id = p_id; return jsonb_build_object('old', o);
end $f$;
-- the person's phone -> {id, heard, video, at} | null
create or replace function public.kitchen_gift_get(p_uid uuid) returns jsonb language sql stable security definer set search_path = '' as $f$
  select jsonb_build_object('id', g.id, 'heard', g.heard, 'video', g.video, 'at', g.ready_at, 'taken', g.taken_at, 'waits', g.pending is not null) from public.kitchen_gifts g where g.uid = p_uid $f$;
-- 'foods': the phone has the meals (or does not want them), they are wiped here; 'all': everything goes -> {files: what to delete}
create or replace function public.kitchen_gift_done(p_uid uuid, p_id uuid, p_what text) returns jsonb language plpgsql security definer set search_path = '' as $f$
declare r public.kitchen_gifts%rowtype;
begin
  select * into r from public.kitchen_gifts g where g.uid = p_uid and g.id = p_id for update; if not found then return jsonb_build_object('files', '[]'::jsonb); end if;
  if p_what = 'foods' then update public.kitchen_gifts g set heard = null, taken_at = coalesce(g.taken_at, now()) where g.uid = p_uid; return jsonb_build_object('files', '[]'::jsonb); end if;
  if p_what = 'all' then delete from public.kitchen_gifts g where g.uid = p_uid; return jsonb_build_object('files', to_jsonb(array_remove(array[r.video, r.pending], null))); end if;
  return jsonb_build_object('files', '[]'::jsonb);
end $f$;
do $g$ declare f text; begin
  foreach f in array array['kitchen_gift_put(uuid,uuid,jsonb,boolean,boolean)','kitchen_gift_ready(uuid,uuid)','kitchen_gift_get(uuid)','kitchen_gift_done(uuid,uuid,text)'] loop
    execute 'revoke all on function public.' || f || ' from public, anon, authenticated'; execute 'grant execute on function public.' || f || ' to service_role';
  end loop; end $g$;
select 'kitchen gifts ok' as done, has_function_privilege('authenticated', 'public.kitchen_gift_get(uuid)', 'execute') as open_to_phones, (select count(*) from public.app_admins) as owners;
