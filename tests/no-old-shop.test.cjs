'use strict';
/* 29 Nov 2026, Emmanuel (iPhone): "when I press on a bubble and the other bubbles open, if I click anywhere else on the screen that
   isn't the bubble, that should also obviously close the bubbles" and "when I open all the bubbles, there are 3 older bubbles there
   that still take us to the old design of the supermarket ... remove every old design. So nobody can access it from the app." */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('the bottom X never takes over a full-screen backdrop, so a tap outside a bloom closes it', () => {
    const s = read('bottom-close.js');
    assert.match(s, /const BACKDROP = el => \{ if \(\/\(\^\|\\s\|-\)\(scrim\|backdrop\)\(\\s\|\$\)\/\.test\(/, 'scrim / backdrop classes');
    assert.match(s, /return r\.width \* r\.height > innerWidth \* innerHeight \* 0\.5; \};/, 'anything covering half the screen');
    const ic = s.slice(s.indexOf('function isCandidate(el)'), s.indexOf('function shown(el)'));
    /* 14 Dec 2026: the cheap label check (closeLike) now runs first and the backdrop check last, so the opening measures 19x fewer
       buttons (tests/bottom-close-cheap-first-20261214.test.cjs). A backdrop is still never a candidate: isCandidate says yes only
       when BACKDROP says no, and its only other answers are no. */
    const only = ic.slice(0, ic.indexOf('function closeLike(el)'));
    assert.match(only, /return !BACKDROP\(el\);\n    \}/, 'yes only when it is not a backdrop');
    assert.doesNotMatch(only.replace(/\/\*[\s\S]*?\*\//g, ''), /return true/, 'no other way to say yes');
    /* the bloom's scrim is that backdrop: a full-screen button that closes */
    assert.match(read('home-blooms-v2.js'), /'<button type="button" class="hb2-scrim" data-hb2="close"/);
    assert.match(read('home-blooms-v2.css'), /\.hb2-bloom \.hb2-scrim \{ position: absolute; inset: 0;/);
});

test('BACKDROP in a fake page: the scrim is out, a small X is in', () => {
    const s = read('bottom-close.js');
    const src = /const BACKDROP = (el => \{[^\n]*\});/.exec(s)[1];
    const f = require('vm').runInNewContext('(' + src + ')', { innerWidth: 390, innerHeight: 844 });
    const mk = (cls, w, h) => ({ className: cls, getBoundingClientRect: () => ({ width: w, height: h }) });
    assert.strictEqual(f(mk('hb2-scrim', 390, 844)), true);
    assert.strictEqual(f(mk('wm-scrim', 10, 10)), true, 'by class, whatever its size');
    assert.strictEqual(f(mk('plain', 390, 700)), true, 'by size');
    assert.strictEqual(f(mk('kg-back', 44, 44)), false);
    assert.strictEqual(f(mk('scrimmage-x', 44, 44)), false, 'only the whole word');
});

test('no orb, route or fallback leads into the old supermarket, snack shelf, baskets or Grocery Run', () => {
    const hb = read('home-blooms-v2.js');
    assert.doesNotMatch(hb, /S\.openAt\(|S\.doors\(\)|W\.LowiStorePicks\.open\(|W\.LowiGroceryRun\.open\(/);
    const tu = read('tutorial.js');
    /* changed 1 Jan 2027: they open the Food room (food-shuffle.js) */
    assert.match(tu, /\['kitchen', 'shop', 'supermarket', 'home-shop', 'grocery-run'\]\.forEach\(k => \{ OPEN\[k\] = OPEN\['room-food'\]; \}\);/, 'old tour routes open the Food room');
    for (const f of ['index.html', 'sym-home.js', 'gap-view.js', 'misty-peak.js', 'lis-push.js', 'circle-games.js', 'challenge-week.js'])
        assert.doesNotMatch(read(f), /LowiStorePicks\.(open|openAt)\(|LowiGroceryRun\.open\(|LowiSnackShelf\.open\(|LowiGiftBasket\.open\(|LowiWeekBasket\.open\(/, f);
});

test('store-picks.js: every exported door lands in the kitchen when it is there (fake window)', () => {
    const s = read('store-picks.js');
    const exp = s.slice(s.indexOf('const KITCHEN = () =>'), s.indexOf('W.LowiStorePicks = {'));
    const calls = [];
    const W = { LowiKitchen: { open: () => calls.push('kitchen'), openChallenge: () => calls.push('challenge') } };
    const env = { W, ov: null, close: () => calls.push('close'), openPanel: () => calls.push('old:open'), openAt: () => calls.push('old:at'), openFakeaway: () => calls.push('old:fake'), doors: () => [{ id: 'shop' }] };
    const api = require('vm').runInNewContext('(() => { let ov = env.ov; const close = env.close, openPanel = env.openPanel, openAt = env.openAt, openFakeaway = env.openFakeaway, doors = env.doors;' + exp +
        ' return { open: (f, st) => toKitchen() || openPanel0(f, st), openAt: (id, f) => toKitchen() || openAt0(id, f), doors: () => KITCHEN() ? [] : doors0(), fakeaway: o => toKitchen(true) || openFakeaway0(o) }; })()', { env, W });
    api.open('home-shop'); api.openAt('gift', 'x'); api.fakeaway({});
    assert.deepStrictEqual(calls, ['kitchen', 'kitchen', 'challenge']);
    assert.strictEqual(api.doors().length, 0, 'no doors, so no old orbs');
    assert.match(s, /W\.LowiStorePicks = \{ open: \(f, st\) => toKitchen\(\) \|\| openPanel0\(f, st\), openAt: \(id, f\) => toKitchen\(\) \|\| openAt0\(id, f\), doors: \(\) => KITCHEN\(\) \? \[\] : doors0\(\)/);
});

test('the all-bubbles circle shows one Food orb (until 1 Jan 2027: Kitchen) for the cart, never Supermarket / Snack shelf / Baskets', () => {
    const hb = read('home-blooms-v2.js');
    const fuel = hb.slice(hb.indexOf("if (kind === 'fuel') {"), hb.indexOf("} else if (kind === 'water') {")).replace(/\/\*[\s\S]*?\*\//g, '');
    assert.match(fuel, /A\.push\(\{ id: 'buy-kitchen', label: T\('Food', 'Essen', 'Comida'\), icon: 'cook', run: \(\) => \{ shop\(\); \} \}\)/);
    assert.doesNotMatch(fuel, /Supermarket|Supermarkt|Snack|Baskets|Körbe|buy-shop|buy-sz|buy-gift/);
});
