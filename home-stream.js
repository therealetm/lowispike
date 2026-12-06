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
   Probe: LowiHomeStream.look() -> { on, k, loaded, t } */
(function () {
    'use strict';
    const W = window, D = document, H = D.documentElement;
    if (W.LowiHomeStream) return;
    const ART = 'home-stream/', PIC_ASPECT = 768 / 1376, LOOP = 1782;
    /* the picture's files start loading at once, before the 3D world is ready, so Home opens on the picture with no fade-in */
    const FILES = [['map', 'stream.jpg', 'srgb'], ['mask', 'mask.webp', 'data'], ['flow', 'flow.webp', 'data'], ['caus', 'ripple.webp', 'srgb', 'repeat']];
    const imgs = {};
    let loaded = 0, api = null, mesh = null, U = null, offFrame = null, size = null, k = 0, T = 0, snapBy = 0;
    FILES.forEach(([key, file]) => {
        const im = new Image(); im.decoding = 'async';
        im.onload = () => { loaded++; const tx = U && U[key].value; if (tx) tx.needsUpdate = true; };
        im.src = ART + file; imgs[key] = im;
    });

    const VS = 'varying vec2 vS; void main(){ vS = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }';
    const FS = [
        'uniform sampler2D map, mask, flow, caus; uniform float uT, uK, uA, uPA, uZ; uniform vec2 uPan; varying vec2 vS;',
        'float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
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
        U = { map: { value: null }, mask: { value: null }, flow: { value: null }, caus: { value: null }, uT: { value: 0 }, uK: { value: 0 }, uA: { value: 1 }, uPA: { value: PIC_ASPECT }, uZ: { value: 1.06 }, uPan: { value: new THREE.Vector2() } };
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
        return true;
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
    }

    if (W.LowiWorld3D && W.LowiWorld3D.ready) attach(W.LowiWorld3D);
    W.addEventListener('lowi:world3d-ready', e => attach((e && e.detail) || W.LowiWorld3D));
    W.LowiHomeStream = { look: () => ({ on: !!(mesh && mesh.visible), k: +k.toFixed(3), loaded, t: +T.toFixed(2) }) };
})();
