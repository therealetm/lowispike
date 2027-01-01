-- 1 Jan 2027: Free and Power keep their own seconds (DECISIONS.md "Your video seconds"). Emmanuel: "showing 292 used on a 45 plan just looks
-- broken ... never another plan's usage against this plan's limit." Every booked video now remembers which plan was chosen when it was booked;
-- the free week counts only what was booked on the free plan.
--   studio_video_seconds.pro   true: booked while Power was chosen
--   studio_video_fits          the free week is measured against free seconds only
--   studio_video_plan          says for every booking which plan (pro) and which video (job)
-- Comes after studio_video_seconds_20261230.sql. Service role only. Safe to run twice.
alter table public.studio_video_seconds add column if not exists pro boolean;
-- what was booked before nobody wrote down: with Power chosen now, or with more in seven days than the free plan has, it was not the free plan
update public.studio_video_seconds v set pro = coalesce((select r.more from public.studio_video_room r where r.uid = v.uid), false)
    or coalesce((select sum(w.sec) from public.studio_video_seconds w where w.uid = v.uid and w.at > now() - interval '7 days'), 0) > public.studio_video_week()
  where v.pro is null;

create or replace function public.studio_video_pro() returns trigger language plpgsql security definer set search_path = '' as $f$
begin
  new.pro := coalesce(new.pro, (select r.more from public.studio_video_room r where r.uid = new.uid), false); return new;
end $f$;
drop trigger if exists studio_video_pro on public.studio_video_seconds;
create trigger studio_video_pro before insert on public.studio_video_seconds for each row execute function public.studio_video_pro();

create or replace function public.studio_video_fits(p_uid uuid, p_need numeric, p_job uuid) returns boolean language sql stable security definer set search_path = '' as $f$
  select coalesce((select r.more from public.studio_video_room r where r.uid = p_uid), false) or coalesce(p_need, 0) <= 0
    or coalesce(p_need, 0) + coalesce((select sum(v.sec) from public.studio_video_seconds v where v.uid = p_uid and v.pro is not true and v.at > now() - interval '7 days' and (v.made or v.job is distinct from p_job)), 0) <= public.studio_video_week() $f$;

create or replace function public.studio_video_plan(p_uid uuid, p_more boolean) returns jsonb language plpgsql security definer set search_path = '' as $f$
begin
  if p_more is not null then insert into public.studio_video_room (uid, more) values (p_uid, p_more) on conflict (uid) do update set more = excluded.more, at = now(); end if;
  return jsonb_build_object('more', coalesce((select r.more from public.studio_video_room r where r.uid = p_uid), false),
    'used', coalesce((select jsonb_agg(jsonb_build_object('sec', v.sec, 'at', v.at, 'made', v.made, 'pro', coalesce(v.pro, false), 'job', v.job) order by v.at) from public.studio_video_seconds v
      where v.uid = p_uid and v.sec > 0 and v.at > now() - interval '7 days'), '[]'::jsonb));
end $f$;

revoke all on function public.studio_video_pro(), public.studio_video_fits(uuid,numeric,uuid), public.studio_video_plan(uuid,boolean) from public, anon, authenticated;
grant execute on function public.studio_video_fits(uuid,numeric,uuid), public.studio_video_plan(uuid,boolean) to service_role;
notify pgrst, 'reload schema';
select 'seconds by plan: none without a plan ' || (not exists (select 1 from public.studio_video_seconds where pro is null)) || ', closed to people ' ||
  not (has_function_privilege('authenticated', 'public.studio_video_plan(uuid,boolean)', 'execute') or has_function_privilege('anon', 'public.studio_video_fits(uuid,numeric,uuid)', 'execute')) as done;
