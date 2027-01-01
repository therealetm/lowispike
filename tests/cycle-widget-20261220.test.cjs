/* 20 Dec 2026, the owner: "Bring back the cycle for woman in widget for girls with pms. Go inform yourself how we can help them the
   best. For example when to eat what ... check the best period apps and what they do and let's do it better."
   The cycle widget (cycle-widget.js) and its pure rules (cycle-food-core.js): who sees it, the plain-word phase, period started / ended,
   the feelings, "Eat today" from the app's own recipes, the sweet swap, the one-step Back, and the medical boundaries. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const X = require('../cycle-food-core.js');
const Wd = require('../cycle-widget.js');
const Care = require('../cycle-care-core.js');

const pad = n => String(n).padStart(2, '0');
const TODAY = '2026-12-20';
const st = (g, cyc) => ({ user: { gender: g }, health: { cyc: cyc || { days: {} } } });
const model = (ph, day, extra) => Object.assign({ has: true, day, len: 28, plen: 5, ph, last: X.addK(TODAY, 1 - day), from: '2027-01-08', to: '2027-01-12', lateBy: 0, lens: [] }, extra || {});
const ctx = (o) => Object.assign({ st: st('f'), on: true, m: model('luteal', 24), days: {}, today: TODAY, lang: 'en', img: id => 'data:image/webp;base64,' + id, say: null, note: '' }, o || {});

test('who sees it: everyone with a profile except "man", and not after "Not for me"', () => {
    assert.strictEqual(X.canShow(st('f')), true);
    assert.strictEqual(X.canShow(st('x')), true);
    assert.strictEqual(X.canShow(st('')), true);
    assert.strictEqual(X.canShow(st('m')), false);
    assert.strictEqual(X.canShow(st('m', { days: {}, show: true })), false, 'never for men, even with an old yes');
    assert.strictEqual(X.canShow(st('f', { days: {}, na: 1 })), false);
    assert.strictEqual(X.canShow(null), false);
    assert.strictEqual(X.canShow({}), false);
    assert.strictEqual(Wd.render(ctx({ st: st('m') })), '', 'a man gets no widget at all');
});

test('the phase is said in plain words', () => {
    assert.deepStrictEqual(X.PHASES, ['period', 'after', 'middle', 'before']);
    assert.strictEqual(X.phaseOf(model('menstrual', 2), {}, TODAY), 'period');
    assert.strictEqual(X.phaseOf(model('follicular', 8), {}, TODAY), 'after');
    assert.strictEqual(X.phaseOf(model('ovulation', 14), {}, TODAY), 'middle');
    assert.strictEqual(X.phaseOf(model('luteal', 24), {}, TODAY), 'before');
    assert.strictEqual(X.phaseOf({ has: false }, {}, TODAY), '');
    for (const lg of ['en', 'de', 'es']) for (const p of X.PHASES) assert.ok(Wd.STR[lg].P[p], lg + ' ' + p);
    const h = Wd.render(ctx());
    assert.match(h, /Before your period/);
    /* 24 Dec 2026 (rooms redesign, the owner: "An 80-year-old person would know how to use it, and an 8-year-old"): the day is said
       as "Day 24 of your cycle" with one line that explains what day 1 is; "of about 28" read like a score */
    assert.match(h, /Day 24 of your cycle/); assert.match(h, /Day 1 is the first day of your period\. A cycle is about 28 days for you\./);
    assert.match(h, /data-cyw-ph="before"/);
    assert.match(Wd.render(ctx({ lang: 'de' })), /Vor der Periode/);
    assert.match(Wd.render(ctx({ lang: 'es' })), /Antes de la regla/);
});

test('one tap: Period started outside the period, Period ended inside it, Still on my period undoes an end', () => {
    assert.match(Wd.render(ctx()), /data-cyw="start"/);
    const m = model('menstrual', 3);
    /* 24 Dec 2026 (rooms redesign): every button says in words whose period and when: "My period ended" */
    assert.match(Wd.render(ctx({ m })), /data-cyw="end"[^>]*>(?:<svg[\s\S]*?<\/svg>)?<span>My period ended/);
    const days = X.markEnd({ [m.last]: { p: 'med' } }, m.last, TODAY, false);
    assert.strictEqual(days[TODAY].pe, 1);
    assert.strictEqual(days[X.addK(TODAY, -1)].p, 'light', 'the days of the period without an entry count as light days');
    assert.strictEqual(days[m.last].p, 'med', 'logged days stay as they were');
    assert.strictEqual(X.phaseOf(m, days, TODAY), 'after', 'ended: the estimated period days are over');
    assert.match(Wd.render(ctx({ m, days })), /data-cyw="still"/);
    const undone = X.markEnd(days, m.last, TODAY, true);
    assert.ok(!undone[TODAY] || !undone[TODAY].pe);
    assert.strictEqual(X.phaseOf(m, undone, TODAY), 'period');
    /* day 1 of the period: the one tap is "Period ended" */
    assert.match(Wd.render(ctx({ m: model('menstrual', 1), days: {} })), /data-cyw="end"/);
});

test('the six feelings write the existing check-in (cycle-care-core.js) and read back', () => {
    assert.deepStrictEqual(X.FEELS, ['cramps', 'bloat', 'crave', 'low', 'tired', 'good']);
    let d = {};
    for (const f of ['cramps', 'bloat', 'crave', 'low', 'tired']) d = Care.applyFeel(d, f);
    assert.deepStrictEqual(X.feelsOn(d).sort(), ['bloat', 'cramps', 'crave', 'low', 'tired']);
    assert.deepStrictEqual(X.feelsOn(Care.applyFeel(d, 'good')), ['good'], '"Good" clears the not-great answers');
    const h = Wd.render(ctx({ days: { [TODAY]: { sym: ['crave'] } } }));
    assert.match(h, /data-v="crave" aria-pressed="true"/);
    assert.strictEqual((h.match(/data-cyw="feel"/g) || []).length, 6);
});

test('Eat today: three of the app\'s own recipes with their own photos, by what she says first, the phase second', () => {
    const html = R('index.html');
    const bookId = n => 'rb_' + String(n).toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/[^a-z]+/g, '_').replace(/^_|_$/g, '');
    const names = [...html.slice(html.indexOf('const RECIPE_BOOK = ['), html.indexOf('const FOOD_IMG')).matchAll(/n:"([^"]+)"/g)].map(m => bookId(m[1]));
    const P = require('../eat-pics.js'), imgLine = html.split('\n').find(l => l.startsWith('const FOOD_IMG = {'));
    for (const k of Object.keys(X.FOODS)) {
        const id = X.FOODS[k].id;
        assert.ok(names.indexOf(id) >= 0, id + ' is a recipe of the book');
        /* changed 1 Jan 2027: the painted pictures are gone; each idea has its place for a new one (eat-pics.js), until then the page shows its food icon */
        assert.ok(P.OLD[id], id + ' has a place for its new picture'); assert.ok(imgLine.startsWith('const FOOD_IMG = {};'));
        assert.strictEqual(X.FOODS[k].n.length, 3); assert.strictEqual(X.FOODS[k].t.length, 3);
    }
    for (const ph of X.PHASES.concat([''])) for (let i = 0; i < 9; i++) {
        const day = X.addK(TODAY, i), p = X.pick(ph, [], day);
        assert.strictEqual(p.foods.length, 3, ph + ' ' + day);
        assert.strictEqual(new Set(p.foods.map(f => f.k)).size, 3);
        assert.ok(p.foods.filter(f => X.FOODS[f.k].sweet).length <= 1, 'at most one sweet idea on an ordinary day');
        assert.deepStrictEqual(X.pick(ph, [], day), p, 'the same three all day');
    }
    /* what she says wins over the phase */
    assert.strictEqual(X.pick('after', ['cramps'], TODAY).key, 'cramps');
    assert.ok(X.pick('after', ['cramps'], TODAY).foods.some(f => f.k === 'broth' || f.k === 'salmon'));
    /* bloating: water first, nothing salty */
    for (let i = 0; i < 9; i++) { const p = X.pick('period', ['bloat'], X.addK(TODAY, i)); assert.strictEqual(p.foods[0].k, 'water'); assert.ok(p.foods.every(f => X.SALTY.indexOf(f.k) < 0)); }
    /* period: something warm or iron-rich; before the period: a sweet swap */
    assert.ok(X.pick('period', [], TODAY).foods.some(f => ['broth', 'burger', 'turkey', 'salmon', 'custard'].indexOf(f.k) >= 0));
    assert.ok(X.pick('before', [], TODAY).swap);
    assert.strictEqual(X.pick('after', [], TODAY).swap, null);
    const cr = X.pick('middle', ['crave'], TODAY);
    assert.strictEqual(cr.foods.filter(f => X.FOODS[f.k].sweet).length, 2); assert.ok(cr.swap && X.FOODS[cr.swap.k].sweet);
    assert.ok(cr.foods.every(f => f.k !== cr.swap.k), 'the swap is not one of the three');
    /* drawn: photos, a tap opens the recipe */
    const h = Wd.render(ctx());
    assert.strictEqual((h.match(/class="cyw-food[^"]*" data-cyw="food" data-id="rb_/g) || []).length, 4, 'three foods and the sweet swap');
    assert.match(h, /<img src="data:image\/webp;base64,rb_/);
    assert.match(h, /Instead of /);
});

test('the companion says one gentle line only right after she taps a feeling', () => {
    for (const f of X.FEELS) { const s = X.sayFor(f); assert.ok(s && s.length === 3, f); for (const t of s) assert.ok(t.length <= 50, t); }
    assert.doesNotMatch(Wd.render(ctx()), /cyw-say/);
    assert.match(Wd.render(ctx({ say: { feel: 'crave', t: 'Sweet is fine.' } })), /class="cyw-say" role="status"/);
    const src = R('cycle-widget.js');
    assert.ok(/case 'feel':[\s\S]*?const line = !was && X\.sayFor\(v\)/.test(src), 'only when a feeling is turned on');
    assert.doesNotMatch(src, /setInterval\([^)]*say/, 'never on a timer of its own');
});

test('the doctor line comes once, gently, on a cramps day only', () => {
    assert.doesNotMatch(Wd.render(ctx()), /cyw-doc/);
    const h = Wd.render(ctx({ days: { [TODAY]: { sym: ['cramps'] } } }));
    assert.strictEqual((h.match(/class="cyw-doc"/g) || []).length, 1);
    assert.match(h, /A doctor can help/);
});

test('medical boundaries: no fertility, ovulation, hormone or blood sugar words, no promises, not birth control said in every language', () => {
    const copy = JSON.stringify([Wd.STR, X.WHY, X.SAY, Object.keys(X.FOODS).map(k => [X.FOODS[k].n, X.FOODS[k].t, X.FOODS[k].instead || []])]);
    assert.doesNotMatch(copy, /fertil|fruchtbar|f[eé]rtil|ovulat|eisprung|ovulaci|pregnan|schwanger|embaraz|hormon|glucose|blutzucker|glucosa|insulin|diagnos|cure|heilt|cura\b|guarantee|garant/i);
    assert.match(Wd.STR.en.note, /not birth control/); assert.match(Wd.STR.de.note, /keine Verhütung/); assert.match(Wd.STR.es.note, /anticonceptivo/);
    for (const k of Object.keys(X.WHY)) assert.strictEqual(X.WHY[k].length, 3, k);
    const keys = Object.keys(Wd.STR.en);
    for (const lg of ['de', 'es']) assert.deepStrictEqual(Object.keys(Wd.STR[lg]), keys, lg + ' has every line');
});

test('not tracking yet: one question and two answers; Not for me uses the existing switch', () => {
    const h = Wd.render(ctx({ on: false }));
    /* 24 Dec 2026 (rooms redesign): the question in plain words, with what she gets and where to turn it back on */
    assert.match(h, /Do you want to track your period\?/); assert.match(h, /turn it back on in Settings/);
    assert.match(h, /data-cyw="on"/); assert.match(h, /data-cyw="no"/);
    assert.doesNotMatch(h, /cyw-foods/);
    const src = R('cycle-widget.js');
    /* 25 Dec 2026: after the frame is told, Today says in one line where the page went (hiddenNote); before, the jump came without a word */
    assert.ok(src.includes("case 'no': if (c) c.na = 1; if (C.setShow) C.setShow(false); paint(); announce(); hiddenNote(); return true;"), '24 Dec 2026: and the frame is told, so the Cycle tab goes');
    assert.ok(src.includes("case 'on': if (c) delete c.na; if (C.setShow) C.setShow(true);"));
});

test('data stays in the cycle store: no new store, no XP of its own, no server', () => {
    const src = R('cycle-widget.js') + R('cycle-food-core.js');
    assert.doesNotMatch(src, /localStorage\.setItem|sessionStorage\.setItem|indexedDB/);
    assert.doesNotMatch(src, /\baward\(|awardX|S\.xp|xp-tap|fetch\(|supabase|\.from\(/i);
    assert.ok(R('cycle-widget.js').includes('C.save()'), 'saves go through LowiCycle');
});

test('Back is one step: a recipe or My cycle opened from the widget closes alone, the widget room stays', () => {
    const src = R('cycle-widget.js');
    assert.ok(src.includes("W.addEventListener('keydown', onKey, true)"), 'read before the widget room (window, capture)');
    assert.ok(/function onKey\(e\)[\s\S]*?e\.key !== 'Escape'[\s\S]*?stopImmediatePropagation[\s\S]*?R2\.pageBack/.test(src));
    assert.ok(/case 'food':[\s\S]*?if \(ok\) watch\(\)/.test(src));
});

test('the widget room lists it first and draws it from cycle-widget.js; it is loaded and cached', () => {
    const ward = R('redesign-ward.js');
    /* changed 24 Dec 2026 (frame, the owner: "make it an interface ... a little menu bar where you can switch"): Cycle is a room of the
       bar (the last of the four), listed only while the widget would draw something, and still drawn from cycle-widget.js */
    assert.ok(ward.includes("const ROOMS = ['days', 'kitchen', 'move', 'cycle'];"));
    assert.ok(ward.includes("const rooms = () => ROOMS.filter(k => k !== 'cycle' || cycleOn());"));
    assert.ok(ward.includes("slot.innerHTML = tryv(() => C.html(), '');"));
    const html = R('index.html');
    const line = html.split('\n').find(l => l.includes('cycle-widget.js'));
    assert.ok(line && /cycle-food-core\.js\?v=([\w-]+)".*cycle-widget\.js\?v=\1"/.test(line));
    const i = html.indexOf(line), j = html.indexOf('<script src="birthday.js');
    /* in the block before birthday.js, above the chain of lines other tests pin right before it (friends-aquarium-3d, her-needs,
       kitchen-proof, friends-aquarium, share-in, chat-card-companion) */
    assert.ok(i > 0 && j > i && html.slice(i, j).split('\n').length <= 9, 'in the block before birthday.js');
    assert.ok(html.slice(i).split('\n')[1].startsWith('<script src="friends-aquarium-3d.js'));
    assert.ok(R('sw.js').includes('STATIC.push("cycle-food-core.js", "cycle-widget.js");'));
});

test('ring: four arcs that cover the whole cycle, the period first', () => {
    for (const len of [21, 26, 28, 35, 45]) {
        const a = X.arcs({ len, plen: 5 });
        assert.deepStrictEqual(a.map(x => x[0]), X.PHASES);
        assert.strictEqual(a[0][1], 0); assert.strictEqual(a[3][2], len);
        for (let k = 1; k < 4; k++) assert.strictEqual(a[k][1], a[k - 1][2]);
    }
    assert.match(Wd.render(ctx()), /<svg class="cyw-svg"[^>]*aria-hidden="true"/);
});

test('reduced motion: the small press feedback is off', () => {
    /* 24 Dec 2026 (rooms redesign): the room's rules moved out of cycle-widget.js into cycle-room.css */
    assert.match(R('cycle-room.css'), /@media \(prefers-reduced-motion:reduce\)\{#rdWard3 \.cyr \.cyw-b,#rdWard3 \.cyr \.cyw-chip,#rdWard3 \.cyr \.cyw-food,#rdWard3 \.cyr \.cyw-d span\{transition:none\}/);
    assert.doesNotMatch(R('cycle-widget.js'), /const CSS = /);
});

test('local days never shift: addK and endedSince walk calendar days', () => {
    assert.strictEqual(X.addK('2026-12-31', 1), '2027-01-01');
    assert.strictEqual(X.addK('2026-03-29', 1), '2026-03-30');
    assert.strictEqual(X.addK('2026-10-25', -1), '2026-10-24');
    assert.strictEqual(X.endedSince({ '2026-12-19': { pe: 1 } }, '2026-12-16', TODAY), '2026-12-19');
    assert.strictEqual(X.endedSince({ '2026-12-10': { pe: 1 } }, '2026-12-16', TODAY), '', 'an end before this start does not count');
    assert.strictEqual(pad(3), '03');
});

test('a page opened from the widget is never thrown away by a redraw: its wrap moves after the widget first', () => {
    const src = R('cycle-widget.js');
    assert.ok(/function lift\(sec\)[\s\S]*?querySelectorAll\('\.w3-popwrap'\)[\s\S]*?sec\.after\(/.test(src));
    assert.ok(/function paint\(\)[\s\S]*?lift\(sec\);[\s\S]*?sec\.outerHTML = h/.test(src), 'paint lifts before it redraws');
    assert.ok(/function watch\(\)[\s\S]*?setTimeout\(\(\) => lift\(\)/.test(src));
});
