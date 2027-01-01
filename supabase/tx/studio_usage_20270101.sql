-- 1 Jan 2027 (night): clips the person's assistant made outside the Studio count too (DECISIONS.md "Clips from other chats count too").
-- The assistant reports them through its own door (studio-mcp /usage, or the tool usage_report); nothing about the clip itself is sent.
--   studio_clip_log.ref     null: the clip arrived in the Studio. 'c:...': reported one by one. 'd:<day>:<until>:<k>': filled up to the
--                           total of a day the assistant gave (it knows the sum, not every time; the time written is the start of that day)
--   studio_usage_report     p_clips [{at, sec, ref}], p_days [{day, n, sec}] (totals, clips of the Studio included), p_full: when the week was
--                           refused, p_tz: whose days. Said twice is counted once. -> {added, n, sec, full}
--   studio_usage_keys       a key that can do this one thing for one person, a few times, and ends by itself; only its hash is kept
-- Comes after studio_week_20270101.sql. Service role only. Safe to run twice.
alter table public.studio_clip_log add column if not exists ref text;
create unique index if not exists studio_clip_log_ref on public.studio_clip_log (uid, ref) where ref is not null;
create table if not exists public.studio_usage_keys (
  hash text primary key check (hash ~ '^[0-9a-f]{64}$'), uid uuid not null references auth.users(id) on delete cascade, uses int not null default 0, expires_at timestamptz not null);
alter table public.studio_usage_keys enable row level security;
revoke all on public.studio_usage_keys from public, anon, authenticated;
grant select, insert, update, delete on public.studio_usage_keys to service_role;
create or replace function public.studio_usage_key(p_hash text) returns uuid language sql security definer set search_path = '' as $f$
  update public.studio_usage_keys k set uses = k.uses + 1 where k.hash = p_hash and k.expires_at > now() and k.uses < 5 returning k.uid $f$;

create or replace function public.studio_usage_report(p_uid uuid, p_clips jsonb, p_days jsonb, p_full timestamptz, p_tz text)
returns jsonb language plpgsql security definer set search_path = '' as $f$
declare m boolean; z text := 'UTC'; c record; a timestamptz; b timestamptz; upto timestamptz := least(coalesce(p_full, now()), now()); have integer; hsec numeric; k integer; miss integer; got integer := 0; last timestamptz; lim integer;
begin
  perform pg_advisory_xact_lock(hashtextextended('studio_usage:' || p_uid::text, 0));
  select coalesce((select r.more from public.studio_video_room r where r.uid = p_uid), false) into m;
  if exists (select 1 from pg_catalog.pg_timezone_names t where t.name = p_tz) then z := p_tz; end if;
  select 400 - count(*) into lim from public.studio_clip_log l where l.uid = p_uid and l.at > now() - interval '7 days';
  for c in select (e->>'day')::date as day, least(100, (e->>'n')::integer) as n, (e->>'sec')::numeric as sec from jsonb_array_elements(coalesce(p_days, '[]'::jsonb)) e loop
    a := c.day::timestamp at time zone z; b := least((c.day + 1)::timestamp at time zone z, upto);
    continue when a >= b or a <= now() - interval '7 days';
    select count(*), coalesce(sum(l.sec), 0) into have, hsec from public.studio_clip_log l where l.uid = p_uid and l.pro = m and l.at >= a and l.at < b;
    miss := least(c.n - have, lim - got); continue when miss <= 0;
    select count(*) into k from public.studio_clip_log l where l.uid = p_uid and l.ref like 'd:' || c.day::text || ':%';
    insert into public.studio_clip_log (uid, sec, pro, at, ref)
      select p_uid, trunc(greatest(0, c.sec - hsec) * i / miss, 1) - trunc(greatest(0, c.sec - hsec) * (i - 1) / miss, 1), m, a, 'd:' || c.day::text || ':' || floor(extract(epoch from b))::bigint || ':' || (k + i) from generate_series(1, miss) i;
    got := got + miss;
  end loop;
  for c in select (e->>'at')::timestamptz as at, round(greatest(0, least((e->>'sec')::numeric, 180)), 1) as sec, 'c:' || left(e->>'ref', 80) as ref from jsonb_array_elements(coalesce(p_clips, '[]'::jsonb)) e loop
    continue when got >= lim or c.at <= now() - interval '7 days' or c.at > now() + interval '5 minutes';
    /* the total of that day, told until after this clip, holds it already */
    continue when exists (select 1 from public.studio_clip_log l where l.uid = p_uid and l.ref like 'd:%' and l.at <= c.at and c.at < to_timestamp(split_part(l.ref, ':', 3)::bigint));
    insert into public.studio_clip_log (uid, sec, pro, at, ref) values (p_uid, c.sec, m, least(c.at, now()), c.ref) on conflict do nothing;
    if found then got := got + 1; end if;
  end loop;
  select max(l.at) into last from public.studio_clip_log l where l.uid = p_uid;
  delete from public.studio_ai_week w where w.uid = p_uid and last > w.at + interval '10 minutes';
  if p_full is not null and p_full > now() - interval '7 days' and not coalesce(last > upto + interval '10 minutes', false) then
    insert into public.studio_ai_week as w (uid, at, pro) values (p_uid, upto, m) on conflict (uid) do update set at = greatest(w.at, excluded.at), pro = excluded.pro;
  end if;
  update public.studio_ai_week w set back = (select min(l.at) + interval '7 days' from public.studio_clip_log l where l.uid = p_uid and l.pro = w.pro and l.at > now() - interval '7 days') where w.uid = p_uid;
  return jsonb_build_object('added', got, 'n', (select count(*) from public.studio_clip_log l where l.uid = p_uid and l.pro = m and l.at > now() - interval '7 days'),
    'sec', (select round(coalesce(sum(l.sec), 0)) from public.studio_clip_log l where l.uid = p_uid and l.pro = m and l.at > now() - interval '7 days'),
    'full', (select jsonb_build_object('at', w.at, 'back', w.back) from public.studio_ai_week w where w.uid = p_uid and w.pro = m and w.at > now() - interval '7 days'));
end $f$;

-- as in studio_week_20270101.sql, and each clip says whether it was made outside the Studio (out)
create or replace function public.studio_video_plan(p_uid uuid, p_more boolean) returns jsonb language plpgsql security definer set search_path = '' as $f$
declare m boolean;
begin
  if p_more is not null then insert into public.studio_video_room (uid, more) values (p_uid, p_more) on conflict (uid) do update set more = excluded.more, at = now(); end if;
  m := coalesce((select r.more from public.studio_video_room r where r.uid = p_uid), false);
  return jsonb_build_object('more', m,
    'used', coalesce((select jsonb_agg(jsonb_build_object('sec', v.sec, 'at', v.at, 'made', v.made, 'pro', coalesce(v.pro, false), 'job', v.job) order by v.at) from public.studio_video_seconds v
      where v.uid = p_uid and v.sec > 0 and v.at > now() - interval '7 days'), '[]'::jsonb),
    'clips', coalesce((select jsonb_agg(jsonb_build_object('at', l.at, 'sec', l.sec, 'pro', l.pro, 'out', l.ref is not null) order by l.at) from public.studio_clip_log l
      where l.uid = p_uid and l.at > now() - interval '7 days'), '[]'::jsonb),
    'week', (select jsonb_build_object('at', w.at, 'back', w.back) from public.studio_ai_week w where w.uid = p_uid and w.pro = m and w.at > now() - interval '7 days'));
end $f$;

do $g$ declare f text; begin
  foreach f in array array['studio_usage_key(text)','studio_usage_report(uuid,jsonb,jsonb,timestamptz,text)','studio_video_plan(uuid,boolean)'] loop
    execute 'revoke all on function public.' || f || ' from public, anon, authenticated'; execute 'grant execute on function public.' || f || ' to service_role';
  end loop; end $g$;
-- the owner's totals of the last days go in once through the same door (the numbers themselves stand nowhere here); only when there is one owner
insert into public.studio_usage_keys (hash, uid, expires_at) select '447e5203a4841b6e4c437e519920de8494758b806f8bf60911623b21d3133cef', a.user_id, '2027-01-02 06:00+00' from public.app_admins a
  where (select count(*) from public.app_admins) = 1 and '2027-01-02 06:00+00'::timestamptz > now() on conflict (hash) do nothing;
delete from public.studio_usage_keys where expires_at < now();
notify pgrst, 'reload schema';
select 'usage: keys ' || (select count(*) from public.studio_usage_keys) || ', closed to people ' || not (has_function_privilege('authenticated', 'public.studio_usage_report(uuid,jsonb,jsonb,timestamptz,text)', 'execute')
  or has_function_privilege('anon', 'public.studio_usage_key(text)', 'execute') or has_table_privilege('authenticated', 'public.studio_usage_keys', 'select')) as done;
