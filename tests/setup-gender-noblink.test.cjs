'use strict';
/* Bug hunt Oct 23 19:03 (onboarding): on the setup step "What do you want most?", every tap on A woman / A man /
   Prefer not to say repainted the step and ran its entrance animation again (r2Swap: opacity 0 -> 1, slide up 14px),
   so the whole screen blinked on each tap (measured on the live build: pane opacity 0.15 at +40 ms). Moving to the
   next step still animates; a gender tap on the same step must not. */
const {test} = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

/* rewritten 30 Dec 2026: the entrance animation itself is gone (Emmanuel, 30 Dec: "remove that weird animation transition from the app
   completely"), so no repaint can blink; the page keeps its scroll place because the page, not the pane, scrolls */
test('gender chip repaint: nothing to blink, the pane has no entrance animation', () => {
    assert.match(html, /const gg = e\.target\.closest\("\[data-r2g\]"\);\s*\n\s*if \(gg && ob\) \{[^\n]*paintOb\(\); return; \}/, 'gender handler found');
    assert.doesNotMatch(html, /\.r2-obpane\{[^}]*animation:/);
    assert.match(html, /if \(!was\) obHead\("goal"\);/, 'the same page drawn again is not a new page: no jump to the top');
});

test('stepping to the next setup step is instant, like every other page', () => {
    const css = fs.readFileSync(path.join(__dirname, '..', 'one-door.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    assert.doesNotMatch(css, /transition:|animation-name|od-slide/);
    assert.deepEqual([...css.matchAll(/@keyframes ([\w-]+)/g)].map(m => m[1]), ['odSpin'], 'only the waiting ring turns');
});
