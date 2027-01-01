/* 9 Dec 2026 (Emmanuel: "I actually don't want any pop-ups anymore. I want everything to be like an interface ... No slide ups or
   pop-ups or wardrobes ... the back buttons don't work"): every LowiR2.sheet and the classic #sheet open as a full page in the dark
   glass page shell, Back top left, and Back / Escape / the phone's Back walk back one page. The stack itself is run on a tiny DOM in
   tests/sheet-replace.test.cjs (page tests at the end); this file pins the pieces in the other files. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const html = read('index.html'), au = read('apple-ui.js'), css = read('sheet-page.css'), sw = read('sw.js');
const shell = html.slice(html.indexOf('/* ---------- overlay sheets'), html.indexOf('/* ---------- theme:'));

test('R2.sheet makes a page: r2-page class, no grab handle, the X is Back (EN/DE/ES), no backdrop close', () => {
  assert.match(shell, /if \(R2\.pageMode === undefined\) R2\.pageMode = true;/);
  assert.match(shell, /ov\.className = "r2-ov" \+ \(page \? " r2-page" : ""\)/);
  assert.match(shell, /\(opts\.full \|\| page \? "" : '<div class="r2-grab"><\/div>'\)/);
  assert.match(shell, /'<button class="r2-x r2-pgback" data-r2="close" aria-label="' \+ R2\.backLabel\(\) \+ '">' \+ R2\.ico\.back/);
  assert.match(shell, /lg === "de" \? "Zur\\u00fcck" : lg === "es" \? "Atr\\u00e1s" : "Back"/);
  assert.match(shell, /if \(!opts\.noClose && !page\) ov\.querySelector\("\.r2-scrim"\)/);
});

test('Back steps back one page and the page under it comes back at the same scroll position', () => {
  assert.match(shell, /R2\.pageBack = function\(ov\)\{[^\n]*R2\.back\(ov\); else R2\.close\(ov\); \};/);
  assert.match(shell, /x\.scrollY = sc \? sc\.scrollTop : 0;/);
  assert.match(shell, /if \(sc && x\.scrollY\) sc\.scrollTop = x\.scrollY;/);
  assert.match(shell, /if \(item\.full \|\| item\.page \|\| item\.noBack/, 'no second back row on a page');
  assert.match(html, /if \(ov && ov\.classList\.contains\("r2-page"\)\) R2\.pageBack\(ov\); else R2\.close\(ov\);/, 'the X (data-r2="close") is Back on a page');
  assert.match(shell, /R2\.xBottom = function\(ov\)\{ try \{ if \(ov && ov\.classList\.contains\("r2-page"\)\) return;/);
});

test('apple-ui: a page has no slide, spring or drag; Escape (and the phone Back, which sends Escape) steps back one page', () => {
  assert.match(au, /if\(ov\.classList\.contains\('r2-page'\)\)\{/);
  assert.match(au, /if\(e\.key==='Escape'\)\{e\.preventDefault\(\);e\.stopPropagation\(\);R2\.pageBack\(ov\);return;\}/);
  assert.match(au, /if\(e\.key==='Escape'\)\{if\(pages\.has\(top\)\)R2\.pageBack\(top\);else R2\.close\(top\);\}/);
  assert.match(au, /if\(pages\.has\(ov\)\)\{[\s\S]{0,400}?reduced\(\)\?0:140\);return true;\}/, 'a page leaves in a blink, at once with reduced motion');
  const pageBlock = au.slice(au.indexOf("if(ov.classList.contains('r2-page')){"), au.indexOf('pages.set(ov,trigger);'));
  assert.doesNotMatch(pageBlock, /settle\(|pointerdown|LowiBloom/);
});

test('the swipe-down-to-close module and Home\'s bottom X leave pages alone', () => {
  assert.match(html, /if \(ov\.classList\.contains\("full"\) \|\| ov\.classList\.contains\("r2-page"\)\) return;/);
  assert.doesNotMatch(html, /sh = t\.closest\("#sheetwrap\.open > #sheet"\); if \(sh\) return \{sh, kind:"sheet"/, 'the classic sheet does not swipe away');
  assert.match(read('world-home.js'), /!t\.classList\.contains\('full'\) && !t\.classList\.contains\('r2-page'\) && t\.querySelector\('\.r2-x'\)/);
});

test('sheet-page.css: full screen, dark glass, no scrim, no grab, no slide; Back top left; reduced motion', () => {
  assert.match(css, /\.r2-ov\.r2-page > \.r2-scrim,\s*html:root:root:root:root body \.r2-ov\.r2-page \.r2-grab,\s*html:root:root:root:root body \.r2-ov\.r2-page \.r2-pback-row \{ display: none !important; \}/);
  const sh = css.match(/\.r2-ov\.r2-page \.r2-sh\.r2-sh \{([\s\S]*?)\}/)[1];
  for (const w of ['width: 100% !important', 'height: 100% !important', 'border-radius: 0 !important', 'transform: none !important', 'animation: none !important', 'overflow-y: auto !important'])
    assert.ok(sh.includes(w), w);
  const back = css.match(/\.r2-x\.r2-pgback \{([\s\S]*?)\}/)[1];
  assert.ok(back.includes('top: calc(env(safe-area-inset-top, 0px) + 10px) !important') && back.includes('left: calc(env(safe-area-inset-left, 0px) + 14px) !important'));
  assert.match(css, /\.r2-ov\.r2-page\.off \{ opacity: 0 !important; transition: opacity \.12s ease !important; \}/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{ html:root:root:root:root body \.r2-ov\.r2-page\.off \{ transition: none !important; \} \}/);
  assert.match(css, /#sheetwrap\.open \{ position: fixed;/, 'the classic sheet is a page too');
  assert.match(css, /#sheetwrap #sheet \.grab \{ display: none !important; \}/);
  for (const s of ['.pd-ov .pd-card', '.wa-panel.wa-sheet.wa-sheet', '.rm-ob > .rm-ob-card-wrap']) assert.ok(css.includes(s), s);
});

test('sheet-page.css is linked once just before sheet-style.css and precached', () => {
  assert.match(html, /<link rel="stylesheet" href="sheet-page\.css\?v=\d{8}-\d{6}">\n<link rel="stylesheet" href="sheet-style\.css\?v=/);
  assert.strictEqual((html.match(/href="sheet-page\.css/g) || []).length, 1);
  assert.match(sw, /^STATIC\.push\("sheet-page\.css"\);/m);
});

test('Misty\'s line never sits on a page\'s title: while a page is up it is at the bottom centre (LS-NO-POPUPS-2: top band, right of Back)', () => {
  const p = read('praise.js');
  /* 9 Dec 2026 (LS-NO-POPUPS-2): at 320 px the bottom centre covered a page's last row; it now sits in the page's top band (lp-page),
     full-screen pages with their own top controls keep the bottom centre */
  assert.match(p, /if \(D\.querySelector\('body > \.r2-ov\.r2-page\.on:not\(\.off\):not\(\.r2-parked\):not\(\.full\), #sheetwrap\.open, [^']*\.cb-box'\)\) \{[^\n]*\n\s*el\.classList\.add\('lp-page'\); return;/);
  assert.match(p, /if \(D\.querySelector\('body > \.r2-ov\.r2-page\.on:not\(\.off\):not\(\.r2-parked\)'\)\) \{/);
  assert.match(p, /el\.style\.top = Math\.round\(W\.innerHeight - sb - h - 18\) \+ 'px';/);
});
