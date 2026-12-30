/* The Food video page shows the meals somebody already posted (30 Dec 2026).
   Emmanuel: "It looks empty in there. People have already uploaded their food, so ... they can click on the food, and that then is
   basically them selecting a food image to turn into AI video, or they can upload, obviously." */
'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const C = require('../studio/food-video-core.js'), N = require('../food-names-core.js'), K = require('../community-chat-core.js'), A = R('studio/ai-media.js'), ST = R('studio/index.html');
const UID = 'aaaaaaaa-1111-4222-8333-bbbbbbbbbbbb', src = (n) => 'https://vnfwmifmsfecascwaody.supabase.co/storage/v1/object/public/media/' + UID + '/meal-' + n + '.jpg';

test('a posted meal is read exactly as the chat reads it: picture and name; somebody else\'s picture or another kind of message is not one', () => {
  for (const [n, name] of [['abcd1', 'Rührei mit Spinat'], ['abcd2', "Lena's soup (hot)"], ['abcd3', 'Lachs & Brokkoli 100 %']]) {
    const body = K.mealBody(src(n), name, 'low', 'lecker!'), a = K.meal(body, UID), b = C.mealOf({ id: 'm1', user_id: UID, body });
    assert.ok(a && b, name); assert.equal(b.src, a.src); assert.equal(b.name, a.name); assert.deepEqual(b.steps, []);
  }
  assert.equal(C.mealOf({ id: 'x', user_id: 'someone-else-1', body: K.mealBody(src('abcd1'), 'Suppe', 'low') }), null);
  for (const body of ['', 'hello', '🍽 https://evil.example/meal-1.jpg#l=low&n=x', null]) assert.equal(C.mealOf({ id: 'x', user_id: UID, body }), null);
});
test('what the photo check saw becomes the steps, in the person\'s language, at most six, none twice; every picture stands there once', () => {
  const row = (n, items) => ({ id: n, user_id: UID, body: K.mealBody(src(n), 'Teller', 'low'), meal: items ? { v: 1, items: items.map(name => ({ name })) } : null });
  assert.deepEqual(C.mealOf(row('abcd1', ['Scrambled eggs', 'Spinach', 'Spinach', 'Cherry tomatoes']), 'de', N).steps, ['Rührei', 'Spinat', 'Cherrytomaten']);
  assert.equal(C.mealOf(row('abcd1', ['a1', 'b1', 'c1', 'd1', 'e1', 'f1', 'g1', 'h1']), 'en', N).steps.length, 6);
  const l = C.meals([row('abcd1'), row('abcd1'), { id: 'z', user_id: UID, body: 'hi' }, row('abcd2')], 'en', N); assert.deepEqual(l.map(x => x.id), ['abcd1', 'abcd2']);
  assert.deepEqual(C.meals(null), []);
});
test('the page: the question, New photo first, the meals as pictures with their name under them (never on them), three languages', () => {
  for (const k of ['pickQ', 'upT', 'upS', 'otherM', 'moreM', 'mealA', 'mealNo']) assert.equal(new Set(C.T[k]).size >= 2 && C.T[k].length, 3, k);
  const f = A.slice(A.indexOf('function mealsBox()'), A.indexOf('function takeMeal('));
  assert.ok(f.indexOf("ft('pickQ')") < f.indexOf("' + up + '") && f.indexOf("' + up + '") < f.indexOf('am-grid')); assert.match(f, /<\/span><b>' \+ esc\(m\.name\) \+ '<\/b><\/button>/); assert.match(f, /loading="lazy"/);
  assert.match(A, /\.eq\('user_id', u\.id\)\.like\('body', '\\u\{1F37D\} %'\)/, 'only the person\'s own meals'); assert.match(A, /MEALS && MEALS\.length \? mealsBox\(\) : '<button type="button" class="am-pickf/, 'nobody without a meal sees an empty wall');
  assert.match(ST, /<script src="\.\.\/food-names-core\.js\?v=\d+"><\/script>/);
});
test('one tap takes the photo with its foods; Back is one step (to the meals, then out); a photo that is gone says so in red', () => {
  assert.match(A, /if \(m && m\.steps\.length\) return b64\(f, 1024\)/, 'nothing is read again when the foods are known');
  assert.match(A, /if \(k === 'ffood'\) return FD\.food && MEALS && MEALS\.length \? chooser\(\) : pickFood\(\);/); assert.match(A, /return chooser\(\);   \/\* Back is one step: to the meals \*\//);
  assert.match(A, /S\.toast\(ft\('mealNo'\), \{kind: 'err'\}\)/); assert.match(A, /closest\('\.am-meal'\); if \(b\) b\.hidden = true;/);
  assert.ok(A.indexOf('data-am="vmuse"') < A.indexOf('data-am="vin"'), 'the button that makes the video stands above the Creator Studio line');
});
