'use strict';
/* 9 Dec 2026: her in every camera where you record yourself (Studio camera, Spoken camera, Scan's live camera) */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const SP = R('studio/spoken.js'), CC = R('companion-cam.js'), SC = R('companion-cam-scan.js'), CORE = R('companion-cam-core.js');

test('Spoken camera: her face in the rail, off until turned on, only before the first part, recorded as the screen shows it', () => {
  assert.match(SP, /if \(herOK\(\)\) items\.splice\(1, 0, \['her', herLbl\(\), herOn\(R\), !idle\]\)/);
  assert.match(SP, /localStorage\.getItem\(W\.LowiCompanionCam\.ON_KEY\) === '1'/, 'off unless the user turned her on');
  assert.match(SP, /if \(k === 'her'\) \{\s*var hc = REC\.cc; if \(!hc \|\| REC\.state !== 'idle'\) return;/);
  assert.match(SP, /R\.cc\.track\(\{mirror: R\.face === 'user'\}\)/);
  assert.match(SP, /R\.mir = R\.face === 'user' && !R\.ccRec/, 'a take with her is not turned a second time');
  assert.match(SP, /if \(R\.cc\) \{ try \{ R\.cc\.detach\(\); \} catch \(e\) \{ \} R\.cc = null; \}/, 'the camera page closing lets her go');
  assert.match(SP, /herT: \['Companion', 'Begleiterin', 'Compañera'\]/);
});

test('the picture to record can be mirrored (selfie as shown) with the sign label still readable', () => {
  assert.match(CC, /H\.track = function \(to\) \{/);
  /* 9 Dec 2026 (both formats, one take): the mirror moved into paint(), used by every recorded picture (whole, 9:16, 16:9); the label
     (badge) is drawn after paint() has undone the mirror */
  assert.match(CC, /if \(mir\) \{ x\.save\(\); x\.translate\(cw, 0\); x\.scale\(-1, 1\); \}/);
  assert.match(CC, /paint\(out\.ctx, out\.cv\.width, out\.cv\.height, c, rec\.mir, src\);\s*if \(H\.want && H\.lab\) badge\(/);
  assert.ok(CC.indexOf('if (mir) x.restore();') > 0, 'the mirror is undone');
});

test('she keeps out from under the page buttons and inside the screen', () => {
  assert.match(CC, /const I = typeof o\.inset === 'function' \? o\.inset\(\) : o\.inset;/);
  assert.match(SP, /inset: \{t: 60, b: 190, r: 62\}/);
  assert.match(CORE, /a spring's overshoot never pushes her past the screen's edge/);
  const C = require('../companion-cam-core.js'), P = C.persona('leo', { care: 0.5 }), B = C.brain(P, () => 0.3);
  const a = { face: { x: 240, y: 300, r: 200 }, sh: { x: 400, y: 700 }, tilt: 0, seen: true, side: 1 }, view = { x0: 0, x1: 480, y0: 60, y1: 660 };
  for (let i = 0; i < 400; i++) { const s = B.tick(1 / 30, { a, w: 480, h: 852, view }); if (s.hidden || ['fly', 'away', 'back'].includes(B.state().act)) continue; const m = s.size * 0.6;
    assert.ok(s.x >= view.x0 + m - 0.01 && s.x <= view.x1 - m + 0.01, 'x in view ' + s.x); assert.ok(s.y >= view.y0 + m * 1.1 - 0.01 && s.y <= view.y1 - m * 0.8 + 0.01, 'y in view ' + s.y); }
});

test('main camera: a Video tile in Scan\'s live camera opens her camera page; Back comes back to the scan camera', () => {
  assert.match(SC, /b\.className = 'sj-b sj-her'/);
  assert.match(SC, /en: \['Video', 'Record a video with her on your shoulder'\]/);
  assert.match(SC, /de: \['Video', /); assert.match(SC, /es: \['Vídeo', /);
  assert.match(SC, /shutScan\(\);   \/\* the scan camera lets go first/);
  assert.match(SC, /CC\.open\(\{ onClose: backToScan \}\)/);
  assert.match(SC, /W\.LowiLiving\.scan\('live'\)/);
  assert.match(CC, /if \(p\.onClose && !gone\)/);
  assert.match(R('apple-ui.js'), /'companion-cam-scan\.js'/);
  assert.match(R('sw.js'), /STATIC\.push\("companion-cam-scan\.js", "companion-cam-core\.js", "companion-cam\.js", "companion-cam\.css"\)/);
  assert.doesNotMatch(R('index.html'), /companion-cam/, 'index.html is not touched (the scanner belongs to the Back audit)');
});

test('her camera page is one step on the shared Back list', () => {
  assert.match(CC, /S\.push\('ccam', \(\) => \{ back\(\); stack\(\); \}/);
  assert.match(CC, /if \(S && S\.drop\) S\.drop\('ccam'\)/);
});
