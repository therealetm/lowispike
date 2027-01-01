'use strict';
/* tests/studio-world.cjs (29 Dec 2026, night): the stand-in database, file store and open internet for the assistant's function file
   (supabase/functions/studio-mcp/index.ts). It behaves as supabase/tx/studio_connect_pass_20261229.sql and studio_job_flow_20261229.sql
   say; the SQL itself ran in a throwaway PostgreSQL (TESTING.md). Used by studio-handoff-20261229 and studio-preview-20261229.
   Fixture people only: Lena is a member, Ana is not. Not a test file itself. */
const assert = require('node:assert/strict'), path = require('path'), crypto = require('crypto'), url = require('url');
const ROOT = path.join(__dirname, '..'), BASE = 'https://db.example', F = BASE + '/functions/v1/studio-mcp', SRK = 'service-role-key', ANON = 'anon-key';
const LENA = '11111111-1111-4111-8111-111111111111', ANA = '33333333-3333-4333-8333-333333333333', SESSIONS = { 'session.lena.x': LENA, 'session.ana.x': ANA }, HEX = /^[0-9a-f]{64}$/;
/* 29 Dec 2026, evening: the function looks into every video now (connect-core.js filmOf), so the fixture is a real small MP4: its index says how long
   it is, how large and whether there is sound. `more` lies among the pictures, so two films differ. Before: "ftyp" and 400 bytes of nothing. */
const box = (k, ...p) => { const b = Buffer.concat(p), h = Buffer.alloc(8); h.writeUInt32BE(b.length + 8, 0); h.write(k, 4, 'latin1'); return Buffer.concat([h, b]); }, u32 = (...v) => { const b = Buffer.alloc(v.length * 4); v.forEach((x, i) => b.writeUInt32BE(x >>> 0, i * 4)); return b; };
function mp4(o) {
  o = Object.assign({ sec: 20, width: 1080, height: 1920, sound: true, moov: true, first: true, turned: false, more: '' }, o || {});
  const len1 = kind => kind === 'vide' ? o.seen : o.heard, trak = (kind, w, h) => box('trak', box('tkhd', u32(7, 0, 0, 1, 0, o.sec * 1000, 0, 0, 0, 0), o.turned && w ? u32(0, 65536, 0, -65536, 0, 0, h * 65536, 0, 0x40000000) : u32(65536, 0, 0, 0, 65536, 0, 0, 0, 0x40000000), o.turned && w ? u32(h * 65536, w * 65536) : u32(w * 65536, h * 65536)), box('mdia', len1(kind) ? box('mdhd', u32(0, 0, 0, 1000, Math.round(len1(kind) * 1000), 0)) : Buffer.alloc(0), box('hdlr', u32(0, 0), Buffer.from(kind), u32(0, 0, 0), Buffer.from('x\0'))));
  const moov = box('moov', box('mvhd', u32(0, 0, 0, 1000, Math.round(o.sec * 1000)), Buffer.alloc(80)), trak('vide', o.width, o.height), o.sound ? trak('soun', 0, 0) : Buffer.alloc(0)), mdat = box('mdat', Buffer.alloc(300, 7), Buffer.from(String(o.more)));
  return Buffer.concat([box('ftyp', Buffer.from('isom'), u32(512), Buffer.from('isomavc1'))].concat(!o.moov ? [mdat] : o.first ? [moov, mdat] : [mdat, moov]));
}
const MP4 = mp4(), JPG = Buffer.concat([Buffer.from([0xFF, 0xD8, 0xFF, 0xE0]), Buffer.alloc(200, 3)]);

/* ---------------- the real function file against a stand-in database and file store ---------------- */
function world() {
  const db = { covers: {}, refused: 0, me: {}, always: {}, phones: [], pushed: [], swipe: [], links: [], jobs: [], passes: [], files: {}, hops: {}, dns: null, members: new Set([LENA]), log: [], now: 1000, web: { '/final.mp4': [MP4, 'video/mp4'], '/still.jpg': [JPG, 'image/jpeg'], '/page': [Buffer.from('<!doctype html><title>x</title>'), 'text/html'], '/huge.mp4': [null, 'video/mp4'] } };
  const uuid = () => crypto.randomUUID(), at = () => new Date().toISOString(), num = v => typeof v === 'number' ? v : 0, OPEN = ['queued', 'working', 'preview_ready', 'approved'], mine = (uid, id) => db.jobs.find(j => j.id === id && j.uid === uid && j.state !== 'deleted');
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
    studio_job_seen: ({ p_uid, p_id, p_pick }) => { const j = mine(p_uid, p_id); if (!j) return null; if (p_pick && j.state === 'queued') Object.assign(j, { state: 'working', started_at: at(), progress: { stage: 'picked_up', at: at(), by: 'open' } }); else if (p_pick && j.state === 'approved' && (!j.official_started_at || (j.progress || {}).by === 'open' && j.reports && j.reports.sent > j.official_started_at)) Object.assign(j, { official_started_at: at(), progress: { stage: 'picked_up', at: at(), by: 'open' } }); j.seen_at = at(); return { state: j.state, always: db.always[p_uid] === true }; },
    /* 30 Dec 2026: as supabase/tx/studio_job_official_20261230.sql has them: 'stuck' with why, told once for every stop, three times at most */
    studio_job_progress: ({ p_uid, p_id, p_stage, p_left, p_done, p_of, p_why }) => { const j = mine(p_uid, p_id); if (!j || !OPEN.includes(j.state)) return null; assert.match(p_stage, /^[a-z_]{2,24}$/); const old = j.progress || {}, stuck = p_stage === 'stuck'; let tell = false; j.progress = { stage: p_stage, at: at(), by: 'say' };
      if (stuck) { const was = old.stage === 'stuck' ? old.was : old.stage; if (was) j.progress.was = was; if (p_why) j.progress.why = String(p_why).slice(0, 200); for (const k of ['done', 'of']) if (old[k] != null) j.progress[k] = old[k]; if (p_done != null) j.progress.done = p_done; if (p_of > 0) j.progress.of = p_of; if (p_left > 0) j.progress.left = p_left; j.reports = j.reports || {}; tell = j.state !== 'preview_ready' && old.stage !== 'stuck' && num(j.reports.stuck) < 3; if (tell) j.reports.stuck = num(j.reports.stuck) + 1; }
      else { if (p_left > 0) j.progress.left = p_left; if (p_done != null) j.progress.done = p_done; if (p_of > 0) j.progress.of = p_of; }
      if (j.state === 'queued') { j.state = 'working'; j.started_at = at(); } if (j.state === 'approved') j.official_started_at = j.official_started_at || at(); return { state: j.state, tell }; },
    /* 31 Dec 2026: as supabase/tx/studio_job_sent_20261231.sql */
    studio_job_sent: ({ p_uid, p_id, p_on }) => { const j = mine(p_uid, p_id); if (!j || !['queued', 'working', 'approved'].includes(j.state)) return null; j.reports = Object.assign({}, j.reports); if (p_on) j.reports.sent = at(); else delete j.reports.sent; return { state: j.state }; },
    studio_job_begun: ({ p_uid, p_id }) => { const j = mine(p_uid, p_id); if (!j || j.state !== 'approved' || !j.official_started_at || j.approved_by === 'always' || (j.reports || {}).begun === j.approved_at) return false; j.reports = Object.assign({}, j.reports, { begun: j.approved_at }); return true; },
    studio_job_redo: ({ p_uid, p_id, p_redo, p_max }) => { const j = mine(p_uid, p_id); if (!p_redo || !Array.isArray(p_redo.why) || !p_redo.why.length) return { error: 'bad' }; if (!j || j.state !== 'official_ready') return { error: 'not_there' }; const old = j.reports.redo || {}, off = j.reports.official || {}, n = num(old.n), before = {}; if (n >= p_max) return { error: 'limit' };
      for (const k of ['images', 'videos', 'credits', 'money']) { const v = num((old.before || {})[k]) + num(off[k]); if (v > 0) before[k] = v; } const rep = Object.assign({}, j.reports, { redo: Object.assign({ n: n + 1, why: p_redo.why, at: at() }, p_redo.note ? { note: p_redo.note } : {}, Object.keys(before).length ? { before } : {}) }); delete rep.official; delete rep.stuck;
      Object.assign(j, { state: 'approved', approved_at: at(), approved_by: 'person', official_started_at: null, official_at: null, progress: null, reports: rep }); return { state: 'approved', n: n + 1, watching: Date.now() - new Date(j.seen_at || 0) < 90000 }; },
    studio_job_deliver: ({ p_uid, p_id, p_phase, p_files, p_report }) => { const j = mine(p_uid, p_id), alw = db.always[p_uid] === true && (j || {}).kind !== 'axiom_video'; if (!j || j.state === 'posted') return { error: 'gone' }; if (p_phase === 'official' && j.state !== 'approved' && j.state !== 'official_ready') return { error: 'not_approved', state: j.state };
      const film = p_files.some(f => f.kind === 'video'); j.files = j.files.filter(e => !p_files.some(n => n.path === e.path) && !(film && e.kind === 'video' && (e.of || '') === p_phase)).concat(p_files);
      if (p_phase === 'still') { if (j.state === 'working' || j.state === 'approved') { const g = j.progress || {}, was = g.stage === 'stuck' ? g.was : g.stage; j.progress = Object.assign({}, g, { stage: was && was !== 'picked_up' ? was : j.state === 'approved' ? 'video' : 'images', at: at(), by: 'say' }); delete j.progress.why; delete j.progress.was; delete j.progress.left; } return { state: j.state, always: alw }; }
      const sec = ((j.reports || {})[p_phase] || {}).sec || Math.max(1, Math.round((Date.now() - new Date(p_phase === 'official' ? j.official_started_at || j.approved_at : j.started_at || j.created_at)) / 1000)); j.reports = Object.assign({}, j.reports, { [p_phase]: Object.assign({}, (j.reports || {})[p_phase], p_report, { sec }) });
      j.state = p_phase === 'final' ? 'ready' : p_phase === 'official' ? 'official_ready' : j.state === 'approved' || j.state === 'official_ready' ? j.state : alw ? 'approved' : 'preview_ready'; j.progress = null; if (p_phase !== 'official') j.preview_at = j.preview_at || at(); else j.official_at = j.official_at || at();
      if (j.state === 'approved') { j.approved_at = j.approved_at || at(); j.approved_by = j.approved_by || 'always'; } return { state: j.state, always: alw, sec }; },
    studio_job_report: ({ p_uid, p_id, p_phase, p_report }) => { const j = mine(p_uid, p_id); if (!j || !(j.reports || {})[p_phase]) return false; const r = Object.assign({}, p_report); delete r.sec; Object.assign(j.reports[p_phase], r); return true; },
    /* 31 Dec 2026: the clips of a finished video and the refusals of the video tool (supabase/tx/studio_job_six_20261231.sql) */
    studio_job_check: ({ p_uid, p_id, p_n, p_check, p_of }) => { const j = mine(p_uid, p_id); if (!(p_n >= 1 && p_n <= 24) || !p_check || typeof p_check.ok !== 'boolean') return { error: 'bad' }; if (!j || (j.state !== 'approved' && j.state !== 'official_ready')) return { error: 'not_approved' }; const R = j.reports = j.reports || {}, since = Math.max(Date.parse((R.redo || {}).at || 0) || 0, Date.parse((R.route || {}).at || 0) || 0), old = (R.checks || {})[p_n], t = 1 + (old && Date.parse(old.at) >= since ? old.tries : 0); R.checks = Object.assign({}, R.checks, { [p_n]: { ...p_check, tries: t, at: at() } }); const n = Object.values(R.checks).filter(c => c.ok && Date.parse(c.at) >= since).length; j.progress = { stage: 'video', at: at(), by: 'say', done: n, of: p_of }; return { state: j.state, tries: t, passed: n }; },
    studio_job_clip: ({ p_uid, p_id, p_n, p_name, p_sec, p_of }) => { const j = mine(p_uid, p_id); if (!(p_n >= 1 && p_n <= 24) || !/^clip-\d{1,2}\.mp4$/.test(p_name)) return { error: 'bad' }; if (!j || (j.state !== 'approved' && j.state !== 'official_ready')) return { error: 'not_approved' }; const c = (j.reports = j.reports || {}).clips = Object.assign({}, j.reports.clips, { [p_n]: { name: p_name, sec: p_sec, at: at() } }), n = Object.keys(c).length; const q = j.progress || {}, held = q.stage === 'stuck' && /hour|stund|hora/i.test(q.why || '') && Date.parse(q.at) + (q.left || 3900) * 1000 > Date.now(); j.progress = held ? { ...q, done: n } : { stage: 'video', at: at(), by: 'say', done: n, ...(p_of ? { of: p_of } : {}) }; j.official_started_at = j.official_started_at || at(); return { state: j.state, here: n }; },
    studio_talk_route: ({ p_uid, p_set }) => { db.talk = db.talk || {}; if (p_set) db.talk[p_uid] = { ...p_set, max: Math.max(p_set.max, (db.talk[p_uid] || {}).max || 0) }; return db.talk[p_uid] || null; },
    studio_job_route: ({ p_uid, p_id, p_route }) => { const j = mine(p_uid, p_id); if (!j || j.state !== 'approved') return { error: 'not_approved' }; const route = { ...p_route, at: at() }; j.reports = { ...j.reports, route }; return { route }; },
    studio_week_cap: ({ p_uid }) => { const b = new Date(Date.now() + 50 * 36e5).toISOString(); db.week = { uid: p_uid, at: at(), back: b }; return b; }, studio_clip_seen: a => { (db.seen = db.seen || []).push(a); return null; },
    studio_usage_report: a => { (db.usage = db.usage || []).push(a); return { added: a.p_clips.length, n: a.p_clips.length, sec: a.p_clips.reduce((x, c) => x + c.sec, 0), full: a.p_full ? { at: a.p_full, back: null } : null }; }, studio_usage_key: ({ p_hash }) => (db.ukeys || {})[p_hash] || null,      /* 1 Jan 2027, night */
    studio_job_cap: ({ p_uid, p_id, p_text }) => { const j = mine(p_uid, p_id); if (!j || j.state !== 'approved') return null; const n = ((j.reports.caps || {}).n || 0) + 1; j.reports.caps = { n, text: p_text }; return n; },
    studio_job_approve: ({ p_uid, p_id, p_loop }) => { const j = mine(p_uid, p_id); if (!j || (j.state !== 'preview_ready' && j.state !== 'approved')) return null; if (j.kind === 'axiom_video' && j.state === 'preview_ready' && db.jobs.some(x => x !== j && x.uid === p_uid && x.kind === j.kind && x.state === 'approved')) return { error: 'one_render' }; if (j.state === 'preview_ready' && p_loop != null) { j.payload = Object.assign({}, j.payload); if (p_loop > 0) j.payload.loop = p_loop; else delete j.payload.loop; } if (j.state === 'preview_ready') Object.assign(j, { state: 'approved', approved_at: at(), approved_by: 'person' }); return { state: j.state, watching: Date.now() - new Date(j.seen_at || 0) < 90000 }; },
    /* 1 Jan 2027: as supabase/tx/studio_axiom_20270101.sql (one_render above, no "always" below, axiom in studio_me) */
    studio_job_simple: ({ p_uid, p_id }) => { const j = mine(p_uid, p_id); if (!j || j.kind !== 'axiom_video' || j.state !== 'approved') return null; j.payload = { ...j.payload, way: 'zoom' }; Object.assign(j, { progress: null, official_started_at: null, approved_at: at() }); j.reports = { ...j.reports }; delete j.reports.stuck; delete j.reports.sent; return { state: j.state }; },
    /* 1 Jan 2027: as supabase/tx/studio_job_edit_20270101.sql */
    studio_job_edit: ({ p_uid, p_id, p_what, p_set }) => { const j = mine(p_uid, p_id); if (!['ask', 'seen', 'step', 'put', 'off'].includes(p_what)) return { error: 'bad' }; if (!j || j.state !== 'official_ready') return { error: 'not_there' }; const rep = j.reports = Object.assign({}, j.reports), ok = { state: j.state };
      if (p_what === 'ask') { delete rep.look; rep.edit = { at: at() }; return ok; } if (p_what === 'off') { delete rep.edit; return ok; } if (!rep.edit || Date.now() - Date.parse(rep.edit.at) >= 864e5) return { error: 'not_asked' }; const e = rep.edit = Object.assign({ seen: at() }, rep.edit);
      if (p_what === 'step') { if (!['editing', 'uploading', 'stuck'].includes(p_set.step)) return { error: 'bad' }; delete e.why; Object.assign(e, { step: p_set.step, step_at: at() }, p_set.why ? { why: p_set.why } : {}); }
      if (p_what === 'put') { if (!p_set.file || p_set.file.path !== p_uid + '/' + p_id + '/edited.mp4') return { error: 'bad' }; j.files = [{ path: p_set.file.path, kind: 'video', name: 'edited.mp4', of: 'edited' }].concat(j.files.filter(f => f.path !== p_set.file.path && f.of !== 'edited')); delete e.step; delete e.step_at; delete e.why; e.done = at(); const { file, ...more } = p_set; rep.edited = { at: at(), ...more }; }
      return ok; },
    /* 31 Dec 2026 (night): as supabase/tx/studio_job_look_20261231.sql */
    studio_job_look: ({ p_uid, p_id, p_what, p_redo, p_max }) => { const j = mine(p_uid, p_id); if (!['ask', 'seen', 'off', 'fix'].includes(p_what)) return { error: 'bad' }; if (!j || j.state !== 'official_ready') return { error: 'not_there' }; const rep = j.reports = Object.assign({}, j.reports), live = rep.look && Date.now() - Date.parse(rep.look.at) < 864e5;
      if (p_what === 'ask') { if (((rep.redo || {}).n || 0) >= p_max) return { error: 'limit' }; rep.look = { at: at() }; return { state: j.state }; } if (p_what === 'off') { delete rep.look; return { state: j.state }; } if (!live) return { error: 'not_asked' };
      if (p_what === 'seen') { rep.look = Object.assign({ seen: at() }, rep.look); return { state: j.state }; } const r = rpc.studio_job_redo({ p_uid, p_id, p_redo, p_max }); if (r.error) return r; delete j.reports.look; delete j.reports.sent; j.reports.redo.by = 'chat'; Object.assign(j, { official_started_at: at(), seen_at: at(), progress: { stage: 'picked_up', at: at(), by: 'say' } }); return r; },
    studio_job_expect: () => ({}),
    studio_job_set: ({ p_uid, p_id, p_state, p_files }) => { const j = db.jobs.find(x => x.id === p_id && x.uid === p_uid && x.state !== 'deleted'); if (!j) return false; j.state = p_state; if (p_files) j.files = p_files; return true; },
    studio_connect_pass_open: ({ p_uid, p_hash, p_job, p_minutes, p_max }) => { assert.match(p_hash, HEX);
      if (!db.members.has(p_uid)) return { error: 'members' };
      if (p_job && !db.jobs.some(j => j.id === p_job && j.uid === p_uid && OPEN.concat('official_ready').includes(j.state))) return { error: 'job' };
      /* 29 Dec 2026, evening (supabase/tx/studio_pass_one_link_20261229.sql): the same address again is a yes, one that ended stays ended */
      const was = db.passes.find(p => p.hash === p_hash); if (was) { if (was.uid !== p_uid || (was.job || null) !== (p_job || null)) return { error: 'bad' }; if (was.ended) return { error: 'ended' }; was.expires = Math.max(was.expires, db.now + p_minutes * 60); was.calls = 0; return { ok: true, minutes: p_minutes, again: true }; }
      if (db.passes.filter(p => p.uid === p_uid).length >= p_max) return { error: 'limit' };
      db.passes.push({ uid: p_uid, hash: p_hash, job: p_job, expires: db.now + p_minutes * 60, calls: 0, keyed: false }); return { ok: true, minutes: p_minutes }; },
    studio_connect_pass_use: ({ p_hash, p_max }) => { const p = db.passes.find(x => x.hash === p_hash); if (!p || !live(p) || !db.members.has(p.uid)) return null; const over = p.calls >= p_max; if (!over) p.calls++;
      return { uid: p.uid, job: p.job, owner: false, keyed: p.keyed, minutes: Math.ceil((p.expires - db.now) / 60), over }; },
    studio_connect_pass_key: ({ p_hash, p_token_hash, p_name }) => { assert.match(p_token_hash, HEX); const p = db.passes.find(x => x.hash === p_hash); if (!p || !live(p)) return { state: 'gone' }; if (p.link && db.links.find(l => l.id === p.link).off) return { state: 'off' };
      if (!db.members.has(p.uid)) return { state: 'members' }; const was = p.link && db.links.find(l => l.id === p.link); if (was) { was.hash = p_token_hash; return { state: 'ok', again: true }; }
      const l = { id: uuid(), uid: p.uid, hash: p_token_hash, name: p_name }; db.links.push(l); p.link = l.id; p.keyed = true; return { state: 'ok', again: false }; },
    /* 29 Dec 2026, late night: the person's photos and voice, as supabase/tx/studio_me_20261229.sql keeps them */
    studio_me: ({ p_uid, p_patch }) => { const m = db.me[p_uid] = db.me[p_uid] || { photos: [], voice: {}, sample: null, used: null }; if (p_patch) for (const k of ['photos', 'voice', 'sample', 'used', 'places', 'place', 'offer', 'axiom']) if (k in p_patch) m[k] = p_patch[k] == null ? { photos: [], voice: {}, sample: null, used: null, places: [], place: null, offer: null }[k] : p_patch[k]; return JSON.parse(JSON.stringify(m)); },
    /* night (supabase/tx/studio_me_place_20261229.sql): a waiting video without a place gets the one that was just added */
    studio_job_place: ({ p_uid, p_kind, p_place }) => { assert.match(p_place, /^p-[0-9a-f]{8}$/); const l = db.jobs.filter(j => j.uid === p_uid && j.kind === p_kind && j.state === 'queued' && j.payload.place === ''); l.forEach(j => { j.payload.place = p_place; }); return l.length; },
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
    if (u.pathname === '/functions/v1/tiktok-meta') { assert.equal(who, ANON); const link = JSON.parse(body).url; return J(200, db.covers[link] ? { ok: true, meta: { thumb: db.covers[link] } } : { ok: false }); }
    if (u.pathname === '/auth/v1/user') return SESSIONS[who] ? J(200, { id: SESSIONS[who] }) : J(401, {});
    if (u.pathname.startsWith('/storage/v1/')) {
      const p = u.pathname.replace('/storage/v1/', '');
      if (method === 'GET' && p.startsWith('object/sign/studio-assistant/') && u.searchParams.get('token') === 'dl') {      /* a signed link: no other key, and a part of the file when a part is asked for */
        const f = db.files[p.replace('object/sign/studio-assistant/', '')], all = f && f.data, m = /^bytes=(\d+)-(\d+)$/.exec(h.get('range') || ''); if (!all) return new Response('no', { status: 404 }); if (!m) return new Response(all, { status: 200 });
        const part = all.subarray(+m[1], +m[2] + 1); db.read = (db.read || 0) + part.length; return new Response(part, { status: 206, headers: { 'content-range': 'bytes ' + m[1] + '-' + (+m[1] + part.length - 1) + '/' + (f.size || all.length) } });
      }
      assert.equal(who, SRK, 'the file store is asked with the service role only');
      if (method === 'DELETE' && p === 'object/studio-assistant') { for (const k of JSON.parse(body).prefixes) delete db.files[k]; return J(200, []); }
      if (p === 'object/sign/studio-assistant') return J(200, JSON.parse(body).paths.map(k => db.files[k] ? { path: k, error: null, signedURL: '/object/sign/studio-assistant/' + k + '?token=dl' } : { path: k, error: 'none', signedURL: null }));
      /* as the real store: a name that is there already gets an address only when writing over it was asked for */
      if (p.startsWith('object/upload/sign/studio-assistant/')) { if (db.files[p.replace('object/upload/sign/studio-assistant/', '')] && h.get('x-upsert') !== 'true') { db.refused++; return J(400, { error: 'Duplicate' }); } return J(200, { url: '/' + p + '?token=up' }); }
      if (p === 'object/list/studio-assistant') { const b = JSON.parse(body || '{}'); return J(200, Object.keys(db.files).filter(k => k.startsWith(b.prefix + '/')).map(k => k.slice(b.prefix.length + 1)).map(n => n.includes('/') ? { name: n.split('/')[0], id: null } : { name: n, id: 'x' }).filter(o => !b.search || o.name === b.search)); }
      if (p.startsWith('object/sign/studio-assistant/')) { const k = p.replace('object/sign/studio-assistant/', ''); return db.files[k] ? J(200, { signedURL: '/object/sign/studio-assistant/' + k + '?token=dl' }) : J(400, {}); }
      if (method === 'POST' && p.startsWith('object/studio-assistant/')) { db.files[p.replace('object/studio-assistant/', '')] = { bytes: raw.length || raw.byteLength, type: h.get('content-type'), data: Buffer.from(raw) }; return J(200, { Key: p }); }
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
/* 30 Dec 2026: a food video shows the app on a phone, so that picture is asked about too, and a preview that speaks brings its words. The
   finished food video has questions of its own (officialChecksOf). */
const WORDS = 'I cook this once and eat it all week. Rice, greens and lemon.', CHECKED = '&words=' + encodeURIComponent(WORDS) + '&checked=person,hands,food,order,row,phone,real' /* 31 Dec 2026: row */, FINISHED = '&checked=pictures,words,voice,phone,whole';
async function sendStills(db, get, P, job, n) { for (let i = 1; i <= (n || 10); i++) { const at = '/shot-' + i + '.jpg'; db.web[at] = [Buffer.concat([JPG, Buffer.from('shot' + i)]), 'image/jpeg']; const r = await get(P + '/done?job=' + job + '&image_url=' + encodeURIComponent('https://cdn.lena-kocht.example' + at) + '&name=still-' + i + '.png'); assert.equal(r.status, 200, 'still ' + i); } }
/* 31 Dec 2026: the parts of a talking video, each checked: sec seconds in all */
const SYNC = n => { const k = Math.max(6, Math.ceil(n / 4)); return '&sync=' + Array.from({ length: k }, (_, i) => (Math.round((.03 + .94 * i / (k - 1)) * n * 10) / 10) + (i % 2 ? ':shut:shut' : ':open:open')).join(','); };
const SEEN = n => '&made=together&tool=' + encodeURIComponent('video tool, dialogue on') + '&body=yes&saw=' + encodeURIComponent('They lean in and count on their fingers.') + SYNC(n);
async function sendPart(db, get, P, job, n, sec, more, film) { db.web['/part-' + n + '.mp4'] = [mp4(Object.assign({ sec, seen: sec, heard: sec, more: 'p' + n }, film || {})), 'video/mp4']; return get(P + '/done?job=' + job + '&kind=clip&name=clip-' + n + '.mp4&video_url=' + encodeURIComponent('https://cdn.lena-kocht.example/part-' + n + '.mp4') + (more === undefined ? SEEN(sec) : more)); }
/* evening: the longest clip of the tool is told first */
const tellRoute = (get, P, job, longest, speaks) => get(P + '/progress?job=' + job + '&stage=video&tool=' + encodeURIComponent('video tool, dialogue on') + '&longest=' + longest + '&speaks=' + (speaks || 'driven'));
async function sendParts(db, get, P, job, sec) { await tellRoute(get, P, job, 15); const j = db.jobs.find(x => x.id === job), k = require('../studio/connect-core.js').partsNow(j).of; for (let i = 1; i <= k; i++) { const r = await sendPart(db, get, P, job, i, sec / k); assert.equal(r.status, 200, JSON.stringify(r.j)); } return k; }
module.exports = { SEEN, SYNC, tellRoute, sendPart, sendParts, mp4, box, u32, CHECKED, FINISHED, WORDS, sendStills, world, withWorld, KEYS, BASE, F, SRK, LENA, ANA, MP4, JPG };
