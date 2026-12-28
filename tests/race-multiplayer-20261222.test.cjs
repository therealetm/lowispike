/* 22 Dec 2026, the owner: "Improve the multi game. Make the UI better & simpler to understand. Also we want to see the player in our
   game like super Mario when you play with more ppl so they see each other on their screens." */
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const sr = read('stream-ride.js'), lb = read('ride-lobby.js'), rr = read('ride-race.js');

test('the friend is drawn on your stream: a picture and a name, placed like your own companion', () => {
  assert.match(sr, /rvS = new T3\.Sprite\(/); assert.match(sr, /rvT = new T3\.Sprite\(/);
  const tick = sr.slice(sr.indexOf('function rivalTick(dt)'), sr.indexOf('function setJelly(cv)'));
  assert.match(tick, /rvS\.position\.copy\(f\.p\)\.addScaledVector\(f\.r, ORV\.x\)\.addScaledVector\(f\.u, ORV\.y\)\.addScaledVector\(NRV, RJ \+ RV\.h\);/, 'same place rule as jellyAt');
  assert.match(sr, /\n  rivalTick\(dt\);\n/);
});

test('the friend fades out 3 real seconds after their phone went quiet, and is never shown before a place arrived', () => {
  const tick = sr.slice(sr.indexOf('function rivalTick(dt)'), sr.indexOf('function setJelly(cv)'));
  assert.match(tick, /RV\.age = \(performance\.now\(\) - RV\.at\) \/ 1000;/);
  /* 27 Dec 2026 (two real phones: "we still don't see the other playing"): the friend is there from the first frame, also during
     the launch, behind you as well as ahead, and without a picture (a stand-in in their colour); a place is still needed (the
     start line counts as one). Before: RV.has && RV.ts >= 0 && (ride || end) && RV.age < 3 && only when ahead in view */
  assert.match(tick, /const live = RV\.ts >= 0 && \(G\.mode === 'ride' \|\| G\.mode === 'end' \|\| G\.mode === 'launch'\) && RV\.age < 3;/);
  assert.match(sr, /RV = \{ s: -1, ts: -1, /, 'no place yet: not shown');
  assert.match(tick, /if \(RV\.age < 1\.2\) RV\.ts = /, 'keeps moving only briefly between messages');
});

test('what arrives from the other phone is clamped before it is used', () => {
  /* 27 Dec 2026: a place now arrives as plain numbers (rivalAt, nothing is made per message); the same clamps, in there.
     Before: all of them inside setRival, on an object made for every message */
  const set = sr.slice(sr.indexOf('function setRival(o)'), sr.indexOf('function rivalTick(dt)'));
  assert.match(set, /if \(o\.d >= 0 && isFinite\(o\.d\)\) rivalAt\(\+o\.d, o\.k, o\.th, o\.h, o\.v\);/);
  assert.match(set, /if \(!RV \|\| !\(d >= 0\) \|\| !isFinite\(d\)\) return false;/);
  assert.match(set, /RV\.k = k > 0 && STR\[k\] \? k : 0;/);
  assert.match(set, /RV\.ts = Math\.min\(d, C\.finish \+ 40\)/);
  assert.match(set, /clamp\(\+h \|\| 0, 0, 12\)/); assert.match(set, /clamp\(\+v \|\| 0, 0, 140\)/);
  assert.match(set, /o\.name\.slice\(0, 14\)/);
});

test('each phone sends its place five times a second and shows the other one', () => {
  assert.match(lb, /SEND_MS = 200/);
  assert.match(lb, /send\(l\.ch, 'light', \{ s: q\.score, d: q\.d, k: q\.k, th: q\.th, h: q\.h, v: q\.mode === 'ride' \? q\.v : 0 \}\);/);
  /* 27 Dec 2026: numbers straight into the ride. Before: sr.rival({ d: +p.d, k: p.k | 0, th: … }), an object per message, and the
     name tag's picture was built anew with it five times a second */
  assert.match(lb, /SR\(\)\.rivalAt\(\+p\.d, p\.k \| 0, \+p\.th \|\| 0, \+p\.h \|\| 0, \+p\.v \|\| 0\);/);
  assert.match(lb, /W\.LowiStreamRide\.rival\(null\)/, 'gone when the room ends');
  assert.match(lb, /ahead: T\('ahead', 'vorn', 'delante'\), behind: T\('behind', 'hinten', 'detrás'\)/);
});

test('the page is one tap: Play beside each friend; a time is only asked under "Plan a game for later"', () => {
  assert.match(rr, /title: T\('Play against a friend', 'Gegen einen Freund spielen', 'Jugar contra un amigo'\)/);
  assert.match(rr, /if \(a === 'play'\) \{ if \(S\.busy\) return; S\.uid = b\.dataset\.uid; S\.name = b\.dataset\.name; S\.slot = 'now'; invite\(\); \}/);
  assert.match(rr, /const some = ok && fr\.length > 0, form = some && !!S\.plan; P\.qt\.hidden = P\.slots\.hidden = P\.other\.hidden = P\.send\.hidden = !form;/);
  assert.match(rr, /planB: T\('Plan a game for later', 'Spiel für später planen', 'Planear una partida para más tarde'\)/);
  assert.match(rr, /S\.open = true; S\.err = ''; S\.plan = false; S\.slot = 'now';/, 'always opens on the simple page');
});
