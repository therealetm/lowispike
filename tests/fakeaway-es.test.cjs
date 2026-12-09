/* 9 Dec 2026: the Fakeaway week page and the app's challenge-week cards in Spanish: every interface word, every recipe card
   field, the leftover tip, and amounts and prices written the Spanish way (1,5 kg, 5,79 €). */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

function faw(lang) {
  const W = {};
  const ls = { getItem: k => (k === 'faw.v1' ? JSON.stringify({ lang }) : null), setItem() { }, length: 0, key: () => null };
  new Function('window', 'self', 'localStorage', 'navigator', R('faw-core.js'))(W, W, ls, { language: 'en' });
  return W;
}

test('the Spanish interface has every word the English one has, of the same kind', () => {
  const U = faw('es').FAW_TX.UI;
  assert.ok(U.es, 'UI.es exists');
  (function same(en, es, at) {
    for (const k of Object.keys(en)) {
      assert.ok(k in es, 'UI.es.' + at + k + ' is missing');
      assert.strictEqual(typeof es[k], typeof en[k], 'UI.es.' + at + k + ' is the same kind');
      if (Array.isArray(en[k])) assert.strictEqual(es[k].length, en[k].length, 'UI.es.' + at + k + ' has as many entries');
      else if (en[k] && typeof en[k] === 'object') same(en[k], es[k], at + k + '.');
    }
  })(U.en, U.es, '');
  assert.strictEqual(U.es.daysL[0], 'Lunes');
  assert.strictEqual(U.es.added(3), '3 cosas en tu lista de la compra');
});

test('every recipe card has its Spanish fields and the leftover tip is in Spanish', () => {
  const T = faw('es').FAW_TX;
  for (const k of Object.keys(T.REC)) {
    const en = T.REC[k].en, es = T.REC[k].es;
    for (const f of ['name', 'statt', 'portion', 'drink', 'why', 'reheat']) {
      if (en[f] == null) continue;
      assert.ok(es[f], k + '.' + f + ' has Spanish text');
      if (f === 'statt' || f === 'why' || f === 'drink') assert.notStrictEqual(es[f], en[f], k + '.' + f + ' is in Spanish');
    }
  }
  assert.ok(/nevera/.test(T.LEFT_TIP.es._));
  assert.deepStrictEqual(Object.keys(T.LEFT_TIP.es).sort(), Object.keys(T.LEFT_TIP.en).sort());
});

test('amounts and prices are written the Spanish way', () => {
  const W = faw('es'), A = W.FAWAPP;
  assert.strictEqual(A.st.lang, 'es', 'a saved Spanish choice is kept');
  assert.strictEqual(A.eur(5.79), '5,79\u00a0€');
  assert.strictEqual(A.eur0(12.4), '12\u00a0€');
  assert.strictEqual(A.gramTxt(1500), '1,5 kg');
  assert.strictEqual(A.about(), '≈');
  assert.strictEqual(A.ppl(2), '2 personas');
  assert.strictEqual(A.fmt('eggs', 2).am, '2 huevos');
  assert.match(A.fmt('cinnamon', 0.5).am, /cdta$/);
  assert.match(A.stepHtml('{straw}', 'pancakes', 1, 1), /<\/b> de fresas/);
  const en = faw('en').FAWAPP;
  assert.strictEqual(en.eur(5.79), '€5.79');
  assert.strictEqual(en.gramTxt(1500), '1.5 kg');
});

test('the week page offers ES next to DE and EN, and takes ?lang=es from the app', () => {
  const src = R('tools/fakeaway/src/p4_app.js');
  assert.match(src, /data-lang="es"/);
  assert.match(src, /ql === 'es'/);
  assert.match(R('fakeaway/index.html'), /data-lang="es"/);
});

test('challenge-week cards read the Spanish week and write Spanish prices and packs', () => {
  const c = R('challenge-week.js');
  assert.match(c, /const fl = \(\) => \(li\(\) === 1 \? 'de' : li\(\) === 2 \? 'es' : 'en'\)/);
  assert.match(c, /const eur2 = v => \(li\(\) !== 0 \? v\.toFixed\(2\)\.replace\('\.', ','\) \+ ' €'/);
  assert.match(c, /I\.pk\[2\]/);
  const F = faw('es').FAW;
  assert.strictEqual(F.ITEMS.eggs.pk[2], '18 unidades');
});
