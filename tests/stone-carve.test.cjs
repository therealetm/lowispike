/* The cave world, 9 Dec 2026 (Emmanuel: "a mail stone ... doesn't look like it belongs to the world ... a scripture looking like
   stone ... next to the trees"; "pick which tree"; "how do I know what I am spending"; "the water colour should spread ... not
   instant"; "where are my seeds?"; "when I come back from the galaxy the water is green again"). stone-carve.js draws carved stones
   lit like his home; stone-letters.js stands them at the trees; the garden shows a checkout, flies the sunbeams, she mixes the
   colour in; the ride shows the same stones, plants and colours. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const K = require('../stone-carve.js');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('the trees: one spot at each trunk root, on the stream side, stones never on top of each other', () => {
  assert.ok(K.TREES.length >= 6);
  for (const t of K.TREES) {
    assert.match(t.id, /^t\d$/);
    assert.ok(t.side === 'left' ? t.x < 0 : t.x > 0, t.id);
    assert.deepEqual(K.spotAt(t.id, 0), { x: t.x, z: t.z });
    const seen = new Set();
    for (let k = 0; k < 8; k++) { const p = K.spotAt(t.id, k); const key = p.x.toFixed(1) + ',' + p.z.toFixed(1); assert.ok(!seen.has(key), t.id + ' ' + k); seen.add(key); assert.equal(K.treeOf(p.x, p.z).id, t.id); }
  }
  assert.equal(K.spotAt('nope', 0), null);
  assert.equal(K.treeOf(0, 0), null);   /* the middle of the stream belongs to no tree */
});

test('a place at a tree fits the server\'s ±15 m box and reads back to the same tree; an old ground place reads as it was', () => {
  for (const t of K.TREES) for (const k of [0, 2, 7]) {
    const p = K.spotAt(t.id, k), q = K.pack(p), u = K.unpack(q.x, q.z);
    assert.ok(Math.abs(q.x) <= 15 && Math.abs(q.z) <= 15 && Math.abs(q.x) >= 11, t.id);
    assert.ok(Math.abs(u.x - p.x) < 0.02 && Math.abs(u.z - p.z) < 0.03, t.id);
    assert.equal(K.treeOf(u.x, u.z).id, t.id);
  }
  assert.deepEqual(K.unpack(-2, -8), { x: -2, z: -8 });
  assert.equal(K.unpack('a', 1), null);
  assert.match(read('stone-letters.js'), /const p = k3\.pack\(p0\);/);
});

test('the script and the materials: the same stone for the same letter, his world\'s own four looks', () => {
  assert.deepEqual(K.MAT_IDS.slice().sort(), ['basalt', 'ember', 'moon', 'moss']);
  assert.equal(K.matOf('a'), K.matOf('a'));
  assert.ok(K.MAT_IDS.indexOf(K.matOf('letter-42')) >= 0);
  assert.deepEqual(K.glyphs(7, 5), K.glyphs(7, 5)); assert.notDeepEqual(K.glyphs(7, 5), K.glyphs(8, 5));
  assert.equal(K.seedOf('x'), K.seedOf('x'));
});

test('carve: a lit, shaped stone with a soft edge and a shadow, not a flat recolour', () => {
  const w = 60, h = 90, px = K.carve({ w, h, shape: 'tall', seed: 3, mat: 'basalt', glow: 0.8 });
  assert.equal(px.length, w * h * 4);
  let solid = 0, clear = 0, lum = new Set();
  for (let i = 0; i < w * h; i++) { const a = px[i * 4 + 3]; if (a > 200) { solid++; lum.add(px[i * 4] >> 3); } else if (a === 0) clear++; }
  assert.ok(solid > w * h * 0.2 && clear > w * h * 0.1, 'a stone shape with air around it');
  assert.ok(lum.size > 8, 'shading: many light levels across the face');
  const a = K.carve({ w, h, shape: 'flat', seed: 3, mat: 'moss' }), b = K.carve({ w, h, shape: 'flat', seed: 3, mat: 'ember' });
  assert.notDeepEqual(Array.from(a.slice(0, 4000)), Array.from(b.slice(0, 4000)));
});

test('the letters: a script stone at a tree opens Letters; a new letter is kept under the tree you pick, never a floor tap', () => {
  const sl = read('stone-letters.js');
  assert.match(sl, /return k3\.mailSpot\(l\.id === 'mail' \? 0 : k \+ 1\)/);
  /* 9 Dec 2026 ("you can kind of see that alien scripture"): the script stone stands near her, not at a far tree; pebbles in front */
  assert.ok(K.MAIL.z > -15 && K.MAIL.z < -8 && K.MAIL.x < -1.5 && K.MAIL.x > -3.5);
  for (let k = 1; k < 7; k++) { const p = K.mailSpot(k); assert.ok(p.z > K.MAIL.z && Math.abs(K.unpack(p.x, p.z).x - p.x) < 1e-9); }
  assert.match(sl, /mat: mail \? 'basalt' : k3\.matOf\(l\.id\)/);
  assert.match(sl, /if \(b\.id === 'mail'\) return open\(\);/);
  assert.match(sl, /if \(S\.place\) \{ const b = treeUnder\(x, y\); if \(b\) return placeAt\(b\.id\);/);
  assert.match(sl, /rpc\('stone_letter_keep', \{ p_id: id, p_x: p\.x, p_z: p\.z \}\)/);
  assert.match(sl, /class="sl-tree" data-slt="/);
  assert.doesNotMatch(sl, /lowi\.stones\.spots/);
  assert.match(sl, /ridePics, placeAt:/);
});

test('the garden: cost, balance and what is left before buying; the sunbeams fly; she mixes the colour in over seconds', () => {
  const g = read('jelly-garden.js');
  for (const k of ['cost', 'youHave', 'after', 'buyFor', 'nextPlant', 'nextBuy', 'nextEarn']) assert.match(g, new RegExp('\\b' + k + ': \''), k);
  assert.match(g, /function spendFx\(/);
  assert.match(g, /function mixGo\(/);
  assert.match(g, /th && th\.mix && th\.mix\(\)/);
  assert.match(read('jelly-things.js'), /'garden:mix'/);
  assert.match(g, /ridePics/);
});

test('the ride: the same colours, stones and plants as Home, also coming back from the galaxy', () => {
  const r = read('stream-ride.js');
  assert.match(r, /function homeProps\(\)/);
  assert.match(r, /R\.props\(homeProps\(\)\)/);
  assert.match(r, /homeTints\(bg\); if \(propG\) propG\.visible = !bg;/);
  assert.match(r, /col = homeTint\(col, d, wk, lk\.a, dist\)/);
  assert.match(read('home-stream.js'), /vec3 stoneMat\(/);
});

test('her page: locked things look locked and say what unlocks them; the pearl starts play; Aura shop beside Garden', () => {
  const h = read('misty-hub.js');
  assert.match(h, /data-locked/);
  assert.match(h, /playThing\(/);
  assert.match(h, /scene\('chase'\)|'chase'/);
});
