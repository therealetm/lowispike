'use strict';
/* tests/studio-world.cjs (29 Dec 2026, night): the stand-in database, file store and open internet for the assistant's function file
   (supabase/functions/studio-mcp/index.ts). It behaves as supabase/tx/studio_connect_pass_20261229.sql and studio_job_flow_20261229.sql
   say; the SQL itself ran in a throwaway PostgreSQL (TESTING.md). Used by studio-handoff-20261229 and studio-preview-20261229.
   Fixture people only: Lena is a member, Ana is not. Not a test file itself. */
const assert = require('node:assert/strict'), path = require('path'), crypto = require('crypto'), url = require('url');
const ROOT = path.join(__dirname, '..'), BASE = 'https://db.example', F = BASE + '/functions/v1/studio-mcp', SRK = 'service-role-key', ANON = 'anon-key';
const LENA = '11111111-1111-4111-8111-111111111111', ANA = '33333333-3333-4333-8333-333333333333', SESSIONS = { 'session.lena.x': LENA, 'session.ana.x': ANA }, HEX = /^[0-9a-f]{64}$/;
const MP4 = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from('ftypisom'), Buffer.alloc(400, 7)]), JPG = Buffer.concat([Buffer.from([0xFF, 0xD8, 0xFF, 0xE0]), Buffer.alloc(200, 3)]);

/* ---------------- the real function file against a stand-in database and file store ---------------- */
function world() {
  const db = { me: {}, always: {}, phones: [], pushed: [], swipe: [], links: [], jobs: [], passes: [], files: {}, hops: {}, dns: null, members: new Set([LENA]), log: [], now: 1000, web: { '/final.mp4': [MP4, 'video/mp4'], '/still.jpg': [JPG, 'image/jpeg'], '/page': [Buffer.from('<!doctype html><title>x</title>'), 'text/html'], '/huge.mp4': [null, 'video/mp4'] } };
  const uuid = () => crypto.randomUUID(), at = () => new Date().toISOString(), OPEN = ['queued', 'working', 'preview_ready', 'approved'], mine = (uid, id) => db.jobs.find(j => j.id === id && j.uid === uid && j.state !== 'deleted');
  /* a pass lives for its minutes, and while its own video is open (at most a week) */
  const live = p => p.ended !== true && (p.expires > db.now || (p.job && db.now < p.expires + 7 * 86400 && db.jobs.some(j => j.id === p.job && OPEN.includes(j.state))));
  const rpc = {
    is_app_owner: () => false,
    studio_member_uid: ({ p }) => db.members.has(p),
    studio_connect_use: ({ p_hash }) => { const l = db.links.find(x => x.hash === p_hash && !x.off); return l && db.members.has(l.uid) ? { uid: l.uid, owner: false, over: false } : null; },
    studio_connect_state: ({ p_uid }) => ({ on: db.links.some(l => l.uid === p_uid && !l.off), since: null, used: null, waiting: 0 }),
    studio_connect_links_list: ({ p_uid }) => db.links.filter(l => l.uid === p_uid && !l.off).map(l => ({ id: l.id, name: l.name })),
    studio_connect_ask_mine: () => [],
    studio_connect_off: ({ p_uid }) => { db.links.forEach(l => { if (l.uid === p_uid) l.off = true; }); return true; },
    studio_job_create: ({ p_uid, p_kind, p_title, p_payload }) => { const j = { id: uuid(), uid: p_uid, kind: p_kind, state: 'queued', title: p_title, payload: p_payload, files: [], created_at: at(), progress: null, reports: {} }; db.jobs.unshift(j); return { id: j.id, waiting: 1 }; },
    /* 29 Dec 2026, night: the steps of a video, as supabase/tx/studio_job_flow_20261229.sql has them */
    studio_assistant_always: ({ p_uid, p_on }) => { if (p_on != null) db.always[p_uid] = p_on; return db.always[p_uid] === true; },
    studio_job_create_daily: ({ p_uid, p_title, p_payload }) => { if (!db.always[p_uid]) return { none: 'off' }; if (db.jobs.some(j => j.uid === p_uid && OPEN.includes(j.state))) return { none: 'open' }; if (db.jobs.some(j => j.uid === p_uid && j.day)) return { none: 'today' };
      const r = rpc.studio_job_create({ p_uid, p_kind: 'food_video', p_title, p_payload }); db.jobs[0].day = 'today'; return { id: r.id }; },
    studio_job_seen: ({ p_uid, p_id, p_pick }) => { const j = mine(p_uid, p_id); if (!j) return null; if (p_pick && j.state === 'queued') Object.assign(j, { state: 'working', started_at: at(), progress: { stage: 'picked_up', at: at() } }); else if (p_pick && j.state === 'approved' && !j.official_started_at) Object.assign(j, { official_started_at: at(), progress: { stage: 'picked_up', at: at() } }); j.seen_at = at(); return { state: j.state, always: db.always[p_uid] === true }; },
    studio_job_progress: ({ p_uid, p_id, p_stage, p_left, p_done, p_of }) => { const j = mine(p_uid, p_id); if (!j || !OPEN.includes(j.state)) return null; assert.match(p_stage, /^[a-z_]{2,24}$/); j.progress = { stage: p_stage, at: at() }; if (p_left > 0) j.progress.left = p_left; if (p_done != null) j.progress.done = p_done; if (p_of > 0) j.progress.of = p_of;
      if (j.state === 'queued') { j.state = 'working'; j.started_at = at(); } if (j.state === 'approved') j.official_started_at = j.official_started_at || at(); return { state: j.state }; },
    studio_job_deliver: ({ p_uid, p_id, p_phase, p_files, p_report }) => { const j = mine(p_uid, p_id), alw = db.always[p_uid] === true; if (!j || j.state === 'posted') return { error: 'gone' }; if (p_phase === 'official' && j.state !== 'approved' && j.state !== 'official_ready') return { error: 'not_approved', state: j.state };
      const film = p_files.some(f => f.kind === 'video'); j.files = j.files.filter(e => !p_files.some(n => n.path === e.path) && !(film && e.kind === 'video' && (e.of || '') === p_phase)).concat(p_files);
      if (p_phase === 'still') return { state: j.state, always: alw };
      const sec = ((j.reports || {})[p_phase] || {}).sec || Math.max(1, Math.round((Date.now() - new Date(p_phase === 'official' ? j.official_started_at || j.approved_at : j.started_at || j.created_at)) / 1000)); j.reports = Object.assign({}, j.reports, { [p_phase]: Object.assign({}, (j.reports || {})[p_phase], p_report, { sec }) });
      j.state = p_phase === 'final' ? 'ready' : p_phase === 'official' ? 'official_ready' : j.state === 'approved' || j.state === 'official_ready' ? j.state : alw ? 'approved' : 'preview_ready'; j.progress = null; if (p_phase !== 'official') j.preview_at = j.preview_at || at(); else j.official_at = j.official_at || at();
      if (j.state === 'approved') { j.approved_at = j.approved_at || at(); j.approved_by = j.approved_by || 'always'; } return { state: j.state, always: alw, sec }; },
    studio_job_report: ({ p_uid, p_id, p_phase, p_report }) => { const j = mine(p_uid, p_id); if (!j || !(j.reports || {})[p_phase]) return false; const r = Object.assign({}, p_report); delete r.sec; Object.assign(j.reports[p_phase], r); return true; },
    studio_job_approve: ({ p_uid, p_id }) => { const j = mine(p_uid, p_id); if (!j || (j.state !== 'preview_ready' && j.state !== 'approved')) return null; if (j.state === 'preview_ready') Object.assign(j, { state: 'approved', approved_at: at(), approved_by: 'person' }); return { state: j.state, watching: Date.now() - new Date(j.seen_at || 0) < 90000 }; },
    studio_job_expect: () => ({}),
    studio_job_set: ({ p_uid, p_id, p_state, p_files }) => { const j = db.jobs.find(x => x.id === p_id && x.uid === p_uid && x.state !== 'deleted'); if (!j) return false; j.state = p_state; if (p_files) j.files = p_files; return true; },
    studio_connect_pass_open: ({ p_uid, p_hash, p_job, p_minutes, p_max }) => { assert.match(p_hash, HEX);
      if (!db.members.has(p_uid)) return { error: 'members' };
      if (p_job && !db.jobs.some(j => j.id === p_job && j.uid === p_uid && OPEN.includes(j.state))) return { error: 'job' };
      if (db.passes.filter(p => p.uid === p_uid).length >= p_max) return { error: 'limit' };
      db.passes.push({ uid: p_uid, hash: p_hash, job: p_job, expires: db.now + p_minutes * 60, calls: 0, keyed: false }); return { ok: true, minutes: p_minutes }; },
    studio_connect_pass_use: ({ p_hash, p_max }) => { const p = db.passes.find(x => x.hash === p_hash); if (!p || !live(p) || !db.members.has(p.uid)) return null; const over = p.calls >= p_max; if (!over) p.calls++;
      return { uid: p.uid, job: p.job, owner: false, keyed: p.keyed, minutes: Math.ceil((p.expires - db.now) / 60), over }; },
    studio_connect_pass_key: ({ p_hash, p_token_hash, p_name }) => { assert.match(p_token_hash, HEX); const p = db.passes.find(x => x.hash === p_hash); if (!p || !live(p)) return { state: 'gone' }; if (p.link && db.links.find(l => l.id === p.link).off) return { state: 'off' };
      if (!db.members.has(p.uid)) return { state: 'members' }; const was = p.link && db.links.find(l => l.id === p.link); if (was) { was.hash = p_token_hash; return { state: 'ok', again: true }; }
      const l = { id: uuid(), uid: p.uid, hash: p_token_hash, name: p_name }; db.links.push(l); p.link = l.id; p.keyed = true; return { state: 'ok', again: false }; },
    /* 29 Dec 2026, late night: the person's photos and voice, as supabase/tx/studio_me_20261229.sql keeps them */
    studio_me: ({ p_uid, p_patch }) => { const m = db.me[p_uid] = db.me[p_uid] || { photos: [], voice: {}, sample: null, used: null }; if (p_patch) for (const k of ['photos', 'voice', 'sample', 'used']) if (k in p_patch) m[k] = p_patch[k] == null ? { photos: [], voice: {}, sample: null, used: null }[k] : p_patch[k]; return JSON.parse(JSON.stringify(m)); },
    studio_connect_pass_end: ({ p_uid }) => { let n = 0; db.passes.forEach(p => { if (p.uid === p_uid && live(p)) { p.ended = true; n++; } }); return n; },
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
    if (/push\.apple\.com$/.test(u.hostname)) { db.pushed.push({ to: u.href, bytes: init.body.length }); return new Response('', { status: 201 }); }
    assert.equal(u.origin, BASE, 'nothing else is asked: ' + u.origin);
    const raw = init && init.body != null ? init.body : '', body = typeof raw === 'string' ? raw : '';
    db.log.push({ path: u.pathname + u.search, body, who });
    if (u.pathname === '/auth/v1/user') return SESSIONS[who] ? J(200, { id: SESSIONS[who] }) : J(401, {});
    if (u.pathname.startsWith('/storage/v1/')) {
      assert.equal(who, SRK, 'the file store is asked with the service role only'); const p = u.pathname.replace('/storage/v1/', '');
      if (method === 'DELETE' && p === 'object/studio-assistant') { for (const k of JSON.parse(body).prefixes) delete db.files[k]; return J(200, []); }
      if (p === 'object/sign/studio-assistant') return J(200, JSON.parse(body).paths.map(k => db.files[k] ? { path: k, error: null, signedURL: '/object/sign/studio-assistant/' + k + '?token=dl' } : { path: k, error: 'none', signedURL: null }));
      if (p.startsWith('object/upload/sign/studio-assistant/')) return J(200, { url: '/' + p + '?token=up' });
      if (p === 'object/list/studio-assistant') { const b = JSON.parse(body || '{}'); return J(200, Object.keys(db.files).filter(k => k.startsWith(b.prefix + '/')).map(k => k.slice(b.prefix.length + 1)).map(n => n.includes('/') ? { name: n.split('/')[0], id: null } : { name: n, id: 'x' }).filter(o => !b.search || o.name === b.search)); }
      if (p.startsWith('object/sign/studio-assistant/')) { const k = p.replace('object/sign/studio-assistant/', ''); return db.files[k] ? J(200, { signedURL: '/object/sign/studio-assistant/' + k + '?token=dl' }) : J(400, {}); }
      if (method === 'POST' && p.startsWith('object/studio-assistant/')) { db.files[p.replace('object/studio-assistant/', '')] = { bytes: raw.length || raw.byteLength, type: h.get('content-type') }; return J(200, { Key: p }); }
      return J(404, {});
    }
    const p = u.pathname.replace('/rest/v1/', '');
    if (p.startsWith('rpc/')) { const f = rpc[p.slice(4)]; if (!f) return J(404, {}); if (p !== 'rpc/is_app_owner') assert.equal(who, SRK, 'the database is asked with the service role only'); return J(200, f(JSON.parse(body || '{}'))); }
    if (p === 'studio_accounts' || p === 'studio_config') return J(200, p === 'studio_accounts' && db.swipe.length ? [{ doc: { swipe: db.swipe }, data: { swipe: db.swipe } }] : p === 'studio_config' && db.swipe.length ? [{ id: 'main', data: { swipe: db.swipe } }] : []);
    if (p === 'n1_push') return J(200, db.phones);
    if (p === 'studio_assistant_jobs') { const uid = (u.searchParams.get('uid') || '').replace('eq.', ''); return J(200, db.jobs.filter(j => j.uid === uid && j.state !== 'deleted')); }
    return J(200, []);
  };
  return db;
}
let HANDLER = null;
const KEYS = {};      /* the push keys, when a test sets them */
async function withWorld(db, work) {
  if (!HANDLER) {
    globalThis.Deno = { env: { get: k => ({ SUPABASE_URL: BASE, SUPABASE_ANON_KEY: ANON, SUPABASE_SERVICE_ROLE_KEY: SRK, ...KEYS })[k] }, serve: h => { HANDLER = h; } };
    await import(url.pathToFileURL(path.join(ROOT, 'supabase/functions/studio-mcp/index.ts')).href); await new Promise(r => setImmediate(r)); await new Promise(r => setImmediate(r));
  }
  const realFetch = globalThis.fetch, said = [], real = {};
  for (const k of ['log', 'info', 'warn', 'error', 'debug']) { real[k] = console[k]; console[k] = (...a) => { const line = a.join(' '); if (!/^\(node:\d+\) /.test(line)) said.push(line); }; }
  globalThis.fetch = db.fetch;
  const app = async (session, body) => { const r = await HANDLER(new Request(F, { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://lowispike.com', authorization: 'Bearer ' + session }, body: JSON.stringify(body) })); return { status: r.status, j: await r.json().catch(() => null) }; };
  const get = async (u, o) => { const r = await HANDLER(new Request(u, o || { method: 'GET' })); return { status: r.status, j: await r.json().catch(() => null), r }; };
  try { return await work({ app, get, said, raw: r => HANDLER(r) }); } finally { globalThis.fetch = realFetch; for (const k of Object.keys(real)) console[k] = real[k]; }
}
/* a preview is taken only when every picture was looked at and enough of them are there (connect-core.js gateOf): the stills of a job, as the
   assistant sends them one by one, and the words that say it looked */
const CHECKED = '&checked=person,hands,food,order,real';
async function sendStills(db, get, P, job, n) { for (let i = 1; i <= (n || 10); i++) { const at = '/shot-' + i + '.jpg'; db.web[at] = [Buffer.concat([JPG, Buffer.from('shot' + i)]), 'image/jpeg']; const r = await get(P + '/done?job=' + job + '&image_url=' + encodeURIComponent('https://cdn.lena-kocht.example' + at) + '&name=still-' + i + '.png'); assert.equal(r.status, 200, 'still ' + i); } }
module.exports = { CHECKED, sendStills, world, withWorld, KEYS, BASE, F, SRK, LENA, ANA, MP4, JPG };
