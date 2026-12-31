/* 10 Dec 2026, redesign phase 6: the Studio is one camera screen (studio/cam.js, studio/cam.css); the owner's private tools moved to
   the owner page (studio/owner.html = studio/?owner); the iPhone crash (every B-roll blob read at open) is fixed by lazy reads. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const R = path.join(__dirname, '..', 'studio');
const read = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const HTML = read('index.html'), CAM = read('cam.js'), CSS = read('cam.css'), VM = read('video-machine.js'), HOME = read('home.js'), SPK = read('spoken.js');

function runCam(search, store) {
  const ls = Object.assign({}, store || {});
  const replaced = [];
  const W = {
    STUDIO: {L: 'en', esc: (s) => String(s), owner: () => false},
    /* 12 Dec 2026: the camera needs its two pure parts (studio/index.html loads them right before cam.js) */
    StudioCamLayers: require('../studio/cam-layers.js'), StudioCamCore: require('../studio/cam-core.js'),
    navigator: {userAgent: ''},
    localStorage: {getItem: (k) => (k in ls ? ls[k] : null), setItem: (k, v) => { ls[k] = String(v); }},
    location: {search, replace: (u) => replaced.push(u)},
    addEventListener() {},
  };
  const D = {readyState: 'complete', addEventListener() {}};
  vm.runInNewContext(CAM, {window: W, document: D, setTimeout: () => 0, Object, JSON, Math, String, Promise});
  return {W, replaced};
}

test('studio/index.html loads cam.css after st.css and cam.js right before home.js', () => {
  assert.match(HTML, /<link rel="stylesheet" href="st\.css[^"]*">\s*(?:<!--[\s\S]*?-->\s*)?<link rel="stylesheet" href="cam\.css\?v=\d+">/);
  const c = HTML.indexOf('<script src="cam.js?v='), h = HTML.indexOf('<script src="home.js?v=');
  assert.ok(c > 0 && h > c, 'cam.js must load before home.js so home.js can see StudioCam.on()');
  assert.ok(HTML.indexOf('<script src="live.js?v=') < c, 'cam.js uses StudioLive, so live.js loads first');
});

test('the camera screen is on by default, off with the flag, and the owner page / shared Swipe-file links keep the old screen', () => {
  assert.strictEqual(runCam('', {}).W.StudioCam.on(), true);
  assert.strictEqual(runCam('', {'lowi.redesign.studioCam': '0'}).W.StudioCam.on(), false);
  assert.strictEqual(runCam('?s=abc', {}).W.StudioCam.on(), false);
  const o = runCam('?owner', {});
  assert.strictEqual(o.W.StudioCam.on(), false);
  assert.deepStrictEqual(o.replaced, ['./'], 'someone who is not signed in is sent back to the camera');
  assert.strictEqual(runCam('?owner', {'lowi.auth': '{}'}).replaced.length, 0, 'a signed-in person waits for the owner check');
  assert.match(CAM, /if \(\+\+tries > 24\) return away\(\)/);
});

test('the old Studio screen does not mount while the camera is on (hide, not delete)', () => {
  assert.match(HOME, /if \(R0 && !R0\.__home && !\(W\.StudioCam && W\.StudioCam\.on\(\)\)\) \{ R0\.__home = 1; mount\(R0\); \}/);
  assert.match(CSS, /html\.st-camone/);
});

test('owner.html only forwards to the owner page and is not indexed', () => {
  const o = read('owner.html');
  assert.match(o, /<meta name="robots" content="noindex">/);
  assert.match(o, /location\.replace\('\.\/\?owner'/);
  assert.doesNotMatch(o, /@[a-z0-9.-]+\.[a-z]{2,}/i, 'no e-mail addresses');
});

test('one camera screen: three modes, the right rail, the text tools and the after-take sheet', () => {
  assert.match(CAM, /MODES = \['photo', 'broll', 'talk'\]/);
  assert.match(CAM, /class="cm-mode" data-cm="mode" data-v="' \+ m \+ '"/);
  /* changed 13 Dec 2026 (Emmanuel: "The 3D companion ... let's even take that out"): no 3D button */
  for (const k of ['new', 'edit', 'dual', 'flip']) assert.ok(CAM.includes("rb('" + k + "'"), 'rail button ' + k);
  assert.ok(!CAM.includes("rb('d3'"), 'no 3D button');
  for (const l of ['classic', 'bold', 'neon', 'type']) assert.ok(CSS.includes('cm-l-' + l), 'look ' + l);
  /* changed 13 Dec 2026 ("take out the AI edit"): no Edit (manual) button after a take */
  for (const k of ['tsave', 'tpost', 'retake', 'traw']) assert.ok(CAM.includes('data-cm="' + k + '"'), 'after action ' + k);
  assert.ok(!CAM.includes('data-cm="manual"'), 'no word editor');
  assert.match(CSS, /\.cm \[hidden\]\{display:none!important\}/);
  assert.match(CSS, /prefers-reduced-motion:reduce/);
});

test('copy is in English, German and Spanish and never hard-codes the companion name', () => {
  const m = CAM.match(/var T = \{([\s\S]*?)\n  \};/);
  assert.ok(m, 'copy table');
  const rows = m[1].match(/\w+: \[[^\]]*\]/g) || [];
  assert.ok(rows.length > 30);
  for (const r of rows) assert.strictEqual((r.match(/'(?:[^'\\]|\\.)*'/g) || []).length, 3, r);
  assert.doesNotMatch(CAM, /Misty/);
});

test('New text uses the existing studio-ai write run, Dual says so when the phone cannot, TALK words come from transcribe', () => {
  assert.match(CAM, /W\.StudioLive\.hook\(\{text: onText/);
  assert.match(CAM, /if \(k === 'dual'\) \{ if \(!dualOK\(\)\) \{ hint\(t\('noDual'\)\); return; \}/);
  /* changed 12 Dec 2026 (owner, after his first real takes: "the YouTube 16:9 was only a crop of the vertical video", "No voice in
     this take"): Dual is no second recorder any more (CompanionCamCore.dualOK), both videos are cut from the one take; the
     transcriber gets the take's sound made loud enough to read (cam-core.js wav), not spoken.js's WAV; what lies over the upright
     video (her sticker, the hook) is drawn by the camera's own over() */
  assert.doesNotMatch(CAM, /C\.dualOK\(o\)/);
  /* changed 13 Dec 2026 (Emmanuel: "take out the AI edit ... it messes up the lip sync ... Let's just dual record"): a take is not
     sent to be read any more; both videos are made by spoken.js's exact maker with the camera's own hook drawn on top */
  assert.doesNotMatch(CAM, /action: 'transcribe'/);
  /* changed 14 Dec 2026: the hook only where that video has text (TikTok with Text on; never YouTube) */
  assert.match(CAM, /SP\._bake\(\{blob: tk\.blob[^)]*pos: \{x: 0\.5, y: TY, s: SIZE, draw: function \(x, s, w, h\) \{ draw\(x, w, h\); \}\}\}/);
  assert.match(CAM, /draw = o\.text \? hook : function \(\) \{ \}/);
});

test('nothing heavy at open: the camera only starts by itself when already allowed; no sticker art at all (changed 13 Dec 2026)', () => {
  assert.match(CAM, /permissions\.query\(\{name: 'camera'\}\)/);
  /* Emmanuel, 13 Dec 2026: no 3D companion in the camera; her picture is not loaded any more */
  assert.doesNotMatch(CAM, /lowi\.portrait\.v1/);
  assert.doesNotMatch(HTML, /<script src="\.\.\/cell-medusa\.js/);
  assert.doesNotMatch(CAM, /cell-medusa\.js/);
  assert.doesNotMatch(CAM, /id="cmStk"/);
});

test('iPhone crash fix: the B-roll shelf is read without its videos, and only the open roll\'s made videos load', () => {
  assert.match(VM, /function loadRolls\(\) \{ return bMeta\(\)\.then\(/);
  assert.match(VM, /function loadMade\(rollId\)/);
  assert.match(VM, /IDBKeyRange\.bound\(/);
  assert.doesNotMatch(VM, /objectStore\('broll'\)\.getAll\(\)/);
  assert.match(VM, /function unlock\(\) \{ if \(W\.StudioCam && W\.StudioCam\.on && W\.StudioCam\.on\(\)\) return;/, 'the old machine stays dormant under the camera');
});

test('spoken.js lets the camera draw its own text look on the made video', () => {
  /* 27 Dec 2026 (Make a video (AI): captions that change with the second): the caller's own look also gets the second of the original video; the camera's look ignores it */
  assert.match(read('spoken.js'), /if \(P0 && typeof P0\.draw === 'function'\) return P0\.draw\(x, s, w, h, at\);/);
});

test('bug fixes: no "Most common reason: ." and the recording title clears the X and counter', () => {
  const lc = read('live-core.js');
  const k = lc.match(/keptWhy0: \[([^\]]*)\]/);
  assert.ok(k && (k[1].match(/'(?:[^'\\]|\\.)*'/g) || []).length === 3);
  assert.doesNotMatch(k[1], /\{why\}/);
  assert.match(HOME, /return rs \? C\.w\('keptWhy', L\)\.replace\('\{why\}', rs\) : C\.w\('keptWhy0', L\);/);
  assert.match(read('spoken.js'), /\.sp-rec \.sp-ui>\.sp-stage>\.sp-ttl\{top:max\(11\.3%,calc\(env\(safe-area-inset-top,0px\) \+ 76px\)\)\}/);
});

test('the review X sits above the review and the B-roll strip stays clear of the rail', () => {
  assert.match(CSS, /\.cm-top\{[^}]*z-index:7/);
  assert.match(CSS, /\.cm-review\{[^}]*z-index:5/);
  assert.match(CSS, /\.cm\.is-pick \.cm-pick\{right:/);
});

/* ---------- 12 Dec 2026, after the owner's first real takes on his iPhone: "No voice in this take" although he spoke, "when I
   finished I couldn't hear the video back", "the video quality is extremely bad", Dual "was only a crop of the vertical video",
   "the editing should be smart ... some people don't want to cut out the pauses" ---------- */
const LYR = require('../studio/cam-layers.js'), CORE = require('../studio/cam-core.js');
const part = (a, b) => CAM.slice(CAM.indexOf(a), CAM.indexOf(b));

test('studio/index.html loads the camera\'s two pure parts before cam.js', () => {
  const l = HTML.indexOf('<script src="cam-layers.js?v='), c = HTML.indexOf('<script src="cam-core.js?v='), k = HTML.indexOf('<script src="cam.js?v=');
  assert.ok(l > 0 && c > l && k > c, 'cam-layers.js, cam-core.js, then cam.js');
  assert.match(CAM, /var ON = flagOn\(\) && !OLD_ROUTE && !!LY && !!CC;/, 'without them the old screen stays (never a half camera)');
});

test('the camera films its own whole picture: the sensor\'s 4:3 asked, nothing drawn into the take, the microphone raw', () => {
  assert.match(CAM, /var vid = CC\.ask\(ST\.face, 'hd'\)/);
  const a = CORE.ask('user', 'hd');
  assert.strictEqual(a.width.ideal * 3, a.height.ideal * 4, 'the whole 4:3 picture, never a 9:16 slice of it');
  assert.doesNotMatch(CAM, /aspectRatio/);
  assert.match(CAM, /var MIC = \{echoCancellation: false, noiseSuppression: false, autoGainControl: false/);
  const rec = part('function startRec()', 'function stopRec(');
  assert.strictEqual((rec.match(/new MediaRecorder\(/g) || []).length, (rec.match(/new MediaRecorder\(new MediaStream\(tracks\)/g) || []).length, 'the take is the camera\'s own tracks');
  assert.doesNotMatch(rec, /captureStream|drawImage/, 'no canvas between the camera and the file');
  assert.match(rec, /audioBitsPerSecond: 192000/);
});

test('a long take stays a file the phone can hold: the high bitrate only with the maker that reads a take piece by piece', () => {
  /* changed 14 Dec 2026 ("the highest quality"): 14 Mbit/s where the videos are made frame by frame (WebCodecs), else 10 */
  assert.match(CAM, /var bits = exactOK\(\) \? CC\.recBits\(CAM\.w, CAM\.h\) : Math\.min\(CC\.recBits\(CAM\.w, CAM\.h\), preOK\(\) \? 14e6 : 10e6\)/);
  assert.match(CAM, /var cap = function \(b\) \{ return Math\.round\(Math\.min\(b, Math\.max\(6e6, 1\.6e9 \/ dur\)\)\); \};/, 'a long take: fewer bits in the made video, so it fits in memory');
  /* changed 13 Dec 2026: the take's sound is not read whole any more (nothing is transcribed), so no size limit for that */
  assert.doesNotMatch(CAM, /function soundOf\(/);
  assert.ok(CORE.recBits(1440, 1920) === 16e6 && CORE.recBits(1920, 2560) <= 20e6);
});

test('the microphone the way real iPhones need it, and the take plays back with its sound', () => {
  assert.match(CAM, /if \(c && c\.audio\) micSess\('auto'\);/, 'session "auto" right before each ask');
  assert.match(CAM, /e\.name !== 'InvalidStateError' \|\| !W\.navigator\.audioSession\) throw e;\s*micSess\('play-and-record'\); return md\.getUserMedia\(c\);/);
  assert.match(CAM, /if \(talk && !micTrack\(\)\) \{ RT\.recWait = true; addMic\(\)\.then\(go, go\); \} else go\(\);/, 'opened fresh for a take when it is gone');
  assert.match(CAM, /if \(R\.talk\) letMicGo\(byTap\);/);
  const go = part('function letMicGo(', '/* ---------- what is drawn into every photo');
  assert.match(go, /k\.stop\(\)/); assert.match(go, /micSess\('auto'\)/);
  assert.match(go, /if \(byTap\) \{[^}]*CLIPV\.muted = false; var p = CLIPV\.play\(\)/, 'unmuted inside the stop tap (phones only allow sound from a tap)');
  assert.match(CAM, /if \(ST\.mode === 'talk' && RT\.stream && !micTrack\(\)\) addMic\(\);/, 'the microphone again when the take is closed');
  assert.match(CAM, /var vid = CC\.ask\(ST\.face, 'hd'\), plain = \{facingMode: ST\.face\}, wantMic = ST\.mode === 'talk' && !RT\.take/, 'never opened while a take is looked at');
  assert.match(CAM, /tk\.blocked = true; CLIPV\.muted = true;/, 'a phone that refuses sound plays silent and the sound button asks');
  assert.match(CAM, /data-cm="snd"|id="cmSnd"/);
  assert.match(CAM, /R\.pk < 2e-5\) \{ R\.warned = true; Mt\.dead = true; paintTop\(\); hint\(t\('micDead'\), 5200\); \}/, 'a microphone that gives nothing is said while filming');
});

test('Dual makes both videos from the one take: TikTok with the whole upright picture, YouTube the raw band (changed 14 Dec 2026)', () => {
  /* 13 Dec 2026: both held the whole picture with a blurred fill. Emmanuel, 14 Dec 2026: "the YouTube that it records needs to be as if
     I literally tilted my phone, and not just some TikTok crop ... raw ... you added blur bars" */
  assert.match(CAM, /if \(!ST\.dual13\) \{ ST\.dual = true; ST\.dual13 = 1; \}/, 'Dual on for everyone once');
  assert.match(CAM, /function dualOK\(\) \{ return exactOK\(\) \|\| preOK\(\) \|\|/);
  assert.match(CAM, /crop: c, text: false\}/, 'YouTube: the band, no text');
  assert.match(CAM, /fit: true, crop: up, text: !!tk\.txt\}/, 'TikTok: fitted, the hook when Text is on');
  assert.match(CAM, /size: \{w: o\.w, h: o\.h\}/, 'each video at its own size');
  assert.match(CAM, /id="cmWide" hidden role="img"/, 'the live 16:9 window while filming shows the YouTube video');
  assert.doesNotMatch(CAM, /id="cmWideS"/);
  assert.doesNotMatch(CAM, /setHy\(/);
  assert.match(CSS, /\.cm-wide\{/);
  assert.strictEqual((CAM.match(/new MediaRecorder\(/g) || []).length, 3, 'one recorder for the take (and its plain fallback), one for the canvas maker: no second recorder while filming');
});

test('a file with more pixels than the camera showed still comes out right: every crop is in the file\'s own pixels (changed 14 Dec 2026)', () => {
  assert.match(CAM, /if \(!c \|\| !c\.w \|\| !c\.h \|\| Math\.abs\(c\.w \/ c\.h - w \/ h\) > 0\.02\) \{ tk\.cam = \{w: w, h: h\}; tk\.k = 1; \} else tk\.k = w \/ c\.w;/);
  assert.match(CAM, /var c0 = camOf\(tk\), fw = tk\.fw \|\| c0\.w, fh = tk\.fh \|\| c0\.h/, 'outFor measures in the file');
  assert.match(CAM, /if \(o\.fit\) fitBlur\(x, v, o\.w, o\.h, o\.mir, 0, 0, cr \?/);
  assert.match(SPK, /coverF\(cx, fr, OWx, OHx, rot, R\.mir, !!R\.fit, R\.crop\)/);
  assert.match(CAM, /sized\(tk\)\.then\(function \(\) \{ if \(job\.dead\) throw new Error\('cancel'\); return one\(\); \}\)/, 'no video is made before the file\'s size is known');
  assert.doesNotMatch(CAM, /crop: inFile\(o\.crop\)/);
});

test('after a take: only what is needed, the whole take kept, the original can always be saved (changed 14 Dec 2026: two pages)', () => {
  /* Emmanuel, 13 Dec 2026: "take out the AI edit and the silence deletion ... it messes up the audio, the lip sync" */
  for (const s of ["end('silent')", "kindTap", "toggleWord", "pauseTap", "function listen(", "function wave("]) assert.ok(!CAM.includes(s), 'gone: ' + s);
  assert.match(CAM, /durOf\(url, tk\.dur\)\.then\(function \(d\) \{ if \(RT\.take !== tk\) return; tk\.dur = d; paintAfter\(\); schedPre\(tk\); \}\)/, 'the videos start being made at once');
  assert.match(CAM, /var o = outFor\(tk, id\), rs = \[\{s: 0, e: tk\.dur\}\]/, 'the whole take, nothing cut');
  assert.match(CAM, /data-cm="traw"/);
  assert.match(CAM, /hint\(t\('failRaw'\), 5200\)/);
  assert.match(CAM, /function rawOut\(\) \{\s*var tk = RT\.take; if \(!tk\) return; var ty = tk\.blob\.type/, 'the original is the take itself, untouched');
  for (const c of ['.cm-bar', '.cm-snd', '.cm-lv', '.cm-pages', '.cm-zoom']) assert.ok(CSS.includes(c), c);
  for (const c of ['.cm-kind', '.cm-pz', '.cm-w.is-fillers', '.cm-wave']) assert.ok(!CSS.includes(c), 'gone: ' + c);
});

test('one progress line while a video is made, and Save keeps its name', () => {
  assert.match(CAM, /id="cmJob" role="status"/);
  /* changed 14 Dec 2026: per video (the page that shows); 31 Dec 2026: a Dual take has one Save for both */
  assert.match(CAM, /s\.textContent = t\(j\.pre && tk\.want !== idOf\(tk\.page\) && tk\.want !== 'both' \? 'getting' : 'making', \{p: Math\.round\(j\.p\)\}\); b\.style\.width = Math\.round\(j\.p\) \+ '%';/);
  assert.match(CAM, /var lab = function \(post\) \{ if \(tk\.dual && !post\) return t\(all && allReady\(tk\) \? 'ready' : 'both'\); return ready && tk\.want === id \? t\(post \? 'postNow' : 'ready'\) : t\(post \? 'post' : 'save'\); \};/);
  assert.match(CAM, /var tk = RT\.take; if \(!tk\) return; var id = idOf\(tk\.page\), o = readyOut\(tk, id\);\n    if \(o\) \{/, 'made already: the share sheet opens with the tap');
});
