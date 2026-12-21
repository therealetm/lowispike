-- Read only, after ride_bests_20261221.sql: yes/no answers only (the deploy log is public). Every answer must be true.
select (select relrowsecurity from pg_class where oid = 'public.ride_bests'::regclass) as rls_on,
       has_table_privilege('authenticated', 'public.ride_bests', 'select') as members_read_the_board,
       not has_table_privilege('authenticated', 'public.ride_bests', 'insert') as members_cannot_insert,
       not has_table_privilege('authenticated', 'public.ride_bests', 'update') as members_cannot_update,
       not has_table_privilege('authenticated', 'public.ride_bests', 'delete') as members_cannot_delete,
       not has_table_privilege('anon', 'public.ride_bests', 'select') as guests_cannot_read,
       has_function_privilege('authenticated', 'public.ride_best_put(integer,integer,real,text)', 'execute') as members_can_put,
       not has_function_privilege('anon', 'public.ride_best_put(integer,integer,real,text)', 'execute') as guests_cannot_put;
