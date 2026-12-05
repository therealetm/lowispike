-- LOWiSPIKE · tx (5 Dec 2026): how many channel/playlist videos a job left out because the owner already has them written down.
alter table public.tx_jobs add column if not exists skipped integer not null default 0;
