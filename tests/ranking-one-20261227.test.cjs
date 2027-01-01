'use strict';
/* 27 Dec 2026 (night). Emmanuel: "It's still very confusing. I think we need to remove weekly and monthly. Because this is all about
   all time ... whoever's in the highest spot in that month gets the win ... And it still has the sun bean and then the XP points.
   That's very confusing." and "what does play a ride mean? It just says one plus ... That doesn't make sense."
   The Ranking is ONE board (all time) with ONE kind of points (XP). The board is drawn here from the real file. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const RK = R('ranking.js'), CSS = R('ranking.css');
function board(lang) {
  const NOW = Date.UTC(2026, 11, 27, 12);
  class FixedDate extends Date { constructor(...a) { if (a.length) super(...a); else super(NOW); } static now() { return NOW; } }
  const store = { 'lowispike.lang': lang }, ls = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
  const win = { localStorage: ls, addEventListener() {}, LANG: lang };
  win.window = win;
  const ctx = { window: win, document: { getElementById: () => null, documentElement: { lang } }, localStorage: ls, setTimeout: () => 0, setInterval: () => 0, console, Date: FixedDate, module: {} };
  for (const f of ['care-board-core.js', 'ranking-core.js', 'ranking.js']) vm.runInNewContext(R(f), ctx);
  return win.LowiRanking;
}
test('one board: no Week | Month | All time switch, and it cannot be switched', () => {
  assert.match(RK, /const ONE = true;\n    let per = ONE \? 'all' : 'w'/);
  const rk = board('en'), h = rk._html();
  assert.doesNotMatch(h, /rk-segb|role="tablist"/, 'no switch on the board');
  assert.equal(rk.period(), 'all'); rk.setPeriod('w'); assert.equal(rk.period(), 'all', 'a link that names the week still opens the one board');
  assert.match(RK, /function segHTML\(\) \{\n        if \(ONE\) return '';/, 'none in the comparison either');
});
test('one kind of points: no sunbeam on the board or in its rules, in any language', () => {
  for (const lg of ['en', 'de', 'es']) { const rk = board(lg); assert.doesNotMatch(rk._html() + rk._info(), /\u2600|rk-sun|sunbeam|Sonnenstrahl|rayos? de sol/i, lg); }
});
test('the line says who wins: number one on the month\'s last day', () => {
  assert.match(board('en')._html(), /<div class="rk-top rk-one"><p class="rk-win">#1 on [^<]*31[^<]* wins the month<\/p>/);
  assert.match(board('de')._html(), /Platz 1 am [^<]*31[^<]* gewinnt den Monat/); assert.match(board('es')._html(), /El n\.º 1 el [^<]*31[^<]* gana el mes/);
  assert.match(board('en')._html(), /5 days left/, 'days to the end of the month');
  assert.match(CSS, /\.rm-rank \.rk-top\.rk-one \.rk-win\{/);
});
test('the game is called the game, with no "+1", and the rules give its real rate', () => {
  const rk = board('en'), h = rk._html(), i = rk._info();
  /* 27 Dec 2026, later the same night (Emmanuel: "you should clearly see how many points you got"; a player's screenshot of
     the box with no amounts): the box now says the real amount at every row ("+2 to 20"; since 1 Jan 2027 "+20 to 60"), read from the code's own numbers. What
     must never come back is the bare "+1" that explained nothing. */
  assert.match(h, /Play the game/); assert.doesNotMatch(h, /Play the ride|class="num">\+1</);
  assert.match(h, /<b class="num">\+20 to 60<\/b>/, 'the game row says what a game gives');
  assert.match(i, /20 XP for every game you finish, plus 1 XP for every 100 light, up to 60\. Play as often as you like/); assert.match(i, /head, eyes or hand: XP counts twice\. On the treadmill: three times/);
  /* 29 Dec 2026 (the owner: "if you have 100%, you should be getting ... 500 points ... depending on your percentage, you get the percentage of that 500"): a food photo pays its percent. Before: "Your first picture of the day in the Community: 500 XP. One picture a day counts", "Post a picture" */
  assert.match(i, /Post your food in the Community: 100 % gives 500 XP, 50 % gives 250 XP\. Your best photo of the day counts/ /* 27 Dec 2026 (night): 'the most you can get every day' was read as a 500 XP daily limit */); assert.ok(h.indexOf('Post your food') > 0 && h.indexOf('Post your food') < h.indexOf('Finish a workout'), 'the picture comes first in the box' /* 27 Dec 2026: "Move" is "Finish a workout" */);
  assert.match(R('stream-ride.js'), /const xp = clamp\(20 \+ Math\.round\(res\.score \/ 100\), 20, 60\) \* way;/, 'what the rules say is what the game pays');
  assert.match(i, /Whoever is #1 on the last day of a month wins that month/); assert.doesNotMatch(h + i, /prize|money|\u20ac/i);
});
test('a new best or a top-three score in the game takes points home, bounded, in the one ledger; a picture in the Community pays the most', () => {
  const SR = R('stream-ride.js'), pay = SR.slice(SR.indexOf('function payRide('), SR.indexOf('\n}', SR.indexOf('function payRide(')));
  assert.match(pay, /if \(bd && \(bd\.isBest \|\| top3\)\)\n/, 'a best or a top-three score, each time (the owner: no cap)');
  assert.match(pay, /bd\.isBest \? clamp\(Math\.round\(\(res\.score - \(\+bd\.prev \|\| 0\)\) \/ 25\), 2, 100\) : 10,/, 'only the light you beat it by, at most 100');
  assert.match(pay, /'ride-best', 'ride-best:' \+ day \+ ':' \+ \(n \+ 1\),/, 'a stable event id: never paid twice');
  assert.match(SR, /res\.board = bestsAdd\(res, !!quit\); res\.pay = quit \? null : payRide\(res\);/, 'the best is known before the pay; a game left early pays nothing');
  assert.match(pay, /RB = W\.LowiRideBoard, all = RB && RB\.state \? RB\.state\(\)\.last : null, t3 = all \? all\.filter\(r => r && r\.rank <= 3\) : null;/, 'the top three everyone shares');
  assert.match(pay, /top3 = t3 \? \(t3\.length < 3 \|\| res\.score > Math\.min\.apply\(null, t3\.map\(r => \+r\.score \|\| 0\)\)\) : \(bd && bd\.rank >= 0 && bd\.rank < 3\);/, 'the phone\'s list only where the shared one is not to be had');
  assert.match(R('ride-board.js'), /state: \(\) => \(\{ off, last \}\)/);
  assert.match(board('en')._info(), /Beat your best in the game: up to 100 XP more\. Reach its top three: 10 XP more/);
  const CC = R('community-chat.js');
  /* 27 Dec 2026 (XP made visible): the 500 has a name (PHOTO_XP) that the Ranking's box reads, so the board cannot say another number */
  assert.match(CC, /\nconst PHOTO_XP=500;\n/); /* 29 Dec 2026: 500 is the most, the rule and the event ids are food-points-core.js. Before: awardWith(PHOTO_XP, …, 'community-photo:'+day) */
  assert.match(CC, /return \+V\.awardWith\(x\.amt,[^\n]*F\.SRC,x\.eventId,/, 'paid by the one rule, with its event id'); assert.equal(require('../food-points-core.js').MAX, 500);
  /* 28 Dec 2026: the outbox says when it is out, also when that took a few tries */
  assert.match(CC, /store\.tag\(pin\.id,\{pay:sel\?false:pinPay\(pin\)\}\);await store\.submitPhoto\(name,body,pin\.id,ds\.draft\.reply\|\|null,md\);/); assert.match(CC, /delivered:m=>\{[^\n]*if\(m\.pay\)payPhoto\(m\.pay\);\}/, 'only after the picture is really sent, in the room everyone reads, never to a bot');
});
test('only what the app can see pays XP: water, fasting and the food goal pay nothing, and the board does not name them', () => {
  const H = R('index.html');
  assert.match(H, /function award\(amt, label, el, src, eventId\)\{\n  if \(src && \(\{water:1, r3a_fast:1, f2_break:1, "fast-edit":1, "macro-goal":1, "rhythm-goal":1\}\)\[src\] === 1\) return 0;/, 'stopped at the one place XP is paid');
  for (const lg of ['en', 'de', 'es']) { const rk = board(lg), h = rk._html() + rk._info(); assert.doesNotMatch(h, /Drink water|Wasser trinken|Beber agua|Fasting|Fasten|Ayuno|Food goal|Essensziel|Meta de comida/, lg); }
  const h = board('en')._html();
  for (const w of ['Post your food', 'Play the game', 'Photograph your food', 'Scan in the shop', 'Finish a workout' /* 27 Dec 2026: it was "Move", which read as if moving gave nothing */]) assert.ok(h.includes(w), w);
});
test('there is no daily limit on XP, and no sentence on the board can be read as one', () => {
  for (const lg of ['en', 'de', 'es']) { const h = board(lg)._info();
    assert.doesNotMatch(h, /the most you can get every day|mehr gibt es an keinem Tag|lo m\u00e1ximo de cada d\u00eda/, lg + ': the sentence that read as a 500 XP limit is gone');
    assert.match(h, /There is no limit on XP a day|Es gibt kein Tageslimit f\u00fcr XP|No hay l\u00edmite de XP al d\u00eda/, lg + ': said in words'); }
  const A = R('index.html'), a = A.slice(A.indexOf('function award(amt, label, el, src, eventId){'), A.indexOf('function award(amt, label, el, src, eventId){') + 1800);
  assert.doesNotMatch(a, /perDay|dayCap|today\(\)\)\.reduce/, 'the one place XP is paid has no day limit of its own');
});
