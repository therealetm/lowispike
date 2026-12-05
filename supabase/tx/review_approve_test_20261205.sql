-- 5 Dec 2026: end-to-end check of review approval with the test member review-test-20261205@lowispike.com (5f62b229...).
-- 1) the member tries to approve their own review (must stay unapproved), 2) the owner sees it in the inbox and approves it.
do $$
declare owner uuid := (select user_id from public.app_admins limit 1);
begin
  perform set_config('request.jwt.claims', json_build_object('sub', '5f62b229-66f9-449f-9c78-07b9d2862653', 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
  begin
    update public.app_reviews set approved = true where user_id = '5f62b229-66f9-449f-9c78-07b9d2862653';
  exception when others then raise notice 'member approve refused: %', sqlerrm;
  end;
  perform set_config('role', 'postgres', true);
end $$;
select json_build_object('after_member_try', (select approved from public.app_reviews where user_id = '5f62b229-66f9-449f-9c78-07b9d2862653')) as step1;
do $$
declare owner uuid := (select user_id from public.app_admins limit 1); n int;
begin
  perform set_config('request.jwt.claims', json_build_object('sub', owner, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
  select count(*) into n from public.app_reviews_inbox() x where x.user_id = '5f62b229-66f9-449f-9c78-07b9d2862653';
  raise notice 'owner inbox has it: %', n;
  update public.app_reviews set approved = true, hidden = false where user_id = '5f62b229-66f9-449f-9c78-07b9d2862653';
  perform set_config('role', 'postgres', true);
end $$;
select json_build_object('in_owner_inbox', (select count(*) from public.app_reviews r where r.user_id = '5f62b229-66f9-449f-9c78-07b9d2862653'),
  'approved', (select approved from public.app_reviews where user_id = '5f62b229-66f9-449f-9c78-07b9d2862653'),
  'row', (select row_to_json(r) from (select stars, body, voice_url, left(transcript, 200) as transcript, approved, hidden from public.app_reviews where user_id = '5f62b229-66f9-449f-9c78-07b9d2862653') r)) as step2;
