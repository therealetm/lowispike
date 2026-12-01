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
