'use strict';
/* 15 Dec 2026, companion team round 2 (the simulated owner's review of round 1: "at the big levels she just hangs there while her pearl rolls away, and you can't
   even see the pearl on her head"): how she moves at Home, where her pearl may go, her level ring's corner, a touch on her, the ask
   screen, no birthday, and her real body standing still where the 3D world does not run. Pure helpers and the wiring. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const J = require('../jelly-home.js'), G = require('../jelly-things.js'), CP = require('../companion-portrait.js'), TK = require('../jelly-talk.js'), HL = require('../her-level.js');
const jh = read('jelly-home.js'), jt = read('jelly-things.js'), tk = read('jelly-talk.js'), hl = read('her-level.js'), cp = read('companion-portrait.js');
const HEIGHT = [1.18, 2, 2.52, 2.73, 3.22, 3.62];
/* [width, height, top of her room, top of the Home bar] in half screen heights, as Home measures them at 390x844 and 320x568 */
const SCREENS = [[390, 844, 0.9, -0.66], [320, 568, 0.93, -0.62]];
const rooms = (fn) => { for (const [w, h, top, bar] of SCREENS) for (let f = 0; f < 6; f++) { const body = { ext: J.K.EXT[f], height: HEIGHT[f] }, full = J.fit(f, w / h, top, bar, body), sw = J.swim(f, w / h, bar, full, body); fn({ w, h, top, bar, f, full, sw, asp: w / h, s: full.s, hd: J.K.HEAD[f] }); } };

test('her pearl only rolls where her head can reach it, for every form on both screens (pearlRange, jelly-things wallsOf)', () => {
    assert.strictEqual(J.K.REACH, 0.5);
    assert.ok(jt.includes('if ((hh ? d < h.hr * 0.8 :'), 'she takes it at 0.8 head radii');
    rooms(({ w, f, sw, s, hd, asp }) => {
        const pr = J.pearlRange(sw, hd, s, asp), wl = G.wallsOf(pr, asp), hy = hd[0] * s, hr = hd[1] * s;
        assert.ok(wl.mx <= pr.x + 1e-9 && wl.floor >= pr.y0 - 1e-9 && wl.top <= pr.y1 + 1e-9, w + ' form ' + f + ': the walls are inside the range');
        assert.ok(wl.rest >= wl.floor && wl.rest <= wl.top, w + ' form ' + f + ': it rests inside');
        /* every spot inside the walls: her middle can go where her head (upright, hy above it) is within 0.75 head radii of it, inside
           the 0.8 at which she takes it (jelly-things.js grab), so she never stops a hair short of her pearl */
        for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) {
            const x = -wl.mx + 2 * wl.mx * i / 8, y = wl.floor + (wl.top - wl.floor) * j / 8;
            const mx = Math.max(-sw.x, Math.min(sw.x, x)), my = Math.max(sw.y0, Math.min(sw.y1, y - hy));
            assert.ok(Math.hypot(x - mx, y - (my + hy)) <= 0.75 * hr + 1e-9, w + ' form ' + f + ': her head reaches ' + x.toFixed(2) + ',' + y.toFixed(2) + ' close enough to take it (grab: 0.8 head radii)');
        }
    });
    /* where Home gives no range (the tests of the old physics) the walls are the picture's own, as before */
    assert.deepStrictEqual(G.wallsOf(null, 0.46), { mx: 0.46 - G.P.PAD, floor: G.P.FLOOR, top: G.P.TOP, rest: G.P.REST_Y });
    const o = { p: [0, 0.2, 0.12], v: [0.9, -1.5, 0], held: false, out: 0 }, r = { x: 0.3, y0: -0.3, y1: 0.4 };
    for (let i = 0; i < 400; i++) G.stepPearl(o, 1 / 30, { asp: 0.46, range: r });
    assert.ok(Math.abs(o.p[0]) <= 0.3 + 1e-9 && o.p[1] >= -0.3 - 1e-9 && o.p[1] <= 0.4 + 1e-9, 'a flicked pearl stays in her reach: ' + o.p.map(n => n.toFixed(2)));
    assert.ok(jt.includes('range: e.her.range });') && jh.includes('range: pearlRange(rf.swim, hd, rf.s, v.asp)'), 'Home hands it to the pearl every frame');
});

test('swimming she sinks to it at a real pace, her head leads her scenes, and her crumbs wait while she plays', () => {
    assert.ok(jh.includes("const dw = down && (S.mode === 'play' || S.mode === 'eat') ? 0.3 : 0.12;"));
    assert.ok(jh.includes('S.p[1] += (S.h[1] * sp * (dw > 0.12 ? 0.25 : 1) - sink) * dt;'), 'her calm stroke no longer holds her up while she sinks to it');
    assert.ok(jh.includes("if (S.nextFood <= 0 && !night && !S.holo && !(S.nap > 0) && !S.play && !S.ask && !(S.t - (S.playT == null ? -1e9 : S.playT) < K.CALM_FOOD)) {"), 'no plankton in the middle of a scene, nor just after one');
    assert.ok(jh.includes('S.nextFood -= dt; if (S.play) S.playT = S.t;') && J.K.CALM_FOOD >= 10, 'her plankton waits a while after a scene (your flick found her eating and her pearl rolled away)');
    assert.ok(jh.includes('S.play = o && o.to ? { p: [+o.to[0] || 0, (+o.to[1] || 0) - hy, +o.to[2] || 0]'), 'play({ head: true }) leads her head there');
    for (const b of ['near: (room, want, max) =>', 'bump: (want, max) =>', 'grab: max =>']) { const i = jt.indexOf(b); assert.ok(i > 0 && jt.slice(i, i + 700).includes('hh = !!h.head') && jt.slice(i, i + 900).includes('head: hh }'), b + ' goes by her head'); }
    /* the head Home tells is used, the old guess only without it */
    const her = { p: [0, 0, 0], h: [0, 1, 0], tall: 1, head: [0.1, 0.2], hr: 0.25 };
    assert.deepStrictEqual(G.head(her), [0.1, 0.2]); assert.strictEqual(G.reach(her), 0.25 + G.P.R);
    assert.deepStrictEqual(G.head({ p: [0, 0, 0], h: [0, 1, 0], tall: 1 }), [0, 0.25]);
    /* a nudge happens with her head itself: its middle within its own radius of the pearl's middle */
    const o = { p: [0.1, 0.2 + 0.2, 0], v: [0, 0, 0], held: false };
    assert.strictEqual(G.bump(o, Object.assign({}, her, { speed: 0.5 }), 5), true);
    const o2 = { p: [0.1, 0.2 + 0.23, 0], v: [0, 0, 0], held: false };
    assert.strictEqual(G.bump(o2, Object.assign({}, her, { speed: 0.5 }), 5), false);
});

test('swimming across, a big form leans at least 17 degrees into where she goes; the 30 degree cap into the picture stays', () => {
    assert.ok(J.K.LEAN_MIN >= 15 * Math.PI / 180 && J.K.LEAN_MIN <= 20 * Math.PI / 180);
    rooms(({ w, f, sw, full }) => { assert.ok(sw.lean >= J.K.LEAN_MIN - 1e-9 && sw.lean >= full.lean, w + ' form ' + f);     /* sinking across to a thing or a crumb (no stroke: the water carries her) she leans into where she goes too */
    assert.ok(jh.includes("if (down && want === 0 && (S.mode === 'play' || S.mode === 'eat') && Math.abs(to[0]) > 0.04) { const a = K.LEAN_MIN * Math.min(1, Math.abs(to[0]) / 0.15);"));
    /* no flutter: whether she sinks or swims to it has a little give, so on the line she does not switch every other frame */
    assert.ok(jh.includes('S.down = dist > 0.05 && rd < (S.down ? -0.35 : -0.45); const down = S.down;'));
    assert.ok(jh.includes('const a = Math.min(ln, Math.asin(Math.min(1, Math.abs(desired[0]) / xy)));'), 'to a place below her she leans only as far as it is to a side');
    assert.ok(jh.includes("if (S.mode === 'pull' || !S.want3) S.want3 = desired.slice();") && jh.includes('S.h = steer(S.h, S.want3,') && J.K.EASE_S > 0 && J.K.EASE_S <= 0.4, 'where she wants to go is smoothed a little (the pull is not)');
    assert.ok(jh.includes('if (still !== S.still) { if (S.holdT > 0 && S.still != null) still = S.still; else { S.still = still; S.holdT = K.HOLD; } }') && J.K.HOLD >= 0.2 && J.K.HOLD <= 0.5, 'stroking or hanging upright holds a moment (no flutter by her pearl)');
});
    assert.ok(jh.includes("ln = S.mode === 'rest' ? lean : Math.max(lean, rf.swim.lean || 0);"), 'used while she swims, not at rest');
    assert.strictEqual(J.K.TILT.max, Math.PI / 6);
    /* her face: across it turns at most K.FACE.side to where she goes, only swimming away into the picture she shows her back */
    assert.strictEqual(J.faceCap(Math.PI / 2, [1, 0, 0]), J.K.FACE.side);
    assert.strictEqual(J.faceCap(-Math.PI / 2, [-1, 0.2, 0.1]), -J.K.FACE.side);
    assert.strictEqual(J.faceCap(Math.PI, [0.1, 0, -1]), Math.PI);
    assert.strictEqual(J.faceCap(null, [1, 0, 0]), 0);
    assert.ok(J.K.FACE.side <= 0.7, 'her face stays seen (cell-jelly-3d seen() is still whole at 40 degrees)');
});

test('her head is measured as drawn, and stands in from her form until then', () => {
    assert.deepStrictEqual(J.headOf(3, null), J.K.HEAD[3]);
    assert.deepStrictEqual(J.headOf(3, [0.5, 0.7]), [0.5, 0.7]);
    assert.deepStrictEqual(J.headOf(9, [0, 0]), J.K.HEAD[5]);
    assert.ok(jh.includes('S.head = headMeasured(S.jelly); if (S.head) K.HEAD[S.jelly.form] = S.head;'));
    for (let f = 1; f < 6; f++) assert.ok(J.K.HEAD[f][1] >= J.K.HEAD[f - 1][1] - 0.02, 'her head grows with her forms');
    const h = J.headAt([100, 200], [0, 1], [0.5, 0.6], 100);
    assert.deepStrictEqual(h, { x: 100, y: 150, r: 60 });
});

test('her level ring stays put: Home keeps her head out of its corner; the ring steps aside only for her head or her bubble', () => {
    assert.deepStrictEqual({ left: J.K.RING.left, top: J.K.RING.top, size: J.K.RING.size }, HL.SPOT, 'the same corner as her-level.js');
    const z = { l: 56, t: 24, r: 124, b: 92 };
    assert.deepStrictEqual(J.clearRing({ x: 250, y: 300, r: 60 }, z), [0, 0]);
    for (const h of [{ x: 90, y: 60, r: 40 }, { x: 150, y: 100, r: 50 }, { x: 60, y: 140, r: 60 }]) {
        const d = J.clearRing(h, z), q = { x: h.x + d[0], y: h.y + d[1], r: h.r };
        assert.ok(d[0] >= 0 && d[1] >= 0 && (d[0] > 0 || d[1] > 0), 'pushed right or down');
        assert.deepStrictEqual(J.clearRing(q, z).map(v => Math.round(v * 1e6) / 1e6), [0, 0], 'then clear');
    }
    assert.ok(jh.includes("if (!S.holo && !lost && !S.pull && S.mode !== 'dock') { const z = ringBox(), d = z ? clearRing(headPx(vw), z) : [0, 0];"));
    assert.ok(jh.includes('return ringFree([(Math.random() * 2 - 1) * f.x,') && jh.includes('S.target = ringFree(S.target, vw);'), 'she never picks a place there');
    assert.ok(hl.includes('if (q && q.head) rs.push(headRect(q.head));'), 'her head, not a box round all of her');
    assert.deepStrictEqual(HL.headRect({ x: 100, y: 50, r: 20 }), { left: 80, right: 120, top: 30, bottom: 70 });
    assert.strictEqual(HL.headRect(null), null);
    assert.ok(tk.includes("const rg = D.getElementById('herLevel'); if (rg && !rg.hidden)"), 'her speech bubble moves right of the ring');
    assert.ok(tk.includes('if (bx - w + 8 < r.right + 4) T0 = Math.max(T0, r.bottom + 6 + hgt);'), 'on a narrow screen, where it cannot get past it, just under it');
});

test('the pearl she carries is whole above her outline and big enough to see; a free pearl at rest keeps 8 px from her', () => {
    for (const box of [{ l: 40, r: 350, t: 150, b: 570, ax: 195 }, { l: 100, r: 240, t: 300, b: 520, ax: 260 }]) {
        const rr = G.P.R * G.P.SEEN * G.P.HELD * 422, q = G.crown(box, rr);
        assert.ok(q.y + rr <= box.t, 'whole above her top edge'); assert.ok(q.x >= box.l && q.x <= box.r);
    }
    assert.ok(2 * G.P.R * G.P.SEEN * G.P.HELD * 844 / 2 >= 24, 'at least 24 px across at 390x844');
    assert.strictEqual(G.BEHIND, 69, 'still drawn just behind her (her body 70)');
    const pts = [[100, 100], [110, 100], [120, 100]];
    assert.deepStrictEqual(G.gapTo(pts, [120, 140], 10), { gap: 30, dir: [0, 1] });
    const g = G.gapTo(pts, [125, 103], 10); assert.ok(g.gap < 0 && Math.abs(Math.hypot(g.dir[0], g.dir[1]) - 1) < 1e-9);
    assert.strictEqual(G.gapTo([], [0, 0], 5).gap, 1e9);
    assert.ok(jt.includes('const GAP_PX = 8;') && jt.includes('if (!S.scene) clearOf(dt, e);'));
});

test('a free pearl under her rolls out to the side: the water holds it at its resting height, so pushing it down would not free it', () => {
    /* under her the nearest point of her is above it: the way out points down (screen y grows downwards) */
    const g = G.gapTo([[180, 400], [200, 404], [220, 400]], [205, 410], 12); assert.ok(g.gap < 0 && g.dir[1] > 0.5);
    /* clearOf turns that into a push to the side, away from her middle, once it sits at its resting height (wallsOf rest) */
    /* (second pass: the same at the top of her reach, where pushing it up would not free it either; this pin changed with it) */
    assert.ok(jt.includes("if ((dy > 0 && o.p[1] <= W1.rest + 0.03) || (dy < 0 && o.p[1] >= W1.top - 0.03)) { dy = 0; dx = Math.abs(dx) > 0.2 ? Math.sign(dx) :"));
    assert.ok(jt.includes('const W1 = wallsOf(e.her && e.her.range, e.vw && e.vw.asp);'));
    assert.ok(jt.includes('o.v[0] += dx * k; o.v[1] -= dy * k;'));
    /* the push only starts when it lies still and stops at 8 px */
    assert.ok(jt.includes('if (Math.hypot(o.v[0], o.v[1]) > 0.12) return;') && jt.includes('if (!g || g.gap >= GAP_PX) return;'));
});

test('a touch on her: a wiggle, a heart, happy for a moment and now and then a short line; no XP; surprised at a crumb', () => {
    assert.ok(jh.includes("{ S.greet = 1.1; say('♥'); pet();"));
    /* a touch on her face is a touch on her: the nearest point of her on the line from her middle to her head's middle */
    assert.ok(jh.includes('const vw = view(), q = nearHer(e.clientX, e.clientY, vw), r = K.TALL[S.jelly.form] * vw.r.height * 0.22;') && jh.includes('function herAt(x, y) { if (!S.on || !S.jelly) return false; try { const vw = view(), q = nearHer(x, y, vw),'));
    const nh = jh.slice(jh.indexOf('function nearHer('), jh.indexOf('function herAt('));
    const near = new Function('toPx', 'headPx', 'S', nh + '; return nearHer;')(() => [200, 470], () => ({ x: 200, y: 400, r: 84 }), { p: [0, 0, 0] });
    assert.deepStrictEqual(near(200, 395, {}), [200, 400], 'on her face: her head\'s middle');
    assert.deepStrictEqual(near(260, 440, {}), [200, 440], 'beside her: the point of her line at that height');
    assert.deepStrictEqual(near(200, 520, {}), [200, 470], 'below her middle: her middle');
    const pet = jh.slice(jh.indexOf('function pet()'), jh.indexOf('function pet()') + 300);
    assert.ok(pet.includes('S.wig = K.WIG;') && pet.includes("mood('happy', K.MOOD)") && pet.includes('LowiJellyTalk.pet()'));
    assert.ok(!/xp|XP/.test(pet), 'no XP');
    assert.ok(jh.includes("say('?'); mood('surprised', 1);"));
    assert.ok(jh.includes("mood: S.mood ? S.mood.k : undefined, eye: S.api.camera.getWorldPosition(vecs().e) });"), 'her body is told her mood (a body without moods ignores it)');
    assert.ok(TK.PET_GAP >= 20000, 'at most one line every 20 s or more');
    for (const l of ['en', 'de', 'es']) { assert.strictEqual(TK.PET[l].length, 4); for (const t of TK.PET[l]) assert.ok(t.length <= 16); }
    assert.ok(/^[A-Z][a-z]+!$/.test(TK.petLine({ skill: 0, rnd: () => 0.3 })), 'small, she answers in her own sounds');
    assert.ok(TK.PET.de.includes(TK.petLine({ skill: 3, lang: 'de', rnd: () => 0 })));
    assert.strictEqual(TK.petLine({ skill: 3, lang: 'en', recent: ['Hehe!', 'That tickles!', 'Hi, you!'], rnd: () => 0 }), 'Again!', 'not the same line again');
    assert.ok(tk.includes('const now = performance.now(); if (now - petAt < PET_GAP || S.until || S.pin || S.form) return false;'));
});

test('the ask screen: she rests under its example and looks at you; the world fills the screen again when the keyboard goes', () => {
    assert.deepStrictEqual(J.decide({ ask: true, mode: 'rest' }), { mode: 'ask', left: 1e9 });
    assert.strictEqual(J.decide({ holo: true, ask: true }).mode, 'dock', 'the menu still comes first');
    assert.ok(jh.includes("if (S.mode === 'ask') S.target = askSpot(vw);") && jh.includes("const askOpen = () => H.classList.contains('jt-asking') && !!D.getElementById('jtForm');"));
    /* second pass (changed on purpose): also after a touch (petT) and while a scene shows you something (play.face) */
    assert.ok(jh.includes("S.mode === 'ask' || S.petT > 0 || (S.play && S.play.face) ? 0 : faceCap(fy, own)"), 'her face to you');
    assert.ok(tk.includes('        reflow();\n    }') && tk.includes("for (const ms of [60, 380]) setTimeout(() => { try { W.dispatchEvent(new Event('resize')); } catch (e) { } }, ms);"));
    assert.ok(tk.includes("inp.addEventListener('blur', () => setTimeout(() => { if (S.form) reflow(); }, 120));"));
    assert.strictEqual((tk.match(/<input /g) || []).length, 1, 'one field');
});

test('no birthday yet: the stand-in companion has no sign (a calm pearl, a neutral ring), a stored birthday keeps hers', () => {
    assert.ok(jh.includes("sign = c && !c.misty && c.sign || '';"));
    assert.ok(hl.includes("return (c && !c.misty && c.sign) || '';"));
    assert.ok(cp.includes("sign = (c && !c.misty && c.sign) || '';") && cp.includes("sign: c.misty ? '' : (c.sign || '')"));
    assert.ok(jt.includes("palette(b && !b.misty && b.sign || '')"));
    assert.strictEqual(HL.colourOf('', 10, require('../companion-birth-core.js'), 25), HL.NEUTRAL);
    assert.strictEqual(CP.keyOf(2, '', ''), '2:none');
});

test('reduced motion shows her real body: drawn once with a renderer of its own, let go at once, never beside the world\'s', () => {
    const fake = () => { const r = { n: 0, disposed: 0, lost: 0, dispose() { this.disposed++; }, forceContextLoss() { this.lost++; } }; return r; };
    /* the world has its own renderer: nothing is made */
    let made = 0; assert.strictEqual(CP.soloDraw({ world: () => ({}), make: () => { made++; return fake(); }, keys: ['a'], draw: () => true }), 0); assert.strictEqual(made, 0);
    /* drawn, then let go */
    let r = fake(), keys = ['a', 'b']; assert.strictEqual(CP.soloDraw({ world: () => null, make: () => r, keys, draw: () => true }), 2);
    assert.deepStrictEqual([r.disposed, r.lost, keys.length], [1, 1, 0]);
    /* a drawing that throws: still let go, the key marked failed */
    r = fake(); const failed = []; assert.strictEqual(CP.soloDraw({ world: () => null, make: () => r, keys: ['x'], draw: () => { throw new Error('lost'); }, fail: k => failed.push(k) }), 0);
    assert.deepStrictEqual([r.disposed, r.lost, failed], [1, 1, ['x']]);
    /* the world comes up meanwhile: it stops and leaves the rest to the world's own renderer */
    r = fake(); let world = null; keys = ['a', 'b', 'c'];
    assert.strictEqual(CP.soloDraw({ world: () => world, make: () => r, keys, draw: () => { world = {}; return true; } }), 1);
    assert.deepStrictEqual([keys, r.disposed, r.lost], [['b', 'c'], 1, 1]);
    assert.strictEqual(CP.soloDraw({ world: () => null, make: () => null, keys: ['a'], draw: () => true }), 0, 'no WebGL: the painting stays');
    assert.ok(cp.includes("A.state !== 'fallback' || A.renderer || A.why === 'no-webgl') return;"), 'only where the world has none, never without WebGL');
    assert.ok(cp.includes("return import('./' + ((A && A.THREE_FILE) || 'vendor/three-0.160.1.module.min.js') + q);"), 'the same three the world loads');
    assert.ok(cp.includes("sv.querySelectorAll('.cm-face').forEach(x => x.remove());"), 'the painting\'s face goes with the painting');
    /* Home shows it: as big as Home draws her live, above the Home bar */
    assert.ok(jh.includes("'html.bw3-off.aq-still:not(.aq-on) #aqStill{display:block!important}'") && jh.includes("W.addEventListener('lowi:portrait', () => stillTick());"));
    assert.ok(jh.includes('const h = Math.round(clamp(K.TALL[form] * vh / 2 * 1.1, 160,'));
});

test('her page says the same words for each form as her card (evo-card.js DESC)', () => {
    const src = read('evo-card.js'), m = src.match(/DESC\s*=\s*(\[[\s\S]*?\n\s*\]);/);
    assert.ok(m, 'evo-card.js DESC');
    const DESC = Function('return ' + m[1])();
    assert.deepStrictEqual(CP.FORM_SAY, DESC);
});

test('her things API: the key\'s flick is the one on window (the pure one hid it and threw)', () => {
    assert.ok(jt.includes('W.LowiJellyThings = Object.assign({}, core, {'));
    assert.ok(jt.includes('        flick: keyFlick,'));
});

/* ---------- round 2, second pass (15 Dec 2026, from the simulated owner's review of the first pass: the heart never showed, a tap
   turned her back, the pearl went after one second and sank behind her, the ride started with a roll, her eyes went to slashes) ---------- */
const CJ = require('../cell-jelly-3d.js');

test('second pass: the heart shows on Home (its layer lives on the page, not in the regrouped Home tab) and is drawn by her clock', () => {
    /* Home's sections regroup #tab-home's children and hide them (index.html g2h): the layer sat among them, display:none */
    assert.ok(jh.includes('D.body.appendChild(S.layer)') && !jh.includes('host.appendChild(S.layer)'));
    assert.ok(jh.includes('html:not(.aq-on) #aqLayer{display:none}'), 'only while her aquarium is on');
    assert.ok(jh.includes("'.aq-say.aq-heart{width:' + K.HEART.h + 'px;height:' + Math.round(K.HEART.h * 0.92) + 'px;"), 'a heart K.HEART.h (28) px wide');
    assert.ok(jh.includes('drop-shadow(0 0 4px var(--aq-glow,#fff)) drop-shadow(0 0 10px var(--aq-glow,#fff))'), 'white with a glow in her sign colour');
    assert.ok(jh.includes('if (S.marks.length) markTick();'), 'it moves on her clock, so a slow frame never hurries it away');
    assert.strictEqual(J.K.HEART.h, 28); assert.ok(J.K.HEART.gap >= 12 && J.K.HEART.gap <= 20); assert.ok(J.K.HEART.rise >= 36 && J.K.HEART.rise <= 44);
    /* its life: pops in, stays, rises about 40 px and is gone after about a second */
    const a = J.markLook(0, true), b = J.markLook(0.3, true), c = J.markLook(0.6, true), d = J.markLook(1, true);
    assert.ok(a.o === 0 && b.o === 1 && c.o >= 0.6 && d.o === 0, 'in, there, out: ' + [a.o, b.o, c.o, d.o]);
    assert.ok(Math.abs(d.y - J.K.HEART.rise) < 1e-9 && b.y < d.y, 'it rises');
});

test('second pass: the heart sits 12 to 20 px above her head or crown; with a line showing it goes beside her head, away from the line', () => {
    const H = J.K.HEART.h, hd = { x: 195, y: 330, r: 100 }, box = { l: 40, r: 350, t: 180, b: 640, ax: 195 };
    const up = J.markSpot({ box, head: hd, w: 390, top: 50 });
    assert.strictEqual(up.beside, false);
    const gap = box.t - (up.y + H / 2); assert.ok(gap >= 12 && gap <= 20, 'gap ' + gap);
    assert.ok(up.y + H / 2 < box.t, 'never over her: above her outline');
    /* a line above her: beside her head, on the side away from the line's middle, at her eye line or above, clear of her head */
    for (const bx of [260, 120]) {
        const s = J.markSpot({ box, head: hd, w: 390, top: 50, talking: true, bx });
        assert.strictEqual(s.beside, true);
        assert.ok(Math.sign(s.x - hd.x) === Math.sign(hd.x - bx), 'away from the line (' + bx + ')');
        assert.ok(Math.abs(s.x - hd.x) - H / 2 >= hd.r + 8, 'clear of her head');
        assert.ok(s.y <= hd.y, 'never below her eyes');
    }
    /* no room above her (her head at the top): beside her too */
    const hi = J.markSpot({ box: { l: 40, r: 350, t: 60, b: 500, ax: 195 }, head: { x: 195, y: 160, r: 100 }, w: 390, top: 50 });
    assert.strictEqual(hi.beside, true);
});

test('second pass: a finger on her wiggles her at once and turns her face to you within 0.3 s; a second tap can still be a double tap', () => {
    /* the wiggle and the turn come with the finger (pointerdown), before the double-tap wait */
    const down = jh.slice(jh.indexOf("D.addEventListener('pointerdown'"), jh.indexOf("D.addEventListener('pointermove'"));
    assert.ok(down.indexOf('touchHer();') > 0 && down.indexOf('touchHer();') < down.indexOf('noHold();'));
    const th = jh.slice(jh.indexOf('function touchHer()'), jh.indexOf('function pet()'));
    assert.ok(th.includes('S.face = wrapA(S.face + S.spin); S.spin = 0; S.twirl = 0; S.petT = K.PET.s;'), 'her twirl stops where she is and her face comes round');
    assert.ok(jh.includes('function pet() { if (!(S.wig > 0.05)) S.wig = K.WIG;'), 'the tap does not start the wiggle again');
    assert.ok(jh.includes("S.mode === 'ask' || S.petT > 0 || (S.play && S.play.face) ? 0 : faceCap(fy, own), dt * (S.petT > 0 ? K.PET.turn : K.FACE_TURN)"));
    assert.ok(jh.includes("if (S.petT > 0 && S.mode === 'wander' && !S.pull) { S.mode = 'rest'; S.target = S.p.slice();"), 'she stops to look at you');
    assert.ok(J.K.PET.s >= 1.5, 'her face stays yours at least 1.5 s');
    /* from her back (half a turn away) to you, at 60 frames a second */
    let f = Math.PI - 0.01, t = 0; while (Math.abs(J.wrapA(f)) > 0.05 && t < 2) { f = CJ.turnTo(f, 0, J.K.PET.turn / 60); t += 1 / 60; }
    assert.ok(t <= 0.3, 'face to you after ' + t.toFixed(2) + ' s');
    /* the double tap on the water still works: crumbT waits for a second tap as before (15 Dec 2026: a tap ON HER no longer waits:
       she is tickled at once, two taps open her page; see tests/fixes-20261215.test.cjs) */
    assert.ok(jh.includes('if (dblTap(lastTap, tap)) { lastTap = null; clearTimeout(crumbT); clearTimeout(menuT);'));
    /* a touch that stops her where she is never loses her (0 / 0 made her heading NaN and she was gone) */
    assert.ok(jh.includes('const desired = still || !(dist > 1e-6) ? [0, 1, 0] : [to[0] / dist, to[1] / dist, to[2] / dist];'));
    assert.ok(jh.includes('if (!S.p.every(n => isFinite(n))) S.p = p0.every(n => isFinite(n)) ? p0.slice() : [0, 0, 0];'));
});

test('second pass: her twirl is one quick full turn that ends facing you, never a stop on her back', () => {
    assert.ok(J.K.TWIRL > 0 && J.K.TWIRL <= 1);
    assert.ok(jh.includes('if (S.twirl > 0) { S.twirl = Math.max(0, S.twirl - dt); const u = 1 - S.twirl / K.TWIRL; S.spin = S.twirl > 0 ? 2 * Math.PI * u * u * (3 - 2 * u) : 0; } else S.spin = 0;'));
    assert.ok(!jh.includes('S.spin += dt * 5 * S.greet'), 'no more spin pushed by her greet that ran out anywhere');
    /* the same easing: starts at 0, ends at a full turn (= facing you), never past it */
    let tw = J.K.TWIRL, spin = 0, max = 0; const dt = 1 / 60;
    while (tw > 0) { tw = Math.max(0, tw - dt); const u = 1 - tw / J.K.TWIRL; spin = tw > 0 ? 2 * Math.PI * u * u * (3 - 2 * u) : 0; max = Math.max(max, spin); }
    assert.strictEqual(spin, 0); assert.ok(max <= 2 * Math.PI + 1e-9 && max > 6);
    assert.ok(jh.includes('function twirl() { if (!(S.petT > 0)) S.twirl = K.TWIRL; }'), 'never while she looks at you after a touch');
});

test('second pass: her face fades out before it goes edge-on (gone by 68 degrees) and is never drawn squashed (no awake blink)', () => {
    const deg = a => Math.cos(a * Math.PI / 180);
    assert.strictEqual(J.edgeFade(deg(0)), 1); assert.strictEqual(J.edgeFade(deg(42)), 1);
    assert.strictEqual(J.edgeFade(deg(68)), 0); assert.strictEqual(J.edgeFade(deg(70)), 0); assert.strictEqual(J.edgeFade(deg(120)), 0);
    let prev = 1; for (let a = 0; a <= 90; a += 2) { const k = J.edgeFade(deg(a)); assert.ok(k <= prev + 1e-12, 'never brighter as she turns away'); prev = k; }
    assert.ok(J.edgeFade(deg(55)) > 0.2 && J.edgeFade(deg(55)) < 0.8, 'fades in between');
    /* after her body draws its face, wherever she is: Home, flying out in his world, riding */
    assert.ok(jh.includes('S.faceK = fadeFace(S.jelly, S.api.camera.getWorldPosition(vecs().e));'));
    assert.ok(jh.includes('        fadeFace(S.jelly, v.e);\n        return true;'), 'flying in his world');
    assert.ok(jh.includes('        fadeFace(RD.jelly, v.e);\n        return true;'), 'riding');
    /* her awake blink (cell-jelly-3d.js squashes her whole face to 0.15 of its height for about 0.38 s) is not drawn at Home, in flight
       or on the ride: a squashed face read as two black slashes in a 0.1 s strip, facing you or turned; asleep (0.25) her eyes stay closed */
    assert.strictEqual(J.blinkOff(0.15), true, 'an awake blink is not drawn');
    assert.strictEqual(J.blinkOff(0.25), false, 'asleep her eyes stay closed');
    assert.strictEqual(J.blinkOff(1), false);
    assert.ok(jh.includes('if (blinkOff(f.g.scale.y)) f.g.scale.y = 1;'), 'after her body has drawn the frame, her face goes back to its full height');
    const ff = jh.slice(jh.indexOf('function fadeFace(j, eye)'), jh.indexOf('function place(dt)'));
    assert.ok(ff.indexOf('k = edgeFade(c)') > 0 && ff.indexOf('blinkOff(') > ff.indexOf('k = edgeFade(c)'));
});

test('second pass: into the stream and riding, her crown stays up (24 degrees in her heading, 30 as you see it); the ride\'s first frame draws her', () => {
    assert.ok(J.K.UPRIGHT <= 30 * Math.PI / 180 && J.K.UPRIGHT >= 20 * Math.PI / 180);
    const ang = h => Math.atan2(h[0], h[1]) * 180 / Math.PI;
    assert.deepStrictEqual(J.upright([0, 1, 0]), [0, 1, 0]);
    const side = J.upright([1, 0, 0]); assert.ok(Math.abs(Math.abs(ang(side)) - 24) < 0.01, 'flat to the side: 24 degrees');
    for (const h of [[0, -1, 0], [0.3, -1, 0.2], [-1, -0.2, 0.5], [0.01, -1, -0.9], [1, 0.1, -1]]) {
        const u = J.upright(h); assert.ok(Math.abs(ang(u)) <= 24 + 1e-6 && u[1] > 0, JSON.stringify(h) + ' -> ' + JSON.stringify(u.map(n => +n.toFixed(3))));
        assert.ok(Math.abs(Math.hypot(u[0], u[1], u[2]) - 1) < 1e-9);
    }
    assert.deepStrictEqual(J.upright([0.2, 1, -0.5]), [0.2, 1, -0.5], 'inside the cap unchanged');
    assert.ok(jh.includes("if (S.mode === 'pull' && !still) { const u = upright(desired);"), 'pulled into the water: upright');
    assert.ok(jh.includes('want = upright(want);'), 'riding: upright');
    assert.ok(jh.includes('shown = sp.visible !== false && (sp.material.opacity > 0.03 || (own && fresh));'), 'she does not vanish for a frame as the ride takes her');
});

test('second pass: she shows her pearl off for 4 s on her head, face to you, then lets it float, lit, and backs off so it stays in view', () => {
    assert.ok(G.P.SHOW >= 4, 'at least 4 s on her head'); assert.ok(G.P.FLOAT >= 3, 'it floats at least 3 s');
    assert.ok(jt.includes("B.say('carry'), B.show(P.SHOW, 0.5), B.letGo(0, P.FLOAT), B.back(1.6),"));
    assert.ok(jt.includes('play({ to, want: 0.6, near: 0.03, face: true })') || /show: \(min, want\)/.test(jt), 'a short loop with her face to you');
    assert.ok(jh.includes('face: !!o.face'), 'Home keeps her face yours when a scene asks');
    /* floating it does not sink; after, it sinks to its rest as before */
    const o = { p: [0, 0.3, 0.12], v: [0, 0, 0], held: false, out: 0, float: G.P.FLOAT }, r = { x: 0.4, y0: -0.4, y1: 0.5 };
    for (let i = 0; i < 90; i++) G.stepPearl(o, 1 / 30, { asp: 0.46, range: r });
    assert.ok(o.p[1] > 0.25, 'still up after 3 s: ' + o.p[1].toFixed(3));
    for (let i = 0; i < 600; i++) G.stepPearl(o, 1 / 30, { asp: 0.46, range: r });
    assert.strictEqual(o.float, 0); assert.ok(o.p[1] < 0.25, 'then it sinks');
    assert.ok(jt.includes('lit = o.held || o.float > 0'), 'it keeps its light while it floats');
    assert.ok(jt.includes('pearl.float = P.FLOAT * 0.6;'), 'dropped when a scene stops, it floats a moment too');
});

test('second pass: while she shows you her pearl, her bubble and a heart go above the pearl, never over it', () => {
    /* jelly-talk.js: the top of her as you see it includes the pearl she carries (it sat under her "It stays here." bubble) */
    const p = { x: 195, y: 400, h: 300 }, pearl = { held: true, px: { x: 195, y: 220, r: 21 } };
    assert.strictEqual(TK.topOf(p, null), 250);
    assert.strictEqual(TK.topOf(p, Object.assign({}, pearl, { held: false })), 250, 'a free pearl is not on her');
    assert.ok(TK.topOf(p, pearl) <= pearl.px.y - pearl.px.r, 'the bubble clears the whole pearl');
    assert.strictEqual(TK.topOf(p, { held: true, px: { x: 1, y: NaN, r: 21 } }), 250);
    assert.ok(tk.includes('up = topOf(p, pl) - K.GAP, below = up - hgt < roof();'), 'follow() places the bubble from that top');
    /* jelly-home.js: a heart (a touch while she carries it) goes above the pearl */
    const box = { l: 100, r: 300, t: 300, ax: 200 }, head = { x: 200, y: 380, r: 90 };
    const free = J.markSpot({ box, head, w: 390, top: 50 }), held = J.markSpot({ box, head, w: 390, top: 50, carried: 240 });
    assert.ok(held.y + J.K.HEART.h / 2 <= 240 - 12 && held.y + J.K.HEART.h / 2 >= 240 - 20, 'its 12 to 20 px gap is from the top of the pearl');
    assert.ok(free.y > held.y);
    assert.deepStrictEqual(J.markSpot({ box, head, w: 390, top: 50, carried: 400 }), free, 'a pearl lower than her top changes nothing');
    assert.ok(jh.includes('const t = W.LowiJellyThings && W.LowiJellyThings.state && W.LowiJellyThings.state(), q = t && t.held && t.px;'));
});

test('second pass: let go above where she reaches, her pearl floats its moment and then comes back within reach (she no longer waits under it)', () => {
    const e = { anchored: true, inView: true, asp: 0.46, range: { x: 0.3, y0: -0.5, y1: 0.45 } }, W0 = G.wallsOf(e.range, e.asp);
    const fall = fl => { const o = { p: [0, W0.top + 0.23, 0.1], v: [0, 0, 0], held: false, float: fl }; let t = 0, hi = 0; while (t < 8 && o.p[1] > W0.top + 0.02) { G.stepPearl(o, 1 / 60, e); t += 1 / 60; if (t < fl) hi = Math.max(hi, W0.top + 0.23 - o.p[1]); } return { t, hi }; };
    const now = fall(0), fl = fall(G.P.FLOAT);
    assert.ok(now.t <= 1.6, 'back within her reach after ' + now.t.toFixed(2) + ' s');
    assert.ok(fl.hi < 0.02, 'while it floats it stays up where you see it');
    assert.ok(fl.t <= G.P.FLOAT + 1.6, 'and comes down after its float');
    assert.ok(jt.includes('if (!(o.float > 0) && o.p[1] > TOP) o.v[1] -= (o.p[1] - TOP) * P.LIFT * dt;'));
});
