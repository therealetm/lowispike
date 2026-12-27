'use strict';
/* 27 Dec 2026 (night). Two things the owner sent:
   1. Ranking: "This window here is confusing to an 8-year-old ... it needs to be easily understandable before you get points ... What are
      the things that give you points?" The board says in one line how you win and shows in one box what gives points, with the sun
      meter's own numbers.
   2. Make a video (AI): "I uploaded a selfie, it didn't work. I took a selfie, it didn't work. Also, some of us already have pictures
      in our app, the thumbnails. We should be able to just use that." The photo is kept even when the phone's small store is full,
      the file field is in the page, and the person's own Studio pictures can be tapped. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const SUN = require('../sun-meter.js');
const RK = R('ranking.js'), CSS = R('ranking.css'), UI = R('studio/remix.js'), AM = R('studio/ai-media.js'), RC = require('../studio/remix-core.js');
const body = (src, name) => { const i = src.indexOf('function ' + name + '('); assert.ok(i >= 0, name); return src.slice(i, src.indexOf('\n  }', i) + 4); };

test('ranking: one line says how you win on each board, in three languages', () => {
  assert.match(RK, /winW: \['Most \u2600 by Sunday wins', 'Wer bis Sonntag die meisten \u2600 hat, gewinnt', 'Gana quien tenga m\u00e1s \u2600 el domingo'\]/);
  assert.match(RK, /winM: \['Most \u2600 by \{d\} wins'/); assert.match(RK, /winA: \['Most XP ever wins\. It never starts again'/);
  /* later the same night: one board; the line now names the month's last day (tests/ranking-one-20261227.test.cjs) */
  assert.ok(RK.includes("'<p class=\"rk-win\">' + sunHTML(esc(ONE ? tr('winOne', { d: dShort(msp.end) }) : per === 'all' ? tr('winA') : per === 'm' ? tr('winM', { d: dShort(sp.end) }) : tr('winW'))) + '</p>'"));
  assert.match(CSS, /\.rm-rank \.rk-win\{[^}]*font-size:17px/);
});
test('ranking: the box shows every thing that gives points, with the sun meter\'s own numbers', () => {
  const keys = (RK.match(/const GET = \[(.*)\];/)[1].match(/\['(\w+)'/g) || []).map(s => s.slice(2, -1));
  assert.deepEqual(keys, ['move', 'meal', 'scan', 'fast', 'macro', 'water', 'other'], 'biggest first, nothing left out');
  for (const k of keys) { assert.ok(SUN.PTS[k] > 0, k + ' really gives points'); assert.ok(SUN.CAP[k] >= SUN.PTS[k], k); assert.match(RK, new RegExp('k_' + k + ": \\['[^']+', '[^']+', '[^']+'\\]"), k + ' in three languages'); }
  assert.deepEqual(keys.map(k => SUN.PTS[k]), [4, 3, 3, 3, 2, 1, 1]);
  assert.match(RK, /const sunPts = s => \(\(W\.LowiSun && W\.LowiSun\.PTS\)/, 'read from the sun meter, not typed again');
  assert.match(RK, /meHTML\(list, mv\) \+ getHTML\(\);/, 'right under your place, above the podium');
  assert.match(RK, /class="rk-get" data-rk="info"/, 'a tap opens the rules'); assert.match(RK, /tr\('today', \{ a: mx\.today, b: G \}\)/, 'today so far');
  assert.match(RK, /iFull: \['12 \u2600 is a full day\. More than that does not count'/); assert.match(RK, /iXp: \['The same things also give XP/);
  assert.doesNotMatch(RK, /iDiff|iWs:|iMs:/, 'the old lines are gone');
  assert.match(CSS, /@media \(max-height:640px\)\{\.rm-rank \.rk-get-g\{display:none\}/, 'a short phone keeps the board in view');
});
test('ranking: nothing here pays or changes points, and no prize is promised', () => {
  assert.doesNotMatch(body(RK.replace(/\n    /g, '\n  '), 'getHTML'), /award|ledger|localStorage/);
  assert.doesNotMatch(RK, /prize|Preisgeld|premio|\u20ac|money/i);
});
test('selfie: the photo is kept when the small store is full, and the field is in the page', () => {
  assert.match(AM, /\(D\.body \|\| D\.documentElement\)\.appendChild\(f\); f\.click\(\);/); assert.match(AM, /f\.addEventListener\('cancel', done\)/); assert.match(AM, /if \(f\.parentNode\) f\.parentNode\.removeChild\(f\);/);
  const set = body(AM, 'setFaces');
  assert.match(set, /FMEM = a\.slice\(0, 3\); fdb\('readwrite', function \(s\) \{ return s\.put\(FMEM, 'faces'\); \}\);/, 'held and kept in the big store first');
  assert.match(set, /catch \(e\) \{ try \{ localStorage\.removeItem\(FK\); \}/, 'a full small store never keeps an old photo');
  assert.doesNotMatch(set, /toast/, 'no "that did not work" for a photo that is there');
  assert.match(AM, /indexedDB\.open\('lowi-ai', 1\)/); assert.doesNotMatch(AM.slice(AM.indexOf('var FMEM'), AM.indexOf('/* ----', AM.indexOf('var FMEM'))), /fetch\(|call\(/, 'the photos go nowhere from here');
  assert.match(UI, /AM\(\)\.onFaces\(function \(\) \{ paintComp\(\); paintYou\(\); lookAtFaces\(\); \}\);/); assert.match(UI, /pullQueue\(\); hearFaces\(\);/);
  for (const l of ['en', 'de', 'es']) assert.ok(RC.t('faceFail', l).length > 10, l);
});
test('selfie: a picture from the person\'s own Studio can be tapped, never one from the Swipe file', () => {
  const mine = body(UI, 'mine');
  assert.match(mine, /SP\.lists\(acc\(\)\); l\.vid\.concat\(l\.pho\)/, 'their own videos and photos'); assert.doesNotMatch(mine, /\.sav|sw\(\)/, 'no saved video of someone else');
  assert.match(body(UI, 'useMine'), /x\.k === 'roll' && V && V\.blob \? V\.blob\(x\.id\)\.then\(function \(b\) \{ return b \? clipFrame\(b\) : small\(\); \}\)\.catch\(small\)/, 'a B-roll gives a sharp frame of the clip');
  assert.match(R('studio/video-machine.js'), /blob: function \(id\) \{ return bGet\(id\); \}/);
  assert.match(UI, /if \(k === 'mine'\) return useMine\(i\);/); assert.match(UI, /data-rx="mine" data-i="' \+ i \+ '" aria-label="/);
  assert.match(RC.t('mineT', 'en'), /from your Studio/); assert.match(RC.t('mineT', 'de'), /Studio/); assert.match(RC.t('mineT', 'es'), /Studio/);
  for (const f of ['ranking.css', 'studio/remix.css', 'ranking.js', 'studio/remix.js', 'studio/ai-media.js']) assert.ok(!/\n\n$/.test(R(f)), f + ' ends without a blank line');
});
test('the ride never plays itself (27 Dec 2026: "No autoplay")', () => {
  const SR = R('stream-ride.js');
  assert.match(SR, /const AUTOPLAY_OFF = true;\nfunction autoStart\(\) \{\n  if \(AUTOPLAY_OFF\) return;/);
  assert.equal((SR.match(/AUTO = \{/g) || []).length, 1, 'autoplay begins in one place only, behind the switch');
});
