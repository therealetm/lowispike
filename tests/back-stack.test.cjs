/* back-stack.test.cjs (9 Dec 2026, Emmanuel: "the back button ... is always sending me directly into the home page ... sometimes I just
   want to go back once ... some back buttons are covered by the home button ... check every back button so they work sensibly").
   The rule: Back (the round Back, the phone's Back, Escape, Done) goes exactly one step back; Home only when Home is the step before;
   no galaxy flight on Back or Done. */
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

function stackBox() {
    const W = {};
    vm.runInNewContext(read('back-stack.js'), { window: W, console });
    return W.LowiBackStack;
}

test('back stack: one step at a time, newest first, the same screen moves to the top', () => {
    const S = stackBox(), log = [];
    S.push('a', () => log.push('a')); S.push('b', () => log.push('b')); S.push('c', () => log.push('c'));
    assert.deepStrictEqual([...S.ids()], ['a', 'b', 'c']);
    assert.strictEqual(S.back(), true); assert.deepStrictEqual(log, ['c'], 'only the top screen closes');
    S.push('a', () => log.push('a2'));
    assert.deepStrictEqual([...S.ids()], ['b', 'a'], 'pushed again = on top, once');
    assert.strictEqual(S.top().id, 'a');
    assert.strictEqual(S.back(), true); assert.deepStrictEqual(log, ['c', 'a2']);
    assert.strictEqual(S.drop('b'), true, 'closed by its own button: forgotten'); assert.deepStrictEqual(log, ['c', 'a2'], 'and not closed again');
    assert.strictEqual(S.size(), 0); assert.strictEqual(S.back(), false, 'nothing left: nothing happens');
    assert.strictEqual(S.push('x', null), null, 'a screen without a way to close it is not listed');
});

test('back stack: a close that opens another screen or throws never breaks the list', () => {
    const S = stackBox(); let n = 0;
    S.push('a', () => { n++; S.back(); });           /* re-entrant: ignored while one step runs */
    S.push('b', () => { throw new Error('x'); });
    const err = console.error; console.error = () => { };
    try { assert.strictEqual(S.back(), true); } finally { console.error = err; }
    assert.deepStrictEqual([...S.ids()], ['a']);
    S.back(); assert.strictEqual(n, 1); assert.strictEqual(S.size(), 0);
});

/* door-live.js with a tiny world: Home bubble -> door; Back inside the door -> its own pages first, then Home */
function doorWorld() {
    const cls = new Set(), timers = [];
    const H = { classList: { add: (...a) => a.forEach(c => cls.add(c)), remove: (...a) => a.forEach(c => cls.delete(c)), contains: c => cls.has(c) }, setAttribute() { }, removeAttribute() { } };
    const D = { documentElement: H, getElementById: () => null, querySelector: () => null };
    const tabs = [];
    const W = {
        document: D, sessionStorage: { removeItem() { } }, addEventListener() { }, console,
        setTimeout: (f) => { timers.push(f); return timers.length; }, clearTimeout() { },
        LowiDoorMode: { boot: () => ({ stop() { } }) },
        LowiSections: { instant: false },
        LowiKitchen: { open: true, isOpen() { return this.open; }, close() { this.open = false; } }
    };
    W.goTab = t => { if (W.LowiDoor && W.LowiDoor.route) t = W.LowiDoor.route(t); tabs.push(t); };
    vm.runInNewContext(read('back-stack.js'), { window: W, console });
    vm.runInNewContext(read('door-live.js'), { window: W, document: D, setTimeout: W.setTimeout, clearTimeout: W.clearTimeout, console });
    const run = (k = 3) => { for (let i = 0; i < k; i++) { const q = timers.splice(0); q.forEach(f => f()); } };
    return { W, tabs, run, cls };
}

test('a door from a Home bubble is one step over Home: Back on its first page goes Home, once', () => {
    const { W, tabs, run } = doorWorld();
    assert.strictEqual(W.LowiDoorLive.enter('kitchen'), true);
    assert.deepStrictEqual([...W.LowiBackStack.ids()], ['door:kitchen'], 'the door is listed');
    assert.deepStrictEqual(tabs, ['door']);
    run();
    assert.strictEqual(W.LowiDoorLive.isOpen(), true, 'open and showing: stays');
    assert.strictEqual(W.LowiBackStack.back(), true, 'the round Back with no page of its own left');
    assert.strictEqual(W.LowiDoorLive.isOpen(), false);
    assert.deepStrictEqual(tabs, ['door', 'home'], 'Home, the screen before');
    assert.strictEqual(W.LowiBackStack.size(), 0);
});

test('the door\'s screen closing itself (its Back, Escape, the phone\'s Back) ends the door: Home, not opened again', () => {
    const { W, tabs, run } = doorWorld();
    W.LowiDoorLive.enter('kitchen'); run();
    W.LowiKitchen.open = false; run();
    assert.strictEqual(W.LowiDoorLive.isOpen(), false);
    assert.deepStrictEqual(tabs, ['door', 'home']);
    assert.strictEqual(W.LowiBackStack.size(), 0, 'nothing left to step back through');
});

test('a Back that asks for Home on the door\'s page leaves the door (the phone\'s Back); other goTab calls stay in the door', () => {
    const { W, tabs } = doorWorld();
    W.LowiDoorLive.enter('kitchen');
    W.LowiSections.instant = false;   /* the real flag lasts 0.7 s after the door opened (door-live.js quiet) */
    W.goTab('home');
    assert.strictEqual(W.LowiDoorLive.isOpen(), true, 'not a Back: the door keeps its page');
    assert.strictEqual(tabs[tabs.length - 1], 'door');
    W.LowiSections.instant = true; W.goTab('home');
    assert.strictEqual(W.LowiDoorLive.isOpen(), false, 'a Back: one step to Home');
    assert.strictEqual(tabs[tabs.length - 1], 'home');
    assert.strictEqual(W.LowiBackStack.size(), 0);
});

test('the round Back presses the screen\'s own Back first; the door\'s Home only when none is left', () => {
    const bc = read('bottom-close.js'), hb = read('home-back.js');
    assert.ok(hb.includes("b.setAttribute('data-bx-floor', '');"), 'the Home step is the floor');
    assert.ok(bc.includes("const z = el.matches('[data-bx-floor]') ? -2 : el.matches('#secX,.sec-x') ? -1 : layerZ(el);"));
    assert.ok(bc.includes('W.LowiBackStack.back()'), 'no Back of its own: the shared list');
    assert.ok(bc.includes('if (typing()) hide.forEach(el => el.classList.remove(SRC));'), 'keyboard up: the screen\'s own Back shows');
    assert.ok(hb.includes("'Volver al mundo'"), 'Spanish too');
});

test('the phone\'s Back and Escape use the same list after the screen had its turn', () => {
    const bs = read('back-swipe.js'), st = read('back-stack.js');
    const i = bs.indexOf('if (S && S.size() && S.back()) { guard(); return; }'), j = bs.indexOf("if (activeTab() !== 'home' && activeTab() !== root) { home(); guard(); return; }");   /* changed 20 Dec 2026 (lead): the opening chat is the bottom of the pile */
    assert.ok(i > 0 && j > i, 'one step through the list before the old way Home');
    assert.ok(st.includes('!e.isTrusted') && st.includes('snap() === k.s'), 'Escape: only a real key, only when nothing else closed');
    const dm = read('door-mode.js');
    assert.ok(dm.includes('if (door.live) { if (shownOnce) return;'), 'a closed door from a Home bubble is never opened again by itself');
});

test('workout Done and the player\'s X: one step back to the gym, no galaxy flight', () => {
    const js = read('move-player.js'), css = read('move-player.css'), ix = read('index.html');
    assert.ok(js.includes('glide(saved.dist, saved.pitch, 0)') && !js.includes('glide(saved.dist, saved.pitch, 1500)'), 'the camera is back at once');
    assert.ok(!/H\.classList\.add\('mp-back'\)/.test(js), 'no fade of the whole app');
    assert.ok(js.includes("el.classList.add('mp-out', 'mp-plain')") && css.includes('#app #mv-player.mp.mp-out.mp-plain .mp-veil::before { animation: none !important;'), 'no warp ring');
    /* 24 Dec 2026 (the rooms redesign): the same button, worded in the app language */
    assert.ok(ix.includes('<button class="mv-icon mp-x wkp-x" data-mv="end-ask" data-bx aria-label="\' + MVW.end() + \'">'), 'the round Back in the player is End, not Home');
    assert.ok(/end:\(\) => mvL\("End[^"]*", "[^"]+", "[^"]+"\)/.test(ix), 'in three languages');
    assert.ok(ix.includes('class="mv-done-back" data-mv="done" data-bx aria-label='), 'on the done screen it is Done');
});

test('Scan: the typed barcode / food name and a result step back one at a time', () => {
    const ix = read('index.html'), ss = read('shop-scan.js'), dl = read('door-live.js');
    assert.ok(ix.includes('class="b3-mback" data-b3="pickback" data-bx aria-label="\' + esc(t("manBack")) + \'"'), 'typing: back to the chooser');
    assert.strictEqual((ss.match(/class="ss-x" data-ss="next" data-bx/g) || []).length, 2, 'a result: back to the camera');
    assert.ok(dl.includes("if (c.camLast === 'over')"), 'the camera door brings the chooser back at once after a result');
});

test('Fasting: "What happens after a meal" is a page over the fasting page with its own Back', () => {
    const gv = read('gap-view.js');
    assert.ok(gv.includes("!(W.LowiFastDoor && typeof W.LowiFastDoor.open === 'function')"));
    const g = read('jelly-garden.js');
    assert.ok(g.includes("back: 'Back'") && g.includes("back: 'Zurück'") && g.includes("back: 'Atrás'"), 'the garden says Back, not "Back to home" (it opens from her page)');
});

test('back-stack.js loads before the phone\'s Back and is cached', () => {
    const ix = read('index.html');
    const a = ix.indexOf('<script src="back-stack.js?v='), b = ix.indexOf('<script src="back-swipe.js?v=');
    assert.ok(a > 0 && b > a);
    assert.ok(read('sw.js').includes('STATIC.push("back-stack.js");'));
});

test('the door\'s Home pill never covers a control in the app: out of sight under the round Back, no taps (the Studio keeps its own)', () => {
    const css = read('bottom-close.css');
    assert.ok(css.includes('#lowiHomeBack{opacity:0!important;pointer-events:none!important;top:calc(env(safe-area-inset-top, 0px) + 10px)!important;bottom:auto!important;'));
    assert.ok(!read('studio/index.html').includes('bottom-close.css'), 'the Studio has no round Back, so its pill stays visible');
});
