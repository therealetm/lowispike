'use strict';
/* 13 Dec 2026 (Emmanuel films every video on his iPad: "on the iPad everything looks wrong"): the chat bar above the tab capsule on
   every layout, Feed and For You centred, a four-column widget board, and the bottom gap of the home-screen app closed */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const css = R('redesign-p1.css'), ward = R('redesign-ward.css'), js = R('redesign-p1.js');
const blk = css.slice(css.indexOf('===== four tabs'), css.indexOf('===== end four tabs'));
test('the chat bar sits above the tab capsule on every layout, not only data-lay=phone', () => {
  assert.match(blk, /#cmPaneChat#cmPaneChat#cmPaneChat\{padding-bottom:calc\(var\(--sab,0px\) \+ 14px\)!important\}/);
});
test('wide screens centre Feed and the For You column', () => {
  const m = blk.slice(blk.indexOf('@media (min-width:700px)'));
  assert.match(m, /\.rm-view\{margin-left:auto!important;margin-right:auto!important\}/);
  assert.match(m, /#cmPaneFeed #fyFeed\{max-width:560px!important;margin-left:auto!important/);
});
test('the widget room is a four-column board on a wide iPad, Feelings across', () => {
  const m = ward.slice(ward.indexOf('@media (min-width:900px)'));
  assert.match(m, /\.w3-grid\{grid-template-columns:repeat\(4,1fr\)/);
  assert.match(m, /\.w3\[data-w3="feel"\]\{grid-column:1\/-1\}/);
});
test('the home-screen app gap at the bottom is measured and filled, only when small', () => {
  assert.match(js, /function gapFix\(\)/);
  assert.match(js, /gap > 2 && gap <= 60/);
  assert.match(js, /navigator\.standalone === true/);
  assert.match(blk, /html\.rd-gap #rdDock\{bottom:calc\(-1 \* var\(--rd-gap,0px\)\)!important\}/);
});
