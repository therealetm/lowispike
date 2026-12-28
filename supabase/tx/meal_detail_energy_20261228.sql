-- 28 Dec 2026: a chat photo of a meal with a big portion of nuts or cheese was refused every time.
-- meal-detail-core.js clean() has written "energy" ({rule, name, portion}, a note on calories, never a verdict) since 28 Oct 2026, but this rule
-- (supabase/proposals/meal_detail_20261025.sql) never learned the word, so the whole message failed on messages_meal_detail_ok.
-- Same function, one more allowed key with its own closed shape. Nothing else changes; rows already stored stay valid (it only allows more).
create or replace function public.lowi_meal_detail_ok(j jsonb) returns boolean
language sql immutable parallel safe set search_path = pg_catalog as $$
  select j is null or (
    jsonb_typeof(j) = 'object'
    and octet_length(j::text) <= 4096
    and not exists (select 1 from jsonb_object_keys(j) k
      where k not in ('v','name','lvl','bs','net','drink','verdict','rule','low','note','energy','items','total'))
    and (not (j ? 'energy') or (
      jsonb_typeof(j->'energy') = 'object'
      and not exists (select 1 from jsonb_each(j->'energy') e
        where e.key not in ('rule','name','portion') or jsonb_typeof(e.value) <> 'string')))
    and (not (j ? 'items') or (
      jsonb_typeof(j->'items') = 'array' and jsonb_array_length(j->'items') <= 8
      and not exists (select 1 from jsonb_array_elements(j->'items') e
        where jsonb_typeof(e) <> 'object'
           or exists (select 1 from jsonb_object_keys(e) k where k not in ('name','portion','v')))))
    and (not (j ? 'total') or (
      jsonb_typeof(j->'total') = 'object'
      and not exists (select 1 from jsonb_each(j->'total') t
        where t.key not in ('kcal','carbs','protein','fiber','sugar','fat') or jsonb_typeof(t.value) <> 'number')))
  )
$$;
select
  public.lowi_meal_detail_ok('{"v":1,"name":"x","lvl":"low","energy":{"rule":"policy.cheese_large","name":"feta","portion":"100 g"}}'::jsonb) as energy_ok,
  public.lowi_meal_detail_ok('{"v":1,"name":"x"}'::jsonb) as plain_ok,
  not public.lowi_meal_detail_ok('{"v":1,"weight":80}'::jsonb) as other_keys_refused,
  not public.lowi_meal_detail_ok('{"v":1,"energy":{"sleep":"x"}}'::jsonb) as other_energy_refused;
