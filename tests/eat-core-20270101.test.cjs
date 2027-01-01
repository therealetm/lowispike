/* tests/eat-core-20270101.test.cjs (1 Jan 2027): the Kitchen's engine: a real alternative for everything a person eats, two ways, and
   nobody who is growing or pregnant on less food. Pure, no browser. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), E = require('../eat-core.js'), B = require('../eat-recipes.js'), P = require('../eat-pics.js');
const meals = l => E.merge(null, { meals: l.map(x => ({ name: x[0], k: x[1], slot: x[2], week: x[7] || 7, kcal: x[3], carbs: x[4], eur: x[5], min: x[6] })) }, 1);
/* a worked example: a day out of bags and boxes */
const DAY = [['Filled rolls and a cola', 'rollsmeal', 'b', 820, 120, 4.9, 6], ['Snacks from the bakery', 'snackbag', 's', 760, 95, 4.6, 5], ['Doener with bread', 'doener', 'l', 950, 88, 7.5, 8], ['Instant noodles', 'ramen', 's', 520, 70, 1.2, 7],
  ['Fried rice with chicken', 'friedrice', 'd', 1015, 135, 6.5, 20], ['Iced tea', 'juice', 'x', 180, 44, 1.9, 1], ['Fruit yoghurt with cereal', 'fruityog', 's', 440, 82, 2.6, 4]];
const all = Object.keys(E.A);

test('the worked example, strict: 4,685 kcal, 634 g, 29.20 becomes 2,310 kcal, 66 g, 15.50, and about 51 minutes become about 40', () => {
  const pl = E.plan(meals(DAY), { way: 'strict' });
  assert.deepStrictEqual(pl.usual, { kcal: 4685, carbs: 634, eur: 29.2, min: 51 });
  assert.deepStrictEqual([pl.friendly.kcal, pl.friendly.carbs, pl.friendly.eur], [2310, 66, 15.5]); assert.ok(Math.abs(pl.friendly.min - 40) <= 2, String(pl.friendly.min));
  const by = Object.fromEntries(pl.rows.map(r => [r.x.k, [r.alt.id, r.alt.kcal, r.alt.carbs, r.alt.eur]]));
  assert.deepStrictEqual(by, { rollsmeal: ['rolls', 320, 6, 1.4], snackbag: ['snackbox', 480, 12, 1.15], doener: ['doenerbox', 500, 12, 7.7], ramen: ['konjac', 130, 3, 1.6], friedrice: ['cfried', 620, 16, 2.6], juice: ['lemonwater', 0, 1, .05], fruityog: ['yobowl', 260, 16, 1] });
});
test('a week, a month and a year are the same day counted out; an unknown span is a day', () => {
  const p = meals(DAY), d = E.plan(p, { way: 'strict' }); for (const [s, n] of [['w', 7], ['m', 30], ['y', 365]]) { const x = E.plan(p, { way: 'strict', span: s }); assert.strictEqual(x.span, s); assert.strictEqual(x.usual.kcal, 4685 * n); assert.strictEqual(x.friendly.carbs, 66 * n); }
  assert.strictEqual(E.plan(p, { way: 'strict', span: 'q' }).span, 'd'); assert.strictEqual(d.friendly.kcal, 2310);
});
test('like for like: every kind of food finds something of its own sort, and never more carbs or a dish from the NO list', () => {
  for (const k of E.kinds.filter(x => x !== 'ok' && x !== 'other')) { const it = E.item({ n: k, k, week: 7 }); for (const way of ['strict', 'slow']) { const a = E.swap(it, E.blank(), { way, turn: 0 }); assert.ok(a, k + ' ' + way); assert.ok(a.carbs < it.carbs, k + ': ' + a.carbs + ' against ' + it.carbs); } }
  assert.match(E.swap(E.item({ n: 'x', k: 'burger' }), E.blank(), { way: 'strict' }).n[0], /burger/i); assert.match(E.swap(E.item({ n: 'x', k: 'doener' }), E.blank(), { way: 'strict' }).n[0], /d.ner/i); assert.match(E.swap(E.item({ n: 'x', k: 'pizza' }), E.blank(), { way: 'strict' }).n[0], /pizza/i);
  const no = /\b(rice|pasta|potato(es)?|flour|sugar|honey|syrup|oats|wheat|bread|banana|juice|pork|ham|bacon|wine|beer)\b/i;
  for (const id of B.ids) for (const x of B.parts(id, 0)) assert.doesNotMatch(x.n.replace(/no added sugar|^Soya pasta$/g, ''), no, id + ': ' + x.n);
});
test('allergies and refused foods are kept: nothing with them is offered, and where nothing is left it says so', () => {
  for (const tag of ['milk', 'egg', 'nuts', 'fish', 'shellfish', 'soy', 'beef', 'meat']) { const p = E.merge(meals(DAY), { avoid: [tag] }, 1); for (const way of ['strict', 'slow']) for (const r of E.plan(p, { way }).rows) if (r.alt) assert.ok(E.fits(r.alt, p), tag + ': ' + r.alt.id); }
  const p = E.merge(meals([['Doener', 'doener', 'l', 850, 82, 7.5, 8]]), { avoid: ['milk', 'egg', 'nuts', 'poultry', 'beef', 'soy', 'gluten'] }, 1), pl = E.plan(p, { way: 'strict' }); assert.ok(!pl.rows[0].alt || E.fits(pl.rows[0].alt, p)); if (!pl.rows[0].alt) assert.strictEqual(pl.open, 1);
});
test('two ways: about 66 g and about 120 g a day; the gentle one adds one easy carb at most once to a meal', () => {
  assert.deepStrictEqual(E.WAYS, { strict: { carbs: 66 }, slow: { carbs: 120 } }); const p = meals(DAY), s = E.plan(p, { way: 'slow' }), h = E.plan(p, { way: 'strict' });
  assert.ok(s.friendly.carbs > h.friendly.carbs && s.friendly.carbs <= 125, String(s.friendly.carbs)); assert.ok(h.rows.every(r => !r.side)); const slots = s.rows.filter(r => r.side).map(r => r.x.slot); assert.strictEqual(new Set(slots).size, slots.length);
});
test('nobody under 18 and nobody pregnant is put on less food: nothing is swapped, nothing is cut', () => {
  for (const [p, who] of [[meals(DAY), { age: 9 }], [meals(DAY), { age: 17 }], [E.merge(meals(DAY), { care: ['pregnant'] }, 1), { age: 30 }]]) { assert.strictEqual(E.wayOf(p, who), 'young'); const pl = E.plan(p, { who }); assert.deepStrictEqual(pl.usual, pl.friendly); assert.ok(pl.rows.every(r => !r.alt)); const n = E.next(p, Date.UTC(2027, 0, 1, 12), { who }); assert.ok(n && n.x && !n.alt); }
  assert.notStrictEqual(E.wayOf(meals(DAY), { age: 30 }), 'young'); assert.strictEqual(E.ageOf('2010-01-02', Date.UTC(2027, 0, 1, 12)), 16); assert.strictEqual(E.ageOf('', 0), null);
});
test('medicine for blood sugar or a kidney illness: the strict way is not there without a doctor', () => {
  for (const c of ['sugarmeds', 'kidney']) { const p = E.clean(Object.assign(E.merge(meals(DAY), { care: [c] }, 1), { way: 'strict' })); assert.strictEqual(E.strictOk(p), false, c); assert.strictEqual(E.wayOf(p, { age: 40 }), 'slow', c); }
  assert.strictEqual(E.strictOk(meals(DAY)), true);
});
test('"Tell more" adds to what is known: the same dish again replaces the old one, an answer once given stays, the age too', () => {
  let p = E.merge(meals(DAY), { avoid: ['nuts'], care: ['none'], goal: 'sugar' }, 1); p.adult = true; p = E.merge(p, { meals: [{ name: 'Instant noodles', k: 'ramen', slot: 's', week: 2, kcal: 400, carbs: 60, eur: 1, min: 5 }, { name: 'Pizza', k: 'pizza', slot: 'd', week: 1, kcal: 1000, carbs: 120, eur: 9, min: 20 }] }, 2);
  assert.strictEqual(p.items.length, 8); assert.strictEqual(p.items.filter(x => x.k === 'ramen')[0].week, 2); assert.deepStrictEqual([p.avoid, p.care, p.goal, p.adult], [['nuts'], ['none'], 'sugar', true]);
  assert.strictEqual(E.clean({ adult: 'yes' }).adult, null); assert.strictEqual(E.clean({ adult: false }).adult, false);
});
test('what is missing is named, and junk in the phone\'s memory never breaks it', () => {
  assert.deepStrictEqual(E.missing(meals(DAY)).slice().sort(), ['avoid', 'blood', 'budget', 'care', 'goal', 'never']); assert.strictEqual(E.ready(E.blank()), false); assert.strictEqual(E.ready(meals(DAY)), true);
  for (const j of [null, 1, 'x', [], { items: 'x' }, { items: [null, {}, { n: '<b>', k: 'nope', week: 'x' }] }, { meals: [{ name: 'a', k: 'pizza', week: 1e9, kcal: -5 }] }]) { const p = E.clean(j); assert.ok(Array.isArray(p.items)); E.plan(p, { way: 'slow' }); E.next(p, 0, {}); }
});
test('a bank file is added up on the phone: only food shops with their totals leave it, never the person, the account or anything else', () => {
  const csv = 'Date,Description,Amount\n2026-12-01,REWE Markt 12,-23.50\n2026-12-03,REWE Markt 12,-12.00\n2026-12-04,Dr. Lena Example Praxis,-80.00\n2026-12-05,Lieferando,-18.90\n2026-12-06,Transfer to Sam DE00 1234,-400.00\n', b = E.bank(csv);
  assert.ok(b && /rewe/i.test(b.text) && /35[.,]5/.test(b.text), b && b.text); assert.doesNotMatch(b.text, /Praxis|Example|Sam|DE00|400/); assert.strictEqual(E.bank('hello'), null);
});
test('every dish has its name in three languages, a recipe, and a place for its picture; the list for the pictures is complete', () => {
  const doc = R('docs/FOOD-PICTURES.md'); for (const id of all) { const a = E.alt(id); assert.ok(a.n.length === 3 && a.n.every(x => x && !/[!—]/.test(x)), id); if (a.recipe === 'own') for (const l of [0, 1, 2]) { assert.ok(B.parts(id, l).length, id); assert.ok(B.steps(id, l).length, id); } assert.ok(doc.includes('`' + id + '`'), id + ' is in docs/FOOD-PICTURES.md'); }
  for (const id of Object.values(P.OLD)) assert.ok(doc.includes('`' + id + '`'), id); for (const id of P.HAVE) { const b = fs.readFileSync(path.join(__dirname, '..', 'fy-img', id + '.webp')); assert.ok(b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP' && b.length < 150e3, id + ' is a real, small picture'); assert.ok(doc.includes('`' + id + '`'), id); } assert.ok(P.HAVE.length >= 30); assert.strictEqual(new Set(P.HAVE).size, P.HAVE.length);
});
test('every ingredient of the Kitchen\'s own recipes has its symbol', () => {
  for (const [k, x] of Object.entries(B.I)) assert.ok(B.signFor(x[0]), k + ': ' + x[0]); assert.strictEqual(B.signFor('Garlic'), '🧄'); assert.strictEqual(B.signFor('Ground almonds'), '🌰'); assert.strictEqual(B.signFor('Low-fat quark'), '🥣'); assert.ok(B.parts('pizza', 1).every(x => x.e));
});
test('the server hears with the same words: kinds, allergies and illnesses are the same lists', async () => {
  const s = R('supabase/functions/eat-in/eat.ts'), list = n => JSON.parse(new RegExp('export const ' + n + ' = (\\[[^\\]]*\\])').exec(s)[1]);
  assert.deepStrictEqual(list('KINDS').slice().sort(), E.kinds.slice().sort()); assert.deepStrictEqual(list('CARE').filter(x => x !== 'none').sort(), E.CARE.slice().sort());
  for (const t of list('TAGS')) assert.ok(t === 'none' || E.TAGS.includes(t) || E.GROUP[t], t);
  assert.match(R('supabase/functions/lowi-ai/index.ts'), /LIMITS\.eat = 6/); assert.doesNotMatch(s, /console\./);
});
/* 1 Jan 2027, afternoon: a meal is a tap */
test('tiles: every one has a symbol, a name in three languages and a real kind; what is tapped becomes a normal week', () => {
  for (const x of E.PICK) { assert.ok(x.sign && x.n.length === 3 && x.n.every(Boolean) && E.kinds.includes(x.k) && E.TILES.includes(x.group), x.id); }
  assert.strictEqual(new Set(E.PICK.map(x => x.id)).size, E.PICK.length);
  const two = E.TILES.map(g => E.PICK.filter(x => x.group === g).slice(0, 2).map(x => x.id)).flat(), m = E.fromTiles(two, 0), sum = g => m.filter(x => two.slice(E.TILES.indexOf(g) * 2, E.TILES.indexOf(g) * 2 + 2).includes(E.tileOf(x))).reduce((a, x) => a + x.week, 0);
  assert.strictEqual(m.length, two.length); assert.ok(Math.abs(sum('b') - 7) < .6, 'one breakfast a day, whatever was tapped'); assert.ok(Math.abs(sum('m') - 14) < .6, 'two warm meals a day'); assert.ok(m.every(x => x.kcal > 0 || x.k === 'ok'));
});
test('tiles: a second tap takes the meal away, more and less move it, "not now" is not asked again', () => {
  const id = E.PICK[0].id; let p = E.toggleTile(E.clean(null), id, 1); assert.strictEqual(p.items.length, 1); const w = p.items[0].week, k = p.items[0].id; p = E.step(p, k, 1); assert.ok(p.items[0].week > w); p = E.step(E.step(p, k, -1), k, -1); assert.ok(!p.items[0] || p.items[0].week < w);
  p = E.toggleTile(E.toggleTile(E.clean(null), id, 1), id, 1); assert.strictEqual(p.items.length, 0); p.skip = ['goal']; assert.deepStrictEqual([...E.clean(p).skip], ['goal']);
});
test('the week\'s cost against the budget is the number shown for the week, not the day times seven', () => {
  const p = { budget: 40 }; assert.deepEqual(E.budget(p, { span: 'w', friendly: { eur: 54.02 } }), { week: 40, cost: 54.02, ok: false }); assert.deepEqual(E.budget(p, { span: 'd', friendly: { eur: 5 } }), { week: 40, cost: 35, ok: true }); assert.equal(E.budget({}, { span: 'w', friendly: { eur: 1 } }), null);
});
