'use strict';
/* 10 Dec 2026 (owner message 13, integration of studio-engine and studio-ui): the phone and the server speak the same contract.
   The phone's studio/live-core.js + studio/live.js (tests/lib-studio-live.cjs) run against the REAL studio-ai server code
   (index.ts + engine.ts + run.ts in a pretend Supabase, tests/lib-studio-engine-world.cjs; since 30 Dec 2026 with the person's own
   assistant instead of a pretend Gemini). No network.
   What broke before this file existed: the server stores its events flat ({type, seq, t, ...payload}) in the JSON answer, the 200
   replay and the "run" answer, while the phone only read {type, data}: JSON mode, a lost stream, a finished run id and a dead run
   all landed nothing. And "like @handle" never matched, because the phone sent the whole creator line ("Name @handle") as who. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const W = require('./lib-studio-engine-world.cjs'), LH = require('./lib-studio-live.cjs');
const C = require('../studio/live-core.js');
const RUN_SRC = fs.readFileSync(path.join(__dirname, '../supabase/functions/studio-ai/run.ts'), 'utf8');
const ENG_SRC = fs.readFileSync(path.join(__dirname, '../supabase/functions/studio-ai/engine.ts'), 'utf8');
const TARGETS = [{ id: 'r7:0', sec: 10, text: 'old one' }, { id: 'r7:1', sec: 10, text: '' }, { id: 'r7:2', sec: 7, text: '' }];
const runOpts = (o) => Object.assign({ kind: 'broll', targets: TARGETS, account: W.ACCOUNT, pool: W.POOL, avoid: [], rollId: 'r7', sig: 'S1' }, o || {});
const texts = (h) => h.got.map((x) => x.d.target + '=' + x.d.text);
const listOf = (src, re) => Array.from(new Set([...src.matchAll(re)].map((m) => m[1])));
const arr = (name) => JSON.parse(new RegExp('export const ' + name + ' = (\\[[^\\]]*\\])').exec(ENG_SRC)[1]);

test('every event type, step id, reason, pattern and beat the server can send has the phone\'s own EN/DE/ES words', () => {
  const types = listOf(RUN_SRC, /runEmit\(log, "(\w+)"/g).concat(/step === "fix" \? "repair" : "draft"/.test(RUN_SRC) ? ['repair', 'draft'] : []);
  assert.ok(types.length >= 10, types.join()); /* 30 Dec 2026: "thought" is gone (no model of the app thinks aloud any more); the phone still reads it in old runs */ assert.ok(C.TYPES.includes('thought'));
  for (const t of types) assert.ok(C.TYPES.includes(t), 'event type ' + t);
  const steps = listOf(RUN_SRC, /runStep\(log, "(\w+)"/g).concat(listOf(ENG_SRC, /case "(\w+)": return/g)).filter((x, i, a) => a.indexOf(x) === i);
  assert.ok(steps.length >= 17, steps.join());
  assert.ok(/runStep\(log, "only", wish\.only\.ok \? "ok" : "warn"/.test(RUN_SRC), '"only" is ok or warn');
  for (const id of steps) for (const L of [0, 1, 2]) {
    assert.ok(C.STEPS[id] && C.STEPS[id][L], 'step ' + id + ' lang ' + L);
    const words = C.stepText(id, { n: 2, parts: [1, 2], who: '@x', niche: 'n', wish: 'w', topic: 't', mix: { reframe: 2 }, s: 5, ok: 1, bad: 1, d: 0, handle: '@x' }, ['en', 'de', 'es'][L], 'SERVER WORDS', 'ok');
    assert.ok(words && words !== 'SERVER WORDS' && !/\{\w+\}/.test(words), id + ': ' + words);
  }
  for (const code of arr('ENG_CODES')) assert.ok(C.REASONS[code], 'reason ' + code);
  for (const p of arr('ENG_PATTERNS')) assert.ok(C.PATTERNS[p], 'pattern ' + p);
  for (const b of arr('ENG_ROLES')) assert.ok(C.BEATS[b], 'beat ' + b);
  const HELP = fs.readFileSync(path.join(__dirname, '../supabase/functions/studio-ai/helper.ts'), 'utf8');
  for (const e of ['ai_failed', 'timeout', 'stopped', 'connect_first', 'helper_failed', 'helper_full', 'helper_day', 'app_old']) { assert.ok(new RegExp('"' + e + '"').test(RUN_SRC + HELP), 'server error ' + e); assert.ok(C.ERRORS[e] && C.ERRORS[e].length === 3, 'phone error ' + e); }   /* 30 Dec 2026: + what the person's own assistant can answer; "busy" was the app's model */
  /* the words follow the state: "Studied 2", not "Studying 2" once it is done; a "like @x" with too few videos says so */
  assert.strictEqual(C.stepText('study', { n: 2 }, 'en', '', 'ok'), 'Studied 2 new ones');
  assert.strictEqual(C.stepText('study', { n: 1 }, 'de', '', 'run'), 'Lerne 1 neues kennen (nur beim ersten Mal)');
  assert.strictEqual(C.stepText('only', { who: '@x', n: 1 }, 'en', '', 'warn'), 'Too few videos from @x (1): learning from all');
  assert.strictEqual(C.stepText('kept', { parts: [2] }, 'en', '', 'warn'), '1 part kept its text: nothing good enough');
});

test('the request the phone builds is one the server takes: run id, kinds, targets, caps', () => {
  const body = C.payloadOf({ kind: 'broll', targets: TARGETS, account: W.ACCOUNT, pool: W.POOL, run: C.uuid(), lang: 'de', ui: 'es' });
  assert.match(body.run, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  for (let i = 0; i < 200; i++) assert.match(C.uuid(), /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.deepStrictEqual([body.action, body.v, body.kind, body.lang, body.ui], ['write', 1, 'broll', 'de', 'es']);
  const sp = C.payloadOf({ kind: 'spoken', n: 40, account: {}, pool: [] }); assert.strictEqual(sp.n, 12); assert.strictEqual(sp.targets, undefined);
});

/* 30 Dec 2026 (DECISIONS.md "the Creator Studio has no AI of its own"): the tests from here on ran the phone against a stream of two
   Google models. Now the phone's own helper (studio/helper.js, the real one) stands in between: 202 "your assistant has it", it
   watches, and sends the same request again. Each test keeps its promise in the new flow (Before: in each, where it changed). */
const pair = (w, o) => LH.harness(Object.assign({ server: (b) => w.raw('member', b), door: w.door('member') }, o || {}));
test('a Write: the texts of the person\'s own assistant land on their parts and fill the Live window (drafts, checks, steps, the folded summary)', async () => {
  /* Before: the same, as a stream */
  const w = W.world(W.MAIN), h = pair(w);
  h.LV.run(runOpts());
  assert.ok(await h.wait(() => h.ends.length, 20000), 'the run ended');
  const body = h.calls[0].body; assert.strictEqual(body.ask_id, body.run, 'the run\'s id is the name of the tap'); assert.strictEqual(body.ui, 'en');
  assert.deepStrictEqual(h.calls.map((c) => c.body.action), ['write', 'write', 'write'], 'asked, again after the first job, again after the second'); assert.ok(h.calls.every((c) => c.body.ask_id === body.run));
  assert.deepStrictEqual(h.got.map((x) => x.d.target), ['r7:0', 'r7:1', 'r7:2']);
  for (const x of h.got) { assert.ok(x.d.text && x.d.point && x.d.pattern && x.d.donor && typeof x.d.score === 'number' && x.d.checked === true, JSON.stringify(x.d)); assert.ok(!/cat picking|market is crowded|doctors are expensive|didn't get diabetes/.test(x.d.text), 'a planted bad draft never lands: ' + x.d.text); }
  const vm = h.LV.state().vm;
  assert.strictEqual(vm.state, 'ok'); assert.strictEqual(vm.final.run, body.run);
  const ids = vm.steps.map((s) => s.id); for (const id of ['start', 'read', 'you', 'plan', 'write', 'check', 'fix', 'pick']) assert.ok(ids.includes(id), id + ' in ' + ids);
  assert.strictEqual(new Set(ids).size, ids.length, 'what was shown while waiting is not shown twice: ' + ids);
  assert.ok(vm.steps.every((s) => s.state !== 'run'), 'no step left spinning');
  const kids = vm.steps.flatMap((s) => s.kids);
  assert.ok(kids.some((k) => k.role === 'writer') && kids.some((k) => k.role === 'editor' && k.ok) && kids.some((k) => k.role === 'editor' && !k.ok), 'the drafts and their ✓ / ✕ lines');
  assert.ok(kids.some((k) => k.role === 'example' && /@made/.test(k.text)), 'the viral videos it learns from');
  assert.match(C.doneRow(vm, 'en'), /^✓ 3 new texts · 1 on the second try · \d+\ss$/); // changed 10 Dec 2026 (review of owner message 13): kept / second try, no "0 rewritten"
  const kept = JSON.parse(h.store['lowi.studio.run.v1']); assert.strictEqual(kept.done, true); assert.strictEqual(kept.id, body.run);
  assert.strictEqual(w.st.google, 0); assert.strictEqual(w.st.takes.length, 0); assert.strictEqual(w.ai.asks.length, 2);
});

test('while the assistant works the page already shows the plan, then the parts that are ready (a phone without getReader too)', async () => {
  /* Before: stream:false, the events of one JSON answer */
  const w = W.world(Object.assign({}, W.MAIN, { hold: true })), h = pair(w, { noStream: true });
  h.LV.run(runOpts());
  assert.ok(await h.wait(() => h.LV.state().vm && h.LV.state().vm.steps.some((s) => s.id === 'plan'), 5000), 'the plan is there while it waits');
  assert.strictEqual(h.got.length, 0); assert.ok(h.LV.running()); assert.ok(h.LV.state().vm.steps.some((s) => s.id === 'write' && s.state === 'run'), 'writing');
  assert.ok(h.said.some((b) => b.action === 'ask_state' && b.ask === h.calls[0].body.run), 'it watches its own job');
  await w.ai.work(); assert.ok(await h.wait(() => h.got.length === 2, 5000), 'two parts are there while the third is written again'); assert.ok(h.LV.running());
  assert.ok(await h.wait(() => w.ai.asks.length === 2, 5000)); await w.ai.work(); assert.ok(await h.wait(() => h.ends.length, 5000));
  assert.strictEqual(h.got.length, 3, texts(h).join(' | ')); assert.ok(h.got.every((x) => /^r7:[012]$/.test(x.d.target) && x.d.text), texts(h).join(' | '));
  const vm = h.LV.state().vm; assert.strictEqual(vm.state, 'ok');
  assert.ok(vm.steps.some((s) => s.id === 'check' && /^Checked: \d+ passed, \d+ failed$/.test(s.title)), vm.steps.map((s) => s.title).join(' | '));
  assert.ok(!vm.steps.some((s) => s.id === '?'), 'no nameless rows'); assert.ok(vm.steps.flatMap((s) => s.kids).some((k) => k.role === 'editor'));
});

test('the same run id again (a finished run): the server\'s replay lands the same texts and gives the assistant no new work', async () => {
  const w = W.world(W.MAIN); let first = null, n1 = -1;
  const h = pair(w, { server: async (b) => { if (b.action === 'write' && !first) { first = await w.tap('member', b); n1 = w.ai.asks.length; } return w.raw('member', b); } });
  h.LV.run(runOpts());
  assert.ok(await h.wait(() => h.ends.length, 20000));
  assert.strictEqual(first.status, 200); assert.strictEqual(n1, 2); assert.strictEqual(w.ai.asks.length, n1, 'nothing is asked twice'); assert.strictEqual(w.st.takes.length, 0);
  assert.deepStrictEqual(h.got.map((x) => x.d.text).sort(), first.body.done.texts.map((x) => x.text).sort());
  assert.strictEqual(h.LV.state().vm.state, 'ok');
});

test('the connection goes while the assistant works: the phone tries again by itself and every text lands, no second job', async () => {
  /* Before: a stream that broke after start, then the "run" action */
  const w = W.world(W.MAIN); let n = 0, gone = 0;
  const h = pair(w, { server: async (b) => { if (b.action === 'write' && ++n === 2) { gone++; throw new TypeError('Load failed'); } return w.raw('member', b); } });
  h.LV.run(runOpts());
  assert.ok(await h.wait(() => h.ends.length, 20000)); assert.strictEqual(gone, 1);
  assert.strictEqual(h.got.length, 3, texts(h).join(' | ')); assert.strictEqual(h.LV.state().vm.state, 'ok'); assert.strictEqual(w.ai.asks.length, 2);
  /* before the server had it: one more try, then it says that nothing was changed */
  const d = pair(w, { offline: true, server: () => { throw new TypeError('Load failed'); } }); d.LV.run(runOpts()); assert.ok(await d.wait(() => d.ends.length, 5000)); assert.strictEqual(d.LV.state().vm.error, 'offline'); assert.strictEqual(d.calls.length, 2);
});

test('the app was closed while the assistant worked: opened again, the run goes on by itself until the texts are there', async () => {
  /* Before: 409 running, polled every 3 s */
  const w = W.world(Object.assign({}, W.MAIN, { hold: true })), a = pair(w);
  a.LV.run(runOpts()); assert.ok(await a.wait(() => a.LV.state().vm.steps.some((s) => s.id === 'plan'), 5000)); const id = a.calls[0].body.run, shut = Object.assign({}, a.store); a.LV.stop = null;
  const b = pair(w, { store: shut }); b.LV.init(); assert.ok(b.LV.running()); assert.ok(await b.wait(() => b.said.some((x) => x.action === 'ask_state' && x.ask === id), 5000), 'it watches the same job');
  await w.ai.work(); w.ai.hold = false; assert.ok(await b.wait(() => b.ends.length, 20000));
  assert.strictEqual(b.got.length, 3, texts(b).join(' | ')); assert.strictEqual(b.LV.state().vm.state, 'ok'); assert.ok(b.calls.every((c) => c.body.action === 'run' && c.body.id === id)); assert.ok(!b.LV.state().vm.steps.some((s) => s.id === 'lost'), 'nothing was lost, so nothing says so');
});

test('a run from before 30 Dec 2026 that was cut off: the server rebuilds done from the stored texts (error "timeout", then done); the phone keeps them as a warning', async () => {
  const w = W.world(W.MAIN), id = W.RUN(77), done = (await w.tap('member', W.req(77))).body; assert.ok(done.done.texts.length);
  const row = w.st.runs.find((r) => r.id === id), firstText = row.events.findIndex((e) => e.type === 'text');
  row.events = row.events.slice(0, firstText + 1); row.done = null; row.status = 'run'; row.updated_at = new Date(Date.now() - 60000).toISOString(); row.created_at = Date.now() - 600000;   /* ten minutes old (30 Dec 2026, evening: one that is younger than 140 s may still be being written by the app's own AI) */
  w.ai.steps = {};   /* its job is long forgotten */
  const h = pair(w, { store: { 'lowi.studio.run.v1': JSON.stringify({ id, kind: 'broll', cutSig: 'S1', t0: Date.now() - 60000, done: false, events: [{ type: 'start', data: { seq: 1, t: 0, run: id, kind: 'broll', n: 3, lang: 'en' } }] }) } });
  h.LV.init();
  assert.ok(await h.wait(() => h.ends.length, 20000));
  assert.strictEqual(h.got.length, 1, 'the text it had made lands');
  const vm = h.LV.state().vm; assert.strictEqual(vm.error, 'timeout'); assert.strictEqual(vm.state, 'warn', 'made something: a warning, not a failure');
  assert.match(C.doneRow(vm, 'en'), /^! 1 new text · /); // changed 10 Dec 2026 (review of owner message 13): no "0 rewritten"
});

test('spoken: the server\'s texts (no target, with an outline) land as cards, one by one', async () => {
  const w = W.world(W.MAIN), h = pair(w);
  h.LV.run({ kind: 'spoken', n: 3, account: W.ACCOUNT, pool: W.POOL, avoid: [] });
  assert.ok(await h.wait(() => h.ends.length, 20000));
  assert.strictEqual(h.calls[0].body.kind, 'spoken'); assert.strictEqual(h.calls[0].body.n, 3);
  assert.strictEqual(h.got.length, 3, texts(h).join(' | '));
  for (const x of h.got) { assert.strictEqual(x.d.target, null); assert.ok(Array.isArray(x.d.outline)); assert.strictEqual(x.run.kind, 'spoken'); }
  const vm = h.LV.state().vm; assert.deepStrictEqual(Object.keys(vm.tiles).sort(), ['slot1', 'slot2', 'slot3']);
});

test('Stop: the server gets {action:"stop", id} for this run, the job is taken back, and nothing lands afterwards', async () => {
  const w = W.world(Object.assign({}, W.MAIN, { hold: true })); const answers = [];
  const h = pair(w, { server: async (b) => { const r = await w.raw('member', b); if (b.action === 'stop') answers.push(r.status); return r; } });
  h.LV.run(runOpts());
  await h.wait(() => h.LV.state().vm && h.LV.state().vm.steps.length > 1, 10000);
  h.LV.stop();
  assert.ok(await h.wait(() => answers.length, 5000));
  const stop = h.calls.find((c) => c.body.action === 'stop'); assert.strictEqual(stop.body.id, h.calls[0].body.run); assert.deepStrictEqual(answers, [200]);
  assert.strictEqual(h.LV.state().vm.error, 'stopped'); assert.ok(w.ai.stops.includes(stop.body.id));
  await w.ai.work(); assert.strictEqual(w.st.log.length, 0); await h.wait(() => false, 60); assert.strictEqual(h.got.length, 0); assert.strictEqual(h.ends.length, 1);
});

test('nobody connected, or the assistant could not do it: the run ends with that reason in EN/DE/ES, the texts are unchanged and no other AI is asked', async () => {
  /* new 30 Dec 2026 */
  for (const [L, i] of [['en', 0], ['de', 1], ['es', 2]]) for (const [o, err] of [[{ on: false }, 'connect_first'], [{ cannot: () => 'x' }, 'helper_failed']]) {
    const w = W.world(Object.assign({}, W.MAIN, o)), h = pair(w, { L }); h.LV.run(runOpts()); assert.ok(await h.wait(() => h.ends.length, 5000));
    const vm = h.LV.state().vm; assert.strictEqual(vm.error, err); assert.strictEqual(vm.state, 'fail'); assert.strictEqual(h.got.length, 0); assert.strictEqual(w.st.google, 0);
    assert.ok(vm.steps.some((s) => s.title === C.ERRORS[err][i]), err + ' ' + L + ': ' + vm.steps.map((s) => s.title).join(' | '));
  }
});

test('"like @handle": the phone sends the @handle as who, so the server learns only from that creator', async () => {
  assert.strictEqual(C.exOf({ id: 'V1', creator: 'Made Up @made.up', onscreen: 'x' }).who, '@made.up');
  assert.strictEqual(C.exOf({ id: 'V1', creator: 'Made Up (@made.up)', onscreen: 'x' }).who, '@made.up');
  assert.strictEqual(C.exOf({ id: 'V1', creator: 'Made Up', onscreen: 'x' }).who, 'Made Up', 'no handle: the name as it is');
  const swipe = [1, 2, 3, 4].map((i) => ({ id: 'S' + i, creator: 'Someone Made @made.up', views: 1000 * i, onscreen: 'made up line ' + i + '\nand its turn ' + i }))
    .concat([{ id: 'S9', creator: 'Other @made_x', views: 9e6, onscreen: 'another made up line\nand its turn' }]);
  const pool = C.poolOf({}, swipe, 'broll');
  const w = W.world(W.MAIN), h = pair(w);
  h.LV.run(runOpts({ pool, ask: 'like @made.up' }));
  assert.ok(await h.wait(() => h.ends.length, 20000));
  const only = h.LV.state().vm.steps.find((s) => s.id === 'only');
  assert.ok(only, 'the server applied the filter'); assert.strictEqual(only.state, 'ok'); assert.strictEqual(only.title, 'Learning only from @made.up (4 videos)');
  assert.doesNotMatch(w.ai.asks[0].prompt, /another made up line/, 'and the assistant only sees that creator\'s videos');
});

test('the Live window as the real server orders it: a code check comes before the Editor\'s row and sits under its draft; no nameless rows; one reason, said once', () => {
  const ev = (type, data) => ({ type, data });
  let vm = C.blank();
  for (const e of [ev('step', { id: 'write', state: 'run', p: { n: 4 } }), ev('draft', { slot: 2, cand: 2, text: 'too short', point: 'p' }),
    ev('verdict', { slot: 2, cand: 2, pass: false, fails: ['short'], reason: 'Too short to make its point: 12 words, needs 13.', by: 'code' }),
    ev('draft', { slot: 1, cand: 1, text: 'a cat line', point: 'p' }), ev('step', { id: 'check', state: 'run', p: {} }),
    ev('verdict', { slot: 1, cand: 1, pass: false, fails: ['sense', 'niche'], reason: 'Off niche: a dating line, not weight loss.', by: 'editor' })]) vm = C.liveReduce(vm, e, 'en');
  assert.deepStrictEqual(vm.steps.map((s) => s.id), ['write', 'check']);
  assert.deepStrictEqual(vm.steps[0].kids.map((k) => k.role), ['writer', 'check', 'writer'], 'the code check right under its draft');
  assert.strictEqual(vm.steps[0].kids[1].text, '✕ 2.2 · Too short to make its point: 12 words, needs 13.', 'the label is not said twice');
  assert.strictEqual(vm.steps[1].kids[0].text, '✕ 1.1 · Off niche: a dating line, not weight loss.', 'niche before sense, and once');
  const p = C.liveReduce(C.blank(), ev('verdict', { slot: 2, cand: 1, pass: false, fails: ['sense', 'payoff', 'complete'], reason: 'Stops at the setup: the walk has no result.', by: 'editor' }), 'en');
  assert.strictEqual(p.steps[0].kids[0].text, '✕ 2.1 · No punchline: Stops at the setup: the walk has no result.', 'the telling reason first');
  assert.strictEqual(p.steps[0].title, 'Checking sense, punchline and niche', 'a row opened by its lines has a name');
  const v2 = C.liveReduce(C.blank(), ev('draft', { slot: 1, cand: 1, text: 'x', point: 'p' }), 'de'); assert.strictEqual(v2.steps[0].title, 'Schreibe Entwürfe');
  /* a Write of more than 12 parts is two runs: the summary of the last one warns when the first one kept a part */
  const ok = C.liveReduce(C.blank(), ev('done', { texts: [{ slot: 1, target: 'r:12', text: 'a' }], kept: [], ms: 2000 }), 'en');
  assert.match(C.doneRow(ok, 'en', { n: 11, r: 1, ms: 9000, w: true }), /^! 12 new texts · 1 on the second try · 11 s$/); // changed 10 Dec 2026 (review of owner message 13)
  assert.match(C.doneRow(ok, 'en', { n: 12, r: 1, ms: 9000 }), /^✓ 13 new texts/);
});

test('a Write of more than 12 parts is two runs against the real server; the window keeps the first run\'s rows above the second', async () => {
  const w = W.world(W.MAIN), h = pair(w);
  const T13 = Array.from({ length: 13 }, (_v, i) => ({ id: 'r7:' + i, sec: 10, text: '' }));
  h.LV.run(runOpts({ targets: T13.slice(0, 12), runOf: { i: 1, k: 2, n: 0, r: 0, ms: 0 } }));
  assert.ok(await h.wait(() => h.ends.length === 1, 20000));
  h.LV.mount(h.host); h.LV.run(runOpts({ targets: T13.slice(12), runOf: { i: 2, k: 2, n: 9, r: 1, ms: 9000 } }));
  assert.ok(await h.wait(() => h.ends.length === 2, 20000));
  assert.deepStrictEqual(h.calls.filter((c, i, a) => c.body.action === 'write' && a.findIndex((y) => y.body.run === c.body.run) === i).map((c) => c.body.targets.length), [12, 1], 'the server takes at most 12 parts a run');
  h.LV.open(true);
  const html = h.host.innerHTML, i1 = html.indexOf('Run 1 of 2 · '), i2 = html.indexOf('>Run 2 of 2<');
  assert.ok(i1 >= 0 && i2 > i1, 'Run 1 of 2 (its summary) above Run 2 of 2');
  assert.ok((html.match(/st-lv-r is-/g) || []).length > 12, 'both runs\' rows are in the window');
});
test('Ask: what stopped an answer is said as it is, in EN/DE/ES (nobody connected, could not do it, stopped, the line is full, enough for today)', async () => {
  /* changed 30 Dec 2026 (DECISIONS.md "the Creator Studio has no AI of its own"). Before: knowledge's own 429 answers ("today's questions are used up", "the AI is full") */
  const KN = fs.readFileSync(path.join(__dirname, '../supabase/functions/knowledge/index.ts'), 'utf8');
  assert.doesNotMatch(KN, /error: "daily"|error: "limit"/, 'no daily cap and no AI limit of the app are left'); assert.match(KN, /helper\(w\.uid, body\.ask_id/, 'the person\'s own assistant answers');
  for (const [status, err, want] of [[428, 'connect_first', 'askOff'], [502, 'helper_failed', 'askFail'], [502, 'stopped', 'askStop'], [429, 'helper_full', 'helper_full'], [429, 'helper_day', 'helper_day'], [409, 'app_old', 'app_old']]) {
    for (const [L, i] of [['en', 0], ['de', 1], ['es', 2]]) {
      const h = LH.harness({ L, server: () => LH.js({ error: err }, status) });
      h.LV.ask('why?'); await h.wait(() => !h.LV.running());
      const st = h.LV.state(); assert.strictEqual(st.vm.state, 'fail'); assert.strictEqual(st.answer, null);
      assert.ok(st.vm.steps.some((s) => s.id === 'error' && s.title === C.ERRORS[want][i]), err + ' ' + L);
    }
  }
});
