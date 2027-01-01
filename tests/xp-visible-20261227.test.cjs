'use strict';
/* 27 Dec 2026. Emmanuel: "The 8-year-old is so confused, and it's right, because what is moving? How many points do you even get? I
   think it should be clear. Like, you should clearly see how many points you got. Constantly, you know? It should be somewhere, else
   it feels like you're not getting any points ... not just in total, but how many you just added ... and at what time".
   And two reports: moving seemed to give no points, and a 12-minute workout gave nothing.
   What is checked here, from the real files:
   1. the box on the Ranking says how much each thing gives, and its numbers are the code's own;
   2. the line under my row says what I just got, with the time and today's sum, and follows new XP live;
   3. Your XP lists every entry in plain words, by day, newest first, and closes in one step;
   4. a workout pays 50 + 1 a minute up to 30 minutes (double when the camera counted), its done screen always says the XP or why
      there is none, and the time a phone slept counts up to the end of the plan (the 12 minutes);
   5. the comparison is XP and Level only; a toast is in front of the rooms; nothing reads as a daily limit on XP.
   Fixture people only. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const RK = R('ranking.js'), RC = R('ranking-core.js'), CSS = R('ranking.css'), IX = R('index.html'), CC = R('community-chat.js'), SR = R('stream-ride.js');
const MF = require('../move-finish-core.js'), GC = require('../grocery-hunt-core.js'), KC = require('../ranking-core.js');
const NOW = new Date(2026, 11, 27, 21, 24, 0).getTime();
const at = (d, h, m, s) => new Date(2026, 11, d, h, m, s || 0).getTime();
const E = (d, h, m, src, amt, label, eventId, extra) => Object.assign({ ts: at(d, h, m), day: '2026-12-' + d, amt, label, src }, eventId ? { eventId } : {}, extra || {});
/* Sam's ledger: things from today, yesterday and earlier, with old entries for things that pay nothing any more */
const LEDGER = [
  E(18, 10, 2, 'scan:pathfinder', 100, 'Pathfinder', 'pathfinder:4001'),
  E(18, 19, 30, 'move:session', 200, 'Move session \u00b7 10 min', 'move:s0'),
  E(24, 8, 15, 'water', 2, 'Water logged', 'herb-care:2026-12-24:water:w1'),
  E(24, 12, 30, 'r3a_fast', 20, 'Fast \u00b7 14 h', 'fast:1'),
  E(24, 18, 5, 'macro-goal', 10, 'Protein goal reached', 'macro:p:1'),
  E(26, 9, 20, 'community-photo', 500, 'Picture in the Community', 'community-photo:2026-12-26'),
  E(26, 16, 45, 'ride', 9, 'Light ride \u00b7 900', 'ride:2026-12-26:1'),
  E(27, 8, 5, 'community-photo', 500, 'Picture in the Community', 'community-photo:2026-12-27'),
  E(27, 12, 40, 'ride', 14, 'Light ride \u00b7 1400', 'ride:2026-12-27:1'),
  E(27, 12, 40, 'ride-best', 22, 'New best \u00b7 1400', 'ride-best:2026-12-27:1'),
  E(27, 17, 10, 'grocery', 5, 'Shop find \u00b7 Lentils', 'grocery:2026-12-27:hint:s1:bc2'),
  E(27, 19, 2, 'move:session', 62, 'Workout \u00b7 12 min', 'move:s9', { min: 12, cam: 0 }),
  E(27, 21, 20, 'meal:spirit', 15, 'Meal logged', 'meal:m3'),
  Object.assign(E(27, 21, 20, '', 30, 'Tell LOWiSPIKE what you ate'), { ts: at(27, 21, 20, 1) })
];
const STATE = () => ({ xp: 2726, ledger: LEDGER.map(e => Object.assign({}, e)), logs: [{ eventId: 'meal:m3', photo: 'x', via: 'spirit' }] });
function board(lang, S, more) {
  class FixedDate extends Date { constructor(...a) { if (a.length) super(...a); else super(NOW); } static now() { return NOW; } }
  const store = { 'lowispike.lang': lang }, ls = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
  const heard = {};
  const win = Object.assign({ localStorage: ls, addEventListener(n, f) { (heard[n] = heard[n] || []).push(f); }, LANG: lang }, more || {});
  win.window = win; if (S) win.LowiR2 = { S: () => S };
  const ctx = { window: win, document: { getElementById: () => null, documentElement: { lang } }, localStorage: ls, setTimeout: () => 0, setInterval: () => 0, console, Date: FixedDate, module: {} };
  for (const f of ['care-board-core.js', 'ranking-core.js', 'ranking.js']) vm.runInNewContext(R(f), ctx);
  win.LowiRanking._heard = heard;
  return win.LowiRanking;
}
const text = h => String(h).replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, '|').replace(/\|+/g, ' | ').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const LIMIT = /daily limit|limit of|per day limit|the most you can|Tageslimit|Tagesgrenze|h\u00f6chstens|mehr gibt es|l\u00edmite diario|l\u00edmite de|lo m\u00e1ximo|m\u00e1ximo al d\u00eda/i;

/* ---------- 1. the box says how much ---------- */
test('the box lists five things, each with its XP: picture, game, food, shop, workout, in EN/DE/ES', () => {
  const want = {
    /* 29 Dec 2026 (the owner: "if you have 100%, you should be getting ... 500 points ... depending on your percentage, you get the percentage of that 500"). Before: 'Post a picture' +500 */
    en: [['Post your food', 'up to 500'], ['Play the game', '+20 to 60'], ['Photograph your food', '+15'], ['Scan in the shop', '+3 to 12'], ['Finish a workout', '+53 to 80']],
    de: [['Dein Essen posten', 'bis 500'], ['Das Spiel spielen', '+20 bis 60'], ['Dein Essen fotografieren', '+15'], ['Im Laden scannen', '+3 bis 12'], ['Ein Training schaffen', '+53 bis 80']],
    es: [['Publicar tu comida', 'hasta 500'], ['Jugar al juego', '+20 a 60'], ['Fotografiar tu comida', '+15'], ['Escanear en la tienda', '+3 a 12'], ['Terminar un entreno', '+53 a 80']]
  };
  for (const lg of ['en', 'de', 'es']) {
    const h = board(lg)._box(), rows = h.split('<span class="rk-gx-i">').slice(1);
    assert.equal(rows.length, 5, lg + ': five rows');
    rows.forEach((r, i) => {
      assert.match(r, /^<svg|^<i class="rk-fb/, lg + ' row ' + i + ' starts with its symbol');
      assert.ok(r.includes('<b>' + want[lg][i][0] + '</b>'), lg + ': ' + want[lg][i][0] + ' in ' + text(r));
      assert.ok(r.includes('<span class="rk-gx-a"><b class="num">' + want[lg][i][1] + '</b>'), lg + ': ' + want[lg][i][1] + ' in ' + text(r));
      assert.match(r, /<small>[^<]+<\/small>/, 'a few grey words');
    });
    assert.doesNotMatch(text(h), LIMIT, lg + ': nothing in the box reads as a limit on XP');
  }
  assert.doesNotMatch(text(board('en')._box()), /\bMove\b/, '"Move" is "Finish a workout"');
  assert.doesNotMatch(text(board('de')._box()), /\| Bewegen \||Beweg dich/); assert.doesNotMatch(text(board('es')._box()), /\| Moverte \||Mu\u00e9vete/);
});
test('the grey words say which ones count, never a cap on XP: "100 % = 500 XP", "every game", "8 a day count"', () => {
  const t = text(board('en')._box());
  for (const w of ['100 % = 500 XP' /* 29 Dec 2026, before: one a day counts */, 'every game', '8 a day count', 'every find', '3 a day count']) assert.ok(t.includes(w), w + ' in ' + t);
  assert.ok(text(board('de')._box()).includes('8 am Tag z\u00e4hlen')); assert.ok(text(board('es')._box()).includes('cuentan 8 al d\u00eda'));
});
test('the box cannot drift: every number is the code\'s own', () => {
  /* the literals the box falls back to (no module loaded, as in this file) are the ones the code pays with */
  const n = board('en')._nums();
  assert.equal(n.pic, +/\nconst PHOTO_XP=(\d+);\n/.exec(CC)[1], 'the picture');
  assert.equal(n.pic, require('../food-points-core.js').MAX, 'and the rule pays at most that'); assert.match(CC, /W\.LowiCommunity\.PHOTO_XP=PHOTO_XP;/);
  const meal = /MEAL_CAP:(\d+), MEAL_XP:(\d+),/.exec(IX);
  assert.equal(n.food, +meal[2]); assert.equal(n.foodDay, +meal[1]);
  assert.match(IX, /mealXp\(data\)\{return this\.mealWhy\(data\)\?0:this\.mealOne\(data\)\?LowiFoodPoints\.ONE_LOG:this\.MEAL_XP;\}/, 'the 15 a meal pays is that number (30 Dec 2026: one ingredient alone pays like a shop photo)');
  const paid = [...IX.matchAll(/n<this\.MEAL_CAP\?(?:one\?award\(LowiFoodPoints\.ONE_LOG,"One food logged",null,"meal:spirit",id\):)?award\((\d+),"Meal logged",null,"meal:(spirit|plan)"/g)]; /* 30 Dec 2026: one ingredient alone pays ONE_LOG in front of it */
  assert.equal(paid.length, 2); paid.forEach(m => assert.equal(+m[1], +meal[2], 'the ' + m[2] + ' meal award pays the number the box shows'));
  assert.equal(n.workLo, MF.range().min); assert.equal(n.workHi, MF.range().max); assert.equal(n.workDay, MF.PER_DAY);
  assert.equal(n.workBase, MF.BASE); assert.equal(n.workPer, MF.PER_MIN); assert.equal(n.workFrom, MF.MIN_MIN); assert.equal(n.workTo, MF.MAX_MIN);
  const finds = [GC.XP.hintBarcode, GC.XP.hintPhoto, GC.XP.ownBarcode, GC.XP.ownPhoto, GC.XP.find];
  assert.equal(n.shopLo, Math.min(...finds)); assert.equal(n.shopHi, Math.max(...finds)); assert.equal(n.shopDay, GC.XP_DAY_CAP);
  assert.equal(n.firstAdd, +/const PF_XP = (\d+), PF_DAY = \d+; window\.LowiPathfinder = \{XP:PF_XP, DAY:PF_DAY\};/.exec(IX)[1]);
  const RX = board('en').RIDE_XP;
  assert.match(SR, new RegExp('const xp = clamp\\(' + RX.lo + ' \\+ Math\\.round\\(res\\.score / ' + RX.per + '\\), ' + RX.lo + ', ' + RX.hi + '\\) \\* way;'), 'the game: what the box says is what it pays');
  assert.match(SR, new RegExp('clamp\\(Math\\.round\\(\\(res\\.score - \\(\\+bd\\.prev \\|\\| 0\\)\\) / 25\\), 2, ' + RX.best + '\\) : ' + RX.top + ','), 'a new best and the top three');
  assert.equal(n.gameLo, RX.lo); assert.equal(n.gameHi, RX.hi);
  /* and with the modules there, the box follows THEM, not its own copy */
  const b = board('en', null, { LowiCommunity: { PHOTO_XP: 700 }, LowiMoveFinishCore: Object.assign({}, MF, { range: () => ({ min: 11, max: 22 }), PER_DAY: 2 }), LowiGroceryCore: { XP: { hintBarcode: 9, hintPhoto: 4, ownBarcode: 4, ownPhoto: 4, find: 4 }, XP_DAY_CAP: 30 }, LowiVitalsBridge: { MEAL_XP: 7, MEAL_CAP: 5, mealFirstXp: () => 12 }, LowiPathfinder: { XP: 40 } });
  const t = text(b._box());
  for (const w of ['up to 700', '100 % = 700 XP', '+7 ', '5 a day count', '+4 to 9', '+11 to 22', '2 a day count']) assert.ok(t.includes(w), w + ' in ' + t);
  /* the one sentence with a written number (the owner's own wording, pinned in ranking-one-20261227.test.cjs) is held to the code here */
  assert.match(text(board('en')._info()), new RegExp('Post your food in the Community: 100 % gives ' + n.pic + ' XP, 50 % gives ' + n.pic / 2 + ' XP'), 'How it works says the picture\'s real number');
  assert.match(text(board('de')._info()), new RegExp('Poste dein Essen in der Community: 100 % geben ' + n.pic + ' XP')); assert.match(text(board('es')._info()), new RegExp('Publica tu comida en la comunidad: 100 % da ' + n.pic + ' XP'));
});
test('How it works says the same numbers as the box, and repeats the box first', () => {
  for (const lg of ['en', 'de', 'es']) {
    const rk = board(lg), i = rk._info();
    assert.ok(i.includes('<li class="rk-inf-gx"><b class="rk-inf-gt">'), lg + ': the box is the first thing in the rules');
    assert.equal(i.split('<span class="rk-gx-i">').length - 1, 5, lg);
    assert.doesNotMatch(text(i).replace(/There is no limit on XP a day|Es gibt kein Tageslimit f\u00fcr XP|No hay l\u00edmite de XP al d\u00eda/, ''), LIMIT, lg);
  }
  const t = text(board('en')._info());
  assert.match(t, /Your food: 15 XP a meal for the first 8 different meals each day\. The first good meal of the day gives 30 XP more/);
  assert.match(t, /In the shop: 3 to 12 XP for every find, up to 60 XP from finds each day\. The first to add a new product gets 100 XP/);
  assert.match(t, /A workout: 50 XP for finishing and 1 XP for every minute, up to 30 minutes\. It counts from 3 minutes of moving, for the first 3 workouts each day/);
  assert.match(t, /When the camera counts your moves, the workout gives double/);
  assert.match(t, /Your best photo of the day counts/); assert.match(t, /Pictures without food and AI pictures give no XP/); assert.match(t, /There is no limit on XP a day/);
  assert.match(IX, /mealFirstXp\(\)\{/, 'the 30 of the first meal is read from the quest that pays it');
});
test('the box fits: one column on a phone, closer rows on a short screen (the amounts stay), gone on the shortest (the chip carries its words)', () => {
  assert.match(CSS, /\.rk-gx\{display:grid;grid-template-columns:minmax\(0,1fr\);/); assert.match(CSS, /@media \(min-width:700px\)\{\.rk-gx\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)\}\.rk-gx-w small\{flex:0 0 100%;height:auto;white-space:normal\}\}/);
  assert.match(CSS, /\.rk-gx-w\{[^}]*display:flex;flex-wrap:wrap;[^}]*overflow:hidden\}/); assert.match(CSS, /\.rk-gx-w small\{flex:none;height:0;overflow:visible;white-space:nowrap;/, 'the grey words show beside the name only when they fit whole: never broken in the middle, and the box never grows');
  assert.match(CSS, /\.rk-inf-gx \.rk-gx-w small\{flex:0 0 100%;height:auto;white-space:normal;/, 'How it works has them all, under each name');
  assert.match(CSS, /\.rk-gx-w\{flex:1 1 auto;min-width:0;overflow-wrap:anywhere;/, 'a name that is too long wraps; it is never cut');
  assert.match(CSS, /\.rk-gx-a\{flex:none;[^}]*white-space:nowrap\}/, 'the amount is never broken or squeezed');
  assert.match(CSS, /@media \(max-height:780px\)\{[^\n]*\.rm-rank \.rk-getx \.rk-gx-i\{min-height:22px;padding:0\}\.rm-rank \.rk-getx \.rk-gx-w small\{display:none\}\}/, 'a shorter screen: closer rows, no grey words');
  assert.doesNotMatch(CSS.slice(CSS.indexOf('@media (max-height:780px){.rm-rank .rk-getx')).split('\n')[0], /rk-gx-a|rk-get-g\{display:none/, 'the amounts are never hidden there');
  assert.match(CSS, /@media \(max-height:640px\)\{\.rm-rank \.rk-getx\{display:none\}\.rm-rank \.rk-how-x\{display:inline\}\.rm-rank \.rk-how-x\+\.rk-how-t\{display:none\}\}/);
  const h = board('de')._html();
  assert.match(h, /<span class="rk-how-x">Daf\u00fcr gibt es XP<\/span><span class="rk-how-t">So funktioniert es<\/span>/, 'the chip holds both; the screen height picks one');
  assert.match(h, /<button type="button" class="rk-get rk-getx" data-rk="info"/, 'the box is the door to How it works');
});

/* ---------- 2. what you just got ---------- */
test('under my row, as part of it: what I just got, when, and today\'s sum', () => {
  const rk = board('en', STATE()), h = rk._html(), l = rk._last();
  assert.match(h, /<div class="rk-mine"><button type="button" class="rk-me[^"]*" data-rk="ladder"[\s\S]*?<\/button><button type="button" class="rk-last" data-rk="xp"[\s\S]*?<\/button><\/div><button type="button" class="rk-get rk-getx"/, 'one card: my row, then the line; the box comes after');
  assert.match(l, /<span class="rk-last-a"><b class="num">\+45 XP<\/b> <span>Photographed your food<\/span><\/span>/, 'the meal and what it brought with it in the same second (15 + 30)');
  assert.match(l, /<span class="rk-last-b"><time class="num">9:20\u202f?\s?PM<\/time><span class="rk-last-t"><small>Today<\/small><b class="num">\+648<\/b>/);
  assert.match(l, /aria-haspopup="dialog" aria-label="Your XP: \+45 XP, Photographed your food, 9:20\u202f?\s?PM\. Today \+648 XP"/);
  assert.match(board('de', STATE())._last(), /<b class="num">\+45 XP<\/b> <span>Dein Essen fotografiert<\/span>[\s\S]*<time class="num">21:20<\/time>[\s\S]*<small>Heute<\/small><b class="num">\+648<\/b>/);
  assert.match(board('es', STATE())._last(), /<span>Fotografiaste tu comida<\/span>[\s\S]*<small>Hoy<\/small>/);
  for (const lg of ['en', 'de', 'es']) assert.doesNotMatch(text(board(lg, STATE())._last()), LIMIT, lg);
});
test('nothing yet today: it says so and what to do; a brand-new person gets the same line', () => {
  const quiet = STATE(); quiet.ledger = quiet.ledger.filter(e => e.day !== '2026-12-27');
  for (const S of [quiet, { xp: 0, ledger: [] }, null]) {
    const l = board('en', S)._last();
    assert.match(l, /class="rk-last none"/); assert.match(l, /<b>No XP yet today<\/b>/); assert.match(l, /<span>Post your food: up to 500 XP<\/span>/);
  }
  assert.match(board('de', { xp: 0, ledger: [] })._last(), /Heute noch keine XP[\s\S]*Poste dein Essen: bis 500 XP/);
  assert.match(board('es', { xp: 0, ledger: [] })._last(), /Hoy a\u00fan sin XP[\s\S]*Publica tu comida: hasta 500 XP/);
});
test('the line and an open Your XP sheet follow new XP live, through the event the app already fires', () => {
  assert.match(IX, /window\.dispatchEvent\(new CustomEvent\("lowi:reward", \{detail:\{entry/, 'award() fires lowi:reward');
  const rk = board('en', STATE());
  assert.ok(rk._heard['lowi:reward'] && rk._heard['lowi:reward'].length === 1, 'one listener, not one per render');
  assert.ok(rk._heard['lowi:state'] && rk._heard['lowi:state'].length >= 1, 'an award taken back is followed too');
  assert.match(RK, /W\.addEventListener\('lowi:reward', onXp\);/);
  const S = STATE(), live = board('en', S);
  S.ledger.push({ ts: NOW - 1000, day: '2026-12-27', amt: 5, label: 'Shop find \u00b7 Beans', src: 'grocery', eventId: 'grocery:2026-12-27:hint:s1:bc9' });
  assert.match(live._last(), /<b class="num">\+5 XP<\/b> <span>Scanned in the shop<\/span>[\s\S]*<b class="num">\+653<\/b>/, 'the next draw shows the new entry and the new sum');
});
test('what counts as "just got": the newest entry and what came with it in the same moment; today\'s sum is the local day', () => {
  const L = [{ ts: at(27, 9, 0), amt: 500, src: 'community-photo' }, { ts: at(27, 19, 2, 0), amt: 62, src: 'move:session' }, { ts: at(27, 19, 2, 1), amt: 15, src: 'move:meal' }, { ts: at(27, 19, 2, 3), amt: 10, src: 'sun-full' }];
  const last = KC.xpLast(L);
  assert.equal(last.amt, 87); assert.equal(last.n, 3); assert.equal(last.e.src, 'move:session', 'named after the thing that was done, not the bonus that followed');
  assert.equal(KC.xpLast([]), null); assert.equal(KC.xpLast(null), null);
  assert.equal(KC.xpToday(L, NOW), 587); assert.equal(KC.xpToday(L, at(28, 0, 5)), 0, 'a new day starts at nothing');
  assert.equal(KC.xpLast([{ ts: 1, amt: 0, src: 'x' }, { ts: 2, amt: -5, src: 'y' }]), null, 'entries that paid nothing are not "got"');
  assert.ok(KC.XP_BURST_MS >= 2000 && KC.XP_BURST_MS <= 6000);
});

/* ---------- 3. Your XP ---------- */
test('Your XP: today\'s sum on top, every entry by day, newest first, each with time, plain words and +amount', () => {
  const x = board('en', STATE())._xp(), t = text(x);
  assert.match(RK, /el\.innerHTML = '<div class="rk-lad rk-xps" role="dialog" aria-modal="true" aria-label="' \+ esc\(tr\('xpT'\)\) \+ '">' \+ xpHTML\(\) \+ '<\/div>';/, 'a sheet in the board\'s own style');
  assert.match(x, /<h3 class="rk-cmp-t">Your XP<\/h3><p class="rk-xps-sum"><span>Today<\/span> <b class="num">\+648<\/b>/);
  assert.match(x, /<button type="button" class="rk-lad-x" data-xp="close" aria-label="Close">/);
  const heads = [...x.matchAll(/<h4><span>([^<]+)<\/span><b class="num">\+([\d,.]+) XP<\/b><\/h4>/g)].map(m => m[1] + ' ' + m[2]);
  assert.deepEqual(heads, ['Today 648', 'Yesterday 509', 'Thursday, Dec 24 32', 'Friday, Dec 18 300']);
  const today = x.slice(x.indexOf('<h4><span>Today'), x.indexOf('<h4><span>Yesterday'));
  const rows = [...today.matchAll(/<li><time class="num">([^<]+)<\/time><span>([^<]+)<\/span><b class="num">\+(\d+)<\/b><\/li>/g)].map(m => m[2] + ' ' + m[3]);
  assert.deepEqual(rows, ['First good meal of the day 30', 'Photographed your food 15', 'Finished a workout \u00b7 12 min 62', 'Scanned in the shop 5', 'New best in the game 22', 'Played the game 14', 'Posted a picture 500']);
  assert.match(t, /Finished a workout \u00b7 10 min \| \+200/, 'an old workout keeps what it paid then and its minutes (read from its old label)');
  assert.doesNotMatch(t, LIMIT);
});
test('plain words in EN/DE/ES for every kind, never an internal name; removed things keep showing as what they were', () => {
  const kinds = ['pic', 'game', 'best', 'foodphoto', 'foodscan', 'food', 'meal1', 'shop', 'firstadd', 'workout', 'workoutcam', 'aftermeal', 'walk', 'steps', 'water', 'fast', 'goal', 'sunfull', 'streak', 'discover', 'care', 'post', 'aftercheck', 'birthday', 'quest', 'swap', 'tap', 'checkin', 'glow', 'craving', 'other'];
  for (const k of kinds) { const m = new RegExp("\\n        xw_" + k + ": \\['([^']+)', '([^']+)', '([^']+)'\\],").exec(RK); assert.ok(m, 'words for ' + k); assert.ok(m[1] && m[2] && m[3]); }
  const src = [['community-photo', 'pic'], ['ride', 'game'], ['ride-best', 'best'], ['grocery', 'shop'], ['scan:pathfinder', 'firstadd'], ['move:session', 'workout'], ['move:meal', 'aftermeal'], ['move:steps', 'steps'], ['move:est', 'steps'], ['meal:spirit', 'food'], ['meal:plan', 'food'], ['water', 'water'], ['r3a_fast', 'fast'], ['f2_break', 'fast'], ['fast-edit', 'fast'], ['macro-goal', 'goal'], ['rhythm-goal', 'goal'], ['sun-full', 'sunfull'], ['combo', 'streak'], ['discover', 'discover'], ['care-sent', 'care'], ['tribe-post', 'post'], ['after-meal', 'aftercheck'], ['birthday', 'birthday'], ['herb-quest', 'quest'], ['tap', 'tap']];
  for (const [s, k] of src) assert.equal(KC.xpKind({ src: s }), k, s);
  assert.equal(KC.xpKind({ src: 'move:session', cam: 1 }), 'workoutcam'); assert.equal(KC.xpKind({ src: 'meal:spirit' }, { photo: 'x' }), 'foodphoto'); assert.equal(KC.xpKind({ src: 'meal:spirit' }, { via: 'barcode' }), 'foodscan');
  assert.equal(KC.xpKind({ src: '', label: 'Tell LOWiSPIKE what you ate' }), 'meal1'); assert.equal(KC.xpKind({ src: '', label: 'Ten-minute walk after a meal' }), 'walk');
  assert.equal(KC.xpKind({ src: 'something-new', label: 'A new thing' }), '', 'unknown: the page shows the stored label');
  const S = { xp: 50, ledger: [{ ts: NOW - 5000, amt: 7, src: 'something-new', label: 'A new thing' }, { ts: NOW - 9000, amt: 3, src: 'zz:internal' }, { ts: NOW - 86400000 * 3, amt: 2, src: 'water', label: 'Water logged' }, { ts: NOW - 86400000 * 3 - 5000, amt: 20, src: 'r3a_fast', label: 'Fast \u00b7 14 h' }, { ts: NOW - 86400000 * 3 - 9000, amt: 10, src: 'macro-goal', label: 'Protein goal reached' }] };
  const want = { en: ['A new thing', 'Drank water', 'Fasting', 'Food goal'], de: ['A new thing', 'Wasser getrunken', 'Fasten', 'Essensziel'], es: ['A new thing', 'Bebiste agua', 'Ayuno', 'Meta de comida'] };
  for (const lg of ['en', 'de', 'es']) {
    const t = text(board(lg, S)._xp());
    for (const w of want[lg]) assert.ok(t.includes('| ' + w + ' |'), lg + ': ' + w + ' in ' + t);
    assert.doesNotMatch(t, /something-new|zz:internal|r3a_fast|macro-goal|meal:spirit|move:session|community-photo|undefined|NaN/, lg + ': never a raw internal name');
    assert.ok(t.includes('| XP | +3'), lg + ': an entry with no label and no known kind is still a row');
  }
});
test('Your XP shows the newest 60 and says so; an empty list says what is missing and what gives XP', () => {
  const many = { xp: 999, ledger: Array.from({ length: 75 }, (_, i) => ({ ts: NOW - i * 3600000, amt: 2, src: 'ride', label: 'r' })) };
  const x = board('en', many)._xp();
  assert.equal(KC.XP_LIST_MAX, 60); assert.equal((x.match(/<li><time/g) || []).length, 60); assert.match(x, /<p class="rk-lad-foot">These are your newest 60<\/p>/);
  assert.doesNotMatch(board('en', STATE())._xp(), /rk-lad-foot/, 'no foot when everything is shown');
  const g = KC.xpList(many.ledger, NOW);
  assert.equal(g.total, 75); assert.equal(g.shown, 60); assert.equal(g[0].when, 'today'); assert.ok(g[0].sum >= g[0].rows.length * 2, 'a day\'s sum is the whole day, also when its rows are cut');
  const none = board('en', { xp: 0, ledger: [] })._xp();
  assert.match(none, /<p class="rk-xps-none">Nothing here yet\. Do one of these and it shows up here<\/p><div class="rk-xps-gx">/); assert.equal(none.split('<span class="rk-gx-i">').length - 1, 5);
  assert.match(board('de', { xp: 0, ledger: [] })._xp(), /Hier steht noch nichts/); assert.match(board('es', { xp: 0, ledger: [] })._xp(), /A\u00fan no hay nada/);
});
test('Your XP is my own XP only, and X, Escape and the phone\'s Back close exactly this sheet', () => {
  const a = RK.indexOf('function xpHTML() {'), b = RK.indexOf('function openXp(', a), c = RK.indexOf('\n    }\n', b);
  assert.ok(a > 0 && b > a && c > b);
  assert.doesNotMatch(RK.slice(a, b), /everyone\(|people\b|\.uid\b|fetch\(|supabase/i, 'read from this phone\'s own ledger, nobody else\'s');
  const open = RK.slice(b, c);
  assert.match(open, /rk-lad-wrap rk-xps-wrap/); assert.match(open, /if \(ladEl\) closeLadder\(\);\n        if \(infEl\) closeInfo\(\);\n        if \(cmpEl\) closeCmp\(\);/, 'never two sheets at once, so one step back is the board');
  assert.match(RK, /function xpKey\(e\) \{ if \(e\.key === 'Escape'\) \{ e\.preventDefault\(\); closeXp\(\); \} \}/, 'Escape, which is also what the phone\'s Back sends to the top dialog (back-swipe.js), closes this sheet and nothing else');
  assert.match(open, /D\.addEventListener\('keydown', xpKey, true\)/); assert.match(RK.slice(RK.indexOf('function closeXp() {'), b), /D\.removeEventListener\('keydown', xpKey, true\)/);
  assert.match(open, /e\.target === el \|\| e\.target\.closest\('\[data-xp="close"\]'\)\) closeXp\(\)/, 'the X and a tap beside the sheet');
  assert.match(R('back-swipe.js'), /aria-modal/, 'the phone\'s Back goes to the top dialog');
  assert.match(CSS, /\.rk-xps-b\{[^}]*overflow-y:auto/); assert.match(CSS, /\.rk-xps-g li>span\{flex:1 1 auto;min-width:0;overflow-wrap:anywhere/);
});

/* ---------- 4. workouts ---------- */
function moveHarness() {
  const a = IX.indexOf('function saveSession(o){'), b = IX.indexOf('function closePlayer(){', a);
  const awards = [], celebrated = [], toasts = [], ledger = [];
  let n = 0;
  const host = {
    award(src, el, ov) { if (ov.eventId && ledger.some(e => e.eventId === ov.eventId)) return 0; if (ov.perDay && ledger.filter(e => e.src === src).length >= ov.perDay) return 0; awards.push(Object.assign({ src }, ov)); ledger.push({ src, eventId: ov.eventId }); return ov.amt; },
    toast: m => toasts.push(m), refresh() {}
  };
  const ctx = { M: { sessions: [], eq: ['none'] }, uid: () => 's' + (++n), today: () => '2026-12-27', H: () => host, $: () => null, renderScreen() {}, mvLang: () => 'en', save() {},
    window: { LowiMoveFinishCore: MF, LowiMoveFinish: { celebrate: o => { celebrated.push(o); return {}; }, open: () => false } } };
  ctx.LowiMoveFinish = ctx.window.LowiMoveFinish;
  vm.createContext(ctx);
  vm.runInContext(IX.slice(a, b) + '\nthis.record = record; this.saveSession = saveSession; this.sessionReward = sessionReward;', ctx);
  return { ctx, awards, celebrated, toasts };
}
test('a workout pays 50 + 1 a minute up to 30 minutes; 12 minutes are 62; double only when the camera really counted', () => {
  assert.equal(MF.BASE, 50); assert.equal(MF.PER_MIN, 1); assert.equal(MF.MAX_MIN, 30); assert.equal(MF.MIN_MIN, 3); assert.equal(MF.PER_DAY, 3); assert.equal(MF.CAM_X, 2);
  assert.equal(MF.xpFor(12), 62); assert.equal(MF.xpFor(5), 55); assert.equal(MF.xpFor(2), 0); assert.equal(MF.xpFor(45), 80);
  const { ctx, awards } = moveHarness();
  const timer = ctx.record({ fmt: 'desk', name: 'On a chair', moved: 12 * 60, complete: true });
  assert.equal(timer.xp, 62); assert.equal(awards[0].label, 'Workout \u00b7 12 min'); assert.equal(awards[0].extra.min, 12); assert.equal(awards[0].extra.cam, 0);
  const cam = ctx.record({ fmt: 'hinge', name: 'Deadlift', moved: 5 * 60, reps: 24, cam: true, complete: true });
  assert.equal(cam.xp, 110, 'the camera counted 24 moves: double'); assert.equal(awards[1].extra.cam, 1); assert.equal(ctx.M.sessions[0].cam, true);
  const noReps = ctx.record({ fmt: 'mirror', name: 'Mirror', moved: 5 * 60, reps: 0, cam: true, complete: true });
  assert.equal(noReps.xp, 55, 'a camera that counted nothing is a timer workout'); assert.ok(!ctx.M.sessions[0].cam);
  assert.match(R('mirror-move.js'), /cam: s\.kind === 'hinge' && s\.mode === 'camera'/, 'only the workout whose camera counts the moves says so');
});
test('never silently nothing: the fourth workout of a day and one under 3 minutes each say why there is no XP, in EN/DE/ES', () => {
  const { ctx, toasts, celebrated } = moveHarness();
  for (let i = 0; i < 3; i++) assert.ok(ctx.record({ fmt: 'mirror', name: 'x', moved: 300, complete: true }).xp > 0);
  const fourth = ctx.record({ fmt: 'mirror', name: 'x', moved: 300, complete: true });
  assert.equal(fourth.xp, 0); assert.equal(fourth.why, 'cap'); assert.equal(celebrated.length, 4, 'it still gets its done screen');
  assert.equal(MF.words({ lang: 'en', min: 5, xp: 0, complete: true }).note, "No XP for this one: you already have today's 3 workout rewards. It still counts for your week.");
  const short = ctx.record({ fmt: 'mirror', name: 'x', moved: 100, complete: false });
  assert.equal(short.xp, 0); assert.equal(short.why, 'short'); assert.deepEqual(toasts.slice(-1), ['No XP this time: you moved under 3 minutes. A workout gives XP from 3 minutes.']);
  assert.equal(MF.why(12, 62), ''); assert.equal(MF.why(12, 0, true), 'cap'); assert.equal(MF.why(2, 0, false), 'short');
  for (const lg of ['en', 'de', 'es']) { for (const r of ['cap', 'short']) { const s = MF.none(r, lg); assert.ok(s && /3/.test(s), lg + ' ' + r); assert.doesNotMatch(s, /\{|\}/); } assert.match(MF.sum(12, lg), /50 XP.*1 XP/); assert.match(MF.sum(45, lg), /30/); assert.ok(MF.sum(5, lg, true)); }
  assert.match(MF.none('cap', 'de'), /Keine XP/); assert.match(MF.none('short', 'es'), /sin XP/); assert.match(MF.none('cap', 'es'), /Sin XP/);
  assert.equal(MF.TXT.biggest, undefined, '"The biggest reward in the app" is gone');
});
test('the done screen and the celebration say the XP in big, with where it comes from, or the reason, in EN/DE/ES', () => {
  const a = IX.indexOf('function finish(complete){'), b = IX.indexOf('function saveSession(o){', a), fin = IX.slice(a, b);
  assert.match(fin, /'<div class="mv-big" aria-label="\+' \+ big \+ ' XP"><b>\+' \+ big \+ '<\/b><span>XP<\/span><\/div>'/);
  assert.match(fin, /'<div class="mv-why">' \+ esc\(MF\.sum\(min, lg, false\)\) \+ '<\/div>'/); assert.match(fin, /const none = big \? "" : \(MF \? MF\.none\(MF\.why\(min, big, complete\), lg\) : ""\);/);
  assert.match(fin, /'<div class="mv-none">' \+ esc\(none\) \+ '<\/div>'/);
  assert.match(fin, /mvL\("Workout done", "Training geschafft", "Entreno hecho"\)/); assert.match(fin, /mvL\("moved after a meal", "nach dem Essen bewegt", "te moviste despu\\u00e9s de comer"\)/);
  assert.match(fin, /mvL\("Moved this week", "Diese Woche bewegt", "Movido esta semana"\)/); assert.match(fin, /mvL\("Done", "Fertig", "Listo"\)/);
  assert.doesNotMatch(fin, />Session done<|"Session done"|quest done/, 'no English-only line left');
  const wk = R('workout-room.css'); assert.match(wk, /\.mv-big/); assert.match(wk, /\.mv-none/);
  const js = R('move-finish.js'); assert.match(js, /mf-none/); assert.match(js, /mf-lines/);
  assert.match(R('mirror-move.js'), /function xpNote\(res\)/); assert.match(R('mirror-hinge.js'), /d\.xpNote/);
  /* the walk quest's line said "+1 XP" for a quest that paid 25: it now says what was paid */
  assert.match(IX, /completeQuest\(id\)\{ const q = id === "walk" && !S\.quests\.done\.walk \? curQuests\(\)\.find\(q => q\.id === "walk"\) : null; if \(q\) \{ questDone\("walk"\); return \+q\.xp \|\| 0; \} return 0; \},/);
});
/* the player's clock, run for real: loop() from index.html with a stub page */
function loopHarness(total) {
  const a = IX.indexOf('function blockAt(t){'), b = IX.indexOf('function paint(clock){', a);
  assert.ok(a > 0 && b > a, 'index.html has blockAt + loop before paint');
  let wall = 1000000;
  const ctx = { speed: 1, finished: [], counted: {}, beep() {}, paint() {}, requestAnimationFrame: () => 7, window: {}, Date: { now: () => wall } };
  ctx.finish = c => { ctx.finished.push(c); ctx.P.done = true; };
  ctx.countMove = (blk, dt) => { ctx.counted[blk.move] = (ctx.counted[blk.move] || 0) + dt; };
  const blocks = []; let t0 = 0; for (const [move, dur, type] of total) { blocks.push({ type: type || 'work', move, dur, start: t0 }); t0 += dur; }
  ctx.P = { plan: { blocks, total: t0 }, elapsed: 0, moved: 0, paused: false, confirm: false, done: false, last: 0, wall };
  vm.createContext(ctx);
  vm.runInContext('var P = this.P;\n' + IX.slice(a, b) + '\nthis.loop = loop;', ctx);
  let fr = 0;
  /* tick(frameMs, wallMs): the next frame comes frameMs later on the frame clock and wallMs later on the wall clock */
  ctx.tick = (frameMs, wallMs) => { fr += frameMs; wall += wallMs == null ? frameMs : wallMs; ctx.loop(fr); };
  return ctx;
}
test('the 12 minutes: time while the screen was off counts, up to the end of the plan and never past it', () => {
  /* a 15-minute chair workout: 2 minutes run, the screen goes dark for 12 minutes (no frame at all), then 30 seconds more */
  const plan = [['march', 300], ['rest', 60, 'rest'], ['soleus', 300], ['rest', 60, 'rest'], ['reach', 180]];
  const c = loopHarness(plan);
  for (let i = 0; i < 120; i++) c.tick(1000);
  assert.equal(Math.round(c.P.moved), 120);
  c.tick(12 * 60 * 1000);
  assert.equal(Math.round(c.P.moved), 14 * 60, 'the old code threw a gap over 10 minutes away whole: 12 minutes read as 2, and X then left with nothing');
  assert.equal(Math.round(c.P.elapsed), 840); assert.equal(c.finished.length, 0);
  assert.equal(Math.round(c.counted.march), 300); assert.equal(Math.round(c.counted.soleus), 300); assert.equal(Math.round(c.counted.reach), 120, 'each block gets its own share of the gap'); assert.equal(Math.round(c.counted.rest), 120);
  assert.equal(MF.xpFor(MF.minutesOf ? Math.floor(c.P.moved / 60) : 14), 64, 'which pays 64 XP when ended there');
  for (let i = 0; i < 30; i++) c.tick(1000);
  assert.equal(Math.round(c.P.moved), 870);
  /* a gap longer than what is left: the plan ends, and not a second more is counted */
  const d = loopHarness(plan);
  for (let i = 0; i < 120; i++) d.tick(1000);
  d.tick(45 * 60 * 1000);
  assert.equal(Math.round(d.P.moved), 900, 'never past the end of the plan'); assert.equal(d.P.elapsed, 900); assert.deepEqual(d.finished, [true], 'the workout is finished and paid');
  assert.doesNotMatch(IX.slice(IX.indexOf('function loop(now){'), IX.indexOf('function paint(clock){')), /dt > 600/, 'the line that threw long gaps away is gone');
});
test('a sleeping phone can stop the frame clock: then the wall clock\'s gap counts; in normal running the timer never runs fast', () => {
  const plan = [['march', 600], ['reach', 300]];
  const c = loopHarness(plan);
  for (let i = 0; i < 60; i++) c.tick(1000);
  c.tick(16, 12 * 60 * 1000);   /* the frame clock moved 16 ms, the wall clock 12 minutes */
  assert.equal(Math.round(c.P.moved), 60 + 720, 'the wall clock is the one that counts after a sleep');
  /* jitter between the two clocks (a few ms each frame, or a frame that took a second longer on the wall clock) never adds time */
  const j = loopHarness(plan);
  for (let i = 0; i < 600; i++) j.tick(16, i % 2 ? 19 : 14);
  assert.ok(Math.abs(j.P.moved - 9.6) < 0.001, 'only the frame clock runs the timer: ' + j.P.moved);
  j.tick(16, 1400); assert.ok(j.P.moved < 9.7, 'a hiccup under 1.5 s is not a sleep');
  assert.match(IX, /last:performance\.now\(\), wall:Date\.now\(\),/); assert.match(IX, /function endKeep\(\)\{ if \(!P\) return; P\.confirm = false; P\.last = performance\.now\(\); P\.wall = Date\.now\(\);/);
});
test('paused time, the End question and the time before the start never count, however long the gap', () => {
  const plan = [['march', 600]];
  const c = loopHarness(plan);
  for (let i = 0; i < 30; i++) c.tick(1000);
  c.P.paused = true; c.tick(20 * 60 * 1000); c.tick(16, 20 * 60 * 1000);
  assert.equal(Math.round(c.P.moved), 30, 'paused: nothing'); c.P.paused = false;
  c.P.confirm = true; c.tick(5 * 60 * 1000); assert.equal(Math.round(c.P.moved), 30, 'the End question is up: nothing'); c.P.confirm = false;
  c.tick(1000); assert.equal(Math.round(c.P.moved), 31);
  const d = loopHarness(plan); d.P.elapsed = -3;
  d.tick(2000); assert.equal(d.P.moved, 0, 'the countdown is not moving'); d.tick(2000); assert.equal(Math.round(d.P.moved), 1);
});
test('a workout cut off when the phone closed the page is written down and paid the next time the app opens', () => {
  const a = IX.indexOf('const RUN_KEY = "lowispike.move.run"'), b = IX.indexOf('\nfunction start(fmt, mins, opts){', a);
  assert.ok(a > 0 && b > a);
  const mk = (now0) => {
    const store = {}; let now = now0; const toasts = [], awards = [];
    const host = { award(src, el, ov) { awards.push(Object.assign({ src }, ov)); return ov.amt; }, toast: m => toasts.push(m), refresh() {} };
    const s = IX.indexOf('function saveSession(o){'), e = IX.indexOf('function closePlayer(){', s);
    const ctx = { P: null, M: { sessions: [], eq: ['none'] }, uid: () => 'r1', today: () => '2026-12-27', H: () => host, $: () => null, renderScreen() {}, save() {}, mvLang: () => 'en', mvL: en => en,
      localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } },
      Date: { now: () => now }, window: { LowiMoveFinishCore: MF, LowiMoveFinish: { celebrate: () => ({}), open: () => false } } };
    vm.createContext(ctx);
    vm.runInContext('var P = this.P;\n' + IX.slice(a, b) + '\n' + IX.slice(s, e) + '\nthis.runStash = runStash; this.runRead = runRead; this.runRecover = runRecover; this.runMoved = runMoved; this.setP = p => { P = p; };', ctx);
    return { ctx, store, toasts, awards, at: t => { now = t; } };
  };
  /* 3 minutes into a 15-minute workout the phone closes the page; the app is opened again 12 minutes later */
  const h = mk(5000000);
  h.ctx.setP({ id: 'w1', done: false, fmt: 'desk', name: 'On a chair', mins: 15, plan: { total: 900 }, elapsed: 180, moved: 180, paused: false, confirm: false, postMeal: false });
  h.ctx.runStash();
  assert.ok(h.store['lowispike.move.run'], 'written down'); assert.equal(h.ctx.runRead().id, 'w1');
  h.ctx.setP(null); h.at(5000000 + 12 * 60 * 1000);
  const r = h.ctx.runRecover();
  assert.equal(r.min, 15, '3 + 12 minutes: the plan\'s 15'); assert.equal(r.xp, 65); assert.equal(h.awards.length, 1); assert.equal(h.awards[0].src, 'move:session');
  assert.deepEqual(h.toasts, ['+65 XP \u00b7 Workout \u00b7 15 min'], 'one short line says what it paid');
  assert.equal(h.store['lowispike.move.run'], undefined, 'paid once: the note is gone'); assert.equal(h.ctx.runRecover(), null);
  assert.equal(h.ctx.M.sessions.length, 1); assert.equal(h.ctx.M.sessions[0].day, '2026-12-27');
  /* paused when the page closed: the time away is not moving */
  const p = mk(5000000);
  p.ctx.setP({ id: 'w2', done: false, fmt: 'desk', name: 'x', mins: 15, plan: { total: 900 }, elapsed: 240, moved: 240, paused: true, confirm: false });
  p.ctx.runStash(); p.ctx.setP(null); p.at(5000000 + 60 * 60 * 1000);
  assert.equal(p.ctx.runRecover().min, 4, 'only the 4 minutes that ran');
  /* under 3 minutes: nothing to save, and it says why; under a minute: a look inside, silent; older than 36 hours: dropped */
  const q = mk(5000000);
  q.ctx.setP({ id: 'w3', done: false, fmt: 'desk', name: 'x', mins: 5, plan: { total: 300 }, elapsed: 100, moved: 100, paused: true, confirm: false });
  q.ctx.runStash(); q.ctx.setP(null);
  assert.deepEqual(JSON.parse(JSON.stringify(q.ctx.runRecover())), { xp: 0, min: 1, saved: false }); assert.match(q.toasts[0], /No XP this time: you moved under 3 minutes/); assert.equal(q.awards.length, 0);
  const o = mk(5000000);
  o.ctx.setP({ id: 'w4', done: false, fmt: 'desk', name: 'x', mins: 15, plan: { total: 900 }, elapsed: 400, moved: 400, paused: false, confirm: false });
  o.ctx.runStash(); o.ctx.setP(null); o.at(5000000 + 37 * 3600 * 1000);
  assert.equal(o.ctx.runRecover(), null); assert.equal(o.awards.length, 0);
  assert.match(IX, /document\.addEventListener\("visibilitychange", \(\) => \{ if \(!P \|\| P\.done\) return; if \(document\.hidden\) runStash\(\); else \{ const r = runRead\(\); if \(P\.stashed && \(!r \|\| r\.id !== P\.id\)\) quitNow\(true\); else runClear\(\); \} \}\);/);
  assert.match(IX, /addEventListener\("pagehide", \(\) => \{ if \(P && !P\.done\) runStash\(\); \}\);/);
  assert.match(IX, /if \(P\.stashed\) \{ const r = runRead\(\); if \(!r \|\| r\.id !== P\.id\) \{ quitNow\(true\); return; \} \}/, 'a workout another window already took over is never saved twice');
});
test('the app never reloads itself under a running workout', () => {
  const a = IX.indexOf('function quietBusy(){'), b = IX.indexOf('\n}', a);
  assert.match(IX.slice(a, b + 2), /document\.querySelector\("#mv-player\.on, #mmOv:not\(\[hidden\]\), \.mf-celebrate"\)\) return true;/, 'a silent update waits until the workout and its done screen are over');
});

/* ---------- 5. the rest of the journey ---------- */
test('the comparison on the one board shows XP and Level only', () => {
  const a = RK.indexOf('function pairHTML('), b = RK.indexOf('\n    function ', a + 20), body = RK.slice(a, b);
  assert.match(body, /const k = ONE \? 'all' : cmpK/); assert.match(body, /rows = ONE \? \[\] : /);
  assert.doesNotMatch(body.replace(/ONE \? \[\] : [^\n]*/g, '').replace(/\(!ONE[^\n]*/g, ''), /\u2600/, 'no sun in what the one board draws');
});
test('a toast is in front of the rooms: "+15 XP" was drawn behind the Workout and Kitchen rooms', () => {
  /* changed 30 Dec 2026: the toast is the one notice (notice.js); it lives under <body> from its first message on */
  const NJ = R('notice.js'), NC = R('notice.css');
  assert.match(IX, /function toast\(msg, ms, o\)\{ if \(window\.LowiNotice\) LowiNotice\.show\(msg, Object\.assign\(\{ms\}, o \|\| \{\}\)\); \}/);
  assert.match(NJ, /if \(t\.parentNode !== D\.body\) D\.body\.appendChild\(t\);/); assert.match(NJ, /t\.id = 'toast'/);
  assert.match(NC, /#toast\.lwn\{[^}]*position:fixed;z-index:2147483600;/); assert.ok(!/<div id="toast">/.test(IX) && !/\n#toast\{/.test(IX), 'one element, one style');
});
test('XP that arrives while the workout celebration is up is one more line on it (the streak bonus was behind it)', () => {
  const J = R('move-finish.js');
  assert.match(J, /c\.onXp = ev => \{/);
  assert.match(J, /if \(c\.dead \|\| amt <= 0 \|\| e\.src === 'move:session' \|\| e\.src === 'sun-full' \|\| !e\.label\) return;/, 'not the workout itself (the big number), not the sun (its own sheet follows)');
  assert.match(J, /const line = '\+' \+ amt \+ ' XP \\u00b7 ' \+ String\(e\.label\), sp = D\.createElement\('span'\); sp\.textContent = line; box\.appendChild\(sp\);/, 'as text, never as markup');
  assert.match(J, /if \(box\.children\.length >= 4\) return;/, 'never a wall of lines');
  assert.match(J, /window\.addEventListener\('lowi:reward', c\.onXp\);\n        D\.body\.appendChild\(el\);/);
  assert.match(J, /try \{ window\.removeEventListener\('lowi:reward', c\.onXp\); \} catch \(e\) \{ \}\n        c\.el\.classList\.add\('mf-out'\);/, 'it stops listening when it closes');
  /* the same thing run: the listener cut from the file, a stand-in card */
  const m = /        c\.onXp = ev => \{\n([\s\S]*?)\n        \};\n/.exec(J); assert.ok(m);
  const kids = [], box = { children: kids, appendChild(x) { kids.push(x); } }, sr = { textContent: 'Done!' };
  const el = { querySelector: q => q === '.mf-lines' ? box : q === '.mf-sr' ? sr : null };
  const c = { dead: false }, D = { createElement: () => ({ textContent: '' }) };
  const onXp = new Function('c', 'el', 'D', 'return ev => {\n' + m[1] + '\n};')(c, el, D);
  onXp({ detail: { entry: { amt: 20, src: 'combo', label: 'Healthy streak \u00d75' } } });
  onXp({ detail: { entry: { amt: 55, src: 'move:session', label: 'Workout \u00b7 5 min' } } });
  onXp({ detail: { entry: { amt: 10, src: 'sun-full', label: 'Sun meter full' } } });
  onXp({ detail: { entry: { amt: 0, src: 'combo', label: 'nothing' } } });
  onXp({ detail: {} }); onXp(null);
  assert.deepEqual(kids.map(k => k.textContent), ['+20 XP \u00b7 Healthy streak \u00d75']);
  assert.equal(sr.textContent, 'Done!. +20 XP \u00b7 Healthy streak \u00d75', 'and it is said');
  c.dead = true; onXp({ detail: { entry: { amt: 40, src: 'combo', label: 'Healthy streak \u00d78' } } }); assert.equal(kids.length, 1, 'nothing after it closed');
});
test('the "Your sun is full" sheet after a workout shows one number with a plus: its XP', () => {
  const S = R('sun-meter.js');
  const m = /function partsHtml\(v\) \{([\s\S]*?)\n    \}/.exec(S); assert.ok(m);
  assert.doesNotMatch(m[1], /'\+' \+ v\.parts\[k\]\.pts|\.pts \+/, '"Move \u00d72 +8" under "+10 XP" read as the XP for moving; it was the sun\'s own count');
  assert.match(m[1], /'<li><span>' \+ esc\(tr\(k\)\) \+ '<\/span>' \+ \(v\.parts\[k\]\.n > 1 \? '<span class="num">\u00d7' \+ v\.parts\[k\]\.n \+ '<\/span>' : ''\) \+ '<\/li>'/);
  assert.match(S, /'<p class="ls-bonus num">\+' \+ BONUS \+ ' XP<\/p>'/, 'the XP it pays is still said');
});
test('food: the words say which meals count, never "daily limit"', () => {
  const MR = R('meal-result.js');
  assert.match(MR, /Only the first \{cap\} meals of a day give XP\./); assert.match(MR, /Nur die ersten \{cap\} Mahlzeiten am Tag geben XP\./); assert.match(MR, /Solo las primeras \{cap\} comidas del d\u00eda dan XP\./);
  assert.doesNotMatch(MR, /Daily limit of \{cap\}|Tageslimit von \{cap\}|L\u00edmite diario de \{cap\}/);
  assert.doesNotMatch(IX, /daily XP limit|daily limit, no XP/);
});
test('no file changed for this ends with a blank line, and the new words are in all three languages', () => {
  for (const f of ['ranking.js', 'ranking-core.js', 'ranking.css', 'move-finish-core.js', 'move-finish.js', 'move-finish.css', 'sun-meter.js', 'mirror-move.js', 'mirror-hinge.js', 'mirror-move.css', 'workout-room.css', 'community-chat.js', 'meal-result.js', 'index.html', 'tests/xp-visible-20261227.test.cjs']) {
    const s = R(f); assert.ok(s.endsWith('\n') && !s.endsWith('\n\n'), f + ' ends with one newline, no blank line');
  }
  for (const k of ['k_work', 'w_pic', 'w_game', 'w_food', 'w_shop', 'w_work', 'rng', 'iFood', 'iShop', 'iWork', 'iCam', 'lastNone', 'lastDo', 'todayX', 'xpT', 'xpNone', 'xpFoot', 'minN']) {
    const m = new RegExp("\\n        " + k + ": \\['((?:[^'\\\\]|\\\\.)+)', '((?:[^'\\\\]|\\\\.)+)', '((?:[^'\\\\]|\\\\.)+)'\\]").exec(RK);
    assert.ok(m, k + ' has EN, DE and ES');
  }
  for (const k of ['sum', 'sumMax', 'sumCam', 'capped', 'short']) { const v = MF.TXT[k]; assert.ok(v && v.en && v.de && v.es, k); }
});
