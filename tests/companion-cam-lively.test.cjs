'use strict';
/* 10 Dec 2026 (owner message 13: "the companion needs to be more active ... it should be flying off ... being active, bringing me
   things"; browser walk of the Studio camera with a fake camera and a stand-in speech recognizer). What the walk showed and these pin:
   a gap between two speech results is not a pause (no big move starts and stops in 0.3 s), she still slips away for a present when
   you never pause, her escalation goes round (glance, beg, present, showpiece, then the glance again) with free moves between, she
   sometimes comes back to your other shoulder, she barely grows in a close selfie, and the page never shows an empty sign button,
   hears often enough, and says "Misty" only on the owner's phone. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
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
const FETCH = ['fly', 'away', 'back', 'hold', 'keep'];

test('lively: talking non-stop (results every 1.5 s), no big move starts in the gaps; only shoulder moves and quiet fetches', () => {
  for (const sign of C.SIGNS) {
    const B = C.brain(C.persona(sign, { care: 0.5 }), lcg(sign.length * 31)), starts = [];
    let prev = 'perch';
    for (let i = 0; i < 15 * 90; i++) {
      if (i % Math.round(1.5 * 15) === 0) B.hear('camera');
      const s = B.tick(1 / 15, { a: FAR, w: W, h: H, view: VIEW });
      if (s.act !== prev) starts.push(s.act); prev = s.act;
    }
    const bad = starts.filter(a => a !== 'perch' && C.SHOULDER.indexOf(a) < 0 && FETCH.indexOf(a) < 0);
    assert.deepStrictEqual(bad, [], sign + ': a big move started between two words');
    assert.ok(starts.filter(a => C.SHOULDER.indexOf(a) >= 0).length >= 8, sign + ': she keeps moving on your shoulder while you talk');
  }
});

test('lively: if you never pause she still slips away and brings something, and keeps it by your shoulder', () => {
  for (const sign of C.SIGNS) {
    const B = C.brain(C.persona(sign, { care: 0.5 }), lcg(7 + sign.length));
    let firstFly = -1, maxOut = 0;
    for (let i = 0; i < 15 * 90; i++) {
      if (i % 10 === 0) B.hear('camera');
      const s = B.tick(1 / 15, { a: FAR, w: W, h: H, view: VIEW }), st = B.state();
      if (s.act === 'fly' && firstFly < 0) firstFly = i / 15;
      if (s.act === 'hold') assert.strictEqual(st.small, 1, sign + ': a quiet fetch while you talk');
      if (s.act === 'hold' && st.t > 0.8) { const other = FAR.other.x * 0.85 + FAR.face.x * 0.15; maxOut = Math.max(maxOut, Math.min(Math.abs(s.x - FAR.sh.x), Math.abs(s.x - other)) / FAR.face.r); }   /* from the shoulder she sits on */
    }
    assert.ok(firstFly > 0 && firstFly <= 50, sign + ': first fetch at ' + firstFly.toFixed(1) + ' s');
    assert.ok(maxOut < 0.9, sign + ': the present stays by your shoulder (' + maxOut.toFixed(2) + ' face radii out)');
  }
});

test('lively: a real pause (talk stops) lets the saved big move start within 2.5 s', () => {
  const B = C.brain(C.persona('leo', { care: 0.5 }), lcg(5));
  for (let i = 0; i < 15 * 12; i++) { if (i % 10 === 0) B.hear('camera'); B.tick(1 / 15, { a: FAR, w: W, h: H, view: VIEW }); }
  if (!B.state().pending) B.hear('camera');
  let fired = -1;
  for (let i = 0; i < 15 * 6 && fired < 0; i++) { const s = B.tick(1 / 15, { a: FAR, w: W, h: H, view: VIEW }); if (s.act !== 'perch' && C.SHOULDER.indexOf(s.act) < 0) fired = i / 15; }
  assert.ok(fired >= 0 && fired <= 2.5, 'the big move came ' + fired + ' s into the pause');
});

test('lively: ignored, she goes round the tiers (glance, beg, present, showpiece, glance ...) with free moves between', () => {
  for (const sign of ['leo', 'taurus', 'gemini', 'scorpio']) {
    const B = C.brain(C.persona(sign, { care: 0.5 }), lcg(11)), escs = [], acts = new Set();
    let last = 0;
    for (let i = 0; i < 15 * 150; i++) { const s = B.tick(1 / 15, { a: FAR, w: W, h: H, view: VIEW }), e = B.state().esc; acts.add(s.act); if (e !== last) { escs.push(e); last = e; } }
    const i4 = escs.indexOf(4);
    assert.ok(i4 >= 0, sign + ': reaches the showpiece (' + escs + ')');
    assert.strictEqual(escs[i4 + 1], 1, sign + ': after the showpiece the round starts again at the glance (' + escs + ')');
    assert.ok(acts.size >= 7, sign + ': not a loop of two moves (' + [...acts] + ')');
  }
});

test('lively: sometimes she comes back to your other shoulder, never across your face', () => {
  let both = 0;
  for (const sign of ['gemini', 'virgo', 'sagittarius', 'pisces', 'leo', 'cancer']) {
    for (const a of [FAR, CLOSE]) {
      const B = C.brain(C.persona(sign, { care: 0.6 }), lcg(3 + sign.length)), sides = new Set();
      for (let i = 0; i < 15 * 150; i++) {
        const s = B.tick(1 / 15, { a, w: W, h: H, view: VIEW });
        if (s.act === 'perch') { sides.add(s.x > a.face.x ? 1 : -1); assert.ok(Math.hypot((s.x - a.face.x) / (a.face.r * 1.05), (s.y - a.face.y) / (a.face.r * 1.3)) >= 0.9, sign + ': perched on the face'); }
      }
      if (sides.size === 2) both++;
    }
  }
  assert.ok(both >= 4, 'she uses both shoulders in most takes (' + both + ' of 12)');
});

test('lively: in a close selfie she barely grows (peek, show, present), so she never swells over your face', () => {
  for (const sign of C.SIGNS) {
    const B = C.brain(C.persona(sign, { care: 0.5 }), lcg(17)), base = C.sizeFor(CLOSE.face.r, W);
    let max = 0; for (let i = 0; i < 15 * 120; i++) { const s = B.tick(1 / 15, { a: CLOSE, w: W, h: H, view: VIEW }); if (!s.hidden) max = Math.max(max, s.size / base); }
    assert.ok(max <= 1.31, sign + ': grew to ' + max.toFixed(2) + 'x');
  }
});

test('lively: the camera page hides the sign button for an unknown sign, hears often enough, and says "Misty" only on the owner\'s phone', () => {
  const js = fs.readFileSync(path.join(__dirname, '..', 'companion-cam.js'), 'utf8');
  assert.match(js, /signBtn\.hidden = !\(H && H\.want\) \|\| !C\.GLYPH\[who\.sign\]/, 'no empty round sign button');
  const thr = +(js.match(/now - lastHear > (\d+)/) || [])[1];
  assert.ok(thr > 0 && thr < 1200, 'the page tells her about speech more often than her 1.2 s of listening lasts (' + thr + ' ms)');
  assert.ok(!/\|\| 'Misty'/.test(js) && !/name = 'Misty'; \}/.test(js), 'no plain "Misty" fallback');
  assert.match(js, /get\('lowispike\.mine\.misty'\) === '1' \? 'Misty' : 'Lumi'/, 'Misty only with the owner flag');
  assert.match(js, /I\.name && I\.name\(\)/, 'the name given in the app comes first');
  assert.ok(!/sleep: s\.sleep/.test(js) && /sleep: 0, eye/.test(js), 'her body is never told to sleep');
  assert.ok(!/H\.mir \? -1 : 1\) \* s\.vx/.test(js), 'she faces where she goes in the video\'s own pixels (the page mirrors her canvas as a whole)');
  assert.match(js, /Math\.max\(-0\.7, Math\.min\(0\.7, \(s\.vx \|\| 0\) \* 0\.25\)\)/, 'her arms trail by a clamped velocity, as in the world');
});
