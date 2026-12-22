-- 22 Dec 2026 (Emmanuel: "open it so it's no password so I can check what everyone's gift was"): the organiser's overview.
-- One read for the organiser only (the event's admin key, or the signed-in creator): every person, their wishes and, once the
-- names are drawn, who they give to. Family members still need their own PIN; nothing changes for them. Read-only, safe to re-run.
create or replace function public.santa_overview(p_token text, p_admin text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare e santa_events;
begin
  select * into e from santa_events where token = p_token;
  if not found then raise exception 'santa: no event'; end if;
  if not ((p_admin is not null and p_admin = e.admin_key) or (e.owner is not null and e.owner = auth.uid())) then raise exception 'santa: not admin'; end if;
  return jsonb_build_object('drawn', e.draw_at is not null, 'people', coalesce((select jsonb_agg(jsonb_build_object(
    'id', p.id, 'name', p.name, 'age', p.age, 'wishes', p.wishes, 'to', p.recipient, 'budget', coalesce(p.budget, santa_budget(p.age, e.cap))) order by p.pos, p.name)
    from santa_people p where p.event_id = e.id), '[]'::jsonb));
end $$;
revoke all on function public.santa_overview(text, text) from public;
grant execute on function public.santa_overview(text, text) to anon, authenticated;
