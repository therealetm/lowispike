// 10 Dec 2026 (owner: the Creator Studio crashes when opening): the part pictures are read by ONE hidden <video> at a time,
// and that video lets go of the B-roll when it is done, so redraws during the read cannot pile up readers on an iPhone.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'studio', 'video-machine.js'), 'utf8');
const body = src.slice(src.indexOf('function frames()'), src.indexOf('function drawPart('));
test('frames() starts no second reader while one is busy', () => {
  assert.match(body, /if \(FR\.busy\) return;/);
  assert.ok(body.indexOf('if (FR.busy) return;') < body.indexOf("createElement('video')"));
});
test('the reader releases its video when done, on error and after a timeout', () => {
  assert.match(body, /removeAttribute\('src'\)/);
  assert.match(body, /v\.onerror = done/);
  assert.match(body, /setTimeout\(done, \d+\)/);
});
