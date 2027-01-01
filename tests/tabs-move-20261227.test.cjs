'use strict';
/* 27 Dec 2026 (owner: "the menu bar below, I want to be able to move things ... long press on one of the interfaces and then swipe to
   move them to the left, to the right ... Everyone, obviously, should have it. And that should be the case for almost every menu bar
   where it makes sense"). DECISIONS.md "27 Dec 2026 (night): tabs move everywhere".
   One hold-and-drag (community-tab-order.js) for every bar; bar-order.js keeps the list of bars and each bar's order; the bottom bar,
   the rooms and the Creator Studio's top bar are new; Settings says how in one line and puts everything back.
   Walked in Chromium at 390x844, 320x568 and 820x1180 (hold, drag, drop, reload, tap, scroll, reset; German and Spanish once). */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const B = require('../bar-order.js');
const BO = R('bar-order.js'), ENG = R('community-tab-order.js');

/* bar-order.js run for real against a small stand-in for the page: a store, no bars on screen */
function boot(store) {
  const ls = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; }, key: i => Object.keys(store)[i] || null };
  Object.defineProperty(ls, 'length', { get: () => Object.keys(store).length });
  const doc = { readyState: 'complete', body: {}, head: { appendChild() {} }, documentElement: { lang: 'en' }, createElement: () => ({}), querySelectorAll: () => [] };
  const win = { localStorage: ls, document: doc, location: { pathname: '/' }, addEventListener() {} };
  vm.runInNewContext(BO, { window: win, document: doc, module: undefined, MutationObserver: function () { this.observe = () => {}; } });
  return win.LowiBarOrder;
}

test('the three new bars are in the list, each with the usual order its own file draws', () => {
  const by = n => B.BARS.find(b => b.name === n);
  assert.deepStrictEqual(by('dock').ids, ['foryou', 'home', 'widgets', 'studio']); assert.strictEqual(by('dock').sel, '#rdDock .rd-tabs');
  assert.deepStrictEqual(by('rooms').ids, ['days', 'kitchen', 'move'], '1 Jan 2027: three tabs, the cycle is a page of Today'); assert.strictEqual(by('rooms').sel, '#rdWard3 .w3-tabs');
  assert.deepStrictEqual(by('studio-top').ids, ['swipe', 'me', 'dl', 'school']); assert.ok(by('studio-top').only.test('/studio/') && !by('studio-top').only.test('/index.html'));
  /* the usual orders are the ones drawn: a change in one of these files must come here too */
  const dock = [...R('redesign-p1.js').match(/<div class="rd-tabs" role="tablist">(.*?)<\/div>/)[1].matchAll(/data-rd="(\w+)"/g)].map(m => m[1]);
  assert.deepStrictEqual(dock, by('dock').ids);
  assert.match(R('redesign-ward.js'), /const ROOMS = \['days', 'kitchen', 'move', 'cycle'\];/);
  assert.match(R('studio/home.js'), /tabB\('swipe', [^\n]*\n\s*tabB\('me', t\('tCam'\)\) \+ tabB\('dl', t\('tDl'\)\) \+ \(school\(\) \? tabB\('school'/);
  /* each bar's tabs carry a name this file reads */
  assert.ok(B.KEYS.includes('data-rd') && B.KEYS.includes('data-k') && B.KEYS.includes('data-t'));
  /* the picture at the end of the Studio's bar and the gear at the end of the rooms are not in the row that moves */
  assert.match(R('studio/home.js'), /<\/div>' \+\n\s*'<button type="button" class="st-pf'/);
  assert.match(R('redesign-ward.js'), /rs\.map\(tab\)\.join\(''\) \+ '<\/div>' \+\n\s*'<button type="button" role="tab" class="w3-gear'/);
  /* one key per bar, all under lowispike.* (the account backup carries those) */
  assert.strictEqual(B.PRE, 'lowispike.bar.');
  assert.strictEqual(new Set(B.BARS.map(b => b.name)).size, B.BARS.length);
});

test('switches whose order carries meaning are not in the list', () => {
  for (const s of ['.rk-seg', '.ms-seg', '.wj-tabs', '.dr-seg', '.cm-modes', '.cm-pages', '.csh-modes', '.rd-modes', '.st-seg', '.rx-seg', '.cs-stats', '.pp-tabs', '.kx-chips', '.ig-tabs', '.fbk-tabs', '.cyd-seg', '.md-seg', '.cr-tabs', '.tol-tabs'])
    assert.ok(!B.BARS.some(b => b.sel.includes(s)), s + ' stays as drawn');
});

test('an order heals itself: unknown and double names go, a new tab is added, a tab that is away keeps its place', () => {
  const ids = ['foryou', 'home', 'widgets', 'studio'];
  assert.deepStrictEqual(B.heal(['studio', 'foryou', 'home', 'widgets'], ids), ['studio', 'foryou', 'home', 'widgets']);
  assert.deepStrictEqual(B.heal(['studio', 'move', 'studio', 'home'], ids), ['studio', 'home', 'foryou', 'widgets'], 'a tab that no longer exists drops out, the ones not named follow in the usual order');
  assert.deepStrictEqual(B.heal('nonsense', ids), []); assert.deepStrictEqual(B.heal(null, ids), []); assert.deepStrictEqual(B.heal([], ids), [], 'nothing saved stays nothing: the usual order');
  assert.deepStrictEqual(B.heal(['b', 'a', 'b'], null), ['b', 'a'], 'a bar without a fixed list keeps what it was given, once each');
  /* what is shown: the saved ones first, a tab the saved order does not know after them */
  assert.deepStrictEqual(B.order(['swipe', 'me', 'dl', 'school'], ['dl', 'swipe', 'me']), ['dl', 'swipe', 'me', 'school']);
  assert.deepStrictEqual(B.order(['days', 'kitchen', 'move'], ['cycle', 'move', 'days', 'kitchen']), ['move', 'days', 'kitchen'], 'a room that is hidden today is simply not shown');
  /* what is kept after a move while Cycle is hidden: Cycle stays right after the room it followed */
  assert.deepStrictEqual(B.keep(['move', 'days', 'kitchen'], ['days', 'kitchen', 'move', 'cycle']), ['move', 'cycle', 'days', 'kitchen']);
  assert.deepStrictEqual(B.keep(['kitchen', 'days'], ['cycle', 'days', 'kitchen']), ['cycle', 'kitchen', 'days'], 'one that was first stays first');
  assert.deepStrictEqual(B.keep(['a', 'b'], []), ['a', 'b']);
  assert.deepStrictEqual(B.moveTo(['a', 'b', 'c'], 'c', 0), ['c', 'a', 'b']); assert.deepStrictEqual(B.moveTo(['a', 'b', 'c'], 'a', 9), ['b', 'c', 'a']);
  assert.deepStrictEqual(B.moveTo(['a', 'b', 'c'], 'x', 0), ['a', 'b', 'c'], 'a name that is not a tab moves nothing');
});

test('kept per bar, read back after a reload, broken values fall back; Settings knows whether anything is moved and puts all of it back', () => {
  const store = { 'lowispike.v2': '{}', 'lowispike.lang': 'de' };
  let L = boot(store);
  assert.strictEqual(L.changed(), false, 'a fresh phone: nothing moved');
  assert.deepStrictEqual(Array.from(L.load('dock')), []);
  store['lowispike.bar.dock'] = '["studio","foryou","home","widgets"]';
  L = boot(store);   /* a reload, or another phone after the account backup came down */
  assert.deepStrictEqual(Array.from(L.load('dock')), ['studio', 'foryou', 'home', 'widgets']); assert.strictEqual(L.first('dock'), 'studio');
  assert.strictEqual(L.changed(), true);
  store['lowispike.bar.dock'] = '["studio","cook","studio"]';
  assert.deepStrictEqual(Array.from(boot(store).load('dock')), ['studio', 'foryou', 'home', 'widgets'], 'healed on reading');
  store['lowispike.bar.dock'] = '{broken'; assert.deepStrictEqual(Array.from(boot(store).load('dock')), []); assert.strictEqual(boot(store).changed(), false, 'a broken value is the usual order');
  /* Community and Cook keep their own keys; both count and both are put back */
  delete store['lowispike.bar.dock'];
  store['lowispike.community.tabs'] = '["room","chat","fy","rank"]'; assert.strictEqual(boot(store).changed(), false, 'Community in its usual order is not "moved"');
  store['lowispike.community.tabs'] = '["chat","room","fy","rank"]'; assert.strictEqual(boot(store).changed(), false, 'the Room has no tab on screen: its place is not "moved" (29 Dec 2026)');
  store['lowispike.community.tabs'] = '["feed","chat","fy","rank"]'; assert.strictEqual(boot(store).changed(), true);
  store['lowispike.cook.tabs'] = '["swipe","shuffle"]'; store['lowispike.bar.rooms'] = '["move","days","kitchen","cycle"]'; store['lowispike.bar.studio-top'] = '["dl","swipe","me","school"]'; store['lowispike.bar.micro-book'] = '["b","a"]';
  L = boot(store);
  assert.strictEqual(L.reset(), true, 'everything is back');
  /* an order left over for a bar that no longer moves (the weight periods) does not count as "moved", and reset() still clears it */
  store['lowispike.bar.weight'] = '["1m","1w"]'; assert.strictEqual(boot(store).changed(), false); boot(store).reset();
  assert.deepStrictEqual(Object.keys(store).sort(), ['lowispike.lang', 'lowispike.v2'], 'only the orders are removed, nothing else of the person');
  assert.strictEqual(L.changed(), false);
  assert.deepStrictEqual(B.OWN_KEYS.map(o => o.key), [require('../community-tab-order.js').KEY, require('../cook-tab-order.js').KEY]);
  assert.deepStrictEqual(B.OWN_KEYS[0].ids, require('../community-tab-order.js').IDS.filter(k => k !== 'room')); assert.deepStrictEqual(B.OWN_KEYS[1].ids, require('../cook-tab-order.js').IDS);
  /* the usual order again is not kept as "yours" */
  assert.match(BO, /if \(!list \|\| !list\.length \|\| \(usual && same\(list, usual\)\)\) \{ W\.localStorage\.removeItem\(PRE \+ name\); return; \}/);
  assert.ok(R('index.html').includes('Object.keys(localStorage).forEach(k => { if (!syncedKey(k)) return;'), 'the account backup takes every lowispike.* key');
});

test('ONE engine: bar-order.js does not drag by itself, and the Studio loads the same two files instead of a copy', () => {
  assert.doesNotMatch(BO, /setPointerCapture|addEventListener\('pointer|HOLD_MS = |navigator\.vibrate/, 'no second hold-and-drag');
  assert.match(BO, /if \(bar\.dataset\.order !== '1'\) E\.row\(bar, rowOf\(cfg, bar\)\);/);
  assert.match(BO, /var E = W\.LowiCommunityTabs; if \(!E \|\| !E\.row\) return;/);
  /* the lifted tab is under the finger: the row is what its tabs are measured from */
  assert.match(BO, /if \(W\.getComputedStyle\(bar\)\.position === 'static'\) bar\.style\.position = 'relative';/);
  const st = R('studio/index.html'), at = s => st.indexOf(s);
  assert.ok(at('<script src="../community-tab-order.js?v=') > 0 && at('<script src="../community-tab-order.js?v=') < at('<script src="../bar-order.js?v=') && at('<script src="../bar-order.js?v=') < at('<script src="home.js?v='), 'engine, then the list of bars, then the screen');
  for (const f of fs.readdirSync(path.join(__dirname, '..', 'studio')).filter(f => /\.js$/.test(f))) assert.doesNotMatch(R('studio/' + f), /rm-lifted|rm-arranging|setTimeout\(lift/, f + ' has no hold-and-drag of its own');
  const html = R('index.html');
  assert.ok(html.indexOf('community-tab-order.js?v=') < html.indexOf('bar-order.js?v='), 'the engine is there before the bars are handed to it');
  /* in the Studio there is no Community page: the engine does not wait for one for ever */
  assert.match(ENG, /if \(!p\) \{ if \(D\.getElementById\('main'\) \|\| !D\.body\) setTimeout\(boot, 300\); return; \}/);
  assert.match(R('studio/index.html'), /<main id="st" /); assert.doesNotMatch(R('studio/index.html'), /id="main"/);
  /* a bar in the air is left alone by a redraw, and a redraw is put in order before the next picture (no rAF wait) */
  assert.match(BO, /if \(bar\.classList\.contains\('rm-arranging'\)\) return;/);
  assert.doesNotMatch(BO, /requestAnimationFrame/);
});

test('the engine: each move is said, nothing else reacts while a tab is lifted, a scroll of the box the row sits in cancels', () => {
  assert.match(ENG, /const SAY = \['\{n\}, place \{i\} of \{m\}', '\{n\}, Platz \{i\} von \{m\}', '\{n\}, lugar \{i\} de \{m\}'\];/);
  assert.match(ENG, /sayEl\.setAttribute\('role', 'status'\); sayEl\.setAttribute\('aria-live', 'polite'\);/);
  assert.match(ENG, /if \(commit && moved\) say\(t, b, r\);/, 'a drop that moved something is said');
  assert.match(ENG, /nb\.focus\(\); say\(t, nb, r\);/, 'Alt + arrow: the tab keeps the focus and its new place is said');
  assert.match(ENG, /if \(!e\.altKey \|\| \(e\.key !== 'ArrowLeft' && e\.key !== 'ArrowRight'\)\) return;/);
  assert.match(ENG, /function onOtherLifted\(e\) \{ if \(g && g\.lifted && \(e\.type === 'click' \|\| e\.pointerId !== g\.id\)\) \{ e\.preventDefault\(\); e\.stopPropagation\(\);/);
  assert.match(ENG, /W\[f\]\('pointerdown', onOtherLifted, true\); W\[f\]\('click', onOtherLifted, true\);/, 'only while a press is live');
  /* and another finger cannot reach a button at all: a see-through sheet lies over the page while a tab is lifted, gone right after */
  assert.match(ENG, /shield\.style\.cssText = 'position:fixed;left:0;top:0;right:0;bottom:0;z-index:2147483647;background:transparent;opacity:0;touch-action:none/);
  /* a hold alone moves nothing: only the tabs on screen are counted (a hidden tab has no width) */
  assert.match(ENG, /const vis = \[\.\.\.t\.querySelectorAll\(r\.tab\)\]\.filter\(o => o !== b && o\.offsetWidth > 0\);/);
  assert.match(ENG, /const now = vis\.filter\(o => o\.compareDocumentPosition\(b\) & 4\)\.length;/);
  assert.match(ENG, /while \(all\[to\] && all\[to\] !== b && !\(all\[to\]\.offsetWidth > 0\) && all\[to \+ step\]\) to \+= step;/);
  /* it is not a window of the app: no round Back appears over it (seen in the first walk: a Back button showed while a tab was lifted) */
  assert.match(ENG, /shield\.setAttribute\('data-rda', 'skip'\);/); assert.ok(R('index.html').includes(',[data-rda="skip"]\';'), 'LowiBackAll skips it');
  assert.match(ENG, /try \{ b\.setPointerCapture && b\.setPointerCapture\(g\.id\); \} catch \(e\) \{ \}\n\s*shieldOn\(true\);/);
  assert.match(ENG, /swallowUntil = Date\.now\(\) \+ 450;\n\s*shieldOn\(false\);/);
  assert.match(ENG, /if \(!g\.framed && typeof W\.requestAnimationFrame === 'function'\) \{ g\.framed = true; const me = g; W\.requestAnimationFrame\(\(\) => \{ if \(g === me\) lift\(\); \}\); return; \}/, 'the hold ends on the next picture, so a scroll that began in time cancels first');
  assert.match(ENG, /if \(Math\.abs\(W\.scrollY - g\.sy\) > 2 \|\| \(s && s\.nodeType === 1 && s\.contains\(g\.t\)\)\) end\(false\);/);
  assert.match(ENG, /busy: \(\) => !!\(g && g\.lifted\) \|\| Date\.now\(\) < swallowUntil/);
  /* the bottom bar's own tab switch (it listens on window, before the row) does not take the click that ends a move for a tap */
  assert.match(R('community-feed.js'), /if \(W\.LowiCommunityTabs && W\.LowiCommunityTabs\.busy && W\.LowiCommunityTabs\.busy\(\)\) return;/);
  /* said in the three languages, by the tab's own name */
  const C = require('../community-tab-order.js'); assert.ok(C.HOLD_MS === 450 && C.SLOP === 10, 'the same hold everywhere');
  assert.strictEqual(B.HINT.length, 3); assert.strictEqual(new Set(B.HINT).size, 3);
  for (const h of B.HINT) assert.match(h, /Alt/, 'the keyboard way is in the spoken description of the bar');
});

test('the look: one lift for every bar, no wiggle and no glide with reduced motion, the app start is not touched', () => {
  assert.match(BO, /\[data-bo-bar\]>\[data-bo\]\.rm-lifted\{[^}]*background:linear-gradient\(180deg,rgba\(28,247,249,\.42\),rgba\(48,120,255,\.34\)\)!important;/);
  assert.ok(R('community-tab-order.css').includes('background:linear-gradient(180deg,rgba(28,247,249,.42),rgba(48,120,255,.34))'), 'the same lift as Community and Cook');
  assert.match(BO, /@keyframes bo-wig\{from\{rotate:-1\.6deg\}to\{rotate:1\.6deg\}\}/); assert.match(R('community-tab-order.css'), /@keyframes rm-wiggle\{from\{rotate:-1\.6deg\}to\{rotate:1\.6deg\}\}/);
  assert.match(BO, /@media \(prefers-reduced-motion:reduce\)\{\[data-bo-bar\]\.rm-arranging>\[data-bo\]:not\(\.rm-lifted\)\{animation:none\}\[data-bo-bar\]>\[data-bo\],\[data-bo-bar\]>\[data-bo\]\.rm-lifted\{transition:none!important\}\}/);
  assert.match(BO, /-webkit-touch-callout:none/, 'no iOS callout over a held tab');
  /* nothing in this file opens a screen, picks a start tab or shows anything by itself */
  assert.doesNotMatch(BO, /LowiLaunch|LowiHost|goTab|lowi\.redesign\.start|sessionStorage|lowi\.hint|toast|\.click\(\)/);
  assert.match(R('community-feed.js'), /function startTab\(\) \{ try \{ return localStorage\.getItem\(START_KEY\) === 'community' \? 'community' : 'misty'; \}/, 'the start is its own setting, not the bar');
  /* the opening screen is decided before anything draws (index.html #lwPre, LowiLaunch) and nothing there knows the order of the bar */
  { const html = R('index.html'), i = html.indexOf('id="lwPre"'); assert.ok(i > 0); assert.doesNotMatch(html.slice(i, i + 6000), /lowispike\.bar\.|LowiBarOrder/); }
  /* 29 Dec 2026 (the owner: a moved tab "snaps back"; a page opens "the thing that's at number 1", DECISIONS.md). Before: the Studio and the rooms opened where they opened */
  assert.match(R('studio/home.js'), /HT = firstTab\(\);\n  try \{ var ht0 = /, 'the Studio opens on its first tab');
  assert.match(R('redesign-ward.js'), /room = want && known\(want\) \? want : firstRoom\(\); want = '';/, 'the rooms open on the first one');
});

test('Settings: one line that says how, in three languages, and the way back only while something is moved', () => {
  const M = require('../community-me.js'), src = R('community-me.js');
  const g = M.GROUPS.find(x => x.key === 'settings');
  assert.strictEqual(g.ids[g.ids.length - 1], 'tabOrder');
  assert.strictEqual(M.rowKind('tabOrder'), 'stay', 'the page stays');
  for (const l of ['en', 'de', 'es']) for (const k of ['t', 's', 'back', 'done']) assert.ok(M.TABS_TX[l][k] && M.TABS_TX[l][k].length <= 44, l + '.' + k + ' is there and short');
  assert.strictEqual(M.TABS_TX.en.t, 'Hold a tab to move it'); assert.strictEqual(M.TABS_TX.en.back, 'Put back the usual order');
  for (const k of ['t', 's', 'back', 'done']) assert.strictEqual(new Set(['en', 'de', 'es'].map(l => M.TABS_TX[l][k])).size, 3, k + ' is translated');
  assert.match(src, /moved = !!\(root\.LowiBarOrder && root\.LowiBarOrder\.changed\(\)\);/);
  assert.match(src, /<div class="cme-row cme-inforow" data-cme-info="tabOrder" tabindex="-1">/, 'the line is text, not a button that does nothing');
  assert.match(src, /\(moved \? '<button type="button" class="cme-row cme-undo" data-cme="tabOrder">/);
  assert.match(src, /if \(id === 'tabOrder'\) \{ try \{ root\.LowiBarOrder\.reset\(\); \} catch \(x\) \{ \} render\(\); note\(\(TABS_TX\[lang\(\)\] \|\| TABS_TX\.en\)\.done\);/);
  assert.match(src, /if \(id === 'tabOrder'\) return !!\(root\.LowiBarOrder && typeof root\.LowiBarOrder\.reset === 'function'\);/);
  assert.match(R('community-me.css'), /\.cme-inforow:active \{ transform: none; background: transparent; \}/);
  /* the tutorial is parked: no new Settings route was added to the list its test walks */
  assert.ok(!require('../home-settings-sleep-v2.js').SETTINGS_IDS.includes('tabOrder'));
});
