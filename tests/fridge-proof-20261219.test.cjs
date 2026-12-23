// 19 Dec 2026 (Emmanuel: "there should be like an annoying kitchen fridge check ... they need to prove that they've bought the ingredients
// ... every week ... take a picture, and based on the date of the picture ... the metadata ... either with the Quittung ... or by taking a
// picture of their grocery. And we need to determine for them all the things that they need to have in their fridge ... the essentials at
// home"; "nothing enters my home without being scanned. That's how my fridge became a safe place").
// kitchen-proof-core.js (rules), kitchen-proof.js (inside the Kitchen), fridge-kitchen.js (room for it), lowi-ai "groceries".
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const C = require('../kitchen-proof-core.js');
const DAY = 864e5;
const at = (y, m, d, h) => new Date(y, m - 1, d, h == null ? 12 : h).getTime();

/* a JPEG with an EXIF block that carries DateTimeOriginal (or another tag), little or big endian */
function jpeg(dateStr, o) {
  o = o || {}; const le = o.le !== false, tag = o.tag || 0x9003;
  const s = Buffer.from(dateStr + '\0', 'latin1'), t = Buffer.alloc(44 + s.length);
  const w16 = (p, v) => (le ? t.writeUInt16LE(v, p) : t.writeUInt16BE(v, p)), w32 = (p, v) => (le ? t.writeUInt32LE(v, p) : t.writeUInt32BE(v, p));
  t.write(le ? 'II' : 'MM', 0, 'latin1'); w16(2, 42); w32(4, 8);
  w16(8, 1); w16(10, 0x8769); w16(12, 4); w32(14, 1); w32(18, 26); w32(22, 0);
  w16(26, 1); w16(28, tag); w16(30, 2); w32(32, s.length); w32(36, 44); w32(40, 0); s.copy(t, 44);
  const body = Buffer.concat([Buffer.from('Exif\0\0', 'latin1'), t]);
  const app1 = Buffer.concat([Buffer.from([0xFF, 0xE1, (body.length + 2) >> 8, (body.length + 2) & 255]), body]);
  const app0 = Buffer.from([0xFF, 0xE0, 0, 16, 0x4A, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0]);
  return new Uint8Array(Buffer.concat([Buffer.from([0xFF, 0xD8]), o.jfif ? app0 : Buffer.alloc(0), app1, Buffer.from([0xFF, 0xDA, 0, 2, 1, 2, 3, 0xFF, 0xD9])]));
}

/* ---------- the date of a picture ---------- */
test('EXIF DateTimeOriginal is read from a JPEG APP1 block, little and big endian, also behind a JFIF block', () => {
  const want = new Date(2026, 11, 14, 9, 30, 5).getTime();
  assert.strictEqual(C.exifDate(jpeg('2026:12:14 09:30:05')), want);
  assert.strictEqual(C.exifDate(jpeg('2026:12:14 09:30:05', { le: false })), want);
  assert.strictEqual(C.exifDate(jpeg('2026:12:14 09:30:05', { jfif: true })), want);
  assert.strictEqual(C.exifDate(jpeg('2026:12:14 09:30:05').buffer), want, 'an ArrayBuffer works too');
  assert.strictEqual(C.exifDate(jpeg('2026:12:14 09:30:05', { tag: 0x9004 })), want, 'DateTimeDigitized when there is no DateTimeOriginal');
});
test('no readable EXIF date is 0, never a throw: other tags, HEIC, PNG, broken or cut files', () => {
  assert.strictEqual(C.exifDate(jpeg('2026:12:14 09:30:05', { tag: 0x0132 })), 0, 'the file-change tag is not the day it was taken');
  assert.strictEqual(C.exifDate(jpeg('0000:00:00 00:00:00')), 0);
  assert.strictEqual(C.exifDate(jpeg('not a date at all!!')), 0);
  assert.strictEqual(C.exifDate(new Uint8Array([0, 0, 0, 0x18, 0x66, 0x74, 0x79, 0x70, 0x68, 0x65, 0x69, 0x63])), 0, 'HEIC');
  assert.strictEqual(C.exifDate(new Uint8Array([0x89, 0x50, 0x4E, 0x47, 13, 10, 26, 10])), 0, 'PNG');
  assert.strictEqual(C.exifDate(new Uint8Array(0)), 0); assert.strictEqual(C.exifDate(null), 0); assert.strictEqual(C.exifDate(undefined), 0);
  const good = jpeg('2026:12:14 09:30:05');
  for (let n = 0; n < good.length; n++) assert.doesNotThrow(() => C.exifDate(good.slice(0, n)));
  for (let i = 0; i < 300; i++) { const b = good.slice(); b[(i * 37) % b.length] = (i * 101) & 255; b[(i * 53 + 7) % b.length] = 0xFF; assert.doesNotThrow(() => C.exifDate(b)); const v = C.exifDate(b); assert.ok(v === 0 || v > 0); }
  const huge = jpeg('2026:12:14 09:30:05'); huge[0x1E] = 0xFF; huge[0x1F] = 0xFF; assert.doesNotThrow(() => C.exifDate(huge));
});
test('the picture’s own date: EXIF first, else the file’s last-modified time', () => {
  assert.strictEqual(C.photoDate(5, 9), 5); assert.strictEqual(C.photoDate(0, 9), 9); assert.strictEqual(C.photoDate(0, 0), 0); assert.strictEqual(C.photoDate(undefined, undefined), 0);
});
test('proof rules: the camera now counts; a library picture only when its own date is within the last 7 days', () => {
  const now = at(2026, 12, 19);
  assert.deepStrictEqual(C.judge({ how: 'camera' }, now), { ok: true, why: '', date: now, src: 'now' });
  assert.strictEqual(C.judge({ how: 'library', exif: now - 2 * DAY }, now).ok, true);
  assert.strictEqual(C.judge({ how: 'library', exif: now - 7 * DAY }, now).ok, true, 'exactly a week ago still counts');
  const old = C.judge({ how: 'library', exif: now - 8 * DAY, lastModified: now }, now);
  assert.deepStrictEqual([old.ok, old.why, old.src, old.date], [false, 'old', 'exif', now - 8 * DAY], 'EXIF wins over a fresh file date');
  assert.deepStrictEqual([C.judge({ how: 'library', lastModified: now - 3 * DAY }, now).ok, C.judge({ how: 'library', lastModified: now - 3 * DAY }, now).src], [true, 'file'], 'HEIC without EXIF: the file date');
  assert.strictEqual(C.judge({ how: 'library', lastModified: now - 30 * DAY }, now).why, 'old');
  assert.strictEqual(C.judge({ how: 'library' }, now).why, 'nodate'); assert.strictEqual(C.judge({ how: 'library' }, now).ok, false);
  assert.strictEqual(C.judge({ how: 'library', exif: now + 3 * DAY }, now).why, 'future');
  assert.strictEqual(C.judge({ how: 'library', exif: now + DAY / 2 }, now).ok, true, 'a few hours ahead is a clock or a time zone');
  assert.strictEqual(C.judge({ how: 'camera', exif: now - 20 * DAY }, now).why, 'old', 'a "camera" file that says it is weeks old was not taken now');
  assert.strictEqual(C.judge({ how: 'camera', exif: now - 60000 }, now).ok, true);
  assert.strictEqual(C.judge({}, now).ok, false, 'no source named counts as the library');
});

/* ---------- the week ---------- */
test('the week starts on Sunday until the first check, then on the weekday of the first check', () => {
  const wed = at(2026, 12, 16);                                        /* a Wednesday */
  assert.strictEqual(new Date(wed).getDay(), 3);
  let s = C.parse(null);
  assert.strictEqual(C.DEFAULT_DOW, 0); assert.strictEqual(C.status(s, wed), 'open');
  assert.strictEqual(new Date(C.weekStart(wed, 0)).getDay(), 0); assert.strictEqual(C.ymd(C.weekStart(wed, 0)), '2026-12-13');
  s = C.prove(s, wed, 'camera', 'groceries', 5);
  assert.strictEqual(s.dow, 3); assert.strictEqual(C.status(s, wed), 'done'); assert.strictEqual(C.last(s), wed);
  assert.strictEqual(C.status(s, at(2026, 12, 22, 23)), 'done', 'Tuesday night: still this week');
  assert.strictEqual(C.status(s, at(2026, 12, 23, 0)), 'open', 'the next Wednesday it asks again');
  assert.strictEqual(C.ymd(C.nextAt(s, wed)), '2026-12-23');
  const s2 = C.prove(s, at(2026, 12, 25), 'library', 'receipt', 0);
  assert.strictEqual(s2.dow, 3, 'the weekday stays the one of the first check');
  assert.deepStrictEqual(s2.proofs.map(p => [p.how, p.what]), [['camera', 'groceries'], ['library', 'receipt']]);
});
test('put off for today: it steps aside, and is back the next day', () => {
  const d = at(2026, 12, 19, 10); let s = C.putOff(C.parse(null), d);
  assert.strictEqual(C.status(s, d), 'later'); assert.strictEqual(C.status(s, at(2026, 12, 19, 23)), 'later');
  assert.strictEqual(C.status(s, at(2026, 12, 20, 0)), 'open');
  s = C.prove(s, at(2026, 12, 19, 11), 'camera', 'groceries', 1);
  assert.strictEqual(s.off, ''); assert.strictEqual(C.status(s, d), 'done');
});
test('the streak counts proven weeks in a row, and waits while this week is still open', () => {
  let s = C.parse(null); const w0 = at(2026, 11, 1);                 /* a Sunday */
  assert.strictEqual(C.weeks(s, w0), 0);
  for (const k of [0, 1, 2]) s = C.prove(s, w0 + k * 7 * DAY + DAY, 'camera', 'groceries', 0);
  assert.strictEqual(C.weeks(s, w0 + 2 * 7 * DAY + 2 * DAY), 3);
  assert.strictEqual(C.weeks(s, w0 + 3 * 7 * DAY + DAY), 3, 'week 4 is open: the three stay');
  assert.strictEqual(C.weeks(s, w0 + 4 * 7 * DAY + DAY), 0, 'a whole week missed: it starts again, quietly');
  s = C.prove(s, w0 + 4 * 7 * DAY + DAY, 'camera', 'groceries', 0);
  assert.strictEqual(C.weeks(s, w0 + 4 * 7 * DAY + DAY), 1);
  assert.strictEqual(C.weeks(C.prove(s, w0 + 4 * 7 * DAY + 2 * DAY, 'camera', 'groceries', 0), w0 + 4 * 7 * DAY + 3 * DAY), 1, 'two pictures in one week are one week');
});
test('weeks are whole local days: a clock change (daylight saving) never moves a week', () => {
  for (const dow of [0, 1, 3, 6]) for (let i = 0; i < 400; i++) {
    const ts = at(2026, 1, 1, 0) + i * DAY + 3600e3 * (i % 24);
    const st = C.weekStart(ts, dow), d = new Date(st);
    assert.strictEqual(d.getDay(), dow); assert.strictEqual(d.getHours(), 0); assert.ok(st <= ts && ts - st < 7 * DAY + 2 * 3600e3);
    assert.strictEqual(C.weekNo(st, dow), C.weekNo(ts, dow)); assert.strictEqual(C.weekNo(st - 1, dow), C.weekNo(ts, dow) - 1);
  }
});
test('stored state: anything broken becomes a clean state, proofs are kept in order and capped', () => {
  for (const raw of [null, '', '{', '[]', '{"proofs":7}', '{"dow":9,"off":"soon","proofs":[null,{"at":-1},{"at":"x"}]}']) assert.deepStrictEqual(C.parse(raw), { v: 1, dow: null, proofs: [], off: '' });
  const many = { dow: 2, proofs: Array.from({ length: 300 }, (_, i) => ({ at: 1e12 + (300 - i) * DAY, how: 'x', what: 'y', n: 1e9 })) };
  const s = C.parse(JSON.stringify(many));
  assert.strictEqual(s.proofs.length, 160); assert.ok(s.proofs.every((p, i) => !i || p.at > s.proofs[i - 1].at)); assert.deepStrictEqual([s.proofs[0].how, s.proofs[0].what, s.proofs[0].n], ['camera', 'groceries', 99]);
  assert.strictEqual(C.KEY, 'lowispike.kitchenproof.v1', 'a lowispike.* key: it travels with the account like the kitchen itself');
  assert.strictEqual(C.setCount(C.prove(null, 1e12, 'camera', 'groceries', 0), 7).proofs[0].n, 7);
});

/* ---------- the weekly essentials ---------- */
test('the weekly essentials: 12 to 16 whole-food staples in six groups, every one a food of the kitchen’s own catalogue', () => {
  const K = boot().K;
  assert.ok(C.ESSENTIALS.length >= 12 && C.ESSENTIALS.length <= 16, String(C.ESSENTIALS.length));
  assert.deepStrictEqual([...new Set(C.ESSENTIALS.map(e => e.g))], C.GROUPS, 'protein, vegetables, fruit, fibre, healthy fats, basics');
  assert.strictEqual(new Set(C.ESSENTIALS.map(e => e.id)).size, C.ESSENTIALS.length);
  for (const d of [[], ['veg'], ['nofish'], ['nodairy'], ['veg', 'nodairy']]) for (const e of C.essentials(d)) {
    assert.ok(e.keys.indexOf(e.buy) >= 0, e.id); for (const k of e.keys) assert.ok(K.CAT[k], 'not in the catalogue: ' + k);
  }
  const all = C.ESSENTIALS.reduce((a, e) => a.concat(e.keys), []); assert.strictEqual(new Set(all).size, all.length, 'a food counts for one staple only');
});
test('insulin-friendly by the app’s own food rules: everything the list asks to buy is rated JA (green in the kitchen)', () => {
  const P = require('../food-policy-core.js'), K = boot().K;
  for (const d of [[], ['veg'], ['nodairy']]) for (const e of C.essentials(d)) {
    assert.ok(K.rate(e.buy) === 'ok' || (e.buy === 'oil' && K.rate(e.buy) === ''), e.buy + ' is not green in the kitchen');
    /* the catalogue calls it "Oil"; the staple is olive oil, which is what the rules rate */
    assert.strictEqual(P.rateName(e.buy === 'oil' ? 'Olive oil' : K.CAT[e.buy].n[0]).verdict, 'JA', e.buy);
  }
  const buys = C.ESSENTIALS.map(e => e.buy);
  for (const no of ['lentils', 'beans', 'oats', 'rice', 'pasta', 'bread', 'potato', 'banana', 'juice', 'cereal', 'honey', 'chips', 'chocolate', 'cookies', 'cake', 'cola', 'pork', 'bacon', 'sausage'])
    assert.ok(buys.indexOf(no) < 0 && !C.ESSENTIALS.some(e => e.keys.indexOf(no) >= 0), no + ' is not a weekly essential');
});
test('what the person does not eat (the weekly basket’s answer) changes the list: no chicken or fish for a vegetarian', () => {
  const ids = d => C.essentials(d).map(e => e.id), keys = d => C.essentials(d).reduce((a, e) => a.concat(e.keys), []);
  assert.deepStrictEqual(ids([]), C.ESSENTIALS.map(e => e.id));
  const veg = keys(['veg']);
  for (const k of ['chicken', 'turkey', 'salmon', 'fish', 'tuna', 'sardines', 'mackerel', 'shrimp']) assert.ok(veg.indexOf(k) < 0, k);
  assert.ok(veg.indexOf('tofu') >= 0 && veg.indexOf('eggs') >= 0);
  assert.ok(keys(['nofish']).indexOf('salmon') < 0 && keys(['nofish']).indexOf('chicken') >= 0);
  assert.ok(keys(['nodairy']).indexOf('quark') < 0 && keys(['nodairy']).indexOf('yogurt') < 0 && keys(['nodairy']).indexOf('tofu') >= 0);
  assert.strictEqual(ids(['veg', 'nodairy']).filter(x => x === 'tofu').length, 1, 'tofu once');
  assert.deepStrictEqual(ids(['nobeef', 'something', 7]), ids([]), 'unknown answers change nothing');
  assert.deepStrictEqual(ids('veg'), ids([]));
  for (const d of [['veg'], ['veg', 'nodairy', 'nofish']]) assert.ok(C.essentials(d).length >= 12, 'still a full list');
});
test('have / missing comes from what is in the kitchen now: fridge, pantry and the baskets just brought home', () => {
  const kit = { fridge: [{ k: 'eggs', n: 1 }, { k: 'turkey', n: 1 }], cab: [{ k: 'garlic', n: 1 }], bag: [{ k: 'cauliflower', n: 1 }, { k: '', name: 'Something', n: 1 }], list: [{ k: 'spinach', n: 1 }, { k: 'eggs', n: 1 }] };
  const rows = C.check(kit, []), by = id => rows.find(r => r.id === id);
  assert.deepStrictEqual([by('eggs').have, by('poultry').have, by('poultry').k, by('onion').k, by('broccoli').k], [true, true, 'turkey', 'garlic', 'cauliflower'], 'the food that is there names the row');
  assert.deepStrictEqual([by('fish').have, by('fish').k, by('fish').listed], [false, 'salmon', false]);
  assert.deepStrictEqual([by('greens').have, by('greens').listed], [false, true]);
  assert.deepStrictEqual(C.counts(rows), { have: 4, all: 15, missing: 11 });
  const buy = C.toBuy(rows);
  assert.strictEqual(buy.length, 10); assert.ok(buy.indexOf('spinach') < 0, 'already on the list'); assert.ok(buy.indexOf('eggs') < 0); assert.ok(buy.indexOf('salmon') >= 0);
  assert.deepStrictEqual(C.counts(C.check(null, [])), { have: 0, all: 15, missing: 15 }); assert.strictEqual(C.toBuy(C.check({}, [])).length, 15);
});

/* ---------- inside the Kitchen ---------- */
function boot(saved, proof, extra) {
  const store = {}; if (saved) store['lowispike.kitchen.v1'] = JSON.stringify(saved); if (proof) store[C.KEY] = JSON.stringify(proof); Object.assign(store, extra || {});
  const events = [], listeners = {};
  const W = { localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } }, navigator: {}, LowiFoodPolicy: require('../food-policy-core.js'), LowiKitchenProofCore: C,
    dispatchEvent: e => { events.push(e); return true; }, CustomEvent: function (type, o) { this.type = type; this.detail = o && o.detail; } };
  W.window = W;
  const D = { documentElement: { lang: 'en', classList: { add() {}, remove() {} } }, getElementById: () => null, addEventListener: (t, f) => { (listeners[t] = listeners[t] || []).push(f); } };
  const ctx = { window: W, document: D, localStorage: W.localStorage, navigator: W.navigator, CustomEvent: W.CustomEvent, JSON, Math, Date, setTimeout, clearTimeout, isFinite, parseFloat, Promise, Uint8Array, Object, String, Array };
  vm.runInNewContext(R('fridge-kitchen.js'), ctx); vm.runInNewContext(R('kitchen-proof.js'), ctx);
  return { W, K: W.LowiKitchen, P: W.LowiKitchenProof, store, events, listeners };
}
test('the Kitchen shows the open check first: one card with Show it now / Not today and the essentials count; never a guilt word', () => {
  const b = boot({ v: 2, fridge: [{ k: 'eggs', n: 1 }], cab: [], bag: [], list: [], buys: [] }); b.W.__lowiProofNow = at(2026, 12, 19);
  assert.strictEqual(b.P.status(), 'open'); assert.strictEqual(b.P.weeks(), 0); assert.strictEqual(b.P.last(), 0);
  const h = b.P.cardHTML();
  // changed 24 Dec 2026 (the rooms redesign, Emmanuel: "An 80-year-old person would know how to use it, and an 8-year-old"): the card says what it wants in plain
  // words ("Your weekly shopping photo", Take the photo / Not today); the foods-to-keep count left the card and is its own worded row
  // below the shelves (rowsHTML), "1 of 15 are there" instead of the bare 1/15
  assert.match(h, /class="kp-card"/); assert.match(h, /Your weekly shopping photo/); assert.match(h, /data-kp="check"/); assert.match(h, /data-kp="later"/); assert.match(h, />Take the photo</); assert.match(h, />Not today</);
  const rw = b.P.rowsHTML(); assert.match(rw, /data-kp="ess"/); assert.match(rw, />Foods to keep at home</); assert.match(rw, />1 of 15 are there</);
  // changed 25 Dec 2026 (tester in the rooms redesign: "That keeps it a safe place." is not understandable): the card says the benefit in plain words
  assert.match(h, /Then you always see what you have at home\./); assert.doesNotMatch(h, /safe place/);
  /* the kitchen puts it before the fridge */
  const src = R('fridge-kitchen.js'); const i = src.indexOf("proofCall('cardHTML', '')"), j = src.indexOf("'<div class=\"kg-stage\">'");
  assert.ok(i > 0 && j > i && j - i < 200, 'the card comes right before the stage with the fridge');
});
test('a checked week shows the slim row with the streak as a symbol and a number; put off shows the camera instead', () => {
  const now = at(2026, 12, 19);
  let b = boot(null, C.prove(C.prove(null, now - 7 * DAY, 'camera', 'groceries', 3), now, 'camera', 'groceries', 2)); b.W.__lowiProofNow = now;
  assert.strictEqual(b.P.status(), 'done'); assert.strictEqual(b.P.weeks(), 2); assert.strictEqual(b.P.last(), now);
  // changed 24 Dec 2026 (the rooms redesign, Emmanuel: "An 80-year-old person would know how to use it, and an 8-year-old"): once the week is done or put off there is
  // no card at all; the slim rows live below the shelves (rowsHTML) and say it in words: "Done for this week · 2 weeks in a row" instead of
  // a medal emoji with a bare number, and "Weekly shopping photo · Take it now" instead of a camera symbol
  assert.strictEqual(b.P.cardHTML(), '');
  let h = b.P.rowsHTML();
  assert.match(h, /class="kp-strip"/); assert.doesNotMatch(h, /class="kp-card"/); assert.doesNotMatch(h, /data-kp="check"/);
  assert.match(h, /class="kp-done-row kg-rowb">/); assert.match(h, />Done for this week · [^<]*2[^<]*</); assert.doesNotMatch(h, /🏅/);
  b = boot(null, C.putOff(null, now)); b.W.__lowiProofNow = now;
  assert.strictEqual(b.P.cardHTML(), '');
  h = b.P.rowsHTML(); assert.strictEqual(b.P.status(), 'later'); assert.match(h, /class="kp-strip"/); assert.match(h, /class="kp-cam kg-rowb" data-kp="check" aria-label="This week’s kitchen check"/); assert.match(h, />Weekly shopping photo<\/span><small>Take it now</);
  b.W.__lowiProofNow = now + DAY; assert.strictEqual(b.P.status(), 'open'); assert.match(b.P.cardHTML(), /class="kp-card"/, 'the next day the card is back');
});
test('copy in English, German and Spanish, short and kind: no guilt, no shaming, no claim that a picture cannot be faked', () => {
  const src = R('kitchen-proof.js'); const m = /const S = \{([\s\S]*?)\n    \};/.exec(src); assert.ok(m);
  const S = vm.runInNewContext('({' + m[1] + '})');
  const keys = Object.keys(S); assert.ok(keys.length > 50);
  for (const k of keys) { assert.strictEqual(S[k].length, 3, k); for (const s of S[k]) { assert.ok(typeof s === 'string' && s.trim().length > 0, k); assert.ok(s.length <= 150, k + ' is long'); assert.doesNotMatch(s, /—/, k); } }
  const all = keys.map(k => S[k].join(' ')).join(' ').toLowerCase();
  for (const bad of ['fake', 'fälsch', 'falsa', 'cheat', 'schummel', 'trampa', 'betrug', 'liar', 'lüg', 'mentir', 'weight', 'gewicht', 'peso', 'fat ', 'dick', 'gord', 'lazy', 'faul', 'vago', 'shame', 'schäm', 'vergüenza', 'guilt', 'schuld', 'culpa', 'fail', 'versag', 'fracas', 'junk', 'must ', 'musst', 'debes', 'prove', 'beweis', 'demuestra', 'verified', 'verifiziert', 'fraud'])
    assert.ok(all.indexOf(bad) < 0, 'word in the copy: ' + bad);
  assert.match(S.old[0], /older than this week/); assert.match(S.old[1], /älter als diese Woche/); assert.match(S.old[2], /antes de esta semana/);
  // changed 25 Dec 2026 (same tester finding): the benefit in plain words in all three languages, no "safe place"
  for (const l of [0, 1, 2]) { assert.match(S.cardP[l], /see what you have at home|siehst du immer, was du zu Hause hast|siempre ves lo que tienes en casa/); assert.doesNotMatch([S.cardP[l], S.allThere[l], S.esFoot[l]].join(' '), /safe place|sicher|seguro/); }
  /* the honest limit is written down where engineers read it */
  assert.match(R('kitchen-proof-core.js'), /HONEST LIMIT: this is a nudge, not proof against cheating/); assert.match(R('DECISIONS.md'), /a nudge, not fraud-proof/);
});
test('German and Spanish cards', () => {
  // changed 24 Dec 2026 (the rooms redesign, Emmanuel: "An 80-year-old person would know how to use it, and an 8-year-old"): the new plain titles in German and Spanish
  for (const [lang, re] of [['de', /Dein Einkaufsfoto der Woche/], ['es', /Tu foto de la compra de la semana/]]) {
    const b = boot(null, null, { 'lowispike.lang': lang }); assert.match(b.P.cardHTML(), re);
    assert.match(b.P.sheetHTML('kpess'), lang === 'de' ? /Das sollte immer da sein/ : /Lo que conviene tener en casa/);
    assert.match(b.P.sheetHTML('kpcheck'), lang === 'de' ? /Jetzt ein Foto machen/ : /Hacer una foto ahora/);
  }
});
test('the essentials page: every staple with At home / Missing in words, and one tap puts all missing ones on the kitchen’s own shopping list', () => {
  const b = boot({ v: 2, fridge: [{ k: 'eggs', n: 1 }, { k: 'spinach', n: 1 }], cab: [{ k: 'almonds', n: 1 }], bag: [], list: [{ k: 'lemon', name: '', n: 1 }], buys: [] });
  let h = b.P.sheetHTML('kpess');
  // changed 24 Dec 2026 (the rooms redesign, Emmanuel: "An 80-year-old person would know how to use it, and an 8-year-old"): "essentials" became "Foods to keep at home",
  // and the button carries a line icon instead of the notepad emoji
  assert.match(h, /Foods to keep at home/); assert.match(h, /3 of 15 at home/); assert.strictEqual((h.match(/class="kp-it /g) || []).length, 15);
  assert.strictEqual((h.match(/kp-it kp-home/g) || []).length, 3); assert.strictEqual((h.match(/kp-it kp-onList/g) || []).length, 1); assert.strictEqual((h.match(/kp-it kp-miss/g) || []).length, 11);
  assert.match(h, /data-kp="addall"><svg class="kg-ic"[^>]*>.*?<\/svg>Put the 11 missing on my shopping list/); assert.doesNotMatch(h, /📝/);
  for (const g of ['Protein', 'Vegetables', 'Fruit', 'Fibre', 'Healthy fats', 'Basics']) assert.ok(h.indexOf('>' + g + '<') > 0, g);
  /* the tap (the kitchen is closed in this test, so the call goes straight to its list) */
  const n = b.K.listAddKeys(C.toBuy(b.P.essentials()));
  assert.strictEqual(n, 11); const list = b.K.state().list; assert.strictEqual(list.length, 12); assert.ok(list.every(x => x.k && !x.name));
  assert.strictEqual(b.K.listAddKeys(C.toBuy(b.P.essentials())), 0, 'a second tap adds nothing');
  h = b.P.sheetHTML('kpess'); assert.doesNotMatch(h, /data-kp="addall"/); assert.match(h, /What is missing is on your shopping list/);
  assert.strictEqual(JSON.parse(b.store['lowispike.kitchen.v1']).list.length, 12, 'the same store as the kitchen: no second list');
  assert.strictEqual(Object.keys(b.store).filter(k => /kitchen/.test(k)).length, 1, 'essentials keep nothing of their own');
});
test('a vegetarian (the weekly basket’s answer) is not told to buy chicken or fish', () => {
  const b = boot(null, null, { 'lowispike.weekshop.v1': JSON.stringify({ diet: ['veg'] }) });
  const h = b.P.sheetHTML('kpess'); assert.doesNotMatch(h, /Chicken|Salmon|Turkey|Fish/); assert.match(h, />Tofu</); assert.match(h, />Eggs</);
});
test('what the check brings home goes through the kitchen’s own path, and ticks the essentials and the shopping list', () => {
  const b = boot({ v: 2, fridge: [], cab: [], bag: [], list: [{ k: 'eggs', name: '', n: 1 }, { k: 'eggs', name: 'Bio Eier 10er', n: 1 }, { k: 'lemon', name: '', n: 1 }], buys: [] });
  assert.strictEqual(b.K.putKeys(['eggs', 'broccoli', 'nothing-like-this']), 2);
  assert.deepStrictEqual(b.K.state().bag.map(x => x.k), ['eggs', 'broccoli'], 'into the baskets, like a receipt');
  assert.deepStrictEqual(b.P.essentials().filter(r => r.have).map(r => r.id), ['eggs', 'broccoli']);
  assert.strictEqual(b.K.listDropHave(), 1); assert.deepStrictEqual(b.K.state().list.map(x => x.name || x.k), ['Bio Eier 10er', 'lemon'], 'a product the person wrote down by name stays');
});
test('fridge-kitchen.js gives the check room and nothing else: its sheets, its reader with the groceries action, the kitchen event', () => {
  const k = R('fridge-kitchen.js'), p = R('kitchen-proof.js');
  assert.match(k, /if \(kind\.indexOf\('kp'\) === 0\) \{\s*h = proofCall\('sheetHTML', '', kind\)/);
  assert.match(k, /act = src\.action === 'groceries' \? 'groceries' : 'receipt'/); assert.match(k, /A\.call\(\{ action: act, image: b64, keys \}\)/);
  assert.match(k, /if \(!receipts\.length && src\.onFail\) \{ src\.onFail\(err \|\| 'empty'\); return; \}/, 'an older server (bad_action), no network or a used-up allowance hands over politely');
  assert.match(k, /for \(const i of chosen\) \{ addTo\('bag', /, 'still the one way into the kitchen');
  assert.match(p, /new CustomEvent\('lowi:kitchen'/); assert.match(p, /onFail: fail, onPut: put/);
  assert.match(p, /save\(C\.prove\(load\(\), now\(\), o\.how, what, 0\)\); tell\(\{ checked: true \}\)/, 'the fresh picture is what checks the week');
  /* the back button of every page of the check is the kitchen's own one step */
  assert.match(p, /class="kg-close kg-bk2" data-kp="/); assert.match(k, /sh\.querySelector\('\.kg-sh-h \.kg-bk2'\)/);
  /* the camera goes off whenever its page goes */
  assert.match(p, /function sheetChange\(kind\) \{ if \(kind !== 'kpcam'\) camStop\(\);/); assert.match(k, /function shut\(\) \{ proofCall\('sheetChange', null, ''\);/); assert.match(k, /function close\(\) \{ if \(!ov\) return; proofCall\('sheetChange', null, ''\);/);
  assert.match(p, /capture="environment"/, 'where the live camera does not open, the phone’s own camera does');
  assert.doesNotMatch(p, /Notification|pushManager|showNotification|LowiN1|localStorage\.setItem\('lowi\.n1/, 'no notification of its own');
});
test('for the companion: last(), weeks(), status() and the one easy action a daily reminder may use, all read-only', () => {
  const now = at(2026, 12, 19); const b = boot(); b.W.__lowiProofNow = now;
  const before = JSON.stringify(b.store);
  const r = b.P.reminder();
  assert.strictEqual(r.id, 'kitchen-check'); assert.deepStrictEqual(Object.keys(r.line), ['en', 'de', 'es']); assert.strictEqual(typeof r.open, 'function');
  for (const l of ['en', 'de', 'es']) assert.ok(r.line[l].length > 10 && r.line[l].length < 90);
  b.P.last(); b.P.weeks(); b.P.status(); b.P.essentials(); b.P.cardHTML();
  assert.strictEqual(JSON.stringify(b.store), before, 'reading writes nothing'); assert.strictEqual(b.events.length, 0);
  const d = boot(null, C.prove(null, now, 'camera', 'groceries', 1)); d.W.__lowiProofNow = now; assert.strictEqual(d.P.reminder(), null, 'nothing to ask in a checked week');
  const l = boot(null, C.putOff(null, now)); l.W.__lowiProofNow = now; assert.strictEqual(l.P.reminder(), null, 'put off for today: quiet today');
});
test('loaded once, cached offline, and only inside the Kitchen: nothing on Home, in the dock or in the widget room’s own files', () => {
  const html = R('index.html'), sw = R('sw.js');
  const line = html.split('\n').find(l => l.indexOf('kitchen-proof.js') >= 0);
  assert.match(line, /^<link rel="stylesheet" href="kitchen-proof\.css\?v=([\d-]+)"><script src="kitchen-proof-core\.js\?v=\1"><\/script><script src="kitchen-proof\.js\?v=\1"><\/script>$/);
  assert.strictEqual(html.split('kitchen-proof').length - 1, 3);
  assert.ok(html.indexOf('kitchen-proof-core.js') < html.indexOf('kitchen-proof.js?') && html.indexOf('kitchen-proof.js?') < html.indexOf('<script src="cave-gifts.js') && html.indexOf('kitchen-proof.js?') < html.indexOf('fridge-kitchen.js?'));
  assert.match(sw, /STATIC\.push\("kitchen-proof\.css", "kitchen-proof-core\.js", "kitchen-proof\.js"\);/);
  for (const f of ['redesign-ward.js', 'home-orbit-v2.js', 'home-blooms-v2.js', 'redesign-p1.js', 'apple-ui.js']) if (fs.existsSync(path.join(__dirname, '..', f))) assert.doesNotMatch(R(f), /LowiKitchenProof|kitchen-proof/, f);
  const css = R('kitchen-proof.css');
  assert.match(css, /prefers-reduced-motion: reduce/);
  for (const sel of css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@media[^{]+\{/g, '').split('}').map(x => x.split('{')[0].trim()).filter(Boolean))
    for (const one of sel.split(',')) assert.match(one, /\.kp-|\.kg[ .-]|#kgOv/, 'a rule that could reach outside the Kitchen: ' + one);
});
test('the server reads a picture of the shopping as "groceries", in the receipt shape, with its own daily allowance', () => {
  const fn = R('supabase/functions/lowi-ai/index.ts');
  assert.match(fn, /\nLIMITS\.groceries = 12;/);
  assert.match(fn, /if \(action === "groceries"\) \{\n      const img = /, 'a photo only');
  assert.match(fn, /Only list what is really visible/); assert.match(fn, /price: 0, total: 0, food: true/);
  assert.match(fn, /return out\(req, 200, \{ ok: true, receipts: \[\{ store: "", date: "", items \}\] \}\);/, 'the receipt shape');
  assert.match(fn, /if \(!LIMITS\[action\]\) return out\(req, 400, \{ error: "bad_action" \}\)/, 'an older server says bad_action, and the client then asks the person to tap what they bought');
});
