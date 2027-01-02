/* A new person's first minute in the Studio (10 Dec 2026, Emmanuel: "Creator Studio is even confusing to me ... design it so it makes
   sense for new people seeing it for the first time ... less effort, more efficiency").
   - "Sign in or register" in the Studio lands on the account form, with one line that says they go straight back (not on the health
     app's start screen), and door-return.js takes them back.
   - Under the tabs one line says what the open tab is for (changed 10 Dec 2026, owner message 13: no tabs; each row says it).
   - The Agent file is the owner's tool (the server answers nobody else), so nobody else gets a tab that only says "private".
   - The owner's AI page no longer says the whole AI is free.
   The Clip screen's own first steps are pinned in studio-chat.test.cjs ("first time: ..."). */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const APP = R('index.html'), PAGE = R('studio/index.html'), MEM = R('studio/member.js'), USE = R('studio/ai-use.js');

function fromStudio(store, now) {
  const src = /function fromStudio\(\)\{[^\n]*\}\n/.exec(APP);
  assert.ok(src, 'fromStudio() is one line in index.html');
  const ctx = { localStorage: { getItem: k => (k in store ? store[k] : null) }, JSON, String, Date: { now: () => now } };
  return vm.runInNewContext(src[0] + 'fromStudio()', ctx);
}
const NOW = 1800000000000, U = 'https://therealetm.github.io/lowispike/studio/?v=abc#x';

test('from the Studio: a fresh return note opens the account form, an old one or another page does not', () => {
  assert.strictEqual(fromStudio({ 'lowi.door.return': JSON.stringify({ u: U, at: NOW - 60 * 1000 }) }, NOW), true);
  assert.strictEqual(fromStudio({ 'lowi.door.return': JSON.stringify({ u: U, at: NOW - 16 * 60 * 1000 }) }, NOW), false, 'older than door-return.js keeps it');
  assert.strictEqual(fromStudio({ 'lowi.door.return': JSON.stringify({ u: 'https://therealetm.github.io/lowispike/affiliates/', at: NOW }) }, NOW), false);
  assert.strictEqual(fromStudio({}, NOW), false);
  assert.strictEqual(fromStudio({ 'lowi.door.return': '{not json' }, NOW), false);
});

test('from the Studio: the app boots on the account form and says they go straight back, in three languages', () => {
  /* changed 20 Dec 2026 (one-door): the account form is the one sign-up sheet now. Sent by the Studio it opens by itself, with the line
     "Open the Studio" and "you go straight back", in three languages (one-door.js) */
  assert.match(APP, /else if \(fromStudio\(\)\) auto = \{why:"studio"\};/);
  assert.match(APP, /const why = o && o\.why \? o\.why : view === "signin" \? "signin" : fromStudio\(\) \? "studio" : "start";/);
  { const OD = require('../one-door.js');
    assert.deepStrictEqual(OD.WHY.studio, ['Open the Studio', 'Das Studio öffnen', 'Abrir el Studio']);
    assert.deepStrictEqual(OD.TX.subStudio, ['Free. You go straight back to the Studio.', 'Kostenlos. Danach geht es direkt zurück ins Studio.', 'Gratis. Después vuelves directo al Studio.']);
    assert.match(R('one-door.js'), /o\.why === 'studio' \? 'subStudio'/); }
  /* the same 15 minutes door-return.js keeps the note */
  assert.match(R('door-return.js'), /TTL = 15 \* 60 \* 1000/); assert.match(APP, /Date\.now\(\) - \(\+j\.at \|\| 0\) < 15 \* 60 \* 1000/);
});

test('the Studio\'s sign-in sheet no longer asks to open the link again: you come straight back', () => {
  assert.match(MEM, /sBody: \['It’s free\. You come straight back here after\.', 'Das ist kostenlos\. Danach bist du direkt wieder hier\.', 'Es gratis\. Después vuelves directo aquí\.'\]/);
  assert.doesNotMatch(MEM, /open this link again|Öffne danach diesen Link|abre este enlace de nuevo/);
  assert.match(MEM, /localStorage\.setItem\('lowi\.door\.return', JSON\.stringify\(\{u: location\.href, at: Date\.now\(\)\}\)\)/);
});

test('one line under the tabs says what the open tab is for (Swipe file, Agent file), in three languages', () => {
  /* changed 10 Dec 2026 (owner message 13: one Studio screen, DECISIONS.md "10 Dec 2026: the Studio is one screen"): no tabs; each page is a
     row on the one screen whose second line says what it is for, in three languages */
  const HM = R('studio/home.js');
  assert.doesNotMatch(PAGE, /id="tabsub"|class="tabs"|subSwipe: \[/);
  assert.match(HM, /rSwipe: \['Swipe file', 'Swipe-Datei', 'Archivo de swipe'\], rSwipeS: \['Viral videos it learns from', 'Virale Videos, von denen sie lernt', 'Vídeos virales de los que aprende'\]/);
  assert.match(HM, /rAgent: \['Agent file', 'Agent-Datei', 'Archivo de agente'\], rAgentS: \['Your prompts for other AIs', 'Deine Prompts für andere KIs', 'Tus prompts para otras IA'\]/);
  assert.match(HM, /row\('swipe', 'swipe', t\('rSwipe'\), t\('rSwipeS'\)\)/);
});

test('the Agent tab is the owner\'s: hidden for everyone else, who is never left on it; the server still decides', () => {
  /* changed 10 Dec 2026 (owner message 13: one Studio screen ...): the Agent file is a row only the owner gets */
  const HM = R('studio/home.js');
  /* 30 Dec 2026: the monthly price is the owner's first row (priceRow) */ /* 31 Dec 2026 (the shop, DECISIONS.md "the app is the shop"): "Shop and sellers" stands after the price. Before: priceRow() + row('agent' */ assert.match(HM, /if \(owner\(\)\) h \+= priceRow\(\) \+ inviteRow\(\) \+ shopRow\(\) \+ row\('agent', 'agent', t\('rAgent'\), t\('rAgentS'\)\)/);
  assert.match(PAGE, /function ownerTab\(on\) \{ D\.body\.classList\.toggle\('is-owner', !!on\);/);
  assert.match(PAGE, /OWNER = !!\(r && r\.data === true\); ownerTab\(OWNER\); if \(window\.StudioHome\) StudioHome\.repaint\('owner'\);/);
  assert.match(PAGE, /if \(!has\) \{ AGS = 'locked'; ownerTab\(false\); return render\(\); \}/, 'signed out: no Agent file');
  assert.match(PAGE, /if \(TAB === 'agent' && AGS === 'locked' && !OWNER\) TAB = 'swipe';/);
  /* remembered on the phone only so the row is there at once; it needs a sign-in too and decides nothing */
  assert.match(PAGE, /if \(localStorage\.getItem\('lowi\.studio\.own'\) && localStorage\.getItem\('lowi\.auth'\)\) D\.body\.classList\.add\('is-owner'\);/);
  assert.match(R('supabase/proposals/agent_client_links_20261203.sql'), /if not coalesce\(public\.is_app_owner\(\), false\) then return jsonb_build_object\('status', 'locked'\); end if;/);
  assert.doesNotMatch(PAGE, /data-tab="agent"/, 'no tab left');
});

/* rewritten 30 Dec 2026 (DECISIONS.md "the Creator Studio has no AI of its own"): the Creator Studio uses none of the app's AI, so the second
   sentence says that. Before: "AI pictures and AI videos are not free: ... 1 a picture, 20 a video", with the server's prices. */
test('the owner\'s AI page says what the app\'s AI costs (nothing, the free tier) and that the Creator Studio uses almost none of it (the small instant things are the exception)', () => {
  assert.match(USE, /cost: \['Text AI costs €0: it is Google’s free Gemini tier/);
  assert.match(USE, /'Text-KI kostet 0 €: /); assert.match(USE, /'La IA de texto cuesta 0 €: /);
  /* the same night, joined with "instant things: the app's own AI again": the big things are the member's own assistant's, the small instant ones run on Gemini. Before: "uses almost none of this", with the meal photo as the one exception. */
  assert.match(USE, /media: \['The Creator Studio: pictures, videos and voices are made by each member’s own AI assistant, [^']*what is on a meal photo\) run on Gemini, [^']+',\s+'Das Creator Studio: [^']+Gemini, [^']+',\s+'El Creator Studio: [^']+Gemini, [^']+'\]/);
  assert.doesNotMatch(USE, /1 a picture, 20 a video/);
  /* and that is true: no function of the Studio holds the app's key or Google's address; helper.ts does, for all of them */
  for (const f of ['studio-ai/index.ts', 'studio-ai/run.ts', 'studio-ai/engine.ts', 'knowledge/index.ts', 'knowledge-voice/index.ts', 'studio-mcp/index.ts', 'tx/index.ts']) assert.doesNotMatch(R('supabase/functions/' + f), /generativelanguage|GEMINI_API_KEY|FAL_KEY/, f);
  assert.doesNotMatch(R('supabase/functions/ai-media/index.ts'), /generativelanguage|GEMINI_API_KEY|FAL_KEY/, 'ai-media'); assert.match(R('supabase/functions/ai-media/helper.ts'), /hEnv\("GEMINI_API_KEY"\)/);
});
