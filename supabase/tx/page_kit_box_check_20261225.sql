-- Read only, after page_kit_box_20261225.sql: yes/no answers only (the deploy log is public). Every answer must be true.
-- Nothing is stored: page_kit_clean only looks at the kit it is handed and touches no table, and the member id below is made up and
-- belongs to nobody. The block keeps its answers in a setting of this one database session (gone when the session ends) so that the
-- select below can show them; an answer that shows as empty means the two statements did not run in one session: run the file again
-- in one go (live_rule_is_the_new_one and the three rights do not depend on it).
do $$
declare
  me text := '00000000-0000-4000-8000-0000000025b0'; other text := '00000000-0000-4000-8000-00000000aaaa';
  base text := 'https://vnfwmifmsfecascwaody.supabase.co/storage/v1/object/public/media/';
  shop jsonb := jsonb_build_object('t', 'Shop', 'u', 'https://lena-kocht.example/shop');
  r jsonb := '{}'::jsonb; k jsonb; c record; six jsonb; many jsonb;
begin
  -- a link with three things inside: names, lines, a picture in the caller's own folder, a recipe photo and the Ad mark are kept, in their order
  begin
    k := public.page_kit_clean(jsonb_build_object('links', jsonb_build_array(jsonb_build_object('t', 'Lena''s Kitchen', 'u', 'https://lena-kocht.example/', 'g', 'My brand', 'c', jsonb_build_array(
      jsonb_build_object('t', 'Shop', 'u', 'https://lena-kocht.example/shop', 's', 'Knives and pans', 'p', base || me || '/link-0123456789abcdef0123.jpg', 'ad', true),
      jsonb_build_object('t', 'Cookbook', 'u', 'https://lena-kocht.example/book', 'm', base || me || '/meal-abcd1234.jpg'),
      jsonb_build_object('t', 'Courses', 'u', 'https://lena-kocht.example/courses', 'm', base || me || '/meal-abcd1234.jpg', 'p', base || me || '/link-0123456789abcdef0123.webp', 'k', 'shop', 'g', 'New', 'f', true))))), me::uuid);
    r := r || jsonb_build_object('three_things_kept_in_order', jsonb_array_length(k #> '{links,0,c}') = 3 and (k #>> '{links,0,c,0,t}') = 'Shop' and (k #>> '{links,0,c,1,t}') = 'Cookbook' and (k #>> '{links,0,c,2,t}') = 'Courses',
      'line_picture_and_ad_kept', (k #>> '{links,0,c,0,s}') = 'Knives and pans' and (k #>> '{links,0,c,0,p}') = base || me || '/link-0123456789abcdef0123.jpg' and (k #> '{links,0,c,0,ad}') = 'true'::jsonb,
      'recipe_photo_kept', (k #>> '{links,0,c,1,m}') = base || me || '/meal-abcd1234.jpg',
      'picture_wins_over_recipe_photo', (k #> '{links,0,c,2}') ? 'p' and not ((k #> '{links,0,c,2}') ? 'm'),
      'other_keys_of_a_thing_dropped', not ((k #> '{links,0,c,2}') ?| array['k', 'g', 'f']),
      'link_keeps_its_own_keys', (k #>> '{links,0,g}') = 'My brand' and (k #>> '{links,0,t}') = 'Lena''s Kitchen');
  exception when others then r := r || jsonb_build_object('three_things_kept_in_order', false, 'line_picture_and_ad_kept', false, 'recipe_photo_kept', false, 'picture_wins_over_recipe_photo', false, 'other_keys_of_a_thing_dropped', false, 'link_keeps_its_own_keys', false); end;
  -- six things in one link are kept; a link without c, with an empty c or with c null is the link it was; hostile text stays text
  begin
    six := (select jsonb_agg(jsonb_build_object('t', 'Thing ' || n, 'u', 'https://lena-kocht.example/' || n)) from generate_series(1, 6) n);
    k := public.page_kit_clean(jsonb_build_object('links', jsonb_build_array(shop || jsonb_build_object('c', six), shop || jsonb_build_object('u', 'https://lena-kocht.example/b'),
      shop || jsonb_build_object('u', 'https://lena-kocht.example/c', 'c', '[]'::jsonb), shop || jsonb_build_object('u', 'https://lena-kocht.example/d', 'c', null),
      shop || jsonb_build_object('u', 'https://lena-kocht.example/e', 'c', jsonb_build_array(jsonb_build_object('t', '<img src=x onerror=alert(1)>', 'u', 'https://lena-kocht.example/x', 's', '"><script>alert(1)</script>'))))), me::uuid);
    r := r || jsonb_build_object('six_things_kept', jsonb_array_length(k #> '{links,0,c}') = 6,
      'no_c_empty_c_and_null_c_store_nothing', not ((k #> '{links,1}') ? 'c') and not ((k #> '{links,2}') ? 'c') and not ((k #> '{links,3}') ? 'c'),
      'hostile_names_stay_text', (k #>> '{links,4,c,0,t}') = '<img src=x onerror=alert(1)>' and (k #>> '{links,4,c,0,s}') = '"><script>alert(1)</script>');
  exception when others then r := r || jsonb_build_object('six_things_kept', false, 'no_c_empty_c_and_null_c_store_nothing', false, 'hostile_names_stay_text', false); end;
  -- 24 things on one page are kept (four links with six each); the 25th is refused at its link
  begin
    k := public.page_kit_clean(jsonb_build_object('links', (select jsonb_agg(shop || jsonb_build_object('u', 'https://lena-kocht.example/l' || n, 'c', six)) from generate_series(1, 4) n)), me::uuid);
    r := r || jsonb_build_object('twenty_four_on_a_page_kept', (select sum(jsonb_array_length(l -> 'c')) from jsonb_array_elements(k -> 'links') l) = 24);
  exception when others then r := r || jsonb_build_object('twenty_four_on_a_page_kept', false); end;
  begin
    many := (select jsonb_agg(shop || jsonb_build_object('u', 'https://lena-kocht.example/l' || n, 'c', six)) from generate_series(1, 4) n) || jsonb_build_array(shop || jsonb_build_object('u', 'https://lena-kocht.example/l5', 'c', jsonb_build_array(shop)));
    perform public.page_kit_clean(jsonb_build_object('links', many), me::uuid);
    r := r || jsonb_build_object('twenty_fifth_on_a_page_refused', false);
  exception when sqlstate 'PKIT1' then r := r || jsonb_build_object('twenty_fifth_on_a_page_refused', sqlerrm = 'page_kit|links.4.c|many');
    when others then r := r || jsonb_build_object('twenty_fifth_on_a_page_refused', false); end;
  -- refused, each with the field and the reason (v is what the link carries as c)
  for c in select * from (values
      ('seven_things_refused', (select jsonb_agg(jsonb_build_object('t', 'Thing ' || n, 'u', 'https://lena-kocht.example/' || n)) from generate_series(1, 7) n), 'page_kit|links.0.c|many'),
      ('box_inside_a_box_refused', jsonb_build_array(jsonb_build_object('t', 'Shop', 'u', 'https://lena-kocht.example/shop', 'c', jsonb_build_array(jsonb_build_object('t', 'Deeper', 'u', 'https://lena-kocht.example/deeper')))), 'page_kit|links.0.c.0.c|shape'),
      ('not_a_list_refused', jsonb_build_object('t', 'Shop', 'u', 'https://lena-kocht.example/shop'), 'page_kit|links.0.c|shape'),
      ('thing_that_is_not_an_object_refused', jsonb_build_array('https://lena-kocht.example/shop'), 'page_kit|links.0.c.0|shape'),
      ('thing_without_a_name_refused', jsonb_build_array(jsonb_build_object('u', 'https://lena-kocht.example/shop')), 'page_kit|links.0.c.0.t|need'),
      ('thing_without_a_link_refused', jsonb_build_array(jsonb_build_object('t', 'Shop')), 'page_kit|links.0.c.0.u|need'),
      ('http_link_refused', jsonb_build_array(jsonb_build_object('t', 'Shop', 'u', 'http://lena-kocht.example/shop')), 'page_kit|links.0.c.0.u|url'),
      ('script_link_refused', jsonb_build_array(jsonb_build_object('t', 'Shop', 'u', 'javascript:alert(1)')), 'page_kit|links.0.c.0.u|url'),
      ('name_of_61_refused', jsonb_build_array(jsonb_build_object('t', repeat('x', 61), 'u', 'https://lena-kocht.example/shop')), 'page_kit|links.0.c.0.t|long'),
      ('line_of_41_refused', jsonb_build_array(jsonb_build_object('t', 'Shop', 'u', 'https://lena-kocht.example/shop', 's', repeat('x', 41))), 'page_kit|links.0.c.0.s|long'),
      ('foreign_picture_folder_refused', jsonb_build_array(shop, jsonb_build_object('t', 'Book', 'u', 'https://lena-kocht.example/book', 'p', base || other || '/link-0123456789abcdef0123.jpg')), 'page_kit|links.0.c.1.p|photo'),
      ('foreign_picture_host_refused', jsonb_build_array(jsonb_build_object('t', 'Shop', 'u', 'https://lena-kocht.example/shop', 'p', 'https://lena-kocht.example/storage/v1/object/public/media/' || me || '/link-0123456789abcdef0123.jpg')), 'page_kit|links.0.c.0.p|photo'),
      ('foreign_recipe_photo_refused', jsonb_build_array(jsonb_build_object('t', 'Shop', 'u', 'https://lena-kocht.example/shop', 'm', base || other || '/meal-abcd1234.jpg')), 'page_kit|links.0.c.0.m|photo')) as t(name, v, want) loop
    begin
      perform public.page_kit_clean(jsonb_build_object('links', jsonb_build_array(shop || jsonb_build_object('c', c.v))), me::uuid);
      r := r || jsonb_build_object(c.name, false);
    exception when sqlstate 'PKIT1' then r := r || jsonb_build_object(c.name, sqlerrm = c.want);
      when others then r := r || jsonb_build_object(c.name, false); end;
  end loop;
  perform set_config('lowi.page_kit_box_check', r::text, false);
end $$;
select (c ->> 'three_things_kept_in_order')::boolean as three_things_kept_in_order,
       (c ->> 'line_picture_and_ad_kept')::boolean as line_picture_and_ad_kept,
       (c ->> 'recipe_photo_kept')::boolean as recipe_photo_kept,
       (c ->> 'picture_wins_over_recipe_photo')::boolean as picture_wins_over_recipe_photo,
       (c ->> 'other_keys_of_a_thing_dropped')::boolean as other_keys_of_a_thing_dropped,
       (c ->> 'link_keeps_its_own_keys')::boolean as link_keeps_its_own_keys,
       (c ->> 'six_things_kept')::boolean as six_things_kept,
       (c ->> 'no_c_empty_c_and_null_c_store_nothing')::boolean as no_c_empty_c_and_null_c_store_nothing,
       (c ->> 'hostile_names_stay_text')::boolean as hostile_names_stay_text,
       (c ->> 'twenty_four_on_a_page_kept')::boolean as twenty_four_on_a_page_kept,
       (c ->> 'twenty_fifth_on_a_page_refused')::boolean as twenty_fifth_on_a_page_refused,
       (c ->> 'seven_things_refused')::boolean as seven_things_refused,
       (c ->> 'box_inside_a_box_refused')::boolean as box_inside_a_box_refused,
       (c ->> 'not_a_list_refused')::boolean as not_a_list_refused,
       (c ->> 'thing_that_is_not_an_object_refused')::boolean as thing_that_is_not_an_object_refused,
       (c ->> 'thing_without_a_name_refused')::boolean as thing_without_a_name_refused,
       (c ->> 'thing_without_a_link_refused')::boolean as thing_without_a_link_refused,
       (c ->> 'http_link_refused')::boolean as http_link_refused,
       (c ->> 'script_link_refused')::boolean as script_link_refused,
       (c ->> 'name_of_61_refused')::boolean as name_of_61_refused,
       (c ->> 'line_of_41_refused')::boolean as line_of_41_refused,
       (c ->> 'foreign_picture_folder_refused')::boolean as foreign_picture_folder_refused,
       (c ->> 'foreign_picture_host_refused')::boolean as foreign_picture_host_refused,
       (c ->> 'foreign_recipe_photo_refused')::boolean as foreign_recipe_photo_refused,
       (select p.prosrc like '%cx := e->''c'';%' and p.prosrc like '%jsonb_array_length(cx) > 6%' and p.prosrc like '%inside > 24%' and p.prosrc like '%/link-[A-Za-z0-9_-]{4,80}%' from pg_proc p join pg_namespace n on n.oid = p.pronamespace
         where n.nspname = 'public' and p.proname = 'page_kit_clean') as live_rule_is_the_new_one,
       not has_function_privilege('anon', 'public.page_kit_clean(jsonb, uuid)', 'execute') as guests_cannot_call_the_rule,
       not has_function_privilege('authenticated', 'public.page_kit_clean(jsonb, uuid)', 'execute') as members_cannot_call_the_rule_directly,
       not has_function_privilege('anon', 'public.page_kit_set(jsonb)', 'execute') as guests_cannot_save,
       (select count(*) from public.page_kits where user_id = '00000000-0000-4000-8000-0000000025b0') = 0 as nothing_was_stored
from (select coalesce(nullif(current_setting('lowi.page_kit_box_check', true), ''), '{}')::jsonb as c) s;
