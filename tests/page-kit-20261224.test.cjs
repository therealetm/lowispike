'use strict';
/* 24 Dec 2026, the creator page: links, social, codes, contact, Impressum (page-kit-core.js, page-kit.js, page-kit.css,
   profile-page.js, u/index.html; server: supabase/tx/page_kit_20261224.sql; DECISIONS.md "the creator page: links, social, codes,
   contact, Impressum"). Emmanuel, 24 Dec 2026: "I want it to be a link tree alternative for food creators ... in Germany, everyone
   needs a Impressum, there was no place to be able to add our own Impressum."
   Fixture people only (Lena, Tom); the address is the obviously made-up "Musterstraße 1, 12345 Musterstadt". */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const K = require('../page-kit-core.js');
/* 24 Dec 2026 (later the same day): the long form in page-kit.js became the guide (page-guide-core.js holds its words;
   DECISIONS.md "My page is a guide, and links come over from Linktree"). The checks below that read the form's words or its
   wiring now read the guide's; tests/page-guide-20261224.test.cjs holds the guide's own rules. */
const ED = require('../page-guide-core.js');
const U = '00000000-0000-4000-8000-00000000c0c0';
const MEAL = 'https://vnfwmifmsfecascwaody.supabase.co/storage/v1/object/public/media/' + U + '/meal-abcd1234.jpg';
const full = () => ({
    bio: 'Low-carb dinners in 20 minutes.',
    links: [{ t: 'Instagram', u: 'https://www.instagram.com/lena.cooks' }, { t: 'My kitchen gear', u: 'https://www.amazon.de/shop/lena', s: 'What I use daily', k: 'shop', ad: true, f: true },
        { t: 'Newsletter', u: 'https://lena.example/news', k: 'news', m: MEAL }, { t: 'Podcast', u: 'https://open.spotify.com/show/abc', s: 'Podcast · every Friday' },
        { t: 'YouTube', u: 'https://www.youtube.com/@lena.cooks' }, { t: 'TikTok', u: 'https://www.tiktok.com/@lena.cooks' }, { t: 'Cookbook', u: 'https://lena.example/book' }],
    social: { instagram: 'https://www.instagram.com/lena.cooks', tiktok: 'https://www.tiktok.com/@lena.cooks', website: 'https://lena.example/' },
    contact: { email: 'mgmt@lena.example' },
    codes: [{ brand: 'Knife shop', code: 'LENA10', note: '10 % off', u: 'https://knife.example/lena' }, { brand: 'Spice box', code: 'LENA5' }],
    legal: { mode: 'form', name: 'Lena Muster', stage: 'Lena cooks', biz: true, co: 'Address Service · 12345', street: 'Musterstraße 1', zip: '12345', city: 'Musterstadt', country: 'Deutschland',
        email: 'lena@lena.example', phone: '+49 30 000000', vat: 'DE000000000', resp: 'Lena Muster', privacy_url: 'https://lena.example/privacy' }
});
const why = (r, at) => (r.errors.find(e => e.at === at) || {}).why;

test('a full kit passes unchanged; unknown keys are dropped; nothing in, nothing out', () => {
    const r = K.clean(full(), { uid: U });
    assert.equal(r.ok, true, JSON.stringify(r.errors));
    assert.deepEqual(r.kit, Object.assign(full(), { v: 1 }));
    const j = Object.assign(full(), { junk: 1, html: '<b>' }); j.links[0].onclick = 'x'; j.social.myspace = 'https://myspace.example/x'; j.legal.iban = 'DE00'; j.contact.phone = '1';
    assert.deepEqual(K.clean(j, { uid: U }).kit, Object.assign(full(), { v: 1 }));
    for (const v of [null, undefined, {}]) { const e = K.clean(v); assert.equal(e.ok, true); assert.deepEqual(e.kit, {}); assert.equal(K.empty(v), true); }
    for (const v of [[], 'x', 5, true]) assert.equal(K.clean(v).ok, false);
    assert.equal(K.empty(full()), false);
});

test('only https links: javascript:, data:, http:, quotes, spaces and odd hosts are refused everywhere a link can be', () => {
    const bad = ['javascript:alert(1)', 'JaVaScRiPt:alert(1)', 'data:text/html,<script>alert(1)</script>', 'http://lena.example', 'ftp://lena.example', 'mailto:a@b.de', '//lena.example', 'https://lena',
        'https://lena.example/"onmouseover="x', "https://lena.example/'x", 'https://lena.example/<script>', 'https://lena.example/a b', 'https://user:pw@lena.example/', 'https://lena.example\\@evil.example',
        'https://lena.example/\u0000', 'https://lena.example/\n', 'https://lena.example/`x`', 'https://-lena.example', 'https://[::1]/', 'https://127.0.0.1/', 'https://lena.example/' + 'x'.repeat(500), 7, {}, ['https://lena.example']];
    for (const u of bad) {
        assert.equal(K.okUrl(u), false, String(u));
        let k = full(); k.links = [{ t: 'x', u }]; let r = K.clean(k); assert.equal(r.ok, false, 'link ' + u); assert.equal(r.kit.links, undefined);
        k = full(); k.social = { instagram: u }; r = K.clean(k); assert.equal(why(r, 'social.instagram'), 'url'); assert.equal(r.kit.social, undefined);
        k = full(); k.codes = [{ brand: 'b', code: 'c', u }]; r = K.clean(k); assert.equal(why(r, 'codes.0.u'), 'url'); assert.equal(r.kit.codes[0].u, undefined);
        k = full(); k.legal = { mode: 'link', url: u }; r = K.clean(k); assert.equal(r.ok, false); assert.equal((r.kit.legal || {}).url, undefined); assert.equal(K.hasLegal(r.kit), false);
        k = full(); k.legal.privacy_url = u; r = K.clean(k); assert.equal(why(r, 'legal.privacy_url'), 'url'); assert.equal(r.kit.legal.privacy_url, undefined);
    }
    for (const u of ['https://lena.example', 'https://www.amazon.de/shop/lena?ref=x&tag=[1]#top', 'https://lena.example:8443/a/b', 'https://xn--mller-kva.example/%C3%BC', 'HTTPS://Lena.Example/'])
        assert.equal(K.okUrl(u), true, u);
    /* what a person types becomes an https link, or nothing */
    assert.equal(K.fixUrl('instagram.com/lena.cooks'), 'https://instagram.com/lena.cooks');
    assert.equal(K.fixUrl(' http://lena.example/x '), 'https://lena.example/x');
    assert.equal(K.fixUrl('lena.example/Müsli Rezept'), 'https://lena.example/M%C3%BCsli%20Rezept');
    for (const v of ['javascript:alert(1)', 'data:text/html,x', 'mailto:a@b.de', 'file:///etc/passwd', '', '   ', 'not a link']) assert.equal(K.fixUrl(v), '', v);
});

test('limits: 24 links, 8 codes, bio 160, every text field; too much is cut for drawing and reported for saving', () => {
    assert.deepEqual([K.LIM.links, K.LIM.shown, K.LIM.codes, K.LIM.bio, K.LIM.title, K.LIM.sub, K.LIM.url], [24, 5, 8, 160, 60, 40, 500]);
    let k = full(); k.links = Array.from({ length: 24 }, (_, i) => ({ t: 'L' + i, u: 'https://lena.example/' + i })); assert.equal(K.clean(k).ok, true);
    k.links.push({ t: 'one too many', u: 'https://lena.example/x' }); let r = K.clean(k); assert.equal(why(r, 'links'), 'many'); assert.equal(r.kit.links.length, 24);
    k = full(); k.links = Array.from({ length: 13 }, (_, i) => ({ t: 'L' + i, u: 'https://lena.example/' + i })); assert.equal(K.clean(k).ok, true, '13 links are fine since the limit is 24');
    k = full(); k.codes = Array.from({ length: 9 }, () => ({ brand: 'b', code: 'c' })); r = K.clean(k); assert.equal(why(r, 'codes'), 'many'); assert.equal(r.kit.codes.length, 8);
    k = full(); k.bio = 'x'.repeat(10000); r = K.clean(k); assert.equal(why(r, 'bio'), 'long'); assert.equal(r.kit.bio.length, 160);
    k = full(); k.bio = '😀'.repeat(160); assert.equal(K.clean(k).ok, true, '160 characters, not 160 UTF-16 units');
    k = full(); k.bio = '😀'.repeat(161); assert.equal(why(K.clean(k), 'bio'), 'long');
    for (const [at, n, set] of [['links.0.t', 60, (q, v) => { q.links[0].t = v; }], ['links.0.s', 40, (q, v) => { q.links[0].s = v; }], ['codes.0.brand', 40, (q, v) => { q.codes[0].brand = v; }], ['codes.0.code', 30, (q, v) => { q.codes[0].code = v; }],
        ['codes.0.note', 60, (q, v) => { q.codes[0].note = v; }], ['legal.name', 80, (q, v) => { q.legal.name = v; }], ['legal.stage', 60, (q, v) => { q.legal.stage = v; }], ['legal.co', 80, (q, v) => { q.legal.co = v; }],
        ['legal.street', 80, (q, v) => { q.legal.street = v; }], ['legal.zip', 12, (q, v) => { q.legal.zip = v; }], ['legal.city', 60, (q, v) => { q.legal.city = v; }], ['legal.country', 60, (q, v) => { q.legal.country = v; }],
        ['legal.phone', 30, (q, v) => { q.legal.phone = v; }], ['legal.vat', 20, (q, v) => { q.legal.vat = v; }], ['legal.resp', 120, (q, v) => { q.legal.resp = v; }]]) {
        let q = full(); set(q, 'x'.repeat(n)); assert.equal(K.clean(q).ok, true, at + ' at the limit');
        q = full(); set(q, 'x'.repeat(n + 1)); assert.equal(why(K.clean(q), at), 'long', at + ' over the limit');
        q = full(); set(q, 42); assert.equal(K.clean(q).ok, false, at + ' not text');
    }
    /* text is tidied, not interpreted */
    k = full(); k.bio = '  two\n\nlines\u0007 and   spaces  '; assert.equal(K.clean(k).kit.bio, 'two lines and spaces');
});

test('links: title and address are needed, one pinned link, kinds, the Ad marker, the picture is only the person\'s own meal photo', () => {
    let k = full(); k.links = [{ t: '', u: 'https://lena.example' }]; assert.equal(why(K.clean(k), 'links.0.t'), 'need');
    k = full(); k.links = [{ t: 'x' }]; assert.equal(why(K.clean(k), 'links.0.u'), 'need');
    k = full(); k.links = [{ t: 'a', u: 'https://lena.example/a', f: true }, { t: 'b', u: 'https://lena.example/b', f: true }]; let r = K.clean(k); assert.equal(r.kit.links[0].f, true); assert.equal(r.kit.links[1].f, undefined);
    /* changed 24 Dec 2026, night (the page is one bento box): K.pinned went with the stacked page; the first link is the one
       shown big (the highlight), and an old pin still means "first" */
    assert.equal(K.slots(r.kit).high.t, 'a'); assert.equal(K.slots({ links: [{ t: 'first', u: 'https://lena.example' }, { t: 'second', u: 'https://lena.example/2' }] }).high.t, 'first', 'without a pin the first link is the big one');
    assert.equal(K.slots({ links: [{ t: 'first', u: 'https://lena.example' }, { t: 'pinned', u: 'https://lena.example/2', f: true }] }).high.t, 'pinned', 'an old pin still comes first');
    k = full(); k.links = [{ t: 'a', u: 'https://lena.example', k: 'casino' }]; assert.equal(why(K.clean(k), 'links.0.k'), 'kind');
    k = full(); k.links = [{ t: 'a', u: 'https://lena.example', ad: 'yes', f: 1 }]; r = K.clean(k); assert.deepEqual(r.kit.links[0], { t: 'a', u: 'https://lena.example' });
    for (const m of [MEAL.replace(U, '00000000-0000-4000-8000-00000000aaaa'), 'https://evil.example/meal-abcd1234.jpg', MEAL + '?x=1', 'javascript:alert(1)', 5]) {
        k = full(); k.links = [{ t: 'a', u: 'https://lena.example', m }]; r = K.clean(k, { uid: U }); assert.equal(why(r, 'links.0.m'), 'photo', String(m)); assert.equal(r.kit.links[0].m, undefined);
    }
    /* the icon and the first title come from the address; nothing is fetched from anyone */
    assert.equal(K.iconOf({ u: 'https://www.instagram.com/lena' }), 'instagram'); assert.equal(K.iconOf({ u: 'https://www.amazon.de/shop/lena' }), 'shop');
    assert.equal(K.iconOf({ u: 'https://lena.substack.com/' }), 'news'); assert.equal(K.iconOf({ u: 'https://podcasts.apple.com/de/podcast/x' }), 'podcast');
    assert.equal(K.iconOf({ u: 'https://lena.example/', k: 'podcast' }), 'podcast'); assert.equal(K.iconOf({ u: 'https://lena.example/' }), 'link');
    assert.equal(K.iconOf({ u: 'https://evil-instagram.com.example/' }), 'link', 'a look-alike host gets no service icon');
    assert.equal(K.suggestTitle('https://www.instagram.com/lena'), 'Instagram'); assert.equal(K.suggestTitle('https://www.meinkochbuch.example/x'), 'Meinkochbuch'); assert.equal(K.suggestTitle('https://amzn.to/abc'), 'Amazon');
    for (const key of Object.keys(K.IC)) assert.match(K.IC[key], /^<svg viewBox="0 0 24 24"[^>]*aria-hidden="true"[^>]*>.*<\/svg>$/, key);
    assert.ok(!/favicon\.ico|s2\/favicons|googleusercontent|gstatic|clearbit|duckduckgo/.test(read('page-kit-core.js') + read('page-kit.js')), 'no third-party favicon service');
});

test('social: @name, a plain name (also with a dot) or a link; ten networks; what cannot be a link is refused', () => {
    assert.deepEqual(K.SOCIAL, ['instagram', 'tiktok', 'youtube', 'pinterest', 'facebook', 'x', 'threads', 'twitch', 'spotify', 'website']);
    assert.equal(K.socialUrl('instagram', '@lena.cooks'), 'https://www.instagram.com/lena.cooks');
    assert.equal(K.socialUrl('youtube', 'lena.cooks'), 'https://www.youtube.com/@lena.cooks');
    assert.equal(K.socialUrl('tiktok', 'https://www.tiktok.com/@lena'), 'https://www.tiktok.com/@lena');
    assert.equal(K.socialUrl('instagram', 'instagram.com/lena'), 'https://instagram.com/lena');
    assert.equal(K.socialUrl('website', 'lena.example'), 'https://lena.example');
    assert.equal(K.socialUrl('website', '@lena'), ''); assert.equal(K.socialUrl('instagram', 'javascript:alert(1)'), ''); assert.equal(K.socialUrl('myspace', '@lena'), '');
    assert.equal(K.socialShow('instagram', 'https://www.instagram.com/lena.cooks'), '@lena.cooks'); assert.equal(K.socialShow('website', 'https://lena.example'), 'https://lena.example');
    for (const s of K.SOCIAL) { assert.ok(K.IC[s], 'icon for ' + s); for (const l of ['en', 'de', 'es']) assert.ok(K.socialName(s, l)); }
});

test('contact and e-mail: a real address or nothing; "show under my name" needs an address; the contact form flag is kept for later', () => {
    for (const e of ['a@b', '@b.de', 'a b@c.de', '<a@b.de>', 'a@b.de\n', 'a@b.de"onx="1', 'x'.repeat(65) + '@b.de', 5, {}]) {
        let k = full(); k.contact = { email: e, show: true }; let r = K.clean(k); assert.equal(why(r, 'contact.email'), 'mail', String(e)); assert.equal(r.kit.contact, undefined);
        k = full(); k.legal.email = e; assert.equal(why(K.clean(k), 'legal.email'), 'mail');
    }
    assert.deepEqual(K.clean({ contact: { email: ' lena@lena.example ', show: true, form: true } }).kit.contact, { email: 'lena@lena.example', show: true, form: true });
    assert.deepEqual(K.clean({ contact: { show: true } }).kit, {});
    assert.deepEqual(K.clean({ contact: { form: true } }).kit.contact, { form: true });
});

test('Impressum rules: the form needs name, street, postcode and city; the link way needs a link; none shows nothing', () => {
    for (const f of ['name', 'street', 'zip', 'city']) { const k = full(); delete k.legal[f]; assert.equal(why(K.clean(k), 'legal.' + f), 'need', f); }
    assert.equal(why(K.clean({ legal: { mode: 'link' } }), 'legal.url'), 'need');
    assert.equal(why(K.clean({ legal: { mode: 'lawyer' } }), 'legal.mode'), 'kind');
    let r = K.clean({ legal: { mode: 'link', url: 'https://service.example/lena/impressum' } }); assert.equal(r.ok, true); assert.equal(K.hasLegal(r.kit), true);
    r = K.clean({ legal: { mode: 'none' } }); assert.equal(r.ok, true); assert.deepEqual(r.kit, {}); assert.equal(K.footHTML({ legal: { mode: 'none' } }, { l: 'de' }), '');
    /* advice, never a refusal: no way to reach the person; VAT ID and small business together; a shop link without the Ad marker */
    let k = full(); k.legal.email_show = false; assert.deepEqual(K.advice(k).map(a => a.k), ['wReach']);
    k = full(); delete k.legal.email; assert.ok(K.advice(k).some(a => a.k === 'wReach'));
    k = full(); k.legal.small = true; assert.ok(K.advice(k).some(a => a.k === 'wVat'));
    k = full(); k.links[1].ad = false; assert.ok(K.advice(k).some(a => a.k === 'wAd'));
    assert.deepEqual(K.advice(full()), []);
});

test('the Impressum page shows every given field in German with the legal headings, and nothing for an empty one', () => {
    const k = full(), h = K.legalHTML(k, { l: 'de', name: 'Lena' });
    for (const s of ['Impressum', 'Angaben gemäß § 5 DDG', 'Betreiber', 'Lena Muster', 'Künstlername: Lena cooks', 'Geschäftsmäßiger Anbieter', 'Postanschrift', 'c/o Address Service · 12345', 'Musterstraße 1', '12345 Musterstadt', 'Deutschland',
        'Kontakt', 'mailto:lena@lena.example', '+49 30 000000', 'Umsatzsteuer', 'Umsatzsteuer-ID', 'DE000000000', 'Verantwortlich für den Inhalt', 'Zur Datenschutzerklärung', 'https://lena.example/privacy', 'Zurück zur Seite'])
        assert.ok(h.includes(s), 'missing: ' + s);
    assert.ok(h.indexOf('c/o Address Service') < h.indexOf('Musterstraße 1'), 'the c/o line comes first');
    assert.ok(!h.includes('Kleinunternehmer'), 'not printed with a VAT ID');
    /* the small-business line instead of a VAT ID */
    const sm = full(); delete sm.legal.vat; sm.legal.small = true;
    assert.ok(K.legalHTML(sm, { l: 'de' }).includes('Als Kleinunternehmer im Sinne von § 19 UStG wird keine Umsatzsteuer berechnet.'));
    /* only the four needed fields: no empty heading, no empty line */
    const min = K.legalHTML({ legal: { mode: 'form', name: 'Tom Muster', street: 'Musterstraße 1', zip: '12345', city: 'Musterstadt' } }, { l: 'de' });
    for (const s of ['Künstlername', 'Geschäftsmäßiger', 'Kontakt', 'Telefon', 'Umsatzsteuer', 'Verantwortlich', 'Datenschutz', 'c/o', 'mailto:', '<span></span>', '<section><h3>Kontakt']) assert.ok(!min.includes(s), 'must not show: ' + s);
    assert.equal((min.match(/<section>/g) || []).length, 2);
    /* the e-mail hidden on the Impressum */
    const hid = full(); hid.legal.email_show = false; assert.ok(!K.legalHTML(hid, { l: 'de' }).includes('lena@lena.example'));
    /* English and Spanish have plain equivalents; the "link" way and "none" build no page */
    assert.ok(K.legalHTML(k, { l: 'en' }).includes('Responsible for the content')); assert.ok(K.legalHTML(k, { l: 'es' }).includes('Responsable del contenido'));
    assert.equal(K.legalHTML({ legal: { mode: 'link', url: 'https://service.example/x' } }, { l: 'de' }), ''); assert.equal(K.legalHTML({}, { l: 'de' }), '');
    assert.equal(K.legalHTML(k, { l: 'de', back: false }).includes('legal-back'), false);
});

test('drawing escapes everything: HTML in a title, bio, code or address stays text; hostile links never reach an attribute', () => {
    const x = '<img src=x onerror=alert(1)>"\'`', k = full();
    k.bio = x; k.links[0].t = x; k.links[0].s = '<i>x</i>'; k.codes[0].brand = x; k.codes[0].code = '"><script>1</script>'; k.codes[0].note = x; k.legal.name = x; k.legal.street = x; k.legal.stage = x; k.legal.resp = x; k.legal.co = x;
    k.links.push({ t: 'bad', u: 'javascript:alert(1)' }); k.social.x = 'data:text/html,x'; k.legal.privacy_url = 'javascript:alert(2)';
    /* changed 24 Dec 2026, night (the page is one bento box): the page is drawn by bentoHTML and its boxes by boxHTML; the same
       hostile kit goes through every one of them */
    const B = K.bento(k, 0, { w: 390, h: 844 }, { l: 'en', name: x, foot: true }), M = { name: x, link: x, about: true, avatar: '', recipes: [] };
    const all = K.bentoHTML(B, M, { l: 'en', name: x }) + K.boxHTML(B, 'codes', { l: 'en', name: x }) + K.boxHTML(B, 'more', { l: 'en', name: x }) + K.boxHTML(B, 'net:instagram', { l: 'en', name: x }) +
        K.allHTML({ name: x, count: 1, recipes: [{ src: 'javascript:alert(3)', title: x, a: x }] }, { l: 'en' }) + K.footHTML(k, { l: 'en' }) + K.legalHTML(k, { l: 'en', name: x });
    assert.ok(!/<img src=x|<script|<i>x|onerror=alert\(1\)>/.test(all), 'raw HTML got through');
    assert.ok(!/javascript:|data:text/.test(all), 'a hostile link got through');
    assert.ok(all.includes('&lt;img src=x onerror=alert(1)&gt;&quot;&#39;&#96;'));
    /* every link that leaves opens in a new tab and tells the other site nothing */
    const hrefs = [...all.matchAll(/<a [^>]*href="([^"]*)"[^>]*>/g)];
    assert.ok(hrefs.length >= 9, 'the tiles, the code link and the footer: ' + hrefs.length);
    for (const m of hrefs) { if (/^(mailto|tel):/.test(m[1])) continue; assert.match(m[1], /^https:\/\//); assert.ok(m[0].includes('target="_blank" rel="noopener nofollow"'), m[0]); }
});

/* changed 24 Dec 2026, evening (one profile editor, a link is never shown twice; Emmanuel on his profile: "the social media should go
   somewhere else ... above the details ... why are we doing circles" and "you've put in the links that we added" twice): the
   symbols are their own row under the page's link (symbolsHTML, rounded squares), NOTHING is pinned above the food, and every link
   button lives under Links. A plain link to a known network is a symbol, never a second button (view / promote). */
/* changed 24 Dec 2026, night (the page is one bento box; Emmanuel: "if I took a screenshot, I should be able to see everything" and
   "what's not important gets smaller. Bento box."): the symbol row, the Links tab and "Show all 7 links" are gone. One tray holds it
   all: the first link is the big tile, the next ones medium, the networks tall tiles, the rest small, and what does not fit waits
   behind "+N more". The test keeps its name; what it pins is the same promise (every link once, codes copy, Contact, the footer)
   in the new drawing. tests/page-bento-20261224.test.cjs holds the slot rules. */
test('the page: symbols under the link, NO pinned link above the food, every link under Links (5, then "Show all 7 links"), codes copy, Contact, the footer', () => {
    const base = full(), box = { w: 390, h: 844 }, M = { name: 'Lena', link: 'lowispike.com/@lena', about: true, avatar: '', recipes: [] };
    const draw = (kit, o) => { const B = K.bento(kit, 0, box, Object.assign({ l: 'en', name: 'Lena', foot: true }, o)); return { B, html: K.bentoHTML(B, M, Object.assign({ l: 'en', name: 'Lena' }, o)) }; };
    const S = K.slots(base, { l: 'en', name: 'Lena' }), page = draw(base).html;
    assert.equal(S.high.t, 'My kitchen gear', 'the first link that is not a channel is the big tile');
    assert.deepEqual(S.soc.map(g => g.net), ['instagram', 'tiktok', 'youtube'], 'Instagram, TikTok and (from its plain link button) YouTube are the tall tiles');
    assert.ok(S.small.some(x => x.icon === 'website'), 'the website symbol is an ordinary tile');
    assert.ok(!/is-feat|pk-soc|pk-sym|pk-link|pk-tabs|role="tablist"/.test(page), 'nothing of the stacked page is drawn');
    assert.ok(page.includes('aria-label="Instagram: @lena.cooks (opens in a new tab)"') || /aria-label="[^"]*Instagram[^"]*@lena\.cooks[^"]*\(opens in a new tab\)"/.test(page));
    assert.deepEqual(K.view(base).links.map(x => x.t), ['My kitchen gear', 'Newsletter', 'Podcast', 'Cookbook'], 'the three plain network links are channels, not buttons');
    assert.ok(page.includes('My kitchen gear') && page.includes('>Ad<') && !page.includes('data-k="more"'), 'seven tiles fit: nothing waits behind "+N more"');
    for (const t of ['My kitchen gear', 'Newsletter', 'Podcast', 'Cookbook']) assert.equal(page.split('<b>' + t + '</b>').length + page.split('<b class="pb-1w">' + t + '</b>').length - 2, 1, t + ' is on the page exactly once');
    /* ten real links: seven tiles, the last of them "+N more", and the rest in its box */
    const k = full(); k.links = k.links.concat([{ t: 'Meal plans', u: 'https://lena.example/plans' }, { t: 'Pans I use', u: 'https://lena.example/pans' }, { t: 'Tom bakes', u: 'https://tom-backt.example/' }]);
    const big = draw(k), cut = big.html, n = big.B.slots.more.length, open = K.boxHTML(big.B, 'more', { l: 'en', name: 'Lena' });
    /* changed 25 Dec 2026 (Emmanuel: "They should open not on top like a pop-up, but they should open below it like a pop-down."): the tile says open or closed (aria-expanded) and its box is a named group in the page, not a dialog */
    assert.ok(n >= 2 && cut.includes('data-pb="open" data-k="more"') && cut.includes('+' + n + ' more') && cut.includes('data-k="more" aria-expanded="false"'));
    assert.equal(1 + big.B.slots.mid.length + big.B.slots.small.length, K.CAP, 'the tray never holds more than seven ordinary tiles');
    assert.equal((open.match(/class="pb-t pb-boxt/g) || []).length, n); assert.ok(open.includes('role="group"') && !open.includes('role="dialog"') && open.includes('aria-label="More links"'));
    const codes = K.boxHTML(big.B, 'codes', { l: 'en', name: 'Lena' });
    assert.ok(cut.includes('data-pb="open" data-k="codes"'), 'the codes are one tap away, on the first screen');
    assert.ok(codes.includes('data-pk="code"') && codes.includes('data-code="LENA10"') && codes.includes('10 % off') && codes.includes('href="https://knife.example/lena"'));
    const everything = cut + open;
    assert.ok(everything.includes('href="mailto:mgmt@lena.example"') && everything.includes('>Contact<'));
    assert.ok(everything.includes('loading="lazy" decoding="async" src="' + MEAL + '"'), 'the chosen recipe photo is the picture');
    assert.equal(K.slots(k).links > 0, true); const bare = K.slots({ bio: 'x' }); assert.ok(bare.high === null && !bare.mid.length && !bare.small.length && !bare.soc.length, 'a page with only a sentence has no tiles');
    /* the address itself only when the owner chose to show it, and then on the Contact tile (a medium tile has the line for it; the
       About sheet in profile-page.js shows it too): never in the header */
    const sh = full(); sh.contact.show = true; sh.links = sh.links.slice(0, 2); const shown = draw(sh).html, head = h => h.slice(h.indexOf('class="pb-c pb-head'), h.indexOf('</h1>'));
    assert.ok(shown.includes('mgmt@lena.example</span>') && !head(shown).includes('mgmt@') && !head(shown).includes('mailto:'));
    assert.ok(!page.includes('mgmt@lena.example</span>') && head(page).includes('Low-carb dinners in 20 minutes.'));
    /* footer: the form opens the page; the own link opens in a new tab; Privacy when given */
    assert.match(K.footHTML(k, { l: 'de' }), /<button type="button" data-pk="legal">Impressum<\/button>.*<a href="https:\/\/lena\.example\/privacy" target="_blank" rel="noopener nofollow">Datenschutz<\/a>/);
    assert.equal(K.footHTML({ legal: { mode: 'link', url: 'https://service.example/lena/impressum' } }, { l: 'de' }).includes('<a href="https://service.example/lena/impressum" target="_blank" rel="noopener nofollow">Impressum</a>'), true);
    /* empty parts take no space; the prompt is only for the owner */
    for (const f of [K.footHTML, K.legalHTML]) { assert.equal(f({}, { l: 'en' }), ''); assert.equal(f(null, { l: 'en' }), ''); }
    for (const e of [{}, null]) assert.deepEqual(K.bento(e, 0, box, { l: 'en', loading: true, noRecipes: true }).rows.map(r => r.k), ['head'], 'no row is drawn for nothing');
    assert.ok(draw({}, { own: true, addLinks: true, quiet: true }).html.includes('Add your links')); assert.ok(!draw(k, { own: true, addLinks: true, quiet: true }).html.includes('pb-addlinks'));
    assert.ok(!draw({}).html.includes('Add your links'), 'a visitor is never asked to add links');
    assert.equal(K.tabsHTML, undefined, 'the Meals | Links tabs are gone'); assert.equal(K.symbolsHTML, undefined); assert.equal(K.linksHTML, undefined);
});

test('three languages for every word, on the page and in the editor; no emoji on buttons', () => {
    for (const [name, T] of [['page', K.TX], ['editor', ED.TX]]) for (const k of Object.keys(T)) {
        assert.ok(Array.isArray(T[k]) && T[k].length === 3, name + '.' + k + ' needs EN, DE, ES');
        for (const s of T[k]) { assert.ok(typeof s === 'string' && s.trim().length > 0, name + '.' + k); assert.ok(!/\p{Extended_Pictographic}/u.test(s.replace(/[©®™]/g, '')), name + '.' + k + ' has an emoji'); }
    }
    assert.equal(K.t('imprint', 'de'), 'Impressum'); /* changed 24 Dec 2026, night (the page is one bento box): "Show all 7 links" became the "+7 more" tile */ assert.equal(K.t('more', 'es', { n: 7 }), '+7 más'); assert.equal(K.t('moreA', 'es', { n: 7 }), '7 enlaces más: abre la lista'); assert.equal(K.t('copied', 'fr'), 'Copied');
    /* the editor says what the Impressum is for, and that it is no legal advice, in all three */
    /* 24 Dec 2026, the guide: the same three promises, said in the guide's shorter sentences (was lgS / lgNo / gCoS / wReach of the form) */
    assert.match(ED.TX.hasS[0], /It says who runs the page\. German law asks for it when you earn money\./); assert.match(ED.TX.hasS[0], /not legal advice/); assert.match(ED.TX.hasS[1], /keine Rechtsberatung/); assert.match(ED.TX.hasS[2], /no es asesoría legal/i);
    assert.match(ED.TX.gCoS[1], /Wohnadresse privat halten\? Ein Adress-Service ist erlaubt/);
    assert.match(ED.TX.gMailS[0], /reach you fast/);
});

test('the server keeps the same rules: limits, patterns, networks, kinds, auth and who may read', () => {
    const sql = read('supabase/tx/page_kit_20261224.sql');
    /* the same two patterns, character for character */
    const src = re => re.source.replace(/\\\//g, '/');
    assert.ok(sql.includes("'" + src(K.URL_RE) + "'"), 'URL pattern differs:\n' + src(K.URL_RE));
    assert.ok(sql.includes("'" + src(K.MAIL_RE) + "'"), 'mail pattern differs');
    assert.ok(sql.includes(src(K.MEAL_RE).replace(/^\^/, '^')), 'meal photo pattern differs');
    assert.ok(/s !~\* '\^https:/.test(sql) && /char_length\(s\) > 500/.test(sql));
    /* the same limits */
    const L = K.LIM;
    for (const [what, n] of [["k->'bio', ", L.bio], ["e->'t', ", L.title], ["e->'s', ", L.sub], ["e->'brand', ", L.brand], ["e->'code', ", L.code], ["e->'note', ", L.note], ["x->'name', ", L.name], ["x->'stage', ", L.stage], ["x->'co', ", L.co],
        ["x->'street', ", L.street], ["x->'zip', ", L.zip], ["x->'city', ", L.city], ["x->'country', ", L.country], ["x->'phone', ", L.phone], ["x->'vat', ", L.vat], ["x->'resp', ", L.resp]])
        assert.ok(sql.includes('page_kit_txt(' + what + n + ','), 'limit of ' + what + ' should be ' + n);
    assert.ok(sql.includes('jsonb_array_length(x) > ' + L.links + ' then perform public.page_kit_fail(\'links\', \'many\')'));
    assert.ok(sql.includes('jsonb_array_length(x) > ' + L.codes + ' then perform public.page_kit_fail(\'codes\', \'many\')'));
    assert.ok(sql.includes('char_length(s) > ' + L.email + ' or'));
    assert.ok(sql.includes('length(o::text) > ' + L.size));
    assert.ok(sql.includes("array['" + K.SOCIAL.join("', '") + "']"));
    assert.ok(sql.includes("not in ('" + K.KINDS.join("', '") + "')")); assert.ok(sql.includes("in ('" + K.MODES.join("', '") + "')"));
    assert.ok(sql.includes("array['name', 'street', 'zip', 'city']"));
    /* authorization lives on the server: own row only, no direct table access, a private page shows no kit */
    assert.match(sql, /alter table public\.page_kits enable row level security;\s*revoke all on table public\.page_kits from public, anon, authenticated;/);
    assert.ok(!/create policy/i.test(sql), 'no policy: only the functions touch the table');
    const fn = name => { const m = new RegExp('create or replace function public\\.' + name + '\\([\\s\\S]*?\\$\\$([\\s\\S]*?)\\$\\$').exec(sql); assert.ok(m, name); return m[1]; };
    const set = fn('page_kit_set');
    assert.ok(/me uuid := \(select auth\.uid\(\)\)/.test(set) && /if me is null then raise exception/.test(set) && /page_kit_clean\(p_kit, me\)/.test(set) && /values \(me, k, now\(\)\)/.test(set) && /where user_id = me/.test(set));
    assert.ok(!/p_uid|target/.test(set), 'page_kit_set takes no member id from the caller');
    assert.match(sql, /revoke all on function public\.page_kit_set\(jsonb\) from public, anon;\s*grant execute on function public\.page_kit_set\(jsonb\) to authenticated;/);
    assert.match(sql, /revoke all on function public\.page_kit_me\(\) from public, anon;/);
    assert.ok(/p\.page_public and p\.handle is not null and public\.page_person_ok\(p\.id\)/.test(fn('page_kit_of')));
    for (const f of ['page_kit_clean(jsonb, uuid)', 'page_kit_txt(jsonb, int, text)', 'page_kit_url(jsonb, text)', 'page_kit_mail(jsonb, text)']) assert.ok(sql.includes('revoke all on function public.' + f + ' from public, anon, authenticated;'), f);
    assert.ok(sql.includes('security definer set search_path = \'\''));
    /* public_page is the 20 Dec 2026 definition plus the kit, and only in the answer for a public page */
    const body = s => /create or replace function public\.public_page\(p_handle text\)[\s\S]*?end \$\$;/.exec(s)[0];
    const was = body(read('supabase/tx/public_page_20261220.sql')), now = body(sql);
    const back = now.replace('bd text; pk jsonb;', 'bd text;').replace("  select q.kit into pk from public.page_kits q where q.user_id = p.id;\n", '').replace("'meals', meals, 'kit', pk));", "'meals', meals));");
    assert.equal(back, was, 'public_page must be the live definition with only the kit added');
    assert.ok(now.indexOf('into pk') > now.indexOf("jsonb_build_object('private', true, 'uid', p.id)"), 'the kit is read after the private answer has returned');
    const later = fs.readdirSync(path.join(root, 'supabase/tx')).filter(f => /\.sql$/.test(f) && /create or replace function public\.public_page\(/.test(read('supabase/tx/' + f)));
    assert.deepEqual(later.sort(), ['page_kit_20261224.sql', 'public_page_20261220.sql'], 'another file redefines public_page: start from the newest one');
});

test('wiring: the files are loaded in the app and on the visitor page, cached for offline, and Back never loses work (24 Dec 2026: a draft, not a question)', () => {
    const idx = read('index.html'), u = read('u/index.html'), sw = read('sw.js'), pp = read('profile-page.js'), ed = read('page-kit.js'), css = read('page-kit.css');
    assert.match(idx, /<link rel="stylesheet" href="page-kit\.css\?v=[0-9-]+"><script src="page-kit-core\.js\?v=[0-9-]+"><\/script><script src="page-kit\.js\?v=[0-9-]+"><\/script>/);
    assert.equal(idx.split('page-kit.js?v=').length, 2, 'loaded once');
    assert.ok(u.indexOf('../page-kit-core.js') > 0 && u.indexOf('../page-kit-core.js') < u.indexOf('../profile-page.js" data-pp-visitor') && u.indexOf('../page-kit.js') > u.indexOf('../profile-page.js" data-pp-visitor') && u.includes('../page-kit.css'));
    assert.ok(sw.includes('STATIC.push("page-kit-core.js", "page-kit.js", "page-kit.css");'));
    /* ways into the editor: Edit profile, my More page, my Links tab, the prompt on my empty page */
    /* changed 24 Dec 2026, evening (one profile editor, a link is never shown twice; Emmanuel on his profile: "We need to unify everything"): the row at the
       bottom of the old Edit profile form is gone with the form; "Edit profile" itself is the list now */
    assert.ok(!idx.includes('LowiPageKit.rowHTML'), 'index.html draws no "My page" row any more');
    assert.ok(ed.includes('data-pk="edit-links"') && ed.includes("if (a === 'edit' || a === 'edit-links') { e.preventDefault(); e.stopPropagation(); edit(a === 'edit-links' ? 'links' : 'page'); return; }"));
    assert.ok(idx.includes('PPF.feedLinksHTML ? PPF.feedLinksHTML() : ""'));
    assert.ok(/guard: opts\.guard/.test(idx) && /it\.guard\(\) !== false/.test(idx), 'LowiR2 pages can ask before Back');
    /* 24 Dec 2026, the guide: Back no longer asks "Leave without saving?" (the draft is kept on the phone instead); the page's
       Back goes one question back, through the same guard */
    const gd = read('page-guide.js');
    assert.ok(/guard: \(\) => \(g === me \? back\(\) : true\)/.test(gd) && !/askLeave/.test(ed + gd));
    assert.ok(/function edit\(view\) \{ const G = W\.LowiPageGuide; return G && G\.open \? G\.open\(\{ view: view \|\| 'page' \}\) : null; \}/.test(ed), 'every way in opens the one editor');
    /* changed 24 Dec 2026, night (the page is one bento box): the page asks the core for the layout and the drawing (bento, bentoHTML) */
    assert.ok(pp.includes('k.bento(') && pp.includes('k.bentoHTML(') && pp.includes('k.footHTML(') && pp.includes("rpc('page_kit_me')") && pp.includes("rpc('page_kit_of', { target: st.p.uid })"));
    assert.ok(pp.includes("st.kitServer === 'yes'"), 'my prompt and rows wait for the server part');
    /* 24 Dec 2026, the guide: the same check before sending, now in page-guide.js */
    assert.ok(gd.includes("rpc('page_kit_set', { p_kit: r.kit })") && gd.includes('K.clean(C.finish(g.kit), { uid: g.uid })'), 'the editor checks with the same rule before it sends');
    /* nothing under 14 px, touch targets 48 px where it is a tap target on the page, reduced motion respected */
    for (const m of css.matchAll(/font-size:\s*([0-9.]+)px/g)) assert.ok(+m[1] >= 14, 'font-size ' + m[1] + 'px in page-kit.css');
    /* changed 24 Dec 2026, night (the page is one bento box): the page's own targets (symbols, link buttons, "Show all", footer,
       tabs) moved to profile-page.css with the tray; page-kit.css keeps the Impressum page and the guide. On the page a target is
       48 px where the tray leaves the room (the box's X, the codes) and never under 44 px (the corner squares, the footer). */
    const pcss = read('profile-page.css'), big = (c, sel, min) => { const r = new RegExp('(^|\\n)' + sel.replace(/[.,]/g, '\\$&') + ' \\{[^}]*(min-height|height): ([0-9]+)px').exec(c); assert.ok(r && +r[3] >= min, sel + ' is at least ' + min + ' px'); };
    for (const sel of ['.pk-lback', /* 24 Dec 2026: the form's chips are gone, the guide's choices took their place */ '.pk-choice, .pk-hrow']) big(css, sel, 48);
    for (const sel of ['.pb-x', '.pb-code', '.pb-wrow']) big(pcss, sel, 48);
    for (const sel of ['.pb-sq', '.pb-pill', '.pb-foot a, .pb-foot button']) big(pcss, sel, 44);
    assert.ok(!/\.pk-soc|\.pk-link\b|\.pk-tabs|\.pk-all\b|\.pk-foot|\.pk-linkstab/.test(css), 'no rule of the stacked page is left in page-kit.css');
    assert.ok(/@media \(prefers-reduced-motion: reduce\)/.test(css));
    assert.ok(!/XP|ledger|addXP/.test((ed + read('page-kit-core.js')).replace(/No XP is paid/g, '')), 'no XP here');
});
