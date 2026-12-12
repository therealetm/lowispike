'use strict';
/* 2 Dec 2026, Eman: "Everything you do on Spoken, I want that also on B-roll ... put the transparent thingy in there and the mechanism.
   Cuz I feel like the B-roll section repeats itself also too often". B-roll's ✨ New texts, ↻, New text in For You and ✨ in the editor
   never bring back a text you have, and show what they really used (Spoken's panel). */
/* changed 10 Dec 2026 (owner message 13: one Studio screen, see DECISIONS.md "10 Dec 2026: the Studio is one screen"): video-machine.js is the
   B-roll engine only; its own writer (nk/mkK/same/known/pickEx, Built from, For You, the editor ✨) is gone. One Write on the one screen:
   the phone sends the texts now on the parts first and the replaced ones after (studio/live-core.js payloadOf), the server drops
   near-repeats (supabase/functions/studio-ai/write.ts problems(), read here, never changed), a part keeps its text when nothing good
   enough came ("kept"), and the Live window shows what was really used. The same promises are pinned where they are kept today. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { edgeSource } = require('./lib-edge-source.cjs');
const R = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const LC = require('../studio/live-core.js');
const VM = R('studio/video-machine.js'), HOME = R('studio/home.js'), HTML = R('studio/index.html');
const S = {}; vm.runInNewContext(edgeSource('supabase/functions/studio-ai/write.ts') + '\nOUT.problems=problems;', { OUT: S, Set });
const dup = (x, y) => S.problems(y, { have: [x] }).includes('repeat');

test('the same text, or nearly the same, is caught', () => {
  assert.ok(dup('I stopped eating sugar and my cravings disappeared.', 'I stopped eating sugar and my cravings disappeared'));
  assert.ok(dup('I STOPPED eating sugar, and my cravings disappeared!', 'i stopped eating sugar and my cravings disappeared'));
  assert.ok(dup('Nobody tells you that discipline is just boring repetition.', 'Nobody tells you discipline is just boring repetition'));
  assert.ok(dup('Ich esse seit 3 Monaten keinen Zucker mehr.', 'Ich esse seit 3 Monaten keinen Zucker mehr und es fühlt sich gut an.'));
  assert.ok(dup('POV: you stopped eating sugar', 'pov you stopped eating sugar!'), 'a short hook copied is still a copy');
});

test('short hooks with the same pattern are not repeats, and both stay in the list the phone sends', () => {
  assert.ok(!dup('POV: your friends order pizza', 'POV: your mom cooks rice'));
  assert.ok(!dup('Me after one salad:', 'Me after one week of walking:'));
  const p = LC.payloadOf({ kind: 'broll', avoid: ['POV: you stopped eating sugar', 'POV: you stopped eating bread', 'pov you stopped eating sugar!', ''] });
  assert.deepStrictEqual(p.avoid, ['POV: you stopped eating sugar', 'POV: you stopped eating bread'], 'only true doubles fold, empty ones drop');
});

test('everything you have is checked, and nothing old is put back', () => {
  const p = LC.payloadOf({ kind: 'broll', targets: [{ id: 'r1:0', sec: 7, text: 'the text on part one' }, { id: 'r1:1', sec: 7, text: '' }],
    avoid: ['a text replaced last week', 'THE TEXT ON PART ONE'], account: { liked: ['a liked one'], wins: ['a saved one'] } });
  assert.deepStrictEqual(p.avoid, ['the text on part one', 'a text replaced last week'], 'the texts on the parts first, then the replaced ones');
  assert.deepStrictEqual(p.liked, ['a liked one']); assert.doesNotMatch(JSON.stringify(p), /a saved one/);
  assert.match(VM, /var old = String\(c\.text \|\| ''\)\.trim\(\); if \(old && old !== text\.trim\(\)\) seen\(old\);/, 'a replaced text is remembered');
  assert.match(VM, /old\.forEach\(function \(x\) \{ if \(x\) seen\(x\); \}\);/, 'a re-cut clears the texts and remembers them');
  /* changed 10 Dec 2026 (integration of studio-engine and studio-ui): each run also avoids the texts on the roll's other parts, so two
     parts never get the same words (the browser walk found run 2 of a 13-part Write repeating a part of run 1) */
  assert.match(HOME, /avoid: avoidFor\(a, WAIT\.idx\), lang: a\.lang, rollId: QUEUE\.rid/);
  assert.match(HOME, /function avoidFor\(a, skip\) \{ return othersOf\(skip\)\.concat\(avoidOf\(a\)\); \}/);
  assert.match(HOME, /if \(!m\) return; var i = \+m\[2\];/, 'a text lands only on the part it was written for');
  let s = LC.liveReduce(LC.blank(), { type: 'step', data: { id: 'kept', state: 'warn', p: { parts: ['r1:1', 'r1:2'] }, say: '' } }, 'en');
  assert.match(s.steps[0].title, /^2 parts kept their text/, 'a part with no good new text keeps its own');
  for (const k of ['kept', 'fix', 'fixOk']) assert.strictEqual((LC.STEPS[k] || []).length, 3, k + ' in English, German and Spanish');
  for (const k of ['doneRow', 'doneStop']) assert.strictEqual((LC.WORDS[k] || []).length, 3, k + ' in English, German and Spanish');
});

test('the Live window sits on the one screen and shows what was really used', () => {
  let s = LC.blank();
  s = LC.liveReduce(s, { type: 'step', data: { id: 'read', state: 'ok', p: { n: 14 } } }, 'en');
  s = LC.liveReduce(s, { type: 'example', data: { i: 2, id: 'V2', who: '@creator_b', views: 870000, pattern: 'confession', beats: ['hook', 'setup', 'payoff'] } }, 'en');
  s = LC.liveReduce(s, { type: 'text', data: { target: 'r1:0', slot: 1, text: 'new words', donor: { id: 'V2' }, pattern: 'confession', point: 'p' } }, 'en');
  assert.strictEqual(s.ready, 1); assert.strictEqual(s.tiles['r1:0'].why.pattern, 'confession', '"Why this text" knows the example it followed');
  assert.match(s.steps[0].kids[0].text, /^#2 @creator_b · 870K/);
  /* changed 10 Dec 2026 (a thought line shows once): live-core.js v=2 */
  /* updated 10 Dec 2026 (Studio phase 6, camera-first screen): video-machine v31, live-core v3 */ assert.match(HTML, /<script src="video-machine\.js\?v=31"><\/script>\s*<script src="live-core\.js\?v=3"><\/script>\s*<script src="live\.js\?v=1"><\/script>/);
});

test('examples: the B-roll pool puts videos with text on screen first, by real views, at most 60', () => {
  const swipe = Array.from({ length: 50 }, (_, i) => ({ id: 's' + i, onscreen: 'screen text ' + i, views: i }))
    .concat(Array.from({ length: 30 }, (_, i) => ({ id: 't' + i, hook: 'only said ' + i, views: 1000 + i })));
  const pool = LC.poolOf({}, swipe, 'broll');
  assert.strictEqual(pool.length, 60);
  assert.deepStrictEqual(pool.slice(0, 2).map((e) => e.id), ['s49', 's48'], 'the matching format first');
  assert.ok(pool.slice(0, 50).every((e) => e.fmt === 'text')); assert.strictEqual(pool[50].id, 't29');
  assert.strictEqual(LC.payloadOf({ kind: 'broll', pool: pool.concat(pool) }).pool.length, 60);
});
