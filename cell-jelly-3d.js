/* LOWiSPIKE cell-jelly-3d (8 Dec 2026, Emmanuel: "What we have here now is a picture. It doesn't fit the world ... make it more
   real, but still jelly-like, jellyfish-like, just like the picture, but just 3-dimensional ... it has to face where it's going.
   And the speed should affect its whole body.")
   The cell jelly as a real 3D body, built from the forms he painted (cell-medusa.js keeps the painted portraits for cards and lists).
   14 Dec 2026 (Emmanuel: "level 1 of the companion should actually be level 2 ... with the eyes and everything ... the egg look, we're
   nuking it ... they start off with the jellyfish ... and then you create another level above"): the Puffcell egg is gone, every form
   moved down one, and a new last form came on top. The form number is still the level band (0 = levels 1-4 ... 5 = level 25):
     0 Jellybud: a soft dome with a face and a frill            3 Celestial Bloom: a cell planet on a lotus, long star trails
     1 Bloomedusa: a petal bell, ribbon arms, long tentacles    4 Radiant Celestial Bloom: the same, with a crown of light
     2 Floramedusa: an open lotus round a brain of cells        5 Aurora Medusa: veils of northern light and a double crown
   Same day ("every jellyfish looks different ... the shape ... the things that orb around it and the color ... based on their birthday
   and their personality type. And that then stays consistent as they evolve"): opts.look is the person's look code (lookKey(), made
   from the visual-only genome companion-core.js shares as profiles.look: a personal seed, the personality type's four traits and the
   element of the star sign). look() turns it into her own numbers: a hue nudge on top of the sign's colour, the width and height of
   her bell, how many scallops, petals and arms, how long they hang, her eyes, and the little things that circle her (pearls, stars,
   crystals or rings, from the personality type or else the element; outgoing types get more of them on a wider orbit, J types an
   even ring, P types a free swarm). The numbers never look at the form, so she keeps them through every evolution.
   Her bell points where she swims (+Y of the group), everything else trails behind. One call per frame, update(dt, o):
     o.pulse 0..1 (the bell squeezing), o.speed 0..1 (stretches the bell, streamlines the arms), o.vel [x, y, z] sideways drift in her
     own frame (the arms lag behind it), o.sleep 0..1 (dim, slow, closed), o.t seconds, o.eye the viewer's place in the world (her
     face is drawn only where it is turned to you). Her front is +Z: faceYaw() says how far to turn it to where she is going.
   No textures, no lights needed (own shaders), no loop of its own. Pure helpers are tested in tests/cell-jelly-3d.test.cjs. */
(function () {
    'use strict';
    const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
    /* ---------- pure helpers ---------- */
    const HUE = { aries: -110, taurus: -150, gemini: -200, cancer: -55, leo: -215, virgo: -165, libra: 60, scorpio: 80, sagittarius: 20, capricorn: -95, aquarius: -70, pisces: 0 };
    function hsl2rgb(h, s, l) { h = ((h % 360) + 360) % 360 / 360; const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q, f = t => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 0.5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; }; return [f(h + 1 / 3), f(h), f(h - 1 / 3)]; }
    /* his painting's colours (hue, saturation, light), turned by the star sign's hue */
    const BASE = { a: [262, 0.95, 0.80], b: [172, 0.78, 0.72], c: [318, 0.95, 0.80], glow: [280, 1, 0.92], deep: [248, 0.6, 0.42] };
    function palette(sign, nudge) {
        const d = (HUE[String(sign || '').toLowerCase()] || 0) + (+nudge || 0), out = {};
        Object.keys(BASE).forEach(k => { out[k] = hsl2rgb(BASE[k][0] + d, BASE[k][1], BASE[k][2]); });
        return out;
    }
    function formFor(level) { const L = Math.max(1, Math.min(25, +level | 0 || 1)); return L >= 25 ? 5 : Math.floor(L / 5); }
    /* ---------- her own look (14 Dec 2026) ----------
       lookKey(g): a genome (companion-core genome) or a decoded shared look -> "sd.sh.sy.pt.au.el" ('' when there is none).
       parseLook(k) -> the same fields back, or null. look(k) -> her numbers; no look = the classic numbers (the body as it was). */
    const ELS = ['fire', 'water', 'air', 'earth', 'spirit'], LOOK_RX = /^([0-9a-z]{1,4})\.([se])\.([vf])\.([nbs])\.([mwc])\.([0-4])$/;
    function lookKey(g) {
        if (!g || typeof g !== 'object') return '';
        const sd = Math.abs(+g.sd | 0) % 65536, el = ELS.indexOf(g.el);
        return sd.toString(36) + '.' + (g.sh === 'edge' ? 'e' : 's') + '.' + (g.sy === 'free' ? 'f' : 'v') + '.' + ({ band: 'b', star: 's' }[g.pt] || 'n') + '.' + ({ wide: 'w', close: 'c' }[g.au] || 'm') + '.' + (el < 0 ? 4 : el);
    }
    function parseLook(k) {
        const m = LOOK_RX.exec(String(k || '').toLowerCase()); if (!m) return null;
        return { sd: parseInt(m[1], 36) % 65536, sh: m[2] === 'e' ? 'edge' : 'soft', sy: m[3] === 'f' ? 'free' : 'even', pt: { b: 'band', s: 'star' }[m[4]] || 'none', au: { w: 'wide', c: 'close' }[m[5]] || 'mid', el: ELS[+m[6]] };
    }
    const KIND_EL = { fire: 'star', water: 'pearl', air: 'ring', earth: 'crystal', spirit: 'pearl' };
    function look(k) {
        const L = parseLook(k);
        if (!L) return { key: '', hue: 0, wide: 1, tall: 1, lobes: 9, petal: 0, edge: 0, arms: 1, reach: 1, seed: 0, eye: 1, gap: 1, orb: { kind: 'pearl', n: 4, r: 0.6, tilt: 0.18, spin: 0.4, even: true, size: 1 } };
        let a = ((L.sd + 1) * 2654435761) >>> 0;
        const r = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
        const typed = L.pt !== 'none';
        const kind = typed ? (L.pt === 'star' ? (L.sh === 'edge' ? 'crystal' : 'star') : (L.sh === 'edge' ? 'ring' : 'pearl')) : (KIND_EL[L.el] || 'pearl');
        const d = {
            key: lookKey(L), hue: Math.round(r() * 24 - 12), wide: +(0.9 + r() * 0.2).toFixed(3), tall: +(0.9 + r() * 0.22).toFixed(3),
            lobes: 7 + Math.floor(r() * 5), petal: Math.floor(r() * 3) - 1, edge: L.sh === 'edge' ? 1 : 0,
            arms: +(0.8 + r() * 0.45).toFixed(3), reach: +(0.85 + r() * 0.35).toFixed(3), seed: 1 + Math.floor(r() * 2e9),
            eye: +(0.88 + r() * 0.26).toFixed(3), gap: +(0.9 + r() * 0.2).toFixed(3)
        };
        const n = (L.au === 'wide' ? 6 : L.au === 'close' ? 3 : 4) + (r() < 0.5 ? 0 : 1);
        d.orb = { kind, n, r: +((L.au === 'wide' ? 0.72 : L.au === 'close' ? 0.5 : 0.6) * (0.92 + r() * 0.16)).toFixed(3), tilt: +(r() * 0.7 - 0.35).toFixed(3),
            spin: +((L.au === 'wide' ? 0.55 : L.au === 'close' ? 0.3 : 0.4) * (r() < 0.5 ? -1 : 1)).toFixed(3), even: L.sy !== 'free', size: +(0.85 + r() * 0.3).toFixed(3) };
        return d;
    }
    /* a jellyfish swims in beats: the squeeze pushes her along her heading, the water slows her down again.
       s = { v, ph } (speed in body lengths / s, beat phase 0..1); want 0..1 = how much she wants to move. Returns the pulse 0..1. */
    function swimStep(s, dt, want) {
        const rate = 0.32 + 0.75 * want;                    /* beats per second: calm drifting to a quick swim */
        const before = s.ph; s.ph = (s.ph + dt * rate) % 1;
        const squeeze = p => p < 0.28 ? Math.sin(p / 0.28 * Math.PI / 2) : Math.pow(1 - (p - 0.28) / 0.72, 1.6);
        if (s.ph < before || (before < 0.02 && s.ph >= 0.02 && s.v === 0)) s.kick = 1;
        if (s.ph < 0.28) s.v += dt * (0.5 + 2.6 * want) * Math.cos(s.ph / 0.28 * Math.PI / 2) * 3.2;
        s.v *= Math.exp(-dt * 1.35);
        s.v = clamp(s.v, 0, 3);
        return squeeze(s.ph);
    }
    /* ---------- her front looks where she is going (10 Dec 2026, Emmanuel: "Why is she still facing the camera? The eyes ... any game,
       when the character is flying ... that's where they face ... It looks like it's floating through the streams with its back") ----------
       up = her axis (where her bell points), vel = where she is going, both in the viewer's frame (x right, y up, z towards the viewer).
       Returns the turn about her own axis, in radians, that brings her front from "towards you" (0) to where she is going: PI = you see
       her back, +-PI/2 = her side. null when there is no telling: she stands still, or goes straight along her own axis. */
    function faceBasis(up) {
        const l = Math.hypot(up[0], up[1], up[2]) || 1, y = [up[0] / l, up[1] / l, up[2] / l];
        let z = [-y[0] * y[2], -y[1] * y[2], 1 - y[2] * y[2]];                       /* the way to the viewer, flattened off her axis */
        if (z[0] * z[0] + z[1] * z[1] + z[2] * z[2] < 0.02) { const s = y[2] > 0 ? -1 : 1; z = [-y[0] * y[1] * s, s - y[1] * y[1] * s, -y[2] * y[1] * s]; }
        const zl = Math.hypot(z[0], z[1], z[2]) || 1; z = [z[0] / zl, z[1] / zl, z[2] / zl];
        return { y, z, x: [y[1] * z[2] - y[2] * z[1], y[2] * z[0] - y[0] * z[2], y[0] * z[1] - y[1] * z[0]] };
    }
    function faceYaw(up, vel) {
        const vl = Math.hypot(vel[0], vel[1], vel[2]); if (!(vl > 1e-6)) return null;
        const b = faceBasis(up), d = (vel[0] * b.y[0] + vel[1] * b.y[1] + vel[2] * b.y[2]) / vl;
        const f = [vel[0] / vl - b.y[0] * d, vel[1] / vl - b.y[1] * d, vel[2] / vl - b.y[2] * d];
        if (Math.hypot(f[0], f[1], f[2]) < 0.2) return null;
        return Math.atan2(f[0] * b.x[0] + f[1] * b.x[1] + f[2] * b.x[2], f[0] * b.z[0] + f[1] * b.z[1] + f[2] * b.z[2]);
    }
    /* angle a turned towards angle b the short way round, by at most max */
    function turnTo(a, b, max) { let d = (b - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; else if (d < -Math.PI) d += 2 * Math.PI; return a + clamp(d, -max, max); }
    /* how much of a spot on her skin you see: 1 turned to you, 0 round the back (n = the spot's outward direction, to = the way to you) */
    function seen(n, to) { const t = clamp((n[0] * to[0] + n[1] * to[1] + n[2] * to[2] + 0.12) / 0.42, 0, 1); return t * t * (3 - 2 * t); }
    /* the form for the level band, the names (his painting's names in every language), how tall each body is and how far it is lifted
       so the middle of the body sits at the origin */
    const FORMS = ['Jellybud', 'Bloomedusa', 'Floramedusa', 'Celestial Bloom', 'Radiant Celestial Bloom', 'Aurora Medusa'];
    const HEIGHT = [1.1, 1.9, 1.8, 2.6, 2.6, 2.9], LIFT = [-0.1, 0.25, 0.2, 0.25, 0.25, 0.25];
    /* where her little things circle (before the lift) and how far out, per form: the Jellybud's ring sits at the top of her dome and
       well outside it, so in front of her they pass above her eyes, never over them */
    const ORBIT_Y = [0.4, 0.3, 0.3, 0.45, 0.45, 0.5], ORBIT_K = [1.3, 1.35, 1.4, 1.5, 1.55, 1.65];
    const core = { HUE, palette, formFor, swimStep, hsl2rgb, faceBasis, faceYaw, turnTo, seen, FORMS, HEIGHT, LIFT, ORBIT_Y, ORBIT_K, lookKey, parseLook, look };
    if (typeof module === 'object' && module.exports) { module.exports = core; return; }
    const W = window;
    if (W.LowiCellJelly) return;

    /* ---------- shaders ---------- */
    const MEM_V = 'attribute float aRim;uniform float uPulse,uSpeed,uT,uOpen;varying vec3 vN,vV;varying vec2 vUv;' +
        'void main(){vec3 p=position;float k=aRim;' +
        'p.xz*=1.0-(0.22*uPulse+0.12*uSpeed+0.18*uOpen)*pow(k,1.3);p.y+=0.09*uPulse*k*k-0.05*uOpen*k;p.y*=1.0+0.24*uSpeed;' +
        'p.xz*=1.0+sin(uT*1.3+position.y*6.0+atan(position.z,position.x)*3.0)*0.014*k;' +
        'vec4 mv=modelViewMatrix*vec4(p,1.0);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);vUv=uv;gl_Position=projectionMatrix*mv;}';
    const MEM_F = 'precision highp float;uniform vec3 uA,uB,uC;uniform float uAlpha,uVeins,uGlow,uDim;varying vec3 vN,vV;varying vec2 vUv;' +
        'void main(){float f=pow(1.0-abs(dot(normalize(vN),normalize(vV))),1.7);vec3 col=mix(uA,uB,smoothstep(0.05,0.95,vUv.y));' +
        'float v=pow(abs(sin(vUv.x*3.14159*uVeins)),16.0)*smoothstep(0.12,0.9,vUv.y);col+=uC*v*0.55;col=mix(col,vec3(1.0),f*0.55);col+=uGlow*uC*(1.0-vUv.y);' +
        'float a=uAlpha*(0.5+0.5*vUv.y)+f*0.65+v*0.3;gl_FragColor=vec4(col*uDim,clamp(a,0.0,1.0));}';
    const TEN_V = 'attribute float aT;attribute float aPh;uniform float uPulse,uSpeed,uT,uSway,uTrail;uniform vec3 uVel;varying float vT;varying float vPh;' +
        'void main(){vec3 p=position;float s=aT,amp=mix(1.0,0.3,uSpeed)*uSway;' +
        'p.x+=sin(uT*1.7+aPh-s*5.0)*0.13*s*amp+sin(uT*0.6+aPh*2.3)*0.07*s*s*amp;p.z+=cos(uT*1.3+aPh*1.7-s*4.0)*0.13*s*amp+cos(uT*0.5+aPh*1.3)*0.07*s*s*amp;' +
        'p.xz-=uVel.xz*s*s*uTrail;p.xz*=1.0-(0.3*uSpeed+0.12*uPulse)*s;p.y-=(0.22*uSpeed-0.06*uPulse)*s;' +
        'vT=s;vPh=aPh;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);}';
    const TEN_F = 'precision highp float;uniform vec3 uA,uB;uniform float uAlpha,uDim,uT;varying float vT;varying float vPh;' +
        'void main(){vec3 col=mix(uA,uB,vT);float d=pow(abs(sin(vT*11.0+vPh*3.0-uT*0.8)),18.0);col+=d*0.35;' +
        'float a=uAlpha*pow(1.0-vT,0.7)*0.8+d*0.25*(1.0-vT);gl_FragColor=vec4(col*uDim,clamp(a,0.0,1.0));}';

    function make(THREE, opts) {
        opts = opts || {};
        const form = clamp(opts.form | 0, 0, 5), K = look(opts.look), P = palette(opts.sign, K.hue), V3 = a => new THREE.Vector3(a[0], a[1], a[2]);
        /* her own seeds: the classic fixed ones when she has no look, else hers (same in every form) */
        const SD = k => K.seed ? ((K.seed + k * 7919) % 2147483646) + 1 : k;
        const group = new THREE.Group(); group.name = 'cell-jelly';
        const U = { uPulse: { value: 0 }, uSpeed: { value: 0 }, uT: { value: 0 }, uOpen: { value: 0 }, uDim: { value: 1 }, uVel: { value: new THREE.Vector3() } };
        const mats = [], geos = [];
        const order = { n: 0 };
        function add(geo, mat, parent) { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = (opts.renderOrder || 70) + (order.n++) * 0.01; (parent || group).add(m); geos.push(geo); return m; }
        function mem(o) {
            const m = new THREE.ShaderMaterial({ vertexShader: MEM_V, fragmentShader: MEM_F, transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide,
                blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending,
                uniforms: Object.assign({ uA: { value: V3(o.a || P.a) }, uB: { value: V3(o.b || P.b) }, uC: { value: V3(o.c || P.c) }, uAlpha: { value: o.alpha == null ? 0.5 : o.alpha }, uVeins: { value: o.veins || 0 }, uGlow: { value: o.glow || 0 } }, U) });
            mats.push(m); return m;
        }
        function ten(o) {
            const m = new THREE.ShaderMaterial({ vertexShader: TEN_V, fragmentShader: TEN_F, transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending,
                uniforms: Object.assign({ uA: { value: V3(o.a || P.a) }, uB: { value: V3(o.b || P.b) }, uAlpha: { value: o.alpha == null ? 0.8 : o.alpha }, uSway: { value: o.sway == null ? 1 : o.sway }, uTrail: { value: o.trail == null ? 1 : o.trail } }, U) });
            mats.push(m); return m;
        }
        function glowMat(col, op) { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(col[0], col[1], col[2]), transparent: true, opacity: op, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending }); mats.push(m); return m; }
        /* a surface of revolution: prof(t) -> [radius, y], t 0 (top) .. 1 (rim); lobes scallop the rim like petals */
        function bell(prof, o) {
            o = o || {}; const R = 22, S = 48, pos = [], uv = [], rim = [], idx = [];
            for (let i = 0; i <= R; i++) {
                const t = i / R, q = prof(t), rw = Math.pow(t, o.lobePow || 3);
                for (let j = 0; j <= S; j++) {
                    const th = j / S * Math.PI * 2, lob = o.lobes ? 1 + (o.lobeDepth || 0.12) * rw * Math.cos(th * o.lobes) : 1;
                    pos.push(Math.cos(th) * q[0] * lob, q[1] - (o.lobes ? (o.droop || 0) * rw * (0.5 - 0.5 * Math.cos(th * o.lobes)) : 0), Math.sin(th) * q[0] * lob);
                    uv.push(j / S, t); rim.push(o.still ? 0 : Math.pow(t, 0.9));
                }
            }
            for (let i = 0; i < R; i++) for (let j = 0; j < S; j++) { const a = i * (S + 1) + j, b = a + S + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
            const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aRim', new THREE.Float32BufferAttribute(rim, 1)); g.setIndex(idx); g.computeVertexNormals(); return g;
        }
        /* a ring of petals: each a curved leaf from the centre outwards, opening by `open` (0 = closed up, 1.4 = lying flat) */
        function petals(n, len, wid, open, o) {
            o = o || {}; const A = 8, Bn = 12, pos = [], uv = [], rim = [], idx = []; let base = 0;
            for (let k = 0; k < n; k++) {
                const yaw = (k + (o.offset || 0)) / n * Math.PI * 2, cy = Math.cos(yaw), sy = Math.sin(yaw);
                for (let b = 0; b <= Bn; b++) {
                    const v = b / Bn, w = wid * Math.sin(Math.PI * Math.pow(v, 0.75)) * (1 - 0.15 * v) + 0.004;
                    const ang = open * (0.35 + 0.65 * v) + (o.curl || 0) * v * v, r0 = (o.r0 || 0.04);
                    /* the midrib in the petal's own plane: out (z) and up (y) */
                    let mz = r0, my = 0; { const st = 12; for (let s = 0; s < st * v; s++) { const vv = s / st, a2 = open * (0.35 + 0.65 * vv) + (o.curl || 0) * vv * vv; mz += Math.sin(a2) * len / st; my += Math.cos(a2) * len / st; } }
                    for (let a = 0; a <= A; a++) {
                        const u = a / A * 2 - 1, x = u * w, cup = -(o.cup == null ? 0.35 : o.cup) * w * u * u;
                        const z = mz + cup * Math.cos(ang), y = my - cup * Math.sin(ang) + (o.y || 0);
                        pos.push(x * cy + z * sy, y, -x * sy + z * cy); uv.push(a / A, v); rim.push(o.still ? 0 : v);
                    }
                }
                for (let b = 0; b < Bn; b++) for (let a = 0; a < A; a++) { const p = base + b * (A + 1) + a, q2 = p + A + 1; idx.push(p, q2, p + 1, q2, q2 + 1, p + 1); }
                base += (A + 1) * (Bn + 1);
            }
            const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aRim', new THREE.Float32BufferAttribute(rim, 1)); g.setIndex(idx); g.computeVertexNormals(); return g;
        }
        /* strands hanging from a ring: n of them, length len (+- jitter), half width w; two crossed strips each so they read from any side */
        function strands(n, ringR, y0, len, w, o) {
            o = o || {}; const Sg = 18, pos = [], aT = [], aPh = [], idx = []; let base = 0, seed = o.seed || 7;
            const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
            for (let k = 0; k < n; k++) {
                const th = (k + rnd() * 0.5) / n * Math.PI * 2, rr = ringR * (o.fill ? Math.sqrt(rnd()) : 1), x0 = Math.cos(th) * rr, z0 = Math.sin(th) * rr, L = len * (0.45 + 0.75 * rnd()), ph = rnd() * 6.28;
                for (let c = 0; c < 2; c++) {
                    const dx = c ? -Math.sin(th) : Math.cos(th), dz = c ? Math.cos(th) : Math.sin(th);
                    for (let s = 0; s <= Sg; s++) {
                        const t = s / Sg, ww = w * (o.frill ? (0.55 + 0.45 * Math.sin(t * 9 + ph)) * (1 - t * 0.7) * Math.min(1, t * 4 + 0.12) : (1 - t * 0.85)), spread = (o.spread || 0) * t;
                        const cx = x0 * (1 + spread), cz = z0 * (1 + spread), y = y0 - t * L;
                        pos.push(cx - dx * ww, y, cz - dz * ww, cx + dx * ww, y, cz + dz * ww); aT.push(t, t); aPh.push(ph, ph);
                    }
                    for (let s = 0; s < Sg; s++) { const p = base + s * 2; idx.push(p, p + 2, p + 1, p + 1, p + 2, p + 3); }
                    base += (Sg + 1) * 2;
                }
            }
            const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aT', new THREE.Float32BufferAttribute(aT, 1)); g.setAttribute('aPh', new THREE.Float32BufferAttribute(aPh, 1)); g.setIndex(idx); return g;
        }
        const brain = new THREE.Group(); group.add(brain);
        function orb(x, y, z, r, col, op, parent) { const g = new THREE.SphereGeometry(r, 14, 10); const m = add(g, glowMat(col, op), parent || brain); m.position.set(x, y, z); return m; }
        /* a cluster of little cells (the brain): a ball of glowing spheres */
        function cells(n, R, y, r, seed) { let s = seed || 3; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
            for (let i = 0; i < n; i++) { const u = rnd() * 2 - 1, th = rnd() * 6.283, q = Math.sqrt(1 - u * u), d = R * Math.cbrt(rnd()); orb(Math.cos(th) * q * d, y + u * d, Math.sin(th) * q * d, r * (0.6 + 0.8 * rnd()), [P.a, P.b, P.c][i % 3], 0.32); } }
        const dome = (r, h, lip) => t => { const a = t * Math.PI * 0.5 * (1 + (lip || 0)); return [Math.sin(a) * r, Math.cos(a) * h]; };
        let halo = null, halo2 = null, sparks = null, face = null, veils = null;
        const N = (n, k) => Math.max(3, Math.round(n * (k || K.arms))), wd = K.wide, tl = K.tall;

        if (form === 0) {            /* Jellybud: a soft dome, a face, a frill of short petals */
            add(strands(N(9), 0.3 * wd, -0.02, 0.42 * K.reach, 0.11, { frill: true, spread: 0.5, seed: SD(5) }), ten({ alpha: 0.6, sway: 0.7, trail: 0.6, a: P.a, b: P.c }));
            orb(0, 0.2 * tl, 0, 0.2, P.glow, 0.22);
            add(bell(dome(0.52 * wd, 0.5 * tl, 0.12), { lobes: K.lobes, lobeDepth: 0.05 * (K.edge ? 1.8 : 1), lobePow: 6 }), mem({ alpha: 0.72, a: P.b, b: P.b, c: P.a, glow: 0.12 }));
            face = new THREE.Group(); group.add(face);
            const dark = new THREE.MeshBasicMaterial({ color: 0x1b1840, depthTest: false, depthWrite: false, transparent: true }); mats.push(dark);
            const white = new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false, depthWrite: false, transparent: true }); mats.push(white);
            const blush = new THREE.MeshBasicMaterial({ color: 0xff8fb6, transparent: true, opacity: 0.55, depthTest: false, depthWrite: false }); mats.push(blush);
            /* her own eyes: a little bigger or smaller, a little closer or further apart; the face sits on her own dome */
            const ex = 0.17 * K.gap * wd, ez = wd, ey = tl;
            [-1, 1].forEach(sx => {
                const e = add(new THREE.SphereGeometry(0.062 * K.eye, 16, 12), dark, face); e.position.set(sx * ex, 0.2 * ey, 0.45 * ez); e.scale.set(1, 1.15, 0.5);
                const h = add(new THREE.SphereGeometry(0.02 * K.eye, 8, 6), white, face); h.position.set(sx * ex + 0.02 * K.eye, 0.2 * ey + 0.03 * K.eye, 0.485 * ez);
                const bl = add(new THREE.CircleGeometry(0.05, 16), blush, face); bl.position.set(sx * 0.29 * wd, 0.11 * ey, 0.405 * ez); bl.rotation.y = sx * 0.6;
            });
            const sm = add(new THREE.TorusGeometry(0.045, 0.011, 6, 14, Math.PI), dark, face); sm.position.set(0, 0.13 * ey, 0.49 * ez); sm.rotation.z = Math.PI;
            /* her face is drawn over her glass: each part fades by itself as it turns away from you, so from behind you see no face at all */
            face.children.forEach(c => { c.renderOrder = (opts.renderOrder || 70) + 0.9; c.material = c.material.clone(); mats.push(c.material); c.userData.op = c.material.opacity; c.userData.n = new THREE.Vector3(c.position.x, 0, c.position.z).normalize(); });
        } else if (form === 1) {     /* Bloomedusa: a petal bell over ribbon arms and long tentacles */
            add(strands(N(16), 0.4 * wd, 0.02, 1.25 * K.reach, 0.02, { seed: SD(11), spread: 0.25 }), ten({ alpha: 0.75, a: P.c, b: P.a }));
            add(strands(N(6), 0.14 * wd, 0.05, 0.95 * K.reach, 0.1, { frill: true, seed: SD(4) }), ten({ alpha: 0.6, sway: 0.8, a: P.glow, b: P.c }));
            cells(7, 0.12, 0.28 * tl, 0.05, SD(9));
            add(bell(dome(0.3 * wd, 0.3 * tl), { still: false }), mem({ alpha: 0.35, a: P.c, b: P.a, glow: 0.3 })).position.y = 0.12 * tl;
            add(bell(dome(0.55 * wd, 0.5 * tl, 0.18), { lobes: 6 + K.petal, lobeDepth: 0.26 * (K.edge ? 1.25 : 1), droop: 0.22, lobePow: 2 }), mem({ alpha: 0.5, veins: 12, a: P.a, b: P.c }));
        } else {                     /* Floramedusa, Celestial Bloom, Radiant, Aurora: the bell has opened into a lotus */
            const cel = form >= 3, pl = K.petal, cu = K.edge ? 0.12 : 0;
            add(strands(N(cel ? 22 : 14), 0.2 * wd, -0.05, (cel ? 1.7 : 1.1) * K.reach, 0.02, { seed: SD(21), spread: 0.6, fill: true }), ten({ alpha: 0.8, a: P.b, b: P.a }));
            add(strands(N(cel ? 7 : 5), 0.1 * wd, -0.02, (cel ? 1.2 : 0.8) * K.reach, 0.1, { frill: true, seed: SD(8), spread: 0.4 }), ten({ alpha: 0.5, sway: 0.8, a: P.glow, b: P.b }));
            add(petals(8 + pl, 0.78 * tl, 0.27 * wd, 1.5, { curl: -0.55 - cu, offset: 0.5, r0: 0.08 }), mem({ alpha: 0.42, veins: 3, a: P.a, b: P.b }));
            add(petals(6 + pl, 0.62 * tl, 0.25 * wd, 1.05, { curl: -0.5 - cu, r0: 0.06 }), mem({ alpha: 0.5, veins: 3, a: P.c, b: P.a }));
            if (!cel) { add(petals(5 + pl, 0.44 * tl, 0.2 * wd, 0.6, { curl: -0.35, offset: 0.5 }), mem({ alpha: 0.55, veins: 3, a: P.glow, b: P.c })); orb(0, 0.16, 0, 0.12, P.glow, 0.16); cells(14, 0.17, 0.24, 0.05, SD(5)); }
            else {
                orb(0, 0.14, 0, 0.11, P.glow, 0.16);
                cells(16, 0.27, 0.66, 0.07, SD(13));
                const sph = t => { const a = t * Math.PI; return [Math.sin(a) * 0.4, Math.cos(a) * 0.4]; };
                add(bell(sph, { still: true }), mem({ alpha: 0.2, a: P.b, b: P.a, glow: 0.1 })).position.y = 0.66;
            }
            if (form >= 4) { halo = add(new THREE.TorusGeometry(0.3, 0.012, 8, 48), glowMat([1, 0.87, 0.6], 0.95)); halo.rotation.x = Math.PI / 2; halo.position.y = 1.24; }
            if (form === 5) {        /* Aurora Medusa: a second, tilted crown and long veils of northern light flowing round her */
                halo2 = add(new THREE.TorusGeometry(0.42, 0.009, 8, 56), glowMat(P.b, 0.8)); halo2.rotation.x = Math.PI / 2 + 0.35; halo2.position.y = 1.3;
                veils = add(strands(N(5, 1), 0.62 * wd, 1.05, 2.5 * K.reach, 0.2, { frill: true, seed: SD(31), spread: 0.35 }), ten({ alpha: 0.32, sway: 1.25, trail: 1.3, add: true, a: P.b, b: P.c }));
                add(petals(4, 1.05 * tl, 0.42 * wd, 1.75, { curl: -0.9, offset: 0.25, r0: 0.12 }), mem({ alpha: 0.12, veins: 2, a: P.b, b: P.glow }));
            }
        }
        if (form >= 2) {             /* starlight drifting round her */
            const n = form === 5 ? 60 : form === 4 ? 46 : form === 3 ? 30 : 16, pos = []; let s = SD(17); const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
            for (let i = 0; i < n; i++) { const th = rnd() * 6.283, r = 0.35 + rnd() * 0.75; pos.push(Math.cos(th) * r, 1.0 - rnd() * 2.6, Math.sin(th) * r); }
            const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geos.push(g);
            const dc = document.createElement('canvas'); dc.width = dc.height = 32; const dx = dc.getContext('2d'), dg = dx.createRadialGradient(16, 16, 0, 16, 16, 16); dg.addColorStop(0, 'rgba(255,255,255,1)'); dg.addColorStop(0.35, 'rgba(255,255,255,.7)'); dg.addColorStop(1, 'rgba(255,255,255,0)'); dx.fillStyle = dg; dx.fillRect(0, 0, 32, 32);
            const dot = new THREE.CanvasTexture(dc); geos.push(dot); /* a soft round dot: never a bare square */
            const m = new THREE.PointsMaterial({ map: dot, color: form >= 4 ? 0xffe6b0 : 0xe8deff, size: 0.07, transparent: true, opacity: 0.85, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }); mats.push(m);
            sparks = new THREE.Points(g, m); sparks.frustumCulled = false; sparks.renderOrder = (opts.renderOrder || 70) + 0.95; group.add(sparks);
        }
        /* her own little things circling her (14 Dec 2026): pearls, stars, crystals or rings; the same kind, number and orbit in every form */
        const orbit = new THREE.Group(); orbit.position.y = ORBIT_Y[form]; group.add(orbit);
        const ob = K.orb, ok = ORBIT_K[form], orbs = [];
        let os = SD(23); const ornd = () => { os = (os * 16807) % 2147483647; return os / 2147483647; };
        function bit() {
            const z = 0.055 * ob.size;
            if (ob.kind === 'star') {
                const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, rr = i % 2 ? z * 0.45 : z * 1.25; if (i) sh.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else sh.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
                const m = glowMat([1, 0.92, 0.72], 0.95); m.side = THREE.DoubleSide; return [new THREE.ShapeGeometry(sh), m];
            }
            if (ob.kind === 'crystal') return [new THREE.OctahedronGeometry(z * 1.05), glowMat(P.b, 0.85)];
            if (ob.kind === 'ring') return [new THREE.TorusGeometry(z * 0.95, z * 0.24, 6, 18), glowMat(P.c, 0.9)];
            return [new THREE.SphereGeometry(z * 0.9, 12, 9), glowMat(P.glow, 0.9)];
        }
        for (let i = 0; i < ob.n; i++) {
            const pivot = new THREE.Group(); orbit.add(pivot);
            const free = !ob.even, tilt = free ? ob.tilt + (ornd() - 0.5) * 1.1 : ob.tilt, rr = ob.r * ok * (free ? 0.75 + ornd() * 0.5 : 1);
            pivot.rotation.z = tilt; pivot.rotation.x = free ? -ornd() * 0.35 : 0;   /* a free swarm only ever tips up in front (never down over her face) */
            const gm = bit(), m = add(gm[0], gm[1], pivot); m.position.set(rr, 0, 0); m.renderOrder = (opts.renderOrder || 70) + 0.96;
            orbs.push({ pivot, m, a0: free ? ornd() * 6.283 : i / ob.n * 6.283, sp: ob.spin * (free ? 0.7 + ornd() * 0.6 : 1), bob: ornd() * 6.283 });
        }
        /* the middle of the body sits at the origin, so she turns round her own centre */
        const lift = LIFT[form]; group.children.forEach(c => { c.position.y += lift; });
        const state = { form, t: 0 }, fq = new THREE.Quaternion(), fn = new THREE.Vector3(), fp = new THREE.Vector3();
        function update(dt, o) {
            o = o || {}; state.t = o.t != null ? o.t : state.t + dt;
            const sl = clamp(o.sleep || 0, 0, 1);
            U.uT.value = state.t * (1 - 0.6 * sl); U.uPulse.value = clamp(o.pulse || 0, 0, 1) * (1 - 0.5 * sl); U.uSpeed.value = clamp(o.speed || 0, 0, 1);
            U.uOpen.value = sl * 0.5; U.uDim.value = 1 - 0.35 * sl;
            if (o.vel) U.uVel.value.set(o.vel[0], o.vel[1], o.vel[2]);
            const br = 1 + 0.08 * Math.sin(state.t * 2.1) + 0.12 * U.uPulse.value; brain.scale.setScalar(br * (1 - 0.15 * sl));
            if (halo) halo.rotation.z = state.t * 0.4;
            if (halo2) halo2.rotation.z = -state.t * 0.25;
            if (veils) veils.material.uniforms.uAlpha.value = (0.26 + 0.1 * Math.sin(state.t * 0.7)) * (1 - 0.5 * sl);
            for (let i = 0; i < orbs.length; i++) {
                const o2 = orbs[i]; o2.pivot.rotation.y = o2.a0 + state.t * o2.sp * (1 - 0.7 * sl);
                o2.m.position.y = Math.sin(state.t * 1.3 + o2.bob) * 0.035; o2.m.rotation.y = state.t * 1.1 + o2.bob; o2.m.rotation.x = state.t * 0.6;
            }
            if (sparks) { sparks.rotation.y = state.t * 0.12; sparks.material.opacity = 0.55 + 0.3 * Math.sin(state.t * 1.7); }
            if (face) face.scale.y = sl > 0.6 ? 0.25 : (Math.sin(state.t * 0.9) > 0.985 ? 0.15 : 1); /* asleep: eyes closed; awake: a blink now and then */
            if (face && o.eye) {     /* o.eye = where you are (world): only the side of her face turned to you is drawn */
                group.getWorldQuaternion(fq);
                face.children.forEach(c => {
                    fn.copy(c.userData.n).applyQuaternion(fq); c.getWorldPosition(fp); fp.subVectors(o.eye, fp).normalize();
                    const k = seen([fn.x, fn.y, fn.z], [fp.x, fp.y, fp.z]); c.material.opacity = c.userData.op * k; c.visible = k > 0.01;
                });
                state.faded = true;
            } else if (face && state.faded) { face.children.forEach(c => { c.material.opacity = c.userData.op; c.visible = true; }); state.faded = false; }   /* nobody says where you are: all of her face, as before */
        }
        function dispose() { if (group.parent) group.parent.remove(group); geos.forEach(g => g.dispose()); mats.forEach(m => m.dispose()); }
        return { group, update, dispose, form, look: K.key, height: HEIGHT[form] };
    }
    W.LowiCellJelly = Object.assign({ make }, core);
})();
