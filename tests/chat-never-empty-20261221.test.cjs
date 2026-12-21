'use strict';
/* 21 Dec 2026 (owner's screenshot at 01:40): Community showed "Chat" lit over a blurred galaxy with no box to type in.
   In the redesign the Room has no tab, so a closed chat with no other section open must reopen the chat itself. */
const test = require('node:test'), assert = require('node:assert');
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'community-rooms-ui.js'), 'utf8');
const css = fs.readFileSync(path.join(__dirname, '..', 'redesign-p1.css'), 'utf8');

test('paint() reopens a closed chat when no section is open (redesign, not the My Store door)', () => {
  const i = src.indexOf('function paint(){');
  assert.ok(i > 0);
  const head = src.slice(i, i + 1200);
  assert.match(head, /if\(!chat&&!view&&pageActive\(\)&&D\.documentElement\.classList\.contains\('rd-p1'\)&&!D\.documentElement\.classList\.contains\('door-mystore'\)/);
  assert.match(head, /c\.thread\(true\)/);
  assert.match(head, /Date\.now\(\)-reopenAt>2000/, 'retries are spaced, no tight loop');
  assert.match(src, /let from='',wasOpen=false,roomTapAt=0,reopenAt=0;/);
});

test('the Room still has no tab of its own in the redesign (the reason for the guard)', () => {
  assert.match(css, /html\.rd-p1 \.rm-tabs \.rm-tab\[data-rm="room"\]/);
});
