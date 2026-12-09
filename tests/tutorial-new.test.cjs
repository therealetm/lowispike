/* tests/tutorial-new.test.cjs (Nov 5 2026): the complete new tutorial (Emmanuel: "a complete new one that is up to date with our
   version"). Browser walk: tools/tutorial-new/check.cjs and tools/tutorial-short/check.cjs. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const S = require('../tutorial-steps.js');
const card = id => S.STEPS.find(s => s.id === id);

test('the new tour follows a day: Misty, Scan, Gap, Water/Move/Sleep, Shopping, Supermarket, Community, Settings, flying', () => {
    /* changed 25 Nov 2026: the Studio card after Community (Emmanuel: "update the tutorial ... understand the full app now") */
    assert.deepStrictEqual(S.plan({}).map(s => s.id), ['hello', 'scan', 'gap', 'day', 'mirror', 'fuel', 'shop-week', 'community', 'studio', 'settings', 'done']);
    assert.ok(S.VERSION >= 38, 'the tour version moved on, so What\'s new knows the tour changed');
    for (const s of S.plan({})) for (const l of ['en', 'de', 'es']) {
        assert.ok(s.text[l] && s.title[l], s.id + ' has ' + l);
        assert.ok(s.text[l].length <= 200, s.id + '.' + l + ' stays short (' + s.text[l].length + ')');   /* Nov 5 2026: whole spoken sentences */
    }
});

test('Scan covers a meal photo and a packaged product, and what comes after the verdict', () => {
    const s = card('scan');
    assert.match(s.text.en, /meal or at a product/); assert.match(s.text.en, /log it as eaten/); assert.match(s.text.en, /cart/);
    assert.match(s.text.de, /Essen oder auf ein Produkt/); assert.match(s.text.de, /als gegessen ein/); assert.match(s.text.de, /Korb/);
    assert.match(s.text.es, /comida o a un producto/); assert.match(s.text.es, /anotas/); assert.match(s.text.es, /carrito/);
    assert.ok(s.covers.includes('barcode') && s.covers.includes('log-meal'));
    assert.strictEqual(s.demo.open, 'scan-demo', 'the tour never opens the real camera');
    const sc = read('shop-scan.js'); assert.match(sc, /Log as eaten|Als gegessen|Eintragen/i); assert.match(sc, /cart|Korb/i);
});

/* changed 24 Nov 2026 (Emmanuel: "Nuke [the supermarket] completely ... a game"): Shopping is the Grocery Run game now (grocery-run.js) */
test('Shopping names its three doors by their purpose, and Supermarket names Plan my week and the cart', () => {
    const f = card('fuel'), w = card('shop-week');
    /* changed 28 Nov 2026 (Emmanuel: "I actually want a game in there ... in an actual fridge"): the cart bubble opens the kitchen game (fridge-kitchen.js) first */
    /* changed 28 Nov 2026, later: the kitchen reads receipts and shows spending */
    assert.match(f.text.en, /Tap Shopping to open your kitchen\. Add a photo of your receipt/);
    assert.match(f.text.de, /dann öffnet sich deine Küche\. Füg ein Foto vom Kassenbon hinzu/);
    assert.match(f.text.es, /se abre tu cocina\. Añade una foto del ticket/);
    /* changed 9 Dec 2026: Cook opens the cooking game (cook-game.js), so the card names the finger gestures and the short video */
    assert.match(w.text.en, /Throw it in the bin and it goes on your shopping list\. Tap Cook to slice, stir and flip with your finger, then share a short video of your dish/);
    assert.match(w.text.de, /Tipp auf Kochen, schneide, rühre und wende mit dem Finger, und teil dann ein kurzes Video/);
    assert.match(w.text.es, /Toca Cocinar para cortar, remover y dar la vuelta con el dedo, y luego comparte un vídeo corto/);
    /* changed 28 Nov 2026: both cards open the kitchen game read-only */
    assert.strictEqual(f.demo.open, 'kitchen'); assert.strictEqual(w.demo.open, 'kitchen', 'both cards open the game read-only');
    assert.match(read('tutorial.js'), /'kitchen': \{ stage: '\.kg', go: \(\) => \{ if \(W\.LowiKitchen && !W\.LowiKitchen\.isOpen\(\)\) W\.LowiKitchen\.open\(\); \}/);
});

test('a tour left on an old card continues on the card that took it over, never from the start', () => {
    assert.deepStrictEqual(S.MOVED, { water: 'day', move: 'day', sleep: 'day' });
    assert.strictEqual(S.moved('water'), 'day'); assert.strictEqual(S.moved('scan'), 'scan'); assert.strictEqual(S.moved(''), '');
    for (const [o, n] of Object.entries(S.MOVED)) { assert.ok(!card(o), o + ' is gone'); assert.ok(card(n), n + ' exists'); }
    assert.match(read('tutorial.js'), /const want = S\.moved \? S\.moved\(o\.at\) : o\.at;/, 'start({ at }) maps old ids');
});

/* 10 Dec 2026: was "the Settings card holds the Community bubble": the hold is gone since 1 Dec, the finger taps (tutorial-gestures.test.cjs) */
test('the Settings card taps the Community bubble; leaving Shop does not hide the next card', () => {
    const js = read('tutorial.js'), st = card('settings');
    assert.deepStrictEqual(st.demo, { g: 'tap', open: 'settings-sheet' });
    assert.match(js, /'settings-sheet': \{ stage: '\.cme-ov'/);
    assert.match(js, /el\.closest\('\.stp-ov\.out'\)/, 'Shop closing does not hide the next card');
    /* changed 25 Nov 2026: the Studio card's For You page (foryou-feed) keeps the card at the bottom too */
    assert.ok(js.includes("if (opened === 'community-tab' || opened === 'foryou-feed' || opened === 'supermarket' || opened === 'move-page') where = 'bottom';"), 'the Supermarket card leaves Shop\'s header and tabs readable, the Mirror card the Mirror mode card (Nov 5 2026)');
});

test('every user can start the tour from Settings; the tour changes no entries', () => {
    assert.match(read('community-me.js'), /tutorial/i, 'Settings has the Tutorial row');
    const t = read('tutorial.js');
    assert.doesNotMatch(t, /localStorage\.(removeItem|clear)\(\s*['"](lowi[^'"]*(meal|water|sleep|move|cart|log))/i, 'the tour never wipes entries');
});
