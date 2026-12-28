/* Home in the game (10 Dec 2026, Emmanuel: "it is very important to me that it is seamless ... The start of the ride still has a short
   fade ... the water slide appears from nowhere. But the water slide should be there the whole time. Why can't you just make it so
   that the home and the world are the same? ... I want the interface to be the game ... There's no cut, there's no edit, it's just
   the camera moving").
   While Home shows his home, the stream ride's own world draws it (the page's world asks it for each frame's background), so the
   stream and the galaxy's strings are there the whole time; the ride starts and ends with a camera flight in that same world, in the
   same canvas, with no flash and nothing swapped. These tests pin the wiring and run the small pieces for real. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const sr = read('stream-ride.js'), hs = read('home-stream.js'), jh = read('jelly-home.js'), sc = read('body-world-3d-scene.js'), bw = read('body-world-3d.js'), css = read('stream-ride.css');
/* a top-level function of stream-ride.js, by name: from "function name(" to the line that closes it */
const body = (src, name) => { const a = src.indexOf('\nfunction ' + name + '('); if (a < 0) return ''; const b = src.indexOf('\n}\n', a); return src.slice(a + 1, b + 2); };

test('the page\'s world asks a painter for each frame\'s background, never while it is lent, and also for the frame it draws at once', () => {
    assert.ok(sc.includes("let painter = null;\n    function setPainter(fn) { painter = typeof fn === 'function' ? fn : null; }"));
    assert.ok(sc.includes("if (painter && !lentTo) { try { painter(d); } catch (e) { } try { renderer.setRenderTarget(null); renderer.autoClear = true; } catch (e) { } }\n        calmRender();"), 'the painter first (it leaves the renderer on the screen again), then the world\'s own scene');
    assert.ok(sc.includes("const drawn = guard.run('render', () => drawFrame(d));"), 'every frame the world draws');
    assert.ok(sc.includes('function renderOnce() { step(0.016); drawFrame(0.016); }'), 'and the one it draws the moment it has its canvas back');
    assert.ok(bw.includes("api.setPainter = fn => { api.painter = typeof fn === 'function' ? fn : null; if (world && world.setPainter) world.setPainter(api.painter); };"), 'kept across a world made later');
    assert.ok(bw.includes('if (api.painter && world.setPainter) world.setPainter(api.painter);'));
    assert.ok(sr.includes("function hookPainter(a) { a = a || w3(); try { if (a && a.setPainter) a.setPainter(homePaint); } catch (e) { } }") && sr.includes("hookPainter(); W.addEventListener('lowi:world3d-ready', e => hookPainter(e && e.detail));"));
});

test('Home\'s picture steps aside for the game\'s own picture of his home: one quad, a plain copy, its own galaxy picture not made meanwhile', () => {
    assert.ok(hs.includes("function inHome() { return !!(mesh && mesh.visible && k > 0.998 && api && homeView(api.rig)); }"), 'only while his home covers the world wholly');
    const sp = hs.slice(hs.indexOf('function setPainted(tex) {'), hs.indexOf('/* 9 Dec 2026 (Emmanuel: "if I pinch to zoom out'));
    /* 9 Dec 2026 (jelly-garden.js colour drops; pin updated the same day: a water colour spreading out (uTo) counts too): the copy is PAINT_FS, still the buffer as it is unless a drop is on (then tinted in linear light and back) */
    assert.ok(sp.includes('fragmentShader: PAINT_FS') && hs.includes("'  vec3 s = texture2D(t, vS * .5 + .5).rgb;',") && hs.includes("'  if (uTw.a + uTs.a + uTv.a + uTo.a > .001) {',") && hs.includes("'  gl_FragColor = vec4(s, 1.);',"), 'the buffer is already in the screen\'s colours: shown as it is');
    assert.ok(sp.includes('painted = !!tex; const m = painted ? paintMat : ownMat; if (mesh.material !== m) mesh.material = m;'), 'the same quad: Home\'s own picture again the frame the game cannot draw');
    assert.ok(hs.includes('if (calm < 3 && !painted) skyTick(d);'));
    assert.ok(/inHome, painted: setPainted, time: t => \{[^\n]*\}, view: \(\) => \(\{ yaw: VW\.yaw, pitch: VW\.pitch, tanX: VW\.tanX, tanY: VW\.tanY, eo: \[/.test(hs), 'the view the game\'s camera copies: where you look, how far you zoomed, the eye\'s small move');
});

test('the game draws his home from Home\'s own eye into a buffer, in the screen\'s colours, without her body, its sounds or its own loop', () => {
    const p = body(sr, 'paintHome'), d = body(sr, 'draw'), v = body(sr, 'viewCam');
    assert.ok(p.includes('if (on || !G || !v) return false;'), 'never during a ride');
    assert.ok(p.includes("if (G.mode !== 'home') setHome();"));
    assert.ok(p.includes('BL.out = new T3.WebGLRenderTarget(2, 2, { depthBuffer: false }); BL.out.setSize(PDB.x, PDB.y);'), 'as large as Home\'s own canvas');
    assert.ok(p.includes('try { world3(dt, 0, true); } finally { R3.setRenderTarget(null); R3.autoClear = true; R3.setClearColor(PCC, ca); }') && p.includes('return BL.out.texture;'), 'the renderer is handed back as it was');
    assert.ok(p.includes('jglow.material.opacity = 0;'), 'no glow on the water where she is not');
    assert.ok(v.includes('CAM.position.set(HC.x + e[0], HC.y + e[1], HC.z + e[2]);') && v.includes('CAM.quaternion.setFromAxisAngle(UPV, -v.yaw).multiply(QR.setFromAxisAngle(X1, v.pitch));') && v.includes('CAM.fov = 2 * Math.atan(v.tanY) * 180 / Math.PI;'), 'Home\'s own view');
    assert.ok(d.includes('u.enc.value = bg ? 1 : 0; pass(BL.comp, bg ? BL.out : null);'), 'a buffer holds linear light: the last pass encodes it for the screen itself');
    assert.ok(d.includes('if (bg) return;') && d.indexOf('if (bg) return;') < d.indexOf('W.LowiRideBody'), 'she is Home\'s own body there, not drawn twice');
    assert.ok(sr.includes("if (enc > .5) c = mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c));") || /enc > \.5/.test(sr), 'the encode is in the last pass');
    assert.ok(body(sr, 'world3').includes("if (!bg) { SND('zone', z); if (G) SND('tick', G.v, G.boostOn); }"), 'silent at Home');
});

test('the stream and the galaxy\'s strings are there the whole time; only when this world is first made do they grow out, once', () => {
    const h = body(sr, 'setHome'), g = body(sr, 'grown');
    assert.ok(h.includes('U.gs.value = -10; U.grow.value = C.len + 10; U.gEnd.value = 1e6; veil(1);'));
    assert.ok(h.includes('homeG.visible = true; hmotes.visible = true; hmotes.material.uniforms.mk.value = 1; tubeG.visible = true;'));
    assert.ok(g.includes('homeK = Math.min(1, homeK + dt / 1.5); const k = ease(homeK); veil(k);') && g.includes('U.grow.value = homeK >= 1 ? C.len + 10 : lerp(C.sp + 2, Math.min(C.len + 10, C.sp + 700), k * k);'), 'out through the arch into the galaxy over a second and a half');
    assert.ok(g.includes('hmotes.visible = k > .01; hmotes.material.uniforms.mk.value = k;'), 'the motes come up softly, never at a blink');
    assert.ok(body(sr, 'paintHome').includes('if (homeK < 1) { const k = grown(dt); BL.k = .4 * k; BL.vg = .25 * k; }'), 'Home\'s own picture has no glow: it comes up with them');
    assert.ok(body(sr, 'step').includes('const hg = homeK < 1 ? grown(dt) : 1;') && body(sr, 'start').includes('homeK = 0;'), 'the same inside the launch where Home was not this world\'s picture yet (reduced motion, the very first tap)');
    assert.strictEqual((sr.match(/homeK = 0/g) || []).length, 2, 'made new, and the start that does not carry on from a painted Home: nowhere else');
});

test('the galaxy comes up out of Home\'s own deep dark, from where Home\'s picture had it; without a galaxy the ride still draws', () => {
    assert.ok(sr.includes("fragmentShader: 'uniform sampler2D t; uniform float k; uniform vec3 bg; varying vec2 vUv; void main(){ vec3 c = texture2D(t, vUv).rgb; gl_FragColor = vec4(mix(bg, mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)), k), 1.0); }'"));
    assert.ok(sr.includes('bg: { value: new T3.Vector3(.0015, .0048, .0232) }') && hs.includes('uBg: { value: V3(THREE, 0.0015, 0.0048, 0.0232) }'), 'the same dark as Home\'s (#050f2a)');
    const d = body(sr, 'draw');
    assert.ok(d.includes('const sky = skyPass(); if (!sky) SKY.f = 0;') && d.includes('BL.dec.uniforms.k.value = SKY.f; pass(BL.dec, BL.main); R3.autoClear = false; R3.clearDepth(); R3.render(SC, CAM); R3.autoClear = true;'));
    assert.ok(body(sr, 'world3').includes('SKY.f = Math.min(1, SKY.f + dt * 1.2);') && hs.includes('U.uSk.value = skyK = Math.min(1, skyK + d * 1.2);'), 'at Home\'s own pace');
    assert.ok(body(sr, 'paintHome').includes('if (homeK === 0) SKY.f = SET.sky ? clamp(SET.sky(), 0, 1) : 1;'));
    assert.ok(hs.includes('time: () => T, sky: () => (U ? U.uSk.value : 1), drops: () => (U ? U.uDrop.value : 1) } : null);'));
});

test('the drops over his water are one function for both pictures: the same drops in the same places before and after', () => {
    const i = hs.indexOf("'vec3 panoDrops(vec3 c, vec3 O, vec3 dir, float dist, float wat){',"), gl = hs.slice(hs.indexOf('const GLSL = ['), hs.indexOf("].join('\\n');", hs.indexOf('const GLSL = [')));
    assert.ok(i > 0 && gl.includes('panoDrops') && gl.includes("'uniform float uDrop;',"), 'in the part of the shader Home shares with the ride (pano().glsl)');
    assert.ok(hs.includes("'  c = panoDrops(c, uEo, dir, dist, wat);',"), 'Home: from its own eye');
    assert.strictEqual((hs.match(/h21\(id \+ fl \* 7\.31\)/g) || []).length, 1, 'written once');
    assert.ok(sr.includes("' vec3 eo = cameraPosition - hc, rd = vW - cameraPosition; float rl = length(rd); gl_FragColor = ") && sr.includes("linearToOutputTexel(vec4(panoDrops(col, eo, rd / max(rl, 1e-4), rl, wat) * ex, a * fade)); }';"), 'the game: from its camera, measured from the panorama\'s eye');
    assert.ok(body(sr, 'world3').includes('picM.material.uniforms.uDrop.value = DROPS * (1 - sstep(1.5, 7, dh));'), 'they are worked out round Home\'s eye: they thin out as the camera leaves it');
    /* the shader both use must still be valid GLSL in shape: balanced braces and one return of the colour */
    const fn = hs.slice(i, hs.indexOf("].join('\\n');", i));
    assert.strictEqual((fn.match(/\{/g) || []).length, (fn.match(/\}/g) || []).length);
    assert.ok(fn.includes("'  return c;',"));
});

test('his water is never cut away under the camera: stretched, it becomes the pool\'s own ripples, and a pool lies under his whole home', () => {
    assert.ok(sr.includes("' float wk = step(.5, wat) * step(d.y, -.01), keep = mix(1. - smoothstep(2., 3.2, st), 1., wk); vec3 col = lk.rgb;' +"), 'stones and trunks still melt into the galaxy when stretched; water does not');
    assert.ok(sr.includes("' if (wk > .5 && st > 1.) col = mix(col, poolC((d * (uEye / -min(d.y, -.01))).xz, uT), smoothstep(1., 2.4, st));' +"), 'Home\'s own view never stretches it: unchanged there');
    assert.ok(sr.includes("const POOL = 'vec3 poolC(vec2 xz, float t){ vec2 g = vec2(xz.x * .45, -xz.y * .2 - t * .3);"), 'the ripples of his water (home-stream.js panoWater), in metres on the water');
    const m = body(sr, 'makeHome');
    assert.ok(m.includes('const pool = new T3.Mesh(new T3.CircleGeometry(46, 48),') && m.includes('pool.position.set(0, -.06, -12); pool.renderOrder = 0;'), 'just under his water, drawn before his home');
    assert.ok(m.includes('uT: picM.material.uniforms.uT'), 'on his water\'s own clock');
    assert.ok(!sr.includes('floorM'), 'not the old painted floor');
});

test('the ride starts in Home\'s own canvas from Home\'s own camera: nothing is moved, hidden or lit up', () => {
    const s = body(sr, 'start'), b = body(sr, 'begin');
    assert.ok(s.includes("const cont = !!(G && G.mode === 'home' && pkey), c0 = cont ? { p: CAM.position.clone(), q: CAM.quaternion.clone(), f: CAM.fov } : null;"), 'Home was this world\'s picture a frame ago');
    assert.ok(s.indexOf('const cont =') < s.indexOf('if (used) renew();') && s.indexOf('size(); setHome();') < s.indexOf('if (c0) { CAM.position.copy(c0.p); CAM.quaternion.copy(c0.q); CAM.fov = c0.f; CAM.updateProjectionMatrix(); }'), 'the camera is kept across making the world ready');
    assert.ok(s.includes('PRK = PR0 = cont ? Math.max(1, R3.getPixelRatio()) : 0;'), 'at Home\'s own sharpness');
    assert.ok(s.includes('jglow.material.opacity = 0;'));
    assert.ok(s.includes('if (from && from.fly) flyOut(from.fly); else launch(from && from.spots);') && s.includes('on = true; step(0);'));
    assert.ok(b.includes("stay = !tour && H.classList.contains('aq-on')") && b.includes('const l = a.lend(u.gl, { stay }); if (!l) { busy = false; return; }'), 'on her aquarium Home the canvas stays under Home\'s own look');
    assert.ok(bw.includes('const stay = !!(o && o.stay && canvas.parentElement);') && bw.includes('if (!stay) host.appendChild(canvas); H.classList.add(\'bw3-lent\');'));
    assert.ok(bw.includes('if (l.stay && canvas.isConnected) { world.lend(false); return true; }'));
    assert.ok(css.includes('#lwRide.lr-stay { background: transparent; }'), 'the ride\'s layer is only its controls then');
    assert.ok(body(sr, 'placeStart').includes('screenAt(x, y, d, jel.position);') && !body(sr, 'placeStart').includes('Math.max(jel.position.y, .6)'), 'she starts exactly where Home showed her, even low over the water');
    /* 27 Dec 2026 (two-phone race fix): tap() now also waits and speaks when a start cannot
       happen at once; the start itself moved, unchanged, into tapNow(). Before: body(sr, 'tap') */
    assert.ok(body(sr, 'tapNow').includes("if (R && jelCv && !R.on()) { H.classList.remove('lr-wait'); begin(from, S); return true; }"), 'the world is made already: it begins in the very frame of the touch');
    assert.ok(body(sr, 'tap').includes('if (y0 ? !TAPW[y0] : !tapNow(at)) return false;') && body(sr, 'tap').includes('if (R && R.on()) return true;'), 'and tap() still goes straight to it when nothing is in the way');
    assert.ok(body(sr, 'spots').includes("if (H.classList.contains('aq-on') && !H.classList.contains('aq-holo')) return out;"), 'no sparkles for bubbles that are not showing');
});

test('the way home is a camera flight to Home\'s own view; Home takes over in that frame with her in it and its water\'s clock carried on', () => {
    const g = body(sr, 'goHome'), t = body(sr, 'homingTick'), ex = body(sr, 'exit'), la = body(sr, 'landed'), eye = body(sr, 'homeEye');
    /* 10 Dec, later: Home's eye and her place are asked in one place (homeEye), because Again flies the same way home */
    assert.ok(eye.includes('hs.ahead(); v = hs.view();') && eye.includes('spot = jh && jh.homeSpot ? jh.homeSpot() : null;') && ex.includes('h = homeEye(), v = h.v, spot = h.spot;') && ex.includes('going = !!(v && R.goHome(v, spot, landed));'), 'Home says which view it will show and where she will be');
    assert.ok(ex.includes('if (!going) { exitLight(); return; }'), 'the old way out is kept for where that cannot be');
    assert.ok(ex.includes("u.root.classList.add('lr-home');") && css.includes('#lwRide.lr-home { pointer-events: none; }'), 'the game\'s controls step aside at once');
    assert.ok(g.includes("G.mode = 'homing'; G.leaving = true; G.v = 0; homeG.visible = true;") && g.includes('if (PR0 && PRK !== PR0) { PRK = PR0; try { size(); } catch (e) { } }'), 'Home\'s sharpness again while still far out, not in the landing frame');
    assert.ok(t.includes('CAM.position.lerpVectors(m.p0, HM_P, e); CAM.quaternion.copy(m.q0).slerp(HM_Q, ease(clamp(u * 1.35, 0, 1)));') && t.includes('else jel.position.lerpVectors(m.j0, HM_E, e);'), 'she lands exactly where Home shows her (on the way she is kept in view: ride-again-no-cut)');
    assert.ok(t.includes('BL.k = lerp(BL.k, .4, e); BL.vg = lerp(BL.vg, .25, e); BL.comp.uniforms.fl.value = 0;') && t.includes('FOGW = Math.min(FOGW, 1 - e); SC.fog.color.lerp(fogC[0], e * e);'), 'the light and the air are Home\'s again by the time she lands');
    assert.ok(t.includes("if (u >= 1) { const d = m.done; G.hm = null; G.mode = 'home'; G.leaving = false; if (d) d(m); }"));
    const a = la.indexOf('hs.time(R.time())'), b = la.indexOf('R.stop(true)'), c = la.indexOf('jh.arrive()'), d = la.indexOf('a.unlend()');
    assert.ok(a > 0 && a < b && b < c && c < d, 'the clock, then the ride stops keeping its buffers, she is put into Home\'s world, and only then the world draws');
    assert.ok(body(sr, 'stop').includes('if (BL && !keep) { BL.main.setSize(2, 2);'), 'the buffers stay when Home draws with them in that very frame');
    assert.ok(/function arrive\(\) \{[\s\S]{0,700}?S\.api\.scene\.add\(S\.jelly\.group\); S\.h = seenH\(RD\.h\); \} S\.jelly\.group\.visible = true; place\(0\); S\.snap = true;/.test(jh), 'she is in Home\'s world before it draws: never a frame without her');
    assert.ok(body(sr, 'start').includes('if (!cont) { HT.t0 = SET.time ? SET.time() : 0;') && !/HT\.t0 = SET\.time \? SET\.time\(\) : 0; HT\.u0 = U\.time\.value;   \/\* his water runs on from where Home's was \*\/\n  \/\*/.test(sr), 'carrying on from a painted Home the water\'s clock is not set again');
});

/* Home's clock setter, run for real */
test('Home\'s clock takes the ride\'s time and stays inside its loop', () => {
    const m = hs.match(/time: (t => \{ if \(typeof t === 'number' && isFinite\(t\)\) T = \(\(t % LOOP\) \+ LOOP\) % LOOP; return T; \})/);
    assert.ok(m, 'the setter');
    const ctx = vm.createContext({});
    const time = vm.runInContext('var T = 5, LOOP = 1782; (' + m[1] + ')', ctx);
    assert.strictEqual(time(), 5, 'asked without a time: unchanged');
    assert.strictEqual(time(100.5), 100.5);
    assert.strictEqual(time(2000), 218);
    assert.strictEqual(time(-5), 1777);
    assert.strictEqual(time('7'), 1777, 'only numbers');
    assert.strictEqual(time(NaN), 1777);
    assert.ok(hs.includes('LOOP = 1782'));
});

/* the box that is "inside his home" for a free flight, run for real */
test('flying free back in through his arch is the way Home; on the way in his stream does not take her', () => {
    const m = sr.match(/const inHome = (p => Math\.abs\(p\.x\) < 9 && p\.y > -1 && p\.y < 15 && p\.z < -3 && p\.z > -\(PIC\.za - 6\));/);
    assert.ok(m);
    const inHome = vm.runInNewContext('var PIC = { za: 37.6 }; (' + m[1] + ')');
    assert.ok(inHome({ x: 0, y: 5, z: -15 }) && inHome({ x: -8, y: 0, z: -30 }), 'between the eye and the arch');
    assert.ok(!inHome({ x: 0, y: 5, z: -40 }) && !inHome({ x: 0, y: 5, z: -33 }), 'not in or past the arch itself');
    assert.ok(!inHome({ x: 0, y: 5, z: 0 }) && !inHome({ x: 12, y: 5, z: -15 }) && !inHome({ x: 0, y: 20, z: -15 }), 'not behind the eye, beside or above it');
    const f = body(sr, 'flyTick'), o = body(sr, 'flyOut');
    assert.ok(f.includes('if (!G.out && (G.fp.distanceTo(HC) > PIC.za + 14 || (G.out === false && G.t - G.fly0 > 5))) G.out = true;'), 'only once she has been out (or never left)');
    assert.ok(f.includes('if (G.out && !G.leaving && inHome(G.fp)) { hooks.exit(); return; }'));
    assert.ok(f.includes('tmp.set(0, 5, -PIC.za).sub(G.fp); const hd = tmp.length(), homeward = hd < 260 && tmp.dot(tmpN) > hd * .72;') && f.includes('if (n.d < 24 && G.t - G.flyT > .8 && !homeward) { toStream(n);'));
    assert.ok(o.includes("G.mode = 'fly';") && o.includes('G.out = false;') && o.includes('G.flyT = G.t + 2.4; G.fly0 = G.t;'), 'out of the home, free: his stream beside her does not take her until she is well out');
    assert.ok(f.indexOf('if (!G.portal && CAM.position.z < -PIC.za - 2) portal();') > 0 && body(sr, 'pullTick').includes('if (!G.portal && CAM.position.z < -PIC.za - 2) portal();'));
    /* 13 Dec 2026 (Emmanuel: "it flies off"): from Home every start is the launch into the stream, fly() included */
    assert.ok(sr.includes("tap: at => tap(at), fly: at => tap(at), exit,"));
});

test('she is one body: the ride takes Home\'s own and gives it back; a long press works with the menu up; the menu waits while she is out', () => {
    assert.ok(jh.includes('if (RD.jelly !== own || own.group.parent !== scene) { RD.jelly = own; RD.made = false; RD.key = key; RD.scene = scene; RD.pos = null; RD.h = seenH(S.h); RD.swim = S.swim; scene.add(own.group); }'), 'her heading and her swim stroke carry on');
    /* 10 Dec, later: her heading is handed over as the viewer sees it (seenH: Home counts depth into the picture, the ride towards you), so her lean in depth is right on both sides */
    assert.ok(jh.includes('if (S.jelly.group.parent !== S.api.scene) { S.api.scene.add(S.jelly.group); S.h = seenH(RD.h); S.scale = S.jelly.group.scale.x; }'));
    assert.ok(jh.includes("if (RD.jelly && RD.jelly !== own && RD.made) { try { RD.jelly.dispose(); } catch (e) { } }"), 'a body the ride made for itself is thrown away, never Home\'s');
    assert.ok(jh.includes("on = !!on; if (on && H.classList.contains('lr-on')) return;"));
    assert.ok(jh.includes("if (!S.riding && riding && S.holo) setHolo(false, 'ride');"));
    assert.ok(jh.includes("if (dn !== d || !S.on || (g2 && g2.max > 1)) return; if (S.holo) setHolo(false, 'hold');"));
    assert.ok(/homeSpot, arrive, rideFrom/.test(jh) || (jh.includes('homeSpot') && jh.includes('arrive') && jh.includes('rideFrom')));
});

test('the game\'s world is kept while Home draws with it and freed when Home has been away; a used course is made again unseen', () => {
    const f = body(sr, 'freeLater');
    assert.ok(f.includes('if (!R || R.on() || leaving) return;') && f.includes('if (performance.now() - paintT < KEEP_MS) { freeLater(60000); return; }') && sr.includes('const KEEP_MS = 600000;') && f.includes('}, ms || 60000);'));
    assert.ok(body(sr, 'homeMake').includes('R.compile(); if (homeShown) R.grownNow(); paintT = performance.now(); freeLater();'), 'made for Home without a ride: it still has an end');
    assert.ok(body(sr, 'homePaint').includes('if (ok) { paintT = performance.now(); homeShown = true; } else if (R && !R.on() && !freeT && !leaving && !busy) freeLater();'));
    /* 13 Dec 2026 (Emmanuel: "going back to the home ... has this weird restart game transition"): made again after Home was away, it is
       there at once, as Home left it: its stream does not grow out through the arch a second time */
    /* 13 Dec 2026: kept ten minutes after Home last drew with it (it was 45 s), so a visit to another tab comes back to the same world */
    assert.ok(sr.includes('grownNow: () => { if (on || homeK >= 1) return; grown(9); BL.k = .4; BL.vg = .25; },'), 'no second growing');
    assert.ok(body(sr, 'homePaint').includes('try { if (hs && hs.painted) hs.painted(ok || null); } catch (e) { }'), 'the frame the game cannot draw, Home draws its own');
    const ok = body(sr, 'homeOk');
    assert.ok(ok.includes("if (leaving || busy || RM() || !H.classList.contains('wh-on')) return false;") && ok.includes('(S.level && S.level() >= 2)'), 'not with reduced motion or in Calm mode: Home\'s own still picture');
    assert.ok(sr.includes('function renew() { if (!used) return; seed = seed0; used = false; buildCourse(); buildStrings(); buildWorld(); setHome(); }'), 'the same course: from Home nothing of it changes');
    assert.ok(body(sr, 'landed').includes('if (R && !R.on() && !busy && R.used()) R.renew();') && body(sr, 'start').includes('if (used) renew();'));
    /* 10 Dec, later: Again and the autoplay fly back and ride the same course (relaunch); a new one only behind the light, where Home's eye is not to be had */
    assert.strictEqual((sr.match(/fresh\(\); used = true;/g) || []).length, 1, 'a new course only behind the light, marked used');
    assert.ok(body(sr, 'relaunch').includes('if (used) renew(); else setHome();') && body(sr, 'relaunch').includes('used = true;'), 'Again: the same course made again, marked used');
});

test('the docs say it: one world, the camera only, and its limits', () => {
    const dec = read('DECISIONS.md'), arch = read('ARCHITECTURE.md'), map = read('SCREEN_MAP.md'), onb = read('ONBOARDING.md'), tst = read('TESTING.md');
    assert.ok(/## 10 Dec 2026: Home is the game's world/.test(dec) && dec.includes('paintHome') && /Limits, said plainly/.test(dec.slice(dec.indexOf("## 10 Dec 2026: Home is the game's world"))));
    assert.ok(arch.includes('Home in the game (10 Dec 2026)') && arch.includes('setPainter'));
    assert.ok(map.includes('Since 10 Dec 2026'));
    assert.ok(onb.includes('Home in the game (10 Dec 2026)'));
    assert.ok(tst.includes('tests/home-in-game.test.cjs'));
    assert.ok(!sr.includes('__lrCam') && !/DEBUG/.test(sr), 'no debug hook left in the ride');
});
