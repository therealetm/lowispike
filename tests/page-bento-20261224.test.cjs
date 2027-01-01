'use strict';
/* 24 Dec 2026, night: the page is ONE bento box (DECISIONS.md "the page is one bento box"). Emmanuel, after six preview rounds:
   "if someone opens a link tree, everything is in the first page, in the first click ... if I took a screenshot, I should be able
   to see everything." · "I like this Japanese bento box style ... Even the profile picture, everywhere, even the bio" · "what's
   not important gets smaller. Bento box." · "when you click on Instagram ... then opens her secondary channels, her brand
   channels. Like opening a bento box." · "maybe we can have the agency, [the walking club], and the newsletter ... so then it's like in
   threes" · "The only thing that I would change is the name meals. We call it recipe ... And the see all window needs to look
   extremely good. So build this universally for everyone."
   What this file holds:
   - the slots (page-kit-core.js slots): which link is big, which are medium, tall, small, and what waits behind "+N more"
   - a network opens a box only from two channels on; one channel opens directly
   - the sizes (bento): one screen at 390x844 and 393x852 with eleven links and five or more recipes, also with the phone's safe
     areas; a page that cannot fit scrolls like any page (320x568, landscape)
   - "Recipes" in three languages; no follower number; no e-mail in the header; nothing embedded, fetched or hot-linked
   - Edit and Share only on my own view; the weight never on the public page
   - the opened box is a dialog; See all is a mosaic with a bar that stays
   Fixture people, hosts and brands only (Lena, Tom; lena-kocht.example; "Lena's Kitchen"; "Walking Club"). */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const K = require('../page-kit-core.js'), P = require('../profile-page.js'), G = require('../page-guide-core.js');
const core = read('page-kit-core.js'), pp = read('profile-page.js'), css = read('profile-page.css'), kcss = read('page-kit.css'), u = read('u/index.html');
const code = s => s.replace(/\/\*[\s\S]*?\*\//g, '');
const count = (s, re) => (s.match(re) || []).length;
const U = '00000000-0000-4000-8000-00000000c0c0';
const PIC = i => 'https://vnfwmifmsfecascwaody.supabase.co/storage/v1/object/public/media/' + U + '/meal-abcd000' + i + '.jpg';

/* the eleven-link creator: two profiles on two networks, one video channel, a brand site, a club, a newsletter, an agency contact
   page, a podcast, a shop link tagged ad, a referral tagged ad */
const BRAND = { t: 'Lena\'s Kitchen', s: 'My brand', u: 'https://lena-kocht.example/' };
const ELEVEN = [BRAND,
    { t: 'Agency', s: 'For brands', u: 'https://agentur.example/lena' },
    { t: 'Walking Club', s: 'Berlin', u: 'https://walking-club.example/' },
    { t: 'Newsletter', s: 'Lena\'s Kitchen', u: 'https://lena-kocht.example/newsletter', k: 'news' },
    { t: 'Podcast', s: 'Satt & Glücklich', u: 'https://open.spotify.com/show/0abcDEF123', k: 'podcast' },
    { t: 'Amazon', s: 'My kitchen tools', u: 'https://www.amazon.de/shop/lena.kocht', k: 'shop', ad: true },
    { t: 'ClassFit', s: '1 month free', u: 'https://classfit.example/invite/?ref=LENA', ad: true },
    { t: 'Instagram: Lena\'s Kitchen', u: 'https://www.instagram.com/lenas.kitchen' },
    { t: 'TikTok', u: 'https://www.tiktok.com/@lena.kocht' },
    { t: 'TikTok: Lena\'s Kitchen', u: 'https://www.tiktok.com/@lenas.kitchen' },
    { t: 'YouTube', u: 'https://www.youtube.com/@lenakocht' }];
const LEGAL = { mode: 'link', url: 'https://lena-kocht.example/impressum', privacy_url: 'https://lena-kocht.example/datenschutz' };
const eleven = () => ({ v: 1, bio: 'Low-carb dinners in 20 minutes. Berlin.', social: { instagram: 'https://www.instagram.com/lena.kocht' }, links: ELEVEN.map(x => Object.assign({}, x)), legal: Object.assign({}, LEGAL) });
const plain = n => ({ links: Array.from({ length: n }, (_, i) => ({ t: 'Link ' + (i + 1), u: 'https://lena-kocht.example/l' + i })) });
const recipes = n => Array.from({ length: n }, (_, i) => ({ src: PIC(i % 10), title: 'Dish ' + (i + 1), a: 'Open the recipe Dish ' + (i + 1) }));
const O = { l: 'en', name: 'Lena', foot: true }, PHONE = { w: 390, h: 844 };
const person = n => ({ name: 'Lena', link: 'lowispike.com/@lena', about: true, avatar: '<b>L</b>', recipes: recipes(Math.min(n, 5)) });
const page = (kit, n, box, o) => { const oo = Object.assign({ count: n }, O, o), B = K.bento(kit, n, box || PHONE, oo); return { B, html: K.bentoHTML(B, person(n), oo) }; };
const names = a => a.map(x => x.t);

test('the eleven-link creator: brand big, agency / club / newsletter medium, three networks tall, podcast and the two ads small', () => {
    const S = K.slots(eleven(), O);
    assert.equal(S.high.t, 'Lena\'s Kitchen'); assert.equal(S.high.s, 'My brand');
    assert.deepEqual(names(S.mid), ['Agency', 'Walking Club', 'Newsletter']);
    assert.deepEqual(names(S.small), ['Podcast', 'Amazon', 'ClassFit']); assert.deepEqual(S.small.map(x => !!x.ad), [false, true, true]);
    assert.deepEqual(S.soc.map(g => g.net + ':' + g.n), ['instagram:2', 'tiktok:2', 'youtube:1']);
    assert.deepEqual(S.soc[0].list.map(c => c.h), ['@lena.kocht', '@lenas.kitchen']); assert.equal(S.soc[0].list[1].s, 'Lena\'s Kitchen', 'the brand channel keeps its own words');
    assert.deepEqual(S.more, []); assert.equal(S.codes.length, 0); assert.equal(S.links, 7);
    /* every row is a row of three, as he asked ("so then it's like in threes") */
    const { B, html } = page(eleven(), 8);
    assert.deepEqual(B.rows.map(r => r.k + (r.n ? ':' + r.n : '')), ['head', 'rec', 'high', 'mid:3', 'soc:3', 'small:3']);
    for (const c of ['pb-row pb-r-mid pb-n3', 'pb-row pb-r-soc pb-n3', 'pb-row pb-r-small pb-n3 pb-last']) assert.ok(html.includes('class="' + c + '"'), c);
    /* each of the eleven links and the Instagram symbol is reachable exactly once: on the tray or in a channel box */
    const all = html + K.boxHTML(B, 'net:instagram', O) + K.boxHTML(B, 'net:tiktok', O);
    for (const x of ELEVEN.concat([{ u: 'https://www.instagram.com/lena.kocht' }])) assert.equal(all.split('href="' + x.u + '"').length - 1, 1, x.u);
});

test('slots for 0, 1, 2, 3, 5, 7, 11 and 16 links: one big, then rows of two or three, never more than seven tiles', () => {
    const shape = n => { const S = K.slots(plain(n), O); return [S.high ? 1 : 0, S.mid.length, S.small.length, S.more.length]; };
    assert.deepEqual(shape(0), [0, 0, 0, 0]); assert.deepEqual(shape(1), [1, 0, 0, 0]); assert.deepEqual(shape(2), [1, 1, 0, 0]); assert.deepEqual(shape(3), [1, 2, 0, 0]);
    assert.deepEqual(shape(4), [1, 3, 0, 0]); assert.deepEqual(shape(5), [1, 2, 2, 0], 'four after the big one: two and two, never three and one');
    assert.deepEqual(shape(6), [1, 3, 2, 0]); assert.deepEqual(shape(7), [1, 3, 3, 0]);
    assert.deepEqual(shape(8), [1, 3, 3, 2], 'eight: six tiles and "+2 more"'); assert.deepEqual(shape(11), [1, 3, 3, 5]); assert.deepEqual(shape(16), [1, 3, 3, 10]);
    assert.deepEqual(shape(24), [1, 3, 3, 18], 'the most a page can hold');
    assert.equal(K.CAP, 7);
    for (const n of [0, 1, 2, 3, 5, 7, 11, 16]) {
        const S = K.slots(plain(n), O), tiles = (S.high ? [S.high] : []).concat(S.mid, S.small);
        assert.ok(tiles.length <= K.CAP && S.mid.length <= 3 && S.small.length <= 3, n + ' links');
        const real = tiles.filter(x => x.kind === 'link').concat(S.more);
        assert.deepEqual(names(real), names(plain(n).links), n + ' links: every link once, in the member\'s order');
        if (n > K.CAP) { const last = S.small[S.small.length - 1]; assert.equal(last.kind, 'more'); assert.equal(last.t, '+' + (n - 6) + ' more'); assert.equal(last.n, S.more.length); }
        else assert.ok(!tiles.some(x => x.kind === 'more'));
    }
    /* sixteen links of the creator plus codes and Contact: the Codes tile keeps its place before "+N more" */
    const k = eleven(); k.links = k.links.slice(0, 7).concat(plain(5).links, k.links.slice(7)); k.codes = [{ brand: 'Knife shop', code: 'LENA10' }, { brand: 'Tom bakes', code: 'TOM5' }]; k.contact = { email: 'mgmt@lena-kocht.example' };
    const S = K.slots(k, O);
    assert.deepEqual(S.small.map(x => x.kind), ['link', 'codes', 'more']); assert.equal(S.small[1].s, '2 codes'); assert.equal(S.more.length, 8); assert.equal(S.more[S.more.length - 1].kind, 'mail', 'Contact is in the box, one tap away');
    assert.equal(K.slots(null, O).high, null); assert.equal(K.slots('x', O).soc.length, 0); assert.equal(K.slots({ links: 'no' }, O).links, 0);
});

test('a network opens a box only from two channels on; one channel opens directly; more than three networks become ordinary tiles', () => {
    const one = page({ social: { instagram: 'https://www.instagram.com/lena.kocht' } }, 0).html;
    assert.match(one, /<a class="pb-t pb-soc pb-k-instagram" href="https:\/\/www\.instagram\.com\/lena\.kocht" target="_blank" rel="noopener nofollow" aria-label="Lena on Instagram, @lena\.kocht \(opens in a new tab\)">/);
    assert.ok(!one.includes('pb-stack') && !one.includes('data-k="net:instagram"') && one.includes('<span>@lena.kocht</span>'));
    const d = page(eleven(), 0), two = d.html;
    /* changed 25 Dec 2026 (Emmanuel: "They should open not on top like a pop-up, but they should open below it like a pop-down."): the tile is a disclosure (aria-expanded), not the opener of a dialog */
    assert.match(two, /<button type="button" class="pb-t pb-soc pb-k-instagram pb-stack" data-pb="open" data-k="net:instagram" aria-expanded="false" aria-label="Instagram: opens 2 channels">/);
    assert.ok(two.includes('<span>2 channels</span>')); assert.equal(count(two, /pb-stack/g), 2, 'Instagram and TikTok; YouTube has one channel');
    assert.match(css, /\.pb-stack::after \{ content: "";/, 'the lid: a second edge above a tile that opens');
    /* the opened box: a named group (no dim layer, no dialog since 25 Dec 2026, same owner sentence), an X of 48 px that the app's round Back leaves alone, one tile per channel */
    const box = K.boxHTML(d.B, 'net:instagram', O);
    assert.match(box, /^<div class="pb-box pb-k-instagram" role="group" aria-label="Instagram" data-back-layer>/);
    assert.ok(!/pb-dim|role="dialog"|aria-modal|tabindex/.test(box), 'nothing lies over the page and nothing holds the focus');
    assert.match(box, /<button type="button" class="pb-x" data-pb="close" data-no-bx aria-label="Close">/); assert.match(css, /\.pb-x \{[^}]*width: 48px; height: 48px;/);
    assert.equal(count(box, /class="pb-t pb-soc pb-chan pb-k-instagram"/g), 2);
    assert.ok(box.includes('aria-label="@lenas.kitchen. Lena&#39;s Kitchen (opens in a new tab)"') && box.includes('<b>lenas.kitchen</b><small><span>Lena&#39;s Kitchen</span></small>'));
    assert.equal(K.boxHTML(d.B, 'net:youtube', O), '', 'no box for one channel'); assert.equal(K.boxHTML(d.B, 'net:nope', O), ''); assert.equal(K.boxHTML(d.B, 'more', O), '');
    assert.equal(K.boxHTML(d.B, 'net:instagram', { l: 'de' }).includes('aria-label="Schließen"'), true);
    /* five networks: the first three are tall tiles, the others ordinary tiles, nothing is lost */
    const many = { social: { instagram: 'https://www.instagram.com/lena.kocht', tiktok: 'https://www.tiktok.com/@lena.kocht', youtube: 'https://www.youtube.com/@lenakocht', pinterest: 'https://www.pinterest.com/lenakocht', facebook: 'https://www.facebook.com/lenakocht' } };
    const S = K.slots(many, O); assert.equal(S.soc.length, 3);
    assert.deepEqual(S.soc.map(g => g.net), ['instagram', 'tiktok', 'youtube']); assert.deepEqual(names([S.high].concat(S.mid)).sort(), ['Facebook', 'Pinterest']);
    assert.ok(/lenakocht/.test(S.high.s) && /lenakocht/.test(S.mid[0].s), 'each says which account');
    /* a link tagged as advertising or given a kind is never folded into a channel */
    const ad = K.slots({ links: [{ t: 'Instagram shop', u: 'https://www.instagram.com/lena.shop', ad: true }] }, O); assert.equal(ad.soc.length, 0); assert.equal(ad.high.ad, true);
});

test('one screen: eleven links and five or more recipes fit 390x844 and 393x852, with and without the phone\'s safe areas', () => {
    for (const box of [{ w: 390, h: 844 }, { w: 393, h: 852 }, { w: 390, h: 844, top: 55, bottom: 34 }, { w: 393, h: 852, top: 67, bottom: 34 }, { w: 430, h: 932, top: 67, bottom: 34 }, { w: 360, h: 740 }, { w: 375, h: 667 }]) {
        for (const n of [5, 8, 23]) for (const kit of [eleven(), Object.assign(eleven(), { links: eleven().links.concat(plain(5).links) })]) {
            const B = K.bento(kit, n, box, O), tag = JSON.stringify(box) + ' ' + kit.links.length + ' links ' + n + ' recipes';
            assert.equal(B.fits, true, tag); assert.equal(B.scroll, false, tag); assert.ok(B.total <= box.h, tag + ': ' + B.total);
            assert.equal(B.rows.length, 6, tag);
            const by = Object.fromEntries(B.rows.map(r => [r.k, r.h]));
            assert.ok(by.small >= 44 && by.mid >= 84 && by.soc >= 92 && by.high >= 72 && by.rec >= 142 && by.head >= 124, tag + ' ' + JSON.stringify(by));
            assert.equal(B.template, B.rows.map(r => r.h + 'px').join(' '), 'fixed rows: the tray is exactly as high as planned');
        }
    }
    /* the two sizes he named: nothing is squeezed, the header keeps its full height */
    for (const box of [{ w: 390, h: 844 }, { w: 393, h: 852 }]) { const B = K.bento(eleven(), 8, box, O); assert.equal(B.tight, false); assert.equal(B.rows[0].h, 146); assert.ok(box.h - B.total <= 4, 'the tray fills the screen: ' + B.total); }
    /* fewer things: the tray is as high as its rows need, never stretched over the screen */
    const few = K.bento(plain(2), 0, PHONE, O); assert.ok(few.total < 500 && few.fits);
    /* a tablet or a desktop: the tray is centred. Changed 25 Dec 2026 (Emmanuel: "on the iPad it looks bad. On the computer also it looks bad. So make it that it looks good on the screen."):
       it is no longer a phone's width there: one larger column up to 640 px on a tablet upright (tests/page-popdown-20261225.test.cjs has the rest) */
    const wide = K.bento(eleven(), 8, { w: 820, h: 1180 }, O); assert.equal(wide.w, K.SIZE.lg.maxW); assert.ok(wide.w >= 600 && wide.w <= 680); assert.equal(wide.fits, true); assert.equal(wide.mode, 'lg');
    assert.ok(K.SIZE.maxW >= 430 && K.SIZE.maxW <= 480, 'a phone on its side or a small window keeps the phone\'s box');
    assert.match(css, /\.pb \{[^}]*margin: 0 auto;/);
});

test('a page that cannot fit scrolls like any page: 320x568 with recipes, landscape; rows keep their smallest size, nothing shrinks further', () => {
    for (const box of [{ w: 320, h: 568 }, { w: 844, h: 390 }, { w: 320, h: 480 }]) {
        const B = K.bento(eleven(), 8, box, O), tag = JSON.stringify(box);
        assert.equal(B.fits, false, tag); assert.equal(B.scroll, true, tag); assert.ok(B.total > box.h, tag);
        const by = Object.fromEntries(B.rows.map(r => [r.k, r.h]));
        assert.ok(by.small >= 44 && by.mid >= 84 && by.soc >= 92 && by.high >= 72 && by.rec >= 142 && by.head >= 124, tag + ' ' + JSON.stringify(by));
        assert.match(B.template, /^minmax\(\d+px, ?auto\)/, 'rows may grow with big text');
        assert.ok(page(eleven(), 8, box).html.includes('class="pb pb-scroll'), tag);
    }
    /* without recipes the eleven links still fit a 320x568 phone */
    assert.equal(K.bento(eleven(), 0, { w: 320, h: 568 }, O).fits, true);
    assert.match(css, /\.pb-narrow \.pb-small \{/); assert.ok(page(eleven(), 0, { w: 320, h: 568 }).html.includes('pb-narrow'));
    /* a height that is not known (the guide's preview, a server render): every row at its ideal height, no clipping */
    const nat = K.bento(eleven(), 8, { w: 390 }, Object.assign({ natural: true }, O)); assert.equal(nat.scroll, false); assert.ok(nat.rows.every(r => r.h >= 44));
    for (const bad of [null, {}, { w: 'x', h: NaN }, { w: -5, h: -5 }, { w: 1e9, h: 1e9 }]) { const B = K.bento(eleven(), 8, bad, O); assert.ok(B.rows.length === 6 && B.rows.every(r => Number.isFinite(r.h) && r.h >= 44), JSON.stringify(bad)); }
});

test('the recipe block: five or more show one big, three small and "See all"; one to four their own arrangement; none draws nothing', () => {
    assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 60].map(n => K.recipeShape(n, {})), ['', 'one', 'two', 'three', 'four', 'five', 'five', 'five']);
    assert.equal(K.recipeShape(0, { own: true }), 'add'); assert.equal(K.recipeShape(0, { loading: true }), 'five'); assert.equal(K.recipeShape(0, { err: true }), 'err'); assert.equal(K.recipeShape(9, { noRecipes: true }), '');
    const five = page(eleven(), 8).html, a = five.indexOf('<div class="pb-rec pb-five"'), block = five.slice(a, five.indexOf('</div>', a));
    assert.ok(a > 0); assert.equal(count(block, /data-pp="meal" data-i="/g), 4, 'four recipes open');
    assert.match(block, /<button type="button" class="pb-t pb-m pb-m0" data-pp="meal" data-i="0" aria-label="Open the recipe Dish 1"><img class="pb-bg" alt="" loading="lazy" decoding="async" src="[^"]+"><span class="pb-lbl">Recipes<\/span><\/button>/);
    assert.match(block, /<button type="button" class="pb-t pb-m pb-seeall" data-pb="all" aria-haspopup="dialog" aria-label="See all 8 recipes"><img [^>]+><span class="pb-alltx">See all<\/span><\/button>$/);
    for (const [n, cls] of [[1, 'pb-one'], [2, 'pb-two'], [3, 'pb-three'], [4, 'pb-four']]) {
        const h = page(eleven(), n).html; assert.ok(h.includes('<div class="pb-rec ' + cls + '"'), cls);
        assert.equal(count(h, /data-pp="meal" data-i="/g), n); assert.ok(!h.includes('data-pb="all"'), n + ' recipes: no "See all"'); assert.ok(h.includes('<span class="pb-lbl">Recipes</span>'));
    }
    const none = page(eleven(), 0); assert.ok(!none.html.includes('pb-rec') && !none.B.rows.some(r => r.k === 'rec'), 'no recipe: no block, the other rows move up');
    /* my own empty page: a quiet tile in words, never a blank */
    const mine = page(eleven(), 0, PHONE, { own: true, quiet: true }); assert.ok(mine.html.includes('class="pb-t pb-addrec') && mine.html.includes('Add your first recipe') && mine.html.includes('data-pp="camera"'));
    assert.equal(mine.B.rows[1].k, 'rec'); assert.equal(mine.B.rows[1].h, 56);
    /* somebody else's page with nothing at all says so in words */
    const bare = page(null, 0); assert.ok(bare.html.includes('<b>No recipes yet</b><p>Lena hasn’t shared a recipe yet.</p>')); assert.ok(!page(null, 0, PHONE, { own: true, quiet: true }).html.includes('No recipes yet'));
    assert.match(css, /\.pb-five, \.pb-four, \.pb-three \{ grid-template-columns: repeat\(4, minmax\(0, 1fr\)\); grid-template-rows: repeat\(2, minmax\(0, 1fr\)\); \}/);
    assert.match(css, /\.pb-five \.pb-m0, \.pb-four \.pb-m0, \.pb-three \.pb-m0 \{ grid-column: span 2; grid-row: span 2; \}/, 'the first recipe is the big one, two by two');
    assert.match(css, /\.pb-two \{ grid-template-columns: repeat\(2, minmax\(0, 1fr\)\); \}/); assert.match(css, /\.pb-one \{ grid-template-columns: minmax\(0, 1fr\); \}/);
});

test('"Recipes" is the word on this page, in three languages; "meals" is gone from the page, its sheets and the guide\'s page words', () => {
    assert.deepEqual(K.TX.recipes, ['Recipes', 'Rezepte', 'Recetas']); assert.deepEqual(P.TX.tabMeals, ['Recipes', 'Rezepte', 'Recetas']);
    assert.deepEqual(K.TX.seeAll, ['See all', 'Alle ansehen', 'Ver todas']); assert.deepEqual(K.TX.allT, ['{n}’s recipes', 'Rezepte von {n}', 'Recetas de {n}']); assert.deepEqual(K.TX.allMine, ['Your recipes', 'Deine Rezepte', 'Tus recetas']);
    assert.equal(K.t('nRecipes', 'de', { n: 8 }), '8 Rezepte'); assert.equal(K.t('oneRecipe', 'es'), '1 receta'); assert.equal(K.t('seeAllA', 'de', { n: 8 }), 'Alle 8 Rezepte ansehen');
    assert.equal(K.t('channels', 'de', { n: 2 }), '2 Kanäle'); assert.equal(K.t('channels', 'es', { n: 3 }), '3 canales'); assert.deepEqual(K.TX.ad, ['Ad', 'Anzeige', 'Anuncio']);
    assert.deepEqual(K.TX.madeWith, ['Made with LOWiSPIKE', 'Erstellt mit LOWiSPIKE', 'Hecho con LOWiSPIKE']);
    for (const l of ['en', 'de', 'es']) { const h = page(eleven(), 8, PHONE, { l }).html; assert.ok(h.includes('<span class="pb-lbl">' + K.t('recipes', l) + '</span>'), l); assert.ok(h.includes('<em class="pb-ad">' + K.t('ad', l) + '</em>'), l); }
    /* every word of the page, in three languages, without an emoji, and none of them says meal / Mahlzeit / comida */
    const pageWords = ['recipes', 'oneRecipe', 'nRecipes', 'seeAll', 'seeAllA', 'allT', 'allMine', 'allEmptyT', 'allEmptyO', 'allEmptyMe', 'openCam', 'addRecipe', 'recErr', 'retry', 'channels', 'netOpenA', 'more', 'moreA', 'moreT', 'codes', 'codesN', 'codesA', 'video', 'aboutA', 'close', 'back', 'madeWith', 'madeA', 'addLinks', 'addLinksS'];
    for (const k of pageWords) { assert.ok(Array.isArray(K.TX[k]) && K.TX[k].length === 3, k); for (const s of K.TX[k]) { assert.ok(s && s.trim(), k); assert.ok(!/\bmeals?\b|Mahlzeit|\bcomidas\b/i.test(s), k + ': ' + s); assert.ok(!/\p{Extended_Pictographic}/u.test(s), k); } }
    for (const k of ['tabMeals', 'followA', 'followingA', 'tileA', 'tileA0', 'aboutT', 'aboutMe', 'pctLine', 'sharePageO', 'mailA']) { assert.equal(P.TX[k].length, 3, k); for (const s of P.TX[k]) assert.ok(!/\bmeals?\b|Mahlzeit|\bcomidas\b/i.test(s), k + ': ' + s); }
    for (const k of ['meals', 'tap', 'emptyT', 'emptyO', 'emptyMe', 'loadErr']) assert.equal(P.TX[k], undefined, k + ' went with the old page');
    for (const k of ['linksA', 'tabMeals', 'tabLinks', 'tabsA', 'postsLinks', 'showAll', 'showLess']) assert.equal(K.TX[k], undefined, k + ' went with the tabs');
    /* the guide's words about the page */
    /* 25 Dec 2026, rewritten (Emmanuel: "It's confusing to set up what will be in what box."): the editor is the box now, so the
       sentence under a list row ("The first link is shown big on your page.") went with the list. The big place says it itself,
       where it is: the dashed big box on an empty page, and the first line of each link's sheet. */
    for (const k of ['toTop', 'toTopS', 'isTopS']) assert.equal(G.TX[k], undefined, k + ' went with the list');
    assert.deepEqual(G.TX.freeBig, ['Your main link', 'Dein Hauptlink', 'Tu enlace principal']);
    assert.deepEqual(G.TX.wBig, ['The big box on your page.', 'Die große Kachel auf deiner Seite.', 'La casilla grande de tu página.']);
    assert.deepEqual(G.TX.linksIcons, ['Your channels', 'Deine Kanäle', 'Tus canales']);
    const g = read('page-guide.js'); assert.ok(!/pk-tophint|pkTopS/.test(g)); assert.match(g, /return \{ q: tr\('linkQ'\), s: C\.whereLine\(S, ref, lang\(\)\),/, 'the link sheet\'s first line says where the link is');
    for (const k of Object.keys(G.TX)) for (const s of G.TX[k]) assert.ok(!/Links tab|Tab „Links“|pestaña «?Enlaces/i.test(s), k + ': ' + s);
});

test('no follower number anywhere on the page, and no e-mail address in the header', () => {
    const k = eleven(); k.contact = { email: 'mgmt@lena-kocht.example', show: true }; k.codes = [{ brand: 'Knife shop', code: 'LENA10' }];
    const d = page(k, 8), html = d.html + K.boxHTML(d.B, 'net:instagram', O) + K.boxHTML(d.B, 'codes', O) + K.allHTML({ name: 'Lena', count: 8, recipes: recipes(8) }, { l: 'en', back: true });
    for (const l of ['en', 'de', 'es']) assert.ok(!/follower|abonnent|seguidor/i.test(page(k, 8, PHONE, { l }).html), l);
    assert.ok(!/follower|abonnent|seguidor/i.test(html)); assert.ok(!/followers|abonnenten|seguidores/i.test(Object.values(K.TX).flat().join('|')));
    /* the count the follow state carries is kept for the follow button's own bookkeeping; no drawing function reads it */
    const draw0 = pp.indexOf('    function factsHTML(st) {'), draw1 = pp.indexOf('    async function loadKit(st) {'); assert.ok(draw0 > 0 && draw1 > draw0);
    assert.ok(!/followers/.test(code(pp.slice(draw0, draw1))) && !/followers: \[|tr\('followers'\)/.test(pp), 'the page never draws the count it may be sent');
    const head = h => h.slice(h.indexOf('<div class="pb-c pb-head'), h.indexOf('</h1>'));
    assert.ok(head(d.html).includes('Low-carb dinners in 20 minutes. Berlin.') && head(d.html).includes('lowispike.com/@lena'));
    assert.ok(!/mailto:|@lena-kocht\.example/.test(head(d.html)), 'the address is on the Contact tile or in the About box');
    assert.equal((d.html + K.boxHTML(d.B, 'more', O)).split('href="mailto:mgmt@lena-kocht.example"').length - 1, 1, 'Contact is a tile: on the tray, or with this many links in the "+N more" box');
    const small = Object.assign(eleven(), { contact: k.contact }); small.links = small.links.slice(0, 3); const sm = page(small, 0).html;
    assert.match(sm, /<a class="pb-t pb-mid pb-k-mail" href="mailto:mgmt@lena-kocht\.example" aria-label="[^"]*"><i class="pb-th" aria-hidden="true">.*?<\/i><span class="pb-tx"><b>Contact<\/b><small><span>mgmt@lena-kocht\.example<\/span><\/small><\/span><\/a>/, 'the address is on the tile only because the owner chose to show it');
    assert.ok(!head(sm).includes('mgmt@')); delete small.contact.show; assert.ok(!page(small, 0).html.includes('mgmt@lena-kocht.example</span>'), 'else the tile just says Contact');
    const hsrc = core.slice(core.indexOf('    function headHTML('), core.indexOf('    function bentoHTML(')); assert.ok(!/mail|contact/i.test(code(hsrc)));
    assert.match(pp, /\(c && c\.email && c\.show \? '<a class="pb-pill pb-mail" href="mailto:' \+ esc\(c\.email\)/, 'About shows the address only when the owner chose to show it');
});

test('nothing is embedded, fetched or hot-linked: no iframe, no new network call, pictures only from our own storage', () => {
    const k = eleven(); k.links[0].m = PIC(1); k.links.push({ t: 'Salmon bowl in 10 minutes', u: 'https://www.youtube.com/watch?v=abc123DEF45' });
    const r = K.clean(k, { uid: U }); assert.equal(r.ok, true, JSON.stringify(r.errors));
    const d = page(r.kit, 8), html = d.html + K.boxHTML(d.B, 'net:instagram', O) + K.boxHTML(d.B, 'net:tiktok', O) + K.boxHTML(d.B, 'more', O) + K.allHTML({ name: 'Lena', count: 8, recipes: recipes(8) }, { l: 'en' });
    assert.ok(!/<iframe|<embed|<object|<video|<audio|<script|srcset=|background-image|url\(/i.test(html));
    const imgs = [...html.matchAll(/<img [^>]*src="([^"]*)"/g)].map(m => m[1]); assert.ok(imgs.length >= 6);
    for (const s of imgs) assert.match(s, /^https:\/\/vnfwmifmsfecascwaody\.supabase\.co\/storage\/v1\/object\/public\/media\//, s);
    /* 25 Dec 2026 ("every tile can have a picture"): the big tile's picture is ONE rounded picture on the right, not a background any
       more (was: '<img class="pb-bg" ...>' filling the tile, which the recipe block's own first photo also satisfied). The link's own
       pictures (kit key p) are pinned in tests/page-pics-app-20261225.test.cjs. */
    /* changed 25 Dec 2026 (Emmanuel, about a brand tile that showed what is inside it: "it should be her store slash main page with her branding colors"): the big tile with its own picture is marked pb-brand,
       and that ONE picture is asked for in the way that lets the page read its colour (crossorigin, class pb-bp). Still our own storage only. */
    assert.ok(html.includes('class="pb-t pb-high pb-k-link has-pic pb-brand"') && html.includes('<i class="pb-hp" aria-hidden="true"><img class="pb-pic pb-lp pb-bp" crossorigin="anonymous" alt="" loading="lazy" decoding="async" src="' + PIC(1) + '"></i>'), 'the big tile wears the picture the person chose (her own recipe photo)');
    /* a picture from anywhere else never reaches the page: the kit rule refuses it, and the drawing draws nothing for a non-https address */
    for (const m of ['https://cdn.other.example/pic.jpg', 'https://i.ytimg.com/vi/abc/hq720.jpg', 'data:image/png;base64,AAAA', 'javascript:alert(1)']) {
        const bad = K.clean({ links: [{ t: 'a', u: 'https://lena-kocht.example/', m }] }, { uid: U }); assert.equal(bad.kit.links[0].m, undefined, m);
        assert.ok(!page({ links: [{ t: 'a', u: 'https://lena-kocht.example/', m }] }, 0).html.includes('<img'), m);
    }
    assert.ok(!K.allHTML({ name: 'Lena', recipes: [{ src: 'javascript:alert(1)', title: 'x' }, { src: '//evil.example/x.jpg', title: 'y' }] }, { l: 'en' }).includes('<img'));
    /* a video link gets a play mark; no thumbnail from the video site.
       Changed 25 Dec 2026 (Emmanuel, on another link service's podcast preview: "you see how the preview looks like"): this said "and
       stays a link: no player", and the lines below refused any iframe and the player's host anywhere. Now a link to ONE video or
       episode with an official player opens a preview on the page, and the frame is made only on the tap on "Play here". So: still no
       thumbnail host; the two player hosts are written in exactly one function of the core (mediaOf) and nowhere in the page's script;
       the frame's markup exists exactly once (playerHTML); the page's script makes no frame of its own. The rule itself, and that no
       frame is in the page's markup before the tap, are pinned in tests/page-play-20261225.test.cjs. */
    const v = K.slots(r.kit, O); assert.equal(K.isVideo('https://www.youtube.com/watch?v=abc123DEF45'), true); assert.equal(K.isVideo('https://youtu.be/abc123DEF45'), true); assert.equal(K.isVideo('https://www.youtube.com/@lenakocht'), false);
    assert.ok([v.high].concat(v.mid, v.small, v.more).some(x => x.play && x.t === 'Salmon bowl in 10 minutes')); assert.ok(!/ytimg|vimeocdn|youtube\.com\/embed/.test(code(core) + pp));
    assert.equal(count(code(core), /youtube-nocookie\.com/g), 1); assert.equal(count(code(core), /open\.spotify\.com\/embed\//g), 1); assert.ok(!/youtube-nocookie|spotify\.com\/embed/.test(code(pp)));
    /* the modules: the same calls as before this change, nothing added */
    assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource|importScripts/.test(code(core)), 'the drawing and the layout are pure');
    assert.equal(count(code(core), /<iframe/g), 1, 'the one frame: playerHTML, asked for by the tap on "Play here"');
    assert.equal(count(code(pp), /fetch\(/g), 1, 'profile-page.js: the one call it already made (the public page\'s own function)');
    assert.deepEqual([...new Set([...pp.matchAll(/[rR]pc\('([a-z_]+)'/g)].map(m => m[1]))].sort(), ['meal_follow_me', 'meal_follow_state', 'page_by_uid', 'page_handle_free', 'page_kit_me', 'page_kit_of', 'page_link', 'page_me', 'page_set', 'public_page', 'public_recipe']);
    assert.equal(count(code(pp), /\.from\('/g), 3); assert.ok(!/<iframe|createElement\('iframe'\)/.test(pp + read('page-kit.js') + u));
    /* no new stored field: the kit a page saves has the keys it had */
    assert.deepEqual(Object.keys(K.clean(Object.assign(eleven(), { contact: { email: 'a@lena-kocht.example' }, codes: [{ brand: 'b', code: 'C1' }], box: { x: 1 }, high: 'x', label: 'My brand' })).kit).sort(), ['bio', 'codes', 'contact', 'legal', 'links', 'social', 'v']);
    assert.deepEqual(Object.keys(K.clean({ links: [{ t: 'a', u: 'https://lena-kocht.example/', s: 'b', k: 'shop', ad: true, f: true, big: true, label: 'x', box: 1 }] }).kit.links[0]).sort(), ['ad', 'f', 'k', 's', 't', 'u']);
});

test('every link on the page went through the kit rule: hostile addresses never reach it, hostile words stay text, the same rel and target', () => {
    const x = '<img src=x onerror=alert(1)>"\'`';
    const k = { bio: x, links: [{ t: x, s: '<i>x</i>', u: 'https://lena-kocht.example/a' }, { t: 'bad', u: 'javascript:alert(1)' }, { t: 'data', u: 'data:text/html,x' }, { t: 'plain', u: 'http://lena-kocht.example/' }, { t: 'IG', u: 'https://www.instagram.com/lena.kocht' }, { t: x, u: 'https://www.instagram.com/lenas.kitchen' }],
        social: { tiktok: 'javascript:alert(2)', youtube: 'https://www.youtube.com/@lenakocht' }, codes: [{ brand: x, code: '"><script>1</script>', note: x, u: 'javascript:alert(3)' }], contact: { email: 'x"onmouseover=alert(1)@lena-kocht.example' }, legal: { mode: 'link', url: 'javascript:alert(4)', privacy_url: 'data:x' } };
    const d = page(k, 0, PHONE, { name: x }), all = d.html + K.boxHTML(d.B, 'net:instagram', O) + K.boxHTML(d.B, 'codes', O) + K.boxHTML(d.B, 'more', O) + K.footHTML(k, { l: 'en', made: 'https://lowispike.com/' });
    assert.ok(!/javascript:|data:text|data:x|http:\/\/lena/.test(all), 'a hostile address got through'); assert.ok(!/<img src=x|<script|<i>x|onerror=alert\(1\)>|onmouseover=alert\(1\)@/.test(all), 'raw HTML got through');
    assert.ok(all.includes('&lt;img src=x onerror=alert(1)&gt;&quot;&#39;&#96;'));
    const hrefs = [...all.matchAll(/<a [^>]*href="([^"]*)"[^>]*>/g)]; assert.ok(hrefs.length >= 4);
    for (const m of hrefs) { if (/^mailto:/.test(m[1]) || /data-pp="get"/.test(m[0])) continue; assert.match(m[1], /^https:\/\//); assert.ok(m[0].includes('target="_blank" rel="noopener nofollow"'), m[0]); }
    assert.match(core, /function slots\(raw, o\) \{\n\s*o = o \|\| \{\}; const l = o\.l, k = view\(raw\),/, 'the slots are built from the cleaned kit only');
    assert.match(core, /function footHTML\(raw, o\) \{\n\s*o = o \|\| \{\}; const k = clean\(raw\)\.kit,/);
    /* tiles are links or buttons with a full spoken name; nothing is a bare div with a click */
    const tiles = [...d.html.matchAll(/<(a|button)[^>]* class="pb-t [^"]*"[^>]*>/g)]; assert.ok(tiles.length >= 3);
    for (const m of [...page(eleven(), 8).html.matchAll(/<(a|button|div|span)[^>]*class="pb-t [^"]*"[^>]*>/g)]) { assert.match(m[1], /^(a|button)$/); assert.match(m[0], /aria-label="[^"]{3,}"/); }
});

test('Edit and Share are only on my own view; another member gets Follow, Message and More; the public page has no control and no weight', () => {
    const a = pp.indexOf('    function cornersHTML(st) {'), cor = pp.slice(a, pp.indexOf('    function aboutHTML(st) {', a));
    assert.ok(a > 0);
    assert.match(cor, /const p = st\.p; if \(st\.visitor \|\| st\.gone \|\| st\.blocked\) return '';\n\s*if \(p\.mine\) return /, 'a visitor first, then mine');
    assert.equal(count(cor, /data-pp="edit"/g), 1); assert.equal(count(cor, /data-pp="share-me"/g), 1); assert.equal(count(code(pp), /data-pp="edit"[ >]/g), 1, 'Edit is drawn in one place: my own corner');
    assert.ok(cor.indexOf('data-pp="edit"') < cor.indexOf('const F = W.LowiFollow') && cor.indexOf('data-pp="share-me"') < cor.indexOf('const F = W.LowiFollow'), 'both sit behind "if (p.mine)"');
    assert.match(cor, /class="pb-pill pb-follow' \+ \(on \? ' is-on' : ' pb-pill-on'\) \+ '" data-pp="follow" aria-pressed="' \+ on \+ '"/, 'Follow is one labelled pill that says its state');
    assert.match(cor, /data-chat="world-note"/); assert.match(cor, /data-pp="more"/);
    /* the header's markup takes the corners as given: with none, none is drawn */
    const h = K.headHTML({ name: 'Lena', about: true, avatar: '' }, 'x', { l: 'en' }); assert.ok(!/pb-cor|pb-sq|pb-pill|data-pp=/.test(h));
    assert.ok(!/data-pp="(edit|share-me|follow|more)"/.test(page(eleven(), 8).html + core), 'the core draws no control of its own');
    /* controls are rounded squares, 44 px; the profile photo is the only circle */
    assert.match(css, /\.pb-sq \{[^}]*width: 44px; height: 44px;[^}]*border-radius: 14px;/); assert.match(css, /\.pb-av \{[^}]*border-radius: 50%;/);
    /* the weight: never for a visitor, and only in the About box */
    assert.match(pp, /function weightHTML\(st\) \{\n\s*if \(st\.visitor\) return '';/);
    assert.ok(!/weight|gewicht|\bpeso\b/i.test(code(core).replace(/font-weight/g, '')), 'the drawing of the page knows no weight');
    assert.ok(!/(^|[^-a-z])weight|gewicht|peso/i.test(u), 'the visitor page knows no weight');
    /* the visitor's way in: the quiet line under the box, and it is only drawn for a visitor */
    assert.ok(K.footHTML(eleven(), { l: 'en', made: 'https://lowispike.com/' }).includes('<a class="pb-made" href="https://lowispike.com/" data-pp="get" aria-label="Made with LOWiSPIKE: get your own page">Made with LOWiSPIKE</a>'));
    assert.ok(!K.footHTML(eleven(), { l: 'en' }).includes('pb-made')); assert.match(K.footHTML(eleven(), { l: 'de' }), /Impressum<\/a><i aria-hidden="true">·<\/i><a href="https:\/\/lena-kocht\.example\/datenschutz"[^>]*>Datenschutz<\/a>/);
    assert.ok(!/id="pvGet"|pv-bar|Get started/.test(u.replace(/<!--[\s\S]*?-->/g, '').replace(/\/\*[\s\S]*?\*\//g, '')), 'the big "Get started" pill is gone from the public page');
});

test('opening and closing a box: a tap opens it in place, X / outside / Escape / Back close it, one step at a time, focus goes in and comes back', () => {
    assert.match(pp, /const b = e\.target && e\.target\.closest && e\.target\.closest\('\[data-pb\]'\);/);
    const a = pp.indexOf('    function openBox(st, key, from, quiet) {'), open = pp.slice(a, pp.indexOf('    function closeBox(st, o) {', a)), b = pp.indexOf('    function closeBox(st, o) {'), close = pp.slice(b, pp.indexOf('\n    }\n', b));
    assert.ok(a > 0 && b > a);
    /* changed 25 Dec 2026 (Emmanuel: "They should open not on top like a pop-up, but they should open below it like a pop-down."):
       the panel is a row of the tray under the tile's row; the focus stays on the tile; the page scrolls only as far as needed and never takes the tile out of view */
    assert.match(open, /row\.after\(w\); retrack\(g\); markOpen\(trig, true, id\);/, 'the panel is part of the tray: it opens in the page, under the row of its tile');
    assert.match(open, /w\.style\.setProperty\('--pb-tie', /, 'its notch points at the tile that was tapped'); assert.match(open, /trig\.focus\(\{ preventScroll: true \}\)/, 'the focus stays on the tile');
    assert.ok(!/transformOrigin|scrollIntoView|\.pb-x'\)\.focus/.test(open), 'no scale from a point, no jump to the box, no focus moved into it');
    assert.match(pp, /\(v\.sc \|\| W\)\.scrollBy\(\{ top: dy, behavior: reduced\(\) \? 'auto' : 'smooth' \}\);/, 'the page scrolls just enough; at once with reduced motion');
    /* a panel opened inside "More links" is a second step (2), so the phone's Back goes back to "More links" first */
    assert.match(open, /if \(st\.visitor\) \{ try \{ if \(level > depth\) W\.history\.pushState\(\{ pbBox: level \}, ''\);/, 'on the public page the phone\'s Back closes the panel first');
    assert.match(pp, /box\.removeAttribute\('data-back-layer'\)/); assert.match(pp, /if \(trig && o\.focus !== false && trig\.isConnected\) \{ try \{ trig\.focus\(\{ preventScroll: true \}\); \}/, 'focus returns to the tile');
    assert.match(close, /fold\(st, to, o\);/);
    /* Escape (the app's Back arrives as Escape too) closes one step; Tab is NOT held any more: the panel is in the page, its content comes next */
    assert.match(pp, /if \(e\.key !== 'Escape'\) return;\n\s+const st = boxed\(\);\n\s+if \(st\) \{ e\.preventDefault\(\); e\.stopImmediatePropagation\(\); closeBox\(st\); return; \}/); assert.ok(!/e\.key === 'Tab'/.test(pp.replace(/function openPhoto\(st, b\) \{[\s\S]*?\n    \}/, '')), 'no focus trap (28 Dec 2026: the big profile photo is a real window over the page and holds the focus on its Back)');
    assert.match(pp, /'#lwBX'/, 'the app\'s round Back closes the box, not the page'); assert.match(pp, /W\.addEventListener\('popstate'/);
    assert.match(read('back-swipe.js'), /\[data-back-layer\]/, 'the app counts the open box as a layer');
    assert.match(read('bottom-close.js'), /\[data-no-bx\]/, 'and its round Back never takes the box\'s own X for a page');
    /* no dim layer any more (same owner sentence, 25 Dec 2026); the box still says what it is with its teal edge */
    assert.ok(!/\.pb-dim\b/.test(css) && !/\.pb-boxw\b/.test(css), 'the dim layer and the positioned wrapper are gone'); assert.match(css, /\.pb-box \{[^}]*border: 1px solid rgba\(94,230,208,\.6/);
    /* reduced motion: no growth, a short fade only */
    const rm = css.slice(css.lastIndexOf('@media (prefers-reduced-motion: reduce)')); assert.match(rm, /\.pb-drop \{ transition: opacity \.12s linear !important; \}/); assert.match(rm, /\.pb-grow \.pb-all \{ animation: none !important; \}/);
    assert.match(css, /\.pb-drop\.is-open \{ grid-template-rows: 1fr; opacity: 1;/, 'otherwise it grows downwards: a grid row from 0 to its height');
    assert.match(css, /\.pb-drop \{[^}]*transition: grid-template-rows \.2s cubic-bezier\(\.22,1,\.36,1\), opacity \.16s ease;/);
});

test('"+N more", Codes and About are boxes too: the rest of the links, codes that copy, and the chips, numbers and weight', () => {
    const k = eleven(); k.links = k.links.slice(0, 7).concat(plain(5).links, k.links.slice(7)); k.links[8].ad = true;
    k.codes = [{ brand: 'Knife shop', code: 'LENA10', note: '10 % off', u: 'https://messer.example/lena' }, { brand: 'Tom bakes', code: 'TOM5' }];
    const d = page(k, 8), more = K.boxHTML(d.B, 'more', O), codes = K.boxHTML(d.B, 'codes', O);
    assert.match(d.html, /<button type="button" class="pb-t pb-small pb-k-plus pb-more[^"]*" data-pb="open" data-k="more" aria-expanded="false" aria-label="7 more links: opens the list"><span class="pb-tx"><b>\+7 more<\/b><\/span><\/button>/);
    /* changed 25 Dec 2026 (Emmanuel: "They should open not on top like a pop-up, but they should open below it like a pop-down."): a named group in the page */
    assert.match(more, /role="group" aria-label="More links"/); assert.ok(!more.includes('aria-modal')); assert.equal(count(more, /class="pb-t pb-boxt/g), 7);
    assert.ok(more.includes('<em class="pb-ad">Ad</em>') && more.includes('Advertising (opens in a new tab)"'), 'a tagged link keeps its tag in the box');
    assert.match(d.html, /data-pb="open" data-k="codes" aria-expanded="false" aria-label="Discount codes: opens 2"/);
    assert.match(codes, /<button type="button" class="pb-code" data-pk="code" data-i="0" data-code="LENA10" aria-label="Knife shop: copy the code LENA10">/); assert.ok(codes.includes('10 % off') && codes.includes('href="https://messer.example/lena"'));
    assert.match(read('page-kit.js'), /closest\('\[data-pk\]'\)/, 'the copy tap is the one page-kit.js already handles');
    /* About: the whole sentence, the chips, "N recipes · NN % LOWiSCORE", the weight (mine), the page's link */
    const a = pp.indexOf('    function aboutHTML(st) {'), about = pp.slice(a, pp.indexOf('\n    }\n', a));
    assert.match(about, /factsHTML\(st\) \+ statsHTML\(st\) \+ weightHTML\(st\) \+/); assert.match(about, /data-pp="v-follow"/);
    /* changed 30 Dec 2026 (the owner: "we don't need photos, that's extra ... every photo should be in the recipe"; the link "twice ... below the profile ... automatically copies"): the link is no longer here, it is the button under the name */
    assert.ok(!/data-pp="copy"/.test(about) && !about.includes('st.link.replace'), 'the link stands once on a page'); assert.match(K.headHTML({ name: 'Lena', about: true, photo: 'See the photo', avatar: '', link: 'lowispike.com/@lena', copy: 'Copy my link: lowispike.com/@lena' }, '', { l: 'en' }), /<button type="button" class="pb-lk" data-pp="copy" aria-label="Copy my link: lowispike\.com\/@lena"><span>lowispike\.com\/@lena<\/span><svg/);
    assert.match(about, /return k\.boxWrap\(own \? tr\('aboutMe'\) : tr\('aboutT', \{ n: p\.n \}\), '', body, \{ l \}, ' pb-about'\);/);
    assert.match(K.headHTML({ name: 'Lena', about: true }, '', { l: 'es' }), /data-pb="open" data-k="about" aria-expanded="false" aria-label="Sobre Lena: abre los detalles"/);
    assert.match(K.headHTML({ name: 'Lena' }, '', { l: 'en' }), /<div class="pb-me">/, 'without About the header is not a button');
    assert.deepEqual(P.TX.pctLine, ['{x} % LOWiSCORE', '{x} % LOWiSCORE', '{x} % LOWiSCORE']);
});

test('See all: a bar that stays (Back, small photo, whose recipes, how many) and a mosaic of every recipe with its name and score', () => {
    assert.deepEqual(K.mosaic(12), ['big-l', 'sm', 'sm', 'sm', 'sm', 'sm', 'sm', 'big-r', 'sm', 'sm', 'sm', 'sm']);
    assert.deepEqual(K.mosaic(0), []); assert.deepEqual(K.mosaic(1), ['wide']); assert.deepEqual(K.mosaic(2), ['half', 'half']); assert.deepEqual(K.mosaic(5), ['big-l', 'sm', 'sm', 'half', 'half']);
    assert.deepEqual(K.mosaic(13).slice(12), ['wide']); assert.deepEqual(K.mosaic(14).slice(12), ['half', 'half']); assert.equal(K.mosaic(60).length, 60);
    /* no hole in the grid: six columns, a small tile takes 2, a big one 4 (two rows), half 3, wide 6 */
    const span = { 'big-l': 8, 'big-r': 8, sm: 2, half: 3, wide: 6 };
    for (let n = 1; n <= 40; n++) assert.equal(K.mosaic(n).reduce((s, x) => s + span[x], 0) % 6, 0, n + ' recipes fill their rows');
    assert.match(css, /\.pb-allgrid \{ display: grid; grid-template-columns: repeat\(6, minmax\(0, 1fr\)\);/); assert.match(css, /\.pb-a-big-l, \.pb-a-big-r \{ grid-column: span 4; grid-row: span 2; \}/);
    const m = { name: 'Lena', avatar: '<b>L</b>', count: 23, recipes: recipes(23).map((r, i) => Object.assign({ chip: '<i class="amp">' + (90 - i) + ' %</i>' }, r)) };
    const all = K.allHTML(m, { l: 'en', back: true });
    assert.match(all, /^<div class="pb-all pb-all-v" data-noi18n data-sfx="none"><header class="pb-allbar"><button type="button" class="pb-sq pb-allback" data-pb="all-back" aria-label="Back">/);
    assert.match(all, /<span class="pb-av pb-avs" aria-hidden="true"><b>L<\/b><\/span><span class="pb-alltt"><h2>Lena’s recipes<\/h2><small>23 recipes<\/small><\/span><\/header><div class="pb-allgrid">/);
    assert.equal(count(all, /<button type="button" class="pb-t pb-a pb-a-/g), 23); assert.equal(count(all, /loading="lazy"/g), 23, 'pictures load as they come into view');
    assert.match(all, /<button type="button" class="pb-t pb-a pb-a-big-l" data-pp="meal" data-i="0" aria-label="Open the recipe Dish 1"><img class="pb-bg" alt="" loading="lazy" decoding="async" src="[^"]+"><span class="pb-chip"><i class="amp">90 %<\/i><\/span><span class="pb-atx">Dish 1<\/span><\/button>/);
    assert.ok(!K.allHTML(m, { l: 'en' }).includes('pb-allback'), 'in the app the page\'s round Back is the Back');
    assert.ok(K.allHTML(Object.assign({}, m, { own: true }), { l: 'de' }).includes('<h2>Deine Rezepte</h2><small>23 Rezepte</small>')); assert.ok(K.allHTML({ name: 'Tom', count: 1, recipes: recipes(1) }, { l: 'es' }).includes('<h2>Recetas de Tom</h2><small>1 receta</small>'));
    assert.ok(K.allHTML(Object.assign({}, m, { count: 60, plus: true }), { l: 'en' }).includes('<small>60+ recipes</small>'));
    /* the empty state says in words what is missing; loading shows the mosaic's shape */
    assert.ok(K.gridHTML({ name: 'Tom', recipes: [] }, { l: 'en' }).includes('<b>No recipes yet</b><p>Tom hasn’t shared a recipe yet.</p>'));
    const mine = K.gridHTML({ own: true, recipes: [] }, { l: 'de' }); assert.ok(mine.includes('Noch keine Rezepte') && mine.includes('data-pp="camera">Kamera öffnen</button>'));
    assert.match(K.gridHTML({ recipes: [] }, { l: 'en', loading: true }), /^<div class="pb-allgrid" aria-busy="true">(<span class="pb-t pb-a pb-a-[a-z-]+ pb-sk"><\/span>){6}<\/div>$/);
    /* the bar stays at the top; names sit on a dark gradient; a tablet gets a wider window */
    assert.match(css, /\.pb-allbar \{ position: sticky; top: 0;/); assert.match(css, /\.pb-m::before, \.pb-a::before,[^{]*\{[^}]*linear-gradient\(180deg, rgba\(0,0,0,\.1\) 0, rgba\(0,0,0,0\) 40%, rgba\(0,0,0,\.85\)\)/);
    assert.match(css, /\.pb-all \{[^}]*max-width: 536px;/); assert.match(css, /@media \(min-width: 820px\) \{\n\s*\.pb-all \{ max-width: 656px; \}/);
    /* a recipe opens as it does today (the same tap), and Back from See all is one step */
    const a = pp.indexOf('    function openAll(st, from) {'), open = pp.slice(a, pp.indexOf('    function closeAll(', a));
    assert.ok(a > 0); assert.match(open, /cls: 'pb-all-ov' \+ \(reduced\(\) \? '' : ' pb-grow'\)/, 'a short grow from the tile, not with reduced motion'); assert.match(open, /W\.history\.pushState\(\{ pbAll: 1 \}, ''\)/); assert.match(open, /role', 'dialog'|role="dialog"/);
    assert.match(pp, /if \(a === 'all-back'\)|a === 'all-back'/); assert.match(all, /data-pp="meal" data-i="22"/);
});

test('type, targets and the dark looks: nothing under 12 px, names never under 12.5 px, targets 44 px and up, colours the true-black look leaves alone', () => {
    const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(r => /\.pb-/.test(r[1]));
    assert.ok(rules.length > 120);
    for (const r of rules) for (const m of r[2].matchAll(/font-size:\s*([0-9.]+)px/g)) assert.ok(+m[1] >= 12, 'font-size ' + m[1] + 'px in ' + r[1].trim());
    for (const sel of ['.pb-mid .pb-tx b, .pb-boxt .pb-tx b', '.pb-small .pb-tx b', '.pb-atx']) { const r = rules.find(x => x[1].trim().split('\n').pop().trim() === sel); assert.ok(r, sel); const f = /font-size:\s*([0-9.]+)px/.exec(r[2]); assert.ok(f && +f[1] >= 12.5, sel + ' ' + (f && f[1])); }
    for (const [sel, min] of [['.pb-sq', 44], ['.pb-pill', 44], ['.pb-x', 48], ['.pb-code', 48], ['.pb-wrow', 48], ['.pb-foot a, .pb-foot button', 44]]) {
        const r = rules.find(x => x[1].trim().split('\n').pop().trim() === sel); assert.ok(r, sel); const h = /(?:min-)?height:\s*([0-9]+)px/.exec(r[2]); assert.ok(h && +h[1] >= min, sel + ' is at least ' + min + ' px'); }
    /* the smallest row of the tray is 44 px high, so a tile is never a smaller target */
    for (const box of [PHONE, { w: 320, h: 568 }, { w: 844, h: 390 }]) for (const r of K.bento(eleven(), 8, box, O).rows) assert.ok(r.h >= 44, r.k + ' ' + r.h);
    /* true-black.js sinks dark bluish colours of every stylesheet: the tray's surfaces are neutral greys it never touches, and the
       header's teal glow is in a rule it skips (data-tb-keep) */
    const tb = require('../true-black-core.js'); assert.ok(tb && typeof tb === 'object');
    assert.match(read('true-black-core.js') + read('true-black.js'), /data-tb-keep/);
    assert.match(css, /\.pb-tray \{[^}]*background: #0d0d0d;/); assert.match(css, /--pb-cell: #161616;/);
    assert.match(css, /html:not\(\[data-tb-keep\]\) \.pb-head \{ background: radial-gradient\(90% 120% at 50% 0, #12302f 0, #161616 70%\); \}/);
    for (const hex of ['#0d0d0d', '#161616', '#111111', '#101010']) { const n = parseInt(hex.slice(1), 16), R = n >> 16, Gn = (n >> 8) & 255, Bl = n & 255; assert.ok(R === Gn && Gn === Bl, hex + ' is a neutral grey'); }
    /* focus is visible; the tray is a grid whose rows the core sets */
    assert.match(css, /\.pb-t:focus-visible, \.pb-me:focus-visible,[^{]*\{ outline: 3px solid var\(--pb-teal\);/); assert.match(css, /\.pb-tray \{ position: relative; display: grid;/);
    assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
    /* page-kit.css keeps its own floor (14 px): the bento's small print lives in profile-page.css */
    for (const m of kcss.matchAll(/font-size:\s*([0-9.]+)px/g)) assert.ok(+m[1] >= 14, 'font-size ' + m[1] + 'px in page-kit.css'); assert.ok(!/\.pb-/.test(code(kcss)));
});

test('nothing of the stacked page is left: no stats row, no two big buttons, no Meals | Links tabs, no symbol row, in markup, styles or words', () => {
    for (const fn of ['introHTML', 'linkHTML', 'pinned', 'hasLinks', 'symbolsHTML', 'topHTML', 'linksHTML', 'tabsHTML']) assert.equal(K[fn], undefined, 'page-kit-core.js ' + fn);
    for (const fn of ['slots', 'recipeShape', 'bento', 'mosaic', 'tileHTML', 'socHTML', 'recipesHTML', 'headHTML', 'bentoHTML', 'boxWrap', 'boxHTML', 'gridHTML', 'allHTML', 'footHTML', 'legalHTML']) assert.equal(typeof K[fn], 'function', fn);
    const old = /pp-hero|pp-avatar|pp-name\b|pp-stats|pp-stat\b|pp-btns|pp-grid\b|pp-tile\b|pp-topshare|pk-soc\b|pk-sym|pk-social|pk-links\b|pk-link\b|pk-tabs|pk-linkstab|pk-postsh|pk-tabedit|pk-prevname|pk-all\b|pk-foot\b|pk-contact\b|pk-intro|pp-intro/;
    for (const [name, s] of [['profile-page.js', code(pp)], ['page-kit-core.js', code(core)], ['page-kit.js', code(read('page-kit.js'))], ['page-guide.js', code(read('page-guide.js'))], ['profile-page.css', code(css)], ['page-kit.css', code(kcss)], ['u/index.html', u.replace(/<!--[\s\S]*?-->/g, '').replace(/\/\*[\s\S]*?\*\//g, '')]]) {
        const m = old.exec(s); assert.equal(m && m[0], null, name + ' still has ' + (m && m[0])); }
    assert.ok(!/data-pk="(all|tab)"|a === 'all'|a === 'tab'/.test(code(read('page-kit.js'))), 'the "Show all" and tab taps are gone with their buttons');
    assert.ok(!/role="tablist"/.test(code(core)), 'no tabs on the page'); assert.equal(count(code(pp), /role="tablist"/g), 1, 'the Feed tab keeps its own tab bar');
    /* the page is drawn by one function, for my own view, another member and a visitor alike */
    assert.equal(count(code(pp), /k\.bentoHTML\(/g), 4, 'the page, the Feed tab\'s head, my Links tab and the guide\'s preview: one drawing');
    assert.match(pp, /function pageHTML\(st\) \{[\s\S]*?const B = st\.B = k\.bento\(st\.kit \|\| null, wait \? 0 : st\.list\.length, boxOf\(st\), o\)/);   /* 28 Dec 2026: no recipes are drawn until the links are known (wait) */
    /* 25 Dec 2026, rewritten (Emmanuel: "It's confusing to set up what will be in what box."): the guide's last step is no longer
       a picture of the box that cannot be tapped; it IS the box, drawn by the same K.bento / K.bentoHTML, and every box in it is a button */
    assert.ok(!/previewHTML|pk-previn/.test(read('page-guide.js'))); assert.match(read('page-guide-core.js'), /function editBento\(kit, recipes, box, o\) \{[\s\S]*?K\.bento\(finish\(kit\), recipes,/); assert.match(read('page-guide-core.js'), /let h = K\.bentoHTML\(B, \{ name: m\.name,/);
    /* no new file was added for the box: the app loads what it loaded */
    const idx = read('index.html'), sw = read('sw.js');
    assert.equal(count(idx, /profile-page\.(js|css)\?v=/g), 2); assert.ok(!/page-bento|bento\.(js|css)/.test(idx.replace(/\b(?:cook-)?bento\.css/g, '') + sw.replace('"video-recipes.js", "bento.css"', '').replace('"cook-bento.css"', '') + u), 'no new shipped file');   /* 30 Dec 2026: bento.css is the app-wide box file, kept offline for the recipe page (video-recipes.js); not for this page */
});
