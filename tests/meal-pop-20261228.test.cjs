'use strict';
/* 28 Dec 2026, the stats popup in the Community composer. The owner, with a picture: "Build the LOWiSPIKE stats popup exactly like the
   reference image ... Chat meal card above stays unchanged. Popup is temporary, not shared in chat yet ... Glowing teal corner brackets
   on all four corners around the popup only ... food photo large at top ... Dish name full, no truncation. Score big ... Protein + fibre
   highlighted (foundations), net carbs secondary. Actions below: Recipe autofilled / Turn into AI cooking video / Add ingredients to
   grocery list. Buttons: Share recipe with community / Save meal to profile. Edit button highlighted a little: Edit meal for accuracy ...
   one small logo only, no watermark noise, no extra stats boxes." */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), src = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const P = require('../meal-pop-core.js'), N = require('../food-names-core.js');
const chat = src('community-chat.js'), css = src('meal-pop.css'), index = src('index.html');
const names = (a, l) => P.items(a.map(n => ({ name: n, grams: 100 })), l || 'en', N).map(i => i.n);
const FOODS = [{ name: 'Zucchini chicken casserole with cheese', grams: 250 }, { name: 'Mixed green salad with cucumber', grams: 120 }, { name: 'Vinaigrette dressing', grams: 15 }];
const front = o => P.html(Object.assign({ st: 'ok', l: 'en', title: 'Zucchini chicken bake', img: 'blob:x', ring: '<span class="la">98 %</span>', kcal: 520, nut: { protein: 39.4, fibre: 8, net: 6 }, foods: FOODS, gro: { items: P.items(FOODS, 'en', N) } }, o));

test('the popup has everything the owner listed, in his order', () => {
    const h = front(), at = s => { const i = h.indexOf(s); assert.ok(i >= 0, s); return i; };
    assert.strictEqual((h.match(/class="smp-c smp-(tl|tr|bl|br)"/g) || []).length, 4, 'four corner brackets');
    assert.strictEqual((h.match(/LOWiSPIKE/g) || []).length, 1, 'one small logo');
    const order = ['smp-img', 'Zucchini chicken bake</h3>', '98 %', '<b>520</b> kcal', '<b>39 g</b> protein', '<b>8 g</b> fibre', '6 g net carbs', '<b>Recipe</b>', 'Autofilled', '<b>AI Video</b>', '<b>Grocery List</b>', 'Share recipe with community', 'Save meal to profile', 'Edit meal for accuracy', 'aria-label="Add a food"'].map(at);
    assert.deepStrictEqual(order, order.slice().sort((a, b) => a - b));
    assert.match(h, /Zucchini chicken casserole with cheese •\u00a0250\u00a0g/); assert.match(h, /Vinaigrette dressing •\u00a015\u00a0g/);
    assert.match(h, /class="smp-key"><b>39 g/); assert.match(h, /class="smp-net">6 g/);
    assert.doesNotMatch(h, /0:45/, 'no length of a video that does not exist yet');
    assert.doesNotMatch(css, /text-overflow|line-clamp/, 'no name is cut');
});
test('the dishes become things to buy: the six of the picture, in three languages', () => {
    assert.deepStrictEqual(names(FOODS.map(f => f.name)), ['Zucchini', 'Chicken', 'Cheese', 'Salad greens', 'Cucumber', 'Vinaigrette dressing']);
    assert.deepStrictEqual(names(['Zucchini-Hähnchen-Auflauf mit Käse', 'Hähnchenschenkel mit Pilzen und Tomaten'], 'de'), ['Zucchini', 'Hähnchen', 'Käse', 'Hähnchenschenkel', 'Pilze', 'Tomaten']);
    assert.deepStrictEqual(names(['Pastel de calabacín y pollo', 'Ensalada verde con pepino', 'Pollo a la plancha'], 'es'), ['Calabacín', 'Pollo', 'Hojas verdes', 'Pepino']);
});
test('a food that is not plainly a dish is never taken apart or guessed', () => {
    assert.deepStrictEqual(names(['Coconut milk', 'Rice noodles', 'Goat cheese', 'Caesar salad', 'Butternut squash soup']), ['Coconut milk', 'Rice noodles', 'Goat cheese', 'Caesar salad', 'Butternut squash soup']);
    assert.deepStrictEqual(names(['Buttermilch', 'Griechischer Joghurt', 'Hähnchenauflauf'], 'de'), ['Buttermilch', 'Griechischer Joghurt', 'Hähnchen']);
    assert.deepStrictEqual(names(['', null, '   ']), []); assert.deepStrictEqual(P.items(null, 'en', N), []);
    assert.deepStrictEqual(names(['Grilled salmon', 'Salmon']), ['Salmon'], 'once each');
    assert.ok(P.items(Array.from({ length: 30 }, (_, i) => ({ name: 'Thing ' + i })), 'en', N).length <= 14);
    assert.deepStrictEqual(P.items([{ name: 'Rice with dill' }], 'en', null).map(i => i.n), ['Rice', 'Dill'], 'works without the names list');
    assert.deepStrictEqual(names(['Tuna in water']), ['Tuna'], 'water is not on a shopping list');
});
test('the amount stays only with a food bought as it is: the chicken in 250 g of casserole is not 250 g of chicken', () => {
    const q = Object.fromEntries(P.items([{ name: 'Chicken casserole', grams: 250 }, { name: 'Grilled salmon', grams: 150 }, { name: 'Rice', portion: '1 cup' }], 'en', N).map(i => [i.n, i.q]));
    assert.deepStrictEqual(q, { Chicken: '', Salmon: '150 g', Rice: '1 cup' });
});
test('other grams for one food: its numbers follow in proportion, on the phone; nonsense changes nothing', () => {
    const d = { name: 'A', grams: 200, kcal: 300, protein: 20, carbs: 10, fiber: 5, fat: 8, sugar: 2, portion: '1 plate' }, h = P.regram(d, '100');
    assert.deepStrictEqual([h.grams, h.kcal, h.protein, h.carbs, h.fiber, h.fat, h.portion], [100, 150, 10, 5, 2.5, 4, '']);
    assert.strictEqual(d.kcal, 300, 'the food itself is not changed'); assert.strictEqual(P.regram(d, '1,5e9').grams, 3000);
    for (const bad of ['', '0', '-5', 'x', 200]) assert.strictEqual(P.regram(d, bad), d, String(bad));
    assert.strictEqual(P.regram({ name: 'B', kcal: 10 }, 50).grams, undefined, 'a food without grams cannot be scaled');
});
test('groceries: ticked by default, a tap leaves one out, the line says what a tap does and what happened', () => {
    const it = P.items(FOODS, 'en', N); assert.match(front(), />Add 6 items</); it[0].on = false;
    const h = front({ gro: { items: it } }); assert.match(h, />Add 5 items</); assert.match(h, /data-csfix="tick" data-i="0" aria-pressed="false"/);
    assert.match(front({ gro: { items: it, state: 'on' } }), /On your list</);
    assert.match(front({ gro: { items: it.map(i => ({ n: i.n, on: false })) } }), /data-csfix="list" disabled/);
    assert.match(chat, /S\.addIngredients\(list\.map\(i=>\(\{n:i\.n,q:i\.q\}\)\)/); assert.match(chat, /if\(pin\.list==='on'\)\{try\{if\(W\.tdShopOpen\)W\.tdShopOpen\(\)/, 'a second tap opens the list they are on');
});
test('names from a photo or a person are escaped on every page', () => {
    const bad = '<img src=x onerror=1>"', v = { title: bad, foods: [{ name: bad, grams: 5, portion: bad }, { name: bad + '2', portion: bad }], gro: { items: [{ n: bad, q: bad }] }, rec: { st: 'ok', ing: [{ n: bad, q: bad }], steps: [bad] }, txt: { add: bad, say: bad }, msg: bad, img: 'x"y' };
    for (const view of ['front', 'edit', 'recipe']) { const h = front(Object.assign({ view }, v)); assert.doesNotMatch(h, /<img src=x/); assert.doesNotMatch(h, /src="x"y"/); }
});
test('the recipe page: ingredients and steps; while they are written; and honest when they could not be', () => {
    const r = o => front({ view: 'recipe', rec: o });
    assert.match(r({ st: 'load' }), /Writing the steps…/); assert.match(r({ st: 'ok', ing: [{ n: 'Zucchini', q: '400 g' }], steps: ['Heat the oven.'] }), /<li><span>Zucchini<\/span><small>400 g<\/small><\/li>[\s\S]*<ol class="smp-steps"><li>Heat the oven\.<\/li>/);
    assert.match(r({ st: 'foods', why: 'bad_request' }), /could not be written right now[\s\S]*data-csfix="recgo">Try again/); assert.match(r({ st: 'foods' }), /Zucchini chicken casserole with cheese/, 'the foods the scan saw stay');
    assert.doesNotMatch(r({ st: 'foods', why: 'limit' }), /recgo/);
});
test('Share is the same send as before, Save keeps it on this phone only and says so honestly', () => {
    assert.match(chat, /if\(k==='share'\)\{send\(\);return;\}if\(k==='save'\)popSave\(pin\);/);
    assert.match(chat, /pin\.saved=ok;pin\.msg=ok\?'':W\.LowiMealPop\.t\('saveFail',LC\(\)\)/); assert.match(chat, /if\(!ok\)return;logChatMeal\(ai,'',pin\.id\);/, 'the same id as a share: logged once');
    assert.match(front({ saved: true }), /Saved to profile/); assert.match(front({ busy: 'share' }), /Sharing…/);
    const fn = chat.slice(chat.indexOf('async function popSave'), chat.indexOf('function foodWanted')); assert.doesNotMatch(fn, /mediaUpload|submitPhoto|fetch\(/, 'nothing is uploaded or shared');
});
test('a kept meal: in the Saved list with its picture, recipe added later, off and on again, honest when the phone is full', async () => {
    const mem = {}; let full = false, seen = 0;
    const W = { localStorage: { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { if (full) throw new Error('quota'); mem[k] = String(v); } }, dispatchEvent: () => { seen++; }, CustomEvent: class { }, addEventListener() { } };
    const D = { documentElement: { lang: 'en' }, addEventListener() { }, querySelectorAll: () => [], createElement: () => ({ style: {}, setAttribute() { }, addEventListener() { } }) };
    W.document = D; D.body = {}; D.head = { appendChild() { } };
    new Function('window', 'document', 'localStorage', 'CustomEvent', src('chat-post-save.js'))(W, D, W.localStorage, W.CustomEvent);
    const S = W.LowiChatPost, m = { id: 'pabc', preview: 'data:image/jpeg;base64,AA', title: 'Zucchini chicken bake', by: 'Lena', lvl: 'low', md: { a: 1 } };
    assert.strictEqual(await S.keepMeal(m), true); assert.strictEqual(S.isSaved('pabc'), true);
    assert.strictEqual(S.keepRecipe('pabc', { title: 'Bake', ing: [{ n: 'Zucchini', q: '' }], steps: ['One.'] }), true);
    const e = S.saved()[0]; assert.deepStrictEqual([e.title, e.local, e.src, e.rec.steps[0], e.md.a], ['Zucchini chicken bake', 1, m.preview, 'One.', 1]);
    S.toggle({ id: 'pabc', src: 'blob:x' }); assert.strictEqual(S.isSaved('pabc'), false); S.toggle({ id: 'pabc', src: 'blob:x' }); assert.strictEqual(S.saved()[0].rec.steps[0], 'One.', 'taken out and put back on the meal page: still the whole meal');
    full = true; assert.strictEqual(await S.keepMeal(Object.assign({}, m, { id: 'pxyz' })), false); assert.strictEqual(await S.keepMeal({}), false);
});
test('Saved on the own page opens a kept meal as a meal', () => {
    assert.match(index, /function savedMealOpen\(id\)\{[\s\S]{0,700}LowiMeal\.open\(/); assert.match(index, /case "pv-open": if \(e\.target\.closest\("\.fy-lbtn"\)\) break; if \(savedMealOpen\(b\.dataset\.id\)\) break;/);
    assert.match(index, /if \(kind === "saved" && window\.LowiChatPost && LowiChatPost\.load\)/);
});
/* rewritten 29 Dec 2026 (DECISIONS.md "Food video: one tap, made on the phone"). Before: openFood first asked the Studio's paywall when it came
   with a meal ("who may use it stays the Studio's decision"). The food video is now made on the phone, costs nothing and is for everyone. */
test('AI Video opens the Studio\'s own Food video with this meal in it; it is for everyone', () => {
    const f = src('studio-frame.js'), a = src('studio/ai-media.js');
    assert.match(chat, /F\.food\(\{photo:pin\.blob,title:/); assert.match(f, /M\.openFood\(o\)/); assert.match(f, /function close\(\) \{\s+clearInterval\(askT\);/, 'leaving before it is loaded opens nothing later');
    assert.match(a, /function openFood\(o\) \{\s+\/\* 29 Dec 2026: no members' door in front of it any more/); /* 30 Dec 2026: it takes the same way as one of your own meals (before: if (o && o.photo) b64(o.photo, 1024)) */
    assert.match(a, /if \(o && \(o\.photo \|\| o\.src\)\) \{ fd\.back = !!o\.back; bring\(o\); \}/); assert.match(a, /return takeFood\(bl, m\)/);
});
test('the recipe before sharing: from the picture itself, signed in, the same daily number, nothing kept; the old request is unchanged', () => {
    const f = src('supabase/functions/lowi-ai/index.ts'), i = f.indexOf('if (action === "photorecipe" && !b.id && b.image)'), blk = f.slice(i, f.indexOf('if (action === "photorecipe") {', i));
    assert.ok(i > 0 && blk.length > 400); assert.ok(f.indexOf('error: "sign_in"') < i, 'signed-in people only');
    assert.match(blk, /b\.image\.length < 3_000_000/); assert.ok(blk.indexOf('await take(') > 0 && blk.indexOf('await take(') < blk.indexOf('await gemini('), 'counted before it is written');
    assert.match(blk, /recipePrompt\(name, foodsOf\(\{ items: b\.foods \}\), LANG\[lang\]\)/); assert.match(blk, /cleanRecipe\(j, name\)/); assert.doesNotMatch(blk, /meal_recipes|console\./, 'nothing stored, nothing logged');
    assert.match(chat, /action:'photorecipe',lang:LC\(\),image,name:/); assert.match(chat, /if\(pin\.rec&&pin\.rec\.st!=='foods'\)return pin\.rec\.job;/, 'written once per list of foods');
});
test('it is loaded, cached offline, and the brackets, the dim and the small-phone form are only the popup\'s', () => {
    for (const f of ['meal-pop-core.js', 'meal-pop.css']) { assert.ok(index.includes(f + '?v='), f); assert.ok(src('sw.js').includes('"' + f + '"'), f); }
    assert.ok(index.indexOf('meal-pop-core.js?v=') < index.indexOf('community-chat.js?v='));
    assert.match(css, /html\.smp-open :is\(\.rm-bar,#rdDock\)\{filter:brightness/); assert.match(chat, /classList\.toggle\('smp-open',on\)/); assert.match(chat, /st\.contains\('rd-studon'\)/, 'no dim under the Studio');
    assert.match(css, /#csPhoto\.smp-low \.smp-body\{[^}]*overflow-y:auto/); assert.match(chat, /classList\.toggle\('smp-low',h<480\)/);
    assert.match(P.html({ st: 'look', l: 'en', line: 'Looking', img: 'x' }), /class="smp-x" data-no-bx/, 'the X stays in the corner of the popup');
});
test('three languages say it all; no health promise and no unfinished word', () => {
    for (const k of Object.keys(P.T)) { assert.strictEqual(P.T[k].length, 3, k); assert.ok(P.T[k].every(Boolean), k); }
    assert.deepStrictEqual([P.t('share', 'de'), P.t('share', 'es'), P.t('edit', 'es')], ['Rezept mit der Community teilen', 'Compartir receta con la comunidad', 'Editar la comida']);
    assert.doesNotMatch(JSON.stringify(P.T), /insulin|blood|Blutzucker|glucosa|healthy|gesund|saludable|undefined/i);
});
/* changed 2 Jan 2027: German and Spanish say plainly "Mahlzeit bearbeiten" / "Editar la comida" (the owner's own word), DECISIONS.md "A meal can be edited" */
