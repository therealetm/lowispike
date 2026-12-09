'use strict';
/* 9 Dec 2026 (Emmanuel: "In the sleep section, I also want to be able to still track in the interface how many hours sleep I got.
   Maybe I didn't use the sleep tracker. I just want to track it. Just like the water tracker.")
   The Sleep page logs hours by hand with one tap, into the same one-entry-a-night record the Home Sleep bubble uses.
   Browser check: the Sleep page at 390x844 (EN, ES) and 320x568 (DE): tap 7, tap +half, pick another night, remove; the Home bubble reads the same. */
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const R = f => path.join(__dirname, '..', f);
const C = require(R('home-settings-sleep-v2.js'));
const S = require(R('sleep-door.js'));
const src = fs.readFileSync(R('sleep-door.js'), 'utf8');
const code = src.replace(/\/\*[\s\S]*?\*\//g, '');

test('hours by hand land in the same sleepDays record, with the band worked out from them', () => {
    const h = {};
    assert.ok(C.writeSleepHours(h, '2026-12-09', 7.5, 5));
    assert.deepStrictEqual(h.sleepDays['2026-12-09'], { band: '7plus', ts: 5, hours: 7.5 });
    assert.strictEqual(C.readSleep(h, '2026-12-09'), '7plus', 'the Home bubble reads its band as before');
    assert.strictEqual(C.readSleepHours(h, '2026-12-09'), 7.5);
    assert.strictEqual(C.bandOf(5.75), 'under6'); assert.strictEqual(C.bandOf(6), '6to7'); assert.strictEqual(C.bandOf(6.75), '6to7'); assert.strictEqual(C.bandOf(7), '7plus');
});

test('one entry per night: a new value replaces the old one, a band tap from Home replaces exact hours', () => {
    const h = {};
    C.writeSleepHours(h, '2026-12-09', 5, 1); C.writeSleepHours(h, '2026-12-09', 8, 2);
    assert.strictEqual(Object.keys(h.sleepDays).length, 1);
    assert.strictEqual(C.readSleepHours(h, '2026-12-09'), 8);
    C.writeSleep(h, '2026-12-09', 'under6', 3);
    assert.strictEqual(C.readSleepHours(h, '2026-12-09'), null, 'no stale hours beside a new band');
    assert.strictEqual(C.readSleep(h, '2026-12-09'), 'under6');
    assert.ok(C.clearSleep(h, '2026-12-09')); assert.strictEqual(C.readSleep(h, '2026-12-09'), null);
});

test('nonsense hours are refused, quarter hours are kept', () => {
    const h = {};
    for (const bad of [0, -3, 17, NaN, 'x', null]) assert.strictEqual(C.writeSleepHours(h, '2026-12-09', bad), false, String(bad));
    assert.strictEqual(C.writeSleepHours(h, '9.12.2026', 7), false);
    assert.ok(C.writeSleepHours(h, '2026-12-09', 7.26)); assert.strictEqual(C.readSleepHours(h, '2026-12-09'), 7.25);
});

test('the Home bubble shows the exact hours when they were logged, the band otherwise', () => {
    assert.strictEqual(C.sleepView('7plus', 'en', 7.5).value, '7.5 h');
    assert.strictEqual(C.sleepView('7plus', 'de', 7.5).value, '7,5 Std.');
    assert.strictEqual(C.sleepView('6to7', 'es', 6).aria, 'Sueño, 6 h');
    assert.strictEqual(C.sleepView('7plus', 'de').value, '7 Std.+');
    assert.strictEqual(C.sleepView('under6', 'en', 8).value, '<6 h', 'hours that do not fit the band are ignored');
});

test('no reward for sleeping longer: the bubble fills by band only, and the page has no goal, no progress bar and no XP', () => {
    assert.strictEqual(C.sleepView('7plus', 'en', 7).fill, C.sleepView('7plus', 'en', 12).fill);
    assert.ok(!/ld-progress|award|\bxp\b|LowiXp|ledger|goal/i.test(code), 'sleep-door.js pays and praises nothing');
});

test('the Sleep page writes through the shared store only (no second sleep-hours store)', () => {
    assert.ok(code.includes('S.sleep.setHours('), 'writes with LowiHomeSettingsSleepV2.sleep.setHours');
    assert.ok(code.includes('.sleep.clear(selDay)'), 'removes through the same store');
    assert.ok(!/setItem\([^)]*hours/i.test(code));
    const keys = (code.match(/'lowi[.\-][a-z0-9.\-]+'/g) || []).sort();
    assert.deepStrictEqual([...new Set(keys)], ["'lowi-sleep'", "'lowi.sleep.nights.v1'", "'lowi.sleep.run.v1'"], 'only the tracker keys it always had');
    const hs = fs.readFileSync(R('home-settings-sleep-v2.js'), 'utf8');
    assert.ok(hs.includes('setHours: (hours, day) => setSleep(null, day, hours)'));
    assert.ok(hs.includes("detail: { day, band: band || null, hours: readSleepHours(h, day)"), 'lowi:sleep carries the hours');
});

test('six one-tap choices and half-hour steps, like the Water page', () => {
    assert.deepStrictEqual(S._choices, [4, 5, 6, 7, 8, 9]);
    assert.ok(code.includes('data-sd="hours"') && code.includes('data-sd="step"') && code.includes('data-sd="clear"') && code.includes('data-sd="day"') && code.includes('data-sd="userec"'));
    assert.ok(code.includes("class=\"ld-choice'"), 'the same big choice tiles the Water page uses');
});

test('Sleep page copy exists in EN, DE and ES with the same keys', () => {
    const keys = o => Object.keys(o).sort().concat(Object.keys(o.why).sort(), Object.keys(o.L).sort());
    assert.deepStrictEqual(keys(S._all.de), keys(S._all.en));
    assert.deepStrictEqual(keys(S._all.es), keys(S._all.en));
    for (const k of Object.keys(S._all.en)) if (typeof S._all.en[k] === 'string' && !['clips', 'half'].includes(k)) {
        assert.notStrictEqual(S._all.es[k], S._all.en[k], 'ES differs from EN: ' + k);
    }
    assert.strictEqual(S._all.es.title, 'Sueño'); assert.strictEqual(S._all.de.ask, 'Wie lange hast du geschlafen?');
});

test('last 7 nights: oldest first, average over logged nights only, band-only nights count roughly', () => {
    const at = new Date(2026, 11, 9, 14).getTime();
    const data = { '2026-12-09': { hours: 8, band: '7plus', text: '8', approx: 8 }, '2026-12-07': { hours: null, band: 'under6', text: '<6', approx: 5 } };
    const w = S._week(at, k => data[k] || { hours: null, band: null, text: '', approx: 0 });
    assert.strictEqual(w.days.length, 7); assert.strictEqual(w.days[6].k, '2026-12-09'); assert.strictEqual(w.days[0].k, '2026-12-03');
    assert.strictEqual(w.logged, 2); assert.strictEqual(w.avg, 6.5);
    assert.strictEqual(S._week(at, () => ({ band: null, approx: 0, text: '' })).avg, null);
});

test('a recorded night can be taken over: the longest one that ended that morning, in quarter hours', () => {
    const d = (h, m) => new Date(2026, 11, 9, h, m).getTime(), y = (h, m) => new Date(2026, 11, 8, h, m).getTime();
    const list = [{ start: y(23, 0), end: d(6, 20) }, { start: d(13, 0), end: d(13, 40) }, { start: y(1, 0), end: y(7, 0) }];
    assert.strictEqual(S._recorded('2026-12-09', list), 7.25);
    assert.strictEqual(S._recorded('2026-12-08', list), 6);
    assert.strictEqual(S._recorded('2026-12-07', list), 0);
});
