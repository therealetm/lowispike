/* LOWiSPIKE · play without hands: the steering maths (9 Dec 2026). Emmanuel: "for disabled people, for like me, my left arm is
   paralyzed ... I want to be able to control my companion ... with my eyes, or with my head, or with my hands not touching the
   screen ... Just a little tilt, and it's sensitive. Or we can even set the sensitivity ... if I want to speed through it, I push my
   fingers forward. When it comes to the head, I tilt forward. And with my eyes, I squint."

   Pure: no camera, no DOM. ride-hands-free.js feeds it what the phone's own camera model found in one picture (MediaPipe face or
   pose landmarks: x and y from 0 to 1 across the picture as the camera sees it, not mirrored) and gets back how far to steer
   (x: -1 left .. 1 right, as the player feels left and right) and whether to go fast (go).

   read.head / read.eyes / read.hand turn landmarks into two plain measures: a (which way, the player's right is +) and g (how much
   of the "go fast" move, measured against the player's own rest). create() turns those into steering:
   - the rest: the first half second of seeing you is "straight ahead" (a phone held a little crooked, a head that always leans a
     little, eyes that are always a little narrow are all fine); while you hold still it follows slowly, so it never drifts off.
   - a dead zone: below it nothing moves (breathing, a nod, a glance at the score).
   - sensitivity 1 to 5: how small a move is a full turn (5: about half of 3; 1: almost double).
   - smoothing: the same in time whatever the camera's frame rate.
   - go fast: on when the move is held for a moment (a blink is not a squint), off again well below that (no flicker).
   - lost: no face or hand for 0.4 s lets go of everything.
   Tested in tests/ride-hands-free.test.cjs with made-up landmarks. */
(function (root) {
    'use strict';
    const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
    const MODES = ['head', 'eyes', 'hand'];
    /* sensitivity 1..5 -> how much smaller the move may be */
    const GAIN = [0.6, 0.8, 1, 1.35, 1.8];
    const sens = n => clamp(Math.round(+n || 3), 1, 5);
    const gain = n => GAIN[sens(n) - 1];
    /* per way of steering, at sensitivity 3: dead = the move that still does nothing, full = the move that is a full turn (head:
       radians of tilt, about 2 and 11 degrees; eyes: share of the eye's travel; hand: shoulder widths), tau = smoothing time (s),
       dwell = how long the go move must be held (s) */
    const P = {
        head: { dead: 0.035, full: 0.19, tau: 0.12, dwell: 0.22, gOn: 0.6, gOff: 0.3 },
        eyes: { dead: 0.09, full: 0.42, tau: 0.22, dwell: 0.38, gOn: 0.6, gOff: 0.3 },
        hand: { dead: 0.06, full: 0.42, tau: 0.1, dwell: 0.22, gOn: 0.6, gOff: 0.3 }
    };
    const CAL_S = 0.5, LOST_S = 0.4, DRIFT_S = 9;

    /* ---------- reading the landmarks ---------- */
    const ok = p => !!p && isFinite(p.x) && isFinite(p.y);
    const dist = (a, b, asp) => Math.hypot((a.x - b.x) * asp, a.y - b.y);
    /* MediaPipe face mesh points: 33 and 263 the outer corners of the eyes (33 is the player's right eye), 133 and 362 the inner
       corners, 1 the tip of the nose, 152 the chin, 159/145 and 386/374 the lids, 468 and 473 the middles of the irises */
    const F = { RO: 33, RI: 133, LI: 362, LO: 263, NOSE: 1, CHIN: 152, RUP: 159, RDN: 145, LUP: 386, LDN: 374, RIRIS: 468, LIRIS: 473 };
    /* the head: a = its tilt to the side (radians; the player's right ear towards the right shoulder is +). The go move is leaning
       in (the face gets bigger: size) or bowing the head (the nose sinks towards the chin: bow); g is worked out against the rest. */
    function head(lm, asp) {
        asp = asp > 0 ? asp : 1;
        if (!lm || !ok(lm[F.RO]) || !ok(lm[F.LO]) || !ok(lm[F.NOSE]) || !ok(lm[F.CHIN])) return null;
        const r = lm[F.RO], l = lm[F.LO], dx = (l.x - r.x) * asp, dy = l.y - r.y, size = Math.hypot(dx, dy);
        if (size < 1e-4) return null;
        const mx = (r.x + l.x) / 2, my = (r.y + l.y) / 2, ux = -dy / size, uy = dx / size;   /* down the face, at right angles to the eyes */
        const along = p => ((p.x - mx) * asp) * ux + (p.y - my) * uy;
        const chin = along(lm[F.CHIN]);
        return { a: -Math.atan2(dy, dx), size, bow: chin > 1e-4 ? along(lm[F.NOSE]) / chin : 0 };
    }
    function headG(m, rest) { return Math.max((m.size / rest.size - 1) / 0.1, (m.bow - rest.bow) / 0.09); }
    /* the eyes. With the model's own eye scores (blend: { eyeLookOutLeft, eyeLookInLeft, eyeLookOutRight, eyeLookInRight,
       eyeSquintLeft, eyeSquintRight, eyeBlinkLeft, eyeBlinkRight }, 0..1, "Left" = the player's left eye) a is how far both eyes look
       to the player's right, and narrow is how narrow they are. Without them: where the irises sit between the corners of the eyes,
       and how far the lids are apart. Honest limit: this reads left, right and narrow, not the spot on the screen you look at. */
    function eyes(lm, blend, asp) {
        asp = asp > 0 ? asp : 1;
        if (blend && isFinite(blend.eyeLookOutLeft) && isFinite(blend.eyeLookInRight)) {
            const n = k => clamp(+blend[k] || 0, 0, 1);
            const right = (n('eyeLookInLeft') + n('eyeLookOutRight')) / 2, left = (n('eyeLookOutLeft') + n('eyeLookInRight')) / 2;
            const sq = (n('eyeSquintLeft') + n('eyeSquintRight')) / 2, bl = Math.min(0.7, (n('eyeBlinkLeft') + n('eyeBlinkRight')) / 2);
            return { a: right - left, narrow: 0.6 * sq + 0.4 * bl, blend: true };
        }
        if (!lm || !ok(lm[F.RIRIS]) || !ok(lm[F.LIRIS]) || !ok(lm[F.RO]) || !ok(lm[F.RI]) || !ok(lm[F.LI]) || !ok(lm[F.LO])) return null;
        const pos = (iris, a, b) => { const w = (b.x - a.x); return Math.abs(w) < 1e-5 ? 0 : (iris.x - a.x) / w - 0.5; };   /* -0.5 at one corner, 0.5 at the other, along the picture's x */
        /* the picture is not mirrored: the player's right is the picture's left, so an iris further left in the picture looks right */
        const g = -(pos(lm[F.RIRIS], lm[F.RO], lm[F.RI]) + pos(lm[F.LIRIS], lm[F.LI], lm[F.LO])) / 2;
        const open = (up, dn, a, b) => { const w = dist(a, b, asp); return w < 1e-5 || !ok(up) || !ok(dn) ? 0.3 : dist(up, dn, asp) / w; };
        const o = (open(lm[F.RUP], lm[F.RDN], lm[F.RO], lm[F.RI]) + open(lm[F.LUP], lm[F.LDN], lm[F.LI], lm[F.LO])) / 2;
        return { a: g * 2.2, narrow: clamp(1 - o / 0.32, 0, 1), blend: false };
    }
    function eyesG(m, rest) { return (m.narrow - rest.narrow) / 0.2; }
    /* the hand, from the body model the Move mirror already uses (pose landmarks: 11/12 shoulders, 15/16 wrists, 19/20 index fingers,
       "left" = the player's left). The hand that is held up (its wrist above the elbow line: higher than the shoulders' height plus
       a little) and seen best is the one. a = where it is, in shoulder widths, the player's right +; size = wrist to fingertip against
       the shoulders (bigger = pushed towards the camera). The first place it is held is its middle (the rest). */
    function hand(lm, asp) {
        asp = asp > 0 ? asp : 1;
        if (!lm || !ok(lm[11]) || !ok(lm[12])) return null;
        const sw = dist(lm[11], lm[12], asp); if (sw < 0.02) return null;
        const sy = (lm[11].y + lm[12].y) / 2, vis = p => p && p.visibility != null ? +p.visibility : 1;
        let best = null;
        [[15, 19], [16, 20]].forEach(([w, i]) => {
            const wp = lm[w], ip = lm[i]; if (!ok(wp) || !ok(ip) || vis(wp) < 0.5) return;
            if (wp.y > sy + sw * 0.35) return;   /* hanging down or in the lap: not held up */
            const v = vis(wp) + (sy - wp.y); if (!best || v > best.v) best = { v, wp, ip, side: w === 15 ? 'left' : 'right' };
        });
        if (!best) return null;
        const hx = (best.wp.x + best.ip.x) / 2;
        return { a: -(hx * asp) / sw, size: Math.max(1e-4, dist(best.wp, best.ip, asp)) / sw, side: best.side };
    }
    function handG(m, rest) { return (m.size / rest.size - 1) / 0.22; }
    const GO = { head: headG, eyes: eyesG, hand: handG };
    const KEYS = { head: ['a', 'size', 'bow'], eyes: ['a', 'narrow'], hand: ['a', 'size'] };

    /* ---------- from a measure to steering ---------- */
    /* how far to steer for a move v away from the rest: nothing inside the dead zone, then evenly up to a full turn */
    function shape(v, mode, s) {
        const p = P[mode] || P.head, k = gain(s), dead = p.dead / k, full = p.full / k, m = Math.abs(v);
        if (!(m > dead)) return 0;
        return (v < 0 ? -1 : 1) * clamp((m - dead) / (full - dead), 0, 1);
    }
    function create(o) {
        o = o || {};
        const S = { mode: MODES.indexOf(o.mode) >= 0 ? o.mode : 'head', sens: sens(o.sens), rest: null, cal: null, calT: 0, x: 0, go: false, goT: 0, g: 0, lost: 0, seen: false, side: '' };
        function reset() { S.rest = null; S.cal = null; S.calT = 0; S.x = 0; S.go = false; S.goT = 0; S.g = 0; S.seen = false; S.side = ''; }
        function out() { return { x: S.x, go: S.go, seen: S.seen, ready: !!S.rest, g: S.g }; }
        /* m: what read.<mode> gave for this picture (null: nobody there), dt: seconds since the last one */
        function step(m, dt) {
            dt = clamp(+dt || 0, 0, 0.25);
            const p = P[S.mode], keys = KEYS[S.mode];
            if (!m || !keys.every(k => isFinite(m[k]))) {
                S.lost += dt;
                if (S.lost >= LOST_S) { S.seen = false; S.x = 0; S.go = false; S.goT = 0; S.g = 0; if (S.mode === 'hand') { S.rest = null; S.cal = null; S.calT = 0; } }   /* a hand put down and held up again finds its middle anew */
                return out();
            }
            S.lost = 0; S.seen = true;
            if (S.mode === 'hand' && m.side && S.side && m.side !== S.side) { S.rest = null; S.cal = null; S.calT = 0; }   /* the other hand: its own middle */
            S.side = m.side || '';
            if (!S.rest) {   /* the first half second is "straight ahead" */
                if (!S.cal) { S.cal = {}; keys.forEach(k => { S.cal[k] = 0; }); S.cal.n = 0; }
                keys.forEach(k => { S.cal[k] += m[k]; }); S.cal.n++; S.calT += Math.max(dt, 1e-3);
                if (S.calT >= CAL_S && S.cal.n >= 3) { S.rest = {}; keys.forEach(k => { S.rest[k] = S.cal[k] / S.cal.n; }); S.cal = null; }
                return out();
            }
            const want = shape(m.a - S.rest.a, S.mode, S.sens);
            S.x += (want - S.x) * (1 - Math.exp(-dt / p.tau));
            if (Math.abs(S.x) < 1e-3 && want === 0) S.x = 0;
            /* go fast: against the rest, easier with more sensitivity; held for a moment to switch on, well below to switch off */
            const g = GO[S.mode](m, S.rest) * Math.sqrt(gain(S.sens)); S.g = clamp(g, -1, 2);
            if (!S.go) { S.goT = g >= p.gOn ? S.goT + dt : 0; if (S.goT >= p.dwell) { S.go = true; S.goT = 0; } }
            else if (g < p.gOff) { S.go = false; S.goT = 0; }
            /* holding still, the rest follows slowly (the phone sinks in the hand, the light changes); never while you steer or go */
            if (want === 0 && !S.go && g < p.gOff && S.mode !== 'hand') { const k = 1 - Math.exp(-dt / DRIFT_S); keys.forEach(key => { S.rest[key] += (m[key] - S.rest[key]) * k; }); }
            return out();
        }
        return { step, reset, out, set: v => { v = v || {}; if (v.sens != null) S.sens = sens(v.sens); if (v.mode && MODES.indexOf(v.mode) >= 0 && v.mode !== S.mode) { S.mode = v.mode; reset(); } }, state: () => ({ mode: S.mode, sens: S.sens, rest: S.rest ? Object.assign({}, S.rest) : null, lost: S.lost }) };
    }
    /* what is remembered on the phone: the way and the sensitivity, nothing else (never that the camera was on, never a picture) */
    function prefs(v) { v = v && typeof v === 'object' ? v : {}; return { mode: MODES.indexOf(v.mode) >= 0 ? v.mode : 'head', sens: sens(v.sens) }; }
    /* the blendshape list the face model gives ([{ categoryName, score }]) as a plain { name: score } */
    function blendMap(cats) { const o = {}; (cats || []).forEach(c => { if (c && c.categoryName) o[c.categoryName] = +c.score || 0; }); return o; }

    const api = { MODES, GAIN, P, CAL_S, LOST_S, F, read: { head, eyes, hand }, shape, create, prefs, blendMap, gain, sens };
    if (typeof module === 'object' && module.exports) module.exports = api;
    if (root) root.LowiHandsFreeCore = api;
})(typeof window !== 'undefined' ? window : null);
