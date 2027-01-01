/* tests/food-room-20270101.test.cjs. Rewritten later on 1 Jan 2027: the Food room (one dish and Shuffle) lived for some hours; the owner's
   task of the same day puts the Kitchen there: "THE USER TALKS ONCE". Each test below took the place of one of the Food room's. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), JS = R('eat-kitchen.js'), CSS = R('eat-kitchen.css');
const code = JS.replace(/\/\*[\s\S]*?\*\//g, ''), S = vm.runInNewContext('({' + /const S = \{([\s\S]*?)\n    \};/.exec(JS)[1] + '})');

test('before anything is known there is one box, one button and one quiet line: no made-up meal, no bar', () => {
  const empty = code.slice(code.indexOf('if (!ok) return'), code.indexOf('const o = Object.assign(opt()')); assert.match(empty, /t\('talk'\)/); assert.match(empty, /t\('quiet'\)/); assert.doesNotMatch(empty, /bars\(|t\('next'\)|t\('two'\)/);
});
test('after that exactly three boxes: tell more, the next meal with its one button, the day two ways', () => {
  assert.match(code, /'<div class="bx ek-box">' \+ moreRow \+ two \+ three \+ '<\/div><\/div>'/); const two = code.slice(code.indexOf('const two = '), code.indexOf('const three = ')); assert.strictEqual(two.split('<button').length - 1, 1); assert.match(two, /data-ek="how"/);
});
test('it moves only while somebody speaks or words are read: no timer shows progress that is not there', () => {
  assert.strictEqual((code.match(/setInterval/g) || []).length, 1, 'the clock of the recording'); assert.match(CSS, /prefers-reduced-motion:reduce/); assert.doesNotMatch(JS, /almost done|fast fertig|casi listo/i);
});
test('words in three languages, short and plain, every number named an estimate', () => {
  for (const [k, v] of Object.entries(S)) { assert.ok(v.length === 3 && v.every(Boolean), k); for (const x of v) assert.ok(x.length <= 180 && !/!|—/.test(x), k + ': ' + x); }
  assert.match(S.allEst[0], /estimates/); assert.doesNotMatch(JSON.stringify(S), /assistant|queue|prompt|token/i);
});
test('it keeps what it heard with the health data on this phone, pays no XP, and deletes only after a second tap', () => {
  assert.match(code, /s\.health\.eat = p/); assert.doesNotMatch(code, /awardXp|lowi:reward|localStorage\.(?:set|remove)Item/); assert.match(code, /if \(sure > Date\.now\(\)\) \{ sure = 0; put\(null\);/);
  assert.match(R('privacy.html'), /What you usually eat/); assert.match(R('privacy.html'), /Was du sonst isst/); assert.match(R('privacy.html'), /Lo que sueles comer/);
});
test('the tab, every old door and the Fakeaway week lead here; the Food room and the old kitchen are not loaded', () => {
  const idx = R('index.html'), sw = R('sw.js'), W = R('redesign-ward.js');
  for (const f of ['eat-kitchen.js', 'eat-core.js', 'eat-recipes.js', 'eat-pics.js']) { assert.ok(idx.includes('"' + f + '?v='), f); assert.ok(sw.includes('"' + f + '"'), f); }
  assert.match(W, /kitchen: \{ root: byId\('fdOv'\), open: \(\) => call\('LowiKitchen', 'open'\)/); assert.match(W, /kitchen: \['Kitchen', 'K.che', 'Cocina'\]/); assert.match(W, /move: \['Gym', 'Gym', 'Gym'\]/);
  assert.match(JS, /W\.LowiKitchen = \{ open, close, isOpen: \(\) => !!ov, openChallenge,/); assert.match(JS, /C\.mount\(s\.querySelector\('\.ek-chal'\)\)/);
  assert.match(R('redesign-p1.css'), /html\.rd-p1 #cmPaneChat #cwkPane\{display:none!important\}/, 'the page of the Fakeaway week is seen');
  for (const f of ['food-shuffle', 'fridge-kitchen', 'cook-game', 'kitchen-proof', 'grocery-run', 'store-picks', 'week-basket', 'market-game', 'snack-shelf', 'gift-basket']) assert.ok(!idx.includes('"' + f + '.js?v=') && !sw.includes('"' + f + '.js"'), f);
  for (const f of ['kitchen-core.js', 'store-picks-core.js']) assert.ok(idx.includes('"' + f + '?v='), f + ' is still needed');
});
test('the shopping list of the week is copied, not put on a list nobody can open', () => {
  const C = R('challenge-week.js'); assert.match(C, /data-cwk="copy"/); assert.doesNotMatch(C, /data-cwk="toapp"|addIngredients/); assert.match(C, /navigator\.clipboard\.writeText\(txt\)/);
});
test('the Fakeaway week names the dish, never a weekday that is not today', () => {
  const C = R('challenge-week.js'), f = new Function('TX', 'fl', 'return ' + /const dishOf = (th => \{.*\});/.exec(C)[1]);
  for (const [s, want] of [['Burger-Montag', 'Burger'], ['Fish & Chips Samstag', 'Fish & Chips'], ['Taco Friday', 'Taco'], ['Miércoles de nuggets', 'Nuggets'], ['Lunes de burger', 'Burger']])
    assert.strictEqual(f(() => ({ UI: { en: { themes: { x: s } } } }), () => 'en')('x'), want);
});
test('a tapped product tip opens the Community, not a room that is gone', () => { const P = R('lis-push.js'); assert.match(P, /\(q === "scan" \|\| \/\^scan:\/\.test\(String\(q\)\)\) \{ tab\("foryou"\);/); assert.doesNotMatch(P, /LowiSymHome/); });
test('the age is asked before anybody is shown less food, and a day under 1,200 kcal is never called good without a word', () => {
  assert.match(code, /if \(o\.who\.age == null\) return/); assert.ok(code.indexOf('o.who.age == null') < code.indexOf('const two = ')); assert.match(code, /< 1200/); assert.match(S.little[0], /too little/);
});
test('the limits stand there before the tap, and a failure is the red box with a way on', () => {
  assert.match(S.limit[0], /\{n\} times a day, 3 minutes/); assert.match(JS, /const LIMIT = 6/); assert.match(JS, /LowiNotice\.box|N(?:otice)?\.box|const B = W\.LowiNotice && W\.LowiNotice\.box/);
});
test('the cycle is a page of Today: its door is the last box there, only for who uses it', () => {
  const M = R('my-stats.js'); assert.match(M, /W\.LowiCycleWidget\.canShow\(\)/); assert.match(M, /if \(a === 'cycle'\) return room\('cycle'\);/); assert.match(R('redesign-ward.js'), /const TABS = \(\) => rooms\(\)\.filter\(k => k !== 'cycle'\);/);
});
test('a recipe without a picture can still become a video, and its job names no photo that is not there', () => {
  const C = require('../studio/connect-core.js'), j = C.foodJobOf({ title: 'Chicken bowl', steps: ['Chicken', 'Cabbage'] }, { lang: 'en' }), k = C.foodJobOf({ title: 'Chicken bowl', steps: ['Chicken', 'Cabbage'], photo: true }, { lang: 'en' });
  assert.doesNotMatch(JSON.stringify(j), /food\.jpg/); assert.match(JSON.stringify(k), /food\.jpg/); assert.match(R('cook-film.js'), /const fit = c => !!\(c\.src \|\| \(c\.title && c\.steps\.length\)\);/);
});
