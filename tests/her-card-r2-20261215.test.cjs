'use strict';
/* 15 Dec 2026, third round (E-man: "The card is close, but she's tiny in that dark box and it still feels like a settings widget.
   Make it a card I'd actually show people at the gym, her big in her own world, her own stuff on it, a shine when I move it, and
   Save goes straight to my photos. On her page I want to see how she grows in one line, small to huge, not the same little ball
   five times. Also the evolution line is in English when my phone is in German, come on.") */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const E = require('../evo-card.js');
const B = require('../companion-birth-core.js');
const J = require('../cell-jelly-3d.js');

const NAMES = ['Jellybud', 'Bloomedusa', 'Floramedusa', 'Celestial Bloom', 'Radiant Celestial Bloom', 'Aurora Medusa'];
const LV = [1, 5, 10, 15, 20, 25];
const form = (k, extra) => Object.assign({ i: k, n: k + 1, lv: LV[k], to: [4, 9, 14, 19, 24, 25][k], name: NAMES[k], trait: '', xp: 0, left: 0, reached: true, current: false }, extra || {});
const ht = read('herb-tamagotchi.js'), js4 = read('evo-card.js');

test('the evolution line speaks her language: lang() 0/1/2 becomes en/de/es before describe()', () => {
    const m = ht.match(/function evoSay\(f\)\{[^\n]*?\n/);
    assert.ok(m, 'evoSay found');
    assert.ok(m[0].includes("E.describe(f,['en','de','es'][lang()]||'en')"), 'the language index is turned into its code');
    /* run the real evoSay with the real describe(), the phone in German / Spanish / English */
    const src = m[0].slice(0, m[0].lastIndexOf('}') + 1);
    for (const [i, code] of [[0, 'en'], [1, 'de'], [2, 'es']]) {
        const say = new Function('window', 'lang', 'tr', src + ';return evoSay;')({ LowiEvoCard: E }, () => i, k => k);
        for (let f = 0; f < 6; f++) assert.equal(say(f), E.describe(f, code), 'form ' + (f + 1) + ' in ' + code);
    }
    assert.equal(E.describe(2, 1), E.describe(2, 'de'), 'a number works too: 1 is German');
    assert.equal(E.describe(2, 2), E.describe(2, 'es'));
    assert.equal(E.describe(2, 0), E.describe(2, 'en'));
    assert.notEqual(E.describe(5, 'de'), E.describe(5, 'en'), 'German is not English');
});

test('Spanish exclamations open with ¡ and close with !', () => {
    assert.ok(ht.includes("evoIng:['{n} is evolving…','{n} entwickelt sich…','¡{n} está evolucionando!']"));
    for (const m of ht.matchAll(/'(¡[^']*)'/g)) assert.ok(/!/.test(m[1]), 'an opened ¡ is closed: ' + m[1]);
});

test('her own details: one line read from her look, the same on all six of her cards, different for another look', () => {
    const mine = '17kw.s.v.n.m.0', other = '0.e.v.b.w.1';
    for (const lang of ['en', 'de', 'es']) {
        const lines = [0, 1, 2, 3, 4, 5].map(k => E.cardText(form(k, { current: k === 2 }), { owner: 'Nami', sign: 'leo', look: mine, lang, total: 6, level: 10, xp: 15000, days: 4 }).details);
        assert.equal(new Set(lines).size, 1, 'the same line on every card (' + lang + ')');
        assert.ok(lines[0].length > 10);
        assert.notEqual(E.details(mine, 'leo', lang), E.details(other, 'leo', lang), 'two looks, two lines (' + lang + ')');
    }
    /* fourth round, 15 Dec 2026: these pinned '4 stars · big eyes · long arms'. The owner: "'4 stars' on the card reads like a rating
       ... A card that says 'long glowing arms' and then 'few short arms' right under it is just lazy". Her things now say where they
       are, and her arms are not in the line (it is the same on all six cards while her arms change with every form) */
    assert.equal(E.details(mine, 'leo', 'en'), 'Fire · 4 stars around her · big eyes');
    assert.equal(E.details(mine, 'leo', 'de'), 'Feuer · 4 Sterne um sie · große Augen');
    assert.equal(E.details(mine, 'leo', 'es'), 'Fuego · 4 estrellas a su alrededor · ojos grandes');
    assert.equal(E.details(other, 'pisces', 'en'), 'Water · 6 rings around her · big eyes');
    assert.equal(E.details(other, 'pisces', 'es'), 'Agua · 6 anillos a su alrededor · ojos grandes');
    /* the count is the real number of things circling her (cell-jelly-3d look().orb) */
    for (const k of [mine, other, '']) assert.ok(E.details(k, 'aries', 'en').includes(J.look(k).orb.n + ' '), k);
    assert.equal(E.details(mine, '', 'en'), '4 stars around her · big eyes', 'no sign: no element');
    assert.equal(E.details('', '', 'de'), '4 Perlen um sie · runde Augen', 'the default look reads calm');
});

/* fourth round, 15 Dec 2026: this test pinned "at least 65% of the art window at form 1, at least 90% at form 6" (her body box). The
   owner dropped that rule: "Card 1, the little Jellybud, has the BIGGEST face of all six ... You measured her whole body box, but
   nobody looks at tentacle tips, you look at her head and her face". The cards are sized by her head now (the next tests); what stays
   pinned here: the art window, the words under it, and any body on the size ladder drawn whole (frameFor, the picture without 3D). */
test('her art window: between the top band and the bottom panel, the words under it, any body on the size ladder drawn whole', () => {
    for (let k = 1; k < 6; k++) assert.ok(E.FIG[k] > E.FIG[k - 1], 'without 3D her picture is taller at form ' + (k + 1));
    assert.ok(E.ART.y >= 150 && E.ART.y + E.ART.h <= 980 && E.ART.w >= 840, 'the art window sits between the top band and the bottom panel, full width');
    assert.equal(E.layoutOf(0).desc > E.ART.y + E.ART.h, true, 'the words sit under her art window, never on her');
    for (let k = 0; k < 6; k++) for (const asp of [0.45, 0.8, 1.2, 1.6]) {
        const h = J.HEIGHT ? J.HEIGHT[k] : [1.18, 2, 2.52, 2.73, 3.22, 3.62][k], box = { min: [-h * asp / 2, -h / 2], max: [h * asp / 2, h / 2] };
        const f = E.frameFor(box, E.ART, E.FIG[k]);
        const wPx = (box.max[0] - box.min[0]) * f.s, hPx = (box.max[1] - box.min[1]) * f.s;
        assert.ok(wPx <= E.ART.w + 0.5 && hPx <= E.ART.h + 0.5, 'form ' + (k + 1) + ' aspect ' + asp + ' fits');
        if (asp <= 0.8) assert.ok(Math.abs(hPx - E.FIG[k]) < 1, 'a slim form is drawn exactly at its ladder height');
    }
    assert.deepEqual(E.HEIGHT || J.HEIGHT, [1.18, 2, 2.52, 2.73, 3.22, 3.62], 'the ladder this layout is made for');
});

test('the card: her world in her sign colours, the big level, her type, and the honest bits kept', () => {
    const js = read('evo-card.js');
    const t = E.cardText(form(2, { current: true }), { owner: 'Nami', sign: 'leo', lang: 'de', total: 6, level: 12, xp: 21500, days: 9 });
    assert.equal(t.lv, '12'); assert.equal(t.lvK, 'LV'); assert.equal(t.type.text, 'Feuer'); assert.equal(t.type.glyph, B.SIGNS.leo[2]);
    assert.equal(t.no, '03/06'); assert.equal(t.desc, E.describe(2, 'de'));
    assert.equal(E.cardText(form(4), { sign: 'leo', lang: 'en', total: 6, level: 22 }).lv, '20', 'a past form shows the level it came at');
    assert.equal(E.cardText(form(1), { lang: 'es', total: 6 }).lvK, 'Nv.');
    for (const k of ['function world(', 'function rays(', 'shineOf(', 'constellation(', "globalCompositeOperation = 'destination-out'", 'pips = t.tot || 10', 'tot = d.total || 10']) assert.ok(js.includes(k), k);
    assert.ok(/E\.shineOf|function shineOf\(sign\)/.test(js) && E.shineOf('leo') !== E.shineOf('pisces'), 'the light from above is her sign\'s');
    assert.equal(E.shineOf(''), E.shineOf('dragon'), 'no sign: one calm pearl light');
});

test('no birthday: the stand-in Pisces record means no sign everywhere, with one tap to add the birthday', () => {
    for (const f of ['companion.js', 'misty-hub.js']) assert.ok(/\(c && !c\.misty && c\.sign\) \|\| ''/.test(read(f)), f + ' ignores the stand-in sign');
    assert.ok(ht.includes("o.sign=(c&&!c.misty&&c.sign)||''"), 'the evolution moment ignores it too');
    for (const [lang, w] of [['en', 'No sign yet'], ['de', 'Noch kein Sternzeichen'], ['es', 'Aún sin signo']]) {
        const t = E.cardText(form(1, { current: true }), { owner: 'Nami', sign: '', lang, total: 6, level: 7 });
        assert.equal(t.type.text, w, lang);
        assert.ok(!/Pisces|Fische|Piscis/.test(JSON.stringify(t)), 'never Pisces on a card without a birthday (' + lang + ')');
    }
    assert.ok(E.frameOf(3, '').neutral, 'the calm pearl look');
    const c = read('companion.js');
    for (const w of ["'No sign yet', 'Noch kein Sternzeichen', 'Aún sin signo'", "'Add your birthday', 'Geburtstag eintragen', 'Añade tu cumpleaños'"]) assert.ok(c.includes(w), w);
    assert.ok(c.includes('<button type="button" class="cf-nosign" data-cf="bday">'), 'one tap');
    const ask = c.slice(c.indexOf('function askBday('), c.indexOf('function askBday(') + 700);
    assert.ok(/close\(/.test(ask) && /LowiR2[\s\S]*askBday\(\)/.test(ask), 'her page steps aside, then the birthday question');
    assert.ok(!/localStorage|setItem/.test(ask), 'nothing written here: the birthday flow stores it');
});

test('fresh storage at a high level opens Home with no evolution; a real crossing still plays once', () => {
    /* the real readPrefs, run with a fake phone: storage empty, XP at level 15 / 25 / 1 */
    const a = ht.indexOf('function migrateSkin('), b = ht.indexOf('function saveWardrobe(');
    const r0 = ht.indexOf('const cache=new Map()'), r1 = ht.indexOf('return p;}', ht.indexOf('function readPrefs(')) + 'return p;}'.length;
    const src = ht.slice(a, b) + '\n' + ht.slice(r0, r1);
    const K = require('../world-home-core.js');
    const run = (xp, stored) => {
        const mem = new Map(stored ? [['lowi.herb.tamagotchi.v2:u:Fixture', JSON.stringify(stored)]] : []);
        const ls = { getItem: k => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)) };
        const T = { BASE_EQUIPMENT: { pot: 'ceramic', hat: '', glow: '', effect: '' }, COSMETICS: [] };
        const Hk = { stage: x => ({ index: K.stage(x, true).index }) };
        const f = new Function('localStorage', 'T', 'K', 'state', 'scope', 'OLD_SKIN_KEYS', src + ';return readPrefs;');
        return f(ls, T, Hk, () => ({ xp, user: { name: 'Fixture' } }), () => 'u:Fixture', ['skin'])();
    };
    for (const [xp, lv] of [[35000, 15], [90000, 25], [0, 1]]) {
        const p = run(xp, null);
        assert.equal(p.lastSeenStage, lv - 1, 'fresh at level ' + lv + ': seen = now (past the old 0..9 clamp)');
        assert.equal(p.highestStage, lv - 1);
        assert.equal(p.evoFrom, undefined);
    }
    const kept = run(35000, { lastSeenStage: 13, highestStage: 13, skinV: 2, dressupRetired: 1, equipment: {} });
    assert.equal(kept.lastSeenStage, 13, 'a stored record is kept, so earning past level 14 plays the moment');
    const refresh = ht.slice(ht.indexOf('function refresh(force)'), ht.indexOf('function refresh(force)') + 700);
    assert.ok(refresh.includes('if(m.index>prior){p.lastSeenStage=m.index;p.evoFrom=Math.max(0,prior);savePrefs(p);evolve(m,p.evoFrom);}'), 'the crossing rule is unchanged');
    assert.ok(/function finishEvolution\(\)\{[\s\S]{0,400}ackStage\(evoShown\);clearPending\(evoShown\)/.test(ht), 'Continue marks it seen, so a reload does not replay it');
});

test('the evolution moment: old and new together for over a second, the new one at least 1.3x taller', () => {
    const css = read('herb-tamagotchi.css'), js = read('evo-card.js');
    assert.ok(/charge=\(fm\?2\.4\+0\.1\*t:/.test(ht), 'a form change charges for 2.4 s or more');
    /* fourth round: these pinned a filled "ghost" (the owner: "looks like a smudge, not like light"); now a glowing rim, pinned
       below in 'the build-up is light' */
    assert.ok(ht.includes('<div class="lh-evo-rim" aria-hidden="true" data-pic="g"></div>') && ht.includes('function evoRim('), 'her new outline stands behind the old form');
    assert.ok(/\.lh-evo-rim\{[^}]*animation:lh-evo-rim-in \.4s ease-out calc\(var\(--c,2\.5s\) - 1\.9s\) forwards/.test(css), 'it comes in 1.9 s before the flash');
    assert.ok(/@keyframes lh-evo-hold\{0%\{opacity:1;[^}]*\}94%\{opacity:1;/.test(css), 'the old form stays until the flash');
    assert.ok(/o = Object\.assign\(\{ home: true, grow: 1\.45 \}, o \|\| \{\}\)/.test(js), 'drawn at least 1.45x (1.3x seen while she swells)');
    const [ta, tb] = E.growTall(3.22, 3.62, 1.45); assert.ok(tb / ta >= 1.45 - 1e-9, 'even form 5 to form 6');
    assert.ok(/prefers-reduced-motion:reduce\)\{#lhEvolution \.lh-evo-rim,#lhEvolution \.lh-evo-motes\{display:none!important\}/.test(css), 'reduced motion: no rim, no rising light, the still pair instead');
    assert.ok(/#lhEvolution\.lh-evo-form \.lh-evo-flash\{[^}]*inset:0;[^}]*radial-gradient\(ellipse 50% 50% at 50% 50%/.test(css), 'the flash fades inside the stage, never a bright box');
});

test('Save: the picture is ready before Save works, the share sheet opens inside the tap, a desktop download is that PNG', () => {
    const js = read('evo-card.js');
    const show = js.slice(js.indexOf('    function show(i, dir) {'), js.indexOf('    function saveCard() {'));
    assert.ok(show.includes("save.disabled = true; save.setAttribute('aria-busy', 'true');") && show.includes('save.disabled = !r.blob;'), 'disabled until the PNG exists');
    const save = js.slice(js.indexOf('    function saveCard() {'), js.indexOf('    function close() {'));
    assert.ok(!/await|async/.test(save), 'no wait anywhere before the share sheet');
    assert.ok(save.indexOf('navigator.canShare({ files: [file] })') > 0 && save.indexOf('navigator.share({ files: [file]') > save.indexOf('canShare'));
    assert.ok(save.includes("new File([r.blob], name, { type: 'image/png' })") && save.includes('const name = fileName(f, d.owner)'), 'the same PNG, named by fileName()');
    assert.ok(save.includes('a.href = r.url; a.download = name;'), 'desktop: a download of that PNG');
    assert.ok(save.includes("e.name === 'AbortError'"), 'cancelling the sheet is not an error');
    assert.equal(E.fileName(form(2), 'Nami'), 'lowispike-nami-form-3-floramedusa.png');
    assert.equal(E.fileName(form(5), 'Zoë'), 'lowispike-zoe-form-6-aurora-medusa.png');
    assert.equal(E.fileName(form(3, { reached: false }), 'Nami'), 'lowispike-nami-form-4.png', 'a sealed card never names its form');
    assert.equal(E.fileName(form(0), ''), 'lowispike-misty-form-1-jellybud.png');
    assert.ok(!/localStorage|LowiR2|setItem/.test(js), 'the card stays read-only');
});

test('the shine follows a drag and the phone\'s tilt, never asks for motion permission, stands still under Reduce Motion', () => {
    const js = read('evo-card.js'), css = read('evo-card.css');
    assert.ok(js.includes('<span class="evc-shine" aria-hidden="true"></span>') && js.includes("'deviceorientation'"));
    assert.ok(!/requestPermission/.test(js), 'no motion permission prompt');
    const open = js.slice(js.indexOf("const still = W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches;"), js.lastIndexOf("W.addEventListener('deviceorientation', S.tilt);"));
    assert.ok(open.length > 200 && open.includes('if (!still) {') && open.indexOf('if (!still) {') < open.indexOf("addEventListener('pointerdown'"), 'no drag or tilt listeners under Reduce Motion');
    assert.ok(/--evc-sx/.test(css) && /--evc-sy/.test(css));
    const rm = css.slice(css.lastIndexOf('@media (prefers-reduced-motion: reduce)'));
    assert.ok(/\.evc-shine \{ transition: none; \}/.test(css) && !/\.evc-shine \{ display: none/.test(rm), 'the shine stays, standing still');
    const paint = js.slice(js.indexOf('    function paint('), js.indexOf('    function toBlob('));
    assert.ok(!/shine/i.test(paint), 'the shine is never drawn into the saved picture');
});

test('one shared header on her page and in her hub; her forms in one row, small to big', () => {
    const c = read('companion.js'), h = read('misty-hub.js'), css = read('companion.css');
    assert.ok(/header, headerFill/.test(c) && /function header\(o\)/.test(c) && /function headerFill\(root\)/.test(c), 'exported once from companion.js');
    assert.ok(c.includes("headHTML(pd, { where: 'page' })") && /return headHTML\(pd, Object\.assign\(\{ where: 'hub' \}/.test(c), 'the one function builds both');
    assert.ok(h.includes("LC.header({ where: 'hub', nameHTML: '<div class=\"mh-name\"><h2 class=\"ld-display\">' + esc(n) + '</h2></div>' })"), 'the hub asks for it, her name inside');
    assert.ok(/R2\.sheet\(html\(sayOverride\), \{ cls: 'wh-ms-ov mh-ov one-sheet' \}\);\s*headFill\(\);/.test(h), 'her card drawn into the hub header');
    assert.ok(/function legacyHead\(s, n\)/.test(h) && h.includes('esc(nextLine(s))'), 'the old header only without companion.js');
    for (const w of ["'New form at level ' + nx.lv", "'Neue Form bei Level ' + nx.lv", "'Nueva forma en el nivel ' + nx.lv", "' XP to level ' + (lvNow + 1)", /* 27 Dec 2026: the line no longer names water ("what you log: meals, water, ..." became "what you do: meals you photograph, ...") */ "'She grows with what you do", "'Sie wächst mit dem, was du tust", "'Crece con lo que haces"]) assert.ok(c.includes(w), w);
    assert.ok(/\.cf-hd \.cf-bar > i \{[^}]*linear-gradient\(90deg, var\(--cs-a/.test(css), 'the bar in her sign colour, in both places');
    assert.ok(c.includes('class="cf-cardhero" data-cf="card"') && /function hubCard\(i, btn\)/.test(c), 'a tap on the card opens it, from the page and the hub');
    const line = c.slice(c.indexOf('function lineHTML('), c.indexOf('function sheetHTML('));
    for (const w of ["L('Now', 'Jetzt', 'Ahora')", "L('Level ', 'Level ', 'Nivel ')", 'cf-evo-ar']) assert.ok(line.includes(w), w);
    const sheet = c.slice(c.indexOf('function sheetHTML('), c.indexOf('function sheetHTML(') + 6000);
    assert.ok(sheet.includes('lineHTML(pd)') && !/cf-path"|class="cf-step/.test(sheet), 'the row replaces the vertical list, never both');
    assert.ok(sheet.indexOf('lineHTML(pd)') < sheet.indexOf('cf-pick') && sheet.indexOf('cf-pick') < sheet.indexOf('data-cf="share"'), 'the style picker and sharing stay below');
    /* a locked form: fourth round (the owner: "The locked forms look like dust balls with a ghost face in them"); this pinned a soft
       outline round a dimmed fill (rim()). Now a crisp secret: in or out, dark inside, a sharp 2 px outline in her colour (CSS) */
    /* 16 Dec 2026 (the owner: "we're revealing a little bit too much when it comes to the shape ... a bit more mysterious. Blurring
       it"): this pinned the crisp secret (in or out, black, tinted 15%, no blur). Now a soft glow made once from her shape */
    const sec = c.slice(c.indexOf('function secret(src, lit, f)'), c.indexOf('function fillLine('));
    assert.ok(/E\.mist\(src, Math\.round\(src\.width \/ 2\), Math\.round\(src\.height \/ 2\), lit, \{ seed: 31 \+ f \* 17, sparks: 5 \}\)/.test(sec), 'her glow: evo-card.js mist, in her colour');
    assert.ok(c.includes('formPic(f, c.sign, c.look, !on)') && c.includes("else { cv = secret(src, lit, f);"), 'only locked forms, drawn without her soft lights');
    assert.ok(!/\.cf-evo-sil \{[^}]*(blur|drop-shadow)\(/.test(css), 'the blur is in the picture, never a CSS filter on it');
    assert.ok(/\.cf-evo-pic \{[^}]*height: calc\(var\(--hmax\) \* var\(--k, 1\)\); max-height: 100%;/.test(css) && /\.cf-evo \.cf-cardbtn \{[^}]*min-height: 30px/.test(css), 'her picture keeps its true share while the button keeps a 30px tap target');
    /* heights in the ratio of the body ladder */
    const H = [1.18, 2, 2.52, 2.73, 3.22, 3.62], r = H.map(v => v / H[5]);
    assert.ok(r[0] < 0.35 && r[5] === 1, 'form 1 about a third of form 6');
});

/* ---------- fourth round, 15 Dec 2026 (E-man: "I flip through my cards and, damn, it's the exact thing I complained about. Card 1, the
   little Jellybud, has the BIGGEST face of all six ... You measured her whole body box, but nobody looks at tentacle tips, you know,
   you look at her head and her face ... So my evolution card is weaker than my baby card.") ---------- */
const vm = require('node:vm');
let T3 = null, PAGE = null;
async function three() { if (!T3) T3 = await import(path.join(root, 'vendor/three-0.160.1.module.min.js')); return T3; }
function jelly() { if (!PAGE) { PAGE = { window: {} }; vm.createContext(PAGE); vm.runInContext(read('cell-jelly-3d.js'), PAGE); } return PAGE.window.LowiCellJelly; }
const POSE = { t: 1.3, pulse: 0.35, speed: 0, vel: [0, 0, 0], sleep: 0 };   /* the pose her card is drawn in (evo-card.js POSE) */
/* her six cards for one look, measured on her real 3D body the way the card measures her (partsOf), sized by ladder() */
async function sixCards(sign, look) {
    const T = await three(), Jc = jelly();
    const ms = [0, 1, 2, 3, 4, 5].map(f => { const j = Jc.make(T, { form: f, sign, look, renderOrder: 1 }); j.update(0.016, POSE); const p = E.partsOf(T, j.group); try { j.dispose(); } catch (e) { } return p; });
    const sc = E.ladder(ms, E.ART);
    return ms.map((m, i) => ({ m, s: sc[i], head: m.hw * sc[i] * E.SC, eye: m.es * sc[i] * E.SC, fr: E.frameAt(m.box, E.ART, sc[i]) }));
}
const LOOKS = [['leo', '17kw.s.v.n.m.0'], ['taurus', '0.e.v.b.w.1'], ['pisces', ''], ['scorpio', '0.e.v.b.w.1'], ['', '17kw.s.v.n.m.0'], ['', '']];

test('fourth round: every flip makes her head and her face bigger (head width and eye span +8% or more each card, form 6 at least 1.5x form 1)', async t => {
    assert.ok(js4.includes('const ms = f.reached ? measures(d.sign, d.look) : null, sc = ms ? ladder(ms, lay.art) : null;'), 'the card is sized by this ladder');
    for (const [sign, look] of LOOKS) {
        const c = await sixCards(sign, look), tag = (sign || 'no sign') + ' ' + (look || 'classic');
        for (const k of c) assert.ok(k.m.head && k.m.eyes, tag + ': her head and her eyes are found on every form');
        for (let i = 1; i < 6; i++) {
            assert.ok(c[i].head >= c[i - 1].head * 1.08, tag + ' form ' + (i + 1) + ': head ' + c[i].head.toFixed(0) + ' vs ' + c[i - 1].head.toFixed(0));
            assert.ok(c[i].eye >= c[i - 1].eye * 1.08, tag + ' form ' + (i + 1) + ': eye span ' + c[i].eye.toFixed(0) + ' vs ' + c[i - 1].eye.toFixed(0));
        }
        assert.ok(c[5].head >= 1.5 * c[0].head && c[5].eye >= 1.5 * c[0].eye, tag + ': form 6 at least 1.5x form 1');
        /* about 28% of the card's width at form 1 rising to about 45% at form 6 (never more than the target: early cards keep room for her world) */
        const share = c.map(k => k.head / (E.CW * E.SC));
        assert.ok(share[0] >= 0.22 && share[0] <= 0.285, tag + ': form 1 head ' + share[0].toFixed(3));
        assert.ok(share[5] >= 0.4 && share[5] <= 0.455, tag + ': form 6 head ' + share[5].toFixed(3));
        /* whole, crown to tentacle tips, inside the art window: nothing cut, the words under it */
        for (let i = 0; i < 6; i++) {
            const r = E.onCard(c[i].m.box, c[i].fr, E.ART);
            assert.ok(r.x >= E.ART.x - 0.5 && r.y >= E.ART.y - 0.5 && r.x + r.w <= E.ART.x + E.ART.w + 0.5 && r.y + r.h <= E.ART.y + E.ART.h + 0.5, tag + ' form ' + (i + 1) + ' is whole');
        }
        t.diagnostic(tag + ': head ' + c.map(k => k.head.toFixed(0)).join('/') + ' px, eyes ' + c.map(k => k.eye.toFixed(0)).join('/') + ' px, head share ' + share.map(v => v.toFixed(3)).join('/'));
    }
});

test('fourth round: the ladder keeps every flip growing even where a wide form has to be drawn smaller to stay whole', () => {
    /* made-up bodies: form 5 so wide it is capped; the cards before it shrink so every step still grows by GROW */
    const ms = [0, 1, 2, 3, 4, 5].map(i => ({ box: { min: [-0.5, -1], max: [0.5, 1] }, hw: 0.4 + 0.05 * i, es: 0.2 + 0.02 * i }));
    ms[4] = { box: { min: [-3, -1], max: [3, 1] }, hw: 0.6, es: 0.28 };
    const s = E.ladder(ms, E.ART), head = ms.map((m, i) => m.hw * s[i]), eye = ms.map((m, i) => m.es * s[i]);
    for (let i = 1; i < 6; i++) assert.ok(head[i] >= head[i - 1] * E.GROW - 1e-6 && eye[i] >= eye[i - 1] * E.GROW - 1e-6, 'step ' + i);
    for (let i = 0; i < 6; i++) assert.ok(s[i] <= E.capOf(ms[i], E.ART) + 1e-9, 'form ' + (i + 1) + ' stays whole');
    assert.deepEqual(E.HEADK, [0.28, 0.31, 0.34, 0.37, 0.41, 0.45], 'the head targets the owner gave');
    assert.equal(E.EYE_INK, 0x1b1840, 'her eyes: the dark spheres of cell-jelly-3d.js');
    assert.ok(read('cell-jelly-3d.js').includes('0x1b1840'), 'the same eye colour as her body');
});

test('fourth round: her card world levels up with her (water, light rays, petals, starlight trail, sunburst, aurora)', () => {
    assert.deepEqual(E.layersOf(0), ['water']);
    assert.deepEqual(E.layersOf(1), ['water', 'rays']);
    assert.deepEqual(E.layersOf(2), ['water', 'rays', 'petals']);
    assert.deepEqual(E.layersOf(3), ['water', 'rays', 'petals', 'trail']);
    assert.deepEqual(E.layersOf(4), ['water', 'rays', 'petals', 'trail', 'sunburst']);
    assert.deepEqual(E.layersOf(5), ['water', 'rays', 'petals', 'trail', 'sunburst', 'aurora']);
    for (let i = 0; i < 6; i++) assert.deepEqual(E.layoutOf(i).world, E.layersOf(i), 'the layout carries its world');
    for (let i = 1; i < 6; i++) assert.ok(E.BUBBLES[i] > E.BUBBLES[i - 1] && E.SPARKS[i] > E.SPARKS[i - 1], 'more bubbles and sparkles every form');
    const w = js4.slice(js4.indexOf('    function world(x, fr, sign, o) {'), js4.indexOf('    function glass(x, fr, Y, H, down) {'));
    for (const k of ["if (has('rays')) rays(", "if (has('aurora')) aurora(y, fr, seed);", "if (has('trail')) trail(y, fr, sh, seed, f);", "if (has('sunburst')) burst(y, sh, hd);", "if (has('petals'))"]) assert.ok(w.includes(k), k);
    /* everything her form adds goes on the one layer that is cut out round her: never drawn on her */
    const cutAt = w.indexOf("y.globalCompositeOperation = 'destination-out'");
    for (const k of ['aurora(y', 'trail(y', 'burst(y', 'petal(y']) assert.ok(w.indexOf(k) > 0 && w.indexOf(k) < cutAt, k + ' before the cut-out');
    /* darker and richer: black under her colour, a deep shade at the bottom of the art window rising to a mid tone behind her */
    assert.ok(w.includes("x.fillStyle = '#000'; x.fillRect(X0, Y0, WW, HH);") && w.includes('g.addColorStop(kc, rc)') && w.includes('g.addColorStop(1, clear(rc))'));
    for (const c of ['#ffc24d', '#7fd6a3', '#7fe0e0', '#c86bff']) assert.ok(Math.abs(E.hueOf(E.richOf(c)) - E.hueOf(c)) < 2, c + ': a rich shade of her own colour');
    /* the aurora: her colour and a second, clearly different colour (a gold Leo gets a blue ribbon, not gold on gold) */
    const hue = h => E.hueOf(h), far = (a, b) => { const d = Math.abs(hue(a) - hue(b)); return Math.min(d, 360 - d); };
    for (const sign of Object.keys(B.SIGNS)) { const f = E.frameOf(5, sign), c2 = E.secondOf(f.a, f.b); assert.ok(far(f.a, c2) >= 45, sign + ': two colours in her aurora'); }
    assert.ok(w.includes('aurora(y, fr, seed)') && js4.includes("const c2 = fr.neutral ? mix(fr.b, '#ffffff', 0.1) : secondOf(fr.a, fr.b);"), 'no sign: pearl and silver');
});

test('fourth round: the details line passes the grandma test and is the same on all six cards in EN/DE/ES', () => {
    const looks = ['17kw.s.v.n.m.0', '0.e.v.b.w.1', '', 'a1.b.c.d.e.2'];
    for (const look of looks) for (const lang of ['en', 'de', 'es']) {
        const d = E.details(look, 'pisces', lang);
        assert.ok(/ (around her|um sie|a su alrededor)/.test(d), look + ' ' + lang + ': her things say where they are: ' + d);
        assert.ok(!/arm|Arm|brazo/.test(d), 'no arm words (they would argue with one of her six pictures): ' + d);
        assert.ok(!/long|short|lang|kurz|larg|cort/.test(d), 'no lengths: ' + d);
        const six = [0, 1, 2, 3, 4, 5].map(k => E.cardText(form(k), { owner: 'Nami', sign: 'pisces', look, lang, total: 6, level: 25, xp: 87500, days: 3 }).details);
        assert.equal(new Set(six).size, 1, 'one line on all six cards');
    }
    assert.ok(js4.includes("const AROUND = [' around her', ' um sie', ' a su alrededor'];"));
});

/* 16 Dec 2026 (the owner: "we're revealing a little bit too much when it comes to the shape ... a bit more mysterious. Blurring it, so
   they see a little bit but not too much"): this test pinned the fourth round's crisp secret (E.SIL, a dark fill, a sharp 6 px / 2 px
   outline). A sealed form is now a soft blurred glow in her colour; the full pins are in tests/mystery-forms-20261216.test.cjs. */
test('fourth round, changed 16 Dec 2026: a sealed form is a soft glow in her colour made from her shape, no face', () => {
    assert.equal(E.SIL, undefined, 'the crisp outline is gone');
    assert.equal(E.MIST.cut, 40, 'her shape: every pixel in or out');
    const sec = js4.slice(js4.indexOf('    function maskOf('), js4.indexOf('    function maskOf(') + 3000);
    assert.ok(sec.includes("const on = d[i + 3] > MIST.cut; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = on ? 255 : 0;"), 'only her shape is used: no face can show');
    assert.ok(!js4.includes("k2.fillStyle = '#000'"), 'no dark fill with a sharp outline any more');
    assert.ok(js4.includes('sil: true') && /if \(o\.sil\)/.test(js4), 'drawn without her soft lights or her face glow');
    const css = read('companion.css');
    assert.ok(/\.cf-evo-cv\.cf-evo-sil \{ opacity: 1; flex: none; pointer-events: none; transform: scale\(var\(--ms, 1\.6\)\)/.test(css) && !/\.cf-evo-sil \{[^}]*drop-shadow/.test(css), 'the row: the glow picture, no sharp outline');
    const c = read('companion.js'), row = c.slice(c.indexOf('function lineHTML('), c.indexOf('function sheetHTML('));
    assert.ok(row.includes("L('Level ', 'Level ', 'Nivel ') + s.lv") && E.cardText(form(3, { reached: false }), { owner: 'Nami', sign: 'leo', lang: 'en', total: 6, level: 6, xp: 2000, days: 3 }).title === '???', "'Level N' in the row, '???' on the card");
});

test('fourth round: the holo shine is a rainbow band you can see, never over her face, standing still under Reduce Motion, never saved', () => {
    const css = read('evo-card.css');
    const shine = css.slice(css.indexOf('.evc-shine {'), css.indexOf('}', css.indexOf('.evc-shine {')) + 1);
    const alphas = [...shine.matchAll(/hsla?\([^)]*?\/\s*([0-9.]+)\)|rgba\([^)]*,\s*([0-9.]+)\)/g)].map(m => +(m[1] || m[2])).filter(a => a > 0);
    assert.ok(alphas.length >= 4 && Math.max(...alphas) >= 0.25 && Math.max(...alphas) <= 0.35, 'the band at about 25-35%: ' + alphas.join(','));
    assert.ok(/linear-gradient\(115deg/.test(shine) && /var\(--evc-sx/.test(shine), 'a band that moves with the drag or the tilt');
    assert.ok(css.includes('mask-image: radial-gradient(ellipse var(--evc-fw, 1px) var(--evc-fh, 1px) at var(--evc-fx, 50%) var(--evc-fy, 40%), transparent 72%, #000 100%);'), 'a hole round her head: never over her face');
    assert.ok(js4.includes("card.style.setProperty('--evc-fx'"), 'the hole follows her head on each card');
    const paint = js4.slice(js4.indexOf('    function paint('), js4.indexOf('    function toBlob('));
    assert.ok(!/shine/i.test(paint), 'never in the saved PNG');
});

test('fourth round: Save says "Saved ✓" on the button for 2 s, then Save again; no toast', () => {
    assert.ok(js4.includes("SAVED_T = ['Saved ✓', 'Gespeichert ✓', 'Guardada ✓']"));
    const sv = js4.slice(js4.indexOf('    function saved() {'), js4.indexOf('    function saved() {') + 600);
    assert.ok(sv.includes("b.textContent = L(SAVED_T[0], SAVED_T[1], SAVED_T[2])") && /\}, 2000\);/.test(sv) && sv.includes('b.textContent = L(SAVE_T[0], SAVE_T[1], SAVE_T[2])'), 'Saved ✓ for 2 s, then back');
    assert.ok(!js4.includes('evc-msg') && !read('evo-card.css').includes('.evc-msg'), 'no toast element');
    const save = js4.slice(js4.indexOf('    function saveCard() {'), js4.indexOf('    function close() {'));
    assert.ok((save.match(/saved\(\)/g) || []).length >= 2, 'after the share sheet and after a desktop download');
});

test('fourth round: "and she keeps every form" on her page and in her hub (one shared header)', () => {
    const c = read('companion.js');
    for (const w of ['and she keeps every form.', 'und sie behält jede Form.', 'y conserva cada forma.']) assert.ok(c.includes(w), w);
    for (const w of ['never goes back', 'geht nie zurück', 'nunca retrocede']) assert.ok(!c.includes(w), 'gone: ' + w);
    assert.ok(read('misty-hub.js').includes('LC.header({ where: \'hub\''), 'the hub shows the same header');
});

test('fourth round: the build-up is light: a glowing rim that pulses three times, light rising from below, no jump at the flash', () => {
    const css = read('herb-tamagotchi.css');
    const rim = ht.slice(ht.indexOf('function evoRim('), ht.indexOf('function evoMotes('));
    assert.ok(rim.includes('R=5*k') && rim.includes("ring(R,col)") && rim.includes("ring(R*.42,'#fff')"), 'a 5 px line in her colour with a white-hot core');
    assert.ok(rim.includes("x.globalCompositeOperation='destination-out';x.drawImage(m,0,0);") && rim.includes('x.globalAlpha=.08'), 'almost clear inside');
    assert.ok(/lh-evo-rim-pulse \.5s ease-in-out calc\(var\(--c,2\.5s\) - 1\.5s\) 3/.test(css), 'three pulses, ending at the flash');
    assert.ok(/lh-evo-rim-out \.3s ease-out var\(--c,2\.5s\) forwards/.test(css), 'gone in the flash');
    /* old and new together for at least a second: the rim comes in 1.9 s before the flash; every form change charges 2.5 s or more */
    assert.ok(/charge=\(fm\?2\.4\+0\.1\*t:/.test(ht));
    /* the light: specks in her colour rising from the bottom, behind the words, gone under Reduce Motion */
    assert.ok(ht.includes("'<div class=\"lh-evo-veil\" aria-hidden=\"true\"></div>'+(rm?'':evoMotes())+'<div class=\"lh-evo-full\">"), 'never in Reduce Motion');
    assert.ok(/#lhEvolution \.lh-evo-motes i\{[^}]*bottom:-14px;[^}]*var\(--ev-a,#e9edf5\)[^}]*animation:lh-evo-rise/.test(css) && /@keyframes lh-evo-rise\{[^}]*\}[^@]*translateY\(-82vh\)/.test(css), 'rising from the bottom in her colour');
    /* no jump: no stage shake, the old form never moves, the new one appears in the rim's place without growing from small */
    assert.ok(/#lhEvolution \.lh-evo-stage\{position:relative;width:100%;height:100%;min-height:0;overflow:hidden\}/.test(css), 'no shake');
    const hold = css.match(/@keyframes lh-evo-hold\{[^\n]*/)[0], reveal = css.match(/@keyframes lh-evo-reveal\{[^\n]*/)[0];
    assert.ok(!/transform|translate|scale/.test(hold) && !/transform|translate|scale/.test(reveal), 'opacity and light only');
    assert.ok(/#lhEvolution\.lh-evo-form \.lh-evo-after\{z-index:2;animation-name:lh-evo-reveal;/.test(css) && !/lh-evo-grow/.test(css), 'never the old scale(.62) jump');
    assert.ok(/#lhEvolution\.lh-evo-form \.lh-evo-before\{animation-name:lh-evo-hold\}/.test(css));
    /* the rim and the new form are the same picture at the same place (one camera frame) */
    assert.ok(ht.includes('evoRim(ev.querySelector(\'[data-pic="g"]\'),pics.b,lk,dpr);') && /\.lh-evo-rim \.lh-evo-cv\{display:block;width:100%;height:100%;object-fit:contain;/.test(css));
});

test('fourth round: Reduce Motion: her card stills in one row, small Before, an arrow, big Now, above her name, nothing over her', () => {
    const css = read('herb-tamagotchi.css');
    const st = ht.slice(ht.indexOf('function evoStills('), ht.indexOf('function evoRow('));
    assert.ok(st.includes('P.snapBig&&P.snapBig(k)') && st.includes('P.snap&&P.snap(k)') && st.includes('P.own(id,{level:P.FORM_LV[f],sign:o.sign})'), 'the same LowiPortrait stills as her card, a painting only until her still is drawn');
    assert.ok(st.includes('Math.min(.74,') && 0.74 <= 1 / 1.3, 'Now at least 1.3x Before');
    assert.ok(ht.includes('if(rm){const st=evoStills(fa,fb,lk);if(st){evoPut(A,st.a);evoPut(B,st.b);evoRow(ev,w,h,st.ra);return;}}'), 'Reduce Motion never uses the painted Home art when her stills exist');
    assert.ok(/#lhEvolution \.lh-evo-pair\{position:relative;display:flex;align-items:flex-end;justify-content:center;/.test(css), 'one row');
    assert.ok(/#lhEvolution \.lh-evo-was,#lhEvolution \.lh-evo-now\{position:static;[^}]*flex-direction:column-reverse;/.test(css), 'each word under its picture, never on her');
    assert.ok(/#lhEvolution \.lh-evo-now>svg,#lhEvolution \.lh-evo-now>img\{display:block;height:var\(--nh,200px\)/.test(css) && /#lhEvolution \.lh-evo-was>svg,#lhEvolution \.lh-evo-was>img\{display:block;height:var\(--bh,90px\)/.test(css));
    /* the sizes: run evoRow for an iPhone SE stage and a 390 x 844 stage: both fit, Now 1.35x Before */
    const row = new Function(ht.match(/function evoRow\([^\n]*/)[0] + ';return evoRow;')();
    for (const [w, h] of [[284, 190], [354, 380]]) {
        const v = {}, ev = { style: { setProperty: (k, x) => { v[k] = parseFloat(x); } } }; row(ev, w, h, 0.74);
        assert.ok(v['--nh'] + 22 <= h && 0.8 * (v['--nh'] + v['--bh']) + 24 + 16 <= w, w + 'x' + h + ': the row fits');
        assert.ok(v['--nh'] / v['--bh'] >= 1.3, 'Now clearly bigger');
    }
});
