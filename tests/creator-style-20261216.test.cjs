/* 16 Dec 2026 (owner: "There's one creator in the swipe file. I want to be able to select him so that now when I paste in my text,
   doesn't matter what it is, it will convert it into something he would write ... Once I select it, it stays, obviously, only if I
   change it ... there should be a section that says extract all of his videos ... a PDF or something").
   "Write like": studio/creator-style-core.js (who can be chosen, the real examples, the words queue), studio/creator-style.js (the page,
   the picker, Get the words), studio/index.html / space.js / cam.js / home.js (the ways in), supabase/functions/studio-ai "style"
   (written, not deployed). Every creator here is made up. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const R = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const CORE = R('studio/creator-style-core.js'), UI = R('studio/creator-style.js'), AI = R('supabase/functions/studio-ai/index.ts');
const flush = async () => { for (let i = 0; i < 12; i++) await new Promise((r) => setImmediate(r)); };
const core = () => { const w = {}; w.window = w; vm.runInContext(CORE, vm.createContext(w)); return w.StudioStyleCore; };
const C = core();
const J = (x) => JSON.parse(JSON.stringify(x));
const vid = (id, h, name, views, o) => Object.assign({ id, link: 'https://www.tiktok.com/' + h + '/video/' + id.replace(/\D/g, '') + '001', creator: name, handle: h, views, onscreen: '', transcript: '', caption: '', hook: '' }, o || {});
const SW = () => [
  vid('T1', '@tomo.fixture', 'Tomo Fixture', 2400000, { onscreen: 'pov: you said "just 5 minutes"\nand now it is 2am', hook: 'pov: you said "just 5 minutes"', transcript: 'Okay listen. I have been right there, phone in my hand, telling myself it is the last one.' }),
  vid('T2', '@Tomo.Fixture', 'Tomo Fixture', 910000, { onscreen: 'nobody talks about\nhow loud silence gets', hook: 'nobody talks about' }),
  { id: 'T3', link: 'https://www.tiktok.com/@tomo.fixture/video/3001', creator: 'Tomo Fixture (@tomo.fixture)', views: 455000, hook: 'me at 19: a plan. me at 29: coffee.', transcript: 'So this is the thing about getting older that nobody warned me about.' },
  { id: 'T4', link: 'https://www.tiktok.com/@tomo.fixture/video/4001', creator: '', views: 120000 },
  vid('T5', '@tomo.fixture', 'Tomo Fixture', 80000),
  vid('T6', '@tomo.fixture', 'Tomo Fixture', 5, { hide: true, onscreen: 'a hidden one' }),
  vid('N1', '@nika.fixture', 'Nika Fixture', 300000, { onscreen: '3 things I stopped doing after 30' }),
  { id: 'B1', creator: 'Brook Sample', views: 10, transcript: 'no handle here, only a name', link: '' }
];
const LISTS = () => [{ id: 'p1', name: 'Relatable Tweeters', items: ['T1', 'N1', 'gone'] }, { id: 'p2', name: 'Empty one', items: [] }];

/* ---------- the core ---------- */
test('the picker is made from the Swipe file: creators grouped by @handle, with how many videos and their top views', () => {
  const g = C.creators(SW(), {});
  assert.deepStrictEqual(J(g.map((x) => [x.key, x.label, x.n, x.top])), [['h:@tomo.fixture', '@tomo.fixture', 5, 2400000], ['h:@nika.fixture', '@nika.fixture', 1, 300000], ['n:brook sample', 'Brook Sample', 1, 10]]);
  assert.strictEqual(g[0].name, 'Tomo Fixture', 'the name beside the handle');
  assert.strictEqual(g[0].words, 3, 'three of the five have words; the hidden sixth is not counted at all');
  assert.strictEqual(C.handleOf({ creator: 'X', handle: 'tomo.fixture' }), '@tomo.fixture', 'a handle without @ gets one');
  assert.strictEqual(C.handleOf({ creator: 'Tomo Fixture (@Tomo.Fixture)' }), '@Tomo.Fixture', 'read from the creator line');
  assert.strictEqual(C.handleOf({ link: 'https://www.tiktok.com/@tomo.fixture/video/1' }), '@tomo.fixture', 'read from the link');
  assert.deepStrictEqual(J(C.creators([], {})), []);
});

test('a playlist can be the style too; a choice finds its videos, most viewed first', () => {
  const p = C.playlists(LISTS(), SW(), {});
  assert.deepStrictEqual(J(p.map((x) => [x.key, x.label, x.n, x.top])), [['pl:p1', 'Relatable Tweeters', 2, 2400000]], 'an empty playlist is not offered');
  assert.deepStrictEqual(J(C.cardsOf({ k: 'pl', id: 'p1' }, SW(), LISTS()).map((x) => x.id)), ['T1', 'N1']);
  assert.deepStrictEqual(J(C.cardsOf({ k: 'h', id: '@TOMO.fixture' }, SW(), LISTS()).map((x) => x.id)), ['T1', 'T2', 'T3', 'T4', 'T5']);
  assert.deepStrictEqual(J(C.cardsOf({ k: 'n', id: 'brook sample' }, SW(), []).map((x) => x.id)), ['B1']);
  assert.deepStrictEqual(J(C.cardsOf(null, SW(), [])), []);
  assert.deepStrictEqual(J(C.selOf(p[0])), { k: 'pl', id: 'p1', name: 'Relatable Tweeters' });
});

test('the examples are real texts: text on screen first, then hooks, then how a video opens; most viewed first; never twice', () => {
  const cs = C.cardsOf({ k: 'h', id: '@tomo.fixture' }, SW(), []), e = C.exampleSet(cs, {});
  assert.deepStrictEqual(J(e.list), [
    'pov: you said "just 5 minutes"\nand now it is 2am', 'nobody talks about\nhow loud silence gets',
    'me at 19: a plan. me at 29: coffee.',
    'Okay listen. I have been right there, phone in my hand, telling myself it is the last one.', 'So this is the thing about getting older that nobody warned me about.']);
  assert.deepStrictEqual(J(e.n), { screen: 2, hook: 1, said: 2 }, 'a hook that is only the first line of its on-screen text is not sent again');
  assert.ok(e.list[0].includes('\n'), 'line breaks are kept: they are part of the voice');
  assert.ok(!e.list.join('|').includes('hidden'), 'a hidden video teaches nothing');
});

test('the examples are capped: at most 25, each trimmed, the whole under 6000 characters', () => {
  const many = []; for (let i = 0; i < 60; i++) many.push(vid('M' + i, '@many.fixture', 'Many', 1000 - i, { onscreen: 'line number ' + i + ' says something new', hook: 'hook number ' + i, transcript: 'spoken opening number ' + i + ' goes on for a while.' }));
  const ex = C.examples(many, {});
  assert.strictEqual(ex.length, 25); assert.strictEqual(C.MAX_EX, 25);
  assert.ok(ex.every((x) => /^line number/.test(x)), 'with enough on-screen texts nothing weaker is sent');
  assert.strictEqual(ex[0], 'line number 0 says something new', 'most viewed first');
  const long = [vid('L1', '@l.fixture', 'L', 5, { onscreen: ('word '.repeat(40) + '. ').repeat(8) })];
  assert.ok(C.examples(long, {})[0].length <= 280);
  const big = []; for (let i = 0; i < 25; i++) big.push(vid('G' + i, '@g.fixture', 'G', 100 - i, { onscreen: 'n' + i + ' ' + 'x'.repeat(270) }));
  assert.ok(C.examples(big, {}).join('').length <= 6000);
  assert.strictEqual(C.examples(many, {}, 5).length, 5);
});

test('words read later (kept on the phone) count as examples and as how the creator talks', () => {
  const cs = C.cardsOf({ k: 'h', id: '@tomo.fixture' }, SW(), []), store = { T5: { o: 'your evening decides\nyour morning', t: 'Let me tell you something. Your phone is not your problem, your evenings are.', at: 1 } };
  assert.ok(C.examples(cs, store).includes('your evening decides\nyour morning'));
  const n = C.notes(cs, store);
  assert.ok(n.includes('Your phone is not your problem') && n.includes('Okay listen.') && n.split('\n---\n').length === 3);
  assert.ok(C.notes(cs, store, 120).length <= 120, 'capped');
  assert.strictEqual(C.notes([vid('X', '@x.fixture', 'X', 1, { onscreen: 'only on screen' })], {}), '', 'nothing spoken: no notes');
});

test('what goes to the server: the text as it is, up to 25 examples of that one creator, notes only when there are some', () => {
  const sel = { k: 'h', id: '@tomo.fixture', name: '@tomo.fixture' }, cs = C.cardsOf(sel, SW(), []);
  const b = C.request('  why am I so tired after scrolling?  ', sel, cs, {});
  assert.strictEqual(b.action, 'style'); assert.strictEqual(b.text, 'why am I so tired after scrolling?'); assert.strictEqual(b.who, '@tomo.fixture');
  assert.ok(b.examples.length === 5 && !b.examples.join('|').includes('3 things I stopped'), 'only this creator, never the others in the Swipe file');
  assert.ok(b.notes.length > 40); assert.ok(!('to' in b), 'no language is forced: the answer keeps the language of the text');
  assert.strictEqual(C.request('x'.repeat(5000), sel, cs, {}).text.length, 2000);
  assert.strictEqual(C.request('hola', sel, cs, {}, 'es').to, 'es');
});

test('three options come back, cleaned: no empty one, no double, never an example or the text itself', () => {
  const ex = ['nobody talks about\nhow loud silence gets'];
  assert.deepStrictEqual(J(C.options({ options: [' "one" ', '', 'two', 'Two', 'NOBODY talks about how loud   silence gets', 'my text', 'three', 'four'] }, ex, 'My Text')), ['one', 'two', 'three']);
  assert.deepStrictEqual(J(C.options({ texts: ['a', { text: 'b' }] }, [], '')), ['a', 'b'], 'the older shape is read too');
  assert.deepStrictEqual(J(C.options(null, [], '')), []);
  assert.strictEqual(C.options({ options: ['x'.repeat(900)] }, [], '')[0].length, 600);
});

test('Get the words: only saved videos with a link and no words; the same link once; a video that had none is not asked again for a week', () => {
  const cs = C.cardsOf({ k: 'h', id: '@tomo.fixture' }, SW(), []).concat([vid('T7', '@tomo.fixture', 'Tomo Fixture', 1, { link: 'https://www.tiktok.com/@tomo.fixture/video/5001?lang=en' }), { id: 'T8', creator: '@tomo.fixture', link: 'https://www.youtube.com/watch?v=abc' }]);
  assert.deepStrictEqual(J(C.missing(cs, {})), [{ id: 'T4', link: 'https://www.tiktok.com/@tomo.fixture/video/4001' }, { id: 'T5', link: 'https://www.tiktok.com/@tomo.fixture/video/5001' }]);
  const now = Date.now();
  assert.deepStrictEqual(J(C.missing(cs, { T4: { o: 'read', at: now } }, now).map((x) => x.id)), ['T5'], 'read already');
  assert.deepStrictEqual(J(C.missing(cs, { T4: { none: 1, at: now - 864e5 }, T5: { none: 1, at: now - 864e5 } }, now).map((x) => x.id)), ['T7'], 'the copy with the same link takes the place only when its twin was tried');
  assert.deepStrictEqual(J(C.missing(cs, { T4: { none: 1, at: now - 8 * 864e5 } }, now).map((x) => x.id)), ['T4', 'T5'], 'after a week it may be tried again');
});

test('the queue reads one video after the other, says "i of n", keeps each at once, stops at the day\'s limit', async () => {
  const q = [{ id: 'a', link: 'l1' }, { id: 'b', link: 'l2' }, { id: 'c', link: 'l3' }, { id: 'd', link: 'l4' }], put = [], steps = [], asked = [];
  const r = await C.extract(q, { ai: (l) => { asked.push(l); return l === 'l2' ? Promise.resolve({ caption: 'cap only' }) : l === 'l3' ? Promise.reject(new Error('ai_failed')) : l === 'l4' ? Promise.reject(new Error('limit')) : Promise.resolve({ onscreen: 'on', transcript: 'said', caption: 'c' }); },
    put: (id, e) => put.push([id, e.o, !!e.none]), step: (i, n) => steps.push(i + ' of ' + n) });
  assert.deepStrictEqual(asked, ['l1', 'l2', 'l3', 'l4'], 'in order, each once');
  assert.deepStrictEqual(put, [['a', 'on', false], ['b', '', true]], 'a failed one is not marked, so it is tried again next time');
  assert.deepStrictEqual(steps, ['1 of 4', '2 of 4', '3 of 4']);
  assert.deepStrictEqual(J(r), { n: 4, done: 3, got: 1, fail: 1, stop: 'limit' });
  let n = 0; const r2 = await C.extract(q, { ai: () => { n++; return Promise.resolve({ onscreen: 'x' }); }, put() { }, stop: () => n >= 2 });
  assert.strictEqual(r2.stop, 'stopped'); assert.strictEqual(n, 2, 'Stop ends it after the video that is being read');
  assert.strictEqual((await C.extract(q, { ai: () => Promise.reject(new Error('members_only')), put() { } })).stop, 'gate');
});

test('everything that was read is one text (Copy, PDF): creator, views, link, text on screen, what is said, caption', () => {
  const d = C.doc(C.cardsOf({ k: 'h', id: '@tomo.fixture' }, SW(), []), { T5: { o: 'later words', c: 'a caption', at: 1 } }, { screen: 'Text im Bild', said: 'Was gesagt wird', cap: 'Beschreibung', views: 'Aufrufe' });
  assert.strictEqual(d.items.length, 4, 'T4 has nothing to show');
  assert.ok(d.text.startsWith('1. Tomo Fixture · 2.4M Aufrufe\nhttps://www.tiktok.com/@tomo.fixture/video/1001\n\nText im Bild:\npov: you said'));
  assert.ok(d.text.includes('Was gesagt wird:\nOkay listen.') && d.text.includes('later words') && d.text.includes('Beschreibung:\na caption'));
});

/* ---------- the page ---------- */
function load(o) {
  o = o || {};
  const calls = [], toasts = [], pages = {}, closed = [], updates = [], filmed = [], wordsKept = [], listeners = {};
  const store = Object.assign({}, o.store || {});
  const ls = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
  const node = () => ({ innerHTML: '', textContent: '', style: {}, className: '', isConnected: true, disabled: false, value: '', addEventListener() { }, setAttribute() { }, appendChild() { }, remove() { }, querySelector() { return null; }, querySelectorAll() { return []; }, focus() { } });
  const doc = { addEventListener: (k, f) => { (listeners[k] = listeners[k] || []).push(f); }, getElementById: (id) => (id === 'styCss' ? null : o.els && o.els[id] || null), querySelector: () => null, querySelectorAll: () => [], createElement: node, head: node(), documentElement: { classList: { contains: (c) => !!o.cam && c === 'st-camone' } } };
  const accs = o.accs || [{ id: 'a1', name: 'Sunny Kitchen', lang: 'en' }, { id: 'a2', name: 'Second', lang: 'en' }]; let cur = accs[0];
  const sw = o.sw || SW();
  const S = { L: o.lang || 'en', esc: (x) => String(x == null ? '' : x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])),
    toast: (m) => toasts.push(m), sw: () => sw, lists: () => o.lists || LISTS(), fmtViews: C.fmt, render() { }, copy: () => Promise.resolve(true), tab: () => 'swipe', q: () => o.q || '', pl: () => o.pl || '',
    ai: (b) => { calls.push(b); return o.ai ? o.ai(b) : Promise.resolve({ ok: true, options: ['one\nline', 'two', 'three'] }); },
    ai1: (b) => { calls.push(Object.assign({ probe: 1 }, b)); return o.probe ? o.probe(b) : Promise.reject(new Error('bad_request')); },
    cardWords: (l) => { wordsKept.push(l); return Promise.resolve(l.map((x) => x.id)); } };
  const P = { push(id, p) { const el = node(); el.html = p.html; el.title = p.title; el.end = p.end || ''; const parts = { '.sty-rows': node(), '.sty-out': node(), '[data-sty="go"]': node() }; el.querySelector = (s) => parts[s] || null; el.parts = parts; pages[id] = el; if (p.render) p.render({ querySelector: () => node() }); return el; },
    close(id) { if (pages[id]) { closed.push(id); pages[id].isConnected = false; delete pages[id]; } }, back() { const k = Object.keys(pages).pop(); if (k) this.close(k); } };
  const win = { STUDIO: S, StudioPages: P, StudioAcc: { cur: () => cur, update: (id, p) => { updates.push([id, J(p)]); const a = accs.find((x) => x.id === id); Object.assign(a, p); return a; }, onChange() { } },
    StudioSpace: { film: (t) => filmed.push(t) }, StudioMember: o.member || null, localStorage: ls, document: doc, navigator: {} };
  win.window = win;
  const ctx = vm.createContext(Object.assign(win, { console, JSON, Date, Math, Promise, Object, Array, String, Number, setTimeout: (f, ms) => (ms > 1000 ? 0 : setTimeout(f, 0)), clearTimeout }));
  vm.runInContext(CORE, ctx); vm.runInContext(UI, ctx);
  const btn = (attrs, box) => ({ disabled: false, textContent: attrs.text || '', isConnected: true, getAttribute: (k) => (k in attrs ? attrs[k] : null), closest: (s) => (s === '[data-sty]' ? null : s === '.sty-src' && box ? { getAttribute: () => box } : null) });
  const tap = (attrs, box) => { const b = btn(attrs, box); b.closest = ((old) => (s) => (s === '[data-sty]' ? b : old(s)))(b.closest); return listeners.click[0]({ target: { closest: (s) => (s === '[data-sty]' ? b : null) } }); };
  return { W: win, SY: win.StudioStyle, S, calls, toasts, pages, closed, updates, filmed, wordsKept, store, tap, use: (id) => { cur = accs.find((x) => x.id === id); }, accs };
}

test('the server is asked once whether it knows "style" (an empty text, nothing counted); bad_request means yes', async () => {
  const r = load();
  assert.deepStrictEqual(J(r.calls), [{ probe: 1, action: 'style', text: '' }]);
  assert.strictEqual(r.SY.ok(), false, 'nothing shows before the answer'); assert.strictEqual(r.SY.rowHTML(), '');
  await flush();
  assert.strictEqual(r.SY.ok(), true);
  assert.match(r.SY.rowHTML(), /data-sty="open" data-from="space"/);
  assert.match(r.SY.rowHTML(), /<span class="cs-wl-1" aria-hidden="true">Text for a video<\/span>/, 'a short phone shows one line, never a cut one'); assert.match(r.SY.rowHTML(), /Text for a video/); assert.match(r.SY.rowHTML(), /Choose whose style it gets/);
  const again = load({ store: r.store }); assert.strictEqual(again.calls.length, 0, 'a yes is remembered for a day'); assert.strictEqual(again.SY.ok(), true);
});

test('an older server (bad_action): the whole writing part stays hidden, silently, and is not asked again for 12 hours', async () => {
  const r = load({ probe: () => Promise.reject(new Error('bad_action')) }); await flush();
  assert.strictEqual(r.SY.ok(), false); assert.strictEqual(r.SY.rowHTML(), '', 'no row in the creator space');
  assert.strictEqual(r.SY.open({ text: 'hello' }), false); assert.deepStrictEqual(Object.keys(r.pages), [], 'no page'); assert.deepStrictEqual(r.toasts, [], 'no message');
  assert.ok(+r.store['lowi.studio.style.no'] > 0);
  const again = load({ store: r.store, probe: () => Promise.resolve({ ok: true }) }); await flush();
  assert.strictEqual(again.calls.length, 0); assert.strictEqual(again.SY.ok(), false);
  assert.ok(!/setas/.test(again.SY.srcHTML(again.SY.groups().c[0])), 'the creator box offers the words, not "Write like"');
  assert.match(again.SY.srcHTML(again.SY.groups().c[0]), /data-sty="get"/);
  const net = load({ probe: () => Promise.reject(new Error('Failed to fetch')) }); await flush();
  assert.strictEqual(net.SY.ok(), false); assert.ok(!('lowi.studio.style.no' in net.store), 'no connection is not a no: asked again next time');
});

test('the picker: its question is visible, Nobody first, every creator with videos and top views, then the playlists', async () => {
  const r = load(); await flush(); r.SY.pick();
  const h = r.pages.styPick.html;
  assert.match(h, /<p class="sty-q">Whose style should your text get\?<\/p>/);
  assert.ok(h.indexOf('Nobody (my text as is)') < h.indexOf('@tomo.fixture') && h.indexOf('@tomo.fixture') < h.indexOf('@nika.fixture') && h.indexOf('@nika.fixture') < h.indexOf('Relatable Tweeters'));
  assert.match(h, /<b>@tomo\.fixture<\/b><small>Tomo Fixture · 5 videos · up to 2\.4M views<\/small>/);
  assert.match(h, /Creators in your Swipe file/); assert.match(h, /<b>Relatable Tweeters<\/b><small>2 videos · up to 2\.4M views<\/small>/);
  assert.match(h, /role="radio" aria-checked="true" data-sty="choose" data-k=""/, 'Nobody is the choice until one is made');
  const de = load({ lang: 'de' }); await flush(); de.SY.pick();
  assert.match(de.pages.styPick.html, /In wessen Stil soll dein Text stehen\?/); assert.match(de.pages.styPick.html, /5 Videos · bis zu 2\.4M Aufrufe/);
});

test('an empty Swipe file says in words what is missing, in all three languages', async () => {
  for (const [lang, a, b] of [['en', 'Save a few videos from someone first', 'Open the Swipe file'], ['de', 'Speicher zuerst ein paar Videos von jemandem', 'Swipe-Datei öffnen'], ['es', 'Primero guarda algunos vídeos de alguien', 'Abrir el archivo de swipe']]) {
    const r = load({ lang, sw: [], lists: [] }); await flush();
    assert.strictEqual(r.SY.open({}), true); assert.ok(r.pages.styPick, 'with nobody to choose the picker opens by itself');
    assert.ok(r.pages.styPick.html.includes(a) && r.pages.styPick.html.includes(b) && r.pages.styPick.html.includes('data-sty="toSwipe"'), lang);
  }
});

test('the choice is kept on the account: it stays until it is changed, each account has its own, Nobody clears it', async () => {
  const r = load(); await flush(); r.SY.open({}); r.SY.pick();
  r.tap({ 'data-sty': 'choose', 'data-k': 'h', 'data-id': '@tomo.fixture' });
  assert.deepStrictEqual(r.updates, [['a1', { writeLike: { k: 'h', id: '@tomo.fixture', name: '@tomo.fixture' } }]]);
  assert.deepStrictEqual(r.closed, ['styPick'], 'the picker closes, the page stays');
  assert.deepStrictEqual(J(r.SY.sel()), { k: 'h', id: '@tomo.fixture', name: '@tomo.fixture' });
  assert.strictEqual(r.SY.label(), 'Like @tomo.fixture'); assert.match(r.SY.rowHTML(), /Written like @tomo\.fixture/); assert.match(r.SY.rowHTML(), /<span class="cs-wl-1" aria-hidden="true">Text like @tomo\.fixture<\/span>/);
  assert.match(r.pages.sty.parts['.sty-rows'].innerHTML, /Write like: @tomo\.fixture/); assert.strictEqual(r.pages.sty.parts['[data-sty="go"]'].textContent, 'Write it like @tomo.fixture');
  r.use('a2'); assert.strictEqual(r.SY.sel(), null, 'the other account has none'); assert.strictEqual(r.SY.label(), 'Write like…');
  r.use('a1'); assert.strictEqual(r.SY.sel().id, '@tomo.fixture');
  const later = load({ store: r.store, accs: r.accs }); assert.strictEqual(later.SY.sel().id, '@tomo.fixture', 'still there after the app was closed');
  later.SY.pick(); later.tap({ 'data-sty': 'choose', 'data-k': '', 'data-id': null });
  assert.deepStrictEqual(later.updates, [['a1', { writeLike: null }]]); assert.strictEqual(later.SY.sel(), null);
  later.SY.pick(); later.tap({ 'data-sty': 'choose', 'data-k': 'pl', 'data-id': 'p1' });
  assert.deepStrictEqual(J(later.SY.sel()), { k: 'pl', id: 'p1', name: 'Relatable Tweeters' }, 'a playlist as the style');
});

test('one button: the text goes out with that creator\'s real texts, three options come back, each with Copy and Use, the own text stays', async () => {
  const used = [], r = load(); await flush();
  r.SY.setSel({ k: 'h', id: '@tomo.fixture', name: '@tomo.fixture' });
  r.SY.open({ text: 'Why am I so tired after scrolling?', from: 'cam', use: (s) => used.push(s) });
  assert.match(r.pages.sty.html, /placeholder="Paste or type anything: a topic, a question, a rough sentence"/); assert.match(r.pages.sty.html, /<label class="ld-label" for="styIn">Your text<\/label>/);
  const p = r.SY.write(); assert.match(r.pages.sty.parts['.sty-out'].innerHTML, /Writing 3 versions…/); await p;
  const b = r.calls.filter((c) => c.action === 'style' && !c.probe)[0];
  assert.strictEqual(b.text, 'Why am I so tired after scrolling?'); assert.strictEqual(b.examples.length, 5); assert.strictEqual(b.who, '@tomo.fixture');
  const out = r.pages.sty.parts['.sty-out'].innerHTML;
  assert.strictEqual((out.match(/data-sty="copy"/g) || []).length, 3); assert.strictEqual((out.match(/class="pill sty-use" data-sty="use"/g) || []).length, 3);
  assert.match(out, /Pick one/); assert.match(out, /Version 1[\s\S]*one\nline[\s\S]*Version 2[\s\S]*two[\s\S]*Version 3[\s\S]*three/);
  assert.match(out, /Your own text[\s\S]*data-sty="use" data-i="-1"[\s\S]*Why am I so tired after scrolling\?/, 'the original stays available');
  assert.match(out, /Written from 5 real texts by @tomo\.fixture in your Swipe file\. Read it before you post\./);
  r.tap({ 'data-sty': 'use', 'data-i': '1' });
  assert.deepStrictEqual(used, ['two']); assert.ok(r.closed.includes('sty'), 'Use closes the page: the text is on the video');
});

test('from the creator space Use opens the camera with the text; with no way to use it the text is copied', async () => {
  const r = load(); await flush(); r.SY.setSel({ k: 'h', id: '@tomo.fixture', name: '@tomo.fixture' });
  r.tap({ 'data-sty': 'open', 'data-from': 'space' }); assert.ok(r.pages.sty);
  r.SY._state().text = 'my rough sentence'; await r.SY.write();
  assert.match(r.pages.sty.parts['.sty-out'].innerHTML, /Use opens the camera with this text\./);
  r.tap({ 'data-sty': 'use', 'data-i': '0' }); assert.deepStrictEqual(r.filmed, ['one\nline']);
  r.SY.open({ text: 'again' }); await r.SY.write(); r.tap({ 'data-sty': 'use', 'data-i': '-1' }); await flush();
  assert.deepStrictEqual(r.filmed, ['one\nline'], 'no camera from a place without one'); assert.deepStrictEqual(r.toasts.slice(-1), ['Copied']);
});

test('nothing is sent without a text, without a creator or without any example; the limit and a failure say so in words', async () => {
  const r = load(); await flush(); r.SY.open({});
  r.SY.write(); assert.ok(r.pages.styPick, 'nobody chosen: the picker opens'); assert.strictEqual(r.calls.filter((c) => !c.probe).length, 0);
  r.SY.setSel({ k: 'h', id: '@tomo.fixture', name: '@tomo.fixture' }); r.SY._state().text = '   ';
  r.SY.write(); assert.match(r.pages.sty.parts['.sty-out'].innerHTML, /Type or paste your text first\./); assert.strictEqual(r.calls.filter((c) => !c.probe).length, 0);
  const none = load({ sw: [vid('E1', '@empty.fixture', 'Empty', 5)] }); await flush(); none.SY.setSel({ k: 'h', id: '@empty.fixture', name: '@empty.fixture' }); none.SY.open({ text: 'hello' });
  none.SY.write(); assert.match(none.pages.sty.parts['.sty-out'].innerHTML, /No text of @empty\.fixture is saved yet\. Get the words of the videos first\./); assert.strictEqual(none.calls.filter((c) => !c.probe).length, 0);
  for (const [err, msg] of [['limit', /That is enough for today/], ['ai_failed', /That did not work/]]) {
    const x = load({ ai: () => Promise.reject(new Error(err)) }); await flush(); x.SY.setSel({ k: 'h', id: '@tomo.fixture', name: '@tomo.fixture' }); x.SY.open({ text: 'hello' });
    await x.SY.write(); assert.match(x.pages.sty.parts['.sty-out'].innerHTML, msg); assert.ok(x.pages.sty, 'the page and the text stay');
  }
  const dup = load({ ai: () => Promise.resolve({ ok: true, options: ['hello', 'nobody talks about\nhow loud silence gets'] }) }); await flush(); dup.SY.setSel({ k: 'h', id: '@tomo.fixture', name: '@tomo.fixture' }); dup.SY.open({ text: 'hello' });
  await dup.SY.write(); assert.ok(!/data-sty="use"/.test(dup.pages.sty.parts['.sty-out'].innerHTML), 'an answer that only repeats the text or an example is not offered');
});

test('the server forgets "style" in the middle (bad_action on a real text): the pages close and the feature hides', async () => {
  const r = load({ ai: () => Promise.reject(new Error('bad_action')) }); await flush(); r.SY.setSel({ k: 'h', id: '@tomo.fixture', name: '@tomo.fixture' }); r.SY.open({ text: 'hello' });
  await r.SY.write();
  assert.strictEqual(r.SY.ok(), false); assert.ok(r.closed.includes('sty')); assert.strictEqual(r.SY.rowHTML(), ''); assert.ok(+r.store['lowi.studio.style.no'] > 0); assert.ok(!('lowi.studio.style.ok' in r.store));
});

test('Get the words: progress "i of n", only the videos without words, each kept at once, one save for the cards, never a video twice', async () => {
  let hold = null; const r = load({ ai: (b) => (b.action === 'words' ? new Promise((ok) => { hold = () => ok({ ok: true, caption: 'cap', transcript: 'said ' + b.link.slice(-4), onscreen: 'on ' + b.link.slice(-4) }); }) : Promise.resolve({})) }); await flush();
  const g = r.SY.groups().c[0]; assert.match(r.SY.srcHTML(g), /5 videos saved · 3 with their words/); assert.match(r.SY.srcHTML(g), /data-sty="get">Get the words of the other 2</);
  const p = r.SY.getWords(g.key); await flush();
  assert.match(r.SY.srcHTML(g), /Reading 1 of 2…/); assert.match(r.SY.srcHTML(g), /data-sty="stop"/);
  assert.strictEqual(await r.SY.getWords(g.key), null, 'a second tap while it reads starts nothing');
  hold(); await flush(); assert.match(r.SY.srcHTML(g), /Reading 2 of 2…/);
  assert.deepStrictEqual(Object.keys(JSON.parse(r.store['lowi.studio.style.words.v1'])), ['T4'], 'kept at once: closing the app now loses nothing');
  hold(); const res = await p;
  assert.deepStrictEqual(r.calls.filter((c) => c.action === 'words').map((c) => c.link), ['https://www.tiktok.com/@tomo.fixture/video/4001', 'https://www.tiktok.com/@tomo.fixture/video/5001']);
  assert.strictEqual(res.got, 2); assert.strictEqual(r.wordsKept.length, 1, 'one save for all the cards'); assert.deepStrictEqual(J(r.wordsKept[0].map((x) => [x.id, x.p.onscreen])), [['T4', 'on 4001'], ['T5', 'on 5001']]);
  const g2 = r.SY.groups().c[0]; assert.strictEqual(g2.words, 5); assert.match(r.SY.srcHTML(g2), /All videos are read\./); assert.ok(!/data-sty="get"/.test(r.SY.srcHTML(g2)));
  assert.strictEqual(await r.SY.getWords(g.key), null, 'nothing left: nothing is asked'); assert.strictEqual(r.calls.filter((c) => c.action === 'words').length, 2);
  assert.match(r.SY.srcHTML(g2), /data-sty="copyall"/); assert.match(r.SY.srcHTML(g2), /data-sty="pdf"/);
});

test('the day\'s limit stops Get the words; tapping again goes on with what is left', async () => {
  let n = 0; const r = load({ ai: (b) => (b.action === 'words' ? (++n === 2 ? Promise.reject(new Error('limit')) : Promise.resolve({ ok: true, onscreen: 'on ' + n })) : Promise.resolve({})) }); await flush();
  const g = r.SY.groups().c[0]; const a = await r.SY.getWords(g.key);
  assert.strictEqual(a.stop, 'limit'); assert.match(r.SY.srcHTML(r.SY.groups().c[0]), /That is enough for today\. Left for tomorrow: 1\. Tap again then\./); assert.match(r.SY.srcHTML(r.SY.groups().c[0]), /Get the words of 1 video/);
  const b = await r.SY.getWords(g.key); assert.strictEqual(b.n, 1); assert.strictEqual(b.got, 1);
  assert.deepStrictEqual(r.calls.filter((c) => c.action === 'words').map((c) => c.link.slice(-4)), ['4001', '5001', '5001'], 'the one that was read is not read again');
});

test('the button says honestly what it reads: the saved videos, not a whole TikTok channel', async () => {
  const r = load(); await flush(); const g = r.SY.groups();
  assert.match(r.SY.srcHTML(g.c[0]), /Only the videos you saved from @tomo\.fixture\. A whole TikTok channel cannot be read yet: save the videos with Paste link\./);
  assert.match(r.SY.srcHTML(g.p[0]), /Only the videos in this playlist\. A whole TikTok channel cannot be read yet/);
  const T = r.SY._T; assert.match(T.getS[1], /Ein ganzer TikTok-Kanal lässt sich noch nicht lesen/); assert.match(T.getS[2], /Un canal entero de TikTok aún no se puede leer/);
  /* why: TikTok's profile page carries the account and its numbers, and an empty item list; the queue refuses a profile link */
  assert.match(AI, /\["webapp\.user-detail"\]\?\.userInfo : null, u = ui\?\.user \|\| \{\}, st = ui\?\.stats \|\| \{\}/, 'studio-ai reads user and stats from a profile page, nothing else');
  assert.ok(!/itemList|item_list/.test(AI + R('supabase/functions/tx/index.ts') + R('supabase/functions/tiktok-meta/index.ts') + R('supabase/functions/dl/index.ts')), 'no server code lists a TikTok account\'s videos');
  assert.match(R('supabase/functions/tx/index.ts'), /error: p\.profiles\.length \? "profile" : "bad_link"/, 'the queue answers "profile" to a profile link');
});

test('every word of the feature exists in English, German and Spanish, and no line uses a dash as a separator', () => {
  const r = load(); const T = r.SY._T;
  for (const k in T) { assert.strictEqual(T[k].length, 3, k); T[k].forEach((s) => { assert.ok(s && typeof s === 'string', k); assert.ok(!/[—–]| - /.test(s), k + ': ' + s); }); }
  for (const k of ['q', 'none', 'ph', 'go', 'emptyT', 'getS', 'use', 'mine']) assert.ok(new Set(T[k]).size === 3 || k === 'use', k + ' is translated');
});

/* ---------- where it is wired ---------- */
test('the Studio page loads the two files in order, and each way in is there', () => {
  const h = R('studio/index.html'), at = (x) => h.indexOf('<script src="' + x);
  assert.match(h, /<script src="creator-style-core\.js\?v=\d+"><\/script>\n<script src="creator-style\.js\?v=\d+"><\/script>/);
  assert.ok(at('creator-style-core.js') > at('accounts.js') && at('creator-style-core.js') > at('pages.js') && at('creator-style.js') < at('cam.js?v=') && at('creator-style.js') < at('space.js') && at('creator-style.js') < at('home.js'), 'after the pages and the accounts, before the camera, the creator space and the Studio screen');
  assert.match(h, /if \(!M\) return; paintTop\(\);\n    if \(window\.StudioStyle\) StudioStyle\.mountSwipe\(M\);/, 'the Swipe file shows the creator box');
  assert.match(h, /q: function \(\) \{ return Q; \}, pl: function \(\) \{ return PL; \}, cardWords: cardWords\};/);
  /* 27 Dec 2026 (night): the row now stands with the AI video maker and Connect your AI (space.js doing), still above the numbers */
  /* 29 Dec 2026, evening (front page, tests/studio-front-20261229.test.cjs): the row stands under the folders, with Connect your AI. Before: above the numbers. */
  assert.match(R('studio/space.js'), /tx = W\.StudioStyle && W\.StudioStyle\.rowHTML \? W\.StudioStyle\.rowHTML\(\) : ''/); assert.match(R('studio/space.js'), /class="bx-g cs-fg">'[^\n]*\n\s+help \+ \(W\.StudioTour \? W\.StudioTour\.endHTML\(\) : ''\) \+ '<\/section>'/, 'the creator space: the row under the folders'); /* 30 Dec 2026, the Studio's guided tour (tests/studio-tour-20261230.test.cjs): its tile is the last one, after this row */
  assert.match(R('studio/space.js'), /film: function \(text\) \{ toCam\(\{text: text\}\); go\(\); \}/, 'Use from there opens the camera with the text');
  const cam = R('studio/cam.js');
  assert.match(cam, /<button type="button" class="cm-chip" data-cm="style" id="cmStyle" hidden><\/button>/, 'the camera: a chip in the text bar, hidden until the server knows the action');
  assert.match(cam, /sy\.hidden = !\(SY && SY\.ok\(\)\); sy\.textContent = SY \? SY\.label\(\) : '';/);
  assert.match(cam, /SY\.open\(\{text: v, from: 'cam', use: function \(s\) \{ if \(RT\.edit\) TXT\.textContent = s; useText\(s\); \}\}\);/, 'Use puts the text on the video');
  const home = R('studio/home.js');
  assert.match(home, /data-p="style"' \+ \(W\.StudioStyle && W\.StudioStyle\.ok\(\) \? '' : ' hidden'\)/, 'the Part page');
  assert.match(home, /if \(k === 'style'\) \{ tx\.blur\(\); return W\.StudioStyle && W\.StudioStyle\.open\(\{text: tx\.value, from: 'part', use: function \(s\) \{ v\.setText\(r, i, s, own\(\)\); tx\.value = s;/);
});

test('the words go onto a card only where the person may change it, and never replace what is there', () => {
  const h = R('studio/index.html'), f = h.slice(h.indexOf('function cardWords(list)'), h.indexOf('function byLink(u)'));
  assert.match(f, /for \(var k in w\.p\) if \(w\.p\[k\] != null && w\.p\[k\] !== '' && !x\[k\]\) \{ p\[k\] = w\.p\[k\]; n\+\+; \}/, 'only empty fields are filled');
  assert.match(f, /if \(x\.own\) \{ if \(window\.StudioAcc && StudioAcc\.swipeSet && StudioAcc\.swipeSet\(w\.id, p\)\) kept\.push\(w\.id\); return; \}/, 'a member\'s own saved video');
  assert.match(f, /var kept = \[\], dirty = false, can = OWNER && FULL && SB;/); assert.match(f, /if \(!can\) return;/, 'the shared Swipe file: the owner only');
  assert.strictEqual((f.match(/SB\.rpc\('studio_save'/g) || []).length, 1, 'one save for all of them');
});

test('over the camera the pages bring their own way back', async () => {
  const r = load({ cam: true }); await flush(); r.SY.open({ text: 'x' });
  assert.match(r.pages.sty.end, /class="sty-x" data-sty="back" aria-label="Back"/);
  r.tap({ 'data-sty': 'back' }); assert.deepStrictEqual(r.closed, ['sty']);
  const hub = load(); await flush(); hub.SY.open({ text: 'x' }); assert.strictEqual(hub.pages.sty.end, '', 'elsewhere the Studio\'s round Back is there');
});

/* ---------- the server (written; it waits for the owner's go before it is deployed) ---------- */
test('studio-ai "style": an empty text is refused before anyone is counted, so the phone can ask whether the action exists', () => {
  const a = AI.slice(AI.indexOf('if (body.action === "style") {'), AI.indexOf('if (body.action === "fill") {'));
  assert.ok(a.length > 400);
  const iEmpty = a.indexOf('if (!text) return out(req, 400, { error: "bad_request" });'), iEx = a.indexOf('if (!examples.length) return out(req, 400, { error: "no_examples" });'), iWho = a.indexOf('const w = await who(req, "words");'), iTake = a.indexOf('(await mine(req, w, body)).ask("style"');
  assert.ok(iEmpty > 0 && iEx > iEmpty && iWho > iEx && iTake > iWho, 'empty text, then no examples, then who it is, then the person\'s own assistant');   /* 30 Dec 2026 (DECISIONS.md "the Creator Studio has no AI of its own"). Before: the day's count, take(w.sub, "style"), and 429 limit */
  assert.match(a, /if \(!w\.sub\) return out\(req, w\.why \? 403 : 401, \{ error: w\.why \|\| "sign_in" \}\);/, 'members, like the other actions');
  assert.match(a, /const text = clip\(body\.text, 2000\)/); assert.match(a, /\.slice\(0, 25\)\.map\(\(e\) => clip\(e, 400\)\)\.filter\(Boolean\)/, 'at most 25 examples, each trimmed');
  assert.match(a, /ask\("style", \{ kind: "style"[^\n]*schema: STYLE, prompt: stylePrompt\(text, examples, notes, whoIs, to, near\)/, 'one task, three options as JSON (style-2, 16 Dec 2026: the playlist texts go along as `near`)');
  assert.match(a, /if \(!k \|\| used\.has\(k\) \|\| options\.length >= 3\) continue;/, 'a copied example, the text itself or a double is dropped in code');
  assert.match(a, /if \(!options\.length\) return out\(req, 502, \{ error: "ai_failed" \}\);/); assert.match(a, /return out\(req, 200, \{ ok: true, options, voice: clip\(r\.voice, 700\) \}\);/);
  assert.match(AI, /const STYLE = \{ type: "OBJECT", properties: \{ voice: \{ type: "STRING" \}, options: \{ type: "ARRAY", items: \{ type: "STRING" \} \} \}, required: \["voice", "options"\], propertyOrdering: \["voice", "options"\] \};/, 'style-2: how the creator writes is written down first');
  assert.doesNotMatch(AI, /const PER = /, '30 Dec 2026: the numbers per action are gone with the app\'s AI (before: 30 a day, the owner none)');
});

test('studio-ai "style": the prompt gives real examples and says what to learn from them, what to keep and what never to copy', () => {
  const p = AI.slice(AI.indexOf('function stylePrompt('), AI.indexOf('/* any language a person names'));
  /* changed 16 Dec 2026 (style-2): the owner tried it live ("some of the text didn't even make sense") and the prompt was reworked;
     this list pins the reworked prompt (the full behaviour: tests/style-2-20261216.test.cjs) */
  for (const s of ['real texts by this ONE creator', 'They are your only source for the voice', 'SIZE:', 'SURFACE:', 'POV:', 'TURN:', 'ABOUT:',
    'never add an emoji when the examples have none', "Keep the core of the IDEA", 'do not answer it and do not explain it', 'the language of the IDEA', 'also when the examples are in another language', 'never more than four words in a row from any example', 'Add no stories, numbers, names, studies, places or examples that are not in the IDEA', 'The 3 options differ',
    'Return JSON {"voice": "five lines", "options": ["...", "...", "..."]} and nothing else.', 'EXAMPLES (real texts by the creator):', 'HOW THIS CREATOR TALKS', "IDEA (the user's text):"]) assert.ok(p.includes(s), s);
  assert.match(AI, /to = body\.to \? \(LANG\[String\(body\.to\)\] \|\| anyLang\(body\.to\)\) : "";/, 'the language only when `to` is given');
  assert.match(AI, /const whoIs = clip\(body\.who, 60\)\.replace\(\/\[\^\\p\{L\}\\p\{N\} @\._-\]\/gu, ""\)/, 'the name cannot carry an instruction');
});

test('the older actions still work as they did: "remix" for In my words, and the write runs keep their own answer shape', () => {
  assert.match(AI, /if \(body\.action === "remix"\) \{\n      const text = clip\(body\.text, 3000\); if \(!text\) return out\(req, 400, \{ error: "bad_request" \}\);/);
  assert.match(AI, /\.ask\("text", \{ kind: "remix"/); assert.doesNotMatch(AI, /geminiWrite|generativelanguage/);   /* 30 Dec 2026: the person's own assistant. Before: geminiWrite(). */
  assert.match(R('studio/swipe-share.js'), /call\(\{action: 'remix', text: ''\}\)/);
  assert.match(AI, /POST \{action:"style", text, examples:\[up to 25 real texts by ONE creator/, 'the action is in the file\'s own list');
});

test('the documents say what was built and what waits', () => {
  const d = R('DECISIONS.md');
  assert.match(d, /16 Dec 2026[^\n]*Write like/); assert.match(d, /it will convert it into something he would write/);
  assert.match(d, /itemList: \[\]/, 'the TikTok channel finding is written down');
  assert.match(R('SCREEN_MAP.md'), /Write like \(16 Dec 2026, `studio\/creator-style\.js`\)/);
  assert.match(R('DATA_CONTRACTS.md'), /`writeLike: \{k: /); assert.match(R('DATA_CONTRACTS.md'), /lowi\.studio\.style\.words\.v1/); assert.match(R('DATA_CONTRACTS.md'), /action:"style"/);
  assert.match(R('ARCHITECTURE.md'), /`studio\/creator-style\.js`/); assert.match(R('ARCHITECTURE.md'), /`studio\/creator-style-core\.js`/);
});
