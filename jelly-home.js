/* LOWiSPIKE jelly-home (8 Dec 2026, Emmanuel: "I want people to interact with their own companion as if their screen was actually an
   aquarium. The hologram only appears when you tap anywhere on the screen with 2 fingers. And when I say hologram, I mean the bubbles,
   the interface. But apart from that ... cell jelly at home is actually moving freely, doing things, swimming, eating, sleeping, just
   really being at home. I want to be able to screen record it and then post it"; and on flying: "It has to ... face where it's going.
   And the speed should affect its whole body.")

   Home is her aquarium. With the 3D world live, the one companion is the 3D cell jelly (cell-jelly-3d.js), drawn in the world's own
   scene, in front of his home:
   - she lives there: swims in beats to places she picks, rests, sinks a little and catches herself, eats the plankton that drifts
     down now and then, and sleeps low in the water at night (22:00 to 06:00). Her bell always points where she swims.
   - you: one finger on the water drops a crumb of light, she notices it ("?"), swims over and eats it. One finger on her pets her.
     A long press pulls her to that spot; there the stream takes her and the ride starts (9 Dec).
     A swipe still looks round his home. No XP for any of it (taps never pay: AGENTS.md).
   - the hologram (the ring of bubbles, her own bubble, the top line) is hidden. It is there for 10 s every time Home opens, then fades (9 Dec). Two quick taps
     (or two fingers tapped) anywhere on Home show or hide it; it also leaves by itself after 10 quiet seconds. While it shows she swims into her bubble in the middle
     and waits there. A small line says so until you have done it three times. Keyboard: M, or Tab into any bubble (focus shows it).
     Screen readers keep every bubble (they are only faded, never removed). The tutorial keeps it shown while it runs.
   - out in the world (misty-flight's sprite, world-home's cell sprite) the same body takes the sprite's place: it turns to where she
     flies and stretches with her speed.
   - 16 Dec 2026: she has a place in the world. You look round: she keeps it (on the screen she slides the other way, also out of
     sight), then swims back herself and settles in front of you. Nothing pulls her to the glass (see "her world, not the glass").
   Without the 3D world (reduced motion, no WebGL, Save-Data, Calm) nothing here runs but one CSS rule: Home shows her painted portrait
   (in her sign colour, with her face) and none of its words (15 Dec 2026, second round: the clean Home had hidden it).
   Pure helpers at the top are tested in tests/jelly-home.test.cjs. */
(function () {
    'use strict';
    const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
    /* ---------- pure ---------- */
    const K = { HOLO_MS: 10000, DBL_MS: 380, DBL_MOVE: 44, TRI_GAP: 420, PAGE_MIN: 220, HOLD_MS: 520, PULL_S: 1.8, FAR_Z: 6.5, EYE: 1.6, NEAR_M: 9, TURN_LIM: 1.45, ARCH: [0, 3], TAP_MS: 500, TAP_MOVE: 22, LEARN: 3, NIGHT: [22, 6], FOOD_MAX: 6, BODY: 0.22, FACE_TURN: 5,
        BOUNDS: { x: 0.24, y0: -0.56, y1: 0.58, z0: -0.5, z1: 0.8 },
        /* 15 Dec 2026 (the owner: "my evolution looks smaller and also weaker and also more non-impressive than ... the one before"): how
           tall she is drawn, in half screen heights, per form: her body's own height (cell-jelly-3d.js HEIGHT) x 0.29, so every form is
           drawn at the same scale and her head (the part with her face) is bigger at every form (second round: at 390x844 at least
           150 / 165 / 180 / 195 px wide for forms 2 to 5). EXT: how far she reaches from her middle ([to a side, up, down], her own
           units, and round her upper and her lower part) when Home does not have her drawn body yet; LEAN: how far (radians) she may lean sideways swimming at most (fit()
           leans her less where the screen is too narrow for her); TIP: how far she may tip into the picture or out of it (the camera
           draws her near side bigger, and the big forms are big next to it); SWAY: how far her tentacle tips swing past her drawn body;
           TAN: Home's camera (tan of half its view) until it is known; EDGE: a little room from the edges (half screen heights). */
        TALL: [0.342, 0.58, 0.731, 0.792, 0.934, 1.05], EXT: [[0.89, 0.64, 0.6, 0.89, 0.7], [0.96, 1.06, 1.02, 0.96, 0.9], [1, 1.34, 1.26, 1, 1], [1.09, 1.44, 1.37, 1.09, 1.09], [1.2, 1.61, 1.61, 1.2, 1.2], [1.31, 1.79, 1.81, 1.31, 1.31]],
        LEAN: [1.6, 1.05, 0.6, 0.45, 0.35, 0.28], TIP: [1.2, 0.8, 0.45, 0.36, 0.28, 0.2], SWAY: 0.08, TAN: 0.52, EDGE: 0.012,
        /* 15 Dec 2026 (tilt): at most 30 degrees into the picture; her bell's screen direction follows at follow*r rad/s (r = the
           heading's on-screen part) and rises upright at rise*(still-r) rad/s while r < still */
        TILT: { max: Math.PI / 6, follow: 12, rise: 2.5, still: 0.6 },
        /* 15 Dec 2026 (swim): swimming, at least this share of her reach stays on the screen to a side (from Floramedusa on her head is about
           0.7 of her width, so it stays whole; the Jellybud and the Bloomedusa are mostly bell). Round 2 (the simulated owner's review: "at the big levels she
           just hangs there while her pearl rolls away"): down, at most `bar` of her height passes behind the Home bar and her head stays
           whole above it (it was 45% of her lower reach: the Aurora Medusa parked half behind the bar). bar 0.1 of her body as modelled:
           drawn, her tentacles sway and stretch about a third further, so what passes behind the bar stays under 15 % of her outline.
           REACH: how far round where her head can go (in head radii, each way) the pearl may still roll; 0.5 each way is at most 0.71
           of a head radius at a corner, inside the 0.8 at which she takes it (jelly-things.js grab). CALM_FOOD: s after a scene with
           her things before plankton drifts down by itself. HOLD: s that stroking or hanging upright holds once it changed. EASE_S: s
           over which where she wants to go is smoothed (no flutter between two leans) */
        SWIM: { side: [0.9, 0.9, 0.75, 0.75, 0.75, 0.75], bar: 0.1 }, REACH: 0.5, CALM_FOOD: 12, HOLD: 0.3, EASE_S: 0.25,
        /* round 2, 15 Dec 2026: her head in her own units per form ([its middle along her axis from her middle, its radius]) as the body
           is drawn today; Home measures each drawn body itself (headOf()), these stand in until it has. LEAN_MIN: swimming across she
           leans at least this far into where she goes (radians, about 17 degrees; the big forms swam upright and slid sideways).
           FACE: swimming across her face turns at most `side` towards where she goes (her bell leads, her face stays yours, 10 Dec),
           only swimming mostly into the picture she turns her back. RING: her level ring (her-level.js SPOT, px under the top safe
           area) and the room kept round it, so her head never swims under it. WIG / MOOD: a tap on her: a wiggle this long (s), happy this long. */
        HEAD: [[0.08, 0.53], [0.47, 0.62], [0.57, 0.69], [0.6, 0.76], [0.47, 0.84], [0.39, 0.92]], LEAN_MIN: 0.3, FACE: { side: 0.6 },
        RING: { left: 66, top: 34, size: 48, pad: 10 }, WIG: 0.7, MOOD: 1.2,
        /* round 2, second pass (the simulated owner's review: "I tap her ... and she turns her back on me"): PET: after a touch on her she
           looks at you this long (s) and turns to you at `turn` rad/s (half a turn in a quarter second); TWIRL: a cheer is one quick full
           turn this long that ends facing you (it was a spin that stopped wherever it ran out, often on her back); FADE: her face fades
           out between these angles from you (cos 42 and 68 degrees), so no frame shows her eyes squashed to slashes on the edge of her
           head; HEART: a heart over her is h px tall, gap px above the top of her head or crown, and rises `rise` px as it fades;
           UPRIGHT: pulled into the stream and riding, her heading stays within this angle of the screen's up (she rolled upside down); 24 so
           that what you see, with the camera's perspective, stays within 30 */
        /* 16 Dec 2026 (her world, not the glass): BACK: out = how far past her room (half screen heights) she is before she swims back
           (within `in` of it she is back); turn = how far the view carried her across the picture before she follows it to in front of you;
           ease = s over which her swim back takes over and hands back; far = from how far past her room she comes quicker (plus her
           height: only out of sight), by `quick` per half screen height; slow = within this of where she is going she slows down;
           drift = the most the water carries her at rest (half screen heights a second); draw = how fast a crumb past her room
           drifts to her head while she waits for it at the edge of her room; over = how fast "further round than the edge" comes back (1/s) */
        BACK: { out: 0.1, in: 0.03, turn: 0.12, ease: 0.35, far: 0.6, quick: 2.5, slow: 0.08, drift: 0.1, draw: 0.12, over: 4 },
        PET: { s: 1.9, turn: 12 }, TWIRL: 0.8, FADE: [Math.cos(68 * Math.PI / 180), Math.cos(42 * Math.PI / 180)], HEART: { h: 28, gap: 19, rise: 40, s: 1.05 }, UPRIGHT: 24 * Math.PI / 180 };
    /* two fingers, both down and up again quickly, neither moved far: the hologram tap (a pinch or a two-finger swipe is not) */
    function twoTap(g) { return !!g && g.max === 2 && g.ms <= K.TAP_MS && g.move <= K.TAP_MOVE; }
    function isNight(h) { h = +h; return h >= K.NIGHT[0] || h < K.NIGHT[1]; }
    /* two quick taps of one finger close together: the menu too (9 Dec: "how will you know to double click?", so both work) */
    function dblTap(a, b) { return !!a && !!b && b.t - a.t > 30 && b.t - a.t <= K.DBL_MS && Math.hypot(b.x - a.x, b.y - a.y) <= K.DBL_MOVE; }
    /* [fixes 15 Dec 2026] taps ON HER (Emmanuel: "One click is just tickling it ... Double click is opening that settings. Triple click
       is activating the gestures"). herTaps(prev, tap) counts them: prev { n, t, x, y } is the last tap on her, tap { x, y, t };
       it gives { n: 1 | 2 | 3, t, x, y, gap }. The second must come within K.DBL_MS of the first, the third within K.TRI_GAP of the
       second, each within K.DBL_MOVE * 1.5 px of the one before (she moves a little under the finger); anything else is a first tap
       again, and so is a tap after the third. n 0: the same touch reported twice (under 30 ms), not a tap.
       pageWait(gap): how long her page waits after the second tap for a third, in ms: your own rhythm plus 80 ms, never under
       K.PAGE_MIN (220) and never over K.TRI_GAP (420). Fast tappers get her page in a quarter of a second. */
    function herTaps(prev, tap) {
        const near = !!prev && prev.n >= 1 && prev.n < 3 && Math.hypot(tap.x - prev.x, tap.y - prev.y) <= K.DBL_MOVE * 1.5, gap = prev ? tap.t - prev.t : 1e9;
        if (near && gap <= 30) return { n: 0, t: prev.t, x: prev.x, y: prev.y, gap };
        const next = near && gap <= (prev.n === 1 ? K.DBL_MS : K.TRI_GAP);
        return { n: next ? prev.n + 1 : 1, t: tap.t, x: tap.x, y: tap.y, gap: next ? gap : 0 };
    }
    function pageWait(gap) { return Math.round(Math.max(K.PAGE_MIN, Math.min(K.TRI_GAP, (+gap || 0) + 80))); }
    /* what she does next. s: { mode, left (s in this mode), food (crumbs in the water), night, holo, woke (s she stays up after a touch), nap (s of a nap she was sent to), play (a scene leads her) } */
    function decide(s, rnd) {
        rnd = rnd || Math.random;
        if (s.holo) return { mode: 'dock', left: 1e9 };
        if (s.ask) return { mode: 'ask', left: 1e9 };   /* round 2: the ask screen is open (jelly-talk.js): she rests below it and looks at you */
        if (s.nap > 0) return { mode: 'sleep', left: Math.min(30, +s.nap) };   /* 10 Dec: you told her to sleep (jelly-talk.js): a short nap, by day too; plankton drifting by does not wake her, your touch does */
        if (s.food > 0) return { mode: 'eat', left: 12 };
        if (s.night && !(s.woke > 0)) return { mode: 'sleep', left: 30 };
        if (s.play) return { mode: 'play', left: 1e9 };   /* 10 Dec: a scene with one of her things leads her (jelly-things.js) */
        if (s.mode === 'wander') return { mode: 'rest', left: 2.5 + rnd() * 4.5 };
        return { mode: 'wander', left: 5 + rnd() * 5 };
    }
    /* rotate unit vector a towards unit vector b by at most maxRad */
    function steer(a, b, maxRad) {
        const d = clamp(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], -1, 1), ang = Math.acos(d);
        if (ang < 1e-4) return [b[0], b[1], b[2]];
        const t = Math.min(1, maxRad / ang);
        if (ang > Math.PI - 1e-3) { const o = Math.abs(a[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0]; b = [b[0] + o[0] * 0.05, b[1] + o[1] * 0.05, b[2] + o[2] * 0.05]; }
        const s0 = Math.sin((1 - t) * ang), s1 = Math.sin(t * ang), o = [a[0] * s0 + b[0] * s1, a[1] * s0 + b[1] * s1, a[2] * s0 + b[2] * s1], l = Math.hypot(o[0], o[1], o[2]) || 1;
        return [o[0] / l, o[1] / l, o[2] / l];
    }
    /* how far all of her reaches from her middle when she tips by up to th radians, any way (her own units): [to a side, up, down] */
    function reach(ext, th) {
        const ex = ext[0], up = ext[1], dn = ext[2], Y = Math.max(up, dn); let w = ex, u = up, d = dn;
        for (let i = 1; i <= 8; i++) { const a = th * i / 8, c = Math.cos(a), sn = Math.sin(a); w = Math.max(w, ex * c + Y * sn); u = Math.max(u, up * c + ex * sn); d = Math.max(d, dn * c + ex * sn); }
        return [w, u, d];
    }
    /* where her middle may be so that all of her is in view, head to tentacle tips, crown and her things included (second round,
       15 Dec 2026: "fully in view in 20 of 20"): x within +-x, y from y0 to y1 (half screen heights); top = the lowest point the top
       safe area leaves, bar = the top of the Home bar (both in the same units). body = her drawn body ({ ext, height } from
       cell-jelly-3d.js make(), tan = Home's camera), else her form's usual reach. s = how big she is drawn (half screen heights per
       unit of her body: her form's TALL, smaller only where the screen has no room for her); lean = how far she may lean to a side on
       this screen, tip = how far into the picture or out of it. Her near side is drawn bigger by the camera: counted. */
    function fit(form, asp, top, bar, body) {
        const f = clamp(form | 0, 0, 5), ext = body && body.ext ? body.ext : K.EXT[f], hgt = body && body.height ? body.height : K.TALL[f] / 0.29;
        const T = body && body.tan > 0 ? body.tan : K.TAN, tip = K.TIP[f], M = K.EDGE, SW = K.SWAY, Y = Math.max(ext[1], ext[2]);
        /* on the screen, drawn s big, leaning th to a side and tipping up to tip: how far she reaches [to a side, up, down] and how much
           bigger the camera draws her nearest parts there [to a side, up, down] (her middle's place on the screen grows with them) */
        const RT = ext[3] || ext[0], RB = ext[4] || ext[0];
        const on = (s, th) => { const k = s * T, A = th + tip, sn = Math.sin(A), r = reach(ext, A), m = n => 1 / Math.max(0.5, 1 - k * n);
            return { w: reach(ext, th)[0] * s + SW * s, u: r[1] * s, d: (r[2] + SW) * s, mw: m(Y * sn) / Math.sqrt(Math.max(0.25, 1 - k * k * ext[0] * ext[0])), mu: m(RT + r[1] * sn), md: m(RB + r[2] * sn) }; };
        /* her middle's room: x within +-x, y from y0 to y1, so that (middle + her reach) x the camera's growth stays inside */
        const box = (s, th) => { const o = on(s, th); return { x: (asp - M) / o.mw - o.w, y0: (bar + M) / o.md + o.d, y1: (top - M) / o.mu - o.u }; };
        const fits = (s, th) => { const b = box(s, th); return b.x >= 0 && b.y1 >= b.y0; };
        let s = K.TALL[f] / hgt; for (let i = 0; i < 80 && !fits(s, 0); i++) s *= 0.98;
        const keep = Math.max(0, box(s, 0).x) * 0.5;   /* leaning never takes more than half of the room she has to swim to the sides */
        let lean = K.LEAN[f]; while (lean > 0.01 && box(s, lean).x < keep) lean *= 0.85; if (lean <= 0.01) lean = 0;
        const o = box(s, lean); let y0 = o.y0, y1 = o.y1; if (y0 > y1) y0 = y1 = (y0 + y1) / 2;
        return { x: Math.max(0, o.x), y0, y1, s, lean, tip };
    }
    /* 15 Dec 2026 (integration of the team's first round): where her middle may go while she SWIMS or plays. fit() keeps all of her in
       view, and for the big forms that left her no room at all (Radiant and Aurora could not move, the Bloomedusa could not reach her
       pearl). Resting, asleep and at her home spot she stays in fit()'s room; swimming, her head and face stay whole on the screen and
       her tentacle tips and the far edge of her petals may pass behind the Home bar or past a side, like the rocks of his world.
       full = fit()'s answer; x within +-x, y from y0 to y1 (half screen heights). */
    function swim(form, asp, bar, full, body) {
        const f = clamp(form | 0, 0, 5), ext = body && body.ext ? body.ext : K.EXT[f], s = full.s, M = K.EDGE, SW = K.SWAY, hd = headOf(f, body && body.head), ln = Math.max(full.lean, K.LEAN_MIN);
        const w = (ext[0] + SW) * s, u = ext[1] * s, d = (ext[2] + SW) * s;
        /* round 2: across, her head stays whole leaning into where she goes; down, at most K.SWIM.bar of her height passes behind the
           Home bar and her head stays whole above it */
        const x = Math.max(full.x, Math.min(asp - M - w * K.SWIM.side[f], asp - M - (Math.abs(hd[0]) * Math.sin(ln) + hd[1]) * s));
        const y0 = Math.min(full.y0, Math.max(bar + M + d - K.SWIM.bar * (u + d), bar + M + (hd[1] - hd[0]) * s));
        return { x, y0: Math.min(y0, full.y1), y1: full.y1, lean: ln };
    }
    /* round 2: her head [its middle along her axis from her middle, its radius] in her own units: her drawn body's, else her form's */
    function headOf(form, head) { return head && head[1] > 0 && isFinite(head[0]) ? head : K.HEAD[clamp(form | 0, 0, 5)]; }
    /* round 2 (the simulated owner's review: "she just hangs there while her pearl rolls away"): where a thing she plays with may go so that her head can
       reach it: her swim room (sw), moved up by where her head sits on her (hd, s as in swim()), and most of a head round it. The pearl
       never goes where her head cannot follow (jelly-things.js stepPearl takes this as its walls). */
    function pearlRange(sw, hd, s, asp) {
        const r = hd[1] * s * K.REACH, y = hd[0] * s;
        return { x: Math.max(0.08, Math.min(asp - 0.1, sw.x + r)), y0: sw.y0 + y - r, y1: sw.y1 + y + r };
    }
    /* round 2: her head (a circle on the screen, px) clear of a box (her level ring and its margin, her-level.js SPOT): how far to push
       her ([dx, dy] px, right and down: the ring sits in the top left corner) so that it is clear, [0, 0] when it is */
    function clearRing(h, b) {
        if (!h || !b || !(h.r >= 0)) return [0, 0];
        const nx = clamp(h.x, b.l, b.r), ny = clamp(h.y, b.t, b.b);
        if (Math.hypot(h.x - nx, h.y - ny) >= h.r) return [0, 0];
        const dx = b.r + h.r - h.x, dy = b.b + h.r - h.y;
        return dx < dy ? [dx, 0] : [0, dy];
    }
    /* round 2 (face seen in under half of the frames): swimming across her face turns at most K.FACE.side towards where she goes; only
       swimming mostly into the picture (own: her way as you see it, z towards you) she turns her back */
    function faceCap(fy, own) {
        if (fy == null || !isFinite(fy)) return 0;
        const away = own && -own[2] > 1.6 * Math.hypot(own[0], own[1]);
        return away ? fy : clamp(fy, -K.FACE.side, K.FACE.side);
    }
    /* her head on the screen (px circle): her middle q (px), her axis on the screen a ([x, y], y up; shorter when she tips), u px per unit */
    function headAt(q, a, hd, u) { return { x: q[0] + a[0] * hd[0] * u, y: q[1] - a[1] * hd[0] * u, r: hd[1] * u }; }
    function inBounds(p, asp) { const B = K.BOUNDS, mx = Math.max(0.05, asp - B.x); return [clamp(p[0], -mx, mx), clamp(p[1], B.y0, B.y1), clamp(p[2], B.z0, B.z1)]; }
    /* ---------- she lives in the world, not on the glass (9 Dec, Emmanuel: "It's connected to the screen, not the world ... if I look
       behind me, the companion shouldn't just be moving with me") ---------- */
    const wrapA = a => { a = (a + Math.PI) % (2 * Math.PI); return (a < 0 ? a + 2 * Math.PI : a) - Math.PI; };
    /* a point of her water (x, y in screen half-heights) keeps its place in the world while the view turns by dyaw / dpitch (radians,
       right and up are positive) and zooms (tan0 -> tan1: the tangent of half the view's height). Past about 83 degrees to a side
       it waits at the edge; over = how much further round it really is (she is behind you). */
    function turnPoint(p, dyaw, dpitch, tan0, tan1, over) {
        const L = K.TURN_LIM; let ax = wrapA(Math.atan(p[0] * tan0) + (over || 0) - dyaw), o = 0;
        if (ax > L) { o = ax - L; ax = L; } else if (ax < -L) { o = ax + L; ax = -L; }
        const ay = clamp(Math.atan(p[1] * tan0) - dpitch, -L, L);
        return { p: [Math.tan(ax) / tan1, Math.tan(ay) / tan1, p[2]], over: o };
    }
    /* she can be seen: inside the view, with a little room */
    function inView(p, asp) { const B = K.BOUNDS; return Math.abs(p[0]) <= Math.max(0.05, asp - B.x) + 0.12 && p[1] >= B.y0 - 0.12 && p[1] <= B.y1 + 0.12; }
    /* ---------- 16 Dec 2026 (the owner: "the companion, when I move my screen, it feels like it's stuck to my screen also ... the companion is
       separate to my screen ... it always tries to swim to be in front of my screen ... but it should be bounded to the world ...
       Sometimes it looks like it's trying to fly to the corner, then it's like glitching and gets stuck") ----------
       She has a place in the world. When the view turns she keeps it (turnPoint), so on the screen she slides the other way, out of
       her room or out of sight; nothing pulls her back to the glass. Then she swims back herself (carry), to a place in front of you
       (frontSpot). Every place she heads for is inside the room she can reach (into), so she never pushes against its edge.
       into(p, f, pad): the point of room f ({ x, y0, y1 }) nearest to p (pad: kept clear above its floor where there is room), z kept */
    function into(p, f, pad) { const x = Math.max(0, f.x), y0 = Math.min(f.y1, f.y0 + (pad || 0)); return [clamp(p[0], -x, x), clamp(p[1], y0, Math.max(y0, f.y1)), p[2]]; }
    /* how far p is past room f (half screen heights; 0 inside) */
    function outside(p, f) { const q = into(p, f, 0); return Math.hypot(p[0] - q[0], p[1] - q[1]); }
    /* in front of you: a place in the room where all of her is in view (f = fit()), on the side she comes from, about its middle height */
    function frontSpot(f, p, rnd) { rnd = rnd || Math.random; const q = into(p, f, 0), B = K.BOUNDS; return [q[0] * 0.4, f.y0 + (0.3 + 0.4 * rnd()) * (f.y1 - f.y0), clamp(p[2], B.z0, B.z1) * 0.5]; }
    /* her swim back from outside her room: along the straight way `to` her place ([x, y, z], what is left of it), at the speed her own
       strokes give her (sp, half screen heights a second: it rises and falls with every stroke), quicker only from far out of sight
       (out: how far past her room, tall: her height), slowing over the last K.BACK.slow, never past it in one frame (dt).
       over: she is further round than the edge of the picture shows (turnPoint): she waits there across until that has come back.
       -> her velocity [x, y, z] */
    function carry(to, sp, out, tall, dt, over) {
        const d = Math.hypot(to[0], to[1], to[2]); if (!(d > 1e-6) || !(sp > 0)) return [0, 0, 0];
        const B = K.BACK; let v = sp * (1 + B.quick * Math.max(0, (out || 0) - B.far - (tall || 0))) * Math.min(1, d / B.slow); if (dt > 0) v = Math.min(v, d / dt);
        return [over ? 0 : to[0] / d * v, to[1] / d * v, to[2] / d * v];
    }
    /* where a touch points in his home: nx, ny on screen (-1..1, y up), v = the home's view { yaw, pitch, tanX, tanY } -> degrees */
    function tapDir(nx, ny, v) {
        const cy = Math.cos(v.yaw), sy = Math.sin(v.yaw), cp = Math.cos(v.pitch), sp = Math.sin(v.pitch), a = nx * v.tanX, b = ny * v.tanY;
        const x = sy * cp + cy * a - sy * sp * b, y = sp + cp * b, z = -cy * cp + sy * a + cy * sp * b;
        return { lon: Math.atan2(x, -z) * 180 / Math.PI, lat: Math.atan2(y, Math.hypot(x, z)) * 180 / Math.PI };
    }
    /* and back: where a direction of his home (degrees) is on screen, or null when it is behind you or off the screen */
    function dirPoint(lon, lat, v, asp) {
        const lo = lon * Math.PI / 180, la = lat * Math.PI / 180, x = Math.cos(la) * Math.sin(lo), y = Math.sin(la), z = -Math.cos(la) * Math.cos(lo);
        const cy = Math.cos(v.yaw), sy = Math.sin(v.yaw), cp = Math.cos(v.pitch), sp = Math.sin(v.pitch);
        const f = x * sy * cp + y * sp - z * cy * cp; if (f < 0.2) return null;
        const nx = (x * cy + z * sy) / f / v.tanX, ny = (-x * sy * sp + y * cp + z * cy * sp) / f / v.tanY;
        return Math.abs(nx) > 1 || Math.abs(ny) > 1 ? null : [nx * asp, ny, K.FAR_Z];
    }
    /* how deep a touch is: on his water the further up the screen, the further away (the eye is 1.6 m over it, she rests 9 m ahead);
       above the water line it is far */
    function tapDepth(lat) { if (!(lat < -2)) return K.FAR_Z; const dist = K.EYE / Math.tan(-lat * Math.PI / 180); return clamp((dist / K.NEAR_M - 1) / 0.35, K.BOUNDS.z0, K.FAR_Z); }
    /* far away she is small */
    function farScale(z) { return 1 / (1 + 0.3 * Math.max(0, z - K.BOUNDS.z1)); }
    /* 15 Dec 2026: her bell never turns end-on to you. Swimming straight into or out of the picture her heading's depth part turned
       her top to you or away, so Home showed a faceted glass ball: no face, no tentacles. Her body now tips at most TILT.max into
       the picture. Which way her bell points on the screen (up) follows her heading's on-screen part, turning fast while she swims
       across and hardly at all while she swims mostly in depth (there that part means nothing), and drifts back upright then.
       Smooth in time for every heading, never a zero direction. Where she goes is unchanged; only how her body is drawn.
       hd = her heading as the viewer sees it (z towards you), up = [x, y] unit, dt seconds (0: take the heading's own direction)
       -> { up, a: the heading to draw her with } */
    function tilt(hd, up, dt) {
        const T = K.TILT, r = Math.hypot(hd[0], hd[1]);
        let u = up && Math.hypot(up[0], up[1]) > 1e-6 ? [up[0], up[1]] : [0, 1];
        const turn = (to, step) => { const d = wrapA(Math.atan2(to[1], to[0]) - Math.atan2(u[1], u[0])), a = Math.atan2(u[1], u[0]) + clamp(d, -step, step); u = [Math.cos(a), Math.sin(a)]; };
        if (r > 1e-6) turn([hd[0] / r, hd[1] / r], dt > 0 ? T.follow * r * dt : (r > T.still ? Math.PI : 0));
        if (dt > 0 && r < T.still) turn([0, 1], T.rise * (T.still - r) * dt);
        const n = Math.hypot(u[0], u[1]); u = [u[0] / n, u[1] / n];
        const ph = Math.min(Math.atan2(Math.abs(hd[2]), r), T.max), c = Math.cos(ph);
        return { up: u, a: [u[0] * c, u[1] * c, (hd[2] < 0 ? -1 : 1) * Math.sin(ph)] };
    }
    /* round 2, second pass: how much of her face is drawn when it is turned c (cosine of the angle between her front and the way to you)
       from you: all of it up to 42 degrees, none from 68 on, smooth between (her eyes no longer slide to the edge of her head as slashes) */
    function edgeFade(c) { const a = K.FADE[0], b = K.FADE[1], t = clamp((c - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
    /* her awake blink (cell-jelly-3d.js squashes her whole face to 0.15 of its height for about 0.38 s every 7 s) is not drawn at Home,
       in flight or on the ride: a squashed face read as two black slashes, facing you and most of all turned (the simulated owner's
       review). Asleep (0.25) her eyes stay closed. A real blink, closed eyes and not a squashed face, is the artist's: LS-HER-BLINK. */
    function blinkOff(sy) { return Math.abs(sy - 0.15) < 0.001; }
    /* round 2, second pass (her ride started upside down: "crown under her chin, smile upside down"): her heading h ([x, y, z], x right,
       y up on the screen) with its on-screen part at most max from the screen's up. Pointing down she is turned back towards upright
       (straight down: upright; she sinks into the water, she does not dive head first), its depth part is kept. Pure, smooth. */
    function upright(h, max) {
        const sx = h[0], sy = h[1], r = Math.hypot(sx, sy); if (!(r > 1e-6)) return [h[0], h[1], h[2]];
        const a = Math.atan2(sx, sy), m = max == null ? K.UPRIGHT : max; if (Math.abs(a) <= m) return [h[0], h[1], h[2]];
        const b = Math.abs(a) <= Math.PI / 2 ? Math.sign(a) * m : Math.sign(a) * m * (Math.PI - Math.abs(a)) / (Math.PI / 2);
        const o = [r * Math.sin(b), r * Math.cos(b), h[2]], l = Math.hypot(o[0], o[1], o[2]) || 1; return [o[0] / l, o[1] / l, o[2] / l];
    }
    /* round 2, second pass (the heart after a touch was never seen, and it sat on her forehead): where a mark over her goes on the screen
       (px, its middle). o: { box: her drawn outline { l, r, t, ax } (ax: the top of her middle axis across), head: { x, y, r }, talking:
       a line of hers is showing (or starts now), bx: where its bubble sits across (null: over her), w: the screen's width, top: the
       lowest point the top safe area leaves, ring: her level ring's box (or null), h: the mark's height, carried: the top (px) of the
       pearl she carries on her head, or null }. Above the top of her head or crown (or of the pearl on it), `gap` px clear; beside her head (the side away from her bubble, or with more room) while she talks, where there is no room
       above, or where it would sit on her level ring. Never on her face: her head's circle is kept clear. */
    function markSpot(o) {
        const H = o.h || K.HEART.h, G = K.HEART.gap, hd = o.head, b = o.box, w = o.w || 390, top = o.top || 0, m = H / 2 + 4;
        const onRing = (x, y) => !!o.ring && x + H / 2 > o.ring.l && x - H / 2 < o.ring.r && y + H / 2 > o.ring.t && y - H / 2 < o.ring.b;
        const bt = b ? (o.carried != null && isFinite(o.carried) ? Math.min(b.t, o.carried) : b.t) : 0;
        if (b && !o.talking) { const x = clamp(isFinite(b.ax) ? b.ax : (b.l + b.r) / 2, m, w - m), y = bt - G - H / 2; if (y - H / 2 >= top + 4 && !onRing(x, y)) return { x, y, beside: false }; }
        if (!hd) return b ? { x: clamp((b.l + b.r) / 2, m, w - m), y: Math.max(top + m, bt - G - H / 2), beside: false } : null;
        const off = hd.r + 16 + H / 2, room = s => s > 0 ? w - m - (hd.x + off) : (hd.x - off) - m;
        let s = o.bx != null && isFinite(o.bx) && Math.abs(o.bx - hd.x) > 6 ? (o.bx > hd.x ? -1 : 1) : (w - hd.x >= hd.x ? 1 : -1);
        if (room(s) < 0 && room(-s) > room(s)) s = -s;
        let y = Math.max(top + m, hd.y - hd.r * 0.45); const x = clamp(hd.x + s * off, m, w - m);
        if (onRing(x, y)) y = o.ring.b + m;
        return { x, y, beside: true };
    }
    /* how a mark looks u (0..1) into its life: a heart pops up (scale), stays, then rises K.HEART.rise px and fades in its last 40 %;
       the other marks drift up 40 px and fade as before. -> { o: opacity, y: px up, s: scale } */
    function markLook(u, heart) {
        u = clamp(u, 0, 1);
        if (heart) { const o = u < 0.12 ? u / 0.12 : u < 0.6 ? 1 : 1 - (u - 0.6) / 0.4, s = u < 0.12 ? 0.5 + 0.64 * u / 0.12 : u < 0.24 ? 1.14 - 0.14 * (u - 0.12) / 0.12 : 1, r = u < 0.12 ? 0 : (u - 0.12) / 0.88;
            return { o: clamp(o, 0, 1), y: K.HEART.rise * (1 - (1 - r) * (1 - r)), s }; }
        const o = u < 0.15 ? u / 0.15 : u < 0.7 ? 1 : 1 - (u - 0.7) / 0.3; return { o: clamp(o, 0, 1), y: -6 + 40 * u, s: 1 };
    }
    const core = { K, twoTap, dblTap, herTaps, pageWait, isNight, decide, steer, reach, fit, inBounds, turnPoint, inView, tapDir, dirPoint, tapDepth, farScale, wrapA, tilt, swim, headOf, pearlRange, clearRing, faceCap, headAt, edgeFade, blinkOff, upright, markSpot, markLook, into, outside, frontSpot, carry };
    if (typeof module === 'object' && module.exports) { module.exports = core; return; }

    const W = window, D = document, H = D.documentElement;
    if (W.LowiJellyHome) return;
    const LS = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } } };
    const LEARN_KEY = 'lowi.aq.learned';
    const lang = () => { try { return (W.LowiLang.get() || 'en').slice(0, 2); } catch (e) { return (H.lang || 'en').slice(0, 2); } };
    const TX = { hint: { en: 'Tap twice for the menu', de: 'Zweimal tippen: Menü', es: 'Toca dos veces para el menú' }, menu: { en: 'Show or hide the menu', de: 'Menü zeigen oder ausblenden', es: 'Mostrar u ocultar el menú' } };
    const tx = k => TX[k][lang()] || TX[k].en;

    if (!D.getElementById('aqCss')) {
        const st = D.createElement('style'); st.id = 'aqCss';
        st.textContent =
            'html.aq-on #tab-home .sp-top,html.aq-on #tab-home .sp-heroes>*:not(.bw3-stage),html.aq-on #tab-home #whHud,html.aq-on #tab-home #whToday{transition:opacity .45s ease}' +
            'html.aq-on:not(.aq-holo) #tab-home .sp-top,html.aq-on:not(.aq-holo) #tab-home .sp-heroes>*:not(.bw3-stage),html.aq-on:not(.aq-holo) #tab-home #whHud,html.aq-on:not(.aq-holo) #tab-home #whToday{opacity:0!important;pointer-events:none!important}' +
            'html.aq-on:not(.aq-holo) #tab-home #whHud *,html.aq-on:not(.aq-holo) #tab-home .sp-heroes>*:not(.bw3-stage) *{pointer-events:none!important}' +
            'html.aq-on #spBubble .sp-creature,html.aq-on #spBubble svg.tmg-plant{opacity:0!important}' +
            /* second round, 15 Dec 2026: without the 3D world (reduced motion, no WebGL, Save-Data) her painted portrait is her on Home, in
               her sign colour: the clean Home (redesign-p1.css) must not hide it (it left an empty river); its name pill (words) stays away */
            'html.bw3-off:not(.aq-on) #tab-home .sp-heroes>#spBubble#spBubble{opacity:1!important;visibility:visible!important}' +
            'html.bw3-off:not(.aq-on) #tab-home #spBubble .sp-bubble-name{display:none!important}' +
            /* round 2, 15 Dec 2026: once her real body is drawn standing still (companion-portrait.js), Home shows it instead of the painting,
               as big as Home draws her live, above the Home bar; the bubble stays where it is (its tap), only its painting steps back */
            '#aqStill{position:fixed;left:50%;z-index:1;display:none;transform:translateX(-50%);pointer-events:none;object-fit:contain;-webkit-user-select:none;user-select:none}' +
            'html.bw3-off.aq-still:not(.aq-on) #aqStill{display:block!important}' +
            'html.bw3-off.aq-still:not(.aq-on) #tab-home .sp-heroes>#spBubble#spBubble>*{opacity:0!important}' +
            /* round 2, second pass: her layer (crumbs, the marks over her) is on the page itself, shown only while her aquarium is: inside
               #tab-home, Home's own layout (index.html g2h) wrapped it into its Extras group and hid it, so no heart was ever seen */
            '#aqLayer{position:fixed;inset:0;pointer-events:none;z-index:3;overflow:hidden;transition:opacity .3s ease}html.lr-on #aqLayer{opacity:0}html:not(.aq-on) #aqLayer{display:none}' +
            '.aq-say.aq-heart{width:' + K.HEART.h + 'px;height:' + Math.round(K.HEART.h * 0.92) + 'px;font-size:0;line-height:0;text-shadow:none}' +
            '.aq-heart svg{display:block;width:100%;height:100%;overflow:visible;filter:drop-shadow(0 0 4px var(--aq-glow,#fff)) drop-shadow(0 0 10px var(--aq-glow,#fff)) drop-shadow(0 1px 1px rgba(0,0,0,.35))}' +
            '.aq-food{position:absolute;width:9px;height:9px;margin:-4.5px;border-radius:50%;background:radial-gradient(#fff,#bff6ee 45%,rgba(140,240,230,0) 72%);box-shadow:0 0 12px 3px rgba(150,240,230,.7)}' +
            /* round 2, second pass: a mark rises and fades with her own clock (markTick), so it moves with her and her frames */
            '.aq-say{position:absolute;transform:translate(-50%,-50%);opacity:0;font:700 22px/1 -apple-system,system-ui,sans-serif;color:#fff;text-shadow:0 0 12px rgba(190,170,255,.95),0 1px 2px rgba(0,0,0,.5);will-change:transform,opacity}' +
            '.aq-hint{position:absolute;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 34px);transform:translateX(-50%);padding:9px 16px;border-radius:999px;font:600 13px/1.2 -apple-system,system-ui,sans-serif;color:#f2f5ff;' +
            'background:rgba(120,150,200,.22);-webkit-backdrop-filter:blur(18px) saturate(1.4);backdrop-filter:blur(18px) saturate(1.4);border:1px solid rgba(255,255,255,.28);white-space:nowrap;opacity:0;transition:opacity .6s ease}' +
            '.aq-hint.on{opacity:.92}' +
            '#aqMenuBtn{position:fixed;left:8px;top:8px;z-index:4;opacity:0;pointer-events:none;padding:8px 12px;border-radius:12px}#aqMenuBtn:focus-visible{opacity:1;pointer-events:auto}';
        D.head.appendChild(st);
    }

    const S = {
        api: null, THREE: null, jelly: null, key: '', on: false, holo: false, holoT: 0,
        p: [0, 0, 0], h: [0, 1, 0], up: [0, 1], swim: { v: 0, ph: 0 }, mode: 'rest', left: 2, target: [0, 0.1, 0], woke: 0, greet: 0, noticed: false,
        food: [], nextFood: 18, hv: null, over: 0, layer: null, hint: null, hintT: 0, scale: 1, lastKeyT: 0, t: 0, spin: 0, face: 0,
        head: null, axis: [0, 1], wig: 0, mood: null, ask: false,   /* round 2: her head as drawn, her axis on the screen, a wiggle and a mood after a touch, the ask screen open */
        petT: 0, twirl: 0, faceK: 1, drawn: null, marks: [],   /* round 2, second pass: s she looks at you after a touch, s left of a twirl, how much of her face the edge fade leaves, her heading as drawn */
        slip: [0, 0], away: false, follow: false, bk: 0,   /* 16 Dec 2026: how far the view carried her across the picture, she is past her room, she follows you to in front of you, how much of her way is her swim back */
        props: [], play: null, nap: 0,   /* her things in the water, the scene that leads her to them (jelly-things.js), and the seconds left of a nap she was sent to */
        out: { pos: null, vel: [0, 0, 0], h: [0, 1, 0], hid: [] }
    };
    const homeShown = () => { const t = D.getElementById('tab-home'); return !!(t && t.classList.contains('active') && S.api && S.api.ready && !(S.api.isOpen && S.api.isOpen())); };
    const tourStep = () => { try { return (W.LowiTutorial && LowiTutorial.step && LowiTutorial.step()) || ''; } catch (e) { return ''; } };
    const menuHome = () => !H.classList.contains('rd-p1') || H.classList.contains('rd-p1-plus') || tourOn();   /* Home shows its menu (the classic buttons, or a tour) */
    const tourOn = () => { try { return !!(W.LowiTutorial && LowiTutorial.isOn && LowiTutorial.isOn()); } catch (e) { return false; } };
    const lookC = { t: 0, v: '' };
    function who() {
        let lv = 1, sign = '';
        try { const T = W.LowiHerbTamagotchi, x = T && T.current && T.current(), Kc = W.LowiWorldHomeCore; if (x && x.m && Kc && Kc.stage) lv = Kc.stage(x.m.xp, true).index + 1; } catch (e) { }
        try { const B = W.LowiBirthCompanion, c = B && B.get && B.get(); sign = c && !c.misty && c.sign || ''; } catch (e) { }   /* round 2: the stand-in (no birthday yet) has no sign: a calm pearl, never a Pisces */
        /* 14 Dec 2026: her own look (cell-jelly-3d.js lookKey of the genome this phone shares), the same in every form; read at most
           every 2 s (the ride asks every frame) */
        const now = Date.now();
        if (!lookC.t || now - lookC.t > 2000) { lookC.t = now; try { const C = W.LowiCompanion, J = W.LowiCellJelly; lookC.v = C && C.genome && J.lookKey ? J.lookKey(C.genome()) : ''; } catch (e) { lookC.v = ''; } }
        return { form: W.LowiCellJelly.formFor(lv), sign, look: lookC.v };
    }
    function ensureJelly() {
        const w = who(), key = w.form + ':' + w.sign + ':' + w.look;
        if (S.jelly && S.key === key) return;
        if (S.jelly) S.jelly.dispose();
        S.jelly = W.LowiCellJelly.make(S.THREE, { form: w.form, sign: w.sign, look: w.look, renderOrder: 70 }); S.key = key;
        S.jelly.group.userData.lwKeep = true; S.jelly.group.userData.calmKeep = true; S.jelly.group.visible = false;
        S.head = headMeasured(S.jelly); if (S.head) K.HEAD[S.jelly.form] = S.head;   /* round 2: her swim room and her things go by her head as drawn */
        S.api.scene.add(S.jelly.group);
    }
    /* round 2: her head as drawn (cell-jelly-3d.js marks it userData.head from the Floramedusa on), [its middle along her axis, its radius]
       in her own units; the Jellybud and the Bloomedusa are mostly head: their form's K.HEAD */
    function headMeasured(j) {
        let out = null;
        try { const T = S.THREE, g = j.group; g.updateMatrixWorld(true); const inv = new T.Matrix4().copy(g.matrixWorld).invert(), v = new T.Vector3(), sc = new T.Vector3();
            g.traverse(m => { if (out || !m.userData || !m.userData.head || !m.geometry) return; m.geometry.computeBoundingSphere(); const bs = m.geometry.boundingSphere; v.copy(bs.center).applyMatrix4(m.matrixWorld).applyMatrix4(inv);
                m.getWorldScale(sc); const gs = g.scale.x || 1; out = [v.y, bs.radius * Math.max(sc.x, sc.y, sc.z) / gs]; }); } catch (e) { out = null; }
        return out && isFinite(out[0]) && out[1] > 0 ? out : null;
    }
    function layer() {
        if (S.layer && S.layer.isConnected) return S.layer;
        const host = D.getElementById('tab-home'); if (!host || !D.body) return null;
        S.layer = D.createElement('div'); S.layer.id = 'aqLayer'; S.layer.setAttribute('aria-hidden', 'true'); S.layer.setAttribute('data-rda', 'skip');   /* full screen on the page but not a window: no Back for it (index.html rdA, 15 Dec 2026) */
        S.hint = D.createElement('div'); S.hint.className = 'aq-hint'; S.layer.appendChild(S.hint);
        D.body.appendChild(S.layer);   /* round 2, second pass: on the page, not in #tab-home (its layout hid it) */
        if (!D.getElementById('aqMenuBtn')) { const b = D.createElement('button'); b.id = 'aqMenuBtn'; b.type = 'button'; b.textContent = tx('menu'); b.addEventListener('click', () => setHolo(!S.holo, 'key')); host.appendChild(b); }
        return S.layer;
    }
    const homeView = () => { try { const h = W.LowiHomeStream, v = h && h.view && h.wants && h.wants() ? h.view() : null; return v && isFinite(v.yaw) && v.tanY > 0 ? v : null; } catch (e) { return null; } };
    const view = () => { const cv = S.api.renderer.domElement, r = cv.getBoundingClientRect(); return { r, asp: r.width / Math.max(1, r.height) }; };
    const toPx = (p, v) => [v.r.left + (p[0] / v.asp + 1) / 2 * v.r.width, v.r.top + (1 - p[1]) / 2 * v.r.height];
    const fromPx = (x, y, v) => [((x - v.r.left) / v.r.width * 2 - 1) * v.asp, 1 - (y - v.r.top) / v.r.height * 2, 0];
    const snd = (k, o) => { try { W.LowiJellyVoice && LowiJellyVoice.play(k, Object.assign({ form: S.jelly ? S.jelly.form : 0 }, o || {})); } catch (e) { } };
    const SAY_SND = { '?': 'notice', '!': 'notice', '!?': 'notice', '\u2665': 'pet', 'z': 'sleep' };
    /* round 2, second pass: a mark over her ('?', '!', 'z', a note, a heart) goes above the top of her head or crown as drawn this frame,
       or beside her head while she talks (markSpot). It is placed a moment later in the same turn (a microtask), so a line she starts in
       the same touch (jelly-talk.js pet) is known. The heart: white, its glow her sign's colour, 28 px, rising 40 px as it fades. */
    const HEART_SVG = '<svg viewBox="0 0 28 26" aria-hidden="true"><path d="M14 25.2C6.4 19.6 1 14.7 1 8.5 1 4.4 4.1 1.3 8 1.3c2.5 0 4.6 1.3 6 3.3 1.4-2 3.5-3.3 6-3.3 3.9 0 7 3.1 7 7.2 0 6.2-5.4 11.1-13 16.7z" fill="#fff"/></svg>';
    let glowC = { key: null, v: '#fff' };
    function glowOf() { const k = S.key; if (glowC.key === k) return glowC.v; glowC.key = k; let v = '#fff';
        try { const sg = who().sign, P = W.LowiCellJelly.palette(sg), c = P && (P.glow || P.a); if (c) v = 'rgb(' + c.map(n => Math.round(clamp(n, 0, 1) * 255)).join(',') + ')'; } catch (e) { } glowC.v = v; return v; }
    /* her outline on the screen (px) as drawn this frame, without the little things circling her and without her flat glows: { l, r, t, ax } */
    let OV = null;
    function outlinePx(v) {
        const T = S.THREE, cam = S.api && S.api.camera, g = S.jelly && S.jelly.group; if (!T || !cam || !g) return null;
        if (!OV) OV = { a: new T.Vector3() };
        let l = 1e9, r = -1e9, t = 1e9, tx = 0, tn = 0; const pts = [];
        try { g.updateMatrixWorld(true); cam.updateMatrixWorld();
            g.traverse(m => { const f = (+m.renderOrder || 0) % 1; if (f > 0.945 && f < 0.999) return; const pa = m.isMesh && m.visible && m.geometry && m.geometry.type !== 'PlaneGeometry' && m.geometry.attributes && m.geometry.attributes.position; if (!pa) return;
                for (let i = 0, st = Math.max(1, Math.ceil(pa.count / 1200)); i < pa.count; i += st) { const q = OV.a.fromBufferAttribute(pa, i).applyMatrix4(m.matrixWorld).project(cam); if (!(q.z < 1)) continue;
                    const x = v.r.left + (q.x + 1) / 2 * v.r.width, y = v.r.top + (1 - q.y) / 2 * v.r.height; pts.push(x, y); if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; } }); } catch (e) { return null; }
        if (!pts.length) return null;
        for (let i = 0; i < pts.length; i += 2) if (pts[i + 1] < t + 8) { tx += pts[i]; tn++; }
        return { l, r, t, ax: tn ? tx / tn : (l + r) / 2 };
    }
    function talkState() { try { const T = W.LowiJellyTalk, s = T && T.state && T.state(); return s || null; } catch (e) { return null; } }
    function markAt(ch, v) {
        const hd = headPx(v), ts = talkState(), b = D.getElementById('jtBubble'); let bx = null;
        if (ts && ts.showing && b && !b.hidden) { const r = b.getBoundingClientRect(); if (r.width && b.classList.contains('on')) bx = r.left + r.width / 2; }
        let carried = null; try { const t = W.LowiJellyThings && W.LowiJellyThings.state && W.LowiJellyThings.state(), q = t && t.held && t.px; if (q && isFinite(q.y) && isFinite(q.r)) carried = q.y - q.r * 1.25; } catch (e) { }   /* the pearl on her head: above it */
        return markSpot({ box: outlinePx(v), head: hd, talking: !!(ts && ts.showing), bx, w: W.innerWidth || v.r.width, top: safeTop() + 4, ring: ringBox(), h: ch === '♥' ? K.HEART.h : 24, carried });
    }
    function say(ch) { if (SAY_SND[ch]) snd(SAY_SND[ch]); const L = layer(); if (!L) return; const e = D.createElement('span'), heart = ch === '♥';
        e.className = 'aq-say' + (heart ? ' aq-heart' : ''); e.setAttribute('data-ch', ch); if (heart) { e.innerHTML = HEART_SVG; e.style.setProperty('--aq-glow', glowOf()); } else e.textContent = ch;
        e.style.visibility = 'hidden'; L.appendChild(e); const mk = { el: e, t0: S.t, heart }; S.marks.push(mk); setTimeout(() => { e.remove(); const i = S.marks.indexOf(mk); if (i >= 0) S.marks.splice(i, 1); }, 15000);   /* only a safety net: her clock ends it (markTick) */
        const put = () => { try { const v = view(), q = markAt(ch, v) || { x: toPx(S.p, v)[0], y: toPx(S.p, v)[1] - v.r.height * 0.2 }; e.style.left = Math.round(q.x) + 'px'; e.style.top = Math.round(q.y) + 'px'; e.setAttribute('data-beside', q.beside ? '1' : '0'); } catch (x) { } e.style.visibility = ''; markTick(); };
        if (typeof queueMicrotask === 'function') queueMicrotask(put); else Promise.resolve().then(put); }
    function markTick() { for (let i = S.marks.length - 1; i >= 0; i--) { const m = S.marks[i], u = (S.t - m.t0) / (m.heart ? K.HEART.s : 1.9); if (u >= 1) { m.el.remove(); S.marks.splice(i, 1); continue; } const L = markLook(u, m.heart);
        m.el.style.opacity = L.o.toFixed(3); m.el.style.transform = 'translate(-50%,calc(-50% - ' + L.y.toFixed(1) + 'px)) scale(' + L.s.toFixed(3) + ')'; } }
    function addFood(p, sink) { if (S.food.length >= K.FOOD_MAX) { const o = S.food.shift(); o.el.remove(); } const L = layer(); if (!L) return; const el = D.createElement('i'); el.className = 'aq-food'; L.appendChild(el); S.food.push({ p: [p[0], p[1], p[2] || 0], el, sink: sink || 0.012 }); }
    function showHint(on) { if (!S.hint) return; if (on) S.hint.textContent = tx('hint'); S.hint.classList.toggle('on', !!on); }
    function setHolo(on, why) {
        on = !!on; if (on && H.classList.contains('lr-on')) return; /* she is out on the stream: Home's menu waits until she is back */
        /* 15 Dec 2026 (owner: "when I open the app, I can still see a glitch for like a split second"): her menu pose (docked big in her old
           glass bubble) came up every time Home opened, the app came back or the ride ended, and redesign-p1.js took it away again a
           moment later: for a few frames the bubble flashed. Where Home has no menu (the redesign's clean Home) she never takes it. */
        if (on && why === 'open' && !menuHome()) return;
        if (S.holo === on) return; S.holo = on; S.holoT = performance.now();
        H.classList.toggle('aq-holo', on);
        if (on) { showHint(false); if (why === 'tap') LS.set(LEARN_KEY, String(Math.min(K.LEARN, (+LS.get(LEARN_KEY) || 0) + 1))); }
        S.left = 0;
        try { W.dispatchEvent(new CustomEvent('lowi:aq-holo', { detail: { on } })); } catch (e) { }
    }
    /* 15 Dec 2026 (the same glitch): the app opens on a still picture of her world taken with her in it (index.html #lwShellJs,
       lowi.launch.poster), and with it where she was then (lowi.launch.her). The first time Home shows, she starts at that spot, so the
       live world takes over from the picture without her jumping. Only when that picture is the one on screen (html.lw-poster). */
    /* the opening's own view (home-stream.js front()): out of the picture (or swimming back to it), she is in front of you at once,
       where Home always opens with her; in it, she stays where she is */
    function fromCut(vw) {
        S.over = 0; S.slip = [0, 0]; S.bk = 0;
        if (!S.away && !S.follow && inView(S.p, vw.asp)) return;
        const f = room(vw), q = frontSpot(f, [0, 0, S.p[2]], () => 0.5);
        S.p = q.slice(); S.target = q.slice(); S.away = S.follow = false; S.mode = 'rest'; S.left = 2; S.snap = true; if (S.swim) S.swim.v = 0;
    }
    function fromPoster() {
        if (S.posed) return; S.posed = true;
        try {
            if (!H.classList.contains('lw-poster')) return;
            const o = JSON.parse(LS.get('lowi.launch.her') || 'null'), ok = a => Array.isArray(a) && a.length === 3 && a.every(n => typeof n === 'number' && isFinite(n));
            if (!o || o.v !== 1 || Math.abs(o.w - W.innerWidth) > 2 || Math.abs(o.h - W.innerHeight) > 2 || !ok(o.p) || !ok(o.hd)) return;
            /* 16 Dec 2026: a spot out of the picture (kept by an older build from a turned view) is not where the app opens: she starts in front */
            const asp = W.innerWidth / Math.max(1, W.innerHeight); if (!(Math.abs(o.p[0]) <= asp * 0.9) || !(Math.abs(o.p[1]) <= 0.9)) return;
            S.p = o.p.slice(); S.target = o.p.slice(); S.h = o.hd.slice(); if (typeof o.f === 'number' && isFinite(o.f)) S.face = o.f;
            S.mode = 'rest'; S.left = 2; S.snap = true;
        } catch (e) { }
    }
    function setOn(on) {
        if (S.on === on) return; S.on = on; H.classList.toggle('aq-on', on);
        if (!on) { S.hv = null; S.over = 0; S.slip = [0, 0]; S.away = S.follow = false; S.bk = 0; S.pull = null; H.classList.remove('aq-holo'); S.holo = false; if (S.jelly) S.jelly.group.visible = false; showHint(false); }
        else { layer(); fromPoster(); S.hintT = performance.now() + 2500; setHolo(true, 'open'); } /* 9 Dec: every time Home opens the menu is there for 10 s, then fades to her aquarium */
    }

    /* ---------- placing her: a point of her water (screen half-heights, y up, z into the picture) to the world ---------- */
    let V = null;
    function vecs() { const T = S.THREE; return V || (V = { a: new T.Vector3(), b: new T.Vector3(), c: new T.Vector3(), e: new T.Vector3(), x: new T.Vector3(), y: new T.Vector3(), z: new T.Vector3(), m: new T.Matrix4(), q: new T.Quaternion(), cq: new T.Quaternion() }); }
    /* her heading in her water (z into the picture) as the viewer sees it (z towards you), and back: the same turn both ways */
    const seenH = h => [h[0], h[1], -h[2]];
    /* her body's turn: +Y along heading hd (in the frame given by quaternion base), her front (+Z) kept towards the viewer where it can */
    function orient(group, hd, baseQ, roll) {
        const v = vecs(); v.y.set(hd[0], hd[1], hd[2]).normalize();
        v.z.set(0, 0, 1); v.z.addScaledVector(v.y, -v.z.dot(v.y)); if (v.z.lengthSq() < 0.02) { v.z.set(0, hd[2] > 0 ? -1 : 1, 0); v.z.addScaledVector(v.y, -v.z.dot(v.y)); } v.z.normalize();
        v.x.crossVectors(v.y, v.z).normalize();
        v.m.makeBasis(v.x, v.y, v.z); v.q.setFromRotationMatrix(v.m);
        if (roll) { v.cq.setFromAxisAngle(v.a.set(0, 1, 0), roll); v.q.multiply(v.cq); }
        group.quaternion.copy(baseQ).multiply(v.q);
    }
    /* round 2, second pass (her eyes went to thin black slashes on the edge of her head as she turned): her face, as a whole, fades out
       between 42 and 68 degrees from you (edgeFade) and back in as she turns to you. cell-jelly-3d.js update() sets each part's own
       fade every frame; this scales it once more, after her turn for this frame is set. -> how much is left (0..1) */
    const FF = new WeakMap(); let FV = null;
    function faceParts(j) { let f = FF.get(j); if (f) return f; const parts = []; try { j.group.traverse(m => { if (m.isMesh && m.material && m.userData && m.userData.n && m.userData.op != null && Math.abs(((+m.renderOrder || 0) % 1) - 0.9) < 0.004) parts.push(m); }); } catch (e) { } f = { parts, g: parts.length ? parts[0].parent : null }; FF.set(j, f); return f; }
    function fadeFace(j, eye) {
        const T = S.THREE; if (!j || !eye || !T) return 1; const f = faceParts(j); if (!f.g) return 1;
        if (!FV) FV = { p: new T.Vector3(), n: new T.Vector3(), q: new T.Quaternion() };
        try { f.g.getWorldPosition(FV.p); f.g.getWorldQuaternion(FV.q); FV.n.set(0, 0, 1).applyQuaternion(FV.q); FV.p.subVectors(eye, FV.p).normalize(); } catch (e) { return 1; }
        const c = FV.n.dot(FV.p), k = edgeFade(c);
        if (k < 0.999) for (const m of f.parts) { m.material.opacity *= k; if (k < 0.01) m.visible = false; }
        if (blinkOff(f.g.scale.y)) f.g.scale.y = 1;   /* no squashed face: see blinkOff */
        return k;
    }
    function place(dt) {
        const T = S.THREE, cam = S.api.camera, v = vecs(), g = S.jelly.group, vw = view();
        cam.updateMatrixWorld(); cam.getWorldQuaternion(v.cq); const baseQ = v.cq.clone();
        const d = 6 * (1 + 0.35 * clamp(S.p[2], K.BOUNDS.z0, K.BOUNDS.z1)), m = cam.projectionMatrix.elements, hh = d / m[5];
        /* through the camera's own projection: Home's view is not centred on the screen */
        v.a.set(d * (S.p[0] / vw.asp + m[8]) / m[0], d * (S.p[1] + m[9]) / m[5], -d).applyMatrix4(cam.matrixWorld); g.position.copy(v.a);
        const tall = S.holo ? Math.min(K.TALL[S.jelly.form], 250 / Math.max(1, vw.r.height)) : room(vw).s * S.jelly.height;   /* 15 Dec 2026: as big as her form, smaller only where the screen has no room for all of her */
        const want = tall * hh / S.jelly.height * (S.holo ? 1 : farScale(S.p[2])); S.scale += (want - S.scale) * (S.snap ? 1 : Math.min(1, dt * 4)); S.snap = false; g.scale.setScalar(S.scale);
        const tl = tilt(seenH(S.h), S.up, dt); S.up = tl.up;   /* 15 Dec 2026: never end-on to you (tilt) */
        /* round 2: a touch on her: she wiggles (rocks side to side in the picture) and bounces a little, for K.WIG s */
        if (S.wig > 0) { const k = S.wig / K.WIG, w = Math.sin((K.WIG - S.wig) * 22) * 0.3 * k, c = Math.cos(w), sn = Math.sin(w), a = tl.a; tl.a = [a[0] * c - a[1] * sn, a[0] * sn + a[1] * c, a[2]]; g.scale.multiplyScalar(1 + 0.07 * Math.abs(Math.sin((K.WIG - S.wig) * 11)) * k); }
        S.axis = [tl.a[0], tl.a[1]]; S.drawn = tl.a;
        orient(g, tl.a, baseQ, S.spin + S.face);   /* 10 Dec: swimming into the picture her bell leans away from you (it leant towards you), and her front turns where she goes */
    }

    /* a point of her water in the world, the way she is placed herself: { pos (world), hh: world units per half screen height there } */
    function spot(p, out) {
        const cam = S.api.camera, vw = view(), m = cam.projectionMatrix.elements, d = 6 * (1 + 0.35 * clamp(p[2], K.BOUNDS.z0, K.BOUNDS.z1));
        out = out || new S.THREE.Vector3(); out.set(d * (p[0] / vw.asp + m[8]) / m[0], d * (p[1] + m[9]) / m[5], -d).applyMatrix4(cam.matrixWorld);
        return { pos: out, hh: d / m[5] };
    }
    /* where the ride takes her over: her place on the screen, and the height its sprite needs so that her body is drawn exactly as
       tall as Home draws it this frame (the ride draws her body 0.75 x sqrt(her height) of its sprite) */
    function rideFrom(vw) { const q = toPx(S.p, vw || view()), g = S.jelly.group, m = S.api.camera.projectionMatrix.elements; let px = room(vw || view()).s * S.jelly.height * (vw || view()).r.height / 2 * farScale(S.p[2]);
        try { const v = vecs(); g.getWorldPosition(v.a).applyMatrix4(S.api.camera.matrixWorldInverse); px = g.scale.x * S.jelly.height * m[5] / Math.max(1e-3, -v.a.z) * (vw || view()).r.height / 2; } catch (e) { }
        return { x: q[0], y: q[1], h: px / (0.75 * Math.sqrt(S.jelly.height)) }; }
    /* back from the ride (stream-ride.js, the camera flying home): where Home will show her when it takes over, for the ride to
       bring her to (homeSpot), and the frame it takes over (arrive): she is there, at rest, at her size */
    function homeSpot() { if (!S.jelly || !S.api) return null; const vw = view(), p = [0, 0.06, 0], q = toPx(p, vw); S.arr = p; return { x: q[0], y: q[1], h: room(vw).s * S.jelly.height * vw.r.height / 2 / (0.75 * Math.sqrt(S.jelly.height)) }; }
    function arrive() { if (!S.arr) return; S.p = S.arr.slice(); S.target = S.arr.slice(); S.arr = null; S.mode = 'rest'; S.left = 2.5; S.pull = null; S.over = 0; S.slip = [0, 0]; S.away = S.follow = false; S.bk = 0; S.hv = null; S.snap = true; S.swim.v = 0;
        /* the world draws the moment it has its canvas back, before its next frame: she is in it already, where she will be */
        try { if (S.jelly && S.api && S.api.scene) { if (S.jelly.group.parent !== S.api.scene) { S.api.scene.add(S.jelly.group); S.h = seenH(RD.h); } S.jelly.group.visible = true; place(0); S.snap = true; } } catch (e) { } }
    /* ---------- her life at Home ---------- */
    /* her room on the screen this moment: under the top safe area, over the Home bar, for her form (15 Dec 2026) */
    let roomAt = 0, roomST = -1, roomTB = [0.9, -0.62], roomKey = '', roomJ = null, roomFit = null;
    function room(v) {
        const now = performance.now();
        if (now - roomAt > 1000) { roomAt = now; try {
            const b = D.getElementById('rdDock'), br = b && b.getBoundingClientRect(), H2 = v.r.height / 2;
            if (roomST < 0) { const pr = D.createElement('div'); pr.style.cssText = 'position:fixed;top:0;left:0;height:env(safe-area-inset-top,0px);width:0;visibility:hidden;pointer-events:none'; D.body.appendChild(pr); roomST = pr.getBoundingClientRect().height || 0; pr.remove(); }
            const st = roomST;
            const topPx = Math.max(v.r.top, st + 6), barPx = br && br.height && br.top > v.r.top + v.r.height * 0.5 ? br.top - 4 : v.r.top + v.r.height * 0.81;
            roomTB = [1 - (topPx - v.r.top) / H2, 1 - (barPx - v.r.top) / H2];
        } catch (e) { } }
        let tan = 0; try { tan = 1 / S.api.camera.projectionMatrix.elements[5]; } catch (e) { }
        const key = (S.jelly ? S.jelly.form + S.jelly.look : '') + '|' + v.asp.toFixed(4) + '|' + roomTB.map(x => x.toFixed(4)).join() + '|' + (tan || 0).toFixed(3);
        if (key !== roomKey || roomJ !== S.jelly) { roomKey = key; roomJ = S.jelly; const body = S.jelly ? { ext: S.jelly.ext, height: S.jelly.height, tan } : null; roomFit = fit(S.jelly ? S.jelly.form : 0, v.asp, roomTB[0], roomTB[1], body); roomFit.swim = swim(S.jelly ? S.jelly.form : 0, v.asp, roomTB[1], roomFit, body); }
        return roomFit;
    }
    /* where she may go swimming or playing (swim()): her head whole on the screen */
    function swimRoom(v) { return room(v).swim; }
    /* round 2: px per unit of her body on the screen at depth z, her head there (a circle, px), her level ring's corner and the room round it */
    const unitPx = (v, z) => room(v).s * farScale(z) * v.r.height / 2;
    function headPx(v, p, axis) { if (!S.jelly) return null; p = p || S.p; return headAt(toPx(p, v), axis || S.axis, headOf(S.jelly.form, S.head), unitPx(v, p[2])); }
    function ringBox() { const el = D.getElementById('herLevel'); if (!el || el.hidden) return null; const R = (W.LowiHerLevel && W.LowiHerLevel.SPOT) || K.RING, st = Math.max(0, roomST), p = K.RING.pad; return { l: R.left - p, t: st + R.top - p, r: R.left + R.size + p, b: st + R.top + R.size + p }; }
    /* a place for her middle where her head (upright) is clear of the ring */
    function ringFree(t, v) { const z = ringBox(); if (!z || !S.jelly) return t; const d = clearRing(headPx(v, t, [0, 1]), z); return d[0] || d[1] ? [t[0] + d[0] * 2 / v.r.height, t[1] - d[1] * 2 / v.r.height, t[2]] : t; }
    /* round 2: the ask screen (jelly-talk.js #jtForm) is open: she rests right under its example, all of her clear of it, and looks at you */
    const askOpen = () => H.classList.contains('jt-asking') && !!D.getElementById('jtForm');
    function askSpot(v) {
        const f = swimRoom(v), ex = D.querySelector('#jtForm .jt-exrow') || D.getElementById('jtForm'), r = ex && ex.getBoundingClientRect();
        if (!r || !S.jelly) return [0, f.y1, 0];
        const up = ((S.jelly.ext ? S.jelly.ext[1] : K.EXT[S.jelly.form][1]) * 1.2 + K.SWAY) * unitPx(v, 0), y = fromPx(0, r.bottom + 14 + up, v)[1];   /* her things circle a little above her reach */
        return [0, clamp(y, f.y0, Math.max(f.y0, f.y1)), 0];
    }
    function mood(k, s) { S.mood = { k, t: s }; }
    /* a touch on her (round 2, second pass: "I tap her ... and she turns her back on me ... it takes almost half a second before she even
       wiggles"): the moment the finger lands on her she wiggles and turns her face to you (touchHer: half a turn in a quarter second, no
       spin), and looks at you for K.PET.s; a tap then brings the heart (say) and maybe a short line (pet: jelly-talk.js, with its own
       wait). A wiggle already running is not started again (no jolt). No XP. */
    function touchHer() { if (!(S.wig > 0.05)) S.wig = K.WIG; S.face = wrapA(S.face + S.spin); S.spin = 0; S.twirl = 0; S.petT = K.PET.s; mood('happy', K.MOOD); }
    function pet() { if (!(S.wig > 0.05)) S.wig = K.WIG; S.twirl = 0; S.petT = Math.max(S.petT || 0, K.PET.s - 0.4); mood('happy', K.MOOD); try { W.LowiJellyTalk && W.LowiJellyTalk.pet && W.LowiJellyTalk.pet(); } catch (e) { } }
    /* a cheer, a crumb eaten, back from a pull: one quick full turn that ends facing you (K.TWIRL), not while she looks at you after a touch */
    function twirl() { if (!(S.petT > 0)) S.twirl = K.TWIRL; }
    /* what her things (jelly-things.js) know of her: where she is, and since round 2 her head (head: its middle in her water, hr: its
       radius, hy: how far above her middle it sits upright), the room she swims in and the range a thing may roll in for her head to reach it */
    function herEnv(v, sp) { const f = S.jelly.form, rf = room(v), hd = headOf(f, S.head), s = rf.s * farScale(S.p[2]);
        return { p: S.p, h: S.h, mode: S.mode, speed: sp, tall: K.TALL[f], form: f, head: [S.p[0] + S.axis[0] * hd[0] * s, S.p[1] + S.axis[1] * hd[0] * s], hr: hd[1] * s, hy: hd[0] * s, room: rf.swim, range: pearlRange(rf.swim, hd, rf.s, v.asp) }; }
    function pickTarget(v) { const B = K.BOUNDS, f = swimRoom(v); return ringFree([(Math.random() * 2 - 1) * f.x, f.y0 + Math.random() * (f.y1 - f.y0) * 0.92, B.z0 + Math.random() * (B.z1 - B.z0)], v); }
    function live(dt) {
        const vw = view(), now = performance.now(); S.t += dt;
        /* 19 Dec 2026 (her-needs.js): how her needs show in her body (null: she is fine). still: she lies there and does not wake */
        const nb = needBody(); if (nb && nb.still) { S.woke = 0; S.nap = 0; S.greet = 0; S.petT = 0; S.mood = null; S.play = null; if (S.mode !== 'sleep' && S.mode !== 'dock') S.left = 0; }
        const night = isNight(new Date().getHours()) || !!(nb && nb.still); S.woke = Math.max(0, S.woke - dt); S.greet = Math.max(0, S.greet - dt); S.nap = Math.max(0, S.nap - dt);
        S.wig = Math.max(0, S.wig - dt); if (S.mood && (S.mood.t -= dt) <= 0) S.mood = null; S.ask = askOpen();
        S.left -= dt; S.petT = Math.max(0, (S.petT || 0) - dt);
        if (S.petT > 0 && S.mode === 'wander' && !S.pull) { S.mode = 'rest'; S.target = S.p.slice(); S.left = Math.max(S.left, S.petT + 0.6); }   /* a touch on her: she stops to look at you */
        const seen = f => Math.abs(f.p[0]) <= vw.asp + 0.05 && Math.abs(f.p[1]) <= 1.05, nFood = S.food.filter(seen).length;   /* 16 Dec 2026: a crumb you turned away from is not hers to chase: only the ones in the picture */
        const wantsDock = S.holo, hasFood = nFood > 0;
        /* the view turned or zoomed: she, where she is heading and every crumb stay where they are in the world */
        const hv = homeView();
        /* 16 Dec 2026 (owner: "when I open my app, the camera opens and shows something completely different"): the app opened again
           (home-stream.js front(): the view looks ahead, cut counts it). That is no turn in the world: she is not carried off; if she
           was out of the picture she is in front of you again (fromCut) */
        if (hv && S.hv && hv.cut !== S.hv.cut) { fromCut(vw); S.hv = hv; }
        if (hv && S.hv) {
            const dy = wrapA(hv.yaw - S.hv.yaw), dp = hv.pitch - S.hv.pitch;
            if (dy || dp || hv.tanY !== S.hv.tanY) {
                const r = turnPoint(S.p, dy, dp, S.hv.tanY, hv.tanY, S.over); S.slip[0] += r.p[0] - S.p[0]; S.slip[1] += r.p[1] - S.p[1]; S.p = r.p; S.over = r.over;   /* slip: how far the view has carried her across the picture */
                if (S.pull) S.pull.p = turnPoint(S.pull.p, dy, dp, S.hv.tanY, hv.tanY, 0).p; else if (!S.follow) S.target = turnPoint(S.target, dy, dp, S.hv.tanY, hv.tanY, 0).p;   /* following you, her place is in front of you: it turns with you */
                S.food.forEach(f => { f.p = turnPoint(f.p, dy, dp, S.hv.tanY, hv.tanY, 0).p; });
                S.props.forEach(o => { if (o.p) o.p = turnPoint(o.p, dy, dp, S.hv.tanY, hv.tanY, 0).p; });
            }
        }
        S.hv = hv;
        if (S.pull && S.holo) S.pull = null;
        if (S.pull) { S.mode = 'pull'; S.left = 1; S.target = S.pull.p; S.pull.t += dt; }
        else if (S.left <= 0 || (wantsDock && S.mode !== 'dock') || (!wantsDock && S.mode === 'dock') || (hasFood && S.mode !== 'eat' && S.mode !== 'dock' && !(S.nap > 0)) || (!hasFood && S.mode === 'eat') || (!!S.play !== (S.mode === 'play')) || (S.nap > 0 && (S.mode === 'rest' || S.mode === 'wander' || S.mode === 'play')) || (S.ask !== (S.mode === 'ask') && !S.holo)) {
            const n = decide({ mode: S.mode, food: nFood, night, holo: S.holo, woke: S.woke, play: !!S.play, nap: S.nap, ask: S.ask });
            if (n.mode === 'eat' && S.mode !== 'eat' && !S.noticed) { S.noticed = true; say('?'); mood('surprised', 1); }
            if (n.mode !== 'eat') S.noticed = false;
            S.mode = n.mode; S.left = n.left;
            if (n.mode === 'wander') S.target = pickTarget(vw);
            if (n.mode === 'sleep') { const f = room(vw); S.target = S.nap > 0 ? [S.p[0], Math.max(f.y0, S.p[1] - 0.1), clamp(S.p[2], K.BOUNDS.z0, K.BOUNDS.z1)] : [clamp(S.p[0] * 0.6, -f.x, f.x), f.y0 + 0.02, 0.1]; }   /* a nap: she dozes off where she is; at night she goes down to her place */
        }
        /* 16 Dec 2026: the view turned and left her behind (she kept her place in the world). lost: she is past her room (by more than
           K.BACK.out, until she is within K.BACK.in of it) and swims back (carry, below). Free (resting or wandering), she then follows you: one
           new place in front of you, also when the view only carried her across the picture (slip). It is picked once and stays
           until she is there: no new place every frame. */
        const sw = swimRoom(vw), full = room(vw), free = !S.holo && !S.pull && (S.mode === 'rest' || S.mode === 'wander' || S.mode === 'sleep' || S.mode === 'eat' || S.mode === 'play');
        const od = outside(S.p, sw);
        if (free && (od > K.BACK.out || S.over)) S.away = true; else if (!free || od < K.BACK.in) S.away = false;
        const lost = S.away, roam = free && (S.mode === 'rest' || S.mode === 'wander') && !(S.petT > 0);
        if (S.follow && S.mode !== 'wander') S.follow = false;
        if (roam && !S.follow && (lost || Math.hypot(S.slip[0], S.slip[1]) > K.BACK.turn)) { S.mode = 'wander'; S.follow = true; S.target = frontSpot(full, S.p); S.left = 14; }
        if (S.follow || !roam) S.slip[0] = S.slip[1] = 0;
        if (S.holo) S.over = 0; else if (S.over && lost) { S.over *= Math.exp(-dt * K.BACK.over); if (Math.abs(S.over) < 0.01) S.over = 0; }
        let want = 0, sleep = 0;
        if (S.mode === 'dock') { const b = D.getElementById('spBubble'), r = b && b.getBoundingClientRect(); S.target = r && r.width ? fromPx(r.left + r.width / 2, r.top + r.height * 0.46, vw) : [0, 0, 0]; }
        if (S.mode === 'play') { if (S.play) { const f = swimRoom(vw); S.target = [clamp(S.play.p[0], -f.x, f.x), clamp(S.play.p[1], f.y0, f.y1), S.play.p[2]]; S.target = ringFree(S.target, vw); } else S.left = 0; }   /* a scene leads her as far as her swim room (her head whole), never under her level ring */
        if (S.mode === 'ask') S.target = askSpot(vw);   /* round 2: the ask screen is open: she rests under its example */
        /* 16 Dec 2026: a crumb past her room (above it, by the bar, beside a big form): she swims as near as her room goes and waits
           there (S.waitEat), and the water brings it to her head (K.BACK.draw). Before, she pushed against the edge of her room for it. */
        if (S.mode === 'eat') { let best = null, bd = 1e9; S.food.forEach(f => { if (!seen(f)) return; const dd = Math.hypot(f.p[0] - S.p[0], f.p[1] - S.p[1]); if (dd < bd) { bd = dd; best = f; } }); if (best) { S.target = into(best.p, sw, 0);
            const hd = headOf(S.jelly.form, S.head), us = full.s * farScale(S.p[2]), hc = [S.p[0] + S.axis[0] * hd[0] * us, S.p[1] + S.axis[1] * hd[0] * us], hdist = Math.hypot(best.p[0] - hc[0], best.p[1] - hc[1]);
            S.waitEat = outside(best.p, sw) > 0 && Math.hypot(S.target[0] - S.p[0], S.target[1] - S.p[1]) < (S.waitEat ? 0.16 : 0.08);
            if (S.waitEat && hdist > 1e-3) { const k = Math.min(1, K.BACK.draw * dt / hdist); best.p[0] += (hc[0] - best.p[0]) * k; best.p[1] += (hc[1] - best.p[1]) * k; }
            if ((bd < Math.max(0.1, K.TALL[S.jelly.form] * 0.35) || hdist < hd[1] * us * 0.8) && Math.abs(best.p[2] - S.p[2]) < 0.6) { best.el.remove(); S.food.splice(S.food.indexOf(best), 1); twirl(); S.greet = 0.9; if (!S.food.some(seen)) say('♥'); else snd('eat'); try { navigator.vibrate && navigator.vibrate(6); } catch (e) { } } } } else S.waitEat = false;
        /* 16 Dec 2026: wherever she heads is inside the room she can reach: swimming her swim room, following you and at rest the room
           where all of her is in view (at rest a little above its floor: she sinks and catches herself) */
        if (!S.holo && !S.pull) { if (S.mode === 'wander') S.target = into(S.target, S.follow ? full : sw, 0); else if (S.mode === 'rest') S.target = into(S.target, full, 0.06); else if (S.mode === 'sleep') S.target = into(S.target, full, 0); }
        if (nb && nb.still && S.mode === 'sleep') S.target = [0, full.y0 - 0.1, 0.1];   /* gone: she lies in the middle of her floor, all of her in view */
        if (nb && nb.low > 0 && !S.holo && !S.pull && (S.mode === 'rest' || S.mode === 'wander')) S.target[1] += (full.y0 + 0.24 - S.target[1]) * nb.low;   /* weak or fading she keeps to the floor */
        const deep = S.mode === 'eat' || S.mode === 'pull' || S.mode === 'play', dz = S.target[2] - S.p[2];
        /* to a far crumb or a far pull her depth eases by itself; her heading stays mostly across the picture */
        const to = [S.target[0] - S.p[0], S.target[1] - S.p[1], deep ? dz * 0.1 : dz], dist = Math.hypot(to[0], to[1], to[2]);
        const p0 = S.p.slice();
        if (deep) S.p[2] += dz * Math.min(1, dt * 1.5);
        else if (S.p[2] > K.BOUNDS.z1) S.p[2] += (K.BOUNDS.z1 - S.p[2]) * Math.min(1, dt * 0.5);
        if (S.mode === 'wander') { want = lost ? 0.9 : S.follow ? 0.6 : 0.35; if (dist < 0.12) S.left = 0; }
        else if (S.mode === 'eat') want = S.waitEat ? (S.p[1] < S.target[1] - 0.05 ? 0.18 : 0) : 0.85;   /* waiting for a crumb she hovers as at rest */
        else if (S.mode === 'play') want = S.play && dist > Math.max(S.play.near, 0.05) ? S.play.want : S.p[1] < S.target[1] - 0.05 ? 0.18 : 0;   /* led to a thing; waiting by it she hovers as at rest. 16 Dec 2026: within 0.05 of it she no longer strokes (there her bell points up, so every stroke took her up and away from it, and she sank back: a vibration three times a second); the water carries her the last bit (below) */
        else if (S.mode === 'pull') want = 1;
        else if (S.mode === 'dock' || S.mode === 'ask') want = 0;
        else if (S.mode === 'sleep') { want = dist > 0.2 ? 0.2 : 0; sleep = dist > 0.3 ? 0.3 : 1; }
        else want = S.p[1] < S.target[1] - 0.06 ? 0.18 : 0; /* rest: she lets herself sink, then catches herself */
        if (nb && nb.slow > 0 && S.mode !== 'pull' && S.mode !== 'dock') want *= 1 - nb.slow;   /* hungry, unwell or weak: slower strokes */
        if (S.greet > 0) want = Math.max(want, 0.9);
        /* down she lets herself sink (the water carries her across); the Jellybud dives head first to a crumb or a thing she plays with,
           a bigger form (that may hardly lean, fit()) sinks to it too: the lean limit turned her dive into a swim up (15 Dec 2026) */
        /* round 2: with a little give (in below -0.45, out above -0.35): on the line she swam and sank on every other frame, a flutter */
        const rd = dist > 0.05 ? to[1] / dist : 0; S.down = dist > 0.05 && rd < (S.down ? -0.35 : -0.45); const down = S.down; if (down && S.mode !== 'pull' && (room(vw).lean < 1.2 || (S.mode !== 'eat' && S.mode !== 'play'))) want = 0;
        if (lost) want = Math.max(want, S.mode === 'sleep' ? 0.35 : S.mode === 'rest' ? 0.3 : 0.9);   /* 16 Dec 2026: past her room she strokes back, also to a place below her (asleep or looking at you: slowly) */
        /* round 2: whether she strokes towards it or hangs upright holds at least K.HOLD s once it changed: where she arrived at a
           moving thing (her pearl) it changed on every other frame and her bell fluttered */
        let still = want === 0 || dist < 0.05; S.holdT = Math.max(0, (S.holdT || 0) - dt);
        if (still !== S.still) { if (S.holdT > 0 && S.still != null) still = S.still; else { S.still = still; S.holdT = K.HOLD; } }
        /* round 2, second pass: never 0 / 0 (a touch stops her where she is: her target is her own spot, and the hold above can keep her "moving" a moment) */
        const desired = still || !(dist > 1e-6) ? [0, 1, 0] : [to[0] / dist, to[1] / dist, to[2] / dist];
        /* round 2, second pass: pulled into the stream (a long press, "let's go", the ride's start) her crown stays up: she sinks into the
           water upright, she does not dive head first and roll over (upright) */
        if (S.mode === 'pull' && !still) { const u = upright(desired); desired[0] = u[0]; desired[1] = u[1]; desired[2] = u[2]; }
        /* round 2: sinking across to a thing or a crumb, she leans into where the water carries her (upright she seemed to hang and slide) */
        if (down && want === 0 && (S.mode === 'play' || S.mode === 'eat') && Math.abs(to[0]) > 0.04) { const a = K.LEAN_MIN * Math.min(1, Math.abs(to[0]) / 0.15); desired[0] = Math.sign(to[0]) * Math.sin(a); desired[1] = Math.cos(a); desired[2] = 0; }
        if (S.mode === 'rest' && !still) { desired[0] *= 0.3; desired[1] = 1; desired[2] *= 0.3; const l = Math.hypot(desired[0], desired[1], desired[2]); desired[0] /= l; desired[1] /= l; desired[2] /= l; }
        /* 15 Dec 2026: the bigger she is, the less she leans to a side (her crown and arms stay in the picture); the water carries her the rest of the way */
        let side = false, tipped = false;
        if (!still && S.mode !== 'pull' && !S.holo) { const rf = room(vw), lean = rf.lean, xy = Math.hypot(desired[0], desired[1]), ln = S.mode === 'rest' ? lean : Math.max(lean, rf.swim.lean || 0);   /* round 2: swimming across she leans at least K.LEAN_MIN into it (the big forms slid sideways upright) */
            if (xy > 1e-4 && Math.atan2(Math.abs(desired[0]), desired[1]) > ln) { side = true; const a = Math.min(ln, Math.asin(Math.min(1, Math.abs(desired[0]) / xy))); desired[0] = Math.sign(desired[0]) * xy * Math.sin(a); desired[1] = xy * Math.cos(a); }   /* round 2: to a place below her she leans only as far as it is to a side (straight below: upright; before, a hair to one side tipped her the whole way, and back on the next frame) */
            /* second round: into the picture or out of it she tips only so far too (the camera draws her near side bigger) */
            const yz = Math.hypot(desired[1], desired[2]);
            if (yz > 1e-4 && Math.atan2(Math.abs(desired[2]), desired[1]) > rf.tip) { tipped = true; const a = Math.min(rf.tip, Math.asin(Math.min(1, Math.abs(desired[2]) / yz))); desired[2] = Math.sign(desired[2]) * yz * Math.sin(a); desired[1] = yz * Math.cos(a); } }
        if (nb && nb.still) { desired[0] = 0.82; desired[1] = 0.57; desired[2] = 0; }   /* gone: she lies on her side */
        const before = S.h;
        /* round 2: where she wants to go is smoothed over about K.EASE_S s (not for the pull, which takes her at once): at the edge of
           her room or by a thing that rolls it changed from frame to frame, and her bell fluttered between two leans */
        if (S.mode === 'pull' || !S.want3) S.want3 = desired.slice();
        else { const k = Math.min(1, dt / K.EASE_S), w = S.want3; for (let i = 0; i < 3; i++) w[i] += (desired[i] - w[i]) * k; const l = Math.hypot(w[0], w[1], w[2]); if (l > 1e-4) { w[0] /= l; w[1] /= l; w[2] /= l; } else S.want3 = desired.slice(); }
        S.h = steer(S.h, S.want3, dt * (S.mode === 'pull' ? 5 : S.mode === 'eat' || S.mode === 'play' || S.greet > 0 ? 2.6 : 1.5));
        const pulse = W.LowiCellJelly.swimStep(S.swim, dt, want);
        if (((S.mode === 'play' && S.play && dist <= 0.05) || (S.mode === 'eat' && S.waitEat && dist <= 0.12)) && want < 0.2) S.swim.v *= Math.exp(-dt * 6);   /* 16 Dec 2026: there (by a thing, or waiting for a crumb), she lets her last stroke go (it carried her up past it and she sank back, a flutter for most of a second) */
        const sp = S.swim.v * K.BODY * 1.5, sink = (S.mode === 'sleep' && dist < 0.2) || (S.mode === 'dock' && !down) || (S.mode === 'play' && want > 0.2) ? 0 : down ? (S.mode === 'play' || S.mode === 'eat' ? 0.26 : 0.16) : 0.035;
        const dw = down && (S.mode === 'play' || S.mode === 'eat') ? 0.3 : 0.12;   /* round 2: sinking to a thing or a crumb the water carries her across at a real pace (it took 8 s) */
        /* 16 Dec 2026: one place decides where she is this frame: her own swimming as before (her heading, her strokes, the water), or,
           past her room, her swim back (carry). S.bk blends the two over K.BACK.ease s, so neither starts nor ends with a jolt. */
        const q0 = S.p.slice();
        S.p[0] += (S.h[0] * sp + (down ? clamp(to[0], -dw, dw) : side ? clamp(to[0], -0.12, 0.12) * 0.8 : 0)) * dt; S.p[1] += (S.h[1] * sp * (dw > 0.12 ? 0.25 : 1) - sink) * dt;   /* round 2: sinking to a thing her calm stroke no longer holds her up */ S.p[2] += (S.h[2] * sp + (down ? clamp(to[2], -0.12, 0.12) : tipped ? clamp(to[2], -0.12, 0.12) * 0.8 : 0)) * dt;
        /* at rest (and asleep) the water carries her gently to where all of her is in view: never faster than K.BACK.drift, no pull to the glass */
        if (S.mode === 'rest' || S.mode === 'sleep') { const q = into(q0, full, 0), D = K.BACK.drift; S.p[0] += clamp((q[0] - q0[0]) * 1.5, -D, D) * dt; S.p[1] += clamp((q[1] - q0[1]) * 1.5, -D, D) * dt; }
        /* her own swimming never takes her further out of her room: past its edge the part of her step that leads further out fades,
           to nothing at K.BACK.out. It only ever slows her own step (never moves her), so a view that turns still leaves her behind. */
        if (free) { const ox = Math.abs(q0[0]) - sw.x, sy = q0[1] > sw.y1 ? 1 : q0[1] < sw.y0 ? -1 : 0, oy = sy > 0 ? q0[1] - sw.y1 : sy < 0 ? sw.y0 - q0[1] : 0;
            if (ox > 0 && (S.p[0] - q0[0]) * q0[0] > 0) S.p[0] = q0[0] + (S.p[0] - q0[0]) * clamp(1 - ox / K.BACK.out, 0, 1);
            if (oy > 0 && (S.p[1] - q0[1]) * sy > 0) S.p[1] = q0[1] + (S.p[1] - q0[1]) * clamp(1 - oy / K.BACK.out, 0, 1); }
        if (S.mode === 'play' && S.play && dist <= 0.05 && dist > S.play.near) { const D = K.BACK.drift; S.p[0] += clamp(to[0] * 3, -D, D) * dt; S.p[1] += clamp(to[1] * 3, -D, D) * dt; }   /* the last bit to where a scene leads her */
        S.bk += ((lost ? 1 : 0) - S.bk) * Math.min(1, dt / K.BACK.ease); if (S.bk < 1e-3) S.bk = 0;
        if (S.bk > 0) { const back = carry(to, sp, od, K.TALL[S.jelly.form], dt, S.over); for (let i = 0; i < 3; i++) S.p[i] = q0[i] + (S.p[i] - q0[i]) * (1 - S.bk) + back[i] * S.bk * dt; }
        if (S.mode === 'dock' || S.mode === 'ask' || (S.mode === 'sleep' && dist < 0.12)) { const k = Math.min(1, dt * (S.mode === 'dock' ? 3.2 : 2.5)); S.p[0] += to[0] * k; S.p[1] += to[1] * k; S.p[2] += to[2] * k; }
        if (nb && nb.still && !S.holo) { const k = Math.min(1, dt * 1.6); S.p[0] += to[0] * k; S.p[1] += to[1] * k; S.p[2] += to[2] * k; }   /* gone: she does not swim, the water lays her down */
        if (S.mode === 'pull') { /* a long press pulls her there, faster the longer it lasts; there the stream takes her and the ride begins, from where she is */
            const k = Math.min(1, dt * (S.pull.far ? 0.7 + S.pull.t * 1.1 : 0.9 + S.pull.t * 2.4)); S.p[0] += to[0] * k; S.p[1] += to[1] * k; S.p[2] += to[2] * k;
            if (dist < 0.09 || S.pull.t > K.PULL_S * (S.pull.far ? 1.5 : 1)) {
                /* in the water: the stream takes her along, away from you into the arch; there (or at the galaxy you touched) the ride begins */
                /* 10 Dec: Home is the game's own world, so the stream takes her right where she is and the camera goes with her
                   (stream-ride.js). Only where that world is not made yet she first drifts to the arch, as before. */
                let took = false; try { took = !!(W.LowiStreamRide && LowiStreamRide.tap(rideFrom(vw))); } catch (e) { }
                const arch = !took && !S.pull.far && hv ? dirPoint(K.ARCH[0], K.ARCH[1], hv, vw.asp) : null;
                if (arch) S.pull = { p: arch, t: 0, far: true };
                else { S.pull = null; S.mode = 'rest'; S.left = 1.5; if (!took) { S.greet = 1; twirl(); say('♥'); } }
            }
        }
        /* round 2: her head never under her level ring (her-level.js): she is eased out of its corner */
        if (!S.holo && !lost && !S.pull && S.mode !== 'dock') { const z = ringBox(), d = z ? clearRing(headPx(vw), z) : [0, 0]; if (d[0] || d[1]) { const k = 1 - Math.exp(-dt * 12), u = 2 / vw.r.height; S.p[0] += d[0] * u * k; S.p[1] -= d[1] * u * k; } }
        S.p = S.holo ? inBounds(S.p, vw.asp) : [clamp(S.p[0], -(vw.asp + 14), vw.asp + 14), clamp(S.p[1], -7, 7), clamp(S.p[2], K.BOUNDS.z0, K.FAR_Z)];
        /* round 2, second pass: a number gone wrong never loses her: she stays where she was this frame, upright */
        if (!S.p.every(n => isFinite(n))) S.p = p0.every(n => isFinite(n)) ? p0.slice() : [0, 0, 0];
        if (!S.h.every(n => isFinite(n))) { S.h = [0, 1, 0]; S.want3 = null; }
        /* round 2, second pass: her twirl is one full turn, eased, and ends where it began (facing you): it was a spin pushed by her greet
           that stopped wherever it ran out, often with her back to you */
        if (S.twirl > 0) { S.twirl = Math.max(0, S.twirl - dt); const u = 1 - S.twirl / K.TWIRL; S.spin = S.twirl > 0 ? 2 * Math.PI * u * u * (3 - 2 * u) : 0; } else S.spin = 0;
        /* her front (10 Dec, Emmanuel: "Why is she still facing the camera?"): flying off into the picture she turns her back to you;
           coming closer, resting, in the menu or asleep she looks at you. Swimming across, her bell leads and her face stays yours. */
        { const dd = Math.max(dt, 1e-3), own = [(S.p[0] - p0[0]) / dd, (S.p[1] - p0[1]) / dd, -(S.p[2] - p0[2]) * 0.75 / dd];
          const going = !S.holo && S.mode !== 'dock' && S.mode !== 'sleep' && !(S.greet > 0) && Math.hypot(own[0], own[1], own[2]) > K.BODY * 0.35;
          const fy = going ? W.LowiCellJelly.faceYaw(seenH(S.h), own) : 0; S.face = W.LowiCellJelly.turnTo(S.face, S.mode === 'ask' || S.petT > 0 || (S.play && S.play.face) ? 0 : faceCap(fy, own), dt * (S.petT > 0 ? K.PET.turn : K.FACE_TURN)); }   /* round 2, second pass: after a touch, and while she shows you a thing (play face), her face is yours */   /* round 2: across, her face stays mostly yours (faceCap) */
        const turn = [(before[0] - S.h[0]) / Math.max(dt, 1e-3), 0, (before[2] - S.h[2]) / Math.max(dt, 1e-3)];
        S.jelly.update(dt, { pulse, speed: clamp(S.swim.v / 1.5, 0, 1), vel: [clamp(turn[0] * 0.25, -0.6, 0.6), 0, clamp(turn[2] * 0.25, -0.6, 0.6)], sleep: nb ? Math.max(sleep, nb.slow * 0.7) : sleep, dim: nb ? nb.dim : 0, need: nb && nb.sleepy ? 'sleepy' : '', mood: S.mood ? S.mood.k : undefined, eye: S.api.camera.getWorldPosition(vecs().e) });   /* round 2: mood 'happy' after a touch, 'surprised' at a crumb (a body without moods ignores it) */
        place(dt); S.faceK = fadeFace(S.jelly, S.api.camera.getWorldPosition(vecs().e));
        /* crumbs of light: yours where you tapped, and now and then a few that drift down by themselves */
        S.nextFood -= dt; if (S.play) S.playT = S.t;
        /* round 2: not in the middle of a scene with her things (she left her pearl for them) nor in the first K.CALM_FOOD s after one
           (your flick, her next scene: they found her eating and her pearl rolled away), not under the ask screen */
        if (S.nextFood <= 0 && !night && !S.holo && !(S.nap > 0) && !S.play && !S.ask && !(S.t - (S.playT == null ? -1e9 : S.playT) < K.CALM_FOOD)) {
            S.nextFood = 26 + Math.random() * 22; const x0 = (Math.random() * 2 - 1) * (vw.asp - 0.3); for (let i = 0; i < 3; i++) addFood([x0 + (Math.random() - 0.5) * 0.3, 0.7 + Math.random() * 0.2, 0], 0.03); }
        for (let i = S.food.length - 1; i >= 0; i--) { const f = S.food[i]; f.p[1] -= f.sink * dt; f.p[0] += Math.sin(S.t * 0.8 + i) * 0.004 * dt * 6; if (f.p[1] < -0.9) { f.el.remove(); S.food.splice(i, 1); continue; } const q = toPx(f.p, vw); f.el.style.left = q[0] + 'px'; f.el.style.top = q[1] + 'px'; f.el.style.opacity = S.holo ? '0' : '1'; f.el.style.transform = 'scale(' + farScale(f.p[2]).toFixed(2) + ')'; }
        if (S.props.length) {
            if (H.classList.contains('lr-on') || H.classList.contains('lr-wait')) propsOff();   /* the ride has her, or takes her this very frame: it draws its own picture, her things wait out of sight */
            else { const env = { dt, vw, holo: S.holo, night, awake: !(night && !(S.woke > 0)) && !(S.nap > 0), food: nFood, pulled: !!S.pull, t: S.t, toPx, fromPx, farScale, spot,
                her: herEnv(vw, sp) };
                for (const o of S.props) { try { o.tick(dt, env); } catch (e) { } } }
        }
        if (S.mode === 'sleep' && dist < 0.2 && !(nb && nb.still) && Math.floor(S.t / 4.5) !== Math.floor((S.t - dt) / 4.5)) say('z');
        if (nb && nb.gone) S.jelly.group.visible = false;   /* laid to rest, or not born yet */
        if (S.marks.length) markTick();
        if (S.holo && !tourOn() && now - S.holoT > K.HOLO_MS) { setHolo(false, 'idle'); S.hintT = now + 600; }
        /* the tour needs the bubbles for its cards; its last card ('home', tutorial-steps.js) is about her home itself, so there the menu steps aside */
        if (tourOn()) { const home = tourStep() === 'home'; if (!home && !S.holo) setHolo(true, 'tour'); else if (home && S.holo) setHolo(false, 'tour-home'); }
        /* on that card she swims to the upper half of her water, so the card below never covers her (smallest iPhone, long German text) */
        { const home = tourOn() && tourStep() === 'home'; if (home && !S.play) { S.play = { p: [0, 0.36, 0], want: 0.6, near: 0.08 }; S.tourPlay = true; } else if (!home && S.tourPlay) { S.tourPlay = false; S.play = null; } }
        if (S.hintT && now > S.hintT) { S.hintT = 0; if (!S.holo && menuHome() && (+LS.get(LEARN_KEY) || 0) < K.LEARN) {   /* round 2, second pass: only where Home has a menu (its layer shows now) */ showHint(true); setTimeout(() => showHint(false), 6500); } }
    }

    /* ---------- out in the world: the same body takes the sprite's place ---------- */
    function hideSprite(o) { if (o && o.material && o.material.colorWrite !== false) { o.material.colorWrite = false; S.out.hid.push(o); } }
    function follow(dt) {
        const sc = S.api.scene, cand = [sc.getObjectByName('wh-misty-out'), S.api.hub && S.api.hub.getObjectByName('wh-misty')];
        const sp = cand.find(o => o && o.visible && o.material && o.material.map && o.material.opacity > 0.03);
        if (!sp) { S.out.pos = null; return false; }
        hideSprite(sp); hideSprite(sc.getObjectByName('mf-misty-face'));
        const v = vecs(), g = S.jelly.group, O = S.out; sp.getWorldPosition(v.a); sp.getWorldScale(v.b);
        const size = Math.max(1e-4, v.b.y);
        if (!O.pos) { O.pos = v.a.clone(); O.vel = [0, 0, 0]; O.h = [0, 1, 0]; }
        const k = Math.min(1, dt * 6), raw = [(v.a.x - O.pos.x) / Math.max(dt, 1e-3), (v.a.y - O.pos.y) / Math.max(dt, 1e-3), (v.a.z - O.pos.z) / Math.max(dt, 1e-3)];
        O.vel = [O.vel[0] + (raw[0] - O.vel[0]) * k, O.vel[1] + (raw[1] - O.vel[1]) * k, O.vel[2] + (raw[2] - O.vel[2]) * k]; O.pos.copy(v.a);
        const speed = Math.hypot(O.vel[0], O.vel[1], O.vel[2]) / size, moving = speed > 0.35;
        const cam = S.api.camera; cam.updateMatrixWorld(); cam.getWorldQuaternion(v.cq);
        /* heading in the camera's frame, so "her front to the viewer" keeps its meaning */
        let want = [0, 1, 0];
        if (moving) { v.c.set(O.vel[0], O.vel[1], O.vel[2]).normalize().applyQuaternion(v.q.copy(v.cq).invert()); want = [v.c.x, v.c.y, v.c.z]; }
        const before = O.h; O.h = steer(O.h, want, dt * 4.5);
        const sK = clamp(speed / 3.2, 0, 1), pulse = W.LowiCellJelly.swimStep(S.swim, dt, clamp(0.15 + sK, 0, 1));
        g.position.copy(v.a); g.scale.setScalar(size * 0.75 / Math.sqrt(S.jelly.height)); S.scale = g.scale.x;
        const baseQ = v.cq.clone(); orient(g, O.h, baseQ, 0);
        S.jelly.update(dt, { pulse, speed: sK, vel: [clamp((before[0] - O.h[0]) / Math.max(dt, 1e-3) * 0.25, -0.7, 0.7), 0, clamp((before[2] - O.h[2]) / Math.max(dt, 1e-3) * 0.25, -0.7, 0.7)], sleep: 0, eye: cam.getWorldPosition(v.e) });
        fadeFace(S.jelly, v.e);
        return true;
    }
    /* ---------- in the stream ride: the same body again (9 Dec, Emmanuel: "the game has a different companion than in the world. That makes no
       sense"). stream-ride.js calls this just before it draws her layer: its painted sprite keeps its place, size and touch area but is
       not drawn; the 3D body sits there, bell towards where she rides, stretched by her speed, leaning into her turns. ---------- */
    const RD = { jelly: null, made: false, key: '', scene: null, pos: null, vel: [0, 0, 0], h: [0, 1, 0], swim: { v: 0, ph: 0 }, t: 0, hid: null };
    function rideBody(scene, cam, sp, T) {
        if (!W.LowiCellJelly || !scene || !cam || !sp || !sp.material || !T) return false;
        if (!S.THREE) S.THREE = T;
        const now = performance.now(), dt = clamp((now - (RD.t || now)) / 1000, 0, 0.1), fresh = now - RD.t > 400; RD.t = now;
        const w = who(), key = w.form + ':' + w.sign + ':' + w.look;
        /* 10 Dec: one body. Home's own (S.jelly) goes into the ride's scene as it is, heading and stroke and all, and comes back to
           Home's scene after (frame()); only where Home never made one (no aquarium yet) the ride makes its own */
        const own = S.jelly && S.api && S.key === key ? S.jelly : null;
        if (own) {
            if (RD.jelly && RD.jelly !== own && RD.made) { try { RD.jelly.dispose(); } catch (e) { } }
            if (RD.jelly !== own || own.group.parent !== scene) { RD.jelly = own; RD.made = false; RD.key = key; RD.scene = scene; RD.pos = null; RD.h = seenH(S.h); RD.swim = S.swim; scene.add(own.group); }
        } else if (!RD.jelly || RD.key !== key || RD.scene !== scene || !RD.made) {
            if (RD.jelly && RD.made && RD.scene === scene) RD.jelly.dispose(); /* another scene: the ride was thrown away and took the old body with it */
            RD.jelly = W.LowiCellJelly.make(T, { form: w.form, sign: w.sign, look: w.look, renderOrder: 70 }); RD.made = true; RD.key = key; RD.scene = scene; RD.pos = null; RD.h = [0, 1, 0];
            scene.add(RD.jelly.group);
        }
        if (sp.material.colorWrite !== false) { sp.material.colorWrite = false; RD.hid = sp; }
        /* round 2, second pass: the very first frame of a ride, before the ride has faded its stand-in in, she is drawn where it is
           (she vanished for one frame as the ride took her from Home) */
        const v = vecs(), g = RD.jelly.group, shown = sp.visible !== false && (sp.material.opacity > 0.03 || (own && fresh));
        g.visible = shown; if (!shown) { RD.pos = null; return true; }
        sp.getWorldPosition(v.a); const size = Math.max(1e-4, sp.scale.y);
        if (!RD.pos || fresh) { RD.pos = v.a.clone(); RD.vel = [0, 0, 0]; if (RD.made) RD.h = [0, 1, 0]; }
        const k = Math.min(1, dt * 6), dd = Math.max(dt, 1e-3), raw = [(v.a.x - RD.pos.x) / dd, (v.a.y - RD.pos.y) / dd, (v.a.z - RD.pos.z) / dd];
        RD.vel = [RD.vel[0] + (raw[0] - RD.vel[0]) * k, RD.vel[1] + (raw[1] - RD.vel[1]) * k, RD.vel[2] + (raw[2] - RD.vel[2]) * k]; RD.pos.copy(v.a);
        const speed = Math.hypot(RD.vel[0], RD.vel[1], RD.vel[2]) / size;
        cam.updateMatrixWorld(); cam.getWorldQuaternion(v.cq);
        /* where she is going, seen from the camera that follows her: mostly away from you, so her bell leads and her arms trail towards you.
           Some "up" stays in it, so she is still read as herself from behind and never shrinks to a disc. */
        let want = [0, 1, 0];
        if (speed > 0.35) { v.c.set(RD.vel[0], RD.vel[1], RD.vel[2]).normalize().applyQuaternion(v.q.copy(v.cq).invert()); const up = 0.9, l = Math.hypot(v.c.x * 1.6, v.c.y + up, v.c.z * 0.75) || 1; want = [v.c.x * 1.6 / l, (v.c.y + up) / l, v.c.z * 0.75 / l]; }
        want = upright(want);   /* round 2, second pass: her crown stays within 30 degrees of the screen's up (she dipped into the water head first and rolled upside down) */
        const before = RD.h; RD.h = steer(RD.h, want, dt * 5); RD.cam = cam;
        /* 10 Dec (Emmanuel: "Why is she still facing the camera? The eyes ... It looks like it's floating through the streams with its
           back"): her front looks where she is going. Flying away from you, you see her back; in a turn her cheek; coming towards you,
           or slow and still, she looks at you. */
        const fy = speed > 0.35 ? W.LowiCellJelly.faceYaw(RD.h, [v.c.x, v.c.y, v.c.z]) : 0;
        S.face = W.LowiCellJelly.turnTo(S.face, fy == null ? S.face : fy, dt * K.FACE_TURN);
        /* 15 Dec 2026, Treadmill: the ride says how much faster her stroke goes with your pace (stream-ride.js, userData.beat, 1 = as always) */
        const sK = clamp(speed / 6, 0, 1), pulse = W.LowiCellJelly.swimStep(RD.swim, dt * clamp(+(sp.userData && sp.userData.beat) || 1, 1, 3), clamp(0.3 + sK, 0, 1));
        g.position.copy(v.a); g.scale.setScalar(size * 0.75 / Math.sqrt(RD.jelly.height));
        orient(g, RD.h, v.cq.clone(), S.face);
        RD.jelly.update(dt, { pulse, speed: sK, vel: [clamp((before[0] - RD.h[0]) / dd * 0.25, -0.7, 0.7), 0, clamp((before[2] - RD.h[2]) / dd * 0.25, -0.7, 0.7)], sleep: 0, eye: cam.getWorldPosition(v.e) });
        fadeFace(RD.jelly, v.e);
        return true;
    }
    W.LowiRideBody = rideBody;
    /* her old glass cell in the middle of Home (body-world-3d-scene.js, the group that owns the membrane): part of the hologram */
    let glass = null;
    function cellGlass(show) {
        if (!glass) { const mu = S.api.memU; glass = mu ? S.api.scene.children.find(g => g.isGroup && g.children.some(c => c.material && c.material.uniforms === mu)) || null : null; }
        if (glass && glass.visible !== show) glass.visible = show;
    }
    /* round 2 (read only, for the tests): how much of her face you see now, 0..1 (her face parts as cell-jelly-3d.js fades them round the back) */
    function faceSeen() { if (!S.jelly) return 0; let n = 0, a = 0; try { S.jelly.group.traverse(m => { if (m.isMesh && m.material && Math.abs(((+m.renderOrder || 0) % 1) - 0.9) < 0.004) { n++; a += m.visible ? clamp(m.material.opacity / (m.userData.op || 1), 0, 1) : 0; } }); } catch (e) { } return n ? +(a / n).toFixed(2) : 0; }
    /* round 2, second pass (read only, for the tests): her crown's lean from the screen's up as you see it (degrees, through the camera
       that draws her: Home's, or the ride's), and how far her axis tips into the picture */
    function leanNow() {
        const T = S.THREE; if (!T || !S.jelly) return null;
        const inRide = !!(RD.jelly && RD.cam && RD.jelly.group.parent && S.api && RD.jelly.group.parent !== S.api.scene && RD.jelly.group.visible), g = inRide ? RD.jelly.group : S.jelly.group, cam = inRide ? RD.cam : S.api && S.api.camera;
        if (!cam || !g.visible) return null;
        try { g.updateMatrixWorld(true); cam.updateMatrixWorld(); const o = new T.Vector3().setFromMatrixPosition(g.matrixWorld), q = new T.Quaternion(); g.getWorldQuaternion(q);
            const ax = new T.Vector3(0, 1, 0).applyQuaternion(q), u = ax.clone().multiplyScalar(Math.max(1e-3, g.scale.y) * 0.5).add(o), a = o.clone().project(cam), b = u.project(cam);
            const fw = new T.Vector3(0, 0, -1).applyQuaternion(cam.getWorldQuaternion(new T.Quaternion()));
            return { at: inRide ? 'ride' : 'home', deg: Math.round(Math.atan2((b.x - a.x) * (cam.aspect || 1), b.y - a.y) * 180 / Math.PI), tip: Math.round(Math.asin(clamp(ax.dot(fw), -1, 1)) * 180 / Math.PI), face: +S.faceK.toFixed(2) }; } catch (e) { return null; }
    }
    function needBody() { try { const N = W.LowiHerNeeds; return N && N.body ? N.body() : null; } catch (e) { return null; } }
    function wake(s) { S.woke = Math.max(S.woke, +s || 25); S.nap = 0; if (S.mode === 'sleep') S.left = 0; }   /* she gets up at once, not at the end of her nap */
    function propsOff() { if (S.play) S.play = null; for (const o of S.props) { try { o.off && o.off(); } catch (e) { } } }
    function frame(dt) {
        if (!S.api || !S.api.ready || !S.api.scene) return;
        dt = clamp(dt > 1 ? dt / 1000 : dt, 0, 0.1);
        if (performance.now() - S.lastKeyT > 2000) { S.lastKeyT = performance.now(); try { ensureJelly(); } catch (e) { return; } }
        if (!S.jelly) return;
        if (S.jelly.group.parent !== S.api.scene) { S.api.scene.add(S.jelly.group); S.h = seenH(RD.h); S.scale = S.jelly.group.scale.x; }   /* back from the ride: the same body, as it was there */
        if (follow(dt)) { S.jelly.group.visible = true; cellGlass(true); propsOff(); return; }
        const home = homeShown();
        setOn(home); if (!home) propsOff();
        S.jelly.group.visible = home;
        cellGlass(!home || S.holo);
        if (home) live(dt);
    }

    /* ---------- touches ---------- */
    let g2 = null;
    const onHome = t => { const e = t && t.closest ? t : null; return !!(e && (e.closest('#tab-home') || e.classList.contains('bw3-canvas') || e.closest('#bw3Stage'))); };
    D.addEventListener('touchstart', e => {
        if (!S.on) return;
        if (e.touches.length === 1 || !g2) g2 = { t: e.timeStamp, max: 1, pts: {}, move: 0, ok: onHome(e.target) }; /* both fingers can land in the same instant */
        if (!g2) return;
        g2.max = Math.max(g2.max, e.touches.length);
        for (const t of e.changedTouches) g2.pts[t.identifier] = [t.clientX, t.clientY];
    }, { passive: true, capture: true });
    D.addEventListener('touchmove', e => { if (!g2) return; for (const t of e.changedTouches) { const p = g2.pts[t.identifier]; if (p) g2.move = Math.max(g2.move, Math.hypot(t.clientX - p[0], t.clientY - p[1])); } }, { passive: true, capture: true });
    D.addEventListener('touchend', e => {
        if (!g2 || e.touches.length) return;
        const g = g2; g2 = null; g.ms = e.timeStamp - g.t; S.lastG = { max: g.max, ms: Math.round(g.ms), move: Math.round(g.move), ok: g.ok };
        if (S.on && g.ok && twoTap(g)) setHolo(!S.holo, 'tap');
    }, { passive: true, capture: true });
    D.addEventListener('touchcancel', () => { g2 = null; }, { passive: true, capture: true });
    /* one finger on the water: a crumb for her; on her: a pet. A drag (looking round) is neither. */
    /* the open water: his picture itself, or one of Home's empty full-screen layers above it (never a bubble, a sheet or a card) */
    const water = t => !!(t && t.classList && (t.classList.contains('bw3-canvas') || t.classList.contains('sp-heroes') || /^(tab-home|spHome|whHud|bw3Stage)$/.test(t.id || '')));
    let dn = null, lastTap = null, crumbT = 0, holdT = 0, menuT = 0, tri = [], bubT = 0, bubDn = -1e9, bubPass = false, triAt = -1e9;
    /* her on the screen: within her body, at least a finger wide */
    /* round 2, 15 Dec 2026: the point of her nearest a touch, on the line from her middle up to her head's middle, so a touch on her
       face is a touch on her (her middle alone missed her face on the bigger forms) */
    function nearHer(x, y, vw) { const q = toPx(S.p, vw); let h = null; try { h = headPx(vw); } catch (e) { } if (!h) return q; const dx = h.x - q[0], dy = h.y - q[1], l2 = dx * dx + dy * dy; if (!(l2 > 1)) return q; const k = Math.max(0, Math.min(1, ((x - q[0]) * dx + (y - q[1]) * dy) / l2)); return [q[0] + dx * k, q[1] + dy * k]; }
    function herAt(x, y) { if (!S.on || !S.jelly) return false; try { const vw = view(), q = nearHer(x, y, vw), r = K.TALL[S.jelly.form] * vw.r.height * 0.22; return Math.hypot(x - q[0], y - q[1]) < Math.max(44, r); } catch (e) { return false; } }
    /* [fixes 15 Dec 2026] a tap on her (in the water, or on her bubble while the menu is up). Emmanuel: "One click is just tickling it.
       Double click is opening that settings [her page: levels, card]. Triple click is activating the gestures."
       1: she is tickled at once (the heart and the wiggle; no wait for a second tap). On her bubble the first tap is what it was
          (the ride, a moment later, world-home.js).
       2: her page (LowiCompanion.open, the same as the level ring), K pageWait ms later, so a third tap can still come.
       3: Play without hands (ride-hands-free.js quick()); her page does not open, and if it just did it closes again.
       Returns the count (0: not a tap). */
    let her = null, pageT = 0, pageBy = -1e9, swallowAt = -1e9;
    function tickle() { S.woke = 25; S.greet = 1.1; say('♥'); pet(); try { navigator.vibrate && navigator.vibrate(8); } catch (x) { } }
    function herPage() {
        pageT = 0; if (!S.on) return;
        try { const C = W.LowiCompanion; if (C && C.open && !(C.isOpen && C.isOpen())) { C.open(); pageBy = performance.now(); } } catch (z) { }
    }
    function herTap(tap, src) {
        const h = herTaps(her, tap); if (!h.n) return 0; her = h;
        lastTap = null; clearTimeout(crumbT); clearTimeout(menuT); menuT = 0; clearTimeout(pageT); pageT = 0;
        if (h.n === 1) { if (src === 'water' && !S.holo) tickle(); return 1; }
        clearTimeout(bubT); bubT = 0;   /* two or three taps on her bubble never start the ride */
        if (h.n === 2) { triAt = tap.t; pageT = setTimeout(herPage, pageWait(h.gap)); return 2; }
        let took = false; try { const C = W.LowiCompanion; if (C && C.isOpen && C.isOpen() && tap.t - pageBy < K.TRI_GAP + 200) { C.close(); swallowAt = tap.t; } } catch (z) { }   /* a late third tap: her page steps aside again */
        try { took = !!(W.LowiHandsFree && W.LowiHandsFree.quick && W.LowiHandsFree.quick()); } catch (z) { }
        triAt = tap.t; if (took && S.holo) setHolo(false, 'tap');   /* the menu steps aside: she sees you, back at Home */
        return 3;
    }
    /* the third tap can land on her page when it opened a moment early: it still counts (and never presses what is under it) */
    D.addEventListener('pointerup', e => { if (!S.on || e.isPrimary === false || !her || her.n !== 2 || !(pageBy > her.t)) return; if (!(e.target && e.target.closest && e.target.closest('.cf-ov'))) return; const tap = { x: e.clientX, y: e.clientY, t: e.timeStamp }; if (herTaps(her, tap).n === 3) herTap(tap, 'page'); }, { passive: true, capture: true });
    W.addEventListener('click', function (e) { if (e.timeStamp - swallowAt < 400 && e.timeStamp >= swallowAt) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
    /* with the menu up, she is under her own bubble (#spBubble): its taps count too (a tap there is a pet, nothing else) */
    D.addEventListener('pointerup', e => { if (!S.on || e.isPrimary === false) return; const b = e.target && e.target.closest && e.target.closest('#spBubble'); if (!b) return; herTap({ x: e.clientX, y: e.clientY, t: e.timeStamp }, 'bubble'); }, { passive: true, capture: true });
    /* a tap on her bubble starts the stream ride (world-home.js, 6 Dec); so a second tap can still come, that tap waits K.DBL_MS
       and then goes on as it was; two taps (her page) or three (Play without hands) never start the ride ([fixes 15 Dec 2026]).
       A long press is left to world-home (her sheet). */
    D.addEventListener('pointerdown', e => { if (e.isPrimary !== false && e.target && e.target.closest && e.target.closest('#spBubble')) bubDn = e.timeStamp; }, { passive: true, capture: true });
    W.addEventListener('click', e => {
        if (bubPass || !S.on) return; const b = e.target && e.target.closest && e.target.closest('#spBubble'); if (!b) return;
        if (e.timeStamp - bubDn > K.HOLD_MS) return;
        e.preventDefault(); e.stopImmediatePropagation(); clearTimeout(bubT); bubT = 0;
        if (e.timeStamp - triAt < K.TRI_GAP + 300) return;
        bubT = setTimeout(() => { bubT = 0; if (!S.on || !b.isConnected) return; bubPass = true; try { b.click(); } catch (z) { } bubPass = false; }, K.DBL_MS + 40);
    }, true);
    const noHold = () => { clearTimeout(holdT); holdT = 0; };
    D.addEventListener('pointerdown', e => { S.holoT = performance.now(); if (S.on && S.nap > 0 && water(e.target)) wake(25); /* a touch on the water ends a nap she was sent to */ if (S.on) { try { W.LowiJellyVoice && LowiJellyVoice.prime(); } catch (x) { } } /* inside the touch: iOS lets her voice start */ dn = S.on && e.isPrimary && water(e.target) ? { x: e.clientX, y: e.clientY, t: e.timeStamp } : null;
        /* round 2, second pass: a finger landing on her: she wiggles and turns to you at once (a tap, a double tap or a long press decides the rest) */
        if (dn && S.jelly && !S.holo && !(g2 && g2.max > 1)) { try { const vw = view(); if (herAt(dn.x, dn.y) && !S.props.some(o => { try { return o.hit && o.hit(dn.x, dn.y, vw, toPx, farScale); } catch (z) { return false; } })) touchHer(); } catch (x) { } }
        noHold(); if (dn && S.jelly) { const d = dn; holdT = setTimeout(() => { holdT = 0; if (dn !== d || !S.on || (g2 && g2.max > 1)) return; if (S.holo) setHolo(false, 'hold'); /* 10 Dec: a long press on the water works with the menu up too: the menu steps aside */ S.petT = 0; dn = null; lastTap = null; clearTimeout(crumbT); S.woke = 25; S.pull = { p: fromPx(d.x, d.y, view()), t: 0 }; snd('pull'); try { navigator.vibrate && navigator.vibrate(12); } catch (x) { } }, K.HOLD_MS); }
    }, { passive: true, capture: true });
    D.addEventListener('pointermove', e => { if (holdT && dn && Math.hypot(e.clientX - dn.x, e.clientY - dn.y) > 10) noHold(); }, { passive: true, capture: true });
    D.addEventListener('pointercancel', () => { noHold(); dn = null; }, { passive: true, capture: true });
    D.addEventListener('pointerup', e => {
        noHold(); const d = dn; dn = null; if (!d || !S.on || !S.jelly) return;
        if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 10 || e.timeStamp - d.t > 450) return;
        const tap = { x: e.clientX, y: e.clientY, t: e.timeStamp };
        if (!S.holo && S.props.length) { const vw = view(), o = S.props.find(x => { try { return x.hit && x.hit(e.clientX, e.clientY, vw, toPx, farScale); } catch (z) { return false; } });
            if (o) { lastTap = null; clearTimeout(crumbT); S.woke = 25; try { o.tap(e.clientX, e.clientY, vw, fromPx); } catch (z) { } try { navigator.vibrate && navigator.vibrate(8); } catch (z) { } return; } }
        /* [fixes 15 Dec 2026] (Emmanuel: "One click is just tickling it ... Double click is opening that settings ... Triple click is
           activating the gestures"; this replaces 10 Dec "let's remove the double tap"): a tap ON HER is hers alone (herTap above):
           one tickles her at once, two open her page, three turn on "Play without hands" (her bubble's taps are counted above).
           Two taps on the open water still bring the menu or take it away. */
        if (herAt(tap.x, tap.y)) { herTap(tap, 'water'); return; }
        if (dblTap(lastTap, tap)) { lastTap = null; clearTimeout(crumbT); clearTimeout(menuT); setHolo(!S.holo, 'tap'); return; } /* tap twice on the water: the menu comes or goes, no crumb */
        lastTap = tap; if (S.holo) return;
        crumbT = setTimeout(() => { /* wait a beat: the second finger of a two-finger tap must not drop a crumb */
            if (S.holo || (g2 && g2.max > 1) || performance.now() - S.holoT < 380 && S.holo) return;
            const vw = view(), q = nearHer(e.clientX, e.clientY, vw), r = K.TALL[S.jelly.form] * vw.r.height * 0.22;
            S.woke = 25;
            if (Math.hypot(e.clientX - q[0], e.clientY - q[1]) < Math.max(44, r)) { S.greet = 1.1; say('♥'); pet(); try { navigator.vibrate && navigator.vibrate(8); } catch (x) { } }
            else {
                /* where you touched in his home: on the open galaxy she flies out there and the ride begins; anywhere else a crumb lands there, near or far */
                const p = fromPx(e.clientX, e.clientY, vw), hv = homeView(), hs = W.LowiHomeStream;
                const dir = hv ? tapDir(p[0] / vw.asp, p[1], hv) : null; let sky = false; try { sky = !!(dir && hs.open && hs.open(dir.lon, dir.lat)); } catch (x) { }
                if (sky) { /* the open sky: the game begins, the way it always begins from Home (stream-ride.js launch): she dips into the water
                       where she is and the stream carries her. 13 Dec 2026 (Emmanuel: "When I tap the world, the companion flies not through the
                       stream, it flies off. Don't you play it yourself?"): she no longer flies out free from Home; flying free stays inside the ride.
                       Where the game's world cannot run, the far pull as before. */
                    let took = false; try { took = !!(W.LowiStreamRide && LowiStreamRide.tap(rideFrom(vw))); } catch (x) { }
                    if (!took) S.pull = { p: [p[0], p[1], K.FAR_Z], t: 0, far: true }; snd('pull'); }
                else { p[2] = dir ? tapDepth(dir.lat) : 0; addFood(p, 0.012 * farScale(p[2])); snd('drop'); }
            }
        }, K.DBL_MS + 20);
    }, { passive: true, capture: true });
    D.addEventListener('keydown', e => { if (!S.on || e.metaKey || e.ctrlKey || e.altKey) return; const t = e.target; if (t && /INPUT|TEXTAREA|SELECT/.test(t.tagName)) return; if (e.key === 'm' || e.key === 'M') setHolo(!S.holo, 'key'); });
    D.addEventListener('focusin', e => { if (S.on && !S.holo && e.target && e.target.closest && e.target.closest('#tab-home .sp-heroes, #tab-home #whHud, #tab-home .sp-top')) setHolo(true, 'focus'); });
    D.addEventListener('visibilitychange', () => { if (S.on && !D.hidden) { setHolo(true, 'open'); S.holoT = performance.now(); } }); /* back in the app: the menu is there again for 10 s */
    D.addEventListener('contextmenu', e => { if (S.on && water(e.target)) { e.preventDefault(); setHolo(!S.holo, 'key'); } });

    /* back from the ride (its X, its end, or flying back into his home): the menu is there again for 10 s (the world's frames pause during the ride, so this watches the ride's own mark) */
    try { new MutationObserver(() => { const riding = H.classList.contains('lr-on'); if (!S.riding && riding && S.holo) setHolo(false, 'ride'); /* 10 Dec: the ride draws into Home's own canvas: Home's menu steps aside for it */ if (S.riding && !riding) { S.hv = null; setTimeout(() => { if (S.on) { setHolo(true, 'open'); S.holoT = performance.now(); } }, 400); } S.riding = riding; }).observe(H, { attributes: true, attributeFilter: ['class'] }); } catch (e) { }
    /* ---------- round 2: without the 3D world her real body, standing still ---------- */
    function safeTop() { if (roomST < 0) { try { const pr = D.createElement('div'); pr.style.cssText = 'position:fixed;top:0;left:0;height:env(safe-area-inset-top,0px);width:0;visibility:hidden;pointer-events:none'; D.body.appendChild(pr); roomST = pr.getBoundingClientRect().height || 0; pr.remove(); } catch (e) { return 0; } } return roomST; }
    function stillTick() {
        const t = D.getElementById('tab-home'), P = W.LowiPortrait;
        const rg = D.getElementById('herLevel'), top1 = rg ? !rg.hidden : H.classList.contains('rd-home');   /* nothing on top of Home (her ring hides under the same things: sheets, cards, the tour, the keyboard) */
        if (!H.classList.contains('bw3-off') || H.classList.contains('aq-on') || !t || !t.classList.contains('active') || !top1 || !P || !P.mine || !W.LowiCellJelly) { if (H.classList.contains('aq-still')) H.classList.remove('aq-still'); return; }
        const m = P.mine(), form = P.formFor(m.level), key = P.keyOf(form, m.sign, m.look), url = P.snapBig ? P.snapBig(key) : P.snap(key);
        if (!url) { try { P.ask(key); } catch (e) { } if (H.classList.contains('aq-still')) H.classList.remove('aq-still'); return; }   /* drawn in a moment (or never: no WebGL at all, the painting stays) */
        let el = D.getElementById('aqStill'); if (!el) { el = D.createElement('img'); el.id = 'aqStill'; el.alt = ''; el.setAttribute('aria-hidden', 'true'); el.decoding = 'async'; D.body.appendChild(el); }   /* on the page itself: Home's own boxes are regrouped and hidden by the layouts */
        if (el.getAttribute('src') !== url) el.setAttribute('src', url);
        const vh = W.innerHeight, vw = W.innerWidth, dk = D.getElementById('rdDock'), dr = dk && dk.getBoundingClientRect(), bar = dr && dr.height && dr.top > vh * 0.5 ? dr.top : vh * 0.84, top = safeTop() + 96;
        const h = Math.round(clamp(K.TALL[form] * vh / 2 * 1.1, 160, Math.max(160, Math.min(bar - 14 - top, (vw - 16) / 0.8))));   /* the picture is 4:5, framed on her body */
        el.style.height = h + 'px'; el.style.width = Math.round(h * 0.8) + 'px'; el.style.top = Math.round(bar - 14 - h) + 'px';
        if (!H.classList.contains('aq-still')) H.classList.add('aq-still');
    }
    setInterval(() => { if (!D.hidden) stillTick(); }, 1000); W.addEventListener('lowi:portrait', () => stillTick()); W.addEventListener('resize', () => setTimeout(stillTick, 80));
    let off = null;
    function boot() {
        const a = W.LowiWorld3D;
        if (!a || !a.onFrame || !W.LowiCellJelly || off) return !!off;
        S.api = a; off = a.onFrame(d => { if (!S.THREE && a.THREE) S.THREE = a.THREE; if (S.THREE) frame(d); });
        return true;
    }
    let tries = 0; (function retry() { if (boot() || ++tries > 120) return; setTimeout(retry, 500); })();
    W.LowiJellyHome = Object.assign({ homeSpot, arrive, rideFrom: () => { try { return S.on && S.jelly && S.jelly.group.visible ? rideFrom() : null; } catch (e) { return null; } }, state: () => ({ body: S.jelly ? { s: S.jelly.group.scale.x, h: S.jelly.height, p: S.jelly.group.position.toArray(), q: S.jelly.group.quaternion.toArray() } : null, on: S.on, holo: S.holo, mode: S.mode, away: !!S.away, follow: !!S.follow, bk: +S.bk.toFixed(2), target: S.target.slice(), p: S.p.slice(), h: S.h.slice(), food: S.food.length, play: !!S.play, props: S.props.length, nap: S.nap > 0, form: S.jelly ? S.jelly.form : -1, g: S.lastG || null, key: S.key, out: !!S.out.pos, t: +S.t.toFixed(2), faceSeen: faceSeen(), mood: S.mood ? S.mood.k : '', wig: S.wig > 0, ask: S.mode === 'ask', axis: S.axis.slice(), petT: +S.petT.toFixed(2), twirl: S.twirl > 0, lean: leanNow() }), holo: setHolo, pose: () => (S.on && !S.holo && S.jelly && S.jelly.group.visible ? { p: S.p.slice(), hd: S.h.slice(), f: S.face } : null), cheer: () => { S.greet = 1.1; S.woke = 25; twirl(); },
        /* her things (jelly-things.js): props.add({ p, tick(dt, env), off(), hit(x, y, vw, toPx, farScale), tap(x, y, vw, fromPx) }) puts one in her water;
           play({ to, want, near }) lets a scene lead her there (play(null) lets her go); mark('!') shows a mark over her; awake(s) wakes her (at night, or from a nap) and keeps her up s seconds */
        props: { add: o => { if (o && typeof o.tick === 'function' && S.props.indexOf(o) < 0) S.props.push(o); return o; }, count: () => S.props.length },
        /* round 2: play({ to, head: true }) leads her HEAD there (her middle goes under it) */
        play: o => { let hy = 0; try { if (o && o.to && o.head && S.jelly && S.api) hy = headOf(S.jelly.form, S.head)[0] * room(view()).s * farScale(+o.to[2] || 0); } catch (e) { hy = 0; }
            S.play = o && o.to ? { p: [+o.to[0] || 0, (+o.to[1] || 0) - hy, +o.to[2] || 0], want: clamp(o.want == null ? 0.6 : +o.want, 0, 1), near: o.near > 0 ? +o.near : 0.08, face: !!o.face } : null; },   /* round 2, second pass: face: she keeps her face to you (showing you her pearl) */
        mark: ch => { if (S.on && !S.holo && ['!', '?', '!?', '\u2665', '\u266a'].indexOf(ch) >= 0) { say(ch); if (ch === '?' || ch === '!?') mood('surprised', 1); else if (ch === '\u2665') mood('happy', K.MOOD); } }, awake: s => { wake(s); },
        /* what you tell her (jelly-talk.js): nap(s) sends her to sleep for s seconds (a touch on the water wakes her); ride() is the long press on the water: the stream takes her and the ride begins */
        nap: s => { if (!S.on || S.holo || S.pull) return false; S.nap = clamp(+s || 20, 3, 120); S.woke = 0; return true; },
        ride: () => { if (!S.on || S.holo || S.pull || !S.jelly) return false; wake(25); S.pull = { p: [0, -0.3, 0], t: 0 }; snd('pull'); return true; },
        /* where she is on screen (jelly-talk.js puts her speech bubble above her): { x, y, h } in px, or null */
        px: () => { if (!S.on || !S.jelly || !S.api) return null; const vw = view(), q = toPx(S.p, vw); return { x: q[0], y: q[1], h: room(vw).s * S.jelly.height * vw.r.height / 2 * farScale(S.p[2]), head: headPx(vw) }; },   /* round 2: head { x, y, r } px (her-level.js keeps its ring clear of it) */
        feed: p => addFood(p || [0.2, 0.3, 0], 0.012) }, core);
})();
