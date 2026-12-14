'use strict';
/* 14 Dec 2026: found by an axe-core check in Spanish (not reported by a user): the Community tab showed "Comunidad" (the dictionary
   swaps the text) but its spoken name, copied from the text before the swap, stayed "Community". The text is now set per language. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const P = fs.readFileSync(path.join(__dirname, '..', 'redesign-p1.js'), 'utf8');

test('the Community tab is named per language, so the spoken name matches what it shows', () => {
  assert.ok(P.includes("dock.querySelector('[data-rd=\"foryou\"]').textContent = L('Community', 'Community', 'Comunidad');"));
  assert.ok(!P.includes("dock.querySelector('[data-rd=\"foryou\"]').textContent = 'Community';"));
  const i = P.indexOf("textContent = L('Community'"), j = P.indexOf("for (const b of dock.querySelectorAll('.rd-t')) b.setAttribute('aria-label', b.textContent);");
  assert.ok(i > 0 && j > i, 'the label is copied from the text after it is set');
});
