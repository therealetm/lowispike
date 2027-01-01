'use strict';
/* Oct 16, 2026 (Eman: "it's either cook it or grocery shop it ... the shop it interface is not aligned with our design style.
   Improve it so it's very efficient."): Cook it / Shop it as two equal primary actions, and Shop it (the cart) in black space + blue glass. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const html = read('index.html');
const css = read('cook-shop.css');
const fnSrc = name => { const i = html.indexOf('function ' + name + '('); assert.ok(i >= 0, 'missing ' + name); let d = 0, j = html.indexOf('{', i); for (; j < html.length; j++) { if (html[j] === '{') d++; else if (html[j] === '}' && --d === 0) break; } return html.slice(i, j + 1); };

test('Cook it and Shop it come as one equal pair', () => {
    const i = html.indexOf('const CS_IC = {'), csIc = html.slice(i, html.indexOf('};', i) + 2);
    const ctx = {esc: s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), window: {}};
    vm.runInNewContext(csIc.replace('const CS_IC', 'var CS_IC') + fnSrc('csPair') + ';this.out=[csPair("r_7"),csPair("m_3",{close:true,cook:\'data-p2="cook"\',noCook:false}),csPair("x",{noCook:true})];', ctx);
    const [a, b, c] = ctx.out;
    assert.match(a, /class="cs-btn cs-cook" data-p2="recipe" data-id="r_7">.*Cook it/);
    assert.match(a, /class="cs-btn cs-shop" data-lc="open" data-id="r_7">.*Shop it/);
    assert.ok(b.includes('data-p2="cook"') && b.includes('data-p2close="1"'), 'recipe screen: cook starts cooking, shop closes the recipe and opens the cart');
    assert.ok(!c.includes('Cook it') && c.includes('Shop it'), 'no steps: Shop it alone');
    /* both buttons share one look: equal weight */
    assert.match(css, /\.cs-pair \{ display: grid !important; grid-template-columns: 1fr 1fr;/);
    assert.ok(css.includes('html body .cs-pair .cs-btn {'));
    assert.ok(!/\.cs-(cook|shop)\s*\{/.test(css), 'neither button is styled stronger than the other');
});

test('the pair is on the Cook tab, the shuffle pick and every recipe', () => {
    assert.ok(html.includes('<div class="cs-pair cs-hub" id="csHub"><button type="button" class="cs-btn cs-cook" data-lc="hubcook">'), 'Cook tab hub');
    assert.ok(html.includes('LowiCS.pair(f.id, {cls:"r5-btns"'), 'shuffle pick');
    assert.ok(html.includes('LowiCS.pair(r.id, {cls:"cb-pair", cook:\'data-p2="cook"\', cookId:"p2Start", shopId:"p2Shop", close:true'), 'recipe screen');
    /* hub: Cook opens the picked or planned recipe, Shop opens the cart with the pick */
    assert.ok(html.includes('case "hubshop":') && html.includes('case "hubcook":'));
    /* Shop it works for swaps/meals on the recipe screen too */
    assert.ok(html.includes('LowiP2.rec && /^(m_|t_)/.test(String(id)) ? LowiP2.rec(id) : null'));
});

/* 1 Jan 2027, rewritten (the owner: "everything in the bento box style ... too many clicks") */
test('Shop it: its own Back on the page, never over an action', () => {
    const r = fnSrc('lcRender0'), B = fs.readFileSync(path.join(__dirname, '..', 'cook-bento.css'), 'utf8');
    assert.ok(r.includes('<button type="button" class="cs-x" data-lc="close" aria-label="\' + (window.LowiLang ? LowiLang.t("Close") : "Close") + \'">'), 'own close, labelled in the user\'s language');
    assert.ok(r.indexOf('cs-x') < r.indexOf('lc-body'), 'close sits above the body');
    /* 30 Dec 2026 (owner: "going from room to room ... takes too long, like 1 second"): the rule reads a mark on <html> (page-flags.js) instead of asking the whole page */
    assert.match(fs.readFileSync(path.join(__dirname, '..', 'page-flags.js'), 'utf8'), /flag\('on-list', has\(id\('lsCart'\), 'open'\)\)/);
    assert.ok(css.includes('html.on-list:not(#_) #whX { display: none !important; }'), 'the Today X never floats over Shop it');
    assert.match(B, /#lsCart \.cs-x\{[^}]*width:46px;height:46px/); assert.match(B, /#lsCart \.lc-body\{[^}]*\+ 66px\)/, 'the list starts under Back'); assert.match(B, /#lsCart::before\{/, 'rows fade out under Back');
    assert.match(html, /#lsCart\{position:fixed;inset:0;z-index:249;/, 'a whole page over the bar, the tabs and the gift');
});

/* 1 Jan 2027, rewritten (the owner: "everything in the bento box style ... too many clicks"): one page with one list. Gone: the drawn cart you dragged things into, the second list, "Order online", the separate Switch line */
test('Shop it: one list in boxes, no gold; the cheapest shop says so; nothing is dragged', () => {
    const r = fnSrc('lcRender0');
    for (const k of ['data-lc="store"', 'data-lc="meal"', 'data-lc="addmeal"', 'id="lcShelf"', 'data-lc="copy"', 'data-lc="tick"', 'data-lc="shopdone"', 'data-lc="tile"', 'cb-cheap', 'class="cb-tools"', 'class="bx cb-box"'])
        assert.ok(r.includes(k), 'has ' + k);
    for (const k of ['lcBindDrag', 'lc-handle', 'lc-wheels', 'lc-ghost', 'data-lc="order"', 'data-lc="shop"']) assert.ok(!html.includes(k), 'gone: ' + k);
    assert.equal((r.match(/bx-high/g) || []).length, 1, 'one bright box');
    assert.ok(!/(202, ?161, ?90|#e7c48a|#caa15a|gold)/i.test(css.replace(/no gold/gi, '')), 'no gold or beige in Shop it');
    assert.ok(css.includes('html body .k9-eic { background: var(--wh-glass-bg'), 'search tile is blue glass');
});

/* 1 Jan 2027, rewritten (the owner: "everything in the bento box style ... too many clicks") */
test('in the store: the same list is ticked off, and Done counts them as bought', () => {
    const r = fnSrc('lcRender0');
    assert.ok(r.includes('data-lc="tick"') && r.includes('aria-pressed="\' + on + \'"') && r.includes('(nGot ?'), 'Done comes with the first tick');
    assert.ok(html.includes('Object.keys(g).forEach(k => { S.td.got[k] = 1; }); lcState().got = {}; save();'));
    /* first open picks the cheapest store when you never chose one */
    assert.ok(html.includes('if (!opts.store && !lcState().picked) {'));
});

test('cook-shop.css loads last and is cached offline', () => {
    assert.match(html, /<link rel="stylesheet" id="cshCss" href="cook-shop\.css\?v=\d{8}-\d{6}">\n(<link rel="stylesheet" id="symCss" href="sym-home\.css\?v=\d{8}-\d{6}">\n<script src="sym-home\.js\?v=\d{8}-\d{6}"><\/script>\n)?(<link rel="stylesheet" id="secCss" href="section-nav\.css\?v=\d{8}-\d{6}">\n<script src="section-nav\.js\?v=\d{8}-\d{6}"><\/script>\n)?(<link rel="stylesheet" href="circle-games\.css\?v=\d{8}-\d{6}">\n<script src="circle-games\.js\?v=\d{8}-\d{6}"><\/script>\n)?(<link rel="stylesheet" href="sheet-page\.css\?v=\d{8}-\d{6}">\n)?(<link rel="stylesheet" href="sheet-style\.css\?v=\d{8}-\d{6}">\n)?(<link rel="stylesheet" href="bottom-close\.css\?v=\d{8}-\d{6}">\n<script src="bottom-close\.js\?v=\d{8}-\d{6}"><\/script>\n)?<\/body>/);  /* Oct 21: section-nav (X + swipe back, replaces the menu bar) loads after them; Nov 5: sheet-style.css (shared pop-up shell) just before bottom-close; 9 Dec 2026: sheet-page.css (every sheet is a page) just before sheet-style */
    assert.ok(read('sw.js').includes('"cook-shop.css"'));
});
