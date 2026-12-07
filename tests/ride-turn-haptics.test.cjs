/* The ride on its side, and what you feel (7 Dec 2026). Emmanuel turned his phone mid-flight: the round back button sat on the progress
   bar and the next touches did not steer. And: "I also want vibrations in my app ... so the person is also feeling things as he's
   playing." haptics.js buzz() is felt on Android at any moment; an iPhone (iOS 26.5 on) ticks only under the finger, on a switch's
   label, so attach() lays one inside the ride and inside Home's bubbles. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

function load(ua, vibrate) {
  const store = {}, calls = [];
  const mk = tag => ({
    tagName: tag.toUpperCase(), children: [], attrs: {}, style: {}, ls: {},
    setAttribute(k, v) { this.attrs[k] = String(v); }, hasAttribute(k) { return k in this.attrs; }, getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; },
    appendChild(c) { this.children.push(c); c.parentNode = this; return c; },
    addEventListener(t, f) { (this.ls[t] = this.ls[t] || []).push(f); }, querySelectorAll() { return []; }
  });
  const body = mk('body');
  const document = { body, createElement: mk, addEventListener() { }, querySelectorAll: () => [] };
  const navigator = { userAgent: ua, platform: /iPhone/.test(ua) ? 'iPhone' : 'Linux armv8l', maxTouchPoints: 5 };
  if (vibrate) navigator.vibrate = p => { calls.push(p); return true; };
  const window = { document, navigator, localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } },
    requestAnimationFrame: f => setTimeout(f, 0), MutationObserver: class { observe() { } } };
  vm.runInNewContext(read('haptics.js'), { window, document, navigator, getComputedStyle: () => ({ position: 'static' }), Date, setTimeout });
  return { H: window.LowiHaptic, calls, store, mk };
}
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.6 Mobile/15E148 Safari/604.1';
const ANDROID = 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0 Mobile Safari/537.36';

test('haptics: a game moment buzzes on Android, never twice in a blink, and lowi.haptics = 0 turns it off', () => {
  const { H, calls, store } = load(ANDROID, true);
  assert.equal(typeof H.buzz, 'function');
  assert.equal(H.buzz(8), true);
  assert.equal(H.buzz(8), false, 'a second buzz within 45 ms is swallowed');
  assert.equal(H.buzz([26, 40, 46], true), true, 'a hit always comes through');
  assert.deepEqual(calls, [8, [26, 40, 46]]);
  store['lowi.haptics'] = '0';
  assert.equal(H.buzz(30, true), false);
  assert.equal(calls.length, 2);
});

test('haptics: an iPhone gets a real-tap switch label inside the element, once, and its click never presses twice', () => {
  const { H, mk } = load(IPHONE, false);
  const el = mk('button');
  const l = H.attach(el);
  assert.ok(l, 'a label is laid in');
  assert.equal(l.tagName, 'LABEL');
  assert.ok(l.hasAttribute('data-lw-hx'));
  assert.equal(l.getAttribute('aria-hidden'), 'true');
  assert.equal(el.children.length, 1);
  const sw = l.children[0];
  assert.equal(sw.tagName, 'INPUT');
  assert.equal(sw.type, 'checkbox');
  assert.ok(sw.hasAttribute('switch'), 'a switch: iOS ticks when it flips');
  let stopped = false;
  sw.ls.click[0]({ stopPropagation() { stopped = true; }, preventDefault() { } });
  assert.ok(stopped, "the switch's own click does not reach the button");
  assert.match(l.style.cssText, /position:absolute;inset:0/);
  assert.equal(el.style.position, 'relative', 'a static element is made the label\'s frame');
  assert.equal(H.attach(el), l, 'a second attach finds the first label');
  assert.equal(el.children.length, 1);
  const ride = mk('div'); assert.match(H.attach(ride, { touch: 'none' }).style.cssText, /touch-action:none/, 'the ride keeps its drag');
  /* Android needs no label: navigator.vibrate works there */
  assert.equal(load(ANDROID, true).H.attach(mk('button')), null);
  assert.equal(H.WATCH, '#whHud .wh-cell, .hb2-bloom button.hb2-orb');
});

test('the ride: every sound moment buzzes, an iPhone feels every tap, a turn mid-flight leaves no finger down', () => {
  const r = read('stream-ride.js');
  assert.match(r, /const BUZZ = \{ catch: 8, hit: \[26, 40, 46\], jump: 12, hop: 8, land: 16,/);
  assert.match(r, /if \(BUZZ\[k\] != null\) \{ try \{ const h = W\.LowiHaptic; if \(h && h\.buzz\) h\.buzz\(BUZZ\[k\], k === 'hit' \|\| k === 'finish' \|\| k === 'medal' \|\| k === 'lose'\); \} catch \(e\) \{ \} \}/);
  assert.match(r, /W\.LowiHaptic\.attach\(q\('\.lr-gl'\), \{ touch: 'none', z: 1 \}\)/);
  assert.match(r, /if \(\(w0 > h0\) !== \(vw > vh\)\) \{ ptr\.clear\(\); drag\.on = false; drag\.dx = drag\.dy = 0; pinch = null; hold\.n = 0; \}/);
  assert.match(r, /const wx = clamp\(vw \/ 2 \+ Math\.cos\(a\) \* k - 26, SAFE\.l \+ 12, vw - SAFE\.r - 64\);/);
  assert.ok(r.indexOf("SND('catch'") > 0 && r.indexOf("SND('hit'") > 0 && r.indexOf("SND('finish'") > 0, 'the moments it buzzes on are still there');
});

test('the ride on its side: the top row, the energy, the combo and the hint keep out of the island, like the round back button', () => {
  const c = read('stream-ride.css');
  assert.match(c, /#lwRide \.lr-hud \{[^}]*left: calc\(env\(safe-area-inset-left, 0px\) \+ 14px\); right: calc\(env\(safe-area-inset-right, 0px\) \+ 14px\);/);
  assert.match(c, /#lwRide \.lr-energy \{[^}]*left: calc\(env\(safe-area-inset-left, 0px\) \+ 14px\);/);
  assert.match(c, /#lwRide \.lr-combo \{[^}]*right: calc\(env\(safe-area-inset-right, 0px\) \+ 14px\);/);
  assert.match(c, /#lwRide \.lr-hint \{[^}]*left: calc\(env\(safe-area-inset-left, 0px\) \+ 16px\); right: calc\(env\(safe-area-inset-right, 0px\) \+ 16px\);/);
  assert.match(read('bottom-close.css'), /\.lw-bx\{position:fixed;left:calc\(env\(safe-area-inset-left, 0px\) \+ 14px\)/, 'the round back button the row lines up with');
});
