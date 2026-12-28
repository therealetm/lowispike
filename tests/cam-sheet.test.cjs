/* Redesign B (11 Dec 2026, cam-sheet.js): the camera sheet over Misty's scene with its own small result card. It reuses the
   existing food photo check, verdict, meal log and share-to-Community paths, never writes into the chat, and keeps the old
   scanner reachable. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const JS = rd('cam-sheet.js'), CSS = rd('cam-sheet.css'), HTML = rd('index.html');
const CODE = JS.replace(/\/\*[\s\S]*?\*\//g, '');

test('index loads the camera sheet once, after Phase 2-5', () => {
    const a = HTML.indexOf('redesign-p2.js'), b = HTML.indexOf('<script src="cam-sheet.js');
    assert.ok(a > 0 && b > a, 'cam-sheet after redesign-p2');
    assert.strictEqual(HTML.split('<script src="cam-sheet.js').length, 2);
    assert.strictEqual(HTML.split('href="cam-sheet.css').length, 2);
});
test('has its own switch and opens from the Home bar camera button', () => {
    assert.match(JS, /'lowi\.redesign\.camsheet'/);
    assert.match(JS, /get\('rdcam'\)/);
    assert.match(JS, /#rdDock \[data-rd="cam"\]/);
    /* 28 Dec 2026: Home's button says "Scan product" and opens the barcode reader at once; the sheet is the way when there is no reader */
    assert.match(JS, /stopImmediatePropagation\(\); if \(!scan\(\)\) show\(true\)/);
});
test('three swipeable modes, PHOTO first, with scan corners, a close button and a shutter', () => {
    assert.match(JS, /MODES = \['lib', 'photo', 'live'\]/);
    assert.match(JS, /mode = 1/);
    for (const w of ['UPLOAD', 'PHOTO', 'BARCODE']) assert.ok(JS.includes("'" + w + "'"), w);
    assert.match(JS, /setMode\(mode \+ \(dx < 0 \? 1 : -1\)\)/, 'left/right swipe changes mode');
    assert.match(JS, /csh-frame/); assert.match(JS, /data-csh="x"/); assert.match(JS, /csh-shut/);
    assert.match(CSS, /height:60vh/, 'the sheet covers the lower 60%');
    assert.match(CSS, /csh-done \.csh-sheet\{height:auto;min-height:35vh/, 'the result card shrinks it to about 35%');
});
test('reuses the existing food check, verdict, log and share; nothing goes into the chat', () => {
    assert.match(JS, /A\.analyse\(u, \{ lang: l, askConsent: true/);
    assert.match(JS, /MR\.verdict\(dishes/); assert.match(JS, /MR\.headline\(v, l\)/);
    assert.match(JS, /V\.logMeal\(seed\)/);
    assert.match(JS, /MS\.share\(url, m\)/);
    assert.ok(!/LowiAsk|rdPanel[^\n]*append|fetch\(/.test(CODE.replace(/D\.getElementById\('rdPanel'\)/, '')), 'no chat insertion, no own network call');
    assert.ok(!/paywall|checkout|stripe/i.test(CODE), 'no paywall code');
});
test('the old scanner stays reachable and BARCODE uses the existing live scanner', () => {
    assert.match(JS, /oldScanner\('live'\)/);
    assert.match(JS, /if \(!W\.LowiFoodAI \|\| !W\.LowiFoodAI\.analyse\) return;/);
    assert.match(JS, /data-csh="old"/);
});
test('the camera stops when the sheet closes or the app is hidden', () => {
    assert.match(JS, /function camOff\(\)[^\n]*getTracks\(\)\.forEach/);
    assert.match(JS, /if \(D\.hidden\) camOff\(\)/);
});
test('each scan logs under its own meal id, so a second meal is not refused as a duplicate', () => {
    assert.match(JS, /cur\.id = 'cam:' \+ Date\.now\(\)/);
    assert.match(JS, /const seed = \{ id: cur\.id,/);
});
test('works with Back everywhere: no second Back, two-finger home and Escape close it', () => {
    assert.match(JS, /setAttribute\('data-rda', 'skip'\)/);
    assert.match(JS, /isOpen: \(\) => !!\(el && el\.classList\.contains\('on'\)\)/);
    assert.match(JS, /e\.key === 'Escape'/);
});
