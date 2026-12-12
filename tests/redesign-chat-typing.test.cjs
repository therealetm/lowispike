/* 12 Dec 2026 (lead audit of the live build): typing in the Talk to Misty bar opened the panel in the RECORDING look, and a long
   typed question arrived cut ("Is a banana ok for my blood sugar? A"). The cut came from the test harness (the page drew at ~4 fps
   in software GL, ~780 ms per key, and Playwright's 30 s typing timeout pressed Enter half way), but the bar must never lose text:
   these tests run redesign-p2.js against a tiny fake DOM and type a long question key by key while the panel opens and re-renders,
   then also with the phone keyboard's composer still holding the last word when Send is pressed. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..'), SRC = fs.readFileSync(path.join(ROOT, 'redesign-p2.js'), 'utf8');
const CSS = fs.readFileSync(path.join(ROOT, 'redesign-p2.css'), 'utf8'), P1 = fs.readFileSync(path.join(ROOT, 'redesign-p1.js'), 'utf8');

function classList() { const s = new Set(); return { add: (...a) => a.forEach(x => s.add(x)), remove: (...a) => a.forEach(x => s.delete(x)), contains: x => s.has(x), toggle: (x, v) => { v = v === undefined ? !s.has(x) : !!v; if (v) s.add(x); else s.delete(x); return v; }, _s: s }; }
function el(tag) {
    const kids = {}, e = {
        tagName: (tag || 'div').toUpperCase(), classList: classList(), style: { setProperty() { } }, dataset: {}, attrs: {}, children: [], innerHTML: '', textContent: '', value: '', hidden: false, scrollTop: 0, scrollHeight: 100, clientHeight: 100, offsetWidth: 1, isConnected: true,
        setAttribute(k, v) { this.attrs[k] = v; }, getAttribute(k) { return this.attrs[k]; }, hasAttribute(k) { return k in this.attrs; },
        querySelector(q) { return kids[q] || (kids[q] = el()); }, querySelectorAll() { return []; }, addEventListener() { }, insertBefore(c) { this.children.unshift(c); }, appendChild(c) { this.children.push(c); },
        getBoundingClientRect: () => ({ top: 700, left: 0, width: 300, height: 50 }), closest() { return null; }, matches() { return false; }, focus() { }, blur() { if (D.activeElement === this) D.activeElement = null; }, remove() { }
    };
    return e;
}
let D;
function boot() {
    const ls = {}, L = {}, sent = [];
    const ta = el('textarea'); ta.matches = q => q === '#rdDock .rd-f .rd-in'; ta.focus = () => { D.activeElement = ta; };
    const dock = el(); dock.querySelector = q => q === '.rd-f .rd-in' ? ta : el(); dock.children = [];
    const H = el('html'); H.lang = 'en';
    D = { readyState: 'complete', documentElement: H, activeElement: null, body: el('body'), getElementById: id => id === 'rdDock' ? dock : null, createElement: t => el(t), querySelector: () => null, querySelectorAll: () => [],
        addEventListener: (n, f) => { (L[n] = L[n] || []).push(f); }, dispatchEvent() { } };
    const W = { document: D, innerHeight: 844, innerWidth: 390, LowiRedesign: { on: () => true }, addEventListener() { }, open() { },
        LowiAsk: { call: async b => { sent.push(b.messages[b.messages.length - 1].text); return { ok: true, text: 'Fine.' }; } },
        setTimeout: (f, ms) => setTimeout(f, Math.min(ms || 0, 5)), clearTimeout, setInterval: () => 0, clearInterval() { } };
    const ctx = { window: W, document: D, localStorage: { getItem: k => ls[k] == null ? null : ls[k], setItem: (k, v) => { ls[k] = String(v); }, removeItem: k => { delete ls[k]; } },
        location: { search: '' }, URLSearchParams, MutationObserver: function () { this.observe = () => { }; }, CustomEvent: function () { }, navigator: {}, console, setTimeout: W.setTimeout, clearTimeout, setInterval: W.setInterval, clearInterval: W.clearInterval, innerHeight: 844, innerWidth: 390, Date, Math, JSON, String, Array, Object, Promise, Set };
    vm.createContext(ctx); vm.runInContext(SRC, ctx);
    const fire = (n, o) => { for (const f of L[n] || []) f(Object.assign({ target: ta, preventDefault() { }, stopImmediatePropagation() { } }, o || {})); };
    return { W, H, ta, fire, sent };
}
const tick = () => new Promise(r => setTimeout(r, 30));
const Q = 'Is a banana ok for my blood sugar? And should I walk after lunch?';

test('typing shows the typing state, never the recording look', async () => {
    const { H, ta, fire } = boot();
    ta.focus(); fire('focusin');
    assert.ok(H.classList.contains('rd-typing'), 'typing state on');
    assert.ok(!H.classList.contains('rd-recing'), 'no recording state from typing');
    assert.match(CSS, /html\.rd-p2\.rd-recing #rdDock \.rd-recrow\{display:flex/, 'the recording row only shows with rd-recing');
    assert.match(CSS, /#rdDock \.rd-tools,#rdDock \.rd-recrow\{display:none/, 'both rows are hidden by default');
});
test('a long question typed key by key while the panel opens arrives whole', async () => {
    const { ta, fire, sent, W } = boot();
    ta.focus(); fire('focusin');
    for (const ch of Q) { ta.value += ch; fire('input'); if (ch === '?') W.LowiRedesign2._t.show(true); }   /* the panel opens and re-renders mid-sentence */
    fire('keydown', { key: 'Enter' }); await tick();
    assert.deepStrictEqual(sent, [Q]);
    assert.strictEqual(ta.value, '', 'the field is cleared after sending');
});
test('Send while the keyboard still composes the last word waits for it', async () => {
    const { ta, fire, sent } = boot();
    ta.focus(); fire('focusin');
    ta.value = Q.slice(0, -7); fire('compositionstart');
    fire('keydown', { key: 'Enter', isComposing: true }); await tick();
    assert.deepStrictEqual(sent, [], 'Enter inside the composer does not send');
    fire('submit', { target: { closest: () => true, classList: { contains: () => true } } });
    await tick(); assert.deepStrictEqual(sent, [], 'Send waits for the composer');
    ta.value = Q; fire('compositionend'); await tick(); await tick();
    assert.deepStrictEqual(sent, [Q]);
});
test('Shift+Enter is a new line, not a send', async () => {
    const { ta, fire, sent } = boot();
    ta.focus(); fire('focusin'); ta.value = 'one'; fire('keydown', { key: 'Enter', shiftKey: true }); await tick();
    assert.deepStrictEqual(sent, []);
});
test('the bar field is a growing textarea with ×, mic and send; recording has ×, waveform, red dot timer and send', () => {
    assert.match(P1, /<textarea class="rd-in" rows="1" data-mic="off"/);
    assert.match(P1, /class="rd-tools"><button type="button" class="rd-i rd-x" data-rd="x">/);
    assert.match(P1, /class="rd-recrow"><button type="button" class="rd-i rd-x" data-rd="rx">.*rd-wave rd-live.*rd-dot.*data-rd="rsend"/);
    assert.match(SRC, /f\.style\.height = Math\.min\(max, sh\) \+ 'px'/, 'it grows line by line up to a limit, then scrolls');
});
test('the shared pill has a mode for other tabs (Community public chat)', () => {
    assert.match(P1, /W\.LowiTalkBar = \{/);
    assert.match(P1, /data-mode="misty"/);
    assert.match(SRC, /TB\.mode\(\) !== 'misty' && TB\._send/);
});
test('answer: voice pill + transcript, source card, actions with the speaker; Misty pushed up and pressed back; history by swipe up', () => {
    const { W } = boot();
    const t = W.LowiRedesign2._t;
    assert.strictEqual(t.readMs(40), 13000, '3 s + 1 s per 4 words');
    assert.match(SRC, /class="rd-pill"/);
    assert.ok(SRC.includes("b('say', IC.spk"), 'speaker action');
    assert.ok(SRC.includes("(x.img ? ' rd-src-big' : '')"), 'big source card with a thumbnail');
    assert.match(SRC, /mark\('!'\)/);
    assert.match(SRC, /lead\('press'\)/);
    assert.match(SRC, /dy < -48 && !hist/);
    assert.ok(!/rd-orb/.test(SRC + CSS), 'no spinner orb while she thinks');
});
