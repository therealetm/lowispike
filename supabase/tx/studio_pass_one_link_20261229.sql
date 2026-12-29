-- 29 Dec 2026 (evening): one address for the whole life of a job (DECISIONS.md "The assistant gets what the rules assume").
-- The person had to paste a second link after "Approve". The function studio-mcp now works out the address of a job from the job
-- itself, so asking again gives the same one. This is the database's half: opening an address that is there already is a yes
-- (its time starts again, the count of today's calls too), not an error and not a second row. An address that has ended, because
-- the person switched the assistant off or because its seven days are over, stays ended: {error: 'ended'}, and the function takes
-- the next one. Service role only, like every function here. Safe to run twice.
create or replace function public.studio_connect_pass_open(p_uid uuid, p_hash text, p_job uuid, p_minutes integer, p_max integer)
returns jsonb language plpgsql security definer set search_path = '' as $f$
declare m integer := least(greatest(coalesce(p_minutes, 0), 10), 1440); r public.studio_connect_passes%rowtype;
begin
  if p_uid is null or p_hash is null or p_hash !~ '^[0-9a-f]{64}$' then return jsonb_build_object('error','bad'); end if;
  if not public.studio_member_uid(p_uid) then return jsonb_build_object('error','members'); end if;
  if p_job is not null and not exists (select 1 from public.studio_assistant_jobs j where j.id = p_job and j.uid = p_uid and j.state in ('queued','working','preview_ready','approved')) then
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

select 'one link ok' as done, (select count(*) from public.studio_connect_passes) as passes;
