/* tests/food-room-20270101.test.cjs. Rewritten later on 1 Jan 2027: the Food room (one dish and Shuffle) lived for some hours; the owner's
   task of the same day puts the Kitchen there: "THE USER TALKS ONCE". Each test below took the place of one of the Food room's. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), JS = R('eat-kitchen.js'), CSS = R('eat-kitchen.css');
const code = JS.replace(/\/\*[\s\S]*?\*\//g, ''), S = vm.runInNewContext('({' + /const S = \{([\s\S]*?)\n    \};/.exec(JS)[1] + '})');

/* 1 Jan 2027, rewritten (the owner: "everything in the bento box style ... too many clicks") and "it's always their coins being used": tiles you tap, and the person's own assistant; the app's AI is not asked */
test('before anything is known: tap what you eat, or tell your assistant; no made-up meal, no bar, one button that comes with the first tap', () => {
  const a = code.indexOf('if (!E.ready(p)) return wrap('), empty = code.slice(a, code.indexOf('\n', a)); assert.match(empty, /t\('pickH'\)/); assert.match(empty, /tellHTML\(\) \+ tiles\(sel\)/); assert.match(empty, /sel\.length \? '' : ' hidden'/); assert.doesNotMatch(empty, /twoHTML|nextHTML/); assert.strictEqual(empty.split('bx-high').length - 1, 1);
});
test('after that everything is on one page: the next meal, the day two ways, every meal; no day page behind a tap', () => {
  assert.match(code, /wrap\(nextHTML\(p, o, young\) \+ news \+ askHTML\(p, young\)/); assert.match(code, /mealsHTML\(pl, young\)/); assert.doesNotMatch(code, /page\('day'/); assert.match(code, /data-ek="how"/);
});
test('nothing moves by itself: no clock, no spinner, no bar, and no line that promises when something comes', () => {
  assert.doesNotMatch(code, /setInterval/); assert.doesNotMatch(CSS, /animation(?!:none)|@keyframes/); assert.doesNotMatch(JS, /almost done|fast fertig|casi listo/i); assert.match(code, /a\.seen \? t\('mSeen', \{ t: hm\(a\.seen\) \}\)/, 'read only when it really was');
});
test('words in three languages, short and plain, every number named an estimate', () => {
  for (const [k, v] of Object.entries(S)) { assert.ok(v.length === 3 && v.every(Boolean), k); for (const x of v) assert.ok(x.length <= 180 && !/!|—/.test(x), k + ': ' + x); }
  assert.match(S.allEst[0], /estimates/); assert.doesNotMatch(JSON.stringify(S), /assistant|queue|prompt|token/i);
});
test('it keeps what it heard with the health data on this phone, pays no XP, and deletes only after a second tap', () => {
  assert.match(code, /s\.health\.eat = p/); assert.doesNotMatch(code, /awardXp|lowi:reward|localStorage\.(?:set|remove)Item/); assert.match(code, /if \(sure > Date\.now\(\)\) \{[^}]*put\(null\); askPut\(null\);/);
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
  const C = R('challenge-week.js'); assert.match(C, /btn\('copy', u\.copy/); assert.doesNotMatch(C, /data-cwk="toapp"|addIngredients/); assert.match(C, /navigator\.clipboard\.writeText\(txt\)/);
});
test('the Fakeaway week names the dish, never a weekday that is not today', () => {
  const C = R('challenge-week.js'), f = new Function('TX', 'fl', 'return ' + /const dishOf = (th => \{.*\});/.exec(C)[1]);
  for (const [s, want] of [['Burger-Montag', 'Burger'], ['Fish & Chips Samstag', 'Fish & Chips'], ['Taco Friday', 'Taco'], ['Miércoles de nuggets', 'Nuggets'], ['Lunes de burger', 'Burger']])
    assert.strictEqual(f(() => ({ UI: { en: { themes: { x: s } } } }), () => 'en')('x'), want);
});
test('a tapped product tip opens the Community, not a room that is gone', () => { const P = R('lis-push.js'); assert.match(P, /\(q === "scan" \|\| \/\^scan:\/\.test\(String\(q\)\)\) \{ tab\("foryou"\);/); assert.doesNotMatch(P, /LowiSymHome/); });
test('the age is asked before anybody is shown less food, and a day under 1,200 kcal is never called good without a word', () => {
  assert.match(code, /if \(o\.who\.age == null\) return/); assert.ok(code.indexOf('if (o.who.age == null)') < code.indexOf('return wrap(nextHTML(')); assert.match(code, /< 1200/); assert.match(S.little[0], /too little/);
});
test('the app\'s own AI is not used here: no microphone, no upload, no lowi-ai; what fails is the red box with a way on', () => {
  assert.doesNotMatch(code, /lowi-ai|getUserMedia|MediaRecorder|type="file"/); assert.match(code, /functions\/v1\/eat-in/); assert.match(code, /const[^;]*B = W\.LowiNotice && W\.LowiNotice\.box/); assert.ok(!/eat-talk/.test(R('index.html') + R('sw.js')), 'the quick way is parked, not loaded');
});
test('the assistant\'s name, its app and its code are the ones of the Studio', () => {
  const h = s => vm.runInNewContext('(' + /HELPER = (\{[^}]*\})/.exec(s)[1] + ')'), a = h(JS), b = h(R('studio/connect-core.js')); for (const k of Object.keys(a)) assert.strictEqual(a[k], b[k], k);
});
test('the cycle is a page of Today: its door is the last box there, only for who uses it', () => {
  const M = R('my-stats.js'); assert.match(M, /W\.LowiCycleWidget\.canShow\(\)/); assert.match(M, /if \(a === 'cycle'\) return room\('cycle'\);/); assert.match(R('redesign-ward.js'), /const TABS = \(\) => rooms\(\)\.filter\(k => k !== 'cycle'\);/);
});
test('a recipe without a picture can still become a video, and its job names no photo that is not there', () => {
  const C = require('../studio/connect-core.js'), j = C.foodJobOf({ title: 'Chicken bowl', steps: ['Chicken', 'Cabbage'] }, { lang: 'en' }), k = C.foodJobOf({ title: 'Chicken bowl', steps: ['Chicken', 'Cabbage'], photo: true }, { lang: 'en' });
  assert.doesNotMatch(JSON.stringify(j), /food\.jpg/); assert.match(JSON.stringify(k), /food\.jpg/); assert.match(R('cook-film.js'), /const fit = c => !!\(c\.src \|\| \(c\.title && c\.steps\.length\)\);/);
});
