select 'claim table has a row' as check, (select count(*) from public.santa_owner_claims) >= 1 as ok
union all select 'the claimed event exists', exists(select 1 from public.santa_events e join public.santa_owner_claims c on c.token_md5 = md5(e.token))
union all select 'claims not readable by users', not has_table_privilege('authenticated', 'public.santa_owner_claims', 'select');
