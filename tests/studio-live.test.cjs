'use strict';
/* 10 Dec 2026 (owner message 13: "a visible live window of what it's doing, like Claude Code's activity view ... the generating replaces
   the texts"; DECISIONS.md "10 Dec 2026: the Studio is one screen"). The Studio's Live window: studio/live-core.js (the stream parser, the
   reducer, the words) runs here as it is, and studio/live.js runs for real in a pretend page against a pretend server
   (tests/lib-studio-live.cjs: no network, no accounts). The stream is tests/fixtures/studio-live-sample.sse (SPEC §3.9). */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const C = require('../studio/live-core.js');
const { harness, sse, js, frame } = require('./lib-studio-live.cjs');
/* the file ends with one newline (git diff --check in CI and release.sh refuses a blank line at the end); the stream's closing blank
   line is added here (integration, 10 Dec 2026) */
const FX = fs.readFileSync(path.join(__dirname, 'fixtures', 'studio-live-sample.sse'), 'utf8').replace(/\n*$/, '\n\n');
const ALL = C.sseFeed({}, FX);
const plain = (x) => JSON.parse(JSON.stringify(x));
function rnd(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function splits(str, r, k) { const at = Array.from({ length: k }, () => Math.floor(r() * str.length)).sort((a, b) => a - b); const out = []; let p = 0; at.forEach((x) => { out.push(str.slice(p, x)); p = x; }); out.push(str.slice(p)); return out; }
const reduceAll = (evs, L) => evs.reduce((vm, ev) => C.liveReduce(vm, ev, L || 'en'), C.blank());
const TG = [{ id: 'r7:0', sec: 10, text: '' }, { id: 'r7:1', sec: 10, text: 'an old text' }, { id: 'r7:2', sec: 5, text: '' }];
const RUN = (h, o) => h.LV.run(Object.assign({ kind: 'broll', targets: TG, account: { id: 'a1', liked: ['a ♥ text'] }, pool: [{ id: 'V1', screen: 's' }], avoid: ['replaced'], rollId: 'r7', sig: 'S1' }, o || {}));

/* ---------- the stream parser ---------- */
test('sseFeed: the sample stream is 26 events, in order, each with its parsed data', () => {
  assert.strictEqual(ALL.length, 26);
  assert.deepStrictEqual(ALL.map((e) => e.data.seq), Array.from({ length: 26 }, (_, i) => i + 1));
  assert.deepStrictEqual([...new Set(ALL.map((e) => e.type))], ['start', 'step', 'example', 'plan', 'thought', 'draft', 'verdict', 'text', 'repair', 'done']);
});
test('sseFeed: any split of the bytes gives the same events (300 random splits)', () => {
  const r = rnd(42);
  for (let n = 0; n < 300; n++) {
    const st = {}, out = []; splits(FX, r, 1 + Math.floor(r() * 40)).forEach((ch) => out.push(...C.sseFeed(st, ch)));
    assert.deepStrictEqual(out, ALL, 'split ' + n);
  }
});
test('sseFeed: CRLF and lone CR line ends, also split between \\r and \\n', () => {
  assert.deepStrictEqual(C.sseFeed({}, FX.replace(/\n/g, '\r\n')), ALL);
  assert.deepStrictEqual(C.sseFeed({}, FX.replace(/\n/g, '\r')), ALL);
  const st = {}, crlf = FX.replace(/\n/g, '\r\n'), cut = crlf.indexOf('\r\n\r\n') + 1, out = C.sseFeed(st, crlf.slice(0, cut)).concat(C.sseFeed(st, crlf.slice(cut)));
  assert.deepStrictEqual(out, ALL);
});
test('sseFeed: pings and comments give nothing, a frame without data gives nothing, a half frame waits for the rest', () => {
  const st = {};
  assert.deepStrictEqual(C.sseFeed(st, ': ping\n\n:keep-alive\n\nevent: step\n\n'), []);
  assert.deepStrictEqual(C.sseFeed(st, 'event: text\ndata: {"a":'), []);
  assert.deepStrictEqual(plain(C.sseFeed(st, '1}\n\n')), [{ type: 'text', data: { a: 1 } }]);
  assert.deepStrictEqual(plain(C.sseFeed({}, ': ping\nevent: done\ndata: {"x":2}\n\n')), [{ type: 'done', data: { x: 2 } }], 'a ping line inside a frame');
});
test('sseFeed: several data lines join with a line break; no event name is "message"; bad JSON is null', () => {
  assert.deepStrictEqual(plain(C.sseFeed({}, 'event: text\ndata: {"t":\ndata: "x"}\n\n')), [{ type: 'text', data: { t: 'x' } }]);
  assert.deepStrictEqual(plain(C.sseFeed({}, 'data:{"k":1}\n\n')), [{ type: 'message', data: { k: 1 } }]);
  assert.deepStrictEqual(plain(C.sseFeed({}, 'event: step\ndata: {oops\n\n')), [{ type: 'step', data: null }]);
});

/* ---------- the reducer ---------- */
test('liveReduce: the rows of the sample, in order, in plain words', () => {
  const vm = reduceAll(ALL);
  assert.deepStrictEqual(vm.steps.map((s) => s.id), ['read', 'you', 'plan', 'write', 'check', 'fix', 'pick']);
  assert.deepStrictEqual(vm.steps.map((s) => s.title), ['Reading 14 viral videos', 'Your niche: weight loss with type 2 diabetes', 'Plan: 3 texts · 1 reframe, 1 confession, 1 question', 'Wrote 10 drafts', 'Checked: 7 passed, 3 failed', 'Rewrote 1, dropped 0', 'Picked the best 3']);
  assert.ok(vm.steps.every((s) => s.state === 'ok')); assert.strictEqual(vm.state, 'ok'); assert.strictEqual(vm.run, '00000000-0000-4000-8000-000000000001');
});
test('liveReduce: the examples it read, under Reading; the plan under Plan', () => {
  const vm = reduceAll(ALL), read = vm.steps[0], plan = vm.steps[2];
  assert.deepStrictEqual(read.kids.map((k) => k.text), ['#1 @creator_a · 2.1M · reframe: hook → twist → punchline', '#2 @creator_b · 870K · confession: hook → setup → punchline', '#3 @creator_c · 640K · question: hook → punchline']);
  assert.deepStrictEqual(plan.detail.split('\n'), ['1 · reframe · ordering at restaurants', '2 · confession · quick fixes', '3 · question · evening cravings'], 'only slots with a part');
});
test('liveReduce: Writer, Editor and Check lines; a failed draft is struck through', () => {
  const vm = reduceAll(ALL), w = vm.steps[3], ch = vm.steps[4], fx = vm.steps[5];
  assert.deepStrictEqual(w.kids.map((k) => [k.role, k.text, k.ok]), [['writer', "1.1 · i'm not on a diet / i just stopped eating like i hate myself", true], ['writer', '2.1 · i spent 10 years looking for a magic pill / then i tried taking a 20 minute walk', false]]);
  assert.deepStrictEqual(ch.kids.map((k) => [k.role, k.ok, k.text]), [['editor', true, '✓ 1.1 · Sharp: the last line lands the point.'], ['editor', false, '✕ 2.1 · No punchline: Stops at the setup: the walk has no result.']]);
  assert.strictEqual(ch.detail, '2 × No punchline · 1 × Off your niche');
  assert.deepStrictEqual(fx.kids.map((k) => [k.role, k.ok]), [['writer', true], ['editor', true]], 'the rewrite and its check sit under Rewriting');
  assert.strictEqual(w.thoughts[0], 'Slot 1: the last line has to flip the diet shame into self-respect.');
  const cv = C.liveReduce(C.blank(), { type: 'verdict', data: { slot: 1, cand: 1, pass: false, fails: ['marks'], by: 'code' } }, 'en');
  assert.strictEqual(cv.steps[0].kids[0].role, 'check', 'a check by code is a Check line');
});
test('liveReduce: the tiles: one per part, with why and the other versions', () => {
  const vm = reduceAll(ALL);
  assert.deepStrictEqual(Object.keys(vm.tiles), ['r7:0', 'r7:1', 'r7:2']); assert.strictEqual(vm.ready, 3);
  const t0 = vm.tiles['r7:0'];
  assert.strictEqual(t0.why.pattern, 'reframe'); assert.strictEqual(t0.why.donor.who, '@creator_a'); assert.strictEqual(t0.why.checked, true); assert.strictEqual(t0.why.point, 'eating well is self-respect, not punishment');
  assert.ok(t0.alts.length >= 1); assert.deepStrictEqual(plain(vm.ex.V2), { who: '@creator_b', views: 870000, pattern: 'confession', beats: ['hook', 'setup', 'payoff'] });
});
test('liveReduce: German and Spanish rows', () => {
  assert.strictEqual(reduceAll(ALL, 'de').steps[0].title, 'Lese 14 virale Videos');
  assert.strictEqual(reduceAll(ALL, 'es').steps[4].title, 'Revisado: 7 pasan, 3 fallan');
  assert.match(reduceAll(ALL, 'de').steps[4].kids[1].text, /^✕ 2\.1 · /);
});
test('unknown codes fall back to the server\'s own words; unknown events are ignored', () => {
  let vm = C.liveReduce(C.blank(), { type: 'step', data: { id: 'brandnew', state: 'ok', p: {}, say: 'Doing a new thing' } }, 'en');
  assert.strictEqual(vm.steps[0].title, 'Doing a new thing');
  vm = C.liveReduce(vm, { type: 'mystery', data: { seq: 9 } }, 'en'); assert.strictEqual(vm.steps.length, 1);
  assert.strictEqual(C.reasonText('zzz', 'en', {}), 'zzz'); assert.strictEqual(C.patternText('zzz', 'en'), C.patternText('other', 'en'));
  assert.deepStrictEqual(plain(C.liveReduce(null, null)), plain(C.blank()), 'nothing in, an empty model out');
});
test('done: its texts are authoritative; kept parts and an unchecked batch are a warning', () => {
  let vm = C.liveReduce(C.blank(), { type: 'done', data: { texts: [{ slot: 1, target: 'r:0', text: 'a' }, { slot: 2, target: 'r:1', text: 'b' }], kept: ['r:2'], ms: 9000 } }, 'en');
  assert.strictEqual(vm.ready, 2); assert.strictEqual(vm.state, 'warn');
  vm = C.liveReduce(C.blank(), { type: 'step', data: { id: 'checkSkip', state: 'warn', p: {} } }, 'en'); vm = C.liveReduce(vm, { type: 'done', data: { texts: [] } }, 'en');
  assert.strictEqual(vm.unchecked, true); assert.strictEqual(vm.state, 'warn'); assert.match(vm.steps[0].title, /^Not checked: the Editor is busy/);
  const k = C.liveReduce(C.blank(), { type: 'step', data: { id: 'kept', state: 'warn', p: { parts: ['r:2', 'r:3'] } } }, 'es');
  assert.match(k.steps[0].title, /^2 partes mantienen su texto/);
});
test('error and Stop lines: stopped is a warning, a failure is a failure, in plain words', () => {
  let vm = C.liveReduce(C.blank(), { type: 'error', data: { error: 'stopped' } }, 'en');
  assert.strictEqual(vm.state, 'warn'); assert.strictEqual(vm.steps[0].state, 'warn');
  vm = C.liveReduce(C.blank(), { type: 'error', data: { error: 'busy' } }, 'de'); assert.strictEqual(vm.state, 'fail'); assert.strictEqual(vm.steps[0].title, C.ERRORS.busy[1]);
  vm = C.liveReduce(C.blank(), { type: 'error', data: { error: 'nobody_knows' } }, 'en'); assert.strictEqual(vm.steps[0].title, C.ERRORS.ai_failed[0], 'an unknown code says the general words');
});
test('doneRow: the folded row sums the whole Write, says 1 text, and says Stopped', () => {
  const vm = reduceAll(ALL);
  /* changed 10 Dec 2026 (review of owner message 13): the row says which parts kept their old text and how many needed a second try
     (only when there are any), instead of "0 rewritten" */
  assert.strictEqual(C.doneRow(vm, 'en'), '✓ 3 new texts · 1 on the second try · 40\u00a0s');
  assert.strictEqual(C.doneRow(vm, 'en', { n: 9, r: 2, ms: 30000 }), '✓ 12 new texts · 3 on the second try · 70\u00a0s', 'the earlier runs of the same Write');
  const one = C.liveReduce(C.blank(), { type: 'done', data: { texts: [{ slot: 1, target: 'x', text: 'a' }], ms: 4000, rewritten: 0 } }, 'en');
  assert.strictEqual(C.doneRow(one, 'en'), '✓ 1 new text · 4\u00a0s');
  const kept = C.liveReduce(C.blank(), { type: 'done', data: { texts: [{ slot: 1, target: 'x', text: 'a' }], ms: 4000, rewritten: 0, kept: ['y:1', 'y:2'] } }, 'en');
  assert.strictEqual(C.doneRow(kept, 'en'), '! 1 new text · 2 kept their old text · 4\u00a0s', 'a part with no new text is a warning, said in numbers');
  assert.strictEqual(C.doneRow(kept, 'de'), '! 1 neuer Text · 2 behalten ihren alten Text · 4\u00a0s');
  assert.strictEqual(C.doneRow(one, 'es', { n: 2, kept: 1, r: 1 }), '! 3 textos nuevos · 1 mantiene su texto anterior · 1 al segundo intento · 4\u00a0s', 'an earlier run of the same Write kept one');
  const st = C.liveReduce(C.liveReduce(C.blank(), { type: 'text', data: { slot: 1, target: 'x', text: 'a' } }, 'en'), { type: 'error', data: { error: 'stopped' } }, 'en');
  assert.match(C.doneRow(st, 'en'), /^! Stopped · 1 new text · \d+\u00a0s$/);
  assert.match(C.doneRow(C.liveReduce(C.blank(), { type: 'error', data: { error: 'timeout' } }, 'en'), 'en'), /^✕ /);
});
test('one text is one text: the rows say "Plan: 1 text" and "Writing 1 draft" (walk, 10 Dec 2026)', () => {
  assert.strictEqual(C.stepText('plan', { n: 1, mix: { reframe: 1 } }, 'en', '', 'ok'), 'Plan: 1 text · 1 reframe');
  assert.strictEqual(C.stepText('write', { n: 1 }, 'de', '', 'run'), 'Schreibe 1 Entwurf'); assert.strictEqual(C.stepText('write', { n: 1 }, 'es', '', 'ok'), '1 borrador escrito');
  assert.strictEqual(C.stepText('write', { n: 2 }, 'en', '', 'run'), 'Writing 2 drafts');
});
test('every word of the Live window exists in English, German and Spanish', () => {
  for (const [name, tab] of [['WORDS', C.WORDS], ['STEPS', C.STEPS], ['REASONS', C.REASONS], ['PATTERNS', C.PATTERNS], ['BEATS', C.BEATS], ['ERRORS', C.ERRORS]]) {
    for (const k of Object.keys(tab)) assert.ok(Array.isArray(tab[k]) && tab[k].length === 3 && tab[k].every((s) => typeof s === 'string' && s.length), name + '.' + k);
  }
});

/* ---------- live.js against a pretend server ---------- */
test('a streamed run: the request, every text on its part as it comes, the end, the last run kept on this phone', async () => {
  const r = rnd(7), h = harness({ server: () => sse(splits(FX, r, 25)) });
  assert.strictEqual(RUN(h), true); assert.strictEqual(RUN(h), false, 'one run at a time');
  await h.wait(() => h.ends.length);
  const c = h.calls[0]; assert.match(c.url, /\/functions\/v1\/studio-ai$/); assert.strictEqual(c.headers.Accept, 'text/event-stream'); assert.strictEqual(c.headers.Authorization, 'Bearer tk');
  assert.strictEqual(c.body.action, 'write'); assert.strictEqual(c.body.stream, true); assert.deepStrictEqual(c.body.avoid, ['an old text', 'replaced']); assert.deepStrictEqual(c.body.liked, ['a ♥ text']);
  assert.deepStrictEqual(h.got.map((g) => g.d.target), ['r7:0', 'r7:1', 'r7:2']); assert.strictEqual(h.got[0].run.rollId, 'r7'); assert.strictEqual(h.got[0].run.account, 'a1');
  assert.strictEqual(h.ends[0].run.state, 'ok'); assert.strictEqual(h.ends[0].fin.rewritten, 1);
  const kept = JSON.parse(h.store['lowi.studio.run.v1']); assert.strictEqual(kept.done, true); assert.strictEqual(kept.cutSig, 'S1'); assert.ok(kept.events.length <= 300 && kept.events.length === 26);
});
test('stream:false (a phone without getReader): the same events in one answer, replayed in order', async () => {
  const h = harness({ noStream: true, server: () => js({ ok: true, events: ALL }) });
  RUN(h); await h.wait(() => h.ends.length);
  assert.strictEqual(h.calls[0].body.stream, false); assert.strictEqual(h.calls[0].headers.Accept, undefined);
  assert.deepStrictEqual(h.got.map((g) => g.d.target), ['r7:0', 'r7:1', 'r7:2']); assert.strictEqual(h.LV.state().vm.state, 'ok');
  assert.strictEqual(h.got.length, 3, 'done.texts never lands a text twice');
});
test('the old server (400 bad_action): today\'s captions call, the texts in order, empty ones kept, a note; the next run skips write', async () => {
  const h = harness({ server: (b) => b.action === 'write' ? js({ error: 'bad_action' }, 400) : js({ texts: ['first new', '', 'third new'] }) });
  RUN(h, { ask: 'about breakfast' }); await h.wait(() => h.ends.length);
  assert.deepStrictEqual(h.calls.map((c) => c.body.action), ['write', 'captions']);
  const b = h.calls[1].body; assert.strictEqual(b.mode, 'write'); assert.strictEqual(b.clips.length, 3); assert.strictEqual(b.say, 'about breakfast'); assert.deepStrictEqual(b.taste, ['a ♥ text']); assert.deepStrictEqual(b.avoid, ['replaced']);
  assert.deepStrictEqual(h.got.map((g) => [g.d.target, g.d.text]), [['r7:0', 'first new'], ['r7:2', 'third new']]);
  const st = h.LV.state().vm; assert.strictEqual(st.note, 'Live details need the newest server'); assert.strictEqual(st.state, 'warn', 'a part kept its text');
  RUN(h); await h.wait(() => h.ends.length === 2); assert.deepStrictEqual(h.calls.slice(2).map((c) => c.body.action), ['captions'], 'one call, straight to the old way');
});
test('the old server for Talking: the spoken call with how many', async () => {
  const h = harness({ server: (b) => b.action === 'write' ? js({ error: 'bad_action' }, 400) : js({ texts: ['say one', 'say two'] }) });
  h.LV.run({ kind: 'spoken', n: 3, account: { id: 'a1' }, pool: [], avoid: [] }); await h.wait(() => h.ends.length);
  assert.strictEqual(h.calls[1].body.action, 'spoken'); assert.strictEqual(h.calls[1].body.n, 3);
  assert.deepStrictEqual(h.got.map((g) => g.d.text), ['say one', 'say two']); assert.ok(h.got.every((g) => g.d.target === null));
});
test('the stream breaks after start: "Connection lost", then the run is asked for by its id and finishes once', async () => {
  const head = ALL.slice(0, 12), cut = head.map((e) => frame(e.type, e.data)).join('');
  const h = harness({ server: (b) => b.action === 'write' ? sse([cut]) : js({ run: { status: 'done', events: ALL, done: ALL[25].data } }) });
  RUN(h); await h.wait(() => h.ends.length);
  const ids = h.calls.map((c) => c.body.action); assert.deepStrictEqual(ids, ['write', 'run']); assert.strictEqual(h.calls[1].body.id, h.calls[0].body.run);
  assert.ok(h.LV.state().vm.steps.some((s) => s.id === 'lost' && s.title === 'Connection lost. Getting your texts…'));
  assert.deepStrictEqual(h.got.map((g) => g.d.target), ['r7:0', 'r7:1', 'r7:2'], 'each text once'); assert.strictEqual(h.ends.length, 1);
});
test('409 running: the run is followed without "Connection lost"', async () => {
  let n = 0; const h = harness({ server: (b) => b.action === 'write' ? js({ error: 'running' }, 409) : js({ run: { status: ++n < 2 ? 'run' : 'done', events: ALL } }) });
  RUN(h); await h.wait(() => h.ends.length);
  assert.ok(!h.LV.state().vm.steps.some((s) => s.id === 'lost')); assert.strictEqual(h.got.length, 3); assert.ok(h.calls.filter((c) => c.body.action === 'run').length >= 2, 'asked again while it ran');
});
test('reopening the Studio: an unfinished run is asked for once; a finished one is only shown', async () => {
  const half = { id: 'run-1', account: 'a1', rollId: 'r7', cutSig: 'S1', kind: 'broll', done: false, t0: 1, events: ALL.slice(0, 17) };
  const h = harness({ store: { 'lowi.studio.run.v1': JSON.stringify(half) }, server: () => js({ run: { status: 'done', events: ALL } }) });
  h.LV.init(); await h.wait(() => h.ends.length);
  assert.deepStrictEqual(h.calls.map((c) => c.body), [{ action: 'run', id: 'run-1' }]);
  assert.deepStrictEqual(h.got.map((g) => g.d.target), ['r7:1', 'r7:2'], 'the text that had landed before is not put again');
  const h2 = harness({ store: { 'lowi.studio.run.v1': JSON.stringify(Object.assign({}, half, { done: true, events: ALL })) }, server: () => { throw new Error('no call'); } });
  h2.LV.init(); await h2.wait(() => false, 50); assert.strictEqual(h2.calls.length, 0); assert.strictEqual(h2.LV.state().vm.state, 'ok');
});
test('Stop: the stream is cut, the server is told, the texts already there stay, the row says Stopped', async () => {
  let ctl; const first = ALL.slice(0, 17).map((e) => frame(e.type, e.data)).join('');
  const h = harness({ server: (b) => b.action === 'stop' ? js({ ok: true }) : new Response(new ReadableStream({ start(c) { ctl = c; c.enqueue(new TextEncoder().encode(first)); } }), { headers: { 'content-type': 'text/event-stream' } }) });
  RUN(h); await h.wait(() => h.got.length === 1);
  h.LV.stop(); await h.wait(() => h.calls.length === 2);
  assert.deepStrictEqual(h.calls[1].body, { action: 'stop', id: h.calls[0].body.run });
  assert.strictEqual(h.got.length, 1); assert.strictEqual(h.LV.running(), false); assert.match(C.doneRow(h.LV.state().vm, 'en'), /^! Stopped · 1 new text/);
  try { ctl.close(); } catch (e) { }
});
test('the cut-signature guard: once the parts change, no more texts land, and a row says why', async () => {
  const r1 = ALL.slice(0, 17).map((e) => frame(e.type, e.data)).join(''), r2 = ALL.slice(17).map((e) => frame(e.type, e.data)).join('');
  let ctl; const h = harness({ server: () => new Response(new ReadableStream({ start(c) { ctl = c; c.enqueue(new TextEncoder().encode(r1)); } }), { headers: { 'content-type': 'text/event-stream' } }) });
  RUN(h); await h.wait(() => h.got.length === 1);
  h.setSig('S2'); ctl.enqueue(new TextEncoder().encode(r2)); ctl.close(); await h.wait(() => h.ends.length);
  assert.strictEqual(h.got.length, 1, 'only the text that came before the re-cut');
  assert.ok(h.LV.state().vm.steps.some((s) => s.id === 'cut' && s.state === 'warn' && s.title === 'The parts changed, texts not applied'));
});
test('before the stream: 401/403 open the Members page (not for a wrong origin), 429 says the limit, other errors in plain words', async () => {
  const h = harness({ server: () => js({ error: 'members' }, 403) }); RUN(h); await h.wait(() => !h.LV.running());
  assert.strictEqual(h.gates.length, 1); assert.strictEqual(h.LV.state().vm, null);
  const o = harness({ server: () => js({ error: 'origin' }, 403) }); RUN(o); await o.wait(() => !o.LV.running()); assert.strictEqual(o.gates.length, 0);
  const l = harness({ server: () => js({ error: 'limit' }, 429) }); RUN(l); await l.wait(() => l.ends.length);
  assert.strictEqual(l.LV.state().vm.error, 'limit'); assert.strictEqual(l.ends[0].run.state, 'fail');
  const b = harness({ server: () => js({ error: 'busy' }, 503) }); RUN(b); await b.wait(() => b.ends.length); assert.strictEqual(b.LV.state().vm.error, 'busy');
});
test('no answer before start: one more try with the same run id, then a plain failure; offline says offline', async () => {
  const h = harness({ server: () => { throw new TypeError('network'); } }); RUN(h); await h.wait(() => h.ends.length);
  assert.strictEqual(h.calls.length, 2); assert.strictEqual(h.calls[0].body.run, h.calls[1].body.run); assert.strictEqual(h.LV.state().vm.error, 'ai_failed');
  const o = harness({ offline: true, server: () => { throw new TypeError('network'); } }); RUN(o); await o.wait(() => o.ends.length); assert.strictEqual(o.LV.state().vm.error, 'offline');
});
test('the window is a log a screen reader follows, named Live', () => {
  const h = harness({ L: 'es', server: () => js({}) }); h.LV.mount(h.host);
  assert.deepStrictEqual(h.host.attrs, { role: 'log', 'aria-live': 'polite', 'aria-label': 'En directo' }); assert.strictEqual(h.host.hidden, true, 'hidden while there is nothing to show');
});
test('the first row says what was sent: your wish, or the pasted text', () => {
  const h = harness({ server: () => new Promise(() => { }) });
  RUN(h, { paste: 'nobody tells you this\nabout breakfast' });
  const w = h.LV.state().vm.steps[0]; assert.strictEqual(w.id, 'wish'); assert.match(w.title, /“nobody tells you this about breakfast…”/);
});
