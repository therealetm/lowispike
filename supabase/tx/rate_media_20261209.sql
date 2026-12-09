-- 9 Dec 2026, security review part 2 (TICKETS.md LS-SECURITY-2026-12 items 4, 5, 7). Safe to run twice; changes no data.
--
-- 1. A small counter for server functions that are not the app's AI budget (public.ai_take counts that): tiktok-meta (no sign-in:
--    the Studio page asks without an account) and food-photo (its own app-wide daily stop, so photo checks can never use up
--    Misty's 400 a day and Misty can never stop photo checks). One row per (window, subject); '*' is everyone together.
create table if not exists public.fn_rate (
  bucket text not null,
  subject text not null,
  n int not null default 0,
  at timestamptz not null default now(),
  primary key (bucket, subject)
);
alter table public.fn_rate enable row level security;
revoke all on public.fn_rate from public, anon, authenticated;
create index if not exists fn_rate_at on public.fn_rate (at);

-- one unit for p_subject in window p_bucket: false when that subject has p_max already, or everyone together has p_global.
create or replace function public.fn_rate_take(p_bucket text, p_subject text, p_max int, p_global int)
returns boolean language plpgsql security definer set search_path = '' as $$
declare mine int; total int;
begin
  if p_bucket is null or p_subject is null or length(p_bucket) > 80 or length(p_subject) > 120 then return false; end if;
  perform pg_advisory_xact_lock(hashtext('fn_rate' || p_bucket));
  select coalesce((select n from public.fn_rate where bucket = p_bucket and subject = '*'), 0) into total;
  if total >= p_global then return false; end if;
  select coalesce((select n from public.fn_rate where bucket = p_bucket and subject = p_subject), 0) into mine;
  if mine >= p_max then return false; end if;
  insert into public.fn_rate (bucket, subject, n) values (p_bucket, p_subject, 1), (p_bucket, '*', 1)
    on conflict (bucket, subject) do update set n = public.fn_rate.n + 1;
  if random() < 0.01 then delete from public.fn_rate where at < now() - interval '3 days'; end if;
  return true;
end $$;
revoke all on function public.fn_rate_take(text, text, int, int) from public, anon, authenticated;
grant execute on function public.fn_rate_take(text, text, int, int) to service_role;

-- 2. The public media bucket: pictures, sound and video only (chat photos and meal cards, voice notes, review voice notes, TikTok
--    covers), at most 20 MB a file (it was any file type up to 50 MB). The wildcards match by the part before the slash, so
--    "audio/webm;codecs=opus" still counts as sound.
update storage.buckets set allowed_mime_types = array['image/*', 'audio/*', 'video/*'], file_size_limit = 20971520 where id = 'media';
