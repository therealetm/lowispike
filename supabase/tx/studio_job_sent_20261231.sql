-- 31 Dec 2026, 13:38: "the app notices that it was told" (DECISIONS.md). The person sent the message in their assistant's chat, and the app still
-- asked them to send it.
--   studio_job_sent   the person tapped the button that copies the message and opens the assistant: when. reports.sent
--   studio_job_seen   as before; but when the address is opened AFTER such a tap, the clock starts again: an older look (it was still
--                     waiting for the OK) no longer hides that it has come now
--   studio_job_begun  true once for every OK: the first moment the assistant has it. The function then tells the person's phones
-- Comes after studio_job_official_20261230.sql and before the function studio-mcp. Service role only. Safe to run twice.

create or replace function public.studio_job_sent(p_uid uuid, p_id uuid, p_on boolean default true)
returns jsonb language plpgsql security definer set search_path = '' as $f$
declare st text;
begin
  update public.studio_assistant_jobs j
     set reports = case when p_on then j.reports || jsonb_build_object('sent', now()) else j.reports - 'sent' end, updated_at = now()
   where j.id = p_id and j.uid = p_uid and j.state in ('queued','working','approved') returning j.state into st;
  if st is null then return null; end if;
  return jsonb_build_object('state', st);
end $f$;

create or replace function public.studio_job_seen(p_uid uuid, p_id uuid, p_pick boolean)
returns jsonb language plpgsql security definer set search_path = '' as $f$
declare r public.studio_assistant_jobs%rowtype; pick jsonb := jsonb_build_object('stage','picked_up','at',now(),'by','open'); told timestamptz; again boolean;
begin
  select * into r from public.studio_assistant_jobs j where j.id = p_id and j.uid = p_uid and j.state <> 'deleted' for update;
  if not found then return null; end if;
  told := (r.reports->>'sent')::timestamptz;
  again := told is not null and r.progress->>'by' = 'open';
  if p_pick and (r.state = 'queued' or (again and r.state = 'working' and told > r.started_at)) then
    update public.studio_assistant_jobs j set state = 'working', started_at = case when again then now() else coalesce(j.started_at, now()) end, seen_at = now(), progress = pick, updated_at = now() where j.id = r.id returning * into r;
  elsif p_pick and r.state = 'approved' and (r.official_started_at is null or (again and told > r.official_started_at)) then
    update public.studio_assistant_jobs j set official_started_at = now(), seen_at = now(), progress = pick, updated_at = now() where j.id = r.id returning * into r;
  else
    update public.studio_assistant_jobs j set seen_at = now() where j.id = r.id;
  end if;
  return jsonb_build_object('state', r.state, 'always', public.studio_assistant_always(p_uid, null));
end $f$;

create or replace function public.studio_job_begun(p_uid uuid, p_id uuid)
returns boolean language plpgsql security definer set search_path = '' as $f$
begin
  update public.studio_assistant_jobs j set reports = j.reports || jsonb_build_object('begun', j.approved_at)
   where j.id = p_id and j.uid = p_uid and j.state = 'approved' and j.official_started_at is not null and j.approved_at is not null
     and j.approved_by is distinct from 'always' and (j.reports->'begun') is distinct from to_jsonb(j.approved_at);
  return found;
end $f$;

revoke all on function public.studio_job_sent(uuid,uuid,boolean), public.studio_job_seen(uuid,uuid,boolean), public.studio_job_begun(uuid,uuid) from public, anon, authenticated;
grant execute on function public.studio_job_sent(uuid,uuid,boolean), public.studio_job_seen(uuid,uuid,boolean), public.studio_job_begun(uuid,uuid) to service_role;
