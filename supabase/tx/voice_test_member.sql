-- 5 Dec 2026: Misty voice live test. Lets the anonymous test account "Voice Test bot" into Studio (test account, flagged lowi_test).
update auth.users set raw_app_meta_data = coalesce(raw_app_meta_data,'{}'::jsonb) || '{"lowi_member_grant":true}'::jsonb
 where id = '8090ffec-eced-4a29-9d1c-7673f6be91a9' and is_anonymous;
select count(*) as granted from auth.users where id = '8090ffec-eced-4a29-9d1c-7673f6be91a9' and (raw_app_meta_data->>'lowi_member_grant')::boolean;
