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
    assert.ok(hs.includes("vec2 g = vec2(uv.x * 4., uv.y * 2.2 - uT * .3);"), 'the shimmer runs forward too');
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
function run() {
    let now = 0, cover = -1;
    const frames = [], cls = new Set();
    class Img { constructor() { this.complete = false; this.naturalWidth = 0; } set src(v) { this._src = v; Promise.resolve().then(() => { this.complete = true; this.naturalWidth = 8; if (this.onload) this.onload(); }); } }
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
    const api = { ready: true, THREE, scene, rig, onFrame(fn) { frames.push(fn); return () => {}; }, renderer: { getSize(v) { v.x = 390; v.y = 844; return v; } }, setCover(k) { cover = k; } };
    const win = { LowiWorld3D: api, addEventListener() { } };
    const ctx = { window: win, document: { documentElement: { classList: { contains: c => cls.has(c) } } }, Image: Img, performance: { now: () => now }, Math };
    vm.runInNewContext(hs, ctx);
    const tick = (n, dt = 1 / 30) => { for (let i = 0; i < n; i++) { now += dt * 1000; frames.forEach(fn => fn(dt, now)); } };
    return { win, rig, cls, scene, tick, cover: () => cover, look: () => win.LowiHomeStream.look() };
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
