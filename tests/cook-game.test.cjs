'use strict';
// 9 Dec 2026 (Emmanuel: "the only thing that's really bad about Kitchen is the cooking game ... It doesn't look like you're actually cooking.
// What I wanted was to be able to use the cooking game as content"). cook-game.js: a real counter on a canvas, one action per step, a clip.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const G = require('../cook-game.js');
const src = R('cook-game.js'), css = R('cook-game.css'), fk = R('fridge-kitchen.js'), html = R('index.html'), sw = R('sw.js');

test('the dish name decides how it is cooked: cold dishes are a bowl, drinks a glass, a sheet-pan is the oven', () => {
  const C = { 'Strawberry frozen yogurt': 'bowl', 'Chocolate pudding': 'bowl', 'Strawberry pancakes': 'pan', 'Burger bowl with fried egg': 'pan', 'Sheet-pan pizza': 'oven',
    'Cucumber Mint Sparkling Water': 'glass', 'Ramen broth with shirataki, 2 jammy eggs, chicken & pak choi': 'pot', 'Crispy nuggets with ketchup': 'oven', 'Egg & Frischkäse Schmarrn with berries & cinnamon': 'pan',
    'Cauliflower mac & cheese': 'bowl' };
  for (const [n, m] of Object.entries(C)) assert.strictEqual(G.method(n, n === 'Cauliflower mac & cheese' ? '' : ''), m, n);
  assert.strictEqual(G.method('Cauliflower mac & cheese', 'Bake until golden.'), 'oven', 'the steps decide when the name does not');
  assert.strictEqual(G.method('Frischkäse Pepper Pizza Boats', 'Bake or air-fry until hot'), 'fryer');
  assert.match(fk, /W\.LowiCookGame\.method\(r\.n, /, 'the recipe list says the same appliance as the game');
});

const ING = (k, act, name) => ({ k, act, name: name || k, label: k, have: true });
test('every recipe becomes real steps: heat and oil first in a pan, at most six prep steps, the rest goes in while cooking, the plate last', () => {
  const burger = { title: 'Burger bowl with fried egg', method: 'pan', ings: [ING('lettuce', 'chop'), ING('', 'add', 'Vinegar'), ING('oil', 'add'), ING('cucumber', 'chop'), ING('tomato', 'chop'), ING('onion', 'chop'),
    ING('yogurt', 'add'), ING('tomato', 'add', 'Tomato paste'), ING('salt', 'add', 'Mustard'), ING('salt', 'add', 'Paprika powder'), ING('mince', 'add', 'Ground beef'), ING('cheese', 'add', 'Grated Gouda'), ING('eggs', 'crack'), ING('salt', 'add', 'Salt & pepper')] };
  const p = G.plan(burger), t = p.steps.map(s => s.t);
  assert.deepStrictEqual(t.slice(0, 2), ['heat', 'pour'], 'the hob first, then the oil');
  assert.strictEqual(burger.ings[p.steps[1].i[0]].k, 'oil');
  assert.ok(t.includes('slice') && t.includes('crack') && t.includes('drop') && t.includes('stir') && t.includes('flip'), t.join());
  assert.strictEqual(burger.ings[p.steps.find(s => s.t === 'drop').i[0]].k, 'mince', 'ground beef is dropped in, never spooned');
  assert.ok(p.steps.filter(s => s.i).length <= G.MAXPREP, 'at most six prep steps');
  assert.strictEqual(t[t.length - 1], 'plate');
  const used = [].concat(...p.steps.map(s => (s.i || []).concat(s.rest || []))).sort((a, b) => a - b);
  assert.deepStrictEqual(used, burger.ings.map((_, i) => i), 'every ingredient goes in exactly once');
  const froyo = G.plan({ title: 'Strawberry frozen yogurt', ings: [ING('strawberry', 'whole'), ING('quark', 'add'), ING('yogurt', 'add'), ING('almonds', 'add', 'Ground almonds'), ING('salt', 'add', 'Cinnamon')] });
  assert.strictEqual(froyo.vessel, 'bowl'); assert.ok(!froyo.steps.some(s => s.t === 'heat'), 'no hob for a frozen yogurt');
  assert.deepStrictEqual(froyo.steps.map(s => s.t), ['spoon', 'drop', 'sprinkle', 'mix', 'plate']);
  const pizza = G.plan({ title: 'Sheet-pan pizza', ings: [ING('quark', 'add'), ING('pepper', 'chop'), ING('tomato', 'add', 'Passata')] });
  assert.strictEqual(pizza.vessel, 'tray'); assert.ok(pizza.steps.some(s => s.t === 'bake'));
  assert.strictEqual(G.addKind('oil', 'Olive oil'), 'pour'); assert.strictEqual(G.addKind('quark', 'Quark'), 'spoon'); assert.strictEqual(G.addKind('salt', 'Oregano'), 'sprinkle');
});

test('three languages for every word', () => {
  const keys = Object.keys(G.TX.en);
  for (const l of ['de', 'es']) { assert.deepStrictEqual(Object.keys(G.TX[l]).sort(), keys.slice().sort(), l); for (const k of keys) assert.ok(G.TX[l][k], l + ' ' + k); }
  assert.match(G.word('de', 'slice'), /Wisch/); assert.match(G.word('es', 'stir'), /Remueve/);
});

test('it feels like cooking: real gestures, a hint finger, sounds that follow the app switch, a big button for everyone, reduced motion', () => {
  for (const a of ["s.t === 'slice'", "s.t === 'crack'", "s.t === 'stir'", "s.t === 'flip'", "s.t === 'bake'", "s.t === 'plate'"]) assert.ok(src.includes(a), a);
  assert.match(src, /the knife went through the food's middle line: cut right there/);
  assert.match(src, /drawHint/); assert.match(src, /if \(!this\.film && this\.idle > 1\.6/, 'the finger shows after a moment of nothing, never in the film');
  assert.match(src, /W\.LowiSFX\.on\(\) && W\.LowiSFX\.vol\(\) > 0/, 'sounds follow Settings > Sounds');
  assert.match(src, /EP\.button = function/); assert.match(src, /class="cg-do"/);
  assert.match(src, /prefers-reduced-motion: reduce/); assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(css, /\.cg-cv \{[^}]*touch-action: none/);
  assert.ok(!/fetch\(|XMLHttpRequest|supabase/i.test(src), 'nothing is uploaded');
  assert.ok(!/LowiXP|S\.xp|addXp|awardXp|xpAdd/i.test(src), 'no XP in the game');
});

test('the finished dish films itself: an upright clip with the dish name, shared or saved, nothing kept', () => {
  assert.match(src, /cv\.width = 720; cv\.height = 1280/);
  assert.match(src, /captureStream\(30\)/); assert.match(src, /new MediaRecorder\(stream/);
  assert.match(src, /createMediaStreamDestination/, 'the clip has the cooking sounds');
  assert.match(src, /navigator\.canShare\(\{ files: \[file\] \}\)/);
  assert.match(src, /'LOWiSPIKE'/);
});

test('the kitchen hands the recipe to the game and keeps the meal log, the list and the spending', () => {
  assert.match(fk, /stage: W\.LowiCookGame && W\.LowiCookGame\.mount \? 'game' : 'prep'/, 'the old bench stays only as a fallback');
  assert.match(fk, /if \(ck\.stage === 'game'\) return back \+ '<div class="kg-cg"><\/div>';/);
  assert.match(fk, /W\.LowiCookGame\.mount\(host, spec, \{ ate: \(\) => ate\(\), again: /, '"I ate this" is the same ate()');
  assert.match(fk, /missing: \(\) => missToList\(\)/);
  assert.match(fk, /function stopHeat\(\) \{[^\n]*W\.LowiCookGame\.stop\(\)/, 'Back and closing stop the game and its sounds');
  /* changed 1 Jan 2027 (the owner: "nuke it ... simplify it"): the kitchen, its games and the old supermarket are not loaded any more; their files stay, parked */
  for (const x of ['cook-game.js', 'cook-game.css']) { assert.ok(require('fs').existsSync(require('path').join(__dirname, '..', x)), x + ' stays in the repository'); assert.ok(!html.includes('"' + x + '?v=') && !sw.includes('"' + x + '"'), x + ' is neither loaded nor cached'); }
  assert.ok(R('tutorial-steps.js').includes("'cook-game.js':"), 'its gestures are explained');
});
