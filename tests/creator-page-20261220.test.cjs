'use strict';
/* 20 Dec 2026: a person's page is their own link-in-bio food feed (profile-page.js, u/index.html, 404.html /@handle, the server part
   supabase/tx/public_page_20261220.sql). Emmanuel: "This is what becomes their link tree ... Make sure also the link is our domain link." */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const P = require('../profile-page.js');
const Snap = require('../meal-photo.js');
const PS = require('../profile-share-core.js');
const PK = require('../page-kit-core.js');   /* 24 Dec 2026, night: the page's drawing and its words (the bento box) */

test('handles: 3 to 24 lowercase letters, numbers, . or _, never a folder of the site or a service word', () => {
    for (const h of ['lena', 'lena.cooks', 'sam_eats', 'a1b', 'x'.repeat(24)]) assert.equal(P.why(h), 'ok', h);
    for (const h of ['', 'ab', '.lena', '_lena', 'x'.repeat(25), 'le na', 'léna', 'lena!', 'lena/x']) assert.equal(P.why(h), 'bad', h);
    for (const h of ['u', 'app', 'admin', 'lowispike', 'mail', 'studio', 'affiliates', 'supabase', 'settings']) assert.notEqual(P.why(h), 'ok', h);
    assert.equal(P.why('studio'), 'reserved');
    /* what people paste */
    assert.equal(P.norm('@Lena'), 'lena');
    assert.equal(P.norm('https://lowispike.com/@Lena.Cooks'), 'lena.cooks');
    assert.equal(P.norm('lowispike.com/@lena'), 'lena');
});

test('the reserved list is the server\'s list, and every top-level folder of the site is in it', () => {
    const sql = read('supabase/tx/public_page_20261220.sql');
    const block = /function public\.page_reserved[\s\S]*?\$\$([\s\S]*?)\$\$/.exec(sql)[1];
    const words = [...block.matchAll(/'([a-z0-9._-]+)'/g)].map(m => m[1]);
    assert.deepEqual([...new Set(words)].sort(), [...new Set(P.RESERVED)].sort());
    const dirs = fs.readdirSync(root, { withFileTypes: true }).filter(d => d.isDirectory() && !d.name.startsWith('.') && d.name !== 'node_modules').map(d => d.name.toLowerCase());
    const tracked = new Set(require('node:child_process').execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8', maxBuffer: 64 << 20 }).split('\0').filter(Boolean).map(f => f.split('/')[0].toLowerCase()));
    for (const d of dirs) if (tracked.has(d) && P.HANDLE_RE.test(d)) assert.ok(P.RESERVED.includes(d), 'folder ' + d + ' must be reserved');
});

test('links are on lowispike.com, never the GitHub address', () => {
    assert.equal(P.link('Lena'), 'https://lowispike.com/@lena');
    assert.equal(P.link('ab'), '');
    const sandbox = { window: {}, location: { href: 'https://lowispike.com/' }, document: { addEventListener() { } } };
    sandbox.globalThis = sandbox.window;
    const L = (() => { const W = {}; vm.runInNewContext(read('public-link.js'), { window: W, globalThis: W, document: undefined, location: undefined, navigator: undefined }); return W.LowiPublicLink; })();
    assert.ok(L && L.profile, 'LowiPublicLink.profile');
    assert.equal(L.profile('@Lena.Cooks'), 'https://lowispike.com/@lena.cooks');
    assert.equal(L.profile('x'), 'https://lowispike.com/');
    for (const f of ['ride-race-core.js', 'affiliates/access-core.js', 'affiliates/blueprint-core.js', 'install-guide.js', 'daily-ritual.js', 'profile-page.js', 'u/index.html'])
        assert.ok(!/therealetm\.github\.io/.test(read(f)), f + ' still names the GitHub address');
});

test('a first handle comes from the name', () => {
    assert.equal(P.suggest('Léna Müller'), 'lena.muller');
    assert.equal(P.suggest('Jo'), 'joeats');
    assert.equal(P.suggest('Admin'), 'admin.eats');
    assert.equal(P.suggest('🍓'), '');
    assert.equal(P.handleOfSearch('?lena.cooks'), 'lena.cooks');
    assert.equal(P.handleOfSearch('?Lena&as=visitor'), 'lena');
    assert.equal(P.handleOfSearch('?a'), '');
});

test('LOWiSCORE stand-in follows SPEC 2.2 exactly', () => {
    assert.equal(P.stepOf(null, ''), '');
    assert.equal(P.stepOf(null, 'low'), 'B');
    assert.equal(P.stepOf(null, 'mid'), 'C');
    assert.equal(P.stepOf(null, 'high'), 'E');
    const md = t => ({ total: t, items: [] });
    assert.equal(P.stepOf(md({ carbs: 8, fiber: 4, sugar: 2, protein: 30, fat: 15 }), 'low', Snap), 'A');
    assert.equal(P.stepOf(md({ carbs: 30, fiber: 2, sugar: 6, protein: 10, fat: 5 }), 'low', Snap), 'B');   /* clamped to the low band */
    assert.equal(P.stepOf(md({ carbs: 8, fiber: 4, sugar: 2, protein: 30, fat: 15 }), 'mid', Snap), 'C');   /* mid never shows A or B */
    assert.equal(P.stepOf(md({ carbs: 80, fiber: 1, sugar: 30, protein: 5, fat: 5 }), 'mid', Snap), 'D');
    assert.equal(P.stepOf(md({ carbs: 8, fiber: 4, sugar: 2, protein: 30, fat: 15 }), 'high', Snap), 'E');
    assert.equal(P.stepOf({ verdict: 'SELTEN' }, 'low'), 'C');
    assert.equal(P.stepOf({ verdict: 'NEIN' }, 'low'), 'D');
    assert.equal(P.stepOf({ verdict: 'NEIN', rule: 'glucose.high' }, 'low'), 'E');
    assert.equal(P.stepOf({ drink: true }, 'low'), 'E');
});

test('the mix: one letter at 60 % or more, else the two neighbouring letters with the most meals', () => {
    assert.equal(P.mix([]).label, '');
    assert.equal(P.mix(['A', 'A', 'A', 'B', 'C']).label, 'A');
    assert.equal(P.mix(['A', 'A', 'B', 'C']).label, 'A\u2013B');
    assert.equal(P.mix(['C', 'D', 'D', 'E', 'A']).label, 'C\u2013D');
    assert.deepEqual(P.mix(['B', 'B', 'E']).n, [0, 2, 0, 0, 1]);
});

test('the grid shows only the person\'s own room meals, newest first, never the caption', () => {
    const K = require('../community-chat-core.js');
    const uid = 'abcdef12-0000-4000-8000-000000000001', src = n => 'https://vnfwmifmsfecascwaody.supabase.co/storage/v1/object/public/media/' + uid + '/meal-' + n + '.jpg';
    const rows = [
        { id: '1', user_id: uid, room: 'all', created_at: '2026-12-01T10:00:00Z', body: '\u{1F37D} ' + src('aaaa') + '#l=low&n=Salmon%20bowl my secret caption', meal: { total: { carbs: 5 } } },
        { id: '2', user_id: uid, room: 'all', created_at: '2026-12-02T10:00:00Z', body: '\u{1F37D} ' + src('bbbb') + '#l=high&n=Waffles' },
        { id: '3', user_id: uid, room: 'other', created_at: '2026-12-03T10:00:00Z', body: '\u{1F37D} ' + src('cccc') + '#l=low&n=Hidden' },
        { id: '4', user_id: 'someone-else-1', room: 'all', created_at: '2026-12-04T10:00:00Z', body: '\u{1F37D} ' + src('dddd') + '#l=low&n=Stolen' },
        { id: '5', user_id: uid, room: 'all', created_at: '2026-12-05T10:00:00Z', body: 'just text' },
        { id: '2', user_id: uid, room: 'all', created_at: '2026-12-02T10:00:00Z', body: '\u{1F37D} ' + src('bbbb') + '#l=high&n=Waffles' }
    ];
    const list = P.meals(rows, K.meal, uid);
    assert.deepEqual(list.map(m => m.id), ['2', '1']);
    assert.equal(list[1].title, 'Salmon bowl');
    assert.ok(!JSON.stringify(list).includes('secret'));
    /* the server's public rows */
    const pub = P.meals([{ id: 'p1', src: src('eeee'), lvl: 'mid', n: 'Lentil%20soup', md: null, ts: 5 }, { id: 'p2', src: 'https://evil.example/x.jpg', lvl: 'low', n: 'x', ts: 9 }], null, '');
    assert.deepEqual(pub.map(m => m.title), ['Lentil soup']);
});

test('facts: sign, birthday as day and month (Today! on the day), type, level', () => {
    const f = P.facts({ sign: 'Gemini', md: { m: 6, d: 16 }, type: 'ENTP', lv: 4 }, 'en', PS, new Date(2026, 11, 20));
    assert.deepEqual(f.map(x => x.k), ['sign', 'bday', 'type', 'lv']);
    assert.match(f[0].t, /Gemini/);
    assert.match(f[1].t, /16 June/);
    assert.equal(f[3].t, 'Level 4');
    const today = P.facts({ sign: 'Gemini', md: { m: 6, d: 16 }, lv: 1 }, 'de', PS, new Date(2026, 5, 16));
    assert.match(today[1].t, /Heute!/);
    assert.equal(P.facts({}, 'es', PS)[0].t, 'Nivel 1');
});

test('every word is there in English, German and Spanish', () => {
    for (const [k, v] of Object.entries(P.TX)) { assert.equal(v.length, 3, k); for (const s of v) assert.ok(s && s.length, k); }
    /* changed 24 Dec 2026, night (the page is one bento box; Emmanuel: "The only thing that I would change is the name meals. We call
       it recipe, since that's what the main thing they're using this for"): on this page the word is Recipes / Rezepte / Recetas,
       and the words of the empty state moved to page-kit-core.js with the drawing (allEmptyO) */
    assert.equal(P.t('tabMeals', 'de'), 'Rezepte'); assert.equal(P.TX.meals, undefined); assert.deepEqual(PK.TX.recipes, ['Recipes', 'Rezepte', 'Recetas']);
    assert.equal(P.t('visitorFollow', 'es'), 'Seguir en LOWiSPIKE');
    assert.equal(P.t('pubOff', 'en'), 'Off · only members see you');
    assert.equal(PK.t('allEmptyO', 'en', { n: 'Ana' }), 'Ana hasn’t shared a recipe yet.'); assert.equal(PK.t('allEmptyT', 'de'), 'Noch keine Rezepte');
    /* the public sheet says what becomes public, and what never does, before it goes on */
    for (const l of ['en', 'de', 'es']) { assert.ok(P.t('shYes', l).length > 100); assert.ok(P.t('shNo', l).length > 60); }
    assert.match(P.t('shNo', 'en'), /health/);
    assert.match(P.t('shYes', 'en'), /never the year/);
});

test('the 404 page sends /@handle to the visitor page, on both hosts, and nothing else', () => {
    const html = read('404.html'), js = /<script>([\s\S]*?)<\/script>/.exec(html)[1];
    const go = p => { let to = ''; const w = {}; vm.runInNewContext(js, { window: w, location: { pathname: p, replace: u => { to = u; } }, decodeURIComponent }); return { to, base: w.__lowiBase }; };
    assert.deepEqual(go('/@Lena.Cooks'), { to: '/u/?lena.cooks', base: '/' });
    assert.deepEqual(go('/lowispike/@lena'), { to: '/lowispike/u/?lena', base: '/lowispike/' });
    assert.equal(go('/@lena/').to, '/u/?lena');
    assert.equal(go('/@a').to, '');
    assert.equal(go('/nothing').to, '');
    assert.equal(go('/@lena/x').to, '');
});

test('the server part: no anonymous table reads, public_page and public_recipe are the only anonymous calls, private by default', () => {
    const sql = read('supabase/tx/public_page_20261220.sql');
    assert.match(sql, /page_public boolean not null default false/);
    assert.match(sql, /profiles_handle_unique/);
    const anon = [...sql.matchAll(/grant execute on function public\.(\w+)\([^)]*\) to ([^;]+);/g)].filter(m => /\banon\b/.test(m[2])).map(m => m[1]).sort();
    assert.deepEqual(anon, ['page_norm', 'page_reserved', 'public_page', 'public_recipe']);   /* the two helpers are pure text checks: they read no table */
    for (const f of ['page_norm', 'page_reserved']) assert.ok(!new RegExp('function public\\.' + f + '[\\s\\S]*?\\$\\$([\\s\\S]*?)\\$\\$').exec(sql)[1].match(/\bfrom\s+public\./), f + ' reads no table');
    assert.ok(!/grant (select|insert|update|delete)[^;]* to anon/i.test(sql));
    assert.ok(/security definer/i.test(sql) && /set search_path/i.test(sql));
    assert.ok(!/caption/i.test((/function public\.page_meal[\s\S]*?\$\$([\s\S]*?)\$\$/.exec(sql) || [])[1] || 'caption'), 'page_meal never returns the caption');
    assert.ok(fs.existsSync(path.join(root, 'supabase/tx/public_page_check_20261220.sql')));
});

test('the app and the service worker load the page, one line each, in the block before birthday.js', () => {
    const idx = read('index.html'), sw = read('sw.js');
    const i = idx.indexOf('<script src="profile-page.js'), c = idx.indexOf('<script src="birthday.js');
    assert.ok(i > 0 && i < c && idx.slice(i, c).split('\n').length <= 14); /* 20 Dec 2026 (lead): the block before birthday grows with each feature; it stays in that block */
    assert.equal(idx.split('profile-page.js?v=').length, 2, 'loaded once');
    assert.ok(idx.includes('<link rel="stylesheet" href="profile-page.css'));
    assert.ok(sw.indexOf('STATIC.push("profile-page.js", "profile-page.css");') > 0 && sw.indexOf('STATIC.push("profile-page.js"') < sw.indexOf('STATIC.push("stone-letters-core.js"'));
});

test('the visitor page: our domain, the public key only, members go to the app, the food builder\'s LOWiSCORE when it is there', () => {
    const u = read('u/index.html');
    assert.ok(u.includes('../profile-page.js') && u.includes('../profile-page.css') && u.includes('../lowi-design.css'));
    assert.ok(u.includes('data-pp-visitor'));
    assert.match(u, /sb_publishable_/);
    assert.ok(!/service_role|sb_secret_/.test(u));
    assert.match(u, /location\.replace\('\.\.\/\?u='/);
    assert.match(u, /as=visitor/);
    assert.ok(u.includes("../lowi-ampel.js"));
    assert.ok(!/<meta name="robots" content="noindex">/.test(u), 'a public page can be found');
});

test('the page is private to its module: no XP, no health, no chatter, no second companion', () => {
    const js = read('profile-page.js');
    assert.ok(!/addXP|awardXP|LowiXP|\.xp\s*\+=/.test(js));
    /* changed 24 Dec 2026 (one profile editor; Emmanuel on his profile: "We should also have current weight and starting
       weight"): my OWN page shows my two weights, read from this phone. The privacy rule this line guarded still holds, said exactly:
       S.health is read in ONE place (myWeights, for my own view), a visitor page never draws a weight, another member's page draws
       only the one number their own "Show my weight in Community" switch already sends, and nothing here writes health anywhere. */
    assert.ok(!/\.cycle/i.test(js));
    { const a = js.indexOf('    function myWeights() {'), b = js.indexOf('    function weightHTML(st) {'), c = js.indexOf('    function statsHTML(st) {');
      assert.ok(a > 0 && b > a && c > b);
      assert.ok(!/S\.health|\.health\b/.test(js.slice(0, a) + js.slice(b)), 'S.health is read in one place: my own weights');
      assert.match(js.slice(b, c), /function weightHTML\(st\) \{\n        if \(st\.visitor\) return '';/, 'a visitor page never draws a weight');
      assert.match(js.slice(b, c), /if \(!p\.mine\) \{ const w = parseFloat\(String\(p\.w == null \? '' : p\.w\)/, 'another member: only what their switch already sends (w)');
      assert.ok(!/health|S\(\)/.test(js.slice(b, c).replace(/myWeights\(\)/g, '')), 'weightHTML itself reads no state');
      assert.ok(!/d\.w\b|d\.weight|p_weight|weight:/.test(js), 'no weight is read from or sent to the public page');
      assert.ok(!/goal|bmi|lost/i.test(js.slice(a, c)), 'no goal weight, no BMI, no "lost x kg"'); }
    assert.ok(!/herbSay|LowiHerb\.say|jellyTalk/.test(js));
    assert.match(js, /prefers-reduced-motion/);
    assert.match(read('profile-page.css'), /prefers-reduced-motion: reduce/);
});

/* changed 20 Dec 2026 (profile-one; Emmanuel on the person page: "I like this but the question don't fit here remove"): this test pinned
   the closeness picker's slot under Follow. The slot is gone; the choice is one quiet row on the page's More page. */
test('the closeness picker (friends-aquarium) is no longer on the person page: one quiet row on its More page', () => {
    const fa = read('friends-aquarium.js'), pp = read('profile-page.js');
    assert.ok(!/pp-slot-close/.test(pp) && !/pp-slot-close/.test(fa) && !/pp-slot-close/.test(read('profile-page.css')), 'no slot anywhere');
    assert.ok(!/function decorateSlot/.test(fa));
    /* changed 24 Dec 2026, night (the page is one bento box): Follow, Message and More are the header's corner controls now; still
       nothing else beside them, and the closeness choice stays on the More page */
    /* changed 28 Dec 2026 (the owner on another member's page: "the world button there, so random. Even the follow button is so random"): the same three in one row under the name */
    assert.match(pp, /return '<div class="pb-do">' \+ follow \+ msg \+ more \+ '<\/div>';/, 'nothing after the controls');
    assert.match(fa, /relHTML\(uid, n, card\.classList\.contains\('pp-morecard'\)\)/, 'the More page gets the quiet row');
    assert.match(pp, /class="cp-card pp-morecard" data-person="/, 'the More page is still the card friends-aquarium decorates');
});

test('every primary on the person pages wears the app\'s teal / mint accent (the Studio\'s +, the School\'s main button)', () => {
    const css = read('profile-page.css'), u = read('u/index.html');
    /* changed 24 Dec 2026, night (the page is one bento box): the See-all window and my Links tab joined the list of surfaces */
    assert.match(css, /\.pp-ov, \.pp-sw-ov, \.pp-more-ov, \.pp-page, \.pp-meal, \.pp-toast, \.pb-all-ov, \.pb-allv, \.pb-feedlinks \{ --ld-accent: #5eead4; --ld-accent-2: #2dd4bf;[^}]*--ld-on-accent: #04222a; \}/);
    assert.match(u, /:root \{ --ld-accent: #5eead4; --ld-accent-2: #2dd4bf;/);
    assert.match(read('studio/hub.css'), /--ld-accent:#5eead4;--ld-accent-2:#2dd4bf;/, 'the same as the Studio');
});

test('counts are a whole number or a dash, never NaN (a count header the server did not send)', () => {
    assert.equal(P.whole(NaN), null); assert.equal(P.whole(undefined), null); assert.equal(P.whole(null), null); assert.equal(P.whole(''), null);
    assert.equal(P.whole(-1), null); assert.equal(P.whole(true), null); assert.equal(P.whole('7'), 7); assert.equal(P.whole(0), 0); assert.equal(P.whole(12.7), 12);
    const js = read('profile-page.js');
    /* changed 24 Dec 2026 (one profile editor; Emmanuel on his profile: "Let's remove followers because our app is not about
       followers"): the follower count is not drawn any more, so the numbers row no longer reads it */
    /* changed 24 Dec 2026, night (the page is one bento box): the same rule, in the About box's line "N recipes · NN % LOWiSCORE" */
    /* changed 30 Dec 2026 (the owner: "we don't need photos, that's extra ... every photo should be in the recipe"; the link "twice ... below the profile ... automatically copies"): on my own page my photos count too, the same number as above the wall */
    assert.match(js, /const c = whole\(st\.count\), n = \(c != null \? c : st\.list\.length\) \+ \(st\.feed \? \(st\.photos \|\| \[\]\)\.length : 0\),/);
    assert.ok(!/tr\('followers'\)|followers: \[/.test(js), 'no follower count on a profile');
    assert.match(js, /whole\(n\.count\) != null \? Math\.max\(whole\(n\.count\), st\.list\.length\) : null/);
    assert.ok(!/typeof n\.count === 'number'/.test(js), 'typeof NaN is number: never the test');
});

test('Back on the person page is LowiR2\'s, never the rdA helper; a page lower in the stack is never reached by closing the pages above it', () => {
    const js = read('profile-page.js');
    /* changed 24 Dec 2026 (one profile editor; Emmanuel on his profile: "the 3 dots ... it's very confusing"): my own More page is gone,
       so three sheets are left: the page, another person's More page and the Public page sheet */
    /* changed 24 Dec 2026, night (the page is one bento box): a fourth sheet, the See-all window of the recipes */
    assert.equal((js.match(/ov\.setAttribute\('data-rda', 'skip'\)/g) || []).length, 5, 'the page, its More page, the Public page sheet, the See-all window and (28 Dec 2026) the big profile photo');
    assert.match(read('index.html'), /\[data-rda="skip"\]/, 'the helper still honours the skip');
    assert.match(js, /if \(was && R\.top && R\.top\(\) === was\.ov && was\.ov\.style\.display !== 'none'\) return was\.ov;/);
    assert.ok(!/R\.back\(R\.top\(\)\)/.test(js), 'opening a page never pops the pages above an older copy');
});

test('a meal opened from the page carries the person\'s companion picture, like the chat route', () => {
    const js = read('profile-page.js');
    /* changed 20 Dec 2026 (profile-one): the post is built with the whole grid (mealPosts), so the meal page can swipe through it */
    assert.match(js, /face: faceOf\(st\), lv: p\.lv,/); assert.match(js, /face: by\.face \|\| '', level: by\.lv \|\| 1,/);
    assert.match(js, /function faceOf\(st\)[\s\S]{0,200}st\.visitor \? st\.comp \|\| '' : faceSVG\(p\.uid, 'lm'/);
    assert.ok(!/face: p\.avatar/.test(js));
});
