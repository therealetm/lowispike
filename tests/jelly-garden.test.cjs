/* jelly-garden.js (9 Dec 2026, Emmanuel: "what happened to the Animal Crossing logic ... plant and make their home even more unique ...
   use the credits to buy stuff for their own home, to grow biopunk style"). The garden at Home in her aquarium: seeds that grow over
   real days, cell butterflies, colour drops for the water, the stones and the leaves, bought with sunbeams (never XP). */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const G = require('../jelly-garden.js');
const THINGS = require('../jelly-things.js');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

const day = (base, n) => G.dayAdd(base, n);
const TODAY = '2026-12-09';

test('a new garden: one key, version 1, a gift seed, nothing spent', () => {
    assert.strictEqual(G.KEY, 'lowi.garden.v1');
    const g = G.parse(null);
    assert.strictEqual(g.v, 1); assert.deepStrictEqual(g.plants, []); assert.strictEqual(g.bag.flower, 1); assert.strictEqual(g.spent, 0); assert.strictEqual(G.balance(g), 0);
    for (const bad of ['', '{', '[]', '42', 'null', JSON.stringify({ plants: 'x', bag: 5, own: {}, on: [], bank: 'x' })]) { const p = G.parse(bad); assert.strictEqual(p.v, 1); assert.ok(Array.isArray(p.plants)); }
});

test('what is kept is cleaned, never trusted', () => {
    const raw = { plants: [{ id: 'p1', k: 'flower', x: 0.5, z: -3, g: 4, at: '2026-12-01', last: '2026-12-08', s: 2 }, { id: 'p1', k: 'fern', x: 0, z: -3 }, { id: 'p2', k: 'tree', x: 0, z: -3 }, { id: 'zz', k: 'moss', x: 0, z: -3 }, { id: 'p3', k: 'moss', x: 0, z: -99 }, { id: 'p4', k: 'coral', x: 1, z: -2, g: 1e9 }],
        bag: { flower: -4, fern: 1e9, moss: 'x' }, flies: 99, own: ['water:rose', 'water:rose', 'water:black', 'leaf:pink'], on: { water: 'rose', stone: 'moon', leaf: 'ice' }, spent: -5, bank: { base: 3, days: { '2026-12-08': 7, 'bad': 9, '2026-12-07': -2 } } };
    const g = G.parse(JSON.stringify(raw));
    assert.deepStrictEqual(g.plants.map(p => p.id), ['p1', 'p4']);
    assert.strictEqual(g.plants[1].g, 99);
    assert.deepStrictEqual(g.bag, { flower: 0, fern: 99, moss: 0, coral: 0 });
    assert.strictEqual(g.flies, G.G.FLY_MAX);
    assert.deepStrictEqual(g.own, ['water:rose', 'leaf:pink']);
    assert.deepStrictEqual(g.on, { water: 'rose', stone: '', leaf: '' }, 'only a drop you own can be on');
    assert.strictEqual(g.spent, 0);
    assert.deepStrictEqual(g.bank.days, { '2026-12-08': 7 }); assert.strictEqual(g.bank.base, 3);
    assert.strictEqual(g.n, 5, 'the next plant number is past every kept one');
});

test('sunbeams: each day is that day\'s sun points plus half of what a ride paid; read from the ledger, never written to it', () => {
    const g = G.parse(null);
    const ledger = [
        { ts: new Date(2026, 11, 8, 9).getTime(), amt: 5, src: 'meal' }, { ts: new Date(2026, 11, 8, 12).getTime(), amt: 5, src: 'water' },
        { ts: new Date(2026, 11, 9, 9).getTime(), amt: 7, src: 'ride' }, { day: '2026-12-09', amt: 3, src: 'move' }, { ts: new Date(2026, 11, 10, 9).getTime(), amt: 9, src: 'meal' }
    ];
    const frozen = JSON.stringify(ledger);
    const sun = (list) => list.filter(e => e.src !== 'ride').length * 4;
    assert.strictEqual(G.bankSync(g, ledger, TODAY, sun), true);
    assert.strictEqual(JSON.stringify(ledger), frozen, 'the ledger is only read');
    assert.deepStrictEqual(g.bank.days, { '2026-12-08': 8, '2026-12-09': 4 + 4 }, 'tomorrow does not count yet; a 7 XP ride gives 4');
    assert.strictEqual(G.earned(g), 16);
    /* a day never loses what it once had, and a sun model that throws gives 0, not a crash */
    assert.strictEqual(G.bankSync(g, ledger.slice(0, 1), TODAY, sun), false); assert.strictEqual(G.earned(g), 16);
    assert.strictEqual(G.bankSync(G.parse(null), ledger, TODAY, () => { throw new Error('x'); }), true);
    /* at most DAY_MAX a day from the sun, and a ride gives at most 5 */
    const h = G.parse(null); G.bankSync(h, [{ day: TODAY, amt: 1, src: 'meal' }], TODAY, () => 999); assert.strictEqual(G.earned(h), G.G.DAY_MAX);
    assert.strictEqual(G.rideBeams({ src: 'ride', amt: 10 }), 5); assert.strictEqual(G.rideBeams({ src: 'meal', amt: 10 }), 0);
    /* old days are added up once and never counted again */
    const o = G.parse(null); G.bankSync(o, [{ day: '2026-09-01', amt: 1, src: 'meal' }], '2026-09-01', () => 6);
    G.bankSync(o, [{ day: '2026-09-01', amt: 1, src: 'meal' }], TODAY, () => 6);
    assert.strictEqual(o.bank.base, 6); assert.deepStrictEqual(o.bank.days, {}); assert.strictEqual(G.earned(o), 6);
    G.bankSync(o, [{ day: '2026-09-01', amt: 1, src: 'meal' }], TODAY, () => 6); assert.strictEqual(G.earned(o), 6, 'not twice');
});

test('the shop: prices in sunbeams, short of sunbeams says how many, a drop is yours for good and goes in at once', () => {
    const g = G.parse(null); g.bank.base = 20;
    assert.deepStrictEqual(G.buy(g, 'seed:coral'), { ok: true, price: 6 }); assert.strictEqual(g.bag.coral, 1); assert.strictEqual(G.balance(g), 14);
    assert.strictEqual(G.buy(g, 'fly').ok, true); assert.strictEqual(g.flies, 1);
    assert.strictEqual(G.buy(g, 'drop:water:rose').ok, true); assert.strictEqual(g.on.water, 'rose'); assert.strictEqual(G.balance(g), 0);
    assert.deepStrictEqual(G.buy(g, 'seed:moss'), { ok: false, why: 'beams', need: 3 });
    g.bank.base = 100;
    assert.strictEqual(G.buy(g, 'drop:water:rose').why, 'have');
    assert.strictEqual(G.buy(g, 'seed:tree').why, 'what'); assert.strictEqual(G.buy(g, 'drop:water:black').why, 'what'); assert.strictEqual(G.buy(g, 'xp').why, 'what');
    g.flies = G.G.FLY_MAX; assert.strictEqual(G.buy(g, 'fly').why, 'have');
    assert.strictEqual(G.use(g, 'water', ''), true); assert.strictEqual(g.on.water, '');
    assert.strictEqual(G.use(g, 'water', 'gold'), false, 'not bought'); assert.strictEqual(G.use(g, 'sky', ''), false);
    const t = G.tints(g); assert.deepStrictEqual(t.water, [1, 1, 1, 0]);
    G.use(g, 'water', 'rose'); const w = G.tints(g).water; assert.ok(w[3] > 0.5 && w[0] > w[1], 'rose water in linear light');
    for (const k of G.KIND_IDS) assert.ok(G.KINDS[k].price > 0 && G.KINDS[k].price <= 10);
});

test('growing: one step a day by itself, one more on every healthy day, never backwards, full in the days the page says', () => {
    const p = { id: 'p1', k: 'flower', x: 0, z: -3, g: 0, at: TODAY, last: TODAY, hb: '', s: -1 };
    G.grow(p, TODAY, () => false); assert.strictEqual(p.g, 0); assert.strictEqual(G.stage(p), 0);
    G.grow(p, TODAY, () => true); assert.strictEqual(p.g, 1, 'a healthy action today counts for a seed planted today'); G.grow(p, TODAY, () => true); assert.strictEqual(p.g, 1, 'once a day');
    G.grow(p, day(TODAY, 3), () => false); assert.strictEqual(p.g, 4);
    G.grow(p, day(TODAY, 1), () => true); assert.strictEqual(p.g, 4, 'the clock went back: nothing changes');
    const lazy = { id: 'p2', k: 'flower', x: 0, z: -3, g: 0, at: TODAY, last: TODAY, hb: '' }, busy = Object.assign({}, lazy);
    const f = G.fullIn('flower');
    G.grow(lazy, day(TODAY, f[1]), () => false); assert.strictEqual(G.stage(lazy), 3);
    G.grow(busy, day(TODAY, f[0]), () => true); assert.strictEqual(G.stage(busy), 3);
    for (const k of G.KIND_IDS) { const n = G.KINDS[k].need; assert.strictEqual(n.length, 4); assert.ok(n[1] < n[2] && n[2] < n[3]); }
    const g = G.parse(null); g.plants.push({ id: 'p1', k: 'moss', x: 0, z: -3, g: 0, at: day(TODAY, -5), last: day(TODAY, -5), hb: '', s: 0 }); g.bank.days[day(TODAY, -1)] = 3;
    const grown = G.tend(g, TODAY); assert.deepStrictEqual(grown.map(x => [x.id, x.from, x.to]), [['p1', 0, 3]]); assert.strictEqual(g.plants[0].g, 6);
    const p3 = { id: 'p3', k: 'fern', x: 0, z: -3, g: 0, at: '2025-01-01', last: '2025-01-01', hb: '' }; G.grow(p3, TODAY, () => false); assert.ok(p3.g <= G.G.LOOK + 1, 'a long time away is made up for, within limits');
});

test('the ground of her home: a tap meets it where the eye sees it, and back', () => {
    const v = { yaw: 0.1, pitch: -0.25, tanX: 0.45, tanY: 0.9, eo: [0.02, 0.01, 0] };
    assert.strictEqual(G.ground(0, 0.8, v), null, 'the sky is not ground');
    const g = G.ground(0.2, -0.6, v); assert.ok(g && g.z < 0 && g.d >= G.G.NEAR && g.d <= G.G.FAR);
    const q = G.project(g.x, 0, g.z, v); assert.ok(Math.abs(q.nx - 0.2) < 0.01 && Math.abs(q.ny + 0.6) < 0.01, JSON.stringify(q));
    assert.strictEqual(G.project(0, 0, 5, v), null, 'behind you');
});

test('planting, moving and taking out: room between plants, the seed goes back into your bag', () => {
    const g = G.parse(null);
    assert.deepStrictEqual(G.plant(g, 'fern', 0, -3, TODAY), { why: 'bag' });
    const p = G.plant(g, 'flower', 0.3, -3, TODAY); assert.strictEqual(p.id, 'p1'); assert.strictEqual(g.bag.flower, 0); assert.strictEqual(p.s, -1, 'she has not seen it yet');
    g.bag.moss = 2;
    assert.deepStrictEqual(G.plant(g, 'moss', 0.32, -3, TODAY), { why: 'close' });
    assert.deepStrictEqual(G.plant(g, 'moss', 0, -0.2, TODAY), { why: 'far' });
    const m = G.plant(g, 'moss', -1, -3, TODAY); assert.strictEqual(m.id, 'p2');
    assert.strictEqual(G.move(g, 'p2', 0.31, -3).why, 'close'); assert.strictEqual(G.move(g, 'p2', -1.01, -3).id, 'p2', 'a small move of itself is fine');
    assert.strictEqual(G.remove(g, 'p1'), true); assert.strictEqual(g.bag.flower, 1); assert.strictEqual(G.remove(g, 'p1'), false);
    g.bag.coral = 99; for (let i = 0; i < 40; i++) G.plant(g, 'coral', -6 + (i % 8) * 1.5, -3 - Math.floor(i / 8) * 1.5, TODAY);
    assert.strictEqual(g.plants.length, G.G.MAX); assert.deepStrictEqual(G.plant(g, 'coral', 5, -12, TODAY), { why: 'full' });
    const back = G.parse(JSON.stringify(g)); assert.strictEqual(back.plants.length, G.G.MAX); assert.strictEqual(back.bag.coral, g.bag.coral);
});

test('cell butterflies: only around plants, circling over them, sitting at night', () => {
    assert.strictEqual(G.flyAt(0, 1, [], false), null);
    const plants = [{ x: 0, z: -3, top: 0.5 }, { x: 1, z: -4, top: 0.3 }];
    for (let t = 0; t < 60; t += 0.7) { const f = G.flyAt(2, t, plants, false); assert.ok(f.y > 0 && f.flap >= 0 && f.flap <= 1); assert.ok(Math.min(Math.hypot(f.x - 0, f.z + 3), Math.hypot(f.x - 1, f.z + 4)) < 1.3); }
    const a = G.flyAt(1, 3, plants, true), b = G.flyAt(1, 30, plants, true); assert.strictEqual(a.x, b.x); assert.strictEqual(a.z, b.z); assert.ok(a.flap < 0.4);
});

test('words: English, German and Spanish have the same keys; short, no XP, no guilt, Sips is not needed here', () => {
    const keys = o => Object.keys(o).sort();
    assert.deepStrictEqual(keys(G.TX.de), keys(G.TX.en)); assert.deepStrictEqual(keys(G.TX.es), keys(G.TX.en));
    for (const l of ['en', 'de', 'es']) {
        assert.deepStrictEqual(keys(G.TX[l].kinds), G.KIND_IDS.slice().sort()); assert.deepStrictEqual(keys(G.TX[l].cols), keys(G.TX.en.cols));
        const all = JSON.stringify(G.TX[l]).toLowerCase();
        for (const w of ['xp', 'must', 'musst', 'debes', 'lazy', 'faul', 'perezos', 'euro', '$']) assert.ok(all.indexOf(w) < 0, l + ' ' + w);
        assert.ok(G.TX[l].bub.length > 8, 'the bubble says what it is in its spoken label');
    }
    assert.strictEqual(G.fill('{a} to {b}', { a: 1, b: 2 }), '1 to 2');
});

test('wired in: loaded after her things, precached, one key, no XP and nothing sent, a full page with Back, not at night, not in the ride', () => {
    const src = read('jelly-garden.js');
    assert.ok(read('apple-ui.js').includes("'jelly-film.js','jelly-garden.js'")); assert.ok(read('sw.js').includes('"jelly-garden.js"'));
    assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon|supabase|awardWith|addXP|LowiXP|\.xp\s*[-+]?=/.test(src), 'no XP written, nothing sent');
    assert.match(src, /LowiVitalsBridge/); assert.match(src, /Sun\.model\(/);
    assert.match(src, /LowiDesign\.shell\(\{ door: 'world', title: t\('title'\), back: closePage/);
    assert.ok(!/ld-sheet|bottom-sheet|r2-ov/.test(src), 'no slide-up sheet');
    assert.match(src, /j\.props\.add\(garden\)/); assert.match(src, /night\(\)/); assert.match(src, /lr-on/);
    assert.match(src, /setAttribute\('data-hb', 'garden'\)/);
    const DC = read('DATA_CONTRACTS.md'); assert.ok(DC.includes('lowi.garden.v1'));
    const TS = require('../tutorial-steps.js'); assert.ok(TS.GESTURE_EXEMPT['jelly-garden.js'] || (TS.GESTURES || []).some(g => (g.src || []).includes('jelly-garden.js')));
});

test('the colour drops reach his home: Home\'s own picture and the ride\'s picture of it are tinted alike', () => {
    const hs = read('home-stream.js');
    /* 9 Dec 2026 (stale pin updated): one homeTint in the shared GLSL now tints Home, the ride's picture of Home and the ride itself
       (stream-ride.js), with the stones' materials; the plain stone tint is its fallback (uTk 0) */
    assert.match(hs, /function tint\(o\)/); assert.match(hs, /uniform vec4 uTw, uTs, uTv, uTo, uTc; uniform float uTk;/); assert.match(hs, /PAINT_FS/);
    assert.match(hs, /uniforms: Object\.assign\(\{\}, U, \{ t: \{ value: null \} \}\)/);
    assert.strictEqual((hs.match(/uTs\.rgb \* \(lum \* 2\.4 \+ \.03\)/g) || []).length, 1);
    assert.strictEqual((hs.match(/homeTint\(c, /g) || []).length, 2, 'Home and the ride\'s picture of Home');
    assert.match(read('stream-ride.js'), /col = homeTint\(col, d, wk, lk\.a, dist\)/, 'and the ride itself (Emmanuel: the water colour must stay in the game)');
});

test('she notices your garden: a new seed, a plant that grew, and now and then she visits one (her rules of speech)', () => {
    for (const k of ['seed', 'grew', 'visit']) { assert.ok(THINGS.KINDS.includes(k)); for (const l of ['en', 'de', 'es']) assert.ok(THINGS.LINES[l][k].length >= 2, l + k); }
    const st = { got: { pearl: 'a' }, met: { pearl: 1 } }, seen = new Set(); let last = ''; let s = 7; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < 200; i++) { const x = THINGS.nextScene(st, last, r, '', 3); seen.add(x); last = x; }
    assert.ok(seen.has('garden:visit'));
    for (let i = 0; i < 200; i++) assert.notStrictEqual(THINGS.nextScene(st, '', r, '', 0), 'garden:visit', 'no garden, no visit');
    const src = read('jelly-things.js');
    assert.match(src, /'garden:seed'/); assert.match(src, /'garden:grew'/); assert.match(src, /function garden\(name, o\)/); assert.match(src, /#jgPage/);
    assert.match(src, /if \(!e \|\| !free\(e\)/, 'only when she is free: awake, the menu away, not in the ride or the tour');
});
