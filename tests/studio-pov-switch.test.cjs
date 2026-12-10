'use strict';
/* 3 Dec 2026, Emmanuel: "this thing where it says I, you, general, funny ... I should be able to turn it on and off, by the way, because
   sometimes I just want the same thing for everything, and not change into I, general, me, you". Point of view in Clip and Spoken
   settings: Mix (as before, default) or Same for all (one point of view and kind of text, the examples'). */
/* changed 10 Dec 2026 (owner message 13: one Studio screen, SPEC §5.11 "Point of view Mix / Same → from each donor and the DNA voice;
   'in I form' in the wish"): no switch any more. Each text keeps the point of view of the viral example it is built on; for one point of
   view for all, say it in the field ("all in I form"), which goes to the writer as the wish. The old povMix field stays on the account
   untouched, for a rollback. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const ACC = read('studio/accounts.js'), VM = read('studio/video-machine.js'), SP = read('studio/spoken.js'), IDX = read('studio/index.html'), HM = read('studio/home.js'), LV = read('studio/live.js');
const LC = require('../studio/live-core.js');

function load(acc) {
  const store = {'lowi.studio.accounts.v1': JSON.stringify({t: 1, cur: 'a1', list: [acc]})};
  const any = () => new Proxy(function () {}, {get: (_t, k) => k === Symbol.toPrimitive ? () => '' : any(), apply: () => any()});
  const win = {
    STUDIO: {esc: s => String(s).replace(/</g, '&lt;').replace(/"/g, '&quot;'), $: () => null, L: 'en', t: k => k, sw: () => [], lists: () => [], render() {}, toast() {}, hue: () => 0},
    localStorage: {getItem: k => store[k] || null, setItem: (k, v) => { store[k] = v; }},
  };
  const ctx = {window: win, document: any(), localStorage: win.localStorage, setTimeout: () => 0, clearTimeout() {}, navigator: {}, location: {search: ''}, console};
  ctx.window.window = win; vm.createContext(ctx);
  try { vm.runInContext(ACC, ctx); } catch (e) { }
  return {A: win.StudioAcc, store};
}

test('default is Mix, as before: the brief is unchanged and the row shows Mix on', () => {
  /* changed 10 Dec 2026 (owner message 13: one Studio screen ...): no row, no switch; About you is sent as written */
  const {A} = load({id: 'a1', inspo: [], styles: [{id: 's1', name: 'Me', text: 'Who I am.'}], styleId: 's1'});
  assert.ok(A && A.cur(), 'the account loads');
  assert.strictEqual(A.cur().about, 'Who I am.', 'the picked style became About you');
  assert.ok(!('mixOn' in A) && !('povRow' in A) && !('mixSet' in A), 'no point-of-view setting');
  assert.strictEqual(LC.payloadOf({account: A.cur()}).account.about, 'Who I am.', 'the brief is the text as written');
});

test('Same for all: the one-point-of-view rule leads the brief (before a topic), is saved on the account, and switches back', () => {
  /* changed 10 Dec 2026 (owner message 13: one Studio screen ...): one point of view for all is a wish typed in the field */
  const {A, store} = load({id: 'a1', inspo: [], povMix: false, styles: [{id: 's1', name: 'Me', text: 'Who I am.', pockets: ['food']}], styleId: 's1'});
  assert.strictEqual(A.cur().povMix, false, 'an old choice stays on the account for a rollback');
  assert.strictEqual(JSON.parse(store['lowi.studio.accounts.v1']).list[0].povMix, false);
  assert.strictEqual(LC.intentOf('all in I form'), 'write', 'a short wish writes');
  const p = LC.payloadOf({account: A.cur(), ask: 'all in I form', targets: [{id: 'r:0', sec: 7}]});
  assert.strictEqual(p.ask, 'all in I form'); assert.ok(!/ONE POINT OF VIEW/.test(JSON.stringify(p)), 'no hidden rule in front of About you');
  assert.match(HM, /write\(\{ask: intent === 'write' \? txt : '', paste: intent === 'remix' \? txt : ''\}\);/);
});

test('a long style still fits: the rule is never cut off', () => {
  /* changed 10 Dec 2026 (owner message 13: one Studio screen ...): a long About you is cut at 4000 characters for the writer (6000 for an older server) */
  const {A} = load({id: 'a1', inspo: [], styles: [{id: 's1', name: 'Me', text: 'x'.repeat(5000)}], styleId: 's1'});
  assert.strictEqual(A.cur().about.length, 4000, 'About you keeps 4000 characters');
  assert.strictEqual(LC.payloadOf({account: {about: 'x'.repeat(5000)}}).account.about.length, 4000);
  assert.match(LV, /var base = \{brief: String\(a\.about \|\| ''\)\.slice\(0, 6000\),/);
});

test('Clip: Same for all asks every part for the same style, hides the per-part badge, shows it in Built from; row + tap wired', () => {
  /* changed 10 Dec 2026 (owner message 13: one Studio screen ...): the engine has no point of view; an older server is asked for the same kind of text on every part (the example sets it) */
  assert.doesNotMatch(VM + HM, /mixOn\(|povOne|k === 'pov'/);
  assert.match(LV, /clips: \(o\.targets \|\| \[\]\)\.map\(function \(t\) \{ return \{sec: t\.sec > 21 \? 13 : t\.sec, style: 'same as every other text'\}; \}\)/);
});

test('Spoken: same row in its settings, same tap, Built from says it', () => {
  /* changed 10 Dec 2026 (owner message 13: one Studio screen ...): no row in Talking either; "Why this text" names the example's pattern */
  assert.doesNotMatch(SP, /povRow|mixSet|t\('povOne'\)/, 'no row and no label in use');
  assert.doesNotMatch(IDX, /\.vm-povn\{/);
  assert.match(HM, /pattern: C\.patternText\(y\.pattern, L\)/);
});
