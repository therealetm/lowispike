'use strict';
/* Oct 21 2026 companion evolution redesign (Eman: "That's boring ... not very Pokemon like ... you can really go big here ...
   like Digimon ... in our own design with cellular metabolic"). Approved path: simple glowing cell -> swimming filament
   creature -> many-limbed reef spirit -> massive celestial organism with orbiting organelles, same luminous core and palette.
   Locked forms are never drawn, so every evolution is a reveal. tools/companion/evo-forms.cjs checks the same in a browser. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const C = require('../companion-core.js');
const gen = (el, st, sd) => C.genome({ sign: { element: el }, palette: { a: '#92ddd7', b: '#b8b0ff' } }, st, sd || 7);
const L = (el, st, sd, o) => C.layers(gen(el, st, sd), C.CELL_R[st], Object.assign({ id: 't' }, o || {}));
const all = l => l.back + l.front;
const count = (s, re) => (s.match(re) || []).length;

test('the four approved phases: cell, filament swimmer, reef spirit, celestial organism', () => {
    for (const el of C.ELS) {
        const s = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(st => all(L(el, st)));
        for (const st of [0, 1]) assert.ok(/cf-cilia/.test(s[st]) && !/cf-flag|cf-limbs|cf-orb|cf-hood/.test(s[st]), el + ' form ' + (st + 1) + ' is a simple cell');
        assert.ok(/cf-bud/.test(s[1]) && !/cf-bud/.test(s[0]), el + ' form 2 buds');
        for (const st of [3, 4]) assert.ok(/cf-hood/.test(s[st]) && /cf-flag/.test(s[st]) && !/cf-limbs/.test(s[st]), el + ' form ' + (st + 1) + ' is a filament swimmer');
        for (const st of [5, 6]) assert.ok(/cf-limbs/.test(s[st]) && /cf-coral/.test(s[st]) && /cf-frill/.test(s[st]) && !/cf-hood|cf-orb/.test(s[st]), el + ' form ' + (st + 1) + ' is a reef spirit');
        for (const st of [7, 8, 9]) assert.ok(/cf-bell/.test(s[st]) && /cf-ring-far/.test(s[st]) && /cf-ring-near/.test(s[st]), el + ' form ' + (st + 1) + ' is celestial');
    }
});

test('every form changes the body plan, never just a bigger bubble', () => {
    const sig = s => ['cilia', 'bud', 'flag', 'fin', 'fin2', 'sail', 'hood', 'limbs', 'coral', 'frill', 'bell', 'orb', 'ring', 'corona'].map(k => k + count(s, new RegExp('class="cf-' + k + '[ "]', 'g'))).join(',') + count(s, /<path style="--k/g);
    for (const el of C.ELS) for (let st = 1; st < 10; st++) assert.notEqual(sig(all(L(el, st))), sig(all(L(el, st - 1))), el + ' form ' + (st + 1) + ' differs from form ' + st);
});

test('tails, arms and organelles: counts per form', () => {
    const P = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(C.power);
    assert.deepEqual(P.map(p => p.flag ? p.flag[0] : 0), [0, 0, 1, 3, 5, 0, 0, 2, 2, 4]);
    assert.deepEqual(P.map(p => p.limbs ? p.limbs[0] : 0), [0, 0, 0, 0, 0, 8, 10, 12, 12, 14]);
    assert.deepEqual(P.map(p => p.orbs || 0), [0, 0, 0, 0, 0, 0, 0, 3, 5, 7]);
    for (const el of C.ELS) {
        assert.equal(count(L(el, 3).back, /<g class="cf-flag"[^>]*>(<path[^>]*\/>){3}<\/g>/g), 1, el + ' three tails at form 4');
        const o9 = all(L(el, 9)); assert.equal(count(o9, /class="cf-orb /g), 7, el + ' seven organelles at form 10');
        assert.ok(/cf-st9/.test(o9) && /#ffe6a2/.test(o9), el + ' gold edges on the last form');
    }
    P[0].frame = 99; assert.notEqual(C.power(0).frame, 99, 'power() hands out a copy');
});

test('organelles that pass in front stay out at the sides, never over the face', () => {
    for (const el of C.ELS) for (const st of [7, 8, 9]) for (const sd of [1, 7, 31]) {
        const R = C.CELL_R[st], f = L(el, st, sd).front, chunks = f.split('class="cf-ring cf-ring-near"').slice(1);
        assert.ok(chunks.length >= 1);
        for (const c of chunks) {
            const r = /^ transform="rotate\(([-\d.]+) ([-\d.]+) ([-\d.]+)\)"/.exec(c), a = +r[1] * Math.PI / 180, cx = +r[2], cy = +r[3];
            const part = c.split('class="cf-ring')[0], re = /class="cf-orb[^"]*" style="--k:\d+" transform="translate\(([-\d.]+) ([-\d.]+)\)/g; let m;
            while ((m = re.exec(part))) {
                const x = +m[1] - cx, y = +m[2] - cy, X = cx + x * Math.cos(a) - y * Math.sin(a) - 130, Y = cy + x * Math.sin(a) + y * Math.cos(a) - 158;
                assert.ok(Math.hypot(X, Y) > R * .75, el + ' form ' + (st + 1) + ' organelle off the face (' + Math.hypot(X, Y).toFixed(1) + ' vs R ' + R + ')');
            }
        }
    }
});

test('every form draws clean SVG for every family and seed (no NaN, balanced groups, hats respected)', () => {
    for (const el of C.ELS) for (let st = 0; st < 10; st++) for (const sd of [1, 7, 33, 90]) {
        const l = L(el, st, sd), s = all(l) + l.defs;
        assert.ok(!/NaN|undefined|Infinity/.test(s), el + ' ' + st + ' ' + sd);
        assert.equal(count(s, /<g[ >]/g), count(s, /<\/g>/g), 'balanced groups ' + el + ' ' + st);
        const h = all(L(el, st, sd, { hat: true }));
        assert.ok(!/cf-coral|cf-sail/.test(h), 'nothing on top of the head under a hat ' + el + ' ' + st);
    }
});

/* 15 Dec 2026 (the owner: "I can't even check ... how it's growing"): the 21 Oct 2026 "no silhouette" rule is replaced. A locked
   form shows her silhouette in that form (lit in her sign's colour since the second round) and the level it comes at; its name and
   what it grows stay a surprise until she reaches it. Third round (E-man: "how she grows in one line, small to huge"): the vertical
   path became ONE row of her six forms at their true sizes (companion.js lineHTML), so the old ??? title under each row is gone. */
test('locked forms are her lit silhouette and their level: never their name or trait until reached', () => {
    const js = read('companion.js'), css = read('companion.css');
    assert.ok(/\(s\.reached \? '<span class="cf-sm">' \+ formArt\(/.test(js), 'reached forms show her picture');
    assert.ok(js.includes(`'<span class="cf-sm cf-sil" aria-hidden="true">' + formArt(m, hp, g, s.i) + '</span>'`), 'locked forms show her silhouette');
    /* 15 Dec 2026, second round (the owner: a locked form teases, lit in her colour, not a black blob): filter #cfLit in her colour.
       Fourth round (the owner: "The locked forms look like dust balls with a ghost face in them"): this pinned a 60% colour fill
       (feFuncA slope .6); now the filter makes a crisp secret: every pixel in or out, a dark fill (black plus 15% of her colour),
       a sharp outline in her colour (dilate) and a soft glow; nothing of her face shows */
    assert.ok(/\.cf-sm\.cf-sil svg \{[^}]*filter: url\(#cfLit\)/.test(css), 'silhouette: lit in her colour');
    const lit = js.slice(js.indexOf('function litSvg(sa)'), js.indexOf('function lineHTML('));
    /* 16 Dec 2026 (the owner: "we're revealing a little bit too much when it comes to the shape ... a bit more mysterious. Blurring
       it, so they see a little bit but not too much"): this pinned the crisp secret (a dark fill, a sharp dilated outline). Now only
       her shape is used (still every pixel in or out, so no face), filled with her colour and blurred by a share of her own size */
    assert.ok(lit.includes('<feFuncA type="discrete" tableValues="0 1 1 1 1 1"/>') && !lit.includes('operator="dilate"') && !lit.includes('flood-color="#000"'), 'her shape only, no sharp outline and no dark fill any more');
    assert.ok(lit.includes('primitiveUnits="objectBoundingBox"') && (lit.match(/<feGaussianBlur /g) || []).length >= 3 && /<feFlood flood-color="' \+ esc\(sa\) \+ '" result="c"\/>/.test(lit), 'blurred by a share of her size, in her main colour');
    assert.ok(!/slope="\.6"/.test(js), 'no soft 60% fill any more');
    const line = js.slice(js.indexOf('function lineHTML('), js.indexOf('function sheetHTML('));
    const sealed = line.slice(line.indexOf(": L('Open sealed card"), line.indexOf('const items'));
    assert.ok(/Open sealed card: Form/.test(sealed) && /Versiegelte Karte öffnen: Form/.test(sealed) && /Abrir carta sellada: forma/.test(sealed), 'screen readers hear it is sealed');
    assert.ok(!/s\.name|s\.trait/.test(sealed), 'a sealed form never says its name');
    assert.ok(!/s\.trait/.test(line), 'the row never shows what a form grows (her card does, once reached)');
    /* 16 Dec 2026: the 3D picture of a sealed form is the same soft glow (this pinned the crisp dark fill of companion.js secret()):
       made once by evo-card.js mist from her shape, never a CSS blur that would cost while you watch */
    assert.ok(/cf-evo-sil/.test(js) && /function secret\(src, lit, f\)/.test(js) && /E\.mist\(src, /.test(js), 'the 3D glow of a sealed form comes from evo-card.js mist');
    assert.ok(!/\.cf-locked \.cf-sm/.test(css), 'no faded half-visible form');
});

test('her forms row fits a 320pt iPhone SE: heights follow the body ladder, widths fit, bottoms on one line', () => {
    /* third round: the measured fit lives in the browser walk (320x568 and 390x844); here the rules that make it */
    const css = read('companion.css'), js = read('companion.js');
    const rule = sel => { const m = css.match(new RegExp(sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*\\{([^}]*)\\}')); return m ? m[1] : ''; };
    assert.match(rule('.cf-evo'), /display:\s*flex/); assert.match(rule('.cf-evo'), /align-items:\s*flex-end/);
    assert.match(rule('.cf-evo .cf-cardbtn'), /height:\s*calc\(var\(--hmax\) \* var\(--k, 1\)\)/, 'each form at its share of the tallest');
    assert.match(rule('.cf-evo-f'), /width:\s*var\(--w/);
    assert.ok(js.includes('function sizeLine(') && js.includes("'--hmax'"), 'the row height is chosen so all six fit the width');
    assert.ok(/HEIGHT/.test(js.slice(js.indexOf('const RATIO'), js.indexOf('const cardsOf'))), 'the ratio comes from cell-jelly-3d HEIGHT');
    assert.ok(!/repeat\(5,/.test(css), 'never the old tile grid');
});
test('sleek her page: brand glass, readable labels, cyan edges, no white borders (Oct 21 2026, kept in the third round)', () => {
    const css = read('companion.css'), js = read('companion.js'), B = require('../companion-birth-core.js');
    const sleek = css.slice(css.indexOf('/* ---------- sleek path'));
    assert.ok(sleek.length > 1000, 'sleek block present');
    assert.doesNotMatch(css, /repeat\(5,/, 'old tile grid gone');
    assert.doesNotMatch(sleek.slice(0, sleek.indexOf('/* ---------- 15 Dec 2026 her page')), /border[^;{}]*(#fff\b|#ffffff|rgba\(255,\s*255,\s*255)/i, 'no white borders');
    assert.match(sleek, /backdrop-filter:\s*blur/, 'translucent glass');
    assert.doesNotMatch(css, /html\[data-ui=light\] \.cf-panel \{/, 'always the dark brand glass');
    for (const k of ['.cf-misty .cf-tiny', '.cf-misty .cf-sub'])
        assert.doesNotMatch((sleek.match(new RegExp(k.replace(/[.*+?^${}()|[\]\\>]/g, '\\$&') + '\\s*\\{([^}]*)\\}')) || ['', ''])[1], /opacity:\s*\.[0-6]/, k + ' is not faded');
    /* WCAG AA: every text colour on the darkest glass */
    const lum = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4)); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
    const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
    for (const fg of ['#f4f8ff', '#8fdcff', '#b9c7e6', '#aab8da', '#aebcdc', '#c3cfe8', '#dfe8fb']) assert.ok(ratio(fg, '#1a3570') >= 4.5, fg + ' AA on the lightest glass');
    /* the "Now" pill: near-black on her sign's main colour, AA for every sign and the pearl */
    assert.match(css, /\.cf-evo-now \{[^}]*color: #05070d;[^}]*background: var\(--cs-a/);
    for (const sg of Object.keys(B.SIGNS)) assert.ok(ratio('#05070d', B.SIGNS[sg][3]) >= 4.5, 'Now pill AA on ' + sg);
    assert.ok(ratio('#05070d', '#e9edf5') >= 4.5, 'Now pill AA on the pearl');
    assert.match(js, /class="cf-path-h"/, 'the heading counts the forms discovered');
    assert.match(css.slice(css.lastIndexOf('@media (prefers-reduced-motion: reduce)')), /\.cf-evo-f\.cur \.cf-evo-pic::before \{ animation: none/, 'reduced motion stills the current glow');
});
test('the evolution moment and the path name the new anatomy in three languages', () => {
    const h = read('herb-tamagotchi.js');
    for (const [k, w] of [[2, 'whip tail'], [3, 'filament swimmer'], [5, 'reef spirit'], [7, 'orbiting organelles'], [9, 'golden edges']]) assert.ok(new RegExp('evoPow' + k + ":\\['[^']*" + w, 'i').test(h), 'evoPow' + k + ' says ' + w);
    assert.ok(!/horns|stones|Hörnchen|Steine|piedras/.test((h.match(/evoPow\d:\[[^\]]*\]/g) || []).join(' ')), 'no old armour wording');
    assert.equal(C.traitName('water', 5, 'en'), 'Tide reef arms');
    assert.equal(C.traitName('water', 3, 'de').split('-')[1], 'Fadenschweife');
    assert.ok(/órbitas de orgánulos/.test(C.traitName('fire', 8, 'es')));
});

test('motion stays cheap and honours Reduce Motion', () => {
    const css = read('companion.css'), rm = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce) {'));
    for (const sel of ['.cf-flag path', '.cf-limbs', '.cf-bell', '.cf-cilia', '.cf-fin > path', '.cf-sail > path', '.cf-orb > *', '.cf-glow circle', '.cf-corona']) assert.ok(rm.slice(0, 900).includes(sel), 'reduce motion stops ' + sel);
    const core = read('companion-core.js'), body = core.slice(core.indexOf('const ANATOMY = ['), core.indexOf('/* add the form to'));
    assert.ok(!/filter=|<filter|feGaussian/.test(body), 'no SVG filters in the anatomy');
});
