/* 30 Dec 2026. The owner: "Muse limits + the maths must be clear everywhere, so nobody has to ask me ... Before any generation, show the
   cost in seconds and the estimate left ... Track used seconds per user in the app, warn before, block or require explicit confirm when it
   would overuse, and offer the maths-friendly alternative (15s loop) in one tap ... Same numbers everywhere, no contradictions."
   studio/connect-core.js PLAN and the sums, studio/plan.js, studio/handoff.js, supabase/tx/studio_video_seconds_20261230.sql. */
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const C = require('../studio/connect-core.js'), P = C.PLAN, TX = C.TX, K = require('../studio/tour-words.js');
const CORE = R('studio/connect-core.js'), PLANJS = R('studio/plan.js'), HO = R('studio/handoff.js'), FN = R('supabase/functions/studio-mcp/index.ts'), SQL = R('supabase/tx/studio_video_seconds_20261230.sql');
const T0 = Date.parse('2026-12-30T12:00:00Z'), ago = d => new Date(T0 - d * 864e5).toISOString(), week = (...l) => C.planOf({ used: l.map((s, i) => ({ sec: s, at: ago(l.length - i) })) }, T0);
const food = (more = {}, film = 41) => ({ id: 'f', state: 'preview_ready', payload: { workflow: 'viral-words-over-food', flow: 'preview_first', ...more }, reports: { preview: { film } } });
const talk = (sec, more = {}) => ({ id: 't', state: 'preview_ready', payload: { workflow: 'talk-like-this', flow: 'preview_first', seconds: sec, say: 'typed', text: 'x', ...more }, reports: { preview: { film: sec } } });

test('the plan is one list of numbers and they add up', () => {
  assert.deepStrictEqual([P.loops, P.sec, P.week, P.cuts, P.postDays, P.posts, P.hours, P.days], [3, 15, 45, 3, 6, 18, 48, 7]);
  assert.strictEqual(P.loops * P.sec, P.week); assert.strictEqual(P.cuts * P.postDays, P.posts);
  assert.match(SQL, new RegExp('function public\\.studio_video_week\\(\\)[^$]*\\$f\\$ select ' + P.week + ' \\$f\\$'), 'the one number the database holds too'); assert.ok(SQL.includes("interval '" + P.days + " days'"));
  assert.strictEqual((CORE.match(/\bPLAN = \{/g) || []).length, 1); assert.ok(!/\b45\b|\b18\b/.test(PLANJS.replace(/\/\*[\s\S]*?\*\//g, '').replace(/d="[^"]*"/g, '')), 'the page has no number of its own');
});

test('the same numbers in every place and every language', () => {
  const nums = (k, i) => (TX[k][i].match(/\d+/g) || []).join(' ');
  for (const k in TX) if (/^(lm|ch)[A-Z0-9]/.test(k)) { assert.strictEqual(TX[k].length, 3, k); assert.ok(!/\{(w|p|c3|d6|q|h|d7)\}/.test(TX[k].join()), k + ': a number was not filled in'); if (k !== 'lmTokT') assert.ok(nums(k, 0) === nums(k, 1) && nums(k, 1) === nums(k, 2) || k === 'lm3s', k + ': ' + [0, 1, 2].map(i => nums(k, i)).join(' | ')); }
  for (const k of ['lm1', 'lmJoin', 'lmSend0', 'lmOver', 'lmBig']) for (const s of TX[k]) { assert.ok(s.includes(P.loops + ' × ' + P.sec + ' s'), k + ': ' + s); assert.ok(s.includes(P.week + ' s'), k + ': ' + s); }
  for (const s of TX.lm3) assert.ok(s.includes(String(P.posts)) && s.includes(String(P.postDays)), s);
  const card = id => K.STEPS.find(s => s.id === id).s;
  /* 31 Dec 2026: the tour has no numbers any more, it points at the page that has them. Before: two cards full of them. */
  for (const s of K.STEPS) for (const x of s.s) assert.ok(!/\d/.test(x), s.id + ': ' + x); card('more').forEach((s, i) => assert.match(s, [/video time you have left this week/, /Videozeit du diese Woche/, /tiempo de vídeo te queda esta semana/][i]));
  assert.ok(TX.hoCode.every(s => s.includes(String(P.hours)))); assert.ok(TX.lmTokS.every(s => s.includes(P.hours + ' ')));
});

test('said honestly: the number is ours, a day is an estimate, tokens are no video time, an upgrade without pressure', () => {
  assert.match(TX.lmFine[0], /gives no exact number, so the app plans with 45 s/); assert.match(TX.lmFine[1], /keine genaue Zahl/); assert.match(TX.lmFine[2], /no da un número exacto/);
  for (const k of ['lmBack', 'lmWhen']) { assert.match(TX[k][0], /\(estimate\)/); assert.match(TX[k][1], /\(geschätzt\)/); assert.match(TX[k][2], /\(estimación\)/); }
  assert.match(TX.lmTokN[0], /do not lift the weekly video limit/); assert.match(TX.hoCode[0], /do not add video time/);
  assert.match(TX.lmUpS[0], /^Free works with the plan above\./); assert.ok(![].concat(TX.lmUpT, TX.lmUpS, TX.lmOver, TX.lmBig).some(s => /!|now|jetzt|ahora|only today|hurry/i.test(s)), 'no pressure');
  for (const k in TX) if (/^lm/.test(k)) assert.ok(!TX[k].some(s => /Muse|MCP|queue|billing/i.test(s)), k + ': the name comes from HELPER');
});

test('what is left: seven days for each video by itself, nothing below zero', () => {
  let p = week(); assert.deepStrictEqual([p.used, p.left, p.loops, p.more], [0, 45, 3, false]);
  p = week(15, 15); assert.deepStrictEqual([p.used, p.left, p.loops], [30, 15, 1]); assert.strictEqual(p.back[0].at, Date.parse(ago(2)) + 7 * 864e5, 'the older one comes back first');
  p = C.planOf({ used: [{ sec: 15, at: ago(7.01) }, { sec: 60, at: ago(1) }] }, T0); assert.deepStrictEqual([p.used, p.left], [60, 0]);
  const f = C.fitOf(week(15, 15, 15), 15); assert.deepStrictEqual([f.ok, f.over, f.big], [false, 15, false]); assert.strictEqual(f.when, Date.parse(ago(3)) + 7 * 864e5); assert.strictEqual(C.fitOf(week(15), 60).when, 0, 'a minute never fits, so no day is named');
  assert.ok(C.fitOf(C.planOf({ more: true, used: [{ sec: 90, at: ago(1) }] }, T0), 60).ok);
});

test('what a video uses: the preview nothing, the food video 15 of its seconds, talking all of them', () => {
  assert.deepStrictEqual(C.needOf(food({ loop: 15 })), { all: 41, need: 15, loop: 15 }); assert.deepStrictEqual(C.needOf(food()), { all: 41, need: 41, loop: 0 });
  assert.strictEqual(C.needOf(talk(60)).need, 60); assert.strictEqual(C.needOf(talk(60, { short: 15 })).need, 60, 'measured: the film that is here counts'); assert.strictEqual(C.needOf({ payload: { ...talk(60).payload, short: 15 } }).need, 15);
  assert.strictEqual(C.needOf({ payload: { make: 'photo' } }).need, 0);
  assert.strictEqual(C.redoNeed(food({ loop: 15 }), ['sound']), 0, 'a voice over pictures again: nothing is generated'); assert.strictEqual(C.redoNeed(food({ loop: 15 }), ['look']), 15); assert.strictEqual(C.redoNeed(talk(20), ['sound']), 20, 'the mouth moves with the words');
});

test('the confirm step: the way that fits is the big button, too much is never one tap', () => {
  const ok = (j, p) => { const o = C.okOf(C.secOf(j), p); return [o.main, o.alt]; };
  assert.deepStrictEqual(ok(food({ loop: 15 }), week()), ['yes', 'all']); assert.deepStrictEqual(ok(food(), week(15)), ['loop', 'sure']); assert.deepStrictEqual(ok(food({ loop: 15 }), week(15, 15, 15)), ['wait', 'sure']);
  assert.deepStrictEqual(ok(talk(60), week()), ['short', 'sure']); assert.deepStrictEqual(ok(talk(12), week()), ['yes', '']); assert.deepStrictEqual(ok(talk(30), week()), ['yes', 'short']); assert.deepStrictEqual(ok(talk(60), C.planOf({ more: true, used: [] }, T0)), ['yes', '']);
  assert.match(PLANJS, /k\.alt === 'sure'\) h \+= b\('sure', o\.sure === 'sure' \? t\('lmSure2'\) : t\('lmSure', \{x: k\.need\}\), 'ld-btn--glass'\)/, 'a quiet button that asks once more');
  assert.match(FN, /error: "over", need: r\.need, plan: await planRow\(me\.uid\)/); assert.match(SQL, /'error',\s*'over'/, 'and the server holds it back too, whatever a page sends');
  const card = PLANJS.slice(PLANJS.indexOf('function cardHTML')); assert.ok(card.indexOf('lmUse') < card.indexOf("b('yes'") && card.indexOf('lmPrev0') < card.indexOf("b('yes'"), 'what it uses stands before the button');
});

test('15 seconds of a longer food video: the assistant is told which part moves, and how many seconds are all', () => {
  const job = C.foodJobOf({ title: 'Soup', steps: ['carrots', 'onion'], photo: true, loop: P.sec }, { lang: 'en' }), j = { id: 'a', kind: 'food_video', state: 'approved', payload: job, files: [], reports: { preview: { film: 41 } } };
  assert.strictEqual(job.loop, 15); const doc = JSON.stringify(C.officialItem(j, {})); assert.match(doc, /ONLY 15 SECONDS/); assert.match(doc, /"at_most":15/);
  const s = C.talkJobOf({ text: Array(150).fill('word').join(' '), say: 'typed', seconds: 60, lang: 'en', short: 15 }); assert.strictEqual(s.seconds, 15); assert.match(JSON.stringify(s), /THE SHORT VERSION: 15 seconds/); assert.strictEqual(C.encodeOf(s).seconds.slice(0, 8), 'about 15');
});

test('a preview is changed in the app, for nothing, and nobody pastes anything for it', () => {
  const j = { ...talk(60), reports: { change: { n: 1, at: '2026-12-30T10:00:00Z', short: 15 } }, state: 'queued', created_at: '2026-12-29T10:00:00Z' };
  assert.strictEqual(C.bornOf(j), '2026-12-30T10:00:00Z', 'its clock starts with the change'); assert.match(JSON.stringify(C.jobItem(j, {})), /shorter: about 15 seconds/, 'the assistant reads it with the job'); assert.ok(!/shorter: about 15 seconds/.test(JSON.stringify(C.jobItem({ ...j, state: 'approved' }, {}))), 'and only until the new preview is there');
  assert.deepStrictEqual(C.changeFrom({ short: true }, talk(60)), { short: 15 }); assert.strictEqual(C.changeFrom({ short: true }, food()), null, 'a food video gets shorter by its loop'); assert.strictEqual(C.changeFrom({}, talk(60)), null);
  assert.match(HO, /j\.state === 'working' \? 'make' : C\.changeOf\(j\) \? 'again' : 'send'/); const h = HO.slice(HO.indexOf('function changedHTML'), HO.indexOf('function why(')); assert.match(h, /hand\(j, 'hoJ3v'\)/, '31 Dec 2026: the app cannot tell the assistant, so the button is there at once. Before: only after minutes');
  assert.match(HO, /k === 'look' \? 'chLook'/, 'about the preview, not "different from the preview"'); assert.ok(C.REDO.again >= 5);
  assert.ok(!/created_at/.test(HO)); assert.match(R('studio/ai-shelf.js'), /C\.bornOf\(j\)/);
});

test('in every place that leads to a finished video, and under the price', () => {
  assert.match(R('studio/space.js'), /W\.StudioPlan\.tileHTML\(\)/); assert.match(R('studio/remix.js'), /W\.StudioPlan\.lineHTML\(needNow\(\)\)/); assert.match(R('studio/ai-media.js'), /W\.StudioPlan\.lineHTML\(/);
  assert.match(HO, /cardHTML\(/); assert.match(HO, /t\('lmJoin'\)/); assert.match(R('studio/member.js'), /lmPrice/); /* 31 Dec 2026: the price now has EUR 21 of Muse credit inside, so "your AI is separate" no longer stands on the sheet; one line under the price says what is in it. Before: /lmPrice/ */ assert.match(R('studio/paywall.js'), /tx\('muse1', L\)/); /* 1 Jan 2027: no credit any more; a free account of the assistant is enough to start */ assert.doesNotMatch(R('studio/paywall.js'), /lmPrice/);
  assert.strictEqual(C.t('lmPrice', 'en', { n: C.HELPER.name }), 'You pay for the Creator tools and system. Your AI agent is separate — Muse recommended, free to start, any agent works.', 'his words');
  assert.ok(!/'The AI writes the text/.test(R('studio/paywall.js')), 'the AI is their own'); assert.match(R('studio/remix.js'), /function segLen\(\)[^]{0,400}secs = own \|\| C\.secsOf/, 'the length (31 Dec 2026: under More options) is the number in the line under Send');
  const page = R('studio/index.html'); assert.ok(page.indexOf('src="connect.js?v=') < page.indexOf('src="plan.js?v=') && page.indexOf('src="plan.js?v=') < page.indexOf('src="handoff.js?v='));
});

test('the database: one row a finished video, its own person only, "Always approve" stays inside the week', () => {
  for (const t of ['studio_video_seconds', 'studio_video_room']) { assert.match(SQL, new RegExp('alter table public\\.' + t + ' enable row level security')); assert.match(SQL, new RegExp('revoke all on public\\.' + t + ' from public, anon, authenticated')); }
  assert.match(SQL, /primary key \(uid, job, turn\)/); assert.match(SQL, /'held'/); assert.match(SQL, /studio_video_fits\(/); assert.match(FN, /p_sure: typeof b\.sure === "boolean" \? b\.sure : null/);
  assert.ok(!/grant execute[^;]*(anon|authenticated)/.test(SQL)); assert.match(R('tools/e2e/studio-video.mjs'), /calls to any AI provider/);
});
