'use strict';
/* Dec 6 2026 (Emmanuel: "I want it to be one galaxy ... if we look far, it's still the picture background, not the actual
   background ... when you're chilling in the corner in that world, you get to still see what's going on back there ... the galaxy
   out there"). Home's window and the stream ride show the world's own galaxy, live, never a painted sky: the world draws its spirit
   world for any camera (skyDraw), Home's window looks into it from just outside our bubble (home-stream.js skyPose), and the ride
   starts at that same place and flies through the same galaxy (stream-ride.js skyPass). */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const sc = read('body-world-3d-scene.js'), bw = read('body-world-3d.js'), hs = read('home-stream.js'), sr = read('stream-ride.js');

test('the world draws its own galaxy for another camera, alone, and puts everything back as it was', () => {
    const i = sc.indexOf('function skyDraw(cam, target, tSec) {'), seg = sc.slice(i, sc.indexOf('function skyWorlds() {'));
    assert.ok(i > 0, 'skyDraw');
    assert.ok(seg.includes('skyM.multiplyMatrices(C.g.matrixWorld, cam.matrixWorld)'), 'the camera is placed in the galaxy\'s own frame: its slow turn never moves a view');
    assert.ok(seg.includes("scene.children.forEach(o => { if (o !== C.g && o.visible) { o.visible = false; skyHid.push(o); } });"), 'only the galaxy is drawn');
    assert.ok(/finally \{\n\s+renderer\.setRenderTarget\(prev\); renderer\.autoClear = ac;\n\s+skyHid\.forEach\(o => \{ o\.visible = true; \}\);/.test(seg), 'everything shown again, whatever happens');
    assert.ok(seg.includes('if (bg) bg.copy(skyBg0);') && seg.includes('fog.color.copy(skyFog0); fog.density = fd;'), 'background and fog put back');
    assert.ok(seg.includes('bg.copy(C.tissue); if (target) bg.convertLinearToSRGB();'), 'into a target it writes the colours the screen shows, like every galaxy shader');
    assert.ok(seg.includes('C.freq.visible = fv;'), 'the light frequency put back too');
    assert.ok(seg.includes('if (C.deepOn !== dv) { C.deepOn = dv;'), 'the deep switch stays in step with cosmosStep');
    assert.ok(seg.includes("calmLv() >= 2") && seg.includes('tt = still ? 0 : (+tSec || 0)'), 'reduced motion and Calm 2+ hold it still');
    assert.ok(!/new THREE\.WebGLRenderer|getContext\(/.test(seg), 'no second renderer');
    assert.match(sc, /, sky: skyDraw, skyAim, skyWorlds, cosmosLook: \(\) =>/, 'exported');
    assert.match(bw, /api\.sky = \(cam, target, t\) => !!\(world && world\.sky && api\.state === 'ready' && !api\.lost && world\.sky\(cam, target, t\)\);/);
    assert.match(bw, /api\.skyWorlds = \(\) => \(world && world\.skyWorlds \? world\.skyWorlds\(\) : \[\]\);/);
    assert.match(bw, /api\.skyWarm = \(\) => \{ try \{ return !!\(world && world\.warm && world\.warm\(\)\); \} catch \(e\) \{ return false; \} \};/);
    assert.match(bw, /api\.skyReady = \(\) => !!\(world && world\.warmed\);/);
});

test('Home\'s window shows the live galaxy where his painting showed one, from a small target, in a quiet moment, never in the ride', () => {
    assert.ok(hs.includes("'  float pm = smoothstep(.3, .85, m.b) * uCut, mb = texture2D(mask, uv, 3.5).b;',"), 'his window (mask B) is cut out');
    assert.ok(hs.includes('c = mix(c, mix(uBg, dec(texture2D(sky, clamp(su, vec2(.001), vec2(.999))).rgb), uSk) * (.4 + .6 * smoothstep(.4, .95, mb)), pm);'), 'the galaxy, decoded to linear light; its deep dark until it is ready; in the shade of the rock round it (7 Dec 2026)');
    assert.ok(hs.includes("'vec3 dec(vec3 c){ return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }',"));
    assert.ok(hs.includes('skyCam.setViewOffset(PIC.w, PIC.h, WIN.x, WIN.y, WIN.w, WIN.h);'), 'the picture\'s own camera, only the window\'s box');
    assert.ok(hs.includes('Math.max(0.6, Math.min(S.kMax,') && hs.includes("kMax: 1.25, jpx") && hs.includes("kMax: 1, jpx"), 'about one pixel per screen pixel, never more than 1.25 per picture pixel (1 in the wide one\'s bigger box)');
    assert.ok(hs.includes('if (skyLive && skyAcc < 0.045)'), 'about 20 a second at most');
    assert.ok(hs.includes('const calm = calmLv();') && hs.includes('if (calm < 3) skyTick(d);'), 'not in Calm 3+ (no background)');
    assert.ok(hs.includes('if (api.lent && api.lent()) { setTimeout(go, 2000); return; }'), 'never readied in the middle of a ride');
    assert.ok(hs.includes('W.requestIdleCallback(go, { timeout: 1500 })'), 'readied in a quiet moment');
    assert.ok(hs.includes("skyPose, skyDir, pickView, set: () => SETS[cur], center, tex, wants, drag, release, devTilt, SETS, PIC: SETS.tall.PIC, WIN: SETS.tall.WIN };"), 'the ride reads the same place and picture');
    assert.ok(hs.includes('if (skyCam) skyAim();') && hs.includes("const S = SETS[cur], band = shown(S), key = cur + (band ? ':' + band.join('-') : '');") && hs.includes('poses[key] = pickView(ws, 0, S, band);'), 'another picture, or another part of it on screen: its own camera, box and place');
});

/* the real pickView from home-stream.js, on made-up galaxies */
function pickView() {
    const win = { addEventListener() { } };
    class Img { set src(v) { this._s = v; } }
    vm.runInNewContext(hs, { window: win, document: { documentElement: { classList: { contains: () => false } } }, Image: Img, performance: { now: () => 0 }, Math, setTimeout: () => 0 });
    return win.LowiHomeStream;
}
function view(S, p, w) {
    const P = S.PIC, cs = Math.cos(p.psi), sn = Math.sin(p.psi), cp = Math.cos(P.pitch), sp = Math.sin(P.pitch);
    const x = w.x - p.o[0], y = w.y - p.o[1], z = w.z - p.o[2], x1 = x * cs - z * sn, z1 = x * sn + z * cs, y2 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
    return { front: -z2 > 1, px: P.cx + P.f * x1 / -z2, py: P.cy - P.f * y2 / -z2, rho: P.f * w.r / Math.hypot(x, y, z) };
}

test('the window looks out from just outside our bubble, at the worlds, never from inside one or at a world filling it', () => {
    const S = pickView(), W = S.WIN;
    const ours = { x: 0, y: 0, z: 0, r: 46 };
    /* one glass world out to one side, nothing else: the window frames it */
    for (const dir of [[1, 0], [0, 1], [-0.7, -0.7]]) {
        const w = { x: dir[0] * 190, y: 25, z: dir[1] * 190, r: 22 };
        const p = S.pickView([ours, w], 0, S.SETS.tall), v = view(S, p, w);   /* the tall picture (Home's default until 6 Dec 2026, now its stand-in) */
        assert.ok(Math.hypot(p.o[0], p.o[1], p.o[2]) > 46 + 4, 'outside our bubble');
        assert.ok(v.front && Math.pow((v.px - W.cx) / W.rx, 2) + Math.pow((v.py - W.cy) / W.ry, 2) < 1, 'the world is in the window ' + JSON.stringify(dir));
        assert.ok(v.rho > 8 && v.rho < 200, 'and big enough to see, never filling it: ' + v.rho.toFixed(1));
        assert.deepStrictEqual(S.pickView([ours, w], 0, S.SETS.tall), p, 'the same every time');
    }
    /* a crowded galaxy: never inside or skimming a world */
    let sd = 99; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, ws = [ours];
    for (let i = 0; i < 40; i++) { const d = 75 + rnd() * 500, a = rnd() * 6.283; ws.push({ x: Math.cos(a) * d, y: (rnd() - 0.5) * 120, z: Math.sin(a) * d, r: 6 + rnd() * 40 }); }
    const p = S.pickView(ws);
    ws.forEach(w => assert.ok(Math.hypot(w.x - p.o[0], w.y - p.o[1], w.z - p.o[2]) > w.r + 10, 'clear of every world'));
    const top = S.pickView(ws, 5);
    assert.strictEqual(top.length, 5); assert.ok(top[0].sc >= top[4].sc, 'the list for tuning is best first');
    assert.deepStrictEqual(S.pickView([ours]).o.length, 3, 'an empty galaxy still gives a place');
});

/* 6 Dec 2026: a phone shows the middle of his wide picture: its windows there count most */
test('on a narrow screen the windows it shows count most: the galaxy fills the arch a phone sees, not only the windows off its sides', () => {
    const S = pickView(), WD = S.SETS.wide, ours = { x: 0, y: 0, z: 0, r: 46 };
    const inArch = (p, w) => { const v = view(WD, p, w); return v.front && Math.pow((v.px - 965) / 95, 2) + Math.pow((v.py - 300) / 130, 2) < 1; };
    /* worlds all round: some pose puts one in the middle arch */
    let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, ws = [ours];
    for (let i = 0; i < 40; i++) { const d = 75 + rnd() * 500, a = rnd() * 6.283; ws.push({ x: Math.cos(a) * d, y: (rnd() - 0.5) * 120, z: Math.sin(a) * d, r: 6 + rnd() * 40 }); }
    const wide = S.pickView(ws, 0, WD), narrow = S.pickView(ws, 0, WD, [750, 1200]);
    const n = p => ws.filter(w => w !== ours && inArch(p, w)).length;
    assert.ok(n(narrow) >= 1, 'a phone: worlds in the arch it shows (' + n(narrow) + ')');
    assert.ok(n(narrow) >= n(wide), 'at least as many as the view chosen for the whole picture (' + n(wide) + ')');
    assert.deepStrictEqual(S.pickView(ws, 0, WD, [0, 1920]), wide, 'a screen that shows every window: the same view as before');
    assert.ok(hs.includes('const wt = band && (e[0] < band[0] || e[0] > band[1]) ? e[4] * 0.3 : e[4];'), 'the windows off its sides count less for the view at rest (7 Dec 2026: a swipe or a tilt shows them)');
    assert.ok(hs.includes('if (!(r > 0) || r >= P.w / P.h) return null;') && hs.includes('const half = 0.5 * (r / (P.w / P.h)) / 1.06 * P.w;'), 'the part a resting Home shows, cover-fitted and 6% in');
});

test('the ride flies through the same galaxy: no painted sky, the galaxy drawn first, the ride on top', () => {
    for (const f of ['sky-cosmos', 'sky-core', 'sky-trail', 'galaxy.webp', "tex('gal')", 'floorM', 'windowDecor', 'CylinderGeometry(R, R, H']) assert.ok(!sr.includes(f), 'gone: ' + f);
    for (const f of ['galaxy', 'sky-cosmos', 'sky-core', 'sky-trail']) {
        assert.ok(!fs.existsSync(path.join(root, 'stream-ride', f + '.webp')), 'art deleted: ' + f);
        assert.ok(!read('sw.js').includes('stream-ride/' + f + '.webp'), 'not cached: ' + f);
    }
    assert.ok(sr.includes('if (skyPass()) { BL.dec.uniforms.t.value = SKY.rt.texture; pass(BL.dec, BL.main); R3.autoClear = false; R3.clearDepth(); R3.render(SC, CAM); R3.autoClear = true; }'), 'galaxy first, then the ride over it');
    assert.ok(sr.includes('else R3.render(SC, CAM);'), 'without the world\'s galaxy the ride still draws');
    assert.ok(sr.includes("fragmentShader: 'uniform sampler2D t; varying vec2 vUv; void main(){ vec3 c = texture2D(t, vUv).rgb; gl_FragColor = vec4(mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)), 1.0); }'"), 'decoded into the ride\'s linear light');
    assert.ok(sr.includes('c.position.copy(CAM.position).sub(HC).multiplyScalar(MAP.s).applyQuaternion(MAP.q).add(MAP.o);') && sr.includes('c.quaternion.copy(MAP.q).multiply(CAM.quaternion);'), 'the camera\'s place in the galaxy');
    assert.ok(sr.includes('const A = W.LowiWorld3D, HS = W.LowiHomeStream, p = HS && HS.skyPose ? HS.skyPose() : null;'), 'the place Home\'s window looks from');
    assert.ok(sr.includes('for (let sc = .14; sc < .33; sc += .02) {') && sr.includes('worst = Math.min(worst, 900 - tmp.length());'), 'scaled per course to keep clear of the worlds and inside the galaxy');
    assert.ok(sr.includes('filaments(); decor(); content(); gates(); veilList(); skyMap();'));
    assert.ok(sr.includes('U.grow.value = C.sp + 2; U.gEnd.value = 1e6; veil(0);'), 'at Home his window shows only the galaxy, as Home does');
    assert.ok(sr.includes('veil(ease(clamp(u / .55, 0, 1)));'), 'the ride\'s world fades in as her string grows out');
    assert.ok(/function portal\(\) \{[^\n]*veil\(1\);/.test(sr), 'all there past the window');
    assert.ok(sr.includes('SKY.rt.setSize(2, 2);') && sr.includes('[BL.main, BL.a, BL.b, SKY.rt].forEach(t => t.dispose());'), 'its buffer is not kept while Home is back, and freed with the ride');
});

test('in his wide picture the galaxy shows through all its windows, and the window view counts each of them', () => {
    const S = pickView(), WS = S.SETS.wide, P = WS.PIC;
    assert.deepStrictEqual(WS.WIN.ell.length, 4, 'left window, the arch, beside the arch, the big window on the right');
    const ours = { x: 0, y: 0, z: 0, r: 46 };
    for (const e of WS.WIN.ell) {
        assert.ok(e[0] - e[2] >= WS.WIN.x - 1 && e[0] + e[2] <= WS.WIN.x + WS.WIN.w + 1 && e[1] + e[3] <= WS.WIN.y + WS.WIN.h + 1, 'inside the box the galaxy is drawn for');
    }
    /* a world out to one side: the wide view puts it in one of its windows */
    for (const dir of [[1, 0], [0, 1], [-0.7, -0.7]]) {
        const w = { x: dir[0] * 220, y: 30, z: dir[1] * 220, r: 24 };
        const p = S.pickView([ours, w], 0, WS), v = view({ PIC: P }, p, w);
        assert.ok(Math.hypot(p.o[0], p.o[1], p.o[2]) > 46 + 4, 'outside our bubble');
        assert.ok(v.front && WS.WIN.ell.some(e => Math.pow((v.px - e[0]) / e[2], 2) + Math.pow((v.py - e[1]) / e[3], 2) < 1), 'in a window ' + JSON.stringify(dir));
    }
    assert.notDeepStrictEqual(S.pickView([ours, { x: 220, y: 30, z: 0, r: 24 }], 0, WS), S.pickView([ours, { x: 220, y: 30, z: 0, r: 24 }], 0, S.SETS.tall), 'its own camera and windows, not the tall one\'s');
});

test('the ride starts from the picture Home shows, with its camera, portal, her place and walls', () => {
    assert.ok(sr.includes("function homeSet() { try { const S = W.LowiHomeStream && W.LowiHomeStream.set && W.LowiHomeStream.set(); if (S && S.PIC && S.map) return S; } catch (e) { } return TALL; }"));
    assert.ok(sr.includes("const PIC = { w: SET.PIC.w, h: SET.PIC.h, f: SET.PIC.f, cx: SET.PIC.cx, cy: SET.PIC.cy, hc: 2.4, za: 35 }, JPX = SET.jpx, JHH = 2.1;"));
    assert.ok(sr.includes('const PITCH = Math.atan((PIC.cy - SET.PIC.hz) / PIC.f);') && sr.includes('const aim = ray(SET.aim[0], SET.aim[1], V3());') && sr.includes('const hp = Math.atan((PIC.cy - SET.heart) / PIC.f) - PITCH;'));
    assert.ok(sr.includes('const WALL = SET.wall || { x: .8, a: 2, b: .2 };'), 'the tall picture\'s walls as before; the wide one\'s further out');
    assert.ok(sr.includes("if (R && (R.R3 !== l.renderer || R.set !== S.name)) { try { R.dispose(); } catch (e) { } R = null; }"), 'the screen turned since the last ride: made again');
    assert.ok(sr.includes("const src = Object.assign({ stream: HS + S.map, mask: HS + S.mask, flow: HS + S.flow }, SRC), ht = homeTex(S);"), 'that picture\'s own files (its big picture from Home\'s own texture when Home has it)');
    assert.ok(sr.includes("tp = vUv * pic, du = vec2(768., 1376.) / pic, tu = uv / du;"), 'its shader in that picture\'s pixels, sized like Home\'s');
    const T = vm.runInNewContext('(' + sr.match(/\nconst TALL = (\{[^\n]*\});\n/)[1] + ')'), HSS = pickView().SETS.tall;
    for (const k of ['name', 'map', 'mask', 'flow', 'jpx', 'aim', 'heart']) assert.strictEqual(JSON.stringify(T[k]), JSON.stringify(HSS[k]), 'the ride\'s own tall fallback matches Home\'s: ' + k);
    for (const k of ['w', 'h', 'f', 'cx', 'cy', 'hz']) assert.strictEqual(T.PIC[k], HSS.PIC[k], 'and its camera: ' + k);
});
