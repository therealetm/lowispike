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
    assert.match(rule, /--pb-w: 22%; --pb-w2: 9%; --pb-h: 16px;/);
    assert.match(rule, /radial-gradient\(60% 1\.5px at 50% 0, color-mix\(in srgb, var\(--pb-k\) 72%, #fff\), transparent\)/, 'the streak of light on the top edge');
    assert.match(rule, /radial-gradient\(125% 96% at 20% -14%, color-mix\(in srgb, var\(--pb-k\) var\(--pb-w\), transparent\), transparent 68%\)/, 'the wash falls off inside the tile');
    assert.match(rule, /color-mix\(in srgb, var\(--pb-k2, var\(--pb-k\)\) var\(--pb-w2\), transparent\)/, 'the second tone answers from the other corner');
    assert.match(rule, /border-color: color-mix\(in srgb, var\(--pb-k\) 36%, rgba\(255,255,255,\.12\)\);/, 'a lighter thin edge in its colour');
    assert.match(rule, /0 0 var\(--pb-h\) -5px color-mix\(in srgb, var\(--pb-k\) 60%, transparent\)/, 'a soft halo outside');
    /* a browser without color-mix gets a plain light tile: each of the three properties is written twice, the plain one first */
    for (const prop of ['background', 'border-color', 'box-shadow']) assert.equal((rule.match(new RegExp('(?:^|[;{]\\s*)' + prop + ':', 'g')) || []).length, 2, prop);
    /* the reading order: the big tile first, then networks and picture tiles, the medium ones, the small ones */
    const w = sel => { const m = LIGHT.match(new RegExp(sel.replace(/[.]/g, '\\.') + '[^{]*\\{ --pb-w: (\\d+)%; --pb-w2: (\\d+)%; --pb-h: (\\d+)px; \\}')); assert.ok(m, sel); return [+m[1], +m[2], +m[3]]; };
    const high = w('.pb-t.pb-high'), soc = w('.pb-t.pb-soc'), small = w('.pb-t.pb-small'), mid = [22, 9, 16];
    for (let i = 0; i < 3; i++) assert.ok(high[i] > soc[i] && soc[i] > mid[i] && mid[i] > small[i], 'strength ' + i);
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
    const band = LIGHT.match(/\.pb-m0::before, \.pb-a::before, \.pb-soc\.has-pic::before \{ background: linear-gradient\(0deg, rgba\(0,0,0,(\.\d+)\) 0, rgba\(0,0,0,(\.\d+)\) (\d+)px, rgba\(0,0,0,0\) 150px\)/);
    assert.ok(band && +band[3] >= 64, 'the band is as high as two lines of words and their padding');
    const onWhite = mix([0, 0, 0], WHITE, +band[2]); assert.ok(ratio(WHITE, onWhite) >= 4.5 && ratio(SMALL, onWhite) >= 4.5, 'on a white picture: ' + ratio(SMALL, onWhite).toFixed(2));
});

test('more contrast and forced colours keep the edges; reduced motion has nothing to switch off here', () => {
    assert.match(LIGHT, /@media \(prefers-contrast: more\) \{\s+\.pb-tray, \.pb-c, \.pb-t, \.pb-t\[class\*="pb-k-"\], \.pb-box, \.pb-hq, \.pb-th \{ border-color: rgba\(255,255,255,\.78\); \}/);
    assert.match(LIGHT, /\.pb-t\[class\*="pb-k-"\], \.pb-hq, \.pb-box \{ background: #101010; \}/, 'no wash behind the words then');
    assert.match(LIGHT, /@media \(forced-colors: active\) \{\s+\.pb-tray, \.pb-c, \.pb-t, \.pb-box, \.pb-hq, \.pb-th, \.pb-code \{ border: 1px solid CanvasText; \}/);
    assert.match(LIGHT, /\.pb-open, \.pb-head\.pb-open \{ outline: 2px solid Highlight;/);
    /* hover and press: one brightening and the press that was there; nothing loops */
    assert.match(code, /a\.pb-t:hover, button\.pb-t:hover \{ filter: brightness\(1\.08\); \}/); assert.match(code, /\.pb-t:active \{ transform: scale\(\.97\); \}/);
});
