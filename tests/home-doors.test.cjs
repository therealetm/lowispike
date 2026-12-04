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
