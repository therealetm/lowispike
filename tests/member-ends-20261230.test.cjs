/* A monthly membership can be ended by the person who pays it, and it ends with their account (30 Dec 2026, DECISIONS.md "who can start
   paying can stop"). Found while reading our own rules as an angry customer would: the Studio had a button to start paying and none to
   stop, and deleting the account left the payment running with nobody able to sign in and end it. The three server functions run for
   real here against a pretend backend and a pretend Stripe; the page's words are drawn by the real code. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const json = (b, s) => new Response(JSON.stringify(b), { status: s || 200, headers: { 'Content-Type': 'application/json' } });
const LENA = '11111111-1111-4111-8111-111111111111', TOM = '22222222-2222-4222-8222-222222222222', BOSS = '33333333-3333-4333-8333-333333333333';
const END = Math.floor(Date.UTC(2027, 0, 14, 12) / 1000);
const sub = (id, uid, o) => Object.assign({ id, status: 'active', metadata: { uid }, cancel_at_period_end: false, items: { data: [{ current_period_end: END, price: { unit_amount: 9900, currency: 'eur' } }] } }, o);
/* pretend Stripe: search (may be off, may lag behind a payment), the list, and the switch "ends with this month" */
function stripeOf(st, u, init) {
  if (st.down) return st.down === 'throws' ? Promise.reject(new Error('offline')) : json({ error: { message: 'down' } }, 500);
  if (u.includes('/subscriptions/search')) { if (st.noSearch) return json({ error: {} }, 400); const uid = decodeURIComponent(u).match(/metadata\['uid'\]:'([^']+)'/)[1]; return json({ data: st.subs.filter(s => s.metadata.uid === uid && !s.fresh) }); }
  if (u.includes('/subscriptions?')) return json({ data: st.subs.filter(s => s.status !== 'canceled'), has_more: false });
  const m = u.match(/\/subscriptions\/(sub_\w+)$/); if (m) { if (st.refuse) return json({ error: { code: 'no' } }, 400); const s = st.subs.find(x => x.id === m[1]); s.cancel_at_period_end = new URLSearchParams(init.body).get('cancel_at_period_end') === 'true'; st.order.push('stop ' + s.id); return json(s); }
  if (u.includes('/products')) { st.product = true; return json({ data: [{ id: 'prod_1', metadata: { lowi_kind: 'member' }, default_price: { id: 'price_1', unit_amount: 9900 } }] }); }
  return json({}, 404);
}
function load(file, st, extra) {
  st = Object.assign({ subs: [], order: [], meta: {}, open: false }, st); let handler = null;
  const env = { SUPABASE_URL: 'https://sb.test', SUPABASE_ANON_KEY: 'anon', SUPABASE_SERVICE_ROLE_KEY: 'service', STRIPE_SECRET_KEY: 'sk_test' };
  const who = init => String((init.headers || {}).Authorization || '').replace('Bearer ', '');
  const ctx = vm.createContext(Object.assign({ Deno: { env: { get: k => env[k] }, serve: f => { handler = f; } }, Response, Request, Headers, URLSearchParams, URL, console: { error() { }, log() { } },
    fetch: async (u, init) => { u = String(u); init = init || {}; if (u.includes('api.stripe.com')) return stripeOf(st, u, init);
      if (u.endsWith('/auth/v1/user')) { const t = who(init); return t === 'guest' ? json({ id: TOM, is_anonymous: true }) : t ? json({ id: t, app_metadata: st.meta[t] || {} }) : json({}, 401); }
      if (u.endsWith('/rpc/is_app_owner')) return json(who(init) === BOSS); if (u.endsWith('/rpc/studio_open')) return json(st.open); return json({}, 404); } }, extra ? extra(st) : {}));
  vm.runInContext(require('./lib-edge-source.cjs').edgeSource(file).replace(/^import .*createClient.*$/m, ''), ctx);
  return { st, call: async (t, body) => { const r = await handler(new Request('https://fn.test/x', { method: 'POST', headers: Object.assign({ 'content-type': 'application/json' }, t ? { authorization: 'Bearer ' + t } : {}), body: JSON.stringify(body) })); return { status: r.status, body: await r.json() }; } };
}
const MEMBER = 'supabase/functions/member/index.ts';

test('someone who pays reads what runs and until when, ends it, and can keep it after all', async () => {
  const f = load(MEMBER, { subs: [sub('sub_a', LENA), sub('sub_b', TOM)] });
  let r = await f.call(LENA, { action: 'mine' });
  assert.deepEqual(r.body, { running: true, cents: 9900, currency: 'eur', until: '2027-01-14T12:00:00.000Z', ending: false });
  r = await f.call(LENA, { action: 'cancel', on: true }); assert.equal(r.status, 200); assert.equal(r.body.ending, true); assert.equal(r.body.running, true, 'what is paid stays usable');
  assert.equal(f.st.subs[1].cancel_at_period_end, false, 'never anybody else\'s');
  r = await f.call(LENA, { action: 'cancel', on: false }); assert.equal(r.body.ending, false);
  assert.ok(!f.st.product, 'needs neither the product nor a price');
});
test('"ended" is only said when it is: no answer from Stripe is an error, nothing running is said as such', async () => {
  for (const down of [true, 'throws']) { const r = await load(MEMBER, { subs: [sub('sub_a', LENA)], down }).call(LENA, { action: 'cancel', on: true }); assert.equal(r.status, 502); }
  assert.equal((await load(MEMBER, { subs: [sub('sub_a', LENA)], refuse: true }).call(LENA, { action: 'cancel', on: true })).status, 502);
  assert.equal((await load(MEMBER, {}).call(LENA, { action: 'mine' })).body.running, false);
  assert.equal((await load(MEMBER, {}).call('guest', { action: 'mine' })).status, 401);
  assert.equal((await load(MEMBER, {}).call('', { action: 'cancel' })).status, 401);
});
test('found without search, minutes after paying, and when the last payment failed; two at once end together', async () => {
  assert.equal((await load(MEMBER, { subs: [sub('sub_a', LENA)], noSearch: true }).call(LENA, { action: 'mine' })).body.running, true);
  assert.equal((await load(MEMBER, { subs: [sub('sub_a', LENA, { fresh: true })] }).call(LENA, { action: 'mine' })).body.running, true);
  assert.equal((await load(MEMBER, { subs: [sub('sub_a', LENA, { status: 'past_due' })] }).call(LENA, { action: 'mine' })).body.running, true);
  const f = load(MEMBER, { subs: [sub('sub_a', LENA), sub('sub_b', LENA)] }); const r = await f.call(LENA, { action: 'cancel', on: true });
  assert.equal(r.body.cents, 19800); assert.ok(f.st.subs.every(s => s.cancel_at_period_end));
});
test('the row shows for everyone who has ever paid, also while the Studio is free for all; not for a free pass', async () => {
  const soon = new Date(Date.now() + 864e5).toISOString(), past = new Date(Date.now() - 864e5).toISOString();
  assert.equal((await load(MEMBER, { meta: { [LENA]: { lowi_member_until: soon } } }).call(LENA, { action: 'status' })).body.paid, true);
  assert.equal((await load(MEMBER, { open: true, meta: { [LENA]: { lowi_member_until: past } } }).call(LENA, { action: 'status' })).body.paid, true);
  assert.equal((await load(MEMBER, { meta: { [LENA]: { lowi_member_grant: true } } }).call(LENA, { action: 'status' })).body.paid, false);
  const home = R('studio/home.js'), m = R('studio/member.js');
  assert.match(home, /M && M\.paid && M\.paid\(\) \? row\('mine', 'price', M\.text\('mineT'\), M\.text\('mineS'\)\) : ''/);
  assert.match(home, /if \(k === 'mine'\) return W\.StudioMember && W\.StudioMember\.mine && W\.StudioMember\.mine\(\);/);
  assert.match(m, /PAID = !!j\.paid && !j\.owner;/);
});
test('the page: price and date, one question before ending, a red box when it fails, in three languages', () => {
  const src = R('studio/member.js'), LN = require('../notice.js');
  const cut = (a, b) => src.slice(src.indexOf(a), src.indexOf(b, src.indexOf(a)));
  for (const L of ['en', 'de', 'es']) {
    const ctx = vm.createContext({ L, W: { LowiNotice: LN }, CURS: ['eur', 'usd', 'gbp', 'chf'] });
    vm.runInContext(cut('  var TX = {', '  function t(k') + cut('  function t(k', '  var CURS') + cut('  function money(', '  function eur(') + 'var esc = function (s) { return String(s); };' + cut('  function day(iso)', '  function mine()') + ';this.H = mineHTML; this.TX = TX;', ctx);
    for (const k of Object.keys(ctx.TX).filter(k => /^mine|^again$/.test(k))) { assert.equal(ctx.TX[k].length, 3, k); assert.ok([...ctx.TX[k]].every(Boolean), k); }
    const run = { running: true, cents: 9900, currency: 'eur', until: '2027-01-14T12:00:00.000Z', ending: false };
    const a = ctx.H(run, ''); assert.match(a, /99/); assert.match(a, /14/); assert.match(a, /2027/); assert.match(a, /data-mm="ask"/); assert.doesNotMatch(a, /data-mm="end"/, 'not on the first tap');
    const q = ctx.H(run, 'ask'); assert.match(q, /data-mm="end"/); assert.match(q, /data-mm="no"/);
    assert.match(ctx.H(run, 'bad'), /lwn-box[\s\S]*data-mm="end"/); assert.match(ctx.H(false, ''), /lwn-box[\s\S]*data-mm="load"/);
    assert.match(ctx.H(Object.assign({}, run, { ending: true }), ''), /data-mm="keep"/); assert.doesNotMatch(ctx.H({ running: false }, ''), /<button/);
  }
  assert.match(R('studio/paywall.js'), /Kündigen geht jederzeit, direkt hier im Studio\./, 'said before paying, too');
});
const client = st => ({ createClient: () => ({ auth: { getUser: async t => ({ data: { user: { id: t, app_metadata: st.meta[t] || {} } } }), admin: { getUserById: async id => ({ data: { user: { id, app_metadata: st.meta[id] || {} } } }) } },
  rpc: async (fn, a) => { st.order.push('delete ' + (a.uid || a.target)); return { data: { media: [] }, error: null }; },
  from: () => ({ select: async () => ({ data: [{ user_id: BOSS }], error: null }), delete: () => ({ eq: async () => ({}) }) }), storage: { from: () => ({ list: async () => ({ data: [] }), remove: async () => ({}) }) } }) });
test('deleting the account stops the payment first; when that cannot be done nothing is deleted', async () => {
  for (const [file, go, okd] of [['supabase/functions/delete-my-account/index.ts', f => f.call(LENA, { confirm: 'DELETE' }), r => r.body.ok === true], ['supabase/functions/owner-delete-account/index.ts', f => f.call(BOSS, { confirm: 'DELETE', ids: [LENA] }), r => r.body.deleted.length === 1]]) {
    const paid = { [LENA]: { lowi_member_until: '2027-01-15T00:00:00Z' } };
    let f = load(file, { subs: [sub('sub_a', LENA), sub('sub_b', TOM)], meta: paid }, client); assert.ok(okd(await go(f)), file);
    assert.deepEqual(f.st.order, ['stop sub_a', 'delete ' + LENA], file + ': first the payment, then the account'); assert.equal(f.st.subs[1].cancel_at_period_end, false);
    for (const o of [{ down: true }, { down: 'throws' }, { refuse: true }]) { f = load(file, Object.assign({ subs: [sub('sub_a', LENA)], meta: paid }, o), client); assert.ok(!okd(await go(f)), file); assert.deepEqual(f.st.order, [], 'nothing deleted'); }
    f = load(file, { down: 'throws' }, client); assert.ok(okd(await go(f)), 'someone who never paid is never held up by Stripe');
    f = load(file, { subs: [sub('sub_a', LENA, { cancel_at_period_end: true })], meta: paid }, client); await go(f); assert.deepEqual(f.st.order, ['delete ' + LENA], 'ended already');
  }
});
test('the privacy page names the payment service and says how to end it, in three languages', () => {
  const p = R('privacy.html'); assert.equal((p.match(/<li><b>Stripe<\/b>/g) || []).length, 3);
  for (const w of ['Your membership', 'Deine Mitgliedschaft', 'Tu membresía']) { assert.ok(p.includes(w), w); assert.ok(R('studio/member.js').includes("'" + w + "'"), 'the same words as the tile'); }
  const at = ['<li><b>Your account:</b>', '<li><b>Dein Konto:</b>', '<li><b>Tu cuenta:</b>'].map(x => p.indexOf(x)), st = [...p.matchAll(/<li><b>Stripe<\/b>/g)].map(m => m.index);
  st.forEach((x, i) => { assert.ok(x > at[i]); if (at[i + 1]) assert.ok(x < at[i + 1], 'each in its own language'); });
});
