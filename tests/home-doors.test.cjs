/* 4 Dec 2026: one tap on a Home bubble goes straight to that bubble's door; doors opened from Home show a Home button */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const vm = require('vm');

function run(target) {
  const H = {}, ss = {};
  const W = { addEventListener: (n, f) => { (H[n] = H[n] || []).push(f); }, sessionStorage: { setItem: (k, v) => { ss[k] = v; }, getItem: k => ss[k] || null }, navigator: {}, location: { href: '' } };
  W.window = W; W.document = {};
  vm.createContext(W); vm.runInContext(read('home-doors.js'), W);
  let stopped = false;
  H.click.forEach(f => f({ target, preventDefault() { }, stopPropagation() { }, stopImmediatePropagation() { stopped = true; } }));
  return { W, ss, stopped };
}
const bub = k => ({ closest: () => ({ getAttribute: () => k }) });

test('each of the 8 bubbles opens its own door on one tap, and the old bloom never sees the tap', () => {
  const want = { fuel: 'kitchen/', settings: 'behealthy/', water: 'water/', move: 'move/', scan: 'camera/', joy: 'studio/', sleep: 'sleep/', gap: 'gap/' };
  for (const k of Object.keys(want)) {
    const r = run(bub(k));
    assert.equal(r.W.location.href, want[k], k);
    assert.equal(r.ss['lowi.fromHome'], '1');
    assert.ok(r.stopped);
  }
  const r = run({ closest: () => null });
  assert.equal(r.W.location.href, '');
});

test('home-doors.js loads before the old bubble code; home-back.js in the doors and Studio', () => {
  const html = read('index.html');
  assert.ok(html.indexOf('home-doors.js') > 0 && html.indexOf('home-doors.js') < html.indexOf('home-blooms-v2.js'));
  assert.ok(html.indexOf('home-back.js') > html.indexOf('door-mode.js'));
  assert.match(read('studio/index.html'), /\.\.\/home-back\.js/);
});

/* 4 Dec 2026 fix (Emmanuel: "the back button doesn't work ... for a split second you see the background ... an older UI"):
   the home-screen app remembered the door in this tab (lowi.door), so Home reopened the same door over the world's page. */
test('Home from a door reaches the world: the home-screen app no longer reopens the door it came from', () => {
  const html = read('index.html');
  const i = html.indexOf('<script>/* 4 Dec 2026 (Emmanuel: "every bubble');
  const src = html.slice(html.indexOf('>', i) + 1, html.indexOf('</script>', i));
  function head(search, store) {
    const ctx = { location: { search }, URLSearchParams, navigator: { standalone: true },
      sessionStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } },
      document: { documentElement: { classList: { add() { } }, setAttribute() { } }, querySelector: () => null, title: '' } };
    ctx.window = ctx; vm.runInNewContext(src, ctx); return ctx.LowiDoor;
  }
  let s = { 'lowi.door': 'kitchen', 'lowi.fromHome': '1' };
  assert.equal(head('', s), undefined, 'back from a bubble door: the world');
  assert.equal(s['lowi.door'], undefined);
  assert.equal(head('?door=kitchen', { 'lowi.fromHome': '1' }).id, 'kitchen', 'the bubble still opens its door');
  assert.equal(head('', { 'lowi.door': 'move' }).id, 'move', 'a door home-screen app keeps its door after a reload');
  const hb = read('home-back.js');
  assert.match(hb, /removeItem\('lowi\.door'\)/);
  assert.match(hb, /location\.replace\(home\(\)\)/);
});

test('BeHealthy opens on the chat once; For You, Circle and Feed are not pulled back to chat', () => {
  const dm = read('door-mode.js');
  const f = dm.slice(dm.indexOf('var bhStarted'), dm.indexOf('/* FHP: opens'));
  let tab = 'fy', calls = 0;
  const ctx = { W: { LowiRoomsUI: { tab: () => tab, setTab: () => { calls++; tab = 'chat'; } }, LowiHost: { tab: () => 'foryou' } } };
  vm.runInNewContext(f + ';this.k=keepBehealthy;', ctx);
  ctx.k(); assert.equal(tab, 'chat'); assert.equal(calls, 1);
  tab = 'room'; ctx.k(); ctx.k(); assert.equal(tab, 'room', 'Circle stays'); assert.equal(calls, 1);
});

/* 4 Dec 2026 (Emmanuel: "they're all slow ... only Creator opens instantly"): bubbles open their door inside the running world */
test('a bubble opens its door in place (no page load); Studio still opens its own page', () => {
  const H = {}, ss = {}, entered = [];
  const W = { addEventListener: (n, f) => { (H[n] = H[n] || []).push(f); }, sessionStorage: { setItem: (k, v) => { ss[k] = v; }, getItem: k => ss[k] || null }, navigator: {}, location: { href: '' },
    LowiDoorLive: { can: id => id !== 'studio', enter: id => { entered.push(id); return true; } } };
  W.window = W; W.document = {};
  vm.createContext(W); vm.runInContext(read('home-doors.js'), W);
  const tap = k => H.click.forEach(f => f({ target: bub(k), preventDefault() { }, stopPropagation() { }, stopImmediatePropagation() { } }));
  for (const k of ['fuel', 'settings', 'water', 'move', 'scan', 'sleep', 'gap']) tap(k);
  assert.deepEqual(entered, ['kitchen', 'behealthy', 'water', 'move', 'camera', 'sleep', 'gap']);
  assert.equal(W.location.href, '');
  tap('joy'); assert.equal(W.location.href, 'studio/');
});

test('door-live: enter boots the door on the loaded world, Home closes it and shows Home again', () => {
  const cls = new Set(), tabs = [], log = [];
  let homeFn = null;
  const D = { documentElement: { classList: { add: (...a) => a.forEach(x => cls.add(x)), remove: (...a) => a.forEach(x => cls.delete(x)) }, setAttribute() { }, removeAttribute() { } },
    getElementById: () => null, querySelector: () => null };
  const W = { document: D, addEventListener() { }, sessionStorage: { removeItem() { } }, goTab: t => tabs.push(t),
    LowiDoorMode: { boot: d => { log.push('boot:' + d.id); return { stop: () => log.push('stop') }; } },
    LowiHomeBack: { add: f => { homeFn = f; }, remove: () => log.push('btn-off') },
    LowiKitchen: { close: () => log.push('kitchen-close') } };
  W.window = W; vm.createContext(W); vm.runInContext(read('door-live.js'), W);
  assert.ok(W.LowiDoorLive.enter('kitchen'));
  assert.equal(W.LowiDoor.id, 'kitchen'); assert.ok(cls.has('lowi-door') && cls.has('door-kitchen'));
  assert.deepEqual(tabs, ['door']); assert.ok(log.includes('boot:kitchen'));
  assert.equal(W.LowiDoorLive.enter('gap'), false, 'one door at a time');
  homeFn();
  assert.equal(W.LowiDoor, undefined); assert.ok(!cls.has('lowi-door') && !cls.has('door-kitchen'));
  assert.equal(tabs[tabs.length - 1], 'home'); assert.ok(log.includes('stop') && log.includes('kitchen-close') && log.includes('btn-off'));
  assert.equal(W.LowiDoorLive.can('studio'), false, 'Studio stays its own page');
});
