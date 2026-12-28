'use strict';
/* 28 Dec 2026, three leftovers seen on walks: a savoury Spanish bake scored as cake, the workout's body sentences and the level-up
   line stayed English for German and Spanish people. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const html = R('index.html');

test('a savoury "pastel" is not a cake; a sweet one still is, and a "tarta" keeps its rating (it has a crust)', () => {
  const P = require('../food-policy-core.js'), cake = n => (P.rateName(n).rules || []).includes('policy.candy_dessert');
  for (const n of ['Pastel de calabacín y pollo con queso', 'Pastel de pescado', 'Pastel de carne', 'Pastel de verduras', 'Pastel salado de espinacas', 'pastel de atún']) assert.ok(!cake(n), n);
  for (const n of ['Pastel', 'Pastel de chocolate', 'Pastel de zanahoria', 'Pastel de tres leches', 'Tarta de queso', 'Tarta de manzana', 'Tarta de verduras', 'Pasteles de belén', 'Carrot cake', 'Schokoladenkuchen']) assert.ok(cake(n), n);
  assert.strictEqual(P.rateName('Pastel de patata y carne').verdict, 'NEIN', 'potato still counts');
  const A = require('../lowi-ampel.js'), plate = n => { const m = { kcal: 290, carbs: 9, protein: 27, fiber: 3, sugar: 5, fat: 16 }; return A.pct({ items: [Object.assign({ name: n, v: P.rateName(n).verdict || '' }, m)], total: m }, 'low'); };
  assert.strictEqual(plate('Pastel de calabacín y pollo con queso'), plate('Zucchini chicken casserole with cheese'), 'the same plate scores the same in both languages');
});

test('a hand-typed savoury "pastel" is no sweet in the cell world either', () => {
  const m = R('cell-world.js').match(/const SWEET = (\/.*?\/i);/); assert.ok(m);
  const re = new Function('return ' + m[1])();
  assert.ok(!re.test('Pastel de carne')); assert.ok(re.test('Pastel de chocolate')); assert.ok(re.test('Tarta de queso')); assert.ok(re.test('pastel'));
});

/* the workout's own code, cut out of index.html and run */
function body(lang) {
  const a = html.indexOf('const S_GLUT4 = '), b = html.indexOf('const bodyTrack = '), c = html.indexOf('const BODY_TR = {'), d = html.indexOf('function blockAt(', c);
  assert.ok(a > 0 && b > a && c > b && d > c);
  return new Function('mvL', html.slice(a, b) + html.slice(c, d) + ';return {BODY, AFTER, BODY_DTR, MOVES_TR, bodyT, bodyD, bodyShort};')((en, de, es) => lang === 'de' ? de : lang === 'es' ? es : en);
}
const all = o => { const s = new Set(); for (const k in o.BODY) for (const m of o.BODY[k]) s.add(m.d); for (const k in o.AFTER) s.add(o.AFTER[k].d); return [...s]; };

test('every sentence shown during and after a workout is there in German and Spanish', () => {
  const en = body('en'), de = body('de'), es = body('es'), list = all(en);
  assert.ok(list.length >= 39, list.length + ' sentences');
  for (const t of list) {
    assert.strictEqual(en.bodyD(t), t);
    for (const o of [de, es]) { const r = o.bodyD(t); assert.notStrictEqual(r, t, t); assert.ok(!/\b(the|your|muscles?|sugar|blood)\b/i.test(r), 'no English left: ' + r); assert.ok(r.length <= t.length * 1.35 + 20, 'not much longer: ' + r); }
  }
  for (const k in en.BODY_DTR) assert.ok(list.some(t => t.includes(k)), 'no unused sentence: ' + k);
  assert.match(html, /class="mv-msd">' \+ esc\(bodyShort\(m\.d\)\)/); assert.match(html, /esc\(bodyD\(a\.d\)\)/);
  /* the small card in the player: whole sentences only, at most six lines (it used to end in "..." after three, in every language) */
  for (const o of [en, de, es]) for (const t of list) { const r = o.bodyShort(t); assert.match(r, /[.!?]$/); assert.ok(o.bodyD(t).startsWith(r)); assert.ok(r.length <= 120 || !/[.!?] \S/.test(r), 'one long sentence stays alone: ' + r); assert.ok(r.length <= 185, r.length + ' ' + r); }
});

test('the level-up card reads its line in the person\'s language', () => {
  const src = R('herb-tamagotchi.js'), m = src.match(/function evoStage\(m\)\{[\s\S]*?of:C\.stages\.length\};\}/); assert.ok(m);
  const Core = require('../world-home-core.js'), line = n => new Function('window', 'lang', 'stageName', 'C', m[0] + ';return evoStage({xp:3000});')({ LowiWorldHomeCore: Core }, () => n, () => '', { stages: [] }).d;
  assert.strictEqual(line(0), 'Your glow grows brighter.'); assert.strictEqual(line(1), 'Dein Leuchten wird heller.'); assert.strictEqual(line(2), 'Tu brillo se vuelve más intenso.');
});

test('every exercise has its name and how to do it in German and Spanish, on the screen and in the voice', () => {
  const tr = body('de').MOVES_TR, at = html.lastIndexOf('const MOVES = {', html.indexOf('window.MOVE = {')), src = html.slice(at, html.indexOf('const FORMATS = {', at));
  const ids = [...src.matchAll(/^\s*(\w+):\s*\{n:"([^"]+)"/gm)].map(m => [m[1], m[2]]);
  assert.ok(ids.length >= 60, ids.length + ' exercises');
  for (const [id, en] of ids) { const r = tr[id]; assert.ok(r && r.length === 4 && r.every(x => typeof x === 'string' && x.length > 1), id); assert.ok(r[0].length <= 30 && r[2].length <= 30, id + ' name fits'); for (const c of [r[1], r[3]]) { assert.match(c, /\.$/, id); assert.ok(c.length <= 150, id + ' ' + c.length); } if (!/^Curl$/.test(en)) { assert.notStrictEqual(r[0], en, id); assert.notStrictEqual(r[2], en, id); } }
  assert.strictEqual(Object.keys(tr).length, ids.length, 'no unused entry');
  assert.match(html, /mvL\("Rest", "Pause", "Descanso"\)\) : mvN\(b\.move\)\)/); assert.match(html, /: mvC\(b\.move\)\);/);
  assert.match(html, /LowiVoice\.speak\(txt, \{lang:mvLang\(\)\}\)/, 'the voice speaks the language of the words');
  const P = require('../tools/app-voice/phrases.cjs').harvest(false), V = require('../app-voice.js'), d = require('../app-voice-data.js');
  const said = (l, t) => { for (const w of V.pieces(t)) assert.ok(d.clips[l][V.idOf(l, w)] > 0, l + ' recorded: ' + w); };
  assert.ok(P.out.de && P.out.es);
  for (const [id, en] of ids) { said('en', en); said('en', 'Rest. Next, ' + en); said('de', tr[id][0] + '.'); said('de', 'Pause. Als Nächstes: ' + tr[id][0]); said('es', tr[id][2] + '.'); said('es', 'Descanso. Ahora viene: ' + tr[id][2]); }
});

test('"Nächste" and "Siguiente" stay inside their button, and the body card is as tall as its words', () => {
  const c = R('workout-room.css');
  assert.match(c, /grid-template-columns: minmax\(0, 1\.2fr\) minmax\(0, 1\.15fr\) minmax\(0, 1fr\)/); assert.match(c, /\.wkp-ctrl > \.wkp-btn \{ gap: 5px !important; padding: 4px 6px/);
  assert.match(c, /#mv-ms\.on \{ display: flex !important; max-height: none !important/); assert.match(c, /-webkit-line-clamp: 6 !important/);
});
