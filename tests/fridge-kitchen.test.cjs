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
  // changed 29 Nov 2026 (fourth pass: quark, yogurt, cottage cheese and cream cheese are four foods now): körniger Frischkäse is 'cottage'
  assert.deepStrictEqual([by('Körn').qty, by('Körn').price, by('Körn').total, by('Körn').k], [3, 1.89, 5.67, 'cottage']);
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
// 1 Dec 2026 (Emmanuel: "I should be seeing how much a day worth of meal cost me, how much a week, how much a month, how much a year,
// based on everything I bought ... I don't know why it has different numbers above there ... Up in My kitchen it says €0.00"): the four
// cards, the € pill and the "All of it" row are one set of numbers; a product bought on one day without "how often" counts nowhere.
test('spending: per day, week, month, year at the top match the All of it row; the € pill shows a month unless he picks another', () => {
  const now = Date.now(), d = 864e5;
  const { K, store } = boot({ v: 2, fridge: [], cab: [], bag: [], list: [], buys: [
    { id: 'a', ts: now - 200 * d, shop: 'Lidl', items: [{ k: 'quark', name: 'Kräuterquark 40%', n: 1, price: 1.09 }] },
    { id: 'b', ts: now - 14 * d, shop: 'Lidl', items: [{ k: 'eggs', name: 'Eier', n: 1, price: 2.99 }] },
    { id: 'c', ts: now, shop: 'Lidl', items: [{ k: 'mince', name: 'QS Putenhackfleisch', n: 1, price: 1.99 }, { k: 'eggs', name: 'Eier', n: 1, price: 2.99 }] }],
    freq: { 'mince|qs putenhackfleisch': { n: 7, per: 'w' } } });
  const s = K.spending(now), sum = f => s.rows.reduce((a, r) => a + r[f], 0);
  for (const f of ['week', 'month', 'year']) assert.strictEqual(s.tot[f].toFixed(2), sum(f).toFixed(2), f + ' = the rows added up');
  assert.strictEqual(s.tot.day.toFixed(4), (s.tot.week / 7).toFixed(4)); assert.strictEqual(s.tot.month.toFixed(4), (s.tot.week * 52 / 12).toFixed(4)); assert.strictEqual(s.tot.year.toFixed(4), (s.tot.week * 52).toFixed(4));
  const turkey = s.rows.find(r => /Puten/.test(r.name)); assert.deepStrictEqual([turkey.week.toFixed(2), turkey.month.toFixed(2), turkey.year.toFixed(2)], ['13.93', '60.36', '724.36'], 'his own row');
  const quark = s.rows.find(r => /Kräuterquark/.test(r.name)); assert.strictEqual(quark.known, false); assert.strictEqual(quark.year, 0, 'one purchase, no "how often": not counted');
  assert.strictEqual(s.unknown, 1); assert.strictEqual(s.rows[s.rows.length - 1], quark, 'unknown pace sorts last');
  const eggs = s.rows.find(r => r.name === 'Eier'); assert.strictEqual(eggs.week.toFixed(2), '2.99', 'eggs from their own receipts: 5.98 over two weeks');
  assert.strictEqual(K.perPick(), 'month'); K.setPer('year'); assert.strictEqual(K.perPick(), 'year'); assert.strictEqual(store['lowispike.kitchen.per'], 'year'); K.setPer('nonsense'); assert.strictEqual(K.perPick(), 'year');
  const h = R('fridge-kitchen.js');
  assert.match(h, /esc\(eur\(sp\.tot\[perPick\(\)\]\)\)/, 'the pill reads the same totals'); assert.match(h, /PERS\.map\(x => [^\n]*esc\(eur\(sp\.tot\[x\[0\]\]\)\)/, 'the four cards read the same totals');
  assert.doesNotMatch(h, /\['today', sp\.today\]/, 'no calendar cards'); assert.doesNotMatch(h, /eur\(sp\.month\)|eur\(spending\(\)\.month\)/, 'nothing shows calendar-month purchases');
});
test('a shop\'s real products of a food, its own category first, no sweets for a plain food', () => {
  const { K } = boot(); const d = require('../data/shop/lidl.json');
  // changed 29 Nov 2026 (fourth pass): the list is now sorted by how insulin-friendly a product is first, so plain almonds in any language may lead
  const a = K.productsFor(d, 'almonds'); assert.ok(a.length > 5); assert.ok(a.slice(0, 8).some(p => /^Mandeln/.test(p.name)));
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
  assert.strictEqual(K.ingKey({ n: 'Blueberries', g: 'obst' }), 'berries'); assert.strictEqual(K.ingKey({ n: 'Hüttenkäse', g: 'kaese' }), 'cottage'); // changed 29 Nov 2026: cottage cheese is its own food now
  const h = R('fridge-kitchen.js');
  assert.match(h, /ov\.setAttribute\('data-emoji', ''\)/, 'real colour food pictures, not outline icons');
  assert.match(R('spirit.js'), /\[data-emoji\]/, 'the emoji-to-icon sweep leaves the kitchen alone');
  // changed 24 Dec 2026 (the rooms redesign, Emmanuel: "redesign it so it works ... An 80-year-old person would know how to use it, and an
  // 8-year-old"): the Market has been a removed feature since redesign-p1 hid its button; food now comes in through the worded "Add food"
  // page (data-kg="add"), which also holds the receipt photo. The market scene's code stays for the cook flow's "missing" path.
  for (const a of ['add', 'cook', 'receipt']) assert.match(h, new RegExp('data-kg="' + a + '"'));
  const X = /Object\.assign\(S, (\{[\s\S]*?\n    \})\);/.exec(h)[1]; for (const [k, v] of Object.entries(vm.runInNewContext('(' + X + ')'))) assert.ok(v.length === 3 && v.every(x => x), k);
  assert.match(R('fridge-kitchen.css'), /\.kg-pop \{ position: fixed;/);
  // changed 29 Nov 2026 (second pass): the little Use one / Used up menu became the product sheet, which opens from the bottom and never covers the top bar
  // changed 29 Nov 2026 (third pass): opening a food now also makes a sound
  assert.match(h, /if \(zone === 'fridge' \|\| zone === 'cab'\) \{ SFX\.play\('pop'\); openItem\(zone, id\); \}/, 'a food opens its product sheet');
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
  // changed 25 Dec 2026 (tester in the rooms redesign: "Used up" with 3 left took one away and left 2 in the fridge): used up means none is
  // left, the food leaves its shelf entirely and is on the list once; taking one away is the − button on the food's page
  assert.ok(K.move('avocado|', 'fridge', 'bin')); s = K.state(); assert.strictEqual(s.fridge.find(x => x.k === 'avocado'), undefined, 'used up: none is left behind'); assert.strictEqual(s.list[0].k, 'avocado'); assert.strictEqual(s.list[0].n, 1);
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
  // changed 29 Nov 2026 (third pass: "For everything, it needs to be customized"): an unknown product is now its own package with its own name on it
  assert.match(K._art({ k: '', name: 'Bunte Eier' }), /<svg[\s\S]*>Bunte Eier<\/text>/, 'an unknown product is a package with its name, never empty');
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
  // changed 29 Nov 2026 (third pass): pan, pot, air fryer, oven and bowl each score their own way
  assert.match(h, /ck\.stars = m === 'bowl' \? 3 : m === 'pan' \? \(p <= \.82 \? \(ck\.stirs >= 2 \? 3 : 2\) : 1\) : m === 'pot' \? 3 : \(ck\.shook \? 3 : 2\);/, 'golden zone and stirring give stars');
  assert.match(h, /verdictOf\(r\.r\) !== 'high'/, 'no red recipes in the kitchen');
  assert.match(c, /\.kg-mz \{/); assert.match(c, /\.kg-dish\.kg-photo img/);
  assert.match(h, /class="kg-drip kg-'/, 'oil and spices are a drizzle or a sprinkle, never a bottle in the pan');
});
// 29 Nov 2026, third pass (Emmanuel: "you are allowed to generate a new image for everything ... Kräuter Quark and Speise Quark ... For
// everything, it needs to be customized ... an actual game interface of proper cooking in the kitchen, with the Pfanne, air fryer, oven,
// proper plates ... how much the food costs in my fridge ... Same with the pantry ... all together ... toggle and then X them out ... select
// all and delete all ... why are there no sound effects? ... moving the things around in the fridge is difficult ... a little scroll ...
// the 80-year-old grandpa method ... Same with an 8-year-old").
test('every product gets its own picture: Kräuterquark and Speisequark differ, the right package for each kind', () => {
  const { K } = boot();
  const a = K._pack({ k: 'quark', name: 'Kräuterquark' }), b = K._pack({ k: 'quark', name: 'Speisequark 20%' });
  const strip = x => x.replace(/id="p\d+|url\(#p\d+/g, '');
  assert.notStrictEqual(strip(a), strip(b), 'two quarks, two pictures'); assert.match(a, /#3f8f4a/, 'Kräuter is green'); assert.match(a, />Kräuterquark</);
  assert.match(K._pack({ k: 'mince', name: 'QS Putenhackfl. gew.' }), /<path d="M4 30h56l-5 24H9z" fill="#1d1d1f"\/>/, 'meat comes on a tray');
  assert.match(K._pack({ k: 'eggs', name: 'Bunte Eier' }), /#e6b48a/, 'coloured eggs in the box');
  // changed 29 Nov 2026 (fifth pass, flat Challenge-style pictures): a red pepper is drawn red, not tinted
  assert.match(K._art({ k: 'pepper', name: 'Paprika rot, spitz' }), /fill="#e5533d"/, 'a red pepper is red');
  const h = R('fridge-kitchen.js');
  assert.match(h, /function photo2\(src, it, cls\)/); assert.match(h, /this\.src=this\.dataset\.fb/, 'a broken shop photo falls back, never a question mark');
});
test('totals for the fridge, the pantry and the whole kitchen; select and delete several spending lines', () => {
  const h = R('fridge-kitchen.js');
  assert.match(h, /esc\(t\('fridge'\)\) \+ ' · ' \+ esc\(eur\(worthOf\('fridge'\)\)\)/); assert.match(h, /esc\(t\('pantry'\)\) \+ ' · ' \+ esc\(eur\(worthOf\('cab'\)\)\)/);
  assert.match(h, /esc\(eur\(worthOf\('fridge'\) \+ worthOf\('cab'\)\)\)/);
  for (const a of ['selon', 'seloff', 'sptick', 'selall', 'seldel']) assert.match(h, new RegExp("a === '" + a + "'"), a);
  const c = R('fridge-kitchen.css');
  assert.match(c, /\.kg-fin, \.kg-pin \{ overflow: hidden !important;/, 'no scrolling inside the fridge, so dragging always works');
});
test('a real cooking counter: slice by swiping, pan, pot, air fryer, oven, bowl, a plate, and sounds', () => {
  const h = R('fridge-kitchen.js'), c = R('fridge-kitchen.css');
  for (const a of ['pan', 'pot', 'fryer', 'oven']) assert.match(h, new RegExp("if \\(m === '" + a + "'\\) return '<div class=\"kg-ap kg-ap-" + a), a);
  assert.match(h, /return '<div class="kg-ap kg-ap-bowl/);
  // changed 29 Nov 2026 (fifth pass): the board knows pour (hold) and cut (swipe through the food)
  assert.match(h, /kind: bd\.classList\.contains\('kg-swipe'\) \? \(act === 'add' \? 'pour' : 'cut'\)/, 'swipe across the food to cut');
  assert.match(h, /if \(m !== 'pot' && !ck\.asked && ck\.prog >= \.32\)/, 'the air fryer and the oven ask you to shake or turn');
  assert.match(h, /SFX\.play\('ding'\)/); assert.match(h, /SFX\.start\(m === 'pan' \? 'sizzle'/);
  assert.match(h, /W\.LowiSFX\.on\(\) && W\.LowiSFX\.vol\(\) > 0/, 'the sounds follow the app sound switch');
  assert.match(h, /f === 'omelette'/); assert.match(c, /\.kg-plate3 \{/); assert.match(c, /\.kg-ticket \{/);
  assert.match(h, /stepText\(\)/, 'one plain instruction at a time');
});
// 29 Nov 2026, fourth pass (Emmanuel: "why are you being lazy again and making yogurt and quark the same ... What is tins? ... I buy Sardinen
// ... Tomaten isn't meat ... Everything should be ranked by how insulin friendly it is ... turkey is the highest ranked ... Swine is the lowest
// ... We need to write an algorithm that makes sure that everything is in its right order ... Create a method or a strategy so that prohibits
// from these mistakes ... In every language"). The method: ONE classifier, keyOf(), decides what a product is everywhere; a shop list only
// shows products keyOf() puts under that food and that are not a ready-made dish; this audit runs every food over every product of every
// shop and fails on anything that must never be there.
const SHOPS = fs.readdirSync(path.join(__dirname, '..', 'data', 'shop')).filter(f => f.endsWith('.json'));
const NEVER = {
  mince: /tomat|sauce|suppe|vegan|tofu|soja|pizza|lasagne|bolognese/i, turkey: /vegan|veggie/i, chicken: /vegan|veggie|like chicken/i, beef: /vegan|typ rind|suppe|bouillon|brühe/i,
  quark: /joghurt|yogurt|skyr|körn|hütten/i, yogurt: /quark|dressing|aliño|salat/i, cottage: /senf|joghurt/i, creamcheese: /körnig|körn\.|hütten/i,
  tuna: /^(?!.*(thun|tuna|atún)).*/i, sardines: /^(?!.*sardin).*/i, mackerel: /^(?!.*(makrele|mackerel|caballa)).*/i,
  cucumber: /salzgurke|senfgurke|honiggurke|dill|cornichon|gewürzgurke|gurkensalat|maki/i, lettuce: /fleischsalat|heringssalat|krautsalat|kartoffelsalat|nudelsalat|eiersalat|mayo|calamares/i,
  tomato: /hackfleisch|thunfisch/i, eggs: /eiersalat|nudel/i, oil: /sardin|thunfisch/i, broccoli: /blumenkohl/i, strawberry: /joghurt|skyr|quark|konfitüre|marmelade/i
};
test('the audit: every product of every shop is listed only under the food it really is, never a dish, never a wrong food', () => {
  const { K } = boot();
  let checked = 0;
  for (const f of SHOPS) {
    const d = require('../data/shop/' + f);
    for (const k of Object.keys(K.CAT)) {
      for (const p of K.productsFor(d, k)) {
        checked++;
        assert.strictEqual(K.keyOf(p.name), k, f + ': "' + p.name + '" is listed under ' + k);
        if (NEVER[k]) assert.ok(!NEVER[k].test(p.name), f + ': "' + p.name + '" must never be under ' + k);
      }
    }
  }
  assert.ok(checked > 3000, 'the audit looked at ' + checked + ' listings');
});
test('one classifier in three languages: receipt words, shop names and recipe ingredients all land on the right food', () => {
  const { K } = boot();
  const CASES = { 'QS Putenhackfl. gew.': 'mince', 'Tomaten gehackt': 'tomato', 'Körn.Frischkäse 20%': 'cottage', 'Körniger Frischkäse': 'cottage', 'Speisequark 20%': 'quark', 'Magerquark': 'quark', 'Kräuterquark': 'quark',
    'Skyr Erdbeere': 'yogurt', 'Joghurt griechischer Art': 'yogurt', 'Frischkäse Kräuter': 'creamcheese', 'Sardinen in Sonnenblumenöl': 'sardines', 'Thunfisch Filets': 'tuna', 'Makrelenfilets': 'mackerel',
    'Gurken Cornichons': 'pickles', 'Salatgurke': 'cucumber', 'Hackfleisch gemischt': 'mince', 'Putenbrust': 'turkey', 'Hähnchenbrust': 'chicken', 'Schweinenacken': 'pork', 'Olivenöl': 'oil', 'Oliven grün': 'olives',
    'Erdbeeren': 'strawberry', 'Erdbeer Konfitüre': 'honey', 'Paprika Chips': 'chips', 'Kartoffeln Süß': 'sweetpotato', 'Preiselbeeren': 'berries', 'Basmati Reis': 'rice', 'Ri. Beinscheiben': 'beef',
    'Ground turkey': 'turkey', 'Greek yogurt': 'yogurt', 'Cottage cheese': 'cottage', 'Sardines in olive oil': 'sardines', 'Carne picada': 'mince', 'Yogur natural': 'yogurt', 'Requesón': 'cottage', 'Sardinas': 'sardines', 'Pavo': 'turkey' };
  for (const [n, k] of Object.entries(CASES)) assert.strictEqual(K.keyOf(n), k, n);
});
test('ranked by how insulin-friendly it is: turkey first among the mince, pork and half-pork mince last and red', () => {
  const { K } = boot();
  for (const f of ['lidl.json', 'aldi.json']) {
    const m = K.productsFor(require('../data/shop/' + f), 'mince');
    assert.match(m[0].name, /pute/i, f + ' turkey mince first');
    const reds = m.map((p, i) => [p, i]).filter(([p]) => p.r === 'high');
    for (const [p, i] of reds) assert.ok(m.slice(i).every(q => q.r === 'high'), f + ': red ones are last');
  }
  assert.strictEqual(K.rate('pork'), 'high'); assert.strictEqual(K.productsFor(require('../data/shop/rewe.json'), 'mince').find(p => /gemischt/i.test(p.name)).r, 'high');
  const h = R('fridge-kitchen.js');
  assert.match(h, /AISLES\.map\(\(\[a, ks\]\) => \{ const list = ks\.filter\(k => CAT\[k\]\)\.map\(\(k, i\) => \[k, RORDER\[rate\(k\)\]/, 'the market shelves are sorted too');
  assert.match(h, /p\.r === 'high' \? ' kg-red'/, 'not insulin-friendly products are marked red');
});
test('one product, one line: shortened receipt names merge, kitchen food is in the spending once, purchases can be added by hand, full names', () => {
  const now = Date.now();
  const { K, store } = boot({ v: 2, fridge: [{ k: 'eggs', name: 'Bunte Eier Bodenhal.', n: 1, price: 2.99 }, { k: 'eggs', name: 'Bunte Eier Bodenhaltung', n: 2, price: 2.99 }, { k: 'avocado', name: 'Avocado', n: 1, price: 1.39 }], cab: [], bag: [], list: [],
    buys: [{ id: 'a', ts: now, shop: 'Lidl', items: [{ k: 'eggs', name: 'Bunte Eier Bodenhal.', n: 1, price: 2.99 }, { k: 'eggs', name: 'Bunte Eier Bodenhaltung', n: 1, price: 2.99 }] }] });
  const s = K.state(); assert.strictEqual(s.fridge.filter(x => x.k === 'eggs').length, 1); assert.strictEqual(s.fridge.find(x => x.k === 'eggs').n, 3);
  assert.strictEqual(K.spending(now).rows.filter(r => /Bunte Eier/.test(r.name)).length, 1, 'one line in the spending');
  K.move('avocado|avocado', 'fridge', 'fridge', 7);
  const saved = JSON.parse(store['lowispike.kitchen.v1']); assert.ok(saved.buys.some(b => b.items.some(i => i.k === 'avocado')), 'the avocado from the fridge is in the spending');
  const h = R('fridge-kitchen.js'), c = R('fridge-kitchen.css');
  assert.match(h, /a === 'ansave'/); assert.match(h, /addBuy: \['Add a purchase', 'Einkauf hinzufügen', 'Añadir una compra'\]/);
  assert.match(c, /\.kg-tr > span:first-child \{ grid-column: 1 \/ -1;/, 'the full name has its own line');
  assert.match(h, /const head = \(title, act\) => '<div class="kg-sh-h"><button type="button" class="kg-close kg-bk2" data-kg="' \+ \(act \|\| 'shut'\) \+ '" aria-label="'/, 'every sheet has its own Back');
});
// 29 Nov 2026, fifth pass (Emmanuel: "you literally already once made emojis. Look at the challenge room ... You could have continued
// on doing it in this style ... the challenge room ... there's no back button ... remove it from there completely and put it into the
// supermarket ... The cutting isn't even really cutting ... Frischkäse-Packung and I'm cutting Frischkäse instead of pouring it").
test('every food is drawn in the Challenge room style (flat, food colours, warm grey plate), the package only for soft food', () => {
  const { K } = boot();
  for (const k of Object.keys(K.CAT)) { const a = K._art({ k, name: '' }); assert.match(a, /^<svg class="kg-svg" viewBox="0 0 64 64"/, k); assert.ok(!/Gradient/.test(a), k + ' is flat'); }
  const h = R('fridge-kitchen.js');
  assert.match(h, /const P_ = '#d9d2c0'/, 'the Challenge plate colour');
  assert.match(h, /const SPOON = k => \/\^\(quark\|cottage\|creamcheese\|yogurt\|butter\|cream\)\$\/\.test\(k\);/, 'soft food is spooned, never cut');
  assert.match(h, /\/\^\(milk\|cream\|oil\|juice\|cola\|water\|salt\|seeds\|honey\|coffee\|tea\|quark\|cottage\|creamcheese\|yogurt\|butter\)\$\/\.test\(k\)\) \? 'add'/);
  assert.match(h, /const foodArt = g => art\(\{ k: g\.k, name: g\.k \? '' : g\.name \}\);/, 'the food on the board is the food, not its package');
});
test('cutting splits the food where the knife goes through; pouring tips the tub; eggs crack open', () => {
  const h = R('fridge-kitchen.js'), c = R('fridge-kitchen.css');
  assert.match(h, /function cutAt\(f\)/); assert.match(h, /const x = last\[0\] \+ \(e\.clientX - last\[0\]\) \* \(cy - last\[1\]\) \/ \(e\.clientY - last\[1\]\);/, 'the cut is where the swipe crossed the food');
  assert.match(h, /function cutPieces\(g\)/); assert.match(c, /\.kg-pouring \.kg-pourable \{ transform: translate\(34%, 46%\) rotate\(-68deg\); \}/);
  assert.match(h, /const EGG2 = st2 =>/); assert.match(c, /\.kg-egg\.s2 \.kg-yolk \{ animation: kgYolk/);
});
test('the weekly challenge lives in the kitchen, with the kitchen Back, and its dishes are cookable', () => {
  const h = R('fridge-kitchen.js'), c = R('fridge-kitchen.css');
  assert.match(h, /function openChallenge\(\) \{ open\(\); go\('challenge'\); return true; \}/);
  assert.match(h, /if \(a === 'chalback'\) \{ const sh2 = ov\.querySelector\('#cwkPane \.cwk-sheet'\);/, 'Back closes the recipe (and its voice) first');
  assert.match(h, /function fawRecipes\(\)/); assert.match(h, /return fawRecipes\(\)\.concat\(a, vids\(\)\);/, '30 Dec 2026: the recipes from cooking videos join the list');
  assert.match(c, /\.kg-chal \.cwk-pane \{ position: absolute !important;/);
  assert.match(R('challenge-week.js'), /if \(W\.LowiKitchen && W\.LowiKitchen\.openChallenge\)/, 'a shared challenge link opens the kitchen');
});
// 29 Nov 2026 (Emmanuel, photos of his dad's Xiaomi: "Again on my dad phone a lot doesn't work & looks off"): the weekly challenge in the
// kitchen was empty (Circle unmounted the pane the kitchen had just mounted), and the phone recoloured the light surfaces (red board, dark
// ticket, washed-out pictures).
test('Android: Circle never takes the challenge pane away from the kitchen; the page asks phones not to recolour it', () => {
  assert.match(R('circle-games.js'), /else if \(cw && cw\.closest\('#cmPaneChat'\)\) C\.unmount\(\);/);
  assert.match(R('index.html'), /<style id="noForcedDark">:root\{color-scheme:dark only\}/);
  assert.match(R('apple-ui.css'), /html\.apple-ui\[data-theme=dark\]\{color-scheme:dark only\}/);
  assert.match(R('fridge-kitchen.css'), /\.kg \{ color-scheme: dark only; \}/);
});
