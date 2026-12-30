/* 15 Dec 2026: Christmas week in the ride and gifts for her cave. 30 Dec 2026 (the owner: "remove the Christmas stuff. Christmas is over.
   It doesn't even look good. It looks so annoying"): all of it is out, in the code too; this file now guards that, and keeps the
   birthday's speed without a limit, which came with it. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const F = require('../festive-core.js');
const ride = read('stream-ride.js');

const files = fs.readdirSync(root).filter(n => /\.(js|css)$/.test(n));

test('no Christmas figures at Home: the module is gone, nothing loads it, nothing keeps it for offline', () => {
    assert.ok(!fs.existsSync(path.join(root, 'cave-gifts.js'))); assert.doesNotMatch(read('index.html'), /cave-gifts/); assert.doesNotMatch(read('sw.js'), /cave-gifts/);
});

test('what somebody had put up is not drawn any more, and not touched either (it stays theirs, in the backup too)', () => {
    for (const f of files) assert.doesNotMatch(read(f), /LowiCaveGifts|lowispike\.cave\.gifts/, f);
    assert.match(read('DATA_CONTRACTS.md'), /lowispike\.cave\.gifts\.v1[^\n]*nothing reads, writes or deletes it/);
});

test('no gift bubble and no decorate bar at Home', () => {
    for (const f of files.concat('index.html')) assert.doesNotMatch(read(f), /cvgBub|cvgBar|cvgCss/, f);
});

test('the streams of the ride are never frosted: the shader has no snow in it', () => {
    assert.doesNotMatch(ride, /uSnow/); assert.match(ride, /uniform vec4 uTw; varying vec2 vUv;/); assert.match(ride, /uTw: U\.uTw \};/);
    assert.match(ride, /function tintAt\(s\) \{/, 'the colour of a stream is its zone\'s, on every day of the year');
});

test('it does not snow: no cloud of flakes, in the ride or behind Home', () => {
    assert.doesNotMatch(ride, /makeSnow|\bXM\b|xmas/i);
});

test('no white bubble beside the stream, so nothing says to tap one', () => {
    assert.doesNotMatch(ride, /xbub|xgifts|xmasBubble|wei\\?ße Blase|white bubble|burbuja blanca/); assert.match(ride, /worldsInRide\(\); viewDots\(\);/);
});

test('no gift counter over the ride and no gift line on its score card', () => {
    assert.doesNotMatch(ride, /giftHud|lr-gift|lr-xg|ICON\.gift/); assert.doesNotMatch(read('stream-ride.css'), /lr-gift|lr-xg|Christmas/);
});

test('the X closes the ride (there is no place inside it to step out of first)', () => {
    assert.match(ride, /if \(R && R\.on\(\) && !R\.closeX\(\)\) exit\(\);/); assert.doesNotMatch(ride, /stepBack/);
});

test('the haze keeps each zone\'s own colour', () => {
    assert.match(ride, /fogC = ZONES\.map\(z => new T3\.Color\(z\.fog\)\);/); assert.strictEqual((ride.match(/fogC = ZONES\.map/g) || []).length, 1);
});

test('her garden and the letters still stand in the ride\'s home', () => {
    assert.match(ride, /for \(const m of \[W\.LowiJellyGarden, W\.LowiStoneLetters\]\)/); assert.match(read('jelly-garden.js'), /ridePics/);
});

test('winter is a season, not Christmas: it stays, and so do birthdays in the last week of the year', () => {
    assert.ok(fs.existsSync(path.join(root, 'season-core.js'))); assert.match(read('sw.js') + read('apple-ui.js') + read('index.html'), /season-core\.js/);
    assert.strictEqual(F.isBirthday('1990-12-26', '2026-12-26'), true); assert.strictEqual(F.isBirthdayMonth('1990-12-26', '2026-12-01'), true);
});

test('nothing asks for a Christmas week any more', () => {
    for (const f of files.concat('index.html')) assert.doesNotMatch(read(f), /isChristmasWeek|xmasDay/, f);
});

test('the birthday: no speed limit on the stream, in numbers, and a ceiling for the picture', () => {
    assert.match(ride, /V0 = 26, VMIN = 14, VMAX = 46;/, 'an ordinary day is as it was');
    assert.match(ride, /const BDAY = \{ vmax: 160, tread: 160, fly: 160, top: 240 \};/);
    assert.match(ride, /const bfree = BD && !G\.auto;/);
    assert.match(ride, /G\.cruise = clamp\(G\.cruise \+ key\.dy \* dt \* \(bfree \? 48 : 24\), VMIN, bfree \? BDAY\.vmax : VMAX\);/);
    assert.match(ride, /if \(boost && !bfree\) G\.energy = Math\.max\(0, G\.energy - dt \* 20\);/, 'flying fast costs no energy on the birthday');
    assert.match(ride, /const tgB = bfree \? Math\.min\(tgt \+ \(G\.tread != null \? \(G\.tread - PACE\.v0\) \* \(BDAY\.tread - PACE\.v1\) \/ \(PACE\.v1 - PACE\.v0\) : 0\), BDAY\.top\) : tgt;/);
    assert.match(ride, /if \(!isFinite\(G\.v\)\) G\.v = V0;/);
    assert.match(ride, /const tgB = boost && BD && !G\.auto \? BDAY\.fly : tgt;/);
    assert.match(ride, /BD = ownBirthday\(\);/);
    assert.match(ride, /<span class="lr-inf" hidden>\\u221e<\/span>/, 'the cue is a symbol');
    const u = '1990-03-01';
    assert.strictEqual(F.isBirthday(u, '2026-03-01'), true); assert.strictEqual(F.isBirthday(u, '2026-03-02'), false);
});
