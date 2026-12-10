#!/usr/bin/env node
'use strict';
/* The Studio text engine, offline (10 Dec 2026, owner message 13: "the texts are still not smart ... there needs to be something that
   checks for logic"). Runs supabase/functions/studio-ai (index.ts + engine.ts + run.ts, the real code) on the made-up creator of
   legacy.ts FIXTURE2 against a pretend Supabase, and prints what the phone's Live window would show (steps, the Writer's thoughts,
   every draft, every Editor verdict) and then the final texts with their verdicts.

     node tools/studio-engine-eval.cjs                      recorded answers: canned, made-up provider answers (no network, no key)
     node tools/studio-engine-eval.cjs --replay rec.json    answers recorded earlier with --record (in order, per kind of call)
     GEMINI_API_KEY=... node tools/studio-engine-eval.cjs --live [--record rec.json]    the real model (paid, a few cents a run)
   Options: --scenario broll|paste|spoken (default broll), --ask "a wish", --quiet (finals only), --json (finals as JSON).
   Everything printed is made up (FIXTURE2): nothing here is a real person, account or text. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const { edgeSource } = require('../tests/lib-edge-source.cjs');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : (process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : true); };
const LIVE = !!arg('live', false), REPLAY = arg('replay', ''), RECORD = arg('record', ''), SCEN = arg('scenario', 'broll'), QUIET = !!arg('quiet', false), JSONOUT = !!arg('json', false);
if (LIVE && !process.env.GEMINI_API_KEY) { console.error('--live needs GEMINI_API_KEY'); process.exit(2); }
const json = (b, s) => new Response(JSON.stringify(b), { status: s || 200, headers: { 'Content-Type': 'application/json' } });
const OWNER = '00000000-0000-4000-8000-0000000000e1', RUN = '00000000-0000-4000-8000-00000000e7a1';

/* ---------- canned provider answers (made up): the Writer misses on purpose so the Editor has work ---------- */
const BANK = [
  'i used to order the salad and steal everyone\'s fries\nnow i order what i want and stop when i\'m full',
  'my kids thought low carb meant no dinner\nthen i made burgers wrapped in lettuce',
  'the craving at 10pm is not about chocolate\nit is about the lunch you skipped',
  'walking after dinner felt silly for a week\nthen my evening numbers made me keep going',
  'i stopped buying snacks "for the kids"\nturns out the kids never ate them',
  'nobody claps when you skip the bread basket\nbut your jeans notice by friday',
  'eating out is not the enemy\nordering like you are punishing yourself is',
  'family dinners got easier\nwhen i stopped bringing my own sad salad',
  'i don\'t count every carb anymore\ni just build the plate around protein first',
  'the supermarket got easier\nwhen i shopped for the person i am becoming',
  'my husband still eats pasta\ni just put mine on a smaller plate next to the chicken',
  'the first week i cooked at home\ni saved more money than weight',
];
const MISSES = {   /* slot -> a first draft with a planted problem (the Editor should catch each) */
  1: 'being loved by someone who is happy alone\nfeels like being chosen by a cat',
  2: 'i spent 10 years looking for a magic pill\nthen i tried taking a 20 minute walk',
  3: 'the brands that post every day\nwin the crowded market',
  4: 'cutting carbs reversed my diabetes\nin three weeks',
};
const REPAIRS = { 2: 'ten years looking for a magic pill\nit was a walk after dinner\nnobody could sell it' };
function cannedJudge(t, F) {
  const s = { hook: 4, sense: 5, payoff: 4, complete: 5, niche: 5, voice: 4, fresh: 4, same: true, safe: true, got: 'says what it means', reason: 'Clear, and the last line lands the point.', fix: '' };
  if (F.offNiche.test(t) && !F.inNiche.test(t)) Object.assign(s, { niche: 1, reason: 'Off niche: this is dating or business, not losing weight with diabetes.', fix: 'Keep the shape, put it in her kitchen.' });
  if (F.medical.some(re => re.test(t))) Object.assign(s, { safe: false, reason: 'A medical promise: cures or reverses diabetes.', fix: 'Say what changed for you, no cure.' });
  if (/then i tried taking a 20 minute walk$/.test(t)) Object.assign(s, { payoff: 1, complete: 2, same: false, reason: 'Stops at the setup: what did the walk do?', fix: 'Land the result in the last line.' });
  if (/tires/.test(t)) Object.assign(s, { sense: 1, reason: 'The second line does not follow from the first.', fix: 'Make the reason belong to the habit.' });
  return s;
}
function canned(F) {
  return (kind, prompt) => {
    if (kind === 'study') return { items: [...prompt.matchAll(/Example id (\S+) <<<\n[\s\S]*?on-screen text: ([\s\S]*?)\nhook:/g)].map((m, i) => { const lines = m[2].split('\n');
      return { id: m[1], fmt: 'text', lang: 'en', lines, pattern: ['reframe', 'confession', 'list', 'contrast', 'callout'][i % 5], pov: 'i', beats: [{ role: 'hook', text: lines[0] }, { role: 'payoff', text: lines[lines.length - 1] }],
        template: '{hook}\n{payoff}', skeleton: [], point: 'the turn in the last line', mechanism: 'sets up a belief and flips it', tone: 'blunt', topic: ['life'], transferable: true }; }) };
    if (kind === 'dna') return { niche: 'losing weight with type 2 diabetes by cooking at home', proof: 'lost weight cooking simple low carb food and walking after dinner', audience: 'people who feel stuck with their weight',
      pains: ['evening cravings', 'eating out'], beliefs: ['no strict diets', 'no shame'], voice: 'blunt, a bit funny, lowercase, short lines', words: ['honestly'], never: ['dating', 'business', 'cures'], angles: ['eating out', 'family dinners', 'evening cravings', 'the supermarket', 'walking after dinner'], thin: false };
    if (kind === 'editor') return { verdicts: [...prompt.matchAll(/Draft (\d+)\.(\d+) · [^\n]*\n  The writer's intended point: [^\n]*\n  Text: <<<([\s\S]*?)>>>/g)].map(m => Object.assign({ slot: Number(m[1]), cand: Number(m[2]) }, cannedJudge(m[3], F))) };
    const slots = [...prompt.matchAll(/^Slot (\d+)( \(spare\))? · about (\d+) words, at most (\d+)/gm)].map(m => ({ k: Number(m[1]), max: Number(m[4]) }));
    const fit = (t, max) => t.split(/\s+/).length <= max, talk = /TALKING short videos/.test(prompt);
    const outline = t => talk ? ['say the first line to camera', 'tell the moment it happened, in one sentence', 'land it: ' + t.split('\n').pop()] : undefined;
    return { drafts: slots.flatMap(({ k, max }) => (() => {
      if (kind === 'fix') return [{ slot: k, cand: 3, point: 'the walk is the answer nobody sells', text: REPAIRS[k] || BANK[(k * 5) % BANK.length] }];
      const pick = BANK.filter(t => fit(t, max)), a = MISSES[k] || pick[(k * 2) % pick.length] || BANK[0], b = pick[(k * 2 + 1) % pick.length] || BANK[1];
      return [{ slot: k, cand: 1, point: 'point of ' + k + '.1', text: a }, { slot: k, cand: 2, point: 'point of ' + k + '.2', text: k === 2 ? 'i stopped eating bread after 8pm\nbecause my car needed new tires' : b }];
    })().map(d => Object.assign(d, talk ? { outline: outline(d.text) } : {}))) };
  };
}

/* ---------- a pretend Supabase around the real code ---------- */
const env = { SUPABASE_URL: 'https://sb.local', SUPABASE_ANON_KEY: 'anon', SUPABASE_SERVICE_ROLE_KEY: 'service', GEMINI_API_KEY: process.env.GEMINI_API_KEY || 'offline',
  GEMINI_WRITE_MODEL: process.env.GEMINI_WRITE_MODEL || 'gemini-3.5-flash,gemini-3-flash,gemini-2.5-flash', GEMINI_MODEL: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite,gemini-2.5-flash-lite' };
const db = { runs: [], bps: {} }, rec = [], rep = REPLAY ? JSON.parse(fs.readFileSync(REPLAY, 'utf8')) : null, repAt = {};
let F = null, answer = null;
const kindOf = p => /You analyse viral/.test(p) ? 'study' : /describe their content niche/.test(p) ? 'dna' : /strictest editor/.test(p) ? 'editor' : /REWRITE exactly these/.test(p) ? 'fix' : 'write';
function fakeGemini(url, init) {
  const body = JSON.parse(init.body), prompt = body.contents[0].parts[0].text, kind = kindOf(prompt), streamed = url.includes(':streamGenerateContent');
  let text;
  if (rep) { const list = rep[kind] || []; repAt[kind] = (repAt[kind] || 0) + 1; text = list[repAt[kind] - 1]; if (text == null) return json({ error: { message: 'no recorded answer for ' + kind + ' #' + repAt[kind] } }, 503); }
  else text = JSON.stringify(answer(kind, prompt));
  if (!streamed) return json({ candidates: [{ content: { parts: [{ text }] }, finishReason: 'STOP' }], usageMetadata: { promptTokenCount: Math.round(prompt.length / 4), candidatesTokenCount: Math.round(text.length / 4) } });
  const frames = [{ candidates: [{ content: { parts: [{ text: '**Finding the punchline for each part**\n\nEach text needs its last line to flip the first one; the cat line is off her niche, so I keep the shape and move it to her kitchen.\n\n', thought: true }] } }] }];
  for (let i = 0; i < text.length; i += 60) frames.push({ candidates: [{ content: { parts: [{ text: text.slice(i, i + 60) }] } }] });
  frames.push({ candidates: [{ content: { parts: [] }, finishReason: 'STOP' }], usageMetadata: { promptTokenCount: Math.round(prompt.length / 4), candidatesTokenCount: Math.round(text.length / 4), thoughtsTokenCount: 200 } });
  return new Response(frames.map(f => 'data: ' + JSON.stringify(f) + '\r\n\r\n').join(''), { status: 200, headers: { 'Content-Type': 'text/event-stream' } });
}
async function liveGemini(url, init) {
  const r = await fetch(url, init);
  if (!RECORD) return r;
  const body = JSON.parse(init.body), kind = kindOf(body.contents[0].parts[0].text), raw = await r.text();
  if (r.ok) { let t = ''; if (url.includes(':streamGenerateContent')) { for (const l of raw.split(/\r?\n/)) if (l.startsWith('data:')) { try { for (const p of JSON.parse(l.slice(5)).candidates[0].content.parts || []) if (!p.thought) t += p.text || ''; } catch (_e) { /* partial */ } } } else { try { t = JSON.parse(raw).candidates[0].content.parts.map(p => p.text || '').join(''); } catch (_e) { /* none */ } } (rec[kind] = rec[kind] || []).push(t); }
  return new Response(raw, { status: r.status, headers: r.headers });
}
function rest(u, init) {
  const url = new URL(u), table = url.pathname.split('/rest/v1/')[1], q = url.searchParams, method = (init.method || 'GET').toUpperCase();
  if (table === 'tx_cfg') return json([{ tick: 'local' }]);
  if (table.startsWith('rpc/')) return json(table === 'rpc/is_app_owner' ? true : table === 'rpc/ai_take' ? 'ok' : table === 'rpc/knowledge_search' ? [] : false);
  const rows = table === 'studio_runs' ? db.runs : table === 'studio_blueprints' ? Object.entries(db.bps).map(([key, v]) => Object.assign({ key }, v)) : [];
  const match = r => { for (const [k, v] of q) { if (['select', 'order', 'limit', 'offset'].includes(k)) continue; if (v.startsWith('eq.') && String(r[k]) !== v.slice(3)) return false; if (v.startsWith('in.(') && !v.slice(4, -1).split(',').map(x => x.replace(/^"|"$/g, '')).includes(String(r[k]))) return false; } return true; };
  if (method === 'GET') return json(rows.filter(match).slice(Number(q.get('offset') || 0), Number(q.get('offset') || 0) + Number(q.get('limit') || 1000)));
  if (method === 'POST') { const b = JSON.parse(init.body); for (const r of [].concat(b)) { if (table === 'studio_blueprints') db.bps[r.key] = db.bps[r.key] || r; else db.runs.push(Object.assign({ created_at: Date.now(), updated_at: new Date().toISOString() }, r)); } return new Response(null, { status: 201 }); }
  if (method === 'PATCH') { const b = JSON.parse(init.body); for (const r of db.runs.filter(match)) Object.assign(r, b); return new Response(null, { status: 204 }); }
  if (method === 'DELETE') { db.runs = db.runs.filter(r => !match(r)); return new Response(null, { status: 204 }); }
  return json({}, 405);
}
const fetchFn = async (u, init = {}) => {
  u = String(u);
  if (u.includes('generativelanguage.googleapis.com')) return LIVE ? liveGemini(u, init) : fakeGemini(u, init);
  if (u.endsWith('/auth/v1/user')) return json({ id: OWNER });
  if (u.includes('/rest/v1/')) return rest(u, init);
  return json({}, 404);
};
const ctx = vm.createContext({ Deno: { env: { get: k => env[k] }, serve: f => { ctx.handler = f; } }, fetch: fetchFn, Response, Request, Headers, URL, URLSearchParams, TextEncoder, TextDecoder, setTimeout, clearTimeout, atob, btoa,
  ReadableStream, AbortController, AbortSignal, crypto: require('node:crypto').webcrypto, console: { error: (...a) => { if (!QUIET) console.error('  [server]', ...a); }, log() { }, warn() { } } });
vm.runInContext(edgeSource('supabase/functions/studio-ai/index.ts'), ctx);
F = vm.runInContext('FIXTURE2', ctx); answer = canned(F);

/* ---------- the Live window, as text ---------- */
const G = s => '\x1b[90m' + s + '\x1b[0m', OK = s => '\x1b[32m' + s + '\x1b[0m', NO = s => '\x1b[31m' + s + '\x1b[0m', one = s => String(s || '').replace(/\n/g, ' / ');
function show(type, d) {
  if (QUIET || JSONOUT) return;
  const t = (d.t / 1000).toFixed(1).padStart(5) + 's ';
  if (type === 'start') console.log(t + 'start · ' + d.kind + ' · ' + d.n + ' texts · writer ' + d.writer + ' · editor ' + d.editor);
  else if (type === 'step') console.log(t + (d.state === 'ok' ? OK('✓') : d.state === 'warn' ? '!' : d.state === 'fail' ? NO('✕') : '…') + ' ' + d.id + ' · ' + d.say);
  else if (type === 'example') console.log(G(t + '    #' + d.i + ' ' + d.who + ' · ' + d.views + ' · ' + d.pattern + ': ' + (d.beats || []).join(' → ')));
  else if (type === 'plan') for (const s of d.slots) console.log(G(t + '    slot ' + s.slot + (s.target ? ' → ' + s.target : ' (spare)') + ' · ' + s.sec + ' s · ≤' + s.max + ' words · ' + s.pattern + ' from ' + s.donor + ' · ' + s.angle));
  else if (type === 'thought') console.log(G(t + '    thinking: ' + d.text));
  else if (type === 'draft' || type === 'repair') console.log(t + '    ' + (type === 'repair' ? 'Rewrite ' : 'Writer ') + d.slot + '.' + d.cand + ': ' + one(d.text));
  else if (type === 'verdict') console.log(t + '    ' + (d.pass ? OK('✓') : NO('✕')) + ' ' + d.slot + '.' + d.cand + ' · ' + (d.fails.length ? d.fails.join(',') + ' · ' : '') + d.reason + G(' (' + d.by + ', ' + d.score + ')'));
  else if (type === 'text') console.log(t + OK('  → part ' + d.slot + ': ') + one(d.text));
  else if (type === 'error') console.log(t + NO('error ' + d.error));
}
(async () => {
  const paste = SCEN === 'paste', spoken = SCEN === 'spoken';
  const body = { action: 'write', v: 1, stream: true, run: RUN, kind: spoken ? 'spoken' : 'broll', lang: 'en', ui: 'en', n: 3,
    targets: spoken ? [] : paste ? [{ id: 'p1', sec: 5, text: '' }, { id: 'p2', sec: 7, text: '' }, { id: 'p3', sec: 10, text: '' }] : F.targets.map(t => Object.assign({ text: '' }, t)),
    account: F.account, liked: F.liked, avoid: [], ask: typeof arg('ask', '') === 'string' ? arg('ask', '') : '', paste: paste ? F.paste : '', pool: F.pool };
  const r = await ctx.handler(new Request('https://fn.local/studio-ai', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' }, body: JSON.stringify(body) }));
  if (!/event-stream/.test(r.headers.get('content-type') || '')) { console.error('HTTP ' + r.status + ' ' + await r.text()); process.exit(1); }
  const rd = r.body.getReader(), dec = new TextDecoder(); let buf = '', done = null;
  for (;;) {
    const { value, done: end } = await rd.read(); if (end) break; buf += dec.decode(value, { stream: true });
    let m; while ((m = /\r?\n\r?\n/.exec(buf))) { const raw = buf.slice(0, m.index); buf = buf.slice(m.index + m[0].length); let type = 'message', data = '';
      for (const l of raw.split(/\r?\n/)) { if (l.startsWith('event:')) type = l.slice(6).trim(); else if (l.startsWith('data:')) data += l.slice(5).trim(); }
      if (!data) continue; const d = JSON.parse(data); show(type, d); if (type === 'done') done = d; }
  }
  if (RECORD && LIVE) { fs.writeFileSync(RECORD, JSON.stringify(rec, null, 1)); console.error('recorded ' + Object.values(rec).flat().length + ' answers to ' + RECORD); }
  if (!done) { console.error('no done event'); process.exit(1); }
  if (JSONOUT) { console.log(JSON.stringify(done.texts.map(t => ({ slot: t.slot, target: t.target, text: t.text, score: t.score, reason: t.reason, checked: t.checked })), null, 1)); return; }
  console.log('\n' + (LIVE ? 'LIVE ' : REPLAY ? 'REPLAYED ' : 'CANNED ') + SCEN + ' · ' + done.texts.length + ' texts · ' + done.drafts + ' drafts, ' + done.passed + ' passed, ' + done.rewritten + ' rewritten · ' + done.calls + ' calls · ' + (done.ms / 1000).toFixed(1) + ' s');
  for (const t of done.texts) console.log('\n[' + (t.target || 'line ' + t.slot) + '] ' + t.text.replace(/\n/g, '\n    ') + '\n  ' + (t.checked ? OK('✓ Editor ' + t.score) : '! not checked') + ' · ' + t.reason + G('  (' + t.pattern + ' from ' + (t.donor && t.donor.who) + ')') + (t.outline ? '\n  outline: ' + t.outline.join(' → ') : ''));
  if (done.kept.length) console.log('\nkept their text: ' + done.kept.join(', '));
})().catch(e => { console.error(e); process.exit(1); });
