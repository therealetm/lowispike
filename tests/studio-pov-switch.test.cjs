'use strict';
/* 3 Dec 2026, Emmanuel: "this thing where it says I, you, general, funny ... I should be able to turn it on and off, by the way, because
   sometimes I just want the same thing for everything, and not change into I, general, me, you". Point of view in Clip and Spoken
   settings: Mix (as before, default) or Same for all (one point of view and kind of text, the examples'). */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const ACC = read('studio/accounts.js'), VM = read('studio/video-machine.js'), SP = read('studio/spoken.js'), IDX = read('studio/index.html');

function load(acc) {
  const store = {'lowi.studio.accounts.v1': JSON.stringify({t: 1, cur: 'a1', list: [acc]})};
  const any = () => new Proxy(function () {}, {get: (_t, k) => k === Symbol.toPrimitive ? () => '' : any(), apply: () => any()});
  const win = {
    STUDIO: {esc: s => String(s).replace(/</g, '&lt;').replace(/"/g, '&quot;'), $: () => null, L: 'en', t: k => k, sw: () => [], lists: () => [], render() {}, toast() {}},
    localStorage: {getItem: k => store[k] || null, setItem: (k, v) => { store[k] = v; }},
  };
  const ctx = {window: win, document: any(), localStorage: win.localStorage, setTimeout: () => 0, clearTimeout() {}, navigator: {}, location: {search: ''}, console};
  ctx.window.window = win; vm.createContext(ctx);
  try { vm.runInContext(ACC, ctx); } catch (e) { }
  return {A: win.StudioAcc, store};
}

test('default is Mix, as before: the brief is unchanged and the row shows Mix on', () => {
  const {A} = load({id: 'a1', inspo: [], styles: [{id: 's1', name: 'Me', text: 'Who I am.'}], styleId: 's1'});
  assert.strictEqual(A.mixOn(), true);
  assert.strictEqual(A.brief(), 'Who I am.');
  const row = A.povRow('data-sp');
  assert.match(row, /data-sp="pov" data-id="mix" aria-pressed="true"/);
  assert.match(row, /data-sp="pov" data-id="one" aria-pressed="false"/);
  assert.match(row, /Point of view/);
});

test('Same for all: the one-point-of-view rule leads the brief (before a topic), is saved on the account, and switches back', () => {
  const {A, store} = load({id: 'a1', inspo: [], styles: [{id: 's1', name: 'Me', text: 'Who I am.', pockets: ['food']}], styleId: 's1'});
  A.mixSet(false);
  assert.strictEqual(A.mixOn(), false);
  assert.strictEqual(JSON.parse(store['lowi.studio.accounts.v1']).list[0].povMix, false, 'kept on the account (synced like the rest)');
  const b = A.brief();
  assert.match(b, /^ONE POINT OF VIEW FOR THE WHOLE BATCH:/);
  assert.match(b, /Never switch between "I", "you" and general statements/);
  assert.match(b, /TOPIC FOR THIS BATCH: food/);
  assert.ok(b.length <= 3000, 'fits what the AI reads of the brief');
  assert.match(A.povRow('data-vm'), /data-vm="pov" data-id="one" aria-pressed="true"/);
  A.mixSet(true);
  assert.strictEqual(A.mixOn(), true);
  assert.ok(!/ONE POINT OF VIEW/.test(A.brief()));
  assert.ok(!('povMix' in JSON.parse(store['lowi.studio.accounts.v1']).list[0]), 'Mix leaves no trace (old accounts read the same)');
});

test('a long style still fits: the rule is never cut off', () => {
  const {A} = load({id: 'a1', inspo: [], styles: [{id: 's1', name: 'Me', text: 'x'.repeat(5000)}], styleId: 's1'});
  A.mixSet(false);
  const b = A.brief();
  assert.match(b, /^ONE POINT OF VIEW/);
  assert.ok(b.length <= 3000);
});

test('Clip: Same for all asks every part for the same style, hides the per-part badge, shows it in Built from; row + tap wired', () => {
  assert.match(VM, /style: one \? 'same as every other text' : c\.style/);
  assert.match(VM, /var one = !mixOn\(\);/);
  assert.match(VM, /if \(g\.one\) stL \+= ' · ' \+ t\('povOne'\)/);
  /* changed 9 Dec 2026 (one profile, DECISIONS.md "9 Dec 2026: the Studio is one profile"): the profile tile shows the video, its seconds and Ready only; the editor's tile keeps the badge */ assert.strictEqual((VM.match(/mixOn\(\) \? '<em>'/g) || []).length, 1, 'the editor tile');
  assert.doesNotMatch(VM, /StudioAcc\.povRow\('data-vm'\)/, 'with examples every text keeps its example\'s point of view, so the row is gone from Texts and style');
  assert.match(VM, /k === 'pov'.*mixSet\(b\.dataset\.id !== 'one'\)/);
});

test('Spoken: same row in its settings, same tap, Built from says it', () => {
  assert.match(SP, /StudioAcc\.povRow\('data-sp'\)/);
  assert.match(SP, /k === 'pov'.*mixSet\(b\.dataset\.id !== 'one'\)/);
  assert.match(SP, /if \(g\.one\) stL \+= ' · ' \+ t\('povOne'\)/);
  assert.match(SP, /povOne: \['Same for all', 'Für alle gleich'/);
  assert.match(IDX, /\.vm-povn\{/);
});
