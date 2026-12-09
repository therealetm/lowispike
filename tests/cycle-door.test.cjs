/* cycle-door.js (9 Dec 2026): the Period page behind the Home timer bubble, never for men; Period | Intermittent fasting switch. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const CD = require('../cycle-door.js');

const st = g => ({ user: { gender: g }, health: {} });

test('who gets Period: everyone but "man"; men only ever get fasting in front', () => {
    assert.strictEqual(CD.canUse(st('m')), false);
    for (const g of ['f', 'x', '']) assert.strictEqual(CD.canUse(st(g)), true, 'gender ' + JSON.stringify(g));
    assert.strictEqual(CD.canUse(null), false);
    assert.strictEqual(CD.front(st('m'), 'cycle', {}), 'fast', 'a stored pick never gives a man Period');
    assert.strictEqual(CD.front(st('m'), '', {}), 'fast');
});

test('which page is in front: her pick first; without one, women who never fasted get Period first', () => {
    assert.strictEqual(CD.front(st('f'), '', {}), 'cycle', 'a woman with no fasting history');
    assert.strictEqual(CD.front(st('f'), '', { hist: [{ s: 1, e: 2 }] }), 'fast', 'a woman who already used the fasting timer');
    assert.strictEqual(CD.front(st('f'), '', { last: 1700000000000 }), 'fast', 'a woman with a fast running');
    assert.strictEqual(CD.front(st('f'), 'fast', {}), 'fast', 'her pick wins');
    assert.strictEqual(CD.front(st('f'), 'cycle', { hist: [{ s: 1, e: 2 }] }), 'cycle', 'her pick wins');
    assert.strictEqual(CD.front(st('x'), '', {}), 'fast', 'others start with fasting');
    assert.strictEqual(CD.front(st('x'), 'cycle', {}), 'cycle', 'and can pick Period');
    assert.strictEqual(CD._fastUsed({ off: true, last: 5 }), false, 'a stopped timer with no history is not use');
});

test('the page speaks English, German and Spanish with the same keys, plainly and without medical claims', () => {
    const A = CD._all, keys = Object.keys(A.en).sort();
    for (const l of ['de', 'es']) {
        assert.deepStrictEqual(Object.keys(A[l]).sort(), keys, l + ' has every key');
        assert.deepStrictEqual(Object.keys(A[l].F).sort(), Object.keys(A.en.F).sort(), l + ' has every feeling');
        assert.strictEqual(A[l].M.length, A.en.M.length, l + ' has every meal idea');
    }
    const all = JSON.stringify(A);
    assert.doesNotMatch(all, /fertil|fruchtbar|f[eé]rtil|ovulat|eisprung|ovulaci|pregnan|schwanger|embaraz|hormon/i, 'no fertility, ovulation or hormone claims');
    for (const l of ['en', 'de', 'es']) assert.match(A[l].note, /birth control|Verhütung|anticonceptivo/, l + ': says it is not birth control');
    assert.strictEqual(A.en.swF, 'Intermittent fasting'); assert.strictEqual(A.de.swF, 'Intervallfasten'); assert.strictEqual(A.es.swF, 'Ayuno intermitente');
});

test('built like the fasting page: universal tiles and chips, saves only through LowiCycle, no XP, no new store', () => {
    const js = R('cycle-door.js');
    assert.match(js, /class="ld-tiles"/); assert.match(js, /class="ld-choice/); assert.match(js, /class="ld-seg cyd-seg" role="tablist"/);
    assert.match(js, /LowiDesign\.shell\(\{ door: 'pmos', title: f\('title'\), back: false, id: 'cycDoor' \}\)/);
    assert.match(js, /Cy\.markStart\(k, fix\)/); assert.match(js, /Cy\.setShow\(true\)/);
    assert.doesNotMatch(js, /LowiXP|awardX|addXp|S\.xp|fetch\(|supabase/i, 'no XP and no server');
    assert.doesNotMatch(js, /localStorage\.setItem\((?!PREF)/, 'the only thing it stores is which page is in front');
    assert.match(js, /getAttribute\('data-door'\) === 'pmos'\)\) return ''/, 'no switch in the PMOS Tracker app');
});

test('wired: the timer bubble opens Period when it is in front, shows a drop and the day, and the fasting page has the switch', () => {
    assert.match(R('home-blooms-v2.js'), /kind === 'gap' && W\.LowiCycleDoor && fn\(W\.LowiCycleDoor, 'front'\) && W\.LowiCycleDoor\.front\(\) === 'cycle'\) return \(\) => inApp\(W\.LowiCycleDoor, 'cycDoor'\)/);
    assert.match(R('spirit.js'), /X && X\.face \? X\.face\(\) : null/);
    assert.match(R('fast-door.js'), /W\.LowiCycleDoor\.switchHTML\('fast'\)/);
    const html = R('index.html');
    assert.match(html, /<script src="fast-door\.js\?v=\d{8}-\d{6}"><\/script>[^\n]*\n<script src="cycle-door\.js\?v=\d{8}-\d{6}"><\/script>/, 'after fast-door.js, which it wraps');
    const js = R('cycle-door.js');
    assert.match(js, /F\.open = function \(opts\) \{ if \(front\(\) === 'cycle'\)/, 'every caller of the fasting page (door-live, door-mode, the ring) gets Period when it is in front');
    assert.match(js, /F\.isOpen = function \(\) \{ return !!fastApi\.isOpen\.call\(F\) \|\| isOpen\(\); \}/, 'the door sees one page open, so Back stays one step');
    assert.ok(R('sw.js').includes('"cycle-door.js"'));
    assert.match(html, /function isMan\(\)\{ const s = gS\(\); return !!\(s && s\.user && s\.user\.gender === "m"\); \}/);
    const pm = R('pmos-door.js');
    assert.match(pm, /root\.LowiCycleDoor\.open\(\); return;/, 'the PMOS door shows the same Period page');
    assert.match(pm, /var ES = \{/, 'the old door has Spanish too');
});
