/* 1 Jan 2027. The owner: "I want to be able to do this for other people manually too ... upload that into where it's supposed to be ... fill
   out all the stats and the grocery list ... send her a little notification that she can make her video herself". eat-gift.js, eat-in gift_*,
   supabase/tx/kitchen_gifts_20270101.sql (its rules run on a real Postgres in tools/sqltest/kitchen_gifts.mjs), n1-push kitchen.ts. Fixture people only. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), { edgeSource } = require('./lib-edge-source.cjs');
const G = require('../eat-gift.js'), E = require('../eat-core.js'), JS = R('eat-gift.js'), SQL = R('supabase/tx/kitchen_gifts_20270101.sql'), PUSH = R('supabase/functions/n1-push/index.ts'), K = R('supabase/functions/n1-push/kitchen.ts');
const ID = n => '00000000-0000-4000-8000-00000000000' + n, OWNER = ID(1), MIA = ID(2), LIST = { n: 'Mia', w: 'strict', t: 1, i: [['Döner mit Brot', 'doener', 'l', 5, 950, 88, 7.5, 8], ['Cola', 'cola', 'x', 7, 140, 35, 1, 0]] };

test('a prepared list goes into a link and comes out the same; anything else is no list', () => {
  const l = G.unpack('https://lowispike.com/#' + G.pack(LIST)); assert.strictEqual(l.name, 'Mia'); assert.strictEqual(l.way, 'strict'); assert.strictEqual(l.note, true); assert.strictEqual(l.items[0].n, 'Döner mit Brot');
  const p = E.clean({ items: l.items, way: l.way }); assert.deepStrictEqual(p.items.map(x => [x.k, x.week, x.kcal]), [['doener', 5, 950], ['cola', 7, 140]]);
  for (const x of ['', null, '#kf=', '#kf=%%%', '#kf=aGVsbG8gd29ybGQ', 'https://lowispike.com/#access_token=abcdefghijk']) assert.strictEqual(G.unpack(x), null, String(x));
});
test('the meals replace what is there, the answers of the person stay, and a tile speaks the language of the phone', () => {
  const was = E.clean({ items: [E.fromTiles(['pizza'], 0)[0]], way: 'slow', avoid: ['milk'], care: ['insulin'], budget: 50 }), sent = G.heardOf(E.clean({ items: E.fromTiles(['toast', 'doener'], 0) })), p = G.take(E, was, Object.assign({ way: 'strict' }, sent), 1, 5);
  assert.strictEqual(p.items.length, 2); assert.ok(p.items.every(x => E.tileOf(x)), 'still tiles'); assert.ok(p.items.some(x => x.n === E.PICK.filter(q => q.id === 'toast')[0].n[1])); assert.deepStrictEqual([p.avoid, p.care, p.budget, p.way], [was.avoid, was.care, was.budget, 'slow']);
  assert.strictEqual(G.take(E, null, Object.assign({ way: 'strict' }, sent), 0, 5).way, 'strict');
});
function world(owner) {
  const rows = {}, calls = [], dropped = []; let serve = null, n = 4, files = new Set();
  const db = { kitchen_gift_put: a => { const id = ID(n++), o = rows[a.p_uid] || {}, f = a.p_video ? a.p_uid + '/kitchen/' + id + '.mp4' : null; rows[a.p_uid] = { id, heard: a.p_heard || o.heard || null, video: o.video || null, pending: f, at: 'x', note: a.p_note }; return { id, pending: f, stale: o.pending || null }; },
    kitchen_gift_ready: a => { const r = rows[a.p_uid]; if (!r || r.id !== a.p_id || !r.pending) return null; const old = r.video; r.video = r.pending; r.pending = null; return { old }; },
    kitchen_gift_get: a => { const r = rows[a.p_uid]; return r ? { id: r.id, heard: r.heard, video: r.video, at: r.at, taken: r.taken || null, waits: !!r.pending } : null; },
    kitchen_gift_done: a => { const r = rows[a.p_uid]; if (!r || r.id !== a.p_id) return { files: [] }; if (a.p_what === 'foods') { r.heard = null; r.taken = 'x'; return { files: [] }; } delete rows[a.p_uid]; return { files: [r.video, r.pending].filter(Boolean) }; } };
  const fetchIt = async (u, o = {}) => { calls.push(u); const say = (b, s) => new Response(JSON.stringify(b), { status: s || 200 }); if (/auth\/v1\/user/.test(u)) { const t = (o.headers.Authorization || '').slice(7); return say({ id: t }, /^0000/.test(t) ? 200 : 401); }
    if (/rpc\/is_app_owner/.test(u)) return say(o.headers.Authorization === 'Bearer ' + OWNER); if (o.method === 'DELETE') { dropped.push(...JSON.parse(o.body).prefixes); return say([]); }
    if (/object\/upload\/sign\//.test(u)) return say({ url: '/object/upload/sign/studio-assistant/' + u.split('studio-assistant/')[1] + '?token=t' }); if (/object\/sign\//.test(u)) { const f = u.split('studio-assistant/')[1]; return files.has(f) ? say({ signedURL: '/object/sign/studio-assistant/' + f + '?token=t' }) : say({ error: 'x' }, 400); }
    return say(db[u.split('/rpc/')[1]](JSON.parse(o.body))); };
  vm.runInNewContext(edgeSource('supabase/functions/eat-in/index.ts'), { Deno: { env: { get: k => (k === 'SUPABASE_URL' ? 'https://x.test' : 'key') }, serve: f => { serve = f; } }, fetch: fetchIt, Response, Request, URL, TextEncoder, crypto: globalThis.crypto, console });
  const as = async (who, b) => { const r = await serve(new Request('https://x.test/eat-in', { method: 'POST', headers: { authorization: 'Bearer ' + who, origin: 'https://lowispike.com' }, body: JSON.stringify(b) })); return Object.assign({ status: r.status }, await r.json()); };
  return { rows, calls, dropped, files, as };
}
const HEARD = Object.assign({ care: ['insulin'], blood: 'HbA1c 7' }, { meals: [{ name: 'Döner', k: 'doener', slot: 'l', week: 5, kcal: 780, carbs: 75, eur: 7.5, min: 5 }] });
test('the owner fills it in with a video, the person gets both, the meals are wiped, the video can be deleted', async () => {
  const w = world(), j = await w.as(OWNER, { action: 'gift_put', to: MIA, heard: HEARD, way: 'strict', video: true, note: true }); assert.strictEqual(j.status, 200); assert.match(j.upload, new RegExp('^https://x\\.test/storage/v1/object/upload/sign/studio-assistant/' + MIA + '/kitchen/' + j.id + '\\.mp4'));
  assert.ok(!/insulin|HbA1c/.test(JSON.stringify(w.rows)), 'illness, medicine and blood are dropped even when they are sent');
  assert.strictEqual((await w.as(MIA, { action: 'gift_get' })).gift, null, 'not before the video is there'); assert.strictEqual((await w.as(OWNER, { action: 'gift_ready', to: MIA, id: j.id })).error, 'no_file');
  w.files.add(MIA + '/kitchen/' + j.id + '.mp4'); assert.strictEqual((await w.as(OWNER, { action: 'gift_ready', to: MIA, id: j.id })).status, 200);
  const g = (await w.as(MIA, { action: 'gift_get' })).gift; assert.strictEqual(g.heard.meals[0].name, 'Döner'); assert.strictEqual(g.heard.way, 'strict'); assert.match(g.video, /token=t/);
  await w.as(MIA, { action: 'gift_done', id: g.id, what: 'foods' }); const h = (await w.as(MIA, { action: 'gift_get' })).gift; assert.strictEqual(h.heard, null); assert.ok(h.video); assert.ok((await w.as(OWNER, { action: 'gift_state', to: MIA })).state.taken);
  await w.as(MIA, { action: 'gift_done', id: g.id, what: 'all' }); assert.deepStrictEqual(w.dropped, [MIA + '/kitchen/' + g.id + '.mp4']); assert.strictEqual((await w.as(MIA, { action: 'gift_get' })).gift, null);
});
test('only the owner can, nobody reads the gift of somebody else, and wrong things store nothing', async () => {
  const w = world(); for (const a of ['gift_put', 'gift_ready', 'gift_state']) { const j = await w.as(ID(3), { action: a, to: MIA, id: ID(9), heard: HEARD }); assert.strictEqual(j.status, 403, a); } assert.strictEqual((await w.as('x', { action: 'gift_get' })).status, 401);
  assert.strictEqual((await w.as(OWNER, { action: 'gift_put', to: 'mia', heard: HEARD })).status, 400); assert.strictEqual((await w.as(OWNER, { action: 'gift_put', to: MIA, heard: { meals: [] } })).error, 'no_meals'); assert.deepStrictEqual(w.rows, {});
  await w.as(OWNER, { action: 'gift_put', to: MIA, heard: HEARD }); assert.strictEqual((await w.as(ID(3), { action: 'gift_get' })).gift, null);
});
test('the table is closed, goes with the account, and only the server reads it', () => {
  assert.match(SQL, /references auth\.users\(id\) on delete cascade/); assert.match(SQL, /enable row level security/); assert.match(SQL, /revoke all on table public\.kitchen_gifts from public, anon, authenticated;/); assert.match(SQL, /from public\.app_admins a where a\.user_id = p_by/); assert.ok(!/grant[^;]*to (anon|authenticated)/.test(SQL));
  assert.match(R('supabase/functions/owner-delete-account/index.ts'), /studioFiles\(uid\)/, 'the video goes with the account too');
});
test('the note: once, only with a yes to notifications, never at night, no food and no name in it, and it opens the Kitchen', () => {
  const b = PUSH.split('async function kitchens()')[1].split('\n}\n')[0]; assert.match(b, /note=is\.true&pushed_at=is\.null&taken_at=is\.null/); assert.ok(b.indexOf('pushed_at: new Date') < b.indexOf('await push('), 'claimed before it goes out'); assert.match(b, /enabled=eq\.true/); assert.match(K, /!quiet\(L\.h, qs, qe\)/); assert.match(K, /!on\(r, "c"\)/);
  assert.match(PUSH, /b\.a === "kitchen"\) return J\(await kitchens\(\)\)/); assert.match(R('lis-push.js'), /q === "kitchen"/); for (const l of ['en', 'de', 'es']) assert.match(K, new RegExp('\\n  ' + l + ': \\["[^"]{10,40}", "[^"]{40,150}", "[^"]{40,160}"\\]')); assert.ok(!/!"|kcal|\{n\}/.test(K.split('KW')[1].split('};')[0]));
});
test('the words: three languages, no exclamation mark, no long dash, no tech words; wired up once', () => {
  for (const k of Object.keys(G.S)) { assert.strictEqual(G.S[k].length, 3, k); for (const s of G.S[k]) { assert.ok(s && s.length <= 120, k); assert.ok(!/[!\u2014]|assistant|upload|server|token|prompt/i.test(s), s); } }
  const H = R('index.html'); assert.match(H, /eat-shop\.js\?v=[\d-]+"><\/script><script src="eat-gift\.js\?v=/); assert.match(R('sw.js'), /"eat-shop\.js", "eat-gift\.js"/); assert.match(R('owner-admin.js'), /LowiEatGift\.rowHTML\(uid\)/);
  const J = R('eat-kitchen.js'); assert.match(J, /LowiEatGift\.look\(\)/); assert.match(J, /LowiEatGift\.gone\(\)/, 'deleting the Kitchen deletes the gift'); assert.match(J, /fh = young \? '' : filmHTML\(pl\)/, 'nobody under 18 gets the film');
  assert.match(JS, /replaceState/, 'the list leaves the address at once'); assert.ok(!/autoplay/.test(JS)); assert.match(JS, /rowHTML = uid => \(owner\(\)/);
});
