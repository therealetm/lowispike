'use strict';
/* 10 Dec 2026 (review of owner message 13, see DECISIONS.md "10 Dec 2026: review fixes for the one-screen Studio"): the confirmed
   findings of the review, each pinned by what the owner would see. No network: the phone's code runs in a pretend page. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const R = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const C = require('../studio/live-core.js'), LH = require('./lib-studio-live.cjs');
const HOME = R('studio/home.js'), LIVE = R('studio/live.js'), IX = R('studio/index.html'), PG = R('studio/pages.js');

test('the one field: a pasted viral text is remixed, a topic wish is written, only a real question asks the Knowledge', () => {
  const cases = [
    ['what i eat in a day as a type 2 diabetic\nwho lost 30 kilos without a gym', 'remix'],
    ['how i lost 20 kilos\nwithout giving up bread', 'remix'],
    ['is it normal to feel guilty for resting\nor did hustle culture get all of us?', 'remix'],
    ['how do I tell someone their conversational style makes me tired', 'remix'],
    ['when every competitor sells the same product it just proves the demand is real', 'remix'],
    ['is it just me or does every diet start on monday', 'remix'],
    ['Wie ich 57 kg verloren habe ohne zu hungern', 'remix'],
    ['Es increíble cómo cambia tu cuerpo cuando caminas después de comer', 'remix'],
    ['my social battery is at 2% and it is only tuesday', 'remix'],
    ['POV: you finally stopped eating in your car', 'remix'],
    ['texts about eating out with friends when everyone orders pizza and you feel left out at the table', 'write'],
    ['like @made_up_food about family dinners and grocery shopping on a budget for a family of four', 'write'],
    ['morning routines', 'write'], ['', 'write'],
    ['what hooks work for my niche?', 'ask'], ['why do my videos flop?', 'ask'], ['¿qué ganchos funcionan en mi nicho?', 'ask']
  ];
  for (const [s, want] of cases) assert.strictEqual(C.intentOf(s), want, JSON.stringify(s));
});
test('the one field: three chips say what the field will do and let the person choose; the choice wins until the field is cleared', () => {
  assert.deepStrictEqual(Array.from(C.INTENTS), ['write', 'remix', 'ask']);
  assert.strictEqual(C.intentOf('morning routines', { force: 'remix' }), 'remix');
  assert.strictEqual(C.intentOf('how i lost 20 kilos\nwithout bread', { force: 'ask' }), 'ask');
  assert.strictEqual(C.intentOf('morning routines', { force: 'nonsense' }), 'write', 'an unknown choice is ignored');
  assert.match(HOME, /class="st-intent" role="radiogroup"/);
  assert.match(HOME, /role="radio" data-h="intent" data-v="' \+ x\[0\] \+ '"/);
  assert.match(HOME, /C\.intentOf\(txt, \{force: FORCE\}\)/);
  for (const k of ['fTopic', 'fViral', 'fAsk']) { const l = C.WORDS[k]; assert.ok(l && l.length === 3 && l.every(Boolean), k); }
});
test('a question being read says so on the gold button, never "0 of 13 ready"', () => {
  const g = C.goLabel('ask', { running: true, kind: 'ask', n: 13, secs: 3 }, 'en');
  assert.strictEqual(g.title, C.WORDS.stop[0]); assert.match(g.sub, /^Reading your Knowledge · 3/); assert.doesNotMatch(g.sub, /ready/);
  assert.match(HOME, /kind: st\.running && st\.kind === 'ask' \? 'ask' :/);
});
test('Enter never stops a running Write, and a phone keyboard key is a new line', () => {
  assert.match(HOME, /var COARSE = /); assert.match(HOME, /enterkeyhint="' \+ \(COARSE \? 'enter' : 'go'\) \+ '"/);
  assert.match(HOME, /if \(e\.key === 'Enter' && !e\.shiftKey && !e\.isComposing && !COARSE\) \{ e\.preventDefault\(\); if \(!LV\.running\(\)\) go\(\); \}/);
});
test('a 401 / 403 before the stream ends the run the normal way: the parts stop shimmering and the queue is cleared', async () => {
  const h = LH.harness({ server: () => LH.js({ error: 'member' }, 403) });
  h.LV.run({ kind: 'broll', targets: [{ id: 'r1:0', sec: 7, text: '' }], account: { id: 'a1' }, pool: [], avoid: [], rollId: 'r1', sig: 'S1' });
  assert.ok(await h.wait(() => h.ends.length), 'HOOK.done ran');
  assert.strictEqual(h.ends[0].run.state, 'gate'); assert.strictEqual(h.ends[0].run.rollId, 'r1'); assert.strictEqual(h.gates.length, 1);
  assert.strictEqual(h.LV.running(), false);
  assert.match(HOME, /function runDone\(fin, run\)/);
});
test('a worker with too little time left: the same run id goes again, nothing is charged twice', async () => {
  let n = 0;
  const h = LH.harness({ server: (b) => { n++; if (n === 1) return LH.js({ error: 'worker' }, 503); return LH.sse([LH.frame('done', { run: b.run, texts: [], ms: 5 })]); } });
  h.LV.run({ kind: 'broll', targets: [{ id: 'r1:0', sec: 7, text: '' }], account: { id: 'a1' }, pool: [], avoid: [], rollId: 'r1', sig: 'S1' });
  assert.ok(await h.wait(() => h.calls.length >= 2, 4000), 'tried again');
  assert.strictEqual(h.calls[0].body.run, h.calls[1].body.run, 'the same run id');
});
test('spare alternatives that arrive only with done reach the part (↻ shows them before any paid run)', async () => {
  const alts = [];
  const h = LH.harness({ server: (b) => LH.sse([
    LH.frame('start', { run: b.run, n: 1 }),
    LH.frame('text', { slot: 1, target: 'r1:0', text: 'first text', alts: [{ text: 'second text' }] }),
    LH.frame('done', { run: b.run, ms: 5, texts: [{ slot: 1, target: 'r1:0', text: 'first text', alts: [{ text: 'second text' }, { text: 'a spare that passed' }] }] })
  ]) });
  h.LV.hook({ alts: (d) => alts.push(d) });
  h.LV.run({ kind: 'broll', targets: [{ id: 'r1:0', sec: 7, text: '' }], account: { id: 'a1' }, pool: [], avoid: [], rollId: 'r1', sig: 'S1' });
  assert.ok(await h.wait(() => h.ends.length), 'ended');
  assert.strictEqual(h.got.length, 1, 'the text lands once');
  assert.strictEqual(alts.length, 1, 'the longer list from done is handed on'); assert.strictEqual(alts[0].alts.length, 2);
  assert.match(HOME, /alts: function \(d, run\) \{ landAlts\(d, run\); soon\(\); \}/);
});
test('after a Write the summary names the parts that kept their old text, and the Part page says why', () => {
  const vm = C.liveReduce(C.blank(), { type: 'done', data: { texts: [], ms: 3000, rewritten: 0, kept: ['r1:2'] } }, 'en');
  assert.match(C.doneRow(vm, 'en'), /^! 0 new texts · 1 kept its old text · 3 s$/);
  for (const k of ['keptWhy', 'keptTile', 'keptRow', 'keptRow1', 'rewRow']) assert.ok(C.WORDS[k] && C.WORDS[k].length === 3 && C.WORDS[k].every(Boolean), k);
  assert.match(C.WORDS.keptWhy[0], /Nothing passed the Editor for this part, so it kept its text\. Most common reason: \{why\}\./);
  assert.match(HOME, /VM\(\)\.setWhy\(m\[1\], \+m\[2\], \{kept: true, code: sl \? C\.slotFail\(lvm0, sl\.slot\) : ''\}\);/);
  assert.match(R('studio/video-machine.js'), /function setWhy\(rid, i, why, alts\)/);
  for (const k of ['lines', 'beat']) assert.ok(C.REASONS[k] && C.REASONS[k].every(Boolean), 'reason ' + k);
});
test('an account switch reads that account\'s recordings before a Talking Write replaces any card', () => {
  assert.match(R('studio/spoken.js'), /loaded: function \(id\) \{ return !!id && TAKES\.acc === id; \}/);
  assert.match(HOME, /known = !\(sp0 && sp0\.loaded\) \|\| sp0\.loaded\(a\.id\)/);
  assert.ok((HOME.match(/W\.StudioSpoken\.load\(/g) || []).length >= 2, 'both ways of switching load the recordings');
});
test('the phone\'s Back on the Talking camera or its feed closes that, not the Studio', () => {
  assert.match(PG, /#ccamPage, #spRec, \.sp-feed, #stTour';/); /* 30 Dec 2026, the Studio's guided tour (tests/studio-tour-20261230.test.cjs): its Back step joined the list */
  assert.match(PG, /if \(el\.classList\.contains\('sp-feed'\)\) \{ var fx = el\.querySelector\('\.sf-x'\);/);
});
test('Add viral videos: a new video from a creator already in the Swipe file is added; only the same link is skipped, and the page says how many', () => {
  const fs0 = IX.slice(IX.indexOf('  function fillStudy(b) {'), IX.indexOf('  function plApply('));
  assert.match(fs0, /if \(sameLink\(u\)\) \{ nDup\+\+; return; \}/); assert.doesNotMatch(fs0, /dupOf\(/);
  assert.match(IX, /function sameLink\(u\) \{ var l = clipLink\(u\); return !!l && \(DOC\.swipe \|\| \[\]\)\.concat\(SW\)\.some\(/);
  assert.match(IX, /dupN: \['\{d\} already in your Swipe file', '\{d\} schon in deiner Swipe-Datei', '\{d\} ya en tu archivo de swipe'\]/);
  /* behaviour: the same function body, run against a Swipe file that already holds one video of @same */
  const clipLink = (u) => String(u || '').split('?')[0].replace(/\/+$/, '').toLowerCase();
  const DOC = { swipe: [{ link: 'https://www.tiktok.com/@same/video/1?is_from=x', creator: 'Same @same' }] }, SW = [];
  const sameLink = new Function('clipLink', 'DOC', 'SW', 'return ' + /function sameLink\(u\) \{[^\n]*\}/.exec(IX)[0])(clipLink, DOC, SW);
  assert.strictEqual(sameLink('https://www.tiktok.com/@same/video/2'), false, 'another video of the same creator is new');
  assert.strictEqual(sameLink('https://www.tiktok.com/@same/video/1'), true, 'the same video is skipped');
});
test('one way to add a video, no emoji buttons, and the forms fit the screen', () => {
  assert.match(IX, /if \(b\.dataset\.add === 'swipe'\) return addViralPage\(\);/);
  assert.doesNotMatch(IX, /'>📁 '|'>🗑 '|'✨ Fill with AI'/);
  assert.match(IX, /aria-label="' \+ esc\(t\('selOne'\)\) \+ '">' \+ \(SEL\[x\.id\] \? '✓' : ''\)/, 'an empty round tick, never a red ✕ on every video');
  assert.match(IX, /search: \['Search the Swipe file',/); assert.match(IX, /searchAg: \['Search the Agent file',/); assert.doesNotMatch(IX, /Search Studio/);
  const am = R('studio/ai-media.js'); assert.doesNotMatch(am, /'[✨📷] (Make|Choose)/);
  const css = R('studio/st.css'); assert.match(css, /\.st-dlg input,\.st-dlg textarea,\.st-dlg select\{box-sizing:border-box;max-width:100%\}/); assert.match(css, /#selbar\{z-index:95;/);
  assert.match(css, /body \.kx-hero\{[^}]*background:none/); assert.match(css, /#amFood \.vtop \.cnt,#aiuse \.vtop \.cnt\{color:var\(--ink\);font-size:17px/);
});
test('the members gate names the buttons that exist', () => {
  const mb = R('studio/member.js');
  /* 30 Dec 2026: the button is mint in the app and gold on the Studio's own page, so the words name its size. Before: "gold" */
  assert.match(mb, /'The big Write button, AI pictures and read-aloud are for members\.'/);
  assert.match(mb, /'Der große Schreiben-Knopf, KI-Bilder und Vorlesen sind für Mitglieder\.'/);
  assert.match(mb, /'El botón grande Escribir, las imágenes con IA y la lectura en voz alta son para miembros\.'/);
});

test('the short field hint fits one row on a 320 px phone in every language (German was cut in half)', () => {
  const h = R('studio/home.js'), m = h.match(/fieldS: \['([^']+)', '([^']+)', '([^']+)'\]/);
  assert.ok(m, 'fieldS in EN/DE/ES');
  assert.strictEqual(m[2], 'Thema oder viraler Text');
  for (const s of m.slice(1)) assert.ok(s.length <= 24, s + ' is ' + s.length + ' characters');
  assert.match(h, /placeholder="' \+ esc\(t\(W\.innerWidth && W\.innerWidth < 360 \? 'fieldS' : 'field'\)\)/);
});

test('the Part page says "Writing a new text…" only while that part is being written (not while a long Write does part 13)', () => {
  const h = R('studio/home.js'), f = h.slice(h.indexOf('function partLine()'), h.indexOf('function wirePart('));
  assert.match(f, /run = st\.running && st\.kind === 'broll' && !!\(WAIT && WAIT\.rid === rid\(\) && WAIT\.idx\[PARTI\]\)/);
  assert.doesNotMatch(f, /st\.n === 1/);
  assert.match(h, /WAIT = \{rid: QUEUE\.rid, idx: \{\}\}; b\.forEach\(function \(x\) \{ WAIT\.idx\[x\.i\] = 1; \}\);/, 'a Write marks its parts');
  assert.match(h, /WAIT = \{rid: r, idx: \{\}\}; WAIT\.idx\[i\] = 1; partLine\(\);/, 'the Part page\'s New text marks its part');
});

test('Food video and AI use show one round Back, not their own ‹ under it', () => {
  const css = R('studio/st.css'), pg = R('studio/pages.js');
  assert.match(css, /#amFood \.vtop \[data-am="fclose"\],#aiuse \.vtop \[data-au="close"\]\{visibility:hidden\}/);
  assert.match(pg, /#aiuse\.on, #amFood\.on/, 'the round Back closes them');
});
