'use strict';
/* 31 Dec 2026 (late), Emmanuel's bug report: the reference cut away to a character with sunglasses, and the preview put sunglasses on the
   speaker. "That's not even a B-roll." DECISIONS.md "A B-roll shows what the words are about". */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), C = require('../studio/remix-core.js'), CC = require('../studio/connect-core.js');
const LINK = 'https://www.tiktok.com/@tom/video/7000000000000000001', LANGS = ['en', 'de', 'es'];
const SAID = 'The old captain never taught them how to fight. He told them to eat well, to sleep and to laugh. That is what the whole story is about, and most people miss it when they watch it.';
const timed = [{ t: 0, text: 'The old captain never taught them how to fight.' }, { t: 4, text: 'He told them to eat well, to sleep and to laugh.' }, { t: 9, text: 'That is what the whole story is about.' }];
const SEEN = { sec: 14, timed, broll: [{ t: 0, sec: 3, what: 'drawn character with sunglasses, arms raised', subject: 'The old captain' }, { t: 4, sec: 4, what: 'drawn character with sunglasses talking', subject: 'the speaker with sunglasses' }] };
const card = () => C.linkCard({ transcript: SAID, transcribed: true, seen: SEEN }, LINK, 1), job = o => CC.talkJobOf(C.talkJob(Object.assign({ card: card(), words: C.wordsOf(card()), say: 'same', lang: 'en' }, o)));

const all = j => j.rules.join('\n');
test('an entry names its subject and the words; what the reference showed is only for information', () => {
  const j = job(); assert.equal(j.broll_mode, 'classic', 'never in the scene without a tick');
  assert.deepEqual(j.broll[0], { t: 0, sec: 3, words: 'The old captain never taught them how to fight.', subject: 'The old captain', reference_showed: 'drawn character with sunglasses, arms raised' });
  assert.equal(j.broll[1].subject, '', 'the speaker or something to wear is no subject'); assert.match(j.broll[1].words, /eat well/); assert.ok(!('what' in j.broll[0]));
  const r = all(j); assert.match(r, /reference_showed is for information only: never copy that look onto the person/); assert.match(r, /MODE classic: .*FULL FRAME and your person is not in it/); assert.match(r, /THE LOOK IS LOCKED by still-1/); assert.doesNotMatch(r, /MODE in_scene/);
  for (const w of ['sunglasses', 'a hat', 'the person', 'Speaker with a new jacket', 'black sunglasses', '']) assert.equal(CC.subjectOf(w), '', w); for (const w of ['a hat maker at work', 'onions going into the pan', 'The old captain']) assert.equal(CC.subjectOf(w), w);
});
test('new words of their own: the subjects of the reference do not count, the assistant names them from the new words', () => {
  const j = job({ say: 'own' }); assert.ok(j.broll.every(x => x.subject === '' && x.words === '')); assert.match(all(j), /subject empty\? Name it yourself from the words spoken at that moment/);
});
test('in the scene only when ticked: beside the person, in their light and size, and a full picture where it cannot fit', () => {
  const j = job({ scene: true }), r = all(j); assert.equal(j.broll_mode, 'in_scene'); assert.match(r, /MODE in_scene .*INSIDE the scene of still-1/); assert.match(r, /their own look does not change/); assert.match(r, /cannot fit there\? .*\[full\]/); assert.doesNotMatch(r, /MODE classic/);
  assert.equal(CC.fullOf(CC.leanOf(j), null).broll_mode, 'in_scene', 'an open job keeps the choice'); assert.match(CC.officialChecksOf(j).find(x => x.key === 'broll').ask, /as in the approved picture/);
  for (const o of [{ format: 'text', scene: true }, { make: 'photo', scene: true }]) { const x = job(o); assert.ok(!('broll_mode' in x) && !x.broll); }
});
test('a job from before today gets the new rule, and its words by their share of the time', () => {
  const j = job(), old = Object.assign({}, CC.leanOf(j), { broll: [{ t: 0, sec: 3, what: 'drawn character, arms raised' }] }); delete old.broll_mode; const f = CC.fullOf(old, null);
  assert.equal(f.broll_mode, 'classic'); assert.equal(f.broll[0].reference_showed, 'drawn character, arms raised'); assert.equal(f.broll[0].subject, ''); assert.match(f.broll[0].words, /^The old captain/); assert.ok(/WHAT THE WORDS ARE ABOUT/.test(all(f)));
});
test('the check: no magic props, in the preview and in the finished video; without it, or without the list, nothing is taken', () => {
  const j = job(), keys = CC.checksOf(j, null).map(x => x.key), st = ['still-1.png', 'still-2.png', 'still-3.png'], rep = { words: 'one two three four', voice: 'x' }; assert.ok(keys.includes('no_magic_props')); assert.ok(CC.officialChecksOf(j).some(x => x.key === 'no_magic_props')); assert.ok(keys.length <= 12);
  const g = (k, x) => CC.gateOf(j, null, st, k, 'preview', Object.assign({}, rep, x)), good = CC.reportOf({ brolls: '0:00 The old captain | 0:04 friends eating at a long table' });
  assert.deepEqual(good.brolls, [{ subject: 'The old captain', t: 0 }, { subject: 'friends eating at a long table', t: 4 }]); assert.equal(g(keys, good), null);
  assert.equal(g(keys.filter(k => k !== 'no_magic_props'), good).missing[0].key, 'no_magic_props');
  assert.match(g(keys, {}).say, /brolls=<m:ss subject/); assert.ok(g(keys, CC.reportOf({ brolls: '0:00 The old captain | 0:04 the speaker with sunglasses' })), 'the person with something on is not a B-roll');
  assert.match(R('studio/connect-core.js'), /checked: \{type: 'array', maxItems: 12, items: \{type: 'string', maxLength: 24\}/, 'the tool of the connection takes the key'); /* 2 Jan 2027: it takes every key now (before: a list, which left out the vlog's); the server reads them */
});
test('the plan before the yes: moment, subject and way, in three languages', () => {
  const j = { payload: job({ scene: true }), reports: { preview: CC.reportOf({ brolls: 'still-2: 0:00 The old captain | 0:04 a long table [full]' }) } }; assert.deepEqual(CC.brollPlan(j), [{ t: 0, subject: 'The old captain', scene: true, full: false }, { t: 4, subject: 'a long table', scene: false, full: true }]);
  assert.deepEqual(CC.brollPlan({ payload: job(), reports: {} }).map(x => x.subject), ['The old captain']); assert.deepEqual(CC.brollPlan(null), []);
  assert.match(R('supabase/functions/studio-mcp/index.ts'), /say: p\.say, broll_mode: p\.broll_mode, broll: p\.broll/, 'the page is told which way was ticked');
  assert.match(R('studio/handoff.js'), /video\(v\) \+ sawHTML\(j\) \+ rollHTML\(j\) \+/);
  for (const k of ['brT', 'brTs', 'brAt', 'brFull']) assert.equal(new Set(CC.TX[k]).size, 3, k); for (const k of ['rlQ', 'rlC', 'rlCS', 'rlI', 'rlIS']) assert.equal(new Set(LANGS.map(l => C.t(k, l))).size, 3, k);
});
test('the two tick boxes: one always ticked, the scene only by a tap; the reading asks for the subject of the words', () => {
  const rx = R('studio/remix.js'), ai = R('supabase/functions/studio-ai/index.ts'); assert.match(rx, /scene: o\.scene === true/); assert.match(rx, /row\('classic', !on, 'rlC', 'rlCS'\) \+ row\('scene', on, 'rlI', 'rlIS'\)/); assert.match(rx, /if \(k === 'roll'\)/);
  assert.match(ai, /taken from the words and not from the picture; never the talker and never something to wear/); assert.match(ai, /required: \["t", "sec", "what", "words", "subject"\]/);
});
