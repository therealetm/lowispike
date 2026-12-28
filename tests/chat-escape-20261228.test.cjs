'use strict';
/* 28 Dec 2026: one Escape in the Community chat is one step. The chat went back and left the key unmarked, so section-nav.js went back
   a second time for the same key and the app was left (a computer, an iPad with a keyboard); and with the stats popup open the whole
   chat closed instead of the popup. The real handler is cut out of community-chat.js and run here. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const line = R('community-chat.js').split('\n').find(l => l.startsWith("D.addEventListener('keydown',e=>{if(e.key==='Escape'&&threadOpen&&active()"));

function run(o) {
  const did = []; let h = null; const stack = o.stack || [];
  const D = { addEventListener: (k, f) => { h = f; }, querySelector: () => null, documentElement: { classList: { contains: c => c === 'rm-room-open' } } };
  const W = { LowiRoomsUI: { back() { } }, LowiSections: { back: () => did.push('leave chat') }, LowiBackStack: { size: () => stack.length, back: () => did.push('close ' + stack.pop()) } };
  vm.runInNewContext(line, { D, W, threadOpen: true, active: () => true, escOver: !!o.over, thread: () => did.push('thread off'), refresh: () => { }, send: () => did.push('send') });
  const e = { key: 'Escape', target: {}, defaultPrevented: !!o.used, preventDefault() { this.defaultPrevented = true; } };
  const press = () => { const k = Object.assign({}, e); k.preventDefault = function () { this.defaultPrevented = true; }; h(k); return k; };
  return { did, press };
}

test('Escape in the chat goes back once and marks the key as used, so nothing else goes back for it', () => {
  assert.ok(line, 'the handler is there');
  const r = run({}), k = r.press();
  assert.deepEqual(r.did, ['leave chat']); assert.equal(k.defaultPrevented, true);
  /* the two that would act on the same key look at that mark */
  assert.match(R('section-nav.js'), /if \(!e\.isTrusted \|\| !s \|\| s\.e !== e \|\| e\.defaultPrevented\) return;/);
  assert.match(R('back-stack.js'), /!list\.length \|\| e\.defaultPrevented\) return;/);
});

test('with the stats popup open, Escape closes its inner page, then the popup, and only then the chat', () => {
  const r = run({ stack: ['chat-meal-pop', 'chat-food-fix'] });
  r.press(); assert.deepEqual(r.did, ['close chat-food-fix']);
  r.press(); r.press(); assert.deepEqual(r.did, ['close chat-food-fix', 'close chat-meal-pop', 'leave chat']);
});

test('a key something else already used, or one under an open sheet, does nothing in the chat', () => {
  for (const o of [{ used: true }, { over: true }]) { const r = run(o); r.press(); assert.deepEqual(r.did, []); }
});
