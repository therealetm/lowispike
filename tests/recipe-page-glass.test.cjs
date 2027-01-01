/* 9 Dec 2026 (old look leftovers on the recipe page): Save recipe is a glass button under Cook it / Shop it, not a band above the
   photo, and the "Recommended" shop card is glass instead of gold. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

/* 1 Jan 2027, rewritten (the owner: "everything in the bento box style ... too many clicks"): the recipe is one tray. Before: a full-width photo with round chips under it */
test('recipe page: picture, name and the two big buttons in the first box; then what you need; Save is a tile at the end', () => {
    const s = read('index.html'), a = s.indexOf('function recipeHTML(r){ const b = basket(r)'), fn = s.slice(a, s.indexOf('\nfunction ', a + 10));
    const pic = fn.indexOf('cb-pic'), pair = fn.indexOf('LowiCS.pair('), need = fn.indexOf('What you need'), how = fn.indexOf('cb-how'), dos = fn.indexOf('cb-dos');
    assert.ok(pic > 0 && pic < pair && pair < need && need < how && how < dos);
    assert.match(fn, /LowiBook\.button\(r, "bx-t bx-3 bx-low bx-k-pink cb-do"\)/); assert.strictEqual((fn.match(/bx-high/g) || []).length, 1, 'one bright box');
    assert.doesNotMatch(s, /p2-hero|p2-bare|p2-hfade|\.p2-fact\b/, 'nothing of the old page is left');
});

test('recipe page: shop, price and the other shops are one box; the cheapest says so', () => {
    const s = read('index.html'), a = s.indexOf('function shopsHTML('), fn = s.slice(a, s.indexOf('\nfunction ', a + 10)), css = read('cook-bento.css');
    assert.match(fn, /cb-shop/); assert.match(fn, /cb-sum/); assert.match(fn, /cb-st/); assert.match(fn, /Estimated, not live prices\./); assert.match(css, /\.cb-st\.on\{[^}]*#9be38a/);
    assert.doesNotMatch(read('room-frost.css'), /p2-best|p2-save|p2-hero/);
});
