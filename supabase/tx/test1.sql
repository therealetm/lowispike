select j.title, j.kind, j.status, j.total, j.done, j.failed, j.note, (select json_agg(json_build_object('t', left(i.title,60), 'st', i.status, 'how', i.how, 'secs', i.secs, 'next', i.next_at, 'len', length(i.text), 'head', left(i.text,120), 'err', left(i.error,160)) order by i.pos) from public.tx_items i where i.job = j.id) items,
 (select row_to_json(c) from (select wait_until, wait_kind, busy_until from public.tx_cfg) c) cfg
from public.tx_jobs j order by j.created_at;
