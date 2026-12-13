'use strict';
/* 13 Dec 2026 (Emmanuel): three taps on her in the ride open the gesture controller over the ride, which holds still until it closes.
   And the ride starts from the water: she dips in under where Home showed her, then the water carries her onto the stream. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const sr = fs.readFileSync(path.join(__dirname, '..', 'stream-ride.js'), 'utf8');
const hf = fs.readFileSync(path.join(__dirname, '..', 'ride-hands-free.js'), 'utf8');
test('three quick taps on her in the ride open the controller and hold the ride', () => {
  assert.match(sr, /\(!taps3\.length && !onJelly\(x, y\)\)/, 'the first tap is on her');
  assert.match(sr, /n - taps3\[0\]\.t > 1000 \|\| Math\.hypot\(x - taps3\[0\]\.x, y - taps3\[0\]\.y\) > 170/, 'the next two near it, within a second');
  assert.match(sr, /W\.LowiHandsFree\.open\(\{ ride: true \}\)\) \{ HOLD = true; return true; \}/);
  assert.match(sr, /if \(HOLD\) \{ last = now; raf = requestAnimationFrame\(loop\); return; \}/);
  assert.match(sr, /W\.addEventListener\('lowi:hf-closed', \(\) => \{ if \(!HOLD\) return; HOLD = false; last = performance\.now\(\); kick\(\); \}\)/);
});
test('the controller opens in the ride only when the ride asks, and says when it closes', () => {
  assert.match(hf, /if \(riding\(\) && !\(o && o\.ride\)\) return false;/);
  assert.match(hf, /W\.dispatchEvent\(new CustomEvent\('lowi:hf-closed'\)\)/);
});
test('the launch starts in the water, never in the air', () => {
  const i = sr.indexOf("  if (G.mode === 'launch') {"), seg = sr.slice(i, i + 3000);
  assert.ok(seg.indexOf('lerpVectors(G.j0, G.w0, dv)') > 0);
  assert.ok(!seg.includes('lerpVectors(G.j0, JP'), 'no straight line through the air from Home onto the stream');
});
