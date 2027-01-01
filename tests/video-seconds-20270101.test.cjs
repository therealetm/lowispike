'use strict';
/* 1 Jan 2027, Emmanuel: "Rewrite the Studio 'What you used' panel so a normal adult understands it in 5 seconds ... Every number must say what it
   buys. If a plan is selected, show THAT plan's numbers only." Before: "Video this week 292 / 45 s", four kinds of video below it unconnected. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), C = require('../studio/connect-core.js'), NOW = Date.now(), at = h => new Date(NOW - h * 36e5).toISOString();
const SQL = R('supabase/tx/studio_seconds_plan_20270101.sql');
const plain = h => h.replace(/<[^>]+>/g, ' ').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
function box(plan, hour, L, jobs, full) {
  const src = R('studio/ai-shelf.js'), a = src.indexOf('  function usedHTML('), b = src.indexOf('  function nowHTML()');
  return new Function('W', 'C', 'USED', 'SKEW', 'esc', src.slice(a, b) + '; return usedHTML;')({ StudioPlan: { known: () => true, get: () => plan, pickHTML: () => '<i>pick</i>' } }, C, { jobs: jobs || [], hour }, 0, x => String(x))((k, o) => C.t(k, L || 'en', Object.assign({ n: C.HELPER.name }, o)), L || 'en', [], full !== false);      /* 1 Jan 2027, late: these words stand on the page behind "Read more"; full === false: the box on the front page */
}
test('only the chosen plan counts: 292 seconds booked with Power are not 292 of 45', () => {
  const used = [{ sec: 250, at: at(40), made: true, pro: true, job: 'a' }, { sec: 42, at: at(30), made: true, pro: true, job: 'b' }, { sec: 15, at: at(20), made: true, pro: false, job: 'c' }];
  const f = C.planOf({ more: false, used }, NOW), p = C.planOf({ more: true, used }, NOW);
  assert.equal(f.used, 15); assert.equal(f.left, 30); assert.deepEqual(f.others, ['a', 'b']); assert.equal(p.used, 292); assert.deepEqual(p.others, ['c']);
  assert.equal(C.planOf({ more: false, used: [{ sec: 12, at: at(3) }] }, NOW).used, 12, 'an answer from before the change still counts');
});
test('Free: how many, what they buy, how many are left, in this order, then the four kinds of video', () => {
  const t = plain(box(C.planOf({ more: false, used: [{ sec: 15, at: at(20), made: true, pro: false, job: 'c' }] }, NOW), null));
  const want = ['Free plan: 45 seconds of AI video per week.', 'That is 3 clips of 15 seconds or one video up to 45 seconds long.', 'Used this week: 15 of 45 seconds. 30 seconds left.', 'What you can make with it',
    'Cooking video (AI voice over your meal) One short cooking video, or the clips for one dish up to 45 seconds in total.', 'Talking video (AI, from your selfie) One talking video up to 45 seconds. The seconds are the length of what you say.', 'Text video (AI, nobody talks) One text video up to 45 seconds.',
    'Dual camera (you film it yourself) Costs no AI seconds. Film as much as you want.', 'Tip: post the same clips again', '3 clips can become a week of posts.'];
  let i = -1; for (const w of want) { const k = t.indexOf(w, i + 1); assert.ok(k > i, w + ' in ' + t); i = k; }
  assert.ok(!/Power|24 hours/.test(t), t);
});
test('Free never says more used than there is, and the full week is said', () => {
  const t = plain(box(C.planOf({ more: false, used: [{ sec: 60, at: at(20), made: true, pro: false }] }, NOW), null)); assert.match(t, /Used this week: 45 of 45 seconds\. 0 seconds left\./);
});
test('Power: no invented seconds; clips in one job, clips an hour, and the last 24 hours', () => {
  const t = plain(box(C.planOf({ more: true, used: [{ sec: 292, at: at(5), made: true, pro: true }] }, NOW), null));
  /* 1 Jan 2027, evening: the box says what was measured and that nobody publishes it (before: "no fixed seconds limit shown") */
  assert.match(t, new RegExp(C.HELPER.name + ' does not publish its limits\\. This is what we measured: up to ' + C.GEN + ' clips in one job and about ' + C.HOUR + ' clips per hour\\.')); assert.match(t, /More than 40 clips have gone through in one week\./);
  assert.ok(!/292|45 seconds|Used this week/.test(t), t); assert.match(t, /24/);
});
test('German and Spanish say the same', () => {
  const p = C.planOf({ more: false, used: [] }, NOW), de = plain(box(p, null, 'de')), es = plain(box(p, null, 'es'));
  for (const w of ['Kostenlos: 45 Sekunden KI-Video pro Woche.', 'Das sind 3 Clips à 15 Sekunden oder ein Video bis 45 Sekunden.', 'Diese Woche genutzt: 0 von 45 Sekunden. Noch 45 Sekunden übrig.', 'Kostet keine KI-Sekunden. Filme so viel du willst.', 'aus 3 Clips wird eine Woche Posts.']) assert.ok(de.toLowerCase().includes(w.toLowerCase()), w + ' in ' + de);
  for (const w of ['Usados esta semana: 0 de 45 segundos. Quedan 45 segundos.', 'No gasta segundos de IA.']) assert.ok(es.includes(w), w);
});
test('the server writes the plan down when a video is booked, and measures the free week against free seconds only', () => {
  assert.match(SQL, /before insert on public\.studio_video_seconds for each row execute function public\.studio_video_pro\(\)/); assert.match(SQL, /v\.pro is not true and v\.at > now\(\)/);
  assert.match(SQL, /where v\.pro is null;/, 'sorted once'); assert.match(SQL, /revoke all on function public\.studio_video_pro\(\)[^;]* from public, anon, authenticated;/);
  assert.match(R('tools/e2e/studio-world.mjs'), /'studio_seconds_plan_20270101\.sql', 'studio_job_edit_20270101\.sql'(?:, 'studio_[a-z_]+20270101\.sql')*\];/); /* 1 Jan 2027, later: the Edit file comes after it */
});
