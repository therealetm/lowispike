'use strict';
/* 13 Dec 2026 (Emmanuel films every video on his iPad: "on the iPad everything looks wrong"): the chat bar above the tab capsule on
   every layout, Feed and For You centred, a four-column widget board, and the bottom gap of the home-screen app closed */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const css = R('redesign-p1.css'), ward = R('redesign-ward.css'), js = R('redesign-p1.js');
const blk = css.slice(css.indexOf('===== four tabs'), css.indexOf('===== end four tabs'));
test('the chat bar sits above the tab capsule on every layout, not only data-lay=phone', () => {
  assert.match(blk, /#cmPaneChat#cmPaneChat#cmPaneChat\{padding-bottom:calc\(var\(--sab,0px\) \+ 12px\)!important\}/);
});
test('wide screens centre Feed and the For You column', () => {
  const m = blk.slice(blk.indexOf('@media (min-width:700px)'));
  assert.match(m, /\.rm-view\{margin-left:auto!important;margin-right:auto!important\}/);
  assert.match(m, /#cmPaneFeed #fyFeed\{max-width:560px!important;margin-left:auto!important/);
});
// changed 24 Dec 2026 (frame, the owner: "It's difficult to use on an iPad and on a phone ... make it an interface"): no board of widgets
// any more; the fourth tab is a menu bar and one room that uses the width (at most 960 px), the bar centred above it.
test('the fourth tab on an iPad: one room up to 960 px wide, the menu bar centred over it', () => {
  assert.match(ward, /#rdWard3 \.w3-room\{[^}]*max-width:960px;[^}]*margin:0 auto\}/);
  const m = ward.slice(ward.indexOf('@media (min-width:760px)'));
  /* 28 Dec 2026: the bar is as wide as the room under it (was 992 px with its own side padding, the same line in the end) */
  assert.match(m, /\.w3-bar\{width:min\(960px,calc\(100% - 32px\)\);margin:10px auto 10px\}/);
  assert.ok(!/w3-grid/.test(ward), 'no widget grid left');
});
test('the home-screen app gap at the bottom is measured and filled, only when small', () => {
  assert.match(js, /function gapFix\(\)/);
  assert.match(js, /gap > 2 && gap <= 60/);
  assert.match(js, /navigator\.standalone === true/);
  assert.doesNotMatch(blk, /html\.rd-gap #rdDock\{bottom/, "the band cannot be painted: never push the bar into it (13 Dec 2026, his iPhone)");
});

test('the Community chat bar is the same bar as Misty\'s on Home: height 46, 14px sides, right above the tabs (13 Dec 2026, his iPhone)', () => {
  const css = fs.readFileSync(path.join(__dirname, '..', 'redesign-p1.css'), 'utf8');
  assert.match(css, /#cmPaneChat#cmPaneChat#cmPaneChat \.cm-inrow\{margin:0!important;padding:3px 4px!important;border-radius:24px!important;min-height:46px/);
  assert.match(css, /#cmPaneChat#cmPaneChat#cmPaneChat \.cm-compose\{border:0!important;padding:6px 0 0!important;margin-left:-4px!important;margin-right:-4px!important/);
  assert.match(css, /#cmPaneChat#cmPaneChat#cmPaneChat\{padding-bottom:calc\(var\(--sab,0px\) \+ 12px\)!important\}/);
  assert.match(css, /\.cm-inrow input\{height:38px!important/);
});
