-- 31 Dec 2026: a finished video in rounds of six clips (DECISIONS.md "Six clips in one go"). The person's assistant starts at most 6 videos
-- in one request, so every finished clip is kept with its job and the next round begins where the last one ended.
-- studio_job_clip: one clip came in. Its file lies in the job's own folder; here are its number, name and seconds.
create or replace function public.studio_job_clip(p_uid uuid, p_id uuid, p_n integer, p_name text, p_sec numeric, p_of integer)
returns jsonb language plpgsql security definer set search_path = '' as $f$
declare r public.studio_assistant_jobs%rowtype; c jsonb; n integer;
begin
  if p_n is null or p_n not between 1 and 24 or p_name !~ '^clip-[0-9]{1,2}\.mp4$' then return jsonb_build_object('error','bad'); end if;
  select * into r from public.studio_assistant_jobs j where j.id = p_id and j.uid = p_uid and j.state in ('approved','official_ready') for update;
  if not found then return jsonb_build_object('error','not_approved'); end if;
  c := coalesce(case when jsonb_typeof(r.reports->'clips') = 'object' then r.reports->'clips' end, '{}'::jsonb)
    || jsonb_build_object(p_n::text, jsonb_build_object('name', p_name, 'sec', round(greatest(0, least(coalesce(p_sec, 0), 60)), 1), 'at', now()));
  n := (select count(*) from jsonb_object_keys(c));
  update public.studio_assistant_jobs j
     set reports = j.reports || jsonb_build_object('clips', c), seen_at = now(), updated_at = now(),
         official_started_at = case when j.state = 'approved' then coalesce(j.official_started_at, now()) else j.official_started_at end,
         progress = case when j.state = 'approved' then jsonb_strip_nulls(jsonb_build_object('stage', 'video', 'at', now(), 'by', 'say', 'done', n, 'of', case when p_of between 1 and 99 then greatest(p_of, n) end)) else j.progress end
   where j.id = r.id;
  return jsonb_build_object('state', r.state, 'here', n);
end $f$;
revoke all on function public.studio_job_clip(uuid,uuid,integer,text,numeric,integer) from public, anon, authenticated;
grant execute on function public.studio_job_clip(uuid,uuid,integer,text,numeric,integer) to service_role;

-- studio_job_cap: the video tool said no because of its own limit: how often, and its exact words.
create or replace function public.studio_job_cap(p_uid uuid, p_id uuid, p_text text)
returns integer language plpgsql security definer set search_path = '' as $f$
declare n integer;
begin
  update public.studio_assistant_jobs j
     set reports = j.reports || jsonb_build_object('caps', jsonb_build_object('text', left(coalesce(p_text,''), 200), 'at', now(),
           'n', least(999, 1 + case when jsonb_typeof(j.reports->'caps'->'n') = 'number' then (j.reports->'caps'->>'n')::integer else 0 end)))
   where j.id = p_id and j.uid = p_uid and j.state = 'approved' returning (j.reports->'caps'->>'n')::integer into n;
  return n;
end $f$;
revoke all on function public.studio_job_cap(uuid,uuid,text) from public, anon, authenticated;
grant execute on function public.studio_job_cap(uuid,uuid,text) to service_role;

notify pgrst, 'reload schema';
select 'six clips: closed to people ' || not (has_function_privilege('authenticated', 'public.studio_job_clip(uuid,uuid,integer,text,numeric,integer)', 'execute') or has_function_privilege('authenticated', 'public.studio_job_cap(uuid,uuid,text)', 'execute')) as done;
