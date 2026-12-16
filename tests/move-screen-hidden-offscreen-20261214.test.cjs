'use strict';
/* 14 Dec 2026: found by an accessibility walk (not reported by a user). After the widget room gives the Workout Lab (#mv-screen) back,
   the page sits slid off the right edge (translateX(100%)) but stayed visible to VoiceOver and the Tab key on every tab
   (in Community, Tab walked into "Back", "Start my day", "Mirror mode" ...). Slid away it is now also visibility:hidden, after the slide. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const H = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

test('the slid-away Workout Lab is hidden from VoiceOver and the Tab key, after its slide', () => {
  const rule = '#mv-screen:not(.on):not(.tabmode){visibility:hidden;transition:transform .32s cubic-bezier(.2,.8,.2,1),visibility 0s linear .32s}';
  assert.ok(H.includes(rule));
  const base = H.match(/#mv-screen\{position:absolute;inset:0;[^}]*transform:translateX\(100%\);transition:transform \.32s cubic-bezier\(\.2,\.8,\.2,1\)/);
  assert.ok(base, 'same slide as the base rule, so the hide waits for it');
  assert.ok(H.indexOf(rule) > H.indexOf('#mv-screen.on{transform:none}'), 'right after the open rule');
});

test('shown states are untouched: open (.on) and the iPad tab (.tabmode)', () => {
  assert.ok(H.includes('#mv-screen.on{transform:none}'));
  assert.ok(H.includes('#mv-screen.tabmode{position:absolute;inset:0;transform:none;transition:none;'));
  assert.ok(!/#mv-screen(\.on|\.tabmode)[^{]*\{[^}]*visibility:hidden/.test(H), 'no hide on a shown state');
  const W = fs.readFileSync(path.join(__dirname, '..', 'redesign-ward.js'), 'utf8');
  assert.match(W, /function moveOpen\(\) \{[\s\S]{0,300}s\.classList\.add\('on'\)/, 'the widget room still opens it with .on');
});
