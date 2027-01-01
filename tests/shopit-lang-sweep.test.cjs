'use strict';
/* Oct 24, 2026 button sweep (17:20): Cook > Shop it, tapped through in German and Spanish, still showed English:
   - "Lidl is €0,10 cheaper" on the switch-store button (the <b> around the amount split the sentence, so the translator never matched it)
   - "Nori Smash Burger Stack · Cabbage Egg Okonomiyaki" under a list item that two meals need (the translator knows each recipe
     name, not two joined), in the cart, in the in-store list and in Today's at-home list
   - the in-store list's "Shopping at Aldi", "0 of 11", "Nothing to buy" and its X's label "Back to the cart"
   - every product tile's spoken label ("Nori sheets", "Cabbage") while the tile itself read German.
   The browser check is tools/sweep-buttons-shopprobe.cjs --lang de. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

/* 1 Jan 2027, rewritten (the owner: "everything in the bento box style ... too many clicks"): the sentence "Lidl is 0.10 cheaper", the second list and its header are gone; what is there now has to speak three languages */
const fnS = n => { const a = html.indexOf('function ' + n + '('); return html.slice(a, html.indexOf('\nfunction ', a + 10)); }, PAGE = fnS('lcRender0');

test('every sentence of Shop it stands whole in the page, and the dictionary has it in German and Spanish', () => {
  for (const w of ['Tick it off in the shop', 'Tap to put it back on the list.', 'You have everything.', 'Pick a meal.', 'I have it at home', 'Prices are estimates, not live store prices.', 'At home', 'Where are you shopping?', 'Which meals?', 'Add a meal', 'Copy list', 'Shopping list', 'cheapest', 'Done shopping', 'Done for now', 'items']) {
    assert.ok(PAGE.includes(w), 'on the page: ' + w);
    const row = new RegExp('\\["' + w.replace(/[.?*+()]/g, '\\$&') + '", ?"[^"]+", ?"[^"]+"\\]'); assert.match(html, row, 'dictionary: ' + w);
  }
});
test('shop and count are pieces of their own, so the translator finds them', () => {
  assert.ok(PAGE.includes("</span> <span>items</span> <span>at ' + cur[1]")); assert.match(html, /\[\/\^at \(\.\+\)\$\/, "bei \$1", "en \$1"\]/);
  assert.match(html, /<\/span> <span>to buy<\/span>/); assert.ok(html.includes('["to buy", "zu kaufen", "por comprar"]'));
});
test('Back and the crosses say what they do in the user\'s language', () => {
  assert.ok(PAGE.includes('(window.LowiLang ? LowiLang.t("Close") : "Close")')); assert.match(PAGE, /class="cb-off"[^>]*aria-label="' \+ esc\(lcT\("I have it at home"\)/);
  assert.ok(html.includes('esc(i.for.map(n => window.LowiLang ? LowiLang.t(n) : n).join(" · "))'), 'Today\'s at-home list should translate each name');
});
