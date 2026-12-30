'use strict';
/* 20 Dec 2026 (Emmanuel: "Creator School is so random. Why didn't you just put it in the menu bar next to Swipe File, Studio, and
   Download? ... the buttons ... add viral video, edit, study the rest, paste link, most viewed, search swipe file, it's also designed and
   placed badly"): the School is the fourth tab of the Studio's top bar, and the Swipe file has one calm toolbar: the search with the sort
   inside it, one round + (paste a link; "add many" inside it for the owner), and the owner's quiet Edit and Study the rest · N. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const HOME = R('studio/home.js'), SH = R('studio/index.html'), HUB = R('studio/hub.css'), UI = R('studio/school.js'), SCSS = R('studio/school.css');
const fnBody = (src, name) => { const i = src.indexOf('function ' + name + '('); assert.ok(i > 0, name); const j = src.indexOf('\n  function ', i + 10); return src.slice(i, j > 0 ? j : undefined); };

test('the top bar: Swipe file, Studio, Download, School, then the round picture', () => {
  const rail = fnBody(HOME, 'railHTML');
  const a = rail.indexOf("tabB('swipe'"), b = rail.indexOf("tabB('me'"), c = rail.indexOf("tabB('dl'"), d = rail.indexOf("tabB('school'"), e = rail.indexOf('class="st-pf');
  assert.ok(a > 0 && b > a && c > b && d > c && e > d, 'four tabs in that order, the picture last');
  assert.match(rail, /school\(\) \? tabB\('school', t\('tSchool'\), W\.StudioSchool\.title\(\)\) : ''/, 'only when the School is loaded; it says its full name');
  assert.match(HOME, /tSchool: \['SKL', 'SKL', 'SKL'\]/, 'changed 30 Dec 2026, the owner: "let\'s call it SKL"; the spoken label and the page say Creator School');
  assert.match(HOME, /tSwipeT: \['Swipe file', 'Swipe-Datei', 'Swipe'\]/, 'a shorter Spanish tab name, so four tabs fit at 320 px');
  assert.match(rail, /tabB\('swipe', t\('tSwipeT'\), t\('tSwipeT'\) !== t\('tSwipe'\) \? t\('tSwipe'\) : ''\)/, 'the short tab still says the full name to VoiceOver');
  assert.match(HOME, /if \(ht0 === 'swipe' \|\| ht0 === 'dl' \|\| ht0 === 'you' \|\| ht0 === 'me' \|\| ht0 === 'school'\) HT = ht0;/, 'the tab is remembered for the visit');
});

test('the full-width School row under the top bar is gone; the School tab draws the School into the pane', () => {
  const hub = fnBody(HOME, 'hubPaint');
  assert.doesNotMatch(hub, /st-scs|schoolRow/);
  assert.doesNotMatch(SCSS, /\.st-scs/);
  assert.match(hub, /HT === 'school' \? schoolHost\(\) : null/);
  assert.match(hub, /if \(HT === 'school'\) W\.StudioSchool\.mount\(el\);/);
  assert.match(hub, /if \(HT === 'school' && !school\(\)\) HT = firstTab\(\);/, 'no School file, no empty tab');   /* 29 Dec 2026 (the owner: a moved tab "snaps back"; a page opens "the thing that's at number 1", DECISIONS.md). Before: the Swipe file */
  assert.match(HOME, /showTab: function \(k\) \{ if \(!hub\(\) \|\| \['swipe', 'me', 'dl', 'school', 'you'\]\.indexOf\(k\) < 0\) return;/);
});

test('school.js: in the tab it mounts (no page, no Back); open() in the tab switches to the tab; lessons stay pages', () => {
  assert.match(UI, /function mount\(host\) \{/);
  assert.match(fnBody(UI, 'mount'), /host\.classList\.add\('sc-page', 'sc-tab'\)/, 'the School\'s one click listener works in the tab');
  assert.match(fnBody(UI, 'open'), /if \(HUB\) \{[\s\S]*sessionStorage\.setItem\('lowi\.studio\.hubtab', 'school'\)[\s\S]*W\.StudioHome\.showTab\('school'\);[\s\S]*return;/);
  assert.match(fnBody(UI, 'repaint'), /if \(TABEL && TABEL\.isConnected\)/, 'the tab repaints when the server answers');
  assert.match(UI, /W\.StudioSchool = \{open: open, load: load, mount: mount,/);
  assert.match(UI, /page\('sclesson'|function openLesson/);
  /* changed 29 Dec 2026 (the bento box): the School's name is the head compartment's title, not a small line over the card. Before: /\.sc-eye\{/ */
  assert.match(SCSS, /\.sc-h\{/); assert.doesNotMatch(SCSS, /\.sc-eye/);
});

test('mount draws the front page into the tab element and loads once', () => {
  const calls = [];
  const el = {classList: {list: [], add() { this.list.push(...arguments); }}, innerHTML: '', isConnected: true};
  const W = {location: {search: '?hub=1', pathname: '/studio/', hash: ''}, sessionStorage: {setItem() {}}, StudioPages: {push() { return {}; }, get() { return null; }, close() {}},
    StudioSchoolCore: {price: () => '', progress: () => ({done: 0, total: 0, next: null}), button: () => ({main: 'wish'}), modules: () => [], mins: () => 0},
    StudioHome: {showTab: k => calls.push('tab:' + k)}};
  const D = {readyState: 'complete', addEventListener() {}, documentElement: {classList: {contains: () => false}}, querySelectorAll: () => [], getElementById: () => null};
  const ls = {}; const localStorage = {getItem: k => ls[k] || null, setItem: (k, v) => { ls[k] = v; }, removeItem: k => { delete ls[k]; }};
  const ctx = {window: W, document: D, localStorage, navigator: {language: 'en'}, fetch: () => { calls.push('fetch'); return new Promise(() => {}); }, setTimeout, Promise, JSON, Date, Math, String, Array, Object, Number, RegExp, Error, history: {replaceState() {}}};
  vm.createContext(ctx); vm.runInContext(UI.replace(/\}\)\(window, document\);\s*$/, '})(window, document);'), ctx);
  const S = W.StudioSchool; assert.ok(S && S.mount);
  S.mount(el);
  assert.ok(el.classList.list.includes('sc-tab') && el.classList.list.includes('sc-page'));
  /* changed 29 Dec 2026 (the bento box). Before: <p class="sc-eye"> and class="sc-pg" */
  assert.match(el.innerHTML, /<h2 class="sc-h">Creator School<\/h2>/);
  assert.match(el.innerHTML, /class="bx sc-pg"/);
  S.open();
  assert.ok(calls.includes('tab:school'), 'open() in the tab shows the tab instead of a page');
});

test('the Swipe file toolbar: search with the sort inside, one + , the owner\'s quiet chips; nothing full width', () => {
  const tb = fnBody(SH, 'toolbarHTML');
  assert.match(tb, /<div class="st-swr"><div class="st-qw">/, 'the search pill');
  assert.ok(tb.indexOf('class="st-sort"') > tb.indexOf('st-q"') && tb.indexOf('class="st-sort"') < tb.indexOf('class="st-plus"'), 'the sort sits inside the search pill, the + after it');
  assert.match(tb, /data-sort="' \+ \(nv \? 'new' : 'views'\) \+ '" aria-label="' \+ esc\(sa\) \+ '"/, 'one tap flips the sort; it says what it does');
  assert.match(tb, /\(EDIT \? '' : '<button type="button" class="st-plus" data-sw="plus" aria-label="' \+ esc\(t\('plusA'\)\) \+ '">'/, 'the + is hidden while editing');
  assert.match(tb, /OWNER && FULL && \(tools \|\| left > 0\) \? '<div class="st-swc">'/, 'the second row is the owner\'s only');
  assert.match(tb, /!EDIT && left > 0 \? chip\('data-sw="study"/, 'Study the rest only while something is left');
  assert.doesNotMatch(tb, /ld-btn--block|addViral/, 'no full-width button, no second add button');
  assert.match(fnBody(SH, 'paintHubTop'), /top\.innerHTML = toolbarHTML\('qh', left, true\);/);
  assert.match(fnBody(SH, 'paintTop'), /TAB === 'swipe' \? toolbarHTML\('q', SW\.length - k, false\)/, 'the Swipe file page wears the same toolbar (Edit stays in its header)');
  for (const k of ['searchS', 'sortVS', 'sortNS', 'sortA', 'plusA']) assert.match(SH, new RegExp(k + ": \\['[^']+', '[^']+', '[^']+'\\]"), k + ' EN/DE/ES');
});

test('the + : members paste at once; the owner\'s several links or nothing open Add viral videos (add many), one link is saved', () => {
  const p = fnBody(SH, 'plus');
  assert.match(p, /if \(!\(OWNER && FULL\)\) return SS \? SS\.paste\(\) : null;/, 'everyone else: the share flow reads the clipboard inside the tap');
  assert.match(p, /if \(ls\.length > 1 \|\| !SS\) return addViralPage\(ls\.join\('\\n'\)\);/);
  assert.match(p, /if \(ls\.length === 1\) return SS\.run\(txt, 'paste'\); return addViralPage\(\);/);
  assert.match(SH, /if \(k === 'plus'\) return plus\(\);/);
  assert.match(SH, /function addViralPage\(pre\) \{/);
  assert.match(SH, /placeholder="https:\/\/www\.tiktok\.com\/@…">' \+ esc\(typeof pre === 'string' \? pre : ''\) \+ '<\/textarea>'/, 'the links come in already pasted');
  /* linksIn: only TikTok / Instagram, no doubles, at most 40 */
  const src = fnBody(SH, 'linksIn') + '\n' + fnBody(SH, 'linkOk');
  const f = new Function(src + '; return linksIn;')();
  assert.deepStrictEqual(f('a https://www.tiktok.com/@a/video/1, https://example.com/x https://www.tiktok.com/@a/video/1 https://www.instagram.com/reel/2).'), ['https://www.tiktok.com/@a/video/1', 'https://www.instagram.com/reel/2']);
  assert.deepStrictEqual(f(''), []);
});

test('styles: the big Paste link button is hidden in the Swipe file (its reading line and paste-by-hand field stay); motion respects Reduce Motion', () => {
  assert.match(HUB, /\.st-sw>\.ss-box\{margin:0\}\.st-sw>\.ss-box \.ss-paste\{display:none\}/);
  assert.match(HUB, /\.st-plus\{[^}]*width:48px;height:48px;[^}]*border-radius:50%;/, 'the + is a 48 px round target');
  assert.match(HUB, /\.st-sort\{[^}]*height:40px;min-width:44px;/);
  assert.match(HUB, /@media \(prefers-reduced-motion:reduce\)\{\.st-plus\{transition:none\}/);
  assert.match(HUB, /@media \(max-width:359px\)\{\.st-tabs\{gap:0;padding:3px\}\.st-tab\{font-size:13px;padding:0 4px\}/, 'four tabs fit at 320 px');
  assert.match(SH, /<link rel="stylesheet" href="hub\.css\?v=([7-9]|\d{2,})">/);
  assert.match(SH, /<script src="home\.js\?v=(1[1-9]|[2-9]\d)"><\/script>/);
  assert.match(SH, /<script src="school\.js\?v=([2-9]|\d{2,})"><\/script>/);
});
