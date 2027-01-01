'use strict';
/* Dec 6 2026 (Emmanuel, on the live Home: "when I click on my companion, it's the old stuff that happens. Where's the game?").
   A tap on the companion on the stream Home starts the stream ride (stream-ride.js): the ride from the world mockup, ridden by the
   user's own companion, drawn with Home's own canvas and renderer (one WebGL context), paying nothing. Holding her still opens
   her card; everywhere else a tap still pets her. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');
const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const sc = read('body-world-3d-scene.js'), bw = read('body-world-3d.js'), sr = read('stream-ride.js'), wh = read('world-home.js');
const ART = ['liquid', 'cell', 'bub1', 'bub2', 'bub3'].map(f => 'stream-ride/' + f + '.webp');

test('one canvas: the world lends its renderer, draws nothing and resizes nothing while lent, and takes it back drawn', () => {
    assert.match(sc, /let lentTo = false;\n    const sizeNow = renderer\.setSize\.bind\(renderer\);\n    renderer\.setSize = function \(w, h, u\) \{ if \(resting\) return; if \(lentTo\) return; return sizeNow\(w, h, u\); \};/);
    assert.match(sc, /idling = !!\(opts\.idle && opts\.idle\(\)\) \|\| lentTo;/, 'no world frames while lent');
    assert.match(sc, /return \{ size: \(w, h, pr\) => \{ renderer\.setPixelRatio\(pr\); sizeNow\(/, 'the ride sizes the canvas through the lend only');
    assert.match(sc, /lentTo = false;\n        try \{ renderer\.setRenderTarget\(null\); renderer\.autoClear = true; renderer\.setPixelRatio\(dpr\); sizeNow\(W, H, false\); \} catch \(e\) \{ \}\n        paintNow = true; sinceDraw = 1e9; acc = 0;\n        try \{ renderOnce\(\); \} catch \(e\) \{ \}/, 'its own size and sharpness again, drawn at once');
    assert.match(sc, /renderOnce, warm, get warmed\(\) \{ return warmed; \}, lend, get lent\(\) \{ return lentTo; \},/);
    assert.match(bw, /api\.lend = function \(host, o\) \{\n        if \(lent \|\| !host \|\| !world \|\| !canvas \|\| !world\.lend \|\| api\.state !== 'ready' \|\| api\.lost\) return null;/);
    assert.match(bw, /api\.unlend = function \(\) \{/);
    assert.match(bw, /stage\.classList\.add\('bw3-live'\);\n            \/\*[^\n]*\*\/\n            if \(lent && canvas && lent\.host\) lent\.host\.appendChild\(canvas\);/, 'a Home re-render hands the canvas straight back to the ride');
    assert.match(bw, /lent = \{ parent: canvas\.parentElement, next: canvas\.nextSibling, host: stay \? null : host, stay \};/, 'the lend remembers the ride layer (10 Dec: or that the canvas stays in Home\'s own stage)');
    assert.match(bw, /if \(!lent\) stage\.insertBefore\(canvas, stage\.firstChild\);\n        lastLay = '';/, 'attachHome neither');
    assert.match(bw, /if \(!lent && canvas\.parentElement !== back\) back\.appendChild\(canvas\);/, 'nor the backdrop');
    assert.match(bw, /if \(lent\) \{ setTimeout\(go, 3000\); return; \}/, 'no spirit-world compile in the middle of a ride');
    assert.match(bw, /lent = null; H\.classList\.remove\('bw3-lent'\);\n        world = null;/, 'a world that gives up forgets the lend');
    assert.ok(!/new T3\.WebGLRenderer|getContext\(['"]webgl/.test(sr), 'the ride never makes a renderer or context of its own');
});

test('a tap on the companion rides only on the stream Home; the hold still opens her card and a tap elsewhere still pets her', () => {
    const i = wh.indexOf("if (a === 'open' && sp.id === 'spBubble') {"), seg = wh.slice(i, i + 900);
    assert.ok(i > 0);
    const hold = seg.indexOf('if (st.lpOpened) { st.lpOpened = false; return; }'), ride = seg.indexOf('if (W.LowiStreamRide && W.LowiStreamRide.tap && W.LowiStreamRide.tap()) return;'), pet = seg.indexOf('pet(); return;');
    assert.ok(hold > 0 && ride > hold && pet > ride, 'after the hold check, before the pet');
    /* 27 Dec 2026: the gates are the same ones, but each now has a name, so a start that
       cannot happen can say which one it is (why()/whyOf; tests/race-live-20261227.test.cjs). Before: six expressions in canRide() */
    const cr = sr.slice(sr.indexOf('function whyOf('), sr.indexOf('function prepare('));
    for (const gate of ['rm: RM()', "home: H.classList.contains('wh-on')", "e.state !== 'ready' || !e.gl", 'lost: !!(a && a.lost)', 'lent: !!(a && a.lent && a.lent())', 'S.navOff && S.navOff()', 'stream: !!(l && l.on), water: !!(l && l.k > .9)', 'pano: !!homePano()']) assert.ok(cr.includes(gate), 'gate: ' + gate);
    assert.ok(cr.includes('function canRide(ignoreBusy) { return !why(ignoreBusy); }'), 'canRide is the same yes or no');
});

function load(env) {
    const els = {};
    const el = id => els[id] || (els[id] = { id, style: {}, hidden: false, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, setAttribute() {}, removeAttribute() {}, addEventListener() {}, appendChild() {}, querySelector: () => null, getBoundingClientRect: () => ({ left: 130, top: 320, width: 130, height: 130 }) });
    const H = { lang: env.lang || 'en', classList: { contains: c => c === 'wh-on' && env.whOn !== false, add() {}, remove() {}, toggle() {} } };
    const D = {
        documentElement: H, currentScript: { getAttribute: () => 'stream-ride.js?v=1' }, head: { appendChild() {} }, body: { appendChild() {} }, hidden: false,
        getElementById: id => (id === 'lrCss' ? null : el(id)), createElement: () => el('x' + Math.random()), querySelector: s => (/spBubble/.test(s) ? el('spBubble') : null), querySelectorAll: () => [],
        addEventListener() {}
    };
    let made = 0;
    function Img() { made++; } Object.defineProperty(Img.prototype, 'src', { set() {} });
    const W = {
        document: D, Image: Img, Promise, Math, Map, Float32Array, innerWidth: 390, innerHeight: 844, devicePixelRatio: 3, performance: { now: () => 0 },
        matchMedia: () => ({ matches: !!env.rm }), addEventListener() {}, setTimeout, clearTimeout, requestAnimationFrame: () => 1, cancelAnimationFrame() {},
        getComputedStyle: () => ({ visibility: 'visible', opacity: '1' }), console,
        LowiWorld3D: env.w3 === false ? undefined : { state: 'ready', renderer: {}, THREE: {}, lost: false, lend: () => null, unlend() {}, lent: () => !!env.lent },
        LowiHomeStream: { look: () => ({ on: env.stream !== false, k: env.k == null ? 1 : env.k }), pano: () => (env.pano === false ? null : { name: 'pano', tex: { front: {}, frontAux: {}, round: {}, roundAux: {} }, glsl: 'x', rest: () => ({}) }) },
        LowiGalaxyStill: { navOff: () => !!env.calm },
        LowiWorldHome: { mistyFaceArt: () => null }
    };
    W.window = W;
    /* 27 Dec 2026: what a start says goes to the app's toast (her bubble where she has one); env.mute = neither is there */
    const said = []; if (!env.mute) W.LowiR2 = { toast: t => { said.push(String(t)); } };
    vm.runInNewContext(sr, W);
    return { R: W.LowiStreamRide, images: () => made, said };
}

test('the gates: no ride in reduced motion, in Calm mode, without the 3D world, off the stream Home, mid pinch, while lent, or before Home\'s panorama is whole', async () => {
    assert.strictEqual(load({}).R.canRide(), true, 'stream Home, 3D world ready: rides');
    /* 27 Dec 2026: the gates still hold (canRide false, nothing loaded), but a tap is no
       longer always silent. What the person is doing elsewhere (another Home, pinched out, the canvas lent) leaves the tap hers, as
       before. What does not pass by itself (reduced motion, Calm mode) is said in one sentence, once; the next tap is hers again.
       What passes in a moment (the 3D world or Home's panorama still coming) is waited for. Before: tap() false for all of them. */
    for (const [why, env, name] of [['reduced motion', { rm: true }, 'motion'], ['Calm mode', { calm: true }, 'calm'], ['no 3D world', { w3: false }, 'loading'], ['not world-first Home', { whOn: false }, 'nohome'],
        ['stream not showing', { stream: false }, 'away'], ['pinched out', { k: .6 }, 'water'], ['canvas already lent', { lent: true }, 'lent']]) {
        const m = load(env);
        assert.strictEqual(m.R.canRide(), false, why);
        assert.strictEqual(m.R.why(), name, why + ' has a name');
        assert.strictEqual(m.images(), 0, why + ': nothing loaded');
    }
    for (const env of [{ whOn: false }, { stream: false }, { k: .6 }, { lent: true }]) {
        const m = load(env);
        assert.strictEqual(m.R.tap(), false, m.R.why() + ': the tap goes on to pet her');
        assert.deepStrictEqual(m.said, [], 'and nothing is said');
        assert.strictEqual(m.images(), 0);
    }
    for (const env of [{ rm: true }, { calm: true }]) {
        const m = load(env);
        assert.strictEqual(m.R.tap(), true, m.R.why() + ': the tap is answered');
        assert.strictEqual(m.said.length, 1, 'in one sentence');
        assert.ok(m.said[0].length > 30 && /settings/i.test(m.said[0]), 'that says what to do: ' + m.said[0]);
        assert.strictEqual(m.R.tap(), false, 'the next tap is hers again (a pet), not the same sentence');
        assert.strictEqual(m.said.length, 1);
        assert.strictEqual(m.images(), 0, 'nothing loaded');
        const quiet = load(Object.assign({ mute: true }, env));
        assert.strictEqual(quiet.R.tap(), false, 'with nowhere to say it, the tap is hers');
    }
    for (const env of [{ pano: false }, { w3: false }]) {
        const np = load(env);
        assert.strictEqual(np.R.tap(), true, 'still coming (Home\'s panorama, the 3D world): the ride takes the tap and waits');
        assert.strictEqual(np.R.tap(), true, 'a second tap changes nothing');
        assert.strictEqual(np.images(), 0, 'and nothing is loaded before it can start');
        await new Promise(r => setTimeout(r, 450));
        assert.deepStrictEqual(np.said, [], 'this page is not in front (no Home tab in this stand-in): the wait ends without a word and without a start');
        assert.strictEqual(np.R.look().busy, false);
    }
    const m = load({});
    assert.strictEqual(m.R.tap(), true, 'the ride takes the tap');
    assert.strictEqual(m.images(), 6, 'its own pictures start loading at once (his home is drawn from Home\'s own; no painted sky since the ride flies through the real galaxy)');
    assert.strictEqual(m.R.look().busy, true);
    assert.strictEqual(m.R.tap(), true, 'a second tap while it gets ready starts nothing more (27 Dec 2026: it answers true, the start is on its way; before: false, and the tap petted her under the loading game)');
    assert.strictEqual(m.images(), 6, 'nothing is loaded twice');
});

test('the rider is the user\'s own companion; only a finished ride pays, a little capped XP; every word in English, German and Spanish', () => {
    assert.ok(sr.includes('WH.mistyFaceArt()'), 'Home\'s own picture of her companion');
    assert.ok(!/jelly\.webp|art\/|ImageLoader|TextureLoader/.test(sr), 'no other creature, no mockup paths');
    assert.ok(!/LowiXP|award\(|addXp|addXP|sparks|wallet|LowiSun\.add|\.cap\(/.test(sr), 'no light, sparks or other currency is paid by a ride');
    /* 27 Dec 2026 (night, Emmanuel: a score that beats your own or lands in the game's top three takes points home): a second,
       bounded payment in the same ledger (ride-best, once a day; tests/ranking-one-20261227.test.cjs). Before: 1 */
    assert.strictEqual((sr.match(/awardWith\(/g) || []).length, 2, 'the game and its one bonus, both through the one ledger');
    assert.ok(sr.includes("B.awardWith(xp, TX.name + ' \u00b7 ' + res.score, 'ride', 'ride:' + day + ':' + (n + 1), { score: res.score }, true)") && !sr.includes('if (n >= 3) return') && sr.includes('const xp = clamp(20 + Math.round(res.score / 100), 20, 60) * way;'), 'a finished game pays 20 to 60 XP (1 Jan 2027; before: 2 to 20) times how it was played, as many a day as you play (27 Dec 2026, night; before: the first three a day), one eventId each');
    const src = sr.slice(sr.indexOf('function texts() {'), sr.indexOf('let TX = texts();'));
    const words = {};
    for (const l of ['en', 'de', 'es']) words[l] = vm.runInNewContext(src + '; texts()', { T: (en, de, es) => ({ en, de, es })[l] });
    for (const k of Object.keys(words.en)) {
        const v = l => (typeof words[l][k] === 'function' ? words[l][k](2) : words[l][k]);
        for (const l of ['en', 'de', 'es']) assert.ok(typeof v(l) === 'string' && v(l).trim(), k + '.' + l);
        assert.notStrictEqual(v('de'), v('en'), k + ' de'); assert.notStrictEqual(v('es'), v('en'), k + ' es');
    }
    assert.ok(/hint\(TX\.steer, 2\.6\)/.test(sr) && /hint\(TX\.jump, 2\.8, 'jump'\)/.test(sr) && /hint\(TX\.boost, 2\.6, 'boost'\)/.test(sr), 'the ride\'s hints are the translated ones');
});

test('a layer like the app\'s others: Android back and Escape leave it, the X is the app\'s one close button, the end card keeps its pills', () => {
    assert.ok(sr.includes("r.setAttribute('role', 'dialog'); r.setAttribute('aria-modal', 'true');"), 'back-swipe.js sends it Escape');
    assert.ok(sr.includes("if (k === 'Escape') { e.preventDefault(); e.stopPropagation(); hooks.exit(); return; }"));
    assert.ok(sr.includes('class="lr-pill lr-back" data-no-bx') && sr.includes('class="lr-pill go lr-again" data-no-bx'), 'bottom-close.js leaves the two pills in the card');
    assert.ok(sr.includes("u.root.setAttribute('aria-hidden', 'true'); u.end.classList.remove('on');"), 'leaving counts as closed at once');
    assert.ok(sr.includes("const l = a.lend(u.gl, { stay }); if (!l) { busy = false; return; }") && sr.includes('try { const a = w3(); if (a && a.unlend) a.unlend(); } catch (e) { }') && sr.includes('try { if (a && a.unlend) a.unlend(); } catch (e) { }'), 'borrowed and given back');
    assert.ok(sr.includes('on = true; step(0);'), 'the first picture is drawn before the layer shows');
});

test('it loads once after home-stream.js; its art is tracked, cached for offline and small', () => {
    const html = read('index.html');
    const tags = html.match(/<script src="stream-ride\.js\?v=[0-9-]+"><\/script>/g) || [];
    assert.strictEqual(tags.length, 1);
    assert.ok(html.indexOf('<script src="home-stream.js?v=') < html.indexOf('<script src="stream-ride.js?v='));
    const sw = read('sw.js');
    for (const f of ['stream-ride.js', 'stream-ride.css'].concat(ART)) assert.ok(sw.includes('"' + f + '"'), 'precached: ' + f);
    let tracked = '';
    try { tracked = execFileSync('git', ['ls-files', 'stream-ride'], { cwd: root, encoding: 'utf8' }); } catch (e) { tracked = ART.join('\n'); }
    let total = 0;
    for (const f of ART) { assert.ok(tracked.includes(f), 'published: ' + f); total += fs.statSync(path.join(root, f)).size; }
    assert.ok(total < 600 * 1024, 'ride art ' + Math.round(total / 1024) + ' KB');
    const css = read('stream-ride.css');
    assert.ok(css.includes('@media (prefers-reduced-motion: reduce)') && css.includes('#lwRide[hidden] { display: none !important; }'));
});
