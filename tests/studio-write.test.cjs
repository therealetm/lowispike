'use strict';
/* 9 Dec 2026 (Emmanuel: "the text that it generates is nonsensical ... like minus signs, dashes or slashes ... the texts don't fit the
   viral swipe file ... The knowledge chat is also kind of stupid: it goes 'I didn't find this in the PDFs'"). The writer
   (supabase/functions/studio-ai/write.ts) and Misty's custom-GPT prompt (supabase/functions/knowledge/index.ts). */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const { edgeSource } = require('./lib-edge-source.cjs'), { ownAi } = require('./lib-own-ai.cjs');
const W = {}; vm.runInNewContext(edgeSource('supabase/functions/studio-ai/write.ts') + '\nOUT.clean=clean;OUT.problems=problems;OUT.buildPrompt=buildPrompt;OUT.parseTexts=parseTexts;OUT.finish=finish;OUT.shapeOf=shapeOf;OUT.stripRules=stripRules;', { OUT: W, Set });

test('clean: no dashes, slashes, hashtags, labels, quotes or list marks; words with a hyphen and 24/7 stay', () => {
  assert.strictEqual(W.clean('1. "my doctor said — eat less / move more"'), 'my doctor said, eat less\nmove more');
  assert.strictEqual(W.clean('Text 3: nobody tells you - breakfast matters #food #diabetes'), 'nobody tells you, breakfast matters');
  assert.strictEqual(W.clean('sugar-free is not free of sugar \u{1F35E}'), 'sugar-free is not free of sugar');
  assert.strictEqual(W.clean('he/she said 24/7 -- ok'), 'he or she said 24/7, ok');
  assert.strictEqual(W.clean('- first line\n- second line'), 'first line\nsecond line');
  assert.strictEqual(W.clean('love it \u{1F35E}', { emoji: true }), 'love it \u{1F35E}');
});

test('problems: half thoughts, copies, repeats and wrong lengths are caught', () => {
  assert.deepStrictEqual([...W.problems('i stopped eating bread and')], ['fragment']); assert.ok(W.problems('and then the').includes('fragment')); /* changed 10 Dec 2026 (review of owner message 13): "i" at the end is a whole thought ("and then it was me and i"), only articles, conjunctions and possessives dangle */
  for (const ok of ['being cooked for by someone who loves carbs\nis like taking a test you didn\'t study for', 'claro que sí', 'komm einfach mit', 'what you came for']) assert.ok(!W.problems(ok).includes('fragment'), ok);
  for (const bad of ['i stopped eating bread because', 'pero', 'und dann aber', 'this is my']) assert.ok(W.problems(bad).includes('fragment'), bad);
  assert.ok(W.problems('ok then').includes('short'));
  assert.ok(W.problems('the older i get the less i explain myself', { examples: ['the older i get\nthe less i explain myself'] }).includes('copy'));
  assert.ok(W.problems('walking after dinner changed my mornings', { have: ['Walking after dinner changed my mornings!'] }).includes('repeat'));
  assert.ok(W.problems(Array(40).fill('word').join(' '), { max: 10 }).includes('long'));
  assert.deepStrictEqual([...W.problems('nobody warned me that cooking at home\nwould save my evenings', { max: 12, min: 6 })], []);
});

test('the prompt: the creator, the swipe file as real examples, today\'s ask, plain rules; no batch rules, no " / " joins', () => {
  const p = W.buildPrompt({ brief: 'HOW TO WRITE THIS BATCH (rule): x.\n\nI am a dad who cooks low carb.', pocket: 'breakfast', say: 'something about mornings',
    examples: [{ screen: 'the older i get / the less i explain myself' }, { screen: 'nobody tells you this' }, { screen: 'nobody tells you this' }], taste: ['a\nb c d'], avoid: ['x / y z'], n: 3, lang: 'German', lens: [10, 12, 8] });
  assert.match(p, /I am a dad who cooks low carb\./); assert.doesNotMatch(p, /HOW TO WRITE THIS BATCH/);
  assert.match(p, /Example 1:\nthe older i get\nthe less i explain myself/); assert.doesNotMatch(p, /Example 3:/, 'the same example once');
  assert.match(p, /TOPIC OF THIS BATCH: breakfast/); assert.match(p, /TODAY'S REQUEST from the creator \(follow it for topic, tone and wording\): something about mornings/);
  assert.match(p, /in German\./); assert.match(p, /text 1 about 10 words, text 2 about 12 words, text 3 about 8 words/);
  assert.match(p, /No dashes of any kind, no slashes, no hashtags/); assert.match(p, /make complete sense on its own to a stranger/);
  assert.doesNotMatch(p, / \/ /);
  const r = W.buildPrompt({ paste: 'my fridge is my coach', n: 4, lang: 'English' });
  assert.match(r, /TODAY: write 4 new versions of this text/); assert.match(r, /<<<\nmy fridge is my coach\n>>>/);
});

test('the answer is read as JSON, a bare array or paragraphs, never cut at "---" into pieces', () => {
  assert.deepStrictEqual([...W.parseTexts('{"texts":["a b c","d e f"]}')], ['a b c', 'd e f']);
  assert.deepStrictEqual([...W.parseTexts('```json\n["a b c"]\n```')], ['a b c']);
  assert.deepStrictEqual([...W.parseTexts('one two three\n\nfour five six')], ['one two three', 'four five six']);
  const f = W.finish(['good text about my morning walk', 'i stopped eating bread and', 'Text 3: dinner at six — bed at ten'], { n: 3, lang: 'English', examples: [] });
  assert.deepStrictEqual([...f.good], ['good text about my morning walk', 'dinner at six, bed at ten']); assert.strictEqual(f.bad.length, 1);
});

/* the server, run for real against a recorded model answer: junk is thrown out and asked for again */
const json = (b, s) => new Response(JSON.stringify(b), { status: s || 200, headers: { 'Content-Type': 'application/json' } });
function server(answers) {
  const env = { SUPABASE_URL: 'https://sb.test', SUPABASE_ANON_KEY: 'anon', SUPABASE_SERVICE_ROLE_KEY: 'service', GEMINI_API_KEY: 'g' };
  let handler = null; const calls = []; let k = 0;
  /* 30 Dec 2026 (DECISIONS.md "the Creator Studio has no AI of its own"): the answers come from the person's own assistant, one task each (null: it could not do it). Before: Gemini; calls[] held its requests. */
  const own = ownAi((ask) => { calls.push(ask); const a = answers[Math.min(k++, answers.length - 1)]; return a && { texts: a }; });
  const c = vm.createContext({ Deno: { env: { get: (x) => env[x] }, serve: (f) => { handler = f; } }, fetch: async (u, init) => { u = String(u); const mine = await own.route(u, init); if (mine) return mine; assert.ok(!u.includes('googleapis'), 'no other AI is asked');
    if (u.endsWith('/auth/v1/user')) return json({ id: '00000000-0000-4000-8000-000000000001' });
    if (u.endsWith('/rpc/is_app_owner')) return json(true); if (u.endsWith('/rpc/ai_take')) return json('ok');
    if (u.includes('/rest/v1/')) return json([]);
    return json({}, 404); }, Response, Request, Headers, URL, URLSearchParams, TextEncoder, TextDecoder, setTimeout, clearTimeout, atob, btoa, console: { error() { }, log() { }, warn() { } } });
  vm.runInContext(edgeSource('supabase/functions/studio-ai/index.ts'), c);
  return { calls, call: async (body) => { const r = await handler(new Request('https://fn.test/x', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' }, body: JSON.stringify(Object.assign(own.name(), body)) })); return { status: r.status, body: await r.json() }; } };
}
const EX = [{ screen: 'nobody tells you this\nabout breakfast' }, { screen: 'i stopped counting\ni started cooking' }];

test('server: texts that are not good are asked for once more; an assistant that cannot do it is said so', async () => {
  const s = server([['my kids finally eat vegetables — i hid them in the sauce', 'and then i', 'nobody tells you this about breakfast'], ['dinner at six changed how i sleep at night']]);
  const r = await s.call({ action: 'captions', mode: 'write', brief: 'I cook for busy parents.', examples: EX, clips: [{ sec: 6 }, { sec: 6 }], lang: 'en' });
  assert.strictEqual(r.status, 200);
  assert.deepStrictEqual(r.body.texts, ['my kids finally eat vegetables, i hid them in the sauce', 'dinner at six changed how i sleep at night']);
  /* 30 Dec 2026: two tasks for one tap, never a third; which model writes is the assistant's own business. Before: gemini-3.5-flash, then 3-flash when busy. */
  assert.deepStrictEqual(s.calls.map(c => [c.kind, c.step]), [['write', 'write'], ['write', 'fix']]); assert.match(s.calls[0].place, /Creator Studio/); assert.strictEqual(s.calls[0].format.properties.texts.type, 'array');
  const no = server([null]), T = { ask_id: '00000000-0000-4000-8000-0000000000aa', action: 'captions', mode: 'write', brief: 'x', clips: [{ sec: 6 }], lang: 'en' }; assert.strictEqual((await no.call(T)).status, 202, 'first it waits');
  const z = await no.call(T); assert.strictEqual(z.status, 502); assert.strictEqual(z.body.error, 'helper_failed'); assert.strictEqual(no.calls.length, 1, 'the same tap never asks twice');
  const again = s.calls[1].prompt;
  assert.match(again, /Write 1 new texts/); assert.match(again, /ALREADY USED[\s\S]*my kids finally eat vegetables/);
});

test('server: Spoken goes through the same writer; the self-test needs the queue\'s tick', async () => {
  const s = server([['nobody warned me that cooking at home would fix my evenings', 'the day i stopped skipping breakfast was the day i stopped snacking']]);
  const r = await s.call({ action: 'spoken', brief: 'x', examples: EX, n: 2, lang: 'de' });
  assert.strictEqual(r.status, 200); assert.strictEqual(r.body.texts.length, 2);
  assert.match(s.calls[0].prompt, /TALKING videos[\s\S]*in German\./); assert.strictEqual(s.calls[0].lang, 'German');
  /* 30 Dec 2026: the self-test called the app's own AI, so it is gone with it (400: no such action); its texts are kept beside the tests. Before: 403 without the queue's tick, supabase/functions/studio-ai/legacy.ts. */
  assert.strictEqual((await s.call({ action: 'selftest' })).status, 400); assert.ok(!fs.existsSync(path.join(__dirname, '../supabase/functions/studio-ai/legacy.ts')));
  const L = fs.readFileSync(path.join(__dirname, 'studio-legacy-writer.ts'), 'utf8');
  assert.match(L, /Used ONLY by the deploy self-test/); assert.match(L, /no real person, no real account/);
});

test('Misty: "all" or "alle" in a normal question goes to her, only "list ..." to the index; no files = she still answers', () => {
  const fn = fs.readFileSync(path.join(__dirname, '../supabase/functions/knowledge/index.ts'), 'utf8');
  const core = fn.slice(fn.indexOf('// KCORE START'), fn.indexOf('// KCORE END')), X = {};
  vm.runInNewContext(core + '\nOUT.kRoute=kRoute;OUT.kPrompt=kPrompt;', { OUT: X, Set });
  assert.strictEqual(X.kRoute('What do you think about all the hooks in my files?').type, 'ask');
  assert.strictEqual(X.kRoute('Kannst du mir alle Tipps zum Abnehmen erklären?').type, 'ask');
  assert.strictEqual(X.kRoute('List all founders').type, 'list');
  assert.match(fn, /if \(!allowed\.length\) return plainAnswer\(q, history, lang\);/);
  /* 30 Dec 2026: the question goes to the person's own assistant with everything found; the deploy check that asked Gemini is gone. Before: gemini2(kPrompt(...), ANSWER_MODELS). */
  assert.match(fn, /function plainAnswer\(q, history, lang\) \{ return \{ job: true, path: "plain"[^\n]*ask: kPrompt\(q, \[\], history, lang\)/); assert.match(fn, /h\.ask\("answer", \{ kind: "question"/); assert.doesNotMatch(fn, /generativelanguage|gemini2\(/);
  const p = X.kPrompt('hi', [], [], 'en'); assert.match(p, /like a custom GPT/); assert.match(p, /Never reply only that the files do not contain it/);
});

test('server: when both tries only miss the length, the card still gets a text; a fragment never comes back', async () => {
  const s = server([['eat eggs first', 'and then i'], ['soup tonight', 'so when we']]);
  const r = await s.call({ action: 'captions', mode: 'write', brief: 'x', clips: [{ sec: 8 }], lang: 'en' });
  assert.strictEqual(r.status, 200); assert.deepStrictEqual([...r.body.texts], ['eat eggs first']);
});
