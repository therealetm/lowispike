'use strict';
/* tests/retry-chat-20261231.test.cjs: "Retry" on a finished video (DECISIONS.md "Retry happens in the assistant's chat"). The person taps once, the
   assistant watches the video, says in its chat what went wrong and, after the yes there, makes it again. Checked: the real function file
   against tests/studio-world.cjs, the rules, the pages' source. Fixture people only. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), CC = require('../studio/connect-core.js');
const { world, withWorld, sendStills, CHECKED, FINISHED, mp4 } = require('./studio-world.cjs'), enc = encodeURIComponent, WEB = 'https://cdn.lena-kocht.example', WHO = 'session.lena.x';
const FOOD = { action: 'job_create', kind: 'food_video', title: 'Tomato rice bowl', steps: ['Rice', 'Tomatoes', 'Basil', 'Lemon'], bite: false, photo: false };
async function finished(db, app, get) {
  const job = (await app(WHO, FOOD)).j.id, P = (await app(WHO, { action: 'pass_open', job })).j.url; db.web['/off.mp4'] = [mp4({ more: 'official' }), 'video/mp4'];
  await sendStills(db, get, P, job, CC.fullOf(db.jobs[0].payload, null).shots.length); assert.equal((await get(P + '/done?job=' + job + '&kind=preview' + CHECKED + '&voice=Ember&voice_kind=fitting&images=12&video_url=' + enc(WEB + '/final.mp4'))).status, 200);
  assert.equal((await app(WHO, { action: 'job_approve', id: job })).status, 200); const r = await get(P + '/done?job=' + job + '&kind=official' + FINISHED + '&video_url=' + enc(WEB + '/off.mp4')); assert.equal(r.j.state, 'official_ready', JSON.stringify(r.j)); return { job, P };
}
test('without the tap nothing can be sent back; with it the link holds the video and how to talk about it, and the video stays finished', async () => {
  const db = world(); await withWorld(db, async ({ app, get }) => {
    const { job, P } = await finished(db, app, get), st = () => db.jobs[0].state;
    let r = await get(P + '/progress?stage=fix&why=look&note=x'); assert.equal(r.status, 409); assert.equal(r.j.error, 'not_asked'); assert.equal(st(), 'official_ready');
    assert.equal((await app(WHO, { action: 'pass_open', job })).j.url, P, 'the same link'); assert.equal((await app(WHO, { action: 'job_look', id: job })).status, 200); assert.equal(st(), 'official_ready');
    r = await get(P); assert.match(r.j.now, /^YOUR PERSON TAPPED RETRY/); assert.match(r.j.finished_video, /official\.mp4$/); assert.ok(r.j.approved_material.preview_video); assert.match(r.j.do.join('\n'), /exactly what went wrong and at which second/); assert.match(r.j.do.join('\n'), /can stay here/); assert.match(r.j.do.join('\n'), /Without it generate nothing/); assert.ok(r.j.video_seconds.all_of_it > 0);
    assert.ok(db.jobs[0].reports.look.seen, 'the app knows that it was opened'); assert.equal(st(), 'official_ready', 'looking changes nothing'); assert.doesNotMatch(JSON.stringify(r.j), /undefined|kind=preview/);
    assert.equal((await get(r.j.after_yes.replace(/=<.*$/, '='))).status, 400, 'it has to say what was wrong');
    r = await get(P + '/progress?stage=fix&why=look,nonsense&note=' + enc('Shot 3 shows another kitchen.')); assert.equal(r.status, 200, JSON.stringify(r.j)); assert.equal(st(), 'approved'); assert.match(r.j.now, /correction/); assert.ok(r.j.fix.what.length); assert.equal(r.j.fix.in_their_words, 'Shot 3 shows another kitchen.');
    const j = db.jobs[0]; assert.deepEqual(j.reports.redo.why, ['look']); assert.equal(j.reports.redo.by, 'chat'); assert.ok(!j.reports.look && !j.reports.official); assert.ok(j.official_started_at, 'the app shows that it works, nobody is told to tell it again'); assert.equal(CC.barOf(j, Date.now()).on, true);
    r = await get(P + '/done?job=' + job + '&kind=official' + FINISHED + '&video_url=' + enc(WEB + '/off.mp4')); assert.equal(r.j.state, 'official_ready');
  });
});
test('nothing wrong, or the person keeps it: the video stays; five times at most; not somebody else\'s', async () => {
  const db = world(); await withWorld(db, async ({ app, get }) => {
    const { job, P } = await finished(db, app, get); await app(WHO, { action: 'job_look', id: job }); assert.equal((await get(P + '/progress?stage=fine')).status, 200); assert.ok(!db.jobs[0].reports.look); assert.equal(db.jobs[0].state, 'official_ready');
    await app(WHO, { action: 'job_look', id: job }); await app(WHO, { action: 'job_look', id: job, on: false }); assert.ok(!db.jobs[0].reports.look); db.jobs[0].reports.redo = { n: 5, why: ['look'] }; assert.equal((await app(WHO, { action: 'job_look', id: job })).status, 429); assert.equal((await app(WHO, { action: 'job_look', id: 'x' })).status, 400);
  });
});
test('a tap counts for a day; the front page says it; three languages; one tap copies and opens', () => {
  const now = Date.now(), j = h => ({ state: 'official_ready', reports: { look: { at: new Date(now - h * 36e5).toISOString() } } }); assert.ok(CC.reviewOf(j(1), now)); assert.equal(CC.reviewOf(j(25), now), null); assert.equal(CC.reviewOf(Object.assign(j(1), { state: 'approved' }), now), null);
  assert.deepEqual(CC.stepOf(j(1), now), { n: 3, k: 'retry', mine: true, seen: false }); assert.equal(CC.stepOf(j(25), now).k, 'done');
  for (const l of ['en', 'de', 'es']) { assert.match(CC.lookSay(l, 'https://x.example/go/1'), /https:\/\/x\.example\/go\/1$/); for (const k of ['ryGo', 'ryGoS', 'ryLead', 'ryPaste', 'rySeen', 'ryStay', 'ryOpen', 'ryOff', 'ryFound', 'nx_retry', 'nxS_retry']) assert.doesNotMatch(CC.t(k, l, { n: 'N', x: 'y' }), /[{}]|undefined/); }
  const h = R('studio/handoff.js'), s = R('studio/ai-shelf.js'); /* 1 Jan 2027, night: through the page "Copied! Now paste it", before: copy(); openApp(e); */ assert.match(h, /give\(e, textOf\(j\), \{talk: true, onOpen: function \(\) \{ if \(ST !== me\) return; lookSet\(true\);/); assert.match(h, /v === 'done' && !C\.reviewOf\(j, now\(\)\) && !C\.editOf\(j, now\(\)\)\) return;/); /* changed 1 Jan 2027: Edit is waited for too */ assert.match(s, /look: j\.lk/);
  const q = R('supabase/tx/studio_job_look_20261231.sql'); assert.match(q, /revoke all on function public\.studio_job_look\(uuid,uuid,text,jsonb,integer\) from public, anon, authenticated;/); assert.match(q, /if not live then return jsonb_build_object\('error','not_asked'\)/);
});
