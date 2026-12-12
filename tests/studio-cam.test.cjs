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

test('New text uses the existing studio-ai write run, Dual falls back to 9:16, TALK words come from transcribe', () => {
  assert.match(CAM, /W\.StudioLive\.hook\(\{text: onText/);
  assert.match(CAM, /C && C\.dualOK \? C\.dualOK\(o\)/);
  assert.match(CAM, /if \(k === 'dual'\) \{ if \(!dualOK\(\)\) \{ hint\(t\('noDual'\)\); return; \}/);
  assert.match(CAM, /S\.ai\(\{action: 'transcribe', audio: SP\._wav\(buf, pt\[0\], pt\[1\]\)\}\)/);
  assert.match(CAM, /SP\._bake\(\{blob: tk\.blob[^)]*draw: drawOver916\(text\)/);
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
