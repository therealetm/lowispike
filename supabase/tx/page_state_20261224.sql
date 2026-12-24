-- 24 Dec 2026, read-only: is the live public_page the one in the repo (before page_kit_20261224.sql replaces it)? No personal data.
select p.proname, length(pg_get_functiondef(p.oid)) as len,
       md5(regexp_replace(p.prosrc, '\s+', '', 'g')) as body_md5,
       (p.prosrc like '%''kit''%') as has_kit
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and p.proname in ('public_page','page_me','page_set','page_person_ok','page_meal','page_norm','page_kit_set')
order by 1;
