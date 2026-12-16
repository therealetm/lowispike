/* LOWiSPIKE · Home is Misty's home, in 3D (7 Dec 2026, Emmanuel: "Can't you use code or something else to just recreate the
   environment so that the quality is just perfect? ... Maybe recreate the whole thing in 3D", and earlier the same day: "I should be
   able to swipe, to tilt to the left, to the right, to see what's on the other side, to the left of me, to the right of me").
   His painting rebuilt as a real place (tools/home3d/home3d.py, path traced in Blender) and seen from where you sit beside Misty, the
   whole way round: the dark trunks with their glowing veins, the wet stones, his stream running away from you into the arch, and in
   every opening the world's own galaxy, live ("when you're chilling in the corner in that world, you get to still see what's going on
   back there"). It fills the screen behind Misty and her ring of bubbles, and it is alive: his water flows forward along the
   stream's own curve, away from you into the arch, rippling and glittering; slow pulses of light climb the veins; the lights
   twinkle, each on its own beat; drops lift off the water, hang and sink back (the water of a light world).

   Looking round: a swipe on it (never on a bubble) looks all the way round, and up and down, with a fling that glides on; tipping the
   phone looks round it too, the way his iOS wallpaper moves (devTilt: gravity only, so it never drifts or jumps, upright, lying down
   or in landscape), and when the phone is held still the view comes back by itself. The tilt needs no button: an Android phone just
   tilts; an iPhone is asked once per launch, on the first touch of the picture itself (iOS asks only after a touch), and quietly
   checked first. Every point knows how far it is, so as you look and as it breathes the near stones pass over the far ones, and
   the galaxy is the farthest of all.

   How: one full-screen quad drawn by the world's own WebGL (body-world-3d.js: one context, no second canvas), after the solid
   bloodstream and before every glass bubble and Misty's cell, which stay on top. Each pixel looks along its own ray into the
   panorama. The world is told how much it covers (LowiWorld3D.setCover): wholly covered, the solid cells are not drawn, and a tap
   never enters a place nobody can see. Until 9 Dec 2026 a pinch out faded it into the bloodstream and the galaxy behind it; since
   then a pinch on Home only zooms the home itself (zoom(), below) and that view opens only when she flies out of her cell. While she flies out of her cell (drag her, or the autopilot), inside a place, flying in or out of one, out in the
   galaxy, or in any view but Home, it is not drawn. Back in her cell, it is Home again, looking ahead.

   Art (home-stream/, made by tools/home3d/pack.py): home-front.webp the sharp band in front of you (lon -80..80, lat -62..56 degrees,
   24 pixels a degree), home-round.webp the whole sphere, softer; alpha 0 where the galaxy shows. home-front-aux / home-round-aux:
   R his water, G the glowing veins, B how far (log, 0.5 to 150 m, 255 = the galaxy). ripple.webp a tiling ripple. home-still.webp
   Home as one still picture (no 3D world: reduced motion, no WebGL, Save-Data: body-world-3d.css). Calm 2+: the water stops, no
   drops, no breath, no tilt. Calm 3+ (no background): not drawn, like the rest of the background.

   The galaxy in the openings: LowiWorld3D.sky draws it from just outside our bubble (skyPose: the place with the most of the galaxy
   in the openings, worked out once from where the worlds are), looking where you look, about 20 times a second (at once while you
   turn); each pixel finds its own direction in it, so it holds still while you look round. Until it is ready (a second or two after
   the world opens) the openings are its deep dark; then it fades in. The stream ride (stream-ride.js) starts in this same home, from
   this same view, drawing these same pictures (pano(): one copy on the GPU), and flies into the same galaxy from the same place.
   Probe: LowiHomeStream.look() -> { on, k, loaded, t, sky, set, yaw, pitch, look, tilt, par, depth } */
(function () {
    'use strict';
    const W = window, D = document, H = D.documentElement;
    if (W.LowiHomeStream) return;
    const ART = 'home-stream/', LOOP = 1782, DEG = Math.PI / 180, HZ_MIN = 0.62, HZ_MAX = 1.5;
    /* the panorama (pack.py): its files, the band the sharp one covers (degrees: lon from, to, lat from, to) and its size, how high
       the eye is over the water (metres), and where the arch opens (lon, lat: the deep sky's brightest galaxy is turned there) */
    const PANO = { name: 'pano', files: { front: 'home-front.webp', frontAux: 'home-front-aux.webp', round: 'home-round.webp', roundAux: 'home-round-aux.webp' },
        band: [-80, 80, -62, 56], px: [3840, 2832], eye: 1.6, arch: [0, 12], exp: 1.06 };
    /* where the sphere is open to the galaxy (pack.py SKY): 5 degree cells, 72 a row from lon -180, rows from the top (lat 90) down;
       only the top 19 rows have any (below them is the ground) */
    const SKY = 'H////A/////4f////5/////8/////9/////+///////////+///////////+////v//3////////f//z//7//3//f//z//3//n//P//z//z//n/+P//z//z//n/+P//z//z//n/+P//x//z//j/+Pv/x//j/wz/8P//4//j8Az/8Pf/4//n4Bz/8ff/4//n8Hz/8ff+8f/n8Ax/wef+YH+HMAAAAABgAAAAA';
    const OPEN = (() => {
        const B = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/', out = new Uint8Array(36 * 72);
        let acc = 0, n = 0, i = 0;
        for (const ch of SKY) {
            const v = B.indexOf(ch); if (v < 0) continue;
            acc = (acc << 6) | v; n += 6;
            while (n >= 8) { n -= 8; const by = (acc >> n) & 255; for (let k = 7; k >= 0 && i < out.length; k--) out[i++] = (by >> k) & 1; }
            acc &= (1 << n) - 1;
        }
        return out;
    })();
    const open = (lon, lat) => { const i = Math.max(0, Math.min(71, Math.floor((lon + 180) / 5))), j = Math.max(0, Math.min(35, Math.floor((90 - lat) / 5))); return OPEN[j * 72 + i] === 1; };
    const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    /* Home's view of it: about 70 degrees top to bottom on a phone, about 82 across on a screen wider than tall, a little down on a
       phone (the stream at the bottom, the arch above Misty), nearly level on its side. The ride starts from this same view (rest()). */
    const TX = Math.tan(41 * DEG), TY = Math.tan(35 * DEG), PMIN = -50 * DEG, PMAX = 45 * DEG;
    const restPitch = (w, h) => (w > h ? -2 : -5) * DEG;
    function rest(w, h) { w = Math.max(1, +w || 1); h = Math.max(1, +h || 1); const f = Math.max(h / (2 * TY), w / (2 * TX)); return { yaw: 0, pitch: restPitch(w, h), tanX: w / 2 / f, tanY: h / 2 / f }; }

    /* the files start loading at once, before the 3D world is ready, so Home opens on its home with no fade-in */
    const P = { n: 0, need: 4, bad: false, img: {}, tex: null }, rip = new Image();
    let ripOk = false, T3 = null, api = null, mesh = null, U = null, offFrame = null, size = null, k = 0, T = 0, snapBy = 0;
    const TINT = { water: [1, 1, 1, 0], stone: [1, 1, 1, 0], leaf: [1, 1, 1, 0], old: [1, 1, 1, 0], spread: [0, 0, 0, 0], kind: 0 };   /* the garden's colour drops (tint(), below) */
    let pose = null, poseKey = '', skyRT = null, skyCam = null, skyQx = null, skyV = null, skyWant = false, skyLive = false, skyAcc = 0, skyN = 0, skyK = 0;
    const SK = { yaw: 0, pitch: 0, tanY: 0 };
    rip.decoding = 'async'; rip.onload = () => { ripOk = true; const tx = U && U.caus.value; if (tx) tx.needsUpdate = true; }; rip.src = ART + 'ripple.webp';
    Object.keys(PANO.files).forEach(key => {
        const im = new Image(); im.decoding = 'async';
        im.onload = () => { P.n++; if (P.tex) P.tex[key].needsUpdate = true; };
        im.onerror = () => { P.bad = true; };   /* no home in 3D: the bloodstream world shows, as before there was one */
        im.src = ART + PANO.files[key]; P.img[key] = im;
    });
    const whole = () => P.n >= P.need && !P.bad;

    /* where you look: the swipe's yaw (all the way round) and pitch, a fling carrying on; the tilt adds to it. center() brings it back
       ahead for the ride, which starts from there. VW: what the screen shows this frame. */
    const L = { yaw: 0, pitch: 0, vy: 0, vp: 0, down: false, t: 0 }, VW = { yaw: 0, pitch: -5 * DEG, tanX: 0.32, tanY: 0.7, f: 600, rest: -5 * DEG };
    let holdTo = 0, seen = false, lastF = 0, looked = false;
    /* 16 Dec 2026 (owner: "when I open my app, the camera opens and shows something completely different than, you know, where it's
       supposed to be showing"): every opening looks ahead at her, also back from another app (the phone kept the app in the
       background): fresh is set while the app was away and the first frame back looks ahead (front()). cut counts these openings, so
       jelly-home.js knows the view did not turn in the world (she is put in front of you, not carried off). Back from another tab of
       the app it still looks where it looked (13 Dec 2026). */
    let fresh = false, cut = 0;
    function front() {
        L.yaw = L.pitch = L.vy = L.vp = 0; L.down = false; VW.yaw = 0; VW.pitch = VW.rest; HZ = 1; TL.snap = true; TL.raw = null; cut++;
    }
    const EO = { x: 0, y: 0, z: 0 };
    const held = () => performance.now() < holdTo || H.classList.contains('lr-on') || H.classList.contains('lr-wait');
    /* 10 Dec 2026: the ride flies home with the camera (stream-ride.js exit): this is the view Home will show on its first frame
       back (ahead, at rest, its breath where the time stands), told now so the camera can land on it exactly */
    function ahead() {
        L.yaw = L.pitch = L.vy = L.vp = 0; L.down = false; TL.snap = true; holdTo = 0;
        const still = calmLv() >= 2; VW.yaw = 0; VW.pitch = VW.rest + (still ? 0 : Math.sin(T * 0.21) * 0.003);
        EO.x = EO.y = 0; EO.z = still ? 0 : 0.035 * Math.sin(T * 0.35); if (U) U.uEo.value.set(0, 0, -EO.z);
    }
    function center() { holdTo = performance.now() + 1500; return mesh && mesh.visible && (Math.abs(wrapA(VW.yaw)) > 0.01 || Math.abs(VW.pitch - VW.rest) > 0.01) ? 400 : 0; }

    /* ---------- the tilt: like his iOS wallpaper ----------
       devTilt(alpha, beta, gamma, screen angle): which way is up, seen from the phone (gravity only: no compass, so nothing drifts and
       nothing jumps when the phone stands upright or lies in bed). h: tipped to the left (its left edge down, or its top leaning left
       when it stands) is +; v: how far it leans back. Tipped left it looks left, leaned back it looks up, the same way his iOS
       wallpaper moves; the same in landscape (the screen's own turn is taken out). */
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
        D.addEventListener('visibilitychange', () => { if (D.visibilityState === 'visible') { TL.snap = true; TL.raw = null; L.vy = L.vp = 0; } else fresh = true; });
        /* the page brought back whole from the browser's memory (an installed app reopened): an opening too */
        W.addEventListener('pageshow', e => { if (e && e.persisted) { fresh = true; TL.snap = true; TL.raw = null; } });
        /* the screen turns: the tilt starts again from how the phone is held now */
        W.addEventListener('orientationchange', () => { TL.snap = true; TL.raw = null; });
        try { if (W.screen && W.screen.orientation && W.screen.orientation.addEventListener) W.screen.orientation.addEventListener('change', () => { TL.snap = true; TL.raw = null; }); } catch (e) { }
    }
    /* each frame: a light smoothing; held still (tipping slower than about 11 degrees a second) for a second and a half, the view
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

    /* ---------- a swipe on the picture (body-world-3d.js hands it over while Home shows its home) ----------
       the home follows the finger: dragged right it turns to the left, dragged down you look up; all the way round, and up and down to
       about 45 degrees above and 50 below the horizon, where it gives a little and springs back */
    function wants() { return !!(mesh && mesh.visible && k > 0.6 && api && homeView(api.rig) && !held()); }
    /* 10 Dec 2026, Home in the game (stream-ride.js): his home covers the world wholly, so the ride's own world may draw it (inHome);
       while it does, this picture is not drawn a second time and its own galaxy picture is not made (painted) */
    let painted = false, ownMat = null, paintMat = null;
    function inHome() { return !!(mesh && mesh.visible && k > 0.998 && api && homeView(api.rig)); }
    /* tex: the picture the ride's world drew for this frame (its buffer, in the screen's own colours), or null: Home draws its own again */
    function setPainted(tex) {
        if (!mesh || !T3) return;
        if (!ownMat) ownMat = mesh.material;
        /* 9 Dec 2026: the garden's colour drops tint the ride's picture of his home too (PAINT_FS); the uniforms are Home's own (shared) */
        if (tex && !paintMat) paintMat = new T3.ShaderMaterial({ uniforms: Object.assign({}, U, { t: { value: null } }), vertexShader: VS, fragmentShader: PAINT_FS, transparent: true, depthTest: false, depthWrite: false });
        if (tex) paintMat.uniforms.t.value = tex;
        painted = !!tex; const m = painted ? paintMat : ownMat; if (mesh.material !== m) mesh.material = m;
    }
    /* 9 Dec 2026 (Emmanuel: "if I pinch to zoom out ... all of a sudden I'm in the galaxy. Yeah, you gotta turn that completely off ...
       Pinching zoom out zooms you out of that 3D home"): while Home shows his home, a pinch (or the wheel) only widens or narrows the
       view of the home itself (HZ, 0.62 to 1.5); it never pulls the camera back into the old galaxy view. f > 1 = out. */
    let HZ = 1;
    function zoom(f) { if (!wants() || !(f > 0) || !isFinite(f)) return false; HZ = clamp(HZ / f, HZ_MIN, HZ_MAX); return true; }
    function drag(dx, dy) {
        if (!wants()) return false;
        const f = Math.max(1, VW.f);
        L.yaw = wrapA(L.yaw - (+dx || 0) / f);
        let s = (+dy || 0) / f;
        const p = VW.rest + L.pitch;
        if ((p > PMAX && s > 0) || (p < PMIN && s < 0)) s *= 0.35;
        L.pitch += s; L.vy = L.vp = 0; L.down = true; L.t = performance.now();
        return true;
    }
    function release(vx, vy) { const f = Math.max(1, VW.f); L.down = false; L.vy = clamp(-(+vx || 0) * 62.5 / f, -4, 4); L.vp = clamp((+vy || 0) * 62.5 / f, -2, 2); }
    const soft = (x, R) => { if (!(R > 0)) return 0; const a = Math.abs(x), c = 0.85 * R; return a <= c ? x : Math.sign(x) * (c + (R - c) * Math.tanh((a - c) / (R - c))); };

    /* ---------- the look of his home along a ray: shared with the ride (pano().glsl), so the tap on her changes nothing ----------
       ll: a direction's longitude and latitude (forward is 0, right is +, up is +); panoC / panoA: the colour (alpha 0 = the galaxy)
       and the passes there, the sharp band in front blended into the softer sphere over 2 degrees; panoD: how far; sxs: the middle of
       his stream y metres ahead (home3d.py sx) */
    const GLSL = [
        'uniform sampler2D tF, tFA, tR, tRA, caus; uniform float uT, uEye, uFlow; uniform vec4 uBand;',
        'float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
        'vec2 ll(vec3 d){ return vec2(atan(d.x, -d.z), asin(clamp(d.y, -1., 1.))); }',
        'vec2 bandUv(vec2 L){ return (L - uBand.xz) / (uBand.yw - uBand.xz); }',
        'float bandW(vec2 L){ vec2 a = min(L - uBand.xz, uBand.yw - L); return smoothstep(0., .035, min(a.x, a.y)); }',
        'vec2 roundUv(vec2 L){ return vec2(L.x / 6.2831853 + .5, L.y / 3.1415927 + .5); }',
        'vec4 panoC(vec2 L){ float w = bandW(L); vec4 r = texture2D(tR, roundUv(L)); return w > 0. ? mix(r, texture2D(tF, bandUv(L)), w) : r; }',
        'vec3 panoA(vec2 L){ float w = bandW(L); vec3 r = texture2D(tRA, roundUv(L)).rgb; return w > 0. ? mix(r, texture2D(tFA, bandUv(L)).rgb, w) : r; }',
        'float panoD(float b){ return b > .998 ? 1e4 : .5 * exp(b * 5.7262); }',
        'float sxs(float y){ return (.9 * sin(.17 * y + .3) + .4 * sin(.43 * y - .9)) * (1. - smoothstep(22., 34., y)); }',
        /* his water: the point on it this ray sees, moved back along the stream and crossfaded in two phases, so it runs on forward,
           away from you, never stretching; it wobbles with the ripples and the ripples shimmer (in metres on the water, so near and far
           run alike); the caustics are read for every pixel (their smaller copies need a steady slope) */
        'vec3 panoWater(vec3 d, vec3 c0, float wa){',
        '  float dy = min(d.y, -.01); vec3 P = d * (uEye / -dy); float yb = -P.z, rho = length(P.xz);',
        '  vec2 q = vec2(P.x * .7, yb * .3 - uT * .2), g = vec2(P.x * .45, yb * .2 - uT * .3);',
        '  float k0 = texture2D(caus, q).r, kx = texture2D(caus, q + vec2(.012, 0.)).r, ky = texture2D(caus, q + vec2(0., .012)).r;',
        '  float rip = clamp(texture2D(caus, g).r * texture2D(caus, g * 1.6 + vec2(.31, -uT * .15)).r * 2.4, 0., 1.);',
        '  wa *= step(d.y, -.01); if (wa < .01) return c0;',
        '  vec3 fd = normalize(vec3(sxs(yb + .5) - sxs(yb - .5), 0., -1.)), o = vec3(k0 - kx, 0., k0 - ky) * clamp(rho * .05, .02, .6);',
        '  float f0 = fract(uT / 2.3), f1 = fract(uT / 2.3 + .5), fw = abs(1. - 2. * f0), sp = clamp(rho * .06, .05, 2.5) * uFlow;',
        '  vec3 c = mix(panoC(ll(normalize(P - fd * sp * f0 + o))).rgb, panoC(ll(normalize(P - fd * sp * f1 + o))).rgb, fw);',
        '  c += c * (rip * 1.1 - .25) + vec3(.25, .85, .9) * pow(rip, 3.) * .3;',
        '  return mix(c0, c, wa);',
        '}',
        /* the lights twinkle: a point brighter than the pixels round it, each on its own beat */
        'vec3 panoSpark(vec2 L, vec3 c){',
        '  if (bandW(L) < .5) return c;',
        '  vec2 u = bandUv(L), px = vec2(1.5 / 3840., 1.5 / 2832.);',
        '  vec3 b = (texture2D(tF, u + vec2(px.x, 0.)).rgb + texture2D(tF, u - vec2(px.x, 0.)).rgb + texture2D(tF, u + vec2(0., px.y)).rgb + texture2D(tF, u - vec2(0., px.y)).rgb) * .25;',
        '  float sp = clamp((dot(c - b, vec3(.3, .55, .15)) - .03) * 7., 0., 1.), ph = h21(floor(u * vec2(1280., 944.)));',
        '  return c * (1. + sp * (sin(uT * (1.4 + ph * 2.6) + ph * 6.283) * .75 + .15) * uFlow);',
        '}',
        /* slow pulses of light climb the veins, each trunk on its own beat */
        'vec3 panoVein(vec3 d, float dist, float v, vec3 c){',
        '  if (v < .02) return c;',
        '  float h = uEye + d.y * min(dist, 60.), ph = h21(vec2(floor(atan(d.x, -d.z) * 12.), 1.7));',
        '  return c * (1. + v * (.2 + 1.3 * pow(.5 + .5 * sin(h * 1.3 - uT * 1.6 * uFlow + ph * 6.283), 8.)));',
        '}',
        /* all of it, for a direction from the eye: the colour, its alpha (0 = the galaxy), how far, and how much is water */
        'vec4 panoLook(vec3 d, out float dist, out float wat){',
        '  vec2 L = ll(d); vec4 col = panoC(L); vec3 ax = panoA(L); dist = panoD(ax.b); wat = ax.r;',
        '  vec3 c = panoWater(d, col.rgb, ax.r); c = panoSpark(L, c); c = panoVein(d, dist, ax.g, c);',
        '  return vec4(c, col.a);',
        '}',
        /* a light world: drops lift off his water, float up slowly, hang and sink back; the smallest are motes of light. They stand on
           a grid of the water round you (by direction and by the log of how far), so near and far have as many on the screen.
           10 Dec 2026: one function for Home's own picture and for the game's world when it draws his home (stream-ride.js), so they are
           the same drops in the same places: O is the eye (from the panorama's own eye, in metres), dir its ray */
        'uniform float uDrop;',
        'vec3 panoDrops(vec3 c, vec3 O, vec3 dir, float dist, float wat){',
        '  if (uDrop > .001 && dir.y < -.03 && wat > .3) {',
        '    float tw = (uEye + O.y) / -dir.y, ta = max((uEye + O.y - .75) / -dir.y, 0.);',
        '    vec3 Pw = O + dir * tw, Pa = O + dir * ta; float rB = length(Pw.xz), rA = max(length(Pa.xz), .4), az = atan(Pw.x, -Pw.z);',
        '    for (int l = 0; l < 2; l++) {',
        '      float fl = float(l), dl = fl < .5 ? .2 : .13, da = fl < .5 ? .05 : .03, R = fl < .5 ? .034 : .012, pr = fl < .5 ? .09 : .2;',
        '      float i0 = floor(log(rA) / dl), i1 = floor(log(rB) / dl), ja = floor(az / da), jb = ja + (fract(az / da) < .5 ? -1. : 1.);',
        '      for (int kk = 0; kk < 5; kk++) {',
        '        float ir = i0 + float(kk); if (ir > i1) break;',
        '        for (int m = 0; m < 2; m++) {',
        '          vec2 id = vec2(m == 0 ? ja : jb, ir); float r1 = h21(id + fl * 7.31); if (r1 > pr) continue;',
        '          float r2 = h21(id * 1.7 + 3.1 + fl), r3 = h21(id * 2.3 + 9.2 - fl), rho = exp((ir + .15 + .7 * r3) * dl), ph = (id.x + .15 + .7 * r2) * da;',
        '          vec3 base = vec3(sin(ph) * rho, -uEye, -cos(ph) * rho);',
        '          if (rho < 1.3 || panoA(ll(normalize(base))).r < .6) continue;',
        '          float life = 6.5 + 5. * r2, age = fract(uT / life + r3 * 3.7), hgt = (.12 + .4 * r1 / pr) * 4. * age * (1. - age);',
        '          vec3 C = base + vec3(sin(uT * .8 + r3 * 6.28) * .02, R + hgt, 0.), oc = O - C; float b = dot(oc, dir), disc = b * b - dot(oc, oc) + R * R;',
        '          if (disc <= 0.) continue;',
        '          float th = -b - sqrt(disc); if (th <= 0. || th > dist + .3) continue;',
        '          float rr = 1. - disc / (R * R), a = smoothstep(0., .1, age) * (1. - smoothstep(.86, 1., age)) * (1. - smoothstep(.72, 1., rr)) * uDrop;',
        '          vec3 n = normalize(O + dir * th - C);',
        '          vec3 dc = fl > .5 ? vec3(.45, .9, 1.) * (1.2 - rr) : panoC(ll(normalize(dir - n * .4))).rgb * 1.25 + vec3(.01, .04, .05) + vec3(.35, .7, .9) * smoothstep(.45, 1., rr) * .4 + vec3(1.) * pow(max(dot(n, normalize(vec3(-.35, .8, .45))), 0.), 24.) * .9;',
        '          c = mix(c, dc, a);',
        '        }',
        '      }',
        '    }',
        '  }',
        '  return c;',
        '}',
        /* 9 Dec 2026, the garden's colour drops (jelly-garden.js), one look for Home, for the ride's picture of Home and for the ride
           itself (stream-ride.js), so a drop stays whatever you do (Emmanuel: "Whatever watercolor I pick, it has to affect the whole
           world"). uTw / uTs / uTv: his water, the stones, the glowing veins (rgb in linear light, a = how strong; 0 = his own colours).
           uTc / uTo: while a new water colour spreads from where she mixes it in (x, z on the water, how far it has come, on), the
           water beyond it keeps the old one (uTo). uTk: the stones' material (Emmanuel: "Changing the colors of the stones ... looks
           lazy ... doesn't fit the world"): 1 moonstone (a milky sheen that shifts with the light), 2 ember rock (dark basalt with
           glowing cracks that breathe), 3 moss stone (soft moss in patches over the rock). Each keeps the rock's own light and shade. */
        'uniform vec4 uTw, uTs, uTv, uTo, uTc; uniform float uTk;',
        'float tn3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }',
        'float tv3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);',
        '  return mix(mix(mix(tn3(i), tn3(i + vec3(1., 0., 0.)), f.x), mix(tn3(i + vec3(0., 1., 0.)), tn3(i + vec3(1., 1., 0.)), f.x), f.y),',
        '    mix(mix(tn3(i + vec3(0., 0., 1.)), tn3(i + vec3(1., 0., 1.)), f.x), mix(tn3(i + vec3(0., 1., 1.)), tn3(i + vec3(1., 1., 1.)), f.x), f.y), f.z); }',
        'float tfb(vec3 p){ return tv3(p) * .55 + tv3(p * 2.03 + 1.7) * .3 + tv3(p * 4.1 + 3.1) * .15; }',
        'vec3 stoneMat(vec3 c, vec3 d, float dist, float m){',
        '  float lum = dot(c, vec3(.3, .55, .15)), sh = clamp(lum * 7., .12, 1.8); vec3 p = d * min(dist, 40.);',
        /* moonstone: a pale, milky stone with a blue-violet glow that moves over it as the light shifts */
        '  if (uTk < 1.5) { float ir = tfb(p * 2.2 + uT * .03), hl = smoothstep(.02, .22, lum);',
        '    float vein = 1. - smoothstep(.0, .025, abs(tfb(p * 1.7 + 4.) - .5));',
        '    vec3 milk = mix(vec3(.07, .085, .13), vec3(.15, .17, .24), tv3(p * 5.)) * sh * sh * .8;',
        '    vec3 glow = mix(vec3(.45, .35, 1.), vec3(.3, .8, 1.), ir) * smoothstep(.42, .7, ir) * (.15 + 1.6 * hl) * .9;',
        '    return mix(c, milk + glow + c * .75 + vec3(.5, .6, .8) * vein * .06 * sh, m); }',
        /* ember rock: dark basalt, thin glowing cracks deepest in its shadows, breathing slowly */
        '  if (uTk < 2.5) { float n = tfb(p * 3.4), w = abs(n - .5), cr = 1. - smoothstep(.0, .016, w), halo = 1. - smoothstep(.0, .07, w), dark = 1. - smoothstep(.0, .12, lum);',
        '    float br = .75 + .25 * sin(uT * 1.1 + n * 14.);',
        '    return mix(c, c * vec3(.4, .34, .36) + uTs.rgb * (cr * .75 + halo * .08) * (.35 + .65 * dark) * br, m); }',
        /* moss stone: soft, matte moss in patches over the rock, darker in its hollows */
        '  float n = tfb(p * 1.4), moss = smoothstep(.47, .62, n + (tv3(p * 22.) - .5) * .12), fz = tv3(p * 34.), f2 = tv3(p * 8. + 2.);',
        '  vec3 mc = mix(vec3(.02, .045, .012), mix(vec3(.06, .14, .03), uTs.rgb * .3, .5), .35 + .65 * f2) * sh * (.55 + .8 * fz);',
        '  return mix(c, mix(c * .85, mc, moss * .92), m);',
        '}',
        'vec3 homeTint(vec3 c, vec3 d, float wk, float al, float dist){',
        '  float vn = smoothstep(.05, .45, panoA(ll(d)).g), lum = dot(c, vec3(.3, .55, .15)); vec4 tw = uTw;',
        '  if (uTc.w > .5 && wk > .001) {',
        '    vec3 P = d * (uEye / -min(d.y, -.01)); vec2 q = P.xz - uTc.xy; float r = length(q) + sin(atan(q.y, q.x) * 5. + uT * .9) * .3 + sin(atan(q.y, q.x) * 11. - uT * 1.3) * .12;',
        '    float k = 1. - smoothstep(uTc.z - 1.2, uTc.z, r); tw = mix(uTo, uTw, k);',
        '    c += uTw.rgb * (lum * 3. + .01) * smoothstep(uTc.z - 1.4, uTc.z - .3, r) * (1. - smoothstep(uTc.z - .3, uTc.z + .2, r)) * wk * .8;',
        '  }',
        '  c = mix(c, tw.rgb * (lum * 2.3 + .004), wk * tw.a);',
        '  c = mix(c, uTv.rgb * lum * 2.1, vn * (1. - wk) * uTv.a);',
        '  float sm = (1. - wk) * (1. - vn) * smoothstep(.03, -.1, d.y) * al * uTs.a;',
        '  if (sm > .001) c = uTk > .5 ? stoneMat(c, d, dist, sm) : mix(c, uTs.rgb * (lum * 2.4 + .03), sm);',
        '  return c;',
        '}'
    ].join('\n');

    const VS = 'varying vec2 vS; void main(){ vS = position.xy; gl_Position = vec4(position.xy, 0., 1.); }';
    const FS = GLSL + '\n' + [
        'uniform sampler2D sky; uniform float uK, uSk, uExp; uniform vec3 uF, uR, uU, uEo, uBg; uniform vec2 uTan, uSkT; uniform mat3 uSkM; varying vec2 vS;',
        /* the galaxy is drawn in the colours the screen shows: back to linear light before it is mixed in */
        'vec3 dec(vec3 c){ return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }',
        'void main(){',
        '  vec3 dir = normalize(uF + uR * (vS.x * uTan.x) + uU * (vS.y * uTan.y)), hd = dir;',
        /* depth: the eye has moved a little (uEo, metres: a look to the side leans that way, the breath comes and goes); its ray is
           followed from near to far, in even steps of nearness, to the first place it passes behind what the panorama saw there, so
           near stones pass over what is behind them and the galaxy, farthest of all, moves least */
        '  if (dot(uEo, uEo) > 1e-7) {',
        '    vec3 pp = uEo + dir * .6; float fp = length(pp) - panoD(panoA(ll(normalize(pp))).b); bool hit = false;',
        '    for (int i = 1; i <= 10; i++) {',
        '      float t = 1. / max(1.6667 * (1. - float(i) * .1), .0025); vec3 p = uEo + dir * t; float f = length(p) - panoD(panoA(ll(normalize(p))).b);',
        '      if (f >= 0.) { hd = normalize(mix(pp, p, fp / min(fp - f, -1e-4))); hit = true; break; }',
        '      pp = p; fp = f;',
        '    }',
        '    if (!hit) hd = normalize(uEo + dir * 400.);',
        '  }',
        '  float dist, wat; vec4 lk = panoLook(hd, dist, wat); vec3 c = lk.rgb;',
        /* the garden's colour drops (homeTint, above; nothing is read while there are none) */
        '  if (uTw.a + uTs.a + uTv.a + uTo.a > .001) c = homeTint(c, hd, wat * step(hd.y, -.01), lk.a, dist);',
        /* the openings: the live galaxy (or its deep dark until it is ready), found by direction in its last picture */
        '  if (lk.a < .998) {',
        '    vec3 v = uSkM * dir, g = uBg;',
        '    if (v.z < -.01) { vec2 su = vec2(v.x / -v.z / uSkT.x, v.y / -v.z / uSkT.y) * .5 + .5;',
        '      if (su.x > 0. && su.x < 1. && su.y > 0. && su.y < 1.) g = mix(uBg, dec(texture2D(sky, su).rgb), uSk); }',
        '    c = mix(g, c, lk.a);',
        '  }',
        '  c = panoDrops(c, uEo, dir, dist, wat);',
        '  gl_FragColor = linearToOutputTexel(vec4(c * uExp, uK));',
        '}'
    ].join('\n');

    /* the picture the ride's world drew of his home (setPainted), with the garden's colour drops on it: the panorama says where his
       water, the veins and the stones are for each pixel; the picture is in the screen's colours, so it is tinted in linear light */
    const PAINT_FS = GLSL + '\n' + [
        'uniform sampler2D t; uniform vec3 uF, uR, uU; uniform vec2 uTan; varying vec2 vS;',
        'vec3 dec(vec3 c){ return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }',
        'vec3 enc(vec3 c){ return mix(c * 12.92, 1.055 * pow(max(c, vec3(0.)), vec3(1. / 2.4)) - .055, step(.0031308, c)); }',
        'void main(){',
        '  vec3 s = texture2D(t, vS * .5 + .5).rgb;',
        '  if (uTw.a + uTs.a + uTv.a + uTo.a > .001) {',
        '    vec3 dir = normalize(uF + uR * (vS.x * uTan.x) + uU * (vS.y * uTan.y)); vec2 L = ll(dir); vec3 ax = panoA(L); float al = panoC(L).a;',
        '    vec3 c = dec(s); float wk = ax.r * step(dir.y, -.01);',
        /* his stream runs on out through the arch, where the panorama has no water: there its own teal says where it is */
        '    wk = max(wk, (1. - al) * smoothstep(.015, .09, min(c.g, c.b) - c.r * 1.15) * smoothstep(.3, -.05, dir.y));',
        '    c = homeTint(c, dir, wk, al, panoD(ax.b));',
        '    s = enc(c);',
        '  }',
        '  gl_FragColor = vec4(s, 1.);',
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

    /* its pictures on the GPU, made once; they are only ever seen about their own size or larger, so no smaller copies */
    function texs() {
        if (P.tex) return P.tex;
        P.tex = {};
        Object.keys(PANO.files).forEach(key => {
            const tx = new T3.Texture(P.img[key]);
            tx.colorSpace = key === 'front' || key === 'round' ? T3.SRGBColorSpace : T3.NoColorSpace;
            tx.generateMipmaps = false; tx.minFilter = T3.LinearFilter; tx.magFilter = T3.LinearFilter;
            if (P.img[key].complete && P.img[key].naturalWidth) tx.needsUpdate = true;
            P.tex[key] = tx;
        });
        return P.tex;
    }
    const V3 = (THREE, x, y, z) => new THREE.Vector3(x || 0, y || 0, z || 0);
    function build(a) {
        const THREE = T3 = a.THREE, tx = texs(), b = PANO.band;
        U = { tF: { value: tx.front }, tFA: { value: tx.frontAux }, tR: { value: tx.round }, tRA: { value: tx.roundAux }, caus: { value: null }, sky: { value: null },
            uT: { value: 0 }, uK: { value: 0 }, uEye: { value: PANO.eye }, uFlow: { value: 1 }, uBand: { value: new THREE.Vector4(b[0] * DEG, b[1] * DEG, b[2] * DEG, b[3] * DEG) },
            uF: { value: V3(THREE, 0, 0, -1) }, uR: { value: V3(THREE, 1) }, uU: { value: V3(THREE, 0, 1) }, uEo: { value: V3(THREE) }, uTan: { value: new THREE.Vector2(0.4, 0.7) },
            uDrop: { value: 0 }, uSk: { value: 0 }, uExp: { value: PANO.exp }, uBg: { value: V3(THREE, 0.0015, 0.0048, 0.0232) },   /* the galaxy's deep dark (#050f2a) in linear light */
            uSkM: { value: new THREE.Matrix3() }, uSkT: { value: new THREE.Vector2(1, 1) },
            uTw: { value: new THREE.Vector4(TINT.water[0], TINT.water[1], TINT.water[2], TINT.water[3]) }, uTs: { value: new THREE.Vector4(TINT.stone[0], TINT.stone[1], TINT.stone[2], TINT.stone[3]) }, uTv: { value: new THREE.Vector4(TINT.leaf[0], TINT.leaf[1], TINT.leaf[2], TINT.leaf[3]) } , uTo: { value: new THREE.Vector4(TINT.old[0], TINT.old[1], TINT.old[2], TINT.old[3]) }, uTc: { value: new THREE.Vector4(TINT.spread[0], TINT.spread[1], TINT.spread[2], TINT.spread[3]) }, uTk: { value: TINT.kind } };
        const ct = new THREE.Texture(rip);
        ct.colorSpace = THREE.NoColorSpace; ct.wrapS = ct.wrapT = THREE.MirroredRepeatWrapping;
        if (ripOk) ct.needsUpdate = true;
        U.caus.value = ct;
        const mat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: FS, transparent: true, depthTest: false, depthWrite: false });
        mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
        mesh.name = 'lowi-home-stream'; mesh.frustumCulled = false; mesh.renderOrder = -50; mesh.visible = false;
        size = new THREE.Vector2();
    }

    function attach(a) {
        if (!a || !a.THREE || !a.scene || !a.onFrame || !a.rig) return false;
        if (api === a && mesh && mesh.parent === a.scene) return true;
        /* its sharp band is 3840 pixels wide: a graphics card that cannot hold it shows the bloodstream world instead */
        try { const mx = a.renderer && a.renderer.capabilities && a.renderer.capabilities.maxTextureSize; if (mx && mx < PANO.px[0]) P.bad = true; } catch (e) { }
        if (!mesh) build(a);
        if (mesh.parent && mesh.parent !== a.scene) mesh.parent.remove(mesh);
        if (!mesh.parent) a.scene.add(mesh);
        if (offFrame) { try { offFrame(); } catch (e) { } }
        api = a; offFrame = a.onFrame(frame);
        snapBy = performance.now() + 600;
        skyLater();
        return true;
    }

    /* where his openings look: from just outside our bubble (a few distances, all round, a little above and below), looking out, the
       view whose openings hold the most of the galaxy: glass worlds big enough to see and not so close that one fills the view, more
       for two in view that a string joins; one in the view Home rests on counts in full, one round about (a swipe or a tilt shows it)
       less. Worked out once from where the worlds are (the same every time on the same phone). box: the rest view (half its width,
       its lowest and highest latitude, degrees). */
    function restBox() {
        const lon = Math.atan(VW.tanX) / DEG, h = Math.atan(VW.tanY) / DEG, p = VW.rest / DEG;
        return [Math.round(lon), Math.round(p - h), Math.round(p + h)];
    }
    function pickView(ws, top, box) {
        box = box || restBox();
        const all = [];
        let best = null;
        for (const d of [50, 62, 78, 100, 130]) for (let ai = 0; ai < 24; ai++) for (const oy of [-60, -30, 0, 30]) {
            const a = ai * Math.PI / 12, ox = Math.sin(a) * d, oz = Math.cos(a) * d;
            if (ws.some(w => Math.hypot(w.x - ox, w.y - oy, w.z - oz) < w.r + 10)) continue;
            for (const dl of [-0.9, -0.6, -0.3, 0, 0.3, 0.6, 0.9]) {
                const psi = a + Math.PI + dl, cs = Math.cos(psi), sn = Math.sin(psi), vis = [];
                let sc = 0;
                ws.forEach(w => {
                    const x = w.x - ox, y = w.y - oy, z = w.z - oz, r = Math.hypot(x, y, z);
                    if (r < 1) return;
                    const hx = x * cs - z * sn, hz = x * sn + z * cs, lon = Math.atan2(hx, -hz) / DEG, lat = Math.asin(y / r) / DEG, rho = 1000 * w.r / r;
                    const inRest = Math.abs(lon) <= box[0] && lat >= box[1] && lat <= box[2];
                    /* a world so close that its glass would sweep across the view as a big arc, wherever its centre is */
                    if (rho > 170 && Math.abs(lon) <= box[0] + rho / 17 && lat >= box[1] - rho / 17 && lat <= box[2] + rho / 17) sc -= 1.5;
                    const v = open(lon, lat) ? (inRest ? 1 : 0.35) : 0;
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
    /* worked out once (for the rest view this screen shows) from where the worlds are; the deep sky's brightest galaxy is turned into
       the arch, a little above the stream */
    function skyPose() {
        const box = restBox(), key = box.join(':');
        if (pose && poseKey === key) return pose;
        const a = api || W.LowiWorld3D;
        if (!a || typeof a.skyWorlds !== 'function') return null;
        const ws = a.skyWorlds();
        if (!ws || ws.length < 2) return null;
        pose = pickView(ws, 0, box); poseKey = key;
        try { if (a.skyAim) a.skyAim(skyDir(pose, PANO.arch)); } catch (e) { }
        return pose;
    }
    /* the direction, in the worlds' own frame, that a direction of the home (lon, lat in degrees) looks along from a view */
    function skyDir(p, at) {
        const lo = at[0] * DEG, la = at[1] * DEG, x = Math.cos(la) * Math.sin(lo), y = Math.sin(la), z = -Math.cos(la) * Math.cos(lo), cs = Math.cos(p.psi), sn = Math.sin(p.psi);
        return [x * cs + z * sn, y, -x * sn + z * cs];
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
        skyQx = new THREE.Quaternion(); skyV = new THREE.Vector2();
        skyRT = new THREE.WebGLRenderTarget(2, 2, { depthBuffer: true });
        U.sky.value = skyRT.texture;
        return true;
    }
    /* about six galaxy pixels for every ten on the screen (it is soft and far), the view a quarter wider than the screen's */
    function skySize(tx, ty) {
        if (!skyRT || !api.renderer.getDrawingBufferSize) return;
        const v = api.renderer.getDrawingBufferSize(skyV), h = Math.min(1100, v.y * 0.6 * ty / Math.max(0.05, VW.tanY)), w = Math.min(1400, h * tx / ty);
        const kk = Math.round(w) * 4096 + Math.round(h);
        if (skyN && Math.abs(w - Math.floor(skyN / 4096)) < 0.12 * w && Math.abs(h - skyN % 4096) < 0.12 * h) return;
        skyN = kk; skyRT.setSize(Math.max(2, Math.round(w)), Math.max(2, Math.round(h)));
    }
    function skyTick(d) {
        if (!skyWant || !api || typeof api.sky !== 'function') return;
        if (!skyRT && !skyMake()) { skyWant = false; return; }
        skyAcc += d;
        const turned = Math.abs(wrapA(VW.yaw - SK.yaw)) + Math.abs(VW.pitch - SK.pitch) + Math.abs(VW.tanY - SK.tanY) * 2;
        if (skyLive && skyK < 1 && unseen()) skyK = 1;   /* not seen yet: no fade (below) */
        if (skyLive && skyAcc < 0.045 && turned < 0.035) { U.uSk.value = skyK = Math.min(1, skyK + d * 1.2); return; }
        skyAcc = 0;
        const p = skyPose(); if (!p) return;
        const tx = VW.tanX * 1.25 + 0.04, ty = VW.tanY * 1.25 + 0.04;
        skySize(tx, ty);
        skyCam.fov = 2 * Math.atan(ty) / DEG; skyCam.aspect = tx / ty; skyCam.updateProjectionMatrix();
        skyCam.position.set(p.o[0], p.o[1], p.o[2]);
        skyCam.quaternion.setFromAxisAngle(skyCam.up, p.psi - VW.yaw).multiply(skyQx.setFromAxisAngle(AXX(), VW.pitch));
        if (api.sky(skyCam, skyRT, performance.now() / 1000)) {
            skyLive = true; SK.yaw = VW.yaw; SK.pitch = VW.pitch; SK.tanY = VW.tanY;
            const cy = Math.cos(VW.yaw), sy = Math.sin(VW.yaw), cp = Math.cos(VW.pitch), sp = Math.sin(VW.pitch);
            /* home -> that picture's camera: its right, up and back, as rows */
            U.uSkM.value.set(cy, 0, sy, -sy * sp, cp, cy * sp, -sy * cp, -sp, cy * cp);
            U.uSkT.value.set(tx, ty);
        }
        if (skyLive) U.uSk.value = skyK = Math.min(1, skyK + d * 1.2);
    }
    /* 15 Dec 2026 (owner: a glitch for a split second when the app opens): until the world's canvas shows (body-world-3d.js attachHome
       waits for this picture, the galaxy in its openings and her), nobody sees it, so nothing fades in: the picture and the galaxy are
       simply there in its first frame. Before, the canvas came up while they still faded in (dark openings, the bloodstream's ring
       showing through), right over the still picture of the same world with its galaxy. */
    const unseen = () => { const st = D.querySelector ? D.querySelector('.bw3-stage') : null; return !!st && !st.classList.contains('bw3-live'); };
    let axx = null;
    const AXX = () => axx || (axx = new T3.Vector3(1, 0, 0));

    function frame(d) {
        if (!api || !mesh) return;
        api.renderer.getSize(size);
        const r = api.rig, rest0 = r.homeRest || (r.homeDist || 3.2) * 1.4, ready = whole() && ripOk, hv = homeView(r);
        const want = ready && hv ? 1 - sm(rest0 * 1.1, rest0 * 1.8, r.dist) : 0;
        /* ready as the world opens: no fade-in. Later (a slow first download) it fades in over half a second. */
        /* 13 Dec 2026 (Emmanuel: "You go to the home screen, it should look like an aquarium, like nothing changed"): back on Home from
           another tab (it was hidden, its pictures long loaded) it is there at once too, never faded in again */
        if (ready && ((snapBy && performance.now() < snapBy) || (k !== want && unseen()) || (looked && k < 0.002 && want > 0.5))) k = want; else k += (want - k) * Math.min(1, d * 5);
        if (ready) snapBy = 0;
        if (Math.abs(want - k) < 0.002) k = want;
        mesh.visible = k > 0.002;
        if (api.setCover) api.setCover(k);
        const calm = calmLv();
        /* the phone's tilt is only listened to while it shows */
        tiltListen(mesh.visible && hv && calm < 2 && tiltOk());
        if (!mesh.visible) { seen = false; return; }
        /* back on Home (or back from the ride, or from another app: no frames for a while): it looks ahead again */
        const nowMs = performance.now();
        if (nowMs - lastF > 1000) seen = false;
        lastF = nowMs;
        /* 13 Dec 2026 (Emmanuel: "It was chilling the whole time as you were gone"): only the first time it looks ahead; back on Home from
           another tab or app it looks where it looked (the ride looks ahead itself on its way home: ahead()) */
        if (!seen) { seen = true; if (!looked) { L.yaw = L.pitch = L.vy = L.vp = 0; L.down = false; VW.yaw = 0; VW.pitch = VW.rest; } looked = true; TL.snap = true; tiltQuiet(); }
        if (fresh && !D.hidden) { fresh = false; front(); }
        if (calm < 2) T = (T + d) % LOOP;
        /* pinch in comes a little closer; pinch out pulls it back as it fades */
        const z = r.dist < rest0 ? Math.min(1.4, Math.pow(rest0 / r.dist, 0.6)) : Math.max(0.94, Math.pow(rest0 / r.dist, 0.3));
        const sw = Math.max(1, size.x), sh = Math.max(1, size.y), rv = rest(sw, sh), f = Math.max(sh / (2 * TY), sw / (2 * TX)) * z * HZ;
        VW.f = f; VW.tanX = sw / 2 / f; VW.tanY = sh / 2 / f; VW.rest = rv.pitch;
        U.uT.value = T; U.uK.value = k; U.uTan.value.set(VW.tanX, VW.tanY);
        const hold = held();
        /* the swipe: a fling glides on and slows; past the top or the bottom it springs back; held (the ride), it glides ahead */
        if (hold) { const e = Math.exp(-d * 10); L.yaw = wrapA(L.yaw) * e; L.pitch *= e; L.vy = L.vp = 0; L.down = false; }
        else if (L.down && performance.now() - L.t > 2500) L.down = false;
        if (!hold && !L.down) {
            L.yaw = wrapA(L.yaw + L.vy * d); L.vy *= Math.exp(-d * 2.6);
            L.pitch += L.vp * d; L.vp *= Math.exp(-d * 2.6);
            const lo = PMIN - VW.rest, hi = PMAX - VW.rest, over = L.pitch > hi ? L.pitch - hi : L.pitch < lo ? L.pitch - lo : 0;
            if (over) { L.pitch -= over * Math.min(1, d * 9); L.vp *= Math.exp(-d * 14); }
            if (Math.abs(L.vy) < 2e-4) L.vy = 0;
            if (Math.abs(L.vp) < 2e-4) L.vp = 0;
        }
        /* the tilt: tipped left it looks left (tipped 20 degrees, about 25), leaned back it looks up */
        const tl = calm < 2 ? tiltStep(d) : null;
        if (hold) TL.snap = true;
        const ty = tl && !hold ? -tl.dy * 1.25 : 0, tp = tl && !hold ? soft(tl.dp * 0.7, 0.5) : 0;
        const ka = hold ? Math.min(1, d * 10) : 1;
        const yawT = wrapA(L.yaw + ty), pitT = clamp(VW.rest + L.pitch + tp + (calm < 2 ? Math.sin(T * 0.21) * 0.003 : 0), PMIN - 8 * DEG, PMAX + 8 * DEG);
        VW.yaw = wrapA(VW.yaw + wrapA(yawT - VW.yaw) * ka); VW.pitch += (pitT - VW.pitch) * ka;
        const cy = Math.cos(VW.yaw), sy = Math.sin(VW.yaw), cp = Math.cos(VW.pitch), sp = Math.sin(VW.pitch);
        U.uF.value.set(sy * cp, sp, -cy * cp); U.uR.value.set(cy, 0, sy); U.uU.value.set(-sy * sp, cp, cy * sp);
        /* depth: looking to a side leans you a little that way, looking up lifts you a little, and at rest it breathes in and out */
        const still = calm >= 2;
        const ex = still ? 0 : 0.07 * clamp(ty / 0.6, -1, 1), ey = still ? 0 : 0.03 * clamp(tp / 0.4, -1, 1), ez = still ? 0 : 0.035 * Math.sin(T * 0.35);
        const kp = Math.min(1, d * 8);
        EO.x += (ex - EO.x) * kp; EO.y += (ey - EO.y) * kp; EO.z = ez;
        U.uEo.value.set(cy * EO.x + sy * EO.z, EO.y, sy * EO.x - cy * EO.z);
        U.uDrop.value = still ? 0 : 1; U.uFlow.value = still ? 0 : 1;
        if (calm < 3 && !painted) skyTick(d);
    }

    if (W.LowiWorld3D && W.LowiWorld3D.ready) attach(W.LowiWorld3D);
    W.addEventListener('lowi:world3d-ready', e => attach((e && e.detail) || W.LowiWorld3D));
    /* its pictures, once whole, for the ride to draw the same ones (one copy on the GPU, not two); the ride never disposes them */
    const tex = name => (P.tex && whole() && P.img[name] && P.img[name].naturalWidth ? P.tex[name] || null : null);
    /* everything the ride needs to start from Home exactly: its pictures, their band (radians), the eye, the look (GLSL) and the view */
    const pano = () => (whole() && P.tex ? { name: PANO.name, tex: { front: tex('front'), frontAux: tex('frontAux'), round: tex('round'), roundAux: tex('roundAux') },
        band: PANO.band.map(v => v * DEG), eye: PANO.eye, arch: PANO.arch.slice(), exp: PANO.exp, glsl: GLSL, rest, time: () => T, sky: () => (U ? U.uSk.value : 1), drops: () => (U ? U.uDrop.value : 1) } : null);
    const r3 = v => +v.toFixed(3);
    /* the garden's colour drops: tint({ water, stone, leaf }) with [r, g, b, strength] each (linear light, 0..1; strength 0 or null = his own colours).
       9 Dec 2026: old ([r, g, b, a]: the water colour beyond a spreading new one) and spread ([x, z, metres it has come, 1 = on]: a new
       water colour spreading from where she mixes it in; [0, 0, 0, 0] = all of his water has it), kind (the stones' material, 0 = a
       plain tint, 1 moonstone, 2 ember rock, 3 moss stone: homeTint in GLSL) */
    function tint(o) {
        o = o || {}; const N = { water: 'uTw', stone: 'uTs', leaf: 'uTv', old: 'uTo', spread: 'uTc' };
        Object.keys(N).forEach(k => { if (!(k in o)) return; const sp = k === 'spread', v = Array.isArray(o[k]) ? o[k] : sp ? [0, 0, 0, 0] : [1, 1, 1, 0], c = i => sp ? (+v[i] || 0) : Math.max(0, Math.min(1, +v[i] || 0)); TINT[k] = [c(0), c(1), c(2), c(3)]; if (U && U[N[k]]) U[N[k]].value.set(TINT[k][0], TINT[k][1], TINT[k][2], TINT[k][3]); });
        if ('kind' in o) { TINT.kind = Math.max(0, Math.min(3, +o.kind | 0)); if (U && U.uTk) U.uTk.value = TINT.kind; }
        return { water: TINT.water.slice(), stone: TINT.stone.slice(), leaf: TINT.leaf.slice(), old: TINT.old.slice(), spread: TINT.spread.slice(), kind: TINT.kind };
    }
    W.LowiHomeStream = { look: () => ({ on: !!(mesh && mesh.visible), k: +k.toFixed(3), loaded: P.n + (ripOk ? 1 : 0), t: +T.toFixed(2), sky: +skyK.toFixed(2), set: PANO.name,
            yaw: r3(VW.yaw), pitch: r3(VW.pitch), look: r3(L.yaw), lookUp: r3(L.pitch), tilt: TL.on ? (TL.raw == null ? 'wait' : 'on') : DOE ? (ASK && TL.ok !== true ? 'ask' : 'off') : 'none',
            par: [r3(EO.x), r3(EO.y), r3(EO.z)], depth: whole() ? 1 : 0, cut, zoom: r3(HZ) }),
        skyPose, skyDir, pickView, open, rest, center, ahead, tex, pano, tint, wants, drag, release, zoom, homeZoom: () => HZ, devTilt, PANO, set: () => ({ name: PANO.name }), inHome, painted: setPainted, time: t => { if (typeof t === 'number' && isFinite(t)) T = ((t % LOOP) + LOOP) % LOOP; return T; }, view: () => ({ yaw: VW.yaw, pitch: VW.pitch, tanX: VW.tanX, tanY: VW.tanY, eo: [U ? U.uEo.value.x : 0, U ? U.uEo.value.y : 0, U ? U.uEo.value.z : 0], cut }), front: () => { front(); return cut; } };
})();
