'use strict';
/* 2 Jan 2027 (DECISIONS.md "The vlog goes through the person's real day", "After = how you want to look", "This is wrong. Start again", "Back is
   always there"). A vlog came back as a row of pictures at one table. Fixture people only. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), R = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), C = require('../studio/connect-core.js'), E = require('../eat-core.js'), { world, withWorld } = require('./studio-world.cjs');
const P = (n, kcal, carbs, eur, min) => ({ n, kcal, carbs, eur, min }), DAY = [['b', 'Croissant', 'Cottage cheese rolls'], ['l', 'Burger', 'Burger bowl'], ['d', 'Fried rice', 'Cauliflower rice']].map(a => ({ slot: a[0], u: P(a[1], 700, 80, 4, 5), f: P(a[2], 400, 9, 3, 10) }));
const me = { photos: ['photo-00000001.jpg'] }, LIFE = { work: 'desk', way: 'train', note: 'I get up at five' }, WHO = 'session.lena.x';

test('the film goes through the day: every meal in its own place, the way and the work between them, in both halves', () => {
  const day = DAY.map(x => ({ ...x, at: C.atFor(x.slot, LIFE) })), j = C.dayJobOf({ day, life: LIFE }, { lang: 'en', me }), t = JSON.stringify(j);
  assert.ok(new Set(j.day.map(x => x.at)).size >= 2); assert.ok(j.film.life.length >= 2); assert.equal(j.shots.length, C.dayCount(j)); assert.ok(j.shots.every(x => x.picture && x.moves)); assert.match(t, /NEVER the same table twice in a row/); assert.match(t, /Nobody eats or films while driving/); assert.match(t, /I get up at five/);
  assert.ok(j.check.some(c => c.key === 'vlog')); assert.ok(C.needOf({ payload: j, reports: {} }).need <= C.PLAN.week); assert.deepEqual(C.fullOf(C.leanOf(j), me).film, j.film); assert.ok(C.dayJobOf({ day: DAY }, {}).check.some(c => c.key === 'home'), 'without a day it stays in one home');
  for (const l of ['en', 'de', 'es']) for (const w of C.LIFE.work) for (const y of C.LIFE.way) { const k = C.dayJobOf({ day, life: { work: w, way: y }, goal: { pct: -12 } }, { lang: l, me }); assert.ok(C.needOf({ payload: k, reports: {} }).need <= C.PLAN.week, w + y); assert.doesNotMatch(JSON.stringify(k), /undefined|NaN/); }
});
test('the After is the person at their goal, and the film says that it is a wish made with AI', () => {
  const j = C.dayJobOf({ day: DAY, life: LIFE, goal: { pct: -15, kg: 96, want: 82 } }, { lang: 'de', me }), t = JSON.stringify(j); assert.match(j.film.words.goal, /KI/); assert.deepEqual(Object.keys(j.goal), ['pct']); assert.doesNotMatch(t, /"kg"|"want"/); assert.ok(j.check.some(c => c.key === 'goal')); assert.match(t, /younger than 18/);
  assert.ok(!C.goalOf({ pct: 'x' })); const far = C.goalOf({ pct: -90 }); assert.ok(!far || far.pct >= C.GOAL.least); assert.ok(!C.dayJobOf({ day: DAY, goal: { pct: -15 }, me: false }, {}).goal, 'nobody in the film, no look');
  const d = R('studio/day-film.js'); assert.match(d, /18\.5 \* h \* h/); assert.match(d, /if \(x\.goal\) b\.goal = x\.goal/); assert.doesNotMatch(d, /b\.(kg|want|cm) =/, 'the weight stays on the phone');
});
test('the sound is real sounds, music only when it was chosen', () => {
  assert.ok(!C.dayJobOf({ day: DAY }, {}).film.sound || C.dayJobOf({ day: DAY }, {}).film.sound === 'real'); assert.equal(C.dayJobOf({ day: DAY, sound: 'music' }, {}).film.sound, 'music'); assert.match(JSON.stringify(C.dayJobOf({ day: DAY }, {}).rules), /silent vlog/);
});
test('what the person told about their day comes along from the talk about food, and stays when more is told', () => {
  const m = (name, k, slot, at) => ({ name, k, slot, week: 7, kcal: 900, carbs: 90, eur: 4, min: 5, at }); let p = E.merge(null, { meals: [m('Burger', 'burger', 'l', 'desk'), m('Pizza', 'pizza', 'd', 'moon')], day: { work: 'desk', way: 'rocket', note: '<b>early</b>' } }, 1);
  assert.equal(p.items[0].at, 'desk'); assert.ok(!('at' in p.items[1])); assert.deepEqual(p.day, { work: 'desk', way: '', note: 'b early /b' }); p = E.merge(p, { meals: [m('Burger', 'burger', 'l')], day: { way: 'train' } }, 2); assert.equal(p.items[0].at, 'desk'); assert.equal(p.day.work, 'desk'); assert.equal(p.day.way, 'train');
  const f = E.film(p, { way: 'strict', who: { age: 30 } }); assert.ok(f.why || f.life.work === 'desk'); const e = R('supabase/functions/eat-in/eat.ts'); assert.equal(e, R('supabase/functions/lowi-ai/eat.ts'));
  for (const k of ['work', 'way', 'at']) { const a = JSON.parse(new RegExp((k === 'at' ? 'AT' : k.toUpperCase()) + ' = (\\[[^\\]]*\\])').exec(e)[1]); assert.deepEqual(a.slice().sort(), C.LIFE[k].slice().sort(), k); }
});
test('"This is wrong. Start again" stands there while the free preview is made; the old one goes when the new one is there; an old preview is not taken', async () => {
  const h = R('studio/handoff.js'), d = R('studio/day-film.js'); assert.ok((h.match(/freshBtn\(j\)/g) || []).length >= 5); assert.match(h, /b\.phase === 'official' \? '' : freshBtn\(j\)/, 'never over a finished video being made'); assert.match(d, /jobSend\(b, \{\}\)\.then\(function \(id\) \{ sent = true;[\s\S]{0,260}jobDelete\(A\.id\)/); for (const l of ['en', 'de', 'es']) assert.ok(C.t('frB', l) && /gratis|Free|Kostenlos/i.test(C.t('frS', l)));
  assert.match(R('supabase/tx/studio_again_early_20270102.sql'), /j\.state in \('queued','working','preview_ready'\) for update/);
  const db = world(); await withWorld(db, async ({ app, get }) => {
    const r = await app(WHO, { action: 'job_create', kind: 'day_film', day: DAY, life: LIFE, sound: 'music', lang: 'en', key: 'd1', me: false }), U = (await app(WHO, { action: 'pass_open', job: r.j.id })).j.url, j = (await app(WHO, { action: 'jobs_pull' })).j; assert.equal(j.can.fresh, true); const x = j.jobs[0].payload.redo; assert.equal(x.day.length, 3); assert.equal(x.life.work, 'desk'); assert.equal(x.sound, 'music'); assert.equal(x.me, false);
    db.jobs[0].state = 'queued'; db.jobs[0].reports = { change: { n: 1, why: ['other'], note: 'another place', at: new Date().toISOString() } };
    const o = await get(U + '/done?job=' + r.j.id + '&kind=preview&video_url=' + encodeURIComponent('https://cdn.lena-kocht.example/p.mp4')); assert.ok(o.status >= 400, JSON.stringify(o.j)); assert.match(JSON.stringify(o.j), /changed|what is wrong/);
  });
});
test('Back is there at once in every room: nothing fades in, and a phone that slept asks again', () => {
  const c = R('bottom-close.css'), j = R('bottom-close.js'); assert.doesNotMatch(c, /@keyframes/); assert.match(j, /n - asked > 600/);
});
