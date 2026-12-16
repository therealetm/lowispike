'use strict';
/* 15 Dec 2026, companion team round 1 (integration): her bell never turns end-on to the viewer on Home.
   Swimming straight into or out of the picture used to show the top of her bell face-on: a glass ball, no face, no tentacles. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'jelly-home.js'), 'utf8');
const J = require('../jelly-home.js');
const MAX = Math.PI / 6 + 1e-9;
const tipOf = a => Math.atan2(Math.abs(a[2]), Math.hypot(a[0], a[1]));
const ang = (u, v) => Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1])));

test('Home draws her body through tilt(): her heading is capped before orient(), and the state keeps her bell direction', () => {
    assert.match(src, /const tl = tilt\(seenH\(S\.h\), S\.up, dt\); S\.up = tl\.up;/);
    assert.match(src, /orient\(g, tl\.a, baseQ, S\.spin \+ S\.face\);/);
    assert.doesNotMatch(src, /orient\(g, seenH\(S\.h\), baseQ/);
    assert.deepStrictEqual(J.K.TILT, { max: Math.PI / 6, follow: 12, rise: 2.5, still: 0.6 });
});

test('tilt(): never more than 30 degrees into or out of the picture, never a zero direction, for every heading and bell direction', () => {
    for (let i = 0; i < 24; i++) for (let j = 0; j <= 12; j++) for (let k = 0; k < 8; k++) for (const dt of [0, 0.016, 0.1]) {
        const th = i / 24 * 2 * Math.PI, ph = j / 12 * Math.PI, w = k / 8 * 2 * Math.PI;
        const h = [Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th)];
        const o = J.tilt(h, [Math.cos(w), Math.sin(w)], dt);
        assert.ok(Math.abs(Math.hypot(o.a[0], o.a[1], o.a[2]) - 1) < 1e-9, 'unit: ' + JSON.stringify(h));
        assert.ok(Math.abs(Math.hypot(o.up[0], o.up[1]) - 1) < 1e-9, 'unit bell direction');
        assert.ok(tipOf(o.a) <= MAX, 'tip ' + (tipOf(o.a) * 180 / Math.PI).toFixed(1) + ' for ' + JSON.stringify(h));
        assert.ok(Math.hypot(o.a[0], o.a[1]) >= Math.cos(Math.PI / 6) - 1e-9, 'her bell always shows on screen');
    }
});

test('tilt(): smooth in time: one 60 Hz frame turns her bell direction by at most 12 degrees, whatever she swims', () => {
    let up = [0, 1], worst = 0;
    for (let f = 0; f < 6000; f++) {
        const t = f / 60, h = [Math.cos(t * 1.3) * Math.sin(t * 0.37), Math.sin(t * 0.9) * 0.6, Math.cos(t * 0.21)];
        const n = Math.hypot(h[0], h[1], h[2]), o = J.tilt([h[0] / n, h[1] / n, h[2] / n], up, 1 / 60);
        worst = Math.max(worst, ang(up, o.up)); up = o.up;
    }
    assert.ok(worst <= 12 / 60 + 1e-9, 'worst step ' + (worst * 180 / Math.PI).toFixed(2) + ' degrees');
});

test('tilt(): swimming across she points where she goes at once; swimming into the picture she rises upright, tipped at most 30 degrees', () => {
    assert.deepStrictEqual(J.tilt([1, 0, 0], [0, 1], 0).a, [1, 0, 0]);
    const s = J.tilt([0.8, 0.2, 0.1], null, 0), r = Math.hypot(0.8, 0.2);
    assert.ok(Math.abs(s.up[0] - 0.8 / r) < 1e-9 && Math.abs(s.up[1] - 0.2 / r) < 1e-9);
    let up = [0, -1];   /* she was swimming down, then dives straight into the picture: no flip, she turns upright within a few seconds */
    for (let f = 0; f < 600; f++) up = J.tilt([0.02, -0.05, 0.998], up, 1 / 60).up;
    assert.ok(up[1] > 0.95, 'upright after 10 s: ' + JSON.stringify(up));
    const o = J.tilt([0, 0, 1], [0, 1], 1 / 60);
    assert.ok(Math.abs(tipOf(o.a) - Math.PI / 6) < 1e-9 && o.a[1] > 0.86);
});

/* her swim room: resting all of her stays in view (fit()), swimming and playing her head stays whole and she can move again */
const H = [1.18, 2, 2.52, 2.73, 3.22, 3.62];
const SCREENS = [[390, 844, 0.9, -0.66], [320, 568, 0.93, -0.62]];

test('swim(): every form can swim across and down again (Radiant and Aurora were stuck in one spot), never less room than at rest', () => {
    for (const [w, h, top, bar] of SCREENS) for (let f = 0; f < 6; f++) {
        const body = { ext: J.K.EXT[f], height: H[f] }, full = J.fit(f, w / h, top, bar, body), sw = J.swim(f, w / h, bar, full, body);
        assert.ok(sw.x >= full.x && sw.y0 <= full.y0 && sw.y1 === full.y1, w + ' form ' + f + ': contains her resting room');
        assert.ok(sw.x >= 0.15, w + ' form ' + f + ': across ' + sw.x.toFixed(2));
        /* round 2: down she stops where her head is still whole above the Home bar and under 15 % of her drawn outline is behind it:
           a little less room for the two biggest forms (their bodies are most of the screen's height) */
        assert.ok(sw.y1 - sw.y0 >= 0.31, w + ' form ' + f + ': up and down ' + (sw.y1 - sw.y0).toFixed(2));
        /* her pearl rolls only where her head reaches it (pearlRange: tests/her-moves-r2-20261215.test.cjs) */
        const pr = J.pearlRange(sw, J.K.HEAD[f], full.s, w / h), hy = J.K.HEAD[f][0] * full.s;
        assert.ok(pr.y0 >= sw.y0 + hy - J.K.HEAD[f][1] * full.s, w + ' form ' + f + ': reaches her pearl');
    }
});

test('swim(): her head stays whole on the screen: across at most (1 - side) of her reach passes an edge, down at most 15% of her height passes behind the Home bar', () => {
    assert.deepStrictEqual(J.K.SWIM, { side: [0.9, 0.9, 0.75, 0.75, 0.75, 0.75], bar: 0.1 });
    for (const [w, h, top, bar] of SCREENS) for (let f = 0; f < 6; f++) {
        const body = { ext: J.K.EXT[f], height: H[f] }, full = J.fit(f, w / h, top, bar, body), sw = J.swim(f, w / h, bar, full, body), s = full.s;
        const side = (J.K.EXT[f][0] + J.K.SWAY) * s, up = J.K.EXT[f][1] * s, down = (J.K.EXT[f][2] + J.K.SWAY) * s, hd = J.K.HEAD[f];
        if (sw.x > full.x) assert.ok(w / h - J.K.EDGE - sw.x >= side * J.K.SWIM.side[f] - 1e-9);
        if (sw.y0 < full.y0) {
            assert.ok((bar + J.K.EDGE) - (sw.y0 - down) <= J.K.SWIM.bar * (up + down) + 1e-9, w + ' form ' + f + ': at most 10% of her modelled body behind the bar (under 15% of her drawn outline)');
            assert.ok(sw.y0 + (hd[0] - hd[1]) * s >= bar + J.K.EDGE - 1e-9, w + ' form ' + f + ': her head whole above the bar');
        }
    }
});

test('Home uses her swim room swimming and playing, her full room resting and asleep; a big form sinks to things below her', () => {
    assert.match(src, /function pickTarget\(v\) \{ const B = K\.BOUNDS, f = swimRoom\(v\);/);
    assert.match(src, /if \(S\.mode === 'play'\) \{ if \(S\.play\) \{ const f = swimRoom\(vw\);/);
    /* 16 Dec 2026 (the owner: "it feels like it's stuck to my screen"): the ease back into her room every frame is gone (it was pinned here);
       where she heads is kept inside her room instead: her swim room swimming, her full room at rest and asleep (tests/her-world-20261216.test.cjs) */
    assert.match(src, /if \(S\.mode === 'wander'\) S\.target = into\(S\.target, S\.follow \? full : sw, 0\); else if \(S\.mode === 'rest'\) S\.target = into\(S\.target, full, 0\.06\); else if \(S\.mode === 'sleep'\) S\.target = into\(S\.target, full, 0\);/);
    assert.match(src, /if \(n\.mode === 'sleep'\) \{ const f = room\(vw\);/);
    assert.match(src, /if \(down && S\.mode !== 'pull' && \(room\(vw\)\.lean < 1\.2 \|\| \(S\.mode !== 'eat' && S\.mode !== 'play'\)\)\) want = 0;/);
    assert.match(src, /down \? \(S\.mode === 'play' \|\| S\.mode === 'eat' \? 0\.26 : 0\.16\) : 0\.035;/);
});

/* round 2 put together (15 Dec 2026): her heart and hint layer moved onto the page (full screen, fixed). The "Back everywhere" helper
   in index.html gives every full-screen window without a close its own Back, so Home showed a Back arrow beside her level ring. */
test('her heart layer is not a window: the Back helper skips it, so Home has no Back arrow', () => {
    assert.match(src, /S\.layer\.id = 'aqLayer'; S\.layer\.setAttribute\('aria-hidden', 'true'\); S\.layer\.setAttribute\('data-rda', 'skip'\);/);
    const idx = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
    assert.match(idx, /var SKIP = '[^']*\[data-rda="skip"\]'/, 'the helper still knows the skip mark');
});
