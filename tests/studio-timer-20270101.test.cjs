'use strict';
/* 1 Jan 2027 (late), Emmanuel: "This page is overwhelming because of the text ... The focus should be on a timer ... I want to see the timer
   ticking" and "when someone opens the app, they see everything ... without having to scroll down". DECISIONS.md "One screen, and a timer". */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), C = require('../studio/connect-core.js'), NOW = Date.now(), iso = h => new Date(NOW + h * 36e5).toISOString();
const plain = h => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(), SRC = R('studio/ai-shelf.js');
function box(plan, hour, L) { const a = SRC.indexOf('  function usedHTML('), b = SRC.indexOf('  function nowHTML()');
  return new Function('W', 'C', 'USED', 'SKEW', 'esc', SRC.slice(a, b) + '; return usedHTML;')({ StudioPlan: { known: () => true, get: () => plan, pickHTML: () => '' } }, C, { jobs: [], hour: hour || null }, 0, String)((k, o) => C.t(k, L || 'en', Object.assign({ n: C.HELPER.name }, o)), L || 'en', []); }
test('what is left until a moment, in days, hours, minutes and seconds; never below zero', () => {
  assert.deepEqual(C.leftOf(NOW / 1000 + 4 * 86400 + 3 * 3600 + 125, NOW), { d: 4, h: 3, m: 2, s: 5, over: false }); assert.deepEqual(C.leftOf(NOW / 1000 - 5, NOW), { d: 0, h: 0, m: 0, s: 0, over: true });
  assert.match(C.timerHTML(1234.4), /^<lowi-timer at="1234" role="timer"><\/lowi-timer>$/); assert.match(C.timerHTML(5, true), / line /); assert.equal(C.timerHTML(0), '', 'a moment nobody knows gets no timer');
});
test('the box: one big thing and hardly a word; the rest is behind Read more', () => {
  const clips = n => Array.from({ length: n }, (_, i) => ({ at: iso(-.1 - i * .01), sec: 5, pro: true })), P = o => C.planOf({ more: true, used: [], clips: [], ...o }, NOW);
  const wk = box(P({ week: { at: iso(-1), back: iso(50) } })), hr = box(P({ clips: clips(10) })), go = box(P()), no = box(P({ week: { at: iso(-1), back: null } })), free = box(C.planOf({ more: false, used: [{ sec: 15, at: iso(-3) }], clips: [] }, NOW)), out = box(C.planOf({ more: false, used: [{ sec: 45, at: iso(-3) }], clips: [] }, NOW));
  assert.ok(wk.includes('at="' + Math.round(Date.parse(iso(50)) / 1000) + '"')); assert.match(plain(wk), /^Weekly limit reached New videos in, at the earliest Read more ›$/); assert.match(plain(hr), /^Hourly limit reached New videos in about/); assert.match(hr, /<lowi-timer/);
  assert.equal(plain(go), 'Your video seconds Ready You can make videos now. Read more ›'); assert.doesNotMatch(no, /lowi-timer/); assert.match(plain(no), /Nobody knows yet/); assert.match(plain(free), /Ready 30 seconds left this week/); assert.match(plain(out), /^Seconds used up New seconds in about/); assert.match(out, /<lowi-timer/);
  for (const h of [wk, hr, go, no, free, out]) { assert.ok(plain(h).split(' ').length <= 16, plain(h)); assert.doesNotMatch(h, /cs-usd|cs-vsq/); }
  for (const k of ['tkW', 'tkH', 'tkS', 'tkTill', 'tkTillH', 'tkTillS', 'tkNo', 'tkGo', 'tkGoS', 'tkLeft', 'tkBack', 'tk7']) { assert.equal(new Set(C.TX[k]).size, 3, k); for (const l of ['en', 'de', 'es']) assert.doesNotMatch(C.t(k, l, { c: 1, l: 1 }), /[{}—!]/); }
});
test('the order of the front page, and the same timer wherever the pause stands', () => {
  const s = R('studio/space.js'); assert.match(s, /cs-one/); assert.match(s, /doing\(\) \+ \(SH \? SH\.html\(\) \+ \(SH\.roomHTML \? SH\.roomHTML\(\) : ''\) : ''\) \+ '<div class="bx-g cs-doors">'/);
  assert.match(R('studio/handoff.js'), /C\.timerHTML\(b\.back\)/); assert.match(SRC, /C\.timerHTML\(b\.back, true\)/); const p = R('studio/plan.js'); assert.match(p, /customElements\.define\('lowi-timer'/); assert.match(p, /disconnectedCallback/); assert.match(p, /C\.timerHTML\(r\.at, true\)/);
});
