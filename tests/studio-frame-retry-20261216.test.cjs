'use strict';
/* 16 Dec 2026: the Studio tab never keeps a page without the Studio in it (the host's error page during a short outage) */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'studio-frame.js'), 'utf8');
test('a loaded page without the Studio keeps the veil and asks again', () => {
  assert.match(src, /if \(!studioIn\(f\)\) \{ f\.classList\.add\('rdsf-wait'\); retry\(\); return; \}/);
  assert.match(src, /function studioIn\(f\) \{[^\n]*w\.STUDIO/);
});
test('retries back off from 2 s up to 30 s', () => {
  assert.match(src, /Math\.min\(30000, 2000 \* Math\.pow\(2, Math\.min\(tries, 4\)\)\)/);
});
test('opening the tab again asks again at once after an error page', () => {
  assert.match(src, /if \(tries && fr\) \{ tries = 0; clearTimeout\(again\); try \{ fr\.src = HUB; \}/);
});
test('the Studio page defines window.STUDIO, which the check looks for', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'studio', 'index.html'), 'utf8');
  assert.match(html, /window\.STUDIO = \{/);
});
