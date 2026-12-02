'use strict';
/* 2 Dec 2026, Eman: "Every time I click on new text, I'm reading a few of them that are old. It should detect that it already used that.
   Some of the ones that I saved are in there ... I'm not sure if it's actually extracting it from the playlist or from the swipe file ...
   some sort of transparent preview mechanism". ✨ New texts and ↻ never bring back a text you have (also liked / saved / replaced ones),
   and show what they really used. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const SP = fs.readFileSync(path.join(__dirname, '..', 'studio/spoken.js'), 'utf8');

const a = SP.indexOf('  function nk(s)'), b = SP.indexOf('  function seen(s)');
const F = new Function(SP.slice(a, b) + '\nreturn {mkK: mkK, same: same, nk: nk};')();
const dup = (x, y) => F.same(F.mkK(x), F.mkK(y));

test('the same text, or nearly the same, is caught', () => {
  assert.ok(dup('I stopped eating sugar and my cravings disappeared.', 'I stopped eating sugar and my cravings disappeared'));
  assert.ok(dup('I STOPPED eating sugar, and my cravings disappeared!', 'i stopped eating sugar and my cravings disappeared'), 'case and punctuation');
  assert.ok(dup('Nobody tells you that discipline is just boring repetition.', 'Nobody tells you discipline is just boring repetition'), 'one word less');
  assert.ok(dup('Ich esse seit 3 Monaten keinen Zucker mehr.', 'Ich esse seit 3 Monaten keinen Zucker mehr und es fühlt sich gut an.'), 'one inside the other');
  assert.ok(dup('Café über alles', 'Cafe uber alles'), 'accents');
});

test('different texts pass', () => {
  assert.ok(!dup('I stopped eating sugar and my cravings disappeared.', 'My friends think I am boring because I order salad at parties.'));
  assert.ok(!dup('Discipline is boring.', 'Motivation is loud.'));
  assert.ok(!dup('', 'anything'), 'empty is never a match');
});

test('everything you have is checked: Spoken texts, replaced ones, liked and saved', () => {
  assert.match(SP, /function known\(\) \{[^\n]*\n[^\n]*\(A\.liked \|\| \[\]\)[^\n]*\(A\.wins \|\| \[\]\)[^\n]*\n[^\n]*vis\(\)[^\n]*texts\(\)[^\n]*\(A\.spSeen \|\| \[\]\)/);
  assert.match(SP, /var k = idxOf\(id\); if \(k < 0\) return; seen\(l\[k\]\.text\);/, 'a replaced text is remembered');
  assert.match(SP, /seen\(x\.text\); var nx = mkText\(nt, GEN\.pk\)/, '↻ remembers the old text too');
  assert.match(SP, /A\.spSeen = A\.spSeen\.slice\(0, 400\)/);
  assert.match(SP, /if \(hk\.some\(function \(h\) \{ return same\(q, h\); \}\) \|\| gk\.some\(function \(h\) \{ return same\(q, h\); \}\)\) \{ GEN\.drop\+\+;/, 'checked against what you have and the rest of the batch');
  assert.match(SP, /n = Math\.min\(12, want \+ 3\)/, 'asks for a few extra');
  assert.match(SP, /if \(got\.length < want && calls < 2\) \{ srcPaint\(\); return round\(\); \}/, 'one more try, not endless');
  assert.match(SP, /var avoid = back\.concat\(got, have\)\.slice\(0, 40\);/, 'the AI is told the ones most likely to come back');
});

test('nothing old is put back: short batches keep the unticked and the rest keep their text', () => {
  assert.match(SP, /if \(made < n\) S\.toast\(made \? t\('fewNew', \{n: made, m: n - made\}\) : t\('noNew'\)\);/);
  assert.match(SP, /ids\.forEach\(function \(id\) \{ if \(!got\.length\) return;/, 'only ticked videos, and only while there are new texts');
  for (const k of ['stRead', 'stSkip', 'stWrite', 'stAgain', 'stTaste', 'built', 'srcEx', 'srcMade', 'srcDrop', 'srcTaste', 'srcNot', 'fewNew', 'noNew']) {
    const m = SP.match(new RegExp('\\b' + k + ": \\[('[^']*'), ('[^']*'), ('[^']*')\\]")); assert.ok(m, k + ' in English, German and Spanish');
  }
});

test('Built from shows what was really sent', () => {
  assert.match(SP, /ex: ex\.filter\(function \(e\) \{ return String\(e\.screen \|\| ''\)\.trim\(\) \|\| String\(e\.hook \|\| ''\)\.trim\(\); \}\)\.length/, 'only examples the server keeps (text on screen or hook) are counted');
  assert.match(SP, /taste: ti < 0 \? 0 : bio\.slice\(ti\)\.split\('\\n- '\)\.length - 1/, 'taste = the lines really in the brief');
  assert.match(SP, /spBar\(\) \+ srcHTML\(\) \+/);
  assert.match(SP, /A\.spLast = Object\.assign\(\{\}, GEN\)/, 'kept for next time');
  assert.match(SP, /\.sp-src\{[^}]*backdrop-filter:blur\(14px\)/, 'glass');
});

test('examples take turns when the source has more than 30', () => {
  const s = SP.slice(SP.indexOf('  function ownN()'), SP.indexOf('  function srcName()'));
  const A = {myViral: [], spRot: 0};
  const f = new Function('A', s + '\nreturn pickEx;')(A);
  const pool = Array.from({length: 50}, (_, i) => i);
  const one = f(pool), two = f(pool);
  assert.strictEqual(one.length, 30); assert.strictEqual(two.length, 30);
  assert.deepStrictEqual(one.slice(0, 3), [0, 1, 2]); assert.deepStrictEqual(two.slice(0, 3), [30, 31, 32]);
  assert.deepStrictEqual(f(pool.slice(0, 12)), pool.slice(0, 12), 'small sources go whole');
});
