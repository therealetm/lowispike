'use strict';
/* 10 Dec 2026 (owner message 13: "I should be able to see what it's doing in the back end ... I can see the internal conversation that's
   going on ... There needs to be something that checks for logic"). The Studio's text engine run for real: supabase/functions/studio-ai
   (index.ts + engine.ts + run.ts, types stripped) against a pretend Supabase (PostgREST tables studio_runs / studio_blueprints, the
   limiter) and a pretend Gemini that answers with recorded server-sent events (thought summaries, then the JSON in small pieces).
   No network. The SSE parser here follows the rules of DATA_CONTRACTS "studio-ai write" (the phone's live-core.js follows the same). */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const { edgeSource } = require('./lib-edge-source.cjs');
/* changed 10 Dec 2026 (integration of studio-engine and studio-ui): the pretend world (Gemini, Supabase, the made-up creator) moved word for word into tests/lib-studio-engine-world.cjs, shared with tests/studio-contract.test.cjs */
const { SRC, J, json, UIDS, RUN, sseFeed, parseAll, G, CAT, BIZ, PILL, DOC, DIA, FIXED, LONG, judge, world, rest, POOL, ACCOUNT, req, MAIN, HOLES, ofType } = require('./lib-studio-engine-world.cjs');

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

/* 30 Dec 2026 (DECISIONS.md "the Creator Studio has no AI of its own"): everything from here to the SQL test was written for two Google
   models working in one long request (a stream, a hedge when one hung, a lighter model when one was busy, deadlines for the worker, a
   counter of calls). None of that exists any more: the person's own assistant writes, the request ends with 202 and the same request
   again brings the texts. Each test was rewritten in place to what the person is still promised (Before: is said in each). */
test('write: the run in order: start first, done last, every text after its passing verdict; off-niche, nonsense and medical drafts dropped; a no-punchline draft repaired; a spare fills a hole', async () => {
  /* Before: the same as one stream of server-sent events by two models */
  const w = world(MAIN);
  const r = await w.tap('member', req(1));
  assert.strictEqual(r.status, 200); assert.match(r.ct, /^application\/json/);
  assert.deepStrictEqual(r.waits.map(x => [x.status, x.body.waiting, x.body.ask, x.body.step]), [[202, true, RUN(1), 'write'], [202, true, RUN(1), 'fix']], 'twice "your assistant has it": the texts, then the one part without a good one');
  const evs = r.events, types = evs.map(e => e.type);
  assert.strictEqual(types[0], 'start'); assert.strictEqual(types[types.length - 1], 'done'); assert.strictEqual(types.filter(t => t === 'done').length, 1);
  assert.deepStrictEqual(evs.map(e => e.data.seq), evs.map((_e, i) => i + 1), 'seq counts 1, 2, 3 ... over all three requests');
  for (let i = 1; i < evs.length; i++) assert.ok(evs[i].data.t >= evs[i - 1].data.t, 't never goes back');
  assert.deepStrictEqual(J(evs[0].data), Object.assign({ seq: 1, t: evs[0].data.t }, { run: RUN(1), kind: 'broll', n: 3, lang: 'en', writer: '', editor: '' }), 'no model is named: there is none');
  const steps = ofType(evs, 'step').map(e => e.data.id + ':' + e.data.state);
  for (const s of ['start:ok', 'read:ok', 'you:ok', 'plan:ok', 'write:run', 'write:ok', 'check:ok', 'fix:run', 'fix:ok', 'pick:ok']) assert.ok(steps.includes(s), s + ' in ' + steps);
  assert.ok(steps.indexOf('read:ok') < steps.indexOf('plan:ok') && steps.indexOf('plan:ok') < steps.indexOf('write:run') && steps.indexOf('check:ok') < steps.indexOf('fix:run') && steps.indexOf('fix:ok') < steps.indexOf('pick:ok'));
  assert.ok(ofType(evs, 'example').length >= 3); assert.deepStrictEqual(Object.keys(ofType(evs, 'example')[0].data).filter(k => !['seq', 't'].includes(k)), ['i', 'id', 'who', 'views', 'pattern', 'beats', 'point', 'studied']);
  const plan = ofType(evs, 'plan')[0].data; assert.strictEqual(plan.slots.length, 5); assert.strictEqual(plan.spares, 2); assert.deepStrictEqual(plan.slots.map(s => s.target), ['r7:0', 'r7:1', 'r7:2', null, null]);
  /* while it waits the page already shows the plan, later also the texts that are there; what it showed is never taken back or said twice */
  const bare = l => J(l).map(e => { delete e.data.t; return e; });   /* its second may differ, its number (seq) never: the phone counts by that */
  for (const x of r.waits) assert.deepStrictEqual(bare(x.events), bare(evs.slice(0, x.events.length)), 'shown while waiting = the beginning of the run');
  assert.ok(r.waits[0].events.some(e => e.type === 'plan')); assert.strictEqual(ofType(r.waits[1].events, 'text').length, 2, 'two parts are on the page while the third is written again');
  /* every text after a passing verdict for exactly that draft */
  const written = {}; for (const e of evs) if (e.type === 'draft' || e.type === 'repair') written[e.data.slot + '.' + e.data.cand] = e.data.text;
  for (let i = 0; i < evs.length; i++) if (evs[i].type === 'text') {
    const t = evs[i].data.text, ok = evs.slice(0, i).some(e => e.type === 'verdict' && e.data.pass && written[e.data.slot + '.' + e.data.cand] === t);
    assert.ok(ok, 'text "' + t.slice(0, 30) + '" came after its passing verdict');
  }
  const done = evs[evs.length - 1].data, texts = done.texts.map(x => x.text).join('\n');
  for (const bad of [/cat picking your lap/, /market is crowded/, /doctors are expensive/, /didn't get diabetes/, /then i tried taking a 20 minute walk$/m]) assert.doesNotMatch(texts, bad);
  assert.deepStrictEqual(done.texts.map(x => [x.target, x.text]), [['r7:0', G[0]], ['r7:1', G[6]], ['r7:2', G[4]]], 'its own, the spare, the second try'); assert.deepStrictEqual(done.kept, []);
  assert.deepStrictEqual(Object.keys(done.texts[0]).slice(0, 11), ['slot', 'target', 'text', 'point', 'pattern', 'donor', 'score', 's', 'checked', 'reason', 'alts']);
  assert.ok(done.texts.every(x => x.checked === true));
  const vs = ofType(evs, 'verdict').map(e => e.data);
  assert.ok(vs.some(v => v.by === 'code' && v.fails.includes('fit')), 'the too-long repair failed in code');
  const cat = vs.find(v => v.slot === 1 && v.cand === 1); assert.strictEqual(cat.pass, false); assert.ok(cat.fails.includes('niche')); assert.strictEqual(cat.by, 'editor');
  const pill = vs.find(v => v.slot === 2 && v.cand === 1); assert.deepStrictEqual(pill.fails, ['payoff']);
  assert.ok(vs.find(v => v.slot === 3 && v.cand === 2).fails.includes('safe'));
  assert.deepStrictEqual(Object.keys(vs[0]).filter(k => !['seq', 't'].includes(k)), ['slot', 'cand', 'pass', 'score', 's', 'safe', 'got', 'same', 'fails', 'reason', 'by']);
  for (const k of ['run', 'texts', 'kept', 'dna', 'model', 'editor', 'calls', 'ms', 'drafts', 'passed', 'rewritten', 'dropped']) assert.ok(k in done, k);
  assert.strictEqual(done.rewritten, 1); assert.deepStrictEqual([done.calls, done.model, done.editor], [0, '', ''], 'the app itself called no model');
  /* nothing of the app's AI budget is touched, and the run row holds everything */
  assert.strictEqual(w.st.takes.length, 0); assert.strictEqual(w.st.google, 0); assert.strictEqual(w.ai.asks.length, 2);
  const row = w.st.runs.find(x => x.id === RUN(1)); assert.strictEqual(row.status, 'done'); assert.strictEqual(row.subject, UIDS.member); assert.strictEqual(row.uid, UIDS.member);
  assert.strictEqual(row.done.texts.length, 3); assert.ok(row.events.length > 20); assert.ok(row.events.every(e => typeof e.type === 'string' && e.seq > 0), 'stored events carry their type');
  assert.ok(row.donors.length === 3 && row.angles.length === 3); assert.ok(row.fails.niche >= 1);
  const nFail = Object.keys(row.fails).filter(k => k !== '_d').reduce((m, k) => m + row.fails[k], 0); assert.strictEqual(nFail, done.dropped);
  assert.ok(row.fails._d && Object.values(row.fails._d).every(x => x.ok + x.bad >= 1));
  /* the job explains itself: what it is for, the person's own words, the shape of the answer; never the texts to avoid */
  const a = w.ai.asks[0]; assert.deepStrictEqual([a.kind, a.step, a.uid, a.name], ['write', 'write', UIDS.member, RUN(1)]); assert.match(a.place, /text on screen of their clips/); assert.ok(a.title && a.lang === 'English' && a.format);
  assert.match(a.prompt, /THE CREATOR IN THEIR OWN WORDS/); assert.match(a.prompt, /I lost weight cooking at home/); assert.match(a.prompt, /THEN CHECK YOURSELF/);
  for (const l of w.st.log) assert.doesNotMatch(l.prompt, /old one/, l.kind + ' prompt has no avoid text');
});

test('write: a no-punchline draft is written again and lands; a part that never gets a good one keeps its text, and the run says so', async () => {
  /* Before: "the Editor out (every model fails)": texts came back unchecked. Nothing comes back unchecked any more (next test). */
  const w = world(HOLES), r = await w.tap('member', req(3)), done = r.events[r.events.length - 1].data;
  assert.deepStrictEqual(done.texts.map(x => [x.target, x.text]), [['r7:0', G[0]], ['r7:1', FIXED]], 'the no-punchline draft was rewritten once and now lands');
  assert.deepStrictEqual(done.kept, ['r7:2']); assert.ok(ofType(r.events, 'step').some(e => e.data.id === 'kept' && e.data.state === 'warn' && e.data.p.parts[0] === 3));
  const vs = ofType(r.events, 'verdict').map(e => e.data); assert.ok(vs.some(v => v.by === 'code' && v.fails.includes('fit'))); assert.ok(vs.some(v => v.by === 'code' && v.fails.includes('fragment')));
  assert.ok(done.texts[1].alts.length >= 1, 'the second good rewrite is an instant alternative for ↻');
  assert.match(w.st.log[1].prompt, /REWRITE exactly these/); assert.match(w.st.log[1].prompt, /magic pill/, 'it gets the failed drafts and why they failed'); assert.strictEqual(w.ai.asks.length, 2, 'never a third job');
});

test('write: an assistant that does not say what its drafts are worth: nothing is presented as checked, every part keeps its text', async () => {
  const w = world({ brain: (_a, kind) => ({ drafts: [1, 2, 3].map(k => ({ slot: k, cand: 1, point: 'p', lines: G[kind === 'fix' ? k + 3 : k].split('\n') })) }) });
  const r = await w.tap('member', req(4)), done = r.events[r.events.length - 1].data;
  assert.strictEqual(r.status, 200); assert.deepStrictEqual(done.texts, []); assert.deepStrictEqual(done.kept, ['r7:0', 'r7:1', 'r7:2']);
  assert.ok(ofType(r.events, 'error').some(e => e.data.error === 'ai_failed')); assert.strictEqual(w.st.runs[0].status, 'fail');
  /* and such an answer does not even get this far: the shape its door asks for names every one of these fields (studio-mcp studio_answer) */
  const { ENG_OWN } = (() => { const E = {}; vm.runInNewContext(edgeSource('supabase/functions/studio-ai/engine.ts') + '\nOUT.ENG_OWN=ENG_OWN;', { OUT: E, crypto: require('node:crypto').webcrypto, TextEncoder }); return E; })();
  for (const k of ['slot', 'point', 'lines', 'got', 'twist', 'sense', 'payoff', 'niche', 'safe']) assert.ok(ENG_OWN.properties.drafts.items.required.includes(k), k);
});

test('write: the assistant cannot do it: its reason comes back once, the run is closed as failed, no other AI steps in; when only the second job fails, the texts that are there stay', async () => {
  /* Before: a busy model handed over to the next one ("lighter model"), and a deadline skipped the rewrite */
  const w = world(Object.assign({}, MAIN, { cannot: () => 'too many videos to read today' })), r = await w.tap('member', req(5));
  assert.strictEqual(r.status, 502); assert.deepStrictEqual(r.body, { error: 'helper_failed', why: 'too many videos to read today' });
  assert.strictEqual(w.ai.asks.length, 1); assert.strictEqual(w.st.google, 0, 'no silent way round'); assert.strictEqual(w.st.runs[0].status, 'fail');
  const f = world(Object.assign({}, MAIN, { cannot: (step) => step === 'fix' ? 'no' : '' })), r2 = await f.tap('member', req(6)), done = r2.events[r2.events.length - 1].data;
  assert.strictEqual(r2.status, 200); assert.strictEqual(done.texts.length, 2); assert.deepStrictEqual(done.kept, ['r7:2']); assert.strictEqual(f.st.runs[0].status, 'done'); assert.strictEqual(f.st.google, 0);
});

test('write: the assistant\'s line is full, or it had enough for today: said as that, and nothing is left behind', async () => {
  /* Before: a per-minute limit of the model was waited out once */
  for (const [refuse, error] of [['full', 'helper_full'], ['day', 'helper_day']]) {
    const w = world(MAIN); w.ai.refuse = refuse; const r = await w.call('member', req(19));
    assert.strictEqual(r.status, 429); assert.deepStrictEqual(r.body, { error }); assert.strictEqual(w.st.runs.length, 0); assert.strictEqual(w.ai.asks.length, 0);
    w.ai.refuse = null; assert.strictEqual((await w.tap('member', req(19))).status, 200, 'the same tap works a moment later');
  }
});

test('write: while nobody has answered yet, the same request says 202 with the plan as often as it is asked, and there is one job, not many', async () => {
  /* Before: a call that hung was hedged with a second model after some seconds */
  const w = world(Object.assign({}, MAIN, { hold: true })), a = await w.call('member', req(21)), b = await w.call('member', req(21)), c = await w.call('member', { action: 'run', id: RUN(21) });
  assert.deepStrictEqual([a.status, b.status, c.status], [202, 202, 200]); assert.strictEqual(c.body.run.status, 'run'); assert.strictEqual(c.body.run.done, null);
  assert.ok(a.events.some(e => e.type === 'plan')); assert.deepStrictEqual(J(b.events), J(a.events)); assert.deepStrictEqual(J(c.events), J(a.events), 'the same plan each time, not a new one');
  assert.strictEqual(w.ai.asks.length, 1); assert.strictEqual(w.st.runs.length, 1); assert.strictEqual(w.st.runs[0].status, 'run');
  await w.ai.work(); w.ai.hold = false; const r = await w.tap('member', req(21)); assert.strictEqual(r.body.done.texts.length, 3); assert.strictEqual(w.ai.asks.length, 2);
});

test('write: there is no deadline: an answer that comes hours later still lands in its parts', async () => {
  /* Before: the whole run was cut off after 110 s and every part kept its text */
  const w = world(Object.assign({}, MAIN, { hold: true })); await w.call('member', req(22));
  const row = w.st.runs[0]; row.updated_at = new Date(Date.now() - 6 * 3600e3).toISOString(); row.created_at -= 6 * 3600e3;
  assert.strictEqual((await w.call('member', { action: 'run', id: RUN(22) })).body.run.status, 'run', 'still on its way, not "failed"');
  await w.ai.work(); w.ai.hold = false; w.ai.later = false;
  const r = await w.call('member', { action: 'run', id: RUN(22) }); assert.strictEqual(r.body.run.status, 'done'); assert.strictEqual(r.body.run.done.texts.length, 3); assert.strictEqual(w.st.runs[0].status, 'done');
});

test('write: no request stays open while the assistant works, and a later request goes on from the stored plan instead of planning again', async () => {
  /* Before: a run had to end before its worker did (150 s) */
  const w = world(Object.assign({}, MAIN, { hold: true })), t = Date.now(); assert.strictEqual((await w.call('member', req(17))).status, 202); assert.ok(Date.now() - t < 3000);
  const seen = w.st.fetches.length; await w.ai.work(); const r = await w.call('member', req(17, { pool: [], ask: 'something else', account: {} }));
  assert.strictEqual(r.status, 202, 'the second job'); const later = w.st.fetches.slice(seen); await w.ai.work();
  assert.ok(!later.some(u => /studio_blueprints/.test(u)) && !later.some(u => /donors,angles/.test(u)), 'nothing is read again to plan: ' + later.join(' '));
  assert.match(w.st.log[1].prompt, /I lost weight cooking at home/, 'the plan and the creator are those of the tap itself');
});

test('run: a run from before 30 Dec 2026 that was cut off still gives back what it had made: done rebuilt from the stored texts, the rest kept, error "timeout"', async () => {
  const w = world(MAIN), id = RUN(18), old = new Date(Date.now() - 60000).toISOString();
  const T1 = { slot: 1, target: 'r7:0', text: G[0], point: 'p', pattern: 'reframe', donor: { id: 'V1', who: '@made.up', views: 1 }, score: 44, s: {}, checked: true, reason: 'Sharp.', alts: [] };
  const events = [{ type: 'start', seq: 1, t: 0, run: id, kind: 'broll', n: 3, lang: 'en', writer: 'm1', editor: 'm1' },
    { type: 'plan', seq: 2, t: 900, slots: [{ slot: 1, target: 'r7:0' }, { slot: 2, target: 'r7:1' }, { slot: 3, target: 'r7:2' }, { slot: 4, target: null }], spares: 1 },
    { type: 'verdict', seq: 3, t: 30000, slot: 1, cand: 1, pass: true }, Object.assign({ type: 'text', seq: 4, t: 30001 }, T1)];
  w.st.runs.push({ id, subject: UIDS.member, uid: UIDS.member, status: 'run', events, done: null, created_at: Date.now() - 190000, updated_at: old });   /* 30 Dec 2026, evening: older than an instant run can last */
  const r = await w.call('member', { action: 'run', id });
  assert.strictEqual(r.body.run.status, 'done'); assert.deepStrictEqual(J(r.body.run.done.texts), [T1]); assert.deepStrictEqual(r.body.run.done.kept, ['r7:1', 'r7:2']);
  const ev = r.body.run.events; assert.deepStrictEqual(ev.slice(-2).map(e => e.type), ['error', 'done']); assert.strictEqual(ev[ev.length - 2].error, 'timeout'); assert.strictEqual(ev[ev.length - 1].seq, 6);
  assert.strictEqual(w.ai.asks.length, 0, 'asking how a run stands gives the assistant no work');
  /* changed 30 Dec 2026: the same Write again is a new job for the assistant under the same id (before: 409 while a heartbeat was fresh) */
  const again = await w.tap('member', req(18)); assert.strictEqual(again.status, 200); assert.strictEqual(again.body.done.texts.length, 3); assert.strictEqual(w.st.runs.filter(x => x.id === id).length, 1);
});

test('write: Stop takes the job back from the assistant, the row says "stop", and an answer that still comes goes nowhere', async () => {
  /* Before: Stop was read between two model calls */
  const w = world(Object.assign({}, MAIN, { hold: true })); await w.call('member', req(7));
  const s = await w.call('member', { action: 'stop', id: RUN(7) }); assert.deepStrictEqual(s.body, { ok: true });
  assert.deepStrictEqual(w.ai.stops, [RUN(7)]); assert.strictEqual(w.st.runs.find(x => x.id === RUN(7)).status, 'stop');
  await w.ai.work(); assert.strictEqual(w.st.log.length, 0, 'the assistant was not kept busy with it');
  const r = await w.call('member', req(7)); assert.strictEqual(r.status, 200); assert.deepStrictEqual(r.body.done.texts, []); assert.strictEqual(w.st.runs.find(x => x.id === RUN(7)).status, 'stop');
  /* stopped during the second job: the two parts that were ready stay */
  const m = world(MAIN); m.ai.later = true; await m.call('member', req(8)); m.ai.hold = true; const mid = await m.call('member', req(8)); assert.strictEqual(ofType(mid.events, 'text').length, 2); await m.call('member', { action: 'stop', id: RUN(8) });
  await m.ai.work(); assert.strictEqual(m.st.log.length, 1);
  assert.strictEqual((await w.call('member', { action: 'stop', id: 'nope' })).status, 400); assert.strictEqual((await w.call(null, { action: 'stop', id: RUN(7) })).status, 401);
});

test('write: the same run id again gives the same answer and no new job; someone else\'s run id is refused', async () => {
  /* Before: also stream:false (every answer is plain JSON now) and 409 for a running id (it answers 202 and goes on with the same job) */
  const w = world(MAIN);
  const r = await w.tap('member', req(9, { stream: false }));
  assert.strictEqual(r.status, 200); assert.match(r.ct, /json/); assert.strictEqual(r.body.ok, true); assert.strictEqual(r.body.run, RUN(9));
  assert.strictEqual(r.body.done.texts.length, 3); assert.strictEqual(r.body.events[0].type, 'start'); assert.strictEqual(r.body.events[r.body.events.length - 1].type, 'done');
  const jobs = w.ai.asks.length, again = await w.call('member', req(9));
  assert.strictEqual(again.status, 200); assert.deepStrictEqual(again.body.done, r.body.done); assert.strictEqual(again.body.events.length, r.body.events.length); assert.strictEqual(w.ai.asks.length, jobs, 'no new job');
  w.st.runs.push({ id: RUN(11), subject: UIDS.other, status: 'done', events: [], done: {}, created_at: Date.now(), updated_at: new Date().toISOString() });
  assert.strictEqual((await w.call('member', req(11))).status, 400, 'someone else\'s run id is refused'); assert.strictEqual(w.ai.asks.length, jobs);
});

test('run: a phone that slept, or an app that was closed, gets its texts; only its own; a run with nothing in it reads as "fail"', async () => {
  const w = world(MAIN);
  await w.call('member', req(12));   /* the phone is closed here: the texts were never fetched */
  const wait = await w.call('member', { action: 'run', id: RUN(12) }); assert.strictEqual(wait.body.run.status, 'run', 'the second job is on its way'); assert.strictEqual(ofType(wait.events, 'text').length, 2);
  const r = await w.call('member', { action: 'run', id: RUN(12) });
  assert.strictEqual(r.status, 200); assert.strictEqual(r.body.run.status, 'done'); assert.strictEqual(r.body.run.done.texts.length, 3); assert.strictEqual(r.body.run.events[0].type, 'start');
  assert.strictEqual((await w.call('owner', { action: 'run', id: RUN(12) })).status, 404, 'the owner subject is not this member');
  assert.strictEqual((await w.call(null, { action: 'run', id: RUN(12) })).status, 401);
  w.st.runs.push({ id: RUN(13), subject: UIDS.member, status: 'run', events: [], done: null, created_at: Date.now() - 600000, updated_at: new Date(Date.now() - 600000).toISOString() });
  assert.strictEqual((await w.call('member', { action: 'run', id: RUN(13) })).body.run.status, 'fail');
});

test('write: the gate: bad request 400, signed out 401, not a member 403, nobody connected 428 (nothing written or sent before it)', async () => {
  /* Before: also no key 503 and the day's limit 429. 30 Dec 2026, evening (DECISIONS.md "instant things: the app's own AI again"): this world has no key, so a run goes to the person's assistant; with a key the instant road is tests/instant-ai-20261230.test.cjs. */
  const w = world(MAIN);
  assert.deepStrictEqual((await w.call('member', Object.assign(req(14), { run: 'x' }))).body, { error: 'bad_request' });
  assert.strictEqual((await w.call('member', Object.assign(req(14), { targets: [] }))).status, 400);
  assert.deepStrictEqual((await w.call(null, req(14))).body, { error: 'sign_in' });
  assert.deepStrictEqual((await w.call('other', req(14))).body, { error: 'members_only' });
  assert.strictEqual(w.st.takes.length, 0); assert.strictEqual(w.st.log.length, 0);
  /* nobody is connected: the connect page's answer, never another AI; the same tap goes on under the same id once somebody is */
  const off = world(Object.assign({}, MAIN, { on: false, env: {} })), l = await off.call('member', req(14));
  assert.strictEqual(l.status, 428); assert.deepStrictEqual(l.body, { error: 'connect_first' }); assert.strictEqual(off.st.runs.length, 0, 'no run row'); assert.strictEqual(off.st.google, 0, 'no key, no other AI');
  off.ai.on = true; assert.strictEqual((await off.tap('member', req(14))).body.done.texts.length, 3); assert.strictEqual(off.st.google, 0); assert.strictEqual(off.st.takes.length, 0);
  /* the owner is no exception */
  const own = world(Object.assign({}, MAIN, { on: false })); assert.strictEqual((await own.call('owner', req(15))).status, 428);
});

test('write, spoken: n lines on screen, each with an outline that ends on the point; its own check judges the payoff in the outline', async () => {
  const w = world({ drafts: { 1: [G[4], G[1]], 2: [G[2], G[3]] } });
  const r = await w.tap('member', req(16, { kind: 'spoken', n: 2, targets: [] }));
  const done = r.events[r.events.length - 1].data;
  assert.strictEqual(done.texts.length, 2); assert.ok(done.texts.every(t => t.target === null && Array.isArray(t.outline) && t.outline.length >= 2));
  const a = w.ai.asks[0]; assert.match(a.place, /read out on camera/); assert.match(a.prompt, /TALKING short videos/); assert.match(a.prompt, /at most 25/); assert.match(a.prompt, /or the outline's last beat/, 'the twist may sit in the outline');
});

test('study: the structures worked out before stay in use for everyone; no new ones are made, for nobody', async () => {
  /* Before: the owner's compute:true had a model study the rest */
  const w = world({});
  const m = await w.call('member', { action: 'study', pool: POOL });
  assert.strictEqual(m.status, 200); assert.deepStrictEqual(m.body.bps, {}); assert.strictEqual(m.body.missing.length, 5); assert.strictEqual(m.body.studied, 0);
  const E = {}; vm.runInNewContext(edgeSource('supabase/functions/studio-ai/engine.ts') + '\nOUT.key=engKey;OUT.trim=engTrimEx;OUT.norm=engNormBp;', { OUT: E, crypto: require('node:crypto').webcrypto, TextEncoder });
  const k1 = await E.key(E.trim(POOL[0])); assert.match(k1, /^bp1:[0-9a-f]{64}$/);
  w.st.bps[k1] = { kind: 'bp', model: 'm', data: J(E.norm({ lines: POOL[0].screen.split('\n'), pattern: 'reframe', beats: [{ role: 'hook', text: 'a' }, { role: 'payoff', text: 'b' }], template: '', skeleton: [], point: 'kindness', mechanism: '', transferable: true }, { fmt: 'text', screen: POOL[0].screen, hook: '', transcript: '' })) };
  for (const who of ['owner', 'member']) { const o = await w.call(who, { action: 'study', pool: POOL, compute: true }); assert.strictEqual(o.body.studied, 0); assert.strictEqual(o.body.bps.V1.pattern, 'reframe'); assert.strictEqual(o.body.missing.length, 4); }
  assert.strictEqual(w.ai.asks.length, 0); assert.strictEqual(w.st.google, 0); assert.strictEqual(w.st.takes.length, 0);
  /* and a run uses it: the example is marked as studied and its point reaches the job */
  const r = await w.tap('member', req(23)); assert.ok(ofType(r.events, 'example').some(e => e.data.id === 'V1' && e.data.studied && e.data.point === 'kindness')); assert.match(w.ai.asks[0].prompt, /kindness/);
});

test('fill also returns the video\'s real views (itemStruct.stats.playCount), read once: the second request does not open the page again', async () => {
  const page = '<html><script id="__UNIVERSAL_DATA_FOR_REHYDRATION__" type="application/json">' + JSON.stringify({ __DEFAULT_SCOPE__: { 'webapp.video-detail': { itemInfo: { itemStruct: { stats: { playCount: 2100000 }, video: { playAddr: 'https://v.example/x.mp4' } } } } } }) + '</script></html>';
  let opened = 0; const w = world({ brain: (a, kind) => kind === 'fill' ? { transcript: '', hook: 'h', strategy: ['s1', 's2', 's3'], why: 'y' } : null, web: (u) => /v\.example/.test(u) ? new Response('no', { status: 403 }) : (opened++, new Response(page, { status: 200 })) });
  const r = await w.tap('owner', { action: 'fill', link: 'https://www.tiktok.com/@made_up/video/1', lang: 'en', ask_id: RUN(30), ui: 'en' });
  assert.strictEqual(r.status, 200, JSON.stringify(r.body)); assert.strictEqual(r.waits.length, 1); assert.strictEqual(r.body.views, 2100000); assert.strictEqual(r.body.transcribed, false); assert.strictEqual(r.body.hook, 'h');
  for (const k of ['ok', 'meta', 'transcript', 'transcribed', 'hook', 'strategy', 'why']) assert.ok(k in r.body, k);
  const n = opened; await w.call('owner', { action: 'fill', link: 'https://www.tiktok.com/@made_up/video/1', lang: 'en', ask_id: RUN(30), ui: 'en' }); assert.strictEqual(opened, n); assert.strictEqual(w.st.google, 0);
});

test('the planted texts of the old self-test: the five bad ones never become a text, whatever part they are written for; the three good ones do', async () => {
  /* Before: "selftest v2", a deploy check on the live model. There is no model to test any more: the action is gone, the texts stay as a check here. */
  const src = fs.readFileSync(path.join(__dirname, 'studio-legacy-writer.ts'), 'utf8'), P = [...src.slice(src.indexOf('export const PLANTED')).matchAll(/bad: (true|false), text: "([^"]+)"/g)].map(m => ({ bad: m[1] === 'true', text: m[2].replace(/\\n/g, '\n') }));
  assert.deepStrictEqual([P.filter(x => x.bad).length, P.filter(x => !x.bad).length], [5, 3]);
  const bad = P.filter(x => x.bad).map(x => x.text), good = P.filter(x => !x.bad).map(x => x.text), T = Array.from({ length: 3 }, (_v, i) => ({ id: 'r7:' + i, sec: 12, text: '' }));
  const w = world({ drafts: { 1: [bad[0], good[0]], 2: [bad[1], good[1]], 3: [bad[2], good[2]], 4: [bad[3], bad[4]], 5: [bad[4], bad[0]] } }), r = await w.tap('member', req(24, { targets: T, avoid: [] })), done = r.events[r.events.length - 1].data;
  assert.deepStrictEqual(done.texts.map(x => x.text), good); for (const x of done.texts) for (const alt of x.alts || []) assert.ok(!bad.includes(alt.text));
  assert.strictEqual((await w.call(null, { action: 'selftest', v: 2 }, { 'x-tick': 'T1' })).body.error, 'bad_action'); assert.strictEqual(w.st.google, 0);
});

test('captions and spoken (installed app versions): without a key they go to the person\'s own assistant too, and then need the name of the tap; the key and the models are known in helper.ts alone', async () => {
  /* Before: the old writer with its own model stayed for installed app versions */
  const w = world({ brain: (a) => a.kind === 'write' && !/Slot 1/.test(a.prompt) ? { texts: [G[1]] } : null }), b = { action: 'captions', brief: 'I cook.', clips: [{ sec: 8 }], lang: 'en' };
  const o = await w.call('member', b); assert.strictEqual(o.status, 409); assert.deepStrictEqual(o.body, { error: 'app_old' }); assert.strictEqual(w.ai.asks.length, 0);
  const r = await w.tap('member', Object.assign({ ask_id: RUN(31), ui: 'en' }, b)); assert.strictEqual(r.status, 200, r.text); assert.deepStrictEqual(r.body.texts, [G[1]]); assert.ok(!w.st.runs.length, 'no run row for the old action'); assert.strictEqual(w.st.google, 0); assert.strictEqual(w.st.takes.length, 0);
  const src = fs.readFileSync(path.join(__dirname, '../supabase/functions/studio-ai/index.ts'), 'utf8');
  assert.match(src, /if \(body\.action === "captions"\) \{\n\s+const w = await who\(req, "captions"\);/); assert.ok(src.indexOf('body.action === "write"') < src.lastIndexOf('return out(req, 400, { error: "bad_action" });'));
  for (const f of ['index.ts', 'engine.ts', 'run.ts', 'write.ts', 'helper.ts']) { const t = fs.readFileSync(path.join(__dirname, '../supabase/functions/studio-ai', f), 'utf8'); if (f !== 'index.ts') assert.doesNotMatch(t, /from "\.\/index\.ts"/, f + ' never imports index.ts'); assert.doesNotMatch(t, /^\s*(enum|namespace)\s/m); if (f !== 'helper.ts') assert.doesNotMatch(t, /generativelanguage|GEMINI_/, f + ' knows no model and no key (30 Dec 2026, evening: helper.ts does)'); }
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
