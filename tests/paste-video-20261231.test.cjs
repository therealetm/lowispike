'use strict';
/* tests/paste-video-20261231.test.cjs: a pasted link becomes "like this video", and its B-rolls become B-rolls of one's own (DECISIONS.md
   31 Dec 2026). The pure rules, the job, the real server function. No network. Fixture people only. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), C = require('../studio/remix-core.js'), CC = require('../studio/connect-core.js'), { world, UIDS } = require('./lib-studio-engine-world.cjs');
const UI = R('studio/paste-video.js'), RX = R('studio/remix.js'), SAI = R('supabase/functions/studio-ai/index.ts');
const LINK = 'https://www.tiktok.com/@tom/video/7000000000000000001', YT = 'https://www.youtube.com/watch?v=abcdefghijk', words = n => Array.from({ length: n }, (x, i) => 'word' + i + (i % 9 === 8 ? '.' : '')).join(' ');
const BR = [{ t: 4, sec: 2, what: 'a hand pours oil into a hot pan, very close' }, { t: 12.04, sec: 2.5, what: 'four boxes of rice in a white fridge' }];
test('one video in what was pasted is found, in every way the three apps hand it out; a page is told apart from a video', () => {
  for (const x of ['Look https://vm.tiktok.com/ZNabc123/ wow', LINK + '?is_from_webapp=1', 'https://www.tiktok.com/t/ZTabc/', 'https://www.instagram.com/reel/Cabc_1/?igsh=x', 'instagram.com/tom.kocht/reel/Cabc_1/', 'https://www.instagram.com/p/Cabc/', 'https://www.instagram.com/share/reel/BAabc']) assert.ok(C.pasted(x).link, x);
  for (const x of ['https://youtu.be/abcdefghijk?si=q', 'https://youtube.com/shorts/abcdefghijk?feature=share', 'https://m.youtube.com/watch?app=desktop&v=abcdefghijk', 'youtube.com/live/abcdefghijk']) assert.equal(C.pasted(x).link, YT, x);
  for (const x of ['https://www.tiktok.com/@tom', 'https://www.instagram.com/tom.kocht/', 'https://www.youtube.com/@tom', 'https://youtube.com/playlist?list=PLx']) assert.deepEqual(C.pasted(x), { why: 'profile' }, x);
  for (const x of ['', null, 'hello', 'https://lena-kocht.example/video/1']) assert.deepEqual(C.pasted(x), { why: 'none' });
});
test('what the server read becomes a card with its B-rolls; what could not be read keeps its link', () => {
  const o = C.linkCard({ author: 'Tom', handle: 'tom.kocht', views: 12, transcript: words(30), caption: 'Lunch', transcribed: true, seen: { sec: 21, timed: [{ t: 0, text: 'word' }], cuts: [4], energy: 'calm', frame: 'Close.', moves: [], broll: BR } }, LINK, 1000);
  assert.deepEqual([o.creator, o.handle, o.views, o.hook, o.link], ['Tom @tom.kocht', '@tom.kocht', 12, 'Lunch', LINK]); assert.equal(o.seen.broll.length, 2); assert.ok(!('timed' in o.seen)); assert.deepEqual(C.tookOf(o), { k: 'read', b: 2, long: false });
  const y = C.linkCard(null, YT, 1000); assert.equal(y.thumb, 'https://i.ytimg.com/vi/abcdefghijk/hqdefault.jpg'); assert.equal(C.tookOf(y).k, 'none'); assert.ok(C.picks([y]).length, 'it can be chosen'); assert.equal(C.tookOf({ transcript: words(600) }).long, true); assert.equal(C.tookOf({ onscreen: 'three words here' }).k, 'silent');
});
test('a B-roll says what is seen, never who; six at most, in order, inside the video', () => {
  const l = C.seenOf({ sec: 30, broll: [{ t: 3, sec: 2, what: 'a woman opens her fridge' }, { t: 2, sec: 1, what: 'out of order' }, { t: 5, sec: 1, what: 'a blonde child' }, { t: 40, sec: 1, what: 'after the end' }].concat(Array.from({ length: 9 }, (x, i) => ({ t: 10 + i, sec: 1, what: 'bowl ' + i }))) }).broll;
  assert.equal(l.length, C.LIMITS.broll); assert.equal(l[0].what, 'a person opens the fridge'); assert.ok(!l.some(x => /blonde|order|after/.test(x.what))); assert.ok(!('broll' in C.seenOf({ sec: 9 })));
});
test('the job: one new picture for each B-roll, in the person\'s own style, no video seconds; checked, shown and used in the official video', () => {
  const card = C.linkCard({ transcript: words(60), transcribed: true, seen: { sec: 25, broll: BR } }, LINK, 1), body = C.talkJob({ card, words: C.wordsOf(card), say: 'same', lang: 'de' }); assert.equal(body.broll.length, 2);
  const j = CC.talkJobOf(body), r = j.rules.join('\n'); assert.deepEqual(j.broll.map(x => x.t), [4, 12]); assert.match(r, /still-2\.png to still-3\.png/); /* 31 Dec 2026 (late): a B-roll shows what the words are about (tests/broll-subject-20261231). Before: a NEW scene in ONE STYLE */ assert.match(r, /WHAT THE WORDS ARE ABOUT/); assert.match(r, /the light and the colours of still-1/); assert.match(r, /never spend video seconds on them/);
  assert.equal(CC.gateOf(j, null, ['still-1.png'], CC.checksOf(j, null).map(x => x.key), 'preview').needs, 3); assert.equal(CC.gateOf(j, null, ['still-1.png', 'still-2.png', 'still-3.png'], CC.checksOf(j, null).map(x => x.key), 'preview'), null); assert.ok(CC.slotsOf(j).includes('still-3.png')); assert.ok(CC.checksOf(j, null).some(x => x.key === 'broll')); assert.ok(CC.officialChecksOf(j).some(x => x.key === 'broll')); assert.deepEqual(CC.fullOf(CC.leanOf(j), null).broll, j.broll, 'an open job keeps them');
  const plain = CC.talkJobOf(C.talkJob({ card: { id: 'V1', link: LINK }, words: null, say: 'same' })); assert.match(plain.rules.join('\n'), /Does the reference cut away/); assert.equal(CC.gateOf(plain, null, ['still-1.png'], CC.checksOf(plain, null).map(x => x.key), 'preview'), null); assert.ok(!CC.officialChecksOf(plain).some(x => x.key === 'broll'));
  for (const o of [{ format: 'text' }, { make: 'photo' }]) { const x = CC.talkJobOf(Object.assign({}, body, o)); assert.ok(!x.broll && !/B-ROLLS/.test(x.rules.join('\n')), JSON.stringify(o)); }
  const evil = CC.talkJobOf(Object.assign({}, body, { broll: [{ t: -5, sec: 999, what: '<b>x</b>'.repeat(99) }, null, 'x', { t: 1 }].concat(Array(20).fill(BR[0])) })).broll; assert.ok(evil.length <= 6 && evil.every(x => x.t >= 0 && x.sec <= 30 && x.reference_showed.length <= 120 && !/[<>]/.test(x.reference_showed)));
});
test('a long video goes along with its beginning and its ending', () => {
  const said = 'Start here. ' + words(700) + ' And this is the end.', b = C.talkJob({ card: { id: 'V1', link: LINK }, words: { transcript: said }, say: 'same' }).like.said; assert.ok(b.length <= C.LIMITS.jobWords); assert.match(b, /^Start here\./); assert.match(b, /this is the end\.$/);
});
test('the function: a YouTube video is watched too, the B-rolls come back, and "now" never hands the question on', async () => {
  const SEEN = { transcript: 'One. Two.', onscreen: '', sec: 20, timed: [], cuts: [3], energy: 'calm', frame: 'Close.', moves: [], broll: BR };
  const env = { GEMINI_API_KEY: 'k' }, w = world({ on: true, env, quick: () => SEEN }); const r = await w.call('member', { action: 'words', link: YT, watch: true, now: true, ask_id: '00000000-0000-4000-8000-0000000000aa' });
  assert.equal(r.status, 200, JSON.stringify(r.body)); assert.equal(r.body.seen.broll.length, 2); assert.equal(r.body.seen.broll[0].what, BR[0].what);
  assert.match(w.ai.quick[0].prompt, /`broll`: the B-rolls/); assert.ok(w.ai.quick[0].format.properties.broll);
  const b = world({ on: true, env, quick: () => ({ http: 429, day: true }) }), x = await b.call('member', { action: 'words', link: YT, watch: true, now: true, ask_id: '00000000-0000-4000-8000-0000000000ab' }); assert.equal(x.status, 429); assert.equal(b.ai.asks.length, 0, 'an assistant is connected and still not asked');
  assert.match(SAI, /ask = body\.now === true \? \{ \.\.\.body, ask_id: "" \} : body/); assert.match(SAI, /cdninstagram\\\.com\|fbcdn\\\.net/);
});
test('the page: the button stands in step 2 and above the saved videos, the words are the same ones, and a YouTube video is its id', () => {
  assert.match(RX, /LV\(\)\.html\(card\)/); assert.match(RX, /LV\(\)\.html\(null\)/); assert.match(RX, /c\.say = 'same'; c\.mode = 'video'; c\.format = 'talk'/); assert.match(RX, /LV\(\)\.busy\(\)\) return say/);
  const IX = R('studio/index.html'), f = new Function('return ' + /function clipLink\(u\) \{[\s\S]*?\n[^\n]*\}/.exec(IX)[0])(); assert.notEqual(f(YT), f(YT.replace('abc', 'xyz'))); assert.equal(f('https://youtu.be/abcdefghijk?si=1'), f(YT)); assert.equal(f(LINK + '?a=1'), LINK);
  assert.ok(IX.indexOf('paste-video.js') < IX.indexOf('"remix.js')); for (const m of UI.matchAll(/^\s+\w+: \[('[^\n]*')\]/gm)) assert.ok(m[1]); assert.doesNotMatch(UI, /Muse/);
});
