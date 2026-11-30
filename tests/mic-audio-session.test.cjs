/* 1 Dec 2026, Emmanuel: "The microphone is still not working, not even on a different device ... not working on any phone, nobody's
   phone. Fix it." The cause: the app's sound unlock sets navigator.audioSession.type = 'ambient' (app sounds mix with the user's music),
   and while it is 'ambient' iPhone WebKit refuses every microphone request at once, without asking (InvalidStateError on his screen).
   Studio opens in the same tab and kept it; the Last words voice note and the review voice note never left it. Every microphone in the
   app leaves 'ambient' first: the app's own through LowiMicSession.begin() (mic-session.js), Studio through its own gum(). */
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

test('every app file that asks for the microphone leaves the ambient audio session first (LowiMicSession.begin)', () => {
    const files = fs.readdirSync(ROOT).filter(f => /\.(js|html)$/.test(f) && f !== 'mic-session.js');
    const askers = files.filter(f => /getUserMedia\(\s*\{\s*audio\s*:\s*(?!\s|false)/.test(rd(f)));
    assert.ok(askers.length >= 3, 'found the microphone users: ' + askers.join(', '));
    for (const f of askers) assert.match(rd(f), /LowiMicSession\.begin\(\)|micHold\(\)|const MS = window\.LowiMicSession; if \(MS\) MS\.begin\(\)/, f + ' asks for the microphone without leaving the ambient session');
});

test('Last words voice note and review voice note: begin() in the tap before asking, end() once when the microphone is released', () => {
    const LT = rd('life-tree.js');
    assert.match(LT, /if \(!R\.sess && W\.LowiMicSession\) \{ W\.LowiMicSession\.begin\(\); R\.sess = true; \}\n\s+try \{ R\.stream = await navigator\.mediaDevices\.getUserMedia\(/);
    assert.match(LT, /const sessEnd = \(\) => \{ if \(R\.sess\) \{ R\.sess = false;/);
    assert.match(LT, /R\.stream = null; sessEnd\(\);/);
    const RA = rd('review-ask.js');
    assert.match(RA, /const MS = window\.LowiMicSession; if \(MS\) MS\.begin\(\);[^\n]*\n\s+let s; try \{ s = await navigator\.mediaDevices\.getUserMedia\(\{ audio: true \}\); \} catch \(e\) \{ sessEnd\(\);/);
    assert.match(RA, /rec\.onstop = \(\) => \{ s\.getTracks\(\)\.forEach\(x => x\.stop\(\)\); sessEnd\(\);/);
});

test('Studio: the audio session goes back to auto when it loads and before every microphone request; play-and-record if still refused', () => {
    const SP = rd('studio/spoken.js');
    assert.match(SP, /function micSess\(ty\) \{ try \{ var as = navigator\.audioSession; if \(as\) as\.type = ty \|\| 'auto'; \} catch \(e\) \{ \} \}\n\s+micSess\('auto'\);/, 'written at load, always (no "already auto" shortcut)');
    assert.match(SP, /var md = navigator\.mediaDevices; if \(c && c\.audio\) micSess\('auto'\);/);
    assert.match(SP, /if \(!c \|\| !c\.audio \|\| !e \|\| e\.name !== 'InvalidStateError' \|\| !navigator\.audioSession\) throw e;\n\s+micSess\('play-and-record'\); return md\.getUserMedia\(c\);/);
    assert.equal((SP.match(/navigator\.mediaDevices\.getUserMedia\(/g) || []).length, 0, 'no microphone request goes around gum()');
    assert.match(SP, /var GU = gum;/);
    assert.match(SP, /gum\(\{audio: true\}\)\.then\(/, 'the microphone button too');
});
