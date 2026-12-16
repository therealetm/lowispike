/* LOWiSPIKE cave gifts (15 Dec 2026, the owner: "sometimes when you're driving around the galaxy, just playing the game, you can
   enter like a bubble that is just white, and when you're in there, it's like a mountain ... a jelly mountain, planet, full of gifts,
   that you can collect, which you can use to decorate your cave").

   - The gifts: in Christmas week (festive-core.js: 24 to 31 December) the stream ride (stream-ride.js) now and then has a white
     bubble beside the stream. Inside it is a snowy jelly mountain with wrapped gifts on it; flying into a gift opens it and the
     thing inside goes into your bag: a little snow tree, a jelly snowman, a star, a glass bauble, an ice lantern or a gift box.
   - Your cave: at Home, while there is something in your bag, a gift bubble shows (a symbol and the number). A tap on it: pick a
     thing, tap the ground of her home, and it stands there. A tap on a thing that stands picks it up: the next tap on the ground
     moves it, "Take back" puts it into your bag again. What stands in your cave stays, after Christmas too, and it stands in the
     ride's home as well (stream-ride.js homeProps).
   No XP, no points, nothing to buy, no streak (AGENTS.md: taps and play earn nothing). Kept on this phone in one key,
   lowispike.cave.gifts.v1; as every lowispike.* key it is in the account backup (DATA_CONTRACTS.md). Drawn in the world's own scene
   as sprites, the way her garden is (jelly-garden.js), through LowiJellyHome.props: without the 3D world (reduced motion, no WebGL,
   Save-Data, Calm) nothing here runs and the bubble is not shown.
   Pure helpers at the top are tested in tests/xmas-ride-20261215.test.cjs. */
(function () {
    'use strict';
    const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
    const KEY = 'lowispike.cave.gifts.v1', DAY = /^\d{4}-\d{2}-\d{2}$/;
    /* EYE: the eye's height over his water (home-stream.js, metres); NEAR / FAR: how close and how far a thing can stand; GAP: room
       between two; MAX: things standing in one cave; BAG: most of one kind in the bag; FRAME / BASE: where a thing stands in its
       picture; PLANET: gifts on one mountain; CHANCE: after the first ride of a day, how often a ride has the white bubble (of 100) */
    const X = { EYE: 1.6, NEAR: 1.25, FAR: 10, GAP: 0.24, MAX: 24, BAG: 99, FRAME: 0.83, BASE: 0.094, PLANET: 9, CHANCE: 50 };
    /* h: how tall it stands in the cave (metres) */
    const KINDS = { tree: { h: 0.9 }, snowman: { h: 0.62 }, star: { h: 0.56 }, lantern: { h: 0.46 }, bauble: { h: 0.36 }, gift: { h: 0.38 } };
    const KIND_IDS = Object.keys(KINDS);
    const hash = (a, b) => { let h = (Math.imul((a | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul((b | 0) + 0x7f4a7c15, 0xc2b2ae35)) >>> 0; h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d) >>> 0; h ^= h >>> 12; return h >>> 0; };
    function blank() { return { v: 1, bag: {}, placed: [], n: 0, got: 0, day: '' }; }
    function parse(raw) {
        const st = blank(); let o = null; try { o = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch (e) { o = null; }
        if (!o || typeof o !== 'object') return st;
        for (const k of KIND_IDS) { const n = o.bag && +o.bag[k]; if (n > 0 && isFinite(n)) st.bag[k] = Math.min(X.BAG, Math.floor(n)); }
        const seen = {};
        (Array.isArray(o.placed) ? o.placed : []).forEach(p => {
            if (!p || !KINDS[p.k] || !isFinite(+p.x) || !isFinite(+p.z) || st.placed.length >= X.MAX) return;
            const id = /^g\d{1,6}$/.test(p.id) && !seen[p.id] ? p.id : ''; if (!id) return; seen[id] = 1;
            st.placed.push({ id, k: p.k, x: +(+p.x).toFixed(3), z: +(+p.z).toFixed(3) });
        });
        st.n = Math.max(0, Math.floor(+o.n) || 0, ...st.placed.map(p => +p.id.slice(1)));
        st.got = Math.max(0, Math.floor(+o.got) || 0);
        st.day = typeof o.day === 'string' && DAY.test(o.day) ? o.day : '';
        return st;
    }
    const total = st => KIND_IDS.reduce((n, k) => n + (st.bag[k] | 0), 0);
    /* what is in gift i of the mountain made from this ride's number: every kind comes, in a mixed order */
    function kindAt(seed, i) { const o = hash(seed, 77) % KIND_IDS.length, step = [1, 5][hash(seed, 78) % 2]; return KIND_IDS[(o + (i | 0) * step) % KIND_IDS.length]; }
    function collect(st, kind) { if (!KINDS[kind]) return false; st.bag[kind] = Math.min(X.BAG, (st.bag[kind] | 0) + 1); st.got = (st.got | 0) + 1; return true; }
    /* does this ride have the white bubble? Only in Christmas week; the first ride of each day always, after that about every other
       ride. -> null, or { f: how far along the stream (0..1 of the part in the open), a: on which side of it (radians) } */
    function bubble(seed, st, day, xmas) {
        if (!xmas) return null;
        if (st && st.day === day && hash(seed, 3) % 100 >= X.CHANCE) return null;
        return { f: 0.22 + (hash(seed, 5) % 1000) / 1000 * 0.4, a: (hash(seed, 7) % 628) / 100 };
    }
    /* the day (LowiFestive.today(): a walk may pin it) as 'YYYY-MM-DD' */
    const dayKey = t => { const d = new Date(t), p = n => (n < 10 ? '0' : '') + n; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); };
    /* ---------- the ground of her home (the same measure as her garden: jelly-garden.js) ---------- */
    function basis(v) {
        const cy = Math.cos(v.yaw), sy = Math.sin(v.yaw), cp = Math.cos(v.pitch), sp = Math.sin(v.pitch);
        return { F: [sy * cp, sp, -cy * cp], R: [cy, 0, sy], U: [-sy * sp, cp, cy * sp], eo: v.eo || [0, 0, 0] };
    }
    function ground(nx, ny, v) {
        const b = basis(v), a = nx * v.tanX, c = ny * v.tanY, dx = b.F[0] + b.R[0] * a + b.U[0] * c, dy = b.F[1] + b.R[1] * a + b.U[1] * c, dz = b.F[2] + b.R[2] * a + b.U[2] * c;
        if (!(dy < -0.03)) return null;
        const t = (-X.EYE - b.eo[1]) / dy, x = b.eo[0] + dx * t, z = b.eo[2] + dz * t, d = Math.hypot(x, z);
        if (!(d >= X.NEAR && d <= X.FAR)) return null;
        return { x: +x.toFixed(3), z: +z.toFixed(3), d };
    }
    function project(x, h, z, v) {
        const b = basis(v), qx = x - b.eo[0], qy = -X.EYE + h - b.eo[1], qz = z - b.eo[2], f = qx * b.F[0] + qy * b.F[1] + qz * b.F[2];
        if (!(f > 0.35)) return null;
        return { nx: (qx * b.R[0] + qz * b.R[2]) / f / v.tanX, ny: (qx * b.U[0] + qy * b.U[1] + qz * b.U[2]) / f / v.tanY, f };
    }
    /* may something stand at (x, z)? '' = yes */
    function spotFree(st, x, z, skipId) {
        const d = Math.hypot(x, z); if (!isFinite(d) || d < X.NEAR || d > X.FAR) return 'far';
        for (const p of st.placed) if (p.id !== skipId && Math.hypot(p.x - x, p.z - z) < X.GAP) return 'close';
        return '';
    }
    function place(st, kind, x, z) {
        if (!KINDS[kind] || !(st.bag[kind] > 0)) return { why: 'bag' };
        if (st.placed.length >= X.MAX) return { why: 'full' };
        const why = spotFree(st, x, z, ''); if (why) return { why };
        st.bag[kind]--; if (!st.bag[kind]) delete st.bag[kind];
        const id = 'g' + (++st.n); st.placed.push({ id, k: kind, x: +x.toFixed(3), z: +z.toFixed(3) }); return { id };
    }
    function move(st, id, x, z) { const p = st.placed.find(q => q.id === id); if (!p) return { why: 'what' }; const why = spotFree(st, x, z, id); if (why) return { why }; p.x = +x.toFixed(3); p.z = +z.toFixed(3); return { id }; }
    function remove(st, id) { const i = st.placed.findIndex(q => q.id === id); if (i < 0) return false; const p = st.placed.splice(i, 1)[0]; st.bag[p.k] = Math.min(X.BAG, (st.bag[p.k] | 0) + 1); return true; }
    const TX = {
        en: { bub: 'Decorate your cave: {n} in your bag', ask: 'Tap the ground: the {t} stands there.', picked: 'Tap the ground to move the {t}.', none: 'Your bag is empty. Tap a thing in your cave to move it.', sky: 'Not there. Tap the ground of her home.', close: 'Too close to another one.', full: 'Your cave is full. Take one back first.', put: 'It stands in your cave now.', out: 'Take back', done: 'Done', bagN: '{t}: {n} in your bag',
            tree: 'snow tree', snowman: 'jelly snowman', star: 'star', lantern: 'ice lantern', bauble: 'glass bauble', gift: 'gift box' },
        de: { bub: 'Deine Höhle schmücken: {n} in deiner Tasche', ask: 'Tippe auf den Boden: dort steht dann {t}.', picked: 'Tippe auf den Boden: dorthin zieht {t} um.', none: 'Deine Tasche ist leer. Tippe etwas in deiner Höhle an, um es umzustellen.', sky: 'Dort nicht. Tippe auf den Boden ihres Zuhauses.', close: 'Zu nah an einem anderen.', full: 'Deine Höhle ist voll. Nimm erst etwas zurück.', put: 'Es steht jetzt in deiner Höhle.', out: 'Zurücknehmen', done: 'Fertig', bagN: '{t}: {n} in deiner Tasche',
            tree: 'der Schneebaum', snowman: 'der Gelee-Schneemann', star: 'der Stern', lantern: 'die Eislaterne', bauble: 'die Glaskugel', gift: 'die Geschenkbox' },
        es: { bub: 'Decora tu cueva: {n} en tu bolsa', ask: 'Toca el suelo: ahí se queda {t}.', picked: 'Toca el suelo para mover {t}.', none: 'Tu bolsa está vacía. Toca algo de tu cueva para moverlo.', sky: 'Ahí no. Toca el suelo de su casa.', close: 'Demasiado cerca de otro.', full: 'Tu cueva está llena. Recoge uno primero.', put: 'Ya está en tu cueva.', out: 'Recoger', done: 'Listo', bagN: '{t}: {n} en tu bolsa',
            tree: 'el árbol de nieve', snowman: 'el muñeco de nieve de gelatina', star: 'la estrella', lantern: 'el farol de hielo', bauble: 'la bola de cristal', gift: 'la caja de regalo' }
    };
    const fill = (s, o) => String(s == null ? '' : s).replace(/\{(\w+)\}/g, (m, k) => (o && o[k] != null ? o[k] : ''));
    const core = { KEY, X, KINDS, KIND_IDS, TX, fill, hash, blank, parse, total, kindAt, collect, bubble, dayKey, basis, ground, project, spotFree, place, move, remove };
    if (typeof module === 'object' && module.exports) { module.exports = core; return; }

    const W = window, D = document, H = D.documentElement;
    if (W.LowiCaveGifts) return;
    const LS = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } } };
    const lang = () => { let l = 'en'; try { l = (W.LowiLang && W.LowiLang.get && W.LowiLang.get()) || LS.get('lowispike.lang') || H.lang || 'en'; } catch (e) { } l = String(l).slice(0, 2); return l === 'de' || l === 'es' ? l : 'en'; };
    const t = (k, o) => fill(TX[lang()][k] != null ? TX[lang()][k] : TX.en[k], o);
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const J = () => W.LowiJellyHome, HS = () => W.LowiHomeStream;
    const S = { st: parse(LS.get(KEY)), sp: {}, boxes: [], now: 0, env: null, mode: false, kind: '', pick: '', msg: '', msgT: 0, bar: null, ring: null, bub: null, tickAt: 0, cv: {}, tex: {}, thumbs: {} };
    const save = () => { LS.set(KEY, JSON.stringify(S.st)); paintBub(); try { W.dispatchEvent(new CustomEvent('lowi:cave-gifts', { detail: { bag: total(S.st), placed: S.st.placed.length } })); } catch (e) { } };
    const today = () => { try { return dayKey(W.LowiFestive ? W.LowiFestive.today() : Date.now()); } catch (e) { return dayKey(Date.now()); } };

    /* ---------- the pictures: one small canvas per kind, light and glassy like her world ---------- */
    const SZ = 192, BX = SZ / 2, BY = SZ * (1 - X.BASE);
    function halo(x, cx, cy, r, col, a) { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, 'rgba(' + col + ',' + a + ')'); g.addColorStop(0.45, 'rgba(' + col + ',' + a * 0.3 + ')'); g.addColorStop(1, 'rgba(' + col + ',0)'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 6.2832); x.fill(); }
    function blob(x, cx, cy, rx, ry, c0, c1, edge) {
        const g = x.createRadialGradient(cx - rx * 0.35, cy - ry * 0.4, rx * 0.1, cx, cy, Math.max(rx, ry) * 1.05); g.addColorStop(0, c0); g.addColorStop(1, c1);
        x.fillStyle = g; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 6.2832); x.fill();
        x.strokeStyle = edge || 'rgba(255,255,255,.75)'; x.lineWidth = 2.2; x.stroke();
        x.fillStyle = 'rgba(255,255,255,.7)'; x.beginPath(); x.ellipse(cx - rx * 0.36, cy - ry * 0.42, rx * 0.2, ry * 0.13, -0.6, 0, 6.2832); x.fill();
    }
    function snowPile(x, w) { x.fillStyle = 'rgba(240,250,255,.92)'; x.beginPath(); x.ellipse(BX, BY - 2, w, w * 0.16, 0, 0, 6.2832); x.fill(); }
    function star5(x, cx, cy, r, c) { x.fillStyle = c; x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.46 : r; x[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * q, cy + Math.sin(a) * q); } x.closePath(); x.fill(); }
    const GIFTC = [['#ff6f91', '#c2356a', '#fff2a8'], ['#5fd4ff', '#2a7fd0', '#ffffff'], ['#7df0b0', '#1f9d6e', '#ffd36b']];
    const PICS = {
        tree(x) {
            halo(x, BX, BY - 78, 92, '150,235,220', 0.3); snowPile(x, 44);
            x.fillStyle = '#7a5a48'; x.fillRect(BX - 5, BY - 22, 10, 20);
            [[58, 22, 62], [46, 58, 54], [33, 92, 46]].forEach(([w, y, hh], i) => {
                const g = x.createLinearGradient(0, BY - y - hh, 0, BY - y); g.addColorStop(0, '#bff7e6'); g.addColorStop(0.5, '#4fd1b0'); g.addColorStop(1, '#1d8f86');
                x.fillStyle = g; x.beginPath(); x.moveTo(BX, BY - y - hh); x.quadraticCurveTo(BX + w * 0.4, BY - y - hh * 0.3, BX + w, BY - y); x.quadraticCurveTo(BX, BY - y + 9, BX - w, BY - y); x.quadraticCurveTo(BX - w * 0.4, BY - y - hh * 0.3, BX, BY - y - hh); x.fill();
                x.strokeStyle = 'rgba(255,255,255,.6)'; x.lineWidth = 1.6; x.stroke();
                x.fillStyle = 'rgba(245,252,255,.95)'; x.beginPath(); x.moveTo(BX, BY - y - hh); x.quadraticCurveTo(BX + w * 0.3, BY - y - hh * 0.5, BX + w * 0.42, BY - y - hh * 0.42); x.quadraticCurveTo(BX + w * 0.1, BY - y - hh * 0.5, BX, BY - y - hh * 0.36); x.quadraticCurveTo(BX - w * 0.1, BY - y - hh * 0.5, BX - w * 0.42, BY - y - hh * 0.42); x.quadraticCurveTo(BX - w * 0.3, BY - y - hh * 0.5, BX, BY - y - hh); x.fill();
                [[-0.5, 0.12, '#ffd36b'], [0.42, 0.2, '#ff8fb1'], [0, 0.05, '#8fe7ff']].forEach(([dx, dy, c], k) => { if ((i + k) % 3 === 2) return; halo(x, BX + dx * w, BY - y - hh * dy - 6, 9, '255,255,255', 0.5); x.fillStyle = c; x.beginPath(); x.arc(BX + dx * w, BY - y - hh * dy - 6, 3.6, 0, 6.2832); x.fill(); });
            });
            halo(x, BX, BY - 142, 22, '255,236,160', 0.8); star5(x, BX, BY - 142, 12, '#fff3b0');
        },
        snowman(x) {
            halo(x, BX, BY - 62, 86, '190,230,255', 0.3); snowPile(x, 50);
            blob(x, BX, BY - 34, 40, 34, '#ffffff', '#a9d8f5'); blob(x, BX, BY - 86, 30, 27, '#ffffff', '#b5e0f8'); blob(x, BX, BY - 128, 21, 19, '#ffffff', '#c0e6fa');
            x.fillStyle = '#16304d'; [[-8, -132], [8, -132]].forEach(([dx, dy]) => { x.beginPath(); x.arc(BX + dx, BY + dy, 3, 0, 6.2832); x.fill(); });
            x.strokeStyle = '#16304d'; x.lineWidth = 2; x.lineCap = 'round'; x.beginPath(); x.arc(BX, BY - 126, 7, 0.25, Math.PI - 0.25); x.stroke();
            x.fillStyle = '#ff9a5a'; x.beginPath(); x.moveTo(BX, BY - 128); x.lineTo(BX + 15, BY - 124); x.lineTo(BX, BY - 121); x.fill();
            x.fillStyle = '#ff6f91'; x.beginPath(); x.ellipse(BX, BY - 108, 24, 7, 0, 0, 6.2832); x.fill(); x.fillRect(BX + 10, BY - 108, 9, 26);
            x.fillStyle = '#5fd4ff'; [[0, -92], [0, -78]].forEach(([dx, dy]) => { x.beginPath(); x.arc(BX + dx, BY + dy, 3.2, 0, 6.2832); x.fill(); });
        },
        star(x) {
            halo(x, BX, BY - 96, 90, '255,232,150', 0.55); snowPile(x, 26);
            x.strokeStyle = 'rgba(200,235,255,.9)'; x.lineWidth = 4; x.lineCap = 'round'; x.beginPath(); x.moveTo(BX, BY - 4); x.lineTo(BX, BY - 70); x.stroke();
            star5(x, BX, BY - 100, 46, '#ffe38a'); star5(x, BX, BY - 100, 30, '#fff8d6');
            x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = 1.6; x.beginPath(); x.arc(BX, BY - 100, 52, 0, 6.2832); x.stroke();
        },
        lantern(x) {
            halo(x, BX, BY - 62, 88, '255,200,120', 0.5); snowPile(x, 38);
            const g = x.createLinearGradient(BX - 30, 0, BX + 30, 0); g.addColorStop(0, 'rgba(190,232,255,.95)'); g.addColorStop(0.5, 'rgba(255,244,214,.98)'); g.addColorStop(1, 'rgba(160,214,250,.95)');
            x.fillStyle = g; x.beginPath(); x.moveTo(BX - 26, BY - 6); x.lineTo(BX - 32, BY - 96); x.quadraticCurveTo(BX, BY - 112, BX + 32, BY - 96); x.lineTo(BX + 26, BY - 6); x.closePath(); x.fill();
            x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 2.2; x.stroke();
            halo(x, BX, BY - 46, 30, '255,214,120', 0.95); x.fillStyle = '#fff6d0'; x.beginPath(); x.moveTo(BX, BY - 70); x.quadraticCurveTo(BX + 11, BY - 46, BX, BY - 30); x.quadraticCurveTo(BX - 11, BY - 46, BX, BY - 70); x.fill();
            x.fillStyle = 'rgba(245,252,255,.95)'; x.beginPath(); x.ellipse(BX, BY - 100, 34, 9, 0, 0, 6.2832); x.fill();
            x.strokeStyle = 'rgba(210,238,255,.9)'; x.lineWidth = 3; x.beginPath(); x.arc(BX, BY - 108, 16, Math.PI, 0); x.stroke();
        },
        bauble(x) {
            halo(x, BX, BY - 62, 80, '255,150,190', 0.4); snowPile(x, 34);
            blob(x, BX, BY - 56, 46, 46, '#ffd3e2', '#e2457f');
            x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = 3; x.beginPath(); x.moveTo(BX - 42, BY - 62); x.quadraticCurveTo(BX, BY - 44, BX + 42, BY - 62); x.stroke();
            [-22, 0, 22].forEach(dx => star5(x, BX + dx, BY - 40 - Math.abs(dx) * 0.2, 5, '#fff3b0'));
            x.fillStyle = '#ffe38a'; x.fillRect(BX - 9, BY - 112, 18, 12); x.strokeStyle = '#ffe38a'; x.lineWidth = 3; x.beginPath(); x.arc(BX, BY - 118, 7, 0, 6.2832); x.stroke();
        },
        gift(x, v) {
            const c = GIFTC[(v | 0) % GIFTC.length];
            halo(x, BX, BY - 56, 88, '255,255,255', 0.34); snowPile(x, 46);
            const g = x.createLinearGradient(BX - 40, 0, BX + 40, 0); g.addColorStop(0, c[0]); g.addColorStop(1, c[1]);
            x.fillStyle = g; x.beginPath(); x.roundRect ? x.roundRect(BX - 40, BY - 78, 80, 74, 9) : x.rect(BX - 40, BY - 78, 80, 74); x.fill();
            x.fillStyle = c[0]; x.beginPath(); x.roundRect ? x.roundRect(BX - 46, BY - 92, 92, 22, 7) : x.rect(BX - 46, BY - 92, 92, 22); x.fill();
            x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = 2; x.stroke();
            x.fillStyle = c[2]; x.fillRect(BX - 7, BY - 92, 14, 88);
            x.beginPath(); x.ellipse(BX - 15, BY - 104, 15, 9, -0.5, 0, 6.2832); x.ellipse(BX + 15, BY - 104, 15, 9, 0.5, 0, 6.2832); x.fill();
            x.fillStyle = 'rgba(255,255,255,.55)'; x.fillRect(BX - 34, BY - 72, 8, 40);
        }
    };
    function canvasFor(kind, v) {
        const k = kind + ':' + (v | 0); if (S.cv[k]) return S.cv[k];
        const c = D.createElement('canvas'); c.width = c.height = SZ; const x = c.getContext('2d');
        try { (PICS[kind] || PICS.gift)(x, v | 0); } catch (e) { }
        return (S.cv[k] = c);
    }
    function thumb(kind) { if (!S.thumbs[kind]) { try { S.thumbs[kind] = canvasFor(kind, 0).toDataURL('image/png'); } catch (e) { S.thumbs[kind] = ''; } } return S.thumbs[kind]; }
    function texFor(kind) {
        if (S.tex[kind]) return S.tex[kind];
        const T3 = W.LowiWorld3D.THREE, tx = new T3.CanvasTexture(canvasFor(kind, 0)); if (T3.SRGBColorSpace && 'colorSpace' in tx) tx.colorSpace = T3.SRGBColorSpace;
        return (S.tex[kind] = tx);
    }

    /* ---------- in the world (the way her garden draws its plants) ---------- */
    function sprite() {
        const a = W.LowiWorld3D, T3 = a.THREE, mat = new T3.SpriteMaterial({ transparent: true, depthWrite: false, depthTest: false, fog: false, opacity: 0 }), sp = new T3.Sprite(mat);
        sp.name = 'aq-gift'; sp.userData.lwKeep = true; sp.userData.calmKeep = true; sp.renderOrder = 69; sp.frustumCulled = false; sp.visible = false; sp.center.set(0.5, X.BASE); a.scene.add(sp);
        return { sp, mat, key: '', pop: 1 };
    }
    function drop(o) { try { o.sp.parent && o.sp.parent.remove(o.sp); o.mat.dispose(); } catch (e) { } }
    const view = () => { try { const h = HS(), v = h && h.view && (!h.wants || h.wants()) ? h.view() : null; return v && isFinite(v.yaw) && v.tanY > 0 ? v : null; } catch (e) { return null; } };
    function put(o, nx, ny, s) {
        const cam = W.LowiWorld3D.camera, m = cam.projectionMatrix.elements, d = 6;
        o.sp.position.set(d * (nx + m[8]) / m[0], d * (ny + m[9]) / m[5], -d).applyMatrix4(cam.matrixWorld);
        const hh = d / m[5]; o.sp.scale.set(s * hh, s * hh, 1);
    }
    function hideAll() { for (const id of Object.keys(S.sp)) { const o = S.sp[id]; if (o.sp.visible) o.sp.visible = false; o.mat.opacity = 0; } S.boxes = []; }
    function draw(dt, e) {
        const a = W.LowiWorld3D; if (!a || !a.THREE || !a.scene || !a.camera) return;
        const v = view(); if (!v) { hideAll(); return; }
        const r = e.vw.r, herD = 9 * (1 + 0.35 * ((e.her && e.her.p && e.her.p[2]) || 0)), dim = e.holo ? 0.22 : 1, live = {};
        S.boxes.length = 0;
        for (const p of S.st.placed) {
            live[p.id] = 1; let o = S.sp[p.id]; if (!o) o = S.sp[p.id] = sprite();
            if (o.key !== p.k) { o.mat.map = texFor(p.k); o.mat.needsUpdate = true; o.key = p.k; }
            const q = project(p.x, 0, p.z, v), hM = KINDS[p.k].h, n = +p.id.slice(1);
            o.pop = Math.max(0, o.pop - dt * 2.2);
            const side = q ? hM / X.FRAME / (q.f * v.tanY) : 0, inside = !!q && Math.abs(q.nx) < 1 + side / e.vw.asp && q.ny < 1.05 && q.ny + side > -1.05;
            o.mat.opacity += ((inside ? dim : 0) - o.mat.opacity) * Math.min(1, dt * 7);
            const show = inside && o.mat.opacity > 0.02; if (o.sp.visible !== show) o.sp.visible = show; if (!show) continue;
            const k = side * (1 + 0.28 * Math.sin(o.pop * Math.PI) * o.pop) * (S.pick === p.id ? 1.08 + 0.04 * Math.sin(S.now * 6) : 1);
            put(o, q.nx, q.ny, k);
            o.mat.rotation = Math.sin(S.now * 0.6 + n * 1.7) * 0.02;
            o.sp.renderOrder = (q.f < herD ? 71 : 68.4) + (1 - Math.min(1, q.f / 20)) * 0.5;
            const px = side * r.height / 2;
            S.boxes.push({ id: p.id, x: r.left + (q.nx + 1) / 2 * r.width, y: r.top + (1 - q.ny) / 2 * r.height, w: px * 0.6, h: px * 0.8, f: q.f });
        }
        for (const id of Object.keys(S.sp)) if (!live[id]) { drop(S.sp[id]); delete S.sp[id]; }
    }
    function under(x, y) { let best = null; for (const b of S.boxes) { if (Math.abs(x - b.x) <= Math.max(20, b.w / 2) && y <= b.y + 14 && y >= b.y - Math.max(34, b.h)) { if (!best || b.f < best.f) best = b; } } return best; }

    /* ---------- the gift bubble and the bar ---------- */
    const ICO = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="10" width="16" height="10" rx="1.6"/><rect x="3" y="7" width="18" height="3.4" rx="1"/><path d="M12 7v13M12 7c-1.2-3.4-5.6-3.6-5.2-1.2.3 1.6 3 1.4 5.2 1.2zm0 0c1.2-3.4 5.6-3.6 5.2-1.2-.3 1.6-3 1.4-5.2 1.2z"/></svg>';
    function css() {
        if (D.getElementById('cvgCss')) return; const st = D.createElement('style'); st.id = 'cvgCss';
        st.textContent =
            '#cvgBub{position:fixed;left:max(14px,calc(env(safe-area-inset-left,0px) + 14px));bottom:calc(env(safe-area-inset-bottom,0px) + 168px);z-index:6;display:grid;place-items:center;width:52px;height:52px;margin:0;padding:0;border-radius:50%;color:#fff;cursor:pointer;-webkit-tap-highlight-color:transparent;' +
            'background:radial-gradient(circle at 34% 28%,rgba(255,255,255,.4),rgba(190,225,255,.18) 46%,rgba(150,190,240,.12));border:1px solid rgba(255,255,255,.4);-webkit-backdrop-filter:blur(14px) saturate(1.4);backdrop-filter:blur(14px) saturate(1.4);box-shadow:inset 0 0 18px rgba(220,240,255,.28),0 6px 22px rgba(0,10,40,.35)}' +
            '#cvgBub[hidden]{display:none}#cvgBub svg{width:25px;height:25px}#cvgBub:active{transform:scale(.94)}#cvgBub b{position:absolute;right:-4px;top:-4px;min-width:21px;height:21px;box-sizing:border-box;padding:0 5px;border-radius:11px;background:#fff;color:#0b1c3d;font:700 12px/21px -apple-system,system-ui,sans-serif;text-align:center;font-variant-numeric:tabular-nums}' +
            'html.lr-on #cvgBub,html.lr-wait #cvgBub,html.jg-plant #cvgBub,html.cvg-mode #cvgBub{display:none}' +
            '#cvgBar{position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 14px);transform:translateX(-50%);z-index:60;width:min(430px,calc(100vw - 20px));box-sizing:border-box;padding:20px 12px 12px;border-radius:24px;color:#f2f5ff;font:600 15px/1.3 -apple-system,system-ui,sans-serif;' +
            'background:rgba(20,32,70,.5);-webkit-backdrop-filter:blur(22px) saturate(1.5);backdrop-filter:blur(22px) saturate(1.5);border:1px solid rgba(255,255,255,.26);box-shadow:0 10px 34px rgba(0,6,30,.45)}' +
            '#cvgBar[hidden]{display:none}#cvgBar .cvg-q{margin:0 4px 10px;text-align:center;min-height:20px}#cvgBar .cvg-row{display:flex;gap:8px;align-items:stretch}' +
            '#cvgBar .cvg-kinds{display:flex;gap:6px;flex:1 1 auto;min-width:0;overflow-x:auto;scrollbar-width:none}#cvgBar .cvg-kinds::-webkit-scrollbar{display:none}' +
            '#cvgBar button{font:inherit;color:inherit;border:1px solid rgba(255,255,255,.28);background:rgba(255,255,255,.1);border-radius:16px;min-height:48px;padding:0 14px;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
            '#cvgBar button:active{background:rgba(255,255,255,.2)}#cvgBar .cvg-kind{display:flex;align-items:center;gap:4px;padding:0 10px 0 4px;flex:none}#cvgBar .cvg-kind img{width:38px;height:38px;display:block}#cvgBar .cvg-kind b{font-weight:700;font-variant-numeric:tabular-nums}' +
            '#cvgBar .cvg-kind[aria-pressed="true"]{background:rgba(143,231,255,.26);border-color:#8fe7ff;box-shadow:0 0 14px rgba(143,231,255,.4)}#cvgBar .cvg-done{background:linear-gradient(135deg,#8fe7ff,#5aa1fb);color:#06122e;border-color:transparent;font-weight:700;flex:none}#cvgBar .cvg-out{flex:1 1 auto}' +
            '#cvgRing{position:fixed;z-index:59;pointer-events:none;border-radius:50%;border:2px solid #8fe7ff;box-shadow:0 0 16px rgba(143,231,255,.7);transform:translate(-50%,-78%)}#cvgRing[hidden]{display:none}' +
            'html.cvg-mode .aq-hint{display:none}';
        D.head.appendChild(st);
    }
    const kindName = k => t(k);
    function shown() { return performance.now() - S.tickAt < 700 && H.classList.contains('aq-on') && !(S.env && S.env.night); }
    function paintBub() {
        const n = total(S.st), want = n > 0 && shown() && !S.mode;
        if (!S.bub) { if (!want || !D.body) return; css(); S.bub = D.createElement('button'); S.bub.type = 'button'; S.bub.id = 'cvgBub'; S.bub.setAttribute('data-noi18n', ''); S.bub.innerHTML = ICO + '<b></b>'; S.bub.addEventListener('click', ev => { ev.stopPropagation(); setMode(true); }); D.body.appendChild(S.bub); }
        if (S.bub.hidden === want) S.bub.hidden = !want;
        if (!want) return;
        const b = S.bub.querySelector('b'); if (b.textContent !== String(n)) b.textContent = String(n);
        const l = t('bub', { n }); if (S.bub.getAttribute('aria-label') !== l) S.bub.setAttribute('aria-label', l);
    }
    function bar() {
        if (S.bar && S.bar.isConnected) return S.bar; if (!D.body) return null; css();
        S.bar = D.createElement('div'); S.bar.id = 'cvgBar'; S.bar.hidden = true; S.bar.setAttribute('role', 'group'); S.bar.setAttribute('data-noi18n', '');
        S.bar.addEventListener('click', ev => {
            const b = ev.target && ev.target.closest ? ev.target.closest('[data-cvg]') : null; if (!b) return; const k = b.getAttribute('data-cvg');
            if (k === 'done') setMode(false);
            else if (k === 'kind') { S.kind = b.getAttribute('data-kind'); S.pick = ''; say(''); paintBar(); }
            else if (k === 'out') { if (S.pick && remove(S.st, S.pick)) { S.pick = ''; save(); say(''); paintBar(); } }
        });
        D.body.appendChild(S.bar);
        S.ring = D.createElement('div'); S.ring.id = 'cvgRing'; S.ring.hidden = true; S.ring.setAttribute('aria-hidden', 'true'); D.body.appendChild(S.ring);
        return S.bar;
    }
    function say(text, s) { S.msg = text || ''; S.msgT = S.msg ? S.now + (s || 3.2) : 0; }
    function paintBar() {
        const b = bar(); if (!b) return;
        const have = KIND_IDS.filter(k => S.st.bag[k] > 0);
        if (!S.pick && (!S.kind || !(S.st.bag[S.kind] > 0))) S.kind = have[0] || '';
        const picked = S.pick ? S.st.placed.find(p => p.id === S.pick) : null; if (S.pick && !picked) S.pick = '';
        const q = S.msg || (picked ? t('picked', { t: kindName(picked.k) }) : S.st.placed.length >= X.MAX ? t('full') : S.kind ? t('ask', { t: kindName(S.kind) }) : t('none'));
        let row = '';
        if (picked) row = '<button type="button" class="cvg-out" data-cvg="out">' + esc(t('out')) + '</button>';
        else row = '<div class="cvg-kinds">' + have.map(k => '<button type="button" class="cvg-kind" data-cvg="kind" data-kind="' + k + '" aria-pressed="' + (S.kind === k) + '" aria-label="' + esc(t('bagN', { t: kindName(k), n: S.st.bag[k] })) + '"><img alt="" src="' + thumb(k) + '"><b>' + S.st.bag[k] + '</b></button>').join('') + '</div>';
        const html = '<p class="cvg-q" aria-live="polite">' + esc(q) + '</p><div class="cvg-row">' + row + '<button type="button" class="cvg-done" data-cvg="done">' + esc(t('done')) + '</button></div>';
        if (b._html !== html) { b.innerHTML = html; b._html = html; }
    }
    function setMode(on, pick) {
        on = !!on; const j = J(), st = j && j.state && j.state();
        if (on && (!st || !st.on || (S.env && S.env.night) || H.classList.contains('lr-on') || H.classList.contains('lr-wait'))) return false;
        if (on) { try { const g = W.LowiJellyGarden; if (g && g.plantMode) g.plantMode(false); } catch (e) { } }
        if (S.mode === on) { if (on && pick) { S.pick = pick; paintBar(); } return true; }
        S.mode = on; S.pick = on && pick ? pick : ''; say(''); H.classList.toggle('cvg-mode', on);
        const b = bar(); if (b) { b.hidden = !on; if (on) paintBar(); } if (S.ring) S.ring.hidden = true;
        if (on) { try { j.holo && j.holo(false); j.awake && j.awake(25); } catch (e) { } }
        paintBub();
        return true;
    }
    /* a tap in her home (jelly-home.js hands it over): on a thing, or (while decorating) on the ground */
    function tap(x, y, vw) {
        const hit = under(x, y);
        if (!S.mode) { if (hit) setMode(true, hit.id); return; }
        if (hit) { S.pick = S.pick === hit.id ? '' : hit.id; say(''); paintBar(); return; }
        const v = view(), g = v && ground((x - vw.r.left) / vw.r.width * 2 - 1, 1 - (y - vw.r.top) / vw.r.height * 2, v);
        if (!g) { say(t('sky')); paintBar(); return; }
        const res = S.pick ? move(S.st, S.pick, g.x, g.z) : S.kind ? place(S.st, S.kind, g.x, g.z) : { why: 'bag' };
        if (res.why) { say(res.why === 'close' ? t('close') : res.why === 'full' ? t('full') : res.why === 'far' ? t('sky') : ''); paintBar(); return; }
        if (S.sp[res.id]) S.sp[res.id].pop = 1;
        const moved = !!S.pick; S.pick = '';
        save(); try { navigator.vibrate && navigator.vibrate(8); } catch (e) { } say(moved ? '' : t('put'), 2.6); paintBar();
    }
    const tourOn = () => { try { return !!(W.LowiTutorial && W.LowiTutorial.isOn && W.LowiTutorial.isOn()); } catch (e) { return false; } };
    const prop = {
        tick(dt, e) {
            S.now += dt; S.env = e; S.tickAt = performance.now();
            if (S.mode && (e.holo || tourOn() || e.night || H.classList.contains('jg-plant'))) setMode(false);
            draw(dt, e); paintBub();
            if (S.mode) {
                if (S.msgT && S.now > S.msgT) { say(''); paintBar(); }
                const b = S.pick && S.boxes.find(x => x.id === S.pick);
                if (S.ring) { S.ring.hidden = !b; if (b) { const w = Math.max(44, b.w * 1.3); S.ring.style.width = S.ring.style.height = w + 'px'; S.ring.style.left = b.x + 'px'; S.ring.style.top = b.y + 'px'; } }
            }
        },
        off() { hideAll(); if (S.mode) setMode(false); paintBub(); },
        hit(x, y) { return S.mode ? true : !!under(x, y); },
        tap(x, y, vw) { tap(x, y, vw); }
    };
    let tries = 0; (function boot() { const j = J(); if (j && j.props && j.play) { j.props.add(prop); return; } if (++tries < 240) setTimeout(boot, 500); })();
    setInterval(() => { if (S.bub && !S.bub.hidden && !shown()) paintBub(); if (S.mode && performance.now() - S.tickAt > 1500) setMode(false); }, 1000);   /* Home went away (another tab, a page over it): the bubble and the bar go too */
    W.addEventListener('lowi:lang', () => { if (S.bar) S.bar._html = ''; if (S.mode) paintBar(); paintBub(); });
    D.addEventListener('keydown', ev => { if (ev.key === 'Escape' && S.mode) { ev.preventDefault(); setMode(false); } });
    /* the ride (stream-ride.js homeProps): what stands in your cave, standing where it stands */
    function ridePics() { return S.st.placed.map(p => ({ x: p.x, z: p.z, h: KINDS[p.k].h / X.FRAME, w: 1, base: X.BASE, cv: canvasFor(p.k, 0) })); }
    W.LowiCaveGifts = Object.assign({
        state: () => ({ bag: Object.assign({}, S.st.bag), total: total(S.st), placed: S.st.placed.map(p => Object.assign({}, p)), got: S.st.got, day: S.st.day, mode: S.mode, kind: S.kind, pick: S.pick, msg: S.msg, boxes: S.boxes.map(b => ({ id: b.id, x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.w), h: Math.round(b.h) })), bubble: !!(S.bub && !S.bub.hidden) }),
        /* the ride: is there a white bubble on the stream made from this number today (and that it was reached: the next one is "now and then") */
        bubbleFor: seed => { let xm = false; try { xm = !!(W.LowiFestive && W.LowiFestive.isChristmasWeek()); } catch (e) { } return bubble(seed, S.st, today(), xm); },
        reached: () => { const d = today(); if (S.st.day !== d) { S.st.day = d; save(); } },
        open: (seed, i) => { const k = kindAt(seed, i); if (!collect(S.st, k)) return ''; save(); return k; },
        canvasFor, kindName, decorate: setMode, ridePics
    }, core);
})();
