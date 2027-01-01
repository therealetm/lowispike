// 23 Nov 2026 (Emmanuel): top bar = Chat + For You; Ranking in Circle's game bar; For You bubbles = Post, Feed, Create, Circle.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
test('the Community top bar shows Chat and For You only', () => { /* 29 Dec 2026 (the owner: a moved tab "snaps back"; a page opens "the thing that's at number 1", DECISIONS.md). Before: tabOrder().filter(chat, For You) */ assert.match(R('community-rooms-ui.js'), /tabOrder\(\)\.map\(k=>'<button type="button" role="tab" class="rm-tab" data-rm="'\+k\+'"><\/button>'\)/); assert.deepStrictEqual(require('../community-tab-order.js').IDS.filter(k => k !== 'room'), ['chat', 'fy', 'rank', 'feed']); });
test('Ranking sits in the Circle game bar and opens the ranking view', () => { const js = R('circle-games.js'); assert.match(js, /\{ id: 'rank', ic: '\\uD83E\\uDD47', t: \(\) => L\('Ranking', 'Ranking', 'Ranking'\), rank: true \}/); assert.match(js, /if \(g\.rank\) \{[^}]*LowiRoomsUI\.showView\('rank'\)/); });
test('For You bubbles: Post, Feed, Create, Circle (Circle opens the Circle room)', () => { const h = R('index.html'); assert.match(h, /en: \["Post", "Saved", "Create", "Affiliate", "Feed", "Circle"\]/); assert.match(h, /it\('b data-fy-circle="1"'/); assert.match(h, /LowiRoomsUI\.setTab\(false\)/); });
test('Ranking keeps the Circle game bar on top, and a game tap leaves Ranking (23 Nov 2026)', () => {
  const js = R('circle-games.js'); assert.match(js, /function rankOn\(\)/); assert.match(js, /const rank = rankOn\(\), tree = treeOn\(\), circle = circleOn\(\) \|\| rank \|\| tree/); assert.match(js, /if \(rankOn\(\) \|\| treeOn\(\)\) W\.LowiRoomsUI\.setTab\(false\)/);
  assert.match(R('circle-games.css'), /\[data-rm-view="rank"\]>#cspBar,/);
});
test('the Weekly Challenge starts the day you join; a waiting week can start today (23 Nov 2026)', () => {
  const js = R('challenge-week.js'); assert.match(js, /function startFor\(now\) \{ return midnight\(now \|\| new Date\(\)\); \}/); assert.match(js, /btn\('now', /); assert.match(js, /const day = new Date\(ph\.start\.getTime\(\) \+ i \* DAY\)[^\n]*\n[^\n]*u\.daysS\[\(day\.getDay\(\) \+ 6\) % 7\]/);
});
// 1 Dec 2026 (Emmanuel): one menu row (For You, Chat, Circle, Feed), + Post top right, no circle row in the feed.
test('one menu row: For You, Chat, Circle and Feed, with + Post top right (1 Dec 2026)', () => {
  const ui = R('community-rooms-ui.js');
  /* 29 Dec 2026 (the owner: a moved tab "snaps back"; a page opens "the thing that's at number 1", DECISIONS.md). Before: Room and Feed were written out behind the first two tabs */
  assert.match(ui, /tabOrder\(\)\.map\(k=>/); assert.ok(require('../community-tab-order.js').IDS.includes('feed') && require('../community-tab-order.js').IDS.includes('room'));
  /* 9 Dec 2026 (Emmanuel: "the plus button ... is only related to For You"): no + in the row any more; Profile is the fifth word and
     New post is the round + inside For You (community-rooms.css .rm-fy .r3f-fab) */
  assert.doesNotMatch(ui, /class="rm-pf rm-post"/);
  assert.ok(ui.indexOf('tabOrder().map(') < ui.indexOf('class="rm-tab rm-menu-btn" data-rm="menu"'), 'Profile comes after Feed');
  assert.match(R('community-rooms.css'), /\.rm-fy #cmPaneFeed #cmFeed>\.r3f-fab\{display:inline-flex!important/);
  assert.match(ui, /view==='rank'\?'rank':view==='tree'\?'room'/, 'Family tree lights up Circle; Ranking is its own tab again (13 Dec 2026)');
  assert.doesNotMatch(R('index.html'), /id="fyFeed">' \+ fyToolsHTML\(\)/, 'no circle row inside the feed');
  const o = R('community-tab-order.js'); assert.match(o, /extra = dom\.filter\(id => !IDS\.includes\(id\)\)/, 'only the hidden Profile word is not in the list now (29 Dec 2026; before, Feed was not and always went last)');
});

// 1 Dec 2026 (Emmanuel: "when I click on feed, the menu bar disappears ... I can't even get into feed anymore"): Feed is a real tab
// under the same row, not a full-page sheet that covered the row and, once closed, left a hidden #fyProf that ate every later tap.
test('Feed is a tab under the same menu row, never the full-page sheet (1 Dec 2026)', () => {
  const ui = R('community-rooms-ui.js'), html = R('index.html');
  assert.doesNotMatch(ui, /data-rm="feed" data-tr="list-mine"/, 'Feed no longer opens the My posts page');
  assert.match(ui, /PANES=\{chans:1,rank:1,fy:1,feed:1,tree:1\}/);
  assert.match(ui, /a==='fy'\|\|a==='feed'\|\|a==='tree'\|\|a==='studio'\)showView\(a\)/);
  assert.match(ui, /paintFy\(pane\);paintFeed\(pane\);/);
  assert.match(ui, /W\.TRIBE\.renderMine\(box,/);
  assert.match(html, /renderMine: \(host, kind, fresh\) => listSheet\(kind \|\| "mine", host, !!fresh\)/);
  assert.match(html, /function profOnScreen\(\)\{ const sw = \$\("#sheetwrap"\)/, 'a closed sheet\'s old My posts never counts as on screen');
  assert.doesNotMatch(html, /const cur = \$\("#fyProf"\); if \(cur\) \{ cur\.outerHTML/, 'no repaint of a hidden copy');
  assert.match(R('community-rooms.css'), /data-rm-view=feed\]>\.rm-view>\.rm-feed:not\(\[hidden\]\)\{display:block/);
});
