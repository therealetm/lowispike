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

// changed 24 Dec 2026 (frame, the owner: "We need to redesign widget completely ... make it an interface ... a little menu bar where you
// can switch"): the fourth tab is a menu bar and ONE room at a time. The Kitchen and the Workout are two of its rooms (with Today and,
// for whom it is for, Cycle); each is built alone. The tests below that pinned the long page (ORDER, the Settings row, the repaint of
// that row) now pin the rooms; the count stays the same.
test('the Kitchen and the Workout are rooms of the bar, each built alone, the Workout with its stage', () => {
    assert.match(JS, /const ROOMS = \['days', 'kitchen', 'move', 'cycle'\];/);
    const W3 = room('en');
    assert.strictEqual(W3.rooms().join(), 'days,kitchen,move', 'no cycle widget in this small DOM: no Cycle room');
    assert.deepStrictEqual(sections(W3._html('kitchen')), ['kitchen']); assert.deepStrictEqual(sections(W3._html('move')), ['move']);
    assert.match(W3._html('kitchen'), /data-slot="kitchen"/); assert.match(W3._html('move'), /data-slot="move"/);
    assert.match(W3._html('move'), /^<section class="w3-room" data-w3="move" data-room="move"><div class="w3-slot w3-pslot" data-slot="player"><\/div>/, 'the Workout keeps its stage, first');
    assert.ok(!W3._html('kitchen').includes('data-slot="player"'), 'only the Workout has a stage');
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

test('a room that left is never opened or docked: only the room on screen is docked', () => {
    const dock = JS.slice(JS.indexOf('function dock()'), JS.indexOf('function undockMirror()'));
    assert.match(dock, /const k = room, slot = slotOf\(k\);\n\s*if \(slot && embOn\(k\)\) \{/, 'one room, the one on screen');
    assert.ok(dock.indexOf('const k = room, slot = slotOf(k);') < dock.indexOf('EMB[k].open()'), 'decided before a room is opened');
    assert.ok(!/EMB\.(sleep|water|fast)\b|sleep: \{ root|water: \{ root|fast: \{ root/.test(JS), 'Sleep, Water and Fasting are not rooms here');
    assert.match(JS, /const SCREEN_ROOM = false;/, 'Screen time stays out too');
});

// changed 20 Dec 2026 (lead, the owner: "Those two buttons don't make sense. The scroll down already shows the two games"):
// the two highlight buttons under Settings are gone; the three tests below now pin that, the count stays the same.
test('Settings is the round gear at the right end of the bar (no Settings row, no chips, no highlight buttons)', () => {
    for (const [lang, set, kit, lab] of [['en', 'Settings', 'Kitchen', 'Workout'], ['de', 'Einstellungen', 'Küche', 'Training'], ['es', 'Ajustes', 'Cocina', 'Ejercicio']]) {
        const W3 = room(lang), b = W3._bar();
        assert.ok(!/w3-set|w3-two|w3-grid/.test(b + W3._html('days') + W3._html('kitchen')), lang + ': no Settings row, no highlight row, no widget grid');
        const iTabs = b.indexOf('class="w3-tabs"'), iGear = b.indexOf('class="w3-gear');
        assert.ok(iTabs >= 0 && iTabs < iGear, lang + ': the rooms, then the gear');
        assert.ok(b.includes('data-k="settings" aria-selected="false" aria-controls="w3Room" tabindex="-1" aria-label="' + set + '"'), lang + ': the gear says Settings');
        for (const a of ['lang', 'settings', 'tut']) assert.ok(!b.includes('data-w3a="' + a + '"'), lang + ': no ' + a + ' chip');
        assert.ok(b.includes('data-k="kitchen"') && b.includes('>' + kit + '</button>') && b.includes('data-k="move"') && b.includes('>' + lab + '</button>'), lang + ': both rooms are in the bar');
    }
});

test('no highlight and no Settings row is built or repainted any more', () => {
    assert.ok(!/function two\(|const TWO = /.test(JS), 'the highlight builder is gone');
    assert.ok(!/function settings\(|w3-setmain|w3-setrow|\.w3-two|\.w3-set\b/.test(JS), 'the Settings row, its chips and the repaint of that row are gone');
});

test('no style for the highlight buttons is left', () => {
    assert.ok(!/w3-two/.test(CSS), 'no .w3-two / .w3-twob rules');
});

test('Back in the Kitchen is one step: its sheet or scene closes before the widget room does', () => {
    const key = JS.slice(JS.indexOf("if (e.key !== 'Escape' || !el.classList.contains('on')) return;"), JS.indexOf('const soon = '));
    /* changed 24 Dec 2026 (frame): a room with nothing open leaves the tab with a plain show(false), the last line of the handler */
    const i = key.indexOf("const kg = D.getElementById('kgOv');"), j = key.lastIndexOf('show(false);');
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
