'use strict';
/* 2 Jan 2027: a meal can be edited before and after it is shared: name, foods, grams and the preparation (meal-edit.js) */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), C = require('../meal-edit.js'), P = require('../meal-pop-core.js');
const food = (name, grams, kcal) => ({ name, grams, portion: '', kcal, protein: 5, carbs: 20, fiber: 2, sugar: 1, fat: 1 });
const open = () => { const s = C.fresh({ title: 'Porridge', foods: [food('Oats', 60, 220), food('Raspberries', 50, 25)] }); C.setRec(s, { ing: [{ n: 'Oats', q: '60 g' }, { n: 'Cocoa powder', q: '10 g' }, { n: 'Raspberries', q: '1 handful' }], steps: ['Cook the oats.', 'Stir in the cocoa.'] }); return s; };
test('nothing touched is nothing to save', () => { const s = open(); assert.strictEqual(C.dirty(s), false); assert.strictEqual(C.nextOf(s), 'what'); });
test('a changed step alone keeps foods and numbers and asks no AI', () => {
  const s = open(); s.steps[1].t = 'Mix the cocoa with water and pour it on top.'; assert.deepStrictEqual(C.changed(s), { title: false, foods: false, rec: true });
  const r = C.recOf(s); assert.strictEqual(r.own, true); assert.deepStrictEqual(r.ing.map(i => i.n), ['Oats', 'Cocoa powder', 'Raspberries']); assert.match(r.steps[1], /on top/); assert.strictEqual(C.foodsOf(s, P.regram).need, false); assert.strictEqual(C.nextOf(s), 'save');
});
test('more grams are worked out on the phone, in the recipe too; the untouched line stays as written', () => {
  const s = open(); s.foods[0].g = 120; const f = C.foodsOf(s, P.regram); assert.strictEqual(f.need, false); assert.strictEqual(f.foods[0].kcal, 440); assert.deepStrictEqual(C.ingOf(s), [{ n: 'Oats', q: '120 g' }, { n: 'Cocoa powder', q: '10 g' }, { n: 'Raspberries', q: '1 handful' }]);
});
test('a renamed or new food needs numbers, a removed one leaves the recipe', () => {
  const s = open(); s.foods[1].name = 'Blueberries'; assert.strictEqual(C.foodsOf(s, P.regram).need, true); assert.ok(C.ingOf(s).some(i => i.n === 'Blueberries') && !C.ingOf(s).some(i => i.n === 'Raspberries'));
  s.foods.pop(); assert.deepStrictEqual(C.ingOf(s).map(i => i.n), ['Oats', 'Cocoa powder']);
});
test('a dish of several things never swallows its ingredients', () => {
  const s = C.fresh({ title: 'Casserole', foods: [food('Zucchini chicken casserole with cheese', 250, 375)] }); C.setRec(s, { ing: [{ n: 'Zucchini', q: '400 g' }, { n: 'Chicken', q: '300 g' }, { n: 'Cheese', q: '80 g' }], steps: ['Bake it.'] });
  assert.deepStrictEqual(C.ingOf(s).map(i => i.n), ['Zucchini', 'Chicken', 'Cheese']); s.foods[0].g = 300; assert.deepStrictEqual(C.ingOf(s).map(i => i.n), ['Zucchini', 'Chicken', 'Cheese']);
});
test('what was said comes back in foods and steps, unchanged foods keep their numbers', () => {
  const s = open(); assert.ok(C.apply(s, { dishes: [{ name: 'Oats', grams: 60, kcal: 999 }, { name: 'Almond butter', grams: 15, kcal: 95 }], recipe: { ing: [{ n: 'Oats', q: '60 g' }, { n: 'Almond butter', q: '1 tbsp' }, { n: 'Water', q: '50 ml' }], steps: ['Cook the oats.', 'Mix cocoa and water.', 'Almond butter on top.'] } }));
  assert.strictEqual(C.foodsOf(s, P.regram).foods[0].kcal, 220); assert.strictEqual(C.stepsOf(s).length, 3); assert.ok(C.dirty(s)); assert.deepStrictEqual(C.ingOf(s).map(i => i.q), ['60 g', '1 tbsp', '50 ml']);
  assert.strictEqual(C.apply(open(), { dishes: [] }), false);
});
test('before the recipe is there a saved meal never loses it', () => { const s = C.fresh({ title: 'A', foods: [food('Oats', 60, 220)] }); s.title = 'B'; assert.deepStrictEqual(C.changed(s), { title: true, foods: false, rec: false }); });
test('EN, DE and ES, everything a person wrote is escaped, one filled button', () => {
  for (const k in C.T) { assert.strictEqual(C.T[k].length, 3, k); for (const x of C.T[k]) assert.ok(x && !/[!\u2014]/.test(x), k); }
  const s = open(); s.title = '<img src=x>'; s.steps[0].t = '"><b>'; const h = C.html(s, { l: 'de', src: 'blob:x' }); assert.ok(!h.includes('<img src=x>') && !h.includes('"><b>')); assert.strictEqual((h.match(/class="bx-btn"/g) || []).length, 1); assert.match(h, /Zubereitung/); assert.match(h, /data-mic maxlength/);
});
test('the button stands on the own meal and in its recipe, never for others', () => {
  const M = require('../meal-detail-core.js'), p = { id: '1', by: 'Lena', title: 'Soup', lvl: 'low', src: 'https://x.example/a.jpg', mine: true };
  for (const [l, w] of [['en', 'Edit'], ['de', 'Bearbeiten'], ['es', 'Editar']]) assert.ok(M.pageHTML(p, { l, fix: true }).includes('<span>' + w + '</span>'));
  assert.ok(!M.pageHTML(Object.assign({}, p, { mine: false }), { l: 'en', fix: true }).includes('data-lm="fix"')); assert.ok(!M.pageHTML(p, { l: 'en', fix: true, public: true }).includes('data-lm="fix"'));
  const rec = { ing: [{ n: 'Oats', q: '' }], steps: ['Cook.'], own: true }; assert.match(M.recipeHTML(rec, { l: 'en', state: 'ready', edit: true, by: 'Lena' }), /Written by Lena\./); assert.match(M.recipeHTML(rec, { l: 'en', state: 'ready', edit: true }), /Edit the recipe/);
});
test('own words pass as written, powder is food, the three filters are one', () => {
  const F = require('../follow-meals-core.js'), r = { title: 'x', ing: [{ n: 'Whey', q: '30 g' }], steps: ['Stir in 30 g protein powder.', 'Mix 30 g Eiweißpulver.', 'Has 30 g protein.'] };
  assert.strictEqual(F.recipe(r, 'x').steps.length, 2); assert.strictEqual(F.recipe(Object.assign({ own: true }, r), 'x').steps.length, 3); assert.strictEqual(F.recipe(Object.assign({ own: true }, r), 'x').own, true);
});
test('the server takes the recipe along, gives it back, and translates the own words instead of the photo', () => {
  const S = R('supabase/functions/lowi-ai/index.ts'), q = R('supabase/tx/meal_recipe_save_20270102.sql'); assert.match(S, /recipe: edited/); assert.match(S, /translatePrompt\(/); assert.match(S, /b\.exact === true/);
  assert.match(q, /m\.user_id = me/); assert.match(q, /from public, anon/); assert.match(R('community-chat.js'), /LowiMealEdit\.saveRecipe\(pin\.id/);
});
