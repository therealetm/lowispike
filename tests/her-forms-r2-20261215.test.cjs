/* Team round 2 (15 Dec 2026): her forms from the owner's painting.
   The owner: "from level 10 on she's just a ball with a smiley face, like an emoji ... and level 10, 15 and 20 are the same thing, just
   bigger. The jellyfish is gone ... Look at my painting, the lotus, the planet inside the bell, the long glowing trails. That's the vibe,
   just with her face on it. Every evolution has to make me go whoa: bigger, more detail, more glow, and I should know which form it is
   just from the shadow." And: "why is it pink? ... Why is it not aligned with my star sign color?"
   cell-jelly-3d.js: Floramedusa a wide scalloped bell in an open lotus; Celestial Bloom a clear bell with a glowing cell planet, its
   tilted ring, a double lotus and long star trails; Radiant a sunburst of ray petals and a gold crown; Aurora Medusa wings, aurora veils
   and two crowns. The same face on all six, bigger every form; her moods (update(dt, { mood })). Every part in her star sign's colours.
   The browser numbers (drawn area per form, the silhouette overlap, Home px) are in TESTING.md (tests/cell-jelly-qa.html?sil=1). */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ROOT = path.join(__dirname, '..');
const C = require('../cell-jelly-3d.js');
let T3 = null, PAGE = null;
async function three() { if (!T3) T3 = await import(path.join(ROOT, 'vendor/three-0.160.1.module.min.js')); return T3; }
function body() { if (!PAGE) { PAGE = { window: {} }; vm.createContext(PAGE); vm.runInContext(fs.readFileSync(path.join(ROOT, 'cell-jelly-3d.js'), 'utf8'), PAGE); } return PAGE.window.LowiCellJelly; }
const SIGNS = Object.keys(C.SIGN_COL);
const LOOKS = ['', '9ix.e.f.s.w.0', '1a.s.v.b.c.1', 'zz.e.v.b.w.3', 'k2.s.f.n.m.2', 'q7.e.v.s.c.4', '3f.s.f.b.w.1', 'm0.e.f.n.c.2', '12kg.s.v.n.m.0', 'r2.e.f.b.m.3'];
const rgbOf = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
function hueOf(c) {
    const mx = Math.max(...c), mn = Math.min(...c), d = mx - mn; if (d < 1e-6) return 0; let h;
    if (mx === c[0]) h = ((c[1] - c[2]) / d) % 6; else if (mx === c[1]) h = (c[2] - c[0]) / d + 2; else h = (c[0] - c[1]) / d + 4;
    return (h * 60 + 360) % 360;
}
const hueGap = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };
const lin = v => v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
function lab(c) {
    const [r, g, b] = c.map(v => lin(Math.min(1, Math.max(0, v))));
    const f = t => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
    const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047), y = f(0.2126 * r + 0.7152 * g + 0.0722 * b), z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
    return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
const dE = (a, b) => { const p = lab(a), q = lab(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };
const lum = c => { const [r, g, b] = c.map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const boxOf = o => { o.geometry.computeBoundingBox(); return o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld); };
const faceOf = j => { let face = null; j.group.traverse(o => { if (!face && o.isGroup && o !== j.group && o.children.length === 7 && o.children.every(c => c.isMesh)) face = o; }); return face; };
const headOf = j => { let h = null; j.group.traverse(o => { if (o.userData && o.userData.head) h = o; }); return h; };

test('her sizes stay what Home is built on, and her head and eyes grow at every form', () => {
    assert.deepStrictEqual(C.HEIGHT, [1.18, 2, 2.52, 2.73, 3.22, 3.62], 'HEIGHT is the contract with Home');
    assert.deepStrictEqual(C.FORMS.length, 6, 'six forms');
    for (let f = 1; f < 6; f++) {
        assert.ok(C.HEAD_W[f] > C.HEAD_W[f - 1], 'form ' + f + ': her head wider than the form before');
        assert.ok(C.EYE[f] > C.EYE[f - 1], 'form ' + f + ': her eyes bigger than the form before');
    }
    for (let f = 2; f < 6; f++) assert.ok(C.MAIN_W[f] >= C.HEAD_W[f] * 1.12, 'form ' + f + ': her lotus opens out past her bell');
});

test('her colours: each of the twelve signs and the pearl stay far apart at every form, each near her sign\'s own colour', () => {
    const all = SIGNS.concat(['']);
    for (let f = 0; f < 6; f++) {
        let worst = 99, pair = '';
        for (let i = 0; i < all.length; i++) for (let k = i + 1; k < all.length; k++) {
            const d = dE(C.figure(all[i], f, 0), C.figure(all[k], f, 0)); if (d < worst) { worst = d; pair = (all[i] || 'none') + '/' + (all[k] || 'none'); }
        }
        assert.ok(worst >= 25, 'form ' + f + ': the closest two (' + pair + ') CIE dE ' + worst.toFixed(1));
        assert.ok(dE(C.figure('leo', f, 0), C.figure('gemini', f, 0)) >= 35, 'form ' + f + ': a Leo is never taken for a Gemini');
    }
    for (const s of SIGNS) {
        const P = C.palette(s), want = hueOf(rgbOf(C.SIGN_COL[s][0]));
        assert.ok(hueGap(hueOf(P.a), want) <= 12, s + ': her main colour ' + hueOf(P.a).toFixed(0) + ' vs her sign ' + want.toFixed(0));
        assert.ok(hueGap(hueOf(C.shine(s)), want) <= 12, s + ': her light is her main colour too');
    }
});

test('no star sign: calm pearl glass, never pink', () => {
    const P = C.palette(''), chroma = c => Math.max(...c) - Math.min(...c);
    for (const k of ['a', 'b', 'c', 'glow', 'deep']) assert.ok(chroma(P[k]) < 0.08, 'pearl ' + k + ' has almost no colour: ' + chroma(P[k]).toFixed(3));
    for (let f = 0; f < 6; f++) {
        const c = C.figure('', f, 0); assert.ok(chroma(c) < 0.08, 'form ' + f + ': the pearl stays pearl');
        assert.ok(!(c[0] > c[1] + 0.03 && c[2] > c[1] + 0.01), 'form ' + f + ': never pink');
    }
    assert.ok(chroma(C.shine('')) < 0.08, 'her light is pearl too');
});

test('her crowns read on every sign: a dark bronze rim between the gold and her body (Leo, Gemini, Aries)', async () => {
    for (const s of ['leo', 'gemini', 'aries']) {
        const P = C.palette(s);
        for (const k of ['a', 'glow']) assert.ok(contrast(C.CROWN.bronze, P[k]) >= 1.5, s + ': the rim against her ' + k + ' ' + contrast(C.CROWN.bronze, P[k]).toFixed(2));
        assert.ok(contrast(C.CROWN.bronze, C.CROWN.gold) >= 3, 'the gold reads on its rim');
    }
    const T = await three(), J = body(), arr = c => { const k = c.clone(); k.convertLinearToSRGB(); return [k.r, k.g, k.b]; };
    for (const f of [4, 5]) for (const s of ['leo', 'gemini', 'aries']) {
        const j = J.make(T, { form: f, sign: s }); j.update(0.016, { t: 1 });
        const crowns = j.group.children.filter(c => c.userData && c.userData.crown);
        assert.strictEqual(crowns.length, f === 5 ? 2 : 1, s + ' form ' + f + ': crowns');
        const cols = []; crowns[0].traverse(o => { if (o.isMesh) { const u = o.material.uniforms; cols.push(u && u.uCol ? u.uCol.value.toArray() : o.material.color ? arr(o.material.color) : null); } });
        assert.ok(cols.some(c => c && Math.hypot(c[0] - C.CROWN.bronze[0], c[1] - C.CROWN.bronze[1], c[2] - C.CROWN.bronze[2]) < 0.02), s + ' form ' + f + ': her crown has its dark rim');
        assert.ok(cols.some(c => c && Math.hypot(c[0] - C.CROWN.core[0], c[1] - C.CROWN.core[1], c[2] - C.CROWN.core[2]) < 0.02), s + ' form ' + f + ': and its white-hot core');
        j.dispose();
    }
});

test('what she is made of grows at every form, for every look (the plan make() builds)', () => {
    for (const look of LOOKS) {
        const p = [0, 1, 2, 3, 4, 5].map(f => C.plan(f, look)), tag = (look || 'classic') + ' ';
        for (let f = 1; f < 6; f++) {
            assert.ok(p[f].parts > p[f - 1].parts, tag + 'form ' + f + ' has more parts: ' + p[f - 1].parts + ' -> ' + p[f].parts);
            assert.ok(p[f].lights >= p[f - 1].lights && p[f].sparks > p[f - 1].sparks, tag + 'form ' + f + ' more glow');
        }
        assert.ok(p[1].lobes >= 5 && p[1].lobes <= 7 && p[1].arms >= 4 && p[1].arms <= 6, tag + 'Bloomedusa: 6 +-1 petal lobes, 4 to 6 ribbon arms');
        assert.ok(p[2].inner + p[2].outer >= 8 && p[2].inner > 0 && p[2].outer > 0 && p[2].cells > 0, tag + 'Floramedusa: an open lotus of 8+ petals in two layers, her cell heart');
        assert.ok(p[3].inner + p[3].outer + p[3].under >= 12 && p[3].planet === 1 && p[3].ring === 1, tag + 'Celestial Bloom: a double lotus of 12+ petals, her planet and its ring');
        for (let f = 3; f < 6; f++) assert.ok(p[f].trails >= 6 && p[f].trails <= 10, tag + 'form ' + f + ': 6 to 10 long star trails');
        assert.ok(p[4].rays >= 14 && p[4].crowns === 1, tag + 'Radiant: a sunburst of ray petals and her crown');
        assert.ok(p[5].rays >= p[4].rays && p[5].wings === 4 && p[5].veils > 0 && p[5].crowns === 2, tag + 'Aurora Medusa: two pairs of wings, aurora veils, two crowns');
    }
});

test('in three.js: she is built as planned, within the budget, as wide as she says, and Aurora Medusa far wider than Radiant', async () => {
    const T = await three(), J = body();
    for (const look of ['', '9ix.e.f.s.w.0', 'zz.e.v.b.w.3', 'k2.s.f.n.m.2']) {
        const w = [];
        for (let f = 0; f < 6; f++) {
            const j = J.make(T, { form: f, sign: 'leo', look }); j.update(0.016, { t: 1 }); j.group.updateMatrixWorld(true);
            const p = C.plan(f, look), tag = (look || 'classic') + ' form ' + f;
            let draws = 0, verts = 0, planet = 0, ring = 0, reach = 0;
            const orbit = j.group.children.filter(c => c.isGroup && !(c.userData && c.userData.crown)).pop();
            j.group.traverse(o => {
                if (o.isMesh || o.isPoints) { draws++; verts += o.geometry.attributes.position.count; }
                if (o.userData && o.userData.planet) planet++; if (o.userData && o.userData.ring) ring++;
                let inOrbit = false; for (let q = o; q; q = q.parent) if (q === orbit) inOrbit = true;
                if (o.isMesh && !inOrbit && o.geometry.type !== 'PlaneGeometry') { const b = boxOf(o); reach = Math.max(reach, -b.min.x, b.max.x); }
            });
            assert.ok(draws <= 52 && verts <= 14350, tag + ': within the budget (' + draws + ' draws, ' + verts + ' vertices)');
            assert.strictEqual(planet, p.planet, tag + ': her planet');
            assert.strictEqual(ring, p.ring ? 2 : 0, tag + ': its ring, behind and in front of her planet');
            assert.ok(reach <= j.ext[0] + 0.02, tag + ': she says how wide she is (' + reach.toFixed(2) + ' <= ' + j.ext[0] + ')');
            assert.strictEqual(j.height, C.HEIGHT[f]);
            w.push(reach); j.dispose();
        }
        /* wider every form, but for Radiant: Celestial Bloom's planet ring pokes out past her as a thin line, Radiant is taller with a
           sunburst and her crown (her drawn area grows 15% a form: TESTING.md), so that Aurora Medusa's wings can be 1.4 x as wide */
        for (let f = 2; f < 6; f++) assert.ok(w[f] > w[f - 1] * (f === 4 ? 0.93 : 1), (look || 'classic') + ' form ' + f + ' wider than the form before: ' + (w[f] / w[f - 1]).toFixed(3));
        assert.ok(w[5] >= w[4] * 1.38, (look || 'classic') + ': Aurora Medusa ' + (w[5] / w[4]).toFixed(2) + ' x as wide as Radiant');
    }
});

test('her face: the same face on all six forms, on the front of her bell, eyes at least 12% of her head', async () => {
    const T = await three(), J = body();
    for (const look of LOOKS) for (let f = 0; f < 6; f++) {
        const j = J.make(T, { form: f, sign: 'pisces', look }); j.update(0.016, { t: 1 }); j.group.updateMatrixWorld(true);
        const face = faceOf(j), tag = (look || 'classic') + ' form ' + f;
        assert.ok(face, tag + ': her face');
        const eyes = face.children.filter(c => c.geometry.type === 'SphereGeometry'), big = Math.max(...eyes.map(c => c.geometry.parameters.radius));
        const eb = eyes.filter(c => c.geometry.parameters.radius === big).map(boxOf), head = headOf(j);
        if (head) {
            const hb = boxOf(head), hw = hb.max.x - hb.min.x, ew = eb[0].max.x - eb[0].min.x;
            assert.ok(ew >= 0.12 * hw, tag + ': her eyes ' + (ew / hw * 100).toFixed(1) + '% of her head');
            assert.ok(eb.every(b => b.min.z > 0), tag + ': on the front of her');
        }
        j.dispose();
    }
});

test('her moods: update(dt, { mood }) changes her same seven face parts; no mood or an unknown one is her face as always', async () => {
    assert.deepStrictEqual(C.MOODS, ['', 'happy', 'surprised', 'sleepy']);
    for (const m of C.MOODS) assert.strictEqual(C.moodOf(m), m);
    for (const m of [undefined, null, 'angry', 'HAPPY', 3, {}]) assert.strictEqual(C.moodOf(m), '', 'unknown mood ' + String(m));
    const T = await three(), J = body();
    for (let f = 0; f < 6; f++) {
        const j = J.make(T, { form: f, sign: 'leo' }), face = faceOf(j), geo = () => face.children.map(c => c.geometry.uuid).join();
        j.update(0.016, { t: 1 }); const plain = geo(), seen = { '': plain };
        for (const m of ['happy', 'surprised', 'sleepy']) {
            j.update(0.016, { t: 1, mood: m });
            assert.strictEqual(faceOf(j), face, 'form ' + f + ' ' + m + ': the same face');
            assert.strictEqual(face.children.length, 7, 'form ' + f + ' ' + m + ': seven parts');
            seen[m] = geo(); assert.notStrictEqual(seen[m], plain, 'form ' + f + ': ' + m + ' shows');
        }
        assert.strictEqual(new Set(Object.values(seen)).size, 4, 'form ' + f + ': four different faces');
        j.update(0.016, { t: 1, mood: 'grumpy' }); assert.strictEqual(geo(), plain, 'form ' + f + ': an unknown mood is her face as always');
        j.update(0.016, { t: 1, sleep: 1 }); assert.ok(face.scale.y < 0.5, 'form ' + f + ': asleep her eyes still close');
        j.update(0.016, { t: 1 }); assert.strictEqual(face.scale.y, 1, 'form ' + f + ': awake again');
        let blink = false; for (let t = 0; t < 8; t += 0.02) { j.update(0.02, { t }); if (face.scale.y < 0.5) blink = true; }
        assert.ok(blink, 'form ' + f + ': she still blinks');
        j.update(0.016, { t: 1, mood: 'happy' }); const hl = face.children.filter(c => c.geometry.type === 'SphereGeometry' && c.geometry.parameters.radius < 0.05);
        assert.ok(hl.every(h => !h.visible), 'form ' + f + ': a happy squint hides her eye shine');
        j.dispose();
    }
    const src = fs.readFileSync(path.join(ROOT, 'cell-jelly-3d.js'), 'utf8');
    assert.ok(src.includes('md = moodOf(o.mood)'), 'update reads o.mood');
});
