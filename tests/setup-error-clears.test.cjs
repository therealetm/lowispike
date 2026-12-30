'use strict';
/* Code error sweep Oct 23 2026, bug queue BQ-1 (from the 11:02 bug hunt):
   in setup, the error under the form ("Check your birthday." / "Add your name.") stayed on screen after the person
   corrected the birthday or name, until Next was tapped again. paintOb() now clears #r2obErr on every edit of the
   name or birthday (input, and change for iOS date pickers). Runs the real paintOb() listener code in a tiny DOM.
   Rewritten 30 Dec 2026 (DECISIONS.md "one page to get in"): the birthday is three boxes with the number keys (bdayPage) instead of the
   phone's date wheel. The same rule holds for each of them, and this runs the real bdayPage(). */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');


function fakeEl(extra) {
    const ls = {}, at = {};
    return Object.assign({
        value: '', textContent: '', maxLength: 2, focused: 0,
        getAttribute: k => (k in at ? at[k] : null), setAttribute: (k, v) => { at[k] = v; },
        addEventListener: (t, f) => { (ls[t] = ls[t] || []).push(f); }, focus() { this.focused++; }, select() { },
        fire: (t, e) => (ls[t] || []).forEach(f => f(Object.assign({ preventDefault() { } }, e || {}))),
        has: t => !!(ls[t] && ls[t].length)
    }, extra || {});
}
const DAY = Date.UTC(2026, 11, 30);
function run(o) {
    const els = {}, went = [];
    for (const k of ['d', 'm', 'y']) { els[k] = fakeEl({ maxLength: k === 'y' ? 4 : 2 }); els[k].setAttribute('data-bd', k); }
    const err = fakeEl(), line = fakeEl(), go = fakeEl(), nm = o && o.name != null ? fakeEl() : null;
    const root = { innerHTML: '', querySelector: s => { const m = /data-bd="(\w)"/.exec(s); return m ? els[m[1]] : { '#r2obErr': err, '#r2obSign': line, '#r2obGo': go, '#r2obName': nm }[s] || null; } };
    const grab = (a, b) => { const i = html.indexOf(a); assert.ok(i > 0, a); return html.slice(i, html.indexOf(b, i)); };
    const code = grab('const BDX = {', '\nR2.bdayISO') + '\n' + grab('function bdayPage(root, o){', '\nlet bdayTyped') + '\nbdayPage(root, o);';
    vm.runInNewContext(code, { root, o: Object.assign({ go: (b, n) => went.push([b, n]) }, o || {}), ownLang: () => 'de', navigator: { language: 'de-DE' }, window: {}, esc: x => String(x), signOf: () => ({ g: '', n: 'x' }), bdayWords: b => (b ? 'words ' + b : ''),
        age: b => Math.floor((DAY - Date.parse(b)) / (365.25 * 864e5)), Date });
    const type = (k, v) => { els[k].value = v; els[k].fire('input'); };
    return { els, err, line, nm, went, type, go: () => go.fire('click') };
}

test('correcting the birthday clears the old error', () => {
    const p = run(); p.type('d', '31'); p.type('m', '2'); p.type('y', '1990'); p.go();
    assert.match(p.err.textContent, /gibt es nicht/); assert.deepEqual(p.went, []);
    p.type('d', '1');
    assert.equal(p.err.textContent, '', 'error gone after a box changed');
    assert.equal(p.line.textContent, 'words 1990-02-01', 'the date in words still updates');
    p.go(); assert.deepEqual(p.went, [['1990-02-01', '']]);
});

test('the boxes lead on by themselves: a full box, a number nothing can follow, "1" and "9" for January 1990', () => {
    /* rewritten 30 Dec 2026: before, "an iOS date picker that only sends change also clears it"; there is no date picker any more */
    const p = run(); p.type('d', '4'); assert.equal(p.els.m.focused, 1, 'no day starts with 4 and goes on');
    p.type('m', '1'); assert.equal(p.els.y.focused, 0, 'October to December start with 1');
    p.type('m', '19'); assert.equal(p.els.m.value, '1'); assert.equal(p.els.y.value, '9', 'there is no month 19'); assert.equal(p.els.y.focused, 1);
    p.type('y', '1990'); p.go(); assert.deepEqual(p.went, [['1990-01-04', '']]);
    /* two digits are a year too: 90 is 1990 */
    const q = run(); q.type('d', '4'); q.type('m', '10'); q.type('y', '90'); q.go(); assert.deepEqual(q.went, [['1990-10-04', '']]);
    /* three are not */
    const r = run(); r.type('d', '4'); r.type('m', '10'); r.type('y', '990'); r.go(); assert.equal(r.err.textContent, 'Prüf das Jahr.'); assert.deepEqual(r.went, []);
});

test('typing the name clears "Add your name."', () => {
    const p = run({ name: '' }); p.go();
    assert.equal(p.err.textContent, 'Tipp deinen Vornamen ein.'); assert.equal(p.nm.focused, 1, 'and the box is ready to type');
    p.nm.value = ' Zoë '; p.nm.fire('input'); assert.equal(p.err.textContent, '');
    p.type('d', '4'); p.type('m', '10'); p.type('y', '1990'); p.go(); assert.deepEqual(p.went, [['1990-10-04', 'Zoë']]);
});

test('the Next check still shows the error for a bad birthday', () => {
    const p = run(); p.go(); assert.equal(p.err.textContent, 'Trag Tag, Monat und Jahr ein.'); assert.equal(p.els.d.focused, 1, 'the first empty box');
    p.type('d', '4'); p.type('m', '10'); p.type('y', '1850'); p.go(); assert.equal(p.err.textContent, 'Prüf das Jahr.');
    /* too young: one plain sentence, nothing is saved; an account that only adds its missing birthday is let through (askBday) */
    p.type('y', '2015'); p.go(); assert.match(p.err.textContent, /^LOWiSPIKE ist leider erst ab 16 Jahren\.$/); assert.deepEqual(p.went, []);
    const q = run({ anyAge: true }); q.type('d', '4'); q.type('m', '10'); q.type('y', '2015'); q.go(); assert.deepEqual(q.went, [['2015-10-04', '']]);
});
