'use strict';
/* 16 Dec 2026 (the owner: "when it comes to the levels, the double tap and then I see the levels, that's fine. I do feel like we're
   revealing a little bit too much when it comes to the shape, so maybe make it a bit more mysterious. Blurring it, so they see a
   little bit but not too much"). A form she has not reached yet is a soft blurred glow in her colour, everywhere it shows: the row
   on her page (3D picture or, without 3D, her companion picture), the sealed card and the card viewer. You sense a presence and
   about how big it is; no part of the next form can be read. Reached forms stay sharp. Nothing is blurred while you watch. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const E = require('../evo-card.js');
const card = read('evo-card.js'), js = read('companion.js'), css = read('companion.css');
const cut = (s, a, b) => s.slice(s.indexOf(a), s.indexOf(b, s.indexOf(a) + a.length));

test('the glow is made from her shape alone and blurred by a share of her own size', () => {
    assert.deepEqual(E.MIST, { cut: 40, soft: 0.055, aura: 0.13, pad: 0.36, core: 0.55, sparks: 12 });
    assert.ok(E.MIST.soft >= 0.045, 'blurred enough that small parts (a crown, petals) cannot be read');
    assert.ok(E.MIST.soft <= 0.09, 'not so much that every form is the same ball: you still sense her size and rough build');
    assert.ok(E.MIST.pad >= E.MIST.aura * 2.5, 'the picture has room for the whole light: it fades out, it is never cut');
    const mist = cut(card, '    function mist(src, w, h, colour, o) {', '    /* without any picture of her');
    assert.ok(mist.includes('const m = maskOf(src, w, h)'), 'only her shape (in or out): no face, no colours of the next form');
    assert.ok(/const size = Math\.sqrt\(\(x1 - x0 \+ 1\) \* \(y1 - y0 \+ 1\)\)/.test(mist), 'her size is the box her shape fills, so a card and the row blur her alike');
    assert.ok(mist.includes('soften(base, size * MIST.soft)') && mist.includes('soften(base, size * MIST.aura)'), 'a soft body of light and a wider light round it');
    assert.ok(mist.includes("mix(col, '#ffffff', 0.12)") && mist.includes("z.globalCompositeOperation = 'lighter'"), 'in her colour, with a bright heart');
    assert.ok(/rng\(\(o\.seed \| 0\) \+ 13\)/.test(mist), 'small sparkles round her, the same every time for the same form');
    assert.ok(!/fillText\('\?'/.test(card), 'never a question mark for a picture');
});

test('the blur costs nothing while you watch: drawn once into a picture, no canvas filter, no CSS blur', () => {
    const soft = cut(card, '    function soften(src, r) {', '    function tinted(');
    assert.ok(!/\.filter\s*=/.test(card), 'no canvas filter (not every phone has one)');
    assert.ok(soft.includes('const k = Math.min(1, 2 / Math.max(2, r))'), 'the shape is drawn small first, so the hand-made blur is a few thousand pixels');
    assert.ok(soft.includes('Math.exp(-i * i / (2 * sg * sg))'), 'a real soft blur, both ways');
    assert.ok(!/\.cf-evo-sil[^{]*\{[^}]*(blur|drop-shadow)\(/.test(css), 'no CSS filter on the glow in the row');
    assert.ok(/@keyframes cfMist \{ 0%, 100% \{ opacity: \.82; transform: scale\(calc\(var\(--ms, 1\.6\) \* \.97\)\); \} 50% \{ opacity: 1; transform: scale\(calc\(var\(--ms, 1\.6\) \* 1\.04\)\); \} \}/.test(css), 'it breathes with transform and opacity only');
    assert.ok(/@media \(prefers-reduced-motion: reduce\) \{ \.cf-evo-cv\.cf-evo-sil \{ animation: none; \}/.test(css), 'still with Reduce Motion');
});

test('her page row: sealed forms are the glow at their true size, reached forms stay sharp', () => {
    const fill = cut(js, '    function fillLine(root, c) {', '    /* the room for the six forms');
    assert.ok(fill.includes("if (on) { cv = D.createElement('canvas'); cv.width = src.width; cv.height = src.height; cv.getContext('2d').drawImage(src, 0, 0); }"), 'a reached form is her own picture, untouched');
    assert.ok(fill.includes("cv.style.setProperty('--ms', (cv.height / Math.max(1, cv.__h)).toFixed(3))"), 'the glow picture is bigger than her; scaled so she keeps her true size');
    assert.ok(fill.includes('asp.push(src.width / Math.max(1, src.height))'), 'the row is still sized by her real shape: each next form a little bigger');
    assert.ok(/\.cf-evo-f\.on \.cf-evo-cv \{ filter: drop-shadow/.test(css), 'reached forms keep their own light');
    assert.ok(/\.cf-evo \{ --hmax: 90px;[^}]*margin: 2px -16px 6px; padding: 14px 16px 2px; overflow-x: clip; \}/.test(css) && /\.cf-misty \.cf-scroll \{ padding: 4px 16px 26px; \}/.test(css), 'the glow fades out at the screen edge and never widens the page');
    assert.ok(/function rowWidth\(row\)/.test(js) && js.includes('wd = rowWidth(row),'), 'the six forms still fit the room between the page margins');
    const line = cut(js, '    function lineHTML(pd) {', '    function sheetHTML() {');
    assert.ok(line.includes("L('Level ', 'Level ', 'Nivel ') + s.lv") && /Open sealed card: Form/.test(line) && !/s\.name \+|s\.trait/.test(line.slice(line.indexOf(": L('Open sealed card"), line.indexOf('const items'))), '"Level 15" stays under it; a sealed form never says its name');
});

test('without 3D (and with Reduce Motion): the companion picture of a sealed form is the same kind of glow', () => {
    const lit = cut(js, '    function litSvg(sa) {', '    function lineHTML(pd) {');
    assert.ok(lit.includes('primitiveUnits="objectBoundingBox"'), 'blurred by a share of her size, small form or big');
    assert.ok(lit.includes('<feFuncA type="discrete" tableValues="0 1 1 1 1 1"/>'), 'only her shape: nothing of her face');
    assert.ok(lit.includes('stdDeviation=".06" result="body"') && lit.includes('stdDeviation=".11" result="wide"') && lit.includes('result="heart"'), 'a wide light, a soft body, a bright heart');
    assert.ok(!lit.includes('dilate') && !lit.includes('#000'), 'no sharp outline, no dark fill');
    assert.ok(/\.cf-misty \.cf-sm\.cf-sil svg \{ filter: url\(#cfLit\); opacity: 1; \}/.test(css));
});

test('the sealed card: the glow in the middle, a little bigger each form, a plain glow when there is no picture at all', () => {
    const sil = cut(card, '    function silhouette(x, src, fr, box, fig, seed) {', '    function drawBack(');
    assert.ok(sil.includes('const o = mist(src, pw, ph, fr.a, { seed })'), 'in her sign colour');
    assert.ok(!/shadowBlur|strokeStyle/.test(sil), 'no outline round it');
    const back = cut(card, '    function drawBack(x, t, fr, art, i, sign) {', '    function paint(t, fr, art, cv, i, sign) {');
    assert.ok(back.includes('if (!silhouette(x, art, fr, BACK, backFig(i), 31 + i * 17)) { const pl = plainShape(backFig(i)); if (pl) silhouette(x, pl, fr, BACK, backFig(i), 31 + i * 17); }'));
    for (let k = 1; k < 6; k++) assert.ok(E.backFig(k) > E.backFig(k - 1), 'growth is felt: form ' + (k + 1) + ' is bigger than form ' + k);
    assert.ok(/W\.LowiEvoCard = Object\.assign\(\{ open, close, render, cardFor, shot, mist, /.test(card), 'her page uses the same glow');
    const t = E.cardText({ i: 3, n: 4, lv: 15, xp: 33500, left: 100, reached: false }, { owner: 'Nami', sign: 'leo', lang: 'de', total: 6 });
    assert.equal(t.locked, true); assert.equal(t.line1, 'Freigeschaltet ab Level 15');
    assert.ok(!/Celestial|Bloom/.test(JSON.stringify(t)), 'the sealed card never names the form');
});
