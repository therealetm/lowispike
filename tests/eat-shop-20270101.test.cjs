/* tests/eat-shop-20270101.test.cjs. The owner, 1 Jan 2027: "the best visual grocery shopping list checklist, with the prices, maybe linked
   to seeing exactly the alternative that she's buying that makes it actually healthier and cost less ... so that she has that on her phone." */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const at = f => path.join(__dirname, '..', f), R = f => fs.readFileSync(at(f), 'utf8'), X = require('../eat-shop.js'), E = require('../eat-core.js'), RX = require('../eat-recipes.js');
const code = R('eat-shop.js').replace(/\/\*[\s\S]*?\*\//g, ''), prof = (ids, way) => E.clean({ items: E.fromTiles(ids, 0), way }), DAY = ['toast', 'cereal', 'pizza', 'burger', 'pasta', 'salad', 'chocolate', 'cola'];
const list = (ids, s, o) => { const p = prof(ids, (o && o.way) || 'strict'), who = { age: (o && o.age) || 30 }; return X.build(X.clean(s), Object.assign({ E, RX, plan: E.plan(p, { who, span: 'w' }), young: E.wayOf(p, who) === 'young' }, o)); };

test('every dish of the Kitchen can be bought: known things, real amounts; only what a stand sells ready is not taken apart', () => {
  for (const id of Object.keys(E.A)) { const l = X.needs(id, RX); if (X.READY.includes(id)) { assert.strictEqual(l, null); continue; } assert.ok(l.length, id); for (const [k, q] of l) { assert.ok(X.P[k], id + ': ' + k); assert.ok(q > 0 && q < 1001, id + ': ' + k + ' ' + q); } }
  assert.ok(X.TWO.concat(Object.keys(X.N)).every(id => E.A[id]));
});
test('every thing has a pack, a price, a part of the shop and a name in three languages', () => {
  for (const [k, p] of Object.entries(X.P)) { assert.ok(p[0] > 0 && p[2] > 0 && p[2] < 10, k); assert.ok('vmfdxzh'.includes(p[3]), k); const n = p[4] || RX.I[k]; /* 1 Jan 2027, night: no stand-in symbols any more */ assert.ok(n && n.slice(0, 3).every(x => x && x.length <= 34), k); for (const l of [0, 1, 2]) if (p[3] !== 'h') assert.ok(X.amount({ size: p[1], packs: 2 }, l), k); }
  assert.strictEqual(X.amount({ size: 'g500', packs: 2 }, 0), '2 \u00d7 500\u00a0g'); assert.strictEqual(X.amount({ size: 'pc', packs: 1 }, 1), '1 Stück'); assert.strictEqual(X.amount({ size: 'l15', packs: 1 }, 1), '1,5\u00a0l');
});
test('a week is a week: as many portions as meals, whole packs, more people need more', () => {
  const p = prof(DAY, 'strict'), rows = E.plan(p, { who: { age: 30 }, span: 'w' }).rows, c = X.portions(rows, 7), sum = s => rows.reduce((a, r, i) => a + (r.x.slot === s ? c[i] : 0), 0); for (const s of ['b', 'l', 's', 'd']) assert.strictEqual(sum(s), Math.round(rows.filter(r => r.x.slot === s).reduce((a, r) => a + r.x.week, 0)), s);
  const one = list(DAY), two = list(DAY, { n: 2 }), short = list(DAY, { days: 3 }); assert.ok(one.rows.every(r => Number.isInteger(r.packs) && r.packs > 0)); assert.ok(two.till > one.till && two.till <= one.till * 2 + 1); assert.ok(short.till < one.till);
  for (const d of one.dishes) { const l = X.needs(d.id, RX); if (!l) continue; for (const [k, q] of l) { const r = one.rows.concat(one.home).find(y => y.k === k); assert.ok(r && r.packs * X.P[k][0] * 1.11 >= q * d.n, d.id + ' ' + k); } }
});
test('the sum is the sum of the rows; at home and left out are not in it; the same week is the one it is compared with', () => {
  const a = list(DAY), s = l => Math.round(l.reduce((x, r) => x + r.eur, 0) * 100) / 100; assert.strictEqual(a.till + a.ready, s(a.rows)); assert.ok(a.usual > a.till); assert.ok(a.home.every(r => r.a === 'h'), 'spices are asked, not counted');
  const b = list(DAY, { have: { almond: 1 }, need: { oil: 1 } }); assert.ok(b.home.some(r => r.k === 'almond') && !b.rows.some(r => r.k === 'almond')); assert.ok(b.rows.find(r => r.k === 'oil').spice);
  const d = a.dishes.find(x => x.alt).id, c = list(DAY, { off: { [d]: 1 } }); assert.ok(c.usual < a.usual && c.till < a.till); assert.ok(c.dishes.some(x => x.off));
});
test('a row knows its dish and what it replaces; one dish alone is the same list with the same prices', () => {
  const a = list(DAY), r = a.rows.find(x => x.k === 'beef'); assert.ok(r.dish.length && a.dishes[r.dish[0]].alt && a.dishes[r.dish[0]].was[0].kcal); const one = list(DAY, null, { only: 'bolo' }); assert.deepStrictEqual(one.dishes.map(x => x.id), ['bolo']); for (const y of one.rows) assert.strictEqual(y.eur, Math.round(y.packs * X.P[y.k][2] * 100) / 100);
  assert.match(R('index.html'), /LowiShop\.openRec\(b\.dataset\.id\)\) break;/); assert.match(code, /\^eat_\(\.\+\)_\(en\|de\|es\)\$/);
});
test('under 18: nothing is swapped, no number about the body, vegetables and fruit beside it, no saving', () => {
  const y = list(DAY, null, { age: 15 }); assert.ok(y.dishes.every(d => !d.alt)); assert.ok(['carrot', 'apple', 'peas'].every(k => y.rows.some(r => r.k === k))); assert.ok(y.rows.some(r => r.own === 'Pizza')); assert.match(code, /only \|\| k\.week\(\)\.young \? 0 :/);
});
test('ticks last as long as the list, then it starts fresh; rubbish in the memory does no harm', () => {
  const now = 1e12, s = X.clean({ days: 3, n: 2, got: { egg: 1 }, have: { oil: 1 }, asked: 1, at: now }, now + 2 * 864e5); assert.ok(s.got.egg); const o = X.clean(s, now + 4 * 864e5); assert.deepStrictEqual([o.got, o.have, o.at, o.n, o.days, o.asked], [{}, {}, 0, 2, 3, 1]);
  for (const j of [null, 1, 'x', [], { days: 99, n: -4, got: 'x', off: [1] }]) { const c = X.clean(j, now); assert.strictEqual(c.days, 7); assert.ok(c.n >= 1); }
});
test('words in three languages, short and plain; prices are called estimates; no server, no points, nothing by itself', () => {
  for (const [k, v] of Object.entries(X.S)) { assert.ok(v.length === 3 && v.every(Boolean), k); for (const x of v) assert.ok(x.length <= 180 && !/!|\u2014/.test(x), k + ': ' + x); } assert.match(X.S.est[0], /estimates/);
  assert.doesNotMatch(code, /fetch\(|setInterval|functions\/|\bxp\b|localStorage/i); assert.match(code, /s\.health\.eatShop = x/); /* 1 Jan 2027, night: every photo counts as soon as it is in */ assert.match(R('docs/SHOP-PICTURES.md'), /shows in the app as soon as it is in/); for (const k of X.HAVE) assert.ok(fs.existsSync(path.join(__dirname, '../fy-img/shop', k + '.webp')), k); for (const k of Object.keys(X.P)) assert.ok(R('docs/SHOP-PICTURES.md').includes('`' + k + '`'), k);
});
test('the first next meal is a dish of the list', () => {
  const p = prof(DAY, 'strict'), ids = list(DAY).dishes.map(d => d.id); for (let d = 1; d < 29; d++) for (const h of [8, 12, 16, 19]) { const n = E.next(p, Date.UTC(2027, 0, d, h), { who: { age: 30 } }); assert.ok(ids.includes(n.alt.id), n.alt.id); }
});
test('loaded with the app and there without a connection', () => { assert.match(R('index.html'), /<script src="eat-kitchen\.js\?v=([\w-]+)"><\/script><script src="eat-shop\.js\?v=\1"><\/script>/); assert.match(R('sw.js'), /"eat-pics\.js", "eat-shop\.js"/); });
