-- 30 Dec 2026: the new folder voices/ (the lines Muse records) is a reserved profile name too, like every folder of the site.
-- The same function as in public_page_20261220.sql, nothing else touched. Safe to run again.
create or replace function public.page_reserved(h text)
returns boolean language sql immutable set search_path = '' as $$
  select coalesce(h, '') = any (array[
    'u', 'app', 'admin', 'lowispike', 'api', 'help', 'www', 'index', 'support', 'privacy', 'impressum', 'login', 'signup', 'settings',
    'me', 'official', 'team', 'owner', 'root', 'null', 'undefined',
    'affiliates', 'app-voice', 'behealthy', 'camera', 'chat', 'claim', 'companion', 'create', 'dac', 'data', 'docs', 'doors', 'fakeaway', 'fhp',
    'fonts', 'fy-img', 'gap', 'handoff', 'home-stream', 'ios', 'kitchen', 'last-words-voice', 'launch', 'list', 'mail', 'media', 'move',
    'mystore', 'playtest', 'pmos', 'post', 'review-voice', 'santa', 'scripts', 'seller-zone-img', 'share-in', 'sleep', 'startup',
    'steps', 'store', 'stream-ride', 'studio', 'supabase', 'tests', 'tools', 'tutorial-img', 'tutorial-voice', 'vendor', 'voices', 'water'])
$$;
revoke all on function public.page_reserved(text) from public;
grant execute on function public.page_reserved(text) to anon, authenticated;
