// 20 Dec 2026 (builder stats). The owner: "Sold when someone always takes a picture of everything they eat based on that we should be
// able to predict & estimated how early they'll reach they're goal. Like a stats view how good they've been treating themselves. You know.
// Like the steps app." and "I want someone to enter my app and within a month get healthier".
// Pins: the self-care score (my-stats-core.js), the D / W / M views, the streak, the honest estimate (7 days of data, own weigh-ins only),
// the first-month checks, the drawing (my-stats.js) in EN / DE / ES, and where it lives (the widget room, never Home).
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const C = require('../my-stats-core.js');
/* 27 Dec 2026 (the owner: "water logging shouldn't be a thing anymore ... Fasting can also be abused, so let's remove that"): water
   and the fasting window left the score (my-stats-core.js WATER_OFF, FAST_OFF; tests/no-water-20261227.test.cjs guards the new
   score: meals 70, moving 20, shopping 10). The two tests of the old maths below run the core with both switches off (OLD). */
const OLD = require('./fixtures/water-on.cjs')('my-stats-core.js', ['WATER_OFF', 'FAST_OFF']);
const DAY = 864e5;
const NOW = new Date(2026, 11, 20, 14, 0, 0).getTime();   /* a Sunday afternoon */
const at = (daysAgo, h) => { const d = new Date(NOW); d.setDate(d.getDate() - daysAgo); d.setHours(h == null ? 12 : h, 0, 0, 0); return d.getTime(); };
const key = t => C.dayKey(t);
const plate = (daysAgo, lvl, extra) => { const ts = at(daysAgo); return Object.assign({ id: 'cam:' + ts, eventId: 'meal:cam:' + ts, ts, day: key(ts), t: 'Meal', photo: 'data:image/png;base64,x', via: 'photo', lvl }, extra || {}); };

test('the day score: plates (their LOWiSCORE matters most), water, a Move, the fasting window, shopping; 0..100', () => {
    const C = OLD;   /* 27 Dec 2026: the old maths, behind its switches */
    assert.equal(C.score(null), 0);
    assert.equal(C.score({ meals: 0, pcts: [], water: 0, moveMin: 0 }), 0);
    const full = { meals: 3, pcts: [100, 100, 100], water: 6, moveMin: 20, fast: true, shop: true };
    assert.equal(C.score(full), 100);
    assert.equal(C.score(Object.assign({}, full, { meals: 9, water: 20, moveMin: 300 })), 100, 'capped');
    const W = C.WEIGHTS; assert.equal(W.plates + W.quality + W.water + W.move + W.fast + W.shop, 100);
    assert.ok(W.quality > W.plates && W.quality > W.water && W.quality > W.move, 'the plate score is the biggest part');
    /* the same plates, a better score = a better day */
    assert.ok(C.score({ meals: 2, pcts: [90, 90] }) > C.score({ meals: 2, pcts: [30, 30] }));
    assert.equal(C.score({ meals: 3, pcts: [] }), 20, 'plates without a score still count');
    assert.equal(C.score({ meals: 0, pcts: [], water: 6 }), 15);
});

test('collect reads only what the app keeps: photographed plates, water cups, Move seconds, kept fasts, buys and kitchen checks', () => {
    const C = OLD;   /* 27 Dec 2026: the old maths, behind its switches */
    const d = C.collect({
        logs: [plate(0, 'low'), plate(0, 'high'), { ts: at(0), day: key(at(0)), t: 'typed', lvl: 'low' }, plate(1, 'mid'), null, 'x'],
        fast: { water: { [key(at(0))]: 4, bad: 3 }, hist: [{ s: at(0, 2) - 16 * 36e5, e: at(0, 2), h: 16, g: 16, ok: true }, { s: at(1, 2) - 8 * 36e5, e: at(1, 2), h: 8, g: 14 }] },
        move: { sessions: [{ ts: at(0), day: key(at(0)), moved: 900 }, { ts: at(0), day: key(at(0)), moved: 330 }] },
        kitchen: { buys: [{ ts: at(1), items: [] }] }, proof: { proofs: [{ at: at(2) }] }
    }, NOW);
    const t = d.days[key(NOW)];
    assert.equal(t.meals, 2, 'a typed meal is not a photographed plate');
    assert.deepEqual(t.pcts, [90, 30], 'without the full rule: what lowi-ampel says for the label alone');
    assert.equal(t.water, 4); /* 25 Dec 2026: 900 s + 330 s = 20 min 30 s is 20 full minutes, as the Workout page counts them (was 21, rounded; a tester saw
       "Move 7 of 20 minutes" here and 6 on Workout) */
    assert.equal(t.moveMin, 20); assert.equal(t.fast, true); assert.equal(t.shop, false);
    assert.equal(d.days[key(at(1))].fast, false, 'an 8 h fast under its 14 h goal is not kept');
    assert.equal(d.days[key(at(1))].shop, true); assert.equal(d.days[key(at(2))].shop, true);
    assert.equal(d.days[key(at(1))].pcts[0], 65);
    /* the app's own LOWiSCORE wins when given */
    const d2 = C.collect({ logs: [plate(0, 'low')], pct: () => 97 }, NOW);
    assert.deepEqual(d2.days[key(NOW)].pcts, [97]);
    /* broken data never throws */
    assert.doesNotThrow(() => C.collect({ logs: 'x', fast: 5, move: null, kitchen: [], proof: 'y', body: 3, fy: 1 }, NOW));
    assert.doesNotThrow(() => C.collect(null, NOW));
});

test('the streak counts days in a row with a photographed plate; today still open counts from yesterday', () => {
    const logs = [plate(1, 'low'), plate(2, 'low'), plate(3, 'low'), plate(5, 'low')];
    assert.equal(C.streak(C.collect({ logs }, NOW), NOW), 3);
    assert.equal(C.streak(C.collect({ logs: logs.concat(plate(0, 'high')) }, NOW), NOW), 4);
    assert.equal(C.streak(C.collect({ logs: [] }, NOW), NOW), 0);
});

test('D: the ring is today, the week line runs Monday to Sunday, days before the first day and future days have no score', () => {
    const d = C.collect({ logs: [plate(0, 'low')], joined: at(2) }, NOW);
    const v = C.dayView(d, NOW);
    assert.equal(v.score, C.score(d.days[key(NOW)]));
    assert.equal(v.week.length, 7); assert.equal(new Date(v.week[0].t).getDay(), 1, 'Monday first');
    assert.ok(v.week[6].today);
    assert.equal(v.week[0].score, null, 'before the first day: empty, not a zero');
    assert.equal(v.week[4].score, 0, 'a day of the account with nothing logged is a real zero');
    const mid = C.dayView(d, at(3)); assert.ok(mid.week.slice(4).every(x => x.future && x.score === null));
    assert.deepEqual(Object.keys(v.tiles).sort(), ['avgPct', 'meals', 'moveMin', 'streak']);   /* 27 Dec 2026: was five, with 'water'; no water number is made any more */
});

test('W: this week against last week, 7 bars, the last 8 weeks', () => {
    const logs = []; for (let i = 0; i < 14; i++) logs.push(plate(i, i < 7 ? 'low' : 'high'));
    const d = C.collect({ logs }, NOW), v = C.weekView(d, NOW);
    assert.equal(v.days.length, 7); assert.equal(v.weeks.length, 8);
    assert.ok(v.avg > v.last, 'better plates this week'); assert.equal(v.delta, v.avg - v.last);
    assert.equal(v.tiles.meals, 7);
    /* without last week: no arrow */
    const fresh = C.collect({ logs: [plate(0, 'low')], joined: at(0) }, NOW), w2 = C.weekView(fresh, NOW);
    assert.equal(w2.last, null); assert.equal(w2.delta, null);
});

test('M: a calendar of the month (Monday first), best days at 80 and more, the last 6 months', () => {
    const logs = []; for (let i = 0; i < 20; i++) logs.push(plate(i, 'low'), plate(i, 'low'), plate(i, 'low'));
    const fast = { water: {}, hist: [] }; for (let i = 0; i < 20; i++) { fast.water[key(at(i))] = 6; if (i % 2 === 0) fast.hist.push({ s: at(i, 2) - 16 * 36e5, e: at(i, 2), h: 16, g: 16, ok: true }); }
    const move = { sessions: [] }; for (let i = 0; i < 20; i += 2) move.sessions.push({ ts: at(i), day: key(at(i)), moved: 1500 });
    const d = C.collect({ logs, fast, move }, NOW), v = C.monthView(d, NOW);
    assert.equal(v.days.length, 31); assert.equal(v.lead, 1, '1 December 2026 is a Tuesday');
    assert.ok(v.best > 0); assert.ok(v.days.filter(x => x.best).every(x => x.score >= C.BEST));
    assert.ok(v.days.slice(20).every(x => x.future && !x.best));
    assert.equal(v.months.length, 6);
});

test('the estimate: plates need 7 days of photos; then a straight line through the last 28 days, never a promise', () => {
    assert.deepEqual(C.predict(C.collect({ logs: [plate(0, 'low')] }, NOW), NOW), { kind: 'plates', goal: 80, state: 'need', have: 1 });
    /* rising: high plates two weeks ago, mid, then low lately */
    const rising = []; for (let i = 0; i < 14; i++) rising.push(plate(i, i > 9 ? 'high' : 'mid'));
    const r = C.predict(C.collect({ logs: rising }, NOW), NOW);
    assert.equal(r.state, 'date'); assert.ok(r.days > 0 && r.at > NOW);
    const flat = []; for (let i = 0; i < 10; i++) flat.push(plate(i, 'mid'));
    assert.equal(C.predict(C.collect({ logs: flat }, NOW), NOW).state, 'flat');
    const good = []; for (let i = 0; i < 10; i++) good.push(plate(i, 'low'));
    const g = C.predict(C.collect({ logs: good }, NOW), NOW); assert.equal(g.state, 'reached'); assert.equal(g.now, 90);
    /* falling never gives a date */
    const falling = []; for (let i = 0; i < 12; i++) falling.push(plate(i, i > 6 ? 'low' : 'high'));
    assert.notEqual(C.predict(C.collect({ logs: falling }, NOW), NOW).state, 'date');
});

test('the weight estimate uses only their own weigh-ins and their own goal', () => {
    const w = []; for (let i = 21; i >= 0; i -= 3) w.push({ ts: at(i), kg: 90 - (21 - i) * 0.1 });
    const body = { weights: w, journey: { goalKg: 85, unit: 'kg' } };
    const p = C.predict(C.collect({ body }, NOW), NOW);
    assert.equal(p.kind, 'weight'); assert.equal(p.state, 'date'); assert.equal(p.goalKg, 85);
    assert.equal(p.nowKg, 87.9); assert.ok(Math.abs(p.days - 29) <= 1, 'about 0.1 kg a day, 2.9 kg to go: ' + p.days);
    /* too few weigh-ins: it asks for them, it does not guess */
    assert.equal(C.predict(C.collect({ body: { weights: w.slice(-2), journey: body.journey } }, NOW), NOW).state, 'need');
    /* moving away from the goal: no date */
    const up = w.map((x, i) => ({ ts: x.ts, kg: 88 + i * 0.2 }));
    assert.equal(C.predict(C.collect({ body: { weights: up, journey: body.journey } }, NOW), NOW).state, 'flat');
    /* no goal set: the plate goal */
    assert.equal(C.predict(C.collect({ body: { weights: w } }, NOW), NOW).kind, 'plates');
});

test('the first month: Day N of 30 and three checks; gone from day 31', () => {
    const d = C.collect({ logs: [plate(0, 'low')], joined: at(9), kitchen: { buys: [{ ts: at(0) }] }, fy: { [key(NOW)]: 1 } }, NOW);
    assert.deepEqual(C.firstMonth(d, NOW), { day: 10, checks: { photo: true, shop: true, fy: true } });
    assert.deepEqual(C.firstMonth(C.collect({}, NOW), NOW), { day: 1, checks: { photo: false, shop: false, fy: false } }, 'a new person: day 1');
    assert.equal(C.firstMonth(C.collect({ joined: at(30) }, NOW), NOW), null);
    assert.equal(C.firstMonth(C.collect({ ledger: [{ ts: at(45), amt: 5 }] }, NOW), NOW), null, 'the oldest real action sets the first day');
});

/* ---------- the drawing, in a small stand-in for the browser ---------- */
function page(lang, store) {
    const ls = new Map(Object.entries(store || {}).map(([k, v]) => [k, JSON.stringify(v)]));
    const noop = () => { };
    const doc = { documentElement: { lang }, addEventListener: noop, querySelector: () => null, querySelectorAll: () => [], createElement: () => ({}), hidden: false };
    const win = { document: doc, addEventListener: noop, LowiMyStatsCore: C, localStorage: { getItem: k => (ls.has(k) ? ls.get(k) : null), setItem: (k, v) => ls.set(k, String(v)) } };
    const ctx = vm.createContext({ window: win, document: doc, localStorage: win.localStorage, setInterval: noop, setTimeout: noop, console, Date, Math, JSON, Map, Number, String, Object, Array, Promise, Intl, URL, navigator: {}, getComputedStyle: () => ({}), innerHeight: 800, innerWidth: 390, matchMedia: () => ({ matches: false }) });
    vm.runInContext(R('my-stats.js'), ctx);
    return { api: win.LowiMyStats, ls };
}
test('the drawing: today (XP and three things), my week and my month in English, German and Spanish, the estimate sentence', () => {
    /* 28 Dec 2026 (the owner: "so confusing, and 8-year-olds doesn't understand it ... the day scores at 0 the whole time ... remove the
       Share My Week"): the ring, the day score, the Day tab and the share button are gone; one page with today's XP, three things that
       fill up, and a sticker chart for the week or squares for the month */
    const logs = []; for (let i = 0; i < 12; i++) logs.push(plate(i, i < 4 ? 'low' : 'mid'));
    { const ts = Date.now(); logs.push({ id: 'cam:' + ts, eventId: 'meal:cam:' + ts, ts, day: key(ts), t: 'Meal', photo: 'data:image/png;base64,x', via: 'photo', lvl: 'low' }); }
    { const { api } = page('en', { 'lowispike.v2': { logs: [] } }); const w0 = api._html();
      /* 29 Dec 2026 (the owner: "The shopping thing ... it doesn't make sense that it's there every day"): two things a day, so two rows. Before: 3 rows, 21 boxes, "3 things for today", a Shop card */
      assert.equal((w0.match(/class="ms-c( |")/g) || []).length, 14, 'an empty week is 2 rows of 7 open boxes'); assert.equal((w0.match(/class="ms-c full/g) || []).length, 0); assert.match(w0, /0 food photos/); }
    for (const [lang, today, week, month, goal] of [['en', '2 things for today', 'My week', 'My month', 'Your goal'], ['de', '2 Dinge für heute', 'Meine Woche', 'Mein Monat', 'Dein Ziel'], ['es', '2 cosas para hoy', 'Mi semana', 'Mi mes', 'Tu meta']]) {
        const { api } = page(lang, { 'lowispike.v2': { logs } });
        assert.ok(api, 'LowiMyStats is there');
        const w = api._html();
        assert.ok(w.includes(today), lang + ' today'); assert.ok(w.includes('>' + week + '<') && w.includes('>' + month + '<'), lang + ' switch');
        assert.doesNotMatch(w, /data-ms="share"/); assert.match(w, /role="tablist"/);
        assert.equal((w.match(/class="ms-c( |")/g) || []).length, 14, lang + ' sticker chart');
        api.view('m'); const m = api._html(); assert.ok((m.match(/class="ms-cal[ "]/g) || []).length >= 28, lang + ' calendar'); assert.ok(m.includes(goal), lang + ' estimate');
        for (const h of [w, m]) { assert.doesNotMatch(h, /undefined|NaN|\[object/); }
    }
});
test('a new person sees what to do, and in the month the "7 days" line, not a guess', () => {
    const { api } = page('en', {});
    const d = api._html();
    /* 28 Dec 2026: "Day 1 of your first month" is gone with the day score; today itself says what to do, with one button for each thing */
    assert.match(d, /<b>0<\/b> <i>XP<\/i>/); assert.match(d, /Post a photo of your food to start\./);
    assert.match(d, /data-ms="do" data-k="meal"/); assert.match(d, /data-part="move"/); assert.doesNotMatch(d, /data-part="shop"|data-k="shop"/); assert.doesNotMatch(d, /data-k="fy"/);
    api.view('m'); const h = api._html();
    assert.match(h, /Photograph your meals on 7 days and I can estimate when you get there\./);
    assert.doesNotMatch(h, /At this pace/);
});
test('the For You check is kept on this phone only, at most 60 days', () => {
    const { api, ls } = page('en', {});
    for (let i = 70; i >= 0; i--) api._markFy(at(i));
    const o = JSON.parse(ls.get('lowi.mystats.fy.v1')); assert.equal(Object.keys(o).length, 60); assert.ok(o[key(NOW)]);
    assert.doesNotMatch(R('my-stats.js'), /lowispike\.mystats/, 'not a lowispike.* key: it does not travel with the account');
});

/* ---------- where it lives and what it never does ---------- */
test('it lives at the top of the widget room, never on Home; the files are loaded and cached', () => {
    const ward = R('redesign-ward.js');
    /* changed 24 Dec 2026 (frame, the owner: "make it an interface ... a little menu bar where you can switch"): My days is the Today
       room, the first room of the bar, mounted into that room's slot */
    assert.match(ward, /if \(room === 'days'\) call\('LowiMyStats', 'mount', slot\);/);
    assert.match(ward, /const ROOMS = \['days', /);
    const ix = R('index.html'), line = ix.split('\n').find(l => l.includes('my-stats.js'));
    assert.ok(line && line.includes('my-stats-core.js') && line.includes('my-stats.css'));
    const v = (ix.match(/cave-gifts\.js\?v=([\w-]+)/) || [])[1]; assert.ok(v && line.includes('?v=' + v), 'same build id as its neighbours');
    assert.ok(ix.indexOf('my-stats-core.js') < ix.indexOf('my-stats.js?'), 'core first');
    assert.match(R('sw.js'), /STATIC\.push\("my-stats-core\.js", "my-stats\.js", "my-stats\.css"\)/);
    const js = R('my-stats.js'), css = R('my-stats.css');
    assert.doesNotMatch(js, /tab-home|LowiJellyHome|#home/i, 'nothing on Home');
    assert.ok(css.split('\n').filter(l => /\{/.test(l) && !/^\s*(@|from|to)/.test(l) && !/^\s*\/\*/.test(l)).every(l => /#rdWard3/.test(l)), 'every rule is inside the widget room');
    assert.match(css, /prefers-reduced-motion:reduce/);
});
test('viewing pays no XP and sends nothing anywhere', () => {
    const js = R('my-stats.js') + R('my-stats-core.js');
    assert.doesNotMatch(js, /award\(|awardWith|LowiHost\.award|\.complete\(/);
    assert.doesNotMatch(js, /fetch\(|XMLHttpRequest|supabase|sendBeacon/i);
    assert.doesNotMatch(js, /glucose|mg\/dl|mmol|diagnos|guarantee/i, 'no medical numbers or promises');
});
