/* 16 Dec 2026 (style-2). The owner tried "Write like" live with ONE saved video of a creator and got third-person paraphrases of his
   sentence: "Look some of the text didn't even make sense ... where can I past link to his channel ... click on the creator even after
   I have uploaded one of the videos and then it says upload the whole knowledge ... all of this upload on the background you know I can
   see like the loading thingy and how many".
   A. the `style` prompt (supabase/functions/studio-ai, a pure function run here): how the creator writes first (`voice`), then the idea
      recast into that format, every option readable on its own; fewer than 3 texts said honestly; the playlist as weaker background.
   B. "Add more videos from @x": many links pasted at once, read in the background, a small bar with the count, kept on the phone.
   Every creator and every text here is made up. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const R = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const CORE = R('studio/creator-style-core.js'), UI = R('studio/creator-style.js'), AI = R('supabase/functions/studio-ai/index.ts');
const flush = async () => { for (let i = 0; i < 25; i++) await new Promise((r) => setImmediate(r)); };
const C = (() => { const w = {}; w.window = w; vm.runInContext(CORE, vm.createContext(w)); return w.StudioStyleCore; })();
const J = (x) => JSON.parse(JSON.stringify(x));
/* the prompt as the server builds it: the function's own text, its type notes taken off */
const stylePrompt = (() => {
  const src = AI.slice(AI.indexOf('function stylePrompt('), AI.indexOf('/* any language a person names'))
    .replace('(text: string, examples: string[], notes: string, who: string, lang: string, near: string[] = []): string', '(text, examples, notes, who, lang, near = [])').replace(/\((e|l): string\)/g, '($1)');
  return new Function(src + '; return stylePrompt;')();
})();
const IDEA = 'People like you less when you help them and never let them return the favour';
const ONE = ['My folks raised a grumbler not a quitter. I will get it done but you are 100% going to hear about it'];

/* ---------- A. the prompt ---------- */
test('the prompt asks for how the creator writes FIRST (five labelled lines in `voice`), then for the options', () => {
  const p = stylePrompt(IDEA, ONE, '', '@solo.fixture', '');
  const at = (s) => { const i = p.indexOf(s); assert.ok(i >= 0, s); return i; };
  assert.ok(at('STEP 1. Fill `voice` first, before any option') < at('STEP 2. Write 3 `options`'));
  const labels = ['POV:', 'ABOUT:', 'TURN:', 'SIZE:', 'SURFACE:'].map(at);
  assert.deepStrictEqual(labels.slice().sort((a, b) => a - b), labels, 'point of view, who it is about, the turn, the size, the surface, in this order');
  assert.ok(labels[0] > at('STEP 1') && labels[4] < at('STEP 2'));
  assert.match(p, /exactly 5 short lines about the CREATOR'S TEXTS \(nothing about the IDEA yet\)/);
  assert.match(p, /TURN: how one text is built and where the joke or twist lands, written as a pattern with placeholders/);
  assert.match(p, /Return JSON \{"voice": "five lines", "options": \["\.\.\.", "\.\.\.", "\.\.\."\]\} and nothing else\./);
  assert.match(AI, /const STYLE = \{ type: "OBJECT", properties: \{ voice: \{ type: "STRING" \}, options: \{ type: "ARRAY", items: \{ type: "STRING" \} \} \}, required: \["voice", "options"\], propertyOrdering: \["voice", "options"\] \};/, 'the answer\'s own order: voice before options');
});

test('a recast, not a paraphrase: the point of view and the turn come from the creator, the core idea from the person', () => {
  const p = stylePrompt(IDEA, ONE, '', '@solo.fixture', '');
  assert.match(p, /This is a recast, not a paraphrase\. An option that only says the IDEA again in other words has failed/);
  assert.match(p, /1\. Point of view comes from the creator, not from the IDEA\./);
  assert.match(p, /a general claim about "people" or "humans", turn the claim into a first-person confession, or into a "you" call-out if that is how the creator writes/);
  assert.match(p, /2\. Use the creator's TURN: the same number of sentences, the setup and the twist in the same places\. You may reorder the IDEA/);
  assert.match(p, /3\. Keep the core of the IDEA: someone who knows the IDEA must recognise the same observation in every option\./);
  assert.match(p, /Speaking as "I" or to "you" is voice, not a new fact\. Add no stories, numbers, names, studies, places or examples that are not in the IDEA\./);
  assert.match(p, /8\. Write in the language of the IDEA, also when the examples are in another language\./);
  assert.match(stylePrompt(IDEA, ONE, '', '', 'German'), /8\. Write in German, also when/);
  assert.ok(p.endsWith('IDEA (the user\'s text):\n' + IDEA), 'the idea is last, as it was typed');
  assert.ok(p.includes('EXAMPLES (real texts by the creator):\n1. ' + ONE[0]));
  assert.ok(p.startsWith('You turn one IDEA into the text on screen of a short video, written the way one specific creator (@solo.fixture) writes theirs.'));
});

test('every option must make sense to someone who never saw the idea (the first complaint: "didn\'t even make sense")', () => {
  const p = stylePrompt(IDEA, ONE, '', '', '');
  assert.match(p, /4\. Every option must make sense on its own\. The viewer never sees the IDEA: they read only your option, once, on a video\./);
  assert.match(p, /each option says the whole thought \(who does what, and what comes of it\) in plain words/);
  assert.match(p, /No "them", "it", "that" or "this" unless the option itself says who or what is meant\. No half sentence that needs the one before it\./);
  assert.match(p, /Read each option cold before you return it; if it would puzzle a stranger, rewrite it\./);
  assert.match(p, /the third is the shortest version that still passes rule 4/);
});

test('the length is counted here in code from the examples and written into the prompt', () => {
  const p1 = stylePrompt(IDEA, ONE, '', '', '');
  assert.strictEqual(ONE[0].split(/\s+/).length, 22);
  assert.match(p1, /5\. Length: the creator's texts have 22 words\. Each option has 15 to 28 words, written as one block without line breaks\. Count before you return\./, 'one text: a wider band around it');
  const many = ['one two three four five six', 'a b c d\ne f g h i j', 'short one here now ok', 'x '.repeat(12).trim()];
  const p4 = stylePrompt(IDEA, many, '', '', '');
  assert.match(p4, /the creator's texts have 5 to 12 words\. Each option has 4 to 14 words, on at most 2 lines\./, 'several texts: their own range, and their line breaks');
  assert.match(p4, /In the examples " \/ " marks a line break\. Break your lines the same way/);
  assert.ok(p4.includes('2. a b c d / e f g h i j'));
  assert.ok(!/NaN|Infinity|undefined/.test(p1 + p4));
});

test('one text only is said to the model too: it is the format, not something to blend with a general voice', () => {
  assert.match(stylePrompt(IDEA, ONE, '', '', ''), /Below is the 1 real text by this creator that is known\. It is your only source for the voice, so treat it as the format itself: its point of view, its number of sentences and its turn ARE the pattern\. Do not blend it with a general social media voice\./);
  assert.match(stylePrompt(IDEA, ONE.concat(['Another one of mine. It also turns at the end']), '', '', ''), /Below are 2 real texts by this ONE creator .* They are your only source for the voice\. There are only 2, so stay close to what they do\./);
  const p5 = stylePrompt(IDEA, ['a b c', 'd e f', 'g h i', 'j k l', 'm n o'], '', '', '');
  assert.match(p5, /Below are 5 real texts by this ONE creator/); assert.ok(!/There are only/.test(p5));
});

test('the skeleton is borrowed, never the content: no example sentence, no example subject, no new emoji', () => {
  const p = stylePrompt(IDEA, ONE, 'So listen, this is how I talk when I start a video about my day.', '', '');
  assert.match(p, /7\. Borrow the skeleton, never the content: never more than four words in a row from any example, and none of an example's subjects/);
  assert.match(p, /6\. Surface as in the examples: .* \(never add an emoji when the examples have none\)\. No hashtags, no quotation marks around the text, no dashes as separators\./);
  assert.match(p, /HOW THIS CREATOR TALKS \(the start of what is said in their videos; for word choice only, never copy it\):\nSo listen/);
  assert.ok(!/parents|complainer/.test(stylePrompt(IDEA, ['x y z'], '', '', '')), 'the prompt itself carries no creator\'s content into other creators\' answers');
});

test('`near`: the playlist\'s texts are a weaker signal than the creator\'s own, and only there when sent', () => {
  assert.ok(!/SAME GENRE/.test(stylePrompt(IDEA, ONE, '', '', '')));
  const p = stylePrompt(IDEA, ONE, '', '', '', ['nobody talks about\nhow loud silence gets', '3 things I stopped doing after 30']);
  assert.match(p, /SAME GENRE, OTHER CREATORS \(texts from the playlist this creator is saved in\)\. A weaker signal than the creator's own texts/);
  assert.match(p, /Where they differ from the creator's texts, the creator wins\. `voice` describes the creator, not these\. Never copy them:\n- nobody talks about \/ how loud silence gets\n- 3 things I stopped doing after 30/);
  assert.ok(p.indexOf('SAME GENRE') > p.indexOf('EXAMPLES (real texts by the creator)') && p.indexOf('SAME GENRE') < p.indexOf('IDEA (the user\'s text)'));
  assert.match(p, /the creator's texts have 22 words/, 'the length still comes from the creator alone');
});

test('the server: `near` is capped, a copied playlist text is dropped too, `voice` goes back, every old error code is still there', () => {
  const a = AI.slice(AI.indexOf('if (body.action === "style") {'), AI.indexOf('if (body.action === "fill") {'));
  assert.match(a, /const near = \(Array\.isArray\(body\.near\) \? body\.near : \[\]\)\.slice\(0, 10\)\.map\(\(e\) => clip\(e, 300\)\)\.filter\(Boolean\);/);
  /* 30 Dec 2026 (DECISIONS.md "the Creator Studio has no AI of its own"): the member's own assistant writes them. Before: the app's writing models. */
  assert.match(a, /\.ask\("style", \{ kind: "style", [^\n]*schema: STYLE, prompt: stylePrompt\(text, examples, notes, whoIs, to, near\) \}\);/);
  assert.match(a, /used = new Set\(examples\.concat\(near\)\.map\(flat\)\.concat\(\[flat\(text\)\]\)\);/);
  assert.match(a, /return out\(req, 200, \{ ok: true, options, voice: clip\(r\.voice, 700\) \}\);/);
  const order = ['if (!text) return out(req, 400, { error: "bad_request" });', 'if (!examples.length) return out(req, 400, { error: "no_examples" });', 'const w = await who(req, "words");', '(await mine(req, w, body)).ask("style"'].map((s) => a.indexOf(s));
  assert.ok(order.every((i) => i > 0) && order.join() === order.slice().sort((x, y) => x - y).join(), 'the empty-text probe answers before anyone is asked');
  for (const s of ['{ error: w.why || "sign_in" }', '{ error: "ai_failed" }']) assert.ok(a.includes(s), s);
  assert.ok(!/itemList|item_list/.test(AI), 'still no server code that lists a channel\'s videos');
});

/* ---------- the core ---------- */
const vid = (id, h, name, views, o) => Object.assign({ id, link: 'https://www.tiktok.com/' + h + '/video/' + id.replace(/\D/g, '') + '001', creator: name, handle: h, views, onscreen: '', transcript: '', caption: '', hook: '' }, o || {});
const SW = () => [
  vid('S1', '@solo.fixture', 'Solo Fixture', 40100000, { onscreen: ONE[0] }),
  vid('T1', '@tomo.fixture', 'Tomo Fixture', 2400000, { onscreen: 'pov: you said "just 5 minutes"\nand now it is 2am' }),
  vid('T2', '@tomo.fixture', 'Tomo Fixture', 910000, { onscreen: 'nobody talks about\nhow loud silence gets' }),
  vid('T3', '@tomo.fixture', 'Tomo Fixture', 455000, { onscreen: 'me at 19: a plan.\nme at 29: coffee.' }),
  vid('N1', '@nika.fixture', 'Nika Fixture', 300000, { onscreen: '3 things I stopped doing after 30' }),
  vid('N2', '@nika.fixture', 'Nika Fixture', 100, { onscreen: 'not in any playlist' })];
const LISTS = () => [{ id: 'p1', name: 'Relatable Tweeters', items: ['S1', 'T1', 'N1'] }, { id: 'p2', name: 'Other', items: ['T2', 'T3'] }];

test('the playlist as background: only the OTHER creators of the playlists this creator is in, at most 10, never for a playlist choice', () => {
  const sel = { k: 'h', id: '@solo.fixture', name: '@solo.fixture' }, n = C.nearOf(sel, SW(), LISTS());
  assert.deepStrictEqual(J(n.cards.map((x) => x.id)), ['T1', 'N1'], 'not the creator\'s own video, not the other playlist, most viewed first');
  assert.deepStrictEqual(J(n.names), ['Relatable Tweeters']);
  assert.deepStrictEqual(J(C.nearTexts(n.cards, {})), ['pov: you said "just 5 minutes"\nand now it is 2am', '3 things I stopped doing after 30']);
  assert.deepStrictEqual(J(C.nearOf({ k: 'pl', id: 'p1' }, SW(), LISTS()).cards), []);
  assert.deepStrictEqual(J(C.nearOf({ k: 'h', id: '@nobody.fixture' }, SW(), LISTS()).cards), []);
  const b = C.request(IDEA, sel, C.cardsOf(sel, SW(), LISTS()), {}, null, C.nearTexts(n.cards, {}).concat([ONE[0]]));
  assert.deepStrictEqual(J(b.examples), ONE); assert.deepStrictEqual(J(b.near), ['pov: you said "just 5 minutes"\nand now it is 2am', '3 things I stopped doing after 30'], 'in its own field, and never one of the creator\'s own texts again');
  assert.ok(!('near' in C.request(IDEA, sel, C.cardsOf(sel, SW(), LISTS()), {})), 'not sent unless given');
  const many = []; for (let i = 0; i < 30; i++) many.push('playlist text number ' + i);
  assert.strictEqual(C.request(IDEA, sel, C.cardsOf(sel, SW(), LISTS()), {}, null, many).near.length, 10);
  assert.strictEqual(C.FEW, 3);
  assert.strictEqual(C.voice({ voice: 'POV: I\n\nABOUT: me\nTURN: x\nSIZE: 2\nSURFACE: plain\nextra line' }), 'POV: I\nABOUT: me\nTURN: x\nSIZE: 2\nSURFACE: plain', 'at most five lines of how the creator writes'); assert.strictEqual(C.voice({}), '');
});

test('everything pasted: every video link once, wherever it stands; a profile link is a name, not a video', () => {
  const p = C.pasted('look https://www.tiktok.com/@tomo.fixture/video/123?is_from_webapp=1, and again www.tiktok.com/@tomo.fixture/video/123\nhttps://vm.tiktok.com/ZMfix1/ (https://www.tiktok.com/t/ZTfix2/).\n' +
    'https://www.tiktok.com/@tomo.fixture?lang=en\nhttp://instagram.com/reel/Cfix3/?igsh=1 instagram.com/nika.fixture/ https://www.instagram.com/nika.fixture/p/Cfix4/\n' +
    'https://www.tiktok.com/discover/x mail@tiktok.com/x https://www.tiktok.com/@tomo.fixture/photo/777 https://www.tiktok.com/@tomo.fixture/video/999.');
  assert.deepStrictEqual(J(p.videos), ['https://www.tiktok.com/@tomo.fixture/video/123?is_from_webapp=1', 'https://vm.tiktok.com/ZMfix1/', 'https://www.tiktok.com/t/ZTfix2/', 'https://instagram.com/reel/Cfix3/?igsh=1',
    'https://www.instagram.com/nika.fixture/p/Cfix4/', 'https://www.tiktok.com/@tomo.fixture/photo/777', 'https://www.tiktok.com/@tomo.fixture/video/999']);
  assert.deepStrictEqual(J(p.profiles), ['@tomo.fixture', '@nika.fixture']); assert.strictEqual(p.other, 1, 'a link that is neither is counted, not queued');
  assert.ok(p.videos.every((u) => /^https:\/\/([a-z0-9-]+\.)*(tiktok\.com|instagram\.com)\//i.test(u)), 'each is a link the "words" action takes');
  assert.deepStrictEqual(J(C.pasted('just words, no link, https://example.test/@x/video/1')), { videos: [], profiles: [], other: 0 });
  assert.deepStrictEqual(J(C.pasted('https://www.instagram.com/explore/ https://www.instagram.com/reels/')).profiles, [], 'Instagram\'s own pages are nobody\'s profile');
  assert.deepStrictEqual(J(C.pasted(null)), { videos: [], profiles: [], other: 0 });
});

test('who the pasted videos are filed under: the pasted profile, else the creator of the page, else whoever the links name', () => {
  const g = { key: 'h:@tomo.fixture', k: 'h', handle: '@tomo.fixture', label: '@tomo.fixture' };
  assert.deepStrictEqual(J(C.fillWho(g, C.pasted('https://vm.tiktok.com/ZMfix1/'))), { key: 'h:@tomo.fixture', h: '@tomo.fixture', name: '@tomo.fixture' });
  assert.deepStrictEqual(J(C.fillWho(g, C.pasted('https://www.tiktok.com/@Nika.Fixture https://vm.tiktok.com/ZMfix1/'))), { key: 'h:@nika.fixture', h: '@Nika.Fixture', name: '@Nika.Fixture' }, 'the profile link names the creator');
  assert.deepStrictEqual(J(C.fillWho(null, C.pasted('https://www.tiktok.com/@nika.fixture/video/5'))), { key: 'h:@nika.fixture', h: '@nika.fixture', name: '@nika.fixture' });
  assert.deepStrictEqual(J(C.fillWho(null, C.pasted('https://vm.tiktok.com/ZMfix1/'))), { key: 'new', h: '', name: '' });
});

test('a read video becomes the same card as a pasted link (studio/swipe-share.js), filed under its creator', () => {
  const j = { caption: 'cap', author: 'Tomo Fixture', handle: 'tomo.fixture', views: 1234.4, thumb: 't.jpg', transcript: 'said', onscreen: 'line one\nline two', transcribed: true };
  const o = C.fillCard(j, 'https://www.tiktok.com/@tomo.fixture/video/5', { h: '@other.fixture' }, 1700000000000, 3);
  assert.deepStrictEqual(J(o), { id: 'VLOYW3V283S', ts: 1700000000000, src: 'share', link: 'https://www.tiktok.com/@tomo.fixture/video/5', creator: 'Tomo Fixture @tomo.fixture', handle: '@tomo.fixture', views: 1234,
    caption: 'cap', transcript: 'said', onscreen: 'line one\nline two', transcribed: true, thumb: 't.jpg', strategy: [], why: '', hook: 'line one' });
  const share = R('studio/swipe-share.js'), made = share.slice(share.indexOf("var o = {id: 'V' + Date.now()"), share.indexOf('return S.shareAdd(o)'));
  const keys = (made.match(/[{,] ?\n? *([a-z]+):/g) || []).map((k) => k.replace(/[^a-z]/g, '')).concat(['hook']).sort();
  assert.deepStrictEqual(Object.keys(o).sort(), keys, 'field for field what Paste link saves: one kind of card, no second store');
  assert.strictEqual(C.fillCard({}, 'https://vm.tiktok.com/ZMfix1/', { h: '@tomo.fixture' }, 5).handle, '@tomo.fixture', 'a link that names nobody: the creator of the job (the pasted profile)');
  assert.strictEqual(C.fillCard({}, 'https://www.tiktok.com/@nika.fixture/video/9', { h: '@tomo.fixture' }, 5).handle, '@nika.fixture', 'a video of somebody else is never filed under the wrong creator');
  assert.notStrictEqual(C.fillCard({}, 'l', null, 5, 1).id, C.fillCard({}, 'l', null, 5, 2).id);
});

test('the queue: a link once, saved ones left out, the least tried next, the day\'s limit waits for the next day (UTC), given up after a real failure', () => {
  const who = { key: 'h:@tomo.fixture', h: '@tomo.fixture', name: '@tomo.fixture' }, st = C.fillState(null), now = Date.UTC(2026, 11, 16, 22, 0, 0);
  const r = C.fillAdd(st, who, ['https://a.test/1', 'https://a.test/2?x=1', 'https://a.test/2', 'https://a.test/3', 'https://a.test/4'], (l) => /\/4$/.test(l), now);
  assert.deepStrictEqual([r.added, r.dup], [3, 2], 'the same link twice and one that is in the Swipe file are not queued');
  const job = r.job; assert.deepStrictEqual(J(C.fillCount(job)), { n: 3, done: 0, saved: 0, dup: 0, fail: 0, left: 3 });
  assert.deepStrictEqual(C.fillAdd(st, who, ['https://a.test/1', 'https://a.test/5'], null, now).added, 1, 'more links later join the same job');
  assert.strictEqual(st.jobs.length, 1); assert.strictEqual(C.fillJob(st, 'H:@TOMO.fixture'), job);
  let nx = C.fillNext(st, now); assert.strictEqual(nx.it.l, 'https://a.test/1');
  C.fillMark(job, nx.it, 'saved', { id: 'V1' }); assert.strictEqual(nx.it.s, 1); assert.strictEqual(nx.it.id, 'V1');
  nx = C.fillNext(st, now); C.fillMark(job, nx.it, 'dup'); assert.strictEqual(nx.it.s, 2);
  nx = C.fillNext(st, now); C.fillMark(job, nx.it, 'fail', { bad: true }); assert.strictEqual(nx.it.s, 3, 'not read again');
  nx = C.fillNext(st, now); assert.strictEqual(nx.it.l, 'https://a.test/5');
  C.fillMark(job, nx.it, 'limit', { now }); assert.strictEqual(nx.it.s, 0, 'the link that met the limit is still to do');
  assert.strictEqual(job.why, 'limit'); assert.strictEqual(job.wait, Date.UTC(2026, 11, 17, 0, 5, 0), 'the server counts by the UTC day');
  assert.strictEqual(C.fillNext(st, now), null, 'nothing is asked while it waits'); assert.strictEqual(C.fillNext(st, job.wait + 1).it.l, 'https://a.test/5', 'the next day it goes on');
  assert.deepStrictEqual(J(C.fillCount(job)), { n: 4, done: 3, saved: 1, dup: 1, fail: 1, left: 1 });
  assert.strictEqual(C.fillShown(st, now), job, 'the bar still shows the waiting job');
  C.fillMark(job, nx.it, 'net', { now }); assert.strictEqual(job.wait, now + 60000, 'no connection: a minute, then again');
  for (let i = 0; i < 5; i++) C.fillMark(job, nx.it, 'net', { now }); assert.strictEqual(job.stop, 1, 'six times in a row: it waits for a tap'); assert.strictEqual(nx.it.s, 0);
  job.stop = 0; job.wait = 0; C.fillMark(job, nx.it, 'gate'); assert.ok(job.stop === 1 && job.why === 'gate');
  job.stop = 0; C.fillMark(job, nx.it, 'saved'); assert.strictEqual(C.fillCount(job).left, 0); assert.strictEqual(C.fillNext(st, now), null);
  assert.strictEqual(C.fillShown(st, now), job, 'a finished job shows until it was looked at'); job.seen = 1; assert.strictEqual(C.fillShown(st, now), null);
  assert.deepStrictEqual(J(C.fillState({ jobs: [{ key: 'x', items: [] }, null, { key: 'y', items: [{ l: 'a', s: 0 }] }] }).jobs.map((j) => j.key)), ['y'], 'whatever is on the phone is read safely');
});

/* ---------- the page ---------- */
function load(o) {
  o = o || {};
  const calls = [], added = [], pages = {}, closed = [], listeners = {}, wl = {}, els = {};
  const store = Object.assign({}, o.store || {});
  const ls = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
  const node = () => ({ innerHTML: '', textContent: '', style: {}, className: '', isConnected: true, disabled: false, value: '', hidden: false, addEventListener() { }, setAttribute() { }, appendChild() { }, remove() { }, querySelector() { return null; }, querySelectorAll() { return []; }, focus() { }, classList: { toggle() { }, contains() { return false; } } });
  const cls = {};
  const doc = { hidden: false, addEventListener: (k, f) => { (listeners[k] = listeners[k] || []).push(f); }, getElementById: (id) => (id === 'styCss' ? null : els[id] || null), querySelector: () => null, querySelectorAll: () => [], createElement: node, head: node(),
    documentElement: { classList: { contains: (c) => !!cls[c], toggle: (c, on) => { cls[c] = !!on; } } } };
  const acc = { id: 'a1', name: 'Sunny Kitchen', lang: 'en', writeLike: o.sel || null };
  const sw = o.sw || SW();
  const S = { L: o.lang || 'en', esc: (x) => String(x == null ? '' : x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])),
    toast() { }, sw: () => sw, lists: () => o.lists || LISTS(), fmtViews: C.fmt, render() { }, copy: () => Promise.resolve(true), tab: () => 'swipe', q: () => '', pl: () => '',
    ai: (b) => { calls.push(b); return o.ai ? o.ai(b) : Promise.resolve(b.action === 'words' ? { ok: true, handle: '', author: '', onscreen: 'words of ' + b.link.slice(-3), transcript: '', caption: '', views: 5, transcribed: true } : { ok: true, voice: 'POV: I\nABOUT: me\nTURN: [x] not [y]\nSIZE: 2 sentences\nSURFACE: plain', options: ['one', 'two', 'three'] }); },
    ai1: () => Promise.reject(new Error('bad_request')),
    byLink: (l) => sw.filter((x) => C.linkKey(x.link) === C.linkKey(l))[0] || null,
    shareAdd: (c) => { if (o.saveFails) return Promise.reject(new Error('fail')); added.push(c); sw.push(c); return Promise.resolve(c); }, cardWords: () => Promise.resolve([]) };
  const P = { push(id, p) { const el = node(), parts = {}; el.html = p.html; el.title = p.title; el.id = 'pg-' + id; el.querySelector = (s) => (parts[s] = parts[s] || node()); el.parts = parts; pages[id] = el; if (id === 'styFill') { els.styLinks = node(); els.styLinks.value = (p.html.match(/<textarea[^>]*>([^<]*)</) || [])[1] || ''; } if (p.render) p.render({ querySelector: (s) => (s === '#styLinks' ? els.styLinks : node()) }); return el; },
    close(id) { if (pages[id]) { closed.push(id); pages[id].isConnected = false; delete pages[id]; } }, back() { }, top: () => null };
  const win = { STUDIO: S, StudioPages: P, StudioAcc: { cur: () => acc, update: (id, p) => Object.assign(acc, p), onChange() { } }, StudioMember: o.member || null, localStorage: ls, document: doc,
    navigator: { onLine: o.offline ? false : true, clipboard: { readText: () => Promise.resolve(o.clip || '') } }, addEventListener: (k, f) => { wl[k] = f; } };
  win.window = win;
  const ctx = vm.createContext(Object.assign(win, { console, JSON, Date, Math, Promise, Object, Array, String, Number, setTimeout: (f, ms) => (ms > 1000 ? 0 : setTimeout(f, 0)), clearTimeout() { }, setInterval: () => 0, clearInterval() { } }));
  vm.runInContext(CORE, ctx); vm.runInContext(UI, ctx);
  const tap = (attrs, fkey) => { const b = { disabled: false, textContent: '', isConnected: true, getAttribute: (k) => (k in attrs ? attrs[k] : null), closest: (s) => (s === '[data-sty]' ? b : s === '.sty-fjob' && fkey ? { getAttribute: () => fkey } : null) }; return listeners.click[0]({ target: b }); };
  return { W: win, SY: win.StudioStyle, S, calls, added, pages, closed, store, tap, els, cls, wl, sw, words: () => calls.filter((c) => c.action === 'words').map((c) => c.link) };
}
const SOLO = { k: 'h', id: '@solo.fixture', name: '@solo.fixture' }, TOMO = { k: 'h', id: '@tomo.fixture', name: '@tomo.fixture' };
const L = (n) => 'https://www.tiktok.com/@tomo.fixture/video/90' + n;

test('fewer than 3 texts: said honestly under the button, with Add more videos and the playlist as an offer that is off', async () => {
  const r = load({ sel: SOLO }); await flush(); r.SY.open({ text: IDEA });
  const few = r.pages.sty.parts['.sty-few'].innerHTML;
  assert.match(few, /<p class="note sty-fewp">Only 1 text from @solo\.fixture\. Save more of their videos for a closer match\.<\/p>/);
  assert.match(few, /<button type="button" class="pill sty-fewb" data-sty="fill">Add more videos from @solo\.fixture<\/button>/);
  assert.match(few, /class="pill sty-near" data-sty="near" role="switch" aria-checked="false">Also learn from the playlist Relatable Tweeters<\/button>/);
  assert.match(few, /2 texts by other creators of the same kind\. They count less than @solo\.fixture\./);
  assert.ok(r.pages.sty.html.indexOf('data-sty="go"') < r.pages.sty.html.indexOf('class="sty-few"') && r.pages.sty.html.indexOf('class="sty-few"') < r.pages.sty.html.indexOf('class="sty-out"'), 'right under the button');
  await r.SY.write(); let b = r.calls.filter((c) => c.action === 'style').pop();
  assert.deepStrictEqual(J(b.examples), ONE); assert.ok(!('near' in b), 'nothing of the playlist goes along unless it was switched on');
  r.tap({ 'data-sty': 'near' }); assert.strictEqual(r.store['lowi.studio.style.near'], '1');
  assert.match(r.pages.sty.parts['.sty-few'].innerHTML, /class="pill sty-near is-on" data-sty="near" role="switch" aria-checked="true">✓ Also learn/);
  await r.SY.write(); b = r.calls.filter((c) => c.action === 'style').pop();
  assert.deepStrictEqual(J(b.near), ['pov: you said "just 5 minutes"\nand now it is 2am', '3 things I stopped doing after 30']); assert.deepStrictEqual(J(b.examples), ONE);
  assert.match(r.pages.sty.parts['.sty-out'].innerHTML, /Written from 1 real text by @solo\.fixture in your Swipe file\. Read it before you post\. Background: 2 texts from the playlist\./);
  r.tap({ 'data-sty': 'near' }); assert.ok(!('lowi.studio.style.near' in r.store), 'and off again');
  const de = load({ sel: SOLO, lang: 'de' }); await flush(); de.SY.open({});
  assert.match(de.pages.sty.parts['.sty-few'].innerHTML, /Nur 1 Text von @solo\.fixture\. Speicher mehr Videos von @solo\.fixture, dann trifft es den Stil besser\./);
  const es = load({ sel: SOLO, lang: 'es' }); await flush(); es.SY.open({});
  assert.match(es.pages.sty.parts['.sty-few'].innerHTML, /Solo 1 texto de @solo\.fixture\. Guarda más vídeos de @solo\.fixture para acertar mejor el estilo\./);
});

test('with 3 texts or more there is no such note; two texts say two; a creator in no playlist gets no playlist offer', async () => {
  const r = load({ sel: TOMO }); await flush(); r.SY.open({});
  assert.strictEqual(r.pages.sty.parts['.sty-few'].innerHTML, '');
  const two = load({ sel: { k: 'h', id: '@nika.fixture', name: '@nika.fixture' }, lists: [] }); await flush(); two.SY.open({ text: IDEA });
  assert.match(two.pages.sty.parts['.sty-few'].innerHTML, /Only 2 texts from @nika\.fixture\./); assert.ok(!/data-sty="near"/.test(two.pages.sty.parts['.sty-few'].innerHTML));
  two.store['lowi.studio.style.near'] = '1'; await two.SY.write(); assert.ok(!('near' in two.calls.filter((c) => c.action === 'style').pop()));
  const none = load({ sel: { k: 'h', id: '@empty.fixture', name: '@empty.fixture' }, sw: [vid('E1', '@empty.fixture', 'Empty', 5)] }); await flush(); none.SY.open({});
  assert.match(none.pages.sty.parts['.sty-few'].innerHTML, /No text from @empty\.fixture yet\. Add videos, or get the words of the saved ones\./);
});

test('how the creator writes comes back and shows small under the versions; an older server without it shows nothing extra', async () => {
  const r = load({ sel: SOLO }); await flush(); r.SY.open({ text: IDEA }); await r.SY.write();
  const out = r.pages.sty.parts['.sty-out'].innerHTML;
  assert.match(out, /<details class="sty-voice"><summary>How @solo\.fixture writes<\/summary><p class="vw-tx">POV: I\nABOUT: me\nTURN: \[x\] not \[y\]\nSIZE: 2 sentences\nSURFACE: plain<\/p><\/details>/);
  assert.ok(out.indexOf('sty-voice') > out.lastIndexOf('data-sty="use"') && out.indexOf('sty-voice') < out.indexOf('sty-from'), 'after the versions, before the small print');
  const old = load({ sel: SOLO, ai: () => Promise.resolve({ ok: true, options: ['one', 'two'] }) }); await flush(); old.SY.open({ text: IDEA }); await old.SY.write();
  assert.ok(!/sty-voice/.test(old.pages.sty.parts['.sty-out'].innerHTML)); assert.match(old.pages.sty.parts['.sty-out'].innerHTML, /Version 2/);
  const copy = load({ sel: SOLO, lists: LISTS(), store: { 'lowi.studio.style.near': '1' }, ai: () => Promise.resolve({ ok: true, options: ['3 things I stopped doing after 30', 'fresh'] }) }); await flush(); copy.SY.open({ text: IDEA }); await copy.SY.write();
  assert.ok(!/3 things I stopped/.test(copy.pages.sty.parts['.sty-out'].innerHTML), 'a playlist text handed back as an option is not offered');
});

test('Add more videos is on the creator box, on the note under the button and in the picker; a playlist has none', async () => {
  const r = load({ sel: TOMO }); await flush(); const g = r.SY.groups();
  assert.match(r.SY.srcHTML(g.c[0]), /<button type="button" class="ld-btn ld-btn--glass ld-btn--block sty-addb" data-sty="fill">Add more videos from @tomo\.fixture<\/button>/);
  assert.ok(!/data-sty="fill"/.test(r.SY.srcHTML(g.p[0])));
  r.SY.pick(); assert.match(r.pages.styPick.html, /<div class="ld-list sty-padd"><button type="button" class="ld-row st-row" data-sty="fill"><span class="ld-row-tx"><b>Add more videos from @tomo\.fixture<\/b><small>Paste as many video links as you like\.<\/small>/);
  const no = load(); await flush(); no.SY.pick(); assert.match(no.pages.styPick.html, /data-sty="fillAny"><span class="ld-row-tx"><b>Add videos from a creator<\/b>/, 'nobody chosen: for whoever the links name');
  r.tap({ 'data-sty': 'fill' }); assert.ok(r.pages.styFill, 'opens the page for the chosen creator'); assert.strictEqual(r.pages.styFill.title, '@tomo.fixture');
  const h = r.pages.styFill.html;
  assert.match(h, /<p class="sty-q">Add more videos from @tomo\.fixture<\/p><p class="note sty-fs">Paste as many video links as you like: one per line, or in the middle of other text\. TikTok and Instagram\.<\/p>/);
  assert.match(h, /<label class="ld-label" for="styLinks">Video links<\/label>/); assert.match(h, /data-sty="fpaste">Paste</); assert.match(h, /data-sty="fgo" disabled>/);
  assert.match(h, /Many links fast: in TikTok open the profile, press and hold a video, then Copy link\. On a computer, select the video links and copy them\./);
  assert.strictEqual(r.pages.styFill.parts['[data-sty="fgo"]'].textContent, 'Add videos'); assert.strictEqual(r.pages.styFill.parts['[data-sty="fgo"]'].disabled, true, 'nothing to add yet');
  no.tap({ 'data-sty': 'fillAny' }); assert.strictEqual(no.pages.styFill.title, 'Add videos'); assert.match(no.pages.styFill.html, /Each video is filed under the creator it comes from\./);
});

test('a PROFILE link: said plainly that a channel cannot be listed, the @name is kept, in English, German and Spanish', async () => {
  for (const [lang, a, btn] of [['en', 'A whole channel cannot be listed by the app yet. The videos you paste are filed under @tomo.fixture.', 'Add videos'], ['de', 'Einen ganzen Kanal kann die App noch nicht auflisten. Die Videos, die du einfügst, werden unter @tomo.fixture abgelegt.', 'Videos hinzufügen'], ['es', 'La app aún no puede listar un canal entero. Los vídeos que pegues se guardan con @tomo.fixture.', 'Añadir vídeos']]) {
    const r = load({ lang, sel: TOMO }); await flush(); r.SY.fillPage(r.SY.groups().c.filter((x) => x.handle === '@tomo.fixture')[0]);
    r.els.styLinks.value = 'https://www.tiktok.com/@tomo.fixture'; r.SY._fill(r.els.styLinks.value); r.SY.fillStart();
    assert.ok(r.pages.styFill.parts['.sty-ffound'].innerHTML.includes('<p class="note sty-prof" role="status">' + a + '</p>'), lang);
    assert.strictEqual(r.pages.styFill.parts['[data-sty="fgo"]'].textContent, btn); assert.strictEqual(r.pages.styFill.parts['[data-sty="fgo"]'].disabled, true);
    assert.deepStrictEqual(r.words(), [], 'a profile link alone asks the server nothing'); assert.strictEqual(r.SY.fillJobs().length, 0);
  }
  const r = load(); await flush(); r.SY.fillPage(null);
  r.els.styLinks.value = 'https://www.tiktok.com/@nika.fixture\nhttps://vm.tiktok.com/ZMfix1/'; r.SY._fill(r.els.styLinks.value); r.SY.fillStart(); await flush();
  assert.strictEqual(r.SY.fillJobs()[0].key, 'h:@nika.fixture'); assert.strictEqual(r.added[0].handle, '@nika.fixture', 'the video is filed under the creator of the pasted profile');
  assert.ok(!/profile|itemList|user\/detail/i.test(JSON.stringify(r.calls)), 'and still only the "words" of single videos are asked');
});

test('many links at once: counted before the tap, read one after the other in the background, each a normal card, saved ones skipped', async () => {
  const hold = []; const r = load({ sel: TOMO, ai: (b) => new Promise((ok) => hold.push(() => ok({ ok: true, handle: '@tomo.fixture', author: 'Tomo Fixture', onscreen: 'words of ' + b.link.slice(-3), views: 7, transcribed: true }))) }); await flush();
  r.SY.fillPage(r.SY.groups().c[0]);
  r.els.styLinks.value = ['hey ' + L(1), L(2) + '?x=1', L(2), 'https://www.tiktok.com/@tomo.fixture/video/1001 (saved)', L(3)].join('\n'); r.SY._fill(r.els.styLinks.value);
  assert.deepStrictEqual([r.SY._fill().found.fresh.length, r.SY._fill().found.dup], [3, 1]);
  r.tap({ 'data-sty': 'fpaste' }); await flush();   /* an empty clipboard changes nothing */
  r.tap({ 'data-sty': 'fgo' });
  assert.strictEqual(r.els.styLinks.value, '', 'the field is free again'); assert.match(r.pages.styFill.parts['.sty-ffound'].innerHTML, /You can do other things meanwhile\. The small bar at the top shows how far it is\./);
  await flush(); assert.deepStrictEqual(r.words(), [L(1)], 'one at a time');
  assert.strictEqual(r.SY.pillText(r.SY.fillJobs()[0]), '@tomo.fixture: 0 of 3'); assert.strictEqual(r.cls['sty-fill'], true, 'the Studio makes room for the small bar');
  assert.match(r.SY.jobHTML(r.SY.fillJobs()[0]), /<b class="sty-fjn">@tomo\.fixture<\/b><p class="ss-st sty-st" role="status"><span class="vw-spin" aria-hidden="true"><\/span><span>0 of 3 added<\/span><button type="button" class="pill" data-sty="fstop">Stop<\/button>/);
  r.pages.styFill.isConnected = false;   /* he leaves the page: it goes on */
  hold.shift()(); await flush();
  assert.deepStrictEqual(r.words(), [L(1), L(2) + '?x=1']); assert.strictEqual(r.SY.pillText(r.SY.fillJobs()[0]), '@tomo.fixture: 1 of 3');
  assert.strictEqual(JSON.parse(r.store['lowi.studio.style.fill.v1']).jobs[0].items[0].s, 1, 'kept at once: closing the app now loses nothing');
  hold.shift()(); await flush(); hold.shift()(); await flush();
  assert.deepStrictEqual(r.words(), [L(1), L(2) + '?x=1', L(3)], 'each link once; the one in the Swipe file was never asked');
  assert.deepStrictEqual(J(r.added.map((c) => [c.src, c.handle, c.onscreen, c.link])), [['share', '@tomo.fixture', 'words of 901', L(1)], ['share', '@tomo.fixture', 'words of x=1', L(2) + '?x=1'], ['share', '@tomo.fixture', 'words of 903', L(3)]]);
  assert.strictEqual(r.SY.groups().c[0].n, 6, 'they are that creator\'s videos now'); assert.strictEqual(r.SY.groups().c[0].words, 6);
  assert.strictEqual(r.SY.pillText(r.SY.fillJobs()[0]), '@tomo.fixture: 3 of 3 ✓');
  assert.match(r.SY.jobHTML(r.SY.fillJobs()[0]), /Done: 3 saved with their words\./); assert.ok(!/data-sty="f(stop|on)"/.test(r.SY.jobHTML(r.SY.fillJobs()[0])));
  assert.ok(!('lowi.studio.style.fill.run' in r.store), 'nobody holds the queue any more');
  r.tap({ 'data-sty': 'pill' }); assert.strictEqual(r.SY.fillJobs()[0].seen, 1, 'looked at: the bar goes'); r.SY.pump(); assert.strictEqual(r.cls['sty-fill'], false);
  assert.deepStrictEqual(r.words().length, 3, 'and nothing is read a second time');
});

test('it survives leaving and coming back: the queue is on the phone and goes on where it stopped', async () => {
  const a = load({ sel: TOMO, ai: () => new Promise(() => { }) }); await flush(); a.SY.fillPage(a.SY.groups().c[0]);
  a.els.styLinks.value = [L(1), L(2), L(3)].join(' '); a.SY._fill(a.els.styLinks.value); a.SY.fillStart(); await flush();
  assert.deepStrictEqual(a.words(), [L(1)]); a.wl.pagehide();   /* the Studio closes in the middle of the first video */
  assert.ok(!('lowi.studio.style.fill.run' in a.store));
  const b = load({ sel: TOMO, store: a.store }); await flush();
  assert.strictEqual(b.SY.fillJobs()[0].items.length, 3); b.SY.pump(); await flush();
  assert.deepStrictEqual(b.words(), [L(1), L(2), L(3)], 'the one that was cut off is read, then the rest'); assert.strictEqual(b.added.length, 3);
  const other = load({ sel: TOMO, store: Object.assign({}, a.store, { 'lowi.studio.style.fill.run': JSON.stringify({ id: 'another-studio', t: Date.now() }) }) }); await flush(); other.SY.pump(); await flush();
  assert.deepStrictEqual(other.words(), [], 'while another open Studio reads the queue this one waits: no video twice');
});

test('the day\'s limit: it stops, says how many are left for tomorrow, and goes on by itself then', async () => {
  let n = 0; const r = load({ sel: TOMO, ai: (b) => (++n > 2 ? Promise.reject(Object.assign(new Error('limit'), { status: 429 })) : Promise.resolve({ ok: true, handle: '@tomo.fixture', onscreen: 'w' + n, transcribed: true })) }); await flush();
  r.SY.fillPage(r.SY.groups().c[0]); r.els.styLinks.value = [1, 2, 3, 4, 5].map(L).join('\n'); r.SY._fill(r.els.styLinks.value); r.SY.fillStart(); await flush();
  const job = r.SY.fillJobs()[0];
  assert.strictEqual(r.words().length, 3, 'the third call met the limit; no fourth'); assert.strictEqual(r.added.length, 2);
  assert.strictEqual(job.why, 'limit'); assert.ok(job.wait > Date.now() && job.wait - Date.now() <= 864e5 + 3e5);
  assert.strictEqual(r.SY.pillText(job), '@tomo.fixture: 2 of 5 · tomorrow');
  assert.match(r.SY.jobHTML(job), /That is enough for today\. Left: 3\. It goes on by itself tomorrow when the Studio is open\./); assert.match(r.SY.jobHTML(job), /data-sty="fon">Go on</); assert.match(r.SY.jobHTML(job), /data-sty="fdrop">Drop the rest</);
  r.SY.pump(); await flush(); assert.strictEqual(r.words().length, 3, 'nothing is asked while it waits');
  const st = JSON.parse(r.store['lowi.studio.style.fill.v1']); st.jobs[0].wait = Date.now() - 1; n = -10;   /* the next day */
  const next = load({ sel: TOMO, sw: r.sw, store: Object.assign({}, r.store, { 'lowi.studio.style.fill.v1': JSON.stringify(st) }), ai: (b) => Promise.resolve({ ok: true, handle: '@tomo.fixture', onscreen: 'next day ' + b.link.slice(-1), transcribed: true }) }); await flush();
  next.SY.pump(); await flush();
  assert.deepStrictEqual(next.words(), [3, 4, 5].map(L), 'only what was left'); assert.strictEqual(next.SY.pillText(next.SY.fillJobs()[0]), '@tomo.fixture: 5 of 5 ✓');
  const de = load({ lang: 'de' }); assert.match(de.SY._T.jLimit[1], /Für heute ist genug\. Übrig: \{n\}\. Morgen geht es von selbst weiter/); assert.strictEqual(de.SY._T.pillTom[1], 'morgen'); assert.strictEqual(de.SY._T.pill[1], '{h}: {i} von {n}');
});

test('a video that cannot be read is given up without a second try, the rest goes on; Stop, Go on and Drop the rest work', async () => {
  const r = load({ sel: TOMO, ai: (b) => (/902$/.test(b.link) ? Promise.reject(Object.assign(new Error('ai_failed'), { status: 502 })) : Promise.resolve({ ok: true, handle: '@tomo.fixture', onscreen: 'w', transcribed: true })) }); await flush();
  r.SY.fillPage(r.SY.groups().c[0]); r.els.styLinks.value = [1, 2, 3].map(L).join('\n'); r.SY._fill(r.els.styLinks.value); r.SY.fillStart(); await flush();
  assert.deepStrictEqual(r.words(), [1, 2, 3].map(L), 'the failing one once (STUDIO.ai has retried it already)'); assert.match(r.SY.jobHTML(r.SY.fillJobs()[0]), /Done: 2 saved with their words\. Could not be read: 1\./);
  const hold = []; const s = load({ sel: TOMO, ai: () => new Promise((ok) => hold.push(() => ok({ ok: true, onscreen: 'w', transcribed: true }))) }); await flush();
  s.SY.fillPage(s.SY.groups().c[0]); s.els.styLinks.value = [1, 2, 3, 4].map(L).join('\n'); s.SY._fill(s.els.styLinks.value); s.SY.fillStart(); await flush();
  s.tap({ 'data-sty': 'fstop' }, 'h:@tomo.fixture'); hold.shift()(); await flush();
  assert.strictEqual(s.words().length, 1, 'Stop: the video being read is finished and kept, no next one'); assert.strictEqual(s.added.length, 1);
  assert.strictEqual(s.SY.pillText(s.SY.fillJobs()[0]), '@tomo.fixture: 1 of 4 · paused'); assert.match(s.SY.jobHTML(s.SY.fillJobs()[0]), /Paused\. Left: 3\./);
  s.tap({ 'data-sty': 'fon' }, 'h:@tomo.fixture'); await flush(); assert.strictEqual(s.words().length, 2, 'Go on');
  s.tap({ 'data-sty': 'fstop' }, 'h:@tomo.fixture'); hold.shift()(); await flush(); s.tap({ 'data-sty': 'fdrop' }, 'h:@tomo.fixture');
  assert.deepStrictEqual(J(s.SY.fillJobs()[0].items.map((i) => i.s)), [1, 1], 'Drop the rest: what was saved stays, nothing waits'); s.SY.pump(); await flush(); assert.strictEqual(s.words().length, 2);
});

test('no connection, the member gate and a save that fails never burn the queue', async () => {
  const off = load({ sel: TOMO, ai: () => Promise.reject(new TypeError('Failed to fetch')) }); await flush();
  off.SY.fillPage(off.SY.groups().c[0]); off.els.styLinks.value = L(1) + ' ' + L(2); off.SY._fill(off.els.styLinks.value); off.SY.fillStart(); await flush();
  assert.strictEqual(off.words().length, 1); assert.deepStrictEqual(J(off.SY.fillJobs()[0].items.map((i) => i.s)), [0, 0], 'still to do'); assert.strictEqual(off.SY.fillJobs()[0].why, 'net');
  assert.match(off.SY.jobHTML(off.SY.fillJobs()[0]), /No connection\. It tries again by itself\./);
  off.wl.online(); await flush(); assert.strictEqual(off.words().length, 2, 'back online: it tries again at once');
  const gate = load({ sel: TOMO, ai: () => Promise.reject(Object.assign(new Error('members_only'), { status: 403 })) }); await flush();
  gate.SY.fillPage(gate.SY.groups().c[0]); gate.els.styLinks.value = L(1) + ' ' + L(2); gate.SY._fill(gate.els.styLinks.value); gate.SY.fillStart(); await flush();
  assert.strictEqual(gate.words().length, 1); assert.match(gate.SY.jobHTML(gate.SY.fillJobs()[0]), /Become a member to go on\. Left: 2\./);
  const sheet = []; const shut = load({ sel: TOMO, member: { ok: () => false, sheet: (k) => sheet.push(k) } }); await flush();
  shut.SY.fillPage(shut.SY.groups().c[0]); shut.els.styLinks.value = L(1); shut.SY._fill(shut.els.styLinks.value); shut.SY.fillStart();
  assert.deepStrictEqual(sheet, ['ai'], 'not a member: the member page, nothing queued'); assert.strictEqual(shut.SY.fillJobs().length, 0);
  const sv = load({ sel: TOMO, saveFails: true }); await flush();
  sv.SY.fillPage(sv.SY.groups().c[0]); sv.els.styLinks.value = L(1) + ' ' + L(2); sv.SY._fill(sv.els.styLinks.value); sv.SY.fillStart(); await flush();
  assert.strictEqual(sv.words().length, 1, 'when the card cannot be saved no further video is read'); assert.match(sv.SY.jobHTML(sv.SY.fillJobs()[0]), /The videos could not be saved\. Left: 2\./);
});

test('the small bar: never over the camera, short in a page\'s title bar, a place to tap of 44, and the Studio keeps the record button free', () => {
  assert.match(UI, /#styPill\[hidden\],html\.st-camone #styPill\{display:none\}/);
  assert.match(UI, /#styPill\{position:fixed;[^}]*height:26px;/); assert.match(UI, /#styPill::after\{content:"";position:absolute;inset:-9px -8px\}/, '26 + 9 + 9 = 44');
  assert.match(UI, /if \(top\.id === 'pg-styFill' \|\| !top\.classList\.contains\('st-page'\)\) hide = true;/, 'not on its own page, not over a video or another surface');
  assert.match(UI, /#styPill\.is-pg \.sty-pc\{display:inline\}#styPill\.is-pg\{left:auto;right:14px;transform:none/);
  assert.match(UI, /html\.sty-fill\.st-hub:not\(\.st-paged\) \.st-top\{margin-bottom:40px\}/, 'its own room under the top bar');
  assert.match(UI, /el\.setAttribute\('aria-label', t\('pillA'\) \+ ': ' \+ txt\);/);
  assert.match(UI, /if \(fst\(\)\.jobs\.length\) setTimeout\(pump, 1200\); else paintFill\(\);/, 'opening the Studio goes on with what is queued');
  assert.match(UI, /D\.addEventListener\('visibilitychange', function \(\) \{ if \(!D\.hidden\) pump\(\); \}\);/);
});

test('every new word exists in English, German and Spanish, without a dash as a separator', () => {
  const T = load().SY._T;
  for (const k of ['few1', 'fewN', 'few0', 'fewP', 'near', 'nearS', 'voiceH', 'from1', 'fromNear', 'add', 'fT', 'fH0', 'fS', 'fL', 'fPaste', 'fFound', 'fFound1', 'fHave', 'fMax', 'fNone', 'fGo', 'fGo1', 'fGo0', 'fBg', 'fProf', 'fHow', 'fOwn', 'pill', 'pillTom', 'pillPause', 'pillA', 'jRun', 'jLimit', 'jNet', 'jPause', 'jGate', 'jSave', 'jDone', 'jDup', 'jFail', 'goOn', 'drop', 'meta1v']) {
    assert.ok(Array.isArray(T[k]) && T[k].length === 3, k); T[k].forEach((s) => { assert.ok(s && typeof s === 'string', k); assert.ok(!/[—–]| - /.test(s), k + ': ' + s); });
    if (!/^(fPaste|pill|jRun)$/.test(k)) assert.strictEqual(new Set(T[k]).size, 3, k + ' is translated');
  }
  assert.match(T.fHow[1], /in TikTok das Profil öffnen, ein Video gedrückt halten, dann Link kopieren\. Am Computer die Videolinks markieren und kopieren\./);
  assert.match(T.fHow[2], /en TikTok abre el perfil, mantén pulsado un vídeo y toca Copiar enlace/);
});

test('the documents say what was decided, in his words, and what was not built', () => {
  const d = R('DECISIONS.md');
  assert.match(d, /## 16 Dec 2026: Write like, after the first live try/); assert.match(d, /some of the text didn't even make sense/); assert.match(d, /I can see like the loading thingy and how many/);
  assert.match(d, /Not built, on purpose: listing a channel from a profile link\./);
  assert.match(R('DATA_CONTRACTS.md'), /lowi\.studio\.style\.fill\.v1/); assert.match(R('DATA_CONTRACTS.md'), /near\?: \[up to 10 texts/);
  assert.match(R('SCREEN_MAP.md'), /Write like, second round \(16 Dec 2026, style-2\)/); assert.match(R('SCREEN_MAP.md'), /`#styPill`/);
});
