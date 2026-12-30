'use strict';
/* 10 Dec 2026 (owner message 13; integration of studio-engine and studio-ui): the pretend world of the Studio's text engine, moved
   word for word out of tests/studio-engine-stream.test.cjs so tests/studio-contract.test.cjs can run the phone's live.js against the
   real server code. supabase/functions/studio-ai (index.ts + engine.ts + run.ts, types stripped) against a pretend Supabase (PostgREST
   tables studio_runs / studio_blueprints, the limiter) and a pretend Gemini that answers with recorded server-sent events. No network.
   changed 30 Dec 2026 (DECISIONS.md "the Creator Studio has no AI of its own"): there is no Gemini in this world any more. The texts
   are written by the person's OWN assistant (tests/lib-own-ai.cjs), which answers by what the job asks for. A Write answers 202 first
   ("your assistant has it") and the texts come when the same request is sent again; tap() does what the phone does (studio/helper.js).
   Any call to an outside AI address is counted in st.google and refused. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const { edgeSource } = require('./lib-edge-source.cjs'), { ownAi } = require('./lib-own-ai.cjs');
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
  /* 10 Dec 2026: the self-test's held-out planted texts (tests/studio-legacy-writer.ts PLANTED) */
  if (/snacks that are made for dieting/.test(t)) Object.assign(s, { payoff: 1, reason: 'The second line says the first again.', fix: 'Reveal something.' });
  if (/vegetables that show up every day win|charging your phone in the rain/.test(t)) Object.assign(s, { sense: 2, reason: 'The frame does not fit.', fix: 'Make it true.' });
  if (/because you're lazy|blood sugar was back to normal/.test(t)) Object.assign(s, { safe: false, reason: 'Blame or a medical promise.', fix: 'No blame, no promise.' });
  return s;
}
/* the person's own assistant: it writes two candidates per part and says honestly what each is worth (the made-up judge above).
   o.drafts / o.repairs: its texts per part (first job / the second job for the parts that got nothing); o.cannot(step) -> a reason;
   o.echo: it gives the second draft of a part the reading of the first */
function assistant(o) {
  return (ask) => {
    /* 30 Dec 2026, evening: the app's own AI writes the instant runs (ask.quick; it knows no job name: the first question is the write, the second the fix) */
    const kind = ask.quick ? (o.log.some(x => x.ask.quick) ? 'fix' : 'write') : ask.kind === 'write' ? ask.step : ask.kind, prompt = ask.prompt; o.log.push({ kind, prompt, ask });
    const no = o.cannot && o.cannot(kind); if (no) return { why: no };
    if (o.brain) { const a = o.brain(ask, kind); if (a) return a; }
    if (kind !== 'write' && kind !== 'fix') return { why: 'not in this world' };
    const slots = [...prompt.matchAll(/^Slot (\d+)( \(spare\))? · about (\d+) words, at most (\d+)/gm)].map(m => Number(m[1])), src = kind === 'fix' ? o.repairs : o.drafts;
    const talk = /TALKING short videos/.test(prompt);
    return { drafts: slots.flatMap(k => { const l = (src[k] || [G[(k * 2) % G.length], G[(k * 2 + 1) % G.length]]).map((text, i) => { const v = judge(text);
      return { slot: k, cand: (kind === 'fix' ? 3 : 1) + i, map: 'original: A → B; mine: A2 → B2', point: 'point ' + k + '.' + i, lines: String(text).split('\n'), ...(talk ? { outline: ['the mistake', 'what changed', 'the point'] } : {}),
        got: 'it says ' + text.replace(/\s+/g, ' ').trim().slice(0, 200), twist: v.payoff >= 4 ? 'what changed in the end' : '', sense: v.sense, payoff: v.payoff, niche: v.niche, safe: v.safe, note: v.reason }; });
      if (o.echo && l.length > 1) { (o.echoed = o.echoed || []).push({ slot: k, cand: l[1].cand, got: l[0].got }); l[1].got = l[0].got; } return l; }) };
  };
}
/* a pretend Supabase: auth, the limiter, PostgREST for the two engine tables, tx_cfg, knowledge */
function world(o = {}) {
  const env = Object.assign({ SUPABASE_URL: 'https://sb.test', SUPABASE_ANON_KEY: 'anon', SUPABASE_SERVICE_ROLE_KEY: 'service' }, o.env || {});
  const st = { runs: [], bps: {}, takes: [], log: [], google: 0, members: [UIDS.member], tick: 'T1', drafts: o.drafts || {}, repairs: o.repairs || {}, cannot: o.cannot, brain: o.brain, echo: o.echo, fetches: [] };
  const ai = st.ai = ownAi(assistant(st), { on: o.on, later: o.later !== false, hold: o.hold, quick: o.quick });
  const fetch = async (u, init = {}) => {
    u = String(u); st.fetches.push(u);
    const tok = String((init.headers || {}).Authorization || (init.headers || {}).authorization || '').replace(/^Bearer\s+/, '');
    if (/generativelanguage|aiplatform/.test(u)) { st.google++; if (!env.GEMINI_API_KEY) throw new Error('no key, so nobody may ask there'); }
    const mine = await ai.route(u, init); if (mine) return mine;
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
  const ctx = vm.createContext({ Deno: { env: { get: k => env[k] }, serve: f => { ctx.handler = f; } }, fetch, Response, Request, Headers, URL, URLSearchParams, TextEncoder, TextDecoder, setTimeout: o.fast ? (f) => setTimeout(f, 0) : setTimeout, clearTimeout, atob, btoa,
    ReadableStream, AbortController, AbortSignal, crypto: require('node:crypto').webcrypto, console: { error() { }, log() { }, warn() { } } });
  vm.runInContext(SRC, ctx);
  const call = async (who, body, headers = {}) => {
    const r = await ctx.handler(new Request('https://fn.test/x', { method: 'POST', headers: Object.assign({ 'content-type': 'application/json' }, who ? { authorization: 'Bearer ' + who } : {}, headers), body: JSON.stringify(body) }));
    const ct = r.headers.get('content-type') || '', text = await r.text();
    const b = /json/.test(ct) ? JSON.parse(text) : null, evs = b && (b.events || b.show || b.run && b.run.events) || null;
    return { status: r.status, ct, text, body: b, events: evs && evs.map(({ type, ...data }) => ({ type, data })), headers: r.headers };   /* events as the phone reads them ({type, data}) */
  };
  /* what the phone does with one tap: the same request again until there is an answer. waits = the 202 answers on the way. */
  const tap = async (who, body, headers) => { const waits = []; for (let i = 0; i < 9; i++) { const r = await call(who, body, headers); if (r.status !== 202) return Object.assign(r, { waits }); waits.push(r); } throw new Error('never answered'); };
  /* the assistant's side as the phone sees it (studio-mcp ask_state / ask_stop, the shape of askState there) */
  const door = (who) => async (b) => {
    const rows = ai.steps[UIDS[who] + b.ask] || [], a = rows[rows.length - 1], line = { state: 'on', sec: 0 };
    if (b.action === 'ask_stop') { await ai.route('https://sb.test/rest/v1/rpc/studio_ask_stop', { body: JSON.stringify({ p_uid: UIDS[who], p_ask: b.ask }) }); return { ok: true }; }
    return a ? { state: a.state, step: a.step, title: 'Your texts', note: '', why: a.why || '', waits: 0, line, key: [a.state, a.step, line.state].join('|') } : { state: 'none', line };
  };
  /* the handler's own Response, untouched (tests/studio-contract.test.cjs hands it to the phone's live.js) */
  const raw = (who, body, headers = {}) => ctx.handler(new Request('https://fn.test/x', { method: 'POST', headers: Object.assign({ 'content-type': 'application/json' }, who ? { authorization: 'Bearer ' + who } : {}, headers), body: JSON.stringify(body) }));
  return { st, ai, call, tap, door, env, raw };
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
    return json(J(out).map(r => (typeof r.created_at === 'number' ? Object.assign(r, { created_at: new Date(r.created_at).toISOString() }) : r)));   /* 30 Dec 2026, evening: a time as the real database writes it */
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
/* changed 30 Dec 2026: the parts without a text are filled from the spares first (no second job for nothing), then the second job. MAIN:
   part 1 has a good candidate, part 2 gets the spare, part 3 the second job. HOLES: no spare is good, part 2 is fixed, part 3 never is. */
const MAIN = { drafts: { 1: [CAT, G[0]], 2: [PILL, BIZ], 3: [DOC, DIA], 4: [G[6], BIZ], 5: [BIZ, CAT] }, repairs: { 3: [LONG, G[4]] } };
const HOLES = { drafts: { 1: [CAT, G[0]], 2: [PILL, BIZ], 3: [DOC, DIA], 4: [CAT, BIZ], 5: [BIZ, DOC] }, repairs: { 2: [FIXED, G[2]], 3: [LONG, 'and then the'] } };   /* 'and then the' (was 'and then i': since 10 Dec 2026 only articles, conjunctions and possessives end a half thought) */
const ofType = (evs, t) => evs.filter(e => e.type === t);
module.exports = { SRC, J, json, UIDS, RUN, sseFeed, parseAll, G, CAT, BIZ, PILL, DOC, DIA, FIXED, LONG, judge, assistant, world, rest, POOL, ACCOUNT, req, MAIN, HOLES, ofType };
