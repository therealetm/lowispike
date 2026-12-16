'use strict';
/* 16 Dec 2026 (the owner: "the companion, when I move my screen, it feels like it's stuck to my screen also ... the companion is separate
   to my screen ... it always tries to swim to be in front of my screen ... but it should be bounded to the world ... Sometimes it looks
   like it's trying to fly to the corner, then it's like glitching and gets stuck").
   She has a place in the world. When the view turns she keeps it; then she swims back herself to in front of you. Nothing pulls her
   to the glass, every place she heads for is inside the room she can reach, and one place in live() decides where she is each frame.
   Pure helpers (into, outside, frontSpot, carry) and the wiring in jelly-home.js. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const J = require('../jelly-home.js');
const jh = fs.readFileSync(path.join(__dirname, '..', 'jelly-home.js'), 'utf8');
const HEIGHT = [1.18, 2, 2.52, 2.73, 3.22, 3.62];
const SCREENS = [[390, 844, 0.9, -0.66], [320, 568, 0.93, -0.62]];
const rooms = fn => { for (const [w, h, top, bar] of SCREENS) for (let f = 0; f < 6; f++) { const body = { ext: J.K.EXT[f], height: HEIGHT[f] }, full = J.fit(f, w / h, top, bar, body), sw = J.swim(f, w / h, bar, full, body); fn({ w, h, f, full, sw, asp: w / h }); } };
const inside = (p, f) => Math.abs(p[0]) <= f.x + 1e-9 && p[1] >= f.y0 - 1e-9 && p[1] <= f.y1 + 1e-9;

test('into() gives the nearest place of a room and outside() how far past it a place is', () => {
    const f = { x: 0.2, y0: -0.3, y1: 0.4 };
    assert.deepStrictEqual(J.into([0.1, 0.1, 0.3], f), [0.1, 0.1, 0.3], 'inside: untouched, depth kept');
    assert.deepStrictEqual(J.into([0.9, 0.9, 0], f), [0.2, 0.4, 0]);
    assert.deepStrictEqual(J.into([-0.9, -0.9, 0], f), [-0.2, -0.3, 0]);
    assert.deepStrictEqual(J.into([0, -0.9, 0], f, 0.06).map(n => +n.toFixed(6)), [0, -0.24, 0], 'at rest a little above the floor (she sinks and catches herself)');
    assert.deepStrictEqual(J.into([0, -0.9, 0], { x: 0, y0: 0.1, y1: 0.1 }, 0.06), [0, 0.1, 0], 'a room with no height stays a point');
    assert.strictEqual(J.outside([0.1, 0.1, 0], f), 0);
    assert.ok(Math.abs(J.outside([0.5, 0.8, 0], f) - 0.5) < 1e-9, 'a 3-4-5 corner');
    for (let i = 0; i < 200; i++) { const p = [Math.sin(i) * 3, Math.cos(i * 1.7) * 3, 0], q = J.into(p, f); assert.ok(inside(q, f)); assert.deepStrictEqual(J.into(q, f), q, 'twice is the same: nothing to fight over'); }
});

test('in front of you is a place where all of her is in view, on the side she comes from, for every form on both screens', () => {
    rooms(({ w, f, full, sw }) => {
        for (const p of [[3, 2, 0], [-3, -2, 0.5], [0.1, 9, -0.4], [-11, 0, 6]]) for (const r of [0, 0.5, 0.999]) {
            const t = J.frontSpot(full, p, () => r);
            assert.ok(inside(t, full), w + ' form ' + f + ': in her full room ' + t.map(n => n.toFixed(2)));
            assert.ok(inside(t, sw) || full.x === 0, w + ' form ' + f + ': and so in her swim room');
            assert.ok(t[0] * p[0] >= 0 && Math.abs(t[0]) <= full.x * 0.4 + 1e-9, 'towards the middle, from her side');
            assert.ok(t[2] >= J.K.BOUNDS.z0 && t[2] <= J.K.BOUNDS.z1, 'near, not far out');
        }
    });
});

test('her swim back goes straight to her place at the speed of her own strokes, slows down there and never passes it', () => {
    const B = J.K.BACK;
    assert.deepStrictEqual(J.carry([0, 0, 0], 0.4, 0, 1, 0.016, 0), [0, 0, 0], 'there already');
    assert.deepStrictEqual(J.carry([1, 0, 0], 0, 0.5, 1, 0.016, 0), [0, 0, 0], 'between strokes she glides out: no speed of its own');
    const v = J.carry([0.3, -0.4, 0], 0.4, 0.3, 1, 0.016, 0);
    assert.ok(Math.abs(Math.hypot(v[0], v[1]) - 0.4) < 1e-9 && Math.abs(v[0] / v[1] + 0.75) < 1e-9, 'her stroke speed, along the straight way');
    assert.ok(Math.hypot(...J.carry([B.slow / 2, 0, 0], 0.4, 0.2, 1, 0.016, 0)) <= 0.2 + 1e-9, 'half the speed at half the slowing distance');
    assert.ok(Math.hypot(...J.carry([0.01, 0, 0], 3, 0.2, 1, 0.1, 0)) * 0.1 <= 0.01 + 1e-9, 'a slow frame never carries her past it');
    /* quicker only from far out of sight: her room's edge is on the screen, so past it by her height and K.BACK.far she cannot be seen */
    for (let f = 0; f < 6; f++) { const tall = J.K.TALL[f];
        assert.ok(Math.abs(Math.hypot(...J.carry([2, 0, 0], 0.4, B.far + tall, tall, 0.016, 0)) - 0.4) < 1e-9, 'form ' + f + ': her own speed wherever she can be seen');
        assert.ok(Math.hypot(...J.carry([9, 0, 0], 0.4, 8, tall, 0.016, 0)) > 2, 'form ' + f + ': from behind you she does not take half a minute'); }
    assert.ok(B.far >= 0.5, 'never a rush where you can see her');
    const o = J.carry([1, 1, 0], 0.4, 0.3, 1, 0.016, 0.7);
    assert.strictEqual(o[0], 0, 'further round than the edge shows: across she waits until that has come back'); assert.ok(o[1] > 0);
});

/* the swim back as live() runs it: her strokes (cell-jelly-3d.js swimStep, copied: a stroke and a glide), carry(), blended in over K.BACK.ease */
function swimStep(s, dt, want) { const rate = 0.32 + 0.75 * want, before = s.ph; s.ph = (s.ph + dt * rate) % 1; if (s.ph < 0.28) s.v += dt * (0.5 + 2.6 * want) * Math.cos(s.ph / 0.28 * Math.PI / 2) * 3.2; s.v *= Math.exp(-dt * 1.35); s.v = Math.max(0, Math.min(3, s.v)); return before; }
function comeBack(p, t, f, tall, fps) {
    const dt = 1 / fps, s = { v: 0, ph: 0 }, B = J.K.BACK; let bk = 0, time = 0, maxStep = 0, flips = 0, last = [0, 0], d0 = Math.hypot(t[0] - p[0], t[1] - p[1]), worse = 0, inRoom = -1;
    while (time < 60) {
        const to = [t[0] - p[0], t[1] - p[1], 0], dist = Math.hypot(to[0], to[1]); if (dist < 0.02) break;
        swimStep(s, dt, 0.9); const sp = s.v * J.K.BODY * 1.5, od = J.outside(p, f); bk += (1 - bk) * Math.min(1, dt / B.ease);
        const v = J.carry(to, sp, od, tall, dt, 0), step = [v[0] * bk * dt, v[1] * bk * dt];
        for (let i = 0; i < 2; i++) { if (step[i] * last[i] < 0) flips++; if (step[i]) last[i] = step[i]; }
        p = [p[0] + step[0], p[1] + step[1], 0]; maxStep = Math.max(maxStep, Math.hypot(step[0], step[1])); time += dt;
        const d = Math.hypot(t[0] - p[0], t[1] - p[1]); if (d > d0 + 1e-9) worse++; d0 = d; if (inRoom < 0 && J.outside(p, f) < B.in) inRoom = time;
    }
    return { time, maxStep, flips, worse, inRoom, fps };
}
test('from a pan away she is back in her room in a few seconds: no jump, no turning back, at 60 and at 10 frames a second', () => {
    rooms(({ w, h, f, full, sw, asp }) => {
        /* a swipe of 0.6 of the screen's width, and one to a corner (0.6 of its width, 0.3 of its height) */
        for (const from of [[asp * 1.2, 0.1, 0], [-asp * 1.2, 0.1, 0], [asp * 1.2, 0.7, 0], [-asp * 1.2, -0.5, 0]]) for (const fps of [60, 10]) {
            const t = J.frontSpot(full, from, () => 0.5), r = comeBack(from, t, sw, J.K.TALL[f], fps), tag = w + ' form ' + f + ' @' + fps + ': ';
            assert.ok(r.time < 9, tag + 'there in ' + r.time.toFixed(1) + ' s');
            assert.ok(r.inRoom > 0.3 && r.inRoom < 7, tag + 'she is left behind a moment, then back in her room in ' + r.inRoom.toFixed(1) + ' s');
            assert.strictEqual(r.flips, 0, tag + 'never a step back');
            assert.strictEqual(r.worse, 0, tag + 'never further from her place');
            assert.ok(r.maxStep * h / 2 <= 3 * J.K.BODY * 1.5 * h / 2 / fps + 1e-6, tag + 'no frame moves her more than her fastest stroke (' + (r.maxStep * h / 2).toFixed(1) + ' px)');
        }
    });
});
test('a place in the world keeps it while the view turns and comes back when the view does (turnPoint), so on the screen she slides the other way', () => {
    const tan = 0.7, p = [0.1, 0.2, 0.3], a = J.turnPoint(p, 0.3, -0.1, tan, tan, 0);
    assert.ok(a.p[0] < p[0] - 0.3 && a.p[1] > p[1] + 0.1, 'you look right and down: she slides left and up');
    const b = J.turnPoint(a.p, -0.3, 0.1, tan, tan, a.over);
    assert.ok(Math.abs(b.p[0] - p[0]) < 1e-9 && Math.abs(b.p[1] - p[1]) < 1e-9 && b.p[2] === p[2] && b.over === 0, 'and is where she was when you look back');
});
test('live(): nothing pulls her to the glass any more, and her swim back is the one place that brings her home', () => {
    /* the old pulls are gone: the ease back into her room every frame, the glide while "lost", a new random place every frame */
    assert.ok(!/Math\.exp\(-dt \* \(still \? 2 : 6\)\)/.test(jh), 'no ease back to her room (it held her on the glass while the view turned)');
    assert.ok(!jh.includes('const k = Math.min(1, dt * 0.55); S.p[0] += to[0] * k'), 'no glide across the picture');
    assert.ok(!jh.includes('if (lost && !inView(S.target, vw.asp))'), 'no new place picked on every frame she is out of sight');
    assert.ok(!jh.includes('she stops pushing against the edge of her room'), 'nothing to push against');
    /* the view turns: she keeps her place in the world, and how far it carried her is counted */
    assert.ok(jh.includes('const r = turnPoint(S.p, dy, dp, S.hv.tanY, hv.tanY, S.over); S.slip[0] += r.p[0] - S.p[0]; S.slip[1] += r.p[1] - S.p[1]; S.p = r.p; S.over = r.over;'));
    assert.ok(jh.includes('else if (!S.follow) S.target = turnPoint(S.target,'), 'following you, her place stays in front of you');
    /* past her room (with give: out at K.BACK.out, back within K.BACK.in) she swims back; free, she follows you to one place picked once */
    assert.ok(jh.includes('if (free && (od > K.BACK.out || S.over)) S.away = true; else if (!free || od < K.BACK.in) S.away = false;'));
    assert.ok(jh.includes("if (roam && !S.follow && (lost || Math.hypot(S.slip[0], S.slip[1]) > K.BACK.turn)) { S.mode = 'wander'; S.follow = true; S.target = frontSpot(full, S.p); S.left = 14; }"));
    assert.ok(J.K.BACK.out >= 0.08 && J.K.BACK.in > 0 && J.K.BACK.in < J.K.BACK.out / 2, 'more give than her bob at rest (0.06), so resting never starts it');
    /* every place she heads for is inside the room she can reach */
    assert.ok(jh.includes("if (S.mode === 'wander') S.target = into(S.target, S.follow ? full : sw, 0); else if (S.mode === 'rest') S.target = into(S.target, full, 0.06); else if (S.mode === 'sleep') S.target = into(S.target, full, 0);"));
    assert.ok(jh.includes('if (best) { S.target = into(best.p, sw, 0);'), 'a crumb past her room: she waits as near as her room goes');
    assert.ok(/if \(S\.mode === 'play'\) \{ if \(S\.play\) \{ const f = swimRoom\(vw\); S\.target = \[clamp\(S\.play\.p\[0\], -f\.x, f\.x\), clamp\(S\.play\.p\[1\], f\.y0, f\.y1\)/.test(jh), 'a scene leads her inside it too');
    /* one place decides: her own swimming, blended with her swim back, then nothing else moves her at Home */
    const i = jh.indexOf('const q0 = S.p.slice();'), j = jh.indexOf('if (S.bk > 0) { const back = carry(to, sp, od, K.TALL[S.jelly.form], dt, S.over);');
    assert.ok(i > 0 && j > i && j - i < 1800, 'her own swimming and her swim back sit together');
    assert.ok(jh.includes('S.p[i] = q0[i] + (S.p[i] - q0[i]) * (1 - S.bk) + back[i] * S.bk * dt;'));
    assert.ok(jh.includes('S.bk += ((lost ? 1 : 0) - S.bk) * Math.min(1, dt / K.BACK.ease);'), 'it takes over and hands back smoothly');
    assert.ok(jh.includes("if (S.mode === 'rest' || S.mode === 'sleep') { const q = into(q0, full, 0), D = K.BACK.drift;") && J.K.BACK.drift <= 0.12, 'at rest the water carries her gently, at a capped speed');
    assert.ok(jh.includes("if (lost) want = Math.max(want, S.mode === 'sleep' ? 0.35 : S.mode === 'rest' ? 0.3 : 0.9);"), 'she strokes on her way back');
    assert.ok(jh.includes('S.slip = [0, 0]; S.away = S.follow = false; S.bk = 0;'), 'leaving Home and coming back from the ride start clean');
});
test('a pearl left behind out of sight: no scene of her own takes her to the edge of her room for it, and crumbs out of the picture are not hers to chase', () => {
    const G = require('../jelly-things.js'), jt = fs.readFileSync(path.join(__dirname, '..', 'jelly-things.js'), 'utf8');
    assert.strictEqual(G.pearlGone({ here: true, held: false, out: 1 }), true);
    assert.strictEqual(G.pearlGone({ here: true, held: false, out: 0.1 }), false, 'a blink out of the picture is nothing');
    assert.strictEqual(G.pearlGone({ here: true, held: true, out: 1 }), false, 'on her head it is with her');
    assert.strictEqual(G.pearlGone({ here: false, out: 9 }), false); assert.strictEqual(G.pearlGone(null), false);
    /* out of view the pearl still keeps its place in the world (10 Dec 2026, tests/world-pov.test.cjs): only her scenes wait */
    const o = { p: [3, -0.4, 0.12], v: [0, 0, 0], held: false, out: 0 }; for (let i = 0; i < 300; i++) G.stepPearl(o, 1 / 60, { asp: 0.46, inView: false, anchored: true });
    assert.strictEqual(o.p[0], 3); assert.ok(o.out > 4 && G.pearlGone(Object.assign({ here: true }, o)));
    /* in the picture but further to a side than her head reaches: no scene either, and the water brings it back within her reach */
    assert.strictEqual(G.pearlGone({ here: true, held: false, out: 0, p: [0.4, -0.4, 0] }, 0.3), true);
    assert.strictEqual(G.pearlGone({ here: true, held: false, out: 0, p: [0.31, -0.4, 0] }, 0.3), false, 'at its wall she reaches it');
    assert.strictEqual(G.pearlGone({ here: true, held: false, out: 0, p: [-0.2, -0.4, 0] }, 0.3), false);
    { let x = -0.44, t = 0; while (Math.abs(x) > 0.3 && t < 10) { const b = x; x = G.homeIn(x, 0.3, 1 / 60); t += 1 / 60; assert.ok(Math.abs(b - x) <= G.P.HOME_IN / 60 + 1e-9, 'slowly'); } assert.strictEqual(x, -0.3); assert.ok(t > 1 && t < 3, 'in ' + t.toFixed(1) + ' s');
      assert.strictEqual(G.homeIn(0.1, 0.3, 0.1), 0.1, 'within her reach it is left alone'); }
    assert.ok(jt.includes('if (hv && !(o.out > 0) && Math.hypot(o.v[0], o.v[1]) < 0.12) o.p[0] = homeIn(o.p[0], wallsOf(e.her.range, e.vw.asp).mx, Math.min(dt, 0.1));'), 'only in sight and lying still');
    assert.ok(jt.includes("if (S.scene && gone && S.scene.o === pearl && S.scene.name.indexOf('act:') !== 0) stop(false);"), 'a scene of her own with it ends');
    assert.ok(jt.includes("else if (S.fetchIn > 0) { if (gone) S.fetchIn = 0; else {"), 'no fetch for a pearl she cannot see');
    assert.ok(jt.includes('(gone && S.scene && S.scene.o === pearl && !(S.scene = null))'), 'and none of her own scenes with it starts');
    /* crumbs: only the ones in the picture count (for her, and for her scenes); past her room she waits and the water brings it to her head */
    assert.ok(jh.includes('const seen = f => Math.abs(f.p[0]) <= vw.asp + 0.05 && Math.abs(f.p[1]) <= 1.05, nFood = S.food.filter(seen).length;'));
    assert.ok(jh.includes('food: nFood, night,') && jh.includes('food: nFood, pulled:'));
    assert.ok(jh.includes("S.waitEat = outside(best.p, sw) > 0 && Math.hypot(S.target[0] - S.p[0], S.target[1] - S.p[1]) < (S.waitEat ? 0.16 : 0.08);"));
    assert.ok(jh.includes('if (S.waitEat && hdist > 1e-3) { const k = Math.min(1, K.BACK.draw * dt / hdist);') && J.K.BACK.draw > 0.03, 'faster than it sinks');
    assert.ok(jh.includes("want = S.waitEat ? (S.p[1] < S.target[1] - 0.05 ? 0.18 : 0) : 0.85;"), 'waiting she hovers, she does not push');
    assert.ok(jh.includes("if (((S.mode === 'play' && S.play && dist <= 0.05) || (S.mode === 'eat' && S.waitEat && dist <= 0.12)) && want < 0.2) S.swim.v *= Math.exp(-dt * 6);"), 'at her thing, or waiting for a crumb, her last stroke fades: no bobbing up and down there');
    assert.ok(jh.includes("want = S.play && dist > Math.max(S.play.near, 0.05) ? S.play.want :") && jh.includes("if (S.mode === 'play' && S.play && dist <= 0.05 && dist > S.play.near) { const D = K.BACK.drift;"), 'by a thing she no longer strokes up and sinks back three times a second');
    assert.ok(jh.includes('if (ox > 0 && (S.p[0] - q0[0]) * q0[0] > 0) S.p[0] = q0[0] + (S.p[0] - q0[0]) * clamp(1 - ox / K.BACK.out, 0, 1);'), 'her own step never leads further out of her room');
});
