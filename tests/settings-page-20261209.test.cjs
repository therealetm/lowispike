/* 9 Dec 2026 (Emmanuel: "that profile icon where you get to settings ... make that an actual interface, not a pop-up ... I actually
   don't want any pop-ups anymore ... the back buttons don't work"): Settings (community-me.js) is a full page, every row keeps working,
   what a row opens is shown as a page, and Back brings Settings back where you were. Browser walk: see TESTING.md. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const M = require('../community-me.js');
const JS = R('community-me.js'), CSS = R('community-me.css');

test('Settings is a full page in the design system shell with Back top left, in EN, DE and ES', () => {
    assert.strictEqual(M.PAGE.id, 'cmePage');
    assert.match(JS, /pg\.id = PAGE\.id; pg\.className = 'cme-ov cme-pg ld-shell'/);
    assert.match(JS, /role', 'dialog'\); pg\.setAttribute\('aria-modal', 'true'\)/, 'Android back (back-swipe.js) finds it as the top layer');
    assert.ok(!/R2\.sheet\(/.test(JS) && !/cme-back/.test(JS), 'no sheet, no scrim');
    assert.deepStrictEqual([M.TX.en.back, M.TX.de.back, M.TX.es.back], ['Back', 'Zurück', 'Atrás']);
    for (const l of ['en', 'de', 'es']) assert.ok(M.TX[l].copied, l + ' copied');
});

test('every row has a kind: works in place, opens a page and comes back, or starts the tour', () => {
    const ids = M.GROUPS.flatMap(g => g.ids);
    for (const id of ids) assert.ok(['stay', 'go', 'page'].includes(M.rowKind(id)), id);
    for (const id of ['language', 'aura', 'vr', 'invite', 'deleteAccount', 'support']) assert.strictEqual(M.rowKind(id), 'stay', id);
    assert.strictEqual(M.rowKind('tutorial'), 'go');
    for (const id of ['cycle', 'presence', 'people', 'sky', 'galaxyStill', 'notifications', 'worldSound', 'feedback', 'rules', 'about', 'me']) assert.strictEqual(M.rowKind(id), 'page', id);
});

test('leaving for a row keeps the scroll position and the row, and Settings comes back when that page is gone', () => {
    assert.match(JS, /keepScroll = m \? m\.scrollTop : 0; keepRow = id;/);
    assert.match(JS, /if \(rowKind\(id\) === 'page'\) track\(before, tab0\)/);
    assert.match(JS, /stopTrack\(\);\s*if \(touring\(\)\) return;\s*open\(\);/);
    /* the Escape that closed Your details reopens Settings inside the same key press; that press must not close it again */
    assert.match(JS, /if \(e\.key === 'Escape'\) \{\s*if \(Date\.now\(\) - openedAt < 250\) return;/);
    /* Back on the delete question answers No and stays */
    assert.match(JS, /if \(asking\) \{ asking = false; render\(\);/);
});

test('a sheet a row opens is shown as a page (no handle, no scrim, no slide), Body sound included', () => {
    assert.match(JS, /const SUBS = '\.r2-ov, \.pd-ov, \.wa-panel, \.rm-ob-card-wrap'/);
    assert.match(JS, /if \(id === 'worldSound'\) \{ const A = root\.LowiWorldAudio; if \(A && typeof A\.open === 'function'\) \{ leave\(id\); A\.open\(\); return; \} \}/);
    assert.match(CSS, /\.r2-ov\.cme-sub\.cme-sub > \.r2-scrim, html:root:root:root body \.r2-ov\.cme-sub\.cme-sub \.r2-grab \{ display: none !important; \}/);
    assert.match(CSS, /\.r2-ov\.cme-sub\.cme-sub \.r2-sh\.r2-sh \{ width: 100% !important;[^}]*height: 100% !important;[^}]*transform: none !important;/);
    assert.match(CSS, /\.wa-panel\.wa-sheet\.wa-sheet\.cme-sub \{ top: 0 !important; bottom: 0 !important;/);
    assert.match(CSS, /html\.cme-sub-host #sheet \.grab \{ display: none !important; \}/);
    assert.match(CSS, /html:root body \.pd-ov\.cme-sub \{/);
});

test('Invite friends copies the link and says so on the page; the tour card still stages Settings', () => {
    assert.match(JS, /if \(id === 'invite'\) \{ try \{ root\.LowiRoomsUI\.invite\(\); \} catch \(x\) \{ \} note\(TX\[lang\(\)\]\.copied\); return; \}/);
    assert.match(CSS, /\.cme-note\.on \{ animation: cme-note/);
    assert.match(R('tutorial.js'), /'settings-sheet': \{ stage: '\.cme-ov', go: \(\) => \{ if \(W\.LowiCommunityMe\) W\.LowiCommunityMe\.open\(\); \}/);
});
