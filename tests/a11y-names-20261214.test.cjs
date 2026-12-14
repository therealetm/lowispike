'use strict';
/* 14 Dec 2026: found by an axe-core accessibility check of the main screens (not reported by a user).
   The Studio's Swipe file tiles read as an empty "button" while a card's creator had not loaded, and
   the sleep hours buttons said "4 hours" while showing "4hours" (no space between the number and the word). */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const STUDIO = fs.readFileSync(path.join(ROOT, 'studio/index.html'), 'utf8');
const SLEEP = fs.readFileSync(path.join(ROOT, 'sleep-door.js'), 'utf8');

test('every Swipe file tile has a spoken name, with a fallback in all three languages', () => {
  const m = STUDIO.match(/function tileName\(x\) \{(.*?return t\('video'\); )\}/);
  assert.ok(m, 'tileName exists');
  assert.match(m[1], /\[x\.creator, x\.title, x\.hook\]/);
  assert.match(m[1], /t\('video'\)/);
  assert.match(STUDIO, /video: \['Video', 'Video', 'Vídeo'\]/);
  const tile = STUDIO.slice(STUDIO.indexOf('function tileHTML(x)'));
  assert.match(tile.slice(0, 400), /aria-label="' \+ esc\(tileName\(x\)/, 'tile label uses tileName');
  assert.match(STUDIO, /data-d="pltog" data-id="' \+ esc\(x\.id\) \+ '" aria-pressed="' \+ on \+ '" aria-label="' \+ esc\(tileName\(x\)\)/, 'playlist pick tiles are named too');
  /* tileName in a tiny sandbox */
  const t = k => ({ video: 'Video' })[k];
  const fn = new Function('t', 'return function tileName(x) {' + m[1] + '}')(t);
  assert.strictEqual(fn({ creator: '', title: '', hook: '' }), 'Video');
  assert.strictEqual(fn({ creator: '  ', hook: 'A hook' }), 'A hook');
  assert.strictEqual(fn({ creator: 'Ana @ana' }), 'Ana @ana');
});

test('the sleep hours buttons read the same words they show', () => {
  assert.match(SLEEP, /aria-label="' \+ h \+ ' ' \+ esc\(T\.hrs\) \+ '"><b>' \+ h \+ '<\/b> <small>' \+ esc\(T\.hrs\) \+ '<\/small><\/button>'/);
});
