/* Nov 5 2026: collectible evolution cards (evo-card.js), opened from every row of the Evolution path in companion.js.
   Pure card rules (phase, frame, words, file name) plus wiring checks: read-only, locked forms stay secret, own class prefix. */
const assert = require('assert'), fs = require('fs'), path = require('path');
const test = require('node:test');
const root = path.join(__dirname, '..');
const E = require('../evo-card.js');
const src = fs.readFileSync(path.join(root, 'evo-card.js'), 'utf8');
const css = fs.readFileSync(path.join(root, 'evo-card.css'), 'utf8');
const comp = fs.readFileSync(path.join(root, 'companion.js'), 'utf8');
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');

const reached = { i: 6, name: 'Moss Nova', trait: 'Ten arms, a coral crown of five', xp: 4500, left: 0, reached: true, current: true };
const locked = { i: 7, name: 'Moss Titan', trait: 'Giant bell', xp: 7500, left: 1843, reached: false, current: false, next: true };

/* 15 Dec 2026 (the owner: "why is it not aligned with my star sign color? ... it looked like a Pokemon card"): the old
   herb phases (cell / swimmer / reef spirit / celestial) and the family palette are gone. A card names her sign and its element,
   its frame is in her sign's colours, and the foil rises with the form: sign foil, then silver holo, then gold. */
test('the card names her sign and element, never the old herb phases', () => {
    assert.strictEqual(typeof E.phaseOf, 'undefined', 'no phases any more');
    const t = E.cardText(reached, { owner: 'Tide', sign: 'pisces', lang: 'en', total: 6 });
    assert.strictEqual(t.sign.line, 'Pisces · Water');
    assert.ok(!/Swimmer|Schwimmer|Nadador|Reef spirit|Celestial/i.test(JSON.stringify(t)), 'no herb phase words');
    assert.strictEqual(E.cardText(reached, { sign: 'leo', lang: 'de', total: 6 }).sign.line, 'Löwe · Feuer');
    assert.strictEqual(E.cardText(reached, { sign: 'taurus', lang: 'es', total: 6 }).sign.line, 'Tauro · Tierra');
    assert.strictEqual(E.cardText(reached, { lang: 'en', total: 6 }).sign.line, '', 'no sign known: no sign line');
});

test('frames: her sign colours for forms 1-2, silver holo for 3-4, gold for 5-6; no sign = neutral pearl', () => {
    const B = require('../companion-birth-core.js');
    const f = E.frameOf(0, 'pisces');
    assert.strictEqual(f.tier, 'sign');
    assert.strictEqual(f.a, B.SIGNS.pisces[3]); assert.strictEqual(f.b, B.SIGNS.pisces[4]);
    assert.deepStrictEqual([0, 1, 2, 3, 4, 5].map(E.foilOf), ['sign', 'sign', 'holo', 'holo', 'gold', 'gold']);
    assert.strictEqual(E.frameOf(3, 'leo').tier, 'holo');
    assert.strictEqual(E.frameOf(5, 'leo').tier, 'gold');
    assert.strictEqual(E.frameOf(5, 'leo').a, B.SIGNS.leo[3], 'the gem keeps her sign colour on a gold card');
    const n = E.frameOf(1, '');
    assert.ok(n.neutral && n.a === E.NEUTRAL.a && n.b === E.NEUTRAL.b, 'no sign: neutral');
    assert.ok(E.frameOf(1, 'url(javascript:x)').neutral, 'unknown sign keys never reach the canvas');
});

test('a reached card shows the form, her name, sign, the level it came at, what it grew, honest stats and power', () => {
    const r = Object.assign({}, reached, { i: 1, n: 2, lv: 5, to: 9 });
    const d = { owner: 'Tide', sign: 'pisces', lang: 'en', total: 6, level: 7, xp: 5120, days: 41 };
    const t = E.cardText(r, d);
    assert.strictEqual(t.locked, false);
    assert.strictEqual(t.title, 'Moss Nova');
    assert.strictEqual(t.owner, 'Tide');
    assert.strictEqual(t.no, '02/06');
    assert.strictEqual(t.reached, 'Reached at level 5');
    assert.strictEqual(t.grew, reached.trait);
    assert.strictEqual(t.now, 'Now');
    assert.strictEqual(t.power, 2); assert.strictEqual(t.tot, 6);
    assert.deepStrictEqual(t.stats, [['Level', '7'], ['XP', '5,120'], ['Days together', '41']]);
    assert.match(t.alt, /Moss Nova, form 2 of 6/);
    const past = E.cardText(Object.assign({}, r, { current: false }), d);
    /* 15 Dec 2026 (the owner dropped the 'FROM / 0 XP' tile): an earlier form shows its levels and the days together, plain words */
    assert.deepStrictEqual(past.stats, [['Levels', '5–9'], ['Days together', '41']], 'an earlier form shows its own levels');
    assert.strictEqual(past.now, '');
    const de = E.cardText(r, Object.assign({}, d, { lang: 'de' }));
    assert.strictEqual(de.reached, 'Erreicht ab Level 5'); assert.deepStrictEqual(de.stats[2], ['Tage zusammen', '41']);
    assert.strictEqual(E.cardText(r, Object.assign({}, d, { days: 0 })).stats.length, 2, 'no days known: no made-up number');
    assert.strictEqual(E.cardText(r, { lang: 'es' }).grewK, 'Nuevo en esta forma');
});

test('a doubled first word in a trait is said once (Glow glow core)', () => {
    assert.strictEqual(E.cardText({ i: 0, name: 'Glow Spark', trait: 'Glow glow core', xp: 0, reached: true }, { lang: 'en' }).grew, 'Glow core');
    assert.strictEqual(E.cardText(reached, { lang: 'en' }).grew, reached.trait);
});

test('a locked card is a sealed back: no name, no trait, only the level it unlocks at and the XP to go', () => {
    const l = Object.assign({}, locked, { i: 2, n: 3, lv: 10 });
    const t = E.cardText(l, { owner: 'Tide', sign: 'leo', lang: 'en', total: 6 });
    assert.strictEqual(t.locked, true);
    assert.strictEqual(t.title, '???');
    assert.ok(!JSON.stringify(t).includes('Titan') && !JSON.stringify(t).includes('bell'), 'the locked form stays a surprise');
    assert.strictEqual(t.line1, 'Unlocks at level 10');
    assert.strictEqual(t.line2, '1,843 XP to go');
    assert.strictEqual(E.cardText(Object.assign({}, l, { left: 0 }), { lang: 'en' }).line2, 'Ready to evolve');
    assert.strictEqual(E.cardText(l, { lang: 'es', total: 6 }).line1, 'Se desbloquea en el nivel 10');
});

test('saved picture names are safe and say whose form it is', () => {
    assert.strictEqual(E.fileName(reached, 'Tide'), 'lowispike-tide-form-7-moss-nova.png');
    assert.strictEqual(E.fileName({ i: 0, name: 'Spark', reached: true }, 'Zoë ☆'), 'lowispike-zoe-form-1-spark.png');
    assert.strictEqual(E.fileName(locked, ''), 'lowispike-misty-form-8.png');
});

test('read-only: the card never writes storage, XP, stages or purchases', () => {
    assert.ok(!/localStorage|sessionStorage|LowiR2|setItem|indexedDB|LOWI_HERB_CONFIG|buy\(|purchase/i.test(src.replace(/\/\*[\s\S]*?\*\//g, '')), 'no writes in evo-card.js');
});

test('companion.js: every path row opens its card, with its own label, and loads the files beside itself', () => {
    assert.match(comp, /class="cf-cardbtn" data-cf="card" data-i="' \+ i \+ '"/);
    assert.match(comp, /a === 'card'\) openCard\(/);
    assert.match(comp, /Open sealed card: Form /);
    assert.match(comp, /replace\('companion\.js', 'evo-card\.js'\)/);
    assert.match(comp, /replace\('companion\.js', 'evo-card\.css'\)/);
    assert.match(comp, /getElementById\('evcCss'\)/, 'own element id (ecCss belongs to the evening catch-up)');
    assert.match(sw, /STATIC\.push\("evo-card\.js", "evo-card\.css"\)/, 'cached for offline');
});

test('own prefix: no class, data attribute or id shared with the evening catch-up (ec-)', () => {
    assert.ok(!/["' .]ec-[a-z]/.test(src.replace(/evc-/g, '')), 'no ec- classes in evo-card.js');
    assert.ok(!/\.ec-[a-z]/.test(css), 'no .ec- rules in evo-card.css');
    assert.ok(!/data-ec[="\]]/.test(src), 'no data-ec attributes');
});

test('viewer: above the Misty sheet, true black backdrop, reduced motion, 44pt targets, focus kept inside', () => {
    const z = +(/\.evc-ov \{[^}]*z-index:\s*(\d+)/.exec(css) || [])[1];
    assert.ok(z > 2147483400, 'above .cf-ov');
    assert.match(css, /\.evc-ov \{[^}]*background: rgba\(0, 0, 0, \.9\)/);
    assert.match(css, /prefers-reduced-motion: reduce/);
    assert.match(css, /\.evc-nav \{[^}]*width: 44px; height: 44px/);
    assert.match(css, /\.evc-x \{[^}]*width: 44px; height: 44px/);
    assert.match(css, /aspect-ratio: 5 \/ 7/);
    assert.match(src, /e\.key === 'Tab'/);
    assert.match(src, /e\.key === 'Escape'\) \{ e\.preventDefault\(\); e\.stopImmediatePropagation\(\); close\(\)/, 'Escape / back closes only the card');
    assert.match(src, /W\.addEventListener\('keydown', onKey, true\)/, 'runs before the sheet\'s document listener');
});

test('export: clean standalone SVG (no scripts, animations, stray attributes), share sheet then hold-to-save then download', () => {
    assert.match(src, /script\|foreignObject\|animate/);
    assert.match(src, /\^\[a-zA-Z_\]\[\\w:.-\]\*\$/);
    assert.match(src, /navigator\.canShare\(\{ files: \[file\] \}\)/);
    assert.match(src, /Press and hold the card, then tap Save to Photos/);
    assert.match(src, /a\.download = name/);
    assert.match(css, /-webkit-touch-callout: default/);
});
