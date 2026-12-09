/* 9 Dec 2026 (Emmanuel: "it has to be one thing ... not different sections ... it looks exactly like your own TikTok profile ... one
   button to generate ... a small button for the AI chat ... text size, move all texts, language ... upload B-roll ... 5 seconds ...
   6, 7, 8, 10 ... save video, save picture, record, edit ... the hook stays on screen, the rest becomes notes ... we don't want to
   create shitty text ... remix the ones that are already in the playlist ... rotate"). The Studio is one profile.
   DECISIONS.md "9 Dec 2026: the Studio is one profile"; TICKETS.md LS-STUDIO-REMIX-SERVER.
   The rules of the texts run here for real (the phone's core and the server function with its types stripped, against a pretend
   backend); the screen is pinned as text and was walked in a browser (TESTING.md). */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const VM = R('studio/video-machine.js'), ACC = R('studio/accounts.js'), SP = R('studio/spoken.js'), CH = R('studio/chat.js'), HTML = R('studio/index.html'), FN = R('supabase/functions/studio-ai/index.ts');
const ctx = { window: {}, document: {} }; ctx.window.STUDIO = { L: 'en', esc: s => s }; vm.createContext(ctx); vm.runInContext(VM, ctx);
const C = ctx.window.StudioVMCore, plain = x => JSON.parse(JSON.stringify(x));
const three = (src, k) => { const m = src.match(new RegExp('\\b' + k + ": \\[('(?:[^'\\\\]|\\\\.)+'), ('(?:[^'\\\\]|\\\\.)+'), ('(?:[^'\\\\]|\\\\.)+')\\]")); assert.ok(m, k + ' has EN, DE and ES'); return m.slice(1, 4); };

test('one profile: no sections, no circles, no mode switch; the head, the two buttons, the strip, then the grid', () => {
  for (const gone of [/class="ig-h/, /k === 'pt'/, /var PT0\b/, /PT = '(broll|spoken|inspo)'/, /function createSheet/, /data-acc="spokenrec"/]) assert.doesNotMatch(ACC, gone);
  const head = ACC.slice(ACC.indexOf('function render(main)'), ACC.indexOf('function draftsPage'));
  const order = ['class="tt-top"', 'class="tt-head"', 'id="oneAct"', 'class="ig-bio', 'id="oneStrip"', 'id="vmProf"', 'id="spProf"'].map(k => head.indexOf(k));
  assert.ok(order.every(i => i > 0), 'all there: ' + order); assert.deepStrictEqual(order.slice().sort((a, b) => a - b), order, 'in this order, top to bottom');
  assert.match(VM, /data-vm="newT"/); assert.match(VM, /data-vm="chat"/, 'the small AI chat button');
  assert.doesNotMatch(VM, /data-vm="vfeed"|data-vm="tsel"|<details class="vm-set/, 'nothing old stacked under the new profile');
  assert.match(VM, /W\.StudioVM = \{open: open, close: close, mount: mount, settings: setOpen, chat: chatOpen, recNext: recNext,/);
});

test('a new person sees one action: upload a video (one or many), and how long each part is', () => {
  assert.match(VM, /<label class="tt-go" for="vmFileP" role="button" tabindex="0">/);
  assert.match(VM, /<input type="file" accept="video\/\*" multiple hidden id="vmFileP">/, 'one or many');
  assert.match(VM, /if \(!rolls\.length && !ADDING\) html = file \+ \(LOADED \? '<div class="one-empty">/);
  assert.strictEqual((VM.slice(VM.indexOf("'<div class=\"one-empty\">"), VM.indexOf("'<div class=\"one-empty\">") + 700).match(/<button|<label/g) || []).length, 0, 'the empty state has no second upload button; the length chips come from lenRow');
  for (const k of ['upT', 'upS', 'upB', 'upMany', 'lenQ', 'lenL', 'lenDone', 'chatB', 'chatA', 'sizeA', 'moveA', 'langA', 'mvL', 'mvU', 'mvC', 'mvD', 'mvR', 'pSaveV', 'pSaveP', 'pRec', 'pEdit', 'pNoText', 'pRecS', 'delRoll', 'setH', 'setLearn', 'setAuto', 'aiMember', 'aiDown']) three(VM, k);
  for (const k of ['mSet', 'mSetS', 'mInspo', 'mInspoS', 'mIdeas', 'mIdeasS', 'mTexts', 'mTextsS']) three(ACC, k);
  for (const k of ['rWord', 'aBoth']) three(CH, k);
});

test('parts are 5 seconds unless you pick 6, 7, 8 or 10; a new length cuts again and keeps the texts', () => {
  assert.strictEqual(C.LEN_DEF, 5); assert.deepStrictEqual(plain(C.LEN_OPTS), [5, 6, 7, 8, 10]);
  assert.deepStrictEqual(plain(C.plan(23, { lens: [5] })).map(x => x.sec), [5, 5, 5, 5, 3], 'the short end is its own part');
  assert.deepStrictEqual(plain(C.plan(23, { lens: [8] })).map(x => x.sec), [8, 8, 7]);
  assert.deepStrictEqual(plain(C.plan(60, { lens: [10] })).map(x => x.sec), [10, 10, 10, 10, 10, 10]);
  assert.match(VM, /st\.len = LEN_OPTS\.indexOf\(\+st\.len\) >= 0 \? \+st\.len : LEN_DEF|if \(LEN_OPTS\.indexOf\(\+st\.len\) < 0\) st\.len = LEN_DEF/);
  assert.match(VM, /function cutTo\(id, n\) \{\s*n = \+n; if \(LEN_OPTS\.indexOf\(n\) < 0\) return null; st\.len = n; var old = \(st\.cuts\[id\] \|\| \[\]\)\.map\(function \(c\) \{ return \{text: c\.text, pk: c\.pk\}; \}\);/);
  assert.match(VM, /data-vm="len" data-n="' \+ n \+ '"/, 'chips before the first upload'); assert.match(VM, /<select id="oneLen" aria-label="' \+ esc\(t\('lenQ'\)\)/, 'the phone\'s own picker afterwards');
});

test('the strip under the bio: text size, move all texts (left, up, centre, down, right), language EN DE ES', () => {
  assert.match(VM, /var MV = \[\['mvL', '←', -1, 0\], \['mvU', '↑', 0, -1\], \['mvC', '◎', 0, 0\], \['mvD', '↓', 0, 1\], \['mvR', '→', 1, 0\]\]|MV = \[\['mvL'/);
  assert.match(VM, /data-vm="asz" data-d="-2"/); assert.match(VM, /data-vm="asz" data-d="2"/);
  assert.match(VM, /\['en', 'de', 'es'\]\.map\(function \(l\) \{ return '<button data-vm="lang" data-l="' \+ l \+ '"/);
  assert.match(HTML, /\.tt-strip/); assert.match(HTML, /\.one-grid/);
});

test('each part with a text: Save video, Save picture, Record, Edit, on its own page with Back', () => {
  const a = VM.slice(VM.indexOf('function partActs()'), VM.indexOf('function partActs()') + 1400);
  const at = ["b('save1p'", "b('savepic'", "b('recpart'", "b('open'"].map(k => a.indexOf(k));
  assert.ok(at.every(i => i > 0)); assert.deepStrictEqual(at.slice().sort((x, y) => x - y), at, 'in the order he said them');
  assert.match(a, /data-i="' \+ cur \+ '"'/, 'every button knows its part');
  assert.match(a, /\(k === 'open' \? '' : dis\)/, 'without a text only Edit works, and a line says why');
  assert.match(VM, /if \(k === 'savepic'\) return savePic\(cur, b\);/); assert.match(VM, /if \(k === 'recpart'\) return recPart\(cur\);/);
  assert.match(VM, /if \(view === 'part'\)/); assert.match(VM, /view = 'part'/);
  assert.doesNotMatch(VM.slice(VM.indexOf('function partHTML()'), VM.indexOf('function partActs()')), /class="sheet|S\.sheet\(/, 'a page, not a sheet');
});

test('Record: the first line stays on screen, the rest becomes short bullet notes', () => {
  const h = plain(C.hookNotes('nobody tells you this about breakfast\nyou eat the sweet thing first. then you are hungry at ten.\nstart with the egg'));
  assert.strictEqual(h.hook, 'nobody tells you this about breakfast');
  assert.deepStrictEqual(h.notes.split('\n'), ['• you eat the sweet thing first', '• then you are hungry at ten', '• start with the egg']);
  const one = plain(C.hookNotes('I stopped counting. I started cooking. It changed everything.'));
  assert.strictEqual(one.hook, 'I stopped counting.'); assert.strictEqual(one.notes.split('\n').length, 2);
  assert.deepStrictEqual(plain(C.hookNotes('just one line')), { hook: 'just one line', notes: '' }); assert.deepStrictEqual(plain(C.hookNotes('')), { hook: '', notes: '' });
  assert.match(VM, /var hn = hookNotes\(c\.text\); close\(\); return StudioSpoken\.record\(acc\(\), \{text: hn\.hook, notes: hn\.notes, pk: c\.pk\}\);/);
  assert.match(SP, /function record\(acc, o\) \{/); assert.match(SP, /if \(o\.notes\) l\[i\]\.notes = String\(o\.notes\)\.slice\(0, 2000\); save\(\);\s*openRec\(i\);/);
  assert.match(SP, /for \(var k = l\.length - 1; k > 0 && l\.length > CAP; k--\) if \(!takeOf\(l\[k\]\.id\) && !l\[k\]\.done\) l\.splice\(k, 1\);/, 'the list stays short and never drops a text that has a take');
  assert.match(SP, /record: record/);
});

test('New texts: the examples go as examples, the brief in its parts (changed 9 Dec 2026; before: each text a remix of one example)', () => {
  assert.deepStrictEqual(plain(C.rotate(['a', 'b', 'c'], 0, 2)), ['a', 'b']); assert.deepStrictEqual(plain(C.rotate(['a', 'b', 'c'], 2, 4)), ['c', 'a', 'b', 'c']);
  assert.deepStrictEqual(plain(C.rotate([], 1, 3)), []); assert.deepStrictEqual(plain(C.rotate(['a', 'b'], -1, 1)), ['b']);
  assert.strictEqual(C.wordsN('one two\nthree  four'), 4); assert.strictEqual(C.secForWords(10), 5); assert.strictEqual(C.secForWords(48), 20);
  assert.strictEqual(C.secForWords(0), 3); assert.strictEqual(C.secForWords(900), 60);
  assert.match(C.REMIX_RULE, /text number N is a remix of example number N, and of no other example/); assert.match(C.REMIX_RULE, /the same number of lines/); assert.match(C.REMIX_RULE, /the example wins/);
  /* the same turn arithmetic as fresh(): tap 1 takes examples 0..4, tap 2 the next five, and it goes round */
  const pool = Array.from({ length: 7 }, (_x, i) => 'e' + i), n = 5; let r0 = 0; const taps = [];
  for (let tap = 0; tap < 3; tap++) { taps.push(Array.from({ length: n }, (_x, k) => pool[(r0 + k) % pool.length])); r0 = (r0 + n) % pool.length; }
  assert.deepStrictEqual(taps[0], ['e0', 'e1', 'e2', 'e3', 'e4']); assert.deepStrictEqual(taps[1], ['e5', 'e6', 'e0', 'e1', 'e2']); assert.deepStrictEqual(taps[2], ['e3', 'e4', 'e5', 'e6', 'e0']);
  /* changed 9 Dec 2026 (Emmanuel: "the text that it generates is nonsensical ... reimagine the whole thing"): text N is no longer forced
     into example N's exact lines; the examples go as examples and the brief goes in its parts (studio-ai/write.ts builds the prompt) */
  assert.match(VM, /var tpl = \[\], remix = false, a0 = acc\(\) \|\| \{\}, r0 = 0, P = W\.StudioAcc && StudioAcc\.parts \? StudioAcc\.parts\(pk\)/);
  assert.match(VM, /\{action: 'captions', mode: 'write', brief: P\.brief, pocket: P\.pocket, onePov: one, taste: P\.taste, avoid: avoid, say: \(wish && wish\.say\) \|\| '', paste: rmx \?/);
  assert.doesNotMatch(VM, /bio = \(REMIX_RULE \+/, 'no batch rule glued in front of the creator\'s style');
  assert.match(VM, /function autoIds\(\)/); assert.match(VM, /if \(!st\.pl\) ids = autoIds\(\);/, 'the default source is found by itself');
});

test('AI failure is said in plain words; members-only tells you what still works', () => {
  const [en, de, es] = three(VM, 'aiMember'); assert.match(en, /for members/); assert.match(en, /Edit/); assert.match(de, /Mitglieder/); assert.match(es, /miembros/);
  assert.match(VM, /st\.aiNote = MEMB \? t\('aiMember'\) : t\('aiWhy', wy\)/);
  assert.doesNotMatch(three(VM, 'aiDown').join(' '), /502|ai_failed|error/i);
});

test('AI chat: its own page; a pasted text goes on one video word for word and the others are remixes, without a question', () => {
  assert.match(VM, /paste: 'remix'/); assert.match(CH, /if \(it\.ask === 'paste' && d\.api\.paste\) \{ it = Object\.assign\(\{\}, it, \{mode: d\.api\.paste\}\); delete it\.ask; \}/);
  assert.match(VM, /word = rmx && !Array\.isArray\(it\.where\)/); assert.match(VM, /if \(word\) \{ word = false; var wc = cs\[ix\[0\]\], wt = String\(it\.paste\)\.trim\(\)\.slice\(0, 600\);/);
  assert.match(VM, /function chatOpen\(\)/); assert.match(VM, /id="oneChatHost"/); assert.match(VM, /if \(k === 'chatx'\) return chatClose\(\);/, 'Back');
  const cctx = { window: {}, document: {} }; cctx.window.STUDIO = { L: 'en', esc: s => s }; vm.createContext(cctx); vm.runInContext(CH, cctx);
  const P = cctx.window.StudioChat.core.parse, two = P('nobody tells you this about breakfast\nstart with the egg', {});
  assert.ok(two.paste, 'two plain lines are a pasted text, not a command: ' + JSON.stringify(two)); assert.match(two.paste, /start with the egg/);
});

/* ---------- the server's side of it (not deployed: TICKETS.md LS-STUDIO-REMIX-SERVER) ---------- */
const strip = require('node:module').stripTypeScriptTypes;
const json = (b, s) => new Response(JSON.stringify(b), { status: s || 200, headers: { 'Content-Type': 'application/json' } });
function server(answer) {
  const env = { SUPABASE_URL: 'https://sb.test', SUPABASE_ANON_KEY: 'anon-key', SUPABASE_SERVICE_ROLE_KEY: 'service-key', GEMINI_API_KEY: 'g-key' };
  let handler = null; const prompts = [];
  const c = vm.createContext({ Deno: { env: { get: k => env[k] }, serve: f => { handler = f; } }, fetch: async (u, init) => { u = String(u);
    if (u.endsWith('/auth/v1/user')) return json({ id: '00000000-0000-4000-8000-000000000001', email: 'o@example.invalid', app_metadata: {} });
    if (u.endsWith('/rpc/is_app_owner')) return json(true); if (u.endsWith('/rpc/ai_take')) return json('ok');
    if (u.includes('generativelanguage.googleapis.com')) { const b = JSON.parse(init.body); prompts.push(b.contents[0].parts.map(p => p.text || '').join('')); return json({ candidates: [{ content: { parts: [{ text: JSON.stringify({ texts: answer || ['nobody warned me about sunday meal prep', 'i stopped skipping breakfast\nand my evenings got calmer'] }) }] } }] }); }
    return json({}, 404); },
    Response, Request, Headers, URLSearchParams, URL, TextEncoder, TextDecoder, AbortController, setTimeout, clearTimeout, atob, btoa, console: { error() { }, log() { }, warn() { } } });
  /* changed 9 Dec 2026: studio-ai imports its writer (./write.ts); edgeSource puts local imports in place */
  vm.runInContext(require('./lib-edge-source.cjs').edgeSource('supabase/functions/studio-ai/index.ts'), c);
  return { prompts, call: async body => { const r = await handler(new Request('https://fn.test/x', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' }, body: JSON.stringify(body) })); return { status: r.status, body: await r.json() }; } };
}
const EX = [{ screen: 'nobody tells you this\nabout breakfast', hook: '', text: '' }, { screen: 'i stopped counting\ni started cooking\neverything changed', hook: '', text: '' }];

/* changed 9 Dec 2026 (Emmanuel: "nonsensical ... dashes or slashes ... the texts don't fit the viral swipe file ... reimagine the whole
   thing"): the two old prompts (remix: text N in example N's exact lines; no mode: styles and seconds) became one writer, write.ts */
test('server, any mode: one prompt with the creator, the viral examples as real examples (their own line breaks) and plain rules', async () => {
  const s = server(), r = await s.call({ action: 'captions', mode: 'remix', bio: 'I cook simple food for busy parents.', lang: 'de', examples: EX, clips: [{ sec: 4, style: 'remix of example 1', like: 1 }, { sec: 5, style: 'remix of example 2', like: 2 }] });
  assert.strictEqual(r.status, 200); assert.strictEqual(r.body.texts.length, 2);
  const p = s.prompts[0];
  assert.match(p, /Example 1:\nnobody tells you this\nabout breakfast/); assert.match(p, /Example 2:\ni stopped counting\ni started cooking/);
  assert.match(p, /I cook simple food for busy parents\./); assert.match(p, /in German\./); assert.match(p, /No dashes of any kind, no slashes, no hashtags/);
  assert.doesNotMatch(p, /Viral text to remix|Styles: 'I'|2\.5 words per second| \/ /);
  assert.match(p, /No medical claims/);
});

test('server: an older app\'s payload (no mode, rules glued into the bio) is answered too; dashes and slashes never come back', async () => {
  const s = server(['my kids eat what i cook now \u2014 no more two dinners / just one pot', 'Text 2: "nobody tells you - lunch boxes take five minutes #food"']);
  const r = await s.call({ action: 'captions', bio: 'HOW TO WRITE THIS BATCH (this rule comes before every other rule): x.\n\nI cook simple food.', lang: 'en', examples: EX, clips: [{ sec: 8, style: 'I' }, { sec: 8, style: 'you' }] });
  assert.strictEqual(r.status, 200);
  assert.deepStrictEqual(r.body.texts, ['my kids eat what i cook now, no more two dinners\njust one pot', 'nobody tells you, lunch boxes take five minutes']);
  assert.doesNotMatch(s.prompts[0], /HOW TO WRITE THIS BATCH/); assert.match(s.prompts[0], /I cook simple food\./);
});

/* 9 Dec 2026, from the browser walk (TESTING.md): a number like 2.5 is not the end of a sentence; the notes open under the hook, not on
   it; the empty Ideas page says in words what goes there; without a login the AI chat says why in plain words */
test('walk fixes: decimals stay in one note, notes start under the hook, empty Ideas has words, chat says why without login', () => {
  const h = plain(C.hookNotes('my 2.5 hour lunch break was actually a nap. then I cooked.'));
  assert.strictEqual(h.hook, 'my 2.5 hour lunch break was actually a nap.'); assert.deepStrictEqual(h.notes.split('\n'), ['• then I cooked']);
  assert.deepStrictEqual(plain(C.hookNotes('top line\nI slept 7.5 hours. Then I ate.')).notes.split('\n'), ['• I slept 7.5 hours', '• Then I ate']);
  assert.match(SP, /function NP\(\) \{ var p = \(A && A\.spNotesPos\) \|\| \{\}, hy = POS\(\)\.y; return \{x: p\.x != null \? \+p\.x : 0\.06, y: p\.y != null \? \+p\.y : \(hy < 0\.5 \? Math\.min\(0\.6, hy \+ 0\.17\) : 0\.1\),/);
  assert.match(ACC, /\(drafts\.length \? '' : '<p [^>]*>' \+ esc\(t\('mIdeasS'\)\) \+ '<\/p>'\)/);
  assert.match(VM, /test\(total\.err\) \? t\('aiMember'\) : st\.aiNote/);
});
