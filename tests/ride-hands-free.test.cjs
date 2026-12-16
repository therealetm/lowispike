'use strict';
/* 9 Dec 2026, play without hands (Emmanuel: "my left arm is paralyzed ... control my companion ... with my eyes, or with my head, or
   with my hands not touching the screen ... Just a little tilt ... we can even set the sensitivity ... push my fingers forward ... tilt
   forward ... I squint"). ride-hands-free-core.js fed made-up landmarks; the page, the dot and the wiring by their source. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const C = require('../ride-hands-free-core.js');
const hf = read('ride-hands-free.js'), sr = read('stream-ride.js'), jh = read('jelly-home.js');
const DEG = Math.PI / 180;

/* a face as the camera sees it (not mirrored: the player's right eye is on the picture's left). roll: the player's tilt to their
   right (radians), scale: how big (1 = at rest), bow: how far the nose sank towards the chin, gaze: irises towards the player's right */
function face(o) {
    o = o || {}; const roll = o.roll || 0, k = o.scale || 1, cx = 0.5, cy = 0.45, lm = [];
    const put = (i, x, y) => { const a = -roll, X = x * k, Y = y * k; lm[i] = { x: cx + X * Math.cos(a) - Y * Math.sin(a), y: cy + X * Math.sin(a) + Y * Math.cos(a) }; };
    const F = C.F, g = (o.gaze || 0) * 0.012, lid = 0.012 * (1 - (o.narrow || 0));
    put(F.RO, -0.1, 0); put(F.RI, -0.04, 0); put(F.LI, 0.04, 0); put(F.LO, 0.1, 0);
    put(F.NOSE, 0, 0.07 + (o.bow || 0) * 0.16); put(F.CHIN, 0, 0.16);
    put(F.RUP, -0.07, -lid / 2); put(F.RDN, -0.07, lid / 2); put(F.LUP, 0.07, -lid / 2); put(F.LDN, 0.07, lid / 2);
    put(F.RIRIS, -0.07 - g, 0); put(F.LIRIS, 0.07 - g, 0);
    return lm;
}
/* a body: shoulders, and one raised hand at hx (picture x), its size k */
function body(o) {
    o = o || {}; const lm = []; for (let i = 0; i < 33; i++) lm[i] = { x: 0.5, y: 0.9, visibility: 0.1 };
    lm[11] = { x: 0.62, y: 0.6, visibility: 0.9 }; lm[12] = { x: 0.38, y: 0.6, visibility: 0.9 };   /* 11 = the player's left shoulder = the picture's right */
    if (o.hx != null) { const k = o.k || 1; lm[16] = { x: o.hx, y: 0.45, visibility: 0.9 }; lm[20] = { x: o.hx, y: 0.45 - 0.06 * k, visibility: 0.9 }; }
    return lm;
}
const run = (s, m, secs, fps) => { let o = null; const n = Math.round(secs * (fps || 30)); for (let i = 0; i < n; i++) o = s.step(typeof m === 'function' ? m(i / (fps || 30)) : m, 1 / (fps || 30)); return o; };
const headAt = o => C.read.head(face(o), 1);

test('the head: which way it tilts, how near it is, how far it bows', () => {
    const r = headAt({ roll: 10 * DEG }), l = headAt({ roll: -10 * DEG }), z = headAt({});
    assert.ok(Math.abs(r.a - 10 * DEG) < 1e-6 && Math.abs(l.a + 10 * DEG) < 1e-6 && Math.abs(z.a) < 1e-9, 'the player\'s right is +, in radians');
    assert.ok(headAt({ scale: 1.2 }).size > z.size * 1.19, 'leaning in makes the face bigger');
    assert.ok(headAt({ bow: 0.2 }).bow > z.bow + 0.15, 'bowing sinks the nose towards the chin');
    assert.ok(Math.abs(headAt({ roll: 0.3, bow: 0.2 }).bow - headAt({ bow: 0.2 }).bow) < 1e-6, 'measured along the face, so a tilt is not a bow');
    assert.ok(Math.abs(C.read.head(face({ roll: 10 * DEG }).map(p => p && { x: 0.5 + (p.x - 0.5) * 0.75, y: p.y }), 4 / 3).a - 10 * DEG) < 1e-6, 'a wide camera picture is taken into account');
    assert.strictEqual(C.read.head(null, 1), null); assert.strictEqual(C.read.head([], 1), null);
});

test('a small tilt is enough, a tiny one does nothing, and it is smooth', () => {
    const s = C.create({ mode: 'head', sens: 3 });
    assert.strictEqual(run(s, headAt({}), 0.4).ready, false, 'the first half second is "straight ahead"');
    assert.strictEqual(run(s, headAt({}), 0.3).ready, true);
    assert.strictEqual(run(s, headAt({ roll: 1.5 * DEG }), 1).x, 0, 'breathing: nothing');
    const one = s.step(headAt({ roll: 11 * DEG }), 1 / 30).x; assert.ok(one > 0 && one < 0.4, 'never a jump in one picture');
    assert.ok(run(s, headAt({ roll: 11 * DEG }), 1).x > 0.97, 'about 11 degrees is a full turn to the right');
    assert.ok(run(s, headAt({ roll: -6 * DEG }), 1).x < -0.3, 'and left');
    const back = run(s, headAt({}), 1).x; assert.strictEqual(back, 0, 'straight again: she stops turning');
});

test('the smoothing takes the same time whatever the camera\'s frame rate', () => {
    const at = fps => { const s = C.create({ mode: 'head' }); run(s, headAt({}), 1, fps); return run(s, headAt({ roll: 11 * DEG }), 0.2, fps).x; };
    assert.ok(Math.abs(at(30) - at(10)) < 0.03 && Math.abs(at(30) - at(60)) < 0.03, at(10) + ' ' + at(30) + ' ' + at(60));
});

test('sensitivity 1 to 5: the same small tilt steers more, the dead zone shrinks', () => {
    const xs = [1, 2, 3, 4, 5].map(n => C.shape(6 * DEG, 'head', n));
    for (let i = 1; i < 5; i++) assert.ok(xs[i] > xs[i - 1], xs.join(' '));
    assert.strictEqual(C.shape(3 * DEG, 'head', 1), 0); assert.ok(C.shape(3 * DEG, 'head', 5) > 0.1);
    assert.strictEqual(C.shape(40 * DEG, 'head', 1), 1); assert.strictEqual(C.shape(-40 * DEG, 'head', 5), -1);
    assert.strictEqual(C.sens(0), 3); assert.strictEqual(C.sens(9), 5); assert.strictEqual(C.sens('x'), 3);
    const s = C.create({ mode: 'head', sens: 1 }); run(s, headAt({}), 1); const lo = run(s, headAt({ roll: 6 * DEG }), 1).x; s.set({ sens: 5 });
    assert.ok(run(s, headAt({ roll: 6 * DEG }), 1).x > lo + 0.3, 'changed live, without starting over');
});

test('a phone held crooked, or a head that always leans, is "straight ahead"', () => {
    const s = C.create({ mode: 'head' }); run(s, headAt({ roll: 8 * DEG }), 1);
    assert.strictEqual(s.out().x, 0); assert.ok(run(s, headAt({ roll: 19 * DEG }), 1).x > 0.9);
    const d = C.create({ mode: 'head' }); run(d, headAt({}), 1); run(d, headAt({ roll: 1.5 * DEG }), 40);
    assert.ok(d.state().rest.a > 1.2 * DEG, 'held still, the rest follows slowly'); const r0 = d.state().rest.a; run(d, headAt({ roll: 10 * DEG }), 5);
    assert.strictEqual(d.state().rest.a, r0, 'never while you steer');
});

test('go fast with the head: lean in or bow, held for a moment; it lets go well below', () => {
    const s = C.create({ mode: 'head' }); run(s, headAt({}), 1);
    assert.strictEqual(run(s, headAt({ scale: 1.03 }), 1).go, false, 'a little nearer: no');
    assert.strictEqual(s.step(headAt({ scale: 1.12 }), 1 / 30).go, false, 'not in one picture');
    assert.strictEqual(run(s, headAt({ scale: 1.12 }), 0.4).go, true, 'leaning in');
    assert.strictEqual(run(s, headAt({ scale: 1.05 }), 0.5).go, true, 'no flicker at the edge');
    assert.strictEqual(run(s, headAt({ scale: 1.01 }), 0.3).go, false);
    assert.strictEqual(run(s, headAt({ bow: 0.1 }), 0.5).go, true, 'bowing the head works too');
    const t = C.create({ mode: 'head' }); run(t, headAt({}), 1);
    assert.strictEqual(run(t, headAt({ roll: 11 * DEG, scale: 1.12 }), 0.6).go && t.out().x > 0.9, true, 'steer and go fast together');
});

test('the eyes: left, right and narrowed, from the model\'s eye scores; a blink is not a squint', () => {
    const b = o => Object.assign({ eyeLookOutLeft: 0, eyeLookInLeft: 0, eyeLookOutRight: 0, eyeLookInRight: 0, eyeSquintLeft: 0.15, eyeSquintRight: 0.15, eyeBlinkLeft: 0.05, eyeBlinkRight: 0.05 }, o);
    const R = C.read.eyes(null, b({ eyeLookInLeft: 0.6, eyeLookOutRight: 0.5 }), 1), L = C.read.eyes(null, b({ eyeLookOutLeft: 0.6, eyeLookInRight: 0.5 }), 1);
    assert.ok(R.a > 0.5 && L.a < -0.5 && R.blend, 'the left eye looking in and the right eye looking out is the player\'s right');
    const s = C.create({ mode: 'eyes' }), rest = C.read.eyes(null, b({}), 1); run(s, rest, 1);
    assert.ok(run(s, R, 1.5).x > 0.9); assert.ok(run(s, L, 1.5).x < -0.9); assert.strictEqual(run(s, rest, 2).x, 0);
    assert.strictEqual(run(s, C.read.eyes(null, b({ eyeLookInLeft: 0.1, eyeLookOutRight: 0.08 }), 1), 1).x, 0, 'a glance: nothing');
    const blink = C.read.eyes(null, b({ eyeBlinkLeft: 0.95, eyeBlinkRight: 0.95 }), 1), squint = C.read.eyes(null, b({ eyeSquintLeft: 0.6, eyeSquintRight: 0.6, eyeBlinkLeft: 0.35, eyeBlinkRight: 0.35 }), 1);
    assert.strictEqual(run(s, blink, 0.25).go, false, 'a blink is over before it counts'); run(s, rest, 0.5);
    assert.strictEqual(run(s, squint, 0.6).go, true, 'narrowed eyes, held'); assert.strictEqual(run(s, rest, 0.4).go, false);
    assert.deepStrictEqual(C.blendMap([{ categoryName: 'eyeSquintLeft', score: 0.4 }, null]), { eyeSquintLeft: 0.4 });
});

test('the eyes without eye scores: where the irises sit, and how far the lids are apart', () => {
    const r = C.read.eyes(face({ gaze: 1 }), null, 1), l = C.read.eyes(face({ gaze: -1 }), null, 1), z = C.read.eyes(face({}), null, 1);
    assert.ok(r.a > 0.3 && l.a < -0.3 && Math.abs(z.a) < 1e-6 && !z.blend);
    assert.ok(C.read.eyes(face({ narrow: 0.7 }), null, 1).narrow > z.narrow + 0.2);
    assert.strictEqual(C.read.eyes([], null, 1), null);
});

test('the hand: the first place it is held is its middle; moved it steers, pushed forward it goes fast, put down it lets go', () => {
    assert.strictEqual(C.read.hand(body({}), 1), null, 'no hand held up');
    const low = body({ hx: 0.3 }); low[16].y = 0.8; low[20].y = 0.75; assert.strictEqual(C.read.hand(low, 1), null, 'a hand in the lap is not held up');
    const H = (hx, k) => C.read.hand(body({ hx, k }), 1);
    assert.strictEqual(H(0.3).side, 'right'); assert.ok(H(0.2).a > H(0.3).a, 'the picture\'s left is the player\'s right');
    const s = C.create({ mode: 'hand' }); run(s, H(0.3), 1); assert.strictEqual(s.out().x, 0, 'wherever it is first held');
    assert.ok(run(s, H(0.2), 1).x > 0.9, 'a hand\'s width to the right'); assert.ok(run(s, H(0.36), 1).x < -0.3); assert.strictEqual(run(s, H(0.305), 1).x, 0);
    assert.strictEqual(run(s, H(0.3, 1.25), 0.5).go, true, 'pushed towards the camera it looks bigger'); assert.strictEqual(run(s, H(0.3, 1.02), 0.3).go, false);
    run(s, H(0.2), 1); const gone = run(s, null, 0.8);   /* 9 Dec 2026 second round: a hand is let go after 0.7 s (LOST_HAND_S; the hand model misses pictures of a hand near the lens), was 0.4 s */ assert.deepStrictEqual([gone.x, gone.go, gone.seen], [0, false, false]);
    run(s, H(0.6), 1); assert.strictEqual(s.out().x, 0, 'held up again somewhere else: that is the new middle');
});

test('nobody in the picture: it lets go after 0.4 s, and one missed picture changes nothing', () => {
    const s = C.create({ mode: 'head' }); run(s, headAt({}), 1); run(s, headAt({ roll: 11 * DEG, scale: 1.12 }), 1);
    const o1 = s.step(null, 1 / 30); assert.ok(o1.x > 0.9 && o1.go && o1.seen);
    const o2 = run(s, null, 0.5); assert.deepStrictEqual([o2.x, o2.go, o2.seen], [0, false, false]);
    assert.ok(run(s, headAt({ roll: 11 * DEG }), 1).x > 0.9, 'back in the picture it steers again, the rest kept');
    assert.doesNotThrow(() => s.step({ a: NaN, size: 1, bow: 0 }, 0.03));
});

test('what is remembered: the way and the sensitivity, nothing else', () => {
    assert.deepStrictEqual(C.prefs({ mode: 'eyes', sens: 5, on: true, face: [1] }), { mode: 'eyes', sens: 5 });
    assert.deepStrictEqual(C.prefs('junk'), { mode: 'head', sens: 3 }); assert.deepStrictEqual(C.prefs({ mode: 'feet', sens: -2 }), { mode: 'head', sens: 1 });
    assert.strictEqual((hf.match(/localStorage\.setItem\(/g) || []).length, 1); assert.ok(hf.includes('W.localStorage.setItem(KEY, JSON.stringify(C.prefs(v)))'));
});

test('private: the front camera only, read on the phone, nothing sent, nothing kept, no picture shown', () => {
    assert.ok(hf.includes("video: { facingMode: 'user'") && hf.includes('audio: false'));
    assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon|WebSocket|supabase|toDataURL|MediaRecorder|captureStream|drawImage/.test(hf), 'no way out and no copy of a picture');
    assert.ok(hf.includes("const MP_BASE = 'vendor/mediapipe-0.10.14/'") && fs.existsSync(path.join(root, 'vendor/mediapipe-0.10.14/face_landmarker.task')), 'the model is in the app, not fetched from elsewhere');
    assert.ok(read('vendor/mediapipe-0.10.14/README.md').includes('face_landmarker.task') && read('vendor/mediapipe-0.10.14/README.md').includes('Apache-2.0'));
    assert.ok(hf.includes('#hfVideo{position:fixed;left:0;top:0;width:2px;height:2px;opacity:.01'), 'the camera picture is never on the screen');
    assert.ok(hf.includes("D.addEventListener('visibilitychange', () => { if (D.hidden) pause(); else resume(); });") && hf.includes('if (S.away && now - S.away > 3000) { pause(); return; }'), 'the camera is let go in the background and on other screens');
    for (const l of ['Nothing is sent, nothing is saved.', 'Nichts wird gesendet, nichts gespeichert.', 'No se envía ni se guarda nada.']) assert.ok(hf.includes(l), l);
    assert.ok(!/award|awardWith|lowi:reward/.test(hf), 'no XP');
});

test('the page: a full page with its questions in words, three ways, a slider, Start, and every problem said in EN, DE and ES', () => {
    assert.ok(hf.includes("p.id = 'hfPage'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-modal', 'true');") && hf.includes('#hfPage{position:fixed;inset:0;'), 'a page, so Back and Escape close it');
    assert.ok(hf.includes('class="hf-back" data-bx') && hf.includes("if (e.key === 'Escape') { e.stopPropagation(); close(); }"));
    assert.ok(hf.includes('role="radiogroup" aria-labelledby="hfQ1"') && hf.includes('<input type="range" min="1" max="5" step="1" aria-labelledby="hfQ2">'));
    for (const k of ['rm', 'unsupported', 'denied', 'nocam', 'busy', 'load', 'fail']) { const m = hf.match(new RegExp('\\n            ' + k + ": T\\('((?:[^'\\\\]|\\\\.)+)', '((?:[^'\\\\]|\\\\.)+)', '((?:[^'\\\\]|\\\\.)+)'\\)")); assert.ok(m && m[1] !== m[2] && m[2] !== m[3], k + ' in three languages'); }
    /* 9 Dec 2026, second round: Eyes now learns where on the screen you look (five dots), so the page says that instead of "not the exact spot" */
    assert.ok(hf.includes('She goes where you look on the screen.') && hf.includes('wo du auf den Bildschirm schaust') && hf.includes('Va adonde miras en la pantalla') && hf.includes('First you follow five dots'), 'the page says what Eyes does');
    assert.ok(hf.includes("if (RM()) { S.err = 'rm'; S.phase = 'off'; paint(); return; }"), 'reduced motion: no camera, said in words');
});

test('the dot: there whenever the camera is on, and one tap turns it off', () => {
    /* 10 Dec 2026: Stop is its own button in the pill (the way's button opens the switcher) */
    assert.ok(hf.includes("const show = S.phase === 'on' && !S.open;") && hf.includes("b.querySelector('.hf-stop').addEventListener('click', e => { e.stopPropagation(); off(true); });"));
    assert.ok(/#hfDot\{[^}]*height:44px/.test(hf), 'a real touch target');
    assert.ok(hf.includes("function camOff() {\n        if (S.stream) { S.stream.getTracks().forEach(t => { try { t.stop(); } catch (e) { } }); S.stream = null; }"), 'off is off: the tracks are stopped');
});

test('wired: three taps on her turn it on (menu up or not; 10 Dec 2026, the double tap is gone), the ride takes x and go, and one tap is what it was', () => {
    assert.ok(!jh.includes('if (!S.holo && dblTap(lastTap, tap)) {'), 'two taps on her no longer turn on the camera');
    /* 15 Dec 2026: the counter is herTap now (one tap tickles, two open her page, three turn this on; the owner's new rule) */
    assert.ok(jh.includes("if (herAt(tap.x, tap.y)) { herTap(tap, 'water'); return; }") && jh.includes('W.LowiHandsFree.quick()'), 'three taps on her: straight on');
    assert.ok(jh.includes("const b = e.target && e.target.closest && e.target.closest('#spBubble'); if (!b) return; herTap("), 'with the menu up, her bubble counts the taps');
    assert.ok(jh.includes("if (Math.hypot(e.clientX - q[0], e.clientY - q[1]) < Math.max(44, r)) { S.greet = 1.1; say('♥');"), 'one tap still pets her');
    assert.ok(sr.includes("steer: v => { if (R && R.on()) R.steer(v); }") && sr.includes('  extTick(dt);\n'));
    /* 9 Dec 2026: the garden (jelly-garden.js) also loads right after jelly-film.js; the hands-free files follow it */ assert.ok(/'jelly-film\.js',('jelly-garden\.js',)?'ride-hands-free-core\.js','ride-hands-free\.js'/.test(read('apple-ui.js')) && read('sw.js').includes('"ride-hands-free-core.js", "ride-hands-free.js"'));
    assert.ok(read('tutorial-steps.js').includes("'ride-hands-free.js': 'Play without hands"));
});

test('in the ride: it steers through the arrow keys\' own controls, jumps the red cells for you, rides again from the card, never steers the autoplay', () => {
    const vm = require('vm');
    const cut = name => { const i = sr.indexOf('function ' + name + '('); return sr.slice(i, sr.indexOf('\n}\n', i) + 2); };
    const ctx = vm.createContext({ performance: { now: () => ctx.T }, T: 1000, clamp: (v, a, b) => Math.max(a, Math.min(b, v)), key: { dx: 0, dy: 0, b: false }, V0: 26, jumps: 0, agains: 0, danger: false,
        G: { mode: 'ride', auto: false, leaving: false, air: null, cruise: 26 }, END: { classList: { contains: () => ctx.card } }, card: false });
    vm.runInContext('var ext = { on: false, x: 0, go: false, t: 0, hold: 0 }; function dangerNear() { return danger; } function jump() { jumps++; } function again() { agains++; }\n' + cut('steerBy') + cut('extTick'), ctx);
    const frame = v => { ctx.T += 16; if (v !== undefined) ctx.steerBy(v); ctx.extTick(0.016); };
    frame(); assert.deepStrictEqual({ ...ctx.key }, { dx: 0, dy: 0, b: false }, 'off: the keys are the keyboard\'s');
    frame({ x: 0.5, go: false }); assert.deepStrictEqual({ ...ctx.key }, { dx: 0.5, dy: 0, b: false });
    frame({ x: -3, go: true }); assert.deepStrictEqual({ ...ctx.key }, { dx: -1, dy: 1, b: true }, 'go: faster, and flying fast on her energy');
    ctx.G.cruise = 40; frame({ x: 0, go: false }); assert.strictEqual(ctx.key.dy, -0.5, 'let go: she eases back to her own pace');
    ctx.danger = true; frame({ x: 0, go: false }); assert.strictEqual(ctx.jumps, 1, 'a red cell ahead: she jumps by herself'); ctx.danger = false;
    ctx.G.mode = 'fly'; frame({ x: 0.3, go: true }); assert.deepStrictEqual({ ...ctx.key }, { dx: 0.3, dy: 0, b: true }, 'in free flight it turns her and never tips her up or down');
    /* 9 Dec 2026, second round: the slow move (lean back, pull the hand back, eyes wide) slows her; let go, she comes back up to her pace */
    ctx.G.mode = 'ride'; ctx.G.cruise = 26; frame({ x: 0, go: false, slow: true }); assert.strictEqual(ctx.key.dy, -1, 'slow');
    frame({ x: 0, go: true, slow: true }); assert.strictEqual(ctx.key.dy, 1, 'fast wins over slow');
    ctx.G.cruise = 18; frame({ x: 0, go: false }); assert.strictEqual(ctx.key.dy, 0.5, 'let go after slowing: back up to her pace'); ctx.G.cruise = 26;
    ctx.G.mode = 'ride'; ctx.G.auto = true; ctx.key.dx = 0.77; frame({ x: -1, go: true }); assert.strictEqual(ctx.key.dx, 0.77, 'the autoplay is not steered'); ctx.G.auto = false;
    ctx.G.mode = 'end'; ctx.card = true; for (let i = 0; i < 60; i++) frame({ x: 0, go: true }); assert.strictEqual(ctx.agains, 0, 'under 1.2 s: nothing');
    for (let i = 0; i < 30; i++) frame({ x: 0, go: true }); assert.strictEqual(ctx.agains, 1, 'the go move held on the card: Again, once');
    ctx.card = false; for (let i = 0; i < 200; i++) frame({ x: 0, go: true }); assert.strictEqual(ctx.agains, 1, 'never without the card');
    ctx.G.mode = 'ride'; frame({ x: 1, go: true }); ctx.T += 700; ctx.extTick(0.016); assert.deepStrictEqual({ ...ctx.key }, { dx: 0, dy: 0, b: false }, 'the camera lost you: it lets go');
    frame({ x: 1, go: true }); frame(null); assert.deepStrictEqual({ ...ctx.key }, { dx: 0, dy: 0, b: false }, 'turned off: it lets go at once');
});
