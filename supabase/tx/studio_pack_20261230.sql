-- 30 Dec 2026: many texts for the camera in one errand (studio-ai "pack", DECISIONS.md "30 Dec 2026: many texts at once"). The job lies
-- waiting although nobody is connected: the person carries the address to their assistant themselves (studio/pack.js). Only a job that
-- says so (body.wait) may; every other ask still needs a connected assistant. The rest of the function is exactly as in
-- studio_ai_asks_20261230.sql. Safe to run twice.
create or replace function public.studio_ask_put(p_uid uuid, p_ask uuid, p_step text, p_kind text, p_place text, p_title text, p_body jsonb, p_keep jsonb, p_open integer, p_day integer)
returns jsonb language plpgsql security definer set search_path = '' as $f$
declare r public.studio_ai_asks%rowtype; old jsonb; w text; fresh boolean := false;
begin
  if p_uid is null or p_ask is null or p_body is null or jsonb_typeof(p_body) <> 'object' then return jsonb_build_object('error', 'bad'); end if;
  perform pg_advisory_xact_lock(hashtextextended('studio_ask:' || p_uid::text, 0));
  perform public.studio_ask_tidy(p_uid);
  select * into r from public.studio_ai_asks a where a.uid = p_uid and a.ask = p_ask and a.step = p_step;
  if not found then
    if p_body->'wait' is distinct from 'true'::jsonb and not exists (select 1 from public.studio_connect_links l where l.uid = p_uid and l.off_at is null) then return jsonb_build_object('error', 'connect'); end if;
    with gone as (delete from public.studio_ai_asks a where a.uid = p_uid and a.created_at < now() - interval '2 days' returning a.body)
      select jsonb_agg(f->>'path') into old from gone g, jsonb_array_elements((case when jsonb_typeof(g.body->'files') = 'array' then g.body->'files' else '[]'::jsonb end) || (case when g.body ? 'out' then jsonb_build_array(g.body->'out') else '[]'::jsonb end)) f where f->>'path' is not null;
    if (select count(*) from public.studio_ai_asks a where a.uid = p_uid and a.state in ('queued', 'working')) >= greatest(coalesce(p_open, 0), 1) then return jsonb_build_object('error', 'full', 'old', old); end if;
    if (select count(*) from public.studio_ai_asks a where a.uid = p_uid and a.created_at > now() - interval '1 day') >= greatest(coalesce(p_day, 0), 1) then return jsonb_build_object('error', 'day', 'old', old); end if;
    begin
      insert into public.studio_ai_asks (uid, ask, step, kind, place, title, body, keep)
        values (p_uid, p_ask, p_step, p_kind, left(coalesce(p_place, ''), 60), left(coalesce(p_title, ''), 160), p_body, p_keep) returning * into r;
    exception when check_violation then return jsonb_build_object('error', 'bad', 'old', old); end;
    fresh := true;
    /* knocked at most every 20 seconds */
    update public.studio_ai_line l set woke_at = now() where l.uid = p_uid and l.wake is not null and l.until < now() and (l.woke_at is null or l.woke_at < now() - interval '20 seconds') returning l.wake into w;
  end if;
  return jsonb_build_object('id', r.id, 'step', r.step, 'state', r.state, 'answer', r.answer, 'keep', r.keep, 'why', r.why, 'new', fresh, 'old', old, 'wake', w);
end $f$;
revoke all on function public.studio_ask_put(uuid, uuid, text, text, text, text, jsonb, jsonb, integer, integer) from public, anon, authenticated;
grant execute on function public.studio_ask_put(uuid, uuid, text, text, text, text, jsonb, jsonb, integer, integer) to service_role;
