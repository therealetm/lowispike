'use strict';
/* 30 Nov 2026, Emmanuel (with three Tree of Life references and our galaxy world): "it's quite boring ... I actually want this design
   ... we already have like a galaxy world ... that could be like the background". life-tree-art.js paints it live on a canvas.
   changed 30 Nov 2026 (night, second version, Emmanuel on the iPhone): the galaxy behind is live, the branches grow like a real tree
   (not mirrored), gold leaves, people hang like ornaments, more generations, pinch to zoom, the page never scrolls into black. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const SRC = read('life-tree-art.js');
const W = { document: {}, matchMedia: () => ({ matches: false }) };
vm.runInNewContext(SRC, { window: W, document: W.document, performance: { now: () => 0 } });
const A = W.LowiTreeArt;

const fam = rels => rels.map((r, i) => ({ id: 'p' + i, rel: r, name: 'P' + i }));

test('layout: the living hang in the crown by generation (youngest on top, you in your own row), the people who passed away rest in the roots (oldest deepest)', () => {
    /* changed 30 Nov 2026 (night, Emmanuel: "everyone that's alive should be on the tree. Only the people that are dead go into the roots") */
    const ppl = fam(['great_grandson', 'granddaughter', 'son', 'wife', 'sister', 'mother', 'grandfather', 'great_grandmother', 'great_great_grandfather']);
    ppl[6].gone = true; ppl[7].gone = true; ppl[8].gone = true;
    const L = A.layout(ppl, 390);
    const at = rel => L.nodes.find(n => n.p.rel === rel);
    assert.ok(at('great_grandson').y < at('granddaughter').y && at('granddaughter').y < at('son').y && at('son').y < at('wife').y && at('wife').y < at('mother').y, 'crown: youngest on top, living parents above the trunk');
    /* changed 30 Nov 2026 (Emmanuel, circling the middle of the trunk: "the main character ... in the heart of the tree"): you sit in the
       trunk, between the crown and the ground; your own generation keeps its row in the crown */
    assert.ok(L.me.y > L.trunkTop && L.me.y < L.ground && L.me.x === L.cx, 'you in the heart of the trunk');
    assert.ok(at('wife').y < L.trunkTop, 'your partner in the crown');
    assert.ok(at('mother').y < L.trunkTop, 'a living mother hangs in the crown, not in the ground');
    assert.ok(at('grandfather').y > L.ground && at('great_grandmother').y > at('grandfather').y && at('great_great_grandfather').y > at('great_grandmother').y, 'the people who passed away in the roots, the oldest deepest');
    assert.ok(L.nodes.filter(n => n.gone).every(n => n.y > L.ground) && L.nodes.filter(n => !n.gone).every(n => n.y < L.trunkTop), 'alive above, gone below');
    assert.ok(!L.nodes.some(n => n.p.rel === 'friend'), 'friends are not in the family tree');
    const F = A.layout(fam(['friend', 'friend', 'friend', 'child']), 390, { mode: 'friends' });
    assert.strictEqual(F.nodes.length, 4); assert.ok(F.nodes.every(n => n.y < F.trunkTop), 'friends tree: everyone in the crown');
});

test('nobody covers anybody and every ornament stays inside the width, also with 30 people; the tree grows taller instead', () => {
    const rels = []; ['child', 'grandchild', 'sibling', 'cousin', 'parent', 'aunt_uncle', 'grandparent', 'great_grandparent', 'great_great_grandparent', 'niece_nephew'].forEach(r => { rels.push(r, r, r); });
    const L = A.layout(fam(rels), 390), small = A.layout(fam(['child']), 390);
    const bw = L.size + 30, bh = L.size + 34;
    const all = L.nodes.concat([{ x: L.me.x, y: L.me.y }]);
    let bad = 0;
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) if (Math.abs(all[i].x - all[j].x) < bw - 1 && Math.abs(all[i].y - all[j].y) < bh - 1) bad++;
    assert.strictEqual(bad, 0, 'overlapping pairs');
    L.nodes.forEach(n => { assert.ok(n.x - L.size / 2 >= 0 && n.x + L.size / 2 <= 390, 'x inside ' + n.p.name); assert.ok(n.y > 0 && n.y < L.h, 'y inside ' + n.p.name); });
    assert.ok(L.h > small.h, 'more people, taller tree');
    assert.ok(L.size <= 390 * 0.13, 'ornaments are small enough for big families');
});

test('the branches grow (space colonisation): every person is reached by a branch, thick where twigs join, not mirrored', () => {
    let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const T = []; for (let i = 0; i < 200; i++) T.push({ x: 40 + R() * 310, y: 40 + R() * 220 });
    T.push({ x: 80, y: 60, id: 'a' }, { x: 320, y: 90, id: 'b' });
    const g = A.colonize(R, [{ x: 195, y: 330 }, { x: 195, y: 320 }], T, { D: 7, di: 64, dk: 9, lean: [0, -0.12], wind: 0.6, maxIt: 400, tip: 0.4, maxR: 14 });
    assert.ok(g.reached.a != null && g.reached.b != null, 'both people reached');
    assert.ok(g.nodes.length > 150, 'a full crown: ' + g.nodes.length);
    assert.ok(g.nodes[0].r > g.nodes[g.nodes.length - 1].r * 3, 'thick at the base, thin at the tips');
    const left = g.nodes.filter(n => n.x < 195).map(n => Math.round(n.x)).sort().join(), right = g.nodes.filter(n => n.x > 195).map(n => Math.round(390 - n.x)).sort().join();
    assert.notStrictEqual(left, right, 'not a mirror image');
    /* changed 30 Nov 2026 (night): no crystal trunk any more ("the gold stuff is enough"); the trunk is braided gold strands */
    /* changed 30 Nov 2026 (Emmanuel: "the branches ... not really attached to the tree ... fix the bottom"): every trunk strand bends out into its own root */
    assert.match(SRC, /const rseeds = feet\(L\)\.map\(f => \(\{ x: f\.end\.x, y: f\.end\.y, p: -1 \}\)\);/);
    assert.match(SRC, /const nodes = flare\.reverse\(\)\.concat\(pts\)/);
    for (const c of ['/* crown: growth points fill the crown', '/* roots: a fan widening downwards', '/* a gold leaf: an almond with a midrib', '/* 2. celestial disc', '/* double gold rim with ticks */', '/* the trunk: gold strands twisting round each other'])
        assert.ok(SRC.includes(c), c);
    assert.doesNotMatch(SRC, /\p{Extended_Pictographic}/u);
});

test('live: the galaxy world moves behind the tree, DNA helix, light to every person, glinting leaves; 30 fps, stops when hidden, still with reduced motion or Calm mode', () => {
    assert.match(SRC, /\/\* ---------- the live galaxy \(screen space, the galaxy world seen from far out\) ---------- \*\//);
    assert.match(SRC, /threads of light: every cell to its two nearest neighbours/);
    assert.match(SRC, /GX\.draw\(x, reduced \? 3 : t, cam\);/);
    /* changed 30 Nov 2026 (night): the DNA helix lived in the crystal trunk, which is gone; a warm light rises up the gold trunk instead */
    assert.doesNotMatch(SRC, /crystal trunk:|DNA helix inside/);
    assert.match(SRC, /\/\* the tree breathes: a slow warm light rising up the trunk \*\//);
    assert.match(SRC, /\/\* life flowing out to every person \*\//);
    assert.match(SRC, /if \(D\.hidden \|\| \(!dirty && now - last < 33\)\) return;/);
    assert.match(SRC, /if \(!host\.isConnected\) \{ alive = false; return; \}/);
    assert.match(SRC, /const reduced = \(W\.matchMedia && W\.matchMedia\('\(prefers-reduced-motion: reduce\)'\)\.matches\) \|\| calm\(\);/);
    assert.match(SRC, /const CACHE = \{\}, CAMS = \{\};/, 'the still tree is grown once per family and width');
    assert.match(SRC, /const MAXPX = 6e6;/, 'the sharp tree picture has a memory limit');
});

test('pinch to zoom and move, double tap, a drag never opens a person; the screen never scrolls; people are real buttons', () => {
    assert.match(SRC, /zoomAt\(g0\.cam\.z \* d \/ g0\.d, g0\.m\[0\], g0\.m\[1\], g0\.cam\)/, 'two fingers zoom around their middle');
    assert.match(SRC, /const zMin = Math\.min\(fitZ, 1\), zMax = 3;/);
    assert.match(SRC, /const onClick = e => \{ if \(performance\.now\(\) - eat < 350\) \{ e\.preventDefault\(\); e\.stopPropagation\(\); \} \};/);
    assert.match(SRC, /b\.setAttribute\('data-tol', 'person'\); b\.setAttribute\('data-id', n\.p\.id\);/);
    const css = read('life-tree.css');
    assert.match(css, /\.tol-body\.tol-full\{overflow:hidden;padding:0;gap:0;position:relative\}/);
    assert.match(css, /\.tol-art\{position:absolute;inset:0;overflow:hidden;background:#020713;touch-action:none;/);
    assert.match(css, /\.tol-orn::before\{content:"";display:block;width:1\.5px;height:var\(--th\)/, 'the gold thread');
    const lt = read('life-tree.js');
    assert.match(lt, /const art = W\.LowiTreeArt \? '<div class="tol-art" id="tolArt"><\/div>' : treeHTML\(\);/);
    assert.match(lt, /W\.LowiTreeArt\.render\(host, \{ mode: fmode, me: \{/);
    assert.match(read('index.html'), /<script src="life-tree-art\.js\?v=/);
    assert.match(read('sw.js'), /"life-tree-art\.js"/);
});

test('Friends tree: tapping (or holding) the open first tab flips Family tree / Friends tree; family on the app are keepers unless turned off', () => {
    const lt = read('life-tree.js');
    assert.match(lt, /if \(nt === 'tree' && tab === 'tree'\) \{ if \(Date\.now\(\) - held > 700\) flipMode\(\); return; \}/);
    assert.match(lt, /tFriends: \['Friends tree', 'Freundesbaum', 'Árbol de amigos'\]/);
    assert.match(lt, /if \(!edit && !friend && draft\.person && draft\.keepTouched == null\) draft\.keeper = true;/);
    assert.match(lt, /They get no message now\./, 'the keeper explained in plain words');
});
