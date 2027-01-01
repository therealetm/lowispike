'use strict';
/* Oct 24, 2026 button sweep (19:20): in German and Spanish, screen readers still heard English "Close" / "Back" on the
   X and back buttons of several sheets although the sheet itself was translated: the generic r2 sheet X (every r2 sheet),
   the r2 header back, the audiobook sheet, the personality sheets (X + back), the sign-in / keep-your-account sheet,
   the recipe cook-mode Back (p2-ckb) and the n1 sheet. Each label now goes through LowiLang.t. Fails on the old code. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

test('no X or back button in index.html keeps an English-only aria-label', () => {
  const left = html.split('\n').map((l, i) => [i + 1, l]).filter(([, l]) => /aria-label="(Close|Back)"/.test(l)).map(([n]) => n);
  assert.deepEqual(left, [], 'English-only Close/Back labels on lines ' + left.join(', '));
});

test('the sheets that had them now build the label in the user\'s language', () => {
  const via = s => 'aria-label="\' + (window.LowiLang ? LowiLang.t("' + s + '") : "' + s + '") + \'"';
  /* changed 20 Dec 2026 (one-door): the account form page with its Back (r2-back, data-r2a="home") is removed; the one sign-up sheet
     that replaces it builds Back and Close in the user's language itself */
  { const od = require('fs').readFileSync(require('path').join(__dirname, '..', 'one-door.js'), 'utf8');
    assert.ok(od.includes("class=\"od-bk\" data-no-bx data-od=\"back\" aria-label=\"' + esc(t('back', null, l)) + '\""), 'the sheet\'s Back');
    /* changed 30 Dec 2026: a page with one Back and no X beside it (one step back; off the first step it closes) */
    assert.ok(!od.includes('data-od="close"'), 'no second way out beside Back');
    assert.ok(od.includes("back: ['Back', 'Zurück', 'Atrás']")); }
  for (const pre of ['<button class="r2-x" data-r2="close" ', '<button class="r5-sback" data-r5="pback" ']) { /* 1 Jan 2027, night: cook-slides.js has no Back of its own, its X is T.close in three languages */
    const w = /back|prev/.test(pre) ? 'Back' : 'Close';
    assert.ok(html.includes(pre + via(w)), 'not via LowiLang: ' + pre);
  }
  const xs = html.split('<button class="xbtn" data-act="close-sheet" ' + via('Close')).length - 1;
  assert.ok(xs >= 6, 'sheet X buttons via LowiLang: ' + xs);
});

test('Close and Back have German and Spanish rows', () => {
  assert.ok(html.includes('["Close", "Schließen", "Cerrar"]'));
  assert.ok(html.includes('["Back", "Zurück", "Atrás"]'));
});
