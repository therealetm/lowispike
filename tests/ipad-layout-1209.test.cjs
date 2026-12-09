'use strict';
/* 9 Dec 2026 (Emmanuel: "when I open the workout lab and the iPad, it looks wrong. A lot of things on the iPad actually looks
   wrong ... Even the chat, feed, For You page, profile"). All fixes live in wide-layout.css, so phones never see them
   (tests/wide-layout.test.cjs checks every rule there is scoped to data-lay tablet or desktop). */
const test = require('node:test'), assert = require('node:assert');
const fs = require('fs'), path = require('path');
const css = fs.readFileSync(path.join(__dirname, '..', 'wide-layout.css'), 'utf8');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

test('no 248 px reserve for a sidebar that no longer exists', () => {
  assert.match(html, /html\[data-lay=desktop\]\{--side:248px/, 'the old reserve this overrides');
  assert.match(css, /html\.spirit-app\[data-lay=desktop\]\{--side:0px\}/);
});

test('Workout Lab: a centred column upright, two columns on its side', () => {
  assert.match(css, /#mv-screen\.gym>\.stack\{max-width:640px!important;[^}]*margin-left:auto!important;margin-right:auto!important/);
  assert.match(css, /\[data-orient=land\] #mv-screen\.gym>\.stack\{max-width:1040px!important\}/);
  assert.match(css, /\[data-orient=land\] #mv-screen\.gym \.gy\{column-count:2/);
  assert.match(css, /\[data-orient=land\] #mv-screen\.gym \.gy>\.gy-tap\{break-before:column/);
});

test('Chat: tab row, room and writing field share the centre (beats community-tg.css margin:0)', () => {
  assert.match(css, /#cmPaneChat\[data-spirit-chat\]>\.cp-room,/);
  assert.match(css, /body #tab-foryou #cmPaneChat#cmPaneChat\[data-room\] \.cp-room\.cg-room#cpRoom,/);
});
