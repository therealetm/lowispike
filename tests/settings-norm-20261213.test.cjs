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

test('Settings: switches and language chips in the accent, chips 32 / 16', () => {
  assert.match(css, /\.cme-swrow\[aria-checked="true"\] \.cme-sw\{background:var\(--nm-accent\)!important\}/);
  assert.match(css, /\.cme-langs button\{height:var\(--nm-chip-h\)!important;[^}]*border-radius:var\(--nm-chip-r\)!important/);
});

test('the pages Settings opens: same teal (also in true black), norm action button', () => {
  assert.match(css, /html:root:root:root:root\.rd-p1:not\(\[data-tb-keep\]\) body \.r2-ov\.r2-page\.cme-sub\.cme-sub\{--ld-bg:#0B2A3A;background:linear-gradient/);
  assert.match(css, /\.r2-page\.cme-sub\.cme-sub \.cs-submit\{min-height:var\(--nm-act-h\)!important;border-radius:var\(--nm-act-r\)!important/);
});
