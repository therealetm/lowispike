/* 9 Dec 2026 (coordinator: one vocabulary): her page, the Levels list and other people's companions use her six form names. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('her page: "Level 4 · Puffcell", the next form named only when it changes, in EN/DE/ES', () => {
    const s = read('misty-hub.js'), a = s.indexOf('function nextLine('), fn = s.slice(a, s.indexOf('\n    }\n', a) + 6);
    const T0 = (en) => en;
    const nextLine = new Function('T', fn + 'return nextLine;')(T0);
    assert.strictEqual(nextLine({ name: 'Puffcell', next: 'Jellybud', left: 600, level: 4 }), '600 XP to Jellybud at level 5');
    assert.strictEqual(nextLine({ name: 'Jellybud', next: 'Jellybud', left: 300, level: 6 }), '300 XP to level 7');
    assert.strictEqual(nextLine({ name: 'Radiant Celestial Bloom', next: '', left: 0, level: 25 }), 'Top level reached');
    const de = new Function('T', fn + 'return nextLine;')((en, de) => de);
    assert.strictEqual(de({ name: 'Puffcell', next: 'Jellybud', left: 600, level: 4 }), 'Noch 600 XP bis Jellybud bei Level 5');
    const es = new Function('T', fn + 'return nextLine;')((en, de, es) => es);
    assert.strictEqual(es({ name: 'Jellybud', next: 'Jellybud', left: 300, level: 6 }), 'Faltan 300 XP para el nivel 7');
    assert.match(s, /esc\(nextLine\(s\)\)/);
});

test('the Levels list numbers each level, because form names repeat', () => {
    assert.match(read('world-home.js'), /T\('Level ', 'Level ', 'Nivel '\) \+ \(i \+ 1\) \+ ' \\u00b7 ' \+ P\(g\.n\)/);
});

test('other people: a shared stage is named after the six forms, same as the level table', () => {
    const C = require('../companion-core.js'), W = require('../world-home-core.js');
    const names = new Set(W.STAGES.map(s => s.n[0]));
    for (let st = 0; st <= 9; st++) assert.ok(names.has(C.formName(st, 'water', 'de')), 'stage ' + st);
    assert.doesNotMatch(C.formName(3, 'water', 'en'), /Tide|Drifter/);
});
