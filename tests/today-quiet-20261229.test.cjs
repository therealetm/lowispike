'use strict';
/* 29 Dec 2026 (today-quiet): right after a food photo three small notes lay over the Today page: the companion's line, the
   "XP to go" chip and "First time logged". On Today the XP card says it, so they stay away there and keep working elsewhere. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test("today-quiet: the companion's line is dropped on Today and in the Studio, not queued", () => {
    const s = R('praise.js'), a = s.indexOf('function show(text, tag)'), body = s.slice(a, s.indexOf('function pump()', a));
    const drop = body.indexOf("c.contains('rd-wardon') || c.contains('rd-studon')) return;");
    assert.ok(drop > 0 && drop < body.indexOf('queue.push('), 'before it can wait in the queue');
    assert.match(R('misty-say.css'), /html\.rd-wardon #lpPraise,html\.rd-studon #lpPraise\{display:none!important\}/);
});
test('today-quiet: no "XP to go" chip and no "First time logged" over Today; a new form still says so', () => {
    const s = R('herb-quests.js');
    assert.match(s, /function onToday\(\) \{ try \{ return D\.documentElement\.classList\.contains\('rd-wardon'\); \}/);
    assert.match(s, /if \(!evolved && onToday\(\)\) return;/);
    assert.match(s, /setTimeout\(\(\) => onToday\(\) \|\| toast\(t\('First time logged: '/, 'asked when the note is due, not when the food is logged');
});
test('today-quiet: the class these checks read is the one the room sets', () => {
    assert.match(R('redesign-p1.js'), /H\.classList\.contains\('rd-wardon'\) \? 'widgets'/);
});
