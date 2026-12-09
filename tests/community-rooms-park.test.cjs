'use strict';
/* 9 Dec 2026 (scale, TICKETS.md LS-SECURITY-2026-12 item 3): the one Community room must hold up at 10,000 people. A phone whose app
   sits in the background leaves the realtime room after a while (no presence, no chat INSERTs, no energy balls for a phone nobody
   looks at) and joins again when it comes back, which makes the chat reload what it missed. Same channel and payloads as before, so
   older app versions in the room keep working. Presence syncs are painted at most every 250 ms. Runs the real community-rooms.js
   against tools/sim/fake-realtime.cjs (no network). */
const test = require('node:test'), assert = require('node:assert');
const fs = require('fs'), path = require('path');
const rn = require('../tools/sim/rooms-node.cjs');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SRC = fs.readFileSync(path.join(__dirname, '..', 'community-rooms.js'), 'utf8');

test('a phone in the background leaves the room after the park delay and rejoins when it comes back', { timeout: 20000 }, async () => {
  const w = rn.world({ minMs: 5, maxMs: 20, parkMs: 300 });
  const a = w.phone('a'), b = w.phone('b'), c = w.phone('c');
  await a.start(); await b.start(); await c.start(); await sleep(500);
  assert.strictEqual(JSON.stringify(b.rooms.members().sort()), '["a","b","c"]');
  a.hide(); await sleep(100);
  assert.strictEqual(a.rooms.status(), 'in', 'a short trip to another app keeps you in the room');
  await sleep(500);
  assert.strictEqual(a.rooms.status(), 'parked'); assert.strictEqual(a.rooms.active(), false);
  assert.strictEqual(a.client.channels.size, 0, 'a parked phone holds no realtime channel');
  assert.ok(!b.rooms.has('a') && !c.rooms.has('a'), 'the others see the parked phone go: ' + JSON.stringify(b.rooms.members()));
  const before = a.got.insert;
  assert.strictEqual(w.srv.insert({ id: 'm1', room: 'all', body: 'hi' }), 2, 'chat goes only to phones that are looking');
  assert.strictEqual(a.got.insert, before);
  const n = a.status.length; a.show(); await sleep(500);
  assert.strictEqual(a.rooms.status(), 'in', 'back in front: in the room again');
  assert.ok(a.status.slice(n).includes('SUBSCRIBED'), 'rejoining reports SUBSCRIBED, which makes the chat reload what it missed');
  assert.ok(b.rooms.has('a') && a.rooms.has('b'), 'who is online is right again on both sides');
  assert.strictEqual(w.srv.insert({ id: 'm2', room: 'all', body: 'back' }), 3);
  assert.deepStrictEqual([...w.srv.topics.keys()], ['lowi-room-all'], 'the same one channel older app versions use');
  [a, b, c].forEach(p => p.rooms.stop()); await sleep(100);
  assert.strictEqual(w.srv.topics.size, 0);
});

test('coming back before the park delay cancels it; stop() while hidden leaves no timer behind', { timeout: 15000 }, async () => {
  const w = rn.world({ minMs: 5, maxMs: 20, parkMs: 300 });
  const a = w.phone('a'), b = w.phone('b');
  await a.start(); await b.start(); await sleep(300);
  a.hide(); await sleep(100); a.show(); await sleep(400);
  assert.strictEqual(a.rooms.status(), 'in'); assert.ok(b.rooms.has('a'));
  assert.ok(!a.events.some(e => e.type === 'parked'));
  b.hide(); b.rooms.stop(); await sleep(400);
  assert.strictEqual(b.rooms.status(), 'idle', 'a stopped room stays stopped'); b.show(); await sleep(200);
  assert.strictEqual(b.rooms.status(), 'idle', 'showing the page again does not restart a stopped room');
  a.rooms.stop();
});

test('presence syncs are painted at most every 250 ms, and the 90 s default stays', () => {
  assert.match(SRC, /PARK_MS=\+W\.LOWI_PARK_MS\|\|90000/);
  assert.match(SRC, /function onSync\(\)\{if\(!chan\|\|syncT\)return;syncT=setTimeout\(/);
  assert.match(SRC, /,250\);\}/);
});
