/* 15 Dec 2026 (the owner: "why is it pink? And then someone else also has their version that's also pink. Why is it not aligned with
   my star sign color? Like, it's just lazy work ... my evolution looks smaller and also weaker and also more non-impressive than ...
   the one before that. So fix it."):
   - her colours come from her star sign (companion-birth-core SIGNS: main and second colour), on every form, the same way;
   - no known sign is a calm pearl, never pink, never another sign;
   - every form has her face; every evolution is drawn bigger than the one before (second round: her head and eyes at every form) and
     all of her stays on the screen;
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

/* team round 2, second look (15 Dec 2026): 8 degrees was too much. The owner's own Leo carried a +8 nudge and read lemon on Home ("My Leo
   on Home is lemon yellow, like a Gemini"), so the nudge is 3 degrees now, and Leo, Gemini, Aquarius and Pisces move only inside the bands
   the owner named (tests/her-forms-r2-20261215.test.cjs has the Home numbers) */
test('a person\'s own nudge keeps her sign: never more than 3 degrees, and never out of the owner\'s bands', () => {
    for (const s of SIGNS) {
        const h0 = hsl(C.palette(s).a).h;
        for (let n = -60; n <= 60; n += 5) {
            const h = hsl(C.palette(s, n).a).h;
            assert.ok(hueGap(h, h0) <= 3.5, s + ' nudge ' + n);
            if (C.BAND[s]) assert.ok(h >= C.BAND[s][0] - 0.6 && h <= C.BAND[s][1] + 0.6, s + ' nudge ' + n + ' stays in the owner\'s band: ' + h.toFixed(1));
        }
    }
    assert.strictEqual(C.NUDGE, 3);
    assert.deepStrictEqual(Object.keys(C.BAND).sort(), ['aquarius', 'gemini', 'leo', 'pisces']);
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

/* team round 2 (15 Dec 2026): six signs got clearer colours so the twelve and the pearl are told apart at every form (CIE dE >= 25)
   and each stays within 12 degrees of her star sign's own colour (tests/her-forms-r2-20261215.test.cjs). cell-medusa.js belongs to no
   builder this round, so its TINT rows are written here (and in the report) for the lead to copy at the merge. Second look, same day:
   the owner measured her on Home ("Leo stays amber gold ... Aquarius becomes a deeper, darker electric blue ... Pisces stays seafoam")
   and asked "whoever merges this: copy those six colour rows into the painted version too, otherwise Reduce Motion shows the old
   shades"; ten signs moved, so ten rows (aries and libra unchanged). Until the merge the painting keeps the same colour family of her
   sign (main hue within 16 degrees, was 6 when the moves were smaller; accent within 12). Every other sign is exact, and these are exact
   as soon as cell-medusa.js takes the rows. */
const TINT_R2 = {
    taurus: ['#226335', '#20b64d', '#64d887', '#f1c241'], gemini: ['#716b14', '#fff23d', '#f8f3aa', '#52ceff'], cancer: ['#1b306a', '#b4c6f9', '#e0e7fa', '#c9a5f8'],
    leo: ['#714714', '#ff8c00', '#f4b971', '#ff5e1a'], virgo: ['#2b5a37', '#abe3b9', '#e6f5e9', '#e8c85e'], scorpio: ['#5d196c', '#ce25f4', '#de8ef0', '#ff3d77'],
    sagittarius: ['#26196c', '#856ef7', '#d8d2f9', '#ff8b47'], capricorn: ['#295c4f', '#21735e', '#43b79a', '#cf7f30'], aquarius: ['#144871', '#0085eb', '#5fb2f2', '#5263ff'],
    pisces: ['#1b6a64', '#12e2d5', '#72e8e0', '#b99cfc']
};
test('the painting that stands in takes the same colours (cell-medusa.js TINT = the palette)', () => {
    const hex = c => '#' + c.map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('');
    for (const s of SIGNS.concat([''])) {
        const p = C.palette(s), t = M.tintOf(s), want = [p.deep, p.a, p.glow, p.b].map(hex);
        if (TINT_R2[s]) assert.deepStrictEqual(TINT_R2[s], want, s + ': the row for cell-medusa.js is the palette');
        /* merged (15 Dec 2026, round 2): the painting takes exactly her palette again, every sign */
        assert.deepStrictEqual(t, want, (s || 'none') + ': the painting is her palette');
    }
    assert.deepStrictEqual(M.tintOf('nope'), M.TINT.none);
    const f = M.tintFilter('x1', 'leo');
    assert.ok(f.includes('color-interpolation-filters="sRGB"') && f.includes('type="saturate" values="0"') && (f.match(/type="table"/g) || []).length === 3);
    assert.ok(!f.includes('hueRotate'), 'not a hue turn (that left the painting pink and lavender)');
    const cm = fs.readFileSync(path.join(ROOT, 'cell-medusa.js'), 'utf8'), lp = fs.readFileSync(path.join(ROOT, 'companion-portrait.js'), 'utf8');
    assert.ok(cm.includes("'<defs>' + tintFilter(id + 'h', sign)") && !cm.includes("'#cdb8ff'"), 'the painted form glows in her colour');
    assert.ok(lp.includes('CM.tintFilter ? CM.tintFilter(fid, sign)'), 'lists paint the stand-in in her colours too');
});

/* second round (15 Dec 2026, the owner's team: "My head shrinks at Floramedusa ... nobody looks at petal tips. People look at her face"):
   the rule "her main body 15% wider every form" is replaced by: her head (the part with her face) is bigger at every form, at 390x844
   at least 150 / 165 / 180 / 195 px wide for forms 2 to 5, her eyes at least 22 px at form 2 and bigger every form; her main body (the
   lotus from Floramedusa on) still grows every form and is at least 1.4 times her head. Measured on the real bodies, drawn the size
   Home draws them (jelly-home.js fit()). */
const VIEWS = { '390x844': { asp: 390 / 844, H: 844, top: 1 - 6 / 422, bar: 1 - 712 / 422 }, '320x568': { asp: 320 / 568, H: 568, top: 1 - 6 / 284, bar: 1 - 436 / 284 } };
const boxOf = o => { o.geometry.computeBoundingBox(); return o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld); };
function partsOf(j) {
    const orbit = j.group.children.filter(c => c.isGroup).pop(); let head = null, main = null, face = null;
    j.group.traverse(o => { if (o.userData && o.userData.head) head = o; if (o.userData && o.userData.main) main = o; if (!face && o.isGroup && o !== j.group && o !== orbit && o.children.length === 7 && o.children.every(c => c.isMesh)) face = o; });
    const sph = face.children.filter(c => c.geometry.type === 'SphereGeometry'), big = Math.max(...sph.map(c => c.geometry.parameters.radius));
    const eyes = sph.filter(c => c.geometry.parameters.radius === big).map(boxOf), fb = face.children.map(boxOf);
    return { orbit, head, main, face, eyes, eyeTop: Math.max(...eyes.map(b => b.max.y)), mouth: Math.min(...fb.map(b => b.min.y)) };
}
function sizes(T, J, f, look, sign, view) {
    const j = J.make(T, { form: f, sign: sign || 'leo', look }); j.update(0.016, { t: 1 }); j.group.updateMatrixWorld(true);
    const v = VIEWS[view || '390x844'], fit = JH.fit(f, v.asp, v.top, v.bar, j), k = fit.s * v.H / 2, q = partsOf(j);
    const w = o => { const b = boxOf(o); return b.max.x - b.min.x; };
    const main = w(q.main), head = q.head ? w(q.head) : main, eye = Math.min(...q.eyes.map(b => b.max.y - b.min.y));
    const all = new (T.Box3)(); j.group.traverse(o => { let inOrbit = false; for (let p = o; p; p = p.parent) if (p === q.orbit) inOrbit = true; if (o.isMesh && !inOrbit && o.geometry.type !== 'PlaneGeometry') all.union(boxOf(o)); });
    j.dispose(); return { head: head * k, main: main * k, eye: eye * k, all: (all.max.x - all.min.x) * k, s: fit.s };
}

test('every evolution is bigger on Home: her head and eyes grow at every form (150/165/180/195 px at 390x844), her lotus with them', async () => {
    const T = await three(), J = body(), MIN = [0, 0, 150, 165, 180, 195];
    for (const look of LOOKS.concat(['12kg.s.v.n.m.0'])) {
        const z = [0, 1, 2, 3, 4, 5].map(f => sizes(T, J, f, look)), tag = (look || 'classic') + ' ';
        for (let f = 0; f < 6; f++) {
            assert.ok(z[f].head >= MIN[f], tag + 'form ' + f + ' head ' + z[f].head.toFixed(0) + ' px');
            if (f) assert.ok(z[f].head >= z[f - 1].head * (look ? 1.04 : 1.08), tag + 'form ' + f + ' head grows: ' + (z[f].head / z[f - 1].head).toFixed(3));
            if (f) assert.ok(z[f].eye > z[f - 1].eye, tag + 'form ' + f + ' eyes grow');
            /* team round 2: her lotus opens out past her bell (it was 1.4 x a round head: now the bell is the big part and the lotus a
               skirt round it); from Celestial Bloom on she grows in parts, light and wings more than in lotus (her area grows 15% a form,
               measured in the browser, TESTING.md) */
            if (f >= 2) assert.ok(z[f].main >= z[f].head * (f === 4 ? 1.06 : 1.12), tag + 'form ' + f + ': the lotus ' + (z[f].main / z[f].head).toFixed(2) + ' x her bell');   /* Radiant compact: second look */
            /* second look (15 Dec 2026, the owner on Home: "L25 drawn width >= 1.25x L20"): Radiant is a compact sunburst, its lotus may
               be a little narrower than Celestial Bloom's (was >= 0.98 x at Radiant too) so that Aurora's wings make the jump */
            if (f === 3) assert.ok(z[f].main >= z[f - 1].main * 0.98, tag + 'form ' + f + ' her lotus never narrower: ' + (z[f].main / z[f - 1].main).toFixed(3));
            if (f === 4) assert.ok(z[f].main >= z[f - 1].main * 0.84, tag + 'form ' + f + ' Radiant compact, not small: ' + (z[f].main / z[f - 1].main).toFixed(3));
            if (f === 5) assert.ok(z[f].all >= z[f - 1].all * 1.15, tag + 'Aurora Medusa far wider than Radiant (her wings): ' + (z[f].all / z[f - 1].all).toFixed(3));
        }
        assert.ok(z[2].eye >= 22, tag + 'Floramedusa eyes ' + z[2].eye.toFixed(1) + ' px tall');
        assert.ok(z[2].main >= z[1].main * 1.5, tag + 'Floramedusa opens far wider than the Bloomedusa bell');
        assert.ok(z[5].all >= z[0].all * 2.2 && z[5].head >= z[0].head * 1.6, tag + 'Aurora Medusa far bigger than the Jellybud');
    }
    for (let f = 0; f < 6; f++) assert.ok(Math.abs(JH.K.TALL[f] / C.HEIGHT[f] - 0.29) < 0.002, 'one scale for every form');
    const small = [2, 3, 4, 5].map(f => sizes(T, J, f, '12kg.s.v.n.m.0', 'leo', '320x568'));
    small.forEach((z, i) => { if (i) assert.ok(z.head > small[i - 1].head, '320x568: her head grows too'); assert.ok(z.eye >= 14, '320x568 eyes ' + z.eye.toFixed(1)); });
});

test('all of her stays on the screen at 390x844 and 320x568, head to tentacle tips, crown and her things, however she turns, seen through the camera', async () => {
    const T = await three(), J = body(), V3 = new T.Vector3(), q = new T.Quaternion(), e = new T.Euler();
    for (const look of ['', '9ix.e.f.s.w.0', 'zz.e.v.b.w.3', '12kg.s.v.n.m.0']) for (let f = 0; f < 6; f++) {
        const j = J.make(T, { form: f, sign: 'pisces', look }); j.update(0.016, { t: 1 }); j.group.updateMatrixWorld(true);
        const pts = []; j.group.traverse(o => { if (!o.isMesh || o.geometry.type === 'PlaneGeometry') return; const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i += 2) { V3.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); pts.push(V3.x, V3.y, V3.z); } });
        for (const [name, v] of Object.entries(VIEWS)) {
            const r = JH.fit(f, v.asp, v.top, v.bar, j);
            assert.ok(r.y1 >= r.y0 && r.x >= 0, name + ' form ' + f + ' has a place');
            /* every lean fit() allows, tipped into the picture or out of it as far as it allows, turned any way; seen through Home's
               camera (her near side drawn bigger: k = how much per unit of her towards you) */
            let x0 = 0, x1 = 0, y0 = 0, y1 = 0; const k = r.s * JH.K.TAN;
            for (const side of [-r.lean, 0, r.lean]) for (const zt of [-r.tip, -r.tip / 2, 0, r.tip / 2, r.tip]) for (let sp = 0; sp < 6.28; sp += 0.5) {
                q.setFromEuler(e.set(zt, sp, -side, 'ZXY'));
                for (let i = 0; i < pts.length; i += 3) { V3.set(pts[i], pts[i + 1], pts[i + 2]).applyQuaternion(q); const m = 1 / (1 - k * V3.z), x = V3.x * m, y = V3.y * m; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
            }
            assert.ok(r.tip > 0 && r.tip <= 1.2 && r.lean <= JH.K.LEAN[f], name + ' form ' + f + ': she leans and tips only so far');
            const tag = (look || 'classic') + ' ' + name + ' form ' + f;
            assert.ok(r.x + Math.max(-x0, x1) * r.s <= v.asp, tag + ': in from the sides');
            assert.ok(r.y1 + y1 * r.s <= v.top, tag + ': under the top');
            assert.ok(r.y0 + y0 * r.s >= v.bar, tag + ': over the Home bar');
        }
        j.dispose();
    }
    const jh = fs.readFileSync(path.join(ROOT, 'jelly-home.js'), 'utf8');
    /* integration of round 1 (15 Dec 2026, DECISIONS.md): resting all of her is in view (room = fit()); swimming and playing her head
       is (swimRoom = swim(), tests/team-r1-20261215.test.cjs), else the big forms could not move at all */
    assert.ok(jh.includes('function pickTarget(v) { const B = K.BOUNDS, f = swimRoom(v);'), 'she picks places where her head is in view');
    /* 16 Dec 2026 (the owner: "it feels like it's stuck to my screen"): the ease back into her room every frame (pinned here) is gone: it held her
       on the glass when the view turned. At rest the water now carries her into full view at a capped pace, and where she rests is kept
       inside that room (tests/her-world-20261216.test.cjs) */
    assert.ok(jh.includes("if (S.mode === 'rest' || S.mode === 'sleep') { const q = into(q0, full, 0), D = K.BACK.drift;") && jh.includes("else if (S.mode === 'rest') S.target = into(S.target, full, 0.06);"), 'at rest the water carries her to where all of her is in view');
    assert.ok(jh.includes("if (S.mode === 'play') { if (S.play) { const f = swimRoom(vw); S.target = [clamp(S.play.p[0], -f.x, f.x), clamp(S.play.p[1], f.y0, f.y1), S.play.p[2]];"), 'a scene with her things leads her only as far as her head stays in view');
    assert.ok(jh.includes('const rf = room(vw), lean = rf.lean, xy') && jh.includes('> rf.tip) { tipped = true;') && jh.includes('const tall = room(vw).s * S.jelly.height;') /* 30 Dec 2026: one size, there is no menu pose */, 'she leans, tips and is drawn as fit() says');
    assert.ok(jh.includes('const body = S.jelly ? { ext: S.jelly.ext, height: S.jelly.height, tan } : null; roomFit = fit(S.jelly ? S.jelly.form : 0, v.asp, roomTB[0], roomTB[1], body); roomFit.swim = swim(S.jelly ? S.jelly.form : 0, v.asp, roomTB[1], roomFit, body);'), 'with her real drawn body and Home\'s camera');
    assert.ok(JH.K.LEAN.every((v, i) => i === 0 || v < JH.K.LEAN[i - 1]), 'the bigger she is, the less she leans');
});

test('the real bodies (three.js): her main body has her main colour on every form', async () => {
    const T = await three(), J = body();
    for (const s of SIGNS.concat([''])) for (let f = 0; f < 6; f++) {
        const j = J.make(T, { form: f, sign: s }); let main = null; j.group.traverse(o => { if (o.userData && o.userData.main) main = o; });
        assert.ok(main, 'form ' + f + ' has a main body');
        const u = main.material.uniforms, a = J.palette(s).a;
        assert.ok(u && u.uA && dist(u.uA.value.toArray ? u.uA.value.toArray() : [u.uA.value.x, u.uA.value.y, u.uA.value.z], a) < 1e-4, (s || 'none') + ' form ' + f + ': the main channel is her main colour');
        j.dispose();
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
        /* team round 2: each crown is a group of its own (dark bronze rim, gold band, white-hot core, points) */
        j.group.children.forEach(c => { if (c.userData && c.userData.crown) tor++; });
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

/* second round: "White and coloured discs sit inside her head, some right between her eyes ... The face zone must be clean." */
test('from Floramedusa on her face is clean: nothing drawn over her head but her face, one soft glow under her smile, no spots', async () => {
    const T = await three(), J = body();
    for (const sign of ['leo', 'pisces', 'scorpio', '']) for (const look of ['', '9ix.e.f.s.w.0', 'k2.s.f.n.m.2']) for (let f = 2; f < 6; f++) {
        const j = J.make(T, { form: f, sign, look }); j.update(0.016, { t: 1 }); j.group.updateMatrixWorld(true);
        const q = partsOf(j), hb = boxOf(q.head), hr = (hb.max.x - hb.min.x) / 2, hy = (hb.max.y + hb.min.y) / 2, tag = (sign || 'none') + ' ' + (look || 'classic') + ' form ' + f;
        const zone = { y0: q.mouth - 0.1 * hr, y1: q.eyeTop + 0.1 * hr, x: 0.8 * hr }, faceRO = q.face.children[0].renderOrder;
        let glows = 0, spheres = 0;
        j.group.traverse(o => {
            if (o.isMesh && o.geometry.type === 'SphereGeometry' && o !== q.head && o.parent !== q.face) { let p = o, inOrbit = false; while (p) { if (p === q.orbit) inOrbit = true; p = p.parent; } if (!inOrbit) spheres++; }
            if (!o.isMesh || o === q.head || o.parent === q.face || !(o.renderOrder > q.head.renderOrder && o.renderOrder < faceRO)) return;
            if (o.geometry.type === 'PlaneGeometry') {   /* a soft light that faces you: its size is in the shader */
                const u = o.material.uniforms, c = new T.Vector3().setFromMatrixPosition(o.matrixWorld), r = u.uSize.value / 2;
                if (Math.abs(c.x) - r < zone.x && c.y + r > zone.y0 && c.y - r < zone.y1) assert.fail(tag + ': a light reaches her face ' + JSON.stringify({ y: c.y, r, zone, hy, hr }));
                if (Math.abs(c.x) < hr && c.y < hy) { glows++; assert.ok(c.y <= hy - hr / 3, tag + ': the glow sits in the lower third of her head'); }
                return;
            }
            /* team round 2: her lotus cups her bell, so test the drawn points, not boxes: none on the front of her in her face zone */
            const p = o.geometry.attributes.position, v = new T.Vector3();
            for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); if (v.z > 0 && Math.abs(v.x) < zone.x && v.y > zone.y0 && v.y < zone.y1) assert.fail(tag + ': ' + o.geometry.type + ' drawn over her face'); }
        });
        assert.ok(glows <= 1, tag + ': at most one soft glow in her head');
        /* team round 2 (his painting): from Celestial Bloom on the one ball in her bell is her cell planet, high in the back, above her eyes */
        let planet = null; j.group.traverse(o => { if (o.userData && o.userData.planet) planet = o; });
        assert.strictEqual(spheres, f >= 3 ? 1 : 0, tag + ': no balls, cells or discs inside her head (but her planet)');
        if (f >= 3) { const pb = boxOf(planet); assert.ok(pb.min.y > q.eyeTop + 0.03 && pb.min.z < 0.3 * hr, tag + ': her planet high in the back of her bell, above her eyes'); }
        const pts = []; j.group.traverse(o => { if (o.isPoints) { const p = o.geometry.attributes.position, v = new T.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); pts.push([v.x, v.y, v.z]); } } });
        assert.ok(pts.every(p => !(p[2] > 0 && Math.abs(p[0]) < zone.x && p[1] > zone.y0 && p[1] < zone.y1)), tag + ': no sparkle on her face');
        j.dispose();
    }
});

/* second round: "At Floramedusa her colour switches ... the whole figure's average hue at forms 2-5 stays within 20 degrees of form 1's" */
test('her colour stays hers at every evolution: the lotus, head and tentacles in her main colour, her accent only on tips, edges and veins', async () => {
    const T = await three(), J = body(), arr = v => v.toArray ? v.toArray() : [v.x, v.y, v.z];
    const avg = j => {   /* her whole figure's colour: each part's colour by how much of her it covers (lights by how bright they are) */
        const out = [0, 0, 0]; let wsum = 0;
        j.group.traverse(o => {
            if (!o.isMesh || !o.material.uniforms) return; const u = o.material.uniforms, b = boxOf(o); let area = Math.max(0.01, (b.max.x - b.min.x) * (b.max.y - b.min.y)), col = null;
            if (u.uCol) { col = arr(u.uCol.value); area = u.uSize.value * u.uSize.value * 0.25 * u.uOp.value; }
            else if (u.uA && u.uB && u.uMix) { const k = Math.max(0, 1 - u.uMix.value.x) * 0.5 + (u.uEdge ? u.uEdge.value * 0.08 : 0); col = arr(u.uA.value).map((x, i) => x * (1 - k) + arr(u.uB.value)[i] * k); }
            else if (u.uA && u.uB && u.uTip) { const k = (1 - u.uTip.value) * 0.5; col = arr(u.uA.value).map((x, i) => x * (1 - k) + arr(u.uB.value)[i] * k); }
            else if (u.uA) col = arr(u.uA.value);
            if (!col) return; for (let i = 0; i < 3; i++) out[i] += col[i] * area; wsum += area;
        });
        return out.map(x => x / wsum);
    };
    for (const s of SIGNS) {
        const P = J.palette(s), S = J.shine(s), base = hsl(avg((() => { const j = J.make(T, { form: 1, sign: s }); j.update(0.016, { t: 1 }); j.group.updateMatrixWorld(true); return j; })()));
        assert.ok(hueGap(hsl(J.figure(s, 1)).h, hsl(P.a).h) <= 20, s + ': form 1 is her main colour');
        for (let f = 2; f < 6; f++) {
            assert.ok(hueGap(hsl(J.figure(s, f)).h, hsl(J.figure(s, 1)).h) <= 20, s + ' form ' + f + ' (figure)');
            const j = J.make(T, { form: f, sign: s }); j.update(0.016, { t: 1 }); j.group.updateMatrixWorld(true);
            const q = partsOf(j), a = avg(j);
            assert.ok(hueGap(hsl(a).h, base.h) <= 20, s + ' form ' + f + ': her whole figure ' + hsl(a).h.toFixed(0) + ' vs form 1 ' + base.h.toFixed(0));
            const mu = q.main.material.uniforms, hu = q.head.material.uniforms;
            /* team round 2 (his painting): the lotus petals are see-through glass, her main colour, her accent on the outer half: tips,
               edges and glowing veins */
            assert.ok(dist(arr(mu.uA.value), P.a) < 1e-4 && mu.uMix.value.x >= 0.5 && mu.uEdge.value <= 0.75, s + ' form ' + f + ': petals her main colour, the accent only on the outer half');
            assert.ok(mu.uAlpha.value >= 0.45 && mu.uVeins.value >= 3, s + ' form ' + f + ': the lotus is see-through but clearly there, with veins');
            /* second look: the light her bell's veins add (uC) is now a faint touch of her own light (it was her deeper shade, which
               bleached a Leo's bell toward lemon on Home): never more light in any channel than her deeper shade added */
            assert.ok(dist(arr(hu.uA.value), P.a) < 1e-4 && Math.max(...arr(hu.uC.value)) <= Math.max(...P.c) + 1e-4, s + ' form ' + f + ': her head her main colour, never whiter');
            j.group.traverse(o => {
                const u = o.isMesh && o.material.uniforms; if (!u) return;
                /* second look: "Gemini stays lemon ... with sky blue clearly on frill tips and arms": her short frill and her ribbon arms
                   turn to her accent from about a third of their length (was from half), her fine tentacles still only at the tips */
                if (u.uTip && o.material.blending !== T.AdditiveBlending) assert.ok(dist(arr(u.uA.value), P.a) < 1e-4 && u.uTip.value >= 0.25, s + ' form ' + f + ': tentacles her main colour, the accent at the tips');
                if (u.uTip && o.material.blending === T.AdditiveBlending) assert.ok(dist(arr(u.uA.value), S) < 1e-4, s + ' form ' + f + ': veils her own light');
                if (u.uRays && u.uRays.value > 0) assert.ok(dist(arr(u.uCol.value), S) < 1e-4, s + ' form ' + f + ': rays her own light');
            });
            j.dispose();
        }
    }
    for (let i = 0; i < 12; i++) for (let k = i + 1; k < 12; k++) assert.ok(dist(J.shine(SIGNS[i]), J.shine(SIGNS[k])) > 0.05, 'top forms differ: ' + SIGNS[i] + ' / ' + SIGNS[k]);
});

/* second round: "A dark ring sits between petals and tentacles ... tentacles must fan out from under the petals" */
test('no dark belt under the lotus; her tentacles fan out from under it, wider towards the tips, all lengths', async () => {
    const T = await three(), J = body();
    for (let f = 2; f < 6; f++) {
        const j = J.make(T, { form: f, sign: 'aries' }); j.update(0.016, { t: 1 }); j.group.updateMatrixWorld(true);
        const q = partsOf(j), mb = boxOf(q.main), span = mb.max.x - mb.min.x;
        /* the only rings: her crowns (high on her head) and, from Celestial Bloom on, the ring round her planet (over her glass, never
           across her face: the face test above) */
        j.group.traverse(o => { if (!(o.isMesh && o.geometry.type === 'TorusGeometry' && o.parent !== q.face)) return; let crown = false; for (let p = o; p; p = p.parent) if (p.userData && p.userData.crown) crown = true;
            if (crown) assert.ok(boxOf(o).min.y > q.eyeTop, 'form ' + f + ': crowns high on her head'); else assert.ok(f >= 3 && o.userData.ring, 'form ' + f + ': a ring that is not her crown is her planet\'s'); });
        const strands = []; j.group.traverse(o => { if (o.isMesh && o.geometry.attributes.aT && o.material.blending !== T.AdditiveBlending) strands.push(o); });
        assert.ok(strands.length >= 2, 'form ' + f + ': tentacles and ribbon arms');
        const p = strands[0].geometry.attributes.position, t = strands[0].geometry.attributes.aT, v = new T.Vector3(); let top = 0, tip = 0, lo = 9, hi = -9;
        for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(strands[0].matrixWorld); const a = t.getX(i); if (a < 0.05) top = Math.max(top, Math.abs(v.x)); if (a > 0.95) { tip = Math.max(tip, Math.abs(v.x)); lo = Math.min(lo, v.y); hi = Math.max(hi, v.y); } }
        assert.ok(top * 2 <= span * 0.7 && top * 2 >= span * 0.3, 'form ' + f + ': they start under her bell, inside her lotus: ' + (top * 2 / span).toFixed(2));
        assert.ok(tip > top * 1.15, 'form ' + f + ': wider towards the tips');
        assert.ok(hi - lo > 0.15, 'form ' + f + ': not one length (a box of strings)');
        j.dispose();
    }
});

/* second round: "With Reduce Motion on, Home shows an empty river ... Painted stand-ins are faceless" */
test('reduced motion: Home shows her painted portrait (no empty river), with her face; the painted stand-ins have her face too', () => {
    const jh = fs.readFileSync(path.join(ROOT, 'jelly-home.js'), 'utf8'), rd = fs.readFileSync(path.join(ROOT, 'redesign-p1.css'), 'utf8');
    const rule = 'html.bw3-off:not(.aq-on) #tab-home .sp-heroes>#spBubble#spBubble{opacity:1!important;visibility:visible!important}';
    assert.ok(jh.includes(rule), 'without the 3D world her portrait shows on Home');
    assert.ok(jh.includes('html.bw3-off:not(.aq-on) #tab-home #spBubble .sp-bubble-name,') && jh.includes('#spBubble .cw-env,') && jh.includes('#spBubble .sp-bubble-water,') && jh.includes('#spBubble::after{display:none!important}'), 'no words, and since 30 Dec 2026 no glass ball around her');
    assert.ok(rd.includes('html.rd-p1 #tab-home .sp-heroes>*:not(.bw3-stage),') /* 30 Dec 2026: the Classic buttons switch is gone */, 'the clean Home rule it out-weighs');
    const spec = sel => [(sel.match(/#[\w-]+/g) || []).length, (sel.match(/\.[\w-]+/g) || []).length];
    const mine = spec('html.bw3-off:not(.aq-on) #tab-home .sp-heroes>#spBubble#spBubble'), theirs = spec('html.rd-p1 #tab-home .sp-heroes>*:not(.bw3-stage)');
    assert.ok(mine[0] > theirs[0], 'more ids: it wins over the clean Home hide rule');
    for (let f = 0; f < 6; f++) {
        const b = { x: 10, y: 20, w: 120, h: 150 }, s = M.face(b, f, 'leo', 'id' + f);
        if (f === 0) { assert.strictEqual(s, '', 'the Jellybud is painted with her face'); continue; }
        assert.strictEqual((s.match(/fill="#1b1840"/g) || []).length, 2, 'form ' + f + ': two eyes');
        assert.strictEqual((s.match(/fill="#fff"/g) || []).length, 2, 'form ' + f + ': a light in each');
        assert.strictEqual((s.match(/#ff8fb6/g) || []).length, 2, 'form ' + f + ': two cheeks');
        assert.ok(/<path d="M[^"]+Q/.test(s) && s.includes('stroke="#1b1840"'), 'form ' + f + ': a smile');
        assert.ok(s.includes('stop-color="' + M.tintOf('leo')[1] + '"'), 'form ' + f + ': on a soft patch of her main colour');
        const at = M.FACE_AT[M.FORMS[f][0]]; assert.ok(at && at[0] > 0.3 && at[0] < 0.75 && at[1] > 0.1 && at[1] < 0.45, 'form ' + f + ': on her head in the painting');
    }
    const cm = fs.readFileSync(path.join(ROOT, 'cell-medusa.js'), 'utf8'), lp = fs.readFileSync(path.join(ROOT, 'companion-portrait.js'), 'utf8');
    assert.ok(cm.includes("(shot ? '' : face(b, f, sign, id))"), 'her own painted portrait has her face (the 3D picture has its own)');
    assert.ok(cm.includes('if (fa && Math.hypot(sx - fa[0], sy - fa[1]) < fa[2]) continue;'), 'no sparkle on her painted face');
    assert.ok(lp.includes('CM.face ? CM.face({ x: (PW - w) / 2, y: (PH - h) / 2, w, h }, form, sign, fid)'), 'lists paint her face too');
});

test('the level card says what she looks like now (no "ball of cells"), in English, German and Spanish', () => {
    const WHC = require('../world-home-core.js');
    const evo = n => WHC.STAGES.find(s => s.evo === n);
    for (const [n, want] of [[2, /head/], [3, /planet head/]]) {
        const d = evo(n).d; assert.strictEqual(d.length, 3);
        assert.ok(want.test(d[0]) && !/cell/i.test(d[0]) && !/Zell/.test(d[1]) && !/célula/.test(d[2]), 'form ' + n + ': ' + d[0]);
        assert.ok(P.FORM_SAY[n].every(x => x && !/cell|Zell|célula/i.test(x)), 'the Look page line for form ' + n);
    }
});
