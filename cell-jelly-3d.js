/* LOWiSPIKE cell-jelly-3d (8 Dec 2026, Emmanuel: "What we have here now is a picture. It doesn't fit the world ... make it more
   real, but still jelly-like, jellyfish-like, just like the picture, but just 3-dimensional ... it has to face where it's going.
   And the speed should affect its whole body.")
   The cell jelly as a real 3D body, built from the forms he painted (cell-medusa.js keeps the painted portraits for cards and lists).
   14 Dec 2026 (Emmanuel: "level 1 of the companion should actually be level 2 ... with the eyes and everything ... the egg look, we're
   nuking it ... they start off with the jellyfish ... and then you create another level above"): the Puffcell egg is gone, every form
   moved down one, and a new last form came on top. The form number is still the level band (0 = levels 1-4 ... 5 = level 25):
     0 Jellybud: a soft dome with a face and a frill            3 Celestial Bloom: a clear bell with a cell planet and its ring,
     1 Bloomedusa: a petal bell, ribbon arms, long tentacles      a double lotus, long star trails
     2 Floramedusa: a wide scalloped bell in an open lotus,     4 Radiant Celestial Bloom: the same, a sunburst of ray petals, a crown
       ribbon arms, a glowing cell heart                        5 Aurora Medusa: wings, veils of her light and a double crown
   Same day ("every jellyfish looks different ... the shape ... the things that orb around it and the color ... based on their birthday
   and their personality type. And that then stays consistent as they evolve"): opts.look is the person's look code (lookKey(), made
   from the visual-only genome companion-core.js shares as profiles.look: a personal seed, the personality type's four traits and the
   element of the star sign). look() turns it into her own numbers: a hue nudge on top of the sign's colour, the width and height of
   her bell, how many scallops, petals and arms, how long they hang, her eyes, and the little things that circle her (pearls, stars,
   crystals or rings, from the personality type or else the element; outgoing types get more of them on a wider orbit, J types an
   even ring, P types a free swarm). The numbers never look at the form, so she keeps them through every evolution.
   Her bell points where she swims (+Y of the group), everything else trails behind. One call per frame, update(dt, o):
     o.pulse 0..1 (the bell squeezing), o.speed 0..1 (stretches the bell, streamlines the arms), o.vel [x, y, z] sideways drift in her
     own frame (the arms lag behind it), o.sleep 0..1 (dim, slow, closed), o.dim 0..1 (her light going out, her-needs.js), o.t seconds, o.eye the viewer's place in the world (her
     face is drawn only where it is turned to you), o.mood '' | 'happy' | 'surprised' | 'sleepy' (her face; anything else = '').
     Her front is +Z: faceYaw() says how far to turn it to where she is going.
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
   (Team round 2 below replaced the ball head and the solid lotus; the colours, the face and her own light stay.)
   Team round 2, 15 Dec 2026 (owner: "from level 10 on she's just a ball with a smiley face, like an emoji ... level 10, 15 and 20 are
   the same thing, just bigger. The jellyfish is gone ... Look at my painting, the lotus, the planet inside the bell, the long glowing
   trails. That's the vibe, just with her face on it ... I should know which form it is just from the shadow"): from Floramedusa on
   she is a real cell jellyfish again. Her head is a wide glass bell (wider than tall, flatter underneath, a scalloped rim, her canals
   as veins) with her face on its front; round it an open lotus of pointed see-through petals in two rings (the inner ring cups her
   sides and back, never her face; the outer opens out and down), her accent on their tips and in their glowing veins; under her bell
   a glowing cell heart, ribbon arms and fine tentacles. Celestial Bloom: a clearer bell with a glowing cell planet high in its back
   (never over her eyes, cheeks or smile) and its tilted ring poking out past her, a double lotus, long star trails that stream
   behind her as she swims (uVel). Radiant: a sunburst of long narrow ray petals and a gold crown with a dark bronze rim (so it reads
   on a gold Leo) and a white-hot core. Aurora Medusa: two pairs of big veined wing petals, aurora veils down both sides, a double
   crown. plan(form, look) is what each form is made of (more parts every form); her drawn area grows at least 15% a form and no two
   forms share a shadow (tests/cell-jelly-qa.html?sil=1, numbers in TESTING.md). tests/her-forms-r2-20261215.test.cjs.
   Second look, same day (the owner's team measured her on the real Home screen: "Sign colour has to hold on the real Home screen, not
   only in figure()/the QA page ... The white glow/shine is bleaching her toward yellow and cyan"; Level 25 "has to be a clear whoa over
   Level 20"): her bell is nearly solid glass of her own colour (BELL_A) with a soft sheen, so on Home it reads as her main colour; a
   person's own shade moves her hue at most 3 degrees (NUDGE, was 8) and keeps Leo, Gemini, Aquarius and Pisces inside the owner's bands
   (BAND); ten signs got new shades (TONE). Floramedusa sits in a lotus cup (5 or 6 broad pointed petals standing up beside and behind her
   bell to her eyes, lighter than her bell, accent tips, a bright middle vein: INNER); her heart is a soft cluster of round cells in her
   accent, low in her collar; the planet is bubble cells lighter than her bell with light seams; the ring circles high above her eyes;
   the star trails are bright with a soft star at each tip; Radiant is a compact, taller sunburst; Aurora's wings are her deeper shade,
   veined and edged, rising above her crown, her veils and arms shorter so Home draws her bigger (1.25 x Radiant's width, 1.08 x its
   head, at 390x844 and 320x568).
   make() also says how far she reaches (ext: to a side, also when she turns, up, down, her things included) so Home keeps all of her
   on the screen.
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
       libra rose, scorpio magenta, sagittarius violet. No sign: calm pearl glass, almost no colour at all.
       Team round 2 (15 Dec 2026): with her lotus, planet and wings she shows more of both colours, so six signs moved a little to stay
       apart at every form (CIE dE >= 25 between any two signs and the pearl, gemini and leo >= 35) and within 12 degrees of their sign's
       colour: gemini a clearer lemon, cancer a deeper periwinkle, virgo a fuller mint, capricorn a darker jade, aquarius a stronger
       cyan, scorpio a little nearer its violet (tests/her-forms-r2-20261215.test.cjs). Second look: measured on Home, Leo amber (33),
       Gemini lemon (56), Aquarius a deeper electric blue (206), Pisces a deeper seafoam (176), Virgo a paler mint (135), Taurus emerald,
       Cancer a paler periwinkle, Capricorn a darker jade, Scorpio and Sagittarius a little further apart (the Home numbers: TESTING.md). */
    const TONE = {
        aries: [[8, 0.94, 0.62], [30, 1, 0.62]], taurus: [[138, 0.7, 0.42], [44, 0.86, 0.6]], gemini: [[56, 1, 0.62], [197, 1, 0.66]],
        cancer: [[224, 0.85, 0.84], [266, 0.86, 0.81]], leo: [[33, 1, 0.5], [18, 1, 0.55]], virgo: [[135, 0.5, 0.78], [46, 0.75, 0.64]],
        libra: [[338, 0.95, 0.74], [256, 0.9, 0.78]], scorpio: [[289, 0.9, 0.55], [342, 1, 0.62]], sagittarius: [[250, 0.9, 0.7], [22, 1, 0.64]],
        capricorn: [[165, 0.55, 0.29], [30, 0.62, 0.5]], aquarius: [[206, 1, 0.46], [234, 1, 0.66]], pisces: [[176, 0.85, 0.48], [258, 0.95, 0.8]]
    };
    const NONE = [[40, 0.07, 0.86], [215, 0.12, 0.9]], NUDGE = 3;
    /* team round 2, second look (15 Dec 2026), the owner on Home: "Leo stays amber gold (body hue 30-40 deg). Gemini stays lemon (55-62 deg)
       ... Aquarius becomes a deeper, darker electric blue (hue >= 205). Pisces stays seafoam (hue <= 178)". Her own shade (the nudge)
       moves these four only inside their band, so every person's Leo, Gemini, Aquarius and Pisces stays inside the owner's numbers */
    const BAND = { leo: [31, 35], gemini: [55, 58], aquarius: [205.5, 206.5], pisces: [174, 176] };
    /* his painted forms are teal and lavender (Pisces's colours): HUE is the turn from the painting's teal (180) to the sign's named
       colour (cell-medusa.js and companion-portrait.js use the same numbers for the painted stand-in; Pisces 0) */
    const hexHue = x => { const r = parseInt(x.slice(1, 3), 16), g = parseInt(x.slice(3, 5), 16), b = parseInt(x.slice(5, 7), 16), mx = Math.max(r, g, b), d = mx - Math.min(r, g, b); if (!d) return 0; const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return (h * 60 + 360) % 360; };
    const PAINT_HUE = 180, HUE = {};
    Object.keys(SIGN_COL).forEach(k => { let d = hexHue(SIGN_COL[k][0]) - PAINT_HUE; d = ((d + 540) % 360) - 180; HUE[k] = Math.round(d); });
    /* her colours: a = her main glass, b = her accent (tentacle tips, frill, the heart glowing in her, veins), c = a deeper, richer main,
       glow = a light tint of her main, deep = a dark main. nudge = her own shade (look().hue), never more than NUDGE degrees. */
    function palette(sign, nudge) {
        const k = String(sign || '').toLowerCase(), T = TONE[k] || NONE, m = T[0], x = T[1], n = TONE[k] ? clamp(+nudge || 0, -NUDGE, NUDGE) : 0,
            h = BAND[k] ? clamp(m[0] + n, BAND[k][0], BAND[k][1]) : m[0] + n, d = h - m[0];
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
       HEIGHT = her whole body at rest, from the top of her head or crown to her tentacle tips (Home's size ladder: jelly-home.js K.TALL =
       HEIGHT x 0.29, pinned; never change it here); LIFT = how far she is lifted so the middle of her body sits at the origin (from
       Floramedusa on measured on her own drawn body, these are the classic look's); MAIN_W = how wide her main body is (the dome, the
       bell, from Floramedusa on the outer ring of her lotus: not tentacles, veils, wings or the things circling her); HEAD_W = how wide
       her head is, the part that carries her face (the dome, the bell, from Floramedusa on her glass bell in the lotus): it grows at every
       evolution and never shrinks ("nobody looks at petal tips. People look at her face"); EYE = how big her eyes are (1 = the
       Jellybud's), bigger every form and always at least 12% of her head's width; SPAN = half of the widest thing she has (wings, veils,
       her circling things; the classic look's ext[0], Home measures each drawn body itself); EYE_Y = her eye line (the Jellybud and the
       Bloomedusa: in her own height; from Floramedusa on: the share of her bell's height above its rim).
       Team round 2 (15 Dec 2026, the owner's team: "from level 10 on she's just a ball with a smiley face ... Look at my painting, the lotus,
       the planet inside the bell, the long glowing trails"): from Floramedusa on her head is a glass BELL again (BELL_R = how much wider
       than tall it is, at least 1.15), never a ball. */
    const FORMS = ['Jellybud', 'Bloomedusa', 'Floramedusa', 'Celestial Bloom', 'Radiant Celestial Bloom', 'Aurora Medusa'];
    const HEAD_W = [1.05, 1.24, 1.42, 1.54, 1.68, 2.08], MAIN_W = [1.05, 1.24, 2.02, 2.08, 1.8, 2.36], EYE = [1.02, 1.2, 1.6, 1.73, 1.88, 2.32];
    const HEIGHT = [1.18, 2, 2.52, 2.73, 3.22, 3.62], LIFT = [-0.09, 0.18, 0.62, 0.66, 0.52, 0.5];
    const SPAN = [0.89, 0.96, 1.05, 1.08, 1.1, 1.5], EYE_Y = [0.2, 0.32, 0.42, 0.36, 0.38, 0.4], BELL_R = [0, 0, 1.3, 1.28, 1.42, 1.6];
    /* where her little things circle (before the lift) and how far out, per form: above her eyes and round her head, so in front of
       her they pass over her brow, never over her eyes (from Floramedusa on: the share of her bell's height); BIT = how big they are */
    const ORBIT_Y = [0.42, 0.55, 0.8, 0.84, 0.88, 0.88], ORBIT_K = [1.3, 1.4, 0, 0, 0, 0], BIT = [1, 1.08, 1.16, 1.24, 1.32, 1.4];
    /* team round 2, second look (15 Dec 2026): how solid her glass bell is (her colour holds on Home, over the stream and in her own light),
       how long her star trails hang at rest (they stream out far further when she swims) and how wide her planet's ring is (in her bell's
       half widths); WING = Aurora's wings: their angles from straight up (lower pair, upper pair, degrees), lengths and half widths (in her
       bell's half widths) and how high on her bell they open (a share of its height) */
    const BELL_A = [0, 0, 0.8, 0.74, 0.76, 0.78], TRAIL = [0, 0, 0, 1.0, 0.95, 0.85], RING_R = [0, 0, 0, 1.16, 1.0, 1.12];
    const WING = { ang: [62, 22], len: [1.22, 1.1], wid: [0.5, 0.42], y: 0.58 };
    /* the inner ring of her lotus, per form: how far it opens (radians from upright, at its middle) and how far its tips curl out */
    const INNER = [0, 0, [0.56, 0.55, 0.96], [0.5, 0.5, 0.86], [0.3, 0.42, 0.66], [0.44, 0.42, 0.84]];
    const mixc = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
    /* her colour as light (her halo, the rays, the veils, the sparkles from the crown on): her main colour, lighter and still clearly hers,
       so the top forms of different signs never all glow the same white-gold (second round, 15 Dec 2026) */
    function shine(sign, nudge) {
        const k = String(sign || '').toLowerCase(), T = TONE[k]; if (!T) return hsl2rgb(40, 0.1, 0.9);
        const m = T[0], n = m[0] + clamp(+nudge || 0, -NUDGE, NUDGE), h = BAND[k] ? clamp(n, BAND[k][0], BAND[k][1]) : n;   /* in the owner's bands too */
        return hsl2rgb(h, Math.max(0.48, Math.min(1, m[1])), 0.68);
    }
    /* the crown's metal (the same for everyone: a rank): gold, a dark bronze rim where it sits on her (so it reads on a gold Leo too) and
       a white-hot core (team round 2) */
    const CROWN = { gold: [1, 0.8, 0.36], bronze: [0.36, 0.2, 0.06], core: [1, 0.97, 0.88] };
    /* what she is made of, per form, for her look (team round 2): one pure table, make() builds exactly these and tests count them.
       lobes = scallops round her bell rim (the Bloomedusa: her petal lobes), frill = the short frill under her rim, arms = wide wavy ribbon
       arms (the same number in every form for one person), tentacles = fine ones; inner / outer / under = the lotus's rings of petals
       (inner: beside and behind her, never in front of her face; outer: opening out and down; under: a second, longer ring hanging between
       them, the double lotus); rays = the sunburst of narrow ray petals behind her; wings = big veined wing petals; trails = ribbons of
       starlight streaming behind her; veils = her aurora; cells = the glowing cell heart under her bell; planet / ring = the cell planet
       in her glass bell and its orbit ring; crowns; lights = the soft lights round her; sparks = the drifting starlight. */
    function plan(form, key) {
        const f = clamp(form | 0, 0, 5), K = look(key), pl = K.petal, N = n => Math.max(3, Math.round(n * K.arms));
        const p = {
            lobes: f === 1 ? 6 + pl : K.lobes, frill: N(9), arms: f ? clamp(Math.round(5 * K.arms), 4, 6) : 0, tentacles: [0, N(16), N(18), N(20), N(22), N(24)][f],
            inner: f >= 2 ? (f >= 3 ? 6 : 5) + Math.max(0, pl) : 0, outer: f >= 2 ? (f >= 3 ? 8 : 7) + pl : 0, under: f >= 3 ? 8 + pl : 0, rays: f >= 4 ? 16 + 2 * pl : 0, wings: f === 5 ? 4 : 0,
            trails: [0, 0, 0, 7, 8, 10][f], veils: f === 5 ? 8 : 0, cells: f >= 2 ? 7 : 0, planet: f >= 3 ? 1 : 0, ring: f >= 3 ? 1 : 0, crowns: f === 5 ? 2 : f === 4 ? 1 : 0,
            lights: [1, 2, 3, 4, 6, 7][f], sparks: [0, 14, 26, 36, 50, 66][f]
        };
        p.petals = p.inner + p.outer + p.under + p.rays + p.wings;
        p.parts = p.petals + p.frill + p.arms + p.tentacles + p.trails + p.veils + p.cells + p.planet + p.ring + p.crowns + p.lights;
        return p;
    }
    /* what she is painted with, per form: the big parts (most of what you see) and the share of her they cover. The big parts are always
       her main colour (a, or its deeper shade c), on every form; her accent (b) is only on tips, edges and veins; light (s = shine) is
       her main colour as light. tests/sign-colour-forms-20261215.test.cjs checks that her whole figure keeps the same hue at every
       evolution; tests/her-forms-r2-20261215.test.cjs that every two of the twelve signs and the pearl stay far apart in it. */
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
    /* her face's moods (team round 2, the contract with Home): update(dt, { mood }) with '' (her face as always), 'happy' (a bigger smile,
       eyes in a soft squint), 'surprised' (a round open mouth, wider eyes) or 'sleepy' (eyes closed in soft arcs). Anything else: ''. */
    const MOODS = ['', 'happy', 'surprised', 'sleepy'];
    const moodOf = m => MOODS.indexOf(m) > 0 ? m : '';
    const core = { HUE, SIGN_COL, TONE, NONE, NUDGE, BAND, PAINT_HUE, palette, shine, figure, PAINT, formFor, swimStep, hsl2rgb, faceBasis, faceYaw, turnTo, seen, FORMS, HEIGHT, LIFT, MAIN_W, HEAD_W, EYE, SPAN, EYE_Y, ORBIT_Y, ORBIT_K, BIT, BELL_R, BELL_A, TRAIL, RING_R, WING, INNER, CROWN, plan, MOODS, moodOf, lookKey, parseLook, look };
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
    const MEM_F = 'precision highp float;uniform vec3 uA,uB,uC,uR;uniform vec2 uMix;uniform float uAlpha,uVeins,uGlow,uDim,uRk,uEdge,uFlat,uSheen;varying vec3 vN,vV;varying vec2 vUv;' +
        'void main(){vec3 n=normalize(vN);float f=pow(1.0-abs(dot(n,normalize(vV))),1.7);vec3 col=mix(uA,uB,smoothstep(uMix.x,uMix.y,vUv.y));' +
        'col=mix(col,uB,uEdge*smoothstep(0.7,1.0,abs(vUv.x*2.0-1.0))*smoothstep(0.2,0.7,vUv.y));' +
        'float v=pow(abs(sin(vUv.x*3.14159*uVeins)),16.0)*smoothstep(0.12,0.9,vUv.y);col+=uC*v*0.55;col=mix(col,uR,f*uRk);col+=uGlow*uC*(1.0-vUv.y);' +
        'float sh=uSheen*pow(max(dot(n,normalize(vec3(-0.45,0.62,0.64))),0.0),26.0);col+=vec3(sh);' +
        'float a=uAlpha*mix(0.5+0.5*vUv.y,1.0,uFlat)+f*0.65+v*0.3+sh*0.4;gl_FragColor=vec4(col*uDim,clamp(a,0.0,1.0));}';
    /* team round 2: uStr = how far her strands stretch out behind her when she swims fast (her star trails much further than her arms);
       vU = across a strand (-1 .. 1), for the round sparkles of light in her trails. SWAY moves a point of a strand (s = how far down it,
       0 at its root, 1 at its tip; ph = its own phase): her star trails' tip stars use the same, so they stay on the tips */
    const SWAY = 'uniform float uPulse,uSpeed,uT,uSway,uTrail,uStr;uniform vec3 uVel;' +
        'vec3 sway(vec3 p,float s,float ph){float amp=mix(1.0,0.3,uSpeed)*uSway;' +
        'p.x+=sin(uT*1.7+ph-s*5.0)*0.13*s*amp+sin(uT*0.6+ph*2.3)*0.07*s*s*amp;p.z+=cos(uT*1.3+ph*1.7-s*4.0)*0.13*s*amp+cos(uT*0.5+ph*1.3)*0.07*s*s*amp;' +
        'p.xz-=uVel.xz*s*s*uTrail;p.xz*=1.0-(0.3*uSpeed+0.12*uPulse)*s;p.y-=(uStr*uSpeed-0.06*uPulse)*s;return p;}';
    const TEN_V = 'attribute float aT;attribute float aPh;attribute float aU;varying float vT;varying float vPh;varying float vU;' + SWAY +
        'void main(){vec3 p=sway(position,aT,aPh);vT=aT;vPh=aPh;vU=aU;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);}';
    /* second round, 15 Dec 2026: her strands are her main colour, her accent only at the very tips (uTip), and their shimmer is her own
       light, not white (they melted into the white water of the stream) */
    const TEN_F = 'precision highp float;uniform vec3 uA,uB;uniform float uAlpha,uDim,uT,uTip;varying float vT;varying float vPh;' +
        'void main(){vec3 col=mix(uA,uB,smoothstep(uTip,1.0,vT));float d=pow(abs(sin(vT*11.0+vPh*3.0-uT*0.8)),18.0);col+=d*0.3*mix(vec3(1.0),uA,0.65);' +
        'float a=uAlpha*pow(1.0-vT,0.7)*0.8+d*0.25*(1.0-vT);gl_FragColor=vec4(col*uDim,clamp(a,0.0,1.0));}';
    /* team round 2: her star trails, ribbons of her own light: a bright core along the middle, her light turning to her accent towards the
       end, round soft sparkles running down them (never squares). Second look (the owner's team: "the star trails when she swims, I can
       barely see them"): twice as wide, a white-hot core line, and they stay bright to their tips */
    const TRAIL_F = 'precision highp float;uniform vec3 uA,uB;uniform float uAlpha,uDim,uT;varying float vT;varying float vPh;varying float vU;' +
        'void main(){float core=pow(1.0-abs(vU),1.3),hot=pow(1.0-abs(vU),6.0);vec3 col=mix(uA,uB,smoothstep(0.2,0.95,vT))+hot*0.45;' +
        'float c=fract(vT*8.0-uT*0.55+vPh)-0.5,sp=1.0-smoothstep(0.08,0.42,length(vec2(c*2.0,vU)));' +
        'float a=uAlpha*core*pow(1.0-vT,0.3)+sp*0.9*(1.0-0.4*vT);gl_FragColor=vec4((col+sp*0.5*mix(vec3(1.0),uA,0.4))*uDim,clamp(a,0.0,1.0));}';
    /* her star trails' tip stars: a small soft star of light at the end of each trail (team round 2, second look), always facing you, moved
       with its trail's tip (SWAY at s = 1): white-hot at the middle, her light, her accent at the edge; round with four soft points */
    const TIP_V = 'attribute float aPh;attribute vec2 aC;uniform float uSize;varying vec2 vC;' + SWAY +
        'void main(){vec3 p=sway(position,1.0,aPh);vec4 mv=modelViewMatrix*vec4(p,1.0);mv.xy+=aC*uSize*length(modelMatrix[0].xyz);vC=aC;gl_Position=projectionMatrix*mv;}';
    const TIP_F = 'precision highp float;uniform vec3 uA,uB;uniform float uOp,uDim,uT;varying vec2 vC;' +
        'void main(){float r=length(vC);if(r>1.0)discard;float an=atan(vC.y,vC.x),k=1.0-r;' +
        'float st=pow(k,2.6)+0.7*pow(k,1.3)*pow(abs(cos(an*2.0+uT*0.4)),14.0);vec3 col=mix(uB,uA,smoothstep(0.1,0.7,k))+pow(max(0.0,1.0-r*2.2),2.0);' +
        'gl_FragColor=vec4(col*uDim,clamp(st*uOp,0.0,1.0));}';
    /* team round 2: the cell planet in her glass bell (his painting): a ball of round bubble cells, lighter than her bell, each her light
       or her accent, light seams between them (never dark ones), a bright core of her light where it faces you and a soft rim; worked out
       on the ball itself (no picture). Second look (the owner's team: "the ball inside her head looks like a basketball"): no dark seams,
       nothing darker than her bell */
    const PLANET_V = 'varying vec3 vN,vV,vO;void main(){vec4 mv=modelViewMatrix*vec4(position,1.0);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);vO=normalize(position);gl_Position=projectionMatrix*mv;}';
    const PLANET_F = 'precision highp float;uniform vec3 uA,uB,uC,uR;uniform float uOp,uDim,uT;varying vec3 vN,vV,vO;' +
        'vec3 h3(vec3 p){p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6)));return fract(sin(p)*43758.5453);}' +
        'void main(){vec3 n=normalize(vN),V=normalize(vV),q=vO*2.4+vec3(0.0,uT*0.05,0.0),i=floor(q),f=fract(q);float d1=8.0,d2=8.0;vec3 id=vec3(0.0);' +
        'for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 g=vec3(float(x),float(y),float(z)),r=g+h3(i+g)-f;float d=dot(r,r);if(d<d1){d2=d1;d1=d;id=i+g;}else if(d<d2)d2=d;}' +
        'float e=sqrt(d2)-sqrt(d1),k=h3(id+3.1).x,c=max(dot(n,V),0.0);vec3 col=mix(uA,uB,step(0.6,k));' +
        'float bub=1.0-smoothstep(0.0,0.75,sqrt(d1));col*=0.72+0.5*bub;col+=uR*pow(bub,3.0)*0.35;col=mix(col,uR,(1.0-smoothstep(0.0,0.09,e))*0.85);' +
        'col=mix(col,uR,pow(c,6.0)*0.3);col+=uC*pow(1.0-c,2.0)*0.45;gl_FragColor=vec4(col*uDim,uOp);}';
    /* team round 2, second look: her glowing cell heart (his painting): soft round cells, her light in the middle of each, her accent
       round its edge; nothing dark (the owner's team: "a dark red crystal right under her smile that looks like a second mouth") */
    const CELL_F = 'precision highp float;uniform vec3 uA,uB;uniform float uOp,uDim;varying vec3 vN,vV;varying vec2 vP;' +
        'void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;float c=max(dot(n,normalize(vV)),0.0);vec3 col=mix(uB,uA,pow(c,1.6))+pow(c,8.0)*0.25;' +
        'gl_FragColor=vec4(col*uDim,uOp*(0.6+0.4*c));}';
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
        const PL = plan(form, opts.look);   /* team round 2: how many of each part she has (petals, arms, trails ...), from her form and her look */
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
                    uMix: { value: new THREE.Vector2(o.mix ? o.mix[0] : 0.05, o.mix ? o.mix[1] : 0.95) }, uEdge: { value: o.edge || 0 }, uFlat: { value: o.flat || 0 }, uSheen: { value: o.sheen || 0 } }, U) });
            mats.push(m); return m;
        }
        /* her strands; o.frag = TRAIL_F for her star trails, o.str = how far they stream out when she swims fast */
        function ten(o) {
            const m = new THREE.ShaderMaterial({ vertexShader: TEN_V, fragmentShader: o.frag || TEN_F, transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending,
                uniforms: Object.assign({ uA: { value: V3(o.a || P.a) }, uB: { value: V3(o.b || P.b) }, uAlpha: { value: o.alpha == null ? 0.8 : o.alpha }, uSway: { value: o.sway == null ? 1 : o.sway }, uTrail: { value: o.trail == null ? 1 : o.trail }, uTip: { value: o.tip == null ? 0.62 : o.tip }, uStr: { value: o.str == null ? 0.22 : o.str } }, U) });
            mats.push(m); return m;
        }
        function glowMat(col, op, normal) { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(col[0], col[1], col[2], THREE.SRGBColorSpace || 'srgb'), transparent: true, opacity: op, depthWrite: false, depthTest: false, blending: normal ? THREE.NormalBlending : THREE.AdditiveBlending, side: THREE.DoubleSide }); mats.push(m); return m; }
        const quad = new THREE.PlaneGeometry(1, 1); geos.push(quad);
        function bbMat(col, op, size, rays) {
            const m = new THREE.ShaderMaterial({ vertexShader: BB_V, fragmentShader: BB_F, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
                uniforms: { uCol: { value: V3(col) }, uOp: { value: op }, uSize: { value: size }, uRays: { value: rays || 0 }, uT: U.uT, uDim: U.uDim } });
            mats.push(m); return m;
        }
        /* her little things and her cells: lit gems (a light from above, a white glint, a rim of her accent); a star is drawn flat */
        function gemMat(a, b, o) {
            o = o || {}; const m = new THREE.ShaderMaterial({ vertexShader: o.flat ? STAR_V : GEM_V, fragmentShader: GEM_F, transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide,
                blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending,
                uniforms: { uA: { value: V3(a) }, uB: { value: V3(b) }, uOp: { value: o.op || 0.95 }, uFlat: { value: o.flat ? 1 : 0 }, uSize: { value: o.size || 1 }, uSpin: { value: 0 }, uDim: U.uDim } });
            mats.push(m); return m;
        }
        /* a soft light behind her (drawn before all of her) */
        function light(y, size, col, op, rays) { const m = add(quad, bbMat(col, op, size, rays)); m.position.y = y; m.renderOrder = R0 - 0.3 + (rays ? 0.05 : 0); return m; }
        /* a surface of revolution: prof(t) -> [radius, y], t 0 (top) .. 1 (rim); lobes scallop the rim like petals; o.rimPow: how much of it
           the beat squeezes (higher = only near the rim, so her face on it stays still); o.R / o.S: rings and segments */
        function bell(prof, o) {
            o = o || {}; const R = o.R || 22, S = o.S || 48, pos = [], uv = [], rim = [], idx = [];
            for (let i = 0; i <= R; i++) {
                const t = i / R, q = prof(t), rw = Math.pow(t, o.lobePow || 3);
                for (let j = 0; j <= S; j++) {
                    const th = j / S * Math.PI * 2, lob = o.lobes ? 1 + (o.lobeDepth || 0.12) * rw * Math.cos(th * o.lobes) : 1;
                    pos.push(Math.cos(th) * q[0] * lob, q[1] - (o.lobes ? (o.droop || 0) * rw * (0.5 - 0.5 * Math.cos(th * o.lobes)) : 0), Math.sin(th) * q[0] * lob);
                    uv.push(j / S, t); rim.push(o.still ? 0 : Math.pow(t, o.rimPow || 0.9));
                }
            }
            for (let i = 0; i < R; i++) for (let j = 0; j < S; j++) { const a = i * (S + 1) + j, b = a + S + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
            const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aRim', new THREE.Float32BufferAttribute(rim, 1)); g.setIndex(idx); g.computeVertexNormals(); return g;
        }
        /* a ring of petals: each a curved leaf from the centre outwards, opening by `open` (0 = closed up, 1.4 = lying flat);
           o.yaws: the petals' own directions (radians, 0 = in front of her, PI = behind her) instead of an even ring; o.lens their lengths;
           o.A: points across a petal (narrow rays need fewer) */
        function petals(n, len, wid, open, o) {
            o = o || {}; const A = o.A || 8, Bn = 12, pos = [], uv = [], rim = [], idx = []; let base = 0;
            for (let k = 0; k < n; k++) {
                const yaw = o.yaws ? o.yaws[k] : (k + (o.offset || 0)) / n * Math.PI * 2, cy = Math.cos(yaw), sy = Math.sin(yaw);
                const op = open, ln = o.lens ? o.lens[k] : len, wk = o.wids ? o.wids[k] : wid;
                for (let b = 0; b <= Bn; b++) {
                    const v = b / Bn, w = (o.round ? wk * Math.pow(Math.sin(Math.PI * Math.pow(v, 0.62)), 0.55) * (1 - 0.1 * v) : wk * Math.sin(Math.PI * Math.pow(v, 0.75)) * (1 - 0.15 * v)) + 0.004;
                    const b0 = o.b0 != null ? o.b0 : 0.35, ang = op * (b0 + (1 - b0) * v) + (o.curl || 0) * v * v, r0 = (o.r0 || 0.04);
                    /* the midrib in the petal's own plane: out (z) and up (y) */
                    let mz = r0, my = 0; { const st = 12; for (let s = 0; s < st * v; s++) { const vv = s / st, a2 = op * (b0 + (1 - b0) * vv) + (o.curl || 0) * vv * vv; mz += Math.sin(a2) * ln / st; my += Math.cos(a2) * ln / st; } }
                    const tw = o.twist ? o.twist[k] : 0, tc = Math.cos(tw), ts = Math.sin(tw);
                    for (let a = 0; a <= A; a++) {
                        const u = a / A * 2 - 1, x0 = u * w, cup = -(o.cup == null ? 0.35 : o.cup) * w * u * u, dz = cup * Math.cos(ang);
                        /* o.twist: the petal turned about its own midrib (a petal at her side turned to face you) */
                        const x = x0 * tc - dz * ts, z = mz + x0 * ts + dz * tc, y = my - cup * Math.sin(ang) + (o.y || 0);
                        pos.push(x * cy + z * sy, y, -x * sy + z * cy); uv.push(a / A, v); rim.push(o.still ? 0 : v);
                    }
                }
                for (let b = 0; b < Bn; b++) for (let a = 0; a < A; a++) { const p = base + b * (A + 1) + a, q2 = p + A + 1; idx.push(p, q2, p + 1, q2, q2 + 1, p + 1); }
                base += (A + 1) * (Bn + 1);
            }
            const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aRim', new THREE.Float32BufferAttribute(rim, 1)); g.setIndex(idx); g.computeVertexNormals(); return g;
        }
        /* petals standing round a point in the picture's own plane, like the spokes of a wheel (her sunburst, her wings): ang = each one's
           angle from straight up (radians, + to her right), lens = how long; they face you and curl a little back */
        function fan(ang, lens, wid, o) {
            const g = petals(ang.length, lens[0], wid, Math.PI / 2, Object.assign({ yaws: ang.map(a => Math.PI - a), lens, b0: 1 }, o));
            g.rotateX(Math.PI / 2); return g;
        }
        /* strands hanging from a ring: n of them, length len (+- jitter), half width w; two crossed strips each so they read from any side.
           o.vary = [shortest, longest] share of len (default 0.45 .. 1.2); o.ribbon: a wide wavy ribbon arm (it waves sideways along its
           length and narrows to its tip) */
        function strands(n, ringR, y0, len, w, o) {
            o = o || {}; const Sg = 18, pos = [], aT = [], aPh = [], aU = [], idx = [], tips = []; let base = 0, seed = o.seed || 7;
            const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, vr = o.vary || [0.45, 1.2];
            for (let k = 0; k < n; k++) {
                /* o.side: only to her left and right, never in front of her face */
                const th = o.side ? (k % 2 ? Math.PI : 0) + (rnd() - 0.5) * 0.9 + (k % 4 > 1 ? -0.45 : 0.45) : (k + rnd() * 0.5) / n * Math.PI * 2, rr = ringR * (o.fill ? Math.sqrt(rnd()) : 1), x0 = Math.cos(th) * rr, z0 = Math.sin(th) * rr, L = len * (vr[0] + (vr[1] - vr[0]) * rnd()), ph = rnd() * 6.28;
                /* o.jag: each strand starts a little higher or lower (no straight top edge); o.fan: they spread out more and more towards the tips */
                const yk = y0 - (o.jag ? rnd() * o.jag : 0), fanK = o.fan || 0;
                for (let c = 0; c < 2; c++) {
                    const dx = c ? -Math.sin(th) : Math.cos(th), dz = c ? Math.cos(th) : Math.sin(th);
                    for (let s = 0; s <= Sg; s++) {
                        const t = s / Sg, ww = w * (o.ribbon ? (0.72 + 0.28 * Math.sin(t * 8 + ph)) * (1 - 0.6 * t) * Math.min(1, t * 6 + 0.3) : o.frill ? (0.55 + 0.45 * Math.sin(t * 9 + ph)) * (1 - t * 0.7) * Math.min(1, t * 4 + 0.12) : (1 - t * 0.85)), spread = (o.spread || 0) * t + fanK * t * t;
                        const wav = o.ribbon ? Math.sin(t * 5.5 + ph) * 0.07 * Math.min(1, t * 3) * len : 0;
                        const cx = x0 * (1 + spread) - Math.sin(th) * wav, cz = z0 * (1 + spread) + Math.cos(th) * wav, y = yk - t * L;
                        pos.push(cx - dx * ww, y, cz - dz * ww, cx + dx * ww, y, cz + dz * ww); aT.push(t, t); aPh.push(ph, ph); aU.push(-1, 1);
                        if (c === 0 && s === Sg) tips.push([cx, y, cz, ph]);
                    }
                    for (let s = 0; s < Sg; s++) { const p = base + s * 2; idx.push(p, p + 2, p + 1, p + 1, p + 2, p + 3); }
                    base += (Sg + 1) * 2;
                }
            }
            const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aT', new THREE.Float32BufferAttribute(aT, 1)); g.setAttribute('aPh', new THREE.Float32BufferAttribute(aPh, 1)); g.setAttribute('aU', new THREE.Float32BufferAttribute(aU, 1)); g.setIndex(idx); g.userData.tips = tips; return g;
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
        /* team round 2: a cluster of little round cells in one piece (her glowing cell heart): n smooth cells round (0, 0, 0) within r (a
           bigger one in the middle); second look: smooth round cells, no facets */
        function cluster(n, r, seed) {
            let s = seed || 3; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, pos = [], nor = [], idx = [];
            for (let k = 0; k < n; k++) {
                const g = new THREE.SphereGeometry(r * (k ? 0.36 + rnd() * 0.12 : 0.52), 10, 7), p = g.attributes.position, q = g.attributes.normal, base = pos.length / 3;
                const th = (k - 1) / Math.max(1, n - 1) * 6.283 + rnd() * 0.5, d = k ? r * (0.5 + rnd() * 0.12) : 0, cx = Math.cos(th) * d, cy = Math.sin(th) * d * 0.62, cz = (rnd() - 0.3) * r * 0.3;
                for (let i = 0; i < p.count; i++) { pos.push(p.getX(i) + cx, p.getY(i) + cy, p.getZ(i) * 0.8 + cz); nor.push(q.getX(i), q.getY(i), q.getZ(i)); }
                const ix = g.index; for (let i = 0; i < ix.count; i++) idx.push(ix.getX(i) + base);
                g.dispose();
            }
            const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
        }
        function cellMat(a, b, op) {
            const m = new THREE.ShaderMaterial({ vertexShader: GEM_V, fragmentShader: CELL_F, transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide,
                uniforms: { uA: { value: V3(a) }, uB: { value: V3(b) }, uOp: { value: op }, uDim: U.uDim } });
            mats.push(m); return m;
        }
        /* the tip stars of her star trails (geo = the trails, with userData.tips = [x, y, z, phase] of each tip, tm = their material): one
           quad each, moved by the same sway as its trail (TIP_V) */
        function tipStars(geo, tm, size, a, b, op) {
            const pos = [], ph = [], cr = [], idx = [];
            geo.userData.tips.forEach((t, k) => { const q = k * 4; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(c => { pos.push(t[0], t[1], t[2]); ph.push(t[3]); cr.push(c[0], c[1]); }); idx.push(q, q + 1, q + 2, q, q + 2, q + 3); });
            const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aPh', new THREE.Float32BufferAttribute(ph, 1)); g.setAttribute('aC', new THREE.Float32BufferAttribute(cr, 2)); g.setIndex(idx);
            const m = new THREE.ShaderMaterial({ vertexShader: TIP_V, fragmentShader: TIP_F, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
                uniforms: Object.assign({ uA: { value: V3(a) }, uB: { value: V3(b) }, uOp: { value: op }, uSize: { value: size }, uSway: tm.uniforms.uSway, uTrail: tm.uniforms.uTrail, uStr: tm.uniforms.uStr }, U) });
            mats.push(m); const t = add(g, m); t.userData.tips = true; return t;
        }
        const dome = (r, h, lip) => t => { const a = t * Math.PI * 0.5 * (1 + (lip || 0)); return [Math.sin(a) * r, Math.cos(a) * h]; };
        /* the front of an egg-shaped head (centre y0, radii rx, ry, rz): how far forward its skin is at (x, y) */
        const ell = (y0, rx, ry, rz) => (x, y) => rz * Math.sqrt(Math.max(0.02, 1 - (x / rx) * (x / rx) - ((y - y0) / ry) * ((y - y0) / ry)));
        let crown = null, crown2 = null, sparks = null, face = null, veils = null, rays = null, main = null, head = null, planet = null;
        /* her own width (look().wide) stretches her a little, the same in every form: the square root of it, so that for everyone her head
           is bigger at every evolution than the one before (second round, 15 Dec 2026) */
        const pw = Math.sqrt(K.wide);
        /* her main body is drawn exactly MAIN_W wide (times her own width) seen from the front, whatever her scallops, petals and curls.
           Returns the factor her main body is stretched by sideways (geos: one or more parts that together are her main body). */
        const fitK = (geos, w) => { let x0 = 0, x1 = 0; [].concat(geos).forEach(geo => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); if (x < x0) x0 = x; if (x > x1) x1 = x; } }); return x1 - x0 > 0 ? (w || MAIN_W[form] * pw) / (x1 - x0) : 1; };
        const fitted = (geo, mat) => { const k = fitK(geo), m = add(geo, mat); m.scale.set(k, 1, k); return m; };
        const N = (n, k) => Math.max(3, Math.round(n * (k || K.arms))), wd = K.wide, tl = K.tall;
        /* a soft light inside her (the Jellybud's and the Bloomedusa's heart, the glow of her cell heart): one round fall-off, no disc */
        const glowIn = (x, y, z, size, col, op) => { const m = add(quad, bbMat(col, op, size)); m.position.set(x, y, z); return m; };
        /* ---------- her face (the Jellybud's, 8 Dec; on every form, 15 Dec 2026, owner: "what gave the companion personality is kind of
           gone") ----------: dark eyes with a light in each, cheeks, a small smile, on the front of her head. cy = her eye line, surf =
           how far forward her skin is there, s = how big her face is (1 = the Jellybud's), se = how big her eyes are. The group sits on
           her eye line, so a blink or sleep closes her eyes where they are. Team round 2: her moods change these same seven parts (other
           shapes for her eyes and mouth), so her face is always these seven pieces. */
        const FM = { mood: '', eyes: [], hls: [], cheeks: [], mouth: null, geo: {} };
        function makeFace(cy, surf, s, se) {
            face = new THREE.Group(); face.position.y = cy; group.add(face);
            const dark = new THREE.MeshBasicMaterial({ color: 0x1b1840, depthTest: false, depthWrite: false, transparent: true }); mats.push(dark);
            const white = new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false, depthWrite: false, transparent: true }); mats.push(white);
            const blush = new THREE.MeshBasicMaterial({ color: 0xff8fb6, transparent: true, opacity: 0.55, depthTest: false, depthWrite: false }); mats.push(blush);
            /* her own eyes: a little bigger or smaller, a little closer or further apart */
            const ex = 0.17 * K.gap * s, er = 0.062 * K.eye * se, hr = 0.02 * K.eye * se;
            const eyeG = new THREE.SphereGeometry(er, 16, 12);
            /* her eyes as soft arcs: up (a happy squint) and down (closed, sleepy); her mouth as a big smile and as a round open "oh" */
            const arc = new THREE.TorusGeometry(er * 0.95, er * 0.26, 6, 16, Math.PI); arc.translate(0, -er * 0.35, 0);
            const arcDn = arc.clone(); arcDn.rotateZ(Math.PI); arcDn.translate(0, -er * 0.1, 0);
            const smileG = new THREE.TorusGeometry(0.045 * s, 0.011 * s, 6, 14, Math.PI), bigG = new THREE.TorusGeometry(0.066 * s, 0.014 * s, 6, 16, Math.PI);
            const ohG = new THREE.CircleGeometry(0.036 * s, 18); ohG.scale(0.85, 1.15, 1); ohG.rotateZ(Math.PI);
            FM.geo = { eye: eyeG, up: arc, down: arcDn, smile: smileG, big: bigG, oh: ohG };
            [arc, arcDn, bigG, ohG].forEach(g => geos.push(g));
            [-1, 1].forEach(sx => {
                const ez = surf(sx * ex, cy);
                const e = add(eyeG, dark, face); e.position.set(sx * ex, 0, ez); e.scale.set(1, 1.15, 0.5); FM.eyes.push(e);
                const h = add(new THREE.SphereGeometry(hr, 8, 6), white, face); h.position.set(sx * ex + hr, 0.03 * K.eye * se, ez + 0.035 * se); FM.hls.push(h);
                const bx = sx * 0.29 * s, by = -0.09 * s, bl = add(new THREE.CircleGeometry(0.05 * s, 16), blush, face); bl.position.set(bx, by, surf(bx, cy + by) - 0.01 * s); bl.rotation.y = sx * 0.6; FM.cheeks.push(bl);
            });
            const sm = add(smileG, dark, face); sm.position.set(0, -0.07 * s, surf(0, cy - 0.07 * s) - 0.01 * s); sm.rotation.z = Math.PI; FM.mouth = sm;
            /* her face is drawn over her glass: each part fades by itself as it turns away from you, so from behind you see no face at all */
            face.children.forEach(c => { c.renderOrder = R0 + 0.9; c.material = c.material.clone(); mats.push(c.material); c.userData.op = c.material.opacity; c.userData.n = new THREE.Vector3(c.position.x, 0, c.position.z).normalize(); c.userData.k = 1; });
        }
        /* how her face looks in a mood: which shape each part takes and how much of it shows (1 = all) */
        function setMood(m) {
            if (!face || FM.mood === m) return; FM.mood = m; const G = FM.geo;
            FM.eyes.forEach(e => { e.geometry = m === 'happy' ? G.up : m === 'sleepy' ? G.down : G.eye; const k = m === 'surprised' ? 1.28 : 1; e.scale.set(k, 1.15 * k, 0.5); });
            FM.hls.forEach(h => { h.userData.k = m === 'happy' || m === 'sleepy' ? 0 : 1; h.scale.setScalar(m === 'surprised' ? 1.3 : 1); });
            FM.cheeks.forEach(c => { c.userData.k = m === 'happy' ? 1.5 : 1; });
            FM.mouth.geometry = m === 'happy' ? G.big : m === 'surprised' ? G.oh : G.smile; FM.mouth.scale.setScalar(m === 'sleepy' ? 0.8 : 1);
        }
        const gold = CROWN.gold, SH = shine(opts.sign, K.hue);   /* the crown's gold (the same for everyone: a rank), her own light */
        /* the bell forms (team round 2): her bell, its height, her eye line and the soft band round her face nothing may cross */
        let hw = 0, HH = 0, faceBand = null;
        /* team round 2: her crown of light, a group that turns: a dark bronze rim where it sits on her, the gold band, a white-hot core, and
           n points of gold with a white-hot heart (so it reads on a gold Leo too) */
        function crownOf(y, r, h, n, metal, tilt) {
            const c = new THREE.Group(); c.position.y = y; c.userData.crown = true; group.add(c);
            const inner = new THREE.Group(); inner.rotation.x = tilt || 0; c.add(inner);
            const ring = (rr, tube, col, op, normal) => { const m = add(new THREE.TorusGeometry(rr, tube, 5, 32), glowMat(col, op, normal), inner); m.rotation.x = Math.PI / 2; return m; };
            if (metal) ring(r * 1.04, 0.07 * h, CROWN.bronze, 0.97, true);
            ring(r, metal ? 0.05 * h : 0.045 * h, metal ? gold : P.b, 0.95, true);
            if (metal) ring(r * 0.99, 0.018 * h, CROWN.core, 0.95, true).position.y = 0.012 * h;
            add(spikes(n, r, h, 0.16 * h, 0.25), glowMat(metal ? gold : P.b, 0.95, true), inner);
            if (metal) add(spikes(n, r, h * 0.55, 0.06 * h, 0.22), glowMat(CROWN.core, 0.9, true), inner).position.y = 0.01 * h;
            return c;
        }

        if (form === 0) {            /* Jellybud: a soft dome, a face, a frill of short petals */
            add(strands(PL.frill, 0.3 * wd, -0.02, 0.42 * K.reach, 0.11, { frill: true, spread: 0.5, seed: SD(5) }), ten({ alpha: 0.62, sway: 0.7, trail: 0.6, a: P.a, b: P.b }));
            glowIn(0, 0.02 * tl, 0, 0.42, P.b, 0.32);
            const g = bell(dome(0.52 * wd, 0.5 * tl, 0.12), { lobes: K.lobes, lobeDepth: 0.05 * (K.edge ? 1.8 : 1), lobePow: 6 }), k = fitK(g);
            main = fitted(g, mem({ alpha: 0.72, a: P.a, b: P.a, c: P.c, glow: 0.12, rim: P.glow, rk: 0.5 }));
            makeFace(EYE_Y[0] * tl, ell(0, 0.52 * wd * k, 0.5 * tl, 0.52 * wd * k), pw, EYE[0] * pw);
        } else if (form === 1) {     /* Bloomedusa: a taller petal bell with her face, a heart of her accent glowing through it under her
                                        smile, 4-6 wide wavy ribbon arms (at least 1.2 times as long as her bell is tall), long fine tentacles
                                        and the Jellybud's frill round its rim */
            const Hb = 0.66 * tl, g = bell(dome(0.535 * wd, Hb, 0.2), { lobes: PL.lobes, lobeDepth: 0.2 * (K.edge ? 1.25 : 1), droop: 0.2, lobePow: 2 }), R = 0.535 * wd * fitK(g);
            light(0.2 * tl, 1.7, P.glow, 0.18);
            add(strands(PL.tentacles, 0.4 * wd, 0.02, 1.05 * K.reach, 0.022, { seed: SD(11), spread: 0.25 }), ten({ alpha: 0.75, a: P.a, b: P.b }));
            add(strands(PL.arms, 0.15 * wd, 0.05, Hb * (1.24 + 0.2 * (K.reach - 0.85)), 0.12, { ribbon: true, vary: [1, 1.08], seed: SD(4), spread: 0.3 }), ten({ alpha: 0.62, sway: 0.8, a: P.glow, b: P.b, tip: 0.55 }));
            add(strands(PL.frill, 0.9 * R, -0.12 * tl, 0.3 * K.reach, 0.1, { frill: true, spread: 0.5, seed: SD(5) }), ten({ alpha: 0.5, sway: 0.7, trail: 0.6, a: P.a, b: P.b }));
            glowIn(0, -0.01 * tl, 0, 0.4, P.b, 0.5);
            add(bell(dome(0.3 * wd, 0.34 * tl), { still: false }), mem({ alpha: 0.26, a: P.glow, b: P.a, c: P.a, glow: 0.3, add: true })).position.y = 0.12 * tl;
            main = fitted(g, mem({ alpha: 0.55, veins: 12, a: P.a, b: P.a, c: P.b, rim: P.glow, rk: 0.5 }));
            makeFace(EYE_Y[1] * tl, ell(0, R, Hb, R), 1.12 * pw, EYE[1] * pw);
        } else {                     /* team round 2 (15 Dec 2026), the owner's team: "from level 10 on she's just a ball with a smiley face
                                        ... Look at my painting, the lotus, the planet inside the bell, the long glowing trails. That's the
                                        vibe, just with her face on it." From Floramedusa on she is a cell jellyfish again: a glass BELL
                                        (wider than tall, a scalloped rim, flatter underneath, her face on its front) nested in an open
                                        lotus, wide wavy ribbon arms and fine tentacles flowing below.
                                          Floramedusa: the lotus (broad inner petals stand up beside and behind her bell to her eye line,
                                        cupped outward; the outer ring opens out and down), a glowing cell heart low in the lotus. Celestial
                                        Bloom: a clearer bell with a cell planet in its upper back and its ring above her eyes, a double
                                        lotus, star trails with a star at each tip. Radiant: a sunburst of ray petals behind her and a crown
                                        of light. Aurora Medusa: two pairs of veined wings in her deeper shade, aurora veils, a double crown.
                                          Second look, same day (the owner's team on Home: "My Leo on Home is lemon yellow, like a Gemini ...
                                        Pisces and Aquarius on Home are both the same cyan ... a dark red crystal right under her smile that
                                        looks like a second mouth ... The ball inside her head looks like a basketball ... Level 10 is
                                        supposed to be the flower ... The ring runs right along her eyes ... the star trails when she swims,
                                        I can barely see them ... Level 25 ... basically the same size as level 20. The wings are see-through
                                        and melt into her body"): her bell is her own colour, nearly solid glass (the stream and the white
                                        light behind her no longer wash it out), her lights never bleach it; the heart and the planet are
                                        soft glowing cells; the ring sits high round her planet; the trails are bright ribbons with a star
                                        at each tip; Aurora's wings are solid, her deeper shade, veined and edged in her accent. */
            const cel = form >= 3, ph = Math.PI / 180, LIT = mixc(SH, [1, 1, 1], 0.45);
            hw = HEAD_W[form] / 2 * pw; HH = 2 * hw / BELL_R[form] * (1 + (tl - 1) * 0.4);
            /* her halo: her own light behind her, stronger every form; from the crown on, rays of it */
            light(0.45 * HH, [0, 0, 3.2, 3.7, 4.3, 5][form], SH, [0, 0, 0.13, 0.16, 0.2, 0.24][form]);
            if (form >= 4) rays = light(0.55 * HH, form === 5 ? 5.4 : 4.4, SH, form === 5 ? 0.48 : 0.38, 14);
            if (form >= 4) {         /* Radiant on: a sunburst of long narrow ray petals behind her lotus, every other one shorter: a spiky
                                        outline round her */
                const n = PL.rays, ang = [], lens = [], c = 0.5 * HH, ax = (form === 5 ? 1.02 : 0.86) * pw, ay = HH + (form === 5 ? 0.42 : 0.86) * hw - c, r0 = 0.6 * hw;
                for (let k = 0; k < n; k++) { const a = (-118 + 236 * k / (n - 1)) * ph, d = 1 / Math.hypot(Math.sin(a) / ax, Math.cos(a) / ay); ang.push(a); lens.push(Math.max(0.12, (d - r0) * (k % 2 ? (form === 4 ? 0.95 : 0.66) : 1))); }
                add(fan(ang, lens, (form === 4 ? 0.25 : 0.11) * hw, { r0, curl: 0.1, cup: 0.2, A: 4 }), mem({ alpha: 0.5, flat: 0.6, veins: 1, a: SH, b: P.b, c: P.b, mix: [0.45, 1], edge: 0.5, rim: SH, rk: 0.7, add: true })).position.set(0, c, -0.42 * hw);
            }
            if (form === 5) {        /* Aurora Medusa: two pairs of big veined wing petals rising behind her, past her crown and out past her
                                        sides, in her deeper shade (a Leo amber, not her gold), her accent on their edges and in their veins */
                const wa = WING.ang.map(a => a * ph), wl = WING.len.map(l => l * hw), ww = WING.wid.map(w => w * hw);
                const wg = add(fan([-wa[0], wa[0], -wa[1], wa[1]], [wl[0], wl[0], wl[1], wl[1]], ww[0], { wids: [ww[0], ww[0], ww[1], ww[1]], r0: 0.3 * hw, curl: 0.3, cup: 0.25, A: 8, round: true }),
                    mem({ alpha: 0.7, flat: 0.8, veins: 7, a: mixc(P.c, P.b, 0.3), b: P.b, c: mixc(P.b, [1, 1, 1], 0.5), mix: [0.4, 1], edge: 1, rim: mixc(P.b, [1, 1, 1], 0.45), rk: 1, glow: 0.1 }));
                wg.position.set(0, WING.y * HH, -0.3 * hw); wg.userData.wings = true;
            }
            if (form === 5)          /* Aurora Medusa: veils of her light sweeping down both sides of her, her light turning to her accent
                                        (second look: short, so her extra size goes out and up into her wings, not down) */
                veils = add(strands(PL.veils, 0.9 * hw, 0.3 * HH, 0.82 * HH * K.reach, 0.22 * hw, { frill: true, seed: SD(31), spread: 0.04, fan: 0.12, side: true, jag: 0.2 * hw, vary: [0.85, 1.05] }), ten({ alpha: 0.5, sway: 1.2, trail: 1.5, add: true, a: SH, b: P.b, tip: 0.45 }));
            if (cel) {               /* Celestial Bloom on: long ribbons of starlight streaming behind her (bright, with a white-hot core and
                                        round sparkles running down them), a soft star at each tip; when she swims they stream out far
                                        behind her */
                const tg = strands(PL.trails, 0.5 * hw, -0.05 * HH, TRAIL[form] * HH * K.reach, 0.1 * hw, { seed: SD(41), spread: 0.3, fan: [0, 0, 0, 1.5, 0.62, 1.15][form], vary: [0.85, 1] }),
                    tm = ten({ frag: TRAIL_F, add: true, alpha: 0.95, sway: 1.3, trail: 3.2, str: 1.5, a: SH, b: P.b });
                add(tg, tm); tipStars(tg, tm, 0.15 * hw, LIT, P.b, 0.95);
            }
            /* her fine tentacles and her wide wavy ribbon arms (at least 1.2 times as long as her bell is tall), from under her bell */
            add(strands(PL.tentacles, 0.5 * hw, -0.02 * HH, (form === 5 ? 0.98 : 1.12) * HH * K.reach, 0.022, { seed: SD(21), spread: 0.2, fan: form === 2 ? 0.1 : 0.32, jag: 0.06 * hw, vary: [0.55, 1.05] }), ten({ alpha: 0.82, a: P.a, b: P.b, tip: 0.68 }));
            add(strands(PL.arms, 0.3 * hw, -0.04 * HH, HH * ((form === 5 ? 1.08 : 1.21) + (form === 5 ? 0.08 : 0.2) * (K.reach - 0.85)), 0.2 * hw, { ribbon: true, vary: [1, 1.03], seed: SD(8), spread: 0.25, fan: form === 2 ? 0.08 : 0.22 }), ten({ alpha: 0.72, sway: 0.8, a: P.a, b: P.b, tip: 0.3 }));
            /* her lotus: pointed, see-through petals in her main colour, her accent on their tips, a bright vein down the middle of each */
            const petal = (al, o) => mem(Object.assign({ alpha: al, flat: 0.6, veins: 3, a: P.a, b: P.b, c: LIT, mix: [0.62, 1], edge: 0.55, rim: P.glow, rk: 0.5, glow: 0.06 }, o || {}));
            /* the inner ring (second look, his painting f3: "the bell opens into a flower"): 5 or 6 broad pointed petals stand up beside and
               behind her bell to about her eye line, cupped outward (their tips curl out), so a flower opens round her left and right of her
               face (never over it: from 66 to 294 degrees round her, and drawn under her bell); the ones behind her rise higher, to her
               shoulders */
            const ni = PL.inner, yi = [], li = [], wi = [], ey0 = EYE_Y[form] * HH, IO = INNER[form];
            const twi = [];
            for (let k = 0; k < ni; k++) { const yw = 58 + 244 * k / (ni - 1), back = clamp(1 - Math.abs(180 - yw) / 90, 0, 1);
                yi.push(yw * ph); twi.push(0.95 * Math.sin(yw * ph)); li.push((ey0 + 0.16 * HH) / Math.cos(IO[0] * 0.8) * (1 + 0.45 * back)); wi.push((0.56 + 0.06 * back) * hw); }
            add(petals(ni, li[0], wi[0], IO[0], { yaws: yi, lens: li, wids: wi, twist: twi, b0: 0.5, curl: IO[1], cup: 0.5, r0: IO[2] * hw, y: -0.12 * HH }),
                petal(0.8, { a: mixc(P.a, P.glow, 0.6), flat: 0.8, veins: 1, edge: 0.75, mix: [0.42, 0.92], glow: 0.12, rk: 0.6 })).userData.lotus = true;   /* lighter than her bell, her accent on the tip, a bright middle vein */
            /* the planet (Celestial Bloom on): the back half of its ring, then the planet in the upper back of her bell. Second look: the ring
               sits high round her planet, its lowest point well above her eyes, and no wider than her lotus */
            const pr = 0.19 * HH, py = 0.79 * HH, pz = -0.16 * hw, ringR = RING_R[form] * hw, tiltX = 0.3, ry = 0.86 * HH, roll = 0.08;
            const ringGeo = back => { const g = new THREE.TorusGeometry(ringR, 0.04 * hw, 6, 36, Math.PI); if (back) g.rotateZ(Math.PI); g.rotateX(Math.PI / 2 - tiltX); g.rotateZ(roll); g.translate(0, ry, 0); return g; };   /* round her bell's axis: turning, it reaches no further out than it is wide */
            const ringMat = cel ? gemMat(P.glow, SH, { op: 0.92 }) : null;   /* her own light: the accent stays on her tips */
            if (cel) {
                add(ringGeo(true), ringMat).userData.ring = true;
                const pm = new THREE.ShaderMaterial({ vertexShader: PLANET_V, fragmentShader: PLANET_F, transparent: true, depthWrite: false, depthTest: false,
                    uniforms: { uA: { value: V3(mixc(P.a, [1, 1, 1], 0.25)) }, uB: { value: V3(mixc(P.b, [1, 1, 1], 0.12)) }, uC: { value: V3(SH) }, uR: { value: V3(mixc(SH, [1, 1, 1], 0.7)) }, uOp: { value: 0.97 }, uDim: U.uDim, uT: U.uT } });
                mats.push(pm); planet = new THREE.Mesh(new THREE.SphereGeometry(pr, 22, 14), pm); geos.push(planet.geometry); planet.position.set(0, py, pz); planet.userData.planet = true;
            }
            /* her bell: under it the subumbrella (flatter underneath, her canals as veins), then the glass dome with her scalloped rim. Second
               look: nearly solid glass of her own colour (the lights and the water behind her no longer wash her out), a deeper shade of it
               towards her rim, her rim lit in her own light, a soft glassy sheen */
            const p1 = 0.82, p2 = 0.92, prof = t => { const a = t * Math.PI / 2 * 1.02, c = Math.cos(a); return [hw * Math.pow(Math.abs(Math.sin(a)), p1), HH * Math.sign(c) * Math.pow(Math.abs(c), p2)]; };
            const bg = bell(prof, { lobes: PL.lobes, lobeDepth: 0.065 * (K.edge ? 1.6 : 1), lobePow: 6, droop: 0.03, rimPow: 1.8, R: 18, S: 44 }), kb = fitK(bg, 2 * hw);
            const sub = bell(t => [hw * 0.94 * Math.sin(t * Math.PI / 2), 0.14 * HH * Math.cos(t * Math.PI / 2) - 0.03 * HH], { lobes: PL.lobes, lobeDepth: 0.05, lobePow: 6, R: 6, S: 44 });
            add(sub, mem({ alpha: 0.34, veins: PL.lobes, a: P.c, b: P.a, c: P.glow, glow: 0.2, rim: P.glow, rk: 0.4 })).scale.set(kb, 1, kb);
            head = add(bg, mem({ alpha: BELL_A[form], flat: 0.85, veins: PL.lobes, a: P.a, b: P.c, c: mixc([0, 0, 0], P.glow, 0.28), mix: [0.62, 1.05], glow: 0, rim: P.glow, rk: 0.42, sheen: 0.55 }));
            head.scale.set(kb, 1, kb); head.userData.head = true;
            /* the planet glows inside her glass: drawn just after the glass so its cells stay bright (high in her bell, above her eyes) */
            if (planet) { planet.frustumCulled = false; planet.renderOrder = R0 + (order.n++) * 0.005; group.add(planet); }
            /* the double lotus (Celestial Bloom on): a second ring of longer petals hanging between the outer ones */
            if (PL.under) { const ug = petals(PL.under, 1.15 * hw, 0.5 * hw, 2.3, { b0: 0.66, curl: 0.3, cup: 0.45, r0: 0.42 * hw, y: -0.1 * HH }), ku = fitK(ug, MAIN_W[form] * pw * 0.92); add(ug, petal(0.5, { veins: 5, glow: 0.12 })).scale.set(ku, 1, ku); }
            /* the outer ring opens out and down (her main body, exactly MAIN_W wide); second look: none straight in front of her, where two
               crossing petals drew an X under her smile, so the band under her smile is her own colour and her heart */
            const og = petals(PL.outer, 0.9 * hw, 0.58 * hw, 2.25, { yaws: Array.from({ length: PL.outer }, (_, k) => (34 + 292 * k / (PL.outer - 1)) * ph), b0: 0.6, curl: 0.3, cup: 0.42, r0: 0.55 * hw, y: -0.12 * HH }), ko = fitK(og);
            main = add(og, petal(0.56, { flat: 0.6, veins: 5, edge: 0.7, mix: [0.58, 1], glow: 0.12, rim: P.glow, rk: 0.6 })); main.scale.set(ko, 1, ko);
            /* her short frill round her rim (the Jellybud's) and, low in the heart of her lotus under her bell, her glowing cell heart: a few
               soft round cells, her light inside, her accent round them (second look: never under her smile) */
            add(strands(PL.frill, 0.86 * hw, -0.02 * HH, 0.2 * HH * K.reach, 0.09 * hw, { frill: true, spread: form === 4 ? 0.22 : 0.4, seed: SD(5), vary: [0.7, 1.1] }), ten({ alpha: 0.6, sway: 0.7, trail: 0.6, a: P.a, b: P.b, tip: 0.28 }));
            glowIn(0, -0.17 * HH, 0.26 * hw, 0.62 * hw, P.b, cel ? 0.45 : 0.5);
            const heart = add(cluster(PL.cells, 0.22 * hw, SD(13)), cellMat(mixc(P.b, [1, 1, 1], 0.25), P.b, 0.95)); heart.position.set(0, -0.17 * HH, 0.24 * hw); heart.userData.heart = true;
            if (cel) add(ringGeo(false), ringMat).userData.ring = true;   /* the front half of the ring, over her glass, high above her eyes */
            const ey = EYE_Y[form] * HH, s = 2 * hw / 1.05 * 0.95;
            const surf = (x, y) => { const c = Math.pow(clamp(y / HH, 0, 1), 1 / p2), r = hw * kb * Math.pow(Math.sqrt(Math.max(0, 1 - c * c)), p1); return Math.sqrt(Math.max(0.0004, r * r - x * x)); };
            makeFace(ey, surf, s, EYE[form] * pw);
            faceBand = [ey - 0.16 * s - 0.14 * hw, ey + 0.08 * EYE[form] * pw * 1.3 + 0.04 + 0.12 * hw];   /* with a margin: no starlight on her face */
            if (form >= 4) {         /* her crown of light on top of her bell; Aurora Medusa: a second, wider, tilted crown of her accent */
                const cy = 0.93 * HH; light(cy + 0.3 * hw, 1.6 * hw, gold, 0.32);
                crown = crownOf(cy, 0.47 * hw, (form === 5 ? 0.56 : 0.72) * hw, 7, true);
                if (form === 5) crown2 = crownOf(1.0 * HH, 0.66 * hw, 0.3 * hw, 9, false, 0.3);
            }
        }
        main.userData.main = true;
        /* the bell forms: the middle of her body (her own drawn parts, not her lights) sits at the origin */
        let lift = LIFT[form];
        if (form >= 2) { const b = new THREE.Box3(), bx = new THREE.Box3(); group.updateMatrixWorld(true); group.traverse(o => { if (!o.isMesh || o.geometry === quad) return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); b.union(bx.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld)); }); lift = -(b.max.y + b.min.y) / 2; }
        if (form >= 1) {             /* starlight drifting round her. Second round: her own light and her accent (no white-gold for everyone),
                                        and never across her face: none of it drifts in the band of her face, above and below it as much
                                        as you like. Team round 2: round soft dots, never squares */
            const mw = MAIN_W[form], n = PL.sparks, pos = [], col = []; let s = SD(17); const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
            const ca = form >= 2 ? SH : P.glow, cb = P.b, top = form >= 2 ? HH * 1.15 : 0.7, bot = form >= 2 ? -HEIGHT[form] * 0.5 : 0.4 - HEIGHT[form] * 0.9;
            const band = form >= 2 ? faceBand : [EYE_Y[1] * tl - 0.2, EYE_Y[1] * tl + 0.12];
            for (let i = 0; i < n; i++) { const th = rnd() * 6.283, r = (0.35 + rnd() * 0.7) * mw * 0.75; let y = top - rnd() * (top - bot); if (y > band[0] && y < band[1]) y = rnd() < 0.5 ? band[1] + rnd() * 0.25 : band[0] - rnd() * 0.4; pos.push(Math.cos(th) * r, y, Math.sin(th) * r); const c = rnd() < 0.7 ? ca : cb; col.push(c[0], c[1], c[2]); }
            const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geos.push(g);
            let dot = null;
            if (typeof document !== 'undefined' && document.createElement) { const dc = document.createElement('canvas'); dc.width = dc.height = 32; const dx = dc.getContext('2d'), dg = dx.createRadialGradient(16, 16, 0, 16, 16, 16); dg.addColorStop(0, 'rgba(255,255,255,1)'); dg.addColorStop(0.35, 'rgba(255,255,255,.7)'); dg.addColorStop(1, 'rgba(255,255,255,0)'); dx.fillStyle = dg; dx.fillRect(0, 0, 32, 32); dot = new THREE.CanvasTexture(dc); geos.push(dot); } /* a soft round dot: never a bare square */
            const m = new THREE.PointsMaterial({ map: dot, vertexColors: true, size: form >= 3 ? 0.085 : 0.07, transparent: true, opacity: 0.85, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }); mats.push(m);
            sparks = new THREE.Points(g, m); sparks.frustumCulled = false; sparks.renderOrder = R0 + 0.85; group.add(sparks);
        }
        /* her own little things circling her (14 Dec 2026): pearls, stars, crystals or rings; the same kind, number and orbit in every form.
           15 Dec 2026: little lit gems in her colours, each with a soft glow round it, big enough to read on a phone */
        /* round her bell from Floramedusa on: at the top of her bell, a little outside it, her own orbit (close, middle, wide) scaled with
           her bell, so they never pass over her eyes and stay on the screen */
        const HR = form >= 2 ? hw : 0;
        const orbit = new THREE.Group(); orbit.position.y = form >= 2 ? ORBIT_Y[form] * HH : ORBIT_Y[form] * tl; group.add(orbit);
        const ob = K.orb, ok = ORBIT_K[form], orbs = [], bz = 0.068 * ob.size * BIT[form];
        /* second look (team round 2): from Floramedusa on the widest of anyone's things just stays inside her lotus (Radiant stays compact,
           so that Aurora Medusa's wings can be far wider), the others a share of that by her own orbit */
        const orbCap = form >= 2 ? 0.5 * MAIN_W[form] * pw - bz * 1.6 : 0;
        let os = SD(23); const ornd = () => { os = (os * 16807) % 2147483647; return os / 2147483647; };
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
            const free = !ob.even, tilt = free ? ob.tilt + (ornd() - 0.5) * 1.1 : ob.tilt, rr = form >= 2 ? orbCap * (0.66 + ob.r) / 1.44 * (free ? (0.92 + ornd() * 0.3) / 1.22 : 1) : ob.r * ok * (free ? 0.75 + ornd() * 0.5 : 1);   /* round her bell, never further out than her lotus: her own orbit (close, middle, wide) a share of that */
            /* an even ring sits a little above her brow, never below it; a free swarm only ever tips up in front (never down over her face) */
            pivot.rotation.z = Math.min(free ? 0.5 : 0.4, Math.abs(tilt)); pivot.rotation.x = free ? -ornd() * 0.35 : 0;
            const m = add(gemGeo, gem, pivot); m.position.set(rr, 0, 0); m.renderOrder = R0 + 0.96;
            if (ob.kind === 'crystal') m.scale.set(1, 1.45, 1);
            const g = add(quad, halo, m); g.renderOrder = R0 + 0.955; m.userData.glow = g;
            orbs.push({ pivot, m, a0: free ? ornd() * 6.283 : i / ob.n * 6.283, sp: ob.spin * (free ? 0.7 + ornd() * 0.6 : 1), bob: ornd() * 6.283 });
        }
        /* the middle of the body sits at the origin, so she turns round her own centre */
        group.children.forEach(c => { c.position.y += lift; });
        /* how far all of her reaches from her middle at rest, in her own units ([to a side, top, bottom, round her upper part, round her
           lower part]; her things at their widest, not the soft lights or the drifting starlight): Home keeps all of her on the screen with it (second round, 15 Dec 2026) */
        const ext = (() => { const e = [0, 0, 0, 0, 0], v = new THREE.Vector3(), pts = []; group.updateMatrixWorld(true);
            group.traverse(o => { if (!o.isMesh || o.geometry === quad) return; const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
                e[0] = Math.max(e[0], Math.hypot(v.x, v.z)); e[1] = Math.max(e[1], v.y); e[2] = Math.max(e[2], -v.y); pts.push(v.y, Math.hypot(v.x, v.z)); } });
            orbs.forEach(o2 => { const r = o2.m.position.x + bz * 1.6; e[0] = Math.max(e[0], r); e[1] = Math.max(e[1], orbit.position.y + Math.sin(Math.abs(o2.pivot.rotation.z)) * r + bz * 1.6 + 0.04); e[3] = Math.max(e[3], r); });
            /* how far out she reaches round her top and her bottom (the parts that come nearest the camera when she turns) */
            for (let i = 0; i < pts.length; i += 2) { if (pts[i] > e[1] * 0.4) e[3] = Math.max(e[3], pts[i + 1]); if (pts[i] < -e[2] * 0.4) e[4] = Math.max(e[4], pts[i + 1]); }
            return e.map(x => +x.toFixed(3)); })();
        const state = { form, t: 0 }, fq = new THREE.Quaternion(), fn = new THREE.Vector3(), fp = new THREE.Vector3(), gp = new THREE.Vector3(), tw = new THREE.Vector3();
        function update(dt, o) {
            o = o || {}; state.t = o.t != null ? o.t : state.t + dt;
            const sl = clamp(o.sleep || 0, 0, 1), md = moodOf(o.mood) || moodOf(o.need);   /* o.need: the face of a need (19 Dec 2026), under any mood of the moment */
            U.uT.value = state.t * (1 - 0.6 * sl); U.uPulse.value = clamp(o.pulse || 0, 0, 1) * (1 - 0.5 * sl); U.uSpeed.value = clamp(o.speed || 0, 0, 1);
            U.uOpen.value = sl * 0.5; U.uDim.value = (1 - 0.35 * sl) * (1 - 0.62 * clamp(o.dim || 0, 0, 1));   /* 19 Dec 2026: o.dim 0..1, her light going out when a need is not met (her-needs.js); none = as before */
            if (o.vel) U.uVel.value.set(o.vel[0], o.vel[1], o.vel[2]);
            if (crown) crown.rotation.y = state.t * 0.4;
            if (crown2) crown2.rotation.y = -state.t * 0.25;
            if (veils) veils.material.uniforms.uAlpha.value = (0.34 + 0.1 * Math.sin(state.t * 0.7)) * (1 - 0.5 * sl);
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
            /* her mood (Home: a tap makes her happy, something new surprises her), asleep: eyes closed; awake: a blink now and then */
            setMood(md);
            const arcs = md === 'happy' || md === 'sleepy';
            if (face) face.scale.y = arcs ? 1 : sl > 0.6 ? 0.25 : (Math.sin(state.t * 0.9) > 0.985 ? 0.15 : 1);
            if (face && o.eye) {     /* o.eye = where you are (world): only the side of her face turned to you is drawn */
                face.children.forEach(c => {
                    fn.copy(c.userData.n).applyQuaternion(fq); c.getWorldPosition(fp); fp.subVectors(o.eye, fp).normalize();
                    const k = seen([fn.x, fn.y, fn.z], [fp.x, fp.y, fp.z]) * c.userData.k; c.material.opacity = Math.min(1, c.userData.op * k); c.visible = k > 0.01;
                });
                state.faded = true;
            } else if (face && (state.faded || state.mk !== md)) { face.children.forEach(c => { c.material.opacity = Math.min(1, c.userData.op * c.userData.k); c.visible = c.userData.k > 0.01; }); state.faded = false; state.mk = md; }   /* nobody says where you are: all of her face, as before */
        }
        function dispose() { if (group.parent) group.parent.remove(group); geos.forEach(g => g.dispose()); mats.forEach(m => m.dispose()); }
        return { group, update, dispose, form, look: K.key, height: HEIGHT[form], ext };
    }
    W.LowiCellJelly = Object.assign({ make }, core);
})();
