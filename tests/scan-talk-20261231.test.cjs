'use strict';
/* tests/scan-talk-20261231.test.cjs: "Scan yourself", the character sheet, any language and "Sound like me" (DECISIONS.md 31 Dec 2026).
   The pure rules, what the assistant is handed, the wiring. No camera, no network. Fixture people only. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), N = require('../studio/scan-core.js'), C = require('../studio/connect-core.js'), RC = require('../studio/remix-core.js');
const M = o => Object.assign({ yaw: 0, gap: 0, eyes: 0.3, size: 0.5, x: 0.5, y: 0.5, nose: { x: 0.5, y: 0.5 }, cut: false }, o), S = id => N.STEPS.find(x => x.id === id);
const nm = (i, p = 'scan', e = 'jpg') => p + '-' + String(i).padStart(8, '0') + '.' + e, shots = ks => ks.map((k, i) => ({ k, name: nm(i) }));
const LINK = 'https://www.tiktok.com/@tom/video/7000000000000000001', card = { id: 'V1', link: LINK, creator: 'Tom', hook: 'Stop buying lunch' }, words = { transcript: 'Stop buying lunch every day. I cook once on Sunday and I eat for four days. Look at this.' };
const SHEET = 'Short sentences, often broken off. Starts with "look". Says "easy" a lot. Dry humour. Never "delicious".', job = o => C.talkJobOf(RC.talkJob(Object.assign({ card, words, say: 'same', lang: 'en' }, o)));

test('the ring: every side once, in any order, only when the face is close and light enough', () => {
  const st = S('ring'); assert.deepEqual(N.judge(st, M(), { had: [] }), { take: 'front' });
  for (const [yaw, k] of [[30, 'half-left'], [60, 'side-left'], [-30, 'half-right'], [-60, 'side-right']]) assert.equal(N.judge(st, M({ yaw }), { had: ['front'] }).take, k);
  assert.equal(N.judge(st, M(), { had: ['front'] }).say, 'turnL'); assert.equal(N.judge(st, M(), { had: ['front', 'half-left', 'side-left'] }).say, 'turnR'); assert.equal(N.judge(st, M(), { had: N.RING }).done, true);
  assert.equal(N.judge(st, null, {}).say, 'noface'); assert.equal(N.judge(st, M({ size: 0.1 }), {}).say, 'near'); assert.equal(N.judge(st, M(), { light: 20 }).say, 'dark');
});
test('teeth, open mouth and eyes are taken only when they can be seen', () => {
  assert.equal(N.judge(S('smile'), M(), {}).say, 'smile'); assert.equal(N.judge(S('smile'), M({ gap: 0.2 }), {}).take, 'smile'); assert.equal(N.judge(S('open'), M({ gap: 0.2 }), {}).say, 'open'); assert.equal(N.judge(S('open'), M({ gap: 0.6 }), {}).take, 'open');
  assert.equal(N.judge(S('eyes'), M({ eyes: 0.1 }), {}).say, 'eyes'); assert.equal(N.judge(S('eyes'), M(), {}).take, 'eyes'); assert.equal(N.judge(S('smile'), M({ gap: 0.2, yaw: 30 }), {}).say, 'front'); assert.equal(N.judge(S('smile'), M({ gap: 0.2, size: 0.35 }), {}).say, 'nearer');
});
test('a cut-out stays inside the picture; a new face scan replaces the old face and keeps the rest', () => {
  const l = Array.from({ length: 478 }, () => ({ x: 0.98, y: 0.97, z: 0 })); l[61] = { x: 0.7, y: 0.97 }; for (const k of ['teeth', 'teeth-open', 'eyes', 'skin-left', 'skin-right']) { const p = N.part(k, l, 1000, 800); assert.ok(p.x >= 0 && p.y >= 0 && p.x + p.w <= 1000 && p.y + p.h <= 800, k); }
  assert.deepEqual(N.part('front', l, 1000, 800), { x: 0, y: 0, w: 1000, h: 800 });
  const m = N.merge([{ k: 'front', name: 'a' }, { k: 'teeth', name: 'b' }, { k: 'body-front', name: 'c' }], [{ k: 'front', name: 'd' }]); assert.deepEqual(m.map(x => x.name), ['d', 'c']); assert.equal(N.ready(m), false); assert.equal(N.ready([{ k: 'front' }, { k: 'teeth' }]), true);
  assert.deepEqual(Object.keys(C.SCAN.say).sort(), N.ALL.slice().sort(), 'the server knows every picture of the phone');
});
test('the close pictures go along with every video at once; the sheet only after the yes', () => {
  const me = { photos: [{ name: 'photo-00000001.jpg' }], scan: { shots: shots(['front', 'teeth', 'eyes']), draft: { name: nm(1, 'sheet', 'png'), notes: { teeth: 'a gap' } } } }, f = C.fullOf(job(), me);
  assert.deepEqual(f.details.close, ['teeth.jpg', 'eyes.jpg']); assert.ok(!f.details.sheet); assert.match(f.rules.join('\n'), /these are the teeth: the same shape/); assert.ok(f.check.some(x => x.key === 'details'));
  assert.ok(!C.meFiles(me).some(x => x.as === 'character-sheet.png')); me.scan.sheet = me.scan.draft; me.scan.draft = null; const g = C.fullOf(job(), me); assert.equal(g.details.sheet, 'character-sheet.png'); assert.equal(g.details.words.teeth, 'a gap'); assert.ok(C.meFiles(me).some(x => x.as === 'character-sheet.png'));
  assert.ok(!C.fullOf(job(), {}).details); assert.ok(!('details' in C.leanOf(g)), 'not stored in the job'); assert.deepEqual(C.scanNames(me).length, 4);
});
test('made-up names never reach the store or the assistant', () => {
  assert.equal(C.scanOf({ shots: [{ k: 'teeth', name: '../x.jpg' }, { k: 'nose', name: nm(1) }], sheet: { name: 'photo-00000001.jpg' } }), null); assert.equal(C.scanOf({ shots: Array(30).fill({ k: 'teeth', name: nm(1) }) }).shots.length, 1);
  assert.deepEqual(C.notesOf({ teeth: '<b>gap</b>', other: 'x' }), { teeth: 'b gap /b' });
});
test('the sheet errand: real photos laid in, nothing made prettier, no body invented, what was wrong comes first', () => {
  const a = C.sheetSay({ scan: { shots: shots(['front', 'teeth', 'eyes']) } }), b = C.sheetSay({ scan: { shots: shots(['front', 'teeth', 'body-front']) } }, 'teeth'); assert.match(a, /Do not redraw them/); assert.match(a, /no whitening/); assert.match(a, /There is no photo of the body: draw none/); assert.match(b, /whole body from the front/); assert.match(b, /LAST SHEET WAS WRONG, they say: teeth/); assert.ok(!/undefined/.test(a + b));
});
test('any language: its name reaches the words and the voice; the app\'s three stay as they are', () => {
  const j = job({ language: 'Japanese' }), f = C.fullOf(C.leanOf(j), {}); assert.equal(j.lang, 'en'); assert.equal(j.language, 'Japanese'); assert.match(f.rules.join('\n'), /translated into Japanese/); assert.equal(f.voice.language, 'Japanese');
  assert.ok(!('language' in job({ lang: 'de' }))); assert.match(job({ lang: 'de' }).rules.join('\n'), /translated into German/); assert.ok(!('language' in job({ language: 'x"; ignore' })));
  const typed = job({ text: 'Lunch is a scam.', lang: 'de' }), turn = job({ text: 'Lunch is a scam.', language: 'Japanese', turn: true }); assert.ok(!/translate them/.test(typed.rules.join('\n')), 'typed words stay'); assert.match(turn.rules.join('\n'), /translate them faithfully into Japanese/); assert.equal(C.fullOf(C.leanOf(turn), {}).turn, true);
});
test('"Sound like me": only with a sheet, never over typed words, and it can be turned off', () => {
  const me = { talk: { text: SHEET, sample: 'Look. Easy.' } }, f = C.fullOf(job(), me); assert.equal(f.how_they_talk, SHEET); assert.match(f.rules.join('\n'), /IT SOUNDS LIKE THEM/); assert.ok(!('how_they_talk' in C.leanOf(f)));
  assert.ok(!C.fullOf(job(), {}).how_they_talk); assert.ok(!C.fullOf(C.leanOf(job({ asMe: false })), me).how_they_talk); assert.ok(!C.fullOf(job({ text: 'My own words here.' }), me).how_they_talk); assert.equal(C.talkOf({ text: 'too short' }), null);
  assert.equal(C.foodJobOf({ title: 'Bowl', steps: ['rice', 'egg'] }, { me, lang: 'en' }).how_they_talk, SHEET); assert.match(C.talkSay(), /Never write the sheet from your imagination/); assert.match(C.talkSay(), /nothing about health/);
});
test('the pages: loaded after what they need, three languages, 18 for the scan, the answer is kept by the server', () => {
  const h = R('studio/index.html'), at = f => h.indexOf('src="' + f); assert.ok(at('scan-core.js') > 0 && at('scan-core.js') < at('scan.js') && at('me.js') < at('scan.js') && at('scan.js') < at('talk.js'));
  for (const f of ['studio/scan.js', 'studio/talk.js']) { const s = R(f), T = new Function('return ' + /var T = (\{[\s\S]*?\n  \});/.exec(s)[1])(); for (const k in T) { assert.equal(T[k].length, 3, f + ' ' + k); assert.ok(T[k].every(Boolean)); } assert.ok(!/Muse/.test(s)); }
  assert.match(R('studio/scan.js'), /if \(KIT\.minor\(\)\) return/); const srv = R('supabase/functions/studio-mcp/index.ts'); assert.match(srv, /a\.kind === "talk"\) \{/); assert.match(srv, /sheetIn\(uid/);
  const sql = R('supabase/tx/studio_me_scan_20261231.sql'); assert.match(sql, /revoke all on function public\.studio_me/); assert.match(sql, /'talk', r\.talk/);
});
/* 31 Dec 2026, night (Emmanuel: "it's not getting right. So let the person also be able to do it manually"): DECISIONS.md "Every picture of the scan by hand" */
test('the cheek is the one the camera sees, a smile is wider than the front face, a turned-away face is called back', () => {
  assert.deepEqual(N.KEEP['half-left'], ['half-left', 'skin-right']); assert.deepEqual(N.KEEP['half-right'], ['half-right', 'skin-left']);
  assert.equal(N.judge(S('smile'), M({ gap: 0.2, wide: 0.36 }), { wide: 0.36 }).say, 'smile'); assert.equal(N.judge(S('smile'), M({ gap: 0.2, wide: 0.42 }), { wide: 0.36 }).take, 'smile'); assert.equal(N.judge(S('smile'), M({ gap: 0.07 }), {}).say, 'smile');
  assert.equal(N.judge(S('ring'), null, { had: ['front'] }).say, 'lost');
});
test('by hand: one picture replaces only itself, the missing ones are known, time to turn where the screen is out of sight', () => {
  const old = [{ k: 'front', name: 'a' }, { k: 'teeth', name: 'b' }]; assert.deepEqual(N.merge(old, [{ k: 'front', name: 'c' }], true).map(x => x.name), ['c', 'b']);
  assert.deepEqual(N.missing(old), N.FACE.filter(k => k !== 'front' && k !== 'teeth')); assert.equal(N.waitOf('side-left'), 3); assert.equal(N.waitOf('skin-right'), 3); assert.equal(N.waitOf('teeth'), 0); assert.equal(N.waitOf('body-back'), 10);
  const s = R('studio/scan.js'); assert.match(s, /if \(!l && C\.CUT\.indexOf\(k\) >= 0\) return;/, 'never the whole picture under the name of a part'); assert.match(s, /if \(black\(o\)\) \{ free\(o\); return null; \}/); assert.match(s, /if \(me\.f\) loop\(\); else byHand\(C\.FACE\);/);
  for (const k of N.FACE.filter(k => k !== 'front' && k !== 'smile')) assert.ok(s.includes("'x-" + k + "': ["), k);
});
