'use strict';
/* 30 Dec 2026 (DECISIONS.md "the Creator Studio has no AI of its own"). Emmanuel: "Every AI action in Creator Studio that Gemini does today
   ... must be done by the user's own Muse, connected once, working in the background, result appearing inside LOWiSPIKE" · "Zero Gemini in
   Creator. No silent Gemini fallback, ever" · "No agent connected = connect screen, not a Gemini call. Dead queue is not acceptable".
   What is pinned here: 1. no server function the Studio talks to knows an AI provider's address or key; 2. the one way to an AI
   (_shared/helper.ts) and all it can answer; 3. the phone's side of it (studio/helper.js) with the real file; 4. the line's sentences;
   5. the database file. The whole way through with the real server code: tools/e2e/studio-e2e.mjs, tools/sqltest/studio_asks.mjs. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const { edgeSource } = require('./lib-edge-source.cjs');
const ROOT = path.join(__dirname, '..'), R = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const SYNC = require('../scripts/sync-helper.cjs'), C = require('../studio/connect-core.js');
const U = '00000000-0000-4000-8000-0000000000a2', ASK = '11111111-1111-4111-8111-111111111111';
const json = (b, s) => new Response(JSON.stringify(b), { status: s || 200, headers: { 'Content-Type': 'application/json' } });
const flat = (o) => JSON.parse(JSON.stringify(o));
/* every server function a file of the Studio calls: by its address, or by its name in a call */
const CALLED = () => { const out = new Set(); for (const f of fs.readdirSync(path.join(ROOT, 'studio')).filter((x) => /\.(js|html)$/.test(x))) { const s = R('studio/' + f); for (const m of s.matchAll(/functions\/v1\/([a-z][a-z-]+)/g)) out.add(m[1]); for (const m of s.matchAll(/\bfn: ?'([a-z-]+)'/g)) out.add(m[1]); } if (/var FN = 'studio-mcp'/.test(R('studio/connect-core.js'))) out.add('studio-mcp'); return [...out].sort(); };

/* 30 Dec 2026, evening (DECISIONS.md "instant things: the app's own AI again"). Emmanuel, the same day: "Your update made a lot of things pretty
   much unusable ... some of the things where we need instant and fast things and seamless things are working better with Gemini. Obviously all
   the heavy stuff work better with [the assistant]". What was "no function knows a Google model" is now: exactly one file does, helper.ts, and
   everything else asks through it. Pictures, videos and voices still never touch the app's own AI. */
test('only helper.ts knows the app\'s own AI, its address and its key; every other line of the Studio\'s functions asks through it; pictures and voices never do', () => {
  const PROV = /generativelanguage|aiplatform\.googleapis|GEMINI_|GOOGLE_API_KEY|api\.openai|api\.anthropic/, has = (f) => fs.readdirSync(path.join(ROOT, 'supabase/functions', f)).filter((x) => /\.ts$/.test(x) && x !== 'helper.ts').some((x) => PROV.test(R('supabase/functions/' + f + '/' + x)));
  const called = CALLED(); for (const f of ['studio-ai', 'ai-media', 'knowledge', 'knowledge-voice', 'tx', 'studio-mcp', 'member']) assert.ok(called.includes(f), f + ' in ' + called);
  for (const f of called) assert.ok(!has(f), f + ' has a provider in it');
  assert.deepStrictEqual(fs.readdirSync(path.join(ROOT, 'supabase/functions')).filter((f) => f !== '_shared' && has(f)).sort(), ['feedback-transcribe', 'food-photo', 'lowi-ai', 'share-in', 'video-recipes'], 'exactly these five have a road of their own: food photos, the chat, shared links, feedback and the recipes of saved videos');
  for (const f of ['feedback-transcribe', 'food-photo', 'lowi-ai', 'video-recipes']) assert.ok(!called.includes(f), 'the Studio never calls ' + f);
  /* the marketplace key somebody may put in themselves is the only other maker, on that person's own bill */
  assert.doesNotMatch(R('supabase/functions/ai-media/index.ts'), /ai_take|ai_maker|veo-\d|imagen-/i); assert.doesNotMatch(SYNC.src, /veo-|imagen-|-image|-tts|predictLongRunning/i, 'the instant road writes and reads, it draws and speaks nothing');
  /* the one word ai-media says is who read the meal photo (`via`, shown on the page; 30 Dec 2026, night) */
  for (const f of ['studio-ai', 'ai-media', 'knowledge', 'knowledge-voice']) assert.doesNotMatch(R('supabase/functions/' + f + '/index.ts').replace(/\("gemini" or "helper"\)|: "gemini",|run on Gemini in the app/g, ''), /GEMINI|gemini/i, f);
  assert.doesNotMatch(R('supabase/functions/knowledge-voice/index.ts'), /quick:/, 'a voice is the assistant\'s');
});

test('the one way to an AI is the same file in every function that needs one', () => {
  assert.deepStrictEqual(SYNC.USES, ['studio-ai', 'ai-media', 'knowledge', 'knowledge-voice', 'tx']);
  for (const f of SYNC.USES) { assert.strictEqual(R('supabase/functions/' + f + '/helper.ts'), SYNC.note + SYNC.src, f + ': run node scripts/sync-helper.cjs'); assert.match(R('supabase/functions/' + f + '/' + 'index.ts') + (f === 'studio-ai' ? R('supabase/functions/studio-ai/run.ts') : ''), /from "\.\/helper\.ts"/); }
  /* it speaks with nothing but the database, the private store, the assistant's own knock address and (30 Dec 2026, evening) the app's own AI */
  const hosts = [...SYNC.src.matchAll(/fetch\(([^,]+),/g)].map((m) => m[1].trim()); assert.ok(hosts.length >= 4); for (const h of hosts) assert.ok(/^hEnv\("SUPABASE_URL"\)|^url$|^"https:\/\/generativelanguage\.googleapis\.com\/v1beta\/models\/" \+/.test(h), h);
});

/* ---------- 2. the server's side ---------- */
function helperOf(db) {
  const calls = [], ctx = vm.createContext({ Deno: { env: { get: (k) => ({ SUPABASE_URL: 'https://sb.test', SUPABASE_SERVICE_ROLE_KEY: 'sr' })[k] } }, atob, AbortSignal, Response,
    fetch: async (u, init = {}) => { u = String(u); const b = typeof init.body === 'string' ? JSON.parse(init.body) : init.body; calls.push({ u, b, m: init.method, redirect: init.redirect }); const k = u.replace('https://sb.test', ''); const f = Object.keys(db).find((x) => k.includes(x)); const a = f && (typeof db[f] === 'function' ? db[f](b, k) : db[f]); return a instanceof Response ? a : json(a === undefined ? {} : a); } });
  vm.runInContext(edgeSource('supabase/functions/_shared/helper.ts') + '\nglobalThis.H={helper,helperStop,hFormat,hName};', ctx);
  return { H: ctx.H, calls, stop: async (p) => { try { const v = await p; return { answer: v }; } catch (e) { const z = ctx.H.helperStop(e); if (!z) throw e; return flat({ status: z.status, ...z.body }); } } };
}
const SPEC = { kind: 'words', place: 'here', prompt: 'Write down the words.', schema: { type: 'OBJECT', properties: { text: { type: 'STRING' } }, required: ['text'] }, lang: 'English' };
/* 30 Dec 2026, evening: an app version from before that day gets the instant things too, so only the assistant's road needs the name of the tap */
test('server: a broken person id is refused before anything is asked; a tap without a name has no road to the assistant and says so', async () => {
  const x = helperOf({ studio_ask_state: { asks: [], line: { on: true } } });
  for (const bad of ['', 'owner', 'x']) assert.deepStrictEqual(await x.stop(x.H.helper(bad, ASK)), { status: 401, error: 'sign_in' });
  for (const bad of [undefined, null, '', 'x', 5, ASK + '1']) { const h = await x.H.helper(U, bad); assert.strictEqual(h.known, false); assert.strictEqual(x.calls.length, 0); assert.deepStrictEqual(await x.stop(h.ask('s', SPEC)), { status: 409, error: 'app_old' }); }
  assert.strictEqual(x.calls.length, 0);
});
test('server: nobody connected ends with 428 before anything is uploaded or written; a new job ends with 202 and what can be shown', async () => {
  const off = helperOf({ studio_ask_state: { asks: [], line: { on: false } } }), h = await off.H.helper(U, ASK);
  assert.deepStrictEqual(await off.stop(h.ask('s', { ...SPEC, files: [{ b64: 'QUJD', mime: 'image/jpeg', name: 'p.jpg', what: 'the photo' }] })), { status: 428, error: 'connect_first' }); assert.strictEqual(off.calls.length, 1, 'only the look');
  const x = helperOf({ studio_ask_state: { asks: [], line: { on: true } }, studio_ask_put: (b) => ({ id: 'i', step: b.p_step, state: 'queued', keep: b.p_keep, new: true, wake: 'https://knock.example/in' }) }), g = await x.H.helper(U, ASK, 'de');
  assert.deepStrictEqual(await x.stop(g.ask('s', { ...SPEC, files: [{ b64: 'QUJD', mime: 'image/jpeg', name: 'p.jpg', what: 'the photo' }], keep: { show: [1, 2], other: 'x' } })), { status: 202, waiting: true, ask: ASK, step: 's', state: 'queued', show: [1, 2] });
  const put = x.calls.find((c) => /studio_ask_put/.test(c.u)).b, up = x.calls.find((c) => /storage/.test(c.u));
  assert.ok(up.u.endsWith('/studio-assistant/' + U + '/asks/' + ASK + '/s-0-p.jpg'), 'the photo lies in the person\'s own private folder: ' + up.u); assert.strictEqual(Buffer.from(up.b).toString(), 'ABC');
  /* the job is complete in itself: what to do, the material, the language, the shape, where it lands, what it is called */
  assert.deepStrictEqual([put.p_uid, put.p_ask, put.p_step, put.p_kind, put.p_place, put.p_title], [U, ASK, 's', 'words', 'here', 'Die Worte des Videos']);
  assert.deepStrictEqual(put.p_body, { prompt: SPEC.prompt, format: { type: 'object', properties: { text: { type: 'string' } }, required: ['text'] }, lang: 'English', files: [{ path: U + '/asks/' + ASK + '/s-0-p.jpg', mime: 'image/jpeg', name: 'p.jpg', what: 'the photo' }] });
  /* the knock says only that there is work: no name, no job, and it follows nobody */
  const k = x.calls.find((c) => /knock\.example/.test(c.u)); assert.deepStrictEqual([k.b, k.redirect], [{ event: 'studio_work' }, 'manual']);
});
test('server: the answer is used the moment it is there; failed, stopped, full and "enough for today" each say what they are; a refused job leaves no file', async () => {
  const st = (s, more) => ({ studio_ask_state: { asks: [Object.assign({ id: 'i', step: 's', state: s, keep: { a: 1 } }, more)], line: { on: true } } });
  const done = helperOf(st('done', { answer: { text: 'hi' } })), h = await done.H.helper(U, ASK); assert.strictEqual(h.known, true); assert.deepStrictEqual(flat(h.keep('s')), { a: 1 }); assert.strictEqual(h.keep('t'), null); assert.deepStrictEqual(flat(await h.ask('s', SPEC)), { text: 'hi' }); assert.strictEqual(done.calls.length, 1, 'nothing is asked again');
  for (const s of ['queued', 'working']) { const x = helperOf(st(s)); assert.deepStrictEqual(await x.stop(x.H.helper(U, ASK)), { status: 202, waiting: true, ask: ASK, step: 's', state: s }); }
  const f = helperOf(st('failed', { why: 'silent' })); assert.deepStrictEqual(await f.stop((await f.H.helper(U, ASK)).ask('s', SPEC)), { status: 502, error: 'helper_failed', why: 'silent' });
  const z = helperOf(st('stopped')); assert.strictEqual((await z.stop((await z.H.helper(U, ASK)).ask('s', SPEC))).error, 'stopped');
  for (const [error, status, say] of [['connect', 428, 'connect_first'], ['full', 429, 'helper_full'], ['day', 429, 'helper_day'], ['bad', 502, 'ai_failed']]) {
    const x = helperOf({ studio_ask_state: { asks: [], line: { on: true } }, studio_ask_put: { error } }); const r = await x.stop((await x.H.helper(U, ASK)).ask('s', { ...SPEC, files: [{ b64: 'QUJD', mime: 'audio/wav', name: 'a.wav', what: 'x' }] }));
    assert.deepStrictEqual(r, { status, error: say }); assert.ok(x.calls.some((c) => c.m === 'DELETE' && c.b.prefixes[0].endsWith('/s-0-a.wav')), error + ': its file is gone again');
  }
  for (const k of ['write', 'words', 'translate', 'remix', 'style', 'transcribe', 'edit', 'fill', 'food', 'script', 'hook', 'voice', 'question', 'listen']) assert.strictEqual(new Set([0, 1, 2].map((i) => done.H.hName(k, ['en', 'de', 'es'][i]))).size, 3, k + ' has a name in EN/DE/ES');
});
test('server: every kind of job a function hands out has a name of its own for the person', () => {
  const NAMES = [...SYNC.src.slice(SYNC.src.indexOf('H_NAME'), SYNC.src.indexOf('export const hName')).matchAll(/(\w+): \["/g)].map((m) => m[1]), kinds = new Set();
  for (const f of SYNC.USES) for (const x of fs.readdirSync(path.join(ROOT, 'supabase/functions', f)).filter((n) => /\.ts$/.test(n) && n !== 'helper.ts')) for (const m of R('supabase/functions/' + f + '/' + x).matchAll(/kind: "([a-z]+)",\s*(?:quick: [^\n]*?, )?place\b/g)) kinds.add(m[1]);
  assert.ok(kinds.size >= 10, [...kinds].join()); for (const k of kinds) assert.ok(NAMES.includes(k), k);
});

/* ---------- 3. the phone's side: the real studio/helper.js ---------- */
function phone(o) {
  const sent = [], said = [], opens = [], store = o.store || {}, timers = [], at = { top: null }, doc = { hidden: false, body: null, addEventListener() { }, documentElement: { classList: { contains: () => false } } };
  const ctx = { console, Response, Headers, AbortController, localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } }, document: doc, setInterval: () => 0, clearInterval() { }, clearTimeout,
    setTimeout: (f, ms) => { if (ms === 1500) { timers.push(f); return 0; } if (ms > 3000) return 0; return setTimeout(f, 0); }, STUDIO: { L: o.L || 'en' }, StudioConnectCore: C, StudioMember: { state: () => ({ signed: true, member: true }) }, dispatchEvent() { }, Event: function () { },
    StudioPages: { top: () => at.top, get: () => null, close() { } }, StudioPaywall: { tapped: () => o.tapped !== false },
    StudioConnect: { call: async (b) => { said.push(b); return o.door ? o.door(b, said.length) : {}; }, links: async () => (o.links ? o.links() : 0) }, StudioHandoff: { open: (h) => { opens.push(h); if (o.page) o.page(h); } },
    fetch: async (u, init) => { const b = JSON.parse(init.body); sent.push({ u: String(u), b, init }); return o.server(b, sent.length, init); } };
  ctx.window = ctx; vm.createContext(ctx); vm.runInContext(R('studio/helper.js'), ctx);
  const call = (fn, b, more) => ctx.fetch('https://sb.test/functions/v1/' + fn, Object.assign({ method: 'POST', body: JSON.stringify(b) }, more)).then(async (r) => ({ status: r.status, body: await r.json().catch(() => null) }));
  return { ctx, sent, said, opens, store, call, at, start: () => timers.splice(0).forEach((f) => f()), H: ctx.StudioHelper };
}
const tick = async (pred) => { for (let i = 0; i < 3000 && !pred(); i++) await new Promise((r) => setTimeout(r, 1)); return pred(); };
test('phone: every action of the server that hands out a job goes through the helper, and nothing else does', () => {
  const p = phone({ server: () => json({}) }), W = p.H.wants;
  const AI = { 'studio-ai': ['write', 'translate', 'captions', 'spoken', 'transcribe', 'edit', 'words', 'remix', 'style', 'fill'], 'ai-media': ['remix_read', 'remix_script', 'remix_hook'], knowledge: ['ask'], 'knowledge-voice': ['voice'] };
  for (const fn of Object.keys(AI)) for (const a of AI[fn]) assert.ok(W(fn, { action: a }), fn + ' ' + a);
  assert.ok(W('ai-media', { action: 'plan', room: 'studio' }));
  /* each action branch on the server that asks the assistant is on that list */
  for (const fn of ['studio-ai', 'ai-media']) { const s = R('supabase/functions/' + fn + '/index.ts'), marks = [...s.matchAll(/(?:body|b)\.action === "([a-z_]+)"/g)]; let n = 0;
    marks.forEach((m, i) => { const part = s.slice(m.index, i + 1 < marks.length ? marks[i + 1].index : s.length); if (/\bh\.ask\(|await mine\(req, w, body\)/.test(part)) { n++; assert.ok(W(fn, { action: m[1], room: 'studio' }), fn + ' ' + m[1]); } }); assert.ok(n >= (fn === 'studio-ai' ? 6 : 2), fn + ': ' + n); }
  for (const [fn, b] of [['studio-ai', { action: 'profile' }], ['studio-ai', { action: 'run' }], ['studio-ai', { action: 'stop' }], ['studio-ai', { action: 'study' }], ['ai-media', { action: 'image' }], ['ai-media', { action: 'models' }], ['knowledge', { action: 'list' }], ['lowi-ai', { action: 'ask' }], ['x', null]]) assert.ok(!W(fn, b), fn + ' ' + (b && b.action));
});
test('phone: one tap: named, sent, waited for, sent again with the same name, and the caller only sees the answer', async () => {
  let n = 0; const p = phone({ server: (b, i) => i === 1 ? json({ waiting: true, ask: b.ask_id, show: ['a'] }, 202) : json({ ok: true, texts: ['x'] }), door: (b) => b.action === 'ask_state' ? { state: ++n < 3 ? 'queued' : 'done', key: String(n), title: 'Your texts', line: { state: 'on', sec: 0 } } : {} }), shown = [];
  const r = await p.call('studio-ai', { action: 'spoken', audio: 'LONGAUDIO' }, { onShow: (s) => shown.push(s) });
  assert.deepStrictEqual(r, { status: 200, body: { ok: true, texts: ['x'] } }); assert.strictEqual(p.sent.length, 2); assert.strictEqual(p.sent[0].b.ask_id, p.sent[1].b.ask_id); assert.match(p.sent[0].b.ask_id, /^[0-9a-f-]{36}$/); assert.strictEqual(p.sent[0].b.ui, 'en');
  assert.deepStrictEqual(flat(shown), [['a']]); assert.strictEqual(p.sent[0].b.audio, 'LONGAUDIO'); assert.strictEqual(p.sent[1].b.audio, '', 'the recording is not sent a second time'); assert.strictEqual(p.H.running(), 0);
  assert.ok(!('lowi.studio.asks.v1' in p.store), 'the name is forgotten once the answer was handed over'); assert.ok(p.said.filter((b) => b.action === 'ask_state').length === 3);
  /* a request that needs no AI passes untouched */
  const q = phone({ server: () => json({ ok: 1 }) }); await q.call('studio-ai', { action: 'profile', link: 'x' }); assert.deepStrictEqual(q.sent[0].b, { action: 'profile', link: 'x' });
});
test('phone: the same tap after the app was closed finds its answer under the same name; the words of the person are not kept on the phone', async () => {
  const store = {}, a = phone({ store, server: () => json({ waiting: true }, 202), door: () => new Promise(() => { }) }); a.call('studio-ai', { action: 'translate', text: 'my secret text' }); assert.ok(await tick(() => a.said.length)); const name = a.sent[0].b.ask_id;
  assert.ok(store['lowi.studio.asks.v1'].includes(name)); assert.ok(!store['lowi.studio.asks.v1'].includes('secret'));
  const b = phone({ store, server: () => json({ ok: true, text: 'T' }) }); assert.strictEqual((await b.call('studio-ai', { action: 'translate', text: 'my secret text' })).body.text, 'T'); assert.strictEqual(b.sent[0].b.ask_id, name);
  await b.call('studio-ai', { action: 'translate', text: 'another text' }); assert.notStrictEqual(b.sent[1].b.ask_id, name);
  /* and an open one is watched again when the Studio opens, said once when it is ready */
  const s2 = { 'lowi.studio.asks.v1': JSON.stringify({ k: { id: ASK, at: Date.now() } }) }; for (const times of [1, 2]) { const c = phone({ store: s2, server: () => json({}), door: (x) => x.action === 'ask_state' ? { state: 'done', title: 'Your texts' } : {} }); c.start(); assert.ok(await tick(() => c.said.some((x) => x.action === 'ask_state'))); await tick(() => false || c.said.length > 2); assert.strictEqual(JSON.parse(s2['lowi.studio.asks.v1']).k.told, 1, 'told, time ' + times); }
});
test('phone: nobody connected: one connect page however many taps, and each tap goes on by itself after it; closed without connecting, each gets a reason and no other AI', async () => {
  let on = false; const p = phone({ server: (b, i) => (on ? json({ ok: true, a: b.action }) : json({ error: 'connect_first' }, 428)), links: () => (on ? 1 : 0) });
  const two = Promise.all([p.call('studio-ai', { action: 'words', link: 'l' }), p.call('studio-ai', { action: 'style', text: 't' })]); assert.ok(await tick(() => p.opens.length)); await new Promise((r) => setTimeout(r, 20)); assert.strictEqual(p.opens.length, 1);
  on = true; p.opens[0].onJoin(); const r = await two; assert.deepStrictEqual(r.map((x) => x.body.a), ['words', 'style']); assert.strictEqual(p.opens.length, 1);
  const q = phone({ server: () => json({ error: 'connect_first' }, 428), page: (h) => setTimeout(h.onClose, 1) }); const z = await q.call('studio-ai', { action: 'words', link: 'l' }); assert.deepStrictEqual(z, { status: 428, body: { error: 'connect_first' } }); assert.strictEqual(q.sent.length, 1);
  /* it opens only right after a tap, and never for a voice the video can do without */
  const n = phone({ tapped: false, server: () => json({ error: 'connect_first' }, 428) }); await n.call('studio-ai', { action: 'words', link: 'l' }); assert.strictEqual(n.opens.length, 0);
  const v = phone({ server: () => json({ error: 'connect_first' }, 428) }); await v.call('knowledge-voice', { action: 'voice', text: 't' }, { quiet: true }); assert.strictEqual(v.opens.length, 0);
});
test('phone: Stop takes the job back and tells the caller; a caller that leaves takes it back too; a lost connection is waited out', async () => {
  const wait = (b) => json({ waiting: true }, 202), door = (b) => b.action === 'ask_state' ? new Promise(() => { }) : { ok: true };
  const p = phone({ server: wait, door }), r = p.call('studio-ai', { action: 'write', run: ASK }); assert.ok(await tick(() => p.H.running() === 1)); assert.strictEqual(p.sent[0].b.ask_id, ASK, 'a run of texts has a name already');
  p.H.drop(ASK); assert.strictEqual(p.H.running(), 0);
  const q = phone({ server: wait, door }), ac = new AbortController(), g = q.call('studio-ai', { action: 'words', link: 'l' }, { signal: ac.signal }).catch((e) => e.name); assert.ok(await tick(() => q.H.running() === 1)); ac.abort(); assert.strictEqual(await g, 'AbortError'); assert.ok(q.said.some((b) => b.action === 'ask_stop' && b.ask === q.sent[0].b.ask_id));
  let i = 0; const l = phone({ server: () => { i++; if (i === 1) return wait(); if (i === 2) throw new TypeError('Load failed'); return json({ ok: true }); }, door: () => ({ state: 'done', key: 'd', line: {} }) }); assert.strictEqual((await l.call('studio-ai', { action: 'words', link: 'l' })).status, 200); assert.strictEqual(i, 3);
  const f = phone({ server: () => json({ error: 'helper_failed', why: 'The video is private.' }, 502) }); assert.strictEqual((await f.call('studio-ai', { action: 'words', link: 'l' })).status, 502); assert.strictEqual(f.H.hushed(), true, 'the line at the bottom has said why'); assert.ok(!f.store['lowi.studio.asks.v1'], 'the next tap is a new try');
  void r;
});

/* ---------- 4. what the person reads while they wait ---------- */
test('the line: taken, working, back in a minute, not looked in yet: each in one plain sentence with the assistant\'s name in EN/DE/ES, and until it really took it the steps are there (31 Dec 2026)', () => {
  /* 30 Dec 2026 (night, DECISIONS.md "small quick lookups ..."): no word any more about when it looks in; "has not picked it up yet" says it for all.
     The fourth (200 seconds of waiting, expected in a minute) therefore offers the steps now; before, it said "in about a minute" and did not. */
  for (const L of ['en', 'de', 'es']) {
    const say = phone({ L, server: () => json({}) }).H._say, l = (state, sec) => ({ state, sec: sec || 0 }), S = [say(null, 0), say({ state: 'queued', waits: 1, line: l('on') }, 0), say({ state: 'working', note: 'n' }, 0), say({ state: 'queued', waits: 200, line: l('soon', 60) }, 0), say({ state: 'queued', waits: 30, line: l('away') }, 0), say({ state: 'queued', waits: 80, line: l('away') }, 0), say({ state: 'queued', waits: 1, line: l('off') }, 0), say({ state: 'queued', waits: 5, line: l('on') }, 0, true)];
    assert.deepStrictEqual(flat(S.map((x) => x.stuck)), /* 31 Dec 2026 (Emmanuel: "it's just lying"): on the line, soon or away: it does not know before the person tells it. Before: [false, false, false, true, false, true, true, false] */ [false, true, false, true, true, true, true, false], L); assert.strictEqual(S[2].sub, 'n');
    for (const x of S.slice(1, 7)) { assert.ok(x.say.includes(C.HELPER.name), L + ': ' + x.say); assert.doesNotMatch(x.say + x.sub, /\{\w+\}|MCP|queue|server|token|API/i); }
    assert.strictEqual(new Set(S.map((x) => x.say)).size, 4); for (const x of S.slice(0, 7)) assert.doesNotMatch(x.say, /\d/);
    /* a promise that was not kept is not repeated: 9 seconds after "in about a minute" ran out it says that nobody came */
    assert.strictEqual(say({ state: 'queued', waits: 200, line: l('soon', 60) }, 69).stuck, true);
  }
});
test('how the assistant stands: on the line, soon, away, off; half a minute late is still soon, later is not', () => {
  const now = '2026-12-30T12:00:00Z', at = (s) => new Date(Date.parse(now) + s * 1000).toISOString();
  assert.deepStrictEqual(C.lineOf({ on: false, until: at(20) }, now), { state: 'off', sec: 0 }); assert.strictEqual(C.lineOf({ on: true, until: at(20) }, now).state, 'on'); assert.strictEqual(C.lineOf({ on: true, until: at(-3) }, now).state, 'on');
  assert.deepStrictEqual(C.lineOf({ on: true, until: at(-20), gap: 60 }, now), { state: 'soon', sec: 40 }); assert.deepStrictEqual(C.lineOf({ on: true, until: at(-80), gap: 60 }, now), { state: 'soon', sec: 5 }); assert.strictEqual(C.lineOf({ on: true, until: at(-95), gap: 60 }, now).state, 'away');
  assert.strictEqual(C.lineOf({ on: true, until: at(-20), gap: 3600 }, now).state, 'away', 'nobody waits an hour on a promise'); assert.strictEqual(C.lineOf({ on: true, until: '1970-01-01T00:00:00Z', gap: null }, now).state, 'away', 'never asked yet'); assert.strictEqual(C.lineOf(null, now).state, 'off');
});

/* ---------- 5. the database ---------- */
test('the SQL: only the server reaches the jobs; one tap is one row; silent jobs come back three times, then end; the members\' extra room on the app\'s AI is gone', () => {
  const q = R('supabase/tx/studio_ai_asks_20261230.sql').replace(/--.*$/gm, '').replace(/\s+/g, ' ');
  for (const t of ['studio_ai_asks', 'studio_ai_line']) { assert.ok(q.includes('alter table public.' + t + ' enable row level security;')); assert.ok(q.includes('revoke all on public.' + t + ' from public, anon, authenticated;')); } assert.doesNotMatch(q, /create policy/);
  const fns = [...q.matchAll(/create or replace function public\.(\w+)\(/g)].map((m) => m[1]); assert.ok(fns.length >= 9);
  for (const f of fns) { assert.match(q, new RegExp('revoke all on function public\\.' + f + '\\([^)]*\\) from public, anon, authenticated;')); assert.match(q, new RegExp('grant execute on function public\\.' + f + '\\([^)]*\\) to service_role;')); assert.match(q, new RegExp('function public\\.' + f + '\\(.*?security definer set search_path = \'\'')); }
  assert.match(q, /unique \(uid, ask, step\)/); assert.match(q, /a\.tries >= 3 then 'failed' else 'queued'/); assert.match(q, /on delete cascade/); assert.match(q, /interval '2 days'/);
  assert.match(q, /studio_connect_links l where l\.uid = p_uid and l\.off_at is null\) then return jsonb_build_object\('error', 'connect'\)/, 'no job without a connected assistant');
  const t = R('supabase/tx/ai_take_members_20261230.sql').replace(/--.*$/gm, ''); assert.doesNotMatch(t, /studio_member|\* 60|60 \*/); assert.match(t, /if total >= p_global_max then return 'global'/); assert.match(t, /revoke execute on function public\.ai_take/);
});
