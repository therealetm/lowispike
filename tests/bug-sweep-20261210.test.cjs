/* Bug sweep round 2 (10 Dec 2026): Kitchen and Move walked in EN/DE/ES at 390x844 and 320x568 */
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('Scan: the type-a-name field has a short placeholder that fits at 320 px in every language', () => {
    const html = read('index.html');
    const m = html.match(/id="b3Name"[^>]*placeholder="'\+esc\(modeLabel\('([^']*)','([^']*)','([^']*)'\)\)/);
    assert.ok(m, 'placeholder found');
    assert.deepStrictEqual(m.slice(1), ['Food or product…', 'Essen oder Produkt…', 'Comida o producto…']);
    for (const s of m.slice(1)) assert.ok(s.length <= 20, s);
});

test('Kitchen: the price placeholder follows the language (0.00 in English, 0,00 in German and Spanish)', () => {
    const js = read('fridge-kitchen.js');
    assert.ok(!js.includes('placeholder="0,00"'), 'no fixed German-style placeholder left');
    assert.strictEqual(js.split(`placeholder="' + (li() ? '0,00' : '0.00') + '"`).length - 1, 2, 'both price fields');
});

test('Kitchen: long nutrient names (Carbohidratos, Kohlenhydrate) wrap inside their column instead of running into the next', () => {
    const css = read('fridge-kitchen.css');
    assert.match(css, /\.kg-nut div \{[^}]*min-width: 0;/);
    assert.match(css, /\.kg-nut span \{[^}]*max-width: 100%; overflow-wrap: anywhere; hyphens: auto;/);
});

test('Move: the week letters are in the app language', () => {
    const html = read('index.html');
    const i = html.indexOf('function weekDots(){'), j = html.indexOf('\n}\n', i) + 2;
    const run = lang => {
        const ctx = vm.createContext({ window: { LowiLang: { get: () => lang } }, LowiLang: { get: () => lang }, Date, String,
            dayKey: d => d.toISOString().slice(0, 10), activeDay: () => false, today: () => '' });
        vm.runInContext(html.slice(i, j), ctx);
        const out = ctx.weekDots(), d = new Date(); d.setDate(d.getDate() - 6);
        return out.map((o, n) => { const x = new Date(d); x.setDate(d.getDate() + n); return [x.getDay(), o.l]; });
    };
    const want = { en: 'SMTWTFS', de: 'SMDMDFS', es: 'DLMXJVS' };
    for (const l of Object.keys(want)) for (const [dow, letter] of run(l)) assert.strictEqual(letter, want[l][dow], l + ' day ' + dow);
});

test('Move: the step names (Tranquilo, Constante) stay whole at 320 px', () => {
    const css = read('move-bubble.css');
    assert.match(css, /#tab-move \.wm-rack \.wm-rk-b b\{[^}]*overflow-wrap:normal;word-break:normal\}/);
    assert.match(css, /@media \(max-width:359px\)\{#tab-move \.wm-rack \.wm-rk-b b\{font-size:13\.5px/);
});
