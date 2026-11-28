// 28 Nov 2026 (Emmanuel, on his dad's Samsung: "the app looks completely unusable on his phone. There are some settings that can't even be
// reached because it's unscrollable"). Android Chrome let a box with overscroll-behavior: contain and nothing to scroll take the swipe
// (Settings: .cme-body inside .r2-sh), so the sheet never moved. scroll-chain-fix.js frees such boxes on touch.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
function run(nodes) {
  const listeners = {}; const D = { body: { tag: 'body' }, documentElement: { tag: 'html' }, addEventListener: (t, f, o) => { listeners[t] = { f, o }; } };
  const W = { getComputedStyle: e => e.cs, document: D };
  vm.runInNewContext(R('scroll-chain-fix.js'), { window: W, document: D });
  return { W, D, listeners };
}
function el(cs, sh, ch, parent) { return { nodeType: 1, cs, scrollHeight: sh, clientHeight: ch, parentElement: parent, style: {}, attrs: {}, setAttribute(k) { this.attrs[k] = 1; } }; }
test('a contain box with nothing to scroll passes the swipe on; a box that really scrolls keeps contain', () => {
  const { W, D, listeners } = run();
  const sheet = el({ overscrollBehaviorY: 'contain', overflowY: 'auto' }, 1161, 588, D.body);
  const body = el({ overscrollBehaviorY: 'contain', overflowY: 'auto' }, 1048, 1048, sheet);
  const row = el({ overscrollBehaviorY: 'auto', overflowY: 'visible' }, 48, 48, body);
  assert.strictEqual(listeners.touchstart.o.passive, true); assert.strictEqual(listeners.touchstart.o.capture, true);
  listeners.touchstart.f({ target: row });
  assert.strictEqual(body.style.overscrollBehaviorY, 'auto', 'the box that cannot scroll lets go');
  assert.strictEqual(sheet.style.overscrollBehaviorY, undefined, 'the real scroller keeps its own setting');
});
test('loaded before apple-ui.js and cached offline; the back button no longer sits on the Move title or the install banner', () => {
  const h = R('index.html');
  assert.ok(h.indexOf('<script src="scroll-chain-fix.js') > 0 && h.indexOf('<script src="scroll-chain-fix.js') < h.indexOf('<script src="apple-ui.js'));
  assert.ok(R('sw.js').includes('"scroll-chain-fix.js"'));
  const c = R('bottom-close.css'); assert.match(c, /html\.lw-bx-on #mv-screen\.tabmode>\.stack>\.mv-head\{padding-left:58px\}/);
  assert.match(R('bottom-close.js'), /const NEVER = '#r2gate \*,\.lc-banner \*,/, 'the install banner keeps its own close');
});
