'use strict';
/* 30 Dec 2026 (DECISIONS.md "The finished video is the approved one, moving"). A finished video took eight hours, stood still for seven of
   them without a word, and then showed other people, another kitchen and a phone with a screen glued onto it. What came of it:
     A  an approved job has a page of its own: what was approved, with an address for every file, the exact words, the voice
     B  its rules: every approved picture is a first frame, one shot one short clip, "busy" means only that clip again, now and in this chat
     C  the phone with the app is one picture, never a screen laid over another
     D  a preview brings its words, a finished video answers its own questions
     E  "stuck" with why; a clock that counts words, not visits; the page and the tile say it and do not spin
     F  what the person pastes is in their own words and whole
     G  "Something is wrong": one tap, and the same job is made again from the approved pictures
     H  small things: upload_to, the report asks for what is known, nothing nags about credits
   Checked here: the rules (studio/connect-core.js), the REAL function file against tests/studio-world.cjs, the SQL's own guards and the
   pages' source. The SQL ran twice in a throwaway PostgreSQL. Fixture people only. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const CC = require('../studio/connect-core.js'), { world, withWorld, sendStills, CHECKED, FINISHED, WORDS, KEYS, BASE, LENA, MP4, JPG, mp4 } = require('./studio-world.cjs');
const FN = R('supabase/functions/studio-mcp/index.ts'), SQL = R('supabase/tx/studio_job_official_20261230.sql'), HO = R('studio/handoff.js'), SH = R('studio/ai-shelf.js'), CSS = R('studio/connect.css'), CORE = R('studio/connect-core.js');
const enc = encodeURIComponent, WEB = 'https://cdn.lena-kocht.example', TK = 'a'.repeat(43), ago = (m, now) => new Date((now || Date.now()) - m * 60000).toISOString();
const FOOD = { action: 'job_create', kind: 'food_video', title: 'Tomato rice bowl', steps: ['Rice', 'Tomatoes', 'Basil', 'Lemon'], bite: false, photo: false }, body = (src, name) => { const i = src.indexOf('  function ' + name + '('); assert.ok(i > 0, name); const e = src.indexOf('\n  }', i), one = src.indexOf('\n', i); return src.slice(i, /\}\s*$/.test(src.slice(i, one)) ? one : e + 4); };
const foodPay = () => CC.foodJobOf({ title: 'Tomato rice bowl', steps: ['Rice', 'Tomatoes', 'Basil', 'Lemon'], photo: true }, { lang: 'de', app: 'https://lowispike.com/ai/app-de.webp' });
const row = (pay, o) => Object.assign({ id: 'j-1', kind: 'food_video', title: 'Tomato rice bowl', state: 'approved', payload: CC.leanOf(pay), approved_at: ago(3), approved_by: 'person', only: true, reports: { preview: { voice: 'Ember', voice_id: 'v-1', voice_kind: 'fitting', words: WORDS } }, approved: { seconds: 40, preview: { name: 'preview.mp4', url: 'x' }, stills: pay.shots ? pay.shots.map(x => ({ name: x.file, url: 'x' })) : [{ name: 'still-1.png', url: 'x' }] } }, o || {});
const talk = o => CC.talkJobOf(Object.assign({ say: 'same', like: { id: 'V1', link: 'https://www.tiktok.com/@tom.example/video/1', said: 'one two three four five six', behaviour: 'calm, dry' } }, o || {}));
/* Lena made a job, sent her link, and its preview is back. ok: she tapped Approve */
async function begin(db, app, get, ok) {
  const job = (await app('session.lena.x', FOOD)).j.id, P = (await app('session.lena.x', { action: 'pass_open', job })).j.url; db.web['/off.mp4'] = [mp4({ more: 'official' }), 'video/mp4']; db.web['/off2.mp4'] = [mp4({ more: 'again' }), 'video/mp4'];
  const need = CC.fullOf(db.jobs[0].payload, null).shots.length; await sendStills(db, get, P, job, need); const r = await get(P + '/done?job=' + job + '&kind=preview' + CHECKED + '&voice=Ember&voice_kind=fitting&images=12&video_url=' + enc(WEB + '/final.mp4')); assert.equal(r.status, 200, JSON.stringify(r.j)); if (ok) assert.equal((await app('session.lena.x', { action: 'job_approve', id: job })).j.state, 'approved'); return { job, P, need };
}

/* ---------------- A ---------------- */
test('A: the page of an approved job holds only what the finished video needs: who approved what, every file, the words, the voice; no keys, no preview steps', () => {
  const pay = foodPay(), d = CC.passDoc(BASE, TK, { minutes: 180, keyed: false, jobs: [CC.jobItem(row(pay))] }), all = JSON.stringify(d);
  assert.equal(d.job.state, 'approved'); assert.match(d.now, /^APPROVED/); for (const k of ['steps', 'jobs', 'stay_connected', 'more_scripts']) assert.equal(d[k], undefined, k);
  assert.doesNotMatch(all, /stay_connected|\/key|access_token|FREE preview|source card|wait_for_ok|read_first|kind=preview/);
  assert.match(d.approval.by, /with the button Approve/); assert.ok(d.approval.at); assert.match(d.approval.covers, /No second yes is needed/); assert.match(d.approval.ask_first, /in one message/);
  const m = d.approved_material, at = BASE + '/functions/v1/studio-mcp/go/' + TK; assert.equal(m.stills.length, pay.shots.length); m.stills.forEach((x, i) => { assert.equal(x.n, i + 1); assert.equal(x.url, at + '/file/still-' + (i + 1) + '.png'); });
  assert.equal(m.preview_video, at + '/file/preview.mp4'); assert.equal(m.spoken_words, WORDS); assert.equal(m.voice.name, 'Ember'); assert.equal(m.missing, undefined, 'nothing is missing, so nothing is said about it');
  assert.equal(d.send_back.by_address, at + '/done?kind=official&video_url='); assert.match(d.send_back.or_upload, /\/put\?name=official\.mp4$/); assert.match(d.send_back.then, /uploaded=official\.mp4$/); assert.deepEqual(d.check_official.map(x => x.key), ['pictures', 'words', 'voice', 'phone', 'whole']);
  /* fourteen pictures with a whole address each are most of it. A talking video, one picture, stays under 6 KB.
     31 Dec 2026: under 9.5 KB like the food video: the words of every part and how each is checked stand here now. */
  assert.ok(all.length < 10000 /* 1 Jan 2027, night: how to write to somebody who hardly reads stands on it too. Before: 9500 */, 'food: ' + all.length); const t = JSON.stringify(CC.passDoc(BASE, TK, { jobs: [CC.jobItem(row(talk(), { kind: 'talk_video' }))] })); assert.ok(t.length < 9500, 'talk: ' + t.length);
  const before = JSON.stringify(CC.passDoc(BASE, TK, { minutes: 180, jobs: [CC.jobItem(row(pay, { state: 'queued', approved_at: null, reports: {}, approved: null }))] })); assert.ok(all.length < before.length, 'shorter than the page before the yes');
});
test('A: what is not there is said in one plain line, and so is where to take it from', () => {
  const pay = foodPay(), r = row(pay, { reports: { preview: {} } }); r.approved.stills.splice(2, 1); const m = CC.passDoc(BASE, TK, { jobs: [CC.jobItem(r)] }).approved_material;
  assert.match(m.missing, /still-3/); assert.match(m.missing, /preview_video/); assert.match(m.missing, /never make new ones/); assert.match(m.missing, /words/i); assert.equal(m.spoken_words, undefined);
  /* nobody speaks in a text video: nothing is missing there */
  const mute = CC.passDoc(BASE, TK, { jobs: [CC.jobItem(row(talk({ say: 'typed', text: 'When the fridge is empty', format: 'text' }), { kind: 'talk_video', reports: { preview: {} } }))] }); assert.equal(mute.approved_material.missing, undefined); assert.deepEqual(mute.check_official.map(x => x.key).filter(k => k === 'voice'), []);
});
test('A: at the function: every address on the page gives the file, also a part of it and only its head, and nothing else of the job', async () => {
  const db = world();
  await withWorld(db, async ({ app, get, raw, said }) => {
    const { job, P, need } = await begin(db, app, get, true), d = (await get(P)).j, m = d.approved_material; assert.equal(d.job.id, job); assert.equal(m.stills.length, need); assert.equal(m.spoken_words, WORDS);
    for (const x of m.stills) { const f = await raw(new Request(x.url)); assert.equal(f.status, 200, x.url); assert.match(f.headers.get('content-type'), /^image\//); assert.ok((await f.arrayBuffer()).byteLength > 100); }
    const v = await raw(new Request(m.preview_video)); assert.equal(v.status, 200); assert.equal(Buffer.compare(Buffer.from(await v.arrayBuffer()), MP4), 0, 'the very file');
    const part = await raw(new Request(m.preview_video, { headers: { range: 'bytes=0-9' } })); assert.equal(part.status, 206); assert.equal((await part.arrayBuffer()).byteLength, 10); const head = await raw(new Request(m.preview_video, { method: 'HEAD' })); assert.equal(head.status, 200); assert.equal((await head.arrayBuffer()).byteLength, 0);
    for (const bad of ['/file/nothing.png', '/file/..%2Fx.png']) assert.ok((await raw(new Request(P + bad))).status >= 400, bad);
    /* the same facts for an assistant that asks for the state only */
    const s = (await get(P + '/status?job=' + job)).j; assert.equal(s.approved, true); assert.deepEqual(s.approved_material, m); assert.deepEqual(s.make, d.make); assert.deepEqual(s.check_official, d.check_official); assert.equal(said.length, 0, 'nothing is logged');
  });
  /* and for one that is connected with tools */
  const j = CC.jobItem(row(foodPay())), o = CC.officialItem(j); assert.equal(o.approved_material.spoken_words, WORDS); assert.equal(o.approved_material.stills.length, j.approved.stills.length); assert.ok(CC.officialPart('', j).make.length >= 6);
  assert.match(FN, /if \(act === "file"\) return await fileOut\(req, uid, job, name\);/);
});

/* ---------------- B, C ---------------- */
test('B: the rules of the finished video: the approved pictures move, nothing is made up, a clip that is refused does not stop the rest, and it happens now', () => {
  const pay = foodPay(), j = CC.jobItem(row(pay)), r = CC.officialPart('', j).make.join('\n');
  assert.match(r, /FIRST FRAME of its shot/); assert.match(r, /Never make new sheets of the person, the dish or the place/); assert.match(r, /ONE SHOT, ONE SHORT CLIP/); assert.match(r, /wait a minute and ask for only that clip again, shorter; the others go on/); assert.match(r, /failed 4 times\? Take its approved picture with a slow push in and count it in stills_used/);
  assert.match(r, /NOW, IN THIS CHAT\. Not later and not by a scheduled task/); assert.match(r, /-b:v \d{4}k -maxrate \d{4}k -bufsize \d{4,5}k\. Never more than 60 MB/); assert.match(r, /as long as the voice \(about 40 seconds\)/); assert.match(r, /No single clips into the chat/); assert.match(r, /told over the pictures: nobody in them speaks/);
  const t = CC.officialPart('', CC.jobItem(row(talk(), { kind: 'talk_video' }))).make.join('\n'); assert.match(t, /first frame/i); assert.doesNotMatch(t, /nobody in them speaks/); assert.match(JSON.stringify(CC.officialPart(BASE + '/x', j)), /stuck/);
});
test('C: the phone with the app on it is one picture from the picture maker, asked about in the preview and in the finished video', () => {
  const p = CC.fullOf(CC.leanOf(foodPay()), null), n = CC.phoneShot(p); assert.ok(n > 0); assert.equal(CC.phoneShot(CC.leanOf(foodPay())), n, 'also from the short form the database keeps');
  assert.match(p.rules.join('\n'), /ONE picture, made in one go by your picture maker with payload\.app\.picture as a reference/); assert.ok(CC.checksOf(p, null).some(c => c.key === 'phone')); assert.ok(CC.officialChecksOf(p).some(c => c.key === 'phone'));
  const none = Object.assign({}, p, { app: null, shots: p.shots.map(x => Object.assign({}, x, { phone: undefined })) }); assert.ok(!CC.officialChecksOf(none).some(c => c.key === 'phone'), 'no app, no question about it');
  assert.match(CC.officialPart('', CC.jobItem(row(foodPay()))).make.join('\n'), new RegExp('Shot ' + n + ' is the phone[^\\n]*Never lay a screen over it'));
});

/* ---------------- D ---------------- */
test('D: a preview that speaks brings its words, a finished video answers five questions; only the missing thing is asked for', async () => {
  const db = world();
  await withWorld(db, async ({ app, get }) => {
    const job = (await app('session.lena.x', FOOD)).j.id, P = (await app('session.lena.x', { action: 'pass_open', job })).j.url, need = CC.fullOf(db.jobs[0].payload, null).shots.length, at = P + '/done?job=' + job + '&kind=preview&video_url=' + enc(WEB + '/final.mp4'); await get(P); await sendStills(db, get, P, job, need);
    let r = await get(at + CHECKED.replace(/&words=[^&]*/, '')); assert.equal(r.status, 409); assert.equal(r.j.error, 'words_missing'); assert.match(JSON.stringify(r.j), /words=/); assert.equal(db.jobs[0].state, 'working', 'not taken yet');
    r = await get(at + '&words=' + enc(WORDS)); assert.equal(r.j.error, 'not_checked_yet'); r = await get(at + CHECKED); assert.equal(r.status, 200); assert.equal(db.jobs[0].reports.preview.words, WORDS);
    assert.doesNotMatch(String(r.j.not_told_yet || ''), /credit|money/i, 'nobody is asked for a bill they do not know');
    await app('session.lena.x', { action: 'job_approve', id: job }); db.web['/off.mp4'] = [mp4({ more: 'o' }), 'video/mp4']; const off = P + '/done?job=' + job + '&kind=official&video_url=' + enc(WEB + '/off.mp4');
    r = await get(off + '&checked=pictures,words'); assert.equal(r.status, 409); assert.deepEqual((r.j.questions || []).map(q => q.key || q).map(String).length, 3); r = await get(off + FINISHED + '&images=1&videos=9&stills_used=2'); assert.equal(r.status, 200); assert.equal(db.jobs[0].state, 'official_ready'); assert.equal(db.jobs[0].reports.official.stills_used, 2);
  });
  assert.match(SQL, /pg_column_size\(reports\) <= 16000/); assert.ok(CC.LIMITS.words >= 2000 && CC.LIMITS.words <= 4000);
  const long = 'word '.repeat(600); assert.ok(CC.reportOf({ words: long }).words.length <= CC.LIMITS.words);
});

/* ---------------- E ---------------- */
test('E: the clock counts words, not visits: ten quiet minutes and "stuck" are a stop, opening the link and nothing else is not a start', () => {
  const now = Date.parse('2026-12-30T12:00:00Z'), a = m => ago(m, now), b = o => CC.barOf(Object.assign({ id: 'j', state: 'approved', created_at: a(90), approved_at: a(60), official_started_at: a(50), seen_at: a(0.2) }, o), now);
  let x = b({ progress: { stage: 'video', at: a(3), by: 'say', done: 4, of: 14 } }); assert.deepEqual([x.on, x.stopped, x.quiet, x.why], [true, false, 0, '']);
  x = b({ progress: { stage: 'video', at: a(11), by: 'say' } }); assert.equal(x.stopped, true); assert.ok(x.quiet >= 660, 'it looked in 12 seconds ago, that is no word: ' + x.quiet);
  x = b({ progress: { stage: 'stuck', was: 'video', why: 'The clips do not come.', at: a(1), by: 'say' } }); assert.deepEqual([x.on, x.stopped, x.stage, x.why], [true, true, 'video', 'The clips do not come.']);
  x = b({ official_started_at: a(5), progress: { stage: 'picked_up', at: a(5), by: 'open' } }); assert.deepEqual([x.on, x.opened, x.stopped], [false, true, false]); x = b({ official_started_at: a(3), progress: { stage: 'picked_up', at: a(3), by: 'open' } }); assert.equal(x.on, true, 'four minutes are given');
  x = b({ official_started_at: a(5), progress: { stage: 'picked_up', at: a(5) } }); assert.equal(x.opened, true, 'a row of the older database: both times are the same'); x = b({ official_started_at: a(5), progress: { stage: 'picked_up', at: a(4.5), by: 'say' } }); assert.equal(x.opened, false, 'it said so itself');
});
/* 31 Dec 2026: the limit of an hour is a break: it rings nobody and has its own page (six-clips-20261231). Before: every stop rang once. */
test('E: "stuck" at the function: kept with why, the phone is told once for a stop, and the next word clears it', async () => {
  const { webcrypto: C } = require('crypto'), kp = await C.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']), dh = await C.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const b64 = b => Buffer.from(b).toString('base64url'); KEYS.N1_VAPID_JWK = JSON.stringify(await C.subtle.exportKey('jwk', kp.privateKey)); KEYS.N1_VAPID_PUB = b64(await C.subtle.exportKey('raw', kp.publicKey));
  const db = world(), wait = () => new Promise(r => setTimeout(r, 60)); db.phones = [{ endpoint: 'https://web.push.apple.com/abc', p256dh: b64(await C.subtle.exportKey('raw', dh.publicKey)), auth: b64(C.getRandomValues(new Uint8Array(16))), lang: 'en', tz: 'UTC', tzo: 0, qs: 0, qe: 0 }];
  try {
    await withWorld(db, async ({ app, get }) => {
      const { job, P } = await begin(db, app, get, true); await wait(); let n0 = db.pushed.length; const say = (st, x) => get(P + '/progress?job=' + job + '&stage=' + st + (x || ''));
      await say('video', '&done=3&of=14'); await wait(); /* 31 Dec 2026, 13:38: the first word after the OK says "it has your yes", once */ assert.ok(db.pushed.length <= n0 + 1); n0 = db.pushed.length; let r = await say('stuck', '&why=' + enc('The clips do not come.')); assert.equal(r.status, 200); await wait(); assert.equal(db.pushed.length, n0 + 1, 'told once');
      const me = (await app('session.lena.x', { action: 'jobs_pull' })).j.jobs[0], x = CC.barOf(me, Date.now()); assert.deepEqual([x.stopped, x.why, x.stage], [true, 'The clips do not come.', 'video']);
      await say('stuck', '&why=' + enc('Still nothing.')); await wait(); assert.equal(db.pushed.length, n0 + 1, 'the same stop rings nobody twice'); await say('video', '&done=4&of=14'); assert.equal(CC.barOf(db.jobs[0], Date.now()).stopped, false);
    });
  } finally { delete KEYS.N1_VAPID_JWK; delete KEYS.N1_VAPID_PUB; }
  for (const w of ['blocked', 'cannot continue', 'waiting for user']) assert.ok(typeof CC.stageOf(w) === 'string', w); assert.equal(CC.stageOf('blocked'), 'stuck'); assert.match(SQL, /told < 3/); assert.match(FN, /if \(r\?\.tell === true && cap !== "hour"\) await toPhones\(uid,/); assert.match(FN, /async function toPhones\([\s\S]{0,900}quiet\(local\(now, p\.tz, p\.tzo\)\.h/, 'never at night');
});
test('E: the page and the tile of a video that stopped: no spinner, no clock, no "a little longer"; what it said, one button, what is there', () => {
  const st = body(HO, 'stopHTML'); assert.doesNotMatch(st, /SPIN|hoClock|ho-bar|ho-steps|pgLate/); assert.match(st, /lead\(C\.headOf\(b\)\)/); assert.equal(CC.headOf({ stopped: true, why: 'x', quiet: 0 }), 'pgStop'); assert.match(st, /esc\(C\.whySay\(b\.why, L\)\)/ /* 31 Dec 2026: one known reason is said in their language. Before: b.why */); assert.match(st, /t\('pgHere'\)/); assert.match(st, /goPart\(j\)/); assert.match(st, /if \(!b\.stopped\) return lead\('pgOpened'\)/);
  assert.match(body(HO, 'makeHTML'), /if \(b\.stopped \|\| b\.opened\) return stopHTML\(j, b\);/); assert.match(body(HO, 'goBtn'), /data-ho="open" href="' \+ esc\(H\.open\)/); /* 1 Jan 2027, night: through the page "Copied! Now paste it", before: copy(); openApp(e); */ assert.match(HO, /if \(k === 'open'\) \{ var mg = ST; give\(e, textOf\(job\(\)\), \{onOpen: function \(\) \{ if \(ST !== mg\) return; ST\.went = true; toldIt\(true\);/, 'the tap copies the text and opens (30 Dec 2026: and the page remembers that the person went)');
  assert.match(body(HO, 'tock'), /x\.stopped \|\| x\.opened \|\| x\.wait \|\| x\.silent\) \{ paint\(\); return address\(\); \}/); assert.match(body(HO, 'line'), /C\.newsOf\(b, L\)/); /* late: newsOf says a break, a stop and silence in the same words (tests/studio-report-20261231). Before: headOf here. */
  assert.match(SH, /\(stop \? '' : '<span class="cs-aib">/, 'no bar and no clock on the tile'); assert.doesNotMatch(SH.slice(SH.indexOf('function tile'), SH.indexOf('function nextOf')), /cs-aiw"><span class="st-spin/, 'and no spinner where nobody began'); assert.doesNotMatch(SH, /age\(j\) < FRESH && !idle/);
});

/* ---------------- F ---------------- */
test('F: what the person pastes: their own words, everything in it, in three languages, with the link at the end', () => {
  const u = 'https://db.example/go/x'; for (const l of ['en', 'de', 'es']) {
    const go = CC.goSay(l, u), fix = CC.goSay(l, u, true), on = CC.onSay(l, u); assert.equal(new Set([go, fix, on, CC.passSay(l, u, true)]).size, 4, l);
    for (const x of [go, fix, on]) { assert.ok(x.trim().endsWith(u), x); assert.ok(x.length < 700, l + ' ' + x.length); assert.doesNotMatch(x, /MCP|token|queue|job_|payload|\{|—/i, x); assert.ok(x.length > u.length + 60, 'more than "go on"'); }
  }
  assert.match(CC.goSay('en', u), /approve/i); assert.match(CC.goSay('de', u), /freigegeben|Vorschau/i); assert.match(CC.goSay('es', u), /vista previa|aprob/i);
  assert.match(body(HO, 'textOf'), /C\.goSay\(L, ST\.url, !!redo\(j\)\)/); assert.match(body(HO, 'textOf'), /C\.onSay\(L, ST\.url\)/);
});

/* ---------------- G ---------------- */
test('G: "Something is wrong": the same job goes back to approved with what is wrong, the page says exactly that, the old video stays, both bills count', async () => {
  const db = world();
  await withWorld(db, async ({ app, get, raw }) => {
    const { job, P } = await begin(db, app, get, true), off = (f, x) => get(P + '/done?job=' + job + '&kind=official' + FINISHED + '&video_url=' + enc(WEB + f) + x), redo = (b, who) => app(who || 'session.lena.x', Object.assign({ action: 'job_redo', id: job }, b));
    assert.equal((await redo({ why: ['look'] })).status, 409, 'only a finished one'); assert.equal((await off('/off.mp4', '&images=1&videos=9&credits=90')).status, 200); assert.equal((await app('session.lena.x', { action: 'jobs_pull' })).j.can.redo, true, 'the page asks the server whether it can');
    for (const b of [{}, { why: [] }, { why: ['drop table'] }]) assert.equal((await redo(b)).status, 400, JSON.stringify(b)); assert.equal((await redo({ why: ['look'] }, 'session.ana.x')).status, 403); assert.equal(db.jobs[0].state, 'official_ready');
    let r = await redo({ why: ['phone', 'other'], note: 'The bowl has\n another   colour <b>' }); assert.equal(r.status, 200); assert.deepEqual([r.j.state, r.j.n], ['approved', 1]); assert.equal(db.jobs[0].official_started_at, null); assert.equal(db.jobs[0].progress, null); assert.ok(db.jobs[0].files.some(f => f.of === 'official'), 'the video stays until the next one is here');
    /* the same link, no new one, says what to do */
    const d = (await get(P)).j, w = d.fix.what.join(' '), n = CC.phoneShot(db.jobs[0].payload); assert.match(d.now, /came back for a correction/); assert.match(d.approval.by, /with the button Make it again/); assert.match(w, new RegExp('The phone in shot ' + n)); assert.match(d.fix.in_their_words, /^The bowl has another colour/); assert.doesNotMatch(d.fix.in_their_words, /[<>\n]/); assert.match(d.fix.keep, /Everything else stays exactly as it is/); assert.equal((await raw(new Request(d.fix.the_video_before))).status, 200);
    assert.equal((await off('/off2.mp4', '&images=1&videos=1&credits=10')).status, 200); const me = (await app('session.lena.x', { action: 'jobs_pull' })).j.jobs[0]; assert.equal(me.state, 'official_ready'); assert.equal(me.files.filter(f => f.of === 'official').length, 1, 'the new one took its place'); const bill = CC.billOf(me.reports, 'official'); assert.deepEqual([bill.images, bill.videos, bill.credits], [2, 10, 100]);
    for (let i = 2; i <= CC.REDO.max; i++) { assert.equal((await redo({ why: ['look'] })).j.n, i); assert.equal((await off(i % 2 ? '/off2.mp4' : '/off.mp4', '')).status, 200); } r = await redo({ why: ['look'] }); assert.equal(r.status, 429); assert.equal(r.j.error, 'limit'); assert.equal(CC.REDO.max, 5);
  });
});
test('G: the page behind the button: big choices, words only for "something else", the server is asked first, an older server shows no button', () => {
  const c = body(HO, 'canRedo'), w = body(HO, 'wrongHTML'), t = body(HO, 'wtap'); assert.match(c, /ST\.can\.redo && j && j\.state === 'official_ready'/); assert.match(body(HO, 'doneHTML'), /canRedo\(j\) \? /); assert.match(HO, /can: \{\}, wrong: null/); assert.match(w, /aria-pressed="' \+ on/); assert.match(w, /k !== 'phone' \|\| \(j\.payload && j\.payload\.app\)/); assert.match(w, /maxlength="' \+ C\.REDO\.note/); assert.match(w, /\{off: !ok \|\| w\.busy\}/);
  /* 30 Dec 2026, later: the request is put together first, because one that needs more video than the week has left asks a second time (sure). Before: written inside CN.call(...). */
  assert.match(t, /rb = \{action: 'job_redo', id: j\.id, why: w\.why, note: note\};/); assert.match(t, /over > 0 && !w\.sure\) \{ w\.sure = true; return wpaint\(\); \}/); assert.match(t, /CN\.call\(rb\)\.then/); assert.match(t, /=== 'limit' \? 'rdMax' : 'hoFail'/); assert.match(t, /delete o\[j\.id \+ ':official'\]/, 'the next one is announced too'); assert.match(body(HO, 'againHTML'), /hand\(j, 'hoJ3o'\)/); assert.match(body(HO, 'againHTML'), /t\('rdOld'\)/);
  assert.match(CSS, /\.ho \.ho-pick\{[^}]*min-height:60px/); assert.match(CSS, /\.ho-pick i\{[^}]*border-radius:9px/, 'a square, not a circle'); assert.match(CSS, /\.ho \.ho-note\{[^}]*text-transform:none/); assert.match(R('studio/box-pages.css'), /#pg-handoff,#pg-handoff-wrong/);
  assert.match(R('studio/connect.js'), /can: j\.can \|\| \{\}/);
});

/* ---------------- H ---------------- */
test('H: one name gives one address under one name, several give a list; the report asks for what is known', async () => {
  const db = world(); await withWorld(db, async ({ app, get }) => {
    const job = (await app('session.lena.x', FOOD)).j.id, P = (await app('session.lena.x', { action: 'pass_open', job })).j.url; let r = (await get(P + '/put?job=' + job + '&name=preview.mp4')).j; assert.equal(r.upload_to, r.put_to['preview.mp4']); assert.ok(/^https:/.test(r.upload_to)); r = (await get(P + '/put?job=' + job + '&name=still-1.png&name=still-2.png')).j; assert.equal(r.upload_to, undefined); assert.equal(Object.keys(r.put_to).length, 2);
  });
  assert.match(CORE, /var REPORT_ASK = 'Say what you really used, and only what you know:/);
});

/* ---------------- the words, the database, and who is named ---------------- */
test('the new words: three languages, plain, no dash, no name of anybody else', () => {
  for (const k of ['pgStop', 'pgWhy', 'pgNoWhy', 'pgSilent', 'pgGo', 'pgGoS', 'pgHere', 'pgOpened', 'rdGo', 'rdQ', 'rd_look', 'rd_phone', 'rd_sound', 'rd_other', 'rdNote', 'rdAgain', 'rdKeep', 'rdLead', 'rdOld', 'rdMax', 'ntStop', 'ntStopB']) {
    const w = CC.TX[k]; assert.ok(Array.isArray(w) && w.length === 3, k); assert.equal(new Set(w).size, 3, k); for (const x of w) { assert.ok(x.trim(), k); assert.doesNotMatch(x, /MCP|token|server|queue|encode|assistant|assistent|—|–/i, k + ': ' + x); assert.ok(!x.includes(CC.HELPER.name), k + ': the name comes in through {n}'); }
  }
  assert.equal(CC.TX.pvOkTell, undefined, 'the older wording is gone, not kept beside the new one');
});
test('the database: service role only, safe to run twice, and the function of the day before works on with it', () => {
  for (const f of ['studio_job_seen(uuid,uuid,boolean)', 'studio_job_progress(uuid,uuid,text,integer,integer,integer,text)', 'studio_job_deliver(uuid,uuid,text,jsonb,jsonb)', 'studio_job_redo(uuid,uuid,jsonb,integer)']) { assert.ok(SQL.includes('revoke all on function public.' + f + ' from public, anon, authenticated;'), f); assert.ok(SQL.includes('grant execute on function public.' + f + ' to service_role;'), f); }
  assert.equal((SQL.match(/security definer set search_path = ''/g) || []).length, 4); assert.match(SQL, /drop constraint if exists studio_assistant_jobs_notes/); assert.match(SQL, /drop function if exists public\.studio_job_progress\(uuid,uuid,text,integer,integer,integer\);/); assert.match(SQL, /p_why text default null/, 'six arguments still do'); assert.match(SQL, /notify pgrst, 'reload schema'/);
  assert.match(SQL, /j\.state = 'official_ready' for update/, 'only a finished one is sent back'); assert.match(SQL, /'official_started_at'|official_started_at = null/); assert.doesNotMatch(SQL, /\bto (anon|authenticated)\b|disable row level security/i);
});
