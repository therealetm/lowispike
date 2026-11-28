// 28 Nov 2026 (Emmanuel: a kitchen game with a fridge, a cupboard and a bin; then: "stick to dark mode ... very simple ... upload my
// Quittungen ... batch paste ... being able to put in the price ... pick the store ... all the broccoli styles that they have ... how much I
// spend a day, a week, a month, up to a year"). fridge-kitchen.js.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
function boot(saved) {
  const store = {}; if (saved) store['lowispike.kitchen.v1'] = JSON.stringify(saved);
  const W = { localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = v; } }, navigator: {}, LowiFoodPolicy: require('../food-policy-core.js') };
  W.window = W; const D = { documentElement: { lang: 'de', classList: { add() {}, remove() {} } } };
  vm.runInNewContext(R('fridge-kitchen.js'), { window: W, document: D, localStorage: W.localStorage, navigator: W.navigator, JSON, Math, Date, setTimeout, clearTimeout, isFinite, parseFloat });
  return { K: W.LowiKitchen, store };
}
const RECEIPT = ['Kartoffeln Süß                     0,58 B', '  0,290 kg x 1,99   EUR/kg', 'Körn.Frischkäse 20%   1,89 x  3    5,67 A', 'Mandeln gerö./gesal.  2,19 x  2    4,38 A', '     Preisvorteil                 -0,80',
  'QS Putenhackfl. gew.  2,49 x  4    9,96 A', 'H Boxershort-0494769               9,99 B', '     Preisvorteil                 -2,00', 'Socken Reebo-0494779               5,99 B', 'zu zahlen                         67,11'].join('\n');
test('an empty kitchen starts empty (no sample food), and the old sample bag is cleared', () => {
  assert.deepStrictEqual(boot().K.state().fridge, []);
  const old = { v: 1, fridge: [], cab: [], bag: ['eggs', 'milk', 'cheese', 'chicken', 'broccoli', 'tomato', 'rice', 'almonds'].map(k => ({ k, n: 1 })), list: [] };
  assert.deepStrictEqual(boot(old).K.state().bag, []);
});
test('a pasted receipt is read without the AI: quantities, discounts, non-food and the food kind', () => {
  const { K } = boot(); const r = K.parseLocal(RECEIPT)[0].items;
  const by = n => r.find(i => i.name.indexOf(n) === 0);
  assert.deepStrictEqual([by('Körn').qty, by('Körn').price, by('Körn').total, by('Körn').k], [3, 1.89, 5.67, 'quark']);
  assert.deepStrictEqual([by('Mandeln').total, by('Mandeln').price, by('Mandeln').k], [3.58, 1.79, 'almonds'], 'the discount comes off the line above it');
  assert.strictEqual(by('Kartoffeln').k, 'sweetpotato'); assert.strictEqual(by('QS Puten').k, 'mince');
  assert.strictEqual(by('H Boxer').food, false); assert.strictEqual(by('Socken').food, false);
  assert.strictEqual(r.filter(i => i.food).reduce((a, i) => a + i.total, 0).toFixed(2), '19.79');
});
test('spending: today, week, month, year and a per-product table by yearly cost', () => {
  const now = Date.now(), wk = 7 * 864e5;
  const { K } = boot({ v: 2, fridge: [], cab: [], bag: [], list: [], buys: [{ id: 'a', ts: now - 2 * wk, shop: 'Lidl', items: [{ k: 'mince', name: 'Putenhack', n: 2, price: 2.49 }] }, { id: 'b', ts: now, shop: 'Lidl', items: [{ k: 'mince', name: 'Putenhack', n: 2, price: 2.49 }, { k: 'eggs', name: 'Eier', n: 1, price: 2.99 }] }] });
  const s = K.spending(now);
  assert.strictEqual(s.today.toFixed(2), '7.97');
  assert.strictEqual(s.rows[0].name, 'Putenhack'); assert.strictEqual(s.rows[0].week.toFixed(2), '4.98', 'two packs every two weeks');
  assert.strictEqual(s.rows[0].year.toFixed(2), '258.96', 'the same as his own sheet');
});
test('a shop\'s real products of a food, its own category first, no sweets for a plain food', () => {
  const { K } = boot(); const d = require('../data/shop/lidl.json');
  const a = K.productsFor(d, 'almonds'); assert.ok(a.length > 5); assert.match(a[0].name, /^Mandeln/);
  assert.ok(!a.some(p => /Florentiner|Schokolade|Eier/i.test(p.name)));
});
test('drag rules by item id; the plate gets the strictest verdict; dark; one meal path; three languages', () => {
  const { K } = boot({ v: 2, fridge: [{ k: 'milk', name: '', n: 2 }], cab: [], bag: [{ k: 'eggs', name: 'Eier', n: 6, price: 2.99 }], list: [], buys: [] });
  assert.ok(K.move('eggs|eier', 'bag', 'fridge')); assert.ok(K.move('milk|', 'fridge', 'bin'));
  const s = K.state(); assert.strictEqual(s.fridge.find(x => x.k === 'eggs').price, 2.99); assert.deepStrictEqual(s.list.map(x => x.k), ['milk']);
  assert.strictEqual(K._plateOf([{ k: 'chicken', name: '' }, { k: 'broccoli', name: '' }]).v, 'ok');
  assert.strictEqual(K._plateOf([{ k: 'chicken', name: '' }, { k: 'pasta', name: '' }]).v, 'high');
  const h = R('fridge-kitchen.js'), c = R('fridge-kitchen.css');
  assert.match(h, /VB\.logMeal\(\{ id: 'kitchen-'/); assert.match(h, /A\.call\(\{ action: 'receipt'/);
  // changed 29 Nov 2026 (Emmanuel: "our dark luxury kitchen type of mood"): the navy room became a black and brass kitchen at night
  assert.match(c, /background: radial-gradient\(90% 50% at 50% 0%, #2a2219 0%, #15120e 55%, #0a0908 100%\);/, 'dark like the app');
  assert.match(R('supabase/functions/lowi-ai/index.ts'), /if \(action === "receipt"\) \{/);
  assert.match(R('home-blooms-v2.js'), /if \(fn\(W\.LowiKitchen, 'open'\)\) \{ close\(true\); buzz\(8\); W\.LowiKitchen\.open\(\); return true; \}/);
  const S = /const S = (\{[\s\S]*?\n    \});/.exec(h)[1]; for (const [k, v] of Object.entries(vm.runInNewContext('(' + S + ')'))) assert.ok(v.length === 3 && v.every(x => x), k);
});
// 29 Nov 2026 (Emmanuel: "I want a proper game. Designed like those games ... a whole grocery store based off whole foods and insulin
// friendly meals and insulin friendly ingredients ... in our dark luxury kitchen type of mood"): kitchen, market and cooking bench.
test('the game: a market of whole foods (treats last), food pictures in colour, cooking on a board and in a pan, three languages', () => {
  const { K } = boot({ v: 2, fridge: [{ k: 'salmon', name: '', n: 1 }, { k: 'broccoli', name: '', n: 2 }], cab: [], bag: [], list: [], buys: [] });
  const A = K.AISLES; assert.strictEqual(A[A.length - 1][0], 'aTreats', 'treats are the last aisle');
  for (const [, ks] of A) for (const k of ks) assert.ok(K.CAT[k], k);
  assert.ok(A[A.length - 1][1].every(k => K.rate(k) !== 'ok'), 'only not-so-friendly food is under Sometimes');
  assert.ok(A[0][1].filter(k => K.rate(k) === 'ok').length >= 8, 'the first aisle is insulin-friendly vegetables');
  assert.ok(K.move('salmon|', 'tray', 'board')); assert.strictEqual(K._cook().board, 'salmon|');
  assert.ok(K.move('broccoli|', 'tray', 'pan')); assert.ok(!K.move('broccoli|', 'tray', 'pan'), 'once in the pan');
  assert.ok(!K.move('nope|', 'tray', 'board'), 'only food that is in your kitchen');
  const h = R('fridge-kitchen.js');
  assert.match(h, /ov\.setAttribute\('data-emoji', ''\)/, 'real colour food pictures, not outline icons');
  assert.match(R('spirit.js'), /\[data-emoji\]/, 'the emoji-to-icon sweep leaves the kitchen alone');
  for (const a of ['market', 'cook', 'receipt']) assert.match(h, new RegExp('data-kg="' + a + '"'));
  const X = /Object\.assign\(S, (\{[\s\S]*?\n    \})\);/.exec(h)[1]; for (const [k, v] of Object.entries(vm.runInNewContext('(' + X + ')'))) assert.ok(v.length === 3 && v.every(x => x), k);
  assert.match(R('fridge-kitchen.css'), /\.kg-pop \{ position: fixed;/);
  assert.match(h, /minTop = hud \? hud\.getBoundingClientRect\(\)\.bottom \+ 6/, 'a food menu never covers the top bar');
});
