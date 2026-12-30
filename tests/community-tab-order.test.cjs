'use strict';
/* Oct 21 (Eman): hold a Community tab to move it; Cook and Move leave Community's bottom bar; hold Move on Home = the Move page. */
const test = require('node:test'), assert = require('node:assert');
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const C = require('../community-tab-order.js');

test('order helpers: unknown, duplicate and missing tabs are fixed, moves land where dropped', () => {
  /* 4 Nov 2026: Studio (Affiliates + Creation) is removed from the app: four tabs; a saved Studio drops out, For You takes its place */
  /* 29 Dec 2026 (the owner: a moved tab "snaps back"; a page opens "the thing that's at number 1", DECISIONS.md). Before: without 'feed', and Feed always went last */
  assert.deepStrictEqual(C.IDS, ['room', 'chat', 'fy', 'rank', 'feed']);
  assert.deepStrictEqual(C.normalize(['chat', 'chat', 'cook', 'studio']), ['chat', 'fy', 'room', 'rank', 'feed'], 'an order without For You gets it where Studio was');
  assert.deepStrictEqual(C.normalize(null), C.IDS);
  assert.deepStrictEqual(C.parse('not json'), C.IDS);
  assert.deepStrictEqual(C.parse('["studio","room"]'), ['fy', 'room', 'chat', 'rank', 'feed']);
  assert.deepStrictEqual(C.parse('["room","fy","chat","studio","rank"]'), ['room', 'fy', 'chat', 'rank', 'feed'], 'a saved order keeps its places, Studio drops out');
  /* an order saved before 24 Oct keeps its places: Affiliates/Creation become Studio where the first of them was, For You before it */
  assert.deepStrictEqual(C.parse('["rank","chat","room","aff","create"]'), ['rank', 'chat', 'room', 'fy', 'feed'], "Emmanuel's order");
  assert.deepStrictEqual(C.parse('["room","chat","create","aff","rank"]'), ['room', 'chat', 'fy', 'rank', 'feed'], 'the old default');
  assert.deepStrictEqual(C.parse('["create","rank","aff"]'), ['fy', 'rank', 'room', 'chat', 'feed']);
  /* 23 Oct: an order saved before Ranking existed keeps its order and gets Ranking at the end */
  assert.deepStrictEqual(C.parse('["chat","room","aff","create"]'), ['chat', 'room', 'fy', 'rank', 'feed']);
  assert.deepStrictEqual(C.moveTo(C.IDS, 'chat', 0), ['chat', 'room', 'fy', 'rank', 'feed']);
  assert.deepStrictEqual(C.moveTo(C.IDS, 'room', 9), ['chat', 'fy', 'rank', 'feed', 'room']);
  assert.deepStrictEqual(C.moveTo(C.IDS, 'rank', -3), ['rank', 'room', 'chat', 'fy', 'feed']);
  assert.deepStrictEqual(C.moveTo(C.IDS, 'feed', 0), ['feed', 'room', 'chat', 'fy', 'rank'], 'Feed moves like every other tab');
  assert.deepStrictEqual(C.moveTo(C.IDS, 'studio', 0), C.IDS, 'Studio is not a tab any more');
  assert.deepStrictEqual(C.moveTo(C.IDS, 'move', 0), C.IDS, 'Cook/Move can never become Community tabs');
  assert.deepStrictEqual(C.moveTo(C.IDS, 'aff', 0), C.IDS, 'the old half-tabs are not tabs any more');
  assert.strictEqual(C.tabOf('aff'), 'aff'); assert.strictEqual(C.tabOf('create'), 'create'); assert.strictEqual(C.tabOf('fy'), 'fy');
  /* drop slot = how many of the other tabs' centres are left of the finger */
  assert.strictEqual(C.slotAt([65, 151, 237], 30), 0);
  assert.strictEqual(C.slotAt([65, 151, 237], 160), 2);
  assert.strictEqual(C.slotAt([65, 151, 237], 300), 3);
  assert.ok(C.HOLD_MS >= 400 && C.HOLD_MS <= 600, 'a hold, not a tap');
  assert.ok(C.SLOP >= 8 && C.SLOP <= 14, 'a scroll cancels the hold');
});

function boot(store) {
  const ls = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } };
  const doc = { readyState: 'complete', getElementById: () => null, querySelector: () => null, documentElement: { classList: { toggle() {} } }, addEventListener() {} };
  const win = { localStorage: ls, document: doc, navigator: {}, location: { hash: '' }, addEventListener() {}, setTimeout: () => 0, setInterval: () => 0, scrollY: 0 };
  win.window = win;
  vm.runInNewContext(R('community-tab-order.js'), { window: win, module: undefined, setTimeout: () => 0, setInterval: () => 0, clearTimeout() {}, MutationObserver: function () { this.observe = () => {}; } });
  return win.LowiCommunityTabs;
}

test('the order is saved per user and read back on the next open (lowispike.* keys go to the account backup)', () => {
  assert.match(C.KEY, /^lowispike\./, 'cloud backup copies every lowispike.* key');
  assert.ok(R('index.html').includes('Object.keys(localStorage).forEach(k => { if (!syncedKey(k)) return;'), 'the account backup still takes lowispike.* keys');
  const store = {};
  let T = boot(store);
  /* 23 Nov 2026: Chat and For You come first (Circle and Ranking left the top bar), the saved order is kept within each group */
  /* 29 Dec 2026 (the owner: a moved tab "snaps back"; a page opens "the thing that's at number 1", DECISIONS.md). Before: Chat and For You always came first */
  const top = l => l.filter(k => k !== 'room').concat(l.filter(k => k === 'room'));
  assert.deepStrictEqual(Array.from(T.order()), top(C.IDS), 'first visit: the default order');
  T.save(['chat', 'room', 'fy', 'rank']);
  assert.strictEqual(store[C.KEY], '["chat","room","fy","rank","feed"]');
  T = boot(store);   /* a reload / another device after restore */
  assert.deepStrictEqual(Array.from(T.order()), ['chat', 'fy', 'rank', 'feed', 'room']);
  T.save(['feed', 'rank', 'chat', 'fy', 'room']); assert.deepStrictEqual(Array.from(boot(store).order()), ['feed', 'rank', 'chat', 'fy', 'room'], 'Feed and Ranking stay where they were dropped'); T.save(['chat', 'room', 'fy', 'rank']);
  assert.strictEqual(T.order()[0], 'chat', 'Community opens on this tab');
  store[C.KEY] = '{broken';
  assert.deepStrictEqual(Array.from(boot(store).order()), top(C.IDS), 'a broken value falls back instead of breaking Community');
});

test('wired in: tabs built in the saved order, labelled by id, hold-drag on window, opens on the first tab', () => {
  const html = R('index.html'), ui = R('community-rooms-ui.js'), js = R('community-tab-order.js'), css = R('community-tab-order.css');
  const iOrder = html.indexOf('community-tab-order.js?v='), iUi = html.indexOf('community-rooms-ui.js?v=');
  assert.ok(iOrder > 0 && iOrder < iUi, 'loaded before community-rooms-ui.js');
  assert.ok(html.includes('community-tab-order.css?v='));
  assert.match(ui, /tabOrder\(\)\.map\(k=>'<button type="button" role="tab" class="rm-tab" data-rm="'\+k\+'"><\/button>'\)/);
  /* 9 Dec 2026: the Profile word (data-rm=menu) has its own label key; still labelled by id, not by position */
  assert.match(ui, /tabs\.forEach\(t=>\{const w=tr\(t\.dataset\.rm==='menu'\?'pfTab':t\.dataset\.rm\);if\(t\.textContent!==w\)t\.textContent=w;\}\)/, 'labels follow the tab, not its position');
  assert.doesNotMatch(ui, /tabs\[0\]\.textContent/);
  assert.match(js, /setTimeout\(lift, HOLD_MS\)/);
  assert.match(js, /W\[f\]\('pointermove', onMove, true\)/, 'drag followed on window capture');
  assert.match(js, /classList\.add\('no-page-swipe'\)/, 'the page slider leaves the tab row alone');
  assert.match(js, /addEventListener\('touchmove', onTouchMove|W\[f\]\('touchmove', onTouchMove/, 'the page does not scroll under a lifted tab');
  assert.match(js, /Date\.now\(\) < swallowUntil/, 'the drop does not also switch tabs');
  assert.match(js, /navigator\.vibrate/); assert.match(js, /setAttribute\('switch', ''\)/, 'iOS haptic tick');
  assert.match(js, /else if \(act\) R\.showView\(act\)/); /* item 33: the rule itself is tested in community-first-tab.test.cjs */ assert.match(js, /\^#community\\\//, 'a deep link wins over the first tab');
  assert.match(css, /@keyframes rm-wiggle/); assert.match(css, /prefers-reduced-motion/);
});

test('Cook and Move are gone from Community\'s bottom bar and were never added to its tabs', () => {
  const css = R('community-tab-order.css'), js = R('community-tab-order.js'), ui = R('community-rooms-ui.js');
  assert.match(css, /html\.cm-open body #tabbar#tabbar \.tb\[data-tab="shelf"\],\s*html\.cm-open body #tabbar#tabbar \.tb\[data-tab="move"\]\{display:none!important\}/);
  assert.match(js, /classList\.toggle\('cm-open', open\)/);
  assert.match(js, /getElementById\('tab-foryou'\)/, 'cm-open follows the Community page');
  assert.doesNotMatch(ui, /data-rm="(shelf|cook|move)"/);
  /* both still reachable from Home */
  assert.match(R('home-blooms-v2.js'), /LowiHost\.go\('shelf'\)/, 'Fuel bloom -> Cook');
  assert.match(R('nav-moves.js'), /For You/, 'For You lives in Cook');
});

test('a tap on Move on Home opens the Move page (Dec 1 2026: no bloom, no hold)', () => {
  const mb = R('move-bubble.js'), hb = R('home-blooms-v2.js');
  assert.match(mb, /function openPage\(\) \{\s*closeBloom\(false\);\s*try \{ if \(W\.LowiHost && typeof W\.LowiHost\.go === 'function'\) W\.LowiHost\.go\('move'\)/);
  assert.match(mb, /page: openPage/);
  assert.doesNotMatch(mb, /onLong: \(\) => \{ longAt = performance\.now\(\); openPage\(\)/, 'no hold on Move');
  assert.match(mb, /buzz\(8\); openPage\(\);/, 'tap opens the page');
  assert.match(hb, /kind === 'move' && fn\(W\.LowiMoveBubble, 'page'\)\) \{[^}]*W\.LowiMoveBubble\.page\(\)/);
  const tut = R('tutorial-steps.js');
  /* Oct 25 2026 short tour (max 12 cards): one Move card; its demo finger taps Move and only the bloom opens, the page is part of it */
  /* Nov 5 2026 (new tutorial): Water, Move and Sleep are one card (day); its finger taps Water, and Move is taught on it (move-tap) */
  /* changed 30 Dec 2026: Move is the Workout room in Widgets, and the tour opens that room */
  const TS = require('../tutorial-steps.js'), mv = TS.STEPS.find(s => s.id === 'workout');
  assert.ok(mv && mv.demo && mv.demo.g === 'tap' && mv.teaches.includes('rd-room-tab') && mv.covers.includes('move-page') && /workout/i.test(mv.text.en), 'the Workout card opens the Workout room');
  assert.ok(TS.GESTURES.find(g => g.id === 'move-tap'), 'the Move tap is still a gesture');
  assert.strictEqual(TS.covered()['move-page'], 'workout'); assert.strictEqual(TS.covered()['community-tab-order'], 'community');
  assert.match(tut, /id: 'workout',/);
});
