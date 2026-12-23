select 'santa_unlock exists' as check, exists(select 1 from pg_proc where proname = 'santa_unlock') as ok
union all select 'the event has a private key set', exists(select 1 from public.santa_events e join public.santa_owner_claims c on c.token_md5 = md5(e.token) where c.key_md5 is not null);
