'use strict';
/* 15 Dec 2026, Treadmill (Emmanuel: "I want to sell it to gyms ... the speed of the companion is in sync with you, you're walking and
   you're running. So the faster you run, the faster the companion. Obviously, like 10 times faster ... when you're holding weights on
   the treadmill, that becomes a shield in front of you ... these red things ... don't hurt you as long as you've got the weights in
   front of you"). The pace read from the head's bounce, the weights read as two fists held up in front, both on made-up signals and
   landmarks (ride-hands-free-core.js); the ride's speed and shield run in a sandbox (stream-ride.js); the wiring by its source. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const C = require('../ride-hands-free-core.js');
const hf = read('ride-hands-free.js'), sr = read('stream-ride.js'), jh = read('jelly-home.js');

/* ---------- a head on a treadmill, as the face model would give it ---------- */
function prng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
/* segments: { s: seconds, hz: steps a second (0: standing), amp: the bounce top to bottom in face sizes, asym: a stride's share,
   hold: where the head rests when standing (face sizes) }; noise: the camera's jitter (face sizes); fps: pictures a second.
   Feeds a tread() and returns its pace after every picture, with the time */
function ride(segs, o) {
    o = Object.assign({ fps: 15, noise: 0.01, seed: 7, size: 0.2, lock: null }, o);
    const P = C.tread(), rnd = prng(o.seed), g = () => { let u = 0; for (let i = 0; i < 6; i++) u += rnd(); return (u - 3) / Math.sqrt(0.5); };
    if (o.lock) P.lock(o.lock);
    const out = []; let t = 0, ph = 0; const dt = 1 / o.fps;
    for (const s of segs) for (let i = 0; i < Math.round(s.s * o.fps); i++) {
        t += dt; ph += 2 * Math.PI * (s.hz || 0) * dt;
        const bob = s.hz ? (s.amp / 2) * (Math.sin(ph) + (s.asym || 0) * Math.sin(ph / 2)) : (s.hold || 0);
        const y = 0.45 + (bob + o.noise * g()) * o.size + 0.01 * Math.sin(t * 0.4);   /* and a slow drift, as on a real belt */
        P.feed(s.gone ? null : { y, size: o.size * (1 + 0.004 * g()) }, t);
        const r = P.step(dt); out.push({ t, pace: r.pace, hz: r.hz, amp: r.amp, raw: r.raw });
    }
    return out;
}
const last = o => o[o.length - 1];
const at = (o, t) => o.find(r => r.t >= t - 1e-9);

test('standing still on the treadmill (only the camera\'s jitter) is no pace at all', () => {
    for (const noise of [0.005, 0.01, 0.02]) {
        const o = ride([{ s: 6 }], { noise });
        assert.strictEqual(Math.max(...o.map(r => r.pace)), 0, 'noise ' + noise);
    }
    assert.strictEqual(C.paceOf({ hz: 0, amp: 0, conf: 0 }, 0.01), 0);
    assert.strictEqual(C.paceOf(null, 0.01), 0);
    /* a slow sway (shifting from foot to foot, 0.4 a second) is no step */
    assert.strictEqual(last(ride([{ s: 6, hz: 0.4, amp: 0.3 }])).pace, 0, 'a sway is not walking');
});

test('walking (about 1.8 steps a second, a small bounce) is a walking pace; running (2.8, a bigger bounce) is higher', () => {
    const w = ride([{ s: 6, hz: 1.8, amp: 0.35 }]), r = ride([{ s: 6, hz: 2.8, amp: 0.8 }]);
    assert.ok(Math.abs(last(w).hz - 1.8) < 0.08, 'the step rate ' + last(w).hz);
    assert.ok(Math.abs(last(r).hz - 2.8) < 0.1, 'the step rate ' + last(r).hz);
    assert.ok(last(w).pace >= 0.35 && last(w).pace <= 0.55, 'walking ' + last(w).pace);
    assert.ok(last(r).pace >= 0.75 && last(r).pace <= 1, 'running ' + last(r).pace);
    assert.ok(last(r).pace > last(w).pace + 0.25);
    /* the pace is the same whatever the camera's rate (10 to 30 pictures a second) and the face's size (near or far) */
    for (const fps of [10, 15, 30]) assert.ok(Math.abs(last(ride([{ s: 6, hz: 1.8, amp: 0.35 }], { fps })).pace - last(w).pace) < 0.06, fps + ' fps');
    assert.ok(Math.abs(last(ride([{ s: 6, hz: 1.8, amp: 0.35 }], { size: 0.09 })).pace - last(w).pace) < 0.06, 'a face further away');
});

test('faster steps: faster, and a bigger bounce adds a little', () => {
    const p = [1.5, 1.9, 2.3, 2.7, 3.1].map(hz => last(ride([{ s: 6, hz, amp: 0.5 }])).pace);
    for (let i = 1; i < p.length; i++) assert.ok(p[i] > p[i - 1] + 0.04, p.map(v => v.toFixed(2)).join(' '));
    assert.ok(C.paceOf({ hz: 2.4, amp: 0.8, conf: 0.9 }, 0.01) > C.paceOf({ hz: 2.4, amp: 0.3, conf: 0.9 }, 0.01));
    assert.ok(C.paceOf({ hz: 3.6, amp: 2, conf: 1 }, 0.01) <= 1);
    assert.strictEqual(C.paceOf({ hz: 4.5, amp: 0.8, conf: 0.9 }, 0.01), 0, 'faster than any step: not a step');
    assert.strictEqual(C.paceOf({ hz: 2.4, amp: 0.8, conf: 0.2 }, 0.01), 0, 'a bounce that does not repeat: not a step');
});

test('a sudden stop: the pace falls back within about 1.5 s', () => {
    for (const hold of [0, 0.35, -0.35]) {
        const o = ride([{ s: 6, hz: 2.8, amp: 0.8 }, { s: 2.5, hold }]);
        assert.ok(at(o, 6).pace > 0.75, 'running before');
        assert.ok(at(o, 7.5).pace < 0.1, 'stopped 1.5 s: ' + at(o, 7.5).pace.toFixed(3) + ' (rest at ' + hold + ')');
        assert.strictEqual(last(o).pace, 0);
    }
    /* never a jitter while it runs: within one steady run the eased pace moves less than 0.06 */
    const o = ride([{ s: 10, hz: 2.4, amp: 0.6 }]).filter(r => r.t > 4), ps = o.map(r => r.pace);
    assert.ok(Math.max(...ps) - Math.min(...ps) < 0.06, 'steady ' + Math.min(...ps).toFixed(3) + '..' + Math.max(...ps).toFixed(3));
    /* starting to walk: walking pace within 2.5 s */
    assert.ok(at(ride([{ s: 2 }, { s: 4, hz: 1.8, amp: 0.35 }]), 4.5).pace > 0.3);
});

test('a limp or an uneven stride still reads the step, not the stride', () => {
    const o = ride([{ s: 6, hz: 2.8, amp: 0.8, asym: 0.3 }]);
    assert.ok(Math.abs(last(o).hz - 2.8) < 0.15, 'the step ' + last(o).hz);
});

test('the face gone (stepped off, looked down at the belt): the pace holds a moment, then goes to 0', () => {
    const o = ride([{ s: 6, hz: 2.4, amp: 0.6 }, { s: 3, gone: true }]);
    assert.ok(at(o, 6.5).pace > 0.5, 'half a second without the face: it holds');
    assert.strictEqual(last(o).pace, 0, 'then 0');
    assert.doesNotThrow(() => { const P = C.tread(); P.feed({ y: NaN, size: 0.2 }, 1); P.feed({ y: 0.4, size: 0 }, 1.1); P.feed(null, 1.2); P.step(0.1); });
});

test('the jitter learnt in the lock-in: a still camera lets a smaller bounce count, a lock-in done walking still works', () => {
    const still = [], walk = []; let t = 0; const rnd = prng(3);
    for (let i = 0; i < 40; i++) { t += 1 / 15; still.push({ t, y: 2.25 + 0.004 * (rnd() - 0.5) }); walk.push({ t, y: 2.25 + 0.17 * Math.sin(2 * Math.PI * 1.8 * t) }); }
    const ns = C.noiseOf(still), nw = C.noiseOf(walk);
    assert.ok(ns <= 0.006, 'a still head ' + ns); assert.strictEqual(nw, C.TREAD.noiseMax, 'walking: never more than noiseMax');
    const small = { s: 6, hz: 2, amp: 0.07 };
    assert.ok(last(ride([small], { noise: 0.002, lock: { noise: ns } })).pace > 0.3, 'a small bounce counts with a still camera');
    assert.strictEqual(last(ride([small], { noise: 0.002, lock: { noise: 0.02 } })).pace, 0, 'not with a shaky one');
    assert.ok(last(ride([{ s: 6, hz: 1.8, amp: 0.35 }], { lock: { noise: nw } })).pace > 0.35, 'locked in walking, walking still counts');
});

/* ---------- the lock-in and the steering ---------- */
function face(o) {
    o = o || {}; const roll = o.roll || 0, k = o.scale || 1, cx = 0.5, cy = 0.45 + (o.dy || 0), lm = [];
    const put = (i, x, y) => { const a = -roll, X = x * k, Y = y * k; lm[i] = { x: cx + X * Math.cos(a) - Y * Math.sin(a), y: cy + X * Math.sin(a) + Y * Math.cos(a) }; };
    const F = C.F; put(F.RO, -0.1, 0); put(F.RI, -0.04, 0); put(F.LI, 0.04, 0); put(F.LO, 0.1, 0); put(F.NOSE, 0, 0.07); put(F.CHIN, 0, 0.16);
    return lm;
}
test('the head gives its height (y) too; the treadmill\'s lock-in holds 2.5 s and learns the rest and the jitter', () => {
    const h = C.read.head(face({ dy: 0.05 }), 1); assert.ok(Math.abs(h.y - 0.5) < 1e-9, 'the eyes\' height ' + h.y);
    assert.ok(C.read.head(face({ dy: 0.1 }), 1).y > h.y, 'lower in the picture: bigger');
    const cal = C.calib('treadmill', { hold: 2.5 }); let r = cal.out();
    assert.strictEqual(r.tot, 2.5); assert.strictEqual(cal.mode, 'treadmill');
    for (let i = 0; i < 80; i++) r = cal.step(C.read.head(face({ dy: 0.002 * Math.sin(i) }), 1), 1 / 30);
    assert.strictEqual(r.done, true);
    assert.ok(isFinite(r.rest.a) && isFinite(r.rest.size) && isFinite(r.rest.y) && r.rest.noise >= C.TREAD.noiseMin && r.rest.noise <= C.TREAD.noiseMax, JSON.stringify(r.rest));
    assert.strictEqual(C.calib('treadmill', { hold: 2.5 }).step(null, 1 / 30).need, 'see', 'no face: it says so');
});

test('steering on the treadmill: tilt the head like Head (a little calmer, a running head rocks); never a fast or slow move', () => {
    const DEG = Math.PI / 180, s = C.create({ mode: 'treadmill' }), at = o => C.read.head(face(o), 1);
    s.lock({ a: 0, size: at({}).size, y: 0.45 });
    let o; for (let i = 0; i < 30; i++) o = s.step(at({ roll: 2.5 * DEG }), 1 / 30); assert.strictEqual(o.x, 0, 'a rock at each step does nothing');
    for (let i = 0; i < 40; i++) o = s.step(at({ roll: 15 * DEG }), 1 / 30); assert.ok(o.x > 0.9, 'a clear tilt right');
    for (let i = 0; i < 40; i++) o = s.step(at({ roll: -15 * DEG }), 1 / 30); assert.ok(o.x < -0.9, 'and left');
    for (let i = 0; i < 40; i++) o = s.step(at({ scale: 1.3 }), 1 / 30); assert.deepStrictEqual([o.go, o.slow], [false, false], 'leaning in is not "faster": the pace is the speed');
    assert.ok(C.P.treadmill.dead > C.P.head.dead && C.P.treadmill.tau > C.P.head.tau);
    assert.deepStrictEqual(C.prefs({ mode: 'treadmill', sens: 2 }), { mode: 'treadmill', sens: 2 }, 'remembered like the other ways');
    assert.strictEqual(C.kindOf('treadmill'), 'face');
});

/* ---------- the weights ---------- */
/* a hand as the camera sees it: palm middle (cx, cy), p = palm length, a fist (fingers curled back over the palm) or open */
function hand(cx, cy, p, shape) {
    const lm = [], put = (i, x, y, z) => { lm[i] = { x: cx + x * p, y: cy + y * p, z: (z || 0) * p }; };
    put(0, 0, 0.55); put(1, -0.35, 0.4); put(2, -0.5, 0.2); put(3, -0.6, 0.05); put(4, -0.65, -0.1);
    [[5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]].forEach((f, k) => {
        const x = [-0.3, -0.1, 0.1, 0.3][k]; put(f[0], x, -0.45);
        if (shape === 'open') { put(f[1], x, -0.8); put(f[2], x, -1.05); put(f[3], x, -1.25); }
        else { put(f[1], x, -0.7, -0.2); put(f[2], x, -0.55, -0.45); put(f[3], x, -0.3, -0.4); }
    });
    return lm;
}
const FACE = { y: 0.3, size: 0.07 }, below = d => FACE.y + d * FACE.size, A = 4 / 3;
const pair = (s1, s2, d, o) => [hand(0.38, below(d == null ? 3 : d), 0.07, s1), hand(0.62, below(d == null ? 3 : d) + ((o && o.dy) || 0), (o && o.p2) || 0.07, s2)];

test('a fist: fingertips curled back to the palm; an open hand is not', () => {
    assert.strictEqual(C.fist(hand(0.5, 0.5, 0.08, 'fist'), A), true);
    assert.strictEqual(C.fist(hand(0.5, 0.5, 0.08, 'open'), A), false);
    const two = hand(0.5, 0.5, 0.08, 'fist'), o = hand(0.5, 0.5, 0.08, 'open'); [6, 7, 8, 10, 11, 12].forEach(i => { two[i] = o[i]; });
    assert.strictEqual(C.fist(two, A), false, 'two fingers out: not a fist');
    assert.strictEqual(C.fist(null, A), false); assert.strictEqual(C.fist(hand(0.5, 0.5, 0.08, 'fist').slice(0, 20), A), false);
});

test('holding weights: two fists in front at chest height yes; open hands, one fist, hands down at the hips no', () => {
    assert.strictEqual(C.holdingWeights(pair('fist', 'fist'), { asp: A, face: FACE }), true, 'two fists in front');
    assert.strictEqual(C.holdingWeights(pair('fist', 'fist', 1.2), { asp: A, face: FACE }), true, 'up at the shoulders too');
    assert.strictEqual(C.holdingWeights(pair('open', 'open'), { asp: A, face: FACE }), false, 'open hands');
    assert.strictEqual(C.holdingWeights(pair('fist', 'open'), { asp: A, face: FACE }), false, 'one fist');
    assert.strictEqual(C.holdingWeights([hand(0.4, below(3), 0.07, 'fist')], { asp: A, face: FACE }), false, 'one hand');
    assert.strictEqual(C.holdingWeights(pair('fist', 'fist', 8), { asp: A, face: FACE }), false, 'hands down at the hips');
    assert.strictEqual(C.holdingWeights(pair('fist', 'fist', -1), { asp: A, face: FACE }), false, 'over the head');
    assert.strictEqual(C.holdingWeights(pair('fist', 'fist', 3, { dy: 0.25 }), { asp: A, face: FACE }), false, 'one up, one down');
    assert.strictEqual(C.holdingWeights(pair('fist', 'fist', 3, { p2: 0.2 }), { asp: A, face: FACE }), false, 'one much nearer the camera');
    assert.strictEqual(C.holdingWeights([hand(0.5, below(3), 0.07, 'fist'), hand(0.502, below(3), 0.07, 'fist')], { asp: A, face: FACE }), false, 'never one hand twice');
    assert.strictEqual(C.holdingWeights(pair('fist', 'fist'), { asp: A }), true, 'no face this picture: the middle of the picture');
    assert.strictEqual(C.holdingWeights([hand(0.38, 0.95, 0.07, 'fist'), hand(0.62, 0.95, 0.07, 'fist')], { asp: A }), false, 'and not the bottom edge');
    assert.strictEqual(C.holdingWeights(null, { asp: A }), false); assert.strictEqual(C.holdingWeights([], {}), false);
    const three = pair('fist', 'fist').concat([hand(0.9, 0.9, 0.05, 'open')]);
    assert.strictEqual(C.holdingWeights(three, { asp: A, face: FACE }), true, 'someone else\'s hand in the picture changes nothing');
});

test('the shield: up after half a second held steady, a missed picture changes nothing, down 0.4 s after letting go', () => {
    const g = C.guard(), run = (v, s) => { let o; for (let i = 0; i < Math.round(s * 30); i++) o = g.step(v, 1 / 30); return o; };
    assert.strictEqual(run(true, 0.4).up, false, 'not yet');
    assert.ok(g.out().p > 0.7 && g.out().p < 1);
    run(null, 0.1); assert.strictEqual(run(true, 0.15).up, true, 'a picture without the hands does not start it again');
    assert.strictEqual(run(false, 0.3).up, true, 'let go a moment: still up');
    run(true, 0.1); assert.strictEqual(run(false, 0.3).up, true, 'held again: the time starts again');
    assert.strictEqual(run(false, 0.15).up, false, 'down after 0.4 s');
    run(true, 0.3); run(false, 0.3); assert.strictEqual(run(true, 0.3).up, false, 'let go longer than a picture: the half second starts again');
    g.reset(); assert.deepStrictEqual(g.out(), { up: false, p: 0 });
});

/* ---------- the ride: her speed from your pace, the shield (stream-ride.js, run in a sandbox) ---------- */
const cut = (src, name) => { const i = src.indexOf('function ' + name + '('); assert.ok(i >= 0, name); return src.slice(i, src.indexOf('\n}\n', i) + 2); };
test('in the ride: the pace sets her speed (standing she barely drifts, walking fast, running she flies), lets go after 0.6 s', () => {
    const P = sr.match(/const PACE = (\{[^}]+\});/); assert.ok(P, 'PACE');
    const ctx = vm.createContext({ performance: { now: () => ctx.T }, T: 1000, clamp: (v, a, b) => Math.max(a, Math.min(b, v)), key: { dx: 0, dy: 0, b: false }, V0: 26, jumps: 0, agains: 0, danger: true,
        G: { mode: 'ride', auto: false, leaving: false, air: null, cruise: 26 }, END: { classList: { contains: () => false } } });
    vm.runInContext('var PACE = ' + P[1] + '; var ext = { on: false, x: 0, go: false, slow: false, t: 0, hold: 0, pace: null, pt: 0, shield: false, st: 0 }; function dangerNear() { return danger; } function jump() { jumps++; } function again() { agains++; }\n' +
        cut(sr, 'paceBy') + cut(sr, 'shieldBy') + cut(sr, 'steerBy') + cut(sr, 'extTick'), ctx);
    const frame = (p, sh) => { ctx.T += 16; ctx.steerBy({ x: 0, go: false }); if (p !== undefined) ctx.paceBy(p); if (sh !== undefined) ctx.shieldBy(sh); ctx.extTick(0.016); return ctx.G; };
    const sp = p => frame({ v: p }).tread;
    assert.strictEqual(frame().tread, null, 'no pace: her own speed');
    assert.ok(sp(0) < 10, 'standing: she barely drifts');
    assert.ok(sp(0.45) >= 44 && sp(0.45) <= 60, 'walking: as fast as the fastest swipe (VMAX 46) or more ' + sp(0.45));
    assert.ok(sp(1) >= 90, 'running: she flies ' + sp(1));
    assert.ok(sp(1) / 26 > 3.4 && sp(1) > sp(0.8) && sp(0.8) > sp(0.5), 'far beyond her own pace, and faster with yours');
    assert.ok(frame({ v: 1 }).beat > frame({ v: 0.3 }).beat && frame({ v: 0.3 }).beat > 1, 'her beat speeds up with it');
    assert.strictEqual(sp(0.6) != null && ctx.key.dy, 0, 'never the swipe speed (no faster / slower spam)');
    frame({ v: 0.8 }); ctx.T += 700; ctx.steerBy({ x: 0 }); ctx.extTick(0.016); assert.strictEqual(ctx.G.tread, null, 'not told for 0.6 s: let go');
    frame({ v: 0.8 }); frame(null); assert.strictEqual(ctx.G.tread, null, 'null lets go at once');
    frame(0.5); assert.ok(ctx.G.tread > 30, 'a plain number works too');
    ctx.G.auto = true; assert.strictEqual(frame({ v: 1 }).tread, null, 'never the autoplay'); ctx.G.auto = false;
    /* the shield: she does not jump the red cells, she rides into them */
    ctx.jumps = 0; frame(undefined, false); assert.strictEqual(ctx.jumps, 1, 'without it, she jumps by herself as always');
    frame(undefined, true); assert.strictEqual(ctx.G.shield, true); const j = ctx.jumps; frame(undefined, true); assert.strictEqual(ctx.jumps, j, 'with it, no jump');
    ctx.T += 700; ctx.extTick(0.016); assert.strictEqual(ctx.G.shield, false, 'not told for 0.6 s: down');
    ctx.G.auto = true; frame(undefined, true); assert.strictEqual(ctx.G.shield, false, 'never the autoplay');
});

test('a red cell on the shield bounces off with a spark: no bump, no light lost, speed and catches kept; without it, it hurts as before', () => {
    const noop = () => { }, ctx = vm.createContext({ G: null, shake: 0, sounds: [], pops: 0, spilled: 0, hurt: 0,
        cellM: { setMatrixAt: noop, instanceMatrix: {} }, M4: { makeScale: () => 0 }, cellGlow: { geometry: { attributes: { position: { setXYZ: noop } } } },
        tmp: { fromBufferAttribute: noop }, tmpN: { copy: () => ({ multiplyScalar: () => 0 }) }, F: { d: {} }, CY: [], RE: [], COMBO: { classList: { remove: noop } },
        HURT: { classList: { add: () => { ctx.hurt++; }, remove: noop } }, setTimeout: noop, navigator: {}, RM: () => true, Math,
        SND: (k, a) => ctx.sounds.push(k + ':' + a), pop: () => { ctx.pops++; }, setScore: noop, spill: n => { ctx.spilled += n; } });
    vm.runInContext(cut(sr, 'hit'), ctx);
    const fresh = shield => ({ shield, boostOn: false, pad: 0, score: 40, hits: 0, combo: 7, mult: 2, v: 60, hitT: 0, lost: 0, age: 5, shielded: 0, shF: 0 });
    ctx.G = fresh(true); const it = { ci: 0 }; ctx.hit(it);
    assert.deepStrictEqual([ctx.G.hits, ctx.G.score, ctx.G.v, ctx.G.combo, ctx.G.mult, ctx.G.lost, ctx.G.hitT, ctx.spilled, ctx.hurt], [0, 40, 60, 7, 2, 0, 0, 0, 0], 'nothing lost');
    assert.deepStrictEqual([ctx.G.shielded, ctx.G.shF, it.got, ctx.pops, ctx.sounds[0]], [1, 1, true, 1, 'hit:true'], 'a spark, the shield flashes, the soft sound');
    ctx.G = fresh(false); ctx.hit({ ci: 1 });
    assert.deepStrictEqual([ctx.G.hits, ctx.G.score, ctx.G.v, ctx.G.combo], [1, 37, 30, 0], 'without the shield: a bump as before');
    const h = cut(sr, 'hit'); assert.ok(h.indexOf('if (G.shield)') < h.indexOf('if (G.boostOn || G.pad > 0)') && h.indexOf('if (G.shield)') < h.indexOf('G.hits++'));
});

test('the ride shows the shield (a glowing round in front of her, only in the ride), says it once, and passes the beat to her body', () => {
    assert.ok(sr.includes('shS = new T3.Sprite(new T3.SpriteMaterial({ map: canvasTex(256, 256, paintShield)') && sr.includes('SC.add(shS);'), 'made once with the scene');
    const t = cut(sr, 'shieldTick');
    assert.ok(t.includes("const want = G.shield && G.mode === 'ride' ? 1 : 0;") && t.includes('shS.position.copy(jel.position).addScaledVector(SHV, 2.4);'), 'in front of her, in the ride');
    assert.ok(t.includes('(RM() ? 1 : 1 + Math.sin(G.t * 4) * .025)'), 'still under Reduce Motion');
    assert.ok(sr.includes("if (G.mode !== 'ride' && G.mode !== 'end' && shS.visible) { shS.visible = false; G.shK = 0; }") && sr.includes('if (shS) shS.visible = false; jel.userData.beat = 1;'), 'never at Home, in a world or her eyes');
    assert.ok(sr.includes("if (!G.hints.shield && G.shield) { G.hints.shield = 1; hint(TX.shield, 2.6, 'shield'); }"));
    for (const w of ['Shield up: the red cells bounce off', 'Schild an: die roten Zellen prallen ab', 'Escudo activo: las células rojas rebotan']) assert.ok(sr.includes(w), w);
    assert.ok(sr.includes('const tgt = (G.tread != null ? G.tread : G.cruise) - fr.d.y * 8'), 'the pace is the speed she rides at');
    assert.ok(sr.includes('if (!G.hints.speed && G.t > 6 && G.tread == null)'), 'no "swipe up for speed" while your pace is her speed');
    assert.ok(sr.includes('G.ph = (G.ph + dt * 7 * G.beat) % (TAU * 100);') && sr.includes('jel.userData.beat = G.beat;'), 'her beat');
    assert.ok(jh.includes('swimStep(RD.swim, dt * clamp(+(sp.userData && sp.userData.beat) || 1, 1, 3),'), 'her body\'s stroke too (1 = as always)');
    assert.ok(sr.includes('pace: v => { if (R && R.on()) R.pace(v); }, shield: on => { if (R && R.on()) R.shield(on); },') && sr.includes('pace: paceBy, shield: shieldBy,'), 'LowiStreamRide.pace / shield');
});

/* ---------- the controller: the fifth way (ride-hands-free.js, by its source) ---------- */
test('Treadmill is the fifth way: on the page and in the switcher with what it gives, every word in EN, DE and ES', () => {
    for (const w of ["treadmill: T('Treadmill', 'Laufband', 'Cinta de correr')",
        "ben: T('Walk or run: she goes ten times as fast. Hold your weights up: a shield.', 'Geh oder lauf: sie ist zehnmal so schnell. Halt deine Hanteln hoch: ein Schild.', 'Camina o corre: ella va diez veces más rápido. Levanta tus pesas: un escudo.')",
        "shieldOn: T('Shield up', 'Schild an', 'Escudo activo')",
        "treadmill: { t: T('Start walking', 'Geh los', 'Empieza a caminar')",
        "tread: T('I can\\'t see your face. Put the phone where it sees you.'",
        "treadmill: T('walk', 'geh', 'camina')"]) assert.ok(hf.includes(w), w);
    /* each treadmill line in the three languages, all different */
    const lines = [...hf.matchAll(/\n            treadmill: T\('((?:[^'\\]|\\.)+)', '((?:[^'\\]|\\.)+)', '((?:[^'\\]|\\.)+)'\)/g)];
    assert.strictEqual(lines.length, 2, 'how (the page) and use (after the lock-in)');
    for (const m of lines) assert.ok(m[1] !== m[2] && m[2] !== m[3] && m[1] !== m[3], m[1]);
    assert.ok(hf.includes("const wayHtml = (m, t) => ICON[m] + (tread(m) ? '<span class=\"hf-mt\"><b>'") && hf.includes("+ wayHtml(m, t) + '</button>'") && hf.includes("+ wayHtml(m) + '</button>'"), 'its name and what it gives, on the page and in the switcher');
    assert.ok(hf.includes("const sm = b.querySelector('small'); if (sm) sm.textContent = t.ben;"));
    assert.ok(/#hfPage \.hf-mode\[data-mode="treadmill"\]\{grid-column:1\/-1/.test(hf) && /#hfSw \.hfw-m\[data-mode="treadmill"\]\{grid-column:1\/-1;[^}]*min-height:56px/.test(hf), 'a whole row, a real touch target');
    assert.ok(hf.includes("treadmill: '<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\">") && hf.includes("shield: '<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\">"), 'its icon, and the shield\'s');
});

test('on a small phone Start still fits with five ways: a short screen shows the Treadmill row as just its name, the smallest closes the gaps', () => {
    /* checked in the browser: Start fully on screen for every way in EN, DE and ES at 320x568 and 375x667 */
    const s700 = hf.slice(hf.indexOf('@media (max-height:700px){#hfPage'));
    assert.ok(s700.slice(0, s700.indexOf("}' +")).includes('#hfPage .hf-mt small{display:none}'), 'under 700 px high the benefit line goes (the line under the ways says what it does)');
    assert.ok(hf.includes("'@media (max-height:600px){#hfPage .hf-in{gap:5px}#hfPage .hf-modes{gap:6px}#hfPage .hf-mode{min-height:44px}}'"), 'under 600 px the gaps close a little, every way still a 44 px target');
    assert.ok(!/#hfSw[^{]*\.hf-mt small\{display:none/.test(hf), 'the switcher always shows what it gives');
});

test('the controller: the face read often enough for a running step, the hand model after the lock-in and only beside it, the shield in the pill', () => {
    assert.ok(hf.includes("if (tread(md) && !S.cal) S.pc.feed(S.m, now / 1000);"), 'the head\'s height feeds the pace (never during the lock-in)');
    assert.ok(hf.includes('(tread(md) ? Math.max(40, Math.min(90, S.cost * 2)) : Math.max(50, Math.min(170, S.cost * 2.5)))'), 'at least about 11 pictures a second on the treadmill');
    const w = cut(hf.replace(/\n    \}\n/g, '\n}\n'), 'weights');
    assert.ok(w.includes("model('hand').then(") && w.includes('S.hErr = true') && w.includes('if (S.cal || S.fake) return;'), 'the hand model loads on its own after the lock-in; if it fails, no shield and nothing else changes');
    assert.ok(w.includes('Math.max(180, Math.min(400, S.hcost * 6))'), 'a few times a second at most');
    assert.ok(hf.includes('g = S.gd.step(now - S.holdT < 700 ? S.hold : null, dt);'), 'an old reading is no reading');
    assert.ok(hf.includes("if (riding() && tread(mode())) { S.goT = 0; S.mine = false; try { if (r && r.steer) { r.steer(o.seen ? { x: o.x, go: false, slow: false } : null); if (r.pace) r.pace(o.pace != null ? { v: o.pace } : null); if (r.shield) r.shield(!!o.shield); } } catch (e) { } return; }"), 'in the ride: tilt, pace and shield; never the fast move');
    assert.ok(hf.includes("S.out.go = p.pace >= 0.3;"), 'walking is its "go": two seconds of it start the ride where "play" cannot be heard');
    assert.ok(hf.includes('if (r && r.pace) r.pace(null); if (r && r.shield) r.shield(false);'), 'let go: no pace, no shield');
    assert.ok(hf.includes('S.steer.lock(r.rest, r.gaze); S.pc.lock(r.rest);') && hf.includes('S.steer.lock(S.keep.rest, S.keep.gaze); S.pc.lock(S.keep.rest);'), 'the lock-in\'s jitter goes to the pace');
    assert.ok(hf.includes("const shUp = tread(md) && !!S.out.shield") && hf.includes("(shUp ? '. ' + t.shieldOn : '')"), 'the pill shows the shield and says it');
    assert.ok(hf.includes('const lostK = m => handy(m) ? \'hand\' : tread(m) ? \'tread\' : \'head\';'));
});

test('no XP, nothing new kept, nothing sent: the camera rules are the same', () => {
    assert.ok(!/award|lowi:reward|ledger|\.xp\b|addxp/i.test(hf), 'no XP in the controller');
    assert.strictEqual((hf.match(/localStorage\.setItem\(/g) || []).length, 1, 'only the way and the sensitivity');
    assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon|WebSocket|toDataURL|MediaRecorder|captureStream|drawImage/.test(hf));
    const sh = cut(sr, 'paceBy') + cut(sr, 'shieldBy') + cut(sr, 'shieldTick');
    assert.ok(!/award|ledger|\.xp\b|localStorage/i.test(sh), 'the ride pays nothing for it');
});

test('steered by the camera (Treadmill, Head, Hand...) the ride does not tell you to swipe; with touch it still does', () => {
    assert.match(sr, /if \(!ext\.on\) hint\(TX\.steer, 2\.6\);/);
    assert.doesNotMatch(sr.replace(/if \(!ext\.on\) hint\(TX\.steer, 2\.6\);/, ''), /hint\(TX\.steer\b/);
});
