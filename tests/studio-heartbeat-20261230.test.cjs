'use strict';
/* 30 Dec 2026 (night, Emmanuel: "can't we just have Muse ping our app as it's working on things so that the app will always
   know what's going on?"): the heartbeat rule. A Muse working a Studio job pings its progress at every step change and at
   least every 2 minutes (FILM.tell); the app shows the last step and when the last word came ("working: generating video,
   last word 2 min ago"), and only calls it stopped when no word has arrived AND the work the last word announced (its
   minutes left) is over too. The rule stands in the job instructions themselves, in every status answer while the job runs,
   and in every progress answer, so any Muse that picks a job up sees it. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), R = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const C = require('../studio/connect-core.js');
const T0 = Date.parse('2026-12-30T12:00:00Z'), iso = (ms) => new Date(ms).toISOString();
const job = (at, extra) => Object.assign({ id: '11111111-1111-4111-8111-111111111111', state: 'working', kind: 'food_video', created_at: iso(T0), started_at: iso(T0), payload: {}, progress: { stage: 'video', at: iso(at), left: 0, done: 2, of: 5 } }, extra || {});

test('a ping resets the stopped timer: fresh word, not stopped, and its age is shown', () => {
  const b = C.barOf(job(T0 + 9 * 60000), T0 + 10 * 60000);
  assert.strictEqual(b.on, true); assert.strictEqual(b.stopped, false); assert.strictEqual(b.stage, 'video');
  assert.strictEqual(b.since, 60, 'one minute since the last word');
  const b2 = C.barOf(job(T0 + 10 * 60000), T0 + 12 * 60000);
  assert.strictEqual(b2.since, 120); assert.strictEqual(b2.stopped, false);
});

test('silence past ten minutes with nothing announced: stopped', () => {
  const b = C.barOf(job(T0), T0 + 11 * 60000);
  assert.strictEqual(b.stopped, true); assert.ok(b.quiet >= 600);
});

test('work the last word announced holds the stopped line back until it is over', () => {
  /* the last word at T0 said 15 minutes left: at +11 minutes the app still shows working, not stopped */
  const j = job(T0); j.progress.left = 900;
  const b = C.barOf(j, T0 + 11 * 60000);
  assert.strictEqual(b.stopped, false, 'the announced work is still running');
  assert.strictEqual(b.since, 660, 'but the age of the last word is still shown');
  /* past the announced minutes plus two minutes of grace: stopped */
  const b2 = C.barOf(j, T0 + 18 * 60000);
  assert.strictEqual(b2.stopped, true);
});

test('it said stuck itself: stopped at once, with its sentence', () => {
  const j = job(T0 + 60000); j.progress.stage = 'stuck'; j.progress.was = 'video'; j.progress.why = 'The video is private.';
  const b = C.barOf(j, T0 + 2 * 60000);
  assert.strictEqual(b.stopped, true); assert.strictEqual(b.why, 'The video is private.'); assert.strictEqual(b.stage, 'video');
});

test('the card and the short line show the live step and when the last word came', () => {
  for (const L of ['en', 'de', 'es']) assert.match(C.t('pgAgo', L, { t: '2 min' }), /2 min/, L);
  assert.strictEqual(C.t('pgAgo', 'en', { t: '2 min' }), 'last word 2 min ago');
  const shelf = R('studio/ai-shelf.js'), hand = R('studio/handoff.js');
  /* 31 Dec 2026: the words come from one place, connect-core.js newsOf. Before: each file wrote its own. */
  const b = since => ({ on: true, stage: 'video', phase: 'official', of: 0, done: 0, since, back: 0, last: 0 });
  assert.match(C.newsOf(b(120), 'en').sub, /last word 2 min ago/, 'the card appends the age of the last word');
  assert.strictEqual(C.newsOf(b(30), 'en').sub, '', 'only from a minute on, not for a word that just came');
  assert.match(shelf, /newsOf/); assert.match(hand, /newsOf/, 'the short line in other rooms does the same');
});

test('the heartbeat rule stands in the job protocol a Muse is handed', () => {
  assert.strictEqual(C.FILM.tell, 2, 'a ping at least every 2 minutes of active work');
  const src = R('studio/connect-core.js');
  assert.match(src, /NEVER GO SILENT: tell the progress at every step and again at least every/);
  assert.match(src, /at least every ' \+ FILM\.tell \+ ' minutes/, 'the go-link instructions name the interval');
  /* every status answer while the job runs carries the progress address and the rule */
  const doc = C.statusDoc('https://x.test/fn/studio-mcp', 'tok', job(T0 + 9 * 60000), [], T0 + 10 * 60000);
  assert.match(doc.tell_progress, /\/progress\?job=/);
  assert.match(doc.heartbeat, /NEVER GO SILENT/);
  assert.strictEqual(doc.working.stage, 'video'); assert.strictEqual(doc.working.last_word_seconds_ago, 60);
  assert.strictEqual(doc.working.next_ping_within_minutes, 2);
  /* and every progress answer reminds it to ping again */
  assert.match(src, /heartbeat: 'Ping again at every step change/);
  assert.match(R('supabase/functions/studio-mcp/index.ts'), /heartbeat: "Ping again at every step change/);
});
