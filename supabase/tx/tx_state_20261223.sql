-- read only: where the owner's queue stands (no titles, no text; the links of this list are in studio/inbox.json)
select jsonb_build_object(
 'now', now(),
 'cfg', (select jsonb_build_object('busy', busy_until, 'wait', wait_until, 'kind', wait_kind) from public.tx_cfg where id = 1),
 'open', (select jsonb_agg(jsonb_build_object('kind', kind, 'status', status, 'total', total, 'done', done, 'failed', failed, 'up', updated_at) order by created_at, id) from public.tx_jobs where status in ('listing','working')),
 'counts', (select jsonb_agg(x) from (select i.status, i.how, count(*) n, left(max(i.error), 90) sample from public.tx_items i join public.tx_jobs j on j.id = i.job where j.kind = 'links' and j.total = 91 group by 1, 2) x),
 'items', (select jsonb_agg(jsonb_build_object('pos', i.pos, 'st', i.status, 'how', i.how, 'tries', i.tries, 'title', length(i.title), 'text', length(i.text), 'err', left(i.error, 160), 'up', i.updated_at) order by i.pos) from public.tx_items i join public.tx_jobs j on j.id = i.job where j.kind = 'links' and j.total = 91 and i.pos between 31 and 40)
) as state;
