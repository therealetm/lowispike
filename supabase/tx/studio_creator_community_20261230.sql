-- The Creator Community (30 Dec 2026, night, Emmanuel): a creator-only room with the food community's shape — members post
-- their own finished videos for accountability, feedback and support. Posting is never forced. Members only, like the
-- Studio itself (owner, a grant, a running membership, or the owner's payment lock open). Safe to run twice.

create table if not exists public.studio_creator_posts (
  id uuid primary key default gen_random_uuid(),
  uid uuid not null references auth.users(id) on delete cascade,
  job_id uuid,
  video_path text,
  body text not null default '',
  created_at timestamptz not null default now()
);
create table if not exists public.studio_creator_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.studio_creator_posts(id) on delete cascade,
  uid uuid not null references auth.users(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);
create table if not exists public.studio_creator_loves (
  post_id uuid not null references public.studio_creator_posts(id) on delete cascade,
  uid uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, uid)
);
alter table public.studio_creator_posts enable row level security;
alter table public.studio_creator_comments enable row level security;
alter table public.studio_creator_loves enable row level security;
revoke all on public.studio_creator_posts, public.studio_creator_comments, public.studio_creator_loves from public, anon, authenticated;

-- Fixed 31 Dec 2026 before it went live: the membership check is the Studio's own public.studio_member_uid (a guest is nobody), only the
-- server calls these functions (they take the person's id, so nobody signed in may call them directly), a video is only ever the
-- finished video of an own job, and every revoke names its real function.
create or replace function public.studio_creator_feed(p_uid uuid, p_limit integer default 30) returns jsonb
language plpgsql stable security definer set search_path = '' as $f$
begin
  if not public.studio_member_uid(p_uid) then return jsonb_build_object('locked', true, 'posts', '[]'::jsonb); end if;
  return jsonb_build_object('locked', false, 'posts', coalesce((select jsonb_agg(q.x order by q.at desc) from (
    select jsonb_build_object('id', p.id, 'uid', p.uid, 'name', coalesce(pr.name, ''), 'avatar', coalesce(pr.avatar, ''),
      'job', p.job_id, 'video_path', p.video_path, 'body', p.body, 'at', p.created_at, 'mine', p.uid = p_uid,
      'loves', (select count(*) from public.studio_creator_loves l where l.post_id = p.id),
      'loved', exists (select 1 from public.studio_creator_loves l where l.post_id = p.id and l.uid = p_uid),
      'comments', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'name', coalesce(cp.name, ''), 'body', c.body, 'at', c.created_at, 'mine', c.uid = p_uid) order by c.created_at) from public.studio_creator_comments c left join public.profiles cp on cp.id = c.uid where c.post_id = p.id), '[]'::jsonb))
      as x, p.created_at as at
    from public.studio_creator_posts p left join public.profiles pr on pr.id = p.uid
    order by p.created_at desc limit greatest(1, least(coalesce(p_limit, 30), 60))) q), '[]'::jsonb));
end $f$;
revoke all on function public.studio_creator_feed(uuid, integer) from public, anon, authenticated;
grant execute on function public.studio_creator_feed(uuid, integer) to service_role;

create or replace function public.studio_creator_post(p_uid uuid, p_video_path text, p_body text, p_job uuid default null) returns jsonb
language plpgsql volatile security definer set search_path = '' as $f$
declare v text := nullif(left(coalesce(p_video_path, ''), 600), ''); b text := left(coalesce(p_body, ''), 1000); nid uuid;
begin
  if not public.studio_member_uid(p_uid) then raise exception 'members only'; end if;
  if v is not null and not exists (select 1 from public.studio_assistant_jobs j, jsonb_array_elements(j.files) f
    where j.id = p_job and j.uid = p_uid and j.state = 'official_ready' and f ->> 'path' = v and v like '%/official.mp4') then raise exception 'own videos only'; end if;
  if v is null and length(trim(b)) = 0 then raise exception 'empty post'; end if;
  insert into public.studio_creator_posts (uid, job_id, video_path, body) values (p_uid, p_job, v, b) returning id into nid;
  return jsonb_build_object('ok', true, 'id', nid);
end $f$;
revoke all on function public.studio_creator_post(uuid, text, text, uuid) from public, anon, authenticated;
grant execute on function public.studio_creator_post(uuid, text, text, uuid) to service_role;

create or replace function public.studio_creator_comment(p_uid uuid, p_post uuid, p_body text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $f$
declare b text := trim(left(coalesce(p_body, ''), 500));
begin
  if not public.studio_member_uid(p_uid) then raise exception 'members only'; end if;
  if length(b) = 0 then raise exception 'empty comment'; end if;
  if not exists (select 1 from public.studio_creator_posts where id = p_post) then raise exception 'no post'; end if;
  insert into public.studio_creator_comments (post_id, uid, body) values (p_post, p_uid, b);
  return jsonb_build_object('ok', true);
end $f$;
revoke all on function public.studio_creator_comment(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.studio_creator_comment(uuid, uuid, text) to service_role;

create or replace function public.studio_creator_love(p_uid uuid, p_post uuid, p_on boolean) returns jsonb
language plpgsql volatile security definer set search_path = '' as $f$
begin
  if not public.studio_member_uid(p_uid) then raise exception 'members only'; end if;
  if p_on then insert into public.studio_creator_loves (post_id, uid) values (p_post, p_uid) on conflict do nothing;
  else delete from public.studio_creator_loves where post_id = p_post and uid = p_uid; end if;
  return jsonb_build_object('ok', true, 'loves', (select count(*) from public.studio_creator_loves where post_id = p_post));
end $f$;
revoke all on function public.studio_creator_love(uuid, uuid, boolean) from public, anon, authenticated;
grant execute on function public.studio_creator_love(uuid, uuid, boolean) to service_role;

-- 31 Dec 2026: everyone can take their own post out again; the owner can take out any
create or replace function public.studio_creator_remove(p_uid uuid, p_post uuid) returns jsonb
language plpgsql volatile security definer set search_path = '' as $f$
declare n integer;
begin
  delete from public.studio_creator_posts p where p.id = p_post and (p.uid = p_uid or exists (select 1 from public.app_admins a where a.user_id = p_uid));
  get diagnostics n = row_count;
  return jsonb_build_object('ok', n > 0);
end $f$;
revoke all on function public.studio_creator_remove(uuid, uuid) from public, anon, authenticated;
grant execute on function public.studio_creator_remove(uuid, uuid) to service_role;
