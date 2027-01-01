'use strict';
/* 29 Dec 2026, Emmanuel: "depending on how much percentage you get by documenting what you eat, based on your food, should also
   determine the points that you get. So if you have 100%, you should be getting, I would say 500 points ... And depending on your
   percentage, you get the percentage of that 500." And about the Today page: "The shopping thing, not yet. I mean, it doesn't make sense
   that it's there every day. These are the things that people get points for every day, and the ones that's now and then, they should
   basically go somewhere else." The rule is food-points-core.js; this file checks the rule and every place that pays or shows it. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const F = require('../food-points-core.js');
const NOW = new Date(2026, 11, 29, 18, 0).getTime(), DAY = '2026-12-29';
const E = (amt, pct, id, ts) => ({ ts: ts || NOW - 3600e3, day: F.dayKey(ts || NOW - 3600e3), amt, src: 'community-photo', eventId: id || 'community-photo:' + DAY, ...(pct == null ? {} : { pct }) });

test('the percent of 500: 100 % = 500, 58 % = 290, 10 % = 50', () => {
  assert.deepEqual([100, 86, 58, 50, 10, 0].map(F.xpFor), [500, 430, 290, 250, 50, 0]);
  assert.deepEqual([null, undefined, '', 'x', 140, -3].map(F.xpFor), [0, 0, 0, 0, 500, 0], 'never more than 500, never less than 0');
});
test('what a photo is worth: its percent; nothing without food or when made by AI; 100 when the app could not look', () => {
  assert.equal(F.worth({ pct: 58 }), 290); assert.equal(F.worth({ pct: 90, food: false }), 0, 'words cannot turn a picture without food into points');
  assert.equal(F.worth({ pct: 90, ai: true }), 0); assert.equal(F.worth({}), 100); assert.equal(F.worth(), 100);
});
test('the best photo of the day counts: a better one pays the difference, a lower one takes nothing, the same one never twice', () => {
  const led = []; const post = o => { const x = F.plan(led, NOW, o); if (x && !led.some(e => e.eventId === x.eventId)) led.push(E(x.amt, x.pct, x.eventId)); return x ? x.amt : 0; };
  assert.equal(post({ pct: 34 }), 170); assert.equal(led[0].eventId, 'community-photo:' + DAY, 'the day\'s first one keeps the event id it had since 27 Dec 2026');
  assert.equal(post({ pct: 20 }), 0); assert.equal(post({ pct: 34 }), 0); assert.equal(post({ pct: 100 }), 330); assert.equal(led[1].eventId, 'community-photo:' + DAY + ':500');
  assert.equal(post({ pct: 100 }), 0); assert.equal(led.reduce((n, e) => n + e.amt, 0), 500, 'a day pays at most 500');
  assert.deepEqual(F.today(led, NOW), { paid: 500, pct: 100, n: 0 }); assert.equal(F.open(led, NOW), 0);
});
test('a picture paid 500 before the rule changed pays nothing more that day; yesterday does not count for today', () => {
  assert.equal(F.plan([E(500)], NOW, { pct: 100 }), null); assert.deepEqual(F.today([E(500)], NOW), { paid: 500, pct: null, n: 0 });
  assert.equal(F.plan([E(290, 58, 'community-photo:2026-12-28', NOW - 864e5)], NOW, { pct: 58 }).amt, 290);
  assert.equal(F.plan(null, NOW, { pct: 50 }).amt, 250, 'no ledger yet');
});
test('the chat pays by this rule once the photo is really out: never in a private chat, never for a bot, the percent travels with it', () => {
  const js = R('community-chat.js'), i = js.indexOf('const PHOTO_XP=500;'), code = js.slice(i, js.indexOf('async function sendPhoto(){'));
  assert.ok(i > 0); assert.match(js, /delivered:m=>\{[^\n]*if\(m\.pay\)payPhoto\(m\.pay\);\}/); assert.match(js, /store\.tag\(pin\.id,\{pay:sel\?false:pinPay\(pin\)\}\)/);
  const S = { ledger: [] }, V = { state: () => S, awardWith: (amt, label, src, eventId, extra) => { S.ledger.push(Object.assign({ ts: Date.now(), day: F.dayKey(Date.now()), amt, label, src, eventId }, extra)); return amt; } };
  const W = { LowiFoodPoints: F, LowiVitalsBridge: V }, tr = k => ({ xpFood: 'Food photo', xpNoFood: 'No food, no XP', xpBest: 'Best today: {n} XP' })[k];
  const api = new Function('W', 'tr', 'foodScore', 'env', code.replace(/\bsel\b/g, 'env.sel') + '\nreturn {payPhoto,pinPay,pinXp,photoFor};')(W, tr, ai => ({ p: ai.p }), {});
  const ok = p => ({ ai: { st: 'ok', p } });
  assert.deepEqual(api.pinXp(ok(58)), { t: '+290 XP', on: true }); assert.equal(api.payPhoto(api.pinPay(ok(58))), 290);
  assert.deepEqual([S.ledger[0].label, S.ledger[0].pct], ['Food photo \u00b7 58\u202f%', 58]);
  assert.deepEqual(api.pinXp(ok(40)), { t: 'Best today: 290 XP', on: false }); assert.equal(api.payPhoto(api.pinPay(ok(40))), 0);
  assert.deepEqual(api.pinXp(ok(90)), { t: '+160 XP', on: true });
  assert.deepEqual(api.pinXp({ ai: { st: 'plain', why: 'notfood' } }), { t: 'No food, no XP', on: false });
  assert.deepEqual(api.pinXp({ none: true, ai: { st: 'ok', p: 95 } }), { t: 'No food, no XP', on: false }, 'no food seen, a meal made from words');
  assert.equal(api.pinXp({ ai: { st: 'look' } }), null, 'nothing is promised while it looks');
  S.ledger.length = 0; assert.deepEqual(api.pinXp({ ai: { st: 'plain', why: 'net' } }), { t: '+100 XP', on: true }); assert.equal(api.payPhoto(true), 100, 'one that waited since before the rule');
});
test('a private chat shows and pays nothing', () => {
  const js = R('community-chat.js'); assert.match(js, /function pinXp\(pin\)\{const F=FP\(\);if\(!F\|\|sel\|\|/);
});
test('a meal shared from the camera sheet pays by the same rule; its percent is kept with the meal for Today', () => {
  const js = R('community-chat.js'); assert.match(js, /store\.tag\(id,\{pay:mk\?\{ai:1\}:one\?\{p,o:1\}:\{p\}\}\);/ /* 30 Dec 2026: + one ingredient alone */); assert.match(js, /const sc=foodScore\(food\)\.p;if\(sc!=null\)seed\.sc=sc;/);
  assert.match(R('index.html'), /if\(data\.sc!=null&&\+data\.sc>=0&&\+data\.sc<=100\)log\.sc=Math\.round\(\+data\.sc\);/);
});
test('the popup draws the XP beside the percent, in words when there is none', () => {
  const P = require('../meal-pop-core.js'), v = { l: 'en', st: 'ok', title: 'Soup', ring: '<i>58</i>', kcal: 300, nut: { protein: 1, fibre: 2 }, foods: [], img: 'x' };
  assert.match(P.html(Object.assign({}, v, { xp: { t: '+290 XP', on: true } })), /kcal<\/span><span class="smp-xp">\+290 XP<\/span><\/p>/);
  assert.match(P.html({ l: 'en', st: 'plain', line: 'No food', img: 'x', xp: { t: 'No <b>', on: false } }), /<span class="smp-xp smp-xp0">No &lt;b&gt;<\/span>/);
  assert.doesNotMatch(P.html(v), /smp-xp/);
});

/* ---------- Today ---------- */
function today(lang, S, uid) {
  const ls = new Map([['lowispike.v2', JSON.stringify(S)]]), noop = () => { }, C = require('../my-stats-core.js');
  const doc = { documentElement: { lang }, addEventListener: noop, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], hidden: false };
  const win = { document: doc, addEventListener: noop, LowiMyStatsCore: C, LowiFoodPoints: F, localStorage: { getItem: k => (ls.has(k) ? ls.get(k) : null), setItem: noop }, LOWI_CLOUD_X: { state: () => ({ live: true, uid }) } };
  const ctx = vm.createContext({ window: win, document: doc, localStorage: win.localStorage, setInterval: noop, setTimeout: noop, clearTimeout: noop, console, Date, Math, JSON, Map, Number, String, Object, Array, Promise, Intl, URL });
  vm.runInContext(R('my-stats.js'), ctx); return win.LowiMyStats._html();
}
test('Today: percent = points as a picture; each photo shows its percent; two things, no shopping', () => {
  const ts = Date.now(), k = F.dayKey(ts), S = { ledger: [{ ts, day: k, amt: 290, src: 'community-photo', eventId: 'community-photo:' + k, pct: 58 }], logs: [{ ts, day: k, id: 'chat:1', eventId: 'meal:chat:1', via: 'chat', t: 'Soup', lvl: 'mid', sc: 58, pic: 'https://pics.example/a.jpg' }] };
  const W = { en: ['290 of 500 XP', 'Best photo today: 58\u202f%', 'up to +210 XP', '2 things for today'], de: ['290 von 500 XP', 'Bestes Foto heute: 58\u202f%', 'bis +210 XP', '2 Dinge f\u00fcr heute'], es: ['290 de 500 XP', 'Mejor foto de hoy: 58\u202f%', 'hasta +210 XP', '2 cosas para hoy'] };
  for (const l in W) { const h = today(l, S, 'u-lena'); for (const w of W[l]) assert.ok(h.includes(w), l + ': ' + w); assert.match(h, /<i style="width:58%">/); assert.match(h, /<i class="ms-pp" aria-hidden="true">58\u202f%<\/i>/); assert.doesNotMatch(h, /data-k="shop"|data-part="shop"/); }
  const e = today('de', { ledger: [], logs: [] }, 'u-lena'); assert.match(e, /100\u202f% = 500 XP/); assert.match(e, /bis 500 XP/);
  assert.doesNotMatch(today('de', { ledger: [], logs: [] }, ''), /500 XP/, 'without an account a photo is a meal on this phone: nothing is promised that is not paid');
});
test('shopping lives in the Kitchen: the shopping list has the scan with what a find pays', () => {
  const k = R('fridge-kitchen.js'); assert.match(k, /scanRow\(\) \+ \(st\.list\.length \?/); assert.match(k, /if \(a === 'scan'\) \{ try \{ W\.LowiDex\.scan\('live'\);/);
  for (const w of ['Scan in the shop', 'Im Laden scannen', 'Escanear en la tienda']) assert.ok(k.includes("'" + w + "'"), w);
});
test('the file is loaded before the pages that use it and kept for offline', () => {
  const h = R('index.html'), at = f => h.indexOf('<script src="' + f + '?v='); assert.ok(at('food-points-core.js') > 0 && at('food-points-core.js') < at('my-stats.js') && at('food-points-core.js') < at('community-chat.js'));
  assert.match(R('sw.js'), /STATIC\.push\("food-points-core\.js"\);/);
});
