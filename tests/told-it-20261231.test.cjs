'use strict';
/* 31 Dec 2026, 13:38, Emmanuel: "I clearly approved ... approved should have sent the app a notification at least, with minutes and a progress bar
   everywhere." And: "We shouldn't confuse both [Pro and free], and it should be easily selected ... even in the main page." */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), C = require('../studio/connect-core.js');
const NOW = Date.now(), ago = m => new Date(NOW - m * 60e3).toISOString(), job = o => Object.assign({ state: 'approved', approved_at: ago(30), payload: { flow: 'preview_first' }, reports: {} }, o), bar = (o) => C.barOf(job(o), NOW), step = o => C.stepOf(job(o), NOW).k;
const open = m => ({ official_started_at: ago(m), progress: { stage: 'picked_up', at: ago(m), by: 'open' } });
test('after the tap nothing asks to tell it again: a clock, a bar, and when it usually is here', () => {
  assert.equal(step({}), 'tell'); const b = bar({ reports: { sent: ago(3) } }); assert.equal(b.told, true); assert.equal(b.on, true); assert.equal(b.sec, 180); assert.ok(b.pct > 0 && b.pct <= 30); assert.equal(step({ reports: { sent: ago(3) } }), 'make');
  const n = C.newsOf(b, 'en', NOW); assert.equal(n.head, 'You told Muse'); assert.match(n.sub, /^At \d\d:\d\d\. Usually here around \d\d:\d\d\.$/); assert.equal(C.stepOf({ state: 'queued', created_at: ago(9), reports: { sent: ago(2) } }, NOW).k, 'make', 'a new video too');
});
test('the bug of 13:38: it looked while it waited for the OK, and was opened again after the message', () => {
  assert.equal(step(open(25)), 'tell', 'an old look alone is no start'); assert.equal(bar(Object.assign(open(25), { reports: { sent: ago(1) } })).told, true); assert.equal(bar(open(1)).on, true);
  const q = R('supabase/tx/studio_job_sent_20261231.sql'); assert.match(q, /again and told > r\.official_started_at/); assert.match(q, /revoke all on function public\.studio_job_sent[^;]*from public, anon, authenticated/);
});
test('a real word wins, a tap from before the OK does not count, and silence does not move', () => {
  const w = bar({ official_started_at: ago(2), progress: { stage: 'video', at: ago(1), by: 'say', done: 1, of: 3 }, reports: { sent: ago(5) } }); assert.ok(!w.told); assert.equal(w.stage, 'video'); assert.equal(step({ reports: { sent: ago(40) } }), 'tell');
  const s = bar({ reports: { sent: ago(12) } }); assert.equal(s.silent, true); assert.equal(C.headOf(s), 'pgNews'); assert.equal(step({ approved_at: ago(200), reports: { sent: ago(100) } }), 'tell', 'later the button is back');
});
test('the message to the assistant opens the link first; the phone is told once per OK, never for "always"', () => {
  assert.match(C.goSay('en', 'U'), /open this link first/); assert.match(C.goSay('de', 'U'), /öffne zuerst diesen Link/); assert.match(C.goSay('es', 'U'), /Abre primero este enlace/);
  const F = R('supabase/functions/studio-mcp/index.ts'); assert.equal((F.match(/await begun\(uid, /g) || []).length, 4); assert.match(F, /phase: "begun"/); assert.match(R('supabase/tx/studio_job_sent_20261231.sql'), /approved_by is distinct from 'always'/);
});
test('Free or Pro: two buttons on the front page and on the page behind it, and each has only its own numbers', () => {
  const P = R('studio/plan.js'), A = R('studio/ai-shelf.js'); assert.match(P, /role="radiogroup"/); assert.match(P, /'<section class="ho-al wk-top cs-used"><h2>' \+ esc\(t\('usT'\)\) \+ '<\/h2>' \+ pickHTML\(\)/); /* 1 Jan 2027: under its headline */ assert.match(A, /P\.pickHTML \? P\.pickHTML\(\)/);
  assert.match(A, /pro \? w\('usHn', \{d: h\.n, a: h\.max\}\) : String\(/, 'about ten an hour was measured with the paid plan: free shows the clips only'); /* 1 Jan 2027: what each plan shows is tests/video-seconds-20270101.test.cjs */ assert.match(P, /if \(!p\.more\) o \+= '<section class="ho-al wk-how">/); assert.doesNotMatch(P, /lmSw/, 'no second switch');
});
test('every new word in three languages', () => { for (const k of ['st_told', 'toldAt', 'toldSince', 'toldNo', 'ntBeg', 'ntBegB', 'plQ', 'vsP', 'plFineP', 'usHowF']) { assert.equal(new Set(C.TX[k]).size, 3, k); for (const x of C.TX[k]) assert.ok(x); } });
