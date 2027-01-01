/* 30 Dec 2026 (Emmanuel, about photos of single ingredients sent one after the other for points: "one apple is not really a meal ... so they
   just get the point as if they went grocery shopping ... It shouldn't be equivalent of a whole actual meal"). food-points-core.js one(). */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), F = require('../food-points-core.js'), G = require('../grocery-hunt-core.js'), NOW = Date.now();
test('one food by its name, in three languages', () => {
  for (const n of ['Apple', 'A red apple', 'Carrots', 'Bag of carrots', 'Cherry tomatoes', 'Apfel', 'Ein Apfel', 'Karotten', 'Möhren', 'Banane', 'Manzana', 'Zanahorias', 'Plátano', 'Walnuts']) assert.equal(F.oneName(n), true, n);
  for (const n of ['Apple pie', 'Carrot soup', 'Greek salad', 'Apple with peanut butter', 'Karottensuppe', 'Apfelkuchen', 'Rührei', 'Tortilla de patatas', 'Scrambled eggs', 'Salmon', 'Steak', 'Lentil soup', 'Omelette', '', null]) assert.equal(F.oneName(n), false, String(n));
});
test('the photo check says so OR its one dish has a plain name (1 Jan 2027; before: the check\'s word alone)', () => {
  assert.equal(F.one({ single: true, dishes: [{ name: 'Mystery fruit' }] }), true); assert.equal(F.one({ single: false, dishes: [{ name: 'Apple' }] }), true, 'the way round it is closed'); assert.equal(F.one({ single: false, dishes: [{ name: 'Lentil soup' }] }), false);
  assert.equal(F.one({ dishes: [{ name: 'Apple' }] }), true); assert.equal(F.one({ dishes: [{ name: 'Apple' }, { name: 'Cheese' }] }), false, 'two foods are a snack plate');
  assert.equal(F.one({ items: [{ name: 'Karotten' }] }), true); assert.equal(F.one({}), false); assert.equal(F.one(null), false);
});
test('it pays like shopping, whatever its percent', () => {
  assert.equal(F.ONE, G.XP.trip, 'the shopping bonus'); assert.equal(F.ONE_LOG, G.XP.ownPhoto, 'a photo in the shop');
  assert.equal(F.worth({ pct: 95, one: true }), 10); assert.equal(F.worth({ pct: 95 }), 475); assert.equal(F.worth({ one: true, ai: true }), 0, 'an AI picture still pays nothing');
});
test('ten of them on one day are 10 XP together; a real meal afterwards still reaches its full percent', () => {
  const led = []; let sum = 0;
  const post = o => { const x = F.plan(led, NOW, o); if (x) { led.push({ ts: NOW, day: F.dayKey(NOW), amt: x.amt, src: F.SRC, eventId: x.eventId, pct: x.pct == null ? undefined : x.pct, one: x.one ? 1 : undefined }); sum += x.amt; } };
  for (let i = 0; i < 10; i++) post({ pct: 72 + i, one: true }); assert.equal(sum, 10); assert.equal(led.length, 1);
  assert.equal(F.today(led, NOW).pct, null, 'an apple is not the best meal photo of the day');
  post({ pct: 80 }); assert.equal(sum, 400, '80 % of 500 in all'); post({ pct: 95, one: true }); assert.equal(sum, 400);
  assert.equal(new Set(led.map(e => e.eventId)).size, led.length);
});
test('in the chat: the popup says +10 XP and why, the photo is not logged as a meal, the ledger says it was one food', () => {
  const js = R('community-chat.js'), i = js.indexOf('const PHOTO_XP=500;'), code = js.slice(i, js.indexOf('async function sendPhoto(){'));
  const S = { ledger: [] }, V = { state: () => S, awardWith: (amt, label, src, eventId, extra) => { S.ledger.push(Object.assign({ ts: Date.now(), day: F.dayKey(Date.now()), amt, label, src, eventId }, extra)); return amt; } };
  const W = { LowiFoodPoints: F, LowiVitalsBridge: V }, tr = k => k;
  const api = new Function('W', 'tr', 'foodScore', 'env', code.replace(/\bsel\b/g, 'env.sel') + '\nreturn {payPhoto,pinPay,pinXp};')(W, tr, ai => ({ p: ai.p }), {});
  const pin = { ai: { st: 'ok', p: 95, res: { single: true, dishes: [{ name: 'Carrots' }] } } };
  assert.deepEqual(api.pinXp(pin), { t: '+10 XP', on: true, why: 'xpOneWhy' }); assert.equal(api.payPhoto(api.pinPay(pin)), 10);
  assert.equal(S.ledger[0].one, 1); assert.equal(S.ledger[0].label.indexOf('xpOne'), 0); assert.equal(api.payPhoto(api.pinPay(pin)), 0);
  assert.match(js, /function logChatMeal\([^\n]*\|\|oneFood\(food\)\)return null;/);
  assert.deepEqual(api.pinXp(pin), { t: 'xpOne0', on: false, why: 'xpOneUsed' }); /* 1 Jan 2027: said before it is sent */
  for (const w of ['Snack points used for today. A full plate pays up to 500.', 'Snack-Punkte für heute sind vergeben. Ein voller Teller bringt bis zu 500.', 'Puntos de tentempié de hoy ya usados. Un plato completo paga hasta 500.', 'A snack gives 10 XP once a day. A full plate pays up to 500.']) assert.ok(js.includes(w), w);
});
test('logged outside the chat it gives 3 instead of 15, no meal quest, and is no plate in Today', () => {
  const ix = R('index.html'); assert.match(ix, /this\.mealOne\(data\)\?LowiFoodPoints\.ONE_LOG:this\.MEAL_XP/); assert.match(ix, /const one=this\.mealOne\(data\);if\(one\)log\.one=1;/);
  assert.match(R('meal-result.js'), /if \(!x\.why && x\.one\) small = t\('xpOne', l\);/);
  for (const w of ['one food alone is no whole meal', 'ein Lebensmittel allein ist keine ganze Mahlzeit', 'un solo alimento no es una comida entera']) assert.ok(R('meal-result.js').includes(w), w);
});
test('the server\'s photo check answers the question, and says no when it is not sure', () => {
  const ts = R('supabase/functions/food-photo/index.ts'); assert.match(ts, /single: \{ type: "BOOLEAN" \}/); assert.match(ts, /required: \["is_food", "single", "dishes"/);
  assert.match(ts, /single is false for anything cooked or prepared[\s\S]{0,260}whenever you are not sure/);
});
