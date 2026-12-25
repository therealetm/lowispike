-- Read only, after page_kit_order_20261225.sql: yes/no answers only (the deploy log is public). Every answer must be true.
-- Nothing is stored: page_kit_clean only looks at the kit it is handed and touches no table, and the member id below is made up and
-- belongs to nobody. The block keeps its answers in a setting of this one database session (gone when the session ends) so that the
-- select below can show them; an answer that shows as empty means the two statements did not run in one session: run the file again
-- in one go.
do $$
declare
  me text := '00000000-0000-4000-8000-0000000025b0';
  r jsonb := '{}'::jsonb; k jsonb;
begin
  -- an order is kept as it was given
  begin
    k := public.page_kit_clean(jsonb_build_object('social', jsonb_build_object('instagram', 'https://www.instagram.com/lena.kocht', 'tiktok', 'https://www.tiktok.com/@lena.kocht'), 'no', jsonb_build_array('tiktok', 'instagram')), me::uuid);
    r := r || jsonb_build_object('order_kept', (k -> 'no') = jsonb_build_array('tiktok', 'instagram'), 'networks_still_there', (k #>> '{social,tiktok}') = 'https://www.tiktok.com/@lena.kocht' and (k #>> '{social,instagram}') = 'https://www.instagram.com/lena.kocht');
  exception when others then r := r || jsonb_build_object('order_kept', false, 'networks_still_there', false); end;
  -- unknown names, website, a name twice and things that are not text are dropped; what is left keeps its order
  begin
    k := public.page_kit_clean(jsonb_build_object('bio', 'Low-carb dinners', 'no', jsonb_build_array('youtube', 'website', 'myspace', 'youtube', 7, null, jsonb_build_object('a', 1), 'instagram', '<script>')), me::uuid);
    r := r || jsonb_build_object('only_known_names_once', (k -> 'no') = jsonb_build_array('youtube', 'instagram'));
  exception when others then r := r || jsonb_build_object('only_known_names_once', false); end;
  -- nothing usable stores nothing; no key and null are the kit they were
  begin
    r := r || jsonb_build_object('empty_result_stores_nothing', not (public.page_kit_clean(jsonb_build_object('bio', 'Low-carb dinners', 'no', jsonb_build_array('website', 3)), me::uuid) ? 'no')
        and not (public.page_kit_clean(jsonb_build_object('bio', 'Low-carb dinners', 'no', '[]'::jsonb), me::uuid) ? 'no')
        and not (public.page_kit_clean(jsonb_build_object('bio', 'Low-carb dinners', 'no', null), me::uuid) ? 'no'),
      'kit_without_order_unchanged', public.page_kit_clean(jsonb_build_object('bio', 'Low-carb dinners'), me::uuid) = jsonb_build_object('bio', 'Low-carb dinners', 'v', 1));
  exception when others then r := r || jsonb_build_object('empty_result_stores_nothing', false, 'kit_without_order_unchanged', false); end;
  -- only the first 20 entries are read
  begin
    k := public.page_kit_clean(jsonb_build_object('bio', 'Low-carb dinners', 'no', (select jsonb_agg('myspace'::text) from generate_series(1, 20) n) || jsonb_build_array('tiktok')), me::uuid);
    r := r || jsonb_build_object('entries_after_the_20th_not_read', not (k ? 'no'));
  exception when others then r := r || jsonb_build_object('entries_after_the_20th_not_read', false); end;
  -- not a list is refused with the field and the reason
  begin
    perform public.page_kit_clean(jsonb_build_object('no', 'tiktok'), me::uuid);
    r := r || jsonb_build_object('not_a_list_refused', false);
  exception when sqlstate 'PKIT1' then r := r || jsonb_build_object('not_a_list_refused', sqlerrm = 'page_kit|no|shape');
    when others then r := r || jsonb_build_object('not_a_list_refused', false); end;
  -- a link with things inside is still kept (the rule before this one)
  begin
    k := public.page_kit_clean(jsonb_build_object('links', jsonb_build_array(jsonb_build_object('t', 'Lena''s Kitchen', 'u', 'https://lena-kocht.example/', 'c', jsonb_build_array(jsonb_build_object('t', 'Shop', 'u', 'https://lena-kocht.example/shop'))))), me::uuid);
    r := r || jsonb_build_object('things_inside_still_kept', (k #>> '{links,0,c,0,t}') = 'Shop');
  exception when others then r := r || jsonb_build_object('things_inside_still_kept', false); end;
  perform set_config('lowi.page_kit_order_check', r::text, false);
end $$;
select (c ->> 'order_kept')::boolean as order_kept,
       (c ->> 'networks_still_there')::boolean as networks_still_there,
       (c ->> 'only_known_names_once')::boolean as only_known_names_once,
       (c ->> 'empty_result_stores_nothing')::boolean as empty_result_stores_nothing,
       (c ->> 'kit_without_order_unchanged')::boolean as kit_without_order_unchanged,
       (c ->> 'entries_after_the_20th_not_read')::boolean as entries_after_the_20th_not_read,
       (c ->> 'not_a_list_refused')::boolean as not_a_list_refused,
       (c ->> 'things_inside_still_kept')::boolean as things_inside_still_kept,
       (select p.prosrc like '%x := k->''no'';%' and p.prosrc like '%cx := e->''c'';%' from pg_proc p join pg_namespace n on n.oid = p.pronamespace
         where n.nspname = 'public' and p.proname = 'page_kit_clean') as live_rule_is_the_new_one,
       not has_function_privilege('anon', 'public.page_kit_clean(jsonb, uuid)', 'execute') as guests_cannot_call_the_rule,
       not has_function_privilege('authenticated', 'public.page_kit_clean(jsonb, uuid)', 'execute') as members_cannot_call_the_rule_directly,
       (select count(*) from public.page_kits where user_id = '00000000-0000-4000-8000-0000000025b0') = 0 as nothing_was_stored
from (select coalesce(nullif(current_setting('lowi.page_kit_order_check', true), ''), '{}')::jsonb as c) s;
