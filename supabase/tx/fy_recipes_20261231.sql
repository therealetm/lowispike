-- 31 Dec 2026. The owner: "when someone sends their own link ... it doesn't get turned into what you made ... For them, it's just to take the
-- link, to put it in there, to post. That's it. Our app will take care of the rest and the back end."
-- A TikTok or Instagram link posted to For You joins one standing, hidden list of the queue that writes videos down (function tx); its words
-- then become a recipe like the owner's 91 videos (function video-recipes). A video that is not a dish, or spikes, simply stays a video.
-- Limits: 5 links a person and 40 in all a day, so the free AI is never used up. Who posted it is kept only for that limit, closed.
-- The list belongs to nobody (zeros), so nobody's assistant is ever asked. Safe to run twice. Needs tx_queue, knowledge, video_recipes (live).
alter table public.video_recipes add column if not exists from_post boolean not null default false;   -- posted by a member already: never posted a second time as LOWiSPIKE

create table if not exists public.fy_recipe_asks (post text primary key, uid uuid, at timestamptz not null default now());
alter table public.fy_recipe_asks enable row level security;
revoke all on public.fy_recipe_asks from public, anon, authenticated;

-- dated far ahead: the queue takes the oldest list first, so the owner's own lists always go before this one
insert into public.tx_jobs (id, owner, kind, source, title, want, status, created_at)
  values ('00000000-0000-4000-8000-0000000f0e5c', '00000000-0000-0000-0000-000000000000', 'links', 'https://lowispike.com/', 'For You', 0, 'done', '2099-01-01') on conflict (id) do nothing;
insert into public.knowledge_hidden (job, owner) values ('00000000-0000-4000-8000-0000000f0e5c', '00000000-0000-0000-0000-000000000000') on conflict do nothing;

create or replace function public.fy_recipes_take() returns int language plpgsql security definer set search_path = '' as $$
declare p record; j constant uuid := '00000000-0000-4000-8000-0000000f0e5c'; n int := 0; today int;
begin
  select count(*) into today from public.fy_recipe_asks where at > now() - interval '1 day';
  for p in
    select x.id::text as id, x.user_id, split_part(split_part(x.url, '?', 1), '#', 1) as url, coalesce(x.meta->>'vid', '') as vid, case when x.url ~* 'tiktok\.com/' then 'tiktok' else 'instagram' end as plat
    from public.posts x
    where x.created_at > now() - interval '2 days' and x.url ~* '^https://([a-z]+\.)?(tiktok\.com/[^[:space:]"''<>]{2,200}|instagram\.com/([^/[:space:]"''<>]{1,40}/)?(reel|reels|p|tv)/[A-Za-z0-9_-]{5,40})'
      and not exists (select 1 from public.fy_recipe_asks a where a.post = x.id::text)
    order by x.created_at limit 20
  loop
    exit when today >= 40;
    if (select count(*) from public.fy_recipe_asks a where a.uid = p.user_id and a.at > now() - interval '1 day') >= 5 then continue; end if;
    insert into public.fy_recipe_asks (post, uid) values (p.id, p.user_id) on conflict do nothing;
    if exists (select 1 from public.video_recipes v where v.url = p.url or (p.vid ~ '^\d{8,25}$' and (v.url like '%/' || p.vid || '%' or v.thumb like '%/' || p.vid || '.%'))) then continue; end if;   -- known already: its post finds the recipe by itself
    insert into public.tx_items (job, pos, platform, url, vid, how)
      values (j, (select coalesce(max(i.pos), 0) + 1 from public.tx_items i where i.job = j), p.plat, p.url, p.vid, 'full') on conflict do nothing;
    today := today + 1; n := n + 1;
  end loop;
  if exists (select 1 from public.tx_items where job = j and status = 'pending') then update public.tx_jobs set status = 'working', updated_at = now() where id = j and status <> 'working'; end if;
  return n;
end $$;
revoke execute on function public.fy_recipes_take() from public, anon, authenticated;

create or replace function public.video_recipes_fill() returns int language plpgsql security definer set search_path = '' as $$
begin
  perform public.fy_recipes_take();
  insert into public.video_recipes (item, url, creator)
    select i.id, i.url, lower(coalesce(substring(i.title from '^@([^:[:space:]]{1,40}):'), ''))
    from public.tx_items i join public.tx_jobs j on j.id = i.job
    where j.kind = 'links' and j.total >= 20 and j.id <> '00000000-0000-4000-8000-0000000f0e5c' and i.platform = 'tiktok' and i.status = 'done' and length(i.text) >= 60
      and exists (select 1 from public.tx_items f where f.job = j.id and f.text like '%SHOWN:%')
    on conflict do nothing;
  insert into public.video_recipes (item, url, creator, from_post)
    select i.id, i.url, lower(coalesce(substring(i.title from '^@([^:[:space:]]{1,40}):'), '')), true
    from public.tx_items i where i.job = '00000000-0000-4000-8000-0000000f0e5c' and i.status = 'done' and length(i.text) >= 60
    on conflict do nothing;
  return (select count(*)::int from public.video_recipes where state = 'new' and tries < 3 and next_at < now());
end $$;
revoke execute on function public.video_recipes_fill() from public, anon, authenticated;

-- as in video_recipes_20261230.sql, plus p: a member posted this one
create or replace function public.video_recipes_list(p_lang text) returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', v.item, 'url', v.url, 'by', v.creator, 'p', v.from_post, 'img', v.thumb,
      'n', v.r->>'n', 'ing', v.r->'ing', 'e', (select jsonb_agg(x->>'n') from jsonb_array_elements(v.rec->'en'->'ing') x), 'steps', v.r->'steps', 'swap', case when v.r->>'swap' ~* '^\s*(no|not|nothing|none|kein|keine|nichts|nicht|nada)\M.*(need|necessary|replac|swap|nötig|notwendig|ersatz|ersetz|austausch|necesit|necesari|reemplaz|cambi)' then '' else coalesce(v.r->>'swap', '') end) order by v.item), '[]'::jsonb)
  from (select *, coalesce(rec->(case when p_lang in ('de', 'es') then p_lang else 'en' end), rec->'en') as r
        from public.video_recipes where state = 'ok' and rec is not null limit 400) v
$$;
revoke execute on function public.video_recipes_list(text) from public;
grant execute on function public.video_recipes_list(text) to anon, authenticated;
select 'For You links ok' as done;
