/* The tip on a meal page fits the plate that was posted (30 Dec 2026).
   Emmanuel, with a plate of eggs whose tip said "eggs instead of bread": "sensible things that they can eat for that specific meal they posted".
   And the foods are named in the reader's language, not in the language of the photo check. */
'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const M = require('../meal-detail-core.js'), P = require('../food-policy-core.js'), F = require('../food-assess-core.js'), N = require('../food-names-core.js');
const plate = (...n) => ({ items: n.map(name => ({ name, v: (P.rateName(name) || {}).verdict })) }), tips = (l, ...n) => M.flags(plate(...n), l).map(x => x.alt);

test('a tip never offers what is already on the plate, it builds on it', () => {
  assert.deepEqual(tips('de', 'Scrambled eggs', 'Spinach', 'Toasted bread'), ['Mehr Spinat und Rührei, dafür ohne Brot']);
  assert.deepEqual(tips('en', 'Scrambled eggs', 'Spinach', 'Toasted bread'), ['More spinach and scrambled eggs, without the bread']);
  assert.deepEqual(tips('es', 'Scrambled eggs', 'Toasted bread'), ['Huevos revueltos con pepino, tomate o aguacate, sin pan']);
  assert.deepEqual(tips('de', 'White rice', 'Cauliflower', 'Tofu'), ['Mehr Blumenkohl statt Reis']);
  assert.deepEqual(tips('en', 'Spaghetti', 'Tomato sauce', 'Zucchini'), ['More zucchini instead of the pasta'], 'a sauce is not a vegetable to eat more of');
  assert.deepEqual(tips('de', 'Grapes', 'Berries'), ['Nur die Beeren']);
  assert.match(tips('de', 'Granola', 'Greek yogurt')[0], /^Griechischer Joghurt mit Nüssen/); assert.deepEqual(tips('en', 'Pancakes', 'Blueberries', 'Greek yogurt'), ['Just the yoghurt with the berries']);
});
test('where the ready-made line fits the plate it stays; a burger is eaten in lettuce, fries become vegetables', () => {
  assert.deepEqual(tips('en', 'White rice', 'Chicken', 'Broccoli'), [F.ALT.cauli_rice.en]); assert.deepEqual(tips('de', 'Toasted bread'), [F.ALT.protein_breakfast.de]);
  assert.deepEqual(tips('de', 'Burger bun', 'Beef patty', 'Fries'), ['In großen Salatblättern statt in Brot', 'Ofengemüse oder ein grüner Salat statt Pommes']);
  assert.deepEqual(tips('de', 'Mashed potatoes', 'Schnitzel', 'Side salad'), [F.ALT.cauli_mash.de, 'Dasselbe, gegrillt statt paniert']);
});
test('many plates: always a line, never the same one twice, never a hole, never a food of the plate offered as new, no health promise', () => {
  const side = ['Scrambled eggs', 'Chicken', 'Salmon', 'Greek yogurt', 'Tofu', 'Spinach', 'Broccoli', 'Cauliflower', 'Zucchini', 'Mixed salad', 'Berries', 'Cucumber', 'Water', 'Almonds'], bad = ['Toasted bread', 'White rice', 'Spaghetti', 'Potatoes', 'Fries', 'Granola', 'Oatmeal', 'Pancakes', 'Croissant', 'Ketchup', 'Honey', 'Orange juice', 'Cola', 'Grapes', 'Bacon', 'Salami', 'Lentils', 'Pizza', 'Burger bun', 'Tortilla wrap'];
  let n = 0;
  for (const l of ['en', 'de', 'es']) for (const b of bad) for (let i = 0; i < side.length; i++) {
    const a = side[i], c = side[(i + 5) % side.length], t = tips(l, b, a, c); n++;
    assert.ok(t.length >= 1 && t.every(x => x.length > 5 && !/undefined|\{|\}/.test(x)), l + ' ' + b + ' ' + a); assert.equal(new Set(t).size, t.length, l + ' ' + b + ' ' + a);
    if ([a, c].includes('Scrambled eggs') && b === 'Toasted bread') assert.ok(!t.includes(F.ALT.protein_breakfast[l])); if ([a, c].includes('Cauliflower') && b === 'White rice') assert.ok(!t.includes(F.ALT.cauli_rice[l]));
    assert.ok(!t.some(x => /heal|cure|heilt|lower.*blood|senkt|cura/i.test(x)));
  }
  assert.equal(n, 840);
});
test('foods and amounts in the reader\'s language; a name with one unknown word stays as it was written', () => {
  assert.equal(N.say('Fried eggs with spinach', 'de'), 'Spiegeleier mit Spinat'); assert.equal(N.say('Toasted sourdough bread', 'de'), 'Sauerteigbrot (geröstet)'); assert.equal(N.say('Grilled chicken breast', 'es'), 'Pechuga de pollo (a la plancha)');
  for (const s of ['Tom Kha soup', 'Zorbleflux', 'Lenas Suppe']) for (const l of ['en', 'de', 'es']) assert.equal(N.say(s, l), s);
  assert.equal(N.name('Toasted sourdough bread', 'de'), 'Toasted sourdough bread', 'the shopping list keeps its own strict rule');
  assert.equal(N.portion('2 slices', 'de'), '2 Scheiben'); assert.equal(N.portion('1 cup (150 g)', 'es'), '1 taza (150 g)'); assert.equal(N.portion('2 large eggs', 'de'), '2 Eier'); assert.equal(N.portion('1 ladle (80 g)', 'de'), '80 g'); assert.equal(N.portion('1 ladle', 'de'), '1 ladle');
  const h = M.pageHTML({ id: 'p', uid: 'u', by: 'Lena', src: 'https://x.supabase.co/a.jpg', title: 'Frühstück', lvl: 'high', md: { v: 1, lvl: 'high', net: 30, verdict: 'NEIN', items: [{ name: 'Scrambled eggs', portion: '2 large eggs', v: 'JA' }, { name: 'Toasted bread', portion: '2 slices', v: 'NEIN' }], total: { kcal: 400, carbs: 34, fiber: 4, protein: 18 } } }, { l: 'de' });
  assert.ok(h.includes('<span>Rührei</span><small>2 Eier</small>') && h.includes('<b>Toast<small>2 Scheiben</small></b>') && !/slices|Scrambled/.test(h));
  assert.match(R('u/index.html'), /food-names-core\.js"><\/script>\n<script src="\.\.\/meal-detail-core\.js/, 'the public page too');
});
