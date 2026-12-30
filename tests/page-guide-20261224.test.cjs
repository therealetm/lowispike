'use strict';
/* 24 Dec 2026, "My page" is a guide, and links come over from Linktree (page-guide-core.js, page-guide.js, page-import-core.js,
   supabase/functions/page-import; DECISIONS.md "My page is a guide, and links come over from Linktree").
   Emmanuel, 24 Dec 2026, about the long form of the same morning: "The UI is confusing and overwhelming. I need you to simplify it.
   Ideally, so that a grandma can do this, or an 8-year-old, step by step ... we shouldn't do things that make the person have to
   think." These tests pin: where a pasted or imported thing goes by itself, the draft, the order of the questions and the skips,
   three languages, what is read from the other page, and which address the server may read at all.
   Fixture people only (Lena, Tom, Ana); hosts end in .example. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), { pathToFileURL } = require('node:url');
const root = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const K = require('../page-kit-core.js'), C = require('../page-guide-core.js'), I = require('../page-import-core.js');
const fx = n => read('tests/fixtures/page-import/' + n + '.html');
const ts = f => import(pathToFileURL(path.join(root, f)).href);
const U = '00000000-0000-4000-8000-00000000c0c0';
const paste = (kit, u, t) => C.sort(kit, u, { from: 'paste', t });

test('a pasted thing files itself: round icon, button, shop with "Ad", newsletter, e-mail, Impressum, privacy', () => {
    let r = paste({}, 'instagram.com/lena.cooks'); assert.equal(r.as, 'social'); assert.deepEqual(r.kit, { social: { instagram: 'https://instagram.com/lena.cooks' } });
    for (const [u, net] of [['https://www.tiktok.com/@lena.cooks', 'tiktok'], ['youtube.com/@lena.cooks', 'youtube'], ['https://www.youtube.com/channel/UCabc', 'youtube'], ['de.pinterest.com/lenacooks/', 'pinterest'], ['facebook.com/lena.cooks', 'facebook'],
        ['x.com/lenacooks', 'x'], ['twitter.com/lenacooks', 'x'], ['threads.net/@lena.cooks', 'threads'], ['twitch.tv/lenacooks', 'twitch'], ['open.spotify.com/artist/0abc', 'spotify']]) {
        r = paste({}, u); assert.equal(r.as, 'social', u); assert.equal(r.net, net, u); assert.deepEqual(Object.keys(r.kit.social), [net]);
    }
    /* one post, one video, a playlist or a podcast show is a button, not the person's account */
    for (const u of ['instagram.com/p/Cabc123/', 'instagram.com/reel/Cabc/', 'youtube.com/watch?v=abc', 'youtu.be/abc', 'open.spotify.com/show/0abc', 'tiktok.com/@lena/video/7300000000000000009', 'facebook.com/groups/kochen', 'pinterest.com/pin/123/', 'instagram.com/explore']) {
        r = paste({}, u); assert.equal(r.as, 'link', u); assert.equal(r.kit.social, undefined, u);
    }
    /* the second account on the same network keeps its place as a button; the same account twice is said, not added */
    let k = paste({}, 'instagram.com/lena.cooks').kit; r = paste(k, 'https://www.instagram.com/lena.privat'); assert.equal(r.as, 'link'); assert.equal(r.kit.links[0].t, 'Instagram');
    assert.equal(paste(k, 'https://www.instagram.com/lena.cooks/').as, 'dup');
    /* a shop is a shop and carries "Ad" without being asked */
    r = paste({}, 'https://www.amazon.de/shop/lena.cooks'); assert.deepEqual(r.kit.links[0], { t: 'Amazon', u: 'https://www.amazon.de/shop/lena.cooks', k: 'shop', ad: true });
    r = paste({}, 'amzn.to/3abc'); assert.equal(r.kit.links[0].ad, true);
    r = paste({}, 'https://bank.example/invite/?ref=LENA25'); assert.equal(r.kit.links[0].ad, true, 'a referral address');
    r = paste({}, 'lena-kocht.example/rezepte'); assert.deepEqual(r.kit.links[0], { t: 'Lena-kocht', u: 'https://lena-kocht.example/rezepte' }, 'a plain link: no mark, no kind');
    r = paste({}, 'lena-kocht.example/newsletter'); assert.deepEqual(r.kit.links[0], { t: 'Newsletter', u: 'https://lena-kocht.example/newsletter', k: 'news' });
    r = paste({}, 'https://lena.substack.com/'); assert.equal(r.kit.links[0].k, 'news'); assert.equal(K.iconOf(r.kit.links[0]), 'news');
    r = paste({}, 'https://podcasts.apple.com/de/podcast/satt/id1'); assert.equal(r.kit.links[0].k, 'podcast');
    /* the title she typed over the suggestion wins */
    r = paste({}, 'https://www.amazon.de/shop/lena.cooks', 'Meine Küchenhelfer'); assert.equal(r.kit.links[0].t, 'Meine Küchenhelfer');
    /* an e-mail address is the contact, shown as the Contact button (not printed under the name) */
    r = paste({}, 'mgmt@lena-kocht.example'); assert.equal(r.as, 'mail'); assert.deepEqual(r.kit, { contact: { email: 'mgmt@lena-kocht.example' } });
    r = paste({}, 'mailto:mgmt@lena-kocht.example?subject=Hi'); assert.equal(r.as, 'mail'); assert.equal(paste(r.kit, 'mgmt@lena-kocht.example').as, 'dup');
    /* Impressum / imprint / legal notice, by its address or its title, becomes the Impressum (link way) */
    for (const u of ['adress-service.example/lena/impressum', 'lena-kocht.example/Impressum.html', 'lena-kocht.example/imprint', 'lena-kocht.example/legal-notice', 'lena-kocht.example/aviso-legal']) {
        r = paste({}, u); assert.equal(r.as, 'legal', u); assert.equal(r.kit.legal.mode, 'link'); assert.equal(r.kit.links, undefined); assert.equal(K.hasLegal(r.kit), true);
    }
    assert.equal(C.sort({}, { t: 'Impressum', u: 'https://lena-kocht.example/x7' }, { from: 'import' }).as, 'legal', 'by its title');
    assert.equal(paste({}, 'impressum-generator.example/tool').as, 'link', 'the word in the host name alone is not an Impressum');
    /* she already made an Impressum here: a pasted one does not replace it */
    k = { legal: { mode: 'form', name: 'Lena Muster', street: 'Musterstraße 1', zip: '12345', city: 'Musterstadt' } }; r = paste(k, 'lena-kocht.example/impressum'); assert.equal(r.as, 'link'); assert.equal(r.kit.legal.mode, 'form');
    r = paste({}, 'lena-kocht.example/datenschutz'); assert.equal(r.as, 'privacy'); assert.deepEqual(r.kit.legal, { mode: 'none', privacy_url: 'https://lena-kocht.example/datenschutz' });
    r = paste(r.kit, 'lena-kocht.example/impressum'); assert.deepEqual(r.kit.legal, { privacy_url: 'https://lena-kocht.example/datenschutz', mode: 'link', url: 'https://lena-kocht.example/impressum' });
    /* what cannot be a link changes nothing */
    for (const v of ['javascript:alert(1)', 'data:text/html,x', 'hello', 'not a link', 'ftp://lena.example/x', '']) { r = paste({ bio: 'x' }, v); assert.ok(r.as === 'bad' || r.as === 'none', v); assert.deepEqual(r.kit, { bio: 'x' }); }
    /* 24 links is the limit, said in words, never a silent drop */
    k = { links: Array.from({ length: 24 }, (_, i) => ({ t: 'L' + i, u: 'https://lena.example/' + i })) }; r = paste(k, 'lena.example/one-more'); assert.equal(r.as, 'full'); assert.equal(r.kit.links.length, 24);
    assert.equal(paste(k, 'https://lena.example/3').as, 'dup');
    /* everything sort() files passes the kit's own rule */
    k = {}; for (const u of ['instagram.com/lena.cooks', 'https://www.amazon.de/shop/lena', 'lena-kocht.example/newsletter', 'mgmt@lena-kocht.example', 'lena-kocht.example/impressum', 'lena-kocht.example/datenschutz', 'instagram.com/lena.privat', 'youtube.com/watch?v=abc']) k = paste(k, u).kit;
    const c = K.clean(C.finish(k), { uid: U }); assert.equal(c.ok, true, JSON.stringify(c.errors)); assert.equal(c.kit.links.length, 4); assert.equal(c.kit.contact.show, undefined);
    assert.ok(c.kit.links.every(l => !l.f), 'nothing is pinned: the first link is the one on top');
});

test('an import keeps her own titles: a titled Instagram button stays a button, a bare "TikTok" becomes the icon, nothing twice', () => {
    const imp = I.parse(fx('linktree'), 'linktree'), f = C.found(imp, {});
    const by = as => f.items.filter(x => x.as === as).map(x => x.t);
    assert.deepEqual(by('bio'), ['Low-Carb in 20 Minuten · Kooperationen: mgmt@lena-kocht.example']);
    assert.deepEqual(by('mail'), ['mgmt@lena-kocht.example']);
    assert.deepEqual(by('social'), ['Instagram', 'TikTok', 'YouTube']);
    assert.deepEqual(by('legal'), ['Impressum']);
    assert.deepEqual(by('link'), ['Kochclub Musterstadt e. V.', 'Lena kocht: meine Marke', 'Instagram: meine Rezepte', 'Instagram: mein Alltag', 'Newsletter: 1 Rezept pro Woche', 'Meine Küchenhelfer bei Amazon', 'Satt & Glücklich', 'Depot eröffnen: 25 € Bonus für dich', '<img src=x onerror=alert(1)> Mein Kochbuch']);
    assert.equal(f.items.length, 15); assert.equal(f.over, 0);
    assert.deepEqual(f.items.filter(x => x.ad).map(x => x.t), ['Meine Küchenhelfer bei Amazon', 'Depot eröffnen: 25 € Bonus für dich']);
    /* all ticked: one kit that the server accepts as it is */
    const k = C.absorb({}, f.items, {}), c = K.clean(C.finish(k), { uid: U });
    assert.equal(c.ok, true, JSON.stringify(c.errors));
    assert.equal(c.kit.links.length, 9); assert.deepEqual(Object.keys(c.kit.social), ['instagram', 'tiktok', 'youtube']);
    assert.deepEqual(c.kit.contact, { email: 'mgmt@lena-kocht.example' }); assert.deepEqual(c.kit.legal, { mode: 'link', url: 'https://adress-service.example/lena/impressum' });
    const pod = c.kit.links.find(l => l.t === 'Satt & Glücklich'); assert.deepEqual(pod, { t: 'Satt & Glücklich', u: 'https://open.spotify.com/show/0abcDEF123', s: 'Podcast · jeden Freitag', k: 'podcast' }, 'the second line came along and says what it is');
    assert.equal(c.kit.links.find(l => l.t === 'Meine Küchenhelfer bei Amazon').ad, true);
    assert.ok(!JSON.stringify(c.kit).includes('linktr.ee'), 'nothing of the other service stays, no picture is hot-linked');
    /* hostile title: it is text in the kit and escaped when drawn */
    /* changed 24 Dec 2026, night (the page is one bento box): the page is the tray (bentoHTML) and, past seven tiles, its "+N more" box */
    const B = K.bento(c.kit, 0, { w: 390, h: 844 }, { l: 'de' }), html = K.bentoHTML(B, { name: 'Lena' }, { l: 'de', name: 'Lena' }) + K.boxHTML(B, 'more', { l: 'de' });
    assert.ok(!html.includes('<img src=x')); assert.ok(html.includes('&lt;img src=x onerror=alert(1)&gt; Mein Kochbuch'));
    assert.deepEqual(B.slots.soc.map(x => x.net + ':' + x.n), ['instagram:2', 'tiktok:1', 'youtube:1'], 'her two titled Instagram buttons are the Instagram tile: it opens a box of two');
    assert.deepEqual(B.slots.soc[0].list.map(x => x.s), ['meine Rezepte', 'mein Alltag'], 'and each channel keeps her own words');
    /* unticked things stay out */
    const k2 = C.absorb({}, f.items, { bio: true, l3: true, [f.items.find(x => x.as === 'legal').id]: true });
    assert.equal(k2.bio, undefined); assert.equal(k2.legal, undefined); assert.equal(k2.links.length, 8); assert.ok(!k2.links.some(l => l.t === 'Instagram: mein Alltag'));
    /* a second run over the same page adds nothing twice, and her own sentence is not overwritten */
    const again = C.found(imp, Object.assign({}, c.kit, { bio: 'Mein eigener Satz.' })); assert.deepEqual(again.items, []);
    /* more than a page holds: 24 are offered, the rest is counted for the sentence on the screen */
    const many = { links: Array.from({ length: 30 }, (_, i) => ({ t: 'Link ' + i, u: 'https://lena.example/' + i })), social: [] };
    const fm = C.found(many, {}); assert.equal(fm.items.length, 24); assert.equal(fm.over, 6);
    /* long texts are cut at a word, to what the kit allows */
    const long = C.found({ bio: 'Wort '.repeat(80), links: [{ t: 'Titel '.repeat(30), u: 'https://lena.example/a', sub: 'Zeile '.repeat(20) }], social: [] }, {});
    const kl = K.clean(C.absorb({}, long.items, {})); assert.equal(kl.ok, true, JSON.stringify(kl.errors)); assert.ok(K.len(kl.kit.bio) <= 160 && K.len(kl.kit.links[0].t) <= 60 && K.len(kl.kit.links[0].s) <= 40);
    /* rubbish from the server cannot break the list */
    for (const v of [null, {}, { links: 'x' }, { links: [null, 5, { u: 7 }, { u: 'javascript:alert(1)', t: 'x' }], social: [{ k: 'x' }], email: 'no mail', bio: 5 }]) assert.deepEqual(C.found(v, {}).items, []);
});

test('the first link is the one on top: an old pin becomes the first place; "Move to the top"; a half Impressum is not shown', () => {
    const k = { links: [{ t: 'a', u: 'https://lena.example/a' }, { t: 'b', u: 'https://lena.example/b', f: true }, { t: 'c', u: 'https://lena.example/c' }] };
    assert.deepEqual(C.tidy(k).links.map(l => l.t + (l.f ? '*' : '')), ['b', 'a', 'c']);
    assert.deepEqual(C.moveLink(C.tidy(k), 2, 0).links.map(l => l.t), ['c', 'b', 'a']);
    assert.deepEqual(C.moveLink(C.tidy(k), 0, 1).links.map(l => l.t), ['a', 'b', 'c']);
    assert.deepEqual(C.moveLink(k, 5, 0).links.length, 3);
    /* changed 24 Dec 2026, night (the page is one bento box): "on top" is the big tile now; a page saved with the old pin and never
       opened in the editor shows the same link big */
    assert.equal(K.slots(K.clean(C.tidy(k)).kit).high.t, 'b', 'visitors see the same link first as before'); assert.equal(K.slots(K.clean(k).kit).high.t, 'b');
    const half = { legal: { mode: 'form', name: 'Lena Muster', biz: true } };
    assert.equal(C.halfLegal(half), true); assert.equal(K.clean(half).ok, false, 'the kit rule would refuse it');
    const done = K.clean(C.finish(half)); assert.equal(done.ok, true); assert.equal(K.hasLegal(done.kit), false); assert.equal(done.kit.legal.name, 'Lena Muster', 'her answers are kept for later');
    assert.equal(K.clean(C.finish({ legal: { mode: 'link', url: '' } })).ok, true);
    const both = C.finish({ legal: { mode: 'form', name: 'Lena Muster', street: 'Musterstraße 1', zip: '12345', city: 'Musterstadt', vat: 'DE000000000', small: true } }); assert.equal(both.legal.small, undefined, 'a VAT ID and the small-business line never both');
    assert.deepEqual(K.advice(both), [{ at: 'legal.email', k: 'wReach' }]);
    assert.deepEqual(C.finish({ codes: [{ brand: 'Messerladen', code: 'LENA10' }, { brand: '', code: 'X' }] }).codes, [{ brand: 'Messerladen', code: 'LENA10' }]);
});

test('the order of the questions: five steps, every Skip leads on, an imported Impressum skips step 4', () => {
    assert.equal(C.STEPS, 5); assert.equal(C.FIRST, 'have');
    assert.deepEqual(C.VIEWS, { have: 1, paste: 1, found: 1, add: 2, code: 2, code2: 2, bio: 3, earn: 4, hasimp: 4, implink: 4, gname: 4, gstreet: 4, gcity: 4, gmail: 4, gvat: 4, gvatid: 4, done: 5 });
    const walk = (answers, kit) => { const seen = ['have']; let v = 'have'; for (const a of answers) { v = C.next(v, a, kit || {}); seen.push(v); } return seen; };
    /* with the import */
    assert.deepEqual(walk(['linktree', 'found', 'next', 'next', 'no', 'next'], { legal: { mode: 'link', url: 'https://lena.example/impressum' } }), ['have', 'paste', 'found', 'add', 'code', 'bio', 'done']);
    /* fresh, no money earned: six screens */
    assert.deepEqual(walk(['no', 'next', 'no', 'next', 'no']), ['have', 'add', 'code', 'bio', 'earn', 'done']);
    /* "make one for me", with a VAT ID */
    assert.deepEqual(walk(['no', 'next', 'yes', 'next', 'next', 'yes', 'make', 'next', 'next', 'next', 'next', 'vat', 'next']), ['have', 'add', 'code', 'code2', 'bio', 'earn', 'hasimp', 'gname', 'gstreet', 'gcity', 'gmail', 'gvat', 'gvatid', 'done']);
    assert.deepEqual(walk(['beacons', 'skip', 'skip', 'skip', 'skip', 'yes', 'link', 'next']), ['have', 'paste', 'add', 'code', 'bio', 'earn', 'hasimp', 'implink', 'done']);
    /* Skip on every screen ends on the last one, and no screen leads back */
    for (const v of Object.keys(C.VIEWS)) { let cur = v, n = 0; while (cur !== 'done' && n++ < 20) { const nx = C.next(cur, 'skip', {}); assert.ok(C.VIEWS[nx] >= C.VIEWS[cur], cur + ' -> ' + nx); cur = nx; } assert.equal(cur, 'done', v); }
    for (const a of ['small', 'unsure', 'skip']) assert.equal(C.next('gvat', a, {}), 'done');
    for (const v of ['gname', 'gstreet', 'gcity']) assert.equal(C.next(v, 'skip', {}), 'done', 'leaving the form goes to the end, not to the next field');
    /* the small flows of the home end where they belong */
    assert.equal(C.inFlow('hasimp', 'gvatid'), true); assert.equal(C.inFlow('hasimp', 'done'), false); assert.equal(C.inFlow('bio', 'earn'), false); assert.equal(C.inFlow('paste', 'found'), true); assert.equal(C.inFlow('paste', 'add'), false); assert.equal(C.inFlow('link', 'link'), true);
});

test('the draft stays on this phone: back where she was, never another person\'s, never forever', () => {
    assert.equal(C.KEY, 'lowi.pagekit.draft.v1'); assert.equal(C.DRAFT_DAYS, 30);
    const now = Date.UTC(2026, 11, 24, 12), kit = { bio: 'Hallo', links: [{ t: 'a', u: 'https://lena.example/a' }], legal: { mode: 'form', name: 'Lena Muster' } };
    const text = C.pack({ uid: U, at: now, kit, ans: { src: 'beacons', imported: true, note: 'impOff' }, stack: ['have', 'paste', 'add', 'code', 'bio'] });
    const d = C.read(text, U, now + 3600e3);
    assert.deepEqual(d.kit, kit); assert.deepEqual(d.stack, ['have', 'paste', 'add', 'code', 'bio']); assert.deepEqual(d.ans, { src: 'beacons', imported: true, note: '' });
    assert.equal(C.read(text, '00000000-0000-4000-8000-00000000aaaa', now), null, 'another member on this phone');
    assert.equal(C.read(text, '', now), null);
    assert.equal(C.read(text, U, now + 31 * 864e5), null, 'too old');
    assert.ok(C.read(text, U, now + 29 * 864e5));
    for (const bad of ['', 'null', '{', '[]', '{"v":2}', JSON.stringify({ v: 1, uid: U, at: now, kit: [] }), JSON.stringify({ v: 1, uid: U, at: 'x', kit: {} })]) assert.equal(C.read(bad, U, now), null, bad);
    /* what was found on the other page is not stored: she lands on the question before it; unknown screens are dropped */
    assert.deepEqual(C.read(C.pack({ uid: U, at: now, kit: {}, stack: ['have', 'paste', 'found'] }), U, now).stack, ['have', 'paste']);
    /* 25 Dec 2026, rewritten (Emmanuel: "It's confusing to set up what will be in what box."): "Change something" ('home') is gone,
       the guide's last screen is the box itself. A draft left on 'home' opens on the screen before it, which was that last screen. */
    assert.deepEqual(C.read(C.pack({ uid: U, at: now, kit: {}, stack: ['have', 'evil', 'add', 'home'] }), U, now).stack, ['have', 'add']);
    assert.deepEqual(C.read(JSON.stringify({ v: 1, uid: U, at: now, kit: {}, stack: ['add', 'bio', 'done', 'home'] }), U, now).stack, ['add', 'bio', 'done']);
    assert.deepEqual(C.read(C.pack({ uid: U, at: now, kit: {}, stack: [] }), U, now).stack, ['have']);
    assert.ok(!/found/.test(text) && !/imp"/.test(text));
    /* the screens: saved on every step, cleared after the one Save, and nobody is asked to discard */
    const g = read('page-guide.js');
    /* changed 24 Dec 2026, evening (one profile editor, a link is never shown twice; Emmanuel on his profile: "Edit profile" opens the same file's
       list): the draft is the GUIDE's, so it is only written once the guide has begun (g.started), not while someone reads the list */
    assert.ok(/function paint\(keep\)[\s\S]*?saveDraft\(\);/.test(g), 'every screen change stores the draft');
    assert.ok(g.includes('function saveDraft() { if (!g || !g.unsaved || !g.started) return;') && /function startGuide\(\) \{\n        g\.started = true;/.test(g));
    assert.ok(/async function saveAll\(\)[\s\S]*?g\.unsaved = false; dropDraft\(\);/.test(g), 'cleared after the save');
    assert.ok(/if \(f\) \{ set\(g\.kit, f, el\.value\); saveDraft\(\); \}/.test(g), 'typing is kept too');
    for (const k of Object.keys(C.TX)) for (const s of C.TX[k]) assert.ok(!/discard|leave without|verwerfen|ohne speichern|descartar|sin guardar/i.test(s), k);
    assert.ok(!/askLeave|pk-ask/.test(g + read('page-kit.js') + read('page-kit.css')), 'the "Leave without saving?" question is gone');
});

test('three languages for every word of the guide; plain words only; the questions as written', () => {
    for (const k of Object.keys(C.TX)) {
        assert.ok(Array.isArray(C.TX[k]) && C.TX[k].length === 3, k + ' needs EN, DE, ES');
        for (const s of C.TX[k]) { assert.ok(typeof s === 'string' && s.trim().length > 0, k); assert.ok(!/\p{Extended_Pictographic}/u.test(s.replace(/[©®™]/g, '')), k + ' has an emoji'); assert.ok(!/—|–/.test(s), k + ' has a dash'); }
    }
    /* words a person never has to learn */
    for (const k of Object.keys(C.TX)) { assert.ok(!/\bkit\b|featured|\bkind\b|\bsocial\b|\bpin(ned)?\b|\bURL\b|\bmode\b/i.test(C.TX[k][0]), k + ': ' + C.TX[k][0]); assert.ok(!/\bSocial Media\b|\bURL\b|anheften|Featured/i.test(C.TX[k][1]), k + ': ' + C.TX[k][1]); }
    const q = k => C.TX[k][0];
    assert.equal(q('haveQ'), 'Do you already have a page with your links?'); assert.deepEqual([q('haveLt'), q('haveBe'), q('haveNo')], ['Yes, on Linktree', 'Yes, on Beacons', 'No, start fresh']);
    assert.equal(C.t('pasteQ', 'en', { s: 'Linktree' }), 'Paste the link to your Linktree page'); assert.equal(q('bring'), 'Bring my links over'); assert.equal(q('foundAdd'), 'Add these to my page');
    assert.equal(q('impBad'), 'I could not read that page. Check the link, or add your links one at a time.');
    assert.deepEqual([q('addQ'), q('addQ2'), q('addL')], ['Add a link', 'Anything else to add?', 'Paste a link']);
    assert.equal(q('codeQ'), 'Do you have a discount code for your followers?'); assert.equal(q('bioQ'), 'One sentence about you');
    assert.equal(q('earnQ'), 'Do you earn money with your page?'); assert.equal(q('hasQ'), 'Do you already have an Impressum?'); assert.equal(q('gVatQ'), 'Do you charge VAT?');
    /* 25 Dec 2026, rewritten: the button "Change something" went ("It's confusing to set up what will be in what box."); the last
       screen is the box, and its one line says what a tap does */
    assert.deepEqual([q('doneQ'), q('doneSave'), q('boxS1'), q('privSw')], ['This is your page', 'Save and show my page', 'Tap a box to change it.', 'Let everyone see my page']); assert.equal(C.TX.doneChange, undefined);
    assert.equal(C.t('step', 'de', { n: 2, m: 5 }), 'Schritt 2 von 5'); assert.equal(C.t('step', 'es', { n: 2, m: 5 }), 'Paso 2 de 5'); assert.equal(C.t('hLinks', 'en', { n: 7 }), 'Your links (7)');
    /* "not legal advice" in one calm line, in all three; the c/o hint; three example sentences per language, each short enough */
    assert.match(C.TX.hasS[0], /This is not legal advice\.$/); assert.match(C.TX.hasS[1], /keine Rechtsberatung/); assert.match(C.TX.hasS[2], /no es asesoría legal/i);
    assert.match(C.TX.gCoS[1], /Adress-Service ist erlaubt/);
    assert.equal(C.BIO_EX.length, 3); for (const k of C.BIO_EX) for (const s of C.TX[k]) assert.ok(K.len(s) <= 160 && K.clean({ bio: s }).kit.bio === s, s);
    /* Remove has Undo, not a question */
    assert.deepEqual([q('removed'), q('undo')], ['Removed.', 'Undo']);
});

test('which address the server may read: linktr.ee/<name> and beacons.ai/<name>, built by us, and nothing else', () => {
    const ok = (v, want, url) => { const r = I.norm(v, want); assert.ok(r, String(v)); assert.equal(r.url, url, String(v)); };
    ok('linktr.ee/lena.cooks', '', 'https://linktr.ee/lena.cooks'); ok('https://linktr.ee/lena.cooks', '', 'https://linktr.ee/lena.cooks'); ok('http://www.linktr.ee/Lena.Cooks/?utm_source=ig#x', '', 'https://linktr.ee/lena.cooks');
    ok('  LINKTR.EE/lena_cooks  ', '', 'https://linktr.ee/lena_cooks'); ok('@lena.cooks', '', 'https://linktr.ee/lena.cooks'); ok('lena.cooks', 'linktree', 'https://linktr.ee/lena.cooks'); ok('lena', 'beacons', 'https://beacons.ai/lena');
    ok('beacons.ai/tom.grillt', '', 'https://beacons.ai/tom.grillt'); ok('https://beacons.ai/@tom.grillt', '', 'https://beacons.ai/tom.grillt'); ok('beacons.page/tom', 'linktree', 'https://beacons.ai/tom'); ok('linktr.ee/lena', 'beacons', 'https://linktr.ee/lena');
    const tricks = ['linktr.ee.evil.example', 'linktr.ee.evil.example/lena', 'https://linktr.ee.evil.example/lena', 'linktr.ee@evil.example', 'https://linktr.ee@evil.example/lena', 'https://lena:pw@linktr.ee/lena', 'https://evil.example/linktr.ee/lena', 'https://evil.example/?u=https://linktr.ee/lena',
        'https://linktr.ee/../x', 'https://linktr.ee/..', 'https://linktr.ee/lena/../../x', 'https://linktr.ee/lena/extra', 'https://linktr.ee//evil.example', 'https://linktr.ee/%2e%2e/x', 'https://linktr.ee/lena%2f..', 'https://linktr.ee\\@evil.example/x', 'https://linktr.ee/lena\\..\\x',
        'https://l\u0456nktr.ee/lena', 'https://linktr.\u0435\u0435/lena', 'https://\uff4c\uff49\uff4e\uff4b\uff54\uff52.\uff45\uff45/lena', 'https://linktr\u3002ee/lena', 'https://linktr.ee\u2044lena', 'linktr.ee/l\u0435na', 'https://linktr.ee/lena\u0000', 'https://linktr.ee/lena\n.evil.example', 'https://linktr.ee/le na',
        'https://linktr.ee:8443/lena', 'https://xn--lnktr-3ve.ee/lena', 'ftp://linktr.ee/lena', 'javascript://linktr.ee/lena', 'file:///etc/passwd', 'https://127.0.0.1/lena', 'https://169.254.169.254/latest', 'https://localhost/lena', 'https://linktree.com/lena', 'https://beacons.ai.evil.example/tom',
        'linktr.ee/', 'linktr.ee', 'www.linktr.ee', 'linktr.ee/login', 'linktr.ee/admin', 'linktr.ee/-x', 'linktr.ee/.lena', 'linktr.ee/lena.', 'linktr.ee/a..b', 'linktr.ee/' + 'a'.repeat(61), 'x'.repeat(201), '', '   ', '@', null, undefined, 5, {}, ['linktr.ee/lena']];
    for (const v of tricks) assert.equal(I.norm(v, 'linktree'), null, JSON.stringify(v));
    /* whatever comes out of norm is one of exactly two hosts, however the URL is read */
    for (const v of ['linktr.ee/lena', '@lena', 'LENA', 'beacons.ai/tom', 'https://www.linktr.ee/a_b-c.d?x=https://evil.example#@evil.example']) for (const w of ['linktree', 'beacons']) {
        const r = I.norm(v, w), u = new URL(r.url); assert.ok(u.hostname === 'linktr.ee' || u.hostname === 'beacons.ai'); assert.equal(u.protocol, 'https:'); assert.equal(u.pathname, '/' + r.name); assert.equal(u.search + u.hash + u.username + u.port, '');
    }
    /* a redirect: only to a person's page on the same service, and the address is rebuilt from the checked name */
    const t = I.norm('linktr.ee/lena');
    assert.equal(I.sameTarget('https://linktr.ee/Lena.Neu?x=1', t.url, t), 'https://linktr.ee/lena.neu'); assert.equal(I.sameTarget('/lena2', t.url, t), 'https://linktr.ee/lena2'); assert.equal(I.sameTarget('https://www.linktr.ee/lena2', t.url, t), 'https://linktr.ee/lena2');
    for (const loc of ['https://evil.example/lena', '//evil.example/lena', 'http://linktr.ee/lena2', 'https://linktr.ee.evil.example/lena', 'https://linktr.ee@evil.example/lena', 'https://beacons.ai/lena', 'https://linktr.ee/login', 'https://linktr.ee/a/b', 'https://linktr.ee:444/lena2', 'https://169.254.169.254/', 'javascript:alert(1)', '', null])
        assert.equal(I.sameTarget(loc, t.url, t), '', String(loc));
});

/* a small stand-in for fetch: answers from a table and remembers every call */
function net(table) {
    const calls = [];
    const f = async (url, init) => {
        calls.push({ url, init });
        const a = typeof table === 'function' ? table(url, init, calls.length) : table[url];
        if (!a) return new Response('nope', { status: 404 });
        if (a.hang) return new Promise((_, rej) => { init.signal.addEventListener('abort', () => rej(new Error('aborted'))); });
        return new Response(a.body == null ? '' : a.body, { status: a.status || 200, headers: Object.assign({ 'content-type': 'text/html; charset=utf-8' }, a.headers || {}) });
    };
    return { f, calls };
}

test('reading the page: no redirect to another host, 1.5 MB, 8 seconds over the body too, no cookies, a plain User-Agent', async () => {
    assert.deepEqual([I.LIM.bytes, I.LIM.ms, I.LIM.hops, I.LIM.perHour], [1500000, 8000, 2, 10]);
    const t = I.norm('linktr.ee/lena.cooks');
    let n = net({ 'https://linktr.ee/lena.cooks': { body: fx('linktree') } }), r = await I.fetchPage(t, n.f);
    assert.equal(r.ok, true); assert.equal(n.calls.length, 1);
    const init = n.calls[0].init; assert.equal(init.redirect, 'manual'); assert.equal(init.credentials, 'omit'); assert.equal(init.method, 'GET'); assert.ok(init.signal);
    assert.deepEqual(Object.keys(init.headers).sort(), ['Accept', 'Accept-Language', 'User-Agent'], 'no cookie, no authorization, no referrer');
    assert.match(init.headers['User-Agent'], /^Mozilla\/5\.0 \(Macintosh/); assert.ok(!/lowi|supabase|bot|@/i.test(init.headers['User-Agent']));
    /* a redirect to another host is refused and that host is never asked */
    for (const loc of ['https://evil.example/lena', 'https://linktr.ee.evil.example/x', 'http://169.254.169.254/latest/meta-data', 'https://beacons.ai/lena.cooks']) {
        n = net({ 'https://linktr.ee/lena.cooks': { status: 302, headers: { location: loc } } }); r = await I.fetchPage(t, n.f);
        assert.deepEqual(r, { ok: false, why: 'redirect' }, loc); assert.deepEqual(n.calls.map(c => c.url), ['https://linktr.ee/lena.cooks']);
    }
    /* one to her new name on the same service is read, by the same rule; an endless one stops */
    n = net({ 'https://linktr.ee/lena.cooks': { status: 301, headers: { location: 'https://linktr.ee/Lena.Kocht?utm=1' } }, 'https://linktr.ee/lena.kocht': { body: '<html>ok</html>' } }); r = await I.fetchPage(t, n.f);
    assert.equal(r.html, '<html>ok</html>'); assert.deepEqual(n.calls.map(c => c.url), ['https://linktr.ee/lena.cooks', 'https://linktr.ee/lena.kocht']);
    n = net((url, init, i) => ({ status: 302, headers: { location: 'https://linktr.ee/n' + i } })); r = await I.fetchPage(t, n.f); assert.deepEqual(r, { ok: false, why: 'redirect' }); assert.equal(n.calls.length, 3);
    n = net({ 'https://linktr.ee/lena.cooks': { status: 302, headers: { location: '/lena.cooks' } } }); assert.deepEqual(await I.fetchPage(t, n.f), { ok: false, why: 'redirect' });
    /* a 3 MB page: stopped by its announced size, and stopped while reading when the size was not announced */
    const big = '<html>' + 'x'.repeat(3 * 1024 * 1024) + '</html>';
    n = net({ 'https://linktr.ee/lena.cooks': { body: big, headers: { 'content-length': String(big.length) } } }); assert.deepEqual(await I.fetchPage(t, n.f), { ok: false, why: 'big' });
    let pulled = 0; const stream = () => new ReadableStream({ pull(c) { pulled++; c.enqueue(new Uint8Array(65536).fill(120)); } }, { highWaterMark: 1 });
    r = await I.fetchPage(t, async () => new Response(stream(), { status: 200, headers: { 'content-type': 'text/html' } })); assert.deepEqual(r, { ok: false, why: 'big' }); assert.ok(pulled < 40, 'reading stopped near 1.5 MB (' + pulled + ' chunks)');
    /* slow: the answer never comes, or the body stalls: the same clock ends both */
    let t0 = Date.now(); n = net({ 'https://linktr.ee/lena.cooks': { hang: true } }); r = await I.fetchPage(t, n.f, { ms: 60 }); assert.deepEqual(r, { ok: false, why: 'slow' }); assert.ok(Date.now() - t0 < 1500);
    t0 = Date.now(); r = await I.fetchPage(t, async () => new Response(new ReadableStream({ start(c) { c.enqueue(new Uint8Array(10)); } }), { status: 200, headers: { 'content-type': 'text/html' } }), { ms: 60 });
    assert.deepEqual(r, { ok: false, why: 'slow' }); assert.ok(Date.now() - t0 < 1500);
    /* not found, an error, not a page, a broken network */
    assert.deepEqual(await I.fetchPage(t, net({}).f), { ok: false, why: 'notfound' });
    assert.deepEqual(await I.fetchPage(t, net({ 'https://linktr.ee/lena.cooks': { status: 503 } }).f), { ok: false, why: 'fetch' });
    assert.deepEqual(await I.fetchPage(t, net({ 'https://linktr.ee/lena.cooks': { body: '{}', headers: { 'content-type': 'application/json' } } }).f), { ok: false, why: 'fetch' });
    assert.deepEqual(await I.fetchPage(t, async () => { throw new Error('dns'); }), { ok: false, why: 'fetch' });
    /* a target that did not come out of norm() is not read at all */
    for (const bad of [{ src: 'linktree', name: 'lena', url: 'https://evil.example/lena' }, { src: 'x', name: 'lena', url: 'https://linktr.ee/lena' }, { src: 'linktree', name: '../x', url: 'https://linktr.ee/../x' }, null]) { n = net({}); assert.deepEqual(await I.fetchPage(bad, n.f), { ok: false, why: 'link' }); assert.equal(n.calls.length, 0); }
});

test('what is taken from the page: Linktree data, a Beacons shape, plain anchors; text and https links only; rubbish gives nothing', () => {
    const lt = I.parse(fx('linktree'), 'linktree');
    assert.equal(lt.bio, 'Low-Carb in 20 Minuten · Kooperationen: mgmt@lena-kocht.example'); assert.equal(lt.email, 'mgmt@lena-kocht.example');
    assert.equal(lt.links.length, 12, 'the 12 real buttons: no heading, no http link, no javascript: link, no "Join Linktree"');
    assert.deepEqual(lt.links.map(l => l.t).slice(0, 4), ['Kochclub Musterstadt e. V.', 'Lena kocht: meine Marke', 'Instagram: meine Rezepte', 'Instagram: mein Alltag']);
    assert.deepEqual(lt.links.find(l => l.t === 'Satt & Glücklich'), { t: 'Satt & Glücklich', u: 'https://open.spotify.com/show/0abcDEF123', sub: 'Podcast · jeden Freitag' });
    assert.ok(lt.links.some(l => l.t === 'Impressum' && l.u === 'https://adress-service.example/lena/impressum')); assert.ok(lt.links.some(l => l.u === 'https://bank.example/invite/?ref=LENA25'));
    assert.deepEqual(lt.social, [{ k: 'instagram', u: 'https://www.instagram.com/lena.cooks' }, { k: 'tiktok', u: 'https://www.tiktok.com/@lena.cooks' }]);
    /* 25 Dec 2026 (DECISIONS.md "a link's picture comes over and lives in our storage"): the answer now also says WHERE a link's
       picture and her own photo are (pic, avatar: only https on the other service's own picture host) and a bare count, picsSkipped.
       Still no id and no account data, and still nothing of the other service in a link's title or address.
       tests/page-pics-20261225.test.cjs holds the picture rules. Was: keys bio, email, links, social; a link t, u (sub); no 'ugc.production' anywhere. */
    assert.deepEqual(Object.keys(lt).sort(), ['avatar', 'bio', 'email', 'links', 'picsSkipped', 'social'], 'nothing else comes back: no id, no account data');
    for (const l of lt.links) { assert.deepEqual(Object.keys(l).filter(k => k !== 'sub' && k !== 'pic'), ['t', 'u']); assert.match(l.u, /^https:\/\//); assert.ok(K.okUrl(l.u), l.u); }
    assert.ok(!/linktr\.ee/.test(JSON.stringify(lt.links.map(l => [l.t, l.u, l.sub]).concat([lt.bio, lt.email, lt.social]))));
    for (const v of lt.links.map(l => l.pic).concat([lt.avatar])) if (v !== undefined) assert.match(v, /^https:\/\/ugc\.production\.linktr\.ee\//);
    assert.ok(lt.links.some(l => l.t === '<img src=x onerror=alert(1)> Mein Kochbuch'), 'a hostile title is kept as the text it is (drawn escaped)');
    const be = I.parse(fx('beacons'), 'beacons');
    assert.equal(be.bio, 'Grillen ohne Zucker. Jeden Samstag ein neues Rezept.'); assert.equal(be.email, 'tom@tom-grillt.example');
    assert.deepEqual(be.links, [{ t: 'Mein Grillbuch', u: 'https://tom-grillt.example/buch', sub: 'Ab 1. März' }, { t: 'Gewürze: 10 % mit TOM10', u: 'https://gewuerzkiste.example/?coupon=TOM10' }, { t: 'YouTube', u: 'https://www.youtube.com/@tom.grillt' }]);
    assert.deepEqual(be.social, [{ k: 'instagram', u: 'https://www.instagram.com/tom.grillt' }]);
    const an = I.parse(fx('anchors'), 'beacons');
    /* 25 Dec 2026: picsSkipped (a number) is part of every answer */
    assert.deepEqual(an, { picsSkipped: 0, bio: 'Ana backt. Ohne Zucker, mit Liebe.', links: [{ t: 'Alle Rezepte', u: 'https://ana-backt.example/rezepte' }, { t: 'Backkurs & Termine', u: 'https://ana-backt.example/kurs?x=1&y=2' }], social: [{ k: 'instagram', u: 'https://www.instagram.com/ana.backt' }], email: 'ana@ana-backt.example' });
    /* garbage, a broken data block, wrong types: never an error, never a link */
    for (const g of ['', 'x', '<html>', '\u0000\u0001\u0002'.repeat(500), '<script id="__NEXT_DATA__" type="application/json">{"props":</script>', '<script id="__NEXT_DATA__" type="application/json">{"props":{"pageProps":{"links":"x","socialLinks":7,"account":[]}}}</script>',
        '<script id="__NEXT_DATA__" type="application/json">[1,2,[3,[4,{"url":5,"title":{}}]]]</script>', '<a href="javascript:alert(1)">x</a><a href="data:text/html,x">y</a><a href=https://lena.example>unquoted</a>', '<a href="'.repeat(5000), null, undefined, 5, {}]) {
        const r = I.parse(g, 'linktree'); assert.deepEqual(r.links, [], String(g).slice(0, 40)); assert.deepEqual(r.social, []);
    }
    /* a very deep or very wide data block ends, it does not hang */
    let deep = '{"title":"t","url":"https://lena.example/deep"}'; for (let i = 0; i < 60; i++) deep = '{"a":' + deep + '}';
    assert.deepEqual(I.parse('<script type="application/json">' + deep + '</script>', 'beacons').links, [], 'deeper than 14 levels is not walked');
    const wide = JSON.stringify({ items: Array.from({ length: 500 }, (_, i) => ({ title: 'L' + i, url: 'https://lena.example/' + i })) });
    assert.equal(I.parse('<script type="application/json">' + wide + '</script>', 'beacons').links.length, I.LIM.links);
    /* only https, never a password in the link, never the services' own pages or a picture file */
    for (const u of ['http://lena.example', 'javascript:alert(1)', 'data:text/html,x', '//lena.example', 'https://lena:pw@lena.example/', 'https://lena.example/' + 'x'.repeat(600), 5, null]) assert.equal(I.httpsUrl(u), '', String(u));
    assert.equal(I.httpsUrl(' https://Lena.Example/a b '), 'https://lena.example/a%20b');
    assert.equal(I.httpsUrl('https://lena.example/"onx="1'), 'https://lena.example/%22onx=%221', 'a quote never stays a quote');
    const own = I.parse('<script type="application/json">' + JSON.stringify([{ title: 'Pic', url: 'https://cdn.lena.example/a.png' }, { title: 'Join', url: 'https://linktr.ee/register' }, { title: 'B', url: 'https://cdn.beacons.ai/x' }, { title: 'ok', url: 'https://lena.example/ok' }]) + '</script>', 'beacons');
    assert.deepEqual(own.links, [{ t: 'ok', u: 'https://lena.example/ok' }]);
});

test('the whole job and the request handler: members only, 10 an hour, a bad address costs nothing and reaches nobody', async () => {
    let n = net({ 'https://linktr.ee/lena.cooks': { body: fx('linktree') }, 'https://beacons.ai/tom.grillt': { body: fx('beacons') }, 'https://linktr.ee/leer': { body: '<html><body>nothing here</body></html>' } });
    let r = await I.run('linktr.ee/lena.cooks', 'linktree', n.f); assert.equal(r.ok, true); assert.equal(r.src, 'linktree'); assert.equal(r.name, 'lena.cooks'); assert.equal(r.links.length, 12);
    r = await I.run('tom.grillt', 'beacons', n.f); assert.equal(r.src, 'beacons'); assert.equal(r.links.length, 3);
    assert.deepEqual(await I.run('linktr.ee/leer', '', n.f), { ok: false, why: 'empty' }); assert.deepEqual(await I.run('linktr.ee/nobody', '', n.f), { ok: false, why: 'notfound' });
    const before = n.calls.length; assert.deepEqual(await I.run('https://evil.example/x', '', n.f), { ok: false, why: 'link' }); assert.equal(n.calls.length, before);
    assert.ok(n.calls.every(c => /^https:\/\/(linktr\.ee|beacons\.ai)\/[a-z0-9._-]+$/.test(c.url)), 'every address that was read');

    const H = await ts('supabase/functions/page-import/handler.ts');
    const world = o => { o = o || {}; const w = { rates: [], net: net({ 'https://linktr.ee/lena.cooks': { body: fx('linktree') } }) };
        w.io = { user: async req => { const a = req.headers.get('authorization') || ''; return a === 'Bearer me' ? { id: U, anon: false } : a === 'Bearer guest' ? { id: 'g1', anon: true } : null; },
            rate: async (bucket, subject, max, global) => { w.rates.push({ bucket, subject, max, global }); return o.over ? false : true; }, fetch: w.net.f, now: () => Date.UTC(2026, 11, 24, 10, 30) };
        return w; };
    const call = (w, body, auth, method) => H.handle(new Request('https://x.example/functions/v1/page-import', { method: method || 'POST', headers: Object.assign({ 'content-type': 'application/json', origin: 'https://www.lowispike.com' }, auth ? { authorization: 'Bearer ' + auth } : {}), body: method === 'GET' || method === 'OPTIONS' ? undefined : typeof body === 'string' ? body : JSON.stringify(body) }), w.io);
    let w = world(), res = await call(w, { url: 'linktr.ee/lena.cooks' }, 'me'), j = await res.json();
    assert.equal(res.status, 200); assert.equal(j.ok, true); assert.equal(j.links.length, 12); assert.equal(res.headers.get('access-control-allow-origin'), 'https://www.lowispike.com'); assert.equal(res.headers.get('cache-control'), 'no-store');
    assert.deepEqual(w.rates, [{ bucket: 'page-import:2026-12-24T10', subject: U, max: 10, global: 600 }]);
    /* no session, a guest session: refused before anything is counted or read */
    for (const auth of ['', 'guest', 'someone-else']) { w = world(); res = await call(w, { url: 'linktr.ee/lena.cooks' }, auth); assert.equal(res.status, 401); assert.deepEqual(await res.json(), { ok: false, why: 'signin' }); assert.equal(w.rates.length + w.net.calls.length, 0); }
    /* an address we do not read: 400, not counted, nobody asked */
    for (const url of ['https://evil.example/', 'linktr.ee.evil.example', 'https://linktr.ee/../x', 'http://169.254.169.254/', '']) { w = world(); res = await call(w, { url }, 'me'); assert.equal(res.status, 400); assert.deepEqual(await res.json(), { ok: false, why: 'link' }); assert.equal(w.rates.length + w.net.calls.length, 0, url); }
    for (const body of ['{', '[]', '{"url":5}', '{"url":["linktr.ee/lena"]}', JSON.stringify({ url: 'linktr.ee/lena', pad: 'x'.repeat(3000) })]) { w = world(); res = await call(w, body, 'me'); assert.equal(res.status, 400, body.slice(0, 20)); assert.equal((await res.json()).why, body === '[]' || body.startsWith('{"url"') && body.length < 100 ? 'body' : 'body'); assert.equal(w.net.calls.length, 0); }
    /* over the limit: 429 and nobody is asked */
    w = world({ over: true }); res = await call(w, { url: 'linktr.ee/lena.cooks' }, 'me'); assert.equal(res.status, 429); assert.deepEqual(await res.json(), { ok: false, why: 'limit' }); assert.equal(w.net.calls.length, 0);
    /* not found is 422, never 404: to the app a 404 means "the function is not there yet" */
    w = world(); res = await call(w, { url: 'linktr.ee/nobody' }, 'me'); assert.equal(res.status, 422); assert.deepEqual(await res.json(), { ok: false, why: 'notfound' });
    assert.ok(!Object.values(H.STATUS).includes(404));
    w = world(); res = await call(w, null, 'me', 'GET'); assert.equal(res.status, 405); res = await call(w, null, '', 'OPTIONS'); assert.equal(res.status, 200); assert.equal(w.net.calls.length, 0);
    res = await H.handle(new Request('https://x.example/', { method: 'OPTIONS', headers: { origin: 'https://evil.example' } }), w.io); assert.equal(res.headers.get('access-control-allow-origin'), 'https://therealetm.github.io');
});

test('the server runs the same rules: core.ts is page-import-core.js between its marks; the function needs no secret of its own', async () => {
    const part = s => { const m = /\/\* @core:start \*\/\n([\s\S]*?)\/\* @core:end \*\//.exec(s); assert.ok(m); return m[1]; };
    const js = read('page-import-core.js'), core = read('supabase/functions/page-import/core.ts');
    assert.equal(part(core), part(js), 'run: node scripts/sync-page-import-core.cjs');
    assert.ok(part(js).length > 9000);
    assert.equal(I.URL_RE.source, K.URL_RE.source, 'the same link pattern as the kit'); assert.equal(I.MAIL_RE.source, K.MAIL_RE.source);
    const T = await ts('supabase/functions/page-import/core.ts');
    assert.deepEqual(T.parse(fx('linktree'), 'linktree'), I.parse(fx('linktree'), 'linktree')); assert.deepEqual(T.norm('linktr.ee/lena'), I.norm('linktr.ee/lena')); assert.equal(T.norm('linktr.ee.evil.example'), null);
    const idx = read('supabase/functions/page-import/index.ts'), h = read('supabase/functions/page-import/handler.ts');
    assert.deepEqual([...new Set((idx + h + core).match(/Deno\.env\.get\("[A-Z_]+"\)/g))].sort(), ['Deno.env.get("SUPABASE_ANON_KEY")', 'Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")', 'Deno.env.get("SUPABASE_URL")']);
    assert.ok(idx.includes('/auth/v1/user') && idx.includes('is_anonymous === true') && idx.includes('rpc/fn_rate_take'));
    assert.ok(!/console\.(log|info|warn|error)/.test(idx + h + core), 'nothing of a page or a member is logged');
    /* 25 Dec 2026: the second action copies a picture into our own storage, so "it stores nothing" became "it writes in exactly one
       place": one storage address in index.ts (put), no table and no other bucket. Was: no 'storage/v1' at all, fetchImpl once, fetch( three times. */
    assert.ok(!/createClient|rest\/v1\/(?!rpc\/fn_rate_take)|\.upload\(|\.insert\(/.test(idx + h + core), 'no table is written');
    assert.deepEqual((idx + h + core).match(/storage\/v1\/[a-z/]+/g), ['storage/v1/object/public/media/', 'storage/v1/object/media/', 'storage/v1/object/public/media/'], 'our own public address twice (a comment, the answer) and the one write');
    assert.ok(idx.includes('fetch(URL0 + "/storage/v1/object/media/" + path, { method: "POST"'));
    /* fetch is only ever called through fetchPage (the page) and fetchPic (a picture), for the two own checks (who is it, the
       counter) and for the one write */
    assert.equal((core.match(/fetchImpl\(/g) || []).length, 2); assert.equal((idx.match(/\bfetch\(/g) || []).length, 5);
    assert.ok(read('supabase/tx/rate_media_20261209.sql').includes('function public.fn_rate_take(p_bucket text, p_subject text, p_max int, p_global int)'));
    /* fixtures hold made-up people only */
    for (const f of ['linktree', 'beacons', 'anchors']) for (const m of fx(f).matchAll(/https?:\/\/([a-z0-9.-]+)/gi)) assert.ok(/\.example$|^(www\.)?(instagram|tiktok|youtube|amazon|linktr|beacons|open\.spotify|ugc\.production\.linktr|cdn\.beacons)\.|^linktr\.ee$|^beacons\.ai$/.test(m[1]), m[1]);
});

test('wiring: one way in, the long form is gone, one filled button, 48 px targets, the bring-over fails softly', () => {
    const idx = read('index.html'), sw = read('sw.js'), g = read('page-guide.js'), pk = read('page-kit.js'), css = read('page-kit.css'), u = read('u/index.html');
    assert.match(idx, /<script src="page-kit\.js\?v=[0-9-]+"><\/script><script src="page-import-core\.js\?v=[0-9-]+"><\/script><script src="page-guide-core\.js\?v=[0-9-]+"><\/script><script src="page-guide\.js\?v=[0-9-]+"><\/script>/);
    for (const f of ['page-import-core.js', 'page-guide-core.js', 'page-guide.js']) { assert.equal(idx.split(f + '?v=').length, 2, f + ' loaded once'); assert.ok(sw.includes('"' + f + '"'), f + ' cached for offline'); assert.ok(!u.includes(f), 'the visitor page does not load ' + f); }
    assert.ok(/function edit\(view\) \{ const G = W\.LowiPageGuide; return G && G\.open \? G\.open\(\{ view: view \|\| 'page' \}\) : null; \}/.test(pk), 'LowiPageKit.edit() opens the one editor');
    for (const old of ['pk-savebar', 'pk-sec', 'data-sec', 'soc-more', 'pk-modes', 'kAuto', 'bioH', 'socH', 'pk-rowed']) assert.ok(!(pk + g + css).includes(old), 'the long form is gone: ' + old);
    assert.ok(pk.split('\n').length < 120, 'page-kit.js holds no editor any more');
    /* ONE filled button on a screen: the guide draws it in one place (and once more for "Try again" when loading failed) */
    /* changed 24 Dec 2026, evening (one profile editor, a link is never shown twice; Emmanuel on his profile: "We need to unify everything"): a third place, the
       list's only filled button, "Add your links", which a member sees while the page is still empty */
    /* 25 Dec 2026 ("the editor is the box"): a fourth place, "Done" while two boxes change places; it stands in the foot INSTEAD of
       the screen's own filled button (d.foot), so a screen still has one */
    assert.equal((g.match(/ld-btn--primary/g) || []).length, 5);   /* 30 Dec 2026: + the note about links the team brought over; it never stands on the screen together with the list's own one */
    assert.match(g, /const fl = g\.page === 'ok' && !g\.unsaved \? g\.filled : null/); assert.match(g, /else if \(g\.page === 'ok'\) cta = /);
    assert.ok(g.includes("(d.foot || '') + (!d.foot && d.go ? '<button type=\"button\" class=\"ld-btn ld-btn--primary ld-btn--block pk-next\" data-g=\"next\"'"));
    assert.ok(g.includes('<button type="button" class="ld-btn ld-btn--primary ld-btn--block" data-g="row" data-a="guide">\' + esc(tc(\'addLinks\')) + \'</button>'));
    assert.ok(g.includes('guard: () => (g === me ? back() : true)'), 'the app\'s round Back goes one screen back');
    assert.ok(g.includes('data-g="back"') && g.includes("tr('back')") && /tr\('step', \{ n: step( - off)?, m: C\.STEPS( - off)? \}\)/.test(g));
    /* saving: checked by the kit\'s own rule first, sent through page_kit_set, never a second copy of the rules */
    assert.ok((g.match(/rpc\('page_kit_set', \{ p_kit: r\.kit \}\)/g) || []).length === 2 && g.includes('K.clean(C.finish(g.kit), { uid: g.uid })'));
    assert.ok(g.includes("rpc('page_set', { p_on: true, p_handle: null })") && read('profile-page.js').includes('function setMine(r)'), 'the switch "Let everyone see my page" uses the app\'s own page_set');
    /* the bring-over: the member\'s session, our own function, and any failure (404 = not deployed) is "off", never a crash */
    assert.ok(g.includes("'/functions/v1/page-import'") && g.includes("Authorization: 'Bearer ' + s.access_token") && g.includes("if (res.status !== 404 && j && j.ok === false && typeof j.why === 'string') return { ok: false, why: j.why };"));
    assert.ok(g.includes("} catch (e) { return { ok: false, why: 'off' }; }") && g.includes("g.ans.note = r.why === 'limit' ? 'impLimit' : 'impOff'; advance('skip');"));
    assert.ok(!/linktr\.ee|beacons\.ai/.test(g.replace(/\/\*[\s\S]*?\*\//g, '')), 'the app itself never asks the other service');
    assert.ok(!/favicon|googleusercontent|gstatic|clearbit/.test(g + read('page-guide-core.js') + read('page-import-core.js')));
    /* the last screen shows the visitors\' own drawing.
       changed 24 Dec 2026, night (the page is one bento box): the preview is that box, drawn by the page's own module.
       25 Dec 2026, rewritten (Emmanuel: "It's confusing to set up what will be in what box."): it is no longer a picture that cannot
       be tapped. The last screen IS the box, drawn by the same K.bento and K.bentoHTML (page-guide-core.js editBento, editHTML),
       and every box in it is a button that changes that box. */
    assert.ok(!g.includes('previewHTML') && !g.includes('pk-previn')); assert.ok(g.includes("done: () => boxView(),") && g.includes("links: () => boxView(),"));
    assert.match(read('page-guide-core.js'), /function editBento\(kit, recipes, box, o\) \{[\s\S]*?K\.bento\(finish\(kit\), recipes,/); assert.match(read('page-guide-core.js'), /let h = K\.bentoHTML\(B, \{ name: m\.name,/);
    assert.ok(!/symbolsHTML|introHTML|linksHTML/.test(g), 'no drawing of the stacked page is left in the guide');
    assert.match(read('profile-page.js'), /function previewHTML\(kit, w\) \{[\s\S]*?const o = \{ l, natural: true, wall: true, foot: !!foot, footHTML: foot, count: st\.list\.length \};[\s\S]*?return k\.bentoHTML\(B, \{ name: st\.p\.n,/);
    /* targets and type */
    for (const m of css.matchAll(/font-size:\s*([0-9.]+)px/g)) assert.ok(+m[1] >= 14, 'font-size ' + m[1] + 'px');
    for (const sel of ['.pk-choice, .pk-hrow', '.pk-tick, .pk-mini', '.pk-gback, .pk-gskip, .pk-q2, .pk-rm, .pk-morebtn', '.pk-ex', '.pe-move', '.pe-foot .pe-done', '.pk-undo button', '.pk-sw', '.pk-addbig', '.pk-gfoot .ld-btn--primary']) {
        const r = new RegExp(sel.replace(/[.,]/g, '\\$&') + ' \\{[^}]*(min-height|height): (4[8-9]|[5-9][0-9])px'); assert.ok(r.test(css), sel + ' is at least 48 px');
    }
    assert.ok(/\.pk-ed-ov \.pk-edit \.pk-q \{[^}]*font-size: 26px/.test(css), 'the question is big');
    assert.ok(css.includes('.pk-ed-ov.pk-typing') && g.includes("me.ov.style.setProperty('height', Math.round(h) + 'px', 'important')"), 'the page ends where the keyboard begins');
    assert.ok(!/XP|ledger|addXP/.test((g + read('page-guide-core.js')).replace(/No XP is paid/g, '')), 'no XP here');
});

// 24 Dec 2026: the bring-over waits for its server part. While IMPORT_ON is false nothing offers it: the guide starts at "Add a link",
// counts four steps, an old draft loses the bring-over screens, and the home has no "Bring links over" row.
test('bring-over off: the guide starts at Add a link and nothing offers what cannot work yet', () => {
    const g = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'page-guide.js'), 'utf8');
    const on = /const IMPORT_ON = (true|false);/.exec(g); assert.ok(on, 'one switch');
    assert.ok(g.includes("const FIRST = () => (IMPORT_ON ? C.FIRST : 'add');"));
    assert.ok(!/stack(: | = )\[C\.FIRST\]/.test(g), 'every start goes through FIRST()');
    /* 25 Dec 2026, rewritten ("the editor is the box"): the row stands under the box now, and not on a page that is full */
    assert.ok(g.includes("(IMPORT_ON && !S.edit.full ? row('import'"), 'the row is behind the switch');
    assert.ok(g.includes("d.stack.filter(v => v !== 'have' && v !== 'paste' && v !== 'found')"), 'an old draft does not reopen the bring-over');
    assert.ok(g.includes('const off = IMPORT_ON ? 0 : 1;'), 'four steps while it is off');
});

// 24 Dec 2026 (later): the server part is deployed, so the Linktree bring-over is on. Beacons refuses a server's request (403), so it is
// not offered anywhere. And the real Linktree page shape (key names read from Linktree's own public page) comes through the reader.
test('bring-over: Linktree on, Beacons not offered, and the real page shape is read', () => {
    const g = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'page-guide.js'), 'utf8');
    assert.ok(g.includes('const IMPORT_ON = true;') && g.includes('const BEACONS_ON = false;'));
    assert.ok(g.includes("(BEACONS_ON ? choice('beacons'") && g.includes("g.flow ? (BEACONS_ON ? {"), 'no Beacons choice and no switch to it');
    const I = require('../page-import-core.js');
    const link = (title, url, extra) => Object.assign({ id: '1', title, url, type: 'CLASSIC', locked: null, thumbnail: 'https://lena-kocht.example/t.png', context: { monetization: null }, rules: { gate: { activeOrder: [], age: null } }, modifiers: { thumbnailUrl: 'x', isForwarding: false }, children: [], metaData: { title: 'm', description: 'd' }, position: 0 }, extra || {});
    const page = { props: { pageProps: { account: { id: 1, username: 'lena.cooks', description: null, profilePictureUrl: 'x', pageTitle: 'Lena' }, username: 'lena.cooks', pageTitle: 'Lena', description: 'Low carb in 20 minutes', socialLinks: [{ type: 'INSTAGRAM', url: 'https://instagram.com/lena.kocht' }], links: [link('Mein Kochbuch', 'https://lena-kocht.example/buch'), link('Zwischentitel', '', { type: 'HEADER' }), link('Linktree', 'https://linktr.ee/register'), link('Geheim', 'https://lena-kocht.example/x', { locked: true })], pinnedLinks: [], shopLinks: [] } } };
    const r = I.parse('<html><script id="__NEXT_DATA__" type="application/json">' + JSON.stringify(page) + '</script></html>', 'linktree');
    assert.deepEqual(r.links, [{ t: 'Mein Kochbuch', u: 'https://lena-kocht.example/buch' }], 'her link comes over; a header, a locked link and a link back to Linktree do not');
    assert.equal(r.bio, 'Low carb in 20 minutes'); assert.equal(r.social.length, 1);
});
