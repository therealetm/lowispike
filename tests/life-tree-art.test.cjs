'use strict';
/* 30 Nov 2026, Emmanuel (with three Tree of Life references and our galaxy world): "it's quite boring ... I actually want this design
   ... we already have like a galaxy world ... that could be like the background". life-tree-art.js paints it live on a canvas. */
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

test('layout: crown for children, grandchildren and friends, side branches for your generation, roots for ancestors, you where roots meet trunk', () => {
    const w = 390, h = Math.round(390 * 1.78);
    const L = A.layout(fam(['child', 'grandchild', 'friend', 'partner', 'sibling', 'parent', 'grandparent']), w, h);
    const at = rel => L.nodes.find(n => n.p.rel === rel);
    assert.ok(at('friend').y < at('child').y || at('grandchild').y < at('child').y, 'descendants and friends up in the crown');
    assert.ok(at('child').y < L.G.trunkTop, 'children above the trunk');
    assert.ok(at('partner').y > L.G.trunkTop && at('partner').y < L.G.ground, 'your generation on the trunk');
    assert.ok(at('parent').y > L.G.ground && at('grandparent').y > at('parent').y, 'ancestors in the roots, grandparents deepest');
    assert.strictEqual(L.G.me.y, L.G.ground, 'you sit where the roots meet the trunk');
});

test('nobody covers anybody and every name stays on screen, also with 20 people', () => {
    const w = 390, h = Math.round(390 * 1.78);
    const rels = ['child', 'child', 'child', 'grandchild', 'grandchild', 'friend', 'friend', 'friend', 'friend', 'sibling', 'sibling', 'partner', 'cousin', 'parent', 'parent', 'aunt_uncle', 'grandparent', 'grandparent', 'grandparent', 'niece_nephew'];
    const L = A.layout(fam(rels), w, h);
    const bw = L.G.size + 30, bh = L.G.size + 34;
    const all = L.nodes.concat([{ x: L.G.me.x, y: L.G.me.y }]);
    let bad = 0;
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) if (Math.abs(all[i].x - all[j].x) < bw - 1 && Math.abs(all[i].y - all[j].y) < bh - 1) bad++;
    assert.strictEqual(bad, 0, 'overlapping pairs');
    L.nodes.forEach(n => { assert.ok(n.x - L.G.size / 2 - 20 >= 0 && n.x + L.G.size / 2 + 20 <= w, 'x on screen ' + n.p.name); assert.ok(n.y > 0 && n.y < h - L.G.size / 2, 'y on screen ' + n.p.name); });
});

test('the picture: galaxy cells, celestial disc with constellations and gold rim, gold filigree crown and roots, crystal trunk with veins', () => {
    for (const s of ['/* cell-bubbles of the galaxy world, zoomed out */', '/* 2. celestial disc */', '/* constellations */', '/* double gold rim with ticks */',
        '/* 3. roots: filigree spreading down to a point', '/* 4. crown: decorative filigree plus one main branch to every person', '/* 5. crystal trunk */', '/* twisting gold veins */'])
        assert.ok(SRC.includes(s), s);
    assert.match(SRC, /function taper\(x, pts, w0, w1, alpha\) \{[\s\S]*?x\.fill\(\);/, 'branches are smooth filled ribbons, not beads');
    assert.doesNotMatch(SRC, /\p{Extended_Pictographic}/u);
});

test('live: DNA helix turning in the trunk, light flowing to every person, sparks; 30 fps, stops when hidden or removed, still frame with reduced motion', () => {
    assert.match(SRC, /\/\* DNA helix inside the trunk \*\//);
    assert.match(SRC, /\/\* life flowing out to every person \*\//);
    assert.match(SRC, /if \(D\.hidden \|\| now - last < 33\) return;/);
    assert.match(SRC, /if \(!host\.isConnected\) \{ alive = false; return; \}/);
    assert.match(SRC, /const reduced = W\.matchMedia && W\.matchMedia\('\(prefers-reduced-motion: reduce\)'\)\.matches;/);
    assert.match(SRC, /if \(!reduced\) raf = W\.requestAnimationFrame\(tick\);/);
    assert.match(SRC, /const CACHE = \{\};/, 'the still picture is drawn once per family and width');
});

test('people are real buttons (glass medallions) on the branch ends; wired into the Tree of Life and cached offline', () => {
    assert.match(SRC, /b\.setAttribute\('data-tol', 'person'\); b\.setAttribute\('data-id', n\.p\.id\);/);
    const lt = read('life-tree.js');
    assert.match(lt, /const art = W\.LowiTreeArt \? '<div class="tol-art" id="tolArt"><\/div>' : treeHTML\(\);/);
    assert.match(lt, /W\.LowiTreeArt\.render\(host, \{ me: \{/);
    assert.match(read('index.html'), /<script src="life-tree-art\.js\?v=/);
    assert.match(read('sw.js'), /"life-tree-art\.js"/);
    assert.match(read('life-tree.css'), /\.tol-orb\{position:relative;width:var\(--s\);height:var\(--s\);border-radius:50%/);
});
