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
   15 Dec 2026 (owner: "it just looks like a jellyfish ... why is it pink? And then someone else also has their version that's also pink.
   Why is it not aligned with my star sign color? ... my evolution looks smaller and also weaker and also more non-impressive than the one
   before"): her colours are her star sign's own two colours (companion-birth-core.js SIGNS main and accent, mirrored in SIGN_COL so
   this file stays a pure module; no sign = calm pearl glass, never pink), the same main colour in every form; her face (eyes with
   their lights, cheeks, smile, blink, asleep) is on every form, on the front of her head; and every evolution is a real upgrade:
   bigger on Home (MAIN_W: her main body, at least 15% wider each time, Aurora about twice the Jellybud) and richer (sparkles, a
   halo, a solid cell planet, a crown of light with points, veils and wings). The things circling her are little gems that glow in
   her colours, never pale squares.
   No textures, no lights needed (own shaders), no loop of its own. Pure helpers are tested in tests/cell-jelly-3d.test.cjs. */
(function () {
    'use strict';
    const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
    /* ---------- pure helpers ---------- */
    function hsl2rgb(h, s, l) { h = ((h % 360) + 360) % 360 / 360; const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q, f = t => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 0.5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; }; return [f(h + 1 / 3), f(h), f(h - 1 / 3)]; }
    /* 15 Dec 2026: each star sign's own two colours, exactly as companion-birth-core.js SIGNS names them (main, accent); a test keeps
       this copy equal to it */
    const SIGN_COL = {
        aries: ['#ff7a63', '#ffb36b'], taurus: ['#7fd6a3', '#e7d9a8'], gemini: ['#ffe27a', '#9fe6ff'], cancer: ['#b9d4ff', '#f0e6ff'],
        leo: ['#ffc24d', '#ff8a3d'], virgo: ['#9fd8b8', '#d8c9a3'], libra: ['#ffb3d1', '#c9b8ff'], scorpio: ['#c86bff', '#ff5f8f'],
        sagittarius: ['#a98bff', '#ff9f6b'], capricorn: ['#8fc3b4', '#d4c6a2'], aquarius: ['#5fd8ff', '#8f9bff'], pisces: ['#7fe0e0', '#b8a6ff']
    };
    /* how those two colours are drawn on her glass: [hue, saturation, light] of her main colour and of her accent. The hue stays within
       a few degrees of the named colour; saturation and light are chosen so each sign reads at once on the dark water (leo gold, not
       cream; aries coral red) and the close ones stay apart: taurus a rich emerald with warm gold, virgo a pale whitish mint with cream,
       capricorn a deeper bluish jade with bronze, pisces aqua seafoam with lavender; leo gold with orange, gemini lemon with sky blue;
       libra rose, scorpio magenta, sagittarius violet. No sign: calm pearl glass, almost no colour at all. */
    const TONE = {
        aries: [[8, 0.94, 0.62], [30, 1, 0.62]], taurus: [[140, 0.66, 0.46], [44, 0.86, 0.6]], gemini: [[51, 1, 0.62], [197, 1, 0.66]],
        cancer: [[217, 0.78, 0.78], [266, 0.75, 0.86]], leo: [[38, 1, 0.54], [20, 1, 0.56]], virgo: [[150, 0.5, 0.8], [44, 0.62, 0.82]],
        libra: [[338, 0.95, 0.74], [256, 0.9, 0.78]], scorpio: [[290, 0.86, 0.6], [342, 1, 0.62]], sagittarius: [[254, 0.9, 0.7], [22, 1, 0.64]],
        capricorn: [[172, 0.55, 0.42], [30, 0.62, 0.52]], aquarius: [[198, 1, 0.56], [232, 1, 0.74]], pisces: [[176, 0.72, 0.6], [258, 0.95, 0.8]]
    };
    const NONE = [[40, 0.07, 0.86], [215, 0.12, 0.9]], NUDGE = 8;
    /* his painted forms are teal and lavender (Pisces's colours): HUE is the turn from the painting's teal (180) to the sign's named
       colour (cell-medusa.js and companion-portrait.js use the same numbers for the painted stand-in; Pisces 0) */
    const hexHue = x => { const r = parseInt(x.slice(1, 3), 16), g = parseInt(x.slice(3, 5), 16), b = parseInt(x.slice(5, 7), 16), mx = Math.max(r, g, b), d = mx - Math.min(r, g, b); if (!d) return 0; const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return (h * 60 + 360) % 360; };
    const PAINT_HUE = 180, HUE = {};
    Object.keys(SIGN_COL).forEach(k => { let d = hexHue(SIGN_COL[k][0]) - PAINT_HUE; d = ((d + 540) % 360) - 180; HUE[k] = Math.round(d); });
    /* her colours: a = her main glass, b = her accent (tentacle tips, frill, the heart glowing in her, veins), c = a deeper, richer main,
       glow = a light tint of her main, deep = a dark main. nudge = her own shade (look().hue), never more than NUDGE degrees. */
    function palette(sign, nudge) {
        const k = String(sign || '').toLowerCase(), T = TONE[k] || NONE, d = TONE[k] ? clamp(+nudge || 0, -NUDGE, NUDGE) : 0, m = T[0], x = T[1], h = m[0] + d;
        return {
            a: hsl2rgb(h, m[1], m[2]),
            b: hsl2rgb(x[0] + d, x[1], x[2]),
            c: hsl2rgb(h, Math.min(1, m[1] * 1.04 + 0.04), Math.max(0.22, m[2] - 0.17)),
            glow: hsl2rgb(h, m[1] * 0.85, Math.min(0.93, m[2] + 0.2)),
            deep: hsl2rgb(h, m[1] * 0.7, 0.26)
        };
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
    /* the form for the level band, the names (his painting's names in every language), and per form (15 Dec 2026, in her own units, for
       the classic look; her own look stretches them a little, the same in every form):
       HEIGHT = her whole body at rest, from the top of her head or crown to her tentacle tips; LIFT = how far it is lifted so the middle
       of the body sits at the origin; MAIN_W = how wide her main body is (the dome, the bell, the lotus: not tentacles, veils, wings or
       the things circling her), every form at least 15% wider than the one before, Aurora about twice the Jellybud; SPAN = half of the
       widest thing she has (wings, veils, her circling things), so Home keeps all of her on the screen; EYE_Y = her eye line. */
    const FORMS = ['Jellybud', 'Bloomedusa', 'Floramedusa', 'Celestial Bloom', 'Radiant Celestial Bloom', 'Aurora Medusa'];
    const HEIGHT = [1.18, 2, 2.3, 2.85, 3.25, 3.7], LIFT = [-0.09, 0.18, 0.08, -0.05, -0.13, -0.25];
    const MAIN_W = [1.05, 1.24, 1.46, 1.71, 2, 2.32], SPAN = [0.82, 0.88, 0.84, 0.9, 1.04, 1.22], EYE_Y = [0.2, 0.32, 0.5, 0.8, 0.9, 1];
    /* where her little things circle (before the lift) and how far out, per form: above her eyes and round her head, so in front of
       her they pass over her brow, never over her eyes; BIT = how big they are */
    const ORBIT_Y = [0.42, 0.55, 0.8, 1.2, 1.3, 1.45], ORBIT_K = [1.3, 1.4, 1.3, 1.35, 1.4, 1.45], BIT = [1, 1.08, 1.16, 1.24, 1.32, 1.4];
    /* the lotus forms: how big the lotus is, how tall her head sits and how big it is */
    const LOTUS = [0, 0, 1.08, 1.16, 1.35, 1.56], HEAD_Y = [0, 0, 0.5, 0.8, 0.9, 1], HEAD_R = [0, 0, 0.37, 0.42, 0.46, 0.5];
    const core = { HUE, SIGN_COL, TONE, NONE, NUDGE, PAINT_HUE, palette, formFor, swimStep, hsl2rgb, faceBasis, faceYaw, turnTo, seen, FORMS, HEIGHT, LIFT, MAIN_W, SPAN, EYE_Y, ORBIT_Y, ORBIT_K, BIT, LOTUS, HEAD_Y, HEAD_R, lookKey, parseLook, look };
    if (typeof module === 'object' && module.exports) { module.exports = core; return; }
    const W = window;
    if (W.LowiCellJelly) return;

    /* ---------- shaders ---------- */
    const MEM_V = 'attribute float aRim;uniform float uPulse,uSpeed,uT,uOpen;varying vec3 vN,vV;varying vec2 vUv;' +
        'void main(){vec3 p=position;float k=aRim;' +
        'p.xz*=1.0-(0.22*uPulse+0.12*uSpeed+0.18*uOpen)*pow(k,1.3);p.y+=0.09*uPulse*k*k-0.05*uOpen*k;p.y*=1.0+0.24*uSpeed;' +
        'p.xz*=1.0+sin(uT*1.3+position.y*6.0+atan(position.z,position.x)*3.0)*0.014*k;' +
        'vec4 mv=modelViewMatrix*vec4(p,1.0);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);vUv=uv;gl_Position=projectionMatrix*mv;}';
    /* 15 Dec 2026: her rim lights in her own light colour (uR), not white, so her glass stays her colour */
    const MEM_F = 'precision highp float;uniform vec3 uA,uB,uC,uR;uniform float uAlpha,uVeins,uGlow,uDim,uRk;varying vec3 vN,vV;varying vec2 vUv;' +
        'void main(){float f=pow(1.0-abs(dot(normalize(vN),normalize(vV))),1.7);vec3 col=mix(uA,uB,smoothstep(0.05,0.95,vUv.y));' +
        'float v=pow(abs(sin(vUv.x*3.14159*uVeins)),16.0)*smoothstep(0.12,0.9,vUv.y);col+=uC*v*0.55;col=mix(col,uR,f*uRk);col+=uGlow*uC*(1.0-vUv.y);' +
        'float a=uAlpha*(0.5+0.5*vUv.y)+f*0.65+v*0.3;gl_FragColor=vec4(col*uDim,clamp(a,0.0,1.0));}';
    const TEN_V = 'attribute float aT;attribute float aPh;uniform float uPulse,uSpeed,uT,uSway,uTrail;uniform vec3 uVel;varying float vT;varying float vPh;' +
        'void main(){vec3 p=position;float s=aT,amp=mix(1.0,0.3,uSpeed)*uSway;' +
        'p.x+=sin(uT*1.7+aPh-s*5.0)*0.13*s*amp+sin(uT*0.6+aPh*2.3)*0.07*s*s*amp;p.z+=cos(uT*1.3+aPh*1.7-s*4.0)*0.13*s*amp+cos(uT*0.5+aPh*1.3)*0.07*s*s*amp;' +
        'p.xz-=uVel.xz*s*s*uTrail;p.xz*=1.0-(0.3*uSpeed+0.12*uPulse)*s;p.y-=(0.22*uSpeed-0.06*uPulse)*s;' +
        'vT=s;vPh=aPh;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);}';
    const TEN_F = 'precision highp float;uniform vec3 uA,uB;uniform float uAlpha,uDim,uT;varying float vT;varying float vPh;' +
        'void main(){vec3 col=mix(uA,uB,vT);float d=pow(abs(sin(vT*11.0+vPh*3.0-uT*0.8)),18.0);col+=d*0.35;' +
        'float a=uAlpha*pow(1.0-vT,0.7)*0.8+d*0.25*(1.0-vT);gl_FragColor=vec4(col*uDim,clamp(a,0.0,1.0));}';
    /* 15 Dec 2026: a soft light that always faces you (her halo, the light rays behind her crown, the glow round each of her things):
       one square, its round fall-off (or its rays) drawn by the shader, sized with her */
    const BB_V = 'uniform float uSize;varying vec2 vUv;void main(){vUv=uv*2.0-1.0;vec4 mv=modelViewMatrix*vec4(0.0,0.0,0.0,1.0);' +
        'mv.xy+=position.xy*uSize*length(modelMatrix[0].xyz);gl_Position=projectionMatrix*mv;}';
    const BB_F = 'precision highp float;uniform vec3 uCol;uniform float uOp,uRays,uT,uDim;varying vec2 vUv;' +
        'void main(){float r=length(vUv);if(r>1.0)discard;float a=pow(1.0-r,2.2);' +
        'if(uRays>0.0){float an=atan(vUv.y,vUv.x);float ry=pow(abs(cos(an*uRays*0.5+uT*0.12)),22.0)+0.55*pow(abs(cos(an*uRays*0.5+0.9-uT*0.07)),40.0);' +
        'a=ry*pow(1.0-r,1.4)*smoothstep(0.12,0.32,r)+0.25*pow(1.0-r,3.0);}' +
        'gl_FragColor=vec4(uCol*uDim,a*uOp);}';
    /* her little things: lit gems (a light from above, a white glint, a rim of her accent); a star is drawn flat and always faces you */
    const GEM_V = 'varying vec3 vN,vV;varying vec2 vP;void main(){vec4 mv=modelViewMatrix*vec4(position,1.0);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);vP=position.xy;gl_Position=projectionMatrix*mv;}';
    const STAR_V = 'uniform float uSpin;varying vec3 vN,vV;varying vec2 vP;void main(){float c=cos(uSpin),s=sin(uSpin);vec2 q=vec2(c*position.x-s*position.y,s*position.x+c*position.y);' +
        'vec4 mv=modelViewMatrix*vec4(0.0,0.0,0.0,1.0);mv.xy+=q*length(modelMatrix[0].xyz);vN=vec3(0.0,0.0,1.0);vV=vec3(0.0,0.0,1.0);vP=position.xy;gl_Position=projectionMatrix*mv;}';
    const GEM_F = 'precision highp float;uniform vec3 uA,uB;uniform float uOp,uFlat,uSize,uDim;varying vec3 vN,vV;varying vec2 vP;' +
        'void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 L=normalize(vec3(-0.35,0.8,0.5)),V=normalize(vV);' +
        'float l=0.42+0.58*max(dot(n,L),0.0),sp=pow(max(dot(reflect(-L,n),V),0.0),18.0),f=pow(1.0-abs(dot(n,V)),2.0);' +
        'vec3 col=uA*l+uB*f*0.9+vec3(sp*0.85);' +
        'if(uFlat>0.5){float r=length(vP)/uSize;col=mix(vec3(1.0,0.98,0.92),uA,smoothstep(0.05,0.75,r))+uB*0.3*smoothstep(0.5,1.0,r);}' +
        'gl_FragColor=vec4(col*uDim,uOp);}';

    function make(THREE, opts) {
        opts = opts || {};
        const form = clamp(opts.form | 0, 0, 5), K = look(opts.look), P = palette(opts.sign, K.hue), V3 = a => new THREE.Vector3(a[0], a[1], a[2]);
        const R0 = opts.renderOrder || 70;
        /* her own seeds: the classic fixed ones when she has no look, else hers (same in every form) */
        const SD = k => K.seed ? ((K.seed + k * 7919) % 2147483646) + 1 : k;
        const group = new THREE.Group(); group.name = 'cell-jelly';
        const U = { uPulse: { value: 0 }, uSpeed: { value: 0 }, uT: { value: 0 }, uOpen: { value: 0 }, uDim: { value: 1 }, uVel: { value: new THREE.Vector3() } };
        const mats = [], geos = [];
        const order = { n: 0 };
        function add(geo, mat, parent) { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = R0 + (order.n++) * 0.005; (parent || group).add(m); if (geos.indexOf(geo) < 0) geos.push(geo); return m; }
        function mem(o) {
            const m = new THREE.ShaderMaterial({ vertexShader: MEM_V, fragmentShader: MEM_F, transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide,
                blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending,
                uniforms: Object.assign({ uA: { value: V3(o.a || P.a) }, uB: { value: V3(o.b || P.b) }, uC: { value: V3(o.c || P.c) }, uR: { value: V3(o.rim || [1, 1, 1]) }, uRk: { value: o.rk == null ? 0.55 : o.rk }, uAlpha: { value: o.alpha == null ? 0.5 : o.alpha }, uVeins: { value: o.veins || 0 }, uGlow: { value: o.glow || 0 } }, U) });
            mats.push(m); return m;
        }
        function ten(o) {
            const m = new THREE.ShaderMaterial({ vertexShader: TEN_V, fragmentShader: TEN_F, transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending,
                uniforms: Object.assign({ uA: { value: V3(o.a || P.a) }, uB: { value: V3(o.b || P.b) }, uAlpha: { value: o.alpha == null ? 0.8 : o.alpha }, uSway: { value: o.sway == null ? 1 : o.sway }, uTrail: { value: o.trail == null ? 1 : o.trail } }, U) });
            mats.push(m); return m;
        }
        function glowMat(col, op, normal) { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(col[0], col[1], col[2], THREE.SRGBColorSpace || 'srgb'), transparent: true, opacity: op, depthWrite: false, depthTest: false, blending: normal ? THREE.NormalBlending : THREE.AdditiveBlending, side: THREE.DoubleSide }); mats.push(m); return m; }
        const quad = new THREE.PlaneGeometry(1, 1); geos.push(quad);
        function bbMat(col, op, size, rays) {
            const m = new THREE.ShaderMaterial({ vertexShader: BB_V, fragmentShader: BB_F, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
                uniforms: { uCol: { value: V3(col) }, uOp: { value: op }, uSize: { value: size }, uRays: { value: rays || 0 }, uT: U.uT, uDim: U.uDim } });
            mats.push(m); return m;
        }
        /* a soft light behind her (drawn before all of her) */
        function light(y, size, col, op, rays) { const m = add(quad, bbMat(col, op, size, rays)); m.position.y = y; m.renderOrder = R0 - 0.3 + (rays ? 0.05 : 0); return m; }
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
        /* a ring of petals: each a curved leaf from the centre outwards, opening by `open` (0 = closed up, 1.4 = lying flat);
           o.yaws: the petals' own directions (radians) instead of an even ring */
        function petals(n, len, wid, open, o) {
            o = o || {}; const A = 8, Bn = 12, pos = [], uv = [], rim = [], idx = []; let base = 0;
            for (let k = 0; k < n; k++) {
                const yaw = o.yaws ? o.yaws[k] : (k + (o.offset || 0)) / n * Math.PI * 2, cy = Math.cos(yaw), sy = Math.sin(yaw);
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
                /* o.side: only to her left and right, never in front of her face */
                const th = o.side ? (k % 2 ? Math.PI : 0) + (rnd() - 0.5) * 0.9 + (k % 4 > 1 ? -0.45 : 0.45) : (k + rnd() * 0.5) / n * Math.PI * 2, rr = ringR * (o.fill ? Math.sqrt(rnd()) : 1), x0 = Math.cos(th) * rr, z0 = Math.sin(th) * rr, L = len * (0.45 + 0.75 * rnd()), ph = rnd() * 6.28;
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
        /* 15 Dec 2026: points of light standing on a ring (her crown): n points, h tall, w wide at the foot, leaning out by lean */
        function spikes(n, r, h, w, lean) {
            const pos = [], idx = [];
            for (let k = 0; k < n; k++) {
                const th = k / n * Math.PI * 2, c = Math.cos(th), s = Math.sin(th), hk = h * (k % 2 ? 0.72 : 1), b = pos.length / 3;
                const bx = c * r, bz = s * r;
                pos.push(bx - s * w, 0, bz + c * w, bx + c * w * 0.6, 0, bz + s * w * 0.6, bx + s * w, 0, bz - c * w, bx - c * w * 0.6, 0, bz - s * w * 0.6, bx + c * lean * hk, hk, bz + s * lean * hk);
                idx.push(b, b + 1, b + 4, b + 1, b + 2, b + 4, b + 2, b + 3, b + 4, b + 3, b, b + 4);
            }
            const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); return g;
        }
        const brain = new THREE.Group(); group.add(brain);
        function orb(x, y, z, r, col, op, parent) { const g = new THREE.SphereGeometry(r, 14, 10); const m = add(g, glowMat(col, op), parent || brain); m.position.set(x, y, z); return m; }
        /* a cluster of little cells (the brain): a ball of glowing spheres */
        function cells(n, R, y, r, seed, op) { let s = seed || 3; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
            for (let i = 0; i < n; i++) { const u = rnd() * 2 - 1, th = rnd() * 6.283, q = Math.sqrt(1 - u * u), d = R * Math.cbrt(rnd()); orb(Math.cos(th) * q * d, y + u * d, Math.sin(th) * q * d, r * (0.6 + 0.8 * rnd()), [P.a, P.b, P.glow][i % 3], op || 0.32); } }
        const dome = (r, h, lip) => t => { const a = t * Math.PI * 0.5 * (1 + (lip || 0)); return [Math.sin(a) * r, Math.cos(a) * h]; };
        const sph = R => t => { const a = t * Math.PI; return [Math.sin(a) * R, Math.cos(a) * R]; };
        /* the front of an egg-shaped head (centre y0, radii rx, ry, rz): how far forward its skin is at (x, y) */
        const ell = (y0, rx, ry, rz) => (x, y) => rz * Math.sqrt(Math.max(0.02, 1 - (x / rx) * (x / rx) - ((y - y0) / ry) * ((y - y0) / ry)));
        let crown = null, crown2 = null, sparks = null, face = null, veils = null, rays = null, main = null;
        /* her main body is drawn exactly MAIN_W wide (times her own width) seen from the front, whatever her scallops, petals and curls:
           so every evolution is really that much bigger, for everyone. Returns the factor her main body is stretched by sideways. */
        const fitK = geo => { const p = geo.attributes.position; let x0 = 0, x1 = 0; for (let i = 0; i < p.count; i++) { const x = p.getX(i); if (x < x0) x0 = x; if (x > x1) x1 = x; } return x1 - x0 > 0 ? MAIN_W[form] * K.wide / (x1 - x0) : 1; };
        const fitted = (geo, mat) => { const k = fitK(geo), m = add(geo, mat); m.scale.set(k, 1, k); return m; };
        const N = (n, k) => Math.max(3, Math.round(n * (k || K.arms))), wd = K.wide, tl = K.tall;
        /* ---------- her face (the Jellybud's, 8 Dec; on every form, 15 Dec 2026, owner: "what gave the companion personality is kind of
           gone") ----------: dark eyes with a light in each, cheeks, a small smile, on the front of her head. cy = her eye line, surf =
           how far forward her skin is there, s = how big her face is (1 = the Jellybud's), se = how big her eyes are. The group sits on
           her eye line, so a blink or sleep closes her eyes where they are. */
        function makeFace(cy, surf, s, se) {
            face = new THREE.Group(); face.position.y = cy; group.add(face);
            const dark = new THREE.MeshBasicMaterial({ color: 0x1b1840, depthTest: false, depthWrite: false, transparent: true }); mats.push(dark);
            const white = new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false, depthWrite: false, transparent: true }); mats.push(white);
            const blush = new THREE.MeshBasicMaterial({ color: 0xff8fb6, transparent: true, opacity: 0.55, depthTest: false, depthWrite: false }); mats.push(blush);
            /* her own eyes: a little bigger or smaller, a little closer or further apart */
            const ex = 0.17 * K.gap * s, er = 0.062 * K.eye * se, hr = 0.02 * K.eye * se;
            [-1, 1].forEach(sx => {
                const ez = surf(sx * ex, cy);
                const e = add(new THREE.SphereGeometry(er, 16, 12), dark, face); e.position.set(sx * ex, 0, ez); e.scale.set(1, 1.15, 0.5);
                const h = add(new THREE.SphereGeometry(hr, 8, 6), white, face); h.position.set(sx * ex + hr, 0.03 * K.eye * se, ez + 0.035 * se);
                const bx = sx * 0.29 * s, by = -0.09 * s, bl = add(new THREE.CircleGeometry(0.05 * s, 16), blush, face); bl.position.set(bx, by, surf(bx, cy + by) - 0.01 * s); bl.rotation.y = sx * 0.6;
            });
            const sm = add(new THREE.TorusGeometry(0.045 * s, 0.011 * s, 6, 14, Math.PI), dark, face); sm.position.set(0, -0.07 * s, surf(0, cy - 0.07 * s) - 0.01 * s); sm.rotation.z = Math.PI;
            /* her face is drawn over her glass: each part fades by itself as it turns away from you, so from behind you see no face at all */
            face.children.forEach(c => { c.renderOrder = R0 + 0.9; c.material = c.material.clone(); mats.push(c.material); c.userData.op = c.material.opacity; c.userData.n = new THREE.Vector3(c.position.x, 0, c.position.z).normalize(); });
        }
        const gold = [Math.min(1, 0.86 + P.a[0] * 0.14), Math.min(1, 0.6 + P.a[1] * 0.2), Math.min(1, 0.16 + P.a[2] * 0.3)];   /* warm gold mixed with her colour */

        if (form === 0) {            /* Jellybud: a soft dome, a face, a frill of short petals */
            add(strands(N(9), 0.3 * wd, -0.02, 0.42 * K.reach, 0.11, { frill: true, spread: 0.5, seed: SD(5) }), ten({ alpha: 0.62, sway: 0.7, trail: 0.6, a: P.a, b: P.b }));
            orb(0, 0.2 * tl, 0, 0.2, P.b, 0.2);
            const g = bell(dome(0.52 * wd, 0.5 * tl, 0.12), { lobes: K.lobes, lobeDepth: 0.05 * (K.edge ? 1.8 : 1), lobePow: 6 }), k = fitK(g);
            main = fitted(g, mem({ alpha: 0.72, a: P.a, b: P.a, c: P.c, glow: 0.12, rim: P.glow, rk: 0.5 }));
            makeFace(EYE_Y[0] * tl, ell(0, 0.52 * wd * k, 0.5 * tl, 0.52 * wd * k), wd, 1);
        } else if (form === 1) {     /* Bloomedusa: a taller petal bell with her face, a heart of her accent glowing through it, ribbon arms,
                                        long fine tentacles and the Jellybud's frill round its rim */
            const Hb = 0.66 * tl, g = bell(dome(0.535 * wd, Hb, 0.2), { lobes: 6 + K.petal, lobeDepth: 0.2 * (K.edge ? 1.25 : 1), droop: 0.2, lobePow: 2 }), R = 0.535 * wd * fitK(g);
            light(0.2 * tl, 1.7, P.glow, 0.18);
            add(strands(N(18), 0.4 * wd, 0.02, 1.05 * K.reach, 0.022, { seed: SD(11), spread: 0.25 }), ten({ alpha: 0.75, a: P.a, b: P.b }));
            add(strands(N(6), 0.15 * wd, 0.05, 0.85 * K.reach, 0.11, { frill: true, seed: SD(4) }), ten({ alpha: 0.6, sway: 0.8, a: P.glow, b: P.b }));
            add(strands(N(10), 0.9 * R, -0.12 * tl, 0.3 * K.reach, 0.1, { frill: true, spread: 0.5, seed: SD(5) }), ten({ alpha: 0.5, sway: 0.7, trail: 0.6, a: P.a, b: P.b }));
            orb(0, 0.24 * tl, 0, 0.17, P.b, 0.32);
            cells(7, 0.12, 0.28 * tl, 0.05, SD(9));
            add(bell(dome(0.3 * wd, 0.34 * tl), { still: false }), mem({ alpha: 0.32, a: P.b, b: P.c, glow: 0.35, add: true })).position.y = 0.12 * tl;
            main = fitted(g, mem({ alpha: 0.55, veins: 12, a: P.a, b: P.a, c: P.b, rim: P.glow, rk: 0.5 }));
            makeFace(EYE_Y[1] * tl, ell(0, R, Hb, R), 1.12 * wd, 1.12);
        } else {                     /* Floramedusa, Celestial Bloom, Radiant, Aurora: the bell has opened into a lotus round her head */
            const cel = form >= 3, pl = K.petal, cu = K.edge ? 0.12 : 0, Ls = LOTUS[form], hy = HEAD_Y[form] * tl, hr = HEAD_R[form];
            /* her halo: the soft light of her glow colour behind her, stronger every form */
            light(hy * 0.7, [0, 0, 2.6, 3.2, 3.7, 4.4][form], P.glow, [0, 0, 0.3, 0.42, 0.5, 0.58][form]);
            if (form >= 4) rays = light(hy, form === 5 ? 4.6 : 3.8, form === 5 ? [0, 1, 2].map(i => (gold[i] + P.glow[i]) / 2) : gold, form === 5 ? 0.44 : 0.42, 14);   /* the Aurora's rays: gold and her glow */
            add(strands(N(cel ? 22 : 16), 0.22 * wd * Ls, -0.05, [0, 0, 1.0, 1.12, 1.22, 1.3][form] * K.reach, 0.022, { seed: SD(21), spread: 0.6, fill: true }), ten({ alpha: 0.8, a: P.a, b: P.b }));
            add(strands(N(cel ? 8 : 7), 0.12 * wd * Ls, -0.02, [0, 0, 0.8, 0.92, 1.0, 1.05][form] * K.reach, 0.1 * Ls, { frill: true, seed: SD(8), spread: 0.4 }), ten({ alpha: 0.55, sway: 0.8, a: P.glow, b: P.b }));
            const rim = form >= 4 ? gold : P.glow, rk = form >= 4 ? 0.75 : 0.6;
            if (form === 5) {        /* Aurora Medusa: wide faint outer petals like wings, to both sides */
                const d = Math.PI / 180;
                add(petals(4, 1.05 * tl * Ls * 0.72, 0.5 * wd * Ls * 0.72, 1.72, { curl: -0.85, r0: 0.16, yaws: [62 * d, 118 * d, 242 * d, 298 * d] }), mem({ alpha: 0.16, veins: 2, a: P.glow, b: P.b, rim: P.b, rk: 0.8 }));
            }
            /* the outer ring: one petal reaches out to each side where the count allows, none points straight at you */
            const no = (cel ? 11 : 9) + pl;
            main = fitted(petals(no, 0.74 * tl * Ls, 0.3 * wd * Ls, 1.75, { curl: -0.45 - cu, offset: no % 4 ? (no / 4) % 1 : 0.5, r0: 0.1 * Ls }), mem({ alpha: 0.46, veins: 3, a: P.a, b: P.b, c: P.glow, rim, rk }));
            add(petals((cel ? 7 : 6) + pl, 0.55 * tl * Ls, 0.26 * wd * Ls, 1.15, { curl: -0.5 - cu, offset: 0.5, r0: 0.08 * Ls }), mem({ alpha: 0.52, veins: 3, a: P.c, b: P.b, c: P.glow, rim, rk }));
            if (cel) add(petals(5 + pl, 0.34 * tl * Ls, 0.2 * wd * Ls, 0.6, { curl: -0.35, offset: 0.5, r0: 0.06 * Ls }), mem({ alpha: 0.5, veins: 3, a: P.glow, b: P.b, rim, rk }));
            if (!cel) {              /* Floramedusa: a round glowing head, a ball of cells inside her glass */
                orb(0, hy, 0, hr * 0.55, P.b, 0.38);
                cells(12, hr * 0.62, hy, 0.06, SD(5), 0.4);
                add(bell(sph(hr), { still: true }), mem({ alpha: 0.5, a: P.glow, b: P.a, c: P.b, glow: 0.3, rim: P.glow, rk: 0.6 })).position.y = hy;
            } else {                 /* a bright cell planet: a solid lit core, her cells on it, a glass skin round it */
                const mid = [0, 1, 2].map(i => (P.a[i] + P.glow[i]) / 2);
                add(bell(sph(hr * 0.92), { still: true }), mem({ alpha: 0.92, a: mid, b: P.a, c: P.glow, glow: 0.4, rim: P.glow, rk: 0.3 })).position.y = hy;
                cells(16, hr * 0.72, hy, 0.085, SD(13), 0.5);
                add(bell(sph(hr), { still: true }), mem({ alpha: 0.18, a: P.a, b: P.b, rim: P.glow, rk: 0.9 })).position.y = hy;
            }
            makeFace(EYE_Y[form] * tl, ell(hy, hr, hr, hr), hr / 0.42 * 1.02, hr / 0.42 * (cel ? 1.05 : 1.2));
            if (form >= 4) {         /* her crown of light: a band and points rising from it, over her head */
                const cy = hy + hr + 0.06;
                crown = add(new THREE.TorusGeometry(0.26, 0.032, 8, 48), glowMat(gold, 0.95, true)); crown.rotation.x = Math.PI / 2; crown.position.y = cy;
                const sp1 = add(spikes(7, 0.26, 0.34, 0.06, 0.25), glowMat(gold, 0.92, true)); sp1.position.y = cy; sp1.userData.spin = 0.4; crown.userData.pts = sp1;
            }
            if (form === 5) {        /* Aurora Medusa: a second, wider, tilted crown and long veils of northern light round both sides */
                const cy = hy + hr + 0.2;
                crown2 = add(new THREE.TorusGeometry(0.44, 0.022, 8, 56), glowMat(P.b, 0.9, true)); crown2.rotation.x = Math.PI / 2 + 0.3; crown2.position.y = cy;
                const sp2 = add(spikes(9, 0.44, 0.22, 0.04, 0.5), glowMat(P.b, 0.88, true)); sp2.position.y = cy; sp2.rotation.x = 0.3; sp2.userData.spin = -0.25; crown2.userData.pts = sp2;
                veils = add(strands(N(6, 1), 0.78 * wd, hy, 1.9 * K.reach, 0.26, { frill: true, seed: SD(31), spread: 0.45, side: true }), ten({ alpha: 0.32, sway: 1.25, trail: 1.3, add: true, a: P.a, b: P.b }));
            }
        }
        main.userData.main = true;
        if (form >= 1) {             /* starlight drifting round her (and from Celestial Bloom on, long trails of it behind her) */
            const mw = MAIN_W[form], n = [0, 12, 24, 30, 46, 60][form], trails = [0, 0, 0, 6, 8, 10][form], pos = [], col = []; let s = SD(17); const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
            const ca = form >= 4 ? gold : P.glow, cb = P.b;
            for (let i = 0; i < n; i++) { const th = rnd() * 6.283, r = (0.35 + rnd() * 0.7) * mw * 0.75; pos.push(Math.cos(th) * r, (HEAD_Y[form] || 0.3) + 0.4 - rnd() * (HEIGHT[form] * 0.9), Math.sin(th) * r); const c = rnd() < 0.7 ? ca : cb; col.push(c[0], c[1], c[2]); }
            for (let k = 0; k < trails; k++) { const th0 = k / trails * 6.283 + rnd(), r0 = mw * (0.3 + rnd() * 0.15); for (let j = 0; j < 9; j++) { const t = j / 8, th = th0 + t * 1.2; pos.push(Math.cos(th) * r0 * (1 - 0.4 * t), -0.1 - t * HEIGHT[form] * 0.62, Math.sin(th) * r0 * (1 - 0.4 * t)); const c = j % 3 ? ca : cb; col.push(c[0], c[1], c[2]); } }
            const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geos.push(g);
            let dot = null;
            if (typeof document !== 'undefined' && document.createElement) { const dc = document.createElement('canvas'); dc.width = dc.height = 32; const dx = dc.getContext('2d'), dg = dx.createRadialGradient(16, 16, 0, 16, 16, 16); dg.addColorStop(0, 'rgba(255,255,255,1)'); dg.addColorStop(0.35, 'rgba(255,255,255,.7)'); dg.addColorStop(1, 'rgba(255,255,255,0)'); dx.fillStyle = dg; dx.fillRect(0, 0, 32, 32); dot = new THREE.CanvasTexture(dc); geos.push(dot); } /* a soft round dot: never a bare square */
            const m = new THREE.PointsMaterial({ map: dot, vertexColors: true, size: form >= 3 ? 0.085 : 0.07, transparent: true, opacity: 0.85, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }); mats.push(m);
            sparks = new THREE.Points(g, m); sparks.frustumCulled = false; sparks.renderOrder = R0 + 0.85; group.add(sparks);
        }
        /* her own little things circling her (14 Dec 2026): pearls, stars, crystals or rings; the same kind, number and orbit in every form.
           15 Dec 2026: little lit gems in her colours, each with a soft glow round it, big enough to read on a phone */
        const orbit = new THREE.Group(); orbit.position.y = ORBIT_Y[form] * tl; group.add(orbit);
        const ob = K.orb, ok = ORBIT_K[form], orbs = [], bz = 0.068 * ob.size * BIT[form];
        let os = SD(23); const ornd = () => { os = (os * 16807) % 2147483647; return os / 2147483647; };
        function gemMat(a, b, o) {
            o = o || {}; const m = new THREE.ShaderMaterial({ vertexShader: o.flat ? STAR_V : GEM_V, fragmentShader: GEM_F, transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide,
                uniforms: { uA: { value: V3(a) }, uB: { value: V3(b) }, uOp: { value: o.op || 0.95 }, uFlat: { value: o.flat ? 1 : 0 }, uSize: { value: o.size || 1 }, uSpin: { value: 0 }, uDim: U.uDim } });
            mats.push(m); return m;
        }
        let gem = null, gemGeo = null;
        if (ob.kind === 'star') {
            const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, rr = i % 2 ? bz * 0.5 : bz * 1.3; if (i) sh.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else sh.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
            gemGeo = new THREE.ShapeGeometry(sh); gem = gemMat(P.a, P.b, { flat: true, size: bz * 1.3 });
        } else if (ob.kind === 'crystal') { gemGeo = new THREE.OctahedronGeometry(bz * 1.1); gem = gemMat(P.a, P.b, { op: 0.9 }); }
        else if (ob.kind === 'ring') { gemGeo = new THREE.TorusGeometry(bz * 0.95, bz * 0.3, 8, 22); gem = gemMat(P.b, P.a); }
        else { gemGeo = new THREE.SphereGeometry(bz * 0.95, 14, 10); gem = gemMat(P.glow, P.b); }
        const halo = bbMat(ob.kind === 'ring' ? P.b : P.a, 0.6, bz * 4.6);
        for (let i = 0; i < ob.n; i++) {
            const pivot = new THREE.Group(); orbit.add(pivot);
            const free = !ob.even, tilt = free ? ob.tilt + (ornd() - 0.5) * 1.1 : ob.tilt, rr = ob.r * ok * (free ? 0.75 + ornd() * 0.5 : 1);
            /* an even ring sits a little above her brow, never below it; a free swarm only ever tips up in front (never down over her face) */
            pivot.rotation.z = Math.min(free ? 0.5 : 0.4, Math.abs(tilt)); pivot.rotation.x = free ? -ornd() * 0.35 : 0;
            const m = add(gemGeo, gem, pivot); m.position.set(rr, 0, 0); m.renderOrder = R0 + 0.96;
            if (ob.kind === 'crystal') m.scale.set(1, 1.45, 1);
            const g = add(quad, halo, m); g.renderOrder = R0 + 0.955; m.userData.glow = g;
            orbs.push({ pivot, m, a0: free ? ornd() * 6.283 : i / ob.n * 6.283, sp: ob.spin * (free ? 0.7 + ornd() * 0.6 : 1), bob: ornd() * 6.283 });
        }
        /* the middle of the body sits at the origin, so she turns round her own centre */
        const lift = LIFT[form]; group.children.forEach(c => { c.position.y += lift; });
        const state = { form, t: 0 }, fq = new THREE.Quaternion(), fn = new THREE.Vector3(), fp = new THREE.Vector3(), gp = new THREE.Vector3(), tw = new THREE.Vector3();
        function update(dt, o) {
            o = o || {}; state.t = o.t != null ? o.t : state.t + dt;
            const sl = clamp(o.sleep || 0, 0, 1);
            U.uT.value = state.t * (1 - 0.6 * sl); U.uPulse.value = clamp(o.pulse || 0, 0, 1) * (1 - 0.5 * sl); U.uSpeed.value = clamp(o.speed || 0, 0, 1);
            U.uOpen.value = sl * 0.5; U.uDim.value = 1 - 0.35 * sl;
            if (o.vel) U.uVel.value.set(o.vel[0], o.vel[1], o.vel[2]);
            const br = 1 + 0.08 * Math.sin(state.t * 2.1) + 0.12 * U.uPulse.value; brain.scale.setScalar(br * (1 - 0.15 * sl));
            if (crown) { crown.rotation.z = state.t * 0.4; crown.userData.pts.rotation.y = state.t * crown.userData.pts.userData.spin; }
            if (crown2) { crown2.rotation.z = -state.t * 0.25; crown2.userData.pts.rotation.y = state.t * crown2.userData.pts.userData.spin; }
            if (veils) veils.material.uniforms.uAlpha.value = (0.26 + 0.1 * Math.sin(state.t * 0.7)) * (1 - 0.5 * sl);
            /* her things: in front of her they are drawn over her glass, behind her under it */
            group.updateMatrixWorld(); group.getWorldPosition(gp); group.getWorldQuaternion(fq);
            if (o.eye) tw.subVectors(o.eye, gp).normalize(); else tw.set(0, 0, 1).applyQuaternion(fq);
            for (let i = 0; i < orbs.length; i++) {
                const o2 = orbs[i]; o2.pivot.rotation.y = o2.a0 + state.t * o2.sp * (1 - 0.7 * sl);
                o2.m.position.y = Math.sin(state.t * 1.3 + o2.bob) * 0.035;
                if (ob.kind === 'ring') { o2.m.rotation.x = 0.6 + Math.sin(state.t * 0.6 + o2.bob) * 0.35; o2.m.rotation.y = state.t * 0.5 + o2.bob; }
                else { o2.m.rotation.y = state.t * 1.1 + o2.bob; o2.m.rotation.x = ob.kind === 'crystal' ? 0.25 * Math.sin(state.t * 0.6) : state.t * 0.6; }
                o2.m.getWorldPosition(fp); const front = fp.sub(gp).dot(tw) >= 0;
                o2.m.renderOrder = front ? R0 + 0.96 : R0 - 0.02; o2.m.userData.glow.renderOrder = front ? R0 + 0.955 : R0 - 0.025;
            }
            if (gem && gem.uniforms.uSpin) gem.uniforms.uSpin.value = state.t * 0.5;
            if (sparks) { sparks.rotation.y = state.t * 0.12; sparks.material.opacity = 0.6 + 0.3 * Math.sin(state.t * 1.7); }
            if (face) face.scale.y = sl > 0.6 ? 0.25 : (Math.sin(state.t * 0.9) > 0.985 ? 0.15 : 1); /* asleep: eyes closed; awake: a blink now and then */
            if (face && o.eye) {     /* o.eye = where you are (world): only the side of her face turned to you is drawn */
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
