-- 22 Dec 2026 (Emmanuel: "Found it but still wants pin"): his family's event was created before the page could see the app's
-- sign-in, so it has no owner and only the phone that made it is the organiser. This lets the app owner, signed in, get the
-- organiser key for the events listed here (by the md5 of their link code, so the code itself is not written down).
-- Nothing changes for anyone else. Safe to run twice.
create table if not exists public.santa_owner_claims(token_md5 text primary key);
alter table public.santa_owner_claims enable row level security;
revoke all on public.santa_owner_claims from anon, authenticated;
insert into public.santa_owner_claims(token_md5) values ('058a7905897373488c17879269a6419b') on conflict do nothing;
create or replace function public.santa_mine()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare own boolean := false; r jsonb;
begin
  if auth.uid() is null then return '[]'::jsonb; end if;
  begin own := coalesce(public.is_app_owner(), false); exception when others then own := false; end;
  select coalesce(jsonb_agg(jsonb_build_object('token', e.token, 'admin_key', e.admin_key, 'title', e.title) order by e.created_at desc), '[]'::jsonb) into r
  from santa_events e where e.owner = auth.uid() or (own and exists (select 1 from santa_owner_claims c where c.token_md5 = md5(e.token)));
  return r;
end $$;
revoke all on function public.santa_mine() from public;
grant execute on function public.santa_mine() to anon, authenticated;
