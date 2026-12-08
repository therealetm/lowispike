/* A new person's first minute in the Studio (10 Dec 2026, Emmanuel: "Creator Studio is even confusing to me ... design it so it makes
   sense for new people seeing it for the first time ... less effort, more efficiency").
   - "Sign in or register" in the Studio lands on the account form, with one line that says they go straight back (not on the health
     app's start screen), and door-return.js takes them back.
   - Under the tabs one line says what the open tab is for.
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
  assert.match(APP, /if \(needsGate\(\)\) showGate\(fromStudio\(\) \? "signup" : "home"\);/);
  assert.match(APP, /fromStudio\(\) \? \(up \? "For the Studio\. You go straight back after\." : "Sign in and you go straight back to the Studio\."\) : up \? /);
  assert.match(APP, /\["For the Studio\. You go straight back after\.", "Für das Studio\. Danach geht es direkt zurück\.", "Para el Studio\. Después vuelves directo\."\]/);
  assert.match(APP, /\["Sign in and you go straight back to the Studio\.", "Melde dich an, dann geht es direkt zurück ins Studio\.", "Inicia sesión y vuelves directo al Studio\."\]/);
  /* the same 15 minutes door-return.js keeps the note */
  assert.match(R('door-return.js'), /TTL = 15 \* 60 \* 1000/); assert.match(APP, /Date\.now\(\) - \(\+j\.at \|\| 0\) < 15 \* 60 \* 1000/);
});

test('the Studio\'s sign-in sheet no longer asks to open the link again: you come straight back', () => {
  assert.match(MEM, /sBody: \['It’s free\. You come straight back here after\.', 'Das ist kostenlos\. Danach bist du direkt wieder hier\.', 'Es gratis\. Después vuelves directo aquí\.'\]/);
  assert.doesNotMatch(MEM, /open this link again|Öffne danach diesen Link|abre este enlace de nuevo/);
  assert.match(MEM, /localStorage\.setItem\('lowi\.door\.return', JSON\.stringify\(\{u: location\.href, at: Date\.now\(\)\}\)\)/);
});

test('one line under the tabs says what the open tab is for (Swipe file, Agent file), in three languages', () => {
  assert.match(PAGE, /<p class="tabsub" id="tabsub" hidden><\/p>\n  <div class="row">/);
  assert.match(PAGE, /subSwipe: \['Videos that worked: tap one to see why\. Make your own in Profile\.', 'Videos, die funktioniert haben: [^']+', 'Vídeos que funcionaron: [^']+'\]/);
  assert.match(PAGE, /subAgent: \['The prompts your clients’ agents read\. [^']+', 'Die Prompts, die die Agenten deiner Kunden lesen\. [^']+', 'Los prompts que leen los agentes de tus clientes\. [^']+'\]/);
  /* not while editing, searching or inside a playlist; Profile and Knowledge say it themselves */
  assert.match(PAGE, /var tk = !EDIT && !Q && !PL && \(TAB === 'swipe' \|\| TAB === 'agent'\) \? TAB : ''; ts\.hidden = !tk;/);
  assert.match(PAGE, /\.tabsub\{margin:-2px 4px 10px;color:var\(--dim\);font-size:13px;line-height:1\.35\}/);
});

test('the Agent tab is the owner\'s: hidden for everyone else, who is never left on it; the server still decides', () => {
  assert.match(PAGE, /body:not\(\.is-owner\) \.tabs button\[data-tab=agent\]\{display:none\}/);
  assert.match(PAGE, /function ownerTab\(on\) \{ D\.body\.classList\.toggle\('is-owner', !!on\);/);
  assert.match(PAGE, /OWNER = !!\(r && r\.data === true\); ownerTab\(OWNER\);/);
  assert.match(PAGE, /if \(!has\) \{ AGS = 'locked'; ownerTab\(false\); return render\(\); \}/, 'signed out: no Agent tab');
  assert.match(PAGE, /if \(TAB === 'agent' && AGS === 'locked' && !OWNER\) TAB = 'swipe';/);
  /* remembered on the phone only so the tab is there at once; it needs a sign-in too and decides nothing */
  assert.match(PAGE, /if \(localStorage\.getItem\('lowi\.studio\.own'\) && localStorage\.getItem\('lowi\.auth'\)\) D\.body\.classList\.add\('is-owner'\);/);
  assert.match(R('supabase/proposals/agent_client_links_20261203.sql'), /if not coalesce\(public\.is_app_owner\(\), false\) then return jsonb_build_object\('status', 'locked'\); end if;/);
  /* the tab itself stays in the page for the owner */
  assert.match(PAGE, /<button role="tab" data-tab="agent" aria-selected="false"><\/button>/);
});

test('the owner\'s AI page says which part is free (texts) and which part Google charges (pictures, videos)', () => {
  assert.match(USE, /cost: \['Text AI costs €0: it is Google’s free Gemini tier/);
  assert.match(USE, /'Text-KI kostet 0 €: /); assert.match(USE, /'La IA de texto cuesta 0 €: /);
  assert.match(USE, /media: \['AI pictures and AI videos are not free: [^']+',\s+'KI-Bilder und KI-Videos sind nicht gratis: [^']+',\s+'Las imágenes y los vídeos con IA no son gratis: [^']+'\]/);
  /* the prices said there are the server's */
  const fn = R('supabase/functions/ai-media/index.ts');
  assert.match(fn, /const VIDEO_PRICE = 20;/); assert.match(fn, /pay\(me\.uid, 1\)/); assert.match(USE, /1 a picture, 20 a video/);
});
