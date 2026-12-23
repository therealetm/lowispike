'use strict';
/* 15 Dec 2026, three fixes from the owner's message:
   1. taps on her at Home: one tickles her at once, two open her page, three turn on Play without hands;
   2. she takes the profile's birthday by herself (no second question), and the one ask works when there is none;
   3. the widget room starts below the iPhone's safe area, so Settings can be tapped. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const J = require('../jelly-home.js');
const C = require('../companion-birth-core.js');
const jh = read('jelly-home.js'), cb = read('companion-birth.js'), cj = read('companion.js'), wcss = read('redesign-ward.css');

/* ---------- 1. taps on her ---------- */
test('taps on her are counted: second within DBL_MS, third within TRI_GAP, close together; a fourth is a first again', () => {
    const t = (prev, x, ms) => J.herTaps(prev, { x, y: 300, t: ms });
    let h = t(null, 100, 1000); assert.strictEqual(h.n, 1);
    h = t(h, 104, 1200); assert.strictEqual(h.n, 2); assert.strictEqual(h.gap, 200);
    h = t(h, 101, 1500); assert.strictEqual(h.n, 3);
    h = t(h, 101, 1600); assert.strictEqual(h.n, 1, 'after three the count starts again');
    assert.strictEqual(t({ n: 1, t: 0, x: 100, y: 300 }, 100, J.K.DBL_MS + 1).n, 1, 'too slow for a second tap');
    assert.strictEqual(t({ n: 2, t: 0, x: 100, y: 300 }, 100, J.K.TRI_GAP).n, 3);
    assert.strictEqual(t({ n: 2, t: 0, x: 100, y: 300 }, 100, J.K.TRI_GAP + 1).n, 1, 'too slow for a third tap');
    assert.strictEqual(t({ n: 1, t: 0, x: 100, y: 300 }, 100 + J.K.DBL_MOVE * 1.5 + 2, 200).n, 1, 'too far away');
    assert.strictEqual(t({ n: 1, t: 1000, x: 100, y: 300 }, 100, 1010).n, 0, 'the same touch reported twice is not a tap');
});

test('her page waits your own rhythm plus 80 ms for a third tap: never under 220 ms, never over 420 ms', () => {
    assert.strictEqual(J.K.PAGE_MIN, 220);
    assert.strictEqual(J.pageWait(100), 220); assert.strictEqual(J.pageWait(140), 220); assert.strictEqual(J.pageWait(200), 280);
    assert.strictEqual(J.pageWait(300), 380); assert.strictEqual(J.pageWait(380), J.K.TRI_GAP); assert.strictEqual(J.pageWait(), 220);
    for (let g = 31; g <= J.K.DBL_MS; g += 7) assert.ok(J.pageWait(g) <= J.K.TRI_GAP && J.pageWait(g) >= 220);
});

function herCtx(over) {
    const i = jh.indexOf('    function tickle() {'), j = jh.indexOf('    /* the third tap can land on her page', i);
    assert.ok(i > 0 && j > i);
    const timers = [];
    const ctx = vm.createContext(Object.assign({ K: J.K, herTaps: J.herTaps, pageWait: J.pageWait, her: null, pageT: 0, pageBy: -1e9, swallowAt: -1e9, menuT: 0, crumbT: 0, bubT: 7, triAt: -1e9, lastTap: { x: 1, y: 1, t: 1 },
        S: { holo: false, on: true, woke: 0, greet: 0 }, said: [], pets: 0, say(ch) { ctx.said.push(ch); }, pet() { ctx.pets++; }, setHolo(v) { ctx.S.holo = v; }, navigator: {}, performance: { now: () => ctx.now }, now: 0,
        timers, clearTimeout(id) { const t = timers.find(x => x.id === id); if (t) t.off = true; }, setTimeout(f, ms) { const t = { id: 100 + timers.length, f, ms }; timers.push(t); return t.id; },
        page: { open: 0, close: 0, isOpen: false }, quick: 0,
        W: { LowiHandsFree: { quick: () => { ctx.quick++; return true; } }, LowiCompanion: { open() { ctx.page.open++; ctx.page.isOpen = true; }, close() { ctx.page.close++; ctx.page.isOpen = false; }, isOpen: () => ctx.page.isOpen } } }, over || {}));
    vm.runInContext(jh.slice(i, j), ctx);
    ctx.fire = () => { for (const t of timers) if (!t.off && !t.done) { t.done = true; ctx.now = t.at || ctx.now; t.f(); } };
    return ctx;
}

test('one tap on her: tickled at once (heart, wiggle), no timer, no page', () => {
    const c = herCtx();
    assert.strictEqual(c.herTap({ x: 100, y: 300, t: 1000 }, 'water'), 1);
    assert.deepStrictEqual(Array.from(c.said), ['♥']); assert.strictEqual(c.pets, 1); assert.strictEqual(c.S.woke, 25);
    assert.strictEqual(c.timers.length, 0, 'nothing waits for a second tap'); assert.strictEqual(c.page.open, 0); assert.strictEqual(c.lastTap, null, 'a tap on her is never half of a menu double tap');
    /* in the pointerup handler a tap on her goes to herTap and nowhere else (no crumb, no menu) */
    assert.ok(jh.includes("if (herAt(tap.x, tap.y)) { herTap(tap, 'water'); return; }"));
    const up = jh.slice(jh.lastIndexOf("D.addEventListener('pointerup', e => {\n        noHold();"));
    assert.ok(up.indexOf("herTap(tap, 'water'); return; }") < up.indexOf('if (dblTap(lastTap, tap))'), 'before the water double tap');
});

test('two taps on her: her page opens after the wait (once), and she was tickled once, not twice', () => {
    const c = herCtx();
    c.herTap({ x: 100, y: 300, t: 1000 }, 'water'); assert.strictEqual(c.herTap({ x: 102, y: 301, t: 1180 }, 'water'), 2);
    assert.strictEqual(c.pets, 1); assert.strictEqual(c.timers.length, 1); assert.strictEqual(c.timers[0].ms, 260); assert.strictEqual(c.page.open, 0, 'not yet: a third tap may come');
    c.now = 1440; c.fire(); assert.strictEqual(c.page.open, 1, 'her page (LowiCompanion.open, the same as the level ring)'); assert.strictEqual(c.quick, 0);
    assert.ok(read('her-level.js').includes('LowiCompanion') , 'the ring opens the same page');
});

test('three taps on her: Play without hands, her page never opens', () => {
    const c = herCtx();
    c.herTap({ x: 100, y: 300, t: 1000 }, 'water'); c.herTap({ x: 100, y: 300, t: 1200 }, 'water');
    assert.strictEqual(c.herTap({ x: 100, y: 300, t: 1400 }, 'water'), 3);
    assert.strictEqual(c.quick, 1); c.fire(); assert.strictEqual(c.page.open, 0, 'the page timer was taken back'); assert.strictEqual(c.page.close, 0);
});

test('a third tap that comes after her page opened: the page closes again, Play without hands starts, and the tap presses nothing under it', () => {
    const c = herCtx();
    c.herTap({ x: 100, y: 300, t: 1000 }, 'water'); c.herTap({ x: 100, y: 300, t: 1150 }, 'water');
    c.now = 1380; c.fire(); assert.strictEqual(c.page.open, 1); assert.strictEqual(c.pageBy, 1380);
    assert.strictEqual(c.herTap({ x: 100, y: 300, t: 1500 }, 'page'), 3);
    assert.strictEqual(c.page.close, 1); assert.strictEqual(c.page.isOpen, false); assert.strictEqual(c.quick, 1); assert.strictEqual(c.swallowAt, 1500);
    assert.ok(jh.includes("e.target.closest('.cf-ov')") && jh.includes('if (herTaps(her, tap).n === 3) herTap(tap, \'page\');'), 'the listener that hears that tap on her page');
    assert.ok(jh.includes('if (e.timeStamp - swallowAt < 400 && e.timeStamp >= swallowAt) { e.preventDefault(); e.stopImmediatePropagation(); }'));
    /* a page somebody opened another way is left alone */
    const d = herCtx(); d.page.isOpen = true; d.pageBy = -1e9;
    d.herTap({ x: 1, y: 1, t: 5000 }, 'water'); d.herTap({ x: 1, y: 1, t: 5200 }, 'water'); d.herTap({ x: 1, y: 1, t: 5400 }, 'water'); assert.strictEqual(d.page.close, 0);
});

test('on her bubble (menu up): one tap is the ride as before, two are her page, three Play without hands; no tickle there', () => {
    const c = herCtx(); c.S.holo = true;
    assert.strictEqual(c.herTap({ x: 100, y: 300, t: 1000 }, 'bubble'), 1); assert.strictEqual(c.pets, 0); assert.strictEqual(c.bubT, 7, 'the ride click is left alone');
    assert.strictEqual(c.herTap({ x: 100, y: 300, t: 1200 }, 'bubble'), 2); assert.strictEqual(c.bubT, 0, 'two taps: no ride'); assert.strictEqual(c.triAt, 1200, 'and the second tap\'s own click starts none either');
    assert.strictEqual(c.herTap({ x: 100, y: 300, t: 1400 }, 'bubble'), 3); assert.strictEqual(c.quick, 1); assert.strictEqual(c.S.holo, false, 'the menu steps aside');
    assert.ok(jh.includes("}, K.DBL_MS + 40);\n    }, true);"), 'the first tap on her bubble waits K.DBL_MS for a second');
});

/* ---------- 2. she takes the profile's birthday ---------- */
test('adoptRecord: a profile birthday and no record give a record with that birthday; her sign is the birthday\'s sign', () => {
    const r = C.adoptRecord({ bday: '1990-03-01', name: 'Coral Leaf', salt: 'abc123def4', now: 5 });
    assert.deepStrictEqual(r, { v: 1, bday: '1990-03-01', btime: '', n: 0, name: 'Coral Leaf', created: 5, from: 'profile', salt: 'abc123def4' });
    const g = C.generate(r); assert.strictEqual(g.sign, 'pisces'); assert.ok(!g.misty); assert.strictEqual(g.name, 'Coral Leaf');
    assert.strictEqual(C.generate(C.adoptRecord({ bday: '1988-08-08', salt: 'abc123def4' })).sign, 'leo');
    assert.strictEqual(C.adoptRecord({ bday: '' }), null); assert.strictEqual(C.adoptRecord({ bday: '1990-02-31' }), null); assert.strictEqual(C.adoptRecord(), null);
    const noName = C.adoptRecord({ bday: '1990-03-01', salt: 'abc123def4' }); assert.ok(noName.name && noName.name === C.generate({ bday: '1990-03-01', n: 0, salt: 'abc123def4' }).autoName);
});

test('adoptRecord never touches a valid record (nobody is reshuffled), and keeps what an unusable one still knows', () => {
    const mine = { v: 1, bday: '1991-07-07', btime: '', n: 2, name: 'Nami', created: 9 };
    assert.strictEqual(C.adoptRecord({ bday: '1990-03-01', old: mine, salt: 'abc123def4' }), null, 'same or different profile birthday: her record stays');
    assert.strictEqual(C.adoptRecord({ bday: '1991-07-07', old: mine }), null);
    const r = C.adoptRecord({ bday: '1990-03-01', old: { name: 'Pip', created: 77, share: true }, name: 'Other', salt: 'abc123def4', now: 500 });
    assert.strictEqual(r.name, 'Pip'); assert.strictEqual(r.created, 77); assert.strictEqual(r.bday, '1990-03-01');
});

test('uidSalt: the same account gives the same salt on every phone, two accounts give different ones', () => {
    const a = C.uidSalt('00000000-0000-4000-8000-00000000c0c0'), b = C.uidSalt('00000000-0000-4000-8000-00000000c0c1');
    assert.ok(a && C.validSalt(a) === a); assert.strictEqual(a, C.uidSalt('00000000-0000-4000-8000-00000000C0C0 ')); assert.notStrictEqual(a, b);
    assert.strictEqual(C.uidSalt(''), ''); assert.strictEqual(C.uidSalt(null), '');
    const l1 = C.generate(C.adoptRecord({ bday: '1990-03-01', salt: a })), l2 = C.generate(C.adoptRecord({ bday: '1990-03-01', salt: a })), l3 = C.generate(C.adoptRecord({ bday: '1990-03-01', salt: b }));
    assert.deepStrictEqual(l1.look, l2.look); assert.strictEqual(l1.seed, l2.seed); assert.notStrictEqual(l1.seed, l3.seed, 'same birthday, another account: another companion');
});

/* the page layer in a small fake browser */
function page(o) {
    const store = Object.assign({}, o.store), ev = [];
    const ls = { getItem: k => (k in store ? store[k] : null), setItem(k, v) { store[k] = String(v); }, removeItem(k) { delete store[k]; } };
    const el = () => ({ style: {}, setAttribute() { }, appendChild() { }, addEventListener() { }, querySelector: () => null, classList: { add() { }, remove() { } } });
    const doc = { readyState: 'complete', documentElement: { lang: 'en' }, head: el(), body: el(), getElementById: id => (o.dom && o.dom[id]) || null, querySelector: () => null, createElement: el, addEventListener() { } };
    const win = { LowiBirthCompanionCore: C, LowiR2: o.state ? { S: () => o.state } : undefined, LowiDefaultName: () => 'Moss Leaf', addEventListener() { }, dispatchEvent(e) { ev.push(e); } };
    const later = [];
    const ctx = vm.createContext({ window: win, document: doc, localStorage: ls, CustomEvent: function (n, d) { this.type = n; this.detail = d && d.detail; }, setTimeout: f => { later.push(f); return 1; }, setInterval: () => 1, clearInterval() { }, requestAnimationFrame: () => 1, MutationObserver: function () { this.observe = () => { }; }, matchMedia: () => ({ matches: false }), navigator: {}, Date, JSON, Object, String, Math, console });
    vm.runInContext(cb, ctx);
    return { B: win.LowiBirthCompanion, store, ev, flush() { while (later.length) later.shift()(); } };
}
const AUTH = JSON.stringify({ user: { id: '00000000-0000-4000-8000-00000000c0c0', email: 'f@example.invalid', is_anonymous: false } });

test('profile has a birthday, she has no record: get() gives her the sign at once, saves it, tells the app, and never reshuffles on the next read', () => {
    const p = page({ state: { setupDone: true, user: { bday: '1990-03-01' } }, store: { 'lowi.auth': AUTH } });
    const c = p.B.get(); assert.ok(!c.misty); assert.strictEqual(c.sign, 'pisces'); assert.strictEqual(p.B.has(), true);
    const rec = JSON.parse(p.store['lowispike.companion.v1']); assert.strictEqual(rec.bday, '1990-03-01'); assert.strictEqual(rec.from, 'profile'); assert.strictEqual(rec.name, 'Moss Leaf', 'the name she was shown with stays');
    assert.strictEqual(rec.salt, C.uidSalt('00000000-0000-4000-8000-00000000c0c0'));
    p.flush(); assert.ok(p.ev.some(e => e.type === 'lowi:companion' && e.detail && e.detail.adopted && e.detail.sign === 'pisces'), 'Home, the ring and her page redraw');
    const again = p.B.get(); assert.strictEqual(again.seed, c.seed); assert.strictEqual(p.store['lowispike.companion.v1'], JSON.stringify(rec));
    /* a second phone of the same account, before anything synced: the very same companion */
    const q = page({ state: { setupDone: true, user: { bday: '1990-03-01' } }, store: { 'lowi.auth': AUTH } }); assert.strictEqual(q.B.get().seed, c.seed);
});

test('every case with a profile birthday and no usable record is covered; a record that is there is left exactly as it is', () => {
    /* before the app state is up: the saved state */
    const a = page({ store: { 'lowispike.v2': JSON.stringify({ setupDone: true, user: { bday: '1988-08-08' } }) } }); assert.strictEqual(a.B.get().sign, 'leo');
    /* an old account without the setupDone marker */
    assert.strictEqual(page({ state: { user: { bday: '1988-08-08' } } }).B.get().sign, 'leo');
    /* old prefs or a broken record under her key */
    const b = page({ state: { setupDone: true, user: { bday: '1988-08-08' } }, store: { 'lowispike.companion.v1': JSON.stringify({ share: true, name: 'Pip' }) } });
    assert.strictEqual(b.B.get().sign, 'leo'); assert.strictEqual(b.B.get().name, 'Pip');
    const br = page({ state: { setupDone: true, user: { bday: '1988-08-08' } }, store: { 'lowispike.companion.v1': '{oops' } }); assert.strictEqual(br.B.get().sign, 'leo');
    /* her own record wins, whatever the profile says */
    const mine = JSON.stringify({ v: 1, bday: '1991-07-07', btime: '', n: 2, name: 'Nami', created: 9 });
    const k = page({ state: { setupDone: true, user: { bday: '1988-08-08' } }, store: { 'lowispike.companion.v1': mine } });
    assert.strictEqual(k.B.get().sign, 'cancer'); assert.strictEqual(k.B.get().name, 'Nami'); assert.strictEqual(k.store['lowispike.companion.v1'], mine);
    /* no birthday anywhere: still the stand-in, no record written ("no birthday = no sign" stays) */
    const n = page({ state: { setupDone: true, user: {} } }); assert.strictEqual(n.B.get().misty, true); assert.strictEqual(n.B.has(), false); assert.ok(!('lowispike.companion.v1' in n.store));
    /* the first setup saves her itself (its reveal): not while it runs */
    const s1 = page({ state: { setupDone: false, setupMid: true, user: { bday: '1988-08-08' } } }); assert.strictEqual(s1.B.has(), false);
    const s2 = page({ state: { setupDone: true, user: { bday: '1988-08-08' } }, dom: { r2ob: {} } }); assert.strictEqual(s2.B.has(), false);
});

test('the birthday arrives later (the one ask, Edit profile, a restore): she has her sign on the next read, without a reload', () => {
    const st = { setupDone: true, user: {} }, p = page({ state: st });
    assert.strictEqual(p.B.has(), false); st.user.bday = '1995-12-20'; assert.strictEqual(p.B.has(), true); assert.strictEqual(p.B.get().sign, 'sagittarius');
    assert.ok(/setInterval\(\(\)=>\{try\{if\(stored\(\)\|\|\+\+n>1800\)\{clearInterval\(iv\);\}\}catch\(e\)\{\}\},2000\)/.test(cb), 'looked at every 2 s only while she has no record');
    assert.ok(cb.includes("window.addEventListener('lowi:state',once)"));
});

test('her page: a profile that has a birthday is never asked; after the one ask her page comes back in her colours', () => {
    const i = cj.indexOf('    function askBday() {'), j = cj.indexOf('    function dismiss() {', i), f = cj.slice(i, j);
    assert.ok(f.includes('if (mine()) { back(); return; }'), 'she has her sign already (taken from the profile): no sheet, her page again');
    assert.ok(f.includes("if (D.getElementById('r2bday') && ++n < 3000) return; clearInterval(askT); askT = 0; if (mine()) setTimeout(back, 320);"), 'the sheet closed with a birthday: her page opens again');
    assert.ok(f.includes('if (!V.ov) open();'));
    assert.ok(cb.includes('const R=window.LowiR2,s=R&&R.S&&R.S();if(s&&s.user&&!s.user.bday){s.user.bday=b;R.save&&R.save();}') && !/window\.R2\b/.test(cb.replace(/\/\*[\s\S]*?\*\//g, '')), 'the creator reads and writes the real app state');
});

/* ---------- 3. the widget room ---------- */
test('the widget room starts below the safe area where its top row is hidden, so Settings is never under the status bar', () => {
    assert.ok(wcss.includes('html:not([data-tb-keep]) #rdWard3{box-sizing:border-box;padding-top:env(safe-area-inset-top,0px)!important}'));
    const norm = read('norm.css');
    /* changed 24 Dec 2026 (frame, the owner: "make it an interface ... a little menu bar"): the old top row is gone for good; the menu
       bar is the first thing in the room, right under the inset, in every mode */
    assert.ok(wcss.includes('#rdWard3{box-sizing:border-box;padding-top:env(safe-area-inset-top,0px)}'), 'the inset holds in every mode');
    assert.ok(/el\.innerHTML = '<nav class="w3-bar" role="tablist"/.test(read('redesign-ward.js')), 'the menu bar is the first thing in the room');
    assert.ok(!/html[^{}]*rd-wardon[^{}]*#rdWard3\{[^}]*padding-top/.test(norm), 'nothing in norm.css takes the inset away again');
    const idx = read('index.html'); assert.ok(idx.indexOf('redesign-ward.css') > 0);
    assert.ok(/#rdWard3 \.w3-gear\{[^}]*width:48px;height:48px/.test(wcss), 'Settings (the gear) is 48 px (at least 44)');
});
