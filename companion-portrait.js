/* LOWiSPIKE companion-portrait (9 Dec 2026, Emmanuel: "in the leaderboard, the companions still look like the old design ... check if
   everyone got a companion update with the new design. That's important, especially in the leaderboard.")
   One picture of the new body for every companion in a list: Ranking (rows, podium, your place, You vs them), the rank peek on her page,
   Community chat, Circle, the tutorial, the family tree, Move's finish card and every own-companion picture (cell-medusa.js plantHTML).
   - The body is the 3D cell jelly of Home (cell-jelly-3d.js). It is drawn ONCE per form and star sign into a small picture with the
     world's own renderer (no second WebGL context, no live 3D per row), then kept on this phone (localStorage, a few at most).
   - Before that picture exists (first seconds, or no 3D at all: reduced motion, no WebGL) the painted form of the same body stands in
     (cell-medusa.js art, turned to the sign's colour).
   - Other people: their shared look code (profiles.look, companion-core decode) carries their palette; its first colour names their
     star sign, the level on the board names the form. Someone who shares no look still gets a companion (calm default colours).
   14 Dec 2026: every companion her own (cell-jelly-3d.js look): the key of a picture is form:sign:look, where look is the visual-only
   look code (lookKey of the genome this phone shares as profiles.look, or of the shared look someone else published). The same person
   gets the same body on every phone and in every form; someone who shares no look gets the classic one.
   15 Dec 2026 (the owner: "why is it pink? And then someone else also has their version that's also pink"): someone without a known
   star sign is no longer drawn as a Pisces (that was the pink): their key says none and their body is a calm pearl
   (cell-jelly-3d.js palette). The painting that stands in before the 3D picture takes the sign's own colours (cell-medusa.js
   tintFilter), and the 3D picture is framed on her body, not on the soft lights round her.
   Pure helpers are tested in tests/companion-portrait.test.cjs. */
(function (root) {
    'use strict';
    /* the turn from the painting's teal to each sign's main colour (cell-jelly-3d.js HUE, the same numbers) */
    const HUE = { aries: -171, taurus: -35, gemini: -133, cancer: 37, leo: -141, virgo: -34, libra: 156, scorpio: 98, sagittarius: 76, capricorn: -17, aquarius: 15, pisces: 0 };
    /* the first palette colour of a look names the sign: herb-tamagotchi-core LOOKS (what the look code carries) and companion-birth-core SIGNS */
    const BY_A = {
        '#ffba70': 'aries', '#b8e78a': 'taurus', '#b7ecff': 'gemini', '#a8e8eb': 'cancer', '#ffde83': 'leo', '#9fe1b6': 'virgo', '#ffd1e5': 'libra', '#b1a7ff': 'scorpio', '#c4abff': 'sagittarius', '#94d7bf': 'capricorn', '#90e8ff': 'aquarius', '#80e5d8': 'pisces',
        '#ff7a63': 'aries', '#7fd6a3': 'taurus', '#ffe27a': 'gemini', '#b9d4ff': 'cancer', '#ffc24d': 'leo', '#9fd8b8': 'virgo', '#ffb3d1': 'libra', '#c86bff': 'scorpio', '#a98bff': 'sagittarius', '#8fc3b4': 'capricorn', '#5fd8ff': 'aquarius', '#7fe0e0': 'pisces'
    };
    const PW = 200, PH = 250;   /* the picture: 4:5 like his painted forms */
    function signOf(g) {
        if (!g) return '';
        const s = String(g.sign || '').toLowerCase(); if (HUE[s] != null) return s;
        return BY_A[String(g.a || '').toLowerCase()] || '';
    }
    function formFor(level) { const L = Math.max(1, Math.min(25, +level | 0 || 1)); return L >= 25 ? 5 : Math.floor(L / 5); }
    function formForStage(st) { const s = Math.max(0, Math.min(9, +st | 0)); return s === 9 ? 5 : Math.min(4, Math.floor(s / 2)); }
    /* the level wins (it is what the board shows next to the picture); else the shared stage; else the first form */
    function formOf(g, level) { const L = +level | 0; if (L > 0) return formFor(L); if (g && g.st != null && isFinite(+g.st)) return formForStage(g.st); return 0; }
    const LOOK_KEY = /^[0-9a-z]{1,4}\.[se]\.[vf]\.[nbs]\.[mwc]\.[0-4]$/;
    /* no known sign: none (a calm pearl body), never another sign's colours */
    function keyOf(form, sign, look) { const l = String(look || ''); return Math.max(0, Math.min(5, form | 0)) + ':' + (HUE[sign] != null ? sign : 'none') + (LOOK_KEY.test(l) ? ':' + l : ''); }
    /* the look part of a genome or shared look (the same as cell-jelly-3d.js lookKey, kept here so the pure core needs no 3D file) */
    function lookOf(g) {
        if (!g || typeof g !== 'object' || g.sd == null) return '';
        const el = ['fire', 'water', 'air', 'earth', 'spirit'].indexOf(g.el);
        return (Math.abs(+g.sd | 0) % 65536).toString(36) + '.' + (g.sh === 'edge' ? 'e' : 's') + '.' + (g.sy === 'free' ? 'f' : 'v') + '.' + ({ band: 'b', star: 's' }[g.pt] || 'n') + '.' + ({ wide: 'w', close: 'c' }[g.au] || 'm') + '.' + (el < 0 ? 4 : el);
    }
    function hueFor(sign) { const h = HUE[String(sign || '').toLowerCase()]; return typeof h === 'number' ? h : 0; }
    /* the most recent n keys stay (oldest go first) */
    function keep(order, k, n) { const o = (order || []).filter(x => x !== k); o.push(k); return o.slice(Math.max(0, o.length - n)); }
    /* fit a box (bw x bh around cx, cy) into the picture's 4:5 frame with a margin; returns the orthographic frame */
    function frame(box, pad) {
        const bw = Math.max(1e-3, box.max[0] - box.min[0]), bh = Math.max(1e-3, box.max[1] - box.min[1]), k = 1 + (pad == null ? 0.12 : pad);
        const cx = (box.max[0] + box.min[0]) / 2, cy = (box.max[1] + box.min[1]) / 2, asp = PW / PH;
        let h = bh * k, w = h * asp; if (bw * k > w) { w = bw * k; h = w / asp; }
        return { l: cx - w / 2, r: cx + w / 2, t: cy + h / 2, b: cy - h / 2 };
    }
    /* straight alpha from the renderer's premultiplied pixels, flipped (GL rows start at the bottom) */
    function unpremultiply(src, w, h) {
        const out = new Uint8ClampedArray(w * h * 4);
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
            const i = ((h - 1 - y) * w + x) * 4, o = (y * w + x) * 4, a = src[i + 3];
            if (!a) continue;
            const m = 255 / a; out[o] = src[i] * m; out[o + 1] = src[i + 1] * m; out[o + 2] = src[i + 2] * m; out[o + 3] = a;
        }
        return out;
    }
    /* 9 Dec 2026: her six forms (his "Cell Jellyfish Leveling Path"), the levels they come at, and one plain line on each (EN/DE/ES).
       The names are his painting's names in every language. 14 Dec 2026: the Puffcell egg is gone, she starts as the Jellybud, every
       form moved down one and Aurora Medusa is the new last form (cell-jelly-3d.js). */
    const FORM_LV = [1, 5, 10, 15, 20, 25];
    const FORM_NAME = ['Jellybud', 'Bloomedusa', 'Floramedusa', 'Celestial Bloom', 'Radiant Celestial Bloom', 'Aurora Medusa'];
    /* round 2, 15 Dec 2026: the same words as her card's line for each form (evo-card.js DESC, the one source; tests check they match) */
    const FORM_SAY = [
        ['A soft dome with a face and frills', 'Eine weiche Kuppel mit Gesicht und R\u00fcschen', 'Una c\u00fapula suave con cara y volantes'],
        ['A petal bell and long glowing arms', 'Eine Bl\u00fctenglocke und lange leuchtende Arme', 'Una campana de p\u00e9talos y largos brazos luminosos'],
        ['The bell opens into a flower', 'Die Glocke \u00f6ffnet sich zur Bl\u00fcte', 'La campana se abre en flor'],
        ['A flower planet trailing starlight', 'Ein Bl\u00fctenplanet mit Sternenlicht', 'Un planeta flor con estela de estrellas'],
        ['A crown of light', 'Eine Krone aus Licht', 'Una corona de luz'],
        ['Veils of northern light and a double crown', 'Schleier aus Nordlicht und eine doppelte Krone', 'Velos de aurora boreal y una doble corona']
    ];
    /* the six forms for the Look page: xpAt(level) = the XP a level starts at (world-home-core STAGES) */
    function forms(level, xp, xpAt, lang) {
        const li = ({ de: 1, es: 2 })[String(lang || 'en').slice(0, 2)] || 0, L = Math.max(1, +level | 0), cur = formFor(L), x = Math.max(0, +xp || 0);
        return FORM_LV.map((lv, i) => { const at = Math.max(0, +(xpAt ? xpAt(lv) : 0) || 0); return { i, lv, xp: at, name: FORM_NAME[i], trait: FORM_SAY[i][li], reached: L >= lv, current: i === cur, left: Math.max(0, Math.ceil(at - x)) }; });
    }
    /* round 2, 15 Dec 2026 (reduced motion showed a small painting, "not her"): where the world has no renderer of its own (reduced
       motion, Save-Data, Calm; never with no WebGL at all), her pictures are drawn with a renderer made for them alone and let go at once.
       o = { world() -> the world's renderer or null, make() -> a renderer, keys (the waiting list, taken from the front), draw(k, r) -> true
       when drawn, fail(k) }. Never while the world has its own; it stops as soon as the world has one; the renderer is always let go
       (dispose and forceContextLoss), also when a drawing throws. -> how many were drawn */
    function soloDraw(o) {
        if (!o || !o.keys || !o.keys.length || (o.world && o.world())) return 0;
        let r = null; try { r = o.make(); } catch (e) { r = null; } if (!r) return 0;
        let n = 0;
        try {
            while (o.keys.length && !(o.world && o.world())) {
                const k = o.keys.shift(); let ok = false;
                try { ok = !!o.draw(k, r); } catch (e) { ok = false; }
                if (ok) n++; else if (o.fail) o.fail(k);
            }
        } finally { try { r.dispose(); } catch (e) { } try { r.forceContextLoss(); } catch (e) { } }
        return n;
    }
    const core = { HUE, BY_A, PW, PH, signOf, formFor, formForStage, formOf, keyOf, lookOf, hueFor, keep, frame, unpremultiply, FORM_LV, FORM_NAME, FORM_SAY, forms, soloDraw };
    if (typeof module === 'object' && module.exports) { module.exports = core; return; }

    const W = window, D = document;
    if (W.LowiPortrait) return;
    const STORE = 'lowi.portrait.v1', MAX = 12;
    let sig = '';
    function signature() { if (sig) return sig; try { sig = W.LowiCellJelly && W.LowiCellJelly.make ? String(String(W.LowiCellJelly.make).length) : ''; } catch (e) { sig = ''; } return sig; }
    function load() { try { const s = JSON.parse(localStorage.getItem(STORE) || 'null'); if (s && s.v === 1 && s.k && Array.isArray(s.o)) return s; } catch (e) { } return { v: 1, sig: '', k: {}, o: [] }; }
    let store = load();
    function save() {
        for (let i = 0; i < 4; i++) {
            try { localStorage.setItem(STORE, JSON.stringify(store)); return; } catch (e) { const old = store.o.shift(); if (!old) return; delete store.k[old]; }
        }
    }
    function fresh() { const s = signature(); if (s && store.sig !== s) { store = { v: 1, sig: s, k: {}, o: [] }; save(); } }
    const mem = {}, big = {}, failed = new Set(), want = [];
    /* the 3D picture for a key, when it has been drawn (this session or before); big: twice as sharp where it was drawn this session (Home's still) */
    function snap(k) { fresh(); return mem[k] || store.k[k] || ''; }
    function snapBig(k) { return big[k] || snap(k); }
    function ask(k) { if (!failed.has(k) && want.indexOf(k) < 0) want.push(k); boot(); soon(); }
    /* the world draws no frames while another screen covers it (Community, her page): the pictures are drawn between timers then */
    let drainT = 0, waits = 0;
    function soon() { if (!drainT && want.length) drainT = setTimeout(drain, 250); }
    function drain() { drainT = 0; tick = 2; pump(); if (want.length) drainT = setTimeout(drain, 160); }
    const n1 = v => (+v).toFixed(1);
    let uid = 0;
    /* the inside of a picture: the 3D one, else his painting turned to the sign's colour */
    function inner(k, form, sign, id) {
        const s = snap(k);
        if (s) return '<image data-lp="' + k + '" href="' + s + '" x="0" y="0" width="' + PW + '" height="' + PH + '" preserveAspectRatio="xMidYMid meet"/>';
        ask(k);
        const CM = W.LowiCellMedusa, a = CM && CM.art ? CM.art(form) : null;
        if (!a) return '<ellipse cx="100" cy="110" rx="56" ry="54" fill="#cdb8ff" fill-opacity=".35" stroke="#fff" stroke-opacity=".5"/>';
        const fid = 'lp' + String(id || ++uid).replace(/[^A-Za-z0-9_-]/g, '') + 'h', sc = Math.min(PW * 0.9 / a[0], PH * 0.9 / a[1]), w = a[0] * sc, h = a[1] * sc;
        const flt = CM.tintFilter ? CM.tintFilter(fid, sign) : '<filter id="' + fid + '" x="-5%" y="-5%" width="110%" height="110%"><feColorMatrix type="hueRotate" values="' + hueFor(sign) + '"/></filter>';
        return '<defs>' + flt + '</defs>' +
            '<image data-lp="' + k + '" data-lp-painted="1" href="' + a[2] + '" x="' + n1((PW - w) / 2) + '" y="' + n1((PH - h) / 2) + '" width="' + n1(w) + '" height="' + n1(h) + '" filter="url(#' + fid + ')" preserveAspectRatio="xMidYMid meet"/>' +
            (CM.face ? CM.face({ x: (PW - w) / 2, y: (PH - h) / 2, w, h }, form, sign, fid) : '');   /* second round, 15 Dec 2026: her face on the painting too */
    }
    /* a stand-alone picture. g = a look (decoded) or null; o = { level, sign, cls, size } */
    function svg(g, id, o) {
        o = o || {};
        const form = formOf(g, o.level), sign = o.sign || signOf(g) || '', k = keyOf(form, sign, o.look != null ? o.look : lookOf(g));
        const sz = +o.size > 0 ? ' width="' + (+o.size) + '" height="' + (+o.size) + '"' : '';
        return '<svg class="cf-mini lp-port lp-f' + (form + 1) + (o.cls ? ' ' + o.cls : '') + '" data-lp-k="' + k + '" viewBox="0 0 ' + PW + ' ' + PH + '"' + sz + ' aria-hidden="true" focusable="false" style="">' + inner(k, form, sign, id) + '</svg>';
    }
    /* this phone's own companion: her sign (companion-birth) and her level (Home's stages) */
    function mine() {
        let lv = 1, sign = '';
        try { const T = W.LowiHerbTamagotchi, x = T && T.current && T.current(), K = W.LowiWorldHomeCore; if (x && x.m && K && K.stage) lv = K.stage(x.m.xp, true).index + 1; } catch (e) { }
        try { const B = W.LowiBirthCompanion, c = B && B.get && B.get(); sign = (c && !c.misty && c.sign) || ''; } catch (e) { }   /* round 2: the stand-in without a birthday has no sign (a calm pearl) */
        let look = ''; try { const C = W.LowiCompanion, g = C && C.genome && C.genome(); look = lookOf(g); } catch (e) { }
        return { level: lv, sign, look };
    }
    function own(id, o) { const m = mine(); return svg(null, id || 'own', Object.assign({ level: m.level, sign: m.sign, look: m.look }, o || {})); }

    /* ---------- drawing the 3D body once, with the world's renderer, between two of its frames ---------- */
    let off = null, tick = 0;
    function draw(k, own, T3) {   /* own, T3: the renderer made for the pictures alone and its three (soloDraw), else the world's */
        const A = W.LowiWorld3D, J = W.LowiCellJelly, T = T3 || (A && A.THREE), R = own || (A && A.renderer);
        if (!T || !R || !J || !J.make) return false;
        const parts = k.split(':'), form = +parts[0], sign = parts[1], look = parts[2] || '';
        const jelly = J.make(T, { form, sign, look, renderOrder: 1 });
        const scene = new T.Scene(); scene.add(jelly.group);
        jelly.update(0.016, { t: 1.3, pulse: 0.35, speed: 0, vel: [0, 0, 0], sleep: 0 });
        jelly.group.updateMatrixWorld(true);
        /* framed on her body and her things, not on the soft lights round them (flat squares) or the drifting starlight */
        const b = new T.Box3(), bx = new T.Box3();
        jelly.group.traverse(o => { if (!o.isMesh || !o.visible || !o.geometry || o.geometry.type === 'PlaneGeometry') return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); b.union(bx.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld)); });
        if (b.isEmpty()) b.setFromObject(jelly.group);
        const f = frame({ min: [b.min.x, b.min.y], max: [b.max.x, b.max.y] }, 0.1);
        const cam = new T.OrthographicCamera(f.l, f.r, f.t, f.b, 0.01, 100); cam.position.set(0, 0, 20); cam.lookAt(0, 0, 0);
        const rt = new T.WebGLRenderTarget(PW * 2, PH * 2, { depthBuffer: false });
        const prevT = R.getRenderTarget(), prevC = new T.Color(), prevA = R.getClearAlpha(), prevAuto = R.autoClear; R.getClearColor(prevC);
        let px = null;
        try {
            R.setRenderTarget(rt); R.setClearColor(0x000000, 0); R.autoClear = true; R.clear(true, true, true); R.render(scene, cam);
            px = new Uint8Array(PW * 2 * PH * 2 * 4); R.readRenderTargetPixels(rt, 0, 0, PW * 2, PH * 2, px);
        } finally { R.setRenderTarget(prevT); R.setClearColor(prevC, prevA); R.autoClear = prevAuto; rt.dispose(); try { jelly.dispose(); } catch (e) { } }
        if (!px || !px.some((v, i) => i % 4 === 3 && v > 8)) return false;   /* nothing drawn (lost context): keep the painting */
        const cv = D.createElement('canvas'); cv.width = PW * 2; cv.height = PH * 2;
        const ctx = cv.getContext('2d'); ctx.putImageData(new ImageData(unpremultiply(px, PW * 2, PH * 2), PW * 2, PH * 2), 0, 0);
        /* half size for the cache: sharp enough for a 3x phone at list size, small enough to keep */
        const sm = D.createElement('canvas'); sm.width = PW; sm.height = PH; sm.getContext('2d').drawImage(cv, 0, 0, PW, PH);
        let url = sm.toDataURL('image/webp', 0.86); if (!/^data:image\/webp/.test(url)) url = sm.toDataURL('image/png');
        mem[k] = url; let keepUrl = url;
        try { let b2 = cv.toDataURL('image/webp', 0.9); if (!/^data:image\/webp/.test(b2)) b2 = cv.toDataURL('image/png'); big[k] = b2; if (b2.length < 120000) keepUrl = b2; } catch (e) { }
        if (keepUrl.length < 120000) { store.k[k] = keepUrl; store.o = keep(store.o, k, MAX); Object.keys(store.k).forEach(x => { if (store.o.indexOf(x) < 0) delete store.k[x]; }); save(); }
        /* every picture of this key already on screen turns into the 3D one in place */
        D.querySelectorAll('image[data-lp="' + k + '"]').forEach(im => {
            im.setAttribute('href', url); im.removeAttribute('filter'); im.removeAttribute('data-lp-painted');
            if (im.closest('svg.lp-port')) { im.setAttribute('x', 0); im.setAttribute('y', 0); im.setAttribute('width', PW); im.setAttribute('height', PH); }
            const sv = im.closest('svg'); if (sv) sv.querySelectorAll('.cm-face').forEach(x => x.remove());   /* round 2: the painting's own face goes with it (the 3D body has hers) */
        });
        try { W.dispatchEvent(new CustomEvent('lowi:portrait', { detail: { key: k } })); } catch (e) { }
        return true;
    }
    function pump() {
        if (!want.length || D.hidden) return;
        const A = W.LowiWorld3D; if (!A || !A.THREE || !A.renderer || A.lost || (A.lent && A.lent())) { solo(); if (!drainT && want.length && ++waits < 40) drainT = setTimeout(drain, 1500); return; }   /* no 3D at all: the painting stays, the timer stops */
        if (++tick % 3) return;   /* one picture every third frame, never two in one */
        const k = want.shift();
        try { if (!draw(k)) failed.add(k); } catch (e) { failed.add(k); }
    }
    /* round 2: no world renderer at all (reduced motion, Save-Data, Calm): her pictures with a renderer of their own, once (soloDraw) */
    let soloOn = false;
    function three() {
        const A = W.LowiWorld3D; if (A && A.THREE) return Promise.resolve(A.THREE);
        let q = ''; try { const s = D.querySelector('script[src*="body-world-3d.js"]'), m = s && /[?&]v=([^&]+)/.exec(s.getAttribute('src') || ''); q = m ? '?v=' + m[1] : ''; } catch (e) { }
        return import('./' + ((A && A.THREE_FILE) || 'vendor/three-0.160.1.module.min.js') + q);
    }
    function solo() {
        const A = W.LowiWorld3D;
        if (soloOn || !want.length || D.hidden || !W.LowiCellJelly || !A || A.state !== 'fallback' || A.renderer || A.why === 'no-webgl') return;
        soloOn = true;
        three().then(T => {
            soloDraw({ world: () => (W.LowiWorld3D && W.LowiWorld3D.renderer) || null, keys: want, fail: k => failed.add(k), draw: (k, r) => draw(k, r, T),
                make: () => { const cv = D.createElement('canvas'); cv.width = PW * 2; cv.height = PH * 2; return new T.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'low-power' }); } });
        }).catch(() => { }).then(() => { soloOn = false; });
    }
    function boot() {
        if (off) return true;
        const A = W.LowiWorld3D; if (!A || !A.onFrame || !W.LowiCellJelly) return false;
        off = A.onFrame(pump); return true;
    }
    let tries = 0; (function retry() { if (boot() || ++tries > 120) return; setTimeout(retry, 500); })();

    /* ---------- every old drawing of a companion now asks here ---------- */
    function hook() {
        const C = W.LowiCompanionCore;
        if (C && C.miniSVG && !C.miniSVG.lp) { const old = C.miniSVG; const f = function (g, id) { return g ? svg(g, id) : old.apply(this, arguments); }; f.lp = true; f.old = old; C.miniSVG = f; }
        const B = W.LowiBirthCompanion;
        if (B && B.svg && !B.svg.lp) {
            const old = B.svg;
            const f = function (c, o) {
                try {
                    o = o || {}; const size = +o.size || 0;
                    if (!c) return own('bc', { size, cls: o.cls || '' });
                    return svg(null, 'bc', { sign: c.misty ? '' : (c.sign || ''), level: 1, size, cls: o.cls || '' });
                } catch (e) { return old.apply(this, arguments); }
            };
            f.lp = true; f.old = old; B.svg = f;
        }
        return !!(C && C.miniSVG && C.miniSVG.lp && B && B.svg && B.svg.lp);
    }
    let ht = 0; (function again() { if (hook() || ++ht > 60) return; setTimeout(again, 500); })();
    W.addEventListener('lowi:boot-ready', () => setTimeout(hook, 30));

    W.LowiPortrait = Object.assign({ svg, own, mine, snap, snapBig, inner, ask, hook, pending: () => want.slice(), draw }, core);
})(typeof window !== 'undefined' ? window : globalThis);
