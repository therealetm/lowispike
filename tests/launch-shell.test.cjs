// 12 Dec 2026 (rd-launch). The owner filmed opening the installed app: black, dark grey, an empty star field, then at 3.2 s the world
// popped in. Now the cover shows the screen the app opens on from the first frame (Community's feed shell, or the companion's world as a
// still picture with the Talk bar and the tabs) and dissolves into the real screen; the shell page is cache-first; on a Community start
// the 3D world does not load until it is opened; launch-time observers wait under the cover.
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const html = read('index.html');
const pre = (html.match(/<script id="lwPre">([\s\S]*?)<\/script>/) || [])[1] || '';
const shellJs = (html.match(/<script id="lwShellJs">([\s\S]*?)<\/script>/) || [])[1] || '';
const shellCss = (html.match(/<style id="lwShellCss"[^>]*>([\s\S]*?)<\/style>/) || [])[1] || '';
const bootCss = (html.match(/<style id="lwBootCss">([\s\S]*?)<\/style>/) || [])[1] || '';

function store(init) {
    const m = new Map(Object.entries(init || {}));
    return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), _m: m };
}
function el(tag) {
    const e = { tagName: String(tag).toUpperCase(), children: [], className: '', style: { setProperty(k, v) { this[k] = v; } }, attrs: {},
        appendChild(c) { this.children.push(c); return c; }, setAttribute(k, v) { this.attrs[k] = v; } };
    let inner = ''; Object.defineProperty(e, 'innerHTML', { get: () => inner, set: v => { inner = v; } });
    return e;
}
function page(ls, cls) {
    const classes = new Set((cls || '').split(/\s+/).filter(Boolean));
    const H = el('html'); const head = el('head'); const L = el('div');
    H.classList = { add: c => classes.add(c), remove: c => classes.delete(c), contains: c => classes.has(c) };
    Object.defineProperty(H, 'className', { get: () => [...classes].join(' ') });
    const D = { documentElement: H, head, createElement: el, getElementById: id => (id === 'lwLaunch' ? L : null), addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] };
    const W = { document: D, localStorage: ls, innerWidth: 390, innerHeight: 844, performance: { now: () => 1 }, addEventListener() {}, setInterval() {}, setTimeout() {},
        MutationObserver: function () { this.observe = () => {}; }, JSON, Math, Date, String, RegExp };
    W.window = W; W.getComputedStyle = () => ({});
    vm.createContext(W);
    return { W, D, H, L, head, classes };
}
const SHELL = (o) => JSON.stringify(Object.assign({ v: 1, t: 1, tab: 'home', st: '', w: 390, h: 844, dock: '<form class="rd-bar"><button class="rd-i">+</button></form>' }, o));

/* 13 Dec 2026: Misty's world is the default start (community-feed.js startTab), so a first start opens on the world */
test('the launch decides the start screen before anything draws: the world by default, Community on "community", where it landed last wins', () => {
    assert.ok(pre && html.indexOf('<script id="lwPre">') > html.indexOf('<script id="lwBootJs">') && html.indexOf('<script id="lwPre">') < html.indexOf('<body>'), 'in <head>, after the boot gate');
    const run = (init, cls) => { const p = page(store(init), cls); vm.runInContext(pre, p.W); return p; };
    let p = run({});
    assert.deepStrictEqual([p.W.LowiLaunch.tab, p.W.LowiLaunch.start, p.W.LowiLaunch.known], ['home', 'misty', false], 'a first start: the world, nothing known');
    assert.strictEqual(p.head.children.filter(c => c.rel === 'modulepreload').length, 2, 'unknown: the world files are preloaded as before');
    /* 13 Dec 2026 (owner: Community flashed on opening): where it landed last no longer decides; the app opens on Misty's tab */
    p = run({ 'lowi.launch.shell': SHELL({ tab: 'foryou' }) });
    assert.deepStrictEqual([p.W.LowiLaunch.tab, p.W.LowiLaunch.known], ['home', true]);
    p = run({ 'lowi.launch.shell': SHELL({ tab: 'home' }), 'lowi.redesign.start': 'community' });
    assert.strictEqual(p.W.LowiLaunch.tab, 'foryou', 'Community chosen as the start');
    assert.strictEqual(p.head.children.length, 0, 'Community start: no three.js, no scene, no poster preload');
    p = run({ 'lowi.launch.shell': SHELL({ tab: 'home' }) });
    assert.strictEqual(p.W.LowiLaunch.tab, 'home', 'the app landed on the world last time and the setting did not change: the world');
    assert.ok(p.head.children.some(c => c.rel === 'modulepreload') && p.head.children.some(c => c.rel === 'preload' && c.href === 'launch/home-poster.webp'));
    p = run({ 'lowi.launch.shell': SHELL({ tab: 'home', st: '' }), 'lowi.redesign.start': 'community' });
    assert.strictEqual(p.W.LowiLaunch.tab, 'foryou', 'the setting changed since: the setting wins');
    p = run({ 'lowi.launch.shell': SHELL({ tab: 'foryou', st: '' }), 'lowi.redesign.start': 'misty' });
    assert.strictEqual(p.W.LowiLaunch.tab, 'home');
    p = run({ 'lowi.launch.shell': SHELL({ tab: 'foryou' }) }, 'lowi-door door-kitchen');
    assert.strictEqual(p.W.LowiLaunch.known, false, 'a door app keeps its own plain cover');
    assert.ok(!/<link rel="modulepreload"/.test(html), 'no unconditional modulepreload left in the markup');
});

/* 15 Dec 2026 (owner: a glitch for a split second on opening): the cover is the picture of the world only; the copy of the bar never
   matched the real one (the text jumped, the tab icons popped in), so the real bar comes with the app in the same cut */
test('the cover draws the start screen: the picture of the world, no copy of the bar, never Community\'s feed shell', () => {
    assert.ok(html.indexOf('<script id="lwShellJs">') > html.indexOf('<div id="lwLaunch"') && html.indexOf('<script id="lwShellJs">') < html.indexOf('store-page.js'), 'right after the cover, before the app');
    const run = (init, cls) => { const p = page(store(init), 'rd-p1 lw-boot ' + (cls || '')); vm.runInContext(pre, p.W); vm.runInContext(shellJs, p.W); return p; };
    /* 13 Dec 2026: the world cover needs the person's own picture (the stock one shows an egg, not their companion) */
    let p = run({ 'lowi.launch.shell': SHELL({ tab: 'home' }) });
    assert.strictEqual(p.L.children.length, 0, 'no own picture yet: the plain cover');
    assert.ok(!p.classes.has('lw-poster'));
    p = run({ 'lowi.launch.shell': SHELL({ tab: 'home' }), 'lowi.launch.poster': JSON.stringify({ v: 1, c: 1, w: 390, h: 844, u: 'data:image/jpeg;base64,AAAA' }) });
    let w = p.L.children[0];
    assert.ok(w && /lws lws-misty/.test(w.className), 'the world');
    assert.strictEqual(w.innerHTML, '<i class="lws-grab"></i>', 'the grab handle Home has, nothing else: no copy of the bar');
    assert.ok(p.classes.has('lw-shell') && p.classes.has('lw-poster'));
    /* 13 Dec 2026: never a Community skeleton on the cover, even with Community as the start */
    p = run({ 'lowi.launch.shell': SHELL({ tab: 'foryou', dock: '' }), 'lowispike.lang': 'es', 'lowi.redesign.start': 'community' });
    assert.strictEqual(p.L.children.length, 0, 'Community start: the plain cover');
    p = run({ 'lowi.launch.shell': SHELL({ tab: 'home', dock: '<form onclick="x()"><button>+</button></form>' }), 'lowi.launch.poster': JSON.stringify({ v: 1, c: 1, w: 390, h: 844, u: 'data:image/jpeg;base64,AAAA' }) });
    assert.ok(!/onclick|rd-bar|lws-dock|lws-tabs|lws-pill/.test(p.L.children[0].innerHTML), 'an old saved bar is never drawn');
    assert.doesNotMatch(shellCss + shellJs, /lws-dock|lws-cap|lws-pill|lws-card|lws-com/, 'the bar copy and the Community shell are gone, styles and all');
    p = run({});
    assert.strictEqual(p.L.children.length, 0, 'a first start keeps the plain cover');
    p = run({ 'lowi.launch.shell': SHELL({ tab: 'home' }), 'lowi.launch.poster': JSON.stringify({ v: 1, c: 1, w: 390, h: 844, u: 'data:image/jpeg;base64,AAAA' }) });
    assert.strictEqual(p.H.style['--lw-poster'], 'url("data:image/jpeg;base64,AAAA")', 'the person\'s own world picture');
    p = run({ 'lowi.launch.shell': SHELL({ tab: 'home' }), 'lowi.launch.poster': JSON.stringify({ v: 1, c: 1, w: 320, h: 568, u: 'data:image/jpeg;base64,AAAA' }) });
    assert.strictEqual(p.H.style['--lw-poster'], undefined, 'a picture from another screen size is not used (the shipped one is)');
    p = run({ 'lowi.launch.shell': SHELL({ tab: 'home' }), 'lowi.launch.poster': JSON.stringify({ v: 1, c: 1, w: 390, h: 844, u: 'javascript:alert(1)' }) });
    assert.strictEqual(p.H.style['--lw-poster'], undefined, 'only a plain picture');
    assert.ok(fs.existsSync(path.join(root, 'launch/home-poster.webp')) && fs.statSync(path.join(root, 'launch/home-poster.webp')).size < 80000, 'a small shipped poster');
    assert.match(read('sw.js'), /STATIC\.push\("launch\/home-poster\.webp"\)/, 'precached');
});

test('the cover keeps the start screen as the app was last seen: the screen, a still picture of the world and where she is in it', () => {
    assert.match(shellJs, /localStorage\.setItem\("lowi\.launch\.shell", JSON\.stringify\(\{ v: 1, t: Date\.now\(\), tab: tab, st: st \|\| "", w: innerWidth, h: innerHeight \}\)\)/, 'no bar markup kept any more');
    assert.match(shellJs, /A\.onDrawn\(function\(\)/, 'the world picture is taken right after the world drew');
    assert.match(shellJs, /toDataURL\("image\/jpeg", \.55\)/, 'jpeg: Safari cannot write webp');
    /* 15 Dec 2026: her spot in that very picture, so the next opening starts her there (jelly-home.js fromPoster) */
    assert.match(shellJs, /her = J && J\.pose \? J\.pose\(\) : null/);
    assert.match(shellJs, /localStorage\.setItem\("lowi\.launch\.her", JSON\.stringify\(\{ v: 1, t: t, w: W, h: Hh, p: her\.p, hd: her\.hd, f: her\.f \}\)\); else localStorage\.removeItem\("lowi\.launch\.her"\)/);
});

test('one colour from the iOS launch to the first frame, and the opening is a cut: no fade in, no dissolve, no canvas fade', () => {
    assert.match(bootCss, /#lwLaunch\{[^}]*background:#050506;/, 'near-black, the same as the startup pictures (neutral) and the manifest black');
    /* 15 Dec 2026 (owner: "remove all transitions and animations from when you open the app") */
    assert.doesNotMatch(shellCss, /animation:lwsIn|@keyframes lwsIn/, 'the picture is there from the first frame');
    assert.match(shellCss, /#lwLaunch \.lws\{position:absolute;top:0;right:0;bottom:0;left:0;display:block;opacity:1;/);
    /* 30 Dec 2026 (owner: "remove that weird animation transition from the app completely, anywhere"): the cover is taken out of the
       page in the step that shows the app; there is no fading state left that a rule could cut short */
    assert.match(bootCss, /html:not\(\.lw-boot\) #lwLaunch\{display:none!important\}/, 'the cover goes in one frame');
    assert.doesNotMatch(html, /lw-launch-out/);
    assert.ok(html.indexOf('<style id="lwShellCss"') > html.indexOf('<style id="lwBootCss">'), 'after the boot styles');
    const bw = read('body-world-3d.js'), bc = read('body-world-3d.css');
    assert.match(bc, /\.bw3-stage \.bw3-canvas \{ position: absolute; inset: 0; width: 100%; height: 100%; display: block; opacity: 0; \}/, 'no 0.6 s fade of the world');
    assert.match(bw, /world\.onDrawn\(\(\) => \{ const late = Date\.now\(\) - t0; if \(\(herIn\(\) && homeIn\(\)\) \|\| late > \(pic \? 4000 : 1500\)\) show\(\); \}\)/, 'the world shows from its first drawn frame that looks like the picture (open-clean-20261215.test.cjs)');
    assert.match(shellCss, /html\.lw-poster\.rd-p1 #tab-home \.bw3-stage\{background:#0b1020 var\(--lw-poster,url\(launch\/home-poster\.webp\)\) center\/cover no-repeat\}/, 'the world\'s picture waits behind the 3D stage until it shows');
    assert.match(html, /<style id="lwShellCss" data-tb-keep>/, 'Dark mode does not recolour the shell');
});

test('Community start: the 3D world loads when it is first opened, its files a few seconds after the app is ready', () => {
    const b3 = read('body-world-3d.js');
    /* changed 20 Dec 2026 (chat-first): the app opens on Community for everyone who has finished onboarding, known on this phone or
       not, and the world is then built behind the chat once it has drawn (tests/chat-first-20261220.test.cjs), no longer only its files */
    assert.match(b3, /if \(!\(LL && LL\.start === 'community'\) \|\| homeSeen\(\)\)/);
    assert.match(b3, /mo\.observe\(tabEl, \{ attributes: true, attributeFilter: \['class'\] \}\)/, 'opening the companion tab wakes it');
    assert.match(b3, /Promise\.all\(\[import\('\.\/' \+ THREE_FILE \+ q\), import\('\.\/' \+ SCENE_FILE \+ q\)\]\)\.then\(\(\) => shownNow\(\(\) => quiet\(/, 'the code files first, then the world in a quiet moment (changed 20 Dec 2026, chat-first)');
    assert.match(b3, /W\.addEventListener\('lowi:boot-ready', \(\) => setTimeout\(wake, 0\), \{ once: true \}\)/, 'on a world start it is built right after the cover lifts');
    assert.match(html, /if \(window\.LowiLaunch && LowiLaunch\.known && H\.classList\.contains\("rd-p1"\)\) coming = false;/, 'the boot gate does not wait for the world when its picture is there');
});

test('launch-time observers wait under the cover and catch up when it lifts', () => {
    assert.match(read('bottom-close.js'), /if \(H\.classList\.contains\('lw-boot'\)\) return;[\s\S]*W\.addEventListener\('lowi:boot-ready', schedule\)/);
    assert.match(read('top-bar.js'), /if \(H\.classList\.contains\('lw-boot'\)\) return; paintBtn\(\);[\s\S]*root\.addEventListener\('lowi:boot-ready'/);
    const tb = read('true-black.js');
    assert.match(tb, /if \(H\.classList\.contains\('lw-boot'\)\) \{ soon = setTimeout\(\(\) => \{ soon = 0; sweep\(\); \}, 250\); return; \}/);
    assert.match(tb, /window\.addEventListener\('lowi:boot-ready', \(\) => \{ if \(on\) sweep\(\); \}\)/);
});

test('service worker: the app shell and every stamped file are cache-first', () => {
    const sw = read('sw.js');
    assert.match(sw, /if \(url\.searchParams\.has\("v"\) && \/\\\.\(js\|css\)\$\/\.test\(url\.pathname\)\) \{/);
    assert.ok(sw.indexOf('url.searchParams.has("v") && /\\.(js|css)$/') < sw.indexOf('if (["body-stats.css", "body-stats-core.js"'), 'before the network-first list');
});
