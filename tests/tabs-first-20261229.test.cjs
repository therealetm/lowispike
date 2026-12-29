'use strict';
/* 29 Dec 2026 (the owner: "when I resort it anywhere, it then snaps back, and then sometimes when I resort it and then I open a page ...
   I put swipe file at number 4, I click on creator and then it still opens swipe file instead of opening the thing that's at number 1").
   DECISIONS.md "a moved tab stays, and a page opens on number 1". Walked with a finger (touch events) in Chromium at 390x844 and
   320x568: every tab of the four bars put first, away and back, reload. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const C = require('../community-tab-order.js');
const ENG = R('community-tab-order.js'), HOME = R('studio/home.js'), FRAME = R('studio-frame.js'), P1 = R('redesign-p1.js'), WARD = R('redesign-ward.js');

test('every tab the Community row shows can be first, and Community opens on it', () => {
  const css = R('redesign-p1.css'), ui = R('community-rooms-ui.js');
  assert.match(css, /html\.rd-p1 \.rm-tabs \.rm-tab\[data-rm="room"\],/);
  const seen = C.IDS.filter(k => k !== 'room'); assert.deepStrictEqual(seen, ['chat', 'fy', 'rank', 'feed']);
  for (const k of seen) {
    const o = C.moveTo(C.IDS, k, 0); assert.strictEqual(o[0], k); assert.deepStrictEqual(C.normalize(JSON.parse(JSON.stringify(o))), o, k + ' stays after it was saved and read');
    const view = k === 'chat' ? '' : k; assert.strictEqual(C.firstAction(k, view === 'fy' ? 'rank' : 'fy', false, false, false), k, 'opens on ' + k);
  }
  assert.match(ui, /tabOrder\(\)\.map\(k=>/, 'the row is drawn in that order at once, not put right afterwards');
  assert.match(ENG, /if \(!deep && !moved\(\) && W\.LowiForYouStay/, 'with an own order, number 1 wins over the way back to For You');
});

test('an iPhone keeps the drag: the row listens to finger moves from the start, and only a lifted tab stops the page', () => {
  assert.match(ENG, /t\.addEventListener\('touchmove', onTouchMove, \{ passive: false \}\);/);
  assert.match(ENG, /function onTouchMove\(e\) \{ if \(g && g\.lifted && e\.cancelable\) e\.preventDefault\(\); \}/);
});

test('a bar is not drawn away under the finger, and a bar drawn anew shows the dropped order', () => {
  assert.match(HOME, /LowiCommunityTabs\.busy\(\)\) setTimeout\(soon, 600\);/);
  assert.match(WARD, /if \(bar\.querySelector\('\.rm-arranging'\)\) \{ setTimeout\(paint, 600\); return; \}/);
  assert.match(R('bar-order.js'), /after: function \(\) \{ setTimeout\(function \(\) \{ try \{ scan\(\); \} catch \(e\) \{ \} \}, 0\); \},/);
});

test('the Studio opens on the first tab of the own order', () => {
  const f = HOME.slice(HOME.indexOf('  function firstTab() {'), HOME.indexOf('  HT = firstTab();'));
  const first = (v, school) => vm.runInNewContext(f + '; firstTab();', { W: { localStorage: { getItem: k => (k === 'lowispike.bar.studio-top' ? v : null) }, StudioSchool: school ? { mount() {} } : null } });
  assert.strictEqual(first(null), 'swipe', 'nothing moved: the usual first tab');
  assert.strictEqual(first('["me","dl","school","swipe"]'), 'me', "the owner's case: the swipe file at number 4");
  assert.strictEqual(first('["school","dl","me","swipe"]', true), 'school'); assert.strictEqual(first('["school","dl","me","swipe"]', false), 'dl', 'no School for this person: the next one');
  assert.strictEqual(first('{broken'), 'swipe'); assert.strictEqual(first('"me"'), 'swipe'); assert.strictEqual(first('["x","dl"]'), 'dl');
  /* asked each time its tab in the bottom bar is tapped; a page that is open there stays */
  assert.match(FRAME, /make\(\); first\(\);/); assert.match(FRAME, /S\.openFirst\(\)/);
  assert.match(HOME, /openFirst: function \(\) \{\n\s*if \(!hub\(\) \|\| HV !== 'menu' \|\| \(P && P\.count && P\.count\(\)\)\) return false;/);
  assert.strictEqual((FRAME.match(/sessionStorage\.removeItem\('lowi\.studio\.hubtab'\)/g) || []).length, 2, 'a new visit forgets the tab of the last one');
});

test('Community tapped while the widget room or the Studio stood over it opens on number 1 too', () => {
  assert.match(P1, /else if \(over && k === 'foryou'\) \{ try \{ W\.LowiCommunityTabs\.openFirst\(\); \}/);
  assert.match(ENG, /openFirst: \(\) => \{ if \(isOpen\(\)\) openFirst\(false\); \},/);
});
