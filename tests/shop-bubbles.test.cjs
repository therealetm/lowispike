'use strict';
/* Einkaufen bubbles (Oct 28 2026, 23:00). Emmanuel, call: "Whilst we edit, when I click on shopping, I want supermarket, Home,
   Seller Zone and Hilf mit to also be bubbles. And then when you click on those bubbles, it takes you to those pages. Don't you think
   that it's more aligned to our design?"
   The Einkaufen bubble now opens a bloom like Water / Move / Sleep (home-blooms-v2.js RING fuel = 'bloom'); its orbs are Einkaufen's own
   doors from store-picks.js doors(), and a tap on one opens Einkaufen right on that page (openAt). Browser check:
   /home/sprite/shopb-probe.cjs (Chromium 390x844 and WebKit iPhone sizes). */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const SRC = read('home-blooms-v2.js');

function classList() {
    const s = new Set();
    return { add: (...c) => c.forEach(x => s.add(x)), remove: (...c) => c.forEach(x => s.delete(x)), contains: c => s.has(c), toggle: c => (s.has(c) ? s.delete(c) : s.add(c)) };
}
function el(tag) {
    const attrs = {}, handlers = {};
    const e = {
        tagName: String(tag || 'div').toUpperCase(), dataset: {}, style: { setProperty() { } }, classList: classList(), innerHTML: '', hidden: false, offsetWidth: 1,
        setAttribute(k, v) { attrs[k] = String(v); }, getAttribute(k) { return k in attrs ? attrs[k] : null; },
        addEventListener(n, f) { (handlers[n] = handlers[n] || []).push(f); }, removeEventListener() { }, fire(n, ev) { (handlers[n] || []).forEach(f => f(ev)); },
        querySelector() { return null; }, querySelectorAll() { return []; }, contains(x) { return x === e; }, closest() { return null; },
        appendChild(c) { return c; }, remove() { e.removed = true; }, click() { }, focus() { },
        getBoundingClientRect() { return { left: 20, top: 380, width: 76, height: 76, right: 96, bottom: 456 }; }
    };
    return e;
}

/* the real home-blooms-v2.js page part in a fake window: ring bubbles + every destination, each one recording its call */
function page(opts) {
    opts = opts || {};
    const calls = [];
    const bubbles = {};
    ['fuel', 'water', 'move', 'gap'].forEach(k => { const b = el('div'); b.setAttribute('data-orbit', k); b.closest = sel => (sel === '[data-orbit]' ? b : null); bubbles[k] = b; });
    const winH = {};
    const D = el('html');
    Object.assign(D, {
        head: el('head'), body: el('body'), documentElement: Object.assign(el('html'), { lang: opts.lang || 'de' }), currentScript: null,
        createElement: t => el(t), getElementById: () => null,
        querySelector: sel => { const m = /data-orbit="(\w+)"/.exec(sel); return m ? bubbles[m[1]] || null : null; }, activeElement: null
    });
    const W = {
        document: D, innerWidth: 390, innerHeight: 844, console, Date, Math, JSON, String, Array, Object, isFinite, setTimeout: (f) => { f(); return 0; }, clearTimeout() { },
        matchMedia: () => ({ matches: true }), CustomEvent: function (n, o) { this.type = n; this.detail = o && o.detail; },
        addEventListener(n, f) { (winH[n] = winH[n] || []).push(f); }, removeEventListener() { }, dispatchEvent() { },
        localStorage: { getItem: () => null, setItem() { } }, navigator: {}
    };
    W.window = W;
    W.LowiSpirit = { meal: () => calls.push('meal'), water() { }, refresh() { } };
    const doors = opts.doors || [{ id: 'shop', label: 'Supermarkt' }, { id: 'home', label: 'Zu Hause' }, { id: 'sz', label: 'Seller Zone' }, { id: 'gift', label: 'Hilf mit' }];
    W.LowiStorePicks = { open: src => calls.push('store:' + src), doors: () => doors.slice(), openAt: (id, from) => { calls.push('at:' + id + ':' + from); return true; } };
    /* changed 29 Nov 2026 ("remove every old design"): the kitchen game is there, as in the app */
    if (!opts.noKitchen) W.LowiKitchen = { open: () => calls.push('kitchen') };
    W.LowiHost = { go: tab => calls.push('go:' + tab) };
    W.LowiGapView = { open: o => calls.push('gap:' + ((o && o.from) || '')) };
    W.LowiMistyHub = { close: () => calls.push('sheet:close') };
    D.dispatchEvent = () => { };
    let blooms = 0;
    const origCreate = D.createElement;
    D.createElement = t => { const e = origCreate(t); if (String(t) === 'div') blooms++; return e; };
    vm.createContext(W);
    vm.runInContext(SRC, W);
    const B = W.LowiHomeBloomsV2;
    B.mount(D);
    const tap = k => (winH.click || []).forEach(f => f({ target: bubbles[k], preventDefault() { }, stopImmediatePropagation() { }, stopPropagation() { } }));
    return { B, W, D, calls, tap, blooms: () => blooms, plain: x => JSON.parse(JSON.stringify(x)) };
}


/* changed 29 Nov 2026 (Emmanuel: "there are 3 older bubbles there that still take us to the old design of the supermarket ... remove
   every old design. So nobody can access it from the app."): the five Oct 28 tests below asserted the Einkaufen doors bloom
   (Supermarkt / Zu Hause / Seller Zone / Hilf mit). The cart bubble now opens the kitchen game straight away, and the old doors never
   become orbs again. */
test('a tap on Einkaufen opens the kitchen straight away, no door orbs (changed 29 Nov 2026)', () => {
    const p = page();
    p.tap('fuel');
    assert.deepStrictEqual(p.calls, ['kitchen']);
    assert.strictEqual(p.B.isOpen(), null, 'no bloom');
});

test('a second tap on Einkaufen opens the kitchen again, never a bloom (changed 29 Nov 2026)', () => {
    const p = page();
    p.tap('fuel');
    p.tap('fuel');
    assert.deepStrictEqual(p.calls, ['kitchen', 'kitchen']);
    assert.strictEqual(p.B.isOpen(), null);
});

test('open(fuel) from the tutorial or other code opens the same kitchen (changed 29 Nov 2026)', () => {
    const p = page();
    assert.strictEqual(p.B.open('fuel'), true);
    assert.strictEqual(p.B.isOpen(), null);
    assert.deepStrictEqual(p.calls, ['kitchen']);
});

test('the one Food orb (until 1 Jan 2027: Kitchen; all-bubbles circle) opens the Food room, never openAt on an old door (changed 29 Nov 2026)', () => {
    const p = page();
    const a = p.B.actions('fuel');
    assert.deepStrictEqual(p.plain(a.map(x => x.id + '=' + x.label)), ['buy-kitchen=Essen']);
    assert.match(SRC, /id: 'buy-kitchen', label: T\('Food', 'Essen', 'Comida'\), icon: 'cook', run: \(\) => \{ shop\(\); \}/, 'the orb runs shop()');
    assert.strictEqual(p.B.shop(), true);
    assert.deepStrictEqual(p.calls, ['kitchen']);
    assert.ok(!p.calls.some(c => /^at:|^store:/.test(c)), 'never the old supermarket');
});

test('the old doors never become orbs, whatever store-picks offers (changed 29 Nov 2026)', () => {
    const p = page({ doors: [{ id: 'shop', label: 'Supermarkt' }, { id: 'sz', label: 'Seller Zone' }, { id: 'gift', label: 'Hilf mit' }] });
    assert.deepStrictEqual(p.plain(p.B.actions('fuel')).map(a => a.id), ['buy-kitchen']);
    const q = page({ noKitchen: true });
    assert.deepStrictEqual(p.plain(q.B.actions('fuel')), [], 'no kitchen module: no orb at all, never the old doors');
    assert.doesNotMatch(SRC, /S\.openAt\(|S\.doors\(\)/, 'the bloom no longer reads store-picks doors');
});

test('the bloom is titled Einkaufen and the overview (hold the joystick) holds the shop doors too', () => {
    assert.match(SRC, /fuel: \(\) => T\('Shopping', 'Einkaufen', 'Compras'\)/);
    /* Nov 5 2026 (Emmanuel): every bubble in the one circle, Einkaufen's doors included (was: left out, 28 Oct) */
    /* changed 30 Nov 2026: the Community bubble blooms too, but only from itself (its six shortcuts pushed the all-bubbles circle off the screen) */ assert.match(SRC, /const ALL = BLOOMS\.filter\(k => k !== 'settings' && k !== 'joy'\);/, 'Einkaufen and Gap are in the overview');
});

test('Hilf mit appearing later refreshes an open Einkaufen bloom', () => {
    assert.match(SRC, /W\.addEventListener\('lowi:gift-ready', onShopDoors\)/);
    assert.match(SRC, /function onShopDoors\(\) \{ if \(st\.open === 'fuel'\) refreshOpen\(\); \}/);
});

test('store-picks.js: doors() in tab-bar order and openAt() opens on that door; Hilf mit in Einkaufen\'s frame', () => {
    const s = read('store-picks.js');
    const d = s.slice(s.indexOf('function doors()'), s.indexOf('function openAt('));
    /* Nov 5 2026 (test changed, why): owner Phase B item 3. Three distinct doors (Supermarkt, Seller Zone, Hilf mit), each with a line
       saying what it is for; Zu Hause is no own door, it is Supermarkt > Plan my week (openAt('home') still lands there) */
    const order = ["id: 'shop'", "id: 'sz'", "id: 'kitchen'", "id: 'gift'"].map(x => d.indexOf(x));
    assert.ok(order.every(i => i > 0) && order.every((v, i) => !i || v > order[i - 1]), 'same order as the tab bar');
    assert.doesNotMatch(d, /id: 'home'/, 'no Zu Hause door of its own');
    assert.match(d, /sub: T\('Groceries & week plan', 'Einkauf & Wochenplan', 'Compra y semana'\)/);
    assert.match(d, /sub: T\('Packaged snacks', 'Fertige Snacks', 'Snacks envasados'\)/);
    assert.match(d, /sub: T\('Help pay', 'Mitbezahlen', 'Ayuda a pagar'\)/);
    assert.match(d, /if \(giftDoor\(\)\)/, 'Hilf mit only once the server table is there');
    const o = s.slice(s.indexOf('function openAt('), s.indexOf('W.LowiStorePicks = {'));
    assert.match(o, /if \(!ov\) openPanel\(from \|\| 'home-shop', id\);/);
    assert.match(o, /W\.LowiGiftBasket\.open\('shop'\)/, 'Hilf mit opens in the frame, so X closes Einkaufen itself');
    /* changed 29 Nov 2026 ("remove every old design"): every exported door lands in the kitchen; the panel only opens without one */
    assert.match(s, /W\.LowiStorePicks = \{ open: \(f, st\) => toKitchen\(\) \|\| openPanel0\(f, st\), openAt: \(id, f\) => toKitchen\(\) \|\| openAt0\(id, f\), doors: \(\) => KITCHEN\(\) \? \[\] : doors0\(\), close, fakeaway: o => toKitchen\(true\) \|\| openFakeaway0\(o\),/);
});

test('the static Home layout (no ring) asks the same map first', () => {
    assert.match(read('sym-home.js'), /B\.open\('fuel'\)\) return; if \(B && typeof B\.shop === 'function' && B\.shop\(\)\) return;/);
});

/* changed 24 Nov 2026 (Emmanuel: the supermarket is a game now): the tour's Einkaufen card opens Grocery Run, not the old bloom or panel */
test('the tour\'s Einkaufen card shows the bloom (fuel-bloom), not the panel', () => {
    /* changed 28 Nov 2026 (Emmanuel: "I actually want a game in there ... in an actual fridge"): the cart bubble opens the kitchen game (fridge-kitchen.js) first */
    /* changed 30 Dec 2026: the cart bubble is not at Home any more; the tour's Kitchen card opens the Kitchen room in Widgets */
    /* changed 1 Jan 2027: no kitchen card any more; what it covered is Today's, and the old routes open the Food room */
    const T = require('../tutorial-steps.js'); assert.ok(!T.STEPS.some(s => s.id === 'kitchen')); const k = T.STEPS.find(s => s.id === 'today'); assert.ok(k.covers.includes('shop') && k.covers.includes('cart'));
    assert.match(read('tutorial.js'), /'shop', 'supermarket', 'home-shop', 'grocery-run'\]\.forEach\(k => \{ OPEN\[k\] = OPEN\['room-food'\]/);
});
