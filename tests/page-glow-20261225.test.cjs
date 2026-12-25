'use strict';
/* 25 Dec 2026, the box is lit (DECISIONS.md "the box is lit"). Emmanuel: "Let's make the bento box a bit more impressive.
   I've added an example ... See how that looks in glows."
   These tests pin:
   - the colours are defined ONCE, as custom properties per kind and network, for every symbol the page can draw;
   - the light is gradients and box-shadow only (no blur filter, no animation), and its strength follows the reading order;
   - white words keep 4.5:1 on the strongest wash of every colour (worked out here from the rule's own numbers), and on a
     picture whatever the picture is;
   - more contrast and forced colours keep the edges.
   No network, no browser. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const K = require('../page-kit-core.js');
const css = read('profile-page.css'), code = css.replace(/\/\*[\s\S]*?\*\//g, '');
const between = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i + a.length); assert.ok(i >= 0 && j > i, 'not found: ' + a.slice(0, 50) + ' ... ' + b.slice(0, 50)); return s.slice(i, j); };
const LIGHT = between(css, '/* ---- 25 Dec 2026: the box is lit', '/* ---- 25 Dec 2026: a big screen').replace(/\/\*[\s\S]*?\*\//g, '');
/* WCAG contrast */
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const mix = (a, b, p) => a.map((v, i) => v * p + b[i] * (1 - p));
/* the colours as the stylesheet defines them: class -> { k, k2 } */
function tokens() {
    const out = {};
    for (const m of code.matchAll(/((?:\.pb-k-[a-z]+(?:, )?)+) \{ --pb-k: (#[0-9a-f]{6}); --pb-k2: (#[0-9a-f]{6}); \}/g)) for (const c of m[1].split(', ')) { assert.ok(!out[c], c + ' is defined once'); out[c] = { k: m[2], k2: m[3] }; }
    return out;
}

test('the colours are defined once: every symbol the page can draw as a tile has its colour and a second tone', () => {
    const T = tokens();
    const kinds = ['instagram', 'tiktok', 'youtube', 'pinterest', 'facebook', 'x', 'threads', 'twitch', 'spotify', 'podcast', 'shop', 'news', 'chat', 'send', 'pay', 'plate', 'website', 'link', 'tag', 'mail', 'plus'];
    for (const k of kinds) { assert.ok(K.IC[k], k + ' is a symbol of the page'); assert.ok(T['.pb-k-' + k], '.pb-k-' + k + ' has its colour'); }
    for (const net of K.SOCIAL) assert.ok(T['.pb-k-' + net], net);
    assert.equal(Object.keys(T).length, kinds.length, 'and nothing else');
    assert.equal((code.match(/--pb-k: #/g) || []).length, (code.match(/\{ --pb-k: #[0-9a-f]{6}; --pb-k2: #[0-9a-f]{6}; \}/g) || []).length + 1, 'no colour of a kind is set anywhere else (the one more is the page\'s own teal on .pb)');
    /* a link without a kind, the brand tile and "+N more" keep the app's teal */
    for (const k of ['link', 'plate', 'plus']) assert.equal(T['.pb-k-' + k].k, '#5eead4');
    /* three networks side by side are told apart by colour: no two of the first networks share one */
    const nets = ['instagram', 'tiktok', 'youtube', 'pinterest', 'facebook', 'twitch', 'spotify'].map(n => T['.pb-k-' + n].k); assert.equal(new Set(nets).size, nets.length);
    /* each colour is light enough to be a symbol on the dark tile (3:1 for a graphic) */
    for (const [c, v] of Object.entries(T)) assert.ok(ratio(hex(v.k), [18, 18, 18]) >= 3, c + ' symbol on the tile: ' + ratio(hex(v.k), [18, 18, 18]).toFixed(2));
});

test('the light: a wash, a lighter edge, a streak on the top edge and a halo; gradients and shadows only', () => {
    const rule = LIGHT.match(/\.pb-t\[class\*="pb-k-"\], \.pb-hq \{[^}]*\}/)[0];
    assert.match(rule, /--pb-w: 22%; --pb-w2: 9%; --pb-h: 18px; --pb-e: 46%;/);
    assert.match(rule, /radial-gradient\(60% 1\.5px at 50% 0, color-mix\(in srgb, var\(--pb-k\) 72%, #fff\), transparent\)/, 'the streak of light on the top edge');
    assert.match(rule, /radial-gradient\(var\(--pb-ws, 125% 96%\) at 20% -14%, color-mix\(in srgb, var\(--pb-k\) var\(--pb-w\), transparent\), transparent var\(--pb-wf, 68%\)\)/, 'the wash falls off inside the tile');
    assert.match(rule, /color-mix\(in srgb, var\(--pb-k2, var\(--pb-k\)\) var\(--pb-w2\), transparent\)/, 'the second tone answers from the other corner');
    assert.match(rule, /border-color: color-mix\(in srgb, var\(--pb-k\) var\(--pb-e\), rgba\(255,255,255,\.12\)\);/, 'a lighter thin edge in its colour');
    assert.match(rule, /inset 0 0 9px -6px color-mix\(in srgb, var\(--pb-k\) 46%, transparent\)/, 'a lit rim inside the edge');
    assert.match(rule, /0 0 var\(--pb-h\) -5px color-mix\(in srgb, var\(--pb-k\) 70%, transparent\); \}/, 'a soft halo outside, close to the tile: it must not fall on the neighbours\' words');
    /* a browser without color-mix gets a plain light tile: each of the three properties is written twice, the plain one first */
    for (const prop of ['background', 'border-color', 'box-shadow']) assert.equal((rule.replace(/\/\*[\s\S]*?\*\//g, '').match(new RegExp('(?:^|[;{]\\s*)' + prop + ':', 'g')) || []).length, 2, prop);
    /* the reading order: the big tile first, then networks and picture tiles, the medium ones, the small ones */
    const w = sel => { const m = LIGHT.match(new RegExp(sel.replace(/[.]/g, '\\.') + '[^{]*\\{ --pb-w: (\\d+)%; --pb-w2: (\\d+)%; --pb-h: (\\d+)px; --pb-e: (\\d+)%;')); assert.ok(m, sel); return [+m[1], +m[2], +m[3], +m[4]]; };
    const high = w('.pb-t.pb-high'), soc = w('.pb-t.pb-soc'), small = w('.pb-t.pb-small'), mid = [22, 9, 18, 46];
    for (let i = 0; i < 4; i++) assert.ok(high[i] > soc[i] && soc[i] > mid[i] && mid[i] > small[i], 'strength ' + i);
    /* the big tile's wash reaches further down but has faded out where its words stand (the lower third) */
    assert.match(LIGHT, /\.pb-t\.pb-high \{[^}]*--pb-ws: 150% 135%; --pb-wf: 76%; \}/);
    assert.ok(high[0] <= 40, 'never more than 40 % of the colour behind words');
    /* cheap and still: no blur filter, no animation, nothing fixed */
    assert.ok(!/filter:|backdrop-filter|animation|@keyframes|transition|position: fixed/.test(LIGHT));
    /* the tray, the header and the panel have depth too; the open tile and its panel share the tile's colour */
    assert.match(LIGHT, /\.pb-tray \{[^}]*radial-gradient\(86% 30% at 50% 0, rgba\(94,234,212,\.10\)/); assert.match(LIGHT, /html:not\(\[data-tb-keep\]\) \.pb-head \{ background: radial-gradient\(/);
    assert.match(LIGHT, /\.pb-box \{ border-color: color-mix\(in srgb, var\(--pb-k, #5eead4\) 62%, transparent\);/); assert.match(LIGHT, /\.pb-tray \.pb-t\.pb-open, \.pb-box \.pb-t\.pb-open \{[^}]*color-mix\(in srgb, var\(--pb-k\) 78%, transparent\)/);
    /* the flat fills the light replaces are gone */
    assert.ok(!/\.pb-high:not\(\.has-pic\), \.pb-soc:not\(\.has-pic\) \{ background/.test(code) && !/\.pb-high\.has-pic \{ background/.test(code) && !/\.pb-high\.pb-hasq \{ background/.test(code));
    /* every tile the core draws for a link carries a kind class, so it is lit */
    const kit = { v: 1, links: [{ t: 'Lena\'s Kitchen', u: 'https://lena-kocht.example/' }, { t: 'Shop', u: 'https://lena-kocht.example/shop', k: 'shop' }, { t: 'lena.kocht', u: 'https://www.instagram.com/lena.kocht' }, { t: 'Podcast', u: 'https://podcast.example/lena', k: 'podcast' }], contact: { email: 'lena@lena-kocht.example', show: true }, codes: [{ brand: 'Knife shop', code: 'LENA10' }] };
    const B = K.bento(kit, 0, { w: 390, h: 844 }, { l: 'en' }), html = K.bentoHTML(B, { name: 'Lena' }, { l: 'en' });
    const tiles = [...html.matchAll(/<(?:a|button)[^>]* class="(pb-t [^"]*)"/g)].map(m => m[1]); assert.ok(tiles.length >= 5);
    for (const c of tiles) assert.match(c, /\bpb-k-[a-z]+\b/, c);
});

test('white words keep 4.5:1 on the strongest light of every colour, and on any picture', () => {
    const T = tokens(), WHITE = [255, 255, 255], SMALL = hex('#d5dbe0'), BASE = [23, 23, 23];
    for (const [c, v] of Object.entries(T)) {
        /* the hottest point of the big tile: 40 % wash over a surface that is itself 8 % colour. The name is white. */
        const peak = mix(hex(v.k), BASE, .40 + .60 * .08);
        assert.ok(ratio(WHITE, peak) >= 4.5, c + ' name at the peak: ' + ratio(WHITE, peak).toFixed(2));
        /* behind the second line (grey-white #d5dbe0): a medium tile's whole wash (22 %), which is also more than what is left
           of the big tile's wash where its second line stands (the lower third: under half of 40 %) */
        const body = mix(hex(v.k), BASE, .22 + .78 * .08);
        assert.ok(ratio(SMALL, body) >= 4.5, c + ' second line: ' + ratio(SMALL, body).toFixed(2));
    }
    assert.match(code, /\.pb-tx small \{[^}]*color: #d5dbe0; \}/); assert.match(code, /\.pb-c, \.pb-t \{[^}]*color: #fff;/);
    /* on a picture: the dark band under the words has a fixed height; even on a white picture white words and the second line pass */
    const band = LIGHT.match(/\.pb-m0::before, \.pb-a::before, \.pb-soc\.has-pic::before \{ background: linear-gradient\(0deg, rgba\(0,0,0,(\.\d+)\) 0, rgba\(0,0,0,(\.\d+)\) (\d+)px, rgba\(0,0,0,0\) \d+px\)/);
    assert.ok(band && +band[3] >= 56, 'the band is as high as two lines of words and their padding');
    const onWhite = mix([0, 0, 0], WHITE, +band[2]); assert.ok(ratio(WHITE, onWhite) >= 4.5 && ratio(SMALL, onWhite) >= 4.5, 'on a white picture: ' + ratio(SMALL, onWhite).toFixed(2));
});

test('more contrast and forced colours keep the edges; reduced motion has nothing to switch off here', () => {
    assert.match(LIGHT, /@media \(prefers-contrast: more\) \{\s+\.pb-tray, \.pb-c, \.pb-t, \.pb-t\[class\*="pb-k-"\], \.pb-box, \.pb-hq, \.pb-th \{ border-color: rgba\(255,255,255,\.78\); \}/);
    assert.match(LIGHT, /\.pb-t\[class\*="pb-k-"\], \.pb-hq, \.pb-box \{ background: #101010; \}/, 'no wash behind the words then');
    assert.match(LIGHT, /@media \(forced-colors: active\) \{\s+\.pb-tray, \.pb-c, \.pb-t, \.pb-box, \.pb-hq, \.pb-th, \.pb-code, \.pb-stage, \.pb-mopen \{ border: 1px solid CanvasText; \}/);
    /* the network tile's own background (a stronger selector) loses its wash too */
    assert.match(LIGHT, /\.pb-row > \.pb-t\.pb-soc, \.pb-t\.pb-chan:not\(\.has-pic\), \.pb-stage \{ background: #101010; \}/);
    assert.match(LIGHT, /\.pb-open, \.pb-head\.pb-open \{ outline: 2px solid Highlight;/);
    /* hover and press: one brightening and the press that was there; nothing loops */
    assert.match(code, /a\.pb-t:hover, button\.pb-t:hover \{ filter: brightness\(1\.08\); \}/); assert.match(code, /\.pb-t:active \{ transform: scale\(\.97\); \}/);
});

/* ---- 25 Dec 2026, our own design for network tiles (DECISIONS.md "network tiles are our own design"). Emmanuel: "YouTube,
   Instagram, TikTok. Those profile pictures are just repetitive. Would be better if we have our own internal design." ---- */
const U = '00000000-0000-4000-8000-00000000c0c0', PIC = n => 'https://vnfwmifmsfecascwaody.supabase.co/storage/v1/object/public/media/' + U + '/link-abcd' + String(n).padStart(4, '0') + '.jpg';
const NETS = { instagram: 'https://www.instagram.com/lena.kocht', tiktok: 'https://www.tiktok.com/@lena.kocht', youtube: 'https://www.youtube.com/@lenakocht', pinterest: 'https://www.pinterest.com/lenakocht', facebook: 'https://www.facebook.com/lenakocht', x: 'https://x.com/lenakocht', threads: 'https://www.threads.net/@lena.kocht', twitch: 'https://www.twitch.tv/lenakocht', spotify: 'https://open.spotify.com/user/lenakocht' };
const tilesOf = h => [...h.matchAll(/<(a|button)( type="button")? class="(pb-t [^"]*)"[\s\S]*?<\/\1>/g)].map(m => ({ cls: m[3], html: m[0] }));
const imgsOf = h => [...h.matchAll(/<img [^>]*src="([^"]*)"/g)].map(m => m[1]);

test('a network tile on the page draws no photo: the symbol, the name and the handle or "2 channels"; the picture stays in the data', () => {
    const names = Object.keys(NETS); assert.deepEqual(names.slice().sort(), K.SOCIAL.filter(n => n !== 'website').slice().sort(), 'every network the code knows');
    let n = 0;
    /* every network, three at a time, each account with a picture of its own; the first of each three has two channels */
    for (let i = 0; i < names.length; i += 3) for (const l of ['en', 'de', 'es']) for (const w of [320, 390, 820]) {
        const set = names.slice(i, i + 3), links = [{ t: 'Lena\'s Kitchen', u: 'https://lena-kocht.example/', p: PIC(1) }].concat(set.map((net, j) => ({ t: 'Mine', u: NETS[net], p: PIC(10 + i + j) })), [{ t: 'Second', u: NETS[set[0]] + '2', p: PIC(40 + i) }]);
        const kit = K.clean({ v: 1, links }, { uid: U }).kit, o = { l, name: 'Lena' }, B = K.bento(kit, 0, { w, h: 844 }, o), html = K.bentoHTML(B, { name: 'Lena' }, o);
        const soc = tilesOf(html).filter(t => /\bpb-soc\b/.test(t.cls)); assert.equal(soc.length, 3);
        for (const [j, t] of soc.entries()) {
            n++; assert.ok(!/<img|has-pic|pb-bg|pb-ci|style=/.test(t.html), t.html.slice(0, 160));
            assert.match(t.cls, new RegExp('\\bpb-k-' + set[j] + '\\b'), 'lit in its network\'s colours');
            assert.ok(t.html.includes('<i class="pb-big" aria-hidden="true">' + K.IC[set[j]] + '</i>'), 'the network\'s symbol');
            assert.ok(t.html.includes('<b>' + K.socialName(set[j], l) + '</b>'), 'its name');
        }
        assert.match(soc[0].html, new RegExp('<small><span>' + K.t('channels', l, { n: 2 }).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '</span></small>'), '"2 channels"');
        assert.match(soc[1].html, /<small><span>(@[^<]+|Mine)<\/span><\/small>/, 'the handle, or the words the person gave the link');
        /* the page's only picture is the brand tile's */
        assert.deepEqual(imgsOf(html), [PIC(1)]);
        /* the data still has them, and the opened network shows each channel's own */
        const S = K.slots(kit, o); assert.equal(S.soc[0].pic, PIC(10 + i)); assert.deepEqual(S.soc[0].list.map(c => c.pic), [PIC(10 + i), PIC(40 + i)]);
        assert.deepEqual(kit.links.filter(x => K.profileOf(x.u)).map(x => x.p), [PIC(10 + i), PIC(11 + i), PIC(12 + i), PIC(40 + i)], 'nothing is taken out of the kit');
        const box = K.boxHTML(B, 'net:' + set[0], { l }); assert.deepEqual(imgsOf(box), [PIC(10 + i), PIC(40 + i)]);
        for (const t of tilesOf(box)) { assert.match(t.cls, /^pb-t pb-soc pb-chan pb-k-[a-z]+ has-pic$/); assert.match(t.html, /<img class="pb-bg pb-lp" alt="" loading="lazy" decoding="async" src="/); }
    }
    assert.equal(n, 81);
    /* more than three networks: the fourth and later are ordinary tiles, and they show the network's symbol too */
    const kit = K.clean({ v: 1, links: [{ t: 'Lena\'s Kitchen', u: 'https://lena-kocht.example/' }].concat(names.slice(0, 5).map((net, j) => ({ t: 'Mine', u: NETS[net], p: PIC(60 + j) }))) }, { uid: U }).kit;
    const B = K.bento(kit, 0, { w: 390, h: 844 }, { l: 'en' }), html = K.bentoHTML(B, { name: 'Lena' }, { l: 'en' }) + K.boxHTML(B, 'more', { l: 'en' });
    assert.deepEqual(imgsOf(html), []); for (const net of names.slice(0, 5)) assert.match(html, new RegExp('class="pb-t [^"]*\\bpb-k-' + net + '\\b'));
    assert.equal(kit.links.filter(x => x.p).length, 5);
    /* nothing in the core draws a photo on a page's network tile any more */
    const core = read('page-kit-core.js'), soc = between(core, '    function socHTML(g, l, name, extra) {', '\n    }\n'); assert.ok(!/picHTML|has-pic|pb-ci|g\.pic|c\.pic/.test(soc)); assert.ok(!/pb-ci/.test(core) && !/\.pb-ci\b/.test(code));
});

test('three network tiles are a set: one badge shape, each in its own colours, never a circle', () => {
    const N = between(css, '/* ---- 25 Dec 2026: our own design for a network tile', '/* more contrast asked for').replace(/\/\*[\s\S]*?\*\//g, '');
    const badge = N.match(/\.pb-soc \.pb-big \{[^}]*\}/)[0];
    assert.match(badge, /border-radius: 30%;/, 'a rounded square: the profile photo is the page\'s only circle'); assert.ok(!/border-radius: (50%|999px)/.test(N));
    assert.match(badge, /linear-gradient\(150deg, color-mix\(in srgb, var\(--pb-k\) 46%, #1b1b1b\), color-mix\(in srgb, var\(--pb-k2, var\(--pb-k\)\) 34%, #141414\)\)/, 'the network\'s two tones');
    assert.match(badge, /0 0 22px -4px color-mix\(in srgb, var\(--pb-k\) 70%, transparent\)/, 'the badge glows in its colour');
    assert.match(badge, /color: #fff; color: color-mix\(in srgb, var\(--pb-k\) 22%, #fff\);/, 'the symbol is near white on it');
    assert.match(N, /\.pb-soc \.pb-big svg \{ width: 58%; height: 58%; \}/);
    assert.match(N, /\.pb-row > \.pb-t\.pb-soc, \.pb-t\.pb-chan:not\(\.has-pic\) \{\s+background: radial-gradient\(60% 1\.5px at 50% 0,/, 'a channel without a picture has the same face inside the opened box');
    assert.ok(!/filter:|animation|transition/.test(N));
    /* the symbol on its badge keeps 3:1 at the badge's brightest corner, for every network */
    const T = tokens();
    for (const net of K.SOCIAL.filter(n => n !== 'website')) {
        const k = hex(T['.pb-k-' + net].k), ink = mix(k, [255, 255, 255], .22), bg = mix(k, [27, 27, 27], .46);
        assert.ok(ratio(ink, bg) >= 3, net + ': ' + ratio(ink, bg).toFixed(2));
    }
    /* the three symbols drawn again are single-colour line drawings like the rest of the set */
    for (const net of K.SOCIAL) { assert.match(K.IC[net], /^<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1\.9"/); assert.ok(!/#[0-9a-f]{3,6}|url\(|<image|href/i.test(K.IC[net]), net); }
    assert.ok(K.IC.threads.includes('2.4 0 1.3 1 2.2 2.6 2.2 2.2 0 3.4-1.6 3.4-4.5'), 'Threads has its inner loop');
    /* the rules for a photo on the page's network tile are gone with the photo */
    assert.ok(!/\.pb-r-soc\.pb-n1 \.pb-soc\.has-pic/.test(code) && !/\.pb-stack \.pb-bg/.test(code));
});

test('the editor says where a network link\'s picture shows, in three languages', () => {
    const G = require('../page-guide-core.js'), pg = read('page-guide.js');
    assert.equal(G.t('picNet', 'en', { s: 'Instagram' }), 'On your page Instagram shows its symbol. A picture shows when Instagram opens with several channels.');
    assert.equal(G.t('picNet', 'de', { s: 'Instagram' }), 'Auf deiner Seite zeigt Instagram sein Symbol. Ein Bild erscheint, wenn Instagram mit mehreren Kanälen aufgeht.');
    assert.equal(G.t('picNet', 'es', { s: 'Instagram' }), 'En tu página Instagram muestra su símbolo. Una imagen aparece cuando Instagram se abre con varios canales.');
    for (const l of ['en', 'de', 'es']) assert.ok(!/[—–]/.test(G.t('picNet', l, { s: 'X' })));
    /* the Picture field stays (a picture can still be given and still shows in the opened network); the line is added for a network's own link only */
    const f = between(pg, '    function picBlock(x) {', '\n    }\n');
    assert.match(f, /net = !x\.ad && !x\.k && !\(x\.c && x\.c\.length\) \? K\.profileOf\(nu\) : ''/, 'the same rule the page uses for "this link is a network account"');
    assert.match(f, /netNote = net && net !== 'website' && K\.SOCIAL\.indexOf\(net\) >= 0 \? '<p class="pk-hint pk-pnet">' \+ esc\(tr\('picNet', \{ s: K\.socialName\(net, lang\(\)\) \}\)\) \+ '<\/p>' : ''/);
    assert.match(f, /\+ netNote \+ '<\/div>';/);
});
