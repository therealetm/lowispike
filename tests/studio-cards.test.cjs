/* Studio (21 Nov 2026): all 42 cards stay complete, one source (studio/cards.json) drives the page, For You opens it. */
/* changed 10 Dec 2026 (owner message 13: one Studio screen ...): no tab bar and no share button in a top bar; Swipe file and Agent file are
   rows that open pages, Share profile is on the Accounts page, the video page rows are data-a buttons (vrow). Tests 38, 39, 41, 42 pin that. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const R = p => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
const D = JSON.parse(R('studio/cards.json'));
const ids = D.cards.map(c => c.id);
test('public cards.json holds only the 23 swipe cards W1-W23 (3 Dec 2026: the Agent file moved behind the server)', () => {
  assert.deepStrictEqual(ids, [...Array(23)].map((_, i) => 'W' + (i + 1)));
});
test('Agent file is private: cards table and client links locked by RLS, only hashed link keys, paid check on the server', () => {
  const q = R('supabase/proposals/agent_client_links_20261203.sql'), st = R('studio/index.html');
  for (const tb of ['agent_file_cards', 'agent_client_links']) { assert.match(q, new RegExp('alter table public\\.' + tb + ' enable row level security;')); assert.match(q, new RegExp('revoke all on public\\.' + tb + ' from public, anon, authenticated;')); }
  assert.match(q, /token_hash text not null unique/); assert.doesNotMatch(q, /token text/);
  assert.match(q, /l\.paid_until is null or l\.paid_until < now\(\)/); assert.match(q, /'creator_plan_needed'/);
  assert.match(q, /c\.audience = 'client'/);
  for (const f of ['agent_file_mine', 'agent_file_save', 'agent_link_list', 'agent_link_create', 'agent_link_update']) assert.match(q, new RegExp('revoke execute on function public\\.' + f + '\\([^)]*\\) from public, anon;'));
  assert.match(st, /SB\.rpc\('agent_file_mine'\)/); assert.match(st, /AG = PRIV\.slice\(\);/); assert.doesNotMatch(st, /service_role/);
});
/* changed 3 Dec 2026 (Emmanuel: Studio open to browse, the full strategy for members): the public file holds only each card's
   preview (hook, numbers, first 2 steps); the complete cards are in public.studio_cards_full (members + owner, RLS). */
/* changed 3 Dec 2026 evening (Emmanuel: "they can just steal from my swipe file"): the public file holds no title, creator, link or
   strategy for the swipe cards any more; the share-link teaser comes from studio_preview(k), the full card from studio_cards_full. */
for (const c of D.cards) test('card ' + c.id + ' publishes nothing but its id and playlist', () => {
  assert.strictEqual(c.area, 'swipe'); assert.ok(c.group, c.id + ' group'); assert.strictEqual(c.title, '');
  assert.deepStrictEqual(c.fields, []); assert.deepStrictEqual(c.links, []);
});
test('caveats stay visible: agent creates, the person posts; swipe numbers not re-checked', () => {
  assert.match(D.legend.Wichtig, /Posten tust du selbst/);
  assert.match(D.swipeNote, /nicht neu geprüft/);
});

test('For You tool row: Post, My posts, Saved, Create content -> studio/, no Affiliate (removed 21 Nov), inside the feed', () => {
  const h = R('index.html');
  /* changed 1 Dec 2026 (Emmanuel): the circle row left the feed; Post, Feed and Circle are in the one top menu */
  assert.doesNotMatch(h, /'<div class="fy-feed" id="fyFeed">' \+ fyToolsHTML\(\)/);
  assert.match(h, /"Erstellen", "Affiliate", "Feed", "Circle"/); /* 23 Nov 2026: Post, Feed, Create, Circle */
  /* changed 1 Dec 2026 (Emmanuel): Create left the For You row; it is its own Home bubble */
  assert.doesNotMatch(h.slice(h.indexOf('function fyToolsHTML'), h.indexOf('function renderForYou')), /href="studio\/"/);
  assert.doesNotMatch(h.slice(h.indexOf('function fyToolsHTML'), h.indexOf('function renderForYou')), /affiliates\//, 'no Affiliate circle');
});
test('For You looks like Instagram: foryou-ig.css loads last, hides the doubled floating buttons, My posts is a circle', () => {
  const h = R('index.html'), css = R('foryou-ig.css');
  assert.ok(h.indexOf('href="foryou-ig.css') > h.indexOf('href="design-pass.css'), 'loads after design-pass.css');
  assert.match(css, /#cmPaneFeed \.fyv-fab,#cmPaneFeed \.fy-tops/);
  assert.match(css, /scroll-snap-type:none/);
  assert.match(h, /data-tr="list-mine"', '\\u25A6'/);
  assert.match(R('sw.js'), /STATIC\.push\("foryou-ig\.css"\)/);
});
test('For You opens at the top (circles showing) and uses the app blue, not gold', () => {
  const h = R('index.html'), css = R('foryou-ig.css'), st = R('studio/index.html');
  assert.match(h, /function fyTopOnOpen\(\)/);
  assert.match(css, /\.fy-tool-c\{color:#fff!important;[^}]*--acc-rgb/);
  assert.doesNotMatch(st, /#e9cb88|#caa15a|#b08540/i, 'Studio has no gold');
});



test('New post: one way out, and the circles open only on a real tap', () => {
  const h = R('index.html'), css = R('foryou-ig.css');
  /* 30 Dec 2026 (owner: "going from room to room ... takes too long, like 1 second"): the rule reads a mark on <html> (page-flags.js) instead of asking the whole page */
  assert.ok(css.includes('html.on-back:not(#_) #sheet.r3f-sheet .xbtn[data-act=close-sheet]{opacity:0'), 'sheet X hidden only while the round X is on screen');
  assert.ok(css.includes('html.on-sheet:not(#_) .nm-back{opacity:0'), 'page back hidden behind an open sheet');
  assert.match(R('page-flags.js'), /flag\('on-back', has\(back, 'on'\) && !has\(back, 'bx-aside'\)\)/);
  assert.match(h, /function fyTapIntent\(\)/);
  assert.ok(h.includes('e.detail === 0) return;'), 'keyboard activation always works');
});
test('My posts is an Instagram-style profile with two tabs, and the Saved circle is gone', () => {
  const h = R('index.html');
  const row = h.slice(h.indexOf('function fyToolsHTML'), h.indexOf('function renderForYou'));
  assert.doesNotMatch(row, /data-tr="list-saved"/, 'no Saved circle in the row');
  assert.match(row, /data-tr="list-mine"/);
  assert.match(h, /id="fyProf"/);
  assert.match(h, /data-tr="list-tab" data-k="mine"/, 'Photos tab is back in My posts');
  assert.match(h, /data-tr="list-tab" data-k="saved"/);
  assert.match(h, /case "list-tab": profArm = "";[\s\S]{0,1200}?listSheet\(b\.dataset\.k, tmp, false\)[\s\S]{0,400}?listSheet\(b\.dataset\.k\); \} break;/);   /* 4 Dec 2026: in Feed the card on top stays */
  assert.match(h, /\["posts", "Beiträge", "publicaciones"\]/);
});

test('a meal in the chat is a full photo post, only meal bubbles change (22 Nov: no brand mark)', () => {
  const css = R('chat-meal-post.css'), h = R('index.html'), cc = R('community-chat.js');
  assert.ok(h.indexOf('href="chat-meal-post.css') > h.indexOf('href="community-chat.css'), 'loads after the chat styles');
  assert.match(css, /\.cm-bub\.cm-pbub:has\(> \.cs-meal\)\{[^}]*aspect-ratio:9\/16/);
  assert.equal((cc.match(/mealPost=!!\(mealPh&&\(mealPh\.meal\|\|mealPh\.src\)\)/g) || []).length, 2, 'both renderers name the poster (23 Nov 2026: plain photos too)');
  assert.match(R('sw.js'), /STATIC\.push\("chat-meal-post\.css"\)/);
});
test('My posts and New post open as their own page with a Back button; profile has Photos, Links and Saved', () => {
  const h = R('index.html'), css = R('foryou-ig.css');
  assert.match(h, /function pageHead\(title, right\)/);
  assert.match(h, /h\.openSheet\(pageHead\(fyT\("My posts"\)\) \+ html\); pageMode\(\);/);
  assert.match(h, /PG \? PG\.head\(T\("New post"\)/);
  assert.match(h, /data-tr="list-tab" data-k="links"/);
  assert.match(h, /const isLink = p => !!p\.url && !p\.photo && !p\.vid;/);
  assert.match(css, /#sheet\.lw-page\{top:0!important/);
  assert.match(css, /html\.on-sheetpage:not\(#_\):not\(#_\) #lwBX\{display:none!important\}/, 'one way out: the Back button');
});

test('the meal post beats the chat room styles and fills the chat list', () => {
  const css = R('chat-meal-post.css');
  assert.match(css, /html body #cmPaneChat#cmPaneChat#cmPaneChat#cmPaneChat \.cp-msg \.cm-bub\.cm-pbub:has\(> \.cs-meal\)\{width:100%!important/);
  assert.match(css, /var\(--cml-h,460px\)/);
  assert.match(R('index.html'), /function chatListHeight\(\)/);
});
test('chat photo post reads like TikTok: own words in the middle, name + pill, numbers, no watermark, no time', () => {
  const css = R('chat-meal-post.css'), cc = R('community-chat.js');
  assert.match(css, /:has\(> \.cs-meal\)::before\{content:none!important/, 'no LOWiSPIKE mark');
  assert.match(css, /:has\(> \.cs-meal\)>\.cm-foot time\{display:none!important\}/, 'no time');
  assert.match(css, /:has\(> \.cs-meal\) \.cs-meal-n,/, 'the AI dish name is not on the image');
  assert.match(css, /:has\(> \.cs-meal\)>\.cm-t\{position:absolute!important;[^}]*top:46%/, 'the poster\'s own words in the middle');
  assert.equal((cc.match(/class="cs-postpill" data-chat="meal-detail"/g) || []).length, 0, 'changed 20 Dec 2026 (the owner: "the recipe button and the follow button shouldn\'t even be on there"): no pill by the name; the label sits under the photo (mealBand)');
  assert.match(cc, /W\.LowiChatPost\.attach\(ov,/);
});
test('Save photo draws the post with its text; Save puts it into My posts > Saved', () => {
  const P = require(path.join(__dirname, '..', 'chat-post-save.js')), h = R('index.html');
  const m = s => s.length * 10;
  assert.deepEqual(P.wrap('one two three four', 100, m, 3), ['one two', 'three four']);
  const cut = P.wrap('aa bb cc dd ee ff gg', 50, m, 2); assert.equal(cut.length, 2); assert.ok(cut[1].endsWith('…'));
  assert.match(P.fileName(new Date(2026, 10, 22, 2, 1, 5)), /^lowispike-20261122-020105\.jpg$/);
  assert.match(h, /const chatSaved = \(window\.LowiChatPost \? LowiChatPost\.saved\(\) : \[\]\)/);
  assert.match(h, /case "open-chatsaved":/);
  assert.match(R('sw.js'), /STATIC\.push\("chat-post-save\.js"\)/);
});
test('chat photo post: own words, name with a liquid-glass spike badge, numbers; nothing floating over it; Save photo, Save and edit work', () => {
  const css = R('chat-meal-post.css'), cc = R('community-chat.js'), ps = R('chat-post-save.js'), h = R('index.html'), sql = R('supabase/proposals/meal_caption_edit_20261122.sql');
  assert.match(css, /\.cs-by \.cs-meal-bs\{border-radius:999px!important;[^}]*backdrop-filter:blur\(18px\) saturate\(180%\)/, 'glass badge');
  assert.match(css, /html\.lw-chat-on body #cmPaneChat#cmPaneChat#cmPaneChat#cmPaneChat \.cr-down\{display:none!important/, 'no scroll arrow over posts (the back is top-left since 22 Nov 2026, off the photos)');
  assert.match(h, /classList\.toggle\("lw-chat-on"/);
  assert.match(css, /\.cps-b\{display:inline-flex/, 'styled buttons');
  assert.match(cc, /K\.mealBody\(src,title,food\.lvl,cap\|\|''\)/, 'the AI description never becomes the caption');
  assert.match(cc, /sb\.rpc\('set_meal_caption',\{msg_id:String\(m\.id\),new_body:nb\}\)/, 'edit the text on screen afterwards');
  assert.match(ps, /data-cps="edit"/);
  assert.match(ps, /p\.nums/, 'the saved picture carries name, badge and numbers');
  assert.match(sql, /only the caption may change/);
});
test('Studio (22 Nov): two sections, app language, share, transcript / translate / copy for agent, next, owner fill with AI', () => {
  const st = R('studio/index.html'), fn = R('supabase/functions/studio-ai/index.ts');
  const home = R('studio/home.js'); assert.match(home, /row\('swipe', 'swipe'/); assert.match(home, /row\('agent', 'agent'/); assert.doesNotMatch(st, /data-tab="/);
  assert.doesNotMatch(st, /id="chips"|Ordner verwalten/, 'no folders');
  assert.match(st, /localStorage\.getItem\('lowispike\.lang'\)/, 'follows the app language');
  assert.match(home, /data-ac="share"/); assert.match(st, /navigator\.share/);
  for (const a of ['tr', 'lang', 'copy']) assert.ok(st.includes("vrow('" + a + "'"), a);
  assert.match(st, /data-a="next"/); assert.match(st, /data-a="prev"/);
  assert.match(st, /action: 'fill'/); assert.match(st, /SB\.rpc\('is_app_owner'\)/); assert.match(st, /SB\.rpc\('studio_save', \{doc: DOC\}\)/);
  assert.match(st, /fetch\('cards\.json'/, 'built-in items still come from cards.json');
  assert.match(fn, /if \(!\(await isOwner\(req\)\)\) return out\(req, 403, \{ error: "owner_only" \}\)/, 'fill is owner only');
  /* 30 Dec 2026 (DECISIONS.md "the Creator Studio has no AI of its own"): before, the server's Gemini key */ assert.doesNotMatch(fn, /GEMINI_API_KEY|generativelanguage/); assert.match(fn, /import \{ helper, helperStop, type Helper \} from "\.\/helper\.ts";/);
});
test('Studio: only Swipe file and Agent file, no folders', () => { const st = R('studio/index.html'), home = R('studio/home.js'); assert.match(home, /if \(k === 'swipe'\) return S\.openSwipe && S\.openSwipe\(\);/); assert.match(home, /if \(k === 'agent'\) return S\.openAgent && S\.openAgent\(\);/); assert.doesNotMatch(st, /id="chips"|Ordner verwalten|defaultFolders/); });
test('Studio: speaks the app language (EN/DE/ES) and starts in English', () => { const st = R('studio/index.html'); assert.match(st, /<html lang="en">/); assert.match(st, /swipe: \['Swipe file', 'Swipe-Datei', 'Archivo de swipe'\]/); });
test('Studio: share on the Accounts page and on each open item', () => { const st = R('studio/index.html'); assert.doesNotMatch(st, /id="share"/); assert.match(R('studio/home.js'), /data-ac="share">/); assert.match(st, /<button class="ib" data-a="share"/); });
test('Studio: an open video has Copy for agent, Transcript, Translate and Previous / Next', () => { const st = R('studio/index.html'); assert.match(st, /function vrow\(a, title, sub, extra\) \{ return '<button type="button" class="ld-row st-row" data-a="' \+ a/); for (const a of ['copy', 'tr', 'lang']) assert.ok(st.includes("vrow('" + a + "'"), a); for (const a of ['prev', 'next']) assert.match(st, new RegExp('data-a="' + a + '"')); });
test('Studio: Copy for agent carries link, transcript and strategy', () => { const st = R('studio/index.html'); assert.match(st, /'Link: ' \+ \(x\.link \|\| '-'\)/); assert.match(st, /t\('transcript'\) \+ ':'/); assert.match(st, /t\('strategy'\) \+ ':'/); });
test('Studio: the owner adds a video by link + transcript and lets the AI fill hook, strategy and why', () => { const st = R('studio/index.html'); assert.match(st, /ai\(\{action: 'fill', link: v\('f_link'\), transcript: v\('f_tr'\), lang: L\}\)/); assert.match(st, /data-add="swipe"/); assert.match(st, /data-add="agent"/); });
test('studio-ai: fill is owner only, done by the owner\'s own assistant (30 Dec 2026; before: the server\'s Gemini key), translate limited to en/de/es', () => { const fn = R('supabase/functions/studio-ai/index.ts'); assert.match(fn, /return out\(req, 403, \{ error: "owner_only" \}\)/); assert.doesNotMatch(fn, /GEMINI_API_KEY/); assert.match(fn, /ask\("fill", \{ kind: "\w+"/); assert.match(fn, /const LANG: Record<string, string> = \{ en: "English", de: "German", es: "Spanish" \}/); });
test('if nav-moves.js failed to load, the app loads it again (else the old Community header shows)', () => {
  const h = R('index.html');
  const a = h.indexOf('<script src="nav-moves.js'), b = h.indexOf('if(window.LowiNavMoves||n>2)return;');
  assert.ok(a > 0 && b > a, 'the retry sits right after nav-moves.js');
  assert.match(h, /s\.src="nav-moves\.js\?r="\+Date\.now\(\)/);
});
test('For You shows only shared links; photos, uploaded videos and text posts stay out', () => {
  const h = R('index.html');
  assert.match(h, /const fyIsLink = p => !!\(p && p\.url && !p\.photo && !p\.vid\);/);
  assert.match(h, /function feed\(\)\{ const all = feedAll\(\)\.filter\(fyIsLink\);/, 'only links in the feed');
});
test('Studio: the owner can delete any video or prompt for good, built-in ones too', () => {
  const st = R('studio/index.html');
  assert.match(st, /if \(x\.builtin\) \{ DOC\.items = DOC\.items \|\| \{\}; DOC\.items\[x\.id\] = \{gone: true\}; \}/);
  assert.match(st, /var keep = function \(x\) \{ return !x\.gone; \};/, 'a deleted one never shows again, also not in edit mode');
});
test('AI: Deep analyze links open the in-app chat instead of the Custom GPT', () => { const a = R('lowi-ask.js'); assert.match(a, /closest\('a\[href\*="chatgpt\.com\/g\/"\], a\[href\*="chat\.openai\.com\/g\/"\]'\)/); assert.match(a, /e\.preventDefault\(\); e\.stopImmediatePropagation\(\);/); assert.ok(R('index.html').indexOf('src="lowi-ask.js') > R('index.html').indexOf('src="gpt-open.js')); });
/* changed 23 Nov 2026 (Emmanuel: chat histories should "stay like ChatGPT"): kept on the phone (localStorage), still never on the server; tests/ask-history.test.cjs */
test('AI: the chat keeps the conversation on the phone only and says it is not medical advice', () => { const a = R('lowi-ask.js'); assert.match(a, /localStorage\.setItem\(HK/); assert.doesNotMatch(a, /from\('|\.insert\(/); assert.match(a, /Not medical advice/); });
test('AI: Misty\'s card has Talk to Misty', () => { const h = R('misty-hub.js'); assert.match(h, /data-mh="talk"/); assert.match(h, /else if \(k === 'talk'\)/); });
test('AI: chat messages can be translated from the ··· menu', () => { const c = R('community-chat.js'); assert.match(c, /item\('translate',tr\('translate'\),'translate'\)/ /* 30 Dec 2026: its own sign */); assert.match(c, /else if\(a==='translate'\)/); });
test('AI: a For You link is checked before it goes to the tribe; if the AI cannot answer it still goes', () => { const h = R('index.html'); assert.match(h, /LowiAsk\.call\(\{action: "linkcheck"/); assert.match(h, /\.then\(j => \{ if \(j && j\.fits === false\)/); assert.match(h, /\}, go\);/); });
test('AI server: per-person daily limits and a whole-app cap under the free quota', () => { const f = R('supabase/functions/lowi-ai/index.ts'), q = R('supabase/proposals/ai_usage_20261122.sql'); assert.match(f, /export const LIMITS: Record<string, number> = \{ ask: 15, translate: 20, linkcheck: 10, mealfix: 15, transcribe: 5, fyfill: 8, receipt: 12 \};/ /* changed 25 Nov 2026: + fyfill (For You ✨ Words), 8 a day */); assert.match(f, /export const GLOBAL = 400;/); assert.match(q, /grant execute on function public\.ai_take\(text, text, int, int\) to service_role;/); assert.match(q, /revoke execute on function public\.ai_take\(text, text, int, int\) from public, anon, authenticated;/); });
test('AI server: Misty never gives glucose numbers, diagnoses or medication advice', () => { const f = R('supabase/functions/lowi-ai/index.ts'); assert.match(f, /never give blood sugar or glucose numbers, never diagnose, never talk about medication doses/); });
test('Studio Edit: X toggle on every item and a mass delete bar (22 Nov 2026)', () => {
  const s = require('fs').readFileSync(require('path').join(__dirname, '..', 'studio', 'index.html'), 'utf8');
  assert.match(s, /function xbox\(x\)/); assert.match(s, /data-x role="checkbox"/); assert.match(s, /data-sel="del"/); assert.match(s, /ids\.forEach\(delOne\)/);
  assert.match(s, /confirmDelN: \['Delete \{n\} for good\?', '\{n\} endgültig löschen\?'/); });
test('Studio Agent file is a grid of covers with the title as text on screen (22 Nov 2026)', () => {
  const s = require('fs').readFileSync(require('path').join(__dirname, '..', 'studio', 'index.html'), 'utf8');
  assert.match(s, /'<button class="tile ag'/); assert.match(s, /<q>' \+ esc\(x\.title\) \+ '<\/q>/); assert.match(s, /data-add="agent"><span>\+<\/span>/); });

test('Studio open browse (3 Dec 2026): no door lock, preview from the server, full content only for members, gate on tap', () => {
  const q = R('supabase/proposals/studio_open_preview_20261203.sql') + R('supabase/proposals/studio_tighten_20261203.sql'), st = R('studio/index.html'), m = R('studio/member.js');
  assert.match(q, /grant execute on function public\.studio_preview\(text\) to anon, authenticated;/);
  assert.match(q, /alter table public\.studio_cards_full enable row level security;/);
  assert.match(q, /for select to authenticated using \(public\.is_studio_member\(\)\)/);
  assert.doesNotMatch(q.slice(q.indexOf('array['), q.indexOf('])')), /transcript|why|onscreen/, 'preview never carries the full content');
  assert.doesNotMatch(st, /id="mlock"|html\.mlocked/); assert.doesNotMatch(m, /classList\.add\('mlocked'\)/);
  assert.match(st, /rest\('rpc\/studio_preview'/); assert.match(st, /studio_cards_full\?select=id,card/);
  assert.match(st, /if \(TAB !== 'agent' && !FULL\)/); assert.match(st, /!OWNER \|\| !FULL\) return Promise\.reject/, 'the owner never saves the preview over the Swipe file');
  assert.match(m, /sTitle: \['Sign in or register to view'/);
});
test('Studio tighter (3 Dec 2026 evening): overview without handles, links or strategy; share links by key; AI members only', () => {
  const q = R('supabase/proposals/studio_tighten_20261203.sql'), st = R('studio/index.html'), m = R('studio/member.js');
  const ov = q.slice(q.indexOf("else array["), q.indexOf("] end)"));
  for (const no of ['creator', 'hook', 'link', 'strategy', 'transcript']) assert.ok(!ov.includes("'" + no + "'"), 'overview never carries ' + no);
  assert.doesNotMatch(q.slice(q.indexOf("then array["), q.indexOf("else array[")), /'link'|'transcript'|'why'/);
  assert.match(q, /revoke all on public\.studio_share_links from public, anon, authenticated;/); assert.match(q, /if not public\.is_app_owner\(\) then raise exception 'owner only'/);
  assert.match(st, /if \(TAB !== 'agent' && !FULL && !SHARED\) \{ OPEN = null; if \(window\.StudioMember\) StudioMember\.sheet\('view'\); return; \}/);
  assert.match(st, /data-a="more"/); assert.match(m, /vTitle: \['Sign in or register to view more'/);
  assert.match(q, /and not public\.studio_member_uid\(p_subject::uuid\) then return 'members_only'/); assert.match(q, /if not public\.studio_member_uid\(p_uid\) then return false;/);
});
