'use strict';
/* 30 Dec 2026. The owner: "we don't need photos that's extra. You already have recipes ... every photo should be in the recipe" and
   "the link and profile ... it says that two times ... below the profile so that when you click on it, it's automatically copied". */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const root = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');
const K = require('../page-kit-core.js'), P = require('../profile-page.js');
const js = read('profile-page.js'), idx = read('index.html'), css = read('profile-page.css');
const fn = (src, name) => { const a = src.indexOf('function ' + name + '('); assert.ok(a > 0, name); return src.slice(a, src.indexOf('\n    }\n', a) + 6); };
/* wallItems and wallHead are run as they are, with small stand-ins for what the page gives them */
function wall(st) {
    const mk = new Function('lang', 'tr', 'recipeItems', 'esc', 'whole', fn(js, 'wallItems') + fn(js, 'wallHead') + 'return { wallItems, wallHead };');
    const tr = (k, v) => String(P.TX[k][0]).replace(/\{(\w+)\}/g, (_, x) => (v && v[x]) || '');
    return mk(() => 'en', tr, s => s.list.map(m => ({ src: m.src, title: m.title, a: m.title })), s => String(s), P.whole)
}
const meal = (id, ts) => ({ id, ts, title: 'Meal ' + id, src: 'https://x.test/' + id + '.jpg' }), photo = (id, ts, i, o) => Object.assign({ id, ts, i, title: 'Photo ' + id, tag: '', html: '<img class="fy-bg" src="p">' }, o || {});

test('recipes and my own photos stand in one wall, newest first, and each keeps its own number', () => {
    const st = { list: [meal('a', 90), meal('b', 50), meal('c', 10)], photos: [photo('p0', 70, 0), photo('p1', 20, 1)], more: false, count: 3 };
    const w = wall(st).wallItems(st);
    assert.deepEqual(w.map(x => x.title), ['Meal a', 'Photo p0', 'Meal b', 'Photo p1', 'Meal c']);
    const h = K.gridHTML({ recipes: w, own: true, name: 'Lena' }, { l: 'en' });
    assert.match(h, /data-pp="meal" data-i="0"[^>]*>[^]*data-tr="pv-open" data-k="mine" data-i="0" data-id="p0"[^]*data-pp="meal" data-i="1"[^]*data-tr="pv-open" data-k="mine" data-i="1" data-id="p1"[^]*data-pp="meal" data-i="2"/);
    assert.equal((h.match(/pb-own/g) || []).length, 2);
});

test('while older recipes are still to load, a photo older than the last one waits', () => {
    const st = { list: [meal('a', 90), meal('b', 50)], photos: [photo('p0', 70, 0), photo('p1', 20, 1)], more: true, count: 40 };
    assert.deepEqual(wall(st).wallItems(st).map(x => x.title), ['Meal a', 'Photo p0', 'Meal b']);
    assert.match(wall(st).wallHead(st), /<h2>42 Recipes<\/h2>/, 'the number counts all of them');
});

test('Edit posts puts a minus on every tile: the first tap asks, a photo and a recipe alike', () => {
    const st = { list: [meal('a', 90)], photos: [photo('p0', 70, 0, { armed: true })], more: false, count: 1, edit: true, armed: 'a' };
    const w = wall(st).wallItems(st), h = K.gridHTML({ recipes: w }, { l: 'en', edit: true });
    assert.match(h, /class="pb-allgrid pb-ed"/); assert.equal((h.match(/class="pb-min"/g) || []).length, 2); assert.equal((h.match(/class="pb-delq">Delete\?/g) || []).length, 2);
    assert.match(h, /data-pp="del-meal" data-id="a" aria-label="Delete: Meal a"/); assert.match(h, /data-tr="prof-x" data-k="mine" data-id="p0" aria-label="Delete: Photo p0"/);
    assert.match(wall(st).wallHead(st), /class="fy-pedit on" data-tr="prof-edit" data-k="mine">Done</);
    assert.match(js, /if \(st\.armed !== id\) \{ st\.armed = id;/); assert.match(js, /await x\.delMsg\(id\);/, 'deleted where it lives: the chat message');
});

test('nothing of mine at all: the friendly empty wall, no edit button', () => {
    const st = { list: [], photos: [], more: false, count: 0 };
    assert.equal(wall(st).wallHead(st), ''); assert.match(K.gridHTML({ recipes: wall(st).wallItems(st), own: true }, { l: 'de' }), /data-pp="camera"/);
});

test('there is no Photos tab, and every old door shows the Feed tab', () => {
    const tabs = fn(js, 'feedTabs'); assert.ok(!/'mine'|tabPhotos/.test(tabs)); assert.equal(P.TX.tabPhotos, undefined);
    assert.match(idx, /if \(!host && !profOnScreen\(\) && RU && RU\.openOn && window\.LowiProfilePage\) \{[^\n]*RU\.openOn\("feed"\);/);
});

test('the link: one button under the name with its full address spoken; without a public page there is none', () => {
    const me = { name: 'Lena', about: true, photo: 'See the photo', avatar: '', link: 'lowispike.com/@lena', copy: 'Copy my link: lowispike.com/@lena' };
    const h = K.headHTML(me, 'Dinners.', { l: 'en' }); assert.equal((h.match(/lowispike\.com\/@lena<\/span>/g) || []).length, 1);
    assert.ok(h.indexOf('pb-abt') < h.indexOf('pb-lk'), 'under the name'); assert.ok(!K.headHTML(Object.assign({}, me, { link: '', copy: '' }), '', { l: 'en' }).includes('pb-lk'));
    assert.match(css, /\.pb-lk::after \{ content: ""; position: absolute; inset: -4px -8px -10px; \}/, '44 px to touch');
    const B = K.bento(null, 3, { w: 390 }, { l: 'en', only: 'head', link: true }), B0 = K.bento(null, 3, { w: 390 }, { l: 'en', only: 'head' }); assert.equal(B.rows[0].h - B0.rows[0].h, 20, 'the box grows by what the button needs');
    for (const k of ['copyA', 'copyO', 'copiedB']) assert.equal(P.TX[k].length, 3, k);
});

test('a person who is not signed in yet is asked again at once, not after a minute (the link stayed away)', () => {
    assert.match(js, /if \(!meId\(\)\) \{ my = \{ server: 'no', handle: '', on: false, at: 0 \}; return my; \}/);
});

test('an opened photo is full screen: the menu bar never covers its words', () => { assert.match(css, /html\.pv-open #rdDock \{ display: none !important; \}/); });
