-- Read only, after page_kit_pics_20261225.sql: yes/no answers only (the deploy log is public). Every answer must be true.
-- Nothing is stored: page_kit_clean only looks at the kit it is handed and touches no table, and the member id below is made up and
-- belongs to nobody. The block keeps its answers in a setting of this one database session (gone when the session ends) so that the
-- select below can show them; an answer that shows as empty means the two statements did not run in one session: run the file again
-- in one go (live_rule_is_the_new_one and the three rights do not depend on it).
do $$
declare
  me text := '00000000-0000-4000-8000-0000000025c5'; other text := '00000000-0000-4000-8000-00000000aaaa';
  base text := 'https://vnfwmifmsfecascwaody.supabase.co/storage/v1/object/public/media/';
  r jsonb := '{}'::jsonb; k jsonb; c record;
begin
  -- a picture in the caller's own folder and a label of 16 characters are kept
  begin
    k := public.page_kit_clean(jsonb_build_object('links', jsonb_build_array(jsonb_build_object('t', 'Shop', 'u', 'https://lena-kocht.example/shop',
      'p', base || me || '/link-0123456789abcdef0123.jpg', 'g', 'Sixteen letters!'))), me::uuid);
    r := r || jsonb_build_object('own_folder_kept', (k #>> '{links,0,p}') = base || me || '/link-0123456789abcdef0123.jpg', 'label_of_16_kept', (k #>> '{links,0,g}') = 'Sixteen letters!');
  exception when others then r := r || jsonb_build_object('own_folder_kept', false, 'label_of_16_kept', false); end;
  -- with a meal photo and a link picture, the link picture is the one kept; a meal photo alone is kept as before
  begin
    k := public.page_kit_clean(jsonb_build_object('links', jsonb_build_array(
      jsonb_build_object('t', 'A', 'u', 'https://lena-kocht.example/a', 'm', base || me || '/meal-abcd1234.jpg', 'p', base || me || '/link-0123456789abcdef0123.webp'),
      jsonb_build_object('t', 'B', 'u', 'https://lena-kocht.example/b', 'm', base || me || '/meal-abcd1234.jpg'))), me::uuid);
    r := r || jsonb_build_object('picture_wins_over_meal_photo', (k #> '{links,0}') ? 'p' and not ((k #> '{links,0}') ? 'm'), 'meal_photo_alone_kept', (k #>> '{links,1,m}') = base || me || '/meal-abcd1234.jpg' and not ((k #> '{links,1}') ? 'p'));
  exception when others then r := r || jsonb_build_object('picture_wins_over_meal_photo', false, 'meal_photo_alone_kept', false); end;
  -- refused, each with the field and the reason
  for c in select * from (values
      ('foreign_folder_refused', 'p', base || other || '/link-0123456789abcdef0123.jpg', 'page_kit|links.0.p|photo'),
      ('foreign_host_refused', 'p', 'https://lena-kocht.example/storage/v1/object/public/media/' || me || '/link-0123456789abcdef0123.jpg', 'page_kit|links.0.p|photo'),
      ('other_file_kind_refused', 'p', base || me || '/link-0123456789abcdef0123.svg', 'page_kit|links.0.p|photo'),
      ('meal_name_as_picture_refused', 'p', base || me || '/meal-abcd1234.jpg', 'page_kit|links.0.p|photo'),
      ('query_string_refused', 'p', base || me || '/link-0123456789abcdef0123.jpg?x=1', 'page_kit|links.0.p|photo'),
      ('label_of_17_refused', 'g', 'Seventeen letters', 'page_kit|links.0.g|long')) as t(name, k, v, want) loop
    begin
      perform public.page_kit_clean(jsonb_build_object('links', jsonb_build_array(jsonb_build_object('t', 'Shop', 'u', 'https://lena-kocht.example/shop', c.k, c.v))), me::uuid);
      r := r || jsonb_build_object(c.name, false);
    exception when sqlstate 'PKIT1' then r := r || jsonb_build_object(c.name, sqlerrm = c.want);
      when others then r := r || jsonb_build_object(c.name, false); end;
  end loop;
  perform set_config('lowi.page_kit_pics_check', r::text, false);
end $$;
select (c ->> 'own_folder_kept')::boolean as own_folder_kept,
       (c ->> 'label_of_16_kept')::boolean as label_of_16_kept,
       (c ->> 'picture_wins_over_meal_photo')::boolean as picture_wins_over_meal_photo,
       (c ->> 'meal_photo_alone_kept')::boolean as meal_photo_alone_kept,
       (c ->> 'foreign_folder_refused')::boolean as foreign_folder_refused,
       (c ->> 'foreign_host_refused')::boolean as foreign_host_refused,
       (c ->> 'other_file_kind_refused')::boolean as other_file_kind_refused,
       (c ->> 'meal_name_as_picture_refused')::boolean as meal_name_as_picture_refused,
       (c ->> 'query_string_refused')::boolean as query_string_refused,
       (c ->> 'label_of_17_refused')::boolean as label_of_17_refused,
       (select p.prosrc like '%/link-[A-Za-z0-9_-]{4,80}%' and p.prosrc like '%page_kit_txt(e->''g'', 16,%' from pg_proc p join pg_namespace n on n.oid = p.pronamespace
         where n.nspname = 'public' and p.proname = 'page_kit_clean') as live_rule_is_the_new_one,
       not has_function_privilege('anon', 'public.page_kit_clean(jsonb, uuid)', 'execute') as guests_cannot_call_the_rule,
       not has_function_privilege('authenticated', 'public.page_kit_clean(jsonb, uuid)', 'execute') as members_cannot_call_the_rule_directly,
       not has_function_privilege('anon', 'public.page_kit_set(jsonb)', 'execute') as guests_cannot_save,
       (select count(*) from public.page_kits where user_id = '00000000-0000-4000-8000-0000000025c5') = 0 as nothing_was_stored
from (select coalesce(nullif(current_setting('lowi.page_kit_pics_check', true), ''), '{}')::jsonb as c) s;
