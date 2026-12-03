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
const ACC = read('studio/accounts.js'), VM = read('studio/video-machine.js'), SP = read('studio/spoken.js'), IDX = read('studio/index.html');

function load(acc, sw) {
  const store = {'lowi.studio.accounts.v1': JSON.stringify({t: 1, cur: 'a1', list: [acc]})};
  const any = () => new Proxy(function () {}, {get: (_t, k) => k === Symbol.toPrimitive ? () => '' : any(), apply: () => any()});
  const win = {
    STUDIO: {esc: s => String(s).replace(/</g, '&lt;').replace(/"/g, '&quot;'), $: () => null, L: 'en', t: k => k, sw: () => sw, lists: () => [], render() {}, toast() {}},
    localStorage: {getItem: k => store[k] || null, setItem: (k, v) => { store[k] = v; }},
  };
  const ctx = {window: win, document: any(), localStorage: win.localStorage, setTimeout: () => 0, clearTimeout() {}, navigator: {}, location: {search: ''}, console};
  ctx.window.window = win; vm.createContext(ctx);
  try { vm.runInContext(ACC, ctx); } catch (e) { /* DOM wiring at the end needs a real page; the brain is defined before it */ }
  assert.ok(win.StudioAcc, 'StudioAcc is defined');
  return win.StudioAcc;
}

test('viral videos go to the AI as patterns: own viral first, then the strongest by views, never the raw transcript when a structure exists', () => {
  const sw = [
    {id: 'v1', views: 1000, hook: 'low', transcript: 'raw words one', strategy: ['open on a confession', 'twist'], why: 'it feels honest', onscreen: 'i stopped eating bread'},
    {id: 'v2', views: 900000, hook: 'big', transcript: 'raw words two'},
    {id: 'v3', views: 50000, hook: 'mid', strategy: ['list three things'], onscreen: 'three things nobody says'}];
  const A = load({id: 'a1', inspo: ['v1', 'v2', 'v3'], myViral: [{link: 'https://tiktok.com/x', onscreen: 'my own hit', hook: 'mine'}], styles: [{id: 's1', name: 'Me', text: 'I lost 55 kg.'}], styleId: 's1'}, sw);
  const ex = A.examplesOf(null, sw, 30, 400, 200);
  assert.strictEqual(JSON.stringify(ex.map(e => e.hook)), JSON.stringify(['mine', 'big', 'mid', 'low']));
  assert.match(ex[3].text, /^\[structure\] open on a confession → twist \[why it worked\] it feels honest$/);
  assert.ok(!ex[3].text.includes('raw words one'), 'the structure replaces the transcript');
  assert.strictEqual(ex[1].text, 'raw words two', 'no structure yet: the transcript, as before');
  assert.strictEqual(ex[3].screen, 'i stopped eating bread');
  assert.strictEqual(A.examplesOf(null, sw, 2).length, 2, 'capped');
});

test('pockets: one topic per generation, in turn by default; picked, or all at once', () => {
  const A = load({id: 'a1', inspo: [], styles: [{id: 's1', name: 'Me', text: 'Who I am.'}], styleId: 's1'}, []);
  A.styleSave({id: 's1', name: 'Me', text: 'Who I am.', pockets: '- food\nloneliness\n\n• being ambitious'});
  assert.strictEqual(JSON.stringify(A.pockets()), JSON.stringify(['food', 'loneliness', 'being ambitious']));
  const b1 = A.brief(); assert.match(b1, /^TOPIC FOR THIS BATCH: food\n/); assert.strictEqual(A.lastPk(), 'food'); assert.match(b1, /Who I am\./);
  assert.match(A.brief(), /^TOPIC FOR THIS BATCH: loneliness/);
  assert.match(A.brief(), /^TOPIC FOR THIS BATCH: being ambitious/);
  assert.match(A.brief(), /^TOPIC FOR THIS BATCH: food/, 'wraps around');
  A.pocketUse('loneliness'); assert.match(A.brief(), /^TOPIC FOR THIS BATCH: loneliness/); assert.match(A.brief(), /^TOPIC FOR THIS BATCH: loneliness/);
  A.pocketUse('*'); assert.strictEqual(A.brief(), 'Who I am.', 'All = the whole style, as before'); assert.strictEqual(A.lastPk(), '');
  assert.match(A.brief('food'), /^TOPIC FOR THIS BATCH: food/, 'a part rewritten alone keeps its own pocket');
  assert.match(A.pocketRow('data-vm'), /data-vm="pk" data-id="\*" aria-pressed="true"/);
});

test('wins: saved texts come back as taste, same pocket first, never more than the bio holds', () => {
  const A = load({id: 'a1', inspo: [], styles: [{id: 's1', name: 'Me', text: 'x'.repeat(4000), pockets: ['food', 'loneliness']}], styleId: 's1'}, []);
  A.win('saved about loneliness', 'spoken', 'loneliness'); A.win('saved about food', 'clip', 'food'); A.win('saved about food', 'clip', 'food');
  const b = A.brief('food');
  assert.ok(b.length <= 3000, 'fits the server\'s 3000 characters: ' + b.length);
  assert.match(b, /Texts I already made and kept[^\n]*\n- saved about food\n- saved about loneliness$/);
  assert.strictEqual(b.split('saved about food').length, 2, 'no duplicates');
  for (let i = 0; i < 40; i++) A.win('t' + i, 'clip', '');
  assert.ok(A.brief('').length <= 3000);
});

test('Clip and Spoken both write through the brain and record what you save', () => {
  assert.match(VM, /function brief\(\) \{ return W\.StudioAcc && StudioAcc\.brief \? StudioAcc\.brief\(\) : styleText\(\); \}/);
  assert.match(VM, /StudioAcc\.examplesOf\(null, src, 120, 500, 260\)/  /* 2 Dec 2026: 120, so they take turns (pickEx sends 20) */);
  assert.match(VM, /function markUsed\(idxs\)[^\n]*StudioAcc\.win\(c\.text, 'clip', c\.pk\)/);
  assert.match(VM, /StudioAcc\.pocketRow\('data-vm'\)/); assert.match(VM, /if \(k === 'pk'\)/);
  assert.match(SP, /var ex = pickEx\(learnEx\(\)\), bio = W\.StudioAcc\.brief \? W\.StudioAcc\.brief\(pk0\)/);
  assert.match(SP, /W\.StudioAcc\.examplesOf\(A, \(S\.sw\(\) \|\| \[\]\)\.filter/);
  assert.match(SP, /function markDone\(\) \{[^\n]*won\(x\)/);
  assert.match(SP, /StudioAcc\.pocketRow\('data-sp'\)/); assert.match(SP, /if \(k === 'pk'\)/);
  assert.match(IDX, /id="f_os"/, 'the Swipe file keeps a video\'s text on screen');
  assert.match(IDX, /onscreen: v\('f_os'\)/);
  assert.match(IDX, /function osOf\(u\) \{ return ai\(\{action: 'words', link: u\}\)/);
});
