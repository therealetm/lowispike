'use strict';
/* What the cover shows while the app opens.
   28 Oct 2026: Home's own bubbles, kept in lowi.launch.look, and a launch sound.
   REWRITTEN 30 Dec 2026 (owner: "it takes too long for the app to open, and then it flashes, it opens, but then it flashes black ...
   remove that weird animation transition from the app completely, anywhere ... you click and it's opened, you close and open"): the
   bubbles, what was kept for them and the sound are gone. The cover shows the chat as it was last seen on this phone (launch-shot.js
   writes it down as plain boxes, #lwShellJs draws it in a shadow root), and the living chat takes its place on the same spots. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const boot = html.match(/<script id="lwBootJs">([\s\S]*?)<\/script>/)[1];
const shellJs = html.match(/<script id="lwShellJs">([\s\S]*?)<\/script>/)[1];
const shot = fs.readFileSync(path.join(root, 'launch-shot.js'), 'utf8');
const ME = 'a0000000-0000-4000-8000-000000000001', OTHER = 'a0000000-0000-4000-8000-000000000002';

/* the reader: #lwShellJs with a cover, a screen and what is kept on the phone */
function read(kept, o) {
    o = Object.assign({ uid: ME, w: 390, h: 844, tab: 'foryou' }, o);
    const m = new Map(); if (kept != null) m.set('lowi.launch.shot', typeof kept === 'string' ? kept : JSON.stringify(kept));
    if (o.uid) m.set('lowi.auth', JSON.stringify({ user: { id: o.uid } }));
    const classes = new Set(['lw-boot']), H = { style: { setProperty() {} }, classList: { add: c => classes.add(c), contains: c => classes.has(c) }, get className() { return [...classes].join(' '); } };
    const L = { shadow: null, attachShadow(q) { assert.equal(q.mode, 'open'); return (this.shadow = { innerHTML: '' }); }, appendChild() {}, offsetWidth: o.w };
    const D = { documentElement: H, getElementById: id => (id === 'lwLaunch' ? L : null), querySelector: () => null, addEventListener() {}, createElement: () => ({}) };
    const W = { document: D, innerWidth: o.w, innerHeight: o.h, localStorage: { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, v), removeItem: k => m.delete(k) }, performance: { now: () => 1 }, addEventListener() {}, setInterval() {}, setTimeout() {}, MutationObserver: function () { this.observe = () => {}; }, LowiLaunch: { tab: o.tab, known: true }, JSON, Math };
    W.window = W; vm.runInNewContext(shellJs, W);
    return { html: L.shadow && L.shadow.innerHTML, on: classes.has('lw-shot'), kept: m.has('lowi.launch.shot') };
}
const good = (x) => Object.assign({ v: 1, u: ME, w: 390, h: 844, l: 'en', html: '<div style="position:absolute"><b style="left:1px">Hello</b></div>' }, x);

test('the last chat is on the cover from the first frame, in a shadow root no style sheet of the app can reach', () => {
    const r = read(good());
    assert.ok(r.on, 'marked, so the gate knows a picture is up');
    assert.match(r.html, /<b style="left:1px">Hello<\/b>/);
    assert.match(r.html, /^<style>\*\{box-sizing:border-box\}i,b,img\{position:absolute;/, 'its few styles travel with it');
    assert.match(r.html, /<slot><\/slot>$/, 'the small svg that makes WebKit draw stays');
});

test('first open ever, or the app opens on the companion: no chat picture, the plain cover', () => {
    assert.equal(read(null).html, null);
    assert.equal(read(good(), { tab: 'home' }).html, null);
});

test('only for the person signed in: somebody else\'s picture, or a signed-out phone, shows nothing and the picture goes', () => {
    for (const r of [read(good(), { uid: OTHER }), read(good(), { uid: '' }), read(good({ v: 2 })), read(good({ html: '' }))]) { assert.equal(r.html, null); assert.equal(r.on, false); assert.equal(r.kept, false); }
});

test('only for this size of screen: a turned iPad or another window gets the plain cover, never a stretched picture', () => {
    for (const s of [{ w: 844, h: 390 }, { w: 390, h: 760 }]) { const r = read(good(), s); assert.equal(r.html, null); assert.equal(r.kept, true, 'kept: the screen may turn back'); }
    assert.ok(read(good(), { w: 391, h: 843 }).on, 'one pixel is rounding');
});

test('only drawing comes back: no script, no frame, no handler, no javascript address', () => {
    for (const bad of ['<script>1</script>', '<iframe src=x>', '<img src=x onerror=1>', '<svg onload ="1"></svg>', '<b style="background:url(javascript:1)">x</b>']) {
        const r = read(good({ html: '<div>' + bad + '</div>' })); assert.equal(r.html, null, bad); assert.equal(r.on, false);
    }
    assert.equal(read('{').html, null, 'broken data: the plain cover');
});

/* the writer: launch-shot.js on a small fake page */
function page(o) {
    o = Object.assign({ cls: ['rd-com'], text: 'Good evening', scrollTop: 100, value: '', over: false, pending: false, seg: 'true', ready: true }, o);
    const base = { display: 'block', visibility: 'visible', opacity: '1', position: 'relative', zIndex: 'auto', overflowX: 'visible', overflowY: 'visible', backgroundClip: 'border-box', backgroundColor: 'rgba(0, 0, 0, 0)', backgroundImage: 'none', backgroundSize: 'auto', backgroundPosition: '0% 0%', backgroundRepeat: 'repeat', backgroundOrigin: 'padding-box', boxShadow: 'none', filter: 'none', mixBlendMode: 'normal', clipPath: 'none', transform: 'none', isolation: 'auto', willChange: 'auto', contain: 'none', containerType: 'normal', borderTopLeftRadius: '0px', borderTopRightRadius: '0px', borderBottomRightRadius: '0px', borderBottomLeftRadius: '0px', fontStyle: 'normal', fontWeight: '400', fontSize: '15px', fontFamily: 'system-ui', letterSpacing: 'normal', textShadow: 'none', textTransform: 'none', textDecorationLine: 'none', color: 'rgb(255, 255, 255)', textOverflow: 'clip', content: 'none', getPropertyValue: () => '' };
    const css = new Map(), rect = (l, t, w, h) => ({ left: l, top: t, right: l + w, bottom: t + h, width: w, height: h });
    const el = (tag, r, st, kids) => { const e = { nodeType: 1, tagName: tag, childNodes: kids || [], children: (kids || []).filter(k => k.nodeType === 1), scrollWidth: 0, clientWidth: 0, matches: s => !!e.pet && s.includes('.cc-pet'), getBoundingClientRect: () => r, closest: s => (s === '#tab-foryou' && !o.over ? e : null), contains: () => true, r }; css.set(e, Object.assign({}, base, st)); return e; };
    const txt = (s, r) => ({ nodeType: 3, nodeValue: s, r });
    const pet = el('DIV', rect(5, 5, 50, 50), { backgroundColor: 'rgb(9, 9, 9)' }); pet.pet = 1;
    const bubbles = Array.from({ length: 14 }, (_, k) => el('DIV', rect(10, 100 + k * 40, 200, 30), { backgroundColor: 'rgb(20, 20, 20)', borderTopLeftRadius: '12px' }, [txt(k ? 'line ' + k : o.text, rect(20, 105 + k * 40, 90, 18))]));
    const hidden = el('DIV', rect(0, 0, 100, 100), { display: 'none', backgroundColor: 'rgb(1, 2, 3)' }, [txt('not to be seen', rect(0, 0, 90, 18))]);
    const off = el('DIV', rect(1200, 0, 100, 100), { backgroundColor: 'rgb(4, 5, 6)' }, [txt('far away', rect(1200, 0, 90, 18))]);
    const list = { querySelector: s => (s === '.cm-msg' ? {} : s === '.is-pending' && o.pending ? {} : null), querySelectorAll: () => [{ id: 'm1' }], clientHeight: 700, scrollHeight: 800, scrollTop: o.scrollTop };
    const inp = { value: o.value }, classes = new Set(o.cls), store = new Map([['lowi.auth', JSON.stringify({ user: { id: ME } })]]);
    const body = el('BODY', rect(0, 0, 390, 844), {}, [pet, hidden, off, ...bubbles]);
    const H = { classList: { contains: c => classes.has(c) }, lang: 'en', getAttribute: () => '' }; css.set(H, base);
    const D = { documentElement: H, body, hidden: false, visibilityState: 'visible', activeElement: null, addEventListener() {}, getElementById: id => (id === 'cmList' ? list : id === 'cmInput' ? inp : null),
        querySelector: s => (s.includes('rm-tab') ? { getAttribute: () => o.seg } : null), elementFromPoint: () => body, createRange: () => ({ selectNodeContents(n) { this.n = n; }, getClientRects() { return [this.n.r]; } }) };
    const W = { document: D, innerWidth: 390, innerHeight: 844, getComputedStyle: (e, p) => (p ? base : css.get(e) || base), localStorage: { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, v), removeItem: k => store.delete(k) }, addEventListener() {}, setTimeout() {}, clearTimeout() {}, setInterval() {}, LowiBoot: { done: () => o.ready }, JSON, Math, Object, String, Set, Date, RegExp, parseFloat };
    W.window = W; vm.runInNewContext(shot, W);
    return { W, store, kept: () => JSON.parse(store.get('lowi.launch.shot') || 'null') };
}

test('what is kept: boxes, lines of text and places; no names, no classes, no buttons; and every word is escaped', () => {
    const p = page({ text: '<img src=x onerror=1> & "you"' });
    assert.equal(p.W.LowiShot.save(), 'saved');
    const k = p.kept();
    assert.deepEqual([k.v, k.u, k.w, k.h, k.l], [1, ME, 390, 844, 'en']);
    assert.ok(k.html.includes('&lt;img src=x onerror=1&gt; &amp; &quot;you&quot;'), 'written as words, never as markup');
    assert.doesNotMatch(k.html, /<(?!\/?(?:div|i|b|img|svg|path)\b)/, 'plain boxes only');
    assert.doesNotMatch(k.html, /\s(?:id|class|data-\w+|aria-\w+|role|href)=/, 'nothing in the app can find it or act on it');
    assert.match(k.html, /background-color:rgb\(20, 20, 20\)/); assert.match(k.html, /border-radius:12px 0px 0px 0px/);
    /* and such a message does not make the reader refuse the picture of an ordinary chat for ever: it is drawn again after the next message */
    assert.equal(p.W.LowiShot.save(), 'same', 'nothing new: nothing is written again');
});

test('what does not belong on the picture is left out: hidden parts, parts off the screen, and the little companions (they swim on)', () => {
    const p = page(); p.W.LowiShot.save(); const h = p.kept().html;
    assert.doesNotMatch(h, /not to be seen|far away|rgb\(9, 9, 9\)|rgb\(1, 2, 3\)|rgb\(4, 5, 6\)/);
});

test('it is taken only while the chat lies there as the app opens it: newest message, nothing open, nothing typed, nothing still sending', () => {
    assert.equal(page().W.LowiShot.asOpens(), true);
    for (const [why, o] of [['scrolled up', { scrollTop: 40 }], ['a word is typed', { value: 'half a mess' }], ['a page lies over it', { over: true }], ['still sending', { pending: true }], ['another page of the tab', { seg: 'false' }], ['the Studio', { cls: ['rd-com', 'rd-studon'] }], ['the keyboard is up', { cls: ['rd-com', 'rd-typing'] }], ['the companion\'s tab', { cls: ['rd-p1'] }], ['still opening', { ready: false }]]) {
        const p = page(o); assert.equal(p.W.LowiShot.asOpens(), false, why); assert.equal(p.W.LowiShot.save(), ''); assert.equal(p.kept(), null, why + ': the last good picture is not touched');
    }
});

test('the launch sound and the kept bubbles are gone from the gate; the picture of the chat never holds more than a small page', () => {
    assert.doesNotMatch(boot, /AudioContext|chime|launchSound|lookSave|lowi\.launch\.look/);
    assert.doesNotMatch(html, /LWL_DEF|lowi\.launchSound/);
    assert.match(shot, /MAX = 260000/); assert.match(shot, /o\.html\.length > MAX\) return ''/);
    const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8'); assert.match(sw, /launch-shot\.js/, 'offline too');
});

test('with the picture up, the living chat has its messages before it takes over (at most 2.5 s): never an empty room in between', () => {
    assert.match(boot, /H\.classList\.contains\("lw-shot"\) && Date\.now\(\) - q < 2500 && !document\.querySelector\("#cmList \.cm-msg"\)/);
});
