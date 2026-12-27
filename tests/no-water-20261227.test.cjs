/* 27 Dec 2026, the owner: "Like I said, water logging shouldn't be a thing anymore. Nobody does that, and people can abuse it.
   Fasting can also be abused, so let's remove that." and, the same night: "I've seen we have a water tracker, but I don't even know
   if we still have a water tracker in our app."
   What is pinned here (DECISIONS.md "water logging is gone, and Today's day score is meals, moving, shopping"):
   - nothing logs water any more: the bridge's water() and LowiSpirit.water() are closed, the Water page does not open, its door
     and its short link open the plain app;
   - Today (my-stats-core.js, my-stats.js): the day score is meals 70, moving 20, shopping 10; water and the fasting window give
     nothing and are read into no number; three rows; no word about water, glasses, fasting, points, sunbeams or the Ranking in
     English, German and Spanish; the share card has four tiles;
   - a person with old water and fasts stored sees none of it and loses none of it;
   - the companion: water gives her no energy and has no row in her glow list, so a full day is still a full day; her pages, her
     garden and her hints no longer name water;
   - the fasting timer itself stays in the app.
   The older tests of the mechanics behind the switches run with the switches off (tests/fixtures/water-on.cjs). */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const C = require('../my-stats-core.js');
const waterOn = require('./fixtures/water-on.cjs');
const K = require('../spirit-core.js');

const NOW = new Date(2026, 11, 27, 14, 0, 0).getTime();   /* a Sunday afternoon */
const at = (daysAgo, h) => { const d = new Date(NOW); d.setDate(d.getDate() - daysAgo); d.setHours(h == null ? 12 : h, 0, 0, 0); return d.getTime(); };
const key = ts => C.dayKey(ts);
const plate = (ts, lvl) => ({ id: 'cam:' + ts, eventId: 'meal:cam:' + ts, ts, day: key(ts), t: 'Meal', photo: 'data:image/png;base64,x', via: 'photo', lvl });
/* words that must not be on the page any more, in the three languages */
const WATER_WORDS = /\b(water|glass|glasses|wasser|glas|gläser|gläsern|agua|vaso|vasos|sips?|schluck\w*|sorbos?)\b/i;
const FAST_WORDS = /\b(fast|fasting|fasten|fasten-timer|fastenpause|essenspause|ayuno|break from eating|pausa sin comer)\b/i;
const POINT_WORDS = /\b(points?|punkte|punkten|punkt|puntos?)\b/i;
const SUN_WORDS = /sunbeam|sonnenstrahl|rayos? de sol|ranking|rangliste|clasificaci/i;

/* ================= nothing logs water ================= */
test('the bridge: water() saves nothing, pays nothing and leaves what is stored exactly as it was', () => {
    const h = R('index.html');
    const a = h.indexOf('  water(id,kind){'), b = h.indexOf('return g;},', a);
    assert.ok(a > 0 && b > a, 'LowiVitalsBridge.water(id, kind) exists');
    const body = h.slice(a, b + 'return g;}'.length).trim();
    assert.match(body, /^water\(id,kind\)\{\s*const NO_WATER = true; if \(NO_WATER\) return 0;\s*\/\* NO_WATER \*\//, 'the first thing water() does is stop');
    const before = JSON.stringify({ water: { '2026-12-26': 6, '2026-12-27': 2 }, waterEvents: { a: 1 }, hist: [{ s: 1, e: 2 }] });
    const store = { lowi_fast_v1: before }, S = { ledger: [] }, events = [];
    const localStorage = { getItem: k => (store[k] == null ? null : store[k]), setItem: (k, v) => { store[k] = String(v); } };
    const window = { LowiSpiritCore: K, dispatchEvent: e => events.push(e) };
    function CustomEvent(type) { this.type = type; }
    const obj = new Function('S', 'localStorage', 'window', 'CustomEvent', 'today', 'return {' + body + ', complete(){ S.ledger.push({}); return 2; }};')(S, localStorage, window, CustomEvent, () => '2026-12-27');
    for (const k of ['cup', 'sips', 'bottle', undefined]) assert.strictEqual(obj.water('t-' + k, k), 0);
    assert.strictEqual(store.lowi_fast_v1, before, 'old glasses stay stored, untouched');
    assert.strictEqual(S.ledger.length, 0, 'no XP entry'); assert.strictEqual(events.length, 0, 'no event, so nothing reacts');
});

test('LowiSpirit.water() does nothing and says false; no page of today calls it', () => {
    const s = R('spirit.js');
    assert.match(s, /const WATER_OFF = true;\s*function water\(kind\) \{\s*if \(WATER_OFF\) return false;/);
    for (const f of ['my-stats.js', 'redesign-ward.js', 'fridge-kitchen.js', 'cycle-widget.js', 'fast-door.js', 'jelly-talk.js', 'jelly-home.js', 'cam-sheet.js'])
        assert.doesNotMatch(R(f).replace(/\/\*[\s\S]*?\*\//g, ''), /\.water\(|undoWater\(/, f + ' logs no water');
});

test('the Water page: it does not open; ?door=water and the old short link open the plain app', () => {
    const src = R('water-door.js');
    assert.ok(src.includes('var WATER_OFF = true;'));
    const mk = code => { const ctx = { module: { exports: {} }, localStorage: { getItem: () => null }, navigator: { language: 'en' }, document: { documentElement: { lang: 'en' } } }; ctx.globalThis = ctx; vm.createContext(ctx); vm.runInContext(code, ctx); return ctx.module.exports; };
    const off = mk(src);
    assert.strictEqual(off.open(), false); assert.strictEqual(off.isOpen(), false);
    /* the head script of index.html: water is no door */
    const html = R('index.html'), i = html.indexOf('<script>/* 4 Dec 2026 (Emmanuel: "every bubble'), head = html.slice(html.indexOf('>', i) + 1, html.indexOf('</script>', i));
    assert.ok(i > 0); assert.doesNotMatch(head, /water:\[/); assert.match(head, /gap:\["Fasting","door"\]/, 'the fasting timer keeps its door');
    const removed = [], ctx = { location: { search: '?door=water' }, navigator: {}, sessionStorage: { getItem: () => 'water', setItem() { }, removeItem: k => removed.push(k) }, URLSearchParams, document: { documentElement: { classList: { add() { throw new Error('no door class'); } }, setAttribute() { throw new Error('no door attribute'); } }, querySelector: () => null, title: 'LOWiSPIKE' } };
    ctx.window = ctx; vm.runInNewContext(head, ctx);
    assert.strictEqual(ctx.LowiDoor, undefined); assert.deepStrictEqual(removed, ['lowi.door'], 'a Home Screen icon saved from the Water door forgets the door');
    assert.strictEqual(ctx.document.title, 'LOWiSPIKE');
    const page = R('water/index.html');
    assert.match(page, /location\.replace\('\.\.\/'\+\(q\?'\?'\+q:''\)\+location\.hash\)/); assert.doesNotMatch(page, /door=water|Log your water|<title>Water/);
    assert.doesNotMatch(html.match(/<meta name="description" content="[^"]*"/)[0], /water/i, 'the app no longer describes itself as a water tracker');
});

/* ================= Today: the day score ================= */
test('the day score: meals 70 (how many 25, how good 45), moving 20, shopping 10; water and the fasting window give nothing', () => {
    assert.strictEqual(C.WATER_OFF, true); assert.strictEqual(C.FAST_OFF, true);
    const W = C.WEIGHTS;
    assert.deepStrictEqual([W.plates, W.quality, W.move, W.shop, W.water, W.fast], [25, 45, 20, 10, 0, 0]);
    assert.strictEqual(W.plates + W.quality + W.move + W.shop, 100);
    assert.ok(W.quality > W.plates && W.plates > W.move && W.move > W.shop, 'what the app can see counts most: the meals and how good they are, then moving, then shopping');
    assert.deepStrictEqual(C.PARTS, ['meals', 'move', 'shop']);
    assert.strictEqual(C.score({ meals: 3, pcts: [100, 100, 100], moveMin: 20, shop: true }), 100, 'a full day needs no water and no fast');
    assert.strictEqual(C.score({ meals: 0, pcts: [], water: 6, fast: true }), 0, 'six glasses and a kept fast: nothing');
    const day = { meals: 2, pcts: [90, 66], moveMin: 12, shop: false };
    assert.strictEqual(C.score(Object.assign({ water: 6, fast: true }, day)), C.score(day), 'water and a fast change no day');
    assert.strictEqual(C.score({ meals: 3, pcts: [] }), 25); assert.strictEqual(C.score({ meals: 0, pcts: [], moveMin: 10 }), 10); assert.strictEqual(C.score({ meals: 0, pcts: [], shop: true }), 10);
    assert.strictEqual(C.score({ meals: 1, pcts: [90] }), Math.round(25 / 3 + 0.9 * 45));
});

test('the three parts are whole numbers that add up to exactly the number in the ring', () => {
    let seen = 0;
    for (let meals = 0; meals <= 4; meals++) for (const q of [40, 66, 90, 100]) for (const moveMin of [0, 1, 6, 7, 13, 19, 20, 44]) for (const shop of [false, true]) for (const water of [0, 6]) {
        const d = { meals, pcts: meals ? [q] : [], water, moveMin, fast: !!water, shop }, w = C.wholePoints(d), b = C.breakdown(d);
        assert.deepStrictEqual(Object.keys(w), ['meals', 'move', 'shop']); assert.deepStrictEqual(Object.keys(b), ['meals', 'move', 'shop']);
        let sum = 0;
        for (const k of C.PARTS) { assert.ok(Number.isInteger(w[k].got) && w[k].got >= 0 && w[k].got <= w[k].of, k); assert.ok(Math.abs(w[k].got - b[k].got) < 1.01); sum += w[k].got; }
        assert.strictEqual(sum, C.score(d), JSON.stringify(d)); seen++;
    }
    assert.ok(seen > 600);
    assert.strictEqual(C.breakdown({}).meals.of + C.breakdown({}).move.of + C.breakdown({}).shop.of, 100);
});

test('the best next step: the first meal photo, a Move, the other meals, shopping; never water, never the fasting timer', () => {
    assert.strictEqual(C.nextBest({ meals: 0, pcts: [] }), 'meal');
    assert.strictEqual(C.nextBest({ meals: 1, pcts: [90], water: 0 }), 'move');
    assert.strictEqual(C.nextBest({ meals: 1, pcts: [90], moveMin: 20 }), 'meal');
    assert.strictEqual(C.nextBest({ meals: 3, pcts: [90], moveMin: 20 }), 'shop');
    assert.strictEqual(C.nextBest({ meals: 3, pcts: [90], moveMin: 20, shop: true, water: 0, fast: false }), '');
});

test('old days: stored water and fasts are read into no number, and every day is counted with the same weights', () => {
    const water = {}, hist = [];
    for (let i = 0; i < 40; i++) { water[key(at(i))] = 6; hist.push({ s: at(i, 2) - 16 * 36e5, e: at(i, 2), h: 16, g: 16, ok: true }); }
    const fast = { water, hist }, logs = [plate(at(0), 'low'), plate(at(8), 'low'), plate(at(8, 18), 'mid')];
    const withOld = C.collect({ logs, fast, joined: at(40) }, NOW), without = C.collect({ logs, joined: at(40) }, NOW);
    for (const k of Object.keys(withOld.days)) { assert.strictEqual(withOld.days[k].water, 0, k); assert.strictEqual(withOld.days[k].fast, false, k); }
    assert.deepStrictEqual(Object.keys(withOld.days).sort(), Object.keys(without.days).sort(), 'a day with only water or a fast is not a day with something in it');
    for (const view of ['dayView', 'weekView', 'monthView']) assert.deepStrictEqual(JSON.parse(JSON.stringify(C[view](withOld, NOW))), JSON.parse(JSON.stringify(C[view](without, NOW))), view + ' is the same with and without the old water');
    const d = C.dayView(withOld, NOW), w = C.weekView(withOld, NOW), m = C.monthView(withOld, NOW);
    for (const t of [d.tiles, w.tiles, m.tiles]) assert.deepStrictEqual(Object.keys(t).sort(), ['avgPct', 'meals', 'moveMin', 'streak']);
    assert.deepStrictEqual(Object.keys(d.parts).sort(), ['avgPct', 'meals', 'moveMin', 'shop']);
    /* the day eight days ago (two photographed meals, six glasses, a kept fast) is counted by its meals alone, like today */
    const old = m.days.concat(C.monthView(withOld, at(8)).days).find(x => x.key === key(at(8)));
    assert.strictEqual(old.score, C.score({ meals: 2, pcts: [90, 65] }));
    /* the same store with the old switches: the old score saw the water (this is what changed) */
    const OLD = waterOn('my-stats-core.js', ['WATER_OFF', 'FAST_OFF']);
    assert.strictEqual(OLD.collect({ logs, fast }, NOW).days[key(NOW)].water, 6);
    assert.strictEqual(fast.water[key(NOW)], 6, 'collect changes nothing it reads');
});

/* ================= Today: the drawing ================= */
function page(lang, store, canvasTexts) {
    const ls = new Map(Object.entries(store || {}).map(([k, v]) => [k, JSON.stringify(v)]));
    const noop = () => { };
    const g = new Proxy({}, { get: (t, k) => (k === 'measureText' ? s => ({ width: String(s).length * 20 }) : k === 'createLinearGradient' ? () => ({ addColorStop: noop }) : k === 'fillText' ? s => { canvasTexts && canvasTexts.push(String(s)); } : noop), set: () => true });
    const doc = { documentElement: { lang }, addEventListener: noop, querySelector: () => null, querySelectorAll: () => [], createElement: () => ({ getContext: () => g }), hidden: false };
    const win = { document: doc, addEventListener: noop, LowiMyStatsCore: C, localStorage: { getItem: k => (ls.has(k) ? ls.get(k) : null), setItem: (k, v) => ls.set(k, String(v)) } };
    const ctx = vm.createContext({ window: win, document: doc, localStorage: win.localStorage, setInterval: noop, setTimeout: noop, console, Date, Math, JSON, Map, Number, String, Object, Array, Promise, Intl, URL, navigator: {}, getComputedStyle: () => ({}), innerHeight: 800, innerWidth: 390, matchMedia: () => ({ matches: false }) });
    vm.runInContext(R('my-stats.js'), ctx);
    return { api: win.LowiMyStats, ls };
}
/* a person who logged water and fasts for weeks, with meals on the real today and before (the stand-in runs on the real clock) */
function oldPerson() {
    const now = Date.now(), water = {}, hist = [], logs = [];
    for (let i = 0; i < 40; i++) { const t = now - i * 864e5; water[key(t)] = 6; hist.push({ s: t - 16 * 36e5, e: t, h: 16, g: 16, ok: true }); if (i % 2 === 0) logs.push(plate(t, i % 4 ? 'mid' : 'low')); }
    return { 'lowispike.v2': { logs }, lowi_fast_v1: { water, hist, waterEvents: { x: 1 } }, 'lowispike.move.v1': { sessions: [{ ts: now, day: key(now), moved: 700 }] } };
}
const text = h => h.replace(/<svg[\s\S]*?<\/svg>/g, ' ').replace(/<[^>]*>/g, ' ').replace(/&nbsp;|\u00a0/g, ' ');
const labels = h => (h.match(/aria-label="[^"]*"/g) || []).join(' ');

test('Today in English, German and Spanish: no word about water, glasses, fasting, points, sunbeams or the Ranking, in any view', () => {
    for (const lang of ['en', 'de', 'es']) for (const store of [{}, oldPerson()]) {
        const { api } = page(lang, store);
        for (const v of ['d', 'w', 'm']) {
            api.view(v); const h = api._html(), t = text(h) + ' ' + labels(h), where = lang + ' ' + v;
            assert.doesNotMatch(t, WATER_WORDS, where + ': water'); assert.doesNotMatch(t, FAST_WORDS, where + ': fasting');
            assert.doesNotMatch(t, POINT_WORDS, where + ': points'); assert.doesNotMatch(t, SUN_WORDS, where + ': sunbeams or Ranking');
            assert.doesNotMatch(h, /data-(part|k)="(water|fast)"|data-ms="undo"|ms-t-water/, where + ': no water or fasting control');
            assert.doesNotMatch(h, /undefined|NaN|\[object/, where);
            /* XP is named once at most, in the sentence that says the day score is not XP */
            const xp = t.match(/\bXP\b/g) || [];
            assert.ok(v === 'd' ? xp.length === 1 : xp.length === 0, where + ': XP ' + xp.length);
        }
    }
    assert.match(text(page('en', {}).api._html()), /It is not XP\./); assert.match(text(page('de', {}).api._html()), /Mit XP hat er nichts zu tun\./); assert.match(text(page('es', {}).api._html()), /No es XP\./);
});

test('Today: the number has one name, the day score (Tageswert, nota del día), and three rows say how much each counts', () => {
    for (const [lang, sent, name, counts] of [['en', /Your day score: \d+ of 100\./, 'day score', /Counts \d+ of 70</], ['de', /Dein Tageswert: \d+ von 100\./, 'Tageswert', /Zählt \d+ von 70</], ['es', /Tu nota del día: \d+ de 100\./, 'nota del día', /Cuenta \d+ de 70</]]) {
        const { api } = page(lang, oldPerson()); const h = api._html();
        assert.match(h, sent, lang); assert.match(h, counts, lang);
        assert.deepStrictEqual((h.match(/data-part="[a-z]+"/g) || []).map(x => x.slice(11, -1)), ['meal', 'move', 'shop'], lang + ': three rows');
        assert.strictEqual((h.match(/class="[^"]*\bms-pri\b/g) || []).length, 1, lang + ': one primary button');
        const of = (h.match(/<small>[^<]*?(\d+) (?:of|von|de) (\d+)<\/small>/g) || []).map(x => x.match(/(\d+) (?:of|von|de) (\d+)</).slice(1).map(Number));
        assert.strictEqual(of.length, 3); assert.deepStrictEqual(of.map(x => x[1]), [70, 20, 10]);
        const ring = +h.match(/class="ms-rnum">(\d+)</)[1];
        assert.strictEqual(of.reduce((a, x) => a + x[0], 0), ring, lang + ': the rows add up to the ring');
        api.view('w'); assert.ok(api._html().includes(name), lang + ' week names it'); api.view('m'); assert.ok(api._html().includes(name), lang + ' month names it');
        assert.strictEqual((api._html().match(/class="ms-tile /g) || []).length, 4, lang + ': four tiles, no water tile');
    }
    /* the old person: a day with a meal, 11 full minutes moved and six stored glasses reads as its meals and its minutes only */
    const { api } = page('en', oldPerson()); const h = api._html();
    assert.match(h, /11 of 20 minutes/); assert.match(h, /Best next step:/); assert.match(h, /data-ms="do" data-k="move"/);
});

test('Share my week: the picture has four numbers and no glasses, in three languages', () => {
    for (const [lang, score] of [['en', 'of 100, my day score'], ['de', 'von 100, mein Tageswert'], ['es', 'de 100, mi nota del día']]) {
        const drawn = []; const { api } = page(lang, oldPerson(), drawn);
        assert.ok(api.shareCard(), lang + ': a picture is made');
        const all = drawn.join(' | ');
        assert.ok(drawn.includes(score), lang + ': ' + all);
        assert.doesNotMatch(all, WATER_WORDS, lang); assert.doesNotMatch(all, POINT_WORDS, lang); assert.doesNotMatch(all, FAST_WORDS, lang);
    }
    const s = R('my-stats.js');
    assert.match(s, /const tw = \(920 - \(tl\.length - 1\) \* 16\) \/ tl\.length;/, 'the tiles share the width, however many there are');
    assert.doesNotMatch(s.replace(/\/\*[\s\S]*?\*\//g, ''), /LowiFastDoor|LowiSpirit|LowiHomeBloomsV2|lowi:water|lowi:fast/, 'the page asks nothing of water or the fasting timer');
});

/* ================= the companion ================= */
test('her energy: water gives none, food and moving share it 55 : 45, and a good day is still a full day', () => {
    const S = require('../sun-meter.js'), E = S.ENERGY;
    assert.strictEqual(E.water, 0); assert.strictEqual(E.food, 0.55); assert.strictEqual(E.move, 0.45); assert.ok(Math.abs(E.food + E.water + E.move - 1) < 1e-9);
    const now = at(0), day = key(now);
    const logs = [{ ts: now, day, lvl: 'low' }], ledger = [{ ts: now, day, amt: 10, src: 'move', label: 'Move' }];
    const full = S.energy({ now, logs, ledger, water: 0, welcome: 0 });
    assert.ok(full.value >= E.strong, 'a calm meal and a Move: thriving, without one glass (' + full.value + ')'); assert.ok(Math.abs(full.value - 1) < 1e-9);
    assert.strictEqual(S.energy({ now, logs, ledger, water: 6, welcome: 0 }).value, full.value, 'stored glasses change nothing');
    assert.strictEqual(S.energy({ now, logs: [], ledger: [], water: 6, welcome: 0 }).value, E.base, 'six glasses alone: her resting energy');
    assert.strictEqual(S.energy({ now, logs: [], ledger: [{ ts: now, day, amt: 2, src: 'water', label: 'Water logged' }], welcome: 0 }).known.water, false);
    /* with the old weights and no way to log water she could not be full: this is why the weights moved */
    const OLD = waterOn('sun-meter.js').ENERGY;
    assert.ok(OLD.base + (1 - OLD.base) * (OLD.food + OLD.move) < OLD.strong);
});

test('her glow list has no water row, and no plan back to full names a glass', () => {
    global.LowiWorldHealth = global.LowiWorldHealth || require('../world-health-core.js');
    const P = require('../misty-peak.js'), S = require('../sun-meter.js');
    const now = at(0), day = key(now), en = S.energy({ now, logs: [{ ts: now, day, lvl: 'low' }], ledger: [], water: 0, welcome: 0 });
    const r = P.read({ now, cell: { state: 'clear', clear: 1, spike: 0 }, en, wm: { level: 0, tier: 'calm' }, water: 0 });
    assert.ok(r.rows.length >= 4); assert.ok(!r.rows.some(x => x.k === 'water' || x.act === 'water'), 'no water row');
    assert.ok(waterOn('misty-peak.js').read({ now, cell: {}, en, wm: {}, water: 0 }).rows.some(x => x.k === 'water'), 'behind the switch the old row is still there');
    assert.match(R('misty-scale.js'), /const wMax = E\.water > 0 \? /);
});

test('her pages, her garden and her hints no longer name water (EN, DE, ES)', () => {
    for (const f of ['misty-sheet.js', 'misty-hub.js']) assert.match(R(f), /const WATER_OFF = true;/, f);
    assert.match(R('misty-history.js'), /const WATER_OFF = true;\s*if \(!WATER_OFF\) you \+= S\.row\(\{ b: T\('Water'/);
    assert.match(R('misty-sheet.js'), /if \(!WATER_OFF\) r \+= row\(\{ ico: ICO\.water/); assert.match(R('misty-sheet.js'), /\(WATER_OFF \? '' : c\(ICO\.water/);
    assert.match(R('misty-hub.js'), /if \(w && !WATER_OFF\) out\.push/);
    assert.match(R('misty-hub.js'), /WATER_OFF \? T\('Nothing logged yet today\. A meal or a Move makes her stronger\.'/);
    assert.doesNotMatch(R('companion.js'), /She grows with what you log: meals, water/);
    const H = require('../misty-hints.js');
    for (const k of ['weak', 'tired', 't_water', 't_log']) for (const l of ['en', 'de', 'es']) assert.doesNotMatch(H.tr(k, l), WATER_WORDS, k + ' ' + l);
    const G = R('jelly-garden.js');
    for (const l of ['en', 'de', 'es']) {
        const how = G.match(new RegExp(l + ": \\{ bub: [^\\n]*how: '([^']*)'"))[1];
        assert.doesNotMatch(how, WATER_WORDS, l + ' how: ' + how);
    }
    assert.strictEqual((G.match(/note: '[^']*'/g) || []).length, 3); for (const n of G.match(/note: '[^']*'/g)) assert.doesNotMatch(n, /water|Wasser|agua/i, n);
});

test('the inside of the body: water is no part of it, no line thanks water and no tip names a glass; the brain counts no glasses', () => {
    const WH = require('../world-health-core.js'), A = require('../arrival-core.js');
    const now = at(0), day = key(now);
    const meal = { ts: now, day, lvl: 'low' }, glasses = [1, 2, 3, 4].map(i => ({ ts: now + i * 60000, day, amt: 2, src: 'water', label: 'Water logged', eventId: 'w' + i }));
    const withW = WH.dayParts({ logs: [meal], ledger: glasses }, day), noW = WH.dayParts({ logs: [meal], ledger: glasses.map(e => Object.assign({}, e, { src: 'other', label: 'Other' })) }, day);
    assert.strictEqual(withW.water, 0); assert.strictEqual(withW.total, noW.total, 'four old glasses change nothing');
    assert.ok(Math.abs(WH.dayParts({ logs: [meal], ledger: [{ ts: now, day, amt: 90, src: 'move', label: 'Move' }, { ts: now + 60000, day, amt: 5, src: 'macro-goal', eventId: 'macro-goal:a' }, { ts: now + 180000, day, amt: 5, src: 'macro-goal', eventId: 'macro-goal:b' }] }, day).total - 1) < 1e-9, 'a full day is full without water');
    for (const li of [0, 1, 2]) {
        const lines = [WH.forState({ logs: [], ledger: [] }, now, li).line, WH.forState({ logs: [meal], ledger: glasses }, now, li).line, WH.forState({ logs: [{ ts: now, day, lvl: 'high' }], ledger: [] }, now, li).line];
        for (const l of lines) assert.doesNotMatch(l, WATER_WORDS, l);
        for (const t of [{ any: true, water: 4 }, { any: true, water: 2 }, { any: true, water: 0 }, { any: true, good: 1 }, { any: true, spikes: 1, water: 4 }]) assert.doesNotMatch(A.todayLine('brain', t, li), WATER_WORDS, 'brain ' + li);
    }
    assert.match(A.todayLine('brain', { any: true, good: 1 }, 0), /low-spike meal today gave it steady fuel/);
    assert.match(waterOn('arrival-core.js').todayLine('brain', { any: true, water: 4 }, 0), /glasses of water/, 'behind the switch the old line is still there');
});

/* ================= what stays ================= */
test('the fasting timer stays a tool: its page and its door are still there, it just scores nothing on Today and pays no XP', () => {
    const html = R('index.html');
    assert.ok(html.includes('<script src="fast-door.js?v=')); assert.ok(fs.existsSync(path.join(__dirname, '..', 'gap', 'index.html')));
    assert.match(R('fast-door.js'), /LowiFastDoor/);
    assert.match(html, /"fast-edit":1, "macro-goal":1, "rhythm-goal":1\}\)\[src\] === 1\) return 0;\s*\/\* NO_XP \*\//);
    assert.doesNotMatch(R('my-stats.js').replace(/\/\*[\s\S]*?\*\//g, ''), /data-k="fast"|row\('fast'/);
});
