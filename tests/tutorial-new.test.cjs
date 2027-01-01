/* tests/tutorial-new.test.cjs (Nov 5 2026): the complete new tutorial (Emmanuel: "a complete new one that is up to date with our
   version"). Browser walk: tools/tutorial-new/check.cjs and tools/tutorial-short/check.cjs. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const S = require('../tutorial-steps.js');
const card = id => S.STEPS.find(s => s.id === id);

test('the new tour follows the bar at the bottom: her, Scan product, Today, Workout, Community, Studio, all set', () => {
    /* changed 30 Dec 2026 (Emmanuel: "the tutorial is still the old one. It needs to be updated"): eight cards in the order of the bar at the bottom */
    assert.deepStrictEqual(S.plan({}).map(s => s.id), ['hello', 'scan', 'today', 'workout', 'community', 'studio', 'done']);   /* changed 1 Jan 2027: seven cards, the kitchen card went with the kitchen */
    assert.ok(S.VERSION >= 60, 'the tour version moved on, so What\'s new knows the tour changed');
    const words = JSON.parse(read('voices/tour.json')).cards;
    for (const s of S.plan({})) for (const l of ['en', 'de', 'es']) {
        assert.ok(s.text[l] && s.title[l], s.id + ' has ' + l);
        assert.ok(s.text[l].length <= 130, s.id + '.' + l + ' is one or two short sentences (' + s.text[l].length + ')');
        assert.strictEqual(s.text[l], words[s.id][l].replace(/'/g, '\u2019'), s.id + '.' + l + ': the card says exactly what the voice is asked to record');
    }
});

test('Scan is for a packaged product, a food photo is posted from Today, and both cards say so', () => {
    /* changed 30 Dec 2026: "Scan product" at Home reads a barcode; food photos are posted from Today, and the Today card says so */
    const s = card('scan'), t = card('today');
    assert.match(s.text.en, /Scan product/); assert.match(s.text.en, /barcode/); assert.match(s.text.en, /spike/);
    assert.match(s.text.de, /Produkt scannen/); assert.match(s.text.de, /Barcode/); assert.match(s.text.es, /Escanear producto/); assert.match(s.text.es, /código de barras/);
    assert.match(t.text.en, /photo of your food/); assert.match(t.text.en, /XP/); assert.match(t.text.de, /Foto von deinem Essen/); assert.match(t.text.es, /foto de tu comida/);
    assert.ok(s.covers.includes('barcode') && s.covers.includes('log-meal'));
    assert.strictEqual(s.demo.open, 'scan-demo', 'the tour never opens the real camera');
});

/* changed 24 Nov 2026 (Emmanuel: "Nuke [the supermarket] completely ... a game"): Shopping is the Grocery Run game now (grocery-run.js) */
test('Workout says what you do there, and the tour opens the real rooms', () => {
    /* changed 30 Dec 2026 (Emmanuel: "the tutorial is still the old one. It needs to be updated"): eight cards in the order of the bar at the bottom */
    /* changed 1 Jan 2027: seven cards, the kitchen card went with the kitchen */
    const w = card('workout'), js = read('tutorial.js'); assert.ok(!card('kitchen')); assert.strictEqual(S.covered().kitchen, 'today');
    assert.ok(js.includes("'room-food': { room: true, stage: '#rdWard3', go: () => ward('kitchen'), back: herTab }")); assert.ok(js.includes("OPEN[k] = OPEN['room-food'];"), 'old cards open the Food room');
    assert.match(w.text.en, /chair/); assert.match(w.text.en, /in bed/); assert.match(w.text.de, /Auf dem Stuhl/); assert.match(w.text.es, /silla/);
    /* the real rooms open and stay open from card to card: never through Home, never closed in between */
    for (const [id, r, room] of [['today', 'room-today', 'today'], ['workout', 'room-workout', 'gym']]) {
        assert.deepStrictEqual(card(id).demo, { g: 'tap', open: r }, id);
        assert.ok(js.includes("'" + r + "': { room: true, stage: '#rdWard3', go: () => ward('" + room + "'), back: herTab }"), r);
    }
    assert.match(js, /if \(opened && opened !== r && !\(isRoom\(opened\) && isRoom\(r\)\)\) leave\(\);/, 'one room to the next without closing');
    const wd = read('redesign-ward.js'); assert.match(wd, /ALIAS = \{ today: 'days'[^}]*gym: 'move'/, 'the names the tour uses are rooms');
    for (const s of S.base()) for (const t of s.target || []) { const m = /w3-tab\[data-k="(\w+)"\]/.exec(t); if (m) assert.match(wd, new RegExp("const ROOMS = \\[[^\\]]*'" + m[1] + "'"), s.id + ': its ring points at a tab that exists'); }
});

test('a tour left on an old card continues on the card that took it over, never from the start', () => {
    /* changed 30 Dec 2026: every card of the old tour goes on where its subject lives now */
    assert.deepStrictEqual(S.MOVED, { claim: 'hello', gap: 'today', day: 'today', water: 'today', move: 'workout', sleep: 'today', mirror: 'workout', fuel: 'today', 'shop-week': 'today', kitchen: 'today', settings: 'done', home: 'done' });
    assert.strictEqual(S.moved('water'), 'today'); assert.strictEqual(S.moved('scan'), 'scan'); assert.strictEqual(S.moved(''), '');
    for (const [o, n] of Object.entries(S.MOVED)) { assert.ok(!card(o), o + ' is gone'); assert.ok(card(n), n + ' exists'); }
    assert.match(read('tutorial.js'), /const want = S\.moved \? S\.moved\(o\.at\) : o\.at;/, 'start({ at }) maps old ids');
});

/* 10 Dec 2026: was "the Settings card holds the Community bubble": the hold is gone since 1 Dec, the finger taps (tutorial-gestures.test.cjs) */
test('Community and the Studio open through the bar at the bottom; leaving Shop does not hide the next card', () => {
    /* changed 30 Dec 2026: the Settings card is gone with the old Home bubbles; the last card names the settings, and Community and the
       Studio open through the bar's own buttons */
    const js = read('tutorial.js');
    assert.match(js, /'settings-sheet': \{ stage: '\.cme-ov'/, 'What\'s New cards still open Settings');
    assert.match(js, /el\.closest\('\.stp-ov\.out'\)/, 'Shop closing does not hide the next card');
    assert.deepStrictEqual(card('community').demo, { g: 'tap', open: 'community-tab' }); assert.deepStrictEqual(card('community').target, ['#rdDock [data-rd="foryou"]']);
    assert.deepStrictEqual(card('studio').demo, { g: 'tap', open: 'room-studio' }); assert.deepStrictEqual(card('studio').target, ['#rdDock [data-rd="studio"]']);
    assert.match(js, /function barTap\(k\) \{ const b = \$\('#rdDock \.rd-t\[data-rd="' \+ k \+ '"\]'\); if \(!b\) return false; b\.click\(\); return true; \}/);
    assert.match(js, /'community-tab': \{ room: true[^\n]*barTap\('foryou'\)/); assert.match(js, /'room-studio': \{ room: true[^\n]*barTap\('studio'\)/);
    const dock = read('redesign-p1.js'); for (const k of ['foryou', 'home', 'widgets', 'studio']) assert.ok(dock.includes("'" + k + "'"), 'the bar has ' + k);
    /* the card sits low, above the bar, and the room is not dimmed */
    for (const s of S.base()) assert.strictEqual(s.low, true, s.id); assert.match(js, /root\.classList\.toggle\('lt-low', low\)/);
    assert.match(read('tutorial.css'), /\.lt-tour\.lt-low \.lt-hole \{[^}]*0 0 0 2px #5eead4/);
});

test('every user can start the tour from Settings; the tour changes no entries', () => {
    assert.match(read('community-me.js'), /tutorial/i, 'Settings has the Tutorial row');
    const t = read('tutorial.js');
    assert.doesNotMatch(t, /localStorage\.(removeItem|clear)\(\s*['"](lowi[^'"]*(meal|water|sleep|move|cart|log))/i, 'the tour never wipes entries');
});
