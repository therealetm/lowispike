/* Studio follow-ups (10 Dec 2026, after the one-screen Studio 20261210-064719): the live window shows a Writer's thought line once,
   phones load the changed ai-media.js / ai-use.js, and an Editor reading copied onto another draft is no reading (LS-STUDIO-EDITOR-ECHO). */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const { edgeSource } = require('./lib-edge-source.cjs');
const W = require('./lib-studio-engine-world.cjs');
const C = require('../studio/live-core.js');
const R = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const E = {};
vm.runInNewContext(edgeSource('supabase/functions/studio-ai/engine.ts') + '\nOUT.engEchoes=engEchoes;OUT.engEchoFail=engEchoFail;OUT.engVerdict=engVerdict;', { OUT: E, crypto: require('node:crypto').webcrypto, TextEncoder, console });

test('live window: the same thought from two Writer calls of one step shows once; another step or other words still show', () => {
  const t = (seq, text, step) => ({ type: 'thought', data: { seq, who: 'writer', step: step || 'write', text } });
  const evs = [{ type: 'step', data: { seq: 1, id: 'write', state: 'run', p: { n: 6 } } }, t(2, 'Planning the punchlines: Slot 1: the last line has to flip the diet shame into self-respect.'),
    t(3, 'Planning the punchlines: Slot 1: the last line has to flip the diet shame into self-respect.'), t(4, 'planning the punchlines   slot 1, the last line has to flip the diet shame into self-respect'),
    t(5, 'Slot 2 borrows the confession shape.'), t(6, 'Planning the punchlines: Slot 1: the last line has to flip the diet shame into self-respect.', 'fix'), t(7, '   ')];
  const m = evs.reduce((v, e) => C.liveReduce(v, e, 'en'), C.blank());
  const w = m.steps.find((s) => s.id === 'write'), f = m.steps.find((s) => s.id === 'fix');
  assert.deepStrictEqual([...w.thoughts], ['Planning the punchlines: Slot 1: the last line has to flip the diet shame into self-respect.', 'Slot 2 borrows the confession shape.']);
  assert.strictEqual(f.thoughts.length, 1, 'the rewrite step has its own lines');
});

test('the phones load the changed helpers: ai-media.js, ai-use.js and live-core.js have new tags', () => {
  const h = R('studio/index.html');
  /* updated 27 Dec 2026 (Remix, DECISIONS.md "27 Dec 2026: Remix"): ai-media.js v4, it now hands its server call, its photo store and its credits to remix.js. Before: v=3 */
  /* updated 27 Dec 2026 (evening, DECISIONS.md "27 Dec 2026 (evening): one screen, a generator"): v5, a refused request carries what Google said (for the owner), and Google having it switched off is said plainly. Before: v=4 */
  /* updated 27 Dec 2026 (night; DECISIONS.md "27 Dec 2026 (night): which model makes it, and your own key"): ai-media.js v6 (it keeps a member's own
     key on the phone and puts it into the one request that needs it), ai-use.js v5 (the owner's page says how the other video models
     are paid). Before: v=5 and v=4 */
  /* updated 29 Dec 2026 (DECISIONS.md "Food video: one tap, made on the phone"): ai-media.js v14, its Food video page films on the phone (v8 the same morning). Before: v=7 */
  /* updated 29 Dec 2026 (DECISIONS.md "Food video: one tap, made on the phone", the food fills the frame): ai-media.js v15, it keeps the food's box and says what the video cost and who made it. Before: v=14 */
  /* updated 29 Dec 2026, later (the hand-off, studio/handoff.js): ai-media.js v16, the Food video page's first button hands the plate to the person's own assistant; the on-phone video is the second. Before: v=15 */
  /* updated 29 Dec 2026, night (DECISIONS.md "Preview first, then your OK"): ai-media.js v17, a video at the assistant says in its row how far it is. Before: v=16 */
  assert.match(h, /<script src="ai-media\.js\?v=19"><\/script>/); assert.match(h, /<script src="ai-use\.js\?v=5"><\/script>/); /* updated 10 Dec 2026 (Studio phase 6, camera-first screen): live-core v3 */ assert.match(h, /<script src="live-core\.js\?v=3"><\/script>/);
});

test('engEchoes: a reading repeated for another text is an echo; the same text twice is not; the second answer that echoes again fails as "sense"', () => {
  assert.deepStrictEqual([...E.engEchoes(['feeling good matters more than losing fast', 'Feeling good matters more than losing fast!', 'stop eating the old way'], ['feeling good beats fast', 'i just stopped eating the old way', 'x'])], [1]);
  assert.deepStrictEqual([...E.engEchoes(['a', 'a', ''], ['same text', 'same  text', 'y'])], [], 'one text written twice may read the same');
  assert.deepStrictEqual([...E.engEchoes(['', ''], ['a', 'b'])], [], 'no reading is not an echo (it already fails as unjudged)');
  const v = E.engVerdict({ hook: 5, sense: 5, payoff: 5, complete: 5, niche: 5, voice: 5, fresh: 5, safe: true, got: 'x', reason: 'Sharp.' }, { slot: 3, cand: 1, text: 'a\nb' });
  assert.strictEqual(v.pass, true);
  const f = E.engEchoFail(v); assert.strictEqual(f.pass, false); assert.strictEqual(f.fails[0], 'sense'); assert.ok(f.s.sense <= 2); assert.match(f.reason, /another draft's reading/);
  assert.strictEqual(E.engEchoFail(f).fails.filter((x) => x === 'sense').length, 1);
});

test('server: an Editor that copies one reading onto two drafts is asked again for the second, on its own; a distinct reading counts', async () => {
  const w = W.world(Object.assign({}, W.MAIN, { echo: {} }));
  const r = await w.call('member', W.req(1)); assert.strictEqual(r.status, 200);
  const eds = w.st.log.filter((l) => l.kind === 'editor'), lone = eds.filter((l) => (l.prompt.match(/^Draft \d+\.\d+ · /gm) || []).length === 1);
  const ks = w.st.echoed || []; assert.ok(ks.length >= 1); assert.strictEqual(lone.length, ks.length, 'one lone re-ask per copied reading');
  for (const k of ks) {
    assert.ok(lone.some((l) => new RegExp('^Draft ' + k.slot + '\\.' + k.cand + ' · ', 'm').test(l.prompt)), 'the copied draft is the one asked again');
    const vs = W.ofType(r.events, 'verdict').filter((e) => e.data.by === 'editor' && e.data.slot === k.slot && e.data.cand === k.cand);
    assert.strictEqual(vs.length, 1, 'one verdict per draft'); assert.notStrictEqual(vs[0].data.got, k.got, 'its own reading');
  }
  /* every final has a reading of its own */
  const done = W.ofType(r.events, 'done')[0].data, gots = done.texts.filter((x) => x.checked !== false).map((x) => x.point);
  assert.strictEqual(new Set(gots).size, gots.length);
});

test('server: when the lone re-ask echoes again, that draft fails as "sense" and never becomes a text', async () => {
  const w = W.world(Object.assign({}, W.MAIN, { echo: { again: true } }));
  const r = await w.call('member', W.req(1)); assert.strictEqual(r.status, 200);
  const ks = w.st.echoed || []; assert.ok(ks.length >= 1);
  const written = {}; for (const e of r.events) if (e.type === 'draft' || e.type === 'repair') written[e.data.slot + '.' + e.data.cand] = e.data.text;
  for (const k of ks) {
    const v = W.ofType(r.events, 'verdict').find((e) => e.data.by === 'editor' && e.data.slot === k.slot && e.data.cand === k.cand);
    assert.strictEqual(v.data.pass, false); assert.ok(v.data.fails.includes('sense')); assert.match(v.data.reason, /another draft's reading/);
    assert.ok(!W.ofType(r.events, 'done')[0].data.texts.some((x) => x.slot === k.slot && x.text === written[k.slot + '.' + k.cand]));
  }
});
