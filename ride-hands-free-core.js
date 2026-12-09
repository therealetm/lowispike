/* LOWiSPIKE · play without hands: the steering maths (9 Dec 2026). Emmanuel: "for disabled people, for like me, my left arm is
   paralyzed ... I want to be able to control my companion ... with my eyes, or with my head, or with my hands not touching the
   screen ... Just a little tilt, and it's sensitive. Or we can even set the sensitivity ... if I want to speed through it, I push my
   fingers forward. When it comes to the head, I tilt forward. And with my eyes, I squint."

   Second round, same day (his video from bed: the phone above his face, his hand close to the lens, his face always in view):
   "it's illogical because the person has to look off screen ... it needs to be sensitive enough so it sees where the person is
   looking on the screen ... just like Apple, how the Face ID thingy ... with the hands ... it's not just the hand that it's going to
   see. Most of the time it's going to see the person's face and their hands ... you have to show 5 fingers, do the high five first
   ... then it calibrates ... handprint ID ... it works, no matter what the fingers are doing ... we should give them a finger
   option ... point or move to left, to the right, forward, backwards. Backwards is slowing down, forward is speeding, and that
   applies to everything ... the squinting, the opening is slowing down, squinting is fast, and then where it looks is where it goes."

   Pure: no camera, no DOM. ride-hands-free.js feeds it what the phone's own camera models found in one picture (MediaPipe face
   landmarks + eye scores, or hand landmarks: x and y from 0 to 1 across the picture as the camera sees it, not mirrored) and gets
   back how far to steer (x: -1 left .. 1 right, as the player feels left and right), go (faster), slow (slower) and, for the eyes,
   the spot on the screen being looked at (sx, sy: 0..1 across and down the screen).

   Four ways:
   - head:   tilt left / right steers; lean in (the face gets bigger) = faster, lean back = slower.
   - eyes:   where you look ON THE SCREEN is where she goes (learnt by looking at five dots: calib); squint = faster, eyes wide = slower.
   - hand:   the hand landmarker (never the face): the palm's middle steers, whatever the fingers do; pushed towards the phone (the
             palm looks bigger) = faster, pulled back = slower. Locked by a high five.
   - finger: one pointing finger; its tip steers; pushed forward (towards the phone, or up the picture) = faster, back = slower.

   calib(mode) is the "Face ID" moment: it says how far the lock-in is (0..1) and, for the eyes, which dot to look at; when done it
   hands create().lock() the rest (and the eyes' fitted gaze map). Without it, create() still finds "straight ahead" by itself in the
   first half second (as the first version did).
   create() turns measures into steering: a dead zone, sensitivity 1 to 5, smoothing the same in time whatever the frame rate, the
   fast / slow move held for a moment (a blink is not a squint) and let go well below (no flicker), and no face / hand for 0.4 s lets
   go of everything. Tested in tests/ride-hands-free.test.cjs and tests/ride-hands-free-calib.test.cjs with made-up landmarks. */
(function (root) {
    'use strict';
    const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
    const MODES = ['head', 'eyes', 'hand', 'finger'];
    const FACE = { head: 1, eyes: 1 };
    /* sensitivity 1..5 -> how much smaller the move may be */
    const GAIN = [0.6, 0.8, 1, 1.35, 1.8];
    const sens = n => clamp(Math.round(+n || 3), 1, 5);
    const gain = n => GAIN[sens(n) - 1];
    /* per way of steering, at sensitivity 3: dead = the move that still does nothing, full = the move that is a full turn (head:
       radians of tilt, about 2 and 11 degrees; eyes: share of the screen's width away from the middle (with the gaze map), or of the
       eye's travel (without it); hand / finger: share of the camera picture's width), tau = smoothing time (s), dwell = how long the
       fast / slow move must be held (s), gOn / gOff: where it switches on and off again */
    const P = {
        head: { dead: 0.035, full: 0.19, tau: 0.12, dwell: 0.22, gOn: 0.6, gOff: 0.3 },
        eyes: { dead: 0.09, full: 0.42, tau: 0.22, dwell: 0.38, gOn: 0.6, gOff: 0.3 },
        gaze: { dead: 0.06, full: 0.3, tau: 0.2 },
        hand: { dead: 0.025, full: 0.16, tau: 0.1, dwell: 0.22, gOn: 0.6, gOff: 0.3 },
        finger: { dead: 0.02, full: 0.13, tau: 0.09, dwell: 0.22, gOn: 0.6, gOff: 0.3 }
    };
    const CAL_S = 0.5, LOST_S = 0.4, LOST_HAND_S = 0.7, DRIFT_S = 9;   /* the hand model misses more pictures of a hand near the lens than the face model misses a face */

    /* ---------- reading the landmarks ---------- */
    const ok = p => !!p && isFinite(p.x) && isFinite(p.y);
    const dist = (a, b, asp) => Math.hypot((a.x - b.x) * asp, a.y - b.y);
    /* MediaPipe face mesh points: 33 and 263 the outer corners of the eyes (33 is the player's right eye), 133 and 362 the inner
       corners, 1 the tip of the nose, 152 the chin, 159/145 and 386/374 the lids, 468 and 473 the middles of the irises */
    const F = { RO: 33, RI: 133, LI: 362, LO: 263, NOSE: 1, CHIN: 152, RUP: 159, RDN: 145, LUP: 386, LDN: 374, RIRIS: 468, LIRIS: 473 };
    /* the face's own frame: the eyes' midpoint, along the eyes (across) and down the face (along) */
    function frame(lm, asp) {
        const r = lm[F.RO], l = lm[F.LO], dx = (l.x - r.x) * asp, dy = l.y - r.y, size = Math.hypot(dx, dy);
        if (size < 1e-4) return null;
        const mx = (r.x + l.x) / 2, my = (r.y + l.y) / 2, ex = dx / size, ey = dy / size, ux = -dy / size, uy = dx / size;
        return { size, dx, dy, across: p => ((p.x - mx) * asp) * ex + (p.y - my) * ey, along: p => ((p.x - mx) * asp) * ux + (p.y - my) * uy };
    }
    /* the head: a = its tilt to the side (radians; the player's right ear towards the right shoulder is +); size = how big the face
       is (bigger = leaning in); bow = how far the nose sank towards the chin; yaw / pitch: where the nose points (for the gaze map) */
    function head(lm, asp) {
        asp = asp > 0 ? asp : 1;
        if (!lm || !ok(lm[F.RO]) || !ok(lm[F.LO]) || !ok(lm[F.NOSE]) || !ok(lm[F.CHIN])) return null;
        const f = frame(lm, asp); if (!f) return null;
        const chin = f.along(lm[F.CHIN]), nose = f.along(lm[F.NOSE]);
        return { a: -Math.atan2(f.dy, f.dx), size: f.size, bow: chin > 1e-4 ? nose / chin : 0, yaw: -f.across(lm[F.NOSE]) / f.size, pitch: nose / f.size };
    }
    /* fast (+) / slow (-) with the head: leaning in or back (the face 10 % bigger or smaller is a full move); bowing also goes fast */
    function headG(m, rest) { const s = (m.size / rest.size - 1) / 0.1, b = (m.bow - rest.bow) / 0.09; return b > s && b > 0 ? b : s; }
    /* the eyes. With the model's own eye scores (blend: eyeLookOut/In/Up/Down, eyeSquint, eyeBlink, eyeWide, "Left" = the player's
       left eye): a is how far both eyes look to the player's right, v how far up; narrow how narrow (squint, half shut) minus how
       wide. Without them: where the irises sit between the corners of the eyes, and how far the lids are apart. f is the feature
       list the lock-in maps to the screen: [looks right, looks up, iris across, iris down, nose yaw, nose pitch]. */
    function eyes(lm, blend, asp) {
        asp = asp > 0 ? asp : 1;
        let a = null, v = 0, narrow = null, bl = false;
        if (blend && isFinite(blend.eyeLookOutLeft) && isFinite(blend.eyeLookInRight)) {
            const n = k => clamp(+blend[k] || 0, 0, 1);
            const right = (n('eyeLookInLeft') + n('eyeLookOutRight')) / 2, left = (n('eyeLookOutLeft') + n('eyeLookInRight')) / 2;
            const up = (n('eyeLookUpLeft') + n('eyeLookUpRight')) / 2, down = (n('eyeLookDownLeft') + n('eyeLookDownRight')) / 2;
            const sq = (n('eyeSquintLeft') + n('eyeSquintRight')) / 2, bk = Math.min(0.7, (n('eyeBlinkLeft') + n('eyeBlinkRight')) / 2), wide = (n('eyeWideLeft') + n('eyeWideRight')) / 2;
            a = right - left; v = up - down; narrow = 0.6 * sq + 0.4 * bk - 0.8 * wide; bl = true;
        }
        let ix = 0, iy = 0, yaw = 0, pitch = 0;
        if (lm && ok(lm[F.RIRIS]) && ok(lm[F.LIRIS]) && ok(lm[F.RO]) && ok(lm[F.RI]) && ok(lm[F.LI]) && ok(lm[F.LO])) {
            const pos = (iris, p, q) => { const w = (q.x - p.x); return Math.abs(w) < 1e-5 ? 0 : (iris.x - p.x) / w - 0.5; };   /* -0.5 at one corner, 0.5 at the other, along the picture's x */
            /* the picture is not mirrored: the player's right is the picture's left, so an iris further left in the picture looks right */
            ix = -(pos(lm[F.RIRIS], lm[F.RO], lm[F.RI]) + pos(lm[F.LIRIS], lm[F.LI], lm[F.LO])) / 2;
            const fr = frame(lm, asp);
            if (fr) {
                const mid = (p, q) => ({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 });
                const dn = (iris, p, q) => (fr.along(iris) - fr.along(mid(p, q))) / fr.size;   /* the iris below the line of its eye's corners */
                iy = (dn(lm[F.RIRIS], lm[F.RO], lm[F.RI]) + dn(lm[F.LIRIS], lm[F.LI], lm[F.LO])) / 2;
                if (ok(lm[F.NOSE])) { yaw = -fr.across(lm[F.NOSE]) / fr.size; pitch = fr.along(lm[F.NOSE]) / fr.size; }
            }
            if (narrow == null) {
                const open = (up, d, p, q) => { const w = dist(p, q, asp); return w < 1e-5 || !ok(up) || !ok(d) ? 0.3 : dist(up, d, asp) / w; };
                const o = (open(lm[F.RUP], lm[F.RDN], lm[F.RO], lm[F.RI]) + open(lm[F.LUP], lm[F.LDN], lm[F.LI], lm[F.LO])) / 2;
                narrow = clamp(1 - o / 0.32, 0, 1);
            }
            if (a == null) a = ix * 2.2;
        }
        if (a == null || narrow == null) return null;
        return { a, narrow, blend: bl, f: [a, v, ix, iy, yaw, pitch] };
    }
    function eyesG(m, rest) { return (m.narrow - rest.narrow) / 0.2; }

    /* the hands, from the hand landmarker (21 points per hand: 0 wrist, 1-4 thumb, 5-8 index, 9-12 middle, 13-16 ring, 17-20 little
       finger). The face is never a hand to this model, so a face in the picture changes nothing.
       One hand: cx, cy = the palm's middle (the wrist and the four knuckles: the same whatever the fingers do), palm = its size (wrist
       to the middle knuckle and across the knuckles), up = how many fingers are stretched (5: a high five), point = only the index
       stretched, tx, ty = the index fingertip, side = which hand the model says it is, score = how sure it is. */
    function hand1(lm, side, score, asp) {
        asp = asp > 0 ? asp : 1;
        if (!lm || lm.length < 21) return null;
        for (let i = 0; i < 21; i++) if (!ok(lm[i])) return null;
        const w = lm[0], ks = [5, 9, 13, 17];
        const cx = (w.x + ks.reduce((s, k) => s + lm[k].x, 0)) / 5, cy = (w.y + ks.reduce((s, k) => s + lm[k].y, 0)) / 5;
        const palm = (dist(w, lm[9], asp) + dist(lm[5], lm[17], asp)) / 2;
        if (palm < 1e-3) return null;
        /* a finger is stretched when its tip is clearly further from the wrist than its middle joint (the thumb: its tip further
           from the little finger's knuckle than its last joint, and away from the index knuckle) */
        const str = [[8, 6], [12, 10], [16, 14], [20, 18]].map(([t, j]) => dist(w, lm[t], asp) > dist(w, lm[j], asp) * 1.12);
        const thumb = dist(lm[4], lm[17], asp) > dist(lm[3], lm[17], asp) * 1.05 && dist(lm[4], lm[5], asp) > palm * 0.45;
        const up = str.filter(Boolean).length + (thumb ? 1 : 0);
        return { cx, cy, palm, up, point: str[0] && !str[2] && !str[3], tx: lm[8].x, ty: lm[8].y, side: side || '', score: score == null ? 1 : +score };
    }
    /* every hand in one picture: result.landmarks (a list of 21-point lists) and result.handedness ([[{ categoryName, score }]]) */
    function hands(list, handed, asp) {
        const out = [];
        (list || []).forEach((lm, i) => { const h = handed && handed[i] && handed[i][0]; const o = hand1(lm, h && h.categoryName, h && h.score, asp); if (o) out.push(o); });
        return out;
    }
    /* which hand to follow: while locking in, the most open, nearest one (a high five held up to the phone); once locked, the same
       hand as before (its side, nearest to where it was), so a second hand never takes over */
    function pickHand(list, track) {
        if (!list || !list.length) return null;
        if (!track) return list.slice().sort((p, q) => (q.up - p.up) || (q.palm - p.palm))[0];
        let best = null, bd = 1e9;
        list.forEach(h => { const d = Math.hypot(h.cx - track.cx, h.cy - track.cy) / Math.max(0.05, track.palm) + (track.side && h.side && h.side !== track.side ? 1.5 : 0); if (d < bd) { bd = d; best = h; } });
        return bd < 6 ? best : null;
    }
    /* a hand as a measure for steering: hand = the palm's middle (a, the player's right +), finger = the index fingertip; size = how
       big the palm looks (pushed towards the phone it grows); for the finger also how high the tip is (up the picture = forward) */
    function handM(h, mode) {
        if (!h) return null;
        if (mode === 'finger') return { a: -h.tx, size: h.palm, up: -h.ty, cx: h.cx, cy: h.cy, palm: h.palm, side: h.side, n: h.up };
        return { a: -h.cx, size: h.palm, cx: h.cx, cy: h.cy, palm: h.palm, side: h.side, n: h.up };
    }
    function handG(m, rest) { return (m.size / rest.size - 1) / 0.15; }
    function fingerG(m, rest) { const s = (m.size / rest.size - 1) / 0.15, u = (m.up - rest.up) / 0.12; return Math.abs(s) > Math.abs(u) ? s : u; }
    /* the first version's raised hand (body pose landmarks: 11/12 shoulders, 15/16 wrists, 19/20 index fingers); the hand
       landmarker replaced it for steering (9 Dec 2026, second round: it did not work for him lying down, the shoulders out of view) */
    function handPose(lm, asp) {
        asp = asp > 0 ? asp : 1;
        if (!lm || !ok(lm[11]) || !ok(lm[12])) return null;
        const sw = dist(lm[11], lm[12], asp); if (sw < 0.02) return null;
        const sy = (lm[11].y + lm[12].y) / 2, vis = p => p && p.visibility != null ? +p.visibility : 1;
        let best = null;
        [[15, 19], [16, 20]].forEach(([w, i]) => {
            const wp = lm[w], ip = lm[i]; if (!ok(wp) || !ok(ip) || vis(wp) < 0.5) return;
            if (wp.y > sy + sw * 0.35) return;
            const v = vis(wp) + (sy - wp.y); if (!best || v > best.v) best = { v, wp, ip, side: w === 15 ? 'left' : 'right' };
        });
        if (!best) return null;
        const hx = (best.wp.x + best.ip.x) / 2;
        return { a: -(hx * asp) / sw, size: Math.max(1e-4, dist(best.wp, best.ip, asp)) / sw, side: best.side };
    }
    const GO = { head: headG, eyes: eyesG, hand: handG, finger: fingerG };
    const KEYS = { head: ['a', 'size', 'bow'], eyes: ['a', 'narrow'], hand: ['a', 'size'], finger: ['a', 'size', 'up'] };

    /* ---------- the gaze map: from the eyes' features to the spot on the screen ---------- */
    function solve(A, b) {
        const n = b.length, M = A.map((r, i) => r.concat([b[i]]));
        for (let c = 0; c < n; c++) {
            let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
            if (Math.abs(M[p][c]) < 1e-12) return null;
            const t = M[c]; M[c] = M[p]; M[p] = t;
            for (let r = 0; r < n; r++) if (r !== c) { const k = M[r][c] / M[c][c]; for (let j = c; j <= n; j++) M[r][j] -= k * M[c][j]; }
        }
        return M.map((r, i) => r[n] / r[i]);
    }
    /* least squares with a little ridge (features scaled first, so no feature wins by its units), solved in closed form */
    function ridge(X, y, lam) {
        const d = X[0].length, mu = new Array(d).fill(0), sd = new Array(d).fill(0);
        X.forEach(r => r.forEach((v, j) => { mu[j] += v / X.length; }));
        X.forEach(r => r.forEach((v, j) => { sd[j] += (v - mu[j]) * (v - mu[j]) / X.length; }));
        for (let j = 0; j < d; j++) sd[j] = Math.sqrt(sd[j]) > 1e-6 ? Math.sqrt(sd[j]) : 1;
        const Z = X.map(r => [1].concat(r.map((v, j) => (v - mu[j]) / sd[j])));
        const A = [], b = [];
        for (let i = 0; i <= d; i++) { A.push(new Array(d + 1).fill(0)); b.push(0); }
        Z.forEach((r, k) => { for (let i = 0; i <= d; i++) { b[i] += r[i] * y[k]; for (let j = 0; j <= d; j++) A[i][j] += r[i] * r[j]; } });
        for (let i = 1; i <= d; i++) A[i][i] += lam * X.length;
        const w = solve(A, b); if (!w) return null;
        return { mu, sd, w };
    }
    const lin = (m, f) => { let s = m.w[0]; for (let j = 0; j < m.mu.length; j++) s += m.w[j + 1] * ((f[j] - m.mu[j]) / m.sd[j]); return s; };
    /* samples: [{ f, x, y }] (x, y: the dot on the screen, 0..1). Returns the map, or null when the eyes did not follow the dots
       (looking at one place the whole time, or a face the model hardly saw): r2 = how much of the left / right it explains */
    function fitGaze(samples) {
        if (!samples || samples.length < 8 || !samples.every(s => s && s.f && s.f.every(isFinite))) return null;
        const X = samples.map(s => s.f), mx = ridge(X, samples.map(s => s.x), 0.02), my = ridge(X, samples.map(s => s.y), 0.02);
        if (!mx || !my) return null;
        let err = 0, varX = 0, mX = 0;
        samples.forEach(s => { mX += s.x / samples.length; });
        samples.forEach(s => { const px = lin(mx, s.f); err += (px - s.x) * (px - s.x); varX += (s.x - mX) * (s.x - mX); });
        const r2 = varX > 0 ? 1 - err / varX : 0;
        return r2 >= 0.4 ? { x: mx, y: my, r2 } : null;
    }
    function gazeAt(g, f) { if (!g || !f) return null; return { x: clamp(lin(g.x, f), -0.1, 1.1), y: clamp(lin(g.y, f), -0.1, 1.1) }; }

    /* ---------- the lock-in moment (calib) ---------- */
    /* the dots for the eyes: the middle, then the four corners (inset so the dot sits fully on a phone screen) */
    const DOTS = [[0.5, 0.5], [0.14, 0.16], [0.86, 0.16], [0.86, 0.84], [0.14, 0.84]];
    const CAL = { hold: 1.2, handHold: 1.0, settle: 0.55, collect: 0.85, decay: 1, grace: 0.3 };
    /* m per picture: head / eyes: what read.head / read.eyes gave; hand / finger: what pickHand chose (from hands()).
       step(m, dt) -> { phase ('scan' | 'done' | 'fail'), p (0..1 of the whole lock-in), need ('see' | 'open' | 'point' | 'look' |
       ''), dot: [x, y] for the eyes, i: which dot, dp: how far that dot is (0..1), rest, gaze, track } */
    function calib(mode, o) {
        o = o || {};
        mode = MODES.indexOf(mode) >= 0 ? mode : 'head';
        const dots = o.dots || DOTS;
        /* 10 Dec 2026 (Emmanuel: "there should be a timer so you know how long ... just like Apple"): the app asks for longer holds
           (o.hold, o.handHold in seconds), long enough to watch the ring fill and the seconds count down */
        const HOLD = o.hold > 0 ? o.hold : CAL.hold, HAND = o.handHold > 0 ? o.handHold : CAL.handHold;
        const S = { t: 0, miss: 0, i: 0, it: 0, sum: null, n: 0, samples: [], done: false, fail: '', rest: null, gaze: null, track: null, need: 'see', seen: false };
        const keys = KEYS[mode];
        function add(m) { if (!S.sum) { S.sum = {}; keys.forEach(k => { S.sum[k] = 0; }); } keys.forEach(k => { S.sum[k] += m[k]; }); S.n++; }
        /* a picture or two without the hand (the model misses some, a hand very near the lens) costs nothing; longer, it sinks back */
        function miss(dt) { S.miss += dt; if (S.miss <= CAL.grace) return; S.t = Math.max(0, S.t - dt * CAL.decay); if (S.t === 0) { S.sum = null; S.n = 0; } }
        function mean() { const r = {}; keys.forEach(k => { r[k] = S.sum[k] / S.n; }); return r; }
        function res() {
            const tot = mode === 'eyes' ? dots.length * (CAL.settle + CAL.collect) : mode === 'head' ? HOLD : HAND;
            const el = mode === 'eyes' ? S.i * (CAL.settle + CAL.collect) + S.it : S.t;
            /* left: the seconds still to go (the timer on the lock-in), counted only while you are seen */
            return { phase: S.done ? 'done' : S.fail ? 'fail' : 'scan', p: S.done ? 1 : clamp(el / tot, 0, 0.999), left: S.done ? 0 : Math.max(0, tot - el), tot, need: S.done ? '' : S.need, seen: S.seen,
                dot: mode === 'eyes' && !S.done ? dots[Math.min(S.i, dots.length - 1)].slice() : null, i: S.i, dp: mode === 'eyes' ? clamp(S.it / (CAL.settle + CAL.collect), 0, 1) : 0,
                done: S.done, fail: S.fail, rest: S.rest, gaze: S.gaze, track: S.track };
        }
        function step(m, dt) {
            dt = clamp(+dt || 0, 0, 0.25);
            if (S.done || S.fail) return res();
            if (mode === 'hand' || mode === 'finger') {
                const h = m && isFinite(m.cx) && isFinite(m.palm) ? m : null;
                S.seen = !!h;
                const good = !!h && (mode === 'hand' ? h.up >= 4 : !!h.point);
                S.need = !h ? 'see' : good ? '' : mode === 'hand' ? 'open' : 'point';
                if (!good) { miss(dt); return res(); }
                S.miss = 0; add(handM(h, mode)); S.t += dt; S.track = { cx: h.cx, cy: h.cy, palm: h.palm, side: h.side };
                if (S.t >= HAND - 1e-6 && S.n >= 4) { S.rest = mean(); S.done = true; }
                return res();
            }
            const okM = !!m && keys.every(k => isFinite(m[k]));
            S.seen = okM;
            if (mode === 'head') {
                S.need = okM ? '' : 'see';
                if (!okM) { miss(dt); return res(); }
                S.miss = 0; add(m); S.t += dt;
                if (S.t >= HOLD - 1e-6 && S.n >= 4) { S.rest = mean(); S.done = true; }
                return res();
            }
            /* the eyes: each dot, a moment to get there (settle), then a moment of looking at it (collect); it waits while no face is seen */
            S.need = okM ? 'look' : 'see';
            if (!okM || !m.f) return res();
            S.it += dt;
            if (S.it > CAL.settle) { const d = dots[S.i]; S.samples.push({ f: m.f.slice(), x: d[0], y: d[1] }); add(m); }
            if (S.it >= CAL.settle + CAL.collect) {
                S.i++; S.it = 0;
                if (S.i >= dots.length) {
                    S.gaze = fitGaze(S.samples);
                    if (!S.gaze) { S.fail = 'still'; S.i = dots.length - 1; return res(); }
                    S.rest = mean(); S.rest.a = 0; S.done = true;
                }
            }
            return res();
        }
        return { step, mode, dots, out: res, samples: () => S.samples.slice() };
    }

    /* ---------- from a measure to steering ---------- */
    /* how far to steer for a move v away from the rest: nothing inside the dead zone, then evenly up to a full turn */
    function shape(v, mode, s) {
        const p = P[mode] || P.head, k = gain(s), dead = p.dead / k, full = p.full / k, m = Math.abs(v);
        if (!(m > dead)) return 0;
        return (v < 0 ? -1 : 1) * clamp((m - dead) / (full - dead), 0, 1);
    }
    function create(o) {
        o = o || {};
        const S = { mode: MODES.indexOf(o.mode) >= 0 ? o.mode : 'head', sens: sens(o.sens), rest: null, cal: null, calT: 0, x: 0, go: false, goT: 0, slow: false, slowT: 0, g: 0, lost: 0, seen: false, side: '', gaze: null, sx: 0.5, sy: 0.5, locked: false };
        function reset() { S.rest = null; S.cal = null; S.calT = 0; S.x = 0; S.go = false; S.goT = 0; S.slow = false; S.slowT = 0; S.g = 0; S.seen = false; S.side = ''; S.gaze = null; S.sx = 0.5; S.sy = 0.5; S.locked = false; }
        function out() { return { x: S.x, go: S.go, slow: S.slow, seen: S.seen, ready: !!S.rest, g: S.g, locked: S.locked, sx: S.gaze ? S.sx : null, sy: S.gaze ? S.sy : null }; }
        /* the lock-in (calib) is done: its rest (and for the eyes its gaze map) is "straight ahead" from now on */
        function lock(rest, gaze) { if (!rest) return; S.rest = Object.assign({}, rest); S.gaze = gaze || null; S.cal = null; S.calT = 0; S.locked = true; S.x = 0; S.go = S.slow = false; S.goT = S.slowT = 0; S.sx = S.sy = 0.5; if (S.gaze) S.rest.a = 0; }
        /* m: what read.<mode> gave for this picture (null: nobody there), dt: seconds since the last one */
        function step(m, dt) {
            dt = clamp(+dt || 0, 0, 0.25);
            const p = P[S.mode], keys = KEYS[S.mode], hnd = S.mode === 'hand' || S.mode === 'finger';
            if (!m || !keys.every(k => isFinite(m[k]))) {
                S.lost += dt;
                if (S.lost >= (hnd ? LOST_HAND_S : LOST_S)) { S.seen = false; S.x = 0; S.go = false; S.goT = 0; S.slow = false; S.slowT = 0; S.g = 0; if (hnd && !S.locked) { S.rest = null; S.cal = null; S.calT = 0; } }   /* an unlocked hand put down and held up again finds its middle anew; a locked one keeps it */
                return out();
            }
            S.lost = 0; S.seen = true;
            if (hnd && !S.locked && m.side && S.side && m.side !== S.side) { S.rest = null; S.cal = null; S.calT = 0; }   /* the other hand: its own middle */
            S.side = m.side || '';
            if (!S.rest) {   /* not locked in: the first half second is "straight ahead" */
                if (!S.cal) { S.cal = {}; keys.forEach(k => { S.cal[k] = 0; }); S.cal.n = 0; }
                keys.forEach(k => { S.cal[k] += m[k]; }); S.cal.n++; S.calT += Math.max(dt, 1e-3);
                if (S.calT >= CAL_S && S.cal.n >= 3) { S.rest = {}; keys.forEach(k => { S.rest[k] = S.cal[k] / S.cal.n; }); S.cal = null; }
                return out();
            }
            let want, tau = p.tau;
            if (S.mode === 'eyes' && S.gaze && m.f) {
                /* where on the screen: smoothed, then steer by how far right or left of the middle it is */
                const q = gazeAt(S.gaze, m.f), k = 1 - Math.exp(-dt / P.gaze.tau);
                if (q) { S.sx += (q.x - S.sx) * k; S.sy += (q.y - S.sy) * k; }
                want = shape(S.sx - 0.5, 'gaze', S.sens); tau = 0.08;
            } else want = shape(m.a - S.rest.a, S.mode, S.sens);
            S.x += (want - S.x) * (1 - Math.exp(-dt / tau));
            if (Math.abs(S.x) < 1e-3 && want === 0) S.x = 0;
            /* fast (+) and slow (-): against the rest, easier with more sensitivity; held for a moment to switch on, well below to switch off */
            const g = GO[S.mode](m, S.rest) * Math.sqrt(gain(S.sens)); S.g = clamp(g, -2, 2);
            if (!S.go) { S.goT = g >= p.gOn ? S.goT + dt : 0; if (S.goT >= p.dwell) { S.go = true; S.goT = 0; S.slow = false; S.slowT = 0; } }
            else if (g < p.gOff) { S.go = false; S.goT = 0; }
            if (!S.slow) { S.slowT = !S.go && g <= -p.gOn ? S.slowT + dt : 0; if (S.slowT >= p.dwell) { S.slow = true; S.slowT = 0; } }
            else if (g > -p.gOff || S.go) { S.slow = false; S.slowT = 0; }
            /* holding still, the rest follows slowly (the phone sinks in the hand, the light changes); never while you steer, go or
               slow, never for a hand, never the eyes' direction once the gaze map holds it */
            if (want === 0 && !S.go && !S.slow && Math.abs(g) < p.gOff && !hnd) { const k = 1 - Math.exp(-dt / DRIFT_S); keys.forEach(key => { if (key === 'a' && S.gaze) return; S.rest[key] += (m[key] - S.rest[key]) * k; }); }
            return out();
        }
        return { step, reset, lock, out, set: v => { v = v || {}; if (v.sens != null) S.sens = sens(v.sens); if (v.mode && MODES.indexOf(v.mode) >= 0 && v.mode !== S.mode) { S.mode = v.mode; reset(); } }, state: () => ({ mode: S.mode, sens: S.sens, rest: S.rest ? Object.assign({}, S.rest) : null, lost: S.lost, locked: S.locked, gaze: !!S.gaze }) };
    }
    /* what is remembered on the phone: the way and the sensitivity, nothing else (never that the camera was on, never a picture,
       never the lock-in: it is done again each time the camera starts, as the light and the way you lie change) */
    function prefs(v) { v = v && typeof v === 'object' ? v : {}; return { mode: MODES.indexOf(v.mode) >= 0 ? v.mode : 'head', sens: sens(v.sens) }; }
    /* the blendshape list the face model gives ([{ categoryName, score }]) as a plain { name: score } */
    function blendMap(cats) { const o = {}; (cats || []).forEach(c => { if (c && c.categoryName) o[c.categoryName] = +c.score || 0; }); return o; }
    /* which camera model a way needs */
    const kindOf = mode => FACE[mode] ? 'face' : 'hand';

    /* 10 Dec 2026: "play" said out loud (the browser's speech recognition hands over what it heard). English "play" works in every
       language; German "spielen" / "los", Spanish "jugar". A word inside another word never counts ("display", "playa" is Spanish
       for beach, so Spanish only takes jugar / juega / juguemos). */
    const PLAY = { en: /(^|[^a-z\u00e0-\u00ff])(play|let's play)($|[^a-z\u00e0-\u00ff])/i, de: /(^|[^a-z\u00e0-\u00ff])(spielen|spiel|los)($|[^a-z\u00e0-\u00ff])/i, es: /(^|[^a-z\u00e0-\u00ff])(jugar|juega|juguemos)($|[^a-z\u00e0-\u00ff])/i };
    function heard(text, lang) { const t = String(text || '').toLowerCase().trim(); if (!t) return false; const l = PLAY[lang] ? lang : 'en'; return PLAY[l].test(t) || (l !== 'es' && PLAY.en.test(t)) || (l === 'es' && /(^|\s)play($|\s)/.test(t)); }
    const api = { heard, MODES, GAIN, P, CAL_S, LOST_S, LOST_HAND_S, F, DOTS, CAL, read: { head, eyes, hands, hand: handPose }, hand1, pickHand, handM, fitGaze, gazeAt, calib, shape, create, prefs, blendMap, gain, sens, kindOf };
    if (typeof module === 'object' && module.exports) module.exports = api;
    if (root) root.LowiHandsFreeCore = api;
})(typeof window !== 'undefined' ? window : null);
