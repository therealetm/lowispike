'use strict';
/* Again without a cut (10 Dec 2026, Emmanuel: "There's no cut, there's no edit, it's just the camera moving").
   Again on the end card, and the autoplay's next ride, went through a flash of light onto a new stream. Now the camera draws back
   along his stream to Home's own eye and she takes the same stream again from that frame. She stays in the picture the whole way. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
const src = fs.readFileSync(path.join(ROOT, 'stream-ride.js'), 'utf8');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const fn = name => { const i = src.indexOf('\nfunction ' + name + '('); assert.ok(i >= 0, name + ' is there'); return src.slice(i + 1, src.indexOf('\n}\n', i) + 2); };
let T3 = null;
async function three() { if (!T3) T3 = await import(path.join(ROOT, 'vendor/three-0.160.1.module.min.js')); return T3; }

/* the ride's own restart code, run with the rest of the ride stood in for */
function ride(o) {
  o = o || {};
  const cls = () => { const s = new Set(); return { add: c => s.add(c), remove: c => s.delete(c), toggle(c, v) { if (v === undefined ? !s.has(c) : v) s.add(c); else s.delete(c); }, contains: c => s.has(c) }; };
  const V = (x, y, z) => ({ x: x || 0, y: y || 0, z: z || 0, clone() { return V(this.x, this.y, this.z); }, copy(v) { this.x = v.x; this.y = v.y; this.z = v.z; return this; }, set(a, b, c) { this.x = a; this.y = b; this.z = c; return this; }, at() { return [this.x, this.y, this.z]; } });
  const calls = [], box = {
    calls, timers: [], on: true, used: true, AUTO: o.auto ? { n: 0 } : null, RACE: o.race || null, seed0: 7,   /* 9 Dec 2026: RACE, a race's ride (ride-race.js) */
    G: { mode: 'end', leaving: false, hm: null },
    hooks: { home: () => (o.noHome ? null : { v: o.noView ? null : { yaw: 0 }, spot: { x: 195, y: 380, h: 160 } }) },
    END: { classList: cls() }, FLASH: { classList: cls() }, RM: () => false,
    CAM: { position: V(), quaternion: V(), fov: 50, updateProjectionMatrix() { } },
    jel: { position: V(), scale: V(), material: { rotation: .3 } }, jglow: { material: { opacity: .5 } },
    goHome(v, spot, done, re) { calls.push('goHome'); box.G.mode = 'homing'; box.G.leaving = true; box.G.hm = { done, re: !!re, auto: false }; return true; },
    /* making the game again puts the camera and her at the ride's own rest places */
    renew() { calls.push('renew'); box.G = { mode: 'home', leaving: false, hm: null }; box.CAM.position.set(9, 9, 9); box.CAM.fov = 70; box.jel.position.set(8, 8, 8); box.jel.scale.set(1, 1, 1); box.jglow.material.opacity = .34; },
    setHome() { calls.push('setHome'); box.G = { mode: 'home', leaving: false, hm: null }; },
    fresh() { calls.push('fresh'); box.G = { mode: 'home', leaving: false, hm: null }; },
    launch() { calls.push('launch'); box.G.mode = 'launch'; box.END.classList.remove('on'); },   /* a ride's start puts the card away */
    showEnd(v) { calls.push('showEnd:' + v); box.END.classList.toggle('on', v); },
    kick() { calls.push('kick'); },
    autoOff() { calls.push('autoOff'); box.AUTO = null; },
    setTimeout(f) { box.timers.push(f); }
  };
  box.END.classList.add('on');
  vm.createContext(box);
  vm.runInContext(['restart', 'relaunch', 'restartLight', 'again', 'autoNext'].map(fn).join('\n') + '\nthis.again = again; this.autoNext = autoNext;', box);
  /* the last frame of the flight, as homingTick ends it */
  box.arrive = () => { const m = box.G.hm; box.G.hm = null; box.G.mode = 'home'; box.G.leaving = false; m.done(m); };
  return box;
}

test('Again: no light, the camera flies to Home\'s eye and she takes the same stream from that very frame', () => {
  const r = ride();
  r.again();
  assert.deepStrictEqual(r.calls, ['autoOff', 'goHome'], 'the way home is flown');
  assert.ok(!r.FLASH.classList.contains('on'), 'no flash of light');
  assert.strictEqual(r.timers.length, 0, 'nothing waits on a timer');
  assert.ok(r.G.hm.re && !r.G.hm.auto);
  r.CAM.position.set(1, 2, 3); r.CAM.fov = 44; r.jel.position.set(4, 5, 6); r.jel.scale.set(2, 3, 1);
  r.arrive();
  assert.deepStrictEqual(r.calls.slice(2), ['renew', 'launch'], 'the same stream, its light and cells back, and off she goes');
  assert.ok(!r.calls.includes('fresh'), 'never a new world in view');
  assert.deepStrictEqual(r.CAM.position.at(), [1, 2, 3], 'the camera is where it was a frame ago');
  assert.strictEqual(r.CAM.fov, 44);
  assert.deepStrictEqual(r.jel.position.at(), [4, 5, 6], 'and so is she');
  assert.deepStrictEqual(r.jel.scale.at(), [2, 3, 1]);
  assert.strictEqual(r.jglow.material.opacity, 0, 'nothing lights up that was not showing');
  assert.strictEqual(r.G.mode, 'launch'); assert.ok(r.used && !r.G.auto);
});

test('the autoplay\'s next ride goes the same way and stays an autoplay', () => {
  const r = ride({ auto: true });
  r.autoNext();
  assert.deepStrictEqual(r.calls, ['goHome'], 'the autoplay is not switched off for it');
  assert.ok(r.G.hm.re && r.G.hm.auto && !r.FLASH.classList.contains('on'));
  r.arrive();
  assert.ok(r.G.auto, 'she rides by herself again'); assert.strictEqual(r.AUTO.n, 1);
  assert.strictEqual(r.G.mode, 'launch');
});

test('the card called up during the autoplay\'s flight stays up: the ride plays on behind it', () => {
  const r = ride({ auto: true });
  r.END.classList.remove('on'); r.autoNext();
  r.END.classList.add('on');   /* a touch on the way: the card is back */
  r.arrive();
  assert.ok(r.G.auto && r.END.classList.contains('on'), 'still there when she starts');
  assert.deepStrictEqual(r.calls.slice(-2), ['launch', 'showEnd:true']);
  const q = ride({ auto: true });
  q.END.classList.remove('on'); q.autoNext(); q.arrive();
  assert.ok(!q.END.classList.contains('on') && !q.calls.includes('showEnd:true'), 'not shown when nobody asked for it');
  const mine = ride();
  mine.again(); mine.arrive();
  assert.ok(!mine.END.classList.contains('on') && !mine.calls.includes('showEnd:true'), 'your own Again starts with a clear view');
});

test('Again pressed while the autoplay is already on its way back: this ride is yours', () => {
  const r = ride({ auto: true });
  r.autoNext(); r.END.classList.add('on'); r.again();
  assert.ok(r.calls.includes('autoOff') && r.AUTO === null);
  assert.strictEqual(r.calls.filter(c => c === 'goHome').length, 1, 'the same flight, not a second one');
  assert.ok(!r.END.classList.contains('on'), 'the card steps aside');
  r.arrive();
  assert.ok(!r.G.auto && r.G.mode === 'launch');
});

test('nothing happens twice: Again while leaving is ignored', () => {
  const r = ride(); r.G.leaving = true; r.again();
  assert.deepStrictEqual(r.calls, []);
});

test('only where Home\'s eye is not to be had the light still covers the restart', () => {
  for (const o of [{ noHome: true }, { noView: true }]) {
    const r = ride(o);
    r.again();
    assert.ok(!r.calls.includes('goHome') && r.FLASH.classList.contains('on') && r.G.leaving, 'the old way');
    r.timers[0]();
    assert.deepStrictEqual(r.calls, ['autoOff', 'fresh', 'launch', 'kick']);
    assert.ok(!r.FLASH.classList.contains('on'));
  }
  const a = ride({ auto: true, noHome: true });
  a.autoNext(); a.timers[0]();
  assert.ok(a.G.auto && a.AUTO.n === 1 && a.calls.includes('fresh'));
});

test('a race\'s ride keeps its stream, also where the light covers the restart (9 Dec 2026, ride-race.js)', () => {
  const r = ride({ noHome: true, race: { code: 'x', seed: 4242 } });
  r.again(); r.timers[0]();
  assert.deepStrictEqual(r.calls, ['autoOff', 'renew', 'launch', 'kick']);
  assert.strictEqual(r.seed0, 4242);
});

test('the X on the way back ends the same flight at Home; the page gives Home\'s eye in one place', () => {
  const g = fn('goHome');
  assert.match(g, /if \(G\.mode === 'homing'\) \{[^\n]*\n\s+const m = G\.hm; if \(!m \|\| !m\.re \|\| re \|\| !done\) return false;\n\s+autoOff\(\); END\.classList\.remove\('on'\); m\.re = false; m\.auto = false; m\.done = done; return true;/);
  assert.ok(g.includes('if (!re) autoOff();'), 'the flight for the autoplay\'s next ride keeps the autoplay');
  assert.ok(fn('homingTick').includes("if (u >= 1) { const d = m.done; G.hm = null; G.mode = 'home'; G.leaving = false; if (d) d(m); }"));
  assert.ok(src.includes('  home: () => homeEye()\n};'), 'the ride asks the page for Home\'s eye');
  const eye = fn('homeEye');
  assert.ok(eye.includes('hs.ahead(); v = hs.view();') && eye.includes('return { v, spot };'));
  assert.ok(fn('exit').includes('h = homeEye(), v = h.v, spot = h.spot;'), 'the X uses the same');
});

test('she stays in the picture the whole way home, however the camera turns', async () => {
  const T = await three();
  const set = src.match(/\n  (G\.hm\.c0 = [^\n]*)\n/), cs = src.match(/\n  (G\.hm\.cs = [^;]*;)/), tick = src.match(/\n  (if \(m\.cs && u < 1\) [^\n]*)\n/);
  assert.ok(set && cs && tick, 'her place is kept in the camera\'s view');
  const setup = new Function('G', 'jel', 'p0', 'q0', 'HM_E', 'HM_P', 'HM_Q', 'HM_I', set[1] + '\n' + cs[1]);
  const step = new Function('m', 'u', 'e', 'jel', 'CAM', 'HM_E', tick[1]);
  const fov = 50, tanY = Math.tan(fov * Math.PI / 360), tanX = tanY * 390 / 844, ease = t => t * t * (3 - 2 * t);
  const inView = (p, cam) => { const v = p.clone().sub(cam.position).applyQuaternion(cam.quaternion.clone().invert()); return v.z < -1 && Math.abs(v.x / v.z) < tanX && Math.abs(v.y / v.z) < tanY; };
  function fly(yawDeg, back) {
    /* far out by the finish, the camera turned well away from Home's own view, she up and to the left of the screen */
    const p0 = new T.Vector3(420, 160, -3300), q0 = new T.Quaternion().setFromEuler(new T.Euler(-.3, yawDeg * Math.PI / 180, .1, 'YXZ'));
    const HM_P = new T.Vector3(0, 5, 2), HM_Q = new T.Quaternion().setFromEuler(new T.Euler(-.06, 0, 0, 'YXZ')), HM_I = new T.Quaternion();
    const HM_E = new T.Vector3(.2, -.8, -11).applyQuaternion(HM_Q).add(HM_P);
    const jel = { position: new T.Vector3(-1.2, 2.4, back ? 6 : -9).applyQuaternion(q0).add(p0) }, G = { hm: { j0: null } };
    G.hm.j0 = jel.position.clone();
    setup(G, jel, p0, q0, HM_E, HM_P, HM_Q, HM_I);
    const CAM = { position: new T.Vector3(), quaternion: new T.Quaternion() }, old = new T.Vector3();
    let seen = 0, oldSeen = 0, n = 0;
    for (let u = 0; u <= 1.0001; u += .02) {
      const e = ease(Math.min(1, u));
      CAM.position.lerpVectors(p0, HM_P, e); CAM.quaternion.copy(q0).slerp(HM_Q, ease(Math.min(1, u * 1.35)));
      step(G.hm, Math.min(1, u), e, jel, CAM, HM_E);
      n++; if (inView(jel.position, CAM)) seen++; if (inView(old.lerpVectors(G.hm.j0, HM_E, e), CAM)) oldSeen++;
    }
    return { cs: G.hm.cs, n, seen, oldSeen, end: jel.position.distanceTo(HM_E) };
  }
  for (const yaw of [40, 95, 150, -170]) {
    const f = fly(yaw);
    assert.ok(f.cs, 'in front of the camera she is kept in its view');
    assert.strictEqual(f.seen, f.n, 'in the picture in every frame, the camera turned ' + yaw + ' degrees away');
    assert.ok(f.end < 1e-9, 'and she lands exactly where Home shows her');
  }
  assert.ok(fly(150).oldSeen < fly(150).n, 'through the world alone she slid out of sight on the way (the reason for this)');
  const b = fly(120, true);
  assert.ok(!b.cs && b.end < 1e-9, 'from behind the camera she takes the straight way through the world and still lands in her place');
});

test('written down: the decision, the screen map, the test list', () => {
  const dec = read('DECISIONS.md'), map = read('SCREEN_MAP.md'), tst = read('TESTING.md');
  assert.match(dec, /## 10 Dec 2026: Again is the camera too/);
  assert.ok(/same stream/.test(dec.slice(dec.indexOf('## 10 Dec 2026: Again is the camera too'))), 'and what it costs: the same stream');
  assert.ok(map.includes('Again flies the camera back to the start of his stream'), 'the screen map says what Again does');
  assert.ok(!map.includes('a new stream each time'), 'and no longer promises a new stream each time');
  assert.ok(tst.includes('tests/ride-again-no-cut.test.cjs'));
});
