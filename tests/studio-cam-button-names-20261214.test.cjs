'use strict';
/* 14 Dec 2026: found by an axe-core check (label-content-name-mismatch, not reported by a user). The camera's right-hand buttons showed
   a short word ("Flip") but their spoken name was only the longer sentence ("Switch camera"), so Voice Control's "Tap Flip" did nothing.
   The spoken name now starts with the word on the button. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const C = fs.readFileSync(path.join(__dirname, '..', 'studio/cam.js'), 'utf8');
const H = fs.readFileSync(path.join(__dirname, '..', 'studio/index.html'), 'utf8');

test('a camera button\'s spoken name starts with its visible word', () => {
  const m = C.match(/function rb\(k, icon, lbl, aria, o\) \{ var v = t\(lbl, o\), a = t\(aria, o\), al = (.*?); return/);
  assert.ok(m, 'rb builds al');
  const al = new Function('v', 'a', 'return ' + m[1] + ';');
  assert.strictEqual(al('Flip', 'Switch camera'), 'Flip: Switch camera');
  assert.strictEqual(al('Girar', 'Cambiar cámara'), 'Girar: Cambiar cámara');
  assert.strictEqual(al('Edit', 'Edit the text'), 'Edit the text', 'no double word when the sentence already starts with it');
  assert.ok(C.includes('aria-label="\' + esc(al) + \'"><span class="cm-rbi">\' + ic(icon) + \'</span><small>\' + esc(v) + \'</small>'));
});

test('phones load the new camera file', () => {
  /* 16 Dec 2026: cam.js changed again (it notes what was saved or posted, for the creator space), so any version from 9 up */
  assert.match(H, /<script src="cam\.js\?v=(9|\d{2,})"><\/script>/);
});
