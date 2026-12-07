'use strict';
/* Dec 6 2026 (Emmanuel: "Okay, I like it. You can now update my app, my actual app"). Home is his stream picture, alive: the
   water flows forward (away from you, into the window) along the stream's own curve, the rocks stay still. home-stream.js draws it
   into the 3D world's own scene; the scene itself stays picture-free and is only told how much of it is covered (setCover).
   Pinching out uncovers the bloodstream, its places and the galaxy exactly as before. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const sc = read('body-world-3d-scene.js'), bw = read('body-world-3d.js'), hs = read('home-stream.js');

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

test('his water flows forward along the stream, inside the stream only, in one full-screen quad of the same WebGL', () => {
    assert.ok(hs.includes('vec2 dir = (fl.rg * 2. - 1.) * vec2(-1., .558);'), 'flow map direction: forward, into the window');
    assert.ok(hs.includes("vec2 g = vec2(tu.x * 4., tu.y * 2.2 - uT * .23);"), 'the shimmer runs forward too');
    assert.ok(hs.includes("'  vec2 du = vec2(768., 1376.) / uPx, tu = uv / du;',") && hs.includes('vec2 sp = (.003 + .045 * pow(1. - uv.y, 2.)) * 1.35 * du;'), 'sizes in the tall picture\'s pixels: either picture\'s water runs and ripples the same on screen (7 Dec 2026: a quarter slower, the water of a light world)');
    assert.ok(hs.includes('TG(map, uv - dir * sp * f0 * wm + rp)') && hs.includes('fw = abs(1. - 2. * f0)'), 'two crossfaded phases, only where the water is (wm)');
    assert.ok(hs.includes("mesh.renderOrder = -50") && hs.includes('depthTest: false, depthWrite: false'), 'under every glass bubble and Misty');
    assert.ok(!/getContext|createElement\(['"]canvas/.test(hs), 'no second canvas or WebGL context');
    assert.ok(hs.includes("const calm = calmLv();") && hs.includes("if (calm < 2) T = (T + d) % LOOP;"), 'Calm 2+ stops the water');
    for (const c of ['wh-away', 'bwr-in', 'bwr-warping', 'mf-on', 'wh-padfly', 'mf-galaxy']) assert.ok(hs.includes("c.contains('" + c + "')"), 'not drawn: ' + c);
});

test('it loads once, after the world modules, and its art is cached for offline and kept small', () => {
    const html = read('index.html');
    const tags = html.match(/<script src="home-stream\.js\?v=[0-9-]+"><\/script>/g) || [];
    assert.strictEqual(tags.length, 1);
    assert.ok(html.indexOf('<script src="living-bubbles.js?v=') < html.indexOf('<script src="home-stream.js?v='));
    const sw = read('sw.js');
    const files = ['stream.jpg', 'mask.webp', 'flow.webp', 'ripple.webp'];
    assert.ok(sw.includes('"home-stream.js"'));
    let total = 0;
    for (const f of files) {
        assert.ok(sw.includes('"home-stream/' + f + '"'), 'precached ' + f);
        const n = fs.statSync(path.join(root, 'home-stream', f)).size; total += n;
        assert.ok(n > 1000, f + ' is a real file');
    }
    assert.ok(total < 600 * 1024, 'all four under 600 KB: ' + total);
});

/* a small fake world: the real home-stream.js runs against it, frame by frame */
function run(o = {}) {
    let now = 0, cover = -1;
    const frames = [], cls = new Set(), asked = [], scr = { w: o.w || 390, h: o.h || 844 };
    class Img { constructor() { this.complete = false; this.naturalWidth = 0; } set src(v) { this._src = v; asked.push(v); const bad = o.bad && o.bad.test(v); Promise.resolve().then(() => { if (bad) { if (this.onerror) this.onerror(); return; } this.complete = true; this.naturalWidth = 8; if (this.onload) this.onload(); }); } }
    class V2 { constructor() { this.x = 0; this.y = 0; } set(x, y) { this.x = x; this.y = y; return this; } }
    const THREE = {
        SRGBColorSpace: 'srgb', NoColorSpace: '', MirroredRepeatWrapping: 1002,
        Texture: class { constructor(im) { this.image = im; this.needsUpdate = false; } },
        ShaderMaterial: class { constructor(o) { Object.assign(this, o); } },
        PlaneGeometry: class { }, Vector2: V2,
        Mesh: class { constructor(g, m) { this.geometry = g; this.material = m; this.visible = true; this.parent = null; } }
    };
    const scene = { kids: [], add(m) { m.parent = this; this.kids.push(m); }, remove(m) { m.parent = null; this.kids = this.kids.filter(x => x !== m); } };
    const rig = { mode: 'home', dist: 13.94, homeRest: 13.94, homeDist: 9.96, yaw: 0, gy: 0 };
    const api = { ready: true, THREE, scene, rig, onFrame(fn) { frames.push(fn); return () => {}; }, renderer: { getSize(v) { v.x = scr.w; v.y = scr.h; return v; } }, setCover(k) { cover = k; } };
    const ls = {}, win = { LowiWorld3D: api, innerWidth: scr.w, innerHeight: scr.h, DeviceOrientationEvent: function () { },
        addEventListener(t, f) { (ls[t] = ls[t] || []).push(f); }, removeEventListener(t, f) { ls[t] = (ls[t] || []).filter(x => x !== f); } };
    if (o.calm) win.LowiGalaxyStill = { level: () => o.calm };
    const orient = (beta, gamma) => (ls.deviceorientation || []).forEach(f => f({ alpha: 0, beta, gamma }));
    const ctx = { window: win, document: { documentElement: { classList: { contains: c => cls.has(c) } } }, Image: Img, performance: { now: () => now }, Math };
    vm.runInNewContext(hs, ctx);
    const tick = (n, dt = 1 / 30) => { for (let i = 0; i < n; i++) { now += dt * 1000; frames.forEach(fn => fn(dt, now)); } };
    return { win, rig, cls, scene, tick, scr, asked, orient, ls, cover: () => cover, look: () => win.LowiHomeStream.look(), hs: () => win.LowiHomeStream, wait: ms => { now += ms; } };
}

test('Home opens on the picture at once, a pinch out fades it to the bloodstream and back, and it is never over a place or the galaxy', async () => {
    const w = run();
    assert.strictEqual(w.scene.kids.length, 1, 'one quad in the world\'s scene');
    w.tick(1); assert.strictEqual(w.look().on, false, 'nothing before the art is there');
    await new Promise(r => setTimeout(r, 0));
    w.tick(1);
    assert.deepStrictEqual([w.look().on, w.look().k, w.look().loaded, w.cover()], [true, 1, 5, 1], 'whole at once, no fade-in (picture, mask, flow, depth, ripples)');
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

/* 6 Dec 2026 (Emmanuel: "the iPad version is missing, so I sent you an image for the iPad ... You figure it out"); the same evening
   he sent it upscaled ("I really want it to be of high quality ... Even the iPhone version should use this image") */
test('his wide picture on every screen, phone and iPad, with its own files, camera and windows; one that cannot load gives way to the tall one', async () => {
    const flush = () => new Promise(r => setTimeout(r, 0));
    const ph = run(); await flush(); ph.tick(1);
    assert.strictEqual(ph.look().set, 'wide', 'a phone: his wide picture too');
    assert.deepStrictEqual(ph.asked.filter(u => /-wide/.test(u)).sort(), ['home-stream/depth-wide.webp', 'home-stream/flow-wide.webp', 'home-stream/mask-wide.webp', 'home-stream/stream-wide-hd.webp'], 'asked for at once');
    assert.ok(!ph.asked.includes('home-stream/stream.jpg'), 'never the tall one, while the wide one loads');
    assert.deepStrictEqual([ph.look().on, ph.look().k, ph.look().loaded, ph.cover()], [true, 1, 5, 1], 'whole at once, no fade-in');
    const pad = run({ w: 1180, h: 820 });
    await flush(); pad.tick(1);
    assert.deepStrictEqual([pad.look().set, pad.look().on, pad.look().k, pad.look().loaded, pad.cover()], ['wide', true, 1, 5, 1], 'an iPad on its side: the same');
    const S = pad.win.LowiHomeStream.set();
    assert.deepStrictEqual([S.name, S.PIC.w, S.PIC.h, S.map], ['wide', 1920, 1072, 'stream-wide-hd.webp'], 'the ride reads the picture on screen; its camera and windows stay in the 1920 frame (the sharp one is the same picture, twice the size)');
    pad.scr.w = 820; pad.scr.h = 1180; pad.tick(1); await flush(); pad.tick(1);
    assert.strictEqual(pad.look().set, 'wide', 'turned upright: still his wide one');
    assert.ok(!pad.asked.includes('home-stream/stream.jpg'), 'and the tall one is never fetched');
    const off = run({ bad: /-wide/ }); await flush(); off.tick(1); await flush(); off.tick(1);
    assert.deepStrictEqual([off.look().set, off.look().on], ['tall', true], 'a wide picture that cannot load gives way to the tall one');
    const flat = run({ bad: /depth-wide/ }); await flush(); flat.tick(1); await flush(); flat.tick(1);
    assert.deepStrictEqual([flat.look().set, flat.look().on, flat.look().depth], ['wide', true, 0], 'without its depth it still shows, flat as before');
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

test('tipping the phone looks round his picture, the same every time, and comes back to the middle held still; the ride starts from the middle', async () => {
    const flush = () => new Promise(r => setTimeout(r, 0));
    const ph = run(); await flush(); ph.tick(1);
    const U = ph.scene.kids[0].material.uniforms, room = ph.look().room;
    assert.ok(room > 0.35 && room < 0.4, 'a phone: about three screens of his picture (' + room + ')');
    const hold = (b, g, n) => { for (let i = 0; i < n; i++) { ph.orient(b, g); ph.tick(1); } };
    hold(60, 0, 30); assert.ok(Math.abs(ph.look().pan) < 0.005 && ph.look().tilt === 'on', 'held still: the middle');
    for (let k = 0; k < 3; k++) {
        hold(60, -20, 30); assert.ok(ph.look().pan < -0.2, 'tipped left: its left (' + ph.look().pan + ')');
        hold(60, 20, 30); assert.ok(ph.look().pan > 0.2, 'tipped right: its right (' + ph.look().pan + ')');
    }
    hold(60, -60, 30); assert.ok(ph.look().pan < -room * 0.9 && U.uPan.value.x >= -room - 1e-9, 'far: its side, never past its edge');
    assert.ok(ph.look().par[0] > 0.02, 'and the near rocks slide past the far ones');
    hold(60, 0, 60); assert.ok(Math.abs(ph.look().pan) < 0.03, 'back level: the middle');
    hold(60, -20, 30); const p0 = ph.look().pan; hold(60, -20, 30 * 20);
    assert.ok(Math.abs(ph.look().pan) < Math.abs(p0) * 0.2, 'held still tipped: the middle comes back by itself (' + p0 + ' -> ' + ph.look().pan + ')');
    hold(60, 0, 30 * 20); hold(60, 20, 30);
    assert.strictEqual(ph.hs().center(), 400, 'a tap to ride: it needs a moment to glide back');
    ph.tick(12);
    assert.ok(Math.abs(ph.look().pan) < 0.01, 'in the middle within that moment (' + ph.look().pan + ')');
    ph.cls.add('lr-on'); hold(60, 20, 90);
    assert.ok(Math.abs(ph.look().pan) < 0.001, 'and it stays there while she rides');
    ph.cls.delete('lr-on'); hold(60, 20, 30); hold(60, -20, 30);
    assert.ok(ph.look().pan < -0.2, 'back home: it follows the phone again');
    const calm = run({ calm: 2 }); await flush(); calm.tick(1);
    for (let i = 0; i < 30; i++) { calm.orient(60, -30); calm.tick(1); }
    const CU = calm.scene.kids[0].material.uniforms;
    assert.deepStrictEqual([calm.look().pan, (calm.ls.deviceorientation || []).length, CU.uDrop.value, CU.uDol.value], [0, 0, 0, 0], 'Calm 2+: no tilt (not even listened to), no drops, no breath');
});

test('a swipe on the picture looks round it with a fling and a soft stop at its sides; a bubble or the galaxy never', async () => {
    const flush = () => new Promise(r => setTimeout(r, 0));
    const ph = run(); await flush(); ph.tick(2);
    const H = ph.hs(), room = ph.look().room;
    assert.strictEqual(H.wants(), true, 'Home shows his picture: a swipe is his');
    for (let i = 0; i < 10; i++) { H.drag(-20, 0); ph.tick(1); }
    const pw = 390 * 1.06 / ((390 / 844) / (1920 / 1072));
    assert.ok(Math.abs(ph.look().look - 200 / pw) < 0.01, 'the picture follows the finger (' + ph.look().look + ')');
    H.release(-25, 0); ph.tick(4); const a = ph.look().look; ph.tick(20);
    assert.ok(ph.look().look > a + 0.02, 'let go moving: it glides on');
    ph.tick(200); const b = ph.look().look; ph.tick(30);
    assert.ok(Math.abs(ph.look().look - b) < 0.005 && b <= room + 0.005, 'and slows to a stop, never past a side (' + b + ')');
    for (let i = 0; i < 20; i++) { H.drag(-60, 0); ph.tick(1); }
    assert.ok(ph.look().look > room && ph.look().pan <= room, 'pulled past a side: it gives a little');
    H.release(0, 0); ph.tick(60);
    assert.ok(Math.abs(ph.look().look - room) < 0.005, 'and springs back to the side');
    ph.cls.add('wh-away'); ph.tick(60);
    assert.strictEqual(H.wants(), false, 'away in a place: the world takes the swipe');
    ph.cls.delete('wh-away'); ph.tick(1);
    assert.strictEqual(ph.look().look, 0, 'back on Home: the middle again');
    ph.tick(2); for (let i = 0; i < 5; i++) { H.drag(-40, 0); ph.tick(1); } H.release(0, 0);
    ph.wait(5000); ph.tick(1);
    assert.strictEqual(ph.look().look, 0, 'back from the ride (no frames for a while): the middle again');
    assert.ok(bw.includes("if (hsDrag === null) { const h = HS(); hsDrag = !!(h && h.wants()); }") && bw.includes('if (hsDrag) { const h = HS(); if (h) h.drag(dx, dy); } else world.drag(dx, dy);'), 'body-world-3d.js hands a Home swipe over, decided once per swipe');
    assert.ok(bw.includes('if (hsDrag) { const h = HS(); try { if (h) h.release(e.timeStamp - lastT < 90 ? vx : 0, 0); } catch (err) { } }'), 'every swipe ends with a release (the fling only if the finger was still moving)');
    assert.ok(hs.includes("touchPic = !!(c && e.touches && e.touches.length === 1 && e.target === c && wants());") && hs.includes("D.addEventListener('touchend', () => { if (touchPic) { touchPic = false; tiltAsk(); } }"), 'an iPhone asks for motion on a touch of the picture itself, never on a bubble');
    assert.ok(hs.includes("const was = said(); if (was === 'no2') return;") && hs.includes("say(TL.ok ? 'yes' : was === 'no' ? 'no2' : 'no');"), 'after two no answers it is never asked again');
});

test('his home has depth: the nearest point lands on each pixel, the galaxy is farthest, in the rock\'s shade; drops float off his water', () => {
    assert.ok(hs.includes("dep: 'depth-wide.webp'") && hs.includes("float dp(vec2 u){ return mix(uD0, texture2D(dep, u).r, uHasD); }"), 'his picture\'s depth');
    assert.ok(hs.includes("for (int i = 1; i <= 10; i++) { float s = 1. - float(i) * .1; vec2 qi = uv0 - Po * (s - uD0); float fi = dp(qi) - s;"), 'a march from near to far');
    assert.ok(hs.includes("vec2 uf = uv0 + Po * uD0,"), 'the galaxy moves as the farthest thing');
    assert.ok(hs.includes("vec2 Po = uPar + (vS - .5) * uDol, uv = uv0;") && hs.includes('U.uDol.value = still ? 0 : 0.022 * Math.sin(T * 0.35);'), 'a slow breath opens the depth');
    assert.ok(hs.includes("'      if (texture2D(flow, bu).b < .6) continue;',") && hs.includes("life = 6.5 + 5. * r2"), 'drops only from his water, slow (6.5 to 11.5 s a hop)');
    const b = fs.readFileSync(path.join(root, 'home-stream', 'depth-wide.webp'));
    assert.ok(b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP' && b.length < 100 * 1024, 'a small WebP: ' + b.length);
    assert.ok(read('sw.js').match(/const ON_USE = \[[^\]]*\]/)[0].includes('"home-stream/depth-wide.webp"'), 'cached on use');
    const S = run().hs().SETS.wide, d = run().hs().skyDir(S, { psi: 0 }, [S.PIC.cx, S.PIC.hz]), n = Math.hypot(d[0], d[1], d[2]);
    assert.ok(Math.abs(d[0] / n) < 1e-9 && Math.abs(d[1] / n) < 1e-9 && d[2] / n < -0.999, 'the middle of his horizon looks straight ahead');
    assert.ok(sc.includes('function skyAim(dir)') && sc.includes('sky: skyDraw, skyAim, skyWorlds,') && bw.includes('api.skyAim = dir =>'), 'the deep sky\'s brightest galaxy is turned into his middle window');
    assert.ok(sc.includes('C.sky.set(1, false);'), 'his window is part of his painting: in colour, Dark mode too');
});

test('the ride draws Home\'s own texture of the big picture and waits for it to glide to the middle', () => {
    const sr = read('stream-ride.js');
    assert.ok(sr.includes("function homeTex(S) { try { const h = W.LowiHomeStream, t = h && h.tex ? h.tex(S.name) : null; return t && t.image && t.image.naturalWidth ? t : null; } catch (e) { return null; } }"), 'Home\'s texture, once whole');
    assert.ok(sr.includes('if (ht) { IMG.stream = ht.image; delete src.stream; }'), 'its picture is not loaded twice');
    assert.ok(sr.includes("function picTex() { const ht = homeTex(SET); return ht && ht.image === IMG.stream ? ht : tex('stream'); }") && sr.includes("uniforms: { map: { value: picTex() },"), 'nor put on the GPU twice');
    assert.ok(!/TEX\.push\(ht\)/.test(sr), 'and the ride never disposes Home\'s');
    assert.ok(sr.includes('S = homeSet(), mid = homeMiddle();') && sr.includes('Promise.all([prepare(), new Promise(res => setTimeout(res, mid))]).then(([ok]) => {'), 'the ride starts once the picture is in the middle');
    assert.ok(hs.includes("const tex = name => { const o = sets[name]; return o && o.tex && whole(o) && !o.bad && o.img.map.naturalWidth ? o.tex.map : null; };"), 'Home hands it over only whole');
    assert.ok(hs.includes("const held = () => performance.now() < holdTo || H.classList.contains('lr-on') || H.classList.contains('lr-wait');"), 'held in the middle while the ride gets ready and runs');
});

test('the wide picture is sharp yet small enough, kept for offline when used, and still behind Home without the 3D world', () => {
    let total = 0;
    const b = fs.readFileSync(path.join(root, 'home-stream', 'stream-wide-hd.webp'));
    assert.ok(b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP', 'a WebP');
    const vp8 = b.toString('latin1', 12, 16);
    const wh = vp8 === 'VP8X' ? [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)] : vp8 === 'VP8 ' ? [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff] : [0, 0];
    assert.deepStrictEqual(wh, [3840, 2144], 'his upscale at 3840 x 2144: twice the 1920 frame, under every phone\'s texture limit (4096)');
    assert.ok(!fs.existsSync(path.join(root, 'home-stream', 'stream-wide.jpg')), 'the small copy is gone');
    for (const f of ['stream-wide-hd.webp', 'mask-wide.webp', 'flow-wide.webp']) {
        const n = fs.statSync(path.join(root, 'home-stream', f)).size; total += n;
        assert.ok(n > 1000, f + ' is a real file');
        assert.ok(read('sw.js').match(/const ON_USE = \[[^\]]*\]/)[0].includes('"home-stream/' + f + '"'), 'cached on use: ' + f);
        assert.ok(!read('sw.js').match(/const STATIC = \[[^\]]*\]/)[0].includes('"home-stream/' + f + '"'), 'never downloaded ahead: ' + f);
    }
    assert.ok(total < 900 * 1024, 'all three under 900 KB: ' + total);
    assert.ok(read('sw.js').includes('|| ON_USE.some(s => url.pathname.endsWith("/" + s))'), 'the fetch handler keeps them');
    assert.match(read('body-world-3d.css'), /html\.spirit-app\.bw3-off body #tab-home#tab-home#tab-home \{\n    background: #04080f url\(home-stream\/stream-wide-hd\.webp\) center 45% \/ cover no-repeat;/);
    const hs2 = read('home-stream.js');
    assert.ok(hs2.includes("const pick = () => 'wide';"), 'his wide one on every screen, as the still picture');
});

test('in the launch, his picture stretched past about 6 times (low over his water near the arch) melts into the galaxy instead of showing its pixels as blocks', () => {
    const sr = read('stream-ride.js');
    assert.ok(sr.includes("' float d1 = length(dFdx(tp)), d2 = length(dFdy(tp)), lb = max(0., -log2(max(max(d1, d2), 1e-4))) * 1.7, st = -log2(max(min(d1, d2), 1e-4));' +"), 'how far one picture pixel is stretched, in its most stretched direction');
    assert.ok(sr.includes("' a *= 1. - smoothstep(2., 3.2, st);' +"), 'past about 6 times it fades; Home\'s own first frame (about 0.6 to 1.5 screen pixels a picture pixel) never is');
});
