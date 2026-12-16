/* LOWiSPIKE jelly-garden (9 Dec 2026, Emmanuel: "what happened to the Animal Crossing logic ... plant and make their home even more
   unique ... Use the credits to buy stuff for their own home, to grow biopunk style"; and his standing brief: cell flowers and
   greenery, cell butterflies, "purchase with their points", "chemicals that change the stone ... or the water colour").

   The first slice of "your home grows and is yours", at Home in her aquarium (DECISIONS.md "your home grows"):
   - a garden bubble in Home's menu opens the Garden page (a full page): your sunbeams, your bag, seeds, cell butterflies and
     colour drops for the water, the stones and the leaves;
   - "Plant a seed" closes the page: a tap on the ground of her home puts the seed there. It grows by itself, one step a day, and
     one step more on every day something healthy was done (the day's sun has a point: sun-meter.js, the same signal her music
     shell waits for). Four kinds: cell flower, cell fern, glow moss, bubble coral. In plant mode a tap on a plant picks it up:
     the next tap on the ground moves it, "Take out" puts its seed back into your bag;
   - she notices a new seed and a plant that has grown (a short scene, jelly-things.js: her rules of speech), and visits them;
   - cell butterflies fly around your plants (they sit down at night); a drop tints his water, the stones or the glowing veins and
     your plants' leaves (home-stream.js tint()).
   What you pay with: sunbeams. They are not a new score: every day's sunbeams are the points of that day's sun (0 to 12, from
   meals, water, Moves, scans and rides: sun-meter.js model()), plus half the light a ride paid (stream-ride.js, src 'ride').
   They are read from the XP ledger and never written to it; buying spends sunbeams only (`spent` below), never XP, and no tap
   ever earns one. No real money in this slice (TICKETS.md).
   Everything is kept on this phone in one key, lowi.garden.v1 (DATA_CONTRACTS.md). Drawn in the world's own scene as sprites
   (one small picture per kind and size, shared by all plants of that kind), so a screen recording shows it. Without the 3D world
   (reduced motion, no WebGL, Save-Data, Calm) nothing here runs and the bubble is not shown.
   Pure helpers at the top are tested in tests/jelly-garden.test.cjs. */
(function () {
    'use strict';
    const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
    const KEY = 'lowi.garden.v1', DAY = /^\d{4}-\d{2}-\d{2}$/;
    /* EYE: the eye's height over his water (home-stream.js PANO.eye, metres); NEAR / FAR: how close and how far a seed can be put;
       GAP: room between two plants; MAX: plants in one garden; FLY_MAX: butterflies; KEEP: days whose sunbeams are still recounted;
       LOOK: days of growth made up for after a long time away; FRAME / BASE: where a plant stands in its picture */
    const G = { EYE: 1.6, NEAR: 1.25, FAR: 10, GAP: 0.2, MAX: 24, FLY_MAX: 6, KEEP: 45, LOOK: 45, FRAME: 0.83, BASE: 0.094, DAY_MAX: 12 };
    /* need: growth steps to be a seed, a sprout, young, full; h: how tall it is when full (metres); price in sunbeams */
    const KINDS = {
        flower: { price: 4, need: [0, 1, 3, 6], h: 0.62 },
        fern: { price: 4, need: [0, 1, 3, 5], h: 0.66 },
        moss: { price: 3, need: [0, 1, 2, 4], h: 0.34 },
        coral: { price: 6, need: [0, 1, 4, 8], h: 0.6 }
    };
    const KIND_IDS = Object.keys(KINDS);
    /* the birthday garden (gift() below): [kind, bank (-1 left, 1 right), metres ahead, how far out to the side (x = side * f * d)];
       MAX gift plants in all, FLIES butterflies at least, BIG how much taller a gift plant stands */
    const GIFT = { MAX: 20, FLIES: 4, BIG: 1.35, SPOTS: [['flower', -1, 2.5, 0.25], ['flower', 1, 2.6, 0.25], ['coral', -1, 3.3, 0.2], ['fern', 1, 3.5, 0.21], ['flower', -1, 4.4, 0.21], ['flower', 1, 4.7, 0.21], ['fern', -1, 5.9, 0.2], ['coral', 1, 6.2, 0.2], ['flower', -1, 7.8, 0.17], ['flower', 1, 8.1, 0.17]] };
    const GIFT_KEY = /^bday:\d{4}$/;
    const FLY = { price: 8 };
    /* colour drops: what they tint, and their colours (as seen on screen, 0..1) */
    const DROPS = {
        water: { rose: [1, 0.42, 0.68], gold: [1, 0.74, 0.3], violet: [0.66, 0.45, 1] },
        stone: { moon: [0.62, 0.8, 1], ember: [1, 0.42, 0.14], mint: [0.4, 0.92, 0.46] },
        leaf: { pink: [1, 0.45, 0.8], sun: [1, 0.82, 0.35], ice: [0.6, 0.9, 1] }
    };
    const PARTS = Object.keys(DROPS), DROP = { price: 6, k: { water: 0.8, stone: 1, leaf: 0.85 } };
    /* 9 Dec 2026 (Emmanuel: "Changing the colors of the stones ... looks lazy ... doesn't fit the world"): a stone drop is a material
       of his world, not a flat colour (home-stream.js homeTint: 1 moonstone, 2 ember rock, 3 moss stone) */
    const STONE_KIND = { moon: 1, ember: 2, mint: 3 };
    const DROP_IDS = PARTS.reduce((a, p) => a.concat(Object.keys(DROPS[p]).map(n => p + ':' + n)), []);

    /* ---------- days ---------- */
    const p2 = n => (n < 10 ? '0' : '') + n;
    const dayKey = t => { const d = new Date(t); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); };
    const dayNum = day => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day || ''); return m ? Math.round(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 864e5) : NaN; };
    const dayAdd = (day, n) => { const d = new Date((dayNum(day) + n) * 864e5); return d.getUTCFullYear() + '-' + p2(d.getUTCMonth() + 1) + '-' + p2(d.getUTCDate()); };
    const dayDiff = (a, b) => dayNum(b) - dayNum(a);
    /* noon of a local day (for sun-meter's model, which asks for a moment) */
    const noon = day => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3], 12).getTime() : 0; };

    /* ---------- what is kept ----------
       { v: 1,
         plants: [{ id, k (kind), x, z (where on the ground, metres from where you sit; z is negative ahead of you), g (growth
                    steps), at (the day it was planted), last (the last day its growth was counted), hb (the last day a healthy
                    action gave it a step), s (the size she has seen: -1 = she has not noticed it yet) }],
         bag: { flower: 1, ... } (seeds not planted yet), flies (butterflies), own: ['water:rose', ...] (drops bought),
         on: { water: 'rose', stone: '', leaf: '' } (drops in use), spent (sunbeams spent),
         bank: { base, days: { 'YYYY-MM-DD': sunbeams }, cut } (sunbeams earned: days older than KEEP are added up in base and
                 never counted again; cut is the last such day), n (the next plant's number),
         gifts: ['bday:2026', ...] (15 Dec 2026: the birthday gardens already given, one per birthday; a plant of one carries
                 gift: 'bday:2026', is full grown from the start, a little taller, and does not use up the 24 places) }
       A new garden starts with one cell flower seed in the bag: a gift, so nobody starts in front of an empty shop. */
    function blank() { return { v: 1, plants: [], bag: { flower: 1, fern: 0, moss: 0, coral: 0 }, flies: 0, own: [], on: { water: '', stone: '', leaf: '' }, spent: 0, bank: { base: 0, days: {}, cut: '' }, n: 1, gifts: [] }; }
    const int = (v, a, b) => { v = Math.floor(+v); return isFinite(v) ? clamp(v, a, b) : a; };
    function parse(raw) {
        let o = null; try { o = typeof raw === 'string' ? JSON.parse(raw || 'null') : raw; } catch (e) { o = null; }
        const out = blank();
        if (!o || typeof o !== 'object' || Array.isArray(o)) return out;
        out.bag.flower = 0;
        const seen = {};
        let own = 0, gifted = 0;
        for (const p of Array.isArray(o.plants) ? o.plants : []) {
            if (!p || typeof p !== 'object' || !KINDS[p.k] || !isFinite(+p.x) || !isFinite(+p.z)) continue;
            const gift = typeof p.gift === 'string' && GIFT_KEY.test(p.gift) ? p.gift : '';
            if (gift ? gifted >= GIFT.MAX : own >= G.MAX) continue;
            const id = typeof p.id === 'string' && /^p\d{1,6}$/.test(p.id) && !seen[p.id] ? p.id : ''; if (!id) continue;
            const d = Math.hypot(+p.x, +p.z); if (d < G.NEAR * 0.5 || d > G.FAR * 1.5) continue;
            seen[id] = 1; if (gift) gifted++; else own++;
            const q = { id, k: p.k, x: +(+p.x).toFixed(3), z: +(+p.z).toFixed(3), g: int(p.g, 0, 99), at: DAY.test(p.at) ? p.at : '', last: DAY.test(p.last) ? p.last : '', hb: DAY.test(p.hb) ? p.hb : '', s: int(p.s == null ? -1 : p.s, -1, 3) };
            if (gift) q.gift = gift;
            out.plants.push(q);
        }
        for (const k of Array.isArray(o.gifts) ? o.gifts : []) if (typeof k === 'string' && GIFT_KEY.test(k) && out.gifts.indexOf(k) < 0) out.gifts.push(k);
        if (o.bag && typeof o.bag === 'object') for (const k of KIND_IDS) out.bag[k] = int(o.bag[k], 0, 99);
        out.flies = int(o.flies, 0, G.FLY_MAX);
        for (const id of Array.isArray(o.own) ? o.own : []) if (DROP_IDS.indexOf(id) >= 0 && out.own.indexOf(id) < 0) out.own.push(id);
        if (o.on && typeof o.on === 'object') for (const part of PARTS) { const n = o.on[part]; if (typeof n === 'string' && out.own.indexOf(part + ':' + n) >= 0) out.on[part] = n; }
        out.spent = int(o.spent, 0, 1e7);
        const b = o.bank;
        if (b && typeof b === 'object') {
            out.bank.base = int(b.base, 0, 1e7); out.bank.cut = DAY.test(b.cut) ? b.cut : '';
            if (b.days && typeof b.days === 'object') for (const d of Object.keys(b.days).sort().slice(-(G.KEEP + 5))) if (DAY.test(d) && +b.days[d] > 0) out.bank.days[d] = int(b.days[d], 0, 99);
        }
        out.n = int(o.n, 1, 999999);
        for (const p of out.plants) out.n = Math.max(out.n, +p.id.slice(1) + 1);
        return out;
    }

    /* ---------- sunbeams ---------- */
    /* the local day a ledger entry counts for: its moment decides, the stamped day is only the fallback (sun-meter.js inDay) */
    function dayOf(e) { if (!e) return ''; if (+e.ts > 1e12) return dayKey(+e.ts); return typeof e.day === 'string' && DAY.test(e.day) ? e.day : ''; }
    /* half the light a ride paid (stream-ride.js pays 1 to 10 XP for a finished ride, the first three of a day) */
    function rideBeams(e) { return e && e.src === 'ride' && +e.amt > 0 ? Math.min(5, Math.ceil(+e.amt / 2)) : 0; }
    /* count the days again that may still change. sunPts(entries of one day, day) = that day's sun points (sun-meter.js model()).
       A day never loses sunbeams it once had (an entry that left the ledger takes nothing back). true = something changed */
    function bankSync(st, ledger, today, sunPts) {
        if (!st || !DAY.test(today || '')) return false;
        const cut = st.bank.cut || '', by = {}; let ch = false;
        for (const e of Array.isArray(ledger) ? ledger : []) { const d = dayOf(e); if (!d || d <= cut || d > today) continue; (by[d] = by[d] || []).push(e); }
        for (const d of Object.keys(by)) {
            let pts = 0; try { pts = clamp(Math.floor(+sunPts(by[d], d) || 0), 0, G.DAY_MAX); } catch (e) { pts = 0; }
            for (const e of by[d]) pts += rideBeams(e);
            if (pts > (st.bank.days[d] | 0)) { st.bank.days[d] = pts; ch = true; }
        }
        const lim = dayAdd(today, -G.KEEP);
        for (const d of Object.keys(st.bank.days)) if (d < lim) { st.bank.base += st.bank.days[d] | 0; delete st.bank.days[d]; ch = true; }
        if (lim > cut) { st.bank.cut = lim; ch = true; }
        return ch;
    }
    function earned(st) { let n = st.bank.base | 0; for (const d of Object.keys(st.bank.days)) n += st.bank.days[d] | 0; return n; }
    function balance(st) { return Math.max(0, earned(st) - (st.spent | 0)); }

    /* ---------- the shop ---------- */
    /* item: 'seed:flower', 'fly', 'drop:water:rose' */
    function priceOf(item) {
        const a = String(item || '').split(':');
        if (a[0] === 'seed' && KINDS[a[1]] && a.length === 2) return KINDS[a[1]].price;
        if (item === 'fly') return FLY.price;
        if (a[0] === 'drop' && DROP_IDS.indexOf(a[1] + ':' + a[2]) >= 0 && a.length === 3) return DROP.price;
        return 0;
    }
    /* { ok } or { ok: false, why: 'what' | 'have' (a drop you own, all the butterflies, a full bag) | 'beams', need (sunbeams missing) } */
    function buy(st, item) {
        const price = priceOf(item), a = String(item || '').split(':'); if (!price) return { ok: false, why: 'what' };
        if (item === 'fly' && st.flies >= G.FLY_MAX) return { ok: false, why: 'have' };
        if (a[0] === 'drop' && st.own.indexOf(a[1] + ':' + a[2]) >= 0) return { ok: false, why: 'have' };
        if (a[0] === 'seed' && st.bag[a[1]] >= 99) return { ok: false, why: 'have' };
        const bal = balance(st); if (bal < price) return { ok: false, why: 'beams', need: price - bal };
        st.spent += price;
        if (a[0] === 'seed') st.bag[a[1]]++;
        else if (item === 'fly') st.flies++;
        else { st.own.push(a[1] + ':' + a[2]); st.on[a[1]] = a[2]; }   /* a new drop is put in at once */
        return { ok: true, price };
    }
    /* put a drop you own in ('' = his own colours again) */
    function use(st, part, name) {
        if (PARTS.indexOf(part) < 0) return false;
        if (name && st.own.indexOf(part + ':' + name) < 0) return false;
        st.on[part] = name || ''; return true;
    }
    /* the tints for home-stream.js: [r, g, b, strength] in linear light, strength 0 = his own colours */
    function tints(st) {
        const out = {};
        for (const part of PARTS) { const c = DROPS[part][st.on[part]]; out[part] = c ? [Math.pow(c[0], 2.2), Math.pow(c[1], 2.2), Math.pow(c[2], 2.2), DROP.k[part]] : [1, 1, 1, 0]; }
        out.kind = STONE_KIND[st.on.stone] || 0;
        return out;
    }

    /* ---------- growing ---------- */
    function stage(p) { const need = KINDS[p.k].need; let s = 0; for (let i = 1; i < need.length; i++) if (p.g >= need[i]) s = i; return s; }
    /* one step for every new day, and one more for every day something healthy was done (once a day; today's counts at once) */
    function grow(p, today, healthy) {
        if (!DAY.test(today || '')) return p;
        const from = DAY.test(p.last) ? p.last : today, n = dayDiff(from, today);
        if (!(n >= 0)) return p;   /* the clock went back: nothing is taken away */
        for (let i = Math.min(n, G.LOOK); i >= 0; i--) {
            const d = dayAdd(today, -i);
            if (d > from) p.g++;
            if (d > (p.hb || '') && d >= (p.at || '') && healthy(d)) { p.g++; p.hb = d; }
        }
        p.last = today; p.g = Math.min(99, p.g); return p;
    }
    /* all of them; the days with sunbeams are the healthy ones. Returns the plants that got bigger: [{ id, from, to }] */
    function tend(st, today) {
        const out = [], healthy = d => (st.bank.days[d] | 0) > 0;
        for (const p of st.plants) { const a = stage(p), g0 = p.g, l0 = p.last; grow(p, today, healthy); const b = stage(p); if (b > a) out.push({ id: p.id, from: a, to: b }); else if (p.g !== g0 || p.last !== l0) out.changed = true; }
        if (out.length) out.changed = true;
        return out;
    }
    /* "3 to 6": the days until it is full, with a healthy action every day and with none */
    function fullIn(kind) { const n = KINDS[kind].need[3]; return [Math.ceil(n / 2), n]; }

    /* ---------- the ground of her home ---------- */
    /* v: Home's view { yaw, pitch, tanX, tanY, eo: [x, y, z] (the eye's small drift, metres) } (home-stream.js view()) */
    function basis(v) {
        const cy = Math.cos(v.yaw), sy = Math.sin(v.yaw), cp = Math.cos(v.pitch), sp = Math.sin(v.pitch);
        return { F: [sy * cp, sp, -cy * cp], R: [cy, 0, sy], U: [-sy * sp, cp, cy * sp], eo: v.eo || [0, 0, 0] };
    }
    /* where a touch (nx, ny: -1..1 across the picture, y up) meets the ground: { x, z, d } or null (the sky, too near, too far) */
    function ground(nx, ny, v) {
        const b = basis(v), a = nx * v.tanX, c = ny * v.tanY, dx = b.F[0] + b.R[0] * a + b.U[0] * c, dy = b.F[1] + b.R[1] * a + b.U[1] * c, dz = b.F[2] + b.R[2] * a + b.U[2] * c;
        if (!(dy < -0.03)) return null;
        const t = (-G.EYE - b.eo[1]) / dy, x = b.eo[0] + dx * t, z = b.eo[2] + dz * t, d = Math.hypot(x, z);
        if (!(d >= G.NEAR && d <= G.FAR)) return null;
        return { x: +x.toFixed(3), z: +z.toFixed(3), d };
    }
    /* and back: where a point h metres over the ground at (x, z) is in the picture: { nx, ny, f (metres ahead) } or null (behind you) */
    function project(x, h, z, v) {
        const b = basis(v), qx = x - b.eo[0], qy = -G.EYE + h - b.eo[1], qz = z - b.eo[2], f = qx * b.F[0] + qy * b.F[1] + qz * b.F[2];
        if (!(f > 0.35)) return null;
        return { nx: (qx * b.R[0] + qz * b.R[2]) / f / v.tanX, ny: (qx * b.U[0] + qy * b.U[1] + qz * b.U[2]) / f / v.tanY, f };
    }
    /* may something stand at (x, z)? '' = yes; 'far' = not on the ground you can reach, 'close' = another plant is there */
    function spotFree(st, x, z, skipId) {
        const d = Math.hypot(x, z); if (!(d >= G.NEAR && d <= G.FAR)) return 'far';
        for (const p of st.plants) if (p.id !== skipId && Math.hypot(p.x - x, p.z - z) < G.GAP * (1 + d * 0.12)) return 'close';
        return '';
    }
    /* a seed from the bag goes into the ground: the plant, or { why: 'bag' | 'full' | 'far' | 'close' } */
    function plant(st, kind, x, z, today) {
        if (!KINDS[kind] || !(st.bag[kind] > 0)) return { why: 'bag' };
        if (st.plants.filter(q => !q.gift).length >= G.MAX) return { why: 'full' };
        const why = spotFree(st, x, z); if (why) return { why };
        st.bag[kind]--;
        const p = { id: 'p' + st.n++, k: kind, x: +x.toFixed(3), z: +z.toFixed(3), g: 0, at: today, last: today, hb: '', s: -1 };
        st.plants.push(p); return p;
    }
    function move(st, id, x, z) { const p = st.plants.find(q => q.id === id); if (!p) return { why: 'what' }; const why = spotFree(st, x, z, id); if (why) return { why }; p.x = +x.toFixed(3); p.z = +z.toFixed(3); return p; }
    /* taken out: its seed is back in the bag (what you paid for is never lost; it starts again as a seed) */
    function remove(st, id) { const i = st.plants.findIndex(q => q.id === id); if (i < 0) return false; const p = st.plants.splice(i, 1)[0]; st.bag[p.k] = Math.min(99, (st.bag[p.k] | 0) + 1); return true; }

    /* ---------- the birthday garden (15 Dec 2026) ----------
       The owner: "on your birthday, you can also get something to decorate your cave. We gift them that too, maybe like a finished
       garden, or completely finished outgrown flowers, something impressive". One per birthday (key 'bday:<year>'): full-grown plants
       on both banks of his stream, a little taller than grown ones, and butterflies over them. They are plants like any other from
       then on (they stay, can be moved or taken out), cost nothing and take none of the 24 places. A spot that is taken moves a
       little further out; a later birthday fills up to GIFT.MAX gift plants in all.
       -> { key, plants: [ids], flies (added) } or null when this birthday's garden was given already */
    function gift(st, key, today) {
        if (!st || !GIFT_KEY.test(key || '') || st.gifts.indexOf(key) >= 0) return null;
        const ids = []; let have = st.plants.filter(q => q.gift).length;
        for (const [k, side, d, f] of GIFT.SPOTS) {
            if (have >= GIFT.MAX) break;
            let at = null;
            for (let t = 0; t < 6 && !at; t++) { const dd = d + t * 0.35, x = side * (f + t * 0.012) * dd, z = -Math.sqrt(Math.max(0.01, dd * dd - x * x)); if (!spotFree(st, x, z)) at = [x, z]; }
            if (!at) continue;
            const p = { id: 'p' + st.n++, k, x: +at[0].toFixed(3), z: +at[1].toFixed(3), g: KINDS[k].need[3], at: DAY.test(today || '') ? today : '', last: DAY.test(today || '') ? today : '', hb: '', s: 3, gift: key };
            st.plants.push(p); ids.push(p.id); have++;
        }
        const f0 = st.flies; st.flies = Math.min(G.FLY_MAX, Math.max(st.flies, GIFT.FLIES));
        st.gifts.push(key);
        return { key, plants: ids, flies: st.flies - f0 };
    }

    /* ---------- cell butterflies ---------- */
    const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) >>> 0; h = ((h ^ (h >>> 13)) * 1274126177) >>> 0; return (h ^ (h >>> 16)) >>> 0; };
    const smooth = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
    /* where butterfly i is at time t (seconds): it circles over one plant, then crosses to another in an arc; at night it sits.
       plants: [{ x, z, top (metres) }]. Returns { x, y (over the ground), z, flap (0 closed .. 1 open) } or null with no plants */
    function flyAt(i, t, plants, night) {
        const n = plants ? plants.length : 0; if (!n) return null;
        const hop = 9 + (i % 3) * 2.5, q = t / hop + i * 0.37, k = Math.floor(q), u = q - k;
        const a = plants[hash(i, k) % n], b = plants[hash(i, k + 1) % n];
        if (night) { const s = plants[hash(i, 7) % n]; return { x: s.x + ((i % 3) - 1) * 0.04, y: s.top + 0.02, z: s.z, flap: 0.2 + 0.12 * Math.sin(t * 0.9 + i) }; }
        const m = smooth((u - 0.72) / 0.28), cx = a.x + (b.x - a.x) * m, cz = a.z + (b.z - a.z) * m, top = a.top + (b.top - a.top) * m;
        const r = 0.17 + 0.06 * Math.sin(t * 0.7 + i * 1.9), ang = t * (0.9 + 0.13 * (i % 4)) * (i % 2 ? -1 : 1) + i * 2.1;
        return { x: cx + Math.cos(ang) * r, y: Math.max(0.05, top + 0.12 + 0.07 * Math.sin(t * 1.7 + i * 1.3) + 0.22 * Math.sin(Math.PI * m)), z: cz + Math.sin(ang) * r * 0.6, flap: Math.abs(Math.sin(t * (8.5 + (i % 3)) + i)) };
    }

    /* ---------- words (EN / DE / ES) ---------- */
    /* 9 Dec 2026 (Emmanuel, testing in German: "I don't know if I'm actually spending something ... Keine Samen mehr. Okay, what does
       that mean? Laden. Now what? ... 5 von 6 bei dir zu Hause"): every line says what you have, what it costs and what to do next */
    const TX = {
        en: { bub: 'Garden: plant seeds and open the garden shop', title: 'Garden', beams: 'your sunbeams', how: 'Meals, water, Moves, scans and rides bring sunbeams.', plantBtn: 'Plant a seed at home', inBag: '{n} to plant', noSeed: 'You have no seed to plant.',
            next: 'Next step', nextPlant: 'You have {n} to plant. Tap the button, then tap the ground at home where it should grow.', nextBuy: 'Pick a seed below and buy it. Then you plant it at home.', nextEarn: 'You need sunbeams first. A meal, a glass of water or a Move brings them.', nextGrow: 'Your plants grow by themselves, a little every day.', seed1: '1 seed', seedsN: '{n} seeds', have: 'You have {n} to plant',
            seeds: 'Seeds', seedsQ: 'Which one should grow at your home?', flies: 'Butterflies', fliesS: 'They fly around your plants.', fly: 'Cell butterfly', flyHave: 'At your home: {n}. Room for {m} more.', flyNeed: 'Plant something first: they need plants.', flyFull: 'At your home: all 6. No room for more.',
            drops: 'Colours for her home', dropsS: 'Buy a colour once and keep it. {c} mixes it in at home: watch it spread.', water: 'Water', stone: 'Stones', leaf: 'Leaves', own: 'Original', useIt: 'Use', isOn: 'On', fullIn: 'Full in {a} to {b} days',
            note: 'Plants grow by themselves, one step every day. On a day you log a meal, water or a Move they grow two steps.', back: 'Back',
            cost: 'Costs', youHave: 'You have', after: 'Left after', buyFor: 'Buy for {n}', cancel: 'Cancel', pick: 'Tap something to buy it.',
            got: 'Spent {n} sunbeams. {t} is ready to plant.', gotFly: 'Spent {n} sunbeams. A butterfly is flying to your plants.', gotDrop: 'Spent {n} sunbeams. {c} mixes it in now. Watch!', useDrop: '{c} mixes it in now. Watch!', need: 'You need {n} more sunbeams. A meal, water or a Move brings more.', need1: 'You need 1 more sunbeam. A meal, water or a Move brings more.', buy: 'Buy {t} for {n} sunbeams', free: 'A gift: your first seed',
            ask: 'Tap the ground to plant.', askKind: '{t}: tap the ground where it should grow.', planted: 'Planted! It grows a little every day.', sky: 'Only on the ground.', close: 'A little further away from the other one.', full: 'Your garden is full (24). Take one out first.', picked: '{t}: tap the ground to move it.', out: 'Take out', done: 'Done', shop: 'Buy seeds', none: 'No seeds left. Buy more in the garden.', seedN: '{t}, {n} left',
            kinds: { flower: 'Cell flower', fern: 'Cell fern', moss: 'Glow moss', coral: 'Bubble coral' }, cols: { rose: 'Rose', gold: 'Gold', violet: 'Violet', moon: 'Moonstone', ember: 'Ember rock', mint: 'Moss stone', pink: 'Pink', sun: 'Sun', ice: 'Ice' }, yours: 'At your home: {n} plants', yours1: 'At your home: 1 plant', yours0: 'Nothing is planted yet.' },
        de: { bub: 'Garten: Samen pflanzen und den Gartenladen öffnen', title: 'Garten', beams: 'deine Sonnenstrahlen', how: 'Mahlzeiten, Wasser, Moves, Scans und Ritte bringen Sonnenstrahlen.', plantBtn: 'Samen zu Hause pflanzen', inBag: '{n} zum Pflanzen', noSeed: 'Du hast keinen Samen zum Pflanzen.',
            next: 'Nächster Schritt', nextPlant: 'Du hast {n} zum Pflanzen. Tippe auf den Knopf, dann zu Hause auf den Boden, wo er wachsen soll.', nextBuy: 'Such dir unten einen Samen aus und kauf ihn. Dann pflanzt du ihn zu Hause.', nextEarn: 'Du brauchst zuerst Sonnenstrahlen. Eine Mahlzeit, ein Glas Wasser oder ein Move bringt welche.', nextGrow: 'Deine Pflanzen wachsen von allein, jeden Tag ein bisschen.', seed1: '1 Samen', seedsN: '{n} Samen', have: 'Du hast {n} zum Pflanzen',
            seeds: 'Samen', seedsQ: 'Was soll bei dir zu Hause wachsen?', flies: 'Falter', fliesS: 'Sie fliegen um deine Pflanzen.', fly: 'Zellfalter', flyHave: 'Bei dir zu Hause: {n}. Platz für {m} mehr.', flyNeed: 'Pflanz zuerst etwas: sie brauchen Pflanzen.', flyFull: 'Bei dir zu Hause: alle 6. Kein Platz für mehr.',
            drops: 'Farben für ihr Zuhause', dropsS: 'Einmal kaufen, für immer deins. {c} mischt die Farbe zu Hause ein: schau zu, wie sie sich ausbreitet.', water: 'Wasser', stone: 'Steine', leaf: 'Blätter', own: 'Original', useIt: 'Nehmen', isOn: 'An', fullIn: 'Ausgewachsen in {a} bis {b} Tagen',
            note: 'Pflanzen wachsen von allein, jeden Tag einen Schritt. An einem Tag mit einer Mahlzeit, Wasser oder einem Move wachsen sie zwei Schritte.', back: 'Zurück',
            cost: 'Kostet', youHave: 'Du hast', after: 'Danach übrig', buyFor: 'Für {n} kaufen', cancel: 'Abbrechen', pick: 'Tippe etwas an, um es zu kaufen.',
            got: '{n} Sonnenstrahlen ausgegeben. {t} ist bereit zum Pflanzen.', gotFly: '{n} Sonnenstrahlen ausgegeben. Ein Falter fliegt zu deinen Pflanzen.', gotDrop: '{n} Sonnenstrahlen ausgegeben. {c} mischt die Farbe jetzt ein. Schau zu!', useDrop: '{c} mischt die Farbe jetzt ein. Schau zu!', need: 'Dir fehlen noch {n} Sonnenstrahlen. Eine Mahlzeit, Wasser oder ein Move bringt neue.', need1: 'Dir fehlt noch 1 Sonnenstrahl. Eine Mahlzeit, Wasser oder ein Move bringt neue.', buy: '{t} für {n} Sonnenstrahlen kaufen', free: 'Geschenkt: dein erster Samen',
            ask: 'Tippe auf den Boden zum Pflanzen.', askKind: '{t}: tippe auf den Boden, wo er wachsen soll.', planted: 'Gepflanzt! Er wächst jeden Tag ein bisschen.', sky: 'Nur auf dem Boden.', close: 'Ein Stück weiter weg von der anderen.', full: 'Dein Garten ist voll (24). Nimm zuerst eine heraus.', picked: '{t}: tippe auf den Boden zum Umsetzen.', out: 'Herausnehmen', done: 'Fertig', shop: 'Samen kaufen', none: 'Keine Samen mehr. Neue kaufst du im Garten.', seedN: '{t}, noch {n}',
            kinds: { flower: 'Zellblume', fern: 'Zellfarn', moss: 'Leuchtmoos', coral: 'Blasenkoralle' }, cols: { rose: 'Rosé', gold: 'Gold', violet: 'Violett', moon: 'Mondstein', ember: 'Glutgestein', mint: 'Moosstein', pink: 'Pink', sun: 'Sonne', ice: 'Eis' }, yours: 'Bei dir zu Hause: {n} Pflanzen', yours1: 'Bei dir zu Hause: 1 Pflanze', yours0: 'Noch ist nichts gepflanzt.' },
        es: { bub: 'Jardín: planta semillas y abre la tienda del jardín', title: 'Jardín', beams: 'tus rayos de sol', how: 'Las comidas, el agua, los Moves, los escaneos y los paseos traen rayos de sol.', plantBtn: 'Plantar una semilla en casa', inBag: '{n} para plantar', noSeed: 'No tienes semillas para plantar.',
            next: 'Siguiente paso', nextPlant: 'Tienes {n} para plantar. Toca el botón y luego el suelo de tu hogar donde debe crecer.', nextBuy: 'Elige una semilla abajo y cómprala. Luego la plantas en tu hogar.', nextEarn: 'Primero necesitas rayos de sol. Una comida, un vaso de agua o un Move los traen.', nextGrow: 'Tus plantas crecen solas, un poco cada día.', seed1: '1 semilla', seedsN: '{n} semillas', have: 'Tienes {n} para plantar',
            seeds: 'Semillas', seedsQ: '¿Cuál quieres que crezca en tu hogar?', flies: 'Mariposas', fliesS: 'Vuelan alrededor de tus plantas.', fly: 'Mariposa celular', flyHave: 'En tu hogar: {n}. Caben {m} más.', flyNeed: 'Planta algo primero: necesitan plantas.', flyFull: 'En tu hogar: las 6. No caben más.',
            drops: 'Colores para su hogar', dropsS: 'Compra un color una vez y es tuyo. {c} lo mezcla en casa: mira cómo se extiende.', water: 'Agua', stone: 'Piedras', leaf: 'Hojas', own: 'Original', useIt: 'Usar', isOn: 'Puesta', fullIn: 'Crecida en {a} a {b} días',
            note: 'Las plantas crecen solas, un paso cada día. El día que anotas una comida, agua o un Move crecen dos pasos.', back: 'Atrás',
            cost: 'Cuesta', youHave: 'Tienes', after: 'Te quedan', buyFor: 'Comprar por {n}', cancel: 'Cancelar', pick: 'Toca algo para comprarlo.',
            got: 'Gastaste {n} rayos de sol. {t} está lista para plantar.', gotFly: 'Gastaste {n} rayos de sol. Una mariposa vuela hacia tus plantas.', gotDrop: 'Gastaste {n} rayos de sol. {c} lo mezcla ahora. ¡Mira!', useDrop: '{c} lo mezcla ahora. ¡Mira!', need: 'Te faltan {n} rayos de sol. Una comida, agua o un Move traen más.', need1: 'Te falta 1 rayo de sol. Una comida, agua o un Move traen más.', buy: 'Comprar {t} por {n} rayos de sol', free: 'Un regalo: tu primera semilla',
            ask: 'Toca el suelo para plantar.', askKind: '{t}: toca el suelo donde debe crecer.', planted: '¡Plantada! Crece un poco cada día.', sky: 'Solo en el suelo.', close: 'Un poco más lejos de la otra.', full: 'Tu jardín está lleno (24). Saca una primero.', picked: '{t}: toca el suelo para moverla.', out: 'Sacar', done: 'Listo', shop: 'Comprar semillas', none: 'No quedan semillas. Compra más en el jardín.', seedN: '{t}, quedan {n}',
            kinds: { flower: 'Flor celular', fern: 'Helecho celular', moss: 'Musgo luminoso', coral: 'Coral de burbujas' }, cols: { rose: 'Rosa', gold: 'Oro', violet: 'Violeta', moon: 'Piedra luna', ember: 'Roca de brasa', mint: 'Piedra de musgo', pink: 'Fucsia', sun: 'Sol', ice: 'Hielo' }, yours: 'En tu hogar: {n} plantas', yours1: 'En tu hogar: 1 planta', yours0: 'Aún no hay nada plantado.' }
    };
    const fill = (s, o) => String(s).replace(/\{(\w+)\}/g, (m, k) => (o && o[k] != null ? o[k] : ''));

    const core = { KEY, G, GIFT, gift, KINDS, KIND_IDS, FLY, DROPS, DROP, STONE_KIND, PARTS, DROP_IDS, TX, fill, blank, parse, dayKey, dayAdd, dayDiff, noon, dayOf, rideBeams, bankSync, earned, balance, priceOf, buy, use, tints, stage, grow, tend, fullIn, basis, ground, project, spotFree, plant, move, remove, flyAt };
    if (typeof module === 'object' && module.exports) { module.exports = core; return; }

    /* ---------- in her aquarium ---------- */
    const W = window, D = document, H = D.documentElement;
    if (W.LowiJellyGarden) return;
    const LS = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } } };
    const lang = () => { try { const l = (W.LowiLang.get() || 'en').slice(0, 2); return TX[l] ? l : 'en'; } catch (e) { const l = (H.lang || 'en').slice(0, 2); return TX[l] ? l : 'en'; } };
    const t = (k, o) => fill(TX[lang()][k] != null ? TX[lang()][k] : TX.en[k], o);
    const kindName = k => TX[lang()].kinds[k] || TX.en.kinds[k], colName = n => TX[lang()].cols[n] || TX.en.cols[n];
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const J = () => W.LowiJellyHome, TH = () => W.LowiJellyThings, HS = () => W.LowiHomeStream;
    const today = () => dayKey(Date.now());
    const snd = (k, o) => { try { const j = J(), s = j && j.state && j.state(); W.LowiJellyVoice && W.LowiJellyVoice.play(k, Object.assign({ form: s ? s.form : 0 }, o || {})); } catch (e) { } };
    const S = { st: parse(LS.get(KEY)), now: 0, env: null, mode: '', kind: '', pick: '', msg: '', msgT: 0, syncIn: 0, lookIn: 3, touchT: -9, sp: {}, flies: [], tex: {}, leafKey: null, tint: null, boxes: [], focus: null, bar: null, ring: null, page: null, pageMsg: '', synced: false, shown: 0 };
    const save = () => LS.set(KEY, JSON.stringify(S.st));

    /* sunbeams and growth, from what the app already knows (read only): the XP ledger's days through sun-meter's own model */
    function sync() {
        let ch = false;
        try {
            const B = W.LowiVitalsBridge, s = B && B.state ? B.state() : null, Sun = W.LowiSun;
            if (s && Array.isArray(s.ledger) && Sun && typeof Sun.model === 'function') { ch = bankSync(S.st, s.ledger, today(), (list, day) => Sun.model({ now: noon(day), ledger: list }).points); S.synced = true; }
        } catch (e) { }
        const grown = tend(S.st, today()); if (grown.changed) ch = true;
        if (ch) save();
        return grown;
    }

    /* ---------- pictures: glass and light, in her own colours (drawn once per kind and size) ---------- */
    const WH = [1, 1, 1], DEEP = [0.06, 0.08, 0.3];
    const mix = (p, q, k) => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k];
    const rgb = (v, a) => 'rgba(' + v.map(n => Math.round(clamp(n, 0, 1) * 255)).join(',') + ',' + (a == null ? 1 : a) + ')';
    function pal() {
        let p = null; try { const B = W.LowiBirthCompanion, b = B && B.get && B.get(); p = W.LowiCellJelly.palette(b && b.sign || ''); } catch (e) { }
        const A = p && p.a || [0.74, 0.62, 1], Bc = p && p.b || [0.5, 0.92, 0.86], Cc = p && p.c || [1, 0.62, 0.9];
        const drop = DROPS.leaf[S.st.on.leaf];
        return { A, B: Bc, C: Cc, leaf: drop ? mix(drop, WH, 0.12) : mix(Bc, [0.4, 1, 0.62], 0.45) };
    }
    const rnd = seed => { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let x = Math.imul(s ^ (s >>> 15), 1 | s); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; };
    function halo(x, cx, cy, r, col, a) { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, rgb(col, a)); g.addColorStop(0.4, rgb(col, a * 0.35)); g.addColorStop(1, rgb(col, 0)); x.save(); x.globalCompositeOperation = 'lighter'; x.fillStyle = g; x.fillRect(cx - r, cy - r, 2 * r, 2 * r); x.restore(); }
    /* a glass bead: light inside, a clear edge, a highlight */
    function bead(x, cx, cy, r, col, a) {
        a = a == null ? 1 : a; const g = x.createRadialGradient(cx - r * 0.3, cy - r * 0.36, r * 0.05, cx, cy, r);
        g.addColorStop(0, rgb(WH, a)); g.addColorStop(0.22, rgb(mix(col, WH, 0.55), a)); g.addColorStop(0.62, rgb(col, a * 0.92)); g.addColorStop(1, rgb(mix(col, DEEP, 0.45), a * 0.9));
        x.beginPath(); x.arc(cx, cy, r, 0, 6.2832); x.fillStyle = g; x.fill();
        x.lineWidth = Math.max(1, r * 0.12); x.strokeStyle = 'rgba(255,255,255,' + (0.5 * a) + ')'; x.stroke();
        if (r > 3) { x.beginPath(); x.ellipse(cx - r * 0.34, cy - r * 0.4, r * 0.24, r * 0.14, -0.6, 0, 6.2832); x.fillStyle = 'rgba(255,255,255,' + (0.9 * a) + ')'; x.fill(); }
    }
    /* a stem through points: a soft tube with a line of light on it */
    function stem(x, pts, w, col) {
        const path = () => { x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length - 1; i++) x.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2); const l = pts[pts.length - 1]; x.lineTo(l[0], l[1]); };
        x.lineCap = 'round'; x.lineJoin = 'round';
        path(); x.lineWidth = w + 5; x.strokeStyle = rgb(col, 0.16); x.stroke();
        path(); x.lineWidth = w; x.strokeStyle = rgb(mix(col, DEEP, 0.18), 0.95); x.stroke();
        path(); x.lineWidth = Math.max(1, w * 0.34); x.strokeStyle = rgb(mix(col, WH, 0.7), 0.8); x.stroke();
    }
    /* a leaf or a petal of glass from (bx, by) towards ang (0 = up, clockwise), len long and wid wide */
    function leaf(x, bx, by, ang, len, wid, c0, c1, a) {
        a = a == null ? 0.9 : a; x.save(); x.translate(bx, by); x.rotate(ang);
        const g = x.createLinearGradient(0, 0, 0, -len); g.addColorStop(0, rgb(mix(c0, DEEP, 0.25), a)); g.addColorStop(0.45, rgb(c0, a)); g.addColorStop(1, rgb(mix(c1, WH, 0.35), a));
        x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(wid * 0.75, -len * 0.18, wid * 0.62, -len * 0.82, 0, -len); x.bezierCurveTo(-wid * 0.62, -len * 0.82, -wid * 0.75, -len * 0.18, 0, 0); x.closePath();
        x.fillStyle = g; x.fill(); x.lineWidth = 1.5; x.strokeStyle = 'rgba(255,255,255,' + (0.6 * a) + ')'; x.stroke();
        x.beginPath(); x.moveTo(0, -len * 0.08); x.lineTo(0, -len * 0.86); x.lineWidth = 1.2; x.strokeStyle = 'rgba(255,255,255,' + (0.45 * a) + ')'; x.stroke();
        x.save(); x.clip(); x.restore();
        const hg = x.createRadialGradient(-wid * 0.2, -len * 0.62, 0, -wid * 0.2, -len * 0.62, wid * 0.5); hg.addColorStop(0, 'rgba(255,255,255,' + (0.5 * a) + ')'); hg.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = hg; x.beginPath(); x.ellipse(-wid * 0.18, -len * 0.6, wid * 0.22, len * 0.2, 0, 0, 6.2832); x.fill();
        x.restore();
    }
    const N = 256, BX = N / 2, BY = N * (1 - G.BASE);
    function pool(x, col, rx, a) { x.save(); x.translate(BX, BY + 2); x.scale(1, 0.2); halo(x, 0, 0, rx, col, a); x.restore(); }
    /* 9 Dec 2026 (Emmanuel: "I planted a seed. Yet I don't see it"): a seed is a glowing bud with a first sprout and a soft column of
       light over it, big enough to find on the ground */
    function seedPic(x, P, col) {
        pool(x, col, 96, 0.75);
        const g = x.createLinearGradient(0, BY - 210, 0, BY); g.addColorStop(0, rgb(col, 0)); g.addColorStop(0.7, rgb(mix(col, WH, 0.3), 0.18)); g.addColorStop(1, rgb(mix(col, WH, 0.5), 0.4));
        x.save(); x.globalCompositeOperation = 'lighter'; x.fillStyle = g; x.beginPath(); x.moveTo(BX - 10, BY - 210); x.lineTo(BX + 10, BY - 210); x.lineTo(BX + 26, BY - 20); x.lineTo(BX - 26, BY - 20); x.closePath(); x.fill(); x.restore();
        halo(x, BX, BY - 22, 86, col, 0.75); bead(x, BX, BY - 24, 25, mix(col, WH, 0.15));
        stem(x, [[BX + 2, BY - 44], [BX + 6, BY - 58], [BX + 1, BY - 72]], 3, P.leaf); leaf(x, BX + 1, BY - 70, -0.9, 20, 13, P.leaf, P.B); leaf(x, BX + 1, BY - 70, 0.85, 19, 12, P.leaf, P.B);
        const r = rnd(5); for (let i = 0; i < 6; i++) bead(x, BX + (r() - 0.5) * 80, BY - 20 - r() * 60, 1.8 + r() * 1.8, mix(col, WH, 0.5), 0.85);
    }
    const DRAW = {
        flower(x, s, P) {
            const top = s === 1 ? [BX - 3, BY - 46] : s === 2 ? [BX - 6, BY - 96] : [BX - 9, BY - 150];
            pool(x, P.leaf, 60 + s * 16, 0.4);
            stem(x, [[BX, BY], [BX + 10, BY - (BY - top[1]) * 0.45], [BX - 12, BY - (BY - top[1]) * 0.8], top], 3 + s * 1.3, P.leaf);
            if (s === 1) { leaf(x, top[0], top[1] + 4, -0.9, 30, 20, P.leaf, P.B); leaf(x, top[0], top[1] + 4, 0.85, 28, 19, P.leaf, P.B); halo(x, top[0], top[1], 34, P.leaf, 0.4); bead(x, top[0], top[1] - 2, 5, mix(P.C, WH, 0.3)); return; }
            leaf(x, BX + 5, BY - 30, 1.05, 46 + s * 6, 26, P.leaf, P.B); leaf(x, BX + 2, BY - 44, -1.0, 40 + s * 6, 24, P.leaf, P.B);
            if (s === 2) { halo(x, top[0], top[1] - 8, 46, P.C, 0.45); leaf(x, top[0], top[1] + 6, -0.42, 34, 20, P.C, P.A); leaf(x, top[0], top[1] + 6, 0.42, 34, 20, P.C, P.A); leaf(x, top[0], top[1] + 8, 0, 38, 20, mix(P.C, WH, 0.2), P.A); bead(x, top[0], top[1] - 30, 4, WH, 0.9); return; }
            leaf(x, BX - 4, BY - 84, 0.9, 34, 20, P.leaf, P.B, 0.85);
            const cx = top[0], cy = top[1] - 8; halo(x, cx, cy, 92, P.C, 0.5);
            for (let i = 0; i < 7; i++) leaf(x, cx, cy, i / 7 * 6.2832 + 0.2, 62, 38, i % 2 ? P.C : mix(P.C, P.A, 0.55), i % 2 ? P.A : P.C, 0.82);
            for (let i = 0; i < 7; i++) { const a = i / 7 * 6.2832 + 0.2; bead(x, cx + Math.sin(a) * 40, cy - Math.cos(a) * 40, 4.2, mix(P.B, WH, 0.35), 0.9); }
            halo(x, cx, cy, 34, [1, 0.95, 0.7], 0.8); bead(x, cx, cy, 15, [1, 0.86, 0.5]);
            for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832; bead(x, cx + Math.cos(a) * 8, cy + Math.sin(a) * 8, 2.3, [1, 1, 0.9], 0.9); }
        },
        fern(x, s, P) {
            pool(x, P.leaf, 60 + s * 18, 0.42);
            const fr = s === 1 ? [[0.1, 60, 5]] : s === 2 ? [[-0.5, 92, 7], [0.12, 118, 8], [0.62, 88, 7]] : [[-0.95, 118, 8], [-0.45, 160, 10], [0.06, 196, 12], [0.52, 164, 10], [1.0, 116, 8]];
            fr.forEach((f, fi) => {
                let a = f[0], px = BX + f[0] * 6, py = BY; const n = f[2], step = f[1] / n, pts = [[px, py]], bend = (f[0] >= 0 ? 1 : -1) * (0.11 + Math.abs(f[0]) * 0.05);
                for (let i = 0; i < n; i++) { a += bend * (0.4 + i / n * 1.7); px += Math.sin(a) * step; py -= Math.cos(a) * step; pts.push([px, py, a]); }
                stem(x, pts, 2.2 + s * 0.6, P.leaf);
                for (let i = 1; i < pts.length; i++) { const k = 1 - i / pts.length, q = pts[i], L = (10 + s * 5) * (0.35 + k), c1 = fi % 2 ? P.B : mix(P.leaf, P.A, 0.3);
                    leaf(x, q[0], q[1], q[2] + 1.25, L, L * 0.5, P.leaf, c1, 0.85); leaf(x, q[0], q[1], q[2] - 1.25, L, L * 0.5, P.leaf, c1, 0.85); }
                const e = pts[pts.length - 1]; halo(x, e[0], e[1], 16 + s * 3, P.B, 0.6); bead(x, e[0], e[1], 3.4 + s * 0.8, mix(P.B, WH, 0.4));
            });
        },
        moss(x, s, P) {
            pool(x, P.leaf, 70 + s * 22, 0.5);
            const r = rnd(41), n = s === 1 ? 6 : s === 2 ? 15 : 30, wid = s === 1 ? 26 : s === 2 ? 52 : 86, hgt = s === 1 ? 14 : s === 2 ? 26 : 44, list = [];
            for (let i = 0; i < n; i++) { const u = r() * 2 - 1, v = r(), dome = Math.sqrt(Math.max(0, 1 - u * u)); list.push([BX + u * wid, BY - 4 - v * dome * hgt, 5 + r() * (4 + s * 2.4), r()]); }
            list.sort((a, b) => a[1] - b[1]);
            if (s >= 2) for (let i = 0; i < (s === 2 ? 3 : 6); i++) { const bx = BX + (r() * 2 - 1) * wid * 0.8, hh = 34 + r() * (s === 2 ? 30 : 62), tx = bx + (r() - 0.5) * 22, ty = BY - 10 - hh; stem(x, [[bx, BY - 8], [bx + (r() - 0.5) * 16, BY - 8 - hh * 0.5], [tx, ty]], 1.8, P.leaf); halo(x, tx, ty, 16, P.C, 0.7); bead(x, tx, ty, 4 + r() * 2, mix(P.C, WH, 0.35)); }
            halo(x, BX, BY - hgt * 0.5, wid * 1.1, P.leaf, 0.3);
            for (const b of list) bead(x, b[0], b[1], b[2], b[3] < 0.18 ? mix(P.C, WH, 0.2) : b[3] < 0.4 ? P.B : mix(P.leaf, DEEP, b[3] * 0.25), 0.9);
        },
        coral(x, s, P) {
            pool(x, P.C, 60 + s * 18, 0.42);
            const r = rnd(97), tube = mix(P.C, P.A, 0.45), tips = [];
            const branch = (x0, y0, a, len, w, d) => {
                const x1 = x0 + Math.sin(a) * len, y1 = y0 - Math.cos(a) * len;
                stem(x, [[x0, y0], [x0 + Math.sin(a - 0.25) * len * 0.5, y0 - Math.cos(a - 0.25) * len * 0.5], [x1, y1]], w, tube);
                if (d <= 0) { tips.push([x1, y1, 9 + r() * 5 + s * 1.2]); return; }
                const k = d >= 2 && r() < 0.5 ? 3 : 2;
                for (let i = 0; i < k; i++) branch(x1, y1, a + (i - (k - 1) / 2) * (0.62 + r() * 0.2) + (r() - 0.5) * 0.2, len * (0.66 + r() * 0.12), Math.max(2.4, w * 0.72), d - 1);
            };
            branch(BX, BY, 0.04, s === 1 ? 30 : s === 2 ? 54 : 70, 4 + s * 2.2, s - 1);
            for (const q of tips) { halo(x, q[0], q[1], q[2] * 2.4, P.B, 0.5); bead(x, q[0], q[1], q[2], mix(P.B, WH, 0.12), 0.8); bead(x, q[0] + q[2] * 0.2, q[1] + q[2] * 0.25, q[2] * 0.3, mix(P.A, WH, 0.3), 0.75); }
        }
    };
    const ACCENT = { flower: P => P.C, fern: P => P.leaf, moss: P => P.leaf, coral: P => mix(P.C, P.A, 0.4) };
    function canvasFor(kind, s) {
        const c = D.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), P = pal();
        if (kind === 'fly') {
            const m = N / 2; halo(x, m, m, 110, P.A, 0.35);
            leaf(x, m, m, -0.95, 96, 70, P.A, P.C, 0.8); leaf(x, m, m, 0.95, 96, 70, P.A, P.C, 0.8); leaf(x, m, m + 4, -2.2, 66, 52, P.C, P.B, 0.78); leaf(x, m, m + 4, 2.2, 66, 52, P.C, P.B, 0.78);
            bead(x, m - 44, m - 34, 9, mix(P.B, WH, 0.3), 0.9); bead(x, m + 44, m - 34, 9, mix(P.B, WH, 0.3), 0.9); bead(x, m - 30, m + 26, 6, WH, 0.85); bead(x, m + 30, m + 26, 6, WH, 0.85);
            bead(x, m, m - 12, 9, [1, 0.92, 0.7]); bead(x, m, m + 4, 7.5, mix(P.A, WH, 0.4)); bead(x, m, m + 17, 6, mix(P.A, WH, 0.3));
        } else if (s <= 0) seedPic(x, P, ACCENT[kind](P));
        else DRAW[kind](x, s, P);
        return c;
    }
    function texFor(kind, s) {
        const T3 = W.LowiWorld3D.THREE, lk = S.st.on.leaf || '';
        if (S.leafKey !== lk) { for (const k of Object.keys(S.tex)) { try { S.tex[k].dispose(); } catch (e) { } } S.tex = {}; S.leafKey = lk; S.thumbs = {}; for (const id of Object.keys(S.sp)) S.sp[id].key = ''; for (const f of S.flies) f.key = ''; }
        const key = kind + ':' + s; if (S.tex[key]) return S.tex[key];
        const tx = new T3.CanvasTexture(canvasFor(kind, s)); if (T3.SRGBColorSpace && 'colorSpace' in tx) tx.colorSpace = T3.SRGBColorSpace;
        return (S.tex[key] = tx);
    }
    /* the same pictures for the Garden page */
    function thumb(kind, s) { S.thumbs = S.thumbs || {}; const k = kind + ':' + s + ':' + (S.st.on.leaf || ''); if (!S.thumbs[k]) { try { S.thumbs[k] = canvasFor(kind, s).toDataURL('image/png'); } catch (e) { S.thumbs[k] = ''; } } return S.thumbs[k]; }

    /* ---------- in the world ---------- */
    function sprite(name, order) {
        const a = W.LowiWorld3D, T3 = a.THREE, mat = new T3.SpriteMaterial({ transparent: true, depthWrite: false, depthTest: false, fog: false, opacity: 0 }), sp = new T3.Sprite(mat);
        sp.name = name; sp.userData.lwKeep = true; sp.userData.calmKeep = true; sp.renderOrder = order; sp.frustumCulled = false; sp.visible = false; a.scene.add(sp);
        return { sp, mat, key: '', pop: 0 };
    }
    function drop(o) { try { o.sp.parent && o.sp.parent.remove(o.sp); o.mat.dispose(); } catch (e) { } }
    const view = () => { try { const h = HS(), v = h && h.view && (!h.wants || h.wants()) ? h.view() : null; return v && isFinite(v.yaw) && v.tanY > 0 ? v : null; } catch (e) { return null; } };
    let V3 = null;
    /* put a sprite where (nx, ny) is on the picture, `size` half screen heights tall (the way jelly-home.js places her things) */
    function put(o, nx, ny, sw, sh) {
        const cam = W.LowiWorld3D.camera, m = cam.projectionMatrix.elements, d = 6;
        o.sp.position.set(d * (nx + m[8]) / m[0], d * (ny + m[9]) / m[5], -d).applyMatrix4(cam.matrixWorld);
        const hh = d / m[5]; o.sp.scale.set(sw * hh, sh * hh, 1);
    }
    function hideAll() { for (const id of Object.keys(S.sp)) { const o = S.sp[id]; if (o.sp.visible) o.sp.visible = false; o.mat.opacity = 0; } for (const f of S.flies) { if (f.sp.visible) f.sp.visible = false; f.mat.opacity = 0; } S.boxes = []; }
    function draw(dt, e) {
        const a = W.LowiWorld3D; if (!a || !a.THREE || !a.scene || !a.camera) return;
        const v = view(); if (!v) { hideAll(); return; }
        const r = e.vw.r, herD = 9 * (1 + 0.35 * e.her.p[2]), dim = e.holo ? 0.22 : 1, live = {}, tops = [];
        if (S.leafKey !== (S.st.on.leaf || '') && S.leafKey !== null) texFor('fly', 3);   /* a new leaf drop: every picture is drawn again in its colour */
        S.boxes.length = 0;
        for (const p of S.st.plants) {
            live[p.id] = 1; let o = S.sp[p.id]; if (!o) { o = S.sp[p.id] = sprite('aq-plant', 69); o.sp.center.set(0.5, G.BASE); o.pop = 1; }
            const s = stage(p), key = p.k + ':' + s; if (o.key !== key) { if (o.key) o.pop = 1; o.mat.map = texFor(p.k, s); o.mat.needsUpdate = true; o.key = key; }
            const q = project(p.x, 0, p.z, v), n = +p.id.slice(1), vary = (0.88 + (hash(n, 3) % 100) / 100 * 0.26) * (p.gift ? GIFT.BIG : 1), hM = KINDS[p.k].h * vary;
            tops.push({ x: p.x, z: p.z, top: hM * (s === 0 ? 0.12 : s === 1 ? 0.3 : s === 2 ? 0.55 : 0.82) });
            o.pop = Math.max(0, o.pop - dt * 2.2);
            const side = q ? Math.max(hM / G.FRAME / (q.f * v.tanY), s === 0 ? 0.2 : s === 1 ? 0.16 : 0) : 0, inside = !!q && Math.abs(q.nx) < 1 + side / e.vw.asp && q.ny < 1.05 && q.ny + side > -1.05;
            o.mat.opacity += ((inside ? dim : 0) - o.mat.opacity) * Math.min(1, dt * 7);
            const show = inside && o.mat.opacity > 0.02; if (o.sp.visible !== show) o.sp.visible = show; if (!show) continue;
            const k = side * (1 + 0.28 * Math.sin(o.pop * Math.PI) * o.pop) * (S.pick === p.id ? 1.08 + 0.04 * Math.sin(S.now * 6) : 1);
            put(o, q.nx, q.ny, k, k);
            o.mat.rotation = (Math.sin(S.now * (0.7 + (n % 5) * 0.08) + n * 1.7) * 0.035 + ((hash(n, 9) % 100) / 100 - 0.5) * 0.1) * (s === 0 ? 0.2 : 1) + (o.wob || 0) * Math.sin(S.now * 22) * 0.12;
            o.wob = Math.max(0, (o.wob || 0) - dt * 1.6);
            o.sp.renderOrder = (q.f < herD ? 71 : 68.4) + (1 - Math.min(1, q.f / 20)) * 0.5;
            const px = side * r.height / 2;
            S.boxes.push({ id: p.id, x: r.left + (q.nx + 1) / 2 * r.width, y: r.top + (1 - q.ny) / 2 * r.height, w: px * (s === 0 ? 0.3 : 0.62), h: px * (s === 0 ? 0.2 : s === 1 ? 0.36 : s === 2 ? 0.6 : 0.86), f: q.f });
        }
        for (const id of Object.keys(S.sp)) if (!live[id]) { drop(S.sp[id]); delete S.sp[id]; }
        /* butterflies */
        const want = tops.length ? S.st.flies : 0;
        while (S.flies.length > want) drop(S.flies.pop());
        while (S.flies.length < want) { const f = sprite('aq-fly', 72); S.flies.push(f); }
        for (let i = 0; i < S.flies.length; i++) {
            const f = S.flies[i]; if (!f.key) { f.mat.map = texFor('fly', 3); f.mat.needsUpdate = true; f.key = 'fly'; }
            const w = flyAt(i, S.now, tops, e.night), q = w && project(w.x, w.y, w.z, v), ok = !!q && Math.abs(q.nx) < 1.1 && Math.abs(q.ny) < 1.1;
            f.mat.opacity += ((ok ? dim : 0) - f.mat.opacity) * Math.min(1, dt * 5);
            const show = ok && f.mat.opacity > 0.02; if (f.sp.visible !== show) f.sp.visible = show; if (!show) continue;
            const side = 0.2 / (q.f * v.tanY); put(f, q.nx, q.ny, side * (0.22 + 0.78 * w.flap), side);
            f.mat.rotation = Math.sin(S.now * 1.3 + i * 2.2) * 0.35; f.sp.renderOrder = (q.f < herD ? 72 : 68.9);
        }
        /* her scene's plant keeps its place in her water while the view turns */
        if (S.focus) { const p = S.st.plants.find(x => x.id === S.focus.id), tp = p && tops[S.st.plants.indexOf(p)], q = p && project(p.x, tp.top, p.z, v); if (q) { S.focus.o.p[0] = q.nx * e.vw.asp; S.focus.o.p[1] = q.ny + 0.03; S.focus.o.p[2] = clamp((q.f / 9 - 1) / 0.35, -0.45, 1.6); } else S.focus = null; }
    }
    /* a colour drop comes in softly. 9 Dec 2026 (Emmanuel: "it should actually feel like the companion mischt etwas im Wasser ... We
       don't do instant gratification"): a new drop waits for her (S.mix): she swims down and stirs (jelly-things.js 'garden:mix'), and a
       new water colour spreads out over his water from where she stirs, over about five seconds; stones and leaves turn slowly while
       she does. A stone material that changes into another first fades back to the rock, then the new one grows in. */
    const NONE = [1, 1, 1, 0];
    function tintStep(dt) {
        const hs = HS(); if (!hs || !hs.tint) return; const want = tints(S.st), m = S.mix;
        if (!S.tint) { S.tint = { water: want.water.slice(), stone: want.stone.slice(), leaf: want.leaf.slice(), kind: want.kind }; hs.tint({ water: S.tint.water, stone: S.tint.stone, leaf: S.tint.leaf, kind: S.tint.kind, old: NONE, spread: [0, 0, 0, 0] }); return; }
        if (m) { if (m.phase === 'wait') { m.wait -= dt; if (m.wait <= 0) mixGo(); } else m.t += dt; }
        const ease = (part, k) => { let ch = false; for (let i = 0; i < 4; i++) { const d = want[part][i] - S.tint[part][i]; if (Math.abs(d) > 0.002) { S.tint[part][i] += d * k; ch = true; } else S.tint[part][i] = want[part][i]; } return ch; };
        const out = {}; let ch = false;
        /* his water */
        if (m && m.part === 'water') {
            if (m.phase === 'go') {
                const r = 0.3 + 2.2 * m.t + 1.3 * m.t * m.t;
                if (r > 42) { S.tint.water = want.water.slice(); out.water = S.tint.water; out.old = NONE; out.spread = [0, 0, 0, 0]; S.mix = null; }
                else { out.water = want.water; out.old = m.from; out.spread = [m.x, m.z, r, 1]; }
                ch = true;
            }
        } else if (ease('water', Math.min(1, dt * 1.6))) { out.water = S.tint.water; ch = true; }
        /* the stones: their material */
        const slow = m && m.part === 'stone';
        if (slow && m.phase === 'wait') { /* she has not stirred yet */ }
        else if (S.tint.kind !== want.kind && S.tint.stone[3] > 0.01) { S.tint.stone[3] = Math.max(0, S.tint.stone[3] - dt * (slow ? 0.6 : 1.6)); out.stone = S.tint.stone; ch = true; }
        else { if (S.tint.kind !== want.kind) { S.tint.kind = want.kind; out.kind = want.kind; ch = true; } if (ease('stone', Math.min(1, dt * (slow ? 0.45 : 1.6)))) { out.stone = S.tint.stone; ch = true; } else if (slow && m.phase === 'go' && m.t > 1) S.mix = null; }
        /* the glowing veins and leaves */
        const slowL = m && m.part === 'leaf';
        if (!(slowL && m.phase === 'wait')) { if (ease('leaf', Math.min(1, dt * (slowL ? 0.45 : 1.6)))) { out.leaf = S.tint.leaf; ch = true; } else if (slowL && m.phase === 'go' && m.t > 1) S.mix = null; }
        if (ch) hs.tint(out);
    }
    /* a drop was bought or put in: it waits for her to stir it in (or a few seconds, when she cannot) */
    function mixStart(part) {
        if (PARTS.indexOf(part) < 0) return;
        if (S.mix && S.mix.part === 'water' && S.mix.phase === 'go' && S.tint) S.tint.water = tints(S.st).water.slice();
        S.mix = { part, phase: 'wait', wait: 4.5, t: 0, x: 0, z: -5, from: S.tint ? S.tint[part].slice() : NONE.slice() };
    }
    /* she stirs (jelly-things.js, at her place on the screen: px, py), or the wait is over: the colour starts to spread from there */
    function mixGo(px, py) {
        const m = S.mix; if (!m || m.phase !== 'wait') return false;
        const e = S.env, v = view();
        if (e && v && isFinite(px) && isFinite(py)) { const r = e.vw.r; for (const dy of [0, 40, 90, 160]) { const g = ground((px - r.left) / r.width * 2 - 1, 1 - (py + dy - r.top) / r.height * 2, v); if (g) { m.x = g.x; m.z = g.z; break; } } }
        m.phase = 'go'; m.t = 0; snd('note', { n: 3 }); return true;
    }
    function plantUnder(x, y) { let best = null; for (const b of S.boxes) { if (Math.abs(x - b.x) <= Math.max(20, b.w / 2) && y <= b.y + 14 && y >= b.y - Math.max(34, b.h)) { if (!best || b.f < best.f) best = b; } } return best; }
    /* she notices a new seed, or one that has grown: one scene for all that is new (her rules of speech: jelly-things.js) */
    function look(e) {
        if (e.holo || !e.awake || S.now - S.touchT < 1.6) return;
        const th = TH(); if (!th || !th.garden) return;
        let pick = null, name = '';
        for (const p of S.st.plants) { const s = stage(p); if (p.s < 0) { if (!pick || name !== 'seed') { pick = p; name = 'seed'; } } else if (s > p.s && !pick) { pick = p; name = 'grew'; } }
        if (!pick) return;
        const o = { id: 'plant', p: [0, -0.4, 0.2], bumps: 0 }; S.focus = { id: pick.id, o };
        const b = S.boxes.find(x => x.id === pick.id); if (!b) { S.focus = null; return; }   /* not in view: she finds it when you look that way */
        draw(0, e);
        if (S.focus && th.garden(name, o)) { for (const p of S.st.plants) p.s = stage(p); save(); }
    }
    /* a plant for her to visit by herself (jelly-things.js 'garden:visit'): one that is in view */
    function visit() {
        const e = S.env; if (!e || !S.boxes.length) return null;
        const b = S.boxes[Math.floor(Math.random() * S.boxes.length)], o = { id: 'plant', p: [0, -0.4, 0.2], bumps: 0 };
        S.focus = { id: b.id, o }; draw(0, e); return S.focus ? o : null;
    }

    /* ---------- plant mode: a small bar at the bottom of Home, taps go to the ground ---------- */
    const ICO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21v-9"/><path d="M12 12C12 8 9 5.5 4.5 5.5 4.5 10 7.5 12.5 12 12z"/><path d="M12 14.5c0-3.2 2.6-5.5 7-5.5 0 4-2.8 6-7 5.5z"/><path d="M7.5 21h9"/></svg>';
    const SUN = '<svg class="jg-sunico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2" fill="currentColor" stroke="none"/><path d="M12 2.6v2.6M12 18.8v2.6M2.6 12h2.6M18.8 12h2.6M5.4 5.4l1.8 1.8M16.8 16.8l1.8 1.8M5.4 18.6l1.8-1.8M16.8 7.2l1.8-1.8"/></svg>';
    function css() {
        if (D.getElementById('jgCss')) return; const st = D.createElement('style'); st.id = 'jgCss';
        st.textContent =
            '#whHud > .jg-bub{display:none}html.aq-on #whHud > .jg-bub{display:grid;place-items:center;position:fixed;left:max(14px,calc(env(safe-area-inset-left,0px) + 14px));bottom:calc(env(safe-area-inset-bottom,0px) + 18px);top:auto;right:auto;width:58px;height:58px;margin:0;padding:0;border-radius:50%;color:#fff;transform:none;' +
            'background:radial-gradient(circle at 34% 28%,rgba(255,255,255,.34),rgba(150,190,255,.16) 46%,rgba(120,160,230,.1));border:1px solid rgba(255,255,255,.34);-webkit-backdrop-filter:blur(14px) saturate(1.4);backdrop-filter:blur(14px) saturate(1.4);box-shadow:inset 0 0 18px rgba(170,220,255,.22),0 6px 22px rgba(0,10,40,.35)}' +
            'html.aq-on #whHud > .jg-bub[hidden]{display:none}#whHud > .jg-bub svg{width:26px;height:26px}#whHud > .jg-bub:active{transform:scale(.94)}' +
            '#jgBar{position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 14px);transform:translateX(-50%);z-index:60;width:min(430px,calc(100vw - 20px));box-sizing:border-box;padding:12px 12px 12px;border-radius:24px;color:#f2f5ff;font:600 15px/1.3 -apple-system,system-ui,sans-serif;' +
            'background:rgba(20,32,70,.5);-webkit-backdrop-filter:blur(22px) saturate(1.5);backdrop-filter:blur(22px) saturate(1.5);border:1px solid rgba(255,255,255,.26);box-shadow:0 10px 34px rgba(0,6,30,.45)}' +
            '#jgBar[hidden]{display:none}#jgBar .jg-q{margin:0 4px 10px;text-align:center;min-height:20px}#jgBar .jg-row{display:flex;gap:8px;align-items:stretch}' +
            '#jgBar .jg-seeds{display:flex;gap:6px;flex:1 1 auto;min-width:0;overflow-x:auto;scrollbar-width:none}#jgBar .jg-seeds::-webkit-scrollbar{display:none}' +
            '#jgBar button{font:inherit;color:inherit;border:1px solid rgba(255,255,255,.28);background:rgba(255,255,255,.1);border-radius:16px;min-height:48px;padding:0 14px;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
            '#jgBar button:active{background:rgba(255,255,255,.2)}#jgBar .jg-seed{display:flex;align-items:center;gap:4px;padding:0 10px 0 4px;flex:none}#jgBar .jg-seed img{width:38px;height:38px;display:block}#jgBar .jg-seed b{font-weight:700;font-variant-numeric:tabular-nums}' +
            '#jgBar .jg-seed[aria-pressed="true"]{background:rgba(143,231,255,.26);border-color:#8fe7ff;box-shadow:0 0 14px rgba(143,231,255,.4)}#jgBar .jg-done{background:linear-gradient(135deg,#8fe7ff,#5aa1fb);color:#06122e;border-color:transparent;font-weight:700;flex:none}' +
            '#jgBar .jg-out{flex:1 1 auto}#jgRing{position:fixed;z-index:59;pointer-events:none;border-radius:50%;border:2px solid rgba(143,231,255,.95);box-shadow:0 0 16px rgba(143,231,255,.7),inset 0 0 10px rgba(143,231,255,.5);transform:translate(-50%,-50%) scaleY(.34)}#jgRing[hidden]{display:none}' +
            'html.jg-plant .aq-hint{display:none}#jgNew{position:fixed;z-index:58;pointer-events:none;transform:translate(-50%,-50%) scaleY(.38)}#jgNew[hidden]{display:none}#jgNew i{position:absolute;inset:0;border-radius:50%;border:2px solid rgba(190,255,220,.95);box-shadow:0 0 18px rgba(160,255,210,.8);animation:jgNew 1.6s ease-out infinite}#jgNew i+i{animation-delay:.8s}' +
            '@keyframes jgNew{from{transform:scale(.3);opacity:1}to{transform:scale(1.25);opacity:0}}@media (prefers-reduced-motion: reduce){#jgNew i{animation:none;opacity:.9}#jgNew i+i{display:none}}' +
            '#jgPage .jg-wallet{display:flex;align-items:center;gap:var(--ld-s4)}#jgPage .jg-sunbig{flex:none;width:64px;height:64px;border-radius:50%;display:grid;place-items:center;color:#ffd978;background:radial-gradient(circle,rgba(255,217,120,.3),rgba(255,217,120,.04) 70%)}#jgPage .jg-sunbig svg{width:40px;height:40px}' +
            '#jgPage .jg-wallet .ld-sub{margin:2px 0 6px}#jgPage .jg-msg{min-height:22px;margin:var(--ld-s3) var(--ld-s1);color:var(--ld-accent);font-weight:600;text-align:center}' +
            '#jgPage .jg-grid{display:grid;grid-template-columns:1fr 1fr;gap:var(--ld-s3)}#jgPage .jg-item{display:flex;flex-direction:column;align-items:center;text-align:center;gap:2px;padding:10px 10px 12px;border-radius:var(--ld-r-lg);color:var(--ld-ink);font:inherit;cursor:pointer;background:var(--ld-glass-flat);border:1px solid var(--ld-rim);-webkit-tap-highlight-color:transparent}' +
            '#jgPage .jg-item:active{background:var(--ld-glass-press)}#jgPage .jg-item img{width:104px;height:104px;display:block;margin-bottom:2px}#jgPage .jg-item b{font-size:16px}#jgPage .jg-item small{color:var(--ld-ink-2);font-size:12px;line-height:1.3;min-height:16px}' +
            '#jgPage .jg-price{display:inline-flex;align-items:center;gap:5px;margin-top:8px;min-height:36px;padding:0 14px;border-radius:999px;font-weight:700;color:#06122e;background:linear-gradient(135deg,#ffe9a8,#ffc95e)}#jgPage .jg-price svg,#jgPage .jg-sw svg{width:16px;height:16px}' +
            '#jgPage .jg-price.is-short{background:rgba(255,255,255,.12);color:var(--ld-ink-2)}#jgPage .jg-bag{margin-top:6px;font-style:normal;font-size:12px;color:var(--ld-accent);min-height:16px}' +
            '#jgPage .jg-fly{display:flex;align-items:center;gap:var(--ld-s3);width:100%;text-align:left;flex-direction:row}#jgPage .jg-fly img{width:76px;height:76px;margin:0}#jgPage .jg-fly span.jg-tx{flex:1 1 auto;display:flex;flex-direction:column;gap:2px}#jgPage .jg-fly .jg-price{margin-top:0;flex:none}' +
            '#jgPage .jg-part{margin-top:var(--ld-s3)}#jgPage .jg-part>b{display:block;margin:0 var(--ld-s1) var(--ld-s2);font-size:15px}#jgPage .jg-sws{display:grid;grid-template-columns:repeat(4,1fr);gap:var(--ld-s2)}' +
            '#jgPage .jg-sw{display:flex;flex-direction:column;align-items:center;gap:5px;padding:10px 2px 8px;border-radius:var(--ld-r-md);font:inherit;font-size:12px;font-weight:600;color:var(--ld-ink);background:var(--ld-glass-flat);border:1px solid var(--ld-rim);cursor:pointer;min-height:84px;-webkit-tap-highlight-color:transparent}' +
            '#jgPage .jg-sw i{width:34px;height:34px;border-radius:50%;border:1px solid rgba(255,255,255,.55);box-shadow:inset -4px -5px 8px rgba(0,0,30,.3),inset 3px 3px 6px rgba(255,255,255,.5)}#jgPage .jg-sw.is-on{border-color:var(--ld-accent);box-shadow:0 0 14px rgba(var(--ld-accent-rgb),.4)}' +
            '#jgPage .jg-sw span{display:inline-flex;align-items:center;gap:3px;color:var(--ld-ink-2)}#jgPage .jg-sw.is-on span{color:var(--ld-accent)}#jgPage .jg-yours{margin:var(--ld-s2) var(--ld-s1) 0;color:var(--ld-ink-2);font-size:13px;text-align:center}' +
            '#jgPage .jg-next{display:flex;flex-direction:column;gap:var(--ld-s2);margin-bottom:var(--ld-s3)}#jgPage .jg-next .ld-label{margin:0}#jgPage .jg-nextT{margin:0;font-size:16px;line-height:1.4;color:var(--ld-ink)}#jgPage .jg-next .jg-yours{margin:0;text-align:left}' +
            '#jgPage .jg-item.is-sel,#jgPage .jg-sw.is-sel{border-color:#ffd978;box-shadow:0 0 0 2px rgba(255,217,120,.55),0 0 18px rgba(255,217,120,.35)}#jgPage .jg-have{color:var(--ld-accent)!important}' +
            '#jgPage .jg-sw em{font-style:normal;font-size:11px;line-height:1.2;color:var(--ld-ink);text-align:center;min-height:26px;display:flex;align-items:center}#jgPage .jg-sw span svg{width:12px;height:12px;color:#ffd978}' +
            '#jgPage.jg-buying .ld-main{padding-bottom:calc(env(safe-area-inset-bottom,0px) + 210px)}' +
            '#jgPage .jg-buy{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom,0px) + 12px);z-index:5;width:min(560px,calc(100vw - 20px));box-sizing:border-box;padding:14px 14px 12px;border-radius:24px;color:var(--ld-ink);background:rgba(18,26,54,.82);-webkit-backdrop-filter:blur(24px) saturate(1.5);backdrop-filter:blur(24px) saturate(1.5);border:1px solid rgba(255,255,255,.24);box-shadow:0 12px 36px rgba(0,6,30,.55)}' +
            '#jgPage .jg-buy[hidden]{display:none}#jgPage .jg-buyN{margin:0 2px 8px;font-weight:700;font-size:17px}#jgPage .jg-sum{display:flex;gap:8px}#jgPage .jg-sum span{flex:1 1 0;display:flex;flex-direction:column;gap:2px;padding:8px 10px;border-radius:14px;background:rgba(255,255,255,.07)}' +
            '#jgPage .jg-sum small{font-size:12px;color:var(--ld-ink-2)}#jgPage .jg-sum b{display:inline-flex;align-items:center;gap:4px;font-size:20px;font-variant-numeric:tabular-nums}#jgPage .jg-sum b svg{width:17px;height:17px;color:#ffd978}' +
            '#jgPage .jg-short{margin:8px 2px 0;font-size:13px;line-height:1.35;color:#ffd9a0}#jgPage .jg-buyRow{display:flex;gap:8px;margin-top:10px}#jgPage .jg-buyRow .ld-btn{flex:1 1 0;min-height:48px}#jgPage .jg-buyRow .ld-btn--primary{flex:1.6 1 0;display:inline-flex;align-items:center;justify-content:center;gap:6px}#jgPage .jg-buyRow svg{width:18px;height:18px}' +
            '#jgPage .jg-done{display:flex;align-items:center;gap:10px;margin:2px;font-weight:600;font-size:15px;line-height:1.35}#jgPage .jg-done svg{flex:none;width:26px;height:26px;color:#ffd978}' +
            '.jg-fx{position:fixed;left:0;top:0;z-index:2147483000;width:26px;height:26px;margin:-13px 0 0 -13px;color:#ffd978;pointer-events:none;filter:drop-shadow(0 0 8px rgba(255,210,110,.9))}.jg-fx svg{width:100%;height:100%}' +
            '@media (prefers-reduced-motion: reduce){#whHud > .jg-bub,#jgBar button{transition:none}}';
        D.head.appendChild(st);
    }
    /* 9 Dec 2026 (Emmanuel: "I don't like that there's another bubble there. The main interface always stays the same with the bubbles,
       so that planting a seed thing needs to go ... inside of the companion interface"): no garden bubble on Home any more. Her page
       (misty-hub.js, "Her garden") opens this page; GARDEN_BUBBLE turns the old bubble back on with one line. */
    const GARDEN_BUBBLE = false;
    function bubble() {
        const hud = D.getElementById('whHud'); if (!hud) return false;
        let b = hud.querySelector('.jg-bub');
        if (!GARDEN_BUBBLE) { if (b) b.remove(); return true; }
        if (!b) { css(); b = D.createElement('button'); b.type = 'button'; b.className = 'jg-bub'; b.setAttribute('data-hb', 'garden'); b.innerHTML = ICO; b.addEventListener('click', () => openPage()); hud.appendChild(b); }
        const l = t('bub'); if (b.getAttribute('aria-label') !== l) b.setAttribute('aria-label', l);
        const away = night(); if (b.hidden !== away) b.hidden = away;   /* not at night: her home sleeps */
        return true;
    }
    function bar() {
        if (S.bar && S.bar.isConnected) return S.bar; const host = D.body; if (!host) return null; css();   /* on the body: Home's layout script tidies its own children away */
        S.bar = D.createElement('div'); S.bar.id = 'jgBar'; S.bar.hidden = true; S.bar.setAttribute('role', 'group'); S.bar.setAttribute('data-noi18n', '');
        S.bar.addEventListener('click', ev => {
            const b = ev.target && ev.target.closest ? ev.target.closest('[data-jg]') : null; if (!b) return; const k = b.getAttribute('data-jg');
            if (k === 'done') setMode(false);
            else if (k === 'shop') { setMode(false); openPage(); }
            else if (k === 'seed') { S.kind = b.getAttribute('data-kind'); S.pick = ''; say(''); paintBar(); }
            else if (k === 'out') { if (S.pick && remove(S.st, S.pick)) { S.pick = ''; save(); snd('bump'); say(''); paintBar(); } }
        });
        host.appendChild(S.bar);
        S.ring = D.createElement('div'); S.ring.id = 'jgRing'; S.ring.hidden = true; S.ring.setAttribute('aria-hidden', 'true'); host.appendChild(S.ring);
        return S.bar;
    }
    function say(text, s) { S.msg = text || ''; S.msgT = S.msg ? S.now + (s || 3.2) : 0; }
    function paintBar() {
        const b = bar(); if (!b) return;
        const have = KIND_IDS.filter(k => S.st.bag[k] > 0);
        if (!S.pick && (!S.kind || !(S.st.bag[S.kind] > 0))) S.kind = have[0] || '';
        const picked = S.pick ? S.st.plants.find(p => p.id === S.pick) : null; if (S.pick && !picked) S.pick = '';
        const q = S.msg || (picked ? t('picked', { t: kindName(picked.k) }) : S.st.plants.filter(q => !q.gift).length >= G.MAX ? t('full') : S.kind ? t('askKind', { t: kindName(S.kind) }) : t('none'));
        let row = '';
        if (picked) row = '<button type="button" class="jg-out" data-jg="out">' + esc(t('out')) + '</button>';
        else if (have.length) row = '<div class="jg-seeds">' + have.map(k => '<button type="button" class="jg-seed" data-jg="seed" data-kind="' + k + '" aria-pressed="' + (S.kind === k) + '" aria-label="' + esc(t('seedN', { t: kindName(k), n: S.st.bag[k] })) + '"><img alt="" src="' + thumb(k, 3) + '"><b>' + S.st.bag[k] + '</b></button>').join('') + '</div>';
        else row = '<button type="button" class="jg-out" data-jg="shop">' + esc(t('shop')) + '</button>';
        const html = '<p class="jg-q" aria-live="polite">' + esc(q) + '</p><div class="jg-row">' + row + '<button type="button" class="jg-done" data-jg="done">' + esc(t('done')) + '</button></div>';
        if (b._html !== html) { b.innerHTML = html; b._html = html; }
    }
    function setMode(on) {
        on = !!on; const j = J(), st = j && j.state && j.state();
        if (on && (!st || !st.on || night() || H.classList.contains('lr-on') || H.classList.contains('lr-wait'))) return false;
        if (S.mode === (on ? 'plant' : '')) return true;
        S.mode = on ? 'plant' : ''; S.pick = ''; say(''); H.classList.toggle('jg-plant', on);
        const b = bar(); if (b) { b.hidden = !on; if (on) paintBar(); } if (S.ring) S.ring.hidden = true;
        if (on) { try { j.holo(false); j.awake(25); } catch (e) { } S.touchT = S.now; }
        return true;
    }
    /* a tap in her home (jelly-home.js hands it over): in plant mode on the ground or on a plant; otherwise on a plant, which shivers */
    function tap(x, y, vw) {
        S.touchT = S.now; const hit = plantUnder(x, y);
        if (S.mode !== 'plant') { if (hit && S.sp[hit.id]) { S.sp[hit.id].wob = 1; snd('bump'); } return; }
        if (hit) { S.pick = S.pick === hit.id ? '' : hit.id; say(''); snd('bump'); paintBar(); return; }
        const v = view(), g = v && ground((x - vw.r.left) / vw.r.width * 2 - 1, 1 - (y - vw.r.top) / vw.r.height * 2, v);
        if (!g) { say(t('sky')); paintBar(); return; }
        const res = S.pick ? move(S.st, S.pick, g.x, g.z) : S.kind ? plant(S.st, S.kind, g.x, g.z, today()) : { why: 'bag' };
        if (res.why) { say(res.why === 'close' ? t('close') : res.why === 'full' ? t('full') : res.why === 'far' ? t('sky') : ''); paintBar(); return; }
        if (S.sp[res.id]) S.sp[res.id].pop = 1;
        const moved = !!S.pick;
        if (S.pick) S.pick = ''; else { const grown = sync(); void grown; S.fresh = { id: res.id, until: S.now + 9 }; }   /* a healthy action from earlier today counts for the new seed at once */
        save(); snd('drop'); try { navigator.vibrate && navigator.vibrate(8); } catch (e) { } say(moved ? '' : t('planted'), 5); paintBar();
    }
    /* a seed you just planted: rings of light pulse round it for a few seconds, so you see where it is */
    function freshMark() {
        let el = D.getElementById('jgNew'); const f = S.fresh, b = f && S.now < f.until ? S.boxes.find(x => x.id === f.id) : null;
        if (f && S.now >= f.until) S.fresh = null;
        if (H.classList.contains('lr-on') || H.classList.contains('lr-wait') || H.classList.contains('aq-holo')) { if (el) el.hidden = true; return; }
        if (!b) { if (el && !el.hidden) el.hidden = true; return; }
        if (!el) { css(); el = D.createElement('div'); el.id = 'jgNew'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = '<i></i><i></i>'; D.body.appendChild(el); }
        el.hidden = false; const w = Math.max(56, b.w * 1.4); el.style.width = el.style.height = w + 'px'; el.style.left = b.x + 'px'; el.style.top = (b.y - 6) + 'px';
    }
    const garden = {
        tick(dt, e) {
            S.now += dt; S.env = e;
            if ((S.syncIn -= dt) <= 0) { S.syncIn = S.synced ? 30 : 2; sync(); bubble(); }
            if (S.mode && (e.holo || tourOn() || e.night)) setMode(false);
            if (!!e.night !== S.wasNight) { S.wasNight = !!e.night; bubble(); }
            draw(dt, e); tintStep(dt);
            if ((S.lookIn -= dt) <= 0) { S.lookIn = 2; look(e); }
            freshMark();
            if (S.mode) {
                if (S.msgT && S.now > S.msgT) { say(''); paintBar(); }
                const b = S.pick && S.boxes.find(x => x.id === S.pick);
                if (S.ring) { S.ring.hidden = !b; if (b) { const w = Math.max(44, b.w * 1.15); S.ring.style.width = S.ring.style.height = w + 'px'; S.ring.style.left = b.x + 'px'; S.ring.style.top = b.y + 'px'; } }
            }
        },
        off() { hideAll(); if (S.mode) setMode(false); S.focus = null; const n = D.getElementById('jgNew'); if (n) n.hidden = true; },
        hit(x, y) { return S.mode === 'plant' || !!plantUnder(x, y); },
        tap
    };
    const night = () => !!(S.env && S.env.night);
    const tourOn = () => { try { return !!(W.LowiTutorial && W.LowiTutorial.isOn && W.LowiTutorial.isOn()); } catch (e) { return false; } };

    /* ---------- the Garden page (a full page in the shared design system: lowi-design.js) ---------- */
    function ensureDesign(cb) {
        if (!D.querySelector('link[href*="lowi-design.css"]')) { const l = D.createElement('link'); l.rel = 'stylesheet'; l.href = 'lowi-design.css'; D.head.appendChild(l); }
        if (W.LowiDesign) return cb();
        let j = D.querySelector('script[src*="lowi-design.js"]'); if (!j) { j = D.createElement('script'); j.src = 'lowi-design.js'; D.head.appendChild(j); }
        j.addEventListener('load', () => cb());
    }
    const priceTag = (price, bal) => '<span class="jg-price' + (bal < price ? ' is-short' : '') + '">' + SUN + price + '</span>';
    const cname = () => { let c = null; try { c = W.LowiBirthCompanion && W.LowiBirthCompanion.get ? W.LowiBirthCompanion.get() : null; } catch (e) { } return String((c && c.name) || (W.LowiDefaultName ? W.LowiDefaultName() : '') || 'Misty').trim().slice(0, 24); };
    /* what an item is called on the page and in the checkout */
    function itemName(item) { const a = String(item || '').split(':'); return a[0] === 'seed' ? kindName(a[1]) : item === 'fly' ? t('fly') : a[0] === 'drop' ? t(a[1]) + ': ' + colName(a[2]) : ''; }
    /* 9 Dec 2026 (Emmanuel: "I don't know if I'm actually spending something ... There needs to definitely be like a more guidance"):
       the page says the next step in words, every price is next to what you have, and buying is two taps: the thing (it shows its price,
       what you have and what is left after), then Buy. The sunbeams then fly out of your number into the thing and the number counts
       down; a colour goes home with her, who mixes it in (mixStart). */
    function nextHtml(st, bal, seeds, n) {
        const cheap = Math.min.apply(null, KIND_IDS.map(k => KINDS[k].price));
        const what = seeds ? t('nextPlant', { n: seeds === 1 ? t('seed1') : t('seedsN', { n: seeds }) }) : bal >= cheap ? t('nextBuy') : t('nextEarn');
        return '<section class="ld-card jg-next" aria-label="' + esc(t('next')) + '"><p class="ld-label">' + esc(t('next')) + '</p><p class="jg-nextT">' + esc(what) + '</p>' +
            (seeds ? '<button type="button" class="ld-btn ld-btn--primary ld-btn--block ld-btn--lg" data-jg="plant">' + esc(t('plantBtn')) + '</button>' : '') +
            '<p class="jg-yours">' + esc(n === 0 ? t('yours0') : (n === 1 ? t('yours1') : t('yours', { n })) + ' ' + t('nextGrow')) + '</p></section>';
    }
    function paintPage() {
        const pg = S.page; if (!pg) return; const st = S.st, bal = S.shown != null && S.anim ? S.shown : balance(st), seeds = KIND_IDS.reduce((n, k) => n + st.bag[k], 0), n = st.plants.length, sel = S.sel || '';
        const swatch = c => 'background:radial-gradient(circle at 34% 30%,#fff,' + rgb(c) + ' 46%,' + rgb(mix(c, DEEP, 0.45)) + ')';
        const STONE_LOOK = { moon: 'background:radial-gradient(circle at 34% 28%,#fff,#cfe0ff 22%,#8aa6d8 48%,#3b4766 78%,#1b2236)', ember: 'background:radial-gradient(circle at 70% 70%,rgba(255,140,50,.95),rgba(255,90,20,0) 30%),linear-gradient(135deg,transparent 46%,#ff8a3a 48%,#ffb36b 50%,transparent 53%),radial-gradient(circle at 34% 30%,#6b5a5e,#2c2226 60%,#140e10)', mint: 'background:radial-gradient(circle at 30% 30%,#b8ffc8 0,#58c46e 18%,rgba(60,150,80,0) 38%),radial-gradient(circle at 68% 62%,#8ef0a0 0,#3f9a55 14%,rgba(60,150,80,0) 32%),radial-gradient(circle at 40% 40%,#4b5a66,#232c36 70%)' };
        const part = p => '<div class="jg-part"><b>' + esc(t(p)) + '</b><div class="jg-sws">' +
            '<button type="button" class="jg-sw' + (st.on[p] ? '' : ' is-on') + '" data-jg="use" data-part="' + p + '" data-name="" aria-pressed="' + !st.on[p] + '" aria-label="' + esc(t(p) + ': ' + t('own')) + '"><i style="background:radial-gradient(circle at 34% 30%,#dff,#3d9aa8 46%,#0a1f44)"></i><em>' + esc(t('own')) + '</em><span>' + esc(st.on[p] ? t('useIt') : t('isOn')) + '</span></button>' +
            Object.keys(DROPS[p]).map(name => { const own = st.own.indexOf(p + ':' + name) >= 0, on = st.on[p] === name, item = 'drop:' + p + ':' + name;
                return '<button type="button" class="jg-sw' + (on ? ' is-on' : '') + (sel === item ? ' is-sel' : '') + '" data-jg="' + (own ? 'use' : 'pick') + '" data-item="' + item + '" data-part="' + p + '" data-name="' + name + '"' + (own ? ' aria-pressed="' + on + '"' : ' aria-pressed="' + (sel === item) + '"') + ' aria-label="' + esc(own ? t(p) + ': ' + colName(name) : t('buy', { t: t(p) + ' ' + colName(name), n: DROP.price })) + '"><i style="' + (p === 'stone' ? STONE_LOOK[name] : swatch(DROPS[p][name])) + '"></i><em>' + esc(colName(name)) + '</em><span>' + (own ? esc(on ? t('isOn') : t('useIt')) : SUN + DROP.price) + '</span></button>'; }).join('') + '</div></div>';
        pg.col.innerHTML =
            '<section class="ld-card ld-card--hero ld-card--rim jg-wallet"><div class="jg-sunbig" aria-hidden="true">' + SUN + '</div><div><div class="ld-num jg-bal">' + bal + '</div><p class="ld-sub">' + esc(t('beams')) + '</p><span class="ld-cap">' + esc(t('how')) + '</span></div></section>' +
            '<p class="jg-msg" role="status" aria-live="polite">' + esc(S.pageMsg) + '</p>' +
            nextHtml(st, bal, seeds, n) +
            '<p class="ld-label">' + esc(t('seeds')) + '</p><p class="ld-sub">' + esc(t('seedsQ')) + '</p><div class="jg-grid">' +
            KIND_IDS.map(k => { const f = fullIn(k), item = 'seed:' + k; return '<button type="button" class="jg-item' + (sel === item ? ' is-sel' : '') + '" data-jg="pick" data-item="' + item + '" aria-pressed="' + (sel === item) + '" aria-label="' + esc(t('buy', { t: kindName(k), n: KINDS[k].price })) + '"><img alt="" src="' + thumb(k, 3) + '"><b>' + esc(kindName(k)) + '</b><small>' + esc(t('fullIn', { a: f[0], b: f[1] })) + '</small>' + priceTag(KINDS[k].price, bal) + '<i class="jg-bag">' + (st.bag[k] ? esc(t('have', { n: st.bag[k] })) : '') + '</i></button>'; }).join('') + '</div>' +
            '<p class="ld-label">' + esc(t('flies')) + '</p><button type="button" class="jg-item jg-fly' + (sel === 'fly' ? ' is-sel' : '') + '" data-jg="pick" data-item="fly" aria-pressed="' + (sel === 'fly') + '" aria-label="' + esc(t('buy', { t: t('fly'), n: FLY.price })) + '"><img alt="" src="' + thumb('fly', 3) + '"><span class="jg-tx"><b>' + esc(t('fly')) + '</b><small>' + esc(n ? t('fliesS') : t('flyNeed')) + '</small><small class="jg-have">' + esc(st.flies >= G.FLY_MAX ? t('flyFull') : t('flyHave', { n: st.flies, m: G.FLY_MAX - st.flies })) + '</small></span>' + priceTag(FLY.price, bal) + '</button>' +
            '<p class="ld-label">' + esc(t('drops')) + '</p><p class="ld-sub">' + esc(t('dropsS', { c: cname() })) + '</p>' + PARTS.map(part).join('') +
            '<p class="ld-note">' + esc(t('note')) + '</p>';
        paintBuy();
    }
    /* the checkout at the bottom of the page: what it is, what it costs, what you have, what is left after, and Buy */
    function paintBuy() {
        const pg = S.page; if (!pg) return; let el = pg.root.querySelector('.jg-buy');
        const item = S.sel, price = priceOf(item), bal = balance(S.st);
        /* just bought: the bar says what you spent and what happens now, where your eyes are, for a few seconds */
        if ((!item || !price) && S.doneMsg && performance.now() < S.doneT) {
            if (!el) { el = D.createElement('div'); el.className = 'jg-buy'; el.setAttribute('role', 'group'); el.addEventListener('click', pageClick); pg.root.appendChild(el); }
            el.hidden = false; pg.root.classList.add('jg-buying'); el.innerHTML = '<p class="jg-done" role="status">' + SUN + '<span>' + esc(S.doneMsg) + '</span></p>';
            clearTimeout(S.doneTm); S.doneTm = setTimeout(() => { S.doneMsg = ''; paintBuy(); }, Math.max(0, S.doneT - performance.now()) + 20); return;
        }
        if (!item || !price) { if (el) el.hidden = true; pg.root.classList.remove('jg-buying'); return; }
        if (!el) { el = D.createElement('div'); el.className = 'jg-buy'; el.setAttribute('role', 'group'); el.addEventListener('click', pageClick); pg.root.appendChild(el); }
        const ok = bal >= price, need = price - bal;
        el.hidden = false; pg.root.classList.add('jg-buying'); el.setAttribute('aria-label', itemName(item));
        el.innerHTML = '<p class="jg-buyN">' + esc(itemName(item)) + '</p>' +
            '<div class="jg-sum"><span><small>' + esc(t('cost')) + '</small><b>' + SUN + price + '</b></span><span><small>' + esc(t('youHave')) + '</small><b class="jg-have2">' + SUN + bal + '</b></span>' +
            (ok ? '<span><small>' + esc(t('after')) + '</small><b>' + SUN + (bal - price) + '</b></span>' : '') + '</div>' +
            (ok ? '' : '<p class="jg-short">' + esc(need === 1 ? t('need1') : t('need', { n: need })) + '</p>') +
            '<div class="jg-buyRow"><button type="button" class="ld-btn ld-btn--glass" data-jg="unpick">' + esc(t('cancel')) + '</button><button type="button" class="ld-btn ld-btn--primary" data-jg="buy" data-item="' + esc(item) + '"' + (ok ? '' : ' disabled') + '>' + SUN + esc(t('buyFor', { n: price })) + '</button></div>';
    }
    /* the sunbeams leave your number and fly into what you bought; your number counts down while they go */
    function spendFx(item, price, from, done) {
        const pg = S.page; if (!pg) { done(); return; }
        const src = (pg.root.querySelector('.jg-buy:not([hidden]) .jg-have2') || pg.root.querySelector('.jg-bal')), dst = pg.col.querySelector('[data-item="' + item + '"]');
        const rm = W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches, a = src && src.getBoundingClientRect(), b = dst && dst.getBoundingClientRect();
        const nums = () => pg.root.querySelectorAll('.jg-bal, .jg-have2');
        S.anim = true; S.shown = from;
        const setN = v => { S.shown = v; nums().forEach(el => { const svg = el.querySelector('svg'); el.textContent = String(v); if (svg) el.insertBefore(svg, el.firstChild); }); };
        if (rm || !a || !b || !Element.prototype.animate) { setN(from - price); S.anim = false; done(); return; }
        const n = Math.min(price, 8), dur = 760, gap = 110;
        for (let i = 0; i < n; i++) {
            const sp = D.createElement('span'); sp.className = 'jg-fx'; sp.innerHTML = SUN; sp.setAttribute('aria-hidden', 'true'); D.body.appendChild(sp);
            const x0 = a.left + a.width / 2, y0 = a.top + a.height / 2, x1 = b.left + b.width / 2 + (i % 3 - 1) * 10, y1 = b.top + b.height * 0.42, mx = (x0 + x1) / 2 + (i % 2 ? 40 : -40), my = Math.min(y0, y1) - 70 - i * 6;
            sp.animate([{ transform: 'translate(' + x0 + 'px,' + y0 + 'px) scale(.6)', opacity: 0 }, { transform: 'translate(' + x0 + 'px,' + y0 + 'px) scale(1.1)', opacity: 1, offset: 0.12 }, { transform: 'translate(' + mx + 'px,' + my + 'px) scale(1)', opacity: 1, offset: 0.55 }, { transform: 'translate(' + x1 + 'px,' + y1 + 'px) scale(.4)', opacity: 0.2 }],
                { duration: dur, delay: i * gap, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'both' }).onfinish = () => sp.remove();
        }
        let k = 0; const step = Math.max(1, Math.round(price / n));
        const tm = setInterval(() => { k++; setN(Math.max(from - price, from - k * step)); snd('bump'); if (k >= n) { clearInterval(tm); setN(from - price); } }, gap);
        setTimeout(() => { try { dst.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.07)' }, { transform: 'scale(1)' }], { duration: 380, easing: 'ease-out' }); } catch (e) { } S.anim = false; done(); }, (n - 1) * gap + dur);
    }
    /* a colour drop goes home: both pages step aside and she mixes it in */
    function goMix(part) {
        mixStart(part);
        setTimeout(() => {
            closePage(); try { W.LowiMistyHub && W.LowiMistyHub.close && W.LowiMistyHub.close(); } catch (e) { }
            let n = 0; const go = () => { const j = J(); try { j && j.holo && j.holo(false); j && j.awake && j.awake(30); } catch (e) { } const th = TH(); let ok = false; try { ok = !!(th && th.mix && th.mix()); } catch (e) { } if (!ok && ++n < 8 && S.mix && S.mix.phase === 'wait') setTimeout(go, 400); };
            setTimeout(go, 420);
        }, 1300);
    }
    function pageClick(ev) {
        const b = ev.target && ev.target.closest ? ev.target.closest('[data-jg]') : null; if (!b || b.disabled || S.anim) return; const k = b.getAttribute('data-jg'), item = b.getAttribute('data-item') || '';
        if (k === 'plant') { closePage(); setTimeout(() => setMode(true), 60); return; }
        if (k === 'pick') { S.sel = S.sel === item ? '' : item; S.pageMsg = ''; S.doneMsg = ''; snd('bump'); }
        else if (k === 'unpick') { S.sel = ''; }
        else if (k === 'use') {
            const part = b.getAttribute('data-part'), name = b.getAttribute('data-name') || '';
            if (S.st.on[part] !== name && use(S.st, part, name)) { save(); S.sel = ''; S.pageMsg = t('useDrop', { c: cname() }); snd('note', { n: 2 }); goMix(part); }
        }
        else if (k === 'buy') {
            const a = item.split(':'), from = balance(S.st), res = buy(S.st, item);
            if (res.ok) {
                save(); snd('note', { n: 4 }); S.sel = '';
                S.pageMsg = a[0] === 'seed' ? t('got', { n: res.price, t: kindName(a[1]) }) : item === 'fly' ? t('gotFly', { n: res.price }) : t('gotDrop', { n: res.price, c: cname() });
                const msg = S.pageMsg;
                spendFx(item, res.price, from, () => { if (!S.page) return; S.doneMsg = msg; S.doneT = performance.now() + 4500; const y = S.page.main.scrollTop; paintPage(); S.page.main.scrollTop = y; if (a[0] === 'drop') goMix(a[1]); });
                return;
            }
            else if (res.why === 'beams') S.pageMsg = res.need === 1 ? t('need1') : t('need', { n: res.need });
            else if (res.why === 'have' && item === 'fly') S.pageMsg = t('flyFull');
        }
        const y = S.page.main.scrollTop; paintPage(); S.page.main.scrollTop = y;
        /* the thing you picked stays in full view above the checkout bar (a long German line must not hide under it) */
        if (k === 'pick' && S.sel) try { const it = S.page.main.querySelector('[data-item="' + S.sel + '"]'), bar = S.page.root.querySelector('.jg-buy'); if (it && bar) { const over = it.getBoundingClientRect().bottom + 12 - bar.getBoundingClientRect().top; if (over > 0) S.page.main.scrollBy({ top: over, behavior: W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); } } catch (e) { }
    }
    function openPage() {
        if (S.page) return true; if (S.mode) setMode(false);
        ensureDesign(() => {
            if (S.page || !W.LowiDesign) return; css(); sync(); S.pageMsg = ''; S.sel = ''; S.anim = false;
            const sh = W.LowiDesign.shell({ door: 'world', title: t('title'), back: closePage, backLabel: t('back'), id: 'jgPage' });
            sh.root.setAttribute('role', 'dialog'); sh.root.setAttribute('aria-modal', 'true'); sh.root.setAttribute('aria-label', t('title')); sh.root.setAttribute('data-noi18n', '');
            S.page = sh; sh.col.addEventListener('click', pageClick); D.body.appendChild(sh.root); paintPage();
            try { sh.head.querySelector('.ld-back').focus({ preventScroll: true }); } catch (e) { }
        });
        return true;
    }
    function closePage() { const pg = S.page; if (!pg) return; S.page = null; try { pg.root.remove(); } catch (e) { } try { const b = D.querySelector('#mistyHub [data-mh="garden"]') || D.querySelector('#whHud .jg-bub'); b && b.focus({ preventScroll: true }); } catch (e) { } }
    D.addEventListener('keydown', ev => {
        if (ev.key === 'Escape') { if (S.page) { closePage(); ev.stopPropagation(); } else if (S.mode) setMode(false); return; }
        if (ev.metaKey || ev.ctrlKey || ev.altKey || !(ev.key === 'g' || ev.key === 'G')) return; const tg = ev.target; if (tg && /INPUT|TEXTAREA|SELECT/.test(tg.tagName)) return;
        const j = J(), st = j && j.state && j.state(); if (st && st.on && !S.page && !H.classList.contains('lr-on')) openPage();
    });
    W.addEventListener('storage', ev => { if (ev.key === KEY) { S.st = parse(LS.get(KEY)); if (S.page) paintPage(); } });

    let tries = 0; (function boot() { const j = J(); if (j && j.props && j.play) { css(); j.props.add(garden); bubble(); sync(); return; } if (++tries < 240) setTimeout(boot, 500); })();
    /* the ride (stream-ride.js homeProps): your plants, standing where they stand, in their own pictures */
    const rideCv = {};
    function ridePics() {
        return S.st.plants.map(p => { const s = stage(p), key = p.k + ':' + s + ':' + (S.st.on.leaf || ''), n = +p.id.slice(1), vary = (0.88 + (hash(n, 3) % 100) / 100 * 0.26) * (p.gift ? GIFT.BIG : 1);
            if (!rideCv[key]) rideCv[key] = canvasFor(p.k, s);
            return { x: p.x, z: p.z, h: KINDS[p.k].h * vary / G.FRAME * (s === 0 ? 2.2 : 1), w: 1, base: G.BASE, cv: rideCv[key] }; });
    }
    W.LowiJellyGarden = Object.assign({
        state: () => ({ mode: S.mode, kind: S.kind, pick: S.pick, plants: S.st.plants.map(p => Object.assign({ stage: stage(p) }, p)), bag: Object.assign({}, S.st.bag), flies: S.st.flies, shown: S.flies.filter(f => f.sp.visible).length, own: S.st.own.slice(), on: Object.assign({}, S.st.on), balance: balance(S.st), earned: earned(S.st), spent: S.st.spent, boxes: S.boxes.map(b => ({ id: b.id, x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.w), h: Math.round(b.h) })), page: !!S.page, msg: S.msg, synced: S.synced }),
        count: () => S.st.plants.length, seen: () => S.boxes.length,
        /* 15 Dec 2026: the birthday garden (birthday.js): given once per key, kept with the garden; null when it was given already */
        giveGift: key => { S.st = parse(LS.get(KEY)); const r = gift(S.st, key, today()); if (r) { save(); if (S.page) paintPage(); } return r; }, gifts: () => S.st.gifts.slice(),
        /* 9 Dec 2026: letters on stone (stone-letters.js) spend sunbeams too, from the same purse (the server checks its own week) */
        spend: n => { n = Math.max(0, n | 0); if (!n || balance(S.st) < n) return false; S.st.spent += n; save(); if (S.page) paintPage(); return true; }, visit, open: openPage, close: closePage, plantMode: setMode, ridePics, mixGo, mixing: () => (S.mix ? { part: S.mix.part, phase: S.mix.phase, t: +S.mix.t.toFixed(2), x: S.mix.x, z: S.mix.z } : null), sync: () => { const g = sync(); if (S.page) paintPage(); return g; }
    }, core);
})();
