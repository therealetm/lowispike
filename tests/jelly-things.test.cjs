/* jelly-things.js (10 Dec 2026, Emmanuel, on a small creator's channel he sent: "I want to recreate this channel but in our game ...
   an app that also basically is a content machine by simply being open"): her first thing, a pearl of light. She finds it, plays
   with it alone, and fetches it when you flick it. No reward, nothing leaves the phone. */
const test = require('node:test'); const assert = require('node:assert'); const fs = require('fs'); const path = require('path'); const vm = require('vm');
const G = require('../jelly-things.js'); const TALK = require('../jelly-talk.js'); const HOME = require('../jelly-home.js');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const P = G.P;
const fresh = (p, v) => ({ p: p || [0, 0.4, 0.12], v: v || [0, 0, 0], held: false, out: 0 });
const run = (o, s, e) => { for (let t = 0; t < s; t += 1 / 60) G.stepPearl(o, 1 / 60, e || { asp: 0.46, inView: true }); return o; };

test('what is kept is small and survives junk', () => {
    assert.deepStrictEqual(G.parse('not json'), { v: 1, got: {}, met: {}, n: {} });
    assert.deepStrictEqual(G.parse(null), { v: 1, got: {}, met: {}, n: {} });
    assert.deepStrictEqual(G.parse(JSON.stringify({ got: { pearl: '2026-12-10', bomb: 'x' }, met: { pearl: 7, other: 1 }, n: { pearl: 12.7 }, xp: 500 })), { v: 1, got: { pearl: '2026-12-10' }, met: { pearl: 1 }, n: { pearl: 12 } });
    assert.deepStrictEqual(G.parse(JSON.stringify({ got: { pearl: '<img>' }, met: { pearl: -1 }, n: { pearl: 1e99 } })).got, {}, 'a day is a day, nothing else');
    assert.strictEqual(G.parse(JSON.stringify({ n: { pearl: 1e99 } })).n.pearl, 1e6);
    assert.strictEqual(G.KEY, 'lowi.things.v1');
});
test('the pearl sinks slowly to where it rests and stays there', () => {
    const o = run(fresh([0.1, 0.5, 0.12]), 40);
    assert.ok(Math.abs(o.p[1] - P.REST_Y) < 0.03, 'rests at ' + o.p[1].toFixed(3));
    assert.ok(Math.hypot(o.v[0], o.v[1], o.v[2]) < 0.02, 'and is still');
    const a = fresh([0, 0.5, 0.12]); run(a, 1); assert.ok(a.p[1] < 0.5 && a.p[1] > 0.3, 'slowly: ' + a.p[1].toFixed(2));
});
test('pushed under, the water lifts it back; the bottom and the top of the picture send it back', () => {
    const o = run(fresh([0, -0.6, 0.12]), 20); assert.ok(Math.abs(o.p[1] - P.REST_Y) < 0.04, 'lifted back: ' + o.p[1].toFixed(3));
    const d = fresh([0, -0.5, 0.12], [0, -3, 0]); let low = 9; for (let i = 0; i < 240; i++) { G.stepPearl(d, 1 / 60, { asp: 0.46, inView: true }); low = Math.min(low, d.p[1]); }
    assert.ok(low >= P.FLOOR - 1e-9, 'never under the floor: ' + low);
    const u = fresh([0, 0.5, 0.12], [0, 3, 0]); let hi = -9; for (let i = 0; i < 240; i++) { G.stepPearl(u, 1 / 60, { asp: 0.46, inView: true }); hi = Math.max(hi, u.p[1]); }
    assert.ok(hi <= P.TOP + 1e-9, 'never over the top: ' + hi);
});
test('the sides of the picture send it back softly, on a phone and on a wide screen', () => {
    for (const asp of [0.46, 0.56, 1.6]) {
        const o = fresh([0, 0, 0.12], [2.5, 0, 0]); let mx = 0, back = false;
        for (let i = 0; i < 300; i++) { G.stepPearl(o, 1 / 60, { asp, inView: true }); mx = Math.max(mx, Math.abs(o.p[0])); if (o.v[0] < 0) back = true; }
        assert.ok(mx <= asp - P.PAD + 1e-9, 'stays inside at ' + asp + ': ' + mx); assert.ok(back || asp > 1, 'and comes back');
    }
});
test('while she carries it, it does not move by itself', () => {
    const o = fresh([0.1, 0.2, 0.1], [1, 1, 1]); o.held = true; G.stepPearl(o, 0.03, { asp: 0.46, inView: true });
    assert.deepStrictEqual(o.p, [0.1, 0.2, 0.1]); assert.deepStrictEqual(o.v, [0, 0, 0]);
});
test('you looked away: it waits, then drifts back in from the side it went out', () => {
    const o = fresh([6, -0.4, 0.12]);
    for (let i = 0; i < 60 * 2; i++) G.stepPearl(o, 1 / 60, { asp: 0.46, inView: false });
    assert.ok(o.p[0] > 5.9, 'it stays in the world while you look round');
    for (let i = 0; i < 60 * 12; i++) G.stepPearl(o, 1 / 60, { asp: 0.46, inView: Math.abs(o.p[0]) <= 0.46 + 0.25 });
    assert.ok(o.p[0] > 0 && o.p[0] <= 0.46 - P.PAD + 1e-9, 'back in view on the right: ' + o.p[0].toFixed(2));
});
test('she swims into it: it is pushed along her way, harder the faster she is, and not twice in the same moment', () => {
    const her = { p: [0, 0, 0.1], h: [1, 0, 0], tall: 0.34, speed: 0.3 };
    const o = fresh([0.15, 0, 0.12]); assert.strictEqual(G.bump(o, her, 10), true);
    assert.ok(o.v[0] > 0.3, 'along her way: ' + o.v[0].toFixed(2)); assert.ok(o.v[1] > 0, 'and a little up');
    assert.strictEqual(G.bump(o, her, 10.2), false, 'not again at once'); assert.strictEqual(G.bump(o, her, 10.6), true, 'again after half a second');
    const slow = fresh([0.15, 0, 0.12]), fast = fresh([0.15, 0, 0.12]);
    G.bump(slow, Object.assign({}, her, { speed: 0.05 }), 1); G.bump(fast, Object.assign({}, her, { speed: 0.9 }), 1);
    assert.ok(fast.v[0] > slow.v[0] * 1.8);
    assert.strictEqual(G.bump(fresh([0.6, 0, 0.12]), her, 1), false, 'too far');
    assert.strictEqual(G.bump(fresh([0.15, 0, 0.7]), her, 1), false, 'not at her depth');
    const held = fresh([0.15, 0, 0.12]); held.held = true; assert.strictEqual(G.bump(held, her, 1), false, 'not while she carries it');
    const big = { p: [0, 0, 0.1], h: [0, 1, 0], tall: 0.84, speed: 0.3 };
    assert.strictEqual(G.bump(fresh([0, 0.4, 0.12]), big, 1), true, 'a grown one reaches further');
    assert.strictEqual(G.bump(fresh([0, 0.4, 0.12]), her, 1), false);
});
test('your finger flicks it away from the touch, always a little upwards, always the same strength', () => {
    const speed = o => Math.hypot(o.v[0], o.v[1]);
    const l = G.flick(fresh(), [0.03, 0], rng(4)); assert.ok(l.v[0] > 0 && l.v[1] > 0, 'touched on its left: off to the right, and up');
    const r = G.flick(fresh(), [-0.03, 0], rng(4)); assert.ok(r.v[0] < 0 && r.v[1] > 0);
    const top = G.flick(fresh(), [0, -0.03], rng(4)); assert.ok(top.v[1] > 0, 'touched on top: still not straight down');
    for (let s = 1; s < 30; s++) { const c = G.flick(fresh(), [0, 0], rng(s)); assert.ok(c.v[1] > 0.3, 'on its middle: up'); assert.ok(Math.abs(speed(c) - P.FLICK) < 1e-9); }
    const h = fresh(); h.held = true; G.flick(h, [0.02, 0.02], rng(2)); assert.strictEqual(h.held, false, 'a flick takes it from her');
});
test('her first scene is finding it; after that never the same scene twice in a row', () => {
    assert.strictEqual(G.nextScene({ met: {} }, '', rng(3)), 'discover');
    assert.strictEqual(G.nextScene(null, 'chase', rng(3)), 'discover');
    const st = { met: { pearl: 1 } }, seen = new Set(); let last = '';
    const r = rng(11); for (let i = 0; i < 200; i++) { const s = G.nextScene(st, last, r); assert.notStrictEqual(s, last); assert.notStrictEqual(s, 'discover'); seen.add(s); last = s; }
    assert.deepStrictEqual([...seen].sort(), ['carry', 'chase', 'nudge']);
});
test('her breaks: about a minute apart, longer the longer nobody touches the screen, never endless', () => {
    assert.strictEqual(G.calm(0), 1); assert.strictEqual(G.calm(-5), 1); assert.ok(G.calm(150) > 1.9 && G.calm(150) < 2.1); assert.strictEqual(G.calm(1e6), G.T.CALM_MAX);
    for (let s = 1; s < 40; s++) { const g = G.gap(0, rng(s)); assert.ok(g >= G.T.GAP[0] && g <= G.T.GAP[1]); const long = G.gap(9999, rng(s)); assert.ok(long <= G.T.GAP[1] * G.T.CALM_MAX && long >= G.T.GAP[0] * G.T.CALM_MAX); }
    assert.ok(G.T.FIRST[1] <= 8, 'the first scene comes soon after the menu has gone');
});
test('small she speaks alien about it, with the feeling in the mark; grown she says a short sentence in EN, DE and ES', () => {
    const o = { skill: 0, lang: 'de', rnd: rng(5), alien: TALK.alien };
    assert.match(G.lineFor('discover', o), /^\p{Lu}\p{L}+\?$/u); assert.match(G.lineFor('moves', o), /^\p{Lu}\p{L}+ \p{L}+!\?$/u);
    assert.match(G.lineFor('fetch', o), /^\p{Lu}\p{L}+!$/u); assert.match(G.lineFor('nudge', Object.assign({}, o, { skill: 1 })), /^\p{Lu}\p{L}+\.$/u);
    for (const lang of ['en', 'de', 'es']) for (const kind of G.KINDS) {
        const list = G.LINES[lang][kind]; assert.ok(list.length >= 2, lang + ' ' + kind);
        for (const t of list) { assert.ok(Array.from(t).length <= 24, 'short: ' + t); assert.ok(!/[<>&]/.test(t)); }
        const said = G.lineFor(kind, { skill: 3, lang, rnd: rng(7) }); assert.ok(list.includes(said));
    }
    assert.deepStrictEqual(Object.keys(G.LINES.de), Object.keys(G.LINES.en)); assert.deepStrictEqual(Object.keys(G.LINES.es), Object.keys(G.LINES.en));
    assert.ok(G.LINES.en.moves.includes('Why does it move?') && G.LINES.de.moves.includes('Warum bewegt es sich?') && G.LINES.es.moves.includes('¿Por qué se mueve?'));
    assert.strictEqual(G.lineFor('discover', { skill: 3, lang: 'xx', rnd: () => 0 }), G.LINES.en.discover[0], 'an unknown language falls back to English');
});
test('she does not say the same line again while she has another one', () => {
    const r = rng(21); let recent = [];
    for (let i = 0; i < 60; i++) { const t = G.lineFor('nudge', { skill: 2, lang: 'en', rnd: r, recent }); assert.ok(recent.indexOf(t) < 0 || recent.length >= G.LINES.en.nudge.length, t); recent.push(t); if (recent.length > 3) recent.shift(); }
});
test('no health talk, no guilt, no reward in her sentences', () => {
    const all = ['en', 'de', 'es'].flatMap(l => G.KINDS.flatMap(k => G.LINES[l][k])).join(' ').toLowerCase();
    for (const w of ['xp', 'point', 'punkt', 'punto', 'calor', 'kalor', 'fasting', 'fasten', 'ayun', 'gluc', 'gluk', 'sugar', 'zucker', 'azúcar', 'weight', 'gewicht', 'peso', 'must', 'musst', 'debes', 'sad', 'traurig', 'triste', 'alone', 'allein', 'sola'])
        assert.ok(!new RegExp('(^|[^\\p{L}])' + w, 'u').test(all), w);
});

/* ---------- the whole thing in a made-up aquarium: she is led by the scene and swims where it sends her ---------- */
function aquarium(o) {
    o = o || {}; const store = Object.assign({}, o.store), lis = {}, marks = [], told = [], sounds = [], timers = [], props = []; let clock = 0, prop = null;   /* 10 Dec 2026: she has two things now (pearl, shell); prop stays the first one, the pearl */
    const her = { p: [0.05, 0.1, 0], h: [0, 1, 0], mode: 'rest', speed: 0, tall: o.tall || 0.34, form: o.form || 0 };
    const st = { on: true, awake: true, food: 0, pulled: false, play: null, woke: 0 };
    const ctx2d = new Proxy({}, { get: (t, k) => k === 'createRadialGradient' ? () => ({ addColorStop() { } }) : (typeof k === 'string' && /^(fillStyle|strokeStyle|lineWidth|globalCompositeOperation)$/.test(k) ? undefined : () => { }), set: () => true });
    const doc = { hidden: false, documentElement: { lang: o.lang || 'en', classList: { contains: c => (st.cls || '').split(' ').indexOf(c) >= 0 } }, createElement: () => ({ getContext: () => ctx2d, width: 0, height: 0 }), querySelector: () => null,
        addEventListener: (t, f) => { (lis[t] = lis[t] || []).push(f); } };
    const T3 = { SRGBColorSpace: 'srgb', CanvasTexture: function (img) { this.image = img; this.colorSpace = ''; }, SpriteMaterial: function (m) { Object.assign(this, m); },
        Sprite: function (m) { this.material = m; this.userData = {}; this.visible = false; this.renderOrder = 0; this.scale = { k: 0, set(a) { this.k = a; } }; this.position = { x: 0, y: 0, z: 0 }; } };
    const scene = { children: [], add(x) { this.children.push(x); } };
    const win = { document: doc, LowiWorld3D: { THREE: T3, scene }, LowiLang: { get: () => o.lang || 'en' },
        LowiCellJelly: { palette: () => ({ a: [0.7, 0.6, 1], b: [0.5, 0.9, 0.85], c: [1, 0.6, 0.9] }) }, LowiBirthCompanion: { get: () => ({ sign: 'pisces' }) },
        LowiJellyVoice: { play: k => { sounds.push(k); return true; } },
        LowiJellyTalk: { skill: TALK.skill, alien: TALK.alien, tell: t => { told.push({ t: clock, text: t }); return true; } },
        LowiJellyHome: { state: () => ({ on: st.on, form: her.form }), props: { add: x => { props.push(x); if (!prop) prop = x; return x; }, count: () => props.length },
            play: x => { st.play = x && x.to ? { p: x.to.slice(), want: x.want == null ? 0.6 : x.want, near: x.near || 0.08 } : null; }, mark: ch => marks.push({ t: clock, ch }), cheer() { marks.push({ t: clock, ch: 'cheer' }); }, awake: s => { st.woke = Math.max(st.woke, s); st.awake = true; st.wakes = (st.wakes | 0) + 1; },
            nap: s => { st.napped = s; st.awake = false; return true; }, ride: () => { st.rode = (st.rode | 0) + 1; return true; } } };
    const ctx = vm.createContext({ window: win, document: doc, localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } }, setTimeout: (f, ms) => { timers.push(f); }, console });
    vm.runInContext('Math.random = __r;', Object.assign(ctx, { __r: rng(o.seed || 7) }));
    /* 13 Dec 2026 (Emmanuel: "Mach die Muschel weg"): the shell is off at Home (SHELL_AT_HOME); the shell tests below switch it back on
       (shellOn) so its code stays tested for the day it comes back; the tests after them check the real file never shows it */
    const src = read('jelly-things.js'); vm.runInContext(o.shellOn ? src.replace('const SHELL_AT_HOME = false;', 'const SHELL_AT_HOME = true;') : src, ctx);
    const vw = { asp: o.asp || 0.46, r: { left: 0, top: 0, width: 390, height: 844 } };
    const toPx = (p, v) => [v.r.left + (p[0] / v.asp + 1) / 2 * v.r.width, v.r.top + (1 - p[1]) / 2 * v.r.height];
    const fromPx = (x, y, v) => [((x - v.r.left) / v.r.width * 2 - 1) * v.asp, 1 - (y - v.r.top) / v.r.height * 2, 0];
    const env = () => ({ vw, night: !!st.night, awake: st.awake, food: st.food, pulled: st.pulled, t: clock, toPx, fromPx, farScale: () => 1, spot: (p, out) => { out.x = p[0]; out.y = p[1]; out.z = p[2]; return { pos: out, hh: 1 }; }, her });
    /* she swims the way jelly-home leads her: towards the play target, as fast as it asks, her bell first */
    function step(s) {
        for (let t = 0; t < s; t += 1 / 30) {
            const dt = 1 / 30; clock += dt;
            if (st.play && st.awake && !st.food) {
                her.mode = 'play'; const to = [st.play.p[0] - her.p[0], st.play.p[1] - her.p[1], st.play.p[2] - her.p[2]], d = Math.hypot(to[0], to[1]);
                if (d > st.play.near && st.play.want > 0) { her.h = [to[0] / d, to[1] / d, 0]; her.speed = 0.15 + st.play.want * 0.5; const k = Math.min(d, her.speed * dt); her.p[0] += her.h[0] * k; her.p[1] += her.h[1] * k; } else her.speed = 0;
                her.p[2] += to[2] * Math.min(1, dt * 1.5);
            } else { her.mode = st.food ? 'eat' : !st.awake ? 'sleep' : 'rest'; her.speed = 0; }
            const e = env(); for (const x of props) x.tick(dt, e);
        }
    }
    const api = win.LowiJellyThings;
    return { step, st, her, prop: () => prop, shell: () => props[1], win, api, marks, told, sounds, store, scene, vw, toPx, fromPx, fire: (t, e) => (lis[t] || []).forEach(f => f(e)), now: () => clock, kept: () => JSON.parse(store['lowi.things.v1'] || '{}') };
}
test('the first time she is free, the pearl comes into her water, she notices it, asks, nudges it and is startled that it moves', () => {
    const a = aquarium({ seed: 3 }); assert.ok(a.prop(), 'the pearl is one of her things (LowiJellyHome.props)');
    a.step(2); assert.strictEqual(a.api.state().here, false, 'not before she has been free for a moment'); assert.strictEqual(a.api.state().shown, 0);
    a.step(40); const s = a.api.state();
    assert.strictEqual(s.met, 1); assert.strictEqual(s.here, true); assert.ok(s.shown > 0.8, "it is drawn (10 Dec 2026: fainter glass, at most 0.86)");
    const ch = a.marks.map(m => m.ch); assert.deepStrictEqual(ch.filter(c => c !== 'cheer'), ['!', '!?', '♥'], 'her marks in order: ' + ch.join(' '));
    assert.strictEqual(a.told.length, 2, 'two lines: what is it, and it moves');
    assert.match(a.told[0].text, /\?$/); assert.ok(G.LINES.en.moves.includes(a.told[1].text));   /* 1 Jan 2027: words from Level 1 on, no made-up sounds */
    assert.ok(a.told[0].t > a.marks[0].t && a.told[1].t > a.marks[1].t, 'the mark first, then her words');
    assert.ok(s.bumps >= 2, 'she nudged it: ' + s.bumps); assert.ok(a.sounds.includes('drop') && a.sounds.includes('bump'));
    assert.strictEqual(s.scene, '', 'and the scene is over'); assert.strictEqual(s.last, 'discover');
    assert.deepStrictEqual(Object.keys(a.kept()).sort(), ['got', 'met', 'n', 'v']); assert.match(a.kept().got.pearl, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(a.scene.children.length === 1 && a.scene.children[0].name === 'aq-pearl' && a.scene.children[0].userData.lwKeep && a.scene.children[0].userData.calmKeep, 'drawn in the world itself, kept through world travel and Calm');
});
test('grown she says it in words, in the language of the app', () => {
    const a = aquarium({ seed: 3, form: 3, tall: 0.6, lang: 'de' }); a.step(45);
    assert.ok(G.LINES.de.discover.includes(a.told[0].text), a.told[0].text); assert.ok(G.LINES.de.moves.includes(a.told[1].text), a.told[1].text);
});
test('after that she plays with it now and then, and takes longer breaks the longer she is left alone', () => {
    const a = aquarium({ seed: 5, store: { 'lowi.things.v1': JSON.stringify({ v: 1, got: { pearl: '2026-12-09' }, met: { pearl: 1 }, n: {} }) } });
    a.step(1); assert.strictEqual(a.api.state().here, true, 'she has it from the start'); assert.ok(a.api.state().shown > 0.8, "10 Dec 2026: fainter glass, at most 0.86");
    const seen = []; let cur = ''; const at = [];
    for (let i = 0; i < 60 * 14; i++) { a.step(1); const s = a.api.state().scene; if (s && s !== cur) { seen.push(s); at.push(a.now()); } cur = s; }
    assert.ok(seen.length >= 5 && seen.length <= 16, 'scenes in 14 minutes alone: ' + seen.length);
    assert.ok(seen.indexOf('discover') < 0, 'she finds it only once'); for (let i = 1; i < seen.length; i++) assert.notStrictEqual(seen[i], seen[i - 1]);
    assert.ok(at[0] <= 8, 'the first one soon: ' + at[0].toFixed(1));
    const gaps = at.slice(1).map((t, i) => t - at[i]); assert.ok(Math.min(...gaps) >= 30, 'never crowded: ' + Math.min(...gaps).toFixed(0)); assert.ok(gaps[gaps.length - 1] > gaps[0], 'calmer later: ' + gaps.map(g => g.toFixed(0)).join(' '));
    assert.ok(a.told.length >= 3, 'she says something about it'); assert.ok(a.api.state().bumps >= 3);
});
test('your finger on the pearl flicks it at once and she brings it back to where it was', () => {
    const a = aquarium({ seed: 9, store: { 'lowi.things.v1': JSON.stringify({ v: 1, got: { pearl: '2026-12-09' }, met: { pearl: 1 }, n: {} }) } });
    a.step(1.5); const p0 = a.api.state().p, q = a.toPx(p0, a.vw);
    assert.strictEqual(a.prop().hit(q[0] + 10, q[1] - 12, a.vw, a.toPx, () => 1), true, 'a finger near it is on it (44 px and more)');
    assert.strictEqual(a.prop().hit(q[0] + 80, q[1], a.vw, a.toPx, () => 1), false);
    a.prop().tap(q[0] + 10, q[1], a.vw, a.fromPx);
    const s1 = a.api.state(); assert.ok(Math.hypot(s1.v[0], s1.v[1]) > 0.9, 'it shoots off in the same instant'); assert.ok(s1.v[0] < 0, 'away from the finger');
    assert.ok(a.sounds.includes('flick')); assert.strictEqual(a.st.woke, 25, 'and she is awake for it');
    a.step(1); assert.strictEqual(a.api.state().scene, 'fetch'); assert.strictEqual(a.marks[0].ch, '!');
    let held = false; for (let i = 0; i < 300 && a.api.state().scene; i++) { a.step(0.1); if (a.api.state().held) held = true; }
    assert.ok(held, 'she carried it'); a.step(3);
    const s2 = a.api.state(); assert.strictEqual(s2.fetched, 1); assert.strictEqual(a.kept().n.pearl, 1);
    assert.ok(Math.hypot(s2.p[0] - p0[0], s2.p[1] - p0[1]) < 0.35, 'it is back near where it was: ' + s2.p.map(v => v.toFixed(2)));
    assert.strictEqual(a.told.length, 1, 'the first time she says so'); assert.ok(G.LINES.en.fetch.includes(a.told[0].text));
    for (let n = 2; n <= 3; n++) { const t = a.api.state().p, z = a.toPx(t, a.vw); a.prop().tap(z[0], z[1], a.vw, a.fromPx); for (let i = 0; i < 400 && (a.api.state().scene || a.api.state().fetchIn > 0); i++) a.step(0.1); assert.strictEqual(a.api.state().fetched, n); }
    assert.strictEqual(a.told.length, 1, 'not every time: a heart instead'); assert.ok(a.marks.filter(m => m.ch === '♥').length >= 2);
});
test('asleep, or with a crumb waiting, there is no scene; her own scene stops for your touch', () => {
    const met = { 'lowi.things.v1': JSON.stringify({ v: 1, got: { pearl: '2026-12-09' }, met: { pearl: 1 }, n: {} }) };
    const m = aquarium({ seed: 4, store: met }); m.st.awake = false; m.step(60); assert.strictEqual(m.api.state().scene, ''); assert.ok(m.api.state().shown > 0.5, 'the pearl stays in her water while she sleeps (30 Dec 2026: no menu it fades with)');
    m.st.awake = true; m.step(8); assert.ok(m.api.state().shown > 0.8, "10 Dec 2026: fainter glass"); assert.ok(m.api.state().scene || m.api.state().last, 'awake: she plays');
    const n = aquarium({ seed: 4, store: met }); n.st.awake = false; n.step(120); assert.strictEqual(n.api.state().scene, ''); assert.strictEqual(n.marks.length, 0, 'at night she sleeps');
    const f = aquarium({ seed: 4, store: met }); f.st.food = 2; f.step(60); assert.strictEqual(f.api.state().scene, '');
    const t = aquarium({ seed: 6, store: met }); for (let i = 0; i < 200 && !t.api.state().scene; i++) t.step(0.1);
    assert.ok(t.api.state().scene); t.fire('pointerdown', { clientX: 5, clientY: 5 }); assert.strictEqual(t.api.state().scene, '', 'a touch on the water: she stops her game for you');
    assert.strictEqual(t.st.play, null, 'and is led nowhere'); t.step(10); assert.strictEqual(t.api.state().scene, '', 'the next scene waits');
});
test('at night a finger on the pearl wakes her: she gets up at once, brings it back, and stays up until she has', () => {
    const a = aquarium({ seed: 9, store: { 'lowi.things.v1': JSON.stringify({ v: 1, got: { pearl: '2026-12-09' }, met: { pearl: 1 }, n: {} }) } });
    a.st.night = true; a.st.awake = false; a.step(90); assert.strictEqual(a.api.state().scene, '', 'asleep: no game'); assert.ok(a.api.state().shown > 0.8, "the pearl is there all night (10 Dec 2026: fainter glass)");
    const q = a.toPx(a.api.state().p, a.vw); a.prop().tap(q[0], q[1], a.vw, a.fromPx);
    assert.strictEqual(a.st.awake, true, 'the touch wakes her'); assert.strictEqual(a.st.woke, 25);
    a.step(1); assert.strictEqual(a.api.state().scene, 'fetch'); const before = a.st.wakes;
    for (let i = 0; i < 400 && a.api.state().scene; i++) a.step(0.1);
    assert.ok(a.st.wakes > before + 10, 'she is kept up while she brings it back'); assert.strictEqual(a.api.state().fetched, 1);
    const n = a.st.wakes; a.step(5); assert.strictEqual(a.st.wakes, n, 'and no longer: she may go back to sleep');
    /* her aquarium: woken for a thing she gets up at once, not at the end of her nap */
    /* 10 Dec 2026 (later): the same rule moved into wake(s), which also ends a nap she was sent to (jelly-talk.js "good night") */
    assert.match(read('jelly-home.js'), /function wake\(s\) \{ S\.woke = Math\.max\(S\.woke, \+s \|\| 25\); S\.nap = 0; if \(S\.mode === 'sleep'\) S\.left = 0; \}/); assert.match(read('jelly-home.js'), /awake: s => \{ wake\(s\); \}/);
});
test('away from Home the pearl is not drawn and her scene is over', () => {
    const a = aquarium({ seed: 6, store: { 'lowi.things.v1': JSON.stringify({ v: 1, got: { pearl: '2026-12-09' }, met: { pearl: 1 }, n: {} }) } });
    for (let i = 0; i < 200 && !a.api.state().scene; i++) a.step(0.1);
    a.prop().off(); assert.strictEqual(a.scene.children[0].visible, false); assert.strictEqual(a.api.state().scene, ''); assert.strictEqual(a.api.state().held, false);
});
test('the key P flicks it too', () => {
    const a = aquarium({ seed: 8, store: { 'lowi.things.v1': JSON.stringify({ v: 1, got: { pearl: '2026-12-09' }, met: { pearl: 1 }, n: {} }) } });
    a.step(1.5); a.fire('keydown', { key: 'p', target: { tagName: 'BODY' } }); assert.ok(Math.hypot(...a.api.state().v.slice(0, 2)) > 0.9);
    const b = aquarium({ seed: 8, store: { 'lowi.things.v1': JSON.stringify({ v: 1, got: { pearl: '2026-12-09' }, met: { pearl: 1 }, n: {} }) } });
    b.step(1.5); b.fire('keydown', { key: 'p', target: { tagName: 'INPUT' } }); assert.ok(Math.hypot(...b.api.state().v.slice(0, 2)) < 0.2, 'not while you type');
    const c = aquarium({ seed: 8, store: { 'lowi.things.v1': JSON.stringify({ v: 1, got: { pearl: '2026-12-09' }, met: { pearl: 1 }, n: {} }) } });
    c.step(1.5); c.st.cls = 'lr-on'; c.fire('keydown', { key: 'P', target: { tagName: 'BODY' } }); assert.ok(Math.hypot(...c.api.state().v.slice(0, 2)) < 0.2, 'not in the ride'); assert.ok(!c.sounds.includes('flick'));
    c.st.cls = ''; c.prop().off(); c.fire('keydown', { key: 'p', target: { tagName: 'BODY' } }); assert.ok(!c.sounds.includes('flick'), 'not while the pearl is out of sight');
});
/* ---------- what you say to her (jelly-talk.js "Say something"): each thing she understands is a scene ---------- */
const MET = { 'lowi.things.v1': JSON.stringify({ v: 1, got: { pearl: '2026-12-09' }, met: { pearl: 1 }, n: {} }) };
const until = (a, max) => { for (let i = 0; i < max * 10 && (a.api.state().scene || a.api.state().act); i++) a.step(0.1); };
test('"come here": half a breath later she swims to the front of her water, and answers there', () => {
    const a = aquarium({ seed: 3, store: MET }); a.step(1.5); a.her.p = [0.3, 0.3, 0.4];
    assert.strictEqual(a.api.act('come', { line: 'Coming!' }), true); assert.strictEqual(a.api.state().act, 'come', 'not in the same instant: your line shows first');
    a.step(0.6); assert.strictEqual(a.api.state().scene, 'act:come'); assert.strictEqual(a.marks[0].ch, '!');
    until(a, 30); assert.strictEqual(a.api.state().scene, '');
    assert.ok(Math.abs(a.her.p[0]) < 0.15 && Math.abs(a.her.p[1] + 0.06) < 0.15 && a.her.p[2] < -0.2, 'close to you: ' + a.her.p.map(v => v.toFixed(2)));
    assert.deepStrictEqual(a.told.map(t => t.text), ['Coming!'], 'her answer, once'); assert.ok(a.marks.some(m => m.ch === 'cheer'));
});
test('"dance": a note, her answer, one round on a small ring with a twirl at every step, and a heart', () => {
    const a = aquarium({ seed: 3, store: MET }); a.step(1.5); const p0 = a.her.p.slice(); let far = 0, ok = a.api.act('dance', { line: 'Look, I dance!' }); assert.ok(ok);
    for (let i = 0; i < 400 && (a.api.state().scene || a.api.state().act); i++) { a.step(0.1); far = Math.max(far, Math.hypot(a.her.p[0] - p0[0], a.her.p[1] - p0[1])); }
    const ch = a.marks.map(m => m.ch); assert.strictEqual(ch[0], '♪'); assert.strictEqual(ch[ch.length - 1], '♥'); assert.strictEqual(ch.filter(c => c === 'cheer').length, 6);
    assert.ok(far > 0.12 && far < 0.4, 'a small ring, not a trip: ' + far.toFixed(2)); assert.ok(Math.hypot(a.her.p[0] - p0[0], a.her.p[1] - p0[1]) < 0.12, 'and she ends where she began');
    assert.strictEqual(a.told[0].text, 'Look, I dance!');
});
test('"good night" sends her to a nap, "let\'s go" into the stream, "bring your pearl" brings it to you', () => {
    const n = aquarium({ seed: 3, store: MET }); n.step(1.5); n.api.act('nap', { line: 'Good night.' }); n.step(4);
    assert.strictEqual(n.st.napped, 30); assert.strictEqual(n.told[0].text, 'Good night.', 'she says it first'); assert.strictEqual(n.api.state().scene, '');
    n.step(60); assert.strictEqual(n.api.state().scene, '', 'asleep: no game of her own');
    const r = aquarium({ seed: 3, store: MET }); r.step(1.5); r.api.act('ride', { line: 'To the stream!' }); r.step(3); assert.strictEqual(r.st.rode, 1); assert.strictEqual(r.told[0].text, 'To the stream!');
    const b = aquarium({ seed: 3, store: MET }); b.step(1.5); b.api.act('pearl', { line: 'Catch!' }); let held = false;
    let pp = null; for (let i = 0; i < 400 && (b.api.state().scene || b.api.state().act); i++) { b.step(0.1); if (b.api.state().held) { held = true; pp = b.api.state().p; } }
    assert.ok(held, 'she carried it'); assert.ok(Math.abs(pp[0]) < 0.25 && pp[2] < -0.1, 'she let it go in front, near you: ' + pp.map(v => v.toFixed(2)));
    assert.strictEqual(b.told[0].text, 'Catch!'); assert.strictEqual(b.api.state().fetched, 0, 'not counted as a fetch');
});
test('she sings with her own voice; what she does not understand she listens to with a "?"', () => {
    const s = aquarium({ seed: 3, store: MET }); s.step(1.5); s.sounds.length = 0; s.api.act('sing', { line: 'La la laaa!' }); until(s, 20);
    assert.ok(s.sounds.filter(k => k === 'talk').length === 2, 'two little tunes: ' + s.sounds.join(' ')); assert.deepStrictEqual(s.marks.map(m => m.ch), ['♪', '♪']);
    const l = aquarium({ seed: 3, store: MET }); l.step(1.5); l.api.act('listen', { line: 'ba... bana-nas?' }); until(l, 10);
    assert.deepStrictEqual(l.marks.map(m => m.ch), ['?']); assert.strictEqual(l.told[0].text, 'ba... bana-nas?');
    const w = aquarium({ seed: 3 }); w.st.awake = false; w.step(1); w.st.awake = true; w.step(0.2);   /* she has no pearl yet */
    assert.strictEqual(w.api.state().here, false); w.api.act('pearl', { line: 'Mi?' }); w.step(0.6); assert.strictEqual(w.marks[0].ch, '?', 'asked for a pearl she has not met: she only listens');
});
test('every thing she understands has a scene; she acts only while she is free; a touch on the water stops it', () => {
    const a = aquarium({ seed: 3, store: MET }); a.step(1.5);
    for (const id of TALK.ACT_IDS.concat(['listen'])) assert.ok(a.api.acts().includes(id), id);
    assert.strictEqual(a.api.act('fly-to-the-moon', {}), false);
    a.st.pulled = true; a.step(0.2); assert.strictEqual(a.api.act('come', {}), false, 'pulled into the ride'); a.st.pulled = false; a.step(0.2);
    a.st.awake = false; a.step(0.2); assert.strictEqual(a.api.act('come', {}), false, 'asleep'); a.st.awake = true;
    a.st.food = 1; a.step(0.2); assert.strictEqual(a.api.act('come', {}), false, 'a crumb first'); a.st.food = 0; a.step(0.2);
    a.api.scene('chase'); a.step(0.5); assert.strictEqual(a.api.state().scene, 'chase'); assert.strictEqual(a.api.act('up', { line: 'Up!' }), true); assert.strictEqual(a.api.state().scene, '', 'what you ask comes before her own game');
    a.step(0.6); assert.strictEqual(a.api.state().scene, 'act:up'); a.fire('pointerdown', { clientX: 5, clientY: 5 }); assert.strictEqual(a.api.state().scene, '', 'your touch stops it'); assert.strictEqual(a.st.play, null);
    const src = read('jelly-things.js'); assert.match(src, /act, acts: \(\) => Object\.keys\(ACT\)/);
});
test('her aquarium leads her to it: a scene is a mode of its own, after food and sleep', () => {
    assert.strictEqual(HOME.decide({ mode: 'rest', food: 0, play: true }).mode, 'play');
    assert.strictEqual(HOME.decide({ mode: 'rest', food: 2, play: true }).mode, 'eat', 'a crumb first');
    assert.strictEqual(HOME.decide({ mode: 'rest', food: 0, night: true, play: true }).mode, 'sleep', 'at night she sleeps');
    assert.strictEqual(HOME.decide({ mode: 'rest', food: 0, night: true, woke: 20, play: true }).mode, 'play', 'unless you woke her');
    assert.strictEqual(HOME.decide({ mode: 'rest', food: 0, holo: true, play: true }).mode, 'play', 'no menu comes before it (30 Dec 2026)');
    assert.strictEqual(HOME.decide({ mode: 'play', food: 0 }).mode, 'wander', 'the scene is over: she swims on');
});
test('wired: loaded with her, cached offline, drawn by her aquarium, said in her bubble', () => {
    const src = read('jelly-things.js'), home = read('jelly-home.js'), talk = read('jelly-talk.js');
    assert.ok(read('apple-ui.js').includes("'jelly-home.js','jelly-voice.js','jelly-talk.js','jelly-things.js'"));
    assert.ok(read('sw.js').includes('"jelly-things.js"'));
    assert.match(home, /props: \{ add:/); assert.match(home, /play: o => \{/); assert.match(home, /mark: ch => \{/);
    assert.match(home, /for \(const o of S\.props\) \{ try \{ o\.tick\(dt, env\)/, 'one call a frame, after she is placed');
    assert.match(home, /S\.props\.forEach\(o => \{ if \(o\.p\) o\.p = turnPoint\(/, 'you look round: her things stay where they are in the world');
    assert.match(home, /function propsOff\(\)/); assert.match(home, /if \(H\.classList\.contains\('lr-on'\) \|\| H\.classList\.contains\('lr-wait'\)\) propsOff\(\);/, 'the ride takes her: her things are out of sight in that very frame'); assert.match(home, /o\.tap\(e\.clientX, e\.clientY, vw, fromPx\)/, 'a finger on a thing answers at once, before the crumb and its wait');
    assert.match(talk, /function tell\(text, ms\)/); assert.match(talk, /W\.LowiJellyTalk = Object\.assign\(\{ say: \(\) => !!speak\(\), tell, teach,/);
    assert.match(src, /lwKeep = true/); assert.match(src, /depthTest: false/);
    for (const k of ['bump', 'flick']) assert.ok(require('../jelly-voice.js').KINDS.includes(k), k);
});
test('no reward, nothing leaves the phone, nothing but her own bubble writes text', () => {
    const src = read('jelly-things.js');
    assert.ok(!/addXP|addXp|awardXp|LowiXP|ledger|S\.xp|xp-tap|care-sent/.test(src), 'taps never pay');
    assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon|supabase|WebSocket|navigator\.share/.test(src), 'nothing is sent');
    assert.ok(!/innerHTML|insertAdjacentHTML|document\.write/.test(src), 'no markup from data');
    assert.deepStrictEqual([...new Set(src.match(/'lowi[.\w]+'/g))], ["'lowi.things.v1'"], 'one key of its own');
});

/* ---------- her second thing: the music shell (10 Dec 2026, DECISIONS.md "a new thing on a healthy day") ---------- */
test('shell: it comes on a later day than the pearl, once she knows the pearl, on a day you did something healthy', () => {
    assert.strictEqual(G.due(null, '2026-12-10', true), 'pearl'); assert.strictEqual(G.due({ got: {}, met: {} }, '2026-12-10', false), 'pearl', 'the pearl needs nothing');
    const st = { got: { pearl: '2026-12-09' }, met: { pearl: 1 } };
    assert.strictEqual(G.due(st, '2026-12-10', true), 'shell');
    assert.strictEqual(G.due(st, '2026-12-10', false), '', 'not without something healthy that day');
    assert.strictEqual(G.due(st, '2026-12-09', true), '', 'not on the pearl\'s own day: one new thing a day');
    assert.strictEqual(G.due(st, '2026-12-08', true), ''); assert.strictEqual(G.due(st, 'soon', true), ''); assert.strictEqual(G.due(st, '', true), '');
    assert.strictEqual(G.due({ got: { pearl: '2026-12-09' }, met: {} }, '2026-12-10', true), '', 'not before she has found the pearl');
    assert.strictEqual(G.due({ got: { pearl: '2026-12-09', shell: '2026-12-10' }, met: { pearl: 1 } }, '2026-12-11', true), '', 'it comes once');
});
test('shell: what is kept about it, and junk is dropped', () => {
    assert.deepStrictEqual(G.IDS, ['pearl', 'shell']);
    const st = G.parse(JSON.stringify({ got: { shell: '2026-12-10', pearl: 'x', bomb: '2026-12-10' }, met: { shell: 3 }, n: { shell: -1 } }));
    assert.deepStrictEqual(st, { v: 1, got: { shell: '2026-12-10' }, met: { shell: 1 }, n: {} });
});
test('shell: it lies on the floor left of the middle, inside the picture on every phone', () => {
    for (const asp of [0.3, 0.38, 0.46, 0.56, 0.8, 1.7]) { const p = G.shellSpot(asp); assert.ok(p[0] < 0 && p[0] >= -0.34 && -p[0] + G.SH.R < Math.max(asp, 0.2), 'asp ' + asp + ': ' + p[0]); assert.strictEqual(p[1], G.SH.Y); }
    assert.ok(G.SH.Y > G.P.FLOOR && G.SH.Y < G.P.REST_Y + 0.05); assert.ok(isFinite(G.shellSpot(NaN)[0]));
});
test('shell: its tunes stay on her five-note ladder and wrap', () => {
    const V = require('../jelly-voice.js'); assert.ok(V.KINDS.includes('note'));
    assert.ok(G.TUNES.length >= 5); for (const t of G.TUNES) { assert.ok(t.length >= 4 && t.length <= 7); for (const n of t) assert.ok(Number.isInteger(n) && n >= 0 && n <= 6); }
    assert.strictEqual(G.noteOf(0, 0), G.TUNES[0][0]); assert.strictEqual(G.noteOf(0, G.TUNES[0].length), G.TUNES[0][0]); assert.strictEqual(G.noteOf(G.TUNES.length, 1), G.TUNES[0][1]); assert.strictEqual(G.noteOf(-1, -1), G.TUNES[G.TUNES.length - 1].slice(-1)[0]);
    for (let n = -9; n < 20; n++) { const ph = V.phrase('note', 3, n); assert.strictEqual(ph.length, 1); assert.ok(ph[0].f0 === ph[0].f1 && ph[0].f0 >= 200 && ph[0].f0 <= 1800 && ph[0].d <= 0.6 && ph[0].a <= 0.4, 'a soft steady note: ' + ph[0].f0); }
    assert.deepStrictEqual(V.phrase('note', 0, 2), V.phrase('note', 5, 2), 'the shell sounds the same whatever her form');
});
test('shell: her bell on it rings it once per beat, not from afar, not through the depth of the water', () => {
    const o = { p: [0, -0.5, 0.16], bumpAt: -9 }, her = { p: [0, -0.5 - 0.34 * 0.25, 0.16], h: [0, 1, 0], tall: 0.34 };
    assert.strictEqual(G.touch(o, her, 1), true); assert.strictEqual(G.touch(o, her, 1.2), false, 'not twice in one beat'); assert.strictEqual(G.touch(o, her, 1 + G.SH.GAP + 0.01), true);
    assert.strictEqual(G.touch({ p: [0.4, -0.5, 0.16], bumpAt: -9 }, her, 5), false); assert.strictEqual(G.touch({ p: [0, -0.5, 0.9], bumpAt: -9 }, her, 5), false);
});
test('shell: with the shell coming she finds it next; once she knows it, it joins her play and never twice in a row', () => {
    const st = { got: { pearl: '2026-12-09' }, met: { pearl: 1 } };
    assert.strictEqual(G.nextScene(st, 'nudge', rng(3), 'shell'), 'shell:find');
    assert.strictEqual(G.nextScene({ got: { pearl: 'a', shell: 'b' }, met: { pearl: 1 } }, '', rng(3)), 'shell:find', 'a discovery that was interrupted is finished');
    const both = { got: { pearl: 'a', shell: 'b' }, met: { pearl: 1, shell: 1 } }, seen = new Set(); let last = ''; const r = rng(5);
    for (let i = 0; i < 300; i++) { const s = G.nextScene(both, last, r); assert.notStrictEqual(s, last); seen.add(s); last = s; }
    for (const s of ['nudge', 'chase', 'carry', 'shell:tune', 'shell:duet']) assert.ok(seen.has(s), s); assert.ok(!seen.has('shell:find') && !seen.has('discover'));
    const only = new Set(); for (let i = 0; i < 100; i++) only.add(G.nextScene(st, '', r)); assert.ok(![...only].some(s => /shell/.test(s)), 'no shell scenes before it has come');
});
test('shell: her lines about it in EN, DE and ES; small she says it in her own language', () => {
    for (const k of ['shellFind', 'sings', 'tune', 'duet']) { assert.ok(G.KINDS.includes(k)); for (const l of ['en', 'de', 'es']) assert.ok(G.LINES[l][k].length >= 2, l + k); }
    assert.match(G.lineFor('shellFind', { skill: 0, alien: () => 'lu' }), /^Lu\?$/); assert.match(G.lineFor('sings', { skill: 0, alien: () => 'lu' }), /!\?$/); assert.match(G.lineFor('tune', { skill: 1, alien: () => 'la' }), /^La la!$/);
    assert.ok(G.LINES.de.sings.includes('Sie singt!') && G.LINES.es.sings.includes('¡Canta!'));
});
/* the pearl is known since yesterday; today something healthy was done */
const withPearl = o => aquarium(Object.assign({ shellOn: true, store: { 'lowi.things.v1': JSON.stringify({ v: 1, got: { pearl: '2020-01-01' }, met: { pearl: 1 } }) } }, o));
test('shell: on a healthy day it sinks into her water, she finds it, rings it and is startled that it sings', () => {
    const a = withPearl({ seed: 5, form: 4, lang: 'en' }); a.win.LowiSun = { live: () => ({ raw: 3 }) };
    a.step(1); assert.strictEqual(a.api.state().shell.here, false); assert.strictEqual(a.scene.children.length, 1, 'nothing of it exists before it has come');
    let t = 0; while (!a.api.state().shell.here && t < 200) { a.step(1); t++; } assert.ok(a.api.state().shell.here && t <= 12, 'it came after ' + t + ' s: a new thing does not wait for her next long break');
    assert.strictEqual(a.api.state().scene, 'shell:find'); assert.ok(a.sounds.includes('drop'));
    a.step(45); const s = a.api.state();
    assert.strictEqual(s.scene, '', 'the scene is over'); assert.strictEqual(s.last, 'shell:find'); assert.strictEqual(s.shell.met, 1); assert.strictEqual(s.shell.fall, false); assert.ok(Math.abs(s.shell.p[1] - G.SH.Y) < 1e-6, 'it lies on the floor');
    assert.ok(s.shell.notes >= 3, 'she rang it: ' + s.shell.notes); assert.ok(a.sounds.filter(k => k === 'note').length >= 3);
    const said = a.told.map(x => x.text); assert.ok(said.some(x => G.LINES.en.shellFind.includes(x)), said.join('|')); assert.ok(said.some(x => G.LINES.en.sings.includes(x)), said.join('|'));
    const ch = a.marks.map(m => m.ch).filter(c => c !== 'cheer'); assert.deepStrictEqual(ch.slice(-3), ['!', '!?', '♥'], ch.join(' '));
    assert.match(a.kept().got.shell, /^\d{4}-\d{2}-\d{2}$/); assert.strictEqual(a.kept().met.shell, 1);
    assert.ok(a.scene.children.some(x => x.name === 'aq-shell' && x.userData.lwKeep && x.userData.calmKeep));
    assert.strictEqual(a.shell().sp.material.opacity > 0.9, true);
});
test('shell: without something healthy today it does not come; the pearl goes on as before', () => {
    const a = withPearl({ seed: 5 }); a.win.LowiSun = { live: () => ({ raw: 0 }) };
    a.step(400); assert.strictEqual(a.api.state().shell.here, false); assert.strictEqual(a.kept().got.shell, undefined); assert.ok(['nudge', 'chase', 'carry'].includes(a.api.state().last), a.api.state().last);
    const b = withPearl({ seed: 5 }); b.step(400); assert.strictEqual(b.api.state().shell.here, false, 'and not when the day\'s sun cannot be read');
});
const withBoth = o => aquarium(Object.assign({ shellOn: true, store: { 'lowi.things.v1': JSON.stringify({ v: 1, got: { pearl: '2020-01-01', shell: '2020-01-02' }, met: { pearl: 1, shell: 1 } }) } }, o));
test('shell: your finger rings it at once, note after note; play three and she comes, dances and sings back', () => {
    const a = withBoth({ seed: 9 }); a.step(1); const sh = a.shell(), q = a.toPx(a.api.state().shell.p, a.vw);
    assert.ok(a.api.state().shell.here && a.api.state().shell.shown > 0.9, 'it is there from the start');
    assert.strictEqual(sh.hit(q[0], q[1], a.vw, a.toPx, () => 1), true); assert.strictEqual(sh.hit(q[0] + 120, q[1] - 200, a.vw, a.toPx, () => 1), false);
    const before = a.sounds.filter(k => k === 'note').length;
    for (let i = 0; i < 3; i++) { a.fire('pointerdown', { clientX: q[0], clientY: q[1] }); sh.tap(q[0], q[1], a.vw, a.fromPx); a.step(0.3); }
    assert.strictEqual(a.sounds.filter(k => k === 'note').length - before, 3, 'one note per tap'); assert.strictEqual(a.api.state().shell.notes, 3);
    a.step(G.SH.AFTER + 0.2); assert.strictEqual(a.api.state().scene, 'shell:heard');
    a.step(20); assert.strictEqual(a.api.state().last, 'shell:heard'); const ch = a.marks.map(m => m.ch); assert.ok(ch.includes('♪') && ch.includes('♥') && ch.includes('cheer'), ch.join(' ')); assert.ok(a.sounds.includes('talk'), 'she sings back');
    const c = withBoth({ seed: 9 }); c.step(1); const s2 = c.shell(); s2.tap(q[0], q[1], c.vw, c.fromPx); c.step(G.SH.AFTER + 0.5); assert.strictEqual(c.api.state().scene, '', 'one note is not yet a tune');
    assert.ok(!Object.keys(a.store).some(k => /xp|ledger/i.test(k)), 'no reward');
    /* plankton drifted by while you played: she eats first, then she answers */
    const d = withBoth({ seed: 9 }); d.step(1); const s3 = d.shell(); d.st.food = 3; for (let i = 0; i < 3; i++) { s3.tap(q[0], q[1], d.vw, d.fromPx); d.step(0.3); }
    d.step(4); assert.strictEqual(d.api.state().scene, '', 'not while she eats'); d.st.food = 0; d.step(0.2); assert.strictEqual(d.api.state().scene, 'shell:heard');
});
test('shell: left alone she plays a tune on it now and then; it is silent when she only swims past', () => {
    const a = withBoth({ seed: 4, form: 4 }); a.step(1); a.api.scene('shell:tune'); a.step(30);
    assert.strictEqual(a.api.state().last, 'shell:tune'); assert.ok(a.api.state().shell.notes >= 4, 'a whole tune: ' + a.api.state().shell.notes); assert.ok(a.marks.some(m => m.ch === '♪'));
    assert.ok(a.told.some(x => G.LINES.en.tune.includes(x.text)));
    const n = a.api.state().shell.notes; const p = a.api.state().shell.p; a.her.p = [p[0], p[1] - 0.05, p[2]]; a.step(3);
    assert.strictEqual(a.api.state().shell.notes, n, 'only a nudge of hers in a scene rings it');
    const b = withBoth({ seed: 4 }); b.step(1); b.api.scene('shell:duet'); b.step(30); assert.strictEqual(b.api.state().last, 'shell:duet'); assert.ok(b.api.state().shell.notes >= 3 && b.sounds.includes('talk'));
});
test('shell: "sing" or "play your shell": with her shell she plays its tune and sings along; without it she sings alone', () => {
    const a = withBoth({ seed: 6, form: 4 }); a.step(1); assert.strictEqual(a.api.act('sing', { line: 'La la laaa!' }), true); a.step(25);
    assert.strictEqual(a.api.state().last, 'act:sing'); assert.ok(a.api.state().shell.notes >= 4, 'the whole tune: ' + a.api.state().shell.notes); assert.ok(a.sounds.includes('talk'), 'and her own voice');
    assert.ok(a.told.some(x => x.text === 'La la laaa!')); assert.ok(a.marks.filter(m => m.ch === '♪').length >= 2);
    const b = aquarium({ seed: 6, shellOn: true, store: { 'lowi.things.v1': JSON.stringify({ v: 1, got: { pearl: '2020-01-01' }, met: { pearl: 1 } }) } }); b.step(1); b.api.act('sing', { line: 'La!' }); b.step(12);
    assert.strictEqual(b.api.state().last, 'act:sing'); assert.strictEqual(b.api.state().shell.notes, 0); assert.ok(b.sounds.includes('talk'));
});
test('shell: under her water while Home shows; nothing is sent and the day\'s sun is only read', () => {
    /* changed 30 Dec 2026: the menu around her (and her glass bubble) is gone (owner: "the bubble stuff ... shouldn't even be in the code anymore") */
    const a = withBoth({ seed: 2 }); a.step(2.5); assert.ok(a.api.state().shell.shown > 0.5);
    assert.ok(!/e\.holo/.test(read('jelly-things.js')));
    const src = read('jelly-things.js'); assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon|supabase|addXP|LowiXP/.test(src)); assert.match(src, /W\.LowiSun\.live\(\)/);
    assert.match(src, /j\.props\.add\(pearl\); if \(SHELL_AT_HOME\) j\.props\.add\(shell\)/);
});
/* 13 Dec 2026 (Emmanuel: "Und warum ist er eine Muschel? ... Mach die Muschel weg. Die macht auch gar keinen Sinn."): the shell is
   never shown at Home. What is kept about it stays harmless: someone who already had it simply does not see it any more. */
test('13 Dec: the shell is off at Home: never one of her things, it never comes, no scene of hers uses it', () => {
    assert.strictEqual(G.SHELL_AT_HOME, false);
    const a = aquarium({ seed: 5, form: 4, store: { 'lowi.things.v1': JSON.stringify({ v: 1, got: { pearl: '2020-01-01' }, met: { pearl: 1 } }) } }); a.win.LowiSun = { live: () => ({ raw: 3 }) };
    a.step(1); assert.strictEqual(a.shell(), undefined, 'only the pearl is in her water');
    a.step(300); const s = a.api.state(); assert.strictEqual(s.shell.here, false); assert.strictEqual(s.coming, ''); assert.strictEqual(a.kept().got.shell, undefined, 'it does not come on a healthy day');
    assert.ok(!a.scene.children.some(x => x.name === 'aq-shell'), 'nothing of it is drawn'); assert.ok(!/shell/.test(s.last), s.last);
    assert.strictEqual(a.api.bring('shell'), false, 'not even on request');
});
test('13 Dec: someone who already had the shell does not see it; her scenes and "sing" go on without it', () => {
    const a = aquarium({ seed: 4, form: 4, store: { 'lowi.things.v1': JSON.stringify({ v: 1, got: { pearl: '2020-01-01', shell: '2020-01-02' }, met: { pearl: 1, shell: 1 } }) } });
    a.step(1); assert.strictEqual(a.shell(), undefined); assert.strictEqual(a.api.scene('shell:tune'), false); assert.strictEqual(a.api.scene('shell:duet'), false);
    const seen = new Set(); for (let i = 0; i < 6; i++) { a.step(120); seen.add(a.api.state().last); } assert.ok(![...seen].some(x => /shell/.test(x)), [...seen].join(' '));
    assert.strictEqual(a.api.act('sing', { line: 'La!' }), true); a.step(15); assert.strictEqual(a.api.state().last, 'act:sing'); assert.strictEqual(a.api.state().shell.notes, 0, 'she sings with her own voice');
    assert.deepStrictEqual(a.kept().got.shell, '2020-01-02', 'what was kept stays as it was');
    const b = aquarium({ seed: 4, store: { 'lowi.things.v1': JSON.stringify({ v: 1, got: { pearl: '2020-01-01', shell: '2020-01-02' }, met: { pearl: 1 } }) } }); b.step(30); assert.notStrictEqual(b.api.state().scene, 'shell:find', 'an unfinished find is not finished either');
});
/* 15 Dec 2026 (the owner's screenshots: a big glass bubble sat on her tentacles; tests/ask-one-field-20261215.test.cjs): her pearl
   draws behind her body wherever it floats. Until then it drew at 71, over her, whenever it was nearer to you than her. And while she
   carries it (the owner the same day: "She's carrying air ... She should hold it on top of her head where I can see it, just not over
   her face") it rides on her crown, above her outline, lit and a little bigger. */
test('her pearl never covers her: behind her body (70) in front of her and behind her; on her crown, seen whole, while she carries it', () => {
    const a = aquarium({ seed: 5, store: { 'lowi.things.v1': JSON.stringify({ v: 1, got: { pearl: '2026-12-09' }, met: { pearl: 1 }, n: {} }) } });
    a.step(1); const sp = a.scene.children.find(c => c.name === 'aq-pearl'); assert.ok(sp && sp.visible, 'the pearl is drawn');
    for (const z of [0.6, -0.25, 0.12]) {
        a.her.p[2] = z; a.step(2); const s = a.api.state();
        assert.strictEqual(sp.renderOrder, G.BEHIND, 'her at depth ' + z + ', the pearl at ' + s.p[2].toFixed(2)); assert.ok(sp.renderOrder < 70);
        assert.strictEqual(s.ro, G.BEHIND); assert.ok(s.px && s.px.r > 0 && isFinite(s.px.x) && isFinite(s.px.y), 'where it is on screen (walks)');
    }
    const quiet = sp.material.map; assert.ok(quiet, 'its quiet glass in the water');
    assert.ok(a.api.scene('carry')); let held = false;
    for (let i = 0; i < 300 && !held; i++) { a.step(0.1); held = a.api.state().held; assert.strictEqual(sp.renderOrder, G.BEHIND); }
    assert.ok(held, 'she carries it');
    for (let i = 0; i < 20; i++) {
        a.step(0.1); const st = a.api.state(); if (!st.held) break; assert.strictEqual(sp.renderOrder, G.BEHIND, 'drawn under her body all the same');
        if (i < 4) continue;   /* it settles onto her crown in a moment */
        const c = a.toPx(a.her.p, a.vw), box = G.outlineOf(c, a.her.tall * a.vw.r.height / 2), q = a.toPx(st.p, a.vw), r = G.P.R * G.P.SEEN * G.P.HELD * a.vw.r.height / 2;
        assert.ok(box.t - q[1] >= r - 0.5, 'on her crown: its middle a radius or more above her top (' + (box.t - q[1]).toFixed(1) + ' >= ' + r.toFixed(1) + ')');
        assert.ok(Math.abs(q[0] - c[0]) < 2, 'over her middle'); assert.strictEqual(st.px.r, Math.round(r), 'as big as drawn on her');
        assert.ok(st.her && st.her.t === Math.round(box.t), 'her outline, for walks'); assert.notStrictEqual(sp.material.map, quiet, 'lit while she has it');
    }
    a.step(6); assert.strictEqual(a.api.state().held, false, 'let go'); assert.strictEqual(sp.material.map, quiet, 'back in the water a quiet glass bubble again');
});
