/* 30 Dec 2026. The owner, 29 and 30 Dec: "I actually want you to design all of these interfaces ... into a bento box design", "Apply it in
   more places." The last light-blue spots: a person's page, its More page, the Message sheet, the companion's own page. And found on the
   way: Back in the Message sheet closed the person's page too ("Back goes exactly one step"). */
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), bare = s => s.replace(/\/\*[\s\S]*?\*\//g, '');
test('no blue glass is left on a person\'s page, the Message sheet or the companion\'s page', () => {
  for (const f of ['profile-page.css', 'world-notes.js', 'misty-hub.css']) assert.ok(!/rgba\((26, ?61, ?74|11, ?42, ?58|143, ?231, ?255)|#8fe7ff|#0f3a44/i.test(bare(R(f))), f);
  assert.match(R('bento-app.css'), /\[data-ld-door="world"\],[^{]*\.mh2\{--ld-accent:#5eead4;--ld-accent-2:#2dd4bf;--ld-accent-rgb:94,234,212;--ld-on-accent:#04211f\}/);
  assert.match(R('misty-hub.css'), /\.mh2 \.ld-card, [^{]*\.mh2 \.ld-row, [^{]*\{ border-radius: 14px !important; \}/); assert.match(R('profile-page.css'), /\.pb-do \.pb-sq \{ border-color: [^}]*border-radius: 14px; \}/);
  assert.ok(!/backdrop-filter/.test(bare(R('world-notes.js'))), 'no blur over the page');
});
test('Back in the Message sheet closes that sheet only', () => {
  assert.match(R('world-notes.js'), /if \(e\.key === 'Escape'\) \{ e\.preventDefault\(\); e\.stopPropagation\(\); close\(\); \}/);
});
