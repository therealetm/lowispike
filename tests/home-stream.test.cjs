'use strict';
/* Dec 6 2026 (Emmanuel: "Okay, I like it. You can now update my app, my actual app"). Home is his stream, alive. Dec 7 2026 (Emmanuel:
   "Can't you use code or something else to just recreate the environment so that the quality is just perfect? ... Maybe recreate the
   whole thing in 3D", and "I should be able to swipe, to tilt to the left, to the right, to see what's on the other side"): his
   painting rebuilt as a real place (tools/home3d, path traced in Blender) and seen from beside Misty the whole way round, as a
   panorama with its depth. home-stream.js draws it into the 3D world's own scene; the scene itself stays picture-free and is only
   told how much of it is covered (setCover). Pinching out uncovers the bloodstream, its places and the galaxy exactly as before. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const sc = read('body-world-3d-scene.js'), bw = read('body-world-3d.js'), hs = read('home-stream.js');
const PANO = ['home-front.webp', 'home-front-aux.webp', 'home-round.webp', 'home-round-aux.webp'];
/* a WebP's own size, from its header (lossy, lossless or extended) */
function webpSize(f) {
    const b = fs.readFileSync(path.join(root, 'home-stream', f));
    assert.ok(b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP', f + ' is a WebP');
    const k = b.toString('latin1', 12, 16);
    if (k === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
    if (k === 'VP8L') { const v = b.readUInt32LE(21); return [1 + (v & 0x3fff), 1 + ((v >> 14) & 0x3fff)]; }
    if (k === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
    return [0, 0];
}

test('the scene draws no picture: it only hears how much is covered, hides the solid cells under it and never taps a hidden place', () => {
    assert.match(sc, /function setCover\(k\) \{ coverK = Math\.max\(0, Math\.min\(1, \+k \|\| 0\)\); \}/);
    assert.match(sc, /cosmosStep\(t, dt\);\n        coverStep\(\);\n    \}/, 'applied every step, after everything else set its look');
    assert.match(sc, /const whole = coverK > 0\.998; rbc\.visible = plat\.visible = !whole; wbcs\.forEach\(m => \{ m\.visible = !whole; \}\);/);
    assert.match(sc, /const f = 1 - coverK; shaftMat\.opacity \*= f; pMat\.opacity \*= f;/, 'glow drawn after the picture fades with it');
    assert.match(sc, /const hit = coverK < 0\.5 \? ray\.intersectObjects\(hitMeshes, false\)\[0\] : null;/);
    assert.match(sc, /setMode, setCover, coverLook: \(\) => \+coverK\.toFixed\(3\),/, 'exported');
    assert.match(bw, /api\.setCover = k => \{ if \(world && world\.setCover\) world\.setCover\(k\); \};/);
    assert.match(bw, /api\.coverLook = \(\) =>/);
});

test('his water flows forward along his stream, away from you into the arch, only where his water is, in one full-screen quad of the same WebGL', () => {
    assert.ok(hs.includes("'float sxs(float y){ return (.9 * sin(.17 * y + .3) + .4 * sin(.43 * y - .9)) * (1. - smoothstep(22., 34., y)); }',"), 'the middle of his stream, as it was built (home3d.py sx)');
    assert.ok(hs.includes("vec3 fd = normalize(vec3(sxs(yb + .5) - sxs(yb - .5), 0., -1.))"), 'it runs along the stream\'s own curve, away from you');
    assert.ok(hs.includes("float dy = min(d.y, -.01); vec3 P = d * (uEye / -dy);"), 'each point of the water found on its plane, under the eye');
    assert.ok(hs.includes("vec3 c = mix(panoC(ll(normalize(P - fd * sp * f0 + o))).rgb, panoC(ll(normalize(P - fd * sp * f1 + o))).rgb, fw);") && hs.includes('fw = abs(1. - 2. * f0)'), 'two crossfaded phases: it runs on, never stretching');
    assert.ok(hs.includes("wa *= step(d.y, -.01); if (wa < .01) return c0;"), 'only his water moves (the stones, trunks and veins stay still)');
    assert.ok(hs.includes("sp = clamp(rho * .06, .05, 2.5) * uFlow"), 'in metres on the water: near and far run alike');
    assert.ok(hs.includes("mesh.renderOrder = -50") && hs.includes('depthTest: false, depthWrite: false'), 'under every glass bubble and Misty');
    assert.ok(!/getContext|createElement\(['"]canvas/.test(hs), 'no second canvas or WebGL context');
    assert.ok(hs.includes("const calm = calmLv();") && hs.includes("if (calm < 2) T = (T + d) % LOOP;") && hs.includes('U.uDrop.value = still ? 0 : 1; U.uFlow.value = still ? 0 : 1;'), 'Calm 2+ stops the water, the lights and the drops');
    for (const c of ['wh-away', 'bwr-in', 'bwr-warping', 'mf-on', 'wh-padfly', 'mf-galaxy']) assert.ok(hs.includes("c.contains('" + c + "')"), 'not drawn: ' + c);
});

test('it loads once, after the world modules; its panorama is cached for offline when used, its ripple ahead, and all of it kept small', () => {
    const html = read('index.html');
    const tags = html.match(/<script src="home-stream\.js\?v=[0-9-]+"><\/script>/g) || [];
    assert.strictEqual(tags.length, 1);
    assert.ok(html.indexOf('<script src="living-bubbles.js?v=') < html.indexOf('<script src="home-stream.js?v='));
    const sw = read('sw.js'), on = sw.match(/const ON_USE = \[[^\]]*\]/)[0], st = sw.match(/const STATIC = \[[^\]]*\]/)[0];
    assert.ok(sw.includes('"home-stream.js"') && st.includes('"home-stream/ripple.webp"'), 'the code and its small ripple ahead');
    let total = 0;
    for (const f of PANO.concat(['home-still.webp'])) {
        assert.ok(on.includes('"home-stream/' + f + '"'), 'cached on use: ' + f);
        assert.ok(!st.includes('"home-stream/' + f + '"'), 'never downloaded twice (Home asks for it at once): ' + f);
        const n = fs.statSync(path.join(root, 'home-stream', f)).size; total += n;
        assert.ok(n > 10000, f + ' is a real file');
    }
    assert.ok(total < 1900 * 1024, 'the panorama and its still picture under 1.9 MB: ' + total);
    assert.ok(sw.includes('|| ON_USE.some(s => url.pathname.endsWith("/" + s))'), 'the fetch handler keeps them');
    for (const f of ['mask.webp', 'mask-wide.webp', 'flow.webp', 'flow-wide.webp', 'depth-wide.webp']) {
        assert.ok(!fs.existsSync(path.join(root, 'home-stream', f)), 'the flat picture\'s maps are gone: ' + f);
        assert.ok(!sw.includes('home-stream/' + f), 'and not cached: ' + f);
    }
});

/* a small fake world: the real home-stream.js runs against it, frame by frame */
function run(o = {}) {
    let now = 0, cover = -1;
    const frames = [], cls = new Set(), asked = [], scr = { w: o.w || 390, h: o.h || 844 };
    class Img { constructor() { this.complete = false; this.naturalWidth = 0; } set src(v) { this._src = v; asked.push(v); const bad = o.bad && o.bad.test(v); Promise.resolve().then(() => { if (bad) { if (this.onerror) this.onerror(); return; } this.complete = true; this.naturalWidth = 8; if (this.onload) this.onload(); }); } }
    class V2 { constructor(x = 0, y = 0) { this.x = x; this.y = y; } set(x, y) { this.x = x; this.y = y; return this; } }
    class V3 { constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; } set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } }
    class V4 { constructor(x = 0, y = 0, z = 0, w = 0) { this.x = x; this.y = y; this.z = z; this.w = w; } }
    class M3 { constructor() { this.e = [1, 0, 0, 0, 1, 0, 0, 0, 1]; } set(...a) { this.e = a; return this; } }
    const THREE = {
        SRGBColorSpace: 'srgb', NoColorSpace: '', MirroredRepeatWrapping: 1002, LinearFilter: 1006,
        Texture: class { constructor(im) { this.image = im; this.needsUpdate = false; } },
        ShaderMaterial: class { constructor(o) { Object.assign(this, o); } },
        PlaneGeometry: class { }, Vector2: V2, Vector3: V3, Vector4: V4, Matrix3: M3,
        Mesh: class { constructor(g, m) { this.geometry = g; this.material = m; this.visible = true; this.parent = null; } }
    };
    const scene = { kids: [], add(m) { m.parent = this; this.kids.push(m); }, remove(m) { m.parent = null; this.kids = this.kids.filter(x => x !== m); } };
    const rig = { mode: 'home', dist: 13.94, homeRest: 13.94, homeDist: 9.96, yaw: 0, gy: 0 };
    const renderer = { getSize(v) { v.x = scr.w; v.y = scr.h; return v; } };
    if (o.maxTex) renderer.capabilities = { maxTextureSize: o.maxTex };
    const api = { ready: true, THREE, scene, rig, onFrame(fn) { frames.push(fn); return () => {}; }, renderer, setCover(k) { cover = k; } };
    const ls = {}, win = { LowiWorld3D: api, innerWidth: scr.w, innerHeight: scr.h, DeviceOrientationEvent: function () { },
        addEventListener(t, f) { (ls[t] = ls[t] || []).push(f); }, removeEventListener(t, f) { ls[t] = (ls[t] || []).filter(x => x !== f); } };
    if (o.calm) win.LowiGalaxyStill = { level: () => o.calm };
    const orient = (beta, gamma) => (ls.deviceorientation || []).forEach(f => f({ alpha: 0, beta, gamma }));
    const ctx = { window: win, document: { documentElement: { classList: { contains: c => cls.has(c) } } }, Image: Img, performance: { now: () => now }, Math };
    vm.runInNewContext(hs, ctx);
    const tick = (n, dt = 1 / 30) => { for (let i = 0; i < n; i++) { now += dt * 1000; frames.forEach(fn => fn(dt, now)); } };
    return { win, rig, cls, scene, tick, scr, asked, orient, ls, cover: () => cover, look: () => win.LowiHomeStream.look(), hs: () => win.LowiHomeStream, U: () => scene.kids[0].material.uniforms, wait: ms => { now += ms; } };
}
const flush = () => new Promise(r => setTimeout(r, 0));

test('Home opens on his home at once, a pinch out fades it to the bloodstream and back, and it is never over a place or the galaxy', async () => {
    const w = run();
    assert.strictEqual(w.scene.kids.length, 1, 'one quad in the world\'s scene');
    w.tick(1); assert.strictEqual(w.look().on, false, 'nothing before the art is there');
    await flush();
    w.tick(1);
    assert.deepStrictEqual([w.look().on, w.look().k, w.look().loaded, w.cover()], [true, 1, 5, 1], 'whole at once, no fade-in (its four pictures and the ripples)');
    w.rig.dist = 13.94 * 2.2; w.tick(60);
    assert.deepStrictEqual([w.look().on, w.cover()], [false, 0], 'pinched out: the bloodstream, its places and the galaxy are back');
    w.rig.dist = 13.94; w.tick(60);
    assert.strictEqual(w.cover(), 1, 'back home: his stream again');
    for (const c of ['wh-away', 'bwr-warping', 'mf-on', 'mf-galaxy']) {
        w.cls.add(c); w.tick(60); assert.strictEqual(w.cover(), 0, c);
        w.cls.delete(c); w.tick(60); assert.strictEqual(w.cover(), 1, 'after ' + c);
    }
    w.rig.mode = 'full'; w.tick(60); assert.strictEqual(w.cover(), 0, 'only Home\'s own view');
    const t0 = w.look().t; w.rig.mode = 'home'; w.tick(30); assert.ok(w.look().t > t0, 'the water runs');
});

test('one panorama on every screen, phone or iPad, upright or on its side, fitted to it; one that cannot load, or a graphics card too small for it, leaves the bloodstream world', async () => {
    const ph = run(); await flush(); ph.tick(1);
    assert.deepStrictEqual(ph.asked.filter(u => /home-(front|round)/.test(u)).sort(), PANO.map(f => 'home-stream/' + f).sort(), 'its four pictures, asked for at once');
    assert.ok(!ph.asked.some(u => /stream\.jpg|stream-wide|home-still/.test(u)), 'never a flat picture (the still one is only CSS, without the 3D world)');
    assert.deepStrictEqual([ph.look().set, ph.look().on, ph.look().depth], ['pano', true, 1]);
    const rest = ph.hs().rest, deg = Math.PI / 180;
    const p = rest(390, 844), l = rest(844, 390), pad = rest(1180, 820);
    assert.ok(Math.abs(Math.atan(p.tanY) / deg - 35) < 1e-9 && p.pitch === -5 * deg, 'a phone: 70 degrees top to bottom, a little down (the stream below, the arch above her)');
    assert.ok(Math.abs(Math.atan(l.tanX) / deg - 41) < 1e-9 && l.pitch === -2 * deg && l.tanY < l.tanX, 'on its side: 82 across, nearly level');
    assert.ok(Math.abs(pad.tanX / pad.tanY - 1180 / 820) < 1e-9, 'never stretched');
    const U = ph.U();
    assert.strictEqual(U.uBand.value.x, -80 * deg, 'the sharp band\'s place, in radians');
    assert.deepStrictEqual([U.tF.value.colorSpace, U.tFA.value.colorSpace, U.tR.value.minFilter, U.tF.value.generateMipmaps], ['srgb', '', 1006, false], 'colour in sRGB, its passes as data; no smaller copies (it is only ever seen about its own size or larger)');
    const off = run({ bad: /home-front\.webp/ }); await flush(); off.tick(1); await flush(); off.tick(5);
    assert.deepStrictEqual([off.look().on, off.cover(), off.hs().pano()], [false, 0, null], 'a picture that cannot load: the bloodstream world, as before there was one');
    const small = run({ maxTex: 2048 }); await flush(); small.tick(5);
    assert.deepStrictEqual([small.look().on, small.cover()], [false, 0], 'a graphics card that cannot hold its 3840 pixels: the same');
});

/* 7 Dec 2026 (Emmanuel: "the tilt is not perfect. Try tilting it multiple times, to the left or the right, and then fix it until the tilt
   is perfect ... I should be able to swipe, to tilt to the left, to the right, to see what's on the other side") */
test('the tilt reads gravity only: tipped left is left in every pose, upright and lying down never jump, landscape turns with the screen', () => {
    const t = run().hs().devTilt, deg = Math.PI / 180;
    assert.strictEqual(t(0, NaN, 0), null, 'no reading, no tilt');
    const rest = t(0, 60, 0), l = t(0, 60, -20), r = t(0, 60, 20);
    assert.ok(Math.abs(rest.h) < 1e-9 && Math.abs(rest.v - 60 * deg) < 1e-9, 'held at 60 degrees: level, leaning 60');
    assert.ok(l.h > 0.3 && l.h < 0.4 && r.h < -0.3 && r.h > -0.4, 'its left edge down: tipped left, as much as it turned (' + l.h.toFixed(3) + ')');
    assert.ok(Math.abs(t(123, 60, -20).h - l.h) < 1e-12, 'the compass (alpha) never moves it: nothing drifts');
    assert.ok(t(0, 0, -20).h > 0.3, 'lying flat: the same');
    for (const b of [88, 89.9, 90, 90.1, 92]) { const v = t(0, b, 0); assert.ok(isFinite(v.h) && isFinite(v.v) && Math.abs(v.h) < 1e-9, 'upright (' + b + '): no jump'); }
    assert.ok(Math.abs(t(0, 89, 0).v - t(0, 91, 0).v) < 3 * deg, 'leaning past upright: smooth');
    assert.ok(t(0, 20, 0, 90).h < -0.3 && Math.abs(t(0, 0, 20, 90).h) < 1e-9, 'in landscape the screen\'s left is what counts');
});

test('tipping the phone looks round his home, the same every time, and comes back ahead held still; the ride starts from there', async () => {
    const ph = run(); await flush(); ph.tick(1);
    const U = ph.U(), hold = (b, g, n) => { for (let i = 0; i < n; i++) { ph.orient(b, g); ph.tick(1); } };
    hold(60, 0, 30); assert.ok(Math.abs(ph.look().yaw) < 0.005 && ph.look().tilt === 'on', 'held still: ahead');
    for (let k = 0; k < 3; k++) {
        hold(60, -20, 30); assert.ok(ph.look().yaw < -0.2, 'tipped left: it looks left (' + ph.look().yaw + ')');
        hold(60, 20, 30); assert.ok(ph.look().yaw > 0.2, 'tipped right: it looks right (' + ph.look().yaw + ')');
    }
    assert.ok(U.uF.value.x > 0.2, 'the view turns with it');
    hold(60, -20, 30); assert.ok(ph.look().par[0] < -0.02, 'and leans that way a little: the near stones pass over the far ones (' + ph.look().par[0] + ')');
    hold(60, 0, 60); assert.ok(Math.abs(ph.look().yaw) < 0.03, 'back level: ahead');
    hold(60, -20, 30); const y0 = ph.look().yaw; hold(60, -20, 30 * 20);
    assert.ok(Math.abs(ph.look().yaw) < Math.abs(y0) * 0.2, 'held still tipped: it comes back ahead by itself (' + y0 + ' -> ' + ph.look().yaw + ')');
    hold(60, 0, 30 * 20); hold(60, 20, 30);
    assert.strictEqual(ph.hs().center(), 400, 'a tap to ride: it needs a moment to glide back');
    ph.tick(12);
    assert.ok(Math.abs(ph.look().yaw) < 0.01, 'ahead within that moment (' + ph.look().yaw + ')');
    ph.cls.add('lr-on'); hold(60, 20, 90);
    assert.ok(Math.abs(ph.look().yaw) < 0.001, 'and it stays there while she rides');
    ph.cls.delete('lr-on'); hold(60, 20, 30); hold(60, -20, 30);
    assert.ok(ph.look().yaw < -0.2, 'back home: it follows the phone again');
    const calm = run({ calm: 2 }); await flush(); calm.tick(1);
    for (let i = 0; i < 30; i++) { calm.orient(60, -30); calm.tick(1); }
    const CU = calm.U();
    assert.deepStrictEqual([calm.look().yaw, (calm.ls.deviceorientation || []).length, CU.uDrop.value, CU.uFlow.value, calm.look().par[2]], [0, 0, 0, 0, 0], 'Calm 2+: no tilt (not even listened to), no drops, the water still, no breath');
});

test('a swipe looks all the way round, and up and down to a soft stop, with a fling that glides on; a bubble or the galaxy never', async () => {
    const ph = run(); await flush(); ph.tick(2);
    const H = ph.hs(), f = 844 / 2 / Math.tan(35 * Math.PI / 180);
    assert.strictEqual(H.wants(), true, 'Home shows his home: a swipe is his');
    for (let i = 0; i < 10; i++) { H.drag(-20, 0); ph.tick(1); }
    assert.ok(Math.abs(ph.look().look - 200 / f) < 0.01, 'it follows the finger: dragged left, it turns right (' + ph.look().look + ')');
    for (let i = 0; i < 40; i++) { H.drag(-f * Math.PI / 40, 0); ph.tick(1); }
    assert.ok(Math.abs(Math.abs(ph.look().look) - Math.PI + 200 / f) < 0.02, 'half way round: behind you (' + ph.look().look + ')');
    for (let i = 0; i < 40; i++) { H.drag(-f * Math.PI / 40, 0); ph.tick(1); }
    assert.ok(Math.abs(ph.look().look - 200 / f) < 0.02, 'all the way round, and on (' + ph.look().look + ')');
    H.release(-25, 0); ph.tick(4); const a = ph.look().look; ph.tick(20);
    assert.ok(ph.look().look > a + 0.02, 'let go moving: it glides on');
    ph.tick(300); const b = ph.look().look; ph.tick(30);
    assert.ok(Math.abs(ph.look().look - b) < 0.005, 'and slows to a stop');
    for (let i = 0; i < 40; i++) { H.drag(0, 30); ph.tick(1); }
    const up = ph.look().pitch;
    assert.ok(up > 45 * Math.PI / 180 && up < 60 * Math.PI / 180, 'pulled up past the top: it gives a little (' + up + ')');
    H.release(0, 0); ph.tick(60);
    assert.ok(Math.abs(ph.look().pitch - 45 * Math.PI / 180) < 0.01, 'and springs back to it (' + ph.look().pitch + ')');
    for (let i = 0; i < 60; i++) { H.drag(0, -30); ph.tick(1); } H.release(0, 0); ph.tick(60);
    assert.ok(Math.abs(ph.look().pitch + 50 * Math.PI / 180) < 0.01, 'down to 50 degrees below the horizon, no further (' + ph.look().pitch + ')');
    ph.cls.add('wh-away'); ph.tick(60);
    assert.strictEqual(H.wants(), false, 'away in a place: the world takes the swipe');
    ph.cls.delete('wh-away'); ph.tick(1);
    /* 13 Dec 2026 (Emmanuel: "You go to the home screen, it should look like an aquarium, like nothing changed. It was chilling the whole
       time as you were gone."): back on Home it looks where it looked; only the very first look is ahead, and the ride looks ahead
       itself on its way home (stream-ride.js homeEye: ahead()) */
    const was = ph.look().look; assert.ok(Math.abs(was) > 0.01, 'it had been turned');
    ph.cls.add('wh-away'); ph.tick(60); ph.cls.delete('wh-away'); ph.tick(1);
    assert.strictEqual(ph.look().look, was, 'back on Home: as it was');
    ph.tick(2); for (let i = 0; i < 5; i++) { H.drag(-40, 0); ph.tick(1); } H.release(0, 0);
    const was2 = ph.look().look; ph.wait(5000); ph.tick(1);
    assert.ok(Math.abs(ph.look().look - was2) < 0.05 && Math.abs(was2) > 0.01, 'back after no frames for a while (another tab or app): as it was (' + ph.look().look + ')');
    H.ahead(); ph.tick(1); assert.deepStrictEqual([ph.look().look, ph.look().lookUp], [0, 0], 'the ride on its way home: ahead again');
    assert.ok(bw.includes("if (hsDrag === null) { const h = HS(); hsDrag = !!(h && h.wants()); }") && bw.includes('if (hsDrag) { const h = HS(); if (h) h.drag(dx, dy); } else world.drag(dx, dy);'), 'body-world-3d.js hands a Home swipe over, decided once per swipe');
    assert.ok(bw.includes('if (hsDrag) { const h = HS(), fling = e.timeStamp - lastT < 90; try { if (h) h.release(fling ? vx : 0, fling ? vy : 0); } catch (err) { } }'), 'every swipe ends with a release, flung round and up or down (only if the finger was still moving)');
    assert.ok(hs.includes("touchPic = !!(c && e.touches && e.touches.length === 1 && e.target === c && wants());") && hs.includes("D.addEventListener('touchend', () => { if (touchPic) { touchPic = false; tiltAsk(); } }"), 'an iPhone asks for motion on a touch of the picture itself, never on a bubble');
    assert.ok(hs.includes("const was = said(); if (was === 'no2') return;") && hs.includes("say(TL.ok ? 'yes' : was === 'no' ? 'no2' : 'no');"), 'after two no answers it is never asked again');
});

test('his home has depth: each ray finds the first thing it passes behind, the galaxy farthest of all; it breathes; drops float off his water', () => {
    assert.ok(hs.includes("'float panoD(float b){ return b > .998 ? 1e4 : .5 * exp(b * 5.7262); }',"), 'how far, from its log depth pass (0.5 m to 150 m); the galaxy farthest');
    assert.ok(hs.includes("'    for (int i = 1; i <= 10; i++) {',") && hs.includes("float t = 1. / max(1.6667 * (1. - float(i) * .1), .0025); vec3 p = uEo + dir * t;"), 'followed from near to far in even steps of nearness');
    assert.ok(hs.includes("if (f >= 0.) { hd = normalize(mix(pp, p, fp / min(fp - f, -1e-4))); hit = true; break; }") && hs.includes('if (!hit) hd = normalize(uEo + dir * 400.);'), 'to the first place it passes behind what the panorama saw there');
    assert.ok(hs.includes('const ex = still ? 0 : 0.07 * clamp(ty / 0.6, -1, 1), ey = still ? 0 : 0.03 * clamp(tp / 0.4, -1, 1), ez = still ? 0 : 0.035 * Math.sin(T * 0.35);'), 'a look to the side leans you that way, a slow breath in and out');
    assert.ok(hs.includes("if (rho < 1.3 || panoA(ll(normalize(base))).r < .6) continue;") && hs.includes("life = 6.5 + 5. * r2"), 'drops only from his water, slow (6.5 to 11.5 s a hop), never at your feet');
    for (const f of ['home-front-aux.webp', 'home-round-aux.webp']) assert.ok(fs.statSync(path.join(root, 'home-stream', f)).size < 300 * 1024, f + ' is small');
    const H = run().hs(), d = H.skyDir({ psi: 0 }, [0, 0]), a = H.skyDir({ psi: 0 }, H.PANO.arch);
    assert.ok(Math.abs(d[0]) < 1e-9 && Math.abs(d[1]) < 1e-9 && d[2] < -0.999, 'ahead along his stream is straight ahead');
    assert.ok(Math.abs(a[1] - Math.sin(12 * Math.PI / 180)) < 1e-9, 'the arch a little above it');
    assert.ok(sc.includes('function skyAim(dir)') && sc.includes('sky: skyDraw, skyAim, skyWorlds,') && bw.includes('api.skyAim = dir =>'), 'the deep sky\'s brightest galaxy is turned into the arch');
    assert.ok(sc.includes('C.sky.set(1, false);'), 'his openings are part of his home: in colour, Dark mode too');
});

test('the ride draws Home\'s own panorama with Home\'s own look, one copy on the GPU, never freed by the ride, and waits for Home to glide ahead', () => {
    const sr = read('stream-ride.js');
    assert.ok(sr.includes("function homePano() { try { const h = W.LowiHomeStream, p = h && h.pano ? h.pano() : null, t = p && p.tex; return t && t.front && t.frontAux && t.round && t.roundAux && p.glsl && p.rest ? p : null; } catch (e) { return null; } }"), 'Home\'s pictures, once whole');
    assert.ok(sr.includes("const PFS = SET.glsl + '\\nuniform float fade, ex, outK; uniform vec3 hc; varying vec3 vW;\\n' + POOL +") && sr.includes('vec4 lk = panoLook(d, dist, wat);'), 'the same look along each ray from the eye: the tap on her changes nothing');
    assert.ok(sr.includes('uniforms: { tF: { value: SET.tex.front }, tFA: { value: SET.tex.frontAux }, tR: { value: SET.tex.round }, tRA: { value: SET.tex.roundAux },'), 'Home\'s own textures');
    assert.ok(!/TEX\.push\(SET|SET\.tex\.[a-zA-Z]+\.dispose/.test(sr), 'and the ride never disposes them');
    assert.ok(sr.includes("const S = homePano(), okAt = !!(at && isFinite(at.x) && isFinite(at.y)); if (!S || (!okAt && (!r || r.width < 4 || r.height < 4))) return false;") && /* 27 Dec 2026: the ride's pictures get START.wait ms (a request that never answered kept the start "busy" for good, with no way to try again). Before: Promise.all([prepare(), new Promise(res => setTimeout(res, mid))]) */ sr.includes('Promise.all([Promise.race([prepare(), new Promise(res => setTimeout(() => res(false), START.wait))]), new Promise(res => setTimeout(res, mid))]).then(([ok]) => {'), 'the ride starts once Home looks ahead');
    assert.ok(sr.includes('if (R && (R.R3 !== l.renderer || R.src !== S.tex.front))'), 'Home made its pictures again: the ride is made again');
    assert.ok(hs.includes("const tex = name => (P.tex && whole() && P.img[name] && P.img[name].naturalWidth ? P.tex[name] || null : null);") && hs.includes('const pano = () => (whole() && P.tex ?'), 'Home hands them over only whole');
    assert.ok(hs.includes("const held = () => performance.now() < holdTo || H.classList.contains('lr-on') || H.classList.contains('lr-wait');"), 'held ahead while the ride gets ready and runs');
});

test('the panorama is sharp yet small enough: a 3840 band in front at 24 pixels a degree, the whole sphere softer, and still behind Home without the 3D world', () => {
    assert.deepStrictEqual(webpSize('home-front.webp'), [3840, 2832], 'the band in front: 160 x 118 degrees at 24 pixels a degree, under every phone\'s texture limit (4096)');
    assert.deepStrictEqual(webpSize('home-round.webp'), [3072, 1536], 'the whole sphere');
    assert.deepStrictEqual(webpSize('home-front-aux.webp'), [1920, 1416], 'its passes at half size');
    assert.deepStrictEqual(webpSize('home-round-aux.webp'), [1024, 512]);
    assert.ok(hs.includes("band: [-80, 80, -62, 56], px: [3840, 2832], eye: 1.6, arch: [0, 12], exp: 1.06 };"), 'the band, its size and the eye as packed (tools/home3d/pack.py)');
    assert.match(read('body-world-3d.css'), /html\.spirit-app\.bw3-off body #tab-home#tab-home#tab-home \{\n    background: #04080f url\(home-stream\/home-still\.webp\) center 45% \/ cover no-repeat;/);
    const [w, h] = webpSize('home-still.webp');
    assert.ok(w >= 1920 && w > h, 'the still picture is his home ahead, wide enough for an iPad on its side: ' + w + 'x' + h);
});

test('10 Dec: in the launch only the camera moves: from Home\'s own view of that frame it flies after her down his stream and out through the arch, no flash, no cut', () => {
    const sr = read('stream-ride.js'), i = sr.indexOf("  if (G.mode === 'launch') {"), seg = sr.slice(i, sr.indexOf("  if (viewAsk && (G.mode === 'view'", i));
    const body = (src, name) => { const a = src.indexOf('\nfunction ' + name + '('); let d = 0; for (let k = src.indexOf('{', a); k > 0 && k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}' && --d === 0) return src.slice(a, k + 1); } return ''; };
    assert.ok(i > 0);
    assert.ok(body(sr, 'launch').includes('G.hp = CAM.position.clone(); G.hq = CAM.quaternion.clone(); G.fov0 = G.fov = CAM.fov;'), 'it starts from the camera of the frame before: Home\'s own, wherever you were looking');
    assert.ok(seg.includes('DUM.position.copy(G.hp); DUM.up.set(0, 1, 0); DUM.lookAt(tmp); QQ.copy(G.hq).slerp(DUM.quaternion, k);'), 'first it turns after her');
    assert.ok(seg.includes('CAM.position.lerpVectors(G.hp, CP, go); CAM.quaternion.copy(QQ).slerp(CQ, go);'), 'then leaves Home\'s eye and flies to its place behind her: one move');
    assert.ok(seg.includes('jel.position.lerpVectors(G.j0, G.w0, dv).lerp(JP, ont);'), 'she dips into the water under where Home showed her, then the water carries her onto the stream (13 Dec 2026)');
    assert.ok(body(sr, 'launch').includes('G.w0.y = Math.min(G.j0.y, G.h0 * .3);'), 'the water right under her');
    assert.ok(seg.includes('if (!G.splash && u >= .24) { G.splash = true; pop(G.w0, 16, CY);'), 'a splash where she goes in');
    assert.ok(seg.includes("if (go >= 1) {") && seg.includes("G.mode = 'ride'; G.t = 0; G.clock = true;"), 'when the camera is behind her it is the ride\'s camera, and the clock begins');
    assert.ok(!seg.includes('BL.comp.uniforms.fl.value = .65') && !seg.includes('portal()') && !/FLASH/.test(seg), 'no flash of light, nothing put away');
    assert.ok(!/homeG\.visible = false/.test(body(sr, 'portal')), 'his home stays where it is, behind her, the whole ride');
    assert.ok(sr.includes("' float ang = sqrt(max(.5 * (xa + xc - sqrt((xa - xc) * (xa - xc) + 4. * xb * xb)), 1e-12)), st = -log2(ang * mix(489., 1375., bandW(ll(d))));' +"), 'how far one panorama pixel is stretched, along its most stretched way');
    assert.ok(sr.includes("keep = mix(1. - smoothstep(2., 3.2, st), 1., wk); vec3 col = lk.rgb;' +") && sr.includes("' float a = lk.a * keep * (1. - outK * smoothstep(52., 66., length(vW - hc))); if (a * fade < .01) discard;' +"), 'past about 6 times stone melts into the galaxy (his water becomes the pool\'s ripples instead); Home\'s own first frame (under 1 screen pixel a panorama pixel) never does');
});

test('his home can be built again: tools/home3d renders and packs exactly the files, band, eye and distances Home reads', () => {
    const py = read('tools/home3d/home3d.py'), pk = read('tools/home3d/pack.py');
    assert.match(hs, /band: \[-80, 80, -62, 56\], px: \[3840, 2832\], eye: 1\.6,/);
    assert.match(py, /^EYE = 1\.6 /m, 'the eye over the water');
    assert.match(pk, /^EYE = np\.array\(\[0\.0, 0\.0, 1\.6\], np\.float32\)$/m);
    assert.ok(py.includes("jobs.append(('front', SAMPLES or 48, int(3840 * SCALE), int(2832 * SCALE), 8, dict(lon=(-80, 80), lat=(-62, 56))))"), 'the sharp band Home expects');
    assert.ok(py.includes("jobs.append(('round', SAMPLES or 32, int(3072 * SCALE), int(1536 * SCALE), 4, {}))"), 'the whole way round');
    assert.match(pk, /^D0, D1 = 0\.5, 150\.0 /m, 'the distance code: 0.5 m at 0 to 150 m at 254');
    assert.ok(pk.includes('* 254') && pk.includes('c[~np.isfinite(d)] = 255'), '255 is the galaxy');
    for (const f of PANO.concat('home-still.webp')) assert.ok(pk.includes("'" + f + "'"), 'pack.py writes ' + f);
    assert.ok(!/home-front-s\.webp/.test(pk), 'nothing Home does not read');
    /* the ride's distances read the same code back: .5 * exp(b / 255 * ln(300) * 255 / 254) */
    const rd = read('stream-ride.js');
    assert.ok(rd.includes('.5 * Math.exp(r.b / 255 * 5.7262)'), 'the ride');
    assert.ok(hs.includes('.5 * exp(b * 5.7262)'), 'Home');
    assert.ok(Math.abs(Math.log(150 / 0.5) * 255 / 254 - 5.7262) < 1e-3, 'ln(D1 / D0) over 254 steps, written over 255');
});
