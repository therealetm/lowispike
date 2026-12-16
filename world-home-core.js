/* LOWiSPIKE world-first Home: pure helpers (Oct 15).
   Auras replace the old wardrobe (a cell wears light, not hats), cell-native growth names, the region "hero view"
   (which way the camera faces when you arrive in a region) and the zoom-out toggle. No DOM here, so node tests can load it. */
(function (root) {
    'use strict';
    /* A cell wears light: membrane glow colours, unlocked by the same XP the herb always used. */
    const AURAS = [
        { id: 'dew', xp: 0, a: '#7ff3d6', b: '#3fc7c9', n: ['Morning dew', 'Morgentau', 'Rocío'], d: ['Soft mint, your starting light.', 'Sanftes Mint, dein Startlicht.', 'Menta suave, tu luz inicial.'] },
        { id: 'ocean', xp: 60, a: '#7cc8ff', b: '#3d7bff', n: ['Ocean', 'Ozean', 'Océano'], d: ['Calm deep blue.', 'Ruhiges Tiefblau.', 'Azul profundo y tranquilo.'] },
        { id: 'gold', xp: 150, a: '#ffd36e', b: '#ff9f43', n: ['Gold flow', 'Goldfluss', 'Flujo dorado'], d: ['Warm golden glow.', 'Warmes goldenes Leuchten.', 'Brillo dorado y cálido.'] },
        { id: 'coral', xp: 300, a: '#ff9aa8', b: '#ff5f7e', n: ['Coral', 'Koralle', 'Coral'], d: ['Rosy, alive.', 'Rosig und lebendig.', 'Rosado y vivo.'] },
        { id: 'violet', xp: 500, a: '#c8a6ff', b: '#8a5cff', n: ['Stardust', 'Sternenstaub', 'Polvo de estrellas'], d: ['Violet with a sparkle.', 'Violett mit Funkeln.', 'Violeta con destellos.'] },
        { id: 'aurora', xp: 800, a: '#8affc1', b: '#b07cff', n: ['Aurora', 'Polarlicht', 'Aurora'], d: ['Green fading into violet.', 'Grün, das in Violett fließt.', 'Verde que fluye a violeta.'] },
        { id: 'sun', xp: 1500, a: '#fff2a8', b: '#ffc23d', n: ['Sun core', 'Sonnenkern', 'Núcleo solar'], d: ['Bright as noon.', 'Hell wie Mittag.', 'Brillante como el mediodía.'] },
        { id: 'nebula', xp: 3000, a: '#ffb3f0', b: '#5ad1ff', n: ['Nebula', 'Nebel', 'Nebulosa'], d: ['For legends only.', 'Nur für Legenden.', 'Solo para leyendas.'] }
    ];
    /* Aura shop step 1 (Oct 22 2026, Emmanuel: "more impressive bubbles ... locked, then unlocked with XP points they can spend").
       Spending must never lower the level or the leaderboard, so the shop uses Sparks, not XP: every XP gain is also a spark
       (1:1, so the same fair-play caps), and a spark spent is gone while the XP stays. Sparks = total XP - sparks spent, so an
       existing user starts with sparks equal to the XP they already have (the back-fill), and an XP gain that is taken back
       (a deleted log) takes its spark back too. The 8 glows above stay level rewards (free at their XP, Nebula at 3000 XP =
       Legend): nothing anyone already wears gets a price tag. These animated auras are the ones you buy. */
    const SHOP = [
        { id: 'ember', sp: 250, fx: 'ember', a: '#ffb36b', b: '#ff4d2e', n: ['Ember', 'Glut', 'Brasa'], d: ['Warm sparks rise from her membrane.', 'Warme Funken steigen von ihrer Membran auf.', 'Chispas cálidas suben de su membrana.'] },
        { id: 'orbs', sp: 500, fx: 'orbs', a: '#9ef7ff', b: '#5a8cff', n: ['Orbiting orbs', 'Kreisende Kugeln', 'Orbes en órbita'], d: ['Three little orbs circle her.', 'Drei kleine Kugeln kreisen um sie.', 'Tres orbes pequeños giran a su alrededor.'] },
        { id: 'trail', sp: 900, fx: 'trail', a: '#fff3b0', b: '#5AA9FF', n: ['Stardust trail', 'Sternenstaub-Spur', 'Estela de polvo estelar'], d: ['Glitter follows her when she swims.', 'Glitzer folgt ihr, wenn sie schwimmt.', 'Purpurina la sigue cuando nada.'] },
        { id: 'electric', sp: 1400, fx: 'electric', a: '#b8f4ff', b: '#4f7bff', n: ['Electric', 'Elektrisch', 'Eléctrica'], d: ['Crackling arcs of light.', 'Knisternde Lichtbogen.', 'Arcos de luz que chisporrotean.'] },
        { id: 'prism', sp: 2000, fx: 'prism', a: '#ffd1f2', b: '#8be9ff', n: ['Prism', 'Prisma', 'Prisma'], d: ['Light breaks into a rainbow around her.', 'Licht bricht sich als Regenbogen um sie.', 'La luz se rompe en un arcoíris a su alrededor.'] },
        { id: 'galaxy', sp: 3000, fx: 'galaxy', a: '#8FE7FF', b: '#0A3A8F', n: ['Galaxy', 'Galaxie', 'Galaxia'], d: ['A swirling star field inside her.', 'Ein wirbelndes Sternenfeld in ihr.', 'Un campo de estrellas girando dentro de ella.'] }
    ];
    /* Step 2 hooks (not built yet, see MAYA-HANDOFF.md): bubble size and shape are their own unlockables, bought with the same
       sparks and saved in the same wallet (wallet.size / wallet.shape = the one picked, wallet.own = every id bought). */
    const SIZES = [
        { id: 'size:m', kind: 'size', sp: 0, scale: 1, n: ['Normal', 'Normal', 'Normal'] },
        { id: 'size:l', kind: 'size', sp: 600, scale: 1.12, n: ['Big', 'Groß', 'Grande'] },
        { id: 'size:xl', kind: 'size', sp: 1500, scale: 1.24, n: ['Huge', 'Riesig', 'Enorme'] }
    ];
    const SHAPES = [
        { id: 'shape:round', kind: 'shape', sp: 0, n: ['Round', 'Rund', 'Redonda'] },
        { id: 'shape:square', kind: 'shape', sp: 800, n: ['Square', 'Quadrat', 'Cuadrada'] },
        { id: 'shape:rect', kind: 'shape', sp: 800, n: ['Rectangle', 'Rechteck', 'Rectángulo'] },
        { id: 'shape:triangle', kind: 'shape', sp: 1200, n: ['Triangle', 'Dreieck', 'Triángulo'] },
        { id: 'shape:diamond', kind: 'shape', sp: 2500, n: ['Diamond', 'Diamant', 'Diamante'] },
        { id: 'shape:gem', kind: 'shape', sp: 4000, n: ['Gem cut', 'Edelsteinschliff', 'Talla de gema'] }
    ];
    const PRICE = {};
    SHOP.forEach(a => { PRICE[a.id] = a.sp; });
    SIZES.concat(SHAPES).forEach(a => { if (a.sp) PRICE[a.id] = a.sp; });
    /* the wallet: { spent, own: [ids bought], size, shape }; anything odd is cleaned, never trusted */
    function wallet(w) {
        w = w && typeof w === 'object' ? w : {};
        const own = Array.isArray(w.own) ? w.own.filter((id, i, a) => typeof id === 'string' && PRICE[id] && a.indexOf(id) === i) : [];
        const spent = own.reduce((s, id) => s + PRICE[id], 0);
        return { v: 1, spent: Math.max(spent, Math.floor(+w.spent || 0)), own, size: typeof w.size === 'string' ? w.size : '', shape: typeof w.shape === 'string' ? w.shape : '' };
    }
    /* sparks you can spend: every XP ever earned minus what you spent (never below 0) */
    function sparks(xp, w) { return Math.max(0, Math.floor(Math.max(0, +xp || 0)) - wallet(w).spent); }
    /* buy: pure, returns a new wallet. XP is only read, never changed, so the level and the leaderboard stay where they are. */
    function buy(w, id, xp) {
        const cw = wallet(w), price = PRICE[id];
        if (!price) return { ok: false, why: 'unknown', wallet: cw, need: 0 };
        if (cw.own.indexOf(id) >= 0) return { ok: false, why: 'owned', wallet: cw, need: 0 };
        const have = sparks(xp, cw);
        if (have < price) return { ok: false, why: 'short', wallet: cw, need: price - have };
        const out = wallet(Object.assign({}, cw, { own: cw.own.concat(id), spent: cw.spent + price }));
        return { ok: true, why: '', wallet: out, need: 0, left: sparks(xp, out) };
    }
    /* THE level table (Misty's level, the growth map, herb-config stages, care board, Forms, toasts all read it).
       Oct 22, 2026 evolution step 1 (Emmanuel: "I'm leveling up too fast. We need more levels. After level 10, it should go up to 25."):
       25 levels. Levels 1-6 keep their XP (the first days stay quick), 7-9 take a little longer, 10 is unchanged, and every level
       from 11 to 25 is 2-4 weeks of daily use (a regular day earns about 250 XP; math in MAYA-HANDOFF.md, "Evolution plan").
       evo: the evolution stage reached at that level (1-5 at levels 5, 10, 15, 20, 25), 0 elsewhere.
       Hooks for later steps, read through hooks(L) and left empty on purpose: stats (swim speed, shot strength, world-to-world
       speed per level), powers (e.g. the spike magnet, full at 25) and the Home bubble's look per evolution stage. */
    const STAGES = [
        /* 9 Dec 2026 (coordinator: one vocabulary): every level is named after the form she has at it, the six forms of the new body
           (companion-portrait.js FORM_NAME, since 14 Dec 2026: Jellybud 1-4, Bloomedusa 5-9, Floramedusa 10-14, Celestial Bloom 15-19,
           Radiant Celestial Bloom 20-24, Aurora Medusa 25; Emmanuel "nuked" the Puffcell egg, so she starts as the jellyfish with a face,
           every form moved down one and a new last form came on top; XP and levels are unchanged); "Level N" stays the number. The old names (Spark, Bright cell, Star cell ... Cosmos) are gone, and the
           lines that described the old body (blades, horns, wings) say what the new one does. */
        { xp: 0, n: ['Jellybud', 'Jellybud', 'Jellybud'], d: ['A soft dome with a face and a frill.', 'Eine weiche Kuppel mit Gesicht und Rüschen.', 'Una cúpula suave con cara y volantes.'] },
        { xp: 100, n: ['Jellybud', 'Jellybud', 'Jellybud'], d: ['Your membrane gets its first shimmer.', 'Deine Membran bekommt ihren ersten Schimmer.', 'Tu membrana recibe su primer brillo.'] },
        { xp: 300, n: ['Jellybud', 'Jellybud', 'Jellybud'], d: ['Stronger light, calmer flow.', 'Stärkeres Licht, ruhigerer Fluss.', 'Más luz, flujo más tranquilo.'] },
        { xp: 700, n: ['Jellybud', 'Jellybud', 'Jellybud'], d: ['Your frill swings wider when you swim.', 'Deine Rüschen schwingen weiter, wenn du schwimmst.', 'Tus volantes se abren más al nadar.'] },
        { xp: 1500, evo: 1, n: ['Bloomedusa', 'Bloomedusa', 'Bloomedusa'], d: ['A petal bell with ribbon arms and long tentacles.', 'Eine Blütenglocke mit Bänderarmen und langen Tentakeln.', 'Una campana de pétalos con brazos de cinta y tentáculos largos.'] },
        { xp: 3000, n: ['Bloomedusa', 'Bloomedusa', 'Bloomedusa'], d: ['Your glow grows brighter.', 'Dein Leuchten wird heller.', 'Tu brillo se vuelve más intenso.'] },
        { xp: 5000, n: ['Bloomedusa', 'Bloomedusa', 'Bloomedusa'], d: ['Your colours get deeper.', 'Deine Farben werden tiefer.', 'Tus colores se vuelven más intensos.'] },
        { xp: 7500, n: ['Bloomedusa', 'Bloomedusa', 'Bloomedusa'], d: ['Your light beats in a steady pulse.', 'Dein Licht schlägt in einem ruhigen Puls.', 'Tu luz late con un pulso firme.'] },
        { xp: 10500, n: ['Bloomedusa', 'Bloomedusa', 'Bloomedusa'], d: ['Your bell starts to open like a flower.', 'Deine Glocke öffnet sich langsam wie eine Blüte.', 'Tu campana empieza a abrirse como una flor.'] },
        { xp: 14000, evo: 2, n: ['Floramedusa', 'Floramedusa', 'Floramedusa'], d: ['An open lotus around her big round head.', 'Ein offener Lotus um ihren großen runden Kopf.', 'Un loto abierto alrededor de su gran cabeza redonda.'] },
        { xp: 17500, n: ['Floramedusa', 'Floramedusa', 'Floramedusa'], d: ['Your glow splits into every colour.', 'Dein Leuchten bricht sich in alle Farben.', 'Tu brillo se abre en todos los colores.'] },
        { xp: 21200, n: ['Floramedusa', 'Floramedusa', 'Floramedusa'], d: ['Your membrane turns clear and hard as crystal.', 'Deine Membran wird klar und fest wie Kristall.', 'Tu membrana se vuelve clara y dura como el cristal.'] },
        { xp: 25100, n: ['Floramedusa', 'Floramedusa', 'Floramedusa'], d: ['Sparks crackle along your edges.', 'Funken knistern an deinen Rändern.', 'Chispas crepitan por tus bordes.'] },
        { xp: 29200, n: ['Floramedusa', 'Floramedusa', 'Floramedusa'], d: ['Small lights start to circle you.', 'Kleine Lichter beginnen, dich zu umkreisen.', 'Pequeñas luces empiezan a girar a tu alrededor.'] },
        { xp: 33500, evo: 3, n: ['Celestial Bloom', 'Celestial Bloom', 'Celestial Bloom'], d: ['A shining planet head on a double lotus, with star trails.', 'Ein leuchtender Planetenkopf auf einem Doppellotus, mit Sternschweifen.', 'Una cabeza de planeta brillante sobre un loto doble, con estelas de estrellas.'] },
        { xp: 38000, n: ['Celestial Bloom', 'Celestial Bloom', 'Celestial Bloom'], d: ['A beam of light runs right through you.', 'Ein Lichtstrahl geht mitten durch dich.', 'Un rayo de luz te atraviesa.'] },
        { xp: 42700, n: ['Celestial Bloom', 'Celestial Bloom', 'Celestial Bloom'], d: ['You shine from the highest point of the sky.', 'Du strahlst vom höchsten Punkt des Himmels.', 'Brillas desde lo más alto del cielo.'] },
        { xp: 47600, n: ['Celestial Bloom', 'Celestial Bloom', 'Celestial Bloom'], d: ['Flames of light rise around you.', 'Flammen aus Licht steigen um dich auf.', 'Llamas de luz se alzan a tu alrededor.'] },
        { xp: 52700, n: ['Celestial Bloom', 'Celestial Bloom', 'Celestial Bloom'], d: ['The sky itself seems to follow you.', 'Der Himmel selbst scheint dir zu folgen.', 'El cielo mismo parece seguirte.'] },
        { xp: 58000, evo: 4, n: ['Radiant Celestial Bloom', 'Radiant Celestial Bloom', 'Radiant Celestial Bloom'], d: ['All of it, with a crown of light.', 'Alles davon, mit einer Krone aus Licht.', 'Todo eso, con una corona de luz.'] },
        { xp: 63500, n: ['Radiant Celestial Bloom', 'Radiant Celestial Bloom', 'Radiant Celestial Bloom'], d: ['Your light no longer fades.', 'Dein Licht verblasst nicht mehr.', 'Tu luz ya no se apaga.'] },
        { xp: 69200, n: ['Radiant Celestial Bloom', 'Radiant Celestial Bloom', 'Radiant Celestial Bloom'], d: ['Stars gather in your wake.', 'Sterne sammeln sich hinter dir.', 'Las estrellas se reúnen a tu paso.'] },
        { xp: 75100, n: ['Radiant Celestial Bloom', 'Radiant Celestial Bloom', 'Radiant Celestial Bloom'], d: ['New light is born wherever you swim.', 'Wo du schwimmst, entsteht neues Licht.', 'Donde nadas nace luz nueva.'] },
        { xp: 81200, n: ['Radiant Celestial Bloom', 'Radiant Celestial Bloom', 'Radiant Celestial Bloom'], d: ['Northern light starts to shimmer around you.', 'Nordlicht beginnt, um dich zu schimmern.', 'La aurora boreal empieza a brillar a tu alrededor.'] },
        { xp: 87500, evo: 5, n: ['Aurora Medusa', 'Aurora Medusa', 'Aurora Medusa'], d: ['Veils of northern light and a double crown. Her last form.', 'Schleier aus Nordlicht und eine doppelte Krone. Ihre letzte Form.', 'Velos de aurora boreal y una doble corona. Su última forma.'] }
    ];
    STAGES.forEach(s => { s.evo = s.evo || 0; });
    const MAX_LEVEL = STAGES.length;
    const EVO_LEVELS = STAGES.map((s, i) => s.evo ? i + 1 : 0).filter(Boolean); /* [5, 10, 15, 20, 25] */
    /* the level (1-based) where evolution stage k (1-5) arrives, and the evolution stage a level has reached (0 before level 5) */
    function evoLevel(k) { return EVO_LEVELS[k - 1] || 0; }
    function evoOf(L) { let e = 0; for (let i = 0; i < Math.min(MAX_LEVEL, L | 0); i++) if (STAGES[i].evo) e = STAGES[i].evo; return e; }
    /* hooks for evolution steps 2-5 (see MAYA-HANDOFF.md "Evolution plan"): empty until those steps fill them */
    const HOOKS = { stats: null, powers: [], bubble: null };
    function hooks(L) { L = Math.max(1, Math.min(MAX_LEVEL, L | 0)); return { level: L, evo: evoOf(L), stats: HOOKS.stats ? HOOKS.stats(L) : null, powers: HOOKS.powers.filter(p => L >= p.lv), bubble: HOOKS.bubble ? HOOKS.bubble(evoOf(L)) : null }; }
    /* ---------- the fair-play floor for the curve change (Oct 22, 2026) ----------
       Before this, the XP for levels 1-10 was OLD_XP. Nobody loses XP; the level is worked out again from total XP. Someone whose
       level would drop keeps the old level as a floor until the new curve passes it (only XP between 4,500-5,000, 7,000-7,500 and
       10,000-10,500 is affected). Stored once per phone; only YOUR level reads it (mine = true), never another member's. */
    const OLD_XP = [0, 100, 300, 700, 1500, 3000, 4500, 7000, 10000, 14000];
    const CURVE = 2, CURVE_KEY = 'lowi.lvCurve', FLOOR_KEY = 'lowi.lvFloor';
    function curveLevel(xp, table) { xp = Math.max(0, +xp || 0); const t = table || STAGES.map(s => s.xp); let i = 0; while (i < t.length - 1 && xp >= t[i + 1]) i++; return i + 1; }
    function floorFor(xp) { const was = curveLevel(xp, OLD_XP), now = curveLevel(xp); return was > now ? was : 0; }
    const LS = () => { try { return root.localStorage || null; } catch (e) { return null; } };
    function migrate(xp, store) {
        const ls = store || LS(); if (!ls) return 0;
        try {
            if (+ls.getItem(CURVE_KEY) >= CURVE) return +ls.getItem(FLOOR_KEY) || 0;
            const f = floorFor(xp);
            if (f) ls.setItem(FLOOR_KEY, String(f)); else ls.removeItem(FLOOR_KEY);
            ls.setItem(CURVE_KEY, String(CURVE));
            return f;
        } catch (e) { return 0; }
    }
    /* your floor right now: gone for good once the curve level reaches it */
    function myFloor(xp, store) {
        const ls = store || LS(); if (!ls) return 0;
        try {
            const f = +ls.getItem(FLOOR_KEY) || 0; if (!f) return 0;
            if (curveLevel(xp) >= f) { ls.removeItem(FLOOR_KEY); return 0; }
            return Math.min(MAX_LEVEL, f);
        } catch (e) { return 0; }
    }
    const ix = l => ({ de: 1, es: 2 })[l] || 0;
    const pick = (arr, l) => arr[ix(l)] || arr[0];
    const ALL = AURAS.concat(SHOP);
    function aura(id) { return ALL.find(a => a.id === id) || AURAS[0]; }
    /* a level glow is yours at its XP; a shop aura is yours once bought (w = the sparks wallet) */
    function owns(id, xp, w) {
        const a = AURAS.find(x => x.id === id); if (a) return (+xp || 0) >= a.xp;
        const s = SHOP.find(x => x.id === id); return !!s && wallet(w).own.indexOf(id) >= 0;
    }
    /* a saved aura only counts while it is unlocked; anything else falls back to the starter light */
    function cleanAura(id, xp, w) { return owns(id, xp, w) ? id : AURAS[0].id; }
    function auraItems(xp, cur, w) {
        xp = +xp || 0; cur = cleanAura(cur, xp, w);
        return AURAS.map(a => ({ id: a.id, xp: a.xp, a: a.a, b: a.b, n: a.n, d: a.d, status: a.id === cur ? 'on' : xp >= a.xp ? 'ready' : 'locked', left: Math.max(0, a.xp - xp) }));
    }
    /* the shop cards: price, whether you can pay it now and how many sparks are still missing */
    function shopItems(xp, cur, w) {
        const cw = wallet(w), have = sparks(xp, cw); cur = cleanAura(cur, xp, cw);
        return SHOP.map(a => { const own = cw.own.indexOf(a.id) >= 0; return { id: a.id, sp: a.sp, fx: a.fx, a: a.a, b: a.b, n: a.n, d: a.d, status: a.id === cur ? 'on' : own ? 'ready' : 'locked', afford: !own && have >= a.sp, need: own ? 0 : Math.max(0, a.sp - have) }; });
    }
    /* stage(xp): the level for any XP. stage(xp, true): YOUR level (keeps the fair-play floor); a number is a floor level. */
    function stage(xp, mine) {
        xp = Math.max(0, +xp || 0); let i = 0;
        STAGES.forEach((s, k) => { if (xp >= s.xp) i = k; });
        const base = i, f = mine === true ? myFloor(xp) : (+mine || 0);
        if (f > i + 1) i = Math.min(MAX_LEVEL, f) - 1;
        const next = STAGES[i + 1] || null, cur = STAGES[i], from = STAGES[base].xp;
        const pct = next ? Math.max(0, Math.min(1, (xp - from) / (next.xp - from))) : 1;
        return { index: i, cur, next, pct, left: next ? Math.ceil(next.xp - xp) : 0, evo: evoOf(i + 1), floored: i > base };
    }
    /* ---------- hero view: when you arrive in a region, face its prettiest part ----------
       samples: [[x,y,z,w], ...] relative to the region centre (w = how much that piece is worth looking at).
       Scores a ring of view directions by the weight inside a cone around each one (nearer pieces count more),
       keeps the camera fairly level, and returns the direction plus how far to slide the orbit target towards it
       so the cluster sits a few units in front of the lens instead of far away in the fog. */
    function heroView(samples, o) {
        o = o || {};
        const cone = Math.cos((o.coneDeg || 34) * Math.PI / 180), maxPitch = o.maxPitch != null ? o.maxPitch : 0.55, n = o.dirs || 120,
            camDist = o.camDist || 2.6, want = o.want || 5;
        const pts = [];
        for (const s of samples || []) {
            const x = +s[0], y = +s[1], z = +s[2], w = s[3] == null ? 1 : +s[3], d = Math.hypot(x, y, z);
            if (!(d > 0.05) || !isFinite(d) || !(w > 0)) continue;
            pts.push([x / d, y / d, z / d, d, w / (1 + Math.pow(d / 9, 2))]);
        }
        if (!pts.length) return null;
        let best = null;
        const golden = Math.PI * (3 - Math.sqrt(5));
        for (let i = 0; i < n; i++) {
            const y = 1 - (i + 0.5) / n * 2, r = Math.sqrt(1 - y * y), th = golden * i;
            if (Math.abs(Math.asin(y)) > maxPitch) continue;
            const dx = Math.cos(th) * r, dz = Math.sin(th) * r;
            let sc = 0;
            for (const p of pts) { const c = p[0] * dx + p[1] * y + p[2] * dz; if (c > cone) sc += p[4] * (c - cone) / (1 - cone); }
            if (!best || sc > best.score) best = { dir: [dx, y, dz], score: sc };
        }
        if (!best || !(best.score > 0)) return null;
        const inCone = pts.filter(p => p[0] * best.dir[0] + p[1] * best.dir[1] + p[2] * best.dir[2] > cone).map(p => p[3]).sort((a, b) => a - b);
        const med = inCone.length ? inCone[Math.floor(inCone.length / 2)] : 0;
        const shift = Math.max(0, Math.min(Math.max(0, med - 3), med + camDist - want));
        return { dir: best.dir, score: best.score, median: med, shift };
    }
    /* camera rig angles that look along dir (the rig places the camera at target + dist * (sin y cos p, sin p, cos y cos p)) */
    function rigAngles(dir, pMax) {
        const x = -dir[0], y = -dir[1], z = -dir[2], lim = pMax == null ? 1.2 : pMax;
        return { yaw: Math.atan2(x, z), pitch: Math.max(-lim, Math.min(lim, Math.asin(Math.max(-1, Math.min(1, y))))) };
    }
    /* nearest equivalent angle, so a turn never spins the long way round */
    function nearAngle(from, to) { const t = Math.PI * 2; return to + Math.round((from - to) / t) * t; }
    /* zoom toggle: out to the whole world, or back in to the normal view */
    function zoomTarget(dist, minD, maxD, homeD) {
        const mid = (homeD + maxD) / 2;
        return dist > mid - 0.01 ? { to: homeD, out: false } : { to: maxD, out: true };
    }
    /* Oct 22 (E-man, iPhone screenshot of Misty leaving a world: "these white boxes are annoying ... That doesn't look cool"):
       a THREE.Points (or Sprite) with no texture draws every particle as a solid square. Her sparkle trail had none, so on the
       way out, with the camera right behind her, each sparkle became a big square, and additive mint over the light galaxy or
       a red planet adds up to solid white: a staircase of white boxes. Every particle is a soft round dot now (softDot), no
       sparkle is ever drawn bigger on screen than SPARK.MAX_PX (sparkTooBig: it simply ends), and with no texture there are no
       sparkles at all (never a square). On a light sky they blend normally, so they keep their colour instead of burning white. */
    const SPARK = { MAX_PX: 18, TEX: 64 };
    /* on-screen size (CSS px) of a size-attenuated point: three.js draws it size * (canvas height / 2) / depth */
    function sparkPx(size, halfH, depth) { return depth > 1e-6 ? (+size || 0) * (+halfH || 0) / depth : Infinity; }
    function sparkTooBig(size, halfH, depth, max) { return sparkPx(size, halfH, depth) > (max == null ? SPARK.MAX_PX : max); }
    /* a soft round white dot (tinted by the material colour); null if the canvas cannot draw, and then the caller draws nothing */
    function softDot(THREE, doc) {
        try {
            const d = doc || (typeof document !== 'undefined' ? document : null); if (!d || !THREE || !THREE.CanvasTexture) return null;
            const n = SPARK.TEX, h = n / 2, cv = d.createElement('canvas'); cv.width = cv.height = n;
            const x = cv.getContext && cv.getContext('2d'); if (!x || !x.createRadialGradient) return null;
            const g = x.createRadialGradient(h, h, 0, h, h, h);
            g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.22, 'rgba(255,255,255,.9)'); g.addColorStop(0.5, 'rgba(255,255,255,.32)'); g.addColorStop(1, 'rgba(255,255,255,0)');
            x.fillStyle = g; x.fillRect(0, 0, n, n);
            const t = new THREE.CanvasTexture(cv); t.needsUpdate = true; return t;
        } catch (e) { return null; }
    }
    /* never bigger than devPx device pixels on screen, however close it drifts to the camera: a min() on gl_PointSize in the points
       shader (three r160 points vertex shader). m.userData.capped says it took; until then the caller drops too-big sparkles. */
    function capPoints(m, devPx) {
        if (!m) return m;
        const ud = m.userData || (m.userData = {}), u = ud.maxPS || (ud.maxPS = { value: SPARK.MAX_PX * 2 });
        if (devPx > 0) u.value = devPx;
        if (ud.capHook) return m;
        ud.capHook = true;
        m.onBeforeCompile = sh => {
            const k = '#include <logdepthbuf_vertex>';
            if (!sh || typeof sh.vertexShader !== 'string' || sh.vertexShader.indexOf('gl_PointSize') < 0 || sh.vertexShader.indexOf(k) < 0) return;
            sh.uniforms.maxPS = u;
            sh.vertexShader = 'uniform float maxPS;\n' + sh.vertexShader.replace(k, 'gl_PointSize = min( gl_PointSize, maxPS );\n\t' + k);
            ud.capped = true;
        };
        m.customProgramCacheKey = () => 'lw-cap-ps';
        return m;
    }
    /* the blending a sparkle wants: glowing (additive) on a dark sky, plain alpha on a light one (additive light-on-light is white) */
    function sparkBlend(THREE, light) { return light ? THREE.NormalBlending : THREE.AdditiveBlending; }
    const api = { AURAS, SHOP, SIZES, SHAPES, PRICE, STAGES, MAX_LEVEL, EVO_LEVELS, OLD_XP, HOOKS, evoLevel, evoOf, hooks, curveLevel, floorFor, migrate, myFloor, pick, aura, owns, cleanAura, auraItems, shopItems, wallet, sparks, buy, stage, heroView, rigAngles, nearAngle, zoomTarget, SPARK, sparkPx, sparkTooBig, softDot, sparkBlend, capPoints };
    if (typeof module === 'object' && module.exports) module.exports = api;
    root.LowiWorldHomeCore = api;
})(typeof window !== 'undefined' ? window : globalThis);
