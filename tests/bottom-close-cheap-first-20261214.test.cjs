'use strict';
/* 14 Dec 2026 (found profiling the app's opening, not reported by a user): the round close button's scan (bottom-close.js pick) asks
   isCandidate for every button in the page on each DOM change, up to 4 times a frame. It used to measure every button first (BACKDROP:
   getBoundingClientRect, a forced layout) and look it up against the long NEVER selector before the cheap label checks. Now the label
   check (closeLike) comes first; only the few close-like buttons are looked up and measured. Browser count over the first ~10 s of the
   opening at 390x844: 6252 -> 327 measurements, the same 5 candidates out of 183 buttons. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const BC = fs.readFileSync(path.join(__dirname, '..', 'bottom-close.js'), 'utf8');

test('isCandidate: the label check first, then NEVER, the measurement last', () => {
  const m = BC.match(/function isCandidate\(el\) \{[\s\S]*?\n    \}\n/); assert.ok(m);
  const f = m[0].replace(/\/\*[\s\S]*?\*\//g, '');
  const a = f.indexOf('closeLike(el)'), b = f.indexOf('el.closest(NEVER)'), c = f.indexOf('BACKDROP(el)');
  assert.ok(a > 0 && b > a && c > b, 'closeLike, then NEVER, then BACKDROP');
  assert.match(f, /if \(!closeLike\(el\) \|\| el\.closest\(NEVER\)\) return false;/);
  assert.match(f, /return !BACKDROP\(el\);/);
});

test('closeLike keeps the old rules word for word', () => {
  const m = BC.match(/function closeLike\(el\) \{[\s\S]*?\n    \}\n/); assert.ok(m);
  const f = m[0];
  assert.doesNotMatch(f, /getBoundingClientRect|BACKDROP|closest/, 'no measuring, no NEVER lookup in the cheap check');
  assert.match(f, /if \(el\.matches\('#secX,\[data-close\],\[data-bx\]'\)\) return true;/);
  assert.match(f, /if \(l\) return CLOSE_ANY\.test\(l\) \|\| BACK_RE\.test\(l\);/);
  assert.match(f, /return \/\^\[\\s×✕✖‹←<xX\]\*\$\/\.test\(el\.textContent \|\| ''\);/);
  assert.match(f, /const l = labelOf\(el\); if \(!l \|\| l\.length > 40\) return false;/);
  assert.match(f, /return CLOSE_RE\.test\(l\) && !\/\\b\(tip\|hinweis\|consejo\)\\b\/i\.test\(l\) \|\| \/\^\(back\|zur\(ü\|u\)ck\|atr\(á\|a\)s\|volver\)\( to\| zur\| al\)\?\\b\/i\.test\(l\) && l\.split\(\/\\s\+\/\)\.length <= 4;/);
});
