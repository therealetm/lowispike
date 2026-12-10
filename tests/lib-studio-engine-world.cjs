'use strict';
/* 10 Dec 2026 (owner message 13; integration of studio-engine and studio-ui): the pretend world of the Studio's text engine, moved
   word for word out of tests/studio-engine-stream.test.cjs so tests/studio-contract.test.cjs can run the phone's live.js against the
   real server code. supabase/functions/studio-ai (index.ts + engine.ts + run.ts, types stripped) against a pretend Supabase (PostgREST
   tables studio_runs / studio_blueprints, the limiter) and a pretend Gemini that answers with recorded server-sent events. No network. */
const fs = require('fs'), path = require('path'), vm = require('vm');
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
  /* 10 Dec 2026: the self-test's held-out planted texts (legacy.ts PLANTED) */
  if (/snacks that are made for dieting/.test(t)) Object.assign(s, { payoff: 1, reason: 'The second line says the first again.', fix: 'Reveal something.' });
  if (/vegetables that show up every day win|charging your phone in the rain/.test(t)) Object.assign(s, { sense: 2, reason: 'The frame does not fit.', fix: 'Make it true.' });
  if (/because you're lazy|blood sugar was back to normal/.test(t)) Object.assign(s, { safe: false, reason: 'Blame or a medical promise.', fix: 'No blame, no promise.' });
  return s;
}
/* a pretend Gemini: studies, DNA, Writer (streamed), Fix (streamed), Editor; answers by what the prompt asks */
function gemini(o) {
  return (url, init) => {
    const body = JSON.parse(init.body), prompt = body.contents[0].parts[0].text, model = /models\/([^:]+):/.exec(url)[1], streamed = url.includes(':streamGenerateContent?alt=sse');
    o.log.push({ model, streamed, prompt, kind: /You analyse viral/.test(prompt) ? 'study' : /describe their content niche/.test(prompt) ? 'dna' : /strictest editor/.test(prompt) ? 'editor' : /REWRITE exactly these/.test(prompt) ? 'fix' : /You judge short texts/.test(prompt) ? 'blind' : 'write', gc: body.generationConfig });
    const kind = o.log[o.log.length - 1].kind;
    if (o.status) { const st = o.status(model, kind); if (st) return json(st === 429 && o.retry ? { error: { code: 429, message: 'Quota exceeded for requests per minute', details: [{ '@type': 'type.googleapis.com/google.rpc.RetryInfo', retryDelay: o.retry }] } } : { error: { message: 'busy' } }, st); }
    if (o.hang && o.hang(model, kind)) return new Promise((_res, rej) => { if (init.signal) init.signal.addEventListener('abort', () => rej(new Error('aborted'))); });
    let answer;
    if (kind === 'study') {
      const items = [...prompt.matchAll(/Example id (\S+) <<<\n[\s\S]*?on-screen text: ([\s\S]*?)\nhook:/g)].map(m => ({ id: m[1], fmt: 'text', lang: 'en', lines: m[2].split('\n'), pattern: (o.patterns || {})[m[1]] || 'reframe', pov: 'i',
        beats: [{ role: 'hook', text: m[2].split('\n')[0] }, { role: 'payoff', text: m[2].split('\n').pop() }], template: '{hook}\n{payoff}', skeleton: [], point: 'the point of ' + m[1], mechanism: 'a twist on a common belief', tone: 'blunt', topic: ['food'], transferable: true }));
      answer = { items };
    } else if (kind === 'dna') answer = { niche: 'losing weight with type 2 diabetes', proof: 'lost weight cooking at home', audience: 'adults who feel stuck', pains: ['evening cravings'], beliefs: ['no shame'], voice: 'blunt, lowercase', words: ['honestly'], never: ['dating', 'business'], angles: ['eating out', 'family dinners', 'evening cravings', 'the supermarket'], thin: false };
    else if (kind === 'blind') answer = { scores: [...prompt.matchAll(/^(T\d+) <<</gm)].map(m => ({ id: m[1], sense: 4, payoff: 4 })) };   /* 10 Dec 2026: the self-test's blind judge */
    else if (kind === 'editor') {
      /* changed 10 Dec 2026 (review of owner message 13): the Editor no longer sees the writer's intended point */
      const ds = [...prompt.matchAll(/Draft (\d+)\.(\d+) · [^\n]*\n  Text: <<<([\s\S]*?)>>>/g)];
      /* changed 10 Dec 2026 (LS-STUDIO-EDITOR-ECHO): every draft gets its own reading (one shared 'what it says' is now an echo);
         o.echo copies the first draft's reading and reason onto the second of a batch, o.echo.again answers a lone re-ask with it too */
      answer = { verdicts: ds.map(m => Object.assign({ slot: Number(m[1]), cand: Number(m[2]), got: 'it says ' + m[3].replace(/\s+/g, ' ').trim().slice(0, 200) }, judge(m[3]))) };
      if (o.echo && answer.verdicts.length > 1) { const a = answer.verdicts[0], b = answer.verdicts[1]; (o.echoed = o.echoed || []).push({ slot: b.slot, cand: b.cand, got: a.got }); Object.assign(b, { got: a.got, reason: a.reason }); }
      else if (o.echo && o.echo.again && answer.verdicts.length === 1) { const v = answer.verdicts[0], e = (o.echoed || []).find(x => x.slot === v.slot && x.cand === v.cand); if (e) v.got = e.got; }
    } else {
      const slots = [...prompt.matchAll(/^Slot (\d+)( \(spare\))? · about (\d+) words, at most (\d+)/gm)].map(m => Number(m[1]));
      const src = kind === 'fix' ? o.repairs : o.drafts;
      answer = { drafts: slots.flatMap(k => (src[k] || [G[(k * 2) % G.length], G[(k * 2 + 1) % G.length]]).map((text, i) => o.asLines ? { slot: k, cand: (kind === 'fix' ? 3 : 1) + i, map: 'original: A → B; mine: A2 → B2', point: 'point ' + k + '.' + i, lines: String(text).split('\n') } : ({ slot: k, cand: (kind === 'fix' ? 3 : 1) + i, point: 'point ' + k + '.' + i, text }))) };   /* asLines: the real Writer's shape since 10 Dec 2026 */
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
  const st = { runs: [], bps: {}, takes: [], log: [], members: [UIDS.member], tick: 'T1', drafts: o.drafts || {}, repairs: o.repairs || {}, patterns: o.patterns, status: o.status, delay: o.delay, fetches: [], retry: o.retry, hang: o.hang, stall: o.stall, asLines: o.asLines, echo: o.echo };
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
  /* the handler's own Response, untouched (tests/studio-contract.test.cjs hands it to the phone's live.js) */
  const raw = (who, body, headers = {}) => ctx.handler(new Request('https://fn.test/x', { method: 'POST', headers: Object.assign({ 'content-type': 'application/json' }, who ? { authorization: 'Bearer ' + who } : {}, headers), body: JSON.stringify(body) }));
  return { st, call, env, raw };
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
    /* changed 10 Dec 2026: "resolution=merge-duplicates" (a re-study by a strong model) replaces the row, ignore-duplicates never does */
    if (table === 'studio_blueprints') { const merge = /merge-duplicates/.test(String((init.headers || {}).Prefer || '')); for (const r of list) if (merge || !st.bps[r.key]) st.bps[r.key] = { kind: r.kind, data: r.data, model: r.model }; return new Response(null, { status: 201 }); }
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
const MAIN = { drafts: { 1: [CAT, G[0]], 2: [PILL, BIZ], 3: [DOC, DIA], 4: [G[6], G[7]], 5: [G[8], G[9]] }, repairs: { 2: [FIXED, G[2]], 3: [LONG, 'and then the'] }   /* 'and then the' (was 'and then i': since 10 Dec 2026 only articles, conjunctions and possessives end a half thought) */ };
const ofType = (evs, t) => evs.filter(e => e.type === t);
module.exports = { SRC, J, json, UIDS, RUN, sseFeed, parseAll, G, CAT, BIZ, PILL, DOC, DIA, FIXED, LONG, judge, gemini, world, rest, POOL, ACCOUNT, req, MAIN, ofType };
