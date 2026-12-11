-- read-only, counts and yes/no only (public log)
select (select count(*) from public.santa_events) as events, (select count(*) from public.santa_people) as people,
  (select count(*) from public.santa_people where pin is null) as people_without_pin,
  (select count(*) from public.santa_people where recipient is not null) as people_paired,
  (select count(*) from public.santa_people where jsonb_array_length(wishes) > 0) as people_with_wishes,
  (select count(*) from pg_proc where proname = 'santa_state' and pronargs = 5) as state_v2,
  has_function_privilege('anon', 'public.santa_pin_ok(uuid,text)', 'execute') as anon_can_call_pin_ok;
