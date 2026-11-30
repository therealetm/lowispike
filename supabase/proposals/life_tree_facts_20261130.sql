-- 30 Nov 2026 (Emmanuel: "people's birth dates ... we already have that data, so we can just use it. And then why should I manually
-- [say] when they passed away? We already have that mechanism"): for family who have a LOWiSPIKE account, the tree reads the birth
-- YEAR from their own account (the birthday every account must have) and whether they passed away from the keeper rule
-- (legacy_released), instead of asking. Only between family who are connected: we joined our trees, or they also have me in their tree.
-- Only the year leaves the account, never the day or month.
create or replace function public.life_tree_facts() returns table (person uuid, born smallint, gone boolean, died smallint)
language plpgsql stable security definer set search_path = public as $$
declare r record; y text; v text;
begin
  for r in
    select distinct t.person from life_tree t
     where t.owner = auth.uid() and t.person is not null and t.rel <> 'friend'
       and (exists (select 1 from life_tree t2 where t2.owner = t.person and t2.person = auth.uid())
            or exists (select 1 from life_tree_links l where l.status = 'joined' and ((l.a = auth.uid() and l.b = t.person) or (l.b = auth.uid() and l.a = t.person))))
  loop
    y := null;
    begin
      select s.data->>'lowispike.v2' into v from user_state s where s.id = r.person;
      if v is not null then y := substring(((v::jsonb)->'user'->>'bday') from '^(\d{4})'); end if;
    exception when others then y := null;
    end;
    person := r.person;
    born := case when y ~ '^\d{4}$' and y::int between 1900 and 2100 then y::smallint else null end;
    gone := legacy_released(r.person);
    died := case when gone then extract(year from legacy_release_at(r.person))::smallint else null end;
    return next;
  end loop;
end $$;
revoke all on function public.life_tree_facts() from public, anon;
grant execute on function public.life_tree_facts() to authenticated;
