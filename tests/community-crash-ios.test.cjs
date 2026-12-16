'use strict';
/* 13 Dec 2026: after the norm release, opening Community crashed iPhone Safari ("A problem repeatedly occurred").
   Cause: every chat row got its own frosted-glass blur, a :has() match and up to 12 animated, filtered hearts.
   These guards keep the long chat list light: no blur, no :has() and few animated layers per row. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('norm.css: no :has() and no backdrop blur on chat rows', () => {
  const css = read('norm.css');
  assert.doesNotMatch(css, /:has\(/, 'no :has() selectors (re-matched for every row on iPhone)');
  const rows = css.split('}').filter(r => /#cmList \.cm-msg/.test(r));
  assert.ok(rows.length > 5, 'the text post rules are present');
  for (const r of rows) assert.doesNotMatch(r, /backdrop-filter:(?!none)/, 'a chat row never blurs what is behind it: ' + r.slice(0, 120));
  for (const r of rows) assert.doesNotMatch(r, /box-shadow:0 0 1\dpx/, 'no soft glow per row');
});

test('community-chat.js: text posts carry a class instead of a :has() match', () => {
  const js = read('community-chat.js');
  assert.match(js, /\(pb\?'':' cm-tpost'\)/);
  assert.match(js, /cp-local cm-tpost/);
  assert.match(js, /' cm-nometa'/);
});

test('floating hearts: at most 3 per post, no filter on each heart', () => {
  const js = read('community-chat.js');
  const n = +(js.match(/HEART_FLOAT=(\d+)/) || [])[1];
  assert.ok(n > 0 && n <= 3, 'HEART_FLOAT is 1..3, got ' + n);
  const post = read('chat-meal-post.css');
  const rule = post.match(/#cmPaneChat \.cm-hfloat i,#cmPaneChat \.cm-hburst\{[^}]*\}/)[0];
  assert.doesNotMatch(rule, /filter:/);
  const heart = post.match(/#cmPaneChat \.cm-rx \.cm-heart\{[^}]*\}/)[0];
  assert.doesNotMatch(heart, /backdrop-filter/);
});
