-- 30 Dec 2026. The owner: "there are recipes in there that are very valuable. Or maybe we extract it and then put it into like a things to
-- cook, you know, things you can cook that are insulin friendly." / "if we put it on the For You page, it needs to be spread out and
-- silently put on the For You page."
-- One row for every cooking video of his saved lists (tx_items of a "how: full" list). The function video-recipes fills it, one video a
-- minute, and the job stops by itself when nothing is left. The rows stay when the list is deleted in the Studio (no foreign key).
-- Safe to run twice.
create table if not exists public.video_recipes (
  item bigint primary key,                -- tx_items.id it was made from
  url text not null unique,
  creator text not null default '',       -- the handle without @
  state text not null default 'new' check (state in ('new', 'ok', 'no')),
  why text not null default '',
  tries int not null default 0,
  next_at timestamptz not null default now(), asked_at timestamptz,
  rec jsonb,                              -- {en|de|es: {n, ing: [{n, q}], steps: [], swap}}
  thumb text not null default '',
  made_at timestamptz
);
alter table public.video_recipes enable row level security;
revoke all on public.video_recipes from public, anon, authenticated;

-- new videos of his big lists (20 links or more: a few videos he saved for himself stay his) -> rows to do; answers how many are waiting (the minute job asks only when there are some)
create or replace function public.video_recipes_fill() returns int language plpgsql security definer set search_path = '' as $$
begin
  insert into public.video_recipes (item, url, creator)
    select i.id, i.url, lower(coalesce(substring(i.title from '^@([^:[:space:]]{1,40}):'), ''))
    from public.tx_items i join public.tx_jobs j on j.id = i.job
    where j.kind = 'links' and j.total >= 20 and i.platform = 'tiktok' and i.status = 'done' and length(i.text) >= 60
      and exists (select 1 from public.tx_items f where f.job = j.id and f.text like '%SHOWN:%')
    on conflict do nothing;
  return (select count(*)::int from public.video_recipes where state = 'new' and tries < 3 and next_at < now());
end $$;
revoke execute on function public.video_recipes_fill() from public, anon, authenticated;

-- everyone may read the finished ones, in one language, oldest list order first (e: the foods in English, so the Kitchen knows them)
create or replace function public.video_recipes_list(p_lang text) returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', v.item, 'url', v.url, 'by', v.creator, 'img', v.thumb,
      'n', v.r->>'n', 'ing', v.r->'ing', 'e', (select jsonb_agg(x->>'n') from jsonb_array_elements(v.rec->'en'->'ing') x), 'steps', v.r->'steps', 'swap', case when v.r->>'swap' ~* '^\s*(no|not|nothing|none|kein|keine|nichts|nicht|nada)\M.*(need|necessary|replac|swap|nötig|notwendig|ersatz|ersetz|austausch|necesit|necesari|reemplaz|cambi)' then '' else coalesce(v.r->>'swap', '') end) order by v.item), '[]'::jsonb)
  from (select *, coalesce(rec->(case when p_lang in ('de', 'es') then p_lang else 'en' end), rec->'en') as r
        from public.video_recipes where state = 'ok' and rec is not null limit 400) v
$$;
revoke execute on function public.video_recipes_list(text) from public;
grant execute on function public.video_recipes_list(text) to anon, authenticated;

select cron.unschedule('video-recipes') where exists (select 1 from cron.job where jobname = 'video-recipes');
select cron.schedule('video-recipes', '* * * * *', $cron$
  select net.http_post(
    url := 'https://vnfwmifmsfecascwaody.supabase.co/functions/v1/video-recipes',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-tick', (select tick from public.tx_cfg where id = 1)),
    body := '{"action":"tick"}'::jsonb,
    timeout_milliseconds := 5000)
  where (select public.video_recipes_fill()) > 0
$cron$);
select 'video recipes ok' as done, public.video_recipes_fill() as waiting;
