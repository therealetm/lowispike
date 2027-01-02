/* The app is the shop, the sellers' system and the payout tracker (31 Dec 2026, DECISIONS.md "the app is the shop"). The function runs for
   real (tests/shop-world.cjs); the database rules run on a real Postgres in tools/sqltest/shop.mjs. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), C = require('../store/shop-core.js'), { world, U } = require('./shop-world.cjs');
const SQL = R('supabase/tx/shop_20261231.sql');

test('the shares: 10, 15, 25, 45, each from the sale after the milestone; the page, the pretend world and the database say the same', () => {
  assert.deepEqual([0, 9, 10, 49, 50, 149, 150, 900].map(C.rate), [10, 10, 15, 15, 25, 25, 45, 45]);
  assert.match(SQL, /case when p_sold >= 150 then 45 when p_sold >= 50 then 25 when p_sold >= 10 then 15 else 10 end/);
  assert.ok(SQL.indexOf('r := public.shop_rate(public.shop_sold(s))') < SQL.indexOf('insert into public.shop_sales'), 'the share is read before the sale is counted');
  assert.deepEqual([C.ladder(0).left, C.ladder(9).left, C.ladder(10).next.at, C.ladder(149).left, C.ladder(150).next, C.ladder(150).part], [10, 1, 50, 1, null, 1]);
  assert.match(SQL, /'waived', public\.shop_month_sales\(p_uid\) >= 2/); assert.equal(C.WAIVE, 2);
});
test('a sale through a link counts for the right seller, once, however often it is reported', async () => {
  const w = world(), lena = (await w.call('lena', { action: 'mine', link: true })).body, tom = (await w.call('tom', { action: 'mine', link: true })).body;
  assert.notEqual(lena.code, tom.code); const s = await w.buys('ana', lena.code);
  for (let i = 0; i < 3; i++) assert.equal((await w.call(null, { action: 'paid', session: s })).body.ok, true);
  const a = (await w.call('lena', { action: 'mine' })).body, b = (await w.call('tom', { action: 'mine' })).body;
  assert.deepEqual([a.sold, a.earned, a.rate, b.sold, b.earned], [1, 490, 10, 0, 0]); assert.equal(w.st.sales.length, 1);
});
test('not paid, not a shop checkout, made up, the own link: nothing is counted', async () => {
  const w = world(), code = (await w.call('lena', { action: 'mine', link: true })).body.code;
  const r = await w.call('ana', { action: 'buy', ref: code, agree: true }), s = r.body.url.split('/').pop();
  assert.deepEqual((await w.call(null, { action: 'paid', session: s })).body, { ok: false, state: 'open' }); assert.equal((await w.call('ana', { action: 'mine' })).body.owned, false);
  w.st.sessions.cs_test_other0001 = { id: 'cs_test_other0001', payment_status: 'paid', metadata: { lowi_kind: 'school', uid: U.ana } };
  assert.equal((await w.call(null, { action: 'paid', session: 'cs_test_other0001' })).status, 400); assert.equal((await w.call(null, { action: 'paid', session: 'cs_test_nothing99' })).status, 502); assert.equal((await w.call(null, { action: 'paid', session: '../prices' })).status, 400);
  await w.buys('lena', code); assert.equal((await w.call('lena', { action: 'mine' })).body.sold, 0, 'the own link'); assert.equal(w.st.sales.length, 1);
});
test('the level changes exactly at 10, 50 and 150, and the new share starts with the next sale', async () => {
  for (const [at, before, after] of [[10, 10, 15], [50, 15, 25], [150, 25, 45]]) {
    const w = world(), code = (await w.call('lena', { action: 'mine', link: true })).body.code; await w.call('boss', { action: 'start', uid: U.lena, n: at - 1 });
    assert.equal((await w.call('lena', { action: 'mine' })).body.rate, before); await w.buys('ana', code); assert.equal(w.st.sales[0].rate, before, 'sale ' + at);
    assert.equal((await w.call('lena', { action: 'mine' })).body.rate, after); await w.buys('tom', code); assert.equal(w.st.sales[1].rate, after, 'sale ' + (at + 1)); assert.equal(w.st.sales[1].commission, Math.round(49 * after));
  }
});
test('two sales in a month take the fee away: a credit of exactly one month at Stripe, once; one sale or a starting number do not', async () => {
  const w = world({ subs: [{ id: 'sub_1', status: 'active', customer: 'cus_lena', metadata: { uid: U.lena }, items: { data: [{ price: { unit_amount: 27700, currency: 'eur' } }] } }] }), code = (await w.call('lena', { action: 'mine', link: true })).body.code;
  await w.call('boss', { action: 'start', uid: U.lena, n: 40 }); await w.buys('ana', code); let m = (await w.call('lena', { action: 'mine' })).body; assert.equal(m.waived, false); assert.equal(w.st.credits.length, 0);
  await w.buys('tom', code); m = (await w.call('lena', { action: 'mine' })).body; assert.equal(m.waived, true); assert.deepEqual(m.credit, { cents: 27700, currency: 'eur' });
  await w.buys('sam', code); await w.call('lena', { action: 'mine' }); assert.equal(w.st.credits.length, 1); assert.deepEqual([w.st.credits[0].customer, w.st.credits[0].amount, w.st.credits[0].currency], ['cus_lena', '-27700', 'eur']);
  const n = world(), c2 = (await n.call('lena', { action: 'mine', link: true })).body.code; await n.buys('ana', c2); await n.buys('tom', c2); m = (await n.call('lena', { action: 'mine' })).body; assert.equal(m.waived, true); assert.equal(m.credit, null, 'no membership: nothing to give back'); assert.equal(n.st.credits.length, 0);
});
test('the numbers a seller and the owner see are the sums of the sales table; money back takes a sale out; paid never more than owed', async () => {
  const w = world(), code = (await w.call('lena', { action: 'mine', link: true })).body.code; await w.call('boss', { action: 'start', uid: U.lena, n: 9 });
  const first = await w.buys('ana', code); await w.buys('tom', code); await w.buys('sam', code); const sum = () => w.st.sales.filter(x => !x.refunded).reduce((n, x) => n + x.commission, 0);
  let m = (await w.call('lena', { action: 'mine' })).body, o = (await w.call('boss', { action: 'sellers' })).body.sellers.find(s => s.uid === U.lena); assert.equal(m.earned, sum()); assert.equal(m.earned, 490 + 735 + 735); assert.equal(o.earned, m.earned); assert.equal(m.sales.length, 3);
  assert.equal((await w.call('boss', { action: 'payout', uid: U.lena, cents: m.earned })).body.ok, true); assert.equal((await w.call('boss', { action: 'payout', uid: U.lena, cents: m.earned })).body.ok, false, 'a second tap');
  assert.equal((await w.call('boss', { action: 'undo', id: first })).body.ok, true); m = (await w.call('lena', { action: 'mine' })).body; assert.equal(m.earned, sum()); assert.equal(m.sold, 11); assert.equal((await w.call('ana', { action: 'mine' })).body.owned, false);
});
test('buying: a real account, the box ticked, both files there; the price is the server\'s; nobody pays twice', async () => {
  const w = world(); assert.equal((await w.call(null, { action: 'buy', agree: true })).status, 401); assert.equal((await w.call('guest', { action: 'buy', agree: true })).status, 401); assert.equal((await w.call('ana', { action: 'buy' })).body.error, 'agree');
  await w.call('ana', { action: 'buy', agree: true, cents: 1, currency: 'eur' }); const f = Object.values(w.st.sessions)[0].form; assert.deepEqual([f['line_items[0][price_data][unit_amount]'], f['line_items[0][price_data][currency]'], f.mode], ['4900', 'usd', 'payment']); assert.equal(f.success_url, 'https://lowispike.com/store/?paid={CHECKOUT_SESSION_ID}');
  await w.buys('ana'); assert.deepEqual((await w.call('ana', { action: 'buy', agree: true })).body, { owned: true });
  const e = world({ files: [{ kind: 'pdf', path: 'x', name: 'x.pdf' }] }); assert.equal((await e.call(null, { action: 'page' })).body.ready, false); assert.equal((await e.call('ana', { action: 'buy', agree: true })).body.error, 'not_ready'); assert.equal(Object.keys(e.st.sessions).length, 0);
});
test('the files: for buyers and the owner only, through an address that ends', async () => {
  const w = world(); assert.deepEqual((await w.call('ana', { action: 'mine' })).body.files, []); await w.buys('ana'); const f = (await w.call('ana', { action: 'mine' })).body.files; assert.deepEqual(f.map(x => x.kind), ['pdf', 'prompt']); assert.match(f[0].url, /token=1&download=System\.pdf$/);
  assert.match(SQL, /values \('shop', 'shop', false\)/, 'a closed store'); const p = (await w.call(null, { action: 'page' })).body; assert.deepEqual(Object.keys(p).sort(), ['cents', 'currency', 'ready', 'video'], 'the open answer names no file');
  const names = require('node:child_process').execFileSync('git', ['ls-files', 'store'], { cwd: path.join(__dirname, '..'), encoding: 'utf8' }); assert.doesNotMatch(names, /\.(pdf|txt|md)$/m, 'the product itself is never in the open code');
});
test('the owner\'s side is the owner\'s: sellers, people, start, payout, undo, files', async () => {
  const w = world(); for (const a of ['sellers', 'people', 'start', 'payout', 'undo', 'upload', 'uploaded']) { assert.equal((await w.call('lena', { action: a, uid: U.lena, n: 999, cents: 1, q: 'ann', kind: 'pdf', name: 'a.pdf' })).status, 403, a); assert.equal((await w.call(null, { action: a })).status, 401, a); }
  const up = (await w.call('boss', { action: 'upload', kind: 'video', name: 'film.mp4' })).body; assert.match(up.path, /^muse-diary\/video-[0-9a-f-]{36}\.mp4$/); assert.equal((await w.call('boss', { action: 'uploaded', kind: 'video', path: up.path, name: 'film.mp4' })).body.ok, true); assert.match((await w.call(null, { action: 'page' })).body.video, /video-/);
  assert.equal((await w.call('boss', { action: 'uploaded', kind: 'pdf', path: '../other/secret.pdf', name: 'x.pdf' })).status, 400); assert.deepEqual((await w.call('boss', { action: 'people', q: 'len' })).body.people, [{ uid: U.lena, name: 'Lena', email: 'lena@example.invalid' }]);
});
test('Stripe\'s messenger: a paid shop checkout and money back both arrive', async () => {
  const w = world(), hook = w.load('supabase/functions/stripe-webhook/index.ts'), code = (await w.call('lena', { action: 'mine', link: true })).body.code, r = await w.call('ana', { action: 'buy', ref: code, agree: true }), s = r.body.url.split('/').pop(); w.st.sessions[s].payment_status = 'paid';
  const send = async ev => { const b = JSON.stringify(ev), t = Math.floor(Date.now() / 1000), v = crypto.createHmac('sha256', w.env.STRIPE_WEBHOOK_SECRET).update(t + '.' + b).digest('hex'); return (await hook(new Request('https://x.test', { method: 'POST', headers: { 'stripe-signature': 't=' + t + ',v1=' + v }, body: b }))).status; };
  const paid = { type: 'checkout.session.completed', data: { object: w.st.sessions[s] } }; assert.equal(await send(paid), 200); assert.equal(await send(paid), 200); assert.equal(w.st.sales.length, 1); assert.equal(w.st.sales[0].seller, U.lena);
  assert.equal(await send({ type: 'charge.refunded', data: { object: { refunded: false, payment_intent: 'pi_' + s } } }), 200); assert.ok(!w.st.sales[0].refunded, 'only a part came back: the sale stays'); assert.equal(await send({ type: 'charge.refunded', data: { object: { refunded: true, payment_intent: 'pi_' + s } } }), 200); assert.ok(w.st.sales[0].refunded);
  w.st.stripeDown = true; assert.equal(await send(paid), 500, 'Stripe tries again later');
});
test('a link lasts 30 days on the phone; the newest wins; nonsense is no link', () => {
  assert.equal(C.refOf('?s=AB12cd34'), 'ab12cd34'); assert.equal(C.refOf('?s=short'), ''); assert.equal(C.refOf('?x=1&s=ab12cd34&l=de'), 'ab12cd34'); const now = 1e12;
  assert.equal(C.kept(JSON.stringify({ c: 'ab12cd34', at: now - 29 * 864e5 }), now), 'ab12cd34'); assert.equal(C.kept(JSON.stringify({ c: 'ab12cd34', at: now - 31 * 864e5 }), now), ''); assert.equal(C.kept('{', now), ''); assert.equal(C.link('ab12cd34'), 'https://lowispike.com/store/?s=ab12cd34');
});
test('the page: the AI and its code stand before the purchase; no word alone in a heading; three languages; honest', () => {
  const s = R('store/store.js'), a = s.indexOf('id="muse"'), b = s.indexOf('id="kaufen"'), c = s.indexOf('id="app"'); assert.ok(a > 0 && a < b && b < c, 'referral, purchase, app');
  assert.equal(C.MUSE.code, 'W73XF8'); assert.equal(C.MUSE.url, 'https://muse.ai/join'); assert.match(C.TX.museS[1], /1 Milliarde Tokens gratis/); assert.deepEqual(C.TX.hook[1], ['18 Posts pro Woche.', 'Ohne filmen,', 'ohne schneiden.']);
  for (const k in C.TX) { const v = C.TX[k]; assert.equal(v.length, 3, k); if (Array.isArray(v[0])) assert.ok(v.every(x => x.length === v[0].length), k); for (const w of v.flat()) { assert.ok(w && !/—/.test(w), k); assert.doesNotMatch(w, /guarantee|garantiert|garantizado|getestet|tested|revolution/i, k); } }
  /* 10% of US$49 is US$4.90: ten sales pay the PDF off, two do not (the old page's line belonged to the old share) */
  assert.equal(10 * Math.round(C.PRODUCT.cents * .1), C.PRODUCT.cents); assert.equal(C.TX.facts[1][0], '10 Verkäufe = PDF bezahlt.'); assert.equal(C.PRODUCT.cents, 4900); /* 1 Jan 2027: the Studio's price is only ever the one the owner saved */ assert.deepEqual(C.DOOR, { cents: 0, list: 0, currency: 'eur' });
  assert.match(C.TX.rule[1], /^Neue Provision gilt ab dem nächsten Verkauf nach Erreichen des Milestones\.$/); assert.match(R('store/store.css'), /\.sx-h span\{display:block;white-space:nowrap\}/);
});
test('in the Studio: selling for everyone, the files and sellers for the owner; the sales video\'s script has no price', () => {
  const h = R('studio/home.js'); assert.match(h, /sellRow\(\)/); assert.match(h, /if \(owner\(\)\) h \+= priceRow\(\) \+ inviteRow\(\) \+ shopRow\(\)/); assert.match(h, /k === 'sellers'\) return W\.StudioShop && owner\(\)/);
  const d = R('docs/SALES-VIDEO-DE.md'), say = d.slice(d.indexOf('## Das sagst du'), d.indexOf('## Beim Drehen')); assert.ok(say.length > 600); assert.doesNotMatch(say, /€|US\$|Euro|Dollar|\b49\b|\b277\b/); assert.ok(say.indexOf('W73XF8') > 0 && say.indexOf('W73XF8') < say.lastIndexOf('Tipp'), 'the code before the tap'); assert.match(say, /18 Posts pro Woche/);
});
