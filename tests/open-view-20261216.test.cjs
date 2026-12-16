// 16 Dec 2026. The owner, on his iPhone (installed app), with a screenshot of the live Home (Talk bar and tabs there): the world showed a
// dark rock corner with gold veins, her line floating at the right edge, no companion. "it didn't work because when I open my app, the
// camera opens and shows something completely different than, you know, where it's supposed to be showing. That's what needs to be fixed."
// His screenshot is pixel for pixel the same picture as his earlier "freeze" screenshot (74 minutes before): it is not the live world but
// the cover's still picture (lowi.launch.poster) of a view turned about 155 degrees, kept by a build from before the 16 Dec rule (no c
// mark). The boot set it as Home's picture behind the world (--lw-poster) and nothing ever replaced it, so it showed whenever the world
// was not drawn: before its first frame and each time the phone took the graphics away (often on coming back to the app). And coming
// back from another app kept the turned view, with the phone's first tilt reading after the return taken as an offset.
// Now: only a marked picture is used (an old one goes with her spot), the newest good picture replaces it at once, a picture is not kept
// of a tilted view, every return to the app looks ahead at her (she is put in front of you, not carried off), the tilt starts again from
// how the phone is held now, and an off-picture spot is never where she starts.
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const html = read('index.html'), hs = read('home-stream.js'), jh = read('jelly-home.js');
const shellJs = (html.match(/<script id="lwShellJs">([\s\S]*?)<\/script>/) || [])[1] || '';

function store(init) {
    const m = new Map(Object.entries(init || {}));
    return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), _m: m };
}
/* the cover script, at boot, with a world that can be saved from (as tests/open-freeze-20261216.test.cjs) */
function boot(init, o) {
    o = Object.assign({ look: 0, lookUp: 0, yaw: 0, zoom: 1, away: false, p: [0, 0.05, 0] }, o);
    const ls = store(init), classes = new Set(['rd-p1', 'lw-boot']), style = {};
    const H = { style: { setProperty: (k, v) => { style[k] = v; } }, classList: { add: c => classes.add(c), remove: c => classes.delete(c), contains: c => classes.has(c) } };
    Object.defineProperty(H, 'className', { get: () => [...classes].join(' ') });
    const L = { children: [], appendChild(c) { this.children.push(c); return c; } };
    const cv = { isConnected: true, width: 390, height: 844, getBoundingClientRect: () => ({ left: 0, top: 0, width: 390, height: 844 }) };
    const tab = { id: 'tab-home' }, main = { classList: { contains: () => false } };
    let drawn = null, launch = L;
    const D = { documentElement: H, hidden: false, visibilityState: 'visible', addEventListener() {}, getElementById: id => (id === 'lwLaunch' ? launch : id === 'main' ? main : null), querySelector: () => tab,
        createElement: () => ({ className: '', innerHTML: '', getContext: () => ({ fillRect() {}, drawImage() {} }), toDataURL: () => 'data:image/jpeg;base64,' + 'B'.repeat(12000) }) };
    const W = { document: D, localStorage: ls, innerWidth: 390, innerHeight: 844, devicePixelRatio: 1, performance: { now: () => 1 }, addEventListener() {}, setInterval() {}, setTimeout() {},
        MutationObserver: function () { this.observe = () => {}; }, JSON, Math, Date, String, RegExp, LowiLaunch: { known: true, tab: 'home' },
        LowiBoot: { done: () => true },
        LowiWorld3D: { state: 'ready', onDrawn: f => { drawn = f; return () => { drawn = null; }; }, picture: () => cv },
        LowiHomeStream: { look: () => ({ on: true, look: o.look, lookUp: o.lookUp, yaw: o.yaw }), homeZoom: () => o.zoom },
        LowiJellyHome: { state: () => ({ on: true, body: {}, away: o.away, p: o.p }), pose: () => ({ p: o.p, hd: [0, 1, 0], f: 0 }) } };
    W.window = W; vm.createContext(W); vm.runInContext(shellJs, W);
    launch = null; classes.add('wh-world-live');   /* the app is up: the cover has gone */
    return { W, ls, classes, style, L, save() { W.LowiLaunchSave(); if (drawn) drawn(); } };
}
const OLD = JSON.stringify({ v: 1, t: 1, w: 390, h: 844, u: 'data:image/jpeg;base64,OLDTURNED' });
const GOOD = JSON.stringify({ v: 1, t: 1, w: 390, h: 844, u: 'data:image/jpeg;base64,GOODFRONT', c: 1 });
const SHELL = JSON.stringify({ v: 1, t: 1, tab: 'home', st: '', w: 390, h: 844 });
const HER = JSON.stringify({ v: 1, t: 1, w: 390, h: 844, p: [1.4, 0.2, 0], hd: [0, 1, 0], f: 0 });

test('an old picture (kept before the opening-view rule, maybe of a turned corner) is never shown: it goes at boot, with her spot', () => {
    const b = boot({ 'lowi.launch.shell': SHELL, 'lowi.launch.poster': OLD, 'lowi.launch.her': HER });
    assert.ok(!b.classes.has('lw-poster') && !b.style['--lw-poster'], 'not set as the picture behind Home');
    assert.strictEqual(b.L.children.length, 0, 'the cover stays plain');
    assert.strictEqual(b.ls.getItem('lowi.launch.poster'), null, 'removed');
    assert.strictEqual(b.ls.getItem('lowi.launch.her'), null, 'her spot from it removed too');
    const g = boot({ 'lowi.launch.shell': SHELL, 'lowi.launch.poster': GOOD });
    assert.ok(g.classes.has('lw-poster') && /GOODFRONT/.test(g.style['--lw-poster']), 'a picture of the opening view is used as before');
});

test('the picture behind Home\'s world is always the newest good one (it shows while the phone gives the graphics back)', () => {
    const b = boot({ 'lowi.launch.shell': SHELL, 'lowi.launch.poster': GOOD });
    assert.match(b.style['--lw-poster'], /GOODFRONT/);
    b.save();
    assert.match(b.style['--lw-poster'], /BBBB/, 'replaced at once by the picture just taken');
    const n = boot({ 'lowi.launch.shell': SHELL, 'lowi.launch.poster': OLD });
    assert.ok(!n.classes.has('lw-poster'));
    n.save();
    assert.ok(n.classes.has('lw-poster') && /BBBB/.test(n.style['--lw-poster']), 'with none at boot, the first good picture is set behind the world');
});

test('no picture is kept of a view the phone\'s tilt has turned', () => {
    const b = boot({ 'lowi.launch.shell': SHELL }, { yaw: 0.4 });
    b.save();
    assert.strictEqual(b.ls.getItem('lowi.launch.poster'), null, 'tilted 23 degrees: not kept');
    const a = b.W.LowiLaunchSave.asOpens;
    assert.strictEqual(a({ on: true, look: 0, lookUp: 0, yaw: 0.01 }, 1, null, 0.46), true, 'straight (a breath of tilt): kept');
    assert.strictEqual(a({ on: true, look: 0, lookUp: 0, yaw: -0.2 }, 1, null, 0.46), false);
    assert.strictEqual(a({ on: true, look: 0, lookUp: 0 }, 1, null, 0.46), true, 'an older world without yaw in look(): as before');
});

test('every return to the app looks ahead at her; a tab switch inside the app still keeps the view (13 Dec 2026)', () => {
    assert.match(hs, /visibilitychange', \(\) => \{ if \(D\.visibilityState === 'visible'\) \{[^}]*\} else fresh = true; \}\)/, 'leaving the app marks the next frame as an opening');
    assert.match(hs, /addEventListener\('pageshow', e => \{ if \(e && e\.persisted\) \{ fresh = true;/, 'a page brought back from memory too');
    assert.match(hs, /if \(fresh && !D\.hidden\) \{ fresh = false; front\(\); \}/, 'the first frame back looks ahead');
    const f = hs.slice(hs.indexOf('function front()'), hs.indexOf('function front()') + 220);
    for (const s of ['L.yaw = L.pitch = L.vy = L.vp = 0', 'VW.yaw = 0', 'VW.pitch = VW.rest', 'HZ = 1', 'TL.snap = true', 'TL.raw = null', 'cut++']) assert.ok(f.includes(s), 'front(): ' + s);
    assert.match(hs, /if \(!seen\) \{ seen = true; if \(!looked\) \{/, 'back from another tab (no leaving the app): looks where it looked, as before');
    assert.match(hs, /cut \}\), front: \(\) => \{ front\(\); return cut; \} \};/, 'view() tells the opening count; front() is there for checks');
    assert.match(hs, /depth: whole\(\) \? 1 : 0, cut, zoom: r3\(HZ\) \}\)/, 'look() too');
});

test('the tilt starts again from how the phone is held when the app comes back (its first reading is not an offset)', () => {
    assert.match(hs, /if \(D\.visibilityState === 'visible'\) \{ TL\.snap = true; TL\.raw = null; L\.vy = L\.vp = 0; \}/, 'the old reading is dropped: the first new one is the middle');
    assert.match(hs, /if \(TL\.raw == null\) \{ TL\.raw = v\.h; TL\.rp = v\.v; \}/, 'the first reading only sets where it is');
    assert.match(hs, /if \(!TL\.on \|\| TL\.raw == null\) \{ TL\.snap = true; return null; \}/, 'no tilt until a reading has come');
    assert.match(hs, /if \(TL\.snap\) \{ TL\.y = TL\.by = TL\.raw; TL\.p = TL\.bp = TL\.rp;/, 'the middle is how the phone is held now');
    assert.match(hs, /TL\.by = Math\.max\(TL\.y - 0\.9, Math\.min\(TL\.y \+ 0\.9, TL\.by\)\); TL\.bp = Math\.max\(TL\.p - 0\.6, Math\.min\(TL\.p \+ 0\.6, TL\.bp\)\);/, 'and how far it can turn stays bounded');
    /* devTilt has no compass: a phone held in the hand with any heading reads the same */
    const fnSrc = hs.slice(hs.indexOf('function devTilt('), hs.indexOf('const DOE ='));
    const devTilt = vm.runInNewContext('(' + fnSrc.trim() + ')', { Math, isFinite });
    const a = devTilt(287, 62, 12, 0), b = devTilt(10, 62, 12, 0);
    assert.ok(Math.abs(a.h - b.h) < 1e-9 && Math.abs(a.v - b.v) < 1e-9, 'the compass heading never moves the view');
});

test('she is put in front of you at an opening, not carried off by it; while you turn the view she keeps her place in the world', () => {
    const i = jh.indexOf('if (hv && S.hv && hv.cut !== S.hv.cut) { fromCut(vw); S.hv = hv; }'), t = jh.indexOf('const r = turnPoint(S.p, dy, dp, S.hv.tanY, hv.tanY, S.over)');
    assert.ok(i > 0 && t > i, 'the opening is handled before any turn, so it is not taken for one');
    const f = jh.slice(jh.indexOf('function fromCut(vw)'), jh.indexOf('function fromPoster()'));
    assert.match(f, /if \(!S\.away && !S\.follow && inView\(S\.p, vw\.asp\)\) return;/, 'in the picture: she stays where she is');
    assert.match(f, /frontSpot\(f, \[0, 0, S\.p\[2\]\], \(\) => 0\.5\)/, 'out of it: in front of you, in the middle');
    assert.match(f, /S\.over = 0; S\.slip = \[0, 0\];/);
    assert.ok(jh.includes('const r = turnPoint(S.p, dy, dp, S.hv.tanY, hv.tanY, S.over);'), 'a real turn still leaves her where she is in the world');
});

test('a spot from the cover outside the picture is never where she starts', () => {
    const f = jh.slice(jh.indexOf('function fromPoster()'), jh.indexOf('function setOn('));
    assert.match(f, /if \(!\(Math\.abs\(o\.p\[0\]\) <= asp \* 0\.9\) \|\| !\(Math\.abs\(o\.p\[1\]\) <= 0\.9\)\) return;/);
    assert.ok(f.indexOf('asp * 0.9') < f.indexOf('S.p = o.p.slice()'), 'checked before she is put there');
});
