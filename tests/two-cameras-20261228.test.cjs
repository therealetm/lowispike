/* 28 Dec 2026 (owner: "people are not noticing that there are two different cameras ... the camera in the companion is ... scan product ...
   the camera in the community is log a meal"): both cameras say what they are for, in one look, in EN/DE/ES; and the For You bar. */
'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const P1 = R('redesign-p1.js'), CHAT = R('community-chat.js'), CSS = R('norm.css'), SHEET = R('cam-sheet.js');

test('Home: the camera is a button that says Scan product in three languages, with the barcode sign', () => {
  assert.match(P1, /L\('Scan product', 'Produkt scannen', 'Escanear producto'\)/);
  assert.match(P1, /class="rd-i rd-cam" data-rd="cam" data-w="1">' \+ IC\.scan \+ '<span class="cw-t" aria-hidden="true"><\/span>/);
  assert.match(P1, /cam: L\('Scan product'/, 'VoiceOver hears the same words');
});
test('a tap on Scan product opens the barcode reader itself, not the meal photo; the sheet is only the fallback', () => {
  const calls = [], doc = { documentElement: { lang: 'en', classList: { add() { }, remove() { } } }, readyState: 'complete', addEventListener() { }, getElementById: () => null };
  let click = null;
  const W = { LowiDex: { scan: m => calls.push(m) }, LowiFoodAI: { analyse() { } }, addEventListener: (k, f) => { if (k === 'click') click = f; } };
  new Function('window', 'document', 'localStorage', 'location', 'navigator', SHEET)(W, doc, { getItem: () => null, setItem() { } }, { search: '' }, {});
  let stopped = 0; click({ target: { closest: s => (s === '#rdDock [data-rd="cam"]' ? {} : null) }, preventDefault() { }, stopImmediatePropagation() { stopped++; } });
  assert.deepEqual(calls, ['live']); assert.equal(stopped, 1); assert.equal(W.LowiCamSheet.isOpen(), false);
});
test('Community: the camera says Log a meal in the room, and gives the field its room while you write', () => {
  assert.match(CHAT, /camWord:\['Log a\\u00a0meal','Mahlzeit eintragen','Registrar comida'\]/);
  const src = CHAT.slice(CHAT.indexOf('function camWords(){'), CHAT.indexOf('function photoBar('));
  const btn = { setAttribute(k, v) { this[k] = v; } }, inp = { value: '' }, D = { activeElement: null, getElementById: id => (id === 'cmPhoto' ? btn : inp) };
  const run = o => { const s = Object.assign({ scope: 'u1', threadOpen: true, sel: '', pendingPhoto: null, value: '', focus: false }, o); inp.value = s.value; D.activeElement = s.focus ? inp : null; new Function('D', 'scope', 'threadOpen', 'sel', 'pendingPhoto', src + ';camWords();')(D, s.scope, s.threadOpen, s.sel, s.pendingPhoto); return btn['data-w']; };
  assert.equal(run({}), '1');
  for (const o of [{ value: 'Hi' }, { focus: true }, { sel: 'u2' }, { pendingPhoto: {} }, { scope: '' }]) assert.equal(run(o), '', JSON.stringify(o));
  assert.match(CHAT, /camWords\(\);const ds=draftState\(\)/, 'typing updates it without a repaint');
  assert.match(CHAT, /for\(const k of \['focusin','focusout'\]\)/);
});
test('both have the same look: the accent, dark words, 40 high like the other buttons; two short lines where the phone is narrow', () => {
  const r = CSS.slice(CSS.indexOf('the two cameras'), CSS.indexOf('the widget room (Settings'));
  assert.match(r, /#cmPhoto\[data-w="1"\],[^{]*\.rd-cam\[data-w="1"\]\{[^}]*background:var\(--nm-accent\)!important;color:var\(--nm-primary\)!important/);
  assert.match(r, /@media \(max-width:599px\)\{[^{]*\[lang\^=de\],\[lang\^=es\][^{]*\{font-size:12\.5px;line-height:14px;white-space:normal;width:min-content\}/);
  assert.match(r, /@media \(max-width:374px\)/);
});
test("Home's field says the longest words that fit, so nothing is cut off", () => {
  const src = P1.slice(P1.indexOf('let pen = null;'), P1.indexOf('    function label() {'));
  const fits = (w, words) => new Function('W', 'D', 'el', 'words', src + ';return fits(el, words);')({ getComputedStyle: () => ({ paddingLeft: '10px', paddingRight: '0px' }) }, { createElement: () => ({ getContext: () => ({ measureText: t => ({ width: t.length * 8 }) }) }) }, { clientWidth: w }, words);
  const words = ['Talk to Sunny Leaf', 'Talk to me', 'Talk'];
  assert.equal(fits(200, words), words[0]); assert.equal(fits(114, words), words[1]); assert.equal(fits(60, words), words[2]); assert.equal(fits(20, words), words[2]);
  assert.equal(fits(0, words), words[0], 'hidden: no guess');
});
test('For You: the bar says what it does in three languages', () => {
  const C = require('../share-in-core.js');
  assert.deepEqual(['en', 'de', 'es'].map(l => C.t('pasteBar', l)), ['Paste a video link', 'Video-Link einfügen', 'Pegar enlace de vídeo']);
  assert.match(R('share-in.js'), /IC\.paste \+ '<span>' \+ esc\(t\('pasteBar'\)\)/);
});
