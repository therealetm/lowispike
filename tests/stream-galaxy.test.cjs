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

test('Home\'s openings show the live galaxy, from a small target, in a quiet moment, never in the ride', () => {
    assert.ok(hs.includes("'  if (lk.a < .998) {',") && hs.includes("'    c = mix(g, c, lk.a);',"), 'wherever his home is open (alpha 0 in the panorama)');
    assert.ok(hs.includes("vec3 v = uSkM * dir, g = uBg;") && hs.includes("g = mix(uBg, dec(texture2D(sky, su).rgb), uSk); }"), 'each pixel finds its own direction in the galaxy\'s last picture, decoded to linear light; its deep dark until it is ready');
    assert.ok(hs.includes("'vec3 dec(vec3 c){ return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }',"));
    assert.ok(hs.includes('const tx = VW.tanX * 1.25 + 0.04, ty = VW.tanY * 1.25 + 0.04;') && hs.includes('skyCam.quaternion.setFromAxisAngle(skyCam.up, p.psi - VW.yaw).multiply(skyQx.setFromAxisAngle(AXX(), VW.pitch));'), 'drawn looking where you look, a quarter wider, so a turn never shows its edge');
    assert.ok(hs.includes('U.uSkM.value.set(cy, 0, sy, -sy * sp, cp, cy * sp, -sy * cp, -sp, cy * cp);'), 'and the turn it was drawn at goes with it: it holds still while you look round');
    assert.ok(hs.includes('h = Math.min(1100, v.y * 0.6 * ty / Math.max(0.05, VW.tanY))'), 'about six galaxy pixels for every ten on the screen (it is soft and far)');
    assert.ok(hs.includes('if (skyLive && skyAcc < 0.045 && turned < 0.035)'), 'about 20 a second at most, at once while you turn');
    assert.ok(hs.includes('const calm = calmLv();') && hs.includes('if (calm < 3 && !painted) skyTick(d);'), 'not in Calm 3+ (no background), and not while the game\'s world draws his home (10 Dec: it draws the galaxy itself)');
    assert.ok(hs.includes('if (api.lent && api.lent()) { setTimeout(go, 2000); return; }'), 'never readied in the middle of a ride');
    assert.ok(hs.includes('W.requestIdleCallback(go, { timeout: 1500 })'), 'readied in a quiet moment');
    assert.ok(hs.includes('skyPose, skyDir, pickView, open, rest, center, ahead, tex, pano,'), 'the ride reads the same place, view and pictures');
    assert.ok(hs.includes("const box = restBox(), key = box.join(':');") && hs.includes('pose = pickView(ws, 0, box); poseKey = key;'), 'another screen shape: its own place');
});

/* the real pickView from home-stream.js, on made-up galaxies */
function pickView() {
    const win = { addEventListener() { } };
    class Img { set src(v) { this._s = v; } }
    vm.runInNewContext(hs, { window: win, document: { documentElement: { classList: { contains: () => false } } }, Image: Img, performance: { now: () => 0 }, Math, setTimeout: () => 0 });
    return win.LowiHomeStream;
}
/* where a world shows from a pose, as Home looks: longitude and latitude (degrees) and how big (pixels at 1000 a radian) */
function view(p, w) {
    const cs = Math.cos(p.psi), sn = Math.sin(p.psi), x = w.x - p.o[0], y = w.y - p.o[1], z = w.z - p.o[2], r = Math.hypot(x, y, z);
    const hx = x * cs - z * sn, hz = x * sn + z * cs;
    return { lon: Math.atan2(hx, -hz) * 180 / Math.PI, lat: Math.asin(y / r) * 180 / Math.PI, rho: 1000 * w.r / r };
}
const PHONE = [18, -40, 30], WIDE = [41, -24, 20];   /* the rest views (half their width, lowest and highest latitude) of a phone, upright and on its side */
const inRest = (S, v, box) => S.open(v.lon, v.lat) && Math.abs(v.lon) <= box[0] && v.lat >= box[1] && v.lat <= box[2];

test('his openings look out from just outside our bubble, at the worlds, never from inside one or at a world filling them', () => {
    const S = pickView(), ours = { x: 0, y: 0, z: 0, r: 46 };
    const box = (w, h) => { const v = S.rest(w, h), D = 180 / Math.PI; return [Math.round(Math.atan(v.tanX) * D), Math.round(v.pitch * D - Math.atan(v.tanY) * D), Math.round(v.pitch * D + Math.atan(v.tanY) * D)]; };
    assert.deepStrictEqual([box(390, 844), box(844, 390)], [PHONE, WIDE], 'what Home shows at rest on a phone, upright and on its side');
    /* one glass world out to one side, nothing else: an opening in the view Home rests on frames it */
    for (const dir of [[1, 0], [0, 1], [-0.7, -0.7]]) {
        const w = { x: dir[0] * 190, y: 25, z: dir[1] * 190, r: 22 };
        const p = S.pickView([ours, w], 0, PHONE), v = view(p, w);
        assert.ok(Math.hypot(p.o[0], p.o[1], p.o[2]) > 46 + 4, 'outside our bubble');
        assert.ok(inRest(S, v, PHONE), 'the world is in an opening a phone sees ' + JSON.stringify(dir) + ': ' + JSON.stringify(v));
        assert.ok(v.rho > 8 && v.rho < 200, 'and big enough to see, never filling it: ' + v.rho.toFixed(1));
        assert.deepStrictEqual(S.pickView([ours, w], 0, PHONE), p, 'the same every time');
    }
    /* a crowded galaxy: never inside or skimming a world */
    let sd = 99; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, ws = [ours];
    for (let i = 0; i < 40; i++) { const d = 75 + rnd() * 500, a = rnd() * 6.283; ws.push({ x: Math.cos(a) * d, y: (rnd() - 0.5) * 120, z: Math.sin(a) * d, r: 6 + rnd() * 40 }); }
    const p = S.pickView(ws, 0, PHONE);
    ws.forEach(w => assert.ok(Math.hypot(w.x - p.o[0], w.y - p.o[1], w.z - p.o[2]) > w.r + 10, 'clear of every world'));
    const top = S.pickView(ws, 5, PHONE);
    assert.strictEqual(top.length, 5); assert.ok(top[0].sc >= top[4].sc, 'the list for tuning is best first');
    assert.deepStrictEqual(S.pickView([ours], 0, PHONE).o.length, 3, 'an empty galaxy still gives a place');
});

/* a phone shows less of his home at rest than a screen on its side: the openings it shows count most */
test('on a narrow screen the openings it shows count most: the galaxy fills what a phone sees at rest, not only what a swipe would show', () => {
    const S = pickView(), ours = { x: 0, y: 0, z: 0, r: 46 };
    let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, ws = [ours];
    for (let i = 0; i < 40; i++) { const d = 75 + rnd() * 500, a = rnd() * 6.283; ws.push({ x: Math.cos(a) * d, y: (rnd() - 0.5) * 120, z: Math.sin(a) * d, r: 6 + rnd() * 40 }); }
    const phone = S.pickView(ws, 0, PHONE), wide = S.pickView(ws, 0, WIDE);
    const n = p => ws.filter(w => w !== ours && inRest(S, view(p, w), PHONE)).length;
    assert.ok(n(phone) >= 1, 'a phone: worlds in the openings it shows (' + n(phone) + ')');
    assert.ok(n(phone) >= n(wide), 'at least as many as the view chosen for a wider screen (' + n(wide) + ')');
    assert.ok(hs.includes('const v = open(lon, lat) ? (inRest ? 1 : 0.35) : 0;'), 'an opening round about (a swipe or a tilt shows it) counts a third');
    assert.ok(hs.includes('if (rho > 170 && Math.abs(lon) <= box[0] + rho / 17 && lat >= box[1] - rho / 17 && lat <= box[2] + rho / 17) sc -= 1.5;'), 'a world so close its glass would sweep across the view counts against it');
});

test('the ride flies through the same galaxy: no painted sky, the galaxy drawn first, the ride on top', () => {
    for (const f of ['sky-cosmos', 'sky-core', 'sky-trail', 'galaxy.webp', "tex('gal')", 'floorM', 'windowDecor', 'CylinderGeometry(R, R, H']) assert.ok(!sr.includes(f), 'gone: ' + f);
    for (const f of ['galaxy', 'sky-cosmos', 'sky-core', 'sky-trail']) {
        assert.ok(!fs.existsSync(path.join(root, 'stream-ride', f + '.webp')), 'art deleted: ' + f);
        assert.ok(!read('sw.js').includes('stream-ride/' + f + '.webp'), 'not cached: ' + f);
    }
    assert.ok(sr.includes('BL.dec.uniforms.t.value = SKY.rt.texture; BL.dec.uniforms.k.value = SKY.f; pass(BL.dec, BL.main); R3.autoClear = false; R3.clearDepth(); R3.render(SC, CAM); R3.autoClear = true;'), 'galaxy first, then the ride over it');
    assert.ok(sr.includes('const sky = skyPass(); if (!sky) SKY.f = 0;'), 'without the world\'s galaxy the ride still draws, over the galaxy\'s deep dark (10 Dec)');
    assert.ok(sr.includes("fragmentShader: 'uniform sampler2D t; uniform float k; uniform vec3 bg; varying vec2 vUv; void main(){ vec3 c = texture2D(t, vUv).rgb; gl_FragColor = vec4(mix(bg, mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)), k), 1.0); }'"), 'decoded into the ride\'s linear light');
    assert.ok(sr.includes('c.position.copy(CAM.position).sub(HC).multiplyScalar(MAP.s).applyQuaternion(MAP.q).add(MAP.o);') && sr.includes('c.quaternion.copy(MAP.q).multiply(CAM.quaternion);'), 'the camera\'s place in the galaxy');
    assert.ok(sr.includes('const A = W.LowiWorld3D, HS = W.LowiHomeStream, p = HS && HS.skyPose ? HS.skyPose() : null;'), 'the place Home\'s window looks from');
    assert.ok(sr.includes('for (let sc = .14; sc < .33; sc += .02) {') && sr.includes('worst = Math.min(worst, 900 - tmp.length());'), 'scaled per course to keep clear of the worlds and inside the galaxy');
    assert.ok(sr.includes('filaments(); decor(); content(); gates(); veilList(); skyMap();'));
    assert.ok(sr.includes('U.gs.value = -10; U.grow.value = C.len + 10; U.gEnd.value = 1e6; veil(1);'), '10 Dec: at Home the stream and the galaxy\'s strings are there the whole time, through his arch');
    assert.ok(sr.includes('homeK = Math.min(1, homeK + dt / 1.5); const k = ease(homeK); veil(k);'), 'only once, when this world is first made, they grow out and come up over a second and a half');
    assert.ok(!/veil\(0\)/.test(sr) && !/function portal\(\) \{[^}]*veil\(/.test(sr), 'nothing appears at the tap or past the window any more');
    assert.ok(sr.includes('SKY.rt.setSize(2, 2);') && sr.includes('[BL.main, BL.a, BL.b, SKY.rt, BL.out].forEach(t => t && t.dispose());'), 'its buffers are not kept while Home is back without it, and freed with the ride');
});

test('his home is open to the galaxy through the arch ahead and between the trunks all round, never through his water or stones', () => {
    const S = pickView();
    assert.ok(S.open(0, 12) && S.open(0, 2.5) && S.open(0, 40), 'the arch ahead, over his stream, and above');
    for (let lon = -177.5; lon < 180; lon += 5) assert.ok(!S.open(lon, -7.5) && !S.open(lon, -45), 'never below the horizon: ' + lon);
    let n = 0, m = 0;
    for (let lon = -177.5; lon < 180; lon += 5) for (let lat = 2.5; lat < 90; lat += 5) { m++; if (S.open(lon, lat)) n++; }
    assert.ok(n > m * 0.6 && n < m * 0.97, 'open between the trunks, all round: ' + n + ' of ' + m + ' cells');
    assert.ok(hs.includes("try { if (a.skyAim) a.skyAim(skyDir(pose, PANO.arch)); } catch (e) { }"), 'the deep sky\'s brightest galaxy in the arch');
});

test('the ride starts from Home\'s panorama: the same eye, view and look, her place over his water, and its string along his stream to the arch', () => {
    assert.ok(sr.includes('const PIC = { hc: SET.eye, za: 37.6 }, JHH = 2.1, HP = .16;'), 'Home\'s eye, 1.6 m over his water; the ledge in the arch 37.6 m ahead');
    assert.ok(sr.includes('function homeView() { const r = SET.rest(vw, vh); HQ0.setFromAxisAngle(X1, r.pitch); return r; }') && sr.includes('const homeFov = () => 2 * Math.atan(homeView().tanY) * 180 / Math.PI;'), 'Home\'s own view on this screen');
    assert.ok(sr.includes('JBASE.set(sx(9), 0, -9); JHOME.copy(JBASE); JHOME.y += JHH / 2 + .12;'), 'she floats over his water, nine metres ahead');
    assert.ok(sr.includes('HT.t0 = SET.time ? SET.time() : 0; HT.u0 = U.time.value;') && sr.includes('picM.material.uniforms.uT.value = HT.t0 + U.time.value - HT.u0;'), 'his water runs on from where Home\'s was');
    assert.ok(sr.includes("linearToOutputTexel(vec4(panoDrops(col, eo, rd / max(rl, 1e-4), rl, wat) * ex, a * fade)); }';") && sr.includes('ex: { value: SET.exp || 1 }'), 'as bright as Home');
    /* one stream: the ride's curve is Home's (and the one his home was built on) */
    const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    const g = hs.match(/'float sxs\(float y\)\{ return (.*?); \}',/)[1], r = sr.match(/\nconst sx = y => (.*);\n/)[1];
    const fg = vm.runInNewContext('(y => ' + g + ')', { sin: Math.sin, smoothstep: sm }), fr = vm.runInNewContext('(y => ' + r + ')', { Math, sstep: sm });
    for (const y of [-4, 0, 5, 9, 15, 22, 28, 34, 40]) assert.ok(Math.abs(fg(y) - fr(y)) < 1e-12 && Math.abs(fg(y)) < 1.4, 'one stream at ' + y + ' m');
    assert.ok(sr.includes('yb += DS / Math.hypot(1, sl); x = sx(yb); z = -yb; yaw = Math.atan(sl);'), 'her string lies along his stream, from under her to the arch');
    assert.ok(sr.includes('C.sp = Math.max(0, pos.findIndex(p => p.z < -PIC.za)) * DS;'), 'past the ledge the cosmos begins');
    assert.ok(!/homeSet|TALL|JPX|depthOf|picTex|mask|flow\.webp/.test(sr), 'nothing of the flat picture is left');
});
