/* jelly-film.js (10 Dec 2026, Emmanuel: "an app that ... is a content machine by simply being open"): film her at Home and share
   or save the clip. Pure parts here; the real recording is checked in Chromium (DECISIONS.md "film her"). */
const test = require('node:test'); const assert = require('node:assert'); const fs = require('fs'); const path = require('path');
const F = require('../jelly-film.js'); const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('film: the first format the browser can record; none without a recorder', () => {
    assert.strictEqual(F.pickMime(null), null);
    assert.strictEqual(F.pickMime(undefined), null);
    assert.strictEqual(F.pickMime({}), '', 'an old recorder without isTypeSupported: its own default');
    assert.strictEqual(F.pickMime({ isTypeSupported: m => /^video\/mp4/.test(m) }), F.MIMES[0], 'iPhone: MP4');
    assert.strictEqual(F.pickMime({ isTypeSupported: m => m === 'video/webm' }), 'video/webm');
    assert.strictEqual(F.pickMime({ isTypeSupported: () => false }), '');
    assert.strictEqual(F.pickMime({ isTypeSupported: () => { throw new Error('x'); } }), '');
    assert.ok(/mp4/.test(F.MIMES[0]) && /mp4/.test(F.MIMES[1]), 'MP4 is asked for first: it plays everywhere');
});
test('film: the file ending follows the format', () => {
    assert.strictEqual(F.ext('video/mp4;codecs=avc1'), 'mp4'); assert.strictEqual(F.ext('video/webm'), 'webm'); assert.strictEqual(F.ext(''), 'webm');
});
test('film: upright, even, 1280 long; a wide screen gives its middle', () => {
    for (const [w, h] of [[390, 844], [375, 667], [320, 568], [430, 932], [360, 800]]) {
        const z = F.size(w, h);
        assert.strictEqual(z.h, 1280); assert.strictEqual(z.w % 2, 0); assert.strictEqual(z.sx, 0); assert.strictEqual(z.sw, w);
        assert.ok(Math.abs(z.w / z.h - w / h) < 0.01, 'same shape as the screen ' + w + 'x' + h);
        assert.ok(Math.abs(z.k - 1280 / h) < 0.01);
    }
    const wide = F.size(1280, 720);
    assert.strictEqual(wide.h, 1280); assert.strictEqual(wide.w, 720); assert.strictEqual(wide.sw, 405); assert.ok(Math.abs(wide.sx - 437.5) <= 1, 'the middle of the screen');
    const junk = F.size(0, NaN); assert.ok(junk.w >= 2 && junk.h === 1280);
});
test('film: the clock shows minutes and seconds', () => {
    assert.strictEqual(F.clock(0), '0:00'); assert.strictEqual(F.clock(7.9), '0:07'); assert.strictEqual(F.clock(30), '0:30'); assert.strictEqual(F.clock(75), '1:15'); assert.strictEqual(F.clock(-3), '0:00'); assert.strictEqual(F.clock('x'), '0:00');
});
test('film: bubble text wraps inside its box and long words are cut, nothing is lost', () => {
    const m = t => t.length * 10;
    assert.deepStrictEqual(F.wrap('one two three', m, 80), ['one two', 'three']);
    assert.deepStrictEqual(F.wrap('  hi  ', m, 80), ['hi']);
    assert.deepStrictEqual(F.wrap('', m, 80), []);
    const long = F.wrap('abcdefghijklmnopqrstuvwxyz ok', m, 80);
    assert.ok(long.every(l => m(l) <= 80)); assert.strictEqual(long.join('').replace(/ /g, ''), 'abcdefghijklmnopqrstuvwxyzok');
    for (const l of F.wrap('Das ist ein ziemlich langer Satz mit vielen kleinen Worten', m, 120)) assert.ok(m(l) <= 120);
});
test('film: the file name is plain, dated and carries her name', () => {
    const d = new Date(2026, 11, 10, 9, 5);
    assert.strictEqual(F.fileName('Coral Leaf', 'video/mp4', d), 'lowispike-coral-leaf-20261210-0905.mp4');
    assert.strictEqual(F.fileName('', 'video/webm', d), 'lowispike-20261210-0905.webm');
    assert.strictEqual(F.fileName('<b>Ñandú/..\\x</b>', 'video/mp4', d), 'lowispike-b-nandu-x-b-20261210-0905.mp4');
    assert.ok(!/[^a-z0-9.\-]/.test(F.fileName('💧 Mïsty "the" one & only, forever and ever', 'video/mp4', d)));
});
test('film: the corner of the clip says whose she is and where she lives', () => {
    assert.strictEqual(F.mark('Coral Leaf'), 'Coral Leaf · LOWiSPIKE'); assert.strictEqual(F.mark(''), 'LOWiSPIKE'); assert.ok(F.mark('x'.repeat(80)).length <= 24 + 12);
});
test('film: every word on the screen in English, German and Spanish', () => {
    const keys = Object.keys(F.TX.en); assert.ok(keys.length >= 10);
    for (const l of ['de', 'es']) { assert.deepStrictEqual(Object.keys(F.TX[l]), keys); for (const k of keys) { assert.ok(F.TX[l][k] && F.TX[l][k].length <= 70, l + '.' + k); assert.ok(!/—/.test(F.TX[l][k])); } }
    for (const k of ['film', 'share', 'save', 'again']) assert.ok(F.TX.en[k].length <= 14, 'a button stays short: ' + k);
});
test('film: at most 30 seconds, and a clip under a second is not offered', () => { assert.strictEqual(F.MAX_S, 30); assert.ok(F.MIN_S >= 1); assert.strictEqual(F.LONG, 1280); });
test('film: wired into Home; private, no microphone, no reward, nothing sent', () => {
    const src = read('jelly-film.js'), talk = read('jelly-talk.js'), scene = read('body-world-3d-scene.js'), voice = read('jelly-voice.js');
    assert.ok(read('apple-ui.js').includes("'jelly-things.js','jelly-film.js'")); assert.ok(read('sw.js').includes('"jelly-film.js"'));
    assert.ok(!/getUserMedia|fetch\(|XMLHttpRequest|sendBeacon|supabase|localStorage|addXP|LowiXP/i.test(src), 'no microphone, no network, nothing kept, no XP');
    assert.match(src, /revokeObjectURL/); assert.match(src, /canShare\(\{ files: \[file\] \}\)/); assert.match(src, /a\.download = name/);
    assert.match(src, /if \(s >= MAX_S\) stop\(\)/); assert.match(src, /D\.hidden && S\.on\) stop\(\)/); assert.match(src, /lr-on'\) \|\| H\.classList\.contains\('lr-wait'\)\) stop\(\)/);
    assert.match(src, /n\.nodeType === 3/, 'only her words are filmed, not the tap hint');
    assert.match(talk, /film\.can\(\)/); assert.match(talk, /closeForm\(\); film\.start\(\)/);
    assert.match(scene, /if \(drawn && drawnFns\.size\) drawnFns\.forEach/); assert.match(scene, /\(gx-\(in\|out\|hold\)\|jf-on\)/);
    assert.match(voice, /function tap\(\)/); assert.match(voice, /createMediaStreamDestination/);
    assert.match(src, /prefers-reduced-motion:reduce\)\{#jfPill i\{animation:none\}/);
});
