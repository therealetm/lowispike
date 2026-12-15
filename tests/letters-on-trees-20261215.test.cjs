/* 15 Dec 2026 (Emmanuel: "the letter stone ... It's not fixed to the world, so it's very irritating ... when you move the screen, it
   moves around. So I would say have it engraved on one of those trees ... So the trees are like paper for that world ... just remove the
   stone ... Because the trees is fixed and doesn't move"). The letters are cut into the bark of his picture (stone-carve.js PAGES,
   carve()), put into the very texture Home and the ride draw (stone-letters.js cutIn: a small GPU sub-upload), and cut again when that
   texture is made again. These tests run the real stone-letters.js with a fake GPU and a fake server. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const K = require('../stone-carve.js');

/* Home's view on a phone at rest (home-stream.js rest(390, 844)): a pinhole like her garden's project(), eye 1.6 m over the water */
const VIEW = { yaw: 0, pitch: -5 * Math.PI / 180, tanX: 195 / (844 / (2 * Math.tan(35 * Math.PI / 180))), tanY: Math.tan(35 * Math.PI / 180), eo: [0, 0, 0] };
function project(x, h, z, v) {
    const qx = x, qy = h - 1.6, qz = z, cp = Math.cos(v.pitch), sp = Math.sin(v.pitch), f = qy * sp - qz * cp;
    if (!(f > 0.35)) return null;
    return { nx: qx / f / v.tanX, ny: (qy * cp + qz * sp) / f / v.tanY, f };
}
function world(o) {
    o = o || {};
    const els = [], calls = [], drawn = [], sounds = [], rpcs = [];
    const el = tag => { const e = { tagName: tag, id: '', style: {}, hidden: false, _k: '', innerHTML: '', children: [], attrs: {}, classList: { add() { }, remove() { }, contains: () => false },
        setAttribute(k, v) { this.attrs[k] = v; }, getAttribute(k) { return this.attrs[k]; }, appendChild(c) { this.children.push(c); els.push(c); return c; }, remove() { }, addEventListener() { }, querySelector: () => null,
        getContext: () => ({ drawImage() { }, getImageData: (x, y, w, h) => { const d = new Uint8ClampedArray(w * h * 4); for (let i = 0; i < w * h; i++) d[i * 4 + 2] = 128; return { data: d }; } }), width: 0, height: 0 }; return e; };
    const D = { documentElement: el('html'), head: el('head'), body: el('body'), hidden: false, createElement: el, getElementById: id => els.find(e => e.id === id) || null, querySelector: () => null, addEventListener() { }, fonts: null };
    D.documentElement.lang = 'en';
    const tex = { image: { naturalWidth: 3840, naturalHeight: 2832 }, version: 3 }, gpu = { __webglTexture: { n: 1 } };
    const aux = { image: { naturalWidth: 480, naturalHeight: 354 } };
    const ls = {};
    const W = {
        document: D, console, Math, JSON, Date, Object, Array, Promise, isFinite, parseInt, String, Number, setTimeout: () => 0, setInterval: () => 0, clearTimeout() { },
        addEventListener() { }, matchMedia: () => ({ matches: !!o.still }), location: { hash: '', pathname: '/', search: '' }, history: { replaceState() { } }, navigator: {},
        localStorage: { getItem: k => (k in ls ? ls[k] : null), setItem: (k, v) => { ls[k] = String(v); } },
        LOWI_CLOUD_X: { state: () => ({ live: !o.out, uid: o.out ? '' : 'me-1' }), client: async () => ({ rpc: async (fn, args) => { rpcs.push([fn, args]); return { data: true }; } }) },
        LowiJellyHome: { props: { add: p => { W._prop = p; } }, holo() { } },
        LowiJellyGarden: { project },
        LowiJellyVoice: { play: k => sounds.push(k) },
        LowiWorld3D: { THREE: { Vector2: function (x, y) { this.x = x; this.y = y; } }, renderer: { properties: { get: t => (t === tex ? gpu : null) }, copyTextureToTexture: (pos, src, dst) => calls.push({ x: pos.x, y: pos.y, w: src.image.width, h: src.image.height, dst }) } },
        LowiHomeStream: { pano: () => ({ tex: { front: tex, frontAux: aux, roundAux: aux }, band: [-80, 80, -62, 56].map(v => v * Math.PI / 180), eye: 1.6 }), view: () => VIEW, wants: () => true, PANO: { eye: 1.6 } }
    };
    W.window = W;
    vm.createContext(W);
    vm.runInContext(R('stone-letters-core.js'), W, { filename: 'stone-letters-core.js' });
    vm.runInContext(R('stone-carve.js'), W, { filename: 'stone-carve.js' });
    /* no canvas here: the bark is drawn by stone-carve.js drawPage (tested on its own); record what each page is asked to show */
    const KC = W.LowiStoneCarve;
    KC.readBase = () => ({ data: [] });
    KC.drawPage = (doc, p, items, op) => { const b = KC.pageBox(p); drawn.push(JSON.parse(JSON.stringify({ page: p.id, items: items.map(i => i.id), reveal: items.map(i => +op.reveal(i).toFixed(2)) }))); return { cv: { width: b.pw, height: b.ph }, fit: KC.layout(p, items.map(i => i.kind)) }; };
    vm.runInContext(R('stone-letters.js'), W, { filename: 'stone-letters.js' });
    const env = { vw: { r: { left: 0, top: 0, width: 390, height: 844 } }, holo: false };
    const tick = (dt, e) => W._prop.tick(dt, Object.assign({}, env, e || {}));
    return { W, D, tex, gpu, calls, drawn, sounds, rpcs, tick, L: W.LowiStoneLetters, ls };
}
const spotFor = tree => K.pack(K.spotAt(tree, 0));
const INBOX = () => [
    { id: 'n1', from_name: 'Ana', body: 'Good morning! I watched you grow all week.', state: 'new', arrive_at: '2026-12-15T08:00:00Z', x: null, z: null },
    { id: 'k1', from_name: 'Ben', body: 'Thank you for the walk', state: 'kept', arrive_at: '2026-12-10T08:00:00Z', x: spotFor('t4').x, z: spotFor('t4').z },
    { id: 'k2', from_name: '', body: 'Kept without the world', state: 'kept', arrive_at: '2026-12-09T08:00:00Z', x: null, z: null }
];

test('the door is in view at Home on a phone, holds the script and two letters; every tree a letter is kept at has its own bark', () => {
    const door = K.page('door'), L = K.layout(door, ['script', 'letter', 'letter', 'letter']);
    assert.deepEqual(L.map(r => r.kind), ['script', 'letter', 'letter']);
    for (const r of L) { const s = K.spotOf(door, r), q = project(...(() => { const lo = s.lon * Math.PI / 180, la = s.lat * Math.PI / 180, d = 20; return [Math.cos(la) * Math.sin(lo) * d, 1.6 + Math.sin(la) * d, -Math.cos(la) * Math.cos(lo) * d]; })(), VIEW); assert.ok(q && Math.abs(q.nx) < 0.9 && Math.abs(q.ny) < 0.9, r.kind + ' in view'); }
    for (const t of K.TREES) for (let k = 0; k < 6; k++) { const p = K.pack(K.spotAt(t.id, k)); assert.equal(K.pageAt(p.x, p.z), K.TREE_PAGE[t.id], t.id + ' ' + k); }
    assert.equal(K.pageAt(-2, -8), 'arch', 'an old place on the ground: the bark in its direction');
    assert.equal(K.pageAt(2, -40), 'door');
    /* no two barks overlap in his picture */
    const box = p => K.pageBox(p);
    for (const a of K.PAGES) for (const b of K.PAGES) if (a !== b) { const A = box(a), B = box(b); assert.ok(A.x0 + A.pw <= B.x0 || B.x0 + B.pw <= A.x0 || A.y0 + A.ph <= B.y0 || B.y0 + B.ph <= A.y0, a.id + ' / ' + b.id); }
});

test('cut into his own texture: only the barks that hold something, at the flipped row, once; again only when something changes', () => {
    const w = world(); w.L._set({ inbox: INBOX() });
    w.tick(0.016);
    const cut = w.calls.map(c => c.dst === w.tex), pages = w.drawn.map(d => d.page).sort();
    assert.ok(cut.length && cut.every(Boolean), 'into the texture Home and the ride draw');
    assert.deepEqual(pages, ['door', 'left']);
    const door = w.drawn.find(d => d.page === 'door'), b = K.pageBox(K.page('door'));
    assert.deepEqual(door.items, ['mail', 'n1', 'k2'], 'the script, the new letter, then the kept one without a tree');
    assert.deepEqual(door.reveal, [1, 0, 0], 'a letter is not carved before you have seen it carved (the script always is)');
    const c0 = w.calls.find(c => c.w === b.pw && c.h === b.ph); assert.equal(c0.x, b.x0); assert.equal(c0.y, 2832 - b.y0 - b.ph, 'rows count from the bottom (flipY)');
    assert.deepEqual(w.drawn.find(d => d.page === 'left').items, ['k1'], 'the letter kept at tree t4 is carved into its bark');
    const n = w.calls.length; w.tick(0.001); assert.equal(w.calls.length, n, 'nothing changed: nothing cut');
});

test('a new letter writes itself into the bark once you see it, then a soft sound; never again after that', () => {
    const w = world(); w.L._set({ inbox: INBOX() });
    for (let i = 0; i < 50; i++) w.tick(0.05);
    const steps = w.drawn.filter(d => d.page === 'door').map(d => d.reveal[1]);
    assert.ok(steps.length > 6 && steps.length < 20, 'a few steps, not every frame: ' + steps.length);
    for (let i = 1; i < steps.length; i++) assert.ok(steps[i] >= steps[i - 1]);
    assert.equal(steps[steps.length - 1], 1);
    assert.deepEqual(w.sounds, ['drop']);
    assert.ok(JSON.parse(w.ls['lowi.stones.seen'])['c:n1@door']);
    /* reduced motion: carved at once */
    const st = world({ still: true }); st.L._set({ inbox: INBOX() }); st.tick(0.016); assert.deepEqual(st.drawn.find(d => d.page === 'door').reveal, [1, 1, 1]);
});

test('cut again whenever the texture is made again (a new upload, a lost and restored context), and the bark restored when a letter goes', () => {
    const w = world({ still: true }); w.L._set({ inbox: INBOX() }); w.tick(0.016);
    let n = w.drawn.length; w.tex.version++; w.tick(0.016);
    assert.deepEqual(w.drawn.slice(n).map(d => d.page).sort(), ['door', 'left'], 'a new upload of his picture: every carving again');
    n = w.drawn.length; w.gpu.__webglTexture = { n: 2 }; w.tick(0.016);
    assert.deepEqual(w.drawn.slice(n).map(d => d.page).sort(), ['door', 'left'], 'a restored context');
    n = w.drawn.length; const keep = w.gpu.__webglTexture; w.gpu.__webglTexture = null; w.tick(0.016); assert.equal(w.drawn.length, n, 'not on the GPU yet: wait'); w.gpu.__webglTexture = keep;
    n = w.drawn.length; w.L._set({ inbox: INBOX().filter(l => l.id !== 'k1') }); w.tick(0.016);
    assert.deepEqual(w.drawn.slice(n).map(d => [d.page, d.items]), [['left', []]], 'hidden or blocked: its bark is his own again');
});

test('a tap on the carved script opens Letters, on a letter opens it; while you pick a tree, a ring on each bark in view; keep carves it there', async () => {
    const w = world({ still: true }); w.L._set({ inbox: INBOX() }); w.tick(0.016);
    const boxes = w.L.state().boxes, mail = boxes.find(b => b.id === 'mail'), n1 = boxes.find(b => b.id === 'n1');
    assert.ok(mail && n1, 'the script and the new letter are on the screen');
    assert.ok(mail.x > 195 && mail.x < 390 && mail.y > 0 && mail.y < 422, 'on the right leg of the arch, upper right');
    assert.ok(n1.y > mail.y, 'the letter under the script');
    assert.ok(w.W._prop.hit(mail.x, mail.y) && w.W._prop.hit(n1.x, n1.y) && !w.W._prop.hit(20, 800));
    w.tick(0.016, { holo: true }); assert.equal(w.L.state().boxes.length, 0, 'the menu is up: nothing to tap in the world');
    /* keep it: pick the tree; it is carved into that tree's bark and the server keeps that tree (x, z) */
    w.L._set({ place: 'n1' }); w.tick(0.016);
    const rings = w.L.trees(); assert.ok(rings.some(r => r.id === 'door') && rings.some(r => r.id === 'arch'), 'both legs of the arch are in view');
    assert.ok(!rings.some(r => r.id === 'far-left'), 'not the trees behind you');
    await w.L.placeAt('arch');
    const keep = w.rpcs.find(r => r[0] === 'stone_letter_keep'); assert.ok(keep);
    assert.equal(K.pageAt(keep[1].p_x, keep[1].p_z), 'arch');
    const n = w.drawn.length; w.tick(0.016);
    assert.deepEqual(w.drawn.slice(n).map(d => [d.page, d.items]).sort(), [['arch', ['n1']], ['door', ['mail', 'k2']]]);
});

test('signed out: nothing carved; his trees are his own again', () => {
    const w = world({ still: true }); w.L._set({ inbox: INBOX() }); w.tick(0.016);
    w.W.LOWI_CLOUD_X.state = () => ({ live: false, uid: '' });
    const n = w.drawn.length; w.tick(0.016);
    assert.deepEqual(w.drawn.slice(n).map(d => [d.page, d.items]).sort(), [['door', []], ['left', []]]);
    const out = world({ out: true, still: true }); out.L._set({ inbox: INBOX() }); out.tick(0.016); assert.equal(out.calls.length, 0, 'a pristine picture is never touched');
});
