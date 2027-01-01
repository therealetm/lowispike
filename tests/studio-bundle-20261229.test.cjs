'use strict';
/* tests/studio-bundle-20261229.test.cjs (29 Dec 2026, evening): the assistant gets what the rules assume (DECISIONS.md).
   Two real runs went wrong. A talking video "in the same place and framing as the reference" was made by somebody who never got to see
   the reference; and a free preview hung for 48 minutes in an encode that could not end, while nobody heard a word. Here: the picture,
   the place, the framing and the length go along; the encode recipe is a tested one; a film is looked at before it is taken; pictures
   come before the film; ten minutes of silence show; a name can be used twice; a job has one address for its whole life.
   No network, no browser. Fixture people only. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const ROOT = path.join(__dirname, '..'), R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const CC = require('../studio/connect-core.js'), RC = require('../studio/remix-core.js'), { mp4, box, world, withWorld, sendStills, CHECKED, WORDS, LENA, BASE, F, MP4, JPG } = require('./studio-world.cjs');
const FN = R('supabase/functions/studio-mcp/index.ts'), SQL = R('supabase/tx/studio_pass_one_link_20261229.sql'), HO = R('studio/handoff.js'), SH = R('studio/ai-shelf.js'), CSS = R('studio/connect.css'), HUB = R('studio/hub.css');
const ITEM = p => CC.jobItem({ id: 'j', kind: 'talk_video', state: 'queued', title: 'x', payload: p, inputs: [] });
const enc = encodeURIComponent, WEB = 'https://cdn.lena-kocht.example', LINK = 'https://www.tiktok.com/@tom/video/7000000000000000001', PIC = BASE + '/storage/v1/object/public/media/tiktok/7000000000000000001.jpg';
const read = b => (at, n) => Promise.resolve(b.subarray(at, at + n)), look = b => CC.filmOf(b.length, read(b)), words = n => Array.from({ length: n }, (x, i) => 'word' + i).join(' ');
const TALK = o => ({ action: 'job_create', kind: 'talk_video', title: 'Lunch at home', text: '', say: 'same', lang: 'de', like: Object.assign({ id: 'V1', link: LINK, creator: 'Tom', hook: 'Stop buying lunch.', said: words(180) }, o || {}) });
const FOOD = { action: 'job_create', kind: 'food_video', title: 'Meal prep bowls', steps: ['Rice', 'Chicken', 'Greens'], bite: false, photo: false };

/* ---------------- 1. the reference: a picture, the place, the framing, the length ---------------- */
test('a talking video gets the picture of the reference among its files, also when the job brought none', async () => {
  const db = world(); db.covers[LINK] = PIC;
  await withWorld(db, async ({ app, get, said }) => {
    const job = (await app('session.lena.x', TALK())).j.id, P = (await app('session.lena.x', { action: 'pass_open', job })).j.url;
    const one = await get(P), j = one.j.jobs[0]; assert.ok(j.inputs.includes('reference.jpg')); const inputs = (await get(P + '/part?job=' + job + '&name=inputs')).j.inputs; assert.equal(inputs.find(x => x.name === 'reference.jpg').url, PIC);
    assert.equal(j.payload.like.picture, PIC); assert.match(one.j.steps[1], /watch the reference \(payload\.like\.link; its picture is in inputs\)/); /* night: watched, not only looked at, for how the person there behaves. Before: "look at the reference in inputs". */ assert.match(one.j.steps[1], /BEFORE you make any picture/);
    const s = await get(P + '/script?id=nope'); assert.equal(s.status, 404); assert.equal(said.length, 0);
  });
  /* only our own copy of a cover or YouTube's own picture of that very video; never any address a job happens to name */
  assert.equal(CC.pictureOf(PIC, ''), PIC); assert.equal(CC.pictureOf('https://evil.example/storage/v1/object/public/media/tiktok/1.jpg.html', ''), ''); assert.equal(CC.pictureOf('javascript:alert(1)', ''), ''); assert.match(CC.pictureOf('', 'https://youtube.com/shorts/abcdefghijk'), /^https:\/\/i\.ytimg\.com\/vi\/abcdefghijk\//);
  assert.equal(CC.refName(PIC), 'reference.jpg');
});
test('without any picture nobody guesses: the rules say to open the link, and to ask one question when that is not possible', () => {
  const p = CC.talkJobOf({ say: 'same', like: { id: 'V1', link: LINK, said: words(40) } }), all = p.rules.join('\n'); assert.equal(p.like.picture, ''); assert.match(all, /NAME IT BEFORE YOU DRAW IT/); assert.match(all, /ask your person ONE question/i); assert.ok(!p.inputs.some(n => /^reference/.test(n)));
});
test('the source card of a talking video asks for place, framing, camera, hands, light and clothes; no step names a part this job does not have', () => {
  const p = CC.talkJobOf({ say: 'same', like: { id: 'V1', link: LINK, said: words(40), picture: PIC, first_frame: 'Sits in a parked car at night.' } }), f = p.source_card.fields.join('\n');
  for (const w of ['place', 'framing', 'camera', 'hands', 'light', 'clothes']) assert.match(f, new RegExp('^' + w, 'm'), w); assert.equal(p.like.first_frame, 'Sits in a parked car at night.');
  const d = CC.passDoc(BASE, 'a'.repeat(43), { minutes: 180, jobs: [ITEM(p)] }), text = JSON.stringify(d), whole = ITEM(p).payload; assert.doesNotMatch(d.steps.join(' ') + d.jobs[0].now + p.rules.join(' '), /payload\.(shots|scripts)\b/);
  for (const k of (text.match(/payload\.([a-z_]+)/g) || []).map(x => x.slice(8))) assert.ok(k in whole, 'a part that is named is there: payload.' + k);
});
test('place, framing and clothes are asked for before a preview is taken; without a reference only what can be asked', async () => {
  assert.deepEqual(ITEM(CC.talkJobOf({ say: 'same', like: { id: 'V1', link: LINK, said: words(40) } })).payload.check.map(q => q.key), ['person', 'place', 'framing', 'behaviour', 'broll', 'no_magic_props', 'clothes', 'real']); /* 31 Dec 2026 (late): 'no_magic_props'. Before: without it. */ /* 31 Dec 2026: and its B-rolls. Before: without 'broll'. */ /* night: and how the person there behaves. Before: without 'behaviour'. */ assert.deepEqual(ITEM(CC.talkJobOf({ say: 'typed', text: 'My granola lasts all week.' })).payload.check.map(q => q.key), ['person', 'clothes', 'real']);
  const db = world(); db.web['/talk.mp4'] = [mp4({ sec: 70 }), 'video/mp4'];
  await withWorld(db, async ({ app, get }) => {
    const job = (await app('session.lena.x', TALK())).j.id, P = (await app('session.lena.x', { action: 'pass_open', job })).j.url, at = k => P + '/done?job=' + job + '&kind=preview&checked=' + k + '&words=' + enc(WORDS) /* 30 Dec 2026: a preview that speaks brings its words. Before: without them. */ + '&video_url=' + enc(WEB + '/talk.mp4'); await get(P);
    let r = await get(at('person,place,framing,behaviour,clothes,real')); assert.equal(r.status, 409); assert.deepEqual([r.j.ok, r.j.error, r.j.pictures_needed], [false, 'not_checked_yet', 1], 'its picture first'); await sendStills(db, get, P, job, 1);
    r = await get(at('person,real')); assert.equal(r.status, 409); assert.ok(['place', 'framing', 'clothes'].every(k => JSON.stringify(r.j.questions).includes(k))); assert.equal(db.jobs[0].state, 'working');
    r = await get(at('person,place,framing,clothes,real')); assert.deepEqual([r.status, r.j.questions.map(q => q.key)], [409, ['behaviour', 'broll', 'no_magic_props']]); /* 31 Dec 2026: 'broll' */ r = await get(at('person,place,framing,behaviour,broll,no_magic_props,clothes,real')); assert.equal(r.status, 200); assert.equal(r.j.state, 'preview_ready');
  });
});
test('the length is the length of what is said (or of the original), never a fixed 30 seconds', () => {
  const of = o => CC.talkJobOf(Object.assign({ say: 'same', seconds: 30, like: { id: 'V1', link: LINK, said: words(180) } }, o)).seconds;
  assert.equal(of({}), 72, '180 words'); assert.equal(of({ like: { id: 'V1', link: LINK, said: words(180), seconds: 67 } }), 67, 'the original\'s own length'); assert.equal(of({ say: 'typed', text: words(50), like: null }), 20); assert.equal(of({ like: { id: 'V1', link: LINK, said: '' } }), 30, 'nothing known: what the page said'); assert.equal(of({ like: { id: 'V1', link: LINK, said: words(400) } }), CC.FILM.longest);
  assert.equal(CC.LIMITS.jobSaid, RC.LIMITS.jobWords, 'the page sends as many words as the server keeps'); assert.match(R('studio/remix.js'), /thumb: thumbFor\(card\), seen: d\.read, words: d\.words/); assert.match(R('studio/index.html'), /thumb: thumbOf,/);
});

/* ---------------- 2. the encode ---------------- */
test('the recipe an assistant gets works as written: every still one finite piece, and the film is exactly as long as the voice', () => {
  const e = CC.encodeOf(CC.talkJobOf({ say: 'typed', text: 'Dinner in ten minutes.' })), all = CC.talkJobOf({ say: 'typed', text: 'x y z' }).rules.join('\n');
  assert.match(all, /NEVER combine "-loop 1" with zoompan d=/); assert.doesNotMatch(e.each_picture + e.then_join, /-loop/); assert.deepEqual([e.width, e.height, e.fps, e.aim_mb, e.max_mb, e.encoding_minutes_max], [1080, 1920, 30, 25, 60, 3]);
  if (cp.spawnSync('ffmpeg', ['-version']).status !== 0) return;      /* a machine without ffmpeg checks the words only */
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lowi-encode-')), sh = c => { const r = cp.spawnSync('bash', ['-c', c], { cwd: dir, timeout: 60000, encoding: 'utf8' }); assert.equal(r.status, 0, c.slice(0, 80) + ' ' + r.stderr.slice(-300)); return r.stdout; }, cmd = t => t.slice(t.indexOf('ffmpeg'));
  try {
    sh('ffmpeg -nostdin -v error -y -f lavfi -i "sine=frequency=220:duration=2.6" voice.mp3; ffmpeg -nostdin -v error -y -f lavfi -i "testsrc=size=540x960:duration=0.1:rate=10" -frames:v 1 still-1.png'); const sec = Number(sh('ffprobe -v error -show_entries format=duration -of csv=p=0 voice.mp3')), total = Math.round(sec * 30), half = Math.floor(total / 2);
    sh(cmd(e.each_picture).replace(/\bF\b/g, String(half))); sh(cmd(e.each_picture).replace(/\bF\b/g, String(total - half)).replace('seg-1.mp4', 'seg-2.mp4')); fs.writeFileSync(path.join(dir, 'list.txt'), "file 'seg-1.mp4'\nfile 'seg-2.mp4'\n"); sh(cmd(e.then_join).replace('<seconds of the voice>', String(sec)).replace(/\.mp4\.?$/, '.mp4'));
    const b = fs.readFileSync(path.join(dir, 'preview.mp4')), len = Number(sh('ffprobe -v error -show_entries format=duration -of csv=p=0 preview.mp4')); assert.ok(Math.abs(len - sec) <= 0.1, len + ' for ' + sec);
    return look(b).then(film => { assert.deepEqual([film.whole, film.width, film.height, film.sound], [true, 1080, 1920, true]); assert.ok(Math.abs(film.sec - sec) <= 0.1); return look(b.subarray(0, b.length - 9000)); }).then(cut => assert.equal(cut.whole, false, 'the same film with its end cut off'));
  } finally { setImmediate(() => fs.rmSync(dir, { recursive: true, force: true })); }
});
test('looking into a film: whole or not, its length, its shape and its sound, from the first blocks alone', async () => {
  assert.deepEqual(await look(MP4), { whole: true, sec: 20, width: 1080, height: 1920, sound: true }); assert.equal((await look(mp4({ first: false, sec: 61.5 }))).sec, 61.5, 'the index at the end is fine'); assert.equal((await look(mp4({ sound: false }))).sound, false);
  assert.equal((await look(mp4({ moov: false }))).whole, false, 'an encode that was stopped'); assert.equal((await look(mp4().subarray(0, 700))).whole, false, 'an upload that broke off'); assert.equal((await look(Buffer.concat([mp4(), Buffer.alloc(40)]))).whole, true, 'zeros at the end harm nobody');
  assert.deepEqual((o => [o.width, o.height])(await look(mp4({ turned: true, width: 1080, height: 1920 }))), [1080, 1920], 'a film that lies on its side in the file and is turned by the player'); let asked = 0; const big = Buffer.concat([mp4({ first: true }).subarray(0, -box('mdat', Buffer.alloc(300)).length), box('mdat', Buffer.alloc(5e6))]);
  assert.equal((await CC.filmOf(big.length, (a, n) => { asked += n; return read(big)(a, n); })).whole, true); assert.ok(asked < 20000, 'five MB, ' + asked + ' bytes read');
  assert.equal((await look(Buffer.alloc(0))).whole, false); assert.equal((await look(Buffer.from('<!doctype html>'))).whole, false);
});
test('what is taken and what is not, in words and numbers a program can read', () => {
  const food = { workflow: 'food', flow: 'preview_first' }, talk = CC.talkJobOf({ say: 'same', like: { id: 'V1', link: LINK, said: words(150) } }), ok = { whole: true, sec: 45, width: 1080, height: 1920, sound: true }, MB = 1048576, no = (p, ph, size, f) => { const r = CC.filmGate(p, ph, size, f); return r && r.error; };
  assert.equal(no(food, 'preview', 9 * MB, ok), null); assert.equal(no(food, 'preview', 61 * MB, ok), 'preview_too_large'); assert.equal(no(food, 'official', 61 * MB, ok), null, 'the paid one may be larger'); assert.equal(no(food, 'official', 101 * MB, ok), 'official_too_large'); assert.equal(no(food, 'preview', MB, Object.assign({}, ok, { whole: false })), 'preview_not_complete');
  assert.equal(no(food, 'preview', MB, Object.assign({}, ok, { width: 1920, height: 1080 })), 'preview_wrong_shape'); assert.equal(no(food, 'preview', MB, Object.assign({}, ok, { sound: false })), 'preview_without_sound'); assert.equal(no(food, 'official', MB, Object.assign({}, ok, { sound: false })), null);
  assert.equal(no(talk, 'preview', MB, Object.assign({}, ok, { sec: 15 })), 'preview_wrong_length', 'half a script'); assert.equal(no(talk, 'preview', MB, Object.assign({}, ok, { sec: 67 })), null); assert.equal(no(food, 'preview', MB, null), null, 'could not be looked at: it counts as it is'); const r = CC.filmGate(food, 'preview', 61 * MB, null); assert.deepEqual([r.max_mb, r.got_mb], [60, 61]); assert.match(r.note, /The job is still open: send it again\./);
});
test('the function: a broken, too long, lying or silent preview is refused with its reason, the job stays at work, and the next try is taken', async () => {
  const db = world(), put = (n, o) => { db.web['/' + n + '.mp4'] = [mp4(o), 'video/mp4']; }; put('stopped', { moov: false }); put('endless', { sec: 400 }); put('lying', { width: 1920, height: 1080 }); put('silent', { sound: false });
  await withWorld(db, async ({ app, get, said }) => {
    const job = (await app('session.lena.x', FOOD)).j.id, P = (await app('session.lena.x', { action: 'pass_open', job })).j.url, D = P + '/done?job=' + job + '&kind=preview' + CHECKED; await get(P); await sendStills(db, get, P, job);
    for (const [n, e] of [['stopped', 'not_complete'], ['endless', 'wrong_length'], ['lying', 'wrong_shape'], ['silent', 'without_sound']]) {
      let r = await get(D + '&video_url=' + enc(WEB + '/' + n + '.mp4')); assert.equal(r.status, 422, n); assert.deepEqual([r.j.ok, r.j.error, r.j.state], [false, 'preview_' + e, 'working'], n); assert.ok(r.j.note.length > 30);
      db.files[LENA + '/' + job + '/preview.mp4'] = { data: db.web['/' + n + '.mp4'][0] }; r = await get(D + '&uploaded=preview.mp4'); assert.equal(r.j.error, 'preview_' + e, 'uploaded by its address: the same answer'); assert.equal(db.jobs[0].state, 'working'); assert.ok(!db.jobs[0].files.some(f => f.kind === 'video'));
    }
    const huge = { data: MP4, size: 70 * 1048576 }; db.files[LENA + '/' + job + '/preview.mp4'] = huge; let r = await get(D + '&uploaded=preview.mp4'); assert.deepEqual([r.j.error, r.j.max_mb, r.j.got_mb], ['preview_too_large', 60, 70]);
    db.files[LENA + '/' + job + '/preview.mp4'] = { data: MP4 }; r = await get(D + '&uploaded=preview.mp4'); assert.equal(r.status, 200); assert.equal(r.j.state, 'preview_ready'); assert.equal(said.length, 0);
  });
});

/* ---------------- 3. never silent, never lost ---------------- */
test('ten minutes without a word show: on the page, on the tile and in the answer for the assistant', () => {
  const now = Date.parse('2026-12-29T18:00:00Z'), ago = m => new Date(now - m * 60000).toISOString(), j = m => ({ id: 'j', state: 'working', created_at: ago(50), started_at: ago(48), seen_at: ago(m), progress: { stage: 'editing', at: ago(m) }, payload: CC.talkJobOf({ say: 'typed', text: 'Hello there.' }), files: [] });
  assert.equal(CC.barOf(j(9), now).quiet, 0); assert.ok(CC.barOf(j(11), now).quiet >= 600); const d = CC.statusDoc(BASE, 'a'.repeat(43), j(11), [], now); assert.deepEqual([d.stale, d.quiet_minutes], [true, 11]); assert.match(d.tell_progress, /\/progress\?job=j&stage=$/); assert.equal(CC.statusDoc(BASE, 'a'.repeat(43), j(3), [], now).stale, undefined);
  /* 30 Dec 2026 (DECISIONS.md "The finished video is the approved one, moving"): ten quiet minutes are a stop, not "longer than usual". Before: pgSlow, pgQuiet. */
  assert.equal(CC.TX.pgSlow, undefined); assert.equal(CC.TX.pgQuiet, undefined);
  for (const k of ['pgStop', 'pgSilent', 'pgNoWhy', 'pgPics', 'pvOkS', 'pgOpened']) { const w = CC.TX[k]; assert.equal(new Set(w).size, 3, k); for (const x of w) assert.doesNotMatch(x, /MCP|token|encode|ffmpeg|server/i, k); }
  assert.match(SH, /C\.newsOf\(b, C\.langOf\(S\.L\)/); /* late: the words come from one place, newsOf. Before: headOf here. */ /* 31 Dec 2026 (late): one function says it everywhere (headOf). Before: stop ? 'pgStop' : the step */ assert.match(HUB, /\.cs-ait\.is-slow :is\(\.cs-aim,\.cs-aiw\) small\{color:/); assert.match(CC.talkJobOf({ say: 'typed', text: 'a b' }).rules.join('\n'), /at least every 2 minutes/);
});
test('where it stands: which files are here, which are missing, and what to do next; for an assistant that was cut off', async () => {
  const db = world();
  await withWorld(db, async ({ app, get }) => {
    const job = (await app('session.lena.x', FOOD)).j.id, P = (await app('session.lena.x', { action: 'pass_open', job })).j.url; await sendStills(db, get, P, job, 3); db.files[LENA + '/' + job + '/still-4.png'] = { data: JPG }; let r = await get(P + '/status?job=' + job);
    assert.deepEqual(r.j.files_here.map(f => [f.name, f.shown_in_the_app]), [['still-1.png', true], ['still-2.png', true], ['still-3.png', true], ['still-4.png', false]]); assert.match(r.j.show_them, /&uploaded=/); assert.ok(r.j.still_to_come.includes('preview.mp4')); assert.ok(!r.j.still_to_come.includes('still-4.png')); assert.equal(r.j.approved, false);
    r = await get(P + '/part?job=' + job + '&name=sheep'); assert.equal(r.status, 400); assert.equal(r.j.error, 'which_part'); assert.ok(r.j.parts.includes('rules'));
  });
});
test('a file can be sent again under its own name; a name that is no file name gets the list of names', async () => {
  const db = world();
  await withWorld(db, async ({ app, get }) => {
    const job = (await app('session.lena.x', FOOD)).j.id, P = (await app('session.lena.x', { action: 'pass_open', job })).j.url; db.files[LENA + '/' + job + '/still-1.png'] = { data: JPG }; db.files[LENA + '/' + job + '/preview.mp4'] = { data: MP4 };
    let r = await get(P + '/put?job=' + job + '&name=still-1.png&name=preview.mp4'); assert.equal(r.status, 200); assert.deepEqual(Object.keys(r.j.put_to), ['still-1.png', 'preview.mp4']); assert.equal(db.refused, 0); assert.match(r.j.how, /takes the place of the old one/);
    r = await get(P + '/put?job=' + job + '&name=' + enc('../../x')); assert.equal(r.status, 400); assert.equal(r.j.error, 'which_file'); assert.ok(r.j.names.includes('preview.mp4'));
  });
});
test('the page stays small, says its length, and holds no signed address', async () => {
  const db = world(); db.swipe = Array.from({ length: 6 }, (x, i) => ({ id: 'T' + i, uid: LENA, platform: 'tiktok', url: LINK + i, creator: 'Tom', hook: 'Late again?', views: 900000 - i, transcript: words(220), at: new Date().toISOString() }));
  await withWorld(db, async ({ app, get }) => {
    for (const body of [FOOD, TALK()]) { const job = (await app('session.lena.x', body)).j.id, P = (await app('session.lena.x', { action: 'pass_open', job })).j.url, r = await get(P), size = Buffer.byteLength(JSON.stringify(r.j, null, 1)); assert.ok(size < 15000 /* 1 Jan 2027, night: and how to write to the person. Before: 14000 */, body.kind + ': ' + size); assert.equal(Number(r.r.headers.get('content-length')), size); assert.match(r.r.headers.get('cache-control'), /no-transform/); assert.doesNotMatch(JSON.stringify(r.j), /token=/); }
  });
});

/* ---------------- 4. one link for the whole life of a job ---------------- */
test('the same job has the same address, every time; after "Approve" the first link goes on; one that was switched off never comes back', async () => {
  const db = world();
  await withWorld(db, async ({ app, get, said }) => {
    const job = (await app('session.lena.x', FOOD)).j.id, open = async j => (await app('session.lena.x', { action: 'pass_open', job: j })), P = (await open(job)).j.url;
    for (let i = 0; i < CC.PASS.dayMax + 3; i++) assert.equal((await open(job)).j.url, P); assert.equal(db.passes.length, 1, 'one row, and asking again never runs into the daily limit'); assert.ok(!db.log.some(l => l.body.includes(P.split('/go/')[1])), 'the address itself never reaches the database');
    const other = (await app('session.lena.x', Object.assign({}, FOOD, { title: 'Eggs' }))).j.id; assert.notEqual((await open(other)).j.url, P); const free = async () => (await app('session.lena.x', { action: 'pass_open' })).j.url; assert.notEqual(await free(), await free(), 'without a job every address is new');
    await sendStills(db, get, P, job); await get(P + '/done?job=' + job + '&kind=preview' + CHECKED + '&video_url=' + enc(WEB + '/final.mp4')); let s = await get(P + '/status?job=' + job); assert.deepEqual([s.j.state, s.j.approved], ['preview_ready', false]); assert.ok(s.j.ask_again.startsWith(P + '/status?job=' + job + '&wait='));
    db.now += 5 * 3600; await app('session.lena.x', { action: 'job_approve', id: job }); s = await get(P + '/status?job=' + job); assert.deepEqual([s.j.state, s.j.approved], ['approved', true], 'hours later, on the first link, at once'); assert.ok(s.j.send_back.by_address.startsWith(P)); assert.match(s.j.tell_progress, /stage=video$/); /* 30 Dec 2026 (DECISIONS.md "The finished video is the approved one, moving"): and what was approved comes with it, on that first link. */ assert.ok(s.j.approved_material.stills.length >= 10 && s.j.approved_material.stills.every(x => x.url.startsWith(P + '/file/still-')));
    db.passes.find(p => p.job === job).ended = true; const P2 = (await open(job)).j.url; assert.notEqual(P2, P); assert.equal((await get(P)).status, 404); assert.equal((await get(P2)).status, 200); assert.equal((await open(job)).j.url, P2); assert.equal(said.length, 0);
  });
  assert.match(FN, /HMAC/); assert.doesNotMatch(FN, /fetch\([^\n]*jobToken/);
});
test('the database\'s half of it: extending is a yes, ended stays ended, only the server may ask', () => {
  assert.match(SQL, /if r\.expires_at <= r\.created_at or r\.created_at <= now\(\) - interval '7 days' then return jsonb_build_object\('error','ended'\)/); assert.match(SQL, /if r\.uid <> p_uid or r\.job is distinct from p_job then return jsonb_build_object\('error','bad'\)/); assert.match(SQL, /and not exists \(select 1 from public\.studio_assistant_jobs j where j\.id = p\.job/);
  assert.match(SQL, /revoke all on function public\.studio_connect_pass_open\(uuid,text,uuid,integer,integer\) from public, anon, authenticated;/); assert.match(SQL, /to service_role;/); assert.match(SQL, /security definer set search_path = ''/);
});
/* 31 Dec 2026 (Emmanuel: "it's just lying"; DECISIONS.md "The Studio asks one thing at a time"): the app cannot tell the assistant, so after Approve the page says so at once. Before: "takes it by itself", and the way to tell it after seven minutes. */
test('after Approve the person is told what to do at once: tell the assistant with one message; the pictures show while the film is made', () => {
  const go = HO.slice(HO.indexOf('function goHTML('), HO.indexOf('function textOf(')); assert.doesNotMatch(HO, /function (?:slow|autoHTML)\(|pvOkSoon|pvOkOn|hoAutoOn/); /* 30 Dec 2026: not begun is the same page as stopped, with one button that copies the text and opens the assistant. Before: pvOkTell, a button that only opened the chat (data-ho chat) and one that copied. */ assert.match(go, /lead\('pvOkT'\)/); assert.match(go, /hand\(j, 'hoJ3o'\)/); assert.doesNotMatch(go, /SPIN/, 'nothing turns while nobody has begun'); assert.match(HO, /data-ho="open" href="' \+ esc\(H\.open\)/);
  /* 30 Dec 2026: also for a video that was sent back, one that stopped, and one that nobody began. Before: slow or quiet only. Later that day: and for a preview that is made again, when nobody took it for minutes. 31 Dec 2026: and on the page of the pictures, where one tap copies and opens. Night: and on a finished video, for Retry. */ assert.match(HO, /if \(!\(v === 'go' \|\| v === 'done' && canRedo\(j\) && me\.can\.look \|\| v === 'again' \|\| me\.review \|\| \(v === 'make' && b && \(b\.stopped \|\| b\.opened \|\| b\.told\)\)\)\) return;/, 'the address is there as soon as somebody has to be told'); assert.match(HO, /class="ho-sofar"><h2>' \+ esc\(t\('pgPics'\)\)/); assert.match(CSS, /\.ho-sofar h2\{/);
  assert.match(SH, /function firstPic\(fs\) \{[^\n]*!\/\^\(source-card\|collage\)\/\.test/); assert.match(CC.TX.pgOpened[0], /not started/);
});
