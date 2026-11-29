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
  // changed 29 Nov 2026 (second pass: "logical, realistic, gamified cooking"): cooking now follows a real recipe step by step, so the
  // free board/pan moves are gone; the recipe's ingredients are matched to the kitchen's foods instead
  assert.strictEqual(K.ingKey({ n: 'Bell pepper', g: 'paprika' }), 'pepper'); assert.strictEqual(K.ingKey({ n: 'Lean beef mince', g: 'hack' }), 'mince');
  assert.strictEqual(K.ingKey({ n: 'Blueberries', g: 'obst' }), 'berries'); assert.strictEqual(K.ingKey({ n: 'Hüttenkäse', g: 'kaese' }), 'quark');
  const h = R('fridge-kitchen.js');
  assert.match(h, /ov\.setAttribute\('data-emoji', ''\)/, 'real colour food pictures, not outline icons');
  assert.match(R('spirit.js'), /\[data-emoji\]/, 'the emoji-to-icon sweep leaves the kitchen alone');
  for (const a of ['market', 'cook', 'receipt']) assert.match(h, new RegExp('data-kg="' + a + '"'));
  const X = /Object\.assign\(S, (\{[\s\S]*?\n    \})\);/.exec(h)[1]; for (const [k, v] of Object.entries(vm.runInNewContext('(' + X + ')'))) assert.ok(v.length === 3 && v.every(x => x), k);
  assert.match(R('fridge-kitchen.css'), /\.kg-pop \{ position: fixed;/);
  // changed 29 Nov 2026 (second pass): the little Use one / Used up menu became the product sheet, which opens from the bottom and never covers the top bar
  assert.match(h, /if \(zone === 'fridge' \|\| zone === 'cab'\) openItem\(zone, id\);/, 'a food opens its product sheet');
});
// 29 Nov 2026, second pass (Emmanuel: "you want to be able to edit the spending ... What if I bought 2 a day, 2 a week? ... We need a
// bigger fridge ... move the food around the fridge to organize it ... If I bought 2 avocados, I move 1 into the bin, there should be 1
// behind it ... if I click on avocado, I should be able to see the product ... select Lidl or Rewe ... I can see all the broccolis ... you
// could have made a cottage cheese emoji").
test('the fridge has spots: drag a food to any spot (it swaps), two stay one behind the other, one into the bin leaves one', () => {
  const { K } = boot({ v: 2, fridge: [{ k: 'avocado', name: '', n: 2 }, { k: 'eggs', name: '', n: 1 }], cab: [], bag: [{ k: 'tomato', name: '', n: 1 }], list: [], buys: [] });
  K._reload(); let s = K.state(); const pos = k => s.fridge.find(x => x.k === k).pos;
  assert.deepStrictEqual([pos('avocado'), pos('eggs')], [0, 1]);
  assert.ok(K.move('avocado|', 'fridge', 'fridge', 9)); s = K.state(); assert.strictEqual(pos('avocado'), 9, 'moved to an empty spot');
  assert.ok(K.move('eggs|', 'fridge', 'fridge', 9)); s = K.state(); assert.deepStrictEqual([pos('eggs'), pos('avocado')], [9, 1], 'swapped');
  assert.ok(K.move('tomato|', 'bag', 'fridge', 5)); s = K.state(); assert.strictEqual(pos('tomato'), 5, 'put where it was dropped');
  assert.ok(K.move('avocado|', 'fridge', 'bin')); s = K.state(); assert.strictEqual(s.fridge.find(x => x.k === 'avocado').n, 1, 'one is left behind'); assert.strictEqual(s.list[0].k, 'avocado');
  const h = R('fridge-kitchen.js'), c = R('fridge-kitchen.css');
  assert.match(h, /kg-bk/); assert.match(c, /\.kg-f \.kg-bk \{/, 'the second one stands behind');
  assert.match(h, /<div class="kg-spot" data-drop="' \+ z \+ '" data-slot="' \+ p \+ '">/);
});
test('spending can be changed: how often you buy it, the price, single purchases, or remove it', () => {
  const now = Date.now(); const { K, store } = boot({ v: 2, fridge: [], cab: [], bag: [], list: [], buys: [{ id: 'a', ts: now - 300 * 864e5, shop: 'Lidl', items: [{ k: 'mince', name: 'Putenhack', n: 1, price: 2.49 }] }, { id: 'b', ts: now, shop: 'Lidl', items: [{ k: 'mince', name: 'Putenhack', n: 1, price: 2.49 }] }], freq: { 'mince|putenhack': { n: 2, per: 'w' } } });
  const r = K.spending(now).rows[0];
  assert.strictEqual(r.week.toFixed(2), '4.98', 'two a week'); assert.strictEqual(r.year.toFixed(2), '258.96'); assert.match(r.freq, /^2× /);
  const h = R('fridge-kitchen.js');
  for (const a of ['sprow', 'fp', 'fm', 'fper', 'ldel', 'lm', 'lp', 'spsave', 'spdel']) assert.match(h, new RegExp("a === '" + a + "'"), a);
});
test('a food opens its real product; the market goes by shop; our own drawing for cottage cheese and friends', () => {
  const { K } = boot();
  for (const k of ['quark', 'yogurt', 'tofu', 'lentils', 'salmon', 'mince', 'mushroom', 'oil', 'salt', 'almonds', 'oats', 'cream', 'water', 'tuna']) assert.match(K.ART[k](), /^<svg class="kg-svg" viewBox="0 0 64 64"/, k);
  assert.match(K._art({ k: '', name: 'Bunte Eier' }), /<svg[\s\S]*>B<\/text>/, 'an unknown product is a package with its letter, never empty');
  const d = require('../data/shop/lidl.json'); const p = K.productsFor(d, 'almonds');
  assert.ok(p[0].c != null || p.some(x => x.c != null), 'nutrition comes with the products');
  const g = K.guess(p.filter(x => x.img), 'Mandeln geröstet'); assert.ok(!g || /mandel/i.test(g.name));
  const h = R('fridge-kitchen.js');
  assert.match(h, /if \(st\.shop\) \{ flow = \{ mode: 'buy', k, shop: st\.shop/, 'with a shop picked, a food opens that shop\'s products');
  for (const a of ['mshop', 'prod', 'pbuy', 'psh', 'pickp', 'sugok', 'plink', 'ish', 'ibin']) assert.match(h, new RegExp("a === '" + a + "'"), a);
  assert.match(h, /navigator\.share\(Object\.assign\(\{ title: name, text: txt \}/, 'share the product with a friend');
});
test('cooking: a real recipe step by step, the doneness bar, the recipe photo on the plate', () => {
  const h = R('fridge-kitchen.js'), c = R('fridge-kitchen.css');
  assert.match(h, /LowiAllRecipes/); assert.match(h, /FOOD_IMG\[id\]/);
  assert.match(h, /ck\.stars = ck\.method === 'bowl' \? 3 : p <= \.82 \? \(ck\.stirs >= 2 \? 3 : 2\) : 1;/, 'golden zone and stirring give stars');
  assert.match(h, /verdictOf\(r\.r\) !== 'high'/, 'no red recipes in the kitchen');
  assert.match(c, /\.kg-mz \{/); assert.match(c, /\.kg-dish\.kg-photo img/);
  assert.match(h, /class="kg-drip kg-'/, 'oil and spices are a drizzle or a sprinkle, never a bottle in the pan');
});
