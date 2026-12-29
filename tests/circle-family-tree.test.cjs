'use strict';
/* 2 Dec 2026 (Emmanuel: "I want family tree to be out of the people section. Place it next to Ranking, in Circle. So we have Billiards,
   Ranking, Family tree. Keep in mind, the menu bar stays when switching ... People just stays showing the birth date and when they were
   online"): Family tree is Circle's third tab, drawn inline in Ranking's panel; People has no tree card; every other door lands there. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

function games(lang) {
  const W = {};
  new Function('window', 'document', read('circle-games.js'))(W, { documentElement: { lang }, readyState: 'loading', addEventListener() {} });
  return W.LowiCircleGames;
}

test('Circle bar shows Billiards | Ranking | Family tree, labelled in English, German and Spanish', () => {
  const on = l => games(l).GAMES.filter(g => !g.off);
  /* changed 13 Dec 2026 (Emmanuel: "My family already has the link ... It doesn't have to be in the app anymore"): Christmas (Secret Santa) left the bar */
  assert.deepEqual(on('en').map(g => g.id), ['billard', 'rank', 'tree']);
  assert.deepEqual(on('en').map(g => g.t()), ['Billiards', 'Ranking', 'Family tree']);
  assert.equal(on('de')[2].t(), 'Familienbaum');
  assert.equal(on('es')[2].t(), 'Árbol familiar');
  assert.equal(on('en')[2].ic, '\uD83C\uDF33');
});

test('the Family tree tab is a pane under the same bars, like Ranking, never a page over them', () => {
  const cg = read('circle-games.js'), ui = read('community-rooms-ui.js'), css = read('community-rooms.css'), gcss = read('circle-games.css');
  assert.match(cg, /if \(g\.view2\) \{[^\n]*W\.LowiRoomsUI\.showView\(g\.view2\)/);
  assert.match(cg, /function treeOn\(\)/);
  assert.match(ui, /function paintTree\(pane\)/);
  assert.match(ui, /className='rm-frame rm-tree'/);
  assert.match(ui, /T\.open\(Object\.assign\(\{\},T\.takePending\?T\.takePending\(\):\{\},\{host:box\}\)\)/);
  assert.match(css, /\[data-rm-view=tree\]>\.rm-view>\.rm-tree:not\(\[hidden\]\)/);
  assert.match(gcss, /\[data-rm-view="tree"\]>#cspBar\{display:grid!important\}/, 'the Circle bar stays on the tree');
});

test('life-tree.js: inline in a host panel, and every door is routed to Circle > Family tree', () => {
  const js = read('life-tree.js'), css = read('life-tree.css');
  assert.match(js, /if \(inline\) \{ ov\.classList\.add\('tol-inline'\);[^\n]*inline\.appendChild\(ov\); \}/);
  assert.match(js, /else \{ D\.body\.appendChild\(ov\); H\.classList\.add\('tol-on'\); \}/, 'only the old page form hides the tab bar');
  /* changed 28 Dec 2026: "Add to my tree" on a person's page (o.add) opens over that page; sent to the tree room it opened behind it and looked dead */
  assert.match(js, /if \(!o\.host && !o\.add && !ov && routable\(\)\) \{/);
  assert.match(js, /W\.LowiRoomsUI\.openOn\('tree'\)/);
  assert.match(js, /inlineIn: h => /);
  assert.match(css, /\.tol-ov\.tol-inline\{position:absolute;inset:0;/);
  assert.match(css, /\.tol-ov\.tol-inline>\.tol-head\{display:none\}/);
});

test('the chat pane button reset leaves the tree buttons alone', () => {
  const c = read('community-chat.css');
  assert.match(c, /#cmPaneChat\[data-spirit-chat\] button:where\(:not\(\.tol-ov button\)\)\{font:inherit;color:inherit;/);
  assert.match(c, /#cmPaneChat\[data-spirit-chat\] :where\(:not\(\.tol-ov,\.tol-ov \*\)\)\{box-sizing:border-box\}/);
});

test('People keeps search, Last online / Birthday sort, and no tree card', () => {
  const pd = read('people-directory.js');
  assert.doesNotMatch(pd, /class="pd-tree"/);
  assert.match(pd, /\['seen', 'bday'\]\.map/);
  assert.match(pd, /class="pd-search"/);
});
