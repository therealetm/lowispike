'use strict';
/* 1 Jan 2027, the owner: "The live scanner ... is completely horrible. It still has the old designs, bugs, Ghost in the Shell, and it should be in the
   bento box style, aligned with our whole app." */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const css = R('scan-glass.css'), b = css.slice(css.indexOf('/* ===== bento:'));
test('the barcode scanner has its own solid ground; the world and the companion never show through it', () => {
  assert.match(R('realm-backdrop.js'), /!c\.classList\.contains\('b3-livebc'\) && !c\.classList\.contains\('b3-shop'\)/);
  assert.match(b, /\.b3-livebc \{ background: #050505 !important; \}/);
  assert.doesNotMatch(b, /backdrop-filter: blur/);
});
test('rounded squares, no pills and no circles', () => { assert.doesNotMatch(b, /border-radius: (999px|50%)/); });
test('one photo button at a time, and no video recorder on a barcode reader', () => {
  assert.match(b, /\.live:not\(\.held\):not\(\.snapped\) \.sj-photo/); assert.match(b, /\[data-st=livepause\] \.b3-cbox \.b3-cbtn\.ghost \{ display: none; \}/);
  assert.match(R('companion-cam-scan.js'), /cam\.classList\.contains\('b3-livebc'\)\) return;/);
});
test('typing the number: nothing lies on top of the check arrow', () => { assert.match(b, /\.sj-typing \.sg-xrow\.sg-xrow \{ display: none !important; \}/); });
