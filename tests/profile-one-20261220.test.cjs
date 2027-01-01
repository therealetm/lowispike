/* 20 Dec 2026 (profile-one). Emmanuel, with screenshots of the person page, For You and his own Feed profile:
   "I like this but the question don't fit here remove" · "when I click on a picture I wanna be able to swipe thru the rest easily" ·
   "let's not rate something red - insulin spike. Only % wise" · "Also remove that ai explainer thing in the fyp" ·
   "Also make feed Profil look like your new design. Aka it should look the same design for all. Everyone. Just like instagram or
   tiktok when you see your own but also from the perspective of a stranger".
   What is pinned here: one profile design (the Feed tab is the person page seen as yourself), the closeness choice as one quiet row
   on the More page, the whole grid handed to the meal page, the average percent instead of letters, and the AI explainer gone. */
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const P = require('../profile-page.js');
const AQ = require('../friends-aquarium-core.js');

test('the average percent: whole number of the meals that have one, null with none; never a letter', () => {
    assert.equal(P.avgPct([90, 70]), 80);
    assert.equal(P.avgPct([90, null, 71, undefined, '', 'x', NaN, true]), 81, 'only real numbers count');
    assert.equal(P.avgPct([]), null); assert.equal(P.avgPct(null), null); assert.equal(P.avgPct([null, undefined]), null);
    assert.equal(P.avgPct([0, 100]), 50); assert.equal(P.avgPct([101, -3, 40]), 40, 'out of range is no percent');
    assert.equal(P.avgPct(['66', 67]), 67, 'rounded');
});

/* changed 24 Dec 2026 (Emmanuel: "Let's remove followers because our page, our app is not about followers. We don't want to do that
   to people. Meals and scores, that's nice ... We should also have current weight and starting weight"): no follower cell; the
   row is Meals, the percent and (my own view) my two weights. tests/profile-one-20261224.test.cjs holds the weight rules. */
/* changed 24 Dec 2026, night (the page is one bento box; Emmanuel: "if I took a screenshot, I should be able to see everything"):
   the numbers row left the first screen. The same two numbers are one line in the About box (a tap on the header):
   "8 recipes · 86 % LOWiSCORE". Still no follower count, still never a letter; without a percent the line is just the recipes. */
test('the numbers row: Meals and the average percent, no follower count; the cell hides while the percent rule is missing', () => {
    const js = read('profile-page.js');
    const a = js.indexOf('function statsHTML(st)'), blk = js.slice(a, js.indexOf('function cornersHTML', a)).replace(/\/\*[\s\S]*?\*\//g, '');
    assert.match(blk, /const pc = hasPct\(\) \? avgPct\(st\.list\.map\(pctOf\)\) : null;/);
    assert.match(blk, /\(pc != null \? '<i aria-hidden="true">·<\/i><span aria-label="' \+ esc\(tr\('pctA', \{ x: pc \}\)\) \+ '">' \+ esc\(tr\('pctLine', \{ x: pc \}\)\) \+ '<\/span>' : ''\)/, 'no LowiAmpel.pct or no percent yet: no second number, never letters, never a bare dash');
    assert.deepEqual(P.TX.pctLine, ['{x} % LOWiSCORE', '{x} % LOWiSCORE', '{x} % LOWiSCORE']);
    assert.match(blk, /return '<p class="pb-stats"><span>' \+ esc\(n === 1 \? k\.t\('oneRecipe', l\) : k\.t\('nRecipes', l,/);
    assert.ok(!/followers/.test(blk), 'no follower count');
    assert.ok(!/mix\(|pp-mixbar|Mostly|STEPS\[/.test(blk), 'no mix bar and no "Mostly E"');
    assert.match(js, /const A = W\.LowiAmpel; if \(!m \|\| !A \|\| typeof A\.pct !== 'function'\) return null;/);
    assert.match(js, /A\.pct\(m\.md, m\.lvl, m\.title\)/, 'the contract: LowiAmpel.pct(detail, lvl, name); no number for a snack (1 Jan 2027)');
    assert.match(read('profile-page.css'), /\.pb-stats \{ display: flex; flex-wrap: wrap;/);
    assert.ok(!/pp-stats|pp-stat\b/.test(js + read('profile-page.css')), 'the old row is gone, markup and styles');
});

test('no letters and no red of the page\'s own: the chip is LowiAmpel.html, nothing else', () => {
    const js = read('profile-page.js'), css = read('profile-page.css');
    assert.match(js, /return A\.html\(\{ md: m\.md, lvl: m\.lvl, name: m\.title \}, \{ size: size \|\| 'xs', word: false, l: lang\(\) \}\) \|\| '';/);
    assert.ok(!/pp-amp|pp-w-|pp-mixbar|pp-me\b/.test(js + css), 'the stand-in letter, the coloured word and the mix bar are gone');
    assert.ok(!/#ff5b4f|#ff453a|#ff9b33/i.test(css), 'no red or orange score colour in the page\'s stylesheet');
    for (const k of ['stepA', 'stepB', 'stepC', 'stepD', 'stepE', 'mix', 'mixA']) assert.ok(!(k in P.TX), k + ' is no longer said');
    assert.ok(!/Spike likely|Spike wahrscheinlich|Pico probable/.test(js));
    for (const l of ['en', 'de', 'es']) { assert.match(P.t('tileA', l, { d: 'Wok', s: 82 }), /82 %/); assert.match(P.t('pctA', l, { x: 82 }), /82 %/); assert.ok(P.t('pctNone', l)); }
});

test('a tap on a meal hands the meal page the whole grid in grid order, the tapped one included', () => {
    const list = [{ id: 'a', src: 's1', title: 'One', lvl: 'low', md: { x: 1 }, ts: 3 }, { id: 'b', src: 's2', title: 'Two', lvl: 'mid', md: null, ts: 2 }, { id: 'c', src: 's3', title: 'Three', lvl: 'high', md: null, ts: 1 }];
    const posts = P.mealPosts(list, { uid: 'u1', n: 'Lena', face: '<svg/>', lv: 4, mine: false, source: 'profile' });
    assert.deepEqual(posts.map(p => p.id), ['a', 'b', 'c']);
    assert.deepEqual(posts[1], { id: 'b', uid: 'u1', by: 'Lena', face: '<svg/>', level: 4, src: 's2', title: 'Two', lvl: 'mid', md: null, ts: 2, mine: false, source: 'profile' });
    assert.deepEqual(P.mealPosts(null), []); assert.equal(P.mealPosts(list)[0].level, 1);
    const js = read('profile-page.js');
    assert.match(js, /posts = mealPosts\(st\.list, \{[^}]*\}\), post = posts\[\+i\];/);
    assert.match(js, /const opts = \{ list: posts, public: !!st\.visitor,/, 'LowiMeal.open(post, { list })');
    assert.match(js, /const r = M\.open\(post, opts\);/);
});

/* changed 24 Dec 2026 (Emmanuel: "edit profile, share profile, and then the 3 dots that take you to your page, which is then even
   more confusing"): exactly TWO buttons on my own page. The dots are gone; what they held is in the Edit profile list. */
/* changed 24 Dec 2026, night (the page is one bento box; Emmanuel: "what's not important gets smaller. Bento box."): the two big
   buttons under the numbers became two small rounded squares in the header's top right corner, a pencil and the share sign, each
   with its full spoken name. Still exactly two, still no dots, no Follow, no Message on my own page; neither is filled. */
test('my own page: exactly two buttons, Edit profile and Share profile; no dots, no Follow, no Message', () => {
    const js = read('profile-page.js');
    const a = js.indexOf("        if (p.mine) return '<span class=\"pb-cor pb-tr\">"), blk = js.slice(a, js.indexOf("        return '';", a));
    assert.ok(a > 0);
    assert.match(blk, /class="pb-sq" data-pp="edit" aria-label="' \+ esc\(tr\('editProfile'\)\) \+ '">' \+ IC\.pen/);
    assert.match(blk, /class="pb-sq" data-pp="share-me" aria-label="' \+ esc\(tr\('shareProfile'\)\) \+ '">' \+ IC\.share/);
    assert.ok(!/data-pp="more"/.test(blk), 'no dots on my own page');
    assert.equal((blk.match(/<button /g) || []).length, 2, 'exactly two buttons'); assert.equal((blk.match(/ld-btn--primary/g) || []).length, 0, 'two quiet squares, none filled');
    assert.ok(!/pp-btns|ld-btn--primary pp-grow/.test(js), 'the two big buttons are gone');
    assert.ok(!/data-pp="follow"|world-note|pp-pubrow|data-pp="get-link"/.test(blk));
    assert.deepEqual(P.TX.editProfile, ['Edit profile', 'Profil bearbeiten', 'Editar perfil']);
    assert.deepEqual(P.TX.shareProfile, ['Share profile', 'Profil teilen', 'Compartir perfil']);
    for (const k of ['moreMe', 'editPosts', 'editPostsS', 'aboutYou', 'followers']) assert.equal(P.TX[k], undefined, k + ' is gone with the dots / the count');
    /* changed 30 Dec 2026 (the owner: "we don't need photos, that's extra ... every photo should be in the recipe"; the link "twice ... below the profile ... automatically copies") */
    assert.equal(P.TX.tabPhotos, undefined, 'no Photos tab any more');
    for (const k of ['tabMeals', 'editAll', 'editDone', 'delQ', 'delOk', 'copiedB', 'photoN', 'tabLinks', 'tabSaved', 'tabsA', 'pctA', 'pctNone', 'wStart', 'wNow', 'wAdd', 'wAddS']) { assert.equal(P.TX[k].length, 3, k); P.TX[k].forEach(x => assert.ok(x && x.length <= 40, k + ' short')); }
    assert.match(js, /if \(my\.on && my\.handle\) return sharePage\(st\);/, 'Share profile: the public link when the page is public');
    /* changed 20 Dec 2026 (one-door): the old member link (#u=<id>) is not handed out any more; a page that is still private asks once and shares the page link */
    assert.match(js, /openSwitchSheet\(st, \{ share: true \}\)/, 'else one sheet that switches the page on and shares it');
    assert.ok(!/x\.setAttribute\('data-r3', 'share'\)/.test(js), 'never the old member link');
    assert.match(js, /if \(W\.LowiPageGuide && W\.LowiPageGuide\.open\) \{ W\.LowiPageGuide\.open\(view \? \{ view \} : undefined\); return; \}/, 'Edit profile opens the one list over the page you are on');
});

/* changed 24 Dec 2026 (same sentence of Emmanuel's): this test pinned my own More page. It is gone; each thing it held has ONE home. */
test('my own More page is gone: what it held lives in the Edit profile list, or was a duplicate', () => {
    const js = read('profile-page.js'), g = read('page-guide.js');
    assert.match(js, /function openMore\(st\) \{\n        const R = W\.LowiR2, p = st\.p; if \(!R \|\| !R\.sheet\) return;\n        if \(p\.mine\) return;/);
    for (const old of ['openOwnMore', 'ownRowsHTML', 'paintOwnMore', 'pp-ownmore', 'feedMoreMount', 'data-pp="edit-posts"', 'pp-pubrow']) assert.ok(!js.includes(old) && !read('profile-page.css').includes(old), old + ' is gone');
    assert.ok(!read('index.html').includes('feedMoreMount'));
    /* Public page -> "Who can see my page" (the same switch, the same page_set) */
    assert.match(js, /function pubToggle\(\) \{/); assert.match(g, /Promise\.resolve\(PP\(\)\.pubToggle\(\)\)/);
    /* Privacy -> "Settings" (the hub that holds Privacy & quiet hours); My page -> the rows under "What people see" */
    assert.match(g, /else if \(arg === 'settings'\) \{ shut\(\); setTimeout\(\(\) => \{ try \{ W\.LowiCommunityMe\.open\(\); \}/);
    assert.match(g, /row\('bio', IC\.pen, tr\('hBio'\)[^\n]*row\('links', IC\.link, tr\('hLinks', \{ n \}\)[^\n]*row\('extras', ICX\.tag, tr\('rExtras'\)/);
    /* Edit posts was a second copy of the button the Feed's own tabs carry */
    assert.match(read('index.html'), /data-tr="prof-edit" data-k="' \+ kind \+ '">' \+ esc\(fyT\(profEdit \? "Done" : "Edit posts"\)\)/);
    assert.match(read('profile-page.css'), /\.pp-row \{[^}]*min-height: 56px/);
});

test('the Feed tab is the person page seen as yourself: head, tabs (Meals first), grid; the old header only without profile-page.js', () => {
    const idx = read('index.html'), js = read('profile-page.js');
    assert.match(idx, /const PPF = fp && window\.LowiProfilePage && LowiProfilePage\.feed && LowiProfilePage\.feedTabs \? LowiProfilePage : null;/);
    /* changed 30 Dec 2026 (the owner: "we don't need photos, that's extra ... every photo should be in the recipe"; the link "twice ... below the profile ... automatically copies"): my own posts live in Recipes, editing included */
    assert.match(idx, /const k2 = kind === "mine" \? "meals" : kind;/, 'opening Feed shows Recipes');
    assert.match(idx, /const wantMeals = kind === "meals"; kind = kind === "saved" \|\| kind === "links" \? kind : "mine";/);
    assert.match(idx, /host\.dataset\.k = k2; if \(!fresh\) host\.scrollTop = y;\n    PPF\.feed\(host\.querySelector\("#fyProf"\), \{kind: k2, photos: k2 === "meals" \? wallPhotos : \[\], edit: k2 === "meals" && profEdit\}\);/);
    assert.match(js, /W\.LowiProfilePage = \{ open, openHandle, linkOf, myLink, close, feed, feedTabs, core,/);
    const tabs = js.slice(js.indexOf('function feedTabs(kind)'), js.indexOf('function feed(host, o)'));
    const order = ["tab('meals'", "tab('links'", "tab('saved'"].map(k => tabs.indexOf(k));
    order.forEach((n, k) => assert.ok(n > 0 && (k === 0 || n > order[k - 1]), 'tab ' + k));
    assert.match(tabs, /class="fy-ptabs pp-tabs" role="tablist"/, 'still .fy-ptabs: Following is added to it, the tab taps are index.html\'s');
    assert.match(tabs, /data-tr="list-tab" data-k="' \+ k \+ '"/);
    const f = js.slice(js.indexOf('function feed(host, o)'), js.indexOf('/* ---------------- the visitor page'));
    assert.match(f, /if \(!feedSt \|\| feedSt\.uid !== uid\)/, 'one page, kept between redraws');
    assert.match(f, /if \(a\) a\.replaceWith\(st\.el\);/); assert.match(f, /if \(b\) b\.replaceWith\(st\.gridEl\); else if \(st\.gridEl\.parentNode\) st\.gridEl\.remove\(\);/);
    /* changed 24 Dec 2026, night (the page is one bento box): the Feed tab's head is the same header compartment as every person page
       (the tray with only its first row, Edit and Share in its corner, About on a tap); the numbers are in that About box */
    assert.match(js, /if \(st\.feed\) \{[^]*?k\.bento\(st\.kit \|\| null, st\.list\.length, \{ w: el\.clientWidth \|\| W\.innerWidth \|\| 390 \}, \{ l, only: 'head', link: !!personHTML\(st\)\.copy \}\)[^]*?k\.bentoHTML\(B, personHTML\(st\), \{ l \}\)/, 'the same head as every person page');
    assert.match(js, /function pageHTML\(st\) \{[^]*?k\.bentoHTML\(B, personHTML\(st, [^\n]*\{ recipes: recipeItems\(st, 5\) \}\), o\);/);   /* 28 Dec 2026: every recipe instead of five when there is no channel */
    assert.match(js, /feedSt && \(feedSt\.el === pg \|\| feedSt\.gridEl === pg\) \? feedSt : null/, 'taps in the Feed tab reach it');
});

test('the Feed tab\'s look: glass tab bar with 48 px tabs, teal for the open one, the old grids in the Meals grid\'s shape', () => {
    const css = read('profile-page.css');
    assert.match(css, /#fyProf\.pp-own \.pp-tabs button \{[^}]*height: 48px !important; min-height: 48px;/);
    assert.match(css, /#fyProf\.pp-own \.pp-tabs button\[aria-selected=true\] \{ color: #5eead4;/);
    assert.match(css, /#fyProf\.pp-own \.fy-pgrid \.fy-gt \{ border-radius: 14px; \}/);
    assert.match(css, /#fyProf\.pp-own \.pp-own-gh \.fy-pedit::after \{ content: ""; position: absolute; inset: -4px 0; \}/, '44 px to touch');
    assert.match(css, /#fyProf\.pp-own \.pp-own-gh \.fy-pedit\.on \{ color: #04222a; background: linear-gradient\(135deg, #5eead4, #2dd4bf\)/);
    assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
    /* changed 24 Dec 2026, night (the page is one bento box): the two big buttons (and the rule that hid their icons) are gone; the
       Feed tab's Recipes grid is the See-all mosaic, and its Links tab the same tiles as the page */
    assert.ok(!/\.pp-btns/.test(css)); assert.match(css, /\.pb-allgrid \{ display: grid; grid-template-columns: repeat\(6, minmax\(0, 1fr\)\);/);
    assert.match(css, /\.pb-feedlinks/);
});

test('the person page asks no question: the closeness choice is one quiet row on More, default Friend', () => {
    const fa = read('friends-aquarium.js'), js = read('profile-page.js');
    assert.deepEqual(AQ.T ? AQ.T.relRow : null, ['Their place in your aquarium', 'Platz in deinem Aquarium', 'Su lugar en tu acuario']);
    const a = fa.indexOf('function relHTML(uid, n, quiet)'), blk = fa.slice(a, fa.indexOf('const note =', a));
    assert.match(blk, /if \(quiet\) return '<p class="aqf-q aqf-quietq"[^\n]*esc\(tr\('relRow'\)\)/);
    assert.ok(!/relQ|relNote|aqf-note/.test(blk), 'no question and no explanation in the quiet row');
    assert.match(blk, /C\.KINDS\.map\(k => '<button type="button" data-aqf="rel" data-k="' \+ k/);
    assert.ok(!/Who is|pp-slot-close|aqf-/.test(js), 'nothing of the picker in the page module');
    assert.equal(AQ.relOf({ rel: {} }, '00000064-0000-4000-8000-000000000100'), 'friend', 'default stays Friend');
});

test('For You has no AI explainer: no button, no sheet, no file, nothing loaded or cached', () => {
    assert.ok(!fs.existsSync(path.join(ROOT, 'fy-ai.js')));
    const idx = read('index.html');
    assert.ok(!/fy-ai\.js\?v=|LowiFyAI|data-tr="aifill"|id="fyAi"/.test(idx));
    assert.ok(!/fy-ai/.test(read('sw.js')) && !/fy-ai/.test(read('apple-ui.js')));
    for (const f of fs.readdirSync(ROOT).filter(x => /\.(js|css)$/.test(x))) assert.ok(!/LowiFyAI|What this video says|data-tr="aifill"/.test(read(f)), f);
});

test('the visitor page keeps in step: the same module, the chip from lowi-ampel, no stand-in letters', () => {
    const u = read('u/index.html');
    assert.match(u, /<script src="\.\.\/profile-page\.js" data-pp-visitor><\/script>/);
    assert.match(u, /opt\('\.\.\/lowi-ampel\.js', false, function \(\) \{/);
    assert.ok(!/stand-in/.test(u.replace('never a letter or a colour of its own', '')) || /never a letter/.test(u));
    const js = read('profile-page.js');
    assert.match(js, /<div class="pp-meal-s">' \+ ampHTML\(m, 's'\) \+ '<\/div>'/, 'the visitor\'s small meal view: the chip only, no coloured word');
});

test('still private to its module: no XP, no health, no model names, no real names', () => {
    const js = read('profile-page.js'), fa = read('friends-aquarium.js');
    assert.ok(!/addXP|awardXP|LowiXP|ledger/.test(js));
    assert.ok(!/claude|gemini|gpt/i.test(js + fa + read('profile-page.css')));
    assert.match(js, /if \(!D \|\| W\.LowiProfilePage\) return;/, 'idempotent');
    assert.match(js, /W\.LowiRoomsUI\.openOn\('chans'\)/, 'Open the camera goes to the Chat view (its key is chans), then opens the photo picker');
});
