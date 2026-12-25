/* 25 Dec 2026, the big tile wears its own colours (DECISIONS.md "the big tile is the store, in its own colours").
   Emmanuel, about a creator's brand tile that showed the picture of what is inside it: "the Picknick is highlighted but here it
   should be her store slash main page with her branding colors".
   Pinned here:
   - the big tile shows the link's OWN picture when it has one (the three squares of what is inside only without one);
   - the colour is read from that picture (brandOf) and written as four tones of the same hue (litOf), always in the same range
     of lightness: white words stand 7:1 or more on the deep ground for every hue, the dark label words 4.5:1 or more on the light;
   - a picture without colour gives no colour (the tile keeps its kind's light); nothing but '#rrggbb' for a picture in OUR
     storage is ever remembered or written into the page;
   - nothing is stored on the server (the kit has no new key), nothing is sent anywhere, and nobody is asked to pick a colour. */
'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const root = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');
const K = require('../page-kit-core.js');
const core = read('page-kit-core.js'), pp = read('profile-page.js'), css = read('profile-page.css');
const U = '00000000-0000-4000-8000-00000000c0c0', BASE = 'https://vnfwmifmsfecascwaody.supabase.co/storage/v1/object/public/media/' + U + '/';
const P = n => BASE + 'link-abcd' + String(n).padStart(4, '0') + '.jpg';
const O = { l: 'en', name: 'Lena', foot: true };
const page = kit => { const B = K.bento(kit, 0, { w: 390, h: 844 }, O); return { B, html: K.bentoHTML(B, { name: 'Lena' }, O) }; };
const px = (list, n) => { const a = []; for (let i = 0; i < n; i++) { const c = list[i % list.length]; a.push(c[0], c[1], c[2], c.length > 3 ? c[3] : 255); } return a; };
const lum = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4))); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const ratio = (a, b) => { const x = lum(a) + 0.05, y = lum(b) + 0.05; return Math.max(x, y) / Math.min(x, y); };
const shop = extra => ({ links: [Object.assign({ t: 'Lena\'s Kitchen', u: 'https://lena-kocht.example/', g: 'My brand', p: P(1) }, extra || {}), { t: 'Agency', u: 'https://agentur.example/lena' }] });

test('the colour of a picture: its strongest colour family, never its white, black or grey', () => {
    /* a green logo with cream letters: green */
    const green = K.brandOf(px([[44, 106, 62], [44, 106, 62], [44, 106, 62], [240, 238, 225]], 576)); assert.match(green, /^#[0-9a-f]{6}$/);
    const g = [1, 3, 5].map(i => parseInt(green.slice(i, i + 2), 16)); assert.ok(g[1] > g[0] && g[1] > g[2], green);
    /* a little strong orange on a lot of white: orange, not white */
    const orange = K.brandOf(px([[255, 255, 255], [255, 255, 255], [255, 255, 255], [240, 120, 20]], 576)), o = [1, 3, 5].map(i => parseInt(orange.slice(i, i + 2), 16)); assert.ok(o[0] > o[1] && o[1] > o[2], orange);
    /* no colour at all: nothing */
    assert.equal(K.brandOf(px([[128, 128, 128], [20, 20, 20], [250, 250, 250]], 576)), '');
    /* see-through pixels do not count; nonsense gives nothing and never throws */
    assert.equal(K.brandOf(px([[200, 30, 30, 0]], 576)), '');
    for (const bad of [null, undefined, [], [1, 2, 3], 'x', {}]) assert.equal(K.brandOf(bad), '');
});

test('the four tones: the same hue, always light enough to shine and deep enough to carry white words', () => {
    for (const bad of ['', null, 'green', '#12345', '#1234567', '#GGGGGG', '#ABCDEF', 'red;background:url(x)', '#fff']) assert.equal(K.litOf(bad), null, String(bad));
    const hues = []; for (let h = 0; h < 360; h += 5) for (const [s, l] of [[1, 0.5], [0.6, 0.3], [0.3, 0.7], [0.9, 0.15]]) {
        const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2, v = [[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]][Math.floor(h / 60) % 6];
        hues.push('#' + v.map(q => Math.round((q + m) * 255).toString(16).padStart(2, '0')).join(''));
    }
    for (const hex of hues) {
        const L = K.litOf(hex); assert.deepEqual(Object.keys(L), ['k', 'k2', 'd', 'd2']); for (const k of Object.keys(L)) assert.match(L[k], /^#[0-9a-f]{6}$/);
        assert.ok(ratio('#ffffff', L.d) >= 7, hex + ' white on the deep ground ' + ratio('#ffffff', L.d).toFixed(2));
        assert.ok(ratio('#ffffff', L.d2) >= ratio('#ffffff', L.d), hex + ' the ground gets darker downwards, where the words are');
        assert.ok(ratio('#0b0b0b', L.k) >= 4.5, hex + ' the label\'s dark words on the light tone ' + ratio('#0b0b0b', L.k).toFixed(2));
    }
});

test('the big tile shows the link\'s own picture and is marked for the colour; other tiles are not', () => {
    const h = page(shop()).html, tile = /<a class="pb-t pb-high[^"]*"[^>]*>[\s\S]*?<\/a>/.exec(h)[0];
    assert.match(tile, /^<a class="pb-t pb-high pb-k-link has-pic pb-brand" href="https:\/\/lena-kocht\.example\/"/);
    assert.ok(tile.includes('<img class="pb-pic pb-lp pb-bp" crossorigin="anonymous" alt="" loading="lazy" decoding="async" src="' + P(1) + '">'));
    assert.equal((h.match(/pb-bp/g) || []).length, 1, 'one picture on the page is read, the big tile\'s own'); assert.equal((h.match(/crossorigin/g) || []).length, 1);
    assert.ok(!/style="--pb-k/.test(h) && !/is-lit/.test(h), 'no colour before the picture was read');
    /* with things inside: still the link's OWN picture (was: the pictures of what is inside) */
    const inside = page(shop({ c: [{ t: 'Picnic', u: 'https://lena-kocht.example/picnic', p: P(2) }, { t: 'Shop', u: 'https://lena-kocht.example/shop', p: P(3) }] })).html, t2 = /<button type="button" class="pb-t pb-high[^"]*"[^>]*>[\s\S]*?<\/button>/.exec(inside)[0];
    assert.match(t2, /^<button type="button" class="pb-t pb-high pb-k-link has-pic pb-brand pb-in" data-pb="open"/); assert.ok(t2.includes('src="' + P(1) + '"') && !t2.includes(P(2)) && !t2.includes('pb-hps'));
    /* no own picture: no mark, and the squares of what is inside as before */
    const none = page({ links: [{ t: 'Lena\'s Kitchen', u: 'https://lena-kocht.example/', c: [{ t: 'Picnic', u: 'https://lena-kocht.example/picnic', p: P(2) }] }] }).html; assert.ok(!/pb-brand|pb-bp|crossorigin/.test(none) && none.includes('pb-hps'));
    /* a picture that is not in our storage is no picture and no brand */
    const S = K.slots(shop(), O); S.high.pic = 'https://lena-kocht.example/logo.jpg'; assert.ok(!/pb-brand|<img/.test(K.tileHTML(S.high, 'high', 'en')));
});

test('once the colour is known the tile and its opened box are written in it; only our own pictures and real colours count', () => {
    K.setBrand('https://lena-kocht.example/logo.jpg', '#2c6a3e'); assert.equal(K.brandAt('https://lena-kocht.example/logo.jpg'), '');
    for (const bad of ['green', '#2C6A3E', '#2c6a3e;background:url(https://x.example)', '"><script>', '', null, 7]) { K.setBrand(P(1), bad); assert.equal(K.brandAt(P(1)), '', String(bad)); }
    K.setBrand(P(1), '#2c6a3e'); assert.equal(K.brandAt(P(1)), '#2c6a3e');
    const L = K.litOf('#2c6a3e'), st = '--pb-k:' + L.k + ';--pb-k2:' + L.k2 + ';--pb-d:' + L.d + ';--pb-d2:' + L.d2; assert.equal(K.brandStyle(P(1)), st); assert.match(st, /^(--pb-(k|k2|d|d2):#[0-9a-f]{6};?){4}$/);
    const kit = shop({ c: [{ t: 'Picnic', u: 'https://lena-kocht.example/picnic', p: P(2) }] }), d = page(kit);
    assert.ok(d.html.includes('class="pb-t pb-high pb-k-link has-pic pb-brand is-lit pb-in" style="' + st + '" data-pb="open"'));
    assert.equal((d.html.match(/style="--pb-k/g) || []).length, 1, 'only the big tile');
    const box = K.boxHTML(d.B, 'in:0', { l: 'en' }); assert.ok(box.startsWith('<div class="pb-box pb-inbox pb-k-link" style="' + st + '" role="group"'), box.slice(0, 120));
    /* a tile further down with the same picture is not painted */
    const two = page({ links: [{ t: 'First', u: 'https://lena-kocht.example/a' }, { t: 'Shop', u: 'https://lena-kocht.example/', p: P(1), c: [{ t: 'Picnic', u: 'https://lena-kocht.example/picnic' }] }] });
    assert.ok(!/style="--pb-k|pb-brand/.test(two.html)); assert.ok(!/style=/.test(K.boxHTML(two.B, 'in:0', { l: 'en' }).slice(0, 80)));
});

test('the page reads the picture once it has loaded, remembers the colour for this visit, and sends nothing', () => {
    const fn = /function brandLight\(im\) \{[\s\S]*?\n    \}/.exec(pp)[0];
    assert.match(fn, /im\.closest\('\.pb-high\.pb-brand'\)/); assert.match(fn, /cv\.width = cv\.height = 24/); assert.match(fn, /k\.brandOf\(cx\.getImageData\(0, 0, 24, 24\)\.data\)/);
    assert.match(fn, /try \{ const cv[\s\S]*?getImageData[\s\S]*?\} catch \(e\) \{ hex = ''; \}\n\s+if \(!hex\) return '';/, 'a picture whose pixels cannot be read changes nothing');
    assert.match(fn, /tile\.style\.setProperty\(/); assert.match(fn, /tile\.classList\.add\('is-lit'\)/);
    assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon|\.rpc\(|localStorage/.test(fn), 'nothing leaves the phone and nothing is kept after the visit');
    assert.match(pp, /W\.sessionStorage\.getItem\(BRAND_KEY\)/); assert.match(pp, /im\.classList\.contains\('pb-bp'\)\) brandLight\(im\)/);
    assert.match(pp, /brandLight \};\n/, 'the editor can call it for its own preview');
    /* the look: the deep ground of the picture's own colour, the label in its light tone */
    const rule = /\.pb-t\.pb-high\.pb-brand\.is-lit \{[^}]*\}/.exec(css)[0]; assert.match(rule, /linear-gradient\(168deg, var\(--pb-d\), var\(--pb-d2\) 92%\)/);
    assert.match(css, /\.pb-high\.pb-brand\.is-lit \.pb-tag \{ background: var\(--pb-k\); color: #0b0b0b; \}/);
    /* the kit has no colour key: clean() drops one that is sent, as the server does */
    const r = K.clean({ links: [{ t: 'Shop', u: 'https://lena-kocht.example/', h: '#2c6a3e', col: '#2c6a3e' }] }, { uid: U }); assert.deepEqual(r.kit.links[0], { t: 'Shop', u: 'https://lena-kocht.example/' });
    assert.ok(!/colou?r|Farbe|color\b/i.test(read('page-guide-core.js').split('const TX = {')[1].split('\n    };')[0]), 'nobody is asked for a colour');
});
