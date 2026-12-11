-- read-only before the change: counts only
select (select count(*) from public.santa_events) as events, (select count(*) from public.santa_people) as people,
  (select count(*) from public.santa_people where recipient is not null) as people_paired,
  (select count(*) from public.santa_people where jsonb_array_length(wishes) > 0) as people_with_wishes;
