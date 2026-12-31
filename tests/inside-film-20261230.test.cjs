'use strict';
/* 30 Dec 2026 (DECISIONS.md "films of the world inside you"). Emmanuel: "We could be using ai videos within our app ... Really showcasing
   the metabolic world inside ur body cellular." Four short films made with code answer the question a LOWiSCORE leaves open: why? */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = path.join(__dirname, '..'), R = f => fs.readFileSync(path.join(root, f), 'utf8');
const F = require('../inside-film.js'), C = require('../meal-detail-core.js'), src = R('inside-film.js');
const NAMES = ['rush', 'slow', 'door', 'move'];

/* size, length and codec straight from the file's own boxes */
function box(b, name, from = 0, to = b.length) { let i = from; while (i + 8 <= to) { let n = b.readUInt32BE(i); const t = b.toString('latin1', i + 4, i + 8); if (n === 1) n = Number(b.readBigUInt64BE(i + 8)); if (n === 0) n = to - i; if (t === name) return [i + 8, i + n]; if (n < 8) return null; i += n; } return null; }
function mp4(f) { const b = fs.readFileSync(path.join(root, f)), mo = box(b, 'moov'), mv = box(b, 'mvhd', mo[0], mo[1]); const v1 = b[mv[0]] === 1, ts = b.readUInt32BE(mv[0] + (v1 ? 20 : 12)), d = v1 ? Number(b.readBigUInt64BE(mv[0] + 24)) : b.readUInt32BE(mv[0] + 16);
  const tr = box(b, 'trak', mo[0], mo[1]), tk = box(b, 'tkhd', tr[0], tr[1]); return { bytes: b.length, secs: d / ts, w: b.readUInt32BE(tk[1] - 8) / 65536, h: b.readUInt32BE(tk[1] - 4) / 65536, avc: b.includes(Buffer.from('avc1')), sound: b.includes(Buffer.from('mp4a')), fast: mo[0] < box(b, 'mdat')[0] }; }

test('the four films are there: upright, about seconds, light enough for a phone, no sound, start before they are all loaded', () => {
  for (const n of NAMES) {
    const m = mp4('media/inside/' + n + '.mp4'); assert.ok(m.avc, n + ': every phone can play it'); assert.equal(m.sound, false, n); assert.deepEqual([m.w, m.h], [720, 900], n);
    assert.ok(m.secs >= 5 && m.secs <= 9, n + ' ' + m.secs); assert.ok(m.bytes > 60000 && m.bytes < 950000, n + ' ' + m.bytes); assert.ok(m.fast, n + ': moov before mdat');
    for (const s of ['', '-s']) { const j = fs.readFileSync(path.join(root, 'media/inside/' + n + s + '.jpg')); assert.ok(j[0] === 0xFF && j[1] === 0xD8 && j.length < 120000, n + s + '.jpg'); }
  }
  const all = NAMES.map(n => fs.readFileSync(path.join(root, 'media/inside/' + n + '.mp4')).toString('base64').slice(2000, 6000)); assert.equal(new Set(all).size, 4, 'four different films');
});
test('the story fits the plate: a friendly one starts with the net, every other one with the rush; each film once', () => {
  assert.deepEqual(F.plan('calm'), ['slow', 'door', 'move']); assert.deepEqual(F.plan('rush'), ['rush', 'door', 'slow', 'move']);
  assert.deepEqual([F.calm(80), F.calm(79), F.calm(0), F.calm(null, 'low'), F.calm(null, 'high'), F.calm(null, '')], [true, false, false, true, false, false]);
});
test('words: three languages, short, no number, no promise, no guilt', () => {
  for (const k of Object.keys(F.TX)) { assert.equal(F.TX[k].length, 3, k); assert.ok(F.TX[k].every(x => x.trim()), k); }
  for (const n of NAMES) for (let i = 0; i < 3; i++) { const h = F.TX[n][i], s = F.TX[n + 'S'][i]; assert.ok(h.length <= 28, h); assert.ok(s.length <= 125, s.length + ' ' + s);
    assert.ok(!/\d|%|mg|heal|cure|heilt|cura|diabet|krank|enferm|bad for|schlecht|gift|poison|must|musst|debes/i.test(h + ' ' + s), h + ' ' + s); assert.ok(!/[\u{1F300}-\u{1FAFF}!]/u.test(h + s)); }
});
test('the row stands with the score on the meal page, not for a visitor, and is ready made markup', () => {
  const post = { id: '1', src: 'https://x.example/a.jpg', title: 'Pancakes', lvl: 'high', by: 'Lena', md: { name: 'Pancakes', lvl: 'high', items: [{ name: 'Pancakes', portion: '3', v: 'NEIN' }] } };
  const on = C.pageHTML(post, { l: 'en', inside: '<button data-ifm="rush"></button>' }), sec = on.slice(on.indexOf('data-lm-score'), on.indexOf('</section>', on.indexOf('data-lm-score')));
  assert.ok(sec.includes('data-ifm="rush"'), 'inside the score block'); assert.ok(!C.pageHTML(post, { l: 'en', public: true, inside: '<button data-ifm="rush"></button>' }).includes('data-ifm'));
  assert.match(R('meal-detail.js'), /inside = pub \|\| !root\.LowiInsideFilm \? '' : root\.LowiInsideFilm\.tile\(/);
  assert.match(R('index.html'), /<script defer src="inside-film\.js\?v=\d{8}-\d{6}"><\/script>/); assert.ok(R('sw.js').includes('"inside-film.js"'));
});

/* a small pretend page: enough of a document for one dialog */
function world(o = {}) {
  const made = []; let rows = [];
  class El { constructor(t) { this.tagName = t.toUpperCase(); this.attr = {}; this.kids = {}; this.on = {}; this.style = {}; this.textContent = ''; this.hidden = false; this.isConnected = false; const c = new Set(); this.classList = { add: (...a) => a.forEach(x => c.add(x)), remove: (...a) => a.forEach(x => c.delete(x)), contains: x => c.has(x) }; made.push(this); }
    setAttribute(k, v) { this.attr[k] = String(v); if (k === 'src') this.src = v; } getAttribute(k) { return k in this.attr ? this.attr[k] : null; } removeAttribute(k) { delete this.attr[k]; } addEventListener(k, f) { (this.on[k] = this.on[k] || []).push(f); }
    fire(k, e) { (this.on[k] || []).forEach(f => f(Object.assign({ preventDefault() { }, stopPropagation() { } }, e))); } querySelector(q) { return this.kids[q] || (this.kids[q] = new El(q === 'video' ? 'video' : 'x')); } querySelectorAll() { return []; } focus() { } remove() { this.isConnected = false; } load() { } pause() { this.paused = true; }
    set src(v) { this.attr.src = v; } get src() { return this.attr.src; } play() { this.played = (this.played || 0) + 1; return o.refuse ? Promise.reject(new Error('NotAllowedError')) : Promise.resolve(); } }
  const D = { documentElement: { lang: o.lang || 'en' }, head: { appendChild() { } }, body: { appendChild(e) { e.isConnected = true; } }, createElement: t => new El(t), getElementById: () => null, querySelectorAll: () => [], addEventListener(k, f) { (this.l = this.l || {})[k] = f; }, activeElement: null };
  const W = { document: D, navigator: { connection: { saveData: !!o.save } }, matchMedia: () => ({ matches: !!o.calm }), setTimeout: () => 0, clearTimeout() { }, getComputedStyle: () => ({ zIndex: 'auto' }), LowiBackStack: { push: (id, c) => rows.push({ id, close: c }), drop: id => { rows = rows.filter(x => x.id !== id); }, top: () => rows[rows.length - 1] || null, back: () => { const r = rows.pop(); if (r) r.close(); return !!r; } } };
  W.window = W; vm.runInContext(src, vm.createContext(W)); return { W, D, F: W.LowiInsideFilm, stack: () => rows.map(x => x.id) };
}
const click = (el, a) => el.fire('click', { target: { closest: q => (q === '[data-ifm-a]' ? { getAttribute: () => a } : null) } });

test('a tap opens one page; Next goes on, the last button and Back close it in one step; the film is let go', () => {
  const w = world(), el = w.F.open('rush'), v = el.querySelector('video'); assert.equal(w.F.open('calm'), el, 'never two pages'); assert.deepEqual(w.stack(), ['inside']);
  assert.equal(v.getAttribute('src'), 'media/inside/rush.mp4?v=1'); assert.equal(v.played, 1); assert.equal(el.querySelector('.ifm-b h2').textContent, F.TX.rush[0]); assert.equal(el.querySelector('.ifm-h small').textContent, '1 / 4');
  click(el, 'next'); click(el, 'next'); assert.equal(v.getAttribute('src'), 'media/inside/slow.mp4?v=1'); assert.equal(el.querySelector('.ifm-n').textContent, 'Next'); click(el, 'next'); assert.equal(el.querySelector('.ifm-n').textContent, 'Done');
  click(el, 'next'); assert.equal(w.F.isOpen(), false); assert.deepEqual(w.stack(), []); assert.equal(v.getAttribute('src'), null);
  const b = w.F.open('calm'); b.fire('keydown', { key: 'Escape' }); assert.equal(w.F.isOpen(), false); assert.deepEqual(w.stack(), []);
});
test('nothing plays by itself: Reduce Motion and "save data" show the picture and a Play button; a refusal is no error; no internet is said', async () => {
  for (const o of [{ calm: true }, { save: true }]) { const w = world(o), el = w.F.open('rush'), v = el.querySelector('video'); assert.equal(v.played, undefined); assert.equal(el.querySelector('.ifm-f img').src, 'media/inside/rush-s.jpg?v=1', 'the picture that tells the story'); click(el, 'play'); assert.equal(v.played, 1); }
  const r = world({ refuse: true }), a = r.F.open('rush'); await new Promise(x => setImmediate(x)); assert.ok(!a.classList.contains('wait') && !a.classList.contains('run'), 'the Play button shows'); assert.ok(a.querySelector('[role=alert]').hidden);
  const n = world({ lang: 'de' }), e = n.F.open('rush'), v = e.querySelector('video'); v.fire('error'); assert.equal(e.querySelector('[role=alert]').textContent, F.TX.miss[1]); assert.equal(e.querySelector('[role=alert]').hidden, false);
  assert.ok(!/localStorage|sessionStorage|fetch\(|addXP|awardWith|LowiNotice/.test(src), 'it keeps nothing, asks nobody, pays nothing'); assert.match(src, /muted loop playsinline/); assert.ok(!/\bautoplay\b/.test(src.slice(src.indexOf("'use strict'"))));
});
