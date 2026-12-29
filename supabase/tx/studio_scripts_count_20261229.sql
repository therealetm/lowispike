-- 29 Dec 2026 (night): read only, counts only, nothing personal. How many saved viral texts are long enough for a cooking video's words
-- (studio/connect-core.js PICK: 25 to 330 words)? Asked before saying that every job carries 3 of them.
with cards as (
  select 'shared' as src, c as card from public.studio_config f, jsonb_array_elements(case when jsonb_typeof(f.data->'swipe') = 'array' then f.data->'swipe' else '[]'::jsonb end) c where f.id = 'main'
  union all select 'shared_full', card from public.studio_cards_full
  union all select 'accounts', c from public.studio_accounts a, jsonb_array_elements(case when jsonb_typeof(a.doc->'swipe') = 'array' then a.doc->'swipe' else '[]'::jsonb end) c
), w as (select src, coalesce(array_length(regexp_split_to_array(nullif(trim(card->>'transcript'), ''), '\s+'), 1), 0) as t, coalesce(array_length(regexp_split_to_array(nullif(trim(card->>'onscreen'), ''), '\s+'), 1), 0) as o,
  case when card->>'views' ~ '^\d+$' then (card->>'views')::bigint else 0 end as v from cards)
select src, count(*) as cards, count(*) filter (where t > 0) as with_words, count(*) filter (where t between 25 and 330 or (t < 25 and o between 25 and 330)) as usable, count(*) filter (where v > 0) as with_views from w group by src order by src;
