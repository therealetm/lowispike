'use strict';
/* 20 Dec 2026, aquarium-3d (friends-aquarium-3d.js, friends-aquarium-core.js, friends-aquarium.js). The owner, looking at the flat
   pictures and a card that said a companion was "very weak": "This looks shit? I wanted other companions to be swimming in the cave
   just like the main companion. Like an aquarium full of fishes. Same mechanics as our main companion but not main characters, so
   further away in the cave. But only the ones that are family or friends who've been added to the tree." */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const C = require('../friends-aquarium-core.js');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const UI = read('friends-aquarium.js'), V3 = read('friends-aquarium-3d.js'), JH = read('jelly-home.js'), CJ = read('cell-jelly-3d.js');
const id = n => '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
const LOOK = '1.2.1.7fe0e0.ffd1e5.s.v.n.m.rs';
const row = (n, o) => Object.assign({ id: id(n), name: 'Lena', look: LOOK, lv: 4, days: 0, kin: false }, o || {});
const code = s => s.replace(/\/\*[\s\S]*?\*\//g, '');

test('the tree says what a person is to you: a friend, your partner, or family', () => {
    assert.strictEqual(C.treeKind('friend'), 'friend');
    for (const r of ['partner', 'wife', 'husband']) assert.strictEqual(C.treeKind(r), 'partner');
    for (const r of ['mother', 'parent', 'child', 'sibling', 'grandparent', 'cousin', 'other_family']) assert.strictEqual(C.treeKind(r), 'family');
    assert.strictEqual(C.treeKind(''), ''); assert.strictEqual(C.treeKind(null), '');
    const m = C.treeMap([{ person: id(1), rel: 'friend' }, { person: id(2).toUpperCase(), rel: 'mother' }, { person: null, rel: 'father', name: 'no account' }, { person: 'junk', rel: 'friend' }, { person: id(3), rel: 'wife' }, { person: id(4), rel: 'partner' }, { person: id(1), rel: 'sibling' }]);
    assert.deepStrictEqual(m, { [id(1)]: 'friend', [id(2)]: 'family', [id(3)]: 'partner', [id(4)]: 'family' }, 'accounts only, the first entry counts, one partner');
    assert.deepStrictEqual(C.treeMap(null), {}); assert.deepStrictEqual(C.treeMap('x'), {});
    assert.match(C.TREE_KEY, /^lowispike\.lifetree\.v1:$/, 'the tree screen keeps its list under this key (life-tree.js KEY)');
    assert.ok(read('life-tree.js').includes("'lowispike.lifetree.v1:'"));
});

test('who visits: ONLY people in your tree; following alone, a joined family or a picked closeness brings nobody', () => {
    const tree = C.treeMap([{ person: id(1), rel: 'friend' }, { person: id(2), rel: 'mother' }, { person: id(3), rel: 'partner' }]);
    const rows = [row(1), row(2), row(3), row(7), row(8, { kin: true })];
    let st = C.setRel(C.fresh(), id(7), 'partner');   /* a closeness picked for someone who is not in the tree */
    const got = C.pick(rows, st, 0, null, 6, tree);
    assert.deepStrictEqual(got.map(v => v.id), [id(3), id(2), id(1)], 'the partner, family, friends: nobody else');
    assert.deepStrictEqual(got.map(v => v.rel), ['partner', 'family', 'friend'], 'as the tree says');
    assert.deepStrictEqual(C.pick(rows, st, 0, null, 6, {}), [], 'an empty tree: an empty water');
    assert.deepStrictEqual(C.pick(rows, st, 0, null, 6, C.treeMap([])), []);
    /* the closeness you picked on their page wins over the tree's word */
    st = C.setRel(C.fresh(), id(1), 'family');
    assert.strictEqual(C.pick(rows, st, 0, null, 6, tree).find(v => v.id === id(1)).rel, 'family');
    /* one partner: the one you chose; the tree's partner is family then */
    st = C.setRel(C.fresh(), id(1), 'partner');
    const two = C.pick(rows, st, 0, null, 6, tree);
    assert.strictEqual(two.filter(v => v.rel === 'partner').length, 1); assert.strictEqual(two[0].id, id(1)); assert.strictEqual(two.find(v => v.id === id(3)).rel, 'family');
    /* blocked people never, in the tree or not */
    assert.deepStrictEqual(C.pick(rows, C.fresh(), 0, x => x === id(2), 6, tree).map(v => v.id), [id(3), id(1)]);
    /* the server is asked about the tree's people only */
    assert.deepStrictEqual(C.askIds(C.setRel(C.fresh(), id(7), 'family'), [id(8), id(9)], id(5), tree), [id(3), id(2), id(1)]);
    assert.deepStrictEqual(C.askIds(C.fresh(), [id(8)], id(5), {}), [], 'no tree, nobody to ask about');
    /* the page always gives the tree */
    assert.match(UI, /C\.pick\(rows, read\(\), day, hidden, [^;]*, tree\(\)\) : \[\]/);
    assert.match(UI, /C\.askIds\(read\(\), following\(\), id, tree\(\)\)/);
    assert.match(UI, /if \(!ids\.length\) \{ if \(id !== me\(\)\) return false; server = 'yes'; rows = \[\];/, 'nobody in the tree: the server is not even asked');
    assert.match(UI, /L\._api\.tree\(\)/, 'the tree as the server has it, one small read'); assert.match(UI, /localStorage\.getItem\(C\.TREE_KEY \+ me\(\)\)/);
});

test('further away than your companion: the partner nearest, friends deepest, all well behind her', () => {
    assert.strictEqual(C.HER_D, 6); assert.match(JH, /const d = 6 \* \(1 \+ 0\.35 \* clamp\(S\.p\[2\]/, 'jelly-home.js places her 6 away');
    const D = C.DEPTH;
    assert.ok(D.partner[0] >= C.HER_D * 2, 'even the nearest visitor is at least twice as far as she is');
    assert.ok(D.partner[1] <= D.family[0] + 0.01 && D.family[1] <= D.friend[0] + 0.01 && D.friend[1] <= C.FAR);
    for (const k of C.KINDS) { const s = C.size3(0.58, D[k][0], 1); assert.ok(s.h * 2 <= 0.58 * 0.5, k + ': at most half her size at the same form'); }
    /* a grown visitor keeps further back so that it stays the smaller one */
    const far = C.back('partner', 1.05, 0.58); assert.ok(far > D.partner[0]); assert.ok(1.05 * C.HER_D / far <= 0.58 * C.SMALLER.partner + 1e-9);
    assert.strictEqual(C.back('friend', 0.342, 1.05), D.friend[0], 'a small one stays in its own depth');
    assert.ok(C.back('friend', 1.05, 0.342) + (D.friend[1] - D.friend[0]) <= C.FAR + 1e-9, 'never past the end of the cave');
    assert.strictEqual(C.back('family', 0, 0), D.family[0]);
    const L = C.lane('family', 0, 1, 0.46, null, 20); assert.strictEqual(L.d0, 20); assert.ok(Math.abs(L.d1 - L.d0 - (D.family[1] - D.family[0])) < 1e-9);
});

/* changed 20 Dec 2026, round 2 (aquarium-3d): the owner, from his phone: "Light up the guest companion just like the main one. It
   looks weird". They were up to 82% dimmer than her; now the water softens them by at most 8%, and how one feels dims nothing */
test('lit like her: the water only softens them a little with distance, a quiet one is not dimmer', () => {
    assert.strictEqual(C.FOG, 0.034); assert.match(read('body-world-3d-scene.js'), /dark: \{[^}]*fog: 0\.034/); assert.match(read('body-world-3d-scene.js'), /new THREE\.FogExp2\(PAL\.dark\.bg, PAL\.dark\.fog\)/);
    const a = C.fog(13), b = C.fog(16), c = C.fog(21);
    assert.ok(a >= 0 && a < b && b < c, 'further is a little softer: ' + [a, b, c]);
    assert.strictEqual(C.SOFT, 0.08); for (const d of [0, 6, 13, 24, 60, 500]) assert.ok(C.fog(d) <= C.SOFT, 'never more than 8% of its light at ' + d);
    assert.strictEqual(C.fog(0), 0, 'as bright as her up close');
    assert.strictEqual(C.fog(16, C.feel(20)), b, 'a quiet one is not dimmer');
});

/* changed 20 Dec 2026, round 2 (aquarium-3d): "make sure they all swimming freely like fishes in aquarium". No lanes of their own, no
   resting near the floor (that was in the rocks): everyone has all the open water, at their own depth */
test('the open water: the whole width, above the rocks and the stream, under the top edge; nobody has a spot, nobody rests on the floor', () => {
    for (const asp of [320 / 568, 390 / 844, 430 / 932]) for (const rel of C.KINDS) for (let n = 1; n <= 4; n++) for (let i = 0; i < n; i++) {
        const L = C.lane(rel, i, n, asp, C.feel(0));
        assert.ok(L.x0 < L.x1 && L.x0 >= -asp && L.x1 <= asp, 'on the screen'); assert.ok(L.y0 >= 0.1 && L.y1 <= 0.7 && L.y0 < L.y1, 'above the rocks, under the top');
        assert.ok(L.x1 - L.x0 >= (asp - 0.1) * 2 - 1e-9, 'the whole width for everyone');
        const r = C.rest3(rel, i, n, asp, C.feel(0)); assert.ok(r[0] >= L.x0 && r[0] <= L.x1 && r[1] >= L.y0 && r[1] <= L.y1 && r[2] >= L.d0 && r[2] <= L.d1);
        let k = 0; const rnd = () => (k = (k * 7 + 3) % 11) / 11; const t = C.target3(L, rnd); assert.ok(t[0] >= L.x0 && t[0] <= L.x1 && t[1] >= L.y0 && t[1] <= L.y1 && t[2] >= L.d0 && t[2] <= L.d1);
    }
    assert.deepStrictEqual(C.OPEN, { y0: 0.12, y1: 0.66, edge: 0.1 });
    /* the same water whoever it is and however quiet: only the depth differs */
    const f = C.lane('friend', 0, 1, 0.46), q = C.lane('friend', 1, 2, 0.46, C.feel(20)), pa = C.lane('partner', 0, 1, 0.46);
    assert.deepStrictEqual([q.x0, q.x1, q.y0, q.y1], [f.x0, f.x1, f.y0, f.y1], 'a very quiet one is not sent to the floor');
    assert.deepStrictEqual([pa.x0, pa.x1, pa.y0, pa.y1], [f.x0, f.x1, f.y0, f.y1]); assert.ok(pa.d1 <= f.d0, 'the partner nearer than friends');
    /* they start spread out, not in one place */
    const st = [0, 1, 2, 3, 4, 5].map(k => C.rest3('friend', k, 6, 0.46));
    for (let a = 0; a < 6; a++) for (let b = a + 1; b < 6; b++) assert.ok(Math.hypot(st[a][0] - st[b][0], st[a][1] - st[b][1]) > 0.08, 'apart at the start: ' + a + ',' + b);
    /* a target is not picked where your companion is */
    const her = [{ x: 0, y: 0.3, r: 0.2 }]; let s = 5; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let n = 0; n < 40; n++) { const t = C.target3({ x0: -0.36, x1: 0.36, y0: 0, y1: 0.6, d0: 15, d1: 18 }, rnd, her, 0.05); assert.ok(Math.hypot(t[0], t[1] - 0.3) >= 0.25 - 1e-9); }
});

test('they keep apart and off your companion: a gentle shove, never a jump', () => {
    const a = { p: [0, 0.3, 15], r: 0.08 }, b = { p: [0.05, 0.3, 17], r: 0.08 }, far = { p: [0.4, 0.5, 15], r: 0.05 };
    const out = C.school([a, b, far], null, 1 / 60);
    assert.ok(out[0][0] < 0 && out[1][0] > 0, 'two that are too close part');
    assert.deepStrictEqual(out[2], [0, 0], 'one with room is left alone');
    assert.ok(Math.abs(out[0][0]) < 0.01, 'a little per frame');
    const her = [{ x: 0, y: 0.2, r: 0.18 }, { x: 0, y: 0, r: 0.2 }];
    const o2 = C.school([{ p: [0.1, 0.25, 14], r: 0.07 }], her, 1 / 60); assert.ok(o2[0][0] > 0, 'pushed off her head, outwards');
    assert.deepStrictEqual(C.school([{ p: [0.42, 0.55, 14], r: 0.05 }], her, 1 / 60)[0], [0, 0]);
    assert.ok(isFinite(C.school([{ p: [0, 0.2, 14], r: 0.07 }], her[0], 1 / 60)[0][1]), 'right on her: still a finite push');
    assert.deepStrictEqual(C.school([], her, 0.1), []);
});

test('a touch: the nearest one under the finger, as easy to hit as a button, never one behind your companion\'s head', () => {
    const list = [{ id: 'far', p: [0.2, 0.4, 20], hw: 0.03, hh: 0.04 }, { id: 'near', p: [0.21, 0.41, 13], hw: 0.08, hh: 0.12 }, { id: 'side', p: [-0.3, 0.1, 15], hw: 0.02, hh: 0.03 }];
    assert.strictEqual(C.hit3(list, 0.2, 0.4, null, 0.05), 'near');
    assert.strictEqual(C.hit3(list, -0.33, 0.12, null, 0.052), 'side', 'a tiny far one still has a 44 px target');
    assert.strictEqual(C.hit3(list, -0.33, 0.12, null, 0), '');
    assert.strictEqual(C.hit3(list, 0, -0.4, null, 0.05), '', 'open water: nobody');
    assert.strictEqual(C.hit3(list, 0.2, 0.4, { x: 0.18, y: 0.38, r: 0.1 }, 0.05), '', 'on her head: the touch is hers');
});

test('how many: 6, 4 on a small phone, 2 with the power saver', () => {
    assert.strictEqual(C.MAX3D, 6); assert.strictEqual(C.max3d(390, 844, false), 6); assert.strictEqual(C.max3d(320, 568, false), 4); assert.strictEqual(C.max3d(390, 844, true), 2);
    assert.match(UI, /three \? C\.max3d\(W\.innerWidth, vh, H\.classList\.contains\('battery-saver'\) \|\| H\.classList\.contains\('lowi-saver'\)\)/);
    assert.match(V3, /Math\.min\(list\.length, budget, C\.max3d\(W\.innerWidth, W\.innerHeight, saver\(\)\)\)/);
});

test('the same creature and the same life: her body builder and her swimming, no second renderer', () => {
    const js = code(V3);
    assert.match(js, /J\(\)\.make\(T, \{ form: F\.sp\.form, sign: F\.sp\.sign, look: F\.sp\.look, renderOrder: ORDER0 \}\)/, 'cell-jelly-3d.js make(): their form, sign colour and own look');
    assert.match(js, /j\.swimStep\(F\.sw, dt, want\)/, 'swims in beats like her'); assert.match(js, /jh\.steer\(F\.h,/); assert.match(js, /jh\.upright\(/); assert.match(js, /jh\.tilt\(seen, F\.up,/); assert.match(js, /j\.faceYaw\(ax, seen\)/); assert.match(js, /j\.turnTo\(F\.face,/);
    assert.match(js, /F\.body\.update\(calm \? 0 : dt, \{ pulse, speed:/, 'her own update: bell, tentacles, face');
    for (const k of ['swimStep', 'faceYaw', 'turnTo', 'lookKey', 'make', 'HEIGHT']) assert.match(CJ, new RegExp('\\b' + k + '\\b'), 'cell-jelly-3d.js has ' + k);
    for (const k of ['steer', 'tilt', 'upright']) assert.match(JH, new RegExp('const core = \\{[^}]*\\b' + k + '\\b'), 'jelly-home.js shares ' + k);
    assert.ok(!/ShaderMaterial|BufferGeometry|SphereGeometry|WebGLRenderer|new T\.Mesh|createElement\('canvas'\)|<svg/.test(js), 'nothing here draws a creature');
    assert.match(js, /P\.formOf\(g, v\.lv\)/, 'the form for their level'); assert.match(js, /P\.signOf\(g\)/, 'their sign colour'); assert.match(js, /j\.lookKey\(g\)/);
});

test('in the same water, never in front of her: drawn before her, through her own door for things in her water', () => {
    const js = code(V3);
    assert.match(js, /const ORDER0 = 30\b/); assert.match(JH, /renderOrder: 70 \}\)/, 'she is drawn at 70');
    assert.match(js, /const ro = ORDER0 \+ \(5 - Math\.min\(5, F\.order\)\) \* 2;/, 'the far ones first; at most 41, far under her 70');
    assert.match(js, /h\.props\.add\(prop\)/, 'jelly-home.js props: no scene file is changed'); assert.match(JH, /props: \{ add: o =>/);
    assert.match(js, /const prop = \{\s*tick, off,\s*hit:/);
    /* changed 20 Dec 2026, round 2 (aquarium-3d): placed through the camera's projection as before, but in their own steady frame (v.fm) */
    assert.match(js, /v\.a\.set\(dd \* \(p\[0\] \/ asp \+ m\[8\]\) \/ m\[0\], dd \* \(p\[1\] \+ m\[9\]\) \/ m\[5\], -dd\)\.applyMatrix4\(v\.fm\)/, 'placed like her, only further away');
    assert.match(js, /a\.scene\.add\(g\)/, 'in the world\'s own scene');
    /* changed 20 Dec 2026, round 2 (aquarium-3d): their light is set, not taken: full but for the little the water softens */
    assert.match(js, /const light = \(1 - C\.fog\(d\)\) \* \(0\.35 \+ 0\.65 \* ease\);\s*for \(const q of F\.dims\) q\.value = light;/, 'their own light, like hers');
    assert.ok(!/q\.value \*= light/.test(js), 'nothing multiplies their light down any more');
    /* the scene files themselves are untouched by this feature */
    for (const f of ['jelly-home.js', 'cell-jelly-3d.js', 'world-home.js', 'body-world-3d.js', 'body-world-3d-scene.js']) assert.ok(!/friends-aquarium|aq-visitor|LowiFriendsAquarium/.test(read(f)), f + ' does not know the visitors');
});

test('light on the phone: built one at a time after Home is up, freed after a while, a guard, reduced motion, nothing for an empty list', () => {
    const js = code(V3);
    assert.match(js, /BUILD_GAP = 380/); assert.match(js, /FIRST_WAIT = 1200/); assert.match(js, /up = live\(\) && !D\.hidden && !!JH\(\)\.px\(\)/, 'her own body first');
    /* changed 20 Dec 2026, round 2 (aquarium-3d): the same line also wakes their own clock (idleOn) */
    assert.match(js, /if \(fish\.size\) \{ hook\(\); if \(!firstAt\) firstAt = Date\.now\(\); pump\(\); idleOn\(\); \}/, 'nobody in the tree: nothing is hooked or built');
    assert.match(js, /if \(!fish\.size\) return;/, 'and a frame costs nothing');
    assert.match(js, /Date\.now\(\) - F\.gone > KEEP_MS\) \{ free\(F\); fish\.delete\(F\.id\); \}/); assert.match(js, /F\.body\.dispose\(\)/);
    assert.match(js, /if \(fps < Math\.min\(50, b0 \* 0\.78\)\)/, 'clearly slower than without them: the furthest one leaves');
    assert.match(js, /budget > 1 && n > 1/, 'down to one');
    assert.match(js, /const calm = RM\(\)|calm = RM\(\)/); assert.match(js, /if \(calm\) \{ F\.h = \[0, 1, 0\];/, 'reduced motion: they rest in place');   /* changed 20 Dec 2026, round 2 (aquarium-3d) */
    assert.match(js, /if \(leaving && !hideT\) hideT = W\.setTimeout\(/, 'out of sight for sure when no frame comes (another tab)');
    assert.ok(!/setInterval\(/.test(js), 'no timer of its own running all day');
    assert.ok(!/addXP|award|ledger|\.xp\s*\+=/.test(js), 'no XP');
    assert.ok(!/localStorage|fetch\(|\.rpc\(/.test(js), 'it keeps nothing and asks no server');
});

test('nothing appears by itself; a tap shows one quiet line: whose it is and one action, gone after 5 s', () => {
    assert.deepStrictEqual(Object.keys(C.T).filter(k => /fine|quiet|neglect|dying|weak/.test(k)), [], 'no words about how a visitor feels');
    assert.ok(!/C\.line\(/.test(UI)); assert.ok(!/very weak|Sehr schwach|Muy d\u00e9bil|quiet weeks/i.test(UI + V3 + read('friends-aquarium-core.js').replace(/\/\*[\s\S]*?\*\//g, '')));
    /* the bubble opens from a touch only: the layer's click (the pictures, the unseen buttons) and the 3D tap */
    const opens = code(UI).split('openBubble').length - 1;
    assert.strictEqual(opens, 3, 'its definition, the click on one, the tap handed to the 3D bodies');
    assert.match(UI, /layer\.addEventListener\('click', e => \{[^}]*openBubble\(b\.getAttribute\('data-uid'\)\); \}\);/);
    /* changed 20 Dec 2026, round 2 (aquarium-3d): the same list stays while they wait at the sides */
    assert.match(UI, /a3\.set\(\(show \|\| aside\) && three && a3\.live\(\) \? shownList : \[\], openBubble, \{ aside \}\)/);
    assert.match(code(V3), /tap: \(x, y, vw\) => \{[\s\S]*?onTap\(id, at\(id\)\)/, 'only a tap calls it');
    assert.match(UI, /bubble\.innerHTML = '<b>' \+ esc\(tr\('who', \{ n: v\.name \}\)\) \+ '<\/b>' \+\s*\(Cm\(\) && Cm\(\)\.openProfile \? '<button type="button" class="aqf-go" data-aqf="hello"/, 'the name and one action, nothing else');
    assert.match(UI, /bubbleT = W\.setTimeout\(closeBubble, 5000\)/);
    assert.match(UI, /#aqfBubble\{[^}]*border-radius:40px 46px 41px 47px\/44px 40px 47px 41px/, 'her speech bubble\'s shape (jelly-talk.js #jtBubble)');
    assert.match(read('jelly-talk.js'), /border-radius:40px 46px 41px 47px\/44px 40px 47px 41px/);
    assert.match(UI, /#aqfBubble \.aqf-go\{[^}]*min-height:44px/);
    for (const k of ['who', 'hello', 'helloA']) assert.strictEqual(C.T[k].length, 3);
    /* all of her stays free of it, head to tentacles */
    assert.match(UI, /keep\.push\(\[q\.x - q\.h \* 0\.3, q\.y - q\.h \/ 2, q\.x \+ q\.h \* 0\.3, q\.y \+ q\.h \/ 2\]\)/);
});

test('with her living water up nothing flat is drawn; screen readers keep one unseen button per visitor', () => {
    assert.match(UI, /three = H\.classList\.contains\('aq-on'\);/);
    assert.match(UI, /art = three \? ' ' : picture\(v, h\)/);
    assert.match(UI, /if \(three\) return;   \/\* the bodies swim in the world itself \*\//);
    assert.match(UI, /#aqFriends\.aqf-3d \.aqf\{[^}]*clip-path:inset\(50%\)[^}]*pointer-events:none/);
    assert.match(UI, /el\.setAttribute\('aria-label', tr\('who', \{ n: v\.name \}\)\);/, 'whose it is, nothing about how it feels');
});

test('loaded once, late, with its neighbours\' build id (the lines right before birthday are pinned by other tests); cached by the service worker', () => {
    const html = read('index.html'), sw = read('sw.js');
    const m = html.match(/\n<script src="friends-aquarium-3d\.js\?v=([\d-]+)"><\/script>\n<script src="her-needs-core\.js\?v=([\d-]+)"><\/script>/);
    assert.ok(m, 'its own line, right before the her-needs line'); assert.strictEqual(m[1], m[2]);
    assert.strictEqual(html.split('friends-aquarium-3d.js').length, 2);
    /* it is asked for only when a frame is painted, so it may load before the two files it works with */
    assert.match(UI, /const A3 = \(\) => W\.LowiFriendsAquarium3D \|\| null;/);
    assert.ok(html.indexOf('jelly-home.js') > 0 || /jelly-home\.js/.test(read('apple-ui.js')), 'her water is loaded by the app');
    assert.ok(html.indexOf('friends-aquarium-3d.js') < html.indexOf('<script src="birthday.js'));
    assert.match(sw, /STATIC\.push\("friends-aquarium-3d\.js"\);/);
    assert.match(code(V3), /const rules = \(\) => C \|\| \(C = W\.LowiFriendsAquariumCore \|\| null\);/, 'it loads before the rules and takes them when the first list comes');
    assert.match(code(V3), /function set\(list, tap, opt\) \{\s*if \(!rules\(\)\) return;/);   /* changed 20 Dec 2026, round 2 (aquarium-3d): opt = { aside } */
    assert.strictEqual(C.MAX3D, 6, 'the 3D file starts with the same number');
});

/* ---------- round 2, 20 Dec 2026 (the owner, from his phone): "Light up the guest companion just like the main one. It looks weird.
   Also make sure they all swimming freely like fishes in aquarium. Moving my screen should've shake them. Make sure they don't
   disappear weirdly even when the game starts have them fly to the side to make room for the stream." ---------- */
test('round 2, swimming freely: lazy curves to places all over the open water, short pauses, spread out, kept off her', () => {
    const js = code(V3);
    assert.match(js, /function aim\(F, her\) \{[\s\S]*?for \(let k = 0; k < 4; k\+\+\)[\s\S]*?if \(near > bd\) \{ bd = near; best = t; \}/, 'of a few places the one furthest from the others');
    assert.match(js, /if \(Math\.random\(\) < 0\.3\) \{ F\.mode = 'rest'; F\.left = 0\.8 \+ Math\.random\(\) \* 1\.8; \}\s*else \{ F\.tgt = aim\(F, her\)/, 'mostly straight on to somewhere else, now and then a short pause');
    assert.match(js, /const w = 0\.55 \* Math\.sin\(clock \* 0\.45 \+ F\.ph\)/, 'a lazy curve, never dead straight');
    assert.match(js, /C\.school\(list\.map\(F => \(\{ p: F\.p, r: Math\.max\(F\.hw, F\.hh \* 0\.85\) \|\| 0\.08 \}\)\), her, dt\)/, 'they keep apart by their whole body, and off her');
    assert.match(js, /p\[1\] = clamp\(p\[1\], C\.OPEN\.y0 - 0\.03, C\.OPEN\.y1 \+ 0\.08\)/, 'never down into the rocks');
    assert.ok(!/SLOTS|slot\(\)/.test(js), 'no fixed places');
    assert.match(js, /sleep: 0, dim: 0,/, 'nobody is dimmed or put to sleep');
});

test('round 2, the phone: a steady place in the world (no jump from a tilt), a hard shake startles them, a tilt or a walk never does', () => {
    const js = code(V3);
    /* 21 Dec 2026 (owner): their place is in the world; it no longer follows the camera, it only drifts after a long look away */
    assert.doesNotMatch(js, /\bFOLLOW\b/, 'no camera-following frame');
    assert.match(js, /if \(AN\.away > AWAY_S\) AN\.drift = true; else if \(!behind && off < 0\.45\) AN\.drift = false;/);
    assert.match(js, /if \(AN\.drift\) \{ const k = 1 - Math\.exp\(-dt \/ DRIFT\);/);
    assert.match(js, /AWAY_S = 6, DRIFT = 5;/);
    assert.ok(!/turnPoint/.test(js), 'the view no longer pushes their places about');
    assert.match(js, /W\.addEventListener\('devicemotion', onMotion, \{ passive: true \}\)/);
    assert.match(js, /if \(C\.jolt\(JS, \[\+q\.x, \+q\.y, \+q\.z\], Date\.now\(\)\)\) startle\(\);/);
    assert.match(js, /function startle\(\) \{\s*if \(RM\(\) \|\| asideNow\(\) \|\| hush\) return false;/, 'never with reduced motion');
    assert.ok(!/requestPermission/.test(js), 'it asks for no permission of its own');
    /* the rule: gravity and a slow tilt drop out, walking stays under it, a shake counts once every 4 s */
    assert.deepStrictEqual(C.JOLT, { min: 15, gap: 4000, follow: 0.08 });
    let st = { avg: null, at: 0 }, t = 1e6, hits = 0;
    for (let i = 0; i < 600; i++) { const a = i / 600 * 1.4; if (C.jolt(st, [9.81 * Math.sin(a), 9.81 * Math.cos(a), 0.4 * Math.sin(i)], t += 16)) hits++; }
    assert.strictEqual(hits, 0, 'tilting the phone right over');
    for (let i = 0; i < 600; i++) { if (C.jolt(st, [9.81 * Math.sin(1.4) + 5 * Math.sin(i * 0.2), 9.81 * Math.cos(1.4) + 4 * Math.cos(i * 0.2), 2 * Math.sin(i * 0.31)], t += 16)) hits++; }
    assert.strictEqual(hits, 0, 'walking with it');
    for (let i = 0; i < 60; i++) { if (C.jolt(st, [9.81 * Math.sin(1.4) + (i % 8 < 4 ? 24 : -24), 2, 0], t += 16)) hits++; }
    assert.strictEqual(hits, 1, 'a hard shake: once');
    for (let i = 0; i < 180; i++) { if (C.jolt(st, [9.81 * Math.sin(1.4) + (i % 8 < 4 ? 24 : -24), 2, 0], t += 16)) hits++; }
    assert.strictEqual(hits, 1, 'still shaking within 4 s: not again');
    for (let i = 0; i < 120; i++) { if (C.jolt(st, [9.81 * Math.sin(1.4) + (i % 8 < 4 ? 24 : -24), 2, 0], t += 16)) hits++; }
    assert.strictEqual(hits, 2, 'after 4 s it may happen again');
    /* without gravity in the reading (linear acceleration) the same rule holds */
    st = { avg: null, at: 0 }; hits = 0;
    for (let i = 0; i < 200; i++) { if (C.jolt(st, [0.3 * Math.sin(i), 0.2, 0.1], t += 16)) hits++; } assert.strictEqual(hits, 0);
    for (let i = 0; i < 10; i++) { if (C.jolt(st, [i % 2 ? 20 : -20, 3, 0], t += 16)) hits++; } assert.strictEqual(hits, 1);
    assert.strictEqual(C.jolt(null, [1, 2, 3], 1), false); assert.strictEqual(C.jolt({ avg: null, at: 0 }, [NaN, 0, 0], 1), false);
});

test('round 2, the ride and the menu: they swim to the sides and stay, smaller and lit; they never pop', () => {
    const js = code(V3);
    /* the places at the sides: left and right in turn, at the very edge, under the ride's top bar, above the stream, nobody on another */
    for (const asp of [320 / 568, 390 / 844, 430 / 932]) for (let m = 1; m <= 6; m++) {
        const ps = []; for (let k = 0; k < m; k++) { const q = C.side(k, m, asp, 0.05); ps.push(q); assert.ok(Math.abs(q[0]) >= asp - 0.08 && Math.abs(q[0]) <= asp, 'at the edge'); assert.ok(q[1] >= 0.12 && q[1] <= 0.58, 'beside the stream, under the top bar: ' + q[1]); assert.strictEqual(Math.sign(q[0]), k % 2 ? 1 : -1); }
        for (let a = 0; a < m; a++) for (let b = a + 1; b < m; b++) assert.ok(Math.hypot(ps[a][0] - ps[b][0], ps[a][1] - ps[b][1]) > 0.09, 'apart at the side');
    }
    /* the ride draws her through LowiRideBody every frame (jelly-home.js): they are drawn in the same picture; no ride file is changed */
    assert.match(js, /const rb = W\.LowiRideBody; if \(typeof rb === 'function' && !rb\.aqVisitors\) \{ const w = function \(scene, cam, sp, T\) \{ const r = rb\.apply\(this, arguments\); try \{ ride\(scene, cam\); \} catch \(e\) \{ \} return r; \}; w\.aqVisitors = true; W\.LowiRideBody = w; \}/);
    assert.match(read('stream-ride.js'), /const b = W\.LowiRideBody; if \(b\) b\(SCJ, CAM, jel, T3\);/, 'the ride reads it from the window every frame');
    assert.match(JH, /W\.LowiRideBody = rideBody;/);
    for (const f of ['stream-ride.js', 'jelly-home.js']) assert.ok(!/friends-aquarium|aq-visitor|LowiFriendsAquarium/.test(read(f)), f + ' does not know the visitors');
    assert.match(js, /if \(g\.parent !== cx\.scene\) cx\.scene\.add\(g\);/, 'the ride\'s picture while it runs, her water again after');
    assert.match(js, /const asideNow = \(\) => asideAsk \|\| inRide \|\| H\.classList\.contains\('lr-on'\) \|\| H\.classList\.contains\('lr-wait'\);/);
    assert.match(js, /SIDE_SMALL = 0\.72\b/, 'smaller at the side');
    assert.match(js, /function off\(\) \{ offAt = performance\.now\(\); idleOn\(\); \}/, 'her water going quiet no longer puts them out');
    assert.ok(!/function off\(\) \{[^}]*visible = false/.test(js));
    assert.match(js, /if \(asideNow\(\) \|\| hush\) return '';/, 'at the side they are not to be touched');
    /* leaving anywhere else: a soft fade by the real clock, about 0.4 s */
    assert.match(js, /FADE = 0\.42\b/); assert.match(js, /F\.k = calm \? \(gone \? 0 : 1\) : clamp\(F\.k \+ \(gone \? -1 : 1\) \* real \/ FADE, 0, 1\);/);
    assert.match(js, /function idle\(now\) \{[\s\S]*?if \(!any\) return;\s*idleRaf = W\.requestAnimationFrame\(idle\);/, 'their own clock sleeps when nobody is to be seen');
    /* who says so: Home's middle is needed -> aside; Home is not what you look at -> they fade */
    assert.match(UI, /const ASIDE = \['lr-on', 'lr-wait', 'aq-holo', 'g1-touring', 'hn-rite', 'jt-asking', 'evc-open', 'herb-evolving'\];/);
    assert.match(UI, /const OFF = \['hn-unborn', 'rd-typing', 'rd-recing', 'rd-wardon', 'rd-com', 'rd-studon', 'rd-camon', 'rd-chat', 'rd-hist', 'gate-up', 'gate-boot'\];/);
    assert.doesNotMatch(UI, /if \(night\(\)\) return '';/, 'night: they stay (owner, 21 Dec 2026)');
    assert.match(UI, /for \(const k of RIDE\) if \(c\.contains\(k\)\) return 'aside';/);
    assert.match(UI, /const homeUp = \(\) => homeState\(\) === 'up';/, 'the flat pictures and the loading still want Home plainly shown');
    assert.match(UI, /if \(aside\) closeBubble\(\);/);
});

test('round 2 is written down too', () => {
    const d = read('DECISIONS.md');
    assert.match(d, /Light up the guest companion just like the main one/); assert.match(d, /swimming freely like fishes in aquarium/); assert.match(d, /fly to the side to make room for the stream/);
    assert.match(read('SCREEN_MAP.md'), /wait at the sides/); assert.match(read('TESTING.md'), /round 2/i);
});

test('the decision is written down', () => {
    const d = read('DECISIONS.md');
    assert.match(d, /swimming in the cave just like the main companion/);
    assert.match(d, /friends-aquarium-3d\.js/);
});

test('21 Dec 2026: out on the stream the visitors are not in the ride\'s picture (they stayed in the cave)', () => {
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'friends-aquarium-3d.js'), 'utf8');
  require('node:assert').match(src, /rideAway = !!md && md !== 'home';/);
  require('node:assert').match(src, /const gone = F\.out \|\| hush \|\| \(cx\.ride && rideAway\);/);
});
