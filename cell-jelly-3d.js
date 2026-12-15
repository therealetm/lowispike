/* LOWiSPIKE cell-jelly-3d (8 Dec 2026, Emmanuel: "What we have here now is a picture. It doesn't fit the world ... make it more
   real, but still jelly-like, jellyfish-like, just like the picture, but just 3-dimensional ... it has to face where it's going.
   And the speed should affect its whole body.")
   The cell jelly as a real 3D body, built from the forms he painted (cell-medusa.js keeps the painted portraits for cards and lists).
   14 Dec 2026 (Emmanuel: "level 1 of the companion should actually be level 2 ... with the eyes and everything ... the egg look, we're
   nuking it ... they start off with the jellyfish ... and then you create another level above"): the Puffcell egg is gone, every form
   moved down one, and a new last form came on top. The form number is still the level band (0 = levels 1-4 ... 5 = level 25):
     0 Jellybud: a soft dome with a face and a frill            3 Celestial Bloom: a planet head on a double lotus, star trails
     1 Bloomedusa: a petal bell, ribbon arms, long tentacles    4 Radiant Celestial Bloom: the same, with a crown of light
     2 Floramedusa: an open lotus round her big round head      5 Aurora Medusa: veils of her light, wings and a double crown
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
   bigger on Home and richer (sparkles, a halo, a planet head, a crown of light with points, veils and wings). The things circling
   her are little gems that glow in her colours, never pale squares.
   Second round, same day (the owner's team: her head shrank at Floramedusa, the lotus was pale, white spots sat on her face, the top
   forms all looked alike, a dark belt and a box of strings hung under the lotus): from Floramedusa on her head is a big smooth ball of
   her main colour with her face, bigger at every form (HEAD_W, her eyes too: EYE), nothing inside it but one soft glow under her
   smile; the lotus opens behind and below it in her main colour, as solid as the Bloomedusa bell, her accent only on the petal tips
   and edges and in the veins, at least 1.4 times as wide as her head; her tentacles fan out from under the petals in her main colour,
   all lengths; her halo, rays, veils and wings are her own light (shine()), so every sign's top forms differ; only the gold crown is
   the same for everyone. figure() is the average colour of a whole form (a test keeps every form within 20 degrees of the first).
   make() also says how far she reaches (ext: to a side, up, down, her things included) so Home keeps all of her on the screen.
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
       the things circling her); HEAD_W = how wide her head is, the part that carries her face (the dome, the bell, then the round head in
       the lotus): it grows at every evolution and never shrinks (second round, 15 Dec: "nobody looks at petal tips. People look at her
       face"); EYE = how big her eyes are (1 = the Jellybud's), a little bigger every form; SPAN = half of the widest thing she has
       (wings, veils, her circling things; the classic look's ext[0], Home measures each drawn body itself); EYE_Y = her eye line. */
    const FORMS = ['Jellybud', 'Bloomedusa', 'Floramedusa', 'Celestial Bloom', 'Radiant Celestial Bloom', 'Aurora Medusa'];
    const HEAD_W = [1.05, 1.24, 1.38, 1.52, 1.67, 1.83], MAIN_W = [1.05, 1.24, 1.98, 2.18, 2.38, 2.58], EYE = [1, 1.12, 1.44, 1.54, 1.64, 1.74];
    const HEIGHT = [1.18, 2, 2.52, 2.73, 3.22, 3.62], LIFT = [-0.09, 0.18, 0.57, 0.6, 0.47, 0.39];
    const SPAN = [0.89, 0.96, 1, 1.09, 1.2, 1.31], EYE_Y = [0.2, 0.32, 0, 0, 0, 0];
    /* where her little things circle (before the lift) and how far out, per form: above her eyes and round her head, so in front of
       her they pass over her brow, never over her eyes; BIT = how big they are */
    const ORBIT_Y = [0.42, 0.55, 0.62, 0.62, 0.62, 0.62], ORBIT_K = [1.3, 1.4, 0, 0, 0, 0], BIT = [1, 1.08, 1.16, 1.24, 1.32, 1.4];
    /* the lotus forms (2-5): HEAD_Y = where the middle of her head is (before the lift) */
    const HEAD_Y = [0, 0, 0, 0, 0, 0];
    /* her colour as light (her halo, the rays, the veils, the sparkles from the crown on): her main colour, lighter and still clearly hers,
       so the top forms of different signs never all glow the same white-gold (second round, 15 Dec 2026) */
    function shine(sign, nudge) {
        const k = String(sign || '').toLowerCase(), T = TONE[k]; if (!T) return hsl2rgb(40, 0.1, 0.9);
        const m = T[0], h = m[0] + clamp(+nudge || 0, -NUDGE, NUDGE);
        return hsl2rgb(h, Math.max(0.62, Math.min(1, m[1])), 0.68);
    }
    /* what she is painted with, per form: the big parts (most of what you see) and the share of her they cover. The big parts are always
       her main colour (a, or its deeper shade c), on every form; her accent (b) is only on tips, edges and veins; light (s = shine) is
       her main colour as light. tests/sign-colour-forms-20261215.test.cjs checks that her whole figure keeps the same hue at every
       evolution. */
    const PAINT = [
        [['a', 0.62], ['a', 0.24], ['b', 0.06], ['glow', 0.08]],
        [['a', 0.5], ['a', 0.3], ['b', 0.08], ['glow', 0.12]],
        [['a', 0.3], ['a', 0.32], ['a', 0.18], ['b', 0.08], ['s', 0.12]],
        [['a', 0.32], ['a', 0.3], ['a', 0.16], ['b', 0.08], ['s', 0.14]],
        [['a', 0.32], ['a', 0.28], ['a', 0.14], ['b', 0.08], ['s', 0.18]],
        [['a', 0.3], ['a', 0.26], ['a', 0.12], ['b', 0.1], ['s', 0.22]]
    ];
    /* the colour her whole figure averages to on a form ([r, g, b], weighted by PAINT) */
    function figure(sign, form, nudge) {
        const P = palette(sign, nudge), S = shine(sign, nudge), out = [0, 0, 0];
        PAINT[clamp(form | 0, 0, 5)].forEach(([k, w]) => { const c = k === 's' ? S : P[k]; for (let i = 0; i < 3; i++) out[i] += c[i] * w; });
        return out;
    }
    const core = { HUE, SIGN_COL, TONE, NONE, NUDGE, PAINT_HUE, palette, shine, figure, PAINT, formFor, swimStep, hsl2rgb, faceBasis, faceYaw, turnTo, seen, FORMS, HEIGHT, LIFT, MAIN_W, HEAD_W, EYE, SPAN, EYE_Y, ORBIT_Y, ORBIT_K, BIT, HEAD_Y, lookKey, parseLook, look };
    if (typeof module === 'object' && module.exports) { module.exports = core; return; }
    const W = window;
    if (W.LowiCellJelly) return;

    /* ---------- shaders ---------- */
    const MEM_V = 'attribute float aRim;uniform float uPulse,uSpeed,uT,uOpen;varying vec3 vN,vV;varying vec2 vUv;' +
        'void main(){vec3 p=position;float k=aRim;' +
        'p.xz*=1.0-(0.22*uPulse+0.12*uSpeed+0.18*uOpen)*pow(k,1.3);p.y+=0.09*uPulse*k*k-0.05*uOpen*k;p.y*=1.0+0.24*uSpeed;' +
        'p.xz*=1.0+sin(uT*1.3+position.y*6.0+atan(position.z,position.x)*3.0)*0.014*k;' +
        'vec4 mv=modelViewMatrix*vec4(p,1.0);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);vUv=uv;gl_Position=projectionMatrix*mv;}';
    /* 15 Dec 2026: her rim lights in her own light colour (uR), not white, so her glass stays her colour. Second round: uMix = where
       along a petal her main colour turns to her accent (only the tips: the outer quarter), uEdge = her accent on a petal's side edges,
       uFlat = as solid at the root of a petal as at its tip (a lotus that reads at once, not pale slivers) */
    const MEM_F = 'precision highp float;uniform vec3 uA,uB,uC,uR;uniform vec2 uMix;uniform float uAlpha,uVeins,uGlow,uDim,uRk,uEdge,uFlat;varying vec3 vN,vV;varying vec2 vUv;' +
        'void main(){float f=pow(1.0-abs(dot(normalize(vN),normalize(vV))),1.7);vec3 col=mix(uA,uB,smoothstep(uMix.x,uMix.y,vUv.y));' +
        'col=mix(col,uB,uEdge*smoothstep(0.7,1.0,abs(vUv.x*2.0-1.0))*smoothstep(0.2,0.7,vUv.y));' +
        'float v=pow(abs(sin(vUv.x*3.14159*uVeins)),16.0)*smoothstep(0.12,0.9,vUv.y);col+=uC*v*0.55;col=mix(col,uR,f*uRk);col+=uGlow*uC*(1.0-vUv.y);' +
        'float a=uAlpha*mix(0.5+0.5*vUv.y,1.0,uFlat)+f*0.65+v*0.3;gl_FragColor=vec4(col*uDim,clamp(a,0.0,1.0));}';
    const TEN_V = 'attribute float aT;attribute float aPh;uniform float uPulse,uSpeed,uT,uSway,uTrail;uniform vec3 uVel;varying float vT;varying float vPh;' +
        'void main(){vec3 p=position;float s=aT,amp=mix(1.0,0.3,uSpeed)*uSway;' +
        'p.x+=sin(uT*1.7+aPh-s*5.0)*0.13*s*amp+sin(uT*0.6+aPh*2.3)*0.07*s*s*amp;p.z+=cos(uT*1.3+aPh*1.7-s*4.0)*0.13*s*amp+cos(uT*0.5+aPh*1.3)*0.07*s*s*amp;' +
        'p.xz-=uVel.xz*s*s*uTrail;p.xz*=1.0-(0.3*uSpeed+0.12*uPulse)*s;p.y-=(0.22*uSpeed-0.06*uPulse)*s;' +
        'vT=s;vPh=aPh;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);}';
    /* second round, 15 Dec 2026: her strands are her main colour, her accent only at the very tips (uTip), and their shimmer is her own
       light, not white (they melted into the white water of the stream) */
    const TEN_F = 'precision highp float;uniform vec3 uA,uB;uniform float uAlpha,uDim,uT,uTip;varying float vT;varying float vPh;' +
        'void main(){vec3 col=mix(uA,uB,smoothstep(uTip,1.0,vT));float d=pow(abs(sin(vT*11.0+vPh*3.0-uT*0.8)),18.0);col+=d*0.3*mix(vec3(1.0),uA,0.65);' +
        'float a=uAlpha*pow(1.0-vT,0.7)*0.8+d*0.25*(1.0-vT);gl_FragColor=vec4(col*uDim,clamp(a,0.0,1.0));}';
    /* her round head (second round, 15 Dec 2026): smooth glass in her main colour, a little deeper low down, her light round its rim;
       from Celestial Bloom on lit like a little planet (uLit: a light from above, one small glint high on her brow, never on her face).
       No spots: nothing inside her head but at most one soft glow low down (a separate light, under her mouth). */
    const HEAD_V = 'uniform float uBreath;varying vec3 vN,vV;varying float vY;void main(){vY=normal.y;vec4 mv=modelViewMatrix*vec4(position*uBreath,1.0);' +
        'vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}';
    const HEAD_F = 'precision highp float;uniform vec3 uA,uC,uR;uniform float uAlpha,uLit,uDim;varying vec3 vN,vV;varying float vY;' +
        'void main(){vec3 n=normalize(vN),V=normalize(vV);float f=pow(1.0-max(dot(n,V),0.0),2.2);vec3 col=mix(uC,uA,smoothstep(-1.0,-0.2,vY));' +
        'vec3 L=normalize(vec3(-0.3,0.9,0.32));float l=max(dot(n,L),0.0);col*=mix(1.0,0.84+0.3*l,uLit);' +
        'col+=vec3(pow(max(dot(reflect(-L,n),V),0.0),46.0)*0.75*uLit);col=mix(col,uR,f*0.8);' +
        'gl_FragColor=vec4(col*uDim,clamp(uAlpha+f*0.3,0.0,1.0));}';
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
                uniforms: Object.assign({ uA: { value: V3(o.a || P.a) }, uB: { value: V3(o.b || P.b) }, uC: { value: V3(o.c || P.c) }, uR: { value: V3(o.rim || [1, 1, 1]) }, uRk: { value: o.rk == null ? 0.55 : o.rk }, uAlpha: { value: o.alpha == null ? 0.5 : o.alpha }, uVeins: { value: o.veins || 0 }, uGlow: { value: o.glow || 0 },
                    uMix: { value: new THREE.Vector2(o.mix ? o.mix[0] : 0.05, o.mix ? o.mix[1] : 0.95) }, uEdge: { value: o.edge || 0 }, uFlat: { value: o.flat || 0 } }, U) });
            mats.push(m); return m;
        }
        function ten(o) {
            const m = new THREE.ShaderMaterial({ vertexShader: TEN_V, fragmentShader: TEN_F, transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending,
                uniforms: Object.assign({ uA: { value: V3(o.a || P.a) }, uB: { value: V3(o.b || P.b) }, uAlpha: { value: o.alpha == null ? 0.8 : o.alpha }, uSway: { value: o.sway == null ? 1 : o.sway }, uTrail: { value: o.trail == null ? 1 : o.trail }, uTip: { value: o.tip == null ? 0.62 : o.tip } }, U) });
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
                /* second round, 15 Dec 2026: a lotus seen from her front. cy = 1 in front of her face, -1 behind her: o.lean lays the front petals
                   down (under her chin, never over her face) and stands the back ones up (they frame her head); o.short / o.long make the front
                   ones shorter and the back ones longer */
                const op = open + (o.lean || 0) * cy, ln = (o.lens ? o.lens[k] : len) * (1 - (o.short || 0) * Math.max(0, cy)) * (1 + (o.long || 0) * Math.max(0, -cy));
                for (let b = 0; b <= Bn; b++) {
                    const v = b / Bn, w = (o.round ? wid * Math.pow(Math.sin(Math.PI * Math.pow(v, 0.62)), 0.55) * (1 - 0.1 * v) : wid * Math.sin(Math.PI * Math.pow(v, 0.75)) * (1 - 0.15 * v)) + 0.004;
                    const b0 = (o.b0 != null ? o.b0 : 0.35) + (o.flatF || 0) * Math.max(0, cy), ang = op * (b0 + (1 - b0) * v) + (o.curl || 0) * v * v, r0 = (o.r0 || 0.04);
                    /* the midrib in the petal's own plane: out (z) and up (y) */
                    let mz = r0, my = 0; { const st = 12; for (let s = 0; s < st * v; s++) { const vv = s / st, a2 = op * (b0 + (1 - b0) * vv) + (o.curl || 0) * vv * vv; mz += Math.sin(a2) * ln / st; my += Math.cos(a2) * ln / st; } }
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
                /* o.jag: each strand starts a little higher or lower (no straight top edge); o.fan: they spread out more and more towards the tips */
                const yk = y0 - (o.jag ? rnd() * o.jag : 0), fanK = o.fan || 0;
                for (let c = 0; c < 2; c++) {
                    const dx = c ? -Math.sin(th) : Math.cos(th), dz = c ? Math.cos(th) : Math.sin(th);
                    for (let s = 0; s <= Sg; s++) {
                        const t = s / Sg, ww = w * (o.frill ? (0.55 + 0.45 * Math.sin(t * 9 + ph)) * (1 - t * 0.7) * Math.min(1, t * 4 + 0.12) : (1 - t * 0.85)), spread = (o.spread || 0) * t + fanK * t * t;
                        const cx = x0 * (1 + spread), cz = z0 * (1 + spread), y = yk - t * L;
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
        const dome = (r, h, lip) => t => { const a = t * Math.PI * 0.5 * (1 + (lip || 0)); return [Math.sin(a) * r, Math.cos(a) * h]; };
        /* the front of an egg-shaped head (centre y0, radii rx, ry, rz): how far forward its skin is at (x, y) */
        const ell = (y0, rx, ry, rz) => (x, y) => rz * Math.sqrt(Math.max(0.02, 1 - (x / rx) * (x / rx) - ((y - y0) / ry) * ((y - y0) / ry)));
        let crown = null, crown2 = null, sparks = null, face = null, veils = null, rays = null, main = null, head = null;
        /* her own width (look().wide) stretches her a little, the same in every form: the square root of it, so that for everyone her head
           is bigger at every evolution than the one before (second round, 15 Dec 2026) */
        const pw = Math.sqrt(K.wide);
        /* her main body is drawn exactly MAIN_W wide (times her own width) seen from the front, whatever her scallops, petals and curls.
           Returns the factor her main body is stretched by sideways (geos: one or more parts that together are her main body). */
        const fitK = (geos, w) => { let x0 = 0, x1 = 0; [].concat(geos).forEach(geo => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); if (x < x0) x0 = x; if (x > x1) x1 = x; } }); return x1 - x0 > 0 ? (w || MAIN_W[form] * pw) / (x1 - x0) : 1; };
        const fitted = (geo, mat) => { const k = fitK(geo), m = add(geo, mat); m.scale.set(k, 1, k); return m; };
        const N = (n, k) => Math.max(3, Math.round(n * (k || K.arms))), wd = K.wide, tl = K.tall;
        /* a soft light inside her (the Jellybud's and the Bloomedusa's heart, the glow low in her round head): one round fall-off, no disc */
        const glowIn = (x, y, z, size, col, op) => { const m = add(quad, bbMat(col, op, size)); m.position.set(x, y, z); return m; };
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
        const gold = [1, 0.82, 0.42], SH = shine(opts.sign, K.hue);   /* the crown's gold (the same for everyone: a rank), her own light */

        if (form === 0) {            /* Jellybud: a soft dome, a face, a frill of short petals */
            add(strands(N(9), 0.3 * wd, -0.02, 0.42 * K.reach, 0.11, { frill: true, spread: 0.5, seed: SD(5) }), ten({ alpha: 0.62, sway: 0.7, trail: 0.6, a: P.a, b: P.b }));
            glowIn(0, 0.02 * tl, 0, 0.42, P.b, 0.32);
            const g = bell(dome(0.52 * wd, 0.5 * tl, 0.12), { lobes: K.lobes, lobeDepth: 0.05 * (K.edge ? 1.8 : 1), lobePow: 6 }), k = fitK(g);
            main = fitted(g, mem({ alpha: 0.72, a: P.a, b: P.a, c: P.c, glow: 0.12, rim: P.glow, rk: 0.5 }));
            makeFace(EYE_Y[0] * tl, ell(0, 0.52 * wd * k, 0.5 * tl, 0.52 * wd * k), pw, EYE[0]);
        } else if (form === 1) {     /* Bloomedusa: a taller petal bell with her face, a heart of her accent glowing through it under her
                                        smile, ribbon arms, long fine tentacles and the Jellybud's frill round its rim */
            const Hb = 0.66 * tl, g = bell(dome(0.535 * wd, Hb, 0.2), { lobes: 6 + K.petal, lobeDepth: 0.2 * (K.edge ? 1.25 : 1), droop: 0.2, lobePow: 2 }), R = 0.535 * wd * fitK(g);
            light(0.2 * tl, 1.7, P.glow, 0.18);
            add(strands(N(18), 0.4 * wd, 0.02, 1.05 * K.reach, 0.022, { seed: SD(11), spread: 0.25 }), ten({ alpha: 0.75, a: P.a, b: P.b }));
            add(strands(N(6), 0.15 * wd, 0.05, 0.85 * K.reach, 0.11, { frill: true, seed: SD(4) }), ten({ alpha: 0.6, sway: 0.8, a: P.glow, b: P.b }));
            add(strands(N(10), 0.9 * R, -0.12 * tl, 0.3 * K.reach, 0.1, { frill: true, spread: 0.5, seed: SD(5) }), ten({ alpha: 0.5, sway: 0.7, trail: 0.6, a: P.a, b: P.b }));
            glowIn(0, -0.01 * tl, 0, 0.4, P.b, 0.5);
            add(bell(dome(0.3 * wd, 0.34 * tl), { still: false }), mem({ alpha: 0.26, a: P.glow, b: P.a, c: P.a, glow: 0.3, add: true })).position.y = 0.12 * tl;
            main = fitted(g, mem({ alpha: 0.55, veins: 12, a: P.a, b: P.a, c: P.b, rim: P.glow, rk: 0.5 }));
            makeFace(EYE_Y[1] * tl, ell(0, R, Hb, R), 1.12 * pw, EYE[1]);
        } else {                     /* Floramedusa, Celestial Bloom, Radiant, Aurora: the bell has opened into a lotus round her round head.
                                        Second round (15 Dec 2026, "I evolve and she looks smaller and weaker ... People look at her face"):
                                        her head carries her face and is bigger at every form; the lotus is solid in her main colour and
                                        frames it; her tentacles fan out under it; her light, rays and veils are her own colour. */
            const cel = form >= 3, pl = K.petal, cu = K.edge ? 0.12 : 0, hr = HEAD_W[form] / 2 * pw, hy = HEAD_Y[form], span = MAIN_W[form] * pw;
            const by = hy - 0.8 * hr, Lt = [0, 0, 1.0, 1.06, 1.1, 1.14][form] * K.reach, rim = form >= 4 ? SH : P.glow, rk = form >= 4 ? 0.8 : 0.5;
            /* her halo: her own light behind her, stronger every form; from the crown on, rays of it */
            light(hy - 0.1 * hr, [0, 0, 3.1, 3.7, 4.2, 4.9][form], SH, [0, 0, 0.2, 0.28, 0.34, 0.4][form]);
            if (form >= 4) rays = light(hy, form === 5 ? 5.2 : 4.4, SH, form === 5 ? 0.46 : 0.38, 14);
            /* her lotus opens round her head like a flower seen from the front, behind her head and below it (never over her face): the
               petals reach out to both sides and down, cupped towards you, the longest at her sides; drawn before her head */
            const fc = [0, hy - 0.14 * hr, -0.34 * hr];
            const fan = (yaws, lens, wid, o) => { const g = petals(yaws.length, lens[0], wid, o.open || 1.3, Object.assign({ yaws, lens, b0: 0.85 }, o)); g.rotateX(o.face || 1.22); return g; };
            /* n petals from her left side round under her to her right side (arc), each as long as it may be: at most len, and never further
               out to the side than half her span (S), so the flower is as wide as her main body and grows downwards round her tentacles */
            const collar = (n, arc, len, wid, o) => { const yaws = [], lens = [], S = 1.43 * hr, r0 = o.r0 || 0;
                for (let k = 0; k < n; k++) { const y = (k / (n - 1) - 0.5) * arc, sy = Math.abs(Math.sin(y)); yaws.push(y); lens.push(Math.min(len * (0.78 + 0.22 * sy), (S - r0) / Math.max(0.3, sy) - wid * 0.5 * Math.abs(Math.cos(y)))); }
                return fan(yaws, lens, wid, o); };
            const petal = (al, o) => mem(Object.assign({ alpha: al, flat: 0.85, veins: 3, a: P.a, b: P.b, c: P.b, mix: [0.76, 1], edge: 0.6, rim, rk: rk * 0.5 }, o || {}));
            const no = (cel ? 9 : 7) + pl, arc = (cel ? 212 : 200) * Math.PI / 180;
            const outer = collar(no, arc, 1.35 * hr, 0.5 * hr, { curl: -0.3 - cu, r0: 0.5 * hr, cup: 0.42, round: true }), ko = fitK(outer, span);
            if (form === 5) {        /* Aurora Medusa: two wide faint petals rising behind her like wings */
                const d = Math.PI / 180, wg = add(fan([-146 * d, -126 * d, 126 * d, 146 * d], [1.3 * hr, 1.1 * hr, 1.1 * hr, 1.3 * hr], 0.3 * hr, { curl: -0.7, r0: 0.6 * hr, cup: 0.5, open: 1.2 }), mem({ alpha: 0.3, flat: 0.5, veins: 2, a: SH, b: P.b, c: P.b, mix: [0.55, 1], edge: 0.9, rim: P.b, rk: 0.9, add: true }));
                wg.position.set(fc[0], fc[1], fc[2] - 0.2 * hr);
            }
            if (cel) {               /* Celestial Bloom on: a second lotus behind the first, between its petals, a little longer: a double lotus */
                const m2 = add(collar(no - 1, arc * 0.92, 1.5 * hr, 0.46 * hr, { curl: -0.35 - cu, r0: 0.5 * hr, cup: 0.4, open: 1.2, round: true }), petal(0.52, { mix: [0.7, 1], c: P.glow }));
                m2.position.set(fc[0], fc[1] + 0.04 * hr, fc[2] - 0.12 * hr); m2.scale.setScalar(ko);
            }
            const mo = add(outer, petal(0.82)); mo.position.set(fc[0], fc[1], fc[2]); mo.scale.setScalar(ko); mo.userData.main = true; main = mo;
            if (form === 5)          /* Aurora Medusa: veils of her light sweeping down both sides of her lotus */
                veils = add(strands(8, 0.38 * span, hy - 0.2 * hr, 1.55 * K.reach, 0.26 * hr, { frill: true, seed: SD(31), spread: 0.1, fan: 0.1, side: true, jag: 0.3 * hr }), ten({ alpha: 0.4, sway: 1.2, trail: 1.3, add: true, a: SH, b: P.b, tip: 0.5 }));
            /* her tentacles and ribbon arms fan out from under the lotus: their tops about 60% as wide as it, wider towards the tips, all lengths */
            const tA = add(strands(N(cel ? 22 : 17), 0.3 * span, by - 0.02, Lt, 0.026, { seed: SD(21), spread: 0.2, fan: 0.32, jag: 0.1 * hr }), ten({ alpha: 0.82, a: P.a, b: P.b, tip: 0.68 }));
            const tB = add(strands(N(cel ? 8 : 7), 0.16 * span, by, 0.85 * Lt, 0.1 * hr, { frill: true, seed: SD(8), spread: 0.35, fan: 0.35, jag: 0.08 * hr }), ten({ alpha: 0.62, sway: 0.8, a: P.a, b: P.b, tip: 0.55 }));
            tA.position.z = tB.position.z = -0.12 * hr;
            /* her head: smooth glass in her main colour (Floramedusa: soft and clear; from Celestial Bloom on a bright planet, lit from above) */
            const hm = new THREE.ShaderMaterial({ vertexShader: HEAD_V, fragmentShader: HEAD_F, transparent: true, depthWrite: false, depthTest: false, side: THREE.FrontSide,
                uniforms: { uA: { value: V3(P.a) }, uC: { value: V3(P.c) }, uR: { value: V3(cel ? SH : P.glow) }, uAlpha: { value: cel ? 0.93 : 0.88 }, uLit: { value: cel ? 0.85 : 0.3 }, uBreath: { value: 1 }, uDim: U.uDim } });
            mats.push(hm); head = add(new THREE.SphereGeometry(hr, 40, 28), hm); head.position.y = hy; head.userData.head = true;
            glowIn(0, hy - 0.76 * hr, 0.45 * hr, 0.7 * hr, P.glow, cel ? 0.3 : 0.34);   /* one soft glow low in her head, under her smile (never reaching up to it) */
            makeFace(hy + EYE_Y[form] * hr, ell(hy, hr, hr, hr), HEAD_W[form] / 1.05 * 0.95 * pw, EYE[form]);
            if (form >= 4) {         /* her crown of light: a gold band on her head and points rising from it */
                const cy = hy + 0.84 * hr, cr = 0.44 * hr;
                light(cy + 0.25 * hr, 1.5 * hr, gold, 0.3);
                crown = add(new THREE.TorusGeometry(cr, 0.05 * hr, 8, 48), glowMat(gold, 0.95, true)); crown.rotation.x = Math.PI / 2; crown.position.y = cy;
                const sp1 = add(spikes(7, cr, 0.52 * hr, 0.09 * hr, 0.25), glowMat(gold, 0.95, true)); sp1.position.y = cy; sp1.userData.spin = 0.4; crown.userData.pts = sp1;
            }
            if (form === 5) {        /* Aurora Medusa: a second, wider, tilted crown of her accent */
                const cy = hy + 1.02 * hr;
                crown2 = add(new THREE.TorusGeometry(0.7 * hr, 0.032 * hr, 8, 56), glowMat(P.b, 0.9, true)); crown2.rotation.x = Math.PI / 2 + 0.3; crown2.position.y = cy;
                const sp2 = add(spikes(9, 0.7 * hr, 0.3 * hr, 0.06 * hr, 0.5), glowMat(P.b, 0.88, true)); sp2.position.y = cy; sp2.rotation.x = 0.3; sp2.userData.spin = -0.25; crown2.userData.pts = sp2;
            }
        }
        main.userData.main = true;
        /* her head and her eye line (the lotus forms: the round head; else her dome or bell), for her sparkles and her things */
        const HR = form >= 2 ? HEAD_W[form] / 2 * pw : 0, HY = form >= 2 ? HEAD_Y[form] : 0;
        if (form >= 1) {             /* starlight drifting round her (and from Celestial Bloom on, long trails of it behind her). Second round:
                                        her own light and her accent (no white-gold for everyone), and never across her face: none of it
                                        drifts in the band of her face, above and below it as much as you like */
            const mw = MAIN_W[form], n = [0, 12, 24, 30, 46, 60][form], trails = [0, 0, 0, 6, 8, 10][form], pos = [], col = []; let s = SD(17); const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
            const ca = form >= 2 ? SH : P.glow, cb = P.b, top = form >= 2 ? HY + 1.3 * HR : 0.7, bot = form >= 2 ? HY - 0.62 * HR - HEIGHT[form] * 0.55 : 0.4 - HEIGHT[form] * 0.9;
            const band = form >= 2 ? [HY - 0.55 * HR, HY + 0.45 * HR] : [EYE_Y[1] * tl - 0.2, EYE_Y[1] * tl + 0.12];
            for (let i = 0; i < n; i++) { const th = rnd() * 6.283, r = (0.35 + rnd() * 0.7) * mw * 0.75; let y = top - rnd() * (top - bot); if (y > band[0] && y < band[1]) y = rnd() < 0.5 ? band[1] + rnd() * 0.25 : band[0] - rnd() * 0.4; pos.push(Math.cos(th) * r, y, Math.sin(th) * r); const c = rnd() < 0.7 ? ca : cb; col.push(c[0], c[1], c[2]); }
            for (let k = 0; k < trails; k++) { const th0 = k / trails * 6.283 + rnd(), r0 = mw * (0.3 + rnd() * 0.15), y0 = HY - 0.9 * HR; for (let j = 0; j < 9; j++) { const t = j / 8, th = th0 + t * 1.2; pos.push(Math.cos(th) * r0 * (1 - 0.4 * t), y0 - t * HEIGHT[form] * 0.5, Math.sin(th) * r0 * (1 - 0.4 * t)); const c = j % 3 ? ca : cb; col.push(c[0], c[1], c[2]); } }
            const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geos.push(g);
            let dot = null;
            if (typeof document !== 'undefined' && document.createElement) { const dc = document.createElement('canvas'); dc.width = dc.height = 32; const dx = dc.getContext('2d'), dg = dx.createRadialGradient(16, 16, 0, 16, 16, 16); dg.addColorStop(0, 'rgba(255,255,255,1)'); dg.addColorStop(0.35, 'rgba(255,255,255,.7)'); dg.addColorStop(1, 'rgba(255,255,255,0)'); dx.fillStyle = dg; dx.fillRect(0, 0, 32, 32); dot = new THREE.CanvasTexture(dc); geos.push(dot); } /* a soft round dot: never a bare square */
            const m = new THREE.PointsMaterial({ map: dot, vertexColors: true, size: form >= 3 ? 0.085 : 0.07, transparent: true, opacity: 0.85, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }); mats.push(m);
            sparks = new THREE.Points(g, m); sparks.frustumCulled = false; sparks.renderOrder = R0 + 0.85; group.add(sparks);
        }
        /* her own little things circling her (14 Dec 2026): pearls, stars, crystals or rings; the same kind, number and orbit in every form.
           15 Dec 2026: little lit gems in her colours, each with a soft glow round it, big enough to read on a phone */
        /* round her head from Floramedusa on: over her brow (0.6 of her head above its middle), a little outside her head, her own orbit
           (close, middle, wide) scaled with her head, so they never pass over her eyes and stay on the screen */
        const orbit = new THREE.Group(); orbit.position.y = form >= 2 ? HY + ORBIT_Y[form] * HR : ORBIT_Y[form] * tl; group.add(orbit);
        const ob = K.orb, ok = form >= 2 ? HR * (1.12 + (ob.r - 0.46)) / ob.r : ORBIT_K[form], orbs = [], bz = 0.068 * ob.size * BIT[form];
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
            const free = !ob.even, tilt = free ? ob.tilt + (ornd() - 0.5) * 1.1 : ob.tilt, rr = Math.min(ob.r * ok * (free ? (form >= 2 ? 0.92 + ornd() * 0.3 : 0.75 + ornd() * 0.5) : 1), form >= 2 ? 1.3 * HR : 9);   /* round her head, never further out than her lotus */
            /* an even ring sits a little above her brow, never below it; a free swarm only ever tips up in front (never down over her face) */
            pivot.rotation.z = Math.min(free ? 0.5 : 0.4, Math.abs(tilt)); pivot.rotation.x = free ? -ornd() * 0.35 : 0;
            const m = add(gemGeo, gem, pivot); m.position.set(rr, 0, 0); m.renderOrder = R0 + 0.96;
            if (ob.kind === 'crystal') m.scale.set(1, 1.45, 1);
            const g = add(quad, halo, m); g.renderOrder = R0 + 0.955; m.userData.glow = g;
            orbs.push({ pivot, m, a0: free ? ornd() * 6.283 : i / ob.n * 6.283, sp: ob.spin * (free ? 0.7 + ornd() * 0.6 : 1), bob: ornd() * 6.283 });
        }
        /* the middle of the body sits at the origin, so she turns round her own centre */
        const lift = LIFT[form]; group.children.forEach(c => { c.position.y += lift; });
        /* how far all of her reaches from her middle at rest, in her own units ([to a side, top, bottom, round her upper part, round her
           lower part]; her things at their widest, not the soft lights or the drifting starlight): Home keeps all of her on the screen with it (second round, 15 Dec 2026) */
        const ext = (() => { const e = [0, 0, 0, 0, 0], v = new THREE.Vector3(), pts = []; group.updateMatrixWorld(true);
            group.traverse(o => { if (!o.isMesh || o.geometry === quad) return; const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
                e[0] = Math.max(e[0], Math.abs(v.x), Math.abs(v.z)); e[1] = Math.max(e[1], v.y); e[2] = Math.max(e[2], -v.y); pts.push(v.y, Math.hypot(v.x, v.z)); } });
            orbs.forEach(o2 => { const r = o2.m.position.x + bz * 1.6; e[0] = Math.max(e[0], r); e[1] = Math.max(e[1], orbit.position.y + Math.sin(Math.abs(o2.pivot.rotation.z)) * r + bz * 1.6 + 0.04); e[3] = Math.max(e[3], r); });
            /* how far out she reaches round her top and her bottom (the parts that come nearest the camera when she turns) */
            for (let i = 0; i < pts.length; i += 2) { if (pts[i] > e[1] * 0.4) e[3] = Math.max(e[3], pts[i + 1]); if (pts[i] < -e[2] * 0.4) e[4] = Math.max(e[4], pts[i + 1]); }
            return e.map(x => +x.toFixed(3)); })();
        const state = { form, t: 0 }, fq = new THREE.Quaternion(), fn = new THREE.Vector3(), fp = new THREE.Vector3(), gp = new THREE.Vector3(), tw = new THREE.Vector3();
        function update(dt, o) {
            o = o || {}; state.t = o.t != null ? o.t : state.t + dt;
            const sl = clamp(o.sleep || 0, 0, 1);
            U.uT.value = state.t * (1 - 0.6 * sl); U.uPulse.value = clamp(o.pulse || 0, 0, 1) * (1 - 0.5 * sl); U.uSpeed.value = clamp(o.speed || 0, 0, 1);
            U.uOpen.value = sl * 0.5; U.uDim.value = 1 - 0.35 * sl;
            if (o.vel) U.uVel.value.set(o.vel[0], o.vel[1], o.vel[2]);
            if (head) head.material.uniforms.uBreath.value = 1 + (0.015 * Math.sin(state.t * 2.1) + 0.025 * U.uPulse.value) * (1 - 0.5 * sl);   /* her head breathes a little */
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
        return { group, update, dispose, form, look: K.key, height: HEIGHT[form], ext };
    }
    W.LowiCellJelly = Object.assign({ make }, core);
})();
