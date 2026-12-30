-- 30 Dec 2026: counts only, nothing changes. How far are the recipes from the saved cooking videos, and what are they waiting for?
select jsonb_agg(x) as rows, now() as now from (select state, split_part(coalesce(why, ''), ':', 1) as why, tries, count(*) as n, min(next_at) as next_from, max(next_at) as next_to, max(asked_at) as last_asked
from public.video_recipes group by 1, 2, 3 order by 1, 2, 3) x;
