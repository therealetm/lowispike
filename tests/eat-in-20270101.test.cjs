'use strict';
/* 1 Jan 2027: the Kitchen is heard by the person's own assistant (supabase/functions/eat-in). The owner: "we have to do it in a way where
   it's always their coins being used to generate stuff". The real function runs here against a small stand-in for the table. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const { edgeSource } = require('./lib-edge-source.cjs'), R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const UID = '00000000-0000-4000-8000-000000000001', TOK = 'a'.repeat(43), HASH = crypto.createHash('sha256').update(TOK).digest('hex');
function world() {
  const rows = {}, calls = []; let serve = null;
  const db = { kitchen_key: () => null,   /* 1 Jan 2027, evening: an unknown address is also looked up among the helper's keys (tests/eat-gift) */
    eat_in_open: a => { rows[a.p_hash] = { uid: a.p_uid, lang: a.p_lang }; return 'ok'; },
    eat_in_see: a => { const r = rows[a.p_hash]; if (!r) return null; if (a.p_real) r.seen = 'x'; return { lang: r.lang, state: r.done ? 'done' : 'open', over: false }; },
    eat_in_put: a => { rows[a.p_hash].heard = a.p_heard; return 'ok'; }, eat_in_done: a => { const r = rows[a.p_hash]; r.heard = null; r.done = 1; return true; },
    eat_in_get: a => { const r = rows[a.p_hash]; return !r || r.uid !== a.p_uid || r.done ? { state: 'gone' } : { state: r.heard ? 'here' : r.seen ? 'seen' : 'open', heard: r.heard || null }; } };
  const fetchIt = async (u, o) => { calls.push(u); if (/auth\/v1\/user/.test(u)) return new Response(JSON.stringify({ id: UID }), { status: o.headers.Authorization === 'Bearer good' ? 200 : 401 });
    return new Response(JSON.stringify(db[u.split('/rpc/')[1]](JSON.parse(o.body)))); };
  vm.runInNewContext(edgeSource('supabase/functions/eat-in/index.ts'), { Deno: { env: { get: k => (k === 'SUPABASE_URL' ? 'https://x.test' : 'key') }, serve: f => { serve = f; } }, fetch: fetchIt, Response, Request, URL, TextEncoder, crypto: globalThis.crypto, console });
  const req = (p, o = {}) => serve(new Request('https://x.test/eat-in' + p, o)), phone = (action, auth = 'good') => req('', { method: 'POST', headers: { authorization: 'Bearer ' + auth, origin: 'https://lowispike.com' }, body: JSON.stringify({ action, hash: HASH, lang: 'de' }) });
  return { rows, calls, req, phone };
}
const MEALS = { meals: [{ name: 'Haferbrei', k: 'porridge', slot: 'b', week: 7, kcal: 380, carbs: 62, eur: .8, min: 8 }], avoid: ['milk'], care: ['insulin'], blood: 'HbA1c 7' };

test('the whole way: the phone opens it, the assistant reads what to ask, sends the meals, the phone takes them and they are wiped', async () => {
  const w = world(); assert.strictEqual((await w.phone('open')).status, 200);
  const d = await (await w.req('/' + TOK)).json(); assert.match(d.do_this.join(' '), /Talk German/); assert.match(d.do_this.join(' '), /Only then tell them/); assert.match(d.leave_out, /Never send medicine/);
  assert.strictEqual((await (await w.phone('get')).json()).state, 'seen');
  const r = await w.req('/' + TOK + '/done', { method: 'POST', body: JSON.stringify(MEALS) }); assert.strictEqual(r.status, 200); assert.strictEqual((await r.json()).meals, 1);
  const g = await (await w.phone('get')).json(); assert.strictEqual(g.state, 'here'); assert.strictEqual(g.heard.meals[0].name, 'Haferbrei'); assert.deepStrictEqual([...g.heard.avoid], ['milk']); const E = require('../eat-core.js'), p = E.merge(E.clean(null), g.heard, 1); assert.strictEqual(p.items[0].n, 'Haferbrei'); assert.ok(E.ready(p), 'the Kitchen can start');
  assert.ok(!('care' in g.heard) && !('blood' in g.heard), 'illness, medicine and blood are dropped even when they are sent');
  await w.phone('done'); assert.strictEqual(w.rows[HASH].heard, null); assert.strictEqual((await w.req('/' + TOK)).status, 409);
});
test('an assistant that cannot send a POST opens an address instead', async () => {
  const w = world(); await w.phone('open'); const r = await w.req('/' + TOK + '/done?data=' + encodeURIComponent(JSON.stringify(MEALS))); assert.strictEqual(r.status, 200); assert.strictEqual(w.rows[HASH].heard.meals.length, 1);
});
test('wrong things get a plain answer that says what to do, and nothing is stored', async () => {
  const w = world(); assert.strictEqual((await w.req('/' + TOK)).status, 404); assert.strictEqual((await w.req('/short')).status, 404); await w.phone('open');
  for (const [b, e] of [['no', 'not_json'], ['{"meals":[]}', 'no_meals'], ['"' + 'x'.repeat(25000) + '"', 'too_long']]) { const j = await (await w.req('/' + TOK + '/done', { method: 'POST', body: b })).json(); assert.strictEqual(j.error, e); assert.ok(j.try, e); }
  assert.ok(!w.rows[HASH].heard); assert.strictEqual((await w.phone('get', 'bad')).status, 401); assert.strictEqual((await w.req('', { method: 'POST', body: '{"action":"get","hash":"x"}' })).status, 400);
});
test('a link preview is not the assistant: it never counts as read', async () => {
  const w = world(); await w.phone('open'); await w.req('/' + TOK, { headers: { 'user-agent': 'WhatsApp/2' } }); assert.strictEqual((await (await w.phone('get')).json()).state, 'open');
});
test('no model is asked, nothing said is logged, the token itself never reaches the table', async () => {
  const s = R('supabase/functions/eat-in/index.ts'); assert.doesNotMatch(s, /console\.|generativelanguage|GEMINI|ai_take/); const w = world(); await w.phone('open'); await w.req('/' + TOK); assert.ok(!JSON.stringify(w.rows).includes(TOK)); assert.ok(w.calls.every(u => /^https:\/\/x\.test\//.test(u) && !u.includes(TOK)));
  assert.strictEqual(R('supabase/functions/eat-in/eat.ts'), R('supabase/functions/lowi-ai/eat.ts'), 'both read meals the same way');
});
test('the app\'s own AI no longer answers the Kitchen, and the privacy page says who does', () => {
  assert.match(R('supabase/functions/lowi-ai/index.ts'), /const EAT_ON = false;/); assert.match(R('supabase/functions/lowi-ai/index.ts'), /if \(!EAT_ON\) return out\(req, 410/);
  const p = R('privacy.html'); assert.doesNotMatch(p, /In the Kitchen it reads|In der Küche liest sie|En la Cocina lee lo/); assert.match(p, /deleted after about a day/); assert.match(p, /nach etwa einem Tag gelöscht/); assert.match(p, /al cabo de un día/);
  const q = R('supabase/tx/eat_in_20270101.sql'); assert.match(q, /cron\.schedule\('eat-in-old'/); assert.match(q, /enable row level security/); assert.doesNotMatch(q, /grant[^;]*(anon|authenticated);/);
});
