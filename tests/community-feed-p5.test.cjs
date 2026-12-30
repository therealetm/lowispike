'use strict';
/* 12 Dec 2026 redesign Phase 5 (flag lowi.redesign.p5): Community is ONE feed of people (meals with their verdict pill, pets,
   life updates) with reactions and comments inline; the dock's pill turns public there ("Write to everyone"); your own avatar
   opens the profile sheet with "Make it yours"; the camera sheet's Share lands in this feed; Community is the start tab. */
const test = require('node:test'), assert = require('node:assert');
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const F = require('../community-feed.js');

const HOUR = 3600000;
const m = (id, ts, o) => Object.assign({ id, ts, uid: 'u' + id, by: 'P' + id, t: 'x' }, o || {});

test('threads: newest post first, its comments oldest first, nested replies fold into their root', () => {
  const msgs = [m('a', 1), m('b', 5), m('c', 2, { re: 'a' }), m('d', 3, { re: 'c' }), m('e', 6, { re: 'gone' })];
  const th = F.threads(msgs);
  assert.deepStrictEqual(th.map(x => x.post.id), ['e', 'b', 'a'], 'a reply to a missing post stands as its own post');
  assert.deepStrictEqual(th[2].comments.map(x => x.id), ['c', 'd']);
  const byId = new Map(msgs.map(x => [x.id, x]));
  assert.strictEqual(F.rootOf('d', byId), 'a');
  assert.strictEqual(F.rootOf('zz', byId), 'zz');
  const loop = new Map([['p', m('p', 1, { re: 'q' })], ['q', m('q', 1, { re: 'p' })]]);
  assert.ok(['p', 'q'].includes(F.rootOf('p', loop)), 'a reply loop never hangs');
});

test('reactions: counts per emoji, mine marked, empty ones dropped', () => {
  const rx = [{ message_id: 'a', emoji: '❤️', user_id: 'me' }, { message_id: 'a', emoji: '❤️', user_id: 'x' }, { message_id: 'a', emoji: '😋', user_id: 'x' }, { message_id: 'b', emoji: '❤️', user_id: 'me' }];
  assert.deepStrictEqual(F.rxOf('a', rx, 'me', ['❤️', '😋', '👏']), [{ key: '❤️', n: 2, mine: true }, { key: '😋', n: 1, mine: false }]);
});

test('time, verdict pill and journey in three languages', () => {
  const now = Date.parse('2026-12-12T12:00:00Z');
  assert.strictEqual(F.ago(now - 10000, now, 0), 'now');
  assert.strictEqual(F.ago(now - 12 * 60000, now, 0), '12 min');
  assert.strictEqual(F.ago(now - 3 * HOUR, now, 1), '3 Std.');
  assert.strictEqual(F.ago(now - 50 * HOUR, now, 2), '2 d');
  assert.strictEqual(F.verdict('low', 0), 'Insulin-friendly');
  assert.strictEqual(F.verdict('medium', 1), 'Nicht insulinfreundlich');
  assert.strictEqual(F.verdict('high', 2), 'No apto para la insulina');
  assert.strictEqual(F.journeyDays(0, now), 1);
  assert.strictEqual(F.journeyDays(now - 49 * HOUR, now), 3);
});

test('pets are their own kind of post; today people list the others who posted today', () => {
  assert.ok(F.isPet('\u{1F43E} Biscuit says hi'));
  assert.ok(F.isPet('Meet Biscuit \u{1F436}'));
  assert.ok(!F.isPet('Salmon and greens'));
  const now = Date.parse('2026-12-12T15:00:00');
  const ppl = F.todayPeople([m('1', now - HOUR, { uid: 'lena', by: 'Lena' }), m('2', now - 2 * HOUR, { uid: 'lena', by: 'Lena' }), m('3', now - 30 * HOUR, { uid: 'old' }), m('4', now - 60000, { uid: 'me' })], 'me', now);
  assert.deepStrictEqual(ppl, [{ uid: 'lena', by: 'Lena' }]);
});

test('all feed copy exists in English, German and Spanish', () => {
  const src = R('community-feed.js');
  const a = src.indexOf('const T = {'), b = src.indexOf('\n    };', a);
  const T = vm.runInNewContext('(' + src.slice(a + 10, b + 6).trim().replace(/;$/, '') + ')');
  const keys = Object.keys(T);
  assert.ok(keys.length > 30, 'the copy table was found');
  for (const k of keys) { assert.strictEqual(T[k].length, 3, k); T[k].forEach((s, i) => assert.ok(String(s).trim(), k + ' ' + i)); }
  assert.strictEqual(T.write[0], 'Write to everyone');
  assert.match(T.pub[0], /everyone/i, 'the public pill says who sees it');
  assert.strictEqual(T.first[0], 'Post your meal', 'the empty state is one button, never "the galaxy is quiet"');
  assert.doesNotMatch(src, /quiet/i);
  src.split('\n').filter(l => /'[^']*Misty[^']*'/.test(l.replace(/openMisty/g, ''))).forEach(l => assert.match(l, /withName/, 'her name goes through the name helper: ' + l.trim().slice(0, 80)));
});

test('wiring: loaded after community-me, behind p1 + p5, public pill, start tab, share from the camera', () => {
  const idx = R('index.html');
  const me = idx.indexOf('community-me.js'), feed = idx.indexOf('<script src="community-feed.js');
  assert.ok(me > 0 && feed > me, 'community-feed.js loads right after community-me.js');
  assert.ok(idx.includes('community-feed.css'));
  const src = R('community-feed.js');
  assert.match(src, /contains\('rd-p1'\)[^\n]*contains\('rd-p5'\)/, 'the whole feed sits behind the Phase 1 and Phase 5 flags');
  assert.match(src, /data-rda="skip"|'data-rda', 'skip'/, 'the feed is not mistaken for an overlay that needs a Back button');
  assert.match(src, /const START_KEY = 'lowi\.redesign\.start'/);
  assert.match(src, /=== 'community' \? 'community' : 'misty'/, '13 Dec 2026: Misty is the default start tab; "community" opts in');
  assert.match(src, /drafts\.pub|drafts\.priv/, 'private text never turns into a public post when switching tabs');
  const cam = R('cam-sheet.js');
  assert.match(cam, /LowiCommunityFeed[\s\S]{0,900}CF\.shareMeal\(\{ url: c\.url, file: c\.file, name: c\.name, lvl: c\.lvl, detail, single: c\.single \}\)/ /* 29 Dec 2026: the foods and numbers go along */, 'Share in the camera sheet posts into the feed');
  assert.match(R('recipe-book.js'), /window\.LowiBook = \{[^}]*\badd\b/, 'Save recipe goes into the cookbook');
  /* 12 Dec 2026 (lead): the camera sheet kept its own tag (?v=20261211-162804) that no release ever moved, so cached phones kept the
     old Share. It now carries the build id like every other file and moves with each release (scripts/bump-build.cjs). After a
     rebase onto a newer release, set both tags to the build id in <meta name="lowi-build">. */
  const build = (idx.match(/<meta name="lowi-build" content="(\d{8}-\d{6})">/) || [])[1];
  assert.ok(build, 'the page names its build');
  assert.ok(idx.includes('cam-sheet.css?v=' + build + '"') && idx.includes('cam-sheet.js?v=' + build + '"'), 'cam-sheet.css and cam-sheet.js carry the build id, so a release refreshes them on phones');
  assert.match(cam, /function aiT\(k\)[^\n]*B\.withName\(s\[k\]\)/, 'the camera sheet\'s photo-check lines ("<name> is looking…") go through the name helper');
});

test('the dock stays put on both tabs (one small marked block in redesign-p1.css)', () => {
  const css = R('redesign-p1.css');
  const a = css.indexOf('/* ===== rd-community block'), b = css.indexOf('/* ===== end rd-community block ===== */');
  assert.ok(a > 0 && b > a, 'the marked block exists');
  const blk = css.slice(a, b);
  /* 12 Dec 2026 (pins updated, main moved: the bar's field became redesign-p2.js's growing textarea with html.rd-typing). The dock
     shows in Community while its feed shows (cfd-on); typing hides the tab row through the bar's own html.rd-typing on both tabs (no
     second mechanism); once the keyboard is down the row is back, also with a draft, so a draft never locks you on one tab. */
  assert.match(blk, /html\.rd-p1\.rd-com\.cfd-on #rdDock\{display:block\}/, 'the same dock shows in Community');
  assert.match(blk, /\.rd-t\[aria-selected="true"\]\{background:/, 'the active tab sits in a soft pill');
  assert.match(R('redesign-p2.css'), /html\.rd-p2\.rd-typing #rdDock \.rd-tabs\{display:none\}/, 'typing hides the tab row, the pill rides on the keyboard (the bar\'s own state)');
  assert.match(blk, /html\.rd-p1\.rd-p2\.rd-typing:not\(\.rd-recing\) #rdDock:not\(:has\(\.rd-f \.rd-in:focus\)\) \.rd-tabs\{display:flex\}/, 'with the keyboard down the tab row is back, also with a draft');
  assert.doesNotMatch(blk, /\.rd-f input|\.cfd-typing/, 'no second typing mechanism');
  assert.ok(b - a < 2600, 'the block stays small');
  const fc = R('community-feed.css');
  assert.match(fc, /html\.rd-start-com #rdDock \.rd-t\[data-rd="foryou"\]\{order:-1\}/, 'Community is the first tab');
  assert.match(fc, /prefers-reduced-motion/);
});

test('Community runs the ONE shared bar (LowiTalkBar) in its public mode; Home gets the private bar back', () => {
  /* 12 Dec 2026 (lead): main moved under the feed: the bar is redesign-p1.js LowiTalkBar with modes, redesign-p2.js owns typing and
     recording. Community no longer traps the bar's submit or keeps its own field lookup; it sets the bar's 'public' mode. */
  const src = R('community-feed.js');
  assert.match(src, /contains\('rd-p1'\)[^\n]*contains\('rd-p2'\)[^\n]*contains\('rd-p5'\)/, 'it needs the bar\'s typing and recording states (redesign-p2.js)');
  assert.match(src, /setMode\('public', \{ placeholder: pubPh\(\), send: text => \{ post\(text\); \} \}\)/, 'public mode: its own placeholder; Enter and both arrows post into the feed');
  assert.match(src, /t\.setMode\('misty'\)/, 'on Home the bar talks to the companion again ("Talk to <her name>")');
  assert.doesNotMatch(src, /\.rd-bar input|addEventListener\('submit'/, 'no own field lookup and no submit trap');
  assert.match(src, /drafts\.priv = inp\.value; inp\.value = drafts\.pub;/, 'Home\'s private draft is put aside in Community');
  assert.match(src, /drafts\.pub = inp\.value; inp\.value = drafts\.priv;/, 'the public draft is put aside on Home and comes back');
  assert.match(src, /LowiMic\.listeningIn\(inp\)\) W\.LowiMic\.stop\(\)/, 'a dictation still running when you switch tabs stops');
  assert.match(src, /startViewTransition\(\(\) => \{ h\.go\(k\); \}\)/, 'Home <-> Community cross-fades while the dock stays put');
  assert.match(src, /prefers-reduced-motion: reduce/, 'with reduced motion the tab switches at once');
  const fc = R('community-feed.css');
  assert.match(fc, /\.rd-bar\[data-mode="public"\]/, 'the public look keys off the bar\'s own data-mode');
  assert.match(fc, /::view-transition-old\(root\)/);
  assert.match(fc, /html\.rd-p1\.rd-com #lpPraise\{display:none!important\}/, 'her lines never float over Community');
  assert.match(R('praise.js'), /classList\.contains\('rd-com'\)\) return;/, 'and they are dropped there, not queued for later');
});

test('profile sheet: level ring, stats, Edit / Share, Make it yours with the existing glow colours', () => {
  const src = R('community-feed.js');
  assert.match(src, /data-wh="aura"/, 'the dots use world-home\'s own aura picker');
  assert.match(src, /openMisty\('aura'\)/, '"All glows" opens the full picker');
  assert.match(src, /LowiR3[\s\S]{0,40}editHere/);
  assert.match(src, /data-r3="share"/);
  assert.match(src, /lowi:aura/, 'the sheet repaints when the colour changes');
  /* changed 13 Dec 2026 (Emmanuel: "My family already has the link ... It doesn't have to be in the app anymore"): Secret Santa left the ⋯ menu */
  assert.doesNotMatch(src, /SANTA_UNTIL|data-cfd="santa"|santa\//, 'no Secret Santa entry in the ⋯ menu');
});
