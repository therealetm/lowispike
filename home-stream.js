/* LOWiSPIKE · Home is Emmanuel's stream (Dec 6 2026, Emmanuel: "Okay, I like it. You can now update my app, my actual app").
   The picture he painted (the cave, the stream, the window into the cosmos) fills the screen behind Misty and her ring of bubbles,
   and it is alive: his water flows forward along its own curve, away from you into the window, rippling and twinkling, while the
   rocks stay still ("it looks like the background is actually moving"). The flow is the one he approved in the stream mock-up.

   How: one full-screen quad drawn by the world's own WebGL (body-world-3d.js: one context, no second canvas), after the solid
   bloodstream and before every glass bubble and Misty's cell, which stay on top. The world is told how much of it the picture
   covers (LowiWorld3D.setCover): wholly covered, the solid cells are not drawn, and a tap never enters a place nobody can see.
   Pinch out and the picture fades: the bloodstream, its glowing places and the galaxy are all still there behind it, unchanged.
   While she flies out of her cell (drag her, or the autopilot), inside a place, flying in or out of one, out in the galaxy, or in
   any view but Home, it fades away: the world she flies through is the same as before. Back in her cell, it is Home again.

   Art (home-stream/): stream.jpg his picture; mask.webp G = his sparkles; flow.webp RG = the stream's direction in the picture,
   B = the water's soft outline; ripple.webp a tiling ripple texture.
   No 3D world (reduced motion, no WebGL, Save-Data): the same picture, still (body-world-3d.css). Calm 2+: the water stops.
   Calm 3+ (no background): not drawn, like the rest of the background.

   His window is open (6 Dec 2026, Emmanuel: "if we look far, it's still the picture background, not the actual background ...
   when you're chilling in the corner in that world, you get to still see what's going on back there ... the galaxy out there,
   the fusion of mine and the strings and the cellular world"): where his picture shows the window (mask B), it shows the world's
   own galaxy, live: the glass worlds, the strings between them, their cells. LowiWorld3D.sky draws it, from the picture's own
   camera placed just outside our bubble (skyPose: the place with the most of the galaxy in his window, worked out once from
   where the worlds are), into a small target the size of the window, about 20 times a second. The stream ride flies into the
   same galaxy from the same place (stream-ride.js), so the tap on her is seamless. Until the galaxy is ready (a second or two
   after the world opens) the window is its deep dark; then the galaxy fades in.
   His two pictures (6 Dec 2026, Emmanuel: "the iPad version is missing, so I sent you an image for the iPad ... You figure it
   out"): the tall one on every screen taller than wide (a phone, an iPad held upright), his wide one on a screen wider than tall
   (an iPad on its side, a computer). Turn the iPad and the other one comes as soon as its files are there (only then are they
   downloaded: a phone never loads the wide one). Each has its own camera, its own water and its own windows: in the wide one the
   galaxy shows through the arch the stream runs into, the window on the left behind its branches and the big one on the right.
   His wide one everywhere, sharp, and a tilt looks round it (later on 6 Dec 2026, Emmanuel sent it upscaled to 10K: "I really
   want it to be of high quality ... Even the iPhone version should use this image, because then people can, in the home screen,
   kind of like tilt to the left and to the right and see more of that whole home"): stream-wide-hd.webp is his upscale at
   3840 x 2144 (sharp on every phone and iPad; the 10K itself would not fit in a phone's memory), on every screen. A phone shows
   its middle; with Home's VR on (body-world-3d.js gyro: rig.gy), turning the phone slides it to its sides, as far as the picture
   reaches, and back with the phone. A tap on her to ride asks for the middle first (center()): it glides back, then the ride
   starts from exactly that picture, drawing Home's own texture (tex()). The tall one only stands in should the wide one not load.
   His home, in 3D (7 Dec 2026, Emmanuel: "the tilt is not perfect ... That cut through, it doesn't look sensible from the point of
   view of when he's chilling at home. There's no depth ... I should be able to swipe, to tilt to the left, to the right, to see what's
   on the other side ... The water, it should kind of give low gravity"): depth-wide.webp is how near each point of his picture is (a
   depth model run once on his upscale, its edges laid on the picture's own edges). Every point moves by its nearness: looking to a
   side slides the near rocks and water past the far ones, a slow breath opens the depth from the middle, and the galaxy in his
   window is the farthest of all, so the rock's edge slides over it like the rim of a real opening, in its own shadow, lit by the
   galaxy at its edge. A swipe on the picture (never on a bubble) looks round the whole of it, left and right, with a fling and a soft
   stop at its sides; tipping the phone looks round it too, the way his iOS wallpaper moves (devTilt: gravity only, so it never drifts
   or jumps, upright, lying down or in landscape), and when the phone is held still the middle comes back by itself. The tilt needs
   no button: an Android phone just tilts; an iPhone is asked once per launch, on the first touch of the picture itself (iOS asks only
   after a touch), and quietly checked first. Drops lift off his water, float up slowly, hang and sink back: the water of a light
   world. Calm 2+: no drops, no breath, no tilt.
   Probe: LowiHomeStream.look() -> { on, k, loaded, t, sky, set, pan, look, room, tilt, par, depth } */
(function () {
    'use strict';
    const W = window, D = document, H = D.documentElement;
    if (W.LowiHomeStream) return;
    const ART = 'home-stream/', LOOP = 1782;
    /* his pictures: each with its own camera (focal length f, the water's horizon hz, in picture pixels) and its windows into the
       galaxy: the box the galaxy is drawn for (padded round mask B, with room for the depth to slide it) and the ellipses that roughly
       fill its openings, with how much each counts when the view is chosen (pickView). The ride starts from the one Home shows (set()):
       where she sits on it (jpx), where it aims (aim) and climbs (heart: its portal's bright heart), how far out its walls stand (wall,
       stream-ride.js). kMax: the galaxy's sharpness at most, per picture pixel. dep: how near each point is (the wide one only). */
    const SETS = {
        tall: { name: 'tall', map: 'stream.jpg', mask: 'mask.webp', flow: 'flow.webp', kMax: 1.25, jpx: [415, 885], aim: [400, 450], heart: 410, galaxy: [454, 300],
            PIC: { w: 768, h: 1376, f: 982, cx: 384, cy: 688, hz: 572 },
            WIN: { x: 250, y: 122, w: 410, h: 490, cx: 454, cy: 365, rx: 192, ry: 231 } },
        wide: { name: 'wide', map: 'stream-wide-hd.webp', mask: 'mask-wide.webp', flow: 'flow-wide.webp', dep: 'depth-wide.webp', kMax: 1, jpx: [960, 492], aim: [962, 330], heart: 320, wall: { x: .2, a: 6, b: .1 }, galaxy: [965, 235],
            PIC: { w: 1920, h: 1072, f: 1000, cx: 960, cy: 536, hz: 380 },
            WIN: { x: 72, y: 0, w: 1740, h: 560, ell: [[300, 235, 190, 235, 0.7], [965, 300, 95, 130, 1], [1100, 240, 58, 150, 0.6], [1540, 250, 235, 250, 1]] } }
    };
    Object.keys(SETS).forEach(n => { const P = SETS[n].PIC; P.pitch = Math.atan((P.cy - P.hz) / P.f); });
    const keys = S => S.dep ? ['map', 'mask', 'flow', 'dep'] : ['map', 'mask', 'flow'];
    /* which picture: his wide one on every screen (a phone shows its middle; a swipe or a tilt looks round it); the tall one only
       stands in when the wide one cannot load (files(): onerror) */
    const pick = () => 'wide';
    /* the files of the picture for this screen start loading at once, before the 3D world is ready, so Home opens on the picture
       with no fade-in; the other picture's only when the screen turns */
    const sets = {}, rip = new Image();
    let ripOk = false, cur = pick(), T3 = null, api = null, mesh = null, U = null, offFrame = null, size = null, k = 0, T = 0, snapBy = 0;
    let poses = {}, skyRT = null, skyCam = null, skyQx = null, skyX = null, skyV = null, skyWant = false, skyLive = false, skyAcc = 0, skyN = 0, skyK = 0;
    rip.decoding = 'async'; rip.onload = () => { ripOk = true; const tx = U && U.caus.value; if (tx) tx.needsUpdate = true; }; rip.src = ART + 'ripple.webp';
    /* where you look across his picture (picture widths from its middle): a swipe moves it, a fling carries on, its sides stop it softly;
       the tilt adds to it. center() holds it in the middle for the ride, which starts from there. */
    const L = { x: 0, v: 0, down: false, t: 0 }, ROOM = { now: 0, pw: 1 };
    let panX = 0, parX = 0, parY = 0, holdTo = 0, seen = false, lastF = 0;
    const held = () => performance.now() < holdTo || H.classList.contains('lr-on') || H.classList.contains('lr-wait');
    function center() { holdTo = performance.now() + 1500; return mesh && mesh.visible && (Math.abs(panX) > 0.01 || Math.abs(parX) + Math.abs(parY) > 0.004) ? 400 : 0; }
    function files(name) {
        if (sets[name]) return sets[name];
        const S = SETS[name], o = sets[name] = { n: 0, need: keys(S).length, bad: false, img: {}, tex: null };
        keys(S).forEach(key => {
            const im = new Image(); im.decoding = 'async';
            im.onload = () => { o.n++; if (o.tex) o.tex[key].needsUpdate = true; };
            im.onerror = () => {
                /* no depth: the picture still shows, flat as before */
                if (key === 'dep') { o.noDep = true; o.n++; if (U && cur === name) U.uHasD.value = 0; return; }
                o.bad = true; if (name !== 'tall') files('tall');   /* the tall one stands in */
            };
            im.src = ART + S[key]; o.img[key] = im;
        });
        return o;
    }
    files(cur);
    const whole = o => o.n >= o.need;

    /* ---------- the tilt: like his iOS wallpaper ----------
       devTilt(alpha, beta, gamma, screen angle): which way is up, seen from the phone (gravity only: no compass, so nothing drifts and
       nothing jumps when the phone stands upright or lies in bed). h: tipped to the left (its left edge down, or its top leaning left
       when it stands) is +; v: how far it leans back. Tipped left it shows more of the left, tipped back more of the top, the same way
       his iOS wallpaper moves; the same in landscape (the screen's own turn is taken out). */
    function devTilt(alpha, beta, gamma, so) {
        if (![beta, gamma].every(v => typeof v === 'number' && isFinite(v))) return null;
        const R = Math.PI / 180, b = beta * R, g = gamma * R, t = (so || 0) * R;
        const ux = -Math.cos(b) * Math.sin(g), uy = Math.sin(b), uz = Math.cos(b) * Math.cos(g);
        const x = ux * Math.cos(t) - uy * Math.sin(t), y = ux * Math.sin(t) + uy * Math.cos(t);
        return { h: Math.atan2(x, Math.max(Math.abs(uz), 0.5)), v: Math.atan2(y, uz) };
    }
    const DOE = W.DeviceOrientationEvent, ASK = !!(DOE && typeof DOE.requestPermission === 'function'), TKEY = 'lowi.home.tilt';
    const TL = { on: false, ok: null, quiet: false, asked: false, raw: null, rawW: 0, rp: 0, rpW: 0, y: 0, p: 0, by: 0, bp: 0, snap: true };
    const said = () => { try { return W.localStorage.getItem(TKEY) || ''; } catch (e) { return ''; } };
    const say = v => { try { W.localStorage.setItem(TKEY, v); } catch (e) { } };
    const scrAngle = () => { try { const o = W.screen && W.screen.orientation; if (o && typeof o.angle === 'number') return o.angle; } catch (e) { } return +W.orientation || 0; };
    const unwrap = (a, b) => { let d = a - b; d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI; return d; };
    function onOrient(e) {
        const v = e ? devTilt(e.alpha, e.beta, e.gamma, scrAngle()) : null; if (!v) return;
        if (TL.raw == null) { TL.raw = v.h; TL.rp = v.v; } else { TL.raw += unwrap(v.h, TL.rawW); TL.rp += unwrap(v.v, TL.rpW); }
        TL.rawW = v.h; TL.rpW = v.v;
    }
    function tiltListen(on) {
        if (on === TL.on) return;
        TL.on = on; TL.raw = null; TL.snap = true;
        if (on) W.addEventListener('deviceorientation', onOrient); else W.removeEventListener('deviceorientation', onOrient);
    }
    const tiltOk = () => !!DOE && (!ASK || TL.ok === true);
    /* an iPhone: a quiet check once Home shows (no question: if motion is already allowed, the tilt just works) ... */
    function tiltQuiet() { if (!ASK || TL.quiet || TL.ok !== null) return; TL.quiet = true; try { DOE.requestPermission().then(r => { if (r === 'granted') TL.ok = true; }, () => { }); } catch (e) { } }
    /* ... and the question, once per launch, on the first touch of the picture itself; after two no's it is never asked again */
    function tiltAsk() {
        if (!ASK || TL.ok === true || TL.asked) return;
        const was = said(); if (was === 'no2') return;
        TL.asked = true;
        try { DOE.requestPermission().then(r => { TL.ok = r === 'granted'; say(TL.ok ? 'yes' : was === 'no' ? 'no2' : 'no'); }, () => { }); } catch (e) { }
    }
    let touchPic = false;
    if (D.addEventListener) {
        const cv = () => api && api.renderer && api.renderer.domElement;
        /* the picture itself: never a bubble (they are page buttons above it) */
        D.addEventListener('touchstart', e => { const c = cv(); touchPic = !!(c && e.touches && e.touches.length === 1 && e.target === c && wants()); }, { passive: true, capture: true });
        D.addEventListener('touchend', () => { if (touchPic) { touchPic = false; tiltAsk(); } }, { passive: true, capture: true });
        D.addEventListener('visibilitychange', () => { if (D.visibilityState === 'visible') { TL.snap = true; L.x = 0; L.v = 0; } });
        /* the screen turns: the tilt starts again from how the phone is held now */
        W.addEventListener('orientationchange', () => { TL.snap = true; TL.raw = null; });
        try { if (W.screen && W.screen.orientation && W.screen.orientation.addEventListener) W.screen.orientation.addEventListener('change', () => { TL.snap = true; TL.raw = null; }); } catch (e) { }
    }
    /* each frame: a light smoothing; held still (tipping slower than about 11 degrees a second) for a second and a half, the middle
       comes back over ~8 s; while it tips, or a moment after, it stays put (~40 s); never more than about 50 degrees from the middle */
    function tiltStep(d) {
        if (!TL.on || TL.raw == null) { TL.snap = true; return null; }
        if (TL.snap) { TL.y = TL.by = TL.raw; TL.p = TL.bp = TL.rp; TL.snap = false; TL.still = 0; }
        const a = 1 - Math.exp(-d / 0.06), y0 = TL.y, p0 = TL.p;
        TL.y += (TL.raw - TL.y) * a; TL.p += (TL.rp - TL.p) * a;
        TL.still = Math.hypot(TL.y - y0, TL.p - p0) / Math.max(d, 1e-3) < 0.2 ? (TL.still || 0) + d : 0;
        const b = 1 - Math.exp(-d / (TL.still > 1.5 ? 8 : 40));
        TL.by += (TL.y - TL.by) * b; TL.bp += (TL.p - TL.bp) * b;
        TL.by = Math.max(TL.y - 0.9, Math.min(TL.y + 0.9, TL.by)); TL.bp = Math.max(TL.p - 0.6, Math.min(TL.p + 0.6, TL.bp));
        return { dy: TL.y - TL.by, dp: TL.p - TL.bp };
    }

    /* ---------- a swipe on the picture (body-world-3d.js hands it over while the picture is Home) ---------- */
    function wants() { return !!(mesh && mesh.visible && k > 0.6 && api && homeView(api.rig) && !held()); }
    function drag(dx) {
        if (!wants()) return false;
        let s = -(+dx || 0) / ROOM.pw;
        if ((L.x > ROOM.now && s > 0) || (L.x < -ROOM.now && s < 0)) s *= 0.35;   /* past a side: it gives a little, then stops */
        L.x += s; L.v = 0; L.down = true; L.t = performance.now();
        return true;
    }
    function release(vx) { L.down = false; L.v = Math.max(-1.5, Math.min(1.5, -(+vx || 0) * 62.5 / ROOM.pw)); }
    const soft = (x, R) => { if (!(R > 0)) return 0; const a = Math.abs(x), c = 0.85 * R; return a <= c ? x : Math.sign(x) * (c + (R - c) * Math.tanh((a - c) / (R - c))); };

    const VS = 'varying vec2 vS; void main(){ vS = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }';
    const FS = [
        'uniform sampler2D map, mask, flow, caus, sky, dep; uniform float uT, uK, uA, uPA, uZ, uCut, uSk, uD0, uDol, uDrop, uHasD; uniform vec2 uPan, uPx, uPar; uniform vec4 uWin; uniform vec3 uBg; varying vec2 vS;',
        'float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
        /* the galaxy is drawn in the colours the screen shows: back to linear light before it is mixed in */
        'vec3 dec(vec3 c){ return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }',
        'float dp(vec2 u){ return mix(uD0, texture2D(dep, u).r, uHasD); }',
        'void main(){',
        /* cover the screen like a wallpaper, looking where you look */
        '  vec2 fit = uA < uPA ? vec2(uA / uPA, 1.) : vec2(1., uPA / uA), uv0 = (vS - .5) * fit / uZ + .5 + uPan;',
        '#ifdef HS_GL2',
        '  vec2 gX = dFdx(uv0), gY = dFdy(uv0);',
        '#endif',
        /* depth: a point of nearness n shows Po * (n - uD0) away; the screen shows the nearest point whose place lands here (a march
           from near to far through his depth map), so near rocks pass over what is behind them */
        '  vec2 Po = uPar + (vS - .5) * uDol, uv = uv0;',
        '  if (abs(Po.x) + abs(Po.y) > 1e-5) {',
        '    vec2 qp = uv0 - Po * (1. - uD0); float fp = dp(qp) - 1.;',
        '    for (int i = 1; i <= 10; i++) { float s = 1. - float(i) * .1; vec2 qi = uv0 - Po * (s - uD0); float fi = dp(qi) - s;',
        '      if (fi >= 0.) { uv = mix(qp, qi, fp / min(fp - fi, -1e-4)); break; } qp = qi; fp = fi; }',
        '  }',
        '  float inside = step(0., uv.x) * step(uv.x, 1.) * step(0., uv.y) * step(uv.y, 1.); uv = clamp(uv, vec2(.001), vec2(.999));',
        /* sizes in the tall picture's pixels (du; tu is the place in them), so the wide picture's water runs, ripples and twinkles the same */
        '  vec2 du = vec2(768., 1376.) / uPx, tu = uv / du;',
        /* the water only moves inside the stream (B), along the stream (RG): forward, away from you, into the window, unhurried */
        '  vec3 m = texture2D(mask, uv).rgb, fl = texture2D(flow, uv).rgb; float wm = fl.b; vec2 dir = (fl.rg * 2. - 1.) * vec2(-1., .558);',
        '  vec2 sp = (.003 + .045 * pow(1. - uv.y, 2.)) * 1.35 * du; float f0 = fract(uT / 2.3), f1 = fract(uT / 2.3 + .5), fw = abs(1. - 2. * f0);',
        '  vec2 q = tu * vec2(5., 2.8) - dir * uT * .045;',
        '  vec2 rp = vec2(texture2D(caus, q).r - texture2D(caus, q + vec2(.012, 0.)).r, texture2D(caus, q).r - texture2D(caus, q + vec2(0., .012)).r) * .012 * du * (1. - uv.y) * wm;',
        /* two phases crossfaded: the water runs on and never stretches */
        '  vec3 c = mix(TG(map, uv - dir * sp * f0 * wm + rp).rgb, TG(map, uv - dir * sp * f1 * wm + rp).rgb, fw);',
        '  vec2 g = vec2(tu.x * 4., tu.y * 2.2 - uT * .23); float rip = clamp(texture2D(caus, g).r * texture2D(caus, g * 1.6 + vec2(.31, -uT * .15)).r * 2.4, 0., 1.);',
        '  c += wm * (c * (rip * 1.1 - .25) + vec3(.25, .85, .9) * pow(rip, 3.) * .3);',
        /* his sparkles twinkle */
        '  float ph = h21(floor(tu * vec2(384., 688.))); c *= 1. + m.g * (sin(uT * (1.4 + ph * 2.6) + ph * 6.283) * .75 + .15);',
        /* his window: the live galaxy (or its deep dark until it is ready), the farthest thing there is (it moves with nearness 0), in
           the shadow of the rock round it (mb: the window seen blurred), whose edge its light catches */
        '  float pm = smoothstep(.3, .85, m.b) * uCut, mb = texture2D(mask, uv, 3.5).b;',
        /* what stands in his windows (the branches of the side ones) stands dark against the light behind it, as in his painting */
        '  c *= 1. - .5 * smoothstep(.5, .9, mb) * (1. - m.b) * uCut * uSk;',
        '  if (pm > .001) {',
        '    vec2 uf = uv0 + Po * uD0, su = vec2((uf.x - uWin.x) / uWin.z, 1. - (1. - uf.y - uWin.y) / uWin.w);',
        '    c = mix(c, mix(uBg, dec(texture2D(sky, clamp(su, vec2(.001), vec2(.999))).rgb), uSk) * (.4 + .6 * smoothstep(.4, .95, mb)), pm);',
        '  }',
        '  c += vec3(.07, .16, .30) * smoothstep(.05, .4, mb - m.b) * (1. - smoothstep(.45, .75, mb)) * uCut * uSk * .8;',
        /* a light world: drops lift off his water, float up slowly, hang and sink back; the smallest are motes of light */
        '  if (uDrop > .001) {',
        '    float sc = uPx.y / 1072.; vec2 pp = uv * uPx;',
        '    for (int l = 0; l < 3; l++) {',
        '      float fk = float(l); vec2 cs = (fk < .5 ? vec2(64., 180.) : fk < 1.5 ? vec2(40., 120.) : vec2(26., 80.)) * sc, of = fk * vec2(23., 37.) * sc;',
        '      vec2 id = floor((pp + of) / cs); float r1 = h21(id + fk * 7.31);',
        '      if (r1 > .5) continue;',
        '      float r2 = h21(id * 1.7 + 3.1 + fk), r3 = h21(id * 2.3 + 9.2 - fk);',
        '      vec2 base = (id + vec2(.3 + .4 * r3, .02)) * cs - of, bu = base / uPx;',
        '      if (texture2D(flow, bu).b < .6) continue;',
        '      float nb = dp(bu), life = 6.5 + 5. * r2, age = fract(uT / life + r3 * 3.7);',
        '      float rad = (fk < .5 ? 11. : fk < 1.5 ? 6. : 2.4) * (.3 + .9 * nb * nb) * sc, hgt = (cs.y - rad * 3.) * (.4 + r1);',
        '      vec2 p = base + vec2((r2 - .5) * .2 * cs.x * age + sin(uT * .8 + r3 * 6.28) * 1.4 * sc, rad + hgt * 4. * age * (1. - age));',
        '      vec2 dd = (pp - p) / rad; float wb = 1. + .09 * sin(uT * 3.7 + r2 * 31.); dd *= vec2(wb, 1. / wb); float rr = dot(dd, dd);',
        '      if (rr < 1.) {',
        '        float a = smoothstep(0., .1, age) * (1. - smoothstep(.86, 1., age)) * (1. - smoothstep(.72, 1., rr)) * uDrop;',
        '        vec3 dc = fk > 1.5 ? vec3(.45, .9, 1.) * (1.2 - rr) : TL(map, (p - dd * rad * 2.4) / uPx).rgb * 1.25 + vec3(.01, .04, .05) + vec3(.35, .7, .9) * smoothstep(.45, 1., rr) * .4 + vec3(1.) * smoothstep(.2, 0., length(dd - vec2(-.35, .42))) * .9;',
        '        c = mix(c, dc, a);',
        '      }',
        '    }',
        '  }',
        '  gl_FragColor = linearToOutputTexel(vec4(c, uK * inside));',
        '}'
    ].join('\n');

    const sm = (a, b, x) => { const v = Math.max(0, Math.min(1, (x - a) / (b - a))); return v * v * (3 - 2 * v); };
    function calmLv() { try { const G = W.LowiGalaxyStill; return G && G.level ? (G.level() | 0) : 0; } catch (e) { return 0; } }
    /* Home's own view only: not inside a place or on the way in or out of one, not while she flies out of her cell (you drag her,
       or the autopilot: misty-flight.js, she steers toward the glowing places, so they must be seen), not out in the galaxy */
    function homeView(r) {
        if (!r || r.mode !== 'home') return false;
        const c = H.classList;
        return !(c.contains('wh-away') || c.contains('bwr-in') || c.contains('bwr-warping') || c.contains('mf-on') || c.contains('wh-padfly') || c.contains('mf-galaxy'));
    }

    function texFor(name) {
        const o = files(name);
        if (o.tex) return o.tex;
        o.tex = {};
        keys(SETS[name]).forEach(key => {
            const tx = new T3.Texture(o.img[key]);
            tx.colorSpace = key === 'map' ? T3.SRGBColorSpace : T3.NoColorSpace;
            /* the depth and the flow are only ever seen larger than they are: no smaller copies (none needed, and none to mix up) */
            if (key === 'dep' || key === 'flow') { tx.generateMipmaps = false; tx.minFilter = T3.LinearFilter; }
            if (o.img[key].complete && o.img[key].naturalWidth) tx.needsUpdate = true;
            o.tex[key] = tx;
        });
        return o.tex;
    }
    /* the picture on screen, its camera and its windows; the galaxy fades in again in the new windows */
    function useSet(name) {
        const S = SETS[name], P = S.PIC, Wn = S.WIN, tx = texFor(name), v = U.uWin.value, o = sets[name];
        cur = name;
        U.map.value = tx.map; U.mask.value = tx.mask; U.flow.value = tx.flow; U.dep.value = tx.dep || null;
        U.uHasD.value = tx.dep && !o.noDep ? 1 : 0;
        U.uPA.value = P.w / P.h; U.uPx.value.set(P.w, P.h);
        v.x = Wn.x / P.w; v.y = Wn.y / P.h; v.z = Wn.w / P.w; v.w = Wn.h / P.h;
        skyLive = false; skyK = 0; U.uSk.value = 0;
        if (skyCam) skyAim();
    }

    function build(a) {
        const THREE = T3 = a.THREE;
        U = { map: { value: null }, mask: { value: null }, flow: { value: null }, caus: { value: null }, uT: { value: 0 }, uK: { value: 0 }, uA: { value: 1 }, uPA: { value: 1 }, uZ: { value: 1.06 }, uPan: { value: new THREE.Vector2() }, uPx: { value: new THREE.Vector2() },
            sky: { value: null }, uCut: { value: 0 }, uSk: { value: 0 }, uWin: { value: { x: 0, y: 0, z: 1, w: 1 } }, uBg: { value: { x: 0.0015, y: 0.0048, z: 0.0232 } },
            dep: { value: null }, uD0: { value: 0.42 }, uDol: { value: 0 }, uDrop: { value: 0 }, uHasD: { value: 0 }, uPar: { value: new THREE.Vector2() } };
        if (THREE.Vector4) U.uWin.value = new THREE.Vector4(0, 0, 1, 1);
        if (THREE.Vector3) U.uBg.value = new THREE.Vector3(0.0015, 0.0048, 0.0232);   /* the galaxy's deep dark (#050f2a) in linear light */
        const ct = new THREE.Texture(rip);
        ct.colorSpace = THREE.SRGBColorSpace; ct.wrapS = ct.wrapT = THREE.MirroredRepeatWrapping;
        if (ripOk) ct.needsUpdate = true;
        U.caus.value = ct;
        useSet(cur);
        /* WebGL 2 reads his picture with the slope of the screen, not of the depth's jumps (no soft seam along a rock's edge), and the
           drops at full size; WebGL 1 reads it plainly */
        const gl2 = !!(a.renderer && a.renderer.capabilities && a.renderer.capabilities.isWebGL2);
        const pre = gl2 ? '#define HS_GL2\n#define TG(s, u) texture2DGradEXT(s, u, gX, gY)\n#define TL(s, u) texture2DLodEXT(s, u, 0.)\n' : '#define TG(s, u) texture2D(s, u)\n#define TL(s, u) texture2D(s, u)\n';
        const mat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: pre + FS, transparent: true, depthTest: false, depthWrite: false });
        mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
        mesh.name = 'lowi-home-stream'; mesh.frustumCulled = false; mesh.renderOrder = -50; mesh.visible = false;
        size = new THREE.Vector2();
    }

    function attach(a) {
        if (!a || !a.THREE || !a.scene || !a.onFrame || !a.rig) return false;
        if (api === a && mesh && mesh.parent === a.scene) return true;
        if (!mesh) build(a);
        if (mesh.parent && mesh.parent !== a.scene) mesh.parent.remove(mesh);
        if (!mesh.parent) a.scene.add(mesh);
        if (offFrame) { try { offFrame(); } catch (e) { } }
        api = a; offFrame = a.onFrame(frame);
        snapBy = performance.now() + 600;
        skyLater();
        return true;
    }

    /* where his window looks: from just outside our bubble (a few distances, all round, a little above and below), looking out, the
       view whose window holds the most of the galaxy: glass worlds big enough to see and not so close that one fills it, more for
       two in view that a string joins. Worked out once from where the worlds are (the same every time on the same phone). */
    function pickView(ws, top, S, band) {
        S = S || SETS[cur];
        const PIC = S.PIC, WIN = S.WIN, E = WIN.ell || [[WIN.cx, WIN.cy, WIN.rx, WIN.ry, 1]];
        const cp = Math.cos(PIC.pitch), sp = Math.sin(PIC.pitch), all = [];
        let best = null;
        for (const d of [50, 62, 78, 100, 130]) for (let ai = 0; ai < 24; ai++) for (const oy of [-60, -30, 0, 30]) {
            const a = ai * Math.PI / 12, ox = Math.sin(a) * d, oz = Math.cos(a) * d;
            if (ws.some(w => Math.hypot(w.x - ox, w.y - oy, w.z - oz) < w.r + 10)) continue;
            for (const dl of [-0.9, -0.6, -0.3, 0, 0.3, 0.6, 0.9]) {
                const psi = a + Math.PI + dl, cs = Math.cos(psi), sn = Math.sin(psi), vis = [];
                let sc = 0;
                ws.forEach(w => {
                    const x = w.x - ox, y = w.y - oy, z = w.z - oz, x1 = x * cs - z * sn, z1 = x * sn + z * cs, y2 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
                    if (-z2 < 1) return;
                    const px = PIC.cx + PIC.f * x1 / -z2, py = PIC.cy - PIC.f * y2 / -z2, rho = PIC.f * w.r / Math.hypot(x, y, z);
                    let v = 0, arc = false;
                    E.forEach(e => {
                        /* a window off the sides of a narrow screen (a phone at rest) counts less: the middle is what it shows first, the
                           sides what a swipe or a tilt shows (7 Dec 2026: you can look round his whole picture) */
                        const wt = band && (e[0] < band[0] || e[0] > band[1]) ? e[4] * 0.3 : e[4];
                        v = Math.max(v, (1 - Math.pow((px - e[0]) / e[2], 2) - Math.pow((py - e[1]) / e[3], 2)) * wt);
                    });
                    /* a world so close that its glass would sweep across a window as a big arc, wherever its centre is */
                    if (rho > 170 && px + rho > WIN.x && px - rho < WIN.x + WIN.w && py + rho > WIN.y && py - rho < WIN.y + WIN.h) arc = true;
                    if (arc) sc -= 1.5;
                    if (v <= 0) return;
                    const g = rho < 8 ? 0.15 * rho / 8 : rho < 45 ? 0.15 + 0.85 * (rho - 8) / 37 : rho < 140 ? 1 : rho < 200 ? (200 - rho) / 60 : -1;
                    sc += v * g; vis.push(w);
                });
                for (let i = 0; i < vis.length; i++) for (let j = i + 1; j < vis.length; j++) { const A = vis[i], B = vis[j]; if (Math.hypot(A.x - B.x, A.y - B.y, A.z - B.z) < 270) sc += 0.2; }
                if (top) all.push({ sc: +sc.toFixed(3), o: [ox, oy, oz], psi });
                if (!best || sc > best.sc + 1e-9) best = { sc, o: [ox, oy, oz], psi };
            }
        }
        if (top) return all.sort((a, b) => b.sc - a.sc).slice(0, top);
        return best ? { o: best.o, psi: best.psi, sc: +best.sc.toFixed(3) } : { o: [0, 0, 60], psi: Math.PI, sc: 0 };
    }
    /* the part of his picture a resting Home shows, in picture pixels, when the screen is narrower than it (a phone: its middle) */
    function shown(S) {
        const P = S.PIC, rd = api && api.renderer && size ? api.renderer.getSize(size) : null, r = rd ? rd.x / Math.max(1, rd.y) : 0;
        if (!(r > 0) || r >= P.w / P.h) return null;
        const half = 0.5 * (r / (P.w / P.h)) / 1.06 * P.w;
        return [Math.round((P.cx - half) / 50) * 50, Math.round((P.cx + half) / 50) * 50];
    }
    /* worked out once per picture (and the part of it on screen) from where the worlds are (the same every time on the same phone) */
    function skyPose() {
        const S = SETS[cur], band = shown(S), key = cur + (band ? ':' + band.join('-') : '');
        if (poses[key]) return poses[key];
        const a = api || W.LowiWorld3D;
        if (!a || typeof a.skyWorlds !== 'function') return null;
        const ws = a.skyWorlds();
        if (!ws || ws.length < 2) return null;
        const pz = poses[key] = pickView(ws, 0, S, band);
        /* the deep sky's brightest galaxy in the middle window, a little above its middle (the bubbles sit lower) */
        try { if (a.skyAim) a.skyAim(skyDir(S, pz, S.galaxy || [S.PIC.cx, S.PIC.cy * 0.5])); } catch (e) { }
        return pz;
    }
    /* the direction, in the worlds' own frame, that a point of his picture looks along from a view (the same camera as pickView) */
    function skyDir(S, p, at) {
        const P = S.PIC, rx = (at[0] - P.cx) / P.f, ry = (P.cy - at[1]) / P.f, cp = Math.cos(P.pitch), sp = Math.sin(P.pitch);
        const y1 = ry * cp - sp, z1 = -ry * sp - cp, cs = Math.cos(p.psi), sn = Math.sin(p.psi);
        return [rx * cs + z1 * sn, y1, -rx * sn + z1 * cs];
    }
    /* the galaxy is built and its graphics readied in a quiet moment just after Home opens (never during the ride), then drawn */
    function skyLater() {
        if (skyWant || !api || typeof api.sky !== 'function') return;
        const go = () => {
            if (!api) return;
            if (api.lent && api.lent()) { setTimeout(go, 2000); return; }
            try { if (api.skyWarm) api.skyWarm(); } catch (e) { }
            skyWant = true;
        };
        setTimeout(() => { if (W.requestIdleCallback) W.requestIdleCallback(go, { timeout: 1500 }); else go(); }, 900);
    }
    function skyMake() {
        const THREE = api.THREE;
        if (!THREE.WebGLRenderTarget || !THREE.PerspectiveCamera || !THREE.Quaternion) return false;
        skyCam = new THREE.PerspectiveCamera(70, 1, 0.5, 2600);
        skyQx = new THREE.Quaternion(); skyX = new THREE.Vector3(1, 0, 0); skyV = new THREE.Vector2();
        skyRT = new THREE.WebGLRenderTarget(2, 2, { depthBuffer: true });
        skyAim();
        U.sky.value = skyRT.texture;
        return true;
    }
    /* the picture's own camera, only its windows' box */
    function skyAim() {
        const S = SETS[cur], PIC = S.PIC, WIN = S.WIN;
        skyCam.fov = 2 * Math.atan(PIC.cy / PIC.f) * 180 / Math.PI; skyCam.aspect = PIC.w / PIC.h;
        skyCam.setViewOffset(PIC.w, PIC.h, WIN.x, WIN.y, WIN.w, WIN.h);
        skyQx.setFromAxisAngle(skyX, -PIC.pitch);
        skyN = 0; skySize();
    }
    /* about one window pixel per screen pixel, at most kMax per picture pixel */
    function skySize() {
        if (!skyRT || !api.renderer.getDrawingBufferSize) return;
        const S = SETS[cur], PIC = S.PIC, WIN = S.WIN;
        const v = api.renderer.getDrawingBufferSize(skyV), kk = Math.max(0.6, Math.min(S.kMax, Math.max(v.y / PIC.h, v.x / PIC.w) * 1.06));
        if (Math.abs(kk - skyN) < 0.12 * skyN) return;
        skyN = kk; skyRT.setSize(Math.round(WIN.w * kk), Math.round(WIN.h * kk));
    }
    function skyTick(d) {
        if (!skyWant || !api || typeof api.sky !== 'function') return;
        if (!skyRT && !skyMake()) { skyWant = false; return; }
        U.uCut.value = 1;
        skyAcc += d;
        if (skyLive && skyAcc < 0.045) { U.uSk.value = skyK = Math.min(1, skyK + d * 1.2); return; }
        skyAcc = 0;
        const p = skyPose(); if (!p) return;
        skySize();
        skyCam.position.set(p.o[0], p.o[1], p.o[2]);
        skyCam.quaternion.setFromAxisAngle(skyCam.up, p.psi).multiply(skyQx);
        if (api.sky(skyCam, skyRT, performance.now() / 1000)) skyLive = true;
        if (skyLive) U.uSk.value = skyK = Math.min(1, skyK + d * 1.2);
    }

    function frame(d) {
        if (!api || !mesh) return;
        api.renderer.getSize(size);
        /* his wide one as soon as its files are there; one that cannot load gives way to the tall one */
        const fit = pick();
        if (fit !== cur && whole(files(fit))) useSet(fit);
        else if (sets[cur].bad && cur !== 'tall' && whole(files('tall'))) useSet('tall');
        const r = api.rig, rest = r.homeRest || (r.homeDist || 3.2) * 1.4, ready = whole(sets[cur]) && ripOk, hv = homeView(r);
        const want = ready && hv ? 1 - sm(rest * 1.1, rest * 1.8, r.dist) : 0;
        /* ready as the world opens: no fade-in. Later (a slow first download) it fades in over half a second. */
        if (ready && snapBy && performance.now() < snapBy) k = want; else k += (want - k) * Math.min(1, d * 5);
        if (ready) snapBy = 0;
        if (Math.abs(want - k) < 0.002) k = want;
        mesh.visible = k > 0.002;
        if (api.setCover) api.setCover(k);
        const calm = calmLv();
        /* the phone's tilt is only listened to while his picture shows */
        tiltListen(mesh.visible && hv && calm < 2 && tiltOk());
        if (!mesh.visible) { seen = false; return; }
        /* back on Home (or back from the ride, or from another app: no frames for a while): it looks at the middle again */
        const nowMs = performance.now();
        if (nowMs - lastF > 1000) seen = false;
        lastF = nowMs;
        if (!seen) { seen = true; L.x = 0; L.v = 0; L.down = false; panX = 0; parX = parY = 0; TL.snap = true; tiltQuiet(); }
        if (calm < 2) T = (T + d) % LOOP;
        /* pinch in comes a little closer to the water; pinch out pulls it back as it fades */
        const z = r.dist < rest ? Math.min(1.4, Math.pow(rest / r.dist, 0.6)) : Math.max(0.94, Math.pow(rest / r.dist, 0.3));
        U.uT.value = T; U.uK.value = k; U.uA.value = size.x / Math.max(1, size.y);
        U.uZ.value = (1.06 + 0.006 * Math.sin(T * 0.35)) * z;
        /* how far it can look each way without an edge showing (a phone: about three screens of his picture) */
        const fx = Math.min(1, U.uA.value / U.uPA.value), fy = Math.min(1, U.uPA.value / U.uA.value);
        const room = Math.max(0, (1 - fx / U.uZ.value) / 2 - 0.003), vroom = Math.max(0, (1 - fy / U.uZ.value) / 2 - 0.003);
        ROOM.now = room; ROOM.pw = Math.max(1, size.x * U.uZ.value / fx);
        const hold = held();
        /* the swipe: a fling glides on and slows; past a side it springs back */
        if (hold) { L.x *= Math.exp(-d * 10); L.v = 0; L.down = false; }
        else if (L.down && performance.now() - L.t > 2500) L.down = false;
        if (!hold && !L.down) {
            L.x += L.v * d; L.v *= Math.exp(-d * 2.6);
            const over = L.x > room ? L.x - room : L.x < -room ? L.x + room : 0;
            if (over) { L.x -= over * Math.min(1, d * 9); L.v *= Math.exp(-d * 14); }
            if (Math.abs(L.v) < 2e-4) L.v = 0;
        }
        /* the tilt: tipped left it shows the left (about 30 degrees reaches the side), leaned back a little more of the top */
        const tl = calm < 2 ? tiltStep(d) : null;
        if (hold) TL.snap = true;
        const tx = tl && !hold ? -tl.dy * room / 0.5 : 0, ty = tl && !hold ? -tl.dp * vroom / 0.3 : 0;
        const ax = hold ? 0 : soft(L.x + tx, room), ay = hold ? 0 : soft(ty, vroom);
        const ka = hold ? Math.min(1, d * 10) : 1;
        panX += (ax - panX) * ka;
        const panY = soft(ay + Math.sin(T * 0.21) * 0.003, vroom);
        U.uPan.value.set(Math.max(-room, Math.min(room, panX + Math.sin(T * 0.13) * 0.004 * (room > 0.01 ? 1 : 0))), Math.max(-vroom, Math.min(vroom, panY)));
        /* depth: looking to a side moves you a little that way too, so the near rocks pass over the far ones; at rest it breathes */
        const still = calm >= 2;
        const px = still || !(room > 0) ? 0 : -0.03 * Math.max(-1, Math.min(1, panX / room)), py = still || !(vroom > 0) ? 0 : -0.02 * Math.max(-1, Math.min(1, panY / vroom));
        parX += (px - parX) * Math.min(1, d * 12); parY += (py - parY) * Math.min(1, d * 8);
        U.uPar.value.set(parX, parY);
        U.uDol.value = still ? 0 : 0.022 * Math.sin(T * 0.35);
        U.uDrop.value = still ? 0 : 1;
        if (calm < 3) skyTick(d);
    }

    if (W.LowiWorld3D && W.LowiWorld3D.ready) attach(W.LowiWorld3D);
    W.addEventListener('lowi:world3d-ready', e => attach((e && e.detail) || W.LowiWorld3D));
    /* the picture's texture, once it is whole, for the ride to draw the same one (one copy of his big picture on the GPU, not two) */
    const tex = name => { const o = sets[name]; return o && o.tex && whole(o) && !o.bad && o.img.map.naturalWidth ? o.tex.map : null; };
    W.LowiHomeStream = { look: () => ({ on: !!(mesh && mesh.visible), k: +k.toFixed(3), loaded: sets[cur].n + (ripOk ? 1 : 0), t: +T.toFixed(2), sky: +skyK.toFixed(2), set: cur, pan: +panX.toFixed(3),
            look: +L.x.toFixed(3), room: +ROOM.now.toFixed(3), tilt: TL.on ? (TL.raw == null ? 'wait' : 'on') : DOE ? (ASK && TL.ok !== true ? 'ask' : 'off') : 'none', par: [+parX.toFixed(4), +parY.toFixed(4)], depth: U ? U.uHasD.value : 0 }),
        skyPose, skyDir, pickView, set: () => SETS[cur], center, tex, wants, drag, release, devTilt, SETS, PIC: SETS.tall.PIC, WIN: SETS.tall.WIN };
})();
