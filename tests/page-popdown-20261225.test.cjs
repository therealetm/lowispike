'use strict';
/* 25 Dec 2026, boxes open downwards; the page on iPad and computer (DECISIONS.md, same title).
   Emmanuel: "I don't like how these things open. They should open not on top like a pop-up, but they should open below it
   like a pop-down. ... and also on the iPad it looks bad. On the computer also it looks bad. So make it that it looks good
   on the screen."
   These tests pin:
   - the markup: no dim layer, no dialog, no overlay wrapper; a tile that opens a panel says aria-expanded;
   - the page's own code, run against a small stand-in page: the panel becomes a row of the tray under the tile's row, the
     tile gets aria-expanded/aria-controls, one panel is open at a time, the same tile closes it, a panel inside "More links"
     closes first (one step back each), the history of the visitor page counts the levels, and the tray's rows are exactly
     what they were once everything is closed;
   - the solver: a phone is unchanged, a tablet upright gets one larger column, a wide and low screen two panes;
   - the styles: the panel grows by a grid row, reduced motion only fades, the big-screen rules exist, hover and focus states.
   Fixture people only (Lena); hosts end in .example. No network, no browser. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const K = require('../page-kit-core.js');
const core = read('page-kit-core.js'), pp = read('profile-page.js'), css = read('profile-page.css'), visitor = read('u/index.html');
const code = s => s.replace(/\/\*[\s\S]*?\*\//g, '');
const between = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i + a.length); assert.ok(i >= 0 && j > i, 'not found: ' + a.slice(0, 50) + ' ... ' + b.slice(0, 50)); return s.slice(i, j); };
const O = { l: 'en', name: 'Lena', foot: true }, PHONE = { w: 390, h: 844 };
const recipes = n => Array.from({ length: n }, (_, i) => ({ src: 'https://lena-kocht.example/r' + i + '.jpg', title: 'Dish ' + (i + 1), a: 'Open the recipe Dish ' + (i + 1) }));
const person = n => ({ name: 'Lena', link: 'lowispike.com/@lena', about: true, avatar: '<b>L</b>', recipes: recipes(Math.min(n, 5)) });
/* Lena with two Instagram and two TikTok channels, a brand link, and so many links that some wait behind "+N more"; one of those has things inside */
const kit = () => ({ v: 1, bio: 'Low-carb dinners in 20 minutes. Berlin.', links: [
    { t: 'Lena\'s Kitchen', s: 'Shop · Cookbook', g: 'My brand', u: 'https://lena-kocht.example/' },
    { t: 'Agency', s: 'For brands', u: 'https://agentur.example/lena' }, { t: 'Walking Club', s: 'Berlin', u: 'https://walking-club.example/' }, { t: 'Newsletter', u: 'https://lena-kocht.example/newsletter', k: 'news' },
    { t: 'lena.kocht', u: 'https://www.instagram.com/lena.kocht' }, { t: 'lenas.kitchen', u: 'https://www.instagram.com/lenas.kitchen' },
    { t: 'lena.kocht', u: 'https://www.tiktok.com/@lena.kocht' }, { t: 'lena.live', u: 'https://www.tiktok.com/@lena.live' },
    { t: 'Podcast', u: 'https://podcast.example/lena' }, { t: 'Cookbook', u: 'https://more0.example/' },
    { t: 'Knife shop', u: 'https://more1.example/', c: [{ t: 'Cast-iron pan 28 cm', u: 'https://more1.example/pan' }, { t: 'Gift card', u: 'https://more1.example/gift' }] },
    { t: 'Meal plan', u: 'https://more2.example/' }, { t: 'Workshop', u: 'https://more3.example/' }, { t: 'Press kit', u: 'https://more4.example/' }],
    codes: [{ brand: 'Knife shop', code: 'LENA10' }] });
const page = (k, n, box, o) => { const oo = Object.assign({ count: n }, O, o), B = K.bento(k, n, box || PHONE, oo); return { B, html: K.bentoHTML(B, person(n), oo) }; };

test('the markup: nothing lies over the page; a tile that opens a panel says open or closed', () => {
    const { B, html } = page(kit(), 8);
    assert.ok(B.slots.more.length >= 2 && B.slots.more.some(x => x.ck), 'the fixture has links behind "+N more", one of them with things inside');
    for (const key of ['net:instagram', 'net:tiktok', 'more', 'codes', B.slots.more.find(x => x.ck).ck]) {
        const box = K.boxHTML(B, key, { l: 'en' });
        assert.match(box, /^<div class="pb-box[^"]*" role="group" aria-label="[^"]+" data-back-layer><div class="pb-bh">/, key);
        assert.ok(!/pb-dim|pb-boxw|role="dialog"|aria-modal|tabindex=/.test(box), key + ': no dim layer, no dialog, no focus trap anchor');
        assert.match(box, /<button type="button" class="pb-x" data-pb="close" data-no-bx aria-label="Close">/, key + ': a visible Close square');
    }
    assert.ok(!/pb-dim|pb-boxw|aria-modal/.test(html));
    const openers = [...html.matchAll(/<button type="button" class="[^"]*" data-pb="open" data-k="([^"]+)"([^>]*)>/g)];
    assert.deepEqual(openers.map(m => m[1]).sort(), ['about', 'codes', 'more', 'net:instagram', 'net:tiktok']);
    for (const m of openers) { assert.ok(m[2].startsWith(' aria-expanded="false" aria-label="'), m[1]); assert.ok(!m[2].includes('aria-haspopup'), m[1]); }
    /* the tile inside "More links" that opens its own panel is a disclosure too */
    assert.match(K.boxHTML(B, 'more', { l: 'en' }), /data-pb="open" data-k="in:\d+" aria-expanded="false" aria-label="Knife shop: opens 3 links">/);
    /* "See all" recipes is NOT part of this: it stays a full window and says so */
    assert.match(html, /data-pb="all"[^>]* aria-haspopup="dialog"/);
    /* the spoken labels never said "dialog", in no language: nothing to change there */
    for (const l of ['en', 'de', 'es']) assert.ok(!/dialog|Dialog|diálogo/.test(page(kit(), 8, PHONE, { l }).html.replace(/aria-haspopup="dialog"/g, '')), l);
    assert.ok(!/pb-dim|pb-boxw|pb-pre\b|transformOrigin/.test(code(core) + code(pp) + code(css)), 'what the pop-up needed is gone: the dim layer, the positioned wrapper, the scale-in');
    assert.ok(!/aria-modal/.test(code(core)) && !/e\.key === 'Tab'/.test(pp.replace(/function openPhoto\(st, b\) \{[\s\S]*?\n    \}/, '')), 'no modal box, no Tab trap (28 Dec 2026: only the big profile photo, a window of its own)');
});

/* ---- a small stand-in page: just enough DOM for the page's own open/close code ---- */
function fakeDom() {
    const parse = sel => sel.trim().split(/\s+/).map(c => c.match(/(\.[\w-]+|#[\w-]+|\[[\w-]+(?:="[^"]*")?\])/g) || []);
    const one = (el, parts) => parts.every(p => p[0] === '.' ? el.classList.contains(p.slice(1)) : p[0] === '#' ? el.id === p.slice(1) : (() => { const m = p.match(/^\[([\w-]+)(?:="([^"]*)")?\]$/); return m[2] == null ? el.hasAttribute(m[1]) : el.getAttribute(m[1]) === m[2]; })());
    const matches = (el, sel) => { const cs = parse(sel); if (!one(el, cs[cs.length - 1])) return false; let up = el.parentNode; for (let i = cs.length - 2; i >= 0; i--) { while (up && !one(up, cs[i])) up = up.parentNode; if (!up) return false; up = up.parentNode; } return true; };
    class El {
        constructor(cls) { this._c = new Set(String(cls || '').split(' ').filter(Boolean)); this._a = new Map(); this.children = []; this.parentNode = null; this.style = { setProperty(k, v) { this[k] = v; } }; this.offsetTop = 0; this.offsetHeight = 100; this.scrollHeight = 200; this.listeners = {}; this.id = ''; const c = this._c;
            this.classList = { contains: x => c.has(x), add: (...x) => x.forEach(y => c.add(y)), remove: (...x) => x.forEach(y => c.delete(y)), toggle: (x, on) => { if (on) c.add(x); else c.delete(x); } }; }
        get className() { return [...this._c].join(' '); } set className(v) { this._c.clear(); String(v).split(' ').filter(Boolean).forEach(x => this._c.add(x)); }
        setAttribute(k, v) { if (k === 'id') this.id = String(v); this._a.set(k, String(v)); } getAttribute(k) { return this._a.has(k) ? this._a.get(k) : null; } hasAttribute(k) { return this._a.has(k); } removeAttribute(k) { if (k === 'id') this.id = ''; this._a.delete(k); }
        get isConnected() { let e = this; while (e.parentNode) e = e.parentNode; return !!e.isRoot; }
        get nextElementSibling() { const s = this.parentNode ? this.parentNode.children : [], i = s.indexOf(this); return i >= 0 && s[i + 1] || null; }
        get firstElementChild() { return this.children[0] || null; }
        add(...kids) { for (const k of kids) { k.parentNode = this; this.children.push(k); } return this; }
        after(n) { const s = this.parentNode.children; n.remove(); n.parentNode = this.parentNode; s.splice(s.indexOf(this) + 1, 0, n); }
        remove() { if (!this.parentNode) return; const s = this.parentNode.children; s.splice(s.indexOf(this), 1); this.parentNode = null; }
        contains(n) { for (let e = n; e; e = e.parentNode) if (e === this) return true; return false; }
        closest(sel) { for (let e = this; e; e = e.parentNode) if (e instanceof El && matches(e, sel)) return e; return null; }
        querySelectorAll(sel) { const out = [], walk = e => { for (const c of e.children) { if (matches(c, sel)) out.push(c); walk(c); } }; walk(this); return out; }
        querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
        getBoundingClientRect() { return { top: 100, left: 0, width: 300, height: 100, bottom: 200, right: 300 }; }
        compareDocumentPosition() { return 0; }
        focus() { El.focused = this; }
        addEventListener(n, f) { this.listeners[n] = f; }
        /* the panel's wrapper gets its content as text: the stand-in builds the box and the tiles in it that open something */
        set innerHTML(h) { this.children = []; this.html = h; const inn = new El('pb-dropin'), box = new El('pb-box'), grid = new El('pb-bg3'); box.setAttribute('data-back-layer', ''); const x = new El('pb-x'); x.setAttribute('data-pb', 'close');
            for (const m of h.matchAll(/data-pb="open" data-k="([^"]+)"/g)) { const b = new El('pb-t pb-boxt'); b.setAttribute('data-pb', 'open'); b.setAttribute('data-k', m[1]); grid.add(b); }
            const plain = new El('pb-t pb-boxt'); grid.add(plain); this.add(inn.add(box.add(x, grid))); }
    }
    return El;
}
function world(o) {
    const El = fakeDom(), { B, html } = page(kit(), 8, PHONE, o), rootEl = new El('pp-page'); rootEl.isRoot = true;
    const tile = k => { const b = new El('pb-t'); b.setAttribute('data-pb', 'open'); b.setAttribute('data-k', k); b.setAttribute('aria-expanded', 'false'); return b; };
    const tray = new El('pb-tray'), head = new El('pb-c pb-head'), rec = new El('pb-rec'), high = new El('pb-t pb-high'), mid = new El('pb-row pb-r-mid'), soc = new El('pb-row pb-r-soc'), small = new El('pb-row pb-r-small pb-last');
    const T = { about: tile('about'), ig: tile('net:instagram'), tt: tile('net:tiktok'), more: tile('more'), codes: tile('codes') };
    T.about.className = 'pb-me'; head.add(T.about); soc.add(T.ig, T.tt, new El('pb-t')); small.add(new El('pb-t'), T.codes, T.more); mid.add(new El('pb-t'), new El('pb-t'), new El('pb-t'));
    tray.add(head, rec, high, mid, soc, small); tray.style.gridTemplateRows = B.template; rootEl.add(new El('pb').add(tray));
    assert.equal(B.rows.length, 6); assert.ok(html.includes('grid-template-rows:' + B.template));
    const hist = { stack: [null], i: 0, get state() { return this.stack[this.i]; }, pushState(s) { this.stack.length = this.i + 1; this.stack.push(s); this.i++; }, go(n) { this.i = Math.max(0, this.i + n); }, back() { this.go(-1); } };
    const timers = []; const st = { el: rootEl, visitor: !!(o && o.visitor), B, id: 0, box: '', boxIn: '', boxW: null, boxInW: null };
    const env = { D: { createElement: () => new El(''), getElementById: () => null, elementFromPoint: () => null, scrollingElement: { scrollTop: 0, scrollHeight: 844, clientHeight: 844 } }, W: { getComputedStyle: () => ({ rowGap: '6px', paddingTop: '5px', paddingBottom: '0px' }), history: hist, innerHeight: 844, innerWidth: 390, scrollBy() { }, addEventListener() { }, removeEventListener() { } },
        KC: () => K, lang: () => 'en', reduced: () => false, paint() { env.painted = (env.painted || 0) + 1; }, aboutHTML: () => K.boxWrap('About Lena', '', '<p>Low-carb dinners.</p>', { l: 'en' }, ' pb-about'),
        setTimeout: f => { timers.push(f); return timers.length; }, clearTimeout() { } };
    const src = between(pp, '    function dropBox(st) {', '    const boxed = ');
    const f = new Function('env', 'with (env) { ' + src + '\nreturn { openBox, closeBox, depthOf, retrack }; }')(env);
    const flush = () => { while (timers.length) timers.shift()(); };
    const drops = () => rootEl.querySelectorAll('.pb-drop'), expanded = () => rootEl.querySelectorAll('[aria-expanded="true"]').map(b => b.getAttribute('data-k'));
    return { El, st, f, T, tray, rows: { head, rec, high, mid, soc, small }, hist, flush, drops, expanded, B, env };
}

test('a tap opens the panel under the row of its tile, inside the tray; the tile says it is open and controls it', () => {
    const w = world(), { st, f, T, tray, rows, B } = w, before = tray.style.gridTemplateRows;
    assert.equal(f.openBox(st, 'net:instagram', T.ig), true);
    const kids = tray.children, at = kids.indexOf(rows.soc);
    assert.ok(kids[at + 1].classList.contains('pb-drop') && kids[at + 1].classList.contains('is-open'), 'the panel is the next row of the tray, after the row of the tile');
    assert.equal(kids[at + 1], st.boxW); assert.equal(kids.length, 7); assert.equal(kids[at + 2], rows.small, 'the rows below come after it');
    assert.ok(rows.soc.classList.contains('pb-openrow'), 'the row above gives its gap to the panel');
    assert.equal(T.ig.getAttribute('aria-expanded'), 'true'); const id = T.ig.getAttribute('aria-controls'); assert.ok(id && id === st.boxW.querySelector('.pb-box').id, 'aria-controls names the panel');
    assert.ok(T.ig.classList.contains('pb-open')); assert.equal(w.El.focused, T.ig, 'the focus stays on the tile');
    assert.ok(st.boxW.querySelector('.pb-box').hasAttribute('data-back-layer'), 'the app\'s Back counts it as one layer');
    assert.ok(st.boxW.html.includes('role="group" aria-label="Instagram"'));
    /* the tray's rows: the same rows, the row above shorter by the gap, one "auto" row for the panel */
    const was = before.split(' '), now = tray.style.gridTemplateRows.split(' ');
    assert.equal(now.length, 7); assert.equal(now[at + 1], 'auto'); assert.equal(now[at], (parseFloat(was[at]) - 6) + 'px');
    assert.deepEqual(now.filter((x, i) => i !== at && i !== at + 1), was.filter((x, i) => i !== at), 'no other row changes its height');
    /* About opens under the header */
    f.openBox(st, 'about', T.about); assert.equal(tray.children[1], st.boxW); assert.ok(rows.head.classList.contains('pb-open'), 'the header is marked open'); assert.equal(T.about.getAttribute('aria-expanded'), 'true');
    assert.ok(B.rows.length === 6);
});

test('one panel at a time: another tile closes the first; the same tile closes its own; closed, the tray is exactly what it was', () => {
    const w = world(), { st, f, T, tray, rows } = w, before = tray.style.gridTemplateRows;
    f.openBox(st, 'net:instagram', T.ig); f.openBox(st, 'about', T.about); w.flush();
    assert.deepEqual(w.expanded(), ['about']); assert.equal(w.drops().length, 1); assert.equal(st.box, 'about');
    assert.equal(T.ig.getAttribute('aria-expanded'), 'false'); assert.equal(T.ig.getAttribute('aria-controls'), null); assert.ok(!T.ig.classList.contains('pb-open') && !rows.soc.classList.contains('pb-openrow'));
    /* a tile of the same row: the panel changes in place, still one */
    f.openBox(st, 'net:instagram', T.ig); w.flush(); const first = st.boxW; f.openBox(st, 'net:tiktok', T.tt); w.flush();
    assert.deepEqual(w.expanded(), ['net:tiktok']); assert.equal(w.drops().length, 1); assert.notEqual(st.boxW, first); assert.ok(st.boxW.classList.contains('pb-swap'), 'only its content fades');
    assert.equal(tray.children[tray.children.indexOf(rows.soc) + 1], st.boxW);
    /* the same tile again closes it, the focus is on the tile, and the rows are the fixed rows again */
    f.openBox(st, 'net:tiktok', T.tt); assert.equal(st.box, ''); assert.equal(st.boxW, null); assert.deepEqual(w.expanded(), []); assert.equal(w.El.focused, T.tt);
    w.flush(); assert.equal(w.drops().length, 0); assert.equal(tray.style.gridTemplateRows, before); assert.equal(tray.children.length, 6);
    assert.ok(Object.values(rows).every(r => !r.classList.contains('pb-openrow')));
    /* closing with nothing open does nothing */
    assert.equal(f.closeBox(st), false);
});

test('a panel inside "More links": it opens inside that panel, and Back goes exactly one step each time', () => {
    const w = world({ }), { st, f, T } = w; st.visitor = true;
    f.openBox(st, 'more', T.more); assert.deepEqual(w.hist.state, { pbBox: 1 }, 'the visitor page: one history entry for the panel');
    const inner = st.boxW.querySelector('[data-pb="open"]'), key = inner.getAttribute('data-k'); assert.match(key, /^in:\d+$/);
    f.openBox(st, key, inner);
    assert.equal(f.depthOf(st), 2); assert.ok(st.boxW.contains(st.boxInW), 'the second panel is INSIDE the first'); assert.ok(st.boxInW.classList.contains('pb-drop2'));
    assert.equal(st.boxInW.parentNode, inner.parentNode, 'it is a row of the tiles\' own grid, under the row of its tile');
    assert.deepEqual(w.expanded().sort(), [key, 'more'].sort()); assert.deepEqual(w.hist.state, { pbBox: 2 }, 'a second entry for the second level');
    assert.ok(st.boxInW.html.includes('aria-label="Knife shop"'));
    /* one step back: only the inner one closes, the focus is on its tile */
    f.closeBox(st); w.flush();
    assert.equal(f.depthOf(st), 1); assert.equal(st.box, 'more'); assert.equal(st.boxIn, ''); assert.deepEqual(w.expanded(), ['more']); assert.equal(w.El.focused, inner); assert.deepEqual(w.hist.state, { pbBox: 1 });
    /* the next step closes "More links" */
    f.closeBox(st); w.flush(); assert.equal(f.depthOf(st), 0); assert.equal(w.El.focused, T.more); assert.equal(w.hist.state, null); assert.equal(w.drops().length, 0);
    /* the phone's own Back (the history moved already): the page follows, the history is not moved twice */
    f.openBox(st, 'more', T.more); const again = st.boxW.querySelector('[data-pb="open"]'); f.openBox(st, key, again); w.hist.back();
    f.closeBox(st, { popped: true, to: 1 }); assert.equal(f.depthOf(st), 1); assert.deepEqual(w.hist.state, { pbBox: 1 });
    /* both open, then another tile of the page: both close, one panel is open, the history holds ONE entry */
    f.openBox(st, key, st.boxW.querySelector('[data-pb="open"]')); assert.deepEqual(w.hist.state, { pbBox: 2 });
    f.openBox(st, 'about', T.about); w.flush(); assert.deepEqual(w.expanded(), ['about']); assert.equal(f.depthOf(st), 1); assert.deepEqual(w.hist.state, { pbBox: 1 }); assert.equal(w.drops().length, 1);
    /* the "More links" tile again while the inner one is open closes both */
    f.closeBox(st); w.flush(); f.openBox(st, 'more', T.more); f.openBox(st, key, st.boxW.querySelector('[data-pb="open"]')); f.openBox(st, 'more', T.more); w.flush();
    assert.equal(f.depthOf(st), 0); assert.equal(w.hist.state, null); assert.equal(w.drops().length, 0);
    /* in the app there is no history entry at all: the round Back and Escape reach closeBox */
    const a = world(); a.f.openBox(a.st, 'more', a.T.more); assert.equal(a.hist.state, null); assert.equal(a.hist.stack.length, 1);
    /* the wiring: Escape, the round Back, the panel's own Close, the phone's Back */
    assert.match(pp, /if \(st\) \{ e\.preventDefault\(\); e\.stopImmediatePropagation\(\); closeBox\(st\); return; \}/);
    assert.match(pp, /e\.target\.closest\('#lwBX'\)\)\) return; const st = boxed\(\); if \(st\) \{ e\.preventDefault\(\); e\.stopImmediatePropagation\(\); closeBox\(st\); \}/);
    assert.match(pp, /else if \(a === 'close'\) closeBox\(st, \{ to: st\.boxInW && st\.boxInW\.contains\(b\) \? 1 : 0 \}\);/, 'a panel\'s own Close closes that panel');
    assert.match(pp, /if \(!s\.pbAll && depthOf\(st\) > d\) closeBox\(st, \{ popped: true, to: d \}\);/);
    assert.match(pp, /if \(hs && \(hs\.pbBox \|\| hs\.pbAll\)\) W\.history\.replaceState\(null, ''\);/, 'a reloaded page starts closed');
});

test('a redraw keeps what is open, quietly; a turned screen waits until the panel is closed', () => {
    const paint = between(pp, '    function paint(st) {', '    /* ---- the opened box');
    assert.match(paint, /box = alive\(st\) \? st\.box : '', boxIn = box \? st\.boxIn : ''/); assert.match(paint, /openBox\(st, box, null, 1\)/); assert.match(paint, /openBox\(st, boxIn, null, 2\)/);
    const w = world(), { st, f, T } = w; f.openBox(st, 'codes', T.codes); const hist = w.hist.stack.length;
    st.boxW.remove(); st.boxW = null; st.box = '';
    assert.equal(f.openBox(st, 'codes', null, 1), true); assert.ok(st.boxW.classList.contains('is-open')); assert.equal(w.hist.stack.length, hist, 'no new history entry'); assert.equal(T.codes.getAttribute('aria-expanded'), 'true');
    /* a key that no longer has a tile opens nothing */
    const z = world(); assert.equal(z.f.openBox(z.st, 'net:youtube', null, 1), false); assert.equal(z.st.box, '');
    assert.match(pp, /if \(!alive\(s\) \|\| turned\) \{ s\.late = 0; paint\(s\); \} else s\.late = 1;/);
});

test('the phone is what it was; a tablet upright gets one larger column; a wide and low screen two panes', () => {
    for (const [w, h] of [[320, 568], [390, 844], [393, 852], [430, 932], [844, 390], [699, 1000], [800, 600]]) { const B = K.bento(kit(), 8, { w, h }, O); assert.equal(B.mode, '', w + 'x' + h); assert.equal(B.lift, 0); assert.ok(B.w <= K.SIZE.maxW); assert.ok(!/pb-lg|pb-two|pb-pane|padding-top/.test(K.bentoHTML(B, person(8), O)), w + 'x' + h); }
    for (const [w, h] of [[390, 844], [393, 852]]) { const B = K.bento(kit(), 8, { w, h }, O); assert.equal(B.fits, true); assert.equal(B.scroll, false); assert.ok(B.total <= h); }
    for (const [w, h] of [[820, 1180], [768, 1024], [744, 1133], [1024, 1366]]) {
        const B = K.bento(kit(), 8, { w, h }, O), html = K.bentoHTML(B, person(8), O), tag = w + 'x' + h;
        assert.equal(B.mode, 'lg', tag); assert.ok(B.w >= 600 && B.w <= 680, tag + ' ' + B.w); assert.equal(B.gap, 8); assert.equal(B.fits, true, tag); assert.ok(B.total <= h, tag);
        assert.match(html, /^<div class="pb pb-lg[^"]*" style="padding-left:24px;padding-right:24px;max-width:\d+px;padding-top:\d+px">/, tag); assert.ok(!html.includes('pb-pane'));
        /* in the middle of the screen, never above its top margin */
        const above = K.SIZE.top + B.lift, below = h - above - B.h - 44; assert.ok(above >= 24 && Math.abs(above - below) <= 26, tag + ' ' + above + '/' + below);
        const ph = K.bento(kit(), 8, PHONE, O), by = r => Object.fromEntries(r.rows.map(x => [x.k, x.h])); for (const k of Object.keys(by(B))) assert.ok(by(B)[k] >= by(ph)[k], tag + ': the ' + k + ' row is not smaller than on a phone');
    }
    for (const [w, h] of [[1180, 820], [1280, 720], [1440, 900], [1920, 1080], [1024, 768]]) {
        const B = K.bento(kit(), 8, { w, h }, O), html = K.bentoHTML(B, person(8), O), tag = w + 'x' + h;
        assert.equal(B.mode, 'two', tag); assert.ok(B.w >= 900 && B.w <= 1100, tag + ' ' + B.w); assert.ok(B.w <= w - 48); assert.equal(B.scroll, false); assert.ok(B.total <= h, tag);
        assert.deepEqual(B.rows.filter(r => r.p === 'l').map(r => r.k), ['head', 'rec'], 'left: the person'); assert.deepEqual(B.rows.filter(r => r.p === 'r').map(r => r.k), ['high', 'mid', 'soc', 'small'], 'right: the links');
        const sum = p => B.rows.filter(r => r.p === p).reduce((a, r) => a + r.h, 0) + B.gap * (B.rows.filter(r => r.p === p).length - 1); assert.equal(sum('l'), sum('r'), tag + ': both panes end on the same line');
        assert.match(html, /^<div class="pb pb-lg pb-two[^"]*" style="[^"]*padding-top:\d+px"><div class="pb-tray" style="--pb-high:\d+px"><div class="pb-pane pb-pl" style="grid-template-rows:[\dpx ]+"><div class="pb-c pb-head">/, tag);
        assert.match(html, /<\/div><div class="pb-pane pb-pr" style="grid-template-rows:[\dpx ]+">/, tag);
        assert.ok(html.search(/class="[^"]*\bpb-rec\b/) > 0 && html.search(/class="[^"]*\bpb-rec\b/) < html.indexOf('pb-pane pb-pr') && html.search(/class="pb-t pb-high\b/) > html.indexOf('pb-pane pb-pr'), 'the recipes are in the person pane, the links in the other');
        const withFoot = K.bentoHTML(B, person(8), Object.assign({ footHTML: '<p class="pb-foot">Impressum</p>' }, O)); assert.ok(withFoot.endsWith('</div></div></div><p class="pb-foot">Impressum</p></div>'), 'the footer line stays under the box, outside both panes');
        const above = K.SIZE.top + B.lift, below = h - above - B.h - 44; assert.ok(above >= 24 && Math.abs(above - below) <= 26, tag + ' centred ' + above + '/' + below);
    }
    /* two links and no recipes, and no links at all */
    const two = { v: 1, bio: 'Low-carb dinners.', links: [{ t: 'Lena\'s Kitchen', u: 'https://lena-kocht.example/' }, { t: 'Newsletter', u: 'https://lena-kocht.example/newsletter', k: 'news' }] };
    const B2 = K.bento(two, 0, { w: 1440, h: 900 }, O); assert.equal(B2.mode, 'two'); assert.ok(B2.h >= 360 && B2.h < 500, 'a low, wide box, not a stretched one'); assert.deepEqual(B2.rows.filter(r => r.p === 'l').map(r => r.k), ['head']);
    assert.equal(K.bento({ v: 1 }, 8, { w: 1440, h: 900 }, O).mode, 'lg', 'nothing for a second pane: one column');
    /* twenty-four links: the tray holds seven tiles and "+N more"; the rest opens in the page, which then scrolls */
    const many = kit(); for (let i = 0; i < 12; i++) many.links.push({ t: 'Link ' + i, u: 'https://more' + (10 + i) + '.example/' });
    for (const box of [{ w: 820, h: 1180 }, { w: 1440, h: 900 }]) { const B = K.bento(many, 8, box, O); assert.ok(B.slots.more.length >= 12); assert.equal(B.scroll, false); assert.ok(B.total <= box.h); }
    /* in the app a round Back sits in the corner: a box that would start beside it starts below it */
    const app = K.bento(kit(), 8, { w: 744, h: 1133, top: 8 }, Object.assign({ corner: 62 }, O)), web = K.bento(kit(), 8, { w: 744, h: 1133, top: 8 }, O);
    assert.ok(8 + app.lift >= 62 && 8 + web.lift < 62); assert.equal(K.bento(kit(), 8, { w: 820, h: 1180, top: 8 }, Object.assign({ corner: 62 }, O)).lift, K.bento(kit(), 8, { w: 820, h: 1180, top: 8 }, O).lift, 'with room beside the Back nothing changes');
    assert.match(pp, /corner: st\.ov \? 62 : 0,/);
    /* the editor's preview and my Links tab never take a big-screen layout: they are a part of another screen */
    assert.equal(K.bento(kit(), 8, { w: 900, h: 1200 }, Object.assign({ natural: true }, O)).mode, ''); assert.equal(K.bento(kit(), 0, { w: 900, h: 1200 }, Object.assign({ only: 'links' }, O)).mode, '');
    for (const bad of [null, {}, { w: 'x', h: NaN }, { w: -5, h: -5 }, { w: 1e9, h: 1e9 }, { w: 1e9, h: 600 }]) { const B = K.bento(kit(), 8, bad, O); assert.ok(B.rows.every(r => Number.isFinite(r.h) && r.h >= 44) && Number.isFinite(B.lift) && B.lift >= 0, JSON.stringify(bad)); }
});

test('the styles: it grows downwards by a grid row, nothing is fixed or dimmed, reduced motion only fades', () => {
    const c = code(css);
    assert.match(c, /\.pb-drop \{ display: grid; grid-template-columns: minmax\(0, 1fr\); grid-template-rows: 0fr; min-width: 0; opacity: 0; pointer-events: none;\s+transition: grid-template-rows \.2s cubic-bezier\(\.22,1,\.36,1\), opacity \.16s ease; \}/);
    assert.match(c, /\.pb-drop\.is-open \{ grid-template-rows: 1fr; opacity: 1; pointer-events: auto; transition-duration: \.28s, \.18s; \}/, 'opening .28 s, closing .2 s; turned round half-way it goes on from where it is');
    assert.match(c, /\.pb-dropin \{ min-width: 0; min-height: 0; overflow: hidden; \}/, 'folded it takes no room at all (no padding of its own)');
    assert.match(c, /\.pb-openrow \{ margin-bottom: calc\(-1 \* var\(--pb-gap\)\); \}/); assert.match(c, /\.pb-box \{ position: relative; margin-top: calc\(var\(--pb-gap\) \+ 4px\);/);
    assert.match(c, /\.pb-drop2 \{ grid-column: 1 \/ -1; \}/, 'a panel inside a panel takes the whole width of the tiles\' grid');
    const box = c.match(/\.pb-box \{[^}]*\}/)[0]; assert.ok(!/position: (fixed|absolute)|transform|z-index/.test(box), 'the box is in the flow');
    assert.match(c, /\.pb-box::before \{[^}]*left: calc\(var\(--pb-tie, 50%\) - 7px\);/, 'the tie between tile and panel');
    assert.match(c, /\.pb-open, \.pb-tray \.pb-open \{ border-color: rgba\(94,230,208,\.65\);/, 'the open tile carries the panel\'s edge');
    assert.match(c, /\.pp-page \{ overflow-anchor: none; \}/);
    /* reduced motion: the last block of the file. No growth (the height is there at once), a short fade */
    const rm = css.slice(css.lastIndexOf('@media (prefers-reduced-motion: reduce)'));
    assert.match(rm, /\.pb-drop \{ transition: opacity \.12s linear !important; \}/); assert.match(rm, /\.pb-swap \.pb-box > \* \{ animation: none !important; \}/);
    assert.match(pp, /setTimeout\(done, reduced\(\) \? 160 : 340\)/); assert.match(pp, /behavior: reduced\(\) \? 'auto' : 'smooth'/);
    /* the close control is a rounded square of 48 px, never a circle */
    const x = c.match(/\.pb-x \{[^}]*\}/)[0]; assert.match(x, /width: 48px; height: 48px;/); assert.ok(!/border-radius: (50%|999px)/.test(x));
});

test('the styles for a big screen: a larger box with light around it, two panes, hover and focus states', () => {
    const c = code(css);
    assert.match(c, /\.pb-lg \.pb-tray \{[^}]*border-radius: 34px;[^}]*box-shadow: [^;}]*rgba\(94,234,212,\.\d+\)/, 'the box has a soft teal light around it, not a black field');
    assert.match(c, /\.pb-two \.pb-tray \{ grid-template-columns: minmax\(0, 42fr\) minmax\(0, 58fr\); grid-template-rows: none; align-items: start; \}/);
    assert.match(c, /\.pb-pane \{ display: grid; grid-template-columns: minmax\(0, 1fr\); gap: var\(--pb-gap\); min-width: 0; \}/);
    assert.match(c, /\.pb-two \.pb-pl \{ position: sticky; top: 16px; \}/, 'the person stays in view while a long panel scrolls');
    assert.match(c, /\.pb-lg \.pb-n b \{ font-size: 26px;/); assert.match(c, /\.pb-two \.pb-bio \{[^}]*-webkit-line-clamp: 3;[^}]*white-space: normal;/, 'with room, the sentence is not cut after one line');
    for (const m of c.matchAll(/\.pb-lg[^{]*\{[^}]*font-size: ([\d.]+)px/g)) assert.ok(+m[1] >= 12.5, 'no text gets smaller on a big screen: ' + m[0].slice(0, 60));
    assert.match(c, /@media \(hover: hover\) and \(pointer: fine\) \{\s+a\.pb-t:hover, button\.pb-t:hover,/);
    assert.match(c, /\.pb-t:focus-visible, \.pb-me:focus-visible, [^{]*\{ outline: 3px solid var\(--pb-teal\); outline-offset: -3px; \}/);
    /* the in-app page: the same widths (the page system's 520 px column is lifted for this page), room for the scrollbar */
    assert.match(css, /\.r2-ov\.r2-page\.pb-ov \.r2-sh > \.r2-shb \{ max-width: none !important; \}/); assert.match(css, /\.r2-ov\.r2-page\.pb-ov \.r2-sh\.r2-sh \{ scrollbar-gutter: stable both-edges; \}/);
    assert.match(visitor, /html \{ scrollbar-gutter: stable both-edges;[^}]*background: var\(--ld-space, none\), radial-gradient\(/, 'the visitor page: the sky is the root\'s ground, the box does not step sideways when the page gets longer');
    /* the solver is the only place that knows the sizes */
    assert.deepEqual([K.SIZE.lg.minW, K.SIZE.lg.maxW, K.SIZE.two.minW, K.SIZE.two.maxW], [700, 640, 900, 1080]);
});
