'use strict';
/* 30 Dec 2026 (DECISIONS.md "the owner fills a member's link page"). The owner, about a creator who already has an account: "we don't have to
   create an email password. But I need to be able to send you stuff so you can fill up the Linktree. I want to do this manually for
   everyone that I know has a Linktree ... I do have their consent." The server's real handler runs here with a small pretend database that
   keeps the same rules as supabase/tx/page_fill_20261230.sql; the SQL itself runs on a real Postgres in tools/sqltest/page_fill.mjs.
   Fixture people only. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), { pathToFileURL } = require('node:url');
const root = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');
const K = require('../page-kit-core.js'), G = require('../page-guide-core.js'), C = require('../creator-prep-core.js');
const loaded = import(pathToFileURL(path.join(root, 'supabase/functions/creator-prep/handler.ts')).href).then(m => new Promise(r => setTimeout(() => r(m), 60)));
const ID = n => '00000000-0000-4000-8000-0000000000' + n, OWNER = ID('0a'), MIA = ID('b0'), TOM = ID('b1'), PIC = 'https://ugc.production.linktr.ee/';
const PNG = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 73, 72, 68, 82, 1, 2, 3, 4]);
const TREE = () => new Response('<html><body><script id="__NEXT_DATA__" type="application/json">' + JSON.stringify({ props: { pageProps: { account: { description: 'I bake.' },
  links: [{ title: 'My podcast', url: 'https://open.spotify.com/show/abc123', thumbnail: PIC + 'a.png' }, { title: 'All recipes', url: 'https://mia-backt.example/rezepte' }],
  socialLinks: [{ type: 'TIKTOK', url: 'https://www.tiktok.com/@mia.backt' }, { type: 'INSTAGRAM', url: 'https://www.instagram.com/mia.backt' }, { type: 'EMAIL_ADDRESS', url: 'mailto:hallo@mia-backt.example' }] } } }) + '</script></body></html>', { status: 200, headers: { 'content-type': 'text/html' } });
const clone = o => JSON.parse(JSON.stringify(o)), n = k => (k.links || []).length + Object.keys(k.social || {}).length;
function world() {
  const w = { kits: { [MIA]: { bio: 'Hi, I am Mia.', links: [{ t: 'My shop', u: 'https://mia-backt.example/shop' }], v: 1 }, [TOM]: {} }, set: [], stored: [], fetched: [], admin: 0, tree: TREE, before: null };
  const bearer = r => (r.headers.get('authorization') || '').replace(/^Bearer /, ''), never = async () => { w.admin++; throw new Error('the admin API is not asked for a member'); };
  w.io = { now: () => Date.UTC(2026, 11, 30, 22), random: k => new Uint8Array(k), user: async r => (bearer(r) === 'owner' ? { id: OWNER, anon: false } : bearer(r) === 'mia' ? { id: MIA, anon: false } : null), isOwner: async r => bearer(r) === 'owner', rate: async () => true,
    db: { all: never, find: never, insert: never, setLink: never, lock: never, unlock: never, hand: never }, admin: { create: never, get: never, update: never, remove: never }, endSessions: never, pages: never, page: never,
    fetch: async u => { w.fetched.push(u); return w.tree(); }, pic: async () => new Response(PNG, { status: 200, headers: { 'content-type': 'image/png' } }), put: async p => { w.stored.push(p); return true; },
    fill: { find: async q => { w.q = q; return [{ id: MIA, name: 'Mia', handle: '', public: false, n: 1, at: null }]; }, get: async id => (w.kits[id] ? { ok: true, kit: clone(w.kits[id]), name: 'Mia', handle: '', public: false, n: n(w.kits[id]), undo: !!w.before } : { ok: false, why: 'gone' }),
      set: async (o, id, was, kit) => { w.set.push([o, id]); if (w.race) { const r = w.race; w.race = null; r(); } if (JSON.stringify(was) !== JSON.stringify(w.kits[id])) return { ok: false, why: 'again' }; const c = K.clean(kit, { uid: id }); if (!c.ok || c.errors.length) return { ok: false, why: 'kit' }; w.before = w.kits[id]; w.kits[id] = clone(c.kit); return { ok: true, n: n(c.kit) }; },
      undo: async id => { if (!w.before) return { ok: false, why: 'gone' }; w.kits[id] = w.before; w.before = null; return { ok: true, n: n(w.kits[id]) }; } } };
  return w;
}
async function ask(w, body, tok) { const { handle } = await loaded, r = await handle(new Request('https://x.example/functions/v1/creator-prep', { method: 'POST', headers: Object.assign({ 'content-type': 'application/json' }, tok ? { authorization: 'Bearer ' + tok } : {}), body: JSON.stringify(body) }), w.io); return { status: r.status, j: await r.json() }; }

test('what was pasted is taken apart: a Linktree address, links with a name on either side, an e-mail; a bare word is no address', async () => {
  const { pastedFrom } = await loaded, p = v => pastedFrom(v);
  for (const v of ['linktr.ee/mia', 'https://linktr.ee/mia?utm=1', ' https://www.linktr.ee/mia ', '@mia.backt']) assert.ok(p(v).tree, v);
  for (const v of ['', 'mia', 'hallo', 'just some words', 5, null, 'x'.repeat(4001)]) { const r = p(v); assert.deepEqual([r.tree, r.imp.links, r.imp.email], ['', [], ''], String(v).slice(0, 20)); }
  const r = p('linktr.ee/mia\nMy podcast: https://open.spotify.com/show/abc\nhttps://mia.example/a - Recipes\nwww.mia.example/b\nmia.example/c, mia.example/d\nMail me: hallo@mia.example');
  assert.equal(r.tree, 'linktr.ee/mia'); assert.equal(r.imp.email, 'hallo@mia.example');
  assert.deepEqual(r.imp.links, [{ t: 'My podcast', u: 'https://open.spotify.com/show/abc' }, { t: 'Recipes', u: 'https://mia.example/a' }, { t: '', u: 'www.mia.example/b' }, { t: '', u: 'mia.example/c' }, { t: '', u: 'mia.example/d' }]);
});
test('only the owner: a member, a guest and nobody get the one refusal, nothing is read or written', async () => {
  for (const tok of ['mia', '', 'x']) for (const body of [{ action: 'find', q: 'mia' }, { action: 'page', id: MIA }, { action: 'fill', id: MIA, from: 'linktr.ee/mia' }, { action: 'unfill', id: MIA }]) { const w = world(), r = await ask(w, body, tok); assert.equal(r.status, 403); assert.deepEqual(r.j, { ok: false, why: 'no' }); assert.deepEqual([w.set, w.fetched, w.q], [[], [], undefined]); }
});
test('a Linktree address fills the page: what she had stays, her sentence too, pictures go into HER folder, no sign-in is touched', async () => {
  const w = world(), r = await ask(w, { action: 'fill', id: MIA, from: 'https://linktr.ee/mia.backt' }, 'owner');
  assert.equal(r.j.ok, true); assert.deepEqual(w.fetched, ['https://linktr.ee/mia.backt']); assert.deepEqual(r.j.added, ['hallo@mia-backt.example', 'TikTok', 'Instagram', 'My podcast', 'All recipes']); assert.equal(r.j.n, 5); assert.equal(r.j.pictures, 1);
  const k = w.kits[MIA]; assert.equal(k.bio, 'Hi, I am Mia.'); assert.equal(k.links[0].u, 'https://mia-backt.example/shop'); assert.equal(k.links[1].t, 'My podcast'); assert.ok(k.links[1].p.includes('/media/' + MIA + '/link-'));
  assert.ok(w.stored.length === 1 && w.stored[0].startsWith(MIA + '/link-')); assert.deepEqual(w.set, [[OWNER, MIA]]); assert.equal(w.admin, 0);
  assert.deepEqual((await ask(w, { action: 'fill', id: MIA, from: 'linktr.ee/mia.backt' }, 'owner')).j, { ok: false, why: 'same' }, 'the same again adds nothing');
  assert.deepEqual((await ask(w, { action: 'unfill', id: MIA }, 'owner')).j, { ok: true, n: 1 }); assert.equal(w.kits[MIA].links.length, 1);
});
test('Linktree does not answer: with pasted links those still come over and it is said; without, one clear reason', async () => {
  const w = world(); w.tree = () => new Response('no', { status: 503 });
  const a = await ask(w, { action: 'fill', id: TOM, from: 'linktr.ee/tom' }, 'owner'); assert.equal(a.j.ok, false); assert.match(a.j.why, /^tree_[a-z]+$/); for (const l of ['en', 'de', 'es']) assert.match(C.why(l, a.j.why), /Linktree/);
  const b = await ask(w, { action: 'fill', id: TOM, from: 'linktr.ee/tom\nShop https://tom.example/shop' }, 'owner'); assert.equal(b.j.ok, true); assert.deepEqual(b.j.added, ['Shop']); assert.ok(b.j.tree);
});
test('nothing usable, a person who is gone, a page changed in this very moment', async () => {
  const w = world(); assert.equal((await ask(w, { action: 'fill', id: MIA, from: 'hallo' }, 'owner')).j.why, 'nolink'); assert.equal((await ask(w, { action: 'fill', id: ID('ff'), from: 'https://x.example/a' }, 'owner')).j.why, 'gone'); assert.equal((await ask(w, { action: 'fill', id: 'x', from: 'https://x.example/a' }, 'owner')).j.why, 'gone');
  w.race = () => { w.kits[MIA].links.push({ t: 'New by her', u: 'https://mia-backt.example/new' }); };
  const r = await ask(w, { action: 'fill', id: MIA, from: 'https://x.example/a' }, 'owner'); assert.equal(r.j.ok, true); assert.deepEqual(w.kits[MIA].links.map(x => x.u), ['https://mia-backt.example/shop', 'https://mia-backt.example/new', 'https://x.example/a'], 'read again, her new link stays');
  assert.deepEqual((await ask(w, { action: 'find', q: 'm' }, 'owner')).j, { ok: true, people: [] }); assert.equal((await ask(w, { action: 'find', q: ' Mia ' }, 'owner')).j.people.length, 1); assert.equal(w.q, 'Mia');
});
test('the database: closed to everybody but the service role, never a sign-in, never public, never over the person\'s own change', () => {
  const s = read('supabase/tx/page_fill_20261230.sql'), code = s.replace(/^\s*--.*$/gm, ''), fns = [...code.matchAll(/create or replace function public\.(page_fill_\w+)/g)].map(m => m[1]);
  assert.match(code, /alter table public\.page_fills enable row level security/); assert.ok(!/create policy/.test(code)); assert.match(code, /revoke all on public\.page_fills from public, anon, authenticated/);
  for (const f of fns) { const g = [...code.matchAll(new RegExp('grant execute on function public\\.' + f + '\\([^)]*\\) to (\\w+)', 'g'))].map(m => m[1]); assert.deepEqual(g, [/_(me|answer)$/.test(f) ? 'authenticated' : 'service_role'], f); assert.match(code, new RegExp('revoke all on function public\\.' + f + '\\([^)]*\\) from public, anon')); }
  assert.ok(!/(update|insert into|delete from) (auth\.|public\.profiles)/.test(code)); assert.ok(!/page_public\s*=|handle\s*=\s*'/.test(code.replace(/p\.handle = q/g, ''))); assert.match(code, /if not public\.page_fill_keeps\(cur, k\) then/); assert.match(code, /<> f\.after then return jsonb_build_object\('ok', false, 'why', 'changed'\)/);
  assert.ok(fs.existsSync(path.join(root, 'tools/sqltest/page_fill.mjs')));
});
test('the screens: every word in three languages, who then what, the note with the way on and the way back, the link that opens My page', () => {
  const j = read('creator-prep.js'), g = read('page-guide.js'), keys = ['fillMake', 'fillT', 'fillS', 'whoL', 'whoPh', 'whoNone', 'whoWait', 'fromL', 'fromPh', 'fromHint', 'fillGo', 'fillBusy', 'fillKeep', 'unfill', 'unfilled', 'tellT', 'tellPriv', 'tellPub', 'tellGo', 'fillRow', 'tellText', 'e_nolink', 'e_same', 'e_fullpage', 'e_gone', 'e_again', 'e_keep', 'e_kit', 'e_changed', 'e_tree', 'treePart'];
  for (const l of ['en', 'de', 'es']) { for (const k of keys) assert.ok(typeof C.TXT[l][k] === 'string' && C.TXT[l][k], l + ' ' + k); assert.ok(/1/.test(C.TXT[l].onPage(1)) && /5/.test(C.TXT[l].added(5))); for (const k of ['fillN', 'fill1', 'fillPub', 'fillOk', 'fillOut', 'fillGone']) assert.ok(G.t(k, l, { n: 3 }).length > 3 && !/\{n\}/.test(G.t(k, l, { n: 3 })), l + ' ' + k); }
  assert.match(j, /if \(!ST\.owner\) return;\n\s+if \(a === 'list'\) openList\(\);\n\s+else if \(a === 'fill'\) openWho\(\);/); assert.match(j, /if \(n !== FILL\.seq\) return;/); assert.match(read('owner-admin.js'), /LowiCreatorPrep\.rowHTML\(uid\)/);
  assert.match(g, /body: told \+ group\('see'/); assert.match(g, /data-g="filled" data-a="' \+ \(open \? 'pub' : 'ok'\)/); assert.match(g, /data-g="filled" data-a="out"/); assert.match(g, /catch \(e\) \{ return null; \} \}\)\(\);/);
  assert.match(read('profile-page.js'), /own = u\.searchParams\.has\('mypage'\)/); assert.match(j, /link: 'https:\/\/lowispike\.com\/\?mypage=1'/);
  /* a page's own Back that the shared one stands in for is still its Back: no second button over it */
  assert.match(read('index.html'), /b\.classList\.contains\('lw-bx-src'\) \? b\.getClientRects\(\)\.length > 0 : shown\(b\)/);
});
test('the owner\'s buttons stand on the "…" page of somebody\'s profile (they went missing with the old member sheet)', () => {
  const o = read('owner-admin.js'), p = read('profile-page.js'), more = p.slice(p.indexOf('    function openMore(st) {'), p.indexOf('    /* 24 Dec 2026: my own More page'));
  assert.match(more, /pp-morecard" data-person="' \+ esc\(p\.uid\)/, 'the page says whose it is'); assert.match(more, /R\.sheet\('<div class="cs-sheet"/, 'opened through the sheet the owner\'s module listens to'); assert.match(more, /<div class="cp-blk">/);
  const d = o.slice(o.indexOf('    function decorate(ov) {'), o.indexOf('    function wrapSheet() {'));
  assert.match(d, /if \(!ST\.owner \|\| !ov/); assert.match(d, /ov\.querySelector\('\.pp-morecard\[data-person\]'\)/); assert.match(d, /pc\.querySelector\('\.oa-mem'\) \|\| !C\.canAct\(ST\.owner, myId\(\), /, 'once, never for oneself or the owner'); assert.match(d, /pc\.insertBefore\(m\.firstChild, at\)/);
  assert.match(o, /r\.sheet = w;/);
});
