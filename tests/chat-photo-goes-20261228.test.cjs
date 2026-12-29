'use strict';
/* 28 Dec 2026, the owner: "if it doesn't go through, it's way too small. It should be red. It should be fighting for your attention ... why isn't it
   going through? It should be going through always." DECISIONS.md "a photo in the chat always goes out". */
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const K = require('../community-chat-core.js'); globalThis.LowiChatCore = K;
const { create } = require('../community-chat-cloud.js'), Box = require('../photo-box.js');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), js = R('community-chat.js'), css = R('chat-send.css');
const UID = '00000000-0000-4000-8000-00000000c0c0', P = UID + '/meal-p1234abcd.jpg', BODY = K.mealBody(K.mediaUrl(P), 'Tomato soup', 'low', '');
const store = (seed = {}) => { const d = { ...seed }; return { d, getItem: k => d[k] || null, setItem: (k, v) => { d[k] = String(v); } }; };
const err = (code, m) => Object.assign(new Error(m || code), { code });
const ses = (o = {}) => { const ls = o.ls || store(), log = []; const s = K.session(Object.assign({ scope: UID, storage: ls, id: () => 'm1', room: () => 'all', filesOf: K.files,
  send: async m => { log.push(m.id); if (o.fail && o.fail(log.length)) throw o.fail(log.length); return { id: m.id, uid: UID }; } }, o.more)); return { s, ls, log }; };
const one = s => s.state().outbox[0];

test('a lost photo is tried again by itself: soon, then more slowly, and leaves the outbox once it is out', async () => {
  const outs = [], { s, log } = ses({ fail: n => n < 4 && new Error('timeout'), more: { delivered: m => outs.push(m) } });
  s.tag('p1234abcd', { pay: true }); await assert.rejects(s.submitPhoto('Lena', BODY, 'p1234abcd', null));
  assert.equal(one(s).room, 'all'); assert.deepEqual(one(s).up, [P]); assert.equal(K.delivery(one(s), false), 'waiting');
  const w = s.wait(); assert.ok(w > 0 && w <= 2000, 'after 2 s: ' + w); await s.retry(); assert.equal(log.length, 1, 'not before its time');
  await s.retry(true); assert.equal(K.delivery(one(s), false), 'failed', 'the second miss is shown in red, and it still goes on'); assert.ok(s.wait() > 2000 && s.wait() <= 5000);
  await s.retry(true); await s.retry(true); assert.equal(s.state().outbox.length, 0); assert.deepEqual([...new Set(log)], ['p1234abcd'], 'always the same id: it can never be posted twice');
  assert.equal(outs.length, 1); assert.equal(outs[0].pay, true); assert.equal(s.wait(), -1);
});
test('after a restart it goes on, for a day; an older one waits for a tap', async () => {
  const a = ses({ fail: () => new Error('timeout') }); await assert.rejects(a.s.submitPhoto('Lena', BODY, 'p1234abcd', null));
  const b = ses({ ls: a.ls }); assert.equal(b.s.wait(), 0); assert.equal(K.delivery(one(b.s), false), 'waiting'); await b.s.retry(); assert.equal(b.s.state().outbox.length, 0);
  const o = JSON.parse(store(a.ls.d).getItem('lowi.community.draft.v1:' + UID)); void o;
  const old = { draft: { text: '', reply: null }, outbox: [{ id: 'p9', uid: UID, by: 'Lena', t: BODY, ts: Date.now() - 2 * 864e5, re: null, status: 'unconfirmed', rx: {} }] };
  const c = ses({ ls: store({ ['lowi.community.draft.v1:' + UID]: JSON.stringify(old) }) }); assert.equal(c.s.wait(), -1); await c.s.retry(true); assert.equal(c.log.length, 0, 'nobody is surprised by a photo from the day before yesterday');
  assert.equal(K.delivery(one(c.s), false), 'failed'); await c.s.submit('Lena', 'p9'); assert.equal(c.s.state().outbox.length, 0, 'a tap on Send again sends it');
});
test('a true no from the server stops after three tries; Send again starts afresh; a lost file says so at once', async () => {
  const no = Object.assign(err('42501'), { refused: true }), { s, log } = ses({ fail: n => n < 5 && no }); await assert.rejects(s.submitPhoto('Lena', BODY, 'p1234abcd', null));
  await s.retry(true); await s.retry(true); await s.retry(true); await s.retry(true); assert.equal(log.length, 3); assert.equal(one(s).refused, true); assert.equal(s.wait(), -1);
  await assert.rejects(s.submit('Lena', 'p1234abcd')); assert.equal(one(s).refused, undefined); assert.equal(K.delivery(one(s), false), 'waiting'); await s.retry(true); assert.equal(s.state().outbox.length, 0);
  const g = ses({ fail: () => Object.assign(new Error('file-gone'), { refused: true, gone: true }) }); await assert.rejects(g.s.submitPhoto('Lena', BODY, 'p1234abcd', null)); assert.equal(one(g.s).refused, true); assert.equal(one(g.s).gone, true);
});
test('a text that failed goes out by itself too, unless the person is changing it; the composer is not emptied while it tries', async () => {
  const { s } = ses({ fail: n => n < 3 && new Error('timeout') }); s.setDraft('Hello', null); await assert.rejects(s.submit('Lena')); assert.equal(s.state().draft.text, 'Hello');
  await s.retry(true); assert.equal(s.state().draft.text, 'Hello'); await s.retry(true); assert.equal(s.state().draft.text, ''); assert.equal(s.state().outbox.length, 0);
  const b = ses({ fail: () => new Error('timeout') }); b.s.setDraft('Hello', null); await assert.rejects(b.s.submit('Lena')); b.s.setDraft('Hello you', null); assert.equal(b.s.wait(), -1); await b.s.retry(true); assert.equal(b.log.length, 1);
});
test('a slow photo never blocks the text bar, and what is not sent stays the last thing in the room', async () => {
  let go; const s = K.session({ scope: UID, storage: store(), id: () => 'm1', filesOf: K.files, send: () => new Promise(r => { go = r; }) }); const p = s.submitPhoto('Lena', BODY, 'p1234abcd', null);
  assert.equal(s.state().busy, false); go({ id: 'p1234abcd', uid: UID }); await p;
  const now = Date.now(), v = K.visible([{ id: 'n1', uid: 'b', t: 'later', ts: now }], [{ id: 'x', uid: UID, t: BODY, ts: now - 5e6, status: 'unconfirmed' }], {}, UID); assert.deepEqual(v.map(m => m.id), ['n1', 'x']);
});
function cloud(answers, o = {}) {
  const calls = []; const q = op => { const c = { op }; const b = { select: () => b, eq: () => b, insert: r => { c.op = 'insert'; c.row = r; return b; }, maybeSingle: () => run(), single: () => run() };
    const run = async () => { calls.push(c); const a = c.op === 'insert' ? answers.shift() : (o.find || (() => null))(calls); if (a instanceof Error) return { data: null, error: a }; return { data: a && a.echo ? { ...c.row, meal: c.row.meal || null, created_at: '2026-12-28T12:00:00Z' } : a, error: null }; }; return b; };
  let fresh = 0; const ups = []; const client = { from: () => q('select'), auth: { refreshSession: async () => { fresh++; return {}; } }, storage: { from: () => ({ upload: async (p, b, x) => { ups.push([p, x.contentType, x.upsert]); const a = (o.ups || []).shift(); return a ? { error: a } : { data: {} }; } }) } };
  const host = { state: () => ({ uid: UID }), room: () => 'all', client: async () => client, messages: () => [], reactions: () => [], replace() { }, upsert() { }, remove() { }, setReactions() { } };
  return { api: create(host, () => { }), calls, ups, fresh: () => fresh };
}
const M = x => Object.assign({ id: 'p1234abcd', uid: UID, by: 'Lena', t: BODY, re: null, md: { v: 1, name: 'Tomato soup', energy: { rule: 'policy.cheese_large' } } }, x);
test('details the server does not know never hold a photo back: it goes without them', async () => {
  const c = cloud([err('23514'), { echo: 1 }]); const m = await c.api.send(M()); assert.equal(m.id, 'p1234abcd'); const ins = c.calls.filter(x => x.op === 'insert'); assert.equal(ins.length, 2); assert.ok(ins[0].row.meal); assert.equal('meal' in ins[1].row, false);
});
test('"already there" counts as sent, an old key is renewed, and only a real no is a no', async () => {
  let n = 0; const row = { id: 'p1234abcd', user_id: UID, who: 'Lena', body: BODY, reply_to: null, room: 'all', created_at: '2026-12-28T12:00:00Z' };
  const c = cloud([err('23505')], { find: () => (n++ ? row : null) }); assert.equal((await c.api.send(M())).id, 'p1234abcd');
  const k = cloud([err('PGRST301', 'JWT expired')]); await assert.rejects(k.api.send(M()), e => !e.refused); assert.equal(k.fresh(), 1);
  const r = cloud([err('42501')]); await assert.rejects(r.api.send(M()), e => e.refused === true); const t = cloud([err('57014')]); await assert.rejects(t.api.send(M()), e => !e.refused);
});
test('the picture goes over the same address on every try, with the next file type when one is not taken', async () => {
  const c = cloud([], { ups: [Object.assign(new Error('mime'), { statusCode: '415' })] }); assert.equal(await c.api.upload(P, {}, ['audio/mp4', 'video/mp4']), true); assert.deepEqual(c.ups.map(u => u[1]), ['audio/mp4', 'video/mp4']); assert.ok(c.ups.every(u => u[0] === P && u[2] === true));
  const d = cloud([], { ups: [Object.assign(new Error('x'), { statusCode: '500' })] }); await assert.rejects(d.api.upload(P, {}, ['image/jpeg', 'image/png'])); assert.equal(d.ups.length, 1);
  const e = cloud([], { ups: [Object.assign(new Error('big'), { statusCode: '413' })] }); await assert.rejects(e.api.upload(P, {}, ['image/jpeg']), x => x.refused === true);
});
test('half an emoji at a cut is taken off: the server refuses such a text every time', () => {
  const cut = '\u{1F600}'.slice(0, 1); assert.equal(K.whole('ok ' + cut), 'ok '); assert.equal(K.whole('ok \u{1F600}'), 'ok \u{1F600}');
  const b = K.mealBody(K.mediaUrl(P), 'a'.repeat(79) + '\u{1F600}', 'low', ''); assert.ok(b); assert.equal(K.whole(b), b); const c = K.photoBody(K.mediaUrl(UID + '/chat-p1234abcd.jpg'), 'b'.repeat(429) + '\u{1F600}'.repeat(80)); assert.equal(K.whole(c), c); assert.ok(c.length <= 600);
});
test('the box keeps the file until it is out, also when the phone gives it no storage', async () => {
  const b = Box.create({}); await b.put(P, { size: 3 }, ['image/jpeg']); assert.equal(b.has(P), true); assert.deepEqual((await b.get(P)).types, ['image/jpeg']); await b.sent(P); assert.equal(b.has(P), true, 'the card on screen keeps its picture'); await b.drop(P); assert.equal(await b.get(P), null);
  assert.deepEqual(K.files(BODY), [P]); assert.deepEqual(K.files('hello'), []); assert.equal(K.files(K.albumBody(K.mediaUrl(UID + '/chat-p1234abcd-1.jpg'), 3, '')).length, 3);
  assert.match(R('home-settings-sleep-v2.js'), /deleteDatabase\('lowi-photo-box'\)/, 'deleting your data deletes it too');
});
test('the chat drives it: box first, upload and send from the outbox, again when back online or back in the app', () => {
  assert.match(js, /async function mediaUpload\(path,blob,types\)\{await Box\.put\(path,blob,types\);return K\.mediaUrl\(path\);\}/); assert.match(js, /send:deliver,/); assert.match(js, /await transport\.upload\(p,f\.blob,f\.types\);upped\.add\(p\);\}return transport\.send\(m\);\}/);
  assert.match(js, /addEventListener\('online',\(\)=>\{[^\n]*pump\(true\)/); assert.match(js, /if\(!D\.hidden\)\{pump\(true\);/);
  assert.match(js, /delivered:m=>\{\(m\.up\|\|\[\]\)\.forEach\(p=>Box\.sent\(p\)\);if\(m\.pay\)payPhoto\(m\.pay\);\}/ /* 29 Dec 2026: with the photo's percent */, 'the XP comes when the photo is really out, also when that takes a while');
});
test('not sent is big, red and in words, in three languages, with one big button; nothing of the pale line is left', () => {
  for (const w of ['Photo not sent', 'Foto nicht gesendet', 'Foto no enviada', 'Send again', 'Nochmal senden', 'Enviar otra vez']) assert.ok(js.includes(w), w);
  assert.doesNotMatch(js, /Delivery not confirmed|Dismiss draft|Check & retry/); assert.match(js, /role="alert"><b>/);
  assert.match(css, /\.cs-delivery\.cs-failed\{[^}]*background:#B3141F!important/); assert.match(css, /\.cs-failed>b\{[^}]*font-size:20px;font-weight:800/); assert.match(css, /\.cs-fail-b button\{[^}]*min-height:50px!important/); assert.match(css, /\.cm-msg\.is-failed \.cm-bub\{[^}]*border:3px solid #FF4D57!important/);
  assert.match(js, /armed!=='drop:'\+id/, 'Delete asks once more');
});
test('the server and the phone agree on the words in a meal\'s details', () => {
  const sql = R('supabase/tx/meal_detail_energy_20261228.sql'), keys = /k not in \(([^)]*)\)\)\s+and \(not \(j \? 'energy'/.exec(sql)[1].replace(/'/g, '').split(',').map(x => x.trim());
  const MD = require('../meal-detail-core.js'), d = MD.clean({ name: 'Cheese plate', lvl: 'low', bs: 5, net: 4, verdict: 'NOTE', note: 'x', low: true, rule: 'policy.x', drink: true, energy: { rule: 'policy.cheese_large', name: 'Feta', portion: '120 g' }, items: [{ name: 'Feta', portion: '120 g' }], total: { kcal: 300 } });
  assert.ok(d.energy); for (const k of Object.keys(d)) assert.ok(keys.includes(k), 'the server refuses "' + k + '"');
});
