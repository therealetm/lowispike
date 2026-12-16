// 15 Dec 2026 (owner: "when I open the app, I can still see a glitch for like a split second ... If you think it's smarter, remove all
// transitions and animations from when you open the app"). Filmed frame by frame (tools/startup/launch-frames.cjs, reopen): the cover's
// picture faded in, its copy of the bar did not match the real bar (the text jumped, the tab icons popped in), the cover dissolved, the
// world faded in over the picture, and then for a few frames she sat big in her old glass bubble (her menu pose, taken every time Home
// opened and taken away again by redesign-p1.js) before she jumped to where she swims. Now the opening is a cut and she does not jump.
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const jh = read('jelly-home.js');

test('her menu pose never comes up on opening where Home has no menu (the glass bubble flashed)', () => {
    assert.match(jh, /const menuHome = \(\) => !H\.classList\.contains\('rd-p1'\) \|\| H\.classList\.contains\('rd-p1-plus'\) \|\| tourOn\(\);/);
    assert.match(jh, /function setHolo\(on, why\) \{[\s\S]{0,700}if \(on && why === 'open' && !menuHome\(\)\) return;\s*if \(S\.holo === on\) return;/, 'before anything changes: no class, no event, no glass');
    /* the three ways it was opened: Home shows, the app comes back, the ride ends; a tap, a key and the tour still bring the menu */
    assert.match(jh, /fromPoster\(\); S\.hintT = performance\.now\(\) \+ 2500; setHolo\(true, 'open'\);/);
    assert.match(jh, /if \(S\.on && !D\.hidden\) \{ setHolo\(true, 'open'\);/);
    assert.match(jh, /setHolo\(!S\.holo, 'tap'\)/); assert.match(jh, /setHolo\(true, 'tour'\)/);
    assert.match(read('redesign-p1.js'), /W\.addEventListener\('lowi:aq-holo'/, 'redesign-p1.js still takes it away should anything else bring it');
});

function poseRun(store, cls, size) {
    const src = (jh.match(/    function fromPoster\(\) \{[\s\S]*?\n    \}\n/) || [])[0];
    assert.ok(src, 'fromPoster is there');
    const S = { posed: false, p: [0, 0, 0], h: [0, 1, 0], target: [0, 0.1, 0], face: 0, mode: 'wander', left: 9, snap: false };
    const ctx = vm.createContext({ S, JSON, Math, Array, isFinite,
        H: { classList: { contains: c => (cls || []).includes(c) } }, W: { innerWidth: (size || [390, 844])[0], innerHeight: (size || [390, 844])[1] },
        LS: { get: k => (k in store ? store[k] : null) } });
    vm.runInContext(src + '\nfromPoster(); fromPoster();', ctx);
    return S;
}
test('she starts where the opening picture showed her, only when that picture is the one on screen', () => {
    const her = JSON.stringify({ v: 1, t: 5, w: 390, h: 844, p: [0.4, -0.2, 0.3], hd: [0.1, 0.9, 0.2], f: 0.5 });
    let S = poseRun({ 'lowi.launch.her': her }, ['lw-poster']);
    assert.deepStrictEqual([S.p, S.target, S.h, S.face, S.mode, S.snap], [[0.4, -0.2, 0.3], [0.4, -0.2, 0.3], [0.1, 0.9, 0.2], 0.5, 'rest', true]);
    assert.strictEqual(S.posed, true, 'once per app start');
    S = poseRun({ 'lowi.launch.her': her }, []);
    assert.deepStrictEqual(S.p, [0, 0, 0], 'no picture of her world on screen (first start, stock picture): she starts as always');
    S = poseRun({ 'lowi.launch.her': her }, ['lw-poster'], [320, 568]);
    assert.deepStrictEqual(S.p, [0, 0, 0], 'a spot from another screen size is not used');
    S = poseRun({ 'lowi.launch.her': JSON.stringify({ v: 1, w: 390, h: 844, p: [1, 'x', 0], hd: [0, 1, 0] }) }, ['lw-poster']);
    assert.deepStrictEqual(S.p, [0, 0, 0], 'only numbers');
    S = poseRun({ 'lowi.launch.her': '{bad' }, ['lw-poster']);
    assert.deepStrictEqual(S.p, [0, 0, 0]);
    assert.match(jh, /pose: \(\) => \(S\.on && !S\.holo && S\.jelly && S\.jelly\.group\.visible \? \{ p: S\.p\.slice\(\), hd: S\.h\.slice\(\), f: S\.face \} : null\)/, 'her spot, only while she swims free on Home');
});

test('the world shows from its first drawn frame with her in it, at once (no fade); until then the picture waits under it', () => {
    const bw = read('body-world-3d.js');
    const att = (bw.match(/function attachHome\(\) \{[\s\S]*?\n    \}\n/) || [])[0] || '';
    assert.match(att, /if \(stage\.classList\.contains\('bw3-live'\)\) return;/, 'a world already showing stays');
    assert.match(att, /const herIn = \(\) => \{ try \{ const J = W\.LowiJellyHome, s = J && J\.state \? J\.state\(\) : null; return !!\(s && s\.on && s\.body\); \}/);
    assert.match(att, /const homeIn = \(\) => \{ try \{ const h = W\.LowiHomeStream, l = h && h\.look \? h\.look\(\) : null; return !l \|\| \(l\.on && l\.k >= 0\.999 && l\.sky >= 0\.99\); \}/, 'his picture whole and the galaxy in');
    assert.match(att, /if \(\(herIn\(\) && homeIn\(\)\) \|\| late > \(pic \? 4000 : 1500\)\) show\(\);/, 'with the person\'s own picture under it, it may wait; a first start never waits long');
    assert.match(att, /if \(!off\) show\(\); else setTimeout\(show, pic \? 5000 : 2500\);/, 'never left invisible');
    const hs = read('home-stream.js');
    assert.match(hs, /const unseen = \(\) => \{ const st = D\.querySelector \? D\.querySelector\('\.bw3-stage'\) : null; return !!st && !st\.classList\.contains\('bw3-live'\); \};/);
    assert.match(hs, /if \(skyLive && skyK < 1 && unseen\(\)\) skyK = 1;/, 'the galaxy does not fade in while nobody sees it');
    assert.match(hs, /\|\| \(k !== want && unseen\(\)\) \|\| \(looked && k < 0\.002 && want > 0\.5\)\)\) k = want;/, 'nor does his picture');
    assert.doesNotMatch(read('body-world-3d.css'), /^\.bw3-stage \.bw3-canvas \{[^}]*transition/m);
    assert.match(read('index.html'), /html\.lw-poster\.rd-p1 #tab-home \.bw3-stage\{background:#0b1020 var\(--lw-poster,url\(launch\/home-poster\.webp\)\) center\/cover no-repeat\}/);
});
