'use strict';
/* 27 Dec 2026, the owner after the first try on two real iPhones: "Multi player frozen when playing with someone else & we still
   don't see the other playing whiles playing against each other fix that". The same day came a report from another iPhone that
   the game would not start.

   What was wrong is written in DECISIONS.md ("two phones, one race"). This file holds the rules that came out of it:
   1. The start is one moment agreed through the room, never two countdowns and never the two phones' clocks.
   2. A phone that cannot start says so, and the other phone is told. A start never ends in silence, alone or in a race.
   3. The friend is in your picture from the first frame: their own picture, or a stand-in in their colour until it is here.
   4. Nothing is built again and again while you ride: a place is numbers, a name tag is drawn once.
   The same thing with two real browsers and a stand-in server: tests/race-two-phones-live.cjs (not in this suite). */
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const LB = require('../ride-lobby.js'), lb = read('ride-lobby.js'), sr = read('stream-ride.js'), rr = read('ride-race.js'), css = read('stream-ride.css');
const cut = (src, a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, 'found: ' + a.slice(0, 40)); return src.slice(i, j); };
const A = '00000000-0000-4000-8000-000000000101', B = '00000000-0000-4000-8000-000000000102';   /* fixture people: Lena, Tom */
const rnd = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/* ---------- 1. the rules of the start, pure ---------- */
test('one phone sets the start, the same answer on both, whoever opened the room', () => {
  assert.strictEqual(LB.host(A, B), true); assert.strictEqual(LB.host(B, A), false);
  assert.strictEqual(LB.host(A.toUpperCase(), B), true, 'however the id is written');
  assert.strictEqual(LB.host(A, A), false, 'never both');
});

test('the other phone counts from the message\'s arrival, never from the two clocks', () => {
  /* the first phone says "in 3000 ms" as the message leaves; the second adds that to when it arrived on its OWN clock */
  assert.strictEqual(LB.startRaw(0, 500000, 3000), 503000);
  assert.strictEqual(LB.startRaw(503000, 500240, 2750), 502990, 'a later message that was held up less on the way is the better answer');
  assert.strictEqual(LB.startRaw(503000, 500400, 2750), 503000, 'one that was held up longer changes nothing');
  assert.strictEqual(LB.startRaw(0, 1000, -5), 1000); assert.strictEqual(LB.startRaw(0, 1000, 1e9), 11000, 'what arrives is clamped');
  assert.strictEqual(LB.startAt(503000, 120), 502880, 'the way itself is taken off');
  assert.strictEqual(LB.startAt(503000, 99999), 503000 - LB.LAG_MAX, 'but never more than LAG_MAX: a wrong measure cannot start a phone seconds early');
  assert.strictEqual(LB.startAt(503000, -50), 503000); assert.strictEqual(LB.startAt(503000, NaN), 503000);
});

test('both phones show the same number: 3, 2, 1, never 0 and never more than 3', () => {
  const at = 10000;
  assert.strictEqual(LB.count(at, at - 3250), 3); assert.strictEqual(LB.count(at, at - 3000), 3); assert.strictEqual(LB.count(at, at - 2999), 3);
  assert.strictEqual(LB.count(at, at - 2000), 2); assert.strictEqual(LB.count(at, at - 1001), 2); assert.strictEqual(LB.count(at, at - 1000), 1);
  assert.strictEqual(LB.count(at, at - 1), 1); assert.strictEqual(LB.count(at, at), 1); assert.strictEqual(LB.count(at, at + 500), 1);
  assert.strictEqual(LB.count(at, at - 9000), LB.COUNT);
});

test('who is ahead, in metres, and the words do not flicker when you ride level', () => {
  assert.deepStrictEqual(LB.gap(100, 100, ''), { k: 'side', m: 0 });
  assert.deepStrictEqual(LB.gap(100, 106, ''), { k: 'side', m: 0 }); assert.deepStrictEqual(LB.gap(100, 107, ''), { k: 'ahead', m: 7 });
  assert.deepStrictEqual(LB.gap(100, 60, ''), { k: 'behind', m: 40 });
  assert.deepStrictEqual(LB.gap(100, 108, 'side'), { k: 'side', m: 0 }, 'said "side by side": stays until 9 m');
  assert.deepStrictEqual(LB.gap(100, 110, 'side'), { k: 'ahead', m: 10 });
  assert.deepStrictEqual(LB.gap(100, 105, 'ahead'), { k: 'ahead', m: 5 }, 'said "ahead": stays until 4 m');
  assert.deepStrictEqual(LB.gap(100, 104, 'ahead'), { k: 'side', m: 0 });
  let was = '', flips = 0; const r = rnd(7);
  for (let i = 0; i < 400; i++) { const k = LB.gap(100, 106 + (r() - .5) * 2, was).k; if (was && k !== was) flips++; was = k; }
  assert.ok(flips <= 1, 'a metre of jitter round the line changes the words at most once, not ' + flips + ' times');
});

test('what the other phone says about itself is cleaned before it is used', () => {
  assert.strictEqual(LB.cleanHi(null), null); assert.strictEqual(LB.cleanHi({ r: 1 }), null, 'no version: an older app, not a word');
  assert.strictEqual(LB.cleanHi({ v: 1, r: 1 }), null);
  /* 28 Dec 2026: the word also carries the stamps the way is measured with (t, e, d); was: five fields */
  assert.deepStrictEqual(LB.cleanHi({ v: 2, r: 1 }), { v: 2, r: 1, why: '', c: '', lv: 0, t: 0, e: 0, d: -1 });
  assert.deepStrictEqual(LB.cleanHi({ v: 2, r: 2, why: 'motion<script>', c: 'abc', lv: 4 }), { v: 2, r: 2, why: 'motionscript', c: 'abc', lv: 4, t: 0, e: 0, d: -1 });
  assert.deepStrictEqual(LB.cleanHi({ v: 2, r: 1, t: 5000.4, e: 9100200.6, d: 12.2 }), { v: 2, r: 1, why: '', c: '', lv: 0, t: 5000, e: 9100201, d: 12 });
  assert.deepStrictEqual(LB.cleanHi({ v: 2, r: 1, t: -4, e: 'x', d: 1e9 }), { v: 2, r: 1, why: '', c: '', lv: 0, t: 0, e: 0, d: -1 }, 'stamps that are not stamps are none');
  assert.strictEqual(LB.cleanHi({ v: 2, r: 7 }).r, 0); assert.strictEqual(LB.cleanHi({ v: 2, r: 1, c: 'x'.repeat(999) }).c, '', 'a look that is too long is not a look');
  assert.strictEqual(LB.cleanHi({ v: 2, r: 1, lv: 1e9 }).lv, 0);
  assert.strictEqual(LB.cleanDone({ s: -1 }), null); assert.strictEqual(LB.cleanDone({ s: Infinity }), null); assert.strictEqual(LB.cleanDone({ s: 2e7 }), null); assert.strictEqual(LB.cleanDone('x'), null);
  assert.deepStrictEqual(LB.cleanDone({ s: 812.4, st: 9, time: 61.5 }), { score: 812, st: 3, time: 61.5 });
  assert.deepStrictEqual(LB.cleanDone({ s: 0 }), { score: 0, st: 0, time: 0 });
});

/* ---------- 2. two phones in the real room code, on a made-up network with made-up clocks ---------- */
/* Every timer of both phones runs on one true time line; each phone's own clock (performance.now) is hours away from the other's.
   The room's channel is a stand-in that carries presence and broadcast with a delay, jitter and loss per message; like a real
   socket it never hands a phone two messages in the wrong order (a late one holds back those behind it). */
function world(o) {
  o = o || {}; const r = rnd(o.seed || 1); let T = 0, seq = 0; const q = [];
  const at = (t, fn) => { const e = { t, fn, n: seq++, off: false }; q.push(e); return e; };
  const flush = () => new Promise(res => setImmediate(res));
  async function run(ms) { const to = T + ms; await flush();
    for (;;) { let b = null; for (const e of q) if (!e.off && e.t <= to && (!b || e.t < b.t || (e.t === b.t && e.n < b.n))) b = e;
      if (!b) break; q.splice(q.indexOf(b), 1); T = Math.max(T, b.t); b.fn(); await flush(); }
    T = to; await flush(); }
  const leg = p => Math.max(0, (p.lat == null ? o.lat || 0 : p.lat) / 2 + r() * (o.jit || 0) / 2);
  const topics = {};   /* topic -> { chans: [], here: Set } */
  const topic = n => topics[n] || (topics[n] = { chans: [], here: new Set() });
  const inOrder = (c, t) => (c.last = Math.max((c.last || 0) + .001, t));
  const sync = tp => { const keys = Array.from(tp.here); for (const c of tp.chans) at(inOrder(c, T + leg(c.p)), () => { if (!c.joined) return; c.view = keys; c.fire('presence', 'sync', {}); }); };
  function phone(uid, name, env) {
    env = env || {}; const p = { uid, name, lat: env.lat, off: env.clock || 0, starts: [], results: [], rooms: [], rivalAt: 0, rival: [], env, sent: 0, made: [] };
    const timers = new Map(); let tid = 0;
    const mk = () => { const kids = {}, cls = new Set(); const e = { style: { setProperty() { } }, hidden: false, textContent: '', innerHTML: '', className: '', isConnected: true, id: '',
      classList: { add: c => cls.add(c), remove: c => cls.delete(c), toggle: (c, on) => { if (on === undefined ? !cls.has(c) : on) cls.add(c); else cls.delete(c); }, contains: c => cls.has(c) },
      setAttribute() { }, getAttribute: () => null, addEventListener() { }, appendChild() { }, remove() { e.isConnected = false; }, focus() { }, querySelector: s => kids[s] || (kids[s] = mk()), querySelectorAll: () => [] }; p.made.push(e); return e; };
    const D = { documentElement: mk(), head: mk(), body: mk(), hidden: false, addEventListener() { }, createElement: mk, getElementById: () => null, querySelector: s => (s === '.tab.active' ? { id: 'tab-home' } : null), querySelectorAll: () => [] };
    const lis = {};
    const ride = p.ride = { y: env.why || '', on: false, d: 12, v: 30, score: 0, mode: 'ride' };
    const WAITS = { loading: 1, making: 1, water: 1 };
    const W = p.W = { document: D, performance: { now: () => T + p.off }, console,
      setTimeout: (fn, ms) => { const id = ++tid; timers.set(id, at(T + Math.max(0, +ms || 0), () => { timers.delete(id); fn(); })); return id; },
      clearTimeout: id => { const e = timers.get(id); if (e) { e.off = true; timers.delete(id); } },
      setInterval: (fn, ms) => { const id = ++tid; const again = () => { timers.set(id, at(T + ms, () => { again(); fn(); })); }; again(); return id; },
      clearInterval: id => { const e = timers.get(id); if (e) { e.off = true; timers.delete(id); } },
      addEventListener: (k, fn) => { (lis[k] = lis[k] || []).push(fn); }, dispatchEvent: ev => { (lis[ev.type] || []).forEach(f => f(ev)); return true; },
      CustomEvent: function (type, init) { this.type = type; this.detail = init && init.detail; },
      goTab() { },
      LOWI_CLOUD_X: { state: () => ({ live: true, uid }), client: async () => sb },
      LowiHost: { user: () => ({ name }) },
      LowiStreamRide: { why: () => ride.y, ready: () => ride.y, waits: y => !!WAITS[y], words: y => 'why:' + y, look: () => ({ on: ride.on }), exit() { },
        rival: x => { p.rival.push(x); return true; }, rivalAt: (d, k, th, h, v) => { p.rivalAt++; p.lastAt = [d, k, th, h, v]; return true; },
        pos: () => (ride.on ? { d: ride.d, k: 0, th: 0, h: 0, v: ride.v, score: ride.score, mode: ride.mode } : null) } };
    W.window = W; W.clearTimeout = W.clearTimeout; W.Promise = Promise;
    W.addEventListener('lowi:race-result', ev => p.results.push(ev.detail)); W.addEventListener('lowi:race-room', ev => p.rooms.push(ev.detail.open));
    const sb = { channel(n, opts) { const tp = topic(n), key = opts && opts.config && opts.config.presence && opts.config.presence.key;
        const c = { p, n, key, hs: [], joined: false, view: [], channelAdapter: { canPush: () => c.joined && !p.cut },
          on(type, f, fn) { c.hs.push({ type, ev: f.event, fn }); return c; },
          fire(type, ev, payload) { for (const h of c.hs) if (h.type === type && h.ev === ev) h.fn({ event: ev, payload }); },
          subscribe(cb) { at(T + leg(p), () => { c.joined = true; tp.chans.push(c); cb('SUBSCRIBED'); }); return c; },
          track() { return new Promise(res => at(T + leg(p), () => { if (key) { tp.here.add(key); sync(tp); } res('ok'); })); },
          untrack() { if (key && tp.here.delete(key)) sync(tp); },
          presenceState() { const st = {}; for (const k of c.view) st[k] = [{ at: 1 }]; return st; },
          send(m) { p.sent++; if (p.cut) return Promise.resolve('error'); const wire = JSON.stringify(o.wire ? o.wire(m.event, p.name, JSON.parse(JSON.stringify(m.payload))) : m.payload), up = leg(p);
            for (const d of tp.chans) if (d !== c && d.joined) { if (r() < (o.loss || 0) || (o.drop && o.drop(m.event, p.name, m.payload))) continue; at(inOrder(d, T + up + leg(d.p)), () => { if (d.joined && !d.p.cut) d.fire('broadcast', m.event, JSON.parse(wire)); }); }
            return Promise.resolve('ok'); } };
        return c; },
      removeChannel(c) { c.joined = false; const tp = topic(c.n), i = tp.chans.indexOf(c); if (i >= 0) tp.chans.splice(i, 1); if (c.key && tp.here.delete(c.key)) sync(tp); } };
    p.sb = sb;
    vm.runInNewContext(lb, W);
    p.L = W.LowiRideLobby;
    p.page = () => p.made.filter(e => e.id === 'rlPage').pop();
    p.says = () => { const g = p.page(); return g ? [g.querySelector('.rl-t').textContent, g.querySelector('.rl-s').textContent, g.querySelector('.rl-num').textContent] : null; };
    p.open = other => p.L.open({ id: 'r1', seed: 7, at: 60000 * 29000000, with: { uid: other.uid, name: other.name } }, { go: tg => { p.starts.push({ T, tg }); ride.on = true; ride.t0 = T; }, back: () => { p.back = (p.back | 0) + 1; } });
    return p;
  }
  return { phone, run, now: () => T, at };
}
/* an app from before 27 Dec in the room: it is there, and it never says hi */
function oldPhone(w, lena) { const c = lena.sb.channel(LB.room(7, 60000 * 29000000, A, B), { config: { presence: { key: B } } }); c.p = { lat: 0 }; c.subscribe(() => { c.track(); }); return c; }

async function race(o, envA, envB) {
  const w = world(o), lena = w.phone(A, 'Lena', Object.assign({ clock: 5000 }, envA)), tom = w.phone(B, 'Tom', Object.assign({ clock: 9.1e6 }, envB));
  return { w, lena, tom };
}

test('two phones, two clocks hours apart: one countdown, and both rides begin at the same moment', async () => {
  for (const [name, o, slack] of [['a good connection', { lat: 60, jit: 30, seed: 2 }, 120], ['150 ms each way', { lat: 150, jit: 60, seed: 3 }, 160], ['600 ms each way', { lat: 600, jit: 100, seed: 4 }, 150],
    ['four in ten messages lost', { lat: 120, jit: 80, loss: .4, seed: 5 }, 200]]) {
    const { w, lena, tom } = await race(o);
    assert.strictEqual(lena.open(tom), true); await w.run(900); assert.strictEqual(lena.starts.length, 0, name + ': alone in the room, nothing starts');
    assert.strictEqual(lena.L.look().state, 'wait');
    assert.strictEqual(tom.open(lena), true);
    const seen = { l: new Set(), t: new Set() }; let same = 0, both = 0;
    for (let i = 0; i < 120 && !(lena.starts.length && tom.starts.length); i++) { await w.run(50);
      const a = lena.L.look(), b = tom.L.look(); if (a.state === 'count') seen.l.add(a.n); if (b.state === 'count') seen.t.add(b.n);
      if (a.state === 'count' && b.state === 'count') { both++; if (a.n === b.n) same++; } }
    assert.strictEqual(lena.starts.length, 1, name + ': the first phone started'); assert.strictEqual(tom.starts.length, 1, name + ': the second phone started');
    assert.ok(lena.starts[0].tg && tom.starts[0].tg, 'together');
    const apart = Math.abs(lena.starts[0].T - tom.starts[0].T);
    assert.ok(apart <= slack, name + ': the two starts are ' + Math.round(apart) + ' ms apart (allowed ' + slack + ')');
    if (!o.loss) assert.deepStrictEqual(Array.from(seen.l).sort(), [1, 2, 3], name + ': the first phone showed 3, 2, 1');
    else assert.ok(seen.l.has(1), name + ': the first phone counted down');
    assert.ok(seen.t.has(1) && seen.t.size >= 2, name + ': the second phone counted down too');
    assert.ok(both > 10 && same / both >= (slack > 300 ? .6 : .85), name + ': the same number on both, ' + same + ' of ' + both + ' looks');
    assert.ok(lena.rival.length >= 1 && lena.rival[0].start === true && lena.rival[0].name === 'Tom', 'the friend is put at the start line with their name before the ride begins');
    assert.ok(tom.rival.length >= 1 && tom.rival[0].start === true && tom.rival[0].name === 'Lena');
  }
});

test('a word that is lost on the way never leaves one phone riding and the other waiting in the room', async () => {
  /* four in ten messages lost, thirty different races, one phone in the room first or both at once */
  let worst = 0;
  for (let seed = 20; seed < 50; seed++) {
    const { w, lena, tom } = await race({ lat: 120, jit: 80, loss: .4, seed });
    lena.open(tom); if (seed % 2) await w.run(900); tom.open(lena);
    for (let i = 0; i < 240 && !(lena.starts.length && tom.starts.length); i++) await w.run(50);
    assert.ok(lena.starts.length === 1 && tom.starts.length === 1 && lena.starts[0].tg && tom.starts[0].tg, 'race ' + seed + ': both started, together (' + lena.starts.length + ', ' + tom.starts.length + ')');
    worst = Math.max(worst, Math.abs(lena.starts[0].T - tom.starts[0].T));
  }
  assert.ok(worst <= 700, 'and never far apart: at worst ' + Math.round(worst) + ' ms');
  /* every "hi" from the second phone is lost: the first takes it for an older app and counts by itself, but it keeps sending its
     start, and the second phone follows it */
  const a = await race({ lat: 100, jit: 30, seed: 51, drop: (ev, from) => ev === 'hi' && from === 'Tom' });
  a.lena.open(a.tom); a.tom.open(a.lena); for (let i = 0; i < 160 && !(a.lena.starts.length && a.tom.starts.length); i++) await a.w.run(50);
  assert.ok(a.lena.starts.length === 1 && a.tom.starts.length === 1, 'both started');
  assert.ok(Math.abs(a.lena.starts[0].T - a.tom.starts[0].T) <= 200, 'on one start: ' + Math.round(Math.abs(a.lena.starts[0].T - a.tom.starts[0].T)) + ' ms apart');
  /* every "go" is lost as well: the second phone starts the moment it hears that the first is riding */
  const b = await race({ lat: 100, jit: 30, seed: 52, drop: (ev, from) => (ev === 'hi' && from === 'Tom') || ev === 'go' });
  b.lena.open(b.tom); b.tom.open(b.lena); for (let i = 0; i < 200 && !(b.lena.starts.length && b.tom.starts.length); i++) await b.w.run(50);
  assert.ok(b.lena.starts.length === 1 && b.tom.starts.length === 1, 'both started');
  assert.ok(b.tom.starts[0].T - b.lena.starts[0].T <= 600 && b.tom.starts[0].T >= b.lena.starts[0].T, 'the second a moment after the first: ' + Math.round(b.tom.starts[0].T - b.lena.starts[0].T) + ' ms');
});

test('the start is set only when both can start; a phone that is still getting ready is waited for and says so', async () => {
  const { w, lena, tom } = await race({ lat: 80, jit: 20, seed: 6 }, null, { why: 'loading' });
  lena.open(tom); tom.open(lena); await w.run(2500);
  assert.strictEqual(lena.starts.length + tom.starts.length, 0, 'no start while one is not ready');
  assert.strictEqual(lena.L.look().state, 'wait'); assert.strictEqual(lena.L.look().peer, 0);
  assert.match(lena.says()[1], /Tom is getting ready/, 'the waiting phone is told why: ' + lena.says()[1]);
  assert.match(tom.says()[1], /Getting the stream ready/, 'and the one that is not ready says so itself');
  tom.ride.y = ''; await w.run(4500);
  assert.strictEqual(lena.starts.length, 1); assert.strictEqual(tom.starts.length, 1);
  assert.ok(Math.abs(lena.starts[0].T - tom.starts[0].T) <= 140, 'then both start together');
});

test('a phone that cannot start says so in words at once, and the other phone is told', async () => {
  const { w, lena, tom } = await race({ lat: 80, jit: 20, seed: 7 }, null, { why: 'motion' });
  lena.open(tom); tom.open(lena);
  assert.strictEqual(tom.says()[0], 'This phone cannot start the game', 'said the moment the room opens, before any connection');
  assert.strictEqual(tom.says()[1], 'why:motion', 'with the ride\'s own sentence for why and what to do');
  assert.ok(tom.page().classList.contains('cant'));
  await w.run(1500);
  assert.strictEqual(lena.L.look().peer, 2, 'the other phone knows');
  assert.strictEqual(lena.says()[0], 'Tom\'s phone cannot start the game right now.');
  assert.ok(lena.page().classList.contains('pcant') && !lena.page().classList.contains('cant'));
  assert.strictEqual(lena.page().querySelector('.rl-alone').hidden, false, 'and can still play alone');
  await w.run(8000);
  assert.strictEqual(lena.starts.length + tom.starts.length, 0, 'nothing starts, and nothing counts down');
  assert.strictEqual(lena.L.look().state, 'wait');
  /* a phone that stays "in a moment" for too long says so too, instead of waiting for ever */
  const x = await race({ lat: 80, seed: 8 }, null, { why: 'loading' });
  x.lena.open(x.tom); x.tom.open(x.lena); await x.w.run(LB.READY_MS + 1500);
  assert.strictEqual(x.tom.L.look().me, 2); assert.strictEqual(x.tom.says()[1], 'why:later'); assert.strictEqual(x.lena.L.look().peer, 2);
});

test('one leaves during the countdown: it stops on the other phone, which waits again and says who left', async () => {
  const { w, lena, tom } = await race({ lat: 80, jit: 20, seed: 9 });
  lena.open(tom); tom.open(lena);
  for (let i = 0; i < 60 && lena.L.look().state !== 'count'; i++) await w.run(50);
  assert.strictEqual(lena.L.look().state, 'count'); await w.run(600);
  tom.L.leave(); await w.run(700);
  assert.strictEqual(tom.back, 1, 'Back is one step'); assert.strictEqual(tom.L.look().state, '');
  assert.strictEqual(lena.L.look().state, 'wait'); assert.match(lena.says()[0], /Tom left the room\. Waiting for Tom/);
  await w.run(6000); assert.strictEqual(lena.starts.length, 0, 'and no ride starts alone behind their back');
});

test('an app from before this change in the room: this phone follows its own 3 seconds instead of waiting for ever', async () => {
  const w = world({ lat: 60, seed: 10 }), lena = w.phone(A, 'Lena', { clock: 123 });
  lena.open({ uid: B, name: 'Tom' }); await w.run(400); oldPhone(w, lena); await w.run(LB.OLD_MS - 300);
  assert.strictEqual(lena.L.look().state, 'wait', 'it waits a moment for the other phone\'s word');
  await w.run(700); assert.strictEqual(lena.L.look().old, true); assert.strictEqual(lena.L.look().state, 'count');
  await w.run(3200); assert.strictEqual(lena.starts.length, 1); assert.strictEqual(lena.starts[0].tg, true);
  /* the old app counts 3 s from the moment it saw both in the room (here about 0.5 s in): this phone starts with it, not a second later */
  if (process.env.RACE_NUMBERS) console.log('old app in the room: this phone started at ' + Math.round(lena.starts[0].T) + ' ms');
  assert.ok(lena.starts[0].T >= 3300 && lena.starts[0].T <= 3750, 'started at ' + Math.round(lena.starts[0].T) + ' ms, with the old app\'s own 3 seconds');
});

test('28 Dec: an app from before the change finishes after you: the room closes, and the end card asks the server who won', async () => {
  const w = world({ lat: 60, seed: 12 }), lena = w.phone(A, 'Lena', { clock: 123 });
  lena.open({ uid: B, name: 'Tom' }); await w.run(400); const old = oldPhone(w, lena); await w.run(LB.OLD_MS + 3600);
  assert.strictEqual(lena.starts.length, 1); assert.strictEqual(lena.L.look().state, 'ride');
  /* the old app says where it is with the same word, without a version */
  old.send({ type: 'broadcast', event: 'light', payload: { s: 3, d: 40, k: 0, th: 0, h: 0, v: 30 } }); await w.run(300);
  assert.ok(lena.rivalAt >= 1, 'its place is drawn');
  lena.ride.mode = 'end'; lena.W.dispatchEvent({ type: 'lowi:ride-finish', detail: { score: 9, st: 1, time: 50 } }); await w.run(3000);
  assert.strictEqual(lena.L.look().state, 'ride', 'she finished first: the room stays for the other finish'); assert.strictEqual(lena.L.live('r1'), true);
  /* it finishes: only "done", no time, and nothing after it */
  old.send({ type: 'broadcast', event: 'light', payload: { s: 12, done: true } }); await w.run(400);
  assert.strictEqual(lena.L.live('r1'), false, 'the end card no longer says "still playing"');
  await w.run(1500);
  assert.strictEqual(lena.L.look().state, '', 'and the room is closed 1.5 s later (it stayed open for 150 s)');
  assert.strictEqual(lena.rooms[lena.rooms.length - 1], false);
  assert.strictEqual(lena.results.length, 0, 'its result is not made up here: it comes from the server');
  assert.match(lb, /else if \(!l\.over\) \{ l\.over = true; if \(l\.fin\) setTimeout\(\(\) => \{ if \(L === l\) end\(\); \}, 1500\); \}/);
  assert.match(rr, /if \(ev && ev\.detail && ev\.detail\.open === false && cardId\) \{ const r = load\(\)\.find\(x => x\.id === cardId\); if \(r && r\.mine && !r\.theirs && r\.with\.uid\) setTimeout\(\(\) => \{ sync\(true\); \}, 2500\); \}/,
    'the room closed without their result: the server is asked once');
});

test('in the ride: places arrive as numbers, the chip says who leads, and both phones learn who won', async () => {
  const { w, lena, tom } = await race({ lat: 100, jit: 40, seed: 11 });
  lena.open(tom); tom.open(lena);
  for (let i = 0; i < 160 && !(lena.starts.length && tom.starts.length); i++) await w.run(50);
  const chip = p => p.made.filter(e => e.id === 'rlRival').pop();
  /* Tom rides faster */
  for (let i = 0; i < 40; i++) { lena.ride.d += 30 * .1; tom.ride.d += 40 * .1; tom.ride.score = i * 3; await w.run(100); }
  assert.ok(lena.rivalAt >= 15 && tom.rivalAt >= 15, 'about five places a second each way (' + lena.rivalAt + ', ' + tom.rivalAt + ', starts ' + JSON.stringify([lena.starts, tom.starts]) + ')');
  assert.ok(Math.abs(lena.lastAt[0] - tom.ride.d) < 12, 'Lena\'s ride knows where Tom is');
  assert.strictEqual(lena.rival.filter(x => x && !x.start).length, 0, 'and nothing but numbers went into the ride after the start');
  assert.match(chip(lena).querySelector('.rl-cg').textContent, /^\d+ m ahead$/); assert.strictEqual(chip(lena).className, 'ahead');
  assert.match(chip(tom).querySelector('.rl-cg').textContent, /^\d+ m behind$/);
  assert.strictEqual(chip(lena).querySelector('.rl-cn').textContent, 'Tom'); assert.ok(+chip(lena).querySelector('.rl-cl span').textContent > 60, 'his light, live');
  assert.strictEqual(lena.L.live('r1'), true);
  /* Tom finishes: Lena is told at once */
  tom.ride.mode = 'end'; tom.W.dispatchEvent({ type: 'lowi:ride-finish', detail: { score: 140, st: 2, time: 41.5 } }); await w.run(600);
  assert.deepStrictEqual(lena.results.map(x => [x.id, x.uid, x.score, x.st, x.time]), [['r1', B, 140, 2, 41.5]], 'his result is on her phone, once');
  assert.strictEqual(chip(lena).querySelector('.rl-cg').textContent, 'finished'); assert.strictEqual(lena.L.live('r1'), false);
  assert.strictEqual(chip(tom).hidden, true, 'on his end card the chip steps aside'); assert.strictEqual(tom.L.look().state, 'ride', 'his room stays for her finish');
  /* Lena finishes: both know, both rooms close */
  lena.ride.mode = 'end'; lena.W.dispatchEvent({ type: 'lowi:ride-finish', detail: { score: 95, st: 1, time: 48 } }); await w.run(2500);
  assert.deepStrictEqual(tom.results.map(x => [x.uid, x.score]), [[A, 95]]);
  assert.strictEqual(lena.L.look().state, ''); assert.strictEqual(tom.L.look().state, '');
  assert.strictEqual(lena.rival[lena.rival.length - 1], null, 'the friend is taken out of the ride when the room ends');
});

test('the friend leaves mid-race, or is not heard: the chip says so instead of standing still', async () => {
  const { w, lena, tom } = await race({ lat: 100, seed: 12 });
  lena.open(tom); tom.open(lena);
  for (let i = 0; i < 160 && !(lena.starts.length && tom.starts.length); i++) await w.run(50);
  await w.run(1500);
  const chip = p => p.made.filter(e => e.id === 'rlRival').pop();
  tom.cut = true; await w.run(4200);   /* his connection is gone: nothing arrives */
  assert.strictEqual(chip(lena).querySelector('.rl-cg').textContent, 'no signal'); assert.strictEqual(chip(lena).className, 'off');
  const sent = tom.sent; await w.run(2000);
  assert.strictEqual(tom.sent, sent, 'and his phone sends nothing into a room that is not connected (the library would post each one over HTTP)');
  tom.cut = false; await w.run(900);
  assert.match(chip(lena).querySelector('.rl-cg').textContent, /side by side|m ahead|m behind/, 'heard again: he is back');
  tom.ride.on = false; await w.run(700);   /* he taps the X: his ride is gone */
  assert.strictEqual(chip(lena).querySelector('.rl-cg').textContent, 'left the race');
  assert.strictEqual(lena.L.look().state, 'ride', 'her own ride goes on');
});

test('28 Dec, the slow network: the way between the phones is measured before the countdown, so the first "in N ms" is already right', async () => {
  /* pure: my stamp comes back with how long it was held */
  assert.strictEqual(LB.half(10000, 8000, 800), 600, 'there and back 1200 ms: 600 each way');
  assert.strictEqual(LB.half(10000, 8000, 0), 1000); assert.strictEqual(LB.half(10000, 0, 0), -1, 'no stamp, no measure');
  assert.strictEqual(LB.half(10000, 8000, 2500), -1, 'held longer than the whole way: not a measure'); assert.strictEqual(LB.half(1e6, 1, 0), -1);
  assert.strictEqual(LB.lagOf(600, 0), 600); assert.strictEqual(LB.lagOf(0, 580), 580); assert.strictEqual(LB.lagOf(640, 590), 590); assert.strictEqual(LB.lagOf(0, 0), 0);
  assert.strictEqual(LB.LAG_MAX, 1000); assert.strictEqual(LB.startAt(503000, 600), 502400, 'all of a 600 ms way is taken off');
  assert.ok(LB.OLD_MS >= 2400 && LB.OLD_MS <= 2600, 'a first word 1.5 s late is a slow network; an old app\'s own 3 seconds are still met');
  /* two phones, 600 ms each way, either of them first in the room */
  for (const first of ['Lena', 'Tom']) {
    const gos = [], w = world({ lat: 600, jit: 100, seed: first === 'Lena' ? 41 : 42, drop: (ev, from, p) => { if (ev === 'go') gos.push(p); return false; } });
    const lena = w.phone(A, 'Lena', { clock: 5000 }), tom = w.phone(B, 'Tom', { clock: 9.1e6 }); await w.run(200);
    const a = first === 'Lena' ? lena : tom, b = first === 'Lena' ? tom : lena;
    a.open(b); await w.run(3000); b.open(a);
    /* the second phone's plan, on the one true time line, from the first moment it counts */
    const plans = [];
    for (let i = 0; i < 400 && !(lena.starts.length && tom.starts.length); i++) { await w.run(25); const k = tom.L.look(); if (k.state === 'count' && k.startIn > 0) plans.push(w.now() + k.startIn); }
    assert.ok(lena.starts.length === 1 && tom.starts.length === 1, first + ' first: both started');
    assert.strictEqual(lena.L.look().old || tom.L.look().old, false, first + ' first: neither took the slow network for an old app');
    assert.ok(gos.length >= 8, 'the start went out ' + gos.length + ' times');
    const moved = Math.max.apply(null, plans) - Math.min.apply(null, plans);
    assert.ok(plans.length > 20 && moved <= 150, first + ' first: the second phone\'s first plan was already right (it moved by ' + Math.round(moved) + ' ms while counting)');
    const apart = Math.abs(lena.starts[0].T - tom.starts[0].T);
    assert.ok(apart <= 150, first + ' first: the two starts are ' + Math.round(apart) + ' ms apart at 600 ms each way');
    assert.ok(lena.sent < 60 && tom.sent < 60, 'and the quick answers stop (' + lena.sent + ' / ' + tom.sent + ' messages before the ride)');
    assert.ok(tom.L.look().lag >= 550 && tom.L.look().lag <= 720, 'the second phone measured the way itself (' + tom.L.look().lag + ' ms)');
    assert.ok(gos.some(g => g.lag >= 550 && g.lag <= 720), 'and the phone that sets the start learns it too');
  }
  /* every measure lost on the way back (the answers to the start never arrive), and still the second phone starts on time: it measured the way itself */
  { const w = world({ lat: 600, jit: 60, seed: 43, drop: ev => ev === 'ack' });
    const lena = w.phone(A, 'Lena', { clock: 5000 }), tom = w.phone(B, 'Tom', { clock: 9.1e6 }); await w.run(200);
    lena.open(tom); await w.run(2000); tom.open(lena);
    for (let i = 0; i < 200 && !(lena.starts.length && tom.starts.length); i++) await w.run(50);
    const apart = Math.abs(lena.starts[0].T - tom.starts[0].T); assert.ok(apart <= 150, 'no answer to the start ever arrives: ' + Math.round(apart) + ' ms apart'); }
  /* the app as it was first released (its word has no stamps): the way is measured by the answers to the start, as before */
  { const w = world({ lat: 300, jit: 40, seed: 44, wire: (ev, from, p) => { if (ev === 'hi' && from === 'Tom') { delete p.t; delete p.e; delete p.d; } return p; } });
    const lena = w.phone(A, 'Lena', { clock: 5000 }), tom = w.phone(B, 'Tom', { clock: 9.1e6 }); await w.run(200);
    lena.open(tom); await w.run(2000); tom.open(lena);
    for (let i = 0; i < 200 && !(lena.starts.length && tom.starts.length); i++) await w.run(50);
    assert.ok(lena.starts.length === 1 && tom.starts.length === 1);
    const apart = Math.abs(lena.starts[0].T - tom.starts[0].T); assert.ok(apart <= 200, 'one phone without stamps: ' + Math.round(apart) + ' ms apart at 300 ms each way'); }
  /* a stamp that is not mine measures nothing */
  assert.match(lb, /if \(l\.mt\.indexOf\(h\.e\) >= 0\) way\(l, half\(t, h\.e, h\.d\)\);/);
  assert.match(lb, /else if \(fresh && !l\.startAt && l\.echo < ECHO_MAX\) \{ l\.echo\+\+; hi\(l, true\); \}/, 'at most ECHO_MAX quick answers, and none once a start is set');
});

test('28 Dec: the invitation reaches the friend, not the row beside it, and a phone that opens a moment later hears it within seconds', async () => {
  /* alone in the room: the friend's own channel is told at once, then every 2.5 s for the first half minute, then every 8 s */
  const waits = [], w = world({ lat: 60, seed: 60, drop: (ev, from) => { if (ev === 'wait' && from === 'Lena') waits.push(Math.round(w.now())); return false; } });
  const lena = w.phone(A, 'Lena', { clock: 77 }), tom = w.phone(B, 'Tom', { clock: 5e6 });
  const heard = []; tom.W.addEventListener('lowi:race-wait', ev => heard.push([Math.round(w.now()), ev.detail.from, ev.detail.gone]));
  await w.run(4000);   /* Tom's app is up and listening on his own channel */
  assert.strictEqual(tom.L.look().inbox, true, 'his phone listens as soon as his account is live');
  lena.open(tom); await w.run(11000);
  assert.ok(waits.length >= 4 && waits.length <= 6, 'told ' + waits.length + ' times in the first 11 s');
  assert.ok(heard.length >= 4 && heard[0][0] - waits[0] < 200 && heard[0][1] === A && heard[0][2] === false, 'and his phone hears each one: ' + JSON.stringify(heard[0]));
  assert.strictEqual(tom.L.waiting({ seed: 7, at: 60000 * 29000000, with: { uid: A } }), true, 'so his card can say "Lena is waiting for you"');
  await w.run(40000); const late = waits.filter(t => t > 4000 + 31000);
  assert.ok(late.length >= 2 && late.length <= 4, 'after the first half minute every 8 s (' + late.length + ' in 20 s)');
  lena.L.leave(); await w.run(500);
  assert.strictEqual(tom.L.waiting({ seed: 7, at: 60000 * 29000000, with: { uid: A } }), false, 'she left the room: his card no longer says she is waiting');
  /* the way to his phone did not open the first time: it is tried again, not given up */
  assert.match(lb, /if \(l\.out\) ping\(false\); else if \(!telling\) \{ telling = true; tell\(\)\.then\(\(\) => \{ telling = false; \}, \(\) => \{ telling = false; \}\); \}/);
  assert.match(lb, /if \(await sub\(out\) && L === l && l\.state !== 'ride' && !l\.out\) \{ l\.out = out; ping\(false\); return true; \}/, 'nothing is sent before his channel is joined');
  /* the race page and the invitation card act on one tap, so a tap counts only for what the person had seen */
  const fn = n => { const i = rr.indexOf('function ' + n + '('); return rr.slice(i, rr.indexOf('\n', i)); };
  const mk = now => { const q = []; const env = { performance: { now: () => now.t }, requestAnimationFrame: f => { q.push(f); }, setTimeout: (f, ms) => { q.push(f); return 1; } };
    const o = new Function('performance', 'requestAnimationFrame', 'setTimeout', 'const OPEN_MS = 400;\n' + fn('sight') + '\n' + fn('early') + '\nreturn { sight, early };')(env.performance, env.requestAnimationFrame, env.setTimeout); o.q = q; return o; };
  const clock = { t: 1000 }, g = mk(clock); let seen = -1e9;
  g.sight(v => { seen = v; });
  assert.strictEqual(seen, Infinity, 'not in sight until the first picture with it');
  assert.strictEqual(g.early({ timeStamp: 990 }, seen), true, 'a tap that was on its way is not for the page');
  clock.t = 3300; g.q[0](); g.q[1]();   /* a busy phone: the first picture comes 2.3 s later; the spare timer changes nothing */
  assert.strictEqual(seen, 3300);
  clock.t = 3320; assert.strictEqual(g.early({ timeStamp: 1150 }, seen), true, 'a second tap from 2 s ago, handed over late, is not for the row under it');
  clock.t = 3500; assert.strictEqual(g.early({ timeStamp: 3495 }, seen), true, 'nor one in the first 0.4 s the page is in sight');
  clock.t = 3800; assert.strictEqual(g.early({ timeStamp: 3790 }, seen), false, 'after that a tap is a tap');
  assert.strictEqual(g.early({ timeStamp: 1.7e12 }, seen), false, 'a browser that stamps taps with the date: the moment it arrives counts');
  clock.t = 3600; assert.strictEqual(g.early({ timeStamp: 1.7e12 }, seen), true);
  assert.match(rr, /p\.addEventListener\('click', e => \{ notYet\(e, S\.seen\); \}, true\);/, 'before every button of the race page');
  assert.match(rr, /if \(!S\.open\) sight\(v => \{ S\.seen = v; \}\);\n\s+S\.open = true;/, 'counted from when the page came up, not from each repaint');
  assert.match(rr, /el\.addEventListener\('click', e => \{ notYet\(e, card\.seen\); \}, true\);/, 'and before both buttons of the invitation card');
  assert.match(rr, /const had = ask && ask\.id === r\.id && ask\.btn === btn && ask\.seen < Infinity \? ask\.seen : null;/, 'the same card with new words stays tappable');
  /* a sheet or a dialog is in the card's way: no card over it, and the card looks again each second until it is gone */
  assert.match(rr, /const now = Date\.now\(\), free = clear\(\), w = free \|\| behind\(\) \? wanted\(now\) : null;\n\s+if \(!free\) \{ askOff\(\); if \(w\) askT = setTimeout\(askShow, 1000\); return; \}/);
  const bh = rr.slice(rr.indexOf('function behind()'), rr.indexOf('let ask = null, askT = 0;'));
  assert.match(bh, /lb\.look\(\)\.open\) return false/, 'not while the room is up (its closing says so itself)');
  assert.match(bh, /if \(!me\(\) \|\| S\.open \|\| D\.hidden\) return false;/); assert.match(bh, /sr\.look\(\)\.on\) return false/, 'and not once a second through a whole ride');
  /* the repeated "I am waiting" neither rebuilds the card nor asks the server each time */
  const wl = rr.slice(rr.indexOf("W.addEventListener('lowi:race-wait'"), rr.indexOf("W.addEventListener('lowi:race-wait'") + 900);
  assert.doesNotMatch(wl, /ask\.sig = ''/, 'the card is not taken down and put up again at every signal');
  assert.match(wl, /if \(!known \|\| k !== waitKey \|\| t - waitAt >= 8000\) \{ waitKey = k; waitAt = t;/);
});

/* ---------- 3. a start never ends in silence (stream-ride.js) ---------- */
const whyOf = vm.runInNewContext(cut(sr, 'function whyOf(e) {', '/* end whyOf */') + '; whyOf');
const okEnv = () => ({ on: false, leaving: false, busy: false, rm: false, calm: false, state: 'ready', fall: '', home: true, gl: true, lost: false, lent: false, stream: true, water: true, pano: true });
const sets = vm.runInNewContext(cut(sr, 'const CANT = {', 'function why(ignoreBusy)').replace(/const cantText[^\n]*\n/, '') + '; ({ CANT, WAITS, TAPW })');
function words(l) { return vm.runInNewContext(cut(sr, 'function texts() {', 'let TX = texts();') + '; texts()', { T: (en, de, es) => ({ en, de, es })[l] }); }

test('every reason a start can be refused has a name, and each either passes by itself or has a sentence', () => {
  assert.strictEqual(whyOf(okEnv()), '', 'nothing in the way');
  const cases = [[{ on: true }, 'on'], [{ leaving: true }, 'leaving'], [{ busy: true }, 'busy'], [{ rm: true }, 'motion'], [{ calm: true }, 'calm'],
    [{ state: 'fallback', fall: 'no-webgl' }, 'nowebgl'], [{ state: 'fallback', fall: 'save-data' }, 'savedata'], [{ state: 'fallback', fall: 'context-lost' }, 'lost'],
    [{ state: 'fallback', fall: 'reduced-motion' }, 'motion'], [{ state: 'fallback', fall: 'off' }, 'off'], [{ state: 'fallback', fall: 'whatever' }, 'off'],
    [{ home: false }, 'nohome'], [{ state: 'idle' }, 'loading'], [{ state: '' }, 'loading'], [{ gl: false }, 'loading'], [{ lost: true }, 'restoring'], [{ lent: true }, 'lent'],
    [{ stream: false }, 'away'], [{ water: false }, 'water'], [{ pano: false }, 'loading']];
  const names = new Set();
  for (const [ch, want] of cases) { assert.strictEqual(whyOf(Object.assign(okEnv(), ch)), want, JSON.stringify(ch)); names.add(want); }
  assert.strictEqual(whyOf(Object.assign(okEnv(), { rm: true, state: 'idle', pano: false })), 'motion', 'what does not pass is said before what does');
  assert.strictEqual(whyOf(Object.assign(okEnv(), { calm: true, state: 'fallback', fall: 'off' })), 'calm', 'Calm mode is the reason the person can change');
  const en = words('en'), de = words('de'), es = words('es');
  for (const y of names) {
    const passes = !!sets.WAITS[y], key = sets.CANT[y];
    assert.ok(passes !== !!key, y + ': passes by itself, or has a sentence, never neither and never both');
    if (key) for (const t of [en, de, es]) assert.ok(typeof t[key] === 'string' && t[key].length > 30, y + ' says why and what to do: ' + t[key]);
  }
  for (const y of Object.keys(sets.TAPW)) assert.ok(sets.WAITS[y], y + ': what a tap waits for is something that passes');
  for (const y of ['on', 'lent', 'nohome', 'away', 'water']) assert.ok(!sets.TAPW[y], y + ': the person is doing something else, the tap stays hers');
  for (const k of ['wait', 'later', 'stopped', 'noload'].concat(Object.values(sets.CANT))) { assert.notStrictEqual(de[k], en[k], k + ' de'); assert.notStrictEqual(es[k], en[k], k + ' es'); }
  assert.strictEqual(en.wait, 'Getting the stream ready…');
  assert.match(en.noMotion, /Reduce Motion/); assert.match(en.noCalm, /Calm mode/); assert.match(en.noCalm, /Settings/);
  for (const k of Object.values(sets.CANT).concat(['later', 'stopped', 'noload'])) assert.ok(!/[!]{2}|sorry|error|failed|oops/i.test(en[k]), 'plain words, no alarm: ' + en[k]);
});

/* the ride's own file with a stand-in page and a clock the test moves */
function ride(env) {
  env = Object.assign({ state: 'ready', pano: true, active: true }, env); let T = 1000, tid = 0; const timers = new Map(), els = {}, said = [];
  const el = id => els[id] || (els[id] = { id, style: {}, hidden: false, classList: { add() { }, remove() { }, toggle() { }, contains: c => id === 'tab-home' && c === 'active' && env.active }, setAttribute() { }, removeAttribute() { }, addEventListener() { }, appendChild() { }, querySelector: () => null, getClientRects: () => [], getBoundingClientRect: () => ({ left: 130, top: 320, width: 130, height: 130 }) });
  const H = { lang: env.lang || 'en', classList: { contains: c => c === 'wh-on', add() { }, remove() { }, toggle() { } } };
  const D = { documentElement: H, currentScript: { getAttribute: () => 'stream-ride.js?v=1' }, head: { appendChild() { } }, body: { appendChild() { } }, hidden: false,
    getElementById: id => (id === 'lrCss' ? null : el(id)), createElement: () => el('x' + Math.random()), querySelector: s => (/spBubble/.test(s) ? el('spBubble') : null), querySelectorAll: () => (env.over ? [{ getClientRects: () => [1] }] : []), addEventListener() { } };
  let made = 0; function Img() { made++; } Object.defineProperty(Img.prototype, 'src', { set() { } });
  const W = { document: D, Image: Img, Promise, Math, Map, Float32Array, innerWidth: 390, innerHeight: 844, devicePixelRatio: 3, performance: { now: () => T }, console,
    matchMedia: () => ({ matches: !!env.rm }), addEventListener() { }, requestAnimationFrame: () => 1, cancelAnimationFrame() { }, getComputedStyle: () => ({ visibility: 'visible', opacity: '1' }),
    setTimeout: (fn, ms) => { const id = ++tid; timers.set(id, { t: T + Math.max(0, +ms || 0), fn }); return id; }, clearTimeout: id => { timers.delete(id); },
    LowiWorld3D: env.w3 === false ? undefined : { get state() { return env.state; }, get why() { return env.fall || ''; }, renderer: {}, THREE: {}, get lost() { return !!env.lost; }, lend: () => null, unlend() { }, lent: () => !!env.lent },
    LowiHomeStream: { look: () => ({ on: true, k: 1 }), pano: () => (env.pano ? { name: 'pano', tex: { front: {}, frontAux: {}, round: {}, roundAux: {} }, glsl: 'x', rest: () => ({}) } : null) },
    LowiGalaxyStill: { navOff: () => !!env.calm }, LowiWorldHome: { mistyFaceArt: () => null },
    LowiJellyTalk: { tell: t => { if (env.nobubble) return false; said.push(['her', String(t)]); return true; } }, LowiR2: { get toast() { return env.notoast ? undefined : t => { said.push(['toast', String(t)]); }; } } };
  W.window = W; vm.runInNewContext(sr, W);
  const run = async ms => { const to = T + ms; await new Promise(r => setImmediate(r)); for (;;) { let b = null, bid = 0; for (const [id, e] of timers) if (e.t <= to && (!b || e.t < b.t)) { b = e; bid = id; } if (!b) break; timers.delete(bid); T = Math.max(T, b.t); b.fn(); await new Promise(r => setImmediate(r)); } T = to; await new Promise(r => setImmediate(r)); };
  return { R: W.LowiStreamRide, env, said, run, images: () => made };
}

test('28 Dec: in the very first second nothing can speak yet: the waiting sentence is said as soon as something can', async () => {
  const m = ride({ state: 'idle', nobubble: true, notoast: true });
  assert.strictEqual(m.R.tap(), true); await m.run(1300);
  assert.deepStrictEqual(m.said, [], 'neither her bubble nor the app\'s message is there yet');
  m.env.notoast = false; await m.run(300);
  assert.deepStrictEqual(m.said, [['toast', 'Getting the stream ready…']], 'it was not dropped (it was tried once and forgotten)');
  await m.run(1000); assert.strictEqual(m.said.length, 1, 'and it is said once');
  assert.match(sr, /if \(!said && t >= START\.say\) said = tell\(texts\(\)\.wait, true\);/);
});

test('a tap in the first seconds after the app opens: she says "Getting the stream ready…" and the game begins by itself', async () => {
  const m = ride({ state: 'idle' });
  assert.strictEqual(m.R.why(), 'loading'); assert.strictEqual(m.R.canRide(), false);
  assert.strictEqual(m.R.tap(), true, 'the tap is taken, not dropped');
  assert.strictEqual(m.R.tap(), true, 'a second tap changes nothing'); assert.deepStrictEqual(m.said, [], 'not a word for a wait nobody notices');
  await m.run(700);
  assert.deepStrictEqual(m.said, [['her', 'Getting the stream ready…']], 'after 0.6 s she says so, in her own bubble');
  assert.strictEqual(m.images(), 0);
  m.env.state = 'ready'; await m.run(300);
  assert.strictEqual(m.images(), 6, 'the world is up: the start goes on by itself, no second tap');
  assert.strictEqual(m.R.look().busy, true); assert.strictEqual(m.said.length, 1, 'and she does not say it twice');
  /* the pictures never arrive (no internet): after START.wait it says so and the start is free again */
  await m.run(m.R.START.wait);
  assert.deepStrictEqual(m.said[1], ['toast', 'The game could not load. Check your internet, then tap her again.']);
  assert.strictEqual(m.R.look().busy, false, 'not "busy" for good: a new tap can start');
  assert.strictEqual(m.R.tap(), true);
});

test('a start that never becomes possible ends in words, and one the person walked away from starts nothing', async () => {
  const m = ride({ state: 'idle' });
  m.R.tap(); await m.run(m.R.START.wait + 400);
  assert.deepStrictEqual(m.said.map(x => x[1]), ['Getting the stream ready…', 'The stream is not ready yet. Tap her again in a moment.']);
  assert.strictEqual(m.images(), 0); assert.strictEqual(m.R.look().busy, false);
  const gone = ride({ state: 'idle' });
  gone.R.tap(); await gone.run(300); gone.env.active = false; gone.env.state = 'ready'; await gone.run(9000);
  assert.deepStrictEqual(gone.said, [], 'they went to another tab: not a word');
  assert.strictEqual(gone.images(), 0, 'and no game starts behind their back');
  const sheet = ride({ state: 'idle' });
  sheet.R.tap(); await sheet.run(300); sheet.env.over = true; sheet.env.state = 'ready'; await sheet.run(9000);
  assert.strictEqual(sheet.images(), 0, 'the same with a sheet or card opened over Home');
  const back = ride({ lost: true });
  assert.strictEqual(back.R.why(), 'restoring'); assert.strictEqual(back.R.tap(), true); await back.run(1000);
  back.env.lost = false; await back.run(300);
  assert.strictEqual(back.images(), 6, 'the 3D picture came back: the game begins');
  const nob = ride({ state: 'idle', nobubble: true });
  nob.R.tap(); await nob.run(700);
  assert.deepStrictEqual(nob.said, [['toast', 'Getting the stream ready…']], 'where she has no bubble to speak in, the app\'s own message says it');
});

test('what does not pass is said in one plain sentence with what to do, in three languages, and not again and again', async () => {
  const seen = new Set();
  for (const [env, key] of [[{ rm: true }, 'noMotion'], [{ calm: true }, 'noCalm'], [{ state: 'fallback', fall: 'no-webgl' }, 'noWebgl'], [{ state: 'fallback', fall: 'save-data' }, 'noData'],
    [{ state: 'fallback', fall: 'context-lost' }, 'noLost'], [{ state: 'fallback', fall: 'off' }, 'noOff']]) {
    for (const lang of ['en', 'de', 'es']) {
      const m = ride(Object.assign({ lang }, env)), want = words(lang)[key];
      assert.strictEqual(m.R.canRide(), false);
      assert.strictEqual(m.R.tap(), true, key + ': the tap is answered');
      assert.deepStrictEqual(m.said, [['toast', want]], key + ' ' + lang);
      assert.ok(!seen.has(want), 'each sentence is its own'); seen.add(want);
      assert.strictEqual(m.R.tap(), false, 'the next tap is hers again');
      await m.run(m.R.START.again - 2000); assert.strictEqual(m.R.tap(), false); assert.strictEqual(m.said.length, 1);
      await m.run(3000); assert.strictEqual(m.R.tap(), true, 'a minute later it may be said again'); assert.strictEqual(m.said.length, 2);
      assert.strictEqual(m.images(), 0, 'nothing is loaded for a game that cannot run');
      assert.strictEqual(m.R.waits(m.R.why()), false); assert.strictEqual(m.R.words(m.R.why()), want);
    }
  }
});

test('the 3D picture goes away in the middle of a ride: the game says so, a race ends for this phone and the other is told', () => {
  const lost = cut(sr, 'function lostIt() {', '\n}\n');
  assert.match(lost, /const race = RACE \? RACE\.code : null; RACE = null; PEND = null; tell\(texts\(\)\.stopped\);/);
  assert.match(lost, /W\.dispatchEvent\(new CustomEvent\('lowi:ride-lost', \{ detail: \{ race \} \}\)\);/);
  assert.match(lb, /W\.addEventListener\('lowi:ride-lost', \(\) => \{ const l = L; if \(!l \|\| l\.state !== 'ride'\) return; if \(l\.ch && !l\.fin\) send\(l\.ch, 'bye', \{ why: 'gone' \}\); end\(\); \}\);/);
  assert.match(sr, /BERR = true; RACE = null;/, 'a start that broke is not the race\'s any more, and is said once');
  assert.match(words('en').stopped, /Tap her again to play/);
});

test('the race\'s own start: at once when it can, in words when it cannot, and never the silent retry', () => {
  const now = cut(rr, '    function rideNow(r) {', '    async function shareLink');
  assert.match(now, /if \(y && sr\.waits && !sr\.waits\(y\)\) \{ say\(y\); return; \}/);
  assert.match(now, /const say = k => \{ try \{ if \(sr && sr\.say && sr\.say\(k\)\) return; \} catch \(e\) \{ \} toast\(tx\(\)\.cant\); \};/);
  assert.match(rr, /if \(S\.slot === 'now'\) \{ const y = cantNow\(\); if \(y\) \{ S\.err = y; return paint\(\); \} \}/, 'a phone that cannot run the game is told before it invites anyone');
  assert.match(rr, /function cantNow\(\) \{ try \{ const sr = W\.LowiStreamRide, y = sr && sr\.why \? sr\.why\(\) : ''; return y && sr\.waits && !sr\.waits\(y\) \? sr\.words\(y\) : ''; \} catch \(e\) \{ return ''; \} \}/);
  assert.match(sr, /ready: n => \{\n    const y = why\(\); if \(y\) \{ mkAt = 0; return y; \}/, 'while you wait in the room the stream is made, so zero starts in that frame');
  assert.match(lb, /let y = ''; try \{ y = sr\.ready \? sr\.ready\(l\.r\.seed\) : sr\.why\(\); \} catch \(e\) \{ y = 'loading'; \}/);
  assert.match(lb, /if \(D\.hidden\) return \{ r: 0, why: 'away' \};/, 'a phone on another app is not ready: the count waits for it');
  assert.match(sr, /raceCourse: n => \{ n = \+n \|\| 7; if \(on\) return seed0 === n; if \(seed0 !== n \|\| used\) \{ seed0 = n; used = true; renew\(\); \} return true; \}/, 'the race\'s stream is not built again when it is the one already there');
  assert.match(sr, /G\.s = clamp\(RACE \? S0 : -G\.j0\.z, 7, C\.sp - 6\);/, 'in a race both begin on one start line, wherever each companion was at Home');
});

/* ---------- 4. the friend in your picture ---------- */
const rivalSpot = vm.runInNewContext(cut(sr, 'function rivalSpot(gap, dth, side, out) {', '/* end rivalSpot */') + '; rivalSpot');
const inView = vm.runInNewContext(cut(sr, 'function inView(x, z, half, tanA) {', '/* end inView */') + '; inView');

test('28 Dec: the friend and the name are whole inside the picture, also beside you on a narrow phone', () => {
  /* a phone 390 wide and 844 high, view angle 70: 10 m in front the picture is 6.5 m wide */
  const tanA = Math.tan(35 * Math.PI / 180) * 390 / 844, w = 10 * tanA;
  assert.ok(w > 3.2 && w < 3.3);
  assert.strictEqual(inView(1, 10, .8, tanA), 0, 'already whole in the picture: left where it is');
  assert.ok(Math.abs(3 + inView(3, 10, .8, tanA) - (w - .8)) < 1e-9, 'half out on the right: moved in until its edge is the picture\'s edge');
  assert.ok(Math.abs(-3 + inView(-3, 10, .8, tanA) + (w - .8)) < 1e-9, 'and on the left');
  assert.strictEqual(2 + inView(2, 10, 5, tanA), 0, 'wider than the picture (a long name close by): in the middle');
  assert.strictEqual(inView(9, .5, .8, tanA), 0, 'beside or behind your eye: not touched'); assert.strictEqual(inView(9, -4, .8, tanA), 0);
  assert.strictEqual(inView(9, 10, .8, NaN), 0);
  assert.match(sr, /NRV\.copy\(rvS\.position\)\.sub\(CAM\.position\); rvS\.position\.addScaledVector\(CRT, inView\(NRV\.dot\(CRT\), NRV\.dot\(CFW\), sc \* RV\.as \* \.5, tanA\)\);/, 'the body');
  assert.match(sr, /NRV\.copy\(rvT\.position\)\.sub\(CAM\.position\); rvT\.position\.addScaledVector\(CRT, inView\(NRV\.dot\(CRT\), NRV\.dot\(CFW\), 1\.7 \* far \* RV\.tw, tanA\)\);/, 'the name, by the width its letters take');
  assert.match(sr, /RV\.tw = nameTag\(RVX\.cn, n\) \|\| 1;/); assert.match(sr, /return w \/ 256;/);
  assert.match(sr, /CUP = new T3\.Vector3\(\), CRT = new T3\.Vector3\(\), CFW = new T3\.Vector3\(\);/, 'made once, not per frame');
});

test('the friend is always in your picture and never inside your own companion', () => {
  const out = [0, 0, 1];
  assert.strictEqual(rivalSpot(0, 0, 1, out), out, 'written into the same three numbers every frame, nothing made');
  assert.ok(Math.abs(out[1]) >= .84 && out[0] === 0, 'level with you and on your line: drawn beside you, ' + out[1]);
  assert.ok(rivalSpot(0, 0, -1, out)[1] <= -.84, 'on the side they were on');
  assert.ok(rivalSpot(0, .3, -1, out)[1] >= .84 && out[2] === 1, 'they really are to your right: drawn to your right');
  assert.strictEqual(rivalSpot(0, 1.4, 1, out)[1], 1.4, 'far enough to the side already: exactly where they are');
  assert.strictEqual(rivalSpot(30, 0, 1, out)[0], 30); assert.strictEqual(out[1], 0, 'well ahead: on their own line, where they are');
  assert.strictEqual(rivalSpot(400, 0, 1, out)[0], 70, 'far ahead: still in sight, small, at 70 m (the chip says the real distance)');
  assert.strictEqual(rivalSpot(-80, 0, 1, out)[0], -2.5, 'behind you: just in the picture, never out of it');
  let last = rivalSpot(0, 0, 1, out)[1];
  for (let g = 0; g <= 7; g += .25) { const v = rivalSpot(g, 0, 1, out)[1]; assert.ok(v <= last + 1e-9 && v >= 0, 'the step aside fades out smoothly as they pull ahead'); last = v; }
  assert.strictEqual(last, 0);
});

test('from the first frame: at the start line with their name, their own picture or a stand-in in their colour', () => {
  const set = cut(sr, 'function setRival(o) {', 'function rivalTick(dt) {'), tick = cut(sr, 'function rivalTick(dt) {', '/* the rider\'s picture');
  assert.match(set, /else if \(o\.start\) \{ rivalAt\(clamp\(S0, 7, C\.sp - 6\), 0, 0, 0, 0\); RV\.s = RV\.ts; RV\.th = 0; RV\.h = 0; RV\.a = 1; RV\.g = 0; RV\.side = 1; RV\.da = \.85; \}/);
  assert.match(tick, /const live = RV\.ts >= 0 && \(G\.mode === 'ride' \|\| G\.mode === 'end' \|\| G\.mode === 'launch'\) && RV\.age < 3;/, 'also while she dives in, the first second and a half');
  assert.match(sr, /if \(G\.mode === 'launch'\) \{[\s\S]{0,2500}?rivalTick\(dt\);[\s\S]{0,200}?world3\(dt, 0\); return;/, 'drawn during the launch');
  assert.match(lb, /try \{ shown = !!sr\.rival\(\{ img: l\.img \|\| null, name: nm, col: l\.col \|\| '', start: true \}\); \} catch \(e\) \{ \}\n\s+l\.sT = setInterval/, 'put there before the ride begins');
  /* the stand-in: a clear shape, in their colour, that needs nothing from the network */
  const made = [], ctx = new Proxy({}, { get: (t, k) => (k === 'createRadialGradient' ? () => ({ addColorStop(at, c) { made.push('stop:' + c); } }) : typeof k === 'string' && /^[a-z]/.test(k) && !(k in t) ? (...a) => { made.push(k); } : t[k]), set: (t, k, v) => { t[k] = v; if (k === 'strokeStyle' || k === 'fillStyle') made.push(k + ':' + v); return true; } });
  const standIn = vm.runInNewContext(cut(sr, 'function standIn(cv, col) {', 'function nameTag(cv, name) {') + '; standIn', { TAU: Math.PI * 2 });
  const cv = { getContext: () => ctx }; standIn(cv, '#ff5544');
  assert.strictEqual(cv.width, 160); assert.strictEqual(cv.height, 200);
  assert.ok(made.includes('strokeStyle:#ff5544') && made.includes('stop:#ff5544'), 'in the friend\'s colour');
  assert.ok(made.filter(k => k === 'arc').length >= 3 && made.includes('bezierCurveTo') && made.filter(k => k === 'quadraticCurveTo').length >= 4, 'a bell, two eyes, a smile and tentacles: a companion, not a dot');
  assert.match(set, /\} else if \(!RV\.pic && col !== RV\.col\) \{/, 'drawn once for a colour, and never over their real picture');
  assert.match(lb, /if \(typeof g\.a === 'string' && \/\^#\[0-9a-f\]\{6\}\$\/i\.test\(g\.a\)\) l\.col = g\.a;/, 'the colour comes from the look their phone says in "hi"');
  /* 28 Dec 2026: the word also carries the stamps the way is measured with; was: { v, r, why, c, lv } */
  assert.match(lb, /const p = \{ v: V, r: l\.me\.r, why: l\.me\.why, c, lv, t: Math\.round\(t\) \};/);
  assert.match(lb, /send\(l\.ch, 'hi', p\);/);
  assert.match(tick, /CUP\.set\(0, 1, 0\)\.applyQuaternion\(CAM\.quaternion\); rvT\.position\.copy\(rvS\.position\)\.addScaledVector\(CUP, /, 'their name sits over their head as you see it, not off the screen');
});

test('nothing is built again and again while you ride', () => {
  const at = cut(sr, 'function rivalAt(d, k, th, h, v) {', 'function rivalTick(dt) {'), tick = cut(sr, 'function rivalTick(dt) {', '/* the rider\'s picture'), set = cut(sr, 'function setRival(o) {', '/* where the friend\'s phone says');
  for (const [name, body] of [['rivalAt', at], ['rivalTick', tick]]) assert.ok(!/new |createElement|CanvasTexture|\.clone\(|=> |\[\]|JSON\.|\.slice\(|\.map\(/.test(body), name + ' makes nothing: numbers in, numbers moved');
  assert.match(tick, /q = rivalSpot\(RV\.s - G\.s, same \? wrapA\(RV\.th - G\.th\) : 9, RV\.side, SPOT\)/, 'into the one array that is always there');
  assert.match(sr, /function rivalTex\(key, cv\) \{ let t = RVX\[key\]; if \(!t\) \{ t = RVX\[key\] = new T3\.CanvasTexture\(cv\); t\.colorSpace = T3\.SRGBColorSpace; \} t\.needsUpdate = true; RVX\.made\+\+; return t; \}/, 'one picture for the stand-in and one for the name, for good');
  assert.match(set, /if \(n !== RV\.name\) \{/, 'the name tag is drawn when the name changes (it was drawn anew, with a new canvas and a new texture that nobody freed, for every message: five a second)');
  assert.match(set, /if \(o\.img !== RV\.img\) \{/, 'their picture is taken once');
  assert.strictEqual((set.match(/createElement\('canvas'\)/g) || []).length, 2, 'two canvases, each made once');
  assert.ok(set.split('createElement').every((s, i) => i === 0 || /if \(!RVX\.c[sn]\) RVX\.c[sn] = D\.$/.test(set.split('createElement')[i - 1].slice(-40))), 'and only when not there yet');
  assert.match(sr, /if \(RVX\.pic\) \{ RVX\.pic\.dispose\(\); RVX\.pic = null; \}/, 'what was taken is given back');
  const riv = cut(lb, '    function rival(p) {', '    /* their finished ride');
  assert.match(riv, /SR\(\)\.rivalAt\(\+p\.d, p\.k \| 0, \+p\.th \|\| 0, \+p\.h \|\| 0, \+p\.v \|\| 0\);/);
  assert.ok(!/createElement|innerHTML|textContent|querySelector|new /.test(riv), 'a message touches no page and makes nothing');
  const chipSet = cut(lb, '    function chipSet(l, md) {', '    /* their place, five times a second');
  assert.match(chipSet, /if \(s !== c\.sv\) \{ c\.sv = s; c\.n\.textContent = String\(s\); \}/); assert.match(chipSet, /if \(g !== c\.gv\) \{ c\.gv = g; c\.g\.textContent = g; \}/);
  assert.match(chipSet, /if \(cls !== c\.cls\) \{ c\.cls = cls; c\.el\.className = cls; \}/, 'the chip is written only when what it says changed');
  assert.match(lb, /const up = ch => \{ try \{ if \(!ch\) return false; const a = ch\.channelAdapter; return a && typeof a\.canPush === 'function' \? !!a\.canPush\(\) : ch\.state === 'joined'; \} catch \(e\) \{ return false; \} \};/);
  assert.match(lb, /const send = \(ch, event, payload\) => \{ if \(!up\(ch\)\) return false;/, 'nothing is sent into a room that is not connected');
});

test('the end of a shared race says who won, on both phones, and the room page reads as one thing', () => {
  assert.match(rr, /W\.addEventListener\('lowi:race-result', ev => \{/);
  assert.match(css, /#lwRide \.lr-race\.won b \{ display: block;/);
  const st = cut(rr, 'live:', '\n');
  for (const w of ['still playing', 'spielt noch', 'sigue jugando']) assert.ok(st.includes(w), 'the first to finish is told the other is still riding: ' + w);
  assert.match(lb, /'#rlRival\[hidden\]\{display:none\}/, 'on the end card the chip is gone, it does not sit on the scene');
  for (const [k, en, de, es] of [['side', 'side by side', 'gleichauf', 'a la par'], ['gone', 'left the race', 'hat das Rennen verlassen', 'dejó la carrera'], ['mute', 'no signal', 'kein Signal', 'sin señal'], ['fail', 'could not start', 'konnte nicht starten', 'no pudo empezar']])
    assert.ok(lb.includes(k + ": T('" + en + "', '" + de + "', '" + es + "')"), k);
  assert.match(lb, /cant: T\('This phone cannot start the game', 'Dieses Handy kann das Spiel nicht starten', 'Este teléfono no puede iniciar el juego'\)/);
  assert.match(lb, /peerWait: T\(n \+ ' is getting ready…', n \+ ' macht sich bereit…', n \+ ' se está preparando…'\)/);
  assert.match(lb, /\{ let n = 0; const t = setInterval\(\(\) => \{ if \(inCh \|\| \+\+n > 120\) \{ clearInterval\(t\); return; \} if \(!D\.hidden && me\(\)\) listen\(\); \}, 1500\); \}/, 'the invitation is heard as soon as the account is live (it was one try 7 s after the app opened, then once a minute)');
  assert.ok(!/setTimeout\(listen, 7000\)/.test(lb));
});
