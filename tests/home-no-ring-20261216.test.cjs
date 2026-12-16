'use strict';
/* 16 Dec 2026 (the owner): nothing sits on Home; the level ring top left is gone. Two taps on her open her page. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'her-level.js'), 'utf8');

test('the level ring is off: the file stops before it builds anything', () => {
    const off = src.indexOf('const OFF = true;\n    if (OFF) return;'), build = src.indexOf('const W = window, D = document');
    assert.ok(off > 0 && build > off, 'the switch sits before any DOM work');
});
test('with a window and a document it makes no element, no style and no global', () => {
    const made = [], win = { addEventListener() { made.push('listener'); } };
    const doc = { readyState: 'complete', documentElement: { classList: { contains: () => false } }, body: {}, head: { appendChild() { made.push('style'); } },
        getElementById: () => null, createElement(t) { made.push(t); return { setAttribute() {}, addEventListener() {}, style: {} }; }, addEventListener() { made.push('listener'); } };
    new Function('window', 'document', 'module', src)(win, doc, undefined);
    assert.deepStrictEqual(made, []);
    assert.strictEqual(win.LowiHerLevel, undefined);
});
test('her page is still reachable: two taps on her', () => {
    const jh = fs.readFileSync(path.join(__dirname, '..', 'jelly-home.js'), 'utf8');
    assert.match(jh, /herPage/);
});
