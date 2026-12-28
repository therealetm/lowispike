/* 22 Dec 2026, the owner: "when I clicked on the notification that told me that someone wanted to play with me, it just started the
   game, which doesn't make sense because the person who wanted to play with me isn't even on their phone yet. ... You know how
   multiplayer are supposed to work." A race between two friends starts in a waiting room: both there, a countdown, then both ride. */
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const L = require('../ride-lobby.js'), src = read('ride-lobby.js'), rr = read('ride-race.js');
const A = '11111111-1111-4111-8111-111111111111', B = '22222222-2222-4222-8222-222222222222';

test('both phones name the same room, whoever asks', () => {
  const at = Date.UTC(2026, 11, 22, 18, 0);
  assert.strictEqual(L.room(7, at, A, B), L.room(7, at, B, A));
  assert.notStrictEqual(L.room(7, at, A, B), L.room(7, at + 60000, A, B), 'another minute is another race');
  assert.notStrictEqual(L.room(7, at, A, B), L.room(8, at, A, B), 'another stream is another race');
  assert.match(L.room(7, at, A.toUpperCase(), B), /^lowi-race-[0-9a-z-]+$/);
});

test('the friend counts as there only while they are in the room', () => {
  assert.strictEqual(L.here({ [A]: [{ at: 1 }] }, A), true);
  assert.strictEqual(L.here({ [A]: [{ at: 1 }] }, B), false);
  assert.strictEqual(L.here({ [B]: [] }, B), false);
  assert.strictEqual(L.here(null, A), false);
});

test('"is waiting for you" is only true for half a minute after their last signal', () => {
  const now = 1e12;
  assert.strictEqual(L.fresh(now - 5000, now), true);
  assert.strictEqual(L.fresh(now - 31000, now), false);
  assert.strictEqual(L.fresh(0, now), false);
  assert.strictEqual(L.wkey(7, 120000, A), '7.2.' + A);
});

test('the ride starts only after the countdown with both in the room, and the countdown stops when one leaves', () => {
  /* 27 Dec 2026 (two real phones: "Multi player frozen"): each phone no longer counts its own 3 s from when IT saw the other. The
     start is one moment agreed through the room (tests/race-live-20261227.test.cjs); what this test guards still holds: no ride
     before the count has run with both there, and one leaving stops it. Before: the four lines of the old onSync:
       const both = here(st, L.r.with.uid);
       if (both && L.state !== 'count') { L.state = 'count'; L.n = COUNT; …
       if (L.n <= 0) { stopCount(); go(true); }
       else if (!both && L.state === 'count') { stopCount(); L.state = 'wait'; … */
  const tick = src.slice(src.indexOf('    function tick() {'), src.indexOf('    function onSync()'));
  assert.match(src, /function present\(l\) \{ let st = null; try \{ st = l\.ch\.presenceState\(\); \} catch \(e\) \{ st = null; \} return here\(st, l\.r\.with\.uid\); \}/);
  assert.match(tick, /const t = now\(\), m = mine\(l\), both = present\(l\);/);
  assert.match(tick, /if \(!l\.startAt && can\) \{ l\.goId = \(l\.goId \| 0\) \+ 1; l\.startAt = t \+ COUNT \* 1000 \+ 250;/, 'the count begins only when both are there and both can start');
  assert.match(tick, /if \(l\.startAt && t >= l\.startAt - 2\) \{ go\(true\); return; \}/, 'the ride starts when the count has run, not before');
  assert.match(tick, /if \(!both && l\.bothAt\) \{ l\.bothAt = 0; l\.left = true; l\.peer = \{ v: 0, r: 0, why: '' \}; l\.startAt = 0;/, 'one leaves: the count stops and the room waits again');
  assert.match(tick, /const st = l\.startAt \? 'count' : 'wait', n = l\.startAt \? count\(l\.startAt, t\) : COUNT;/);
  assert.match(src, /function onSync\(\) \{ tick\(\); \}/);
  assert.strictEqual(L.COUNT, 3);
});

test('nobody is stuck: Play alone and Back are always there, in three languages', () => {
  assert.match(src, /alone: T\('Play alone', 'Allein spielen', 'Jugar solo'\)/);
  assert.match(src, /page\.back\.addEventListener\('click', leave\); page\.alone\.addEventListener\('click', \(\) => go\(false\)\);/);
  assert.match(src, /wait: T\('Waiting for ' \+ n \+ '…', 'Warten auf ' \+ n \+ '…', 'Esperando a ' \+ n \+ '…'\)/);
});

test('a race with a friend goes through the room; a race they already rode, or a link, starts at once', () => {
  const ride = rr.slice(rr.indexOf('    function ride(r) {'), rr.indexOf('    function rideNow(r) {'));
  assert.match(ride, /if \(r && r\.with && r\.with\.uid && !r\.theirs && !r\.mine && lb && lb\.open\) \{/);
  assert.match(ride, /if \(lb\.open\(r, \{ go: \(\) => rideNow\(r\), back: \(\) => \{ if \(from\) open\(\); else askSoon\(\); \} \}\)\) return;/);
  assert.match(ride, /\n        rideNow\(r\);\n    \}/);
});

test('an invitation for now puts the sender in the room, and the card says "waiting" only when it is true', () => {
  assert.match(rr, /if \(S\.slot === 'now'\) room = load\(\)\.find\(x => x\.id === id\) \|\| null;/);
  assert.match(rr, /if \(room\) ride\(room\);/);
  assert.match(rr, /if \(lb && lb\.waiting\(r\) && !r\.theirs && !r\.mine && /);
  assert.doesNotMatch(rr, /They\\'re waiting/);
  assert.match(rr, /join: T\('Join', 'Beitreten', 'Entrar'\)/);
});

test('the module is loaded before the race module and kept for offline', () => {
  assert.ok(read('apple-ui.js').includes("'ride-race-core.js','ride-lobby.js','ride-race.js'"));
  assert.ok(read('sw.js').includes('"ride-lobby.js"'));
});
