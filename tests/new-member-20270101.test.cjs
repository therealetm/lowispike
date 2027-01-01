'use strict';
/* 1 Jan 2027: the owner walked through the app as a new member. What tripped them up stays fixed. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('the rules are agreed to where the account is made, in the same words as the rules page', () => {
  const od = R('one-door.js'), cm = R('community-rooms-ui.js');
  assert.match(od, /\{c\}Community rules\{y\}/); assert.match(od, /\{c\}Community-Regeln\{y\}/); assert.match(od, /\{c\}Normas de la comunidad\{y\}/);
  assert.match(od, /data-od="rules" aria-expanded="false"/); assert.match(od, /a === 'rules'/);
  const list = [1, 2, 3, 4, 5].map(n => new Function('return ' + new RegExp('rule' + n + ': (\\[.*\\]),').exec(od)[1])());
  list.forEach((r, i) => assert.ok(cm.includes('obR' + (i + 1) + ':[' + r.map(x => "'" + x + "'").join(',') + ']'), 'rule ' + (i + 1)));
});
test('closing "Add food" leaves no empty page over the Kitchen', () => {
  assert.match(R('fridge-kitchen.js'), /function shut\(\)[^\n]*sh\.hidden = true; sh\.innerHTML = ''; sh\.className = 'kg-sheet';/);
  assert.match(R('fridge-kitchen.css'), /\.kg-sheet\[hidden\] \{ display: none !important; \}/);
});
test('a food video made in a private tab is kept as bytes, and nobody is told their phone is full', () => {
  const s = R('studio/food-video.js');
  assert.match(s, /return put\(out\)\.then\(function \(r\) \{ return r \|\| bytes\(out\)\.then\(put/);
  assert.match(s, /\.then\(blobs\)/);
  assert.doesNotMatch(R('studio/food-video-core.js'), /too full|kein Platz|lleno/);
  const src = s.slice(s.indexOf('function isBlob'), s.indexOf('function files(id)')), F = new Function(src + ';return {bytes, blobs, isBlob};')();
  return F.bytes({ video: new Blob(['abc'], { type: 'video/mp4' }), n: 3 }).then(async o => {
    assert.ok(o.video.__b instanceof ArrayBuffer); const b = F.blobs(o); assert.equal(b.n, 3); assert.equal(b.video.type, 'video/mp4'); assert.equal(await b.video.text(), 'abc');
  });
});
test('no blue block behind the tab bar on Studio pages, and no empty grey tile without a photo', () => {
  assert.match(R('redesign-p1.css'), /rd-studon:not\(\.rd-studcam\) #rdStudio\{background:var\(--gr,#050505\)\}/);
  assert.match(R('studio/me.js'), /' is-none"'/);
});
