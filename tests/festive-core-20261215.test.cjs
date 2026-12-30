'use strict';
/* 15 Dec 2026: one place says whose birthday it is, when Christmas week is, and how big the birthday present is. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const F = require('../festive-core.js');
const at = s => new Date(s + 'T12:00:00');

test('a birthday is the same day and month, from the own date or the shared 0004 form', () => {
    assert.strictEqual(F.isBirthday('1990-08-05', at('2026-08-05')), true);
    assert.strictEqual(F.isBirthday('0004-08-05', at('2026-08-05')), true);
    assert.strictEqual(F.isBirthday({ m: 8, d: 5 }, at('2026-08-05')), true);
    assert.strictEqual(F.isBirthday('1990-08-05', at('2026-08-06')), false);
    assert.strictEqual(F.isBirthday('', at('2026-08-05')), false);
    assert.strictEqual(F.isBirthday('1990-13-40', at('2026-08-05')), false);
});
test('29 February counts on 28 February in a year without one', () => {
    assert.strictEqual(F.isBirthday('2000-02-29', at('2027-02-28')), true);
    assert.strictEqual(F.isBirthday('2000-02-29', at('2028-02-28')), false);
    assert.strictEqual(F.isBirthday('2000-02-29', at('2028-02-29')), true);
});
test('the birthday month lasts the whole month and ends with it', () => {
    assert.strictEqual(F.isBirthdayMonth('1990-08-05', at('2026-08-31')), true);
    assert.strictEqual(F.isBirthdayMonth('1990-08-05', at('2026-09-01')), false);
});
/* 30 Dec 2026 (the owner: "remove the Christmas stuff. Christmas is over ... It looks so annoying"): the app has no Christmas week any
   more. Before: 24 to 31 December was one. */
test('there is no Christmas week any more', () => {
    assert.strictEqual(F.isChristmasWeek, undefined); assert.strictEqual(F.XMAS, undefined);
    assert.strictEqual(F.isBirthday('1990-12-25', at('2026-12-25')), true, 'a birthday in that week is a birthday like any other');
});
test('the present is the next level; half way there or more it is the level after that', () => {
    const steps = [0, 100, 300, 700, 1500, 3000];
    assert.deepStrictEqual(F.present(0, steps), { from: 1, level: 2, to: 100, add: 100 });
    assert.deepStrictEqual(F.present(140, steps), { from: 2, level: 3, to: 300, add: 160 });
    assert.deepStrictEqual(F.present(260, steps), { from: 2, level: 4, to: 700, add: 440 }, '80% there: the bigger one');
    assert.deepStrictEqual(F.present(200, steps), { from: 2, level: 4, to: 700, add: 500 }, 'exactly half way counts as near');
    assert.deepStrictEqual(F.present(2900, steps), { from: 5, level: 6, to: 3000, add: 100 }, 'never past the top level');
    assert.deepStrictEqual(F.present(5000, steps), { from: 6, level: 6, to: 5000, add: 0 }, 'at the top: nothing to add');
});
test('a walk can pin the day', () => {
    assert.strictEqual(F.today('2026-12-25').getDate(), 25);
    assert.strictEqual(F.yearKey('2026-12-25'), '2026');
});
test('the module is loaded by the page and cached for offline', () => {
    const idx = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8'), sw = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');
    assert.match(idx, /<script src="festive-core\.js\?v=[\d-]+"><\/script>\s*\n<script src="profile-share-core\.js/);
    assert.match(sw, /"festive-core\.js"/);
});
