/* Focused doors (4 Dec 2026): Studio is its own home-screen app and sign-in brings people back to the Studio page they came from. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const R = p => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');

test('Studio has its own manifest: opens studio/, scope covers the app sign-in', () => {
  const m = JSON.parse(R('studio/manifest.webmanifest'));
  assert.strictEqual(m.start_url, './');
  assert.strictEqual(m.scope, '../');
  assert.strictEqual(m.id, './');
  assert.strictEqual(m.display, 'standalone');
  assert.strictEqual(m.short_name, 'Studio');
  const h = R('studio/index.html');
  assert.match(h, /<link rel="manifest" href="manifest\.webmanifest">/);
  assert.match(h, /apple-mobile-web-app-title" content="Studio"/);
  assert.strictEqual(JSON.parse(R('manifest.webmanifest')).start_url, './', 'main app manifest unchanged');
});

test('Studio sign-in links remember the page and skip the store page', () => {
  const j = R('studio/member.js');
  assert.ok(!/href="\.\.\/">/.test(j));
  assert.match(j, /lowi\.door\.return/);
  assert.match(R('store-page.js'), /\|door\)=/);
  assert.match(R('index.html'), /<script src="door-return\.js\?v=/);
});

function run(store, href) {
  const ls = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
  const W = { location: { href, origin: new URL(href).origin, replace(u) { W.went = u; } } };
  const timers = [];
  const ctx = { window: W, localStorage: ls, document: { getElementById: () => null }, URL, Date, JSON, setTimeout: f => timers.push(f) };
  vm.runInNewContext(R('door-return.js'), ctx);
  for (let i = 0; i < 6 && timers.length; i++) timers.shift()();
  return W;
}
const APP = 'https://therealetm.github.io/lowispike/?door=studio';
const ACC = JSON.stringify({ user: { id: 'u', email: 'a@b.c', is_anonymous: false } });

test('back to the shared Studio page once signed in', () => {
  const s = { 'lowi.auth': ACC, 'lowi.door.return': JSON.stringify({ u: 'https://therealetm.github.io/lowispike/studio/?v=abc#x', at: Date.now() }) };
  const W = run(s, APP);
  assert.strictEqual(W.went, 'https://therealetm.github.io/lowispike/studio/?v=abc#x');
  assert.ok(!('lowi.door.return' in s));
});

test('guests, old saves and pages outside studio/ stay put', () => {
  const guest = JSON.stringify({ user: { id: 'g', is_anonymous: true } });
  let s = { 'lowi.auth': guest, 'lowi.door.return': JSON.stringify({ u: 'https://therealetm.github.io/lowispike/studio/', at: Date.now() }) };
  assert.strictEqual(run(s, APP).went, undefined);
  s = { 'lowi.auth': ACC, 'lowi.door.return': JSON.stringify({ u: 'https://therealetm.github.io/lowispike/studio/', at: Date.now() - 20 * 60 * 1000 }) };
  assert.strictEqual(run(s, APP).went, undefined);
  s = { 'lowi.auth': ACC, 'lowi.door.return': JSON.stringify({ u: 'https://evil.example/lowispike/studio/', at: Date.now() }) };
  assert.strictEqual(run(s, APP).went, undefined);
  s = { 'lowi.auth': ACC, 'lowi.door.return': JSON.stringify({ u: 'https://therealetm.github.io/lowispike/affiliates/', at: Date.now() }) };
  assert.strictEqual(run(s, APP).went, undefined);
});
