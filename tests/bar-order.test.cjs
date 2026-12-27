// 25 Nov 2026 (Emmanuel: "that menu bar, that you can move it, that I can pick what comes first ... do that to every menu bar, or secondary
// menu bar. Long press and then swipe around"). bar-order.js: hold a tab, slide it, let go; saved per bar; Studio opens on your first tab.
// Checked in Chromium (Studio): hold Profile 650 ms -> the bar wiggles; drag to the front -> Profile, Swipe file, Agent file, and the drag
// did not switch tabs; reload -> same order, opens on Profile; a plain tap still switches.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const js = R('bar-order.js');
const ctx = { window: { localStorage: null }, document: null }; vm.createContext(ctx); vm.runInContext(js, ctx);
test('only checked bars take part: tabs found by name, no position-based highlight; Community and Cook keep their own', () => {
  /* changed 27 Dec 2026 (DECISIONS.md "tabs move everywhere", the list with reasons): '.wj-tabs' (the weight journey's periods, a time
     range) and '.dr-seg' (Flexible | Streak, a two-way switch) left the list: their order carries meaning. Three bars joined. */
  /* 27 Dec 2026: her page's sections only (.mh-seg as a tablist); the period switch in her history shares the class (.mh-seg mh-seg2, a radiogroup) and stays put */
  assert.ok(js.includes("sel: '.mh-seg[role=\"tablist\"]'")); assert.match(R('misty-history.js'), /class="mh-seg mh-seg2" role="radiogroup"/);
  for (const c of ['.wh-ms-tabs', '.mb-tabs', '.wd-tabs', '.sc-tabs', '.stp-tabs', '.ap-seg', '#rdDock .rd-tabs', '#rdWard3 .w3-tabs', '.st-top .st-tabs']) assert.ok(js.includes("sel: '" + c + "'"), c);
  assert.doesNotMatch(js, /sel: '\.(wj-tabs|dr-seg)'/);
  assert.doesNotMatch(js, /sel: '\.(rk-seg|rm-tabs|ck-view|a2-dots)/, 'ranking (thumb by position), Community, Cook and dots are not touched');
  assert.match(js, /function named\(bar\) \{[^\n]*if \(k == null \|\| seen\[k\]\) return null;/, 'a bar with an unnamed or repeated tab is left alone');
});
test('the order: saved tabs first in your order, new tabs after in their own place', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'bar-order.js'), 'utf8');
  const order = new Function(/function order\(own, saved\) \{([\s\S]*?)\n  \}/.exec(src)[0] + '; return order;')();
  assert.deepStrictEqual(order(['swipe', 'agent', 'profile'], ['profile', 'swipe', 'agent']), ['profile', 'swipe', 'agent']);
  assert.deepStrictEqual(order(['a', 'b', 'c', 'new'], ['c', 'a']), ['c', 'a', 'b', 'new']);
  assert.deepStrictEqual(order(['a', 'b'], []), ['a', 'b']);
});
test('hold to lift (450 ms, a move first cancels), the ending tap does not switch tabs, saved to lowispike.bar.<name>; loaded in the app and Studio', () => {
  /* changed 27 Dec 2026 (owner: "the menu bar below, I want to be able to move things ... almost every menu bar where it makes sense";
     DECISIONS.md "tabs move everywhere"): this file no longer has a hold-and-drag of its own. Every bar goes to the one engine
     (community-tab-order.js LowiCommunityTabs.row: the same 450 ms hold, a move of more than 10 px first cancels, the click that ends
     a move is swallowed), so the three lines that pinned the second engine now pin the hand-over and the one engine's numbers. */
  assert.match(js, /var PRE = 'lowispike\.bar\.';/);
  assert.match(js, /if \(bar\.dataset\.order !== '1'\) E\.row\(bar, rowOf\(cfg, bar\)\);/);
  const E = require('../community-tab-order.js'), eng = R('community-tab-order.js');
  assert.strictEqual(E.HOLD_MS, 450); assert.strictEqual(E.SLOP, 10);
  assert.match(eng, /if \(!g\.lifted\) \{ if \(Math\.hypot\(e\.clientX - g\.x0, e\.clientY - g\.y0\) > SLOP\) end\(false\); return; \}/);
  assert.match(eng, /if \(Date\.now\(\) < swallowUntil\) \{ e\.preventDefault\(\); e\.stopPropagation\(\); swallowUntil = 0; \}/);
  assert.match(R('index.html'), /<script src="bar-order\.js\?v=/);
  /* changed 10 Dec 2026 (owner message 13: one Studio screen, DECISIONS.md "10 Dec 2026: the Studio is one screen"): the Studio has no tab bar
     any more (one screen, rows open full pages), so there is no bar to reorder and no first tab to open on */
  /* changed 27 Dec 2026: since 13 Dec the Studio has a top bar again (studio/home.js railHTML) and its tabs can be moved, so the Studio
     page loads this file again (and the engine before it). Still no old class="tabs" bar and no first-tab rule: it opens where it opened. */
  const st = R('studio/index.html'); assert.doesNotMatch(st, /lowispike\.bar\.studio|class="tabs"|LowiBarOrder\.first/);
  assert.match(st, /<script src="\.\.\/community-tab-order\.js\?v=[^"]+"><\/script>\n<script src="\.\.\/bar-order\.js\?v=[^"]+"><\/script>/);
  assert.match(st, /<main id="st" class="ld-shell" data-ld-door="studio">/, 'one screen');
});
