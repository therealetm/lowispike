'use strict';
/* 24 Dec 2026, the frame of the fourth tab (the owner: "We need to redesign widget completely because it's not working accordingly. It's
   difficult to use on an iPad and on a phone. Maybe we should just make it an interface ... just like ChatGPT or Claude ... there's a
   widget room, but the widget room has a little menu bar where you can switch ... An 80-year-old person would know how to use it, and an
   8-year-old ... Same with the settings buttons and all that weird buttons that are out there"):
   - redesign-ward.js / .css: a menu bar (a pill with the rooms Today, Kitchen, Workout and, for whom it is for, Cycle; a round gear =
     Settings) and exactly ONE room on screen; switching is instant, the last room is remembered, Back is one step;
   - Settings is one room: the one Settings page (community-me.js) laid in, the languages written out, notifications say On / Off,
     every row's page comes back to the list with one Back.
   Walked in Chromium (see the frame notes); these tests pin the rules as code. */
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const JS = R('redesign-ward.js'), CSS = R('redesign-ward.css'), NORM = R('norm.css'), CME = R('community-me.js'), CMECSS = R('community-me.css');

/* a small DOM, enough to load the frame and build its strings; nothing is on screen (the room is closed) */
function frame(lang, o) {
    o = o || {};
    const store = Object.assign({ 'lowispike.lang': lang }, o.store || {});
    const el = () => ({ classList: { add() { }, remove() { }, contains: () => false, toggle() { } }, setAttribute() { }, getAttribute: () => null, addEventListener() { }, appendChild() { }, querySelector: () => null, querySelectorAll: () => [], style: {}, dataset: {} });
    const doc = Object.assign(el(), { documentElement: Object.assign(el(), { lang }), body: el(), getElementById: () => null, createElement: el, activeElement: null });
    const win = Object.assign({ addEventListener() { }, location: { search: '' } }, o.win || {});
    const ctx = { window: win, document: doc, localStorage: { getItem: k => (k in store ? store[k] : null), setItem(k, v) { store[k] = String(v); } }, location: win.location, URLSearchParams, console, setTimeout, clearTimeout, setInterval, clearInterval, Date, JSON, Math };
    vm.runInNewContext(JS, ctx);
    return { W3: win.LowiWardV3, store };
}
const tabsOf = b => (b.match(/<button type="button" role="tab" class="w3-tab[^>]*>[^<]*<\/button>/g) || []);
const WORDS = { en: ['Today', 'Kitchen', 'Gym', 'Cycle', 'Settings'], de: ['Heute', 'Küche', 'Gym', 'Zyklus', 'Einstellungen'], es: ['Hoy', 'Cocina', 'Gym', 'Ciclo', 'Ajustes'] };
const cycleFor = on => ({ LowiCycleWidget: { canShow: () => on, html: () => (on ? '<section class="w3 cyw" data-w3="cycle"></section>' : '') } });

test('the bar (1 Jan 2027): exactly three, Today, Kitchen, Gym in EN / DE / ES, then the gear that says Settings', () => {
    for (const lang of ['en', 'de', 'es']) {
        const { W3 } = frame(lang, { win: cycleFor(true) }), b = W3._bar(), t = tabsOf(b);
        assert.deepStrictEqual(t.map(x => x.replace(/<[^>]*>/g, '')), WORDS[lang].slice(0, 3), lang + ': the three rooms, in the order of a day');
        assert.deepStrictEqual(t.map(x => x.match(/data-k="([a-z]+)"/)[1]), ['days', 'kitchen', 'move']);
        assert.ok(b.indexOf('class="w3-tabs"') < b.indexOf('class="w3-gear'), lang + ': the gear is at the right end');
        assert.match(b, new RegExp('class="w3-gear[^"]*" id="w3t-settings" data-w3a="room" data-k="settings"[^>]*aria-label="' + WORDS[lang][4] + '"'), lang + ': the gear has its word for a screen reader');
        assert.match(b, /class="w3-gear[^>]*><svg viewBox="0 0 24 24"[^>]*fill="none" stroke="currentColor" stroke-width="2"/, 'a line icon, 2 px stroke');
        assert.ok(!/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/u.test(b), lang + ': no emoji in the bar');
    }
});

test('the bar is a real tablist: one tab is selected and in the tab order, each tab names the panel', () => {
    const { W3 } = frame('en', { win: cycleFor(true) }), b = W3._bar();
    assert.match(JS, /<nav class="w3-bar" role="tablist" aria-orientation="horizontal"><\/nav><div class="w3-body" id="w3Room" role="tabpanel" tabindex="-1"><\/div>/);
    const all = b.match(/<button type="button" role="tab"[^>]*>/g);
    assert.strictEqual(all.length, 4, 'three rooms and the gear are tabs of the one tablist');
    for (const t of all) { assert.match(t, /aria-selected="(true|false)"/); assert.match(t, /aria-controls="w3Room"/); assert.match(t, /tabindex="(0|-1)"/); assert.match(t, /id="w3t-[a-z]+"/); }
    /* nothing is selected before the tab was opened once; then exactly the room on screen */
    assert.strictEqual(all.filter(t => /aria-selected="true"/.test(t)).length, 0);
    assert.match(JS, /const on = k === lit\(\); return '<button type="button" role="tab" class="w3-tab' \+ \(on \? ' on' : ''\)[^\n]*aria-selected="' \+ on \+ '"[^\n]*tabindex="' \+ \(on \? 0 : -1\)/, 'selected = lit = the one in the tab order');
    assert.match(JS, /body\.setAttribute\('aria-labelledby', tabId\(lit\(\)\)\);/, 'the panel is named by its tab');
});

test('arrow keys move through the rooms and the gear, Home and End jump; the room follows at once', () => {
    const k = JS.slice(JS.indexOf("bar.addEventListener('keydown'"), JS.indexOf("/* Today's \"Buy from your list\""));
    assert.match(k, /e\.key === 'ArrowRight' \? \(i \+ 1\) % ts\.length : e\.key === 'ArrowLeft' \? \(i \+ ts\.length - 1\) % ts\.length : e\.key === 'Home' \? 0 : e\.key === 'End' \? ts\.length - 1 : -1/);
    assert.match(k, /e\.preventDefault\(\); e\.stopPropagation\(\); go\(ts\[n\]\.dataset\.k, \{ key: true \}\);/);
    assert.match(JS, /if \(o && o\.key\) \{ const t = bar\.querySelector\('#' \+ tabId\(k\)\); if \(t\) \{ try \{ t\.focus\(\{ preventScroll: true \}\); \}/, 'the keyboard focus goes with the room');
});

test('Cycle is a room only while the cycle widget would draw something', () => {
    assert.strictEqual(frame('en', { win: cycleFor(true) }).W3.rooms().join(), 'days,kitchen,move,cycle');
    assert.strictEqual(frame('en', { win: cycleFor(false) }).W3.rooms().join(), 'days,kitchen,move', 'a man, or "Not for me": no Cycle tab');
    assert.strictEqual(frame('en').W3.rooms().join(), 'days,kitchen,move', 'the widget is not loaded: no Cycle tab');
    assert.strictEqual(frame('en', { win: { LowiCycleWidget: { html: () => '<section></section>' } } }).W3.rooms().join(), 'days,kitchen,move,cycle', 'an older widget without canShow(): what it draws decides');
    const off = frame('de', { win: cycleFor(false) }).W3;
    assert.ok(!off._bar().includes('Zyklus') && !off._bar().includes('data-k="cycle"'));
    assert.strictEqual(off.focus('cycle'), false, 'and nobody can be sent there');
    /* the room that vanished ("Not for me" tapped inside it) falls back to Today, the bar follows */
    assert.match(JS, /if \(!known\(room\)\) room = firstRoom\(\);/);
    assert.match(JS, /if \(\(k === 'cycle' && slot && !slot\.firstElementChild\) \|\| TABS\(\)\.join\(\) !== \(bar && bar\.dataset\.rooms\)\)/);
});

test('a room is the page itself: one section with the slot the room\'s content drops into, no card, no title box', () => {
    const { W3 } = frame('en', { win: cycleFor(true) });
    for (const k of ['days', 'kitchen', 'move', 'settings']) {
        const h = W3._html(k);
        assert.strictEqual((h.match(/<section/g) || []).length, 1, k);
        assert.match(h, new RegExp('^<section class="w3-room" data-w3="' + k + '" data-room="' + k + '">'), k + ': the hooks the rooms rely on');
        assert.match(h, new RegExp('<div class="w3-slot" data-slot="' + k + '" data-wait="Opening …"></div></section>$'), k + ': its slot, last');
        assert.ok(!/<header|<h[1-6]|w3-ph|class="w3 /.test(h), k + ': no header repeating the tab, no card');
    }
    assert.match(W3._html('move'), /data-room="move"><div class="w3-slot w3-pslot" data-slot="player"><\/div><div class="w3-slot" data-slot="move"/, 'the Workout keeps its stage as the first child');
    /* the cycle widget draws (and redraws, outerHTML) its own [data-w3="cycle"] element: the room section must not carry that hook */
    assert.match(W3._html('cycle'), /^<section class="w3-room" data-room="cycle"><button type="button" class="w3-back" data-w3b>.*<span>Today<\/span><\/button><div class="w3-slot" data-slot="cycle"/);
    assert.strictEqual(frame('de').W3._html('days').match(/data-wait="([^"]*)"/)[1], 'Wird geöffnet …');
    assert.strictEqual(frame('es').W3._html('days').match(/data-wait="([^"]*)"/)[1], 'Abriendo …');
    assert.match(CSS, /#rdWard3 \.w3-room>\.w3-slot:not\(\.w3-pslot\):empty::before\{content:attr\(data-wait\);font-size:16px;color:rgba\(255,255,255,\.74\)\}/, 'an empty room says so in words');
});

test('exactly one room is built and docked; switching gives the old one back first and is instant', () => {
    const go = JS.slice(JS.indexOf('function go(k, o) {'), JS.indexOf('/* ---------- what stands over the room'));
    assert.match(go, /if \(room\) scrollOf\[room\] = body\.scrollTop;/, 'the room you leave keeps its place');
    assert.match(go, /undock\(\); room = k; body\.innerHTML = '';/, 'given back, then the new room alone');
    assert.match(go, /const y = scrollOf\[k\] \|\| 0; body\.scrollTop = y;/, 'the room you come back to stands where it was');
    assert.ok(!/setTimeout\(paint|requestAnimationFrame|transition|animate/.test(go.replace(/setTimeout\(\(\) => \{ if \(room === k[^\n]*/, '')), 'no slide, no wait');
    const paint = JS.slice(JS.indexOf('function paint() {'), JS.indexOf('/* switch to the room k'));
    assert.match(paint, /if \(!sec \|\| sec\.getAttribute\('data-room'\) !== room\) \{ body\.innerHTML = roomHTML\(room\); body\.scrollTop = 0; \}/);
    const dock = JS.slice(JS.indexOf('function dock() {'), JS.indexOf('function undockMirror()'));
    assert.match(dock, /const k = room, slot = slotOf\(k\);/);
    assert.ok(!/for \(const k in EMB\)/.test(dock), 'no loop over every room: nothing runs hidden');
    assert.match(dock, /\n\s*stage\(\);\n\s*cover\(\);/, 'the Workout\'s stage and cover are still asked on every dock');
    assert.ok(!/animation:w3Down|@keyframes w3Down|translateY\(-100%\)/.test(CSS), 'the room does not drop in any more');
    assert.match(CSS, /#rdWard3\.on\{display:flex\}/);
});

/* 29 Dec 2026 (the owner: a moved tab "snaps back"; a page opens "the thing that's at number 1", DECISIONS.md). Before: it opened on the room you left (lowi.rooms.last) */
test('the tab opens on the first room of your own order, Today is the default, Settings is never it', () => {
    assert.match(JS, /const ORDER = 'lowispike\.bar\.rooms';/); assert.ok(!/LAST|localStorage\.setItem\((?!'lowi\.redesign\.ward')/.test(JS), 'nothing about the room is written here any more');
    assert.strictEqual(frame('en').W3.room(), 'days', 'nothing stored: Today');
    assert.strictEqual(frame('en', { store: { 'lowispike.bar.rooms': '["kitchen"]' } }).W3.room(), 'kitchen');
    assert.strictEqual(frame('en', { store: { 'lowispike.bar.rooms': '["move"]' } }).W3.room(), 'move');
    assert.strictEqual(frame('en', { store: { 'lowispike.bar.rooms': '["cycle"]' } }).W3.room(), 'days', 'a room this person does not have: Today');
    assert.strictEqual(frame('en', { store: { 'lowispike.bar.rooms': '["cycle"]' }, win: cycleFor(true) }).W3.room(), 'days', '1 Jan 2027: a page of Today is never what the tab opens on');
    assert.strictEqual(frame('en', { store: { 'lowispike.bar.rooms': '["settings"]' } }).W3.room(), 'days');
    assert.strictEqual(frame('en', { store: { 'lowispike.bar.rooms': '["<img>"]' } }).W3.room(), 'days', 'junk in the store: Today');
    assert.strictEqual(frame('en', { store: { 'lowispike.bar.rooms': '["cycle","move","days","kitchen"]' } }).W3.room(), 'move', 'the first one this person has');
    assert.strictEqual(frame('en', { store: { 'lowispike.bar.rooms': '{broken' } }).W3.room(), 'days');
    assert.match(JS, /if \(room === 'settings'\) room = known\(from\) && from !== 'settings' \? from : '';/, 'leaving the tab from Settings: the room before it is the one you come back to');
    assert.ok(!/removeItem|localStorage\.clear/.test(JS), 'nothing people saved is deleted');
});

test('focus(k) sends a caller to a room, also while the tab is closed; room() and focused() tell where you are', () => {
    const { W3 } = frame('en', { win: cycleFor(true) });
    for (const k of ['show', 'isOpen', 'close', 'paint', 'dock', 'hosts', 'focus', 'focused', 'on', 'room', 'rooms']) assert.strictEqual(typeof W3[k], 'function', k + '() is part of the API');
    assert.strictEqual(W3.focused(), '', 'closed: no room is on screen');
    for (const k of ['kitchen', 'move', 'cycle', 'days', 'settings']) { assert.strictEqual(W3.focus(k), true, k); assert.strictEqual(W3.room(), k, 'the room that opens next'); }
    assert.strictEqual(W3.focus('workout'), true); assert.strictEqual(W3.room(), 'move', 'other names callers may use');
    assert.strictEqual(W3.focus('today'), true); assert.strictEqual(W3.room(), 'days');
    assert.strictEqual(W3.focus('sleep'), false, 'a room that left the tab');
    assert.strictEqual(W3.focus('<x>'), false);
    assert.strictEqual(W3.room(), 'days', 'an unknown name changes nothing');
    assert.match(JS, /room = want && known\(want\) \? want : firstRoom\(\); want = '';/, 'show() opens the room that was asked for');
    /* Today's "Buy from your list" lives in the Kitchen: the frame switches before the list opens */
    assert.match(JS, /if \(e\.target\.closest && e\.target\.closest\('\[data-ms="go"\]\[data-k="shop"\]'\)\) go\('kitchen'\); \}, true\);/);
});

test('Back is one step: a page over the room closes itself; Settings goes back to your room; an empty room leaves the tab', () => {
    const key = JS.slice(JS.indexOf("if (e.key !== 'Escape' || !el.classList.contains('on')) return;"), JS.indexOf('const soon = '));
    /* changed 1 Jan 2027: the Kitchen had pages of its own to ask first; the Food room has none */
    assert.ok(!key.includes('kgOv'));
    const order = ['W.LowiR2.openCount() > 0) return;', 'if (over() ||', "if (room === 'settings') {", '\n            show(false);'].map(s => key.indexOf(s));
    assert.ok(order.every((x, i) => x > 0 && (i === 0 || x > order[i - 1])), 'asked in this order: ' + order.join());
    assert.match(key, /if \(el\.querySelector\('\.cme-del'\) \|\| call\('LowiCommunityMe', 'returning'\) === true\) return;/, 'the delete question and a Settings page take the step themselves');
    assert.match(key, /go\(known\(from\) && from !== 'settings' \? from : 'days', \{ key \}\); el\.setAttribute\('data-back-step', String\(\+\+backN\)\); return;/);
    assert.match(R('back-swipe.js'), /querySelectorAll\('\[data-back-step\]'\)/, 'the phone\'s Back reads that step');
    /* the gear tapped again is the same step back */
    assert.match(JS, /go\(k === 'settings' && room === 'settings' \? \(known\(from\) && from !== 'settings' \? from : 'days'\) : k, \{ key: e\.detail === 0 \}\);/);
    const over = JS.slice(JS.indexOf('function over() {'), JS.indexOf('let backN = 0'));
    assert.match(over, /if \(x === el \|\| el\.contains\(x\) \|\| x\.contains\(el\) \|\| x\.hidden \|\| !x\.isConnected\) continue;/, 'what is inside the room is not "over" it');
    assert.match(over, /cs\.display === 'none' \|\| cs\.visibility === 'hidden' \|\| \+cs\.opacity < \.05/, 'only a page that is really seen');
});

test('nothing is "adopted" under a widget any more: a page a room opens is its own full page', () => {
    assert.ok(!/function adopt\(|const POP_NEVER|function unpop\(|pop\.els|pop\.tap|className = 'w3-popwrap'/.test(JS));
    assert.ok(!/w3-popwrap|data-w3emb="pop"/.test(CSS + NORM));
});

test('the room is a tab\'s page, not a modal dialog, so a sheet opened from it closes with Back; a classic sheet is seen', () => {
    const build = JS.slice(JS.indexOf('function build() {'), JS.indexOf('function show(v) {'));
    assert.match(build, /el\.setAttribute\('role', 'region'\);/);
    assert.ok(!/aria-modal/.test(build.replace(/\/\*[\s\S]*?\*\//g, '')), 'index.html sheetwrap-escape counts every aria-modal layer as "above the sheet"');
    assert.match(R('index.html'), /\[aria-modal="true"\]:not\(\[hidden\]\):not\(#sheetwrap\)/, 'that rule is still there');
    assert.match(build, /sheetSync = \(\) => H\.classList\.toggle\('w3-sheet', isOpen\(\) && !!sw && sw\.classList\.contains\('open'\)\);/);
    assert.match(CSS, /html\.w3-sheet #rdWard3\{visibility:hidden!important;pointer-events:none!important\}/, '#sheetwrap lives in a layer under the room: the room steps aside while it is open');
    assert.match(JS, /H\.classList\.remove\('w3-cover'\); H\.classList\.remove\('w3-sheet'\);/, 'and never stays hidden after the tab was left');
});

test('the look of the bar: 48 px targets, the lit room, a teal focus ring, fits 320 px, no motion when asked', () => {
    assert.match(CSS, /#rdWard3 \.w3-tab\{[^}]*min-width:48px;height:48px;[^}]*color:rgba\(255,255,255,\.74\);font-size:16px;font-weight:600/);
    assert.match(CSS, /#rdWard3:not\(\[data-tb-keep\]\) \.w3-tab\.on\{background:rgba\(94,234,212,\.26\);box-shadow:inset 0 0 0 1\.5px #5eead4;color:#fff;font-weight:700\}/);
    /* 28 Dec 2026 (the owner: "fix up that menu bar, Today Kitchen Workout, and the settings bar"): ONE bar. The glass and the line are on
       .w3-bar itself, the rooms share its width, the gear is its last field behind a thin line, no circle of its own. The colours stay in
       the dark look (:not([data-tb-keep])). */
    assert.match(CSS, /#rdWard3 \.w3-gear\{[^}]*width:48px;height:48px;[^}]*border-radius:24px;background:none;border:0/);
    assert.match(CSS, /#rdWard3:not\(\[data-tb-keep\]\) \.w3-gear\.on\{background:rgba\(94,234,212,\.26\);box-shadow:inset 0 0 0 1\.5px #5eead4/);
    assert.match(CSS, /#rdWard3:not\(\[data-tb-keep\]\) \.w3-bar\{[^}]*display:flex;[^}]*margin:8px var\(--nm-pad,16px\) 8px;[^}]*border-radius:28px;background:/, 'one bar, as wide as the cards');
    assert.doesNotMatch(CSS.match(/#rdWard3 \.w3-tabs\{[^}]*\}/)[0], /background|border/, 'no second pill inside it');
    assert.match(CSS, /#rdWard3 \.w3-tab:focus-visible,#rdWard3 \.w3-gear:focus-visible\{outline:2px solid #5eead4;outline-offset:2px\}/);
    assert.match(CSS, /@media \(max-width:360px\)\{#rdWard3:not\(\[data-tb-keep\]\) \.w3-bar\{margin:8px 8px 6px;padding:2px\}#rdWard3 \.w3-tabs\{gap:0\}#rdWard3 \.w3-tab\{min-width:0;padding:0 4px;font-size:14px\}/, 'German on 320 px: Heute, Küche, Training, Zyklus and the gear in one row (measured in Chromium)');
    assert.ok(!/font-size:1[0-3](\.\d)?px/.test(CSS.slice(0, CSS.indexOf('/* the room inside the frame'))), 'nothing under 14 px in the frame');
    assert.match(CSS, /#rdWard3 \.w3-tabs\{[^}]*overflow-x:auto;scrollbar-width:none/, 'larger text: the pill scrolls sideways');
    assert.match(JS, /pill\.scrollLeft = Math\.max\(0, cur\.offsetLeft - \(pill\.clientWidth - cur\.offsetWidth\) \/ 2\);/, 'with the lit room in view');
    assert.match(CSS, /@media \(prefers-reduced-motion:reduce\)\{#rdWard3 \.w3-tab,#rdWard3 \.w3-gear\{transition:none\}\}/);
    assert.match(CSS, /#rdWard3 \.w3-tabs\{flex:1 1 0;/, 'the rooms take the width, the gear stays at the right end');
});

test('the room fills the space under the bar: below the safe area, above the tab bar, up to 960 px on an iPad', () => {
    assert.match(CSS, /#rdWard3\{box-sizing:border-box;padding-top:env\(safe-area-inset-top,0px\)\}/);
    assert.match(CSS, /#rdWard3 \.w3-body\{flex:1;min-height:0;overflow-y:auto;overflow-anchor:none;/, 'the room scrolls inside itself');
    assert.match(CSS, /#rdWard3 \.w3-room\{display:flex;flex-direction:column;box-sizing:border-box;width:100%;max-width:960px;min-height:100%;margin:0 auto\}/);
    assert.match(NORM, /#rdWard3 \.w3-body\{padding:var\(--nm-pad\) var\(--nm-pad\) calc\(env\(safe-area-inset-bottom,0px\) \+ var\(--nm-nav-h\)/, 'the end of a room clears the tab bar (#rdDock)');
    assert.match(JS, /el\.style\.setProperty\('--w3-room-h', h \+ 'px'\);/, 'a room that must fit exactly knows the height');
    assert.match(CSS, /#rdWard3 #kgOv\[data-w3emb\]\{display:flex!important;height:var\(--w3-room-h,min\(760px,calc\(100dvh - 150px\)\)\)!important;overflow:hidden!important;border-radius:20px\}/, 'the fridge is as tall as the room; no brown backdrop from the frame');
    assert.ok(!/#2a2219|#15120e/.test(CSS), 'no brown in the frame');
});

test('nothing of the old page is left in the frame or in norm.css', () => {
    for (const s of ['w3-set', 'w3-grid', 'w3-tile', 'w3-tbtn', 'w3-close', 'w3-top', 'w3-grab', 'w3-mood', 'w3-ring', 'w3-glass', 'w3-play', 'w3-additem', 'w3-lib', 'w3-emb', 'w3-ph', 'w3-solo']) {
        assert.ok(!new RegExp('\\.' + s + '\\b').test(CSS), 'redesign-ward.css: .' + s);
        assert.ok(!new RegExp("['\" .]" + s + "['\" ]").test(JS), 'redesign-ward.js: ' + s);
    }
    for (const s of ['w3-top', 'w3-grid', 'w3-set', 'w3-setmain', 'w3-setrow', 'w3-play', 'w3-additem']) assert.ok(!new RegExp('\\.' + s + '\\b').test(NORM), 'norm.css: .' + s);
    for (const f of ['function settings(', 'function html(', 'function layout(', 'function act(', 'function setFocus(', 'function say(', "case 'lang'", 'LANGS[']) assert.ok(!JS.includes(f), f);
    assert.ok(!/[\u{1F300}-\u{1FAFF}]/u.test(JS), 'no emoji in the frame');
});

test('what the Workout room needs is untouched: its stage, its cover, the hooks other files call', () => {
    for (const s of ['const STAGE = [', "const STAGE_SEL = '#mv-player,#mmOv,.co-ov,.mf-celebrate';", 'const PLAYER_IN = ', 'function unstage(k, n) {', 'function pageKey(n) {', 'function stage() {', 'function cover() {', 'function undockMirror() {', 'function undockPlayer() {', 'const hosts = () => ']) assert.ok(JS.includes(s), s);
    assert.match(CSS, /#rdWard3 \.w3-pslot:empty\{display:none;min-height:0\}/);
    assert.match(CSS, /html\.w3-cover #rdWard3\{visibility:hidden!important/);
    /* changed 24 Dec 2026 (Workout, merged into the frame): the stage block left redesign-ward.css (a page of the Workout room takes
       the whole screen and is dressed in workout-room.css); a note stands where it was. The player asks isOpen() now. */
    assert.ok(CSS.includes("the Workout room's stage: gone (24 Dec 2026)"));
    assert.match(R('move-player.js'), /W\.LowiWardV3\.isOpen\(\)\); if \(inline\) W\.LowiWardV3\.dock\(\);/);
    assert.match(R('mirror-move.js'), /W\.LowiWardV3\.dock\(\)/);
    assert.match(R('redesign-p2.js'), /return W\.LowiWardV3\.show\(v\)/);
});

test('Settings is ONE room: the one Settings page laid in, asked for only while it is not away on one of its own pages', () => {
    assert.match(JS, /settings: \{ root: byId\('cmePage'\), open: \(\) => call\('LowiCommunityMe', 'open'\), close: \(\) => call\('LowiCommunityMe', 'close'\) \}/);
    assert.match(JS, /const away = k === 'settings' && \(call\('LowiCommunityMe', 'returning'\) === true \|\| touring\(\)\);/);
    assert.match(JS, /else if \(room === 'settings' && rs\.some\(r => Array\.prototype\.some\.call\(r\.addedNodes, n => n\.id === 'cmePage'\)\)\) dock\(\);/, 'back from a page: laid in again before it is painted over the room');
    assert.match(JS, /if \(k === 'settings'\) \{ slot\.style\.minHeight = ''; if \(emb\.setY != null\) \{ body\.scrollTop = emb\.setY; emb\.setY = null; \} \}/, 'and the list stands where it was');
    assert.match(JS, /if \(r\.getAttribute\('data-cme'\) === 'tutorial'\) setTimeout\(\(\) => \{ if \(isOpen\(\)\) show\(false\); \}, 0\);/, 'the guided tour walks the app from Home');
    assert.match(CSS, /#rdWard3 \.ld-shell\[data-w3emb\]>\.ld-head\{display:none\}/, 'its own Back and title step aside: the lit gear says where you are');
    assert.match(CSS, /#rdWard3 #cmePage\[data-w3emb\]\{background:none!important\}/);
    assert.match(CSS, /#rdWard3 #cmePage\[data-w3emb\] \.cme-note\{position:fixed;/, '"Link copied" stays in view');
    /* every setting people could reach before is still a row of the page, each id once */
    const M = require('../community-me.js');
    const ids = [].concat(...M.GROUPS.map(g => g.ids));
    /* changed 27 Dec 2026 (tabs move everywhere): + 'tabOrder' at the end of the app settings: the line "Hold a tab to move it" and "Put back the usual order" */
    assert.deepStrictEqual(ids, ['support', 'swaps', 'glow', 'cycle', 'todo', 'presence', 'people', 'posts', 'invite', 'sky', 'galaxyStill', 'aura', 'language', 'notifications', 'look', 'worldSound', 'vr', 'tabOrder', 'tutorial', 'feedback', 'feedbackInbox', 'rules', 'about', 'deleteAccount']);
    assert.strictEqual(new Set(ids).size, ids.length, 'nothing is listed twice');
    for (const id of ids) assert.ok(['stay', 'go', 'page'].includes(M.rowKind(id)), id + ' does something');
    assert.strictEqual(M.rowKind('feedbackInbox'), 'page', 'the owner-only row is still there, shown only to the owner (home-settings-sleep-v2.js has())');
});

test('Settings in plain words: the languages written out, notifications say On or Off, Tab is not trapped in the room', () => {
    const M = require('../community-me.js');
    assert.strictEqual(JSON.stringify(M.LANG_NAMES), JSON.stringify([['en', 'English'], ['de', 'Deutsch'], ['es', 'Español']]));
    const row = CME.slice(CME.indexOf("if (id === 'language') {"), CME.indexOf("if (id === 'sky')"));
    assert.match(row, /LANG_NAMES\.map\(x => '<button type="button" data-lang="' \+ x\[0\] \+ '" lang="' \+ x\[0\] \+ '" aria-pressed="' \+ \(x\[0\] === l\) \+ '"/);
    assert.ok(!/toUpperCase/.test(row), 'no EN / DE / ES chips');
    assert.match(row, /on = N && typeof N\.get === 'function' \? N\.get\(\)\.on !== false : null;/, 'read from the notification settings themselves');
    assert.match(row, /'<small class="cme-st' \+ \(on \? ' cme-st-on' : ''\) \+ '" data-cme-notif>' \+ esc\(on \? stx\.on : stx\.off\) \+ '<\/small>'/);
    for (const l of ['en', 'de', 'es']) assert.match(CME, new RegExp(l + ": \\{ on: '[^']+', off: '[^']+'"), l + ': On / Off in words');
    assert.match(R('index.html'), /function openSet\(\)\{ hide\(true\); try \{ if \(window\.LowiHost && LowiHost\.openSheet\) LowiHost\.openSheet\(sheetHTML\(\)\); \}/, 'the page the row opens holds the switch');
    assert.match(CME, /if \(e\.key === 'Tab' && pg && !\(pg\.closest && pg\.closest\('#rdWard3'\)\)\) \{/);
    assert.match(CME, /const f = el\.querySelector\('\.cme-langs button\.on'\); if \(f\) \{ try \{ f\.focus\(\{ preventScroll: true \}\); \}/, 'the focus stays on the language that was chosen');
    assert.match(NORM, /#cmePage#cmePage \.cme-langs button\{height:48px!important;min-width:0;padding:0 4px!important;border-radius:24px!important;/);
    assert.match(NORM, /#cmePage#cmePage \.cme-sub,html\.rd-p1:not\(\[data-tb-keep\]\) body #cmePage#cmePage \.cme-st\{color:rgba\(255,255,255,\.74\)!important\}/, 'small lines are never dimmer than 74 %');
    assert.match(CMECSS, /html:root \.cme-pg \.cme-langs \{ flex: 1 0 100%; display: grid; grid-template-columns: repeat\(3, minmax\(0, 1fr\)\); gap: 8px; \}/, 'three full buttons under the word Language');
    assert.match(CMECSS, /html:root \.cme-pg \.cme-sec h3 \{[^}]*font-size: 17px;[^}]*text-transform: none;/);
});

test('a visitor\'s "Get started" pill does not lie on the gear', () => {
    /* changed 27 Dec 2026 (door-fit): no pill any more, so the bar no longer starts 62 px lower for a visitor: it sits where a member's does */
    assert.doesNotMatch(R('one-door.css'), /#rdWard3|padding-top: 62px/);
    assert.doesNotMatch(R('one-door.css'), /#odPill/);
});

test('the pages the Settings rows open wear the rooms look: one teal accent, sentence-case headings, 14 px small lines, 48 px controls', () => {
    const b = CMECSS.slice(CMECSS.indexOf('24 Dec 2026, the pages the Settings rows open'));
    assert.ok(b.length > 500);
    assert.match(b, /\.cm-ov \.cm-done \{ min-height: 52px !important; border-radius: 26px !important; background: #5eead4 !important; color: #06262b !important;/, 'Calm mode: Done is the one main button');
    assert.match(b, /#sheetwrap \.n1-sheet \.n1-opt\.on[^{]*\{ background: rgba\(94,234,212,\.26\) !important; border-color: #5eead4 !important; color: #fff !important; \}/, 'Notifications: the chosen answer is lit teal');
    assert.match(b, /#sheetwrap \.n1-sheet \.n1-opt \{ min-height: 48px !important; \}/);
    assert.match(b, /#sheetwrap \.n1-sheet \.btn\.primary \{ background: #5eead4 !important;/);
    assert.match(b, /\.wa-panel\.wa-sheet\.wa-sheet \{ --kk-on: #5eead4 !important; \}/, 'Body sound: its switches');
    assert.match(b, /\.fbk-ov\.cme-sub \.fbk-rec \{ background: #5eead4 !important; color: #06262b !important;/, 'Feedback: record');
    for (const s of ['.atm-ov .atm-grouped .atm-sech', '#ydOv .yd-sec h3', '.ss2-about-ov .ss2-about h3']) assert.match(b, new RegExp(s.replace(/[.#]/g, '\\$&') + ' \\{[^}]*text-transform: none !important;[^}]*color: #5eead4 !important;'), s + ': sentence case, teal');
    assert.ok(!/font-size: 1[0-3](\.\d)?px/.test(b), 'no small line under 14 px');
    assert.ok(!/#0a84ff|#e9b44c|#caa15a|#e6b85c/i.test(b), 'no blue or gold accent');
    assert.match(CSS, /html\.w3-sheet #rdDock\{visibility:hidden!important;pointer-events:none!important\}/, 'the tab bar does not lie on a sheet\'s last lines');
});

/* 24 Dec 2026, tester round: the shared round Back closed the whole fourth tab from a running workout, a question page, most
   Settings pages and a recipe (it closed the last open owner, LowiWardV3). While the rooms are open it now takes Escape's one step. */
test('the shared Back takes one step while the rooms are open, it never closes the tab over a page', () => {
    const H = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'index.html'), 'utf8');
    const i = H.indexOf('function closeEl(el)'), j = H.indexOf('var before = owners();', i);
    assert.ok(i > 0 && j > i);
    const body = H.slice(i, j);
    assert.match(body, /LowiWardV3\.isOpen\(\)/);
    assert.match(body, /key: 'Escape'/);
    assert.match(body, /return;/);
});
