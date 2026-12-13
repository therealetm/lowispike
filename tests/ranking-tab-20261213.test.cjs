'use strict';
/* 13 Dec 2026 (Emmanuel: "the scoreboard is missing ... add it back into that menu bar in the community, so that people can see
   other people's companion and on what level they are"): Ranking is a top tab of Community again, lit when its board is open,
   without the old Circle sub-row above it. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('the Community top row has a Ranking tab next to Feed, and it lights up on its board', () => {
  const ui = read('community-rooms-ui.js');
  assert.match(ui, /data-rm="feed"><\/button><button type="button" role="tab" class="rm-tab" data-rm="rank"><\/button>/);
  assert.match(ui, /sel=view==='chans'\?'chat':\(view==='rank'\?'rank':/);
  assert.match(ui, /rank:\['Ranking','Rangliste','Ranking'\]/, 'named in EN, DE, ES');
});

test('the board sits on the norm glass and the old Circle sub-row stays hidden', () => {
  const css = read('norm.css');
  assert.match(css, /#cmPaneChat#cmPaneChat\[data-rm-view="rank"\]>#cspBar\{display:none!important\}/);
  assert.match(css, /#cmPaneChat \.rm-view>\.rm-rank\{background:var\(--nm-glass\)!important/);
});

test('a ride to the finish still pays XP, so the game lifts the level on the All time board', () => {
  assert.match(read('stream-ride.js'), /e\.src === 'ride'/);
  assert.match(read('ranking-core.js'), /'all' All time: companion strength = all-time XP/);
});
