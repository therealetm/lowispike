-- 5 Dec 2026: remove the two test reviews and the three review test accounts made for the end-to-end check.
delete from public.app_reviews where user_id in (select id from auth.users where email in ('review-test-20261205@lowispike.com','review-test2-20261205@lowispike.com','review-test3-20261205@lowispike.com'));
delete from auth.users where email in ('review-test-20261205@lowispike.com','review-test2-20261205@lowispike.com','review-test3-20261205@lowispike.com');
select json_build_object('test_users_left', (select count(*) from auth.users where email like 'review-test%-20261205@lowispike.com'),
  'public_reviews', (select count(*) from public.app_reviews_public), 'all_reviews', (select count(*) from public.app_reviews),
  'leftover_profiles', (select count(*) from public.profiles where id in ('5f62b229-66f9-449f-9c78-07b9d2862653','56661769-1d4c-4969-8838-152f5a387618','3cdead7c-1eb7-4476-b2ae-4c3ef4da3e97'))) as cleanup;
