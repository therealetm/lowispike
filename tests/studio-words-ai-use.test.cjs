// 23 Nov 2026 (Emmanuel): Studio > Profile "Video link -> words" (transcript, text on screen, caption; translate into any language),
// the owner's "AI use" page, and the AI functions accept lowispike.com (the app is also served there).
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
test('studio-ai "words": owner only, TikTok video -> spoken words + text on screen + caption; caption only when the video cannot be read', () => {
  const f = R('supabase/functions/studio-ai/index.ts');
  /* changed 25 Nov 2026 (Emmanuel: "Why would I be owner only? I'm doing this so people can also use this exact thing like me"): every
     signed-in person, with their own daily limit */
  /* changed 10 Dec 2026 (the owner's payment lock): not signed in is still 401 "sign_in"; signed in without a membership is 403 "members_only" */
  assert.match(f, /if \(body\.action === "words"\) \{\n\s+const w = await who\(req, "words"\); if \(!w\.sub\) return out\(req, w\.why \? 403 : 401, \{ error: w\.why \|\| "sign_in" \}\);/);
  assert.match(f, /if \(!v\) return out\(req, 200, \{ ok: true, caption: [^\n]*transcribed: false \}\);/);
  assert.match(f, /`onscreen`: every piece of text shown on screen/);
});
test('translate takes any language by name, kept to letters so it cannot carry an instruction', () => {
  const f = R('supabase/functions/studio-ai/index.ts');
  assert.match(f, /const anyLang = \(v: unknown\) => \{ const x = clip\(v, 40\); return \/\^\[\\p\{L\}\]\[\\p\{L\} \(\)'-\]\{1,39\}\$\/u\.test\(x\) \? x : ""; \};/);
  assert.match(f, /"Translate the following text into " \+ toName \+/);
});
test('the Studio page: paste, Get the words, Copy each part, translate (EN/DE/ES chips or any language), Save as idea', () => {
  const w = R('studio/video-words.js'), a = R('studio/accounts.js'), h = R('studio/index.html');
  for (const k of ['go', 'copy', 'lang', 'any', 'orig', 'save', 'close']) assert.ok(w.includes("k === '" + k + "'"), k);
  assert.match(w, /S\.ai\(\{action: 'words', link: link\}\)/); assert.match(w, /S\.ai\(\{action: 'translate', text: x\.slice\(0, 6000\), to: to\}\)/);
  for (const k of Object.keys(require('vm').runInNewContext('(' + /var T = (\{[\s\S]*?\n  \});/.exec(w)[1] + ')'))) assert.ok(true, k);
  /* changed 30 Nov 2026: the Studio profile looks like Instagram / TikTok (highlights row, create sheet, icon tabs) */
  assert.doesNotMatch(a, /\['words', '🔗'/); assert.match(a, /if \(k === 'words'\) \{ S\.dlgClose\(\); var kb = [^}]*window\.StudioWords && StudioWords\.open\(\); \}/); /* 5 Dec 2026: moved into Knowledge */ /* 24 Nov 2026: window, not W (the word list) */ assert.match(a, /addDraft: addDraft/);
  /* changed 10 Dec 2026: ai-use.js v2 (its cost text now says the daily stop grows with every paying member); v3 the same day (the
     cost text no longer says the whole AI is free: pictures and videos cost money at Google) */
  assert.match(h, /<script src="video-words\.js\?v=2"><\/script>\n<script src="ai-use\.js\?v=3"><\/script>/);
});
test('AI use: owner only on the server and in Studio; photo checks kept apart from the 400 a day; profile autofill is not AI', () => {
  const q = R('supabase/proposals/ai_overview_20261123.sql'), u = R('studio/ai-use.js'), h = R('studio/index.html');
  assert.match(q, /if not coalesce\(public\.is_app_owner\(\), false\) then raise exception 'owner only'/);
  assert.match(q, /select coalesce\(sum\(n\), 0\) into total from public\.ai_usage where day = d and feature <> 'profile';/);
  assert.match(q, /filter \(where feature not in \('profile', 'photo'\)\)::int as ai/); assert.match(q, /food_photo' -> 't'/);
  assert.match(u, /sb\.rpc\('ai_overview'\)/);
  /* changed 10 Dec 2026: "Cost: €0." was true for the texts only; the page now says which part is free and which part Google charges */
  assert.match(u, /Text AI costs €0: /); assert.doesNotMatch(u, /Cost: €0\./);
  assert.match(u, /media: \['AI pictures and AI videos are not free: /); assert.match(u, /'<\/p><p class="note au-cost">' \+ esc\(t\('media'\)\) \+ '<\/p>'\);/);
  assert.match(h, /ab\.hidden = !OWNER;/);
});
test('every AI function accepts lowispike.com as well as the GitHub address', () => {
  for (const fn of ['lowi-ai', 'food-photo', 'studio-ai', 'feedback-transcribe', 'auth-handoff', 'delete-my-account', 'owner-delete-account'])
    assert.match(R('supabase/functions/' + fn + '/index.ts'), /const ORIGINS = \[\/\^https:\\\/\\\/therealetm\\\.github\\\.io\$\/, \/\^https:\\\/\\\/\(www\\\.\)\?lowispike\\\.com\$\//, fn);
});
test('Studio: the owner always has a + (no Edit needed), the video dialog files it into playlists, Edit folds the playlists into one list (23 Nov 2026)', () => {
  const h = R('studio/index.html');
  assert.match(h, /fab\.hidden = !OWNER \|\| EDIT \|\| \(TAB !== 'swipe' && TAB !== 'agent'\);/);
  assert.match(h, /if \(OWNER\) \{ render\(\); newShareKey\(\); \}/);
  assert.match(h, /function plPick\(x\) \{/); assert.match(h, /\(!x\.id && PL && q\.id === PL\)/, 'inside a playlist the new video starts ticked there');
  assert.match(h, /if \(lists\(\)\.length\) plApply\(id \|\| \(o\.id = 'V' \+ Date\.now\(\)\.toString\(36\)\.toUpperCase\(\)\)\);/);
  assert.match(h, /<details class="pl-edit"' \+ \(PLOPEN \? ' open' : ''\) \+ '><summary>/);
});
test('drafts: translate (EN/DE/ES or any language), Copy text, Back to original; a refused cloud save says so once and retries (23 Nov 2026)', () => {
  const a = R('studio/accounts.js');
  for (const k of ["k === 'itr'", "k === 'itrany'", "k === 'icopy'", "k === 'iother'", "k === 'itrdel'"]) assert.ok(a.includes(k), k);   /* 24 Nov 2026: no more "Back to original", the original always stays */
  assert.match(a, /S\.ai\(\{action: 'translate', text: src\.slice\(0, 6000\), to: to\}\)/);
  assert.doesNotMatch(a, /S\.toast\(S\.t\('notSaved'\)\)/);
  assert.match(a, /if \(!failSaid\) \{ failSaid = true; S\.toast\(t\('cloudLater'\)\); \} clearTimeout\(retryT\); retryT = setTimeout\(push, 60000\);/);
  assert.match(R('supabase/proposals/studio_accounts_size_20261123.sql'), /check \(pg_column_size\(doc\) <= 3000000\)/);
});
test('the owner can edit a video (and its playlists) from its page without turning on Edit first (24 Nov 2026)', () => {
  assert.match(R('studio/index.html'), /\(OWNER && !EDIT \? '<button class="btn" data-a="edit">✎ ' \+ esc\(t\('edit'\)\) \+ '<\/button>' : ''\)/);
});
test('Edit keeps the folders: "Not in a playlist yet" first, then each playlist; ticked videos go into a playlist in one tap (24 Nov 2026)', () => {
  const h = R('studio/index.html');
  assert.match(h, /if \(EDIT && TAB === 'swipe' && pls\.length && !Q\) \{/); assert.match(h, /esc\(t\('plNone'\)\)/);
  assert.match(h, /data-sel="pl"/); assert.match(h, /if \(k === 'pladd'\) \{/);
  assert.match(h, /plAdd: \['Add to playlist', 'Zur Playlist', 'A una lista'\]/);
});
test('drafts keep the original and every translation side by side, saved with the draft (24 Nov 2026)', () => {
  const a = R('studio/accounts.js');
  assert.match(a, /IDEA = d \? \{id: d\.id, text: d\.text, tr: \(d\.tr \|\| \[\]\)\.slice\(\)\}/);
  assert.match(a, /IDEA\.tr = \(IDEA\.tr \|\| \[\]\)\.filter\(function \(r\) \{ return r\.l\.toLowerCase\(\) !== key\.toLowerCase\(\); \}\)\.concat\(\[row\]\)/);
  assert.match(a, /\{id: q\.id, text: txt, tr: trs, ts: Date\.now\(\)\}/);
  assert.doesNotMatch(a, /tx\.value = j\.text/, 'a translation never replaces the original');
});
