'use strict';
/* 10 Dec 2026 (owner message 13: "the companion needs to be more active you shouldn't fall asleep ... it should be flying off ...
   being active bringing me things"): a seeded simulation of her in the camera, 15 frames a second for 120 seconds, for every sign,
   looked after or not, day or night, far or a close selfie, silent or talking. She never sleeps, never sits still for long, fetches
   something regularly, escalates when ignored and keeps off your face and the page's buttons. */
const test = require('node:test'), assert = require('node:assert');
const C = require('../companion-cam-core.js');
const lcg = s => () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };

function person(o) {
  o = o || {}; const lm = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0.1 }));
  const cx = o.cx || 0.5, cy = o.cy || 0.36, ear = o.ear || 0.12;
  lm[0] = { x: cx, y: cy + 0.02, visibility: 0.99 }; lm[7] = { x: cx + ear / 2, y: cy, visibility: 0.95 }; lm[8] = { x: cx - ear / 2, y: cy, visibility: 0.95 };
  lm[11] = { x: cx + 0.2, y: o.shY || 0.62, visibility: o.shV == null ? 0.9 : o.shV }; lm[12] = { x: cx - 0.2, y: o.shY || 0.62, visibility: 0.9 };
  return lm;
}
const W = 720, H = 1280, VIEW = { x0: 0, x1: W, y0: 0, y1: H };
const FAR = C.anchors(person(), W, H), CLOSE = C.anchors(person({ shV: 0.1, ear: 0.4, cy: 0.45 }), W, H);
/* the camera page's buttons in the video's pixels: the tool column top right and the words she heard above Record */
const AVOID = [{ x0: 610, y0: 0, x1: 720, y1: 430 }, { x0: 90, y0: 1020, x1: 630, y1: 1110 }];
const hot = s => ['fire', 'air'].includes(C.ELEMENT[s]);

function run(sign, care, rhythm, a, talk, seed) {
  const rnd = lcg(seed), P = C.persona(sign, { care, rhythm }), B = C.brain(P, rnd), dt = 1 / 15;
  const out = { sleep: 0, perchMax: 0, flyStarts: [], level3: Infinity, present: Infinity, faceHits: 0, avoidHits: 0, acts: new Set() };
  let perch = 0, prev = '', inAvoid = 0;
  for (let i = 0; i < 15 * 120; i++) {
    const t = i * dt;
    if (talk === 'non-stop' && i % Math.round(1.5 * 15) === 0) B.hear('camera');
    if (talk === 'on-off' && t % 8 < 6 && i % Math.round(1.5 * 15) === 0) B.hear('camera');
    const s = B.tick(dt, { a, w: W, h: H, view: VIEW, avoid: AVOID }), st = B.state();
    out.acts.add(s.act);
    if (s.act === 'sleep' || s.sleep > 0) out.sleep++;
    if (s.act === 'perch') { perch += dt; out.perchMax = Math.max(out.perchMax, perch); } else perch = 0;
    if (s.act === 'fly' && prev !== 'fly') out.flyStarts.push(t);
    if (st.esc + st.ign >= 3 && out.level3 === Infinity) out.level3 = t;
    if (st.esc >= 3 && out.present === Infinity) out.present = t;
    if (s.act === 'perch' && !s.hidden) {
      const f = a.face; if (Math.hypot((s.x - f.x) / (f.r * 1.05), (s.y - f.y) / (f.r * 1.3)) < 0.9) out.faceHits++;
      const inR = AVOID.some(R => s.x > R.x0 && s.x < R.x1 && s.y > R.y0 && s.y < R.y1); inAvoid = inR ? inAvoid + 1 : 0; if (inAvoid > 3) out.avoidHits++;
    }
    prev = s.act;
  }
  return out;
}
function maxGap(starts, end) { let g = 0, last = 0; for (const s of starts) { g = Math.max(g, s - last); last = s; } return Math.max(g, end - last); }

const CASES = [];
C.SIGNS.forEach((sign, si) => [0, 1].forEach(care => ['', 'night'].forEach(rhythm => [['far', FAR], ['close selfie', CLOSE]].forEach(([dist, a]) =>
  ['silent', 'non-stop', 'on-off'].forEach(talk => CASES.push({ sign, care, rhythm, dist, a, talk, seed: 1000 + si * 97 + care * 13 + (rhythm ? 7 : 0) + (dist === 'far' ? 0 : 3) + talk.length }))))));

test('awake: 288 simulated two-minute takes, not one frame asleep', () => {
  assert.strictEqual(CASES.length, 288);
  for (const c of CASES) { const r = run(c.sign, c.care, c.rhythm, c.a, c.talk, c.seed); assert.strictEqual(r.sleep, 0, c.sign + ' ' + c.talk + ' ' + c.dist); assert.ok(!r.acts.has('sleep')); }
});

test('awake: the longest rest is at most 3 s (fire, air) or 4 s (earth, water), also while you talk', () => {
  for (const c of CASES) {
    const r = run(c.sign, c.care, c.rhythm, c.a, c.talk, c.seed), cap = hot(c.sign) ? 3 : 4;
    assert.ok(r.perchMax <= cap, c.sign + ' care ' + c.care + ' ' + c.rhythm + ' ' + c.dist + ' ' + c.talk + ': rested ' + r.perchMax.toFixed(2) + ' s');
  }
});

test('awake: she fetches something at least every 45 s in silence and every 60 s when you talk with pauses', () => {
  for (const c of CASES) {
    if (c.talk === 'non-stop') continue;
    const r = run(c.sign, c.care, c.rhythm, c.a, c.talk, c.seed), lim = c.talk === 'silent' ? 45 : 60;
    assert.ok(r.flyStarts.length >= 2, c.sign + ' ' + c.talk + ': ' + r.flyStarts.length + ' fetches');
    assert.ok(maxGap(r.flyStarts, 120) <= lim, c.sign + ' ' + c.talk + ' ' + c.dist + ': gap ' + maxGap(r.flyStarts, 120).toFixed(1) + ' s');
  }
});

test('awake: ignored, the meter reaches tier 3 within 30 s in silence, and her present comes soon after', () => {
  for (const c of CASES.filter(x => x.talk === 'silent')) {
    const r = run(c.sign, c.care, c.rhythm, c.a, c.talk, c.seed);
    assert.ok(r.level3 <= 30, c.sign + ': tier 3 at ' + r.level3.toFixed(1) + ' s');
    assert.ok(r.present <= 50, c.sign + ' ' + c.dist + ': the present at ' + r.present.toFixed(1) + ' s');
  }
});

test('awake: hearing her name resets the meter with a happy spin', () => {
  const B = C.brain(C.persona('leo', { care: 0.5 }), lcg(4));
  for (let i = 0; i < 15 * 20; i++) B.tick(1 / 15, { a: FAR, w: W, h: H, view: VIEW });
  assert.ok(B.state().esc + B.state().ign >= 2);
  B.force('perch'); assert.strictEqual(B.hear('name'), 'spin');
  assert.strictEqual(B.state().ign, 0); assert.strictEqual(B.state().esc, 0); assert.strictEqual(B.state().act, 'show');
});

test('awake: never on your face nor under the page\'s buttons while she sits', () => {
  for (const c of CASES) {
    const r = run(c.sign, c.care, c.rhythm, c.a, c.talk, c.seed);
    assert.strictEqual(r.faceHits, 0, c.sign + ' ' + c.dist + ' ' + c.talk + ': on the face');
    assert.strictEqual(r.avoidHits, 0, c.sign + ' ' + c.dist + ' ' + c.talk + ': under a button');
  }
});

test('awake: an unknown sign is lively and neutral, not Pisces; force(\'sleep\') becomes a drift; ticks report velocity', () => {
  const p = C.persona('', { care: 0.5 }); assert.notStrictEqual(p.sign, 'pisces'); assert.strictEqual(p.glyph, ''); assert.strictEqual(C.energy('', 'en'), '');
  const B = C.brain(p, lcg(9)); B.force('sleep'); assert.strictEqual(B.state().act, 'drift');
  let moved = false; for (let i = 0; i < 60; i++) { const s = B.tick(1 / 15, { a: FAR, w: W, h: H, view: VIEW }); assert.ok(isFinite(s.vx) && isFinite(s.vy)); assert.ok(s.pulse > 0, 'she always breathes'); if (Math.abs(s.vx) + Math.abs(s.vy) > 0.01) moved = true; }
  assert.ok(moved);
});

test('awake: things she met in her world come first in her presents; Taurus snacks on a berry', () => {
  assert.deepStrictEqual(C.persona('leo', { things: ['shell'] }).items.slice(0, 2), ['shell', 'star']);
  const B = C.brain(C.persona('taurus', { care: 0.5 }), lcg(21)); let munch = false;
  for (let i = 0; i < 15 * 120; i++) { const s = B.tick(1 / 15, { a: FAR, w: W, h: H, view: VIEW }); if (s.munch && s.item === 'berry') munch = true; }
  assert.ok(munch, 'Taurus comes back with a berry and munches it');
});

test('awake: reduced motion: she perches, eyes open, never flies; now and then a present fades in beside her', () => {
  const B = C.brain(C.persona('aries'), lcg(3)); let gift = false;
  for (let i = 0; i < 15 * 60; i++) { const s = B.tick(1 / 15, { a: FAR, w: W, h: H, reduce: true }); assert.strictEqual(s.act, 'perch'); assert.strictEqual(s.sleep, 0); if (s.gift) gift = true; }
  assert.ok(gift);
});
