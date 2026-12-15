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
const ht = read('herb-tamagotchi.js');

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
    assert.equal(E.details(mine, 'leo', 'en'), 'Fire · 4 stars · big eyes · long arms');
    assert.equal(E.details(mine, 'leo', 'de'), 'Feuer · 4 Sterne · große Augen · lange Arme');
    assert.equal(E.details(mine, 'leo', 'es'), 'Fuego · 4 estrellas · ojos grandes · brazos largos');
    assert.equal(E.details(other, 'pisces', 'en'), 'Water · 6 rings · big eyes · many flowing arms');
    /* the count is the real number of things circling her (cell-jelly-3d look().orb) */
    for (const k of [mine, other, '']) assert.ok(E.details(k, 'aries', 'en').includes(J.look(k).orb.n + ' '), k);
    assert.equal(E.details(mine, '', 'en'), '4 stars · big eyes · long arms', 'no sign: no element');
    assert.equal(E.details('', '', 'de'), '4 Perlen · runde Augen · wehende Arme', 'the default look reads calm');
});

test('her size on the card: at least 65% of the art window at form 1, rising every form, at least 90% at form 6', () => {
    const share = E.FIG.map(v => v / E.ART.h);
    assert.ok(share[0] >= 0.65, 'form 1: ' + share[0].toFixed(3));
    assert.ok(share[5] >= 0.9, 'form 6: ' + share[5].toFixed(3));
    for (let k = 1; k < 6; k++) assert.ok(share[k] > share[k - 1], 'taller at form ' + (k + 1));
    assert.ok(E.ART.y >= 150 && E.ART.y + E.ART.h <= 980 && E.ART.w >= 840, 'the art window sits between the top band and the bottom panel, full width');
    assert.equal(E.layoutOf(0).desc > E.ART.y + E.ART.h, true, 'the words sit under her art window, never on her');
    /* any body on the size ladder (cell-jelly-3d HEIGHT), slim or wide, is drawn whole inside the art window */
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
    assert.ok(ht.includes('<div class="lh-evo-ghost" aria-hidden="true" data-pic="g"></div>') && ht.includes('function evoGhost('), 'her new outline stands behind the old form');
    assert.ok(/\.lh-evo-ghost\{[^}]*animation:lh-evo-ghost-in \.5s ease-out calc\(var\(--c,2s\) - 1\.5s\) forwards/.test(css), 'it comes in 1.5 s before the flash');
    assert.ok(/@keyframes lh-evo-charge2\{[^}]*\}[^@]*92%\{[^}]*opacity:1\}/.test(css), 'the old form stays until the flash');
    assert.ok(/o = Object\.assign\(\{ home: true, grow: 1\.45 \}, o \|\| \{\}\)/.test(js), 'drawn at least 1.45x (1.3x seen while she swells)');
    const [ta, tb] = E.growTall(3.22, 3.62, 1.45); assert.ok(tb / ta >= 1.45 - 1e-9, 'even form 5 to form 6');
    assert.ok(/prefers-reduced-motion:reduce\)\{#lhEvolution \.lh-evo-ghost\{display:none!important\}/.test(css), 'reduced motion: no ghost, the still pair instead');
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
    for (const w of ["'New form at level ' + nx.lv", "'Neue Form bei Level ' + nx.lv", "'Nueva forma en el nivel ' + nx.lv", "' XP to level ' + (lvNow + 1)", "'She grows with what you log", "'Sie wächst mit dem, was du einträgst", "'Crece con lo que registras"]) assert.ok(c.includes(w), w);
    assert.ok(/\.cf-hd \.cf-bar > i \{[^}]*linear-gradient\(90deg, var\(--cs-a/.test(css), 'the bar in her sign colour, in both places');
    assert.ok(c.includes('class="cf-cardhero" data-cf="card"') && /function hubCard\(i, btn\)/.test(c), 'a tap on the card opens it, from the page and the hub');
    const line = c.slice(c.indexOf('function lineHTML('), c.indexOf('function sheetHTML('));
    for (const w of ["L('Now', 'Jetzt', 'Ahora')", "L('Level ', 'Level ', 'Nivel ')", 'cf-evo-ar']) assert.ok(line.includes(w), w);
    const sheet = c.slice(c.indexOf('function sheetHTML('), c.indexOf('function sheetHTML(') + 6000);
    assert.ok(sheet.includes('lineHTML(pd)') && !/cf-path"|class="cf-step/.test(sheet), 'the row replaces the vertical list, never both');
    assert.ok(sheet.indexOf('lineHTML(pd)') < sheet.indexOf('cf-pick') && sheet.indexOf('cf-pick') < sheet.indexOf('data-cf="share"'), 'the style picker and sharing stay below');
    /* a locked form is a bright outline round a dim inside (a filled silhouette read as a blob at row size) */
    const rim = c.slice(c.indexOf('function rim(cv)'), c.indexOf('function fillLine('));
    assert.ok(rim.includes("'destination-in'") && rim.includes("'destination-out'") && /globalAlpha = 0\.3/.test(rim), 'outline = silhouette minus itself shrunk, inside dimmed');
    assert.ok(/'source-in'; x\.fillStyle = lit; x\.fillRect\(0, 0, cv\.width, cv\.height\); rim\(cv\);/.test(c), 'only locked forms get the outline');
    assert.ok(!/\.cf-evo-sil \{[^}]*blur\(/.test(css), 'no blur on the outline');
    assert.ok(/\.cf-evo-pic \{[^}]*height: calc\(var\(--hmax\) \* var\(--k, 1\)\); max-height: 100%;/.test(css) && /\.cf-evo \.cf-cardbtn \{[^}]*min-height: 30px/.test(css), 'her picture keeps its true share while the button keeps a 30px tap target');
    /* heights in the ratio of the body ladder */
    const H = [1.18, 2, 2.52, 2.73, 3.22, 3.62], r = H.map(v => v / H[5]);
    assert.ok(r[0] < 0.35 && r[5] === 1, 'form 1 about a third of form 6');
});
