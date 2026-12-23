'use strict';
/* 13 Dec 2026 (Emmanuel: "the settings still looks old. It doesn't look like in the design, like the widgets"): Settings and the pages it
   opens wear the drawing's teal: glass cards radius 20, rows 56 high, 16 at the sides, accent section names, switches and chips. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const css = fs.readFileSync(path.join(__dirname, '..', 'norm.css'), 'utf8');

test('Settings: deep teal page, glass cards radius 20, rows 56 / 16, accent headings', () => {
  assert.match(css, /#cmePage#cmePage\{background:linear-gradient\(180deg,#071722 0%,#0B2A3A 55%,#08202c 100%\)!important/);
  assert.match(css, /#cmePage#cmePage \.cme-list\{border-radius:var\(--nm-card-r\)!important;background:var\(--nm-glass\)!important/);
  assert.match(css, /#cmePage#cmePage \.cme-row\{min-height:56px!important;padding:var\(--nm-s\) var\(--nm-l\)!important/);
  assert.match(css, /#cmePage#cmePage \.cme-sec>h3\{[^}]*color:var\(--nm-accent\)!important/);
});

// changed 24 Dec 2026 (frame, the owner: "the settings buttons and all that weird buttons ... An 80-year-old person would know how to use
// it"): the three languages are full 48 px buttons with their names written out (they were 32 px chips saying EN, DE, ES), and the
// section names are sentence case 17 px (they were 13 px capitals).
test('Settings: switches in the accent, the languages on 48 / 24 buttons, section names in sentence case', () => {
  assert.match(css, /\.cme-swrow\[aria-checked="true"\] \.cme-sw\{background:var\(--nm-accent\)!important\}/);
  assert.match(css, /\.cme-langs button\{height:48px!important;[^}]*border-radius:24px!important/);
  assert.match(css, /#cmePage#cmePage \.cme-sec>h3\{[^}]*font:700 17px\/22px[^}]*text-transform:none\}/);
});

test('the pages Settings opens: same teal (also in true black), norm action button', () => {
  assert.match(css, /html:root:root:root:root\.rd-p1:not\(\[data-tb-keep\]\) body \.r2-ov\.r2-page\.cme-sub\.cme-sub\{--ld-bg:#0B2A3A;background:linear-gradient/);
  assert.match(css, /\.r2-page\.cme-sub\.cme-sub \.cs-submit\{min-height:var\(--nm-act-h\)!important;border-radius:var\(--nm-act-r\)!important/);
});
