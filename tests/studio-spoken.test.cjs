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
const SP = read('studio/spoken.js'), ACC = read('studio/accounts.js'), HM = read('studio/home.js'), LV = read('studio/live.js'), LCS = read('studio/live-core.js'), AI = read('supabase/functions/studio-ai/index.ts'), IDX = read('studio/index.html'), WR = read('supabase/functions/studio-ai/write.ts');

test('Spoken sits next to Inspo and B-rolls and shows the texts over the person\'s own photo', () => {
    /* changed 30 Nov 2026: the Studio profile looks like Instagram / TikTok (highlights row, create sheet, icon tabs) */
    /* changed 1 Dec 2026 (Eman: "We have two menu bars"): no icon tabs; the 🎙 Spoken circle sits next to Clip and ⭐ Inspo and opens it */
    /* changed 9 Dec 2026 (one profile, DECISIONS.md "9 Dec 2026: the Studio is one profile"): Spoken is not a section: Record sits on every part, and the recorded takes show in the same profile */ assert.match(read('studio/video-machine.js'), /StudioSpoken\.record\(acc\(\), \{/);
    /* changed 10 Dec 2026 (owner message 13: one Studio screen, DECISIONS.md "10 Dec 2026: the Studio is one screen"): Talking is one of the two modes of the one screen; each
       card has its round Record, and the takes have their own page, Recordings (home.js) */
    assert.match(HM, /\[\['broll', 'segA'\], \['talk', 'segB'\]\]/); assert.match(HM, /return W\.StudioSpoken\.record\(a, \{text: tx\.text, notes: ol\.join\('\\n'\)\}\);/);
    assert.match(HM, /var host = D\.createElement\('div'\); host\.className = 'st-recs'; body\.appendChild\(host\); W\.StudioSpoken\.mount\(host, a, true\);/);
    /* 10 Dec 2026 (walk): with no takes the Recordings page says so in words, in a card beside the grid that hides once a take is there */
    assert.match(HM, /none\.innerHTML = '<p>' \+ esc\(t\('recEmpty'\)\) \+ '<\/p>'; body\.appendChild\(none\);/); assert.match(HM, /none\.hidden = !!W\.StudioSpoken\.recorded\(a\);/);
    assert.match(IDX, /<script src="spoken\.js\?v=\d+"><\/script>/);
    assert.match(SP, /var r = W\.indexedDB\.open\('lowi-spoken', 2\)/, 'the photo (and, changed 30 Nov 2026 night, the takes) stay on the phone');
    assert.match(SP, /c\.width = 1080; c\.height = 1920;/, 'the photo is made 9:16');
});

test('the texts are written in the creator\'s style and in the exact shape of the viral examples (inspo + their own viral videos)', () => {
    /* changed 9 Dec 2026 (the text writer, studio-ai/write.ts): the brief goes in its parts as well */
    /* changed 10 Dec 2026 (owner message 13: one Studio screen, DECISIONS.md "10 Dec 2026: the Studio is one screen"): the Talking texts come from the one writer (live.js,
       kind "spoken"): About you, the ♥ texts, n texts, the pool with your own best videos first, then Inspo, then the Swipe file by views
       (talking videos first); an older server gets the spoken call with the same brief */
    assert.match(HM, /LV\.run\(\{kind: 'spoken', n: talkN\(\), ask: o\.ask, paste: o\.paste, account: a, pool: pool,/);
    assert.match(LCS, /else p\.n = Math\.max\(1, Math\.min\(12, \+o\.n \|\| 6\)\);/); assert.match(LCS, /var fits = function \(x\) \{ return kind === 'spoken' \? !!\(String\(x\.hook \|\| ''\)\.trim\(\) \|\| String\(x\.transcript \|\| ''\)\.trim\(\)\)/);
    assert.match(LV, /if \(o\.kind === 'spoken'\) return Object\.assign\(\{action: 'spoken', n: Math\.max\(1, Math\.min\(12, \+o\.n \|\| 6\)\)\}, base\);/);
    /* changed 9 Dec 2026 (the text writer, studio-ai/write.ts): the examples' shape is measured there (shapeOf) and told to the model */
    assert.match(WR, /export function shapeOf\(list: string\[\]\)/);
    assert.match(WR, /the examples have " \+ sh\.min \+ " to " \+ sh\.max \+ " words/);
    /* changed 30 Dec 2026 (DECISIONS.md "the Creator Studio has no AI of its own"): the texts come from the person's own assistant, so the app's daily
       numbers per action are gone; a member may have 12 jobs open and send 400 a day, counted where the jobs are written down */
    assert.deepStrictEqual([...AI.matchAll(/await take\(\w+, "(\w+)"/g)].map((m) => m[1]), ['profile'], 'the only thing still counted is reading a public profile page, which is no AI and is left out of the app\'s daily AI stop');
    const HP = fs.readFileSync(path.join(__dirname, '../supabase/functions/_shared/helper.ts'), 'utf8'); assert.match(HP, /H_OPEN = 12\b/); assert.match(HP, /H_DAY = 400\b/);
    assert.match(AI, /const w = await who\(req, "spoken"\); if \(!w\.sub\) return out\(req, w\.why \? 403 : 401/, 'members only');
});

test('the recorder: own camera, the text stays on top and is drawn into the video, tap to start and pause, hold to record, read aloud, swipe to the next text', () => {
    /* changed 30 Nov 2026: the camera is asked step by step (see the camera test below) */
    /* changed 30 Nov 2026, night ("the format is still wrong"): phones list camera sizes landscape; 1920x1080 is 9:16 held upright */
    assert.match(SP, /var vid = \{facingMode: R\.face, width: \{ideal: 1920\}, height: \{ideal: 1080\}/);
    /* changed 30 Nov 2026, evening (Emmanuel: "I recorded myself and there was no voice"): the camera itself is recorded (picture + microphone);
       the text is burned in when the video is made for saving (see the tests below) */
    /* changed 13 Dec 2026: the picture is drawn by frameTo (cover, or with R.fit the whole picture: the camera screen's "no zooming in") */
    /* 27 Dec 2026 (Make a video (AI)): the text drawing is also told the second of the video (for captions that change); the text itself is drawn as before */
    assert.match(SP, /frameTo\(x, v, OW, OH, R\); drawText\(x, txt, OW, OH, R\.pos, v\.currentTime\);/, 'the text is in the saved video');
    /* changed 14 Dec 2026: R.crop first (the camera's raw YouTube band; with R.fit that part whole, blurred around) */
    assert.match(SP, /function frameTo\(x, v, w, h, R\) \{ if \(R && R\.crop && R\.fit\) fitCrop\([^}]*else if \(R && R\.crop\) cropDraw\([^}]*else if \(R && R\.fit\) fitDraw\(/, 'R.fit keeps the whole picture');
    /* changed 30 Nov 2026, night: the camera's picture with a microphone opened fresh for this take */
    assert.match(SP, /R\.rec = new MediaRecorder\(rs, \{mimeType: mt, videoBitsPerSecond: 12e6, audioBitsPerSecond: 192000\}\)/);
    assert.match(SP, /if \(held > 350 && REC\.state === 'rec'\) pause\(\); else if \(REC\.was === 'rec' && held <= 350\) pause\(\);/, 'hold = records while held; tap = toggles');
    assert.match(SP, /if \(k === 'read'\) \{ REC\.spoke = true; return say\(cur\(\)\.text\); \}/);
    /* changed 30 Nov 2026, evening: the read button sits in the tool row (rb), still off while recording */
    /* changed 1 Dec 2026: the read button stands in the right-hand rail (TikTok), still off while recording */
    assert.match(SP, /\['read', t\('readS'\), null, live\]/, 'never reads aloud while recording');
    assert.match(SP, /if \(Math\.abs\(dx\) > 60 && Math\.abs\(dx\) > Math\.abs\(dy\) \* 1\.5\) go\(dx < 0 \? 1 : -1\);/);
    assert.match(SP, /if \(k === 'nexttext'\)/);
});

test('edit like Descript: pauses found on the phone, words from the AI, tap a piece to cut it, cut pauses / fillers, ~61 s by the AI (never new words), save the cut', () => {
    assert.match(SP, /function islands\(buf\)/);
    assert.match(SP, /S\.ai\(\{action: 'transcribe', audio: wavB64\(buf, pt\[0\], pt\[1\]\)\}\)/);
    /* changed 1 Dec 2026 (Emmanuel): words as flowing text, tap a word or the gap between two, then Delete */
    assert.match(SP, /function wordsOf\(segs\)/);
    assert.match(SP, /if \(ED\.sel\.g\) \{ if \(!N0 \|\| !addCut\(W0\.e, N0\.s\)\)/);
    assert.match(AI, /Never invent words: only use the numbers\./);
    /* changed 30 Nov 2026, evening: the cut is made by the same maker as the whole take (text, studio voice) */
    assert.match(SP, /ED\.J = job\(REC, rs, false, 'spSaveCut'\)/);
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
    /* changed 10 Dec 2026 (owner message 13: one Studio screen, DECISIONS.md "10 Dec 2026: the Studio is one screen"): your own best videos are pasted on About you (up to 10, the spec's number), each read by "words" */
    assert.match(HM, /\.filter\(function \(u\) \{ return \/\^https:\\\/\\\/\(\[a-z0-9-\]\+\\\.\)\*\(tiktok\\\.com\|instagram\\\.com\)\\\/\/i\.test\(u\); \}\)\.slice\(0, 10\);/);
    assert.match(HM, /return S\.ai\(\{action: 'words', link: u\}\)/);
});

test('the camera opens step by step (camera + mic, plain, camera only without sound) and says why when it cannot', () => {
    /* 30 Nov 2026 (Emmanuel: "why isn't the camera working here?"): one blocked microphone made the whole camera fail */
    /* changed 1 Dec 2026 (Emmanuel: "Clicking on allow does nothing ... add a fallback method"): the reason the phone gave is kept */
    assert.match(SP, /\.catch\(function \(e\) \{ errA = \(e && e\.name\) \|\| errA; return GU\(\{video: \{facingMode: R\.face\}, audio: true\}\); \}\)/);
    assert.match(SP, /\.catch\(function \(e\) \{ errA = \(e && e\.name\) \|\| errA; return GU\(\{video: \{facingMode: R\.face\}\}\); \}\)/);
    assert.match(SP, /S\.toast\(t\('camWhy', \{e: \(e && \(e\.name \|\| e\.message\)\) \|\| '\?'\}\)\)/);
    assert.match(SP, /var pr = R\.v\.play\(\); if \(pr && pr\.catch\) pr\.catch\(function \(\) \{ \}\);/, 'play() refusing is not a failure');
});

test('the text on screen can be dragged and sized (A− / A+ or two fingers) before recording; grid, camera and saved video use the same place', () => {
    /* 30 Nov 2026 (Emmanuel: "size the text, and move it a bit around, because this one is covering my face") */
    assert.match(SP, /function setPos\(p\) \{ A\.spPos = /);
    assert.match(SP, /var P = P0 \|\| POS\(\), fs = P\.s \* w \/ 390/, 'the saved video draws it where it was put (the take keeps its place)');
    assert.match(SP, /if \(!REC \|\| REC\.state !== 'idle' \|\| !e\.target\.closest \|\| !e\.target\.closest\('\.sp-rec \.sp-tx'\)\) return false;/, 'never moves while recording');
    assert.match(SP, /if \(k === 'tsize'\) return txSize\(\+b\.dataset\.d \|\| 0\);/);
    /* changed 30 Nov 2026, evening (Emmanuel: "not actually TikTok format"): the 9:16 frame fills a phone screen like TikTok; wide screens
       show all of it; the text stays inside what a tall phone shows */
    assert.match(SP, /width:max\(100vw,calc\(100dvh \* 9 \/ 16\)\);aspect-ratio:9\/16/);
    assert.match(SP, /@media \(min-aspect-ratio:10\/16\)\{\.sp-stage\{width:min\(100vw,calc\(100dvh \* 9 \/ 16\)\)\}\}/);
    assert.match(SP, /var TXW = 0\.78;/);
});

/* 30 Nov 2026, evening, Emmanuel: "the voice doesn't work at all ... the quality needs to be immaculate ... better than TikTok and even the
   Apple camera ... the format ... not actually TikTok format ... a front camera flashlight, just like Snapchat ... sticky notes ... reach
   with one thumb ... the universal remote ... mass resize or mass move ... if the AI doesn't work, then I should be able to edit it manually" */
test('the sound: the camera stream itself is recorded with the raw microphone; a saved video that lost the voice is never used', () => {
    assert.doesNotMatch(SP, /R\.cv\.captureStream/, 'no drawn copy while recording (it lost the sound on iPhones)');
    assert.match(SP, /audio: \{echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: \{ideal: 1\}, sampleRate: \{ideal: 48000\}\}/);
    assert.match(SP, /if \(!ob \|\| peakOf\(ob\) < 1e-3\) throw new Error\('nosound'\);/);
    assert.match(SP, /return share\(ready\.map\(function \(k, i\) \{ return fileOf\(k\.out \|\| k\.raw, /, 'the original with its voice when the text cannot be burned in (changed 30 Nov 2026 night: per take)');
});

test('the finished video: 1080x1920, text burned in, studio voice (rumble out, presence, compressor, -1.5 dB), AAC in MP4, made in the background', () => {
    assert.match(SP, /var hp = f\('highpass', 80, null, 0\.7\), mud = f\('peaking', 250, -2, 1\), pres = f\('peaking', 3200, 2\.5, 0\.9\), air = f\('highshelf', 10000, 1\.5\)/);
    assert.match(SP, /var g = Math\.min\(4, 0\.84 \/ pk\);/);
    assert.match(SP, /codec: OP \? 'opus' : 'mp4a\.40\.2'/);
    assert.match(SP, /mo\.audio = \{codec: OP \? 'opus' : 'aac'/);
    assert.match(SP, /TAKES\.push\(tk\); takePut\(tk\); R\.take = tk; tk\.url = R\.url; setTimeout\(bgRun, 600\);/, 'made in the background while you go on (changed 30 Nov 2026 night: a queue of takes)');
    assert.match(SP, /if \(bg\) throw new Error\('tap'\);/, 'the real-time way waits for a tap (it plays sound)');
});

test('the camera screen: tools in one column on the right, notes as a card you move and size, a text remote for every text, flash', () => {
    /* changed 1 Dec 2026 (Emmanuel, with TikTok's camera: "the buttons, all they're tucked in very nicely"): one column on the right,
       folded to the first ones, the arrow opens the rest with their names; the microphone stands among them */
    assert.match(SP, /\['flip', t\('flip'\), null, !idle\], \['flash', t\('flash'\), R\.flash\], \['mic'\], \['notes', t\('notes'\), R\.notes\], \['read', t\('readS'\), null, live\]/);
    assert.match(SP, /\['upload', t\('uploadS'\), null, !idle\]/);
    assert.match(SP, /if \(k === 'railx'\) \{ REC\.railOpen = !REC\.railOpen;/);
    assert.match(SP, /'\.sp-rail\{position:absolute;right:8px;/);
    assert.match(SP, /if \(k === 'notes'\) \{ REC\.notes = !REC\.notes;/);
    assert.match(SP, /y\.notes = ta\.value\.slice\(0, 2000\)/, 'notes are written right there and kept per text');
    assert.match(SP, /data-sp="tmove" data-dy="-0\.025"/);
    assert.match(SP, /if \(k === 'treset'\) \{ setPos\(POS0\);/);
    assert.match(SP, /tr\.applyConstraints\(\{advanced: \[\{torch: !!on\}\]\}\)/, 'the back camera uses its light');
    assert.match(SP, /'\.sp-flash\{position:absolute;/, 'the front camera lights the face with the screen');
    for (const k of ['flash', 'notes', 'notes0', 'allT', 'noTorch', 'saveFail', 'savedRaw', 'handOnly', 'aiHand', 'split']) assert.match(SP, new RegExp('\\b' + k + ": \\['[^']+', '[^']+', '[^']+'\\]"), k);
});

test('review: no player controls over the buttons; Retake, Edit, Next and one big Save under the thumb', () => {
    assert.doesNotMatch(SP, /sp-play"[^>]*controls/);
    assert.match(SP, /<div class="sp-acts"><button class="sp-act" data-sp="retake">/);
    assert.match(SP, /<button class="sp-save" id="spSave" data-sp="savev">/);
});

test('edit by hand when the AI or the sound is missing: cut where the video is, tap pieces by time, keep all', () => {
    /* changed 1 Dec 2026 (Emmanuel): one timeline strip, fixed centre playhead; ✂︎ at the start, swipe, ✂︎ at the end removes the part between; Undo */
    assert.match(SP, /if \(!buf\) \{ ED\.st = t\('handOnly'\); return edPaint\(\); \}/);
    assert.match(SP, /ok \? t\('edHelp'\) : t\('aiHand'\)/);
    assert.match(SP, /if \(ED\.mark == null\) \{ ED\.mark = now; \} else \{ var a = ED\.mark; ED\.mark = null; if \(!addCut\(Math\.min\(a, now\), Math\.max\(a, now\)\)\)/);
    assert.match(SP, /if \(k === 'edundo'\) \{ if \(ED\.mark != null\) ED\.mark = null; else if \(ED\.hist\.length\) \{ ED\.cuts = ED\.hist\.pop\(\);/);
    assert.match(SP, /<i class="sp-tlph" aria-hidden="true"><\/i>/);
});

test('cutting by hand: a piece splits in two where the video is', () => {
    const W = { STUDIO: { esc: s => s, L: 'en', t: k => k, toast() { } }, indexedDB: null }, D = { createElement: () => ({ style: {} }), head: { appendChild() { } }, addEventListener() { } };
    new Function('window', 'document', 'HTMLVideoElement', SP)(W, D, function () { });
    assert.ok(/W\.StudioSpoken = \{mount: mount, open: openNext,/.test(SP));
});

/* 30 Nov 2026, night, Emmanuel: "the mic still doesn't work ... I should be able to hear myself back ... after it hits 99 it gets stuck ...
   save in the background ... keep recording all the other ones ... bulk save ... the format is still wrong ... generate new text whilst
   I'm in the camera mode ... the FYP view for the spoken words ... save each video individually on the FYP view for both". */
test('the microphone is opened again only when it is gone, and recorded with the camera picture; a take without voice says so', () => {
    /* changed 30 Nov 2026, late: never swapped mid-take; the track the microphone button shows is the one recorded */
    assert.match(SP, /function freshMic\(\)/);
    assert.match(SP, /\(live \? Promise\.resolve\(null\) : freshMic\(\)/);
    assert.match(SP, /var rs = new MediaStream\(\[vt\]\.concat\(at \? \[at\] : \[\]\)\);/);
    assert.match(SP, /function silent\(R\) \{ R\.silent = true; S\.toast\(t\('noVoice'\)\);/);
});
test('you hear yourself at once: the tap that stops unlocks sound on the camera\'s own video element, the review plays in it', () => {
    /* changed 1 Dec 2026: the audio session goes back to 'auto' when the microphone stops, so the review plays out loud (mic-audio-session) */
    assert.match(SP, /R\.stream\.getAudioTracks\(\)\.forEach\(function \(k\) \{ k\.stop\(\); \}\); if \(navigator\.audioSession && navigator\.audioSession\.type !== 'auto'\) micSess\('auto'\); R\.v\.muted = false; var pr = R\.v\.play\(\);/);
    assert.match(SP, /var v = R\.v, st = R\.el\.querySelector\('\.sp-stage'\);\n\s+try \{ v\.srcObject = null; \} catch \(e\) \{ \} v\.removeAttribute\('autoplay'\); v\.src = R\.url; v\.loop = true; v\.muted = false;/);
});
test('the save never hangs at 99 %: the end of the video closes the last stretch; AAC always has its header', () => {
    assert.match(SP, /v\.onended = atEnd;/);
    assert.match(SP, /if \(v\.ended\) return atEnd\(\);/);
    assert.match(SP, /function asc\(sr, ch\)/);
    assert.match(SP, /if \(recording\(\)\) \{ v\.pause\(\);/, 'never makes videos while the camera records');
});
test('takes are kept on the phone and finished in the background; save one, or all; For You with Record, New text and Save', () => {
    assert.match(SP, /function bgRun\(\)/);
    assert.match(SP, /if \(k === 'saveall'\) return saveTakes\(TAKES\.filter/);
    /* changed 10 Dec 2026 (owner message 13: one Studio screen, DECISIONS.md "10 Dec 2026: the Studio is one screen"): Save all sits under the takes on Recordings; ▶ opens the feed */
    assert.match(SP, /if \(ns > 1\) HOST\.insertAdjacentHTML\('beforeend', '<button type="button" class="ld-btn ld-btn--glass ld-btn--block st-saveall" data-sp="saveall">'/);
    assert.match(SP, /if \(k === 'tfeed'\) \{ VIEW = 'feed'; return feedOpen\(\+b\.dataset\.i\); \}/);
    assert.match(SP, /function feedOpen\(start\)/);
    assert.match(SP, /data-sf="rec"[\s\S]*data-sf="renew"[\s\S]*data-sf="save"/);
    assert.match(SP, /if \(k === 'renew'\) return newText\(REC\.i,/, 'a new text from the camera');
    for (const k of ['newS', 'recS', 'saveS', 'vFeed', 'saveAll', 'bgNote', 'bgSave', 'readyTap', 'noVoice']) assert.match(SP, new RegExp('\\b' + k + ": \\['[^']+', '[^']+', '[^']+'\\]"), k);
});
test('B-roll For You: Save on every part', () => {
    const VM = read('studio/video-machine.js');
    /* changed 10 Dec 2026 (owner message 13: one Studio screen, DECISIONS.md "10 Dec 2026: the Studio is one screen"): no B-roll For You; ↓ Save on every Part page, the engine's saveOne() */
    assert.match(HM, /<button type="button" class="st-pa" data-p="save">/); assert.match(HM, /if \(k === 'save'\) \{ tx\.blur\(\); return v\.saveOne\(i\); \}/);
    assert.match(VM, /saveOne: function \(i\) \{ return saveOne\(i\); \}/);
});

/* 30 Nov 2026, late, Emmanuel: "It's lagging when I save ... very, very low quality. And there's no sound ... Find a better solution ... If I
   need to use the iPhone phone recorder to record first ... fine ... There should be a microphone button ... clearly ... on or off". */
test('saving reads the file itself: every picture decoded and encoded again at full size, the sound copied byte for byte', () => {
    assert.ok(fs.existsSync(path.join(__dirname, '..', 'vendor', 'mp4box-0.5.3.min.js')) && fs.existsSync(path.join(__dirname, '..', 'vendor', 'mp4box-0.5.3.LICENSE.txt')));
    assert.match(SP, /function bakeDec\(R, rs, txt, onP\)/);
    assert.match(SP, /mux\.addAudioChunkRaw\(new Uint8Array\(sm\.data\), 'key',/, 'the sound is copied, never recorded again');
    assert.match(SP, /var dec = new W\.VideoDecoder\(/);
    assert.match(SP, /function rotOf\(tr\)/, 'phone videos are turned upright');
    assert.match(SP, /return bakeDec\(R, rs\.map\(/, 'the exact way first');
    assert.match(SP, /function bakeOld\(R, rs, onP, bg, txt\)/, 'the old way only when a phone cannot');
});
test('the phone\'s own camera and Upload: full quality with sound, the app puts the text on it', () => {
    assert.match(SP, /if \(k === 'native'\) return nativePick\(true\);/);
    assert.match(SP, /if \(k === 'upload'\) return nativePick\(false\);/);
    assert.match(SP, /inp\.accept = 'video\/\*'; if \(capture\) inp\.setAttribute\('capture', R\.face === 'user' \? 'user' : 'environment'\);/);
    assert.match(SP, /R\.blob = fl; R\.mt = fl\.type \|\| 'video\/mp4'; R\.mir = false;/);
});
test('the microphone button: on with bars that move with your voice, off, or allow; the recorded track is the one it shows', () => {
    assert.match(SP, /function micHTML\(\)/);
    assert.match(SP, /if \(k === 'mic'\) return micTap\(\);/);
    assert.match(SP, /R\.msrc = R\.ac\.createMediaStreamSource\(new MediaStream\(\[at\]\)\)/);
    assert.match(SP, /var vt = R\.stream\.getVideoTracks\(\)\[0\], live = micTrack\(\);/);
    for (const k of ['micOn', 'micOff', 'micNone', 'micOnS', 'micOffS', 'micNoneS', 'phoneCam', 'uploadS']) assert.match(SP, new RegExp('\\b' + k + ": \\['[^']+', '[^']+', '[^']+'\\]"), k);
});

/* 1 Dec 2026, Emmanuel (with TikTok's camera): "The microphone still doesn't work ... Clicking on allow does nothing ... There should be a
   fallback method ... if I make a mistake, I can't even delete the part ... their notes thingy. You can move it around ... change the
   sizes ... the microphone where when you talk, you can see that the talking is going through ... I X out and I don't see the video" */
test('microphone: asked again on its own, the phone\'s reason on screen, and the phone camera as the way that always has sound', () => {
    assert.match(SP, /if \(!s\.getAudioTracks\(\)\.length\) GU\(\{audio: true\}\)\.then\(/, 'the microphone is asked on its own when the pair was refused');
    assert.match(SP, /R\.micErr = \(e && e\.name\) \|\| 'NotAllowedError'; recPaint\(\); micHelp\(\);/, 'Allow that fails opens the steps, never nothing');
    assert.match(SP, /'<div class="sp-micbad" role="alert">/);
    /* changed 1 Dec 2026, later (his iPhone said InvalidStateError: busy, not refused): busy and refused say different things, Try again asks
       again from the tap; the card sits low in the middle and covers nothing; Phone camera stays under the thumb */
    assert.match(SP, /function micDenied\(\) \{ var e = \(REC && REC\.micErr\) \|\| ''; return e === 'NotAllowedError'/);
    assert.match(SP, /if \(k === 'micretry'\) \{ REC\.micErr = ''; REC\.micBadX = false; return startCam\(\); \}/);
    assert.match(SP, /'\.sp-micbad\{position:absolute;left:50%;transform:translateX\(-50%\);bottom:/);
    assert.match(SP, /data-sp="native">' \+ IC\.phone/);
    assert.match(SP, /if \(k === 'nativedlg'\) \{ S\.dlgClose\(\); return nativePick\(true\); \}/);
    for (const k of ['micBad', 'micBadS2', 'micBusy', 'micBusyS', 'micBusyWhy', 'micBusySteps', 'tryAgain', 'phoneCamGo', 'howFix', 'micHelpT', 'micWhy', 'micSteps']) assert.match(SP, new RegExp('\\b' + k + ": \\['[^']+', '[^']+', '[^']+'\\]"), k);
    assert.match(SP, /'<span class="sp-micic">' \+ IC\.mic \+ '<span class="sp-lv"/, 'the sound wave sits on the microphone in the rail');
});

test('parts like TikTok: every tap records a part, ⌫ takes the last one away, ✓ joins them without making the video again', () => {
    assert.match(SP, /function segMode\(\) \{ return \/mp4\/\.test\(recMime\(\)\) && decOK\(\); \}/);
    assert.match(SP, /function stopSeg\(R\) \{/);
    assert.match(SP, /var g = R\.segs\.pop\(\); if \(!g\) return; R\.ms = Math\.max\(0, R\.ms - g\.ms\);/);
    assert.match(SP, /data-sp="delseg" aria-label="' \+ esc\(t\('delPart'\)\)/);
    assert.match(SP, /mux\.addVideoChunkRaw\(new Uint8Array\(sm\.data\)/, 'pictures copied, not made again');
    assert.match(SP, /mux\.addAudioChunkRaw\(new Uint8Array\(sm\.data\)/, 'the voice copied as it is');
    assert.match(SP, /off \+= end;/, 'each part starts where the one before ended');
    assert.match(SP, /'<div class="sp-segs" aria-hidden="true">'/);
});

test('notes: a card you drag by its bar and size by its corner, letters A− / A+, kept per account and never in the video', () => {
    assert.match(SP, /'<div class="sp-nh" data-ndrag="1">/);
    assert.match(SP, /<span class="sp-nrs" data-nsize="1"/);
    assert.match(SP, /A\.spNotesPos = \{x: /);
    assert.match(SP, /function onDown\(e\) \{ if \(nDown\(e\) \|\| txDown\(e\)\) return;/);
    assert.match(SP, /if \(k === 'nfs'\)/);
});

test('the video shows on its tile in the grid: a picture from the take, and a tap plays it in For You where it can be saved', () => {
    assert.match(SP, /function takeThumb\(tk, v\) \{/);
    assert.match(SP, /tk\.thumb = b; takePut\(tk\);/, 'kept with the take after the camera closes');
    /* changed 10 Dec 2026 (owner message 13: one Studio screen, DECISIONS.md "10 Dec 2026: the Studio is one screen"): Recordings shows the tiles with a take; a Talking card with takes has ▶ n, which opens the same feed */
    assert.match(SP, /data-sp="tfeed" data-i="' \+ q\[1\] \+ '"/); assert.match(HM, /data-h="tfeed" data-i="' \+ i \+ '">▶ ' \+ k \+ '<\/button>'/);
    assert.match(HM, /if \(k === 'tfeed'\) return W\.StudioSpoken && W\.StudioSpoken\.feed\(a, \+b\.dataset\.i\);/);
    assert.match(SP, /if \(k === 'tfeed'\) \{ VIEW = 'feed'; return feedOpen\(\+b\.dataset\.i\); \}/);
});

test('dialogs and toasts opened from the camera or For You show above them (1 Dec 2026: "How to allow" opened behind the camera)', () => {
    /* 30 Dec 2026: asked of the body's own children only (>), which is cheap */
    assert.match(SP, /body:has\(>\.sp-rec\) #dlg,body:has\(>\.sp-feed\) #dlg\{z-index:2147483200\}/);
    assert.match(SP, /body:has\(>\.sp-rec\) \.toast,body:has\(>\.sp-feed\) \.toast\{z-index:2147483300\}/);
});

/* 1 Dec 2026, Emmanuel: "just duplicate the one from clips and put it into spoken": the Spoken remote has what the Clip remote has */
test('the Spoken remote matches the Clip remote: my style (+ new), learn the style from, text language, title on screen, size and place', () => {
  /* changed 10 Dec 2026 (owner message 13: one Studio screen, DECISIONS.md "10 Dec 2026: the Studio is one screen"): one set of settings for both modes: how you
     write and the texts' language on About you (no style list, no "learn from"), one line on top of every video (About you, on/off on
     the Part page) that the filmed videos read too; in the camera the A− / A+ and arrows move the text */
  assert.doesNotMatch(SP, /data-sp="sppl"|styleDlg|function learnEx/);
  assert.match(SP, /function TTL\(\) \{ if \(W\.StudioVM && W\.StudioVM\.title\) return W\.StudioVM\.title\(\);/, 'the same line as the B-roll parts');
  assert.match(SP, /if \(P\.ttl && P\.ttl\.text\) drawTtl\(x, P\.ttl, w, h\);/, 'the title is drawn into the saved video');
  assert.match(SP, /if \(ttlOn\(\)\) q\.ttl = /, 'each take keeps the title it was recorded with');
  assert.match(SP, /data-sp="tsize" data-d="-2"/); assert.match(SP, /data-sp="tmove" data-dx="-0\.03"/, 'the same arrows move the text');
  assert.match(HM, /field\('abTop', t\('lineTop'\), ttl\.text \|\| '', t\('lineTopPh'\), \{max: 120\}\)/); assert.match(HM, /data-ab="lang" data-l="' \+ l \+ '"/);
});

/* 1 Dec 2026, night, Emmanuel: "when I click on the sidebar, all of a sudden there's a black bar around it ... And then it freezes" */
test('the camera stays put when the screen repaints: its video is never moved, the open tools add no dark panel', () => {
  assert.match(SP, /el\.innerHTML = '<div class="sp-stage sp-camL" aria-hidden="true"><div class="sp-cam"><\/div><\/div><div class="sp-ui"><\/div>';/, 'the camera has its own layer, built once');
  assert.match(SP, /if \(R\.v\.parentNode !== cm\) cm\.appendChild\(R\.v\);/, 'the video is only put in when it is not there yet');
  assert.match(SP, /ui\.innerHTML = '<div class="sp-stage">'/, 'a repaint only redraws the buttons and texts');
  assert.ok(!/el\.querySelector\('\.sp-cam'\)\.appendChild\(R\.v\)/.test(SP), 'no repaint moves the camera video any more');
  assert.match(SP, /\.sp-ui\{display:contents\}\.sp-ui>\.sp-stage\{background:none\}/, 'the drawn frame is see-through over the camera');
  assert.ok(!/\.sp-rail\.open\{background/.test(SP), 'the open tools have no dark panel behind them');
  assert.match(SP, /if \(k === 'railx'\) \{ REC\.railOpen = !REC\.railOpen; return recPaint\(\); \}/);
});
