/* 10 Dec 2026, redesign phase 6: the Studio is one camera screen (studio/cam.js, studio/cam.css); the owner's private tools moved to
   the owner page (studio/owner.html = studio/?owner); the iPhone crash (every B-roll blob read at open) is fixed by lazy reads. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const R = path.join(__dirname, '..', 'studio');
const read = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const HTML = read('index.html'), CAM = read('cam.js'), CSS = read('cam.css'), VM = read('video-machine.js'), HOME = read('home.js');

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
  for (const k of ['new', 'edit', 'd3', 'dual', 'flip']) assert.ok(CAM.includes("rb('" + k + "'"), 'rail button ' + k);
  for (const l of ['classic', 'bold', 'neon', 'type']) assert.ok(CSS.includes('cm-l-' + l), 'look ' + l);
  for (const k of ['manual', 'tsave', 'tpost', 'retake']) assert.ok(CAM.includes('data-cm="' + k + '"'), 'after action ' + k);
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
  assert.match(CAM, /S\.ai\(\{action: 'transcribe', audio: CC\.wav\(ch, sr, pt\[0\], pt\[1\], g\)\}\)/);
  assert.match(CAM, /SP\._bake\(\{blob: tk\.blob[^)]*pos: \{x: 0\.5, y: TY, s: SIZE, draw: function \(x, s, w, h\) \{ over\(/);
});

test('nothing heavy at open: the camera only starts by itself when already allowed; the sticker art loads only on 3D', () => {
  assert.match(CAM, /permissions\.query\(\{name: 'camera'\}\)/);
  assert.match(CAM, /lowi\.portrait\.v1/);
  assert.doesNotMatch(HTML, /<script src="\.\.\/cell-medusa\.js/);
  assert.match(CAM, /sc\.src = '\.\.\/cell-medusa\.js'/);
});

test('iPhone crash fix: the B-roll shelf is read without its videos, and only the open roll\'s made videos load', () => {
  assert.match(VM, /function loadRolls\(\) \{ return bMeta\(\)\.then\(/);
  assert.match(VM, /function loadMade\(rollId\)/);
  assert.match(VM, /IDBKeyRange\.bound\(/);
  assert.doesNotMatch(VM, /objectStore\('broll'\)\.getAll\(\)/);
  assert.match(VM, /function unlock\(\) \{ if \(W\.StudioCam && W\.StudioCam\.on && W\.StudioCam\.on\(\)\) return;/, 'the old machine stays dormant under the camera');
});

test('spoken.js lets the camera draw its own text look on the made video', () => {
  assert.match(read('spoken.js'), /if \(P0 && typeof P0\.draw === 'function'\) return P0\.draw\(x, s, w, h\);/);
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
  assert.match(CAM, /var bits = exactOK\(\) \? CC\.recBits\(CAM\.w, CAM\.h\) : Math\.min\(CC\.recBits\(CAM\.w, CAM\.h\), 10e6\)/);
  assert.match(CAM, /big = tk\.blob\.size > 96e6/);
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

test('Dual is the real wide picture: the upright picture\'s whole width, a band the creator moves; both videos come from the one take', () => {
  const c = LYR.crops(1440, 1920, {hy: 0.4});
  assert.deepStrictEqual([c.h.x, c.h.w, c.h.h], [0, 1440, 810], 'YouTube shows the whole width, not a cut of the upright video');
  assert.deepStrictEqual([c.v.w, c.v.h], [1080, 1920]);
  assert.ok(LYR.crops(1440, 1920, {hy: 0.1}).h.y < c.h.y && LYR.crops(1440, 1920, {hy: 0.9}).h.y > c.h.y, 'the band moves up and down');
  assert.match(CAM, /if \(tk\.fmt\.h\) \{ var full = cr\.h\.w >= 1440; o\.push\(\{id: 'youtube', w: full \? 1920 : 1280, h: full \? 1080 : 720, crop: cr\.h/);
  assert.match(CAM, /if \(tk\.fmt\.v\) o\.push\(\{id: 'tiktok', w: 1080, h: 1920, crop: cr\.v/);
  assert.match(CAM, /id="cmWide" hidden role="slider"/, 'the live 16:9 window while filming');
  assert.match(CAM, /id="cmWideS" role="slider"/, 'and after the take, in the sheet');
  assert.match(CAM, /setHy\(CC\.pan\(drag\.hy, /);
  assert.match(CSS, /\.cm-wide\{/);
  assert.strictEqual((CAM.match(/new MediaRecorder\(/g) || []).length, 3, 'one recorder for the take (and its plain fallback), one for the canvas maker: no second recorder while filming');
});

test('a file with more pixels than the camera showed is cut in the right place', () => {
  /* a browser can save the camera unscaled (found 12 Dec 2026: the screen said 1920 x 1440, the file was 2880 x 2160): crops and
     layers stay in camera pixels, one number turns them into the file's */
  assert.match(CAM, /if \(!c \|\| !c\.w \|\| !c\.h \|\| Math\.abs\(c\.w \/ c\.h - w \/ h\) > 0\.02\) \{ tk\.cam = \{w: w, h: h\}; tk\.k = 1; \} else tk\.k = w \/ c\.w;/);
  assert.match(CAM, /x\.drawImage\(v, cr\.x \* f, cr\.y \* f, cr\.w \* f, cr\.h \* f, 0, 0, o\.w, o\.h\)/);
  assert.match(CAM, /x\.drawImage\(src, cr\.x \* f, cr\.y \* f, cr\.w \* f, cr\.h \* f, 0, 0, w, h\)/);
  assert.match(CAM, /sized\(tk\)\.then\(function \(\) \{\s*if \(job\.dead\) throw new Error\('cancel'\);\s*plan\(\);/, 'no video is planned before the file\'s size is known');
  assert.match(CAM, /crop: inFile\(o\.crop\)/, 'the maker reads the file, so it gets the file\'s pixels');
});

test('after a take: four honest endings, three cut switches, a tapped word or pause always wins, the original can always be saved', () => {
  for (const s of ["end('silent')", "end('nosound')", "end('cantread')", "end(tk.words.length ? 'ok' : 'nowords')"]) assert.ok(CAM.includes(s), s);
  for (const k of ['micSilent', 'noSound', 'noRead', 'noWords']) assert.match(CAM, new RegExp("esc\\(t\\('" + k + "'\\)\\)"));
  assert.match(CAM, /var sp = tk\.sp = CC\.speech\(tk\.rms, tk\.dur\)/, 'where somebody speaks is measured against the take\'s own quiet');
  assert.match(CAM, /\[\['pauses', 'kPauses'\], \['fillers', 'kFillers'\], \['repeats', 'kRepeats'\]\]/);
  assert.match(CAM, /ST\.cut\[k\] = ST\.cut\[k\] === false; keep\(\); recut\(tk\);/, 'a switch stays as it was set, also for the next take');
  assert.match(CAM, /tk\.man = CC\.toggle\(tk\.man, w\.s, w\.e, CC\.isCut\(tk\.cuts, w\.s, w\.e\)\)/);
  assert.match(CAM, /tk\.man = CC\.toggle\(tk\.man, p\.s, p\.e, CC\.isCut\(tk\.cuts, p\.s, p\.e\)\)/);
  assert.match(CAM, /data-cm="traw"/);
  assert.match(CAM, /hint\(t\('failRaw'\), 5200\)/);
  assert.match(CAM, /function rawOut\(\) \{\s*var tk = RT\.take; if \(!tk\) return; var ty = tk\.blob\.type/, 'the original is the take itself, untouched');
  for (const c of ['.cm-kind', '.cm-pz', '.cm-w.is-fillers', '.cm-w.is-repeats', '.cm-bar', '.cm-snd', '.cm-lv']) assert.ok(CSS.includes(c), c);
});

test('one progress line while a video is made, and Save keeps its name', () => {
  assert.match(CAM, /id="cmJob" role="status"/);
  assert.match(CAM, /s\.textContent = t\(j\.pre && !tk\.want \? 'getting' : 'making', \{p: Math\.round\(j\.p\)\}\); b\.style\.width = Math\.round\(j\.p\) \+ '%';/);
  assert.match(CAM, /var lab = function \(post\) \{ return ready && tk\.want \? t\(post \? 'postNow' : 'ready'\) : t\(post \? 'post' : 'save'\); \};/);
  assert.match(CAM, /if \(tk\.made && tk\.made\.length\) return share\(/, 'made already: the share sheet opens with the tap');
});
