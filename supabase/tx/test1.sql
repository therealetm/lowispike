alter table public.tx_items alter column step set default 300;
update public.tx_items set step = 300 where status = 'pending' and step > 300;
update public.tx_cfg set busy_until = now();
select count(*) from public.tx_items where status = 'pending';
