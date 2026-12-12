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
  assert.match(src, /=== 'misty' \? 'misty' : 'community'/, 'Community is the default start tab; "misty" opts out');
  assert.match(src, /drafts\.pub|drafts\.priv/, 'private text never turns into a public post when switching tabs');
  const cam = R('cam-sheet.js');
  assert.match(cam, /LowiCommunityFeed[\s\S]{0,120}CF\.shareMeal\(\{ url: c\.url, file: c\.file, name: c\.name, lvl: c\.lvl \}\)/, 'Share in the camera sheet posts into the feed');
  assert.match(R('recipe-book.js'), /window\.LowiBook = \{[^}]*\badd\b/, 'Save recipe goes into the cookbook');
});

test('the dock stays put on both tabs (one small marked block in redesign-p1.css)', () => {
  const css = R('redesign-p1.css');
  const a = css.indexOf('/* ===== rd-community block'), b = css.indexOf('/* ===== end rd-community block ===== */');
  assert.ok(a > 0 && b > a, 'the marked block exists');
  const blk = css.slice(a, b);
  assert.match(blk, /html\.rd-p1\.rd-com #rdDock\{display:block\}/, 'the same dock shows in Community');
  assert.match(blk, /\.rd-t\[aria-selected="true"\]\{background:/, 'the active tab sits in a soft pill');
  assert.match(blk, /:has\(\.rd-f input:focus\) \.rd-tabs\{display:none\}/, 'typing hides the tab row, the pill rides on the keyboard');
  assert.ok(b - a < 2600, 'the block stays small');
  const fc = R('community-feed.css');
  assert.match(fc, /html\.rd-start-com #rdDock \.rd-t\[data-rd="foryou"\]\{order:-1\}/, 'Community is the first tab');
  assert.match(fc, /prefers-reduced-motion/);
});

test('profile sheet: level ring, stats, Edit / Share, Make it yours with the existing glow colours', () => {
  const src = R('community-feed.js');
  assert.match(src, /data-wh="aura"/, 'the dots use world-home\'s own aura picker');
  assert.match(src, /openMisty\('aura'\)/, '"All glows" opens the full picker');
  assert.match(src, /LowiR3[\s\S]{0,40}editHere/);
  assert.match(src, /data-r3="share"/);
  assert.match(src, /lowi:aura/, 'the sheet repaints when the colour changes');
  assert.match(src, /SANTA_UNTIL = Date\.parse\('2027-01-07/, 'the Secret Santa stays reachable from the ⋯ menu until 7 Jan 2027');
});
