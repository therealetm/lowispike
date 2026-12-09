/* 9 Dec 2026: "My day" (meal-day.js), a whole day of meals entered in the evening without a photo, and the meal time bug behind
   it: a meal entered for an earlier time was refused as "already logged" when the same food had been logged at a nearby CLOCK
   time (mealDup compared Date.now(), not the time she picked). */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const M = require('../meal-day.js');
const html = read('index.html');
const H = 36e5, MIN = 6e4;
const at = (h, m, back) => { const d = new Date(2026, 11, 9, 20, 30); d.setDate(d.getDate() - (back || 0)); d.setHours(h, m, 0, 0); return d.getTime(); };
const NOW = at(20, 30);

test('the four times of day carry their clock time; times still to come are marked', () => {
    const noon = at(13, 0), s = M.slots(noon, 0);
    assert.deepStrictEqual(s.map(x => x.k), ['breakfast', 'lunch', 'afternoon', 'dinner']);
    assert.deepStrictEqual(s.map(x => x.time), ['08:00', '12:30', '15:30', '19:00']);
    assert.deepStrictEqual(s.map(x => x.future), [false, false, true, true]);
    assert.ok(M.slots(noon, 1).every(x => !x.future), 'yesterday is all in the past');
    assert.strictEqual(new Date(M.slots(noon, 1)[3].at).getDate(), 8, 'yesterday is the day before');
});

test('the next free time of day is picked already, so a day is type, Save, type, Save', () => {
    assert.strictEqual(M.pickDefault(NOW, 0, []), 'breakfast');
    assert.strictEqual(M.pickDefault(NOW, 0, [{ t: 'Bread', ts: at(8, 0) }]), 'lunch');
    assert.strictEqual(M.pickDefault(NOW, 0, [{ t: 'Bread', ts: at(8, 0) }, { t: 'Soup', ts: at(12, 30) }]), 'afternoon');
    assert.strictEqual(M.pickDefault(NOW, 0, [{ t: 'Soup', ts: at(19, 0) }]), 'exact', 'after dinner: the exact time');
    assert.strictEqual(M.pickDefault(at(7, 0), 0, []), 'exact', 'early morning: no time of day has passed yet, the exact time');
    assert.strictEqual(M.pickDefault(NOW, 1, [{ t: 'Soup', ts: at(12, 30) }]), 'breakfast', 'yesterday does not look at today');
});

test('an exact time is on the chosen day and never in the future', () => {
    assert.strictEqual(M.parse(NOW, 0, '07:15').at, at(7, 15));
    assert.strictEqual(M.parse(NOW, 1, '21:40').at, at(21, 40, 1));
    assert.strictEqual(M.parse(NOW, 0, '21:40').err, 'future');
    assert.strictEqual(M.parse(NOW, 0, '').err, 'invalid');
    assert.strictEqual(M.parse(NOW, 0, '25:00').err, 'invalid');
});

test('a day lists its meals in the order they were eaten, only that day', () => {
    const logs = [{ t: 'C', ts: at(19, 0) }, { t: 'A', ts: at(8, 0) }, { t: 'Y', ts: at(19, 0, 1) }, { t: '', ts: at(9, 0) }, { t: 'B', ts: at(12, 30) }];
    assert.deepStrictEqual(M.dayLogs(logs, NOW, 0).map(l => l.t), ['A', 'B', 'C']);
    assert.deepStrictEqual(M.dayLogs(logs, NOW, 1).map(l => l.t), ['Y']);
});

test('the Gap: one tap starts it at the last meal, or ends a Gap from last night at the first meal and starts again at the last', () => {
    const day = [{ t: 'Bread', ts: at(8, 0) }, { t: 'Soup', ts: at(12, 30) }, { t: 'Fish', ts: at(19, 0) }];
    assert.strictEqual(M.gapPlan([], NOW, 0), null, 'no meals, nothing to say');
    assert.deepStrictEqual(M.gapPlan(day, NOW, 0), { k: 'start', t: at(19, 0) });
    assert.deepStrictEqual(M.gapPlan(day, NOW, at(19, 0, 1)), { k: 'end', s: at(19, 0, 1), f: at(8, 0), l: at(19, 0) });
    assert.deepStrictEqual(M.gapPlan(day, NOW, at(19, 0)), { k: 'ok', t: at(19, 0) }, 'already from the last meal');
    assert.deepStrictEqual(M.gapPlan(day, NOW, at(20, 0)), { k: 'ok', t: at(20, 0) }, 'started after every meal');
    assert.deepStrictEqual(M.gapPlan([{ t: 'Pasta', ts: at(19, 0, 1) }], NOW, 0), { k: 'start', t: at(19, 0, 1) }, 'yesterday evening entered this morning');
    assert.deepStrictEqual(M.gapPlan([{ t: 'Later', ts: NOW + H }], NOW, 0), null, 'a time still to come never counts');
});

test('copy: English, German and Spanish have the same keys, no empty text; German water is not touched here', () => {
    const en = Object.keys(M.ALL.en).sort();
    ['de', 'es'].forEach(l => {
        assert.deepStrictEqual(Object.keys(M.ALL[l]).sort(), en, l + ' keys');
        Object.keys(M.ALL[l]).forEach(k => assert.ok(String(M.ALL[l][k]).trim(), l + '.' + k));
    });
    ['saved', 'changed', 'dup', 'tapEdit'].forEach(k => ['en', 'de', 'es'].forEach(l => assert.ok(M.ALL[l][k].includes('{m}'), l + '.' + k + ' names the meal')));
});

/* the real mealAt + mealDup from index.html */
function realDup(S, ctx, now) {
    const a = html.match(/\n  mealAt\(data\)\{([^\n]*)\},\n/), d = html.match(/  mealDup\(data\)\{([^\n]*)\n    \/\*[^\n]*\*\/\n    (return[^\n]*)\},/);
    assert.ok(a && d, 'mealAt and mealDup found');
    const RD = Date, off = now - RD.now();
    class FD extends RD { constructor(...x) { if (x.length) super(...x); else super(RD.now() + off); } static now() { return RD.now() + off; } }
    const window = { LowiMealCtx: ctx };
    const z = n => (n < 10 ? '0' : '') + n, today = () => { const q = new FD(); return q.getFullYear() + '-' + z(q.getMonth() + 1) + '-' + z(q.getDate()); };
    const self = { mealKey: t => String(t || '').trim().toLowerCase(), kind: s => s === 'snack' ? 'snack' : /^(meal|breakfast|lunch|dinner)$/.test(String(s || '')) ? 'meal' : '' };
    self.mealAt = data => new Function('Date', 'window', 'data', a[1]).call(self, FD, window, data);
    return data => new Function('Date', 'S', 'today', 'data', d[1] + d[2]).call(self, FD, S, today, data);
}

test('bug: a meal entered for an earlier time is not refused because the same food was logged near the clock time', () => {
    const S = { logs: [{ day: '2026-12-09', t: 'Lentil soup', slot: 'meal', ts: at(19, 0) }] };
    const ctx = ts => ({ from: 'when', ateAt: ts, at: NOW - MIN });
    assert.strictEqual(realDup(S, ctx(at(12, 30)), NOW)({ t: 'Lentil soup', slot: 'meal' }), null, 'soup at 12:30 and again at 19:00 = two meals');
    assert.ok(realDup(S, ctx(at(18, 30)), NOW)({ t: 'Lentil soup', slot: 'meal' }), 'the same soup half an hour apart is the same meal');
    assert.ok(realDup(S, null, NOW)({ t: 'Lentil soup', slot: 'meal' }), 'no time picked: now, 1.5 h after = the same meal');
    const Y = { logs: [{ day: '2026-12-09', t: 'Pasta', slot: 'meal', ts: at(19, 0) }] };
    assert.strictEqual(realDup(Y, ctx(at(19, 0, 1)), NOW)({ t: 'Pasta', slot: 'meal' }), null, 'yesterday’s pasta is not today’s');
    const Y2 = { logs: [{ day: '2026-12-08', t: 'Pasta', slot: 'meal', ts: at(19, 0, 1) }] };
    assert.ok(realDup(Y2, ctx(at(19, 10, 1)), NOW)({ t: 'Pasta', slot: 'meal' }), 'entered twice for yesterday evening = the same meal');
    assert.strictEqual(realDup(Y2, null, NOW)({ t: 'Pasta', slot: 'meal' }), null, 'today’s pasta is not yesterday’s');
    assert.ok(realDup(S, { from: 'when', ateAt: at(12, 30), at: NOW - 2 * H }, NOW)({ t: 'Lentil soup', slot: 'meal' }), 'a time picked over an hour ago no longer counts (logMeal drops it too)');
    const B = { logs: [{ day: '2026-12-09', t: 'Yoghurt', code: '123', slot: 'meal', ts: at(19, 0) }] };
    assert.ok(realDup(B, ctx(at(12, 30)), NOW)({ t: 'Yoghurt', code: '123', slot: 'meal', via: 'barcode' }), 'a barcode log ignores a time picked for another meal');
});

test('logMeal and mealAt read the picked time by the same rule; a barcode log never takes a time picked in Log meal', () => {
    const lm = 'if(mc&&(mc.from==="gap"&&Date.now()-mc.at<20*60000||mc.from==="when"&&Date.now()-mc.at<60*60000&&data.via!=="barcode")){const at=+mc.ateAt;if(at&&at<mts&&(mc.from==="when"?mts-at<=7*864e5+60000:mts-at<18*3600000&&new Date(at).toDateString()===new Date(mts).toDateString()))';
    const ma = 'if(mc&&(mc.from==="gap"&&now-mc.at<20*60000||mc.from==="when"&&now-mc.at<60*60000&&!(data&&data.via==="barcode"))){const a=+mc.ateAt;if(a&&a<now&&(mc.from==="when"?now-a<=7*864e5+60000:now-a<18*3600000&&new Date(a).toDateString()===new Date(now).toDateString()))';
    assert.ok(html.includes(lm), 'logMeal: gap 20 min same day, when 1 h and 7 days back');
    assert.ok(html.includes(ma), 'mealAt: the same windows');
});

test('wiring: the page loads, is cached offline and opens from Log meal', () => {
    assert.match(html, /<script src="meal-day\.js\?v=[^"]+"><\/script>/);
    assert.ok(html.indexOf('meal-day.js') > html.indexOf('lowi-design.js?v='), 'after the design system');
    assert.match(read('sw.js'), /STATIC\.push\("meal-day\.js"\)/);
    assert.match(read('spirit.js'), /'<\/form>' \+ \(window\.LowiMealDay && LowiMealDay\.buttonHTML \? LowiMealDay\.buttonHTML\(\) : ''\)/, 'right under Log meal\'s Save');
    const src = read('meal-day.js');
    assert.match(src, /LowiDesign\.shell\(/, 'a full page in the design shell, not a sheet');
    assert.match(src, /B\.logMeal\(/, 'logs through the bridge (XP, cap, sync as everywhere)');
    assert.match(src, /B\.editMeal\(\{[^}]*anyDay: true/, 'changes move a meal to another day too');
    assert.match(src, /B\.deleteMeal\(/);
    assert.doesNotMatch(src, /award\(|\.xp\s*[+-]=/, 'no XP of its own');
    assert.match(read('meal-time.css'), /button\.md-open/);
});
