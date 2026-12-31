/* Missing texts of saved videos (31 Dec 2026, Emmanuel: "in the playlist, some of them don't even have the whole entire script ... it should give
   me something that I take to [the assistant] ... maybe it can guess ... But it has to say it ... just go get [the] TikTok link and send it to me").
   studio/find-core.js, studio/find.js, the server's "find", what the address tells. DECISIONS.md "missing texts". */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const R = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), C = require('../studio/find-core.js'), CC = require('../studio/connect-core.js');
const { world, UIDS } = require('./lib-studio-engine-world.cjs');
const V = [{ who: '@lena.kocht', hook: 'Three things "nobody" says', link: 'https://www.tiktok.com/@lena.kocht/video/7300000000000000101' }, { who: '@tom', hook: '', link: '' }, { who: '', hook: 'Eggs', link: 'javascript:alert(1)' }];

test('the job names every video with a number, its link or "please search", and says that a guess must be called a guess, in three languages', () => {
  for (const [l, no, gu] of [['en', 'no link, please search for it', 'Never call a guess found'], ['de', 'kein Link, bitte such es', 'Nenn eine Vermutung nie found'], ['es', 'sin enlace, búscalo', 'Nunca llames found']]) {
    const j = C.job(V, l); assert.ok(j.includes('1. ') && j.includes(V[0].link) && j.split(no).length === 3 && j.includes(gu), l); assert.ok(!/javascript:/.test(j)); assert.ok(!/[–—]/.test(j)); assert.ok(C.order(l, j, 'https://x.example/a').includes('https://x.example/a')); assert.doesNotMatch(C.order(l, j, ''), /1\. (Open|Öffne|Abre) (this|diesen|este)/);
  }
  const many = C.job(Array.from({ length: 40 }, () => ({ who: '@' + 'a'.repeat(80), hook: 'x'.repeat(400), link: 'https://www.tiktok.com/' + 'b'.repeat(280) })), 'de'); assert.ok(many.length < 14000, 'fits the server: ' + many.length); assert.ok(!many.includes('\n21. '));
  for (const k of ['ask', 'vids', 'by', 'first', 'nolink', 'rules', 'back', 'b1', 'b2']) assert.strictEqual(C._W[k].length, 3, k); assert.ok(C._W.r.every((r) => r.length === 3));
});
test('what comes back: one answer per video, a "found" without words asks for the link, junk is dropped', () => {
  const l = C.clean([{ n: 1, state: 'found', text: ' "Hello   there" ' }, { n: 1, state: 'guess', text: 'again' }, { n: 2, state: 'FOUND', text: '' }, { n: 3, state: 'guess', text: 'Eggs are fine', note: 'from the caption' }, { n: 9, state: 'found', text: 'out of range' }, { n: 2.2, state: 'dunno', text: 'x' }, null, 'x'], 3);
  assert.deepStrictEqual(l, [{ n: 1, state: 'found', text: 'Hello there', note: '' }, { n: 2, state: 'link', text: '', note: '' }, { n: 3, state: 'guess', text: 'Eggs are fine', note: 'from the caption' }]); assert.deepStrictEqual(C.clean('x', 3), []);
});
test('an answer copied out of the chat is understood: lines, bold marks, words over several lines, German states, JSON', () => {
  const l = C.read('Here you go:\n**1 | found | First line\nsecond line\n2 | Vermutung | Vielleicht das\n3) link | Bitte schick mir den Link', 3);
  assert.deepStrictEqual(l.map((x) => [x.n, x.state, x.text, x.note]), [[1, 'found', 'First line\nsecond line', ''], [2, 'guess', 'Vielleicht das', ''], [3, 'link', '', 'Bitte schick mir den Link']]);
  assert.strictEqual(C.read('```json\n{"videos":[{"n":2,"state":"found","text":"abc def"}]}\n```', 3)[0].text, 'abc def'); assert.deepStrictEqual(C.read('I could not do it', 3), []);
});
const JOB = C.job(V, 'de'), req = (o) => ({ action: 'find', n: 3, lang: 'de', ui: 'de', job: JOB, ask_id: '22222222-2222-4222-8222-222222222222', ...o });
test('the server lays the job down for the person\'s own assistant, connected or not; the app\'s own AI and the share stay out of it', async () => {
  const w = world({ on: false, env: { GEMINI_API_KEY: 'k' }, brain: () => ({ videos: [{ n: 1, state: 'found', text: 'Eins zwei', note: '' }, { n: 3, state: 'guess', text: 'Eier', note: 'aus der Beschreibung' }, { n: 44, state: 'found', text: 'no' }, null] }) });
  let r = await w.call('member', req()); if (r.status === 202) r = await w.call('member', req());
  assert.strictEqual(r.status, 200); assert.deepStrictEqual(r.body.videos.map((x) => [x.n, x.state, x.text]), [[1, 'found', 'Eins zwei'], [3, 'guess', 'Eier']]);
  const a = w.ai.asks[0]; assert.deepStrictEqual([a.kind, a.uid, a.title], ['find', UIDS.member, 'Die fehlenden Texte deiner Videos']); assert.ok(a.prompt.startsWith(JOB)); assert.ok(a.format.properties.videos); assert.deepStrictEqual([w.ai.quick.length, w.ai.takes.length], [0, 0]);
});
test('only members, one to twenty videos, a real job', async () => {
  const w = world({ on: false, brain: () => ({ videos: [{ n: 1, state: 'found', text: 'abc' }] }) });
  for (const o of [{ n: 0 }, { n: 21 }, { n: 1.5 }, { n: 'x' }, { job: 'x' }, { job: 'x'.repeat(14001) }]) { const r = await w.call('member', req(o)); assert.strictEqual(r.status, 400, JSON.stringify(o).slice(0, 30)); }
  const r = await w.call('other', req()); assert.ok(r.status === 403 || r.status === 401); assert.strictEqual(w.ai.asks.length, 0);
});
test('the address: one plain errand, no key and nothing to set up; the page keeps a guess apart from real words', () => {
  const d = CC.packDoc('https://x.example', 'a'.repeat(43), 1, 'find'), s = JSON.stringify(d); assert.match(d.step_2, /"state": "found"/); assert.doesNotMatch(s, /token|Bearer|schedule|every minute|connect/i); assert.ok(s.length < 1900); assert.match(CC.packDoc('https://x.example', 'a'.repeat(43), 1).step_2, /"texts"/);
  assert.match(R('supabase/functions/studio-mcp/index.ts'), /a\.kind === "find"\)\) return passOut\(200, CC\.packDoc\(URL0, token, asks\.length, "find"\)\)/);
  const f = R('studio/find.js'), h = R('studio/handoff.js'); assert.match(f, /if \(a\.state === 'found'\) \{ gotPut\(id, null\); found\.push/); assert.match(f, /PV\.keep\(found\)/); assert.doesNotMatch(f, /keep\(NEW/); assert.match(h, /if \(g\) \{ put\(g\); x\.msg = W\.StudioFind\.guessSay\(\)/);
  const i = R('studio/index.html'), at = (x) => i.indexOf('src="' + x + '?v='); assert.ok(at('pick-video.js') > 0 && at('find-core.js') > 0 && at('find-core.js') < at('find.js'));
});
