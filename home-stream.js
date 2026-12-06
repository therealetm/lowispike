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
   Probe: LowiHomeStream.look() -> { on, k, loaded, t, sky } */
(function () {
    'use strict';
    const W = window, D = document, H = D.documentElement;
    if (W.LowiHomeStream) return;
    const ART = 'home-stream/', PIC_ASPECT = 768 / 1376, LOOP = 1782;
    /* the picture's own camera (stream-ride.js PIC) and his window in it, in picture pixels: the box the galaxy is drawn for (padded
       round mask B) and the ellipse that roughly fills it */
    const PIC = { w: 768, h: 1376, f: 982, cx: 384, cy: 688, pitch: Math.atan((688 - 572) / 982) };
    const WIN = { x: 250, y: 122, w: 410, h: 490, cx: 454, cy: 365, rx: 192, ry: 231 };
    /* the picture's files start loading at once, before the 3D world is ready, so Home opens on the picture with no fade-in */
    const FILES = [['map', 'stream.jpg', 'srgb'], ['mask', 'mask.webp', 'data'], ['flow', 'flow.webp', 'data'], ['caus', 'ripple.webp', 'srgb', 'repeat']];
    const imgs = {};
    let loaded = 0, api = null, mesh = null, U = null, offFrame = null, size = null, k = 0, T = 0, snapBy = 0;
    let pose = null, skyRT = null, skyCam = null, skyQx = null, skyV = null, skyWant = false, skyLive = false, skyAcc = 0, skyN = 0, skyK = 0;
    FILES.forEach(([key, file]) => {
        const im = new Image(); im.decoding = 'async';
        im.onload = () => { loaded++; const tx = U && U[key].value; if (tx) tx.needsUpdate = true; };
        im.src = ART + file; imgs[key] = im;
    });

    const VS = 'varying vec2 vS; void main(){ vS = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }';
    const FS = [
        'uniform sampler2D map, mask, flow, caus, sky; uniform float uT, uK, uA, uPA, uZ, uCut, uSk; uniform vec2 uPan; uniform vec4 uWin; uniform vec3 uBg; varying vec2 vS;',
        'float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
        /* the galaxy is drawn in the colours the screen shows: back to linear light before it is mixed in */
        'vec3 dec(vec3 c){ return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }',
        'void main(){',
        /* cover the screen like a wallpaper, with a slow breath and a little pan */
        '  vec2 fit = uA < uPA ? vec2(uA / uPA, 1.) : vec2(1., uPA / uA), uv = (vS - .5) * fit / uZ + .5 + uPan;',
        '  float inside = step(0., uv.x) * step(uv.x, 1.) * step(0., uv.y) * step(uv.y, 1.); uv = clamp(uv, vec2(.001), vec2(.999));',
        /* the water only moves inside the stream (B), along the stream (RG): forward, away from you, into the window */
        '  vec3 m = texture2D(mask, uv).rgb, fl = texture2D(flow, uv).rgb; float wm = fl.b; vec2 dir = (fl.rg * 2. - 1.) * vec2(-1., .558);',
        '  float sp = (.003 + .045 * pow(1. - uv.y, 2.)) * 1.8, f0 = fract(uT / 1.8), f1 = fract(uT / 1.8 + .5), fw = abs(1. - 2. * f0);',
        '  vec2 q = uv * vec2(5., 2.8) - dir * uT * .06;',
        '  vec2 rp = vec2(texture2D(caus, q).r - texture2D(caus, q + vec2(.012, 0.)).r, texture2D(caus, q).r - texture2D(caus, q + vec2(0., .012)).r) * .012 * (1. - uv.y) * wm;',
        /* two phases crossfaded: the water runs on and never stretches */
        '  vec3 c = mix(texture2D(map, uv - dir * sp * f0 * wm + rp).rgb, texture2D(map, uv - dir * sp * f1 * wm + rp).rgb, fw);',
        '  vec2 g = vec2(uv.x * 4., uv.y * 2.2 - uT * .3); float rip = clamp(texture2D(caus, g).r * texture2D(caus, g * 1.6 + vec2(.31, -uT * .19)).r * 2.4, 0., 1.);',
        '  c += wm * (c * (rip * 1.1 - .25) + vec3(.25, .85, .9) * pow(rip, 3.) * .3);',
        /* his sparkles twinkle */
        '  float ph = h21(floor(uv * vec2(384., 688.))); c *= 1. + m.g * (sin(uT * (1.4 + ph * 2.6) + ph * 6.283) * .75 + .15);',
        /* his window: the live galaxy (or its deep dark until it is ready) where the painting showed one */
        '  float pm = smoothstep(.3, .85, m.b) * uCut;',
        '  if (pm > .001) { vec2 su = vec2((uv.x - uWin.x) / uWin.z, 1. - (1. - uv.y - uWin.y) / uWin.w); c = mix(c, mix(uBg, dec(texture2D(sky, clamp(su, vec2(.001), vec2(.999))).rgb), uSk), pm); }',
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

    function build(a) {
        const THREE = a.THREE;
        U = { map: { value: null }, mask: { value: null }, flow: { value: null }, caus: { value: null }, uT: { value: 0 }, uK: { value: 0 }, uA: { value: 1 }, uPA: { value: PIC_ASPECT }, uZ: { value: 1.06 }, uPan: { value: new THREE.Vector2() },
            sky: { value: null }, uCut: { value: 0 }, uSk: { value: 0 }, uWin: { value: { x: WIN.x / PIC.w, y: WIN.y / PIC.h, z: WIN.w / PIC.w, w: WIN.h / PIC.h } }, uBg: { value: { x: 0.0015, y: 0.0048, z: 0.0232 } } };
        if (THREE.Vector4) U.uWin.value = new THREE.Vector4(WIN.x / PIC.w, WIN.y / PIC.h, WIN.w / PIC.w, WIN.h / PIC.h);
        if (THREE.Vector3) U.uBg.value = new THREE.Vector3(0.0015, 0.0048, 0.0232);   /* the galaxy's deep dark (#050f2a) in linear light */
        FILES.forEach(([key, , cs, rep]) => {
            const tx = new THREE.Texture(imgs[key]);
            tx.colorSpace = cs === 'srgb' ? THREE.SRGBColorSpace : THREE.NoColorSpace;
            if (rep) tx.wrapS = tx.wrapT = THREE.MirroredRepeatWrapping;
            if (imgs[key].complete && imgs[key].naturalWidth) tx.needsUpdate = true;
            U[key].value = tx;
        });
        const mat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: FS, transparent: true, depthTest: false, depthWrite: false });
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
    function pickView(ws, top) {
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
                    const e = Math.pow((px - WIN.cx) / WIN.rx, 2) + Math.pow((py - WIN.cy) / WIN.ry, 2), v = Math.max(0, 1 - e);
                    /* a world so close that its glass would sweep across the window as a big arc, wherever its centre is */
                    if (rho > 170 && Math.hypot(px - WIN.cx, py - WIN.cy) < rho + 200) sc -= 1.5;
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
    function skyPose() {
        if (pose) return pose;
        const a = api || W.LowiWorld3D;
        if (!a || typeof a.skyWorlds !== 'function') return null;
        const ws = a.skyWorlds();
        if (!ws || ws.length < 2) return null;
        pose = pickView(ws);
        return pose;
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
        skyCam = new THREE.PerspectiveCamera(2 * Math.atan(PIC.cy / PIC.f) * 180 / Math.PI, PIC.w / PIC.h, 0.5, 2600);
        skyCam.setViewOffset(PIC.w, PIC.h, WIN.x, WIN.y, WIN.w, WIN.h);
        skyQx = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -PIC.pitch); skyV = new THREE.Vector2();
        skyRT = new THREE.WebGLRenderTarget(2, 2, { depthBuffer: true });
        skyN = 0; skySize();
        U.sky.value = skyRT.texture;
        return true;
    }
    /* about one window pixel per screen pixel, at most 1.25 per picture pixel */
    function skySize() {
        if (!skyRT || !api.renderer.getDrawingBufferSize) return;
        const v = api.renderer.getDrawingBufferSize(skyV), kk = Math.max(0.6, Math.min(1.25, Math.max(v.y / PIC.h, v.x / PIC.w) * 1.06));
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
        const r = api.rig, rest = r.homeRest || (r.homeDist || 3.2) * 1.4, ready = loaded >= FILES.length;
        const want = ready && homeView(r) ? 1 - sm(rest * 1.1, rest * 1.8, r.dist) : 0;
        /* ready as the world opens: no fade-in. Later (a slow first download) it fades in over half a second. */
        if (ready && snapBy && performance.now() < snapBy) k = want; else k += (want - k) * Math.min(1, d * 5);
        if (ready) snapBy = 0;
        if (Math.abs(want - k) < 0.002) k = want;
        mesh.visible = k > 0.002;
        if (api.setCover) api.setCover(k);
        if (!mesh.visible) return;
        if (calmLv() < 2) T = (T + d) % LOOP;
        api.renderer.getSize(size);
        /* pinch in comes a little closer to the water; pinch out pulls it back as it fades */
        const z = r.dist < rest ? Math.min(1.4, Math.pow(rest / r.dist, 0.6)) : Math.max(0.94, Math.pow(rest / r.dist, 0.3));
        U.uT.value = T; U.uK.value = k; U.uA.value = size.x / Math.max(1, size.y);
        U.uZ.value = (1.06 + 0.012 * Math.sin(T * 0.35)) * z;
        U.uPan.value.set(Math.sin((r.yaw || 0) + (r.gy || 0)) * 0.016 + Math.sin(T * 0.13) * 0.005, Math.sin(T * 0.21) * 0.004);
        if (calmLv() < 3) skyTick(d);
    }

    if (W.LowiWorld3D && W.LowiWorld3D.ready) attach(W.LowiWorld3D);
    W.addEventListener('lowi:world3d-ready', e => attach((e && e.detail) || W.LowiWorld3D));
    W.LowiHomeStream = { look: () => ({ on: !!(mesh && mesh.visible), k: +k.toFixed(3), loaded, t: +T.toFixed(2), sky: +skyK.toFixed(2) }), skyPose, pickView, PIC, WIN };
})();
