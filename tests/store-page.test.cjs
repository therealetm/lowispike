// 23 Nov 2026 (Emmanuel): lowispike.com opens on an app-store-style page for new visitors in a browser. Honest: no fake ratings.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const js = R('store-page.js'), css = R('store-page.css');
test('only for a new visitor in a browser: not in the installed app, not for someone who already uses it, not on a deep link, once per session', () => {
  assert.match(js, /if \(standalone\(\) \|\| ss\.get\(SEEN\) === '1'\) return false;/); assert.match(js, /return !uses\(\);/); /* 23 Nov 2026: uses() is checked last, after the in-app browser case */ assert.match(js, /location\.hash && location\.hash\.length > 1/);
});
/* changed 23 Nov 2026: real reviews now show (review-ask.js); stars and the average come only from them, never from a typed number */
test('no invented numbers: ratings only from real reviews, no chart rank or downloads', () => { const code = js.replace(/\/\*[\s\S]*?\*\//g, ''); assert.doesNotMatch(code, /No\.\s?\d|downloads|(avg|rating|stars)\s*[:=]\s*\d/i); assert.match(code, /const avg = REV\.reduce\(/); assert.match(code, /if \(!REV\.length\) return '';/); });
/* changed 23 Nov 2026: Get no longer closes the page into the old guide; it opens the share menu (see the test below) */
test('Get starts the install flow; Impressum and Privacy in the footer; three languages', () => {
  assert.match(js, /if \(b\.dataset\.lsp === 'get'\) get\(\);/); assert.match(js, /const IMPRINT = 'impressum\.html';/); /* 23 Nov 2026: own Impressum page */ assert.match(js, /href="privacy\.html"/);
  for (const l of ['en', 'de', 'es']) assert.ok(js.includes(l + ': { sub:'), l);
  /* changed 25 Nov 2026: shot-2 / shot-3 were replaced by named real screens (tests/store-shots.test.cjs checks all seven) */
  for (const i of ['1', 'chat', 'foryou', 'circle', 'studio', 'mirror', 'home']) assert.ok(fs.existsSync(path.join(__dirname, '..', 'store', 'shot-' + i + '.webp')));
});
test('it shows above the boot screen and the gate waits behind it', () => { assert.match(css, /#lspStore#lspStore\.lsp\.lsp\.lsp\.lsp\{visibility:visible!important\}/); assert.match(css, /html\.lsp-open #r2gate/); assert.match(R('index.html'), /<script src="store-page\.js\?v=/); });
test('store sections: What’s New, App Privacy (matches privacy.html), Accessibility, Information, slim top bar (23 Nov 2026)', () => {
  for (const k of ['newH', 'privH', 'accH', 'infoH']) assert.ok(js.includes(k + ": '"), k);
  assert.match(js, /p1t: 'No ads, no tracking, no analytics tools\./); assert.match(R('privacy.html'), /We do not sell your data, show ads, or use tracking or analytics tools\./);
  assert.match(js, /iAgeV: '16\+'/); assert.match(R('privacy.html'), /people aged 16 and over/);
  assert.match(js, /el\.classList\.toggle\('mini', on\)/); assert.match(css, /\.lsp\.mini \.lsp-mini::before/);
});
test('the store page is never made inert by the sign-in lock (23 Nov 2026 bug: the whole page was frozen)', () => {
  assert.match(R('index.html'), /function lockApp\(on\)\{ Array\.prototype\.forEach\.call\(document\.body\.children, el => \{ if \(el\.id === "r2gate" \|\| el\.id === "lspStore"/);
  assert.match(js, /attributeFilter: \['inert'\]/);
});
/* changed 23 Nov 2026 (his iPhone): the share menu navigator.share opens has no "Add to Home Screen", so Get on an iPhone plays the
   replay (install-replay.js, tests/install-replay.test.cjs); the small card with the arrow stays as the fallback */
test('Get on an iPhone plays the replay; the card with an arrow is the fallback; in-app browsers open Safari; Android uses its prompt (23 Nov 2026)', () => {
  assert.match(js, /if \(ios\(\)\) \{ replay\(W\.LowiInstallReplay \? W\.LowiInstallReplay\.variantFor\(UA\) : ''\); return; \}/);
  assert.doesNotMatch(/function get\(\) \{[\s\S]*?\n  \}/.exec(js)[0], /navigator\.share|shareSheet/); assert.match(js, /if \(!R \|\| !el\) return instOn\(android\(\) \? 'android' : 'after'\);/);
  assert.match(js, /if \(inapp\(\)\) \{ instOn\('inapp'\);/); assert.match(js, /e\.prompt\(\)/);
  assert.match(js, /sessionStorage\.setItem\('lowi\.a1\.skip', '1'\)/, 'continuing in the browser skips the old step-by-step guide');
  assert.match(css, /\.ix-top\{position:absolute;left:0;right:0;top:0;height:38vh/, 'the loop sits above where the share menu opens');
  for (const l of ['en', 'de', 'es']) assert.ok(js.includes(l + ": { top: '"), l);
});
/* changed 13 Dec 2026 (try first): Open goes straight into the app everywhere, so an app's browser no longer forces the page on someone
   who already uses the app there; it follows the same rule as any browser (new visitors only). The old A1 guide stays off. */
test('inside Instagram / TikTok the store page shows to new visitors like anywhere else; the old A1 guide is off (23 Nov 2026, changed 13 Dec 2026)', () => {
  const want = /function want\(\) \{[\s\S]*?\n  \}/.exec(js)[0];
  assert.doesNotMatch(want, /Instagram|TikTok/, 'no special case for in-app browsers any more');
  assert.match(want, /return !uses\(\);/);
  assert.match(js, /if \(standalone\(\) \|\| ss\.get\(SEEN\) === '1'\) return false;/);
  /* changed 20 Dec 2026 (one-door): the gate that carried the parked A1 guide (A1_OFF) is removed; nothing shows that guide before an account */
  assert.doesNotMatch(R('index.html'), /LowiA1\.html\(a1s/);
});
/* 13 Dec 2026 (Emmanuel, after a follower could not add the app to the Home Screen: "make getting into the app extremely easy ... chill with
   the Add to Home Screen"): Open goes straight in on every phone; installing first is a small link that runs the old Get */
test('Open goes straight into the app on every phone and in every app browser; nothing to install first (13 Dec 2026)', () => {
  assert.match(js, /function get\(\) \{\n    if \(REG\) \{ close\(\); try \{ const R = W\.LowiR2; if \(R && R\.showGate\) R\.showGate\('signup'\); \} catch \(e\) \{ \} return; \}\n    goBrowser\(\);\n  \}/);
  assert.match(js, /else if \(b\.dataset\.lsp === 'install'\) install\(\);/);
  assert.match(js, /function install\(\) \{\n    if \(inapp\(\)\) \{ instOn\('inapp'\);/, 'the old Get lives on behind the small link');
  assert.match(js, /const canInstall = \(\) => !inapp\(\) && \(ios\(\) \|\| android\(\)\);/, 'the link only where a Home Screen app is possible');
  /* changed 13 Dec 2026, later (owner: the page must look like the App Store, nothing added): no Home Screen link under the button */
  assert.doesNotMatch(js, /class="lsp-a2" data-lsp="install">/);
  assert.doesNotMatch(js, /esc\(t\('free'\)\)|esc\(t\('a2'\)\)/, 'no extra sentence beside or under the button');
  assert.match(js, /sessionStorage\.setItem\('lowi\.store\.got', '1'\)/, 'the app start skips its intro after Open');
  assert.match(css, /\.lsp-a2\{[^}]*min-height:44px/, 'the small link is still thumb-sized');
});
test('the button says what happens: Open / Öffnen / Abrir, and nothing to download (13 Dec 2026)', () => {
  assert.match(js, /get: 'Open', free: 'Free · no download', a2: 'Or put it on your Home Screen'/);
  assert.match(js, /get: 'Öffnen', free: 'Kostenlos · ohne Download', a2: 'Oder auf den Home-Bildschirm legen'/);
  assert.match(js, /get: 'Abrir', free: 'Gratis · sin descargar', a2: 'O ponla en tu pantalla de inicio'/);
  assert.doesNotMatch(js, /get: 'Laden'/, '"Laden" sounded like a download');
});

test('13 Dec 2026, later: a new visitor is not met by the page; it comes after the game, and its button says Register', () => {
  assert.match(js, /const REGT = \{ en: 'Register', de: 'Registrieren', es: 'Registrarse' \};/);
  /* changed 20 Dec 2026 (one-door): open() is the one sign-up sheet unless the listing is asked for by name ({store: true}) */
  assert.match(js, /function open\(o\) \{\n    if \(!\(o && o\.store\)\) \{ try \{ const Dr = W\.LowiOneDoor; if \(Dr && Dr\.open\) \{ Dr\.open\(\{ why: 'start' \}\); return null; \} \} catch \(e\) \{ \} return null; \}\n    if \(o && o\.register\) REG = true;/);
  assert.match(js, /localStorage\.setItem\('lowi\.playfirst', '1'\); if \(localStorage\.getItem\('lowi\.gate'\) !== 'done'\) localStorage\.setItem\('lowi\.gate', 'try'\);/);
  /* changed 20 Dec 2026 (one-door): where the mark cannot be kept no page opens either; that person is a visitor all the same */
  assert.doesNotMatch(js, /if \(!pf\) \{ if \(D\.body\) open\(\);/, 'the page never opens by itself');
  assert.match(R('index.html'), /return f !== "0" && \(f === "1" \|\| f === "played" \|\| !trying\(\)\); \}/);
});
