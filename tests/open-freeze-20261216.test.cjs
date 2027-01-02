// 16 Dec 2026. The owner sent a screenshot of the installed app right after opening it: stones close up, no companion, no Talk bar,
// no tabs. "First thing first, when I open the app, for some reason it freezes in this space here. It's just very annoying."
// That screen is the launch cover: a still picture of the 3D world, kept from the last visit. Two things made it a long, strange still:
//  1. the picture was taken of whatever view the person had turned to (and she keeps her place in the world since that day), so the
//     app opened on a corner without her and then cut to Home;
//  2. coming back to the app with a newer build live reloaded the page past every cache, under that cover, for as long as the whole
//     download took (9 releases that day).
// Now a picture is kept only of the view the app opens on, with her in it, and the quiet update reloads only when the new build is
// already on the phone.
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const shellJs = (html.match(/<script id="lwShellJs">([\s\S]*?)<\/script>/) || [])[1] || '';

/* ---------- 1. the picture the cover shows ---------- */
function world(o) {
    o = Object.assign({ look: 0, lookUp: 0, zoom: 1, away: false, p: [0, 0.05, 0], poster: null, her: null }, o);
    const m = new Map(); if (o.poster) m.set('lowi.launch.poster', JSON.stringify(o.poster)); if (o.her) m.set('lowi.launch.her', JSON.stringify(o.her));
    const ls = { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) };
    /* 30 Dec 2026: #lwShellJs also draws the chat's picture on the cover (launch-look.test.cjs); here there is no cover */
    const classes = new Set(['wh-world-live']), H = { style: { setProperty() {} }, classList: { add: c => classes.add(c), remove: c => classes.delete(c), contains: c => classes.has(c) } };
    Object.defineProperty(H, 'className', { get: () => [...classes].join(' ') });
    const cv = { isConnected: true, width: 390, height: 844, getBoundingClientRect: () => ({ left: 0, top: 0, width: 390, height: 844 }) };
    const tab = { id: 'tab-home' }, main = { classList: { contains: () => false } };
    let drawn = null;
    const D = { documentElement: H, hidden: false, visibilityState: 'visible', addEventListener() {}, getElementById: id => (id === 'main' ? main : null), querySelector: () => tab,
        createElement: () => ({ getContext: () => ({ fillRect() {}, drawImage() {} }), toDataURL: () => 'data:image/jpeg;base64,' + 'A'.repeat(12000) }) };
    const W = { document: D, localStorage: ls, innerWidth: 390, innerHeight: 844, devicePixelRatio: 1, performance: { now: () => 1 }, addEventListener() {}, setInterval() {}, setTimeout() {},
        MutationObserver: function () { this.observe = () => {}; }, JSON, Math, Date, String, RegExp,
        LowiBoot: { done: () => true },
        LowiWorld3D: { state: 'ready', onDrawn: f => { drawn = f; return () => { drawn = null; }; }, picture: () => cv },
        LowiHomeStream: { look: () => ({ on: true, look: o.look, lookUp: o.lookUp }), homeZoom: () => o.zoom },
        LowiJellyHome: { state: () => ({ on: true, body: {}, away: o.away, p: o.p }), pose: () => ({ p: o.p, hd: [0, 1, 0], f: 0 }) } };
    W.window = W; vm.createContext(W); vm.runInContext(shellJs.replace(/document\.getElementById\("lwLaunch"\)\.offsetWidth\s*$/, ''), W);
    return { W, m, save() { W.LowiLaunchSave(); if (drawn) drawn(); }, poster() { return JSON.parse(m.get('lowi.launch.poster') || 'null'); } };
}

test('a picture for the cover is taken of the view the app opens on, with her in it', () => {
    const w = world(); w.save();
    const P = w.poster();
    assert.ok(P && P.c === 1 && P.w === 390 && P.h === 844, 'kept, and marked as the opening view');
    assert.ok(w.m.has('lowi.launch.her'), 'with where she is in it');
});

test('looked round, zoomed, or she is out of the picture: no picture is taken, the last good one stays', () => {
    const good = { v: 1, t: 1, w: 390, h: 844, u: 'data:image/jpeg;base64,GOOD', c: 1 };
    for (const [name, o] of [['turned to the side', { look: -0.7 }], ['looking up', { lookUp: 0.3 }], ['zoomed', { zoom: 1.3 }], ['she swims back from outside', { away: true }],
        ['she is past the side of the picture', { p: [0.6, 0, 0] }], ['she is below the picture', { p: [0, -1.2, 0] }]]) {
        const w = world(Object.assign({ poster: good }, o)); w.save();
        assert.strictEqual(w.poster().u, good.u, name + ': the good picture stays');
    }
});

test('a picture kept before this rule (it may show a turned view) goes when it cannot be replaced; a good view replaces it', () => {
    const old = { v: 1, t: 1, w: 390, h: 844, u: 'data:image/jpeg;base64,OLD' };
    let w = world({ poster: old, her: { v: 1 }, look: 1.2 }); w.save();
    assert.strictEqual(w.poster(), null, 'the unmarked picture is dropped: the plain cover next time, never a strange corner');
    assert.ok(!w.m.has('lowi.launch.her'));
    w = world({ poster: old }); w.save();
    assert.strictEqual(w.poster().c, 1, 'at rest it is replaced by a marked one');
});

test('asOpens: the rule itself', () => {
    const f = world().W.LowiLaunchSave.asOpens, her = { on: true, body: {}, away: false, p: [0, 0, 0] }, at = { on: true, look: 0, lookUp: 0 };
    assert.strictEqual(f(at, 1, her, 390 / 844), true);
    assert.strictEqual(f(null, null, null, 390 / 844), true, 'no 3D home, no companion in it: nothing to turn or to miss');
    assert.strictEqual(f({ on: false, look: 2 }, 1, her, 0.46), true, 'his home is not shown: its look does not count');
    assert.strictEqual(f({ on: true, look: 0.05, lookUp: 0 }, 1, her, 0.46), false);
    assert.strictEqual(f(at, 0.8, her, 0.46), false);
    assert.strictEqual(f(at, 1, { on: true, body: null, away: false, p: [0, 0, 0] }, 0.46), false, 'she is not drawn yet');
    assert.strictEqual(f(at, 1, { on: false }, 0.46), true, 'she is not at Home');
});

/* ---------- 2. the update that comes by itself ----------
   REWRITTEN 30 Dec 2026 (owner: "when opening the app ... it flashes, it opens, but then it flashes black, and then it flashes"): that
   flash was the reload of 16 Dec (and the one of 21 Dec at a cold start) in front of his eyes. Now a newer build is only fetched while
   somebody looks (fetchAhead), and the page is changed while the app is out of sight (awayLoad), or the next time it is opened. */
const upd = html.slice(html.indexOf('async function buildOnPhone(b){'), html.indexOf('/* tap: everything is already saved on the phone'));
function updater(o) {
    o = Object.assign({ build: '20261216-140000', sw: true, controller: true, installing: false, waiting: false, cacheBuild: '', seen: 'hidden', busy: false, asOpens: true, sound: false, old: '20261215-000000' }, o);
    const m = new Map(), ss = new Map(), log = { reload: 0, replace: [], update: 0 }, timers = [], clicks = [];
    const pageOf = b => ({ text: async () => '<!doctype html><meta name="lowi-build" content="' + b + '">' + ' '.repeat(20000) });
    const reg = { scope: 'https://app.example/lowispike/', installing: o.installing ? {} : null, waiting: o.waiting ? {} : null, update() { log.update++; return Promise.resolve(); } };
    const W = { URL, Date, String, Promise,
        navigator: { onLine: true, serviceWorker: o.sw ? { controller: o.controller ? {} : null, getRegistration: async () => reg } : undefined },
        caches: { has: async n => !!o.cacheBuild && n === 'lowispike-updates-' + o.build, open: async () => ({ match: async p => (p === '/lowispike/' ? pageOf(o.cacheBuild) : undefined) }) },
        localStorage: { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }, sessionStorage: { setItem: (k, v) => ss.set(k, String(v)) },
        setTimeout: (f, ms) => timers.push([f, ms]), clearTimeout() {}, LowiShot: { asOpens: () => o.asOpens },
        document: { visibilityState: 'visible', addEventListener: (t, f) => clicks.push(f), querySelectorAll: () => (o.sound ? [{ paused: false, ended: false, muted: false }] : []) },
        location: { href: 'https://app.example/lowispike/', reload() { log.reload++; }, replace(u) { log.replace.push(u); } } };
    W.window = W; vm.createContext(W);
    vm.runInContext('const BUILD = "' + o.old + '"; let updating = false;\nconst validBuild = b => /^\\d{8}-\\d{6}$/.test(String(b || ""));\nfunction quietBusy(){ return ' + o.busy + '; }\n' + upd + '\nthis.fetchAhead = fetchAhead; this.awayLoad = awayLoad; this.buildOnPhone = buildOnPhone;', W);
    return { W, log, m, ss, timers, clicks, async go() { W.fetchAhead(o.build); await new Promise(r => setTimeout(r, 20)); W.document.visibilityState = o.seen; W.awayLoad(); return log; } };
}

test('a newer build live, not on the phone yet: nothing reloads, the worker fetches it in the background and the app looks again', async () => {
    const u = updater({ cacheBuild: '' }), log = await u.go();
    assert.deepStrictEqual([log.reload, log.replace.length, log.update], [0, 0, 1]);
    assert.ok(!u.m.has('lowi.upd.quiet'), 'not marked as loaded: it loads when it is there');
    assert.deepStrictEqual(u.timers.map(t => t[1]), [3000], 'asked again in three seconds, not in a tight loop');
    assert.match(upd, /\(n \|\| 0\) < 40/, 'and not for ever');
    for (const o of [{ installing: true }, { waiting: true }]) {
        const v = updater(Object.assign({ cacheBuild: '20261216-140000' }, o)), l = await v.go();
        assert.deepStrictEqual([l.reload, l.replace.length], [0, 0], 'the new worker is still fetching: wait');
    }
    const w = updater({ cacheBuild: '20261216-135325' }), l = await w.go();
    assert.deepStrictEqual([l.reload, l.replace.length], [0, 0], 'the saved page is not that build: wait');
    const x = updater({ cacheBuild: '20261216-140000', old: '20261216-140000' }), y = await x.go();
    assert.deepStrictEqual([y.reload, y.update], [0, 0], 'the build that is running is never fetched or loaded again');
});

test('the new build is on the phone and the app is put away: one plain reload out of sight, served from the phone, once per build', async () => {
    const u = updater({ cacheBuild: '20261216-140000' }), log = await u.go();
    assert.deepStrictEqual([log.reload, log.replace.length], [1, 0]);
    assert.strictEqual(u.m.get('lowi.upd.quiet'), '20261216-140000'); assert.strictEqual(u.ss.get('lowi.upd.q'), '20261216-140000', 'and it says nothing (afterUpdate)');
    vm.runInContext('updating = false', u.W); u.W.awayLoad();
    assert.strictEqual(log.reload, 1, 'never a reload loop');
});

test('never in front of somebody\'s eyes, never in the middle of something: what was left is what comes back', async () => {
    const on = { cacheBuild: '20261216-140000' };
    assert.strictEqual((await updater(Object.assign({ seen: 'visible' }, on)).go()).reload, 0, 'the app is on screen');
    assert.strictEqual((await updater(Object.assign({ busy: true }, on)).go()).reload, 0, 'typing, filming, a workout');
    assert.strictEqual((await updater(Object.assign({ asOpens: false }, on)).go()).reload, 0, 'another page is open: it stays open');
    assert.strictEqual((await updater(Object.assign({ asOpens: false, old: '20261213-120000' }, on)).go()).reload, 1, '2 Jan 2027: more than two days behind, it changes on any page, still out of sight');
    assert.strictEqual((await updater(Object.assign({ sound: true }, on)).go()).reload, 0, 'something is playing');
    const u = updater(on); u.clicks.forEach(f => f({ target: { closest: () => ({}) } }));
    assert.strictEqual((await u.go()).reload, 0, 'the phone\'s own picture window is open (it hides the app): never while a photo is being picked');
    for (const o of [{ sw: false }, { controller: false }]) { const l = await updater(o).go(); assert.deepStrictEqual([l.reload, l.replace.length], [0, 0], 'no service worker: the next opening is the new build'); }
    assert.doesNotMatch(html, /function (?:quietLoad|coldLoad)\(/, 'the two reloads in view are gone');
    assert.match(html, /visibilitychange/, 'asked when the app is put away');
});

test('the app still opens by itself whatever happens: the cover has its cap and the world its own', () => {
    const boot = (html.match(/<script id="lwBootJs">([\s\S]*?)<\/script>/) || [])[1] || '';
    assert.match(boot, /cap = 8000/); assert.match(boot, /setTimeout\(function\(\)\{ reveal\("cap"\); \}, cap\)/);
    assert.match(fs.readFileSync(path.join(root, 'body-world-3d.js'), 'utf8'), /if \(!off\) show\(\); else setTimeout\(show, pic \? 5000 : 2500\);/);
    assert.ok(!/share_target[^}]*start_url/.test(fs.readFileSync(path.join(root, 'manifest.webmanifest'), 'utf8')) && /"start_url": "\.\/"/.test(fs.readFileSync(path.join(root, 'manifest.webmanifest'), 'utf8')), 'the app still starts on ./');
});
