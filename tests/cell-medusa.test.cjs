/* cell-medusa.js: his Cell Jellyfish forms (8 Dec 2026). The form follows the level and never goes back; the ten-form sheet shows two
   forms per step; each star sign has its own hue (Pisces as painted); the art is inlined (data: URIs, needed where her SVG becomes a picture). */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const M = require('../cell-medusa.js');
const src = fs.readFileSync(path.join(__dirname, '..', 'cell-medusa.js'), 'utf8');
test('forms follow the five evolutions (levels 5, 10, 15, 20, 25)', () => {
    const want = { 1: 0, 4: 0, 5: 1, 9: 1, 10: 2, 14: 2, 15: 3, 19: 3, 20: 4, 24: 4, 25: 5 };
    for (const [l, f] of Object.entries(want)) assert.strictEqual(M.formFor(+l), f, 'level ' + l);
    let last = 0; for (let l = 1; l <= 25; l++) { const f = M.formFor(l); assert.ok(f >= last, 'never backwards at ' + l); last = f; }
    assert.strictEqual(M.formFor(99), 5); assert.strictEqual(M.formFor(0), 0);
});
test('the ten-form sheet maps onto the six looks in order', () => {
    assert.deepStrictEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(M.formForStage), [0, 0, 1, 1, 2, 2, 3, 3, 4, 5]);
});
test('every star sign has its own hue, Pisces as painted, unknown = as painted', () => {
    const signs = ['aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces'];
    assert.strictEqual(new Set(signs.map(M.hueFor)).size, 12);
    assert.strictEqual(M.hueFor('Pisces'), 0); assert.strictEqual(M.hueFor(''), 0);
});
test('the art box stays inside the viewBox and is inlined', () => {
    for (let f = 0; f < 6; f++) { const b = M.box([18, 30, 224, 251], f); assert.ok(b.x >= 18 && b.y >= 30 && b.x + b.w <= 242.01 && b.y + b.h <= 281.01, 'form ' + f); }
    /* 14 Dec 2026: his Puffcell painting (f1) is gone with the egg form */
    assert.deepStrictEqual(M.ART_KEYS, ['f2', 'f3', 'f4', 'f5']);
    assert.ok((src.match(/data:image\/webp;base64,/g) || []).length === 4);
});
test('it loads before the level-up code (in list order), cached offline, and the level-up card waits for it', () => {
    const ui = fs.readFileSync(path.join(__dirname, '..', 'apple-ui.js'), 'utf8'), sw = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');
    assert.ok(ui.includes("'cell-medusa.js','herb-tamagotchi.js'") && ui.indexOf("'cell-medusa.js'") < ui.indexOf("'companion.js'"));
    assert.ok(sw.includes('STATIC.push("cell-medusa.js"'));
    const t = fs.readFileSync(path.join(__dirname, '..', 'herb-tamagotchi.js'), 'utf8');
    assert.ok(t.includes('(f.cm||!window.LowiCellMedusa)'));
    for (let i = 0; i <= 5; i++) assert.ok(t.includes('cmPow' + i + ':['), 'cmPow' + i);
});
