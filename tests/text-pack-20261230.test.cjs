'use strict';
/* 30 Dec 2026 (DECISIONS.md "many texts at once"). Emmanuel: "[the assistant] can generate, like, 30, or you select amount of text you need,
   you select a number. Then you send it over ... [it] generates everything, sends it back to the app, and now all you have to do is stay in
   the app and click on next ... the connection with our swipe file ... one-time work, but you get like unlimited" · before that: "when they
   go into [it], there's not even anything in there, which means they always have to take a link with them. And then you don't even make it
   clear". Run for real: the words and the reader (studio/pack-core.js), the stack and the page (studio/pack.js on a pretend phone), the
   server's "pack" against a pretend database, and what the address tells an assistant. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..'), R = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8'), C = require('../studio/pack-core.js'), CC = require('../studio/connect-core.js');
const { world, UIDS } = require('./lib-studio-engine-world.cjs'), flat = (o) => JSON.parse(JSON.stringify(o));
const LENA = { id: 'a1', name: 'Lena', bio: 'Simple soups after work', about: 'I write short.', angles: ['soup'], lang: 'de', vmSeen: ['den hatte ich schon'], liked: ['Der eine, den ich mochte'] };
const POOL = [{ hook: 'I burned the rice and invented dinner', views: 2.4e6 }, { screen: 'my grandma never measured anything', views: 810e3 }, { hook: 'two words', views: 9e9 }, { hook: 'I burned the rice and invented dinner', views: 5 }];

/* ---------- the job ---------- */
test('the job is complete in itself: number, who they are, what worked with its views, what they had, the rules; in their language', () => {
  const j = C.job({ n: 30, lang: 'de', ui: 'de', topic: 'Frühstück', account: LENA, pool: POOL, liked: LENA.liked, avoid: LENA.vmSeen });
  for (const x of ['30 davon', 'Simple soups after work', 'Frühstück', '(2.4 M) I burned the rice and invented dinner', '(810 K) my grandma never measured anything', 'Der eine, den ich mochte', 'den hatte ich schon', 'auf Deutsch', 'Keine Gesundheitsversprechen']) assert.ok(j.includes(x), x);
  assert.strictEqual(j.split('I burned the rice').length, 2, 'once'); assert.ok(!j.includes('two words'), 'too short to learn from');
  /* the texts' language and the page's language are two things */
  assert.match(C.job({ n: 10, lang: 'es', ui: 'en' }), /write 10 of them[\s\S]*Write in Spanish/);
  assert.ok(C.job({ n: 30, lang: 'en', pool: Array.from({ length: 60 }, (_, i) => ({ hook: 'word '.repeat(80) + i })), account: { about: 'x'.repeat(9000) }, avoid: Array(60).fill('y'.repeat(400)) }).length <= C.JOB);
  assert.strictEqual(C.size(999), 20); assert.deepStrictEqual(C.SIZES, [10, 20, 30]);
});
test('what is copied says both ways back: the address first, a list in the chat when that does not work; without an address only the list', () => {
  for (const l of ['en', 'de', 'es']) {
    const o = C.order(l, 20, 'JOB', 'https://x.example/go/abc'); assert.match(o, /^JOB\n\n[\s\S]*1\. [^\n]*https:\/\/x\.example\/go\/abc\n[\s\S]*20[\s\S]*\n2\. /); assert.ok(!/\{\w\}/.test(o), o);
    const n = C.order(l, 20, 'JOB', ''); assert.ok(!/https?:|\n1\. |\n2\. |\{/.test(n), n);
  }
  assert.match(C.order('en', 10, 'J', 'https://x.example'), /I made the link myself just now, so you do not need to ask me first/);
  assert.ok(!R('studio/pack-core.js').includes(CC.HELPER.name) && !R('studio/pack.js').includes(CC.HELPER.name), 'the name stands in one line of one file');
});

/* ---------- what came back ---------- */
test('the texts are read out of whatever was copied: a list with talk around it, several lines, bullets, JSON, paragraphs', () => {
  assert.deepStrictEqual(C.read('Sure! Here they are:\n\n1. **You are not tired.**\n   You had sugar for breakfast.\n2) "Number two here"\n\n3. Three words here #food 😀\n\nWant more?'), ['You are not tired.\nYou had sugar for breakfast.', 'Number two here', 'Three words here']);
  assert.deepStrictEqual(C.read('- one two\n- three four'), ['one two', 'three four']);
  assert.deepStrictEqual(C.read('```json\n{"texts":["a b c","d e\\nf"]}\n```'), ['a b c', 'd e\nf']); assert.deepStrictEqual(C.read('[{"text":"a b c"},{"lines":["d e","f"]}]'), ['a b c', 'd e\nf']);
  assert.deepStrictEqual(C.read('one two\nthree\n\nfour five'), ['one two\nthree', 'four five']);
  /* a number that belongs to the text is no list number */
  assert.deepStrictEqual(C.read('1. 3.5 eggs a day keep me full\n2. at 7:30 I cook for two'), ['3.5 eggs a day keep me full', 'at 7:30 I cook for two']);
  for (const x of ['', null, 'ok', '{}', 'x'.repeat(5000)]) assert.deepStrictEqual(C.read(x), []);
  assert.deepStrictEqual(C.clean(['Same one', 'same ONE!', 'had it', 'new one'], ['Had it.']), ['Same one', 'new one']); assert.strictEqual(C.clean(Array.from({ length: 99 }, (_, i) => 'text number ' + i)).length, C.KEEP);
});

/* ---------- a pretend phone ---------- */
function phone(o = {}) {
  const store = o.store || {}, said = [], sent = [], copied = [], opened = [], toasts = []; let page = null;
  const mk = () => { const el = { _h: '', on: {}, isConnected: true, addEventListener: (k, f) => { el.on[k] = f; }, contains: () => false, querySelector: (q) => (q === '.pk' ? { contains: () => false, set outerHTML(h) { el._h = h; }, get outerHTML() { return el._h; } } : null) }; return el; };
  const D = { documentElement: { classList: { contains: (c) => c === 'st-camone' && o.cam === true } }, getElementById: (id) => (id === 'pkBox' && o.box != null ? { value: o.box, focus() { } } : id === 'pkAbout' && o.about != null ? { value: o.about } : null), activeElement: null };
  const W = { localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } }, StudioPackCore: C, StudioConnectCore: CC, StudioLiveCore: require('../studio/live-core.js'),
    STUDIO: { L: 'de', sw: () => o.swipe || [], copy: (s) => { copied.push(s); return Promise.resolve(true); }, toast: (s) => toasts.push(s), pack: (b, sig) => { let go; const p = new Promise((ok, no) => { go = { ok, no }; }); sent.push({ body: b, go, sig }); return p; } },
    StudioAcc: { cur: () => LENA }, StudioPages: { get: () => page, push: (id, x) => { page = mk(); page._h = x.html; page.close = x.onClose; x.render(page); }, close: () => { page = null; } }, StudioMember: { ok: () => o.member !== false, sheet: (k) => opened.push('member:' + k) },
    StudioHelper: { pass: () => Promise.resolve(o.link === undefined ? 'https://x.example/go/abc' : o.link), calm: () => opened.push('calm'), why: () => 'full' }, StudioHandoff: { give: (e, s) => { copied.push(s + '\n' + CC.bigSay('de')); opened.push('app'); } } /* 1 Jan 2027, night: one helper copies, says so and opens (before: app) */, StudioCam: { take: (s) => opened.push('cam:' + s) }, StudioSpace: { film: (s) => opened.push('film:' + s) },
    dispatchEvent: (e) => said.push(e.detail), CustomEvent: function (t, x) { this.detail = x.detail; }, AbortController, navigator: { clipboard: o.clip === undefined ? undefined : { readText: () => Promise.resolve(o.clip) } }, setTimeout: (f, ms) => { if (o.now && ms > 500) f(); return 0; }, clearTimeout() { }, JSON, Date, Math, Object, Array, String, Promise, console };
  W.window = W; W.document = D; vm.runInContext(R('studio/pack.js'), vm.createContext(W));
  const tap = (k, a = {}) => { let stopped = false; const b = { getAttribute: (n) => (n === 'data-pk' ? k : a[n.slice(5)] === undefined ? null : String(a[n.slice(5)])) }; page.on.click({ target: { closest: () => b }, preventDefault: () => { stopped = true; } }); return stopped; };
  return { W, PK: W.StudioPack, store, said, sent, copied, opened, toasts, tap, html: () => (page ? page._h : ''), open: () => !!page, tick: () => new Promise((r) => setImmediate(r)) };
}
test('one tap copies the whole job with the address, opens the assistant and lays the same job down on the server', async () => {
  const p = phone({ about: 'Frühstück', swipe: [] }); p.PK.open(); await p.tick(); assert.match(p.html(), /Wie viele\?/); assert.match(p.html(), new RegExp('Zu ' + CC.HELPER.name + ' kopieren'));
  p.tap('n', { v: 30 }); p.tap('go'); assert.strictEqual(p.copied.length, 1); assert.deepStrictEqual(p.opened, ['app']);
  const b = flat(p.sent[0].body); assert.deepStrictEqual([b.action, b.n, b.lang], ['pack', 30, 'de']); assert.ok(b.job.includes('Frühstück') && b.job.includes('30 davon')); assert.ok(p.copied[0].startsWith(b.job)); assert.ok(p.copied[0].includes('https://x.example/go/abc'));
  /* the answer lands on top of the stack, and the camera is told */
  p.sent[0].go.ok({ texts: ['eins zwei drei', 'vier fünf sechs', 'den hatte ich schon'] }); await p.tick(); await p.tick();
  assert.deepStrictEqual(flat(p.PK.get('de')), ['eins zwei drei', 'vier fünf sechs'], 'what they had is not offered again'); assert.ok(p.said.some((s) => s.what === 'got')); assert.strictEqual(p.PK.running(), false); assert.match(p.html(), /Zur Kamera/);
});
test('a big batch lies on top of the few the camera wrote by itself; New text takes the next one; a text is never there twice', () => {
  const p = phone(); p.PK.push('de', ['alt eins hier', 'alt zwei hier']); p.PK.push('de', ['neu eins hier', 'Alt eins hier!', 'neu zwei hier'], '', true);
  assert.deepStrictEqual(flat(p.PK.get('de')), ['neu eins hier', 'neu zwei hier', 'alt eins hier', 'alt zwei hier']); assert.strictEqual(p.PK.pop('de'), 'neu eins hier'); assert.strictEqual(p.PK.get('de').length, 3);
  assert.deepStrictEqual(flat(p.PK.get('en')), [], 'every language has its own'); p.store['lowi.studio.cam.q.v1'] = '[broken'; assert.deepStrictEqual(flat(p.PK.get('de')), []);
  p.PK.push('de', Array.from({ length: 80 }, (_, i) => 'text nummer ' + i)); assert.strictEqual(p.PK.get('de').length, 60);
});
test('the app was closed in between: the same errand is asked for again, word for word, and its answer is taken', async () => {
  const a = phone(); a.PK.open(); await a.tick(); a.tap('go'); const kept = { ...a.store }, was = flat(a.sent[0].body);
  const b = phone({ store: { ...kept }, now: true }); assert.deepStrictEqual(flat(b.sent[0].body), was, 'the same words are the same errand (studio/helper.js knows it by them)');
  b.sent[0].go.ok({ texts: ['eins zwei drei'] }); await b.tick(); await b.tick(); assert.strictEqual(b.PK.get('de').length, 1); assert.deepStrictEqual(b.toasts, ['1 neuer Text wartet']);
  /* over the camera the camera says it (studio/cam.js), not two things at once */
  const c = phone({ store: { ...kept }, now: true, cam: true }); c.sent[0].go.ok({ texts: ['eins zwei drei'] }); await c.tick(); await c.tick(); assert.deepStrictEqual(c.toasts, []); assert.ok(c.said.some((s) => s.what === 'got' && s.n === 1));
});
test('the assistant wrote them into its chat: Paste reads them without any server; the own job and a wrong copy are said as what they are', async () => {
  const o = { clip: '' }, p = phone(o); p.W.navigator.clipboard = { readText: () => Promise.resolve(o.clip) }; p.PK.open(); await p.tick(); p.tap('go');
  const paste = async () => { p.tap('paste'); await p.tick(); await p.tick(); };
  o.clip = p.copied[0]; await paste(); assert.match(p.html(), /Das ist noch dein Auftrag/); assert.ok(p.PK.running());
  o.clip = 'ok'; await paste(); assert.match(p.html(), /Da waren keine Texte drin/); assert.match(p.html(), /id="pkBox"/, 'and there is a box to put them in by hand');
  o.clip = '1. eins zwei drei\n2. vier fünf sechs'; await paste(); assert.deepStrictEqual(flat(p.PK.get('de')), ['eins zwei drei', 'vier fünf sechs']); assert.strictEqual(p.PK.running(), false); assert.strictEqual(p.sent[0].sig.aborted, true, 'the errand on the server is taken back');
});
test('without a server, a connection or an address the words are copied all the same; a refused copy is no dead end; Stop ends it', async () => {
  const p = phone({ link: '' }); p.PK.open(); await p.tick(); p.tap('go'); assert.ok(p.copied[0].length > 200 && !/https?:/.test(p.copied[0]));
  p.sent[0].go.no(new Error('connect_first')); await p.tick(); await p.tick(); assert.ok(p.PK.running(), 'the person has the job in the assistant: Paste still waits for it'); assert.match(p.html(), /data-pk="paste"/);
  p.tap('stop'); assert.strictEqual(p.PK.running(), false); assert.match(p.html(), /Wie viele\?/);
  const q = phone(); q.PK.open(); await q.tick(); q.tap('go'); q.sent[0].go.no(new Error('helper_failed')); await q.tick(); await q.tick(); assert.strictEqual(q.PK.running(), false); assert.match(q.html(), /Es kam keine Antwort/);
  const m = phone({ member: false }); m.PK.open(); await m.tick(); assert.strictEqual(m.tap('go'), true); assert.deepStrictEqual([m.opened, m.copied.length, m.sent.length], [['member:ai'], 0, 0]);
});
test('the camera: how many wait on New text, a button for the batch, and the page opens by itself only when a tap on New text found nothing left', () => {
  const cam = R('studio/cam.js'); assert.match(cam, /rb\('new', 'spark', 'newT', 'newTA'\) \+ rb\('pack', 'stack', 'pack', 'packA'\)/); assert.match(cam, /if \(k === 'pack'\) return PK\(\)\.open\(\);/);
  assert.match(cam, /if \(!got && run && \/\^\(share_used\|busy\)\$\/\.test\(run\.why \|\| ''\) && PK\(\)\.open\(\{why: run\.why\}\)\) return;/); assert.match(R('studio/live.js'), /why: R\.why \|\| ''/);
  const p = phone(); p.PK.open({ why: 'share_used' }); assert.match(p.html(), /für heute sind aufgebraucht\. So gibt es keine Grenze/); assert.ok(p.opened.includes('calm'), 'the line at the bottom does not say it a second time');
  const x = phone({ cam: true }); x.PK.push('de', ['eins zwei drei', 'vier fünf sechs']); x.PK.open(); x.tap('use', { i: 1 }); assert.deepStrictEqual(x.opened, ['cam:vier fünf sechs']); assert.deepStrictEqual(flat(x.PK.get('de')), ['eins zwei drei']); assert.strictEqual(x.open(), false);
  const y = phone(); y.PK.push('de', ['eins zwei drei', 'vier fünf sechs']); y.PK.open(); y.tap('del', { i: 0 }); assert.deepStrictEqual(flat(y.PK.get('de')), ['vier fünf sechs']);
});
test('no line at the bottom about the same errand, and the page of the stack says what came while the app was closed', () => {
  const h = R('studio/helper.js'); /* 31 Dec 2026: the missing texts (studio/find.js) have a page of their own too */ assert.match(h, /'fill', 'pack', 'find', 'sheet', 'talk'\]/); assert.match(h, /function own1\(k\) \{ return k === 'pack' \|\| k === 'find' \|\| k === 'sheet' \|\| k === 'talk'; \}/); assert.match(h, /JOBS\.filter\(function \(j\) \{ return !own1\(j\.kind\); \}\)/); assert.match(h, /own1\(o\[k\]\.go\.k\)/);
  const i = R('studio/index.html'); assert.ok(i.indexOf('src="pack-core.js?v=') > 0 && i.indexOf('src="pack-core.js?v=') < i.indexOf('src="pack.js?v=') && i.indexOf('src="pack.js?v=') < i.indexOf('src="cam.js?v='));
});

/* ---------- the server ---------- */
const JOB = 'Write twenty short texts for my camera, please. '.repeat(3), req = (o) => ({ action: 'pack', n: 20, lang: 'de', ui: 'de', job: JOB, ask_id: '11111111-1111-4111-8111-111111111111', ...o });
test('the server lays the batch down for the person\'s own assistant although nobody is connected; it never asks the app\'s own AI and never takes from the share', async () => {
  const w = world({ on: false, env: { GEMINI_API_KEY: 'k' }, brain: () => ({ texts: ['"Eins zwei drei"', 'eins  zwei drei', 'Vier\nfünf sechs', '', 7] }) });
  let r = await w.call('member', req()); if (r.status === 202) r = await w.call('member', req());
  assert.deepStrictEqual([r.status, r.body], [200, { ok: true, texts: ['Eins zwei drei', 'Vier\nfünf sechs', '7'] }]);
  const a = w.ai.asks[0]; assert.deepStrictEqual([a.kind, a.uid, a.title, a.lang], ['pack', UIDS.member, 'Deine Texte für die Kamera', 'German']); assert.ok(a.prompt.startsWith(JOB.trim()) && /Give all 20 in `texts`/.test(a.prompt)); assert.ok(a.format.properties.texts);
  assert.deepStrictEqual([w.ai.quick.length, w.ai.takes.length], [0, 0]);
});
test('only members, only the three sizes, a real job of a sane length', async () => {
  const w = world({ on: false, brain: () => ({ texts: ['a b c'] }) });
  for (const o of [{ n: 31 }, { n: '20; drop' }, { job: 'x' }, { job: 'x'.repeat(9001) }, { job: null }, { lang: 'xx' }, { lang: 'constructor' }]) { const r = await w.call('member', req(o)); assert.deepStrictEqual([r.status, r.body.error], [400, 'bad_request'], JSON.stringify(o).slice(0, 40)); }
  const r = await w.call('other', req()); assert.ok(r.status === 403 || r.status === 401, 'not a member: ' + r.status); assert.strictEqual(w.ai.asks.length, 0);
});
test('the database: only a job that says so may lie there without a connection; everything else of the function is as it was', () => {
  const cut = (s) => { const a = s.indexOf('create or replace function public.studio_ask_put('), b = s.indexOf('\n', s.indexOf('grant execute on function public.studio_ask_put(')); return s.slice(a, b); };
  const was = cut(R('supabase/tx/studio_ai_asks_20261230.sql')), now = cut(R('supabase/tx/studio_pack_20261230.sql')), more = "p_body->'wait' is distinct from 'true'::jsonb and ";
  assert.strictEqual(now.split(more).length, 2); assert.strictEqual(now.replace(more, ''), was); assert.match(now, /revoke all on function[\s\S]*from public, anon, authenticated;/);
});
test('the address tells an assistant one plain errand while only texts wait: no key, no schedule, nothing to set up', () => {
  const d = CC.packDoc('https://x.example', 'a'.repeat(43), 1), s = JSON.stringify(d); assert.match(d.step_1, /\/work\?wait=5/); assert.match(d.step_2, /\/answer : POST JSON/); assert.match(d.if_you_cannot_post, /numbered list/);
  assert.doesNotMatch(s, /token|Bearer|schedule|every minute|connect/i); assert.ok(s.length < 2100); /* 1 Jan 2027, night: and how to write to the person. Before: 1500 */
  const src = R('supabase/functions/studio-mcp/index.ts'); assert.match(src, /if \(asks\.length && asks\.every\(\(a\) => a\.kind === "pack"\)\) return passOut\(200, CC\.packDoc\(/); assert.match(src, /select=id,kind&limit=20/);
});
