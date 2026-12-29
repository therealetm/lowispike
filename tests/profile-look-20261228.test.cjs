/* 28 Dec 2026, somebody else's profile (the owner, with three phone screenshots): the page behind the three dots was "just broken",
   "when I click on someone's profile picture, I should be able to open it and see ... the complete quality", "the world button there, so
   random. Even the follow button is so random", and "people who I haven't added their social media, their page just looks weird because
   there's so much empty space at the bottom ... you can expand the images of their food more ... we don't have to do the see all". */
'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const root = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');
const K = require('../page-kit-core.js');
const pp = read('profile-page.js'), css = read('profile-page.css'), idx = read('index.html');
const PHONE = { w: 390, h: 844 }, IPAD = { w: 820, h: 1180 };
const food = n => Array.from({ length: n }, (_, i) => ({ i, name: 'Dinner ' + (i + 1), src: 'https://lena-kocht.example/' + i + '.jpg', pct: 80 }));
const draw = (kit, n, box, o) => { const op = Object.assign({ l: 'en', wall: true, acts: true, count: n }, o || {}), B = K.bento(kit, n, box || PHONE, op); return { B, html: K.bentoHTML(B, { name: 'Lena', about: true, photo: 'See the photo of Lena', avatar: '<b>L</b>', acts: '<div class="pb-do">ACTS</div>', recipes: food(Math.min(n, 5)), all: food(n), score: '80 % LOWiSCORE', more: false }, op) }; };
const NET = { links: [{ t: 'TikTok', u: 'https://www.tiktok.com/@lena.kocht' }, { t: 'Instagram', u: 'https://www.instagram.com/lena.kocht' }] };
const count = (s, re) => (s.match(re) || []).length;

test('without a channel every recipe is on the page itself: no five small pictures, no "See all", no empty row', () => {
    for (const n of [1, 2, 3, 4, 5, 6, 7, 18]) for (const box of [PHONE, { w: 320, h: 640 }, IPAD]) {
        const { B, html } = draw({}, n, box);
        assert.equal(B.shape, 'wall', n + ' recipes'); assert.equal(B.fits, true); assert.match(B.template, / auto$/, 'the last row grows with the pictures');
        assert.equal(count(html, /data-pp="meal" data-i="\d+"/g), n, 'each recipe once, each one opens');
        assert.ok(!/data-pb="all"|See all/.test(html), 'nothing to tap first');
        assert.match(html, n === 1 ? />1 recipe</ : new RegExp('>' + n + ' recipes<')); assert.ok(html.includes('80 % LOWiSCORE'));
        assert.ok(B.rows.every(r => r.h > 0 || r.k === 'gal'));
    }
});

test('with a channel, or without a recipe, nothing changes: the box as it was, with "See all"', () => {
    const a = draw(NET, 9); assert.notEqual(a.B.shape, 'wall'); assert.match(a.html, /data-pb="all"/); assert.match(a.html, /pb-k-tiktok/); assert.ok(!/pb-gal/.test(a.html));
    assert.notEqual(draw({}, 0).B.shape, 'wall');
    /* a link that is not a channel (a shop) stands above the recipes */
    const shop = draw({ links: [{ t: 'My shop', u: 'https://lena-kocht.example/shop' }] }, 6); assert.equal(shop.B.shape, 'wall'); assert.ok(shop.html.indexOf('My shop') < shop.html.indexOf('pb-gal'));
    /* only where the caller asks for it: the editor and the Feed tab's head keep their own drawing */
    assert.notEqual(K.bento({}, 9, PHONE, { l: 'en' }).shape, 'wall'); assert.notEqual(K.bento({}, 9, PHONE, { l: 'en', wall: true, edit: true }).shape, 'wall'); assert.notEqual(K.bento({}, 9, PHONE, { l: 'en', wall: true, only: 'head' }).shape, 'wall');
});

test('few recipes are big ones, so the page is full with one, two or three too; every row of the wall is complete', () => {
    const cells = { one: 6, tall: 6, wide: 6, half: 3, sm: 2 }, shape = n => [...draw({}, n).html.matchAll(/pb-a pb-a-([a-z-]+)/g)].map(m => m[1]);
    assert.deepEqual(shape(1), ['one']); assert.deepEqual(shape(2), ['tall', 'tall']); assert.deepEqual(shape(3), ['wide', 'half', 'half']);
    for (let n = 1; n <= 6; n++) { const s = shape(n); assert.equal(s.length, n); assert.equal(s.reduce((a, k) => a + (/^big/.test(k) ? 8 : cells[k]), 0) % 6, 0, n + ' recipes leave no hole'); }
    for (const k of ['one', 'tall', 'wide', 'half']) assert.match(css, new RegExp('\\.pb-a-' + k + ' \\{[^}]*aspect-ratio'), k);
});

test('the page does not turn into another one while it loads: the recipes wait for the links, at most 2.5 seconds', () => {
    assert.match(pp, /wait = !st\.visitor && !own && !st\.kitDone/); assert.match(pp, /setTimeout\(\(\) => \{ if \(!st\.kitDone\) \{ st\.kitDone = 1; paint\(st\); \} \}, 2500\)/);
    assert.ok(count(pp, /st\.kitDone = 1;/g) >= 3, 'an answer, a failure and the timer all end the wait');
});

test('scrolling adds the next recipes under the ones that are there, and an answer with nothing new ends it (it asked for ever)', () => {
    const f = pp.slice(pp.indexOf('    async function loadMore(st) {'), pp.indexOf('    function watchMore(st) {'));
    assert.match(f, /const had = st\.list\.length;/); assert.match(f, /if \(st\.list\.length <= had\) st\.more = false;/); assert.match(f, /if \(!growWall\(st\)\) paint\(st\);/);
    const g = pp.slice(pp.indexOf('    function growWall(st) {'), pp.indexOf('    async function loadMore(st) {'));
    assert.match(g, /if \(old\[i\]\) old\[i\]\.className = b\.className; else grid\.appendChild\(b\);/, 'pictures on the screen are never drawn again');
    assert.match(pp, /st\.el\.querySelector\('\.pb-gal \.pp-more-sent'\)/);
});

test('another member\'s head: Follow, Message and More in one row under the name, two of them in words, no globe', () => {
    const f = pp.slice(pp.indexOf('    function actsHTML(st) {'), pp.indexOf('    /* the About box'));
    assert.match(f, /if \(st\.visitor \|\| st\.gone \|\| st\.blocked \|\| p\.mine\) return '';/, 'never on my own page, a blocked one or the public page');
    assert.match(f, /IC\.msg \+ '<span>' \+ esc\(tr\('message'\)\) \+ '<\/span>/); assert.ok(!/IC\.world/.test(pp));
    assert.match(pp, /message: \['Message', 'Nachricht', 'Mensaje'\]/);
    const h = draw({}, 3).html; assert.ok(h.indexOf('pb-abt') < h.indexOf('ACTS') && h.indexOf('ACTS') < h.indexOf('pb-gal'));
    assert.match(css, /\.pb-do \{ display: flex;/); assert.ok(!/\.pb-bl\b|\.pb-br\b/.test(css), 'nothing hangs in the lower corners any more');
    /* the head is as much taller as the row needs */
    const no = K.bento({}, 3, PHONE, { l: 'en', wall: true }).rows[0].h, yes = K.bento({}, 3, PHONE, { l: 'en', wall: true, acts: true }).rows[0].h; assert.equal(yes - no, 54, 'the row is 44 px with 8 above it: a link and a sentence still fit whole');
});

test('the profile photo is a button of its own and opens big; Back, a tap and Escape close only the photo', () => {
    const h = K.headHTML({ name: 'Lena', about: true, photo: 'See the photo of Lena', avatar: '<b>L</b>' }, '', { l: 'en' });
    assert.match(h, /<button type="button" class="pb-av pb-avb" data-pp="photo" aria-haspopup="dialog" aria-label="See the photo of Lena">/); assert.match(h, /<button type="button" class="pb-abt" data-pb="open" data-k="about"/);
    assert.ok(!/<button[^>]*>(?:(?!<\/button>).)*<button/.test(h), 'no button inside a button');
    const f = pp.slice(pp.indexOf('    function openPhoto(st, b) {'), pp.indexOf('    /* ---- the More page'));
    assert.match(f, /setAttribute\('aria-modal', 'true'\)/); assert.match(f, /setAttribute\('data-rda', 'skip'\)/, 'one Back, not two (on iPad the helper\'s Back took the tap)');
    assert.match(f, /e\.key === 'Escape'\) \{ e\.preventDefault\(\); e\.stopImmediatePropagation\(\); shut\(\); \}/, 'one step');
    assert.match(css, /\.pp-bigpic img \{[^}]*object-fit: cover/); assert.match(css, /\.pp-big-in, \.pp-big-in \.pp-bigpic, \.pp-bigpic \.pp-bighd \{ animation: none; \}/);
    for (const k of ['photoA', 'photoT']) assert.match(pp, new RegExp(k + ": \\['[^']*\\{n\\}[^']*', '[^']*\\{n\\}[^']*', '[^']*\\{n\\}[^']*'\\]"));
});

test('a new profile photo is also kept sharp: the big file goes up first, and only then the small one says it is there', async () => {
    const src = /async uploadAvatar\(dataUrl, big\)\{[\s\S]*?\n    return upload\(n \+ "\.jpg", b, "image\/jpeg"\); \}/.exec(idx)[0];
    const make = fail => { const up = []; const f = new Function('live', 'uid', 'dataUrlBlob', 'upload', 'return {' + src + '}.uploadAvatar;')(true, 'u1', x => x && { x }, async n => { if (fail && /-big/.test(n)) throw new Error('full'); up.push(n); return 'https://lena-kocht.example/' + n; }); return { f, up }; };
    let m = make(); let u = await m.f('small', 'big'); assert.equal(m.up.length, 2); assert.match(m.up[0], /^u1\/avatar-\d+-hd-big\.jpg$/); assert.match(u, /\/avatar-\d+-hd\.jpg$/); assert.equal(m.up[0].replace('-big', ''), m.up[1]);
    m = make(true); u = await m.f('small', 'big'); assert.match(u, /\/avatar-\d+\.jpg$/, 'the big one failed: the old name, so nobody asks for a file that is not there');
    m = make(); u = await m.f('small'); assert.equal(m.up.length, 1); assert.match(u, /\/avatar-\d+\.jpg$/);
    const HD = new RegExp(/const HD = \/(.*)\/;/.exec(pp)[1]); assert.ok(HD.test('https://lena-kocht.example/u1/avatar-1766900000000-hd.jpg')); assert.ok(!HD.test('https://lena-kocht.example/u1/avatar-1766900000000.jpg'));
    assert.match(idx, /if \(size > 320 && s < size\) size = Math\.max\(320, s\);/, 'a small picture is never blown up');
});

test('the page behind the three dots is a list: no other file touches the person card\'s names any more', () => {
    /* the cause: creator-prep.css (loaded for everybody) had its own .cp-card and .cp-acts and pressed this page into one row */
    const own = new Set(['community-chat.css', 'community-chat.js', 'profile-page.css', 'profile-page.js', 'life-tree.css', 'life-tree.js', 'friends-aquarium.js', 'follow-meals.js', 'follow-meals.css']);
    assert.ok(!/(^|[^\w-])\.cp-[a-z]/.test(read('creator-prep.css')) && !/["' ]cp-(card|acts|act|row|list|page)\b/.test(read('creator-prep.js')));
    for (const f of fs.readdirSync(root).filter(x => /\.css$/.test(x) && !own.has(x))) { const m = /(^|[},\n]\s*)(\.cp-(?:card|acts|act))(?=[\s{,.:])[^{]*\{[^}]*display:/.exec(read(f)); assert.equal(m && m[2], null, f); }
    assert.match(css, /\.pp-more-ov \.pp-morecard \.cp-acts \{ display: grid; grid-template-columns: minmax\(0, 1fr\);/);
    const f = pp.slice(pp.indexOf('    function openMore(st) {'), pp.indexOf('    function openMore(st) {') + 3200);
    assert.match(f, /tr\('energyS'\)/); assert.match(f, /tr\('letterS'\)/); assert.match(read('life-tree.js'), /classList\.contains\('pp-morecard'\) \? '<small>' \+ esc\(tr\('addTreeS'\)\)/);
    for (const w of ['energyS', 'letterS']) assert.match(pp, new RegExp(w + ": \\['[^']+', '[^']+', '[^']+'\\]"));
});

test('"Add to my tree" opens over the person\'s page and Back lands there again, one step at a time', () => {
    const lt = read('life-tree.js');
    assert.match(lt, /if \(!o\.host && !o\.add && !ov && routable\(\)\)/, 'not in the Community room behind the page you are on'); assert.match(lt, /if \(ov && o\.add && o\.add\.uid\)/, 'closed before the answer came: no error');
    assert.ok(!/\.pp-morecard \.cp-tol'\)/.test(pp), 'the profile stays open under it');
    assert.match(lt, /ov\.setAttribute\('data-rda', 'skip'\)/); assert.match(lt, /sheet\.setAttribute\('data-rda', 'skip'\)/);
});

test('the message sheet and the letter pages wear the app\'s teal, no blue ring and no blue button', () => {
    const wn = read('world-notes.js'), sl = read('stone-letters.js');
    assert.ok(wn.includes("setAttribute('data-tb-keep', '')")); assert.match(wn, /#wnOv \.wn-go\{flex:1;background:#5eead4;color:#06262b/); assert.match(wn, /outline:2px solid #5eead4!important/); assert.ok(!/#12151d|#8fe7ff|#5aa1fb/.test(wn));
    assert.match(wn, /h: 'Message to \{n\}'/); assert.match(wn, /h: 'Nachricht an \{n\}'/); assert.match(wn, /h: 'Mensaje para \{n\}'/);
    assert.match(sl, /#slPage\{--ld-accent:#5eead4;/);
});

test('on a profile the round Back stands inside the header box, not across its corner', () => {
    assert.match(read('bottom-close.js'), /classList\.toggle\('bx-in', !!\(top && top\.closest && top\.closest\('\.pp-ov\.pb-ov'\)\)\)/); assert.match(read('bottom-close.css'), /@media \(max-width:519px\)\{\.lw-bx\.bx-in\{left:/);
});
