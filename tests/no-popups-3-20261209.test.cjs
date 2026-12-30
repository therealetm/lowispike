/* 9 Dec 2026, LS-NO-POPUPS-3 (Emmanuel: no pop-ups or slide-up sheets, everything a page with a working Back): the last smaller
   overlays found in the sweep are pages too. The gym room's cards and drawers, the life tree's inner sheets, the Christmas tab in
   Circle, the install guide and Shop's quick views get the dark glass page shell of sheet-page.css, their close is a Back top left
   (EN/DE/ES), and Back, Escape and the phone's Back step back. Inside the Studio the phone's Back closes its pages first. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const css = read('sheet-page.css');

test('the five overlays are full pages: fixed, full screen, page background, no blur, no rounded card', () => {
  const at = css.indexOf('LS-NO-POPUPS-3');
  assert.ok(at > 0, 'the LS-NO-POPUPS-3 section exists');
  const sec = css.slice(at);
  assert.match(sec, /:is\(\.gy-card, \.tol-sh, \.ig-ov, \.stp-qv, \.csp-santa-pane\) \{[^}]*position: fixed !important; inset: 0 !important;[^}]*border-radius: 0 !important;[^}]*backdrop-filter: none !important;[^}]*background: var\(--ld-bg, #040a18\)/);
  assert.match(sec, /:is\(\.gy-card > \.gy-cin, \.tol-sh > \.tol-shc, \.ig-ov > \.ig-ovcard, \.stp-qv > \.stp-qv-card\) \{[^}]*height: 100% !important;[^}]*max-height: none !important;[^}]*border-radius: 0 !important;[^}]*transform: none !important;[^}]*animation: none !important;/);
  assert.match(sec, /calc\(env\(safe-area-inset-top, 0px\) \+ 66px\) max\(16px, calc\(\(100% - 520px\) \/ 2\)\)/, 'one column of at most 520 px under the Back band');
  assert.match(sec, /\.stp-qv \.stp-foot > \.stp-pill\[data-stp="qv-close"\] \{ display: none !important; \}/, 'the old "Back to list" pill gives way to the round Back');
});

test('their own close is the round back top left, the same spot and size as every page', () => {
  const sec = css.slice(css.indexOf('LS-NO-POPUPS-3'));
  assert.match(sec, /:is\(\.gy-card \.gy-x, \.tol-sh \.tol-shx, \.ig-ov \.ig-ovx, \.stp-qv \.stp-foot > \.stp-close, \.csp-santa-pane > \.csp-santa-back\) \{\s*position: fixed !important;[^}]*top: calc\(env\(safe-area-inset-top, 0px\) \+ 10px\) !important; left: calc\(env\(safe-area-inset-left, 0px\) \+ 14px\) !important;[^}]*width: 46px !important; height: 46px !important;[^}]*border-radius: 50% !important;/);
  assert.match(sec, /\.csp-santa-back\):focus-visible \{ outline: 2px solid #8fe7ff;/);
});

test('every close there is labelled Back in EN/DE/ES with a back arrow, not an X', () => {
  const gym = read('gym-room.js');
  assert.match(gym, /back: \['Back', 'Zurück', 'Atrás'\]/);
  /* 24 Dec 2026 (the rooms redesign): the machine card and the drawer are ONE kind of page in the room now, with one Back that says
     "Back" in words beside its arrow (every button says what it does) */
  assert.strictEqual((gym.match(/<button type="button" class="wk-back" data-gym="x">' \+ ART\.back\(\) \+ '<span>' \+ esc\(t\('back'\)\) \+ '<\/span><\/button>/g) || []).length, 1, 'the one in-room page');
  assert.doesNotMatch(gym, /card && e\.target === card\) \{ closeCard\(\)/, 'no backdrop to tap');
  const ig = read('install-guide.js');
  assert.match(ig, /o_back: \['Back', 'Zurück', 'Atrás'\]/);
  assert.match(ig, /class="ig-ovx" data-ig="close" aria-label="' \+ T\('o_back'\) \+ '">' \+ I\.back \+ '<\/button>/);
  const sp = read('store-picks.js');
  assert.strictEqual((sp.match(/class="stp-orb stp-close" data-stp="qv-close" aria-label="' \+ esc\(T\('Back', 'Zurück', 'Atrás'\)\)/g) || []).length, 2, 'cart and product quick view');
  assert.doesNotMatch(sp, /Close cart|Close product/);
  const cg = read('circle-games.js');
  assert.match(cg, /b\.className = 'csp-santa-back'; b\.setAttribute\('aria-label', L\('Back', 'Zurück', 'Atrás'\)\)/);
  const lt = read('life-tree.js');
  assert.match(lt, /class="tol-shx" data-sh="close" aria-label="' \+ esc\(tr\('back'\)\) \+ '">' \+ IC\.back/);
  assert.match(lt, /back: \['Back', 'Zurück', 'Atrás'\]/);
});

test('Escape (and so the phone\'s Back, back-swipe.js) steps back on each page', () => {
  /* 24 Dec 2026 (the rooms redesign): the room's open page closes first and the key goes no further (the room itself stays open) */
  assert.match(read('gym-room.js'), /if \(e\.key !== 'Escape' \|\| !view \|\| !D\.querySelector\('#mv-screen \.wk-view'\)\) return;/);
  assert.match(read('gym-room.js'), /e\.stopImmediatePropagation\(\); closeCard\(\);/);
  assert.match(read('install-guide.js'), /if \(e\.key === 'Escape' && D\.getElementById\('igOv'\)\) closeOverlay\(\);/);
  assert.match(read('store-picks.js'), /if \(qv\) return closeQuick\(\);/);
  assert.match(read('life-tree.js'), /if \(sheet\) closeSheet\(\); else close\(\);/);
  const cg = read('circle-games.js');
  assert.match(cg, /santaEl\.setAttribute\('role', 'dialog'\); santaEl\.setAttribute\('aria-modal', 'true'\);/, 'the phone\'s Back finds it as the top layer');
  assert.match(cg, /if \(e\.key !== 'Escape' \|\| !santaEl \|\| e\.defaultPrevented\) return;[^\n]*if \(m && m !== santaEl\) return; e\.preventDefault\(\); santaBack\(\);/);
  assert.match(cg, /if \(g\.santa\) \{ if \(cur !== 'santa'\) santaFrom = cur;/, 'Back returns to the Circle tab it came from');
});

test('inside Circle the life tree\'s page goes on the body (Community\'s bar stayed on top) and leaves with the tree', () => {
  const lt = read('life-tree.js');
  assert.match(lt, /if \(inline\) \{\s*sheet\.classList\.add\('tol-ov', 'tol-shb'\); D\.body\.appendChild\(sheet\);/);
  assert.match(lt, /if \(!host\.isConnected \|\| ov !== host\) \{ mo\.disconnect\(\); closeSheet\(\); \}/);
  assert.match(lt, /sheet\.addEventListener\('click', e => \{ if \(e\.target\.closest\('\[data-sh="close"\]'\)\) \{ closeSheet\(\); return; \}/, 'no backdrop to tap');
});

test('the Studio: the phone\'s Back closes the copy fallback, the Swipe file library and the members page before #view', () => {
  /* changed 10 Dec 2026 (owner message 13: one Studio screen, see DECISIONS.md "10 Dec 2026: the Studio is one screen"): one page stack for
     every surface (studio/pages.js): each open page is one history step, the phone's Back and the round Back close the newest one, so
     the copy fallback, the members page and the camera close before the video page under them; #view no longer reopens from the hash
     on Back (fromHash runs once, at start) */
  const st = read('studio/index.html'), pg = read('studio/pages.js');
  assert.doesNotMatch(st, /addEventListener\('popstate', fromHash\)/, 'Back never opens a video page');
  /* changed 10 Dec 2026 (review of owner message 13): the Talking camera (#spRec, never "on") and its feed (.sp-feed) are watched too */
  assert.match(pg, /var FOREIGN = '#view\.on, #fb\.on, #mlock:not\(\[hidden\]\), \.ml-admin, #aiuse\.on, #amFood\.on, #vwords\.on, #kxpage:not\(\[hidden\]\), #ccamPage, #spRec, \.sp-feed, #stTour';/); /* 30 Dec 2026, the Studio's guided tour (tests/studio-tour-20261230.test.cjs): its Back step joined the list */
  assert.match(pg, /if \(el\.id === 'spRec'\) \{ var rc = el\.querySelector\('\[data-sp="rclose"\]'\);/, 'Back on the camera closes the camera, not the Studio');
  assert.match(pg, /history\.pushState\(\{studioPg: pushed \+ 1\}, '', location\.href\)/, 'one history step per page, the URL unchanged');
  /* 29 Dec 2026: still quiet; and a page that opened meanwhile gets its own step now (tests/studio-one-screen.test.cjs runs it). Before: without the sync(). */
  assert.match(pg, /if \(skip > 0\) \{ skip--; e\.stopImmediatePropagation\(\); if \(!skip\) sync\(\); return; \}/, 'a page closed by its own Back takes its step back quietly');
  assert.match(pg, /if \(pushed > 0\) \{ e\.stopImmediatePropagation\(\); pushed--; var l = open\(\), el = l\[l\.length - 1\]; if \(el\) shut\(el\);/, 'the newest page closes first');
  assert.match(pg, /if \(el\.id === 'fb'\) \{ el\.classList\.remove\('on'\); return; \}/); assert.match(pg, /if \(el\.id === 'ccamPage'\) \{ if \(W\.LowiCompanionCam && W\.LowiCompanionCam\.close\) W\.LowiCompanionCam\.close\(\); else el\.remove\(\); return; \}/);
  assert.match(pg, /if \(el\.classList\.contains\('ml-admin'\)\) \{ el\.remove\(\); return; \}/);
  assert.ok(st.indexOf('<script src="pages.js?v=') > 0 && st.indexOf('<script src="pages.js?v=') < st.indexOf('<script src="home.js?v='), 'the stack is there before the screen');
});
