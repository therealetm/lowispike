'use strict';
/* 28 Dec 2026, the owner about the Today room: "I feel like it is not connected to the community, nor anything, because I've been taking
   pictures of my food, posting in the community, but the day scores at 0 the whole time. Same with Move, same with Shop from List."
   Every way to eat, move and shop in the app has to reach the page. Fixtures only. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const C = require('../my-stats-core.js');
const NOW = new Date(2026, 11, 28, 20, 0).getTime(), at = (d, h) => new Date(2026, 11, 28 - d, h == null ? 12 : h, 0).getTime(), key = t => C.dayKey(t);
const day = o => C.dayView(C.collect(o, NOW), NOW);
const chat = (n, pic) => ({ id: 'chat:' + n, eventId: 'meal:chat:' + n, ts: at(0, 8 + n), day: key(NOW), t: 'Soup', photo: '', via: 'chat', lvl: 'low', pic });

test('a food photo posted in the Community fills a plate, with its picture', () => {
    const v = day({ logs: [chat(1, 'https://pics.example/a.jpg'), chat(2)] });
    assert.equal(v.parts.meals, 2); assert.equal(v.things.eat, 2 / 3); assert.deepEqual(v.plates.map(p => p.pic), ['https://pics.example/a.jpg', '']);
    /* the picture alone is enough when the food in it was not recognised (the ledger knows it was posted) */
    assert.equal(day({ ledger: [{ ts: at(0), amt: 500, src: 'community-photo', day: key(NOW) }] }).parts.meals, 1);
    /* a typed meal without any photo is still not a photo */
    assert.equal(day({ logs: [{ ts: at(0), t: 'Soup', via: 'text', photo: '' }] }).parts.meals, 0);
});
test('a workout counts from its saved minutes or from its XP, whichever is more, never both', () => {
    const led = [{ ts: at(0), amt: 60, src: 'move:session', min: 12, day: key(NOW) }];
    assert.equal(day({ ledger: led }).parts.moveMin, 12, 'moved on another phone of the same person');
    assert.equal(day({ ledger: led, move: { sessions: [{ ts: at(0), day: key(NOW), moved: 720 }] } }).parts.moveMin, 12);
    assert.equal(day({ ledger: led, move: { sessions: [{ ts: at(0), day: key(NOW), moved: 1500 }] } }).parts.moveMin, 25);
    assert.equal(C.moveToday({ sessions: [] }, NOW, led).min, 12, 'the Workout room says the same minutes');
});
test('Shop is done by a tick on the list, by food put away again, by a scan in the shop', () => {
    for (const [o, why] of [[{ kitchen: { did: { [key(NOW)]: 1 } } }, 'ticked off, also food bought before'], [{ ledger: [{ ts: at(0), amt: 5, src: 'grocery', day: key(NOW) }] }, 'a shop find'], [{ dex: { mine: { a: { ts: at(0) } } } }, 'a new food scanned']])
        assert.equal(day(o).parts.shop, true, why);   /* 29 Dec 2026: still read from the stores, no longer one of the day's things. Before: things.shop === 1 */
    assert.equal(day({ kitchen: { did: { [key(at(1))]: 3 } } }).parts.shop, false, 'yesterday is yesterday');
});
test('the two things: a share for each, done when full', () => {
    /* 29 Dec 2026 (the owner: "These are the things that people get points for every day, and the ones that's now and then, they should basically go somewhere else"). Before: eat, move, shop */
    assert.deepEqual(C.THINGS, ['eat', 'move']); assert.equal(C.PLATES, 3);
    const t = C.things({ meals: 5, moveMin: 10, shop: true }); assert.deepEqual([t.eat, t.move, t.shop, t.done], [1, 0.5, undefined, 1]); assert.equal(t.sum, 1.5);
});
test('buying a food you had before notes the day; the note survives a reload of the kitchen', () => {
    const k = R('fridge-kitchen.js');
    assert.match(k, /function shopped\(n\) \{/);
    for (const re of [/takeFrom\('list', id, x\.n\); addTo\(to, Object\.assign\(\{\}, x, \{ pos: undefined \}\)\); shopped\(\);/, /addTo\('bag', x\); shopped\(\); save\(\);/, /if \(n\) \{ shopped\(n\); save\(\);/, /if \(n\) shopped\(n\);/]) assert.match(k, re);
    assert.match(k, /o\.did = \{\}; if \(s\.did && typeof s\.did === 'object'\)/, 'read back from the store');
});
test('minutes outside the workouts count too: a short workout and the treadmill game, without XP', () => {
    const h = R('index.html'), i = h.indexOf('function note(o){ o = o || {}; if (!(+o.moved >= 60)) return null;');
    assert.ok(i > 0); assert.doesNotMatch(h.slice(i, i + 330), /award/); assert.match(h, /window\.MOVE = \{[^\n]*record, note,/);
    assert.match(R('stream-ride.js'), /\(G\.treadT \|\| 0\) >= 60 && W\.MOVE && W\.MOVE\.note\) W\.MOVE\.note\(\{ fmt: 'walk'/);
    assert.match(R('gym-room.js'), /C\.moveToday\(mv, now, led\)/);
});
test('the picture on a plate is the one you posted: only an https address is kept', () => {
    assert.match(R('community-chat.js'), /if\(ph&&ph\.src\)seed\.pic=ph\.src;/);
    assert.match(R('index.html'), /if\(data\.pic&&\/\^https:\\\/\\\/\[\^\\s"'<>\]\{8,400\}\$\/\.test\(String\(data\.pic\)\)\)log\.pic=String\(data\.pic\);/);
});

/* the page in a small stand-in for the browser, signed in or not */
function page(store, extra) {
    const ls = new Map(Object.entries(store || {}).map(([k, v]) => [k, JSON.stringify(v)])), noop = () => { }, tapped = [];
    const doc = { documentElement: { lang: 'en' }, addEventListener: noop, getElementById: id => (id === 'cmPhotoFile' ? {} : null), querySelector: s => (s.includes('data-rd="foryou"') ? { click: () => tapped.push('community') } : null), querySelectorAll: () => [], createElement: () => ({}), hidden: false };
    const win = Object.assign({ document: doc, addEventListener: noop, LowiMyStatsCore: C, LowiFoodPoints: require('../food-points-core.js'), localStorage: { getItem: k => (ls.has(k) ? ls.get(k) : null), setItem: noop }, LowiCamSheet: { open: () => tapped.push('camera sheet') }, LowiCommunity: { PHOTO_XP: 500, pickPhoto: () => tapped.push('picker') }, LowiKitchen: { sheet: k => tapped.push('kitchen ' + k) }, LowiWardV3: { focus: k => { tapped.push('room ' + k); return true; }, room: () => 'days', isOpen: () => true } }, extra || {});
    const ctx = vm.createContext({ window: win, document: doc, localStorage: win.localStorage, setInterval: noop, setTimeout: f => { f(); return 0; }, clearTimeout: noop, console, Date, Math, JSON, Map, Number, String, Object, Array, Promise, Intl, URL, navigator: {}, getComputedStyle: () => ({}), innerHeight: 800, innerWidth: 390, matchMedia: () => ({ matches: false }), CustomEvent: class { }, dispatchEvent: noop });
    vm.runInContext(R('my-stats.js'), ctx); return { api: win.LowiMyStats, tapped };
}
const member = { LOWI_CLOUD_X: { state: () => ({ live: true, uid: 'u-lena' }) } };
test('the big button: a member posts in the Community (up to 500, then what is still open), without an account the camera sheet', () => {
    const ts = Date.now(), paid = { 'lowispike.v2': { logs: [], ledger: [{ ts, amt: 500, src: 'community-photo', day: key(ts), label: 'x' }] } };
    const a = page({}, member); assert.match(a.api._html(), /Post my food<\/span><em class="ms-gain">up to 500 XP/); a.api.act('meal'); assert.deepEqual(a.tapped, ['community', 'picker']);
    const b = page(paid, member).api._html(); assert.match(b, /Post my food<\/span><em class="ms-gain">\+15 XP/); /* 29 Dec 2026: a picture paid 500 before the percent rule: nothing is open today */ assert.match(b, /500 of 500 XP/); assert.match(b, /<b>\+500<\/b> <i>XP<\/i>/); assert.match(b, /1 of 3 photos/);
    const c = page({}); assert.match(c.api._html(), /Photograph my food<\/span><em class="ms-gain">\+15 XP/); c.api.act('meal'); assert.deepEqual(c.tapped, ['camera sheet']);
});
test('Move opens the workout room; Shop is no button here any more', () => {
    const a = page({}, member); a.api.act('shop'); a.api.act('move'); assert.deepEqual(a.tapped, ['room workout']);
});
test('a picture address can never break out of the page', () => {
    const ts = Date.now(), h = page({ 'lowispike.v2': { logs: [{ ts, via: 'chat', t: '<b>x', pic: 'https://a.example/"onerror="x' }, { ts, via: 'chat', t: 'y', pic: 'javascript:1' }] } }).api._html();
    assert.doesNotMatch(h, /"onerror=|javascript:|<b>x/); assert.match(h, /&quot;onerror=/);
});
