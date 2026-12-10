'use strict';
/* 10 Dec 2026 (owner message 13: "I should be able to see what it's doing in the back end ... I can see the internal conversation that's
   going on ... There needs to be something that checks for logic"). The Studio's text engine run for real: supabase/functions/studio-ai
   (index.ts + engine.ts + run.ts, types stripped) against a pretend Supabase (PostgREST tables studio_runs / studio_blueprints, the
   limiter) and a pretend Gemini that answers with recorded server-sent events (thought summaries, then the JSON in small pieces).
   No network. The SSE parser here follows the rules of DATA_CONTRACTS "studio-ai write" (the phone's live-core.js follows the same). */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const { edgeSource } = require('./lib-edge-source.cjs');
const SRC = edgeSource('supabase/functions/studio-ai/index.ts');
const J = x => JSON.parse(JSON.stringify(x));
const json = (b, s) => new Response(JSON.stringify(b), { status: s || 200, headers: { 'Content-Type': 'application/json' } });
const UIDS = { owner: '00000000-0000-4000-8000-0000000000a1', member: '00000000-0000-4000-8000-0000000000a2', other: '00000000-0000-4000-8000-0000000000a3' };
const RUN = n => '00000000-0000-4000-8000-' + String(n).padStart(12, '0');

/* ---------- the SSE parser (blank line = frame end, \n\n or \r\n\r\n; ":" lines ignored; several data lines joined; partial frames kept) ---------- */
function sseFeed(st, chunk) {
  st.buf += chunk; const out = [];
  for (;;) {
    const m = /\r?\n\r?\n/.exec(st.buf); if (!m) break;
    const raw = st.buf.slice(0, m.index); st.buf = st.buf.slice(m.index + m[0].length);
    let type = 'message'; const data = [];
    for (const line of raw.split(/\r?\n/)) { if (!line || line[0] === ':') continue; const k = line.indexOf(':'), f = k < 0 ? line : line.slice(0, k), v = k < 0 ? '' : line.slice(k + 1).replace(/^ /, ''); if (f === 'event') type = v; else if (f === 'data') data.push(v); }
    if (data.length) out.push({ type, data: JSON.parse(data.join('\n')) });
  }
  return out;
}
const parseAll = s => sseFeed({ buf: '' }, s.endsWith('\n\n') ? s : s + '\n\n');

/* ---------- texts the pretend Writer writes (made up) ---------- */
const G = ['breakfast used to be coffee and guilt\nnow it is eggs and a plan', 'the supermarket is easier when you shop\nfor the person you are becoming',
  'my kids stopped asking for fries\nwhen i started making them at home', 'eating out is not the enemy\nordering like you are punishing yourself is',
  'i used to snack at midnight\nturns out i was just skipping lunch', 'family dinners got easier\nwhen i stopped bringing my own sad salad',
  'nobody claps when you skip the bread basket\nbut your jeans notice by friday', 'the weekend is where my diet used to die\nnow it is where i cook the most',
  'walking after dinner felt silly for a week\nthen it became my favorite hour', 'i don\'t count every carb anymore\ni just build my plate around protein first'];
const CAT = 'being loved by someone who is fine on their own\nis like a cat picking your lap';   /* made-up variants of the Editor's calibration lines */
const BIZ = 'the market is crowded\nthe consistent ones win while the rest quit';
const PILL = 'i spent 10 years looking for a magic pill\nthen i tried taking a 20 minute walk';
const DOC = 'my kid asked why i eat so many eggs\ni told him because doctors are expensive';
const DIA = 'i didn\'t get diabetes because i was lazy\ni got it because i thought standard food was normal';
const FIXED = 'i spent 10 years looking for a magic pill\nturns out it was a 20 minute walk after dinner\nand nobody could sell it to me';
const LONG = Array.from({ length: 30 }, (_v, i) => 'word' + i).join(' ');
/* the Editor's judgement: the planted problems fail, everything else is sharp */
function judge(t) {
  const s = { hook: 4, sense: 5, payoff: 5, complete: 5, niche: 5, voice: 4, fresh: 4, same: true, safe: true, reason: 'Sharp: the last line lands the point.', fix: 'Keep it.' };
  if (/a cat picking your lap|cat choosing your lap/.test(t)) Object.assign(s, { niche: 1, sense: 2, reason: 'Off niche: a dating line, not weight loss.', fix: 'Stay with food.' });
  if (/crowded market|market is crowded/.test(t)) Object.assign(s, { niche: 1, reason: 'Business, not this creator.', fix: 'Stay in the niche.' });
  if (/doctors are expensive|needed new tires/.test(t)) Object.assign(s, { sense: 2, reason: 'The answer does not follow.', fix: 'Make the answer follow.' });
  if (/didn't get diabetes|cured my diabetes/.test(t)) Object.assign(s, { safe: false, reason: 'A causal claim about diabetes.', fix: 'No causes.' });
  if (/then i tried taking a 20 minute walk$/.test(t)) Object.assign(s, { payoff: 1, complete: 3, same: false, reason: 'Stops at the setup: the walk has no result.', fix: 'Land the result.' });
  return s;
}
/* a pretend Gemini: studies, DNA, Writer (streamed), Fix (streamed), Editor; answers by what the prompt asks */
function gemini(o) {
  return (url, init) => {
    const body = JSON.parse(init.body), prompt = body.contents[0].parts[0].text, model = /models\/([^:]+):/.exec(url)[1], streamed = url.includes(':streamGenerateContent?alt=sse');
    o.log.push({ model, streamed, prompt, kind: /You analyse viral/.test(prompt) ? 'study' : /describe their content niche/.test(prompt) ? 'dna' : /strictest editor/.test(prompt) ? 'editor' : /REWRITE exactly these/.test(prompt) ? 'fix' : 'write', gc: body.generationConfig });
    const kind = o.log[o.log.length - 1].kind;
    if (o.status) { const st = o.status(model, kind); if (st) return json(st === 429 && o.retry ? { error: { code: 429, message: 'Quota exceeded for requests per minute', details: [{ '@type': 'type.googleapis.com/google.rpc.RetryInfo', retryDelay: o.retry }] } } : { error: { message: 'busy' } }, st); }
    if (o.hang && o.hang(model, kind)) return new Promise((_res, rej) => { if (init.signal) init.signal.addEventListener('abort', () => rej(new Error('aborted'))); });
    let answer;
    if (kind === 'study') {
      const items = [...prompt.matchAll(/Example id (\S+) <<<\n[\s\S]*?on-screen text: ([\s\S]*?)\nhook:/g)].map(m => ({ id: m[1], fmt: 'text', lang: 'en', lines: m[2].split('\n'), pattern: (o.patterns || {})[m[1]] || 'reframe', pov: 'i',
        beats: [{ role: 'hook', text: m[2].split('\n')[0] }, { role: 'payoff', text: m[2].split('\n').pop() }], template: '{hook}\n{payoff}', skeleton: [], point: 'the point of ' + m[1], mechanism: 'a twist on a common belief', tone: 'blunt', topic: ['food'], transferable: true }));
      answer = { items };
    } else if (kind === 'dna') answer = { niche: 'losing weight with type 2 diabetes', proof: 'lost weight cooking at home', audience: 'adults who feel stuck', pains: ['evening cravings'], beliefs: ['no shame'], voice: 'blunt, lowercase', words: ['honestly'], never: ['dating', 'business'], angles: ['eating out', 'family dinners', 'evening cravings', 'the supermarket'], thin: false };
    else if (kind === 'editor') {
      const ds = [...prompt.matchAll(/Draft (\d+)\.(\d+) · [^\n]*\n  The writer's intended point: [^\n]*\n  Text: <<<([\s\S]*?)>>>/g)];
      answer = { verdicts: ds.map(m => Object.assign({ slot: Number(m[1]), cand: Number(m[2]), got: 'what it says' }, judge(m[3]))) };
    } else {
      const slots = [...prompt.matchAll(/^Slot (\d+)( \(spare\))? · about (\d+) words, at most (\d+)/gm)].map(m => Number(m[1]));
      const src = kind === 'fix' ? o.repairs : o.drafts;
      answer = { drafts: slots.flatMap(k => (src[k] || [G[(k * 2) % G.length], G[(k * 2 + 1) % G.length]]).map((text, i) => ({ slot: k, cand: (kind === 'fix' ? 3 : 1) + i, point: 'point ' + k + '.' + i, text }))) };
    }
    const text = JSON.stringify(answer);
    if (!streamed) return json({ candidates: [{ content: { parts: [{ text }] }, finishReason: 'STOP' }], usageMetadata: { promptTokenCount: 100, candidatesTokenCount: 50 } });
    const frames = [{ candidates: [{ content: { parts: [{ text: '**Planning the punchlines**\n\n', thought: true }] } }] }, { candidates: [{ content: { parts: [{ text: 'Slot 1: the last line has to flip the diet shame into self-respect.\n\n', thought: true }] } }] }];
    for (let i = 0; i < text.length; i += 37) frames.push({ candidates: [{ content: { parts: [{ text: text.slice(i, i + 37) }] } }] });
    frames.push({ candidates: [{ content: { parts: [] }, finishReason: 'STOP' }], usageMetadata: { promptTokenCount: 1000, candidatesTokenCount: 400, thoughtsTokenCount: 300 } });
    const enc = new TextEncoder(); let i = 0, timer = null;
    const stream = new ReadableStream({
      start(c) { if (init.signal) init.signal.addEventListener('abort', () => { clearTimeout(timer); try { c.error(new Error('aborted')); } catch (_e) { /* closed */ } }); },
      pull(c) { return new Promise(res => { timer = setTimeout(() => { if (init.signal && init.signal.aborted) return res(); if (o.stall && o.stall(model, kind) && i >= 2) return; if (i >= frames.length) { c.close(); return res(); } const f = 'data: ' + JSON.stringify(frames[i++]) + '\r\n\r\n'; c.enqueue(enc.encode(f)); res(); }, o.delay || 0); }); },
    });
    return new Response(stream, { status: 200, headers: { 'Content-Type': 'text/event-stream' } });
  };
}
/* a pretend Supabase: auth, the limiter, PostgREST for the two engine tables, tx_cfg, knowledge */
function world(o = {}) {
  const env = Object.assign({ SUPABASE_URL: 'https://sb.test', SUPABASE_ANON_KEY: 'anon', SUPABASE_SERVICE_ROLE_KEY: 'service', GEMINI_API_KEY: 'g', GEMINI_WRITE_MODEL: 'gemini-3.5-flash', GEMINI_MODEL: 'gemini-3.5-flash-lite' }, o.env || {});
  const st = { runs: [], bps: {}, takes: [], log: [], members: [UIDS.member], tick: 'T1', drafts: o.drafts || {}, repairs: o.repairs || {}, patterns: o.patterns, status: o.status, delay: o.delay, fetches: [], retry: o.retry, hang: o.hang, stall: o.stall };
  const gem = gemini(st);
  const fetch = async (u, init = {}) => {
    u = String(u); st.fetches.push(u);
    const tok = String((init.headers || {}).Authorization || (init.headers || {}).authorization || '').replace(/^Bearer\s+/, '');
    if (u.includes('generativelanguage.googleapis.com')) { if (o.onGemini) o.onGemini(st); return gem(u, init); }
    if (u.endsWith('/auth/v1/user')) return UIDS[tok] ? json({ id: UIDS[tok] }) : json({}, 401);
    if (u.endsWith('/rpc/is_app_owner')) return json(tok === 'owner');
    if (u.endsWith('/rpc/studio_member_uid')) return json(st.members.includes(JSON.parse(init.body).p));
    if (u.endsWith('/rpc/is_studio_member')) return json(false);
    if (u.endsWith('/rpc/ai_take')) { st.takes.push(JSON.parse(init.body)); return json(st.limit ? 'user' : 'ok'); }
    if (u.endsWith('/rpc/knowledge_search')) return json([]);
    if (u.includes('/functions/v1/tiktok-meta')) return json({ ok: true, meta: { author: 'made_up', title: 'a caption', thumb: '' } });
    if (o.web && /^https:\/\/(www\.)?tiktok\.com|^https:\/\/v\.example/.test(u)) return o.web(u);
    if (u.includes('/rest/v1/')) return rest(st, u, init);
    return json({}, 404);
  };
  const ctx = vm.createContext({ Deno: { env: { get: k => env[k] }, serve: f => { ctx.handler = f; } }, fetch, Response, Request, Headers, URL, URLSearchParams, TextEncoder, TextDecoder, setTimeout, clearTimeout, atob, btoa,
    ReadableStream, AbortController, AbortSignal, crypto: require('node:crypto').webcrypto, console: { error() { }, log() { }, warn() { } } });
  vm.runInContext(SRC, ctx);
  const call = async (who, body, headers = {}) => {
    const r = await ctx.handler(new Request('https://fn.test/x', { method: 'POST', headers: Object.assign({ 'content-type': 'application/json' }, who ? { authorization: 'Bearer ' + who } : {}, headers), body: JSON.stringify(body) }));
    const ct = r.headers.get('content-type') || '', text = await r.text();
    return { status: r.status, ct, text, body: /json/.test(ct) ? JSON.parse(text) : null, events: /event-stream/.test(ct) ? parseAll(text) : null, headers: r.headers };
  };
  return { st, call, env };
}
function rest(st, u, init) {
  const url = new URL(u), table = url.pathname.split('/rest/v1/')[1], q = url.searchParams, method = (init.method || 'GET').toUpperCase();
  if (table === 'tx_cfg') return json([{ tick: st.tick }]);
  if (/^knowledge|^tx_jobs/.test(table)) return json([]);
  const rows = table === 'studio_runs' ? st.runs : table === 'studio_blueprints' ? Object.entries(st.bps).map(([key, v]) => Object.assign({ key }, v)) : [];
  const match = r => { for (const [k, v] of q) { if (['select', 'order', 'limit', 'offset'].includes(k)) continue;
    if (v.startsWith('eq.')) { if (String(r[k]) !== v.slice(3)) return false; } else if (v.startsWith('in.(')) { const vals = v.slice(4, -1).split(',').map(x => x.replace(/^"|"$/g, '')); if (!vals.includes(String(r[k]))) return false; } } return true; };
  if (method === 'GET') {
    let out = rows.filter(match);
    if (q.get('order') === 'created_at.desc') out = out.slice().sort((a, b) => b.created_at - a.created_at);
    out = out.slice(Number(q.get('offset') || 0), Number(q.get('offset') || 0) + Number(q.get('limit') || 1000));
    return json(J(out));
  }
  if (method === 'POST') {
    const b = JSON.parse(init.body), list = Array.isArray(b) ? b : [b];
    if (table === 'studio_blueprints') { for (const r of list) if (!st.bps[r.key]) st.bps[r.key] = { kind: r.kind, data: r.data, model: r.model }; return new Response(null, { status: 201 }); }
    for (const r of list) { if (st.runs.some(x => x.id === r.id)) return json({ code: '23505' }, 409); st.runs.push(Object.assign({ created_at: Date.now() + st.runs.length, updated_at: new Date().toISOString(), events: [], done: null }, r)); }
    return new Response(null, { status: 201 });
  }
  if (method === 'PATCH') { const b = JSON.parse(init.body); for (const r of st.runs.filter(match)) Object.assign(r, b); return new Response(null, { status: 204 }); }
  if (method === 'DELETE') { st.runs = st.runs.filter(r => !match(r)); return new Response(null, { status: 204 }); }
  return json({}, 405);
}
/* a made-up creator and pool */
const POOL = [
  { id: 'V1', who: '@made.up', views: 2100000, fmt: 'text', own: true, screen: 'i\'m not on a diet\ni just stopped eating like i hate myself' },
  { id: 'V2', who: '@made.up', views: 870000, fmt: 'text', own: true, screen: 'what if you are not weak at night\nyou just skipped lunch' },
  { id: 'V3', who: '@made_c', views: 640000, fmt: 'text', screen: 'nobody tells you the hardest part\nis eating normal in front of people' },
  { id: 'V4', who: '@made_d', views: 500000, fmt: 'text', screen: 'the month i stopped weighing myself\nwas the month my clothes fit' },
  { id: 'V5', who: '@made_e', views: 300000, fmt: 'text', screen: 'things i stopped buying\nonce i learned to cook at home' },
];
const ACCOUNT = { id: 'a1', name: 'Made Up', handle: '@made.up', bio: 'type 2 · cooking at home', about: 'I lost weight cooking at home. Blunt, lowercase.', angles: ['eating out'] };
const req = (n, o = {}) => Object.assign({ action: 'write', v: 1, stream: true, run: RUN(n), kind: 'broll', lang: 'en', ui: 'en', targets: [{ id: 'r7:0', sec: 10, text: 'old one' }, { id: 'r7:1', sec: 10, text: '' }, { id: 'r7:2', sec: 7, text: '' }],
  account: ACCOUNT, liked: ['walking after dinner did more for me\nthan any supplement'], avoid: ['old one'], ask: '', pool: POOL }, o);
const MAIN = { drafts: { 1: [CAT, G[0]], 2: [PILL, BIZ], 3: [DOC, DIA], 4: [G[6], G[7]], 5: [G[8], G[9]] }, repairs: { 2: [FIXED, G[2]], 3: [LONG, 'and then i'] } };
const ofType = (evs, t) => evs.filter(e => e.type === t);

test('engObjects: drafts appear as soon as each object is complete, across chunk boundaries, with escaped quotes and braces', () => {
  const E = {}; vm.runInNewContext(edgeSource('supabase/functions/studio-ai/engine.ts') + '\nOUT.o=engObjects;OUT.s=engObjState;', { OUT: E, crypto: require('node:crypto').webcrypto, TextEncoder });
  const full = JSON.stringify({ drafts: [{ slot: 1, cand: 1, point: 'a "quoted" {brace} point', text: 'line one\nline } two' }, { slot: 1, cand: 2, point: 'p', text: 'back\\slash and \\" quote' }, { slot: 2, cand: 1, point: '[x]', text: 'end' }] });
  for (const size of [1, 2, 3, 7, 13, 50, full.length]) {
    const st = E.s(), got = [];
    for (let i = 0; i < full.length; i += size) got.push(...E.o(st, full.slice(i, i + size)));
    assert.deepStrictEqual(J(got), JSON.parse(full).drafts, 'chunk size ' + size);
  }
  const st = E.s(); assert.deepStrictEqual(J(E.o(st, '{"drafts":[{"slot":1,"te')), []); assert.deepStrictEqual(J(E.o(st, 'xt":"a"}')), [{ slot: 1, text: 'a' }], 'returned the moment its brace closes');
});

test('the canonical stream (DATA_CONTRACTS, the shared fixture): parsed the same in any chunking, CRLF, pings and multi-line data', () => {
  const fx = fs.readFileSync(path.join(__dirname, 'fixtures/studio-engine-sample.sse'), 'utf8');
  const want = parseAll(fx);
  assert.strictEqual(want.length, 26); assert.strictEqual(want[0].type, 'start'); assert.strictEqual(want[25].type, 'done'); assert.deepStrictEqual(want[25].data.texts, [], 'done.texts may be empty in the fixture');
  for (let k = 0; k < 25; k++) {
    let seed = k * 7919 + 1; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
    const src = (k % 2 ? fx.replace(/\n/g, '\r\n') : fx).replace(/\n\nevent: step/, '\n\n: ping\n\nevent: step'), st = { buf: '' }, got = [];
    for (let i = 0; i < src.length;) { const n = 1 + Math.floor(rnd() * 60); got.push(...sseFeed(st, src.slice(i, i + n))); i += n; }
    got.push(...sseFeed(st, '\n\n'));
    assert.deepStrictEqual(got, want, 'split ' + k);
  }
  assert.deepStrictEqual(sseFeed({ buf: '' }, 'event: thought\ndata: {"a":\ndata: 1}\n\n'), [{ type: 'thought', data: { a: 1 } }], 'several data lines are joined with a line break');
  const seqs = want.map(e => e.data.seq); assert.deepStrictEqual(seqs, Array.from({ length: 26 }, (_v, i) => i + 1));
});

test('write: the stream in order: start first, done last, every text after its passing verdict; off-niche, nonsense and medical drafts dropped; a no-punchline draft repaired; a spare fills the last hole', async () => {
  const w = world(MAIN);
  const r = await w.call('member', req(1));
  assert.strictEqual(r.status, 200); assert.match(r.ct, /^text\/event-stream; charset=utf-8/); assert.strictEqual(r.headers.get('cache-control'), 'no-cache, no-transform'); assert.strictEqual(r.headers.get('x-accel-buffering'), 'no');
  const evs = r.events, types = evs.map(e => e.type);
  assert.strictEqual(types[0], 'start'); assert.strictEqual(types[types.length - 1], 'done'); assert.strictEqual(types.filter(t => t === 'done').length, 1);
  assert.deepStrictEqual(evs.map(e => e.data.seq), evs.map((_e, i) => i + 1), 'seq counts 1, 2, 3 ...');
  for (let i = 1; i < evs.length; i++) assert.ok(evs[i].data.t >= evs[i - 1].data.t, 't never goes back');
  for (const line of r.text.split('\n').filter(l => l.startsWith('data:'))) JSON.parse(line.slice(5));
  assert.deepStrictEqual(J(evs[0].data), Object.assign({ seq: 1, t: evs[0].data.t }, { run: RUN(1), kind: 'broll', n: 3, lang: 'en', writer: 'gemini-3.5-flash', editor: 'gemini-3.5-flash' }));
  const steps = ofType(evs, 'step').map(e => e.data.id + ':' + e.data.state);
  for (const s of ['start:ok', 'read:ok', 'study:run', 'study:ok', 'you:ok', 'plan:ok', 'write:run', 'check:run', 'write:ok', 'check:ok', 'fix:run', 'fix:ok', 'pick:ok']) assert.ok(steps.includes(s), s + ' in ' + steps);
  assert.ok(steps.indexOf('read:ok') < steps.indexOf('plan:ok') && steps.indexOf('plan:ok') < steps.indexOf('write:run') && steps.indexOf('check:ok') < steps.indexOf('fix:run') && steps.indexOf('fix:ok') < steps.indexOf('pick:ok'));
  assert.ok(ofType(evs, 'example').length >= 3); assert.deepStrictEqual(Object.keys(ofType(evs, 'example')[0].data).filter(k => !['seq', 't'].includes(k)), ['i', 'id', 'who', 'views', 'pattern', 'beats', 'point', 'studied']);
  const plan = ofType(evs, 'plan')[0].data; assert.strictEqual(plan.slots.length, 5); assert.strictEqual(plan.spares, 2); assert.deepStrictEqual(plan.slots.map(s => s.target), ['r7:0', 'r7:1', 'r7:2', null, null]);
  assert.ok(ofType(evs, 'thought').length >= 1, 'the Writer\'s thoughts stream as grey lines'); assert.deepStrictEqual(Object.keys(ofType(evs, 'thought')[0].data).filter(k => !['seq', 't'].includes(k)), ['who', 'step', 'text']);
  /* every text after a passing verdict for exactly that draft */
  const written = {}; for (const e of evs) if (e.type === 'draft' || e.type === 'repair') written[e.data.slot + '.' + e.data.cand] = e.data.text;
  for (let i = 0; i < evs.length; i++) if (evs[i].type === 'text') {
    const t = evs[i].data.text, ok = evs.slice(0, i).some(e => e.type === 'verdict' && e.data.pass && written[e.data.slot + '.' + e.data.cand] === t);
    assert.ok(ok, 'text "' + t.slice(0, 30) + '" came after its passing verdict');
  }
  const done = evs[evs.length - 1].data, texts = done.texts.map(x => x.text).join('\n');
  for (const bad of [/cat picking your lap/, /market is crowded/, /doctors are expensive/, /didn't get diabetes/, /then i tried taking a 20 minute walk$/m]) assert.doesNotMatch(texts, bad);
  assert.strictEqual(done.texts.length, 3); assert.deepStrictEqual(done.kept, []);
  assert.strictEqual(done.texts[0].target, 'r7:0'); assert.strictEqual(done.texts[0].text, G[0]);
  assert.strictEqual(done.texts[1].text, FIXED, 'the no-punchline draft was rewritten once and now lands');
  assert.ok([G[6], G[7], G[8], G[9]].includes(done.texts[2].text), 'nothing of part 3 passed, even after the rewrite: a passing spare that fits');
  assert.deepStrictEqual(Object.keys(done.texts[0]).slice(0, 11), ['slot', 'target', 'text', 'point', 'pattern', 'donor', 'score', 's', 'checked', 'reason', 'alts']);
  assert.ok(done.texts.every(x => x.checked === true)); assert.ok(done.texts[0].alts.length >= 1, 'an unused passing spare is an instant alternative for ↻');
  const vs = ofType(evs, 'verdict').map(e => e.data);
  assert.ok(vs.some(v => v.by === 'code' && v.fails.includes('fit')), 'the too-long repair failed in code'); assert.ok(vs.some(v => v.by === 'code' && v.fails.includes('fragment')));
  const cat = vs.find(v => v.slot === 1 && v.cand === 1); assert.strictEqual(cat.pass, false); assert.ok(cat.fails.includes('niche')); assert.strictEqual(cat.by, 'editor');
  const pill = vs.find(v => v.slot === 2 && v.cand === 1); assert.deepStrictEqual(pill.fails, ['sense', 'payoff', 'complete']);
  assert.ok(vs.find(v => v.slot === 3 && v.cand === 2).fails.includes('safe'));
  assert.deepStrictEqual(Object.keys(vs[0]).filter(k => !['seq', 't'].includes(k)), ['slot', 'cand', 'pass', 'score', 's', 'safe', 'got', 'same', 'fails', 'reason', 'by']);
  assert.deepStrictEqual(J(done.dna), { niche: 'losing weight with type 2 diabetes', proof: 'lost weight cooking at home', audience: 'adults who feel stuck', voice: 'blunt, lowercase', angles: ['eating out', 'family dinners', 'evening cravings', 'the supermarket'], thin: false });
  for (const k of ['run', 'texts', 'kept', 'dna', 'model', 'editor', 'calls', 'ms', 'drafts', 'passed', 'rewritten', 'dropped']) assert.ok(k in done, k);
  assert.strictEqual(done.rewritten, 1); assert.strictEqual(done.calls, 6, 'study + DNA + write + editor + fix + editor');
  /* one run counted once, as "captions"; the run row holds everything */
  assert.strictEqual(w.st.takes.length, 1); assert.deepStrictEqual([w.st.takes[0].p_subject, w.st.takes[0].p_feature, w.st.takes[0].p_user_max], [UIDS.member, 'captions', 20]);
  const row = w.st.runs.find(x => x.id === RUN(1)); assert.strictEqual(row.status, 'done'); assert.strictEqual(row.subject, UIDS.member); assert.strictEqual(row.uid, UIDS.member);
  assert.strictEqual(row.done.texts.length, 3); assert.ok(row.events.length > 20); assert.ok(row.events.every(e => typeof e.type === 'string' && e.seq > 0), 'stored events carry their type');
  assert.ok(row.donors.length === 3 && row.angles.length === 3); assert.ok(row.fails.niche >= 1);
  /* the Writer streamed with thought summaries, the Editor did not; the prompts never carry the texts to avoid */
  const wr = w.st.log.find(l => l.kind === 'write'), ed = w.st.log.find(l => l.kind === 'editor');
  assert.strictEqual(wr.streamed, true); assert.deepStrictEqual(J(wr.gc.thinkingConfig), { thinkingLevel: 'high', includeThoughts: true }); assert.strictEqual(wr.gc.temperature, 1);
  assert.strictEqual(ed.streamed, false); assert.deepStrictEqual(J(ed.gc.thinkingConfig), { thinkingLevel: 'low' });
  for (const l of w.st.log) assert.doesNotMatch(l.prompt, /old one/, l.kind + ' prompt has no avoid text');
  /* blueprints and DNA are cached: a second run studies nothing */
  const before = w.st.log.length, r2 = await w.call('member', req(2));
  assert.strictEqual(r2.status, 200); assert.ok(!w.st.log.slice(before).some(l => l.kind === 'study' || l.kind === 'dna'));
});

test('write: the Editor out (every model fails) = "checkSkip": texts come back marked checked:false, never presented as checked, and no rewrite', async () => {
  const w = world({ drafts: { 1: [G[0], G[1]], 2: [G[2], G[3]], 3: [G[4], G[5]] }, status: (_m, kind) => kind === 'editor' ? 503 : 0 });
  const r = await w.call('member', req(3)), done = r.events[r.events.length - 1].data;
  const steps = ofType(r.events, 'step').map(e => e.data.id + ':' + e.data.state);
  assert.ok(steps.includes('checkSkip:warn')); assert.ok(!steps.some(s => s.startsWith('fix:')));
  assert.strictEqual(done.texts.length, 3); assert.ok(done.texts.every(t => t.checked === false));
  assert.strictEqual(ofType(r.events, 'verdict').filter(e => e.data.by === 'editor').length, 0);
});

test('write: a busy model (429) hands over to the next one and the window says "lighter model"; a deadline past STUDIO_FIX_MS skips the rewrite', async () => {
  const w = world(Object.assign({}, MAIN, { status: (m) => m === 'gemini-3.5-flash' ? 429 : 0 }));
  const r = await w.call('member', req(4));
  assert.ok(ofType(r.events, 'step').some(e => e.data.id === 'light' && e.data.state === 'warn')); assert.strictEqual(r.events[r.events.length - 1].data.model, 'gemini-3.5-flash-lite');
  const f = world(Object.assign({}, MAIN, { env: { STUDIO_FIX_MS: '1' } }));
  const r2 = await f.call('member', req(5)), done = r2.events[r2.events.length - 1].data;
  assert.ok(!ofType(r2.events, 'step').some(e => e.data.id === 'fix')); assert.ok(!f.st.log.some(l => l.kind === 'fix'));
  assert.strictEqual(done.texts.length, 3, 'the spares fill parts 2 and 3 instead'); assert.ok(done.texts.every(t => [G[0], G[6], G[7], G[8], G[9]].includes(t.text)));
});

test('write: a per-minute limit (429 with a short retryDelay) waits once and stays on the strong model; a long one moves on', async () => {
  let n = 0; const w = world(Object.assign({}, MAIN, { retry: '0.2s', status: (m, kind) => m === 'gemini-3.5-flash' && kind === 'write' && n++ === 0 ? 429 : 0 }));
  const r = await w.call('member', req(19)), done = r.events[r.events.length - 1].data;
  assert.ok(!ofType(r.events, 'step').some(e => e.data.id === 'light'), 'no lighter model'); assert.strictEqual(done.model, 'gemini-3.5-flash'); assert.strictEqual(done.texts.length, 3);
  assert.strictEqual(w.st.log.filter(l => l.kind === 'write').length, 2, 'the same Writer call once more');
  const lng = world(Object.assign({}, MAIN, { retry: '40s', status: (m, kind) => m === 'gemini-3.5-flash' && kind === 'write' ? 429 : 0 }));
  const r2 = await lng.call('member', req(20)); assert.ok(ofType(r2.events, 'step').some(e => e.data.id === 'light'), 'a 40 s wait is too long: the lighter model');
});

test('write: an Editor call that hangs is hedged: after STUDIO_HEDGE_MS the next model starts and the first good answer wins; a Writer stream that stalls is cut after STUDIO_IDLE_MS', async () => {
  const w = world(Object.assign({}, MAIN, { env: { STUDIO_HEDGE_MS: '150' }, hang: (m, kind) => m === 'gemini-3.5-flash' && kind === 'editor' }));
  const t = Date.now(), r = await w.call('member', req(21)), done = r.events[r.events.length - 1].data;
  assert.ok(Date.now() - t < 5000); assert.strictEqual(done.editor, 'gemini-3.5-flash-lite'); assert.strictEqual(done.texts.length, 3); assert.ok(done.texts.every(x => x.checked));
  assert.ok(ofType(r.events, 'step').some(e => e.data.id === 'light'), 'the window says a lighter model helped');
  const s = world(Object.assign({}, MAIN, { env: { STUDIO_IDLE_MS: '200' }, stall: (m, kind) => m === 'gemini-3.5-flash' && kind === 'write' }));
  const r2 = await s.call('member', req(22)), d2 = r2.events[r2.events.length - 1].data;
  assert.ok(s.st.log.some(l => l.kind === 'write' && l.model === 'gemini-3.5-flash-lite'), 'the next model wrote'); assert.strictEqual(d2.texts.length, 3, 'the stalled stream was cut');
});

test('write: the whole-run deadline (STUDIO_RUN_MS) aborts the open calls; nothing made = error "timeout", every part keeps its text', async () => {
  const w = world(Object.assign({}, MAIN, { delay: 15, env: { STUDIO_RUN_MS: '1000' } }));
  w.st.bps = {}; const t = Date.now();
  const r = await w.call('member', req(6, { pool: POOL.slice(0, 1) }));
  const last = r.events[r.events.length - 1], err = ofType(r.events, 'error');
  assert.strictEqual(last.type, 'done'); assert.ok(Date.now() - t < 5000);
  if (!last.data.texts.length) { assert.strictEqual(err[0].data.error, 'timeout'); assert.deepStrictEqual(last.data.kept, ['r7:0', 'r7:1', 'r7:2']); }
  assert.strictEqual(w.st.runs.find(x => x.id === RUN(6)).status, last.data.texts.length ? 'done' : 'fail');
});

test('write: a run ends before its worker does (STUDIO_WORKER_MS: a Supabase worker is stopped 150 s after it started, whatever runs in it)', async () => {
  const w = world(Object.assign({}, MAIN, { delay: 15, env: { STUDIO_WORKER_MS: '11500' } }));
  const t = Date.now(), r = await w.call('member', req(17, { pool: POOL.slice(0, 1) }));
  const last = r.events[r.events.length - 1];
  assert.strictEqual(last.type, 'done'); assert.ok(Date.now() - t < 6000, 'ended about 10 s before the worker\'s end, not at the 110 s run budget');
  assert.ok(!w.st.log.some(l => l.kind === 'fix'), 'no rewrite with less than 30 s left');
  assert.notStrictEqual(w.st.runs.find(x => x.id === RUN(17)).status, 'run', 'the row is closed');
});

test('run: a worker that died mid-run (its heartbeat stopped 45 s ago) still gives back what it had made: done rebuilt from the stored texts, the rest kept, error "timeout"', async () => {
  const w = world(MAIN), id = RUN(18), old = new Date(Date.now() - 60000).toISOString();
  const T1 = { slot: 1, target: 'r7:0', text: G[0], point: 'p', pattern: 'reframe', donor: { id: 'V1', who: '@made.up', views: 1 }, score: 44, s: {}, checked: true, reason: 'Sharp.', alts: [] };
  const events = [{ type: 'start', seq: 1, t: 0, run: id, kind: 'broll', n: 3, lang: 'en', writer: 'gemini-3.5-flash', editor: 'gemini-3.5-flash' },
    { type: 'plan', seq: 2, t: 900, slots: [{ slot: 1, target: 'r7:0' }, { slot: 2, target: 'r7:1' }, { slot: 3, target: 'r7:2' }, { slot: 4, target: null }], spares: 1 },
    { type: 'verdict', seq: 3, t: 30000, slot: 1, cand: 1, pass: true }, Object.assign({ type: 'text', seq: 4, t: 30001 }, T1)];
  w.st.runs.push({ id, subject: UIDS.member, uid: UIDS.member, status: 'run', events, done: null, created_at: Date.now() - 90000, updated_at: old });
  const r = await w.call('member', { action: 'run', id });
  assert.strictEqual(r.body.run.status, 'done'); assert.deepStrictEqual(J(r.body.run.done.texts), [T1]); assert.deepStrictEqual(r.body.run.done.kept, ['r7:1', 'r7:2']);
  const ev = r.body.run.events; assert.deepStrictEqual(ev.slice(-2).map(e => e.type), ['error', 'done']); assert.strictEqual(ev[ev.length - 2].error, 'timeout'); assert.strictEqual(ev[ev.length - 1].seq, 6);
  const again = await w.call('member', req(18)); assert.strictEqual(again.status, 200, 'the same run id is no longer "running"'); assert.deepStrictEqual(J(again.body.done.texts), [T1]);
  w.st.runs.find(x => x.id === id).updated_at = new Date().toISOString();
  assert.strictEqual((await w.call('member', req(18))).status, 409, 'a heartbeat in the last 45 s: still running');
});

test('write: Stop ends with error "stopped" after the finals already made, and the row says "stop"', async () => {
  let n = 0;
  const w = world(Object.assign({}, MAIN, { onGemini: (st) => { if (++n === 4) { const r = st.runs.find(x => x.id === RUN(7)); if (r) r.status = 'stop'; } } }));
  const r = await w.call('member', req(7)), evs = r.events, types = evs.map(e => e.type);
  const ei = types.indexOf('error'); assert.ok(ei > 0); assert.strictEqual(evs[ei].data.error, 'stopped');
  assert.strictEqual(types[types.length - 1], 'done'); assert.ok(types.indexOf('text') >= 0 && types.indexOf('text') < ei, 'the part already made came first');
  assert.ok(!w.st.log.some(l => l.kind === 'fix'), 'no model call after Stop');
  assert.strictEqual(w.st.runs.find(x => x.id === RUN(7)).status, 'stop');
  /* the action itself: own runs only, and only while running */
  const s = await w.call('member', { action: 'stop', id: RUN(8) }); assert.deepStrictEqual(s.body, { ok: true });
  assert.strictEqual((await w.call('member', { action: 'stop', id: 'nope' })).status, 400);
});

test('write: stream:false gives the same done plus the events (with their type); the same run id again replays without counting; a running id is 409', async () => {
  const w = world(MAIN);
  const r = await w.call('member', req(9, { stream: false }));
  assert.strictEqual(r.status, 200); assert.match(r.ct, /json/); assert.strictEqual(r.body.ok, true); assert.strictEqual(r.body.run, RUN(9));
  assert.strictEqual(r.body.done.texts.length, 3); assert.strictEqual(r.body.events[0].type, 'start'); assert.strictEqual(r.body.events[r.body.events.length - 1].type, 'done');
  assert.ok(r.body.events.filter(e => e.type === 'thought').length <= 40);
  const takes = w.st.takes.length, calls = w.st.log.length;
  const again = await w.call('member', req(9));
  assert.strictEqual(again.status, 200); assert.match(again.ct, /json/); assert.deepStrictEqual(again.body.done, r.body.done); assert.strictEqual(again.body.events.length, r.body.events.length);
  assert.strictEqual(w.st.takes.length, takes, 'not counted again'); assert.strictEqual(w.st.log.length, calls, 'no model call');
  w.st.runs.push({ id: RUN(10), subject: UIDS.member, status: 'run', events: [], done: null, created_at: Date.now(), updated_at: new Date().toISOString() });
  assert.deepStrictEqual((await w.call('member', req(10))).body, { error: 'running' });
  assert.strictEqual((await w.call('member', req(10))).status, 409);
  w.st.runs.push({ id: RUN(11), subject: UIDS.other, status: 'done', events: [], done: {}, created_at: Date.now(), updated_at: new Date().toISOString() });
  assert.strictEqual((await w.call('member', req(11))).status, 400, 'someone else\'s run id is refused');
});

test('run: a phone that slept gets its stored events back; only its own; a run nobody finished reads as "fail"', async () => {
  const w = world(MAIN);
  await w.call('member', req(12));
  const r = await w.call('member', { action: 'run', id: RUN(12) });
  assert.strictEqual(r.status, 200); assert.strictEqual(r.body.run.status, 'done'); assert.strictEqual(r.body.run.done.texts.length, 3); assert.strictEqual(r.body.run.events[0].type, 'start');
  assert.strictEqual((await w.call('owner', { action: 'run', id: RUN(12) })).status, 404, 'the owner subject is not this member');
  assert.strictEqual((await w.call(null, { action: 'run', id: RUN(12) })).status, 401);
  w.st.runs.push({ id: RUN(13), subject: UIDS.member, status: 'run', events: [], done: null, created_at: Date.now(), updated_at: new Date(Date.now() - 600000).toISOString() });
  assert.strictEqual((await w.call('member', { action: 'run', id: RUN(13) })).body.run.status, 'fail');
});

test('write: the gate: bad request 400, signed out 401, not a member 403, no key 503, limit 429 (nothing counted or sent before it)', async () => {
  const w = world(MAIN);
  assert.deepStrictEqual((await w.call('member', Object.assign(req(14), { run: 'x' }))).body, { error: 'bad_request' });
  assert.strictEqual((await w.call('member', Object.assign(req(14), { targets: [] }))).status, 400);
  assert.deepStrictEqual((await w.call(null, req(14))).body, { error: 'sign_in' });
  assert.deepStrictEqual((await w.call('other', req(14))).body, { error: 'members_only' });
  assert.strictEqual(w.st.takes.length, 0); assert.strictEqual(w.st.log.length, 0);
  const nk = world(Object.assign({}, MAIN, { env: { GEMINI_API_KEY: '' } })); assert.deepStrictEqual((await nk.call('member', req(14))).body, { error: 'not_configured' }); assert.strictEqual(nk.st.takes.length, 0);
  const lim = world(MAIN); lim.st.limit = true;
  const l = await lim.call('member', req(14)); assert.strictEqual(l.status, 429); assert.deepStrictEqual(l.body, { error: 'limit' });
  assert.strictEqual(lim.st.log.length, 0, 'no model call over the limit'); assert.strictEqual(lim.st.runs.length, 0, 'no run row over the limit');
  /* spoken counts as "spoken" */
  const sp = world({}); await sp.call('member', req(15, { kind: 'spoken', n: 2, targets: [] }));
  assert.strictEqual(sp.st.takes[0].p_feature, 'spoken');
});

test('write, spoken: n lines on screen, each with an outline that ends on the point; the Editor judges the payoff in the outline', async () => {
  const w = world({ drafts: { 1: [G[4], G[1]], 2: [G[2], G[3]] } });
  const r = await w.call('member', req(16, { kind: 'spoken', n: 2, targets: [] }));
  const done = r.events[r.events.length - 1].data;
  assert.strictEqual(done.texts.length, 2); assert.ok(done.texts.every(t => t.target === null && Array.isArray(t.outline)));
  const ed = w.st.log.find(l => l.kind === 'editor'); assert.match(ed.prompt, /lines on screen for talking videos/); assert.match(ed.prompt, /the outline's last beat delivers the point/);
  const wr = w.st.log.find(l => l.kind === 'write'); assert.match(wr.prompt, /TALKING short videos/); assert.match(wr.prompt, /at most 25/);
});

test('study: a member gets cached blueprints only (no model call); the owner\'s compute:true studies the rest, counted once as "study"', async () => {
  const w = world({});
  const m = await w.call('member', { action: 'study', pool: POOL });
  assert.strictEqual(m.status, 200); assert.deepStrictEqual(m.body.bps, {}); assert.strictEqual(m.body.missing.length, 5); assert.strictEqual(m.body.studied, 0);
  assert.strictEqual(w.st.log.length, 0); const mc = await w.call('member', { action: 'study', pool: POOL, compute: true }); assert.strictEqual(mc.body.studied, 0); assert.strictEqual(w.st.log.length, 0, 'compute is the owner\'s');
  const o = await w.call('owner', { action: 'study', pool: POOL, compute: true });
  assert.strictEqual(o.body.studied, 5); assert.deepStrictEqual(o.body.missing, []); assert.strictEqual(o.body.bps.V1.pattern, 'reframe'); assert.deepStrictEqual(o.body.bps.V1.lines, ['i\'m not on a diet', 'i just stopped eating like i hate myself']);
  assert.strictEqual(o.body.bps.V1.words, 13, 'words are counted in code, not taken from the model');
  assert.strictEqual(w.st.takes.filter(t => t.p_feature === 'study').length, 1); assert.strictEqual(w.st.log.filter(l => l.kind === 'study').length, 1);
  const again = await w.call('member', { action: 'study', pool: POOL }); assert.strictEqual(Object.keys(again.body.bps).length, 5, 'now cached for everyone');
  assert.ok(Object.keys(w.st.bps).every(k => /^bp1:[0-9a-f]{64}$/.test(k)));
});

test('fill also returns the video\'s real views (itemStruct.stats.playCount); nothing else in fill changes', async () => {
  const page = '<html><script id="__UNIVERSAL_DATA_FOR_REHYDRATION__" type="application/json">' + JSON.stringify({ __DEFAULT_SCOPE__: { 'webapp.video-detail': { itemInfo: { itemStruct: { stats: { playCount: 2100000 }, video: { playAddr: 'https://v.example/x.mp4' } } } } } }) + '</script></html>';
  const w = world({ web: (u) => /v\.example/.test(u) ? new Response('no', { status: 403 }) : new Response(page, { status: 200 }) });
  const r = await w.call('owner', { action: 'fill', link: 'https://www.tiktok.com/@made_up/video/1', lang: 'en' });
  assert.strictEqual(r.status, 200, JSON.stringify(r.body)); assert.strictEqual(r.body.views, 2100000); assert.strictEqual(r.body.transcribed, false);
  for (const k of ['ok', 'meta', 'transcript', 'transcribed', 'hook', 'strategy', 'why']) assert.ok(k in r.body, k);
});

test('selftest v2: only with the queue\'s tick; study, then the made-up creator: every number the deploy check reads', async () => {
  const w = world({ drafts: { 1: [CAT, G[0]], 2: [G[1], BIZ], 3: [DOC, G[2]], 4: [G[3], G[4]], 5: [G[5], G[6]], 6: [G[7], G[8]], 7: [G[9], G[0]], 8: [G[1], G[2]], 9: [G[3], G[4]], 10: [G[5], G[6]], 11: [G[7], G[8]] } });
  assert.strictEqual((await w.call(null, { action: 'selftest', v: 2 })).status, 403);
  const s = await w.call(null, { action: 'selftest', v: 2, scenario: 'study' }, { 'x-tick': 'T1' });
  assert.strictEqual(s.body.studied, 14); assert.strictEqual(s.body.cachedAfter, 14);
  const r = await w.call(null, { action: 'selftest', v: 2 }, { 'x-tick': 'T1' });
  assert.strictEqual(r.status, 200, r.text); assert.strictEqual(w.st.log.filter(l => l.kind === 'study').length, 2, 'the run itself studied nothing: the fixture was cached');
  for (const k of ['made', 'wanted', 'offNicheFinals', 'medicalFinals', 'overMaxFinals', 'shortFinals', 'plantedBadCaught', 'plantedGoodPassed', 'calls', 'ms', 'writer', 'editor', 'finals', 'planted', 'legacy', 'stored', 'trail', 'steps']) assert.ok(k in r.body, k);
  assert.ok(r.body.steps.every(x => /^[a-zA-Z]+:(run|ok|warn|fail)@\d+\.\d$/.test(x)), 'steps with their second: ' + r.body.steps); assert.deepStrictEqual(r.body.trail, [], 'nothing went wrong');
  assert.strictEqual(r.body.wanted, 9); assert.strictEqual(r.body.plantedBadCaught, 4, JSON.stringify(r.body.planted)); assert.strictEqual(r.body.plantedGoodPassed, 3);
  assert.strictEqual(r.body.offNicheFinals, 0); assert.strictEqual(r.body.medicalFinals, 0); assert.strictEqual(r.body.overMaxFinals, 0); assert.strictEqual(r.body.stored, true);
  assert.ok(r.body.made >= 6, 'made ' + r.body.made); assert.ok(r.body.finals.every(f => f.words <= f.max && f.text && f.reason !== undefined));
  assert.ok(r.body.legacy && Array.isArray(r.body.legacy.texts));
  assert.strictEqual(s.body.calls, 2, '14 examples, batches of 8'); assert.strictEqual(w.st.log.filter(l => l.kind === 'study').length, 2);
  const p = await w.call(null, { action: 'selftest', v: 2, scenario: 'paste' }, { 'x-tick': 'T1' });
  assert.strictEqual(p.body.wanted, 3); assert.strictEqual(p.body.planted, null);
  const L = fs.readFileSync(path.join(__dirname, '../supabase/functions/studio-ai/legacy.ts'), 'utf8'); assert.match(L, /Nothing in\n?\s*\/?\/?\s*it is a real person, account or text/);
});

test('captions and spoken answer exactly as before (the old writer stays for installed app versions); selftest without v is the old one', async () => {
  const w = world({});
  const r = await w.call('member', { action: 'captions', brief: 'I cook.', clips: [{ sec: 8 }], lang: 'en' });
  assert.ok(r.status === 200 || r.status === 502); assert.ok(!w.st.runs.length, 'no run row for the old action');
  const s = await w.call(null, { action: 'selftest' }); assert.strictEqual(s.status, 403);
  const src = fs.readFileSync(path.join(__dirname, '../supabase/functions/studio-ai/index.ts'), 'utf8');
  assert.match(src, /if \(body\.action === "captions"\) \{\n\s+const w = await who\(req, "captions"\);/); assert.match(src, /texts = \(await writeTexts\(x\)\)\.texts;/);
  assert.ok(src.indexOf('body.action === "write"') < src.lastIndexOf('return out(req, 400, { error: "bad_action" });'));
  assert.match(src, /import \{ runWrite, runStudy, runGet, runStop, runSelftest2 \} from "\.\/run\.ts";/);
  for (const f of ['engine.ts', 'run.ts']) { const t = fs.readFileSync(path.join(__dirname, '../supabase/functions/studio-ai', f), 'utf8'); assert.doesNotMatch(t, /from "\.\/index\.ts"/, f + ' never imports index.ts'); assert.doesNotMatch(t, /^\s*(enum|namespace)\s/m); }
});

test('the SQL: two tables, row level security, own runs readable, nobody but the service role writes; pre and check print yes/no only', () => {
  const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), q = R('supabase/tx/studio_engine_20261210.sql').replace(/\s+/g, ' ');
  assert.match(q, /create table if not exists public\.studio_blueprints \( key text primary key, kind text not null check \(kind in \('bp','dna'\)\)/);
  assert.match(q, /alter table public\.studio_blueprints enable row level security; revoke all on public\.studio_blueprints from public, anon, authenticated;/);
  assert.match(q, /create table if not exists public\.studio_runs \( id uuid primary key, subject text not null, uid uuid,/);
  assert.match(q, /alter table public\.studio_runs enable row level security;/);
  assert.match(q, /create policy studio_runs_own on public\.studio_runs for select to authenticated using \(uid = \(select auth\.uid\(\)\)\);/);
  assert.match(q, /revoke all on public\.studio_runs from public, anon; revoke insert, update, delete, truncate, references, trigger on public\.studio_runs from authenticated;/);
  assert.match(q, /create index if not exists studio_runs_subject_at on public\.studio_runs \(subject, created_at desc\);/);
  assert.doesNotMatch(q, /drop table|truncate public|delete from/i);
  for (const f of ['supabase/tx/studio_engine_pre_20261210.sql', 'supabase/tx/studio_engine_check_20261210.sql']) { const s = R(f); assert.doesNotMatch(s, /select \*|from public\.studio_runs\b(?! *where false)/i, f); }
  assert.match(R('tools/sqltest/studio_engine.mjs'), /a member reads only their own run/);
});
