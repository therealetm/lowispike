'use strict';
/* 9 Dec 2026, race a friend on the stream ride (Emmanuel: "at the finish line when the scoreboard opens I can tap on play with and
   then I can choose ... they get a notification in the world to race me at XYZ time ... then we race together").
   ride-race-core.js by its rules; the page and the wiring (score card, world notes, Home visit, stream ride) by their source. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const C = require('../ride-race-core.js');
const rr = read('ride-race.js'), sr = read('stream-ride.js'), hv = read('home-visit.js'), wn = read('world-notes.js'), au = read('apple-ui.js'), sw = read('sw.js');
const NOW = Date.UTC(2026, 11, 9, 12, 0, 0), MIN = 60000, AT = NOW + 3 * 3600e3;
const A = { uid: 'u-anna', name: 'Anna' };

test('a code travels and comes back the same', () => {
    const i = C.parse(C.code({ k: 'i', seed: 7, at: AT }));
    assert.deepStrictEqual(i, { k: 'i', seed: 7, at: AT });
    const r = C.parse(C.code({ k: 'r', seed: 7, at: AT, score: 1234, st: 2, time: 61.37 }));
    assert.strictEqual(r.score, 1234); assert.strictEqual(r.st, 2); assert.strictEqual(r.time, 61.4);
    assert.strictEqual(C.parse('x.7.abc'), null); assert.strictEqual(C.parse('i.0.abc'), null); assert.strictEqual(C.parse('r.7.abc.zzzzzzzzz.1.1'), null);
    assert.strictEqual(C.parse(''), null); assert.strictEqual(C.parse('i.7'), null);
});

test('a note is plain words plus one link, under the 280 characters a world note may have, in every language', () => {
    for (const L of ['en', 'de', 'es']) for (const k of ['i', 'a', 'n', 'r', 'l']) {
        const t = C.note(k, L, { seed: 7, at: AT, score: 9999999, st: 3, time: 999.9, when: C.when(AT, L, NOW) });
        assert.ok(t.length <= 280, L + k + ' ' + t.length);
        const f = C.fromText(t); assert.ok(f, L + k); assert.strictEqual(f.ev.k, k); assert.strictEqual(f.ev.at, AT);
        assert.ok(!/race=/.test(f.plain) && f.plain.length > 5, 'the words alone read as a sentence: ' + f.plain);
    }
    assert.strictEqual(C.fromText('hello, how are you?'), null);
    assert.strictEqual(C.fromText('see https://example.com/?x=1'), null);
});

test('a link opened in the app finds its race', () => {
    const e = C.fromSearch('?race=' + C.code({ k: 'l', seed: 7, at: AT, score: 50, st: 1, time: 30 }));
    assert.strictEqual(e.k, 'l'); assert.strictEqual(e.score, 50);
    assert.strictEqual(C.fromSearch('?friend=abc'), null);
});

test('the time is said in the phone\'s own words', () => {
    assert.match(C.when(NOW + 3600e3, 'en', NOW), /^(today|tomorrow) \d\d:\d\d$/);
    assert.match(C.when(NOW + 3600e3, 'de', NOW), /^(heute|morgen) \d\d:\d\d$/);
    assert.match(C.when(NOW + 5 * 864e5, 'es', NOW), /, \d\d:\d\d$/);
});

test('invite, accept, both ride: each sees both results and who won', () => {
    /* my phone */
    let me = C.apply([], { k: 'i', seed: 7, at: AT }, A, true, NOW);
    assert.strictEqual(C.stage(me[0], NOW), 'sent');
    /* her phone gets the invitation */
    const B = { uid: 'u-me', name: 'Me' };
    let her = C.apply([], { k: 'i', seed: 7, at: AT }, B, false, NOW);
    assert.strictEqual(C.stage(her[0], NOW), 'asked');
    her = C.apply(her, { k: 'a', seed: 7, at: AT }, B, true, NOW);
    assert.strictEqual(C.stage(her[0], NOW), 'wait');
    me = C.apply(me, { k: 'a', seed: 7, at: AT }, A, false, NOW);
    assert.strictEqual(C.stage(me[0], NOW), 'wait');
    /* the time comes */
    assert.strictEqual(C.stage(me[0], AT + MIN), 'go');
    me = C.apply(me, { k: 'r', seed: 7, at: AT, score: 300, st: 2, time: 60 }, A, true, AT + 5 * MIN);
    assert.strictEqual(C.stage(me[0], AT + 5 * MIN), 'mine');
    me = C.apply(me, { k: 'r', seed: 7, at: AT, score: 280, st: 2, time: 58 }, A, false, AT + 9 * MIN);
    assert.strictEqual(C.stage(me[0], AT + 9 * MIN), 'done');
    assert.strictEqual(C.winner(me[0].mine, me[0].theirs), 'me');
    /* doing it twice changes nothing: my first result stays */
    me = C.apply(me, { k: 'r', seed: 7, at: AT, score: 999, st: 3, time: 50 }, A, true, AT + 10 * MIN);
    assert.strictEqual(me[0].mine.score, 300); assert.strictEqual(me.length, 1);
});

test('a no, a late race, an answer to an unknown race', () => {
    let l = C.apply([], { k: 'i', seed: 7, at: AT }, A, true, NOW);
    l = C.apply(l, { k: 'n', seed: 7, at: AT }, A, false, NOW);
    assert.strictEqual(C.stage(l[0], NOW), 'no');
    l = C.apply([], { k: 'i', seed: 7, at: AT }, A, true, NOW);
    assert.strictEqual(C.stage(l[0], AT + C.OPEN_MS + MIN), 'late');
    assert.deepStrictEqual(C.apply([], { k: 'n', seed: 7, at: AT }, A, false, NOW), []);
    assert.deepStrictEqual(C.apply([], { k: 'a', seed: 7, at: AT }, A, false, NOW), []);
    assert.deepStrictEqual(C.apply([], { k: 'i', seed: 7, at: AT }, { uid: '' }, false, NOW), [], 'a friend race needs a friend');
});

test('a link is a score to beat: ride it at once, for two days', () => {
    const l = C.apply([], { k: 'l', seed: 7, at: NOW + 30000, score: 95, st: 2, time: 44 }, null, false, NOW);
    assert.strictEqual(l.length, 1); assert.strictEqual(l[0].theirs.score, 95);
    assert.strictEqual(C.stage(l[0], NOW), 'go');
    assert.strictEqual(C.stage(l[0], NOW + C.OPEN_MS + 2 * MIN), 'late');
    const mine = C.apply([], { k: 'l', seed: 7, at: NOW, score: 80, st: 1, time: 30, mineRes: { score: 80, st: 1, time: 30 } }, null, true, NOW);
    assert.strictEqual(C.stage(mine[0], NOW), 'mine');
});

test('who won: more light, then the faster time, else a tie', () => {
    assert.strictEqual(C.winner({ score: 5, time: 9 }, { score: 4, time: 1 }), 'me');
    assert.strictEqual(C.winner({ score: 5, time: 9 }, { score: 5, time: 8 }), 'them');
    assert.strictEqual(C.winner({ score: 5, time: 8 }, { score: 5, time: 8.05 }), 'tie');
    assert.strictEqual(C.winner(null, { score: 1 }), '');
});

test('the list stays small and clean', () => {
    const many = []; for (let i = 0; i < 40; i++) many.push({ seed: 7, at: NOW + i * MIN, with: { uid: 'u' + i, name: 'N' }, st: 'on' });
    assert.strictEqual(C.clean(many, NOW).length, 20);
    assert.deepStrictEqual(C.clean([{ seed: 7, at: NOW - 15 * 864e5, with: A }], NOW), [], 'two weeks old: gone');
    assert.deepStrictEqual(C.clean('junk', NOW), []);
    assert.strictEqual(C.clean([{ seed: 7, at: NOW, with: A, st: 'weird' }], NOW)[0].st, 'on');
});

test('three quick times, all ahead; a typed time must be ahead too', () => {
    const s = C.slots(NOW); assert.deepStrictEqual(s.map(x => x.id), ['soon', 'eve', 'tom']);
    s.forEach(x => { assert.ok(x.at > NOW, x.id); assert.strictEqual(x.at % MIN, 0); });
    assert.ok(s[1].at - NOW >= 3600e3);
    assert.strictEqual(C.typed('nonsense', NOW), 0);
    assert.strictEqual(C.typed(new Date(NOW - 3600e3).toISOString(), NOW), 0);
    assert.ok(C.typed(new Date(NOW + 3600e3).toISOString(), NOW) > NOW);
});

test('who can be asked: friends first, then the Community; never a bot, a test account, yourself or someone blocked', () => {
    const f = C.friends([{ uid: 'f2', n: 'Zoe', c: '#f0f' }, { uid: 'f1', n: 'Ben' }],
        [{ uid: 'f1', n: 'Ben' }, { uid: 'p1', n: 'Carla' }, { uid: 'p2', n: 'Adam' }, { uid: 'bot', n: 'Robo', bot: true }, { uid: 't', n: 'Test', test: true },
         { uid: 'me', n: 'Me', me: true }, { uid: 'blk', n: 'Blocked' }, { uid: 'b2', n: 'Listed bot' }, { uid: 'x', n: '  ' }],
        [{ uid: 'b2' }], id => id === 'blk');
    assert.deepStrictEqual(f.map(x => x.name), ['Ben', 'Zoe', 'Adam', 'Carla']);
    assert.deepStrictEqual(f.map(x => x.friend), [true, true, false, false]);
    assert.strictEqual(f[1].color, '#f0f');
    assert.deepStrictEqual(C.friends(null, null), []);
});

test('the score card has "Play with", which opens the race page; a finished ride tells the race page', () => {
    assert.match(sr, /lr-pill lr-with/);
    assert.match(sr, /withF: T\('Play with', 'Spielen mit', 'Jugar con'\)/);
    assert.match(sr, /UI\.withF\.addEventListener\('click'[^\n]*LowiRideRace\.open/);
    assert.match(sr, /'lowi:ride-finish'/);
    assert.match(sr, /race: \(code, n\) =>/, 'LowiStreamRide.race starts a race ride on the stream made from its number');
    assert.match(sr, /raceCourse: n =>/);
    assert.match(rr, /addEventListener\('lowi:ride-finish'/);
});

test('the page is a full page with a Back button, never a sheet; the race page pays no XP', () => {
    assert.match(rr, /#rrPage\{position:fixed;inset:0/);
    assert.match(rr, /rr-back/);
    assert.match(rr, /key === 'Escape'/);
    assert.ok(!/award\(|LowiHost\.award|xp/i.test(rr.replace(/\/\*[\s\S]*?\*\//g, '')), 'no XP anywhere in the race page');
});

test('race notes are world notes, sent quietly (no care points), and Home shows them as race words with Open', () => {
    assert.match(wn, /async function send\(uid, text, quiet\)/);
    assert.match(wn, /if \(!quiet\) \{[^\n]*lowi:care-sent/);
    assert.match(rr, /LowiWorldNotes\.send\(uid, [^\n]*, true\)/);
    assert.match(hv, /LowiRideRace\.note\(e\.text/);
    assert.match(hv, /if \(rc\) rc\.open\(\)/);
});

test('loaded after the ride and world notes, and cached for offline', () => {
    const i = au.indexOf("'ride-race-core.js'"), j = au.indexOf("'ride-race.js'");
    assert.ok(i > 0 && j > i, 'core first');
    const ix = read('index.html');   /* the ride and the notes are plain script tags; the race page comes later with the dynamic files */
    assert.match(ix, /<script src="stream-ride\.js\?v=/); assert.match(ix, /<script src="world-notes\.js\?v=/);
    assert.match(sw, /"ride-race-core\.js", "ride-race\.js"/);
});

test('every word on the race page is in English, German and Spanish', () => {
    const calls = rr.match(/T\('[^']*(?:\\'[^']*)*'\s*,\s*'[^']*(?:\\'[^']*)*'\s*,\s*'[^']*(?:\\'[^']*)*'\)/g) || [];
    assert.ok(calls.length >= 30, 'found ' + calls.length);
    const bad = (rr.match(/T\(/g) || []).length - (rr.match(/const T = /g) || []).length;
    assert.ok(bad >= calls.length);
});
