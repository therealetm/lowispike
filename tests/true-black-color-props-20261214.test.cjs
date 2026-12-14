'use strict';
/* 14 Dec 2026 (found profiling the app's opening, not reported by a user): the Dark look (true-black.js) walks every style rule once
   and rewrote blue-dark colours by reading every longhand of every rule. Now only properties whose name can hold a colour are read
   (each name tested once). Browser check at 390x844 with Dark on, Home / widget room / Community: every rewritten rule's text is the
   same as before (the same multiset of 19786 rules); getPropertyValue calls during the opening 211440 -> 108550. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const TB = read('true-black.js');

test('true-black: fixStyle skips properties that cannot hold a colour, before reading them', () => {
  const m = TB.match(/const COLOR_PROP = (\/[^\n]*\/), propOk = new Map\(\);/); assert.ok(m, 'the name test exists');
  const re = eval(m[1]);
  /* every longhand that can carry a colour in CSS is read */
  for (const p of ['color', 'background-color', 'background-image', 'border-top-color', 'border-image-source', 'box-shadow', 'text-shadow', 'outline-color',
    'fill', 'stroke', 'stop-color', 'flood-color', 'lighting-color', 'filter', 'backdrop-filter', 'text-decoration-color', 'column-rule-color', 'caret-color',
    'accent-color', 'scrollbar-color', '-webkit-text-fill-color', '-webkit-text-stroke-color', '-webkit-tap-highlight-color', 'mask-image', '-webkit-mask-image',
    'list-style-image', 'text-emphasis-color', '--rd-glass', '--x']) assert.ok(re.test(p), p);
  /* and the common ones that never do are skipped */
  for (const p of ['width', 'height', 'margin-top', 'padding-left', 'display', 'position', 'z-index', 'font-size', 'line-height', 'opacity', 'transform', 'gap', 'flex-grow', 'top', 'transition-duration'])
    assert.ok(!re.test(p), p);
  const f = TB.match(/function fixStyle\(st\) \{[\s\S]*?\n    \}\n/)[0];
  assert.ok(f.indexOf('if (!mayColor(prop)) continue;') > 0 && f.indexOf('if (!mayColor(prop)) continue;') < f.indexOf('st.getPropertyValue(prop)'), 'the name is checked before the value is read');
});

test('true-black.js loads fresh after the change', () => {
  assert.match(read('index.html'), /<script src="true-black\.js\?v=20261214-1"><\/script>/);
});
