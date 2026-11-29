/* life-tree-art.js (30 Nov 2026): the Tree of Life drawn live on a canvas (life-tree.js mounts it).
   Emmanuel, with three reference pictures (a gold filigree tree on a celestial blue disc, a blue crystal trunk with gold roots, a gold
   DNA helix rising through a tree of people in glass bubbles) and a screenshot of our own galaxy world: "it's quite boring ... I actually
   want this design ... we already have like a galaxy world ... that could be like the background".
   Painted back to front, procedurally (no image files, nothing copied):
     1. cosmos: deep navy space full of translucent cell-bubbles with stippled cores and constellation lines (our galaxy world, zoomed out)
     2. the celestial disc: a blue sphere with a fine geometric web, constellations and a double gold rim with ticks
     3. roots: gold filigree spreading down and narrowing to a point, the ancestors sit on them
     4. the crown: gold filigree branches (one main branch grows to every person) with thousands of tiny glowing gold leaves
     5. the trunk: blue crystal with facets and twisting gold veins
   Live on top (30 fps, nothing when the screen is hidden; one still frame with prefers-reduced-motion): the gold DNA helix turning
   inside the trunk, light pulses running from the trunk out to every person, twinkling sparks, a slow breathing glow.
   People are HTML buttons (glass medallions) placed on the branch ends, so taps, focus and screen readers work as before.
   API: window.LowiTreeArt = { render(host, { people, me, onTap }), layout(people, w, h) } */
(function (W, D) {
    'use strict';
    if (!W || !D || W.LowiTreeArt) return;
    const TAU = Math.PI * 2;
    const rng = seed => { let a = seed >>> 0 || 1; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
    const hash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
    const lerp = (a, b, t) => a + (b - a) * t;
    const GEN = { partner: 0, sibling: 0, cousin: 0, other_family: 0, child: 1, niece_nephew: 1, grandchild: 2, parent: -1, aunt_uncle: -1, grandparent: -2, friend: 9 };

    /* ---------- where everyone sits (fractions of the canvas) ---------- */
    function layout(people, w, h) {
        const cx = w / 2, groups = { 9: [], 2: [], 1: [], 0: [], '-1': [], '-2': [] };
        (people || []).forEach(p => { const g = GEN[p.rel] != null ? GEN[p.rel] : 0; groups[g].push(p); });
        const G = {
            disc: { x: cx, y: h * 0.3, r: w * 0.47 },
            trunkTop: h * 0.37, ground: h * 0.665, me: { x: cx, y: h * 0.665 },
            size: w * 0.155, meSize: w * 0.2
        };
        const total = (people || []).length;
        if (total > 14) G.size = Math.max(w * 0.11, G.size * Math.sqrt(14 / total));
        const out = [];
        /* a row of people along a gentle arc: dome for the crown, bowl for the roots */
        function row(list, y, span, bend, minGap) {
            if (!list.length) return;
            const n = list.length, per = Math.max(1, Math.floor((span * w) / minGap));
            for (let r = 0; r * per < n; r++) {
                const part = list.slice(r * per, (r + 1) * per), m = part.length;
                part.forEach((p, i) => {
                    const t = m === 1 ? 0 : (i / (m - 1)) * 2 - 1, x = cx + t * span * w / 2 * Math.min(1, (m - 1) / 3 + 0.34);
                    out.push({ p, x, y: y + r * G.size * 1.25 * Math.sign(bend || 1) + bend * h * (1 - t * t) * -1 });
                });
            }
        }
        const gap = G.size * 1.18;
        row(groups[9], h * 0.085, 0.86, 0.025, gap);           /* friends: the leaves at the top of the crown */
        row(groups[2], h * 0.17, 0.66, 0.02, gap);             /* grandchildren */
        row(groups[1], h * 0.265, 0.74, 0.02, gap);            /* children */
        /* your own generation on side branches, partner first on your right */
        const side = groups[0].slice().sort((a, b) => (b.rel === 'partner') - (a.rel === 'partner'));
        side.forEach((p, i) => {
            const right = p.rel === 'partner' || i % 2 === 0, k = Math.floor((i + (p.rel === 'partner' ? 0 : 1)) / 2);
            const lvl = p.rel === 'partner' ? 0 : k;
            out.push({ p, x: cx + (right ? 1 : -1) * w * (0.3 + 0.12 * (lvl % 2)), y: h * (0.5 - 0.06 * Math.floor(lvl / 2) + (lvl % 2) * 0.045) });
        });
        /* parents, aunts and uncles on the roots, grandparents deepest; a lone one sits off the centre line (the tap root runs there) */
        const roots = (list, y, span) => { if (list.length === 1) { out.push({ p: list[0], x: cx + (y > h * 0.85 ? 1 : -1) * w * 0.2, y }); return; } row(list, y, span, -0.018, gap); };
        roots(groups[-1], h * 0.79, 0.72);
        roots(groups[-2], h * 0.91, 0.6);
        const edge = G.size / 2 + 26;   /* the name under the orb is wider than the orb: keep it on screen */
        out.forEach(o => { o.gen = GEN[o.p.rel] != null ? GEN[o.p.rel] : 0; });
        /* nobody may cover anybody: push overlapping people apart (box = orb + name), each stays in its own band of the tree */
        const bw = G.size + 30, bh = G.size + 34, me = { x: G.me.x, y: G.me.y, fixed: true };
        const band = o => o.gen < 0 ? [G.ground + G.size * 0.75, h - G.size / 2 - 30] : o.gen === 0 ? [h * 0.4, G.ground - G.size * 0.45] : [G.size / 2 + 6, G.trunkTop - 6];
        const clamp = o => { const b = band(o); o.x = Math.max(edge, Math.min(w - edge, o.x)); o.y = Math.max(b[0], Math.min(b[1], o.y)); };
        out.forEach(clamp);
        for (let it = 0; it < 120; it++) {
            let moved = false;
            const all = out.concat([me]);
            for (let i = 0; i < out.length; i++) for (let j = i + 1; j < all.length; j++) {
                const a2 = out[i], b2 = all[j], dx = b2.x - a2.x, dy = b2.y - a2.y, ox = bw - Math.abs(dx), oy = bh - Math.abs(dy);
                if (ox <= 0 || oy <= 0) continue;
                moved = true;
                const f = b2.fixed ? 1 : 0.5, jx = dx || (i % 2 ? 1 : -1) * 0.1, jy = dy || 0.1;
                if (ox * 1.15 < oy) { a2.x -= Math.sign(jx) * ox * f; if (!b2.fixed) b2.x += Math.sign(jx) * ox * 0.5; }
                else { a2.y -= Math.sign(jy) * oy * f; if (!b2.fixed) b2.y += Math.sign(jy) * oy * 0.5; }
                clamp(a2); if (!b2.fixed) clamp(b2);
            }
            if (!moved) break;
        }
        return { G, nodes: out };
    }

    /* ---------- painting helpers ---------- */
    function goldStroke(x, pts, width, alpha) {
        if (pts.length < 2) return;
        const path = () => { x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) x.lineTo(pts[i][0], pts[i][1]); };
        x.lineCap = 'round'; x.lineJoin = 'round';
        x.globalAlpha = 0.55 * alpha; x.strokeStyle = '#5a3d0e'; x.lineWidth = width * 1.25 + 0.6; path(); x.stroke();
        x.globalAlpha = alpha; x.strokeStyle = '#c9962f'; x.lineWidth = width; path(); x.stroke();
        x.globalAlpha = 0.85 * alpha; x.strokeStyle = '#f6dc8a'; x.lineWidth = Math.max(0.5, width * 0.38); path(); x.stroke();
        x.globalAlpha = 1;
    }
    /* a tapering branch drawn as segments so the width shrinks along it */
    /* a tapering branch: one smooth filled ribbon (bronze edge, gold body, pale highlight down the middle), never beads */
    function taper(x, pts, w0, w1, alpha) {
        alpha = alpha == null ? 1 : alpha;
        if (pts.length < 2) return;
        if (w0 < 1.6) { goldStroke(x, pts, (w0 + w1) / 2, alpha); return; }
        const n = pts.length, L = [], Rr = [];
        for (let i = 0; i < n; i++) {
            const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1;
            const hw = lerp(w0, w1, i / (n - 1)) / 2, nx = -dy / d * hw, ny = dx / d * hw;
            L.push([pts[i][0] + nx, pts[i][1] + ny]); Rr.push([pts[i][0] - nx, pts[i][1] - ny]);
        }
        x.beginPath(); x.moveTo(L[0][0], L[0][1]); L.forEach(q => x.lineTo(q[0], q[1]));
        const e = pts[n - 1]; x.arc(e[0], e[1], w1 / 2, Math.atan2(L[n - 1][1] - e[1], L[n - 1][0] - e[0]), Math.atan2(Rr[n - 1][1] - e[1], Rr[n - 1][0] - e[0]));
        for (let i = n - 1; i >= 0; i--) x.lineTo(Rr[i][0], Rr[i][1]); x.closePath();
        x.globalAlpha = alpha; x.lineJoin = 'round';
        x.strokeStyle = 'rgba(90,61,14,0.75)'; x.lineWidth = 1; x.stroke();
        x.fillStyle = '#c9962f'; x.fill();
        x.globalAlpha = 1;
        const hl = pts.map((q, i) => { const t = i / (n - 1); return [q[0] + (L[i][0] - q[0]) * 0.35, q[1] + (L[i][1] - q[1]) * 0.35]; });
        goldHi(x, hl, Math.max(0.6, Math.min(w0, w1 * 2) * 0.3), alpha);
    }
    function goldHi(x, pts, width, alpha) {
        x.globalAlpha = 0.9 * alpha; x.strokeStyle = '#f8e19a'; x.lineWidth = width; x.lineCap = 'round';
        x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) x.lineTo(pts[i][0], pts[i][1]); x.stroke(); x.globalAlpha = 1;
    }
    function bez(a, b, c, d, n) { const o = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; o.push([u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]]); } return o; }
    /* recursive filigree; returns the twig ends (for the leaves) */
    function grow(x, R, sx, sy, ang, len, wid, depth, dir, ends, limit) {
        if (depth <= 0 || len < 2.2) { ends.push([sx, sy]); return; }
        const pts = [[sx, sy]]; let px = sx, py = sy, a = ang; const steps = 5;
        for (let i = 0; i < steps; i++) { a += (R() - 0.5) * 0.28; px += Math.cos(a) * len / steps; py += Math.sin(a) * len / steps; pts.push([px, py]); }
        if (limit && !limit(px, py)) { ends.push([sx, sy]); return; }
        taper(x, pts, wid, wid * 0.72, 1);
        const kids = depth > 5 ? 2 + (R() < 0.35 ? 1 : 0) : 2;
        for (let k = 0; k < kids; k++) {
            const spread = (0.32 + R() * 0.38) * (k === 0 ? -1 : k === 1 ? 1 : (R() - 0.5));
            grow(x, R, px, py, a + spread * dir, len * (0.66 + R() * 0.16), wid * 0.66, depth - 1, dir, ends, limit);
        }
        if (depth > 2 && R() < 0.55) grow(x, R, pts[2][0], pts[2][1], a + (R() < 0.5 ? -1 : 1) * (0.7 + R() * 0.4), len * 0.45, wid * 0.5, depth - 2, dir, ends, limit);
    }
    /* leaves: small gold flecks round every twig end (most plain gold, a few bright glints, a few blue), never a white mass */
    function leaves(x, R, ends, scale, warm) {
        ends.forEach(([ex, ey], k) => {
            if (k % 2) return;
            const n = 2 + (R() * 4) | 0;
            for (let i = 0; i < n; i++) {
                const a = R() * TAU, r = Math.pow(R(), 0.7) * 6 * scale, s = (0.45 + R() * 0.9) * scale, q = R();
                x.fillStyle = !warm && q < 0.12 ? 'rgba(120,200,255,0.7)' : q < 0.3 ? 'rgba(170,120,40,0.85)' : 'rgba(226,178,84,0.8)';
                x.beginPath(); x.arc(ex + Math.cos(a) * r, ey + Math.sin(a) * r, s, 0, TAU); x.fill();
            }
            if (R() < 0.12) { x.globalCompositeOperation = 'lighter'; x.fillStyle = 'rgba(255,236,180,0.55)'; x.beginPath(); x.arc(ex, ey, 1.3 * scale, 0, TAU); x.fill(); x.globalCompositeOperation = 'source-over'; }
        });
    }

    /* ---------- the still picture (cached) ---------- */
    function paintStatic(c, w, h, L, seed) {
        const x = c.getContext('2d'), R = rng(seed), G = L.G, cx = w / 2, k = w / 390;
        /* 1. space */
        let g = x.createRadialGradient(cx, h * 0.38, w * 0.1, cx, h * 0.45, h * 0.75);
        g.addColorStop(0, '#0c1a3d'); g.addColorStop(0.55, '#070f26'); g.addColorStop(1, '#03060f');
        x.fillStyle = g; x.fillRect(0, 0, w, h);
        /* cell-bubbles of the galaxy world, zoomed out */
        const hues = [[110, 170, 255], [150, 120, 255], [255, 170, 90], [110, 230, 170], [255, 120, 190], [120, 220, 255]];
        const cells = [];
        for (let i = 0; i < 13; i++) cells.push({ x: R() * w, y: R() * h, r: (0.14 + R() * 0.42) * w, c: hues[(R() * hues.length) | 0] });
        cells.forEach(b => {
            const [r0, g0, b0] = b.c;
            const rg = x.createRadialGradient(b.x, b.y, b.r * 0.2, b.x, b.y, b.r);
            rg.addColorStop(0, `rgba(${r0},${g0},${b0},0.035)`); rg.addColorStop(0.82, `rgba(${r0},${g0},${b0},0.06)`); rg.addColorStop(0.97, `rgba(${r0},${g0},${b0},0.22)`); rg.addColorStop(1, `rgba(${r0},${g0},${b0},0)`);
            x.fillStyle = rg; x.beginPath(); x.arc(b.x, b.y, b.r, 0, TAU); x.fill();
            /* stippled core with little rings and constellation lines */
            const n = (b.r / w * 90) | 0, pts = [];
            for (let i = 0; i < n; i++) { const a = R() * TAU, rr = Math.pow(R(), 1.6) * b.r * 0.55; pts.push([b.x + Math.cos(a) * rr, b.y + Math.sin(a) * rr]); }
            x.strokeStyle = `rgba(${r0},${g0},${b0},0.32)`; x.lineWidth = 0.8 * k;
            pts.forEach((p, i) => { if (i % 3 === 0) { x.beginPath(); x.arc(p[0], p[1], (3 + R() * 9) * k, 0, TAU); x.stroke(); } });
            x.strokeStyle = 'rgba(220,235,255,0.16)'; x.lineWidth = 0.6 * k; x.beginPath();
            for (let i = 0; i < Math.min(pts.length, 9); i++) { const p = pts[(R() * pts.length) | 0]; if (i === 0) x.moveTo(p[0], p[1]); else x.lineTo(p[0], p[1]); }
            x.stroke();
            x.fillStyle = `rgba(${r0},${g0},${b0},0.5)`;
            for (let i = 0; i < n * 3; i++) { const a = R() * TAU, rr = Math.pow(R(), 0.8) * b.r * 0.75; x.fillRect(b.x + Math.cos(a) * rr, b.y + Math.sin(a) * rr, 0.9 * k, 0.9 * k); }
        });
        /* glowing dotted trails between cells */
        x.fillStyle = 'rgba(190,220,255,0.5)';
        for (let t = 0; t < 4; t++) {
            const a = cells[(R() * cells.length) | 0], b = cells[(R() * cells.length) | 0];
            const p = bez([a.x, a.y], [a.x + (R() - 0.5) * w, a.y + (R() - 0.5) * h * 0.3], [b.x + (R() - 0.5) * w, b.y + (R() - 0.5) * h * 0.3], [b.x, b.y], 60);
            p.forEach((q, i) => { if (i % 2) { x.beginPath(); x.arc(q[0], q[1], (0.6 + R()) * k, 0, TAU); x.fill(); } });
        }
        for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(255,255,255,${0.15 + R() * 0.5})`; const s = R() < 0.9 ? 0.7 * k : 1.4 * k; x.fillRect(R() * w, R() * h, s, s); }

        /* 2. celestial disc */
        const D0 = G.disc;
        g = x.createRadialGradient(D0.x - D0.r * 0.2, D0.y - D0.r * 0.25, D0.r * 0.05, D0.x, D0.y, D0.r);
        g.addColorStop(0, 'rgba(46,110,230,0.92)'); g.addColorStop(0.55, 'rgba(18,52,140,0.92)'); g.addColorStop(1, 'rgba(8,20,64,0.95)');
        x.fillStyle = g; x.beginPath(); x.arc(D0.x, D0.y, D0.r, 0, TAU); x.fill();
        x.save(); x.beginPath(); x.arc(D0.x, D0.y, D0.r, 0, TAU); x.clip();
        /* geometric web */
        x.strokeStyle = 'rgba(140,200,255,0.16)'; x.lineWidth = 0.7 * k;
        for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; x.beginPath(); x.moveTo(D0.x, D0.y); x.lineTo(D0.x + Math.cos(a) * D0.r, D0.y + Math.sin(a) * D0.r); x.stroke(); }
        [0.32, 0.52, 0.74, 0.9].forEach(f => { x.beginPath(); x.arc(D0.x, D0.y, D0.r * f, 0, TAU); x.stroke(); });
        for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; x.beginPath(); x.arc(D0.x + Math.cos(a) * D0.r * 0.5, D0.y + Math.sin(a) * D0.r * 0.5, D0.r * 0.5, 0, TAU); x.stroke(); }
        /* constellations */
        const stars = []; for (let i = 0; i < 46; i++) { const a = R() * TAU, r = Math.sqrt(R()) * D0.r * 0.95; stars.push([D0.x + Math.cos(a) * r, D0.y + Math.sin(a) * r]); }
        x.strokeStyle = 'rgba(200,230,255,0.38)'; x.lineWidth = 0.7 * k;
        stars.forEach((s, i) => { let best = null, bd = 1e9; stars.forEach((t, j) => { if (j <= i) return; const d = Math.hypot(s[0] - t[0], s[1] - t[1]); if (d < bd) { bd = d; best = t; } }); if (best && bd < D0.r * 0.32) { x.beginPath(); x.moveTo(s[0], s[1]); x.lineTo(best[0], best[1]); x.stroke(); } });
        stars.forEach(s => { x.fillStyle = 'rgba(230,245,255,0.9)'; x.beginPath(); x.arc(s[0], s[1], (0.8 + R() * 1.2) * k, 0, TAU); x.fill(); });
        x.restore();
        /* double gold rim with ticks */
        x.strokeStyle = 'rgba(232,190,100,0.85)'; x.lineWidth = 1.6 * k; x.beginPath(); x.arc(D0.x, D0.y, D0.r, 0, TAU); x.stroke();
        x.strokeStyle = 'rgba(232,190,100,0.45)'; x.lineWidth = 0.8 * k; x.beginPath(); x.arc(D0.x, D0.y, D0.r * 1.035, 0, TAU); x.stroke();
        for (let i = 0; i < 120; i++) { const a = i / 120 * TAU, l = i % 10 === 0 ? 7 : i % 5 === 0 ? 4.5 : 2.5; x.lineWidth = (i % 10 === 0 ? 1.1 : 0.6) * k; x.beginPath(); x.moveTo(D0.x + Math.cos(a) * D0.r, D0.y + Math.sin(a) * D0.r); x.lineTo(D0.x + Math.cos(a) * (D0.r + l * k), D0.y + Math.sin(a) * (D0.r + l * k)); x.stroke(); }
        g = x.createRadialGradient(D0.x, D0.y, D0.r * 0.9, D0.x, D0.y, D0.r * 1.25); g.addColorStop(0, 'rgba(90,160,255,0.22)'); g.addColorStop(1, 'rgba(90,160,255,0)');
        x.fillStyle = g; x.beginPath(); x.arc(D0.x, D0.y, D0.r * 1.25, 0, TAU); x.fill();

        /* ground glow */
        g = x.createRadialGradient(cx, G.ground, 4, cx, G.ground, w * 0.55);
        g.addColorStop(0, 'rgba(255,200,110,0.35)'); g.addColorStop(0.35, 'rgba(120,170,255,0.12)'); g.addColorStop(1, 'rgba(120,170,255,0)');
        x.fillStyle = g; x.save(); x.translate(cx, G.ground); x.scale(1, 0.28); x.beginPath(); x.arc(0, 0, w * 0.55, 0, TAU); x.restore(); x.fill();

        const paths = {};
        /* 3. roots: filigree spreading down to a point, a main root to every ancestor */
        const rootEnds = [];
        const below = (px, py) => py > G.ground - 4 && py < h - 4 && px > 4 && px < w - 4;
        for (let i = 0; i < 7; i++) { const a = Math.PI / 2 + (i - 3) * 0.33 + (R() - 0.5) * 0.12; grow(x, R, cx + (i - 3) * 4 * k, G.ground, a, (52 + R() * 26) * k, (5.2 - Math.abs(i - 3) * 0.6) * k, 6, 1, rootEnds, below); }
        /* the root narrowing to a point under the trunk (the second reference) */
        taper(x, bez([cx, G.ground], [cx + 6 * k, G.ground + 0.12 * h], [cx - 5 * k, G.ground + 0.22 * h], [cx, h * 0.985], 26), 7 * k, 0.8 * k, 1);
        L.nodes.filter(n => n.gen < 0).forEach(n => {
            const s = [cx + (n.x - cx) * 0.08, G.ground + 2], pts = bez(s, [s[0] + (n.x - cx) * 0.25, s[1] + (n.y - s[1]) * 0.55], [n.x - (n.x - cx) * 0.25, n.y - (n.y - s[1]) * 0.45], [n.x, n.y], 28);
            taper(x, pts, 5.6 * k, 1.8 * k, 1); paths[n.p.id] = pts;
            for (let j = 6; j < 26; j += 6) grow(x, R, pts[j][0], pts[j][1], Math.PI / 2 + (R() - 0.5) * 1.6, 22 * k, 1.8 * k, 3, 1, rootEnds, below);
        });
        leaves(x, R, rootEnds.filter((_, i) => i % 2 === 0), 0.7 * k, true);

        /* 4. crown: decorative filigree plus one main branch to every person above ground */
        const crownEnds = [];
        const inCrown = (px, py) => Math.hypot(px - G.disc.x, (py - G.disc.y) * 1.05) < G.disc.r * 1.07 && py < G.trunkTop + 30 * k;
        const limbs = [[-2.05, 1.0], [-1.57, 1.15], [-1.1, 1.0], [-2.55, 0.85], [-0.6, 0.85]];
        limbs.forEach(([a, f]) => grow(x, R, cx, G.trunkTop + 8 * k, a + (R() - 0.5) * 0.1, 70 * k * f, 7 * k, 7, 1, crownEnds, inCrown));
        L.nodes.filter(n => n.gen >= 0).forEach(n => {
            const sy = n.gen === 0 ? n.y + 0.06 * h : G.trunkTop + 10 * k, s = [cx, sy];
            const pts = bez(s, [cx + (n.x - cx) * 0.15, s[1] - (s[1] - n.y) * 0.55], [n.x - (n.x - cx) * 0.2, n.y + (s[1] - n.y) * 0.3], [n.x, n.y], 30);
            taper(x, pts, (n.gen === 0 ? 6 : 5) * k, 1.7 * k, 1); paths[n.p.id] = pts;
            for (let j = 5; j < 28; j += 5) { const q = pts[j], nx = pts[j + 1] || q, a = Math.atan2(nx[1] - q[1], nx[0] - q[0]) + (R() < 0.5 ? -1 : 1) * (0.6 + R() * 0.5); grow(x, R, q[0], q[1], a, 26 * k, 2 * k, 4, 1, crownEnds, null); }
        });
        leaves(x, R, crownEnds, 1.0 * k, false);
        /* the canopy haze: a soft gold glow behind the leaves */
        g = x.createRadialGradient(cx, G.disc.y - G.disc.r * 0.1, 0, cx, G.disc.y, G.disc.r);
        g.addColorStop(0, 'rgba(255,205,120,0.08)'); g.addColorStop(1, 'rgba(255,205,120,0)');
        x.globalCompositeOperation = 'lighter'; x.fillStyle = g; x.beginPath(); x.arc(cx, G.disc.y, G.disc.r, 0, TAU); x.fill(); x.globalCompositeOperation = 'source-over';

        /* 5. crystal trunk */
        const tw0 = w * 0.085, top = G.trunkTop - 10 * k, bot = G.ground + 4 * k, H0 = bot - top;
        /* half-width along the trunk: flared foot, slim waist, opening again where the limbs leave */
        const half = t => w * ((0.052 + 0.085 * Math.pow(1 - Math.min(1, t / 0.34), 2.2) + 0.06 * Math.pow(Math.max(0, (t - 0.7) / 0.22), 1.6) * (t < 0.92 ? 1 : 1)) * (t > 0.9 ? Math.sqrt(Math.max(0, 1 - Math.pow((t - 0.9) / 0.1, 2))) : 1));
        const trunkPath = () => { x.beginPath(); for (let i = 0; i <= 40; i++) { const t = i / 40; x.lineTo(cx - half(t), bot - t * H0); } for (let i = 40; i >= 0; i--) { const t = i / 40; x.lineTo(cx + half(t), bot - t * H0); } x.closePath(); };
        g = x.createLinearGradient(cx - tw0, 0, cx + tw0, 0);
        g.addColorStop(0, '#071a52'); g.addColorStop(0.3, '#1c5fd0'); g.addColorStop(0.5, '#56b6ff'); g.addColorStop(0.7, '#1c5fd0'); g.addColorStop(1, '#06143e');
        x.fillStyle = g; trunkPath(); x.fill();
        x.save(); trunkPath(); x.clip();
        /* facets */
        for (let i = 0; i < 34; i++) {
            const fy = lerp(bot, top, R()), fx = cx + (R() - 0.5) * tw0 * 1.8, s = (8 + R() * 18) * k;
            x.fillStyle = R() < 0.5 ? 'rgba(160,220,255,0.13)' : 'rgba(0,10,50,0.18)';
            x.beginPath(); x.moveTo(fx, fy - s); x.lineTo(fx + s * 0.6, fy); x.lineTo(fx, fy + s * 0.9); x.lineTo(fx - s * 0.5, fy + s * 0.1); x.closePath(); x.fill();
        }
        /* twisting gold veins */
        for (let v = 0; v < 6; v++) {
            const pts = []; for (let i = 0; i <= 50; i++) { const t = i / 50; pts.push([cx + Math.sin(t * 6.2 + v * 1.05) * half(t) * 0.97, bot - t * H0]); }
            taper(x, pts, 1.7 * k, 1.1 * k, 0.6);
        }
        x.restore();
        x.strokeStyle = 'rgba(170,225,255,0.75)'; x.lineWidth = 1.2 * k; trunkPath(); x.stroke();
        /* the limbs leave the trunk: thick gold stubs over its top edge, so there is no flat cap */
        [-2.25, -1.9, -1.57, -1.24, -0.89].forEach((a, i) => {
            const sx0 = cx + (i - 2) * w * 0.022, sy0 = top + 34 * k, l = (i === 2 ? 70 : 58) * k;
            taper(x, bez([sx0, sy0], [sx0 + Math.cos(a) * l * 0.2, sy0 + Math.sin(a) * l * 0.4], [sx0 + Math.cos(a) * l * 0.7, sy0 + Math.sin(a) * l * 0.7], [sx0 + Math.cos(a) * l, sy0 + Math.sin(a) * l], 10), 9.5 * k, 5.5 * k, 1);
        });
        g = x.createRadialGradient(cx, lerp(bot, top, 0.45), 0, cx, lerp(bot, top, 0.45), w * 0.3);
        g.addColorStop(0, 'rgba(90,170,255,0.16)'); g.addColorStop(1, 'rgba(90,170,255,0)');
        x.globalCompositeOperation = 'lighter'; x.fillStyle = g; x.fillRect(cx - w * 0.3, lerp(bot, top, 0.45) - w * 0.3, w * 0.6, w * 0.6); x.globalCompositeOperation = 'source-over';
        L.half = half; L.trunk = [top, bot];
        return paths;
    }

    /* ---------- live layer ---------- */
    function frame(x, w, h, L, still, paths, sparks, t) {
        x.clearRect(0, 0, w, h); x.drawImage(still, 0, 0, w, h);
        const k = w / 390, cx = w / 2, G = L.G, top = G.trunkTop, bot = G.ground;
        /* DNA helix inside the trunk */
        const tb = L.trunk || [top, bot], hf = L.half || (() => w * 0.04), seg = 80, H0 = tb[1] - tb[0];
        const ampAt = t => hf(t) * 0.62, yAt = t => tb[1] - 14 * k - t * (H0 - 30 * k);
        const strand = (ph, back) => {
            for (let i = 0; i < seg; i++) {
                const t0 = i / seg, t1 = (i + 1) / seg, a0 = t0 * 9 + t * 1.4 + ph, a1 = t1 * 9 + t * 1.4 + ph, z = Math.cos(a0);
                if ((z < 0) !== back) continue;
                x.strokeStyle = back ? 'rgba(210,160,70,0.5)' : 'rgba(255,222,140,1)'; x.lineWidth = (back ? 1.8 : 3.2) * k;
                x.beginPath(); x.moveTo(cx + Math.sin(a0) * ampAt(t0), yAt(t0)); x.lineTo(cx + Math.sin(a1) * ampAt(t1), yAt(t1)); x.stroke();
            }
        };
        x.lineCap = 'round';
        strand(0, true); strand(Math.PI, true);
        for (let i = 0; i < 22; i++) {
            const tt = (i + 0.5) / 22, a = tt * 9 + t * 1.4, yy = yAt(tt), am = ampAt(tt);
            x.strokeStyle = `rgba(255,232,175,${0.3 + 0.45 * Math.abs(Math.cos(a))})`; x.lineWidth = 1.4 * k;
            x.beginPath(); x.moveTo(cx + Math.sin(a) * am, yy); x.lineTo(cx - Math.sin(a) * am, yy); x.stroke();
        }
        strand(0, false); strand(Math.PI, false);
        x.globalCompositeOperation = 'lighter';
        const glow = x.createRadialGradient(cx, lerp(bot, top, 0.5), 0, cx, lerp(bot, top, 0.5), w * 0.16);
        glow.addColorStop(0, `rgba(255,210,120,${0.16 + 0.06 * Math.sin(t * 1.3)})`); glow.addColorStop(1, 'rgba(255,210,120,0)');
        x.fillStyle = glow; x.fillRect(cx - w * 0.16, lerp(bot, top, 0.5) - w * 0.16, w * 0.32, w * 0.32);
        /* life flowing out to every person */
        Object.keys(paths).forEach((id, j) => {
            const p = paths[id], u = ((t * 0.22 + j * 0.37) % 1), i = Math.max(0, Math.min(p.length - 1, Math.floor(u * (p.length - 1)))), q = p[i];
            if (!q) return;
            const r = 7 * k * (1 - u * 0.5);
            const gg = x.createRadialGradient(q[0], q[1], 0, q[0], q[1], r); gg.addColorStop(0, 'rgba(255,240,200,0.9)'); gg.addColorStop(1, 'rgba(255,200,90,0)');
            x.fillStyle = gg; x.beginPath(); x.arc(q[0], q[1], r, 0, TAU); x.fill();
        });
        /* twinkling sparks */
        sparks.forEach(s => {
            const a = Math.max(0, Math.sin(t * s.sp + s.ph)); if (a < 0.05) return;
            x.fillStyle = s.blue ? `rgba(160,220,255,${a * 0.9})` : `rgba(255,236,180,${a})`;
            const l = s.r * (1 + a) * k; x.fillRect(s.x - l, s.y - 0.5 * k, l * 2, 1 * k); x.fillRect(s.x - 0.5 * k, s.y - l, 1 * k, l * 2);
        });
        x.globalCompositeOperation = 'source-over';
    }

    /* ---------- mount ---------- */
    const CACHE = {};
    function render(host, o) {
        o = o || {};
        const people = (o.people || []).filter(p => p && p.id);
        const w = Math.max(280, Math.round(host.clientWidth || 360)), h = Math.round(w * 1.78);
        const L = layout(people, w, h);
        const key = w + '|' + people.map(p => p.id + p.rel).join(',');
        const dpr = Math.min(2, W.devicePixelRatio || 1);
        let entry = CACHE[key];
        if (!entry) {
            const still = D.createElement('canvas'); still.width = Math.round(w * dpr); still.height = Math.round(h * dpr);
            const sx = still.getContext('2d'); sx.scale(dpr, dpr);
            const paths = paintStatic(still, w, h, L, hash(key) ^ 0x51ed);
            const R = rng(hash(key) + 7), sparks = [];
            for (let i = 0; i < 70; i++) { const a = R() * TAU, r = Math.sqrt(R()) * L.G.disc.r; sparks.push({ x: L.G.disc.x + Math.cos(a) * r, y: L.G.disc.y + Math.sin(a) * r * 1.05, r: 1.5 + R() * 3, sp: 0.6 + R() * 1.8, ph: R() * TAU, blue: R() < 0.3 }); }
            entry = CACHE[key] = { still, paths, sparks };
            Object.keys(CACHE).forEach(k2 => { if (k2 !== key && Object.keys(CACHE).length > 3) delete CACHE[k2]; });
        }
        host.style.height = h + 'px';
        const old = host.__tolArt; if (old) old.stop();
        host.innerHTML = '';
        const cv = D.createElement('canvas'); cv.className = 'tol-cv'; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.width = w + 'px'; cv.style.height = h + 'px'; cv.setAttribute('aria-hidden', 'true');
        host.appendChild(cv);
        const x = cv.getContext('2d'); x.scale(dpr, dpr);
        /* people: glass medallions on the branch ends */
        const nodes = L.nodes.map(n => ({ x: n.x, y: n.y, p: n.p, size: L.G.size })).concat([{ me: true, x: L.G.me.x, y: L.G.me.y, size: L.G.meSize }]);
        nodes.forEach(n => {
            const b = D.createElement(n.me ? 'div' : 'button');
            if (!n.me) { b.type = 'button'; b.setAttribute('data-tol', 'person'); b.setAttribute('data-id', n.p.id); b.setAttribute('aria-label', n.p.label || n.p.name); }
            b.className = 'tol-med' + (n.me ? ' tol-me' : '') + (n.p && n.p.died ? ' tol-gone' : '');
            b.style.left = n.x + 'px'; b.style.top = n.y + 'px'; b.style.setProperty('--s', n.size + 'px');
            const img = n.me ? o.me && o.me.img : n.p.img, name = n.me ? (o.me && o.me.label) || '' : n.p.name;
            b.innerHTML = '<span class="tol-orb">' + (img ? '<img src="' + String(img).replace(/"/g, '&quot;') + '" alt="" loading="lazy" referrerpolicy="no-referrer">' : '<b>' + esc(initials(n.me ? (o.me && o.me.name) || name : name)) + '</b>') + (n.p && n.p.keeper ? '<i class="tol-shield"></i>' : '') + '</span>' +
                '<span class="tol-nm">' + esc(String(name).split(' ')[0]) + '</span>' + (n.p && n.p.sub ? '<small class="tol-rl">' + esc(n.p.sub) + '</small>' : '');
            host.appendChild(b);
        });
        /* animation */
        const reduced = W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches;
        let raf = 0, last = 0, alive = true; const t0 = performance.now();
        const tick = now => {
            if (!alive) return;
            if (!host.isConnected) { alive = false; return; }
            raf = W.requestAnimationFrame(tick);
            if (D.hidden || now - last < 33) return; last = now;
            frame(x, w, h, L, entry.still, entry.paths, entry.sparks, (now - t0) / 1000);
        };
        frame(x, w, h, L, entry.still, entry.paths, entry.sparks, 1.2);
        if (!reduced) raf = W.requestAnimationFrame(tick);
        host.__tolArt = { stop() { alive = false; W.cancelAnimationFrame(raf); } };
        return L;
    }
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    const initials = n => String(n || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0] || '').join('').toUpperCase() || '?';

    W.LowiTreeArt = { render, layout, GEN };
})(typeof window !== 'undefined' ? window : null, typeof document !== 'undefined' ? document : null);
