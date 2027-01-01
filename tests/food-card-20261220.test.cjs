'use strict';
/* 20 Dec 2026 (food-card). The owner, on two screenshots of the food card in the chat composer: "The interface when it comes to the food
   is too rigid, too difficult for an eight-year-old or an eighty-year-old to use, too many words, not efficient enough. I don't see the
   individual recipe's ingredients, and if something is wrong I should be able to exit out. It should be efficient, easy, simple and
   perfect." The card now shows the photo, the name (editable), the LOWiSCORE percent ring, about kcal and a lock; the foods as chips
   (x removes and scores again on the phone, + adds one through mealfix, "Not this?" describes the plate in words); one X; Back, Escape,
   the X or a tap outside closes an open field and keeps the photo.
   Changed 28 Dec 2026: the owner replaced the small card with the stats popup (meal-pop-core.js, meal-pop.css; its own tests are in
   meal-pop-20261228.test.cjs). The nine tests stay and check the same promises on the popup: the name, the percent, about kcal and the
   foods; take one out, add one, say what it is; one step back at a time; three languages; teal, 44 px, Reduce Motion. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const src = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const fresh = f => { const p = path.join(ROOT, f); delete require.cache[require.resolve(p)]; return require(p); };
const chat = src('community-chat.js'), css = src('meal-pop.css');
const cut = (a, b) => { const i = chat.indexOf(a), j = chat.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return chat.slice(i, j); };

/* the card's code, run against the real food modules with a fake chat around it */
function rig(l, ask) {
    global.LowiMealSnap = fresh('meal-photo.js'); global.LowiFoodKnowledge = fresh('food-knowledge-core.js');
    const W = { LowiFoodAI: fresh('food-photo-ai.js'), LowiMealSnap: global.LowiMealSnap, LowiMealResult: fresh('meal-result.js'), LowiMealDetailCore: fresh('meal-detail-core.js'), LowiAmpel: fresh('lowi-ampel.js'), LowiMealPop: fresh('meal-pop-core.js'), LowiFoodNames: fresh('food-names-core.js'), LOWI_SHELF: { addIngredients: () => 1 }, LowiStudioFrame: {},
        LowiAsk: { call: ask || (async () => ({})) }, LowiBackStack: null };
    const stack = []; W.LowiBackStack = { push: (id, f) => { stack.push([id, f]); }, has: id => stack.some(e => e[0] === id), drop: id => { const i = stack.findIndex(e => e[0] === id); if (i >= 0) stack.splice(i, 1); }, back: () => { const e = stack.pop(); if (e) e[1](); } };
    const L = ['en', 'de', 'es'].indexOf(l);
    const code = cut('const LC=', '/* 28 Dec 2026, the stats popup') + cut('/* 28 Dec 2026, the stats popup', '/* ---- what the stats popup does') + cut('/* a food read ->', '/* 9 Dec 2026: the check reads');
    const env = { pp: null, refreshes: 0 };
    const f = new Function('require', 'W', 'D', 'tr', 'lang', 'esc', 'button', 'compName', 'foodWanted', 'lookFood', 'env',
        'let photoBusy=false,notice="";const oneFood=ai=>require("'+path.join(ROOT,'food-points-core.js')+'").one(ai&&ai.res);const pinXp=()=>env.xp||null/* 29 Dec 2026: the XP tag, tested in food-points-20261229 */;const refresh=()=>{env.refreshes++;},clearPhoto=()=>{env.pp=null;popShow(false);};\n' + code.replace(/pendingPhoto/g, 'env.pp') + '\nreturn {foodChip,foodCard,fixRemove,fixGo,fixOpen,fixClose,foodScore,FXS,popShow,popItems,fixGrams,popKey};');
    const tr = k => ({ photoNote: 'Location and camera details are removed before it is sent.', photoRemove: 'Remove photo', foodName: 'Name', foodLook: '{c} looks', foodWait: '{c} waits', photoReady: 'Photo ready.', foodProt: 'protein', foodNet: 'net carbs' })[k] || k;
    const P = f(require, W, { documentElement: { classList: { toggle() { }, contains: () => false } }, getElementById: () => null }, tr, () => L, s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]),
        (a, lab, at, cls) => '<button class="' + cls + '" data-chat="' + a + '" ' + at + '>' + lab + '</button>', () => 'Misty', () => true, () => { }, env);
    return Object.assign(P, { W, env, stack });
}
const READ = { is_food: true, confidence: 'high', title: 'Garlic yogurt chicken', desc: 'A long menu line.', dishes: [
    { name: 'Chicken', portion: '180 g', grams: 180, kcal: 300, protein_g: 56, carbs_g: 0, fat_g: 7 },
    { name: 'Greek yogurt', portion: '3 tbsp', grams: 90, kcal: 120, protein_g: 8, carbs_g: 4, sugar_g: 4, fat_g: 9 },
    { name: 'Cucumber', portion: '1/2', grams: 60, kcal: 9, carbs_g: 2, fiber_g: 0.5 },
    { name: 'White bread', portion: '1 slice', grams: 40, kcal: 105, carbs_g: 20, sugar_g: 2, fiber_g: 1, protein_g: 3 }] };
const start = P => { const pin = { id: 'p1', preview: 'data:x', ai: P.foodCard(P.W.LowiFoodAI.normalize(READ)) }; P.env.pp = pin; P.popShow(true); return pin; };

test('the popup: name, LOWiSCORE percent, about kcal, protein and fibre, and every food; no red pill, no description, no fix box', () => {
    const P = rig('en'), pin = start(P), h = P.foodChip(pin);
    assert.match(h, /<h3 class="smp-name" id="mpName">Garlic yogurt chicken<\/h3>/, 'the whole name as text, never cut');
    assert.match(h, /class="la la-s la-(hi|mid|lo)"/, 'the LOWiSCORE ring');
    assert.match(h, /\d+\u202f%/);
    assert.match(h, /\u2248 <b>\d+<\/b> kcal/);
    assert.ok(h.includes('<span class="smp-sr">Location and camera details are removed before it is sent.</span>'));
    for (const n of ['Chicken •\u00a0180\u00a0g', 'Greek yogurt •\u00a090\u00a0g', 'Cucumber •\u00a060\u00a0g', 'White bread •\u00a040\u00a0g']) assert.ok(h.includes('<small>' + n + '</small>'), n);
    assert.match(h, /<b>67 g<\/b> protein/); assert.match(h, /<b>2 g<\/b> fibre/); assert.match(h, /class="smp-net">\d+ g net carbs/);
    assert.match(h, /data-csfix="add" aria-label="Add a food"/); assert.match(h, /data-csfix="edit">Edit meal for accuracy</);
    pin.view = 'edit'; const e = P.foodChip(pin);
    assert.match(e, /<textarea class="cs-food-t"[^>]*>Garlic yogurt chicken<\/textarea>/);
    assert.strictEqual((e.match(/data-csfix="rm"/g) || []).length, 4); assert.match(e, /aria-label="Remove Chicken"/);
    for (const bad of [/cs-meal-bs/, /Not insulin-friendly/i, /A long menu line/, /cs-fix-ta/, /Fix it/, /Cancel/, /Tell me how/, /Not this/]) assert.doesNotMatch(h + e, bad, String(bad));
});

test('x removes a food and scores the plate again on the phone, without a server call; the name stays; the last food stays', () => {
    let calls = 0; const P = rig('en', async () => { calls++; return {}; }), pin = start(P);
    pin.ai.title = 'My lunch';
    const before = P.foodScore(pin.ai);
    P.fixRemove(pin, 3);
    const after = P.foodScore(pin.ai);
    assert.strictEqual(pin.ai.res.dishes.length, 3);
    assert.ok(!pin.ai.res.dishes.some(d => d.name === 'White bread'));
    assert.strictEqual(pin.ai.title, 'My lunch', 'a rename is kept');
    assert.ok(after.p > before.p, 'without the bread the percent goes up: ' + before.p + ' -> ' + after.p);
    assert.ok(after.k < before.k, 'and the kcal down');
    assert.strictEqual(calls, 0);
    assert.strictEqual(pin.fv, 1); assert.strictEqual(pin.pop, true);
    P.fixRemove(pin, 0); P.fixRemove(pin, 0); assert.strictEqual(pin.ai.res.dishes.length, 1);
    P.fixRemove(pin, 0); assert.strictEqual(pin.ai.res.dishes.length, 1, 'one food always stays');
    pin.view = 'edit'; assert.doesNotMatch(P.foodChip(pin), /data-csfix="rm"/, 'and it has no x');
});

test('+ adds one food through mealfix with only that food, the others unchanged; Back closes the field and keeps the photo', async () => {
    const seen = []; const P = rig('en', async o => { seen.push(o); return { ok: true, dishes: [{ name: 'Avocado', portion: '1/2', grams: 70, kcal: 112, protein: 1.4, carbs: 6, fiber: 4.7, fat: 10 }] }; }), pin = start(P);
    P.fixOpen(pin, 'add');
    assert.strictEqual(pin.view, 'edit'); assert.deepStrictEqual(P.stack.map(e => e[0]), ['chat-meal-pop', 'chat-food-fix'], 'one step more on the Back list');
    assert.match(P.foodChip(pin), /<input class="cs-fc-in" type="text" data-mic data-k="add"[^>]*placeholder="Add a food"/);
    assert.match(P.foodChip(pin), /data-csfix="x" aria-label="Back to the meal"/, 'the X now goes back to the stats');
    P.W.LowiBackStack.back();
    assert.strictEqual(pin.view, '', 'Back closed the page'); assert.strictEqual(P.env.pp, pin, 'the photo is still there');
    P.fixOpen(pin, 'add'); pin.txt = { add: 'avocado' };
    const go = P.fixGo(pin, 'add');
    assert.match(P.foodChip(pin), /data-k="add"[^>]*value="avocado" disabled>/, 'the words stay in the field while it is read');
    await go;
    assert.strictEqual(seen[0].action, 'mealfix'); assert.deepStrictEqual(seen[0].dishes, [], 'only the new food is read');
    assert.deepStrictEqual(pin.ai.res.dishes.map(d => d.name), ['Chicken', 'Greek yogurt', 'Cucumber', 'White bread', 'Avocado']);
    assert.strictEqual(pin.ai.res.dishes[0].grams, 180, 'the others are untouched');
    assert.strictEqual(pin.fx, null); assert.strictEqual(pin.view, 'edit', 'the page stays for the next food'); assert.strictEqual(pin.txt.add, '');
    assert.strictEqual(pin.ai.title, 'Garlic yogurt chicken');
});

test('closing the field while it runs drops the answer; a failed add says so calmly and keeps the field', async () => {
    let res; const P = rig('en', () => new Promise(r => { res = r; })), pin = start(P);
    P.fixOpen(pin, 'add'); pin.txt = { add: 'rice' }; const go = P.fixGo(pin, 'add'); P.fixClose(pin);
    res({ ok: true, dishes: [{ name: 'Rice', grams: 150, kcal: 200, carbs: 44 }] }); await go;
    assert.strictEqual(pin.ai.res.dishes.length, 4, 'nothing added after the person left');
    const Q = rig('de', async () => { throw Object.assign(new Error('limit'), { code: 'limit' }); }), p2 = start(Q);
    Q.fixOpen(p2, 'add'); p2.txt = { add: 'Reis' }; await Q.fixGo(p2, 'add');
    assert.strictEqual(p2.fx.st, 'add'); assert.match(Q.foodChip(p2), /cs-fc-msg cs-fc-err" role="status">Heute waren es viele Korrekturen/);
});

test('"Say what it really is" rewrites the whole plate from the words; the name follows the new foods', async () => {
    const P = rig('en', async o => ({ ok: true, dishes: [{ name: 'Lentil soup', portion: '1 bowl', grams: 350, kcal: 320, protein: 18, carbs: 45, fiber: 12, fat: 6 }] })), pin = start(P);
    P.fixOpen(pin, 'say');
    const h = P.foodChip(pin);
    assert.match(h, /Say what it really is/);
    pin.txt = { say: 'lentil soup' }; await P.fixGo(pin, 'say'); assert.strictEqual(pin.view, '', 'back on the stats of the new plate');
    assert.deepStrictEqual(pin.ai.res.dishes.map(d => d.name), ['Lentil soup']); assert.strictEqual(pin.ai.title, 'Lentil soup');
});

test('a photo with no food: says so, "What is it?" makes the meal from words, Try again where it helps', () => {
    const P = rig('en'), pin = { id: 'p', preview: 'x', ai: { st: 'plain', why: 'notfood' } }; P.env.pp = pin;
    let h = P.foodChip(pin);
    assert.match(h, /No food found in this photo\./); assert.match(h, /data-csfix="say">What is it\?</); assert.doesNotMatch(h, /cs-food-again/);
    pin.ai.why = 'net'; h = P.foodChip(pin); assert.match(h, /class="smp-again cs-food-again" data-sfx="none" data-csfix="again"/);
    pin.ai = { st: 'look' }; h = P.foodChip(pin); assert.match(h, /smp-look" role="status"><i aria-hidden="true"><\/i>Misty looks/);
});

test('three languages, short words', () => {
    const P = rig('en');
    for (const l of ['en', 'de', 'es']) { assert.ok(P.FXS[l].what && P.FXS[l].what.length <= 24); assert.strictEqual(P.FXS[l].not, undefined, 'the owner: not "Not this?"'); }
    const M = P.W.LowiMealPop; for (const k of Object.keys(M.T)) { assert.strictEqual(M.T[k].length, 3, k); for (const v of M.T[k]) assert.ok(v && v.length <= 80, k + ' ' + v); }
});

test('the wiring: Back, Escape and the X go one step; a tap outside never drops a photo; nothing is left behind', () => {
    assert.match(chat, /const POP_BACK='chat-meal-pop',FX_BACK='chat-food-fix';/);
    assert.match(chat, /else if\(e\.key==='Escape'\)\{e\.preventDefault\(\);e\.stopPropagation\(\);fixClose\(pin\);\}/);
    assert.doesNotMatch(chat, /D\.addEventListener\('pointerdown',e=>\{const p=pendingPhoto/);
    assert.match(chat, /if\(k==='x'\)\{fixClose\(pin\);return;\}/);
    assert.match(chat, /function clearPhoto\(\)\{const p=pendingPhoto;pendingPhoto=null;if\(p&&p\.url\)[^\n]*popOff\(el\);\}/, 'the photo, its URL, the Back steps and the dim go together');
    const P = rig('en'), pin = start(P); P.fixOpen(pin, 'edit'); assert.strictEqual(P.stack.length, 2);
    P.fixClose(pin); assert.strictEqual(P.env.pp, pin); assert.deepStrictEqual(P.stack.map(e => e[0]), ['chat-meal-pop']);
    P.W.LowiBackStack.back(); assert.strictEqual(P.env.pp, null, 'Back on the stats drops the photo'); assert.strictEqual(P.stack.length, 0);
});

test('the look: dark, teal, 44 px tall buttons, no bright blue, Reduce Motion', () => {
    const blk = css; assert.ok(blk.length > 5000);
    assert.doesNotMatch(blk, /#0a84ff/i);
    assert.match(blk, /\.cs-fc-go\{[^}]*width:44px;height:44px[^}]*background:#2dd4bf;color:#04222a/);
    assert.match(blk, /\.smp-x[^{]*\{[^}]*width:44px!important;height:44px!important/);
    assert.match(blk, /\.cs-fc-rm\{[^}]*height:44px/);
    assert.match(blk, /\.smp-chip::after\{content:"";position:absolute;inset:-8px -3px\}/, 'the 28 px chips answer a 44 px finger');
    assert.match(blk, /prefers-reduced-motion:reduce\)\{[^}]*smp-in/);
    assert.match(src('community-chat.css'), /\.cs-mfx \.cs-fix-row button\.cs-fix-go\{background:#2dd4bf;border-color:#2dd4bf;color:#04222a\}/, 'the meal page fix button is teal too');
});
