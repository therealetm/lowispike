/* 9 Dec 2026 (Emmanuel: "in the leaderboard, the companions still look like the old design ... check if everyone got a companion
   update with the new design"): companion-portrait.js draws every companion in a list as the new body, and her page is rebuilt. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const P = require('../companion-portrait.js');
const CM = require('../cell-medusa.js');

test('sign from the shared look: both palette tables name every sign, unknown colours stay empty', () => {
    const signs = Object.keys(P.HUE);
    assert.strictEqual(signs.length, 12);
    for (const s of signs) assert.strictEqual(Object.values(P.BY_A).filter(x => x === s).length, 2, s);
    assert.strictEqual(P.signOf({ a: '#80E5D8' }), 'pisces');
    assert.strictEqual(P.signOf({ a: '#ffba70' }), 'aries');
    assert.strictEqual(P.signOf({ sign: 'Leo', a: '#80e5d8' }), 'leo', 'a named sign wins');
    assert.strictEqual(P.signOf({ a: '#123456' }), '');
    assert.strictEqual(P.signOf(null), '');
});

test('form: the level on the board wins, else the shared stage, else the first form; same rules as Home', () => {
    for (let L = 1; L <= 25; L++) assert.strictEqual(P.formFor(L), CM.formFor(L), 'level ' + L);
    for (let s = 0; s <= 9; s++) assert.strictEqual(P.formForStage(s), CM.formForStage(s), 'stage ' + s);
    assert.strictEqual(P.formOf({ st: 9 }, 8), 1, 'level 8 is a Jellybud whatever the old stage says');
    assert.strictEqual(P.formOf({ st: 9 }), 5);
    assert.strictEqual(P.formOf(null), 0);
    assert.strictEqual(P.keyOf(1, 'leo'), '1:leo');
    /* 15 Dec 2026: an unknown sign is its own calm pearl (none), never drawn as a Pisces (that was the pink everyone saw) */
    assert.strictEqual(P.keyOf(9, 'nope'), '5:none', 'clamped, unknown sign gets the calm default');
    assert.ok(!P.keyOf(0, '', '').includes('pisces') && !P.keyOf(3, undefined).includes('pisces'));
});

test('cache order keeps the newest few; the frame fits a body into 4:5; pixels come out straight and upright', () => {
    assert.deepStrictEqual(P.keep(['a', 'b', 'c'], 'a', 3), ['b', 'c', 'a']);
    assert.deepStrictEqual(P.keep(['a', 'b', 'c'], 'd', 3), ['b', 'c', 'd']);
    const f = P.frame({ min: [-1, -3], max: [1, 1] }, 0);
    assert.ok(Math.abs((f.r - f.l) / (f.t - f.b) - P.PW / P.PH) < 1e-9);
    assert.ok(f.t >= 1 && f.b <= -3 && f.l <= -1 && f.r >= 1);
    const px = new Uint8Array([0, 0, 0, 0, 50, 25, 0, 128]);   /* 1 x 2: bottom row first (GL) */
    const out = P.unpremultiply(px, 1, 2);
    assert.deepStrictEqual(Array.from(out.slice(0, 4)), [100, 50, 0, 128], 'top row is the GL bottom row, unpremultiplied');
    assert.deepStrictEqual(Array.from(out.slice(4)), [0, 0, 0, 0]);
});

test('wired in: loaded after the jelly and ride files, precached; every old drawing of a companion asks the portrait', () => {
    assert.ok(read('apple-ui.js').includes("'ride-race.js','companion-portrait.js'"));
    assert.ok(read('sw.js').includes('"companion-portrait.js"'));
    const src = read('companion-portrait.js');
    assert.match(src, /C\.miniSVG = f/); assert.match(src, /B\.svg = f/);
    assert.match(src, /A\.onFrame\(pump\)/, 'drawn with the world\'s own renderer, no second WebGL context');
    /* round 2, 15 Dec 2026: a second WebGL context exists only where the world has no renderer at all (reduced motion, Save-Data, Calm),
       for a moment, and is let go at once (soloDraw, tests/her-moves-r2-20261215.test.cjs); with the world up there is still none */
    assert.strictEqual((src.match(/new T\.WebGLRenderer/g) || []).length, 1);
    assert.ok(src.includes("if (soloOn || !want.length || D.hidden || !W.LowiCellJelly || !A || A.state !== 'fallback' || A.renderer || A.why === 'no-webgl') return;"));
    assert.ok(!/getContext\('webgl/.test(src));
    assert.match(read('companion.js'), /W\.LowiPortrait; if \(P && P\.svg\)/);
    assert.match(read('ranking.js'), /P\.svg\(null, key, \{ level: lv \}\)/, 'someone who shares no look still gets a companion');
    assert.match(read('misty-hub.js'), /P\.own\('mhrk' \+ slot/);
    assert.match(read('cell-medusa.js'), /P\.snap\(pk\)/, 'own pictures use the 3D picture once it exists');
    assert.ok(!/fetch\(|supabase|addXP|awardWith/.test(src), 'nothing sent, no XP');
});

test('her page: one column, no tabs, no old copy; garden, things, letters, look, talk and today in plain words', () => {
    const src = read('misty-hub.js');
    const a = src.indexOf('    function html(sayOverride) {'), b = src.indexOf('\n    }\n', a), html = src.slice(a, b);
    assert.ok(a > 0);
    assert.ok(!/tabsHtml\(\)|talkBtn\(\)|advHtml\(\)/.test(html), 'no Today / History / name tabs, no old talk button, no adventure unlocks');
    for (const k of ['thingsHtml()', 'lookHtml()', 'todayHtml2()', 'nowLine()', "data-mh=\"talk\""]) assert.ok(html.includes(k), k);
    for (const k of ["'garden'", "'letters'", "'thing'", "'hist'"]) assert.ok(src.includes("k === " + k), k);
    assert.match(src, /W\.LowiJellyTalk\.open\(\)/, 'talking opens her talk field');
    assert.match(src, /#jgPage \[data-jg="plant"\]/, 'planting closes her page so the ground is free');
    for (const w of ['Sips Wasser', 'Her things', 'Ihre Sachen', 'Sus cosas', 'Today with you', 'Heute mit dir', 'Hoy contigo']) assert.ok(src.includes(w), w);
    const g = read('jelly-garden.js');
    assert.match(g, /const GARDEN_BUBBLE = false;/, 'no garden bubble on Home');
});

test('her talk line stays on Home: never over another screen or a full page', () => {
    const src = read('jelly-talk.js');
    assert.match(src, /const th = D\.getElementById\('tab-home'\); if \(th && !th\.classList\.contains\('active'\)\) return false;/);
    assert.match(src, /if \(D\.querySelector\('\.ld-shell'\)\) return false;/);
    const p = read('companion-portrait.js');
    assert.match(p, /\+\+waits < 40/, 'without 3D the waiting timer stops');
});

/* 9 Dec 2026 (Emmanuel: her look still said "Tide Drifter", "Form 4 of 10"): the Look page shows her six forms */
test('forms(): six forms at levels 1, 5, 10, 15, 20, 25 with names and lines in EN/DE/ES', () => {
    const xpAt = lv => lv * 100;
    const f = P.forms(7, 650, xpAt, 'de');
    assert.strictEqual(f.length, 6);
    assert.deepStrictEqual(f.map(x => x.lv), [1, 5, 10, 15, 20, 25]);
    /* 14 Dec 2026 (Emmanuel: the Puffcell egg is gone, she starts as the Jellybud, a new last form Aurora Medusa) */
    assert.deepStrictEqual(f.map(x => x.name), ['Jellybud', 'Bloomedusa', 'Floramedusa', 'Celestial Bloom', 'Radiant Celestial Bloom', 'Aurora Medusa']);
    assert.deepStrictEqual(f.map(x => x.reached), [true, true, false, false, false, false]);
    assert.strictEqual(f.findIndex(x => x.current), 1, 'level 7 is a Bloomedusa');
    assert.strictEqual(f[2].left, 350, 'XP left to level 10');
    for (const x of f) assert.ok(x.trait && !/Tide|Drifter/.test(x.trait), x.name);
    for (const l of ['en', 'de', 'es']) assert.strictEqual(new Set(P.forms(1, 0, xpAt, l).map(x => x.trait)).size, 6, l);
    assert.strictEqual(P.forms(25, 9999, xpAt, 'en')[5].current, true);
});

test('Look page and cards: six forms, never "of 10" for her forms', () => {
    const c = read('companion.js'), e = read('evo-card.js');
    assert.match(c, /PT\.forms\(lvNow/);
    assert.match(c, /Her forms/);
    assert.match(c, /total: c\.steps\.length/);
    assert.doesNotMatch(e, /' of 10\./);
    assert.match(e, /tot = d\.total \|\| 10/);
    assert.match(e, /pips = t\.tot \|\| 10/);
});
