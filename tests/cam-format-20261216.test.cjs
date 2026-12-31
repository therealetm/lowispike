/* 16 Dec 2026 (Emmanuel, on his iPhone, about the Studio camera): "The camera still doesn't look good ... It's not formatted correctly.
   It's not giving good quality ... if you look at TikTok's camera, or Instagram's camera, or Snapchat camera ... If you look at even
   just the iPhone camera, look at the format ... the TikTok format needs to be, and every time I take a screenshot or I make a
   finished video, it then zooms in. Why is it zooming in? And when it zooms in, I have no button that can zoom out again. You know,
   the YouTube thingy is working, so don't go break that."
   What this file pins: the camera picture covers the 9:16 frame and the saved photo and videos are that same cut in the camera's own
   pixels; nothing is ever a cut of a bigger frame (the "zoom"); the view after a capture is asked back; the page cannot be pinched
   larger and has a visible 1x; the YouTube band is untouched. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'studio', f), 'utf8');
const CC = require('../studio/cam-core.js');
const CAM = read('cam.js'), CSS = read('cam.css'), HTML = read('index.html');

/* a room of light and dark patches with no repeating pattern, seen through a window x0..x1, y0..y1 (room coordinates), as w x h grey points */
function room(x, y) { const s = Math.sin(Math.floor((x + 1) * 13) * 127.1 + Math.floor((y + 1) * 13) * 311.7) * 43758.5453; return s - Math.floor(s); }
function view(x0, x1, y0, y1, w, h) {
  const d = [];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) d.push(room(x0 + (i + 0.5) / w * (x1 - x0), y0 + (j + 0.5) / h * (y1 - y0)));
  return d;
}

test('the 9:16 cut: the whole height, the middle of the width, the camera\'s own pixels', () => {
  assert.deepStrictEqual(CC.cut916(1440, 1920), {x: 180, y: 0, w: 1080, h: 1920});
  assert.deepStrictEqual(CC.cut916(1920, 2560), {x: 240, y: 0, w: 1440, h: 2560});
  assert.deepStrictEqual(CC.cut916(1080, 1920), {x: 0, y: 0, w: 1080, h: 1920});
  /* a picture lying on its side or a square: still an upright 9:16 from its middle */
  const l = CC.cut916(1920, 1440); assert.strictEqual(l.h, 1440); assert.strictEqual(l.w, 810); assert.strictEqual(l.x, 555);
  const s = CC.cut916(1440, 1440); assert.strictEqual(s.h, 1440); assert.strictEqual(s.w, 810);
  for (const [w, h] of [[1440, 1920], [1920, 2560], [1280, 960], [640, 480], [3024, 4032], [0, 0]]) {
    const c = CC.cut916(w, h);
    assert.ok(c.w % 2 === 0 && c.h % 2 === 0 && c.x >= 0 && c.y >= 0 && c.x + c.w <= Math.max(2, w) && c.y + c.h <= Math.max(2, h), w + 'x' + h);
    if (w) assert.ok(Math.abs(c.w / c.h - 9 / 16) < 0.01, w + 'x' + h);
  }
});

test('the photo is saved at the cut\'s own size, never under 1080 x 1920, never over 2160 x 3840', () => {
  assert.deepStrictEqual(CC.photoSize(1080), {w: 1080, h: 1920});
  assert.deepStrictEqual(CC.photoSize(1440), {w: 1440, h: 2560});
  assert.deepStrictEqual(CC.photoSize(540), {w: 1080, h: 1920});
  assert.deepStrictEqual(CC.photoSize(4000), {w: 2160, h: 3840});
  assert.deepStrictEqual(CC.photoSize(), {w: 1080, h: 1920});
  /* in the camera: the camera's picture is cut, drawn once, and saved as a strong JPEG */
  assert.match(CAM, /var cut = cam && !ST\.out \? CC\.cut916\(sw, sh\) : null, sz = CC\.photoSize\(cut \? cut\.w :/);   /* 31 Dec 2026: with Zoom out the photo is the whole picture */
  assert.match(CAM, /openReview\(\{kind: 'photo'[^\n]*'image\/jpeg', 0\.95\);/);
});

test('the wish: landscape numbers for the iPhone, upright numbers only for a camera that says it is upright', () => {
  const a = CC.ask('user', 'hd'), u = CC.ask('user', 'hd', true), m = CC.ask('environment', 'max', true);
  assert.deepStrictEqual([a.width.ideal, a.height.ideal], [1920, 1440]);
  assert.deepStrictEqual([u.width.ideal, u.height.ideal], [1440, 1920]);
  assert.deepStrictEqual([m.width.ideal, m.height.ideal, m.facingMode], [1920, 2560, 'environment']);
  assert.strictEqual(a.frameRate.max, 30);
  assert.strictEqual(CC.uprightCam({width: {max: 1920}, height: {max: 2560}}), true);
  assert.strictEqual(CC.uprightCam({width: {max: 4032}, height: {max: 3024}}), false);
  assert.strictEqual(CC.uprightCam({width: {max: 1440}, height: {max: 1440}}), false);
  assert.strictEqual(CC.uprightCam(null), false);
  /* never on an iPhone: Safari wants the landscape numbers and turns the picture itself */
  assert.match(CAM, /function upright\(vt\) \{\s*if \(IOS \|\| /);
  /* before "any picture at all" (640 x 480 on an iPhone) there is one more 4:3 step */
  const low = CC.askLow('environment');
  assert.deepStrictEqual([low.width.ideal, low.height.ideal, low.facingMode], [1280, 960, 'environment']);
  assert.match(CAM, /\.catch\(function \(\) \{ return gum\(\{video: CC\.askLow\(ST\.face\)\}\); \}\)/);
});

test('the bigger picture is only asked for when it is a whole picture, not a cut of a 16:9 frame', () => {
  assert.strictEqual(CC.maxWhole({width: {max: 4032}, height: {max: 3024}}), true);
  assert.strictEqual(CC.maxWhole({width: {max: 1920}, height: {max: 2560}}), true);
  assert.strictEqual(CC.maxWhole({width: {max: 3840}, height: {max: 2160}}), false);
  assert.strictEqual(CC.maxWhole({width: {max: 1920}, height: {max: 1440}}), false, 'too small for the bigger picture at all');
  assert.strictEqual(CC.maxWhole(null), false);
  assert.match(CAM, /max = CC\.canMax\(caps\) && CC\.maxWhole\(caps\)/);
});

test('Dual\'s square frame: kept when it shows more of the room, thrown away when it is a cut (the zoom)', () => {
  const before = view(-0.375, 0.375, -0.5, 0.5, 24, 32);
  const cut = view(-0.375, 0.375, -0.375, 0.375, 32, 32), wider = view(-0.5, 0.5, -0.5, 0.5, 32, 32);
  assert.strictEqual(CC.squareKind(before, 24, 32, cut, 32), 'cut');
  assert.strictEqual(CC.squareKind(before, 24, 32, wider, 32), 'wider');
  /* the same with the picture lying on its side */
  const bl = view(-0.5, 0.5, -0.375, 0.375, 32, 24);
  assert.strictEqual(CC.squareKind(bl, 32, 24, cut, 32), 'cut');
  assert.strictEqual(CC.squareKind(bl, 32, 24, wider, 32), 'wider');
  /* a blank wall, wrong sizes, nothing: not known */
  assert.strictEqual(CC.squareKind(new Array(768).fill(0.5), 24, 32, new Array(1024).fill(0.5), 32), 'unknown');
  assert.strictEqual(CC.squareKind(before, 24, 32, cut, 24), 'unknown');
  assert.strictEqual(CC.squareKind(null, 24, 32, cut, 32), 'unknown');
  const b = {w: 1440, h: 1920}, n = {w: 1920, h: 1920}, plain = {width: {max: 4032}, height: {max: 3024}}, sq = {width: {max: 4032}, height: {max: 4032}};
  assert.strictEqual(CC.keepSquare(b, n, 'cut', sq), false, 'a cut is never kept, whatever the camera says');
  assert.strictEqual(CC.keepSquare(b, n, 'wider', plain), true);
  assert.strictEqual(CC.keepSquare(b, n, 'unknown', plain), false, 'not known and no square frames of its own: stay with the whole picture');
  /* 31 Dec 2026 ("zoomed into my face too much"): not known is not wider, whatever the camera says */
  assert.strictEqual(CC.keepSquare(b, n, 'unknown', sq), false);
  assert.strictEqual(CC.keepSquare(b, {w: 1080, h: 1080}, 'wider', sq), false, 'smaller than before: never');
  /* the camera compares the two pictures before it keeps the square */
  assert.match(CAM, /kind = CC\.squareKind\(g0\.d, g0\.w, g0\.h, g1\.d, g1\.w\)/);
  assert.match(CAM, /CC\.wideBetter\(before, now\) && CC\.keepSquare\(before, now, kind, caps\)/);
});

test('the hook stays inside the part TikTok leaves free', () => {
  assert.deepStrictEqual(CC.SAFE, {top: 0.08, bottom: 0.2, right: 0.12, left: 0.05, mid: 0.22});
  assert.strictEqual(CC.hookMid(1920, 200), 0.22 * 1920, 'a short hook: its middle at 22 %');
  /* a long hook starts at the 8 % line and grows downwards */
  const m = CC.hookMid(1920, 800); assert.ok(Math.abs(m - 400 - 0.08 * 1920) < 1e-6);
  for (const th of [0, 100, 400, 800, 1100]) assert.ok(CC.hookMid(1920, th) - th / 2 >= 0.08 * 1920 - 1e-9, String(th));
  /* the same place on the screen, in the photo and in the videos */
  assert.match(CAM, /bx\.style\.top = \(CC\.hookMid\(sh, th\) \/ sh \* 100\)\.toFixed\(2\) \+ '%'/);
  assert.match(CAM, /CC\.hookMid\(h, ls\.length \* lh, o\.cy\)/);
});

test('what you see is the 9:16 frame, edge to edge, and the result shows in the very same frame', () => {
  assert.match(CSS, /\.cm-v,\.cm\.is-after:not\(\.is-pickedtake\) \.cm-clip\{object-fit:cover\}/);
  /* a picture or clip picked from the phone still shows whole */
  assert.match(CSS, /\.cm-v,\.cm-clip,\.cm-still\{[^}]*object-fit:contain/);
  const stage = /\.cm-stage\{[^}]*\}/.exec(CSS)[0], rv = /\.cm-rv\{[^}]*\}/.exec(CSS)[0];
  for (const part of ['width:min(100vw,100dvh * 9 / 16)', 'height:min(100dvh,100vw * 16 / 9)', 'left:50%', 'top:50%']) {
    assert.ok(stage.includes(part), 'stage ' + part); assert.ok(rv.includes(part), 'review ' + part);
  }
  assert.match(rv, /object-fit:cover/);
  assert.doesNotMatch(rv, /max-height|margin-top/);
});

test('the TikTok video and the filmed clip are that same cut; a picked video keeps its old fit; YouTube is untouched', () => {
  assert.match(CAM, /if \(!tk\.picked\) \{ var c9 = CC\.cut916\(fw, fh\), hi9 = c9\.w >= 1440 && c9\.h >= 2560; return \{id: 'tiktok', w: hi9 \? 1440 : 1080, h: hi9 \? 2560 : 1920, bitrate: cap\(hi9 \? 20e6 : 14e6\), fit: false, crop: c9, text: !!tk\.txt\}; \}/);
  assert.match(CAM, /fit: true, crop: up, text: !!tk\.txt\}/);
  assert.match(CAM, /w: 1080, h: 1920, fit: !!tk\.out, bits: 12e6, sound: false/);   /* 31 Dec 2026: the whole picture when it was filmed with Zoom out */
  assert.match(CAM, /EL\.classList\.toggle\('is-pickedtake', tk\.picked\)/);
  assert.match(CSS, /\.cm\.is-after\.is-pickedtake\.is-widetake \.cm-clip\{[^}]*aspect-ratio:3\/4/);
  /* the YouTube plan is still the band of the whole width with no text */
  assert.match(CAM, /if \(id === 'youtube'\) \{ var c = bandOf\(fw, fh, tk\.hy\), big = c\.w >= 2400; return \{id: id, w: big \? 2560 : 1920, h: big \? 1440 : 1080, bitrate: cap\(big \? 24e6 : 16e6\), crop: c, text: false\}; \}/);
});

test('after a photo, a clip or a take the camera is asked for the view it had before', () => {
  assert.match(CAM, /function closeReview\(fromPop\) \{[^\n]*viewBack\(\);/);
  assert.match(CAM, /EL\.classList\.remove\('is-pickedtake'\);[^\n]*\n\s*viewBack\(\);/);
  assert.match(CAM, /function viewBack\(\) \{/);
  assert.match(CAM, /function viewKeep\(vt\)/);
  /* the HD switch keeps the widest zoom step too */
  assert.match(CAM, /var h = CC\.ask\(ST\.face, 'hd', RT\.up\), z = zoomMin\(capsOf\(vt\)\); delete h\.facingMode; if \(z\) h\.advanced = z;/);
  /* what the camera really gives can be read on the phone */
  assert.match(CAM, /API\.info = camInfo;/);
  assert.match(CAM, /console\.info\('\[studio cam\] '/);
});

test('the page cannot be pinched larger, and if a phone enlarges it anyway there is a visible 1x', () => {
  assert.match(CSS, /\.cm\{[^}]*touch-action:pan-x pan-y\}/);
  assert.match(CAM, /\['gesturestart', 'gesturechange', 'gestureend'\]\.forEach\(function \(k\) \{[^\n]*e\.preventDefault\(\)/);
  assert.match(CAM, /class="cm-fit" data-cm="fit" id="cmFit" hidden aria-label="' \+ esc\(t\('fitA'\)\) \+ '">1×<\/button>/);
  const fit = /fitA: \[([^\]]*)\]/.exec(CAM); assert.ok(fit, 'fitA');
  assert.strictEqual(fit[1].split("', '").length, 3, 'English, German, Spanish');
  const chip = /\.cm-fit\{[^}]*\}/.exec(CSS)[0];
  assert.match(chip, /min-width:64px;height:48px/);
  /* double tap stays the camera flip: the way back is its own button */
  assert.doesNotMatch(CAM, /dblclick[^\n]*fitPage/);
});

test('inside the app\'s frame the top is not kept free twice', () => {
  assert.match(CSS, /\.cm\.is-framed \.cm-top\{padding-top:calc\(var\(--cm-st,0px\) \+ 10px\)\}/);
  assert.match(CSS, /\.cm\.is-framed \.cm-tools\{top:calc\(var\(--cm-st,0px\) \+ 58px\)\}/);
  assert.match(CAM, /function framed\(\)/);
  assert.match(CAM, /--cm-st/);
});

test('the page loads the new camera files', () => {
  assert.match(HTML, /cam\.css\?v=([7-9]|\d{2,})"/);
  assert.match(HTML, /cam-core\.js\?v=([3-9]|\d{2,})"/);
  assert.match(HTML, /cam\.js\?v=(1[1-9]|[2-9]\d|\d{3,})"/);
});
