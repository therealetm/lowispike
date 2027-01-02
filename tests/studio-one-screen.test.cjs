'use strict';
/* 2 Jan 2027: the row "Invite code" stands between the price and the shop (invite.js) */
/* 10 Dec 2026 (owner message 13: "the profile is anxious ... confusing ... old hidden interfaces ... make it sleek like the Workout Lab
   and the Sleep page ... ONE interface ... no manual AI settings, no separate AI chat box ... the generating replaces the texts";
   DECISIONS.md "10 Dec 2026: the Studio is one screen"). The Studio is one screen (studio/home.js) in the Sleep / Workout Lab design
   (lowi-design.css): the hero, B-roll | Talking, which video, the seconds, the Live window, the parts, Save all, the rows; one field and
   one gold button in the dock. Everything behind it is a full page with the one round Back (studio/pages.js), which runs here for real
   in a tiny pretend page. Old surfaces are deleted, not hidden (replace, never stack). */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const HTML = R('studio/index.html'), HOME = R('studio/home.js'), PAGES = R('studio/pages.js'), CSS = R('studio/st.css'), VM = R('studio/video-machine.js'), LIVE = R('studio/live.js'), ACC = R('studio/accounts.js'), SP = R('studio/spoken.js');
const LC = require('../studio/live-core.js');
const nocom = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/<!--[\s\S]*?-->/g, '');
const PAINT = HOME.slice(HOME.indexOf('  function paint() {'), HOME.indexOf('  function soon()'));

test('one screen: one #st, the Studio door of the design, lowi-design linked before st.css, true black', () => {
  assert.strictEqual((HTML.match(/<main id="st"/g) || []).length, 1); assert.match(HTML, /<main id="st" class="ld-shell" data-ld-door="studio">/);
  const a = HTML.indexOf('href="../lowi-design.css'), b = HTML.indexOf('href="st.css'); assert.ok(a > 0 && b > a, 'st.css comes after lowi-design.css');
  assert.match(HTML, /<script src="\.\.\/lowi-design\.js\?v=/);
  assert.match(CSS, /html,body\{margin:0;background:#000;/); assert.match(CSS, /html\[data-black\] \[data-ld-door=studio\]\{--ld-bg:#000;/);
});
test('one gold button and one field, in the dock; the Live window is a log', () => {
  assert.strictEqual((HOME.match(/class="st-go"/g) || []).length, 1); assert.strictEqual((HOME.match(/id="stAsk"/g) || []).length, 1);
  assert.match(LIVE, /host\.setAttribute\('role', 'log'\); host\.setAttribute\('aria-live', 'polite'\);/);
  assert.match(LIVE, /HOST\.className = 'ld-card ld-card--flat st-live'/);
  assert.match(CSS, /\.st-go\{/);
});
test('the parts of the screen: the seg, the seconds 5 / 7 / 10 / 15, the parts, the rows', () => {
  assert.match(HOME, /'<div class="ld-seg st-seg" role="tablist"/); assert.match(HOME, /\[\['broll', 'segA'\], \['talk', 'segB'\]\]/);
  assert.match(HOME, /<div class="ld-choices st-secs">' \+ \[5, 7, 10, 15\]\.map/);
  assert.match(PAINT, /'<div class="st-grid">' \+ cs\.map\(tileHTML\)\.join\(''\) \+ '<\/div>' \+ saveHTML\(\)/);
  assert.match(HOME, /return '<div class="ld-list st-rows">' \+ h \+ '<\/div>';/);
  /* changed 13 Dec 2026, fourth pass (Emmanuel: "remove stuff that doesn't work ... like the AI video"): no AI pictures row (AI
     pictures need Google billing, off since 30 Nov 2026); its page (picsPage) stays for when billing is on */
  for (const k of ['about', 'swipe', 'know', 'texts']) assert.match(HOME, new RegExp("row\\('" + k + "', '" + k + "'"), k + ' row');
  assert.doesNotMatch(HOME, /row\('pics', 'pics'/, 'no AI pictures row');
  /* 30 Dec 2026: the monthly price is the owner's first row (priceRow) */ assert.match(HOME, /if \(owner\(\)\) h \+= priceRow\(\) \+ inviteRow\(\) \+ shopRow\(\) \+ row\('agent'/, 'the owner\'s rows only for the owner (the shop since 31 Dec 2026)');
});
test('gone, not hidden: the tabs, the pill row, the ☰ menu, the strip, the old views, the AI chat, Texts and style, 📚', () => {
  const html = nocom(HTML);
  for (const g of [/class="tabs"/, /class="tabsub"/, /class="pill/, /menuSheet/, /chat\.js/, /Texts and style/, /📚/, /AI chat/]) assert.doesNotMatch(html, g, String(g));
  const code = ['studio/home.js', 'studio/video-machine.js', 'studio/accounts.js', 'studio/spoken.js', 'studio/live.js', 'studio/pages.js'].map(f => nocom(R(f))).join('\n');
  assert.doesNotMatch(nocom(VM), /function feedOpen/, 'For You is gone (Talking keeps its own recordings feed in spoken.js)');
  for (const g of [/id="oneStrip"/, /id="oneAct"/, /function setOpen/, /function chatOpen/, /function bar\(\)/, /view === 'home'/, /view === 'clips'/, /function writeDlg/, /function styleDlg/, /function draftsPage/, /menuSheet/, /Texts and style/, /📚/, /AI chat/]) assert.doesNotMatch(code, g, String(g));
  for (const f of ['studio/chat.js', 'studio/kn-chat.css', 'scripts/kn-chat-css.js']) assert.ok(!fs.existsSync(path.join(__dirname, '..', f)), f + ' deleted');
});
test('only one paint: the screen is drawn by home.js; the B-roll engine draws no screen of its own', () => {
  assert.strictEqual((HOME.match(/  function paint\(\) \{/g) || []).length, 1);
  assert.doesNotMatch(nocom(VM), /function paint\(|innerHTML|insertAdjacentHTML/, 'video-machine.js is the engine only');
  assert.match(HTML, /<script src="home\.js\?v=\d+"><\/script>/);
});
test('Write: every part is written, the saved ones too; more than 12 go in runs of 12', () => {
  const w = HOME.slice(HOME.indexOf('  function write(o)'), HOME.indexOf('  function nextRun()'));
  assert.match(w, /all = cs\.map\(function \(c, i\) \{ return \{id: r \+ ':' \+ i, sec: c\.sec \|\| Math\.round\(c\.end - c\.start\) \|\| 7, text: c\.text \|\| '', i: i\}; \}\);/);
  assert.doesNotMatch(w, /isUsed|isSaved|filter\(/, 'no part is skipped');
  assert.match(w, /for \(var k = 0; k < all\.length; k \+= 12\) QUEUE\.push\(all\.slice\(k, k \+ 12\)\);/);
});
test('a new length cuts again with empty parts; the old texts are only remembered', () => {
  assert.match(VM, /function dress\(c\) \{ return Object\.assign\(c, \{text: '',/);
  assert.match(VM, /old\.forEach\(function \(x\) \{ if \(x\) seen\(x\); \}\);/);
  assert.match(VM, /var LEN_DEF = 7, LEN_OPTS = \[5, 7, 10, 15\];/);
});
test('Save does not feed the AI\'s taste: likes only', () => {
  assert.match(ACC, /function win\(text, src, pk\) \{/); assert.match(ACC, /never sent to the AI as taste \(likes are the taste\)/);
  const p = LC.payloadOf({ account: { liked: ['♥ one'], wins: [{ t: 'saved one' }, 'saved two'] } });
  assert.deepStrictEqual(p.liked, ['♥ one']); assert.doesNotMatch(JSON.stringify(p), /saved/);
  assert.doesNotMatch(nocom(LIVE), /wins/); assert.doesNotMatch(nocom(R('studio/live-core.js')), /\.wins/);
});
test('↻ on a part: the next version first, with no AI call; only then a one-part run', () => {
  const n = HOME.slice(HOME.indexOf("      if (k === 'new') {"), HOME.indexOf("      if (k === 'save')"));
  const a = n.indexOf('if (alts.length)'), r = n.indexOf('LV.run('); assert.ok(a > 0 && r > a);
  /* changed 10 Dec 2026 (review of owner message 13): the next version brings its own why (donor, Editor scores), never the old text's */
  assert.match(n, /if \(alts\.length\) \{ v\.setText\(r, i, alts\[0\], \{alts: alts\.slice\(1\), why: altWhy\(c\.why, alts\[0\]\)\}\); tx\.value = alts\[0\]; partDraw\(\); partWhy\(\); return; \}/);
  assert.match(n, /targets: \[\{id: r \+ ':' \+ i, sec: c\.sec \|\| 7, text: c\.text \|\| '', i: i\}\]/);
});
test('no two parts of one roll get the same words: a run avoids the texts now on the roll\'s other parts (integration, 10 Dec 2026)', () => {
  /* the browser walk found run 2 of a 13-part Write, and a Part page "New text", picking a text another part already showed */
  const src = HOME.slice(HOME.indexOf('  function othersOf(skip)'), HOME.indexOf('  function go() {'));
  const roll = [{ text: 'one\nline' }, { text: '' }, { text: 'two' }, { text: 'three ' }];
  const f = new Function('parts', 'avoidOf', src + '; return {othersOf: othersOf, avoidFor: avoidFor};')(() => roll, (a) => a.vmSeen || []);
  assert.deepStrictEqual(f.othersOf({ 2: 1 }), ['one\nline', 'three'], 'the parts being rewritten and the empty ones are left out');
  assert.deepStrictEqual(f.avoidFor({ vmSeen: ['gone'] }, { 0: 1 }), ['two', 'three', 'gone'], 'the other parts first, then the replaced ones');
  const nx = HOME.slice(HOME.indexOf('  function nextRun()'), HOME.indexOf('  function afterStart()'));
  assert.ok(nx.indexOf('WAIT.idx[x.i] = 1') < nx.indexOf('avoidFor(a, WAIT.idx)'), 'each queued run avoids what the earlier runs put on the roll');
  const n = HOME.slice(HOME.indexOf("      if (k === 'new') {"), HOME.indexOf("      if (k === 'save')"));
  assert.match(n, /var sk = \{\}; sk\[i\] = 1; var others = othersOf\(sk\);/);
  assert.match(n, /others\.indexOf\(String\(s\)\.trim\(\)\) < 0/, 'a kept next version that another part shows is skipped');
  assert.match(n, /avoid: others\.concat\(avoidOf\(a\)\)/);
  const p = LC.payloadOf({ kind: 'broll', targets: [{ id: 'r:3', text: 'three' }], avoid: ['one', 'two', 'three'] });
  assert.deepStrictEqual(p.avoid, ['three', 'one', 'two'], 'the text on the target first, then the roll, each once');
});
test('every page is pushed on the one stack, with a title', () => {
  for (const id of ['part', 'about', 'accounts', 'texts', 'broll', 'recs', 'pics', 'know']) assert.match(HOME, new RegExp("P\\.push\\('" + id + "', \\{title: "), id);
  assert.doesNotMatch(nocom(HOME), /S\.sheet\(|class="sheet/);
  assert.match(PAGES, /<header class="st-pg-h">/); assert.match(CSS, /\.st-page\{position:fixed;inset:0;/);
});
test('every word of the screen exists in English, German and Spanish', () => {
  const ctx = { document: { getElementById: () => null } }; ctx.window = ctx; ctx.STUDIO = { L: 'en', esc: s => s }; ctx.matchMedia = () => ({ matches: false });
  vm.createContext(ctx); vm.runInContext(HOME, ctx);
  const T = ctx.StudioHome._T, keys = Object.keys(T); assert.ok(keys.length > 100);
  for (const k of keys) assert.ok(Array.isArray(T[k]) && T[k].length === 3 && T[k].every(s => typeof s === 'string' && s.length), k);
  for (const k of ['storeMB', 'whichV', 'lenQ', 'emptyT', 'talkEmpty', 'why', 'look', 'recSay']) assert.ok(T[k], k);
  assert.match(PAGES, /var BACK = \{en: 'Back', de: 'Zurück', es: 'Atrás'\}\[L\];/);
});

/* ---------- pages.js, for real ---------- */
function pageWorld() {
  const mo = [], changed = () => mo.forEach(f => f([]));   /* the page's MutationObserver sees every page come and go */
  const hist = { pushed: 0, went: [] }, body = { kids: [], style: {}, appendChild(el) { el.isConnected = true; this.kids.push(el); changed(); } };
  const mk = (tag) => { const el = { tag, id: '', className: '', attrs: {}, style: {}, isConnected: false, scrollTop: 0, _html: '',
    setAttribute(k, v) { this.attrs[k] = String(v); }, remove() { this.isConnected = false; body.kids = body.kids.filter(x => x !== this); changed(); },
    set innerHTML(h) { this._html = h; this._b = { tag: 'div', html: h }; }, get innerHTML() { return this._html; },
    querySelector(s) { return s === '.st-pg-b' ? this._b : null; }, classList: { contains: () => false, remove() { }, toggle() { } } }; return el; };
  const back = { cls: {}, listeners: [], classList: { toggle(k, on) { back.cls[k] = !!on; } }, addEventListener(t, f) { back.listeners.push(f); } };
  const docL = {}, winL = {};
  const D = { readyState: 'complete', body, documentElement: { classList: { toggle() { } } }, createElement: mk, querySelectorAll: () => [],
    getElementById: (id) => (id === 'back' ? back : null), addEventListener(t, f) { (docL[t] = docL[t] || []).push(f); } };
  const W = { addEventListener(t, f) { (winL[t] = winL[t] || []).push(f); } };
  const ctx = { window: W, document: D, localStorage: { getItem: () => 'de' }, navigator: { language: 'en' }, history: { pushState() { hist.pushed++; }, go(n) { hist.went.push(n); } }, location: { href: 'x' }, setTimeout: (f, ms) => { if (!(ms > 1000)) f(); return 1; }, clearTimeout() { },   /* 29 Dec 2026: pages.js waits up to 1.5 s for a step back that is under way; that clock does not run out here */
    MutationObserver: class { constructor(f) { mo.push(f); } observe() { } } };
  vm.createContext(ctx); vm.runInContext(PAGES, ctx);
  return { P: W.StudioPages, hist, back, body, pop: () => (winL.popstate || []).forEach(f => f({ stopImmediatePropagation() { } })), key: (k) => (docL.keydown || []).forEach(f => f({ key: k, preventDefault() { }, stopImmediatePropagation() { } })) };
}
test('a page: full screen, its title, one history step; the round Back turns into the page\'s Back', () => {
  const w = pageWorld(); let drew = 0;
  const el = w.P.push('about', { title: 'About <you>', html: '<p>x</p>', render: () => { drew++; } });
  assert.strictEqual(el.className, 'st-page ld-in'); assert.strictEqual(el.id, 'pg-about'); assert.strictEqual(el.attrs['data-ld-door'], 'studio');
  assert.match(el.innerHTML, /<h1 class="ld-head-title st-pg-t">About &lt;you&gt;<\/h1>/); assert.strictEqual(drew, 1);
  assert.strictEqual(w.P.count(), 1); assert.strictEqual(w.hist.pushed, 1); assert.strictEqual(w.back.cls['is-page'], true);
});
/* 29 Dec 2026: found in a browser walk. A page opened in the same breath as another one closed lost its history step (the step back was still
   under way), and the next Back left the Studio. */
test('a page opened while the last one is still going back gets its step once the phone has arrived', () => {
  const w = pageWorld(); w.P.push('room', { title: 'R' }); w.P.push('ask', { title: 'A' }); assert.strictEqual(w.hist.pushed, 2);
  w.P.close('ask'); w.P.push('send', { title: 'S' }); assert.deepStrictEqual(w.hist.went, [-1]); assert.strictEqual(w.hist.pushed, 2, 'not yet: the phone is still on its way back');
  w.pop(); assert.strictEqual(w.hist.pushed, 3, 'arrived: now the new page has its step'); assert.strictEqual(w.P.count(), 2, 'and nothing was closed by it');
  w.pop(); assert.strictEqual(w.P.count(), 1, 'the person\'s own Back closes the page on top'); assert.strictEqual(w.P.top().id, 'pg-room');
});
test('Back goes exactly one step: two pages, Back, one page left; its own close runs', () => {
  const w = pageWorld(); let closed = '';
  w.P.push('about', { title: 'A', onClose: () => { closed += 'a'; } }); w.P.push('part', { title: 'P', onClose: () => { closed += 'p'; } });
  assert.strictEqual(w.P.count(), 2); assert.strictEqual(w.hist.pushed, 2);
  assert.strictEqual(w.P.back(), true); assert.strictEqual(w.P.count(), 1); assert.strictEqual(closed, 'p'); assert.strictEqual(w.P.top().id, 'pg-about');
  assert.deepStrictEqual(w.hist.went, [-1], 'the history step goes with it');
  w.pop(); assert.strictEqual(w.P.count(), 1, 'that quiet step back does not close a second page');
  w.P.back(); assert.strictEqual(w.P.count(), 0); assert.strictEqual(closed, 'pa'); assert.strictEqual(w.back.cls['is-page'], false); assert.strictEqual(w.P.back(), false);
});
test('the phone\'s Back and Escape close the top page only', () => {
  const w = pageWorld();
  w.P.push('a', { title: 'A' }); w.P.push('b', { title: 'B' });
  w.pop(); assert.strictEqual(w.P.count(), 1); assert.strictEqual(w.P.top().id, 'pg-a');
  w.key('Escape'); assert.strictEqual(w.P.count(), 0); w.key('Escape'); assert.strictEqual(w.P.count(), 0);
});
test('the same page again is redrawn in place, not stacked; the round Back is wired once', () => {
  const w = pageWorld();
  const a = w.P.push('part', { title: 'Part 1' }), b = w.P.push('part', { title: 'Part 2' });
  assert.strictEqual(a, b); assert.strictEqual(w.P.count(), 1); assert.strictEqual(w.hist.pushed, 1); assert.match(b.innerHTML, /Part 2/);
  w.P.wire(); w.P.wire(); assert.strictEqual(w.back.listeners.length, 1);
});
test('older files\' S.dlg(html) becomes a page with its <h2> as the title', () => {
  const w = pageWorld();
  const el = w.P.dlg('<h2>Rename &amp; keep</h2><p>body</p>');
  assert.match(el.innerHTML, /st-pg-t">Rename &amp; keep<\/h1>/); assert.match(el.innerHTML, /<div class="st-dlg-in"><p>body<\/p><\/div>/); assert.strictEqual(el.className, 'st-page ld-in st-dlg');
  w.P.dlgClose(); assert.strictEqual(w.P.count(), 0);
});
