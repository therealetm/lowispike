/* 15 Dec 2026 (the owner: "why is it pink? And then someone else also has their version that's also pink. Why is it not aligned with
   my star sign color? Like, it's just lazy work ... my evolution looks smaller and also weaker and also more non-impressive than ...
   the one before that. So fix it."):
   - her colours come from her star sign (companion-birth-core SIGNS: main and second colour), on every form, the same way;
   - no known sign is a calm pearl, never pink, never another sign;
   - every form has her face; every evolution is drawn at least 15% wider than the one before and the Aurora Medusa still fits;
   - the painted stand-in (cell-medusa.js) and the pictures in lists (companion-portrait.js) use the same colours. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ROOT = path.join(__dirname, '..');
const C = require('../cell-jelly-3d.js');
const B = require('../companion-birth-core.js');
const JH = require('../jelly-home.js');
const P = require('../companion-portrait.js');
const M = require('../cell-medusa.js');
const SIGNS = Object.keys(B.SIGNS);
let T3 = null, PAGE = null;
async function three() { if (!T3) T3 = await import(path.join(ROOT, 'vendor/three-0.160.1.module.min.js')); return T3; }
function body() { if (!PAGE) { PAGE = { window: {} }; vm.createContext(PAGE); vm.runInContext(fs.readFileSync(path.join(ROOT, 'cell-jelly-3d.js'), 'utf8'), PAGE); } return PAGE.window.LowiCellJelly; }
const rgbOf = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
function hsl(c) {
    const mx = Math.max(...c), mn = Math.min(...c), l = (mx + mn) / 2, d = mx - mn;
    if (d < 1e-6) return { h: 0, s: 0, l, chroma: 0 };
    const s = d / (1 - Math.abs(2 * l - 1));
    let h = mx === c[0] ? ((c[1] - c[2]) / d) % 6 : mx === c[1] ? (c[2] - c[0]) / d + 2 : (c[0] - c[1]) / d + 4;
    h *= 60; if (h < 0) h += 360;
    return { h, s, l, chroma: d };
}
const hueGap = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const LOOKS = ['', '9ix.e.f.s.w.0', '1a.s.v.b.c.1', 'zz.e.v.b.w.3', 'k2.s.f.n.m.2', 'q7.e.v.s.c.4', '3f.s.f.b.w.1', 'm0.e.f.n.c.2'];

test('her colours are her star sign\'s: the same two colours the birth card names (companion-birth-core SIGNS)', () => {
    assert.strictEqual(SIGNS.length, 12);
    for (const s of SIGNS) assert.deepStrictEqual(C.SIGN_COL[s], [B.SIGNS[s][3], B.SIGNS[s][4]], s);
    assert.deepStrictEqual(Object.keys(C.SIGN_COL).sort(), SIGNS.slice().sort());
    for (const s of SIGNS) {
        const p = C.palette(s), want = rgbOf(B.SIGNS[s][3]), acc = rgbOf(B.SIGNS[s][4]), a = hsl(p.a), w = hsl(want), b = hsl(p.b), wa = hsl(acc);
        assert.ok(hueGap(a.h, w.h) <= 20, s + ': main hue ' + a.h.toFixed(0) + ' vs ' + w.h.toFixed(0));
        if (w.l > 0.8) assert.ok(dist(p.a, want) < 0.3, s + ': a pale sign (moon silver) stays pale and near its colour');
        /* the accent is the second colour: its hue, a little richer where the named one is pale (taurus: warm gold, not cream) */
        assert.ok(hueGap(b.h, wa.h) <= 20, s + ': accent hue ' + b.h.toFixed(0) + ' vs ' + wa.h.toFixed(0));
        for (const k of ['a', 'b', 'c', 'glow', 'deep']) assert.ok(Array.isArray(p[k]) && p[k].length === 3 && p[k].every(v => v >= 0 && v <= 1), s + ' ' + k);
        for (const k of ['c', 'glow', 'deep']) assert.ok(hueGap(hsl(p[k]).h, a.h) <= 2, s + ': ' + k + ' is a shade of her main colour');
    }
});

test('the twelve signs are told apart at a glance (main and accent together), even the close ones', () => {
    let worst = 9, pair = '';
    for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) {
        const a = C.palette(SIGNS[i]), b = C.palette(SIGNS[j]), d = dist(a.a, b.a) + 0.5 * dist(a.b, b.b);
        if (d < worst) { worst = d; pair = SIGNS[i] + '/' + SIGNS[j]; }
    }
    assert.ok(worst >= 0.3, 'closest pair ' + pair + ' ' + worst.toFixed(3));
    /* the ones that were hard to tell apart */
    const far = (x, y, k) => assert.ok(dist(C.palette(x).a, C.palette(y).a) >= k, x + ' vs ' + y);
    far('taurus', 'virgo', 0.3); far('taurus', 'capricorn', 0.25); far('virgo', 'capricorn', 0.3); far('pisces', 'capricorn', 0.25); far('pisces', 'aquarius', 0.25);
    far('leo', 'gemini', 0.2); far('libra', 'scorpio', 0.3); far('scorpio', 'sagittarius', 0.25);
    assert.ok(hsl(C.palette('leo').a).h < hsl(C.palette('gemini').a).h - 8, 'leo deeper gold than gemini lemon');
});

test('no known sign: a calm pearl, never pink, never one of the twelve', () => {
    for (const s of ['', 'nope', null, undefined, 'PISCES ']) {
        const p = C.palette(s), a = hsl(p.a);
        if (s === 'PISCES ') continue;
        assert.ok(a.chroma < 0.06 && a.l > 0.8, 'pale and nearly grey: ' + JSON.stringify(p.a));
        for (const k of SIGNS) assert.ok(dist(p.a, C.palette(k).a) > 0.18, 'not ' + k);
        const pinkish = a.chroma > 0.06 && (a.h > 290 || a.h < 15);
        assert.ok(!pinkish, 'not pink');
        assert.deepStrictEqual(C.palette(s, 40), C.palette(''), 'no person nudge on the pearl');
    }
    assert.ok(dist(C.palette('').a, C.palette('cancer').a) > 0.18, 'the pearl is not cancer\'s moon silver');
    assert.ok(!P.keyOf(0, '', '').includes('pisces') && P.keyOf(0, '', '') === '0:none');
    assert.strictEqual(P.keyOf(4, 'nope', 'ab.s.v.n.m.0'), '4:none:ab.s.v.n.m.0');
});

test('a person\'s own nudge keeps her sign: never more than 8 degrees', () => {
    for (const s of SIGNS) {
        const h0 = hsl(C.palette(s).a).h;
        for (let n = -60; n <= 60; n += 5) assert.ok(hueGap(hsl(C.palette(s, n).a).h, h0) <= 8.5, s + ' nudge ' + n);
    }
    assert.strictEqual(C.NUDGE, 8);
});

test('HUE keeps its name with its new meaning: the turn from the painting\'s teal to the sign; the same numbers everywhere', () => {
    for (const s of SIGNS) {
        const want = hsl(rgbOf(B.SIGNS[s][3])).h - C.PAINT_HUE, w = ((want % 360) + 540) % 360 - 180;
        assert.ok(Math.abs(C.HUE[s] - w) <= 1, s);
        assert.strictEqual(P.HUE[s], C.HUE[s], 'companion-portrait ' + s); assert.strictEqual(M.HUE[s], C.HUE[s], 'cell-medusa ' + s);
        assert.strictEqual(P.hueFor(s), C.HUE[s]);
    }
    assert.strictEqual(C.HUE.pisces, 0, 'Pisces = as painted');
});

test('the painting that stands in takes the same colours (cell-medusa.js TINT = the palette)', () => {
    const hex = c => '#' + c.map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('');
    for (const s of SIGNS.concat([''])) {
        const p = C.palette(s), t = M.tintOf(s);
        assert.deepStrictEqual(t, [p.deep, p.a, p.glow, p.b].map(hex), s || 'none');
    }
    assert.deepStrictEqual(M.tintOf('nope'), M.TINT.none);
    const f = M.tintFilter('x1', 'leo');
    assert.ok(f.includes('color-interpolation-filters="sRGB"') && f.includes('type="saturate" values="0"') && (f.match(/type="table"/g) || []).length === 3);
    assert.ok(!f.includes('hueRotate'), 'not a hue turn (that left the painting pink and lavender)');
    const cm = fs.readFileSync(path.join(ROOT, 'cell-medusa.js'), 'utf8'), lp = fs.readFileSync(path.join(ROOT, 'companion-portrait.js'), 'utf8');
    assert.ok(cm.includes("'<defs>' + tintFilter(id + 'h', sign)") && !cm.includes("'#cdb8ff'"), 'the painted form glows in her colour');
    assert.ok(lp.includes('CM.tintFilter ? CM.tintFilter(fid, sign)'), 'lists paint the stand-in in her colours too');
});

test('every evolution is drawn at least 15% wider on Home, the Aurora Medusa about twice the Jellybud, all of her in view', () => {
    const K = JH.K, px = f => C.MAIN_W[f] * K.TALL[f] / C.HEIGHT[f] * 844 / 2;   /* her main body's width at 390x844 */
    for (let f = 1; f < 6; f++) assert.ok(px(f) / px(f - 1) >= 1.15, 'form ' + f + ': ' + (px(f) / px(f - 1)).toFixed(3));
    assert.ok(px(0) >= 110 && px(0) <= 135, 'Jellybud about as wide as before: ' + px(0).toFixed(0));
    assert.ok(px(5) / px(0) >= 1.9, 'Aurora about twice: ' + (px(5) / px(0)).toFixed(2));
    for (let f = 0; f < 6; f++) assert.ok(Math.abs(K.TALL[f] / C.HEIGHT[f] - 0.29) < 0.002, 'one scale for every form');
    assert.ok(K.TALL[5] <= 1.2, 'the top form at most about 60% of the screen tall');
    /* her room: under the top safe area and over the Home bar, at 390x844 and 320x568, with room to swim */
    for (const [asp, top, bar] of [[390 / 844, 0.89, -0.70], [320 / 568, 0.93, -0.62]]) for (let f = 0; f < 6; f++) {
        const r = JH.fit(f, asp, top, bar), h = K.TALL[f] / 2;
        assert.ok(r.y1 >= r.y0 && r.y1 + h <= top && r.y0 - h >= bar, 'form ' + f + ' fits between the safe area and the bar');
        assert.ok(r.x >= 0 && r.x + C.MAIN_W[f] * K.TALL[f] / C.HEIGHT[f] / 2 <= asp, 'form ' + f + ' body in from the sides');
    }
    assert.ok(K.LEAN.every((v, i) => i === 0 || v < K.LEAN[i - 1]), 'the bigger she is, the less she leans');
    const jh = fs.readFileSync(path.join(ROOT, 'jelly-home.js'), 'utf8');
    assert.ok(jh.includes('function pickTarget(v) { const B = K.BOUNDS, f = room(v);'), 'she picks places where all of her is in view');
    assert.ok(jh.includes("if (!S.holo && !lost && !(S.over) && Math.abs(S.p[0]) <= vw.asp + 0.25 && (S.mode === 'rest' || S.mode === 'wander' || S.mode === 'sleep' || S.mode === 'eat' || S.mode === 'play')) { const f = room(vw)"), 'and eases back when she drifts out');
    assert.ok(jh.includes('S.target = [clamp(S.play.p[0], -f.x, f.x), clamp(S.play.p[1], f.y0, f.y1), S.play.p[2]];'), 'a scene with her things leads her only as far as all of her stays in view');
});

test('the real bodies (three.js): her main body has her main colour on every form, and grows by 15% for every person', async () => {
    const T = await three(), J = body();
    for (const s of SIGNS.concat([''])) for (let f = 0; f < 6; f++) {
        const j = J.make(T, { form: f, sign: s }); let main = null; j.group.traverse(o => { if (o.userData && o.userData.main) main = o; });
        assert.ok(main, 'form ' + f + ' has a main body');
        const u = main.material.uniforms, a = J.palette(s).a;
        assert.ok(u && u.uA && dist(u.uA.value.toArray ? u.uA.value.toArray() : [u.uA.value.x, u.uA.value.y, u.uA.value.z], a) < 1e-4, (s || 'none') + ' form ' + f + ': the main channel is her main colour');
        j.dispose();
    }
    const width = (f, look) => {
        const j = J.make(T, { form: f, sign: 'pisces', look }); j.update(0.016, { t: 1 }); j.group.updateMatrixWorld(true);
        let w = 0; j.group.traverse(o => { if (o.userData && o.userData.main) { o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld); w = b.max.x - b.min.x; } });
        j.dispose(); return w;
    };
    for (const look of LOOKS) {
        let last = 0;
        for (let f = 0; f < 6; f++) { const w = width(f, look) * JH.K.TALL[f] / J.HEIGHT[f]; if (f) assert.ok(w / last >= 1.15, (look || 'classic') + ' form ' + f + ': ' + (w / last).toFixed(3)); last = w; }
    }
});

test('her face on all six forms, big enough to see on a small phone, never covered by her things', async () => {
    const T = await three(), J = body(), boxOf = o => { o.geometry.computeBoundingBox(); return o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld); };
    for (const look of LOOKS.slice(0, 5)) for (let f = 0; f < 6; f++) {
        const j = J.make(T, { form: f, sign: 'leo', look }); j.update(0.016, { t: 1 }); j.group.updateMatrixWorld(true);
        const orbit = j.group.children.filter(c => c.isGroup).pop();
        let face = null; j.group.traverse(o => { if (!face && o.isGroup && o !== j.group && o !== orbit && o.children.length === 7 && o.children.every(c => c.isMesh)) face = o; });
        assert.ok(face, (look || 'classic') + ' form ' + f + ': two eyes, two lights, two cheeks, a smile');
        const sph = face.children.filter(c => c.geometry.type === 'SphereGeometry'), big = Math.max(...sph.map(c => c.geometry.parameters.radius));
        const eyes = sph.filter(c => c.geometry.parameters.radius === big), eb = eyes.map(boxOf);   /* the eyes, not the lights in them */
        assert.strictEqual(eyes.length, 2);
        const eyePx = Math.min(...eb.map(b => b.max.y - b.min.y)) * JH.K.TALL[f] / J.HEIGHT[f] * 568 / 2;
        assert.ok(eyePx >= 6, 'form ' + f + ' eyes ' + eyePx.toFixed(1) + ' px tall at 320x568');
        assert.ok(eb.every(b => b.max.z > 0), 'on the front of her head');
        const eyeTop = Math.max(...eb.map(b => b.max.y));
        let low = 9; orbit.traverse(o => { if (o.isMesh && o.geometry.type !== 'PlaneGeometry') low = Math.min(low, boxOf(o).min.y); });
        assert.ok(low > eyeTop, (look || 'classic') + ' form ' + f + ': her things circle above her eyes');
        j.dispose();
    }
});

test('each form adds something: crowns, rays, veils and wings come where the level card says; light enough for a phone', async () => {
    const T = await three(), J = body(), meshes = [];
    for (let f = 0; f < 6; f++) {
        const j = J.make(T, { form: f, sign: 'aries' }); let n = 0, tor = 0;
        j.group.traverse(o => { if (o.isMesh || o.isPoints) n++; });
        j.group.children.forEach(c => { if (c.isMesh && c.geometry.type === 'TorusGeometry') tor++; });
        meshes.push(n);
        assert.strictEqual(tor, f === 4 ? 1 : f === 5 ? 2 : 0, 'form ' + f + ' crowns');
        let pts = 0; j.group.traverse(o => { if (o.isPoints) pts += o.geometry.attributes.position.count; });
        assert.ok(f === 0 ? pts === 0 : pts > 0, 'form ' + f + ' sparkles');
        j.dispose();
    }
    assert.ok(meshes.every(n => n <= 64), 'never more than about twice the parts: ' + meshes);
    const src = fs.readFileSync(path.join(ROOT, 'cell-jelly-3d.js'), 'utf8');
    assert.ok(!/TextureLoader|new THREE\.(Point|Spot|Directional|Ambient|Hemisphere)Light/.test(src), 'no pictures to load, no lights');
});

test('her things are bigger and glow in her colours; each person keeps their kind and number on every form', async () => {
    const T = await three(), J = body();
    for (const look of ['9ix.e.f.s.w.0', '1a.s.v.b.c.1', 'k2.s.f.n.m.2', 'q7.e.v.s.c.4']) {
        let sig = null;
        for (let f = 0; f < 6; f++) {
            const j = J.make(T, { form: f, sign: 'pisces', look }), orbit = j.group.children.filter(c => c.isGroup).pop();
            const kinds = orbit.children.map(p => p.children[0] && p.children[0].geometry.type).join(',');
            if (sig == null) sig = kinds; else assert.strictEqual(kinds, sig, look + ' form ' + f);
            orbit.children.forEach(p => { assert.strictEqual(p.children.length, 1); const t = p.children[0]; assert.ok(t.children.some(g => g.geometry && g.geometry.type === 'PlaneGeometry'), 'a soft glow round each'); });
            j.dispose();
        }
    }
});
