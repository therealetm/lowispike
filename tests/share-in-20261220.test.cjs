/* 20 Dec 2026, share-in: a TikTok / YouTube / Instagram link into For You without opening the app (share-in-core.js, share-in.js,
   share-in/index.html, sw.js, manifest.webmanifest; server: supabase/functions/share-in, supabase/tx/share_in_20261220.sql).
   The owner, 19 Dec 2026: "I want the shortest of shortcuts from, you watch a video on TikTok and then you can just copy a link and
   you don't have to open the app. To post this video into the shared cross-platform FYP." These tests pin the rules, the personal
   share key's limits and the wiring. The server handler runs here for real, against a small fake database. */
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url');
const ROOT = path.join(__dirname, '..'), R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const C = require('../share-in-core.js');
const ts = f => import(pathToFileURL(path.join(ROOT, f)).href);
const ME = '00000001-0000-4000-8000-000000000001', OTHER = '00000002-0000-4000-8000-000000000002';
const TT = 'https://www.tiktok.com/@cook/video/7300000000000000009';

/* a fake of everything the handler touches: tables in memory, a counter for limits, a fixed clock */
function world(o) {
  o = o || {};
  const db = { posts: [], keys: new Map(), conf: new Map(), kicks: new Set(o.kicked || []), profiles: { [ME]: { name: 'Robin', lv: 4 }, [OTHER]: { name: '', lv: 0 } } };
  const calls = [], rates = new Map(); let now = Date.UTC(2026, 11, 20, 10, 0, 0), n = 0;
  const jr = (b, s) => new Response(JSON.stringify(b), { status: s || 200 });
  const io = {
    async db(p, init) {
      init = init || {}; const m = init.method || 'GET', body = init.body ? JSON.parse(init.body) : null;
      calls.push({ p, m, body: init.body || '' });
      const u = new URL('http://db/' + p), t = u.pathname.slice(1), q = k => (u.searchParams.get(k) || '').replace(/^eq\./, '');
      if (o.dbDown) return jr({}, 500);
      if (t === 'community_kicks') return jr(db.kicks.has(q('user_id')) ? [{ user_id: q('user_id') }] : []);
      if (t === 'posts' && m === 'GET') return jr(db.posts.filter(r => r.user_id === q('user_id') && r.url === q('url')).slice(0, 1).map(r => ({ id: r.id })));
      if (t === 'posts' && m === 'POST') { db.posts.push(body); return jr({}, 201); }
      if (t === 'profiles') return jr(db.profiles[q('id')] ? [db.profiles[q('id')]] : []);
      if (t === 'share_keys' && m === 'GET') { const out = []; for (const [k, v] of db.keys) if ((q('key_hash') && v.key_hash === q('key_hash')) || (q('user_id') && k === q('user_id'))) out.push(Object.assign({ user_id: k }, v)); return jr(out); }
      if (t === 'share_keys' && m === 'POST') { db.keys.set(body.user_id, { key_hash: body.key_hash, created_at: body.created_at, used_at: null, uses: 0 }); return jr({}, 201); }
      if (t === 'share_keys' && m === 'DELETE') { db.keys.delete(q('user_id')); return jr({}); }
      if (t === 'rpc/share_key_used') { for (const v of db.keys.values()) if (v.key_hash === body.p_hash) v.uses++; return jr(null); }
      if (t === 'share_in_config' && m === 'GET') return jr(db.conf.has('shortcut') ? [{ v: db.conf.get('shortcut') }] : []);
      if (t === 'share_in_config' && m === 'POST') { db.conf.set(body.k, body.v); return jr({}, 201); }
      return jr({}, 404);
    },
    user: async req => { const a = req.headers.get('authorization') || ''; return a === 'Bearer me' ? ME : a === 'Bearer other' ? OTHER : ''; },
    owner: async req => (req.headers.get('authorization') || '') === 'Bearer me' && !!o.owner,
    rate: async (b, s, max) => { if (o.noRate) return true; const k = b + '|' + s, x = (rates.get(k) || 0) + 1; rates.set(k, x); return x <= max; },
    meta: async (url, plat) => { if (o.metaFails) throw new Error('down'); return plat === 'instagram' ? null : { title: 'Crispy tacos #lowcarb', author: 'Lena Cooks', handle: '@cook', thumb: 'https://x.supabase.co/storage/v1/object/public/media/tiktok/7300000000000000009.jpg', vid: '7300000000000000009' }; },
    check: async (uid, title, url) => { if (o.checkFails) throw new Error('ai'); return /prank/.test(url) ? { fits: false, why: 'A prank.' } : { fits: true, why: '' }; },
    ip: () => o.ip || '203.0.113.9', now: () => now + (n++), rnd: () => 0.123456
  };
  return { db, io, calls, rates, tick: ms => { now += ms; } };
}
const req = (body, auth) => new Request('https://x.supabase.co/functions/v1/share-in', { method: 'POST', headers: auth ? { authorization: 'Bearer ' + auth, 'content-type': 'application/json' } : { 'content-type': 'application/json' }, body: typeof body === 'string' ? body : JSON.stringify(body) });
async function go(S, w, body, auth) { const r = await S.handle(req(body, auth), w.io); const txt = await r.text(); let j = null; try { j = JSON.parse(txt); } catch (e) { j = null; } return { status: r.status, type: r.headers.get('content-type') || '', txt, j }; }
async function newKey(S, w, auth) { const r = await go(S, w, { action: 'key_new' }, auth || 'me'); assert.equal(r.status, 200); return r.j.key; }

/* ---------- which links count ---------- */
test('only TikTok, YouTube and Instagram video links count, as https, found inside whatever was shared or copied', () => {
  assert.equal(C.pick('Look! https://vm.tiktok.com/ZMabc123/ #fyp'), 'https://vm.tiktok.com/ZMabc123/');
  assert.equal(C.pick('http://www.youtube.com/watch?v=dQw4w9WgXcQ&t=3.'), 'https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=3', 'http becomes https, the full stop is not part of the link');
  assert.equal(C.pick('https://youtu.be/dQw4w9WgXcQ'), 'https://youtu.be/dQw4w9WgXcQ');
  assert.equal(C.pick('https://www.instagram.com/reel/Cabc/?igsh=1#x'), 'https://www.instagram.com/reel/Cabc/?igsh=1', 'the fragment is dropped');
  assert.equal(C.pick({ title: 'Tacos', text: 'see https://www.tiktok.com/@a/video/123456789', url: '' }), 'https://www.tiktok.com/@a/video/123456789', 'Android puts the link in text');
  assert.equal(C.pick({ url: 'https://example.com/x', text: 'https://m.youtube.com/shorts/abcdefghijk' }), 'https://m.youtube.com/shorts/abcdefghijk', 'the first ALLOWED link');
  for (const bad of ['', 'no link here', 'https://example.com/video', 'https://tiktok.com.evil.example/x', 'https://eviltiktok.com/x', 'https://evil.example/?u=https://tiktok.com.evil.example/', 'javascript:alert(1)//tiktok.com', 'ftp://tiktok.com/x',
    'https://user:pw@tiktok.com/x', 'https://tiktok.com:8443/x', 'https://youtu.be.evil.example/x', 'https://www.tiktok.com/' + 'a'.repeat(700), 'tiktok.com/@a/video/1', null, undefined, 42, {}])
    assert.equal(C.pick(bad), '', String(bad).slice(0, 60));
  assert.equal(C.platOf('https://vt.tiktok.com/x'), 'tiktok'); assert.equal(C.platOf('https://music.youtube.com/watch?v=x'), 'youtube'); assert.equal(C.platOf('https://instagr.am/p/x'), 'instagram'); assert.equal(C.platOf('https://vimeo.com/1'), '');
});
test('no listing of a profile or channel and no unofficial API: the phone only ever asks our own function', () => {
  for (const f of ['share-in.js', 'share-in-core.js', 'share-in/index.html']) {
    const s = R(f);
    assert.doesNotMatch(s, /oembed|api\.tiktok|tikwm|graph\.instagram|googleapis\.com\/youtube|\/comment/i, f);
  }
  const srv = R('supabase/functions/share-in/index.ts') + R('supabase/functions/share-in/core.ts');
  assert.doesNotMatch(srv, /api\.tiktok|tikwm|graph\.instagram|googleapis\.com\/youtube|comment_list|\/comments/i);
  assert.match(srv, /www\.youtube\.com\/oembed\?format=json/, 'YouTube: its public oEmbed for the title, one video');
  assert.match(srv, /functions\/v1\/tiktok-meta/, 'TikTok: our own tiktok-meta, one video');
});
test('the server keeps the same link rule and key shape as the phone', async () => {
  const S = await ts('supabase/functions/share-in/rules.ts');
  assert.equal(String(S.HOSTS), String(C.HOSTS)); assert.equal(S.MAX_URL, C.MAX_URL); assert.equal(String(S.KEY_RE), String(C.KEY_RE));
  for (const s of ['x https://vm.tiktok.com/ZMabc/ y', 'http://youtu.be/abc.', 'https://example.com/', 'https://user:pw@tiktok.com/x', 'https://www.instagram.com/reel/C1/?a=b#c', ''])
    assert.equal(S.pick(s), C.pick(s), s);
  const good = 'https://www.icloud.com/shortcuts/0123456789abcdef0123456789abcdef';
  for (const u of [good, good + '/', 'http' + good.slice(5), 'https://icloud.com.evil.example/shortcuts/0123456789abcdef0123456789abcdef', 'https://www.icloud.com/shortcuts/xyz', ''])
    assert.equal(S.okShortcut(u), C.okShortcut(u), u);
  assert.equal(C.okShortcut(good), true); assert.equal(C.okShortcut(good + '?x=1'), false);
});

/* ---------- the personal share key ---------- */
test('a key is 32 random bytes; the server stores only its hash and compares without an early exit', async () => {
  const S = await ts('supabase/functions/share-in/rules.ts');
  const a = S.newKey(), b = S.newKey();
  assert.match(a, /^[A-Za-z0-9_-]{43}$/); assert.notEqual(a, b); assert.ok(C.okKey(a));
  assert.equal(Buffer.from(a.replace(/-/g, '+').replace(/_/g, '/') + '=', 'base64').length, 32);
  const h = await S.hashKey(a);
  assert.match(h, /^[0-9a-f]{64}$/); assert.equal(h, await S.hashKey(a)); assert.notEqual(h, await S.hashKey(b));
  assert.equal(S.safeEqual(h, h), true); assert.equal(S.safeEqual(h, h.slice(0, 63) + (h[63] === '0' ? '1' : '0')), false); assert.equal(S.safeEqual(h, h.slice(0, 10)), false); assert.equal(S.safeEqual('', ''), true);
  const src = R('supabase/functions/share-in/rules.ts'), fn = src.slice(src.indexOf('export function safeEqual'), src.indexOf('// the owner\'s signed shortcut'));
  assert.doesNotMatch(fn, /return false|break|===\s*b\b/, 'no early exit');
  assert.match(R('supabase/functions/share-in/core.ts'), /safeEqual\(stored, hash/);
});
test('create, use, regenerate and revoke: the key posts a link as its owner, an old or revoked key does nothing', async () => {
  const S = await ts('supabase/functions/share-in/core.ts'), w = world();
  assert.equal((await go(S, w, { action: 'key_new' })).status, 401, 'making a key needs the app sign-in');
  assert.deepEqual((await go(S, w, { action: 'key_status' }, 'me')).j, { ok: true, has: false, created_at: null, used_at: null, uses: 0 });
  const k1 = await newKey(S, w);
  assert.ok(C.okKey(k1));
  const st = (await go(S, w, { action: 'key_status' }, 'me')).j; assert.equal(st.has, true); assert.equal(JSON.stringify(st).indexOf(k1), -1, 'the server cannot show the key again');
  const r = await go(S, w, { key: k1, url: 'Watch this ' + TT + ' !' });
  assert.equal(r.status, 200); assert.match(r.type, /^text\/plain/); assert.equal(r.txt, 'Posted to For You', 'one plain line for the Shortcut\'s notification');
  assert.equal(w.db.posts.length, 1); assert.equal(w.db.posts[0].user_id, ME); assert.equal(w.db.posts[0].url, TT); assert.equal(w.db.keys.get(ME).uses, 1);
  const k2 = await newKey(S, w);
  assert.notEqual(k1, k2);
  assert.equal((await go(S, w, { key: k1, url: 'https://youtu.be/aaaaaaaaaaa' })).status, 401, 'a new key ends the old one');
  assert.equal((await go(S, w, { key: k2, url: 'https://youtu.be/aaaaaaaaaaa', format: 'json' })).j.ok, true);
  assert.deepEqual((await go(S, w, { action: 'key_revoke' }, 'me')).j, { ok: true });
  const dead = await go(S, w, { key: k2, url: 'https://youtu.be/bbbbbbbbbbb', lang: 'de' });
  assert.equal(dead.status, 401); assert.equal(dead.txt, 'Dieser Schlüssel gilt nicht. Erstelle in LOWiSPIKE einen neuen.');
  assert.equal(w.db.posts.length, 2);
  assert.equal((await go(S, w, { action: 'key_revoke' }, 'other')).status, 200, 'revoking is only ever your own key');
});
test('the key is never written anywhere: only its hash reaches the database, and no answer but key_new carries it', async () => {
  const S = await ts('supabase/functions/share-in/core.ts'), w = world();
  const k = await newKey(S, w);
  const answers = [];
  for (const b of [{ key: k, url: TT }, { key: k, url: TT, format: 'json' }, { key: k, url: 'nothing' }, { key: k + 'x', url: TT }, { key: k, url: 'https://www.tiktok.com/@a/video/1?prank=1', format: 'json' }])
    answers.push((await go(S, w, b)).txt);
  answers.push((await go(S, w, { action: 'key_status' }, 'me')).txt, (await go(S, w, { action: 'shortcut' })).txt);
  for (const a of answers) assert.equal(a.indexOf(k), -1);
  for (const c of w.calls) { assert.equal(c.p.indexOf(k), -1, c.p); assert.equal(c.body.indexOf(k), -1); }
  assert.equal(JSON.stringify([...w.db.keys]).indexOf(k), -1); assert.match(w.db.keys.get(ME).key_hash, /^[0-9a-f]{64}$/);
  for (const f of ['index.ts', 'core.ts', 'rules.ts']) assert.doesNotMatch(R('supabase/functions/share-in/' + f), /console\.(log|info|warn|error|debug)/, f + ': nothing is logged, so no key and no link can end up in a log');
});
test('a key grants one thing: post a link to For You as me. Every other action ignores it', async () => {
  const S = await ts('supabase/functions/share-in/core.ts'), w = world({ owner: true });
  const k = await newKey(S, w);
  for (const action of ['key_revoke', 'key_new', 'key_status', 'shortcut_set', 'shortcut', 'delete', 'anything']) {
    const r = await go(S, w, { key: k, action, url: TT, link: 'https://www.icloud.com/shortcuts/0123456789abcdef0123456789abcdef' });
    assert.equal(r.status, 400, action); assert.equal(r.txt.indexOf(k), -1);
  }
  assert.equal(w.db.keys.has(ME), true, 'still there'); assert.equal(w.db.conf.size, 0); assert.equal(w.db.posts.length, 0);
  const writes = w.calls.filter(c => c.m !== 'GET' && !/^share_keys\?on_conflict/.test(c.p));
  assert.deepEqual(writes, [], 'nothing was written with the key alone');
  await go(S, w, { key: k, url: TT });
  const after = w.calls.filter(c => c.m !== 'GET' && !/^share_keys\?on_conflict/.test(c.p)).map(c => c.m + ' ' + c.p.split('?')[0]);
  assert.deepEqual(after, ['POST posts', 'POST rpc/share_key_used'], 'a keyed post writes one post and one use count');
  /* a wrong or malformed key: no post, and a malformed one is not even looked up */
  const n0 = w.calls.length;
  for (const bad of ['', 'short', k.slice(0, 42), k + 'A', k.replace(/.$/, '!'), 123, null, {}, [k]]) assert.equal((await go(S, w, { key: bad, url: 'https://youtu.be/ccccccccccc' })).status, 401, JSON.stringify(bad));
  assert.equal(w.calls.slice(n0).filter(c => /share_keys/.test(c.p)).length, 0);
  const other = (k[0] === 'A' ? 'B' : 'A') + k.slice(1);
  assert.equal((await go(S, w, { key: other, url: 'https://youtu.be/ccccccccccc' })).status, 401);
  assert.equal(w.db.posts.length, 1);
});
test('limits: 12 posts an hour and 40 a day per person, 60 keyed calls an hour per address (counted before the key is looked at), 10 new keys a day', async () => {
  const S = await ts('supabase/functions/share-in/core.ts');
  assert.deepEqual([S.LIMITS.hour, S.LIMITS.day, S.LIMITS.ip, S.LIMITS.keys], [12, 40, 60, 10]);
  const w = world(), k = await newKey(S, w);
  for (let i = 0; i < 12; i++) assert.equal((await go(S, w, { key: k, url: 'https://youtu.be/vid' + String(i).padStart(8, '0') })).status, 200, 'post ' + i);
  const over = await go(S, w, { key: k, url: 'https://youtu.be/vid00000099' });
  assert.equal(over.status, 429); assert.equal(over.txt, 'That\'s a lot for now. Try again a little later.'); assert.equal(w.db.posts.length, 12);
  assert.equal((await go(S, w, { action: 'post', url: 'https://youtu.be/vid00000098' }, 'me')).status, 429, 'the share sheet shares the same allowance');
  assert.equal((await go(S, w, { key: k, url: 'https://youtu.be/vid00000003' })).txt, 'Already in For You', 'a link already posted costs nothing');
  /* guessing keys from one address stops after 60 tries an hour, with no database look-up after that */
  const w2 = world(); const k2 = await newKey(S, w2); let st = [];
  for (let i = 0; i < 62; i++) st.push((await go(S, w2, { key: 'A'.repeat(42) + 'B', url: TT })).status);
  assert.deepEqual(st.slice(0, 60).every(x => x === 401) && st.slice(60), [429, 429]);
  assert.equal((await go(S, w2, { key: k2, url: TT })).status, 429, 'the address is over its limit, even with the right key');
  const src = R('supabase/functions/share-in/core.ts');
  assert.ok(src.indexOf('"share-in-ip:"') < src.indexOf('share_keys?select=user_id,key_hash'), 'counted first');
  const w3 = world(); st = [];
  for (let i = 0; i < 11; i++) st.push((await go(S, w3, { action: 'key_new' }, 'me')).status);
  assert.deepEqual(st.slice(9), [200, 429]);
});
test('the post is the row the app itself writes for a link, with the same checks: allowed host, not removed, not off topic, once', async () => {
  const S = await ts('supabase/functions/share-in/core.ts'), w = world();
  const r = await go(S, w, { action: 'post', url: TT }, 'me');
  assert.equal(r.status, 200); assert.equal(r.j.ok, true); assert.match(r.j.id, /^t[a-z0-9]{10,16}$/);
  const row = w.db.posts[0];
  /* the same columns index.html publish() sends (plus user_id, which the app's session supplies) */
  const pub = /const row = \{id:p\.id, who:myName\(\) \|\| "Member", ([^}]+)\};/.exec(R('index.html'));
  assert.ok(pub, 'publish() row found');
  const cols = ['id', 'who'].concat(pub[1].split(/,\s*(?=[a-z_]+(?::|,|$))/).map(x => x.split(':')[0].trim())).sort();
  assert.deepEqual(Object.keys(row).filter(k => k !== 'user_id').sort(), cols);
  assert.deepEqual({ who: row.who, plat: row.plat, url: row.url, cap: row.cap, photo_url: row.photo_url, video_url: row.video_url, rec: row.rec, mine: row.mine, lv: row.lv, art: row.art },
    { who: 'Robin', plat: 'tiktok', url: TT, cap: '', photo_url: '', video_url: '', rec: '', mine: false, lv: 4, art: ['\u2728', 40, 280] });
  assert.deepEqual(row.meta, { title: 'Crispy tacos #lowcarb', author: 'Lena Cooks', handle: '@cook', thumb: 'https://x.supabase.co/storage/v1/object/public/media/tiktok/7300000000000000009.jpg', vid: '7300000000000000009' });
  /* the same link again is the same post */
  const again = await go(S, w, { action: 'post', url: TT + '#again' }, 'me');
  assert.deepEqual(again.j, { ok: true, id: row.id, dup: true }); assert.equal(w.db.posts.length, 1);
  assert.equal((await go(S, w, { action: 'post', url: TT }, 'other')).j.dup, undefined, 'someone else may post the same video');
  assert.equal(w.db.posts[1].who, 'Member', 'no name yet: Member, as in the app'); assert.equal(w.db.posts[1].lv, 1);
  /* refused */
  assert.deepEqual((await go(S, w, { action: 'post', url: 'https://example.com/x' }, 'me')).j, { ok: false, error: 'link' });
  assert.deepEqual((await go(S, w, { action: 'post' }, 'me')).j, { ok: false, error: 'link' });
  const off = await go(S, w, { action: 'post', url: 'https://www.tiktok.com/@a/video/1?prank=1' }, 'me');
  assert.equal(off.status, 422); assert.deepEqual(off.j, { ok: false, error: 'off_topic', why: 'A prank.' });
  assert.equal((await go(S, w, { action: 'post', url: TT })).status, 401, 'not signed in');
  assert.equal(w.db.posts.length, 2);
  const wk = world({ kicked: [ME] }), kk = await newKey(S, wk);
  assert.equal((await go(S, wk, { action: 'post', url: TT }, 'me')).j.error, 'removed'); assert.equal((await go(S, wk, { key: kk, url: TT })).status, 403); assert.equal(wk.db.posts.length, 0, 'someone removed from the community cannot post, with or without a key');
});
test('when the preview or the check cannot answer the post still goes (as in the app); when the database cannot, it says so', async () => {
  const S = await ts('supabase/functions/share-in/core.ts');
  const w = world({ metaFails: true, checkFails: true });
  assert.equal((await go(S, w, { action: 'post', url: TT }, 'me')).j.ok, true); assert.equal(w.db.posts[0].meta, null, 'no made-up title');
  const ig = world(); await go(S, ig, { action: 'post', url: 'https://www.instagram.com/reel/Cabc/' }, 'me'); assert.equal(ig.db.posts[0].meta, null); assert.equal(ig.db.posts[0].plat, 'instagram');
  const down = world({ dbDown: true });
  assert.deepEqual((await go(S, down, { action: 'post', url: TT }, 'me')).j, { ok: false, error: 'fail' });
});
test('an unknown action answers bad_action, a broken body answers body, and only POST is taken', async () => {
  const S = await ts('supabase/functions/share-in/core.ts'), w = world();
  assert.deepEqual((await go(S, w, { action: 'nope' }, 'me')).j, { ok: false, error: 'bad_action' });
  assert.deepEqual((await go(S, w, {}, 'me')).j, { ok: false, error: 'bad_action' });
  for (const b of ['not json', '[1]', '"x"', JSON.stringify({ url: 'x'.repeat(9000) })]) assert.equal((await go(S, w, b, 'me')).j.error, 'body');
  const g = await S.handle(new Request('https://x/functions/v1/share-in', { method: 'GET' }), w.io); assert.equal(g.status, 405);
  const o = await S.handle(new Request('https://x/functions/v1/share-in', { method: 'OPTIONS', headers: { origin: 'https://evil.example' } }), w.io);
  assert.equal(o.headers.get('access-control-allow-origin'), 'https://therealetm.github.io', 'a foreign page is not named in CORS');
});
test('the shortcut link: anyone reads it, only the owner sets it, and only an iCloud shortcut link', async () => {
  const S = await ts('supabase/functions/share-in/core.ts'), w = world({ owner: true }), link = 'https://www.icloud.com/shortcuts/0123456789abcdef0123456789abcdef';
  assert.deepEqual((await go(S, w, { action: 'shortcut' })).j, { ok: true, link: '' });
  assert.equal((await go(S, w, { action: 'shortcut_set', link }, 'other')).j.error, 'not_owner');
  assert.equal((await go(S, w, { action: 'shortcut_set', link })).j.error, 'sign_in');
  assert.equal((await go(S, w, { action: 'shortcut_set', link: 'https://evil.example/shortcut' }, 'me')).j.error, 'bad_request');
  assert.deepEqual((await go(S, w, { action: 'shortcut_set', link }, 'me')).j, { ok: true, link });
  assert.deepEqual((await go(S, w, { action: 'shortcut' })).j, { ok: true, link });
  assert.deepEqual((await go(S, w, { action: 'shortcut_set', link: '' }, 'me')).j, { ok: true, link: '' }, 'empty clears it');
});
test('the same check as a normal post: lowi-ai linkcheck, one prompt and one allowance in two places', async () => {
  const S = await ts('supabase/functions/share-in/rules.ts'), ai = R('supabase/functions/lowi-ai/index.ts'), idx = R('supabase/functions/share-in/index.ts');
  assert.ok(ai.indexOf(JSON.stringify(S.LINKCHECK).slice(1, -1)) > 0, 'the prompt is lowi-ai\'s, word for word');
  const p = S.checkPrompt('Crispy tacos', TT, 'de');
  assert.equal(p, S.LINKCHECK + 'Title: Crispy tacos\nCaption: \nLink: ' + TT + '\nReturn JSON {fits:boolean, why:string (one short sentence in German)}.');
  assert.match(ai, /"Title: " \+ clip\(b\.title, 300\) \+ "\\nCaption: " \+ clip\(b\.caption, 400\) \+ "\\nLink: " \+ clip\(b\.url, 300\)/);
  assert.match(ai, /linkcheck: 10\b/); assert.match(ai, /export const GLOBAL = 400;/);
  assert.match(idx, /CHECK_PER_DAY = 10, CHECK_ALL = 400/); assert.match(idx, /p_feature: "linkcheck"/, 'counted on the same allowance as the app\'s own check');
  const m = /Deno\.env\.get\("GEMINI_MODEL"\) \|\| "([^"]+)"/; assert.equal(m.exec(idx)[1], m.exec(ai)[1]);
  assert.match(idx, /if \(!t\.ok \|\| String\(await t\.json\(\)\) !== "ok"\) return \{ fits: true, why: "" \};/, 'no allowance left: the post goes through, as in the app');
});
test('the SQL: keys and config are closed to everyone but the function, hashes only', () => {
  const q = R('supabase/tx/share_in_20261220.sql');
  assert.match(q, /create table if not exists public\.share_keys \(\s*user_id uuid primary key references auth\.users\(id\) on delete cascade,\s*key_hash text not null unique,/);
  assert.match(q, /constraint share_keys_hash check \(key_hash ~ '\^\[0-9a-f\]\{64\}\$'\)/);
  for (const t of ['share_keys', 'share_in_config']) { assert.match(q, new RegExp('alter table public\\.' + t + ' enable row level security;')); assert.match(q, new RegExp('revoke all on public\\.' + t + ' from public, anon, authenticated;')); }
  assert.doesNotMatch(q, /create policy|grant (select|insert|update|delete|all)[^;]* to (anon|authenticated)/i, 'no policy and no grant: nobody reads a hash through the API');
  assert.match(q, /revoke all on function public\.share_key_used\(text\) from public, anon, authenticated;/);
  assert.doesNotMatch(q, /\bdrop\b|\bdelete from\b|\btruncate\b|alter table public\.posts/i, 'nothing existing is changed or deleted');
  assert.match(R('supabase/tx/share_in_check_20261220.sql'), /^-- read-only/);
  assert.doesNotMatch(R('supabase/tx/share_in_check_20261220.sql'), /key_hash|user_id/, 'the public check shows counts only');
});

/* ---------- the share sheet (Android, desktop) ---------- */
test('the app is in the system share sheet and a shared link lands on the small page share-in/, not on the whole app', () => {
  const mm = JSON.parse(R('manifest.webmanifest')), sm = JSON.parse(R('studio/manifest.webmanifest'));
  assert.deepEqual(mm.share_target, { action: 'share-in/', method: 'GET', params: { title: 'title', text: 'text', url: 'url' } });
  assert.equal(mm.start_url, './'); assert.equal(sm.share_target.action, './', 'the Studio installed by itself keeps its Swipe file share');
  const h = R('share-in/index.html');
  assert.ok(h.length < 12000, 'a small page');
  assert.deepEqual((h.match(/<script[^>]*src="([^"]+)"/g) || []).map(x => /src="([^"]+)"/.exec(x)[1]), ['../share-in-core.js'], 'one script file; the app is not loaded');
  assert.doesNotMatch(h, /apple-ui|world-home|index\.html"|three|clipboard/, 'no app shell, no clipboard');
  const cfg = /window\.LOWI_CFG = (\{[^}]+\});/.exec(R('index.html'))[1];
  assert.ok(h.indexOf('var CFG = ' + cfg + ';') > 0, 'the same public address and publishable key as the app');
  assert.doesNotMatch(h, /service_role|sb_secret|eyJhbGciOi/, 'no secret');
  assert.match(h, /history\.replaceState\(null, '', location\.pathname\)/, 'the shared text leaves the address: a reload never posts twice');
  assert.match(h, /body: JSON\.stringify\(\{action: 'post', url: url, lang: L\}\)/);
  assert.match(h, /storageKey: 'lowi\.auth'/, 'the app\'s own saved sign-in, renewed by the app\'s own library when it ran out');
  assert.match(h, /LIB = '\.\.\/vendor\/supabase-2\.117\.3\.js'/); assert.ok(R('index.html').indexOf('const LIB = "vendor/supabase-2.117.3.js"') > 0 && fs.existsSync(path.join(ROOT, 'vendor/supabase-2.117.3.js')));
  assert.match(h, /href="\.\.\/\?sharein=fy"/); assert.match(R('share-in.js'), /searchParams\.get\('sharein'\) === 'fy'/);
  assert.match(h, /prefers-reduced-motion:reduce/);
  assert.match(h, /<html lang="en">/); assert.match(h, /D\.documentElement\.lang = L/);
});
test('what the share sheet page says for each answer; a link the server could not take waits on the phone', () => {
  assert.equal(C.outcome(200, { ok: true, id: 't1' }), 'done'); assert.equal(C.outcome(200, { ok: true, id: 't1', dup: true }), 'dup');
  assert.equal(C.outcome(400, { ok: false, error: 'link' }), 'nolink'); assert.equal(C.outcome(422, { ok: false, error: 'off_topic' }), 'off');
  assert.equal(C.outcome(429, { ok: false, error: 'limit' }), 'limit'); assert.equal(C.outcome(429, {}), 'limit'); assert.equal(C.outcome(403, { ok: false, error: 'removed' }), 'no');
  for (const [s, j] of [[400, { ok: false, error: 'bad_action' }], [404, { error: 'Function not found' }], [401, { ok: false, error: 'sign_in' }], [500, {}], [200, { ok: true, sim: true, error: 'x' }] /* still ok */, [0, null], [200, {}]])
    assert.equal(C.outcome(s, j), s === 200 && j && j.ok ? 'done' : 'later', s + ' ' + JSON.stringify(j));
  const h = R('share-in/index.html');
  assert.match(h, /if \(st === 'later'\) queue\(url\);/); assert.match(h, /function \(\) \{ queue\(url\); show\('later', url\); \}/, 'no answer at all: it waits too');
  const now = 1e12;
  let q = C.qAdd([], 'see ' + TT, now); q = C.qAdd(q, TT, now + 5); q = C.qAdd(q, 'https://example.com/x', now + 6); q = C.qAdd(q, 'https://youtu.be/aaaaaaaaaaa', now + 7);
  assert.deepEqual(q, [{ u: TT, at: now }, { u: 'https://youtu.be/aaaaaaaaaaa', at: now + 7 }], 'only allowed links, each once');
  assert.deepEqual(C.qTake(q, now + 10), { url: TT, rest: [{ u: 'https://youtu.be/aaaaaaaaaaa', at: now + 7 }] });
  assert.deepEqual(C.qTake(q, now + 8 * 864e5), { url: '', rest: [] }, 'after a week it is forgotten');
  assert.deepEqual(C.qClean([{ u: 'javascript:alert(1)', at: now }, null, 'x', { u: TT, at: 'x' }, { u: TT, at: now + 9e9 }], now), [], 'what the storage holds is never trusted');
  let big = []; for (let i = 0; i < 30; i++) big = C.qAdd(big, 'https://youtu.be/v' + String(i).padStart(10, '0'), now + i);
  assert.equal(big.length, C.QMAX);
});
test('the service worker opens share-in/ from the phone and never reads the shared address', () => {
  const s = R('sw.js');
  assert.match(s, /STATIC\.push\("share-in\.css", "share-in-core\.js", "share-in\.js", "share-in\/index\.html"\);/);
  const at = s.indexOf('if (req.mode === "navigate" && /\\/share-in\\/(index\\.html)?$/.test(url.pathname)) {');
  assert.ok(at > 0 && at < s.indexOf('if (req.mode === "navigate" && !isShell(url)) return;'), 'before the rule that leaves other pages to the network');
  const blk = s.slice(at, s.indexOf('\n  }\n', at));
  assert.match(blk, /caches\.match\(scopePath \+ "share-in\/index\.html"\)/); assert.doesNotMatch(blk, /searchParams|url\.search|postMessage|console/, 'the link stays in the page');
  assert.ok(s.indexOf('STATIC.push("share-in.css"') < s.indexOf('STATIC.push("stone-letters-core.js"'));
  assert.match(s, /function isShell\(url\)\{ return url\.pathname === scopePath \|\| url\.pathname === scopePath \+ "index\.html"; \}/, 'share-in/ is never saved as the app shell');
});

/* ---------- in the app ---------- */
test('loaded once, with the build stamp, before the pinned lines; nothing is added to Home', () => {
  const h = R('index.html');
  const m = /<link rel="stylesheet" href="share-in\.css\?v=(\d{8}-\d{6})"><script src="share-in-core\.js\?v=\1"><\/script><script src="share-in\.js\?v=\1"><\/script>\n<link rel="stylesheet" href="chat-card-companion\.css\?v=\1"><script src="chat-card-companion\.js\?v=\1"><\/script>\n<script src="birthday\.js\?v=\1"><\/script>/.exec(h);
  assert.ok(m, 'one line, in the block before birthday.js (above the line another test pins directly before it), same build id');
  assert.equal(h.split('share-in.js?v=').length, 2); assert.equal(h.split('share-in-core.js?v=').length, 2);
  const js = R('share-in.js');
  assert.doesNotMatch(js, /whPad|home-orbit|tab-home|rdDock|LowiHomeOrbit|misty/i, 'no Home bubble, ring or number');
  assert.match(js, /if \(!C \|\| !D \|\| W\.LowiShareIn\) return;/, 'runs once');
  assert.doesNotMatch(R('home-orbit-v2.js') + R('home-settings-sleep-v2.js'), /share-in|LowiShareIn/);
});
test('the clipboard is read only inside the tap on Paste link, never by itself', () => {
  const js = R('share-in.js');
  assert.equal(js.split('readText').length, 2, 'one place reads the clipboard');
  const fn = js.slice(js.indexOf('  async function paste() {'), js.indexOf('  function compose(url)'));
  assert.match(fn, /txt = await W\.navigator\.clipboard\.readText\(\);/);
  assert.match(js, /if \(a === 'paste'\) paste\(\);/);
  assert.equal(js.split('paste()').length, 3, 'paste() is declared and called from the click handler only');
  for (const part of [js.slice(js.indexOf('function boot()'), js.indexOf('W.LowiShareIn =')), js.slice(js.indexOf('function drain()'), js.indexOf('/* ---------- 3.'))]) assert.doesNotMatch(part, /clipboard|paste\(/);
  assert.match(fn, /if \(txt === null\) \{ compose\(''\); return; \}/, 'the phone refused: New post has the field, where its own Paste works');
  assert.match(fn, /if \(!url\) \{ toast\(t\('nolink'\), 3600\); return; \}/);
});
test('one path into For You: the link goes into New post and its own Post button is pressed; no second feed, no own write', () => {
  const js = R('share-in.js');
  assert.match(js, /T\.compose\(url \|\| ''\)/); assert.match(js, /if \(!b\.disabled\) \{ stop\('go'\); b\.click\(\); return; \}/);
  assert.doesNotMatch(js, /\.publish\(|addPost|T\.posts|from\(['"]posts|\.upsert\(|\.insert\(|award\(|linkcheck/, 'posting, XP and the check stay in the composer');
  assert.match(js, /const touched = \(\) => stop\('touch'\);/, 'a touch on the page hands it back to the person');
  assert.match(js, /if \(rest && rest\.childElementCount > 0\) return stop\('need'\);/, 'a link without a title waits for one line');
  assert.match(js, /if \(mineInFeed\(url\)\) \{ toast\(t\('dup'\)\); return false; \}/);
  const dr = js.slice(js.indexOf('function drain()'), js.indexOf('/* ---------- 3.'));
  assert.match(dr, /if \(!f \|\| !f\.offsetParent \|\| \(w && w\.classList\.contains\('open'\)\) \|\| autoStop \|\| D\.visibilityState === 'hidden'\) return false;/, 'waiting links are posted only with For You on screen');
  assert.ok(dr.indexOf('qWrite(x.rest)') < dr.indexOf('post(x.url)'), 'taken off the list before it is posted: never twice');
  /* the pill rides behind the + For You builds on every repaint */
  assert.match(js, /F\.fabHTML = f;/); assert.match(R('index.html'), /el\.innerHTML = \(window\.FYV \? FYV\.fabHTML\(\) : ""\)/);
});
test('the how-to page is honest about the iPhone, keeps the key off the phone\'s storage and goes one step back', () => {
  const js = R('share-in.js');
  for (const l of ['en', 'de', 'es']) assert.match(C.STR[l].iosWhy, /iPhone/);
  assert.match(C.STR.en.iosWhy, /does not let web apps into its Share menu/);
  assert.deepEqual([...new Set(js.match(/setItem\([^,]+,/g))], ['setItem(C.QKEY,'], 'the only thing saved on the phone is the wait list of links; the key never is');
  assert.doesNotMatch(js, /sessionStorage|indexedDB|document\.cookie/); assert.match(js, /function back\(\) \{ ST\.up = false; ST\.key = '';/);
  assert.match(js, /data-si="back"/); assert.match(js, /function back\(\)[^\n]*compose\(''\)/, 'Back opens New post again, the page it came from');
  assert.match(js, /if \(e\.key !== 'Escape' \|\| !pageUp\(\)\) return; e\.preventDefault\(\); e\.stopImmediatePropagation\(\); back\(\);/);
  assert.match(js, /else ST\.state = 'soon';/, 'an older server: a polite line, no error');
  assert.match(js, /const own = isOwner\(\) && ST\.state === 'ok'/, 'the link field is the owner\'s');
  assert.match(js, /if \(v && !C\.okShortcut\(v\)\) \{ if \(m\) m\.textContent = t\('badLink'\); return; \}/);
  assert.match(js, /box\.insertAdjacentHTML\('beforeend', rowHTML\(\)\)/, 'reached from the New post page, the page For You\'s + opens');
  assert.equal(C.recipe('https://x.supabase.co', ''), 'https://x.supabase.co/functions/v1/share-in\nPOST \u00b7 JSON\nkey = <key>\nurl = Shortcut Input');
  assert.equal(C.endpoint('https://x.supabase.co/'), 'https://x.supabase.co/functions/v1/share-in'); assert.equal(C.endpoint('http://x'), ''); assert.equal(C.endpoint(''), '');
});
test('every line exists in English, German and Spanish, short and without blame', () => {
  const keys = Object.keys(C.STR.en).sort();
  for (const l of ['de', 'es']) assert.deepEqual(Object.keys(C.STR[l]).sort(), keys, l);
  for (const l of ['en', 'de', 'es']) for (const k of keys) {
    const v = typeof C.STR[l][k] === 'function' ? C.STR[l][k](2) + C.STR[l][k](1) : C.STR[l][k];
    assert.ok(typeof v === 'string' && v.trim().length > 0, l + '.' + k);
    assert.ok(v.length <= 130, l + '.' + k + ' is short');
    assert.doesNotMatch(v, /\u2014|you failed|your fault|schuld|culpa|error \d|undefined/i, l + '.' + k);
  }
  assert.equal(C.t('paste', 'de-DE'), 'Link einfügen'); assert.equal(C.t('paste', 'fr'), 'Paste link'); assert.equal(C.t('done', 'es'), 'Publicado en Para ti');
  const S = require('fs').readFileSync(path.join(ROOT, 'supabase/functions/share-in/rules.ts'), 'utf8');
  for (const l of ['en', 'de', 'es']) assert.ok(S.indexOf(JSON.stringify(C.STR[l].done)) > 0 && S.indexOf(JSON.stringify(C.STR[l].dup)) > 0, 'the Shortcut hears the same words (' + l + ')');
});
test('the bar and the pages follow the norm: 48 and 44 high, no blur on the feed, calm with Reduce Motion', () => {
  const css = R('share-in.css');
  /* 28 Dec 2026 (owner: "it's just not how we do it"): not a pill on a dark strip any more, one bar like the chat's: 16 at the sides, 48 high, radius 24 */
  assert.match(css, /html:not\(\[data-tb-keep\]\) #cmFeed>\.si-paste\{position:absolute;left:var\(--nm-pad,16px\);right:var\(--nm-pad,16px\);bottom:0/, 'the whole width, where the chat has its bar; kept from the True Black rewriter');
  assert.match(css, /height:var\(--nm-input-h,48px\);min-width:44px;[^}]*border-radius:var\(--nm-input-r,24px\)/);
  const pill = css.slice(0, css.indexOf('/* ---------- New post'));
  assert.doesNotMatch(pill.replace(/\/\*[\s\S]*?\*\//g, ''), /backdrop-filter|:has\(|filter:|box-shadow/, 'the iPhone crash rule of the feed');
  assert.match(css, /@media \(prefers-reduced-motion:reduce\)/);
  assert.match(css, /\.si-page \.si-b\{[^}]*min-height:var\(--nm-act-h,44px\)/);
});
