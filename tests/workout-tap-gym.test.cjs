'use strict';
/* Dec 1 2026 (Emmanuel: "move those bubbles when it comes to the steps. Just move it into our virtual workout room, so that when they
   click on the workout, they get there in the room instantly. Instead of them having to long press. So, remove the long press.") */
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const mb = read('move-bubble.js'), hb = read('home-blooms-v2.js'), css = read('move-bubble.css'), ring = require('../hold-ring.js');

test('one tap on Move opens the gym; no hold, no bloom, no hold ring', () => {
    assert.match(mb, /b\.addEventListener\('click', e => \{[\s\S]{0,160}buzz\(8\); openPage\(\);/);
    assert.doesNotMatch(mb, /onLong:|openBloom\(\);\s*\}\);\s*\}/);
    assert.match(mb, /open: openPage,/, 'whoever asks Move to open gets the gym');
    assert.match(hb, /if \(kind === 'move' && fn\(W\.LowiMoveBubble, 'page'\)\) \{ if \(st\.open\) close\(true\); buzz\(8\); W\.LowiMoveBubble\.page\(\); return true; \}/);
    assert.doesNotMatch(hb, /st\.hold = \{ el, x: e\.clientX/);
    assert.equal(ring.HOLDS.move, undefined);
});

test('Casual / Steady / Epic live in the gym, under the scoreboard, and log through the same pick()', () => {
    const g = mb.slice(mb.indexOf('function guessRow()'), mb.indexOf('function removeToday()'));
    assert.match(g, /querySelector\('\.gy > \.gy-wall'\)/, 'sits right under the gym scoreboard');
    assert.match(g, /pick\(t\.dataset\.wmStep, null\)/, 'same pick() as the Home bloom used: same XP, energy and ledger');
    assert.match(g, /C\.LEVELS\.filter/);
    assert.match(g, /T\('Steps today', 'Schritte heute', 'Pasos hoy'\)/);
    assert.match(g, /T\('Check your step counter, then tap one\.', 'Schau auf deinen Schrittzähler und tipp eins an\.', 'Mira tu contador de pasos y toca uno\.'\)/);
    assert.match(css, /#tab-move \.wm-rack \.wm-rk-row\{display:grid;grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
    assert.match(css, /prefers-reduced-motion:reduce\)\{#tab-move \.wm-rack/);
});
