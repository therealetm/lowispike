-- LOWiSPIKE · tx (5 Dec 2026): a channel job takes either its long videos or its Shorts, never both mixed.
alter table public.tx_jobs add column if not exists what text not null default 'long';
