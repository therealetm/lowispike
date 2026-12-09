/* 9 Dec 2026 sweep: Spanish recipe names in the Kitchen, the Start my day coach lines recorded in all three voices, and the
   Kitchen product page with How many and Into my basket before Share (in view at 320x568). */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

function faw() {
    const W = {};
    const ls = { getItem: () => null, setItem() { }, length: 0, key: () => null };
    new Function('window', 'self', 'localStorage', 'navigator', R('faw-core.js'))(W, W, ls, { language: 'en' });
    return W;
}

test('every Kitchen week recipe and every ingredient has a Spanish name; steps line up with English', () => {
    const W = faw(), T = W.FAW_TX, F = W.FAW;
    for (const k of Object.keys(T.REC)) {
        const es = T.REC[k].es, en = T.REC[k].en;
        assert.ok(es && es.name && es.name !== en.name || k === 'fish', k + ' has a Spanish name');
        assert.strictEqual(es.steps.length, en.steps.length, k + ': same number of steps');
        es.steps.forEach((s, i) => assert.deepStrictEqual((s.match(/\{[\w*.]+\}/g) || []).sort(), (en.steps[i].match(/\{[\w*.]+\}/g) || []).sort(), k + ' step ' + (i + 1) + ' keeps its ingredients'));
    }
    for (const k of Object.keys(F.ITEMS)) { assert.ok(F.ITEMS[k].es, k + ' has a Spanish name'); assert.ok(F.ITEMS[k].nm.es && F.ITEMS[k].nm.es.length, k + ' has Spanish amount words'); }
    assert.strictEqual(T.REC.pancakes.es.name, 'Tortitas de fresa'); assert.strictEqual(T.REC.eggpizza.es.name, 'Revuelto pizza');
});

test('the Kitchen reads the Spanish recipe text and leaves no {oil*0.5} placeholder in a step', () => {
    const k = R('fridge-kitchen.js');
    assert.match(k, /const lg = li\(\) === 1 \? 'de' : li\(\) === 2 \? 'es' : 'en';/);
    assert.match(k, /\\\{\(\\w\+\)\(\?:\\\*\[\\d\.\]\+\)\?\\\}/, '{oil*0.5} is replaced like {oil}');
    assert.match(R('index.html'), /\["Strawberry skyr freeze pops","Erdbeer-Skyr-Eis am Stiel","Polos helados de skyr y fresa"\]/, 'the other recipe names that stayed English');
});

test('Start my day: the coach lines are recorded in English, German and Spanish', () => {
    const V = require(path.join(ROOT, 'app-voice.js')), P = require(path.join(ROOT, 'tools/app-voice/phrases.cjs'));
    const h = P.harvest(false), D = require(path.join(ROOT, 'app-voice-data.js'));
    assert.ok(h.src.coach > 40, 'coach.js is harvested');
    for (const [l, s] of [['es', 'Empezar'], ['es', 'Listo'], ['es', 'uno'], ['de', 'Fertig'], ['en', 'Done'], ['es', 'Aún puedes hablar.']]) {
        const id = V.idOf(l, s);
        assert.ok(D.clips[l][id], l + ' "' + s + '" has a clip');
        assert.ok(fs.existsSync(path.join(ROOT, 'app-voice', l, id + '.mp3')), l + ' "' + s + '" mp3 exists');
    }
    assert.strictEqual(V.idOf('es', 'Empezar'), '19gyoa6o5ja');
});

test('Kitchen product page: How many and Into my basket come before Share; smaller photo on short screens', () => {
    const k = R('fridge-kitchen.js'), i = k.indexOf('data-kg="pbuy"'), j = k.indexOf('data-kg="psh"');
    assert.ok(i > 0 && j > i, 'Into my basket is above Share');
    assert.match(R('fridge-kitchen.css'), /@media \(max-height: 600px\) \{\n    \.kg-s-prod \.kg-pbig \{ height: 104px; \}/);
});
