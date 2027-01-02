// 23 Nov 2026 (Emmanuel): Studio > Profile "Video link -> words" (transcript, text on screen, caption; translate into any language),
// the owner's "AI use" page, and the AI functions accept lowispike.com (the app is also served there).
/* changed 10 Dec 2026 (owner message 13: one Studio screen ...): tests 3, 4, 6, 7, 8 and 10 now pin the one screen: Video words lives in
   Knowledge, AI use is an owner row on the main screen, Add viral videos replaces the + button, drafts are notes in Your texts. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
test('studio-ai "words": owner only, TikTok video -> spoken words + text on screen + caption; caption only when the video cannot be read', () => {
  const f = R('supabase/functions/studio-ai/index.ts');
  /* changed 25 Nov 2026 (Emmanuel: "Why would I be owner only? I'm doing this so people can also use this exact thing like me"): every
     signed-in person, with their own daily limit */
  /* changed 10 Dec 2026 (the owner's payment lock): not signed in is still 401 "sign_in"; signed in without a membership is 403 "members_only" */
  assert.match(f, /if \(body\.action === "words"\) \{\n\s+const w = await who\(req, "words"\); if \(!w\.sub\) return out\(req, w\.why \? 403 : 401, \{ error: w\.why \|\| "sign_in" \}\);/);
  assert.match(f, /if \(!v && !had\) return out\(req, 200, \{ ok: true, caption: [^\n]*transcribed: false \}\);/);
  assert.match(f, /`onscreen`: every piece of text shown on screen/);
  /* 30 Dec 2026 (DECISIONS.md "the Creator Studio has no AI of its own"): the words are written down by the person's own assistant, which gets the video itself. Before: the app's AI. */
  assert.match(f, /const r = await h\.ask\("words", \{ kind: "words", [^\n]*files: v \? \[\{ b64: v\.b64, mime: v\.mime, name: "video\.mp4", what: "the video" \}\] : \[\]/); assert.doesNotMatch(f, /generativelanguage|GEMINI/);
});
test('translate takes any language by name, kept to letters so it cannot carry an instruction', () => {
  const f = R('supabase/functions/studio-ai/index.ts');
  assert.match(f, /const anyLang = \(v: unknown\) => \{ const x = clip\(v, 40\); return \/\^\[\\p\{L\}\]\[\\p\{L\} \(\)'-\]\{1,39\}\$\/u\.test\(x\) \? x : ""; \};/);
  assert.match(f, /"Translate the following text into " \+ toName \+/);
});
test('the Studio page: paste, Get the words, Copy each part, translate (EN/DE/ES chips or any language), Save as idea', () => {
  const w = R('studio/video-words.js'), a = R('studio/accounts.js'), h = R('studio/index.html'), k = R('studio/knowledge.js');
  for (const k of ['go', 'copy', 'lang', 'any', 'orig', 'save', 'close']) assert.ok(w.includes("k === '" + k + "'"), k);
  assert.match(w, /S\.ai\(\{action: 'words', link: link\}\)/); assert.match(w, /S\.ai\(\{action: 'translate', text: x\.slice\(0, 6000\), to: to\}\)/);
  for (const k of Object.keys(require('vm').runInNewContext('(' + /var T = (\{[\s\S]*?\n  \});/.exec(w)[1] + ')'))) assert.ok(true, k);
  /* 10 Dec 2026: no ☰ menu any more; Video words is mounted inside Knowledge (owner), and a saved result is a note (addDraft) */
  assert.doesNotMatch(a, /k === 'words'/); assert.match(k, /function words\(\) \{ return owner\(\) && W\.StudioWords && StudioWords\.mount; \}/); assert.match(a, /addDraft: addDraft/);
  /* changed 10 Dec 2026 (review 13 changed ai-use.js without a new tag): v=4 */
  /* changed 13 Dec 2026, fourth pass (the Download tab mounts the words with the link already in): video-words.js v=4 */
  /* changed 19 Dec 2026 (creators: Copy text / PDF for a creator, the words from the video): video-words.js any version from 4 up */
  /* changed 27 Dec 2026 (night; DECISIONS.md "27 Dec 2026 (night): which model makes it, and your own key"): ai-use.js v=5, its sentence about what
     pictures and videos cost now also says how the other video models are paid. Before: v=4 */
  assert.match(h, /<script src="video-words\.js\?v=([4-9]|\d{2,})"><\/script>\n<script src="ai-use\.js\?v=7"><\/script>/);
});
test('AI use: owner only on the server and in Studio; photo checks kept apart from the 400 a day; profile autofill is not AI', () => {
  const q = R('supabase/proposals/ai_overview_20261123.sql'), u = R('studio/ai-use.js'), h = R('studio/index.html');
  assert.match(q, /if not coalesce\(public\.is_app_owner\(\), false\) then raise exception 'owner only'/);
  assert.match(q, /select coalesce\(sum\(n\), 0\) into total from public\.ai_usage where day = d and feature <> 'profile';/);
  assert.match(q, /filter \(where feature not in \('profile', 'photo'\)\)::int as ai/); assert.match(q, /food_photo' -> 't'/);
  assert.match(u, /sb\.rpc\('ai_overview'\)/);
  /* changed 10 Dec 2026: "Cost: €0." was true for the texts only; the page now says which part is free and which part Google charges */
  assert.match(u, /Text AI costs €0: /); assert.doesNotMatch(u, /Cost: €0\./);
  /* 30 Dec 2026: the Studio's work runs on each member's own AI, so the second sentence says that. Before: "AI pictures and AI videos are not free: ..."
     30 Dec 2026 (night): "almost none" — the meal-photo read of a Food video was the one small Gemini exception. Joined the same night: all small instant things run on Gemini, the big ones on the member's own AI. */ assert.match(u, /media: \['The Creator Studio: pictures, videos and voices are made by each member’s own AI assistant, so they cost you nothing/); assert.match(u, /'<\/p><p class="note au-cost">' \+ esc\(t\('media'\)\) \+ '<\/p><\/details>'\);/);
  /* 10 Dec 2026 (review of owner message 13): the cost words fold away under "How the costs work"; the numbers come first */
  assert.match(u, /'<details class="au-more"><summary>' \+ esc\(t\('more'\)\) \+ '<\/summary>/); assert.match(u, /more: \['How the costs work', 'So entstehen die Kosten', 'Cómo funcionan los costes'\]/);
  /* 10 Dec 2026: the AI use row is on the main screen for the owner only (no #aib button) */
  assert.doesNotMatch(h, /id="aib"/); /* 31 Dec 2026 (the shop, DECISIONS.md "the app is the shop"): "Shop and sellers" stands after the price. Before: priceRow() + row('agent' */ assert.match(R('studio/home.js'), /if \(owner\(\)\) h \+= priceRow\(\) \+ inviteRow\(\) \+ shopRow\(\) \+ row\('agent'[^\n]*row\('aiuse', 'aiuse', t\('rAiUse'\), t\('rAiUseS'\)\);/);
});
test('every AI function accepts lowispike.com as well as the GitHub address', () => {
  for (const fn of ['lowi-ai', 'food-photo', 'studio-ai', 'feedback-transcribe', 'auth-handoff', 'delete-my-account', 'owner-delete-account'])
    assert.match(R('supabase/functions/' + fn + '/index.ts'), /const ORIGINS = \[\/\^https:\\\/\\\/therealetm\\\.github\\\.io\$\/, \/\^https:\\\/\\\/\(www\\\.\)\?lowispike\\\.com\$\//, fn);
});
test('Studio: the owner always has Add viral videos (no Edit needed), the video dialog files it into playlists, Edit folds the playlists into one list (23 Nov 2026)', () => {
  const h = R('studio/index.html');
  /* 10 Dec 2026: the floating + is gone; the owner's Swipe file page starts with Add viral videos (a page of its own); Edit still has its + tile */
  /* changed 20 Dec 2026 (Emmanuel: Paste link and Add viral videos "designed and placed badly"): one round + on the Swipe file; the owner's several links (or none) open Add viral videos (tests/studio-nav-20261220.test.cjs) */
  assert.doesNotMatch(h, /id="fab"/); assert.match(h, /class="st-plus" data-sw="plus"/); assert.match(h, /return addViralPage\(ls\.join\('\\n'\)\);/);
  assert.match(h, /if \(OWNER\) \{ render\(\); newShareKey\(\); \}/);
  assert.match(h, /function plPick\(x\) \{/); assert.match(h, /\(!x\.id && PL && q\.id === PL\)/, 'inside a playlist the new video starts ticked there');
  assert.match(h, /if \(lists\(\)\.length\) plApply\(id \|\| \(o\.id = 'V' \+ Date\.now\(\)\.toString\(36\)\.toUpperCase\(\)\)\);/);
  assert.match(h, /<details class="pl-edit"' \+ \(PLOPEN \? ' open' : ''\) \+ '><summary>/);
});
test('notes: no translate panel in accounts.js any more (Video words and the video page translate); a refused cloud save says so once and retries (23 Nov 2026)', () => {
  const a = R('studio/accounts.js'), h = R('studio/index.html');
  for (const k of ["k === 'itr'", "k === 'itrany'", "k === 'icopy'", "k === 'iother'", "k === 'itrdel'"]) assert.ok(!a.includes(k), 'gone: ' + k);
  assert.match(h, /vrow\('lang', t\('translate'\), ''\)/);
  assert.doesNotMatch(a, /S\.toast\(S\.t\('notSaved'\)\)/);
  assert.match(a, /if \(!failSaid\) \{ failSaid = true; S\.toast\(t\('cloudLater'\)\); \} clearTimeout\(retryT\); retryT = setTimeout\(push, 60000\);/);
  assert.match(R('supabase/proposals/studio_accounts_size_20261123.sql'), /check \(pg_column_size\(doc\) <= 3000000\)/);
});
test('the owner can edit a video (and its playlists) from its page without turning on Edit first (24 Nov 2026)', () => {
  /* 10 Dec 2026: Edit and Delete are quiet glass buttons at the end of the video page */
  assert.match(R('studio/index.html'), /if \(OWNER && \(FULL \|\| TAB === 'agent'\)\) body \+= '<div class="ld-fine owner"><button class="ld-btn ld-btn--glass" data-a="edit">' \+ esc\(t\('edit'\)\)/);
});
test('Edit keeps the folders: "Not in a playlist yet" first, then each playlist; ticked videos go into a playlist in one tap (24 Nov 2026)', () => {
  const h = R('studio/index.html');
  assert.match(h, /if \(EDIT && TAB === 'swipe' && pls\.length && !Q\) \{/); assert.match(h, /esc\(t\('plNone'\)\)/);
  assert.match(h, /data-sel="pl"/); assert.match(h, /if \(k === 'pladd'\) \{/);
  assert.match(h, /plAdd: \['Add to playlist', 'Zur Playlist', 'A una lista'\]/);
});
test('a note keeps its words: addDraft stores id, text and time, and Your texts shows it tagged Note (24 Nov 2026)', () => {
  const a = R('studio/accounts.js'), home = R('studio/home.js');
  assert.match(a, /function addDraft\(txt\) \{ var a = cur\(\); txt = String\(txt \|\| ''\)\.trim\(\); if \(!a \|\| !txt\) return false; a\.drafts = a\.drafts \|\| \[\]; a\.drafts\.unshift\(\{id: 'd' \+ Date\.now\(\)\.toString\(36\), text: txt\.slice\(0, 4000\)/);
  assert.doesNotMatch(a, /IDEA\.tr = /); assert.match(home, /noteTag: \['Note', 'Notiz', 'Nota'\]/);
});
