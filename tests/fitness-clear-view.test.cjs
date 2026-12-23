// 28 Nov 2026 (Emmanuel, after his dad (80) tried the workouts: "He can't even see or read the things, or can't even see the stick figure
// ... most people won't even read what's on that ... It's a hologramic weird thing ... redesign that completely. So an 80-year-old will
// love using it."). Mirror mode, the deadlift and the timed workout player draw a bold, solid figure on a calm room, with big words.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
test('Mirror mode: one bold outline (dark, white), the inside cut out, solid without the camera, tinted over it; no glass cells', () => {
  const m = R('mirror-move.js');
  assert.match(m, /pass\(e2, '#0a1020'\); pass\(e1, '#ffffff'\); pass\(0, '#000', 'destination-out'\); pass\(0, 'rgba\(' \+ col \+ ',' \+ a \+ '\)'\);/);
  /* changed 29 Nov 2026: an optional colour for the deadlift's far limbs. 24 Dec 2026 (the owner: "when doing the gym workouts, you
     don't see yourself"): over the camera the inside is almost clear (0.12, was 0.3), so you see yourself in the outline. */
  assert.match(m, /const col = o\.col \|\| \(o\.sync \? '61,220,132' : '255,211,77'\), a = o\.solid \? 1 : 0\.12;/);
  assert.match(m, /camera: s\.mode === 'camera'/);
  assert.doesNotMatch(m, /drifting cells inside the torso/);
  assert.match(R('mirror-hinge.js'), /const CF = W\.LowiClearFigure;/);
});
test('the rooms are calm and the words big', () => {
  const c = R('mirror-move.css'), p = R('move-player.css');
  assert.match(c, /\.mm-move b \{ font-size: clamp\(24px, 7vw, 32px\) !important;/);
  assert.match(c, /\.mm-btn \{ min-height: 54px !important;/);
  assert.match(p, /html #app #mv-player\.mp \.mp-veil \{ display: none !important; \}/);
  assert.match(p, /#mv-fig :is\(\.mph-torso, \.mph-head\)\.mph-fill \{ fill: #ffd34d !important;/);
  assert.match(p, /#mv-fig\.mp-g-thigh \.mph-thigh\.mph-fill[^{]*\{ stroke: #ff7a2f !important; \}/, 'the working part is orange');
  assert.match(p, /html #app #mv-player\.mp \.mv-big \{ font-size: clamp\(56px, 17vw, 88px\) !important;/);
});
