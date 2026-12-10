'use strict';
/* 10 Dec 2026 (owner message 13, integration of studio-engine and studio-ui): the phone and the server speak the same contract.
   The phone's studio/live-core.js + studio/live.js (tests/lib-studio-live.cjs) run against the REAL studio-ai server code
   (index.ts + engine.ts + run.ts in a pretend Supabase with a pretend Gemini, tests/lib-studio-engine-world.cjs). No network.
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
  const types = listOf(RUN_SRC, /runEmit\(ctx, "(\w+)"/g).concat(/step === "fix" \? "repair" : "draft"/.test(RUN_SRC) ? ['repair', 'draft'] : []);
  assert.ok(types.length >= 11, types.join());
  for (const t of types) assert.ok(C.TYPES.includes(t), 'event type ' + t);
  const steps = listOf(RUN_SRC, /runStep\(ctx, "(\w+)"/g).concat(listOf(ENG_SRC, /case "(\w+)": return/g)).filter((x, i, a) => a.indexOf(x) === i);
  assert.ok(steps.length >= 17, steps.join());
  assert.ok(/runStep\(ctx, "only", wish\.only\.ok \? "ok" : "warn"/.test(RUN_SRC), '"only" is ok or warn');
  for (const id of steps) for (const L of [0, 1, 2]) {
    assert.ok(C.STEPS[id] && C.STEPS[id][L], 'step ' + id + ' lang ' + L);
    const words = C.stepText(id, { n: 2, parts: [1, 2], who: '@x', niche: 'n', wish: 'w', topic: 't', mix: { reframe: 2 }, s: 5, ok: 1, bad: 1, d: 0, handle: '@x' }, ['en', 'de', 'es'][L], 'SERVER WORDS', 'ok');
    assert.ok(words && words !== 'SERVER WORDS' && !/\{\w+\}/.test(words), id + ': ' + words);
  }
  for (const code of arr('ENG_CODES')) assert.ok(C.REASONS[code], 'reason ' + code);
  for (const p of arr('ENG_PATTERNS')) assert.ok(C.PATTERNS[p], 'pattern ' + p);
  for (const b of arr('ENG_ROLES')) assert.ok(C.BEATS[b], 'beat ' + b);
  for (const e of ['busy', 'ai_failed', 'timeout', 'stopped']) { assert.ok(new RegExp('"' + e + '"').test(RUN_SRC), 'server error ' + e); assert.ok(C.ERRORS[e], 'phone error ' + e); }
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

test('stream: the real server\'s events land on the parts and fill the Live window (Writer, Editor, steps, the folded summary)', async () => {
  const w = W.world(W.MAIN), h = LH.harness({ server: (b) => w.raw('member', b) });
  h.LV.run(runOpts());
  assert.ok(await h.wait(() => h.ends.length, 20000), 'the run ended');
  const body = h.calls[0].body; assert.strictEqual(body.stream, true); assert.strictEqual(h.calls[0].headers.Accept, 'text/event-stream');
  assert.deepStrictEqual(h.got.map((x) => x.d.target), ['r7:0', 'r7:1', 'r7:2'].filter((t) => h.got.some((x) => x.d.target === t)));
  assert.strictEqual(h.got.length, 3, texts(h).join(' | '));
  for (const x of h.got) { assert.ok(x.d.text && x.d.point && x.d.pattern && x.d.donor && typeof x.d.score === 'number' && x.d.checked === true, JSON.stringify(x.d)); assert.ok(!/cat picking|market is crowded|doctors are expensive|didn't get diabetes/.test(x.d.text), 'a planted bad draft never lands: ' + x.d.text); }
  const vm = h.LV.state().vm;
  assert.strictEqual(vm.state, 'ok'); assert.strictEqual(vm.final.run, body.run);
  const ids = vm.steps.map((s) => s.id); for (const id of ['start', 'read', 'you', 'plan', 'write', 'check', 'fix', 'pick']) assert.ok(ids.includes(id), id + ' in ' + ids);
  assert.ok(vm.steps.every((s) => s.state !== 'run'), 'no step left spinning');
  const kids = vm.steps.flatMap((s) => s.kids);
  assert.ok(kids.some((k) => k.role === 'writer') && kids.some((k) => k.role === 'editor' && k.ok) && kids.some((k) => k.role === 'editor' && !k.ok), 'Writer lines and Editor ✓ / ✕ lines');
  assert.ok(kids.some((k) => k.role === 'example' && /@made/.test(k.text)), 'the viral videos it learns from');
  assert.ok(vm.steps.some((s) => s.thoughts.length), 'the Writer\'s thinking');
  assert.match(C.doneRow(vm, 'en'), /^✓ 3 new texts · 1 on the second try · \d+ s$/); // changed 10 Dec 2026 (review of owner message 13): kept / second try, no "0 rewritten"
  const kept = JSON.parse(h.store['lowi.studio.run.v1']); assert.strictEqual(kept.done, true); assert.strictEqual(kept.id, body.run);
});

test('stream:false (a phone without getReader): the server\'s flat events {type, seq, t, ...} replay into the same window and texts', async () => {
  const w = W.world(W.MAIN), h = LH.harness({ noStream: true, server: (b) => w.raw('member', b) });
  h.LV.run(runOpts());
  assert.ok(await h.wait(() => h.ends.length, 20000));
  assert.strictEqual(h.calls[0].body.stream, false);
  assert.strictEqual(h.got.length, 3, texts(h).join(' | '));
  assert.ok(h.got.every((x) => /^r7:[012]$/.test(x.d.target) && x.d.text), texts(h).join(' | '));
  const vm = h.LV.state().vm; assert.strictEqual(vm.state, 'ok');
  assert.ok(vm.steps.some((s) => s.id === 'check' && /^Checked: \d+ passed, \d+ failed$/.test(s.title)), vm.steps.map((s) => s.title).join(' | '));
  assert.ok(!vm.steps.some((s) => s.id === '?'), 'no nameless rows');
  assert.ok(vm.steps.flatMap((s) => s.kids).some((k) => k.role === 'editor'), 'the Editor lines are there in JSON mode too');
});

test('the same run id again (a finished run): the server\'s 200 replay is not counted again and lands the same texts', async () => {
  const w = W.world(W.MAIN); let first = null, n1 = -1;
  const h = LH.harness({ server: async (b) => { if (b.action === 'write' && !first) { first = await w.call('member', Object.assign({}, b, { stream: false })); n1 = w.st.takes.length; } return w.raw('member', b); } });
  h.LV.run(runOpts());
  assert.ok(await h.wait(() => h.ends.length, 20000));
  /* changed 10 Dec 2026 (review of owner message 13): a Write counts one daily run per 4 model calls, so the first run may count 2;
     the replay of the same run id counts nothing more */
  assert.strictEqual(first.status, 200); assert.ok(n1 >= 1 && n1 <= 3, 'counted by its calls: ' + n1); assert.strictEqual(w.st.takes.length, n1, 'the replay is not counted again');
  assert.deepStrictEqual(h.got.map((x) => x.d.text).sort(), first.body.done.texts.map((x) => x.text).sort());
  assert.strictEqual(h.LV.state().vm.state, 'ok');
});

test('the stream breaks after start: the phone asks "run" and the server\'s stored events bring every text back', async () => {
  const w = W.world(W.MAIN); let cut = 0;
  const h = LH.harness({ server: async (b) => {
    if (b.action !== 'write') return w.raw('member', b);
    const full = await (await w.raw('member', b)).text();   /* the run finishes on the server (its row keeps the events) */
    const frames = full.split('\n\n').filter((f) => f.startsWith('event:')); cut = frames.length;
    return LH.sse([frames.slice(0, 6).join('\n\n') + '\n\n']);   /* the phone only gets the first six frames */
  } });
  h.LV.run(runOpts());
  assert.ok(await h.wait(() => h.ends.length, 20000));
  assert.ok(cut > 20, 'the real stream had ' + cut + ' frames');
  assert.ok(h.calls.some((c) => c.body.action === 'run' && c.body.id === h.calls[0].body.run), 'asked for its own run');
  assert.strictEqual(h.got.length, 3, texts(h).join(' | '));
  const vm = h.LV.state().vm; assert.ok(vm.steps.some((s) => s.id === 'lost'), 'said "Connection lost"'); assert.strictEqual(vm.state, 'ok');
});

test('409 running (the same id still going): the phone follows the run until the server says done', async () => {
  const w = W.world(W.MAIN); let polls = 0, row = null;
  const h = LH.harness({ server: async (b) => {
    if (b.action === 'write') {
      await w.call('member', Object.assign({}, b, { stream: false }));
      row = w.st.runs.find((r) => r.id === b.run); row.status = 'run'; row.updated_at = new Date().toISOString();
      return w.raw('member', b);   /* the server answers 409 running */
    }
    if (b.action === 'run' && ++polls === 2) row.status = 'done';
    return w.raw('member', b);
  } });
  h.LV.run(runOpts());
  assert.ok(await h.wait(() => h.ends.length, 20000));
  assert.ok(polls >= 2); assert.strictEqual(h.got.length, 3, texts(h).join(' | ')); assert.strictEqual(h.LV.state().vm.state, 'ok');
});

test('a run whose worker died: the server rebuilds done from the stored texts (error "timeout", then done); the phone keeps them as a warning', async () => {
  const w = W.world(W.MAIN);
  const h = LH.harness({ server: async (b) => {
    if (b.action === 'write') {
      await w.call('member', Object.assign({}, b, { stream: false }));
      const row = w.st.runs.find((r) => r.id === b.run), firstText = row.events.findIndex((e) => e.type === 'text');
      row.events = row.events.slice(0, firstText + 1); row.done = null; row.status = 'run'; row.updated_at = new Date(Date.now() - 60000).toISOString();
      return LH.sse(['event: start\ndata: ' + JSON.stringify(Object.assign({ seq: 1, t: 0 }, { run: b.run, kind: 'broll', n: 3, lang: 'en' })) + '\n\n']);   /* then the stream breaks */
    }
    return w.raw('member', b);
  } });
  h.LV.run(runOpts());
  assert.ok(await h.wait(() => h.ends.length, 20000));
  assert.strictEqual(h.got.length, 1, 'the text it had made lands');
  const vm = h.LV.state().vm; assert.strictEqual(vm.error, 'timeout'); assert.strictEqual(vm.state, 'warn', 'made something: a warning, not a failure');
  assert.match(C.doneRow(vm, 'en'), /^! 1 new text · /); // changed 10 Dec 2026 (review of owner message 13): no "0 rewritten"
});

test('spoken: the server\'s texts (no target, with an outline) land as cards, one by one', async () => {
  const w = W.world(W.MAIN), h = LH.harness({ server: (b) => w.raw('member', b) });
  h.LV.run({ kind: 'spoken', n: 3, account: W.ACCOUNT, pool: W.POOL, avoid: [] });
  assert.ok(await h.wait(() => h.ends.length, 20000));
  assert.strictEqual(h.calls[0].body.kind, 'spoken'); assert.strictEqual(h.calls[0].body.n, 3);
  assert.strictEqual(h.got.length, 3, texts(h).join(' | '));
  for (const x of h.got) { assert.strictEqual(x.d.target, null); assert.ok(Array.isArray(x.d.outline)); assert.strictEqual(x.run.kind, 'spoken'); }
  const vm = h.LV.state().vm; assert.deepStrictEqual(Object.keys(vm.tiles).sort(), ['slot1', 'slot2', 'slot3']);
});

test('Stop: the server gets {action:"stop", id} for this run and answers ok', async () => {
  const w = W.world(Object.assign({}, W.MAIN, { delay: 15 })); const answers = [];
  const h = LH.harness({ server: async (b) => { const r = await w.raw('member', b); if (b.action === 'stop') answers.push(r.status); return r; } });
  h.LV.run(runOpts());
  await h.wait(() => h.LV.state().vm && h.LV.state().vm.steps.length > 1, 10000);
  h.LV.stop();
  assert.ok(await h.wait(() => answers.length, 5000));
  const stop = h.calls.find((c) => c.body.action === 'stop'); assert.strictEqual(stop.body.id, h.calls[0].body.run); assert.deepStrictEqual(answers, [200]);
  assert.strictEqual(h.LV.state().vm.error, 'stopped');
});

test('"like @handle": the phone sends the @handle as who, so the server learns only from that creator', async () => {
  assert.strictEqual(C.exOf({ id: 'V1', creator: 'Made Up @made.up', onscreen: 'x' }).who, '@made.up');
  assert.strictEqual(C.exOf({ id: 'V1', creator: 'Made Up (@made.up)', onscreen: 'x' }).who, '@made.up');
  assert.strictEqual(C.exOf({ id: 'V1', creator: 'Made Up', onscreen: 'x' }).who, 'Made Up', 'no handle: the name as it is');
  const swipe = [1, 2, 3, 4].map((i) => ({ id: 'S' + i, creator: 'Someone Made @made.up', views: 1000 * i, onscreen: 'made up line ' + i + '\nand its turn ' + i }))
    .concat([{ id: 'S9', creator: 'Other @made_x', views: 9e6, onscreen: 'another made up line\nand its turn' }]);
  const pool = C.poolOf({}, swipe, 'broll');
  const w = W.world(W.MAIN), h = LH.harness({ server: (b) => w.raw('member', b) });
  h.LV.run(runOpts({ pool, ask: 'like @made.up' }));
  assert.ok(await h.wait(() => h.ends.length, 20000));
  const only = h.LV.state().vm.steps.find((s) => s.id === 'only');
  assert.ok(only, 'the server applied the filter'); assert.strictEqual(only.state, 'ok'); assert.strictEqual(only.title, 'Learning only from @made.up (4 videos)');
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
  const w = W.world(W.MAIN), h = LH.harness({ server: (b) => w.raw('member', b) });
  const T13 = Array.from({ length: 13 }, (_v, i) => ({ id: 'r7:' + i, sec: 10, text: '' }));
  h.LV.run(runOpts({ targets: T13.slice(0, 12), runOf: { i: 1, k: 2, n: 0, r: 0, ms: 0 } }));
  assert.ok(await h.wait(() => h.ends.length === 1, 20000));
  h.LV.mount(h.host); h.LV.run(runOpts({ targets: T13.slice(12), runOf: { i: 2, k: 2, n: 9, r: 1, ms: 9000 } }));
  assert.ok(await h.wait(() => h.ends.length === 2, 20000));
  assert.deepStrictEqual(h.calls.filter((c) => c.body.action === 'write').map((c) => c.body.targets.length), [12, 1], 'the server takes at most 12 parts a run');
  h.LV.open(true);
  const html = h.host.innerHTML, i1 = html.indexOf('Run 1 of 2 · '), i2 = html.indexOf('>Run 2 of 2<');
  assert.ok(i1 >= 0 && i2 > i1, 'Run 1 of 2 (its summary) above Run 2 of 2');
  assert.ok((html.match(/st-lv-r is-/g) || []).length > 12, 'both runs\' rows are in the window');
});
test('Ask: knowledge\'s 429 answers say what happened ({error:"daily"} = today\'s questions are used up, {error:"limit"} = the AI is full)', async () => {
  const KN = fs.readFileSync(path.join(__dirname, '../supabase/functions/knowledge/index.ts'), 'utf8');
  assert.match(KN, /return out\(req, 429, \{ error: "daily" \}\)/, 'the server\'s daily cap');
  assert.match(KN, /a\.kind === "limit" \? 429 : 502, \{ error: a\.kind === "limit" \? "limit" : "failed"/, 'the server\'s AI limit');
  for (const [err, want] of [['daily', C.ERRORS.askDaily], ['limit', C.ERRORS.busy]]) {
    for (const [L, i] of [['en', 0], ['de', 1], ['es', 2]]) {
      const h = LH.harness({ L, server: () => LH.js({ error: err }, 429) });
      h.LV.ask('why?'); await h.wait(() => !h.LV.running());
      const st = h.LV.state(); assert.strictEqual(st.vm.state, 'fail'); assert.strictEqual(st.answer, null);
      assert.ok(st.vm.steps.some((s) => s.id === 'error' && s.title === want[i]), err + ' ' + L);
    }
  }
});
