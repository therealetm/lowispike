'use strict';
/* tests/axiom-20270101.test.cjs: "Axiom Animator" (DECISIONS.md "The overnight 3D video"). A figure and a world made of code, free pictures and
   a measured plan first, one render at a time, frames instead of a clock, a simple version when it cannot be finished. Hidden everywhere while
   connect-core.js AX.pack is empty. Checked: the rules, the real function file against tests/studio-world.cjs, the pages' source. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), C = require('../studio/connect-core.js');
const { world, withWorld, mp4, JPG, LENA } = require('./studio-world.cjs'), WHO = 'session.lena.x', WEB = 'https://cdn.lena-kocht.example', enc = encodeURIComponent;
const FIG = { shape: 'bean', main: '#f97316', second: '#fde68a', core: '#fff1c2', crest: 'flame', eyes: 'bright', size: 1, ring: true }, LOOK = { figure: FIG, world: { id: 'deep-ocean' } };
const TEXT = 'Your bread is not the problem. What is on it is. Look at the jar tomorrow morning.', LINES = [{ text: 'Your bread is not the problem.', sculpture: 'bread', tone: 'normal' }, { text: 'What is on it is.', sculpture: 'jar', tone: 'warning' }, { text: 'Look at the jar tomorrow morning.', sculpture: 'jar', tone: 'done' }], PLAN = { seconds: 8.2, frames: 246, minutes: 101, lines: LINES };
const job = more => Object.assign({ kind: 'axiom_video', state: 'approved', created_at: new Date(0).toISOString(), approved_at: new Date(1000).toISOString(), payload: { workflow: 'overnight-3d', text: TEXT, seconds: 8 }, reports: { preview: { ax: PLAN } } }, more), at = s => new Date(s * 1000).toISOString();

/* the function file has its own copy of the core: the engine is switched on in that one, for one test */
const edge = async () => (await import(require('url').pathToFileURL(path.join(__dirname, '..', 'supabase/functions/studio-mcp/connect-core.ts')).href)).default;

test('hidden: no engine in the release, so no page, no door and no job', async () => {
  assert.equal(C.AX.pack, ''); const db = world(); db.me[LENA] = { photos: [], voice: {}, sample: null, used: null, axiom: LOOK };
  await withWorld(db, async ({ app }) => { const r = await app(WHO, { action: 'job_create', kind: 'axiom_video', text: TEXT }); assert.deepEqual([r.status, r.j.error], [409, 'not_ready']); assert.equal(db.jobs.length, 0); assert.equal((await app(WHO, { action: 'jobs_list' })).j?.can?.axiom || false, false); });
  for (const f of ['studio/home.js', 'studio/space.js']) assert.match(R(f), /W\.StudioAxiom && W\.StudioAxiom\.on\(\) \?/); assert.match(R('studio/axiom.js'), /function on\(\) \{ return !!AX\.pack; \}/); assert.match(R('studio/axiom.js'), /function open\(\) \{\s*if \(!on\(\)\) return false;/);
});
test('the figure and the world: only known settings, three different ones to choose from, colours are colours', () => {
  assert.deepEqual(C.axLook(LOOK).figure, FIG); assert.equal(C.axLook({ figure: FIG }), null); assert.equal(C.axLook({ world: LOOK.world }), null); assert.equal(C.axLook(null), null);
  const odd = C.axFigure({ ...FIG, shape: '<b>', main: 'red', size: 99 }); if (odd) { assert.ok(C.AX.shape.includes(odd.shape)); assert.match(odd.main, /^#[0-9a-f]{6}$/); assert.ok(odd.size <= 1.2); }
  for (const mood of ['strong', 'cosy', 'quick']) for (const colour of ['warm', 'cool', 'green', 'dark', 'pink']) for (const crest of C.AX.crest) { const l = C.axThree({ mood, colour, crest }); assert.equal(l.length, 3); assert.equal(new Set(l.map(x => JSON.stringify(x))).size, 3); l.forEach(x => { assert.deepEqual(C.axFigure(x), x); assert.equal(x.crest, crest); }); }
  const p = C.axThree({ mood: 'cosy', crest: 'fin', colours: ['#112233', '#aabbcc', '#445566'] }); assert.match(JSON.stringify(p), /112233|aabbcc|445566/);
  for (const id of C.AX.worlds) assert.equal(C.axWorld({ id }).id, id); assert.equal(C.axWorld({ id: 'moon' }), null); assert.equal(C.axWorld({ id: 'own', say: '' }), null); const w = C.axWorld({ id: 'own', say: 'A garden after rain <script>' }); assert.equal(w.id, 'own'); assert.doesNotMatch(w.say, /[<>]/);
});
test('length and estimate: 15 seconds free, 30 with more, 25 seconds of work for a frame, never a made-up token number', () => {
  assert.deepEqual([C.axMax(false), C.axMax(true)], [15, 30]); const e = C.axEst(15); assert.deepEqual([e.seconds, e.frames], [15, 450]); assert.ok(e.minutes >= 180 && e.minutes <= 195);
  assert.ok(C.axSec(TEXT) >= 6 && C.axSec(TEXT) <= 10); assert.equal(C.axSec(''), 0); const me = { look: LOOK, pack: '1.0.0' }; assert.equal(C.axJobOf({ text: Array(70).fill('word').join(' ') }, { ...me, more: false }), null); assert.equal(C.axJobOf({ text: TEXT }, { pack: '1.0.0' }), null, 'no figure, no job');
  assert.equal(C.needOf({ kind: 'axiom_video', payload: C.axJobOf({ text: TEXT }, me) }).all, 0, 'no video seconds'); assert.doesNotMatch(R('studio/axiom.js'), /\d[\d.,]* ?tokens/i);
});
test('the whole way: pictures and plan, the yes, frames, paused, the simple version, the video', async () => {
  const db = world(); db.always[LENA] = true; db.me[LENA] = { photos: [], voice: {}, sample: null, used: null }; const E = await edge(); E.AX.pack = '1.0.0';
  try { await withWorld(db, async ({ app, get }) => {
    let r = await app(WHO, { action: 'job_create', kind: 'axiom_video', text: TEXT }); assert.equal(r.status, 400, 'first the figure'); r = await app(WHO, { action: 'me_set', axiom: { figure: FIG } }); assert.equal(r.status, 400);
    r = await app(WHO, { action: 'me_set', axiom: LOOK }); assert.deepEqual(r.j.me.axiom, LOOK); r = await app(WHO, { action: 'job_create', kind: 'axiom_video', text: TEXT, figure: { ...FIG, main: '#000000' } }); assert.equal(r.status, 200, JSON.stringify(r.j)); const id = r.j.id;
    assert.deepEqual(db.jobs[0].payload.figure, FIG, 'the one in the account, not the one of the call'); assert.equal(db.jobs[0].payload.seconds, C.axSec(TEXT));
    const P = (await app(WHO, { action: 'pass_open', job: id })).j.url; r = await get(P + '?job=' + id); let all = JSON.stringify(r.j); assert.ok(all.length < 9500, 'whole in one answer: ' + all.length); assert.match(all, /no video seconds, no credits, no money/); assert.match(all, /axiom-1\.0\.0\.zip/); assert.doesNotMatch(all, /undefined|NaN|\[object/); assert.doesNotMatch(all, /you\.jpg|voice-sample/, 'no photo and no sample of the person');
    const still = async n => { db.web['/s' + n] = [Buffer.concat([JPG, Buffer.from('s' + n)]), 'image/jpeg']; return get(P + '/done?job=' + id + '&image_url=' + enc(WEB + '/s' + n) + '&name=still-' + n + '.png'); }; for (const n of [1, 2]) assert.equal((await still(n)).status, 200);
    const send = (plan, ck) => get(P + '/done?job=' + id + '&kind=preview&checked=' + (ck || 'figure,world,lines,text') + '&plan=' + enc(JSON.stringify(plan)));
    r = await send(PLAN); assert.equal(r.j.error, 'not_checked_yet'); assert.match(r.j.note, /2 of at least 3/); await still(3);
    r = await send(PLAN, 'figure,world'); assert.match(r.j.note, /lines: /); r = await send({ ...PLAN, lines: LINES.slice(1) }); assert.match(r.j.note, /word for word/); assert.doesNotMatch(r.j.note, /run\.py plan/, 'only what is missing'); r = await send({ ...PLAN, minutes: 0 }); assert.match(r.j.note, /run\.py plan/); assert.equal(db.jobs[0].state, 'working');
    r = await send(PLAN); assert.equal(r.j.state, 'preview_ready', '"Always approve" never starts a render of hours'); assert.equal(db.jobs[0].reports.preview.ax.minutes, 101); assert.match(r.j.now, /Render nothing before that/);
    /* one render at a time */
    db.jobs.push({ ...db.jobs[0], id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', state: 'approved' }); r = await app(WHO, { action: 'job_approve', id }); assert.deepEqual([r.status, r.j.error], [409, 'one_render']); assert.equal(db.jobs[0].state, 'preview_ready'); db.jobs.pop(); r = await app(WHO, { action: 'job_approve', id }); assert.equal(r.status, 200);
    r = await get(P + '/progress?job=' + id + '&stage=rendering&done=88&of=246&left_minutes=66'); assert.match(r.j.heartbeat, /every 30 minutes/); assert.deepEqual([db.jobs[0].progress.done, db.jobs[0].progress.of], [88, 246]); r = await get(P + '/status?job=' + id); assert.equal(r.j.working.next_ping_within_minutes, 30); assert.doesNotMatch(r.j.heartbeat, /every 2 minutes/);
    await get(P + '/progress?job=' + id + '&stage=stuck&done=120&of=246&why=' + enc('My machine was restarted.')); assert.equal(db.jobs[0].progress.done, 120); r = await get(P + '?job=' + id); assert.deepEqual(r.j.so_far, { frames_done: 120, frames: 246 });
    r = await app(WHO, { action: 'job_simple', id: 'x' }); assert.equal(r.status, 400); r = await app(WHO, { action: 'job_simple', id }); assert.equal(r.j.state, 'approved'); assert.equal(db.jobs[0].payload.way, 'zoom'); r = await get(P + '?job=' + id); assert.match(r.j.now, /simple version/); assert.match(r.j.steps[0], /no render/);
    db.web['/o.mp4'] = [mp4({ sec: 8 }), 'video/mp4']; db.web['/mute.mp4'] = [mp4({ sec: 8, sound: false }), 'video/mp4']; const off = f => get(P + '/done?job=' + id + '&kind=official&checked=figure,words,whole&voice=Ember&images=0&videos=0&video_url=' + enc(WEB + f)); r = await off('/mute.mp4'); assert.notEqual(r.status, 200, 'never without the voice'); r = await off('/o.mp4'); assert.equal(r.j.state, 'official_ready', JSON.stringify(r.j));
  }); } finally { E.AX.pack = ''; }
});
test('a world in the person\'s own words: the settings come with the pictures and are kept after the yes', async () => {
  const db = world(), E = await edge(), set = { ground: '#55616d', sky: '#1a2430', light: '#dfe7ee', dust: '#c9d3da', sculpture: 'stone' }; db.me[LENA] = { photos: [], voice: {}, sample: null, used: null, axiom: { figure: FIG, world: { id: 'own', say: 'a garden after rain' } } }; E.AX.pack = '1.0.0';
  try { await withWorld(db, async ({ app, get }) => {
    const id = (await app(WHO, { action: 'job_create', kind: 'axiom_video', text: TEXT })).j.id, P = (await app(WHO, { action: 'pass_open', job: id })).j.url; let r = await get(P + '?job=' + id); assert.match(JSON.stringify(r.j), /a garden after rain/); assert.match(JSON.stringify(r.j), /plan\.world|"world"/);
    for (const n of [1, 2, 3]) { db.web['/s' + n] = [Buffer.concat([JPG, Buffer.from('w' + n)]), 'image/jpeg']; await get(P + '/done?job=' + id + '&image_url=' + enc(WEB + '/s' + n) + '&name=still-' + n + '.png'); }
    const send = plan => get(P + '/done?job=' + id + '&kind=preview&checked=figure,world,lines,text&plan=' + enc(JSON.stringify(plan))); r = await send(PLAN); assert.notEqual(r.status, 200, 'the five settings are missing'); assert.match(r.j.note, /world/); r = await send({ ...PLAN, world: set }); assert.equal(r.j.state, 'preview_ready', JSON.stringify(r.j));
    assert.equal(db.me[LENA].axiom.world.set, undefined, 'not before the yes'); await app(WHO, { action: 'job_approve', id }); assert.deepEqual(db.me[LENA].axiom.world, { id: 'own', say: 'a garden after rain', set });
  }); } finally { E.AX.pack = ''; }
});
test('the bar is frames and never a clock; 45 quiet minutes are silence, a stop says where; the other videos keep their ten minutes', () => {
  const T = 1e6, j = job({ approved_at: at(T), official_started_at: at(T), progress: { stage: 'editing', at: at(T + 3000), by: 'say', done: 88, of: 246 } });
  let b = C.barOf(j, (T + 3600) * 1000); assert.equal(b.pct, 36); assert.ok(b.ax && !b.silent && !b.stopped, 'ten quiet minutes are normal'); assert.equal(b.expect, 101 * 60); assert.equal(C.newsOf(b, 'en').head, 'Rendering'); assert.match(C.newsOf(b, 'de').sub, /88 von 246 Einzelbildern/);
  b = C.barOf(j, (T + 3000 + 46 * 60) * 1000); assert.ok(b.stopped || b.silent); assert.equal(b.why, ''); assert.equal(b.pct, 36, 'nothing moves by itself'); j.progress = { stage: 'stuck', was: 'editing', at: at(T + 3000), by: 'say', done: 120, of: 246, why: 'Restarted.' }; b = C.barOf(j, (T + 3100) * 1000); assert.ok(b.stopped); assert.deepEqual([b.done, b.why], [120, 'Restarted.']);
  const z = job({ approved_at: at(T), official_started_at: at(T), payload: { workflow: 'overnight-3d', way: 'zoom' }, progress: { stage: 'editing', at: at(T + 60), by: 'say' } }); b = C.barOf(z, (T + 120) * 1000); assert.ok(!b.ax, 'the simple version is no render'); assert.ok(C.barOf(z, (T + 60 + 700) * 1000).silent || C.barOf(z, (T + 60 + 700) * 1000).stopped);
  b = C.barOf({ kind: 'food_video', state: 'approved', approved_at: at(T), official_started_at: at(T), progress: { stage: 'editing', at: at(T + 60), by: 'say' } }, (T + 60 + 700) * 1000); assert.ok(b.silent || b.stopped);
});
test('"a picture is wrong" speaks of the figure, not of a photographed person', () => {
  const o = C.passDoc ? C.jobItem(job({ id: 'j', state: 'queued', title: 'x', payload: { ...C.axJobOf({ text: TEXT }, { look: LOOK, pack: '1.0.0' }) }, reports: { change: { n: 1, at: at(5), why: ['pics'] } } })) : null; assert.match(JSON.stringify(o.change), /LOOK AT EVERY PICTURE AGAIN/); assert.doesNotMatch(JSON.stringify(o.change), /teeth|photographed/);
});
test('the pages: three languages, {n} instead of a name, the cost in plain words, a sketch said to be one, the photo stays here', () => {
  const box = { window: null, document: { addEventListener() {} } }; box.window = { STUDIO: { L: 'en', esc: x => String(x) }, StudioConnectCore: C, StudioPages: {}, StudioConnect: {} }; vm.runInNewContext(R('studio/axiom.js'), box); const A = box.window.StudioAxiom, T = A._T; assert.equal(A.on(), false); assert.equal(A.open(), false);
  for (const k of Object.keys(T)) { assert.equal(T[k].length, 3, k); const v = [...T[k]].map(x => (x.match(/\{\w+\}/g) || []).sort().join()); assert.equal(new Set(v).size, 1, k); assert.doesNotMatch([...T[k]].join(' '), /—|!|muse|assistant|queue|MCP/i, k); }
  assert.match(T.c1[0], /No video seconds\. It never hits the video limit/); assert.match(T.c3[0], /evening\. Post it in the morning/); assert.match(T.free[0], /one short video a week/); assert.match(T.perm[0], /asked this person/); assert.match(T.label[0], /AI-generated/); assert.match(T.sk[0], /sketch/);
  for (const w of C.AX.worlds.concat(['own'])) assert.ok(T[w], w); for (const c of C.AX.crest) assert.ok(T[c], c); assert.match(A._sketch(FIG, { id: 'candy' }), /^<svg[\s\S]*<\/svg>$/); assert.doesNotMatch(A._sketch(FIG, { id: 'candy' }), /NaN|undefined/);
  const js = R('studio/axiom.js'); assert.doesNotMatch(js, /upload|FormData|toDataURL|toBlob/, 'the photo is never sent'); assert.doesNotMatch(R('studio/axiom.css'), /border-radius:(50%|999)/);
  const ho = R('studio/handoff.js'); assert.match(ho, /AXP\(j\) \? AXP\(j\)\.note\(\)/); assert.match(ho, /'one_render' && AXP\(j\)/); assert.match(ho, /action: 'job_simple'/);
});
test('the database: closed to phones, one render behind a lock, and the rooms of the repo name the engine order', () => {
  const q = R('supabase/tx/studio_axiom_20270101.sql'); assert.match(q, /revoke all on function public\.studio_job_simple\(uuid,uuid\) from public, anon, authenticated/); assert.match(q, /pg_advisory_xact_lock/); assert.match(q, /'error','one_render'/); assert.equal((q.match(/^create or replace function/gm) || []).length, (q.match(/^revoke all on function/gm) || []).length); assert.match(R('tools/e2e/studio-world.mjs'), /'studio_axiom_20270101\.sql'/);
  const d = R('docs/AXIOM-ENGINE.md'); for (const k of [...C.AX.shape, ...C.AX.crest, ...C.AX.eyes, ...C.AX.worlds]) assert.ok(d.includes(k), 'the order for the engine names ' + k);
});
