-- Read-only, 25 Dec 2026: which rules let a signed-in member write into the public bucket "media"? (to know whether an own
-- link picture <member id>/link-<id>.jpg may be uploaded the way a recipe photo is). Changes nothing. Ids and addresses are masked.
select policyname, cmd, array_to_string(roles, ',') as roles,
  regexp_replace(regexp_replace(coalesce(qual, ''), '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}', '<id>', 'g'), '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+', '<mail>', 'g') as using_rule,
  regexp_replace(regexp_replace(coalesce(with_check, ''), '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}', '<id>', 'g'), '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+', '<mail>', 'g') as check_rule
from pg_policies where schemaname = 'storage' and tablename = 'objects' and (coalesce(qual, '') || coalesce(with_check, '')) like '%media%'
order by cmd, policyname;
