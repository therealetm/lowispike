/* LOWiSPIKE companion-cam-core (9 Dec 2026, Emmanuel: "the companion in our camera, in our world, with us ... laying on my shoulder,
   chilling on my shoulder. Sometimes it flies out, sometimes it flies back in with something, and then it keeps annoying me ...
   attention seeking as I record my video, like a cat wanting food or a dog wanting attention ... Based on your star sign, how you
   treat it, your personality type, that's how your companion behaves. So people can comment 'you must be a Leo'.")
   The pure part of companion-cam.js, no DOM, tested in tests/companion-cam-core.test.cjs:
     persona(sign, o)   her temper: how often she does what, from the sign (its element and its own signature move), its modality
                        (cardinal starts things, fixed stays put, mutable switches) and how well she is looked after (care 0..1:
                        looked after = more cuddles and calm; not much lately = more begging for attention; never sad, never guilt)
     careOf(state, now) 0..1 from the meals, water, Moves and scans logged in the last two days (the app's own state, read locally)
     anchors(lm, w, h)  where the shoulder, the face and the head's tilt are in the video's pixels, from the pose model's 33 points
                        (MediaPipe pose landmarker lite); when the shoulder is out of the picture (a close selfie) it is guessed
                        from the ears and the nose
     brain(p, rnd)      her behaviour, one tick per frame: tick(dt, ctx) -> where she is, how big, which way she leans, what she
                        holds, what she is doing. ctx = { a: anchors, w, h, reduce }. Reduced motion: she only sits and breathes.
   Positions are in the video's own pixels (not mirrored); the page mirrors the front camera's preview, the recording is not. */
(function (root) {
    'use strict';
    const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
    const lerp = (a, b, k) => a + (b - a) * k;
    const SIGNS = ['aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces'];
    const ELEMENT = { aries: 'fire', leo: 'fire', sagittarius: 'fire', taurus: 'earth', virgo: 'earth', capricorn: 'earth', gemini: 'air', libra: 'air', aquarius: 'air', cancer: 'water', scorpio: 'water', pisces: 'water' };
    const MODALITY = { aries: 'cardinal', cancer: 'cardinal', libra: 'cardinal', capricorn: 'cardinal', taurus: 'fixed', leo: 'fixed', scorpio: 'fixed', aquarius: 'fixed', gemini: 'mutable', virgo: 'mutable', sagittarius: 'mutable', pisces: 'mutable' };
    const ACTS = ['perch', 'nudge', 'peek', 'fly', 'beg', 'show', 'sleep', 'tidy', 'circle'];
    /* how often each thing happens, per element (relative weights; perch is the rest between two things) */
    const BASE = {
        fire: { perch: 3, nudge: 2, peek: 2, fly: 2, beg: 3, show: 4, sleep: 0.5, tidy: 0.5, circle: 1.5 },
        earth: { perch: 6, nudge: 1.5, peek: 1, fly: 1.5, beg: 1, show: 1, sleep: 2, tidy: 3, circle: 1 },
        air: { perch: 3, nudge: 1.5, peek: 3.5, fly: 4, beg: 1.5, show: 1.5, sleep: 0.5, tidy: 1, circle: 3 },
        water: { perch: 4, nudge: 4, peek: 1.5, fly: 1.5, beg: 2, show: 1, sleep: 3, tidy: 0.5, circle: 1.5 }
    };
    /* each sign's own move, so a viewer can guess it: Leo shows off, Aries pushes, Virgo tidies, Pisces dreams ... */
    const SIG = {
        aries: { beg: 3, nudge: 1.5, lab: ['pushy', 'drängelt', 'insistente'], pace: 1.35 },
        taurus: { perch: 3, sleep: 1.5, lab: ['comfy', 'gemütlich', 'cómoda'], pace: 0.8, items: ['berry', 'leaf'] },
        gemini: { peek: 2.5, circle: 2, lab: ['curious', 'neugierig', 'curiosa'], pace: 1.3 },
        cancer: { nudge: 3, perch: 1.5, lab: ['cuddly', 'verschmust', 'mimosa'], pace: 0.9, items: ['shell', 'pearl'] },
        leo: { show: 4, peek: 1.5, lab: ['shows off', 'gibt an', 'presumida'], pace: 1.1, items: ['star', 'flower'] },
        virgo: { tidy: 4, perch: 1, lab: ['tidy', 'ordentlich', 'ordenada'], pace: 0.95, items: ['leaf', 'pearl'] },
        libra: { show: 1.5, circle: 1.5, lab: ['charming', 'charmant', 'encantadora'], pace: 1, items: ['flower'] },
        scorpio: { peek: 3, perch: 1, lab: ['intense', 'intensiv', 'intensa'], pace: 0.9, items: ['pearl'] },
        sagittarius: { fly: 4, lab: ['adventurous', 'abenteuerlustig', 'aventurera'], pace: 1.35, items: ['star', 'leaf', 'shell'] },
        capricorn: { perch: 4, tidy: 1.5, lab: ['patient', 'geduldig', 'paciente'], pace: 0.85 },
        aquarius: { circle: 3, fly: 1.5, lab: ['quirky', 'eigenwillig', 'original'], pace: 1.15, items: ['star'] },
        pisces: { sleep: 3, perch: 1.5, lab: ['dreamy', 'verträumt', 'soñadora'], pace: 0.75, items: ['shell', 'pearl', 'flower'] }
    };
    const ITEMS = ['pearl', 'shell', 'flower', 'leaf', 'star', 'berry'];
    const SIGN_NAME = {
        aries: ['Aries', 'Widder', 'Aries'], taurus: ['Taurus', 'Stier', 'Tauro'], gemini: ['Gemini', 'Zwillinge', 'Géminis'], cancer: ['Cancer', 'Krebs', 'Cáncer'],
        leo: ['Leo', 'Löwe', 'Leo'], virgo: ['Virgo', 'Jungfrau', 'Virgo'], libra: ['Libra', 'Waage', 'Libra'], scorpio: ['Scorpio', 'Skorpion', 'Escorpio'],
        sagittarius: ['Sagittarius', 'Schütze', 'Sagitario'], capricorn: ['Capricorn', 'Steinbock', 'Capricornio'], aquarius: ['Aquarius', 'Wassermann', 'Acuario'], pisces: ['Pisces', 'Fische', 'Piscis']
    };
    const GLYPH = { aries: '♈', taurus: '♉', gemini: '♊', cancer: '♋', leo: '♌', virgo: '♍', libra: '♎', scorpio: '♏', sagittarius: '♐', capricorn: '♑', aquarius: '♒', pisces: '♓' };
    const li = lang => ({ de: 1, es: 2 })[String(lang || 'en').slice(0, 2)] || 0;
    function signKey(s) { s = String(s || '').toLowerCase(); return SIGNS.indexOf(s) >= 0 ? s : 'pisces'; }
    /* the sign label (optional, off by default): "Leo energy", "Löwe-Energie", "Energía Leo" */
    function energy(sign, lang) {
        const k = signKey(sign), n = SIGN_NAME[k][li(lang)];
        return [n + ' energy', n + '-Energie', 'Energía ' + n][li(lang)];
    }
    function persona(sign, o) {
        o = o || {}; const k = signKey(sign), el = ELEMENT[k], mod = o.modality || MODALITY[k], sg = SIG[k];
        const care = clamp(o.care == null ? 0.6 : +o.care || 0, 0, 1);
        const w = {}; ACTS.forEach(a => { w[a] = (BASE[el][a] || 0) + 2 * (sg[a] || 0); });   /* the sign's own move counts double: it is what a viewer recognises */
        /* fixed signs stay put longer, cardinal ones start things, mutable ones switch quickly */
        const rest = mod === 'fixed' ? 1.35 : mod === 'cardinal' ? 0.8 : 0.9, len = mod === 'mutable' ? 0.75 : 1;
        /* looked after: cuddles and calm sleep; not much lately: she wants your attention more (never sad) */
        w.nudge *= 0.7 + 0.8 * care; w.sleep *= 0.6 + 0.8 * care; w.beg *= 1.6 - 0.9 * care; w.peek *= 1.3 - 0.4 * care;
        if (o.rhythm === 'night' || o.rhythm === 'dusk') w.sleep *= 1.3;
        const items = (sg.items || []).concat(ITEMS);
        return { sign: k, element: el, modality: mod, care, w, rest, len, pace: sg.pace || 1, items, label: sg.lab, glyph: GLYPH[k] };
    }
    /* 0..1 from what was logged in the last 48 hours (meals, water, Moves, scans: every entry of state.logs has ts) */
    function careOf(state, now) {
        now = now || Date.now(); const logs = state && Array.isArray(state.logs) ? state.logs : [];
        let n = 0; for (let i = logs.length - 1; i >= 0; i--) { const l = logs[i], t = l && +(l.ts || l.at || 0); if (t && now - t < 48 * 3600e3) n++; }
        const water = state && state.water && typeof state.water === 'object' ? Object.keys(state.water).length : 0;
        return clamp((n + Math.min(2, water * 0.2)) / 6, 0, 1);
    }
    /* the pose model's points (normalized 0..1): 0 nose, 7/8 ears, 11/12 shoulders (11 is the person's left) */
    function anchors(lm, w, h) {
        if (!lm || lm.length < 13) return null;
        const P = i => lm[i] && isFinite(lm[i].x) && isFinite(lm[i].y) ? { x: lm[i].x * w, y: lm[i].y * h, v: lm[i].visibility == null ? 1 : lm[i].visibility } : null;
        const nose = P(0), le = P(7), re = P(8), ls = P(11), rs = P(12);
        if (!nose || !le || !re || nose.v < 0.3) return null;
        const ear = Math.hypot(le.x - re.x, le.y - re.y), r = Math.max(18, ear * 0.75);
        const face = { x: (le.x + re.x + nose.x) / 3, y: (le.y + re.y) / 2 + r * 0.05, r };
        const tilt = Math.atan2(le.y - re.y, le.x - re.x);   /* 0 upright; the head's roll in the picture */
        /* where the head is turned: the nose between the ears (0 = straight at the camera, about +-1 = in profile) */
        const yaw = ear > 1 ? (nose.x - (le.x + re.x) / 2) / (ear / 2) : 0;
        /* her shoulder: the person's left (on the picture's right before mirroring). In the picture and visible: the point itself, a
           bit up and in, so she sits on top of it; else guessed from the head: down and out from the left ear */
        let sh, seen = false;
        if (ls && ls.v > 0.5 && ls.y < h * 0.98 && ls.x > -w * 0.05 && ls.x < w * 1.05) {
            sh = { x: lerp(ls.x, face.x, 0.15), y: ls.y - r * 0.25 }; seen = true;
        } else {
            const side = le.x >= re.x ? 1 : -1;
            sh = { x: le.x + side * r * 1.5, y: face.y + r * 2.3 };
        }
        sh.x = clamp(sh.x, r * 0.6, w - r * 0.6); sh.y = clamp(sh.y, r * 0.6, h - r * 0.4);
        const other = rs && rs.v > 0.5 ? { x: rs.x, y: rs.y } : null;
        return { face, sh, tilt, yaw, seen, other, side: le.x >= re.x ? 1 : -1 };
    }
    /* a close selfie (9 Dec 2026, Emmanuel's screenshot: his face filled the screen, no shoulders in the picture, and the pose model saw
       nobody, so she sat small at the edge): the face model (vendor face_landmarker, 478 points, normalized) finds the face alone.
       234 / 454 are the cheeks (454 the person's left), 1 the nose tip, 10 the top of the forehead, 152 the chin. Same shape as anchors(). */
    function anchorsFace(lm, w, h) {
        if (!lm || lm.length < 455) return null;
        const P = i => lm[i] && isFinite(lm[i].x) && isFinite(lm[i].y) ? { x: lm[i].x * w, y: lm[i].y * h } : null;
        const lc = P(454), rc = P(234), nose = P(1), top = P(10), chin = P(152);
        if (!lc || !rc || !nose || !top || !chin) return null;
        const wid = Math.hypot(lc.x - rc.x, lc.y - rc.y); if (wid < 8) return null;
        const r = Math.max(18, wid * 0.75), side = lc.x >= rc.x ? 1 : -1;
        const face = { x: (lc.x + rc.x) / 2, y: (top.y + chin.y) / 2, r };
        const tilt = Math.atan2(lc.y - rc.y, lc.x - rc.x), yaw = (nose.x - face.x) / (wid / 2);
        const sh = { x: clamp(lc.x + side * r * 1.5, r * 0.6, w - r * 0.6), y: clamp(face.y + r * 2.3, r * 0.6, h - r * 0.4) };
        return { face, sh, tilt, yaw, seen: false, other: null, side, close: true };
    }
    /* her size: about a third of the face, but never a speck at the edge nor a blob over you: a fifth to under a third of the picture's
       visible width (9 Dec 2026: she read as a small flat dot in a close selfie) */
    function sizeFor(r, viewW) { const s = r * 0.6; if (!(viewW > 0)) return s; return clamp(s, viewW * 0.2, viewW * 0.3); }
    /* the two pictures one recording makes (9 Dec 2026, Emmanuel: "It records TikTok format and YouTube format at the same time"): the
       largest 9:16 (vertical) and 16:9 (wide) parts of the camera picture (w x h), each centred on the focus point where it can move
       (fy, fx: 0..1, default the middle), whole even pixels for the video encoders */
    function crops(w, h, f) {
        f = f || {}; const ev = n => Math.max(2, Math.floor(n / 2) * 2);
        const box = (a, fx, fy) => {
            let cw = w, ch = w / a; if (ch > h) { ch = h; cw = h * a; }
            cw = ev(cw); ch = ev(ch);
            const x = clamp(Math.round((fx == null ? 0.5 : fx) * w - cw / 2), 0, w - cw), y = clamp(Math.round((fy == null ? 0.5 : fy) * h - ch / 2), 0, h - ch);
            return { x, y, w: cw, h: ch };
        };
        return { v: box(9 / 16, f.vx, f.vy), h: box(16 / 9, f.hx, f.hy) };
    }
    /* what to ask the camera for: its whole picture, never a 9:16 slice of it (that slice was the "zoomed in" picture). 4:3 is the
       sensor's own shape (the widest view, both formats are cut from it); no aspect ratio is forced. q '720' or '1080' */
    function camAsk(face, q) {
        const hi = String(q) !== '720';
        return { facingMode: face || 'user', width: { ideal: hi ? 1920 : 1280 }, height: { ideal: hi ? 1440 : 960 }, frameRate: { ideal: 30, max: 30 } };
    }
    /* the widest the lens goes: the lowest zoom the camera offers (null when it has no zoom control) */
    function zoomOut(caps) { const z = caps && caps.zoom; return z && isFinite(z.min) ? { advanced: [{ zoom: z.min }] } : null; }
    /* both formats at once, or the vertical one only: two recorders need a recorder, a canvas stream and a phone with some room */
    function dualOK(o) {
        o = o || {};
        if (!o.recorder || !o.capture) return false;
        if (o.cores && o.cores < 4) return false;
        if (o.memory && o.memory < 3) return false;
        return true;
    }
    /* when nobody is found: she sits low on the side of the picture (a guess at a shoulder) until someone is */
    function fallback(w, h) { const r = Math.min(w, h) * 0.12; return { face: { x: w * 0.5, y: h * 0.38, r }, sh: { x: w * 0.72, y: h * 0.72 }, tilt: 0, seen: false, other: null, side: 1, none: true }; }
    function smooth(prev, next, dt, rate) {
        if (!prev) return next; if (!next) return prev;
        const k = 1 - Math.exp(-dt * (rate || 8)), m = (a, b) => ({ x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k) });
        return { face: { x: lerp(prev.face.x, next.face.x, k), y: lerp(prev.face.y, next.face.y, k), r: lerp(prev.face.r, next.face.r, k) }, sh: m(prev.sh, next.sh), tilt: lerp(prev.tilt, next.tilt, k), yaw: lerp(prev.yaw || 0, next.yaw || 0, k), seen: next.seen, other: next.other, side: next.side, none: next.none, close: next.close };
    }
    /* listening (owner, 9 Dec 2026: "it knows when you're talking to the camera, but also just like a cat or a dog knows you're talking
       to someone else, and will still make fun of you or disturb you sometimes"): speech while your face is turned to the camera is
       talking to the camera; speech while you look away (or nobody is found) is talking to someone else */
    function facing(a) { return !!(a && !a.none && Math.abs(a.yaw || 0) < 0.45); }
    function heardKind(a, speaking) { return speaking ? (facing(a) ? 'camera' : 'other') : ''; }
    function pick(w, rnd, not) { let s = 0; const ks = Object.keys(w).filter(k => k !== not && w[k] > 0); ks.forEach(k => { s += w[k]; }); let x = rnd() * s; for (const k of ks) { x -= w[k]; if (x <= 0) return k; } return ks[ks.length - 1] || 'perch'; }
    const DUR = { nudge: [1.6, 2.6], peek: [2, 3], fly: [0.9, 1.3], away: [2, 5], back: [1.1, 1.5], hold: [2.5, 4], beg: [1.8, 2.8], show: [2.4, 3.2], sleep: [6, 11], tidy: [2.6, 3.4], circle: [2.6, 3.6] };
    /* her behaviour: a small state machine. Every tick returns { x, y, size, lean, pulse, speed, sleep, item, act, hidden, look } */
    function brain(p, rnd) {
        rnd = rnd || Math.random;
        const S = { act: 'perch', t: 0, d: 3, x: null, y: null, vx: 0, vy: 0, item: '', hold: 0, edge: 1, n: 0, last: '', listen: 0, cool: 0, teased: 0, clk: 0 };
        const span = k => { const r = DUR[k]; return (r[0] + rnd() * (r[1] - r[0])) * p.len; };
        function restFor() { return (1.5 + rnd() * 3) * p.rest / Math.sqrt(p.pace); }
        S.d = 1.2 + rnd() * 2;   /* the first thing comes soon, so a short video shows her */
        function next(ctx) {
            if (S.act === 'fly') { S.act = 'away'; S.t = 0; S.d = span('away'); return; }
            if (S.act === 'away') { S.act = 'back'; S.t = 0; S.d = span('back'); S.item = p.items[Math.floor(rnd() * Math.min(p.items.length, 4))] || 'pearl'; return; }
            if (S.act === 'back') { S.act = 'hold'; S.t = 0; S.d = span('hold'); return; }
            if (S.act !== 'perch') { S.act = 'perch'; S.t = 0; S.d = restFor(); S.item = ''; return; }
            const w = Object.assign({}, p.w); delete w.perch;
            if (ctx.a && ctx.a.none) { w.nudge = 0; w.beg *= 0.5; }   /* nobody in the picture: nothing to nudge */
            if (ctx.close) { w.circle = 0; w.tidy = 0; w.nudge *= 0.4; }   /* a close selfie: no room to fly round your head */
            const a = pick(w, rnd, S.last);
            S.last = a; S.act = a; S.t = 0; S.d = span(a); S.n++;
            if (a === 'fly') S.edge = (ctx.a && ctx.a.sh.x > ctx.w / 2) ? 1 : -1;
            if (a !== 'show' && a !== 'tidy') S.item = '';
        }
        function target(ctx) {
            const A = ctx.a, r = A.face.r, f = A.face, sh = A.sh, k = S.d > 0 ? clamp(S.t / S.d, 0, 1) : 1, t = S.t, size0 = sizeFor(r, ctx.view ? ctx.view.x1 - ctx.view.x0 : 0);   /* about a third of the face: small enough to sit on a shoulder, big enough to see */
            const perch = { x: sh.x, y: sh.y - size0 * 0.55 + Math.sin(t * 2.2) * r * 0.03, size: size0, lean: -A.tilt * 0.5, speed: 0, sleep: 0 };
            switch (S.act) {
                case 'nudge': { const s = A.side, bump = Math.max(0, Math.sin(t * 7)) * r * 0.12; return { x: f.x + s * (r * 1.15 - bump), y: f.y + r * 0.35, size: size0 * 0.95, lean: -s * 0.5, speed: 0.2, look: 1 }; }
                case 'peek': { const e = Math.sin(Math.PI * k); return { x: lerp(sh.x, f.x + A.side * r * 1.35, e), y: lerp(sh.y - size0 * 0.55, f.y + r * 0.2, e), size: size0 * (1 + 0.8 * e), lean: -A.side * 0.25 * e, speed: 0.1, look: 1 }; }   /* close to the lens, beside your face, never on it */
                case 'fly': { const ex = S.edge > 0 ? ctx.w + size0 * 2.5 : -size0 * 2.5; return { x: lerp(sh.x, ex, k * k), y: lerp(sh.y, -size0 * 1.5, k), size: size0, speed: 1 }; }
                case 'away': return { x: S.edge > 0 ? ctx.w + size0 * 3 : -size0 * 3, y: -size0 * 2, size: size0, speed: 0, hidden: true };
                case 'back': { const sx = S.edge > 0 ? ctx.w + size0 * 2.5 : -size0 * 2.5, e = 1 - Math.pow(1 - k, 2); return { x: lerp(sx, sh.x, e), y: lerp(-size0 * 1.2, sh.y - size0 * 0.55, e), size: size0, speed: 1 - k * 0.7 }; }
                case 'hold': { const e = Math.sin(Math.PI * clamp(k * 1.2, 0, 1)); return { x: lerp(sh.x, f.x + A.side * r * 1.3, e * 0.8), y: lerp(sh.y - size0 * 0.55, f.y + r * 0.6, e * 0.8), size: size0 * (1 + 0.25 * e), speed: 0.15, look: 1 }; }
                case 'beg': { const hop = Math.abs(Math.sin(t * 6.5)) * r * 0.45; return { x: f.x + A.side * r * 1.25, y: f.y + r * 0.2 - hop, size: size0, speed: 0.35, look: 1 }; }
                case 'show': { const e = Math.sin(Math.PI * k); return { x: f.x + A.side * r * 0.6 + Math.sin(t * 3) * r * 0.25, y: lerp(sh.y - size0 * 0.55, f.y - r * 2.1, e), size: size0 * (1 + 0.45 * e), lean: Math.sin(t * 5) * 0.35, speed: 0.3, spin: 1 }; }
                case 'sleep': return Object.assign(perch, { sleep: clamp(S.t / 1.2, 0, 1) * clamp((S.d - S.t) / 0.8, 0, 1), y: sh.y - size0 * 0.45 });
                case 'tidy': case 'circle': { const rr = r * (S.act === 'tidy' ? 1.55 : 1.85), a = k * Math.PI * 2 * (S.act === 'circle' ? 1.5 : 1) - Math.PI / 2; return { x: f.x + Math.cos(a) * rr, y: f.y + Math.sin(a) * rr * 0.8, size: size0 * 0.9, lean: -Math.cos(a) * 0.4, speed: 0.6 }; }
                default: return perch;
            }
        }
        /* never on your face (the subject stays fully in view) and never cut off by the screen's edges: the point is pushed out of the
           face's oval sideways, then into the part of the picture the screen shows (ctx.view, after the page's cover crop) */
        function keep(g, ctx, faceOnly) {
            if (g.hidden || (!faceOnly && (S.act === 'fly' || S.act === 'back'))) return g;
            /* the face's oval: hair above, the chin closer below (9 Dec 2026: in a close selfie the old round oval left her no place but
               above the head; the jaw is narrower, so the corner by your chin, on your shoulder, is free) */
            const A = ctx.a, f = A.face, rx = f.r * 1.1 + g.size * 0.45, ryUp = f.r * 1.45 + g.size * 0.45, ryDn = f.r * 1.05 + g.size * 0.3;
            const inside = (x, y) => { const ry = y >= f.y ? ryDn : ryUp; return Math.hypot((x - f.x) / rx, (y - f.y) / ry) < 1; };
            const ry = g.y >= f.y ? ryDn : ryUp, dx = (g.x - f.x) / rx, dy = (g.y - f.y) / ry;
            const v = ctx.view || { x0: 0, x1: ctx.w, y0: 0, y1: ctx.h }, m = g.size * 0.6;
            if (!A.none && inside(g.x, g.y)) {
                const side = Math.abs(dx) > 0.05 ? Math.sign(dx) : A.side, nx = f.x + side * rx * Math.sqrt(Math.max(0, 1 - dy * dy));
                const cx = side > 0 ? v.x1 - m : v.x0 + m, cy = v.y1 - m * 0.8, ox = side > 0 ? v.x0 + m : v.x1 - m;
                if (nx - m >= v.x0 && nx + m <= v.x1) g.x = nx;
                else if (f.y + ryDn + m <= v.y1) g.y = f.y + ryDn;      /* a close selfie: no room beside your face, so under your chin */
                else if (!inside(cx, cy)) { g.x = cx; g.y = cy; }       /* else low in the corner on her side: your shoulder */
                else if (!inside(ox, cy)) { g.x = ox; g.y = cy; }       /* or the other corner */
                else if (f.y - ryUp - m >= v.y0) g.y = f.y - ryUp;      /* or above your head, when there is room there */
                else { g.x = cx; g.y = cy; }                             /* your face fills the picture: low in the corner on her side, where
                                                                            your shoulder is, never on your eyes or forehead */
            }
            if (!faceOnly) { g.x = clamp(g.x, v.x0 + m, v.x1 - m); g.y = clamp(g.y, v.y0 + m * 1.1, v.y1 - m * 0.8); }
            return g;
        }
        function tick(dt, ctx) {
            dt = clamp(+dt || 0, 0, 0.1); const A = ctx.a || fallback(ctx.w, ctx.h), v0 = ctx.view || { x0: 0, x1: ctx.w };
            ctx = Object.assign({}, ctx, { a: A, close: !A.none && A.face.r * 2.2 > (v0.x1 - v0.x0) * 0.55 });
            if (ctx.reduce) { S.act = 'perch'; S.item = ''; }
            else {
                S.clk += dt; S.listen = Math.max(0, S.listen - dt); S.cool = Math.max(0, S.cool - dt);
                /* you talk to the camera: she sits and listens (no flying off, no tricks) until you stop */
                S.t += dt * (S.act === 'perch' ? (S.listen > 0 ? 0 : 1) : p.pace); if (S.t >= S.d) next(ctx);
            }
            const g = keep(target(ctx), ctx);
            if (S.listen > 0 && S.act === 'perch' && !ctx.reduce) { g.lean = -(ctx.a.side || 1) * 0.35 + Math.sin(S.clk * 3) * 0.08; g.look = 1; }   /* turned to you, a small nod */
            if (S.x == null) { S.x = g.x; S.y = g.y; }
            /* she swims to the point (a spring), quicker when flying, a calm follow when sitting */
            const stiff = ctx.reduce ? 6 : S.act === 'perch' || S.act === 'sleep' ? 10 : 7, damp = 2 * Math.sqrt(stiff) * 0.9;
            S.vx += ((g.x - S.x) * stiff - S.vx * damp) * dt; S.vy += ((g.y - S.y) * stiff - S.vy * damp) * dt;
            S.x += S.vx * dt; S.y += S.vy * dt;
            if (S.act === 'away') { S.x = g.x; S.y = g.y; S.vx = S.vy = 0; }
            else { const k2 = S.act === 'fly' ? { x: S.x, y: S.y } : keep({ x: S.x, y: S.y, size: g.size }, ctx, true); if (k2.x !== S.x || k2.y !== S.y) { S.x = lerp(S.x, k2.x, 0.5); S.y = lerp(S.y, k2.y, 0.5); } }   /* on the way too: never across your face */
            if (S.act !== 'fly' && S.act !== 'away' && S.act !== 'back' && !g.hidden) {   /* a spring's overshoot never pushes her past the screen's edge */
                const v = ctx.view || { x0: 0, x1: ctx.w, y0: 0, y1: ctx.h }, m = g.size * 0.6;
                if (v.x1 - v.x0 > m * 2) S.x = clamp(S.x, v.x0 + m, v.x1 - m);
                if (v.y1 - v.y0 > m * 2) S.y = clamp(S.y, v.y0 + m * 1.1, v.y1 - m * 0.8);
            }
            const sp = Math.hypot(S.vx, S.vy) / Math.max(1, A.face.r * 4);
            const lean = g.lean != null ? g.lean : clamp(S.vx / Math.max(1, A.face.r * 6), -0.9, 0.9);
            return { x: S.x, y: S.y, size: g.size, lean, out: S.x >= A.face.x ? 1 : -1, pulse: 0, speed: clamp(Math.max(g.speed || 0, sp), 0, 1), sleep: g.sleep || 0, item: S.act === 'hold' || S.act === 'back' || S.act === 'show' ? (S.item || (S.act === 'show' ? p.items[0] : '')) : '', act: S.act, hidden: !!g.hidden, look: g.look || 0, spin: g.spin || 0 };
        }
        /* what she heard: 'camera' = she listens; 'other' = now and then she teases (hops, nudges, peeks), at most every 8 s */
        function hear(kind) {
            if (kind === 'camera') { S.listen = 2.5; if (S.act === 'fly' || S.act === 'beg' || S.act === 'circle') { S.act = 'perch'; S.t = 0; S.d = 2; } return 'listen'; }
            if (kind !== 'other' || S.cool > 0 || S.act === 'away' || S.act === 'fly' || S.act === 'back') return '';
            S.cool = 8;
            const tease = p.element === 'fire' || p.element === 'air' ? 0.75 : 0.5;
            if (rnd() > tease) return '';
            const w = { beg: p.w.beg + 1, nudge: p.w.nudge, peek: p.w.peek };
            const a = pick(w, rnd); S.act = a; S.t = 0; S.d = span(a); S.teased++; return a;
        }
        return { tick, hear, state: () => Object.assign({}, S), force(a) { if (ACTS.indexOf(a) >= 0 || a === 'perch') { S.act = a; S.t = 0; S.d = a === 'perch' ? 2 : span(a === 'fly' ? 'fly' : a); } } };
    }
    /* the sign from a birthday (YYYY-MM-DD), the same edges as companion-birth-core (the Studio page loads neither) */
    const EDGES = [['capricorn', 1, 19], ['aquarius', 2, 18], ['pisces', 3, 20], ['aries', 4, 19], ['taurus', 5, 20], ['gemini', 6, 20], ['cancer', 7, 22], ['leo', 8, 22], ['virgo', 9, 22], ['libra', 10, 22], ['scorpio', 11, 21], ['sagittarius', 12, 21], ['capricorn', 13, 0]];
    function signOf(b) { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(b || '')); if (!m) return ''; const mo = +m[2], d = +m[3]; if (mo < 1 || mo > 12 || d < 1 || d > 31) return ''; return d <= EDGES[mo - 1][2] ? EDGES[mo - 1][0] : EDGES[mo][0]; }
    /* her form from XP when the level table is not loaded (forms arrive at levels 5, 10, 15, 20, 25: world-home-core STAGES) */
    const FORM_XP = [1500, 14000, 33500, 58000, 87500];
    function formOfXp(xp) { xp = +xp || 0; let f = 0; FORM_XP.forEach(x => { if (xp >= x) f++; }); return f; }
    const core = { facing, heardKind, SIGNS, signOf, formOfXp, FORM_XP, ELEMENT, MODALITY, ACTS, ITEMS, GLYPH, SIGN_NAME, signKey, persona, careOf, anchors, anchorsFace, sizeFor, crops, camAsk, zoomOut, dualOK, fallback, smooth, brain, energy, pick };
    if (typeof module === 'object' && module.exports) module.exports = core;
    if (root) root.LowiCompanionCamCore = core;
})(typeof window === 'object' ? window : null);
