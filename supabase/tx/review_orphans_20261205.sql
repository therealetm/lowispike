-- 5 Dec 2026: review voice notes that were uploaded but whose review never saved (read only)
select json_agg(json_build_object('name', o.name, 'at', o.created_at, 'who', coalesce(p.name, '?'), 'test', coalesce(p.test, false)))
  from storage.objects o left join public.profiles p on p.id::text = split_part(o.name, '/', 1)
 where o.bucket_id = 'media' and o.name like '%/review-%';
