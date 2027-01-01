-- 1 Jan 2027: "Edit with the assistant" (DECISIONS.md). Emmanuel: "it sends the finished video back ... cuts out the pauses, the mistakes,
-- repetitive words, and cuts it so it's perfect for sharing. It adds in background music ... does it want one word captions, a text on screen."
--   studio_job_edit   ask:  the person tapped Edit on a finished video. The finished video stays. reports.edit = {at}; an open Retry ends
--                     seen: the assistant opened it. reports.edit.seen
--                     step: what it is doing (editing, uploading, stuck with why). reports.edit.step, step_at, why
--                     put:  the cut video is here: a file of its own (of: 'edited') BESIDE the finished one, never in its place.
--                           reports.edited = {at, sec, did, song, song_link}. Sent again within the day it takes the place of the last cut
--                     off:  the person does not want it after all
--   Only within a day after the person's own tap. No video seconds are counted: nothing is generated.
-- Service role only. Safe to run twice.
create or replace function public.studio_job_edit(p_uid uuid, p_id uuid, p_what text, p_set jsonb default null)
returns jsonb language plpgsql security definer set search_path = '' as $f$
declare r public.studio_assistant_jobs%rowtype; live boolean; e jsonb; fs jsonb; f jsonb;
begin
  if p_what is null or p_what not in ('ask','seen','step','put','off') then return jsonb_build_object('error','bad'); end if;
  if octet_length(coalesce(p_set::text, '')) > 4000 then return jsonb_build_object('error','bad'); end if;
  select * into r from public.studio_assistant_jobs j where j.id = p_id and j.uid = p_uid and j.state = 'official_ready' for update;
  if not found then return jsonb_build_object('error','not_there'); end if;
  if p_what = 'ask' then
    update public.studio_assistant_jobs j set reports = (coalesce(j.reports, '{}'::jsonb) - 'look') || jsonb_build_object('edit', jsonb_build_object('at', now())), updated_at = now() where j.id = r.id;
    return jsonb_build_object('state','official_ready');
  elsif p_what = 'off' then
    update public.studio_assistant_jobs j set reports = coalesce(j.reports, '{}'::jsonb) - 'edit', updated_at = now() where j.id = r.id;
    return jsonb_build_object('state','official_ready');
  end if;
  e := r.reports->'edit';
  live := case when e->>'at' is not null then (e->>'at')::timestamptz > now() - interval '24 hours' else false end;
  if not live then return jsonb_build_object('error','not_asked'); end if;
  if p_what = 'seen' then
    if e->>'seen' is null then e := e || jsonb_build_object('seen', now()); end if;
  elsif p_what = 'step' then
    if coalesce(p_set->>'step','') not in ('editing','uploading','stuck') then return jsonb_build_object('error','bad'); end if;
    e := (e - 'why') || jsonb_strip_nulls(jsonb_build_object('seen', coalesce(e->'seen', to_jsonb(now())), 'step', p_set->>'step', 'step_at', now(), 'why', nullif(left(coalesce(p_set->>'why',''), 300), '')));
  else
    f := p_set->'file';
    if f is null or jsonb_typeof(f) <> 'object' or f->>'path' is distinct from p_uid::text || '/' || p_id::text || '/edited.mp4' then return jsonb_build_object('error','bad'); end if;
    select coalesce(jsonb_agg(x.doc order by x.o), '[]'::jsonb) into fs from jsonb_array_elements(r.files) with ordinality as x(doc, o)
     where x.doc->>'path' is distinct from f->>'path' and coalesce(x.doc->>'of','') <> 'edited';
    fs := jsonb_build_array(jsonb_build_object('path', f->>'path', 'kind', 'video', 'name', 'edited.mp4', 'of', 'edited')) || fs;
    e := (e - 'step' - 'step_at' - 'why') || jsonb_build_object('seen', coalesce(e->'seen', to_jsonb(now())), 'done', now());
    update public.studio_assistant_jobs j set files = fs, updated_at = now(),
        reports = j.reports || jsonb_build_object('edit', e, 'edited', jsonb_strip_nulls(jsonb_build_object('at', now(), 'sec', p_set->'sec', 'did', p_set->'did', 'song', p_set->'song', 'song_link', p_set->'song_link'))) where j.id = r.id;
    return jsonb_build_object('state','official_ready','again', r.reports ? 'edited');
  end if;
  update public.studio_assistant_jobs j set reports = j.reports || jsonb_build_object('edit', e), updated_at = now() where j.id = r.id;
  return jsonb_build_object('state','official_ready');
end $f$;
revoke all on function public.studio_job_edit(uuid,uuid,text,jsonb) from public, anon, authenticated;
grant execute on function public.studio_job_edit(uuid,uuid,text,jsonb) to service_role;

notify pgrst, 'reload schema';
select 'edit in the chat: closed to people ' || not (has_function_privilege('authenticated', 'public.studio_job_edit(uuid,uuid,text,jsonb)', 'execute') or has_function_privilege('anon', 'public.studio_job_edit(uuid,uuid,text,jsonb)', 'execute')) as done;
