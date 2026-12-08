/* jelly-voice.js (9 Dec 2026): her small voice and the water's sounds at Home, made live, calm, following Settings > Game sounds. */
const test = require('node:test'); const assert = require('node:assert'); const fs = require('fs'); const path = require('path');
const V = require('../jelly-voice.js'); const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
test('every sound stays on the comfort rules: nothing above 3 kHz, short, quiet', () => {
    for (const kind of V.KINDS) for (let form = 0; form <= 5; form++) {
        const notes = V.phrase(kind, form, 7, rng(3 + form), true);
        assert.ok(notes.length >= 1, kind);
        for (const n of notes) { assert.ok(n.f0 <= V.MAX_HZ && n.f1 <= V.MAX_HZ && n.f0 >= 60 && n.f1 >= 60, kind + ' pitch'); assert.ok(n.a <= 0.5, kind + ' peak'); assert.ok(n.t + n.d <= 1.6, kind + ' length'); }
    }
});
test('her voice is higher while she is small and lower as she grows', () => {
    assert.ok(V.base(0) > V.base(5));
    assert.ok(V.phrase('pet', 0)[0].f0 > V.phrase('pet', 5)[0].f0);
    assert.strictEqual(V.step(0), 432); assert.strictEqual(V.step(5), 864);
});
test('talking: one note per syllable (1 to 7), and a question ends rising', () => {
    assert.strictEqual(V.phrase('talk', 0, 4, rng(5)).length, 4);
    assert.strictEqual(V.phrase('talk', 0, 99, rng(5)).length, 7);
    const q = V.phrase('talk', 2, 3, rng(9), true).pop(), s = V.phrase('talk', 2, 3, rng(9), false).pop();
    assert.ok(q.f1 > q.f0, 'asks upwards'); assert.ok(s.f1 <= s.f0, 'says downwards');
});
test('volume follows Settings > Game sounds and stays quiet', () => {
    assert.strictEqual(V.gainFor(0), 0); assert.ok(V.gainFor(1) <= 0.55); assert.ok(V.gainFor(0.3) < V.gainFor(0.9));
});
test('wired: loaded with the companion, cached offline, started inside a touch, silent in the ride and when sounds are off', () => {
    const src = read('jelly-voice.js'), home = read('jelly-home.js');
    assert.ok(read('apple-ui.js').includes("'jelly-home.js','jelly-voice.js','jelly-talk.js'"));
    assert.ok(read('sw.js').includes('"jelly-voice.js"'));
    assert.match(home, /pointerdown[^\n]*LowiJellyVoice\.prime\(\)/, 'iOS: the audio context starts inside the touch');
    for (const k of ["snd('drop')", "snd('eat')", "snd('pull')", "'?': 'notice'", "'z': 'sleep'"]) assert.ok(home.includes(k), k);
    assert.match(src, /lr-on/); assert.match(src, /LowiSFX/); assert.match(src, /D\.hidden/);
    assert.ok(!/fetch\(|new Audio\(|\.mp3|\.wav/.test(src), 'made live: no files');
});
