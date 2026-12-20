/* 19 Dec 2026 (Emmanuel: "when it comes to the widget room, everything in there is unnecessary apart from the workout lab and the
   fridge ... just remove everything else"; "let's just highlight kitchen and the workout lab"): the widget room is Settings, the two
   highlight buttons, the Kitchen and the Workout Lab. Sleep, Feelings, Water, Fasting (with Period) and Screen time are not in it. */
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const JS = R('redesign-ward.js'), CSS = R('redesign-ward.css');

/* a small DOM, enough to build the room's HTML */
function room(lang) {
    const store = { 'lowispike.lang': lang };
    const el = () => ({ classList: { add() { }, remove() { }, contains: () => false, toggle() { } }, setAttribute() { }, getAttribute: () => null, addEventListener() { }, appendChild() { }, querySelector: () => null, querySelectorAll: () => [], style: {}, dataset: {} });
    const doc = Object.assign(el(), { documentElement: Object.assign(el(), { lang }), body: el(), getElementById: () => null, createElement: el, activeElement: null });
    const win = { addEventListener() { }, location: { search: '' }, LowiTutorial: { start() { } } };
    const ctx = { window: win, document: doc, localStorage: { getItem: k => (k in store ? store[k] : null), setItem(k, v) { store[k] = String(v); } }, location: win.location, URLSearchParams, console, setTimeout, clearTimeout, setInterval, clearInterval, Date, JSON, Math };
    require('vm').runInNewContext(JS, ctx);
    return win.LowiWardV3;
}
const sections = h => (h.match(/<section class="w3[^"]*" data-w3="([a-z]+)"/g) || []).map(s => s.match(/data-w3="([a-z]+)"/)[1]);

test('the room holds exactly two rooms: the Kitchen, then the Workout Lab', () => {
    assert.match(JS, /const ORDER = \['kitchen', 'move'\], LINES = \[\], WIDE = ORDER\.slice\(\), OPEN = ORDER\.slice\(\);/);
    const h = room('en')._html();
    assert.deepStrictEqual(sections(h), ['kitchen', 'move']);
    assert.match(h, /data-slot="kitchen"/); assert.match(h, /data-slot="move"/); assert.match(h, /data-slot="player"/, 'the Workout Lab keeps its stage');
});

test('nothing of the rooms that left is built: no card, no slot, no button', () => {
    for (const lang of ['en', 'de', 'es']) {
        const h = room(lang)._html();
        for (const k of ['sleep', 'feel', 'water', 'fast', 'screen', 'shop', 'book', 'lib']) {
            assert.ok(!h.includes('data-w3="' + k + '"'), lang + ': no ' + k + ' card');
            assert.ok(!h.includes('data-slot="' + k + '"'), lang + ': no ' + k + ' slot');
            assert.ok(!h.includes('data-k="' + k + '"'), lang + ': no button for ' + k);
        }
        for (const a of ['mood', 'water', 'undo', 'fastStart', 'fastEnd', 'goal', 'sleepSet']) assert.ok(!h.includes('data-w3a="' + a + '"'), lang + ': no ' + a + ' action');
        assert.ok(!/Sleep|Schlaf|Sueño|Water|Wasser|Agua|Fasting|Fasten|Ayuno|Period/.test(h.replace(/<[^>]*>/g, ' ')), lang + ': no word of them');
    }
});

test('a room that left is never opened or docked from the widget room', () => {
    assert.match(JS, /if \(!embOn\(k\) \|\| \(TILES && k !== focus\)\) continue;\n\s*if \(ORDER\.indexOf\(k\) < 0\) continue;/);
    const dock = JS.slice(JS.indexOf('function dock()'), JS.indexOf('function undockMirror()'));
    assert.ok(dock.indexOf('if (ORDER.indexOf(k) < 0) continue;') < dock.indexOf('EMB[k].open()'), 'checked before a room is opened');
    assert.match(JS, /const SCREEN_ROOM = false;/, 'Screen time stays out too');
});

// changed 20 Dec 2026 (lead, the owner: "Those two buttons don't make sense. The scroll down already shows the two games"):
// the two highlight buttons under Settings are gone; the three tests below now pin that, the count stays the same.
test('Settings stays on top with its small buttons, then the rooms (no highlight buttons between)', () => {
    for (const [lang, set, kit, lab] of [['en', 'Settings', 'Kitchen', 'Workout Lab'], ['de', 'Einstellungen', 'Küche', 'Trainingsraum'], ['es', 'Ajustes', 'Cocina', 'Gimnasio']]) {
        const h = room(lang)._html();
        const iSet = h.indexOf('class="w3-set"'), iGrid = h.indexOf('class="w3-grid"');
        assert.ok(iSet >= 0 && iSet < iGrid, lang + ': Settings, then the rooms');
        assert.ok(!h.includes('w3-two'), lang + ': no row of highlight buttons');
        assert.ok(h.includes('data-w3a="settings">⚙️ <b>' + set + '</b>'), lang + ': Settings row');
        for (const a of ['lang', 'settings', 'tut']) assert.ok(h.includes('data-w3a="' + a + '"'), lang + ': ' + a + ' pill');
        assert.ok(h.slice(iGrid).includes('<b>' + kit + '</b></header>') && h.slice(iGrid).includes('<b>' + lab + '</b></header>'), lang + ': both rooms stand open below');
    }
});

test('no highlight is built any more; a row left from an older build is removed on repaint', () => {
    assert.ok(!/function two\(|const TWO = /.test(JS), 'the highlight builder is gone');
    assert.match(JS, /const tw = body\.querySelector\('\.w3-two'\); if \(tw\) tw\.remove\(\);\n\s*const st = body\.querySelector\('\.w3-set'\); if \(st\) st\.outerHTML = settings\(\);/);
});

test('no style for the highlight buttons is left', () => {
    assert.ok(!/w3-two/.test(CSS), 'no .w3-two / .w3-twob rules');
});

test('Back in the Kitchen is one step: its sheet or scene closes before the widget room does', () => {
    const key = JS.slice(JS.indexOf("if (e.key !== 'Escape' || !el.classList.contains('on')) return;"), JS.indexOf('const soon = '));
    const i = key.indexOf("const kg = D.getElementById('kgOv');"), j = key.indexOf("if (focus) setFocus(''); else show(false);");
    assert.ok(i > 0 && i < j, 'the kitchen is asked first');
    assert.match(key, /sh \? \(sh\.querySelector\('\.kg-sh-h \.kg-bk2'\) \|\| sh\.querySelector\('\[data-kg="shut"\]'\)\) : kg\.querySelector\('\.kg-hud \.kg-x:not\(\[data-kg="close"\]\)'\)/);
    assert.match(key, /if \(bk\) \{ e\.preventDefault\(\); e\.stopPropagation\(\); bk\.click\(\); el\.setAttribute\('data-back-step', String\(\+\+backN\)\); return; \}/);
    assert.match(R('back-swipe.js'), /querySelectorAll\('\[data-back-step\]'\)/, 'the phone\'s Back reads that step');
});

test('the rooms that left keep their own screens and their data: nothing is deleted', () => {
    for (const f of ['sleep-door.js', 'water-door.js', 'fast-door.js', 'cycle-door.js', 'screen-time.js']) assert.ok(fs.existsSync(path.join(__dirname, '..', f)), f);
    assert.ok(!/removeItem|localStorage\.clear/.test(JS), 'the widget room deletes nothing');
    const idx = R('index.html');
    for (const f of ['sleep-door.js', 'water-door.js', 'fast-door.js', 'cycle-door.js']) assert.ok(idx.includes('src="' + f + '?v='), f + ' still loaded');
});
