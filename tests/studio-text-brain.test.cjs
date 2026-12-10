'use strict';
/* 1 Dec 2026, Emmanuel: "the more I feed it, the more it learns and actually does these texts really, really good, so that the things
   that are generated have higher potential to go viral ... if you have a smarter way to connect this or a smarter workflow, then tell me,
   or just apply it". The text brain in studio/accounts.js, shared by Clip (studio/video-machine.js) and Spoken (studio/spoken.js):
   viral videos go to the AI as patterns (text on screen, hook, structure + why it worked), own viral first then by views; one pocket
   (topic / pain point) per generation, picked or in turn; the texts you save come back as your taste. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
/* changed 10 Dec 2026 (owner message 13: one Studio screen; smart texts come from the server's write engine): the brain moved out of
   accounts.js. The phone now builds one payload (studio/live-core.js poolOf + payloadOf) for both modes; the server studies structure,
   reads your niche and returns angles. The four tests below pin the same ideas on the new code: viral examples in order, angles instead of
   pockets, the ♥ as the only taste, and both modes writing through one call while Save feeds Your texts only. */
const ACC = read('studio/accounts.js'), VM = read('studio/video-machine.js'), SP = read('studio/spoken.js'), IDX = read('studio/index.html');
const C = require('../studio/live-core.js'), HOME = read('studio/home.js'), LIVE = read('studio/live.js');

test('viral videos go to the AI as examples: own viral first, then the pinned ones, then the strongest by views (the matching format first)', () => {
  const sw = [
    {id: 'v1', views: 1000, hook: 'low', transcript: 'raw words one', strategy: ['open on a confession', 'twist'], why: 'it feels honest', onscreen: 'i stopped eating bread'},
    {id: 'v2', views: 900000, hook: 'big', transcript: 'raw words two'},
    {id: 'v3', views: 50000, hook: 'mid', strategy: ['list three things'], onscreen: 'three things nobody says'},
    {id: 'v4', views: 70000, hook: 'pinned', onscreen: 'a pinned one'}];
  const a = {id: 'a1', inspo: ['v4'], myViral: [{link: 'https://tiktok.com/x', onscreen: 'my own hit', hook: 'mine'}]};
  const ex = C.poolOf(a, sw, 'broll');
  assert.deepStrictEqual(ex.map(e => e.hook), ['mine', 'pinned', 'mid', 'low', 'big']);   // On-screen text: videos with text on screen first
  assert.strictEqual(ex[0].own, true); assert.strictEqual(ex[1].inspo, true);
  assert.deepStrictEqual(C.poolOf(a, sw, 'spoken').map(e => e.hook), ['mine', 'pinned', 'big', 'mid', 'low']);   // Talking: by views
  assert.strictEqual(ex[3].screen, 'i stopped eating bread'); assert.deepStrictEqual(ex[3].strategy, ['open on a confession', 'twist']); assert.strictEqual(ex[3].why, 'it feels honest');
  assert.ok(ex[3].transcript.length <= 800 && ex.length <= 60);
});

test('angles instead of pockets: the niche the server reads (dna.angles) is kept on the account and sent with the next run; no pocket picker', () => {
  /* changed 10 Dec 2026 (review of owner message 13): the DNA's angles are NOT written back into account.angles any more: they changed
     the server's DNA key (engDnaKey hashes a.angles), so the DNA was made again on nearly every run and the niche drifted. Only what the
     person typed is sent; the DNA is shown (dnaView) unless the server only guessed it (fallback). */
  assert.doesNotMatch(HOME, /a\.angles = d\.angles/);
  assert.match(HOME, /if \(fin && fin\.dna && a && !fin\.dna\.fallback\) \{ var d = fin\.dna; a\.dnaView = /);
  const p = C.payloadOf({kind: 'broll', account: {id: 'a1', about: 'Who I am.', angles: ['food', 'loneliness', 'being ambitious']}, targets: [{id: 'r:0', sec: 7}]});
  assert.deepStrictEqual(p.account.angles, ['food', 'loneliness', 'being ambitious']); assert.strictEqual(p.account.about, 'Who I am.');
  assert.doesNotMatch(ACC, /function pocketRow|function brief\(|function examplesOf/); assert.doesNotMatch(VM + SP, /pocketRow\(/);
});

test('taste is the ♥ only: liked texts go out (at most 20), saved texts never; replaced texts go out as avoid (at most 60, no doubles)', () => {
  const a = {id: 'a1', liked: [{t: 'liked one', s: 'clip'}, 'liked two'], wins: [{t: 'saved one', s: 'clip'}]};
  const avoid = ['old text', 'old  text', 'Old text'].concat(Array.from({length: 80}, (_x, i) => 'old ' + i));
  const p = C.payloadOf({kind: 'spoken', n: 6, account: a, avoid});
  assert.deepStrictEqual(p.liked, ['liked one', 'liked two']); assert.ok(!JSON.stringify(p).includes('saved one'));
  assert.strictEqual(p.avoid.length, 60); assert.strictEqual(p.avoid.filter(x => /^old text$/i.test(x)).length, 1);
  assert.strictEqual(C.payloadOf({kind: 'spoken', account: {liked: Array.from({length: 30}, (_x, i) => 't' + i)}}).liked.length, 20);
});

test('On-screen text and Talking both write through one live.js call, and Save feeds Your texts only', () => {
  assert.match(LIVE, /var body = C\.payloadOf\(\{kind: o\.kind, targets: o\.targets, n: o\.n, ask: o\.ask, paste: o\.paste, account: o\.account, pool: o\.pool, avoid: o\.avoid/);
  assert.match(HOME, /LV\.run\(\{kind: 'spoken', n: talkN\(\)/); assert.match(HOME, /LV\.run\(\{kind: 'broll', targets: b/);
  assert.match(VM, /StudioAcc\.win\(c\.text, 'clip'\);   \/\* Your texts > Saved only: never the AI's taste \(10 Dec 2026\) \*\//);
  assert.match(SP, /function won\(x\) \{ if \(x && x\.text && W\.StudioAcc\.win\) W\.StudioAcc\.win\(x\.text, 'spoken', x\.pk\); \}/);
  assert.match(IDX, /id="f_os"/, 'the Swipe file keeps a video\'s text on screen');
  assert.match(IDX, /function osOf\(u\) \{ return ai\(\{action: 'words', link: u\}\)/);
});
