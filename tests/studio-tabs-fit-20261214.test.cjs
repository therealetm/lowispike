'use strict';
/* 14 Dec 2026: the Studio's three tab names (Swipe file / Camera / Download) fit their capsule in every language. In Spanish they read
   "Archivo de s… / Cám… / Descar…" at 375 and even 390 px wide; now the text gets a little smaller (down to 11 px, one size for all three),
   like an iPhone segmented control, instead of being cut. Browser check: es fits at 390 (13.5 px), 375 (12.5 px), 320 (11 px); en and de
   keep 14 px (12 px under 360 px). */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const HOME = R('studio/home.js'), HTML = R('studio/index.html');

test('studio tabs: fitTabs shrinks all three together, half a pixel at a time, never under 11 px', () => {
  const m = HOME.match(/function fitTabs\(top\) \{[\s\S]*?\n  \}\n/);
  assert.ok(m, 'fitTabs exists');
  const f = m[0];
  assert.match(f, /bs\[i\]\.style\.fontSize = ''/, 'starts from the stylesheet size each time');
  assert.match(f, /scrollWidth > bs\[i\]\.clientWidth \+ 0\.5/, 'a cut name is one whose text is wider than its tab');
  assert.match(f, /fs <= 11\) return true/, 'never smaller than 11 px');
  assert.match(f, /fs -= 0\.5; for \(i = 0; i < bs\.length; i\+\+\) bs\[i\]\.style\.fontSize = fs \+ 'px'/, 'one size for all three');
  assert.match(f, /if \(!bs\.length \|\| !bs\[0\]\.clientWidth\) return false;/, 'a hidden bar tries again later');
});

test('studio tabs: fitted when the bar is drawn, when the width changes, and on resize', () => {
  assert.match(HOME, /else if \(top\.__k !== rh\) \{ top\.__k = rh; top\.innerHTML = rh; top\.__fw = 0; \}\n    if \(top\.__fw !== W\.innerWidth && fitTabs\(top\)\) top\.__fw = W\.innerWidth;/);
  assert.match(HOME, /if \(W\.addEventListener\) W\.addEventListener\('resize', function \(\) \{ var tp = HUBEL && HUBEL\.querySelector\('\.st-top'\); if \(tp && tp\.isConnected && fitTabs\(tp\)\) tp\.__fw = W\.innerWidth; \}\);/);
  /* 16 Dec 2026: home.js changed again (the Studio tab is the creator space), so any version from 6 up */
  assert.match(HTML, /<script src="home\.js\?v=([6-9]|\d{2,})"><\/script>/, 'the new home.js is loaded, not a cached one');
});
