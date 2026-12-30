'use strict';
/* 30 Dec 2026 (DECISIONS.md "any dish becomes a video with you in it"). Emmanuel, with a screenshot of somebody's meal: "there should be a
   button here that turns it into AI ... everyone should be able to ... from everyone ... Same with what's on the For You page". The button,
   the Studio laid over the page and its way back run here for real on a small pretend page. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const R = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), C = require('../meal-detail-core.js');
function el(tag) {
  const cls = new Set(), at = {}, L = {}; return { tagName: tag, style: { setProperty() { }, zIndex: '' }, children: [], parentElement: null, textContent: '', at, L,
    classList: { add: (...a) => a.forEach((x) => cls.add(x)), remove: (...a) => a.forEach((x) => cls.delete(x)), contains: (x) => cls.has(x), toggle: (x, on) => (on ? cls.add(x) : cls.delete(x)) }, set className(v) { cls.clear(); String(v).split(' ').forEach((x) => x && cls.add(x)); }, get className() { return [...cls].join(' '); },
    setAttribute: (k, v) => { at[k] = String(v); }, removeAttribute: (k) => { delete at[k]; }, getAttribute: (k) => (k in at ? at[k] : null), addEventListener: (k, f) => { (L[k] = L[k] || []).push(f); }, appendChild(c) { this.children.push(c); c.parentElement = this; return c; }, remove() { }, querySelector: () => null };
}
function world(o = {}) {
  const got = [], L = {}, WL = {}, H = el('html'), body = el('body'), store = {}, stack = [];
  const D = { documentElement: H, body, head: el('head'), hidden: false, readyState: 'loading', baseURI: 'https://lowispike.com/', activeElement: null, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], createElement: (t) => { const e = el(t); if (t === 'iframe') e.contentWindow = { STUDIO: {}, location: { pathname: '/studio/', search: '?hub=1' }, StudioAiMedia: { openFood: (x) => got.push(x) } }; return e; }, addEventListener: (k, f, c) => { (L[k] = L[k] || []).push({ f, c: !!c }); } };
  const W = { document: D, location: { origin: 'https://lowispike.com', href: 'https://lowispike.com/', search: '' }, addEventListener: (k, f) => { (WL[k] = WL[k] || []).push(f); }, dispatchEvent() { }, innerHeight: 844, innerWidth: 390, setInterval: () => 1, clearInterval() { }, setTimeout: () => 1, clearTimeout() { }, URL, URLSearchParams, CustomEvent: function () { }, console,
    localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = v; }, removeItem() { } }, sessionStorage: { getItem: () => null, setItem() { }, removeItem() { } }, getComputedStyle: (e) => ({ zIndex: e.style.zIndex || 'auto', display: 'block' }), LowiLang: { get: () => o.lang || 'en' },
    LowiBackStack: { push: (id, f) => stack.push({ id, f }), drop: (id) => { const i = stack.findIndex((x) => x.id === id); if (i >= 0) stack.splice(i, 1); } } };
  W.window = W; const ctx = vm.createContext(W); if (!o.noFrame) vm.runInContext(R('studio-frame.js'), ctx); vm.runInContext(R('cook-film.js'), ctx);
  const fire = (k, e) => { let stop = false; const ev = Object.assign({ preventDefault() { }, stopPropagation() { }, stopImmediatePropagation() { stop = true; } }, e); (L[k] || []).slice().sort((a, b) => b.c - a.c).some((x) => { x.f(ev); return stop; }); return stop; };
  return { W, D, H, body, got, stack, fire, WL };
}
const DISH = { src: 'https://x.example/meal.jpg', title: '  Chicken  bowl ', steps: ['Chicken', 'chicken', 'Rice', '', 'Peas', 'Egg', 'Corn', 'Lime', 'Salt'] };
test('the button: in three languages, only with a picture and only where the Studio can open', () => {
  for (const [lang, a, b] of [['en', 'Video: you cook this', 'with your face'], ['de', 'Video: Du kochst das', 'mit deinem Gesicht'], ['es', 'Vídeo: tú cocinas esto', 'con tu cara']]) { const h = world({ lang }).W.LowiCookFilm.button(DISH); assert.ok(h.includes(a) && h.includes(b), lang); assert.match(h, /^<button type="button" class="ckf" data-ckf="f1" data-noi18n>/); }
  const w = world(); assert.strictEqual(w.W.LowiCookFilm.button({ title: 'x' }), ''); assert.strictEqual(w.W.LowiCookFilm.button({ src: 'javascript:alert(1)', title: 'x' }), ''); assert.strictEqual(w.W.LowiCookFilm.button({ src: 'http://other.example/a.jpg' }), ''); assert.strictEqual(w.W.LowiCookFilm.button(() => { throw new Error('x'); }), '');
  assert.strictEqual(world({ noFrame: true }).W.LowiCookFilm.button(DISH), '');
});
test('a tap opens the Studio over the page with the dish in it: six foods, each once, an address that works in the Studio\'s folder', () => {
  const w = world(), page = el('div'), b = el('button'); page.style.zIndex = '250'; page.parentElement = w.body; b.parentElement = page; b.closest = () => b;
  const h = w.W.LowiCookFilm.button(() => ({ src: 'fy-img/a.webp', title: DISH.title, steps: DISH.steps })); b.at['data-ckf'] = /data-ckf="(\w+)"/.exec(h)[1]; w.fire('click', { target: b });
  const wrap = w.body.children[0]; w.body.children[0].children[0].classList.remove('rdsf-wait'); assert.ok(w.H.classList.contains('rd-studon')); assert.ok(wrap.classList.contains('rdsf-over')); assert.strictEqual(wrap.style.zIndex, '251'); assert.strictEqual(wrap.at['aria-modal'], 'true'); assert.deepStrictEqual(w.stack.map((x) => x.id), ['studio:over']);
  assert.strictEqual(w.W.LowiCookFilm.open(DISH, b), true); const g = JSON.parse(JSON.stringify(w.got)); assert.deepStrictEqual(g[g.length - 1], { back: true, src: 'https://x.example/meal.jpg', title: 'Chicken bowl', steps: ['Chicken', 'Rice', 'Peas', 'Egg', 'Corn', 'Lime'] });
  assert.strictEqual(w.W.LowiCookFilm._clean({ src: 'fy-img/a.webp' }).src, 'https://lowispike.com/fy-img/a.webp');
});
test('back is one step: Escape, the phone and the Studio\'s own Back close only the Studio, the page under it hears nothing', () => {
  for (const way of ['escape', 'phone', 'studio']) {
    const w = world(); w.W.LowiCookFilm.open(DISH, null); const wrap = w.body.children[0], fr = wrap.children[0];
    if (way === 'escape') assert.strictEqual(w.fire('keydown', { key: 'Escape' }), true, 'the page under it does not get this key'); else if (way === 'phone') w.stack.pop().f(); else w.WL.message.forEach((f) => f({ origin: 'https://lowispike.com', data: { lowiStudio: 'close' }, source: fr.contentWindow }));
    assert.ok(!w.H.classList.contains('rd-studon'), way); assert.ok(!wrap.classList.contains('rdsf-over')); assert.strictEqual(wrap.style.zIndex, ''); assert.strictEqual(w.stack.length, 0); assert.ok(!('aria-modal' in wrap.at));
  }
  const w = world(); w.W.LowiStudioFrame.food({ photo: 1 }); assert.ok(!w.body.children[0].classList.contains('rdsf-over'), 'the Studio tab stays the Studio tab'); assert.strictEqual(w.stack.length, 0);
});
test('it stands on the meal page (above the score, not for a visitor), on the recipe from a video and on the recipe page', () => {
  const post = { id: '1', by: 'Lena', src: 'https://x.example/m.jpg', title: 'Bowl', lvl: 'low' }, h = C.pageHTML(post, { l: 'en', film: '<button class="ckf">' });
  assert.ok(h.indexOf('class="ckf"') > h.indexOf('lm-title') && h.indexOf('class="ckf"') < h.indexOf('lm-acts')); assert.doesNotMatch(C.pageHTML(post, { l: 'en', film: '<button class="ckf">', public: true }), /ckf/); assert.strictEqual(typeof C.sayName, 'function');
  assert.match(R('meal-detail.js'), /const film = pub \|\| !root\.LowiCookFilm \? '' : root\.LowiCookFilm\.button\(/); assert.match(R('video-recipes.js'), /'<\/button><\/div>' \+ film\(x\) \+ '<\/div>'/); assert.match(R('index.html'), /window\.LowiCookFilm \? LowiCookFilm\.button\(\{src: r\.img/);
  assert.match(R('community-chat.js'), /F\.food\(\{photo:pin\.blob,[^\n]*\},\{from:D\.getElementById\('csPhoto'\)\}\)/); assert.ok(R('sw.js').includes('"cook-film.js"')); assert.ok(R('index.html').indexOf('studio-frame.js?v=') < R('index.html').indexOf('cook-film.js?v='));
});
test('the Food video page: the dish on its way is shown, its Back goes to the dish, a photo that does not open says so', () => {
  const a = R('studio/ai-media.js'); assert.match(a, /if \(k === 'fclose' && FD && FD\.back\) \{[\s\S]{0,260}postMessage\(\{lowiStudio: 'close'\}, W\.location\.origin\)/); assert.match(a, /else if \(FD\.bring && !FD\.food\)/); assert.match(a, /S\.toast\(ft\('mealNo'\), \{kind: 'err'\}\); \}\);\n  \}\n  function chooser/);
  const F = require('../studio/food-video-core.js'); for (const l of ['en', 'de', 'es']) assert.ok(F.t('taking', l).length > 10);
});
