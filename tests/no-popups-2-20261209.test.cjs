/* 9 Dec 2026, LS-NO-POPUPS-2 (Emmanuel: "I actually don't want any pop-ups anymore. I want everything to be like an interface ...
   No slide ups or pop-ups ... the back buttons don't work"): the overlays drawn by their own modules are pages too, in the same dark
   glass page shell as LowiR2.sheet (sheet-page.css), Back top left, and Back / Escape / the phone's Back step back one page.
   The stack behaviour is run on a tiny DOM in tests/sheet-replace.test.cjs; this file pins the pieces in each module. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const html = read('index.html'), css = read('sheet-page.css');

test('the module overlays get the page look: full screen, no backdrop, no blur, no rounded card, one column of 520 px', () => {
  assert.match(css, /html:root:root:root body :is\(\.cf-ov, \.stp-ov, \.hs-ov, \.fe-ov, \.gv-ov\) \{ align-items: stretch !important;[^}]*-webkit-backdrop-filter: none !important;[^}]*background: var\(--ld-bg, #040a18\)/);
  assert.match(css, /:is\(\.cf-ov > \.cf-panel, \.stp-ov > \.stp-card, \.hs-ov > \.hs-panel, \.fe-ov > \.fe-card, \.gv-ov > \.gv-card\) \{[^}]*height: 100% !important;[^}]*border-radius: 0 !important;[^}]*transform: none !important;/);
  assert.match(css, /> \* \{ width: 100%; max-width: 520px; margin-left: auto; margin-right: auto;/);
  assert.match(css, /\.cf-ov > \.cf-panel::before \{ display: none !important; \}/, 'no grab handle');
  assert.match(css, /:is\(\.cf-ov, \.stp-ov, \.hs-ov, \.fe-ov, \.gv-ov\) \.r2-pback-row \{ display: none !important; \}/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{ html:root:root:root body :is\(\.cf-ov, \.stp-ov, \.hs-ov, \.fe-ov, \.gv-ov\) \{ transition: none !important; \} \}/);
});

test('their own close steps back one page (foreignSweep "back" for a page), and they are marked as pages', () => {
  const a = html.indexOf('const FOREIGN = ['), list = html.slice(a, html.indexOf('];', a));
  for (const sel of ['.cf-ov', '.gv-ov', '.fe-ov', '.hs-ov', '.stp-ov.gb-inframe', '.stp-ov', '.gh-ov']) {
    assert.match(list, new RegExp('\\{sel: "' + sel.replace(/\./g, '\\.') + '"[^}]*page: true'), sel + ' is a page');
  }
  /* changed 24 Dec 2026: a comment line sits between the two (o.back: the weigh-in sheet opened from the profile steps back one page) */
  assert.match(html, /const page = !!o\.page && R2\.pageMode !== false;\n[^\n]*\n  const item = \{ov: el, foreign: true, full: !!o\.full, page,/);
  assert.match(html, /backing: !!o\.back,/);
  assert.match(html, /R2\.close\(it\.ov, it\.backing \|\| it\.page \? "back" : undefined\)/);
});

test('every close is a Back (EN/DE/ES) where a module draws its own', () => {
  assert.match(read('companion.js'), /class="cf-x cf-x-back" data-cf="close" aria-label="' \+ esc\(L\('Back', 'Zurück', 'Atrás'\)\)/);
  assert.match(read('grocery-hunt.js'), /data-gh="close" aria-label="' \+ esc\(T\('Back', 'Zurück', 'Atrás'\)\) \+ '">' \+ IC\.back/);
  assert.match(read('gift-basket.js'), /data-gb="close" aria-label="' \+ esc\(T\('Back', 'Zurück', 'Atrás'\)\)/);
  assert.match(read('store-picks.js'), /data-stp="close" aria-label="' \+ esc\(T\('Back', 'Zurück', 'Atrás'\)\)/);
  const hs = read('herb-shop.js');
  assert.strictEqual((hs.match(/class="hs-x hs-back" data-shop="close" aria-label="'\+esc\(L\('Back','Zurück','Atrás'\)\)\+'">‹<\/button>/g) || []).length, 2);
  const gv = read('gap-view.js');
  assert.match(gv, /close: 'Close', back: 'Back'/); assert.match(gv, /close: 'Schließen', back: 'Zurück'/); assert.match(gv, /close: 'Cerrar', back: 'Atrás'/);
  assert.match(gv, /class="gv-x" data-gv="close" aria-label="' \+ esc\(s\('back'\)\)/);
  assert.match(gv, /if \(!isDoor\(\) && (!page && )?!pageLook\(\)\) dragDown\(el\);/, 'no drag down on a page'); /* 9 Dec 2026: + the fasting page's phases page */
  const fe = read('fast-edit.js');
  assert.match(fe, /\(inline \? '' : '<button type="button" class="fe-back" data-fse="cancel" aria-label="' \+ esc\(w\('back'\)\) \+ '">\\u2039<\/button>'\)/);
  assert.match(fe, /back: 'Zur\\u00fcck'/); assert.match(fe, /back: 'Atr\\u00e1s'/);
});

test('the companion card: no pull-down to close any more (a page); the left-edge swipe stays a Back', () => {
  const js = read('companion.js');
  assert.match(js, /const pull = false, edge = x - r\.left <= EDGE;/);
});

test('"Same item at other stores" (rsSheet) is a page: Escape and the phone\'s Back close it first, its X is Back, no swipe down', () => {
  assert.match(css, /html:root:root:root body #rsSheet \.rs-bg \{ display: none !important; \}/);
  assert.match(css, /html:root:root:root body #rsSheet \.rs-sh \{ top: 0 !important; bottom: 0 !important;[^}]*border-radius: 0 !important;[^}]*visibility: hidden;/);
  assert.match(html, /const rs = isOpen\("rsSheet"\), sh = isOpen\("lcShop"\), c = isOpen\("lsCart"\); if \(rs\) w = "rs";/);
  assert.match(html, /if \(w === "rs"\) rsClose\(\); else if \(w === "shop"\) lcShopClose\(\); else closeCart\(\);/);
  assert.match(html, /class="td-x big rs-back" data-lc="rs-close" aria-label="' \+ \(window\.LowiR2 && LowiR2\.backLabel \? LowiR2\.backLabel\(\) : "Back"\)/);
  assert.doesNotMatch(html, /sh = t\.closest\("#rsSheet\.open > \.rs-sh"\)/);
});

test('the kitchen: every sheet is a page, and Escape / the phone\'s Back step back one page (sheet, scene, out)', () => {
  const kc = read('fridge-kitchen.css'), kj = read('fridge-kitchen.js');
  assert.match(kc, /\.kg-sheet\.kg-sheet \{\n  top: 0; bottom: 0; max-height: none; border-radius: 0;/);
  assert.doesNotMatch(kc, /\.kg-sheet:is\(\.kg-s-spend/, 'not only Spending, List and Receipt: an item, products, a product and the plate too');
  assert.match(kj, /function stepBack\(\) \{/);
  assert.match(kj, /const sh = ov\.querySelector\('\.kg-sheet:not\(\[hidden\]\)'\);/);
  assert.match(kj, /const hb = ov\.querySelector\('\.kg-hud \.kg-x'\); if \(hb\) \{ hb\.click\(\); return; \}/);
  assert.match(kj, /if \(top && !ov\.contains\(top\) && top !== ov\) return;/, 'a layer over the kitchen closes on its own first');
  assert.match(kj, /if \(ov\) ov\.setAttribute\('data-back-step', String\(\+\+backN\)\);/, 'back-swipe.js sees that the back did something');
  // changed 24 Dec 2026 (the rooms redesign, Emmanuel: "An 80-year-old person would know how to use it, and an 8-year-old"): the same one Back, drawn as a line icon (IC.back)
  // instead of the ‹ character
  assert.match(kj, /class="kg-x" data-kg="close" aria-label="' \+ esc\(t\('back'\)\) \+ '">' \+ IC\.back \+ '<\/button>/);
});

test('"Your clip" (jelly-film.js) is a page with Back top left; its own Escape closes it (its keys never reach the document)', () => {
  const j = read('jelly-film.js');
  assert.match(j, /x: 'Back',/); assert.match(j, /x: 'Zurück',/); assert.match(j, /x: 'Atrás',/);
  assert.match(j, /el\.addEventListener\('keydown', e => \{ if \(e\.key === 'Escape'\) \{ e\.preventDefault\(\); closeSheet\(\); \} \}\);/);
  assert.match(j, /#jfSheet \.jf-x\{position:absolute;left:14px;/);
  assert.doesNotMatch(j, /backdrop-filter:blur\(18px\)/);
});

test('My day (meal-day.js): the phone\'s Back finds the page (aria-modal) and Escape closes it from anywhere', () => {
  const m = read('meal-day.js');
  assert.match(m, /el\.setAttribute\('aria-modal', 'true'\);/);
  assert.match(m, /if \(!el \|\| e\.key !== 'Escape' \|\| e\.defaultPrevented\) return;/);
});

test('the Studio\'s last bottom sheets are pages: copy fallback, Swipe file library, members sheet (Back top left, Escape)', () => {
  /* changed 10 Dec 2026 (owner message 13: one Studio screen, DECISIONS.md "10 Dec 2026: the Studio is one screen"): every Studio page shares
     one shell (.st-page: black, full screen, the title on top) and one Back: the round #back top left, the phone's Back and Escape all
     go through studio/pages.js, one step each; the Swipe file library left with the old video machine views */
  const s = read('studio/index.html'), vm = read('studio/video-machine.js'), mb = read('studio/member.js'), pg = read('studio/pages.js'), st = read('studio/st.css');
  assert.match(st, /\.st-page\{position:fixed;inset:0;z-index:40;overflow-y:auto;overscroll-behavior:contain;[^}]*background:var\(--gr,#000\);/);
  assert.match(s, /<section class="fb st-page" id="fb" role="region" data-ld-door="studio"><header class="st-pg-h">/);
  assert.match(mb, /s\.className = 'ml-admin st-page'; s\.setAttribute\('data-ld-door', 'studio'\); s\.setAttribute\('role', 'region'\);/);
  assert.match(mb, /<header class="st-pg-h"><span class="st-pg-sp" aria-hidden="true"><\/span><h1 class="ld-head-title st-pg-t">' \+ esc\(t\('members'\)\)/);
  assert.match(pg, /var BACK = \{en: 'Back', de: 'Zurück', es: 'Atrás'\}\[L\];/);
  assert.match(pg, /D\.addEventListener\('keydown', function \(e\) \{ if \(e\.key !== 'Escape' \|\| !count\(\)\) return;[^\n]*back\(\); \}, true\);/);
  assert.match(pg, /#fb\.on, #mlock:not\(\[hidden\]\), \.ml-admin,/);
  assert.doesNotMatch(vm, /libClose|vm-lib|data-vm="libx"/);
  assert.doesNotMatch(st, /\.fb \.in\{|align-items:flex-end;justify-content:center;background:rgba\(0,0,0,\.5\)/, 'no bottom sheet left in the CSS');
});

test('Misty\'s line on a page sits in the top band right of Back, not over the last row (320 px)', () => {
  const p = read('praise.js');
  assert.match(p, /el\.classList\.add\('lp-page'\); return;/);
  assert.match(p, /body > :is\(\.cf-ov, \.hs-ov, \.stp-ov\.in, \.fe-ov\.in\), #rsSheet\.open/);
  assert.match(css, /html:root:root:root body \.lp-praise\.lp-page \{ top: calc\(env\(safe-area-inset-top, 0px\) \+ 10px\) !important; left: calc\(env\(safe-area-inset-left, 0px\) \+ 70px\) !important;/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{ html:root:root:root body \.lp-praise\.lp-page \{ transform: none !important; \} \}/);
});

test('the Gap page Start button keeps its sheen inside the button (no streak across the page)', () => {
  assert.match(css, /html:root:root:root body \.gv-ov \.gv-ctl \.fst-go \{ position: relative; overflow: hidden; \}/);
});
