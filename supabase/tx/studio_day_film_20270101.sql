-- 1 Jan 2027: "What I eat in a day" (DECISIONS.md). The job of such a film holds the names and numbers of a person's meals. Deleting a video
-- took only its files away, the order stayed as it was. Now the meals go with it (privacy.html says so). Everything else as in
-- studio_job_flow_20261229.sql. Safe to run again.
create or replace function public.studio_job_set(p_uid uuid, p_id uuid, p_state text, p_files jsonb default null)
returns boolean language plpgsql security definer set search_path = '' as $f$
declare n integer;
begin
  if p_state not in ('queued','working','ready','posted','deleted') then return false; end if;
  update public.studio_assistant_jobs j
     set state = p_state, updated_at = now(),
         files = case when p_files is null then j.files else p_files end,
         payload = case when p_state = 'deleted' then j.payload - 'day' - 'key' else j.payload end
   where j.id = p_id and j.uid = p_uid and j.state <> 'deleted'
     and (p_state in ('posted','deleted') or j.state in ('queued','working','ready'));
  get diagnostics n = row_count; return n > 0;
end $f$;
revoke all on function public.studio_job_set(uuid,uuid,text,jsonb) from public, anon, authenticated;
grant execute on function public.studio_job_set(uuid,uuid,text,jsonb) to service_role;
