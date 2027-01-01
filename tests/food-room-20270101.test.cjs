/* tests/food-room-20270101.test.cjs (1 Jan 2027): the Food room in place of the kitchen (the owner: "I don't think anybody uses it ...
   nuke it ... or simplify it ... We had the recipe shuffle ... the fake away ... things that were actually helpful"). */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), F = require('../food-shuffle.js'), JS = R('food-shuffle.js'), CSS = R('food-shuffle.css');
const img = r => r.p || '';

test('the pool: only calm dishes with a picture, no drinks, each name once; kinds are Everything, Fakeaway, Sweet', () => {
  const book = [{ id: 'rb_a', n: 'Bowl', r: 'ja', c: 'meal', p: 'x' }, { id: 'rb_b', n: 'Ice', r: 'ja', c: 'dessert', p: 'x' }, { id: 'rb_c', n: 'Tea', r: 'ja', c: 'drink', p: 'x' },
    { id: 'rb_d', n: 'Cake', r: 'nein', c: 'dessert', p: 'x' }, { id: 'rb_e', n: 'No picture', r: 'ja', c: 'meal' }, { id: 'm_f', n: 'Fries', r: 'ja', meal: 'fries', p: 'x' }, { id: 'rb_g', n: 'bowl', r: 'ja', c: 'meal', p: 'x' }, { id: 'rb_h', n: 'Nuts', r: 'ja', c: 'snack', p: 'x' }];
  const l = F.pool({ faw: [{ id: 'burger', n: 'Burger', icon: 'i' }, { id: 'froyo', n: 'Froyo', icon: 'i' }], book, vids: [{ id: 'vr:1', n: 'Film', r: 'ja', img: 'u' }, { id: 'vr:2', n: 'Blind', r: 'ja' }] }, img);
  assert.deepStrictEqual(l.map(x => x.id), ['faw:burger', 'faw:froyo', 'rb_a', 'rb_b', 'm_f', 'rb_h', 'vr:1']);
  assert.deepStrictEqual(F.of(l, 'fake').map(x => x.id), ['faw:burger', 'rb_a', 'm_f']); assert.deepStrictEqual(F.of(l, 'sweet').map(x => x.id), ['faw:froyo', 'rb_b']); assert.strictEqual(F.of(l, 'all').length, 7);
});
test('Shuffle never shows one of the last dishes again while there is another, and one dish alone still works', () => {
  const l = 'abcdefgh'.split('').map(id => ({ id })); let recent = [];
  for (let i = 0; i < 400; i++) { const x = F.pick(l, recent); assert.ok(!recent.slice(-6).includes(x.id)); recent.push(x.id); }
  assert.strictEqual(F.pick([{ id: 'a' }], ['a']).id, 'a'); assert.strictEqual(F.pick([], []), null);
  const two = [{ id: 'a' }, { id: 'b' }]; assert.strictEqual(F.pick(two, ['b', 'a']).id, 'b');
});
test('it moves only after a tap: quick, then slower, a little over a second; reduced motion shows the next dish at once', () => {
  const sum = F.BEAT.reduce((a, b) => a + b, 0); assert.ok(sum > 900 && sum < 1500, String(sum)); assert.ok(F.BEAT.every((x, i) => !i || x >= F.BEAT[i - 1])); assert.ok(F.BEAT.length >= 6, 'several dishes go by');
  assert.match(JS, /if \(a === 'go'\) shuffle\(\);/); assert.strictEqual(JS.split('shuffle()').length - 1, 2, 'defined once, called by the tap'); assert.doesNotMatch(JS, /setInterval/);
  assert.match(JS, /if \(still\(\) \|\| l\.length < 3\) \{ settle\(next\); return; \}/); assert.match(CSS, /prefers-reduced-motion:reduce/);
});
test('words in three languages, short and plain; the name stands under the picture, never on it', () => {
  for (const [k, v] of Object.entries(F.S)) { assert.ok(v.length === 3 && v.every(Boolean), k); for (const x of v) assert.ok(x.length <= 62 && !/!|—/.test(x), k + ': ' + x); }
  assert.match(JS, /<span class="fds-pic"><img alt="" decoding="async"><\/span><span class="fds-n">/); assert.doesNotMatch(CSS, /\.fds-n\{[^}]*position:absolute/);
});
test('it stores nothing, pays nothing and deletes nothing', () => { assert.doesNotMatch(JS, /setItem|removeItem|awardXp|lowi:reward/); });
test('the room, every old door and the Fakeaway week lead here; what was the kitchen is not loaded', () => {
  const idx = R('index.html'), sw = R('sw.js'), W = R('redesign-ward.js');
  assert.match(idx, /food-shuffle\.css\?v=[\d-]+"><script src="food-shuffle\.js\?v=/); assert.match(sw, /STATIC\.push\("food-shuffle\.js", "food-shuffle\.css"\);/);
  assert.match(W, /kitchen: \{ root: byId\('fdOv'\), open: \(\) => call\('LowiKitchen', 'open'\)/); assert.match(W, /kitchen: \['Food', 'Essen', 'Comida'\]/);
  assert.match(JS, /W\.LowiKitchen = \{ open, close, isOpen: \(\) => !!ov, openChallenge,/); assert.match(JS, /C\.mount\(s\.querySelector\('\.fds-chal'\)\)/);
  assert.match(R('redesign-p1.css'), /html\.rd-p1 #cmPaneChat #cwkPane\{display:none!important\}/, 'the page of the Fakeaway week is seen');
  for (const f of ['fridge-kitchen', 'cook-game', 'kitchen-proof', 'grocery-run', 'store-picks', 'week-basket', 'market-game', 'snack-shelf', 'gift-basket']) assert.ok(!idx.includes('"' + f + '.js?v=') && !sw.includes('"' + f + '.js"'), f);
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
