/* 13 Dec 2026 (Emmanuel, iPhone Home Screen app): "when you click on upload, nothing happens", "When you click on barcode, it looks like
   the same camera", "there's never a loading mechanism, like a loading sign" and "we can't send voice note [to the companion] ... it just
   doesn't even work". Guards the camera sheet's UPLOAD and BARCODE, the shared loading sign and Misty's voice note. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const CAM = rd('cam-sheet.js'), CAMCSS = rd('cam-sheet.css'), UI = rd('apple-ui.css'), P2 = rd('redesign-p2.js'), P2CSS = rd('redesign-p2.css'), HF = rd('ride-hands-free.js');

test('camera sheet: a tap on UPLOAD opens the photo picker inside the tap and shows the gallery look', () => {
    assert.match(CAM, /else if \(k === 'm'\) \{ setMode\(\+b\.dataset\.i\); if \(mode === 0\) pick\(\); \}/);
    assert.match(CAM, /function pick\(\) \{[^\n]*\.csh-file[^\n]*f\.click\(\); \}/);
    assert.match(CAM, /class="csh-up"/);
    assert.match(CAMCSS, /\.csh-view\[data-m="lib"\] video\{opacity:0!important\}/, 'no live camera behind UPLOAD');
    assert.match(CAMCSS, /\.csh-view\[data-m="lib"\] \.csh-up\{display:grid\}/);
});
test('camera sheet: a picked photo shows at once with a spinner, then the check runs', () => {
    assert.match(CAM, /function fromFile\(f\) \{[\s\S]{0,200}URL\.createObjectURL\(f\)[\s\S]{0,200}waitCard\(pv,/);
    assert.match(CAM, /function waitCard\(url, msg\) \{\s*card\([^\n]*csh-big[^\n]*lw-spin/);
    assert.match(CAM, /waitCard\(url, aiT\('look'\)/, 'the analysis keeps the spinner');
    for (const w of ['Opening your photo…', 'Ich öffne dein Foto…', 'Abriendo tu foto…']) assert.ok(CAM.includes(w), w);
});
test('camera sheet: BARCODE looks like a barcode scanner and hands over to the live reader', () => {
    assert.match(CAM, /<b class="csh-laser"><\/b>/);
    assert.match(CAMCSS, /\.csh-view\[data-m="live"\] \.csh-frame\{width:84%[^}]*box-shadow:0 0 0 100vmax rgba\(0,0,0,\.55\)\}/, 'wide window, darkened around it');
    assert.match(CAMCSS, /\.csh-view\[data-m="live"\] \.csh-laser\{display:block[^}]*animation:cshLaser/, 'moving scan line');
    assert.match(CAMCSS, /prefers-reduced-motion:reduce\)\{[^\n]*\.csh-view\[data-m="live"\] \.csh-laser\{animation:none;top:50%\}/, 'still line under Reduce Motion');
    for (const w of ['Hold the barcode inside the frame', 'Halte den Barcode in den Rahmen', 'Mantén el código dentro del marco']) assert.ok(CAM.includes(w), w);
    assert.match(CAM, /function toLive\(\) \{ show\(false\); mode = 1; oldScanner\('live'\); \}/);
    assert.match(CAM, /W\.LowiDex\.scan\(m \|\| 'cam'\)/, 'the live reader, not the six-tile chooser (openScanner is not a window function)');
});
test('one shared loading sign, alive under Reduce Motion too', () => {
    assert.match(UI, /\.lw-spin\{[^}]*animation:lwSpin \.8s linear infinite\}/);
    assert.match(UI, /\.lw-dots i\{/);
    assert.match(UI, /prefers-reduced-motion:reduce\)\{:root \.lw-spin\{animation:lwSpin 2\.4s linear infinite!important\}/, 'beats the .apple-ui * animation:none rule');
    for (const f of ['store-picks.js', 'grocery-hunt.js', 'gift-basket.js', 'challenge-week.js', 'top-bar.js']) assert.ok(rd(f).includes('<i class="lw-spin" aria-hidden="true"></i>'), f + ' shows the loading sign');
});
test('hands-free ride: a spinner while the camera starts and the model loads', () => {
    assert.match(HF, /K\.need\.classList\.toggle\('hf-wait', S\.phase === 'asking' \|\| S\.phase === 'loading'\)/);
    assert.match(HF, /P\.state\.classList\.toggle\('hf-wait', S\.phase === 'asking' \|\| S\.phase === 'loading'\)/);
    assert.match(HF, /#hfScan \.hfs-need\.hf-wait::before/);
    assert.match(HF, /dotPaint\(\); if \(S\.scan\) scanText\(\);/, 'the lock-in screen follows asking -> loading');
});
test('Misty voice note: recorded inside the tap, live waveform, written down, then she answers', () => {
    assert.match(P2, /function micStart\(\) \{\s*if \(vnWanted\(\)\) return vnStart\(\);/);
    const s = P2.slice(P2.indexOf('function vnStart('), P2.indexOf('function vnStop('));
    assert.ok(s.indexOf('LowiMicSession.begin()') > 0 && s.indexOf('LowiMicSession.begin()') < s.indexOf('getUserMedia'), 'audio session first (mic-session.js)');
    assert.ok(s.indexOf('new AC()') < s.indexOf('getUserMedia'), 'the sound meter is made inside the tap');
    assert.ok(s.indexOf('recUi(true)') < s.indexOf('getUserMedia'), 'the recording row shows at once');
    assert.match(P2, /function vnWanted\(\) \{\s*if \(barMode\(\) !== 'misty'\) return false;/, 'Community keeps dictation');
    assert.match(P2, /createAnalyser\(\)/);
    assert.match(P2, /W\.LowiAsk\.call\(\{ action: 'transcribe', kind: 'chat'/);
    assert.match(P2, /m\.t = text\.slice\(0, 2000\); delete m\.tx; keep\(\);\s*return ask\(\);/);
    assert.match(P2, /typeof m\.t === 'string' && !m\.tx\)/, 'a note still being written down is never restored half-done');
    assert.match(P2, /function micStop\(drop\) \{ if \(VR\.on\) \{ vnStop\(!!drop\); return; \}/, '× throws it away, Send sends it');
    assert.match(P2, /rd-txing[^\n]*lw-spin/);
    assert.match(P2CSS, /\.rd-wave\.rd-real i\{animation:none/);
    assert.match(P2, /rd-think[^\n]*lw-dots/, 'Misty is thinking has a loading sign');
    assert.match(rd('supabase/functions/lowi-ai/index.ts'), /b\.kind === "chat" \?/);
});
