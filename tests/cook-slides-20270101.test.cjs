'use strict';
/* 1 Jan 2027, night. The owner: "why are there so many images repeating? ... when you go through the recipe cooking thingy ... image by image
   by image, like a carousel". Cooking is one carousel; no picture, symbol or dish twice where he saw them twice. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), has = f => fs.existsSync(path.join(__dirname, '..', f));
const C = require('../cook-slides.js'), P = require('../eat-pics.js'), E = require('../eat-core.js'), X = require('../eat-shop.js');
const REC = { id: 'x', pk: 'x', n: 'Pasta', img: 'fy-img/bolo.webp', mins: 20, ing: [{ n: 'Onion', q: '1' }, { n: 'Lean beef mince', q: '300 g' }, { n: 'Water', q: '1 l' }], steps: ['Dice the onion.', 'Fry the onion and the beef for 5 to 7 minutes.', 'Enjoy the onion.'] };

test('one dish is one carousel: the dish, what to put out, one slide a step, done; no picture twice', () => {
  const s = C.slides(REC, P); assert.deepEqual(s.map(x => x.k), ['cover', 'out', 'step', 'step', 'step', 'done']);
  const pics = s.map(x => x.img).filter(Boolean); assert.deepEqual(pics, ['fy-img/bolo.webp'], 'a step without its own photo never borrows the dish');
  const cols = s.filter(x => x.k === 'step').map(x => x.col); assert.equal(new Set(cols).size, 3);
});
test('the photos of steps: real files, a new one counts as soon as its number is there, a set of another length is not used', () => {
  for (const [k, n] of Object.entries(P.OLD_STEPS)) for (let i = 0; i < n; i++) assert.ok(has(P.step(k, i, n)), k + i);
  for (const [k, l] of Object.entries(P.STEPS)) for (const i of l) assert.ok(has('fy-img/steps/' + k + '-' + i + '.webp'), k + i);
  assert.equal(P.step('rb_parmesan_pizza_crisps', 0, 9), ''); assert.equal(P.step('nothing', 0, 3), '');
  P.STEPS.probe = [2]; assert.equal(P.step('probe', 1, 3), 'fy-img/steps/probe-2.webp'); assert.equal(P.step('probe', 0, 3), ''); delete P.STEPS.probe;
  const old = fs.readdirSync(path.join(__dirname, '../steps')); assert.ok(!old.some(f => /hero|tandoori/.test(f)), 'the painted ones are gone'); assert.equal(old.length, Object.values(P.OLD_STEPS).reduce((a, n) => a + n, 0));
});
test('a step says what it needs, each thing once; minutes give a timer, hours do not', () => {
  assert.deepEqual(C.needs(REC), [[0], [1], []]); assert.equal(C.minutes(REC.steps[1]), 7); assert.equal(C.minutes('Bake for 1 hour'), 60); assert.equal(C.minutes('Chill 3 hours'), 0); assert.equal(C.minutes('Stir well'), 0); assert.equal(C.minutes('5 bis 7 Minuten braten'), 7);
  for (const [k, v] of Object.entries(C.T)) assert.ok(v.length === 3 && v.every(Boolean), k);
});
test('the swipe is the browser\'s own, nothing moves by itself, the words never stand on the picture', () => {
  const js = R('cook-slides.js'), css = R('cook-slides.css'); assert.match(css, /scroll-snap-type:x mandatory/); assert.match(css, /scroll-snap-stop:always/); assert.match(js, /prefers-reduced-motion/); assert.match(js, /behavior: still\(\) \? 'auto' : 'smooth'/);
  assert.equal((js.match(/setInterval/g) || []).length, 1, 'only the timer ticks'); assert.match(js, /guard: \(\) => !\(C && C\.at > 0/); assert.match(js, /complete\('bloom', 'recipe:' \+ C\.r\.id, \{ amt: 20, perDay: 3/); assert.match(js, /kind && !C\.paid/);
  assert.match(css, /\.cks-tx\{flex:none/); assert.doesNotMatch(css, /\.has-pic \.cks-tx\{[^}]*absolute/);
});
test('loaded with the app, there without a connection, on every way into cooking', () => {
  const h = R('index.html'); assert.match(h, /cook-slides\.js\?v=/); assert.match(h, /cook-slides\.css\?v=/); assert.match(R('sw.js'), /"cook-slides\.js", "cook-slides\.css"/); assert.match(h, /function cook\(r\)\{[^\n]*LowiCook\.open\(r\)/); assert.match(R('video-recipes.js'), /W\.LowiCook\.open\(asRecipe\(x\)\)/);
  assert.doesNotMatch(h, /\.p2-ck|sceneHTML/);
});
test('the week never gives two meals of one part of the day the same dish while there is another one', () => {
  const p = E.clean({ at: 1, adult: true, way: 'slow', avoid: ['none'], care: ['none'], goal: 'sugar', items: E.fromTiles(['toast', 'roll', 'croissant', 'cereal', 'pizza', 'burger', 'pasta', 'rice', 'chocolate', 'crisps', 'cola'], 0) });
  const ids = E.plan(p, { who: { age: 30 } }).rows.filter(r => r.alt).map(r => r.alt.id); assert.ok(ids.length >= 9); assert.equal(new Set(ids).size, ids.length, ids.join());
});
test('the shopping list: a symbol stands for one thing only, and only for that very thing', () => {
  const v = Object.values(X.SIGN); assert.equal(new Set(v).size, v.length); for (const k of Object.keys(X.SIGN)) assert.ok(X.P[k], k); assert.ok(!v.includes('\u{1F944}'), 'no spoon for a spice');
});
test('the picture maker gets one list: every step without a photo, by its file name, shop pictures first', () => {
  const d = R('docs/COOK-PICTURES.md'), l = [...d.matchAll(/^- `([a-z0-9_]+)-(\d+)` – (.+)$/gm)]; assert.ok(l.length > 250); assert.equal(new Set(l.map(m => m[1] + m[2])).size, l.length); assert.match(d, /SHOP-PICTURES\.md/); assert.match(d, /cook-pictures/);
  const RX = require('../eat-recipes.js'), own = Object.keys(RX.R || {}); const src = JSON.stringify(RX) + R('index.html'); for (const m of l) if (own.includes(m[1])) assert.ok(src.includes(m[3].replace(/"/g, '\\"')), m[0]);
});
