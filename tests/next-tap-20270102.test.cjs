'use strict';
/* 2 Jan 2027: the one button that is next glows (next-tap.js) */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), C = require('../next-tap.js');
test('one thing glows: the mark of the screen first, else the only filled button, never a guess', () => { assert.strictEqual(C.choose(['a'], ['b']), 'a'); assert.strictEqual(C.choose([], ['b']), 'b'); assert.strictEqual(C.choose([], ['b', 'c']), null); assert.strictEqual(C.choose([], []), null); });
test('it waits, it nudges a few times only, never on a disabled, busy or deleting button', () => { assert.ok(C.WAIT >= 2000); assert.ok(C.NUDGES <= 4); for (const x of ['[disabled]', 'aria-busy', '.is-danger']) assert.ok(C.NOT.includes(x)); });
test('light only: no tap is taken, no sound, no words, calm with Reduce Motion', () => { const c = R('next-tap.css'), j = R('next-tap.js'); assert.match(c, /pointer-events:none/); assert.match(c, /prefers-reduced-motion:reduce/); assert.match(j, /aria-hidden/); assert.ok(!/vibrate|new Audio|\.click\(/.test(j)); });
test('the app and the Studio load it, and it works offline', () => { assert.match(R('index.html'), /next-tap\.js\?v=/); assert.match(R('studio/index.html'), /\.\.\/next-tap\.js\?v=/); assert.match(R('sw.js'), /"next-tap\.js", "next-tap\.css"/); });
