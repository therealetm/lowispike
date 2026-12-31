'use strict';
/* 31 Dec 2026 (late), Emmanuel's bug report: during the break of an hour the page showed a spinner, a clock that counted up and "It takes a
   little longer than usual", under "Step 3 of 4: Tell him yes". DECISIONS.md "Silence looks like silence". */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), CC = require('../studio/connect-core.js'), HO = R('studio/handoff.js'), SH = R('studio/ai-shelf.js');
const T0 = Date.parse('2026-12-31T11:46:00Z'), M = 60000, iso = ms => new Date(ms).toISOString(), LANGS = ['en', 'de', 'es'];
const job = (progress, x) => ({ id: 'j', state: 'approved', created_at: iso(T0 - 60 * M), approved_at: iso(T0 - 28 * M), official_started_at: iso(T0 - 28 * M), progress: { by: 'say', at: iso(T0), ...progress }, reports: {}, ...x });
const cap = { stage: 'stuck', was: 'video', why: 'video_hourly_limit_exceeded', done: 10, of: 14 };
const part = (name, next) => HO.slice(HO.indexOf('function ' + name), HO.indexOf('function ' + next));

test('a break with its time: the time it goes on is the one that was said, else a good hour, and none when the sentence names one', () => {
  let b = CC.barOf(job({ ...cap, left: 66 * 60 }), T0 + 30 * M); assert.deepEqual([b.wait, b.stopped, b.silent, b.done, b.of], [true, false, false, 10, 14]); assert.equal(b.back * 1000, T0 + 66 * M); assert.equal(CC.headOf(b), 'gnHT');
  assert.equal(CC.barOf(job({ ...cap, left: 66 * 60 }), T0 + 77 * M).stopped, true, 'ten minutes past its own time and no word');
  assert.equal(CC.barOf(job({ ...cap, left: 110 * 60 }), T0 + 100 * M).wait, true, 'a longer break it announced is still a break');
  b = CC.barOf(job(cap), T0 + 30 * M); assert.equal(b.back * 1000, T0 + 65 * M);
  assert.equal(CC.barOf(job({ ...cap, why: 'Hourly limit, a break until about 12:52.' }), T0 + 30 * M).back, 0, 'never two different times');
});
test('silence: ten minutes without a word and nothing on the page moves; the last word is shown with its time', () => {
  let b = CC.barOf(job({ stage: 'video', left: 1800 }), T0 + 11 * M); assert.deepEqual([b.silent, b.stopped], [true, false]); assert.equal(CC.headOf(b), 'pgNews');
  b = CC.barOf(job({ stage: 'video', left: 1800 }), T0 + 9 * M); assert.equal(b.silent, false); assert.equal(CC.headOf(b), 'st_video');
  b = CC.barOf(job({ stage: 'video' }), T0 + 12 * M); assert.deepEqual([b.stopped, CC.headOf(b)], [true, 'pgNews'], 'nobody said it stopped: there is no news'); assert.equal(b.last * 1000, T0);
  const mk = part('makeHTML', 'againHTML'); assert.match(mk, /b\.silent \? '<div class="ho-quiet ho-stop" role="status">' \+ lastLine\(b\)/); assert.match(part('stepsHTML', 'aboutOf'), /b\.silent \? '<b class="ho-still"><\/b>' : SPIN/); assert.match(part('capHTML', 'makeHTML'), /lastLine\(b\)/); assert.doesNotMatch(part('capHTML', 'makeHTML'), /SPIN|barHTML|hoClock/);
  assert.match(SH, /stop = !!\(b && b\.on && \(b\.stopped \|\| b\.wait \|\| b\.silent\)\)/, 'the tile has no bar then');
});
test('a counted step does not move the bar by time, and "longer" names the step and never stands beside a known break', () => {
  const at = m => CC.barOf(job({ stage: 'video', done: 6, of: 14 }), T0 + m * M).pct; assert.equal(at(1), at(8));
  for (const l of LANGS) assert.match(CC.t('pgLate', l, { w: 'XY' }), /XY/); assert.match(part('aboutOf', 'barHTML'), /x\.moves > C\.HOUR \|\| j && j\.reports && j\.reports\.caps\) \? ''/); assert.match(part('aboutOf', 'barHTML'), /t\(b\.told \? 'toldSince' : 'pgSince'\)/, 'the time is named'); /* 31 Dec 2026, 13:38: since the message, or since the start */
});
test('the line of the four steps says what is going on, not a fixed name', () => {
  assert.match(part('pathHTML', 'lead('), /b && b\.on \? t\(C\.headOf\(b\)/); assert.match(SH, /b \? w\(C\.headOf\(b\), \{m: C\.GEN\}\) : w\('pa' \+ s\.n\)/);
  for (const k of ['pgNews', 'pgLast', 'pgTill', 'pgSince', 'gnHB', 'gnHT']) { assert.equal(new Set(CC.TX[k]).size, 3, k); for (const l of LANGS) assert.doesNotMatch(CC.t(k, l, { n: 'X', t: '12:52', w: 'x' }), /[{}]/, k); }
  assert.match(CC.hmOf(T0 / 1000, 'en', T0), /^\d\d:\d\d$/); assert.ok(CC.hmOf(T0 / 1000, 'de', T0 + 3 * 86400000).length > 6, 'an older word has its day');
});
test('the database keeps when it goes on, and a clip sent during the break does not end the break', () => {
  const sql = R('supabase/tx/studio_job_break_20261231.sql'); assert.match(sql, /'left', case when p_left between 1 and 7200/); assert.match(sql, /and held then j\.progress \|\| jsonb_build_object\('done', n\)/); assert.equal((sql.match(/revoke all on function/g) || []).length, 2); assert.doesNotMatch(sql, /grant execute[^;]*(anon|authenticated)/);
  assert.match(R('studio/connect-core.js'), /left_minutes=<until you go on>/);
});
