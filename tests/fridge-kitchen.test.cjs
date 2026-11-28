// 28 Nov 2026 (Emmanuel: "I actually want a game in there ... in an actual fridge ... where you can put in the groceries that you just
// bought, digitally ... throw in the garbage next to the fridge, the food that's empty ... that will be put into their grocery list ...
// a game that's a kitchen, so we can even play cooking"). fridge-kitchen.js: unpack, put away, bin -> list, bought -> bag, cook -> meal.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
function boot(saved) {
  const store = {}; if (saved) store['lowispike.kitchen.v1'] = JSON.stringify(saved);
  const W = { localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = v; } }, navigator: {}, LowiFoodPolicy: require('../food-policy-core.js') };
  W.window = W; const D = { documentElement: { lang: 'en', classList: { add() {}, remove() {} } } };
  vm.runInNewContext(R('fridge-kitchen.js'), { window: W, document: D, localStorage: W.localStorage, navigator: W.navigator, JSON, Math, Date, setTimeout, clearTimeout });
  return { K: W.LowiKitchen, store };
}
test('a first visit starts with a bag of shopping to put away; food goes to its usual place', () => {
  const { K } = boot(); const s = K.state();
  assert.ok(s.bag.length >= 6); assert.deepStrictEqual(s.fridge, []); assert.deepStrictEqual(s.cab, []);
  assert.strictEqual(K.CAT.eggs.at, 'f'); assert.strictEqual(K.CAT.rice.at, 'c');
});
test('drag rules: bag -> fridge/cupboard, shelf -> bin puts it on the list, shelf -> pan for cooking', () => {
  const { K } = boot({ v: 1, fridge: [{ k: 'milk', n: 2 }], cab: [], bag: [{ k: 'eggs', n: 6 }], list: [] });
  assert.ok(K.move('eggs', 'bag', 'fridge')); let s = K.state(); assert.deepStrictEqual(s.fridge.find(x => x.k === 'eggs'), { k: 'eggs', n: 6 }); assert.strictEqual(s.bag.length, 0);
  assert.ok(K.move('milk', 'fridge', 'bin')); s = K.state(); assert.deepStrictEqual(s.fridge.find(x => x.k === 'milk'), { k: 'milk', n: 1 }, 'one less'); assert.deepStrictEqual(s.list, [{ k: 'milk', n: 1 }]);
  assert.ok(K.move('eggs', 'fridge', 'pan')); assert.ok(!K.move('eggs', 'bag', 'pan'), 'bag food is not cooked before it is put away');
});
test('the plate gets the strictest verdict of what is in it, from the app food rules', () => {
  const { K } = boot();
  assert.strictEqual(K._plateOf(['chicken', 'broccoli']).v, 'ok');
  assert.strictEqual(K._plateOf(['chicken', 'pasta']).v, 'high');
  assert.strictEqual(K._plateOf(['chicken', 'broccoli']).title, 'Chicken breast & Broccoli');
});
test('the cart bubble opens it; loaded and cached; logged meals go through the one meal path; three languages', () => {
  const h = R('fridge-kitchen.js');
  assert.match(h, /VB\.logMeal\(\{ id: 'kitchen-'/);
  assert.match(R('home-blooms-v2.js'), /if \(fn\(W\.LowiKitchen, 'open'\)\) \{ close\(true\); buzz\(8\); W\.LowiKitchen\.open\(\); return true; \}/);
  assert.match(R('index.html'), /<script src="fridge-kitchen\.js\?v=/); assert.ok(R('sw.js').includes('"fridge-kitchen.js"'));
  const S = /const S = (\{[\s\S]*?\n    \});/.exec(h)[1]; for (const [k, v] of Object.entries(vm.runInNewContext('(' + S + ')'))) assert.ok(v.length === 3 && v.every(x => x), k);
});
