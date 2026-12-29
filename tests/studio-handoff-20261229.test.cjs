'use strict';
/* 29 Dec 2026 (later): the hand-off (DECISIONS.md "29 Dec 2026: Send to your assistant in two taps (handoff)").
   Emmanuel: "they simply have to click on a button, send it to, and then click another button that opens Muse ... I don't like
   the whole connect. This, that. So many clicks, so many buttons."
   A room makes the job and the Studio makes a pass: one address the person pastes to their own assistant. Opening it tells the
   assistant everything; sending the video back is one more address. No code, no "connect first", no second Yes.
   Checked here: the rules that need no server (studio/connect-core.js), the REAL function file against a stand-in database and
   file store that behave as supabase/tx/studio_connect_pass_20261229.sql says, the SQL's own guards, and the pages. The SQL itself
   ran in a throwaway PostgreSQL with the function file (TESTING.md); that run is not part of this file.
   Fixture people only: Lena is a member, Ana is not. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), crypto = require('crypto'), url = require('url');
const ROOT = path.join(__dirname, '..'), R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const CC = require('../studio/connect-core.js'), FC = require('../studio/food-video-core.js');
const HO = R('studio/handoff.js'), CSS = R('studio/connect.css'), FN = R('supabase/functions/studio-mcp/index.ts'), SQL = R('supabase/tx/studio_connect_pass_20261229.sql');
const AM = R('studio/ai-media.js'), RX = R('studio/remix.js'), HOME = R('studio/home.js'), CX = R('studio/connect.js'), PAGE = R('studio/index.html');
const BASE = 'https://db.example', F = BASE + '/functions/v1/studio-mcp', SRK = 'service-role-key', ANON = 'anon-key';
const LENA = '11111111-1111-4111-8111-111111111111', ANA = '33333333-3333-4333-8333-333333333333', SESSIONS = { 'session.lena.x': LENA, 'session.ana.x': ANA };
const sha = t => crypto.createHash('sha256').update(t).digest('hex'), HEX = /^[0-9a-f]{64}$/, TK = 'a'.repeat(43);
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

test('the page an assistant reads: plain steps, the job with ready addresses, the key offered once, and nothing it must guess', () => {
  const job = { id: 'j-1', kind: 'food_video', title: 'Eggs and potatoes', state: 'queued', payload: { rules: ['r1'] }, inputs: [{ name: 'food.jpg', url: 'https://files.example/x' }], put: 'https://files.example/put' };
  const d = CC.passDoc(BASE, TK, { minutes: 180, keyed: false, jobs: [job] }), all = JSON.stringify(d);
  assert.equal(d.steps.length, 4); assert.match(d.hello, /no sign-in, no code, nothing to ask them first/); assert.match(d.steps[3], /Do not post it anywhere/);
  assert.equal(d.jobs[0].send_back.done, F + '/go/' + TK + '/done?job=j-1&video_url='); assert.equal(d.jobs[0].send_back.put_to, 'https://files.example/put');
  assert.match(d.jobs[0].send_back.if_you_hold_the_file_itself, /uploaded=video\.mp4$/); assert.deepEqual(d.jobs[0].inputs, job.inputs);
  assert.match(d.stay_connected, new RegExp('/go/' + TK + '/key\\?name=')); assert.equal(d.link_works_for_minutes, 180); assert.equal(d.never.length, 3);
  assert.ok(!/uid|user_id|service|secret/i.test(all), 'no account id and no inner word on the page');
  const none = CC.passDoc(BASE, TK, { minutes: 5, keyed: true, jobs: [] });
  assert.equal(none.steps.length, 0); assert.match(none.hello, /Nothing is waiting/); assert.match(none.stay_connected, /already taken/);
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
  assert.deepEqual(f.inputs, ['food.jpg']); assert.match(f.rules[0], /inputs\/food\.jpg/); assert.match(f.rules[0], /Eggs, Potatoes/);
  assert.deepEqual(CC.foodJobOf({ title: 'Soup', steps: ['Carrots'] }).inputs, []); assert.match(CC.foodJobOf({ title: 'Soup', steps: ['Carrots'] }).rules[0], /^The dish: Soup/);
  const t = CC.talkJobOf({ text: 'I talk about my granola today', say: 'typed' });
  for (const j of [f, t]) assert.match(j.rules[j.rules.length - 1], /send_back on the page you opened, or upload_start and upload_complete/);
  for (const j of [f, t]) assert.match(j.rules[j.rules.length - 1], /Never post/);
  assert.deepEqual(CC.JOB_INPUTS, ['you.jpg', 'look.jpg', 'food.jpg']);
});

/* ---------------- the real function file against a stand-in database and file store ---------------- */
function world() {
  const db = { links: [], jobs: [], passes: [], files: {}, hops: {}, dns: null, members: new Set([LENA]), log: [], now: 1000, web: { '/final.mp4': [MP4, 'video/mp4'], '/still.jpg': [JPG, 'image/jpeg'], '/page': [Buffer.from('<!doctype html><title>x</title>'), 'text/html'], '/huge.mp4': [null, 'video/mp4'] } };
  const uuid = () => crypto.randomUUID(), live = p => p.expires > db.now;
  const rpc = {
    is_app_owner: () => false,
    studio_member_uid: ({ p }) => db.members.has(p),
    studio_connect_use: ({ p_hash }) => { const l = db.links.find(x => x.hash === p_hash && !x.off); return l && db.members.has(l.uid) ? { uid: l.uid, owner: false, over: false } : null; },
    studio_connect_state: ({ p_uid }) => ({ on: db.links.some(l => l.uid === p_uid && !l.off), since: null, used: null, waiting: 0 }),
    studio_connect_links_list: ({ p_uid }) => db.links.filter(l => l.uid === p_uid && !l.off).map(l => ({ id: l.id, name: l.name })),
    studio_connect_ask_mine: () => [],
    studio_connect_off: ({ p_uid }) => { db.links.forEach(l => { if (l.uid === p_uid) l.off = true; }); return true; },
    studio_job_create: ({ p_uid, p_kind, p_title, p_payload }) => { const j = { id: uuid(), uid: p_uid, kind: p_kind, state: 'queued', title: p_title, payload: p_payload, files: [], created_at: 't' }; db.jobs.unshift(j); return { id: j.id, waiting: 1 }; },
    studio_job_set: ({ p_uid, p_id, p_state, p_files }) => { const j = db.jobs.find(x => x.id === p_id && x.uid === p_uid && x.state !== 'deleted'); if (!j) return false; j.state = p_state; if (p_files) j.files = p_files; return true; },
    studio_connect_pass_open: ({ p_uid, p_hash, p_job, p_minutes, p_max }) => { assert.match(p_hash, HEX);
      if (!db.members.has(p_uid)) return { error: 'members' };
      if (p_job && !db.jobs.some(j => j.id === p_job && j.uid === p_uid && (j.state === 'queued' || j.state === 'working'))) return { error: 'job' };
      if (db.passes.filter(p => p.uid === p_uid).length >= p_max) return { error: 'limit' };
      db.passes.push({ uid: p_uid, hash: p_hash, job: p_job, expires: db.now + p_minutes * 60, calls: 0, keyed: false }); return { ok: true, minutes: p_minutes }; },
    studio_connect_pass_use: ({ p_hash, p_max }) => { const p = db.passes.find(x => x.hash === p_hash); if (!p || !live(p) || !db.members.has(p.uid)) return null; const over = p.calls >= p_max; if (!over) p.calls++;
      return { uid: p.uid, job: p.job, owner: false, keyed: p.keyed, minutes: Math.ceil((p.expires - db.now) / 60), over }; },
    studio_connect_pass_key: ({ p_hash, p_token_hash, p_name }) => { assert.match(p_token_hash, HEX); const p = db.passes.find(x => x.hash === p_hash); if (!p || !live(p)) return { state: 'gone' }; if (p.keyed) return { state: 'taken' };
      if (!db.members.has(p.uid)) return { state: 'members' }; db.links.push({ id: uuid(), uid: p.uid, hash: p_token_hash, name: p_name }); p.keyed = true; return { state: 'ok' }; },
    studio_connect_pass_end: ({ p_uid }) => { let n = 0; db.passes.forEach(p => { if (p.uid === p_uid && live(p)) { p.expires = db.now; n++; } }); return n; },
  };
  db.fetch = async (input, init) => {
    const u = new URL(typeof input === 'string' ? input : input.url), h = new Headers(init && init.headers), who = (h.get('authorization') || '').replace(/^Bearer /, ''), method = (init && init.method) || 'GET';
    const J = (status, v) => new Response(JSON.stringify(v), { status, headers: { 'content-type': 'application/json' } });
    if (u.hostname === 'cdn.lena-kocht.example') {      /* the open internet, as far as this test goes */
      db.log.push({ path: 'WEB ' + u.pathname, body: '', who: '' });
      if (db.hops[u.pathname]) return new Response(null, { status: 302, headers: { location: db.hops[u.pathname] } });
      const hit = db.web[u.pathname]; if (!hit) return new Response('no', { status: 404 });
      if (!hit[0]) return new Response('x', { status: 200, headers: { 'content-type': hit[1], 'content-length': String(90 * 1024 * 1024) } });
      const r = new Response(hit[0], { status: 200, headers: { 'content-type': hit[1] } }); Object.defineProperty(r, 'url', { value: u.href }); return r;
    }
    assert.equal(u.origin, BASE, 'nothing else is asked: ' + u.origin);
    const raw = init && init.body != null ? init.body : '', body = typeof raw === 'string' ? raw : '';
    db.log.push({ path: u.pathname + u.search, body, who });
    if (u.pathname === '/auth/v1/user') return SESSIONS[who] ? J(200, { id: SESSIONS[who] }) : J(401, {});
    if (u.pathname.startsWith('/storage/v1/')) {
      assert.equal(who, SRK, 'the file store is asked with the service role only'); const p = u.pathname.replace('/storage/v1/', '');
      if (p.startsWith('object/upload/sign/studio-assistant/')) return J(200, { url: '/' + p + '?token=up' });
      if (p === 'object/list/studio-assistant') { const b = JSON.parse(body || '{}'); return J(200, Object.keys(db.files).filter(k => k.startsWith(b.prefix + '/')).map(k => ({ name: k.slice(b.prefix.length + 1) }))); }
      if (p.startsWith('object/sign/studio-assistant/')) { const k = p.replace('object/sign/studio-assistant/', ''); return db.files[k] ? J(200, { signedURL: '/object/sign/studio-assistant/' + k + '?token=dl' }) : J(400, {}); }
      if (method === 'POST' && p.startsWith('object/studio-assistant/')) { db.files[p.replace('object/studio-assistant/', '')] = { bytes: raw.length || raw.byteLength, type: h.get('content-type') }; return J(200, { Key: p }); }
      return J(404, {});
    }
    const p = u.pathname.replace('/rest/v1/', '');
    if (p.startsWith('rpc/')) { const f = rpc[p.slice(4)]; if (!f) return J(404, {}); if (p !== 'rpc/is_app_owner') assert.equal(who, SRK, 'the database is asked with the service role only'); return J(200, f(JSON.parse(body || '{}'))); }
    if (p === 'studio_assistant_jobs') { const uid = (u.searchParams.get('uid') || '').replace('eq.', ''); return J(200, db.jobs.filter(j => j.uid === uid && j.state !== 'deleted')); }
    return J(200, []);
  };
  return db;
}
let HANDLER = null;
async function withWorld(db, work) {
  if (!HANDLER) {
    globalThis.Deno = { env: { get: k => ({ SUPABASE_URL: BASE, SUPABASE_ANON_KEY: ANON, SUPABASE_SERVICE_ROLE_KEY: SRK })[k] }, serve: h => { HANDLER = h; } };
    await import(url.pathToFileURL(path.join(ROOT, 'supabase/functions/studio-mcp/index.ts')).href); await new Promise(r => setImmediate(r)); await new Promise(r => setImmediate(r));
  }
  const realFetch = globalThis.fetch, said = [], real = {};
  for (const k of ['log', 'info', 'warn', 'error', 'debug']) { real[k] = console[k]; console[k] = (...a) => { const line = a.join(' '); if (!/^\(node:\d+\) /.test(line)) said.push(line); }; }
  globalThis.fetch = db.fetch;
  const app = async (session, body) => { const r = await HANDLER(new Request(F, { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://lowispike.com', authorization: 'Bearer ' + session }, body: JSON.stringify(body) })); return { status: r.status, j: await r.json().catch(() => null) }; };
  const get = async (u, o) => { const r = await HANDLER(new Request(u, o || { method: 'GET' })); return { status: r.status, j: await r.json().catch(() => null), r }; };
  try { return await work({ app, get, said }); } finally { globalThis.fetch = realFetch; for (const k of Object.keys(real)) console[k] = real[k]; }
}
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
    assert.equal(r.status, 200); assert.equal(r.r.headers.get('cache-control'), 'no-store'); assert.equal(r.r.headers.get('x-robots-tag'), 'noindex'); assert.equal(r.r.headers.get('access-control-allow-origin'), '*');
    assert.equal(r.j.jobs.length, 1); assert.equal(r.j.jobs[0].id, job); assert.equal(r.j.jobs[0].inputs[0].name, 'food.jpg'); assert.match(r.j.jobs[0].inputs[0].url, /^https:\/\/db\.example\/storage\/v1\/object\/sign\//);
    assert.ok(r.j.jobs[0].send_back.done.startsWith(P + '/done?job=' + job)); assert.match(r.j.jobs[0].send_back.put_to, /object\/upload\/sign\/studio-assistant\/.*\/video\.mp4\?token=/);
    assert.ok(!JSON.stringify(r.j).replace(/https:\/\/[^"\s]+/g, '').includes(LENA), 'the page does not show the account id in words');      /* it is inside the signed addresses only */
    assert.equal(said.length, 0, 'nothing is logged');
  });
});

test('the function: the video comes back by its address with one GET; a page, http, a number or 90 MB are refused in words an assistant can act on', async () => {
  const db = world();
  await withWorld(db, async ({ app, get, said }) => {
    const job = (await app('session.lena.x', FOOD)).j.id, P = (await app('session.lena.x', { action: 'pass_open', job })).j.url, D = P + '/done?job=' + job + '&video_url=';
    let r = await get(D + enc(WEB + '/page')); assert.equal(r.status, 400); assert.equal(r.j.error, 'video_not_taken'); assert.match(r.j.note, /web page about the video is not the video/);
    r = await get(D + enc('http://cdn.lena-kocht.example/final.mp4')); assert.equal(r.status, 400); assert.match(r.j.note, /not an https address/);
    r = await get(D + enc('https://127.0.0.1/final.mp4')); assert.equal(r.status, 400);
    assert.ok(!db.log.some(l => /^WEB/.test(l.path) && !/\/page$/.test(l.path)), 'a refused address is never fetched');
    r = await get(D + enc(WEB + '/huge.mp4')); assert.equal(r.status, 400); assert.match(r.j.note, /60 MB/);
    r = await get(D + enc(WEB + '/missing.mp4')); assert.equal(r.status, 400); assert.match(r.j.note, /answered 404/);
    r = await get(P + '/done?job=' + job); assert.equal(r.status, 400); assert.equal(r.j.error, 'nothing_sent');
    assert.equal(db.jobs[0].files.length, 0, 'nothing was kept from the refused tries');
    r = await get(D + enc(WEB + '/final.mp4') + '&image_url=' + enc(WEB + '/still.jpg'));
    assert.equal(r.status, 200); assert.equal(r.j.ok, true); assert.deepEqual(r.j.kept, ['video.mp4', 'still-1.jpg']); assert.match(r.j.say_to_your_person, /Your video is in LOWiSPIKE/);
    assert.equal(db.jobs[0].state, 'ready'); assert.deepEqual(db.jobs[0].files.map(f => f.kind), ['video', 'image']); assert.equal(db.files[LENA + '/' + job + '/video.mp4'].type, 'video/mp4');
    r = await app('session.lena.x', { action: 'jobs_pull' }); assert.equal(r.j.jobs[0].state, 'ready'); assert.match(r.j.jobs[0].files[0].url, /^https:\/\/db\.example\/storage\//);      /* the Studio page shows it */
    r = await get(P); assert.equal(r.j.jobs.length, 0); assert.match(r.j.hello, /Nothing is waiting/);
    r = await get(P + '/done', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ job, image_url: WEB + '/still.jpg' }) });
    assert.equal(r.status, 200, 'a ready job still takes a still, by POST too'); assert.equal(db.jobs[0].files.length, 2);
    assert.equal(said.length, 0);
  });
});

test('the function: the other way back (the bytes to the signed address, then done) and a file that never arrived', async () => {
  const db = world();
  await withWorld(db, async ({ app, get }) => {
    const job = (await app('session.lena.x', FOOD)).j.id, P = (await app('session.lena.x', { action: 'pass_open', job })).j.url;
    let r = await get(P + '/done?job=' + job + '&uploaded=video.mp4'); assert.equal(r.status, 400); assert.equal(r.j.error, 'not_uploaded');
    db.files[LENA + '/' + job + '/video.mp4'] = { bytes: 99 };
    r = await get(P + '/done?job=' + job + '&uploaded=video.mp4'); assert.equal(r.status, 200); assert.equal(db.jobs[0].state, 'ready');
    r = await get(P + '/done?job=' + job + '&uploaded=' + enc('../../x/video.mp4')); assert.ok(r.status === 200 || r.status === 400); assert.ok(db.jobs[0].files.every(f => f.path.startsWith(LENA + '/' + job + '/')), 'a file outside the job is never taken');
  });
});

test('the function: the pass is traded once for a key that stays; the Connect page lists the assistant and "Switch off" ends open passes', async () => {
  const db = world();
  await withWorld(db, async ({ app, get }) => {
    const P = (await app('session.lena.x', { action: 'pass_open' })).j.url;
    let r = await get(P + '/key?name=Muse'); assert.equal(r.status, 200); assert.match(r.j.access_token, /^[A-Za-z0-9_-]{43,}$/); assert.match(r.j.keep, /does not expire/);
    const key = r.j.access_token; assert.equal(db.links[0].hash, sha(key)); assert.equal(db.links[0].name, 'Muse'); for (const l of db.log) assert.ok(!l.path.includes(key) && !l.body.includes(key), 'only the hash of the key reaches the database');
    r = await get(P + '/key?name=Muse'); assert.equal(r.status, 409); assert.equal(r.j.error, 'already_taken'); assert.equal(db.links.length, 1);
    r = await app('session.lena.x', { action: 'link_state' }); assert.equal(r.j.on, true); assert.equal(r.j.links[0].name, 'Muse');
    const m = await HANDLER(new Request(F, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', authorization: 'Bearer ' + key }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }) }));
    assert.equal(m.status, 200); assert.ok((await m.json()).result.tools.length >= 11, 'the key works at the ordinary door');
    r = await get(P); assert.match(r.j.stay_connected, /already taken/);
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
    const P0 = (await app('session.lena.x', { action: 'pass_open' })).j.url; r = await get(P0); assert.equal(r.j.jobs.length, 2, 'a pass without a job shows what waits');
    r = await get(F + '/go/' + 'b'.repeat(43)); assert.equal(r.status, 404); assert.equal(r.j.error, 'link_too_old');
    db.now += CC.PASS.minutes * 60 + 1; r = await get(P1); assert.equal(r.status, 404, 'after its time the pass is over');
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
    const job = (await app('session.lena.x', FOOD)).j.id, P = (await app('session.lena.x', { action: 'pass_open', job })).j.url, D = P + '/done?job=' + job + '&video_url=';
    const asked = () => db.log.filter(l => /^WEB/.test(l.path)).length;
    for (const to of ['https://127.0.0.1/a.mp4', 'http://cdn.lena-kocht.example/final.mp4', 'https://db.internal/a.mp4']) {
      db.hops['/hop'] = to; const n = asked(), r = await get(D + enc(WEB + '/hop')); assert.equal(r.status, 400, to); assert.match(r.j.note, /not an https address/); assert.equal(asked(), n + 1, 'only the first address was asked: ' + to);
    }
    db.hops['/loop'] = '/loop'; let r = await get(D + enc(WEB + '/loop')); assert.equal(r.status, 400); assert.match(r.j.note, /sends on and on/);
    try {
      globalThis.Deno.resolveDns = async (h, k) => { if (k === 'A') return ['93.184.216.34']; return ['fd00::5']; };
      let n = asked(); r = await get(D + enc(WEB + '/final.mp4')); assert.equal(r.status, 400, 'one inside address is enough to refuse'); assert.equal(asked(), n);
      globalThis.Deno.resolveDns = async (h, k) => { if (k === 'A') return ['93.184.216.34']; throw new Error('none'); };
      db.hops['/ok'] = '/final.mp4'; r = await get(D + enc(WEB + '/ok')); assert.equal(r.status, 200, 'an honest redirect still works'); assert.deepEqual(r.j.kept, ['video.mp4']);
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
  assert.match(door, /AbortSignal\.timeout\(45000\)/); assert.match(door, /redirect: "manual"/); assert.ok(!/redirect: "follow"/.test(door), 'a redirect is never followed before it is checked'); assert.equal((door.match(/CC\.PASS\.maxBytes/g) || []).length, 2);
  assert.match(door, /CC\.sniff\(all\)/); assert.match(door, /what\.kind !== want/);
  assert.match(door, /studio_connect_pass_use/); assert.match(door, /who\.over === true/); assert.match(door, /!only \|\| j\.id === only/);
  assert.ok(!/studioOf\(|swipe|studio_accounts/.test(door), 'a pass shows jobs, never the swipe file or the account');
  assert.match(FN, /if \(d\.door === "pass"\) return pass\(req, d\.token, d\.act \|\| ""\);/);
  assert.match(FN, /b\.action === "pass_open"/); assert.ok(!/error: "no_link"/.test(FN), 'no "connect first" any more');
  assert.match(FN, /studio_connect_pass_end/);
  assert.equal(R('supabase/functions/studio-mcp/connect-core.ts').includes('function passDoc('), true, 'the server\'s copy of the core has the pass');
});

/* ---------------- the pages ---------------- */
test('the hand-off page: two taps, then the finished video in the same place; no code, no Yes, nothing by itself', () => {
  assert.match(HO, /W\.StudioHandoff = \{open: open/); assert.match(HO, /action: 'pass_open'/); assert.match(HO, /C\.passSay\(L, j\.url, !me\.join\)/);
  assert.match(HO, /btn\('copy', t\(ST\.copied \? 'hoCopied' : 'hoCopy'\), 'ld-btn--primary', H\.open \? '1' : ''/, 'tap 1: copy; numbered only when there is a second button to count to');
  assert.match(HO, /data-ho="open" href="' \+ esc\(H\.open\)/, 'tap 2: open the assistant (once its address is set)');
  assert.match(HO, /share = !H\.open && canShare\(\)/, 'without that address the phone\'s own Send sheet is tap 1');
  assert.match(HO, /navigator\.share\(\{text: me\.text\}\)/); assert.match(HO, /S\.copy\(me\.text\)/);
  assert.ok(!/ask_open|ask_yes|codeShow|user_code/.test(HO), 'no code and no Yes on this page');
  assert.match(HO, /<video class="ho-vid"/); for (const k of ['save', 'post', 'del']) assert.match(HO, new RegExp("btn\\('" + k + "'"));
  assert.match(HO, /if \(D\.hidden \|\| Date\.now\(\) - me\.since > LONG\) return;/, 'it asks the server only while the page is on screen, and not for ever');
  assert.match(HO, /onClose: function \(\) \{ clearTimeout\(pollT\)/); assert.ok(!/setInterval/.test(HO));
  assert.match(HO, /action: 'job_posted'/); assert.ok(HO.indexOf("navigator.share({files: [fl]") < HO.indexOf("action: 'job_posted'"), 'posted is only said after the person\'s own share');
  assert.match(HO, /if \(!me\.sure\) \{ me\.sure = true;/, 'Delete asks for a second tap');
  for (const k of (HO.match(/t\('(ho\w+)'/g) || []).map(s => s.slice(3, -1)).concat(['hoWork', 'hoWait', 'hoLeadJob', 'hoLeadJoin', 'hoThen', 'hoThenJoin', 'hoFine', 'hoFineJoin', 'hoSub', 'hoSubJoin', 'hoSave', 'hoSavePic', 'hoFull', 'hoLimit', 'hoFail', 'hoDoneT', 'hoT', 'hoAdd', 'passSayJob', 'passSayJoin'])) {
    const w = CC.TX[k]; assert.ok(Array.isArray(w) && w.length === 3 && w.every(x => typeof x === 'string' && x.length > 1), 'three languages: ' + k); assert.equal(new Set(w).size >= 2, true, k);
  }
  for (const w of Object.keys(CC.TX).filter(k => /^ho[A-Z]/.test(k)).map(k => CC.TX[k].join(' '))) assert.ok(!/\b(MCP|OAuth|token|API|queue|billing|server)\b/i.test(w), 'plain words: ' + w.slice(0, 40));
  assert.match(CSS, /\.ho \.ld-btn--block\{box-sizing:border-box;width:100%;text-decoration:none;min-height:56px/, 'the link that opens the assistant is as wide as the button above it'); assert.match(CSS, /\.ho-text\{[^}]*user-select:all/);
  assert.deepEqual(Object.keys(CC.HELPER), ['name', 'open', 'get', 'code']); assert.equal(CC.HELPER.name, 'Muse');
  for (const u of [CC.HELPER.open, CC.HELPER.get]) assert.match(u, /^https:\/\/muse\.ai\//, 'its own public address'); assert.match(HO, /H\.get && H\.code \?/); assert.match(CC.TX.hoCode[0], /still works without it/);
});

test('the Food video page: the real AI video is the first button, the on-phone storyboard the second, and what came back is one row each', () => {
  const food = AM.slice(AM.indexOf('data-am="vmuse"') - 400, AM.indexOf('data-am="vjob"') + 400);
  assert.ok(food.indexOf('data-am="vmuse"') < food.indexOf('data-am="vmake"')); assert.match(food, /<button class="btn pri" data-am="vmuse">/); assert.match(food, /'<button class="btn' \+ \(HO\(\) \? '' : ' pri'\) \+ '" data-am="vmake">'/);
  assert.match(AM, /jobSend\(\{kind: 'food_video', title: fd\.title, steps: fd\.steps, bite: false, photo: true\}, \{'food\.jpg': bl\}\)/, 'the plate itself goes with the job');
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
  assert.match(CX, /W\.StudioConnect = \{open: open, call: call,/);
  const at = s => { const i = PAGE.indexOf(s); assert.ok(i > 0, s); return i; };
  assert.ok(at('<script src="connect.js?v=5"></script>') < at('<script src="handoff.js?v=2"></script>'));
  for (const tag of ['connect.css?v=4', 'connect-core.js?v=5', 'home.js?v=20', 'ai-media.js?v=16', 'food-video-core.js?v=7', 'remix.js?v=10', 'remix-core.js?v=10']) at(tag);
});

test('the decision is written down, with its limits', () => {
  const D = R('DECISIONS.md'), i = D.indexOf('## 29 Dec 2026: Send to your assistant in two taps (handoff)'); assert.ok(i > 0);
  const sec = D.slice(i, i + 6000);
  for (const w of ['studio/handoff.js', 'studio_connect_pass_20261229.sql', 'no second Yes', '180 minutes', '60 MB', 'HELPER', 'not tested with']) assert.ok(sec.includes(w), w);
  for (const f of ['SCREEN_MAP.md', 'DATA_CONTRACTS.md', 'ARCHITECTURE.md', 'TESTING.md']) assert.ok(R(f).includes('handoff'), f);
});
