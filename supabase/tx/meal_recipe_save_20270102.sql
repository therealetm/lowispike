-- 2 Jan 2027, "edit the meal, also after posting" (meal-edit.js; DECISIONS.md "A meal can be edited, before and after it is shared").
-- Somebody's recipe was written from the photo and its preparation was wrong; they could change foods and grams, not the steps.
--
-- What this adds (safe to run twice; nothing else changes):
--   public.meal_recipe_save(msg_id, lang, recipe)   the person's own words for their OWN Community meal. The same table the written
--                                     recipe lives in (public.meal_recipes), one row per language. The rows of the other languages were
--                                     written from the photo or from older words, so they go; lowi-ai photorecipe then translates
--                                     the person's own row instead of looking at the photo again ("own": true).
-- Only the poster can call it for a post, only a plain shape gets in: title, ing [{n, q}], steps [text], own.
create or replace function public.meal_recipe_save(msg_id text, lang text, recipe jsonb)
returns boolean language plpgsql security definer set search_path = '' as $$
declare me uuid := (select auth.uid()); clean jsonb; i jsonb; s jsonb; ttl text;
begin
  if me is null then raise exception 'sign in' using errcode = '42501'; end if;
  if not exists (select 1 from public.messages m where m.id::text = msg_id and m.user_id = me and m.body like U&'%\+01F37D %') then
    raise exception 'not allowed' using errcode = '42501'; end if;
  if lang is null or lang not in ('en', 'de', 'es') then raise exception 'bad lang' using errcode = '22023'; end if;
  if recipe is null or jsonb_typeof(recipe) <> 'object' or length(recipe::text) > 6000
     or jsonb_typeof(recipe->'ing') is distinct from 'array' or jsonb_typeof(recipe->'steps') is distinct from 'array'
     or jsonb_array_length(recipe->'ing') not between 1 and 14 or jsonb_array_length(recipe->'steps') > 10 then
    raise exception 'bad recipe' using errcode = '22023'; end if;
  ttl := left(translate(coalesce(recipe->>'title', ''), '<>', '  '), 80);
  select jsonb_agg(jsonb_build_object('n', left(translate(e->>'n', '<>', '  '), 60), 'q', left(translate(coalesce(e->>'q', ''), '<>', '  '), 24)) order by o)
    into i from jsonb_array_elements(recipe->'ing') with ordinality as t(e, o) where jsonb_typeof(e) = 'object' and btrim(coalesce(e->>'n', '')) <> '';
  select coalesce(jsonb_agg(left(translate(e #>> '{}', '<>', '  '), 300) order by o), '[]'::jsonb)
    into s from jsonb_array_elements(recipe->'steps') with ordinality as t(e, o) where jsonb_typeof(e) = 'string' and btrim(e #>> '{}') <> '';
  if i is null then raise exception 'bad recipe' using errcode = '22023'; end if;
  clean := jsonb_build_object('title', ttl, 'ing', i, 'steps', s);
  if recipe->'own' = 'true'::jsonb then clean := clean || '{"own": true}'::jsonb; end if;
  delete from public.meal_recipes r where r.message_id = msg_id;
  insert into public.meal_recipes (message_id, lang, recipe) values (msg_id, meal_recipe_save.lang, clean);
  return true;
end $$;
revoke all on function public.meal_recipe_save(text, text, jsonb) from public, anon;
grant execute on function public.meal_recipe_save(text, text, jsonb) to authenticated;
notify pgrst, 'reload schema';
