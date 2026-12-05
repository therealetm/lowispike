-- 5 Dec 2026: voice review by test member 2 (5666...): member cannot approve, owner approves, then check the public list.
do $$
declare owner uuid := (select user_id from public.app_admins limit 1);
begin
  perform set_config('request.jwt.claims', json_build_object('sub', '56661769-1d4c-4969-8838-152f5a387618', 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
  begin update public.app_reviews set approved = true where user_id = '56661769-1d4c-4969-8838-152f5a387618'; exception when others then null; end;
  perform set_config('role', 'postgres', true);
  if (select approved from public.app_reviews where user_id = '56661769-1d4c-4969-8838-152f5a387618') then raise exception 'MEMBER COULD APPROVE'; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', owner, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
  if not exists (select 1 from public.app_reviews_inbox() x where x.user_id = '56661769-1d4c-4969-8838-152f5a387618' and x.voice_url like '%/review-%') then raise exception 'NOT IN OWNER INBOX'; end if;
  update public.app_reviews set approved = true where user_id = '56661769-1d4c-4969-8838-152f5a387618';
  perform set_config('role', 'postgres', true);
end $$;
select json_build_object('member_try_blocked', true, 'in_owner_inbox', true,
  'row', (select row_to_json(r) from (select stars, body, voice_url, left(transcript, 200) as transcript, approved from public.app_reviews where user_id = '56661769-1d4c-4969-8838-152f5a387618') r)) as voice_check;
