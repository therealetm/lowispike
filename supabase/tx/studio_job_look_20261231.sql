-- 31 Dec 2026 (night): "Retry with the assistant" (DECISIONS.md). Emmanuel: "a retry button ... and then we do it within [the assistant's] app
-- and not inside of my app ... He looks at the video, tells them exactly what went wrong ... let me fix it for you."
--   studio_job_look            ask:  the person tapped Retry on a finished video. Nothing is lost: the video stays finished. reports.look = {at}
--                              seen: the assistant opened it. reports.look.seen
--                              off:  the person keeps the video, or the assistant found nothing wrong
--                              fix:  the person said yes in the assistant's chat: the same as the tap "Make it again" (studio_job_redo), and the
--                                    work has begun. Only within a day after the person's own tap.
--   studio_connect_pass_open   the address of a job may also be opened for a finished video, by the person's own tap
-- Service role only. Safe to run twice.
create or replace function public.studio_job_look(p_uid uuid, p_id uuid, p_what text, p_redo jsonb default null, p_max integer default 5)
returns jsonb language plpgsql security definer set search_path = '' as $f$
declare r public.studio_assistant_jobs%rowtype; live boolean; n integer; back jsonb;
begin
  if p_what is null or p_what not in ('ask','seen','off','fix') then return jsonb_build_object('error','bad'); end if;
  select * into r from public.studio_assistant_jobs j where j.id = p_id and j.uid = p_uid and j.state = 'official_ready' for update;
  if not found then return jsonb_build_object('error','not_there'); end if;
  live := case when r.reports->'look'->>'at' is not null then (r.reports->'look'->>'at')::timestamptz > now() - interval '24 hours' else false end;
  if p_what = 'ask' then
    n := case when jsonb_typeof(r.reports->'redo'->'n') = 'number' then (r.reports->'redo'->>'n')::integer else 0 end;
    if n >= least(greatest(coalesce(p_max, 0), 1), 20) then return jsonb_build_object('error','limit'); end if;
    update public.studio_assistant_jobs j set reports = coalesce(j.reports, '{}'::jsonb) || jsonb_build_object('look', jsonb_build_object('at', now())), updated_at = now() where j.id = r.id;
    return jsonb_build_object('state','official_ready');
  elsif p_what = 'off' then
    update public.studio_assistant_jobs j set reports = coalesce(j.reports, '{}'::jsonb) - 'look', updated_at = now() where j.id = r.id;
    return jsonb_build_object('state','official_ready');
  end if;
  if not live then return jsonb_build_object('error','not_asked'); end if;
  if p_what = 'seen' then
    if r.reports->'look'->>'seen' is null then
      update public.studio_assistant_jobs j set reports = j.reports || jsonb_build_object('look', (j.reports->'look') || jsonb_build_object('seen', now())), updated_at = now() where j.id = r.id;
    end if;
    return jsonb_build_object('state','official_ready');
  end if;
  back := public.studio_job_redo(p_uid, p_id, p_redo, p_max);
  if back ? 'error' then return back; end if;
  update public.studio_assistant_jobs j
     set reports = (j.reports - 'look' - 'sent') || jsonb_build_object('redo', (j.reports->'redo') || jsonb_build_object('by', 'chat')),
         official_started_at = now(), seen_at = now(), progress = jsonb_build_object('stage', 'picked_up', 'at', now(), 'by', 'say')
   where j.id = r.id;
  return back;
end $f$;
revoke all on function public.studio_job_look(uuid,uuid,text,jsonb,integer) from public, anon, authenticated;
grant execute on function public.studio_job_look(uuid,uuid,text,jsonb,integer) to service_role;

create or replace function public.studio_connect_pass_open(p_uid uuid, p_hash text, p_job uuid, p_minutes integer, p_max integer)
returns jsonb language plpgsql security definer set search_path = '' as $f$
declare m integer := least(greatest(coalesce(p_minutes, 0), 10), 1440); r public.studio_connect_passes%rowtype;
begin
  if p_uid is null or p_hash is null or p_hash !~ '^[0-9a-f]{64}$' then return jsonb_build_object('error','bad'); end if;
  if not public.studio_member_uid(p_uid) then return jsonb_build_object('error','members'); end if;
  if p_job is not null and not exists (select 1 from public.studio_assistant_jobs j where j.id = p_job and j.uid = p_uid and j.state in ('queued','working','preview_ready','approved','official_ready')) then
    return jsonb_build_object('error','job'); end if;
  perform pg_advisory_xact_lock(hashtextextended('studio_connect:' || p_uid::text, 0));
  -- old ones go, but never one that was switched off while its job is still open: it would come back to life with the same address
  delete from public.studio_connect_passes p where p.expires_at < now() - interval '1 day' and p.created_at < now() - interval '8 days'
    and not exists (select 1 from public.studio_assistant_jobs j where j.id = p.job and j.state in ('queued','working','preview_ready','approved'));
  select * into r from public.studio_connect_passes p where p.hash = p_hash for update;
  if found then
    if r.uid <> p_uid or r.job is distinct from p_job then return jsonb_build_object('error','bad'); end if;
    if r.expires_at <= r.created_at or r.created_at <= now() - interval '7 days' then return jsonb_build_object('error','ended'); end if;
    update public.studio_connect_passes p set expires_at = greatest(p.expires_at, now() + make_interval(mins => m)), calls = 0 where p.id = r.id;
    return jsonb_build_object('ok', true, 'minutes', m, 'again', true);
  end if;
  if (select count(*) from public.studio_connect_passes p where p.uid = p_uid and p.created_at > now() - interval '1 day') >= greatest(coalesce(p_max, 0), 1) then
    return jsonb_build_object('error','limit'); end if;
  insert into public.studio_connect_passes (uid, hash, job, expires_at) values (p_uid, p_hash, p_job, now() + make_interval(mins => m));
  return jsonb_build_object('ok', true, 'minutes', m);
end $f$;
revoke all on function public.studio_connect_pass_open(uuid,text,uuid,integer,integer) from public, anon, authenticated;
grant execute on function public.studio_connect_pass_open(uuid,text,uuid,integer,integer) to service_role;

notify pgrst, 'reload schema';
select 'retry in the chat: closed to people ' || not (has_function_privilege('authenticated', 'public.studio_job_look(uuid,uuid,text,jsonb,integer)', 'execute') or has_function_privilege('anon', 'public.studio_connect_pass_open(uuid,text,uuid,integer,integer)', 'execute')) as done;
