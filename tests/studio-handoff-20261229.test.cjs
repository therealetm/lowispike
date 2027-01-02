'use strict';
/* 29 Dec 2026, night: the changed Studio files carry the next number (DECISIONS.md "Your place, your voice, and speech made in the video"). */
/* 29 Dec 2026 (later): the hand-off (DECISIONS.md "29 Dec 2026: Send to your assistant in two taps (handoff)").
   Emmanuel: "they simply have to click on a button, send it to, and then click another button that opens Muse ... I don't like
   the whole connect. This, that. So many clicks, so many buttons."
   A room makes the job and the Studio makes a pass: one address the person pastes to their own assistant. Opening it tells the
   assistant everything; sending the video back is one more address. No code, no "connect first", no second Yes.
   Checked here: the rules that need no server (studio/connect-core.js), the REAL function file against a stand-in database and
   file store that behave as supabase/tx/studio_connect_pass_20261229.sql says, the SQL's own guards, and the pages. The SQL itself
   ran in a throwaway PostgreSQL with the function file (TESTING.md); that run is not part of this file.
   Fixture people only: Lena is a member, Ana is not. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..'), R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const CC = require('../studio/connect-core.js'), FC = require('../studio/food-video-core.js');
const HO = R('studio/handoff.js'), CSS = R('studio/connect.css'), FN = R('supabase/functions/studio-mcp/index.ts'), SQL = R('supabase/tx/studio_connect_pass_20261229.sql');
const AM = R('studio/ai-media.js'), RX = R('studio/remix.js'), HOME = R('studio/home.js'), CX = R('studio/connect.js'), PAGE = R('studio/index.html');
const BASE = 'https://db.example', F = BASE + '/functions/v1/studio-mcp', LENA = '11111111-1111-4111-8111-111111111111';
const sha = t => crypto.createHash('sha256').update(t).digest('hex'), TK = 'a'.repeat(43);
const MP4 = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from('ftypisom'), Buffer.alloc(400, 7)]), JPG = Buffer.concat([Buffer.from([0xFF, 0xD8, 0xFF, 0xE0]), Buffer.alloc(200, 3)]);

/* ---------------- the rules that need no server ---------------- */
test('the address: /go/<pass> is the page an assistant reads, /done and /key are what it does there; nothing else is a door', () => {
  assert.deepEqual(CC.doorOf('/functions/v1/studio-mcp/go/' + TK), { door: 'pass', token: TK, act: '' });
  assert.deepEqual(CC.doorOf('/functions/v1/studio-mcp/go/' + TK + '/done'), { door: 'pass', token: TK, act: 'done' });
  assert.equal(CC.doorOf('/studio-mcp/go/' + TK + '/key').act, 'key');
  for (const bad of ['/studio-mcp/go', '/studio-mcp/go/short', '/studio-mcp/go/' + TK + '/delete', '/studio-mcp/go/' + TK + '/done/x']) assert.equal(CC.doorOf(bad).door, 'none', bad);
  assert.equal(CC.doorOf('/studio-mcp/pair').door, 'pair'); assert.equal(CC.doorOf('/studio-mcp/' + TK).door, 'link');      /* the older doors are as they were */
  assert.equal(CC.passUrl('https://db.example/', TK), F + '/go/' + TK);
  assert.ok(CC.PASS.minutes >= 60 && CC.PASS.minutes <= 24 * 60 && CC.PASS.maxBytes === 60 * 1024 * 1024);
});

test('a file named by its address: https on the open internet only, never a number, never a name that points inside', () => {
  for (const ok of ['https://cdn.lena-kocht.example/final.mp4', 'https://files.example.org:8443/a/b.mp4?x=1']) assert.equal(CC.urlOk(ok), true, ok);
  for (const bad of ['http://cdn.lena-kocht.example/final.mp4', 'https://127.0.0.1/a.mp4', 'https://10.0.0.8/a.mp4', 'https://[::1]/a.mp4', 'https://localhost/a.mp4', 'https://db.internal/a.mp4', 'https://printer.local/a.mp4',
    'https://tom@cdn.lena-kocht.example/a.mp4', 'https://0x7f.1/a', 'ftp://cdn.lena-kocht.example/a.mp4', 'javascript:alert(1)', 'https://nodot/a', '', null, 'https://' + 'a'.repeat(2100) + '.example/x']) assert.equal(CC.urlOk(bad), false, String(bad).slice(0, 40));
});

test('what a file is comes from its first bytes: a web page about a video is not the video', () => {
  assert.deepEqual(CC.sniff(MP4), { kind: 'video', ext: 'mp4', mime: 'video/mp4' });
  assert.equal(CC.sniff(JPG).ext, 'jpg');
  assert.equal(CC.sniff(Buffer.concat([Buffer.from([0x89]), Buffer.from('PNG\r\n\x1a\n'), Buffer.alloc(20)])).ext, 'png');
  assert.equal(CC.sniff(Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBP'), Buffer.alloc(20)])).ext, 'webp');
  assert.equal(CC.sniff(Buffer.from('<!doctype html><title>my video</title>')), null);
  assert.equal(CC.sniff(Buffer.from('abc')), null); assert.equal(CC.sniff(null), null);
});

/* 29 Dec 2026, night (DECISIONS.md "Preview first, then your OK"): seven steps (source card, progress, the free preview, wait for the OK, the official video); a job says how its preview,
   its official video and its stills come back, in their own addresses; the way to stay connected is the OAuth sign-in, a key only for an
   assistant that cannot, and it can be asked for again. Before: 4 steps, one done address, a key once. */
test('the page an assistant reads: plain steps, the job with ready addresses, the sign-in before any key, and nothing it must guess', () => {
  const job = { id: 'j-1', kind: 'food_video', title: 'Eggs and potatoes', state: 'queued', payload: { flow: 'preview_first', rules: ['r1'] }, inputs: [{ name: 'food.jpg', url: 'https://files.example/x' }], put: { 'preview.mp4': 'https://files.example/put' } };
  const d = CC.passDoc(BASE, TK, { minutes: 180, keyed: false, jobs: [job] }), all = JSON.stringify(d);
  /* 29 Dec 2026, late night (DECISIONS.md "Your face and your voice"): a step of its own to look at every picture and answer payload.check. Before: 7. */
  /* 29 Dec 2026, evening (DECISIONS.md "The assistant gets what the rules assume"): the pictures go back before the encode, the encode is a step of its own, and the last one is still "never post it". Before: 8, the check in step 5. */ assert.equal(d.steps.length, 9); /* 30 Dec 2026 (DECISIONS.md "The finished video is the approved one, moving"): plain facts, no "you are allowed in": a page that says so sounds like the opposite. Before: "no sign-in, no code, nothing to ask them first". */ assert.match(d.hello, /made this job in their own account and gave you this link/); assert.doesNotMatch(d.hello, /allowed in|nothing to ask/); assert.match(d.hello, /This one link is good for the whole job/); assert.match(d.steps[8], /Never post it/); assert.match(d.steps[3], /payload\.check, make the wrong ones again/);
  for (const [i, re] of [[0, /read_first/], [1, /source card first/], [2, /tell_progress/], [2, /at least every 2 minutes/], [3, /FREE preview/], [4, /BEFORE you encode anything/], [5, /payload\.encode/], [6, /wait_for_ok/], [6, /no new link and no message/], [7, /When it says approved/]]) assert.match(d.steps[i], re);
  const back = d.jobs[0].send_back, at = F + '/go/' + TK;
  assert.equal(back.preview, at + '/done?job=j-1&kind=preview&video_url='); assert.equal(back.official, at + '/done?job=j-1&kind=official&video_url='); assert.equal(back.stills, at + '/done?job=j-1&image_url='); assert.equal(back.done, undefined);
  /* evening: the signed addresses made the page so long that readers cut it off. They are asked for by name now (/put), the files and the rules are small pages of their own (read_first). Before: put_to and inputs with their links stood here. */
  assert.equal(back.put_to, undefined); assert.ok(back.names.includes('preview.mp4')); assert.match(back.if_you_hold_the_files_yourself, /&uploaded=<file name>, once for each/); assert.match(back.if_you_hold_the_files_yourself, /\/put\?job=j-1&name=/); assert.deepEqual(d.jobs[0].inputs, ['food.jpg']); assert.deepEqual(d.jobs[0].read_first.map(x => x.open), ['rules', 'inputs'].map(n => at + '/part?job=j-1&name=' + n)); assert.equal(d.jobs[0].payload.rules, undefined);
  assert.equal(d.jobs[0].tell_progress, at + '/progress?job=j-1&stage='); assert.equal(d.jobs[0].wait_for_ok, at + '/status?job=j-1&wait=' + CC.PASS.hold); assert.match(d.jobs[0].now, /FREE preview now/); assert.match(d.more_scripts, /\/search\?q=/); assert.match(d.more_scripts, /never for the dish/);
  /* 30 Dec 2026 (DECISIONS.md "the Creator Studio has no AI of its own"): the key comes first, it needs nobody's Yes on another page; the sign-in is still named. Before: `best` was the sign-in, `only_if_you_cannot` the key. */
  assert.match(d.stay_connected.or, /remote MCP servers that sign in with OAuth/); assert.ok(d.stay_connected.or.includes(F)); assert.match(d.stay_connected.or, /no key to keep/); assert.match(d.stay_connected.key, new RegExp('/go/' + TK + '/key\\?name=')); assert.match(d.stay_connected.key, /does not expire/); assert.match(d.stay_connected.key, /Never ask your person to copy a key/); assert.match(d.stay_connected.then, /every minute/);
  assert.match(d.link_works, /as long as this video is open/); assert.equal(d.never.length, 4); assert.match(d.never[2], /Never make the official video before it is approved/);
  const photo = CC.passDoc(BASE, TK, { minutes: 180, jobs: [{ id: 'j-2', kind: 'talk_video', state: 'queued', payload: { make: 'photo' }, inputs: [] }] }).jobs[0]; assert.equal(photo.send_back.done, at + '/done?job=j-2&video_url=', 'a single photo has no preview: one address'); assert.equal(photo.wait_for_ok, '');
  assert.ok(!/uid|user_id|service|secret/i.test(all), 'no account id and no inner word on the page');
  const none = CC.passDoc(BASE, TK, { minutes: 5, keyed: true, jobs: [] });
  /* 30 Dec 2026: a link without a video is the way to connect: four steps, the key, the work, the schedule, one sentence. Before: "Nothing is waiting". */
  assert.equal(none.steps.length, 0); assert.match(none.hello, /do connect_now, step by step/); assert.equal(none.connect_now.length, 4); assert.match(none.connect_now[0], new RegExp('/go/' + TK + '/key\\?name=')); assert.match(none.connect_now[1], /\/work\?wait=\d+ with the header Authorization: Bearer/); assert.match(none.connect_now[2], /every minute/); assert.equal(d.connect_now, undefined, 'a link for a video is about the video'); assert.match(none.link_works, /for 5 minutes/); assert.equal(none.more_scripts, '');
});

test('what the person pastes: one sentence and the address, in three languages, with no code and no step to come back for', () => {
  const u = F + '/go/' + TK;
  for (const l of ['en', 'de', 'es']) for (const job of [true, false]) {
    const s = CC.passSay(l, u, job); assert.equal(s.split(u).length, 2, l); assert.ok(s.length < 320, l); assert.ok(!/\b[A-Z0-9]{4}-[A-Z0-9]{4}\b/.test(s.replace(u, '')), 'no code: ' + l); assert.ok(/LOWiSPIKE/.test(s));
  }
  assert.notEqual(CC.passSay('en', u, true), CC.passSay('en', u, false)); assert.notEqual(CC.passSay('de', u, true), CC.passSay('en', u, true));
});

test('the jobs: a food job carries the person\'s own photo; both kinds say how the result comes back either way', () => {
  const f = CC.foodJobOf({ title: 'Eggs and potatoes', steps: ['Eggs', 'Potatoes'], photo: true });
  /* night: the words come first in the rules (a viral text, never the dish), then the pictures. Before: rules[0] was the dish. */
  /* 29 Dec 2026, late night (DECISIONS.md "Your face and your voice"): the dish has a rule of its own, beside the rule about the pictures. Before: both in THE PICTURES. */
  const pics = j => j.rules.find(r => /^THE DISH/.test(r));
  assert.deepEqual(f.inputs, ['food.jpg']); assert.match(pics(f), /inputs\/food\.jpg/); assert.match(pics(f), /Eggs, Potatoes/);
  assert.deepEqual(CC.foodJobOf({ title: 'Soup', steps: ['Carrots'] }).inputs, []); assert.match(pics(CC.foodJobOf({ title: 'Soup', steps: ['Carrots'] })), /Soup/);
  const t = CC.talkJobOf({ text: 'I talk about my granola today', say: 'typed' });
  for (const j of [f, t]) assert.match(j.rules[j.rules.length - 1], /back the way you were told/);
  for (const j of [f, t]) assert.match(j.rules[j.rules.length - 1], /Never post/);
  assert.deepEqual(CC.JOB_INPUTS, ['you.jpg', 'look.jpg', 'food.jpg', 'place.jpg']);   /* 30 Dec 2026 (DECISIONS.md "Copy a video in which nobody talks"): a photo of the place. Before: three */
});

/* ---------------- the real function file against a stand-in database and file store (tests/studio-world.cjs since the night of 29 Dec) ---------------- */
const { world, withWorld, sendStills, CHECKED } = require('./studio-world.cjs');
const FOOD = { action: 'job_create', kind: 'food_video', title: 'Eggs, tuna and potatoes', steps: ['Eggs', 'Potatoes', 'Tuna'], bite: false, photo: true };
const enc = encodeURIComponent, WEB = 'https://cdn.lena-kocht.example';

test('the function: with NOBODY connected a job is made, a pass is one address, and the assistant reads everything there without signing in', async () => {
  const db = world();
  await withWorld(db, async ({ app, get, said }) => {
    let r = await app('session.lena.x', FOOD);
    assert.equal(r.status, 200); assert.equal(r.j.uploads.length, 1); assert.equal(r.j.uploads[0].name, 'food.jpg');      /* no "connect first": it was 409 no_link until today */
    const job = r.j.id; db.files[LENA + '/' + job + '/in/food.jpg'] = { bytes: 10 };
    r = await app('session.lena.x', { action: 'pass_open', job });
    assert.equal(r.status, 200); assert.equal(r.j.minutes, CC.PASS.minutes); const P = r.j.url; assert.match(P, /\/functions\/v1\/studio-mcp\/go\/[A-Za-z0-9_-]{43,}$/);
    const token = P.split('/go/')[1]; assert.equal(db.passes[0].hash, sha(token)); for (const l of db.log) assert.ok(!l.path.includes(token) && !l.body.includes(token), 'only the hash of the pass reaches the database');
    r = await get(P);
    assert.equal(r.status, 200); /* evening: nobody on the way may repack it, and its length is said. Before: 'no-store' alone. */ assert.equal(r.r.headers.get('cache-control'), 'no-store, no-transform'); assert.equal(Number(r.r.headers.get('content-length')), Buffer.byteLength(JSON.stringify(r.j, null, 1))); assert.equal(r.r.headers.get('x-robots-tag'), 'noindex'); assert.equal(r.r.headers.get('access-control-allow-origin'), '*');
    assert.equal(r.j.jobs.length, 1); assert.equal(r.j.jobs[0].id, job); assert.equal(r.j.jobs[0].inputs[0], 'food.jpg'); const pi = (await get(P + '/part?job=' + job + '&name=inputs')).j.inputs; assert.equal(pi[0].name, 'food.jpg'); assert.match(pi[0].url, /^https:\/\/db\.example\/storage\/v1\/object\/sign\//);
    assert.ok(r.j.jobs[0].send_back.preview.startsWith(P + '/done?job=' + job)); assert.match((await get(P + '/put?job=' + job + '&name=preview.mp4')).j.put_to['preview.mp4'], /object\/upload\/sign\/studio-assistant\/.*\/preview\.mp4\?token=/); assert.equal(db.jobs[0].state, 'working', 'reading the page is picking it up: the clock runs');
    assert.ok(!JSON.stringify(r.j).replace(/https:\/\/[^"\s]+/g, '').includes(LENA), 'the page does not show the account id in words');      /* it is inside the signed addresses only */
    assert.equal(said.length, 0, 'nothing is logged');
  });
});

test('the function: the video comes back by its address with one GET; a page, http, a number or 90 MB are refused in words an assistant can act on', async () => {
  const db = world();
  await withWorld(db, async ({ app, get, said }) => {
    /* 29 Dec 2026, late night (DECISIONS.md "Your face and your voice"): an unchecked preview is not taken at all; so the pictures come first here and the preview says that it was checked. */
    const job = (await app('session.lena.x', FOOD)).j.id, P = (await app('session.lena.x', { action: 'pass_open', job })).j.url, D = P + '/done?job=' + job + CHECKED + '&video_url=';
    let r = await get(P + '/done?job=' + job + '&video_url=' + enc(WEB + '/final.mp4')); assert.equal(r.status, 409); assert.equal(r.j.error, 'not_checked_yet'); assert.equal(r.j.pictures_here, 0); assert.ok(!db.log.some(l => /^WEB/.test(l.path)), 'and the file is not even fetched');
    await sendStills(db, get, P, job); db.log.length = 0;
    r = await get(D + enc(WEB + '/page')); assert.equal(r.status, 400); assert.equal(r.j.error, 'video_not_taken'); assert.match(r.j.note, /web page about the video is not the video/);
    r = await get(D + enc('http://cdn.lena-kocht.example/final.mp4')); assert.equal(r.status, 400); assert.match(r.j.note, /not an https address/);
    r = await get(D + enc('https://127.0.0.1/final.mp4')); assert.equal(r.status, 400);
    assert.ok(!db.log.some(l => /^WEB/.test(l.path) && !/\/page$/.test(l.path)), 'a refused address is never fetched');
    /* evening: too large is a word an assistant can act on, with the numbers. Before: 400 video_not_taken. */ r = await get(D + enc(WEB + '/huge.mp4')); assert.equal(r.status, 422); assert.deepEqual([r.j.ok, r.j.error, r.j.max_mb, r.j.state], [false, 'preview_too_large', 60, 'working']); assert.match(r.j.note, /60 MB/);
    r = await get(D + enc(WEB + '/missing.mp4')); assert.equal(r.status, 400); assert.match(r.j.note, /answered 404/);
    r = await get(P + '/done?job=' + job); assert.equal(r.status, 400); assert.equal(r.j.error, 'nothing_sent');
    assert.equal(db.jobs[0].files.length, 10, 'nothing was kept from the refused tries, only the ten pictures from before');
    r = await get(D + enc(WEB + '/final.mp4') + '&image_url=' + enc(WEB + '/still.jpg'));
    assert.equal(r.status, 200); assert.equal(r.j.ok, true); assert.equal(r.j.kept.length, 2); assert.equal(r.j.kept[0], 'preview.mp4'); assert.match(r.j.kept[1], /^still-[0-9a-f]{8}\.jpg$/, 'a still is named after what is in it'); assert.match(r.j.say_to_your_person, /free preview is in LOWiSPIKE/); /* 30 Dec 2026 (DECISIONS.md "The finished video is the approved one, moving"): nobody is pressed for credits or money they do not know: "0" came back for everything. Before: 'credits' and 'money' too. */ /* 31 Dec 2026: in words, and a preview is not asked for videos: it has none. Before: images, videos, voice. */ assert.deepEqual(r.j.not_told_yet, ['how many images you generated', 'the name of the voice'], 'it is asked for what it did not say');
    assert.equal(db.jobs[0].state, 'preview_ready'); assert.deepEqual(db.jobs[0].files.map(f => f.kind).sort(), Array(11).fill('image').concat(['video'])); assert.equal(db.files[LENA + '/' + job + '/preview.mp4'].type, 'video/mp4');
    r = await app('session.lena.x', { action: 'jobs_pull' }); assert.equal(r.j.jobs[0].state, 'preview_ready'); assert.ok(r.j.jobs[0].files.every(f => /^https:\/\/db\.example\/storage\//.test(f.url)));      /* the Studio page shows it */
    r = await get(P); assert.equal(r.j.jobs.length, 1, 'the job stays on its page until the official video is there'); assert.match(r.j.jobs[0].now, /WAIT for your person/);
    r = await get(P + '/done', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ job, image_url: WEB + '/still.jpg' }) });
    assert.equal(r.status, 200, 'a job with a preview still takes a still, by POST too'); assert.equal(db.jobs[0].files.length, 12, 'the same picture twice stays one');
    assert.equal(said.length, 0);
  });
});

test('the function: the other way back (the bytes to the signed address, then done) and a file that never arrived', async () => {
  const db = world();
  await withWorld(db, async ({ app, get }) => {
    const job = (await app('session.lena.x', FOOD)).j.id, P = (await app('session.lena.x', { action: 'pass_open', job })).j.url;
    await sendStills(db, get, P, job);
    let r = await get(P + '/done?job=' + job + CHECKED + '&uploaded=video.mp4'); assert.equal(r.status, 400); assert.equal(r.j.error, 'not_uploaded');
    db.files[LENA + '/' + job + '/video.mp4'] = { bytes: 1, data: require('./studio-world.cjs').MP4 };
    r = await get(P + '/done?job=' + job + CHECKED + '&uploaded=video.mp4'); assert.equal(r.status, 200); assert.equal(db.jobs[0].state, 'preview_ready');
    r = await get(P + '/done?job=' + job + CHECKED + '&uploaded=' + enc('../../x/video.mp4')); assert.ok(r.status === 200 || r.status === 400); assert.ok(db.jobs[0].files.every(f => f.path.startsWith(LENA + '/' + job + '/')), 'a file outside the job is never taken');
  });
});

/* night: some assistants cannot keep a raw key, so the way to stay connected is the sign-in; the key is what is left for the others, and
   while the pass lives it can be fetched again (a new one, the one before ends). Before: once, then 409 already_taken. */
test('the function: the pass is traded for a key that stays, as often as needed, one at a time; the Connect page lists the assistant and "Switch off" ends open passes', async () => {
  const db = world();
  await withWorld(db, async ({ app, get, raw }) => {
    const P = (await app('session.lena.x', { action: 'pass_open' })).j.url;
    let r = await get(P + '/key?name=Muse'); assert.equal(r.status, 200); assert.match(r.j.access_token, /^[A-Za-z0-9_-]{43,}$/); assert.match(r.j.keep, /Never ask your person to copy one/); assert.ok(r.j.next.includes(F + '/work?wait='), 'and what to do with it at once (30 Dec 2026)'); assert.equal(r.j.mcp, F);
    const key = r.j.access_token; assert.equal(db.links[0].hash, sha(key)); assert.equal(db.links[0].name, 'Muse'); for (const l of db.log) assert.ok(!l.path.includes(key) && !l.body.includes(key), 'only the hash of the key reaches the database');
    r = await app('session.lena.x', { action: 'link_state' }); assert.equal(r.j.on, true); assert.equal(r.j.links[0].name, 'Muse');
    const m = await raw(new Request(F, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', authorization: 'Bearer ' + key }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }) }));
    assert.equal(m.status, 200); assert.ok((await m.json()).result.tools.length >= 11, 'the key works at the ordinary door');
    r = await get(P + '/key?name=Muse'); assert.equal(r.status, 200); assert.equal(db.links.length, 1, 'still one assistant'); assert.notEqual(r.j.access_token, key); assert.equal(db.links[0].hash, sha(r.j.access_token), 'the older key has ended'); assert.match(r.j.keep, /has ended/);
    r = await app('session.lena.x', { action: 'link_off' }); assert.equal(r.j.on, false);
    r = await get(P); assert.equal(r.status, 404); assert.match(r.j.say_to_your_person, /tap Send in LOWiSPIKE again/);
  });
});

test('the function: a pass reaches its own job only, ends with time, and only a member can make one', async () => {
  const db = world();
  await withWorld(db, async ({ app, get }) => {
    const j1 = (await app('session.lena.x', FOOD)).j.id, j2 = (await app('session.lena.x', Object.assign({}, FOOD, { title: 'Soup', photo: false }))).j.id;
    const P1 = (await app('session.lena.x', { action: 'pass_open', job: j1 })).j.url;
    let r = await get(P1 + '/done?job=' + j2 + '&video_url=' + enc(WEB + '/final.mp4')); assert.equal(r.status, 404); assert.equal(r.j.error, 'no_such_job'); assert.equal(db.jobs.find(j => j.id === j2).state, 'queued');
    r = await get(P1); assert.deepEqual(r.j.jobs.map(j => j.id), [j1]);
    const P0 = (await app('session.lena.x', { action: 'pass_open' })).j.url; r = await get(P0); /* evening: one job in full, the others by name (five in full were 155 KB). Before: both in full. */ assert.equal(r.j.jobs.length, 1, 'a pass without a job shows the one that waits longest'); assert.equal(r.j.after_that.length, 1, 'and names the next one'); assert.notEqual(r.j.after_that[0].id, r.j.jobs[0].id); assert.equal((await get(r.j.after_that[0].open)).j.jobs[0].id, r.j.after_that[0].id);
    r = await get(F + '/go/' + 'b'.repeat(43)); assert.equal(r.status, 404); assert.equal(r.j.error, 'link_too_old');
    db.now += CC.PASS.minutes * 60 + 1; r = await get(P1); assert.equal(r.status, 200, 'night: the pass of a video lives as long as that video is open (before: 180 minutes)'); r = await get(P0); assert.equal(r.status, 404, 'a pass without a video ends with its time');
    db.now += 8 * 86400; r = await get(P1); assert.equal(r.status, 404, 'and after a week at the latest');
    r = await get(P1 + '/key?name=x'); assert.equal(r.status, 404); assert.equal(db.links.length, 0);
    r = await app('session.ana.x', { action: 'pass_open' }); assert.equal(r.status, 403); assert.equal(r.j.error, 'members_only');
    r = await app('session.lena.x', { action: 'pass_open', job: crypto.randomUUID() }); assert.equal(r.status, 400); assert.equal(r.j.error, 'job');
    r = await get(P1, { method: 'DELETE' }); assert.equal(r.status, 405);
    db.members.delete(LENA); const P2 = F + '/go/' + TK; db.passes.push({ uid: LENA, hash: sha(TK), job: null, expires: db.now + 999, calls: 0, keyed: false });
    r = await get(P2); assert.equal(r.status, 404, 'a membership that ended ends the pass');
  });
});

test('a name or a redirect that points inside is refused before anything there is asked', async () => {
  for (const inside of ['127.0.0.1', '10.1.2.3', '172.16.0.1', '172.31.9.9', '192.168.1.1', '169.254.169.254', '100.64.0.1', '0.0.0.0', '224.0.0.1', '::1', '::', 'fd00::1', 'fe80::1', '::ffff:10.0.0.1', '::ffff:7f00:1', '999.1.1.1', '', 'x']) assert.equal(CC.ipInside(inside), true, inside);
  for (const out of ['93.184.216.34', '172.32.0.1', '100.128.0.1', '2606:2800:220:1::1']) assert.equal(CC.ipInside(out), false, out);
  const db = world();
  await withWorld(db, async ({ app, get }) => {
    const job = (await app('session.lena.x', FOOD)).j.id, P = (await app('session.lena.x', { action: 'pass_open', job })).j.url, D = P + '/done?job=' + job + CHECKED + '&video_url='; await sendStills(db, get, P, job);
    const asked = () => db.log.filter(l => /^WEB/.test(l.path)).length;
    for (const to of ['https://127.0.0.1/a.mp4', 'http://cdn.lena-kocht.example/final.mp4', 'https://db.internal/a.mp4']) {
      db.hops['/hop'] = to; const n = asked(), r = await get(D + enc(WEB + '/hop')); assert.equal(r.status, 400, to); assert.match(r.j.note, /not an https address/); assert.equal(asked(), n + 1, 'only the first address was asked: ' + to);
    }
    db.hops['/loop'] = '/loop'; let r = await get(D + enc(WEB + '/loop')); assert.equal(r.status, 400); assert.match(r.j.note, /sends on and on/);
    try {
      globalThis.Deno.resolveDns = async (h, k) => { if (k === 'A') return ['93.184.216.34']; return ['fd00::5']; };
      let n = asked(); r = await get(D + enc(WEB + '/final.mp4')); assert.equal(r.status, 400, 'one inside address is enough to refuse'); assert.equal(asked(), n);
      globalThis.Deno.resolveDns = async (h, k) => { if (k === 'A') return ['93.184.216.34']; throw new Error('none'); };
      db.hops['/ok'] = '/final.mp4'; r = await get(D + enc(WEB + '/ok')); assert.equal(r.status, 200, 'an honest redirect still works'); assert.deepEqual(r.j.kept, ['preview.mp4']);
    } finally { delete globalThis.Deno.resolveDns; }
  });
});

/* ---------------- the SQL's own guards and the function file ---------------- */
test('the SQL: one table only the function reaches, the pass only as a hash, a time limit, one key, and the same limits as every key', () => {
  assert.match(SQL, /alter table public\.studio_connect_passes enable row level security/); assert.match(SQL, /revoke all on table public\.studio_connect_passes from public, anon, authenticated/);
  assert.ok(!/create policy/i.test(SQL), 'no policy: nobody reads these rows from a phone');
  assert.match(SQL, /hash ~ '\^\[0-9a-f\]\{64\}\$'/); assert.ok(!/\btoken text\b|\bsecret text\b/.test(SQL));
  const fns = SQL.match(/create or replace function public\.(\w+)\(/g).map(s => s.replace(/.*public\.|\(/g, ''));
  assert.deepEqual(fns, ['studio_connect_pass_open', 'studio_connect_pass_use', 'studio_connect_pass_key', 'studio_connect_pass_end']);
  for (const f of fns) { assert.match(SQL, new RegExp('revoke all on function public\\.' + f + '\\([^)]*\\) from public, anon, authenticated')); assert.match(SQL, new RegExp('grant execute on function public\\.' + f + '\\([^)]*\\) to service_role')); }
  assert.equal((SQL.match(/security definer set search_path = ''/g) || []).length, 4);
  assert.equal((SQL.match(/public\.studio_member_uid\(/g) || []).length, 3, 'open, use and key each check the membership');
  assert.match(SQL, /least\(greatest\(coalesce\(p_minutes, 0\), 10\), 1440\)/); assert.match(SQL, /r\.expires_at <= now\(\)/);
  assert.match(SQL, /if r\.key_at is not null then return jsonb_build_object\('state','taken'\)/); assert.match(SQL, />= 30 then\s+return jsonb_build_object\('state','limit'\)/); assert.match(SQL, /l\.off_at is null\) >= 10 then/);
  assert.match(SQL, /j\.id = p_job and j\.uid = p_uid/, 'a pass is only made for the person\'s own job');
});

test('the function file: the pass door logs nothing, fetches only a checked address with a size cap, and never hands out more than the job', () => {
  const door = FN.slice(FN.indexOf('async function pullIn('), FN.indexOf('/* the bare address without a session'));
  assert.ok(!/console\./.test(FN), 'nothing is logged anywhere in the function');
  assert.match(door, /if \(!CC\.urlOk\(at0\) \|\| !\(await nameOutside\(at0\)\)\) return \{ why: NOT \};\s+try \{ r = await fetch\(at0/, 'every hop is checked before it is fetched');
  assert.match(door, /AbortSignal\.timeout\(45000\)/); assert.match(door, /redirect: "manual"/); assert.ok(!/redirect: "follow"/.test(door), 'a redirect is never followed before it is checked'); /* evening: the two caps and the number in the answer. Before: 2. */ assert.equal((door.match(/> CC\.PASS\.maxBytes\)/g) || []).length, 2); assert.equal((door.match(/CC\.PASS\.maxBytes/g) || []).length, 3);
  assert.match(door, /CC\.sniff\(all\)/); assert.match(door, /what\.kind !== want/);
  assert.match(door, /studio_connect_pass_use/); assert.match(door, /who\.over === true/); assert.match(door, /!only \|\| j\.id === only/);
  /* night: a pass may also search the saved viral scripts, exactly as the connected tools do (swipe_search, swipe_get), so nobody falls back to a made-up formula. The account itself stays out. Before: never the swipe file. */
  assert.ok(!/studioOf\(|studio_accounts/.test(door), 'a pass never reads the account itself'); assert.match(door, /CC\.run\(act === "search" \? "swipe_search" : "swipe_get"/); assert.equal((door.match(/swipe_/g) || []).length, 2 + (door.match(/same as swipe_search and swipe_get/) ? 2 : 0));
  /* 30 Dec 2026 (DECISIONS.md "The finished video is the approved one, moving"): and the name of a file, for /file/<name>. Before: two arguments. */ assert.match(FN, /if \(d\.door === "pass"\) return pass\(req, d\.token, d\.act \|\| "", d\.name \|\| ""\);/);
  assert.match(FN, /b\.action === "pass_open"/); assert.ok(!/error: "no_link"/.test(FN), 'no "connect first" any more');
  assert.match(FN, /studio_connect_pass_end/);
  assert.equal(R('supabase/functions/studio-mcp/connect-core.ts').includes('function passDoc('), true, 'the server\'s copy of the core has the pass');
});

/* ---------------- the pages ---------------- */
test('the hand-off page: one button, then the finished video in the same place; no code, no Yes, nothing by itself', () => {
  /* night: the page follows the whole way of a video; the two taps are one part of it (taps()), and connecting needs no pass any more: the
     sentence holds the one address everybody may know, the sign-in does the rest. Before: a pass for connecting too. */
  /* 30 Dec 2026 (Emmanuel: "One tap inside LOWiSPIKE to connect ... No copying links"): connecting has an address of its own again, so no
     page asks for a Yes; one button copies the sentence and opens the assistant, the rest are three short lines. Before: the public address, two buttons, a grey text box. */
  assert.match(HO, /W\.StudioHandoff = \{_go: go, app: openApp, line: line, open: open/); assert.match(HO, /me\.join \? CN\.call\(\{action: 'pass_open'\}\)/); assert.match(HO, /ST\.join \? \(ST\.url \? C\.passSay\(L, ST\.url, false\) : ''\)/); assert.doesNotMatch(HO, /fnUrl\(S\.SBURL\)/);
  assert.match(HO, /handHTML\(null, 'hoAdd', 'hoJ3'\)/); /* 31 Dec 2026: one helper for every state in which somebody has to be told */ assert.match(HO, /function hand\(j, last\) \{ return H\.open \? handHTML\(j, 'hoCO', last\)/); assert.match(HO, /lead\('hoLeadJob'\)/); assert.match(HO, /btn\('open', t\(label\), 'ld-btn--primary', '', \{off: true\}\)/, 'the button waits until its address is there');
  assert.doesNotMatch(HO, /function autoHTML\(/, '31 Dec 2026 (Emmanuel: "it\'s just lying"): the app cannot send anything, so no page says that it did. Before: a page that took it over'); assert.match(HO, /C\.passSay\(L, ST\.url, true\)/);
  assert.match(HO, /btn\('copy', t\(ST\.copied \? 'hoCopied' : label \|\| 'hoCopy'\), 'ld-btn--primary', H\.open \? '1' : ''/, 'tap 1: copy; numbered only when there is a second button to count to');
  assert.match(HO, /data-ho="open" href="' \+ esc\(H\.open\)/, 'tap 2: open the assistant (once its address is set)');
  assert.match(HO, /shr = !H\.open && canShare\(\)/, 'without that address the phone\'s own Send sheet is tap 1');
  assert.match(HO, /navigator\.share\(\{text: textOf\(job\(\)\)\}\)/); assert.match(HO, /var me = ST, x = textOf\(job\(\)\); S\.copy\(x\)/);
  assert.ok(!/ask_open|ask_yes|codeShow|user_code/.test(HO), 'no code and no Yes on this page');
  assert.match(HO, /<video class="ho-vid"/); for (const k of ['save', 'post', 'yes']) assert.match(HO, new RegExp("btn\\('" + k + "'")); assert.match(HO, /data-ho="del"/);
  assert.match(HO, /if \(D\.hidden \|\| Date\.now\(\) - me\.since > LONG\) return;/, 'it asks the server only while the page is on screen, and not for ever');
  assert.match(HO, /onClose: function \(\) \{ clearTimeout\(pollT\)/); /* night: one interval, the running clock, only while something is being made, and it asks nobody. Before: none. */ assert.equal((HO.match(/setInterval\(/g) || []).length, 1); assert.match(HO, /clearInterval\(tockT\); if \(state === 'make'\) tockT = setInterval\(tock, 1000\);/);
  assert.match(HO, /action: 'job_posted'/); assert.ok(HO.indexOf("navigator.share({files: [fl]") < HO.indexOf("action: 'job_posted'"), 'posted is only said after the person\'s own share');
  assert.match(HO, /if \(!me\.sure\) \{ me\.sure = true;/, 'Delete asks for a second tap'); assert.match(HO, /action: 'job_approve'/);
  for (const k of (HO.match(/t\('(ho\w+)'/g) || []).map(s => s.slice(3, -1)).concat(['hoWait', 'hoLeadJob', 'hoLeadJoin', 'hoThen', 'hoJ1', 'hoJ2', 'hoJ3', 'hoJ3v', 'hoOtherGo', 'hoJ3o', 'hoCO', 'hoMore', 'hoFine', 'hoFineJoin', 'hoSub', 'hoSubJoin', 'hoSave', 'hoSavePic', 'hoFull', 'hoLimit', 'hoFail', 'hoDoneT', 'hoT', 'hoAdd', 'passSayJob', 'passSayJoin'])) {
    const w = CC.TX[k]; assert.ok(Array.isArray(w) && w.length === 3 && w.every(x => typeof x === 'string' && x.length > 1), 'three languages: ' + k); assert.equal(new Set(w).size >= 2, true, k);
  }
  for (const w of Object.keys(CC.TX).filter(k => /^ho[A-Z]/.test(k)).map(k => CC.TX[k].join(' '))) assert.ok(!/\b(MCP|OAuth|token|API|queue|billing|server)\b/i.test(w), 'plain words: ' + w.slice(0, 40));
  assert.match(CSS, /\.ho \.ld-btn--block\{box-sizing:border-box;width:100%;text-decoration:none;min-height:56px/, 'the link that opens the assistant is as wide as the button above it'); assert.match(CSS, /\.ho-text\{[^}]*user-select:all/);
  /* later that night: the app's own address and his invite code. Before: name, open, get, code (empty). */ assert.deepEqual(Object.keys(CC.HELPER), ['name', 'open', 'app', 'get', 'code']); assert.match(CC.HELPER.code, /^[A-Z0-9]{6}$/); assert.equal(CC.HELPER.name, 'Muse');
  for (const u of [CC.HELPER.open, CC.HELPER.get]) assert.match(u, /^https:\/\/muse\.ai\//, 'its own public address'); assert.match(HO, /H\.code \? btn\('code'/); assert.match(CC.TX.hoCode[0], /still works without it/);
});

test('the Food video page: the real AI video is the first button, the on-phone storyboard the second, and what came back is one row each', () => {
  const food = AM.slice(AM.indexOf('data-am="vmuse"') - 400, AM.indexOf('data-am="vjob"') + 400);
  assert.ok(food.indexOf('data-am="vmuse"') < food.indexOf('data-am="vmake"')); assert.match(food, /<button class="btn pri" data-am="vmuse"' \+ \(FD\.asking \? ' disabled' : ''\) \+ '>/); assert.match(food, /W\.StudioMe \? W\.StudioMe\.card\(\) : ''/, 'who is in the video stands right under it'); assert.match(food, /'<button class="btn' \+ \(HO\(\) \? '' : ' pri'\) \+ '" data-am="vmake">'/);
  assert.match(AM, /var b = \{kind: 'food_video', title: fd\.title, steps: fd\.steps, bite: false, photo: true\}; if \(r\.alone\) b\.me = false; return W\.StudioConnect\.jobSend\(b, \{'food\.jpg': bl\}\)/, 'the plate itself goes with the job');
  assert.match(AM, /if \(k === 'vmuse'\) return askFood\(\);/); assert.match(AM, /if \(k === 'vjob'\) return openJob\(b\.dataset\.id\);/);
  assert.ok(!/vaskopen|askedMin|lowi\.fv\.asked/.test(AM), 'the old line "open your assistant and tell it to check" is gone');
  for (const k of ['withHelper', 'withHelperS', 'board', 'boardOnly', 'fromHelper', 'jobReady', 'jobWait']) { assert.equal(FC.t(k, 'en', { n: 'Muse', m: 3 }) !== k, true, k); assert.notEqual(FC.t(k, 'de', { n: 'Muse', m: 3 }), FC.t(k, 'en', { n: 'Muse', m: 3 }), k + ' de'); assert.ok(FC.t(k, 'es', { n: 'Muse', m: 3 }).length > 2, k + ' es'); }
  assert.equal(FC.t('withHelper', 'en', { n: 'Muse' }), 'Make it with Muse'); assert.match(FC.t('withHelperS', 'en', { n: 'Muse' }), /costs no credits here/);
});

test('the Make a video room and the Studio menu: sending never asks to connect first; the two videos are the two main rows', () => {
  /* 29 Dec 2026, evening (front page, tests/studio-front-20261229.test.cjs): the assistant is the first way where the hand-off exists, not only when nobody is connected. */
  assert.match(RX, /first: HO\(\) \? 'assistant' : ''\}\);/); assert.equal((RX.match(/HO\(\)\.open\(\{make: mk, onClose: handBack, onGone: handBack\}\)/g) || []).length, 2);
  assert.match(RX, /data-rx="jobHand"/); assert.match(RX, /function jobHand\(j\) \{ if \(HO\(\) && j\) HO\(\)\.open\(\{job: j\.id/);
  const rows = HOME.slice(HOME.indexOf('function aiRows('), HOME.indexOf('function aiMorePage('));
  assert.ok(rows.indexOf("row('remix'") < rows.indexOf("row('pfood'") && rows.indexOf("row('pfood'") < rows.indexOf("row('aimore'"), 'Talking video, Cooking video, More AI');
  const more = HOME.slice(HOME.indexOf('function aiMoreRows('), HOME.indexOf('function aiRows(')); assert.ok(!/row\('remix'/.test(more), 'the talking video is no longer behind More AI');
  assert.equal(FC.t('rowT', 'en'), 'Cooking video'); assert.equal(require('../studio/remix-core.js').t('rowT', 'en'), 'Talking video');
  assert.match(CX, /if \(k === 'add'\) \{ if \(W\.StudioHandoff\) return W\.StudioHandoff\.open\(/, 'connecting is the same two taps');
  assert.match(CX, /W\.StudioConnect = \{alHTML: alHTML, alTap: alTap, alKey: alKey, open: open, call: call,/);
  const at = s => { const i = PAGE.indexOf(s); assert.ok(i > 0, s); return i; };
  /* night: connect.css v5, connect-core.js and connect.js v6, handoff.js v3, ai-media.js v17, remix.js v11. 29 Dec 2026, evening (DECISIONS.md "The assistant gets what the rules assume"): connect.css 9, connect-core.js 8, handoff.js 7, remix.js 13, remix-core.js 11 */
  assert.ok(at('<script src="connect.js?v=16"></script>') < at('<script src="handoff.js?v=35"></script>'));
  for (const tag of ['connect.css?v=30', 'connect-core.js?v=43', 'home.js?v=36', 'ai-media.js?v=25', 'food-video-core.js?v=12', 'remix.js?v=24', 'remix-core.js?v=23']) at(tag); /* 30 Dec 2026 (the box look behind the tabs): home v24, member v8. Before: 23, 7. Monthly price: home v26 */
});

test('the decision is written down, with its limits', () => {
  const D = R('DECISIONS.md'), i = D.indexOf('## 29 Dec 2026: Send to your assistant in two taps (handoff)'); assert.ok(i > 0);
  const sec = D.slice(i, i + 6000);
  for (const w of ['studio/handoff.js', 'studio_connect_pass_20261229.sql', 'no second Yes', '180 minutes', '60 MB', 'HELPER', 'not tested with']) assert.ok(sec.includes(w), w);
  for (const f of ['SCREEN_MAP.md', 'DATA_CONTRACTS.md', 'ARCHITECTURE.md', 'TESTING.md']) assert.ok(R(f).includes('handoff'), f);
});

test('"Open Muse" opens the installed app: an address the app takes over, and its own address in the iPhone\'s Home Screen app', () => {
  assert.equal(CC.HELPER.open, 'https://muse.ai/chat', 'the front page "/" is not one the app takes over'); assert.match(CC.HELPER.app, /^[a-z]+:\/\/[a-z]+$/); assert.equal(CC.HELPER.get, 'https://muse.ai/join');
  /* 1 Jan 2027, night: through the page "Copied! Now paste it", before: copy(); openApp(e); */ assert.match(HO, /if \(k === 'open'\) \{ var mg = ST; give\(e, textOf\(job\(\)\), \{onOpen: function \(\) \{ if \(ST !== mg\) return; ST\.went = true; toldIt\(true\);/); /* 30 Dec 2026: one button that copies and opens instead of one that only opened the chat. */ assert.doesNotMatch(HO, /'chat'/);
  assert.match(HO, /if \(!H\.app \|\| !homeApp\(\)\) return;/, 'a browser tab and Android keep the plain link'); assert.match(HO, /webUntil = Date\.now\(\) \+ 30000; if \(me && me\.sentAt\) toldIt\(false\); if \(failed\) return failed\(\); if \(!me\) return S\.toast\(t\('hoNoApp'\)\); me\.msg = t\('hoNoApp'\)/, 'no dead end without the app');
});
test('the invite code is copied with the tap on "Get it free" and with its own button', () => {
  assert.match(HO, /data-ho="get" target="_blank"/); assert.match(HO, /if \(k === 'get' \|\| k === 'code'\) \{ if \(H\.code\) copyCode\(\); return; \}/);
  assert.match(CC.TX.hoCode[0], /within 48 hours/); assert.match(CC.TX.hoCode[1], /48 Stunden/); assert.match(CC.TX.hoCode[2], /48 horas/); for (const w of CC.TX.hoCodeGo) assert.ok(w.includes('{c}'));
});
/* 31 Dec 2026: "still_missing" is "not_told_yet" now: the files are here, only a number or a name was not said. */
