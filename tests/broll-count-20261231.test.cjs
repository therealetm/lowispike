'use strict';
/* 31 Dec 2026, 13:30, Emmanuel: "I should be able to select how many B-rolls I want to have in this video ... it should recommend me how many
   B-rolls based on how many seconds the video is ... and then you can just pick." DECISIONS.md "How many B-rolls". */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), C = require('../studio/remix-core.js'), CC = require('../studio/connect-core.js');
const TEXT = 'The old captain walks through the harbour and buys fresh bread there. '.repeat(10), job = (rolls, o) => CC.talkJobOf(C.talkJob(Object.assign({ text: TEXT, lang: 'en', rolls }, o))), re = j => CC.fullOf(CC.leanOf(j), null), roll = j => j.rules.filter(x => /B-ROLLS/.test(x)).join('\n');
const st = n => Array.from({ length: n }, (_, i) => 'still-' + (i + 1) + '.png'), rep = n => Object.assign({ words: 'one two three four', voice: 'x' }, CC.reportOf({ brolls: Array.from({ length: n }, (_, i) => '0:0' + i + ' The harbour ' + i).join(' | ') }));
test('the number that fits the length: about one in nine seconds, never closer than four, eight at most', () => {
  assert.deepEqual([8, 15, 30, 45, 64, 90].map(CC.rollTip), [1, 2, 3, 5, 7, 8]); assert.deepEqual([8, 15, 30, 64].map(CC.rollMax), [2, 3, 7, 8]); for (let s = 0; s < 120; s++) assert.ok(CC.rollTip(s) >= 1 && CC.rollTip(s) <= CC.rollMax(s));
});
test('the chosen number reaches the assistant, with where and how long, also without a video to go by, and an open job keeps it', () => {
  const j = job(4), f = re(j); assert.equal(j.broll_n, 4); assert.match(roll(j), /EXACTLY 4, your person chose the number: still-2\.png to still-5\.png/); assert.equal(f.broll_plan.count, 4); assert.ok(!('broll_plan' in CC.leanOf(j)), 'worked out anew each time'); assert.match(f.broll_plan.how.join(' '), /2 to 4 seconds each/); assert.match(f.rules[0], /except in a B-roll/);
  assert.equal(CC.rollN(f), 4); assert.equal(CC.rollN(job(8, { text: TEXT.slice(0, 140) })) <= 3, true, 'a short text takes no eight');
});
test('none is none: no picture is asked for, and nothing else is changed for a job nobody chose for', () => {
  const j = job(0), f = re(j); assert.match(roll(j), /^NO B-ROLLS/); assert.equal(CC.rollN(f), 0); assert.ok(!f.broll_plan && !f.broll_mode); assert.ok(!CC.checksOf(f, null).some(x => x.key === 'broll')); const old = CC.talkJobOf(C.talkJob({ text: TEXT, lang: 'en' })); assert.ok(!('broll_n' in old) && !roll(old));
  for (const o of [{ make: 'photo' }, { format: 'text' }]) assert.ok(!('broll_n' in job(4, o)));
});
test('a preview comes in only with that many pictures and that many named', () => {
  const f = re(job(3)), keys = CC.checksOf(f, null).map(x => x.key), g = (n, m) => CC.gateOf(f, null, st(n), keys, 'preview', rep(m)); assert.ok(keys.includes('broll') && keys.includes('no_magic_props')); assert.ok(keys.length <= 12);
  assert.equal(g(4, 3), null); assert.equal(g(3, 3).needs, 4); assert.match(g(4, 2).say, /each of the 3 B-rolls/); assert.equal(rep(8).brolls.length, 8);
});
test('another number later: only with the number, and the assistant hears what stays', () => {
  const p = CC.leanOf(job(5)), j = { payload: p, state: 'preview_ready', reports: {} }, ch = CC.changeFrom({ why: ['broll'], rolls: 2 }, j); assert.deepEqual(ch, { why: ['broll'], note: '', rolls: 2 });
  for (const b of [{ why: ['broll'] }, { why: ['broll'], rolls: 9 }, { why: ['broll'], rolls: '2' }]) assert.equal(CC.changeFrom(b, j), null);
  const say = n => CC.againOf({ state: 'queued', payload: Object.assign({}, p, { broll_n: n }), reports: { change: { why: ['broll'], n: 1 } } }).what.join(' '); assert.match(say(2), /CUT ANEW: 2 of them now/); assert.match(say(0), /NO B-ROLLS ANY MORE/);
  const q = R('supabase/tx/studio_broll_n_20261231.sql'); assert.match(q, /jsonb_build_object\('broll_n', ro\)/); assert.match(q, /<= ro \+ 1/); assert.match(q, /revoke all on function public\.studio_job_again/);
});
test('the page: the number that fits is chosen from the start, a tap changes it, the same question under "Change something"', () => {
  const rx = R('studio/remix.js'), h = R('studio/handoff.js'); assert.match(rx, /: X\.rollTip\(sec\)/); assert.match(rx, /if \(k === 'rolls'\)/); assert.match(h, /\['rolls', 'chRoll'\]/); assert.match(h, /why: \['broll'\], rolls: r\.n/); assert.match(R('supabase/functions/studio-mcp/index.ts'), /rolls: true/);
  for (const k of ['chRoll', 'roQ', 'roNone', 'roTip', 'roNow', 'roNote', 'roKeep']) { assert.equal(new Set(CC.TX[k]).size, 3, k); assert.doesNotMatch(CC.TX[k].join(''), /\{n\}/, 'n is the name of the helper there'); } for (const k of ['rlN', 'rlNone', 'rlTip', 'rlSay']) assert.equal(new Set(['en', 'de', 'es'].map(l => C.t(k, l))).size, 3, k);
});
