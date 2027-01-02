// Oct 28 2026, Emmanuel: "Die Öffnung der App, das dauert zu lange. Es ist irgendwie weiß, wenn man das öffnet, für so 2 Sekunden ...
// if the app has to load, at least have an impressive loading animation. But that loading animation should not make the app feel like
// it's taking too long."
// 1. The service worker opens the page saved on the phone straight away when it is the live build (it only asks version.json's first
//    64 bytes), downloads the page only when a newer build is live, and opens the saved page when the network is slow or gone.
// 2. The launch glow (on the html element, so it shows from the first frame) has no minimum time and fades into Home in 0.26 s.
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const bootJs = (html.match(/<script id="lwBootJs">([\s\S]*?)<\/script>/) || [])[1] || '';
const bootCss = (html.match(/<style id="lwBootCss">([\s\S]*?)<\/style>/) || [])[1] || '';
const ORIGIN = 'https://therealetm.github.io', SCOPE = ORIGIN + '/lowispike/';

function body(text, chunk) {
    const enc = new TextEncoder().encode(text); let i = 0; const n = chunk || 64;
    return { getReader() { return { read: () => Promise.resolve(i >= enc.length ? { done: true } : { done: false, value: enc.slice(i, i += n) }), cancel() { i = enc.length; } }; } };
}
function resp(text, status) { const r = { ok: (status || 200) < 300, status: status || 200, text, body: body(text), clone: () => resp(text, status) }; return r; }
const pageOf = b => '<!doctype html><html><head><meta charset="utf-8"><meta name="lowi-build" content="' + b + '">' + 'x'.repeat(3000);

/* 2 Jan 2027: how old the saved page is counts now, so the worker's clock stands still at the day of these builds unless a test says else */
const clock = at => class extends Date { static now() { return Date.parse(at || '2026-10-28T15:00:00Z'); } };
function loadSw(opts) {
    const listeners = {}, log = [], store = new Map();
    if (opts.saved) store.set('/lowispike/', resp(pageOf(opts.saved)));
    const cache = { match: k => Promise.resolve(store.get(typeof k === 'string' ? k : k.url)), put: (k, v) => { store.set(typeof k === 'string' ? k : k.url, v); log.push('put ' + k); return Promise.resolve(); }, addAll: () => Promise.resolve() };
    const sandbox = {
        self: { addEventListener: (t, f) => { listeners[t] = f; }, registration: { scope: SCOPE, update() { log.push('update'); return Promise.resolve(); }, showNotification() { log.push('note'); return Promise.resolve(); } }, location: { origin: ORIGIN }, skipWaiting() {}, clients: { claim() {} } },
        caches: { open: () => Promise.resolve(cache), match: k => cache.match(k), keys: () => Promise.resolve([]), delete: () => Promise.resolve(true) },
        fetch: (u, o) => {
            const s = String(u); log.push('fetch ' + s.split('?')[0].replace(/.*\//, '/') + (o && o.headers && o.headers.Range ? ' range' : ''));
            if (/version\.json/.test(s)) return opts.live === undefined ? new Promise(() => {}) : opts.live === 'offline' ? Promise.reject(new Error('offline')) : Promise.resolve(resp('{"build":"' + opts.live + '","title":"x"' + '}', 206));
            if (opts.offline) return Promise.reject(new Error('offline'));
            return Promise.resolve(resp(pageOf(opts.net || opts.live)));
        },
        URL, TextDecoder, TextEncoder, Response: { error: () => ({ error: true }) }, setTimeout: (f, ms) => setTimeout(f, Math.min(ms, opts.fast ? 5 : ms)), clearTimeout, console, Promise, Date: clock(opts.now), Set, Map
    };
    vm.createContext(sandbox); vm.runInContext(swSrc.replace(/SHELL_BUILD = "[^"]+"/, 'SHELL_BUILD = "' + (opts.saved || '20261028-130000') + '"'), sandbox);
    return {
        log, push: async d => { const waits = []; listeners.push({ data: { json: () => d }, waitUntil: p => waits.push(p) }); await Promise.all(waits); }, open: async (q) => {
            let got = null, waits = [];
            listeners.fetch({ request: { method: 'GET', url: SCOPE + (q || ''), mode: 'navigate', headers: { get: () => null } }, respondWith: p => { got = p; }, waitUntil: p => waits.push(p) });
            assert.ok(got, 'the worker answers the launch');
            const r = await got; await Promise.all(waits).catch(() => {});
            return r;
        }
    };
}
const buildOf = r => (/name="lowi-build" content="([^"]+)"/.exec(r.text) || [])[1];

test('same build is live: the saved page opens straight away, the 1.7 MB page is not downloaded', async () => {
    const sw = loadSw({ saved: '20261028-130000', live: '20261028-130000' });
    const r = await sw.open();
    assert.strictEqual(buildOf(r), '20261028-130000');
    assert.deepStrictEqual(sw.log.filter(l => l.startsWith('fetch')), ['fetch version.json range'], 'only the tiny build check goes out');
});

// 12 Dec 2026 (rd-launch, stale pin updated): the app shell is cache-first now (owner's launch video: a second of black while the
// worker waited for the build check). A newer build no longer holds the launch: the saved page opens at once and the new page is
// downloaded beside it for the next launch.
test('a newer build is live (a release since the last launch): the saved page opens at once, the new page is saved for the next launch', async () => {
    const sw = loadSw({ saved: '20261028-130000', live: '20261028-140000' });
    const r = await sw.open();
    assert.strictEqual(buildOf(r), '20261028-130000', 'never waits for the network');
    assert.ok(sw.log.some(l => l === 'put /lowispike/'), 'the new page is saved for the next launch');
});
test('the saved page is answered before the build check has any answer (cache-first app shell)', async () => {
    const sw = loadSw({ saved: '20261028-130000' });   /* version.json never answers */
    let got = null; const t0 = Date.now();
    const p = sw.open().then(r => { got = r; });
    await new Promise(r => setTimeout(r, 50));
    assert.ok(got === null || buildOf(got) === '20261028-130000');
    assert.ok(/e\.respondWith\(caches\.match\(scopePath\)\.then\(hit => \{\n\s*if \(!hit\) return netGo\(\)\.catch\(saved\);[\s\S]{0,900}return hit;/.test(swSrc), 'a saved page is returned straight away');
    void p; void t0;
});

test('no answer about the live build (bad signal): the saved page opens after a short wait and is refreshed in the background', async () => {
    const sw = loadSw({ saved: '20261028-130000', net: '20261028-140000', fast: true });
    const r = await sw.open();
    assert.strictEqual(buildOf(r), '20261028-130000', 'opens the saved page');
    assert.ok(sw.log.some(l => l === 'put /lowispike/'), 'refreshes it for next time');
    assert.ok(/const LIVE_WAIT = (\d+)/.test(swSrc) && +RegExp.$1 <= 800, 'the build check never holds a launch longer than 0.8 s');
});

test('offline: the saved page opens', async () => {
    const sw = loadSw({ saved: '20261028-130000', live: 'offline', offline: true });
    const r = await sw.open();
    assert.strictEqual(buildOf(r), '20261028-130000');
});

test('first launch (nothing saved) and a tapped update (?v=) use the network', async () => {
    let sw = loadSw({ live: '20261028-140000' });
    assert.strictEqual(buildOf(await sw.open()), '20261028-140000');
    sw = loadSw({ saved: '20261028-130000', live: '20261028-130000', net: '20261028-140000' });
    assert.strictEqual(buildOf(await sw.open('?v=20261028-140000')), '20261028-140000');
    assert.ok(!sw.log.some(l => /version\.json/.test(l)), 'a tapped update does not ask for the build first');
});

test('the page names its build in its first kilobyte, where the worker reads it', () => {
    const i = html.indexOf('name="lowi-build"');
    assert.ok(i > 0 && i < 4096, 'meta lowi-build within the first 4 KB (at ' + i + ')');
    assert.ok(/<meta name="lowi-build" content="\d{8}-\d{6}">/.test(html));
    const v = fs.readFileSync(path.join(root, 'version.json'), 'utf8');
    assert.ok(/^\{\s*"build"\s*:\s*"\d{8}-\d{6}"/.test(v), 'version.json starts with the build, so 64 bytes are enough');
});

/* Oct 28 (later): the html::before/::after glow became the cover #lwLaunch (tests/launch-scene.test.cjs has the details).
   30 Dec 2026 (owner: "remove that weird animation transition from the app completely"): it carries the last picture of the app, no scene. */
test('the cover: fixed over the page from the first frame, never moves the layout, sized on its own', () => {
    assert.ok(!/html\.lw-boot::(before|after)/.test(bootCss), 'the old pseudo-element glow is gone');
    assert.match(bootCss, /#lwLaunch\{position:fixed;top:0;right:0;bottom:0;left:0;/, 'fixed: it never moves the layout');
    assert.match(bootCss, /#lwLaunch\{[^}]*contain:strict;/, 'nothing in it can move the page, and the page cannot move it');
    assert.match(html, /if \(Math\.abs\(S\.w - innerWidth\) > 1 \|\| Math\.abs\(S\.h - innerHeight\) > 1 /, 'and a picture of another screen size is not shown');
});

test('the cover has no minimum time and no fade: the app shows the moment it is ready, and a tap made before is not lost (30 Dec 2026)', () => {
    assert.match(bootJs, /H\.classList\.remove\("lw-boot"\); H\.classList\.remove\("lw-lean"\);\s*var L = document\.getElementById\("lwLaunch"\); if \(L && L\.parentNode\) L\.parentNode\.removeChild\(L\);/);
    assert.doesNotMatch(html, /lw-launch-out/, 'no fading state any more');
    assert.match(bootJs, /handOn\(\);\n  \}/, 'the tap goes to the button under it');
    assert.ok(!/minimum|MIN_SHOW|minShow/i.test(bootJs), 'no minimum display time');
});

/* 2 Jan 2027: a phone that had not opened the app for days got the note "Your Kitchen is filled in" and opened the old, empty kitchen */
test('away for more than two days: the newest page opens first; a slow or dead connection still opens the saved one', async () => {
    const o = { saved: '20261028-130000', live: '20261031-140000', now: '2026-10-31T15:00:00Z' };
    assert.strictEqual(buildOf(await loadSw(o).open()), '20261031-140000', 'not the page of three days ago');
    assert.strictEqual(buildOf(await loadSw(Object.assign({}, o, { now: '2026-10-29T15:00:00Z' })).open()), '20261028-130000', 'yesterday: opens at once, as before');
    assert.strictEqual(buildOf(await loadSw(Object.assign({}, o, { live: '20261028-130000' })).open()), '20261028-130000', 'nothing newer: the saved page');
    assert.strictEqual(buildOf(await loadSw(Object.assign({}, o, { live: 'offline', offline: true })).open()), '20261028-130000', 'offline');
    assert.strictEqual(buildOf(await loadSw(Object.assign({}, o, { live: undefined, net: '20261031-140000', fast: true })).open()), '20261028-130000', 'no answer about the build');
    assert.ok(/FRESH_WAIT = (\d+)/.test(swSrc) && +RegExp.$1 <= 4000, 'never more than four seconds');
});
test('a note on the phone brings the newest app along, so the tap opens what the note is about', async () => {
    const sw = loadSw({ saved: '20261028-130000' }); await sw.push({ t: 'Hi', b: 'x', q: 'kitchen' });
    assert.deepStrictEqual(sw.log.filter(x => x === 'update' || x === 'note'), ['update', 'note']);
});
