/* LOWiSPIKE stone-carve: letters carved into his trees (15 Dec 2026, Emmanuel: "the letter stone ... It's not fixed to the world, so
   it's very irritating ... when you move the screen, it moves around. So I would say have it engraved on one of those trees ... So the
   trees are like paper for that world ... just remove the stone ... Because the trees is fixed and doesn't move").

   Before (9 Dec): a standing script stone and lying letter stones, drawn as pictures over his home; they slid over it whenever the eye
   moved. Now nothing stands over his home: the carvings are cut into the bark of his picture itself (home-front.webp, the one texture
   Home and the ride both draw), so they sit exactly as still as the trunk, from every eye.
   - PAGES: the bark that can hold carvings, in degrees of his picture: the middle (lon, lat), w across the trunk, h along it, lean (the
     trunk's tilt: + = its top to the right). 'door' is the right leg of the arch, in view at Home: his alien script (a tap opens
     Letters) and under it the new letters. The others are the trees a kept letter can be carved into (tree: the TREES id it belongs to).
   - TREES: the roots of his trunks in Home's ground metres (home3d.py TRUNKS); the server keeps a kept letter's place as one of these
     spots in x, z (pack / unpack), as it did for the stones, so nothing changes on the server. pageAt(x, z): the bark of that place.
   - layout(): what fits on a bark, top to bottom; carve(): pure pixels: his bark, a mask (alpha: the cut, green: how much it glows,
     blue: her colour instead of the veins' cyan), out comes the same bark with grooves cut in: shade in the groove and around it, a lit
     lower edge, a glow in its heart.
   Pure (tests/stone-carve.test.cjs); stone-letters.js draws the masks and puts the result into the texture. */
(function (root) {
    'use strict';
    const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
    /* his picture (home-stream.js PANO): the band it covers (degrees) and its pixels per degree */
    const BAND = [-80, 80, -62, 56], PPD = 24, SIZE = [3840, 2832];
    /* the trunks his home was built from (home3d.py TRUNKS: x, y ahead, base radius); a tree's spot is at its root, on the stream's side */
    const TRUNKS = [[-6.6, 26.0, 1.35], [6.9, 27.0, 1.4], [-4.9, 34.4, 1.45], [4.9, 34.4, 1.45], [-6.8, 10.5, 1.3], [7.3, 12.0, 1.3], [-7.0, 3.0, 1.5], [6.7, -4.8, 1.35]];
    const TREES = TRUNKS.map(([x, y, r], i) => { const s = x < 0 ? 1 : -1; return { id: 't' + i, x: +(x + s * (r + 0.55)).toFixed(2), z: +(-y + 0.7).toFixed(2), side: x < 0 ? 'left' : 'right' }; });
    /* the k-th letter at a tree: a spot round its root, never on top of another (the server keeps it; the bark shows the order) */
    function spotAt(tree, k) {
        const t = typeof tree === 'string' ? TREES.find(q => q.id === tree) : tree; if (!t) return null;
        k = Math.max(0, k | 0); if (!k) return { x: t.x, z: t.z };
        const a = (k * 2.4) % 6.283, r = 0.65 + 0.25 * Math.floor((k - 1) / 5), s = t.side === 'left' ? 1 : -1;
        return { x: +(t.x + s * Math.abs(Math.cos(a)) * r).toFixed(2), z: +(t.z + Math.sin(a) * r).toFixed(2) };
    }
    /* the tree a spot is at */
    function treeOf(x, z) { let best = null, bd = 1e9; for (const t of TREES) { const d = Math.hypot(t.x - x, t.z - z); if (d < bd) { bd = d; best = t; } } return bd < 2.5 ? best : null; }
    /* the server keeps a place in x, z within ±15 m (stone_letters_spot); the trees stand up to 34 m ahead. A place at a tree is stored
       packed: |x| from 11 up marks it (a ground tap from before never lay that far out), z at 0.42 scale. unpack reads both. */
    const pack = p => ({ x: +((p.x < 0 ? -1 : 1) * (11 + Math.min(6, Math.abs(p.x)) * 0.6)).toFixed(3), z: +Math.max(-15, Math.min(15, p.z * 0.42)).toFixed(3) });
    const unpack = (x, z) => { x = +x; z = +z; if (!isFinite(x) || !isFinite(z)) return null; if (Math.abs(x) < 11) return { x, z }; return { x: +((x < 0 ? -1 : 1) * (Math.abs(x) - 11) / 0.6).toFixed(2), z: +(z / 0.42).toFixed(2) }; };

    /* the bark (picked by eye from his picture: straight, dark, scaled, in front of no sky). 'door' is the right leg of the arch: the
       script and the new letters. A tree's kept letters go to its own bark; the far trees of the arch share the near legs' bark. */
    const PAGES = [
        { id: 'door', tree: 't1', lon: 9.75, lat: 12.6, w: 2.3, h: 8.2, lean: -6 },
        { id: 'arch', tree: 't0', lon: -9.8, lat: 12.6, w: 2.8, h: 8.4, lean: 7 },
        { id: 'left', tree: 't4', lon: -26.4, lat: 15.6, w: 4.4, h: 10.5, lean: 15 },
        { id: 'right', tree: 't5', lon: 24.6, lat: 18, w: 3.4, h: 11, lean: -2 },
        { id: 'far-left', tree: 't6', lon: -58, lat: 23, w: 6.5, h: 14, lean: 6 },
        { id: 'far-right', tree: 't7', lon: 41.6, lat: 22, w: 4.4, h: 14, lean: -3 }
    ];
    const TREE_PAGE = { t0: 'arch', t2: 'arch', t1: 'door', t3: 'door', t4: 'left', t5: 'right', t6: 'far-left', t7: 'far-right' };
    const page = id => PAGES.find(p => p.id === id) || null;
    const pageOfTree = id => page(TREE_PAGE[id] || '');
    /* a stored place: its tree's bark; an old place on the ground (from the stones' first days): the bark nearest in its direction */
    function pageAt(x, z) {
        const u = unpack(x, z); if (!u) return 'door';
        const t = treeOf(u.x, u.z); if (t) return TREE_PAGE[t.id];
        const lon = Math.atan2(u.x, -u.z) * 180 / Math.PI; let best = 'door', bd = 1e9;
        for (const p of PAGES) { const d = Math.abs(p.lon - lon); if (d < bd) { bd = d; best = p.id; } }
        return best;
    }
    /* a bark in his picture's pixels: the box that holds it (x0, y0, pw, ph) and its middle in that box (cx, cy) */
    function pageBox(p) {
        const X = (p.lon - BAND[0]) * PPD, Y = (BAND[3] - p.lat) * PPD, a = p.lean * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
        const hw = p.w * PPD / 2, hh = p.h * PPD / 2, ex = Math.abs(hw * c) + Math.abs(hh * s) + 8, ey = Math.abs(hw * s) + Math.abs(hh * c) + 8;
        const x0 = Math.max(0, Math.floor(X - ex)), y0 = Math.max(0, Math.floor(Y - ey)), x1 = Math.min(SIZE[0], Math.ceil(X + ex)), y1 = Math.min(SIZE[1], Math.ceil(Y + ey));
        return { x0, y0, pw: x1 - x0, ph: y1 - y0, cx: X - x0, cy: Y - y0 };
    }
    /* what fits on a bark, top to bottom (pixels, from the top left of the bark, y down along the trunk): the script, then letters of up
       to 3 lines of handwriting; what does not fit is left off (the Letters page still has it); 'wish': see below */
    function layout(p, kinds) {
        const W = p.w * PPD, H = p.h * PPD, pad = Math.round(W * 0.1), iw = W - 2 * pad, out = [];
        const fs = Math.round(clamp(W / 4.4, 10, 22)), lh = Math.round(fs * 1.04), chars = Math.max(6, Math.floor(iw / (fs * 0.4)));
        let y = pad;
        for (const k of kinds || []) {
            if (k === 'script') {
                const cols = W < 70 ? 2 : 3, h = Math.round(Math.min(iw / cols * 1.25 * 4, H * 0.42));
                if (y + h > H - pad) break; out.push({ kind: k, x: pad, y, w: iw, h, cols, rows: 4, lw: +Math.max(1.6, W / 26).toFixed(1) }); y += h + Math.round(fs * 0.7);
            } else if (k === 'wish') {
                /* 15 Dec 2026: a wish (the birthday wish, stone-letters.js) is cut along the trunk, big: it takes up to 80% of the bark and
                   is left off when less than a third of the bark is free */
                const h = Math.round(Math.min(H * 0.8, H - pad - y));
                if (h < H * 0.33) continue; out.push({ kind: k, x: pad, y, w: iw, h }); y += h + Math.round(fs * 0.7);
            } else {
                const h = lh * 3;
                if (y + h > H - pad) break; out.push({ kind: k, x: pad, y, w: iw, h, fs, lh, chars, n: 3 }); y += h + Math.round(fs * 0.55);
            }
        }
        return out;
    }
    /* where a carving is in his picture (degrees): its middle and its size */
    function spotOf(p, r) {
        const W = p.w * PPD, H = p.h * PPD, u = r.x + r.w / 2 - W / 2, v = r.y + r.h / 2 - H / 2, a = p.lean * Math.PI / 180;
        const dx = u * Math.cos(a) - v * Math.sin(a), dy = u * Math.sin(a) + v * Math.cos(a);
        return { lon: +(p.lon + dx / PPD).toFixed(3), lat: +(p.lat - dy / PPD).toFixed(3), w: +(r.w / PPD).toFixed(3), h: +(r.h / PPD).toFixed(3) };
    }

    /* ---------- the alien script: glyphs of strokes, each in a 1 x 1 cell (y down) ---------- */
    const seedOf = str => { let h = 2166136261; for (const ch of String(str || '')) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) % 100000; };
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
    /* draw glyphs in columns into a 2D context (x, y, w, h: the face), in one colour (white unless given) */
    function drawScript(ctx, seed, x0, y0, w, h, cols, rows, lw, col) {
        const gs = glyphs(seed, cols * rows), cw = w / cols, ch = h / rows;
        ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = lw; ctx.strokeStyle = col || '#fff'; ctx.fillStyle = col || '#fff';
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

    /* ---------- cutting it into the bark ---------- */
    /* a box blur (r pixels), twice: soft enough for a groove's shade and a glow */
    function blur(src, w, h, r) {
        const a = Float32Array.from(src), b = new Float32Array(src.length);
        const pass = (from, to, horiz) => {
            const n = horiz ? w : h, m = horiz ? h : w, k = 1 / (2 * r + 1);
            for (let j = 0; j < m; j++) {
                const at = i => from[horiz ? j * w + clamp(i, 0, w - 1) : clamp(i, 0, h - 1) * w + j];
                let acc = 0; for (let i = -r; i <= r; i++) acc += at(i);
                for (let i = 0; i < n; i++) { to[horiz ? j * w + i : i * w + j] = acc * k; acc += at(i + r + 1) - at(i - r); }
            }
        };
        for (let t = 0; t < 2; t++) { pass(a, b, true); pass(b, a, false); }
        return a;
    }
    /* base: his bark (RGBA, sRGB); mask: the carving drawn in rgb(255, glow, her) on nothing (RGBA, straight alpha); o.vein, o.her: the
       glow colours (0..1). Returns new RGBA pixels: the bark with the carving cut in. */
    function carve(base, mask, w, h, o) {
        o = o || {}; const n = w * h, out = new Uint8ClampedArray(base), cut = new Float32Array(n), gl = new Float32Array(n), her = new Float32Array(n);
        const V = o.vein || [0.62, 0.9, 1], R = o.her || V;
        let any = false;
        for (let i = 0; i < n; i++) { const a = mask[i * 4 + 3] / 255; if (a > 0) any = true; cut[i] = a; gl[i] = a * mask[i * 4 + 1] / 255; her[i] = mask[i * 4 + 2] / 255; }
        if (!any) return out;
        const gh = new Float32Array(n); for (let i = 0; i < n; i++) gh[i] = gl[i] * her[i];
        const sc = blur(cut, w, h, 2), sg = blur(gl, w, h, 3), sh = blur(gh, w, h, 3);
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
            const i = y * w + x, c = cut[i], s = sc[i], g = gl[i], gs = sg[i];
            if (c < 0.004 && s < 0.004 && gs < 0.004) continue;
            /* the groove's walls, lit from above left: the upper left wall in shade, the lower right one catching the light */
            const ul = cut[(y > 0 && x > 0) ? i - w - 1 : i], dr = cut[(y < h - 1 && x < w - 1) ? i + w + 1 : i], e = dr - ul;
            const shade = (1 - 0.5 * s) * (1 - 0.4 * c) * (1 - 0.35 * Math.max(0, e)), lit = Math.max(0, -e) * 0.3;
            const eh = gh[i] * 0.95 + sh[i] * 0.5, ev = g * 0.95 + gs * 0.5 - eh;   /* her colour where it is hers, the veins' cyan elsewhere */
            for (let k = 0; k < 3; k++) out[i * 4 + k] = Math.round(base[i * 4 + k] * shade + 255 * (lit * [0.8, 0.88, 1][k] + V[k] * ev + R[k] * eh));
        }
        return out;
    }

    /* ---------- in the browser: a bark with its carvings ----------
       his bark's pixels for a page, read once from his picture (img: home-front.webp, whole) */
    function readBase(doc, p, img) {
        const b = pageBox(p), c = doc.createElement('canvas'); c.width = b.pw; c.height = b.ph;
        const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, b.x0, b.y0, b.pw, b.ph, 0, 0, b.pw, b.ph);
        const d = x.getImageData(0, 0, b.pw, b.ph); c.width = c.height = 1; return d;
    }
    /* the page as a canvas the size of pageBox: items [{ kind: 'script' | 'letter' | 'wish' (lines: [..]), seed, body, glow 0..1, her 0..1 }] top to bottom;
       o.base (readBase), o.lines(body, chars, n): the handwriting's lines, o.reveal(item): 0..1 how much is carved yet (it writes
       itself, line by line), o.her / o.vein: the glow colours. Returns { cv, fit: what fitted (layout) } */
    function drawPage(doc, p, items, o) {
        const b = pageBox(p), w = b.pw, h = b.ph, W = p.w * PPD, H = p.h * PPD, L = layout(p, items.map(i => i.kind));
        const m = doc.createElement('canvas'); m.width = w; m.height = h; const x = m.getContext('2d', { willReadFrequently: true });
        x.translate(b.cx, b.cy); x.rotate(p.lean * Math.PI / 180); x.translate(-W / 2, -H / 2);
        L.forEach((r, i) => {
            const it = items[i], rv = o.reveal ? clamp(+o.reveal(it) || 0, 0, 1) : 1; if (rv <= 0) return;
            const col = 'rgb(255,' + Math.round(255 * clamp(it.glow == null ? 0.7 : +it.glow, 0, 1)) + ',' + Math.round(255 * clamp(+it.her || 0, 0, 1)) + ')';
            x.save();
            if (r.kind === 'wish') {
                /* along the trunk, read from its foot to its top, up to 3 lines side by side, a small star at each end */
                const ls = (Array.isArray(it.lines) ? it.lines : [String(it.body || '')]).map(String).filter(Boolean).slice(0, 3), n = Math.max(1, ls.length), st = Math.min(r.w * 0.2, r.h * 0.06), len = r.h - st * 3.4;
                x.translate(r.x + r.w / 2, r.y + r.h / 2); x.rotate(-Math.PI / 2);
                x.beginPath(); x.rect(-r.h / 2 - 2, -r.w / 2 - 4, (r.h + 4) * rv, r.w + 8); x.clip();
                let fs = r.w / n / 1.02; x.font = '600 ' + fs + 'px LowiHand, Caveat, cursive';
                const wide = Math.max(1, ...ls.map(q => x.measureText(q).width)); if (wide > len) fs *= len / wide;
                x.fillStyle = col; x.font = '600 ' + fs.toFixed(1) + 'px LowiHand, Caveat, cursive'; x.textAlign = 'center'; x.textBaseline = 'middle';
                const lh = r.w / n; ls.forEach((q, j) => x.fillText(q, 0, (j - (n - 1) / 2) * lh));
                for (const sx of [-1, 1]) { x.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? st * 0.45 : st; x[k ? 'lineTo' : 'moveTo'](sx * (r.h / 2 - st * 1.2) + Math.cos(a) * rr, Math.sin(a) * rr); } x.closePath(); x.fill(); }
            }
            else if (r.kind === 'script') { x.beginPath(); x.rect(r.x - 4, r.y - 4, r.w + 8, (r.h + 8) * rv); x.clip(); drawScript(x, it.seed | 0, r.x, r.y, r.w, r.h, r.cols, r.rows, r.lw, col); }
            else {
                const ls = o.lines ? o.lines(String(it.body || ''), r.chars, r.n) : [String(it.body || '')];
                x.fillStyle = col; x.font = '600 ' + r.fs + 'px LowiHand, Caveat, cursive'; x.textAlign = 'center'; x.textBaseline = 'middle';
                ls.forEach((s, j) => { const f = clamp(rv * ls.length - j, 0, 1); if (f <= 0) return; x.save(); x.beginPath(); x.rect(r.x - 2, r.y + j * r.lh, (r.w + 4) * f, r.lh); x.clip(); x.fillText(s, r.x + r.w / 2, r.y + (j + 0.5) * r.lh, r.w); x.restore(); });
            }
            x.restore();
        });
        const px = carve(o.base.data, x.getImageData(0, 0, w, h).data, w, h, { her: o.her, vein: o.vein });
        m.width = m.height = 1;
        const out = doc.createElement('canvas'); out.width = w; out.height = h; out.getContext('2d').putImageData(new ImageData(px, w, h), 0, 0);
        return { cv: out, fit: L };
    }

    const core = { BAND, PPD, SIZE, TREES, TRUNKS, PAGES, TREE_PAGE, page, pageOfTree, pageAt, pageBox, layout, spotOf, spotAt, treeOf, pack, unpack, seedOf, glyphs, drawScript, blur, carve, readBase, drawPage };
    if (typeof module === 'object' && module.exports) module.exports = core;
    else root.LowiStoneCarve = core;
})(typeof window !== 'undefined' ? window : globalThis);
