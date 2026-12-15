'use strict';
/* 15 Dec 2026 (the owner: "why is it not aligned with my star sign color? ... I can't even check where the information about my
   companion is ... it looked like a Pokemon card, which you could even save ... my evolution looks smaller and also weaker").
   Her card is back: a level ring on Home (her-level.js), her page led by her current card (companion.js), a trading card in her
   sign's colours with a foil that rises with the form (evo-card.js), and a form change that ends on her new card (herb-tamagotchi.js). */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const E = require('../evo-card.js');
const HL = require('../her-level.js');
const B = require('../companion-birth-core.js');
const K = require('../world-home-core.js');

const form = (k, extra) => Object.assign({ i: k, n: k + 1, lv: [1, 5, 10, 15, 20, 25][k], to: [4, 9, 14, 19, 24, 25][k], name: ['Jellybud', 'Bloomedusa', 'Floramedusa', 'Celestial Bloom', 'Radiant Celestial Bloom', 'Aurora Medusa'][k], trait: 'A new glow', xp: K.STAGES[[1, 5, 10, 15, 20, 25][k] - 1].xp, left: 0, reached: true, current: false }, extra || {});

test('the card names her sign and element in three languages, never the old herb phases', () => {
    for (const lang of ['en', 'de', 'es']) for (const sign of Object.keys(B.SIGNS)) for (let k = 0; k < 6; k++) {
        const t = E.cardText(form(k), { owner: 'Nami', sign, lang, total: 6, level: 7, xp: 5120, days: 3 });
        const all = JSON.stringify(t);
        assert.ok(!/Swimmer|Schwimmer|Nadador/i.test(all), 'no swimmer phase on ' + sign + ' ' + lang + ' ' + k);
        assert.equal(t.sign.line, B.signLabel(sign, lang) + ' · ' + E.ELEMENT[B.SIGNS[sign][0]][['en', 'de', 'es'].indexOf(lang)], sign + ' ' + lang);
        assert.ok(t.sign.colour && t.sign.glyph === B.SIGNS[sign][2], 'gem: glyph and colour name');
    }
    assert.equal(E.cardText(form(1), { sign: 'pisces', lang: 'en', total: 6 }).sign.line, 'Pisces · Water');
    assert.equal(E.cardText(form(1), { sign: 'leo', lang: 'de', total: 6 }).sign.line, 'Löwe · Feuer');
    assert.equal(E.cardText(form(1), { sign: 'capricorn', lang: 'es', total: 6 }).sign.line, 'Capricornio · Tierra');
});

test('frame colours come from SIGNS for her sign, and a neutral pearl when no sign is known', () => {
    for (const sign of Object.keys(B.SIGNS)) {
        const f = E.frameOf(0, sign);
        assert.equal(f.a, B.SIGNS[sign][3].toLowerCase(), sign + ' main');
        assert.equal(f.b, B.SIGNS[sign][4].toLowerCase(), sign + ' accent');
        assert.equal(f.neutral, false);
    }
    for (const none of ['', undefined, 'dragon']) { const f = E.frameOf(0, none); assert.ok(f.neutral && f.a === E.NEUTRAL.a && f.b === E.NEUTRAL.b, String(none)); }
    assert.notEqual(E.frameOf(0, 'pisces').a, E.frameOf(0, 'leo').a, 'two signs, two colours: never everyone pink');
});

test('the foil rises with the form: sign foil, then silver holo, then gold at forms 5 and 6', () => {
    const rank = { sign: 0, holo: 1, gold: 2 };
    const tiers = [0, 1, 2, 3, 4, 5].map(E.foilOf);
    assert.deepEqual(tiers, ['sign', 'sign', 'holo', 'holo', 'gold', 'gold']);
    for (let k = 1; k < 6; k++) assert.ok(rank[tiers[k]] >= rank[tiers[k - 1]], 'never drops at form ' + (k + 1));
    assert.equal(E.frameOf(4, 'aries').tier, 'gold'); assert.equal(E.frameOf(5, '').tier, 'gold');
    assert.equal(E.frameOf(2, 'aries').tier, 'holo');
});

test('the saved picture is named after her and the form', () => {
    assert.equal(E.fileName(form(1), 'Nami'), 'lowispike-nami-form-2-bloomedusa.png');
    assert.equal(E.fileName(form(5), 'Zoë Star'), 'lowispike-zoe-star-form-6-aurora-medusa.png');
    assert.equal(E.fileName(form(2, { reached: false }), ''), 'lowispike-misty-form-3.png', 'a sealed form never names itself');
});

test('the Home ring: level number, progress to the next level (full at 25) and a spoken label in three languages', () => {
    assert.equal(HL.label('Nami', 5, 'en'), 'Nami, level 5. Open her card');
    assert.equal(HL.label('Nami', 5, 'de'), 'Nami, Level 5. Ihre Karte öffnen');
    assert.equal(HL.label('Nami', 5, 'es'), 'Nami, nivel 5. Abrir su carta');
    assert.equal(HL.label('', 2, 'fr'), 'Misty, level 2. Open her card', 'unknown language: English; no name: Misty');
    const a = HL.lvOf(0, K); assert.deepEqual([a.level, a.pct, a.top], [1, 0, false]);
    const b = HL.lvOf(1600, K); assert.equal(b.level, 5); assert.ok(Math.abs(b.pct - 100 / 1500) < 1e-9, 'a fifteenth of the way from 1,500 to 3,000');
    const c = HL.lvOf(87500, K); assert.deepEqual([c.level, c.pct, c.top], [25, 1, true]);
    assert.deepEqual([HL.lvOf(1e9, K).level, HL.lvOf(1e9, K).pct], [25, 1]);
    assert.equal(HL.dashOf(1), 0, 'full ring at the top level'); assert.equal(HL.dashOf(0), +HL.CIRC.toFixed(2));
    assert.equal(HL.lvOf(-5, K).level, 1); assert.equal(HL.lvOf(NaN, K).level, 1);
});

test('the ring is in her sign colour, gold at the top level, neutral without a sign', () => {
    assert.equal(HL.colourOf('pisces', 7, B, 25), B.SIGNS.pisces[3]);
    assert.equal(HL.colourOf('leo', 15, B, 25), B.SIGNS.leo[3]);
    assert.equal(HL.colourOf('leo', 25, B, 25), HL.GOLD);
    assert.equal(HL.colourOf('', 3, B, 25), HL.NEUTRAL);
});

test('the ring shows only on Home with her world up and nothing on top; it opens her page and earns nothing', () => {
    const js = read('her-level.js');
    for (const c of ['lr-on', 'lr-wait', 'rd-wardon', 'rd-typing', 'rd-com', 'rd-studon', 'rd-camon', 'rd-chat', 'evc-open', 'herb-evolving']) assert.ok(js.includes("'" + c + "'"), 'hidden while ' + c);
    for (const s of ['.r2-ov:not(.off)', '.cf-ov', '.evc-ov', '#lhEvolution', '#jtForm', '#ltTour:not(.lt-held)']) assert.ok(js.includes(s), 'hidden under ' + s);
    assert.ok(js.includes("c.contains('rd-home')") && js.includes("c.contains('aq-on') || c.contains('wh-home')"), 'Home with her world, live or still');
    assert.ok(/LowiCompanion; if \(C && C\.open\) \{ C\.open\(\); \}/.test(js), 'one tap opens her page');
    const code = js.replace(/\/\*[\s\S]*?\*\//g, '');
    assert.ok(!/award\(|setItem|\.xp\s*[+-]?=|lowi:reward'\s*,\s*\{|dispatchEvent/.test(code), 'no XP, no writes, no events of its own');
    assert.ok(/stage\(xp, true\)/.test(js), 'the one level source, floored like everywhere else');
    assert.ok(/#herLevel b\{[^}]*font-variant-numeric:tabular-nums/.test(js), 'tabular level number');
    assert.ok(/prefers-reduced-motion:reduce/.test(js));
    assert.ok(/width:48px;height:48px/.test(js), '48pt touch target');
    assert.ok(!/>[A-Za-z]{2,}</.test(js.slice(js.indexOf('el.innerHTML'), js.indexOf('el.addEventListener'))), 'no words on the bubble, only the number');
});

test('her-level.js loads last on Home and is cached for offline', () => {
    const ui = read('apple-ui.js'), sw = read('sw.js');
    assert.ok(ui.includes("'world-home-core.js','world-home.js','her-level.js'];"), 'appended at the end of the loader list');
    assert.ok(ui.includes("'companion.js','cell-jelly-3d.js','jelly-home.js'"), 'the order before it is unchanged');
    assert.ok(/^STATIC\.push\("her-level\.js"\);/m.test(sw), 'own cache line');
});

test('her page leads with her card, her level, her sign and the XP to the next level', () => {
    const js = read('companion.js');
    assert.ok(js.includes('class="cf-cardhero" data-cf="card"'), 'the hero is her current card and opens it');
    assert.ok(js.includes("' XP to level ' + (lvNow + 1)") && js.includes("' XP bis Level ' + (lvNow + 1)") && js.includes("' XP para el nivel ' + (lvNow + 1)"), 'X XP to level N+1 in EN/DE/ES');
    assert.ok(js.includes("L('Level ' + lvNow + ' · ' + now.name"), 'Level N · form name');
    assert.ok(js.includes('cf-signline') && js.includes('sg.glyph'), 'sign glyph and colour name');
    assert.ok(js.includes("L('Top level reached', 'Höchstes Level erreicht', 'Nivel máximo alcanzado')"));
    assert.ok(/backTo: c\.nm/.test(js), 'Back from a card is labelled with her name (her page), not "Look"');
    assert.ok(/card, isOpen/.test(js), 'LowiCompanion.card for the evolution moment');
    const css = read('companion.css');
    assert.ok(/\.cf-cardhero \{[^}]*aspect-ratio: 5 \/ 7/.test(css), 'the hero keeps the card shape');
});

test('evolving into a new form ends on her new card; plain level-ups stay as they were', () => {
    const js = read('herb-tamagotchi.js'), css = read('herb-tamagotchi.css');
    assert.ok(js.includes("evoCard:['See her card','Ihre Karte ansehen','Ver su carta']") && js.includes("evoCont:['Continue','Weiter','Seguir']"));
    assert.ok(js.includes("evoFormed:['{n} evolved!','{n} hat sich entwickelt!','¡{n} ha evolucionado!']"));
    const evo = js.slice(js.indexOf('function evolve('), js.indexOf('function finishEvolution('));
    assert.ok(evo.includes('data-lhe="card"') && evo.includes('finishEvolution();try{const K=window.LowiCompanion;if(K&&K.card)K.card(fb);'), 'See her card: seen first, then her new card');
    assert.ok(evo.includes('if(!fm)setTimeout(finishEvolution,rm?9000:7000+700*t);'), 'a form change never closes by itself');
    assert.ok(evo.includes("evoName(name(p,m))"), 'her own name, not the old herb name');
    assert.ok(js.includes('function evoPics(') && js.includes('E.pair(fa,fb,'), 'old and new form from one camera frame');
    assert.ok(/#lhEvolution\.lh-evo-form \.lh-evo-ray\{[^}]*var\(--ev-a/.test(css), 'rays in her sign colour');
    assert.ok(/#lhEvolution \.lh-evo-pair\{/.test(css) && evo.includes('lh-evo-pair'), 'reduced motion: the same facts standing still');
    const tail = css.slice(css.indexOf('#tmgHomeCard button:focus-visible'));
    assert.ok(tail.includes('#lhEvolution.lh-evo-form'), 'new rules sit after the escalation block');
});

test('the evolution pair: the new form is always clearly taller than the old', () => {
    for (const [a, b] of [[0.34, 0.36], [0.62, 0.6], [0.6, 0.84], [0, 0]]) {
        const [ta, tb] = E.growTall(a, b, 1.35);
        assert.ok(tb >= ta * 1.35 - 1e-9, a + ' -> ' + b);
        assert.ok(ta > 0);
    }
    assert.deepEqual(E.growTall(0.5, 0.9, 1.35), [0.5, 0.9], 'a form already much bigger stays as on Home');
});

test('Misty\'s card names the door "Her card" in three languages', () => {
    const js = read('misty-hub.js');
    assert.ok(js.includes("T('Her card', 'Ihre Karte', 'Su carta')"));
});

/* ---------- round 2, 15 Dec 2026 (E-man: "That's not a Pokémon card, that's a dark-mode settings widget with a border. The
   evolution is a small popup box ... Make the cards show her growing, make them look like HER colour, make the evolution a real
   full-screen moment") ---------- */

/* third round, 15 Dec 2026 (E-man: "she's tiny in that dark box"): one full-bleed art window on every card, her body 68% of it at
   form 1 rising to 94% at form 6 (tests/her-card-r2-20261215.test.cjs has the rest of the third round) */
/* fourth round, 15 Dec 2026: this test pinned "form 1 at least 65% of the art, form 6 at least 90%" (her whole body box). The owner
   dropped that rule ("You measured her whole body box, but nobody looks at tentacle tips ... you look at her head and her face"): the
   cards are now sized by her HEAD (evo-card.js ladder, measured on her real 3D body in her-card-r2-20261215.test.cjs). What stays
   pinned here: the picture without 3D still grows every form, the art window is big, she is drawn whole, the sealed backs grow. */
test('round 2 (fourth round sizes): sized by her head; the picture without 3D grows every card; the art window is big; full art', () => {
    for (let k = 1; k < 6; k++) assert.ok(E.FIG[k] > E.FIG[k - 1], 'taller at form ' + (k + 1));
    for (let k = 1; k < 6; k++) assert.ok(E.HEADK[k] >= E.HEADK[k - 1] * 1.08, 'the head target grows at least 8% at form ' + (k + 1));
    assert.ok(E.HEADK[5] / E.HEADK[0] >= 1.5, 'form 6 head at least 1.5x form 1');
    const art = k => E.layoutOf(k).art;
    assert.ok(art(0).h * E.SC >= 900, 'every card: an art window of 900 of 1512 px or more');
    for (let k = 0; k < 6; k++) assert.ok(E.layoutOf(k).full, 'full art: her world fills the whole card');
    for (let k = 0; k < 6; k++) {
        const box = { min: [-0.5, -1], max: [0.5, 1] }, f = E.frameFor(box, art(k), E.FIG[k]);
        const px = (box.max[1] - box.min[1]) / (f.t - f.b) * art(k).h;
        assert.ok(Math.abs(px - E.FIG[k]) < 1, 'without 3D her picture is drawn FIG[' + k + '] units tall');
    }
    for (let k = 1; k < 6; k++) assert.ok(E.backFig(k) > E.backFig(k - 1), 'the sealed silhouettes grow too');
});

test('round 2: every card in HER sign colour; gold tiers keep the inner border, pips and No. in her colour', () => {
    for (const sign of Object.keys(B.SIGNS)) for (let k = 0; k < 6; k++) {
        const f = E.frameOf(k, sign);
        assert.equal(f.sc, E.mix(B.SIGNS[sign][3], '#ffffff', 0.12), sign + ' ' + k + ': her colour for border, pips and number');
    }
    assert.notEqual(E.frameOf(5, 'pisces').sc, E.frameOf(5, 'leo').sc, 'two gold cards, two colours');
    assert.equal(E.frameOf(5, '').sc, E.mix(E.NEUTRAL.a, '#ffffff', 0.12), 'unknown sign: pearl');
    const t = E.toneOf(E.frameOf(0, 'pisces'));
    assert.notEqual(t.top, '#111111'); assert.ok(/^#/.test(t.top) && t.top !== t.bot, 'deep shades of her colour, never black');
    const js = read('evo-card.js');
    assert.ok(/function ga\(x, a, paint\) \{ const g0 = x\.globalAlpha;/.test(js), 'tints as bright colour at a strength (the Dark look turns dark blue-green canvas colours grey)');
    assert.ok(js.includes("globalCompositeOperation = 'destination-out'"), 'the constellation and sparkles are cut out round her, never over her');
});

test('round 2: her little things glow in her sign colour on the card and in the evolution, Home keeps them as drawn', () => {
    for (const sign of Object.keys(B.SIGNS)) {
        const k = E.thingTint(sign);
        assert.equal(k.glow, B.SIGNS[sign][3].toLowerCase()); assert.equal(k.b, B.SIGNS[sign][4].toLowerCase());
        assert.equal(k.a, E.mix(B.SIGNS[sign][3], '#ffffff', 0.3));
    }
    assert.equal(E.thingTint(''), null, 'unknown sign: silver pearls as drawn');
    const js = read('evo-card.js'), body = js.slice(js.indexOf('function body('), js.indexOf('function inked('));
    assert.ok(body.includes('litThings(g.T, jelly.group, o.sign);'), 'every card and evolution picture tints its own copy of her');
});

test('round 2: one description per form, the same words on her card, her page and the evolution (EN/DE/ES)', () => {
    const ht = read('herb-tamagotchi.js');
    for (let k = 0; k < 6; k++) {
        const m = ht.match(new RegExp('cmPow' + k + ":\\['([^']+)','([^']+)','([^']+)'\\]"));
        assert.ok(m, 'cmPow' + k);
        for (let l = 0; l < 3; l++) {
            const rest = m[l + 1].replace(/^[^:]+:\s*/, '');
            assert.equal(E.describe(k, ['en', 'de', 'es'][l]), rest.charAt(0).toUpperCase() + rest.slice(1), 'form ' + (k + 1) + ' ' + l);
        }
    }
    assert.equal(E.describe(1, 'fr'), E.DESC[1][0], 'unknown language: English');
    const cj = read('companion.js');
    assert.ok(cj.includes('trait: E.describe(s.i, lang())'), 'her page lists the same description');
    assert.ok(ht.includes('function evoSay(') && /evoSay\(f\)\{[^}]*describe/.test(ht), 'the evolution says the same line');
});

test('round 2: the evolution is a full-screen moment with no spoiler, no clutter and a working Back', () => {
    const js = read('herb-tamagotchi.js'), css = read('herb-tamagotchi.css');
    assert.ok(js.includes("evoIng:['{n} is evolving…','{n} entwickelt sich…','¡{n} está evolucionando!']"), 'only her name while she charges (third round: Spanish closes with ¡…!)');
    assert.ok(js.includes("evoBecame:['{n} became','{n} wurde zu','{n} se convirtió en']"));
    const evo = js.slice(js.indexOf('function evolve('), js.indexOf('function finishEvolution('));
    assert.ok(!evo.includes('lh-evo-unlock') && !evo.includes("tr('unlocked')"), 'no "Just unlocked" herb cosmetics');
    assert.ok(evo.includes('evoFull(') && evo.includes('data-no-bx'), 'a full-screen overlay of its own, no app Back button on top');
    assert.ok(/class="lh-evo-text"'\+\(rm\?'':' aria-hidden="true"'\)/.test(evo), 'name, level and line stay hidden (and unheard) until the flash');
    assert.ok(/function evoOn\(ev,nm,st\)\{[^}]*lh-evo-on/.test(js), 'the reveal adds lh-evo-on after the flash');
    assert.ok(/html\.herb-evolving #lwBX\{display:none!important\}/.test(css), 'the dead Back is gone while she evolves');
    assert.ok(/#lhEvolution\.lh-evo-form\{[^}]*display:block;padding:0;z-index:2147483600/.test(css), 'full screen, above the app');
    assert.ok(/#lhEvolution\.lh-evo-form:not\(\.lh-evo-still\):not\(\.lh-evo-on\) \.lh-evo-text/.test(css), 'the name appears only after the flash');
    assert.ok(css.includes('.lh-evo-cut') && js.includes('function evoMask('), 'rays and glow are masked round her outline');
    assert.ok(!/class="lh-evo-power">'\+esc\(st\.n/.test(evo), 'the line never repeats her name');
});

test('round 2: the card viewer: the card about 92% wide, arrows and position under it, Save under that', () => {
    const css = read('evo-card.css'), js = read('evo-card.js');
    assert.ok(/\.evc-card \{[^}]*width: min\(92vw,/.test(css), 'about 92% of the screen width');
    assert.ok(/class="evc-navrow"/.test(js) && js.indexOf('evc-navrow') > js.indexOf('evc-stage'), 'arrows below the card');
    assert.ok(!/@media \(max-width: 374px\)[^}]*\.evc-nav/.test(css), 'no arrows on top of the card at any width');
    assert.ok(/\.evc-pos \{[^}]*overflow-wrap: anywhere/.test(css) && !/\.evc-pos \{[^}]*text-overflow: ellipsis/.test(css), '"Form 4 von 6 · gesperrt" wraps, never cut');
});

test('round 2: past cards show "Levels" and "Days together", sealed cards the level and XP to go', () => {
    const past = E.cardText(form(1), { owner: 'Nami', sign: 'leo', lang: 'en', total: 6, level: 12, xp: 9000, days: 41 });
    assert.ok(!JSON.stringify(past.stats).includes('From'), 'no "FROM / 0 XP"');
    const sealed = E.cardText(form(3, { reached: false, left: 12400 }), { owner: 'Nami', sign: 'leo', lang: 'de', total: 6 });
    assert.equal(sealed.line1, 'Freigeschaltet ab Level 15');
    assert.ok(/12\.400/.test(sealed.line2), 'XP to go');
});

test('round 2: her page says when the next form comes, with a bold XP line and a lit silhouette for each sealed form', () => {
    const js = read('companion.js'), css = read('companion.css');
    assert.ok(js.includes("L('New form at level ' + nx.lv, 'Neue Form bei Level ' + nx.lv, 'Nueva forma en el nivel ' + nx.lv)"));
    assert.ok(/<filter id="cfLit"/.test(js) && js.includes('flood-color'), 'silhouettes lit in her sign colour');
    assert.ok(/\.cf-misty \.cf-hero2 \.cf-bar \{[^}]*height: 10px/.test(css), 'a 10px XP bar');
    assert.ok(!js.includes('<i>?</i>'), 'no question mark over the silhouette');
});

test('round 2: the Home ring sits in a clear spot and steps aside when she or her speech bubble is under it', () => {
    assert.deepEqual([HL.SPOT.left, HL.SPOT.top, HL.SPOT.size], [66, 34, 48]);
    const R4 = (l, t, r, b) => ({ left: l, top: t, right: r, bottom: b });
    assert.equal(HL.overlaps(R4(0, 0, 10, 10), R4(13, 0, 20, 10), 0), false);
    assert.equal(HL.overlaps(R4(0, 0, 10, 10), R4(11, 0, 20, 10), 2), true, 'a small margin counts');
    const ring = R4(66, 34, 114, 82);
    assert.equal(HL.aside(ring, [R4(200, 200, 300, 400)]), false, 'she is far away: the ring shows');
    assert.equal(HL.aside(ring, [R4(90, 60, 250, 300)]), true, 'she swims under it: it steps aside');
    assert.equal(HL.aside(ring, [null, R4(50, 85, 270, 138)]), false, 'the bubble just below: still shows');
    const r = HL.herRect({ x: 160, y: 250, h: 165 }, 0.8);
    assert.ok(r.left < 160 && r.right > 160 && r.top < 250 && r.bottom > 250, 'her box is round her middle');
    assert.equal(HL.herRect({ x: 1, y: 1, h: 0 }, 1), null, 'no size, no box');
    assert.ok(read('her-level.js').includes("top:calc(env(safe-area-inset-top,0px) + ' + SPOT.top + 'px)"), 'under the safe area, beside the top-left orb');
});

/* fourth round, 15 Dec 2026: this pinned Now filling the stage with a "Before" chip in its lower left corner; the owner saw that chip
   sitting on her tentacles ("the 'Antes' box sitting on her tentacles"), so Before and Now now stand in one row (pinned in
   her-card-r2-20261215.test.cjs); what stays: Reduce Motion stands still */
test('round 2: reduced motion shows her old form small and her new form big, side by side, never one over the other', () => {
    const css = read('herb-tamagotchi.css');
    assert.ok(/#lhEvolution \.lh-evo-pair\{position:relative;display:flex;align-items:flex-end;/.test(css), 'one row, bottoms on one line');
    assert.ok(/#lhEvolution \.lh-evo-was,#lhEvolution \.lh-evo-now\{position:static;/.test(css), 'Before is never laid over her');
    assert.ok(/@media \(prefers-reduced-motion:reduce\)\{#lhEvolution \.lh-evo-stage/.test(css));
});
