'use strict';
/* 2 Dec 2026, Eman: "Every time I click on new text, I'm reading a few of them that are old. It should detect that it already used that.
   Some of the ones that I saved are in there ... I'm not sure if it's actually extracting it from the playlist or from the swipe file ...
   some sort of transparent preview mechanism". ✨ New texts and ↻ never bring back a text you have (also liked / saved / replaced ones),
   and show what they really used. */
/* changed 10 Dec 2026 (owner message 13: one Studio screen, see DECISIONS.md "10 Dec 2026: the Studio is one screen"): spoken.js no longer
   writes texts (its nk/mkK/same/seen/known/pickEx are gone with the old ✨ New texts and Built from panel). One writer for Talking and
   B-roll: the phone sends what you have (studio/live-core.js payloadOf: avoid, liked, pool), the server drops near-repeats
   (supabase/functions/studio-ai/write.ts problems(): "repeat", read here, never changed), and the Live window shows what was really
   used (live-core liveReduce). The same promises are pinned where they are kept today. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { edgeSource } = require('./lib-edge-source.cjs');
const R = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const LC = require('../studio/live-core.js');
const HOME = R('studio/home.js'), ACC = R('studio/accounts.js'), WRITE = R('supabase/functions/studio-ai/write.ts');
const S = {}; vm.runInNewContext(edgeSource('supabase/functions/studio-ai/write.ts') + '\nOUT.problems=problems;OUT.overlap=overlap;', { OUT: S, Set });
const dup = (x, y) => S.problems(y, { have: [x] }).includes('repeat');

test('the same text, or nearly the same, is caught', () => {
  assert.ok(dup('I stopped eating sugar and my cravings disappeared.', 'I stopped eating sugar and my cravings disappeared'));
  assert.ok(dup('I STOPPED eating sugar, and my cravings disappeared!', 'i stopped eating sugar and my cravings disappeared'), 'case and punctuation');
  assert.ok(dup('Nobody tells you that discipline is just boring repetition.', 'Nobody tells you discipline is just boring repetition'), 'one word less');
  assert.ok(dup('Ich esse seit 3 Monaten keinen Zucker mehr.', 'Ich esse seit 3 Monaten keinen Zucker mehr und es fühlt sich gut an.'), 'one inside the other');
  assert.ok(dup('Café über alles heute', 'Cafe uber alles heute'), 'accents');
  assert.strictEqual(LC.nk('Café über ALLES!'), LC.nk('cafe uber alles'), 'the phone folds case, accents and punctuation the same way');
});

test('different texts pass', () => {
  assert.ok(!dup('I stopped eating sugar and my cravings disappeared.', 'My friends think I am boring because I order salad at parties.'));
  assert.ok(!dup('Discipline is boring today.', 'Motivation is loud today.'));
  assert.ok(!S.problems('walking after dinner changed my mornings', { have: [] }).includes('repeat'), 'nothing to compare: never a repeat');
  assert.strictEqual(S.overlap('', 'anything at all'), 0, 'empty is never a match');
});

test('everything you have is checked: Talking texts and replaced ones go in avoid, liked in liked, saved never', () => {
  assert.match(HOME, /avoid: talkTexts\(\)\.map\(function \(x\) \{ return x\.text; \}\)\.concat\(avoidOf\(a\)\)/, 'the cards on the list now, then the replaced ones');
  assert.match(HOME, /function avoidOf\(a\) \{ return \(a\.vmSeen \|\| \[\]\)\.slice\(0, 40\); \}/);
  const a = { liked: [{ t: 'I love this one' }, 'and this one'], wins: ['A text I saved for later'], vmSeen: ['an old text that was replaced'] };
  const p = LC.payloadOf({ kind: 'spoken', account: a, avoid: ['the card on the list', 'THE card on the list!'].concat(a.vmSeen), n: 6 });
  assert.deepStrictEqual(p.liked, ['I love this one', 'and this one'], '♥ texts only');
  assert.deepStrictEqual(p.avoid, ['the card on the list', 'an old text that was replaced'], 'near-doubles folded once');
  assert.doesNotMatch(JSON.stringify(p), /saved for later/, 'saved texts are never sent');
  assert.match(WRITE, /have: have\.concat\(good, x\.avoid \|\| \[\]\)/, 'the server checks every new text against avoid, the batch and what you have');
});

test('nothing old is put back: the first text of a run replaces the cards with no recording, and the old words are remembered', () => {
  /* changed 10 Dec 2026 (review of owner message 13): right after an account switch the new account's recordings may not be read yet
     (known = StudioSpoken.loaded(id)); then nothing is dropped */
  assert.match(HOME, /l\.forEach\(function \(x\) \{ if \(!known \|\| \(sp0 && sp0\.takes\(x\.id\)\)\) keep\.push\(x\); else if \(x\.text\) W\.StudioAcc\.seen\(x\.text\); \}\);/);
  assert.match(HOME, /if \(j >= 0 && !\(W\.StudioSpoken && W\.StudioSpoken\.takes\(l\[j\]\.id\)\)\) \{ if \(l\[j\]\.text\) W\.StudioAcc\.seen\(l\[j\]\.text\); l\[j\] = nx; \}/, '↻ on one card remembers the old text too');
  assert.match(ACC, /a\.vmSeen = a\.vmSeen\.slice\(0, 200\);/, 'the memory is capped at 200');
  const many = Array.from({ length: 90 }, (_, i) => 'old text number ' + i);
  assert.strictEqual(LC.payloadOf({ kind: 'spoken', avoid: many }).avoid.length, 60, 'at most 60 are sent');
});

test('the Live window shows what was really used', () => {
  let s = LC.blank();
  s = LC.liveReduce(s, { type: 'step', data: { seq: 1, id: 'read', state: 'ok', p: { n: 14 }, say: '' } }, 'en');
  s = LC.liveReduce(s, { type: 'example', data: { seq: 2, i: 1, id: 'V1', who: '@creator_a', views: 2100000, pattern: 'reframe', beats: ['hook', 'payoff'] } }, 'en');
  const read = s.steps.filter((x) => x.id === 'read')[0];
  assert.match(read.title, /14/, 'how many examples it read');
  assert.strictEqual(read.kids.length, 1); assert.match(read.kids[0].text, /^#1 @creator_a · 2\.1M/);
  assert.deepStrictEqual(s.ex.V1, { who: '@creator_a', views: 2100000, pattern: 'reframe', beats: ['hook', 'payoff'] }, 'kept for "Why this text"');
  const pool = LC.poolOf({}, [{ id: 'x', hook: 'a hook', views: 5 }], 'spoken');
  assert.strictEqual(LC.payloadOf({ kind: 'spoken', pool: pool }).pool.length, 1, 'the pool sent is the pool shown');
});

test('the examples: own videos first, then pins, then by real views, at most 60, never twice', () => {
  const swipe = Array.from({ length: 80 }, (_, i) => ({ id: 'v' + i, hook: 'hook ' + i, transcript: 'said ' + i, views: i * 10 }));
  swipe.push({ id: 'dup', hook: 'hook 79', transcript: 'said 79', views: 1 });
  const pool = LC.poolOf({ myViral: [{ id: 'm1', hook: 'my own one', views: 3 }], inspo: ['v2'] }, swipe, 'spoken');
  assert.strictEqual(pool.length, 60);
  assert.deepStrictEqual(pool.slice(0, 4).map((e) => e.id), ['m1', 'v2', 'v79', 'v78']);
  assert.ok(pool[0].own && pool[1].inspo);
  assert.ok(!pool.some((e) => e.id === 'dup'), 'the same words under another id come once');
  assert.deepStrictEqual(LC.poolOf({}, swipe.slice(0, 12), 'spoken').length, 12, 'small sources go whole');
});
