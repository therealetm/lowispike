/* jelly-home.js + cell-jelly-3d.js (8 Dec 2026): Home is her aquarium. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const J = require('../jelly-home.js'), C = require('../cell-jelly-3d.js');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
test('no tap, key or tour brings the old menu or her glass bubble back', () => {
    /* changed 30 Dec 2026: the menu around her (and her glass bubble) is gone (owner: "the bubble stuff ... shouldn't even be in the code anymore") */
    const src = read('jelly-home.js'), files = ['jelly-home.js', 'jelly-talk.js', 'jelly-things.js', 'jelly-garden.js', 'redesign-p1.js', 'stone-letters.js', 'her-needs.js', 'misty-hub.js', 'birthday.js', 'friends-aquarium.js', 'ride-hands-free.js', 'stream-ride.js'];
    for (const f of files) assert.ok(!/aq-holo|setHolo|\bholo:|\.holo\b/.test(read(f)), f);
    assert.ok(!J.twoTap && !J.dblTap, 'two fingers or two quick taps mean nothing of their own');
    assert.ok(!/aqMenuBtn|aq-hint|menuHome|'dock'/.test(src));
    assert.match(src, /if \(glass && glass\.visible\) glass\.visible = false;/, 'the glass ball of the 3D world is never drawn');
    assert.ok(!/glass\.visible = (true|show)/.test(src));
});
test('what she does: food comes first, she sleeps at night unless you woke her, else swim and rest in turn', () => {
    assert.strictEqual(J.decide({ mode: 'wander', food: 2, night: true, holo: true }).mode, 'eat', 'there is no menu to wait in (30 Dec 2026)');
    assert.strictEqual(J.decide({ mode: 'sleep', food: 1, night: true }).mode, 'eat');
    assert.strictEqual(J.decide({ mode: 'rest', food: 0, night: true, woke: 0 }).mode, 'sleep');
    assert.strictEqual(J.decide({ mode: 'rest', food: 0, night: true, woke: 12 }).mode, 'wander');
    assert.strictEqual(J.decide({ mode: 'wander', food: 0 }).mode, 'rest');
    assert.strictEqual(J.decide({ mode: 'rest', food: 0 }).mode, 'wander');
    assert.ok(J.isNight(23) && J.isNight(3) && !J.isNight(6) && !J.isNight(14));
});
test('she turns smoothly towards where she swims and stays in her water', () => {
    let h = [0, 1, 0]; const to = [1, 0, 0];
    const one = J.steer(h, to, 0.1); assert.ok(one[0] > 0 && one[0] < 0.11 && Math.abs(Math.hypot(...one) - 1) < 1e-6, 'never a snap');
    for (let i = 0; i < 40; i++) h = J.steer(h, to, 0.1);
    assert.ok(h[0] > 0.999);
    const back = J.steer([0, 1, 0], [0, -1, 0], 0.2); assert.ok(isFinite(back[0]) && Math.abs(Math.hypot(...back) - 1) < 1e-6, 'a full turn-around still turns');
    const p = J.inBounds([9, 9, 9], 0.46); assert.ok(p[0] <= 0.46 && p[1] <= J.K.BOUNDS.y1 && p[2] <= J.K.BOUNDS.z1);
});
test('she swims in beats: a squeeze pushes her, the water slows her; wanting more means faster', () => {
    const run = want => { const s = { v: 0, ph: 0 }; let max = 0, pmax = 0; for (let i = 0; i < 600; i++) { const p = C.swimStep(s, 1 / 60, want); max = Math.max(max, s.v); pmax = Math.max(pmax, p); assert.ok(p >= 0 && p <= 1 && s.v >= 0 && s.v <= 3); } return { max, pmax, end: s.v }; };
    const calm = run(0.2), fast = run(0.9);
    assert.ok(fast.max > calm.max * 1.5); assert.ok(calm.pmax > 0.9);
});
test('six forms follow the level, colours follow the star sign', () => {
    assert.deepStrictEqual([1, 4, 5, 10, 15, 20, 24, 25].map(C.formFor), [0, 0, 1, 2, 3, 4, 4, 5]);
    assert.strictEqual(C.FORMS.length, 6);
    const a = C.palette('pisces').a, b = C.palette('leo').a; assert.ok(Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) > 0.2);
    /* 15 Dec 2026 (the owner: "why is it pink? ... Why is it not aligned with my star sign color?"): no sign is no longer the painted
       Pisces colours but a calm pearl of its own, pale and grey-white, never pink */
    const n = C.palette('').a, mx = Math.max(...n), mn = Math.min(...n);
    assert.notDeepStrictEqual(n, a, 'no sign = a calm pearl, not Pisces'); assert.ok(mx - mn < 0.08 && mn > 0.75, 'pale and nearly grey: ' + n);
    assert.deepStrictEqual(C.palette('nope'), C.palette(''), 'an unknown sign is the same pearl');
});
test('wiring: loaded after the companion files, cached offline, no XP, one companion, reduced motion untouched', () => {
    const ui = read('apple-ui.js'), sw = read('sw.js'), src = read('jelly-home.js');
    assert.ok(ui.includes("'companion.js','cell-jelly-3d.js','jelly-home.js'"));
    assert.ok(sw.includes('"cell-jelly-3d.js"') && sw.includes('"jelly-home.js"'));
    assert.ok(!/addXP|awardXP|S\.xp\b|LowiXP/.test(src), 'touching her never pays XP');
    assert.ok(src.includes("html.aq-on #spBubble .sp-creature,html.aq-on #spBubble svg.tmg-plant{opacity:0!important}"), 'the painted companion is hidden while the 3D one is there');
    assert.ok(src.includes(":not(.bw3-stage)"), 'hiding the menu never hides the 3D picture itself');
    assert.match(src, /const t = tourOn\(\); if \(t && !S\.play\) \{ S\.play = \{ p: \[0, 0\.36, 0\]/, '30 Dec 2026: while the tour runs she swims in the upper half, clear of its card');
    /* 10 Dec 2026: her home's touches are taught by the tour's last card now (GESTURES home-water-tap, home-water-hold; home-menu went with the menu, 30 Dec 2026), no longer excused in GESTURE_EXEMPT */
    { const TS = require('../tutorial-steps.js'); assert.ok(!TS.GESTURES.some(g => g.id === 'home-menu')); for (const id of ['home-water-tap', 'home-water-hold']) assert.ok(TS.GESTURES.some(g => g.id === id && g.src.includes('jelly-home.js')), id); /* changed 30 Dec 2026: the short tour does not teach them (nothing on her Home needs them), they stay listed with a reason */ for (const id of ['home-water-tap', 'home-water-hold']) assert.ok(TS.SHORT_SKIPS[id], id); assert.ok(TS.STEPS.find(x => x.id === 'hello').covers.includes('aquarium')); }
});
test('two quick taps on the water: one crumb (or one ride), at the last tap', () => {
    /* changed 30 Dec 2026: the menu around her (and her glass bubble) is gone (owner: "the bubble stuff ... shouldn't even be in the code anymore") */
    const src = read('jelly-home.js');
    assert.match(src, /clearTimeout\(crumbT\);   \/\* two quick taps on the water: one crumb, one ride \*\/\s*crumbT = setTimeout\(/);
    assert.match(src, /if \(!S\.on \|\| \(g2 && g2\.max > 1\)\) return;/, 'a second finger drops no crumb');
});
test('9 Dec: a long press pulls her into the ride from where she is', () => {
    const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'jelly-home.js'), 'utf8'), ride = require('fs').readFileSync(require('path').join(__dirname, '..', 'stream-ride.js'), 'utf8');
    assert.strictEqual(J.K.HOLO_MS, undefined, '30 Dec 2026: Home opens with her in her water, nothing around her');
    assert.match(src, /else \{ layer\(\); fromPoster\(\); \}/);
    assert.ok(J.K.HOLD_MS >= 450 && J.K.HOLD_MS <= 700);
    assert.match(src, /took = !!\(W\.LowiStreamRide && LowiStreamRide\.tap\(rideFrom\(vw\)\)\)/, '10 Dec: the stream takes her right where she is');
    assert.match(src, /function rideFrom\(vw\) \{[\s\S]{0,700}?return \{ x: q\[0\], y: q\[1\], h: px \/ \(0\.75 \* Math\.sqrt\(S\.jelly\.height\)\) \}; \}/, 'her place on the screen and the height the ride must draw her');
    assert.match(src, /if \(dn !== d \|\| !S\.on \|\| \(g2 && g2\.max > 1\)\) return; S\.petT = 0;/, 'a long press goes straight to the pull (30 Dec 2026: no menu to step aside)');
    /* 27 Dec 2026: the start itself is tapNow(at, fly), unchanged; tap(at) around it waits
       and speaks when a start cannot happen at once (tests/race-live-20261227.test.cjs). Before: function tap(at, fly) */
    assert.match(ride, /function tapNow\(at, fly\)/); assert.match(ride, /\nfunction tap\(at\) \{/);
});
test('9 Dec: the stream ride draws the same 3D body as Home, in place of its painted sprite', () => {
    const fs = require('fs'), path = require('path'), src = fs.readFileSync(path.join(__dirname, '..', 'jelly-home.js'), 'utf8'), ride = fs.readFileSync(path.join(__dirname, '..', 'stream-ride.js'), 'utf8');
    assert.match(src, /W\.LowiRideBody = rideBody/);
    assert.match(src, /sp\.material\.colorWrite = false/, 'the painted sprite keeps its place and touch area but is not drawn: never two companions');
    const call = ride.indexOf('W.LowiRideBody'), draw = ride.indexOf('R3.render(SCJ, CAM); R3.autoClear = true;\n}');
    assert.ok(call > 0 && draw > call && draw - call < 400, 'placed just before her layer is drawn, every frame');
    assert.match(ride.slice(call - 20, draw), /try \{/, 'a fault in the body never stops the ride');
});
test('9 Dec: she lives in the world, not on the glass: turning the view moves her across the screen, and back again', () => {
    const t = 0.7, a = J.turnPoint([0, 0, 0], 0.2, 0, t, t, 0);
    assert.ok(a.p[0] < -0.25 && a.over === 0, 'you look right: she slides left');
    const b = J.turnPoint(a.p, -0.2, 0, t, t, a.over); assert.ok(Math.abs(b.p[0]) < 1e-9, 'look back: she is where she was');
    const up = J.turnPoint([0, 0, 0], 0, 0.2, t, t, 0); assert.ok(up.p[1] < -0.25, 'you look up: she slides down');
    /* far round she waits at the edge and what is left is remembered, so a full turn brings her back */
    const far = J.turnPoint([0, 0, 0], 3, 0, t, t, 0); assert.ok(far.over !== 0 && !J.inView(far.p, 0.46));
    const home = J.turnPoint(far.p, -3, 0, t, t, far.over); assert.ok(Math.abs(home.p[0]) < 1e-6 && Math.abs(home.over) < 1e-9);
    /* zooming the home out brings a point nearer the middle */
    assert.ok(Math.abs(J.turnPoint([0.4, 0, 0], 0, 0, 0.7, 1.1, 0).p[0]) < 0.4);
    assert.ok(J.inView([0, 0, 0], 0.46)); assert.ok(!J.inView([2, 0, 0], 0.46)); assert.ok(!J.inView([0, 3, 0], 0.46));
});
test('9 Dec: a touch knows where it points in his home: near water, far water, the open galaxy', () => {
    const v = { yaw: 0.4, pitch: -0.1, tanX: 0.32, tanY: 0.7 };
    for (const [nx, ny] of [[0, 0], [0.5, -0.6], [-0.8, 0.3]]) { const d = J.tapDir(nx, ny, v), p = J.dirPoint(d.lon, d.lat, v, 0.46); assert.ok(p && Math.abs(p[0] - nx * 0.46) < 1e-6 && Math.abs(p[1] - ny) < 1e-6, 'there and back'); }
    assert.strictEqual(J.dirPoint(180, 0, { yaw: 0, pitch: 0, tanX: 0.3, tanY: 0.7 }, 0.46), null, 'behind you');
    assert.ok(J.tapDepth(-30) < J.tapDepth(-8) && J.tapDepth(-8) < J.tapDepth(-3), 'further up the water is further away');
    assert.strictEqual(J.tapDepth(5), J.K.FAR_Z); assert.ok(J.tapDepth(-60) >= J.K.BOUNDS.z0);
    assert.strictEqual(J.farScale(0), 1); assert.ok(J.farScale(J.K.FAR_Z) < 0.5 && J.farScale(J.K.FAR_Z) > 0.25, 'far away she is small, never a dot');
});
test('9 Dec: on his home a pinch zooms the home itself and two taps never open the old galaxy view', () => {
    const fs = require('fs'), path = require('path'), R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
    const hs = R('home-stream.js'), bw = R('body-world-3d.js'), jh = R('jelly-home.js'), ride = R('stream-ride.js');
    assert.match(hs, /function zoom\(f\) \{ if \(!wants\(\)[^\n]*HZ = clamp\(HZ \/ f, HZ_MIN, HZ_MAX\); return true; \}/);
    assert.match(hs, /\* z \* HZ;/); assert.match(hs, /release, zoom, homeZoom/);
    assert.match(bw, /if \(!\(hz && hz\.zoom && hz\.zoom\(pf\)\)\) world\.zoom\(pf,/, 'pinch');
    assert.match(bw, /if \(!\(hz && hz\.zoom && hz\.zoom\(wf\)\)\) world\.zoom\(wf,/, 'wheel');
    assert.match(bw, /onDouble: \(x, y\) => \{[^\n]*hs\.wants\(\)\) return;[^\n]*toggleZoom\(\)/, 'double tap');
    /* the galaxy tap and the stream: she is pulled far, then the ride begins from where she is, at her size */
    /* 13 Dec 2026 (Emmanuel: "When I tap the world, the companion flies not through the stream, it flies off"): a touch on the open sky
       starts the game the way every start from Home does, the launch into the stream; she no longer flies out free from Home */
    assert.match(jh, /took = !!\(W\.LowiStreamRide && LowiStreamRide\.tap\(rideFrom\(vw\)\)\); \} catch \(x\) \{ \}\n\s+if \(!took\) S\.pull = \{ p: \[p\[0\], p\[1\], K\.FAR_Z\], t: 0, far: true \}/, 'the open sky launches her into the stream; the far pull only where the game cannot run');
    assert.ok(!/LowiStreamRide\.fly\(/.test(jh), 'Home never asks for free flight');
    assert.match(jh, /dirPoint\(K\.ARCH\[0\], K\.ARCH\[1\], hv, vw\.asp\)/);
    assert.match(jh, /LowiStreamRide\.tap\(rideFrom\(vw\)\)/);
    assert.match(ride, /h: okAt && at\.h > 8 \? at\.h :/);
    /* his home stands in the game world, and flying free back into it is the way Home; then the menu shows again */
    /* 10 Dec: no stand-in any more: his real home stays in the game's world the whole ride, and flying back in through its arch is the way Home */
    assert.doesNotMatch(ride, /makeHomeOutside|homeX|HXC/); assert.doesNotMatch(ride, /function portal\(\) \{[^}]*homeG\.visible = false/);
    assert.match(ride, /const inHome = p => Math\.abs\(p\.x\) < 9 && p\.y > -1 && p\.y < 15 && p\.z < -3 && p\.z > -\(PIC\.za - 6\);/);
    assert.match(ride, /if \(G\.out && !G\.leaving && inHome\(G\.fp\)\) \{ hooks\.exit\(\); return; \}/);
    assert.match(jh, /if \(S\.riding && !riding\) S\.hv = null;/);   /* 30 Dec 2026: back from the ride no menu comes up, only the view starts fresh */
});
