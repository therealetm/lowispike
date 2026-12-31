'use strict';
/* 31 Dec 2026 (DECISIONS.md "The Studio asks one thing at a time, and never says that it told the assistant"). Fixture people only. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..'), R = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), C = require('../studio/connect-core.js'), RC = require('../studio/remix-core.js');
const HO = R('studio/handoff.js'), SH = R('studio/ai-shelf.js'), RX = R('studio/remix.js'), LANGS = ['en', 'de', 'es'];
const ago = h => new Date(Date.now() - h * 36e5).toISOString();
function shelf(jobs, o = {}) {
  const store = o.guest ? {} : { 'lowi.auth': JSON.stringify({ user: { id: 'u1' } }) }, D = { hidden: false, addEventListener() { }, querySelector: () => ({}), body: { appendChild() { } }, createElement: () => ({ style: {}, setAttribute() { }, removeAttribute() { }, addEventListener() { }, load() { }, remove() { } }) };
  const W = { document: D, STUDIO: { L: o.L || 'en', esc: s => String(s) }, StudioConnectCore: C, localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } }, StudioConnect: { jobList: () => Promise.resolve({ ok: true, jobs }) }, StudioPages: { push() { }, get: () => null }, StudioHandoff: { open() { } } };
  W.parent = W; W.window = W; vm.runInNewContext(SH, { window: W, document: D, setTimeout: () => 0, clearTimeout() { }, setInterval: () => 0, clearInterval() { }, Date, JSON, Math, String, Array, Object, Promise, isFinite }); return W.StudioShelf;
}

test('the four steps follow the state the server knows, and "make" only after the assistant itself began', () => {
  const now = Date.now(), s = j => { const x = C.stepOf({ created_at: ago(1), ...j }, now); return x && [x.n, x.k, x.mine]; };
  assert.deepEqual(s({ state: 'queued' }), [1, 'give', true]);
  assert.deepEqual(s({ state: 'preview_ready' }), [2, 'look', true]);
  assert.deepEqual(s({ state: 'approved', approved_at: ago(.1) }), [3, 'tell', true]);
  const m = s({ state: 'working', started_at: ago(.05), seen_at: ago(.01), progress: { stage: 'images', at: ago(.01) } }); assert.equal(m[1], 'make'); assert.equal(m[2], false, 'nothing for the person to do');
  assert.equal(s({ state: 'official_ready' })[1], 'done');
  for (let n = 1; n <= 4; n++) assert.equal(new Set(C.TX['pa' + n]).size, 3);
});

test('no Studio file claims that the app told the assistant something', () => {
  const lie = /(Waiting for \{n\}|Wartet auf \{n\}|Esperando a \{n\}|sees it by itself|takes it by itself|takes it now|hoAutoOn|pvOkSoon|hpWait)/;
  for (const f of fs.readdirSync(path.join(ROOT, 'studio')).filter(x => x.endsWith('.js'))) assert.doesNotMatch(R('studio/' + f), lie, f);
  for (const k of ['hpNo', 'hoSub', 'pvOkS', 'rvRetryS', 'nxS_give', 'nxS_tell']) for (const l of LANGS) assert.ok(C.t(k, l, { n: 'Muse' }).length > 10 && !/[{}]/.test(C.t(k, l, { n: 'Muse' })), k + ' ' + l);
});

test('the next step: one card, what needs the person first, never old things, nothing for a guest', async () => {
  const j = (id, state, h, x) => ({ id, kind: 'talk_video', state, title: id, created_at: ago(h), files: [], ...x }), pv = { files: [{ name: 'preview.mp4', kind: 'video', of: 'preview', url: 'https://x.example/p' }], preview_at: ago(1) };
  let s = shelf([j('Soup', 'queued', 1), j('Bread', 'preview_ready', 3, pv)]); await s.load(true); let h = s.nextHTML();
  assert.match(h, /data-id="Bread"/); assert.equal((h.match(/<button/g) || []).length, 1, 'one button'); assert.match(h, /Step 2 of 4/); assert.ok(h.includes(C.t('nx_look', 'en', { n: 'Muse' })));
  s = shelf([j('Soup', 'queued', 1)], { L: 'de' }); await s.load(true); h = s.nextHTML(); assert.ok(h.includes(C.t('nx_give', 'de', { n: 'Muse' }))); assert.doesNotMatch(h, /st-spin|\{n\}/);
  s = shelf([j('Soup', 'queued', 200)]); await s.load(true); assert.equal(s.nextHTML(), '', 'eight days old: no nagging');
  s = shelf([j('Soup', 'queued', 1)], { guest: true }); await s.load(true); assert.equal(s.nextHTML(), '');
});

test('a frame that is nearly black is no picture; a bright one is', () => {
  const src = /function dark\(d\) \{[^\n]*\}/.exec(SH)[0], dark = new Function(src + 'return dark;')(), px = v => { const a = new Uint8ClampedArray(180 * 320 * 4); for (let i = 0; i < a.length; i += 4) { a[i] = a[i + 1] = a[i + 2] = v; a[i + 3] = 255; } return a; };
  assert.equal(dark(px(4)), true); assert.equal(dark(px(60)), false); assert.match(SH, /if \(dark\(px\)\) \{ if \(\+\+n < AT5\.length\)/, 'then it looks further into the video');
});

test('Make a video: three numbered steps, one button that names the next one, the rest folded', () => {
  for (const k of ['bSelf', 'bWrite', 'bWriteT', 'bNext', 'oMore', 'w1T', 'w1S', 'w1D', 'w2T', 'w2S', 'phSay']) assert.equal(new Set(RC.TX[k]).size, 3, k);
  assert.match(RX, /<details class="ho-more rx-more"><summary>/); assert.match(RX, /no\(3, hasSay\(\)\)/); assert.match(RX, /return pageYou\(\);/, 'Add your selfie opens the page for it');
});

test('a preview has two answers; translate and rewrite are done at once', () => {
  const p = HO.slice(HO.indexOf('function prevHTML('), HO.indexOf('function canLook(')); assert.ok(p.indexOf("btn('yes'") < p.indexOf("btn('wrong'") && p.indexOf("btn('wrong'") < p.indexOf('<details')); assert.equal((p.slice(0, p.indexOf('<details')).match(/btn\('/g) || []).length, 2);
  assert.match(HO, /if \(k === 'remix'\) return quick\(\{kind: 'remix'\}\);/); assert.match(HO, /esc\(t\('txBack'\)\)|P\.push\(TSID/, 'Back is Back');
});

test('right before a video only what it needs is asked, and a tapped place counts without a second tap', () => {
  const ME = R('studio/me.js');
  assert.match(ME, /pk: o\.place === true \? '' : 'kitchen'/, 'no place looks chosen before it is tapped');
  assert.match(ME, /if \(ST\.ask && !ME\.sample\) return o \+ '<\/section>';/, 'the own voice is not asked for here');
  assert.match(ME, /return keepPlace\(\)\.then\(function \(ok\) \{ if \(ok && ST\) finish\(\{alone: false\}\); \}\);/, 'Go on keeps the tapped place first');
  const src = ME.match(/function keepPlace\(\) \{[\s\S]*?\n  \}/)[0], C = require('../studio/connect-core.js'), run = (ST, ME2) => { const sent = []; new Function('ST', 'ME', 'C', 'newId', 'work', 'set', 'return (' + src + ')()')(ST, ME2, C, () => 'p-0a1b2c3d', (a, p) => p, o => { sent.push(o); return Promise.resolve(true); }); return sent; };
  for (const k of ['kitchen', 'car', 'living', 'gym', 'outside']) { const s = run({ askP: true, pk: k }, { places: [] }); assert.equal(s.length, 1); assert.equal(C.placesOf(s[0].places).length, 1, k + ' is a place the server takes'); assert.equal(s[0].place, 'p-0a1b2c3d'); }
  assert.equal(run({ askP: true, pk: '' }, { places: [] }).length, 0, 'nothing tapped, nothing stored'); assert.equal(run({ askP: true, pk: 'other' }, { places: [] }).length, 0); assert.equal(run({ askP: true, pk: 'car' }, { places: [{ id: 'x' }] }).length, 0, 'a saved place stays');
});
