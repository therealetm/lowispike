'use strict';
/* 30 Dec 2026, evening (DECISIONS.md "instant things: the app's own AI again"). Emmanuel: "Your update made a lot of things pretty much unusable ...
   some of the things where we need instant and fast things and seamless things are working better with Gemini. Obviously all the heavy stuff
   work better with [the assistant], but the stuff like the YouTube, the transcription, the downloading, Gemini is just in tuned" · "maybe
   giving them the free things, but then capping it and adding a payment there" · "with all the right caps, making it clear".
   Run for real here: the server code of the instant road (supabase/functions/_shared/helper.ts, studio-ai, tx, knowledge) against a pretend
   database, a pretend share and a pretend Google (tests/lib-own-ai.cjs). The share's own SQL: tools/sqltest/ai_share.mjs. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const { edgeSource } = require('./lib-edge-source.cjs'), { ownAi } = require('./lib-own-ai.cjs');
const { UIDS, RUN, G, world, req, MAIN } = require('./lib-studio-engine-world.cjs');
const ROOT = path.join(__dirname, '..'), R = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const U = '00000000-0000-4000-8000-0000000000a2', ASK = '11111111-1111-4111-8111-111111111111';
const flat = (o) => JSON.parse(JSON.stringify(o));
const SPEC = { kind: 'words', place: 'here', prompt: 'Open the link and write down the words.', schema: { type: 'object', properties: { text: { type: 'string' } }, required: ['text'] } };

/* helper.ts alone */
function helperOf(brain, o = {}) {
  const ai = ownAi(brain, { on: o.on, quick: o.quick }), net = [], ctx = vm.createContext({ Deno: { env: { get: (k) => ({ SUPABASE_URL: 'https://sb.test', SUPABASE_SERVICE_ROLE_KEY: 'sr', GEMINI_API_KEY: 'k1', GEMINI_MODEL: o.models || 'lite-a,lite-b', GEMINI_WRITE_MODEL: 'gemini-3-big' })[k] } }, atob, btoa, AbortSignal, Response, console: { error: (...a) => net.push(['log', a.join(' ')]) },
    fetch: async (u, i) => { net.push(String(u)); if (o.shareDown && /ai_share_take/.test(u)) return new Response('{}', { status: 500 }); const r = await ai.route(u, i); if (r) return r; throw new Error('no network: ' + u); } });
  vm.runInContext(edgeSource('supabase/functions/_shared/helper.ts') + '\nglobalThis.H={helper,helperStop,hQuick,hShape,hLite};', ctx);
  const stop = async (p) => { try { return { answer: flat(await p) }; } catch (e) { const z = ctx.H.helperStop(e); if (!z) throw e; return flat({ status: z.status, ...z.body }); } };
  return { H: ctx.H, ai, net, stop, ask: async (spec, name = ASK) => stop((await ctx.H.helper(U, name)).ask('s', { ...SPEC, ...spec })) };
}

test('an instant thing is answered inside the request: one of the share is taken, nothing is written down for the assistant, the key goes in the header and never in the address', async () => {
  const x = helperOf(() => ({ text: 'hi' }));
  assert.deepStrictEqual(await x.ask(), { answer: { text: 'hi' } });
  assert.deepStrictEqual(x.ai.takes, [{ p_uid: U, p_kind: 'words' }]); assert.strictEqual(x.ai.gives.length, 0); assert.strictEqual(x.ai.asks.length, 0, 'also with an assistant connected: nobody waits for it');
  const q = x.ai.quick[0]; assert.deepStrictEqual([q.model, q.key, q.prompt], ['lite-a', 'k1', SPEC.prompt]); assert.ok(x.net.every((u) => !String(u).includes('k1')));
  assert.deepStrictEqual(flat(q.format), { type: 'OBJECT', properties: { text: { type: 'STRING' } }, required: ['text'] }, 'the shape in Google\'s own words'); assert.strictEqual(q.conf.responseMimeType, 'application/json');
});
test('one tap is one of the share, however many questions it takes; an app version without a name for the tap gets the instant things too', async () => {
  const x = helperOf(() => ({ text: 'hi' })), h = await x.H.helper(U, undefined);
  await h.ask('a', SPEC); await h.ask('b', SPEC); assert.strictEqual(x.ai.quick.length, 2); assert.strictEqual(x.ai.takes.length, 1);
});
test('one model has no more free answers, is gone or breaks: the next one answers, and the person notices nothing', async () => {
  for (const first of [{ http: 429, day: true }, { http: 429 }, { http: 404, say: 'model not found' }, { http: 500 }, 'no json at all']) {
    const x = helperOf(null, { quick: (a) => (a.model === 'lite-a' ? first : { text: 'from b' }) });
    assert.deepStrictEqual(await x.ask(), { answer: { text: 'from b' } }, JSON.stringify(first)); assert.deepStrictEqual(x.ai.quick.map((q) => q.model), ['lite-a', 'lite-b']); assert.strictEqual(x.ai.gives.length, 0);
  }
  /* texts ask the bigger model first, with a short think; the wish is dropped when a model does not know it */
  const y = helperOf(null, { quick: (a) => (a.conf.thinkingConfig ? { http: 400, say: 'Unknown name "thinkingLevel"' } : { text: 'ok' }) });
  assert.deepStrictEqual(await y.ask({ quick: { smart: true } }), { answer: { text: 'ok' } }); assert.deepStrictEqual(y.ai.quick.map((q) => [q.model, !!q.conf.thinkingConfig]), [['gemini-3-big', true], ['gemini-3-big', false]]);
});
test('nothing came of it: the tap is given back, and the person is told what it was: busy, or a video that cannot be read', async () => {
  for (const [a, want, models] of [[{ http: 429, day: true }, { status: 429, error: 'busy' }, 2], [{ http: 500 }, { status: 502, error: 'ai_failed' }, 2], [{ finish: 'SAFETY' }, { status: 422, error: 'unreadable' }, 2]]) {
    const x = helperOf(null, { on: false, quick: () => a }); assert.deepStrictEqual(await x.ask(), want); assert.strictEqual(x.ai.quick.length, models); assert.deepStrictEqual(x.ai.gives, [{ p_uid: U, p_kind: 'words' }]);
  }
  /* the video itself is the matter: asking another model would only take longer */
  const y = helperOf(null, { on: false, quick: () => ({ http: 400, say: 'The video is private' }) });
  assert.deepStrictEqual(await y.ask({ links: [{ url: 'https://www.youtube.com/watch?v=abcdefghijk', what: 'v' }], quick: { from: 0, to: 900 } }), { status: 422, error: 'unreadable' }); assert.strictEqual(y.ai.quick.length, 1);
  assert.ok(y.net.filter((n) => n[0] === 'log').every((n) => !/private|abcdefghijk|words\./.test(n[1])), 'the log says the kind of trouble, not what was asked');
});
test('with an assistant connected it takes over by itself when the instant road cannot: share used up, AI busy, video unreadable', async () => {
  for (const o of [{ share: { ok: false, why: 'mine', of: 12, left: 0 } }, { quick: () => ({ http: 429, day: true }) }, { quick: () => ({ http: 400, say: 'cannot read' }) }]) {
    const x = helperOf(() => ({ text: 'from the assistant' }), { quick: o.quick }); if (o.share) x.ai.share = o.share; x.ai.hold = true;
    const r = await x.ask(); assert.deepStrictEqual([r.status, r.waiting], [202, true]); assert.deepStrictEqual([x.ai.asks.length, x.ai.asks[0].prompt], [1, SPEC.prompt], 'its own words, not the ones for the app\'s AI');
    if (o.share) assert.strictEqual(x.ai.quick.length, 0, 'a used up share asks nobody at Google');
  }
});
test('the share is used up and nobody is connected: how many there were, when it fills again, and why; never "connect first"', async () => {
  const x = helperOf(() => ({ text: 'x' }), { on: false }); x.ai.share = { ok: false, why: 'mine', of: 12, used: 12, left: 0, member: false, owner: false, on: true, until: '2026-12-31T23:00:00Z' };
  assert.deepStrictEqual(await x.ask(), { status: 429, error: 'share_used', why: 'mine', of: 12, left: 0, until: '2026-12-31T23:00:00Z', member: false }); assert.strictEqual(x.ai.quick.length, 0);
  /* the counter does not answer: nobody is sent away for that */
  const y = helperOf(() => ({ text: 'x' }), { on: false, shareDown: true }); assert.deepStrictEqual(await y.ask(), { answer: { text: 'x' } });
});
test('big things never take the instant road: a voice, a batch the person sends on purpose', async () => {
  const x = helperOf(() => ({ text: 'x' }), { on: false });
  for (const spec of [{ kind: 'voice' }, { kind: 'write', quick: false }]) assert.deepStrictEqual(await x.ask(spec), { status: 428, error: 'connect_first' });
  assert.strictEqual(x.ai.quick.length, 0); assert.strictEqual(x.ai.takes.length, 0);
});
test('a YouTube video goes to the AI as itself with the seconds to watch; any other address is never passed on', async () => {
  const x = helperOf(() => ({ text: 'x' }), { on: false });
  await x.ask({ links: [{ url: 'https://www.youtube.com/watch?v=abcdefghijk', what: 'the video' }], quick: { prompt: 'Its own words.', from: 60, to: 360 } });
  assert.deepStrictEqual([x.ai.quick[0].links, x.ai.quick[0].prompt, x.ai.quick[0].conf.mediaResolution], [[{ url: 'https://www.youtube.com/watch?v=abcdefghijk', from: '60s', to: '360s' }], 'Its own words.', 'MEDIA_RESOLUTION_LOW']);
  assert.strictEqual((await x.ask({ links: [{ url: 'https://evil.example/x', what: 'v' }] })).error, 'ai_failed'); assert.strictEqual(x.ai.quick.length, 1);
});

/* ---------- the texts ---------- */
const KEY = { GEMINI_API_KEY: 'g' };
test('texts: up to 12 come back in one request, without an assistant; the run lies in the database for a phone that locked', async () => {
  const w = world(Object.assign({}, MAIN, { on: false, env: KEY })), r = await w.call('member', req(40));
  assert.strictEqual(r.status, 200, r.text); assert.deepStrictEqual(r.body.done.texts.map((x) => x.text), [G[0], G[6], G[4]], 'the same checks as before: its own, the spare, the second try');
  assert.strictEqual(w.ai.takes.length, 1, 'two questions, one of the share'); assert.strictEqual(w.ai.quick.length, 2); assert.strictEqual(w.ai.asks.length, 0);
  assert.deepStrictEqual(w.st.runs.map((x) => [x.id, x.status, x.subject]), [[RUN(40), 'done', UIDS.member]]);
  const again = await w.call('member', req(40)); assert.deepStrictEqual(again.body.done.texts, r.body.done.texts); assert.strictEqual(w.ai.takes.length, 1, 'the same Write a second time costs nothing');
});
test('texts: the phone locks while they are written: the same Write says it is running, the run says "run", then the texts are there', async () => {
  let go; const gate = new Promise((r) => { go = r; }), w = world({ on: false, env: KEY, fast: true, quick: async () => { await gate; return { drafts: [] }; } });
  const first = w.call('member', req(41)); for (let i = 0; i < 40 && !w.ai.quick.length; i++) await new Promise((r) => setImmediate(r));
  const second = await w.call('member', req(41)); assert.deepStrictEqual([second.status, second.body], [409, { error: 'running' }]);
  assert.deepStrictEqual((await w.call('member', { action: 'run', id: RUN(41) })).body.run.status, 'run'); assert.strictEqual(w.ai.takes.length, 1);
  /* asked while the last words are being written: held open, and the texts come with that very answer */
  const held = w.call('member', { action: 'run', id: RUN(41) }); go(); await first; assert.notStrictEqual((await held).body.run ? (await held).body.run.status : 'gone', 'run'); assert.notStrictEqual((await w.call('member', { action: 'run', id: RUN(41) })).body.run.status, 'run');
});
test('texts: the AI is busy: nothing is left behind, the tap is given back and the same Write may start again', async () => {
  let busy = true; const w = world(Object.assign({}, MAIN, { on: false, env: KEY })), real = w.ai.route; w.ai.route = (u, i) => (busy && /generativelanguage/.test(u) ? Promise.resolve(new Response('{"error":{"message":"Quota exceeded per day"}}', { status: 429 })) : real(u, i));
  const r = await w.call('member', req(42)); assert.deepStrictEqual([r.status, r.body], [429, { error: 'busy' }]); assert.strictEqual(w.st.runs.length, 0); assert.strictEqual(w.ai.gives.length, 1);
  busy = false; w.st.log.length = 0; assert.strictEqual((await w.call('member', req(42))).body.done.texts.length, 3);
});
test('texts: a batch for the person\'s own assistant (by:"own") may be 30, costs none of the share and is one job; more than 12 is only possible that way', async () => {
  const many = (n, o) => req(43, Object.assign({ kind: 'spoken', targets: [], n }, o)), W = ('bread juice cereal cookie cracker soda ketchup candy pasta chips yogurt muffin bagel sherbet waffle pancake granola syrup donut pretzel nacho burger pizza noodle risotto popcorn brownie custard pudding croissant lasagna taco ' +
      'neighbour sister uncle bus elevator garden window laptop bicycle umbrella mirror staircase pharmacy library balcony airport kettle sofa blanket guitar puppy lamp notebook river bridge market dentist printer jacket suitcase radio ticket').split(' '),
    T = (k) => { const p = (n) => W[(k * (2 * n + 1) + n * 9) % 64]; return [p(0) + ' ' + p(1) + ' met ' + p(2) + ' ' + p(3), p(4) + ' ' + p(5) + ' kept ' + p(6)]; },   /* nonsense on purpose: 32 texts that share next to no word */
    w = world({ env: KEY, brain: (ask) => ({ drafts: [...ask.prompt.matchAll(/^Slot (\d+)/gm)].map((m) => ({ slot: +m[1], cand: 1, map: 'a', point: 'p' + m[1], lines: T(+m[1]), outline: ['the shelf', 'the walk', 'what stayed: ' + m[1]], got: 'reading ' + m[1], twist: 'number ' + m[1] + ' changed', sense: 5, payoff: 5, niche: 5, safe: true, note: 'ok' })) }) });
  const big = await w.call('member', many(30, { by: 'own' })); assert.strictEqual(big.status, 202, big.text); assert.strictEqual(w.ai.quick.length, 0); assert.strictEqual(w.ai.takes.length, 0); assert.strictEqual(w.ai.asks.length, 1);
  assert.strictEqual([...w.ai.asks[0].prompt.matchAll(/^Slot \d+/gm)].length >= 30, true);
  assert.match(w.ai.asks[0].prompt, /ONE candidate \(cand 1\) for each slot is enough here/); assert.doesNotMatch(w.ai.asks[0].prompt, /Write 2 candidates/);
  /* the answer is in: a full stack in one go, all different */
  const got = await w.call('member', many(30, { by: 'own' })); assert.strictEqual(got.status, 200, got.text); assert.ok(got.body.done.texts.length >= 15, String(got.body.done.texts.length)); assert.strictEqual(w.ai.asks.length, 1, 'no second round');
  const v = world({ env: KEY, on: false }); const r = await v.call('member', Object.assign(many(30), { run: RUN(44) })); assert.strictEqual(r.events[0].data.n, 12, 'the instant road writes 12 at most');
});

/* ---------- the words of a video ---------- */
test('a member\'s YouTube link: watched at once, the first 15 minutes; a private video is said as that', async () => {
  const w = world({ on: false, env: KEY, quick: (a) => (/zzzzzzzzzzz/.test(a.links[0].url) ? { http: 400, say: 'private' } : { transcript: 'Welcome back.', onscreen: 'Part one' }) });
  const r = await w.call('member', { action: 'words', link: 'https://youtu.be/abcdefghijk' });
  assert.deepStrictEqual([r.status, r.body.transcript, r.body.onscreen, r.body.secs, r.body.transcribed], [200, 'Welcome back.', 'Part one', 900, true]); assert.deepStrictEqual(w.ai.quick[0].links[0], { url: 'https://www.youtube.com/watch?v=abcdefghijk', from: '0s', to: '900s' });
  const no = await w.call('member', { action: 'words', link: 'https://youtu.be/zzzzzzzzzzz' }); assert.deepStrictEqual([no.status, no.body.error], [422, 'yt_unreadable']);
});

/* ---------- the owner's queue: a long YouTube video in parts ---------- */
function queue(o) {
  const SB = 'https://sb.test', db = { tx_cfg: [{ id: 1, tick: 'T', busy_until: '2000-01-01T00:00:00Z', wait_until: null, wait_kind: null }], tx_jobs: [{ id: 'j1', owner: U, kind: 'links', status: 'working', total: 1, done: 0, failed: 0, note: '', title: '', source: '', what: 'long', cursor: null }],
    tx_items: [{ id: 1, job: 'j1', pos: 1, url: 'https://www.youtube.com/watch?v=abcdefghijk', platform: 'youtube', title: 'T', secs: o.secs || null, status: 'pending', how: '', text: '', next_at: 0, step: 300, tries: 0, error: '', vid: 'abcdefghijk' }], studio_ai_asks: [] };
  const ai = ownAi(o.own || (() => ({ text: 'own' })), { on: !!o.on, quick: o.quick }), json = (b, s = 200) => new Response(JSON.stringify(b), { status: s }); let h = null; const bg = [];
  const cond = (k, v) => { const i = v.indexOf('.'), op = v.slice(0, i), x = v.slice(i + 1); if (op === 'eq') return (r) => String(r[k]) === x; if (op === 'neq') return (r) => String(r[k]) !== x; if (op === 'lt') return (r) => String(r[k]) < x; if (op === 'gt') return (r) => Number(r[k]) > Number(x); if (op === 'not') { const f = cond(k, x); return (r) => !f(r); } if (op === 'in') return (r) => x.slice(1, -1).split(',').includes(String(r[k])); return () => true; };
  const env = { SUPABASE_URL: SB, SUPABASE_SERVICE_ROLE_KEY: 'sr', SUPABASE_ANON_KEY: 'an', GEMINI_API_KEY: 'k', GEMINI_MODEL: 'people,other' };
  const ctx = vm.createContext({ Deno: { env: { get: (k) => env[k] }, serve: (f) => { h = f; } }, Response, Request, Headers, URL, URLSearchParams, AbortSignal, TextEncoder, TextDecoder, Intl, setTimeout, clearTimeout, crypto: require('node:crypto').webcrypto, atob, btoa, console: { error() { }, log() { } }, EdgeRuntime: { waitUntil: (p) => { bg.push(p); } },
    fetch: async (u, i = {}) => { u = String(u); const m = await ai.route(u, i); if (m) return m; if (u.includes('/functions/v1/tx')) return json({}); if (u.includes('oembed')) return json({ title: 'T' });
      const t = /\/rest\/v1\/(\w+)/.exec(u)[1]; if (t === 'rpc') return json([]); const q = new URL(u).searchParams, hit = (r) => [...q].every(([k, v]) => ['select', 'order', 'limit', 'offset', 'or'].includes(k) || cond(k, v)(r)), rows = db[t] = db[t] || [];
      if ((i.method || 'GET') === 'GET') return json(rows.filter(hit)); if (i.method === 'PATCH') { const l = rows.filter(hit); l.forEach((r) => Object.assign(r, JSON.parse(i.body))); return json(l); } if (i.method === 'DELETE') { db[t] = rows.filter((r) => !hit(r)); return json([]); } return json([]); } });
  vm.runInContext(edgeSource('supabase/functions/tx/index.ts'), ctx);
  return { db, ai, it: db.tx_items[0], tick: async () => { const t = Date.now(); while (Date.now() - t < 2) await new Promise((r) => setTimeout(r, 1)); db.tx_cfg[0].busy_until = '2000-01-01T00:00:00Z'; const r = await h(new Request('https://f/x', { method: 'POST', headers: { 'x-tick': 'T', 'content-type': 'application/json' }, body: '{"action":"tick"}' })); assert.strictEqual(r.status, 200); await Promise.all(bg.splice(0)); } };
}
const run = async (q, n = 12) => { for (let i = 0; i < n && q.it.status === 'pending' && !q.db.tx_cfg[0].wait_until; i++) await q.tick(); };
test('the owner\'s queue: a video of 11 minutes is watched in parts of five, put together in order, and costs nobody\'s share; the people\'s own model comes last', async () => {
  const q = queue({ secs: 660, quick: (a) => ({ text: 'part ' + a.links[0].from + '-' + a.links[0].to }) }); await run(q);
  assert.deepStrictEqual([q.it.status, q.it.how, q.it.text], ['done', 'spoken', 'part 0s-300s\n\npart 300s-600s\n\npart 600s-660s']); assert.strictEqual(q.ai.takes.length, 0); assert.ok(q.ai.quick.every((a) => a.model === 'other')); assert.strictEqual(q.db.tx_jobs[0].status, 'done');
});
test('the owner\'s queue: too many words for one answer: smaller parts, nothing is lost; a video of unknown length ends where it ends', async () => {
  const q = queue({ secs: 300, quick: (a) => (parseInt(a.links[0].to, 10) - parseInt(a.links[0].from, 10) > 150 ? { cut: true, text: 'half a' } : { text: a.links[0].from }) }); await run(q);
  assert.deepStrictEqual([q.it.status, q.it.text, q.it.step], ['done', '0s\n\n150s', 150]);
  const z = queue({ quick: (a) => (a.links[0].from === '0s' ? { text: 'all of it' } : { http: 400, say: 'invalid offset' }) }); await run(z); assert.deepStrictEqual([z.it.status, z.it.text, z.it.error], ['done', 'all of it', '']);
});
test('the owner\'s queue: no free answers left: the queue rests until they are back and says so, no try is lost; with an assistant connected that one goes on instead', async () => {
  const q = queue({ secs: 200, quick: () => ({ http: 429, day: true }) }); await run(q); const c = q.db.tx_cfg[0], ms = Date.parse(c.wait_until) - Date.now();
  assert.deepStrictEqual([q.it.status, q.it.tries, c.wait_kind], ['pending', 0, 'reset']); assert.ok(ms > 0 && ms <= 25 * 3600e3);
  const o = queue({ secs: 200, on: true, quick: () => ({ http: 429, day: true }) }); await run(o); assert.deepStrictEqual([o.it.status, o.it.text], ['done', 'own']); assert.strictEqual(o.ai.asks.length, 1);
});
test('the knowledge chat is on the instant road, a batch for the assistant is not', async () => {
  assert.match(R('supabase/functions/knowledge/index.ts'), /kind: "question", quick: \{[^}]*smart: true/);
  assert.match(R('supabase/functions/studio-ai/run.ts'), /quick: k\.R\.by === "own" \? false : \{/);
});
