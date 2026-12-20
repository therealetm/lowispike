/* 20 Dec 2026 (the owner: "Testet zusätzlich auch bitte alle Tastaturen, denn irgendwie funktionieren ganz viele nicht. Vor allem,
   wenn man schreibt, sieht man einfach nicht, was man schreibt. Und wenn man was abschickt, dann schickt es manchmal gar nicht ab"):
   keyboard-fit.js, the one place every text field learns where the phone's keyboard is; the send tap that is never lost; Home's talk
   bar keeps its send button above the keyboard and above the tab bar; the Studio frame fits what you see while you type in it. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const R = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const K = require('../keyboard-fit.js');
const SRC = R('keyboard-fit.js'), CSS = R('keyboard-fit.css');

/* ---------- a small page, enough for the module's listeners ---------- */
function el(tag, o) {
    o = o || {};
    const e = {
        nodeType: 1, tagName: tag.toUpperCase(), type: o.type || '', readOnly: false, disabled: !!o.disabled, isContentEditable: false, className: o.cls || '',
        attrs: Object.assign({}, o.attrs || {}), children: [], parentElement: null, form: null, dataset: o.dataset || {}, style: { setProperty() { }, getPropertyValue() { return ''; } },
        getAttribute(k) { return k === 'type' ? (this.type || null) : (k in this.attrs ? this.attrs[k] : null); },
        hasAttribute(k) { return k in this.attrs; },
        contains(x) { for (let p = x; p; p = p.parentElement) if (p === this) return true; return false; },
        closest(sel) {
            const tags = sel.split(',').map(s => s.trim());
            for (let p = this; p; p = p.parentElement) for (const s of tags) {
                if (s === p.tagName.toLowerCase()) return p;
                const m = /^\[([\w-]+)(?:="([^"]*)")?\]$/.exec(s); if (m && p.hasAttribute(m[1]) && (m[2] == null || p.attrs[m[1]] === m[2])) return p;
            }
            return null;
        },
        append(...c) { for (const x of c) { x.parentElement = this; this.children.push(x); } return this; },
        getBoundingClientRect() { return o.rect || { top: 0, bottom: 40, left: 0, right: 100, width: 100, height: 40 }; }
    };
    return e;
}
function page() {
    const L = {}, H = el('html'), body = el('body'); H.append(body);
    H.classList = { s: new Set(), contains(c) { return this.s.has(c); }, toggle(c, v) { if (v === undefined ? !this.s.has(c) : v) this.s.add(c); else this.s.delete(c); }, add(c) { this.s.add(c); }, remove(c) { this.s.delete(c); } };
    const vars = {}; H.style = { setProperty(k, v) { vars[k] = v; }, getPropertyValue(k) { return vars[k] || ''; } };
    const vvL = {}, vv = { height: 844, offsetTop: 0, width: 390, addEventListener(t, f) { (vvL[t] = vvL[t] || []).push(f); } };
    const D = {
        readyState: 'complete', documentElement: H, body, activeElement: body,
        addEventListener(t, f, c) { (L[t] = L[t] || []).push(f); }, getElementById() { return null; }
    };
    const W = { document: D, innerHeight: 844, innerWidth: 390, visualViewport: vv, addEventListener() { }, getComputedStyle: () => ({ overflowY: 'visible', position: 'static' }), requestAnimationFrame: f => f() };
    W.top = W;
    const fire = (t, target, extra) => { const e = Object.assign({ type: t, target, button: 0, defaultPrevented: false, stopped: false, preventDefault() { this.defaultPrevented = true; }, stopImmediatePropagation() { this.stopped = true; } }, extra || {}); for (const f of L[t] || []) { if (e.stopped) break; f(e); } return e; };
    vm.runInNewContext(SRC, { window: W, globalThis: W, setTimeout: (f) => f(), clearTimeout() { }, Date, Math, String, Set, Object, module: undefined });
    return { W, D, H, body, vars, vv, vvL, fire };
}

test('pure: which fields take the keyboard', () => {
    const t = el('input', { type: 'text' }), s = el('input', { type: 'search' }), c = el('input', { type: 'checkbox' }), a = el('textarea'), b = el('button'), f = el('input', { type: 'file' });
    assert.strictEqual(K.isEditable(t), true); assert.strictEqual(K.isEditable(s), true); assert.strictEqual(K.isEditable(a), true);
    assert.strictEqual(K.isEditable(c), false); assert.strictEqual(K.isEditable(b), false); assert.strictEqual(K.isEditable(f), false);
    const ro = el('input', { type: 'text' }); ro.readOnly = true; assert.strictEqual(K.isEditable(ro), false);
    const ce = el('div'); ce.isContentEditable = true; assert.strictEqual(K.isEditable(ce), true);
    assert.strictEqual(K.isEditable(null), false);
});

test('pure: the keyboard inset from the part of the page you see (iOS keeps the page, shrinks and pans what you see)', () => {
    assert.deepStrictEqual(K.inset(844, { height: 844, offsetTop: 0 }), { kb: 0, h: 0, top: 0, vh: 844 });
    /* keyboard up, nothing panned: a composer at bottom: var(--kb) sits right on the keyboard */
    assert.deepStrictEqual(K.inset(844, { height: 508, offsetTop: 0 }), { kb: 336, h: 336, top: 0, vh: 508 });
    /* keyboard up and iOS panned the page 261 px: the keyboard reaches 75 px into the page */
    assert.deepStrictEqual(K.inset(844, { height: 508, offsetTop: 261 }), { kb: 75, h: 336, top: 261, vh: 508 });
    /* panned all the way: the page's bottom edge is the keyboard's top */
    assert.strictEqual(K.inset(844, { height: 508, offsetTop: 336 }).kb, 0);
    /* small iPhone */
    assert.strictEqual(K.inset(568, { height: 308, offsetTop: 0 }).kb, 260);
    assert.strictEqual(K.inset(0, null).kb, 0);
});

test('pure: what counts as a send button, and only next to its own field', () => {
    const form = el('form'), inp = el('textarea'), sub = el('button', { type: 'submit' }), cam = el('button', { type: 'button', attrs: { 'aria-label': 'Send a photo' } });
    form.append(inp, sub, cam); inp.form = form; sub.form = form; cam.form = form;
    assert.strictEqual(K.sendLike(sub, inp), true, 'the submit button of the field\'s form');
    assert.strictEqual(K.sendLike(cam, inp), false, 'a photo button is not a send button');
    for (const l of ['Send', 'Senden', 'Enviar', 'Send message', 'Nachricht senden']) assert.strictEqual(K.sendLike(el('button', { type: 'button', attrs: { 'aria-label': l } }), inp), true, l);
    assert.strictEqual(K.sendLike(el('button', { type: 'button', attrs: { 'data-kb-send': '' } }), inp), true);
    assert.strictEqual(K.sendLike(el('button', { type: 'submit', attrs: { 'data-kb-nosend': '' } }), inp), false);
    assert.strictEqual(K.sendLike(el('button', { type: 'button', cls: 'cr-send' }), inp), true);
    const word = el('button', { type: 'button' }); word.textContent = ' Senden '; assert.strictEqual(K.sendLike(word, inp), true, 'a button that says Send');
    const long = el('button', { type: 'button' }); long.textContent = 'Send a photo of your plate'; assert.strictEqual(K.sendLike(long, inp), false);
    assert.strictEqual(K.sendLike(el('button', { type: 'button', dataset: { sl: 'send' } }), inp), true, 'data-sl="send"');
    assert.strictEqual(K.sendLike(el('button', { type: 'button', cls: 'sender-name' }), inp), false);
    assert.strictEqual(K.sendLike(el('button', { type: 'submit', disabled: true }), inp), false);
    /* near: same form, or a box at most five levels up, never the whole page */
    assert.strictEqual(K.near(inp, sub), true);
    const row = el('div'), i2 = el('input', { type: 'text' }), b2 = el('button'); row.append(el('label').append(i2), b2);
    assert.strictEqual(K.near(i2, b2), true);
    const body = el('body'), far = el('button'), i3 = el('input', { type: 'text' }); body.append(el('div').append(i3), far);
    assert.strictEqual(K.near(i3, far), false, 'a button elsewhere on the page');
});

test('a running page: the variables and kb-open follow the keyboard', () => {
    const P = page(), inp = el('textarea'); P.body.append(inp);
    assert.strictEqual(P.vars['--kb'], '0px'); assert.ok(!P.H.classList.contains('kb-open'));
    P.D.activeElement = inp; P.vv.height = 508; P.vv.offsetTop = 261;
    for (const f of P.vvL.resize) f();
    assert.strictEqual(P.vars['--kb'], '75px'); assert.strictEqual(P.vars['--kb-h'], '336px'); assert.strictEqual(P.vars['--vv-top'], '261px'); assert.strictEqual(P.vars['--vv-h'], '508px');
    assert.ok(P.H.classList.contains('kb-open'));
    P.D.activeElement = P.body; P.vv.height = 844; P.vv.offsetTop = 0; for (const f of P.vvL.resize) f();
    assert.strictEqual(P.vars['--kb'], '0px'); assert.ok(!P.H.classList.contains('kb-open'));
    /* a small zoom or a toolbar (< 110 px) is not a keyboard */
    P.D.activeElement = inp; P.vv.height = 800; for (const f of P.vvL.resize) f();
    assert.ok(!P.H.classList.contains('kb-open'));
    assert.strictEqual(typeof P.W.LowiKeyboardFit.state, 'function');
});

test('a send tap keeps the field focused (the keyboard stays, the button stays under the finger) and sends once', () => {
    const P = page(), form = el('form'), inp = el('textarea'), send = el('button', { type: 'submit' }), cam = el('button', { type: 'button', attrs: { 'aria-label': 'Camera' } }), other = el('button');
    form.append(inp, send, cam); inp.form = form; send.form = form; cam.form = form; P.body.append(form, other);
    P.D.activeElement = inp;
    assert.strictEqual(P.fire('pointerdown', send).defaultPrevented, true, 'pointerdown on send: no blur');
    assert.strictEqual(P.fire('mousedown', send).defaultPrevented, true, 'mousedown on send (iOS fires it before click): no blur');
    assert.strictEqual(P.fire('pointerdown', cam).defaultPrevented, false, 'the camera button behaves as before');
    assert.strictEqual(P.fire('pointerdown', other).defaultPrevented, false);
    /* no field focused: nothing to keep */
    P.D.activeElement = P.body; assert.strictEqual(P.fire('pointerdown', send).defaultPrevented, false);
    /* two clicks on the same send button within 450 ms: the second is dropped; later it sends again */
    P.D.activeElement = inp;
    let now = 1000; const RD = Date.now; Date.now = () => now;
    try {
        assert.strictEqual(P.fire('click', send).stopped, false);
        now += 120; const second = P.fire('click', send); assert.strictEqual(second.stopped, true); assert.strictEqual(second.defaultPrevented, true);
        P.D.activeElement = P.body; now += 100; assert.strictEqual(P.fire('click', send).stopped, true, 'also once the field lost focus after the first send');
        now += 900; P.D.activeElement = inp; assert.strictEqual(P.fire('click', send).stopped, false);
        now += 50; assert.strictEqual(P.fire('click', other).stopped, false, 'other buttons are never held back');
    } finally { Date.now = RD; }
});

test('idempotent: a second copy of the file adds nothing', () => {
    assert.match(SRC, /if \(!D \|\| W\.LowiKeyboardFit\) return;/);
});

test('wiring: the app loads it once (with its css), the service worker keeps it, the Studio page loads it too', () => {
    const idx = R('index.html'), sw = R('sw.js'), st = R('studio/index.html');
    const m = idx.match(/<link rel="stylesheet" href="keyboard-fit\.css\?v=([\d-]+)"><script src="keyboard-fit\.js\?v=([\d-]+)"><\/script>/g);
    assert.ok(m && m.length === 1, 'once');
    const build = /cave-gifts\.js\?v=([0-9-]+)/.exec(idx)[1]; assert.ok(m[0].includes('?v=' + build), 'same build id as its neighbours');
    assert.ok(idx.indexOf('keyboard-fit.js?') < idx.indexOf('<script src="cave-gifts.js'));
    assert.match(idx, /keyboard-fit\.js\?v=[\d-]+"><\/script>\n<script src="her-needs-core\.js/, 'above the lines other tests pin before cave-gifts (her-needs, friends-aquarium, share-in, chat-card-companion)');
    assert.match(sw, /STATIC\.push\("keyboard-fit\.js", "keyboard-fit\.css"\)/);
    assert.match(st, /<script src="\.\.\/keyboard-fit\.js\?v=\d+"><\/script>/);
});

test('Home: the talk bar grows while typing, so its send button stays above the keyboard and above the tab bar (the owner\'s screenshot)', () => {
    assert.match(CSS, /html\.rd-p1\.rd-p2\.rd-typing:not\(\[data-tb-keep\]\) #rdDock \.rd-bar\{height:auto!important\}/);
    /* the norm still sets the idle bar's 48 px */
    assert.match(R('norm.css'), /#rdDock \.rd-bar\{box-sizing:border-box;width:100%;max-width:none;height:var\(--nm-input-h\)/);
    /* the bar's own tools row keeps the field focused on a tap (redesign-p2.js) */
    assert.match(R('redesign-p2.js'), /closest\('#rdDock \.rd-tools'\)\) e\.preventDefault\(\)/);
});

test('the Studio frame is the part you see while you type in it; the chat room\'s composer sits on the keyboard', () => {
    assert.match(SRC, /getElementById\('rdStudio'\)/);
    assert.match(SRC, /wrap\.style\.top = S\.top \+ 'px'; wrap\.style\.bottom = 'auto'; wrap\.style\.height = S\.vh \+ 'px'/);
    assert.match(CSS, /html\.kb-frame #rdStudio iframe\{height:100%!important\}/);
    assert.match(CSS, /html\.kb-open\.rd-p1:not\(\[data-tb-keep\]\)\.rd-com:not\(\.cfd-on\)\{--sab:0px\}/);
});

test('a creator chat stays at its newest message while its page changes size (keyboard, faces loading)', () => {
    const C = R('studio/creators.js');
    assert.match(C, /function stick\(el\)/);
    assert.match(C, /new W\.ResizeObserver\(function \(\) \{ if \(end\) el\.scrollTop = el\.scrollHeight; \}\)/);
    assert.match(C, /paintHead\(\); paintLog\(\); stick\(chatEl\(\)\);/);
});

test('copy rules: no model names, no words shown to people (the module has no visible text)', () => {
    assert.ok(!/claude|gpt-|gemini|opus|sonnet/i.test(SRC + CSS));
    assert.ok(!/textContent\s*=[^=]|innerHTML|createElement/.test(SRC), 'it only reads');
    assert.ok(/prefers-reduced-motion|transition|animation/.test(CSS) === false, 'no motion of its own');
});
