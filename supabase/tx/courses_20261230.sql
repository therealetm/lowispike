-- 30 Dec 2026. The owner: "a course that was posted internally that lives on the For You page and only disappears not by swipe but by
-- clicking done" / "Send a notification, you know, and then people can go through it, you know, like a mini advert".
-- A mini course = a title and up to 12 videos in order, each with a short line. Only the owner writes; everyone reads.
-- course_told: which phone got the notification of which course (claimed before anything is sent: once per phone, never twice).
-- Safe to run twice.
create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  uid uuid not null,
  title jsonb not null,                   -- {en, de, es}
  items jsonb not null,                   -- [{v: video or link, p: picture, c: {en, de, es}, s: seconds}]
  tell boolean not null default false,    -- send a notification
  live boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists public.course_told (
  course uuid not null references public.courses(id) on delete cascade,
  phone text not null,
  at timestamptz not null default now(),
  primary key (course, phone)
);
alter table public.courses enable row level security;
alter table public.course_told enable row level security;
revoke all on public.courses, public.course_told from public, anon, authenticated;

-- three languages, trimmed; a missing one takes the first that is there
create or replace function public.course_words(p jsonb, p_max int) returns jsonb language sql immutable set search_path = '' as $$
  select case when f.any_ = '' then null else jsonb_build_object('en', coalesce(nullif(w.en, ''), f.any_), 'de', coalesce(nullif(w.de, ''), f.any_), 'es', coalesce(nullif(w.es, ''), f.any_)) end
  from (select left(btrim(regexp_replace(coalesce(p->>'en', ''), '[[:space:]<>]+', ' ', 'g')), p_max) en,
               left(btrim(regexp_replace(coalesce(p->>'de', ''), '[[:space:]<>]+', ' ', 'g')), p_max) de,
               left(btrim(regexp_replace(coalesce(p->>'es', ''), '[[:space:]<>]+', ' ', 'g')), p_max) es) w,
       lateral (select coalesce(nullif(w.en, ''), nullif(w.de, ''), nullif(w.es, ''), '') any_) f
$$;
revoke execute on function public.course_words(jsonb, int) from public, anon, authenticated;

create or replace function public.course_save(p jsonb) returns uuid language plpgsql security definer set search_path = '' as $$
declare t jsonb; a jsonb := '[]'::jsonb; x jsonb; v text; pic text; u text := auth.uid()::text; r uuid;
  own text := '^https://[a-z0-9]+\.supabase\.co/storage/v1/object/public/media/';
begin
  if u is null or not public.is_app_owner() then raise exception 'owner only' using errcode = '42501'; end if;
  t := public.course_words(p->'title', 80);
  if t is null or jsonb_typeof(p->'items') is distinct from 'array' then raise exception 'bad course' using errcode = '22023'; end if;
  for x in select e from jsonb_array_elements(p->'items') with ordinality q(e, n) order by n limit 12 loop
    v := coalesce(x->>'v', ''); pic := coalesce(x->>'p', '');
    if not (v ~ (own || u || '/course-[a-z0-9-]{4,60}\.(mp4|mov|webm)$')
         or v ~ '^https://([a-z]+\.)?(tiktok|instagram|youtube)\.com/[^[:space:]"''<>]{2,250}$' or v ~ '^https://youtu\.be/[A-Za-z0-9_?=&-]{6,80}$') then
      raise exception 'bad video' using errcode = '22023'; end if;
    if not (pic ~ (own || u || '/course-[a-z0-9-]{4,60}\.jpg$') or pic ~ (own || 'tiktok/[0-9]{8,25}\.(jpg|webp|png)$')) then pic := ''; end if;
    a := a || jsonb_build_object('v', v, 'p', pic, 'c', public.course_words(x->'c', 140), 's', case when x->>'s' ~ '^[0-9]{1,4}$' then (x->>'s')::int else 0 end);
  end loop;
  if jsonb_array_length(a) < 1 then raise exception 'no video' using errcode = '22023'; end if;
  insert into public.courses (uid, title, items, tell) values (auth.uid(), t, a, coalesce((p->>'tell')::boolean, false)) returning id into r;
  return r;
end $$;
create or replace function public.course_drop(p_id uuid) returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or not public.is_app_owner() then raise exception 'owner only' using errcode = '42501'; end if;
  update public.courses set live = false where id = p_id; return found;
end $$;
-- the newest five, for everyone who opens For You
create or replace function public.courses_list() returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'at', (extract(epoch from c.created_at) * 1000)::bigint, 't', c.title, 'items', c.items) order by c.created_at desc), '[]'::jsonb)
  from (select * from public.courses where live order by created_at desc limit 5) c
$$;
revoke execute on function public.course_save(jsonb), public.course_drop(uuid) from public, anon;
grant execute on function public.course_save(jsonb), public.course_drop(uuid) to authenticated;
revoke execute on function public.courses_list() from public;
grant execute on function public.courses_list() to anon, authenticated;
select 'courses ok' as done, (select count(*) from public.courses) as courses;
