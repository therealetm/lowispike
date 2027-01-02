'use strict';
/* 30 Dec 2026, Emmanuel: "some of the creators don't even talk ... what the user wants to copy is their environment. The text on screen
   sometimes translated in their language, or their own text on screen ... Muse could put the text on screen in it itself ... Or ... just
   generate a video with no text on screen, so that we can then do it manually ourselves within our app ... if no clothes has been added
   ... the outfit and the selfie is then picked". DECISIONS.md "Copy a video in which nobody talks". */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), C = require('../studio/remix-core.js'), CC = require('../studio/connect-core.js');
const fnBody = (src, name) => { const a = src.indexOf('function ' + name + '('); assert.ok(a >= 0, name); const b = src.indexOf('\n  function ', a + 10); return src.slice(a, b < 0 ? undefined : b); };
const CARD = { id: 'V1', link: 'https://www.tiktok.com/@tom.bakes.example/video/7000000000000000001', creator: 'Tom', hook: 'POV' }, W = { transcript: '', onscreen: 'POV: breakfast is already done' };
const ask = o => C.talkJob(Object.assign({ text: '', say: 'same', card: CARD, words: W, lang: 'de', n: 2, topic: 'food', make: 'video', format: 'text' }, o)), job = o => CC.talkJobOf(ask(o)), all = j => j.rules.join('\n');

test('a saved video with a text on it and hardly a word spoken is known as silent; a talking one is not', () => {
  assert.equal(C.silent(W), true); assert.equal(C.silent({ transcript: 'one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen', onscreen: 'a text on it' }), false); assert.equal(C.silent({}), false);
  assert.match(R('studio/remix.js'), /if \(likeCard\(\) && C\.silent\(C\.wordsOf\(likeCard\(\)\)\)\) c\.format = 'text';/, 'picking one switches the room by itself');
});
test('the order for a text video: nobody speaks, the same moves, the same text in the person\'s language, written in the cut', () => {
  const j = job({}); assert.equal(CC.isMute(j), true); assert.equal(j.burn, true); assert.equal(j.like.said, W.onscreen);
  assert.match(all(j), /NOBODY SPEAKS/); assert.match(all(j), /DO WHAT THEY DO/); assert.match(all(j), /SAME text as on the screen of the reference/); assert.match(all(j), /faithfully in German/); assert.match(all(j), /never drawn by your picture or video generator/); assert.doesNotMatch(all(j), /voice for these words|THE VOICE/);
  assert.ok(j.seconds >= 5 && j.seconds <= 30); assert.match(j.encode.make_it, /anullsrc/); assert.doesNotMatch(j.encode.make_it, /voice\.mp3/);
  assert.match(all(job({ text: 'Meal prep, but make it lazy' })), /exactly this[^\n]*"Meal prep, but make it lazy"/); assert.match(all(job({ say: 'own' })), /is NEW, in German/);
  assert.equal(ask({ words: { onscreen: 'So true' }, card: Object.assign({}, CARD, { link: '' }) }).say, 'same', 'two words are a text');
});
test('without text: not a letter in the video, and the finished text comes beside it', () => {
  const j = job({ burn: false }); assert.equal(j.burn, false); assert.match(all(j), /NO TEXT IN THE VIDEO/); assert.match(all(j), /&words=/); assert.doesNotMatch(all(j), /YOU WRITE THE TEXT INTO/);
  assert.match(CC.checksOf(j, null).find(x => x.key === 'text').ask, /not a single letter/); assert.equal(CC.reportOf({ words: 'Breakfast?\nAlready done.' }).words, 'Breakfast?\nAlready done.');
});
test('place and clothes: a photo of the place wins; clothes of the video only when nothing else was chosen; else the ones of the selfie', () => {
  const j = job({ placePic: true, clothes: 'video' }); assert.deepEqual(j.inputs, ['you.jpg', 'place.jpg']); assert.equal(j.clothes, 'video');
  const c = CC.checksOf(j, null); assert.match(c.find(x => x.key === 'place').ask, /inputs\/place\.jpg/); assert.match(c.find(x => x.key === 'clothes').ask, /like the ones in/); assert.ok(!c.some(x => x.key === 'location'), 'asked once');
  const both = job({ wearPic: true, clothes: 'video', where: 'p-0000000a' }); assert.equal(both.clothes, undefined); assert.deepEqual(both.inputs, ['you.jpg', 'look.jpg']); assert.match(all(job({})), /Clothes: as in their photo/);
  assert.deepEqual(ask({ where: 'p-0000000a' }).where, 'p-0000000a'); assert.equal(ask({ where: 'x' }).where, undefined);
  const me = { places: [{ id: 'p-0000000a', kind: 'gym', photos: [{ name: 'place-0000000a.jpg' }] }], place: '' };
  assert.equal(CC.placeFor(me, 'talk_video', true, 'p-0000000a'), 'p-0000000a'); assert.equal(CC.placeFor(me, 'talk_video', true, 'p-0000000b'), 'like', 'a place that is not theirs counts for nothing'); assert.equal(CC.placeFor(me, 'talk_video', true), 'like');
});
test('what is kept is enough to build the whole order again, and the checks of the finished video ask for silence', () => {
  const j = job({ placePic: true, burn: false, clothes: 'video' }), f = CC.fullOf(CC.leanOf(j), null); assert.equal(CC.isMute(f), true); assert.equal(f.burn, false); assert.equal(f.clothes, 'video'); assert.equal(f.voice, undefined, 'no voice question'); assert.match(f.location.rule, /inputs\/place\.jpg/); assert.match(all(f), /NO TEXT IN THE VIDEO/);
  assert.deepEqual(CC.officialChecksOf(j).map(x => x.key), ['silent', 'text', 'person', 'behaviour']);
  const cost = CC.costOf({ images: 1, videos: 1 }, 'official', 'en', true), talk = CC.costOf({ images: 1, videos: 1 }, 'official', 'en'); assert.equal(cost.rows.length, talk.rows.length - 1, 'no voice row');
});
test('a talking video is told exactly what it was told before', () => {
  const j = CC.talkJobOf(ask({ format: '' })); assert.equal(j.format, undefined); assert.equal(CC.isMute(j), false); assert.match(JSON.stringify(j.encode), /voice\.mp3/); assert.ok(!j.source_card.fields.some(x => /text’s look/.test(x)));
});
test('the server: the saved place, no "voice is missing" for a silent video, the text kept with the report', () => {
  const F = R('supabase/functions/studio-mcp/index.ts'); assert.match(F, /typeof b\.where === "string" \? b\.where : ""/); /* 31 Dec 2026: the approved voice is known too, and it is said in words. */ assert.match(F, /report\.voice \|\| known \|\| CC\.isMute\(job\.payload\) \? \[\] : \["the name of the voice"\]/); assert.match(F, /"voice_id", "words", "stills_used", "fixed", "brolls"\]/); assert.match(F, /CC\.isMute\(p\) \? \{ format: "text", burn: p\.burn !== false/);
});
test('the photos of clothes and place are kept as text and one that is lost is said, never an empty square', () => {
  const UI = R('studio/remix.js'); assert.match(fnBody(UI, 'keepPic'), /a\.b64\(fl, max\)/); assert.match(fnBody(UI, 'fill'), /KEPT\.test\(key\)[^\n]*lost\(key\)/); assert.match(fnBody(UI, 'lost'), /say\(t\('picLost'\)\)/); assert.match(fnBody(UI, 'sendJob'), /asFile\(g\[0\]\)/);
});
test('"Put my text on it": the finished video as one part with its text, never twice; the front page has the third sort', () => {
  const H = R('studio/handoff.js'), V = R('studio/video-machine.js'), P = R('studio/space.js');
  assert.match(fnBody(H, 'clean'), /j\.payload\.burn === false/); assert.match(fnBody(H, 'text'), /V\.whole\(new File/); assert.match(fnBody(H, 'text'), /if \(had\[k\] && V\.roll\(had\[k\]\)\) return V\.pick/); /* 30 Dec 2026, later: a video that was made again is another video (k: the job and how often it was sent back). Before: had[j.id]. */ assert.match(fnBody(V, 'whole'), /recut\(o\.id, \{whole: true\}\); setText\(o\.id, 0,/);
  assert.match(P, /mkCard\('remixt', 'text', 'mkText', 'mkTextS', 'yellow'\)/); assert.match(R('studio/home.js'), /if \(k === 'remixt'\) return W\.StudioRemix && W\.StudioRemix\.open\(\{format: 'text'\}\);/);
  for (const k of ['mkText', 'mkTextS']) assert.match(P, new RegExp(k + ": \\['[^']+', '[^']+', '[^']+'\\]"), k);
});
test('both ways back take the new answers: every check a text video asks for is one the tool knows, and the finished text too', () => {
  /* 30 Dec 2026, later: the whole spoken text of a preview comes the same way, so there is room for it (LIMITS.words). Before: LIMITS.jobText. */ const src = R('studio/connect-core.js'); /* 2 Jan 2027: no list of allowed words any more: it left out the vlog's (home, pairs) and the word of our program, so a vlog could not come back through the tool. The server reads them (gateOf) */ assert.match(src, /checked: \{type: 'array', maxItems: 12, items: \{type: 'string', maxLength: 24\}/);
  for (const j of [job({}), job({ burn: false, placePic: true })]) for (const c of CC.checksOf(j, null).concat(CC.officialChecksOf(j))) assert.ok(c.key.length <= 24, c.key);
  assert.match(src, /words: \{type: 'string', maxLength: LIMITS\.words/);
});
