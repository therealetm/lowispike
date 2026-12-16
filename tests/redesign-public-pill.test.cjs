'use strict';
/* 12 Dec 2026 (Community Phase 5, lead): the shared Talk bar (redesign-p1.js LowiTalkBar) runs in Community's 'public' mode. These
   tests run redesign-p2.js against a tiny fake DOM (the same harness as redesign-chat-typing.test.cjs) and check that the bar's
   states never mix the private chat with the public feed:
   - a send in public mode goes to the mode's owner, also an empty one (a waiting photo posts without words), never to Misty's chat;
   - dictation started in public mode stays in the field as a draft after the words typed before, it is never sent by itself;
   - × in the recording row gives back what was typed before; a dictation that ends after the bar changed mode is dropped;
   - in Misty's mode dictation still goes to her chat as before;
   - with reduced motion the growing bar measures itself again once its layout settled.
   And praise.js: her speech lines are dropped while the Community tab shows (she is not on screen there). */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..'), SRC = fs.readFileSync(path.join(ROOT, 'redesign-p2.js'), 'utf8');

function classList() { const s = new Set(); return { add: (...a) => a.forEach(x => s.add(x)), remove: (...a) => a.forEach(x => s.delete(x)), contains: x => s.has(x), toggle: (x, v) => { v = v === undefined ? !s.has(x) : !!v; if (v) s.add(x); else s.delete(x); return v; } }; }
let D;
function el(tag) {
    const kids = {}, e = {
        tagName: (tag || 'div').toUpperCase(), classList: classList(), style: { setProperty() { } }, dataset: {}, attrs: {}, children: [], innerHTML: '', textContent: '', value: '', hidden: false, scrollTop: 0, scrollHeight: 100, clientHeight: 100, offsetWidth: 0, offsetTop: 0,
        setAttribute(k, v) { this.attrs[k] = v; }, getAttribute(k) { return this.attrs[k]; }, hasAttribute(k) { return k in this.attrs; },
        querySelector(q) { return kids[q] || (kids[q] = el()); }, querySelectorAll() { return []; }, addEventListener() { }, insertBefore(c) { this.children.unshift(c); }, appendChild(c) { this.children.push(c); },
        getBoundingClientRect: () => ({ top: 700, left: 0, width: 300, height: 50 }), closest() { return null; }, matches() { return false; }, focus() { }, blur() { if (D.activeElement === this) D.activeElement = null; }, remove() { }
    };
    return e;
}
function boot(mode) {
    const ls = {}, L = {}, sent = [], posted = [], mic = { cb: null };
    const ta = el('textarea'); ta.matches = q => q === '#rdDock .rd-f .rd-in'; ta.focus = () => { D.activeElement = ta; };
    const dock = el(); dock.querySelector = q => q === '.rd-f .rd-in' ? ta : el(); dock.children = [];
    const H = el('html'); H.lang = 'en';
    D = { readyState: 'complete', documentElement: H, activeElement: null, body: el('body'), getElementById: id => id === 'rdDock' ? dock : null, createElement: t => el(t), querySelector: () => null, querySelectorAll: () => [],
        addEventListener: (n, f) => { (L[n] = L[n] || []).push(f); }, dispatchEvent() { } };
    const bar = { mode: mode || 'public' };
    const W = { document: D, innerHeight: 844, innerWidth: 390, LowiRedesign: { on: () => true }, addEventListener() { }, open() { },
        LowiAsk: { call: async b => { sent.push(b.messages[b.messages.length - 1].text); return { ok: true, text: 'Fine.' }; } },
        LowiTalkBar: { mode: () => bar.mode, _send: () => bar.mode === 'misty' ? null : (t => posted.push(t)) },
        LowiMic: { dictate(f, cb) { mic.cb = cb; cb('listen'); return 'native'; }, stop() { const c = mic.cb; if (c) c('idle'); } },
        setTimeout: (f, ms) => setTimeout(f, Math.min(ms || 0, 5)), clearTimeout, setInterval: () => 0, clearInterval() { } };
    const ctx = { window: W, document: D, localStorage: { getItem: k => ls[k] == null ? null : ls[k], setItem: (k, v) => { ls[k] = String(v); }, removeItem: k => { delete ls[k]; } },
        location: { search: '' }, URLSearchParams, MutationObserver: function () { this.observe = () => { }; }, CustomEvent: function () { }, navigator: {}, console, setTimeout: W.setTimeout, clearTimeout, setInterval: W.setInterval, clearInterval: W.clearInterval, innerHeight: 844 };
    vm.createContext(ctx); vm.runInContext(SRC, ctx);
    const fire = (n, o) => { for (const f of L[n] || []) f(Object.assign({ target: ta, preventDefault() { }, stopImmediatePropagation() { } }, o || {})); };
    const tap = rd => fire('click', { target: { closest: q => /data-rd/.test(q) ? { dataset: { rd } } : null } });
    return { W, H, ta, fire, tap, sent, posted, mic, bar };
}
const tick = () => new Promise(r => setTimeout(r, 30));

test('public mode: Enter posts through the mode owner, never into Misty\'s chat', async () => {
    const { ta, fire, sent, posted } = boot('public');
    ta.focus(); fire('focusin'); ta.value = 'Hello everyone'; fire('input');
    fire('keydown', { key: 'Enter' }); await tick();
    assert.deepStrictEqual(posted, ['Hello everyone']);
    assert.deepStrictEqual(sent, [], 'nothing went to the companion');
    assert.strictEqual(ta.value, '');
});
test('public mode: an empty send reaches the owner too (a waiting photo posts without words)', async () => {
    const { ta, fire, posted, sent } = boot('public');
    ta.focus(); fire('focusin'); ta.value = '   ';
    fire('keydown', { key: 'Enter' }); await tick();
    assert.deepStrictEqual(posted, ['']);
    assert.deepStrictEqual(sent, []);
});
test('public mode: dictation lands in the field after the typed words and is never sent by itself', async () => {
    const { ta, fire, tap, sent, posted, mic, H } = boot('public');
    ta.focus(); fire('focusin'); ta.value = 'Draft start'; fire('input');
    tap('mic');
    assert.ok(H.classList.contains('rd-recing'), 'the recording state is the bar\'s own, the same as on Home');
    ta.value = 'spoken words'; mic.cb('idle'); await tick(); await tick();
    assert.strictEqual(ta.value, 'Draft start spoken words');
    assert.deepStrictEqual(sent, [], 'not to the companion');
    assert.deepStrictEqual(posted, [], 'not posted either: a draft until an explicit send');
    assert.ok(H.classList.contains('rd-typing'), 'the draft shows in the typing state with its send arrow');
});
test('public mode: × in the recording row gives back what was typed before', async () => {
    const { ta, fire, tap, sent, posted } = boot('public');
    ta.focus(); fire('focusin'); ta.value = 'Keep this'; fire('input');
    tap('mic'); ta.value = 'noise'; tap('rx'); await tick(); await tick();
    assert.strictEqual(ta.value, 'Keep this');
    assert.deepStrictEqual(sent, []); assert.deepStrictEqual(posted, []);
});
test('a dictation that ends after the bar changed mode is dropped, not sent to the other side', async () => {
    const { ta, tap, sent, posted, mic, bar } = boot('public');
    tap('mic'); ta.value = 'meant for everyone'; bar.mode = 'misty'; mic.cb('idle'); await tick(); await tick();
    assert.deepStrictEqual(sent, [], 'public words never reach the companion');
    assert.deepStrictEqual(posted, []);
});
test('Misty\'s mode is unchanged: her dictation goes to her chat', async () => {
    const { ta, tap, sent, mic } = boot('misty');
    tap('mic'); ta.value = 'is a banana ok'; mic.cb('idle'); await tick(); await tick();
    assert.deepStrictEqual(sent, ['is a banana ok']);
    assert.strictEqual(ta.value, '');
});

test('reduced motion: the growing bar measures itself again once the layout settled (Home and Community)', async () => {
    /* with reduced motion apple-ui.css gives every element a .01ms transition, so the first measure right after html.rd-typing still
       sees the idle bar's narrow field: one letter per line, the bar 310 px tall at 320 wide (walk, 12 Dec 2026) */
    const { ta, fire } = boot('public');
    let settled = false; Object.defineProperty(ta, 'scrollHeight', { get: () => settled ? 38 : 340 });
    ta.focus(); fire('focusin');
    assert.strictEqual(ta.style.height, '340px', 'the first measure still sees the old layout');
    settled = true; await tick();
    assert.strictEqual(ta.style.height, '38px', 'measured again: one line, the bar stays small');
});

test('praise.js: her speech lines are dropped while the Community tab shows, kept on Home', () => {
    const P = fs.readFileSync(path.join(ROOT, 'praise.js'), 'utf8');
    const run = cls => {
        const appended = [];
        const mk = () => ({ classList: classList(), style: { setProperty() { } }, dataset: {}, addEventListener() { }, setAttribute() { }, querySelector: () => ({ textContent: '', scrollHeight: 0, clientHeight: 0 }), isConnected: true, offsetWidth: 100, offsetHeight: 40, getBoundingClientRect: () => ({ left: 0, top: 0, width: 0, height: 0, right: 0, bottom: 0 }) });
        const H = mk(); cls.forEach(c => H.classList.add(c));
        const Doc = { documentElement: H, body: { appendChild: e => appended.push(e) }, createElement: mk, getElementById: () => null, querySelector: () => null, querySelectorAll: () => ({ forEach() { } }) };
        const Win = { document: Doc, addEventListener() { }, innerWidth: 390, innerHeight: 844 };
        const ctx = { window: Win, document: Doc, localStorage: { getItem: () => null, setItem() { } }, getComputedStyle: () => ({ getPropertyValue: () => '', display: 'block', visibility: 'visible' }), setTimeout: () => 0, clearTimeout() { }, console };
        vm.createContext(ctx); vm.runInContext(P, ctx);
        Win.LowiPraise.say('Ooh, good find!');
        return { appended: appended.length, queued: Win.LowiPraise.queued().length };
    };
    assert.deepStrictEqual(run(['rd-p1', 'rd-com']), { appended: 0, queued: 0 }, 'Community: dropped, not queued for later');
    assert.strictEqual(run(['rd-p1', 'rd-home']).appended, 1, 'Home: she says it');
});
