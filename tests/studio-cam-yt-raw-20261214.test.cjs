/* 14 Dec 2026 (Emmanuel, after filming with the camera again): "especially the YouTube format is wrong ... I need to be able to move it
   wherever I want to move it ... For YouTube, we don't do text on screen ... YouTube can actually be raw ... you added blur bars ...
   the YouTube that it records needs to be as if I literally tilted my phone ... the highest quality ... swipe to the right and then you
   see your YouTube video ... save each video separately ... The text on screen is only on the TikTok format ... text on or text off ...
   regenerating new ones taking extremely long ... You need to check that." */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'studio', f), 'utf8');
const CAM = read('cam.js'), CSS = read('cam.css'), SP = read('spoken.js'), HTML = read('index.html');

/* a canvas context that only records what is drawn */
function ctx() {
  const calls = [];
  const x = {calls, fillStyle: '', imageSmoothingEnabled: false, imageSmoothingQuality: ''};
  for (const k of ['save', 'restore', 'translate', 'scale', 'rotate', 'fillRect', 'drawImage']) x[k] = (...a) => calls.push([k, ...a]);
  return x;
}
function fnOf(src, name) {
  const i = src.indexOf('function ' + name + '(');
  assert.ok(i >= 0, name);
  let d = 0, j = src.indexOf('{', i);
  for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}' && --d === 0) break; }
  return src.slice(i, j + 1);
}

test('the YouTube video is the band of the whole width, drawn to fill 16:9: no blur, no text', () => {
  const box = vm.runInNewContext('(' + fnOf(SP, 'cropDraw') + ')');
  const x = ctx(), cr = {x: 0, y: 420, w: 1440, h: 810};
  box(x, {videoWidth: 1440, videoHeight: 1920}, cr, 1920, 1080, false, 0);
  const di = x.calls.filter((c) => c[0] === 'drawImage');
  assert.strictEqual(di.length, 1, 'one picture, nothing around it');
  assert.deepStrictEqual(di[0].slice(2), [0, 420, 1440, 810, 0, 0, 1920, 1080]);
  /* a selfie is mirrored like the screen showed it */
  const m = ctx(); box(m, {}, cr, 1920, 1080, true, 0);
  assert.ok(m.calls.some((c) => c[0] === 'scale' && c[1] === -1 && c[2] === 1));
  /* a file that is turned when shown: the whole frame turned, scaled so the band fills the video */
  const r = ctx(); box(r, {codedWidth: 1920, codedHeight: 1440}, cr, 1920, 1080, false, 90);
  assert.ok(r.calls.some((c) => c[0] === 'rotate'));
  assert.ok(r.calls.some((c) => c[0] === 'scale' && Math.abs(c[1] - 1920 / 1440) < 1e-9 && Math.abs(c[2] - 1080 / 810) < 1e-9));
});

test('the TikTok video of a square frame holds its upright 3:4 middle, blurred around: never a square in a tall frame', () => {
  const f = vm.runInNewContext('var BLUR = null, D = {createElement: function () { return {width: 0, height: 0, getContext: function () { return ' + JSON.stringify({}) + '; }}; }}; (' + fnOf(SP, 'fitCrop') + ')');
  assert.strictEqual(typeof f, 'function');
  const x = ctx(), cr = {x: 270, y: 0, w: 1620, h: 2160};
  try { f(x, {}, cr, 1440, 2560, false); } catch (e) { /* the tiny blur canvas is not real here */ }
  const last = x.calls.filter((c) => c[0] === 'drawImage').pop();
  assert.deepStrictEqual(last.slice(2, 6), [270, 0, 1620, 2160], 'the 3:4 middle');
  assert.strictEqual(Math.round(last[8]), 1440, 'as wide as the video');
  assert.match(CAM, /var up = fw \/ fh > 0\.76 \? LY\.box\(fw, fh, 3 \/ 4\) : null/);
  /* changed 16 Dec 2026 (Emmanuel: "It's not formatted correctly ... the TikTok format needs to be"): every camera picture and every
     take filmed here covers the 9:16 frame (tests/cam-format-20261216.test.cjs), so a square one needs no 3:4 box of its own */
  assert.match(CSS, /\.cm-v,\.cm\.is-after:not\(\.is-pickedtake\) \.cm-clip\{object-fit:cover\}/, 'the screen shows the same part');
  assert.doesNotMatch(CSS, /\.cm\.is-widecam \.cm-v[^{]*\{[^}]*aspect-ratio:3\/4/);
});

test('the made videos are as sharp as the take: TikTok 1440 x 2560 from the bigger picture, YouTube 1920 x 1080 or 2560 x 1440, the right H.264 level', () => {
  assert.match(CAM, /hi = pw >= 1440 && ph >= 1920;/);
  const lvl = vm.runInNewContext('(' + fnOf(SP, 'avcFor') + ')');
  assert.strictEqual(lvl(1080, 1920), 'avc1.640028');
  assert.strictEqual(lvl(1920, 1080), 'avc1.640028');
  assert.strictEqual(lvl(1440, 2560), 'avc1.640032');
  assert.strictEqual(lvl(2560, 1440), 'avc1.640032');
  assert.strictEqual(lvl(2160, 3840), 'avc1.640033');
  assert.match(SP, /ecfg = \{codec: avcFor\(OWx, OHx\)/);
  assert.match(SP, /vcfg = \{codec: avcFor\(OW, OH\)/);
  /* a phone that cannot make the big frame makes full HD before anything smaller */
  assert.match(SP, /OWx = ecfg\.width = wide \? 1920 : 1080; OHx = ecfg\.height = wide \? 1080 : 1920;/);
  assert.match(SP, /OW = vcfg\.width = wide \? 1920 : 1080; OH = vcfg\.height = wide \? 1080 : 1920;/);
});

test('after a take: two pages, TikTok and YouTube, by tab or swipe; each has its own Save and Post', () => {
  assert.match(CAM, /<div class="cm-pages" role="tablist"/);
  assert.match(CAM, /data-cm="page" data-v="' \+ x\[0\] \+ '" aria-selected="' \+ on \+ '"/);
  assert.match(CAM, /if \(k === 'page'\) return setPage\(b\.dataset\.v\);/);
  assert.match(CAM, /if \(RT\.take\) \{ RT\.swiped = Date\.now\(\); return setPage\(RT\.take\.page === 'yt' \? 'tt' : 'yt'\); \}/, 'a swipe either way shows the other video');
  assert.match(CAM, /var tk = RT\.take; if \(!tk\) return; var id = idOf\(tk\.page\), o = readyOut\(tk, id\);/, 'Save and Post share only the video that shows');
  assert.match(CAM, /return share\(\[o\.file\], post\)/);
  assert.match(CAM, /tk\.outs\[id\] = \{file: fileOf\(id, blob\), key: key\}/, 'each video kept on its own');
  assert.match(CSS, /\.cm-pg\.is-on\{/);
  for (const k of ['pageA', 'pagesHint', 'ttOn', 'ttOff', 'ttA', 'ytDrag', 'ytCopied', 'pipA']) assert.match(CAM, new RegExp(k + ": \\['[^']+', '[^']+', '[^']+'\\]"), k + ' in three languages');
});

test('Text on / off only on the TikTok page; the YouTube page is raw and its picture moves up and down', () => {
  assert.match(CAM, /if \(k === 'ttx'\) \{ var tk = RT\.take; if \(!tk\) return; tk\.txt = !tk\.txt; ST\.ttx = tk\.txt; keep\(\); changed\(tk, 'tiktok'\);/);
  assert.match(CAM, /var tool = tk\.page === 'tt' \? '<button type="button" class="cm-chip cm-ttx/);
  assert.match(CAM, /EL\.classList\.toggle\('is-notext', tk\.page === 'tt' && !tk\.txt\);/);
  assert.match(CSS, /\.cm\.is-notext \.cm-text\{visibility:hidden\}/);
  assert.match(CAM, /EL\.classList\.toggle\('is-notext', !!\(after \? RT\.take\.page === 'tt' && !RT\.take\.txt : ST\.ttx === false && !ed\)\);/, 'changed 31 Dec 2026: at the camera the hook is off only when the creator hid it (Hide text)');
  assert.match(CAM, /function keyOf\(tk, id\) \{ return id === 'youtube' \? 'yt\|' \+ Number\(tk\.hy\)\.toFixed\(4\) : 'tt\|' \+ \(tk\.txt \?/, 'a change makes only the video it touches again');
  assert.match(CAM, /if \(d\.ax === 'y'\) reframe\(d, dy\);/);
  assert.match(CAM, /function reframed\(d\) \{[^\n]*ST\.hy = tk\.hy; keep\(\); changed\(tk, 'youtube'\);/);
  assert.match(CSS, /\.cm-wide\.is-page\{left:0;right:0;[^}]*width:100%/);
  assert.match(CSS, /\.cm\.is-ytpage \.cm-clip,\.cm\.is-ytpage \.cm-text/);
  /* posting the YouTube video copies the hook for its title */
  assert.match(CAM, /var cp = post && id === 'youtube' && copyHook\(\);/);
});

test('the live window: dragged anywhere, two fingers or two taps change its size, kept for next time; taps never reach the camera', () => {
  assert.match(CAM, /ttx: true, pip: null, pgSeen: 0,\n[^}]*out: false\}/);   /* 31 Dec 2026: and the zoom-out choice */
  assert.match(CAM, /if \(ST\.pip && !\(ST\.pip\.x >= 0 && ST\.pip\.x <= 1 && ST\.pip\.y >= 0 && ST\.pip\.y <= 1 && ST\.pip\.s > 0\)\) ST\.pip = null;/);
  assert.match(CAM, /if \(ids\.length === 2 && !RT\.take\) \{/, 'two fingers');
  assert.match(CAM, /if \(now - lastTap < 340\)/, 'two taps');
  assert.match(CAM, /e\.preventDefault\(\); e\.stopPropagation\(\);/);
  assert.match(CAM, /if \(x\.k === 'two'\) return keep\(\);/, 'kept for next time');
  assert.doesNotMatch(CSS, /\.cm-wide\{[^}]*pointer-events:none/);
});

test('New text: six per run, the first at once, the rest wait on the phone; the next are instant, refilled quietly', () => {
  /* 30 Dec 2026: the stack moved to studio/pack.js (up to 60 texts, a month), so a batch from the person's own assistant fits in it */
  const PK = fs.readFileSync(path.join(__dirname, '..', 'studio', 'pack.js'), 'utf8'), PC = fs.readFileSync(path.join(__dirname, '..', 'studio', 'pack-core.js'), 'utf8');
  assert.match(PK, /var QKEY = 'lowi\.studio\.cam\.q\.v1'/); assert.match(PC, /KEEP = 60, DAYS = 30 \* 864e5/); assert.match(CAM, /function qPop\(lang\) \{ return PK\(\)\.pop\(lang, ST\.text\); \}/);
  assert.match(CAM, /var run = \{kind: 'spoken', n: o\.ask \? 1 : 6,/);
  assert.match(CAM, /if \(!o\.shorter\) \{ var nx = qPop\(lang\); if \(nx\) \{ leave\(\); useText\(nx\); refill\(lang\); return; \} \}/, 'a waiting text shows at once');
  assert.match(CAM, /function refill\(lang\) \{ if \(qGet\(lang\)\.length > 1 \|\| RT\.qrun \|\| PK\(\)\.running\(\)\) return;/, 'refilled only when one or none is left, and not while a batch is on its way (30 Dec 2026)');
  assert.match(CAM, /gate: function \(\) \{ if \(RT\.bg && !RT\.writing\) return;/, 'a quiet refill never opens the member sheet');
  assert.match(CAM, /if \(!q\.shorter\) qPush\(q\.lang, \[s\]\.concat\(alts\)\);/, 'every other text of the run waits, its spares too');
  assert.match(CAM, /alts: onAlts/);
  assert.match(CAM, /if \(!o\.ask\) avoid = qGet\(lang\)\.concat\(avoid\)/, 'the next six are not the ones waiting');
});

test('the camera files are asked for again after the change', () => {
  /* changed 14 Dec 2026, later (the camera buttons' spoken names start with their word): v8 or newer */
  assert.match(HTML, /cam\.js\?v=([89]|\d{2,})"/);
  /* changed 16 Dec 2026 (the 9:16 format): v7 or newer */
  assert.match(HTML, /cam\.css\?v=([7-9]|\d{2,})"/);
  /* changed 14 Dec 2026, later (LS-CAM-LONG: spoken.js reads the take and writes the videos in pieces): v30 */
  assert.match(HTML, /spoken\.js\?v=3[1-9]/);   /* 16 Dec 2026 (space-delete: a deleted recording is dropped here too): v31 */
});
