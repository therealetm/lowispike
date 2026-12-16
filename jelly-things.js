/* LOWiSPIKE jelly-things (10 Dec 2026, Emmanuel, on a small creator's channel he sent: a little character alone in an empty world,
   played over 3 million times in two weeks: "I want to recreate this channel but in our game, because what this channel doesn't
   have is the game ... an app that also basically is a content machine by simply being open.")

   What that channel does right is one rule: the creature gets ONE new thing, and the episode is her finding out what it is, with you.
   Her first thing is a pearl of light in her water (DECISIONS.md "Her things"):
   - the first time she is free at Home it sinks in from above. She notices it ("!"), swims over, asks what it is, nudges it, is
     startled that it moves ("!?") and says so: alien while she is small, a short sentence once she can speak (jelly-talk.js);
   - left alone she plays with it now and then: she nudges it, chases it, or carries it somewhere else. The longer nobody touches the
     screen the longer her breaks get, so a phone left open on the table stays calm;
   - you: one finger on the pearl flicks it away, she fetches it and brings it back to where it was. Key P does the same.
   Her second thing is a music shell (DECISIONS.md "a new thing on a healthy day"): it comes on a later day when something healthy
   was done, lies on the floor and rings the next note of a small tune when she touches it or you tap it.
   What you say to her (jelly-talk.js, "Say something") she does here too: every thing she understands is a small scene of its own
   (ACT below): she comes close, swims far, up, down, left or right, dances, sings, takes a nap, brings the pearl, dives into the stream.
   It is drawn in the world itself (a sprite in her scene, tinted like her), so a screen recording shows it. It fades with the menu,
   like her crumbs. At night she sleeps and so does the game, until you touch the pearl.
   No reward, no XP (taps never pay: AGENTS.md), no words but hers, nothing leaves the phone: lowi.things.v1 only remembers that
   she has met it. Without the 3D world (reduced motion, no WebGL, Save-Data, Calm) nothing here runs.
   Pure helpers at the top are tested in tests/jelly-things.test.cjs. */
(function () {
    'use strict';
    const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
    const KEY = 'lowi.things.v1', IDS = ['pearl', 'shell'];
    /* the pearl in her water's own measure (half screen heights and seconds; y up, z into the picture) */
    /* CROWN: while she carries it, its middle this many of its radii above the top of her outline (crown() below; a little more than
       one, as her bell stretches a little while she swims); HELD: it is this much bigger then, and lit (litTex), so you see she has it */
    const P = { R: 0.05, REST_Y: -0.46, FLOOR: -0.68, TOP: 0.62, PAD: 0.1, Z: [-0.25, 0.7], Z_HOME: 0.12, DRAG: 1.15, SINK: 0.14, LIFT: 1.6, BOUNCE: 0.45, BUMP_GAP: 0.5, FLICK: 0.95, HIT_PX: 30, OUT_S: 4, HOME_IN: 0.08, GLOW: 2.3, SEEN: 0.82, FADE: 0.86, CROWN: 1.3, HELD: 1.2,
        /* round 2, second pass: SHOW: she holds it on her head at least this long (s of her clock); LOOP: the small loop she swims with it
           ([across, up and down], half screen heights); FLOAT: let go, it floats this long before it sinks; BACK: how far she backs off */
        SHOW: 4.4, LOOP: [0.08, 0.05], FLOAT: 3.2, BACK: 0.22 };
    /* her scenes: the first one FIRST s after she is free, then one every GAP s; the breaks grow by one length every CALM_S seconds
       nobody touches the screen, up to CALM_MAX; FETCH s after your flick she goes for it; a touch holds her next scene back TOUCH s */
    const T = { FIRST: [3.5, 6], GAP: [36, 68], CALM_S: 150, CALM_MAX: 3, FETCH: 0.45, TOUCH: 2.5 };
    /* her second thing, a music shell (DECISIONS.md "a new thing on a healthy day"): it lies on the floor of her water, left of the
       middle, and rings one note of a small tune each time she nudges it or you tap it. R: its size, Y/Z: where it lies, X: how far
       left (of half the screen's width), GAP: seconds between two notes of hers, FALL: how fast it sinks in, AFTER: seconds after
       your last tap until she answers your playing (from YOURS taps on) */
    const SH = { R: 0.085, Y: -0.5, Z: 0.16, X: 0.56, HIT_PX: 34, GAP: 0.42, FALL: 0.75, GLOW: 1.7, AFTER: 1.3, YOURS: 3 };
    /* 13 Dec 2026 (Emmanuel: "Und warum ist er eine Muschel? ... Mach die Muschel weg. Die macht auch gar keinen Sinn."): the shell is
       never shown at Home. Its code and what is kept about it (lowi.things.v1 got/met.shell) stay, harmless: it is not one of her
       things in the water, it never comes, no scene of hers uses it, "sing" is her own voice. true brings it all back. */
    const SHELL_AT_HOME = false;
    /* small tunes on the five-note ladder (jelly-voice.js step): she plays one from start to end, your taps walk through one too */
    const TUNES = [[0, 2, 4, 2, 0], [0, 1, 2, 4, 2], [4, 2, 1, 0], [0, 2, 4, 5, 4, 2], [2, 2, 4, 2, 0], [0, 4, 2, 5, 4], [5, 4, 2, 1, 2, 0]];
    /* the note after `i` notes of tune `t` (both wrap) */
    function noteOf(t, i) { const tune = TUNES[((t | 0) % TUNES.length + TUNES.length) % TUNES.length]; return tune[((i | 0) % tune.length + tune.length) % tune.length]; }
    /* where the shell lies for a screen `asp` wide (in half heights) */
    function shellSpot(asp) { return [-clamp((+asp || 0.46) * SH.X, 0.1, 0.34), SH.Y, SH.Z]; }
    /* she touches the shell with her bell: true once per GAP while her head is on it (it does not move) */
    function touch(o, her, now) {
        if (now - (o.bumpAt == null ? -9 : o.bumpAt) < SH.GAP) return false;
        const hd = head(her); if (Math.hypot(o.p[0] - hd[0], o.p[1] - hd[1]) > her.tall * 0.2 + SH.R || Math.abs(o.p[2] - her.p[2]) > 0.5) return false;
        o.bumpAt = now; return true;
    }
    /* which new thing may come into her water now: the pearl first; the shell on a later day than the pearl, once she knows the
       pearl, on a day you did something healthy (the day's sun has at least one point). '' = nothing new today */
    function due(st, day, healthy) {
        if (!st || !st.got || !st.got.pearl) return 'pearl';
        if (!st.got.shell && st.met && st.met.pearl > 0 && healthy && DAY.test(day || '') && day > st.got.pearl) return 'shell';
        return '';
    }
    const span = (r, rnd) => r[0] + (rnd || Math.random)() * (r[1] - r[0]);
    const DAY = /^\d{4}-\d{2}-\d{2}$/;
    /* what is kept: { v, got: { pearl: 'YYYY-MM-DD' } (the day it came), met: { pearl: 1 } (she has found it), n: { pearl: 12 } (times fetched) } */
    function parse(raw) {
        let o = null; try { o = typeof raw === 'string' ? JSON.parse(raw || 'null') : raw; } catch (e) { o = null; }
        const out = { v: 1, got: {}, met: {}, n: {} };
        if (!o || typeof o !== 'object') return out;
        for (const id of IDS) {
            if (o.got && typeof o.got[id] === 'string' && DAY.test(o.got[id])) out.got[id] = o.got[id];
            if (o.met && o.met[id] > 0) out.met[id] = 1;
            if (o.n && o.n[id] > 0 && isFinite(o.n[id])) out.n[id] = Math.min(1e6, Math.floor(o.n[id]));
        }
        return out;
    }
    /* one step of the pearl. o: { p, v, held, out }; e: { asp (the screen's width in half heights), inView }.
       The water slows it, it sinks slowly to where it rests and is lifted back when pushed under; the edges of the picture send it
       back softly while it is in view. Out of view (you looked away) it waits OUT_S seconds and then drifts back in from that side. */
    function stepPearl(o, dt, e) {
        dt = clamp(+dt || 0, 0, 0.05); if (o.held) { o.v[0] = o.v[1] = o.v[2] = 0; o.out = 0; return o; }
        /* round 2, 15 Dec 2026 (the simulated owner's review: "she just hangs there while her pearl rolls away"): e.range (jelly-home.js pearlRange) is where
           her head can reach; the pearl's walls, floor and resting height stay inside it, so it never goes where she cannot follow */
        const W0 = wallsOf(e && e.range, e && e.asp), REST = W0.rest, FLOOR = W0.floor, TOP = W0.top;
        const x0 = o.p[0], y0 = o.p[1], k = Math.exp(-dt * P.DRAG); o.v[0] *= k; o.v[1] *= k; o.v[2] *= k;
        o.v[1] += (o.p[1] > REST ? (o.float > 0 ? 0 : -P.SINK) : (REST - o.p[1]) * P.LIFT) * dt; if (o.float > 0) o.float = Math.max(0, o.float - dt);   /* round 2, second pass: let go from her head it floats a moment (letGo float) */
        /* round 2, second pass: let go from her head at the top of her room it is above where she reaches (TOP); once it has floated, the
           water brings it back down within her reach as fast as it lifts it from below (sinking on its own she waited seconds under it) */
        if (!(o.float > 0) && o.p[1] > TOP) o.v[1] -= (o.p[1] - TOP) * P.LIFT * dt;
        o.p[0] += o.v[0] * dt; o.p[1] += o.v[1] * dt; o.p[2] += o.v[2] * dt;
        o.p[2] += (P.Z_HOME - o.p[2]) * Math.min(1, dt * 0.3);
        o.p[2] = clamp(o.p[2], P.Z[0], P.Z[1]);
        const mx = W0.mx;
        /* 10 Dec 2026 (Emmanuel: "That bubble is stuck on the screen ... when I change the direction ... it's not stuck in the world"):
           anchored (e.anchored: it keeps its place in the world while you look round), out of view it simply stays where it is, and
           the edges of the picture only send it back when its own push takes it there, never when the view turns past it */
        if (e && e.anchored) {
            if (e.inView === false) { o.out = (o.out || 0) + dt; return o; }
            o.out = 0;
            /* round 2: its own push never takes it further past a wall, also when it already lay a hair beyond one (a wall it
               touched, carried there by the view): before, only a step across a wall bounced, and from just past it a flick rolled it
               off the screen where she could not follow */
            if (Math.abs(o.p[0]) > mx && Math.abs(o.p[0]) > Math.abs(x0)) { const sx = Math.sign(o.p[0]); o.p[0] = sx * Math.max(mx, Math.abs(x0)); o.v[0] = -sx * Math.abs(o.v[0]) * P.BOUNCE; }
            if (o.p[1] > TOP && o.p[1] > y0) { o.p[1] = Math.max(TOP, y0); o.v[1] = -Math.abs(o.v[1]) * P.BOUNCE; } else if (o.p[1] < FLOOR && o.p[1] < y0) { o.p[1] = Math.min(FLOOR, y0); o.v[1] = Math.abs(o.v[1]) * P.BOUNCE; }
            return o;
        }
        if (e && e.inView === false) {
            o.out = (o.out || 0) + dt;
            if (o.out > P.OUT_S) { const to = (o.p[0] < 0 ? -1 : 1) * (mx - 0.06); o.p[0] += (to - o.p[0]) * Math.min(1, dt * 0.9); o.p[1] += (clamp(o.p[1], REST, TOP) - o.p[1]) * Math.min(1, dt * 0.9); }
            return o;
        }
        o.out = 0;
        if (o.p[0] > mx) { o.p[0] = mx; o.v[0] = -Math.abs(o.v[0]) * P.BOUNCE; } else if (o.p[0] < -mx) { o.p[0] = -mx; o.v[0] = Math.abs(o.v[0]) * P.BOUNCE; }
        if (o.p[1] > TOP) { o.p[1] = TOP; o.v[1] = -Math.abs(o.v[1]) * P.BOUNCE; } else if (o.p[1] < FLOOR) { o.p[1] = FLOOR; o.v[1] = Math.abs(o.v[1]) * P.BOUNCE; }
        return o;
    }
    /* the pearl's walls: the picture's edges, inside the range her head reaches (r: { x, y0, y1 }, or none: the picture's) */
    function wallsOf(r, asp) {
        const mx0 = Math.max(0.08, (+asp || 0.46) - P.PAD), ok = r && isFinite(r.x) && isFinite(r.y0) && isFinite(r.y1) && r.y1 > r.y0;
        const mx = ok ? Math.max(0.06, Math.min(mx0, r.x)) : mx0, floor = ok ? clamp(r.y0, P.FLOOR, P.TOP - 0.1) : P.FLOOR, top = ok ? clamp(r.y1, floor + 0.1, P.TOP) : P.TOP;
        return { mx, floor, top, rest: clamp(P.REST_Y, floor + 0.02, top) };
    }
    /* round 2: a free pearl at rest never hangs on her outline: pts = her body's points on the screen (px), q = the pearl's middle (px),
       rr = its rim (px). -> { gap: px from its rim to her nearest point (negative: over her), dir: [x, y] the way out (unit, screen px) } */
    function gapTo(pts, q, rr) {
        let best = 1e9, bx = 0, by = 0;
        for (const p of pts || []) { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < best) { best = d; bx = p[0]; by = p[1]; } }
        if (best >= 1e9) return { gap: 1e9, dir: [0, 0] };
        const dx = q[0] - bx, dy = q[1] - by, l = Math.hypot(dx, dy);
        return { gap: best - rr, dir: l > 1e-6 ? [dx / l, dy / l] : [1, 0] };
    }
    /* her body against a thing: her bell's middle (a quarter of her height ahead of her centre) and how far it reaches */
    /* round 2: Home tells where her head is as drawn (her.head, her.hr: jelly-home.js herEnv); the old guess stays where it does not */
    function head(her) { if (her.head && isFinite(her.head[0])) return her.head; const k = her.tall * 0.25; return [her.p[0] + her.h[0] * k, her.p[1] + her.h[1] * k]; }
    function reach(her) { return her.hr > 0 ? her.hr + P.R : her.tall * 0.2 + P.R; }
    /* where it sat while she carried it until 15 Dec 2026: on the tip of her bell (now crown() below, on screen; tip is kept for her
       fallback where nothing better is known) */
    function tip(her) { const k = her.tall * 0.5 + P.R * 0.5; return [her.p[0] + her.h[0] * k, her.p[1] + her.h[1] * k, her.p[2] - 0.02]; }
    /* 15 Dec 2026 (the owner, on the first fix that drew it behind her: "when she carries her pearl home, you just don't see the pearl
       ... She's carrying air. She should hold it on top of her head where I can see it, just not over her face"): while she carries it,
       the pearl rides ON her crown, on the screen: its middle CROWN pearl radii above the top edge of her outline as drawn this frame
       (box: { t, l, r, ax }, ax = where her crown is across), so all of it shows above her, never over her eyes, blush or smile, at every
       turn of her heading, and for every form however tall or crowned. r: the pearl's rim radius on screen. -> { x, y } on screen */
    function crown(box, r) {
        const l = Math.min(box.l, box.r), rt = Math.max(box.l, box.r), x = isFinite(box.ax) ? clamp(box.ax, l, rt) : (l + rt) / 2;
        return { x, y: box.t - (r > 0 ? r : 0) * P.CROWN };
    }
    /* a part of her that circles round her and is not her body: cell-jelly-3d.js draws her little things on their orbit at her
       renderOrder + 0.96 and her sparkles at + 0.95 (her face at + 0.9, her body parts at + 0.00 .. + 0.3) */
    function circling(m) { const f = (+(m && m.renderOrder) || 0) % 1; return f > 0.945 && f < 0.999; }
    /* her outline where nothing better is known (no camera: the tests, a phone without the world): her middle and height on screen
       (Home's own measure, jelly-home.js px()), a little wider and taller than her body so the pearl stays above it */
    function outlineOf(c, h) { return { l: c[0] - h * 0.62, r: c[0] + h * 0.62, t: c[1] - h * 0.62, b: c[1] + h * 0.5, ax: c[0] }; }
    /* she swims into it: it is pushed along her way and away from her, harder the faster she is. now: seconds; false while she
       carries it, right after the last nudge, or when she is not touching it */
    function bump(o, her, now) {
        if (o.held || now - (o.bumpAt == null ? -9 : o.bumpAt) < P.BUMP_GAP) return false;
        const hd = head(her), dx = o.p[0] - hd[0], dy = o.p[1] - hd[1], d = Math.hypot(dx, dy);
        if (d > (her.hr > 0 ? her.hr * 0.85 : reach(her)) || Math.abs(o.p[2] - her.p[2]) > 0.5) return false;   /* round 2: her head as drawn: she nudges it with her head itself */
        const push = 0.22 + clamp(+her.speed || 0, 0, 1.2) * 0.9, nx = d > 1e-3 ? dx / d : 0, ny = d > 1e-3 ? dy / d : 1;
        o.v[0] += (her.h[0] * 0.55 + nx * 0.45) * push; o.v[1] += (her.h[1] * 0.55 + ny * 0.45) * push + 0.06; o.v[2] += her.h[2] * 0.12;
        o.bumpAt = now; return true;
    }
    /* your finger flicks it: away from where you touched it (off = the pearl's middle minus the touch), always a little upwards;
       a touch right on its middle sends it up to one side */
    function flick(o, off, rnd) {
        rnd = rnd || Math.random; let dx = off ? +off[0] || 0 : 0, dy = off ? +off[1] || 0 : 0; const d = Math.hypot(dx, dy);
        if (d < 0.012) { const a = (0.25 + rnd() * 0.5) * Math.PI; dx = Math.cos(a); dy = Math.sin(a); } else { dx /= d; dy /= d; }
        dy = Math.max(dy, -0.2) + 0.35; const l = Math.hypot(dx, dy) || 1;
        o.held = false; o.v[0] = dx / l * P.FLICK; o.v[1] = dy / l * P.FLICK; o.v[2] = (rnd() - 0.4) * 0.4; return o;
    }
    /* her next scene with it: the first one is always her finding it; after that never the same one twice in a row */
    /* garden: how many of your plants are in view (jelly-garden.js): with some, she now and then visits one of them */
    function nextScene(st, last, rnd, coming, garden) {
        if (!(st && st.met && st.met.pearl > 0)) return 'discover';
        if (coming === 'shell' || (st.got && st.got.shell && !(st.met.shell > 0))) return 'shell:find';
        const pool = ['nudge', 'chase', 'carry', 'nudge', 'chase'].concat(st.met.shell > 0 ? ['shell:tune', 'shell:tune', 'shell:duet'] : [], garden > 0 ? ['garden:visit', 'garden:visit'] : []).filter(s => s !== last);
        return pool[Math.min(pool.length - 1, Math.floor((rnd || Math.random)() * pool.length))];
    }
    function calm(alone) { return clamp(1 + (+alone > 0 ? +alone : 0) / T.CALM_S, 1, T.CALM_MAX); }
    /* seconds of free time until her next scene */
    function gap(alone, rnd) { return span(T.GAP, rnd) * calm(alone); }
    /* her sentences about it once she can speak (fixed, EN/DE/ES): no health talk, no guilt, no claims */
    const LINES = {
        en: { discover: ['What is that?', 'Oh! What is it?'], moves: ['It moves!', 'Why does it move?', 'Is it alive?'], nudge: ['Boop.', 'Roll, roll.', 'My pearl.', 'Come back!'], chase: ['Catch it!', 'Wheee!', 'Faster!', 'Got you!'], carry: ['Mine.', 'It stays here.', 'Careful...'], fetch: ['Again?', 'Here!', 'For you.', 'Throw it again!'], shellFind: ['What is that?', 'A shell?'], sings: ['It sings!', 'It makes sounds!', 'Did you hear that?'], tune: ['La la la!', 'My song.', 'Listen!', 'Music!'], duet: ['Together!', 'La!', 'Sing with me!'],
            seed: ['A seed!', 'What will it be?'], grew: ['It grew!', 'Look, it got bigger!'], visit: ['Pretty.', 'It glows!', 'My garden.'], mix: ['Watch this!', 'A new colour!', 'Stir, stir!'] },
        de: { discover: ['Was ist das?', 'Oh! Was ist das?'], moves: ['Es bewegt sich!', 'Warum bewegt es sich?', 'Lebt es?'], nudge: ['Stups.', 'Roll, roll.', 'Meine Perle.', 'Komm zurück!'], chase: ['Fang sie!', 'Hui!', 'Schneller!', 'Hab dich!'], carry: ['Meins.', 'Die bleibt hier.', 'Vorsichtig...'], fetch: ['Nochmal?', 'Hier!', 'Für dich.', 'Wirf nochmal!'], shellFind: ['Was ist das?', 'Eine Muschel?'], sings: ['Sie singt!', 'Sie macht Töne!', 'Hast du das gehört?'], tune: ['La la la!', 'Mein Lied.', 'Hör mal!', 'Musik!'], duet: ['Zusammen!', 'La!', 'Sing mit mir!'],
            seed: ['Ein Samen!', 'Was wird das wohl?'], grew: ['Es ist gewachsen!', 'Schau, es ist größer!'], visit: ['Hübsch.', 'Es leuchtet!', 'Mein Garten.'], mix: ['Schau mal!', 'Eine neue Farbe!', 'Rühren, rühren!'] },
        es: { discover: ['¿Qué es eso?', '¡Oh! ¿Qué es?'], moves: ['¡Se mueve!', '¿Por qué se mueve?', '¿Está viva?'], nudge: ['Toc.', 'Rueda, rueda.', 'Mi perla.', '¡Vuelve!'], chase: ['¡Atrápala!', '¡Yupi!', '¡Más rápido!', '¡Te tengo!'], carry: ['Mía.', 'Se queda aquí.', 'Con cuidado...'], fetch: ['¿Otra vez?', '¡Aquí!', 'Para ti.', '¡Tírala otra vez!'], shellFind: ['¿Qué es eso?', '¿Una concha?'], sings: ['¡Canta!', '¡Hace sonidos!', '¿Lo has oído?'], tune: ['¡La la la!', 'Mi canción.', '¡Escucha!', '¡Música!'], duet: ['¡Juntos!', '¡La!', '¡Canta conmigo!'],
            seed: ['¡Una semilla!', '¿Qué será?'], grew: ['¡Ha crecido!', '¡Mira, está más grande!'], visit: ['Bonito.', '¡Brilla!', 'Mi jardín.'], mix: ['¡Mira esto!', '¡Un color nuevo!', '¡A remover!'] }
    };
    const KINDS = Object.keys(LINES.en);
    /* what she says. o: { skill (jelly-talk: 0 alien .. 3 sentences), lang, rnd, recent (lines she just said), alien (jelly-talk's
       word maker) }. Small she speaks alien, with the feeling in the mark at the end; grown she says a short sentence */
    function lineFor(kind, o) {
        o = o || {}; const rnd = o.rnd || Math.random, L = LINES[o.lang] || LINES.en, list = L[kind] || [];
        if ((o.skill | 0) < 2 || !list.length) {
            const al = typeof o.alien === 'function' ? o.alien : () => 'bo', up = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : s, a = up(al(rnd)), b = al(rnd, 1);
            return kind === 'discover' || kind === 'shellFind' || kind === 'seed' ? a + '?' : kind === 'moves' || kind === 'sings' ? a + ' ' + b + '!?' : kind === 'fetch' || kind === 'duet' ? a + '!' : kind === 'chase' || kind === 'tune' || kind === 'grew' ? a + ' ' + b + '!' : a + '.';
        }
        const fresh = list.filter(t => (o.recent || []).indexOf(t) < 0), from = fresh.length ? fresh : list;
        return from[Math.min(from.length - 1, Math.floor(rnd() * from.length))];
    }
    /* 10 Dec 2026: her pearl keeps its place in his home while you look round. Home's picture is his panorama seen from one eye
       (home-stream.js view(): yaw, pitch, tanX, tanY), so a place in it is a point seen from that eye: toHome turns a spot in her water
       (x, y in half screen heights, z her depth, as Home looks now) into that point, fromHome turns it back for how Home looks now
       (null when it is behind you). The same view both ways gives the same spot back. */
    function basis(v) { const cy = Math.cos(v.yaw), sy = Math.sin(v.yaw), cp = Math.cos(v.pitch), sp = Math.sin(v.pitch); return { F: [sy * cp, sp, -cy * cp], R: [cy, 0, sy], U: [-sy * sp, cp, cy * sp] }; }
    function toHome(p, v, asp) {
        const b = basis(v), d = 6 * (1 + 0.35 * p[2]), a = p[0] / (asp || 0.46) * v.tanX, c = p[1] * v.tanY;
        return [0, 1, 2].map(i => (b.F[i] + b.R[i] * a + b.U[i] * c) * d);
    }
    function fromHome(q, v, asp) {
        const b = basis(v), dot = w => q[0] * w[0] + q[1] * w[1] + q[2] * w[2], z = dot(b.F); if (!(z > 0.05)) return null;
        return [dot(b.R) / z / v.tanX * (asp || 0.46), dot(b.U) / z / v.tanY, (z / 6 - 1) / 0.35];
    }
    /* 15 Dec 2026 (the owner's screenshots: a big glass bubble sat on her tentacles; AGENTS.md "nothing may cover the main subject"): her
       things are drawn BEHIND her, always. Her body draws at 70 (jelly-home.js); her pearl and her shell draw at BEHIND, so wherever
       one floats free (in front of her in the water too) it passes behind her, seen softly through her glass, and never covers her.
       Until then a thing nearer to you than her drew at 71, over her. While she carries the pearl it rides on her crown (crown()),
       outside her outline, so it is seen whole and still covers nothing of her. */
    const BEHIND = 69;
    const core = { wallsOf, gapTo, KEY, IDS, P, T, SH, BEHIND, TUNES, LINES, KINDS, parse, stepPearl, toHome, fromHome, head, reach, tip, crown, outlineOf, circling, bump, flick, nextScene, calm, gap, lineFor, noteOf, shellSpot, touch, due, SHELL_AT_HOME, pearlGone, homeIn };
    if (typeof module === 'object' && module.exports) { module.exports = core; return; }

    /* ---------- in her aquarium ---------- */
    const W = window, D = document, H = D.documentElement;
    if (W.LowiJellyThings) return;
    const LS = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } } };
    const lang = () => { try { return (W.LowiLang.get() || 'en').slice(0, 2); } catch (e) { return (H.lang || 'en').slice(0, 2); } };
    const J = () => W.LowiJellyHome, TK = () => W.LowiJellyTalk;
    const tourOn = () => { try { return !!(W.LowiTutorial && W.LowiTutorial.isOn && W.LowiTutorial.isOn()); } catch (e) { return false; } };
    const busy = () => H.classList.contains('lr-on') || H.classList.contains('lr-wait') || !!D.querySelector('.r2-ov, #sheetwrap.on, #lwRide:not([hidden]), #jtForm, #jgPage');
    const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
    const S = { st: parse(LS.get(KEY)), scene: null, last: '', freeT: 0, nextIn: span(T.FIRST), alone: 0, now: 0, fetchIn: 0, fetchTo: null, env: null, recent: [], actIn: 0, actName: '', line: '', acts: 0, dueT: 0, coming: '', yours: 0, yoursIn: 0, heardIn: 0, heldT: 0, box: null };
    const save = () => LS.set(KEY, JSON.stringify(S.st));
    /* something healthy was done today: the day's sun (sun-meter.js: meals, water, moves, scans) has at least one point */
    const healthy = () => { try { const v = W.LowiSun && W.LowiSun.live && W.LowiSun.live(); return !!(v && v.raw > 0); } catch (e) { return false; } };
    const snd = k => { try { const j = J(), st = j && j.state && j.state(); W.LowiJellyVoice && W.LowiJellyVoice.play(k, { form: st ? st.form : 0 }); } catch (e) { } };

    /* the pearl's picture: a glass bead in her own colours with a light inside, a clear edge and a soft glow round it (drawn once) */
    /* 10 Dec 2026 (Emmanuel: "it should hide better among the other bubbles ... it sticks out too much"): a thin glass bubble like
       the others in her water (clear in the middle, its rim and a soft light catching it), a little smaller and fainter than before */
    function pearlTex(T3) {
        const N = 256, c = D.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), m = N / 2, r = m / P.GLOW;
        let pal = null; try { const B = W.LowiBirthCompanion, b = B && B.get && B.get(); pal = W.LowiCellJelly.palette(b && !b.misty && b.sign || ''); } catch (e) { }   /* round 2: no birthday, no sign: a calm pearl */
        const A = pal && pal.a || [0.74, 0.62, 1], Bc = pal && pal.b || [0.5, 0.92, 0.86], Cc = pal && pal.c || [1, 0.62, 0.9], WH = [1, 1, 1];
        const mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
        const rgb = (v, a) => 'rgba(' + v.map(n => Math.round(clamp(n, 0, 1) * 255)).join(',') + ',' + a + ')';
        let g = x.createRadialGradient(m, m, r * 0.9, m, m, m); g.addColorStop(0, rgb(Bc, 0.16)); g.addColorStop(0.35, rgb(Bc, 0.05)); g.addColorStop(1, rgb(Bc, 0));
        x.fillStyle = g; x.fillRect(0, 0, N, N);
        g = x.createRadialGradient(m - r * 0.28, m - r * 0.34, r * 0.05, m, m, r);
        g.addColorStop(0, 'rgba(255,255,255,.62)'); g.addColorStop(0.16, rgb(mix(Cc, WH, 0.62), 0.34)); g.addColorStop(0.5, rgb(mix(A, WH, 0.2), 0.16)); g.addColorStop(0.84, rgb(mix(A, Bc, 0.35), 0.34)); g.addColorStop(1, rgb(mix(A, Bc, 0.5), 0.62));
        x.beginPath(); x.arc(m, m, r, 0, 6.2832); x.fillStyle = g; x.fill();
        x.save(); x.beginPath(); x.arc(m, m, r, 0, 6.2832); x.clip(); x.globalCompositeOperation = 'lighter';
        g = x.createRadialGradient(m + r * 0.34, m + r * 0.5, 0, m + r * 0.34, m + r * 0.5, r * 0.62); g.addColorStop(0, rgb(Bc, 0.45)); g.addColorStop(1, rgb(Bc, 0));
        x.fillStyle = g; x.fillRect(0, 0, N, N); x.restore();
        x.beginPath(); x.arc(m, m, r - 1, 0, 6.2832); x.lineWidth = 2; x.strokeStyle = 'rgba(255,255,255,.38)'; x.stroke();
        x.beginPath(); x.ellipse(m - r * 0.36, m - r * 0.42, r * 0.22, r * 0.13, -0.6, 0, 6.2832); x.fillStyle = 'rgba(255,255,255,.7)'; x.fill();
        x.beginPath(); x.arc(m - r * 0.08, m - r * 0.62, r * 0.05, 0, 6.2832); x.fillStyle = 'rgba(255,255,255,.8)'; x.fill();
        const t = new T3.CanvasTexture(c); if (T3.SRGBColorSpace && 'colorSpace' in t) t.colorSpace = T3.SRGBColorSpace; return t;
    }
    const pearl = { id: 'pearl', p: [(Math.random() * 2 - 1) * 0.18, P.REST_Y, P.Z_HOME], v: [0, 0, 0], held: false, here: S.st.met.pearl > 0, out: 0, bumps: 0, pop: 0, bumpAt: -9, noBump: false, sp: null, mat: null, tex: null, lit: null,
        tick, off, hit, tap };
    /* lit (15 Dec 2026): the same pearl while she carries it, its glass and light about twice as strong (the quiet picture laid twice)
       and a clearer rim, so it reads on her crown over a bright stream */
    function litTex() {
        const a = W.LowiWorld3D, T3 = a && a.THREE, src = pearl.tex && pearl.tex.image; if (!T3 || !src || !(src.width > 0)) return null;
        try {
            const N = src.width, c = D.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), m = N / 2, r = m / P.GLOW;
            x.drawImage(src, 0, 0); x.drawImage(src, 0, 0);
            x.beginPath(); x.arc(m, m, r - 1.5, 0, 6.2832); x.lineWidth = 3; x.strokeStyle = 'rgba(255,255,255,.55)'; x.stroke();
            const t = new T3.CanvasTexture(c); if (T3.SRGBColorSpace && 'colorSpace' in t) t.colorSpace = T3.SRGBColorSpace; return t;
        } catch (e) { return null; }
    }
    function make() {
        const a = W.LowiWorld3D, T3 = a && a.THREE; if (!T3 || !a.scene) return false;
        pearl.tex = pearlTex(T3); pearl.lit = null; pearl.mat = new T3.SpriteMaterial({ map: pearl.tex, transparent: true, depthWrite: false, depthTest: false, fog: false, opacity: 0 });
        pearl.sp = new T3.Sprite(pearl.mat); pearl.sp.name = 'aq-pearl'; pearl.sp.userData.lwKeep = true; pearl.sp.userData.calmKeep = true; pearl.sp.renderOrder = BEHIND; pearl.sp.frustumCulled = false; pearl.sp.visible = false;
        a.scene.add(pearl.sp); return true;
    }
    function off() { if (pearl.sp && pearl.sp.visible) pearl.sp.visible = false; if (pearl.mat) pearl.mat.opacity = 0; if (S.scene) stop(false); S.freeT = 0; }
    function hit(x, y, vw, toPx, farScale) {
        if (!pearl.here || !pearl.mat || pearl.mat.opacity < 0.5) return false;
        const q = toPx(pearl.p, vw), r = Math.max(P.HIT_PX, P.R * vw.r.height / 2 * farScale(pearl.p[2]) + 12);
        return Math.hypot(x - q[0], y - q[1]) <= r;
    }
    /* your finger on it: it shoots off at once, and she goes to bring it back to where it was */
    function tap(x, y, vw, fromPx) {
        const o = pearl, q = fromPx(x, y, vw), mx = Math.max(0.06, vw.asp - 0.16);
        if (S.scene) stop(false);
        S.fetchTo = [clamp(o.p[0], -mx, mx), clamp(o.p[1], -0.4, 0.3), clamp(o.p[2], -0.1, 0.3)];
        flick(o, [o.p[0] - q[0], o.p[1] - q[1]]); o.pop = 1; snd('flick');
        S.fetchIn = T.FETCH; S.alone = 0;
        try { J().awake(25); } catch (e) { }
    }
    function draw(dt, e) {
        /* round 2, second pass: let go, it keeps its light while it floats (o.float s), so you see where her pearl went; then it is a quiet glass bubble again */
        const o = pearl, lit = o.held || o.float > 0, want = o.here && !e.holo ? (lit ? 1 : P.FADE) : 0;   /* round 2: on her crown fully there */ o.mat.opacity += (want - o.mat.opacity) * Math.min(1, dt * 7); o.pop = Math.max(0, o.pop - dt * 4);
        const show = o.mat.opacity > 0.02; if (o.sp.visible !== show) o.sp.visible = show; if (!show) return;
        const bob = o.held ? 0 : Math.sin(S.now * 1.3) * 0.006, s = e.spot([o.p[0], o.p[1] + bob, o.p[2]], o.sp.position);
        o.sz = (o.sz || 1) + ((o.held ? P.HELD : 1) - (o.sz || 1)) * Math.min(1, dt * 5);   /* it grows onto her crown and shrinks back smoothly (it jumped) */
        const k = 2 * P.R * P.GLOW * P.SEEN * s.hh * e.farScale(o.p[2]) * (1 + 0.22 * o.pop) * o.sz;
        o.sp.scale.set(k, k, 1); o.sp.renderOrder = BEHIND;   /* always behind her (her body draws at 70): it never covers her */
        /* on her crown it is lit, so you see she has it; back in the water it is a quiet glass bubble among the others again */
        const map = lit ? (o.lit || (o.lit = litTex())) : o.tex; if (map && o.mat.map !== map) { o.mat.map = map; o.mat.needsUpdate = true; }
    }

    /* ---------- the music shell ---------- */
    /* its picture: a fan shell in her colours, ribs of light, a clear edge and a soft glow (drawn once) */
    function shellTex(T3) {
        const N = 256, c = D.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), m = N / 2, r = m / SH.GLOW, by = m + r * 0.62;
        let pal = null; try { const Bi = W.LowiBirthCompanion, b = Bi && Bi.get && Bi.get(); pal = W.LowiCellJelly.palette(b && b.sign || ''); } catch (e) { }
        const A = pal && pal.a || [0.74, 0.62, 1], Bc = pal && pal.b || [0.5, 0.92, 0.86], Cc = pal && pal.c || [1, 0.62, 0.9], WH = [1, 1, 1];
        const mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
        const rgb = (v, a) => 'rgba(' + v.map(n => Math.round(clamp(n, 0, 1) * 255)).join(',') + ',' + a + ')';
        let g = x.createRadialGradient(m, m, r * 0.5, m, m, m); g.addColorStop(0, rgb(Cc, 0.3)); g.addColorStop(0.5, rgb(Cc, 0.08)); g.addColorStop(1, rgb(Cc, 0));
        x.fillStyle = g; x.fillRect(0, 0, N, N);
        /* the fan: 7 lobes from a small hinge at the bottom */
        const fan = () => { x.beginPath(); x.moveTo(m - r * 0.2, by); const n = 7, a0 = Math.PI * 1.08, a1 = Math.PI * 1.92, R = r * 1.28;
            for (let i = 0; i < n; i++) { const p0 = a0 + (a1 - a0) * i / n, p1 = a0 + (a1 - a0) * (i + 1) / n, pm = (p0 + p1) / 2;
                if (i === 0) x.lineTo(m + Math.cos(p0) * R * 0.96, by + Math.sin(p0) * R * 0.96);
                x.quadraticCurveTo(m + Math.cos(pm) * R * 1.12, by + Math.sin(pm) * R * 1.12, m + Math.cos(p1) * R * 0.96, by + Math.sin(p1) * R * 0.96); }
            x.lineTo(m + r * 0.2, by); x.quadraticCurveTo(m, by + r * 0.16, m - r * 0.2, by); x.closePath(); };
        g = x.createRadialGradient(m, by, r * 0.1, m, by, r * 1.4);
        g.addColorStop(0, rgb(mix(Cc, WH, 0.75), 1)); g.addColorStop(0.45, rgb(mix(A, WH, 0.3), 1)); g.addColorStop(0.85, rgb(mix(A, Bc, 0.4), 1)); g.addColorStop(1, rgb(mix(Bc, WH, 0.35), 1));
        fan(); x.fillStyle = g; x.fill();
        x.save(); fan(); x.clip(); x.lineCap = 'round';
        for (let i = 1; i < 7; i++) { const a = Math.PI * 1.08 + (Math.PI * 0.84) * i / 7; x.beginPath(); x.moveTo(m, by); x.lineTo(m + Math.cos(a) * r * 1.4, by + Math.sin(a) * r * 1.4); x.lineWidth = 2.2; x.strokeStyle = rgb(mix(A, [0.1, 0.12, 0.4], 0.45), 0.55); x.stroke(); }
        x.globalCompositeOperation = 'lighter'; g = x.createRadialGradient(m - r * 0.4, by - r * 0.9, 0, m - r * 0.4, by - r * 0.9, r * 0.8); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, N, N);
        x.restore();
        fan(); x.lineWidth = 2; x.strokeStyle = 'rgba(255,255,255,.6)'; x.stroke();
        const t = new T3.CanvasTexture(c); if (T3.SRGBColorSpace && 'colorSpace' in t) t.colorSpace = T3.SRGBColorSpace; return t;
    }
    const shell = { id: 'shell', p: [-0.2, SH.Y, SH.Z], here: !!S.st.got.shell, fall: false, bumps: 0, pop: 0, bumpAt: -9, listen: false, tune: 0, at: 0, notes: 0, sp: null, mat: null, tick: tickShell, off: offShell, hit: hitShell, tap: tapShell };
    function makeShell() {
        const a = W.LowiWorld3D, T3 = a && a.THREE; if (!T3 || !a.scene) return false;
        shell.mat = new T3.SpriteMaterial({ map: shellTex(T3), transparent: true, depthWrite: false, depthTest: false, fog: false, opacity: 0 });
        shell.sp = new T3.Sprite(shell.mat); shell.sp.name = 'aq-shell'; shell.sp.userData.lwKeep = true; shell.sp.userData.calmKeep = true; shell.sp.renderOrder = BEHIND; shell.sp.frustumCulled = false; shell.sp.visible = false;
        a.scene.add(shell.sp); return true;
    }
    function offShell() { if (shell.sp && shell.sp.visible) shell.sp.visible = false; if (shell.mat) shell.mat.opacity = 0; shell.listen = false; }
    /* one note of the tune it is in; after the last note the next tune begins */
    function chime() {
        const o = shell, tune = TUNES[o.tune % TUNES.length]; o.pop = 1; o.notes++;
        try { W.LowiJellyVoice && W.LowiJellyVoice.play('note', { n: noteOf(o.tune, o.at) }); } catch (e) { }
        if (++o.at >= tune.length) { o.at = 0; o.tune = (o.tune + 1 + Math.floor(Math.random() * (TUNES.length - 1))) % TUNES.length; }
    }
    function tickShell(dt, e) {
        const o = shell; if (!o.here) return; if (!o.sp && !makeShell()) return;   /* nothing of it exists before it has come */
        const spot = shellSpot(e.vw.asp); o.p[0] = spot[0]; o.p[2] = spot[2];
        if (o.fall) { o.p[1] = Math.max(SH.Y, o.p[1] - SH.FALL * dt * (0.35 + Math.min(1, (o.p[1] - SH.Y) * 2))); if (o.p[1] <= SH.Y + 0.004) { o.p[1] = SH.Y; o.fall = false; o.pop = 1; snd('bump'); } } else o.p[1] = SH.Y;
        if (o.here && o.listen && !o.fall && touch(o, e.her, S.now)) { o.bumps++; chime(); }
        const want = o.here && !e.holo ? 1 : 0; o.mat.opacity += (want - o.mat.opacity) * Math.min(1, dt * 7); o.pop = Math.max(0, o.pop - dt * 3);
        const show = o.mat.opacity > 0.02; if (o.sp.visible !== show) o.sp.visible = show; if (!show) return;
        const s = e.spot(o.p, o.sp.position), k = 2 * SH.R * SH.GLOW * s.hh * e.farScale(o.p[2]) * (1 + 0.2 * o.pop);
        o.sp.scale.set(k, k, 1); o.sp.renderOrder = BEHIND;
        /* you played it (YOURS taps or more) and stopped: she heard that */
        if (S.yoursIn > 0) { S.yoursIn -= dt; if (S.yoursIn <= 0) { const n = S.yours; S.yours = 0; S.yoursIn = 0; if (n >= SH.YOURS) S.heardIn = 25; } }
        /* ... as soon as she is free (she finishes her plankton first), within 25 seconds */
        if (S.heardIn > 0) { S.heardIn -= dt; if (!S.scene && free(e)) { S.heardIn = 0; start('shell:heard'); } }
    }
    function hitShell(x, y, vw, toPx, farScale) {
        const o = shell; if (!o.here || o.fall || !o.mat || o.mat.opacity < 0.5) return false;
        const q = toPx(o.p, vw), r = Math.max(SH.HIT_PX, SH.R * vw.r.height / 2 * farScale(o.p[2]) + 10);
        return Math.hypot(x - q[0], y - q[1]) <= r;
    }
    /* your finger on it: it rings the next note of its tune. Play a few and she comes to listen */
    function tapShell() {
        if (S.scene && S.scene.name.indexOf('shell') !== 0) stop(false);
        chime(); S.alone = 0; S.yours++; S.yoursIn = SH.AFTER;
        try { J().awake(12); } catch (e) { }
    }

    /* ---------- her scenes: short lists of beats; each beat leads her (LowiJellyHome.play) until it is done ---------- */
    const hold = c => { const h = c.e.her; c.home.play({ to: [h.p[0], h.p[1], h.p[2]], want: 0, near: 9 }); };
    function say(kind) {
        const tk = TK(), j = J(); if (!tk || !tk.tell) return;
        let form = 0; try { form = j.state().form; } catch (e) { }
        const text = lineFor(kind, { skill: tk.skill ? tk.skill(form) : 0, lang: lang(), alien: tk.alien, recent: S.recent });
        if (tk.tell(text)) { S.recent.push(text); while (S.recent.length > 4) S.recent.shift(); }
    }
    const B = {
        wait: s => ({ in: hold, step: (c, dt) => (s -= dt) <= 0 }),
        until: (fn, max) => ({ in: hold, step: (c, dt) => (max -= dt) <= 0 || !!fn(c) }),
        mark: ch => ({ step: c => { c.home.mark(ch); return true; } }),
        say: kind => ({ step: () => { say(kind); return true; } }),
        cheer: () => ({ step: c => { c.home.cheer(); return true; } }),
        met: () => ({ step: c => { const id = c.o.id; if (!(S.st.met[id] > 0)) { S.st.met[id] = 1; save(); } return true; } }),
        /* the shell sinks in from above and lands on its place on the floor */
        dropShell: () => ({ step: c => { const o = c.o; if (!o.here) { o.p[1] = 0.95; o.fall = true; o.here = true; S.coming = ''; if (!S.st.got.shell) { S.st.got.shell = today(); save(); } snd('drop'); } return true; } }),
        note: ch => ({ step: c => { c.home.mark(ch || '♪'); return true; } }),
        /* it comes into her water from above, on the side where she is not */
        drop: () => ({ step: c => { const o = c.o; if (!o.here) { const side = c.e.her.p[0] > 0 ? -1 : 1; o.p = [side * Math.min(0.2, c.e.vw.asp * 0.45), 0.9, P.Z_HOME]; o.w = null; o.v = [0, -0.95, 0]; o.held = false; o.here = true; if (!S.st.got.pearl) { S.st.got.pearl = today(); save(); } snd('drop'); } return true; } }),
        /* she swims up to it and stops beside it, `room` away from touching it */
        near: (room, want, max) => ({ step: (c, dt) => {
            /* round 2: where Home tells her head, her HEAD stops `room` from touching it (her middle went there: a big form stopped far off) */
            max -= dt; const o = c.o, h = c.e.her, hh = !!h.head, at = hh ? head(h) : h.p, g = (hh ? 0 : h.tall * 0.25) + reach(h) + room, dx = at[0] - o.p[0], dy = at[1] - o.p[1], d = Math.hypot(dx, dy) || 1e-3;
            c.home.play({ to: [o.p[0] + dx / d * g, o.p[1] + dy / d * g, o.p[2]], want, near: 0.04, head: hh });
            return max <= 0 || (d < g + 0.07 && Math.abs(h.p[2] - o.p[2]) < 0.4);
        } }),
        /* she swims through it: it is nudged along her way */
        bump: (want, max) => ({ in(c) { this.n = c.o.bumps; c.o.listen = true; }, step(c, dt) {
            max -= dt; const o = c.o, h = c.e.her, hh = !!h.head, at = hh ? head(h) : h.p, dx = o.p[0] - at[0], dy = o.p[1] - at[1], d = Math.hypot(dx, dy) || 1e-3;
            c.home.play({ to: [o.p[0] + dx / d * 0.12, o.p[1] + dy / d * 0.12, o.p[2]], want, near: 0.02, head: hh });
            if (max <= 0 || o.bumps > this.n) { o.listen = false; return true; } return false;
        } }),
        /* she rings the shell: she swims at it until her bell touches it and stays there, so the shell is still in view beside her */
        ringIt: (want, max) => ({ in(c) { this.n = c.o.bumps; c.o.listen = true; }, step(c, dt) {
            max -= dt; const o = c.o, h = c.e.her;
            if (o.bumps > this.n || max <= 0) { o.listen = false; c.home.play({ to: [h.p[0], h.p[1], h.p[2]], want: 0, near: 9 }); return true; }
            c.home.play({ to: [o.p[0], o.p[1], o.p[2]], want, near: 0.02 }); return false;
        } }),
        /* she takes it with the tip of her bell (and it settles onto her crown, tick) */
        grab: max => ({ in(c) { c.o.noBump = true; }, step(c, dt) {
            max -= dt; const o = c.o, h = c.e.her, hh = !!h.head, at = hh ? head(h) : h.p, d = Math.hypot(o.p[0] - at[0], o.p[1] - at[1]);
            c.home.play({ to: [o.p[0], o.p[1], o.p[2]], want: 0.92, near: 0.02, head: hh });   /* round 2: her head goes to it, and takes it when it touches */
            if ((hh ? d < h.hr * 0.8 : d < h.tall * 0.5 + P.R + 0.04) && Math.abs(h.p[2] - o.p[2]) < 0.4) { o.held = true; o.noBump = false; o.pop = 1; snd('bump'); return true; }
            if (max <= 0) { o.noBump = false; return true; }
            return false;
        } }),
        /* she carries it to `to`: the PEARL goes there (15 Dec 2026: it rides on her crown, so she swims to just under that spot) */
        carry: (to, want, max) => ({ step(c, dt) { max -= dt; const h = c.e.her, o = c.o, rm = h.room; let at = o.held ? [to[0] - (o.p[0] - h.p[0]), to[1] - (o.p[1] - h.p[1]), to[2]] : to;
            if (rm) at = [clamp(at[0], -rm.x, rm.x), clamp(at[1], rm.y0, rm.y1), at[2]];   /* round 2: only as far as she can swim */
            c.home.play({ to: at, want, near: 0.05, face: o.held }); return max <= 0 || !o.held || (Math.hypot(h.p[0] - at[0], h.p[1] - at[1]) < 0.09 && Math.abs(h.p[2] - to[2]) < 0.15); } }),
        letGo: (up, float) => ({ step(c) { const o = c.o, h = c.e.her; if (o.held) { o.held = false; o.v = [h.h[0] * 0.12, 0.08 + (up || 0), 0]; o.bumpAt = S.now + 0.9; o.pop = 1; o.float = float > 0 ? +float : 0; if (up) snd('flick'); } return true; } }),
        /* round 2, second pass (the simulated owner's review: "She holds the pearl for like one second, drops it, and at the big level it
           sinks behind her and it's just gone. Let her show it off"): with it on her head she swims a small loop where she is, her face
           to you, until she has held it `min` s of her clock */
        show: (min, want) => ({ in(c) { const h = c.e.her, rm = h.room, rx = rm ? clamp(rm.x, 0.02, P.LOOP[0]) : P.LOOP[0], ry = P.LOOP[1];
                const cx = rm ? clamp(h.p[0], -Math.max(0, rm.x - rx), Math.max(0, rm.x - rx)) : h.p[0], cy = rm ? clamp(h.p[1], Math.min(rm.y1, rm.y0 + ry), Math.max(rm.y0, rm.y1 - ry)) : h.p[1];
                const a0 = Math.atan2(h.p[1] - cy, h.p[0] - cx); this.pts = []; for (let i = 1; i <= 8; i++) { const a = a0 + i / 8 * 6.2832; this.pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, h.p[2]]); }
                if (rm) this.pts = this.pts.map(q => [clamp(q[0], -rm.x, rm.x), clamp(q[1], rm.y0, rm.y1), q[2]]); this.i = 0; this.t = 0; },
            step(c, dt) { const h = c.e.her, o = c.o, q = this.pts[this.i % this.pts.length]; this.t += dt;
                c.home.play({ to: q, want, near: 0.03, face: true });
                if (Math.hypot(h.p[0] - q[0], h.p[1] - q[1]) < 0.035 || this.t > 1.3) { this.i++; this.t = 0; }
                return !o.held || S.heldT >= min || this.i > 24; } }),
        /* ... and when she lets it go (it floats a moment, letGo float), she backs off a little, below it and away, so you still see it */
        back: max => ({ in(c) { const h = c.e.her, o = c.o, rm = h.room, at = head(h); let dx = at[0] - o.p[0], dy = at[1] - o.p[1] - 0.12; const d = Math.hypot(dx, dy) || 1;
                let to = [h.p[0] + dx / d * P.BACK, h.p[1] + dy / d * P.BACK, h.p[2]]; if (rm) to = [clamp(to[0], -rm.x, rm.x), clamp(to[1], rm.y0, rm.y1), to[2]]; this.to = to; },
            step(c, dt) { max -= dt; const h = c.e.her; c.home.play({ to: this.to, want: 0.45, near: 0.03, face: true }); return max <= 0 || Math.hypot(h.p[0] - this.to[0], h.p[1] - this.to[1]) < 0.04; } }),
        /* she swims to a place in her water (a point, or a function of the moment) and stops there */
        go: (to, want, max) => ({ in(c) { this.to = typeof to === 'function' ? to(c) : to; }, step(c, dt) { max -= dt; const h = c.e.her, p = this.to; c.home.play({ to: p, want, near: 0.05 }); return max <= 0 || (Math.hypot(h.p[0] - p[0], h.p[1] - p[1]) < 0.08 && Math.abs(h.p[2] - p[2]) < 0.08); } }),
        /* her answer to what you said (jelly-talk.js gave it with the act) */
        fn: f => ({ step: c => { try { f(c); } catch (e) { } return true; } }),
        line: () => ({ step: () => { const tk = TK(); if (S.line && tk && tk.tell) tk.tell(S.line); return true; } }),
        sing: n => ({ step: c => { try { W.LowiJellyVoice && W.LowiJellyVoice.play('talk', { n: n || 5, form: c.e.her.form }); } catch (e) { } return true; } }),
        nap: s => ({ step: c => { try { c.home.nap(s); } catch (e) { } return true; } }),
        ride: () => ({ step: c => { try { c.home.ride(); } catch (e) { } return true; } }),
        /* after bringing it back: she says so the first time and every third time, otherwise a heart */
        fetched: () => ({ step: c => { S.st.n.pearl = Math.min(1e6, (S.st.n.pearl | 0) + 1); save(); if (S.st.n.pearl % 3 === 1) say('fetch'); else c.home.mark('♥'); return true; } })
    };
    const gb = b => { b.o = S.gardenO; return b; };
    const SCENES = {
        discover: () => [B.drop(), B.until(c => c.o.p[1] < 0.4, 4), B.mark('!'), B.met(), B.wait(0.7), B.near(0.09, 0.75, 8), B.wait(0.5), B.say('discover'), B.wait(1.9), B.bump(0.8, 6), B.wait(0.3), B.mark('!?'), B.wait(0.8), B.say('moves'), B.wait(2.2),
            B.near(0.07, 0.85, 7), B.bump(0.9, 5), B.wait(0.6), B.cheer(), B.mark('♥')],
        nudge: () => [B.near(0.08, 0.55, 8), B.wait(0.5), B.bump(0.5, 5), B.wait(1.1), B.say('nudge'), B.wait(1.6)],
        chase: () => [B.near(0.06, 0.8, 8), B.bump(1, 4), B.say('chase'), B.near(0.05, 0.95, 6), B.bump(1, 4), B.near(0.05, 0.95, 6), B.bump(0.9, 4), B.wait(0.4), B.cheer(), B.mark('♥')],
        /* round 2, second pass: she takes it, carries it a little way, says so and shows it to you on her head (at least SHOW s held),
           then lets it float off her head and backs off below it, so it stays in view */
        carry: () => { const mx = Math.max(0.08, S.env.vw.asp - 0.22), to = [(Math.random() * 2 - 1) * mx, -0.25 + Math.random() * 0.5, 0.05 + Math.random() * 0.3]; return [B.grab(9), B.carry(to, 0.6, 9), B.say('carry'), B.show(P.SHOW, 0.5), B.letGo(0, P.FLOAT), B.back(1.6), B.wait(1.4)]; },
        'shell:find': () => [B.dropShell(), B.until(c => !c.o.fall, 6), B.mark('!'), B.wait(0.7), B.near(0.1, 0.75, 8), B.wait(0.5), B.say('shellFind'), B.wait(1.9), B.ringIt(0.6, 6), B.mark('!?'), B.met(), B.wait(0.9), B.say('sings'), B.wait(2.1),
            B.ringIt(0.7, 4), B.wait(0.25), B.ringIt(0.7, 4), B.wait(0.25), B.ringIt(0.7, 4), B.wait(0.5), B.cheer(), B.mark('♥')],
        'shell:tune': () => { const n = TUNES[shell.tune % TUNES.length].length - shell.at, b = [B.near(0.09, 0.6, 8), B.wait(0.4)]; for (let i = 0; i < n; i++) b.push(B.ringIt(0.6, 4), B.wait(0.12)); return b.concat([B.note('♪'), B.wait(0.5), B.say('tune'), B.wait(1.7)]); },
        'shell:duet': () => [B.near(0.09, 0.6, 8), B.wait(0.4), B.ringIt(0.6, 4), B.sing(2), B.wait(0.7), B.ringIt(0.6, 4), B.sing(3), B.wait(0.8), B.ringIt(0.6, 4), B.wait(0.3), B.say('duet'), B.cheer(), B.wait(1.5)],
        /* you played her shell: she comes over, dances a ring and answers with her own voice */
        'shell:heard': () => { const p = shell.p, k = 0.13, pts = [0, 1, 2, 3, 4, 5].map(i => [p[0] + 0.2 + Math.cos(i * 1.0472) * k, p[1] + 0.3 + Math.sin(i * 1.0472) * k, p[2]]); return [B.mark('♪'), B.go(pts[0], 0.8, 5)].concat(pts.slice(1).map(q => B.go(q, 0.9, 2)), [B.sing(4), B.cheer(), B.mark('♥'), B.wait(1.2)]); },
        /* your garden (jelly-garden.js, DECISIONS.md "your home grows"): she notices a new seed or a plant that grew, or visits one.
           The plant is the scene's thing: jelly-garden keeps its place (o.p) in her water while the view turns */
        'garden:seed': () => gb([B.mark('!'), B.wait(0.6), B.near(0.1, 0.7, 8), B.wait(0.5), B.say('seed'), B.wait(1.9), B.cheer(), B.mark('♥'), B.wait(0.8)]),
        'garden:grew': () => gb([B.mark('!'), B.wait(0.4), B.near(0.1, 0.75, 8), B.wait(0.4), B.say('grew'), B.cheer(), B.wait(1.8)]),
        'garden:visit': () => gb([B.near(0.12, 0.5, 9), B.wait(0.9), B.say('visit'), B.wait(1.8)]),
        /* 9 Dec 2026 (Emmanuel: "it should actually feel like the companion mischt etwas im Wasser"): a colour drop from the garden. She
           swims down to her water, stirs it in a wide swirl, and the colour spreads from where she stirs (jelly-garden.js mixGo) */
        'garden:mix': () => {
            const o = { p: null }, at = c => { if (!o.p) { const mx = Math.max(0.06, c.e.vw.asp - 0.3); o.p = [clamp(c.e.her.p[0] * 0.5, -mx, mx), -0.3, 0.2]; } return o.p; };
            const pt = a => c => { const p = at(c); return [p[0] + Math.sin(a) * 0.17, p[1] + (1 - Math.cos(a)) * 0.07, p[2]]; };
            const b = [B.mark('!'), B.go(at, 0.85, 4), B.say('mix'), B.fn(c => { let q = null; try { q = c.e.toPx(c.e.her.p, c.e.vw); } catch (e) { } try { W.LowiJellyGarden.mixGo(q ? q[0] : NaN, q ? q[1] : NaN); } catch (e) { } })];
            for (let i = 1; i <= 10; i++) b.push(B.go(pt(i / 5 * 6.2832), 1, 1.4));
            return b.concat([B.cheer(), B.mark('\u2665'), B.wait(1.2)]);
        },
        fetch: () => { const to = S.fetchTo || [0, -0.1, 0.1]; return [B.mark('!'), B.grab(10), B.carry(to, 0.95, 9), B.wait(0.35), B.letGo(0.42), B.wait(0.3), B.cheer(), B.fetched()]; }
    };
    /* ---------- what you say to her: each thing she understands is a scene (jelly-talk.js understand() names it) ---------- */
    const wide = c => Math.max(0.08, c.e.vw.asp - 0.2);
    const front = c => [clamp(c.e.her.p[0] * 0.3, -0.08, 0.08), -0.06, -0.42];          /* close to you: the middle of the picture, as near as her water goes */
    /* her dance: one round on a small ring around where she was when you asked, a twirl at every step */
    const ring = () => { const o = { p: null }, out = [], at = (dx, dy) => c => { if (!o.p) { const h = c.e.her, mx = wide(c) - 0.1; o.p = [clamp(h.p[0], -mx, mx), clamp(h.p[1], -0.3, 0.36), h.p[2]]; } return [o.p[0] + dx, o.p[1] + dy, o.p[2]]; };
        for (let i = 1; i <= 6; i++) { const a = i / 6 * 6.2832; out.push(B.go(at(Math.sin(a) * 0.11, (1 - Math.cos(a)) * 0.1), 1, 2.2), B.cheer()); } return out; };
    const listen = () => [B.mark('?'), B.wait(0.5), B.line(), B.wait(1.4)];
    const ACT = {
        listen,
        hello: () => [B.cheer(), B.wait(0.35), B.line(), B.wait(1.3)],
        come: () => [B.mark('!'), B.go(front, 0.9, 7), B.line(), B.cheer(), B.wait(1.3)],
        far: () => [B.go(c => [c.e.her.p[0] * 0.5, 0.14, 3], 0.85, 8), B.wait(0.6), B.line(), B.wait(1.6)],
        up: () => [B.go(c => [c.e.her.p[0], 0.5, c.e.her.p[2]], 0.95, 6), B.line(), B.wait(1.1)],
        down: () => [B.go(c => [c.e.her.p[0], -0.42, c.e.her.p[2]], 0.95, 6), B.line(), B.wait(1.1)],
        left: () => [B.go(c => [-wide(c), c.e.her.p[1], c.e.her.p[2]], 0.95, 6), B.line(), B.wait(1.1)],
        right: () => [B.go(c => [wide(c), c.e.her.p[1], c.e.her.p[2]], 0.95, 6), B.line(), B.wait(1.1)],
        dance: () => [B.mark('♪'), B.line()].concat(ring(), [B.mark('♥'), B.wait(0.6)]),
        /* "sing", "music", "play your shell": with her shell she plays the rest of its tune and sings along; without it she sings alone */
        sing: () => {
            if (!(SHELL_AT_HOME && shell.here && S.st.met.shell > 0)) return [B.mark('♪'), B.sing(5), B.wait(0.9), B.line(), B.wait(1.5), B.mark('♪'), B.sing(4), B.wait(1)];
            const n = TUNES[shell.tune % TUNES.length].length - shell.at, b = [B.mark('♪'), B.near(0.09, 0.75, 8), B.line(), B.wait(0.3)]; for (let i = 0; i < n; i++) b.push(B.ringIt(0.6, 4), B.wait(0.12));
            b.push(B.sing(4), B.wait(0.9), B.mark('♪'), B.wait(0.8)); b.o = shell; return b;
        },
        nap: () => [B.line(), B.wait(1.7), B.nap(30)],
        wake: () => [B.cheer(), B.wait(0.3), B.line(), B.wait(1.2)],
        love: () => [B.mark('♥'), B.go(front, 0.8, 7), B.cheer(), B.line(), B.wait(1.3)],
        name: () => [B.cheer(), B.wait(0.35), B.line(), B.wait(1.5)],
        how: () => [B.cheer(), B.wait(0.35), B.line(), B.wait(1.3)],
        what: () => pearl.here ? [B.near(0.07, 0.75, 7), B.line(), B.wait(0.7), B.bump(0.6, 4), B.wait(1)] : listen(),
        eat: () => [B.go(c => [c.e.her.p[0], 0.42, 0.05], 0.7, 5), B.mark('?'), B.line(), B.wait(1.3)],
        praise: () => [B.cheer(), B.mark('♥'), B.wait(0.35), B.line(), B.wait(1.1)],
        stop: () => [B.wait(0.25), B.line(), B.wait(2.6)],
        pearl: () => pearl.here ? [B.mark('!'), B.grab(10), B.carry([0, 0.02, -0.3], 0.95, 9), B.wait(0.3), B.letGo(0.3), B.line(), B.cheer(), B.wait(0.9)] : listen(),
        ride: () => [B.line(), B.wait(1.2), B.ride()],
        bye: () => [B.cheer(), B.wait(0.3), B.line(), B.wait(1.3)]
    };
    /* what her scenes may know of: without the shell at Home (SHELL_AT_HOME) it is as if it never came */
    function seen() { return SHELL_AT_HOME ? S.st : Object.assign({}, S.st, { got: Object.assign({}, S.st.got, { shell: '' }), met: Object.assign({}, S.st.met, { shell: 0 }) }); }
    function start(name) {
        if (!S.env || (!SHELL_AT_HOME && name.indexOf('shell') === 0)) return false; const act = name.indexOf('act:') === 0 ? ACT[name.slice(4)] : null, make = act || SCENES[name]; if (!make) return false;
        if (name === 'garden:visit') { let o = null; try { o = W.LowiJellyGarden.visit(); } catch (e) { } if (!o) return false; S.gardenO = o; }
        const beats = make(); S.scene = { name, o: beats.o || (name.indexOf('shell') === 0 ? shell : pearl), beats, i: -1, cur: null }; return true;
    }
    /* you said something she understood (or not: 'listen'): she does it half a breath later, when your line is on the screen.
       o: { line: her answer }. false when she is not free to (asleep, the menu, a crumb, the ride, the tour): jelly-talk then only answers */
    function act(name, o) {
        const e = S.env; if (!ACT[name] || !e || !free(e)) return false;
        if (S.scene) stop(false);
        S.actName = name; S.line = String(o && o.line || ''); S.actIn = 0.45; S.fetchIn = 0; S.alone = 0; S.acts++;
        return true;
    }
    function stop(done) {
        const sc = S.scene; if (!sc) return; S.scene = null;
        try { J().play(null); } catch (e) { }
        shell.listen = false; pearl.listen = false; pearl.noBump = false; if (pearl.held) { pearl.held = false; pearl.v = [0, 0.05, 0]; pearl.float = P.FLOAT * 0.6; }   /* round 2, second pass: off her head it floats a moment first */
        S.freeT = 0; S.nextIn = gap(S.alone); if (done) S.last = sc.name;
    }
    function run(dt, e) {
        const sc = S.scene, c = { e, o: sc.o || pearl, home: J() };
        for (let n = 0; n < 8; n++) {   /* beats that take no time pass in the same frame */
            if (!sc.cur) { sc.i++; if (sc.i >= sc.beats.length) { stop(true); return; } sc.cur = sc.beats[sc.i]; if (sc.cur.in) sc.cur.in(c); }
            if (!sc.cur.step(c, dt)) return;
            if (S.scene !== sc) return;
            sc.cur = null; dt = 0;
        }
    }
    /* she may play: awake and free in her aquarium, the menu away, no crumb waiting, nothing else up */
    const gardenN = () => { try { return W.LowiJellyGarden ? W.LowiJellyGarden.seen() : 0; } catch (e) { return 0; } };
    /* jelly-garden.js: she notices something new in your garden ('seed' or 'grew'; o: the plant as her scene's thing). false when she is not free */
    function garden(name, o) {
        const e = S.env; if (!e || !free(e) || S.scene || S.actIn > 0 || S.fetchIn > 0 || !SCENES['garden:' + name] || !o || !o.p) return false;
        S.gardenO = o; S.alone = 0; return start('garden:' + name);
    }
    /* her pearl is in her water but out of sight (you looked away from it) for more than a blink, or further to a side than her head
       can reach (mx: the pearl's wall there, wallsOf) */
    function pearlGone(o, mx) { return !!(o && o.here && !o.held && ((o.out || 0) > 0.25 || (mx > 0 && Math.abs(o.p[0]) > mx + 0.02))); }
    /* 16 Dec 2026: the view turned and left her pearl in the picture but further to a side than her head can reach (its walls only stop
       its own push, 10 Dec). Lying there, the water brings it back within her reach, slowly (P.HOME_IN half screen heights a second).
       Out of sight it stays where it is, as before. -> its new x */
    function homeIn(x, mx, dt) { const a = Math.abs(x); return a > mx ? Math.sign(x) * Math.max(mx, a - P.HOME_IN * dt) : x; }
    function free(e) { const m = e.her.mode; return !e.holo && e.awake && !e.food && !e.pulled && (m === 'rest' || m === 'wander' || m === 'play') && !tourOn() && !busy(); }
    function direct(dt, e) {
        if (!free(e)) { if (S.scene) stop(false); S.freeT = 0; if (e.holo || !e.awake) { S.fetchIn = 0; S.actIn = 0; } return; }
        S.alone += dt; S.freeT += dt;
        /* 16 Dec 2026 (the owner: "it's trying to fly to the corner, then it's like glitching and gets stuck"): you looked round and her
           pearl stayed behind in the world, out of sight (stepPearl counts it: out). She does not start a scene of her own with a pearl
           she cannot see, and one that runs ends: she went to the edge of her room nearest to it and hung there. What you tell her
           to do (act:) still runs. */
        const gone = pearlGone(pearl, wallsOf(e.her && e.her.range, e.vw && e.vw.asp).mx);
        if (S.scene && gone && S.scene.o === pearl && S.scene.name.indexOf('act:') !== 0) stop(false);
        if (!S.scene) {
            if (S.actIn > 0) { S.actIn -= dt; if (S.actIn <= 0) { S.actIn = 0; start('act:' + S.actName); } }
            else if (S.fetchIn > 0) { if (gone) S.fetchIn = 0; else { S.fetchIn -= dt; if (S.fetchIn <= 0) { S.fetchIn = 0; start('fetch'); } } }
            else if (S.freeT >= S.nextIn) { if (!start(nextScene(seen(), S.last, null, S.coming, gardenN())) || (gone && S.scene && S.scene.o === pearl && !(S.scene = null))) { S.freeT = 0; S.nextIn = gap(S.alone); } }
            else if ((S.dueT -= dt) <= 0) { S.dueT = W.LowiSun ? 20 : 1; const was = S.coming; S.coming = SHELL_AT_HOME && due(S.st, today(), healthy()) === 'shell' ? 'shell' : ''; if (S.coming && !was) S.nextIn = Math.min(S.nextIn, S.freeT + 4); }   /* a new thing does not wait for her next break: it comes a few seconds later */   /* now and then: may a new thing come today? */
            if (!S.scene) return;
        }
        if (e.night) { try { J().awake(3); } catch (x) { } }   /* woken at night for it, she stays up until her scene is over */
        run(dt, e);
    }
    /* how Home looks right now (home-stream.js), or null where there is no panorama (then her water is the screen, as before) */
    function look() { try { const h = W.LowiHomeStream, v = h && h.view && h.view(); return v && isFinite(v.yaw) && isFinite(v.pitch) && v.tanX > 0 && v.tanY > 0 ? v : null; } catch (x) { return null; } }
    /* her outline on the screen as drawn this frame: the points of the parts of her body (each turned and placed as she is) seen through
       Home's camera, so a taller form, a crown or a tilt is in it. ax: her crown across (the top of her middle axis). null without the
       world's camera (then outlineOf) */
    let herG = null, M3 = null;
    function outline(e, pts) {   /* round 2: pts, when given, gets her points on the screen too (clearOf) */
        const a = W.LowiWorld3D, T3 = a && a.THREE, cam = a && a.camera, r = e && e.vw && e.vw.r; if (!T3 || !a.scene || !cam || !r || !(r.width > 0)) return null;
        if (!herG || herG.parent !== a.scene || !herG.visible) { herG = null; for (const c of a.scene.children) if (c && c.name === 'cell-jelly' && c.visible) { herG = c; break; } }
        const g = herG; if (!g) return null;
        if (!M3) M3 = { v: new T3.Vector3(), w: new T3.Vector3(), inv: new T3.Matrix4() };
        try { g.updateMatrixWorld(true); cam.updateMatrixWorld(); M3.inv.copy(g.matrixWorld).invert(); } catch (x) { return null; }
        const px = v => [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height];
        let l = 1e9, rt = -1e9, t = 1e9, b = -1e9, n = 0, top = -1e9;
        /* every point of every part of her body (about 2600 for the Jellybud; a big part is sampled), as it is placed and turned this
           frame: bell, tentacles, face, crown and halo, not the little things circling her (cell-jelly-3d.js draws those at her
           renderOrder + 0.96, her sparkles at + 0.95): they swing round her and would lift the pearl off her head */
        g.traverse(m => {
            if (circling(m)) return;
            const pa = m.isMesh && m.visible && m.geometry && m.geometry.attributes && m.geometry.attributes.position; if (!pa || !(pa.count > 0)) return;
            for (let i = 0, step = Math.max(1, Math.ceil(pa.count / 2500)); i < pa.count; i += step) {
                const v = M3.v.fromBufferAttribute(pa, i).applyMatrix4(m.matrixWorld);
                const up = M3.w.copy(v).applyMatrix4(M3.inv).y; if (up > top) top = up;   /* how high on her own axis */
                v.project(cam); if (!(v.z < 1)) continue; const q = px(v); n++; if (pts) pts.push(q);
                if (q[0] < l) l = q[0]; if (q[0] > rt) rt = q[0]; if (q[1] < t) t = q[1]; if (q[1] > b) b = q[1];
            }
        });
        if (!n) return null;
        /* across: the top of her own middle axis, so on a tilt it rides on her crown, not on a corner of her outline */
        let ax = (l + rt) / 2; try { const v = M3.v.set(0, top, 0).applyMatrix4(g.matrixWorld).project(cam); if (v.z < 1) ax = px(v)[0]; } catch (x) { }
        return { l, r: rt, t, b, ax };
    }
    /* where the pearl goes while she carries it: on her crown (crown()), as a spot of her water at her depth (so it is as near as she is) */
    function onCrown(e) {
        const her = e.her, z = her.p[2] - 0.02, fs = e.farScale(z), rr = P.R * P.SEEN * P.HELD * e.vw.r.height / 2 * fs;   /* its rim on screen, as big as it is drawn on her */
        let box = null; try { box = outline(e); } catch (x) { box = null; }
        if (!box) { const c = e.toPx(her.p, e.vw); box = outlineOf(c, her.tall * e.vw.r.height / 2 * e.farScale(her.p[2])); }
        const q = crown(box, rr), w = e.fromPx(q.x, q.y, e.vw); S.box = box; return [w[0], w[1], z];
    }
    /* round 2 (the simulated owner's review: the pearl hung on her): resting free, the pearl keeps at least GAP_PX from her drawn outline. Four times a second
       her nearest point is measured (outline(e, q)); closer than that, the water rolls it gently away from her */
    const GAP_PX = 8;
    function clearOf(dt, e) {
        const o = pearl; S.gapT = (S.gapT || 0) - dt; if (Math.hypot(o.v[0], o.v[1]) > 0.12) return;
        if (S.gapT <= 0) { S.gapT = 0.25; S.gap = null; try { const q = e.toPx(o.p, e.vw), rr = P.R * P.SEEN * e.vw.r.height / 2 * e.farScale(o.p[2]), pts = []; if (outline(e, pts) && pts.length) S.gap = gapTo(pts, q, rr); } catch (x) { S.gap = null; } }
        const g = S.gap; if (!g || g.gap >= GAP_PX) return;
        /* the water holds it at its resting height (stepPearl): under her the way out is to the side, away from her middle; round 2, second
           pass: so is it at the top of her reach (TOP), where she swam up over it after showing it to you and it pushed into the wall */
        let dx = g.dir[0], dy = g.dir[1]; const W1 = wallsOf(e.her && e.her.range, e.vw && e.vw.asp);
        if ((dy > 0 && o.p[1] <= W1.rest + 0.03) || (dy < 0 && o.p[1] >= W1.top - 0.03)) { dy = 0; dx = Math.abs(dx) > 0.2 ? Math.sign(dx) : (o.p[0] >= ((e.her && e.her.p && e.her.p[0]) || 0) ? 1 : -1); }
        const k = Math.min(1, (GAP_PX - g.gap) / 30) * 0.5 * dt; o.v[0] += dx * k; o.v[1] -= dy * k;
    }
    function tick(dt, e) {
        if (!pearl.sp && !make()) return;
        S.now += dt; S.env = e; const o = pearl;
        if (o.here) {
            if (o.held) { const to = onCrown(e), k = S.heldT < 0.35 ? Math.min(1, dt * 14) : 1; S.heldT += dt; for (let i = 0; i < 3; i++) o.p[i] += (to[i] - o.p[i]) * k; o.v = [0, 0, 0]; o.out = 0; }   /* taken, it settles onto her crown in a moment, then rides there */
            else {
                /* anchored in the world (10 Dec 2026): where the camera sees its world place now is where it is in her water */
                const hv = look(); if (o.w && hv) { const q = fromHome(o.w, hv, e.vw.asp); if (q) o.p = q; }
                for (let left = Math.min(dt, 0.1); left > 1e-4; left -= 0.034) stepPearl(o, Math.min(0.034, left), { asp: e.vw.asp, anchored: !!hv, inView: Math.abs(o.p[0]) <= e.vw.asp + 0.25 && Math.abs(o.p[1]) <= 1.25, range: e.her.range });   /* small steps: a slow phone keeps the same water */
                if (hv && !(o.out > 0) && Math.hypot(o.v[0], o.v[1]) < 0.12) o.p[0] = homeIn(o.p[0], wallsOf(e.her.range, e.vw.asp).mx, Math.min(dt, 0.1));   /* 16 Dec 2026: lying out of her reach, it drifts back within it */
                if (!o.noBump && bump(o, e.her, S.now)) { o.bumps++; o.pop = 1; snd('bump'); }
                if (!S.scene) clearOf(dt, e);
            }
        }
        if (!o.held) S.heldT = 0;
        draw(dt, e); direct(dt, e);
        { const hv = look(); o.w = o.here && hv ? toHome(o.p, hv, e.vw.asp) : null; }   /* its place in his home, for the next frame */
    }
    /* a touch on Home: her own scene stops for you (your flick has its own answer), and her next one waits a moment.
       A finger landing on the pearl shows at once that it felt it. */
    D.addEventListener('pointerdown', ev => {
        S.alone = 0; const e = S.env; let on = false;
        try { on = !!(e && hit(ev.clientX, ev.clientY, e.vw, e.toPx, e.farScale)); } catch (x) { }
        if (on) { pearl.pop = Math.max(pearl.pop, 0.6); return; }
        try { if (e && hitShell(ev.clientX, ev.clientY, e.vw, e.toPx, e.farScale)) return; } catch (x) { }
        if (S.scene && S.scene.name !== 'fetch') stop(false);
        else if (!S.scene) S.freeT = Math.min(S.freeT, Math.max(0, S.nextIn - T.TOUCH));
    }, true);
    function keyFlick() {
        const e = S.env, j = J(), st = j && j.state && j.state(); if (!e || !st || !st.on || st.holo || !pearl.here || busy() || !pearl.mat || pearl.mat.opacity < 0.5) return false;   /* only while the pearl is there to see: not in the ride, not under a sheet */
        const q = e.toPx(pearl.p, e.vw); tap(q[0], q[1], e.vw, e.fromPx); return true;
    }
    D.addEventListener('keydown', ev => { if (ev.metaKey || ev.ctrlKey || ev.altKey || !(ev.key === 'p' || ev.key === 'P')) return; const t = ev.target; if (t && /INPUT|TEXTAREA|SELECT/.test(t.tagName)) return; keyFlick(); });
    let tries = 0; (function boot() { const j = J(); if (j && j.props && j.play) { j.props.add(pearl); if (SHELL_AT_HOME) j.props.add(shell); return; } if (++tries < 240) setTimeout(boot, 500); })();
    W.LowiJellyThings = Object.assign({}, core, {   /* round 2: core first, so flick() is the key's flick (core's pure flick hid it and threw) */
        state: () => ({ act: S.actIn > 0 ? S.actName : '', acted: S.acts, here: pearl.here, p: pearl.p.slice(), ro: pearl.sp ? pearl.sp.renderOrder : BEHIND, her: pearl.held && S.box ? { l: Math.round(S.box.l), r: Math.round(S.box.r), t: Math.round(S.box.t), b: Math.round(S.box.b), ax: Math.round(S.box.ax) } : null, px: (() => { try { const e = S.env; if (!e || !e.toPx) return null; const q = e.toPx(pearl.p, e.vw); return { x: Math.round(q[0]), y: Math.round(q[1]), r: Math.round(P.R * P.SEEN * (pearl.held ? P.HELD : 1) * e.vw.r.height / 2 * e.farScale(pearl.p[2])) };   /* r: its rim (its glow reaches GLOW times further) */ } catch (x) { return null; } })(), v: pearl.v.slice(), held: pearl.held, shown: pearl.mat ? +pearl.mat.opacity.toFixed(2) : 0, bumps: pearl.bumps, scene: S.scene ? S.scene.name : '', beat: S.scene ? S.scene.i : -1, last: S.last,
            next: Math.max(0, +(S.nextIn - S.freeT).toFixed(1)), fetchIn: +S.fetchIn.toFixed(2), met: S.st.met.pearl | 0, fetched: S.st.n.pearl | 0, got: S.st.got.pearl || '',
            shell: { here: shell.here, p: shell.p.slice(), fall: shell.fall, notes: shell.notes, bumps: shell.bumps, met: S.st.met.shell | 0, got: S.st.got.shell || '', shown: shell.mat ? +shell.mat.opacity.toFixed(2) : 0, yours: S.yours }, coming: S.coming, gap: S.gap && S.gap.gap < 1e8 ? Math.round(S.gap.gap) : null }),
        flick: keyFlick,
        /* the tests and the Studio: let the shell come now, whatever the day */
        bring: id => { if (!SHELL_AT_HOME || id !== 'shell' || shell.here) return false; S.coming = 'shell'; S.freeT = S.nextIn; return true; },
        /* play one of her scenes now (the Studio and the tests): 'discover', 'nudge', 'chase', 'carry' */
        scene: name => { if (S.scene) stop(false); return start(name); },
        act, acts: () => Object.keys(ACT), garden,
        /* jelly-garden.js: a colour drop to stir in now (her page and the garden page have just stepped aside). false = not free yet */
        mix: () => { const e = S.env; if (!e || !free(e)) return false; if (S.scene) stop(false); S.alone = 0; return start('garden:mix'); }
    });
})();
