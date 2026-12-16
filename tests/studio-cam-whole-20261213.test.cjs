/* 13 Dec 2026 (Emmanuel, after filming with the Studio camera): "every time I take a screenshot, it zooms in ... when I finish the
   video, it zooms in ... the widest angle is actually the best ... no zooming in ... the video stutters ... the voice is not in sync ...
   take out the AI edit ... Let's just dual record ... double tap on the screen flips the camera ... take out the 3D companion ... I set
   a thumbnail once, and every time I open the camera, the thumbnail is gone". */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'studio', f), 'utf8');
const CAM = read('cam.js'), CSS = read('cam.css'), SP = read('spoken.js');

test('the screen shows the whole 9:16 frame and the camera\'s whole picture inside it (no cover crop)', () => {
  assert.match(CSS, /\.cm-stage\{position:absolute;left:50%;top:50%;width:min\(100vw,100dvh \* 9 \/ 16\);height:min\(100dvh,100vw \* 16 \/ 9\);/);
  assert.match(CSS, /\.cm-v,\.cm-clip,\.cm-still\{[^}]*object-fit:contain/);
  assert.doesNotMatch(CSS, /\.cm-stage\{[^}]*width:max\(/, 'the frame no longer runs off the screen');
});

test('photos and videos hold the whole picture with a blurred fill; spoken.js does the same with R.fit', () => {
  /* 16 Dec 2026: since the 9:16 format (tests/cam-format-20261216.test.cjs) this holds for a picture PICKED from the phone; the
     camera's own photo is the 9:16 cut the screen shows */
  assert.match(CAM, /fitBlur\(x, src, pw, ph, mir\); drawOver916\(ST\.text\)\(x, ST\.text, pw, ph\);/, 'the photo of a picked picture');
  /* changed 14 Dec 2026: fitBlur takes the part of the picture to fit (cr: the upright 3:4 middle of a square take) */
  assert.match(CAM, /function fitBlur\(x, src, w, h, mirror, sw0, sh0, cr\) \{[\s\S]{0,260}s = Math\.min\(w \/ cr\.w, h \/ cr\.h\)/, 'fit: the smaller scale');
  assert.match(SP, /function fitDraw\(x, src, sw, sh, w, h, rot, mirror\)/);
  assert.match(SP, /var fs = Math\.min\(w \/ vw, h \/ vh\)/);
  assert.match(SP, /function outW\(R\) \{ return \(R && R\.size && R\.size\.w\) \|\| OW; \}/);
  assert.match(SP, /bitrate: R\.bits \|\| 10e6/);
  assert.match(SP, /var wide = OWx > OHx; OWx = ecfg\.width = wide \? 1280 : 720/, 'the smaller fallback keeps the shape');
});

test('the voice stays on the lips: one timestamp offset for picture and sound in the exact maker', () => {
  const dec = SP.slice(SP.indexOf('function bakeDec('), SP.indexOf('function soundTrack('));
  assert.match(dec, /firstTimestampBehavior: 'cross-track-offset'/);
  assert.doesNotMatch(dec, /firstTimestampBehavior: 'offset'/);
  assert.match(dec, /mux\.addAudioChunkRaw\(new Uint8Array\(sm\.data\)/, 'the sound is copied as it is, never played and re-recorded');
});

test('the videos are made by themselves as soon as the take is in, and never by a screen recording when the phone can do better', () => {
  assert.match(CAM, /function preOK\(\) \{ var SP = W\.StudioSpoken; return !!\(SP && SP\._bake && W\.VideoDecoder && W\.VideoEncoder && W\.VideoFrame && W\.EncodedVideoChunk\); \}/);
  /* changed 14 Dec 2026: each video on its own (TikTok, YouTube), the page that shows first; one that failed is not tried again by itself */
  assert.match(CAM, /if \(!preOK\(\)\) return;\n    PRE_T = setTimeout\(function \(\) \{ if \(RT\.take !== tk \|\| tk\.job \|\| D\.hidden\) return; var id = nextOut\(tk\); if \(id\) makeOut\(tk, id, true\); \}, 900\);/);
  assert.match(CAM, /tk\.bad\[id\] !== keyOf\(tk, id\)/);
  assert.match(CAM, /if \(!preOK\(\)\) \{ job\.vs\.push\(prime\(tk\.url, false\)\);/, 'no extra player unlocked when the exact way is there');
  assert.match(CAM, /if \(job\.dead \|\| m === 'cancel' \|\| m === 'tap'\) throw e; return slow\(\);/, 'the slow way only after the exact way failed');
});

test('double tap on the picture flips the camera; in PHOTO with a picked picture it brings the camera back', () => {
  assert.match(CAM, /wireSwipe\(\); wirePick\(\); wireFlip\(\);/);
  assert.match(CAM, /if \(now - t0 < 330 && Math\.abs\(e\.clientX - x0\) < 40 && Math\.abs\(e\.clientY - y0\) < 40\) \{ t0 = 0; flip\(\); return; \}/);
  assert.match(CAM, /if \(ST\.mode === 'photo' && RT\.still && !RT\.stillOff\) \{ RT\.stillOff = true;/);
  assert.match(CAM, /ST\.face = ST\.face === 'user' \? 'environment' : 'user'; keep\(\);/);
  assert.doesNotMatch(CAM, /\bDRAG\b/, 'nothing left from the sticker drag');
  assert.match(CAM, /if \(k === 'flip'\) return flip\(\);/, 'the Flip button does the same');
});

test('the back camera starts on its widest lens where the phone has one; the 0.5× / 1× chip switches', () => {
  assert.match(CAM, /var ULTRA = \/ultra\/i/);
  assert.match(CAM, /if \(ultra\) \{ delete vid\.facingMode; vid\.deviceId = \{exact: ultra\}; \}/);
  assert.match(CAM, /zm\.textContent = ST\.wide \? '0\.5×' : '1×'/);
  assert.match(CAM, /if \(k === 'zoom'\) \{ if \(RT\.rec\) return; ST\.wide = !ST\.wide; keep\(\); if \(RT\.stream\) startCam\(\); return; \}/);
  assert.match(CSS, /\.cm-zoom\{[^}]*min-width:44px;height:44px/, 'a real touch target');
  for (const k of ['zoomA', 'zoomN']) assert.match(CAM, new RegExp(k + ": \\['[^']+', '[^']+', '[^']+'\\]"), k + ' in three languages');
});

test('the picked picture stays: kept on the phone, shown again at the next open, the Spoken thumbnail when none was picked here', () => {
  /* 13 Dec 2026, trays: the picked pictures are kept as a tray (tray.photo, the one in use sel.photo); the one picture kept by the
     first pass ('still') or else the Spoken thumbnail becomes the first picture of an empty tray */
  assert.match(CAM, /keptPut\('tray\.' \+ m, list\)/);
  /* changed 16 Dec 2026 (space-delete, Emmanuel: \"When I want to delete it, it needs to be actually deleted\"): only a tray that was never filled; one emptied on purpose stays empty */
  assert.match(CAM, /var first = TRAY\.photo\.length \|\| Array\.isArray\(r\[0\]\) \? null : \(r\[4\] && r\[4\]\.size \? Promise\.resolve\(r\[4\]\) : spokenThumb\(\)\);/);
  assert.match(CAM, /W\.indexedDB\.open\('lowi-studio-cam', 1\)/);
  assert.match(CAM, /var sel = a\.spThumbSel \|\| 'main', key = sel === 'main' \? a\.id : a\.id \+ ':' \+ sel;/, 'the same key spoken.js uses');
  assert.match(CAM, /var bgStill = !!\(RT\.still && !RT\.stillOff && !hasClip && !after && !rev && !RT\.stream && !RT\.starting\);/, 'behind the text in every mode while the camera is off');
});

test('no 3D companion and no AI edit left on the camera screen; Dual is on', () => {
  for (const s of ['stickerOn', 'loadSticker', 'wireSticker', 'drawStk', "data-cm=\"manual\"", "action: 'transcribe'", 'cm-safe']) assert.ok(!CAM.includes(s), 'gone: ' + s);
  assert.ok(!CSS.includes('.cm-stk'), 'no sticker style');
  assert.match(CAM, /if \(!ST\.dual13\) \{ ST\.dual = true; ST\.dual13 = 1; \}/);
});

test('the exact maker reads a recorder\'s file in pieces and Chrome\'s VP9 recording (found walking the camera, 13 Dec 2026)', () => {
  /* a fragmented recording names a far shorter length in its header (0.21 s for a 4 s take): the length comes from the pictures */
  assert.match(SP, /var sDur = 0; vs0\.forEach\(function \(sm\) \{ var e = \(sm\.cts \+ sm\.duration\) \/ tsV; if \(e > sDur\) sDur = e; \}\);/);
  assert.match(SP, /var dur = sDur \|\| \(vt\.duration \/ tsV\)/);
  /* Chrome writes VP9 level 0 into its mp4; the decoder refuses that name and a VP9 box as description */
  assert.match(SP, /var vcodec = String\(vt\.codec \|\| ''\)\.replace\(\/\^\(vp09\\\.\\d\\d\)\\\.00\\\.\/, '\$1\.61\.'\);/);
  assert.match(SP, /var b = es\[i\]\.avcC \|\| es\[i\]\.hvcC; if \(b\) return boxBytes\(b\);/);
  assert.ok(!/es\[i\]\.vpcC/.test(SP));
});
