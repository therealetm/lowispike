'use strict';
/* COMPANION.md, 1 Jan 2027: "the words that are popping up, they all don't make sense ... so useless and random". */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const C = require('../her-needs-core.js'), T = require('../jelly-talk.js');
const HUMAN = ['fresh', 'fine', 'taste', 'morning', 'evening', 'hungry', 'starving', 'unwell', 'sick', 'dying', 'ate', 'moved'];
const at = h => new Date(2027, 0, 1, h, 0).getTime();

test('every bubble line: one plain thought, no riddle, no emoji, no exclamation mark, the same number in every language', () => {
  for (const l of ['en', 'de', 'es']) for (const k of HUMAN) {
    assert.equal(C.TX[l][k].length, C.TX.en[k].length, l + ' ' + k);
    for (const s of C.TX[l][k]) {
      assert.ok(s.replace('{dish}', 'x').split(/\s+/).length <= 9, s); assert.doesNotMatch(s, /[!¡]|\p{Extended_Pictographic}/u, s);
      assert.doesNotMatch(s, /soup|suppe|sopa|echo|eco\b|bubble|blase|burbuja|dream|träum|soñ|kitchen|küche|cocina|fridge|kühlschrank|nevera|logic|logisch|noted|notiert|anotado/i, s);
    }
  }
  for (const l of ['en', 'de', 'es']) for (const s of [T.SAY[l], T.ANSWER[l]].flatMap(o => Object.values(o).flat()).concat(T.PET[l])) assert.doesNotMatch(s, /soup|suppe|sopa|sandwich|acceptable|annehmbar|logic|logisch|lógico|noted|notiert|anotado|efficient|effizient|correct|korrekt|voluntar|freiwillig/i, s);
});
test('what she says when all is well comes from what is true: the last dish, the time of day, or that she is well', () => {
  assert.deepEqual(C.kindsNow({ now: at(14), met: false }), ['fresh']);
  assert.deepEqual(C.kindsNow({ now: at(14) }), ['fine']); assert.deepEqual(C.kindsNow({ now: at(7) }), ['morning', 'fine']); assert.deepEqual(C.kindsNow({ now: at(22) }), ['evening', 'fine']);
  const ate = { name: 'Salmon salad', at: at(12) };
  assert.deepEqual(C.kindsNow({ now: at(14), ate }), ['taste', 'fine']); assert.deepEqual(C.kindsNow({ now: at(20), ate }), ['fine'], 'eight hours later she no longer tastes it');
  assert.equal(C.line('taste', 'en', { ate, rnd: () => 0 }), 'I still taste it: Salmon salad.');
  const long = { name: 'A very long name of a dish with many many things in it', at: at(13) }; assert.deepEqual(C.kindsNow({ now: at(14), ate: long }), ['fine']); assert.equal(C.line('taste', 'en', { ate: long }), '');
});
test('a line is said once; after the last one she is quiet', () => {
  const said = []; for (let i = 0; i < 20; i++) { const s = C.line('fine', 'de', { recent: said, once: true }); if (!s) break; said.push(s); }
  assert.equal(said.length, C.TX.de.fine.length); assert.equal(new Set(said).size, said.length); assert.equal(C.line('fine', 'de', { recent: said, once: true }), '');
});
test('an empty kitchen is nobody\'s problem: only food pictures and moving are needs', () => {
  const now = at(12), D = C.DAY, r = C.read({ last: { fed: now, well: now, strong: 0, any: now }, now, base: now - 60 * D, level: 9 });
  assert.equal(r.state, 'fine'); assert.equal(r.strong.lv, 0); assert.ok(!('weak' in C.TX.en) && !('stocked' in C.TX.en));
});
test('she speaks words from Level 1 on, about once a minute, and never over a page', () => {
  const s = R('jelly-talk.js'); assert.match(s, /const WORDS = 3;/); assert.doesNotMatch(s, /skill: form,/); assert.match(s, /now \+ d \+ 45000/); assert.match(s, /if \(covered\(\)\) return false;/);
  assert.match(R('jelly-things.js'), /skill: 3,/);
});
test('the chat gets what is true right now, from both places you can talk to her', () => {
  assert.match(R('redesign-p2.js'), /facts: facts\(\), context: ''/); assert.match(R('lowi-ask.js'), /facts: \(\(\) => \{ try \{ return W\.LowiHerNeeds\.facts\(\);/);
  const h = R('her-needs.js'); assert.match(h, /The last food picture you ate/); assert.match(h, /You have not eaten a food picture from this person yet/);
});
test('no handle at the top of Home', () => {
  for (const f of ['redesign-p1.js', 'redesign-p2.js', 'redesign-p1.css', 'redesign-p2.css', 'cam-sheet.css']) assert.doesNotMatch(R(f), /rdGrab|rdPull/, f);
});
test('the old recipe robot is switched off and its posts stay', () => {
  const q = R('supabase/tx/robot_off_20270101.sql'); assert.match(q, /cron\.unschedule\(jobid\) from cron\.job where jobname = 'nibblo-meals'/); assert.doesNotMatch(q, /delete |drop |truncate /i);
});
/* 1 Jan 2027, later. The owner: "Human, feed me ... I'm weak ... It's asking me, it's telling me what the next thing I should be eating based on
   our history" and "shouldn't the AI conversation also have a limit that people can also see?" */
test('hungry, she says so like a cat, in every language', () => {
  for (const [l, w] of [['en', 'Human, feed me.'], ['de', 'Mensch, füttere mich.'], ['es', 'Humano, dame de comer.']]) assert.ok(C.TX[l].hungry.includes(w));
  for (const l of ['en', 'de', 'es']) for (const s of [C.TX[l], T.ANSWER[l]].flatMap(o => Object.values(o).flat())) assert.doesNotMatch(s, /how are you|and you\?|your day|geht es dir|und dir|dein tag|cómo estás|¿y tú/i, s);
});
test('the chat gets what she was fed in the last seven days, names and days only', () => {
  const s = R('her-needs.js'); assert.match(s, /What your human gave you in the last 7 days: /); assert.match(s, /out\.length >= 8/); assert.match(s, /Your human is under 18\./);
  assert.match(R('supabase/functions/lowi-ai/index.ts'), /clip\(b\.facts, 1400\)/);
});
test('the talks left today stand in the panel; the number is the server\'s, never a guess', () => {
  const f = R('supabase/functions/lowi-ai/index.ts'); assert.match(f, /action === "talks"\) return out\(req, 200, \{ ok: true, share: await talks\(subject, own\) \}\)/);
  assert.ok(f.indexOf('action === "talks") return') < f.indexOf('const t = await take(subject, action, own)'), 'asking costs no talk');
  const a = R('lowi-ask.js'); assert.match(a, /if \(j\.share\) took\(j\.share\);/); assert.match(a, /if \(!x\) return '';/); assert.match(R('redesign-p2.js'), /class="rd-talks" role="status"/);
});
