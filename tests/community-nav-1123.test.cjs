// 23 Nov 2026 (Emmanuel): top bar = Chat + For You; Ranking in Circle's game bar; For You bubbles = Post, Feed, Create, Circle.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
test('the Community top bar shows Chat and For You only', () => { assert.match(R('community-rooms-ui.js'), /tabOrder\(\)\.filter\(k=>k==='chat'\|\|k==='fy'\)/); });
test('Ranking sits in the Circle game bar and opens the ranking view', () => { const js = R('circle-games.js'); assert.match(js, /\{ id: 'rank', ic: '\\uD83E\\uDD47', t: \(\) => L\('Ranking', 'Ranking', 'Ranking'\), rank: true \}/); assert.match(js, /if \(g\.rank\) \{[^}]*LowiRoomsUI\.showView\('rank'\)/); });
test('For You bubbles: Post, Feed, Create, Circle (Circle opens the Circle room)', () => { const h = R('index.html'); assert.match(h, /en: \["Post", "Saved", "Create", "Affiliate", "Feed", "Circle"\]/); assert.match(h, /it\('b data-fy-circle="1"'/); assert.match(h, /LowiRoomsUI\.setTab\(false\)/); });
test('Ranking keeps the Circle game bar on top, and a game tap leaves Ranking (23 Nov 2026)', () => {
  const js = R('circle-games.js'); assert.match(js, /function rankOn\(\)/); assert.match(js, /const rank = rankOn\(\), circle = circleOn\(\) \|\| rank/); assert.match(js, /if \(rankOn\(\)\) W\.LowiRoomsUI\.setTab\(false\)/);
  assert.match(R('circle-games.css'), /\[data-rm-view="rank"\]>#cspBar\{display:grid!important\}/);
});
test('the Weekly Challenge starts the day you join; a waiting week can start today (23 Nov 2026)', () => {
  const js = R('challenge-week.js'); assert.match(js, /function startFor\(now\) \{ return midnight\(now \|\| new Date\(\)\); \}/); assert.match(js, /data-cwk="now"/); assert.match(js, /u\.daysS\[\(new Date\(ph\.start\.getTime\(\) \+ i \* DAY\)\.getDay\(\) \+ 6\) % 7\]/);
});
// 1 Dec 2026 (Emmanuel): one menu row (For You, Chat, Circle, Feed), + Post top right, no circle row in the feed.
test('one menu row: For You, Chat, Circle and Feed, with + Post top right (1 Dec 2026)', () => {
  const ui = R('community-rooms-ui.js');
  assert.match(ui, /\.concat\(\['room'\]\)/);
  assert.match(ui, /class="rm-tab" data-rm="feed" data-tr="list-mine"/);
  assert.match(ui, /class="rm-pf rm-post" data-r3f="post"/);
  assert.ok(ui.indexOf('rm-post') < ui.indexOf('rm-pf rm-menu-btn'), '+ sits before the profile button');
  assert.match(ui, /view==='rank'\?'room'/, 'Ranking lights up Circle');
  assert.doesNotMatch(R('index.html'), /id="fyFeed">' \+ fyToolsHTML\(\)/, 'no circle row inside the feed');
  const o = R('community-tab-order.js'); assert.match(o, /extra = dom\.filter\(id => !IDS\.includes\(id\)\)/, 'Feed stays last');
});
