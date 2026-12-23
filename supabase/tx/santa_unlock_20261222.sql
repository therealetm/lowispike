-- 23 Dec 2026 (Emmanuel: "it's still asking me for a pin"): a private organiser link. The owner got a secret in his chat; only
-- its md5 is kept here. Opening the family link with that secret (?k=) returns the organiser key for that one event, with no
-- sign-in. Nothing changes for anyone else. Safe to run twice.
alter table public.santa_owner_claims add column if not exists key_md5 text;
update public.santa_owner_claims set key_md5 = '995266d1674b0eeb364a306ec7d3b229' where token_md5 = '058a7905897373488c17879269a6419b';
create or replace function public.santa_unlock(p_token text, p_key text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare e santa_events;
begin
  if p_token is null or p_key is null or length(p_key) < 24 then raise exception 'santa: not admin'; end if;
  select * into e from santa_events where token = p_token;
  if not found or not exists (select 1 from santa_owner_claims c where c.token_md5 = md5(e.token) and c.key_md5 is not null and c.key_md5 = md5(p_key)) then raise exception 'santa: not admin'; end if;
  return jsonb_build_object('token', e.token, 'admin_key', e.admin_key, 'title', e.title);
end $$;
revoke all on function public.santa_unlock(text, text) from public;
grant execute on function public.santa_unlock(text, text) to anon, authenticated;
