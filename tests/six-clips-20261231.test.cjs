'use strict';
/* 31 Dec 2026 (DECISIONS.md "Six clips in one go" and "The assistant checks the pictures, and only the voice again"). A finished video of 14
   shots stopped at the 7th: the assistant's video tool starts at most 6 videos in one request. Now it works in rounds of six that it starts
   itself, every clip is kept with the job, and the app never calls that limit "has stopped". Fixture people only. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), CC = require('../studio/connect-core.js');
const { world, withWorld, sendStills, CHECKED, FINISHED, mp4 } = require('./studio-world.cjs');
const enc = encodeURIComponent, WEB = 'https://cdn.lena-kocht.example', FOOD = { action: 'job_create', kind: 'food_video', title: 'Tomato rice bowl', steps: ['Rice', 'Tomatoes', 'Basil', 'Lemon'], bite: false, photo: false };
const WHY = 'video_request_limit_exceeded: this request already has 6 videos made or in progress';
async function approved(db, app, get) {
  const job = (await app('session.lena.x', FOOD)).j.id, P = (await app('session.lena.x', { action: 'pass_open', job })).j.url, n = CC.fullOf(db.jobs[0].payload, null).shots.length;
  await get(P); await sendStills(db, get, P, job, n); db.web['/final.mp4'] = db.web['/final.mp4'] || [mp4({}), 'video/mp4']; const r = await get(P + '/done?job=' + job + '&kind=preview' + CHECKED + '&video_url=' + enc(WEB + '/final.mp4')); assert.equal(r.status, 200);
  return { job, P, n };
}
const clip = async (db, get, P, job, n) => { db.web['/c' + n + '.mp4'] = [mp4({ sec: 5, more: 'c' + n }), 'video/mp4']; return get(P + '/done?job=' + job + '&kind=clip&name=clip-' + n + '.mp4&video_url=' + enc(WEB + '/c' + n + '.mp4')); };

test('the limit is recognised in its own words, and nothing else is', () => {
  for (const w of [WHY, 'Video generation cap of 6 clips reached for now, clips 7 to 14 cannot start yet', 'Es gibt ein Limit von 6 Videos pro Anfrage', 'El límite es de 6 vídeos por petición']) assert.equal(CC.capOf(w), 'six', w);
  for (const w of ['video_hourly_limit_exceeded (403): Your video limit for the last hour has been reached.', 'Das Limit pro Stunde ist erreicht']) assert.equal(CC.capOf(w), 'hour', w);
  /* 1 Jan 2027: the week of the video tool is a limit of its own now (before: '') */
  for (const w of ['video_daily_budget_exhausted', 'Your video limit for the last 7 days has been reached. Please try again later.', 'Your weekly limit is used up', 'Die Videogrenze pro Woche ist erreicht', 'Se alcanzó el límite de la semana']) assert.equal(CC.capOf(w), 'week', w);
  for (const w of ['', 'The clips do not come.', 'I need the photo of the dish', 'The week was long', 'Clip 6 failed']) assert.equal(CC.capOf(w), '', w);
});

test('the plan before the yes: how many pictures, how many rounds, and the best six as the other way', () => {
  const sec = CC.secOf({ payload: CC.leanOf(CC.foodJobOf({ title: 'Rice', steps: ['Rice', 'Tomatoes', 'Basil', 'Lemon'] }, { lang: 'en' })), reports: { preview: { film: 69 } } }), x = sec.six;
  assert.ok(x.shots > 6); assert.equal(x.moves, x.shots); assert.equal(x.rounds, Math.ceil(x.shots / 6)); assert.equal(x.max, 6); assert.ok(x.one < sec.need && x.one <= CC.PLAN.week);
  const more = CC.planOf({ more: true, used: [] }, Date.now()); assert.deepEqual([CC.okOf(sec, more).main, CC.okOf(sec, more).alt], ['yes', 'six']);
  assert.equal(CC.secOf({ payload: { workflow: 'talk', make: 'video' }, reports: {} }).six, null);
  for (const l of ['en', 'de', 'es']) for (const k of ['gnAll', 'gnSix', 'gnIf', 'gnBest', 'gnT', 'gnPlan', 'gnHere', 'gnNext', 'gnNt', 'gnHour', 'gnHT', 'gnHS', 'gnHN', 'gnHL', 'gnHG']) assert.doesNotMatch(CC.t(k, l, { n: 'N', a: 14, m: 6, r: 3, x: 30, d: 6, h: 10 }), /\{|undefined/, k + l);
  assert.match(R('studio/plan.js'), /'gnAll' : 'gnSix'/); assert.match(R('studio/handoff.js'), /how === 'six'\) b\.loop = j\.sec\.six\.one/);
});

test('at the function: 14 shots in rounds of six, every clip kept, none made twice, the limit counted, then the cut', async () => {
  const db = world();
  await withWorld(db, async ({ app, get, raw }) => {
    const { job, P, n } = await approved(db, app, get);
    let r = await clip(db, get, P, job, 1); assert.equal(r.status, 409, 'nothing before the yes');
    await app('session.lena.x', { action: 'job_approve', id: job, loop: 0 });
    let d = (await get(P)).j, say = d.make.join('\n'); assert.match(say, /IN ROUNDS OF 6/); assert.match(say, /START THE NEXT ROUND YOURSELF as a clean new video request/); assert.match(say, /STILL REFUSED in a clean request\? .*do not stop/); assert.match(say, /at most 6 at once/);
    assert.deepEqual(d.clips.this_round, [1, 2, 3, 4, 5, 6]); assert.equal(d.clips.missing.length, n); assert.deepEqual(d.clips.here, []);
    for (let i = 1; i <= 6; i++) { r = await clip(db, get, P, job, i); assert.equal(r.status, 200, JSON.stringify(r.j)); assert.deepEqual([r.j.clips_here, r.j.clips_needed], [i, n]); }
    assert.equal(db.jobs[0].state, 'approved', 'a clip is never taken for the video'); assert.equal(db.jobs[0].files.some(f => /clip-/.test(f.path)), false);
    await get(P + '/progress?job=' + job + '&stage=stuck&why=' + enc(WHY)); assert.equal(db.jobs[0].reports.caps.n, 1);
    const me = (await app('session.lena.x', { action: 'jobs_pull' })).j.jobs[0]; assert.equal(me.clips.length, 6); assert.ok(me.clips.every(c => c.url && c.sec > 0)); assert.equal(me.sec.six.moves, n); assert.equal(CC.capOf(CC.barOf(me, Date.now()).why), 'six');
    d = (await get(P)).j; assert.deepEqual(d.clips.here.map(c => c.shot), [1, 2, 3, 4, 5, 6]); assert.equal(d.clips.this_round[0], 7); assert.ok(d.clips.this_round.length <= 6); assert.match(d.clips.rule, /never make them again/);
    const file = await raw(new Request(d.clips.here[0].url)); assert.equal(file.status, 200); assert.equal(file.headers.get('content-type'), 'video/mp4');
    for (let i = 7; i <= n; i++) await clip(db, get, P, job, i);
    d = (await get(P)).j; assert.deepEqual(d.clips.this_round, []); assert.match(d.clips.now, /Generate nothing/);
    r = await get(P + '/done?job=' + job + '&kind=clip&video_url=' + enc(WEB + '/c1.mp4')); assert.equal(r.status, 400); assert.equal(r.j.error, 'which_clip');
    db.web['/off.mp4'] = [mp4({ more: 'o' }), 'video/mp4']; r = await get(P + '/done?job=' + job + '&kind=official' + FINISHED + '&videos=' + n + '&video_url=' + enc(WEB + '/off.mp4')); assert.equal(r.status, 200); assert.equal(db.jobs[0].state, 'official_ready');
  });
});

test('the limit of the hour is a break: nothing "stopped", no ring, and only after the hour the person is asked', () => {
  const at = '2026-12-31T11:46:00Z', t0 = Date.parse(at), j = { state: 'approved', approved_at: at, official_started_at: at, progress: { stage: 'stuck', was: 'video', at, why: 'video_hourly_limit_exceeded', done: 10, of: 14 }, reports: {} };
  let b = CC.barOf(j, t0 + 40 * 60000); assert.deepEqual([b.wait, b.stopped, CC.stepOf(j, t0 + 40 * 60000).mine], [true, false, false]);
  b = CC.barOf(j, t0 + 80 * 60000); assert.deepEqual([b.wait, b.stopped], [false, true]); assert.equal(CC.capOf(b.why), 'hour');
  assert.match(R('supabase/functions/studio-mcp/index.ts'), /tell === true && cap !== "hour"/);
});

test('the page of the limit: no "has stopped", what is safe and the one next step; the clips can be played', () => {
  const h = R('studio/handoff.js'), cap = h.slice(h.indexOf('function capHTML'), h.indexOf('function makeHTML'));
  assert.match(h, /b\.phase === 'official' && C\.capOf\(b\.why\)\) return capHTML\(j, b\)/); assert.doesNotMatch(cap, /pgStop/); assert.match(h, /if \(b\.wait\) return capHTML\(j, b\)/); assert.equal(CC.headOf({ stopped: true, why: 'video_request_limit_exceeded', phase: 'official', quiet: 0 }), 'gnT'); for (const k of ['C.headOf(b)', 'gnPlan', 'gnHere', 'gnNext', 'goPart(j)', 'clipsHTML(j)']) assert.ok(cap.includes(k), k);
  const sql = R('supabase/tx/studio_job_six_20261231.sql'); assert.equal((sql.match(/revoke all on function/g) || []).length, 2); assert.doesNotMatch(sql, /grant execute[^;]*(anon|authenticated)/);
});

test('the assistant looks at all pictures itself, and a preview without that look is not taken', () => {
  const p = CC.fullOf(CC.foodJobOf({ title: 'Rice', steps: ['Rice', 'Basil'] }, { lang: 'en' }), null), keys = p.check.map(c => c.key), pics = p.shots.map(s => s.file); assert.ok(keys.includes('row'));
  const g = CC.gateOf(p, null, pics, keys.filter(k => k !== 'row')); assert.deepEqual(g.missing.map(c => c.key), ['row']); assert.ok(p.rules.some(r => /AS IF SOMEBODY ELSE HAD MADE THEM/.test(r)));
  assert.equal(CC.reportOf({ fixed: '2' }).fixed, 2);
  const j = { state: 'queued', payload: p, reports: { change: { n: 1, why: ['pics'], at: '2026-12-31T10:00:00Z' } } }; assert.match(JSON.stringify(CC.againOf(j)), /fixed=/);
});

test('only the voice again: how it should sound, no new picture; and a shorter preview still works', () => {
  const p = CC.fullOf(CC.foodJobOf({ title: 'Rice', steps: ['Rice', 'Basil'] }, { lang: 'en' }), null), prev = { state: 'preview_ready', payload: p, reports: {} };
  const c = CC.changeFrom({ why: ['voice', 'slow'], note: 'he says basil wrong' }, prev); assert.deepEqual(c.why, ['voice', 'slow']); assert.equal(c.note, 'he says basil wrong');
  const j = { state: 'queued', payload: p, reports: { change: Object.assign({ n: 1, at: '2026-12-31T10:00:00Z', before: { words: 'one two', voice: 'Ember' } }, c) } }, s = JSON.stringify(CC.againOf(j));
  assert.match(s, /he says basil wrong/); assert.match(s, /one two/); assert.match(CC.nowOf(j), /The pictures stay the files they are/);
  assert.doesNotThrow(() => CC.nowOf({ state: 'queued', payload: p, reports: { change: { n: 1, short: 15 } } }));
  assert.match(R('studio/handoff.js'), /<audio class="ho-voice" controls/); assert.match(R('studio/paste-video.js'), /StudioPasteVideo = \{at: function/);
});
