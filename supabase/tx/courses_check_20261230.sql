/* read only, counts only: the mini course tables are there and closed; how far the video recipes are */
select (select count(*) from public.courses) as courses, has_table_privilege('anon','public.courses','select') as anon_reads, has_function_privilege('anon','public.course_save(jsonb)','execute') as anon_saves, has_function_privilege('anon','public.courses_list()','execute') as anon_lists,
  (select jsonb_object_agg(k, n) from (select state || coalesce(':' || split_part(why, ':', 1), '') as k, count(*) as n from public.video_recipes group by 1) x) as recipes;
