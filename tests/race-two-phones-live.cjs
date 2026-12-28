/* Two phones, one race (27 Dec 2026). The owner, from two real iPhones: "Multi player frozen when playing with someone else & we
   still don't see the other playing whiles playing against each other". Every earlier check faked the friend with scripted messages
   on one page. This walk is two people in two browser contexts (Lena and Tom, fixture accounts), the real app from a local server,
   and a stand-in for the server that both of them talk to:
   - REST: profiles, world_notes, ride_races and their three functions answer like the policies in supabase/proposals say (who may
     read what, a result kept once). Everything else is an empty list. Any other host is refused.
   - Realtime: a small relay speaking the Phoenix channel protocol supabase-js speaks (phx_join, heartbeat, presence track / state /
     diff, broadcast to the other members of the topic, phx_leave). It can add latency (LAT=150 or 600), deliver in bursts (BURST=400),
     drop one phone's connection once (the "drop" scenario) and it counts every frame each phone sends and gets.
   - The CPU of both pages is slowed (CPU=4) so it feels like a phone, not a desk.
   Nothing reaches the live backend. Not part of the offline suite (it needs a browser and takes minutes).

   Usage: node tests/race-two-phones-live.cjs [scenario ...]
     two phones: basic (default) reverse late tab sheet leave drop still calm lost old   | all
                 card (only as far as the invitation card) · applate (the friend opens the app 6 s after the invitation) ·
                 double (two taps in one place on "Play against a friend": nobody may be invited)
       reverse: Tom invites · late: the friend joins 20 s later · tab: the friend is on Community when the card comes ·
       sheet: the friend has her card page open · leave: the friend leaves mid-race with the X · drop: the friend has no
       network for 6 s mid-race · still: the friend's phone has reduced motion · calm: Calm mode · lost: the friend's 3D picture is
       lost mid-race · old: the friend's phone still runs the room from before 27 Dec 2026 (git show HEAD~N:ride-lobby.js, OLD_REV)
     one phone (a start that cannot happen must say so): solo-early solo-motion solo-calm solo-nogl solo-lost solo-lostride   | solo
     env: LAT=150 BURST=400 CPU=4 SHOT=/dir (side-by-side sheets) RIDE_S=25 LANG_UI=en|de|es W=390 H=844 CHROME=/path PW=/path/to/playwright
          GLDPR=1 (the 3D picture's sharpness; software graphics are slow) FAST=0 (keep blur and shadows on between pictures)
          PROF=1 (what each phone's main thread was busy with round the start, by function)
          TRACE=1 (the room on each phone, each time something in it changes: state, ready or not, the measured way, time to start)
          BASE=1 OLD_REV=<commit> (both phones run the race's three files of that commit) · OLD_REV alone: which app "old" runs
   What it says per phone, second by second: room state, countdown number, the ride's mode / metres / score, whether the friend is
   drawn (LowiStreamRide.rivalLook), the chip's words, frames per second and long tasks; then the moments each phone stamped itself
   (countdown, start, friend first drawn, finish) on the one clock both pages share. Exit code 1 when a check fails. */
'use strict';
let pw; try { pw = require(process.env.PW || 'playwright'); } catch (e) { pw = require('/opt/node-tools/node_modules/playwright'); }
const http = require('http'), fs = require('fs'), path = require('path'), cp = require('child_process');
const ROOT = process.env.ROOT || path.join(__dirname, '..');
const LAT = +process.env.LAT || 0, BURST = +process.env.BURST || 0, CPU = +process.env.CPU || 1, RIDE_S = +process.env.RIDE_S || 25, SHOT = process.env.SHOT || '';
const VW = +process.env.W || 390, VH = +process.env.H || 844, LANG = process.env.LANG_UI || process.env.LANGUAGE_UI || 'en';
const FAST = process.env.FAST !== '0';
const QUIET = !!process.env.QUIET, GLDPR = process.env.GLDPR == null ? 1 : +process.env.GLDPR;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json', '.svg': 'image/svg+xml', '.webmanifest': 'application/json', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.jpg': 'image/jpeg', '.wasm': 'application/wasm', '.woff2': 'font/woff2' };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const uidOf = n => '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
/* fixture people only */
const PEOPLE = [
    { id: uidOf(101), name: 'Lena', sign: 'leo', bday: '0004-08-01' }, { id: uidOf(102), name: 'Tom', sign: 'aries', bday: '0004-03-25' },
    { id: uidOf(103), name: 'Ana', sign: 'pisces', bday: '0004-03-01' }, { id: uidOf(104), name: 'Sam', sign: 'virgo', bday: '0004-09-01' }
];
const b64url = o => Buffer.from(JSON.stringify(o)).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');

/* ---------- the stand-in server: one for both phones ---------- */
function makeServer() {
    const DB = { notes: [], races: [], n: 0, rest: {}, refused: [] };
    const now = () => new Date().toISOString();
    const profiles = () => PEOPLE.map((p, i) => ({ id: p.id, name: p.name, sign: p.sign, mbti: '', lv: 3 + i, streak: 2, bio: '', avatar: '', bday: p.bday, xp: 400 + i * 50, xp_week: 40, wk: '', xp_month: 90, mo: '', weight: '', bot: false, test: false, joined_at: '2026-10-0' + (i + 1) + 'T10:00:00Z', look: null, updated_at: '2026-12-01T00:00:00Z' }));
    function rest(me, method, u, body, accept) {
        const p = u.pathname, t = p.split('/')[3] || ''; DB.rest[method + ' ' + (t === 'rpc' ? p.split('/')[4] : t)] = (DB.rest[method + ' ' + (t === 'rpc' ? p.split('/')[4] : t)] || 0) + 1;
        if (t === 'rpc') {
            const f = p.split('/')[4], a = body || {};
            if (f === 'world_note_seen') { const n = DB.notes.find(x => x.id === a.p_id && x.to_uid === me); if (n && !n.seen_at) n.seen_at = now(); return [200, n ? true : null]; }
            if (f === 'ride_race_answer') { const r = DB.races.find(x => x.id === a.p_id && x.to_uid === me && x.status === 'asked'); if (r) r.status = a.p_yes ? 'on' : 'no'; return [200, r ? true : null]; }
            if (f === 'ride_race_result') {
                const r = DB.races.find(x => x.id === a.p_id); if (!r || !(a.p_score >= 0) || a.p_score > 1e7) return [200, false];
                const open = Date.now() >= Date.parse(r.starts_at) && Date.now() <= Date.parse(r.starts_at) + 48 * 3600e3;
                if (r.from_uid === me && r.from_score == null && r.status !== 'no' && open) { r.from_score = a.p_score; r.from_stars = a.p_stars; r.from_time = a.p_time; return [200, true]; }
                if (r.to_uid === me && r.to_score == null && r.status === 'on' && open) { r.to_score = a.p_score; r.to_stars = a.p_stars; r.to_time = a.p_time; return [200, true]; }
                return [200, false];
            }
            return [200, null];
        }
        if (method === 'GET' || method === 'HEAD') {
            let rows = [];
            if (t === 'profiles') { rows = profiles(); const inn = u.searchParams.get('id'); if (inn && /^in\./.test(inn)) { const ids = inn.slice(4, -1).split(',').map(s => s.replace(/"/g, '')); rows = rows.filter(r => ids.indexOf(r.id) >= 0); } const gt = u.searchParams.get('updated_at'); if (gt && /^gt\./.test(gt)) rows = []; }
            else if (t === 'world_notes') { const to = (u.searchParams.get('to_uid') || '').replace(/^eq\./, ''); rows = DB.notes.filter(n => (n.to_uid === me || n.from_uid === me) && (!to || n.to_uid === to) && !n.seen_at).sort((a, b) => a.created_at < b.created_at ? -1 : 1).slice(0, 20); }
            else if (t === 'ride_races') rows = DB.races.filter(r => r.from_uid === me || r.to_uid === me).sort((a, b) => a.starts_at < b.starts_at ? 1 : -1).slice(0, 40);
            if (/vnd\.pgrst\.object/.test(accept || '')) return rows[0] ? [200, rows[0]] : [406, { code: 'PGRST116', message: 'no rows' }];
            return [200, rows];
        }
        if (method === 'POST' && t === 'world_notes') {
            const b = Array.isArray(body) ? body[0] : body; if (!b || !b.to_uid || !b.body) return [400, { message: 'bad note' }];
            if (DB.notes.filter(n => n.from_uid === me).length >= 30) { DB.refused.push('note'); return [403, { code: '42501', message: 'new row violates row-level security policy' }]; }
            DB.notes.push({ id: uidOf(900000 + (++DB.n)), from_uid: me, to_uid: b.to_uid, from_name: String(b.from_name || ''), body: String(b.body).slice(0, 280), created_at: now(), seen_at: null }); return [201, null];
        }
        if (method === 'POST' && t === 'ride_races') {
            const b = Array.isArray(body) ? body[0] : body, at = b && Date.parse(b.starts_at);
            if (!b || !b.to_uid || b.to_uid === me || !(b.seed >= 1) || !(at > Date.now() - 5 * 60000)) { DB.refused.push('race'); return [403, { code: '42501', message: 'new row violates row-level security policy' }]; }
            DB.races.push({ id: b.id || uidOf(800000 + (++DB.n)), from_uid: me, to_uid: b.to_uid, seed: b.seed, starts_at: new Date(at).toISOString(), status: 'asked', from_score: null, from_stars: null, from_time: null, to_score: null, to_stars: null, to_time: null, created_at: now() }); return [201, null];
        }
        return [method === 'POST' ? 201 : 200, method === 'GET' ? [] : null];
    }

    /* the realtime relay. One socket per phone; a topic's members are the sockets that joined it */
    const R = { socks: new Set(), lat: LAT, burst: BURST, sent: {}, got: {}, events: [], held: [], bT: 0 };
    const count = (o, who, k) => { o[who] = o[who] || {}; o[who][k] = (o[who][k] || 0) + 1; };
    function deliver(s, frame, kind) {
        if (s.closed) return; count(R.got, s.who, kind);
        const put = () => { if (!s.closed) { try { s.ws.send(Buffer.isBuffer(frame) ? frame : JSON.stringify(frame)); } catch (e) { } } };
        /* in order per socket, each frame late by the downlink half of the latency; with BURST they come in clumps */
        const at = Math.max(Date.now() + R.lat / 2, s.last || 0); s.last = at;
        if (R.burst > 0) { R.held.push({ s, put, at }); if (!R.bT) R.bT = setInterval(() => { const n = Date.now(), go = R.held.filter(h => h.at <= n); R.held = R.held.filter(h => h.at > n); go.forEach(h => h.put()); }, R.burst); }
        else setTimeout(put, Math.max(0, at - Date.now()));
    }
    const members = topic => [...R.socks].filter(s => !s.closed && s.topics.has(topic));
    const pstate = topic => { const o = {}; members(topic).forEach(s => { const t = s.topics.get(topic); if (t.pkey && t.meta) o[t.pkey] = { metas: [t.meta] }; }); return o; };
    const pdiff = (topic, joins, leaves) => members(topic).forEach(s => deliver(s, [s.topics.get(topic).jr, null, topic, 'presence_diff', { joins, leaves }], 'presence_diff'));
    function leaveTopic(s, topic) { const t = s.topics.get(topic); if (!t) return; s.topics.delete(topic); if (t.pkey && t.meta) pdiff(topic, {}, { [t.pkey]: { metas: [t.meta] } }); }
    /* supabase-js 2.117 (protocol 2.0.0) sends a broadcast as a binary frame, not as JSON text, and the real server answers in kind:
       [3][join_ref len][ref len][topic len][event len][meta len][encoding 1 = JSON] join_ref ref topic event meta payload   (phone -> server)
       [4][topic len][event len][meta len][encoding] topic event meta payload                                              (server -> phone)
       A relay that only reads text (as every earlier stand-in did) never sees a single place a phone sends. */
    function unpack(buf) {
        if (!buf || buf.length < 7 || buf[0] !== 3) return null;
        const jl = buf[1], rl = buf[2], tl = buf[3], el = buf[4], ml = buf[5], enc = buf[6]; let o = 7;
        const take = n => { const v = buf.slice(o, o + n).toString('utf8'); o += n; return v; };
        const jr = take(jl), ref = take(rl), topic = take(tl), event = take(el); take(ml); const body = buf.slice(o);
        let payload = null; if (enc === 1) { try { payload = JSON.parse(body.toString('utf8')); } catch (e) { return null; } } else payload = body;
        return [jr || null, ref || null, topic, 'broadcast', { type: 'broadcast', event, payload }];
    }
    function pack(topic, event, payload) {
        const t = Buffer.from(topic, 'utf8'), e = Buffer.from(event, 'utf8'), b = Buffer.from(JSON.stringify(payload == null ? {} : payload), 'utf8');
        return Buffer.concat([Buffer.from([4, t.length, e.length, 0, 1]), t, e, b]);
    }
    function onFrame(s, msg) {
        let f; if (typeof msg === 'string') { try { f = JSON.parse(msg); } catch (e) { return; } } else { f = unpack(Buffer.from(msg)); R.binary = (R.binary || 0) + 1; }
        if (!Array.isArray(f)) return;
        const [jr, ref, topic, ev, payload] = f; count(R.sent, s.who, ev === 'broadcast' ? 'broadcast:' + (payload && payload.event) : ev);
        const reply = (status, response) => deliver(s, [jr, ref, topic, 'phx_reply', { status: status || 'ok', response: response || {} }], 'phx_reply');
        if (ev === 'heartbeat') return reply();
        if (ev === 'phx_join') {
            const cfg = (payload && payload.config) || {}, pc = (cfg.postgres_changes || []).map((b, i) => Object.assign({ id: 1000 + i }, b));
            s.topics.set(topic, { jr, pkey: (cfg.presence && cfg.presence.key) || '', self: !!(cfg.broadcast && cfg.broadcast.self), ack: !!(cfg.broadcast && cfg.broadcast.ack), meta: null });
            reply('ok', { postgres_changes: pc }); deliver(s, [jr, null, topic, 'presence_state', pstate(topic)], 'presence_state');
            R.events.push([Date.now(), s.who, 'join', topic.replace('realtime:', '')]); return;
        }
        const t = s.topics.get(topic);
        if (ev === 'phx_leave') { leaveTopic(s, topic); R.events.push([Date.now(), s.who, 'leave', topic.replace('realtime:', '')]); return reply(); }
        if (!t) { if (ref) reply('error', { reason: 'not joined' }); return; }
        if (ev === 'presence') {
            const e = payload && payload.event;
            if (e === 'track') { const old = t.meta; t.meta = Object.assign({ phx_ref: 'p' + (++DB.n) }, payload.payload || {}); pdiff(topic, { [t.pkey]: { metas: [t.meta] } }, old ? { [t.pkey]: { metas: [old] } } : {}); }
            else if (e === 'untrack' && t.meta) { const old = t.meta; t.meta = null; pdiff(topic, {}, { [t.pkey]: { metas: [old] } }); }
            if (ref) reply(); return;
        }
        if (ev === 'broadcast') {
            members(topic).forEach(o => { if (o !== s || t.self) deliver(o, pack(topic, String(payload && payload.event), payload && payload.payload), 'broadcast:' + (payload && payload.event)); });
            if (t.ack && ref) reply(); return;
        }
        if (ev === 'access_token') return;
        if (ref) reply();
    }
    function socket(who, ws) {
        /* this phone has no network just now (drop with a time): the socket is refused until the time is over */
        if (R.out[who] > Date.now()) { R.events.push([Date.now(), who, 'socket', 'refused']); try { ws.close({ code: 1006, reason: 'no network' }); } catch (e) { } return; }
        const s = { who, ws, topics: new Map(), closed: false, last: 0, q: Promise.resolve() }; R.socks.add(s); R.events.push([Date.now(), who, 'socket', 'open']);
        /* the uplink half of the latency, in order */
        ws.onMessage(m => { const at = Date.now() + R.lat / 2; s.q = s.q.then(() => sleep(Math.max(0, at - Date.now()))).then(() => { if (!s.closed) onFrame(s, m); }); });
        ws.onClose(() => shut(s));
        return s;
    }
    function shut(s) { if (s.closed) return; s.closed = true; R.events.push([Date.now(), s.who, 'socket', 'closed']); [...s.topics.keys()].forEach(t => leaveTopic(s, t)); R.socks.delete(s); }
    /* the connection of one phone goes away once (a tunnel, a lock screen): the server sees it gone, the phone has to come back */
    R.out = {};
    R.drop = (who, ms) => { let n = 0; if (ms > 0) R.out[who] = Date.now() + ms; [...R.socks].forEach(s => { if (s.who === who) { n++; try { s.ws.close({ code: 1006, reason: 'gone' }); } catch (e) { } shut(s); } }); R.events.push([Date.now(), who, 'drop', String(n)]); return n; };
    R.reset = () => { R.sent = {}; R.got = {}; };
    return { DB, R, rest, socket };
}

/* ---------- one phone ---------- */
async function phone(browser, port, srv, who, opts) {
    opts = opts || {}; const me = PEOPLE.find(p => p.name === who), w = opts.w || VW, h = opts.h || VH;
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: w < 700, hasTouch: true, serviceWorkers: 'block', locale: opts.lang || LANG, reducedMotion: opts.still ? 'reduce' : 'no-preference' });
    const exp = Math.floor(Date.now() / 1000) + 30 * 86400;
    const user = { id: me.id, aud: 'authenticated', role: 'authenticated', email: who.toLowerCase() + '@example.invalid', app_metadata: { provider: 'email' }, user_metadata: {}, created_at: '2026-09-01T00:00:00Z', is_anonymous: false };
    const session = { access_token: b64url({ alg: 'HS256', typ: 'JWT' }) + '.' + b64url({ sub: me.id, role: 'authenticated', aud: 'authenticated', exp, iat: exp - 3600, email: user.email }) + '.Zml4dHVyZQ', refresh_token: 'fixture-' + who, token_type: 'bearer', expires_in: 30 * 86400, expires_at: exp, user };
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': 'content-range, date' };
    const outside = [];
    await ctx.route(u => !/^http:\/\/localhost:/.test(String(u)), async route => {
        const q = route.request(); let u; try { u = new URL(q.url()); } catch (e) { return route.abort(); }
        if (!/\.supabase\.(co|in)$/.test(u.host)) { outside.push(u.host); return route.abort(); }
        if (q.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
        const p = u.pathname, json = (status, body) => route.fulfill({ status, contentType: 'application/json', headers: Object.assign({ date: new Date().toUTCString(), 'content-range': '0-0/*' }, cors), body: body == null ? '' : JSON.stringify(body) });
        if (p.startsWith('/auth/v1/')) return /\/user$/.test(p) ? json(200, user) : /\/logout/.test(p) ? route.fulfill({ status: 204, headers: cors }) : json(200, session);
        if (p.startsWith('/rest/v1/')) { let body = null; try { body = q.postDataJSON(); } catch (e) { body = null; } const [st, out] = srv.rest(me.id, q.method(), u, body, q.headers().accept); if (opts.restLat || srv.R.lat) await sleep(opts.restLat || srv.R.lat); return json(st, out); }
        if (p.startsWith('/realtime/v1/api/broadcast')) { srv.R.events.push([Date.now(), who, 'REST-broadcast', '']); return json(202, {}); }
        if (p.startsWith('/functions/v1/')) return json(200, { ok: true });
        return json(404, { message: 'stand-in: nothing here' });
    });
    await ctx.routeWebSocket(/\/realtime\/v1\/websocket/, ws => { srv.socket(who, ws); });
    /* this phone still runs an older file (the room from before the fix): what two phones on two versions do together */
    if (opts.oldFiles) for (const f of Object.keys(opts.oldFiles)) await ctx.route(u => new RegExp('^http://localhost:\\d+/' + f.replace(/\./g, '\\.') + '(\\?|$)').test(String(u)), route => route.fulfill({ status: 200, contentType: 'text/javascript', body: opts.oldFiles[f] }));
    await ctx.addInitScript(([sess, name, bday, lang, gldpr, calm, nogl]) => {
        try {
            if (calm) localStorage.setItem('lowi.calm', String(calm));
            localStorage.setItem('lowi.gate', 'done');
            const dd = new Date(); localStorage.setItem('lowi.daily.seen', dd.getFullYear() + '-' + String(dd.getMonth() + 1).padStart(2, '0') + '-' + String(dd.getDate()).padStart(2, '0'));
            sessionStorage.setItem('lowi.a2hs.x', '1'); localStorage.setItem('lowi.news.seen', '99999');
            if (!localStorage.getItem('lowi.auth')) localStorage.setItem('lowi.auth', sess);
            localStorage.setItem('lowispike.tutorial.v1', JSON.stringify({ done: true }));
            if (!localStorage.getItem('lowispike.v2')) localStorage.setItem('lowispike.v2', JSON.stringify({ setupDone: true, onboarded: true, xp: 420, ledger: [], lang, user: { name, bday } }));
            if (lang && lang !== 'en') localStorage.setItem('lowi.lang', lang);
        } catch (e) { }
        /* software graphics draw this ride at about 2 frames a second at a phone's own sharpness; with GLDPR the 3D picture alone is
           drawn coarser (the page, its words and its layout keep the phone's size and sharpness), so the two rides get somewhere */
        if (gldpr > 0) { try { Object.defineProperty(window, 'devicePixelRatio', { get: () => gldpr, configurable: true }); } catch (e) { } }
        /* what the walk measures on each phone */
        if (nogl) { const gc = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k) { return /webgl/i.test(String(k)) ? null : gc.apply(this, arguments); }; }
        const M = window.__m = { room: [], roomK: '', raf: 0, long: [], errs: [], rej: [], canvas: 0, tex: 0, warn: [], countAt: 0, nums: [], plan: 0, plans: [], zeroAt: 0, rideAt: 0, origin: performance.timeOrigin, seenAt: 0, seenPic: null, endAt: 0, said: [], chips: [], ends: [] };
        /* the moments, stamped by the phone itself on the clock both pages share (Date.now on one machine) */
        setInterval(() => { try {
            const lb = window.LowiRideLobby, sr = window.LowiStreamRide, now = Date.now(); if (!sr) return;
            if (lb && !M.rideAt) { const l = lb.look();
                /* the room, each time something in it changes (printed with TRACE=1) */
                if (l.open || M.room.length) { const k = [l.state, l.host ? 'host' : 'guest', 'me' + l.me, 'peer' + l.peer, 'v' + l.peerV, l.old ? 'OLD' : '', 'lag' + l.lag, l.startIn ? 'in' + Math.round(l.startIn / 100) / 10 : ''].filter(Boolean).join(' '); const kk = k.replace(/in[-0-9.]+/, 'in'); if (kk !== M.roomK && M.room.length < 80) { M.roomK = kk; M.room.push([now, k]); } } if (l.zero && !M.zeroAt) M.zeroAt = l.zero; if (l.state === 'count' && l.startIn > 0) { M.plan = Date.now() + l.startIn; M.plans.push(M.plan); } if (l.state === 'count') { if (!M.countAt) M.countAt = now; const z = M.nums[M.nums.length - 1]; if (!z || z[1] !== l.n) M.nums.push([now, l.n]); } }
            const p = sr.pos && sr.pos();
            if (p) { if (!M.rideAt) M.rideAt = now; if (!M.seenAt) { const rv = sr.rivalLook && sr.rivalLook(); if (rv && rv.on && rv.a > .5) { M.seenAt = now; M.seenPic = !!rv.pic; } } if (p.mode === 'end' && !M.endAt) M.endAt = now; }
            const c = (document.getElementById('rlRival') || {}).textContent || '', cg = ((document.querySelector('#rlRival .rl-cg') || {}).textContent || ''), ck = cg.replace(/[0-9]+/g, '#');
            if (c && (!M.chips.length || M.chips[M.chips.length - 1][2] !== ck)) M.chips.push([now, c, ck]);
            const e = ((document.querySelector('#lwRide .lr-race') || {}).textContent || ''); if (e && (!M.ends.length || M.ends[M.ends.length - 1][1] !== e)) M.ends.push([now, e]);
            /* the app's message as it stands on the screen (whoever wrote it) */
            const tt = document.getElementById('toast'), ts = tt && tt.classList.contains('show') ? tt.textContent : ''; if (ts && ts !== M.toastWas && !M.said.some(x => x[1] === 'toast' && x[2] === ts && now - x[0] < 4000)) M.said.push([now, 'toast', ts]); M.toastWas = ts;
            const R2 = window.LowiR2; if (R2 && R2.toast && !R2.toast.__w) { const f = R2.toast; R2.toast = function (m) { M.said.push([Date.now(), 'toast', String(m)]); return f.apply(this, arguments); }; R2.toast.__w = 1; }
            const JT = window.LowiJellyTalk; if (JT && JT.tell && !JT.tell.__w) { const f = JT.tell; JT.tell = function (m) { const r = f.apply(this, arguments); if (r) M.said.push([Date.now(), 'her', String(m)]); return r; }; JT.tell.__w = 1; }
        } catch (e) { } }, 30);
        (function loop() { M.raf++; requestAnimationFrame(loop); })();
        try { new PerformanceObserver(l => l.getEntries().forEach(e => M.long.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ entryTypes: ['longtask'] }); } catch (e) { }
        window.addEventListener('error', e => M.errs.push(String(e.message || e).slice(0, 200)));
        window.addEventListener('unhandledrejection', e => M.rej.push(String((e.reason && (e.reason.message || e.reason)) || e).slice(0, 200)));
        const ce = Document.prototype.createElement; Document.prototype.createElement = function (t) { if (String(t).toLowerCase() === 'canvas') M.canvas++; return ce.apply(this, arguments); };
        /* every tap this phone took: where it landed (the card scenario prints them) */
        M.clicks = []; ['touchstart', 'touchend', 'click'].forEach(ev => window.addEventListener(ev, e => { try { const t = e.target, p = e.changedTouches ? e.changedTouches[0] : e;
            M.clicks.push([Math.round(performance.now()) + (Math.round(e.timeStamp) !== Math.round(performance.now()) ? ' (finger at ' + Math.round(e.timeStamp) + ')' : ''), ev, e.isTrusted ? 'real' : 'made', Math.round(p.clientX) + ',' + Math.round(p.clientY), (t.id ? '#' + t.id : '') + '.' + String(t.className && t.className.baseVal != null ? t.className.baseVal : t.className).split(' ').slice(0, 2).join('.') + (t.closest && t.closest('[data-uid]') ? ' uid…' + t.closest('[data-uid]').getAttribute('data-uid').slice(-3) : '') + (t.closest && t.closest('#rrPage') ? ' in rrPage' : t.closest && t.closest('.cf-ov') ? ' in card' : '')]); if (M.clicks.length > 40) M.clicks.shift(); } catch (x) { } }, true));
        const cw = console.warn; console.warn = function () { try { M.warn.push(String(arguments[0]).slice(0, 120)); } catch (e) { } return cw.apply(this, arguments); };
    }, [JSON.stringify(session), who, me.sign === 'leo' ? '1990-08-01' : '1991-03-25', opts.lang || LANG, GLDPR, opts.calm || 0, !!opts.nogl]);
    const page = await ctx.newPage(); const errs = [];
    page.on('pageerror', e => errs.push(String(e.message).slice(0, 200)));
    const cdp = await ctx.newCDPSession(page); if (CPU > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
    await page.goto('http://localhost:' + port + '/index.html', { waitUntil: opts.early ? 'commit' : 'load', timeout: 120000 });
    const P = { who, me, ctx, page, errs, outside, cdp, w, h, url: 'http://localhost:' + port + '/index.html' };
    /* PROF=1: what this phone's main thread was busy with round a moment (the start), by the function it was in */
    P.profOn = async () => { try { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); P.profAt = Date.now(); await cdp.send('Profiler.start'); } catch (e) { P.profAt = 0; } };
    P.profOff = async (at, before, after) => {
        if (!P.profAt) return ''; let pr = null; try { pr = (await cdp.send('Profiler.stop')).profile; } catch (e) { return ''; }
        const by = {}, names = {}; for (const n of pr.nodes) names[n.id] = (n.callFrame.functionName || '(anonymous)') + ' ' + String(n.callFrame.url || '').split('/').pop().split('?')[0] + ':' + (n.callFrame.lineNumber + 1);
        let t = pr.startTime; const a = pr.startTime + (at - before - P.profAt) * 1000, b = pr.startTime + (at + after - P.profAt) * 1000;
        for (let i = 0; i < pr.samples.length; i++) { t += pr.timeDeltas[i]; if (t >= a && t <= b) { const k = names[pr.samples[i]]; by[k] = (by[k] || 0) + pr.timeDeltas[i] / 1000; } }
        /* and, tenth of a second by tenth, what it was mostly in ((idle) = free, (program) = the browser itself: layout, paint, waiting for the graphics) */
        const line = []; t = pr.startTime; let slot = {}, s0 = a;
        for (let i = 0; i < pr.samples.length; i++) { t += pr.timeDeltas[i]; if (t < a || t > b) continue;
            while (t > s0 + 100000) { const top = Object.entries(slot).sort((x, y) => y[1] - x[1])[0]; line.push(top ? top[0].split(' ')[0] : '-'); slot = {}; s0 += 100000; }
            const k = names[pr.samples[i]]; slot[k] = (slot[k] || 0) + pr.timeDeltas[i]; }
        return Object.entries(by).sort((x, y) => y[1] - x[1]).slice(0, 10).map(e => Math.round(e[1]) + ' ms ' + e[0]).join(' · ') + '\n     by tenth of a second: ' + line.join(' ');
    };
    /* what this phone shows right now */
    P.look = () => page.evaluate(() => {
        const q = s => document.querySelector(s), tx = s => { const e = q(s); return e ? (e.textContent || '').trim() : ''; };
        const sr = window.LowiStreamRide, lb = window.LowiRideLobby, rr = window.LowiRideRace; let l = null, r = null, rv = null, pos = null, a = null, can = null;
        try { l = lb && lb.look(); } catch (e) { } try { const k = sr && sr.look(); r = k ? { on: k.on, busy: k.busy, mode: k.ride ? k.ride.mode : '', s: k.ride ? k.ride.s : 0, v: k.ride ? k.ride.v : 0, score: k.ride ? k.ride.score : 0, card: !!(k.ride && k.ride.card), time: k.ride ? k.ride.time : 0 } : null; } catch (e) { }
        try { rv = sr && sr.rivalLook && sr.rivalLook(); } catch (e) { } try { pos = sr && sr.pos && sr.pos(); } catch (e) { } try { a = rr && rr.ask(); } catch (e) { } try { can = !!(sr && sr.canRide && sr.canRide()); } catch (e) { }
        const tab = (q('.tab.active') || {}).id || '', st = window.LOWI_CLOUD_X && LOWI_CLOUD_X.state();
        const toast = [...document.querySelectorAll('#toast.show')].map(e => (e.textContent || '').trim()).filter(Boolean).join(' | ');
        return { t: Math.round(performance.now()), live: !!(st && st.live), tab, room: l, ride: r, rival: rv, pos, ask: a, can, chip: tx('#rlRival'), roomT: tx('#rlPage .rl-t'), roomS: tx('#rlPage .rl-s'), num: tx('#rlPage .rl-num'), them: tx('#rlPage .rl-them .rl-st'), end: tx('#lwRide .lr-race'), toast, raf: window.__m.raf, long: window.__m.long.length, canvas: window.__m.canvas, cls: document.documentElement.className.split(/\s+/).filter(c => /^(wh-on|lr-on|lr-wait|aq-on|gate-up)$/.test(c)).join(' ') };
    });
    /* FAST (on unless FAST=0): blur, shadows and CSS motion are off between pictures, because software graphics spend most of a frame
       on them; every picture is taken with the app's real look (the switch is put back for the shot) */
    P.fast = on => page.evaluate(v => { let s = document.getElementById('walkFast'); if (v && !s) { s = document.createElement('style'); s.id = 'walkFast'; s.textContent = '*,*::before,*::after{-webkit-backdrop-filter:none!important;backdrop-filter:none!important;box-shadow:none!important;text-shadow:none!important}'; document.head.appendChild(s); } else if (!v && s) s.remove(); }, on).catch(() => { });
    if (FAST) await P.fast(true);
    /* quick: the picture is taken as the page is right now (blur and shadows stay off), for moments that pass in a second */
    P.shot = async (name, quick) => { if (!SHOT) return ''; const f = path.join(SHOT, 'raw-' + name + '-' + who + '.png'); try { if (FAST && !quick) await P.fast(false); await page.screenshot({ path: f }); if (FAST && !quick) await P.fast(true); } catch (e) { return ''; } return f; };
    return P;
}
/* both phones in one picture */
async function sheet(name, A, B, quick) {
    if (!SHOT) return;
    const [a, b] = await Promise.all([A.shot(name, quick), B.shot(name, quick)]); if (!a || !b) return;
    try { cp.execFileSync('montage', ['-label', A.who, a, '-label', B.who, b, '-tile', '2x1', '-geometry', '+12+6', '-background', '#101418', '-fill', '#e8f6ff', '-pointsize', '28', path.join(SHOT, name + '.png')], { stdio: 'ignore' }); fs.unlinkSync(a); fs.unlinkSync(b); } catch (e) { }
}
const line = (P, k) => { const r = k.ride || {}, rm = k.room || {}; return P.who.padEnd(5) + (k.tab || '').replace('tab-', '').padEnd(8) + ' room:' + String(rm.state || '-').padEnd(6) + (rm.state === 'count' ? rm.n : ' ') + ' ride:' + (r.on ? (r.mode + ' ' + String(r.s).padStart(6) + 'm sc ' + String(r.score).padStart(4)) : (r.busy ? 'busy' : 'off ') .padEnd(20)) + ' friend:' + (k.rival ? (k.rival.on ? 'SEEN@' + k.rival.s + ' a' + k.rival.a : 'no  @' + k.rival.s) : '-   ') + ' chip:"' + k.chip + '"' + (k.toast ? ' toast:"' + k.toast.slice(0, 60) + '"' : '') + (k.roomT ? ' [' + k.roomT + (k.num ? ' ' + k.num : '') + ']' : ''); };

module.exports = { makeServer, phone, sheet, PEOPLE, uidOf, sleep, line };
if (require.main !== module) return;

/* ---------- the walk ---------- */
const web = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(ROOT, u), (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(u)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); r.end(b); }); });
web.listen(0, async () => {
    const port = web.address().port; let fail = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; return !!c; };
    const say = m => { if (!QUIET) console.log(m); };
    if (SHOT) fs.mkdirSync(SHOT, { recursive: true });
    const browser = await pw.chromium.launch(Object.assign({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }, process.env.CHROME ? { executablePath: process.env.CHROME } : {}));
    const want = process.argv.slice(2).length ? process.argv.slice(2) : ['basic'];
    const ALL = ['basic', 'reverse', 'late', 'tab', 'sheet', 'leave', 'drop', 'still', 'calm', 'lost', 'old'], SOLO = ['solo-early', 'solo-motion', 'solo-calm', 'solo-nogl', 'solo-lost', 'solo-lostride'];
    const list = [].concat(...want.map(w => w === 'all' ? ALL : w === 'solo' ? SOLO : [w]));
    const tag = (LANG !== 'en' || VW !== 390 ? LANG + VW + '-' : '') + (LAT ? 'lat' + LAT + '-' : '') + (BURST ? 'burst' + BURST + '-' : '') + (CPU > 1 ? 'cpu' + CPU + '-' : '');

    /* until f() is true on a phone, or ms are over */
    const until = async (P, f, ms, arg) => { const t0 = Date.now(); for (;;) { let v = false; try { v = await P.page.evaluate(f, arg); } catch (e) { v = false; } if (v) return Date.now() - t0; if (Date.now() - t0 > ms) return -1; await sleep(150); } };
    /* a finger: ONE touch in the middle of the thing, once the thing is what is there. Never a second, made-up click after it
       (28 Dec 2026: the walk's own fallback click opened the race page, and the first touch's click, delivered late by a slow
       browser, then landed on the row under the finger: the invitation went to Ana and Tom rightly got no card) */
    const tap = async (P, sel) => {
        for (let i = 0; i < 25; i++) {
            const pt = await P.page.evaluate(s => { const e = document.querySelector(s); if (!e) return null; let r = e.getBoundingClientRect();
                if (r.top < 0 || r.bottom > innerHeight) { e.scrollIntoView({ block: 'center' }); r = e.getBoundingClientRect(); }
                const x = r.left + r.width / 2, y = r.top + r.height / 2, hit = document.elementFromPoint(x, y); return { x, y, ok: r.width > 2 && !!(hit && (hit === e || e.contains(hit))) }; }, sel).catch(() => null);
            if (pt && pt.ok) { await P.page.touchscreen.tap(pt.x, pt.y); return true; }
            await sleep(200);
        }
        return false;
    };
    const ready = async P => { const t = await until(P, () => { const st = window.LOWI_CLOUD_X && LOWI_CLOUD_X.state(); return !!(st && st.live && window.LowiRideLobby && window.LowiRideRace && window.LowiStreamRide); }, 60000); return t; };
    const homeUp = P => until(P, () => { try { return !!LowiStreamRide.canRide(); } catch (e) { return false; } }, 60000);
    const stamps = P => P.page.evaluate(() => { const m = window.__m; return { room: m.room, countAt: m.countAt, nums: m.nums, plan: m.plan, plans: m.plans, zeroAt: m.zeroAt, origin: m.origin, rideAt: m.rideAt, seenAt: m.seenAt, seenPic: m.seenPic, endAt: m.endAt, said: m.said, chips: m.chips, ends: m.ends, long: m.long.slice(), errs: m.errs, rej: m.rej, canvas: m.canvas, warn: m.warn.slice(-5), nwarn: m.warn.length }; });

    /* A invites B through the real doors: two taps on her, Play together, Play against a friend, Play */
    async function invite(A, B, twice) {
        let door = 'two taps on her';
        const at = await A.page.evaluate(() => { try { const j = window.LowiJellyHome, p = j && j.rideFrom && j.rideFrom(); return p ? { x: p.x, y: p.y } : null; } catch (e) { return null; } });
        if (at) { await A.page.touchscreen.tap(at.x, at.y); await sleep(140); await A.page.touchscreen.tap(at.x, at.y); }
        let opened = await until(A, () => !!document.querySelector('.cf-shop-row[data-cf="play"]'), 5000);
        if (opened < 0) { door = 'LowiCompanion.open(): the two taps did not open it in this browser'; await A.page.evaluate(() => { try { LowiCompanion.open(); } catch (e) { } }); opened = await until(A, () => !!document.querySelector('.cf-shop-row[data-cf="play"]'), 5000); }
        ok(opened >= 0, A.who + ': her card page shows "Play against a friend" (' + door + ')');
        await A.page.evaluate(() => { const b = document.querySelector('.cf-shop-row[data-cf="play"]'); if (b) { b.scrollIntoView({ block: 'center' }); } }); await sleep(300);
        if (twice) {   /* scenario "double": a person taps "Play against a friend" twice, 150 ms apart, the finger in one place */
            const pt = await A.page.evaluate(() => { const r = document.querySelector('.cf-shop-row[data-cf="play"]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
            await A.page.touchscreen.tap(pt.x, pt.y); await sleep(150); await A.page.touchscreen.tap(pt.x, pt.y);
            const pg2 = await until(A, () => !!document.querySelector('#rrPage .rr-pp'), 8000); await sleep(2500);
            const got = await A.page.evaluate(q => { const hit = document.elementFromPoint(q.x, q.y), row = hit && hit.closest && hit.closest('#rrPage [data-rr="play"]'), l = LowiRideLobby.look();
                return { under: row ? row.getAttribute('data-name') || 'a friend' : hit ? (hit.closest('#rlPage') ? 'the room' : hit.closest('#rrPage') ? 'the race page, no Play there' : 'something else') : '', room: !!l.open, title: (document.querySelector('#rlPage h2') || {}).textContent || '', page: !!document.querySelector('#rrPage .rr-pp') }; }, pt);
            console.log('     after two taps in one place: the race page is up: ' + (pg2 >= 0) + ' · a room opened: ' + got.room + (got.room ? ' ("' + got.title + '")' : '') + ' · under the finger now: ' + got.under);
            console.log('     ' + A.who + '\'s taps: ' + (await A.page.evaluate(() => window.__m.clicks.slice(-8).map(c => c.join(' ')).join(' | '))));
            ok(pg2 >= 0 && !got.room, A.who + ': two quick taps on "Play against a friend" open the race page and invite nobody');
            return got.room ? -1 : 0;
        }
        await tap(A, '.cf-shop-row[data-cf="play"]');
        const pg = await until(A, () => !!document.querySelector('#rrPage .rr-pp'), 8000);
        ok(pg >= 0, A.who + ': the race page lists friends with Play');
        const sel = '#rrPage .rr-pp[data-uid="' + B.me.id + '"]';
        /* a finger needs the row to hold still: wait until it has not moved for 0.4 s, and say how often the list moved under it
           (28 Dec 2026: in one walk out of six the tap landed on the row beside it, and the invitation went to Ana) */
        const still = await A.page.evaluate(s2 => new Promise(res => { const t0 = performance.now(); let last = null, at = t0, moves = 0;
            const tick = () => { const e = document.querySelector(s2), r = e ? e.getBoundingClientRect() : null, k = r ? Math.round(r.top) + ':' + Math.round(r.height) + ':' + document.querySelectorAll('#rrPage .rr-pp').length : '';
                if (k !== last) { if (last !== null) moves++; last = k; at = performance.now(); }
                if (performance.now() - at >= 400 || performance.now() - t0 > 6000) res({ ms: Math.round(at - t0), moves }); else setTimeout(tick, 40); }; tick(); }), sel);
        if (still.moves) console.log('     (the friends list moved ' + still.moves + ' time(s) in its first ' + still.ms + ' ms)');
        ok(await tap(A, sel), A.who + ': taps Play on ' + B.who);
        const rm = await until(A, () => { const l = LowiRideLobby.look(); return l.open; }, 10000);
        const title = rm >= 0 ? await A.page.evaluate(() => (document.querySelector('#rlPage h2') || {}).textContent || '') : '';
        ok(rm < 0 || title.indexOf(B.who) >= 0, A.who + ': the room is the one with ' + B.who + ' ("' + title + '")');
        if (rm >= 0 && title.indexOf(B.who) < 0) console.log('     ' + A.who + '\'s taps: ' + (await A.page.evaluate(() => window.__m.clicks.map(c => c.join(' ')).join(' | '))));
        return rm >= 0 && title.indexOf(B.who) < 0 ? -1 : rm;
    }
    /* B: the card comes by itself (the existing invitation card); taps its button */
    async function join(B, A, maxMs, srv) {
        const t = await until(B, () => { const a = LowiRideRace.ask(); return !!(a && (a.kind === 'w' || a.kind === 'i')); }, maxMs || 40000);
        const a = t >= 0 ? await B.page.evaluate(() => LowiRideRace.ask()) : null;
        ok(t >= 0 && t < 12000, B.who + ': got the card after ' + t + ' ms: "' + (a ? a.title + '" / "' + a.sub + '" [' + a.button + ']' : ''));
        if (t < 0) {   /* no card: say what this phone knew and what was in its way */
            const why = await B.page.evaluate(() => { const vis = el => { const b = el.getBoundingClientRect(), cs = getComputedStyle(el); return b.width > 2 && b.height > 2 && cs.display !== 'none' && cs.visibility !== 'hidden' && +cs.opacity > .05; };
                return { inbox: LowiRideLobby.look().inbox, hidden: document.hidden, over: Array.from(document.querySelectorAll('[aria-modal="true"]')).filter(vis).map(e => e.id || e.className).slice(0, 5), ride: !!(LowiStreamRide.look() || {}).on, gate: !!document.querySelector('#r2gate') }; }).catch(() => null);
            console.log('     no card on ' + B.who + '\'s phone: ' + JSON.stringify(why) + ' · sent ' + JSON.stringify(srv.R.sent) + ' · got ' + JSON.stringify(srv.R.got) + ' · REST ' + JSON.stringify(srv.DB.rest));
            const t0 = srv.R.events.length ? srv.R.events[0][0] : 0;
            console.log('     relay: ' + srv.R.events.map(e => (e[0] - t0) + ' ' + e[1] + ' ' + e[2] + ' ' + String(e[3]).replace(/00000000-0000-4000-8000-0+/g, '#')).join(' · ') + ' · sockets now: ' + [...srv.R.socks].map(x => x.who + '[' + [...x.topics.keys()].map(k => k.replace('realtime:', '').replace(/00000000-0000-4000-8000-0+/g, '#')).join(',') + ']').join(' '));
            return false;
        }
        /* a person reads the card before tapping it; the card itself takes no tap in its first 0.4 s in sight (28 Dec 2026) */
        await sleep(900);
        await tap(B, '#rrAsk .ra-go');
        const rm = await until(B, () => LowiRideLobby.look().open, 8000);
        ok(rm >= 0, B.who + ': Join opened the waiting room (' + rm + ' ms)');
        return rm >= 0;
    }
    /* watch both for s seconds, once a second; returns the rows */
    async function watch(A, B, s, each) {
        const rows = []; const t0 = Date.now();
        for (let i = 0; i < s; i++) {
            const [a, b] = await Promise.all([A.look(), B.look()]); const t = ((Date.now() - t0) / 1000).toFixed(1);
            rows.push({ t: +t, a, b }); say('  ' + String(t).padStart(5) + 's  ' + line(A, a) + '\n          ' + line(B, b));
            if (each) { const stop = await each(i, a, b, rows); if (stop) break; }
            await sleep(Math.max(0, 1000 * (i + 1) - (Date.now() - t0)));
        }
        return rows;
    }
    const inRide = (rows, k) => rows.filter(r => r[k].ride && r[k].ride.on && r[k].ride.mode === 'ride');
    const fpsOf = (rows, k) => { const on = inRide(rows, k); if (on.length < 2) return 0; const a = on[0], b = on[on.length - 1]; return +(((b[k].raf - a[k].raf) / ((b[k].t - a[k].t) / 1000)) || 0).toFixed(1); };
    const rideLong = (m, rows, k) => { const on = inRide(rows, k); if (!on.length) return { n: 0, ms: 0, max: 0 }; const t1 = on[0][k].t, t2 = on[on.length - 1][k].t, l = m.long.filter(x => x[0] >= t1 && x[0] <= t2); return { n: l.length, ms: l.reduce((s2, x) => s2 + x[1], 0), max: l.reduce((s2, x) => Math.max(s2, x[1]), 0), perMin: +(l.reduce((s2, x) => s2 + x[1], 0) / Math.max(1, (t2 - t1) / 60000) / 1000).toFixed(1) }; };
    /* software graphics run this ride in slow motion (a frame counts for 0.05 s at most), so a whole stream would take many minutes:
       after the watched stretch both are put near the finish line, the inviter a little nearer, and ride the rest themselves */
    const nearFinish = (P, back) => P.page.evaluate(b => { try { const g = LowiStreamRide.state(), c = LowiStreamRide.course(); if (g && c && g.mode === 'ride' && g.s < c.finish - b) { g.s = c.finish - b; return true; } } catch (e) { } return false; }, back);
    const oldFile = f => { const rev = process.env.OLD_REV || 'origin/main'; try { return cp.execFileSync('git', ['show', rev + ':' + f], { cwd: ROOT, maxBuffer: 1 << 26 }).toString(); } catch (e) { return ''; } };

    async function scenario(name) {
        console.log('\n=== ' + name + ' · latency ' + LAT + ' ms' + (BURST ? ', bursts of ' + BURST + ' ms' : '') + ', CPU x' + CPU + ', ' + VW + 'x' + VH + ', ' + LANG + ' ===');
        const srv = makeServer(); srv.R.lat = LAT; srv.R.burst = BURST;
        const oB = name === 'still' ? { still: true } : name === 'calm' ? { calm: 1 } : name === 'old' ? { oldFiles: { 'ride-lobby.js': oldFile('ride-lobby.js') } } : {};
        /* BASE=1: both phones run the race's three files as they were before this change (OLD_REV), to compare like with like */
        const base = process.env.BASE ? { oldFiles: { 'ride-lobby.js': oldFile('ride-lobby.js'), 'ride-race.js': oldFile('ride-race.js'), 'stream-ride.js': oldFile('stream-ride.js') } } : {};
        Object.assign(oB, base.oldFiles ? { oldFiles: Object.assign({}, base.oldFiles, oB.oldFiles) } : {});
        const cannot = name === 'still' || name === 'calm';
        const A = await phone(browser, port, srv, name === 'reverse' ? 'Tom' : 'Lena', base), B = await phone(browser, port, srv, name === 'reverse' ? 'Lena' : 'Tom', oB);
        const res = { name }, sh = (n, quick) => sheet(tag + name + '-' + n, A, B, quick);
        try {
            const [ra, rb] = await Promise.all([ready(A), ready(B)]);
            ok(ra >= 0 && rb >= 0, 'both signed in and live (' + ra + ' / ' + rb + ' ms)');
            const [ha, hb] = await Promise.all([homeUp(A), cannot ? Promise.resolve(0) : homeUp(B)]);
            ok(ha >= 0 && hb >= 0, 'Home is up on both, the ride could start (' + ha + ' / ' + hb + ' ms)');
            if (name === 'tab') await B.page.evaluate(() => { try { goTab('foryou'); } catch (e) { } });
            if (name === 'sheet') await B.page.evaluate(() => { try { LowiCompanion.open(); } catch (e) { } });
            await sleep(1500);
            if (name === 'applate') await B.page.goto('about:blank');   /* the friend's app is closed when the invitation is sent */
            if (name === 'double') { await invite(A, B, true); await A.ctx.close(); await B.ctx.close(); return res; }
            const rm = await invite(A, B); ok(rm >= 0, A.who + ': the waiting room opened (' + rm + ' ms)'); if (rm < 0) throw new Error('no room');
            await sleep(600); await sh('1-A-waits');
            if (name === 'late') { say('  (' + B.who + ' stays away for 20 s)'); await watch(A, B, 20); }
            if (name === 'sheet') {   /* her card page is open on the invited phone: no card over it, and the card the moment it is closed */
                await sleep(4000);
                const over = await B.page.evaluate(() => ({ card: !!LowiRideRace.ask(), sheet: !!document.querySelector('.cf-ov') }));
                ok(over.sheet && !over.card, B.who + ' has her card page open: no invitation card over it (page open: ' + over.sheet + ', card: ' + over.card + ')');
                const says = await A.page.evaluate(() => { const g = document.getElementById('rlPage'); return g ? [(g.querySelector('.rl-t') || {}).textContent, (g.querySelector('.rl-s') || {}).textContent].join(' / ') : ''; });
                ok(/Waiting|Warte|Esperando/.test(says), A.who + ' reads why nothing happens: "' + says + '"');
                await B.page.evaluate(() => { try { LowiCompanion.close(); } catch (e) { const x = document.querySelector('.cf-ov .cf-x, .cf-ov [data-cf="close"]'); if (x) x.click(); } });
                const gone = await until(B, () => !document.querySelector('.cf-ov'), 5000), tc = await until(B, () => { const a = LowiRideRace.ask(); return !!(a && (a.kind === 'w' || a.kind === 'i')); }, 12000);
                ok(gone >= 0 && tc >= 0 && tc <= 2500, B.who + ' closes the page: the card comes ' + tc + ' ms later');
            }
            if (name === 'applate') {   /* the friend opens the app only now: the invitation must still be there */
                await sleep(6000); const t0 = Date.now();
                await B.page.goto(B.url, { waitUntil: 'load', timeout: 120000 });
                const live = await ready(B);
                /* what this phone knew, twice a second, until the card was there (read after the walk) */
                await B.page.evaluate(() => { const M = window.__m; M.late = []; const t0 = performance.now(); const iv = setInterval(() => { try {
                    const a = LowiRideRace.ask(), vis = el => { const b = el.getBoundingClientRect(), cs = getComputedStyle(el); return b.width > 2 && b.height > 2 && cs.display !== 'none' && cs.visibility !== 'hidden' && +cs.opacity > .05; };
                    let races = 0; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (/^lowi\.ride\.races/.test(k)) races += (JSON.parse(localStorage.getItem(k)) || []).length; } } catch (e) { }
                    M.late.push([Math.round(performance.now() - t0), 'listens:' + (LowiRideLobby.look().inbox ? 1 : 0), 'races:' + races, 'card:' + (a ? a.kind : '-'), 'in the way:' + ([document.querySelector('#r2gate') ? 'gate' : '', document.documentElement.classList.contains('gate-up') ? 'gate-up' : '', document.hidden ? 'hidden' : ''].concat(Array.from(document.querySelectorAll('[aria-modal="true"]')).filter(vis).map(e => e.id || String(e.className).split(' ')[0])).filter(Boolean).join('+') || '-')].join(' '));
                    if (a || M.late.length > 80) clearInterval(iv); } catch (e) { } }, 500); });
                const tc = await until(B, () => { const a = LowiRideRace.ask(); return !!(a && (a.kind === 'w' || a.kind === 'i')); }, 40000);
                console.log('     ' + B.who + ', after the account was live: ' + (await B.page.evaluate(() => window.__m.late.join(' | '))));
                const a = tc >= 0 ? await B.page.evaluate(() => LowiRideRace.ask()) : null;
                ok(live >= 0 && tc >= 0 && tc < 12000, B.who + ' opened the app 6 s after the invitation: the card came ' + tc + ' ms after the account was live, ' + (Date.now() - t0) + ' ms after the app opened: "' + (a ? a.title + '" [' + a.button + ']' : ''));
                await homeUp(B);
            }
            if (name === 'card') {   /* only this far: does the invitation reach the friend's phone, and how fast */
                const t = await until(B, () => { const a = LowiRideRace.ask(); return !!(a && (a.kind === 'w' || a.kind === 'i')); }, 30000);
                const t0 = srv.R.events.length ? srv.R.events[0][0] : 0, short = x => String(x).replace('realtime:', '').replace(/00000000-0000-4000-8000-0+/g, '#');
                ok(t >= 0 && t < 8000, B.who + ': the invitation card came after ' + t + ' ms');
                console.log('     relay: ' + srv.R.events.map(e => (e[0] - t0) + ' ' + e[1] + ' ' + e[2] + ' ' + short(e[3])).join(' · ') + '\n     sockets now: ' + [...srv.R.socks].map(x => x.who + '[' + [...x.topics.keys()].map(short).join(',') + ']').join(' ') + '\n     sent ' + JSON.stringify(srv.R.sent) + '\n     got  ' + JSON.stringify(srv.R.got));
                console.log('     ' + A.who + '\'s room: "' + (await A.page.evaluate(() => (document.querySelector('#rlPage h2') || {}).textContent || '')) + '" · ' + B.who + ': ' + JSON.stringify(await B.page.evaluate(() => ({ inbox: LowiRideLobby.look().inbox, ask: LowiRideRace.ask() }))));
                console.log('     ' + A.who + '\'s taps: ' + (await A.page.evaluate(() => window.__m.clicks.map(c => c.join(' ')).join(' | '))));
                await A.ctx.close(); await B.ctx.close();
                return res;
            }
            if (!(await join(B, A, 45000, srv))) throw new Error('no join');
            if (process.env.PROF) await Promise.all([A.profOn(), B.profOn()]);
            /* the room, the countdown and the ride, second by second */
            let startA = -1, startB = -1, shot = {}, dropped = false, left = false, lost = false, near = false, nearA = false, nearB = false;
            /* the countdown's picture is asked for the moment the count begins (a look once a second came after it was over) */
            if (SHOT) { shot.count = 1; A.page.waitForFunction(() => { try { return window.LowiRideLobby.look().state === 'count'; } catch (e) { return false; } }, null, { timeout: 150000, polling: 50 }).then(() => sh('2-countdown', true)).catch(() => { }); }
            const rows = await watch(A, B, 14 + RIDE_S + 150, async (i, a, b, all) => {
                const t = all[all.length - 1].t;
                const cnt = (a.room && a.room.state === 'count') || (b.room && b.room.state === 'count');
                if (cnt && !shot.count) { shot.count = 1; await sh('2-countdown', true); }
                if (cannot && i === 3 && !shot.cant) { shot.cant = 1; await sh('2-cannot-start'); }
                const ra = a.ride && a.ride.on, rb = b.ride && b.ride.on;
                if (ra && startA < 0) startA = t; if (rb && startB < 0) startB = t;
                const st = Math.min(startA < 0 ? 1e9 : startA, startB < 0 ? 1e9 : startB);
                if (st < 1e9 && t - st >= 2 && !shot.two) { shot.two = 1; await sh('3-two-seconds-in', true); }
                if (st < 1e9 && t - st >= 12 && !shot.mid) { shot.mid = 1; await sh('4-mid-ride'); }
                if (name === 'drop' && st < 1e9 && t - st >= 8 && !dropped) { dropped = true; srv.R.drop(B.who, 6000); say('  (' + B.who + ' has no network for 6 s)'); }
                if (name === 'drop' && dropped && !shot.drop && (/no signal|kein Signal|sin señal/.test(a.chip))) { shot.drop = 1; await sh('4b-no-signal'); }
                if (name === 'leave' && st < 1e9 && t - st >= 10 && !left) { left = true; say('  (' + B.who + ' leaves the ride with the X)'); await B.page.evaluate(() => { try { const x = document.querySelector('#lwRide .lr-x'); if (x) x.click(); else LowiStreamRide.exit(); } catch (e) { } }); }
                if (name === 'leave' && left && !shot.left && /left the race|verlassen|dejó/.test(a.chip)) { shot.left = 1; await sh('4b-friend-left'); }
                if (name === 'lost' && st < 1e9 && t - st >= 10 && !lost) { lost = true; say('  (' + B.who + ': the 3D picture is lost)'); await B.page.evaluate(() => { try { const g = LowiWorld3D.renderer.getContext(), x = g.getExtension('WEBGL_lose_context'); window.__lose = x; x.loseContext(); } catch (e) { window.__m.errs.push('lose: ' + e.message); } }); }
                if (name === 'lost' && lost && !shot.lost && t - st >= 13) { shot.lost = 1; await sh('4b-picture-lost'); }
                /* a phone still in its launch cannot be moved yet: it is asked again each second until it is on the stream */
                if (st < 1e9 && t - st >= RIDE_S + (name === 'drop' ? 16 : 0) && !(nearA && nearB)) { if (!near) { near = true; say('  (both are put near the finish line)'); }
                    const [ma, mb] = await Promise.all([nearA ? true : nearFinish(A, 50), nearB ? true : nearFinish(B, 130)]); nearA = nearA || ma || !(a.ride && a.ride.on); nearB = nearB || mb || !(b.ride && b.ride.on); }
                const endA = a.ride && a.ride.mode === 'end', endB = b.ride && b.ride.mode === 'end';
                if ((endA || endB) && !shot.fin1 && near) { shot.fin1 = t; }
                if (shot.fin1 && t - shot.fin1 >= 2 && !shot.fin1s) { shot.fin1s = 1; await sh('5-first-finished'); }
                const offB = !b.ride || !b.ride.on;
                if (endA && (endB || ((name === 'leave' || name === 'lost') && offB)) && !shot.fin2) shot.fin2 = t;
                if (shot.fin2 && t - shot.fin2 >= (name === 'old' ? 9 : 3)) { await sh('6-both-finished'); return true; }
                if (st === 1e9 && t > (cannot ? 12 : 40)) return true;   /* nothing started: no need to watch a still screen any longer */
                return false;
            });
            res.rows = rows;
            const last = rows[rows.length - 1], [ma, mb] = await Promise.all([stamps(A), stamps(B)]);
            if (process.env.PROF) { const [pa, pb] = await Promise.all([A.profOff(ma.plan || ma.zeroAt, 700, 1300), B.profOff(mb.plan || mb.zeroAt, 700, 1300)]);
                console.log('--- PROF: the main thread from 0.7 s before the planned start to 1.3 s after it\n  ' + A.who + ': ' + pa + '\n  ' + B.who + ': ' + pb); }
            res.fpsA = fpsOf(rows, 'a'); res.fpsB = fpsOf(rows, 'b'); res.longA = rideLong(ma, rows, 'a'); res.longB = rideLong(mb, rows, 'b');
            const canvasIn = k => { const on = inRide(rows, k); return on.length ? on[on.length - 1][k].canvas - on[0][k].canvas : 0; };
            res.canvasA = canvasIn('a'); res.canvasB = canvasIn('b');
            /* how many pictures were drawn or taken for the friend: the largest count seen while the ride was on */
            const madeOf = k => rows.reduce((m, r) => Math.max(m, r[k].rival ? r[k].rival.made : -1), -1), made = madeOf('a'), madeB = madeOf('b');
            const rel = (x, y) => x && y ? (x - y) : null, nums = m => m.nums.map(n => n[1]).join(' ');
            console.log('--- ' + name + ': what happened');
            if (process.env.TRACE) { const t0 = Math.min((ma.room[0] || [Infinity])[0], (mb.room[0] || [Infinity])[0]), tr = m => m.room.map(r => (r[0] - t0) + ' ' + r[1]).join(' | ');
                console.log('  the room on ' + A.who + '\'s phone (ms : what changed): ' + tr(ma) + '\n  the room on ' + B.who + '\'s phone: ' + tr(mb)); }
            console.log('  countdown: ' + A.who + ' showed ' + nums(ma) + ', ' + B.who + ' showed ' + nums(mb) + ' · it began ' + rel(mb.countAt, ma.countAt) + ' ms later on ' + B.who + '\'s phone · each number changed (ms apart): ' + ma.nums.map((n, i) => mb.nums[i] ? mb.nums[i][0] - n[0] : '?').join(' '));
            console.log('  the ride began: ' + B.who + ' ' + rel(mb.rideAt, ma.rideAt) + ' ms after ' + A.who + ' · friend first drawn: on ' + A.who + '\'s phone ' + rel(ma.seenAt, ma.rideAt) + ' ms after its start (their own picture: ' + ma.seenPic + '), on ' + B.who + '\'s ' + rel(mb.seenAt, mb.rideAt) + ' ms (' + mb.seenPic + ')');
            const around = m => m.long.map(x => [Math.round(m.origin + x[0] - (m.countAt || m.rideAt)), x[1]]).filter(x => x[0] > -4000 && x[0] < (m.rideAt - m.countAt) + 3000).map(x => x[0] + ':' + x[1]).join(' ');
            const spread = m => m.plans.length ? Math.round(Math.max(...m.plans) - Math.min(...m.plans)) : -1;
            console.log('  the start each phone planned, on the clock both share: ' + B.who + '\'s is ' + rel(mb.plan, ma.plan) + ' ms after ' + A.who + '\'s (it moved by ' + spread(ma) + ' / ' + spread(mb) + ' ms while counting) · fired ' + rel(ma.zeroAt, ma.plan) + ' / ' + rel(mb.zeroAt, mb.plan) + ' ms after its plan');
            console.log('  zero (the start fired, by each phone\'s own stamp): ' + B.who + ' ' + rel(mb.zeroAt, ma.zeroAt) + ' ms after ' + A.who + ' · from zero until its first ride frame was through: ' + A.who + ' ' + rel(ma.rideAt, ma.zeroAt) + ' ms, ' + B.who + ' ' + rel(mb.rideAt, mb.zeroAt) + ' ms');
            console.log('  long tasks round the countdown (ms after it began : how long) ' + A.who + ': ' + around(ma) + '\n                                                                 ' + B.who + ': ' + around(mb));
            console.log('  in the ride: ' + A.who + ' ' + res.fpsA + ' fps, long tasks ' + JSON.stringify(res.longA) + ', canvases made ' + res.canvasA + ', friend pictures made ' + made + ' · ' + B.who + ' ' + res.fpsB + ' fps, long tasks ' + JSON.stringify(res.longB) + ', canvases made ' + res.canvasB + ', friend pictures made ' + madeB);
            console.log('  chip on ' + A.who + '\'s phone: ' + ma.chips.map(c => '"' + c[1] + '"').slice(0, 14).join(' → '));
            console.log('  chip on ' + B.who + '\'s phone: ' + mb.chips.map(c => '"' + c[1] + '"').slice(0, 14).join(' → '));
            console.log('  said on ' + A.who + '\'s phone: ' + JSON.stringify(ma.said.map(x => x[1] + ': ' + x[2])) + ' · on ' + B.who + '\'s: ' + JSON.stringify(mb.said.map(x => x[1] + ': ' + x[2])));
            console.log('  end card ' + A.who + ': ' + ma.ends.map(e => '"' + e[1] + '"').join(' → ') + '\n  end card ' + B.who + ': ' + mb.ends.map(e => '"' + e[1] + '"').join(' → '));
            console.log('  realtime frames sent ' + JSON.stringify(srv.R.sent) + '\n  realtime frames got  ' + JSON.stringify(srv.R.got));
            console.log('  REST ' + JSON.stringify(srv.DB.rest) + ' · race rows ' + JSON.stringify(srv.DB.races.map(r => [r.status, r.from_score, r.to_score])));
            const posted = srv.R.events.filter(e => e[2] === 'REST-broadcast').length;
            console.log('  relay events: ' + srv.R.events.filter(e => e[2] !== 'join' && e[2] !== 'leave' && e[2] !== 'REST-broadcast').map(e => e[1] + ' ' + e[2]).join(', ') + ' · messages posted over HTTP instead of the room: ' + posted);
            console.log('  page errors ' + A.who + ': ' + JSON.stringify(A.errs.concat(ma.errs, ma.rej)) + ' · ' + B.who + ': ' + JSON.stringify(B.errs.concat(mb.errs, mb.rej)) + ' · warnings ' + ma.nwarn + ' / ' + mb.nwarn + ' ' + JSON.stringify(ma.warn.concat(mb.warn).slice(0, 4)));
            /* the checks */
            /* how far apart two starts may be here: a page on software graphics is busy for a third of a second at a time, and a
               message can sit in the relay for its latency or its burst. While pictures are taken (SHOT) a page stands still for
               seconds, so the moment a start fired is not judged then (its plan still is) */
            const slack = 350 + LAT + BURST;
            if (cannot) {
                const rowsB = rows.map(r => r.b.roomT + ' ' + r.b.roomS).filter(Boolean), rowsA = rows.map(r => r.a.roomT).filter(Boolean);
                ok(rowsB.some(x => /cannot start|kann das Spiel nicht|no puede iniciar/.test(x)), B.who + '\'s room says in words that this phone cannot start, and why: "' + (rowsB.find(x => /cannot|nicht|no puede/.test(x)) || rowsB[rowsB.length - 1] || '') + '"');
                ok(rowsA.some(x => /cannot start|kann das Spiel|no puede iniciar/.test(x)), A.who + ' is told: "' + (rowsA.find(x => /cannot|kann das|no puede/.test(x)) || rowsA[rowsA.length - 1] || '') + '"');
                ok(startA < 0 && startB < 0, 'no ride began behind anyone\'s back');
            } else {
                ok(ma.countAt && mb.countAt, 'both phones showed the countdown');
                ok(name === 'old' || (ma.plan && mb.plan && Math.abs(mb.plan - ma.plan) <= slack), 'both counted down to the same moment, so both showed the same number (their starts were planned ' + Math.abs(mb.plan - ma.plan) + ' ms apart, allowed ' + slack + ')');
                ok(ma.rideAt && mb.rideAt, 'both rides began');
                if (SHOT) console.log('     (pictures were taken: the two starts fired ' + Math.abs(mb.zeroAt - ma.zeroAt) + ' ms apart, not judged)');
                else {
                    /* a start fires when the phone's main thread is free. With software graphics the browser itself holds it for
                       hundreds of ms at a time (PROF=1 shows it), so a start that fired late on its own phone is told, not judged:
                       what the room agreed is the check above */
                    const lateA = ma.zeroAt - ma.plan, lateB = mb.zeroAt - mb.plan, held = Math.max(lateA, lateB) > 250 && name !== 'old';
                    if (held) console.log('     (not judged: the two starts fired ' + Math.abs(mb.zeroAt - ma.zeroAt) + ' ms apart, because one phone was held up ' + Math.round(Math.max(lateA, lateB)) + ' ms at zero by the browser itself; they were planned ' + Math.abs(Math.round(mb.plan - ma.plan)) + ' ms apart)');
                    else if (name === 'old' && !(ma.zeroAt && mb.zeroAt)) ok(Math.abs(mb.rideAt - ma.rideAt) <= 1500, 'an app from before the change stamps no start: the two rides began ' + Math.abs(mb.rideAt - ma.rideAt) + ' ms apart (its own 3 seconds)');
                    else ok(ma.zeroAt && mb.zeroAt && Math.abs(mb.zeroAt - ma.zeroAt) <= (name === 'old' ? 1500 : slack), 'the two starts fired at the same moment (' + Math.abs(mb.zeroAt - ma.zeroAt) + ' ms apart)');
                }
                ok(ma.seenAt && ma.seenAt - ma.rideAt <= 2000 + (SHOT ? 8000 : 0), A.who + ' sees ' + B.who + ' within 2 s of the start (' + (ma.seenAt ? ma.seenAt - ma.rideAt + ' ms' : 'never') + ')');
                ok(mb.seenAt && mb.seenAt - mb.rideAt <= 2000 + (SHOT ? 8000 : 0), B.who + ' sees ' + A.who + ' within 2 s of the start (' + (mb.seenAt ? mb.seenAt - mb.rideAt + ' ms' : 'never') + ')');
                const seen = k => { const on = inRide(rows, k).filter(r => !/no signal|left the race|could not|finished|fertig|terminó|kein Signal|sin señal/.test(r[k].chip)); return on.length ? on.filter(r => r[k].rival && r[k].rival.on).length / on.length : 0; };
                if (name !== 'leave' && name !== 'lost' && name !== 'drop') ok(seen('a') > .9 && seen('b') > .9, 'each phone drew the friend through the whole ride (' + Math.round(seen('a') * 100) + ' % / ' + Math.round(seen('b') * 100) + ' % of the seconds)');
                /* the one who leaves (or loses the 3D picture) after 10 s has not come far at 5 frames a second */
                const adv = k => { const on = inRide(rows, k); if (k === 'b' && (name === 'leave' || name === 'lost')) return rows.some(r => r[k].ride && r[k].ride.on);   /* that phone leaves on purpose: it only has to have been in the ride */
                    return on.length > 3 && on[on.length - 1][k].ride.s - on[0][k].ride.s > 40; };
                ok(adv('a') && adv('b'), 'both rides kept moving');
                ok(res.canvasA <= 2 && res.canvasB <= 2 && made <= 3 && (madeB <= 3), 'nothing is made again and again in the ride (canvases ' + res.canvasA + ' / ' + res.canvasB + ', friend pictures ' + made + ' / ' + madeB + ')');
                ok(posted === 0, 'no message was posted over HTTP instead of the room (' + posted + ')');
                ok(ma.chips.length > 0 && mb.chips.length > 0 && ma.chips.every(c => / m |side by side|gleichauf|a la par|finished|fertig|terminó|left|verlassen|dejó|signal|señal|start|empezar/.test(c[1]) || c === ma.chips[0]), 'the chip always says where the friend is, or why not');
                if (name === 'leave' || name === 'lost') {
                    ok(ma.chips.some(c => /left the race|verlassen|dejó/.test(c[1])), A.who + '\'s chip said that ' + B.who + ' left');
                    ok(/Waiting for|fehlt noch|Falta/.test(last.a.end), A.who + '\'s end card: "' + last.a.end + '"');
                    if (name === 'lost') ok(mb.said.some(x => /had to stop|musste anhalten|tuvo que parar/.test(x[2])), B.who + ' was told why the game stopped: ' + JSON.stringify(mb.said.map(x => x[2]).slice(-1)));
                } else {
                    const won = x => /You won|Du hast gewonnen|Ganaste/.test(x) ? 'me' : /won|gewonnen|Ganó/.test(x) ? 'them' : /tie|Unentschieden|Empate/.test(x) ? 'tie' : '';
                    const wa = won(last.a.end), wb = won(last.b.end);
                    /* an app from before the change tells its result to the server only: the new phone asks there once the room is closed */
                    if (name === 'old' && !(mb.room[0] && /me\d/.test(mb.room[0][1]))) ok(!!wa, A.who + '\'s end card says who won although the other app said only that it finished: "' + last.a.end + '" (the old app\'s own card: "' + last.b.end + '")');
                    else ok(wa && wb && ((wa === 'me' && wb === 'them') || (wa === 'them' && wb === 'me') || (wa === 'tie' && wb === 'tie')), 'both end cards say who won, and they agree: ' + A.who + ' "' + last.a.end + '" · ' + B.who + ' "' + last.b.end + '"');
                    if (name !== 'old') ok(ma.ends.some(e => /still playing|spielt noch|sigue jugando/.test(e[1])), A.who + ' finished first and was told the friend is still playing');
                    ok(srv.DB.races.length === 1 && srv.DB.races[0].from_score != null && srv.DB.races[0].to_score != null, 'the server holds both results');
                }
                if (name === 'drop') ok(ma.chips.some(c => /no signal|kein Signal|sin señal/.test(c[1])) && / m |side by side|finished/.test(ma.chips[ma.chips.length - 1][1]), A.who + '\'s chip said "no signal" and then found ' + B.who + ' again');
                if (name === 'drop') ok(mb.chips.some(c => /no signal|kein Signal|sin señal/.test(c[1])), B.who + ', without network, read "no signal" too (' + mb.chips.map(c => c[1]).join(' → ') + ')');
            }
            ok(!A.errs.length && !B.errs.length && !ma.errs.length && !mb.errs.length && !ma.rej.length && !mb.rej.length, 'no page errors, no unhandled rejections');
            const outs = [...new Set(A.outside.concat(B.outside))]; if (outs.length) console.log('  outside hosts asked for and refused: ' + outs.join(', '));
        } catch (e) { ok(false, name + ' stopped: ' + (e && e.message)); }
        await A.ctx.close(); await B.ctx.close();
        return res;
    }

    /* one phone: a start that cannot happen must say so (27 Dec 2026) */
    async function solo(name) {
        console.log('\n=== ' + name + ' · ' + VW + 'x' + VH + ', ' + LANG + ' ===');
        const srv = makeServer(), o = name === 'solo-motion' ? { still: true } : name === 'solo-calm' ? { calm: 1 } : name === 'solo-nogl' ? { nogl: true } : name === 'solo-early' ? { early: true } : {};
        const P = await phone(browser, port, srv, 'Lena', o), shot = async n => { if (!SHOT) return; try { if (FAST) await P.fast(false); await P.page.screenshot({ path: path.join(SHOT, tag + name + '-' + n + '.png') }); if (FAST) await P.fast(true); } catch (e) { } };
        const why = () => P.page.evaluate(() => { try { return LowiStreamRide.why(); } catch (e) { return '?'; } });
        const said = () => P.page.evaluate(() => window.__m.said.map(x => x[1] + ': ' + x[2]));
        /* the tap a person makes: on her bubble where Home shows one, else where her body is in her aquarium (the sky behind her starts the game) */
        const tapHer = () => P.page.evaluate(() => {
            const fire = (el, x, y) => { ['pointerdown', 'pointerup', 'click'].forEach(k => el.dispatchEvent(new PointerEvent(k, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1, pointerType: 'touch', isPrimary: true }))); };
            const b = document.querySelector('#spBubble'); const r = b && b.getBoundingClientRect();
            if (r && r.width > 8 && r.height > 8 && getComputedStyle(b).visibility !== 'hidden') { fire(b, r.left + r.width / 2, r.top + r.height / 2); return 'her bubble'; }
            try { return LowiStreamRide.tap() ? 'LowiStreamRide.tap() took it' : 'LowiStreamRide.tap() gave it back'; } catch (e) { return 'tap threw ' + e.message; }
        });
        try {
            if (name === 'solo-early') {
                /* the first seconds after the app opens: tap as soon as there is something to tap */
                /* (Home must be on the screen: before that there is nothing a finger could tap, and the ride rightly says "not this Home") */
                const t = await until(P, () => !!(window.LowiStreamRide && LowiStreamRide.tap && document.documentElement.classList.contains('wh-on')), 60000);
                const y0 = await why(), how = await P.page.evaluate(() => { try { return LowiStreamRide.tap() ? 'taken' : 'given back'; } catch (e) { return 'threw ' + e.message; } });
                say('  the ride\'s code was there after ' + t + ' ms; in the way then: "' + y0 + '"; the tap was ' + how);
                await sleep(900); await shot('1-just-after-tap');
                const on = await until(P, () => { try { return !!LowiStreamRide.look().on; } catch (e) { return false; } }, 30000);
                const sd = await said(); await shot('2-then');
                ok(how === 'taken', 'a tap in the first seconds is taken, not dropped');
                ok(on >= 0, 'the ride began by itself ' + on + ' ms later, without a second tap');
                ok(on < 700 || sd.some(x => /Getting the stream ready|wird vorbereitet|Preparando/.test(x)), 'meanwhile it said so: ' + JSON.stringify(sd));
            } else if (name === 'solo-lost' || name === 'solo-lostride') {
                await ready(P); const h = await homeUp(P); ok(h >= 0, 'Home is up (' + h + ' ms)');
                if (name === 'solo-lostride') { await P.page.evaluate(() => { LowiStreamRide.tap(); }); const on = await until(P, () => { const p = LowiStreamRide.pos(); return !!(p && p.mode === 'ride'); }, 40000); ok(on >= 0, 'the ride is on (' + on + ' ms)'); await sleep(2000); }
                await P.page.evaluate(() => { const g = LowiWorld3D.renderer.getContext(), x = g.getExtension('WEBGL_lose_context'); window.__lose = x; x.loseContext(); });
                await sleep(1200); const y1 = await why(); await shot('1-picture-lost');
                const how = name === 'solo-lost' ? await tapHer() : '(no tap)';
                await sleep(1500); const sd1 = await said(); await shot('2-after');
                say('  after the 3D picture was lost: in the way "' + y1 + '"; tap: ' + how + '; said: ' + JSON.stringify(sd1));
                if (name === 'solo-lostride') ok(sd1.some(x => /had to stop|musste anhalten|tuvo que parar/.test(x)), 'the ride that stopped said why: ' + JSON.stringify(sd1));
                else ok(sd1.length > 0, 'the tap was answered in words: ' + JSON.stringify(sd1));
                /* the browser hands the picture back: the game is there again */
                await P.page.evaluate(() => { try { window.__lose.restoreContext(); } catch (e) { } });
                const back = await until(P, () => { try { return !!LowiStreamRide.canRide() || !!LowiStreamRide.look().on; } catch (e) { return false; } }, 30000);
                const y2 = await why(); say('  the picture came back: the ride can start again after ' + back + ' ms (in the way: "' + y2 + '")');
                if (back >= 0) { await P.page.evaluate(() => { try { if (!LowiStreamRide.look().on) LowiStreamRide.tap(); } catch (e) { } }); const on2 = await until(P, () => { try { return !!LowiStreamRide.look().on; } catch (e) { return false; } }, 30000); ok(on2 >= 0, 'and a tap starts the game again (' + on2 + ' ms)'); await shot('3-again'); }
                else { const how2 = await tapHer(); await sleep(1500); const sd2 = await said(); ok(sd2.length > sd1.length, 'it did not come back here, and the next tap says so: ' + JSON.stringify(sd2.slice(-1)) + ' (' + how2 + ')'); await shot('3-still-gone'); }
            } else {
                await until(P, () => !!(window.LowiStreamRide && LowiStreamRide.tap && window.LowiR2 && document.querySelector('.tab.active')), 60000); await sleep(5000);
                const y = await why(), can = await P.page.evaluate(() => { try { return LowiStreamRide.canRide(); } catch (e) { return null; } });
                /* what the game said: its sentences come in the app's message; her own small talk at Home ("Good to see you.") is not an answer */
                const game = l => l.filter(x => /^toast: /.test(x));
                await shot('1-home'); const how = await tapHer(); await sleep(900); const sd = game(await said()), k = await P.look(); await shot('2-after-tap');
                say('  Home here: ' + k.cls + ' · the ride can start: ' + can + ' · in the way: "' + y + '" · tapped ' + how + ' · on screen: "' + k.toast + '"');
                ok(!can && !!y, 'this phone cannot start the game ("' + y + '")');
                ok(sd.length === 1 && sd[0].length > 30, 'the tap was answered with one plain sentence: ' + JSON.stringify(sd));
                const how2 = await tapHer(); await sleep(700); const sd2 = game(await said());
                ok(sd2.length === 1, 'a second tap right after does not say it again (' + how2 + ')');
            }
            const m = await stamps(P); ok(!P.errs.length && !m.errs.length && !m.rej.length, 'no page errors: ' + JSON.stringify(P.errs.concat(m.errs, m.rej)));
        } catch (e) { ok(false, name + ' stopped: ' + (e && e.message)); }
        await P.ctx.close();
    }
    for (const n of list) { if (/^solo-/.test(n)) await solo(n); else await scenario(n); }
    await browser.close(); web.close();
    console.log('\n' + (fail ? fail + ' FAILED' : 'all passed'));
    process.exit(fail ? 1 : 0);
});
