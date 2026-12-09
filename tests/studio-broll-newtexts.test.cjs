'use strict';
/* 2 Dec 2026, Eman: "Everything you do on Spoken, I want that also on B-roll ... put the transparent thingy in there and the mechanism.
   Cuz I feel like the B-roll section repeats itself also too often". B-roll's ✨ New texts, ↻, New text in For You and ✨ in the editor
   never bring back a text you have, and show what they really used (Spoken's panel). */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const VM = fs.readFileSync(path.join(__dirname, '..', 'studio/video-machine.js'), 'utf8');
const HTML = fs.readFileSync(path.join(__dirname, '..', 'studio/index.html'), 'utf8');

const a = VM.indexOf('  function nk(s)'), b = VM.indexOf('  function seen(s)');
const F = new Function(VM.slice(a, b) + '\nreturn {mkK: mkK, same: same};')();
const dup = (x, y) => F.same(F.mkK(x), F.mkK(y));

test('the same text, or nearly the same, is caught', () => {
  assert.ok(dup('I stopped eating sugar and my cravings disappeared.', 'I stopped eating sugar and my cravings disappeared'));
  assert.ok(dup('I STOPPED eating sugar, and my cravings disappeared!', 'i stopped eating sugar and my cravings disappeared'));
  assert.ok(dup('Nobody tells you that discipline is just boring repetition.', 'Nobody tells you discipline is just boring repetition'));
  assert.ok(dup('Ich esse seit 3 Monaten keinen Zucker mehr.', 'Ich esse seit 3 Monaten keinen Zucker mehr und es fühlt sich gut an.'));
  assert.ok(dup('POV: you stopped eating sugar', 'pov you stopped eating sugar!'), 'a short hook copied is still a copy');
});

test('short hooks with the same pattern are not repeats', () => {
  assert.ok(!dup('POV: you stopped eating sugar', 'POV: you stopped eating bread'));
  assert.ok(!dup('POV: your friends order pizza', 'POV: your mom cooks rice'));
  assert.ok(!dup('Me after one salad:', 'Me after one week of walking:'));
  assert.ok(!dup('', 'anything'));
});

test('everything you have is checked, and nothing old is put back', () => {
  assert.match(VM, /function known\(\) \{[^\n]*\n[^\n]*\(a\.liked \|\| \[\]\)[^\n]*\(a\.wins \|\| \[\]\)[^\n]*\n[^\n]*st\.sess\.clips[^\n]*st\.cuts[^\n]*\n[^\n]*st\.used[^\n]*a\.vmSeen/);
  assert.match(VM, /a\.vmSeen = a\.vmSeen\.slice\(0, 400\)/);
  assert.match(VM, /if \(c\.text\) seen\(c\.text\); c\.text = x;/, 'a replaced text is remembered');
  assert.match(VM, /if \(!c \|\| !x\) return;/, 'a part with no new text keeps its own');
  /* changed 9 Dec 2026 (one profile, DECISIONS.md "9 Dec 2026: the Studio is one profile"): twelve texts a call, so a long B-roll needs more calls; still bounded */ assert.match(VM, /if \(need\.length && calls < Math\.ceil\(clips\.length \/ 12\) \+ 1\) \{ refresh\(\); return round\(\); \}/, 'bounded, not endless');
  assert.match(VM, /xn = Math\.max\(0, Math\.min\(3, 12 - req\.length\)\)/, 'a few extra');
  assert.match(VM, /if \(k === 'aione'\) \{[^\n]*return write\(\[c1\]/, 'the editor ✨ goes the same way');
  for (const k of ['stRead', 'stSkip', 'stWrite', 'stAgain', 'stTaste', 'built', 'srcEx', 'srcMade', 'srcDrop', 'srcTaste', 'srcNot', 'fewNew', 'noNew']) {
    assert.ok(new RegExp('\\b' + k + ": \\[('[^']*'), ('[^']*'), ('[^']*')\\]").test(VM), k + ' in English, German and Spanish');
  }
});

test('Built from sits under the buttons, in Spoken\'s look', () => {
  /* changed 9 Dec 2026 (one profile, DECISIONS.md "9 Dec 2026: the Studio is one profile"): Built from shows while texts are written and lives in ☰ > Texts and style otherwise */ assert.match(VM, /\(GEN && GEN\.live \? srcHTML\(\) : ''\) \+/); assert.match(VM, /\(GEN && GEN\.live \? '' : srcHTML\(\)\) \+/);
  assert.match(VM, /<details class="sp-src vm-src"/);
  assert.match(VM, /a\.vmLast = Object\.assign\(\{\}, GEN\)/);
  /* changed 10 Dec 2026 (the chat is the interface): v=24, so phones load the Clip screen that takes its place under the chat;
     v=25 the same day (a new person's first screen: the three steps and the chat's "＋ Add B-roll") */
  /* changed 9 Dec 2026 (companion camera): v=27, the Camera button on the profile */
  /* changed 9 Dec 2026 (one text writer): v=28, phones load the new payload (brief, taste, say, paste) */
  assert.match(HTML, /<script src="video-machine\.js\?v=28"><\/script>/);
});

test('examples take turns when the source has more than 20', () => {
  const s = VM.slice(VM.indexOf('  function ownN()'), VM.indexOf('  function srcName()'));
  const A = {myViral: [], vmRot: 0};
  const f = new Function('acc', s + '\nreturn pickEx;')(() => A);
  const pool = Array.from({length: 50}, (_, i) => i);
  const one = f(pool), two = f(pool);
  assert.strictEqual(one.length, 20); assert.deepStrictEqual(one.slice(0, 2), [0, 1]); assert.deepStrictEqual(two.slice(0, 2), [20, 21]);
  assert.deepStrictEqual(f(pool.slice(0, 12)), pool.slice(0, 12));
});
