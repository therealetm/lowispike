'use strict';
/* 9 Dec 2026, play without hands, second round (Emmanuel, with a video from bed: "the person has to look off screen ... it needs to
   be sensitive enough so it sees where the person is looking on the screen ... just like Apple, how the Face ID thingy ... you have
   to show 5 fingers, do the high five first ... handprint ID ... no matter what the fingers are doing ... a finger option ...
   Backwards is slowing down, forward is speeding ... squinting is fast, opening is slowing down ... where it looks is where it goes").
   ride-hands-free-core.js: the lock-in (calib), the gaze map to the screen, the hand landmarker's hands, slow. Made-up landmarks. */
const test = require('node:test');
const assert = require('node:assert');
const C = require('../ride-hands-free-core.js');
const DT = 1 / 30;

/* a person in bed looking at a spot (x, y) on the phone's screen, 0..1. The screen fills only a small part of what the eyes can
   see, so the eye scores move only a little (about 0.12 from the middle to an edge), the head turns a touch, and there is noise. */
function rnd(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 - 0.5; }; }
function lookAt(x, y, o) {
    o = o || {}; const r = o.r || rnd(7), n = o.noise == null ? 0.01 : o.noise, h = (x - 0.5) * 0.24 + r() * n, v = (0.5 - y) * 0.18 + r() * n;
    const b = { eyeLookOutLeft: Math.max(0, -h), eyeLookInLeft: Math.max(0, h), eyeLookOutRight: Math.max(0, h), eyeLookInRight: Math.max(0, -h),
        eyeLookUpLeft: Math.max(0, v), eyeLookUpRight: Math.max(0, v), eyeLookDownLeft: Math.max(0, -v) + 0.2, eyeLookDownRight: Math.max(0, -v) + 0.2,
        eyeSquintLeft: 0.15 + (o.squint || 0), eyeSquintRight: 0.15 + (o.squint || 0), eyeBlinkLeft: 0.1 + (o.squint || 0) * 0.5, eyeBlinkRight: 0.1 + (o.squint || 0) * 0.5, eyeWideLeft: o.wide || 0, eyeWideRight: o.wide || 0 };
    const m = C.read.eyes(null, b, 1);
    m.f[4] = (x - 0.5) * 0.03 + r() * 0.004; m.f[5] = 0.5 + (y - 0.5) * 0.02 + r() * 0.004;   /* the head follows the eyes a little */
    return m;
}
function lockEyes(o) {
    const cal = C.calib('eyes'), r = rnd(3); let res = null, guard = 0;
    while (!(res && (res.done || res.fail)) && guard++ < 2000) { const d = (res && res.dot) || C.DOTS[0]; res = cal.step(o && o.still ? lookAt(0.5, 0.5, { r }) : lookAt(d[0], d[1], { r }), DT); }
    return res;
}

test('the eyes: five dots on the screen, middle then corners, one at a time, and it waits while no face is seen', () => {
    assert.deepStrictEqual(C.DOTS.map(d => d.map(v => v > 0.4 && v < 0.6 ? 'm' : v < 0.5 ? 'lo' : 'hi').join('')), ['mm', 'lolo', 'hilo', 'hihi', 'lohi']);
    for (const d of C.DOTS) assert.ok(d[0] >= 0.1 && d[0] <= 0.9 && d[1] >= 0.1 && d[1] <= 0.9, 'every dot fully on the screen');
    const cal = C.calib('eyes'); let r = cal.step(null, DT);
    assert.deepStrictEqual([r.phase, r.need, r.i, r.dot], ['scan', 'see', 0, [0.5, 0.5]]);
    for (let i = 0; i < 90; i++) r = cal.step(null, DT);
    assert.strictEqual(r.p, 0, 'no face: the dot waits');
    for (let i = 0; i < 30; i++) r = cal.step(lookAt(0.5, 0.5), DT);
    assert.strictEqual(r.need, 'look'); assert.ok(r.dp > 0.5 && r.i === 0);
    for (let i = 0; i < 20; i++) r = cal.step(lookAt(0.5, 0.5), DT);
    assert.strictEqual(r.i, 1, 'then the next dot'); assert.deepStrictEqual(r.dot, C.DOTS[1]); assert.ok(r.p > 0.15 && r.p < 0.3);
});

test('the eyes, locked in: she goes where you look ON the screen, with eye moves that stay inside the screen', () => {
    const res = lockEyes(); assert.strictEqual(res.phase, 'done'); assert.ok(res.gaze && res.gaze.r2 > 0.8, 'the map explains where you looked: ' + (res.gaze && res.gaze.r2));
    const s = C.create({ mode: 'eyes', sens: 3 }); s.lock(res.rest, res.gaze);
    assert.strictEqual(s.state().locked, true); assert.strictEqual(s.state().gaze, true);
    const run = (x, y, secs, o) => { let out; const r = rnd(11); for (let i = 0; i < secs * 30; i++) out = s.step(lookAt(x, y, Object.assign({ r }, o)), DT); return out; };
    let o = run(0.5, 0.5, 1); assert.strictEqual(o.x, 0, 'the middle: straight'); assert.ok(Math.abs(o.sx - 0.5) < 0.06 && Math.abs(o.sy - 0.5) < 0.08, o.sx + ',' + o.sy);
    o = run(0.85, 0.5, 1.2); assert.ok(o.x > 0.8 && o.sx > 0.75, 'the right edge of the screen: right ' + o.x + ' ' + o.sx);
    o = run(0.15, 0.3, 1.2); assert.ok(o.x < -0.8 && o.sx < 0.25 && o.sy < 0.4, 'the top left: left, and the spot is up there ' + o.sx + ',' + o.sy);
    o = run(0.62, 0.5, 1.2); assert.ok(o.x > 0.1 && o.x < 0.8, 'a little right of the middle: a little right ' + o.x);
    /* the same small eye moves without the lock-in (the first version): too small to steer at all */
    const old = C.create({ mode: 'eyes' }); for (let i = 0; i < 30; i++) old.step(lookAt(0.5, 0.5), DT); let oo; for (let i = 0; i < 40; i++) oo = old.step(lookAt(0.85, 0.5, { noise: 0 }), DT);
    assert.strictEqual(oo.x, 0, 'without it, looking at the screen\'s edge did nothing (his complaint)');
});

test('the eyes: squint = faster, eyes wide = slower, a blink is neither', () => {
    const res = lockEyes(), s = C.create({ mode: 'eyes' }); s.lock(res.rest, res.gaze);
    const run = (o, secs) => { let out; for (let i = 0; i < secs * 30; i++) out = s.step(lookAt(0.5, 0.5, o), DT); return out; };
    run({}, 0.5);
    let o = run({ squint: 0.45 }, 0.6); assert.deepStrictEqual([o.go, o.slow], [true, false], 'squint');
    o = run({}, 0.4); assert.deepStrictEqual([o.go, o.slow], [false, false]);
    o = run({ wide: 0.4 }, 0.6); assert.deepStrictEqual([o.go, o.slow], [false, true], 'eyes wide open');
    o = run({}, 0.4); assert.strictEqual(o.slow, false);
    o = run({ squint: 0.8 }, 0.2); assert.strictEqual(o.go, false, 'a blink is over before it counts');
});

test('the eyes: looking at one place the whole time is not a lock-in (try again), and nothing breaks', () => {
    const res = lockEyes({ still: true }); assert.deepStrictEqual([res.phase, res.fail, res.gaze], ['fail', 'still', null]);
    assert.strictEqual(C.fitGaze([]), null); assert.strictEqual(C.fitGaze(null), null);
    assert.strictEqual(C.fitGaze(Array.from({ length: 20 }, (_, i) => ({ f: [NaN, 0, 0, 0, 0, 0], x: i % 2, y: 0.5 }))), null);
    assert.strictEqual(C.gazeAt(null, [0]), null);
});

test('the gaze map is plain least squares: it finds a known straight line, and stays on the screen', () => {
    const S = []; for (let i = 0; i < 40; i++) { const x = (i % 5) / 4, y = Math.floor(i / 5) / 7; S.push({ f: [x * 0.2 - 0.1, 0.3 - y * 0.25, 0, 0, 0, 0], x, y }); }
    const g = C.fitGaze(S); assert.ok(g.r2 > 0.99);
    const q = C.gazeAt(g, [0.05, 0.3 - 0.6 * 0.25, 0, 0, 0, 0]); assert.ok(Math.abs(q.x - 0.75) < 0.03 && Math.abs(q.y - 0.6) < 0.03, JSON.stringify(q));
    const far = C.gazeAt(g, [5, -5, 0, 0, 0, 0]); assert.ok(far.x <= 1.1 && far.y <= 1.1 && far.x >= -0.1 && far.y >= -0.1);
});

/* a hand as the hand landmarker gives it (picture coordinates, not mirrored): its palm's middle at (cx, cy), size k (the wrist to
   the middle knuckle in picture heights), fingers: which are stretched [thumb, index, middle, ring, little] */
function handLm(cx, cy, k, fingers) {
    const f = fingers || [1, 1, 1, 1, 1], lm = [];
    const P = (x, y) => ({ x: cx + x * k, y: cy + y * k, z: 0 });
    lm[0] = P(0, 0.55);
    const base = [[-0.45, 0.25], [-0.3, -0.45], [-0.05, -0.5], [0.18, -0.45], [0.38, -0.35]];   /* thumb's root, then the four knuckles */
    base.forEach((b, i) => {
        const fi = i * 4 + 1, dir = i === 0 ? [-0.7, -0.5] : [b[0] * 0.25, -1], st = f[i];
        for (let j = 0; j < 4; j++) {
            const t = (j + 1) * (i === 0 ? 0.22 : 0.28);
            lm[fi + j] = st ? P(b[0] + dir[0] * t * (i === 0 ? 1 : 0.9), b[1] + dir[1] * t) : P(b[0] + (j === 1 ? 0.02 : 0.04), b[1] + (j === 0 ? -0.12 : j === 1 ? -0.05 : 0.12));
        }
    });
    if (!f[0]) { lm[2] = P(-0.3, 0.15); lm[3] = P(-0.2, 0.0); lm[4] = P(-0.12, -0.05); }
    lm[5] = P(base[1][0], base[1][1]); lm[9] = P(base[2][0], base[2][1]); lm[13] = P(base[3][0], base[3][1]); lm[17] = P(base[4][0], base[4][1]);
    if (f[1]) { lm[6] = P(-0.33, -0.75); lm[7] = P(-0.35, -0.95); lm[8] = P(-0.37, -1.15); }
    return lm;
}
const one = (cx, cy, k, f, side) => C.hand1(handLm(cx, cy, k, f), side || 'Right', 0.95, 1);

test('a hand from the hand landmarker: its middle whatever the fingers do, a high five, one pointing finger', () => {
    const open = one(0.5, 0.5, 0.2), fist = one(0.5, 0.5, 0.2, [0, 0, 0, 0, 0]), point = one(0.5, 0.5, 0.2, [0, 1, 0, 0, 0]);
    assert.strictEqual(open.up, 5, 'a high five: five fingers'); assert.ok(fist.up <= 1, 'a fist: ' + fist.up); assert.strictEqual(point.point, true); assert.strictEqual(open.point, false);
    assert.ok(Math.abs(open.cx - fist.cx) < 1e-9 && Math.abs(open.cy - fist.cy) < 1e-9 && Math.abs(open.palm - fist.palm) < 1e-9, 'open or closed, the palm is in the same place and the same size');
    assert.ok(one(0.5, 0.5, 0.26).palm > open.palm * 1.25, 'nearer the phone, bigger');
    assert.strictEqual(C.hand1(handLm(0.5, 0.5, 0.2).slice(0, 20), 'Left', 1, 1), null);
    assert.deepStrictEqual(C.read.hands([handLm(0.3, 0.5, 0.2), null, handLm(0.7, 0.5, 0.1)], [[{ categoryName: 'Left', score: 0.9 }], [], [{ categoryName: 'Right', score: 0.8 }]], 1).map(h => h.side), ['Left', 'Right']);
});

test('face and hands in view (in bed): the high five is the hand it locks; then it follows that hand, not another', () => {
    /* the hand model never gives a face; with two hands it takes the open, nearer one, then keeps to it */
    const lazy = one(0.75, 0.8, 0.12, [0, 0, 0, 0, 0], 'Left'), five = one(0.4, 0.5, 0.22, null, 'Right');
    assert.strictEqual(C.pickHand([lazy, five], null), five, 'locking in: the high five');
    const track = { cx: five.cx, cy: five.cy, palm: five.palm, side: 'Right' };
    const moved = one(0.47, 0.52, 0.22, [0, 0, 0, 0, 0], 'Right');
    assert.strictEqual(C.pickHand([lazy, moved], track), moved, 'locked: the same hand, even closed');
    assert.strictEqual(C.pickHand([lazy], track) === lazy, true, 'only the other hand left: it is taken (better than nothing) when near enough');
    assert.strictEqual(C.pickHand([one(0.05, 0.05, 0.02, null, 'Left')], { cx: 0.9, cy: 0.9, palm: 0.05, side: 'Right' }), null, 'far away and small: not her hand');
    assert.strictEqual(C.pickHand([], null), null);
});

test('the hand: lock in with a high five, then left / right whatever the fingers do, pushed = faster, pulled back = slower', () => {
    const cal = C.calib('hand'); let r;
    r = cal.step(null, DT); assert.deepStrictEqual([r.phase, r.need], ['scan', 'see']);
    for (let i = 0; i < 20; i++) r = cal.step(one(0.5, 0.5, 0.2, [0, 0, 0, 0, 0]), DT);
    assert.deepStrictEqual([r.need, r.p], ['open', 0], 'a closed hand: "open your hand"');
    for (let i = 0; i < 15; i++) r = cal.step(one(0.5, 0.5, 0.2), DT);
    assert.ok(r.p > 0.4 && r.p < 0.6 && r.need === '');
    for (let i = 0; i < 6; i++) r = cal.step(null, DT);
    assert.ok(r.p > 0.4, 'a few pictures where the model missed the hand cost nothing');
    for (let i = 0; i < 15; i++) r = cal.step(one(0.5, 0.5, 0.2, [0, 0, 0, 0, 0]), DT);
    assert.ok(r.p < 0.45 && r.p > 0.1, 'closed for a while: it sinks back a little, not to zero');
    for (let i = 0; i < 40; i++) r = cal.step(one(0.5, 0.5, 0.2), DT);
    assert.strictEqual(r.phase, 'done'); assert.ok(r.track && r.track.side === 'Right');
    const s = C.create({ mode: 'hand', sens: 3 }); s.lock(r.rest);
    const run = (h, secs) => { let o; for (let i = 0; i < secs * 30; i++) o = s.step(C.handM(h, 'hand'), DT); return o; };
    assert.strictEqual(run(one(0.5, 0.5, 0.2, [0, 1, 1, 0, 0]), 1).x, 0, 'fingers do not matter');
    assert.ok(run(one(0.38, 0.5, 0.2, [0, 0, 0, 0, 0]), 1).x > 0.6, 'the picture\'s left is the player\'s right: a small move is enough');
    assert.ok(run(one(0.6, 0.52, 0.2), 1).x < -0.5);
    assert.strictEqual(run(one(0.51, 0.5, 0.2), 1).x, 0, 'a twitch: nothing');
    let o = run(one(0.5, 0.5, 0.24), 0.5); assert.deepStrictEqual([o.go, o.slow], [true, false], 'pushed towards the phone');
    o = run(one(0.5, 0.5, 0.2), 0.4); assert.deepStrictEqual([o.go, o.slow], [false, false]);
    o = run(one(0.5, 0.5, 0.165), 0.5); assert.deepStrictEqual([o.go, o.slow], [false, true], 'pulled back');
    assert.strictEqual(run(null, 0.5).seen, true, 'half a second without the hand: still held (the hand model misses pictures)');
    o = run(null, 0.4); assert.deepStrictEqual([o.x, o.go, o.slow, o.seen], [0, false, false, false]);
    assert.ok(run(one(0.38, 0.5, 0.2), 1).x > 0.6, 'locked: back in the picture, the same middle');
});

test('the finger: lock in by pointing, then the tip steers; forward = faster, back = slower', () => {
    const cal = C.calib('finger'); let r;
    for (let i = 0; i < 20; i++) r = cal.step(one(0.5, 0.5, 0.2), DT);
    assert.deepStrictEqual([r.need, r.p], ['point', 0], 'a whole open hand is not "one finger"');
    for (let i = 0; i < 40; i++) r = cal.step(one(0.5, 0.5, 0.2, [0, 1, 0, 0, 0]), DT);
    assert.strictEqual(r.phase, 'done');
    const s = C.create({ mode: 'finger' }); s.lock(r.rest);
    const tip = (dx, dy, k) => { const h = one(0.5, 0.5, k || 0.2, [0, 1, 0, 0, 0]); h.tx += dx; h.ty += dy; return h; };
    const run = (h, secs) => { let o; for (let i = 0; i < secs * 30; i++) o = s.step(C.handM(h, 'finger'), DT); return o; };
    assert.strictEqual(run(tip(0, 0), 1).x, 0);
    assert.ok(run(tip(-0.1, 0), 1).x > 0.6, 'the tip a little to the player\'s right'); assert.ok(run(tip(0.1, 0), 1).x < -0.6);
    let o = run(tip(0, -0.1), 0.5); assert.strictEqual(o.go, true, 'pointed forward (up)'); run(tip(0, 0), 0.4);
    o = run(tip(0, 0.1), 0.5); assert.strictEqual(o.slow, true, 'pulled back (down)'); run(tip(0, 0), 0.4);
    o = run(tip(0, 0, 0.24), 0.5); assert.strictEqual(o.go, true, 'or pushed towards the phone');
});

test('the head: lock in by holding still a moment; tilt steers, lean in = faster, lean back = slower', () => {
    const F = C.F, face = (roll, k) => { const lm = []; const put = (i, x, y) => { const a = -(roll || 0); lm[i] = { x: 0.5 + (x * Math.cos(a) - y * Math.sin(a)) * (k || 1), y: 0.45 + (x * Math.sin(a) + y * Math.cos(a)) * (k || 1) }; };
        put(F.RO, -0.1, 0); put(F.LO, 0.1, 0); put(F.NOSE, 0, 0.07); put(F.CHIN, 0, 0.16); return lm; };
    const cal = C.calib('head'); let r = cal.step(null, DT); assert.strictEqual(r.need, 'see');
    for (let i = 0; i < 20; i++) r = cal.step(C.read.head(face(0), 1), DT); assert.ok(r.p > 0.5 && r.p < 0.6);
    for (let i = 0; i < 20; i++) r = cal.step(C.read.head(face(0), 1), DT); assert.strictEqual(r.phase, 'done');
    const s = C.create({ mode: 'head' }); s.lock(r.rest);
    const run = (m, secs) => { let o; for (let i = 0; i < secs * 30; i++) o = s.step(m, DT); return o; };
    assert.ok(run(C.read.head(face(0.2), 1), 1).x > 0.9); run(C.read.head(face(0), 1), 1);
    assert.strictEqual(run(C.read.head(face(0, 1.12), 1), 0.5).go, true, 'lean in'); run(C.read.head(face(0), 1), 0.5);
    const back = run(C.read.head(face(0, 0.89), 1), 0.5); assert.deepStrictEqual([back.go, back.slow], [false, true], 'lean back');
});

test('fast and slow never at once, and each lets go', () => {
    const s = C.create({ mode: 'hand' }); s.lock({ a: -0.5, size: 0.2 });
    const m = k => ({ a: -0.5, size: k });
    let o; for (let i = 0; i < 20; i++) o = s.step(m(0.16), DT); assert.deepStrictEqual([o.go, o.slow], [false, true]);
    for (let i = 0; i < 20; i++) o = s.step(m(0.25), DT); assert.deepStrictEqual([o.go, o.slow], [true, false], 'straight from slow to fast');
    for (let i = 0; i < 20; i++) o = s.step(m(0.2), DT); assert.deepStrictEqual([o.go, o.slow], [false, false]);
});

test('which model each way needs, and four ways remembered', () => {
    /* 15 Dec 2026: a fifth way, Treadmill (tests/treadmill-20261215.test.cjs): the face model for the pace and the tilt (the hand
       model only beside it, for the shield) */
    assert.deepStrictEqual(C.MODES, ['head', 'eyes', 'hand', 'finger', 'treadmill']);
    assert.deepStrictEqual(C.MODES.map(C.kindOf), ['face', 'face', 'hand', 'hand', 'face']);
    assert.deepStrictEqual(C.prefs({ mode: 'finger', sens: 4 }), { mode: 'finger', sens: 4 });
    assert.strictEqual(C.calib('nope').mode, 'head');
});

/* ---------- the page, the lock-in and the pill (ride-hands-free.js, by its source) ---------- */
const fs = require('fs'), path = require('path');
const hf = fs.readFileSync(path.join(__dirname, '..', 'ride-hands-free.js'), 'utf8');

test('the lock-in is a full screen of its own, like Face ID: a ring that fills, the points it found, then "Locked in"', () => {
    assert.ok(hf.includes("sc.id = 'hfScan'; sc.setAttribute('role', 'dialog'); sc.setAttribute('aria-modal', 'true');") && /#hfScan\{position:fixed;inset:0;z-index:100300/.test(hf), 'the whole screen, above the page');
    assert.ok(hf.includes('const TICKS = 60;') && hf.includes("l.classList.toggle('on', i < lit)"), 'a ring of ticks lit as it goes');
    assert.ok(hf.includes("g.arc(") && !/drawImage|putImageData|toDataURL/.test(hf), 'the points the model found are drawn as dots; the camera picture never');
    /* 10 Dec 2026: the three-tap start opens the lock-in screen at once (while the camera starts), so Start reuses it when it is up */
    assert.ok(hf.includes("else if (!quiet && !(S.scan && S.scan.md === mode())) scanOpen();") && hf.includes("if (!quiet && !S.open) scanOpen();"), 'Start opens the lock-in; coming back from another screen does not ask again');
    assert.ok(hf.includes("S.keep = { mode: K.md, rest: r.rest, gaze: r.gaze"), 'this session keeps its lock-in');
    /* 10 Dec 2026: 1.8 s (it now also says how to start the ride) */
    assert.ok(hf.includes('navigator.vibrate(30)') && hf.includes('now - S.doneT > 1800) { scanClose(); S.closedAt = now; close(); }'), '"Locked in" stays a moment, a small buzz, then back to her by itself');
    assert.ok(hf.includes("S.scan.x.addEventListener('click', () => { off(false); });") && hf.includes("if (e.key === 'Escape') { e.stopPropagation(); off(false); }"), 'Back or Escape during it: the camera is off, nothing half on');
    assert.ok(hf.includes('prefers-reduced-motion') && hf.includes("if (RM()) { S.err = 'rm'; S.phase = 'off'; paint(); return; }"), 'reduced motion: no camera, no scan');
});

test('the lock-in words, per way, in EN, DE and ES', () => {
    for (const s of ['Follow the dot with your eyes', 'Folge dem Punkt mit den Augen', 'Sigue el punto con los ojos', 'High five!', 'High Five!', '¡Choca esos cinco!', 'Point one finger', 'Zeig einen Finger', 'Señala con un dedo',
        'Look at the screen', 'Schau auf den Bildschirm', 'Mira la pantalla', 'Locked in', 'Eingelesen', 'Fijado', 'Open all five fingers.', 'Alle fünf Finger auf.', 'Abre los cinco dedos.', 'Try again', 'Nochmal', 'Otra vez']) assert.ok(hf.includes(s), s);
    for (const m of ['head', 'eyes', 'hand', 'finger']) assert.ok(hf.includes(m + ": T('") && hf.includes('ICON[md]'), m);
});

test('Hand and Finger use the hand model (a face in the picture is never a hand); the model ships in the app', () => {
    assert.ok(hf.includes("S.mp.HandLandmarker.createFromOptions(S.files, { baseOptions: { modelAssetPath: base + 'hand_landmarker.task'") && hf.includes('numHands: 2'));
    assert.ok(hf.includes('C.pickHand(hs, S.cal ? null : S.track)'), 'locking in takes the high five; then the same hand');
    assert.ok(!hf.includes('PoseLandmarker'), 'the body model is not used here any more');
    assert.ok(fs.existsSync(path.join(__dirname, '..', 'vendor/mediapipe-0.10.14/hand_landmarker.task')));
    assert.ok(fs.readFileSync(path.join(__dirname, '..', 'vendor/mediapipe-0.10.14/README.md'), 'utf8').includes('hand_landmarker.task'));
});

test('on: a pill at the top of the screen, in view at Home and in the ride, with Stop', () => {
    assert.ok(/#hfDot\{position:fixed;z-index:100150;left:50%;top:calc\(env\(safe-area-inset-top,0px\) \+ 12px\)/.test(hf), 'at the top, never down where you would have to scroll to');
    assert.ok(hf.includes('html.lr-on #hfDot{top:calc(env(safe-area-inset-top,0px) + 104px)}'), 'in the ride: under its own top rows');
    /* 10 Dec 2026: Stop is its own button in the pill; the way beside it opens the switcher */
    assert.ok(hf.includes("stop: T('Stop', 'Stopp', 'Parar')") && hf.includes("b.querySelector('.hf-stop').addEventListener('click', e => { e.stopPropagation(); off(true); });"));
    assert.ok(hf.includes("const o = S.out, show = S.phase === 'on' && !S.open && !S.cal && o.seen && o.sx != null && !RM();"), 'Eyes: a faint ring where it thinks you look');
    assert.ok(hf.includes('r.steer(o.seen ? { x: o.x, go: o.go, slow: o.slow } : null)'), 'the ride gets slow too');
});
