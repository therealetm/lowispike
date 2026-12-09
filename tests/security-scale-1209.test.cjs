'use strict';
/* 9 Dec 2026, security and scale review part 2 (TICKETS.md LS-SECURITY-2026-12 items 3-7). */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const UID = '0f3c2b1a-1111-2222-3333-444455556666';
test('media links only from our own Supabase project (a stranger\'s project would see every viewer)', () => {
  const K = require('../community-chat-core.js'), P = require('../post-link-core.js');
  const ours = 'https://vnfwmifmsfecascwaody.supabase.co/storage/v1/object/public/media/' + UID + '/chat-p1234abcd.jpg';
  const theirs = ours.replace('vnfwmifmsfecascwaody', 'abcdefghijklmnop');
  assert.ok(K.photo(K.photoBody(ours, 'hi'), UID));
  assert.equal(K.photoBody(theirs, 'hi'), '');
  assert.equal(K.photo('\u{1F4F7} ' + theirs + ' hi', UID), null);
  assert.equal(K.voice ? K.voice('\u{1F3A4} ' + theirs.replace('chat-p1234abcd.jpg', 'voice-v1234abcd.m4a'), UID) : null, null);
  const u = P.encode({ who: 'a', cap: 'b', photo: theirs }, 'https://x/post/') || '', d = u ? P.decode(u.slice(u.indexOf('#'))) : null;
  assert.ok(!d || !d.s.length, 'a picture from another project never travels in a post link');
  const hand = '#d=' + Buffer.from(JSON.stringify({ w: 'a', c: 'b', s: [theirs] })).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const d2 = P.decode(hand); assert.ok(!d2 || !d2.s.length, 'nor in a link made by hand');
  assert.match(R('shop-scan-core.js'), /vnfwmifmsfecascwaody\\\.supabase\\\.co\\\/storage/);
  assert.doesNotMatch(R('community-chat-core.js') + R('post-link-core.js') + R('shop-scan-core.js'), /\[a-z0-9-\][^\n]{0,8}\\\.supabase\\\.co/);
});
test('tiktok-meta counts every new look at TikTok per caller and for everyone, and only https links', () => {
  const s = R('supabase/functions/tiktok-meta/index.ts');
  assert.match(s, /cf-connecting-ip/); assert.match(s, /p_max: 60, p_global: 1500/);
  const id = s.slice(s.indexOf('if (body.id) {')), url = s.slice(s.indexOf('const link = ttUrl(body.url);'));
  assert.ok(id.indexOf('allowed(req)') < id.indexOf('resolve(link'), 'id path counted before TikTok is asked');
  assert.ok(url.indexOf('allowed(req)') < url.indexOf('resolve(link'), 'url path counted before TikTok is asked');
  assert.match(url, /link\.protocol !== "https:"/);
});
test('food-photo has its own app-wide daily stop and keeps name/translate counts in the database', () => {
  const s = R('supabase/functions/food-photo/index.ts');
  assert.match(s, /const APP_FOOD_DAY = 3000;/);
  assert.equal((s.match(/appOk\(u\.id, "name", NAME_PER_DAY\)/g) || []).length, 2);
  assert.match(s, /appOk\(u\.id, "photo", ROLL_MAX\)/);
  const sql = R('supabase/tx/rate_media_20261209.sql');
  assert.match(sql, /revoke all on public\.fn_rate from public, anon, authenticated;/);
  assert.match(sql, /grant execute on function public\.fn_rate_take\(text, text, int, int\) to service_role;/);
  assert.match(sql, /allowed_mime_types = array\['image\/\*', 'audio\/\*', 'video\/\*'\], file_size_limit = 20971520 where id = 'media'/);
  assert.match(R('tools/sqltest/rate_media.mjs'), /everyone together stops at the app-wide number/);
});
test('the looks only read', () => {
  for (const f of ['supabase/tx/rate_media_check_20261209.sql', 'supabase/tx/scale_look_20261209.sql']) {
    const look = R(f).replace(/--[^\n]*/g, '').replace(/'[^']*'/g, "''");
    assert.doesNotMatch(look, /\b(insert|update|delete|create|alter|drop|grant|revoke|truncate|do)\b/i, f);
  }
  assert.doesNotMatch(R('supabase/tx/scale_look_20261209.sql'), /select\s+(name|avatar|id)\b/i, 'counts only, no rows');
});
test('profiles are no longer pushed live to every phone; changes are fetched every 3 minutes while the app is visible', () => {
  const h = R('index.html');
  assert.doesNotMatch(h, /table:"profiles"/);
  assert.match(h, /function pollProfiles\(\)\{ clearTimeout\(profPollT\); profPollT = setTimeout\(pollProfiles, 180000\);/);
  assert.match(h, /document\.visibilityState === "hidden"\) return;/);
  assert.match(h, /\.gt\("updated_at", since\)\.neq\("name", ""\)\.limit\(200\)/);
});
