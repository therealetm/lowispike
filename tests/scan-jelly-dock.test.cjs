'use strict';
/* 9 Dec 2026 (Emmanuel: "The interface of the camera just looks bad. The design just looks weird. It doesn't fit all the other designs.")
   Seen in Chromium with a fake camera at 390x844 and 320x568: Snap sat off screen (x = -65) and Focus on top of the title, because
   both were placed next to the old bottom X and the universal Back moved to the top left on 22 Nov; under them a 180px panel
   with a hole where the X used to be. Now: one glass dock (hint, Snap / Type number / Photo / Focus tiles, shopping list).
   The Scan contract stays: one capture surface; barcode photo and manual number entry are reachable inside it. */
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const js = read('scan-glass.js'), css = read('scan-glass.css'), html = read('index.html');
const sj = css.slice(css.indexOf('/* ===== sj:'));

/* a tiny DOM, enough for dress() */
function node(tag, cls, id) {
    const n = { tagName: tag.toUpperCase(), id: id || '', children: [], parentElement: null, attrs: {}, style: { removeProperty() { } }, listeners: {}, hidden: false };
    const set = new Set((cls || '').split(' ').filter(Boolean));
    n.classList = { add: (...c) => c.forEach(x => set.add(x)), remove: (...c) => c.forEach(x => set.delete(x)), contains: c => set.has(c), toggle: (c, on) => { on = on === undefined ? !set.has(c) : !!on; if (on) set.add(c); else set.delete(c); return on; } };
    Object.defineProperty(n, 'className', { get: () => [...set].join(' '), set: v => { set.clear(); String(v).split(' ').filter(Boolean).forEach(x => set.add(x)); } });
    n.setAttribute = (k, v) => { n.attrs[k] = String(v); }; n.getAttribute = k => (k in n.attrs ? n.attrs[k] : null);
    n.appendChild = c => { if (c.parentElement) c.parentElement.children.splice(c.parentElement.children.indexOf(c), 1); c.parentElement = n; n.children.push(c); return c; };
    n.insertBefore = (c, ref) => { if (c.parentElement) c.parentElement.children.splice(c.parentElement.children.indexOf(c), 1); c.parentElement = n; const i = ref ? n.children.indexOf(ref) : -1; if (i < 0) n.children.push(c); else n.children.splice(i, 0, c); return c; };
    Object.defineProperty(n, 'firstChild', { get: () => n.children[0] || null });
    Object.defineProperty(n, 'nextSibling', { get: () => { const p = n.parentElement; if (!p) return null; return p.children[p.children.indexOf(n) + 1] || null; } });
    const all = () => n.children.flatMap(c => [c, ...c._all()]); n._all = all;
    const m = (e, s) => s[0] === '#' ? e.id === s.slice(1) : s[0] === '.' ? s.slice(1).split('.').every(c => e.classList.contains(c)) : false;
    n.querySelector = s => all().find(e => m(e, s)) || null;
    n.addEventListener = (k, f) => { (n.listeners[k] = n.listeners[k] || []).push(f); };
    n.focus = () => { n.focused = true; }; n.blur = () => { n.focused = false; };
    return n;
}
function world(lang) {
    const H = node('html', 'lg'); H.lang = lang || 'en';
    const D = { documentElement: H, body: null, createElement: t => node(t), querySelector: () => null, getElementById: () => null, addEventListener() { } };
    const ctx = { document: D, window: { addEventListener() { } }, requestAnimationFrame: f => f(), setTimeout: f => f(), getComputedStyle: () => ({}), MutationObserver: class { observe() { } } };
    ctx.window.LowiLang = { get: () => lang || 'en' };
    vm.runInNewContext(js, ctx);
    return ctx.window.LowiScanGlass;
}
function scanner(live) {
    const cam = node('div', 'b3-cam' + (live ? ' b3-livebc' : ''), 'b3Cam');
    const bot = cam.appendChild(node('div', 'b3-cbot'));
    const hint = bot.appendChild(node('div', 'b3-chint', 'b3Hint'));
    const form = bot.appendChild(node('form', 'b3-type', 'b3BcF')); const input = form.appendChild(node('input', 'input', 'b3Bc'));
    const nm = bot.appendChild(node('form', 'b3-type b3-nmtype', 'b3NmF'));
    const snap = cam.appendChild(node('button', 'b3-sbtn b3-snapb', 'b3Snap')), focus = cam.appendChild(node('button', 'b3-sbtn b3-focusb', 'b3Focus'));
    return { cam, bot, hint, form, input, nm, snap, focus };
}

test('live camera: Snap and Focus move into one row in the dock, between them Type number and Photo', () => {
    const G = world('en'), s = scanner(true);
    G.dress(s.cam);
    assert.ok(s.cam.classList.contains('sj'));
    const row = s.bot.querySelector('.sj-row');
    assert.ok(row, 'a row in the bottom panel'); assert.strictEqual(s.bot.children.indexOf(row), s.bot.children.indexOf(s.hint) + 1, 'right under the hint');
    assert.deepStrictEqual(row.children.map(c => c.id || c.getAttribute('data-sj') || c.getAttribute('data-b3')), ['b3Snap', 'type', 'livephoto', 'b3Focus']);
    assert.strictEqual(row.children[0], s.snap, 'the same Snap node: its tap stays in index.html');
    assert.strictEqual(row.children[3], s.focus);
    G.dress(s.cam);
    assert.strictEqual(s.bot.children.filter(c => c.classList.contains('sj-row')).length, 1, 'idempotent');
});

test('manual number entry is reachable inside the live camera: Type number shows the app\'s own barcode field, Back to camera hides it', () => {
    const G = world('en'), s = scanner(true);
    G.dress(s.cam);
    const click = t => s.cam.listeners.click.forEach(f => f({ target: { closest: q => (t.matches(q) ? t.el : null) }, preventDefault() { } }));
    const at = el => ({ el, matches: q => q === '[data-sj]' && el.getAttribute('data-sj') != null });
    click(at(s.bot.querySelector('.sj-type')));
    assert.ok(s.cam.classList.contains('sj-typing')); assert.ok(s.input.focused, 'the field has focus');
    s.cam.classList.add('typing', 'kb');
    click(at(s.bot.querySelector('.sj-untype')));
    assert.ok(!s.cam.classList.contains('sj-typing') && !s.cam.classList.contains('typing') && !s.cam.classList.contains('kb'), 'Snap and Focus come back');
    /* the app's own "Type the number" button on the no-barcode card opens the same field */
    click({ el: {}, matches: q => q === '[data-b3="camtype"]' });
    assert.ok(s.cam.classList.contains('sj-typing'));
    assert.match(sj, /\.sj-typing #b3BcF \{ display: flex !important;/);
    assert.ok(html.includes('$("#b3BcF", el).addEventListener("submit"'), 'the same submit as everywhere');
});

test('the barcode photo stays inside the surface: the Photo tile is the app\'s own livephoto action', () => {
    assert.ok(js.includes("photo.setAttribute('data-b3', 'livephoto')"));
    assert.ok(html.includes('case "livephoto":'));
});

test('every typing field says what goes in it, in EN / DE / ES', () => {
    for (const l of ['en', 'de', 'es']) {
        const G = world(l), s = scanner(false);
        G.dress(s.cam);
        const q = s.bot.children.filter(c => c.classList.contains('sj-q'));
        assert.strictEqual(q.length, 2, l);
        assert.strictEqual(q[0].textContent, G.TX[l].bcT); assert.strictEqual(q[1].textContent, G.TX[l].nmT);
        assert.strictEqual(s.bot.children.indexOf(q[0]) + 1, s.bot.children.indexOf(s.form), 'the question sits right above its field');
        assert.ok(!s.bot.querySelector('.sj-row'), 'no live row outside the live camera');
    }
    const G = world('en'), k = o => Object.keys(o).sort().join();
    assert.strictEqual(k(G.TX.de), k(G.TX.en)); assert.strictEqual(k(G.TX.es), k(G.TX.en));
    for (const key of Object.keys(G.TX.en)) { assert.notStrictEqual(G.TX.de[key], G.TX.en[key], key); assert.notStrictEqual(G.TX.es[key], G.TX.de[key], key); }
});

test('the look: one glass dock, tiles that are static in the row (never placed next to an X), big targets, reduced motion', () => {
    assert.match(sj, /\.sj-row > \.sj-b, html \.b3-cam\.sj \.sj-row > \.b3-sbtn \{ position: static !important;[^}]*min-height: 72px/);
    assert.match(sj, /\.b3-cam\.sj\.b3-livebc \.b3-cbot \{[^}]*border-radius: 30px[^}]*backdrop-filter: blur\(28px\)/);
    assert.match(sj, /\.b3-cam\.sj\.b3-livebc \.b3-ctitle \{[^}]*border-radius: 999px/);
    assert.match(sj, /html\.lw-bx-on\.lw-bx-on \.b3-cam\.b3-cam\.b3-cam\.sj\.b3-livebc \.b3-cbot\.b3-cbot \{ padding-bottom: 12px !important; \}/, 'no empty band where the bottom X used to be');
    /* 30 Dec 2026 (owner: "going from room to room ... takes too long, like 1 second"): the rule reads a mark on <html> (page-flags.js) instead of asking the whole page */
    assert.match(sj, /html\.on-back:not\(#_\) [^{]*\.sg-xrow[^{]*\{ display: none !important; \}/, 'the old X row is only dropped while the universal Back is up');
    assert.match(sj, /\.sj\.live:not\(\.typing\):not\(\.held\):not\(\.snapped\) \.sj-row > \.b3-sbtn:not\(\[hidden\]\) \{ display: flex; \}/, 'Snap and Focus only while the camera runs');
    assert.match(sj, /@media \(prefers-reduced-motion:reduce\) \{[^}]*transition: none/);
    assert.match(sj, /\.sj-untype \{[^}]*min-height: 44px/);
});
