/* 9 Dec 2026 (old look leftovers on the recipe page): Save recipe is a glass button under Cook it / Shop it, not a band above the
   photo, and the "Recommended" shop card is glass instead of gold. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('recipe page: the photo comes first, Save recipe sits under the main buttons', () => {
    const s = read('index.html'), a = s.indexOf('function recipeHTML(r){ const b = basket(r)'), fn = s.slice(a, s.indexOf('\nfunction ', a + 10));
    const hero = fn.indexOf("'<div class=\"p2-hero\">'"), save = fn.indexOf('LowiBook.button(r)'), pair = fn.indexOf('LowiCS.pair('), home = fn.indexOf('Probably at home');
    assert.ok(hero > 0 && save > 0 && pair > 0 && home > 0);
    assert.ok(fn.indexOf("return (r.img ? '<div class=\"p2-hero\">'") > 0, 'nothing above the photo'); assert.ok(fn.includes(": '<div class=\"p2-bare\"></div>')"), '1 Jan 2027: without a picture no empty stage');
    assert.ok(pair < save && save < home, 'Save recipe after Cook it / Shop it, before the lists');
    assert.match(fn, /mybook-save p2-save/);
});

test('recipe page: the Recommended card and Save recipe use the shared glass colours', () => {
    const css = read('room-frost.css');
    assert.match(css, /\.p2-recov \.p2-best\.p2-best \{ background: var\(--rf-glass\)/);
    assert.match(css, /\.p2-recov \.mybook-save\.p2-save \{[^}]*var\(--rf-rim\)/);
    assert.match(read('index.html'), /\.p2-recov \.mybook-save\.p2-save\{display:block;width:100%;min-height:48px/);
});
