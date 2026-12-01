'use strict';
/* 1 Dec 2026 (Emmanuel: "see also their birthday ... click sort by birthday, so I can see whose birthday is coming up soon with the
   countdown"): People shows the shared birthday with the person card's countdown, and a Last online / Birthday sort switch.
   Only the public day/month form is read; rows keep {uid, n, img}. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const P = require('../people-directory-core.js');
const S = require('../profile-share-core.js');
const U = n => '00000000-0000-4000-8000-' + String(n).padStart(12, '0');

const list = [
    { uid: U(1), n: 'Antje', bday: '0004-12-01' },   // today
    { uid: U(2), n: 'Inge', bday: '0004-11-30' },    // yesterday -> next year
    { uid: U(3), n: 'Jenny', bday: '1990-12-05' },   // old full date: never shown
    { uid: U(4), n: 'Merve', bday: '' },
    { uid: U(5), n: 'Boateng', bday: '0004-12-10' },
    { uid: U(6), n: 'Zed', bday: '0004-02-29' },     // leap day
    { uid: U(7), n: 'Ada', bday: '0004-12-10' }
];
const NOW = new Date(2026, 11, 1, 22, 0).getTime();

test('reads only shared day/month birthdays and counts days to the next one', () => {
    const rows = P.build(list);
    const bi = P.bdays(rows, list, S, NOW);
    assert.strictEqual(bi.get(U(1)).days, 0);
    assert.strictEqual(bi.get(U(2)).days, 364);
    assert.ok(!bi.has(U(3)), 'a full birthday with a real year is not shared');
    assert.ok(!bi.has(U(4)));
    assert.strictEqual(bi.get(U(5)).days, 9);
    assert.strictEqual(bi.get(U(6)).days, 89, '29 Feb falls on 28 Feb 2027');
    for (const r of rows) assert.deepStrictEqual(Object.keys(r).sort(), ['img', 'n', 'uid']);
    assert.strictEqual(P.bdays(rows, list, null, NOW).size, 0);
});

test('sort by birthday: soonest first, ties by name, no birthday last by name', () => {
    const rows = P.build(list);
    const order = P.byBirthday(rows, P.bdays(rows, list, S, NOW)).map(r => r.n);
    assert.deepStrictEqual(order, ['Antje', 'Ada', 'Boateng', 'Zed', 'Inge', 'Jenny', 'Merve']);
});

test('countdown words come from the person card', () => {
    assert.strictEqual(S.countdown(0, 'en'), 'Birthday today! 🎉');
    assert.strictEqual(S.countdown(1, 'de'), 'Morgen');
    assert.strictEqual(S.countdown(9, 'en'), 'in 9 days');
});

test('UI: sort switch, default last online, remembered, birthday line on rows', () => {
    const js = read('people-directory.js');
    assert.match(js, /data-pd-sort/);
    assert.match(js, /lowispike\.peopleSort/);
    assert.match(js, /=== 'bday' \? 'bday' : 'seen'/);
    assert.match(js, /C\(\)\.byBirthday\(shown, bi\)/);
    assert.match(js, /pd-bday/);
    for (const k of ['sortSeen', 'sortBday', 'bdays']) assert.strictEqual(P.T[k].length, 3);
    assert.match(read('people-directory.css'), /\.pd-sort/);
});
