-- Read only, after supabase/proposals/ride_races_20261209.sql (TICKETS.md LS-RIDE-RACE-SERVER). Yes/no answers and a count only.
select to_regclass('public.ride_races') is not null as table_there,
       (select relrowsecurity from pg_class where oid = 'public.ride_races'::regclass) as rls_on,
       not has_table_privilege('anon', 'public.ride_races', 'select') as guests_read_nothing,
       not has_table_privilege('authenticated', 'public.ride_races', 'update') as people_cannot_update,
       not has_table_privilege('authenticated', 'public.ride_races', 'delete') as people_cannot_delete,
       not has_column_privilege('authenticated', 'public.ride_races', 'created_at', 'insert') as created_at_not_writable,
       has_column_privilege('authenticated', 'public.ride_races', 'to_uid', 'insert') as people_can_invite,
       has_function_privilege('authenticated', 'public.ride_race_result(uuid,integer,integer,real)', 'execute') as people_can_send_result,
       not has_function_privilege('anon', 'public.ride_race_result(uuid,integer,integer,real)', 'execute') as guests_cannot_send_result,
       (select count(*) from pg_policies where schemaname = 'public' and tablename = 'ride_races') as policies;
