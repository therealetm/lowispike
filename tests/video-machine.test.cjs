// 24 Nov 2026 (Emmanuel: "upload that 60-second video and it will automatically be cut ... 5 ... 8 ... 13 ... 21 seconds ... see all
// the chopped up versions, just like a TikTok profile ... the text on screen was already on there ... not cover the profile picture or
// the like button ... magnets ... clicks into the center ... a text on screen bio ... one is in I form, one is in U form ... save all the
// clips into my gallery"). Studio > Video machine, phase 1 (studio/video-machine.js, studio-ai "captions").
/* changed 10 Dec 2026 (owner message 13: one Studio screen, see DECISIONS.md "10 Dec 2026: the Studio is one screen"): video-machine.js is the
   B-roll ENGINE only (store, cutting, renderer, make queue, share sheet). The one Studio screen and the Part page live in studio/home.js,
   the text writer in studio/live.js + studio/live-core.js. Pins on the old views (editor, For You, toolbar, styles, playlists, ticks)
   now pin where the same promise is kept today, or that the old surface is gone (replace, never stack). */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const js = R('studio/video-machine.js');
const home = R('studio/home.js'), live = R('studio/live.js'), lc = R('studio/live-core.js'), css = R('studio/st.css');
const LC = require('../studio/live-core.js');
const ctx = { window: {}, document: {} }; ctx.window.STUDIO = { L: 'en', esc: s => s }; vm.createContext(ctx); vm.runInContext(js.replace('(window, document)', '(window, document)'), ctx);
const C = ctx.window.StudioVMCore;
const tri = (src, k) => assert.match(src, new RegExp('\\b' + k + ": \\['[^']+', '[^']+', '[^']+'\\]"), k + ' in EN / DE / ES');
test('a 60 s B-roll is cut into 8 / 13 / 5 / 21 s pieces, each with its own style, nothing longer than the video', () => {
  const p = JSON.parse(JSON.stringify(C.plan(60)));
  assert.deepStrictEqual(p.map(x => x.sec), [8, 13, 5, 21, 8, 5]);
  assert.deepStrictEqual(p.map(x => x.style), ['I', 'you', 'general', 'teaching', 'relatable', 'funny']);
  assert.ok(p[p.length - 1].end <= 60); assert.strictEqual(p[1].start, 8);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(C.plan(30))).map(x => x.sec), [8, 13, 5]);
  assert.strictEqual(C.plan(3).length, 1, 'a short clip stays one piece'); assert.strictEqual(C.plan(0).length, 0);
});
test('magnets: the text snaps to the centre lines; the safe zone keeps it off TikTok\'s buttons, name and caption', () => {
  assert.strictEqual(C.snap(0.52, 0.5, 0.035), 0.5); assert.strictEqual(C.snap(0.6, 0.5, 0.035), 0.6);
  assert.ok(C.SAFE.r <= 0.85 && C.SAFE.b <= 0.7 && C.SAFE.t >= 0.12, 'right buttons, bottom caption, top tabs stay clear');
  /* changed 10 Dec 2026 (owner message 13: one Studio screen ...): the drag moved to the Part page (home.js); the engine keeps it in the safe zone */
  assert.match(js, /c\.x = Math\.round\(Math\.min\(SAFE\.r - hw, Math\.max\(SAFE\.l \+ hw, c\.x\)\) \* 1000\) \/ 1000; c\.y = Math\.round\(Math\.min\(SAFE\.b - hh, Math\.max\(SAFE\.t \+ hh, c\.y\)\) \* 1000\) \/ 1000;/);
  assert.match(home, /x = snap\(p\.x \+ drag\.dx, 0\.5, 0\.035\), y = snap\(p\.y \+ drag\.dy, 0\.5, 0\.03\);/, 'the magnets of the old editor');
  assert.match(home, /c\.x = x; c\.y = y; v\.clampClip\(c\); partDraw\(\); \}\);/);
  assert.match(home, /if \(Math\.abs\(e\.clientX - drag\.sx\) < 6 && Math\.abs\(e\.clientY - drag\.sy\) < 6\) return; drag\.moved = true;/, 'a 6 px dead zone: a tap is not a drag');
});
test('B-rolls stay on the phone; the video is made on the phone and saved through the share sheet', () => {
  assert.match(js, /W\.indexedDB\.open\('lowi-studio', 2\)/);   /* changed 24 Nov 2026, night: v2 adds the finished-videos store */ assert.match(js, /cv\.captureStream\(30\)/); assert.match(js, /new MediaRecorder\(stream/);
  assert.match(js, /navigator\.share\(\{files: files\}\)/); assert.doesNotMatch(js, /storage\.from\(|\.upload\(/);
});
test('the AI writes from the creator\'s style and the picked playlist; owner only on the server', () => {
  /* changed 1 Dec 2026: the bio is the text brain's brief (one pocket, the style, the texts you saved) */
  /* changed 2 Dec 2026: one path (fresh) with the examples taking turns and "never repeat" added when the brief has room */
  /* changed 10 Dec 2026 (owner message 13: one Studio screen ...): the writer is live.js: one write call with About you (a.about) and the
     pool (own best videos, Inspo pins, the Swipe file by views); an older server gets the captions call with the same brief */
  assert.match(lc, /about: trim\(a\.about \|\| '', 4000\)/); assert.match(lc, /liked: liked, avoid: avoid, pool: \(o\.pool \|\| \[\]\)\.slice\(0, 60\)\};/);
  assert.match(live, /var body = C\.payloadOf\(\{kind: o\.kind, targets: o\.targets, n: o\.n, ask: o\.ask, paste: o\.paste, account: o\.account, pool: o\.pool,/);
  assert.match(live, /var base = \{brief: String\(a\.about \|\| ''\)\.slice\(0, 6000\),/); assert.match(live, /return Object\.assign\(\{action: 'captions', mode: 'write', clips: /);
  const f = R('supabase/functions/studio-ai/index.ts');
  /* changed 25 Nov 2026 (Emmanuel: "Why would I be owner only? I'm doing this so people can also use this exact thing like me"): every
     signed-in person, with their own daily limit */
  /* changed 10 Dec 2026 (the owner's payment lock): signed in without a membership is 403 "members_only", not signed in stays 401 "sign_in" */
  assert.match(f, /if \(body\.action === "captions"\) \{\n\s+const w = await who\(req, "captions"\); if \(!w\.sub\) return out\(req, w\.why \? 403 : 401, \{ error: w\.why \|\| "sign_in" \}\);/);
  assert.match(R('supabase/functions/studio-ai/write.ts'), /No medical claims, no diagnoses, no promises about blood sugar numbers\./);   /* changed 9 Dec 2026: the rules live in the writer */
  const a = R('studio/accounts.js'); assert.match(a, /function style\(\) \{ var a = cur\(\); return a \? String\(a\.about \|\| ''\) : ''; \}/, 'the style is About you\'s one text');
  /* changed 10 Dec 2026 (owner message 13: one Studio screen ...): home.js draws the one screen into #st; the engine has no view to mount */
  /* updated 10 Dec 2026 (Studio phase 6, camera-first screen): the old home does not mount while the camera screen is on */ assert.match(home, /var R0 = D\.getElementById\('st'\); if \(R0 && !R0\.__home && !\(W\.StudioCam && W\.StudioCam\.on\(\)\)\) \{ R0\.__home = 1; mount\(R0\); \}/); assert.doesNotMatch(js, /mount: mount/);
});
test('accounts.js reads the browser window as window (its W is the word list): the Video link and mic buttons show again', () => {
  const a = R('studio/accounts.js');
  assert.doesNotMatch(a, /\bW\.(StudioVM|StudioWords|SpeechRecognition|webkitSpeechRecognition)/);
  /* changed 10 Dec 2026 (owner message 13: one Studio screen ...): the mic is in the dock (home.js, whose W is the window) */
  assert.match(home, /var mic = !!\(W\.SpeechRecognition \|\| W\.webkitSpeechRecognition\);/); assert.match(home, /\}\)\(window, document\);\s*$/);
});
test('clips are made in the background so Save is one tap; drawn muted (iPhones refuse sound without a tap) (24 Nov 2026)', () => {
  assert.match(js, /function queue\(\) \{/);
  /* changed 10 Dec 2026 (owner message 13: one Studio screen ...): the queue starts after the first tap and goes on by itself */
  assert.match(js, /if \(!TAPPED\) \{ TAPPED = true; if \(!CRASHED\) setTimeout\(queue, 400\); \}/); assert.match(js, /refresh\('make'\); setTimeout\(queue, 50\); \}\);/);
  /* changed 24 Nov 2026, evening: Save all saves the parts not used yet (all of them when every part is used) and then marks them used */
  assert.match(js, /return share\(ix\.map\(function \(i\) \{ return fileOf\(got\(i\), i\); \}\)\)\.then\(function \(ok\) \{ if \(ok\) markUsed\(ix\); return ok; \}\); \}/);
  /* changed 24 Nov 2026, evening: one shared video element (RV) draws every clip */
  assert.match(js, /RV\.muted = true; RV\.setAttribute\('muted', ''\)/); assert.doesNotMatch(js, /createMediaElementSource/);
});
test('each clip: its own AI text, a text from the Swipe file library (with the creator\'s TikTok), translate EN/DE/ES and back; AI errors say why', () => {
  /* changed 10 Dec 2026 (owner message 13: one Studio screen ...): a part's ↻ New text shows a kept alternative first, then writes that one
     part; the per-part Library and Translate are gone (Texts in is on About you, "in German" goes in the wish) */
  /* changed 10 Dec 2026 (review of owner message 13): the next version brings its own why (donor, Editor scores), never the old text's */
  assert.match(home, /if \(alts\.length\) \{ v\.setText\(r, i, alts\[0\], \{alts: alts\.slice\(1\), why: altWhy\(c\.why, alts\[0\]\)\}\); tx\.value = alts\[0\]; partDraw\(\); partWhy\(\); return; \}/);
  assert.match(home, /if \(LV\.run\(\{kind: 'broll', targets: \[\{id: r \+ ':' \+ i, sec: c\.sec \|\| 7, text: c\.text \|\| '', i: i\}\]/);
  for (const k of ["k === 'aione'", "k === 'trc'", "k === 'trundo'", "k === 'lib'", "k === 'libuse'"]) assert.ok(!js.includes(k) && !home.includes(k), k + ' is gone');
  for (const k of ['busy', 'ai_failed', 'timeout', 'limit', 'offline', 'stopped']) assert.ok(LC.ERRORS[k].length === 3 && LC.ERRORS[k].every(Boolean), k + ' says why, in EN / DE / ES');
  assert.match(home, /function gateOk\(\) \{ if \(W\.StudioMember && W\.StudioMember\.ok && W\.StudioMember\.ok\(\) === false\) \{ W\.StudioMember\.sheet\('ai'\); return false; \} return true; \}/, 'members only says so on its page, never as an error');
  const f = R('supabase/functions/studio-ai/index.ts');
  /* changed 9 Dec 2026: the second try is a second JSON call for the missing texts only (the plain-text "---" split made fragments) */
  assert.match(f, /if \(good\.length < want\) \{/, 'a second try for the missing ones');
  /* 30 Dec 2026 (DECISIONS.md "the Creator Studio has no AI of its own"): the assistant's own words why it could not do it come back as `why`
     (helper.ts, 502 helper_failed); anything else is one plain word, never what something threw. Before: Google's text as `detail`. */
  assert.match(f, /const z = helperStop\(e\); if \(z\) return out\(req, z\.status, z\.body\);/); assert.match(f, /return out\(req, 502, \{ error: "ai_failed" \}\);/); assert.match(R('supabase/functions/_shared/helper.ts'), /"helper_failed", why: String\(had\.why \|\| ""\)/);
  assert.match(R('studio/index.html'), /er\.detail = j && j\.detail \|\| '';/);
});
/* 24 Nov 2026, evening (Emmanuel: "switch from inspo to storage ... B-rolls at the top ... below that, I see the cut version. So it
   doesn't have to always cut my B-rolls again ... click on the button, they're all filled ... save") */
test('Profile has Inspo | B-rolls: the shelf on top, the chosen B-roll\'s parts below, Fill texts and Save all', () => {
  const a = R('studio/accounts.js');
  /* changed 9 Dec 2026 (one profile, DECISIONS.md "9 Dec 2026: the Studio is one profile"): no Inspo | B-rolls switch; one page */ assert.doesNotMatch(a, /k === 'pt'/);
  /* changed 10 Dec 2026 (owner message 13: one Studio screen ...): the B-roll row on top, its parts below, the gold button writes every
     text (Write {n} texts), Save all under the grid */
  assert.match(home, /h \+= stripHTML\(\) \+ secsHTML\(\) \+ '<div class="st-live-slot"><\/div>' \+/);
  assert.match(home, /'<div class="st-grid">' \+ cs\.map\(tileHTML\)\.join\(''\) \+ '<\/div>' \+ saveHTML\(\);/);
  assert.match(js, /W\.StudioVM = \{\n    ready: function \(\) \{/);
  for (const l of ["'Write {n} texts'", "'{n} Texte schreiben'", "'Escribir {n} textos'"]) assert.ok(lc.includes(l), l);
  assert.doesNotMatch(js, /data-vm="newT"|✨ New texts/, 'one button, not a second one');
});
test('a B-roll is cut once, when it is added; its parts (texts, positions) are kept and never cut again', () => {
  /* changed 10 Dec 2026 (owner message 13: one Studio screen ...): a new B-roll is cut at 7 s; the 5 / 7 / 10 / 15 tiles cut it again with empty parts */
  assert.match(js, /if \(!st\.cuts\[id\] \|\| !st\.cuts\[id\]\.length\) st\.cuts\[id\] = plan\(r\.dur, \{lens: \[LEN_DEF\]\}\)\.map\(dress\);/);
  assert.match(js, /return bPut\(o\)\.then\(function \(\) \{ useRoll\(o\.id\); \}\);/);
  /* changed 29 Nov 2026: + the title on screen */
  assert.match(js, /cuts: st\.cuts, used: st\.used, pref: st\.pref, title: st\.title, len: st\.len\}\)\)/, 'the parts are saved');   /* changed 24 Nov 2026, evening: + the Used folder; 25 Nov: + your size/place */
  const wr = /function write\(o\) \{[\s\S]*?\n  \}/.exec(home)[0]; assert.doesNotMatch(wr, /\.cut\(|plan\(/, 'writing texts does not re-cut');
  assert.match(js, /function dress\(c\) \{ return Object\.assign\(c, \{text: '',/, 'a re-cut starts with empty parts');
  assert.match(js, /old\.forEach\(function \(x\) \{ if \(x\) seen\(x\); \}\);/, 'the old texts only help the next run avoid them');
});
test('only B-rolls use space: made videos are not stored; the profile says how much is used', () => {
  assert.doesNotMatch(js, /bPut\(\{[^}]*blob/i);
  /* changed 10 Dec 2026 (owner message 13: one Studio screen ...): the space used is said on This B-roll (⋯), beside Delete */
  assert.match(home, /navigator\.storage\.estimate\(\)\.then\(function \(e\) \{ var p0 = body\.querySelector\('\.st-store'\);/); tri(home, 'storeMB');
});
/* 24 Nov 2026, evening (Emmanuel: "I changed the size, yet ... when I click on save is still the old version ... once I've saved
   something, that should be in a different folder ... repurpose them on different platforms ... it keeps saying it's still generating 0
   out of 5. I don't know what that means") */
test('a made video counts only while it matches the part exactly as it is now: a changed size, text or place makes it again', () => {
  /* changed 25 Nov 2026: + font, colour and alignment, only when set (older finished videos keep their key) */
  /* changed 29 Nov 2026: the title on screen (when on) is part of the made video too, so changing it makes the video again */
  assert.match(js, /function ckey\(c\) \{ var k = \[c\.start, c\.end, c\.text, c\.x, c\.y, c\.size, c\.look\]; if \(c\.font \|\| c\.color \|\| c\.align\) k\.push\(c\.font \|\| '', c\.color \|\| '', c\.align \|\| ''\); if \(titleOn\(\)\) k\.push\('T', String\(st\.title\.text\)\.trim\(\), st\.title\.col \|\| ''\); return JSON\.stringify\(k\); \}/);
  assert.match(js, /function got\(i\) \{ var c = st\.sess && st\.sess\.clips\[i\], m = made\[i\]; return c && m && m\.k === ckey\(c\) \? m\.b : null; \}/);
  assert.doesNotMatch(js, /share\(\[fileOf\(made\[/); assert.doesNotMatch(js, /fileOf\(made\[i\]/);
  /* changed 10 Dec 2026 (owner message 13: one Studio screen ...): one part saves only its own made video */
  assert.match(js, /var gb = got\(i\); if \(gb\) return share\(\[fileOf\(gb, i\)\]\)/);
  assert.match(js, /if \(MADE\[rid\]\) delete MADE\[rid\]\[i\]; keep\(\);/, 'a new text drops the old made video');
});
test('saved videos go to the Used folder (a recipe, not a file) and can be saved again; Fill texts makes new ones', () => {
  /* changed 25 Nov 2026 (Emmanuel: "it shouldn't just start generating ... pick one by one which one I want to save ... resize them all ... a check mark"): no separate Used folder; a saved part shows ✓ Saved, and the log stays a small recipe list */
  assert.match(js, /function markUsed\(idxs\)/); assert.match(js, /st\.used\.unshift\(\{roll: st\.sess\.id, k: k, t: tk, ts: now, c: JSON\.parse\(JSON\.stringify\(c\)\)\}\)/);
  assert.doesNotMatch(js, /data-vm="uopen"/);
  /* changed 10 Dec 2026 (owner message 13: one Studio screen ...): a saved part shows a small ↓ Saved mark on its tile; saving never feeds the AI's taste (only ♥ does) */
  tri(home, 'savedT'); assert.match(home, /\(v && v\.isSaved\(i\) \? '<span class="st-saved" title="' \+ esc\(t\('savedT'\)\) \+ '">'/);
  const mu = js.slice(js.indexOf('function markUsed'), js.indexOf('\n', js.indexOf('function markUsed'))); assert.doesNotMatch(mu, /StudioAcc\.like\(/);
  assert.doesNotMatch(js, /bPut\([^)]*made/, 'made videos are never stored');
});
test('making videos never hangs silently: when the phone blocks it, a clear button asks for one tap; the status says "x / y done"', () => {
  assert.match(js, /function \(\) \{ qErr = 1; delete WANT1\[rid \+ ':' \+ i\]; S\.toast\(t\('vidFail'\)\); \}\)/);   /* changed 2 Dec 2026, night: a failed video someone asked to save says so */
  /* changed 10 Dec 2026 (owner message 13: one Studio screen ...): no separate "tap to make" button: Save (one part or all) is the tap that clears a stuck queue */
  assert.match(js, /qErr = 0; CRASHED = false; TAPPED = true; unlock\(\); setTimeout\(queue, 60\);/); assert.match(js, /TAPPED = true; unlock\(\); MK = \{k: s0\.ready \+ 1, n: s0\.n\};/);
  assert.match(js, /D\.addEventListener\('touchend', unlock, true\); D\.addEventListener\('click', unlock, true\);/);
  assert.match(home, /making: \['Making \{k\} of \{n\}…', 'Mache \{k\} von \{n\}…', 'Creando \{k\} de \{n\}…'\]/); assert.doesNotMatch(js, /Getting your clips ready/);
  assert.match(js, /idle = new Promise/, 'Save waits for the background maker (one video player)');
  assert.match(home, /if \(k === 'save' \|\| k === 'make' \|\| k === 'pc'\) \{ var sb = MAIN\.querySelector\('\.st-saveall'\); if \(sb\) sb\.outerHTML = saveHTML\(\); else soon\(\); return; \}/, 'the button follows the maker');
});
/* 24 Nov 2026, night (Emmanuel: "the video ... stopping every like 2 seconds, stopping, moving, stopping ... like a video with a bad
   connection ... I just posted a video and I didn't even notice"). Checked in Chromium: a 13 s part came out as 390 frames, every gap
   exactly 1/30 s, all 390 frames different (ffprobe + framemd5). */
test('videos are built frame by frame on exact 1/30 s timestamps (WebCodecs + MP4), not screen-recorded in real time', () => {
  assert.match(js, /function wcOK\(\) \{ return !!\(W\.VideoEncoder && W\.VideoFrame/);
  /* changed 25 Nov 2026: + the B-roll (rid) */ assert.match(js, /if \(!wcOK\(\)\) return renderRec\(c, onP, rid\);/, 'older phones keep the recorder');
  assert.match(js, /new W\.VideoFrame\(cv, \{timestamp: Math\.round\(k \* 1e6 \/ FPS\), duration: Math\.round\(1e6 \/ FPS\)\}\)/);
  assert.match(js, /v\.requestVideoFrameCallback\(tick\)/); assert.match(js, /if \(enc\.encodeQueueSize > 6\) \{ v\.pause\(\);/, 'waits for the encoder instead of dropping frames');
  assert.match(js, /sc\.src = '\.\.\/vendor\/mp4-muxer-5\.1\.3\.js'/);
  const v = R('vendor/mp4-muxer-5.1.3.js'); assert.match(v, /^\/\*! mp4-muxer 5\.1\.3/); assert.match(v, /var Mp4Muxer = \(\(\) => \{/);
  assert.ok(fs.existsSync(path.join(__dirname, '..', 'vendor', 'mp4-muxer-5.1.3.LICENSE.txt')));
});
/* 24 Nov 2026, night (Emmanuel: "I changed the text size, and the one that it saved or generated is not the one that I chose"): the
   editor drew the text with CSS, the video with a canvas, in another font, so lines broke differently. Checked in Chromium: editor and
   a frame of the saved file are the same, line for line. */
test('the editor shows the text drawn by the same drawText() and font as the saved video', () => {
  /* changed 10 Dec 2026 (owner message 13: one Studio screen ...): the Part page's preview is the engine's drawPart(), which calls drawText() */
  assert.match(home, /function partDraw\(\) \{ var cv = D\.getElementById\('stPcv'\), v = VM\(\); if \(cv && v && PARTI >= 0\) v\.drawPart\(cv, PARTI\); \}/);
  assert.match(js, /if \(c\.text\) drawText\(x, o && o\.text != null \? Object\.assign\(\{\}, c, \{text: o\.text\}\) : c, w, h\);/);
  /* changed 25 Nov 2026: the part's own font (Instagram-style toolbar) */ assert.match(js, /ctx\.font = fontOf\(c, fs\);/);
  assert.doesNotMatch(js + home, /vm-text ghost/, 'no CSS copy of the words');
});
/* 24 Nov 2026, night (Emmanuel: "why is it that a done video, I have to always click on make video? This is already done ... isn't
   there a better, faster way to get these videos, especially with the ones that are done?") */
test('finished videos are kept on the phone (one per part) and survive closing the app; the editor button shows the live state', () => {
  assert.match(js, /W\.indexedDB\.open\('lowi-studio', 2\)/); assert.match(js, /if \(!d\.objectStoreNames\.contains\('made'\)\) d\.createObjectStore\('made', \{keyPath: 'id'\}\);/);
  assert.match(js, /st = x\.objectStore\(store \|\| 'broll'\)/, 'the made videos go into their own store');
  /* changed 25 Nov 2026 (one queue for every B-roll): */ assert.match(js, /mm\[i\] = \{b: blob, k: snap0\}; mPut\(rid, i, mm\[i\]\);/); /* updated 10 Dec 2026 (Studio phase 6, camera-first screen): the shelf is read without blobs (bMeta) and only the open roll's videos load, the iPhone crash fix */ assert.match(js, /function loadRolls\(\) \{ return bMeta\(\)\.then\(/);
  assert.match(js, /var bDel = function \(id\) \{[^\n]*mDelRoll\(id\)/, 'deleting a B-roll deletes its videos');
  /* changed 10 Dec 2026 (owner message 13: one Studio screen ...): the one Save all button says Making k of n, then Save n to your phone */
  assert.match(home, /var lbl = s\.making \? t\('making', \{k: s\.k, n: s\.n\}\) : s\.ready >= s\.n \? t\('share', \{n: s\.n\}\) : t\('saveAll', \{n: s\.n\}\);/);
  /* changed 25 Nov 2026 (one queue for every B-roll): */ assert.match(js, /JOBS = jobsLeft\(\);   \/\* finished ones leave the list \*\//);
  assert.doesNotMatch(js, /requeue\(/, 'moving or resizing never starts making a video');
  assert.match(js, /var MAXW = 2 \* Math\.min\(0\.5 - SAFE\.l, SAFE\.r - 0\.5\) \* 0\.97;/, 'opening a finished part does not nudge it (that made it again)');
});
/* 24 Nov 2026, night (Emmanuel: "You broke my app? Nothing is working after closing & opening", black screen) */
test('nothing is made in the background before a tap in this visit; a visit that died while making a video does not start again by itself', () => {
  assert.match(js, /try \{ CRASHED = !!localStorage\.getItem\(BUSY\); localStorage\.removeItem\(BUSY\); \} catch \(e\) \{ \}/);
  /* changed 25 Nov 2026 (one queue for every B-roll): */ assert.match(js, /if \(!TAPPED \|\| qRun \|\| qErr \|\| qHold \|\| !canMake\(\)\) return;/);
  assert.match(js, /qErr = CRASHED \? 1 : 0,/); assert.match(js, /busyOn\(\); var done = function \(x\) \{ busyOff\(\); return x; \}/);
  assert.match(js, /var cv = CV \|\| \(CV = D\.createElement\('canvas'\)\);/, 'one canvas for every video');
});
/* 24 Nov 2026, night (Emmanuel: "there's a bug here, it keeps flickering ... think of my workflow ... What happens if I do this 10 times,
   20 times, 30 times? How will it look organized in there? Can the ones that have been already used be tucked in somewhere else ...
   conveniency is the most important thing"). Checked in Chromium: upload -> texts by themselves; 4 s idle -> 0 redraws, no page jump;
   Save -> parts to "✓ Used · 3" (folded); Fill again -> 3 new parts, Used stays 3; a used video is made again and saved on its own. */
test('the B-rolls panel never redraws in a loop and never moves the page', () => {
  /* changed 25 Nov 2026 (one queue for every B-roll): */ assert.match(js, /var j = JOBS\[0\]; if \(!j\) return;/, 'nothing left: no redraw, no new round');
  /* changed 10 Dec 2026 (owner message 13: one Studio screen ...): home.js paints at most once a frame, keeps the scroll, and a new picture only redraws the canvases */
  assert.match(home, /function soon\(\) \{ if \(!PEND\) PEND = \(W\.requestAnimationFrame \|\| setTimeout\)\(paint\); \}/);
  assert.match(home, /var y = W\.scrollY, m = mode\(\)/); assert.match(home, /W\.scrollTo\(0, y\); paintGo\(\);/);
  assert.match(home, /if \(k === 'frame'\) \{ drawTiles\(\); partDraw\(\); return; \}/);
  /* changed 10 Dec 2026 (review of owner message 13: at 320x568 a finished Write left every part under the dock): the page moves once,
     at the end of a Write the person started, only when the first row of parts is hidden; never in a redraw */
  const sp = home.slice(home.indexOf('  function showParts() {'), home.indexOf('  /* ↻ in the Spoken camera'));
  assert.doesNotMatch(home.replace(sp, ''), /scrollIntoView/);
  assert.match(sp, /if \(g\.getBoundingClientRect\(\)\.top <= lim\) return;/);
  assert.strictEqual((home.match(/setTimeout\(showParts, 450\)/g) || []).length, 1, 'called from runDone only');
  assert.doesNotMatch(home.slice(home.indexOf('function paint() {'), home.indexOf('function soon()')), /showParts/);
  assert.match(js, /if \(FR\.id === key && ss\.clips\.every\(function \(_c, k\) \{ return FR\[k\]; \}\)\) return;/);
});
test('workflow: a new B-roll gets its texts by itself; text language on the panel; each part says Ready', () => {
  /* changed 25 Nov 2026 (Emmanuel: "it shouldn't just start generating ... pick one by one which one I want to save ... resize them all ... a check mark"): no texts by themselves any more: a new B-roll shows a spinner, is cut, and waits for ✨ New texts */
  assert.doesNotMatch(js, /autoFill\(/);
  /* changed 10 Dec 2026 (owner message 13: one Studio screen ...): a B-roll in the row picks it; adding one never calls the AI; Texts in is on About you; an empty part says "No text yet" */
  assert.match(home, /if \(k === 'roll'\) \{ if \(v && v\.pick\(b\.dataset\.id\)\) paint\(\); return; \}/);
  const af = js.slice(js.indexOf('function addFiles'), js.indexOf('function acc()')); assert.doesNotMatch(af, /S\.ai\(|LV\.|write\(/);
  tri(home, 'textsIn'); assert.match(home, /data-ab="lang" data-l="' \+ l \+ '"/);
  tri(home, 'emptyTile'); assert.match(home, /\(txt \? '' : '<span class="st-empty-t">' \+ esc\(c\.why && c\.why\.kept \? C\.w\('keptTile', L\) : t\('emptyTile'\)\) \+ '<\/span>'\)/); /* changed 10 Dec 2026 (review of owner message 13): a part the Editor passed nothing for says so */
});
test('used videos are folded under "✓ Used · n", grouped by day, and made again on their own without touching the new parts', () => {
  /* changed 25 Nov 2026 (Emmanuel: "it shouldn't just start generating ... pick one by one which one I want to save ... resize them all ... a check mark"): the Used folder and its day groups are gone ("I don't know if the today and yesterday thing is smart"); each B-roll cover says how many you saved and when */
  assert.doesNotMatch(js, /data-vm="utog"/); assert.doesNotMatch(js, /<h5 class="vm-day">/);
  /* changed 10 Dec 2026 (owner message 13: one Studio screen ...): a saved part carries the small saved mark on its own tile */
  assert.match(home, /'<span class="st-saved" title="'/); assert.match(js, /isSaved: function \(i\) \{ var ss = sess\(\); return !!\(ss && isUsed\(ss\.clips\[i\]\)\); \}/);
  assert.doesNotMatch(js, /Object\.assign\(st\.sess\.clips\[j\]/, 'a saved recipe is never written over a part');
});
test('the B-roll cover is replaced by the first part\'s picture (the upload cover is often black on iPhones)', () => {
  assert.match(js, /if \(i === 0 && !r\.tf\) \{ r\.thumb = FR\[0\]; r\.tf = 1; bPut\(r\)/);
});
/* 25 Nov 2026 (Emmanuel: "I can click on the playlist that I want the knowledge to go from ... pick one by one which one I want to save
   ... resize them all ... a joystick ... it also saves my size and my positioning preference ... I don't see any loading ... how does it
   learn from the viral text in the playlists ... I don't want this to become a guessing game"). Checked in Chromium: upload -> spinner,
   no AI call; New texts without a playlist -> asks for one; with it -> the playlist's text on screen goes to the AI; nothing is made by
   itself; untick one -> "Make 2 videos" -> "Save 2" -> 2 files, both ✓ Saved, cover "✓ 2 · Today"; size 30 + ↓ moves all three and is
   remembered, the ✓ stays; ↻ asks for one text. */
test('the AI learns from the playlist\'s text on screen (the viral text itself), not only hooks and spoken words', () => {
  /* changed 10 Dec 2026 (owner message 13: one Studio screen ...): each example carries its text on screen (live-core exOf); for B-rolls the ones with a text on screen come first */
  assert.match(lc, /fmt: String\(x\.onscreen \|\| x\.screen \|\| ''\)\.trim\(\) \? 'text' : 'talk', screen: trim\(x\.onscreen \|\| x\.screen \|\| '', 600\)/);
  assert.match(lc, /: !!String\(x\.onscreen \|\| x\.screen \|\| ''\)\.trim\(\); \};/); assert.match(live, /return \{screen: String\(e\.screen \|\| ''\)\.slice\(0, 500\), hook: e\.hook \|\| '',/);
  const p = LC.poolOf({}, [{id: 'a', views: 900, hook: 'spoken only'}, {id: 'b', views: 10, onscreen: 'a viral text'}], 'broll');
  assert.deepStrictEqual(p.map(x => x.id), ['b', 'a'], 'the text-on-screen example first for B-rolls');
  /* changed 9 Dec 2026: the writer (write.ts) reads each example's text on screen with its own line breaks */
  const w = R('supabase/functions/studio-ai/write.ts');
  assert.match(w, /const s = one\(unslash\(String\(\(e && \(e\.screen \|\| e\.hook\)\) \|\| ""\)\), 500\)/); assert.match(w, /"Example " \+ \(i \+ 1\) \+ ":\\n" \+ e/);
  assert.match(w, /Study them: how the first words hook/); assert.match(w, /Do not copy or lightly reword an example/);
});
/* changed 25 Nov 2026 (Emmanuel: "inspo as default knowledge"): no playlist is needed any more; with none picked the AI learns from Inspo */
test('texts are written only on a tap, for the ticked parts or one part (↻); Inspo is the default knowledge', () => {
  /* changed 10 Dec 2026 (owner message 13: one Studio screen ...): the gold button writes EVERY part (saved ones too: generating replaces), 12 per run; ↻ on a part writes that one */
  assert.match(home, /var r = rid\(\), cs = parts\(\), all = cs\.map\(function \(c, i\) \{ return \{id: r \+ ':' \+ i, sec: c\.sec \|\| Math\.round\(c\.end - c\.start\) \|\| 7, text: c\.text \|\| '', i: i\}; \}\);/);
  assert.match(home, /for \(var k = 0; k < all\.length; k \+= 12\) QUEUE\.push\(all\.slice\(k, k \+ 12\)\);/);
  assert.match(home, /targets: \[\{id: r \+ ':' \+ i, sec: c\.sec \|\| 7, text: c\.text \|\| '', i: i\}\]/);
  assert.doesNotMatch(js + home, /data-vm="tsel"|selIdx/, 'no ticks on the tiles');
});
test('🎬 Make only for the ticked parts, then 📲 Save; saved parts show ✓ Saved and keep it when moved or resized', () => {
  /* changed 10 Dec 2026 (owner message 13: one Studio screen ...): Save all makes every part with a text that has no matching video, then one share sheet */
  assert.match(js, /need = s0\.idx\.filter\(function \(i\) \{ return !got\(i\); \}\);/);
  assert.match(home, /if \(s\.ready >= s\.n\) return v\.saveAll\(\)\.then\(function \(\) \{ soon\(\); \}\);\n\s+v\.makeAll\(\)/);
  assert.match(js, /function tkey\(c\) \{ return JSON\.stringify\(\[c\.start, c\.end, String\(c\.text \|\| ''\)\.trim\(\)\]\); \}/);
  tri(home, 'saveAll'); assert.doesNotMatch(js, /k === 'makeSel'|k === 'saveSel'/);
});
test('one size and one joystick for all texts, kept in the safe zone and remembered for new parts', () => {
  /* changed 10 Dec 2026 (owner message 13: one Studio screen ...): A− / A+ and the drag on the Part page count for every part (no joystick arrows) */
  assert.match(home, /data-p="smaller" aria-label="' \+ esc\(t\('smaller'\)\) \+ '">A−<\/button>/); assert.match(home, /data-p="bigger" aria-label="' \+ esc\(t\('bigger'\)\) \+ '">A\+<\/button>/);
  assert.match(home, /v\.pref\(\)\.size = s; v\.look\(function \(q\) \{ q\.size = s; \}\);/); assert.match(home, /v\.look\(function \(q\) \{ q\.x = x; q\.y = y; \}\);/);
  assert.match(js, /function allSet\(fn\) \{ if \(!st\.sess\) return; st\.sess\.clips\.forEach\(function \(c\) \{ fn\(c\); clampClip\(c\); \}\);/);
  assert.match(js, /x: st\.pref\.x, y: st\.pref\.y, size: st\.pref\.size, look: st\.pref\.look/);
  assert.match(js, /function clampClip\(c\)/); assert.doesNotMatch(home, /data-vm="amv"/);
});
test('previews are drawn by the video\'s own drawText(); an upload shows a spinner; making never hangs silently', () => {
  /* changed 10 Dec 2026 (owner message 13: one Studio screen ...): the tiles are canvases drawn by the engine's drawPart(); the spinner sits in the B-roll row */
  assert.match(js, /if \(c\.text\) drawText\(x, o && o\.text != null/); assert.match(home, /<canvas width="228" height="406" aria-hidden="true"><\/canvas>/);
  assert.match(home, /querySelectorAll\('\.st-tile canvas'\)\.forEach\(function \(cv\) \{ var i = \+cv\.closest\('\.st-tile'\)\.dataset\.i; v\.drawPart\(cv, i\); \}\);/);
  assert.match(home, /\(add \? '<span class="st-rt st-rt-wait" role="listitem" aria-label="' \+ esc\(t\('adding'\)\) \+ '"><i class="st-spin" aria-hidden="true"><\/i><\/span>' : ''\)/);
  assert.match(js, /if \(Date\.now\(\) - lastT > 12000\) \{ clearInterval\(wd\); fail\(new Error\('stall'\)\); \}/);
});
/* 25 Nov 2026 (Emmanuel: "I want to be able to edit my core up here, my style ... select a new style or type in a new style, and the old
   style is then unselected ... different styles for my different accounts. And don't make things ... longer to scroll ... swipe right to
   see the rest of the playlist names"). Checked in Chromium: playlists in one row; + New style "Second account" becomes ✓ and is the
   bio sent to the AI; tapping "My style" switches back. */
test('styles: several per account, one picked (✓), tap again to edit, ＋ to add; the picked one is what the AI writes with', () => {
  /* changed 10 Dec 2026 (owner message 13: one Studio screen ..., §5.11 "My style (named styles) → About you (one text)"): each account
     has one text, HOW YOU WRITE on About you, filled once from the picked style; a second account is a second voice */
  const a = R('studio/accounts.js');
  assert.match(a, /if \(typeof a\.about !== 'string'\) \{ var sel = Array\.isArray\(a\.styles\) \? a\.styles\.filter\(function \(x\) \{ return x && x\.id === a\.styleId; \}\)\[0\] \|\| a\.styles\[0\] : null; a\.about = String\(\(sel && sel\.text\) \|\| a\.style \|\| ''\)\.slice\(0, 4000\); \}/);
  assert.match(home, /field\('abAbout', t\('howWrite'\), a\.about \|\| '', t\('howWritePh'\), \{area: true, rows: 6\}\)/); tri(home, 'howWrite');
  assert.doesNotMatch(js + a, /styleDlg|function styleList/, 'no style list to pick from');
});
test('the style and playlist rows swipe sideways instead of stacking (the page stays short)', () => {
  /* changed 10 Dec 2026 (owner message 13: one Studio screen ...): the one sideways row left is the B-roll row; style and playlist rows are gone */
  assert.match(css, /\.st-strip\{display:flex;gap:8px;overflow-x:auto;/);
  assert.doesNotMatch(R('studio/index.html') + js, /vm-plc/);
});
/* 25 Nov 2026 (Emmanuel: "wouldn't it make sense to have the default just be the AI learning from the inspo ... inspo as default knowledge
   and the playlist as selective ones"; "sometimes it doesn't work. I have to click on it 3 times or 4 times") */
test('the AI learns from the account\'s Inspo by default (⭐ Inspo first in the row); a playlist is the specific choice', () => {
  /* changed 10 Dec 2026 (owner message 13: one Studio screen ..., §5.11 "Learn from → the planner picks"): no setting; the pool is your
     best videos, then your Inspo pins, then the Swipe file by views; "like @x" in the wish narrows it */
  const p = LC.poolOf({inspo: ['pin'], myViral: [{id: 'own', onscreen: 'mine'}]}, [{id: 'big', views: 5e6, onscreen: 'big text'}, {id: 'pin', views: 3, onscreen: 'pinned text'}], 'broll');
  assert.deepStrictEqual(p.map(x => x.id), ['own', 'pin', 'big']);
  assert.doesNotMatch(js + home, /pickPl|autoIds|setAuto/, 'no playlist to pick');
});
test('a failed AI call in Studio tries again by itself twice, except for answers that cannot change', () => {
  const h = R('studio/index.html');
  assert.match(h, /function ai\(payload, n\) \{/); assert.match(h, /again = n < 2 && !\/\^\(limit\|bad_link\|bad_request\|owner_only\|too_long\|members_only\|sign_in\|connect_first\|stopped\|app_old\|yt_unreadable\|bad_lang\|no_examples\|helper_failed\|helper_full\|helper_day\|share_used\|busy\|unreadable\)\$\/\.test\(m\);/);   /* 30 Dec 2026: what the person's own assistant said is an answer too; evening: so is today's share being used up, and busy (every model was asked by then) */
  assert.match(h, /setTimeout\(r, n \? 4000 : 1500\)/);
});
/* 25 Nov 2026 (Emmanuel: "it said saved ... But now it tells me there's no place where I could click save all videos ... Now I had to click
   on make videos again, and now I feel like it's restarting"). Checked in Chromium: after Save -> "📲 Save 3 again" at once (3 files
   again), chips "✓ Saved · 📲"; A+ -> Size 24 -> 26 and the bar says Make (the texts changed). */
test('when every part is saved, all are ticked and the button says "Save N again"; nothing needs making again', () => {
  /* changed 10 Dec 2026 (owner message 13: one Studio screen ...): when every video is made the button says "Save n to your phone" and shares at once */
  assert.match(js, /saved: idx\.length > 0 && idx\.every\(function \(i\) \{ return isUsed\(ss\.clips\[i\]\); \}\)/);
  assert.match(home, /share: \['Save \{n\} to your phone', '\{n\} aufs Handy sichern', 'Guardar \{n\} en tu móvil'\]/);
  assert.match(js, /ready: idx\.filter\(function \(i\) \{ return got\(i\); \}\)\.length/);
});
test('all texts are resized with A− / A+ buttons, not a slider a scroll could move by accident', () => {
  assert.doesNotMatch(js + home, /id="vmAsz"|type="range"/);
  /* changed 10 Dec 2026 (owner message 13: one Studio screen ...): the buttons are on the Part page's LOOK */
  assert.match(home, /if \(k === 'smaller' \|\| k === 'bigger'\) \{ var s = Math\.max\(14, Math\.min\(40, \(c\.size \|\| 24\) \+ \(k === 'bigger' \? 2 : -2\)\)\);/);
  tri(home, 'smaller'); tri(home, 'bigger');
});
/* 25 Nov 2026 (Emmanuel: "I went to a different B-roll to save those ... is it now still showing me that it's saving the older stuff on the
   other B-roll? ... I should be able to multi-work, on all B-rolls"). Checked in Chromium with two B-rolls: Make on the first, switch,
   Make on the second -> one line "Making a video for the 0:30 B-roll · 40% · 6 left", the first cover "🎬 3 · 18%"; both end on "📲 Save 3". */
test('one queue for every B-roll: jobs carry their B-roll, making goes on while you switch, covers and a top line say what is left', () => {
  assert.doesNotMatch(js, /\bWANT\b/, 'the old list held only part numbers');
  /* changed 10 Dec 2026 (owner message 13: one Studio screen ...): a one-part save jumps the queue with its B-roll; the screen reads making() */
  assert.match(js, /function madeOf\(rid, i\)/); assert.match(js, /JOBS\.unshift\(\{r: rid, i: i\}\)/);
  assert.match(js, /render\(c, function \(pc\) \{[\s\S]{0,400}\}, rid\)/, 'made from its own B-roll');
  assert.match(js, /var r = roll\(rid \|\| st\.sess\.id\); if \(!r\) return rej\(new Error\('norec'\)\);/);
  assert.match(js, /return JOBS\.filter\(function \(j\) \{ return \(!rid \|\| j\.r === rid\)/); assert.match(js, /making: function \(\) \{ return \{run: qRun, roll: qRoll, i: qNow, pc: qPc\}; \}/);
});
/* 25 Nov 2026 (Emmanuel: "I'm trying to change the text manually ... it's buggy ... I can't even see my video or where the text is ...
   Keep snapping back or snapping out"). Checked in Chromium: typing for 8 s while a video was being made -> the same text box, still
   focused, every word kept; typing mode on, bottom bar hidden. */
test('the editor is never redrawn from the background; typing shrinks the video above the keyboard; no AutoFill on the text box', () => {
  /* changed 10 Dec 2026 (owner message 13: one Studio screen ...): the Part page is its own page; the background only redraws its
     canvas, never its field; a new AI text fills the field only when you are not typing in it */
  assert.match(home, /if \(k === 'text' && PARTI >= 0\) \{ partDraw\(\); \}/); assert.match(home, /MAIN\.innerHTML = h;/);
  assert.match(home, /if \(pt && D\.activeElement !== pt\) pt\.value = d\.text;/);
  assert.match(home, /<textarea id="stPtx" class="ld-field st-ptext" name="st-onscreen-text" autocomplete="off"/);
  assert.doesNotMatch(js, /startInline|vm-typing/);
});
/* 25 Nov 2026 (Emmanuel: "you made an extra box for it ... on Instagram or on TikTok, I can edit the text on the B-roll ... when you're about
   to post a story"). Checked in Chromium: a tap on the text opens typing on the video (focused, its words in it), typed words are kept
   after Done, a drag of 60 px moves the text (y 0.42 -> 0.54) without opening typing. */
test('typing happens on the video: a tap types, a move drags, Done ends; no box under the video', () => {
  /* changed 10 Dec 2026 (owner message 13: one Studio screen ..., Part page "text field, edited in place"): a tap on the preview
     opens the keyboard in the field right under it, a move drags; no Done button, no layer over the video */
  assert.match(home, /if \(!moved\) \{ if \(e && e\.type === 'pointerup'\) try \{ tx\.focus\(\); \} catch \(x3\) \{ \} return; \}/);
  assert.doesNotMatch(js, /id="vmIn"|id="vmDone"|id="vmTx"/);
  tri(home, 'textPh');
});
/* 25 Nov 2026 (Emmanuel, showing Instagram's story text editor: "This is exactly how it should feel when editing a text manually or moving
   it"). Checked in Chromium: tap the text -> toolbar and size slider show, the keyboard stays; Aa -> serif, box on, colour x3 -> pink,
   slide up -> size 40, a new paragraph gets its own box; Done keeps it all and remembers it for new parts. */
test('Instagram-style text editing: toolbar above the keyboard (font, colour, alignment, box) and a size slider on the left edge', () => {
  /* changed 10 Dec 2026 (owner message 13: one Studio screen ..., §5.11): LOOK on the Part page is Plain | Box and A− / A+; a font,
     colour or alignment chosen before still draws (and new parts keep it) */
  assert.match(home, /'<p class="ld-label">' \+ esc\(t\('look'\)\) \+ '<\/p><div class="ld-seg" role="tablist">' \+ \['plain', 'box'\]/);
  assert.match(home, /if \(k === 'plain' \|\| k === 'box'\) \{ v\.pref\(\)\.look = k; v\.look\(function \(q\) \{ q\.look = k; \}\);/);
  assert.match(js, /var FORDER = \['sf', 'serif', 'round', 'mono', 'cond'\], COLORS = \['#ffffff', '#000000',/);
  assert.match(js, /st\.pref\.font \? \{font: st\.pref\.font\} : \{\}, st\.pref\.color \? \{color: st\.pref\.color\} : \{\}/, 'remembered for new parts');
  assert.doesNotMatch(js, /id="vmTbar"|id="vmVsz"/); for (const k of ['look', 'plain', 'box']) tri(home, k);
});
test('the video draws what the editor shows: the part\'s font, colour, alignment and one box per paragraph; while typing the drawing is the preview', () => {
  assert.match(js, /if \(c\.look === 'box'\) \{\s*var px = fs \* 0\.35, fg = isLight\(col\) \? '#000' : '#fff', i = 0;/);
  assert.match(js, /while \(j < ls\.length && ls\[j\]\.p === ls\[i\]\.p\)/, 'a box per paragraph');
  /* changed 10 Dec 2026 (owner message 13: one Studio screen ...): while typing, the preview redraws from the field (350 ms after the last key) with the video's own drawing */
  /* changed 10 Dec 2026 (review of owner message 13): your own words clear a "nothing passed" why and the why row is redrawn */
  assert.match(home, /tm = setTimeout\(function \(\) \{ v\.setText\(r, i, val, own\(\)\); partDraw\(\); partWhy\(\); \}, 350\);/);
  assert.match(js, /renderWC[\s\S]*cover\(ctx, v, W0, H0\); drawText\(ctx, c, W0, H0\);/);
});
/* 25 Nov 2026 (Emmanuel: "this still feels wonky and wiggly ... when I open it, the whole thing just disappears. With Instagram, we get a full
   screen ... it's fixed"). Checked in Chromium: typing opens a layer at top 0, full height, page scroll 0, text box inside it. */
test('typing opens a fixed full-screen layer that follows the visible area; no zoom; text above the keyboard while typing', () => {
  /* changed 10 Dec 2026 (owner message 13: one Studio screen ...): a part opens a full page (pages.js) with the round Back; the field sits
     right under the preview, so it is already above the keyboard; no zoom */
  assert.match(home, /P\.push\('part', \{title: t\('partT', \{k: i \+ 1, s: sec\}\), html: html, cls: 'st-partpg'/); tri(home, 'partT');
  const h = R('studio/index.html'); assert.match(h, /maximum-scale=1/);
  assert.doesNotMatch(h + css, /html\.vm-fs-on|\.vm-fs\{/); assert.doesNotMatch(js, /fs\.className = 'vm-fs'/);
  assert.match(R('studio/pages.js'), /W\.StudioPages = \{push: push, close: close, back: back,/);
});

/* 1 Dec 2026 (Eman: "We have two menu bars ... Is that necessary?") */
test('Studio profile has one menu row: no icon tabs; Clip, Spoken and Inspo circles switch the view and the open one is lit', () => {
  const a = R('studio/accounts.js'), h = R('studio/index.html');
  assert.doesNotMatch(a, /class="ig-tabs"/, 'the second bar is gone');
  assert.doesNotMatch(h, /\.ig-tabs\{/, 'its CSS is gone');
  /* changed 9 Dec 2026 (one profile, DECISIONS.md "9 Dec 2026: the Studio is one profile"): no circles at all: one profile, one main button, one small chat button */
  assert.doesNotMatch(a, /class="ig-h/); assert.doesNotMatch(a, /\['make', '🎬'/); assert.doesNotMatch(a, /\['spokenrec', '🎙'/);
  /* changed 10 Dec 2026 (owner message 13: one Studio screen ...): one segmented control, On-screen text | Talking, and no chat button */
  assert.doesNotMatch(a + h, /id="oneAct"|id="oneStrip"|\.ig-h\.on span/);
  assert.match(home, /'<div class="ld-seg st-seg" role="tablist" aria-label="' \+ esc\(t\('segAria'\)\) \+ '">' \+ \[\['broll', 'segA'\], \['talk', 'segB'\]\]/);
});

/* 2 Dec 2026, night (Emmanuel: "I want to individually be able to save a B roll, because it seems like that save button isn't even working.
   Oh, it saves all."): one part saves on its own from the grid and from For You, with the words of Spoken's Bild speichern */
test('B-roll: Save video saves one part by itself, from the grid and For You; Save all stays', () => {
  for (const k of ['vidShared', 'vidDl', 'vidFail', 'vidReady']) assert.match(js, new RegExp('\\b' + k + ": \\['[^']+', '[^']+', '[^']+'\\]"), k);
  /* changed 10 Dec 2026 (owner message 13: one Studio screen ...): ↓ Save on the Part page saves that part; Save all stays under the grid */
  assert.match(home, /save: \['Save', 'Sichern', 'Guardar'\]/); assert.match(home, /if \(k === 'save'\) \{ tx\.blur\(\); return v\.saveOne\(i\); \}/);
  assert.match(js, /var gb = got\(i\); if \(gb\) return share\(\[fileOf\(gb, i\)\]\)/, 'a made part shares only its own video');
  assert.match(js, /qErr = 0; CRASHED = false; TAPPED = true; unlock\(\); setTimeout\(queue, 60\); S\.toast\(t\('vfMaking'\)\)/, 'a stuck queue no longer leaves Save on Making… forever');
  assert.match(js, /if \(e && e\.name === 'AbortError'\) return false; if \(e && e\.name === 'NotAllowedError'\) return dl\(\);/, 'a refused share downloads');
  assert.match(home, /if \(k === 'saveall'\) return saveAll\(\);/);
  const idx = fs.readFileSync(path.join(__dirname, '..', 'studio', 'index.html'), 'utf8');
  /* changed 10 Dec 2026 (owner message 13: one Studio screen ...): v=29, the Save all button's look lives in st.css */
  /* updated 10 Dec 2026 (Studio phase 6, camera-first screen): v31, 27 Dec 2026 v32 (blob) */ assert.match(idx, /video-machine\.js\?v=33/); assert.match(css, /\.st-saveall\{margin-top:14px;min-height:50px\}/);
});
