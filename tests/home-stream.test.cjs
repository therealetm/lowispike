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
    assert.ok(hs.includes("vec2 g = vec2(tu.x * 4., tu.y * 2.2 - uT * .3);"), 'the shimmer runs forward too');
    assert.ok(hs.includes("'  vec2 du = vec2(768., 1376.) / uPx, tu = uv / du;',") && hs.includes('vec2 sp = (.003 + .045 * pow(1. - uv.y, 2.)) * 1.8 * du;'), 'sizes in the tall picture\'s pixels: either picture\'s water runs and ripples the same on screen');
    assert.ok(hs.includes('texture2D(map, uv - dir * sp * f0 * wm + rp)') && hs.includes('fw = abs(1. - 2. * f0)'), 'two crossfaded phases, only where the water is (wm)');
    assert.ok(hs.includes("mesh.renderOrder = -50") && hs.includes('depthTest: false, depthWrite: false'), 'under every glass bubble and Misty');
    assert.ok(!/getContext|createElement\(['"]canvas/.test(hs), 'no second canvas or WebGL context');
    assert.ok(hs.includes("if (calmLv() < 2) T = (T + d) % LOOP;"), 'Calm 2+ stops the water');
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
    const win = { LowiWorld3D: api, addEventListener() { }, innerWidth: scr.w, innerHeight: scr.h };
    const ctx = { window: win, document: { documentElement: { classList: { contains: c => cls.has(c) } } }, Image: Img, performance: { now: () => now }, Math };
    vm.runInNewContext(hs, ctx);
    const tick = (n, dt = 1 / 30) => { for (let i = 0; i < n; i++) { now += dt * 1000; frames.forEach(fn => fn(dt, now)); } };
    return { win, rig, cls, scene, tick, scr, asked, cover: () => cover, look: () => win.LowiHomeStream.look() };
}

test('Home opens on the picture at once, a pinch out fades it to the bloodstream and back, and it is never over a place or the galaxy', async () => {
    const w = run();
    assert.strictEqual(w.scene.kids.length, 1, 'one quad in the world\'s scene');
    w.tick(1); assert.strictEqual(w.look().on, false, 'nothing before the art is there');
    await new Promise(r => setTimeout(r, 0));
    w.tick(1);
    assert.deepStrictEqual([w.look().on, w.look().k, w.look().loaded, w.cover()], [true, 1, 4, 1], 'whole at once, no fade-in');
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
    assert.deepStrictEqual(ph.asked.filter(u => /-wide/.test(u)).sort(), ['home-stream/flow-wide.webp', 'home-stream/mask-wide.webp', 'home-stream/stream-wide-hd.webp'], 'asked for at once');
    assert.ok(!ph.asked.includes('home-stream/stream.jpg'), 'never the tall one, while the wide one loads');
    assert.deepStrictEqual([ph.look().on, ph.look().k, ph.look().loaded, ph.cover()], [true, 1, 4, 1], 'whole at once, no fade-in');
    const pad = run({ w: 1180, h: 820 });
    await flush(); pad.tick(1);
    assert.deepStrictEqual([pad.look().set, pad.look().on, pad.look().k, pad.look().loaded, pad.cover()], ['wide', true, 1, 4, 1], 'an iPad on its side: the same');
    const S = pad.win.LowiHomeStream.set();
    assert.deepStrictEqual([S.name, S.PIC.w, S.PIC.h, S.map], ['wide', 1920, 1072, 'stream-wide-hd.webp'], 'the ride reads the picture on screen; its camera and windows stay in the 1920 frame (the sharp one is the same picture, twice the size)');
    pad.scr.w = 820; pad.scr.h = 1180; pad.tick(1); await flush(); pad.tick(1);
    assert.strictEqual(pad.look().set, 'wide', 'turned upright: still his wide one');
    assert.ok(!pad.asked.includes('home-stream/stream.jpg'), 'and the tall one is never fetched');
    const off = run({ bad: /-wide/ }); await flush(); off.tick(1); await flush(); off.tick(1);
    assert.deepStrictEqual([off.look().set, off.look().on], ['tall', true], 'a wide picture that cannot load gives way to the tall one');
});

/* Emmanuel: "people can, in the home screen, kind of like tilt to the left and to the right and see more of that whole home" */
test('a tilt (Home\'s VR) slides his picture to its sides, never past its edge, and back; the ride starts from its middle', async () => {
    const flush = () => new Promise(r => setTimeout(r, 0));
    const ph = run(); await flush(); ph.tick(1);
    const U = ph.scene.kids[0].material.uniforms, room = (1 - (390 / 844) / (1920 / 1072) / 1.06) / 2 - 0.003;
    ph.tick(30); assert.ok(Math.abs(ph.look().pan) < 0.001, 'held still: the middle');
    ph.rig.gy = 0.6; ph.tick(90);
    assert.ok(ph.look().pan < -room * 0.95, 'turned left: its left side, all the way (' + ph.look().pan + ')');
    assert.ok(U.uPan.value.x >= -room - 0.02 && U.uPan.value.x < -room * 0.9, 'never past its edge (' + U.uPan.value.x + ')');
    ph.rig.gy = -0.6; ph.tick(90);
    assert.ok(ph.look().pan > room * 0.95, 'turned right: its right side');
    ph.rig.gy = 0.15; ph.tick(90);
    assert.ok(ph.look().pan < -room * 0.3 && ph.look().pan > -room * 0.6, 'a little turn, a little way (' + ph.look().pan + ')');
    assert.strictEqual(ph.win.LowiHomeStream.center(), 400, 'a tap to ride: it needs a moment to glide back');
    ph.tick(12);
    assert.ok(Math.abs(ph.look().pan) < 0.01, 'in the middle within that moment (' + ph.look().pan + ')');
    ph.cls.add('lr-on'); ph.tick(90);
    assert.ok(Math.abs(ph.look().pan) < 0.001, 'and it stays there while she rides');
    ph.cls.delete('lr-on'); ph.tick(90);
    assert.ok(ph.look().pan < -room * 0.3, 'back home: it follows the phone again');
    assert.strictEqual((ph.rig.gy = 0, ph.tick(120), ph.win.LowiHomeStream.center()), 0, 'already in the middle: the ride starts at once');
    const pad = run({ w: 1180, h: 820 }); await flush(); pad.tick(1);
    pad.rig.gy = 0.6; pad.tick(90);
    const PU = pad.scene.kids[0].material.uniforms, padRoom = (1 - Math.min(1, PU.uA.value / PU.uPA.value) / PU.uZ.value) / 2 - 0.003;   /* the room breathes with the picture's slow zoom */
    assert.ok(padRoom < 0.13 && pad.look().pan < -padRoom * 0.9 && pad.look().pan > -padRoom - 0.01, 'an iPad sees most of it already: it slides as far as there is more (' + pad.look().pan + ' of ' + padRoom + ')');
    assert.ok(PU.uPan.value.x >= -padRoom - 1e-9, 'never past its edge');
});

test('the ride draws Home\'s own texture of the big picture and waits for it to glide to the middle', () => {
    const sr = read('stream-ride.js');
    assert.ok(sr.includes("function homeTex(S) { try { const h = W.LowiHomeStream, t = h && h.tex ? h.tex(S.name) : null; return t && t.image && t.image.naturalWidth ? t : null; } catch (e) { return null; } }"), 'Home\'s texture, once whole');
    assert.ok(sr.includes('if (ht) { IMG.stream = ht.image; delete src.stream; }'), 'its picture is not loaded twice');
    assert.ok(sr.includes("function picTex() { const ht = homeTex(SET); return ht && ht.image === IMG.stream ? ht : tex('stream'); }") && sr.includes("uniforms: { map: { value: picTex() },"), 'nor put on the GPU twice');
    assert.ok(!/TEX\.push\(ht\)/.test(sr), 'and the ride never disposes Home\'s');
    assert.ok(sr.includes('S = homeSet(), mid = homeMiddle();') && sr.includes('Promise.all([prepare(), new Promise(res => setTimeout(res, mid))]).then(([ok]) => {'), 'the ride starts once the picture is in the middle');
    assert.ok(hs.includes("const tex = name => { const o = sets[name]; return o && o.tex && o.n >= 3 && !o.bad && o.img.map.naturalWidth ? o.tex.map : null; };"), 'Home hands it over only whole');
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
