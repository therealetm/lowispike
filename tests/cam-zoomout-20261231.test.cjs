/* 31 Dec 2026 (Emmanuel: "There are black bars somewhere, and also, where is my zooming out? ... There should be a button so I can always
   zoom out"): Zoom out is always in the side bar of the Studio camera, the finished video and photo are what the screen showed, and the
   room above and below the frame is never black. */
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const R = path.join(__dirname, '..'), CAM = fs.readFileSync(path.join(R, 'studio/cam.js'), 'utf8'), CSS = fs.readFileSync(path.join(R, 'studio/cam.css'), 'utf8');
const LY = require('../studio/cam-layers.js');

test('the whole picture sits inside the frame, in the middle, and nothing of it is outside', () => {
  for (const [w, h] of [[1440, 1920], [1920, 1440], [1920, 1920], [1080, 1920], [1080, 2400]]) {
    const c = LY.whole(w, h, 1080, 1920), m = LY.map(w, h, c, 1080, 1920, false);
    for (const x of [0, w]) assert.ok(m.X(x) >= -0.01 && m.X(x) <= 1080.01, w + 'x' + h + ' x');
    for (const y of [0, h]) assert.ok(m.Y(y) >= -0.01 && m.Y(y) <= 1920.01, w + 'x' + h + ' y');
    assert.ok(Math.abs(m.X(0) + m.X(w) - 1080) < 0.01 && Math.abs(m.Y(0) + m.Y(h) - 1920) < 0.01, 'in the middle');
    assert.ok(Math.abs(c.w / c.h - 9 / 16) < 1e-9);
  }
});
test('the button is there for every camera, and the choice is kept', () => {
  assert.match(CAM, /rb\('out', 'out', 'out', 'outA'\)/);
  assert.match(CAM, /if \(k === 'out'\) \{ if \(RT\.rec\) return; ST\.out = !ST\.out; keep\(\); return paint\(\); \}/);
  assert.match(CAM, /outBtn\(!!\(RT\.stream && !hasClip && !hasStill\)\)/, 'not only for the back camera');
  const w = CAM.match(/\bout: \[([^\]]*)\]/)[1].split(',').map(s => s.trim().slice(1, -1)); assert.strictEqual(w.length, 3); w.forEach(x => assert.ok(x.length <= 9, x));
});
test('a take and a photo are made the way the screen showed them', () => {
  assert.match(CAM, /out: !!ST\.out, bits: bits,/); assert.match(CAM, /if \(tk\.out && !tk\.picked\) \{[^\n]*fit: true, crop: null/);
  assert.match(CAM, /\(isOut\(\) \? LY\.whole : LY\.cover\)/);
  assert.match(CSS, /\.cm\.is-out \.cm-v,\.cm\.is-out\.is-after:not\(\.is-pickedtake\) \.cm-clip\{object-fit:contain\}/);
});
test('the room around the frame shows the same picture, and the YouTube window stays below the buttons at the top', () => {
  assert.match(CAM, /id="cmBack"/); assert.match(CSS, /\.cm-back\{position:absolute;inset:-6px/);
  assert.match(CAM, /ty = Math\.max\(low, p\.y \* Math\.max\(0, vh - b\.h\)\)/ /* 1 Jan 2027, night: and then away from the text (offText) */);
});
test('the finished video has the colours that were filmed: the file\'s own colour note reaches the decoder', () => {
  const SP = fs.readFileSync(path.join(R, 'studio/spoken.js'), 'utf8'), a = SP.indexOf('  var CP = {1:'), b = SP.indexOf('  function vDesc(', a); assert.ok(a > 0 && b > a);
  const vColor = new Function(SP.slice(a, b) + 'return vColor;')();
  const file = c => ({getTrackById: () => ({mdia: {minf: {stbl: {stsd: {entries: [{boxes: c ? [{type: 'colr', ...c}] : []}]}}}}})});
  assert.deepStrictEqual(vColor(file({colour_type: 'nclx', colour_primaries: 6, transfer_characteristics: 6, matrix_coefficients: 6, full_range_flag: 0}), {id: 1}), {primaries: 'smpte170m', transfer: 'smpte170m', matrix: 'smpte170m', fullRange: false});
  assert.strictEqual(vColor(file(null), {id: 1}), null); assert.strictEqual(vColor(file({colour_type: 'nclx', colour_primaries: 2, transfer_characteristics: 2, matrix_coefficients: 2}), {id: 1}), null, 'unknown stays unknown');
  assert.match(SP, /if \(vcs\) dcfg\.colorSpace = vcs;/); assert.match(SP, /delete dcfg\.colorSpace; return W\.VideoDecoder\.isConfigSupported\(dcfg\);/, 'a browser that refuses the note still makes the video');
});
