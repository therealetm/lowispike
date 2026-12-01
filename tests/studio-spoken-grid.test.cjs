/* 1 Dec 2026 (Emmanuel: "Spoken ... should work like Clips ... thumbnails instead of B-rolls ... up to nine videos ... I click on it ...
   the ones I want new text ... the one I haven't clicked on doesn't change"): Spoken's grid holds up to nine videos with a tick and ↻ each,
   ✨ New texts rewrites only the ticked ones in place, and a shelf of thumbnails sits on top like Clip's B-roll shelf. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const SP = fs.readFileSync(path.join(__dirname, '../studio/spoken.js'), 'utf8');
test('up to nine videos, each with a tick and a ↻ like Clip', () => {
  assert.match(SP, /var CAP = 9/);
  assert.match(SP, /data-sp="tsel"/);
  assert.match(SP, /data-sp="reone"/);
  assert.match(SP, /vm-grid vm-g2 sp-grid/);
});
test('✨ New texts replaces only the ticked texts in their own place and fills empty places', () => {
  assert.match(SP, /l\.splice\(k, 1, nx\)/);
  assert.match(SP, /Math\.max\(0, CAP - l\.length\)/);
  assert.doesNotMatch(SP, /texts\(\)\.unshift\(\{id: 's'/);
});
test('tapping a video still opens the camera or plays the take', () => {
  assert.match(SP, /data-sp="' \+ \(tk \? 'tfeed' : 'rec'\)/);
});
test('a shelf of thumbnails like the B-roll shelf; the photo from before keeps its place', () => {
  assert.match(SP, /vm-shelf sp-shelf/);
  assert.match(SP, /id === 'main' \? A\.id/);
  assert.match(SP, /data-sp="thsel"/);
});
/* 1 Dec 2026, late (Emmanuel: "I don't need that mechanism. I didn't need that when it came to the B row ... I'm not going to swipe
   through that"): no Older texts list. Only the nine show (grid, For You, camera arrows); ＋ on a full grid replaces the ticked video in
   its place or asks for a tick, it never pushes an unticked video out. Texts beyond nine from before stay saved. */
test('no Older texts: only the nine show, nothing spills over', () => {
  assert.doesNotMatch(SP, /sp-old|OLDO|t\('older'/);
  assert.match(SP, /function vis\(\) \{ return texts\(\)\.slice\(0, CAP\); \}/);
  assert.match(SP, /'<div class="sf-list">' \+ vis\(\)\.map/);
  assert.match(SP, /function go\(d\) \{ var R = REC, n = vis\(\)\.length;/);
  assert.match(SP, /if \(rk == null\) \{ S\.toast\(t\('full'\)\); return; \} delete SPSEL\[texts\(\)\[rk\]\.id\]; texts\(\)\.splice\(rk, 1, nw\);/);
  assert.doesNotMatch(SP, /texts\(\)\.unshift\(/);
});
/* 1 Dec 2026, late (Emmanuel: "B-roll ... the whole interface looks completely different to spoken ... it should just look the same ...
   one says new text eight ... one says make five videos ... one doesn't have that ... B-rolls on this phone"): Spoken uses Clip's layout. */
test('Spoken looks like Clip: phone line over the shelf, two equal buttons, the same Grid | For You switch', () => {
  assert.match(SP, /<p class="vm-store">' \+ esc\(t\('storeN'/);
  assert.match(SP, /Thumbnails on this phone: \{n\}/);
  assert.match(SP, /'<div class="vm-acts sp-acts">' \+ a \+ b \+ '<\/div>'/);
  assert.match(SP, /SPSEL && !BUSY \? ' \(' \+ nSel \+ '\)'/);
  assert.match(SP, /data-sp="recsel"/);
  assert.match(SP, /t\('saveN', \{n: ns\}\)/);
  assert.match(SP, /<div class="vm-views" role="group"><button class="pill acc" data-sp="vgrid"/);
  assert.match(SP, /StudioAcc\.likesPill\('data-sp'\) : ''\) \+ '<\/div>'/);
  assert.doesNotMatch(SP, /class="sp-bar"/);
  assert.doesNotMatch(SP, /class="sp-views"/);
  assert.match(SP, /data-sp="write">' \+ esc\(t\('write'\)\)/);   /* ＋ Write still there, in Settings › More */
  assert.match(SP, /data-sp="viral">/);
});
