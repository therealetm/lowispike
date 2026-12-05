-- 5 Dec 2026: Misty voice test, read only: today's voice use and the latest saved chat lines (not the test account)
select day, subject, feature, n from public.ai_usage where day >= current_date - 1 and (subject = 'owner' or feature like 'knowledge%') order by day, feature;
select k.scope, k.updated_at, m->>'role' as role, left(m->>'text', 70) as txt, m->>'at' as at
  from public.knowledge_chats k, jsonb_array_elements(k.msgs) m
 where k.owner <> '8090ffec-eced-4a29-9d1c-7673f6be91a9' and k.updated_at > now() - interval '12 hours'
 order by m->>'at' desc limit 15;
