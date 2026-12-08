-- Read only, after the lock switch SQL: is everything where it should be? Yes/no answers only (the deploy log is public).
-- Every answer except open_now must be true.
select public.studio_open() as open_now,
       (select count(*) from public.studio_settings) = 1 as one_row,
       position('members_only' in pg_get_functiondef('public.ai_take(text,text,int,int)'::regprocedure)) = 0 as limiter_only_counts,
       public.ai_tier('ip:1.2.3.4') = 0 as unknown_callers_lowest_step,
       not has_function_privilege('anon', 'public.studio_open_set(boolean)', 'execute') as guests_cannot_flip,
       has_function_privilege('authenticated', 'public.studio_open_set(boolean)', 'execute') as owner_can_reach_switch,
       has_function_privilege('anon', 'public.studio_open()', 'execute') as everyone_can_read_switch,
       not has_function_privilege('authenticated', 'public.ai_take(text,text,int,int)', 'execute') as people_cannot_call_limiter,
       not has_function_privilege('authenticated', 'public.ai_tier(text)', 'execute') as people_cannot_ask_who_pays,
       not has_function_privilege('authenticated', 'public.studio_paid_count()', 'execute') as people_cannot_count_payers,
       not has_function_privilege('authenticated', 'public.studio_member_uid(uuid)', 'execute') as people_cannot_ask_membership,
       not has_table_privilege('authenticated', 'public.studio_settings', 'select') as people_cannot_read_table,
       not has_table_privilege('anon', 'public.studio_settings', 'update') as guests_cannot_write_table,
       has_function_privilege('service_role', 'public.ai_take(text,text,int,int)', 'execute') as server_can_count,
       has_function_privilege('service_role', 'public.studio_member_uid(uuid)', 'execute') as server_can_ask_membership;
