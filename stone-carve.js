/* LOWiSPIKE stone-carve (9 Dec 2026, Emmanuel: "in my cave, I can see a fucking mail stone ... I told you that I don't want anything
   in the world that doesn't look like it belongs to the world ... You can have a scripture looking like stone that fits the world
   design, you know, like made with Blender, next to, like somewhere next to the trees ... when you're looking at the companion, you
   can kind of see that is that like an alien scripture ... And if someone else sends a letter ... I can then pick which tree that I'm
   gonna put it next to or beneath ... those stones can be in different material colors of that world").

   The stones of her cave, modelled and lit like the rest of his home (tools/home3d: dark wet rock, cool light from the galaxy above,
   a cyan rim from the veins, glowing carvings), drawn once into a picture by a small software renderer (no second WebGL context):
   - a height field (a standing monolith, or a lying pebble for a letter), its edge and its grain from seeded noise, chipped faces;
   - carvings cut into it (a mask: the alien script of the Letters stone, or a letter's own handwriting), with grooves, shade and a glow;
   - lit per pixel: a key light from above, the sky's blue from above and the dark from below, a cyan rim from behind, a wet highlight,
     contact shade at its foot; four materials of his world: basalt (his wet stones), moonstone, ember rock (glowing cracks), moss stone.
   TREES: the roots of his trunks (home3d.py TRUNKS, in Home's ground metres: x right, z ahead negative), where stones may stand.
   Pure (tested in tests/stone-carve.test.cjs); stone-letters.js draws the masks and puts the pictures in her cave and in the ride. */
(function (root) {
    'use strict';
    const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
    const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    /* the trunks his home was built from (home3d.py TRUNKS: x, y ahead, base radius); a stone stands at a root, on the stream's side */
    const TRUNKS = [[-6.6, 26.0, 1.35], [6.9, 27.0, 1.4], [-4.9, 34.4, 1.45], [4.9, 34.4, 1.45], [-6.8, 10.5, 1.3], [7.3, 12.0, 1.3], [-7.0, 3.0, 1.5], [6.7, -4.8, 1.35]];
    const TREES = TRUNKS.map(([x, y, r], i) => { const s = x < 0 ? 1 : -1; return { id: 't' + i, x: +(x + s * (r + 0.55)).toFixed(2), z: +(-y + 0.7).toFixed(2), side: x < 0 ? 'left' : 'right' }; });
    /* the k-th stone at a tree: round its root, never on top of another */
    function spotAt(tree, k) {
        const t = typeof tree === 'string' ? TREES.find(q => q.id === tree) : tree; if (!t) return null;
        k = Math.max(0, k | 0); if (!k) return { x: t.x, z: t.z };
        const a = (k * 2.4) % 6.283, r = 0.65 + 0.25 * Math.floor((k - 1) / 5), s = t.side === 'left' ? 1 : -1;
        return { x: +(t.x + s * Math.abs(Math.cos(a)) * r).toFixed(2), z: +(t.z + Math.sin(a) * r).toFixed(2) };
    }
    /* the script stone (9 Dec 2026, Emmanuel: "you can kind of see that alien scripture"): on the left bank in front of the near left
       trunks, beside her in the portrait view of Home, not at a far tree where it was a speck; new letter stones lie in front of it */
    const MAIL = { x: -2.3, z: -12, h: 1.9 };
    function mailSpot(k) { k = Math.max(0, k | 0); if (!k) return { x: MAIL.x, z: MAIL.z }; const i = k - 1; return { x: +(MAIL.x + 0.5 + 0.32 * (i % 3)).toFixed(2), z: +(MAIL.z + 0.45 + 0.4 * Math.floor(i / 3)).toFixed(2) }; }
    /* the tree a spot is at (for a stone that has a place already) */
    function treeOf(x, z) { let best = null, bd = 1e9; for (const t of TREES) { const d = Math.hypot(t.x - x, t.z - z); if (d < bd) { bd = d; best = t; } } return bd < 2.5 ? best : null; }

    /* the server keeps a stone's place in x, z within ±15 m (stone_letters_spot); the trees stand up to 34 m ahead. A place at a tree is
       stored packed: |x| from 11 up marks it (a ground tap from before never lay that far out), z at 0.42 scale. unpack reads both. */
    const pack = p => ({ x: +((p.x < 0 ? -1 : 1) * (11 + Math.min(6, Math.abs(p.x)) * 0.6)).toFixed(3), z: +Math.max(-15, Math.min(15, p.z * 0.42)).toFixed(3) });
    const unpack = (x, z) => { x = +x; z = +z; if (!isFinite(x) || !isFinite(z)) return null; if (Math.abs(x) < 11) return { x, z }; return { x: +((x < 0 ? -1 : 1) * (Math.abs(x) - 11) / 0.6).toFixed(2), z: +(z / 0.42).toFixed(2) }; };

    /* ---------- noise ---------- */
    function hash2(x, y, s) { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
    function vnoise(x, y, s) {
        const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
        const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s), c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s);
        return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
    }
    const fbm = (x, y, s) => vnoise(x, y, s) * 0.55 + vnoise(x * 2.03, y * 2.03, s + 7) * 0.28 + vnoise(x * 4.1, y * 4.1, s + 13) * 0.17;
    const seedOf = str => { let h = 2166136261; for (const ch of String(str || '')) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) % 100000; };

    /* ---------- the materials of his world (linear light) ---------- */
    const MATS = {
        basalt: { alb: [0.05, 0.058, 0.08], spec: 0.75, shin: 46, glow: [0.35, 0.92, 1] },
        moon: { alb: [0.2, 0.23, 0.32], spec: 0.5, shin: 22, glow: [0.62, 0.52, 1], sheen: true },
        ember: { alb: [0.035, 0.028, 0.03], spec: 0.5, shin: 34, glow: [1, 0.42, 0.12], cracks: true },
        moss: { alb: [0.045, 0.05, 0.05], spec: 0.35, shin: 16, glow: [0.5, 1, 0.55], moss: true }
    };
    const MAT_IDS = Object.keys(MATS);
    /* a letter stone's material: its own, from its id (the same everywhere) */
    const matOf = id => MAT_IDS[seedOf(id) % MAT_IDS.length];

    /* ---------- the alien script: glyphs of strokes, each in a 1 x 1 cell (y down) ---------- */
    function glyphs(seed, n) {
        const out = [], r = (() => { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let x = Math.imul(s ^ (s >>> 15), 1 | s); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; })();
        for (let i = 0; i < n; i++) {
            const g = [], k = 2 + Math.floor(r() * 3);
            for (let j = 0; j < k; j++) {
                const t = Math.floor(r() * 6), x = 0.2 + r() * 0.6;
                if (t === 0) g.push({ t: 'line', p: [[x, 0.08], [x + (r() - 0.5) * 0.2, 0.92]] });
                else if (t === 1) g.push({ t: 'arc', c: [0.5, 0.2 + r() * 0.6], r: 0.18 + r() * 0.16, a0: r() * 3.14, a1: 0 });
                else if (t === 2) g.push({ t: 'dot', c: [x, 0.15 + r() * 0.7] });
                else if (t === 3) { const y = 0.2 + r() * 0.6; g.push({ t: 'line', p: [[0.15, y], [0.85, y + (r() - 0.5) * 0.15]] }); }
                else if (t === 4) { const y = 0.25 + r() * 0.5; g.push({ t: 'line', p: [[0.18, y + 0.2], [0.5, y - 0.15], [0.82, y + 0.2]] }); }
                else g.push({ t: 'ring', c: [0.5, 0.25 + r() * 0.5], r: 0.12 + r() * 0.08 });
            }
            for (const q of g) if (q.t === 'arc') q.a1 = q.a0 + 2.8;
            out.push(g);
        }
        return out;
    }
    /* draw glyphs in columns into a 2D context (x, y, w, h: the face), in white */
    function drawScript(ctx, seed, x0, y0, w, h, cols, rows, lw) {
        const gs = glyphs(seed, cols * rows), cw = w / cols, ch = h / rows;
        ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = lw; ctx.strokeStyle = '#fff'; ctx.fillStyle = '#fff';
        gs.forEach((g, i) => {
            const cx = x0 + (i % cols) * cw + cw * 0.12, cy = y0 + Math.floor(i / cols) * ch + ch * 0.08, sw = cw * 0.76, sh = ch * 0.84, P = p => [cx + p[0] * sw, cy + p[1] * sh];
            for (const s of g) {
                ctx.beginPath();
                if (s.t === 'line') { s.p.forEach((p, k) => { const q = P(p); if (k) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }); ctx.stroke(); }
                else if (s.t === 'arc') { const q = P(s.c); ctx.arc(q[0], q[1], s.r * sw, s.a0, s.a1); ctx.stroke(); }
                else if (s.t === 'ring') { const q = P(s.c); ctx.arc(q[0], q[1], s.r * sw, 0, 6.283); ctx.stroke(); }
                else { const q = P(s.c); ctx.arc(q[0], q[1], lw * 0.9, 0, 6.283); ctx.fill(); }
            }
        });
    }

    /* ---------- the renderer ----------
       o: { w, h (pixels), shape: 'tall' | 'flat', seed, mat (a MATS id), cut (Float32Array w*h, 0..1: the carving, sharp), soft (the
       same, blurred: its groove and glow), glow (0..1: how much the carving glows; a new letter glows more) }
       Returns Uint8ClampedArray w*h*4 (sRGB, straight alpha). */
    function carve(o) {
        const w = o.w | 0, h = o.h | 0, out = new Uint8ClampedArray(w * h * 4), M = MATS[o.mat] || MATS.basalt, s = (o.seed | 0) % 9973, tall = o.shape !== 'flat';
        const cut = o.cut || null, soft = o.soft || null, gk = o.glow == null ? 0.7 : +o.glow;
        const Z = new Float32Array(w * h), IN = new Float32Array(w * h), U = new Float32Array(w * h), V = new Float32Array(w * h);
        const cx = w / 2, base = tall ? h * 0.92 : h * 0.8, top = tall ? h * 0.05 : h * 0.14, half = tall ? w * 0.4 : w * 0.47;
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
            const i = y * w + x, u = (x - cx) / half, v = (base - y) / (base - top);   /* v: 0 at its foot, 1 at its top */
            let edge;
            if (tall) {
                const hw = (1 - 0.16 * v) * (0.92 + 0.12 * (vnoise(v * 3.2, 0.5, s) - 0.5)) + 0.05 * (fbm(v * 9, u > 0 ? 3 : 7, s) - 0.5);
                const vt = 1 - 0.1 * u + 0.05 * (vnoise(u * 3, 2, s + 3) - 0.5);
                const a = Math.abs(u) / hw, b = v > 0.5 ? (v - 0.5) / (vt - 0.5) : 0;
                edge = 1 - Math.pow(Math.pow(a, 3.2) + Math.pow(Math.max(0, b), 3.2), 1 / 3.2);
                if (v < 0) edge = Math.min(edge, 1 + v * 30);
                const fr = Math.sqrt(Math.max(0, 1 - a * a)), tp = Math.sqrt(Math.max(0, 1 - Math.max(0, b) * Math.max(0, b)));
                Z[i] = (Math.pow(fr, 0.55) * Math.pow(tp, 0.5) * 0.42 + Math.abs(fbm(u * 2.2, v * 2.6, s + 5) - 0.5) * 0.12 + fbm(u * 14, v * 16, s + 9) * 0.018) * half;
            } else {
                const ry = 1 + 0.06 * (vnoise(u * 2.5, 1, s) - 0.5), dy = (v - 0.5) / 0.5 / ry, r = Math.hypot(u * (1 + 0.05 * (vnoise(v * 3, 4, s + 2) - 0.5)), dy);
                edge = 1 - r + 0.04 * (fbm(Math.atan2(dy, u) * 2, 1, s + 4) - 0.5);
                Z[i] = (Math.pow(Math.max(0, 1 - r * r), 0.5) * 0.3 + Math.abs(fbm(u * 2, v * 2, s + 5) - 0.5) * 0.06 + fbm(u * 15, v * 15, s + 9) * 0.012) * half;
            }
            if (cut) Z[i] -= ((soft ? soft[i] * 0.6 : 0) + cut[i] * 0.4) * half * 0.035;
            IN[i] = clamp(edge * half * 0.9, 0, 1); U[i] = u; V[i] = v;
        }
        /* light (view along -z; x right, y up): a key from above left, the sky above and the dark below, a cyan rim from behind */
        const L = [-0.45, 0.62, 0.64], Ln = Math.hypot(L[0], L[1], L[2]); L[0] /= Ln; L[1] /= Ln; L[2] /= Ln;
        const Hh = [L[0], L[1], L[2] + 1], Hn = Math.hypot(Hh[0], Hh[1], Hh[2]); Hh[0] /= Hn; Hh[1] /= Hn; Hh[2] /= Hn;
        const KEY = [0.95, 0.97, 1.1], SKY = [0.09, 0.11, 0.22], GND = [0.012, 0.012, 0.02], RIM = [0.35, 0.85, 1], enc = c => { c = clamp(c, 0, 1); return Math.round(255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055)); };
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
            const i = y * w + x, o4 = i * 4, a = IN[i];
            if (a <= 0) {
                /* its shadow on the ground, under its foot */
                const sy = (y - base) / (h * 0.06), sx = (x - cx) / (half * 1.25), d = sx * sx + sy * sy * (sy < 0 ? 6 : 1);
                const k = d < 1 ? (1 - d) * 0.55 : 0; out[o4] = 2; out[o4 + 1] = 3; out[o4 + 2] = 8; out[o4 + 3] = Math.round(k * 255); continue;
            }
            const zl = Z[i - (x > 0 ? 1 : 0)], zr = Z[i + (x < w - 1 ? 1 : 0)], zu = Z[i - (y > 0 ? w : 0)], zd = Z[i + (y < h - 1 ? w : 0)];
            let nx = (zl - zr) * 0.5, ny = (zd - zu) * 0.5, nz = 1;   /* the picture's y runs down: up is -y */
            const nn = Math.hypot(nx, ny, nz); nx /= nn; ny /= nn; nz /= nn;
            const u = U[i], v = V[i], c0 = cut ? cut[i] : 0, c1 = soft ? soft[i] : 0;
            let alb = M.alb.slice(), spec = M.spec, emis = [0, 0, 0];
            const speck = vnoise(u * 40, v * 46, s + 21), grain = fbm(u * 6, v * 7, s + 17);
            for (let k = 0; k < 3; k++) alb[k] *= 0.7 + 0.55 * grain + (speck > 0.86 ? 0.5 : 0);
            if (M.sheen) { const ir = fbm(u * 3 + 1, v * 3, s + 30); for (let k = 0; k < 3; k++) emis[k] += [0.3, 0.42, 0.85][k] * sstep(0.5, 0.75, ir) * (0.25 + 0.6 * Math.max(0, ny)) * 0.22; }
            if (M.cracks) { const n = fbm(u * 3.4, v * 4, s + 40), cr = 1 - sstep(0, 0.02, Math.abs(n - 0.5)); for (let k = 0; k < 3; k++) emis[k] += M.glow[k] * cr * 0.9; }
            if (M.moss) { const m = sstep(0.46, 0.6, fbm(u * 2.2, v * 2.4, s + 50) + Math.max(0, ny) * 0.35 - (1 - v) * 0.15) * (0.6 + 0.4 * vnoise(u * 50, v * 50, s + 51)); for (let k = 0; k < 3; k++) alb[k] = alb[k] * (1 - m) + [0.05, 0.13, 0.03][k] * m * (0.6 + 0.8 * vnoise(u * 30, v * 34, s + 52)); spec *= 1 - m * 0.9; }
            /* the carving: darker in its groove, a glow in its heart */
            const ao = (1 - 0.55 * c1) * (0.55 + 0.45 * sstep(0, 0.18, v)) * (tall ? 1 : 0.85 + 0.15 * sstep(0, 0.4, v));
            for (let k = 0; k < 3; k++) emis[k] += M.glow[k] * (c0 * 1.25 + c1 * 0.32) * gk;
            const dif = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]), hemi = 0.5 + 0.5 * ny, sp = Math.pow(Math.max(0, nx * Hh[0] + ny * Hh[1] + nz * Hh[2]), M.shin) * spec * (1 - c1 * 0.8);
            const rim = Math.pow(1 - nz, 2.2) * Math.max(0, nx * 0.75 + ny * 0.4) * 1.3;
            for (let k = 0; k < 3; k++) {
                const c = alb[k] * (KEY[k] * dif * 0.62 + SKY[k] * hemi * 1.6 + GND[k] * (1 - hemi)) * ao + KEY[k] * sp * 0.8 * ao + RIM[k] * rim * 0.32 + emis[k];
                out[o4 + k] = enc(c);
            }
            out[o4 + 3] = Math.round(a * 255);
        }
        return out;
    }
    /* a mask from a 2D canvas's alpha (0..1) */
    function maskOf(img) { const d = img.data, m = new Float32Array(d.length / 4); for (let i = 0; i < m.length; i++) m[i] = d[i * 4 + 3] / 255; return m; }

    const core = { TREES, TRUNKS, MAIL, mailSpot, spotAt, treeOf, pack, unpack, MATS, MAT_IDS, matOf, seedOf, glyphs, drawScript, carve, maskOf, vnoise, fbm };
    if (typeof module === 'object' && module.exports) module.exports = core;
    else root.LowiStoneCarve = core;
})(typeof window !== 'undefined' ? window : globalThis);
