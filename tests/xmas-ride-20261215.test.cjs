/* 15 Dec 2026: Christmas week in the stream ride (snow, the white bubble with its gift mountain), the gifts in your cave
   (cave-gifts.js), and the birthday's speed without a limit. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const G = require('../cave-gifts.js');
const F = require('../festive-core.js');
const ride = read('stream-ride.js'), cave = read('cave-gifts.js');

test('cave gifts: one key, a lowispike.* key (so it is in the account backup)', () => {
    assert.strictEqual(G.KEY, 'lowispike.cave.gifts.v1');
    assert.deepStrictEqual([...new Set(cave.match(/'lowi[.\w]*\.v\d'/g))], ["'lowispike.cave.gifts.v1'"]);
    assert.match(read('DATA_CONTRACTS.md'), /lowispike\.cave\.gifts\.v1/);
});

test('cave gifts: what is kept is cleaned on read', () => {
    assert.deepStrictEqual(G.parse(null), G.blank());
    assert.deepStrictEqual(G.parse('{nope'), G.blank());
    const st = G.parse(JSON.stringify({ bag: { tree: 3.7, gift: -2, dragon: 5, star: 1e9, bauble: 'x' }, placed: [{ id: 'g2', k: 'tree', x: 1, z: -3 }, { id: 'g2', k: 'star', x: 2, z: -3 }, { id: 'bad', k: 'star', x: 2, z: -3 }, { id: 'g9', k: 'dragon', x: 0, z: -2 }, { id: 'g4', k: 'gift', x: 'a', z: -2 }], n: 1, got: 7.9, day: 'yesterday' }));
    assert.deepStrictEqual(st.bag, { tree: 3, star: G.X.BAG });
    assert.deepStrictEqual(st.placed, [{ id: 'g2', k: 'tree', x: 1, z: -3 }]);
    assert.strictEqual(st.n, 2, 'the next id never repeats one that stands');
    assert.strictEqual(st.got, 7); assert.strictEqual(st.day, '');
    const many = G.parse({ placed: Array.from({ length: 60 }, (_, i) => ({ id: 'g' + (i + 1), k: 'gift', x: i, z: -2 })) });
    assert.strictEqual(many.placed.length, G.X.MAX);
});

test('the white bubble: only in Christmas week, the first ride of a day always, then now and then', () => {
    const st = G.blank();
    for (let s = 1; s < 200; s++) assert.strictEqual(G.bubble(s, st, '2026-12-10', false), null, 'never outside Christmas week');
    for (let s = 1; s < 200; s++) { const b = G.bubble(s, st, '2026-12-25', true); assert.ok(b, 'first ride of the day'); assert.ok(b.f >= .2 && b.f <= .65 && b.a >= 0 && b.a < 6.29); }
    st.day = '2026-12-25';
    let n = 0; for (let s = 1; s <= 2000; s++) if (G.bubble(s * 37 + 7, st, '2026-12-25', true)) n++;
    assert.ok(n > 800 && n < 1200, 'about every other ride: ' + n);
    assert.ok(G.bubble(12345, st, '2026-12-26', true), 'the next day the first ride has one again');
    assert.deepStrictEqual(G.bubble(4711, G.blank(), '2026-12-25', true), G.bubble(4711, G.blank(), '2026-12-25', true), 'the same stream, the same bubble');
});

test('the gifts of one mountain: nine, every kind is among them, the same for the same stream', () => {
    assert.strictEqual(G.X.PLANET, 9);
    for (const seed of [7, 99, 4711, 65000, 100006]) {
        const ks = Array.from({ length: G.X.PLANET }, (_, i) => G.kindAt(seed, i));
        assert.deepStrictEqual([...new Set(ks)].sort(), G.KIND_IDS.slice().sort(), 'seed ' + seed);
        assert.deepStrictEqual(ks, Array.from({ length: G.X.PLANET }, (_, i) => G.kindAt(seed, i)));
    }
});

test('collecting: into the bag, capped, unknown things never', () => {
    const st = G.blank();
    assert.strictEqual(G.collect(st, 'tree'), true); assert.strictEqual(G.collect(st, 'tree'), true); assert.strictEqual(G.collect(st, 'unicorn'), false);
    assert.deepStrictEqual(st.bag, { tree: 2 }); assert.strictEqual(st.got, 2); assert.strictEqual(G.total(st), 2);
    st.bag.tree = G.X.BAG; G.collect(st, 'tree'); assert.strictEqual(st.bag.tree, G.X.BAG);
});

test('decorating: put down, move, take back; never two on one spot, never out of reach, never more than the cave holds', () => {
    const st = G.blank(); G.collect(st, 'tree'); G.collect(st, 'star');
    assert.deepStrictEqual(G.place(st, 'gift', 0, -3), { why: 'bag' });
    assert.deepStrictEqual(G.place(st, 'tree', 0, -0.4), { why: 'far' });
    assert.deepStrictEqual(G.place(st, 'tree', 0, -30), { why: 'far' });
    const a = G.place(st, 'tree', 0.5, -3); assert.strictEqual(a.id, 'g1'); assert.deepStrictEqual(st.bag, { star: 1 });
    assert.deepStrictEqual(G.place(st, 'star', 0.55, -3.05), { why: 'close' });
    const b = G.place(st, 'star', -1, -4); assert.strictEqual(b.id, 'g2'); assert.strictEqual(G.total(st), 0);
    assert.deepStrictEqual(G.move(st, 'g2', 0.5, -3), { why: 'close' });
    assert.deepStrictEqual(G.move(st, 'g2', 2, -5), { id: 'g2' }); assert.deepStrictEqual(st.placed[1], { id: 'g2', k: 'star', x: 2, z: -5 });
    assert.strictEqual(G.remove(st, 'g1'), true); assert.strictEqual(G.remove(st, 'g1'), false); assert.deepStrictEqual(st.bag, { tree: 1 });
    const c = G.place(st, 'tree', 0.5, -3); assert.strictEqual(c.id, 'g3', 'ids are never used twice');
    const full = G.blank(); full.bag.gift = 60; let n = 0;
    for (let i = 0; i < 40; i++) if (G.place(full, 'gift', -4 + (i % 8), -2 - Math.floor(i / 8)).id) n++;
    assert.strictEqual(n, G.X.MAX); assert.deepStrictEqual(G.place(full, 'gift', 3.5, -8.5), { why: 'full' });
    assert.deepStrictEqual(G.parse(JSON.stringify(st)), st, 'what is saved reads back the same');
});

test('the ground of her home: a tap and where a thing shows are the same place', () => {
    const v = { yaw: 0.2, pitch: -0.25, tanX: 0.35, tanY: 0.7, eo: [0.02, 0.01, 0] };
    const g = G.ground(0.2, -0.5, v); assert.ok(g && g.d >= G.X.NEAR && g.d <= G.X.FAR);
    const q = G.project(g.x, 0, g.z, v); assert.ok(Math.abs(q.nx - 0.2) < 0.01 && Math.abs(q.ny + 0.5) < 0.01);
    assert.strictEqual(G.ground(0, 0.9, v), null, 'the sky is not the ground');
});

test('copy: English, German and Spanish have the same lines, short, with every thing named', () => {
    const k = Object.keys(G.TX.en).sort();
    for (const l of ['de', 'es']) assert.deepStrictEqual(Object.keys(G.TX[l]).sort(), k);
    for (const l of ['en', 'de', 'es']) { for (const id of G.KIND_IDS) assert.ok(G.TX[l][id]); for (const x of k) assert.ok(G.TX[l][x].length <= 80, l + ' ' + x); }
    for (const x of ['xbub', 'xin', 'xall', 'xgifts', 'xend', 'bday']) assert.match(ride, new RegExp('\\b' + x + ': (n => )?T\\('), x);
    assert.doesNotMatch(cave + ride.slice(ride.indexOf('xbub:'), ride.indexOf('withF:')), /—/);
});

test('no XP, no points for a gift; nothing is bought', () => {
    assert.doesNotMatch(cave, /addXP|awardXp|xpAdd|ledger|LowiXP|credits|sunbeam/i);
    const tick = ride.slice(ride.indexOf('function xmasTick'), ride.indexOf('function giftHud'));
    assert.doesNotMatch(tick, /G\.score|G\.energy|G\.got\b|payRide|setScore/);
    assert.match(tick, /if \(G\.auto \|\|/, 'the autoplay never opens a gift');
});

test('the ride asks LowiFestive for the day (a walk can pin it), and makes nothing festive on an ordinary day', () => {
    assert.match(ride, /function xmasDay\(\) \{\s*let x = false; try \{ x = !!\(W\.LowiFestive && W\.LowiFestive\.isChristmasWeek\(\)\); \}/);
    assert.match(ride, /XM\.on = x; U\.uSnow\.value = x \? 1 : 0; if \(XM\.fl\) XM\.fl\.visible = x;/);
    assert.match(ride, /function xmasBubble\(\) \{\s*const CG = W\.LowiCaveGifts; if \(!XM\.on \|\| !CG/);
    assert.match(cave, /bubbleFor: seed => \{ let xm = false; try \{ xm = !!\(W\.LowiFestive && W\.LowiFestive\.isChristmasWeek\(\)\); \}/);
    assert.match(ride, /return !!F\.isBirthday\(/);
    const sec = ride.slice(ride.indexOf('const XM = '), ride.indexOf('function stepBack'));
    assert.doesNotMatch(sec, /new Date|Date\.now/);
    assert.strictEqual(F.isChristmasWeek('2026-12-23'), false); assert.strictEqual(F.isChristmasWeek('2026-12-24'), true); assert.strictEqual(F.isChristmasWeek('2026-12-31'), true); assert.strictEqual(F.isChristmasWeek('2027-01-01'), false);
});

test('snow is cheap: one cloud of points wrapped in its shader, no new library, no work per flake per frame', () => {
    const mk = ride.slice(ride.indexOf('function makeSnow'), ride.indexOf('const XMT'));
    assert.match(mk, /const n = 360,/); assert.strictEqual((mk.match(/new T3\.Points\(/g) || []).length, 1);
    assert.match(mk, /p = mod\(p - cameraPosition \+ box \* \.5, box\)/);
    assert.match(ride, /XM\.fl\.geometry\.setDrawRange\(0, bg \? 150 : 360\)/, 'at Home fewer flakes: gentle');
    assert.doesNotMatch(ride.slice(ride.indexOf('function world3'), ride.indexOf('function grown')), /XM\.fl\.geometry\.attributes/);
});

test('the white bubble is a world like the others (a tap pulls her in), and Back is one step out of it', () => {
    assert.match(ride, /XM\.w = \{ i: 99, xmas: true, c: c\.clone\(\), r: R,[^}]+\}; WLD\.push\(XM\.w\);/);
    assert.match(ride, /if \(!R\.stepBack\(\) && !R\.closeX\(\)\) exit\(\);/);
    assert.match(ride, /if \(XM\.w && worldAt\(x, y\) === XM\.w\) \{ const near = streamAt\(x, y\); if \(!\(near && Math\.abs\(near\.s - G\.s\) < 120\)\) \{ pullIn\(XM\.w\); return; \} \}/, 'a finger on the bubble means the bubble, not a far stream behind its glass');
    assert.match(ride, /if \(bubbleInView\(\)\) \{ G\.hints\.xbub = 1;/, 'the line about it comes when it is on the screen');
    assert.match(read('stream-ride.css'), /#lwRide \.lr-energy\.inf i \{ display: none; \}/);
    assert.match(ride, /if \(k === 'Escape' && stepBack\(\)\) \{ e\.preventDefault\(\); e\.stopPropagation\(\); return; \}/);
    assert.match(ride, /function stepBack\(\) \{[\s\S]{0,420}toStream\(n\); giftHud\(\); return true;\s*\}/);
    assert.match(ride, /if \(xin\) \{ xmasTick\(dt\); G\.flyT = G\.t; \}/, 'inside it no stream takes her away from the gifts');
    assert.match(ride, /for \(const m of \[W\.LowiJellyGarden, W\.LowiStoneLetters, W\.LowiCaveGifts\]\)/, 'what stands in the cave stands in the ride\'s home too');
});

test('the birthday: no speed limit on the stream, in numbers, and a ceiling for the picture', () => {
    assert.match(ride, /V0 = 26, VMIN = 14, VMAX = 46;/, 'an ordinary day is as it was');
    assert.match(ride, /const BDAY = \{ vmax: 160, tread: 160, fly: 160, top: 240 \};/);
    assert.match(ride, /const bfree = BD && !G\.auto;/);
    assert.match(ride, /G\.cruise = clamp\(G\.cruise \+ key\.dy \* dt \* \(bfree \? 48 : 24\), VMIN, bfree \? BDAY\.vmax : VMAX\);/);
    assert.match(ride, /if \(boost && !bfree\) G\.energy = Math\.max\(0, G\.energy - dt \* 20\);/, 'flying fast costs no energy on the birthday');
    assert.match(ride, /const tgB = bfree \? Math\.min\(tgt \+ \(G\.tread != null \? \(G\.tread - PACE\.v0\) \* \(BDAY\.tread - PACE\.v1\) \/ \(PACE\.v1 - PACE\.v0\) : 0\), BDAY\.top\) : tgt;/);
    assert.match(ride, /if \(!isFinite\(G\.v\)\) G\.v = V0;/);
    assert.match(ride, /const tgB = boost && BD && !G\.auto \? BDAY\.fly : tgt;/);
    assert.match(ride, /BD = ownBirthday\(\);/);
    assert.match(ride, /<span class="lr-inf" hidden>\\u221e<\/span>/, 'the cue is a symbol');
    const u = '1990-03-01';
    assert.strictEqual(F.isBirthday(u, '2026-03-01'), true); assert.strictEqual(F.isBirthday(u, '2026-03-02'), false);
});

test('the gift bubble at Home is a symbol and a number; the file is loaded and cached', () => {
    assert.match(cave, /S\.bub\.innerHTML = ICO \+ '<b><\/b>';/);
    assert.match(cave, /b\.textContent = String\(n\)/);
    assert.match(read('index.html'), /<script src="cave-gifts\.js\?v=([\w-]+)"><\/script>\n(?:<script src="birthday\.js\?v=\1"><\/script>\n)?<script src="festive-core\.js\?v=\1"><\/script>/   /* merged: the birthday script sits between them */);
    assert.match(read('sw.js'), /STATIC\.push\("cave-gifts\.js"\)/);
    assert.match(read('stream-ride.css'), /#lwRide \.lr-gift\[hidden\] \{ display: none; \}/);
});
