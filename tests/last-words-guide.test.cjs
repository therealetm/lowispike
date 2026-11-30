'use strict';
/* 30 Nov 2026, Emmanuel: "in My last words there should be our companion guiding us through that ... with their voice, for someone
   who's 80 years old to understand what to fill in, so they don't have to read ... and even get some ideas, like calmly guide them
   through this. Almost like an angel guiding you through these questions." */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const C = require('../life-tree-core.js');
const JS = read('life-tree.js');

test('the companion has calm words with ideas for every question, plus a hello and a thank you, in three languages', () => {
    assert.deepStrictEqual(C.GUIDE_KEYS, ['intro'].concat(C.QKEYS, ['outro']));
    C.GUIDE_KEYS.forEach(k => { assert.strictEqual(C.GUIDE[k].length, 3, k); C.GUIDE[k].forEach(t => assert.ok(t.length > 40 && t.length < 260, k + ': ' + t.length)); });
    assert.match(C.guideSay('papers', 0), /never write passwords/, 'no passwords in the papers question');
    assert.doesNotMatch(Object.values(C.GUIDE).flat().join(' '), /\{name\}|\p{Extended_Pictographic}/u, 'the clips are the same for every companion');
});

test('every sentence has its recorded clip, named by the hash of its exact words (a changed sentence needs a new recording)', () => {
    C.GUIDE_KEYS.forEach(k => [0, 1, 2].forEach(li => { const f = C.guideClip(k, li); assert.ok(fs.existsSync(path.join(__dirname, '..', f)), f); assert.ok(fs.statSync(path.join(__dirname, '..', f)).size > 4000, f); }));
    const py = read('tools/last-words-voice/build.py');
    for (const v of ['en-US-AvaNeural', 'de-DE-SeraphinaMultilingualNeural', 'es-ES-XimenaNeural']) assert.ok(py.includes(v), 'the tutorial voice ' + v);
    const all = fs.readdirSync(path.join(__dirname, '..', 'last-words-voice')).flatMap(l => fs.readdirSync(path.join(__dirname, '..', 'last-words-voice', l)).map(f => 'last-words-voice/' + l + '/' + f));
    const want = new Set(C.GUIDE_KEYS.flatMap(k => [0, 1, 2].map(li => C.guideClip(k, li))));
    assert.deepStrictEqual(all.filter(f => !want.has(f)), [], 'no old clips left over');
});

test('the guided screen: the companion picture with a halo, the question, Listen again, voice on/off, big choices, own words, Next / Back / Skip; it saves each answer', () => {
    assert.match(JS, /'<button type="button" class="tol-guidecard" data-tol="guide">/);
    assert.match(JS, /if \(a === 'guide'\) \{ guide\(0\); return; \}/);
    assert.match(JS, /'<div class="tol-gangel" aria-label="' \+ esc\(cn\) \+ '"><i class="tol-halo"><\/i>' \+ compArt\(108\)/);
    for (const k of ['again', 'mute', 'prev', 'skip', 'next']) assert.ok(JS.includes('data-sh="' + k + '"'), k);
    assert.match(JS, /await API\.saveWish\(k, C\(\)\.wishBody\(pick, txt\)\)/);
    assert.match(JS, /gAudio\.src = C\(\)\.guideClip\(k, li\(\)\);/);
    assert.match(JS, /if \(sheet\.classList\.contains\('tol-gsh'\)\) gStop\(\);/, 'closing stops the voice');
    assert.match(read('life-tree.css'), /\.tol-gangel\.talk \.tol-halo\{animation:tolBreathe/);
});
