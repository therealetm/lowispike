'use strict';
/* 14 Dec 2026, Emmanuel: "level 1 of the companion should actually be level 2 ... with the eyes and everything ... the egg look,
   we're nuking it ... they start off with the jellyfish ... and then you create another level above" and "every jellyfish looks
   different, meaning that the shape is a little bit different and the things that orb around it and the color that they get ...
   based on their birthday and their personality type. And that then stays consistent as they evolve."
   - No Puffcell egg: levels 1-4 are the Jellybud (with her face), every form one level band earlier, Aurora Medusa at level 25.
   - cell-jelly-3d.js look(): from the visual-only look code (personal seed, the personality type's traits, the sign's element) her
     own shade, bell, arms, eyes and the little things circling her; the numbers never depend on the form. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..'), R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const J = require('../cell-jelly-3d.js'), P = require('../companion-portrait.js'), M = require('../cell-medusa.js'), WHC = require('../world-home-core.js');
let T3 = null;
async function three() { if (!T3) T3 = await import(path.join(ROOT, 'vendor/three-0.160.1.module.min.js')); return T3; }
const SIX = ['Jellybud', 'Bloomedusa', 'Floramedusa', 'Celestial Bloom', 'Radiant Celestial Bloom', 'Aurora Medusa'];

test('one list of six forms everywhere, starting with the Jellybud and ending with Aurora Medusa', () => {
    assert.deepStrictEqual(J.FORMS, SIX);
    assert.deepStrictEqual(P.FORM_NAME, SIX);
    assert.deepStrictEqual(M.FORMS.map(f => f[1]), SIX);
    assert.match(R('companion-core.js'), /const FORM6 = \['Jellybud', 'Bloomedusa', 'Floramedusa', 'Celestial Bloom', 'Radiant Celestial Bloom', 'Aurora Medusa'\];/);
    assert.strictEqual(P.FORM_SAY.length, 6);
    for (const l of [0, 1, 2]) assert.strictEqual(new Set(P.FORM_SAY.map(x => x[l])).size, 6);
});

test('the level table: levels 1-4 are the Jellybud, level 25 Aurora Medusa, XP unchanged, nothing says egg or glass bud', () => {
    const want = L => SIX[L >= 25 ? 5 : Math.floor(L / 5)];
    WHC.STAGES.forEach((s, i) => { for (const l of [0, 1, 2]) assert.strictEqual(s.n[l], want(i + 1), 'level ' + (i + 1)); });
    assert.deepStrictEqual(WHC.STAGES.map(s => s.xp), [0, 100, 300, 700, 1500, 3000, 5000, 7500, 10500, 14000, 17500, 21200, 25100, 29200, 33500, 38000, 42700, 47600, 52700, 58000, 63500, 69200, 75100, 81200, 87500]);
    assert.deepStrictEqual(WHC.EVO_LEVELS, [5, 10, 15, 20, 25]);
    WHC.STAGES.forEach(s => s.d.forEach(x => assert.doesNotMatch(x, /glass bud|Glasknospe|brote de cristal|Puffcell/i, x)));
    assert.strictEqual(WHC.STAGES[0].d[0], 'A soft dome with a face and a frill.');
    assert.match(WHC.STAGES[24].d[0], /northern light/);
});

test('no Puffcell left in what the app shows or draws (his egg painting is gone too)', () => {
    for (const f of ['cell-jelly-3d.js', 'companion-portrait.js', 'cell-medusa.js', 'companion-core.js', 'herb-tamagotchi.js', 'jelly-talk.js', 'companion.js'])
        assert.doesNotMatch(R(f).replace(/\/\*[\s\S]*?\*\//g, ''), /'Puffcell/, f);
    assert.deepStrictEqual(M.ART_KEYS, ['f2', 'f3', 'f4', 'f5']);
    const t = R('herb-tamagotchi.js');
    assert.match(t, /cmPow0:\['Jellybud: /); assert.match(t, /cmPow5:\['Aurora Medusa: [^']+','Aurora Medusa: [^']+','Aurora Medusa: [^']+'\]/);
});

test('her look code: a genome or a shared look gives the same code here and in the portraits, and back', () => {
    const g = { sd: 40000, sh: 'edge', sy: 'free', pt: 'star', au: 'wide', el: 'water', a: '#ffffff', st: 3 };
    const k = J.lookKey(g);
    assert.strictEqual(k, (40000).toString(36) + '.e.f.s.w.1');
    assert.strictEqual(P.lookOf(g), k, 'the portraits make the same code');
    assert.deepStrictEqual(J.parseLook(k), { sd: 40000, sh: 'edge', sy: 'free', pt: 'star', au: 'wide', el: 'water' });
    assert.strictEqual(J.lookKey(Object.assign({}, g, { st: 9 })), k, 'growing never changes it');
    assert.strictEqual(J.lookKey(null), ''); assert.strictEqual(P.lookOf(null), ''); assert.strictEqual(J.parseLook('nope'), null);
    for (let i = 0; i < 50; i++) { const h = { sd: i * 1311 % 65536, sh: i % 2 ? 'edge' : 'soft', sy: i % 3 ? 'even' : 'free', pt: ['none', 'band', 'star'][i % 3], au: ['mid', 'wide', 'close'][i % 3], el: ['fire', 'water', 'air', 'earth', 'spirit'][i % 5] }; assert.strictEqual(P.lookOf(h), J.lookKey(h)); assert.deepStrictEqual(J.parseLook(J.lookKey(h)), h); }
});

test('a picture key carries the look (so two people never share a picture); a broken look is left out', () => {
    assert.strictEqual(P.keyOf(0, 'leo', 'ab.s.v.n.m.0'), '0:leo:ab.s.v.n.m.0');
    assert.strictEqual(P.keyOf(0, 'leo', ''), '0:leo');
    assert.strictEqual(P.keyOf(0, 'leo', 'x"]<b>'), '0:leo');
    assert.strictEqual(P.keyOf(7, 'nosign', 'ab.s.v.n.m.0'), '5:none:ab.s.v.n.m.0');   /* 15 Dec 2026: no sign = none (calm pearl), not Pisces */
});

test('look(): no look = the classic body; every look is the same on every call; numbers stay in their ranges', () => {
    const c = J.look('');
    assert.deepStrictEqual([c.hue, c.wide, c.tall, c.lobes, c.petal, c.edge, c.arms, c.reach, c.seed, c.eye, c.gap], [0, 1, 1, 9, 0, 0, 1, 1, 0, 1, 1]);
    for (let sd = 0; sd < 65536; sd += 997) {
        const k = sd.toString(36) + '.s.v.n.m.0', a = J.look(k), b = J.look(k);
        assert.deepStrictEqual(a, b);
        assert.ok(a.hue >= -12 && a.hue <= 12 && a.wide >= 0.9 && a.wide <= 1.1 && a.tall >= 0.9 && a.tall <= 1.12, k);
        assert.ok(a.lobes >= 7 && a.lobes <= 11 && a.petal >= -1 && a.petal <= 1 && a.arms >= 0.8 && a.arms <= 1.25 && a.reach >= 0.85 && a.reach <= 1.2, k);
        assert.ok(a.eye >= 0.88 && a.eye <= 1.14 && a.gap >= 0.9 && a.gap <= 1.1 && a.seed >= 1 && a.seed < 2147483647, k);
    }
});

test('every jellyfish looks different: 200 people give (nearly) 200 different bodies', () => {
    const seen = new Set();
    for (let i = 0; i < 200; i++) { const d = J.look(((i * 7919) % 65536).toString(36) + '.s.v.n.m.0'); seen.add([d.hue, d.wide, d.tall, d.lobes, d.arms, d.reach, d.eye].join('|')); }
    assert.ok(seen.size >= 198, 'distinct bodies: ' + seen.size);
});

test('the things circling her follow the personality type, or the star sign\'s element without one', () => {
    const k = (pt, sh, au, sy, el) => J.look('a1.' + sh + '.' + sy + '.' + pt + '.' + au + '.' + el).orb;
    assert.strictEqual(k('s', 's', 'm', 'v', 0).kind, 'star');      /* N + F */
    assert.strictEqual(k('s', 'e', 'm', 'v', 0).kind, 'crystal');   /* N + T */
    assert.strictEqual(k('b', 's', 'm', 'v', 0).kind, 'pearl');     /* S + F */
    assert.strictEqual(k('b', 'e', 'm', 'v', 0).kind, 'ring');      /* S + T */
    assert.deepStrictEqual([0, 1, 2, 3, 4].map(el => k('n', 's', 'm', 'v', el).kind), ['star', 'pearl', 'ring', 'crystal', 'pearl']);
    const wide = k('s', 's', 'w', 'v', 0), close = k('s', 's', 'c', 'v', 0);
    assert.ok(wide.n >= 6 && close.n <= 4 && wide.r > close.r && Math.abs(wide.spin) > Math.abs(close.spin), 'outgoing: more, further out, quicker');
    assert.strictEqual(k('s', 's', 'm', 'v', 0).even, true); assert.strictEqual(k('s', 's', 'm', 'f', 0).even, false);
});

test('in three.js: the same look gives the same circling things in all six forms; the Jellybud keeps her face; Aurora has two crowns', async () => {
    const T = await three(), page = { window: {}, document: { createElement: () => ({ getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} }) }) } };
    vm.createContext(page); vm.runInContext(R('cell-jelly-3d.js'), page);
    const CJ = page.window.LowiCellJelly, look = 'q1.e.f.s.w.3', d = J.look(look);
    const kinds = { star: 'ShapeGeometry', crystal: 'OctahedronGeometry', ring: 'TorusGeometry', pearl: 'SphereGeometry' };
    for (let f = 0; f < 6; f++) {
        const j = CJ.make(T, { form: f, sign: 'leo', look });
        assert.strictEqual(j.look, look);
        const orbit = j.group.children.find(c => c.isGroup && c.children.length === d.orb.n && c.children.every(p => p.isGroup && p.children.length === 1));
        assert.ok(orbit, 'form ' + f + ': her ' + d.orb.n + ' things');
        orbit.children.forEach(p => assert.strictEqual(p.children[0].geometry.type, kinds[d.orb.kind]));
        /* team round 2: each crown is its own group (dark bronze rim, gold band, white-hot core, points); the planet's ring is no crown */
        let torus = 0; j.group.children.forEach(o => { if (o.userData && o.userData.crown) torus++; });
        assert.strictEqual(torus, f === 5 ? 2 : f === 4 ? 1 : 0, 'crowns in form ' + f);
        let face = null; j.group.traverse(o => { if (!face && o.isGroup && o !== j.group && o !== orbit && o.children.length === 7 && o.children.every(c => c.isMesh)) face = o; });
        if (f === 0) assert.ok(face, 'the Jellybud has her face');
        j.update(0.016, { t: 2 }); j.dispose();
    }
    const a = CJ.make(T, { form: 0, sign: 'leo', look: 'aa.s.v.n.m.0' }), b = CJ.make(T, { form: 0, sign: 'leo', look: 'zz.s.v.n.m.0' });
    const eye = j => { let r = 0; j.group.traverse(o => { if (o.isMesh && o.geometry.type === 'SphereGeometry' && o.geometry.parameters.widthSegments === 16) r = o.geometry.parameters.radius; }); return r; };
    assert.notStrictEqual(eye(a), eye(b), 'two people, two pairs of eyes');
    assert.strictEqual(CJ.make(T, { form: 0, sign: 'leo' }).look, '', 'no look: the classic body');
});

test('Home, the ride, the camera, her portraits and her painted picture all draw her with her own look', () => {
    const jh = R('jelly-home.js'), cam = R('companion-cam.js'), cp = R('companion-portrait.js'), cm = R('cell-medusa.js');
    assert.ok(jh.includes("return { form: W.LowiCellJelly.formFor(lv), sign, look: lookC.v };") && jh.includes('now - lookC.t > 2000'), 'read at most every 2 s');
    assert.strictEqual((jh.match(/make\((?:S\.THREE|T), \{ form: w\.form, sign: w\.sign, look: w\.look, renderOrder: 70 \}\)/g) || []).length, 2);
    assert.strictEqual((jh.match(/key = w\.form \+ ':' \+ w\.sign \+ ':' \+ w\.look;/g) || []).length, 2);
    assert.ok(cam.includes('J.make(TH, { form: who.form, sign: who.sign, look: who.look, renderOrder: 10 })'));
    assert.ok(cp.includes("const jelly = J.make(T, { form, sign, look, renderOrder: 1 });") && cp.includes('look: m.look }'));
    assert.ok(cm.includes("P.keyOf(f, String(sign || '').toLowerCase(), look || '')") && cm.includes('sign(), look());'));
    assert.ok(R('companion.js').includes("if (P.own) return P.own('cfp' + i, { level: P.FORM_LV[i], sign: sg });"), 'her look page: all six of her forms are her own');
});
