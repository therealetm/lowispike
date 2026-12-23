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
const X = require('../cycle-food-core.js');
const Wd = require('../cycle-widget.js');

const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}\u{2B06}\u{FE0F}]/u;
const NOW = new Date(2026, 11, 23, 14, 0, 0).getTime();   /* a Wednesday afternoon */
const at = (daysAgo, h) => { const d = new Date(NOW); d.setDate(d.getDate() - daysAgo); d.setHours(h == null ? 12 : h, 0, 0, 0); return d.getTime(); };
const key = ts => C.dayKey(ts);
const plate = (daysAgo, lvl) => { const ts = at(daysAgo); return { id: 'cam:' + ts, eventId: 'meal:cam:' + ts, ts, day: key(ts), t: 'Meal', photo: 'data:image/png;base64,x', via: 'photo', lvl }; };

/* ================= TODAY: the numbers ================= */
test('Today: the five parts add up to the number in the ring, for an empty day, a half day and a full day', () => {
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

test('Today: a sentence says the number, ONE big button is the next step, five labelled rows, Day · Week · Month in words', () => {
    for (const [lang, sent, tabs, share] of [
        ['en', /Today you have \d+ of 100 points\./, ['Day', 'Week', 'Month'], 'Share my week'],
        ['de', /Heute hast du \d+ von 100 Punkten\./, ['Tag', 'Woche', 'Monat'], 'Meine Woche teilen'],
        ['es', /Hoy tienes \d+ de 100 puntos\./, ['Día', 'Semana', 'Mes'], 'Compartir mi semana']]) {
        const { api } = page(lang, seeded()); const h = api._html();
        assert.match(h, sent, lang);
        for (const t of tabs) assert.ok(new RegExp('role="tab"[^>]*>' + t + '<').test(h), lang + ' tab in words: ' + t);
        assert.ok(h.includes('<span>' + share + '</span>'), lang + ' the share button has its words');
        assert.equal((h.match(/class="[^"]*\bms-pri\b/g) || []).length, 1, 'one primary button');
        assert.deepEqual((h.match(/data-part="[a-z]+"/g) || []).map(x => x.slice(11, -1)), ['meal', 'water', 'move', 'fast', 'shop'], 'five rows, each named');
        assert.doesNotMatch(h, EMOJI); assert.doesNotMatch(h, /undefined|NaN|\[object/);
        assert.doesNotMatch(h, /data-ms="do" data-k="fast"/, 'no button leaves the room for the fasting page');
    }
    assert.match(page('en', seeded()).api._html(), /Best next step:/);
});

test('Today: an empty day says in words what is missing; over the goal never reads "22 of 20"', () => {
    const empty = page('en', {}).api._html();
    assert.match(empty, /Today you have 0 of 100 points\./); assert.match(empty, /0 of 3 meals\. Not yet\./); assert.match(empty, /0 of 6 glasses/);
    assert.match(empty, /data-ms="do" data-k="meal"/); assert.match(empty, /0 of 55 points/);
    const s = R('my-stats.js');
    assert.match(s, /minutes\. ' \+ C\.MOVE_MIN \+ ' fill this part\.|fill this part\./);
});

test('Today: Week and Month say what each picture shows, and an empty one is a sentence, never an empty picture', () => {
    const e = page('en', {}).api; e.view('w'); const w = e._html();
    assert.match(w, /This week, day by day/); assert.match(w, /class="ms-empty"/); assert.match(w, /The last 8 weeks/);
    assert.match(w, /meals photographed/); assert.match(w, /glasses of water/); assert.match(w, /minutes moved/);
    e.view('m'); const m = e._html();
    assert.match(m, /Every day of this month/); assert.match(m, /The last 6 months/); assert.match(m, /class="ms-empty"/);
    assert.match(m, /The ring around a day shows its points\./);
    const s = page('en', seeded()).api; s.view('w'); const w2 = s._html();
    assert.equal((w2.match(/class="ms-bar[ "]/g) || []).length, 7, 'seven day bars once the week has a point');
    assert.match(w2, /Points out of 100 for each bar\./);
    for (const lang of ['de', 'es']) { const a = page(lang, {}).api; a.view('w'); assert.doesNotMatch(a._html(), /This week|day by day/); a.view('m'); assert.doesNotMatch(a._html(), /Every day|The last/); }
});

test('Today: the buttons use the paths the app already has, and a way out names the room it goes to', () => {
    const s = R('my-stats.js');
    assert.match(s, /LowiCamSheet/); assert.match(s, /water\('cup'\)/); assert.match(s, /undoWater/);
    assert.match(s, /room\('workout'\)/); assert.match(s, /room\('kitchen'\)/);
    assert.match(s, /Go to Workout/); assert.match(s, /Go to Kitchen/);
    assert.doesNotMatch(s, /fetch\(|XMLHttpRequest|sendBeacon/, 'nothing is sent anywhere');
});

/* ================= the look, both rooms ================= */
test('both rooms: every rule lives on the room page, nothing under 14px, no sideways row, the look\'s buttons, reduced motion', () => {
    for (const f of ['my-stats.css', 'cycle-room.css']) {
        const css = R(f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/@keyframes [^{]+\{(?:[^{}]*\{[^}]*\})*\s*\}/g, '');
        const rules = css.replace(/@media[^{]*\{/g, '').split('}').map(x => x.trim()).filter(x => x.includes('{'));
        assert.ok(rules.length > 40, f);
        for (const r of rules) for (const sel of r.split('{')[0].replace(/\([^)]*\)/g, '').split(',')) assert.ok(sel.trim().startsWith('#rdWard3'), f + ': ' + sel.trim().slice(0, 60));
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
