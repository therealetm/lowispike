// 24 Nov 2026 (Emmanuel: "Nuke [the supermarket] completely ... When people click on supermarket, a game ... pick a budget ... fake
// grocery shop ... but also apply to reality ... a digital grocery basket"). grocery-run.js: the Grocery Run game.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const G = require('../grocery-run.js'), js = R('grocery-run.js');
test('pack sizes and estimated prices: by aisle, pack and chain, always ending .49 or .99', () => {
  assert.strictEqual(G.kgOf('500g'), 0.5); assert.ok(Math.abs(G.kgOf('6 x 50 g') - 0.3) < 1e-9); assert.strictEqual(G.kgOf('1,5 l'), 1.5); assert.strictEqual(G.kgOf('1pcs'), 0);
  const a = G.price({ q: '500 g', g: '1', n: 'x' }, 'veg', 'lidl'), b = G.price({ q: '500 g', g: '1', n: 'x' }, 'veg', 'edeka');
  assert.ok(a >= 0.39 && a < 3 && /\.(49|99)$/.test(a.toFixed(2)), a); assert.ok(b >= a, 'Edeka not cheaper than Lidl');
  assert.match(js, /≈ ' \+ esc\(eur\(p\.price\)\)/, 'every price is shown as an estimate'); assert.match(js, /Prices are estimates \(≈\), not the shop’s real prices\./);
});
test('missions and score: budget, 80% insulin-friendly, veggies + protein', () => {
  const cart = [{ price: 2, qty: 3, ok: true, best: true, aisle: 'veg' }, { price: 5, qty: 1, ok: true, best: false, aisle: 'meat' }, { price: 1, qty: 1, ok: false, best: false, aisle: 'sweets' }];
  assert.deepStrictEqual(G.missions(cart, 20), [true, true, true]);
  assert.deepStrictEqual(G.missions(cart, 5), [false, true, true]);
  assert.strictEqual(G.score(cart, 20), 30 * 3 + 20 - 10 + Math.round((20 - 12) * 5));
  assert.deepStrictEqual(G.missions([], 20), [false, false, false]);
});
test('the cart bubble opens the game; the old shop doors no longer bloom; loaded, cached, three languages', () => {
  const h = R('home-blooms-v2.js');
  /* changed 28 Nov 2026 (Emmanuel: "I actually want a game in there ... in an actual fridge"): the cart bubble opens the kitchen game (fridge-kitchen.js) first */
  /* changed 29 Nov 2026 (Emmanuel: "remove every old design. So nobody can access it from the app."): the kitchen only; Grocery Run and
     the old supermarket panel are no fallback any more */
  assert.match(h, /if \(kind === 'fuel' && fn\(W\.LowiKitchen, 'open'\)\) return shop\(\);/);
  assert.match(h, /if \(fn\(W\.LowiKitchen, 'open'\)\) \{ close\(true\); buzz\(8\); W\.LowiKitchen\.open\(\); return true; \}/);
  assert.doesNotMatch(h, /W\.LowiGroceryRun\.open\(\)|W\.LowiStorePicks\.open\(/);
  /* changed 1 Jan 2027 (the owner: "nuke it ... simplify it"): the kitchen, its games and the old supermarket are not loaded any more; their files stay, parked */
  for (const x of ['grocery-run.js', 'grocery-run.css']) { assert.ok(require('fs').existsSync(require('path').join(__dirname, '..', x)), x + ' stays in the repository'); assert.ok(!R('index.html').includes('"' + x + '?v=') && !R('sw.js').includes('"' + x + '"'), x + ' is neither loaded nor cached'); }
  const S = /const S = (\{[\s\S]*?\n  \});/.exec(js)[1]; for (const [k, v] of Object.entries(require('vm').runInNewContext('(' + S + ')'))) assert.ok(v.length === 3 && v.every(x => x), k);
  assert.match(R('grocery-run.css'), /@media \(prefers-reduced-motion:reduce\)/);
});
test('Grocery Run wears the app\'s look: dark space, glass cards, neon glow (24 Nov 2026)', () => {
  const c = R('grocery-run.css');
  assert.match(c, /\.gr\.gr\{--g-ink:#eef3ff;/); assert.match(c, /#05060c\}/);
  assert.match(c, /backdrop-filter:blur\(18px\) saturate\(160%\)/); assert.match(c, /box-shadow:0 0 22px rgba\(255,216,74,\.55\)/);
});
test('the whole journey: hub, resume where you left, restart, quick find, kitchen, cook, menu, share (24 Nov 2026)', () => {
  for (const v of ["view === 'hub'", "view === 'find'", "view === 'kitchen'", "view === 'cook'", "view === 'menu'"]) assert.ok(js.includes(v), v);
  assert.match(js, /view = st\.view && st\.view !== 'spin' \? st\.view : 'hub';/, 'reopens where you left it');
  assert.match(js, /if \(k === 'restart'\) \{ if \(!confirm\(t\('restart'\)\)\) return;/);
  assert.match(js, /good = all\.filter\(p => p\.ok\)\.sort\(\(a, b\) => \(b\.best - a\.best\)\), bad = all\.filter\(p => !p\.ok\)/, 'Quick find: best first, spikes last');
  assert.match(js, /if \(k === 'donelist'\) \{ intoKitchen\(st\.list\.filter\(c => st\.got\[c\.id\]\)\);/, 'what you bought goes into My kitchen');
  assert.match(js, /const url = base \+ 'list\/#' \+ enc\(/, 'the list rides in the link');
  const page = R('list/index.html'); assert.match(page, /var safe = function \(p\) \{ return \/\^\[0-9\/\]\+/); assert.match(page, /Prices are estimates \(≈\)/); assert.doesNotMatch(page, /<script src=/, 'no scripts to load: opens at once');
});
