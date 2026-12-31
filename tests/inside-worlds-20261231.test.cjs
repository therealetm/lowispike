'use strict';
/* 31 Dec 2026: the world inside the body, live inside the ride's planets (inside-worlds.js, stream-ride.js). DECISIONS.md "the world
   inside you, inside the game". */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), url = require('url');
const root = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');
const L = require(path.join(root, 'inside-worlds.js')), F = require(path.join(root, 'inside-film.js')), R = read('stream-ride.js');
const three = import(url.pathToFileURL(path.join(root, 'vendor/three-0.160.1.module.min.js')).href);
const part = (a, b) => { const i = R.indexOf(a); assert.ok(i > 0, a); const j = R.indexOf(b, i); assert.ok(j > i, b); return R.slice(i, j); };

test('four places, the same four as the films; planets next to each other never hold the same one', () => {
  assert.deepEqual([...L.KINDS].sort(), ['door', 'move', 'rush', 'slow']);
  for (const k of L.KINDS) assert.equal(F.TX[k].length, 3, k + ' has a name in EN, DE and ES');
  for (let i = 1; i < 40; i++) { assert.ok(L.KINDS.includes(L.kindOf(i))); assert.notEqual(L.kindOf(i), L.kindOf(i + 1)); }
  assert.ok(L.KINDS.includes(L.kindOf(undefined)) && L.make(null, 'door') === null && L.make({}, 'nothing') === null);
});
test('each one is built, runs through its whole story without a broken number, and leaves nothing behind', async () => {
  const T = await three;
  for (const kind of L.KINDS) for (const low of [false, true]) {
    const p = L.make(T, kind, { low }), gone = new Set(), mine = new Set(); let tris = 0, draws = 0;
    p.group.traverse(o => { if (!o.isMesh) return; draws++; mine.add(o.geometry); mine.add(o.material); tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); });
    mine.forEach(x => x.addEventListener('dispose', () => gone.add(x)));
    assert.ok(draws <= 16, kind + ' draws ' + draws); assert.ok(tris < (low ? 60000 : 90000), kind + ' ' + tris);
    for (let t = 0; t < 14; t += .1) {
      p.tick(.1);
      p.group.traverse(o => { const a = o.isInstancedMesh ? o.instanceMatrix.array : null; if (a) for (let i = 0; i < a.length; i++) if (!Number.isFinite(a[i])) assert.fail(kind + ' ' + t.toFixed(1)); assert.ok([o.position.x, o.position.y, o.position.z, o.scale.x].every(Number.isFinite)); });
    }
    p.tick(NaN); p.tick(-5); const holder = new T.Group(); holder.add(p.group); p.dispose(); p.dispose(); p.tick(.1);
    assert.equal(holder.children.length, 0); assert.equal(gone.size, mine.size, kind + ': everything is thrown away');
  }
});
test('insulin is the key: the gate opens only once the key is in it, and it shuts again', async () => {
  const T = await three, p = L.make(T, 'door'), gate = p.group.children.find(o => o.isGroup), leaves = gate.children.find(o => o.isInstancedMesh), key = p.group.children.find(o => o.isMesh && !o.isInstancedMesh && Math.abs(o.scale.x - .66) < .01);
  const open = () => { const m = new T.Matrix4(), v = new T.Vector3(); leaves.getMatrixAt(0, m); return !leaves.visible || v.setFromMatrixScale(m).x < .5; }, near = () => Math.hypot(key.position.x, key.position.y) < .34 && key.position.z < 1.12;
  assert.equal(open(), false); assert.equal(near(), false, 'the key comes from outside'); let was = false, shut = false;
  for (let t = 0; t < 9.4; t += .05) { p.tick(.05); if (open()) { was = true; assert.ok(near(), 'open without the key at ' + t.toFixed(2)); } else if (was) shut = true; }
  assert.ok(was && shut); p.dispose();
});
test('the straight way through the middle is free: nothing solid stands where she flies', async () => {
  const T = await three, HER = .13;   /* her half height in the smallest world */
  for (const kind of ['door', 'move']) {
    const p = L.make(T, kind); for (let t = 0; t < 3.2; t += .05) p.tick(.05); p.group.updateMatrixWorld(true); const v = new T.Vector3();
    p.group.traverse(o => { if (!o.isMesh || o.isInstancedMesh || o.material.transparent) return; const P = o.geometry.attributes.position; for (let i = 0; i < P.count; i += 3) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); assert.ok(Math.hypot(v.x, v.y) > HER, kind + ' ' + [v.x, v.y, v.z].map(n => n.toFixed(2))); } });
    p.dispose();
  }
});
test('the ride: one place at a time, made on the way there, facing her, gone when she is far, never when nobody rides', () => {
  const s = part('let PLC = null;', 'function toStream(t) {');
  assert.match(s, /if \(!L \|\| \(PLC && PLC\.w === w\)\) return PLC;\n  placeDrop\(\);/, 'the old one goes first');
  assert.match(s, /DUM\.lookAt\(PV\.copy\(dir\)\.negate\(\)\)/, 'its open side to her'); assert.match(s, /R3\.setRenderTarget\(BL\.main\); R3\.compile\(p\.group, CAM, SC\); R3\.setRenderTarget\(t\)/);
  assert.match(s, /function placeTick\(dt\) \{\n  if \(!G\) return;/); assert.match(s, /> Math\.max\(PLC\.w\.r \* 1\.5, PLC\.S \* 8\)\) \{ placeDrop\(\); return; \}/);
  assert.match(s, /hint\(T\(t\[0\], t\[1\], t\[2\]\), 3\.4, 'in:' \+ k\)/, 'its name is the film\'s own title, in the app\'s language');
  assert.match(R, /function dispose\(\) \{\n  stop\(\); clearWorld\(\); placeDrop\(\);/); assert.match(R, /function world3\(dt, z, bg\) \{\n  placeTick\(dt\);/); assert.match(R, /  placeDrop\(\); homeG\.visible = true; hmotes\.visible = true;/);
  assert.match(R, /const tgt = boost \? 95 : inPlace\(\) \? clamp\(PLC\.S \* \.42, 6, 14\) : 30;/, 'she slows down to look');
  const src = read('inside-worlds.js'); assert.doesNotMatch(src, /LowiXP|addXp|eventId|localStorage|fetch\(|https?:/, 'no points, nothing kept, nothing loaded');
});
test('loaded with the app, kept for offline, and the words over a busy picture stand on a dark box', () => {
  assert.equal(read('index.html').split('src="inside-worlds.js?v=').length, 2); assert.match(read('sw.js'), /"inside-film\.js", "inside-worlds\.js"\)/);
  const h = read('stream-ride.css').match(/#lwRide \.lr-hint \{[^}]*\}/)[0]; assert.match(h, /width: fit-content/); assert.match(h, /background: rgba\(5,10,20,\.8\)/); assert.match(h, /color: #fff/);
  assert.deepEqual(F.TX.slow, ['Fiber slows the sugar', 'Ballaststoffe bremsen Zucker', 'La fibra frena el azúcar'], 'the title says what is slowed: in the ride it stands alone');
});
