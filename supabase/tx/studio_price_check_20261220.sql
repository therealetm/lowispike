-- Read only, after studio_price_20261220.sql: yes/no answers only (the deploy log is public). Every answer must be true.
select (select count(*) from public.studio_settings) = 1 as one_row,
       (public.studio_price() ? 'currency') and not (public.studio_price() ? 'stripe_price') as price_readable_without_stripe_id,
       has_function_privilege('anon', 'public.studio_price()', 'execute') as everyone_can_read_price,
       not has_function_privilege('anon', 'public.studio_price_set(integer,text,text)', 'execute') as guests_cannot_set_price,
       has_function_privilege('authenticated', 'public.studio_price_set(integer,text,text)', 'execute') as owner_can_reach_price,
       not has_table_privilege('authenticated', 'public.studio_settings', 'select') as people_cannot_read_table;
