/* 21 Dec 2026, Emmanuel: "Fix invite game. It's not working. Should get a instead: X wants to play with you. They waiting let's play."
   A race invitation used to show only as a visitor on Home, which the two-tab app never counted as in front: it showed nowhere.
   ride-race.js now shows its own card on every screen. */
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const rr = read('ride-race.js'), C = require('../ride-race-core.js');

test('the invite card says who wants to play and that they are waiting, in three languages', () => {
  assert.match(rr, /i: n => \[T\(n \+ ' wants to play with you', n \+ ' will mit dir spielen', n \+ ' quiere jugar contigo'\)/);
  /* 22 Dec 2026: "they're waiting" is only said when the friend really is in the waiting room (ride-lobby.js) */
  assert.match(rr, /w: n => \[T\(n \+ ' is waiting for you', n \+ ' wartet auf dich', n \+ ' te está esperando'\)/);
  assert.match(rr, /play: T\('Let\\'s play', 'Spielen', 'Jugar'\)/);
});

test('the card belongs to the race module and shows on any screen, not only Home', () => {
  assert.match(rr, /el\.id = 'rrAsk'/);
  const clear = rr.slice(rr.indexOf('function clear()'), rr.indexOf('let ask = null'));
  assert.doesNotMatch(clear, /tab-home|homeFront/, 'no Home-only condition');
  assert.match(clear, /sr\.look\(\)\.on\) return false/, 'never over the ride');
  assert.match(clear, /aria-modal/, 'never over another dialog');
  assert.match(read('world-notes.js'), /LowiRideRace\.ingest\(\)/, 'a fresh note reaches the card at once');
  assert.match(read('home-visit.js'), /wn = wn\.filter\(n => !rr\.owns\(n\.text\)\)/, 'never shown twice');
});

test("Let's play says yes and starts the race; the x only puts it off", () => {
  const go = rr.slice(rr.indexOf("q('.ra-go').addEventListener"), rr.indexOf('D.body.appendChild(el); ask ='));
  assert.match(go, /if \(w\.k === 'i'\) \{ hush\(r\.id, 'a'\); answer\(r, true\); \}/);
  assert.match(go, /if \(C\.stage\(r2\) === 'go'\) ride\(r2\); else open2\(\);/);
  const x = rr.slice(rr.indexOf("q('.ra-x').addEventListener"), rr.indexOf("q('.ra-go').addEventListener"));
  assert.doesNotMatch(x, /answer\(/, 'Later sends nothing');
});

test('the ride goes Home first and asks again until it is really on', () => {
  const ride = rr.slice(rr.indexOf('function ride(r)'), rr.indexOf('async function shareLink'));
  assert.match(ride, /W\.goTab\('home'\)/);
  /* 27 Dec 2026 (two real phones: "Multi player frozen"): it still asks again until the ride is on, but five times a second for 8 s
     at most, it says "Getting the stream ready…" after 0.6 s, and it ends in words, never in silence. What cannot pass (reduced
     motion, Calm mode, no 3D) is said at once. Before: if (on()) return; if (!busy()) tryIt(); if (++n < 20) setTimeout(go, 800) */
  assert.match(ride, /if \(on\(\)\) return;\n\s+const y = why\(\); if \(y && sr\.waits && !sr\.waits\(y\)\) \{ say\(y\); return; \}\n\s+if \(!busy\(\)\) tryIt\(\); if \(on\(\)\) return;/);
  assert.match(ride, /if \(!said && t >= 600\) \{ said = true; say\('wait'\); \}/);
  assert.match(ride, /if \(t < WAIT\) setTimeout\(go, 200\); else say\(busy\(\) \? 'noload' : 'later'\);/);
  assert.doesNotMatch(ride, /setTimeout\(go, 800\)/);
});

test('Now is the first time to pick and the one chosen', () => {
  assert.match(rr, /const sl = \[\{ id: 'now', at: Math\.floor\(now \/ 60000\) \* 60000 \}\]\.concat\(C\.slots\(now\)\); if \(!S\.slot\) \{ S\.slot = 'now'/);
  assert.match(rr, /if \(S\.slot === 'now'\) S\.at = Math\.floor\(Date\.now\(\) \/ 60000\) \* 60000;/);
});

test('an invitation for now is open for both at once (core)', () => {
  const now = Date.UTC(2026, 11, 21, 18, 0, 30), at = Math.floor(now / 60000) * 60000, who = { uid: '11111111-1111-4111-8111-111111111111', name: 'Lena' };
  let mine = C.apply([], { k: 'i', seed: C.SEED, at }, who, true, now);
  assert.strictEqual(C.stage(mine[0], now), 'go', 'the sender can ride at once');
  let theirs = C.apply([], { k: 'i', seed: C.SEED, at }, who, false, now);
  assert.strictEqual(C.stage(theirs[0], now), 'asked');
  theirs = C.apply(theirs, { k: 'a', seed: C.SEED, at }, who, true, now);
  assert.strictEqual(C.stage(theirs[0], now), 'go', 'after yes the race starts');
});
