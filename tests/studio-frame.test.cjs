'use strict';
/* 13 Dec 2026 (Emmanuel: "The menu bar disappears when you go into the camera room"): the creator room opens inside the app,
   under the four-tab bar (studio-frame.js); the Studio's own way out closes the frame and never walks the app's history */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const F = R('studio-frame.js'), P1 = R('redesign-p1.js'), CSS = R('redesign-p1.css'), HTML = R('index.html'), CAM = R('studio/cam.js'), SH = R('studio/index.html');
test('loaded once, right after the bar', () => {
  const a = HTML.indexOf('<script src="redesign-p1.js'), b = HTML.indexOf('<script src="studio-frame.js');
  assert.ok(a > 0 && b > a); assert.strictEqual(HTML.split('<script src="studio-frame.js').length, 2);
});
test('the third tab opens the frame, the others close it, the bar marks the creator room', () => {
  assert.match(P1, /k === 'studio'\) \{ if \(W\.LowiStudioFrame && W\.LowiStudioFrame\.open\(\)\)/);
  assert.match(P1, /k === 'home' \|\| k === 'foryou'\) \{ H\.classList\.remove\('rd-p1-plus'\); stud\(false\);/);
  assert.match(P1, /k === 'widgets'\) \{ stud\(false\);/);
  assert.match(P1, /rd-studon'\) \? 'studio'/);
});
test('the camera may run in the frame, and stops when it closes', () => {
  assert.match(F, /allow', 'camera; microphone/);
  assert.match(F, /f\.src = 'about:blank'/);
  assert.match(F, /e\.origin !== location\.origin/);
  assert.match(F, /if \(!\/\\\/studio\\\/\/\.test\(p\)\) close\(\)/);
});
test('the bar stays over the frame; no extra round Back', () => {
  assert.match(CSS, /html\.rd-p1\.rd-studon #rdDock\{display:block!important;z-index:60\}/);
  assert.match(CSS, /#rdStudio\{position:fixed;inset:0;z-index:57/);
  assert.match(F, /data-rda', 'skip'/);
});
test('inside the app the Studio asks the app to close instead of leaving', () => {
  assert.match(CAM, /if \(W\.parent !== W\) \{ try \{ W\.parent\.postMessage\(\{ lowiStudio: 'close' \}, W\.location\.origin\); return; \}/);
  assert.match(SH, /if \(window\.parent !== window\) \{ e\.preventDefault\(\); try \{ window\.parent\.postMessage\(\{ lowiStudio: 'close' \}/);
});
test('loads in node without a DOM', () => { require('../studio-frame.js'); });
