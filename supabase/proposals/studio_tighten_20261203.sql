-- Studio paywall, tighter (3 Dec 2026 evening, Emmanuel: "They can just steal from my swipe file... they don't even need me").
-- Safe to run twice. Needs studio_members_20261203.sql and studio_open_preview_20261203.sql first.
--  * Overview (signed out, or signed in without membership, no share link): playlist names + counts + thumbnails only.
--    No creator handles, no source links, no hook, no strategy.
--  * Share level (a valid link the owner made with studio_share_new()): + creator name, hook/on-screen text, the start of
--    strategy step 1 and how many steps there are. Still no source link.
--  * Members and the owner keep reading studio_config / studio_cards_full as before.
create table if not exists public.studio_share_links (hash text primary key, created_at timestamptz not null default now(), revoked boolean not null default false);
alter table public.studio_share_links enable row level security;
revoke all on public.studio_share_links from public, anon, authenticated;

create or replace function public.studio_share_new() returns text language plpgsql volatile security definer set search_path = '' as $f$
declare k text;
begin
  if not public.is_app_owner() then raise exception 'owner only'; end if;
  k := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
  insert into public.studio_share_links(hash) values (encode(sha256(convert_to(k, 'UTF8')), 'hex'));
  return k;
end $f$;
revoke all on function public.studio_share_new() from public, anon;
grant execute on function public.studio_share_new() to authenticated;

create or replace function public.studio_strip_lv(x jsonb, share boolean) returns jsonb language sql immutable set search_path = '' as $f$
  select case when jsonb_typeof(x) <> 'object' then '{}'::jsonb else
    coalesce((select jsonb_object_agg(e.key, e.value) from jsonb_each(x) e
      where e.key = any (case when share then array['id','builtin','creator','views','followers','thumb','hook','ts','hide','gone']
                              else array['id','builtin','views','followers','thumb','ts','hide','gone'] end)), '{}'::jsonb)
    || case when share and jsonb_typeof(x->'strategy') = 'array' then jsonb_build_object(
         'strategy', case when jsonb_array_length(x->'strategy') > 0 then jsonb_build_array(left(x->'strategy'->>0, 90)) else '[]'::jsonb end,
         'steps', jsonb_array_length(x->'strategy')) else '{}'::jsonb end end $f$;

create or replace function public.studio_card_pv(c jsonb) returns jsonb language sql immutable set search_path = '' as $f$
  with f as (select e->>'label' l, e->>'text' t from jsonb_array_elements(case when jsonb_typeof(c->'fields') = 'array' then c->'fields' else '[]'::jsonb end) e),
  a as (select (select t from f where l ~ '^Ablauf' limit 1) ab, (select t from f where l ~ '^Hook' limit 1) hk, coalesce(c->>'title', '') ti),
  s as (select array(select btrim(regexp_replace(btrim(x), '^„|“$', '', 'g')) from unnest(string_to_array(coalesce(ab, ''), '→')) x where btrim(x) <> '') st from a)
  select jsonb_build_object(
    'creator', case when ti ~ '\(@[^)]+\)' then regexp_replace(ti, '^(.*?)\s*\((@[^)]+)\).*$', '\1 \2') else split_part(ti, ':', 1) end,
    'hook', coalesce(nullif(regexp_replace(coalesce(hk, ''), '^„|“$', '', 'g'), ''), ti),
    'strategy', case when cardinality(st) > 0 then jsonb_build_array(left(st[1], 90)) else '[]'::jsonb end,
    'steps', cardinality(st))
  from a, s $f$;

drop function if exists public.studio_preview();
create or replace function public.studio_preview(k text default null) returns jsonb language sql stable security definer set search_path = '' as $f$
  with sh as (select length(coalesce(k, '')) >= 32 and exists (select 1 from public.studio_share_links l
      where l.hash = encode(sha256(convert_to(coalesce(k, ''), 'UTF8')), 'hex') and not l.revoked) ok)
  select jsonb_build_object('v', 2, 'preview', true, 'level', case when sh.ok then 'share' else 'overview' end, 'agent', '[]'::jsonb,
    'lists', coalesce(c.data->'lists', '[]'::jsonb),
    'swipe', coalesce((select jsonb_agg(public.studio_strip_lv(x, sh.ok)) from jsonb_array_elements(case when jsonb_typeof(c.data->'swipe') = 'array' then c.data->'swipe' else '[]'::jsonb end) x), '[]'::jsonb),
    'items', coalesce((select jsonb_object_agg(e.key, public.studio_strip_lv(e.value, sh.ok)) from jsonb_each(case when jsonb_typeof(c.data->'items') = 'object' then c.data->'items' else '{}'::jsonb end) e), '{}'::jsonb),
    'pv', case when sh.ok then coalesce((select jsonb_object_agg(f.id, public.studio_card_pv(f.card)) from public.studio_cards_full f), '{}'::jsonb) else '{}'::jsonb end)
  from public.studio_config c, sh where c.id = 'main' $f$;
revoke all on function public.studio_preview(text) from public;
grant execute on function public.studio_preview(text) to anon, authenticated;

-- AI for members only, on the server (Emmanuel: non-members must not burn my AI credits). The Studio AI functions count every
-- call through ai_take (subject = the person's id; the owner is 'owner') and pay pictures/videos through ai_credit_take, so the
-- check sits there: a signed-in person without membership gets 'members_only' / false. IP-counted calls (translate, profile) stay.
create or replace function public.studio_member_uid(p uuid) returns boolean language sql stable security definer set search_path = '' as $f$
  select exists (select 1 from public.app_admins a where a.user_id = p) or exists (select 1 from auth.users u where u.id = p and (
    coalesce((u.raw_app_meta_data->>'lowi_member_grant')::boolean, false) or coalesce((u.raw_app_meta_data->>'lowi_member_until')::timestamptz > now(), false))) $f$;
revoke all on function public.studio_member_uid(uuid) from public, anon, authenticated;

create or replace function public.ai_take(p_subject text, p_feature text, p_user_max int, p_global_max int)
returns text language plpgsql security definer set search_path = '' as $$
declare d date := (now() at time zone 'utc')::date; mine int; total int;
begin
  if p_subject ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' and p_user_max < 1000000000
     and not public.studio_member_uid(p_subject::uuid) then return 'members_only'; end if;
  perform pg_advisory_xact_lock(hashtext('ai_take' || d::text));
  select coalesce(sum(n), 0) into total from public.ai_usage where day = d and feature <> 'profile';
  if p_feature <> 'profile' and total >= p_global_max then return 'global'; end if;
  select coalesce(n, 0) into mine from public.ai_usage where day = d and subject = p_subject and feature = p_feature;
  if coalesce(mine, 0) >= p_user_max then return 'user'; end if;
  insert into public.ai_usage (day, subject, feature, n) values (d, p_subject, p_feature, 1)
    on conflict (day, subject, feature) do update set n = public.ai_usage.n + 1;
  delete from public.ai_usage where day < d - 14;
  return 'ok';
end $$;
revoke execute on function public.ai_take(text, text, int, int) from public, anon, authenticated;
grant execute on function public.ai_take(text, text, int, int) to service_role;

create or replace function public.ai_credit_take(p_uid uuid, n integer) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if not public.studio_member_uid(p_uid) then return false; end if;
  update ai_credits set credits = credits - n, updated_at = now() where uid = p_uid and credits >= n;
  return found;
end $$;
revoke all on function public.ai_credit_take(uuid, integer) from public, anon, authenticated;
