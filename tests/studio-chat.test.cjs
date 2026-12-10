// 10 Dec 2026 (Emmanuel: "Why ... do we have a remote? We can just have the chat box be the interface, and you can just talk to the
// chatbot normally, and it makes sense of everything ... take B-roll 1 or B-roll 2 ... I think it's over 60 seconds. Turn it into 6
// seconds if you can, and give me something, and add something from the playlist ... I just saw this on my For You page. I've pasted the
// text below. Remix it ... If they're speaking in English, then we keep it there ... that remote should maybe be below the speaking
// bubble, because I want to more just be able to speak with my chatbots as I still see all the videos ... The interfaces need to look
// the same. The only difference is one is B-roll and one is spoken videos.").
// Studio > Clip and Studio > Spoken: one chat dock on top of both (studio/chat.js), the remote under it, the videos under that.
/* changed 10 Dec 2026 (owner message 13: one Studio screen, see DECISIONS.md "10 Dec 2026: the Studio is one screen"): "one interface ... no
   manual AI settings, no separate AI chat box". studio/chat.js and its regex parser are deleted (replace, never stack). What the chat
   promised now lives in ONE field and ONE gold button at the bottom of the Studio (studio/home.js dock): the button reads the field
   (studio/live-core.js intentOf: Write, Remix a pasted text, or Ask your Knowledge) and says on itself what it will do (goLabel);
   seconds, B-roll and Talking are tiles and tabs on the screen, not sentences. This file is rewritten in place (SPEC §5.13): intentOf in
   English, German and Spanish, the button titles, the Ask flow (run for real against a pretend server, tests/lib-studio-live.cjs), and
   what the phone sends (poolOf, payloadOf: ♥ only in liked, saved texts never, avoid at most 60). */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const C = require('../studio/live-core.js');
const { harness, js } = require('./lib-studio-live.cjs');
const HOME = R('studio/home.js'), LIVE = R('studio/live.js'), PAGE = R('studio/index.html'), CORE = R('studio/live-core.js');
const I = s => C.intentOf(s);
const plain = x => JSON.parse(JSON.stringify(x));

/* ---------- intentOf: what the one field means ---------- */
test('an empty field means Write (also spaces and line breaks only)', () => {
  assert.strictEqual(I(''), 'write'); assert.strictEqual(I('   '), 'write'); assert.strictEqual(I('\n\n'), 'write'); assert.strictEqual(I(null), 'write'); assert.strictEqual(I(undefined), 'write');
});
test('English questions ending with "?" are asked', () => {
  for (const q of ['why do short hooks work?', 'is sugar bad for me?', 'about mornings?', 'the best time to post?']) assert.strictEqual(I(q), 'ask', q);
});
test('English questions without "?" are asked when they start with a question word', () => {
  for (const q of ['what makes a good hook', 'How long should a text be', 'which video did best', 'when should I post', 'are carbs bad', 'does walking help', 'who is my audience']) assert.strictEqual(I(q), 'ask', q);
});
test('a word that only starts like a question word is not a question', () => {
  for (const q of ['whatever you want', 'island mornings', 'canned soup ideas', 'whoever eats breakfast']) assert.strictEqual(I(q), 'write', q);
});
test('English write verbs are a wish, never a question, even with "?"', () => {
  for (const q of ['write 6 hooks about breakfast', 'make it funnier', 'give me something new', 'can you write about breakfast?', 'could you make them shorter?']) assert.strictEqual(I(q), 'write', q);
});
test('a short English wish without a verb is a wish', () => {
  for (const q of ['something about mornings', 'breakfast', 'funny, short, about sugar', 'tell me about mornings']) assert.strictEqual(I(q), 'write', q);
});
test('an English paste on two lines is remixed (8 words or more)', () => {
  assert.strictEqual(I('nobody tells you this about breakfast\nstart with the egg and see'), 'remix');
  assert.strictEqual(I('two short\nlines'), 'write', 'too short to be a paste');
});
test('an English paste on one line is remixed from 14 words, without "?" and not starting with a write verb', () => {
  assert.strictEqual(I('I stopped eating sugar for three months and nobody told me the cravings would just disappear like that'), 'remix');
  assert.strictEqual(I('write me a text about how I stopped eating sugar and lost weight in three months without counting'), 'write', 'a long wish');
  assert.strictEqual(I('I stopped eating sugar for three months and did anybody tell you the cravings would disappear?'), 'ask', 'a long question');
});
test('a question of more than 40 words is not a quick question', () => {
  assert.strictEqual(I(Array(45).fill('word').join(' ') + '?'), 'write');
  assert.strictEqual(I('why ' + Array(39).fill('word').join(' ') + '?'), 'ask', '40 words still count');
});
test('German questions are asked: with "?" or a question word', () => {
  for (const q of ['Warum funktionieren kurze Hooks?', 'wie lang soll ein Text sein', 'Welche Videos liefen am besten', 'Wann poste ich am besten', 'Ist Zucker schlecht', 'Gibt es gute Hooks über Frühstück', 'Kann ich jeden Tag posten']) assert.strictEqual(I(q), 'ask', q);
});
test('German write verbs are a wish: schreib, mach, gib', () => {
  for (const q of ['schreib 6 Texte über Frühstück', 'Schreibe etwas Lustiges', 'mach es lustiger', 'gib mir etwas Neues', 'Kannst du mir Texte über Zucker schreiben?']) assert.strictEqual(I(q), 'write', q);
});
test('a German paste is remixed', () => {
  assert.strictEqual(I('Ich habe drei Monate keinen Zucker gegessen und niemand hat mir gesagt dass das Verlangen einfach verschwindet'), 'remix');
  assert.strictEqual(I('Zwei Zeilen hier\nund noch mehr Worte dazu bitte'), 'remix');
  assert.strictEqual(I('Erzähl mir was über Frühstück'), 'write', 'a short German wish');
});
test('Spanish questions are asked: with ¿ or ?, or a question word (accents too)', () => {
  for (const q of ['¿Por qué funcionan los ganchos cortos?', 'Qué es un gancho', 'qué es un gancho', 'por qué funciona esto', 'cómo publico más', 'cuál fue el mejor vídeo', 'cuándo publico', 'dónde encuentro ideas', '¿Es malo el azúcar?']) assert.strictEqual(I(q), 'ask', q);
});
test('Spanish write verbs are a wish: escribe, haz, dame, crea', () => {
  for (const q of ['escribe 6 textos sobre el desayuno', 'haz algo divertido', 'dame algo nuevo', 'crea algo corto', '¿puedes escribir sobre el azúcar?']) assert.strictEqual(I(q), 'write', q);
});
test('a Spanish paste is remixed', () => {
  assert.strictEqual(I('Dejé el azúcar tres meses y nadie me dijo que los antojos simplemente desaparecen así sin más'), 'remix');
  assert.strictEqual(I('algo sobre el desayuno'), 'write');
});
test('words are counted on spaces and line breaks', () => {
  assert.strictEqual(C.wordsOf('one two\nthree   four'), 4); assert.strictEqual(C.wordsOf(''), 0); assert.strictEqual(C.wordsOf('  x  '), 1);
});

/* ---------- the gold button says what it will do ---------- */
const G = (intent, ctx, L) => C.goLabel(intent, ctx, L || 'en');
test('no B-roll yet: the button adds one (EN / DE / ES)', () => {
  assert.deepStrictEqual(plain(G('write', { noRoll: true })), { title: 'Add a B-roll video', sub: 'It writes a text on every part', glyph: '＋' });
  assert.strictEqual(G('write', { noRoll: true }, 'de').title, 'B-Roll-Video hinzufügen'); assert.strictEqual(G('ask', { noRoll: true }, 'es').title, 'Añadir un vídeo B-roll');
});
test('while it writes: Stop, and how many are ready', () => {
  const g = G('write', { running: true, n: 9, ready: 4, secs: 21 });
  assert.strictEqual(g.title, 'Stop'); assert.strictEqual(g.glyph, '■'); assert.strictEqual(g.sub, '4 of 9 ready · 21\u00a0s');
  assert.strictEqual(G('write', { running: true, n: 9, ready: 4, secs: 21 }, 'de').sub, '4 von 9 fertig · 21\u00a0s');
});
test('a question: Ask your Knowledge, answers with sources', () => {
  assert.deepStrictEqual(plain(G('ask', { n: 6 })), { title: 'Ask your Knowledge', sub: 'Answers with sources', glyph: '?' });
  assert.strictEqual(G('ask', {}, 'es').title, 'Pregunta a tu Conocimiento');
});
test('a paste: Remix into n texts, same structure, your niche', () => {
  assert.deepStrictEqual(plain(G('remix', { n: 7 })), { title: 'Remix into 7 texts', sub: 'Same structure, your niche', glyph: '↻' });
  assert.strictEqual(G('remix', { n: 1 }).title, 'Remix into 1 text', 'one is one text');
});
test('B-roll: Write n texts, from your Swipe file, in the texts\' language', () => {
  assert.deepStrictEqual(plain(G('write', { n: 6, kind: 'broll', textLang: 'de' })), { title: 'Write 6 texts', sub: 'From your Swipe file · in German', glyph: '✦' });
  assert.strictEqual(G('write', { n: 6, textLang: 'es' }, 'de').sub, 'Aus deiner Swipe-Datei · auf Spanisch');
  assert.strictEqual(G('write', { n: 1 }, 'es').title, 'Escribir 1 texto');
});
test('Talking: Write n texts to say, read the first line then talk', () => {
  assert.deepStrictEqual(plain(G('write', { n: 3, kind: 'spoken' })), { title: 'Write 3 texts to say', sub: 'Read the first line, then talk', glyph: '✦' });
  assert.strictEqual(G('write', { n: 9, kind: 'spoken' }, 'de').title, '9 Texte zum Sprechen schreiben');
});
test('every button word exists in English, German and Spanish', () => {
  for (const k of ['goAdd', 'subAdd', 'stop', 'subRun', 'goA', 'subA', 'goR', 'goR1', 'subR', 'goS', 'goS1', 'subS', 'goW', 'goW1', 'subW', 'en', 'de', 'es', 'askAbout', 'sources']) {
    const r = C.WORDS[k]; assert.ok(r && r.length === 3 && r.every(Boolean), k);
  }
});
test('the dock: one field and one gold button; the button is redrawn from the field as you type', () => {
  assert.strictEqual((HOME.match(/id="stAsk"/g) || []).length, 1); assert.strictEqual((HOME.match(/class="st-go"/g) || []).length, 1);
  assert.match(HOME, /var g = C\.goLabel\(intent, \{n: st\.running \? rn : n, noRoll: noRoll && !st\.running, running: st\.running/);
  assert.match(HOME, /b\.setAttribute\('aria-label', g\.title \+ '\. ' \+ g\.sub\);/, 'a screen reader hears what the button does');
  /* changed 10 Dec 2026 (review of owner message 13): on a phone (coarse pointer) the keyboard key is a plain new line, never Go */
  assert.match(HOME, /maxlength="2000" enterkeyhint="' \+ \(COARSE \? 'enter' : 'go'\) \+ '"/);
});
test('typing: Enter sends, Shift+Enter is a new line; the field keeps its text after a run', () => {
  /* changed 10 Dec 2026 (review of owner message 13): Enter only starts a Write, it never stops a running one (go() on a running Write is
     Stop), and on a phone it is a new line: the gold button sends */
  assert.match(HOME, /if \(e\.key === 'Enter' && !e\.shiftKey && !e\.isComposing && !COARSE\) \{ e\.preventDefault\(\); if \(!LV\.running\(\)\) go\(\); \}/);
  assert.doesNotMatch(HOME.slice(HOME.indexOf('  function go()'), HOME.indexOf('  function write(o)')), /\.value = ''/, 'not emptied by a run');
});
test('speaking: the microphone only when the phone can listen; the words land in the field and are only sent when you tap', () => {
  assert.match(HOME, /var mic = !!\(W\.SpeechRecognition \|\| W\.webkitSpeechRecognition\);/);
  assert.match(HOME, /f\.value = \(f\.value \? f\.value\.replace\(\/\\s\+\$\/, ''\) \+ ' ' : ''\) \+ s\.trim\(\); grow\(\); paintGo\(\);/);
  assert.doesNotMatch(HOME.slice(HOME.indexOf('  function micTap()'), HOME.indexOf('  function gateOk()')), /go\(\)|write\(/, 'never sends on its own');
});
test('the button: a wish goes out as ask, a paste as paste, a question to your Knowledge', () => {
  assert.match(HOME, /if \(intent === 'ask'\) \{ LV\.ask\(txt\); afterStart\(\); return; \}/);
  assert.match(HOME, /write\(\{ask: intent === 'write' \? txt : '', paste: intent === 'remix' \? txt : ''\}\);/);
  assert.match(HOME, /if \(LV\.running\(\)\) \{ LV\.stop\(\); return; \}/, 'the same button stops');
});

/* ---------- the Ask flow, run for real ---------- */
const askServer = (ans, status) => (b, url) => js(ans, status || 200);
test('Ask: the question goes to your Knowledge (knowledge, action ask, the app language), nothing else is sent', async () => {
  const h = harness({ L: 'de', server: askServer({ ok: true, answer: 'Weil [1].', cites: [{ n: 1, title: 'Doc' }] }) });
  assert.strictEqual(h.LV.ask('Warum funktionieren kurze Hooks?'), true);
  await h.wait(() => h.calls.length);
  assert.match(h.calls[0].url, /\/functions\/v1\/knowledge$/); assert.deepStrictEqual(h.calls[0].body, { action: 'ask', q: 'Warum funktionieren kurze Hooks?', lang: 'de' });
});
test('Ask: while it reads, one row says so; then the answer with its numbered sources', async () => {
  const h = harness({ server: askServer({ ok: true, answer: 'Short hooks stop the scroll [1].\nThey promise one thing [2].', cites: [{ n: 1, title: 'Hooks.pdf' }, { n: 2, title: 'Notes' }] }) });
  h.LV.ask('why do short hooks work?');
  const st0 = h.LV.state(); assert.strictEqual(st0.running, true); assert.strictEqual(st0.vm.steps[0].id, 'misty'); assert.strictEqual(st0.vm.steps[0].title, 'Reading your Knowledge');
  await h.wait(() => !h.LV.running());
  const st = h.LV.state(); assert.strictEqual(st.vm.state, 'ok'); assert.strictEqual(st.answer.text, 'Short hooks stop the scroll [1].\nThey promise one thing [2].'); assert.strictEqual(st.answer.cites.length, 2);
});
test('Ask: a non-member goes to the Members page, and nothing is shown', async () => {
  const h = harness({ server: askServer({ error: 'members' }, 403) });
  h.LV.ask('why?'); await h.wait(() => h.gates.length);
  assert.strictEqual(h.gates.length, 1); assert.strictEqual(h.LV.state().vm, null); assert.strictEqual(h.LV.running(), false);
});
test('Ask: a failure says so in plain words', async () => {
  const h = harness({ server: askServer({ error: 'ai_failed' }, 502) });
  h.LV.ask('why?'); await h.wait(() => !h.LV.running());
  const st = h.LV.state(); assert.strictEqual(st.vm.state, 'fail'); assert.strictEqual(st.answer, null);
  assert.ok(st.vm.steps.some(s => s.id === 'error' && /Something went wrong/.test(s.title)));
});
test('Ask: "Write texts about this" puts the question in the field as a wish and writes', () => {
  assert.match(LIVE, /data-live="askw">' \+ esc\(C\.w\('askAbout', lang\(\)\)\)/);
  assert.match(LIVE, /if \(b && b\.dataset\.live === 'askw'\) \{ var q = ANS && ANS\.q; if \(q && HOOK\.askWrite\) HOOK\.askWrite\(q\); return; \}/);
  assert.match(HOME, /askWrite: function \(q\) \{ var f = fieldEl\(\); if \(f\) \{ f\.value = q; grow\(\); \} write\(\{ask: q\}\); \}/);
  assert.strictEqual(C.w('askAbout', 'en'), 'Write texts about this');
});
test('Ask: no second ask while a run is going', async () => {
  const h = harness({ server: askServer({ ok: true, answer: 'x' }) });
  assert.strictEqual(h.LV.ask('one?'), true); assert.strictEqual(h.LV.ask('two?'), false);
  await h.wait(() => !h.LV.running()); assert.strictEqual(h.calls.length, 1);
});
test('the answer: escaped, line breaks kept, a [n] only for a listed source, as a small number after the punctuation', () => {
  assert.strictEqual(C.answerHTML('<b>hi</b> & "you"'), '&lt;b&gt;hi&lt;/b&gt; &amp; &quot;you&quot;');
  assert.strictEqual(C.answerHTML('a\nb'), 'a<br>b');
  assert.strictEqual(C.answerHTML('Short hooks work [1].', [{ n: 1 }]), 'Short hooks work.<sup class="st-n">1</sup>');
  assert.strictEqual(C.answerHTML('Two [1, 3] here', [{ n: 1 }, { n: 2 }]), 'Two<sup class="st-n">1</sup> here', 'an unknown number is dropped');
  assert.strictEqual(C.answerHTML('None [7].', []), 'None.');
});
test('the sources are chips; only https links open, in a new tab', () => {
  assert.match(LIVE, /u = c\.url && \/\^https:\\\/\\\/\/\.test\(c\.url\) \? c\.url : ''/);
  assert.match(LIVE, /target="_blank" rel="noopener noreferrer"/);
});

/* ---------- what the phone learns from: poolOf ---------- */
const SW = [
  { id: 'a', onscreen: 'text on screen a', views: 100 }, { id: 'b', hook: 'said hook b', transcript: 'b says', views: 900 },
  { id: 'c', onscreen: 'text on screen c', views: 5000 }, { id: 'd', onscreen: 'hidden one', views: 99999, hide: true },
  { id: 'e', onscreen: 'TEXT on screen a!', views: 50 }
];
test('the pool: your own best videos first (the last 10, newest first), marked as yours', () => {
  const own = Array.from({ length: 12 }, (_, i) => ({ id: 'm' + i, onscreen: 'mine ' + i, views: i }));
  const p = C.poolOf({ myViral: own }, [], 'broll');
  assert.strictEqual(p.length, 10); assert.strictEqual(p[0].id, 'm11'); assert.ok(p.every(e => e.own));
});
test('the pool: your Inspo pins next, marked as pinned', () => {
  const p = C.poolOf({ inspo: ['a'] }, SW, 'broll'); assert.strictEqual(p[0].id, 'a'); assert.ok(p[0].inspo);
});
test('the pool: then the Swipe file by real views, the matching format first (B-roll: text on screen)', () => {
  assert.deepStrictEqual(C.poolOf({}, SW, 'broll').map(e => e.id), ['c', 'a', 'b']);
});
test('the pool: Talking puts what was said first', () => {
  assert.deepStrictEqual(C.poolOf({}, SW, 'spoken').map(e => e.id), ['b', 'c', 'a']);
});
test('the pool: hidden videos are left out, and the same words under another id come once', () => {
  const ids = C.poolOf({}, SW, 'broll').map(e => e.id); assert.ok(!ids.includes('d')); assert.ok(!ids.includes('e'));
});
test('the pool: at most 60, and nothing from nothing', () => {
  const big = Array.from({ length: 90 }, (_, i) => ({ id: 'v' + i, onscreen: 'screen ' + i, views: i }));
  assert.strictEqual(C.poolOf({}, big, 'broll').length, 60); assert.deepStrictEqual(C.poolOf(null, null, 'broll'), []); assert.deepStrictEqual(C.poolOf({}, 'x', 'spoken'), []);
});
test('an example is cut to size: who, views, playlists, text on screen, hook, what was said, strategy, why', () => {
  const e = C.exOf({ id: 'x', creator: '@c', views: '12', pl: ['p1', 'p2', 'p3', 'p4', 'p5', 'p6'], onscreen: 's'.repeat(900), hook: 'h'.repeat(400), transcript: 't'.repeat(900), strategy: Array(9).fill('s'), why: 'w' });
  assert.strictEqual(e.who, '@c'); assert.strictEqual(e.views, 12); assert.strictEqual(e.pl.length, 5); assert.strictEqual(e.fmt, 'text');
  assert.strictEqual(e.screen.length, 600); assert.strictEqual(e.hook.length, 300); assert.strictEqual(e.transcript.length, 800); assert.strictEqual(e.strategy.length, 6);
  assert.strictEqual(C.exOf({ hook: 'only said' }).fmt, 'talk');
});

/* ---------- what the phone sends: payloadOf ---------- */
const ACC = { id: 'a1', name: 'Name', handle: '@h', bio: 'bio', about: 'about me', angles: ['x'], followers: 10, liked: ['one ♥', { t: 'two ♥' }, null], wins: ['a saved text'], vmSeen: ['replaced'] };
test('♥ only in liked: strings and {t} both, at most 20', () => {
  assert.deepStrictEqual(C.payloadOf({ account: ACC }).liked, ['one ♥', 'two ♥']);
  assert.strictEqual(C.payloadOf({ account: { liked: Array.from({ length: 30 }, (_, i) => 'l' + i) } }).liked.length, 20);
});
test('saved texts are never sent: not as taste, not as avoid, not anywhere', () => {
  const p = C.payloadOf({ kind: 'broll', account: ACC, avoid: ACC.vmSeen, targets: [{ id: 'r:0', sec: 7, text: '' }] });
  assert.doesNotMatch(JSON.stringify(p), /a saved text/); assert.ok(!('wins' in p.account));
});
test('avoid: at most 60, near-doubles once, empty ones dropped, each at most 300 characters', () => {
  const many = [''].concat(Array.from({ length: 80 }, (_, i) => 'old ' + i), ['OLD 1!', 'x'.repeat(400)]);
  const p = C.payloadOf({ kind: 'spoken', avoid: many });
  assert.strictEqual(p.avoid.length, 60); assert.strictEqual(p.avoid[0], 'old 0'); assert.strictEqual(p.avoid.filter(s => /^old 1$/i.test(s)).length, 1);
  assert.ok(C.payloadOf({ avoid: ['x'.repeat(400)] }).avoid[0].length === 300);
});
test('avoid on B-roll: the texts on the parts first, then the replaced ones', () => {
  const p = C.payloadOf({ kind: 'broll', targets: [{ id: 'r:0', text: 'on part one' }, { id: 'r:1', text: '' }], avoid: ['replaced'] });
  assert.deepStrictEqual(p.avoid, ['on part one', 'replaced']);
});
test('B-roll: at most 12 parts a run, seconds 7 when unknown, each text at most 600', () => {
  const p = C.payloadOf({ kind: 'broll', targets: Array.from({ length: 15 }, (_, i) => ({ id: 'r:' + i, text: i ? '' : 'y'.repeat(700) })) });
  assert.strictEqual(p.targets.length, 12); assert.strictEqual(p.targets[0].sec, 7); assert.strictEqual(p.targets[0].text.length, 600); assert.ok(!('n' in p));
});
test('Talking: 1 to 12 texts, 6 when not said', () => {
  assert.strictEqual(C.payloadOf({ kind: 'spoken' }).n, 6); assert.strictEqual(C.payloadOf({ kind: 'spoken', n: 0 }).n, 6); assert.strictEqual(C.payloadOf({ kind: 'spoken', n: 99 }).n, 12); assert.strictEqual(C.payloadOf({ kind: 'spoken', n: -3 }).n, 1);
});
test('the request: write, version 1, streamed unless the phone cannot, a run id, the languages only en, de or es', () => {
  const p = C.payloadOf({ kind: 'x', lang: 'fr', ui: 'de', run: 'r1' });
  assert.strictEqual(p.action, 'write'); assert.strictEqual(p.v, 1); assert.strictEqual(p.stream, true); assert.strictEqual(p.run, 'r1'); assert.strictEqual(p.kind, 'broll'); assert.strictEqual(p.lang, 'en'); assert.strictEqual(p.ui, 'de');
  assert.strictEqual(C.payloadOf({ stream: false }).stream, false);
  assert.match(C.payloadOf({}).run, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
});
test('a wish and a paste ride along, cut to size; the account is cut to size', () => {
  const p = C.payloadOf({ ask: 'w'.repeat(600), paste: 'p'.repeat(1500), account: { about: 'a'.repeat(5000), angles: Array(25).fill('x'), bio: 'b'.repeat(500) } });
  assert.strictEqual(p.ask.length, 500); assert.strictEqual(p.paste.length, 1200); assert.strictEqual(p.account.about.length, 4000); assert.strictEqual(p.account.angles.length, 20); assert.strictEqual(p.account.bio.length, 400);
  assert.ok(!('ask' in C.payloadOf({})) && !('paste' in C.payloadOf({})), 'nothing empty is sent');
});
test('the pool sent is at most 60', () => {
  assert.strictEqual(C.payloadOf({ pool: Array(80).fill({}) }).pool.length, 60);
});

/* ---------- the chat is gone, not hidden ---------- */
test('chat.js, its CSS and its words are gone; nothing loads them; no "AI chat" anywhere in the Studio', () => {
  for (const f of ['studio/chat.js', 'studio/kn-chat.css', 'scripts/kn-chat-css.js']) assert.ok(!fs.existsSync(path.join(__dirname, '..', f)), f);
  assert.doesNotMatch(PAGE, /chat\.js|kn-chat\.css|StudioChat/);
  for (const f of fs.readdirSync(path.join(__dirname, '..', 'studio')).filter(f => /\.(js|html|css)$/.test(f))) assert.doesNotMatch(R('studio/' + f).replace(/\/\*[\s\S]*?\*\//g, ''), /AI chat|KI-Chat|chat de IA|StudioChat/, f);   /* comments may tell its history */
});
test('accented question words are matched as whole words (changed 10 Dec 2026: "qué" was missed by \\b)', () => {
  assert.match(CORE, /d\[oó\]nde\)\(\?!\[\\p\{L\}\\p\{N\}\]\)\/iu;/);
  assert.strictEqual(I('Queso rico para el desayuno'), 'write'); assert.strictEqual(I('quiénes'), 'write');
});
