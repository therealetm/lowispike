-- Studio open browsing (3 Dec 2026, Emmanuel: "Studio looks open, no lock at the door ... paywall when they tap a video";
-- shared links show a preview, then "Sign in or register to view"). Safe to run twice. Needs studio_members_20261203.sql first.
--  * public.studio_config stays members + owner only (full Swipe file: transcripts, strategy, why it works).
--  * public.studio_preview(): everyone (also signed out) gets the list level only: id, link, creator, views, thumbnail, hook,
--    playlists, hidden/deleted flags, and the first 2 strategy steps as a teaser. No transcript, no on-screen text, no why.
--  * public.studio_cards_full: the complete built-in cards W1-W23 (studio/cards.json now only holds the preview of each),
--    readable by members and the owner only. Filled by the member-deploy workflow.
create or replace function public.studio_strip(x jsonb) returns jsonb language sql immutable set search_path = '' as $f$
  select case when jsonb_typeof(x) <> 'object' then '{}'::jsonb else
    coalesce((select jsonb_object_agg(e.key, e.value) from jsonb_each(x) e
      where e.key = any (array['id','builtin','link','links','creator','views','followers','thumb','hook','ts','hide','gone','bio','who'])), '{}'::jsonb)
    || case when jsonb_typeof(x->'strategy') = 'array' then jsonb_build_object('strategy', coalesce((select jsonb_agg(s.v order by s.o)
         from jsonb_array_elements(x->'strategy') with ordinality as s(v, o) where s.o <= 2), '[]'::jsonb)) else '{}'::jsonb end end $f$;
create or replace function public.studio_preview() returns jsonb language sql stable security definer set search_path = '' as $f$
  select jsonb_build_object('v', 2, 'preview', true, 'agent', '[]'::jsonb,
    'lists', coalesce(c.data->'lists', '[]'::jsonb),
    'swipe', coalesce((select jsonb_agg(public.studio_strip(x)) from jsonb_array_elements(case when jsonb_typeof(c.data->'swipe') = 'array' then c.data->'swipe' else '[]'::jsonb end) x), '[]'::jsonb),
    'items', coalesce((select jsonb_object_agg(e.key, public.studio_strip(e.value)) from jsonb_each(case when jsonb_typeof(c.data->'items') = 'object' then c.data->'items' else '{}'::jsonb end) e), '{}'::jsonb))
  from public.studio_config c where c.id = 'main' $f$;
revoke all on function public.studio_preview() from public;
grant execute on function public.studio_preview() to anon, authenticated;

create table if not exists public.studio_cards_full (id text primary key, card jsonb not null, updated_at timestamptz not null default now());
alter table public.studio_cards_full enable row level security;
revoke all on public.studio_cards_full from public, anon, authenticated;
grant select on public.studio_cards_full to authenticated;
drop policy if exists "studio cards full members" on public.studio_cards_full;
create policy "studio cards full members" on public.studio_cards_full for select to authenticated using (public.is_studio_member());
