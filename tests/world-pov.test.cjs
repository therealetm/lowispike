/* World job (10 Dec 2026, Emmanuel): "That bubble is stuck on the screen ... it's not stuck in the world ... and the companion can't
   even play with the bubble off screen ... it should hide better among the other bubbles", and "change the camera's perspective to
   POV, so that I am now controlling my companion and seeing through its eyes ... move around the cave in every corner, through
   every pit, to every angle". Her pearl keeps its place in his home (jelly-things.js), and Through her eyes (stream-ride.js pov,
   entered from her page, misty-hub.js). */
const test = require('node:test'); const assert = require('node:assert'); const fs = require('fs'); const path = require('path'); const vm = require('vm');
const G = require('../jelly-things.js');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const SR = read('stream-ride.js'), HUB = read('misty-hub.js'), JT = read('jelly-things.js'), CSS = read('stream-ride.css');
const near = (a, b, e) => a.every((v, i) => Math.abs(v - b[i]) < (e || 1e-9));

test('the pearl is a place in his home: the same view gives the same spot back, a turned view moves it the other way, behind you it is gone', () => {
    const v0 = { yaw: 0, pitch: -0.1, tanX: 0.4, tanY: 0.7 }, asp = 0.46;
    for (const p of [[0, -0.46, 0.12], [-0.3, 0.2, 0.5], [0.4, -0.6, -0.2]]) assert.ok(near(G.fromHome(G.toHome(p, v0, asp), v0, asp), p, 1e-9), 'round trip ' + p);
    const q = G.toHome([0, -0.46, 0.12], v0, asp);
    const right = G.fromHome(q, { yaw: 0.3, pitch: -0.1, tanX: 0.4, tanY: 0.7 }, asp), left = G.fromHome(q, { yaw: -0.3, pitch: -0.1, tanX: 0.4, tanY: 0.7 }, asp);
    assert.ok(right[0] < -0.3 && left[0] > 0.3, 'looking right it goes left on the screen, looking left it goes right: ' + right[0] + ' ' + left[0]);
    assert.ok(Math.abs(G.fromHome(q, { yaw: 0.6, pitch: -0.1, tanX: 0.4, tanY: 0.7 }, asp)[0]) > asp, 'turn further and it is off the screen, where it was');
    assert.strictEqual(G.fromHome(q, { yaw: Math.PI, pitch: -0.1, tanX: 0.4, tanY: 0.7 }, asp), null, 'behind you');
    const up = G.fromHome(q, { yaw: 0, pitch: 0.2, tanX: 0.4, tanY: 0.7 }, asp); assert.ok(up[1] < -0.46, 'looking up it goes down on the screen');
});

test('anchored, out of view it stays where it is (no drifting back onto the screen); the edges only stop its own push', () => {
    const P = G.P, e = { asp: 0.46, inView: false, anchored: true };
    const o = { p: [-1.3, -0.46, 0.12], v: [0, 0, 0], held: false, out: 0 };
    for (let i = 0; i < 60 * 12; i++) G.stepPearl(o, 1 / 60, e);
    assert.ok(Math.abs(o.p[0] + 1.3) < 1e-9, 'it waits off screen, in its place: ' + o.p[0]); assert.ok(o.out > P.OUT_S);
    /* the view turned past it: it is beyond the edge, and stays there (not pushed in) */
    const past = { p: [0.5, -0.46, 0.12], v: [0, 0, 0], held: false, out: 0 }; G.stepPearl(past, 1 / 60, { asp: 0.46, inView: true, anchored: true });
    assert.ok(Math.abs(past.p[0] - 0.5) < 1e-6, 'the view moved it, not the water');
    /* its own push to the edge: it bounces back */
    const flung = { p: [0.3, -0.2, 0.12], v: [2, 0, 0], held: false, out: 0 }; let back = false;
    for (let i = 0; i < 120; i++) { G.stepPearl(flung, 1 / 60, { asp: 0.46, inView: true, anchored: true }); if (flung.v[0] < 0) back = true; }
    assert.ok(back && flung.p[0] <= 0.46 - P.PAD + 1e-9, 'bounced at the edge');
    /* without Home's panorama (no anchor) nothing changed: out of view it comes back after OUT_S */
    const old = { p: [-1.3, -0.46, 0.12], v: [0, 0, 0], held: false, out: 0 };
    for (let i = 0; i < 60 * 12; i++) G.stepPearl(old, 1 / 60, { asp: 0.46, inView: Math.abs(old.p[0]) <= 0.46 + 0.25 });
    assert.ok(Math.abs(old.p[0]) <= 0.46, 'unanchored it still drifts back in');
});

test('the pearl follows Home\'s view every frame, she can chase it off the screen, and it is fainter glass', () => {
    assert.match(JT, /const hv = look\(\); if \(o\.w && hv\) \{ const q = fromHome\(o\.w, hv, e\.vw\.asp\); if \(q\) o\.p = q; \}/);
    assert.match(JT, /o\.w = o\.here && hv \? toHome\(o\.p, hv, e\.vw\.asp\) : null;/);
    assert.match(JT, /o\.p = \[side \* Math\.min\(0\.2, c\.e\.vw\.asp \* 0\.45\), 0\.9, P\.Z_HOME\]; o\.w = null;/, 'a new drop is placed on the screen, then kept');
    assert.ok(read('jelly-home.js').includes('clamp(S.p[0], -(vw.asp + 14), vw.asp + 14)'), 'she swims beyond the edges of the screen when the menu is down');
    assert.ok(G.P.SEEN < 1 && G.P.FADE < 1, 'smaller and fainter than before');
    assert.ok(JT.includes("g.addColorStop(0.5, rgb(mix(A, WH, 0.2), 0.16))"), 'clear in the middle like the other bubbles');
});

test('through her eyes: inside his home, short of every wall, over his water, before the arch; at a wall she slides along it', () => {
    const i = SR.indexOf('function povKeep(p, out) {'), j = SR.indexOf('\n}\n', i) + 2;
    class V { constructor(x, y, z) { this.x = x || 0; this.y = y || 0; this.z = z || 0; } set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } }
    const ctx = vm.createContext({ Math, T3: { Vector3: V }, HC: new V(0, 1.6, 0), POV: { WALL: 0.55, FLOOR: 0.32, R: 31.6 }, clamp: (v, a, b) => v < a ? a : v > b ? b : v,
        FARD: (lon, lat) => (Math.abs(lon) < 0.5 ? 20 : 6) });   /* a home 20 m deep ahead, 6 m to the sides */
    vm.runInContext(SR.slice(i, j), ctx);
    const keep = (x, y, z) => { const v = new V(x, y, z), o = ctx.povKeep(v); return { v, o }; };
    let r = keep(0, 1.6, -5); assert.strictEqual(r.o, null, 'free water'); assert.deepStrictEqual([r.v.x, r.v.z], [0, -5]);
    r = keep(0, 1.6, -40); assert.ok(r.o && Math.abs(r.v.z + 19.45) < 1e-9, 'stops 0.55 m short of the far wall: ' + r.v.z);
    r = keep(10, 1.6, 0); assert.ok(r.o && Math.abs(r.v.x - 5.45) < 1e-9, 'and of the side wall');
    r = keep(0, -3, -2); assert.ok(r.v.y >= 0.32, 'never under his water');
    assert.match(SR, /const out = povKeep\(g\.p, tmpN\); if \(out\) \{ const k = g\.v\.dot\(out\); if \(k > 0\) g\.v\.addScaledVector\(out, -k\); \}/, 'at a wall it slides');
    assert.match(SR, /const far = panoDepth\(\); FARD = far;/, 'the wall is the same depth his home is built from');
    assert.match(SR, /const POV = \{ V: 3\.2, TURN: 1\.7, LIFT: 2\.2, WALL: \.55, FLOOR: \.32, R: PIC\.za - 6,/, 'before the arch');
});

test('through her eyes: the stick, swipes up and down, keys, play without hands; a tap does nothing; the X, Escape or Back takes her home', () => {
    assert.match(SR, /if \(G && G\.mode === 'pov' && joy\.id == null && e\.clientX < vw \* \.5 && e\.clientY > vh \* \.5\)/, 'the stick where the thumb lands, lower left');
    assert.match(SR, /if \(G\.mode === 'pov'\) \{ drag\.dx \+= dx \/ Math\.min\(vw, 520\); drag\.dy \+= dy \/ Math\.min\(vh, 760\); return; \}/);
    assert.match(SR, /g\.lift = clamp\(g\.lift - drag\.dy \* 9, -1\.5, 1\.5\)/, 'a swipe up lifts her');
    assert.match(SR, /else if \(k === ' '\) key\.up = true; else if \(k === 'Shift'\) key\.down = true;/);
    assert.match(SR, /hf \? \(ext\.go \? 1 : ext\.slow \? -1 : 0\) : 0/, 'the fast move swims ahead, the slow move back');
    assert.match(SR, /if \(G\.mode === 'pov'\) return;   \/\* through her eyes a tap does nothing/);
    assert.match(SR, /if \(G\.mode === 'pov'\) \{ hintTick\(\); povTick\(dt\); return; \}/);
    assert.match(SR, /if \(G\.mode === 'pov'\) \{ picM\.material\.uniforms\.keepK\.value = 0; RUN\.classList\.remove\('lr-pov'\); jel\.visible = true;/, 'home: she is there again');
    assert.match(SR, /if \(from && from\.pov\) povIn\(\); else if \(from && from\.fly\) flyOut\(from\.fly\);/);
    /* 27 Dec 2026: the plain start is tapNow() now (tap() also waits and speaks, which "through her eyes" must not: it answers yes or
       no in that frame, as before). Before: return tap(at); */
    assert.match(SR, /pov: at => \{ POVN = true; try \{ return tapNow\(at\); \} finally \{ POVN = false; \} \},/);
    assert.match(CSS, /#lwRide\.lr-pov \.lr-prog, #lwRide\.lr-pov \.lr-score,[^{]*\{ opacity: 0; pointer-events: none; \}/, 'no score, no clock');
    assert.match(CSS, /@media \(prefers-reduced-motion: reduce\) \{ #lwRide \.lr-joy \{ transition: none; \} \}/);
    for (const w of ['Through her eyes', 'Durch ihre Augen', 'A través de sus ojos', 'Left stick: swim and turn', 'Linker Stick: schwimmen und drehen', 'Stick izquierdo: nadar y girar']) assert.ok(SR.includes(w), w);
    assert.match(SR, /keep = max\(keep, 1\. - smoothstep\(2\. \+ keepK, 3\.2 \+ keepK, st\)\);/); assert.match(SR, /ku\.value = lerp\(ku\.value, POV\.KEEP,/, 'close to his stones his home stays, soft');
});

test('her page has Through her eyes, in three languages, and says why where it cannot be', () => {
    for (const w of ["T('Through her eyes', 'Durch ihre Augen', 'A través de sus ojos')", 'Needs the moving 3D home.', 'Braucht das bewegte 3D-Zuhause.', 'Necesita la casa 3D en movimiento.']) assert.ok(HUB.includes(w), w);
    assert.match(HUB, /h \+= SR && SR\.pov && !rm && w3 && w3\.state === 'ready' && !w3\.lost \? row\('pov'/);
    assert.match(HUB, /else if \(k === 'pov'\) \{ close\(\); setTimeout\(\(\) => povGo\(0\), 420\); \}/);
    assert.match(HUB, /function povGo\(n\) \{[\s\S]{0,300}ok = !!SR\.pov\(\);[\s\S]{0,80}if \(!ok && n < 8\) setTimeout/);
    assert.ok(!/\bxp\b|\bXP\b|LowiXP|award/i.test(SR.slice(SR.indexOf('function povIn()'), SR.indexOf('function joyPaint()'))), 'no XP through her eyes');
});
