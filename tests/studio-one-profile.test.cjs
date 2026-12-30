/* 9 Dec 2026 (Emmanuel: "it has to be one thing ... not different sections ... it looks exactly like your own TikTok profile ... one
   button to generate ... a small button for the AI chat ... text size, move all texts, language ... upload B-roll ... 5 seconds ...
   6, 7, 8, 10 ... save video, save picture, record, edit ... the hook stays on screen, the rest becomes notes ... we don't want to
   create shitty text ... remix the ones that are already in the playlist ... rotate"). The Studio is one profile.
   DECISIONS.md "9 Dec 2026: the Studio is one profile"; TICKETS.md LS-STUDIO-REMIX-SERVER.
   The rules of the texts run here for real (the phone's core and the server function with its types stripped, against a pretend
   backend); the screen is pinned as text and was walked in a browser (TESTING.md). */
/* changed 10 Dec 2026 (owner message 13: one Studio screen, see DECISIONS.md "10 Dec 2026: the Studio is one screen"): "one interface ... no
   AI chat box ... the generating replaces the texts". The profile, its strip, the small AI chat button and chat.js are gone; the one
   screen is studio/home.js (hero, B-roll | Talking, which video, seconds, the Live window, the parts, Save all, the rows) with one
   field and one gold button in the dock; each part opens its own page (pages.js, round Back). The client pins below follow the same
   promises to where they are kept today. The two server tests run supabase/functions/studio-ai/index.ts unchanged (not edited here). */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const VM = R('studio/video-machine.js'), ACC = R('studio/accounts.js'), SP = R('studio/spoken.js'), HOME = R('studio/home.js'), HTML = R('studio/index.html'), FN = R('supabase/functions/studio-ai/index.ts');
const LC = require('../studio/live-core.js');
const ctx = { window: {}, document: {} }; ctx.window.STUDIO = { L: 'en', esc: s => s }; vm.createContext(ctx); vm.runInContext(VM, ctx);
const C = ctx.window.StudioVMCore, plain = x => JSON.parse(JSON.stringify(x));
const three = (src, k) => { const m = src.match(new RegExp('\\b' + k + ": \\[('(?:[^'\\\\]|\\\\.)+'), ('(?:[^'\\\\]|\\\\.)+'), ('(?:[^'\\\\]|\\\\.)+')\\]")); assert.ok(m, k + ' has EN, DE and ES'); return m.slice(1, 4); };
const PAINT = HOME.slice(HOME.indexOf('  function paint() {'), HOME.indexOf('  function soon()'));

test('one screen: no sections, no circles, no AI chat; hero, B-roll | Talking, which video, seconds, Live, parts, Save all, rows', () => {
  for (const gone of [/class="ig-h/, /k === 'pt'/, /var PT0\b/, /PT = '(broll|spoken|inspo)'/, /function createSheet/, /data-acc="spokenrec"/, /function render\(main\)/, /id="oneAct"/, /id="oneStrip"/]) assert.doesNotMatch(ACC + HOME, gone);
  const order = ['heroHTML() + segHTML()', 'stripHTML() + secsHTML()', 'secsHTML() + \'<div class="st-live-slot">', 'class="st-grid"', 'saveHTML()', 'rowsHTML()'].map(k => PAINT.indexOf(k));
  assert.ok(order.every(i => i > 0), 'all there: ' + order); assert.deepStrictEqual(order.slice().sort((a, b) => a - b), order, 'in this order, top to bottom');
  assert.match(HTML, /<main id="st" class="ld-shell" data-ld-door="studio">/); assert.doesNotMatch(HTML, /chat\.js|data-vm="chat"|oneChatHost/);
  assert.ok(!fs.existsSync(path.join(__dirname, '..', 'studio/chat.js')), 'the AI chat is gone, not hidden');
  assert.doesNotMatch(VM, /data-vm="vfeed"|data-vm="tsel"|<details class="vm-set|data-vm="newT"|function chatOpen|function setOpen/, 'nothing old stacked under the new screen');
  assert.match(VM, /W\.StudioVM = \{/); assert.doesNotMatch(VM, /settings: setOpen|chat: chatOpen/);
});

test('a new person sees one action: the gold button adds a video (one or many), and a line says what it is for', () => {
  assert.match(HOME, /FILE\.type = 'file'; FILE\.accept = 'video\/\*'; FILE\.multiple = true;/, 'one or many');
  assert.match(HOME, /if \(m === 'broll' && !hasRoll\(\)\) return pickFiles\(\);/);
  const g = LC.goLabel('write', { noRoll: true, n: 0 }, 'en'); assert.strictEqual(g.glyph, '＋'); assert.match(g.title, /B-roll/);
  const empty = PAINT.slice(PAINT.indexOf('st-empty"'), PAINT.indexOf('st-empty"') + 300);
  assert.strictEqual((empty.match(/<button|<label/g) || []).length, 0, 'the empty card has no second upload button');
  for (const k of ['emptyT', 'emptyS', 'lenQ', 'secU', 'whichV', 'addAria', 'grid', 'emptyTile', 'field', 'segA', 'segB']) three(HOME, k);
  for (const k of ['goAdd', 'subAdd', 'goW', 'goS', 'goR', 'goA']) assert.strictEqual(LC.WORDS[k].length, 3, k + ' has EN, DE and ES');
});

test('parts are 7 seconds unless you pick 5, 10 or 15; a new length cuts again and the old texts are only remembered', () => {
  /* changed 10 Dec 2026 (owner message 13): 7 s by default (room for a setup and a punchline), the tiles 5 / 7 / 10 / 15 */
  assert.strictEqual(C.LEN_DEF, 7); assert.deepStrictEqual(plain(C.LEN_OPTS), [5, 7, 10, 15]);
  assert.deepStrictEqual(plain(C.plan(23, { lens: [5] })).map(x => x.sec), [5, 5, 5, 5, 3], 'the short end is its own part');
  assert.deepStrictEqual(plain(C.plan(23, { lens: [7] })).map(x => x.sec), [7, 7, 7]);
  assert.deepStrictEqual(plain(C.plan(60, { lens: [10] })).map(x => x.sec), [10, 10, 10, 10, 10, 10]);
  assert.deepStrictEqual(plain(C.plan(60, { lens: [15] })).map(x => x.sec), [15, 15, 15, 15]);
  assert.match(VM, /function cutTo\(id, n\) \{\s*n = \+n; if \(LEN_OPTS\.indexOf\(n\) < 0\) return null; st\.len = n; var old = \(st\.cuts\[id\] \|\| \[\]\)\.map\(function \(c\) \{ return c\.text; \}\);/);
  assert.match(VM, /old\.forEach\(function \(x\) \{ if \(x\) seen\(x\); \}\);/, 'no text is carried over');
  assert.match(HOME, /\[5, 7, 10, 15\]\.map\(function \(n\) \{/); assert.match(HOME, /data-h="sec" data-s="' \+ n \+ '"/);
  assert.match(HOME, /if \(k === 'sec'\) \{ if \(!v \|\| LV\.running\(\)\) return; var s = \+b\.dataset\.s; if \(s === v\.secOf\(rid\(\)\)\) return; v\.cut\(s\);/, 'never while texts are being written');
});

test('the look of every text: size, plain or box, the top line, drag with magnets; the language on About you (EN DE ES)', () => {
  assert.match(HOME, /data-p="smaller"/); assert.match(HOME, /data-p="bigger"/);
  assert.match(HOME, /Math\.max\(14, Math\.min\(40, \(c\.size \|\| 24\) \+ \(k === 'bigger' \? 2 : -2\)\)\)/);
  assert.match(HOME, /\['plain', 'box'\]\.map\(function \(k\) \{/); assert.match(HOME, /data-p="top" aria-pressed=/);
  assert.match(HOME, /x = snap\(p\.x \+ drag\.dx, 0\.5, 0\.035\), y = snap\(p\.y \+ drag\.dy, 0\.5, 0\.03\);/);
  assert.match(HOME, /\['en', 'de', 'es'\]\.map\(function \(l\) \{ var on = \(a\.lang \|\| L\) === l; return '<button type="button" class="ld-choice/);
  for (const k of ['look', 'plain', 'box', 'smaller', 'bigger', 'topLine', 'lookNote', 'textsIn']) three(HOME, k);
});

test('each part has its own page with Back: ♥, ↻, Save, Why this text, the look, Record', () => {
  const a = HOME.slice(HOME.indexOf('  function partPage(i)'), HOME.indexOf('  function partDraw()'));
  const at = ['data-p="like"', 'data-p="new"', 'data-p="save"', 'data-p="why"', "esc(t('look'))", 'data-p="rec"'].map(k => a.indexOf(k));
  assert.ok(at.every(i => i > 0), 'all there: ' + at); assert.deepStrictEqual(at.slice().sort((x, y) => x - y), at);
  assert.match(a, /P\.push\('part', \{title: t\('partT', \{k: i \+ 1, s: sec\}\)/, 'a page on the stack, not a sheet');
  assert.match(a, /data-p="rec"' \+ \(txt\.trim\(\) \? '' : ' disabled'\)/, 'Record needs a text');
  assert.doesNotMatch(a, /class="sheet|S\.sheet\(/);
  assert.match(HOME, /if \(k === 'save'\) \{ tx\.blur\(\); return v\.saveOne\(i\); \}/); assert.match(HOME, /if \(k === 'rec'\) \{ tx\.blur\(\); return v\.recPart\(i, r\); \}/);
  for (const k of ['like', 'newT', 'save', 'why', 'recSay', 'partT', 'prevP', 'nextP']) three(HOME, k);
});

test('Record: the first line stays on screen, the rest becomes short bullet notes', () => {
  const h = plain(C.hookNotes('nobody tells you this about breakfast\nyou eat the sweet thing first. then you are hungry at ten.\nstart with the egg'));
  assert.strictEqual(h.hook, 'nobody tells you this about breakfast');
  assert.deepStrictEqual(h.notes.split('\n'), ['• you eat the sweet thing first', '• then you are hungry at ten', '• start with the egg']);
  const one = plain(C.hookNotes('I stopped counting. I started cooking. It changed everything.'));
  assert.strictEqual(one.hook, 'I stopped counting.'); assert.strictEqual(one.notes.split('\n').length, 2);
  assert.deepStrictEqual(plain(C.hookNotes('just one line')), { hook: 'just one line', notes: '' }); assert.deepStrictEqual(plain(C.hookNotes('')), { hook: '', notes: '' });
  assert.match(VM, /var hn = hookNotes\(c\.text\); return StudioSpoken\.record\(acc\(\), \{text: hn\.hook, notes: hn\.notes\}\);/);
  assert.match(SP, /function record\(acc, o\) \{/); assert.match(SP, /if \(o\.notes\) l\[i\]\.notes = String\(o\.notes\)\.slice\(0, 2000\); save\(\);\s*openRec\(i\);/);
  assert.match(SP, /for \(var k = l\.length - 1; k > 0 && l\.length > CAP; k--\) if \(!takeOf\(l\[k\]\.id\) && !l\[k\]\.done\) l\.splice\(k, 1\);/, 'the list stays short and never drops a text that has a take');
  assert.match(SP, /record: record/);
  assert.match(HOME, /return W\.StudioSpoken\.record\(a, \{text: tx\.text, notes: ol\.join\('\\n'\)\}\);/, 'a Talking card records with its outline as notes');
});

test('Write: the examples go as examples, the creator in its parts, one request for both kinds (changed 10 Dec 2026: action write, v 1)', () => {
  assert.deepStrictEqual(plain(C.rotate(['a', 'b', 'c'], 0, 2)), ['a', 'b']); assert.deepStrictEqual(plain(C.rotate(['a', 'b', 'c'], 2, 4)), ['c', 'a', 'b', 'c']);
  assert.deepStrictEqual(plain(C.rotate([], 1, 3)), []); assert.deepStrictEqual(plain(C.rotate(['a', 'b'], -1, 1)), ['b']);
  assert.strictEqual(C.wordsN('one two\nthree  four'), 4); assert.strictEqual(C.secForWords(10), 5); assert.strictEqual(C.secForWords(48), 20);
  assert.strictEqual(C.secForWords(0), 3); assert.strictEqual(C.secForWords(900), 60);
  const a = { id: 'a1', name: 'N', handle: '@n', bio: 'I cook simple food for busy parents.', about: 'short lines', angles: ['breakfast'], liked: ['one I like'] };
  const pool = LC.poolOf(a, [{ id: 'v1', onscreen: 'nobody tells you this\nabout breakfast', views: 9 }], 'broll');
  const p = LC.payloadOf({ kind: 'broll', account: a, pool, targets: [{ id: 'r:0', sec: 7, text: '' }, { id: 'r:1', sec: 7, text: 'old' }], lang: 'de', run: 'x' });
  assert.strictEqual(p.action, 'write'); assert.strictEqual(p.v, 1); assert.strictEqual(p.stream, true); assert.strictEqual(p.lang, 'de');
  assert.strictEqual(p.pool[0].screen, 'nobody tells you this\nabout breakfast', 'the example keeps its own line breaks');
  assert.deepStrictEqual(p.targets.map(x => x.id), ['r:0', 'r:1'], 'every part with or without a text is written');
  assert.strictEqual(p.account.about, 'short lines'); assert.deepStrictEqual(p.liked, ['one I like']);
  assert.doesNotMatch(JSON.stringify(p), /REMIX_RULE|HOW TO WRITE THIS BATCH/, 'no batch rule glued in front of the creator\'s style');
  const sp = LC.payloadOf({ kind: 'spoken', n: 40 }); assert.strictEqual(sp.n, 12); assert.ok(!('targets' in sp));
});

test('AI failure is said in plain words; members-only opens the Members page', () => {
  for (const k of Object.keys(LC.ERRORS)) { const l = LC.ERRORS[k]; assert.strictEqual(l.length, 3, k); assert.doesNotMatch(l.join(' '), /\b(502|ai_failed|error|undefined)\b/i, k); }
  assert.match(LC.ERRORS.ai_failed[0], /Your texts are unchanged/);
  assert.match(HOME, /gate: function \(\) \{ if \(W\.StudioMember\) W\.StudioMember\.sheet\('ai'\); \}/);
  assert.match(HOME, /function gateOk\(\) \{ if \(W\.StudioMember && W\.StudioMember\.ok && W\.StudioMember\.ok\(\) === false\) \{ W\.StudioMember\.sheet\('ai'\); return false; \} return true; \}/);
  assert.match(R('studio/live.js'), /if \(status === 401 \|\| status === 403\) \{ if \(e !== 'origin' && HOOK\.gate\) HOOK\.gate\(\);/);
});

test('no AI chat: the one field; a pasted text is a remix and a question is asked, without a question back', () => {
  assert.strictEqual(LC.intentOf('nobody tells you this about breakfast\nstart with the egg and see what happens next'), 'remix', 'two plain lines are a pasted text, not a command');
  assert.strictEqual(LC.intentOf('why do short hooks work better?'), 'ask');
  assert.strictEqual(LC.intentOf('write about breakfast'), 'write'); assert.strictEqual(LC.intentOf(''), 'write');
  assert.match(HOME, /write\(\{ask: intent === 'write' \? txt : '', paste: intent === 'remix' \? txt : ''\}\);/);
  assert.match(HOME, /if \(intent === 'ask'\) \{ LV\.ask\(txt\); afterStart\(\); return; \}/);
  assert.match(HOME, /<textarea id="stAsk" class="ld-field st-field"/); assert.strictEqual((HOME.match(/id="stAsk"/g) || []).length, 1, 'one field');
  assert.strictEqual((HOME.match(/class="st-go"/g) || []).length, 1, 'one gold button');
});

/* ---------- the server's side of it (not deployed: TICKETS.md LS-STUDIO-REMIX-SERVER) ---------- */
const strip = require('node:module').stripTypeScriptTypes, { ownAi } = require('./lib-own-ai.cjs');
const json = (b, s) => new Response(JSON.stringify(b), { status: s || 200, headers: { 'Content-Type': 'application/json' } });
function server(answer) {
  const env = { SUPABASE_URL: 'https://sb.test', SUPABASE_ANON_KEY: 'anon-key', SUPABASE_SERVICE_ROLE_KEY: 'service-key', GEMINI_API_KEY: 'g-key' };
  let handler = null; const prompts = [];
  /* 30 Dec 2026 (DECISIONS.md "the Creator Studio has no AI of its own"): the person's own assistant writes. Before: Gemini. */
  const own = ownAi((a) => { prompts.push(a.prompt); return { texts: answer || ['nobody warned me about sunday meal prep', 'i stopped skipping breakfast\nand my evenings got calmer'] }; });
  const c = vm.createContext({ Deno: { env: { get: k => env[k] }, serve: f => { handler = f; } }, fetch: async (u, init) => { u = String(u); const mine = await own.route(u, init); if (mine) return mine; assert.ok(!u.includes('googleapis'), 'no other AI is asked');
    if (u.endsWith('/auth/v1/user')) return json({ id: '00000000-0000-4000-8000-000000000001', email: 'o@example.invalid', app_metadata: {} });
    if (u.endsWith('/rpc/is_app_owner')) return json(true); if (u.endsWith('/rpc/ai_take')) return json('ok');
    return json({}, 404); },
    Response, Request, Headers, URLSearchParams, URL, TextEncoder, TextDecoder, AbortController, setTimeout, clearTimeout, atob, btoa, console: { error() { }, log() { }, warn() { } } });
  /* changed 9 Dec 2026: studio-ai imports its writer (./write.ts); edgeSource puts local imports in place */
  vm.runInContext(require('./lib-edge-source.cjs').edgeSource('supabase/functions/studio-ai/index.ts'), c);
  return { prompts, call: async body => { const r = await handler(new Request('https://fn.test/x', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' }, body: JSON.stringify(Object.assign(own.name(), body)) })); return { status: r.status, body: await r.json() }; } };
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
/* changed 10 Dec 2026 (owner message 13): the Ideas page and the AI chat are gone; every empty state on the one screen says in words what
   is missing, and a non-member's Write opens the Members page */
test('walk fixes: decimals stay in one note, notes start under the hook, empty states have words, Write says why without membership', () => {
  const h = plain(C.hookNotes('my 2.5 hour lunch break was actually a nap. then I cooked.'));
  assert.strictEqual(h.hook, 'my 2.5 hour lunch break was actually a nap.'); assert.deepStrictEqual(h.notes.split('\n'), ['• then I cooked']);
  assert.deepStrictEqual(plain(C.hookNotes('top line\nI slept 7.5 hours. Then I ate.')).notes.split('\n'), ['• I slept 7.5 hours', '• Then I ate']);
  assert.match(SP, /function NP\(\) \{ var p = \(A && A\.spNotesPos\) \|\| \{\}, hy = POS\(\)\.y; return \{x: p\.x != null \? \+p\.x : 0\.06, y: p\.y != null \? \+p\.y : \(hy < 0\.5 \? Math\.min\(0\.6, hy \+ 0\.17\) : 0\.1\),/);
  assert.match(PAINT, /\(tx\.length \? '<div class="st-cards">' \+ tx\.slice\(0, 9\)\.map\(cardHTML\)\.join\(''\) \+ '<\/div>' : '<div class="ld-card ld-card--flat st-empty st-empty-talk"><p>' \+ esc\(t\('talkEmpty'\)\) \+ '<\/p><\/div>'\)/);
  /* 30 Dec 2026: the button is mint in the app, so it is named by its size. Before: gold / golden / dorado */ const [en, de, es] = three(HOME, 'talkEmpty'); assert.match(en, /big button below/); assert.match(de, /unten auf den großen Knopf/); assert.match(es, /botón grande de abajo/);
  assert.match(R('studio/member.js'), /ml-go ld-btn ld-btn--primary ld-btn--block/, 'the Members page has the one gold button');
});
