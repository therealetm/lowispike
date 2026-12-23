// 24 Dec 2026, the rooms redesign, the Kitchen room (Emmanuel: "We need to redesign widget completely ... It's difficult to use on an iPad
// and on a phone ... I'm not just telling you to move things around. I'm telling you to redesign it so it works. An 80-year-old person would
// know how to use it, and an 8-year-old ... Same with the fridge, everything ... Don't make me have to go into the widget room to notice
// that there's even a tiny thing that is from the old design").
// fridge-kitchen.js / .css (the room), kitchen-proof.js / .css (the weekly shopping photo and the foods to keep at home).
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const C = require('../kitchen-proof-core.js');
const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}]/u;
const noSvg = h => h.replace(/<svg[\s\S]*?<\/svg>/g, '');
const text = h => noSvg(h).replace(/<[^>]+>/g, ' ');

function boot(saved, proof, extra) {
  const store = {}; if (saved) store['lowispike.kitchen.v1'] = JSON.stringify(saved); if (proof) store[C.KEY] = JSON.stringify(proof); Object.assign(store, extra || {});
  const W = { localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } }, navigator: {}, LowiFoodPolicy: require('../food-policy-core.js'), LowiKitchenProofCore: C,
    dispatchEvent: () => true, CustomEvent: function (type, o) { this.type = type; this.detail = o && o.detail; } };
  W.window = W;
  const D = { documentElement: { lang: 'en', classList: { add() {}, remove() {} } }, getElementById: () => null, addEventListener() {} };
  const ctx = { window: W, document: D, localStorage: W.localStorage, navigator: W.navigator, CustomEvent: W.CustomEvent, JSON, Math, Date, setTimeout, clearTimeout, isFinite, parseFloat, Promise, Uint8Array, Object, String, Array };
  vm.runInNewContext(R('fridge-kitchen.js'), ctx); vm.runInNewContext(R('kitchen-proof.js'), ctx);
  return { W, K: W.LowiKitchen, P: W.LowiKitchenProof, store };
}
const FULL = { v: 2, fridge: [{ k: 'eggs', name: '', n: 6, price: 2.19, shop: 'Lidl' }, { k: 'salmon', name: '', n: 1, price: 5.99, shop: 'Lidl' }], cab: [{ k: 'rice', name: '', n: 1, price: 1.99, shop: 'Lidl' }, { k: 'oats', name: '', n: 2 }], bag: [], list: [{ k: 'milk', name: '', n: 1 }, { k: 'tomato', name: '', n: 2 }], buys: [{ id: 'b0', ts: Date.now() - 17 * 864e5, shop: 'Lidl', items: [{ k: 'salmon', name: '', n: 1, price: 5.99 }] }, { id: 'b1', ts: Date.now() - 3 * 864e5, shop: 'Lidl', items: [{ k: 'salmon', name: '', n: 1, price: 5.99 }] }] };
const words = lang => { const src = R('fridge-kitchen.js'); const out = vm.runInNewContext('({' + /\n    const S = \{([\s\S]*?)\n    \};/.exec(src)[1] + '})'); const re = /Object\.assign\(S, (\{[\s\S]*?\n    \})\);/g; let m; while ((m = re.exec(src))) Object.assign(out, vm.runInNewContext('(' + m[1] + ')')); return out; };

test('the front page says everything in words: Add food, Shopping list, Cook, the two shelves by name, the spending and what to keep at home', () => {
  const b = boot(FULL); const h = b.K.frontHTML(), tx = text(h);
  for (const w of ['Add food', 'Shopping list', 'Cook', 'In my fridge', 'In my cupboard', 'Spent on food', 'a month', 'Foods to keep at home', 'insulin-friendly', 'not insulin-friendly'])
    assert.ok(tx.indexOf(w) >= 0, 'missing on the front page: ' + w);
  assert.match(h, /data-kg="add"[^>]*>(<svg[\s\S]*?<\/svg>)<span>Add food<\/span>/); assert.match(h, /class="kg-act kg-act-pri" data-kg="add"/);
  assert.strictEqual((h.match(/kg-act-pri/g) || []).length, 1, 'one main button');
  assert.match(h, /data-kg="list"[\s\S]{0,400}?<i[^>]*>2<\/i>/, 'the list button carries how many things are on the list');
  assert.match(tx, /7 foods/); assert.match(tx, /3 foods/);
  assert.match(tx, /Used something up\? Tap the food and choose “Used up”\./);
});
test('no emoji stands in for a button and no bare symbol for a word: the old notepad, money pill, round icon bar and baskets are gone', () => {
  const b = boot(FULL); const h = b.K.frontHTML();
  assert.doesNotMatch(noSvg(h).replace(/<span class="kg-fe"[\s\S]*?<\/span>/g, ''), EMOJI, 'an emoji in the front page chrome');
  for (const old of ['class="kg-bar"', 'class="kg-counter"', 'kg-bask', '/mo<', '📝', '🧾', 'data-kg="market"', 'data-kg="challenge"']) assert.ok(h.indexOf(old) < 0, 'old front page part: ' + old);
  /* every button of the front page has words or a spoken label */
  for (const m of h.match(/<button[\s\S]*?<\/button>/g)) assert.ok(/aria-label="[^"]+"/.test(m) || text(m).trim().length > 2, 'a button without words: ' + m.slice(0, 120));
  /* the pages: line icons from the one icon set, no emoji in the kitchen's own button and toast copy */
  const src = R('fridge-kitchen.js'), kp = R('kitchen-proof.js');
  for (const n of ['back', 'plus', 'list', 'pan', 'coin', 'cam', 'receipt', 'bin', 'check', 'x', 'share', 'fridge', 'shelf', 'home', 'swap']) assert.match(b.K.icon(n), /^<svg class="kg-ic" viewBox="0 0 24 24"[^>]*stroke="currentColor" stroke-width="2"/, n);
  assert.doesNotMatch(src, /'">‹<\/button>'/, 'no ‹ character as a Back button'); assert.doesNotMatch(kp, /'">‹<\/button>'/);
  for (const [k, v] of Object.entries(vm.runInNewContext('({' + /const S = \{([\s\S]*?)\n    \};/.exec(kp)[1] + '})'))) for (const s of v) assert.doesNotMatch(s, EMOJI, 'emoji in the weekly photo copy: ' + k);
});
test('every food on a shelf shows its picture and its name, with how many and its rating as a shape, not only a colour', () => {
  const b = boot(FULL); const h = b.K.frontHTML();
  assert.match(h, /aria-label="Eggs, 6, €2\.19, Insulin-friendly"/);
  assert.match(h, /<span class="kg-fl">Eggs<\/span>/); assert.match(h, /<span class="kg-fl">Rice<\/span>/);
  assert.match(h, /class="kg-n"[^>]*>6</);
  const css = R('fridge-kitchen.css'); const lay = css.slice(css.indexOf('24 Dec 2026, the rooms redesign'));
  assert.match(lay, /\.kg-dot\.kg-ok::?after|\.kg-dot\.kg-ok/, 'the friendly mark has its own shape'); assert.match(lay, /\.kg-legend/);
});
test('an empty kitchen says in words what is missing and what to do; spending says how to make it show', () => {
  const b = boot(null); const tx = text(b.K.frontHTML());
  assert.match(tx, /Your fridge is empty\. Tap “Add food” and put in what you have\./); assert.match(tx, /Nothing in the cupboard yet\./);
  assert.match(tx, /Add prices to see it/); assert.match(b.K.frontHTML(), /<b hidden>€0\.00<\/b>/, 'no €0.00 is shown while there are no prices');
  assert.match(tx, /0 of 15 are there/);
});
test('the weekly shopping photo: an open week is one worded card above the shelves; put off or done it is one worded row below them', () => {
  const now = new Date(2026, 11, 19, 12).getTime();
  let b = boot(FULL); b.W.__lowiProofNow = now; let h = b.K.frontHTML();
  assert.ok(h.indexOf('class="kp-card"') > 0 && h.indexOf('class="kp-card"') < h.indexOf('class="kg-stage"'));
  assert.match(text(h), /Your weekly shopping photo/); assert.match(h, /data-kp="check">(<svg[\s\S]*?<\/svg>)Take the photo</); assert.match(h, /data-kp="later">Not today</);
  assert.ok(h.indexOf('class="kp-strip"') > h.indexOf('class="kg-stage"'), 'the rows come after the shelves');
  b = boot(FULL, C.putOff(null, now)); b.W.__lowiProofNow = now; h = b.K.frontHTML();
  assert.ok(h.indexOf('class="kp-card"') < 0); assert.match(text(h), /Weekly shopping photo\s+Take it now/);
  b = boot(FULL, C.prove(null, now, 'camera', 'groceries', 2)); b.W.__lowiProofNow = now; h = b.K.frontHTML();
  assert.ok(h.indexOf('class="kp-card"') < 0); assert.match(text(h), /Weekly shopping photo\s+Done for this week/); assert.ok(h.indexOf('data-kp="check"') < 0);
});
test('foods to keep at home count what is really in the fridge and the cupboard', () => {
  const b = boot({ v: 2, fridge: [{ k: 'eggs', n: 1 }, { k: 'spinach', n: 1 }], cab: [{ k: 'almonds', n: 1 }], bag: [], list: [], buys: [] });
  assert.match(text(b.P.rowsHTML()), /Foods to keep at home\s+3 of 15 are there/);
  b.K.move(b.K.state().fridge[0].id, 'fridge', 'bin');
  assert.match(text(b.P.rowsHTML()), /2 of 15 are there/, 'used up: one fewer at home');
  assert.match(text(b.P.sheetHTML('kpess')), /2 of 15 at home/);
});
test('trackings stay true and nothing saved is lost: same key, same shape, a list item bought through the old API still lands in the kitchen', () => {
  const b = boot(FULL); const s = b.K.state();
  assert.deepStrictEqual(Object.keys(s).sort(), ['bag', 'buys', 'cab', 'fridge', 'freq', 'list', 'nospend', 'shop', 'v'].sort());
  assert.deepStrictEqual(s.fridge.map(x => [x.k, x.n]), [['eggs', 6], ['salmon', 1]]); assert.deepStrictEqual(s.cab.map(x => [x.k, x.n]), [['rice', 1], ['oats', 2]]);
  assert.deepStrictEqual(s.list.map(x => [x.k, x.n]), [['milk', 1], ['tomato', 2]]);
  assert.strictEqual(b.K.listAdd('Bananas'), true); assert.strictEqual(b.K.state().list.length, 3);
  const saved = JSON.parse(b.store['lowispike.kitchen.v1']); assert.strictEqual(saved.v, 2); assert.strictEqual(saved.list.length, 3);
  for (const it of saved.fridge.concat(saved.cab, saved.list)) for (const k of Object.keys(it)) assert.ok(['id', 'k', 'name', 'n', 'price', 'shop', 'img', 'at', 'pname', 'pos'].includes(k), 'a new field in a saved food: ' + k);
  assert.strictEqual(Object.keys(b.store).filter(k => /kitchen/.test(k)).length, 1, 'no second store');
  /* used up: out of the fridge, onto the list */
  const egg = b.K.state().fridge.find(x => x.k === 'eggs'); b.K.move(egg.id, 'fridge', 'bin');
  assert.strictEqual(b.K.state().fridge.find(x => x.k === 'eggs').n, 5); assert.ok(b.K.state().list.some(x => x.k === 'eggs'));
});
test('the pages behind every button: Add food by hand, the list with Add / Bought / X and its empty words, the food page with one main action', () => {
  const src = R('fridge-kitchen.js');
  /* Add food */
  assert.match(src, /else if \(kind === 'add'\) \{/); assert.match(src, /class="kg-f kg-addf" data-kg-it="' \+ k \+ '" data-zone="add"/);
  assert.match(src, /if \(a === 'addown'\) \{[^\n]*addTo\(to, \{ k, name: v, n: 1 \}\); placeAll\(\); save\(\);/, 'a food typed in the person’s own words is saved');
  assert.match(src, /zone === 'add'[\s\S]{0,300}?addTo\(to, \{ k, name: '', n: 1, price: lastPriceK\(k\) \}\); placeAll\(\); save\(\);/, 'a tapped food goes straight onto its shelf');
  /* shopping list */
  assert.match(src, /<form class="kg-ladd" data-kg-form="list">/); assert.match(src, /data-kg="bought"/); assert.match(src, /data-kg="unlist"/); assert.match(src, /t\('listEmpty2'\)/);
  assert.match(src, /if \(a === 'bought'\) \{ const x = find\('list', id\); if \(x\) \{ const to = where\(x\) === 'c' \? 'cab' : 'fridge'[^\n]*takeFrom\('list', id, x\.n\); addTo\(to, /, 'Bought puts the food on its shelf, not into a basket to sort again');
  /* a food's page */
  for (const a of ['iqm', 'iqp', 'ibin', 'imove', 'irm']) assert.match(src, new RegExp("a === '" + a + "'"), a);
  const item = src.slice(src.indexOf("} else if (kind === 'item') {"), src.indexOf("} else if (kind === 'list') {"));
  assert.strictEqual((item.match(/kg-pri/g) || []).length, 1, 'one main button on a food’s page'); assert.match(item, /class="kg-btn kg-wide kg-danger" data-kg="irm"/);
  assert.ok(item.indexOf('data-kg="ibin"') < item.indexOf('kg-sugbox'), 'what everybody needs comes before the product question');
  /* one Back per page, no second Done in the header */
  assert.match(src, /const head = \(title, act\) => '<div class="kg-sh-h"><button type="button" class="kg-close kg-bk2" data-kg="' \+ \(act \|\| 'shut'\) \+ '" aria-label="' \+ esc\(t\('back'\)\) \+ '">' \+ IC\.back \+ '<\/button>' \+ '<b>' \+ esc\(title\) \+ '<\/b><\/div>';/);
  assert.match(src, /head\(t\('rcOpt'\), rcFrom\)/, 'Back from the receipt page is the page it was opened from');
});
test('a photo that cannot be read says so in words, in three languages', () => {
  const S = words();
  for (const k of ['rcOff', 'rcFail', 'noFood', 'listEmpty2', 'fridgeEmpty', 'cabEmpty', 'spendNone']) { assert.ok(S[k], k); assert.strictEqual(S[k].length, 3, k); }
  assert.match(S.rcOff[0], /photo/i); assert.doesNotMatch(S.rcOff.join(' '), /error|fehler|failed/i);
  assert.match(R('fridge-kitchen.js'), /er\.textContent = t\(src\.files \? 'rcOff' : 'rcFail'\)/, 'a photo that could not be read and a pasted text that could not be read each get their own words');
});
test('all new words exist in English, German and Spanish, short, kind and without an emoji', () => {
  const S = words(); const keys = Object.keys(S); assert.ok(keys.length > 60);
  for (const k of ['addFoodB', 'listB', 'cookB', 'inFridge', 'inCab', 'nFoods', 'legOk', 'legHigh', 'spentFood', 'spP', 'newT', 'newP', 'addT', 'addPick', 'addFind', 'addOwn', 'rcOpt', 'rcOptS', 'nowFridge', 'nowCab', 'howLeft', 'usedOne', 'toCabB', 'toFridgeB', 'removeK', 'listPh', 'listAddB', 'boughtB', 'savedT'])
    assert.ok(S[k], 'missing: ' + k);
  for (const k of keys) { assert.strictEqual(S[k].length, 3, k); for (const s of S[k]) { assert.ok(typeof s === 'string' && s.trim(), k); assert.doesNotMatch(s, /—/, k); } }
  for (const k of ['addFoodB', 'listB', 'cookB', 'inFridge', 'inCab', 'spentFood', 'addT', 'usedOne', 'toCabB', 'toFridgeB', 'removeK', 'boughtB', 'rcOpt', 'listEmpty2', 'fridgeEmpty', 'cabEmpty', 'usedHint', 'newT', 'newP'])
    for (const s of S[k]) { assert.doesNotMatch(s, EMOJI, k); assert.ok(s.length <= 110, k + ' is long'); }
  const all = ['usedOne', 'removeK', 'listEmpty2', 'fridgeEmpty', 'cabEmpty', 'usedHint', 'rcOff', 'noFood', 'spP'].map(k => S[k].join(' ')).join(' ').toLowerCase();
  for (const bad of ['guilt', 'schuld', 'culpa', 'fail', 'versag', 'must ', 'musst', 'debes', 'waste', 'verschwend']) assert.ok(all.indexOf(bad) < 0, 'word in the copy: ' + bad);
  assert.match(R('fridge-kitchen.js'), /uM: \['a month', 'im Monat', 'al mes'\]/, 'the spending says "a month", not "/mo"');
});
test('the look: the new layer re-skins the whole Kitchen in the teal glass, fills the room it is given, keeps targets at 48 and text at 14 or more', () => {
  for (const f of ['fridge-kitchen.css', 'kitchen-proof.css']) {
    const css = R(f); const i = css.lastIndexOf('/*', css.indexOf('24 Dec 2026, the rooms redesign')); assert.ok(i > 0, f);
    const lay = css.slice(i).replace(/\/\*[\s\S]*?\*\//g, '');
    /* every rule of the layer is scoped to the Kitchen and outranks the older layers, and is kept by the Dark look's colour sweep */
    for (const sel of lay.replace(/@keyframes[^{]+\{(?:[^{}]*\{[^{}]*\})*\s*\}/g, '').replace(/@media[^{]+\{/g, '').split('}').map(x => x.split('{')[0].trim()).filter(Boolean)) for (const one of sel.split(',')) assert.match(one.trim(), /^html:not\(\[data-tb-keep\]\) (body )?(#rdWard3 )?#kgOv\.kg/, f + ': a rule outside the Kitchen: ' + one);
    /* nothing under 14 px, no brown, orange or black box */
    for (const m of lay.match(/font-size: ?([\d.]+)px/g) || []) { const v = parseFloat(m.replace(/[^\d.]/g, '')); assert.ok(v >= 14 || v === 0, f + ': small text ' + m); }
    for (const old of ['#ffa25e', '#e8692a', '#2b1d12', '#3a2a1c', 'walnut', '#f0d79f']) assert.ok(lay.toLowerCase().indexOf(old) < 0, f + ': old colour ' + old);
  }
  const lay = R('fridge-kitchen.css').slice(R('fridge-kitchen.css').indexOf('24 Dec 2026, the rooms redesign'));
  assert.match(lay, /@media \(prefers-reduced-motion: reduce\) \{ html:not\(\[data-tb-keep\]\) #kgOv\.kg \*,/, 'reduced motion switches every animation in the Kitchen off');
  assert.match(lay, /--ld-accent: ?#5eead4/); assert.match(lay, /outline: 2px solid #5eead4; outline-offset: 2px/);
  assert.match(lay, /#kgOv\.kg\[data-w3emb\][^{]*\{[^}]*position: relative !important;[^}]*width: 100% !important;[^}]*height: var\(--w3-room-h, 100%\) !important;/, 'inside the room the Kitchen is exactly as tall as the room the frame measured');
  assert.match(lay, /\.kg-page \{[^}]*overflow-y: auto/, 'and scrolls inside itself');
  assert.match(lay, /\.kg-act \{[^}]*min-height: 52px/); assert.match(lay, /\.kg-act-pri[^{]*\{[^}]*background: #5eead4[^}]*color: #06262b/);
  assert.match(lay, /@media \(min-width: 720px\)/, 'iPad uses the width: shelves beside the buttons'); assert.match(lay, /@media \(min-width: 1100px\)/);
  assert.match(lay, /\.kg-spot[^{]*\{[^}]*touch-action: pan-y/, 'a finger on a food can still scroll the page');
  /* the old fixed height of the open-check card is gone: the room gives the size */
  assert.doesNotMatch(R('kitchen-proof.css').replace(/\/\*[\s\S]*?\*\//g, ''), /#rdWard3 #kgOv\[data-w3emb\]\.kp-on:not\(\.kp-sheet\) \{ height:/);
});
test('inside the room the Kitchen leaves Escape on its front page to the room, and its own Back is hidden there', () => {
  const src = R('fridge-kitchen.js');
  assert.match(src, /if \(ov\.hasAttribute\('data-w3emb'\) && scene === 'kitchen' && !ov\.querySelector\('\.kg-sheet:not\(\[hidden\]\)'\)\) return;/); assert.match(src, /const hb = ov\.querySelector\('\.kg-hud \.kg-x'\); if \(hb\) \{ hb\.click\(\); return; \}/);
  assert.match(R('fridge-kitchen.css'), /#kgOv\.kg\[data-w3emb\] \.kg-x\[data-kg="close"\] \{ display: none !important; \}/);
  assert.match(src, /frontHTML: \(\) => kitchenHTML\(\)/);
});
