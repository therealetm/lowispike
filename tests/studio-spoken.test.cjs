'use strict';
/* 30 Nov 2026, Emmanuel (Davi's talking videos): "we have B-rolls, we have inspos, and then next to it you can put spoken ... we
   immediately see text on screen ... with the thumbnail that the user already uploaded ... I click on it ... our own camera opens, which
   the text doesn't disappear ... a microphone button ... reads the text on screen to me ... press on it and it records, and when I
   remove my thumb it stops ... or I can just long press ... save ... with the text on screen on it ... see the transcript ... auto cut
   pauses or auto cut filler words ... cut it to ... a 61-second video ... swipe to the next one ... posting in 20 links". */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const SP = read('studio/spoken.js'), ACC = read('studio/accounts.js'), AI = read('supabase/functions/studio-ai/index.ts'), IDX = read('studio/index.html');

test('Spoken sits next to Inspo and B-rolls and shows the texts over the person\'s own photo', () => {
    /* changed 30 Nov 2026: the Studio profile looks like Instagram / TikTok (highlights row, create sheet, icon tabs) */ 
    assert.match(ACC, /\[\['broll', t\('brolls'\)\], \['inspo', t\('inspo'\)\]\]\.concat\(window\.StudioSpoken \? \[\['spoken', t\('spoken'\)\]\] : \[\]\)/);
    assert.match(ACC, /if \(PT === 'spoken' && window\.StudioSpoken\) \{ main\.innerHTML = h \+ '<div id="spProf" class="sp-prof"><\/div>'; StudioSpoken\.mount/);
    assert.match(IDX, /<script src="spoken\.js\?v=\d+"><\/script>/);
    assert.match(SP, /var r = W\.indexedDB\.open\('lowi-spoken', 1\)/, 'the photo stays on the phone');
    assert.match(SP, /c\.width = 1080; c\.height = 1920;/, 'the photo is made 9:16');
});

test('the texts are written in the creator\'s style and in the exact shape of the viral examples (inspo + their own viral videos)', () => {
    assert.match(SP, /S\.ai\(\{action: 'spoken', bio: bio, examples: ex, n: 6, avoid:/);
    assert.match(ACC, /function examplesOf\(a\) \{[^\n]*items\(S\.sw\(\)\)\.concat\(a\.myViral \|\| \[\]\)/);
    assert.match(AI, /function shape\(list: string\[\]\)/);
    assert.match(AI, /Stay inside that shape\./);
    assert.match(AI, /spoken: \[0, 20\], transcribe: \[0, 40\], edit: \[0, 20\]/, 'everyone signed in, with a daily limit (the owner has none)');
});

test('the recorder: own camera, the text stays on top and is drawn into the video, tap to start and pause, hold to record, read aloud, swipe to the next text', () => {
    assert.match(SP, /getUserMedia\(\{video: \{facingMode: R\.face, width: \{ideal: 1080\}, height: \{ideal: 1920\}/);
    assert.match(SP, /cover\(x, R\.v, 1080, 1920, false\); drawText\(x, cur\(\)\.text, 1080, 1920\);/, 'the text is in the saved video');
    assert.match(SP, /R\.rec = new MediaRecorder\(vs, \{mimeType: mt, videoBitsPerSecond: 10e6, audioBitsPerSecond: 128000\}\)/);
    assert.match(SP, /if \(held > 350 && REC\.state === 'rec'\) pause\(\); else if \(REC\.was === 'rec' && held <= 350\) pause\(\);/, 'hold = records while held; tap = toggles');
    assert.match(SP, /if \(k === 'read'\) return say\(cur\(\)\.text\);/);
    assert.match(SP, /data-sp="read" aria-label="' \+ esc\(t\('read'\)\) \+ '"' \+ \(live \? ' disabled' : ''\)/, 'never reads aloud while recording');
    assert.match(SP, /if \(Math\.abs\(dx\) > 60 && Math\.abs\(dx\) > Math\.abs\(dy\) \* 1\.5\) go\(dx < 0 \? 1 : -1\);/);
    assert.match(SP, /if \(k === 'nexttext'\)/);
});

test('edit like Descript: pauses found on the phone, words from the AI, tap a piece to cut it, cut pauses / fillers, ~61 s by the AI (never new words), save the cut', () => {
    assert.match(SP, /function islands\(buf\)/);
    assert.match(SP, /S\.ai\(\{action: 'transcribe', audio: wavB64\(buf, pt\[0\], pt\[1\]\)\}\)/);
    assert.match(SP, /if \(k === 'cutf'\) \{ ED\.pieces\.forEach\(function \(p2\) \{ if \(p2\.f \|\| !p2\.t\) p2\.on = false; \}\);/);
    assert.match(SP, /S\.ai\(\{action: 'edit', segs: keepable\.map/);
    assert.match(AI, /Never invent words: only use the numbers\./);
    assert.match(SP, /function exportCut\(btn\)/);
});

test('the pause finder: speech with a pause in the middle becomes two pieces', () => {
    const W = { STUDIO: { esc: s => s, L: 'en', t: k => k }, indexedDB: null }, D = { createElement: () => ({ style: {} }), head: { appendChild() { } }, addEventListener() { } };
    new Function('window', 'document', 'HTMLVideoElement', SP)(W, D, function () { });
    const sr = 8000, len = sr * 3, data = new Float32Array(len);
    for (let i = 0; i < len; i++) { const t = i / sr; data[i] = (t < 1 || t > 1.8) ? Math.sin(i * 0.3) * 0.4 : (Math.random() - 0.5) * 0.002; }
    const buf = { numberOfChannels: 1, length: len, sampleRate: sr, duration: 3, getChannelData: () => data };
    const I = W.StudioSpoken._islands(buf);
    assert.strictEqual(I.list.length, 2, JSON.stringify(I.list));
    assert.ok(I.list[0].e < 1.3 && I.list[1].s > 1.5);
});

test('many links at once: the Swipe file fills each one (40 at most) and your own viral videos read up to 30', () => {
    assert.match(IDX, /var many = v\('f_link'\)\.split\(/);
    assert.match(IDX, /<textarea id="f_link"/);
    assert.match(SP, /\.slice\(0, 30\);\s*\n?\s*if \(!links\.length\) return;/);
});
