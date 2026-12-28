-- 28 Dec 2026: read-only check, no names, no ids, no message text. Which rules can refuse a chat photo, and does the meal-detail rule know "energy"?
select
  public.lowi_meal_detail_ok('{"v":1,"name":"x","lvl":"low"}'::jsonb) as plain_ok,
  public.lowi_meal_detail_ok('{"v":1,"name":"x","lvl":"low","energy":{"rule":"policy.cheese_large","name":"feta","portion":"100 g"}}'::jsonb) as energy_ok,
  (select string_agg(conname || ':' || contype::text, ', ' order by conname) from pg_constraint where conrelid = 'public.messages'::regclass) as rules,
  (select string_agg(pg_get_constraintdef(oid), ' ; ' order by conname) from pg_constraint where conrelid = 'public.messages'::regclass and contype = 'c') as checks,
  (select string_agg(tgname, ', ' order by tgname) from pg_trigger where tgrelid = 'public.messages'::regclass and not tgisinternal) as triggers,
  (select string_agg(policyname || '=' || permissive || ':' || coalesce(with_check, ''), ' ; ' order by policyname) from pg_policies where schemaname = 'public' and tablename = 'messages' and cmd in ('INSERT','ALL')) as may_write,
  (select count(*) from public.messages where created_at > now() - interval '30 days' and body like '%/meal-%') as meal_posts_30d,
  (select count(*) from public.messages where created_at > now() - interval '30 days' and body like '%/meal-%' and meal is null) as without_details_30d,
  (select count(*) from public.messages where meal ? 'energy') as with_energy_ever,
  (select count(*) from storage.objects o where o.bucket_id = 'media' and o.created_at > now() - interval '30 days' and o.name ~ '/meal-[^/]+$' and not exists (select 1 from public.messages m where position(o.name in m.body) > 0)) as pictures_without_message_30d,
  (select count(*) from storage.objects o where o.bucket_id = 'media' and o.created_at > now() - interval '30 days' and o.name ~ '/chat-[^/]+$' and not exists (select 1 from public.messages m where position(o.name in m.body) > 0)) as chat_pictures_without_message_30d;
