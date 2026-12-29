/* 24 Dec 2026, the owner about the widget room: "I'm telling you to redesign it so it works. An 80-year-old person would know how to
   use it, and an 8-year-old." and "If a little sister tracks the cycle, it all works perfectly."
   Two rooms of that page: TODAY (My days: my-stats.js, my-stats.css, my-stats-core.js) and CYCLE (cycle-widget.js, cycle-room.css,
   cycle-food-core.js). What is pinned here: the numbers (each one walked in Chromium on 23 Dec 2026 with fixed dates before it was
   written down), every control saying in words what it does, and the look's hard rules (nothing under 14px, taps of 48px, one
   primary button, no sideways-scrolling row, everything scoped to the room page). */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const C = require('../my-stats-core.js');
/* 27 Dec 2026 (the owner: "water logging shouldn't be a thing anymore ... Fasting can also be abused, so let's remove that"): water
   and the fasting window left Today (my-stats-core.js WATER_OFF and FAST_OFF, my-stats.js; tests/no-water-20261227.test.cjs guards
   the new page: three parts, meals 70, moving 20, shopping 10, called the day score). The tests of the old five-part maths below
   run the core with both switches off (OLD); the tests of the drawing were rewritten to what the page says today. */
const OLD = require('./fixtures/water-on.cjs')('my-stats-core.js', ['WATER_OFF', 'FAST_OFF']);
const X = require('../cycle-food-core.js');
const Wd = require('../cycle-widget.js');

const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}\u{2B06}\u{FE0F}]/u;
const NOW = new Date(2026, 11, 23, 14, 0, 0).getTime();   /* a Wednesday afternoon */
const at = (daysAgo, h) => { const d = new Date(NOW); d.setDate(d.getDate() - daysAgo); d.setHours(h == null ? 12 : h, 0, 0, 0); return d.getTime(); };
const key = ts => C.dayKey(ts);
const plate = (daysAgo, lvl) => { const ts = at(daysAgo); return { id: 'cam:' + ts, eventId: 'meal:cam:' + ts, ts, day: key(ts), t: 'Meal', photo: 'data:image/png;base64,x', via: 'photo', lvl }; };

/* ================= TODAY: the numbers ================= */
test('Today: the five parts add up to the number in the ring, for an empty day, a half day and a full day', () => {
    const C = OLD;   /* 27 Dec 2026: the old five-part maths, behind its switches */
    const days = [
        { meals: 0, pcts: [], water: 0, moveMin: 0, fast: false, shop: false },
        { meals: 1, pcts: [90], water: 1, moveMin: 12, fast: false, shop: false },
        { meals: 2, pcts: [90, 66], water: 4, moveMin: 22, fast: true, shop: false },
        { meals: 3, pcts: [100, 100, 100], water: 6, moveMin: 20, fast: true, shop: true },
        { meals: 9, pcts: [40], water: 30, moveMin: 300, fast: true, shop: true }
    ];
    for (const d of days) {
        const b = C.breakdown(d), sum = b.meals.got + b.water.got + b.move.got + b.fast.got + b.shop.got;
        assert.ok(Math.abs(sum - C.score(d)) <= 0.6, 'parts ' + sum + ' against the ring ' + C.score(d));
        for (const k of Object.keys(b)) assert.ok(b[k].got >= 0 && b[k].got <= b[k].of, k + ' never more than it can give');
        assert.equal(b.meals.of + b.water.of + b.move.of + b.fast.of + b.shop.of, 100);
    }
    assert.equal(C.score(days[0]), 0); assert.equal(C.score(days[3]), 100);
    assert.deepEqual(C.breakdown(days[1]).water, { got: 2.5, of: 15 }); assert.deepEqual(C.breakdown(days[1]).move, { got: 9, of: 15 });
});

test('Today: the one best next step is the first thing that still gives points, and the fasting break is never it', () => {
    const C = OLD;   /* 27 Dec 2026: the old five-part maths, behind its switches */
    assert.equal(C.nextBest({ meals: 0, pcts: [], water: 0 }), 'meal', 'no meal yet: a photo gives the most');
    assert.equal(C.nextBest({ meals: 1, pcts: [90], water: 2 }), 'water');
    assert.equal(C.nextBest({ meals: 1, pcts: [90], water: 6, moveMin: 5 }), 'move');
    assert.equal(C.nextBest({ meals: 2, pcts: [90, 90], water: 6, moveMin: 20 }), 'meal', 'then the other meals');
    assert.equal(C.nextBest({ meals: 3, pcts: [90, 90, 90], water: 6, moveMin: 20, shop: false }), 'shop');
    assert.equal(C.nextBest({ meals: 3, pcts: [90, 90, 90], water: 6, moveMin: 20, shop: true, fast: false }), '', 'the fasting page lives on Home: no button sends her out of the room for it');
    const v = C.dayView(C.collect({ logs: [plate(0, 'low')], fast: { water: { [key(NOW)]: 2 } } }, NOW), NOW);
    assert.equal(v.next, 'water'); assert.equal(v.points.water.got, 5);
});

test('Today: a meal, a glass of water and a Move each change the day, the week and the month', () => {
    const C = OLD;   /* 27 Dec 2026: the old five-part maths, behind its switches */
    const base = { logs: [plate(1, 'low')], fast: { water: {} }, move: { sessions: [] } };
    assert.equal(C.dayView(C.collect(base, NOW), NOW).score, 0);
    const meal = C.collect(Object.assign({}, base, { logs: base.logs.concat([plate(0, 'low')]) }), NOW);
    const water = C.collect(Object.assign({}, base, { fast: { water: { [key(NOW)]: 1 } } }), NOW);
    const move = C.collect(Object.assign({}, base, { move: { sessions: [{ ts: at(0), day: key(NOW), moved: 600 }] } }), NOW);
    assert.ok(C.dayView(meal, NOW).score > 30, 'a first good meal is the biggest step');
    assert.equal(C.dayView(water, NOW).points.water.got, 2.5, 'one glass of six'); assert.equal(C.dayView(water, NOW).tiles.water, 1);
    assert.equal(C.dayView(move, NOW).points.move.got, 7.5); assert.equal(C.dayView(move, NOW).tiles.moveMin, 10);
    for (const d of [meal, water, move]) {
        const w = C.weekView(d, NOW), m = C.monthView(d, NOW);
        assert.ok(w.days.filter(x => x.today)[0].score > 0, 'the week bar of today moved');
        assert.ok(m.days.filter(x => x.today)[0].score > 0, 'the month day of today moved');
        assert.equal(w.days.length, 7); assert.equal(new Date(w.days[0].t).getDay(), 1, 'Monday first');
    }
    assert.equal(C.weekView(water, NOW).tiles.water, 1); assert.equal(C.monthView(move, NOW).tiles.moveMin, 10);
});

/* ================= TODAY: the drawing ================= */
function page(lang, store) {
    const ls = new Map(Object.entries(store || {}).map(([k, v]) => [k, JSON.stringify(v)]));
    const noop = () => { };
    const doc = { documentElement: { lang }, addEventListener: noop, querySelector: () => null, querySelectorAll: () => [], createElement: () => ({}), hidden: false };
    const win = { document: doc, addEventListener: noop, LowiMyStatsCore: C, localStorage: { getItem: k => (ls.has(k) ? ls.get(k) : null), setItem: (k, v) => ls.set(k, String(v)) } };
    const ctx = vm.createContext({ window: win, document: doc, localStorage: win.localStorage, setInterval: noop, setTimeout: noop, console, Date, Math, JSON, Map, Number, String, Object, Array, Promise, Intl, URL, navigator: {}, getComputedStyle: () => ({}), innerHeight: 800, innerWidth: 390, matchMedia: () => ({ matches: false }) });
    vm.runInContext(R('my-stats.js'), ctx);
    return { api: win.LowiMyStats, ls };
}
const mealNow = () => { const ts = Date.now(); return { id: 'cam:' + ts, eventId: 'meal:cam:' + ts, ts, day: key(ts), t: 'Meal', photo: 'data:image/png;base64,x', via: 'photo', lvl: 'low' }; };
const seeded = () => ({ 'lowispike.v2': { logs: [mealNow()] } });

test('Today: the number is today\'s XP, ONE big button is the photo, two things with their own button, week and month in words', () => {
    /* 28 Dec 2026 (the owner: "so confusing, and 8-year-olds doesn't understand it"): the day score, its sentence, the Day tab and
       Share my week are gone; the number on the page is the XP the whole app counts */
    for (const [lang, xp, tabs, share] of [
        ['en', /<i>XP<\/i> <em>today<\/em>/, ['My week', 'My month'], /Share my week/],
        ['de', /<i>XP<\/i> <em>heute<\/em>/, ['Meine Woche', 'Mein Monat'], /Meine Woche teilen/],
        ['es', /<i>XP<\/i> <em>hoy<\/em>/, ['Mi semana', 'Mi mes'], /Compartir mi semana/]]) {
        const { api } = page(lang, seeded()); const h = api._html();
        assert.match(h, xp, lang);
        for (const t of tabs) assert.ok(new RegExp('role="tab"[^>]*>' + t + '<').test(h), lang + ' tab in words: ' + t);
        assert.doesNotMatch(h, share, lang); assert.doesNotMatch(h, /data-ms="share"/);
        assert.equal((h.match(/class="[^"]*\bms-pri\b/g) || []).length, 1, 'one primary button');
        assert.deepEqual((h.match(/data-part="[a-z]+"/g) || []).map(x => x.slice(11, -1)), ['eat', 'move'], 'two things, each named' /* 29 Dec 2026 (the owner: "the ones that's now and then, they should basically go somewhere else"): Shop left the page. Before: three */);
        assert.deepEqual((h.match(/data-ms="do" data-k="[a-z]+"/g) || []).map(x => x.slice(21, -1)), ['meal', 'meal', 'move'], 'the empty plate and the big button are the camera; Move has its own');
        assert.doesNotMatch(h, EMOJI); assert.doesNotMatch(h, /undefined|NaN|\[object/);
        assert.doesNotMatch(h, /data-ms="do" data-k="fast"/, 'no button leaves the room for the fasting page');
    }
});

test('Today: an empty day says in words what is missing; over the goal never reads "22 of 20"', () => {
    const empty = page('en', {}).api._html();
    assert.match(empty, /<b>0<\/b> <i>XP<\/i>/); assert.match(empty, /0 of 3 photos/); assert.match(empty, /0 of 20 min/); assert.doesNotMatch(empty, /Not yet/); assert.doesNotMatch(empty, /glass|day score|of 100/i);
    assert.match(empty, /data-ms="do" data-k="meal"/); assert.doesNotMatch(empty, /Tick your list/);
    /* 28 Dec 2026: 22 minutes read "22 minutes", five photos "5 photos", with a tick; the bar and the plates are full */
    const ts = Date.now(), five = []; for (let i = 0; i < 5; i++) five.push(Object.assign(mealNow(), { id: 'cam:' + i, eventId: 'meal:cam:' + i }));
    const full = page('en', { 'lowispike.v2': { logs: five }, 'lowispike.move.v1': { sessions: [{ ts, day: key(ts), moved: 1320 }] } }).api._html();
    assert.match(full, /22 minutes</); assert.doesNotMatch(full, /22 of 20/); assert.match(full, /5 photos</); assert.doesNotMatch(full, /5 of 3/); assert.match(full, /width:100%/);
    assert.equal((full.match(/class="ms-plate on"/g) || []).length, 3); assert.doesNotMatch(full, /ms-plate next/);
});

test('Today: the week and the month say in words what was done, and an empty one shows open boxes and zeros, not a broken picture', () => {
    /* 28 Dec 2026: the bars, the ring around a day, the last 8 weeks and the last 6 months are gone (a "day score, out of 100") */
    const e = page('en', {}).api, w = e._html();
    assert.match(w, /0 food photos/); assert.match(w, /0 minutes moved/); assert.doesNotMatch(w, /glasses of water|day score|last 8 weeks/);
    for (const t of ['Eat', 'Move']) assert.match(w, new RegExp('aria-label="' + t + ': 0 days done this week"'), t + ' says it for a screen reader');
    e.view('m'); const m = e._html();
    assert.match(m, /The fuller a box, the more you did that day\./); assert.doesNotMatch(m, /last 6 months|day score/);
    const s = page('en', seeded()).api, w2 = s._html();
    assert.equal((w2.match(/class="ms-c( |")/g) || []).length, 14, 'two things, seven days'); assert.match(w2, /1 food photo</);
    assert.equal((w2.match(/class="ms-c today"><i style="height:33%">/g) || []).length, 1, 'one of three plates fills a third of today\'s box');
    s.view('m'); assert.match(s._html(), /class="ms-cal today"[^>]*><i style="height:17%">/ /* one of three plates is a sixth of two things. Before: a ninth of three */);
    for (const lang of ['de', 'es']) { const a = page(lang, {}).api; assert.doesNotMatch(a._html(), /week|photos|moved/); a.view('m'); assert.doesNotMatch(a._html(), /fuller|month/); }
});

test('Today: the buttons use the paths the app already has', () => {
    const s = R('my-stats.js');
    /* 27 Dec 2026: the page logs no water and undoes none (was: LowiSpirit.water('cup') and undoWater) */
    assert.match(s, /LowiCamSheet/); assert.doesNotMatch(s, /water\('cup'\)/); assert.doesNotMatch(s, /undoWater\(/);
    assert.match(s, /room\('workout'\)/); assert.doesNotMatch(s, /room\('kitchen'\)/);   /* 29 Dec 2026: Shop left the page */
    /* 28 Dec 2026: a member's photo goes to the Community (that is where it is seen and pays), Shop opens the shopping list, the XP
       opens the Ranking's own "Your XP" */
    assert.match(s, /data-rd="foryou"/); assert.match(s, /cm\.pickPhoto\(\)/); assert.match(R('fridge-kitchen.js'), /data-kg="scan"/, 'the scan in the shop stands with the shopping list, in the Kitchen'); assert.match(s, /LowiRanking\.openXp\(b\)/);
    assert.match(s, /if \(member\(\) && community\(\)\) return true;/, 'without an account the camera sheet opens');
    assert.doesNotMatch(s, /fetch\(|XMLHttpRequest|sendBeacon/, 'nothing is sent anywhere');
});

/* ================= the look, both rooms ================= */
test('both rooms: every rule lives on the room page, nothing under 14px, no sideways row, the look\'s buttons, reduced motion', () => {
    for (const f of ['my-stats.css', 'cycle-room.css']) {
        const css = R(f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/@keyframes [^{]+\{(?:[^{}]*\{[^}]*\})*\s*\}/g, '');
        const rules = css.replace(/@media[^{]*\{/g, '').split('}').map(x => x.trim()).filter(x => x.includes('{'));
        assert.ok(rules.length > 40, f);
        for (const r of rules) for (const sel of r.split('{')[0].replace(/\([^)]*\)/g, '').split(',')) {
            /* 25 Dec 2026: one more scope is allowed in cycle-room.css: the recipe page WHILE it was opened from the Cycle room
               (.r2-ov.cyr-from, set by cycle-widget.js watch()), so its text is at least 14 px there. Nothing app-wide. */
            const ok = sel.trim().startsWith('#rdWard3') || (f === 'cycle-room.css' && sel.trim().startsWith('.r2-ov.cyr-from'));
            assert.ok(ok, f + ': ' + sel.trim().slice(0, 60));
        }
        for (const m of css.match(/font-size:\s*[\d.]+px/g) || []) assert.ok(parseFloat(m.split(':')[1]) >= 14, f + ' ' + m);
        assert.doesNotMatch(css, /overflow-x:\s*(auto|scroll)/, f + ': no row scrolls sideways');
        assert.match(css, /@media \(prefers-reduced-motion:reduce\)/, f);
        assert.match(css, /outline:2px solid #5eead4;outline-offset:2px/, f + ' focus ring');
        assert.match(css, /background:#5eead4;[^}]*color:#06262b|color:#06262b;[^}]*background:#5eead4/, f + ' primary button');
        assert.match(css, /min-height:52px/, f);
        assert.doesNotMatch(css, /\.w3-b\b/, f + ': no class of the old ward buttons');
        assert.match(css, /@media \(min-width:700px\)/, f + ': the iPad uses its width');
    }
});

/* ================= CYCLE: the numbers ================= */
const TODAY = '2026-12-23';
const M = (last, o) => Object.assign({ has: true, day: X.daysBetween(last, TODAY) + 1, len: 28, plen: 3, ph: 'follicular', last, next: X.addK(last, 28), from: X.addK(last, 26), to: X.addK(last, 30), lateBy: 0, toNext: 28 - X.daysBetween(last, TODAY), lens: [] }, o || {});
const st = (g, cyc) => ({ user: { gender: g }, health: { cyc: cyc || { days: {} } } });
function ctx(o) { return Object.assign({ st: st('f'), on: true, m: M('2026-12-03', { ph: 'luteal', plen: 5 }), days: { '2026-12-03': { p: 'med' }, '2026-12-04': { p: 'med' }, '2026-12-05': { p: 'light' } }, today: TODAY, lang: 'en', img: id => 'data:image/webp;base64,' + id, say: null, note: '', c: { len: 0 }, ui: { view: '', y: 2026, mo: 11, pick: '' } }, o || {}); }
const count = (h, re) => (h.match(re) || []).length;
const dayBtn = (h, k) => (h.match(new RegExp('<button[^>]*data-k="' + k + '"[^>]*>')) || [''])[0];

test('Cycle: a period she started stays a period until she says it ended (the bug: day 4 said "After your period")', () => {
    const days = { '2026-12-20': { p: 'med' } }, m = M('2026-12-20');
    assert.equal(m.day, 4);
    assert.equal(X.phaseOf(m, days, TODAY), 'period'); assert.equal(X.openPeriod(m, days, TODAY), true);
    const h = Wd.render(ctx({ m, days }));
    assert.match(h, /data-cyw="end"/); assert.doesNotMatch(h, /data-cyw="start"/, 'no second "started" that would begin a new cycle 3 days in');
    for (const k of ['2026-12-20', '2026-12-21', '2026-12-22', '2026-12-23']) assert.equal(X.isPeriodDay(days, k, m, TODAY), true, k);
    assert.equal(X.isPeriodDay(days, '2026-12-24', m, TODAY), false); assert.equal(X.isPeriodDay(days, '2026-12-19', m, TODAY), false);
    const ended = X.markEnd(days, m.last, TODAY, false);
    assert.equal(X.phaseOf(m, ended, TODAY), 'after'); assert.equal(X.isPeriodDay(ended, TODAY, m, TODAY), false);
    assert.match(Wd.render(ctx({ m, days: ended })), /data-cyw="still"/);
    /* nobody bleeds for ever: from day 8 the app's own phase is used again */
    const m8 = M('2026-12-16'); assert.equal(m8.day, 8); assert.equal(X.MAXP, 7);
    assert.equal(X.openPeriod(m8, { '2026-12-16': { p: 'med' } }, TODAY), false); assert.equal(X.phaseOf(m8, { '2026-12-16': { p: 'med' } }, TODAY), 'after');
    assert.match(R('index.html'), /X\.phaseOf\(\{has: true, day, last, ph\}, c\.days, tk\)/, 'the bubble and My cycle use the same rule');
});

test('Cycle: the calendar corrects the past: mark, unmark, and a wrong start moved two days earlier', () => {
    const days = { '2026-12-20': { p: 'med' } }, m = M('2026-12-20');
    let d = X.editDay(days, '2026-12-19', TODAY, m);
    assert.deepEqual(X.startsOf(d), ['2026-12-19']);
    d = X.editDay(d, '2026-12-18', TODAY, M('2026-12-19'));
    assert.deepEqual(X.startsOf(d), ['2026-12-18']);
    for (const k of ['2026-12-18', '2026-12-19', '2026-12-20', '2026-12-21', '2026-12-22', '2026-12-23']) assert.ok(d[k] && d[k].p && d[k].p !== 'none', k);
    /* unmarking today ends the period, and the end is remembered */
    const e = X.editDay(days, TODAY, TODAY, m);
    assert.equal(e[TODAY].pe, 1); assert.ok(!e[TODAY].p || e[TODAY].p === 'none');
    assert.equal(X.phaseOf(m, e, TODAY), 'after'); assert.equal(e['2026-12-22'].p, 'light', 'the open days became real days');
    const e2 = X.editDay(e, TODAY, TODAY, m);
    assert.equal(X.phaseOf(m, e2, TODAY), 'period'); assert.ok(!e2[TODAY].pe);
    /* unmarking the first day moves the start later */
    let u = X.editDay(days, '2026-12-19', TODAY, m); u = X.editDay(u, '2026-12-19', TODAY, M('2026-12-19'));
    assert.deepEqual(X.startsOf(u), ['2026-12-20']);
    assert.deepEqual(days, { '2026-12-20': { p: 'med' } }, 'the input is never changed in place');
});

test('Cycle: starts are found as the app finds them, and the month grid starts on Monday', () => {
    const days = {}; const run = (k, n) => { for (let i = 0; i < n; i++) days[X.addK(k, i)] = { p: i < 2 ? 'med' : 'light' }; };
    run('2026-10-22', 5); run('2026-11-21', 4); run('2026-12-19', 4); days['2026-12-10'] = { p: 'spot' };
    assert.deepEqual(X.startsOf(days), ['2026-10-22', '2026-11-21', '2026-12-19'], 'two cycles of 30 and 28 days; spotting is not a start');
    assert.equal(X.daysBetween('2026-10-22', '2026-11-21'), 30); assert.equal(X.daysBetween('2026-11-21', '2026-12-19'), 28);
    const g = X.monthGrid(2026, 11);
    assert.equal(g.keys.length, 31); assert.equal(g.keys[0], '2026-12-01'); assert.equal(g.lead, 1, '1 Dec 2026 is a Tuesday');
    assert.equal(X.monthGrid(2027, 1).keys.length, 28); assert.equal(X.monthGrid(2028, 1).keys.length, 29); assert.equal(X.monthGrid(2026, 10).lead, 6, '1 Nov 2026 is a Sunday');
});

/* ================= CYCLE: the room ================= */
test('Cycle: today at a glance: the day, the phase in plain words with one line, the next period as an estimate', () => {
    const h = Wd.render(ctx());
    assert.match(h, /data-view="main"/); assert.match(h, /Day 21 of your cycle/); assert.match(h, /Before your period/); assert.match(h, /Your next period is getting closer\./);
    assert.match(h, /Next period: around 29 Dec to 2 Jan\. That is in about 8 days\. This is an estimate\./);
    assert.equal(count(h, /class="cyw-b cyw-bp/g), 1, 'one primary button');
    assert.match(h, /data-cyw="start"/); assert.match(h, /My period started today/);
    assert.match(h, /Saved on this phone only\. An estimate from your own dates\. Not medical advice, not birth control\./);
    assert.doesNotMatch(h, EMOJI); assert.doesNotMatch(h, /undefined|NaN|\[object/);
    assert.doesNotMatch(h, /fertil|ovulat|pregnan|safe days|contracepti/i, 'no fertility claims');
    for (const [lang, a, b] of [['de', /Vor der Periode/, /Das ist eine Schätzung\./], ['es', /Antes de la regla/, /Es una estimación\./]]) { const x = Wd.render(ctx({ lang })); assert.match(x, a); assert.match(x, b); assert.doesNotMatch(x, /Next period|This is an estimate/); }
});

test('Cycle: late is counted from the expected day and only said after the estimated days (the bug: "5 days" when it was 4)', () => {
    /* started 21 Nov, 28 days: expected 19 Dec (17 to 21 Dec). On 23 Dec that is 4 days; index.html lateBy says 5 */
    const m = M('2026-11-21', { ph: 'luteal', lateBy: 5, toNext: -4 });
    assert.equal(m.day, 33); assert.equal(m.next, '2026-12-19');
    const days = { '2026-11-21': { p: 'med' } };
    const h = Wd.render(ctx({ m, days }));
    assert.match(h, /Your period is 4 days later than expected\. That can happen\./); assert.doesNotMatch(h, /5 days later/);
    for (const t of ['2026-12-19', '2026-12-20', '2026-12-21']) {
        const n = X.daysBetween('2026-11-21', t) + 1;
        const x = Wd.render(ctx({ today: t, m: Object.assign({}, m, { day: n, lateBy: n > 28 ? n - 28 : 0, toNext: -X.daysBetween('2026-12-19', t) }), days }));
        assert.doesNotMatch(x, /later than expected/, t); assert.match(x, /That is about now\./, t);
    }
    assert.match(Wd.render(ctx({ today: '2026-12-22', m: Object.assign({}, m, { day: 32, lateBy: 4 }), days })), /3 days later than expected/);
});

test('Cycle: the calendar shows period days, the estimated next period and today, with a legend in words', () => {
    const h = Wd.render(ctx());
    assert.match(h, /Your calendar/); assert.match(h, /Tap a day to mark it as a period day\. Tap it again to unmark it\./);
    for (const k of ['2026-12-03', '2026-12-04', '2026-12-05']) assert.match(dayBtn(h, k), /\bper\b/, k + ' is a period day');
    for (const k of ['2026-12-29', '2026-12-30', '2026-12-31']) assert.match(dayBtn(h, k), /\bexp\b/, k + ' is an estimated day');
    assert.match(dayBtn(h, '2026-12-23'), /\btoday\b/); assert.match(dayBtn(h, '2026-12-24'), /disabled/, 'a day that has not come cannot be marked');
    assert.doesNotMatch(dayBtn(h, '2026-12-10'), /\bper\b|\bexp\b|disabled/);
    assert.match(h, /Period day/); assert.match(h, /Next period, estimated/);
    const later = h.match(/<button[^>]*data-cyw="month"[^>]*data-v="1"[^>]*>/)[0];
    assert.doesNotMatch(later, /disabled/, 'January holds the rest of the estimate, so Later is open');
    const jan = Wd.render(ctx({ ui: { view: '', y: 2027, mo: 0, pick: '' } }));
    assert.match(dayBtn(jan, '2027-01-02'), /\bexp\b/); assert.match(jan.match(/<button[^>]*data-cyw="month"[^>]*data-v="1"[^>]*>/)[0], /disabled/);
});

test('Cycle: not tracking: the question, what she gets, two answers, and where to turn it back on', () => {
    const h = Wd.render(ctx({ on: false }));
    assert.match(h, /data-view="off"/); assert.match(h, /Do you want to track your period\?/);
    assert.match(h, /data-cyw="on"/); assert.match(h, /Yes, track it/); assert.match(h, /data-cyw="no"/); assert.match(h, /Not for me/);
    assert.match(h, /Everything stays on this\s+phone\./); assert.match(h, /turn it back on in Settings/);
    assert.equal(count(h, /class="cyw-b cyw-bp/g), 1);
    assert.equal(X.canShow(st('m')), false); assert.equal(Wd.render(ctx({ st: st('m') })), '', 'a man sees nothing');
    assert.equal(X.canShow(st('f', { days: {}, na: 1 })), false, '"Not for me" takes the whole room away');
    const s = R('cycle-widget.js');
    assert.match(s, /lowi:cycle-room/, 'the frame is told to show or hide the Cycle tab');
    assert.ok(typeof Wd.setHidden === 'function' && typeof Wd.isHidden === 'function');
});

test('Cycle: set-up a 12-year-old can finish: tap the day, save it in words, or say "I don\'t know" / "not yet"', () => {
    const none = { has: false, day: 0, len: 28, plen: 5 };
    const h = Wd.render(ctx({ m: none, days: {} }));
    assert.match(h, /data-view="setup"/); assert.match(h, /When did your last period start\?/); assert.match(h, /A guess is fine, you can change it later\./);
    assert.match(h, /data-cyw="pick"/); assert.match(h, /Tap a day in the calendar first\./);
    assert.match(h, /data-cyw="later"[^>]*data-v="1"/); assert.match(h, /I don.t know/); assert.match(h, /data-cyw="later"[^>]*data-v="2"/); assert.match(h, /I have not had a period yet/);
    const p = Wd.render(ctx({ m: none, days: {}, ui: { view: '', y: 2026, mo: 11, pick: '2026-12-20' } }));
    assert.match(p, /data-cyw="savepick"/); assert.match(p, /Save: it started on 20 December/); assert.equal(count(p, /class="cyw-b cyw-bp/g), 1);
    for (const later of [1, 2]) {
        const w = Wd.render(ctx({ m: none, days: {}, c: { len: 0, later } }));
        assert.match(w, /data-view="main"/); assert.match(w, /No date yet\. That is fine\./); assert.match(w, /data-cyw="start"/); assert.match(w, /data-cyw="remember"/);
        assert.doesNotMatch(w, /Day \d+ of your cycle|Next period:/, 'no number is invented');
    }
});

test('Cycle: settings in words: the usual length, hide the page, delete everything with a real question', () => {
    const h = Wd.render(ctx({ ui: { view: 'settings', y: 2026, mo: 11, pick: '' } }));
    assert.match(h, /data-view="settings"/); assert.match(h, /Cycle settings/); assert.match(h, /data-cyw="back"/);
    assert.match(h, /How long is your cycle\?/); assert.match(h, /28 days/); assert.match(h, /1 day shorter/); assert.match(h, /1 day longer/);
    assert.match(h, /Hide the Cycle page/); assert.match(h, /turn the page back on in Settings/);
    assert.match(h, /data-cyw="del"/); assert.match(h, /Delete my cycle data/); assert.match(h, /class="cyw-b cyw-bw/);
    assert.doesNotMatch(h, /data-cyw="syncoff"/, 'the cloud card is only there for someone who once switched the old sync on');
    assert.match(Wd.render(ctx({ c: { len: 0, sync: true }, ui: { view: 'settings', y: 2026, mo: 11, pick: '' } })), /data-cyw="syncoff"/);
    const d = Wd.render(ctx({ ui: { view: 'del', y: 2026, mo: 11, pick: '' } }));
    assert.match(d, /Delete everything about your cycle\?/); assert.match(d, /This cannot be undone\./);
    assert.match(d, /data-cyw="delyes"/); assert.match(d, /Yes, delete everything/); assert.match(d, /No, keep it/);
    assert.match(R('cycle-widget.js'), /case 'delyes':[\s\S]{0,500}delAll/, 'the delete is the app\'s own delAll (which also removes a cloud copy)');
    assert.match(Wd.STR.en.delDone, /Deleted\. Nothing about your cycle is saved any more\./);
    assert.match(R('index.html'), /syncOff: \(\) => \{ const c = C\(\); return c && c\.sync \? toggleSync\(\) : false; \}/);
});

test('Cycle: English, German and Spanish have the same words, none of them empty, none with an emoji', () => {
    const en = Object.keys(Wd.STR.en).sort();
    for (const l of ['de', 'es']) assert.deepEqual(Object.keys(Wd.STR[l]).sort(), en, l);
    const walk = (o, f) => { for (const k of Object.keys(o)) { if (typeof o[k] === 'string') f(o[k], k); else if (o[k] && typeof o[k] === 'object') walk(o[k], f); } };
    for (const l of ['en', 'de', 'es']) walk(Wd.STR[l], (v, k) => { assert.ok(v.trim().length > 0, l + '.' + k); assert.doesNotMatch(v, EMOJI, l + '.' + k); });
    for (const l of ['de', 'es']) for (const view of ['', 'settings', 'del']) {
        const h = Wd.render(ctx({ lang: l, ui: { view, y: 2026, mo: 11, pick: '' } }));
        assert.doesNotMatch(h, /Your calendar|Cycle settings|My period|Delete my|Hide the|Saved on this phone/, l + ' ' + view);
    }
});

test('Cycle: the room brings its own look in cycle-room.css, loaded before the room, kept for offline', () => {
    assert.match(R('index.html'), /<link rel="stylesheet" href="cycle-room\.css\?v=[\d-]+">\s*<script src="cycle-food-core\.js/);
    assert.match(R('sw.js'), /STATIC\.push\("cycle-room\.css"\);/);
    const s = R('cycle-widget.js');
    assert.doesNotMatch(s, /cywCss/, 'no injected style sheet');
    assert.ok(typeof Wd.mount === 'function' && typeof Wd.html === 'function' && typeof Wd.back === 'function' && typeof Wd.canShow === 'function');
    assert.doesNotMatch(s, /fetch\(|XMLHttpRequest|sendBeacon/, 'the room never sends anything');
    assert.match(R('cycle-room.css'), /height:48px/);
});

/* ================= inside the frame (redesign-ward.js) ================= */
test('in the frame: Today goes to Workout and Kitchen through focus(), and Settings > My cycle is the Cycle room', () => {
    const ms = R('my-stats.js'), cw = R('cycle-widget.js'), world = R('cycle-world.js'), ward = R('redesign-ward.js');
    assert.match(ms, /ward\.focus\(k\)/, 'room() of the frame only reads; focus(k) switches');
    assert.doesNotMatch(ms, /ward\.room\(k\)/);
    assert.match(ward, /workout: 'move'/); assert.match(ward, /focus: k => go\(/);
    /* the frame asks canShow() and mounts into its slot */
    assert.match(ward, /C\.mount\(slot\)/); assert.match(ward, /C\.canShow\(\)/);
    /* Settings > My cycle (LowiCycleWorld.open) goes to the room, and brings it back after "Not for me" */
    assert.match(world, /Wd\.fromSettings && isFem\(\) && Wd\.fromSettings\(\)\) return true;/);
    assert.match(cw, /function fromSettings\(\)[\s\S]{0,400}if \(isHidden\(\)\) setHidden\(false\);[\s\S]{0,300}f\.focus\('cycle'\)/);
    assert.equal(typeof Wd.fromSettings, 'function');
    /* the row is there for everyone who is not a man, also while the page is hidden */
    const World = require('../cycle-world.js');
    assert.equal(World.eligible({ user: { gender: 'f' }, health: { cyc: { days: {}, na: 1 } } }), true);
    assert.equal(World.eligible({ user: { gender: 'm' }, health: {} }), false);
    /* after "Not for me" / "Hide" the frame repaints, so the Cycle tab leaves the bar */
    assert.match(cw, /function announce\(\)[\s\S]{0,300}f\.paint\(\)/);
});

/* ================= 25 Dec 2026: what a tester found walking the rooms ================= */
/* The cycle as the app shell counts it (index.html starts() / model()), without the shell: the newest start up to today, the day
   number, and the shell's own first guess of the phase, which cycle-food-core.js phaseOf then corrects. */
const mOf = (days, today, len) => {
    const d = X.dayOf(days, today); if (!d.has) return { has: false };
    const real = k => !!(days[k] && days[k].p && days[k].p !== 'none' && days[k].p !== 'spot'), L = len || 28;
    const ph = (real(today) && d.day <= 10) || d.day <= 5 ? 'menstrual' : d.day < L - 15 ? 'follicular' : d.day <= L - 13 ? 'ovulation' : 'luteal';
    return { has: true, last: d.last, day: d.day, len: L, plen: 5, ph, next: X.addK(d.last, L), from: X.addK(d.last, L - 2), to: X.addK(d.last, L + 2), toNext: L - d.day + 1, lateBy: 0, lens: [] };
};
/* LowiCycle.markStart as index.html writes a first day: two medium days, two light, one spotting, never past today */
const markStart = (days, k, today) => { const o = Object.assign({}, days); for (let j = 0; j < 5; j++) { const kk = X.addK(k, j); if (kk <= today) o[kk] = Object.assign({}, o[kk] || {}, { p: j < 2 ? 'med' : j < 4 ? 'light' : 'spot' }); } return o; };
/* the three taps, as cycle-widget.js act() does them */
const tapEnd = (days, today) => X.markEnd(days, mOf(days, today).last, today, false);
const tapStill = (days, today) => X.markEnd(days, mOf(days, today).last, today, true);
const tapStart = (days, today) => { const plan = X.startToday(days, today, mOf(days, today)); return { kind: plan.kind, days: plan.kind === 'new' ? markStart(plan.days, today, today) : plan.days }; };
/* what the room shows: the card (day, phase), the one button, its undo, today in the calendar */
const shown = (days, today) => { const m = mOf(days, today), b = X.buttonsOf(m, days, today, 0); return { day: m.day || 0, ph: X.phaseOf(m, days, today), main: b.main, undo: b.undo, todayMarked: X.isPeriodDay(days, today, m.has ? m : null, today) }; };
/* the card, the button and the calendar say the same thing */
const agree = (days, today, why) => {
    const s = shown(days, today);
    assert.equal(s.main === 'end', s.ph === 'period', why + ': "My period ended" is offered exactly while the card says Period');
    assert.equal(s.todayMarked, s.ph === 'period', why + ': today is a period day in the calendar exactly while the card says Period');
    const h = Wd.render(ctx({ m: mOf(days, today), days }));
    assert.equal(/data-cyw="end"/.test(h), s.main === 'end', why + ': the drawn button'); assert.equal(/data-cyw="start"/.test(h), s.main === 'start', why);
    assert.equal(new RegExp('class="cyw-d per[^"]*today').test(h), s.todayMarked, why + ': the drawn calendar');
    assert.equal(count(h, /class="cyw-b cyw-bp/g), 1, why + ': one primary button');
    return s;
};

test('Cycle, a tester\'s steps: start on the 18th, "ended" by mistake, then "started today": the card, the button and the calendar agree at every step', () => {
    let days = markStart({}, '2026-12-18', TODAY);
    let s = agree(days, TODAY, 'after set-up');
    assert.deepEqual([s.day, s.ph, s.main], [6, 'period', 'end']);
    /* "My period ended": there is an undo right there, and today is not a period day any more */
    days = tapEnd(days, TODAY); s = agree(days, TODAY, 'after "ended"');
    assert.deepEqual([s.day, s.ph, s.main, s.undo, s.todayMarked], [6, 'after', 'start', 'still', false]);
    const h = Wd.render(ctx({ m: mOf(days, TODAY), days }));
    assert.match(h, /data-cyw="still"[^>]*>(?:<svg[\s\S]*?<\/svg>)?<span>Not ended yet<\/span>/, 'the undo is called "Not ended yet"');
    assert.ok(h.indexOf('data-cyw="still"') < h.indexOf('class="cyw-status'), 'the undo sits right under the big button, before the note');
    /* "Not ended yet" re-opens the same period */
    const back = tapStill(days, TODAY); s = agree(back, TODAY, 'after "Not ended yet"');
    assert.deepEqual([s.day, s.ph, s.main, s.undo], [6, 'period', 'end', '']);
    assert.ok(!Object.keys(back).some(k => back[k].pe), 'no end marker is left');
    /* the mistake the tester made: "My period started today" right after "ended". The same period goes on: day 6, not a second day 1 */
    const r = tapStart(days, TODAY); s = agree(r.days, TODAY, 'after "started today" on the day it ended');
    assert.equal(r.kind, 'reopen');
    assert.deepEqual([s.day, s.ph, s.main, s.todayMarked], [6, 'period', 'end', true]);
    assert.deepEqual(X.startsOf(r.days), ['2026-12-18'], 'still one period, one start');
    assert.ok(!Object.keys(r.days).some(k => r.days[k].pe));
    assert.equal(X.dayOf(r.days, TODAY).day, 6, 'the note says this day: "Your period goes on: today is day 6"');
    /* and ending it again works */
    s = agree(tapEnd(r.days, TODAY), TODAY, 'ended again'); assert.deepEqual([s.ph, s.main, s.undo], ['after', 'start', 'still']);
});

test('Cycle: "started today" a few days after the end is the same period; later it is a real new day 1', () => {
    assert.equal(X.REOPEN, 2, 'at most two days without bleeding in between');
    /* started on the 15th, ended on the 21st (said on that day), bleeding again on the 23rd: one day in between */
    let days = tapEnd(markStart({}, '2026-12-15', '2026-12-21'), '2026-12-21');
    let s = agree(days, TODAY, 'two days after the end'); assert.deepEqual([s.day, s.ph, s.main, s.undo], [9, 'after', 'start', '']);
    let r = tapStart(days, TODAY); s = agree(r.days, TODAY, 're-opened two days later');
    assert.equal(r.kind, 'reopen'); assert.deepEqual([s.day, s.ph, s.main], [9, 'period', 'end']);
    for (const k of ['2026-12-21', '2026-12-22', '2026-12-23']) assert.ok(r.days[k].p && !r.days[k].pe, k + ' is a period day, the end marker is gone');
    assert.deepEqual(X.startsOf(r.days), ['2026-12-15']);
    /* ended on the 19th, nothing on the 20th, 21st and 22nd: three days without bleeding, so the 23rd is a new day 1 */
    days = tapEnd(markStart({}, '2026-12-14', '2026-12-19'), '2026-12-19');
    r = tapStart(days, TODAY); s = agree(r.days, TODAY, 'a new period');
    assert.equal(r.kind, 'new'); assert.deepEqual([s.day, s.ph, s.main, s.undo], [1, 'period', 'end', 'unstart']);
    assert.deepEqual(X.startsOf(r.days), ['2026-12-14', TODAY], 'index.html starts() finds it too: no period day in the two days before');
    /* a period that ran out by itself weeks ago, and the very first period: a plain day 1 */
    r = tapStart(markStart({}, '2026-11-25', TODAY), TODAY); s = agree(r.days, TODAY, 'next cycle'); assert.deepEqual([r.kind, s.day, s.main], ['new', 1, 'end']);
    r = tapStart({}, TODAY); s = agree(r.days, TODAY, 'first ever'); assert.deepEqual([r.kind, s.day, s.ph, s.undo], ['new', 1, 'period', 'unstart']);
    /* started and ended on the same day, then "started" again: day 1 stays day 1 */
    days = tapEnd(markStart({}, TODAY, TODAY), TODAY);
    r = tapStart(days, TODAY); s = agree(r.days, TODAY, 'same-day'); assert.deepEqual([r.kind, s.day, s.ph], ['reopen', 1, 'period']);
    /* a day she marked herself counts as "Period" on the card however long the period is */
    let long = {}; for (let i = 0; i < 12; i++) long[X.addK('2026-12-12', i)] = { p: 'light' };
    s = agree(long, TODAY, 'day 12 of a long period'); assert.deepEqual([s.day, s.ph, s.main], [12, 'period', 'end']);
    /* the fifth day is written as spotting by the app, not by her: un-marking the sixth day in the calendar must not turn the seventh
       into a new "day 1" (spotting does not count as a period day when starts are looked for) */
    const open = markStart({}, '2026-12-17', TODAY), cut = X.editDay(open, '2026-12-22', TODAY, mOf(open, TODAY));
    assert.deepEqual(X.startsOf(cut), ['2026-12-17']); assert.equal(X.dayOf(cut, TODAY).day, 7); agree(cut, TODAY, 'one day taken out of an open period');
    /* the inputs are never changed in place */
    const frozen = { '2026-12-18': { p: 'med' }, '2026-12-23': { pe: 1 } }, copy = JSON.stringify(frozen);
    X.startToday(frozen, TODAY, mOf(frozen, TODAY)); X.markEnd(frozen, '2026-12-18', TODAY, true); assert.equal(JSON.stringify(frozen), copy);
});

test('Cycle: every order of the three taps over a week keeps the card, the button and the calendar in agreement', () => {
    const taps = { end: tapEnd, still: tapStill, start: (d, t) => tapStart(d, t).days };
    let n = 0;
    for (const first of ['2026-12-10', '2026-12-14', '2026-12-17', '2026-12-20', '2026-12-23']) for (let seed = 1; seed <= 40; seed++) {
        let days = markStart({}, first, first), x = seed * 7919, log = first;
        for (let t = first; t <= TODAY; t = X.addK(t, 1)) for (let k = 0; k < 2; k++) {
            x = (x * 1103515245 + 12345) % 2147483648; const pick = x % 4;
            const s = shown(days, t), tap = pick === 3 ? '' : pick === 2 && s.undo === 'still' ? 'still' : s.main;   /* only buttons that are on the page */
            if (tap) { days = taps[tap](days, t); log += ' ' + t.slice(8) + tap; }
            const a = shown(days, t);
            /* one honest exception: a period she started AND ended today. Today stays her first day in the calendar, the card says it is over. */
            const sameDay = X.dayOf(days, t).last === t && a.ph !== 'period';
            assert.equal(a.main === 'end', a.ph === 'period', log); if (!sameDay) assert.equal(a.todayMarked, a.ph === 'period', log);
            if (tap === 'start') assert.equal(a.ph, 'period', log + ': after "started today" the card says Period');
            if (tap === 'end') assert.deepEqual([a.ph === 'period', a.undo], [false, 'still'], log + ': after "ended" the card says so and offers the undo');
            if (tap === 'still') assert.equal(a.ph, 'period', log + ': after "Not ended yet" the period is open again');
            n++;
        }
    }
    assert.ok(n > 1000);
});

test('Cycle: the notes after a tap say the day the card shows, in three languages, and the room reads it back from what was saved', () => {
    const cw = R('cycle-widget.js');
    assert.match(cw, /const plan = X\.startToday\(c\.days, today, m\);[\s\S]{0,300}const d = X\.dayOf\(c\.days, today\)\.day;\s*tell\(d === 1 \? T\.savedS : fill\(T\.savedR, \{ d \}\)\)/);
    assert.match(cw, /const bt = X\.buttonsOf\(m, days, today, c\.later\)/, 'the button comes from the same rule as the card');
    for (const lg of ['en', 'de', 'es']) { const T = Wd.STR[lg]; assert.match(T.savedR, /\{d\}/); assert.ok(T.still.length <= 20, lg + ': a short undo'); assert.ok(T.hidden.length > 30); }
    assert.equal(Wd.STR.en.still, 'Not ended yet'); assert.equal(Wd.STR.de.still, 'Noch nicht vorbei'); assert.equal(Wd.STR.es.still, 'Aún no ha terminado');
    assert.equal(Wd.STR.en.savedR, 'Okay. Your period goes on: today is day {d}.');
});

test('Cycle, set-up on a small phone: the Save button stays in view; after saving the room starts at its top', () => {
    const h = Wd.render(ctx({ m: { has: false }, days: {}, ui: { view: '', y: 2026, mo: 11, pick: '2026-12-18' } }));
    assert.match(h, /<div class="cyw-savebar"><button type="button" class="cyw-b cyw-bp cyw-wideb" data-cyw="savepick">/);
    assert.doesNotMatch(Wd.render(ctx({ m: { has: false }, days: {} })), /cyw-savebar/, 'no bar before a day is picked');
    assert.match(R('cycle-room.css'), /#rdWard3 \.cyw-ask \.cyw-savebar\{position:sticky;bottom:8px/);
    assert.match(R('cycle-widget.js'), /ui\.pick = ''; ui\.mo = -1; toTop = true; break;/);
});

test('Cycle: a recipe opened from "Good to eat today" has no text under 14 px, and only that page', () => {
    const css = R('cycle-room.css'), cw = R('cycle-widget.js');
    assert.match(cw, /mine\.classList\.add\('cyr-from'\)/);
    const rule = (css.match(/\.r2-ov\.cyr-from :is\(([^)]*)\)\{([^}]*)\}/) || []);
    assert.equal(rule[2], 'font-size:14px!important');
    for (const c of ['.tiny', '.small', '.p2-fact', '.p2-lab', '.p2-hint', '.p2-pill', '.p2-fine']) assert.ok(rule[1].split(',').includes(c), c);
    assert.equal(count(css.replace(/\/\*[\s\S]*?\*\//g, ''), /cyr-from/g), 3, 'the rule and its 320 px fit, scoped to the page that came from the Cycle room');
});

test('Cycle: after "Hide the Cycle page" or "Not for me", Today says where the page went and where it comes back', () => {
    const cw = R('cycle-widget.js'), ms = R('my-stats.js');
    assert.equal(Wd.STR.en.hidden, 'The Cycle page is hidden. You can turn it back on in Settings > My cycle.');
    assert.match(Wd.STR.de.hidden, /Einstellungen > Mein Zyklus/); assert.match(Wd.STR.es.hidden, /Ajustes > Mi ciclo/);
    assert.match(cw, /paint\(\); announce\(\); if \(v\) hiddenNote\(\); return true;/);
    assert.match(cw, /function hiddenNote\(\)[\s\S]{0,200}M\.note\(t\)/);
    assert.match(ms, /note: say,/); assert.match(ms, /ms-top-note/);
    assert.doesNotMatch(cw.slice(cw.indexOf('function hiddenNote'), cw.indexOf('\n    }\n', cw.indexOf('function hiddenNote'))), /\bdays\b|c\.days|health|\.data\(/, 'only the sentence is passed on, nothing she saved');
});

test('Today: minutes are whole minutes really moved, as the Workout page counts them, and anyone can ask: moveToday(state) -> {min, goal}', () => {
    assert.equal(C.wholeMin(0), 0); assert.equal(C.wholeMin(59), 0); assert.equal(C.wholeMin(60), 1); assert.equal(C.wholeMin(400), 6); assert.equal(C.wholeMin(419.9), 6); assert.equal(C.wholeMin(420), 7);
    const ses = sec => ({ ts: at(0), day: key(NOW), moved: sec });
    assert.deepEqual(C.moveToday({ sessions: [ses(400)] }, NOW), { min: 6, goal: 20 }, 'a workout of 6 min 40 s is 6, not 7');
    assert.deepEqual(C.moveToday({ move: { sessions: [ses(90), ses(90)] } }, NOW), { min: 3, goal: 20 }, 'the seconds of the day are added up first');
    assert.deepEqual(C.moveToday({ sessions: [ses(1500), { ts: at(1), day: key(at(1)), moved: 900 }] }, NOW), { min: 25, goal: 20 }, 'only today; more than the goal is shown as it is');
    assert.deepEqual(C.moveToday(null, NOW), { min: 0, goal: 20 }); assert.equal(C.MOVE_MIN, 20);
    /* the room uses the same number */
    for (const sec of [0, 59, 61, 400, 419, 1199, 1200, 3000]) {
        const v = C.dayView(C.collect({ move: { sessions: [ses(sec)] } }, NOW), NOW);
        assert.equal(v.parts.moveMin, C.moveToday({ sessions: [ses(sec)] }, NOW).min, sec + ' s');
        assert.equal(v.parts.moveMin, Math.floor(sec / 60));
    }
});

test('Today: every number on the page is whole, and the five rows add up to exactly the number in the ring', () => {
    const C = OLD;   /* 27 Dec 2026: the old five-part maths, behind its switches */
    let seen = 0;
    for (let meals = 0; meals <= 4; meals++) for (const q of [40, 66, 90, 100]) for (let water = 0; water <= 7; water += 0.5) for (const moveMin of [0, 1, 6, 7, 13, 19, 20, 44]) for (const fast of [false, true]) {
        const d = { meals, pcts: meals ? [q] : [], water, moveMin, fast, shop: fast }, w = C.wholePoints(d), b = C.breakdown(d);
        let sum = 0;
        for (const k of ['meals', 'water', 'move', 'fast', 'shop']) {
            assert.ok(Number.isInteger(w[k].got), k + ' is whole'); assert.ok(w[k].got >= 0 && w[k].got <= w[k].of, k + ' within its part'); assert.equal(w[k].of, b[k].of);
            assert.ok(Math.abs(w[k].got - b[k].got) < 1.01, k + ' is the nearest whole number or the next one');
            sum += w[k].got;
        }
        assert.equal(sum, C.score(d), JSON.stringify(d)); seen++;
    }
    assert.ok(seen > 2000);
    /* the tester's page: 2 glasses and 7 minutes was "5.3 of 15 points" under "5 of 100" */
    const v = C.dayView(C.collect({ fast: { water: { [key(NOW)]: 2 } }, move: { sessions: [{ ts: at(0), day: key(NOW), moved: 400 }] } }, NOW), NOW);
    assert.equal(v.score, 10); assert.deepEqual([v.whole.water.got, v.whole.move.got], [5, 5]);
    /* 28 Dec 2026: the page prints no score and no part of it any more; the maths above stays true for whoever reads it */
    assert.doesNotMatch(R('my-stats.js'), /v\.whole|v\.points|v\.score|x\.score/, 'the page shows no score');
});

test('Settings pages and the camera sheet: 48 px targets, 14 px text, teal glass that stays teal in the Dark look', () => {
    const cm = R('community-me.css'), i = cm.lastIndexOf('/*', cm.indexOf('25 Dec 2026, a tester walked')), blk = cm.slice(i).replace(/\/\*[\s\S]*?\*\//g, '');
    assert.ok(i > 0);
    const rules = blk.replace(/@media[^{]*\{/g, '').split('}').map(x => x.trim()).filter(x => x.includes('{'));
    assert.ok(rules.length >= 30);
    for (const r of rules) for (const sel of r.split('{')[0].replace(/\((?:[^()]|\([^()]*\))*\)/g, '').split(',')) {
        assert.ok(/^html:root:root:not body \.(atm-ov|cs-overlay|pd-ov)\.cme-sub\b/.test(sel.trim()), 'only while the page is a Settings page: ' + sel.trim().slice(0, 70));
    }
    assert.ok(rules.every(r => r.split('{')[0].split(/,(?![^(]*\))/).every(s => s.includes(':not([data-tb-keep])'))), 'true-black-core.js leaves these rules alone');
    const TB = require('../true-black-core.js'); assert.equal(TB.skipSelector('html:root:root:not([data-tb-keep]) body .atm-ov.cme-sub .atm-mark'), true);
    for (const m of blk.match(/font-size:\s*[\d.]+px/g) || []) assert.ok(parseFloat(m.split(':')[1]) >= 14, m);
    assert.match(blk, /\.atm-mark \{[^}]*min-height: 48px !important;[^}]*font-size: 14px !important/);
    assert.match(blk, /\.atm-quick button \{ height: 48px !important/);
    assert.match(blk, /\.atm-grp \{[^}]*linear-gradient\(160deg, rgba\(28,96,104,\.42\), rgba\(10,40,52,\.5\)\)[^}]*rgba\(94,234,212,\.38\)/);
    assert.match(blk, /input\[type="checkbox"\] \{[^}]*width: 48px !important; height: 48px !important/);
    assert.match(blk, /\.pd-sort button \{[^}]*min-height: 48px !important/);
    /* the camera sheet's three modes */
    const cam = R('cam-sheet.css');
    assert.match(cam, /#cshWrap \.csh-modes button\{min-height:48px;min-width:48px;[^}]*font-size:14px/);
    assert.match(cam, /#cshWrap \.csh-x\{width:48px;height:48px/); assert.match(cam, /#cshWrap \.csh-hint\{font-size:14px\}/);
    assert.match(cam, /@media \(max-width:360px\)\{#cshWrap \.csh-modes/, 'still one row at 320 px');
});
