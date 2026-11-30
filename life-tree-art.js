/* life-tree-art.js (30 Nov 2026): the Tree of Life drawn live on a canvas (life-tree.js mounts it).
   First version (morning): Emmanuel's three references (a gold filigree tree on a celestial blue disc, a blue crystal trunk with gold
   roots, a gold DNA helix rising through a tree of people in glass bubbles) on our galaxy world.
   Second version (same night), Emmanuel on the iPhone:
   - "I would like the galaxy background to actually be my galaxy background, so it should be moving, should be live": behind the tree
     runs the galaxy world as it looks from far out (body-world-3d-scene.js buildCosmos): glass cell-spheres with drifting inner cells
     and a glowing node web, curving threads of light between them with beads and travelling sparks, dust and twinkling stars, on the
     same dark tissue blue with violet veils. It moves all the time (30 fps), and a little with your fingers (depth).
   - "the branches should look more like branches ... it looks like you just mirrored the branches": the crown and the roots grow like
     a real tree (space colonisation: thousands of growth points, every branch grows towards the light points near it, thick where many
     twigs join, thin at the tips), seeded per family, never mirrored.
   - "gold shiny leaves", "like Christmas trees have these balls": the crown carries gold leaves, and every person hangs on a branch
     like a glass ornament on a gold thread, gently swinging.
   - "write my grandma, great-grandma ... great-great-grandma ... the bubbles are a bit too big": smaller ornaments, a row per
     generation (great-grandchildren at the top, great-great-grandparents deepest in the roots), the tree grows taller as needed.
   - "it scrolls down to this just black space ... pinch to zoom in and pinch to zoom out": the tree fills the screen and never scrolls
     the page; one finger moves it, two fingers zoom (up to 3x), a double tap zooms in and back out.
   Painted back to front, procedurally (no image files, nothing copied): galaxy (live), celestial disc, roots, crown, leaves, crystal
   trunk; live on top: the gold DNA helix turning inside the trunk, light running from the trunk to every person, twinkling leaves.
   People are HTML buttons (glass ornaments) in a stage that moves with the picture, so taps, focus and screen readers work as before.
   API: window.LowiTreeArt = { render(host, { people, me, mode }), layout(people, w, opts), colonize(...), GEN } */
(function (W, D) {
    'use strict';
    if (!W || !D || W.LowiTreeArt) return;
    const TAU = Math.PI * 2;
    const rng = seed => { let a = seed >>> 0 || 1; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
    const hash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
    const lerp = (a, b, t) => a + (b - a) * t;
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    /* generations: +3 great-grandchildren ... -4 great-great-grandparents (0 = your own row); friends live in their own tree */
    const GEN = { partner: 0, sibling: 0, cousin: 0, other_family: 0, child: 1, niece_nephew: 1, grandchild: 2, great_grandchild: 3,
        parent: -1, aunt_uncle: -1, grandparent: -2, great_grandparent: -3, great_great_grandparent: -4, friend: 9 };
    /* the one-title-per-person words (30 Nov 2026, night); life-tree.js also passes each person's gen */
    [['mother father stepmother stepfather aunt uncle mother_in_law father_in_law', -1], ['grandmother grandfather', -2], ['great_grandmother great_grandfather', -3],
        ['great_great_grandmother great_great_grandfather', -4], ['wife husband sister brother half_sister half_brother stepsister stepbrother cousin_f sister_in_law brother_in_law', 0],
        ['daughter son stepdaughter stepson niece nephew daughter_in_law son_in_law', 1], ['granddaughter grandson', 2], ['great_granddaughter great_grandson', 3]]
        .forEach(([ids, g]) => ids.split(' ').forEach(id => { GEN[id] = g; }));

    /* ---------- where everyone hangs (world units = CSS px at zoom 1; the world is as wide as the screen) ----------
       30 Nov 2026, night (Emmanuel: "everyone that's alive should be on the tree. Only the people that are dead go into the roots"):
       the living hang in the crown, a row per generation (the youngest at the top, the oldest just above the trunk, you in your own
       row); the people who passed away rest in the roots, a row per generation (the oldest deepest). The Friends tree has no roots. */
    const genOf = p => p.gen != null ? p.gen : (GEN[p.rel] != null ? GEN[p.rel] : 0);
    function layout(people, w, opts) {
        opts = opts || {};
        const k = w / 390, cx = w / 2, friends = opts.mode === 'friends';
        const size = 46 * k, meSize = 60 * k, rowH = size + 50 * k, gapX = size + 32 * k, hangT = 20 * k;
        const cap = avail => Math.max(1, Math.floor((avail - size) / (gapX + 8 * k)) + 1);
        const jit = (id, n) => (hash(id + ':' + n) % 1000) / 1000 - 0.5;
        const alive = {}, gone = {};
        (people || []).forEach(p => { const g = friends ? 1 : genOf(p); if (!friends && g === 9) return; const box = !friends && p.gone ? gone : alive; (box[g] = box[g] || []).push(p); });
        /* the crown: you are always there, in your own row */
        const crownGens = friends ? [1] : Object.keys(alive).map(Number).sort((a, b) => b - a);
        const top = 34 * k;
        let rows = [], R = 3, ell = null;
        for (let pass = 0; pass < 4; pass++) {
            const ry = Math.max(3, R) * rowH / 2 + 70 * k, cy = top + ry - 20 * k;
            ell = { cx, cy, rx: w * 0.49, ry };
            rows = [];
            let i = 0;
            const yOf = r => top + 40 * k + size / 2 + r * rowH + (R < 3 ? (3 - R) * rowH / 2 : 0);
            crownGens.forEach(g => {
                let list = (alive[g] || []).slice();
                const withMe = false;   /* 30 Nov 2026: you sit in the heart of the trunk, not in a row (see below) */
                if (withMe) list.sort((a, b) => (/^(wife|husband|partner)$/.test(b.rel)) - (/^(wife|husband|partner)$/.test(a.rel)));
                if (friends && g === 0) list = [];
                let j = 0, first = true;
                while (j < list.length || (withMe && first)) {
                    const y = yOf(i), dy = (y - ell.cy) / ell.ry, avail = Math.max(w * 0.46, 2 * ell.rx * Math.sqrt(Math.max(0, 1 - dy * dy)) - 16 * k);
                    /* your own row: you in the middle, the others on both sides, only as many as fit beside you */
                    const first0 = (meSize + size) / 2 + 28 * k, perSide = 1 + Math.max(0, Math.floor((Math.min(avail / 2, w / 2 - 22 * k - size / 2) - first0) / (gapX * 1.05)));
                    const room = withMe && first ? 2 * perSide : cap(avail);
                    const n = Math.min(list.length - j, Math.max(withMe && first ? 0 : 1, room));
                    rows.push({ gen: g, y, avail, items: list.slice(j, j + n), me: withMe && first }); j += n; i++; first = false;
                }
            });
            const need = Math.max(1, i);
            if (need === R || (need < 3 && R === 3)) break;
            R = Math.max(need, 1);
        }
        const out = [];
        let me = null;
        rows.forEach((r, ri) => {
            const n = r.items.length, sp = Math.min(gapX * 1.35, (r.avail - size) / Math.max(1, n - 1 || 1));
            if (r.me) {
                me = { x: cx, y: r.y };
                r.items.forEach((p, i) => { const side = i % 2 === 0 ? 1 : -1, s2 = Math.floor(i / 2); const x = cx + side * ((meSize + size) / 2 + 28 * k + s2 * gapX * 1.05) + jit(p.id, 1) * 8 * k;
                    out.push({ p, gen: r.gen, x: clamp(x, size / 2 + 22 * k, w - size / 2 - 22 * k), y: r.y + jit(p.id, 2) * 16 * k }); });
                return;
            }
            r.items.forEach((p, i) => {
                let x = n === 1 ? cx + (ri % 2 ? 1 : -1) * w * 0.12 : cx + (i - (n - 1) / 2) * sp;
                x += jit(p.id, 1) * 10 * k; const y = r.y + jit(p.id, 2) * 18 * k;
                out.push({ p, gen: r.gen, x: clamp(x, size / 2 + 22 * k, w - size / 2 - 22 * k), y });
            });
        });
        const crownBottom = Math.max(ell.cy + ell.ry * 0.62, rows.length ? rows[rows.length - 1].y + size * 0.9 : 0);
        const trunkTop = crownBottom - 18 * k, ground = trunkTop + 190 * k;
        /* the roots: the people who passed away, a row per generation, the oldest deepest */
        const rootGens = friends ? [] : Object.keys(gone).map(Number).sort((a, b) => b - a);
        let y = ground + 70 * k + size / 2;
        rootGens.forEach((g, gi) => {
            const list = gone[g], c = cap(w * 0.94);
            for (let j = 0; j < list.length; j += c) {
                const part = list.slice(j, j + c), n = part.length, sp = Math.min(gapX * 1.3, (w * 0.94 - size) / Math.max(1, n - 1));
                part.forEach((p, i) => {
                    let x = n === 1 ? cx + (gi % 2 ? 1 : -1) * w * 0.2 : cx + (i - (n - 1) / 2) * sp;
                    x += jit(p.id, 1) * 10 * k;
                    out.push({ p, gen: g, gone: true, x: clamp(x, size / 2 + 22 * k, w - size / 2 - 22 * k), y: y + jit(p.id, 2) * 16 * k });
                });
                y += rowH;
            }
        });
        const h = Math.round(Math.max(rootGens.length ? y - rowH + size / 2 + 70 * k : 0, ground + 200 * k));
        out.forEach(o => { o.hang = { x: o.x, y: o.y - size / 2 - hangT }; });
        /* 30 Nov 2026 (Emmanuel, circling the middle of the trunk: "wouldn't it make more sense to put the person, the user, who's the main
           character ... in the heart of the tree"): you sit in the trunk, halfway between the crown and the ground; everyone grows out of you */
        me = { x: cx, y: (trunkTop + ground) / 2 + 6 * k };
        me.hang = { x: me.x, y: me.y - meSize / 2 };
        return { w, h, k, size, meSize, hangT, cx, crown: ell, trunkTop, ground, me, disc: { x: cx, y: ell.cy, r: Math.min(w * 0.48, Math.max(ell.rx, ell.ry) * 0.98) }, nodes: out, mode: friends ? 'friends' : 'family' };
    }

    /* ---------- a tree that grows (space colonisation) ----------
       seeds: the first nodes (a short stem); targets: growth points {x, y, id?}. Every round each growth point pulls the node nearest to
       it; every pulled node grows one step towards the mean of its pulls (plus a gentle lean, plus a little wind). Points are used up
       once a branch reaches them. A person's point always pulls (its branch must arrive), the others only within reach. */
    function colonize(R, seeds, targets, o) {
        const nodes = seeds.map((s, i) => ({ x: s.x, y: s.y, p: s.p != null ? s.p : i - 1, kids: [] }));
        for (let i = 1; i < nodes.length; i++) if (nodes[i].p >= 0) nodes[nodes[i].p].kids.push(i);
        const A = targets.map(t => ({ x: t.x, y: t.y, id: t.id || null, kill: t.id ? o.D * 1.25 : o.dk, reach: t.id ? Infinity : o.di, best: -1, bd: Infinity, alive: true }));
        const upd = from => { for (const a of A) { if (!a.alive) continue; for (let j = from; j < nodes.length; j++) { const n = nodes[j], d = Math.hypot(n.x - a.x, n.y - a.y); if (d < a.bd) { a.bd = d; a.best = j; } } } };
        upd(0);
        const reached = {};
        for (let it = 0; it < o.maxIt; it++) {
            let left = 0;
            for (const a of A) { if (!a.alive) continue; if (a.bd < a.kill) { a.alive = false; if (a.id) reached[a.id] = a.best; continue; } left++; }
            if (!left) break;
            const pull = new Map();
            for (const a of A) { if (!a.alive || a.bd > a.reach) continue; const n = nodes[a.best], v = pull.get(a.best) || [0, 0, 0]; v[0] += (a.x - n.x) / a.bd; v[1] += (a.y - n.y) / a.bd; v[2]++; pull.set(a.best, v); }
            if (!pull.size) break;
            const from = nodes.length;
            pull.forEach((v, j) => {
                const n = nodes[j]; if (n.kids.length >= 3) return;
                let dx = v[0] / v[2] + o.lean[0], dy = v[1] / v[2] + o.lean[1];
                const L = Math.hypot(dx, dy) || 1; dx = dx / L + (R() - 0.5) * o.wind; dy = dy / L + (R() - 0.5) * o.wind;
                const L2 = Math.hypot(dx, dy) || 1, nx = n.x + dx / L2 * o.D, ny = n.y + dy / L2 * o.D;
                if (n.kids.some(c => Math.hypot(nodes[c].x - nx, nodes[c].y - ny) < o.D * 0.45)) return;
                nodes.push({ x: nx, y: ny, p: j, kids: [] }); n.kids.push(nodes.length - 1);
            });
            if (nodes.length === from) break;
            upd(from);
        }
        /* thickness: thick where many twigs join (pipe model), thin at the tips */
        const r = new Float32Array(nodes.length);
        for (let i = nodes.length - 1; i >= 0; i--) { const n = nodes[i]; let s = 0; n.kids.forEach(c => { s += Math.pow(r[c], 2.1); }); r[i] = n.kids.length ? Math.pow(s, 1 / 2.1) : o.tip; }
        /* how long the longest twig below each node is (short stubs on the roots are left out when painting) */
        nodes.forEach(n => { n.hgt = 0; });
        for (let i = nodes.length - 1; i > 0; i--) { const n = nodes[i], p = nodes[n.p]; if (p) p.hgt = Math.max(p.hgt, n.hgt + 1); }
        nodes.forEach((n, i) => { n.r = Math.min(o.maxR, r[i]); });
        return { nodes, reached };
    }
    const pathTo = (nodes, i) => { const p = []; while (i >= 0 && nodes[i]) { p.push([nodes[i].x, nodes[i].y]); i = nodes[i].p; } return p.reverse(); };

    /* ---------- painting helpers ---------- */
    /* one branch segment per node, three passes (bronze edge, gold body, pale highlight), round joints: smooth limbs, never beads */
    function branches(x, nodes, k, minR, lift, only) {
        const seg = (fn) => { for (let i = 1; i < nodes.length; i++) { const n = nodes[i], p = nodes[n.p]; if (!p || (only && !only(n, i))) continue; fn(n, p); } };
        x.lineCap = 'round'; x.lineJoin = 'round';
        seg((n, p) => { const wd = Math.max(minR, (n.r + p.r) / 2) * 2; x.strokeStyle = 'rgba(70,45,8,0.8)'; x.lineWidth = wd + 1.3 * k; x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(n.x, n.y); x.stroke(); });
        seg((n, p) => { const wd = Math.max(minR, (n.r + p.r) / 2) * 2; x.strokeStyle = wd > 5 * k ? '#c08a2a' : '#d1a03c'; x.lineWidth = wd; x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(n.x, n.y); x.stroke(); });
        seg((n, p) => { const wd = Math.max(minR, (n.r + p.r) / 2) * 2; if (wd < 1.4 * k) return; x.strokeStyle = 'rgba(255,236,170,0.85)'; x.lineWidth = Math.max(0.5 * k, wd * 0.3); const o = wd * 0.22 * lift; x.beginPath(); x.moveTo(p.x - o, p.y - o); x.lineTo(n.x - o, n.y - o); x.stroke(); });
    }
    /* a gold leaf: an almond with a midrib, three golds and a few blue-gold, a white glint on some */
    function leaf(x, R, lx, ly, a, L, k) {
        x.save(); x.translate(lx, ly); x.rotate(a);
        const q = R(), g = x.createLinearGradient(0, -L * 0.3, L, L * 0.3);
        if (q < 0.1) { g.addColorStop(0, '#2f5fb0'); g.addColorStop(1, '#bfe6ff'); }
        else { g.addColorStop(0, q < 0.4 ? '#7a4f0e' : '#9a6a18'); g.addColorStop(0.55, q < 0.7 ? '#e2b04a' : '#f0c55e'); g.addColorStop(1, '#fff1b8'); }
        x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(L * 0.5, -L * 0.38, L, 0); x.quadraticCurveTo(L * 0.5, L * 0.38, 0, 0); x.fill();
        x.strokeStyle = 'rgba(255,245,200,0.7)'; x.lineWidth = 0.5 * k; x.beginPath(); x.moveTo(L * 0.08, 0); x.lineTo(L * 0.9, 0); x.stroke();
        if (R() < 0.18) { x.fillStyle = 'rgba(255,255,240,0.9)'; x.beginPath(); x.arc(L * 0.55, -L * 0.08, 0.9 * k, 0, TAU); x.fill(); }
        x.restore();
    }

    /* the braided trunk's strands (30 Nov 2026): where each one stands on the ground, and where it bends out into its own main root
       (Emmanuel: "the branches ... not really attached to the tree ... fix the bottom so it looks proper") */
    const STRANDS = 7;
    function feet(L) {
        const k = L.k, cx = L.cx, out = [];
        for (let i = 0; i < STRANDS; i++) {
            const ph = i / STRANDS * TAU, fx = cx + Math.sin(ph) * 29 * k, sd = fx - cx || (i % 2 ? 1 : -1) * 2 * k;
            out.push({ ph, foot: { x: fx, y: L.ground + 6 * k }, mid: { x: cx + sd * 1.35, y: L.ground + 30 * k }, end: { x: cx + sd * 1.9 + Math.sign(sd) * 4 * k, y: L.ground + 60 * k } });
        }
        return out;
    }
    /* ---------- the still picture (cached, transparent where the live galaxy shows) ---------- */
    function grow(L, seed) {
        const R = rng(seed), k = L.k, cx = L.cx, E = L.crown;
        /* crown: growth points fill the crown's outline (more near the edge, like light); every person's thread top is one */
        const T = [];
        const area = Math.PI * E.rx * E.ry, nFill = Math.round(clamp(area / (190 * k * k), 420, 1300));
        for (let i = 0, tries = 0; i < nFill && tries < nFill * 8; tries++) {
            const a = R() * TAU, rr = Math.sqrt(0.08 + 0.92 * R());
            const px = cx + Math.cos(a) * E.rx * rr * 0.97, py = E.cy + Math.sin(a) * E.ry * rr * 0.97;
            if (py > L.trunkTop - 6 * k) continue;
            T.push({ x: px, y: py }); i++;
        }
        L.nodes.filter(n => !n.gone).forEach(n => T.push({ x: n.hang.x, y: n.hang.y, id: n.p.id }));
        /* the trunk is the tree's own wood: the growth starts on the ground and rises as one stem, so it is thickest at the foot */
        const seeds = []; for (let y = L.ground; y >= L.trunkTop; y -= 9 * k) seeds.push({ x: cx + Math.sin(y * 0.02) * 3 * k, y });
        const crown = colonize(R, seeds, T, { D: 7 * k, di: 64 * k, dk: 9 * k, lean: [0, -0.12], wind: 0.6, maxIt: 420, tip: 0.45 * k, maxR: 22 * k });
        /* a real trunk: wide at the foot, still strong where it opens into the crown */
        for (let i = 0; i < seeds.length; i++) crown.nodes[i].r = Math.max(crown.nodes[i].r, (7 - 3 * i / Math.max(1, seeds.length - 1)) * k);
        /* roots: a fan widening downwards, every ancestor's thread top is one */
        const RT = [], depth = L.h - L.ground - 24 * k, nR = Math.round(clamp(depth * L.w / (380 * k * k), 220, 760));
        for (let i = 0; i < nR; i++) {
            const t = Math.pow(R(), 0.85), py = L.ground + 26 * k + t * depth, hw = L.w * (0.1 + 0.4 * Math.min(1, t * 1.6));
            RT.push({ x: cx + (R() * 2 - 1) * hw, y: py });
        }
        L.nodes.filter(n => n.gone).forEach(n => RT.push({ x: n.hang.x, y: n.hang.y, id: n.p.id }));
        const rseeds = feet(L).map(f => ({ x: f.end.x, y: f.end.y, p: -1 }));   /* every strand of the trunk carries on as a root */
        const roots = colonize(R, rseeds, RT, { D: 7.5 * k, di: 60 * k, dk: 10 * k, lean: [0, 0.08], wind: 0.9, maxIt: 420, tip: 0.4 * k, maxR: 16 * k });
        for (let i = 0; i < rseeds.length; i++) roots.nodes[i].r = Math.max(roots.nodes[i].r, 2.2 * k);
        return { crown, roots };
    }

    function paintStatic(x, L, T, seed) {
        const R = rng(seed ^ 0x9e37), k = L.k, cx = L.cx, w = L.w, h = L.h, E = L.crown;
        /* 2. celestial disc: see-through blue (the live galaxy shows through), a fine web, constellations, double gold rim with ticks */
        const D0 = L.disc;
        let g = x.createRadialGradient(D0.x - D0.r * 0.2, D0.y - D0.r * 0.25, D0.r * 0.05, D0.x, D0.y, D0.r);
        g.addColorStop(0, 'rgba(60,130,240,0.62)'); g.addColorStop(0.55, 'rgba(24,62,160,0.5)'); g.addColorStop(1, 'rgba(10,26,80,0.55)');
        x.fillStyle = g; x.beginPath(); x.arc(D0.x, D0.y, D0.r, 0, TAU); x.fill();
        x.save(); x.beginPath(); x.arc(D0.x, D0.y, D0.r, 0, TAU); x.clip();
        x.strokeStyle = 'rgba(140,200,255,0.14)'; x.lineWidth = 0.7 * k;
        for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; x.beginPath(); x.moveTo(D0.x, D0.y); x.lineTo(D0.x + Math.cos(a) * D0.r, D0.y + Math.sin(a) * D0.r); x.stroke(); }
        [0.32, 0.52, 0.74, 0.9].forEach(f => { x.beginPath(); x.arc(D0.x, D0.y, D0.r * f, 0, TAU); x.stroke(); });
        for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; x.beginPath(); x.arc(D0.x + Math.cos(a) * D0.r * 0.5, D0.y + Math.sin(a) * D0.r * 0.5, D0.r * 0.5, 0, TAU); x.stroke(); }
        /* constellations */
        const stars = []; for (let i = 0; i < 46; i++) { const a = R() * TAU, r = Math.sqrt(R()) * D0.r * 0.95; stars.push([D0.x + Math.cos(a) * r, D0.y + Math.sin(a) * r]); }
        x.strokeStyle = 'rgba(200,230,255,0.34)'; x.lineWidth = 0.7 * k;
        stars.forEach((s, i) => { let best = null, bd = 1e9; stars.forEach((t, j) => { if (j <= i) return; const d = Math.hypot(s[0] - t[0], s[1] - t[1]); if (d < bd) { bd = d; best = t; } }); if (best && bd < D0.r * 0.32) { x.beginPath(); x.moveTo(s[0], s[1]); x.lineTo(best[0], best[1]); x.stroke(); } });
        stars.forEach(s => { x.fillStyle = 'rgba(230,245,255,0.85)'; x.beginPath(); x.arc(s[0], s[1], (0.8 + R() * 1.2) * k, 0, TAU); x.fill(); });
        x.restore();
        /* double gold rim with ticks */
        x.strokeStyle = 'rgba(232,190,100,0.85)'; x.lineWidth = 1.6 * k; x.beginPath(); x.arc(D0.x, D0.y, D0.r, 0, TAU); x.stroke();
        x.strokeStyle = 'rgba(232,190,100,0.45)'; x.lineWidth = 0.8 * k; x.beginPath(); x.arc(D0.x, D0.y, D0.r * 1.035, 0, TAU); x.stroke();
        for (let i = 0; i < 120; i++) { const a = i / 120 * TAU, l = i % 10 === 0 ? 7 : i % 5 === 0 ? 4.5 : 2.5; x.lineWidth = (i % 10 === 0 ? 1.1 : 0.6) * k; x.beginPath(); x.moveTo(D0.x + Math.cos(a) * D0.r, D0.y + Math.sin(a) * D0.r); x.lineTo(D0.x + Math.cos(a) * (D0.r + l * k), D0.y + Math.sin(a) * (D0.r + l * k)); x.stroke(); }
        g = x.createRadialGradient(D0.x, D0.y, D0.r * 0.9, D0.x, D0.y, D0.r * 1.22); g.addColorStop(0, 'rgba(90,160,255,0.2)'); g.addColorStop(1, 'rgba(90,160,255,0)');
        x.fillStyle = g; x.beginPath(); x.arc(D0.x, D0.y, D0.r * 1.22, 0, TAU); x.fill();
        /* ground glow */
        g = x.createRadialGradient(cx, L.ground, 4, cx, L.ground, w * 0.55);
        g.addColorStop(0, 'rgba(255,200,110,0.35)'); g.addColorStop(0.35, 'rgba(120,170,255,0.12)'); g.addColorStop(1, 'rgba(120,170,255,0)');
        x.fillStyle = g; x.save(); x.translate(cx, L.ground); x.scale(1, 0.28); x.beginPath(); x.arc(0, 0, w * 0.55, 0, TAU); x.restore(); x.fill();

        /* 3. roots: grown, gold, every ancestor at the end of one; fine gold rootlets at the tips */
        branches(x, T.roots.nodes, k, 0.45 * k, 1, n => n.hgt >= 3 || T.roots.nodes[n.p].kids.length < 2);
        x.fillStyle = 'rgba(240,200,110,0.75)';
        T.roots.nodes.forEach(n => { if (!n.kids.length && R() < 0.6) { x.beginPath(); x.arc(n.x, n.y, (0.6 + R() * 0.9) * k, 0, TAU); x.fill(); } });

        /* 4. crown: grown branches with gold leaves, a soft gold haze behind */
        g = x.createRadialGradient(cx, E.cy - E.ry * 0.1, 0, cx, E.cy, Math.max(E.rx, E.ry));
        g.addColorStop(0, 'rgba(255,205,120,0.1)'); g.addColorStop(1, 'rgba(255,205,120,0)');
        x.globalCompositeOperation = 'lighter'; x.fillStyle = g; x.beginPath(); x.ellipse(cx, E.cy, E.rx, E.ry, 0, 0, TAU); x.fill(); x.globalCompositeOperation = 'source-over';
        branches(x, T.crown.nodes, k, 0.4 * k, 1);
        const glints = [], ns = T.crown.nodes;
        ns.forEach((n, i) => {
            if (i < 8 || n.r > 2.2 * k) return;
            const tip = !n.kids.length, p = ns[n.p], base = p ? Math.atan2(n.y - p.y, n.x - p.x) : -Math.PI / 2;
            const cnt = tip ? 2 + (R() * 3 | 0) : (R() < 0.5 ? 1 : 0);
            for (let j = 0; j < cnt; j++) {
                const a = base + (R() < 0.5 ? -1 : 1) * (0.5 + R() * 0.9), Lf = (5 + R() * 5) * k;
                leaf(x, R, n.x, n.y, a, Lf, k);
                if (R() < 0.12) glints.push([n.x + Math.cos(a) * Lf * 0.6, n.y + Math.sin(a) * Lf * 0.6, R() * TAU, 0.5 + R() * 1.4]);
            }
        });

        /* 5. the trunk is gold wood grown with the crown (no crystal cylinder since 30 Nov 2026, night: Emmanuel "the blue part looks
           like a cylinder ... kick it out ... the gold stuff is enough"); a warm glow along it */
        const top = L.trunkTop, bot = L.ground;
        /* the trunk: gold strands twisting round each other (like roots braided into one), wide at the foot, gathering at the top */
        const FT = feet(L);
        for (let sI = 0; sI < STRANDS; sI++) {
            const pts = [], ph = FT[sI].ph;
            for (let i = 0; i <= 40; i++) { const t = i / 40, wdt = (17 - 9 * Math.pow(t, 0.7) + 12 * Math.pow(1 - t, 6)) * k; pts.push({ x: cx + Math.sin(t * 5.2 + ph) * wdt, y: lerp(bot + 6 * k, top - 4 * k, t), r: (2.6 - 0.9 * t) * k }); }
            /* the foot: the strand bends out and down into its root (a smooth curve, thick where it leaves the trunk) */
            const f = FT[sI], flare = [];
            for (let i = 1; i <= 12; i++) { const u = i / 12, v = 1 - u; flare.push({ x: v * v * f.foot.x + 2 * v * u * f.mid.x + u * u * f.end.x, y: v * v * f.foot.y + 2 * v * u * f.mid.y + u * u * f.end.y, r: (2.6 + 0.4 * (1 - u)) * k }); }
            const nodes = flare.reverse().concat(pts).map((q, i) => ({ x: q.x, y: q.y, r: q.r, p: i - 1, kids: [] }));
            branches(x, nodes, k, 0.5 * k, 1);
        }
        return { top, bot, glints };
    }

    /* ---------- the live galaxy (screen space, the galaxy world seen from far out) ---------- */
    const SPC = { cyan: [127, 230, 255], blue: [90, 168, 255], misty: [143, 208, 255], teal: [95, 224, 200], green: [143, 240, 160], purple: [169, 140, 255], magenta: [255, 128, 214], gold: [255, 207, 122], white: [232, 246, 255] };
    const RIMS = ['cyan', 'blue', 'purple', 'misty', 'cyan', 'magenta', 'blue', 'teal', 'gold', 'misty', 'green', 'cyan', 'purple', 'blue', 'misty', 'teal'];
    const ACC = ['purple', 'magenta', 'gold', 'green', 'cyan', 'teal'];
    const rgba = (c, a) => 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
    const dotCache = {};
    function dotSprite(c, dpr) {
        const key = c.join(',') + '|' + dpr; if (dotCache[key]) return dotCache[key];
        const S = Math.round(32 * dpr), cv = D.createElement('canvas'); cv.width = cv.height = S; const x = cv.getContext('2d'), g = x.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
        g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.25, rgba(c, 0.8)); g.addColorStop(1, rgba(c, 0)); x.fillStyle = g; x.fillRect(0, 0, S, S);
        return (dotCache[key] = cv);
    }
    function galaxy(vw, vh, dpr, seed) {
        const R = rng(seed), big = Math.max(vw, vh), FW = vw * 1.4, FH = vh * 1.4;
        const cells = [];
        for (let i = 0, tries = 0; i < 15 && tries < 400; tries++) {
            const isBig = i < 4, r = isBig ? big * (0.22 + R() * 0.2) : big * (0.035 + Math.pow(R(), 1.4) * 0.11);
            const x0 = (R() - 0.2) * FW, y0 = (R() - 0.2) * FH;
            if (!isBig && cells.some(c => Math.hypot(c.x0 - x0, c.y0 - y0) < (c.r + r) * 1.05)) continue;
            const colA = SPC[RIMS[i % RIMS.length]], colB = SPC[ACC[(i * 5 + 1) % ACC.length]];
            /* the cell's glass and its node web, painted once */
            const S = Math.ceil(r * 2.3 * Math.min(dpr, 1.5)), cv = D.createElement('canvas'); cv.width = cv.height = S; const x = cv.getContext('2d'), m = S / 2, rr = S / 2.3;
            let g = x.createRadialGradient(m, m, 0, m, m, rr);
            g.addColorStop(0, rgba(colA, 0.025)); g.addColorStop(0.72, rgba(colA, 0.045)); g.addColorStop(0.87, rgba(colA, 0.3)); g.addColorStop(0.92, rgba(colA, 0.08)); g.addColorStop(1, rgba(colA, 0));
            x.fillStyle = g; x.fillRect(0, 0, S, S);
            g = x.createRadialGradient(m, m, rr * 0.9, m, m, rr * 1.14); g.addColorStop(0, rgba(colA, 0.07)); g.addColorStop(1, rgba(colA, 0)); x.fillStyle = g; x.fillRect(0, 0, S, S);
            g = x.createRadialGradient(m + rr * 0.12, m + rr * 0.05, 0, m + rr * 0.12, m + rr * 0.05, rr * 0.42); g.addColorStop(0, rgba(colB, 0.16)); g.addColorStop(1, rgba(colB, 0)); x.fillStyle = g; x.fillRect(0, 0, S, S);
            const nodes = []; const nN = Math.round(clamp(r / 6, 7, 26));
            for (let j = 0; j < nN; j++) { const a = R() * TAU, d = rr * (0.18 + 0.66 * Math.sqrt(R())); nodes.push([m + Math.cos(a) * d, m + Math.sin(a) * d, j % 3 ? colA : colB]); }
            x.lineWidth = Math.max(0.6, rr / 90);
            nodes.forEach((a, j) => { nodes.map((b, q) => [q, Math.hypot(a[0] - b[0], a[1] - b[1])]).filter(q => q[0] > j).sort((p, q) => p[1] - q[1]).slice(0, 2).forEach(q => { if (q[1] > rr * 0.7) return; x.strokeStyle = rgba(a[2], 0.16); x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(nodes[q[0]][0], nodes[q[0]][1]); x.stroke(); }); });
            nodes.forEach(a => { g = x.createRadialGradient(a[0], a[1], 0, a[0], a[1], rr * 0.05 + 1.5); g.addColorStop(0, rgba(a[2], 0.85)); g.addColorStop(1, rgba(a[2], 0)); x.fillStyle = g; x.beginPath(); x.arc(a[0], a[1], rr * 0.05 + 1.5, 0, TAU); x.fill(); });
            const inner = []; const nI = Math.round(clamp(r / 5, 6, 22));
            for (let j = 0; j < nI; j++) inner.push({ d: Math.sqrt(R()) * 0.72, a: R() * TAU, sp: (R() > 0.5 ? 1 : -1) * (0.05 + R() * 0.14), s: 0.04 + R() * 0.07, c: j % 3 === 2 ? colB : colA });
            cells.push({ x0, y0, r, colA, colB, cv, inner, ph: R() * TAU, sp: 0.05 + R() * 0.08, amp: big * (0.01 + R() * 0.025), depth: isBig ? 0.32 : 0.12 + R() * 0.16 });
            i++;
        }
        /* threads of light: every cell to its two nearest neighbours, a soft bow, beads, sparks that show the current */
        const threads = [], seen = new Set();
        cells.forEach((a, i) => cells.map((b, j) => [j, Math.hypot(a.x0 - b.x0, a.y0 - b.y0)]).filter(q => q[0] !== i).sort((p, q) => p[1] - q[1]).slice(0, 2).forEach(q => {
            const key = Math.min(i, q[0]) + ':' + Math.max(i, q[0]); if (seen.has(key)) return; seen.add(key);
            threads.push({ a: i, b: q[0], bow: (R() - 0.5) * 0.7, sparks: [R(), R()], sp: (0.03 + R() * 0.04) * (R() > 0.5 ? 1 : -1) });
        }));
        const dust = []; for (let i = 0; i < 140; i++) { const p = R(); dust.push({ x: R() * FW, y: R() * FH, s: 0.6 + R() * 1.6, c: p < 0.62 ? SPC.white : p < 0.8 ? SPC.cyan : p < 0.88 ? SPC.gold : p < 0.95 ? SPC.magenta : SPC.green, a: 0.3 + R() * 0.5, v: (R() - 0.5) * 4, ph: R() * TAU }); }
        const stars = []; for (let i = 0; i < 170; i++) stars.push({ x: R() * FW, y: R() * FH, s: 0.5 + Math.pow(R(), 3) * 1.6, ph: R() * TAU, sp: 0.4 + R() * 1.6, c: R() < 0.85 ? SPC.white : SPC.cyan });
        const veils = []; for (let i = 0; i < 5; i++) veils.push({ x: R() * FW, y: R() * FH, r: big * (0.5 + R() * 0.5), c: i % 3 === 2 ? [61, 44, 112] : [31, 61, 112], ph: R() * TAU });
        let base = null;
        function draw(x, t, cam) {
            /* depth: the far galaxy moves a little with the tree (pan and zoom), never as much */
            const px = -(cam.tx) * 0.12 - vw * 0.2, py = -(cam.ty) * 0.12 - vh * 0.2, zs = 1 + (cam.z - 1) * 0.12;
            if (!base) { base = x.createRadialGradient(vw * 0.5, vh * 0.42, 0, vw * 0.5, vh * 0.5, big * 0.85); base.addColorStop(0, '#0b1a40'); base.addColorStop(0.55, '#06122e'); base.addColorStop(1, '#020713'); }
            x.fillStyle = base; x.fillRect(0, 0, vw, vh);
            x.save(); x.translate(vw / 2, vh / 2); x.scale(zs, zs); x.translate(-vw / 2 + px, -vh / 2 + py);
            x.globalCompositeOperation = 'lighter';
            veils.forEach(v => { const g = x.createRadialGradient(v.x, v.y, 0, v.x, v.y, v.r); g.addColorStop(0, rgba(v.c, 0.16 + 0.05 * Math.sin(t * 0.2 + v.ph))); g.addColorStop(1, rgba(v.c, 0)); x.fillStyle = g; x.fillRect(v.x - v.r, v.y - v.r, v.r * 2, v.r * 2); });
            stars.forEach(s => { const a = 0.35 + 0.65 * Math.abs(Math.sin(t * s.sp + s.ph)); x.fillStyle = rgba(s.c, a.toFixed(2)); x.fillRect(s.x, s.y, s.s, s.s); });
            const pos = cells.map(c => [c.x0 + Math.sin(t * c.sp + c.ph) * c.amp - cam.tx * c.depth * 0.3, c.y0 + Math.cos(t * c.sp * 0.8 + c.ph) * c.amp - cam.ty * c.depth * 0.3]);
            threads.forEach(th => {
                const A = cells[th.a], B = cells[th.b], pa = pos[th.a], pb = pos[th.b], dx = pb[0] - pa[0], dy = pb[1] - pa[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
                const s0 = [pa[0] + ux * A.r * 0.97, pa[1] + uy * A.r * 0.97], s1 = [pb[0] - ux * B.r * 0.97, pb[1] - uy * B.r * 0.97], Ls = Math.hypot(s1[0] - s0[0], s1[1] - s0[1]);
                if (Ls < 8) return;
                const nx = -uy * Ls * th.bow, ny = ux * Ls * th.bow, c1 = [lerp(s0[0], s1[0], 0.3) + nx, lerp(s0[1], s1[1], 0.3) + ny], c2 = [lerp(s0[0], s1[0], 0.7) + nx * 0.6, lerp(s0[1], s1[1], 0.7) + ny * 0.6];
                const at = u => { const v = 1 - u; return [v * v * v * s0[0] + 3 * v * v * u * c1[0] + 3 * v * u * u * c2[0] + u * u * u * s1[0], v * v * v * s0[1] + 3 * v * v * u * c1[1] + 3 * v * u * u * c2[1] + u * u * u * s1[1]]; };
                const g = x.createLinearGradient(s0[0], s0[1], s1[0], s1[1]); g.addColorStop(0, rgba(A.colA, 0.05)); g.addColorStop(0.5, rgba(A.colA.map((v, i) => (v + B.colA[i]) >> 1), 0.55)); g.addColorStop(1, rgba(B.colA, 0.05));
                x.strokeStyle = g; x.lineWidth = 3.2; x.globalAlpha = 0.25; x.beginPath(); x.moveTo(s0[0], s0[1]); x.bezierCurveTo(c1[0], c1[1], c2[0], c2[1], s1[0], s1[1]); x.stroke();
                x.lineWidth = 1; x.globalAlpha = 0.9; x.stroke(); x.globalAlpha = 1;
                for (let u = 0.1; u < 0.95; u += 0.12) { const q = at(u); x.drawImage(dotSprite(A.colA, dpr), q[0] - 2, q[1] - 2, 4, 4); }
                th.sparks.forEach(o => { const u = ((o + t * th.sp) % 1 + 1) % 1, q = at(u), s = 9 + 4 * Math.sin(Math.PI * u); x.drawImage(dotSprite(SPC.white, dpr), q[0] - s / 2, q[1] - s / 2, s, s); });
            });
            cells.forEach((c, i) => {
                const p = pos[i], br = 1 + 0.02 * Math.sin(t * 0.6 + c.ph), sz = c.r * 2.3 * br;
                x.drawImage(c.cv, p[0] - sz / 2, p[1] - sz / 2, sz, sz);
                c.inner.forEach(q => { const a = q.a + t * q.sp, d = q.d * c.r, s = q.s * c.r * 1.6; x.globalAlpha = 0.32; x.drawImage(dotSprite(q.c, dpr), p[0] + Math.cos(a) * d - s / 2, p[1] + Math.sin(a) * d * 0.8 - s / 2, s, s); });
                x.globalAlpha = 1;
            });
            dust.forEach(d => { const yy = ((d.y + t * d.v) % FH + FH) % FH; x.fillStyle = rgba(d.c, (d.a * (0.6 + 0.4 * Math.sin(t + d.ph))).toFixed(2)); x.fillRect(d.x, yy, d.s, d.s); });
            x.globalCompositeOperation = 'source-over';
            x.restore();
        }
        return { draw };
    }

    /* ---------- live layer on the tree (world space) ---------- */
    function live(x, L, S, paths, sparks, t) {
        const k = L.k, cx = L.cx, top = S.top, bot = S.bot;
        x.globalCompositeOperation = 'lighter';
        /* the tree breathes: a slow warm light rising up the trunk */
        const gy = lerp(bot, top, (t * 0.12) % 1), glow = x.createRadialGradient(cx, gy, 0, cx, gy, 40 * k);
        glow.addColorStop(0, 'rgba(255,225,150,0.35)'); glow.addColorStop(1, 'rgba(255,210,120,0)');
        x.fillStyle = glow; x.fillRect(cx - 40 * k, gy - 40 * k, 80 * k, 80 * k);
        /* life flowing out to every person */
        Object.keys(paths).forEach((id, j) => {
            const p = paths[id]; if (!p || p.length < 2) return;
            const u = ((t * 0.2 + j * 0.37) % 1), q = p[Math.max(0, Math.min(p.length - 1, Math.floor(u * (p.length - 1))))];
            if (!q) return;
            const r = 6 * k * (1 - u * 0.4), gg = x.createRadialGradient(q[0], q[1], 0, q[0], q[1], r);
            gg.addColorStop(0, 'rgba(255,240,200,0.9)'); gg.addColorStop(1, 'rgba(255,200,90,0)');
            x.fillStyle = gg; x.beginPath(); x.arc(q[0], q[1], r, 0, TAU); x.fill();
        });
        /* the gold leaves glint, one by one */
        sparks.forEach(s => {
            const a = Math.max(0, Math.sin(t * s[3] + s[2])); if (a < 0.2) return;
            x.fillStyle = 'rgba(255,240,190,' + (a * 0.95).toFixed(2) + ')';
            const l = (1.5 + 2.5 * a) * k; x.fillRect(s[0] - l, s[1] - 0.45 * k, l * 2, 0.9 * k); x.fillRect(s[0] - 0.45 * k, s[1] - l, 0.9 * k, l * 2);
        });
        x.globalCompositeOperation = 'source-over';
    }

    /* ---------- mount ---------- */
    const CACHE = {}, CAMS = {};
    const MAXPX = 6e6;
    function build(people, w, mode) {
        const key = mode + '|' + w + '|' + people.map(p => p.id + p.rel + (p.gone ? 'x' : '')).join(',');
        if (CACHE[key]) return CACHE[key];
        const L = layout(people, w, { mode });
        const T = grow(L, hash(key) ^ 0x51ed);
        const sc = Math.min(Math.min(2, W.devicePixelRatio || 1) * 2, Math.sqrt(MAXPX / (L.w * L.h)));
        const still = D.createElement('canvas'); still.width = Math.ceil(L.w * sc); still.height = Math.ceil(L.h * sc);
        const sx = still.getContext('2d'); sx.scale(sc, sc);
        const S = paintStatic(sx, L, T, hash(key));
        const paths = {};
        L.nodes.forEach(n => { const tr = n.gone ? T.roots : T.crown, i = tr.reached[n.p.id]; if (i == null) return; const p = pathTo(tr.nodes, i); p.push([n.hang.x, n.hang.y]); paths[n.p.id] = p.filter((_, j) => j % 2 === 0 || j === p.length - 1); });
        /* a branch reached no-one (should not happen): a thread from the nearest node, so nobody floats */
        const entry = CACHE[key] = { L, T, S, still, sc, paths };
        const keys = Object.keys(CACHE); if (keys.length > 3) delete CACHE[keys[0]];
        return entry;
    }

    function render(host, o) {
        o = o || {};
        const mode = o.mode === 'friends' ? 'friends' : 'family';
        const people = (o.people || []).filter(p => p && p.id && (mode === 'friends' ? p.rel === 'friend' : p.rel !== 'friend'));
        const old = host.__tolArt; if (old) old.stop();
        const vw = Math.max(280, Math.round(host.clientWidth || 360)), vh = Math.max(320, Math.round(host.clientHeight || 600));
        const E = build(people, vw, mode), L = E.L;
        const dpr = Math.min(2, W.devicePixelRatio || 1);
        host.innerHTML = '';
        const cv = D.createElement('canvas'); cv.className = 'tol-cv'; cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr); cv.style.width = vw + 'px'; cv.style.height = vh + 'px'; cv.setAttribute('aria-hidden', 'true');
        const stage = D.createElement('div'); stage.className = 'tol-stage'; stage.style.width = L.w + 'px'; stage.style.height = L.h + 'px';
        host.appendChild(cv); host.appendChild(stage);
        const x = cv.getContext('2d');
        const GX = galaxy(vw, vh, dpr, hash('galaxy' + vw) ^ 77);
        /* people: glass ornaments hanging from the branches; you sit at the foot of the trunk */
        const nodes = L.nodes.map(n => ({ x: n.x, y: n.hang.y, p: n.p, size: L.size, gone: n.gone })).concat([{ me: true, x: L.me.x, y: L.me.y - L.meSize / 2, size: L.meSize }]);
        nodes.forEach((n, i) => {
            const b = D.createElement(n.me ? 'div' : 'button');
            if (!n.me) { b.type = 'button'; b.setAttribute('data-tol', 'person'); b.setAttribute('data-id', n.p.id); b.setAttribute('aria-label', n.p.label || n.p.name); }
            b.className = 'tol-med' + (n.me ? ' tol-me' : ' tol-orn') + (n.gone ? ' tol-gone' : '') + (n.p && n.p.joined ? ' tol-joined' : '');
            b.style.left = n.x + 'px'; b.style.top = n.y + 'px'; b.style.setProperty('--s', n.size + 'px'); b.style.setProperty('--th', L.hangT + 'px');
            b.style.setProperty('--d', (-(hash(n.me ? 'me' : n.p.id) % 4000) / 1000).toFixed(2) + 's');
            const img = n.me ? o.me && o.me.img : n.p.img, name = n.me ? (o.me && o.me.label) || '' : n.p.name;
            b.innerHTML = '<span class="tol-orb">' + (img ? '<img src="' + String(img).replace(/"/g, '&quot;') + '" alt="" loading="lazy" referrerpolicy="no-referrer">' : '<b>' + esc(initials(n.me ? (o.me && o.me.name) || name : name)) + '</b>') + (n.p && n.p.keeper ? '<i class="tol-shield"></i>' : '') + '</span>' +
                '<span class="tol-nm">' + esc(String(name).split(' ')[0]) + '</span>' + (n.p && n.p.sub ? '<small class="tol-rl">' + esc(n.p.sub) + '</small>' : '');
            stage.appendChild(b);
        });
        /* ---------- camera: one finger moves, two fingers zoom, double tap zooms in and out ---------- */
        const inset = { t: 6, b: o.bottom != null ? o.bottom : 92 };
        const fitZ = Math.min(1, (vh - inset.t - inset.b) / L.h);
        const zMin = Math.min(fitZ, 1), zMax = 3;
        const camKey = mode + '|' + vw + '|' + L.h;
        let cam = CAMS[camKey] ? Object.assign({}, CAMS[camKey]) : null;
        const clampCam = c => {
            c.z = clamp(c.z, zMin, zMax);
            const ww = L.w * c.z, wh = L.h * c.z, avail = vh - inset.t - inset.b;
            c.tx = ww <= vw ? (vw - ww) / 2 : clamp(c.tx, vw - ww, 0);
            c.ty = wh <= avail ? inset.t + (avail - wh) / 2 : clamp(c.ty, vh - inset.b - wh, inset.t);
            return c;
        };
        if (!cam) {
            /* start: the whole tree when it fits in a readable size, otherwise readable and centred on you */
            const z = Math.max(fitZ, 0.56);
            cam = { z, tx: 0, ty: (vh - inset.b + inset.t) / 2 - L.me.y * z * (z > fitZ + 0.01 ? 1 : 0) };
            if (z <= fitZ + 0.01) cam.ty = inset.t;
        }
        clampCam(cam);
        const reduced = (W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches) || calm();
        let raf = 0, last = 0, alive = true, dirty = true, t = 1.2; const t0 = performance.now();
        const paint = () => {
            x.setTransform(dpr, 0, 0, dpr, 0, 0);
            GX.draw(x, reduced ? 3 : t, cam);
            x.setTransform(dpr * cam.z, 0, 0, dpr * cam.z, dpr * cam.tx, dpr * cam.ty);
            x.drawImage(E.still, 0, 0, L.w, L.h);
            live(x, L, E.S, E.paths, E.S.glints, reduced ? 1.2 : t);
            stage.style.transform = 'translate(' + cam.tx.toFixed(2) + 'px,' + cam.ty.toFixed(2) + 'px) scale(' + cam.z.toFixed(4) + ')';
            host.classList.toggle('tol-far', cam.z < 0.45);
            CAMS[camKey] = { z: cam.z, tx: cam.tx, ty: cam.ty };
            dirty = false;
        };
        const tick = now => {
            if (!alive) return;
            if (!host.isConnected) { alive = false; return; }
            raf = W.requestAnimationFrame(tick);
            if (fling) stepFling(now);
            if (reduced) { if (dirty) paint(); return; }
            if (D.hidden || (!dirty && now - last < 33)) return; last = now;
            t = (now - t0) / 1000; paint();
        };
        /* gestures */
        const pts = new Map(); let g0 = null, moved = false, eat = 0, lastTap = 0, fling = null, vel = [0, 0], lastMv = 0;
        const local = e => { const r = host.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
        const startG = () => {
            const a = Array.from(pts.values());
            if (a.length >= 2) { const m = [(a[0][0] + a[1][0]) / 2, (a[0][1] + a[1][1]) / 2]; g0 = { two: true, d: Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]) || 1, m, cam: Object.assign({}, cam) }; }
            else if (a.length === 1) g0 = { two: false, p: a[0].slice(), cam: Object.assign({}, cam) };
            else g0 = null;
        };
        const zoomAt = (z, mx, my, base) => { base = base || cam; const wx = (mx - base.tx) / base.z, wy = (my - base.ty) / base.z; cam.z = clamp(z, zMin, zMax); cam.tx = mx - wx * cam.z; cam.ty = my - wy * cam.z; clampCam(cam); dirty = true; };
        const onDown = e => {
            if (e.pointerType === 'mouse' && e.button !== 0) return;
            fling = null; pts.set(e.pointerId, local(e)); startG(); if (pts.size === 1) moved = false;
            if (pts.size >= 2) { moved = true; try { host.setPointerCapture(e.pointerId); } catch (er) { } }
        };
        const onMove = e => {
            if (!pts.has(e.pointerId) || !g0) return;
            const p = local(e); pts.set(e.pointerId, p);
            if (g0.two && pts.size >= 2) {
                const a = Array.from(pts.values()), d = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]) || 1, m = [(a[0][0] + a[1][0]) / 2, (a[0][1] + a[1][1]) / 2];
                zoomAt(g0.cam.z * d / g0.d, g0.m[0], g0.m[1], g0.cam); cam.tx += m[0] - g0.m[0]; cam.ty += m[1] - g0.m[1]; clampCam(cam);
            } else if (!g0.two) {
                const dx = p[0] - g0.p[0], dy = p[1] - g0.p[1];
                if (!moved && Math.hypot(dx, dy) > 7) { moved = true; try { host.setPointerCapture(e.pointerId); } catch (er) { } }
                if (moved) { const now = performance.now(), px0 = cam.tx, py0 = cam.ty; cam.tx = g0.cam.tx + dx; cam.ty = g0.cam.ty + dy; clampCam(cam); const dt = Math.max(8, now - lastMv); vel = [(cam.tx - px0) / dt, (cam.ty - py0) / dt]; lastMv = now; }
            }
            dirty = true; if (reduced || !raf) paint();
            e.preventDefault();
        };
        const onUp = e => {
            if (!pts.has(e.pointerId)) return;
            const wasTwo = g0 && g0.two; pts.delete(e.pointerId);
            if (moved) { eat = performance.now(); if (!wasTwo && !pts.size && performance.now() - lastMv < 80 && Math.hypot(vel[0], vel[1]) > 0.25 && !reduced) fling = { v: vel.slice(), at: performance.now() }; }
            else if (!pts.size && !e.target.closest('.tol-med')) {
                const now = performance.now(), p = local(e);
                if (now - lastTap < 320) { lastTap = 0; zoomAt(cam.z < Math.min(zMax, Math.max(1, zMin) * 1.6) ? Math.min(zMax, Math.max(1.8, cam.z * 2)) : zMin, p[0], p[1]); if (reduced || !raf) paint(); }
                else lastTap = now;
            }
            startG();
        };
        const stepFling = now => {
            const dt = now - fling.at; fling.at = now; const f = Math.pow(0.94, dt / 16);
            fling.v[0] *= f; fling.v[1] *= f; cam.tx += fling.v[0] * dt; cam.ty += fling.v[1] * dt; clampCam(cam); dirty = true;
            if (Math.hypot(fling.v[0], fling.v[1]) < 0.02) fling = null;
        };
        const onClick = e => { if (performance.now() - eat < 350) { e.preventDefault(); e.stopPropagation(); } };
        const onWheel = e => { e.preventDefault(); const p = local(e); if (e.ctrlKey || e.metaKey) zoomAt(cam.z * Math.exp(-e.deltaY * 0.01), p[0], p[1]); else { cam.tx -= e.deltaX; cam.ty -= e.deltaY; clampCam(cam); dirty = true; } if (reduced || !raf) paint(); };
        const noGesture = e => e.preventDefault();
        host.addEventListener('pointerdown', onDown); host.addEventListener('pointermove', onMove); host.addEventListener('pointerup', onUp); host.addEventListener('pointercancel', onUp);
        host.addEventListener('click', onClick, true); host.addEventListener('wheel', onWheel, { passive: false }); host.addEventListener('gesturestart', noGesture);
        paint();
        raf = W.requestAnimationFrame(tick);
        host.__tolArt = {
            stop() { alive = false; W.cancelAnimationFrame(raf); host.removeEventListener('pointerdown', onDown); host.removeEventListener('pointermove', onMove); host.removeEventListener('pointerup', onUp); host.removeEventListener('pointercancel', onUp); host.removeEventListener('click', onClick, true); host.removeEventListener('wheel', onWheel); host.removeEventListener('gesturestart', noGesture); },
            cam: () => Object.assign({}, cam), zoom: (z, mx, my) => { zoomAt(z, mx == null ? vw / 2 : mx, my == null ? vh / 2 : my); paint(); }, layout: L
        };
        return L;
    }
    /* Calm mode (galaxy-still.js) level 2 and up stops the world's time: the tree holds still too */
    const calm = () => { try { return !!(W.LowiGalaxyStill && W.LowiGalaxyStill.level && W.LowiGalaxyStill.level() >= 2); } catch (e) { return false; } };
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    const initials = n => String(n || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0] || '').join('').toUpperCase() || '?';

    W.LowiTreeArt = { render, layout, colonize, grow, GEN };
})(typeof window !== 'undefined' ? window : null, typeof document !== 'undefined' ? document : null);
