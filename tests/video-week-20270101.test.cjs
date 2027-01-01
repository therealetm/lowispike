'use strict';
/* 1 Jan 2027 (evening), Emmanuel's measured report: the assistant's video tool refused with "Your video limit for the last 7 days has been reached"
   (video_daily_budget_exhausted). "The app must never present an unmeasured number as a fact ... Never start a job silently into a known wall ...
   No spinner, no fake progress, no invented countdown." DECISIONS.md "The week has a limit too". */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), C = require('../studio/connect-core.js'), { world, withWorld, sendStills, CHECKED, mp4 } = require('./studio-world.cjs'), NOW = Date.now(), H = 36e5, iso = h => new Date(NOW + h * H).toISOString(), LANGS = ['en', 'de', 'es'];
const SQL = R('supabase/tx/studio_week_20270101.sql'), clips = (l, pro) => l.map(([h, sec]) => ({ at: iso(-h), sec, pro })), USED = [[1 / 6, 10], [.5, 12], [30, 8], [167, 15], [169, 20]];
const plain = h => h.replace(/<[^>]+>/g, ' ').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
function shelf(plan, hour, L) { const src = R('studio/ai-shelf.js'), a = src.indexOf('  function usedHTML('), b = src.indexOf('  function nowHTML()');
  return plain(new Function('W', 'C', 'USED', 'SKEW', 'esc', src.slice(a, b) + '; return usedHTML;')({ StudioPlan: { known: () => true, get: () => plan, pickHTML: () => '' } }, C, { jobs: [], hour: hour || null }, 0, x => String(x))((k, o) => C.t(k, L || 'en', Object.assign({ n: C.HELPER.name }, o)), L || 'en', [], true)); }      /* 1 Jan 2027, late: the page behind "Read more" */
function card(plan, sec, hour) { const src = R('studio/plan.js'), a = src.indexOf('  function hour()'), b = src.indexOf('  D.addEventListener(');
  return new Function('W', 'C', 'P0', 'esc', 'L', `var asked = 1, X = {}; function now() { return Date.now(); } function t(k, o) { o = o || {}; o.n = C.HELPER.name; return C.t(k, L, o); } function lead(s) { return s; } function get() { return P0; } function known() { return true; } function load() {} function day() { return ''; } function barHTML() { return ''; }` + src.slice(a, b) + '; return {card: cardHTML, line: lineHTML};')({ StudioShelf: { hour: () => hour || null } }, C, plan, x => String(x), 'en'); }

/* 1 Jan 2027, night: out, how many were reported from other chats */
test('the last seven days: every clip that arrived on the chosen plan, one more with each one', () => {
  const p = C.planOf({ more: true, used: [], clips: clips(USED, true).concat(clips([[2, 99]], false)) }, NOW); assert.deepEqual(p.seven, { out: 0, n: 4, sec: 45 });
  const q = C.planOf({ more: true, used: [], clips: clips(USED.concat([[0, 9]]), true) }, NOW); assert.deepEqual(q.seven, { out: 0, n: 5, sec: 54 }); assert.equal(C.usedOf([], null, NOW, q.clips).hour.n, C.usedOf([], null, NOW, p.clips).hour.n + 1);
  assert.equal(C.planOf({ more: true, used: [] }, NOW).seven, null, 'an older server: nothing is claimed'); assert.deepEqual(C.planOf({ more: false, used: [], clips: clips(USED, true) }, NOW).seven, { out: 0, n: 0, sec: 0 }, 'Free does not see the clips of Power');
});
test('before anything starts: 0 of about 10 this hour and the seven days; the size of the week is never named', () => {
  for (const l of LANGS) { const t = shelf(C.planOf({ more: true, used: [], clips: [] }, NOW), null, l); assert.ok(t.includes(C.t('usHn', l, { d: 0, a: 10 })), t); assert.ok(t.includes(C.t('wkH', l)) && t.includes(C.t('wkN', l, { c: 0, s: 0 })) && t.includes(C.t('wkP', l, { n: C.HELPER.name })), t); assert.ok(!/45/.test(t), t); }
  const f = shelf(C.planOf({ more: false, used: [], clips: clips([[1, 15]], false) }, NOW)); assert.match(f, /Clips: 1/); assert.match(f, /The 45 seconds are our own estimate/); assert.ok(!/about 10|weekly video limit|more than 40/i.test(f), f);
});
test('the week is refused: a pause with the earliest moment, no stop, no bar that moves, and the button only after it', () => {
  const j = p => ({ state: 'approved', created_at: iso(-5), approved_at: iso(-3), official_started_at: iso(-3), reports: {}, progress: { stage: 'stuck', was: 'video', by: 'say', at: iso(-2), why: 'video_daily_budget_exhausted', done: 3, of: 8, ...p } });
  let b = C.barOf(j({ until: iso(40) }), NOW); assert.deepEqual([b.wait, b.cap, b.stopped, b.silent, C.headOf(b)], [true, 'week', false, false, 'gnWT']); assert.equal(b.back * 1000, Date.parse(iso(40)));
  assert.match(C.newsOf(b, 'en', NOW).sub, /^3 of 8[^·]* · Room again at the earliest /); b = C.barOf(j({ until: '' }), NOW); assert.equal(b.wait, true); assert.equal(b.back, 0); assert.match(C.newsOf(b, 'en', NOW).sub, /when there is room again$/);
  assert.equal(C.barOf(j({ until: iso(-1.5) }), NOW).stopped, true, 'the moment is over and nobody came: the button is back'); assert.equal(C.barOf(j({ over: true }), NOW).stopped, true, 'clips go through again');
  assert.equal(C.barOf(j({ why: 'video_hourly_limit_exceeded', at: iso(-.2) }), NOW).cap, 'hour');
});
test('before the yes: what fits into this hour, when it goes on, and a full week; only for Power', () => {
  const p = C.planOf({ more: true, used: [], clips: clips(Array.from({ length: 7 }, (_, i) => [.1 + i * .05, 5]), true) }, NOW), h = C.usedOf([], null, NOW, p.clips).hour, x = { need: 40, all: 40, loop: 0, clips: 8, parts: 8, plan: [5], can: '' };
  assert.deepEqual(C.aheadOf(3, h, NOW), null); assert.equal(C.aheadOf(8, h, NOW).fit, 3); assert.equal(C.aheadOf(8, { wait: true, back: 5 }, NOW).now, true); assert.equal(C.aheadOf(0, h, NOW), null);
  const t = plain(card(p, x, h).card({ sec: x }).html || card(p, x, h).card({ sec: x })); assert.match(t, /7 of about 10 clips are used this hour\. After 3 more it takes a break/); assert.match(t, /in 2 rounds of up to 6 clips/);
  assert.match(plain(card(p, x, h).line(20)), /In the last 7 days you used 35 s\. This hour: 7 of about 10 clips\./);
  const full = C.planOf({ more: true, used: [], clips: [], week: { at: iso(-1), back: iso(20) } }, NOW); assert.match(plain(card(full, x, h).line(20)), /Your weekly video limit is reached\. Room again at the earliest/); assert.match(shelf(full), /Weekly video limit reached\. Room again at the earliest/);
  assert.equal(C.planOf({ more: true, used: [], week: { at: iso(-60), back: iso(-1) } }, NOW).full, null, 'never longer than the earliest moment');
  const free = C.planOf({ more: false, used: [], clips: [] }, NOW); assert.ok(!/about 10/.test(plain(card(free, { ...x, need: 20, all: 20 }, h).line(20))));
});
test('the assistant says it, the person sees a break, one message goes out, and the answer names the earliest moment', async () => {
  const s = C.weekSay('2027-01-05T10:00:00Z'); assert.equal(s.room_at, '2027-01-05T10:00:00Z'); assert.match(s.next, /at the earliest/); assert.match(C.weekSay().next, /Nobody knows/); assert.equal(C.weekSay().room_at, undefined);
  const src = R('supabase/functions/studio-mcp/index.ts'); assert.match(src, /cap === "week" && r \? await call\("studio_week_cap"/); assert.match(src, /r\?\.tell === true && cap === "week"/); assert.match(src, /\.\.\.CC\.weekSay\(r\.room\)/); assert.match(src, /c\.ok !== true\) await call\("studio_clip_seen"/, 'a part that did not fit was made all the same');
  assert.match(R('studio/connect-core.js'), /'THE WEEK: 7 days have a limit too/);
  const db = world(), enc = encodeURIComponent, WEB = 'https://cdn.lena-kocht.example', plan = { more: true, used: [], clips: [], week: null }, base = db.fetch;
  db.fetch = (i, o) => String(typeof i === 'string' ? i : i.url).includes('rpc/studio_video_plan') ? Promise.resolve(new Response(JSON.stringify({ ...plan, week: db.week ? { at: db.week.at, back: db.week.back } : null }), { status: 200, headers: { 'content-type': 'application/json' } })) : base(i, o);
  await withWorld(db, async ({ app, get }) => {
    const job = (await app('session.lena.x', { action: 'job_create', kind: 'food_video', title: 'Tomato rice bowl', steps: ['Rice', 'Tomatoes'], bite: false, photo: false })).j.id, P = (await app('session.lena.x', { action: 'pass_open', job })).j.url, n = C.fullOf(db.jobs[0].payload, null).shots.length;
    await get(P); await sendStills(db, get, P, job, n); db.web['/final.mp4'] = [mp4({}), 'video/mp4']; await get(P + '/done?job=' + job + '&kind=preview' + CHECKED + '&video_url=' + enc(WEB + '/final.mp4')); await app('session.lena.x', { action: 'job_approve', id: job, loop: 0 });
    const r = await get(P + '/progress?job=' + job + '&stage=stuck&why=video_daily_budget_exhausted&done=2&of=' + n); assert.equal(r.status, 200); assert.equal(r.j.room_at, db.week.back); assert.match(r.j.next, /Do not try before/);
    let me = (await app('session.lena.x', { action: 'jobs_pull' })).j.jobs[0], b = C.barOf(me, Date.now()); assert.deepEqual([b.wait, b.cap], [true, 'week']); assert.equal(Math.abs(b.back * 1000 - Date.parse(db.week.back)) < 2, true);
    db.week = null; me = (await app('session.lena.x', { action: 'jobs_pull' })).j.jobs[0]; assert.equal(C.barOf(me, Date.now()).wait, false, 'room is there again: no pause is claimed');
  });
});
test('a round is a real bar: at most six clips in one request, and only clips that are here move it', () => {
  const src = R('studio/handoff.js'), a = src.indexOf('  function roundHTML('), f = new Function('C', 'esc', 't', src.slice(a, src.indexOf('  function capHTML(')) + '; return roundHTML;')(C, String, (k, o) => C.t(k, 'en', o)), r = (d, n, ph) => f({ sec: { clips: n }, clips: Array(d).fill({}) }, { phase: ph || 'official' });
  assert.match(plain(r(0, 14)), /Round 1 of 3 0 of 6 clips are here/); assert.match(plain(r(7, 14)), /Round 2 of 3 1 of 6/); assert.match(r(13, 14), /width:50%/); assert.match(plain(r(14, 14)), /Round 3 of 3 2 of 2/); assert.match(plain(r(3, 4)), /Round 1 of 1 3 of 4/); assert.equal(r(1, 4, 'preview'), ''); assert.equal(r(0, 0), '');
});
test('the log: closed to people, one clip once, kept when a video goes, gone with the account; no size of the week anywhere', () => {
  for (const t of ['studio_clip_log', 'studio_ai_week']) assert.match(SQL, new RegExp('alter table public\\.' + t + ' enable row level security')); assert.match(SQL, /revoke all on function public\.studio_clip_seen[^;]*from public, anon, authenticated/); assert.equal((SQL.match(/references auth\.users\(id\) on delete cascade/g) || []).length, 2); assert.doesNotMatch(SQL, /\b43[02]?\b/);
  for (const k of ['wkH', 'wkN', 'wkP', 'wkEst', 'wkFull', 'wkFull0', 'gnWT', 'gnWB', 'gnWN', 'gnWS', 'gnWL', 'gnNtW', 'gnNtWB', 'ahFull', 'ahFull0', 'ahNow', 'ahFit', 'ahPart', 'ahLine', 'rndT', 'rndN']) { assert.equal(new Set(C.TX[k]).size, 3, k); for (const l of LANGS) assert.doesNotMatch(C.t(k, l, { n: 'X', t: '1', c: 1, s: 1, d: 1, a: 1, f: 1, r: 1, m: 1 }), /[{}—!]/, k + l); }
});
