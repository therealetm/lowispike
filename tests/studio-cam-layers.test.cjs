/* 12 Dec 2026: studio/cam-layers.js, the registry of what a take can hold besides the camera picture (her, the holograms). The camera
   records its own picture untouched; a layer keeps a small track and draws itself again into every finished video. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const L = require('../studio/cam-layers.js');
const HTML = fs.readFileSync(path.join(__dirname, '..', 'studio', 'index.html'), 'utf8');

test('studio/index.html loads cam-layers.js before cam.js', () => {
  const a = HTML.indexOf('<script src="cam-layers.js?v='), c = HTML.indexOf('<script src="cam.js?v=');
  assert.ok(a > 0 && c > a);
});

test('crops: one upright 4:3 picture gives a full-height 9:16 and a full-width 16:9, whole even pixels', () => {
  const c = L.crops(1440, 1920);
  assert.deepStrictEqual(c.v, {x: 180, y: 0, w: 1080, h: 1920});
  assert.deepStrictEqual(c.h, {x: 0, y: 555, w: 1440, h: 810});
  /* the wide band moves with the creator's choice and stays inside the picture */
  assert.strictEqual(L.crops(1440, 1920, {hy: 0}).h.y, 0);
  assert.strictEqual(L.crops(1440, 1920, {hy: 1}).h.y, 1920 - 810);
  assert.strictEqual(L.crops(1440, 1920, {hy: 0.3}).h.y, Math.round(0.3 * 1920 - 405));
  /* a 16:9 camera held upright: the wide picture is only as wide as the vertical one (why the camera asks for 4:3) */
  const n = L.crops(1080, 1920);
  assert.strictEqual(n.v.w, 1080); assert.strictEqual(n.h.w, 1080); assert.strictEqual(n.h.h, 606);
  for (const k of ['v', 'h']) for (const q of ['x', 'y', 'w', 'h']) assert.strictEqual(L.crops(1437, 1915)[k][q] % 1, 0);
  assert.strictEqual(L.crops(1437, 1915).v.w % 2, 0); assert.strictEqual(L.crops(1437, 1915).h.h % 2, 0);
});

test('cover: the part of the camera picture a screen shows, centred', () => {
  const c = L.cover(1440, 1920, 390, 844);
  assert.ok(Math.abs(c.h - 1920) < 1e-6); assert.ok(Math.abs(c.w - 1920 * 390 / 844) < 1e-6); assert.ok(Math.abs(c.x - (1440 - c.w) / 2) < 1e-6); assert.strictEqual(c.y, 0);
  const w = L.cover(1440, 1920, 1600, 900);
  assert.strictEqual(w.w, 1440); assert.ok(Math.abs(w.h - 810) < 1e-6);
});

test('map: camera pixels to target pixels, mirrored for a selfie, and back', () => {
  const crop = {x: 180, y: 0, w: 1080, h: 1920};
  const M = L.map(1440, 1920, crop, 540, 960, false);
  assert.strictEqual(M.k, 0.5); assert.strictEqual(M.X(180), 0); assert.strictEqual(M.X(1260), 540); assert.strictEqual(M.Y(960), 480); assert.strictEqual(M.S(100), 50);
  assert.strictEqual(M.cx(M.X(700)), 700); assert.strictEqual(M.cy(M.Y(333)), 333);
  const S = L.map(1440, 1920, crop, 540, 960, true);
  assert.strictEqual(S.X(180), 540); assert.strictEqual(S.X(1260), 0); assert.strictEqual(S.cx(S.X(700)), 700);
  assert.ok(M.has(200, 10)); assert.ok(!M.has(100, 10)); assert.ok(M.has(100, 10, 100));
});

test('timeline: numbers glide between samples, words hold, the ends hold', () => {
  const tl = L.timeline(['x', 'act']);
  tl.push(0, [0, 'perch']); tl.push(1, [10, 'fly']); tl.push(2, [30, 'back']);
  assert.deepStrictEqual(L.at(tl.data, 0.5), {x: 5, act: 'perch'});
  assert.deepStrictEqual(L.at(tl.data, 1.5), {x: 20, act: 'fly'});
  assert.deepStrictEqual(L.at(tl.data, -3), {x: 0, act: 'perch'});
  assert.deepStrictEqual(L.at(tl.data, 99), {x: 30, act: 'back'});
  assert.strictEqual(L.at({k: ['x'], t: [], v: []}, 1), null);
  /* the data is plain JSON */
  assert.deepStrictEqual(JSON.parse(JSON.stringify(tl.data)), tl.data);
});

test('the registry: order, only layers that are on get a track, a layer that throws never stops the others', () => {
  L._reset();
  const seen = [];
  let aOn = true;
  L.add({id: 'b', order: 20, on: () => true, recStart: () => seen.push('b.start'), recStop: () => ({n: 2}), draw: (x, M, t, tr) => seen.push('b.draw' + tr.n + '@' + t)});
  L.add({id: 'a', order: 10, on: () => aOn, recStart: () => { throw new Error('boom'); }, recStop: () => ({n: 1}), draw: () => { throw new Error('boom'); }});
  L.add({id: 'c', order: 30, on: () => false, recStop: () => ({n: 3})});
  assert.deepStrictEqual(L.list().map(l => l.id), ['a', 'b', 'c']);
  const warn = console.warn; console.warn = () => {};
  try {
    L.recStart({});
    assert.deepStrictEqual(seen, ['b.start']);
    const tr = L.recStop();
    assert.deepStrictEqual(tr, {a: {n: 1}, b: {n: 2}});
    const x = {save() { seen.push('save'); }, restore() { seen.push('restore'); }};
    L.draw(x, {}, 1.5, tr);
    assert.deepStrictEqual(seen.slice(1), ['save', 'restore', 'save', 'b.draw2@1.5', 'restore']);
    aOn = false; assert.deepStrictEqual(L.recStop(), {b: {n: 2}});
  } finally { console.warn = warn; }
  assert.strictEqual(L.hasTrack({}), false); assert.strictEqual(L.hasTrack({b: {}}), true);
});

test('prepare: a layer that cannot get ready is left out of the videos, the others stay', async () => {
  L._reset();
  L.add({id: 'ok', on: () => true, prepare: () => Promise.resolve()});
  L.add({id: 'bad', on: () => true, prepare: () => Promise.reject(new Error('no model'))});
  L.add({id: 'sync', on: () => true});
  const warn = console.warn; console.warn = () => {};
  try { assert.deepStrictEqual(Object.keys(await L.prepare({ok: 1, bad: 2, sync: 3}, {})).sort(), ['ok', 'sync']); } finally { console.warn = warn; }
});

test('the 3D button: choosing one pick layer switches the other off', async () => {
  L._reset();
  const st = {pet: true, holo: false};
  L.add({id: 'pet', pick: {name: ['a', 'b', 'c']}, on: () => st.pet, set: v => { st.pet = v; }});
  L.add({id: 'holo', pick: {name: ['a', 'b', 'c']}, on: () => st.holo, set: v => new Promise(r => setTimeout(() => { st.holo = v; r(); }, 5))});
  L.add({id: 'text', on: () => true});
  assert.deepStrictEqual(L.picks().map(l => l.id), ['pet', 'holo']);
  assert.strictEqual(L.chosen(), 'pet');
  assert.strictEqual(await L.choose('holo'), 'holo'); assert.deepStrictEqual(st, {pet: false, holo: true});
  assert.strictEqual(await L.choose(''), ''); assert.deepStrictEqual(st, {pet: false, holo: false});
});

test('seek: nothing to wait for is null; a slow layer is waited for and a failing one never rejects', async () => {
  L._reset();
  L.add({id: 'still', on: () => true, draw() {}});
  assert.strictEqual(L.seek(1, {still: {}}), null);
  let got = 0;
  L.add({id: 'vid', on: () => true, seek: (t) => new Promise(r => setTimeout(() => { got = t; r(); }, 5))});
  L.add({id: 'bad', on: () => true, seek: () => Promise.reject(new Error('gone'))});
  const warn = console.warn; console.warn = () => {};
  try { const p = L.seek(2.5, {still: {}, vid: {}, bad: {}}); assert.ok(p && typeof p.then === 'function'); await p; assert.strictEqual(got, 2.5); } finally { console.warn = warn; }
  assert.strictEqual(L.seek(1, {still: {}}), null);
});
