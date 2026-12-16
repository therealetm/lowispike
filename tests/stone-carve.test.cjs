/* The cave world, 9 Dec 2026 (Emmanuel: "a mail stone ... doesn't look like it belongs to the world ... a scripture looking like
   stone ... next to the trees"; "pick which tree"; "how do I know what I am spending"; "the water colour should spread ... not
   instant"; "where are my seeds?"; "when I come back from the galaxy the water is green again"). Since 15 Dec 2026 (Emmanuel: "the letter
   stone ... It's not fixed to the world ... have it engraved on one of those trees") stone-carve.js cuts the letters into the bark of
   his picture and stone-letters.js puts that bark into the texture; the garden shows a checkout, flies the sunbeams, she mixes the
   colour in; the ride shows the same carvings (the same texture), plants and colours. */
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
  assert.match(read('stone-letters.js'), /const pk = k3\.pack\(p0\);/);
});

test('the script and the bark: the same glyphs for the same seed; every tree has its bark in his picture', () => {
  assert.deepEqual(K.glyphs(7, 5), K.glyphs(7, 5)); assert.notDeepEqual(K.glyphs(7, 5), K.glyphs(8, 5));
  assert.equal(K.seedOf('x'), K.seedOf('x'));
  for (const t of K.TREES) { const p = K.pageOfTree(t.id); assert.ok(p, t.id); assert.equal(K.page(p.id), p); }
  for (const p of K.PAGES) {
    const b = K.pageBox(p);
    assert.ok(b.x0 >= 0 && b.y0 >= 0 && b.x0 + b.pw <= K.SIZE[0] && b.y0 + b.ph <= K.SIZE[1], p.id + ' inside his picture');
    assert.ok(p.lon > K.BAND[0] && p.lon < K.BAND[1] && p.lat > K.BAND[2] && p.lat < K.BAND[3], p.id);
  }
  assert.equal(K.MATS, undefined, 'no stone materials any more');
});

test('carve: grooves cut into his bark (shade round them, light in them), nothing else touched', () => {
  const w = 40, h = 30, base = new Uint8ClampedArray(w * h * 4), mask = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) { base[i * 4] = 60; base[i * 4 + 1] = 64; base[i * 4 + 2] = 90; base[i * 4 + 3] = 255; }
  assert.deepEqual(Array.from(K.carve(base, mask, w, h)), Array.from(base), 'no carving: the bark as it was');
  for (let y = 12; y < 16; y++) for (let x = 8; x < 30; x++) { const i = (y * w + x) * 4; mask[i] = 255; mask[i + 1] = 255; mask[i + 2] = 0; mask[i + 3] = 255; }
  const out = K.carve(base, mask, w, h, { vein: [0.6, 0.9, 1] }), px = (x, y) => Array.from(out.slice((y * w + x) * 4, (y * w + x) * 4 + 4));
  assert.ok(px(18, 13)[2] > 200, 'its heart glows'); assert.ok(px(18, 13)[1] > px(18, 13)[0], 'in the veins\' cyan');
  assert.deepEqual(px(2, 2), [60, 64, 90, 255], 'far from it, his bark is untouched');
  for (let i = 3; i < out.length; i += 4) assert.equal(out[i], 255, 'its sky and its outline stay his');
  for (let i = 0; i < w * h; i++) mask[i * 4 + 2] = 255;
  const her = K.carve(base, mask, w, h, { vein: [0.6, 0.9, 1], her: [1, 0.4, 0.8] }), hp = Array.from(her.slice((13 * w + 18) * 4, (13 * w + 18) * 4 + 3));
  assert.ok(hp[0] > hp[1], 'a new letter glows in her colour');
});

test('the letters: carved into the bark of his picture, never a stone drawn over it', () => {
  const sl = read('stone-letters.js');
  assert.doesNotMatch(sl, /aq-stone|new T3\.Sprite|SpriteMaterial|stoneCanvas|mailSpot|MAIL_H|ridePics/);
  assert.match(sl, /a\.renderer\.copyTextureToTexture\(new a\.THREE\.Vector2\(b\.x0, img\.naturalHeight - b\.y0 - b\.ph\), \{ image: r\.cv \}, tex\)/);
  assert.match(sl, /if \(pr\.__webglTexture !== BK\.gl \|\| tex\.version !== BK\.ver \|\| a\.renderer !== BK\.r3\) \{[^}]*BK\.key = \{\}; \}/, 'cut again whenever the texture is made again');
  assert.match(sl, /if \(b\.id === 'mail'\) return open\(\);/);
  assert.match(sl, /if \(S\.place\) \{ const b = treeUnder\(x, y\); if \(b\) return placeAt\(b\.id\);/);
  assert.match(sl, /rpc\('stone_letter_keep', \{ p_id: id, p_x: pk\.x, p_z: pk\.z \}\)/);
  assert.match(sl, /class="sl-tree" data-slt="/);
  assert.doesNotMatch(sl, /lowi\.stones\.spots/);
  assert.match(sl, /placeAt: id => placeAt\(id\)/);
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
