'use strict';
// Oct 28 2026, Emmanuel on his iPhone (home-screen app): "black first, then it blinks white, then the loading thing for like a second
// ... when you open the app, only the animation, a bit more impressive, more fitting to our whole app design."
// The white blink: the boot gate hid the body with opacity 0, and WebKit shows nothing of a page whose body is hidden until the page
// has loaded (LocalFrameView::qualifiesAsVisuallyNonEmpty), so the empty white web view showed after the startup picture.
// Since then the body opens early, its first element is the cover #lwLaunch, the body stays visible and only the app under the cover
// is held back. ALL OF THAT STAYS TRUE.
// REWRITTEN 30 Dec 2026 (owner: "it takes too long for the app to open, and then it flashes ... remove that weird animation transition
// from the app completely, anywhere"): the scene on the cover (bubbles, then falling stars) and its fade are gone. The cover carries the
// screen the app opens on, from the first frame (tests/launch-look.test.cjs), and goes in one cut.
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const bootJs = (html.match(/<script id="lwBootJs">([\s\S]*?)<\/script>/) || [])[1] || '';
const bootCss = (html.match(/<style id="lwBootCss">([\s\S]*?)<\/style>/) || [])[1] || '';
const shellCss = (html.match(/<style id="lwShellCss"[^>]*>([\s\S]*?)<\/style>/) || [])[1] || '';
const scene = (html.match(/<div id="lwLaunch"[\s\S]*?<\/div>(?=<script id="lwShellJs">)/) || [])[0] || '';
const noComments = s => s.replace(/\/\*[\s\S]*?\*\//g, '');

test('the body opens with the cover as its very first element, and it is built at once', () => {
    assert.ok(scene.length > 60 && scene.length < 600, 'a small cover, nothing else to read before the first frame');
    const body = html.search(/<body[\s>]/), first = html.indexOf('<', html.indexOf('>', body) + 1);
    assert.strictEqual(html.slice(first, first + 18), '<div id="lwLaunch"', 'the first thing in the body is the cover');
    assert.strictEqual(html.split('id="lwLaunch"').length, 2, 'exactly one cover');
    assert.ok(html.indexOf('</head>') < first && html.indexOf('</head>') < html.indexOf('<div id="app"'));
    assert.match(html.slice(first, first + scene.length + 20000), /<\/div><script id="lwShellJs">(?:(?!<\/script>)[\s\S])*document\.getElementById\("lwLaunch"\)\.offsetWidth\s*<\/script>/, 'filled in and laid out right away');
    assert.ok(html.indexOf('id="lwLaunch"') < html.indexOf('<link rel="stylesheet"', body), 'before the app stylesheets, so they never hold up its first frame');
});

test('WebKit counts the cover as content from the first frame: opaque, and a fixed-size inline SVG with nothing to load', () => {
    assert.match(scene, /<svg class="lwl-gl" width="48" height="48"/);
    assert.doesNotMatch(scene, /<img|url\(|src=/, 'nothing on the plain cover waits for the network');
    assert.doesNotMatch(noComments(bootCss).match(/#lwLaunch\{[^}]*\}/)[0], /url\(/);
    assert.match(bootCss, /#lwLaunch\{position:fixed;top:0;right:0;bottom:0;left:0;z-index:2147483647;/);
    assert.match(bootCss, /contain:strict;background:#050506;/, 'opaque: a solid colour');
});

test('the body is never hidden while starting; only the app under the cover is', () => {
    const css = noComments(bootCss);
    assert.doesNotMatch(css, /html\.lw-boot body\s*[,{]/);
    assert.doesNotMatch(css, /html\.lw-boot body\{[^}]*(opacity|visibility|display)/);
    assert.match(css, /html\.lw-boot body>:not\(#lwLaunch\),html\.lw-boot>:not\(head\):not\(body\)\{opacity:0!important/);
    assert.match(css, /html:not\(\.lw-boot\) #lwLaunch\{display:none!important\}/, 'gone once the app shows');
    /* 30 Dec 2026: the app that opens on the chat is not even laid out while its files are read; the cover itself always is */
    assert.match(css, /html\.lw-boot\.lw-lean body>:not\(#lwLaunch\):not\(script\):not\(style\)\{display:none!important\}/);
});

test('the cover: no logo and no text of its own, hidden from VoiceOver, and none of the old scenes (bubbles, stars, glow)', () => {
    assert.strictEqual(scene.replace(/<[^>]+>/g, '').trim(), '', 'no text in the markup');
    assert.doesNotMatch(scene + bootCss, /LOW<i>i<\/i>SPIKE|LOWiSPIKE<|wordmark\{/);
    assert.match(scene, /^<div id="lwLaunch" aria-hidden="true">/);
    assert.strictEqual((scene.match(/<(?!\/)/g) || []).length, 3, 'the cover, the small svg and its path: nothing else');
    assert.doesNotMatch(scene, /class="lwl-(?!gl")/, 'no bubble, spark, wave, shine or star');
    assert.doesNotMatch(noComments(bootCss + shellCss), /@keyframes/, 'nothing on it can move');
    assert.doesNotMatch(noComments(bootCss + shellCss), /var\(--(lws|o8|lwl)-/, 'and nothing is placed on Home\'s ring any more');
});

test('nothing is set going when the cover is built: no class starts a motion, no clock runs', () => {
    assert.doesNotMatch(html, /lwl-go/, 'the start signal of the old scene is gone');
    assert.doesNotMatch(noComments(bootCss), /(^|\n)#lwLaunch[^{]*\{[^}]*(animation|transition):/);
    assert.doesNotMatch(bootJs, /animationend|transitionend|requestAnimationFrame\(function\(\)\{ L\./);
});

test('dark in both themes: the cover uses fixed colours, never the theme\'s background', () => {
    const sceneCss = noComments(bootCss).split('\n').filter(l => l.includes('#lwLaunch')).join('\n');
    assert.doesNotMatch(sceneCss, /var\(--(bg|card|text|ink)/, 'no theme colours on the cover');
    assert.match(bootCss, /html\.lw-boot\{background:#050506!important;color-scheme:dark\}/);
});

test('Reduce Motion needs no rule of its own: there is no motion to reduce', () => {
    assert.doesNotMatch(noComments(bootCss + shellCss), /prefers-reduced-motion/);
    assert.doesNotMatch(noComments(bootCss + shellCss), /animation:|@keyframes|transition:(?!none)/);
});

/* run the gate: the cover leaves the page in one step, and nothing waits */
function runGate(at) {
    const timers = [], cls = new Set(['lw-lean']), docL = {}, rafs = [], events = [];
    const L = { id: 'lwLaunch', parentNode: null }; const body = { removeChild(c) { c.parentNode = null; this.gone = c; } }; L.parentNode = body;
    const H = { classList: { add: c => cls.add(c), remove: c => cls.delete(c), contains: c => cls.has(c) } };
    const document = { documentElement: H, readyState: 'loading', getElementById: id => (id === 'lwLaunch' && L.parentNode ? L : null), elementFromPoint: () => at || null,
        querySelector: () => null, querySelectorAll: () => [], addEventListener: (t, f) => { (docL[t] = docL[t] || []).push(f); }, removeEventListener: (t, f) => { docL[t] = (docL[t] || []).filter(g => g !== f); } };
    const win = { document, location: { search: '' }, Date: { now: () => 0 }, performance: { now: () => 1 }, innerWidth: 390, innerHeight: 844,
        getComputedStyle: () => ({ visibility: 'visible', opacity: '1' }), matchMedia: () => ({ matches: false }),
        setTimeout: (f, ms) => { const x = { f, ms }; timers.push(x); return x; }, clearTimeout: x => { const i = timers.indexOf(x); if (i >= 0) timers.splice(i, 1); },
        requestAnimationFrame: f => { rafs.push(f); return rafs.length; }, addEventListener() {}, dispatchEvent: e => events.push(e.type), CustomEvent: function (t) { this.type = t; } };
    win.window = win;
    vm.runInNewContext(bootJs, win);
    return { win, cls, timers, L, body, docL, events };
}

test('when the app is ready the cover is gone in one step: nothing fades, nothing is left to run out', () => {
    const g = runGate();
    assert.ok(g.cls.has('lw-boot'));
    const before = g.timers.length;
    g.win.LowiBoot.reveal('test');
    assert.ok(!g.cls.has('lw-boot') && !g.cls.has('lw-lean') && !g.cls.has('lw-launch-out'), 'no in-between state');
    assert.strictEqual(g.L.parentNode, null, 'the cover has left the page at once');
    assert.strictEqual(g.timers.length, before, 'and no timer is waiting');
    assert.deepStrictEqual(g.events, ['lowi:boot-ready']);
    assert.ok(!/minimum|MIN_SHOW|minShow|animationend/i.test(bootJs), 'the app never waits for a show');
});

test('30 Dec 2026: a tap while the cover is still up is not lost, it lands on the button under it; a swipe is not a tap', () => {
    let clicks = 0; const btn = { tagName: 'BUTTON', click() { clicks++; }, closest() { return this; } };
    const tap = (g, dx) => { g.docL.pointerdown.forEach(f => f({ clientX: 40, clientY: 800 })); g.docL.pointerup.forEach(f => f({ clientX: 40 + dx, clientY: 800 })); };
    let g = runGate(btn); tap(g, 0); g.win.LowiBoot.reveal('test'); g.timers.filter(x => x.ms === 0).forEach(x => x.f());
    assert.strictEqual(clicks, 1);
    assert.deepStrictEqual([g.docL.pointerdown.length, g.docL.pointerup.length], [0, 0], 'and the gate stops listening');
    g = runGate(btn); tap(g, 60); g.win.LowiBoot.reveal('test'); g.timers.filter(x => x.ms === 0).forEach(x => x.f());
    assert.strictEqual(clicks, 1, 'a swipe opens nothing');
});
