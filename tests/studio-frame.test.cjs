'use strict';
/* 13 Dec 2026 (Emmanuel: "The menu bar disappears when you go into the camera room"): the creator room opens inside the app,
   under the four-tab bar (studio-frame.js); the Studio's own way out closes the frame and never walks the app's history */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const F = R('studio-frame.js'), P1 = R('redesign-p1.js'), CSS = R('redesign-p1.css'), HTML = R('index.html'), CAM = R('studio/cam.js'), SH = R('studio/index.html');
test('loaded once, right after the bar', () => {
  const a = HTML.indexOf('<script src="redesign-p1.js'), b = HTML.indexOf('<script src="studio-frame.js');
  assert.ok(a > 0 && b > a); assert.strictEqual(HTML.split('<script src="studio-frame.js').length, 2);
});
test('the third tab opens the frame, the others close it, the bar marks the creator room', () => {
  assert.match(P1, /k === 'studio'\) \{ if \(W\.LowiStudioFrame && W\.LowiStudioFrame\.open\(\)\)/);
  assert.match(P1, /k === 'home' \|\| k === 'foryou'\) \{ const over = [^;]+; stud\(false\);/);   /* 30 Dec 2026: no Classic buttons to put away */
  assert.ok(!/rd-p1-plus/.test(P1));
  assert.match(P1, /k === 'widgets'\) \{ stud\(false\);/);
  assert.match(P1, /rd-studon'\) \? 'studio'/);
});
test('the camera may run in the frame, and stops when it closes', () => {
  assert.match(F, /allow', 'camera; microphone/);
  assert.match(F, /f\.src = 'about:blank'/);
  assert.match(F, /e\.origin !== location\.origin/);
  assert.match(F, /if \(!\/\\\/studio\\\/\/\.test\(p\)\) return destroy\(\)/);
});
test('the bar stays over the frame; no extra round Back', () => {
  assert.match(CSS, /html\.rd-p1\.rd-studon #rdDock\{display:block!important;z-index:60\}/);
  assert.match(CSS, /#rdStudio\{position:fixed;inset:0;z-index:57/);
  assert.match(F, /data-rda', 'skip'/);
});
test('inside the app the Studio asks the app to close instead of leaving', () => {
  assert.match(CAM, /if \(W\.parent !== W\) \{[\s\S]{0,420}W\.parent\.postMessage\(\{ lowiStudio: 'close' \}, W\.location\.origin\); return; \}/);
  assert.match(SH, /if \(window\.parent !== window\) \{ e\.preventDefault\(\); try \{ window\.parent\.postMessage\(\{ lowiStudio: 'close' \}/);
});
test('13 Dec 2026, second pass: the tab opens the Studio screen, the camera is its first button and fills the screen', () => {
  const HOME = fs.readFileSync(path.join(__dirname, '..', 'studio', 'home.js'), 'utf8'), P1 = fs.readFileSync(path.join(__dirname, '..', 'redesign-p1.js'), 'utf8');
  assert.match(F, /HUB = 'studio\/\?hub=1'/); assert.match(F, /fr\.src = HUB/);
  assert.match(CAM, /OLD_ROUTE = \/\[\?&\]\(owner\|s=\|hub=1\)\//, 'the camera does not take over the Studio screen');
  assert.match(HOME, /h = camHTML\(\) \+ heroHTML\(\) \+ segHTML\(\);/);
  assert.match(HOME, /camGo: \['Open the camera', 'Kamera öffnen', 'Abrir la cámara'\]/);
  assert.match(HOME, /if \(k === 'camgo'\) \{ try \{ W\.location\.href = W\.location\.pathname; \}/);
  assert.match(CAM, /hub=1\/\.test\(new URL\(D\.referrer\)\.search\) && W\.history\.length > 1\) \{ W\.history\.back\(\); return; \}/, 'the camera X goes one step back, to the Studio screen');
  assert.match(F, /H\.classList\.toggle\('rd-studcam'/);
  assert.match(CSS, /html\.rd-p1\.rd-studon\.rd-studcam #rdDock\{display:none!important\}/);
  assert.match(CSS, /html\.rd-p1\.rd-studcam #rdStudio iframe\{height:100%\}/);
  assert.match(fs.readFileSync(path.join(__dirname, '..', 'studio', 'hub.css'), 'utf8'), /html\.st-hub:not\(\.st-paged\) #back\.st-back\{display:none\}/, 'no Back on the Studio menu; a page opened from a tile has one');
  assert.match(P1, /\[data-rd="studio"\]'\)\.textContent = L\('Studio', 'Studio', 'Estudio'\)/);
});
test('13 Dec 2026, second pass: the tab capsule floats higher, more on an iPad Home Screen app', () => {
  assert.match(CSS, /:root\{--rd-lift:8px\}/);
  assert.match(CSS, /@media \(display-mode:standalone\) and \(min-width:700px\)\{:root\{--rd-lift:26px\}\}/);
  assert.match(CSS, /html\.rd-p1 body #rdDock\{padding-bottom:calc\(env\(safe-area-inset-bottom,0px\) \+ 6px \+ var\(--rd-lift,0px\)\)\}/);
  assert.match(CSS, /--sab:calc\(env\(safe-area-inset-bottom,0px\) \+ 56px \+ var\(--rd-lift,0px\)\)/);
});
test('13 Dec 2026, later: in the tab the Studio wears the app look and opens on its menu', () => {
  const HOME = fs.readFileSync(path.join(__dirname, '..', 'studio', 'home.js'), 'utf8'), HUB = fs.readFileSync(path.join(__dirname, '..', 'studio', 'hub.css'), 'utf8');
  assert.match(SH, /if\(\/\[\?&\]hub=1\/\.test\(location\.search\)\)document\.documentElement\.classList\.add\('st-hub'\)/);
  assert.match(SH, /<link rel="stylesheet" href="hub\.css\?v=\d+">/);
  /* changed 13 Dec 2026, third pass (Emmanuel: "Studio should look like the widget room"): the compact account row replaces the big
     hero and the widgets replace the tiles (pinned in the next test) */
  /* changed 13 Dec 2026, fourth pass (Emmanuel: "a top bar menu bar ... just like in the community ... the swipe file"): the menu is
     the top bar and its tabs (hubPaint), pinned in tests/studio-hub-tabs-20261213.test.cjs */
  assert.match(HOME, /if \(hub\(\) && HV === 'menu'\) \{ var y0 = W\.scrollY; hubPaint\(\);/);
  assert.match(HOME, /if \(k === 'mMenu'\) \{ HV = 'menu';/, 'one Back from the work screen to the menu');
  assert.match(HOME, /mText: \['Text on a video', 'Text auf ein Video', 'Texto sobre un vídeo'\]/);
  assert.match(HUB, /--ld-accent:#5eead4/); assert.match(HUB, /html\.st-hub,html\.st-hub body\{background:transparent!important\}/);
  assert.match(CSS, /\.rd-studon:not\(\.rd-studcam\) #rdStudio iframe\{background:transparent\}/);
});
test('13 Dec 2026, third pass: the Studio menu looks like the widget room (no big title, account row, glass widgets)', () => {
  const HOME = fs.readFileSync(path.join(__dirname, '..', 'studio', 'home.js'), 'utf8'), HUB = fs.readFileSync(path.join(__dirname, '..', 'studio', 'hub.css'), 'utf8');
  assert.match(HUB, /html\.st-hub \.st-head\{display:none\}/, 'no big "Studio" heading: the tab bar says where you are');
  /* changed 13 Dec 2026, fourth pass (Emmanuel: "a top bar menu bar ... just like in the community ... the camera button ...
     downloading ... big symbols so people understand"; the norm: glass #0B2A3A at 60 %, card radius 20, no :has() and no blur on
     repeated items after the iPhone Safari crash): the widgets became the top bar's tabs. The widget glass, the account row
     (.st-setmain) and the :has(.st-hubw) padding are gone; the room under the last card is --nav-b (tests/norm.test.cjs). */
  /* 30 Dec 2026: the bento black of bento-app.css; before, teal glass rgba(11,42,58,.6) */ assert.match(HUB, /html\.st-hub\{--nm-glass:rgba\(12,12,12,\.84\)/, 'the norm glass');
  /* 29 Dec 2026, night (the bento box, tests/bento-20261229.test.cjs): the Download cards are compartments of the box. Before: .st-dc with padding 16, radius 20 and its own glass. */ assert.match(HOME, /class="bx-t bx-low st-dc st-dcb'/); assert.doesNotMatch(HUB, /\.st-dc\{/);
  assert.doesNotMatch(HUB, /:has\(\.st-hubw\)/);
  assert.match(HUB, /@media \(prefers-reduced-motion:reduce\)\{html\.st-hub \.st-wb,html\.st-hub \.st-chip\{transition:none\}/);
  /* the camera is a tab of the top bar now (the same direct way in as the old camera widget) */
  /* changed 16 Dec 2026 (Emmanuel: "turn camera into creator ... Turn it to studio ... with a big record button"): the middle tab is
     the Studio tab (the creator space); the camera's one door is its red record button (tests/creator-space-20261216.test.cjs) */
  assert.match(HOME, /tabB\('me', t\('tCam'\)\)/, 'the Studio tab');
  assert.match(fs.readFileSync(path.join(__dirname, '..', 'studio', 'space.js'), 'utf8'), /data-h="camgo"><span class="cs-rec"/, 'the record button is the door to the camera');
  /* the old widgets' doors: Text on a video, Talking and Your texts are rows on the You tab, the Swipe file is the first tab, the
     owner's Knowledge sits in Download; AI pictures is gone (needs Google billing, off since 30 Nov 2026) */
  for (const k of ['mWork', 'mTalk', 'texts', 'know']) assert.ok(HOME.includes("row('" + k + "'"), k);
  assert.ok(!HOME.includes("wid('pics'"), 'no AI pictures door');
  for (const k of ['about', 'accounts']) assert.ok(new RegExp('function youHTML[\\s\\S]*data-h="' + k + '"').test(HOME) || HOME.includes("row('" + k + "'"), k);
  for (const k of ['agent', 'members', 'aiuse']) assert.ok(HOME.includes("row('" + k + "'"), 'owner row ' + k);
  assert.match(HOME, /if \(k === 'mUp'\) \{ HV = 'work';[^\n]*return pickFiles\(\); \}/, 'Upload opens the work screen and the file picker');
  assert.match(HOME, /wUpload: \['Upload a video', 'Video hochladen', 'Subir un vídeo'\]/);
  assert.match(HOME, /wCam: \['Camera', 'Kamera', 'Cámara'\]/);
  assert.match(SH, /StudioHome\.repaint\('swipe'\)/, 'the Swipe file is told when the cards are read');
});
test('13 Dec 2026, no white flash: the frame is made early and hidden, kept between tabs, shown only once painted', () => {
  assert.match(F, /wrap\.className = 'rdsf-pre'/);
  assert.match(F, /fr\.className = 'rdsf-wait'/);
  assert.match(F, /f\.classList\.remove\('rdsf-wait'\)/);
  assert.match(F, /function close\(\) \{[\s\S]{0,200}wrap\.classList\.add\('rdsf-pre'\)/, 'another tab hides the frame, it is not thrown away');
  assert.match(F, /setTimeout\(warm, 4000\)/);
  assert.match(F, /H\.classList\.contains\('lr-on'\)/, 'not made during the game');
  assert.match(CSS, /#rdStudio\.rdsf-pre\{visibility:hidden!important;pointer-events:none!important\}/);
  assert.match(CSS, /#rdStudio iframe\.rdsf-wait\{visibility:hidden\}/);
});
test('13 Dec 2026, no transitions between the tabs (like ChatGPT)', () => {
  assert.match(CSS, /html\.rd-p1 #main>\.tab\{transition:none!important\}/);
  assert.match(CSS, /html\.rd-p1\.cfd-on #cfFeed\{animation:none!important\}/);
  const CF = fs.readFileSync(path.join(__dirname, '..', 'community-feed.js'), 'utf8');
  assert.match(CF, /const NO_FADE = true;/); assert.match(CF, /if \(NO_FADE \|\| !D\.startViewTransition/);
});
test('loads in node without a DOM', () => { require('../studio-frame.js'); });
