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
  assert.match(h, /Play the game/); assert.doesNotMatch(h, /Play the ride|class="num">\+\d/);
  assert.match(i, /every 200 light you catch is 1 XP, up to 10 XP a game, 3 games a day/);
  assert.match(R('stream-ride.js'), /const xp = clamp\(Math\.round\(res\.score \/ 200\), 1, 10\);/, 'what the rules say is what the game pays');
  assert.match(i, /Whoever is #1 on the last day of a month wins that month/); assert.doesNotMatch(h + i, /prize|money|\u20ac/i);
});
test('a new best in the game takes points home: bounded, once a day, in the one ledger', () => {
  const SR = R('stream-ride.js'), pay = SR.slice(SR.indexOf('function payRide('), SR.indexOf('\n}', SR.indexOf('function payRide(')));
  assert.match(pay, /bd && \(bd\.isBest \|\| top3\) && !S\.ledger\.some\(e => e && e\.src === 'ride-best' && e\.day === day\)/, 'a best or a top-three score, once a day');
  assert.match(pay, /bd\.isBest \? clamp\(Math\.round\(\(res\.score - \(\+bd\.prev \|\| 0\)\) \/ 50\), 1, 30\) : 5,/, 'only the light you beat it by, at most 30');
  assert.match(pay, /'ride-best', 'ride-best:' \+ day,/, 'a stable event id: never paid twice');
  assert.match(SR, /res\.board = bestsAdd\(res, !!quit\); res\.pay = quit \? null : payRide\(res\);/, 'the best is known before the pay; a game left early pays nothing');
  assert.match(pay, /RB = W\.LowiRideBoard, all = RB && RB\.state \? RB\.state\(\)\.last : null, t3 = all \? all\.filter\(r => r && r\.rank <= 3\) : null;/, 'the top three everyone shares');
  assert.match(pay, /top3 = t3 \? \(t3\.length < 3 \|\| res\.score > Math\.min\.apply\(null, t3\.map\(r => \+r\.score \|\| 0\)\)\) : \(bd && bd\.rank >= 0 && bd\.rank < 3\);/, 'the phone\'s list only where the shared one is not to be had');
  assert.match(R('ride-board.js'), /state: \(\) => \(\{ off, last \}\)/);
  assert.match(board('en')._info(), /Beat your best or reach the game(&#39;|')s top three: up to 30 XP more, once a day/);
});
