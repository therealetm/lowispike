/* 30 Dec 2026. The owner: "Put them into the app from that branch, wire tutorial + lessons to the right language". The tour and the School
   play the recordings that were made for them (tools/own-voice/take.py), in the language of the person. */
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const V = require('../tutorial-voice.js'), S = require('../tutorial-steps.js'), DATA = require('../tutorial-voice-data.js');
const TOUR = JSON.parse(R('voices/tour.json')).cards, NOTES = JSON.parse(R('voices/tour-notes.json')), SCHOOL = JSON.parse(R('voices/school.json')).lessons;
/* the sound's size in bytes: MPEG-2 Layer III, 24 kHz, 96 kbit/s, behind the mark that says the file was made by an AI (it stays in) */
const mp3 = f => { const b = fs.readFileSync(f); if (b.toString('latin1', 0, 3) !== 'ID3' || !/trainedAlgorithmicMedia/.test(b.toString('latin1', 0, 4000))) return 0;
  const at = 10 + (b[6] << 21 | b[7] << 14 | b[8] << 7 | b[9]); return b[at] === 0xFF && b[at + 1] === 0xF3 && (b[at + 2] & 0xF0) === 0xA0 ? b.length - at : 0; };

test('all seven cards of the tour are the recordings, in four languages, and they say the card\'s words', () => {
  const ids = S.plan({}).map(s => s.id); assert.strictEqual(ids.length, 7); let all = 0;
  for (const l of ['en', 'de', 'es', 'ja']) { let sum = 0; for (const s of S.plan({})) {
    const c = DATA.clips[l][s.id], q = x => x.replace(/\u2019/g, "'"); assert.strictEqual(c.own, 1, l + ' ' + s.id + ' is a recording');
    assert.strictEqual(c.s, s.text[l]); assert.strictEqual(q(c.s), q(TOUR[s.id][l])); assert.strictEqual(q(NOTES[l + '/' + s.id].s), q(c.s));
    const n = mp3(path.join(ROOT, V.DIR, l, c.f)); assert.ok(n > 40000, l + ' ' + s.id + ' is a whole recording'); assert.ok(Math.abs(n / 12 - c.d) < 250, l + ' ' + s.id + ': the length is the file\'s');
    sum += c.d; all++; } assert.ok(sum < 65000, l + ' is about a minute: ' + sum); }
  assert.strictEqual(all, 28);   /* changed 1 Jan 2027: seven cards, the kitchen card went with the kitchen */
});

test('the word being said lights up in the recordings too: every word has its moment, in order, inside the clip', () => {
  for (const l of ['en', 'de', 'es', 'ja']) for (const s of S.plan({})) {
    const c = DATA.clips[l][s.id], want = l === 'ja' ? c.s.match(/[^\s、。！？]+[、。！？]*/g) : c.s.match(/[^\W_]+(?:[\u2019'\-][^\W_]+)*/gu);
    assert.ok(c.w.length >= (l === 'ja' ? want.length : 5), l + ' ' + s.id); let t = -1, at = -1;
    for (const [ms, a, b] of c.w) { assert.ok(ms >= t && ms <= c.d && a > at && b > a && b <= c.s.length, l + ' ' + s.id + ' at ' + a); t = ms; at = a; }
    assert.ok(c.w[0][0] < 1200, l + ' ' + s.id + ' starts at once'); assert.ok(c.w[c.w.length - 1][0] > c.d * 0.55, l + ' ' + s.id + ' goes to the end');
  }
});

test('Japanese: a phone set to Japanese, never a guess, never a machine voice of ours', () => {
  const T = R('tutorial.js'), P = R('studio/school.js');
  assert.match(T, /l === 'de' \|\| l === 'es' \? l : jaPhone\(\) \? 'ja' : 'en'/); assert.match(T, /\/\^ja\\b\/i\.test\(navigator\.language/);
  assert.match(T, /lang\(\) === 'ja' && !\(s\.text && s\.text\.ja\) \? 'en' : lang\(\)/, 'a card without Japanese words is shown in English');
  assert.ok(!('ja' in V.VOICES)); const plan = V.plan(V.cards(S, null)).filter(p => p.lang === 'ja'); assert.deepStrictEqual(plan.map(p => p.key), S.plan({}).map(s => s.id));
  for (const s of S.plan({})) { assert.ok(s.title.ja && s.text.ja, s.id); assert.strictEqual(S.text(s, 'text', 'ja', {}), TOUR[s.id].ja); }
  assert.ok(S.UI.ja.next && S.UI.ja.back && S.UI.ja.skipAll && S.UI.ja.newsDone);
  assert.match(P, /L === 'en' && \/\^ja\\b\/i\.test\(navigator\.language/); assert.match(P, /C\.local\(x, W\.StudioSchoolWords, LL\)/);
});

test('the thirty lesson notes are the recordings, and the School plays the file of the language', () => {
  const own = JSON.parse(R('voices/school-notes.json')).own, C = require('../studio/school-core.js'), W = require('../studio/school-words.js');
  const src = new Function('return ' + /function voiceSrc\(u\) \{.*\}/.exec(R('studio/school.js'))[0])();
  for (const l of ['de', 'es', 'ja']) for (let i = 1; i <= 10; i++) {
    assert.ok(own.includes(l + '/' + i), l + '/' + i); const n = mp3(path.join(ROOT, 'studio/school-audio', l, 'lesson-' + i + '.mp3')); assert.ok(n > 300000, l + ' ' + i);
    const row = Object.values(W).find(x => x.n === i); assert.ok(Math.abs(row[l].secs - n / 12000) < 1.5, 'the length shown is the file\'s'); assert.strictEqual(row[l].b, SCHOOL[i][l].say);
    assert.strictEqual(src('https://lowispike.com/studio/school-audio/' + l + '/lesson-' + i + '.mp3'), 'school-audio/' + l + '/lesson-' + i + '.mp3'); }
  const x = { id: 'a', title: Object.keys(W)[0], module: 'm', secs: 40, open: false }; assert.strictEqual(C.local(x, W, 'ja').title, SCHOOL[1].ja.title);
});

test('the tool: other words are refused, and a changed card goes back to the approved voice', () => {
  const T = R('tools/own-voice/take.py'), B = R('tools/tutorial-voice/build.py');
  assert.match(T, /if fits\(text, heard\[name\]\['w'\]\) < SAME\.get\(lang, ELSE\)/); assert.match(T, /shutil\.copyfile\(src, dst\)/, 'the files go in as they came');
  assert.match(B, /mine\['s'\]\.replace\('\\u2019', "'"\) == text\.replace\('\\u2019', "'"\)/); assert.match(B, /if not voice:/);
  assert.match(T, /kind == 'studio' and lang in studio\.get\(key, \{\}\)/); assert.match(T, /'studio', 'tour-voice', lang, key \+ '\.mp3'/); /* 30 Dec 2026, night: the Studio tour's cards too */
});
