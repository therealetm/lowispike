/* 30 Dec 2026 (Emmanuel, about one member's photos filling the room: "if you post ... 3 stuff in the span of 1 hour ... it then turns into
   like a carousel ... They don't fill up the community with just one picture"): one person's photos of an hour are ONE post to swipe
   through. community-chat-core.js sets() decides, community-chat.js draws, nothing on the server changes. Made-up people. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), K = require('../community-chat-core.js'), MIN = 6e4, T0 = Date.UTC(2026, 11, 30, 12);
const pic = (id, uid, min) => ({ id, uid, ts: T0 + min * MIN, t: 'pic', ph: 1 }), say = (id, uid, min) => ({ id, uid, ts: T0 + min * MIN, t: 'hello' }), isPhoto = m => !!m.ph;
const shape = l => K.sets(l, isPhoto).map(x => x.set ? x.set.map(m => m.id).join('+') : x.m.id);
test('one photo stays a post; the next one within the hour joins it, the newest first', () => {
  assert.deepEqual(shape([pic('a', 'lena', 0)]), ['a']);
  assert.deepEqual(shape([pic('a', 'lena', 0), pic('b', 'lena', 20)]), ['b+a']);
  assert.deepEqual(shape([pic('a', 'lena', 0), pic('b', 'lena', 20), pic('c', 'lena', 60)]), ['c+b+a'], 'the hour counts from the first photo');
  assert.deepEqual(shape([pic('a', 'lena', 0), pic('b', 'lena', 50), pic('c', 'lena', 61)]), ['b+a', 'c'], 'after it a new post starts, so a day of photos never becomes one endless row');
});
test('also when others wrote in between; the post stands where its newest photo stands', () => {
  assert.deepEqual(shape([pic('a', 'lena', 0), say('1', 'tom', 5), pic('b', 'lena', 10), say('2', 'lena', 12)]), ['1', 'b+a', '2']);
  assert.deepEqual(shape([pic('a', 'lena', 0), pic('x', 'tom', 5), pic('b', 'lena', 10), pic('y', 'tom', 12)]), ['b+a', 'y+x'], 'two people never share a post');
});
test('words are never folded in, nothing is lost and nothing is changed', () => {
  const l = [say('1', 'lena', 0), pic('a', 'lena', 1), say('2', 'lena', 2), pic('b', 'lena', 3), say('3', 'lena', 4)], before = JSON.stringify(l);
  assert.deepEqual(shape(l), ['1', '2', 'b+a', '3']); assert.equal(JSON.stringify(l), before);
  const many = Array.from({ length: 23 }, (_, i) => pic('p' + i, 'lena', i)), out = K.sets(many, isPhoto);
  assert.deepEqual(out.map(x => x.set.length), [10, 10, 3], 'at most ten pictures in one post'); assert.equal(new Set(out.flatMap(x => x.set.map(m => m.id))).size, 23);
  assert.deepEqual(K.sets([], isPhoto), []); assert.deepEqual(K.sets(null, isPhoto), []);
  assert.equal(K.sets([pic('a', 'lena', 0), pic('b', 'lena', 1)], isPhoto)[0].key, 'a', 'the post keeps its name while it grows');
});
test('the chat draws it: whole cards inside, so every photo keeps its heart, menu, name and percent', () => {
  const js = R('community-chat.js');
  assert.match(js, /const posts=K\.sets\?K\.sets\(shown,setPhoto\):/);
  assert.match(js, /x\.set\.map\(m=>renderMessage\(m,all\)\)\.join\(''\)/);
  assert.match(js, /const setPhoto=m=>!!m&&!m\.status&&!m\.local&&!m\.demo&&!m\.bot&&!m\.re&&!voiceOf\(m\)&&!albumOf\(m\)&&!!photoOf\(m\);/, 'a photo still on its way, an answer and an album stay on their own');
  const w = /setOf:\[('[^\]]+')\]/.exec(js)[1].split("','"); assert.equal(w.length, 3, 'EN, DE, ES'); w.forEach(x => { assert.ok(x.includes('{n}')); assert.ok(x.includes('{who}')); });
  assert.equal((js.match(/setGo\(t\);const l=D\.getElementById\('cmList'\)/g) || []).length, 1, 'jumping to a message swipes to its picture');
});
test('it swipes like every other row of pictures: one at a time, the next one peeks in, no blur, no glow, dots under the picture', () => {
  const css = R('chat-meal-post.css'), i = css.indexOf('.cm-set, drawn by'); assert.ok(i > 0); const part = css.slice(i);
  assert.match(part, /scroll-snap-type:x mandatory/); assert.match(part, /scroll-snap-stop:always/); assert.match(part, /overscroll-behavior-x:contain/); assert.match(part, /calc\(100% - 30px\)/);
  assert.doesNotMatch(part, /blur|box-shadow:(?!none)|:has\(|animation/);
});
test('she is on the picture you look at, and only once in the room', () => {
  const js = R('chat-card-companion.js'); assert.match(js, /all\.filter\(inView\)/); assert.match(js, /classList\.contains\('cm-set-t'\)/);
});
test('two leftovers seen on the way: "New messages" is a box like the others, Translate has its own sign', () => {
  assert.match(R('chat-meal-post.css'), /#csJump#csJump \.cs-jump\{[^}]*min-height:44px[^}]*border-radius:14px!important[^}]*background:#0f3b38!important/);
  const js = R('community-chat.js'); assert.match(js, /item\('translate',tr\('translate'\),'translate'\)/); assert.match(js, /const CX_IC=\{translate:/);
});
