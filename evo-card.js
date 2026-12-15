/* evo-card.js (Nov 5 2026): every form of her path opens as a collectible card.
   Eman: "each old evolution tappable, view it as a card and save it as a picture, like Pokémon / Yu-Gi-Oh cards".
   15 Dec 2026 (the owner: "There used to be this section where I could look at the levels ... It looked like a Pokemon card, which you
   could even save. That's completely gone."): the card is redrawn as a real trading card of our own (no borrowed branding):
   - frame and foil in HER star sign's colours (companion-birth-core SIGNS: main -> accent), never the old herb palette; an unknown
     sign gets a neutral pearl frame. The foil gets richer with each form: forms 1-2 sign-colour foil, 3-4 silver holo with a rainbow
     sheen, 5-6 gold foil with holo stars;
   - header: the form's name, her name, a gem with her sign's glyph and her colour's name; a type line "Pisces · Water" (the old
     phases of the ten-form path are gone);
   - the art is HER, drawn hi-res from the same 3D body as Home (LowiCellJelly.make, rendered once with the world's own renderer into
     a picture the size of the art window), fully in view from head to tentacle tips, nothing drawn over her. Without 3D (reduced
     motion, no WebGL, the renderer lent to the ride or lost) the companion picture (companion-portrait.js) stands in;
   - honest numbers only: reached at level N, what is new at this form, level, XP, days together, one power pip per form, No. 02/06;
   - a locked form is a sealed card back in her colours: ?, "Unlocks at level N", "X XP to go".
   15 Dec 2026, second round (the owner: "The Jellybud card is this big fat cute thing filling the whole window, and the Aurora Medusa
   card, the final form at 90,000 XP, is a thin little stick in the middle of a black box ... And the card is basically black for
   everyone"):
   - her six cards are drawn on ONE size ladder (FIG): her body, head to tentacle tips, is about 55% of the art window on the Jellybud
     card and grows with every form; forms 3-4 get a taller window, forms 5-6 are full-art (her picture from under the name to above
     the numbers, over 900 px tall in the saved picture). She is framed on her body (meshes), never on the soft lights round her;
   - the card body, its panels and the art window are deep shades of HER main colour (Pisces a seafoam teal, Leo amber, Taurus sage),
     with a soft glow of her colour and her sign's constellation faintly behind her. On the gold cards only the outer frame is gold:
     the inner border, the pips and "No. 06/06" stay in her colour;
   - one description per form (DESC), the same words on the card, on her page and in the evolution moment;
   - an earlier form's numbers are words a grandma gets at once: "Levels 1–4" and "Days together";
   - a sealed card is a real card back: her colour's foil, her constellation as its pattern and that form's silhouette glowing in her
     colour, then "Unlocks at level 10" and the XP to go.
   The card is drawn on a canvas BEFORE the viewer shows it (never an empty frame), and Save keeps exactly that picture (same blob).
   companion.js opens it: LowiEvoCard.open({ forms, total, start, owner, sign, look, level, xp, days, lang, back, backTo, art }).
   shot() / pair() also draw the body for the evolution moment (herb-tamagotchi.js), old and new form in one shared frame.
   Read-only: nothing here touches XP, stages, purchases or storage. Pure helpers are tested in tests/evo-card.test.cjs and
   tests/her-card-20261215.test.cjs. */
(function (root) {
    'use strict';
    const li = lang => (typeof lang === 'number' ? ([0, 1, 2][lang] || 0) : ({ de: 1, es: 2 }[String(lang || 'en').slice(0, 2)] || 0));   /* 0/1/2 too (herb-tamagotchi.js counts languages so) */
    function nf(n, lang) { try { return Number(n).toLocaleString({ de: 'de-DE', es: 'es-ES' }[String(lang || 'en').slice(0, 2)] || 'en-US'); } catch (e) { return String(n); } }
    const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
    function hex(c, d) { c = String(c || '').trim(); if (!HEX.test(c)) return d; return c.length === 4 ? '#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3] : c.toLowerCase(); }
    function rgba(h, a) { h = hex(h, '#ffffff'); return 'rgba(' + parseInt(h.slice(1, 3), 16) + ',' + parseInt(h.slice(3, 5), 16) + ',' + parseInt(h.slice(5, 7), 16) + ',' + a + ')'; }
    function mix(h1, h2, k) { h1 = hex(h1, '#ffffff'); h2 = hex(h2, '#000000'); const c = i => Math.round(parseInt(h1.slice(i, i + 2), 16) * (1 - k) + parseInt(h2.slice(i, i + 2), 16) * k); return '#' + [c(1), c(3), c(5)].map(v => (v < 16 ? '0' : '') + v.toString(16)).join(''); }
    /* her star sign: companion-birth-core.js SIGNS [element, modality, glyph, main, accent, colour names] (the one source of truth) */
    function birth() {
        try { if (root && root.LowiBirthCompanionCore) return root.LowiBirthCompanionCore; } catch (e) { }
        try { if (typeof require === 'function') return require('./companion-birth-core.js'); } catch (e) { }
        return null;
    }
    const ELEMENT = { fire: ['Fire', 'Feuer', 'Fuego'], water: ['Water', 'Wasser', 'Agua'], air: ['Air', 'Luft', 'Aire'], earth: ['Earth', 'Erde', 'Tierra'] };
    const NEUTRAL = { a: '#e9edf5', b: '#a9b3c7' };   /* no sign known: pearl and silver, never a sign's colour */
    const cap = s => { s = String(s || ''); return s ? s.charAt(0).toLocaleUpperCase() + s.slice(1) : ''; };
    function signInfo(sign, lang) {
        const B = birth(), S = B && B.SIGNS && B.SIGNS[String(sign || '').toLowerCase()];
        if (!S) return null;
        const k = String(sign).toLowerCase(), i = li(lang);
        const label = (B.signLabel && B.signLabel(k, lang)) || cap(k), el = (ELEMENT[S[0]] || ['', '', ''])[i];
        return { key: k, glyph: S[2], main: hex(S[3], NEUTRAL.a), accent: hex(S[4], NEUTRAL.b), colour: cap((B.colourName && B.colourName(k, lang)) || ''), label, element: el, line: label + (el ? ' · ' + el : '') };
    }
    /* her sign's constellation (herb-tamagotchi-core CONSTELLATIONS, drawn behind her on the card): a line through its stars, in a
       0..1 box that keeps its shape; [] for no known sign */
    function constellation(sign) {
        let C = null;
        try { C = root && root.LowiHerbTamagotchiCore && root.LowiHerbTamagotchiCore.CONSTELLATIONS; } catch (e) { C = null; }
        if (!C) { try { if (typeof require === 'function') C = require('./herb-tamagotchi-core.js').CONSTELLATIONS; } catch (e) { C = null; } }
        const k = String(sign || '').toLowerCase(), pts = C && C[k.charAt(0).toUpperCase() + k.slice(1)];
        if (!Array.isArray(pts) || pts.length < 2) return [];
        const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), s = Math.max(Math.max(...xs) - x0, Math.max(...ys) - y0, 1);
        return pts.map(p => [(p[0] - x0) / s, (p[1] - y0) / s]);
    }
    /* one text per form (the owner: "The card says 'A petal bell with ribbon arms and long tentacles', the evolution says 'a petal bell
       and long glowing arms', and the page list says something else again"): what she looks like in each form, the same words on her
       card, on her page and in the evolution moment (herb-tamagotchi.js cmPow says the same after the form's name) */
    const DESC = [
        ['A soft dome with a face and frills', 'Eine weiche Kuppel mit Gesicht und Rüschen', 'Una cúpula suave con cara y volantes'],
        ['A petal bell and long glowing arms', 'Eine Blütenglocke und lange leuchtende Arme', 'Una campana de pétalos y largos brazos luminosos'],
        ['The bell opens into a flower', 'Die Glocke öffnet sich zur Blüte', 'La campana se abre en flor'],
        ['A flower planet trailing starlight', 'Ein Blütenplanet mit Sternenlicht', 'Un planeta flor con estela de estrellas'],
        ['A crown of light', 'Eine Krone aus Licht', 'Una corona de luz'],
        ['Veils of northern light and a double crown', 'Schleier aus Nordlicht und eine doppelte Krone', 'Velos de aurora boreal y una doble corona']
    ];
    const ix6 = i => Math.max(0, Math.min(5, i | 0));
    function describe(i, lang) { return DESC[ix6(i)][li(lang)]; }
    /* the foil gets richer with each form: 1-2 her sign's colours, 3-4 silver holo, 5-6 gold with holo stars */
    function foilOf(i) { i = ix6(i); return i < 2 ? 'sign' : i < 4 ? 'holo' : 'gold'; }
    /* frame colours for form i (0-5) of a companion with this sign: a = main, b = accent; c = the four foil stops; ink = the metal's
       text colour; sc = her own colour for the inner border, pips and number (on every tier, gold too) */
    function frameOf(i, sign) {
        const s = signInfo(sign, 'en'), a = s ? s.main : NEUTRAL.a, b = s ? s.accent : NEUTRAL.b, tier = foilOf(i), sc = mix(a, '#ffffff', 0.12);
        if (tier === 'gold') return { tier, c: ['#fff4c4', '#e3b24c', '#8a5a12', '#f8dc7c'], ink: '#f8dc7c', a, b, sc, neutral: !s };
        if (tier === 'holo') return { tier, c: ['#ffffff', '#c7ccd8', '#868c9c', '#eef1f7'], ink: '#e9ecf4', a, b, sc, neutral: !s };
        return { tier, c: [mix(a, '#ffffff', 0.25), b, a, mix(b, '#ffffff', 0.2)], ink: sc, a, b, sc, neutral: !s };
    }
    /* the card's body in her colour: deep shades of her main colour (never #111 black), her accent at the very bottom.
       Drawn as black with her bright colour over it at these strengths (deep()): the app's Dark look (true-black.js) turns every dark
       blue-green canvas colour grey, which made a Pisces card grey; her bright colour over black is never touched, same shade. */
    const DEEP = { top: 0.4, mid: 0.28, bot: 0.17, panel: 0.14, art: 0.22, artLo: 0.15 };
    function toneOf(fr) {
        const a = fr.a, D0 = '#04060c';
        return { top: mix(a, D0, 0.6), bot: mix(a, D0, 0.84), panel: mix(a, D0, 0.74), edge: rgba(a, 0.5), art: mix(a, D0, 0.8), artLo: mix(fr.b, D0, 0.86), glow: rgba(a, 0.55) };
    }
    /* ---------- one card layout, her world full bleed (units of the 900 x 1260 card; the saved picture is 1.2x) ----------
       15 Dec 2026, third round (E-man: "she's tiny in that dark box and it still feels like a settings widget. Make it a card I'd
       actually show people at the gym, her big in her own world"): her water, light and stars fill the whole card behind her; the
       name and her level sit on a glass band at the top, her words and numbers on a glass panel at the bottom, she swims between them
       (ART), never under a panel. FIGK = her height (crown to tentacle tips) as a share of ART on each form: 68% on the Jellybud card
       rising to 93% on Aurora Medusa, so every card is a little fuller than the one before. The foil (sign, holo, gold) still rises. */
    const CW = 900, CH = 1260, SC = 1.2;
    const BAND = 164, PANEL = 968;
    const ART = { x: 24, y: BAND, w: CW - 48, h: PANEL - BAND };
    const FIGK = [0.68, 0.73, 0.785, 0.84, 0.89, 0.94];
    const FIG = FIGK.map(k => Math.round(ART.h * k));
    const LAY0 = { art: ART, full: true, band: BAND, panel: PANEL, desc: PANEL + 46, details: PANEL + 84, stats: PANEL + 108, statsH: 68, foot: CH - 54 };
    const LAY = { sign: LAY0, holo: LAY0, gold: LAY0 };
    function layoutOf(i) { const tier = foilOf(i); return Object.assign({ tier, i: ix6(i), fig: FIG[ix6(i)] }, LAY[tier]); }
    /* the sealed back: that form's own silhouette in the middle, also a little bigger each form */
    const BACK = { x: 110, y: 246, w: 680, h: 650 };
    function backFig(i) { return Math.round(BACK.h * (0.6 + 0.06 * ix6(i))); }
    /* an orthographic frame that draws her body box (world units) `fig` units tall in an art window (w x h units), centred; never wider
       than the window (then she is drawn a little smaller, still whole). s = card units per world unit. Pure. */
    function frameFor(box, art, fig) {
        const bw = Math.max(1e-3, box.max[0] - box.min[0]), bh = Math.max(1e-3, box.max[1] - box.min[1]);
        let s = Math.max(1e-3, +fig || art.h * 0.8) / bh;
        if (bw * s > art.w * 0.94) s = art.w * 0.94 / bw;
        if (bh * s > art.h * 0.97) s = art.h * 0.97 / bh;
        const fw = art.w / s, fh = art.h / s, cx = (box.max[0] + box.min[0]) / 2, cy = (box.max[1] + box.min[1]) / 2;
        return { l: cx - fw / 2, r: cx + fw / 2, t: cy + fh / 2, b: cy - fh / 2, s };
    }
    function slug(s) { return String(s || '').normalize ? String(s).normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) : 'misty'; }
    function fileName(f, owner) { return 'lowispike-' + (slug(owner) || 'misty') + '-form-' + ((f && f.n) || ((f && f.i | 0) + 1)) + (f && f.reached ? '-' + (slug(f.name) || 'card') : '') + '.png'; }
    const pad2 = n => (n < 10 ? '0' : '') + n;
    /* the words on one card, in the user's language. f = one form ({ i, n, lv, to, name, trait, xp, left, reached, current }),
       d = { lang, owner, total, sign, level, xp, days } (her now: her level, her XP, days together) */
    function cardText(f, d) {
        d = d || {}; const lang = d.lang || 'en', L = (en, de, es) => [en, de, es][li(lang)], n = f.n || (f.i | 0) + 1, tot = d.total || 10;   /* 9 Dec 2026: her six forms pass n, lv and total */
        const no = pad2(n) + '/' + pad2(tot), sg = signInfo(d.sign, lang);
        const owner = String(d.owner || (typeof window !== 'undefined' && window.LowiDefaultName ? window.LowiDefaultName() : 'Misty')).slice(0, 24);
        const sign = sg ? { glyph: sg.glyph, colour: sg.colour, line: sg.line } : { glyph: '✦', colour: '', line: '' };
        /* her type, top right under her level: her sign's glyph and its element ("♌ Fire"); no birthday yet: "No sign yet" */
        const type = { glyph: sign.glyph, text: sg ? sg.element : L('No sign yet', 'Noch kein Sternzeichen', 'Aún sin signo') };
        const at = f.lv ? L('level ' + f.lv, 'Level ' + f.lv, 'nivel ' + f.lv) : nf(f.xp, lang) + ' XP';
        if (!f.reached) {
            const left = Math.max(0, Math.ceil(+f.left || 0)), kicker = L('Form ', 'Form ', 'Forma ') + n + ' · ' + L('Sealed', 'Versiegelt', 'Sellada');
            return {
                locked: true, no, title: '???', owner, sign, type, kicker, sub: kicker,
                line1: f.lv ? L('Unlocks at level ' + f.lv, 'Freigeschaltet ab Level ' + f.lv, 'Se desbloquea en el nivel ' + f.lv) : L('Unlocks at ' + nf(f.xp, lang) + ' XP', 'Freigeschaltet ab ' + nf(f.xp, lang) + ' XP', 'Se desbloquea con ' + nf(f.xp, lang) + ' XP'),
                line2: left > 0 ? L(nf(left, lang) + ' XP to go', 'Noch ' + nf(left, lang) + ' XP', 'Faltan ' + nf(left, lang) + ' XP') : L('Ready to evolve', 'Bereit zur Entwicklung', 'Lista para evolucionar'),
                alt: L('Sealed card, form ' + n + ' of ' + tot + '. Unlocks at ' + at + '.', 'Versiegelte Karte, Form ' + n + ' von ' + tot + '. Freigeschaltet ab ' + at + '.', 'Carta sellada, forma ' + n + ' de ' + tot + '. Se desbloquea en el ' + at + '.')
            };
        }
        const days = Math.max(0, +d.days | 0), lvNow = Math.max(1, +d.level | 0 || f.lv || 1);
        /* 15 Dec 2026 (the owner: "the 'FROM / 0 XP' tile on the Jellybud card means nothing to a grandma"): plain words and a number */
        const stats = f.current
            ? [[L('Level', 'Level', 'Nivel'), String(lvNow)], [L('XP', 'XP', 'XP'), nf(Math.max(0, Math.round(+d.xp || 0)), lang)]]
            : [[L('Levels', 'Level', 'Niveles'), f.lv ? (f.to && f.to > f.lv ? f.lv + '–' + f.to : String(f.lv)) : '–']];
        if (days > 0) stats.push([L('Days together', 'Tage zusammen', 'Días juntos'), nf(days, lang)]);
        const grew = String(f.trait || '').replace(/^(\S+)\s+\1(?=\s|$)/i, '$1');   /* the Glow family's first trait reads "Glow glow core" */
        const tail = owner + (sign.line ? ', ' + sign.line : '') + (sign.colour ? ', ' + sign.colour : '');
        return {
            locked: false, no, title: String(f.name || ''), owner, sign, type, sub: owner + (sign.line ? ' · ' + sign.line : ''),
            tier: foilOf(f.i), power: n, tot, stats,
            /* the big number top right, like a trading card's HP: her level on the card of her form now, the level a past form came at */
            lvK: L('LV', 'LV', 'Nv.'), lv: String(f.current ? lvNow : (f.lv || lvNow)),
            desc: describe(f.i, lang), details: details(d.look, d.sign, lang),
            reached: f.lv ? L('Reached at level ' + f.lv, 'Erreicht ab Level ' + f.lv, 'Alcanzada en el nivel ' + f.lv) : L('Reached at ' + nf(f.xp, lang) + ' XP', 'Erreicht ab ' + nf(f.xp, lang) + ' XP', 'Alcanzada con ' + nf(f.xp, lang) + ' XP'),
            grewK: L('New at this form', 'Neu in dieser Form', 'Nuevo en esta forma'), grew,
            powerK: L('Power', 'Kraft', 'Poder'), now: f.current ? L('Now', 'Jetzt', 'Ahora') : '',
            alt: L(f.name + ', form ' + n + ' of ' + tot + '. ' + tail + '. New at this form: ' + grew + '. Reached at ' + at + '.',
                f.name + ', Form ' + n + ' von ' + tot + '. ' + tail + '. Neu in dieser Form: ' + grew + '. Erreicht ab ' + at + '.',
                f.name + ', forma ' + n + ' de ' + tot + '. ' + tail + '. Nuevo en esta forma: ' + grew + '. Alcanzada en el ' + at + '.')
        };
    }
    /* an orthographic frame around a box (min/max [x, y]) for a picture of this aspect (w / h), with a margin; pure */
    function fitBox(box, aspect, pad) {
        const bw = Math.max(1e-3, box.max[0] - box.min[0]), bh = Math.max(1e-3, box.max[1] - box.min[1]), k = 1 + (pad == null ? 0.1 : pad), asp = aspect > 0 ? aspect : 0.8;
        const cx = (box.max[0] + box.min[0]) / 2, cy = (box.max[1] + box.min[1]) / 2;
        let h = bh * k, w = h * asp; if (bw * k > w) { w = bw * k; h = w / asp; }
        return { l: cx - w / 2, r: cx + w / 2, t: cy + h / 2, b: cy - h / 2 };
    }
    function unionBox(a, b) { return { min: [Math.min(a.min[0], b.min[0]), Math.min(a.min[1], b.min[1])], max: [Math.max(a.max[0], b.max[0]), Math.max(a.max[1], b.max[1])] }; }
    /* the same height relation as on Home (jelly-home.js K.TALL, share of the screen height per form): old and new drawn in one
       frame keep the growth you see in her water. Without it, the body's own size. */
    function homeScale(tall, height) { return tall > 0 && height > 0 ? tall / height : 1; }
    /* the heights two forms are drawn at in the evolution moment: their Home sizes, the new one at least `grow` times the old */
    function growTall(ta, tb, grow) { ta = ta > 0 ? ta : 0.5; tb = tb > 0 ? tb : 0.5; return [ta, Math.max(tb, ta * (grow > 0 ? grow : 1))]; }
    /* straight alpha from the renderer's premultiplied pixels, flipped (GL rows start at the bottom) */
    function unpremultiply(src, w, h) {
        const out = new Uint8ClampedArray(w * h * 4);
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
            const i = ((h - 1 - y) * w + x) * 4, o = (y * w + x) * 4, a = src[i + 3];
            if (!a) continue;
            const m = 255 / a; out[o] = src[i] * m; out[o + 1] = src[i + 1] * m; out[o + 2] = src[i + 2] * m; out[o + 3] = a;
        }
        return out;
    }
    /* her little things circling her (pearls, stars, crystals, rings) on the card and in the evolution: lit in HER sign colours, so
       they glow beside her instead of reading as pale grey discs on the dark card (E-man, 15 Dec 2026). Unknown sign: left as drawn
       (silver/pearl). -> { a, b, glow } hex or null */
    function thingTint(sign) { const s = signInfo(sign); if (!s) return null; return { a: mix(s.main, '#ffffff', 0.3), b: s.accent, glow: s.main }; }
    /* her own details (15 Dec 2026, third round: "her own stuff on it"), one line on every card of hers: her element, the things
       circling her, her eyes and her arms, read from her look (cell-jelly-3d.js look(): the same numbers that draw her). The same on
       all six cards of one person, different for another; EN/DE/ES. No sign: no element. Pure. */
    function jellyCore() {
        try { if (root && root.LowiCellJelly && root.LowiCellJelly.look) return root.LowiCellJelly; } catch (e) { }
        try { if (typeof require === 'function') return require('./cell-jelly-3d.js'); } catch (e) { }
        return null;
    }
    const THINGS = { pearl: ['pearls', 'Perlen', 'perlas'], star: ['stars', 'Sterne', 'estrellas'], crystal: ['crystals', 'Kristalle', 'cristales'], ring: ['rings', 'Ringe', 'anillos'] };
    const third = (v, lo, hi) => (v < lo ? 0 : v > hi ? 2 : 1);
    function details(lookKey, sign, lang) {
        const i = li(lang), J = jellyCore(), s = signInfo(sign, lang), out = [];
        let k = null; try { k = J && J.look ? J.look(lookKey || '') : null; } catch (e) { k = null; }
        if (s && s.element) out.push(s.element);
        if (!k) return out.join(' · ');
        const o = k.orb || {}; if (o.n > 0) out.push(o.n + ' ' + (THINGS[o.kind] || THINGS.pearl)[i]);
        const ey = third(+k.eye || 1, 0.967, 1.053), sp = third(+k.gap || 1, 0.967, 1.033);
        out.push([
            ['small', 'round', 'big'][ey] + (sp === 1 ? '' : ' ' + ['close-set', '', 'wide-set'][sp]) + ' eyes',
            ['kleine', 'runde', 'große'][ey] + ' Augen' + (sp === 1 ? '' : ', ' + ['eng beieinander', '', 'weit auseinander'][sp]),
            'ojos ' + ['pequeños', 'redondos', 'grandes'][ey] + (sp === 1 ? '' : ' y ' + ['juntos', '', 'separados'][sp])
        ][i]);
        const am = third(+k.arms || 1, 0.95, 1.1), rc = third(+k.reach || 1, 0.967, 1.083);
        out.push([
            [['few', '', 'many'][am], ['short', 'flowing', 'long'][rc], 'arms'].filter(Boolean).join(' '),
            [['wenige', '', 'viele'][am], ['kurze', 'wehende', 'lange'][rc], 'Arme'].filter(Boolean).join(' '),
            [['pocos', '', 'muchos'][am], 'brazos', ['cortos', 'ondulantes', 'largos'][rc]].filter(Boolean).join(' ')
        ][i]);
        return out.join(' · ');
    }
    /* her colour as light (the rays from above in her world): cell-jelly-3d.js shine(), the same light her crown and veils glow in */
    function shineOf(sign) {
        const J = jellyCore(); let c = null; try { c = J && J.shine ? J.shine(sign) : null; } catch (e) { c = null; }
        if (!Array.isArray(c) || c.length < 3) { const s = signInfo(sign); return s ? mix(s.main, '#ffffff', 0.45) : '#f0ece4'; }
        return '#' + c.slice(0, 3).map(v => { const n = Math.max(0, Math.min(255, Math.round(+v * 255))); return (n < 16 ? '0' : '') + n.toString(16); }).join('');
    }
    const core = { thingTint, details, shineOf, foilOf, frameOf, toneOf, DEEP, signInfo, constellation, describe, DESC, FIG, FIGK, ART, LAY, layoutOf, BACK, backFig, frameFor, fileName, cardText, slug, fitBox, unionBox, homeScale, growTall, unpremultiply, mix, rgba, NEUTRAL, ELEMENT, CW, CH, SC };
    if (typeof module !== 'undefined' && module.exports) module.exports = core;
    const W = typeof window !== 'undefined' ? window : null;
    if (!W || !W.document) return;
    const D = W.document;

    /* ---------- her body, drawn once from 3D at the size it is shown ---------- */
    function gl() {
        const A = W.LowiWorld3D, J = W.LowiCellJelly, T = A && A.THREE, R = A && A.renderer;
        if (!T || !R || !J || !J.make || A.lost || (A.lent && A.lent()) || D.hidden) return null;
        return { A, J, T, R };
    }
    function tallOf(form) { try { const K = W.LowiJellyHome && W.LowiJellyHome.K, t = K && K.TALL && +K.TALL[form]; return t > 0 ? t : 0; } catch (e) { return 0; } }
    /* her body's box: her meshes only (body, arms, face, crown, her things), never the soft lights round her (flat squares) or the
       drifting starlight (points), which made the later forms a thin stick in a big empty frame */
    function bodyBox(T, group) {
        const b = new T.Box3(), bx = new T.Box3();
        group.updateMatrixWorld(true);
        group.traverse(o => { if (!o.isMesh || !o.visible || !o.geometry || o.geometry.type === 'PlaneGeometry') return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); b.union(bx.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld)); });
        if (b.isEmpty()) b.setFromObject(group);
        return { min: [b.min.x, b.min.y], max: [b.max.x, b.max.y] };
    }
    /* only this picture's own copy of her is changed (it is thrown away after the render); Home keeps her as drawn */
    function litThings(T, group, sign) {
        const k = thingTint(sign); if (!k) return;
        const set = (u, name, c) => { if (u && u[name] && u[name].value && u[name].value.isVector3) { const v = new T.Color(c); u[name].value.set(v.r, v.g, v.b); } };
        group.traverse(m => {
            const gl = m && m.userData && m.userData.glow; if (!gl || !m.material || !m.material.uniforms) return;   /* her things carry a glow quad */
            set(m.material.uniforms, 'uA', k.a); set(m.material.uniforms, 'uB', k.b);
            if (gl.material && gl.material.uniforms) { set(gl.material.uniforms, 'uCol', k.glow); if (gl.material.uniforms.uOp) gl.material.uniforms.uOp.value = Math.max(+gl.material.uniforms.uOp.value || 0, 0.8); }
        });
    }
    function body(g, form, o) {
        const jelly = g.J.make(g.T, { form: ix6(form), sign: o.sign || '', look: o.look || '', renderOrder: 1 });
        jelly.update(0.016, { t: 1.3, pulse: 0.35, speed: 0, vel: [0, 0, 0], sleep: 0 });
        if (o.home) jelly.group.scale.setScalar(homeScale(o.tall > 0 ? o.tall : (tallOf(form) || 0.5), jelly.height));
        litThings(g.T, jelly.group, o.sign);
        return { jelly, box: bodyBox(g.T, jelly.group) };
    }
    function inked(px) { for (let i = 3; i < px.length; i += 16) if (px[i] > 8) return true; return false; }
    function snapScene(g, obj, f, w, h) {
        const T = g.T, R = g.R, scene = new T.Scene(); scene.add(obj);
        /* a soft light, so any lit part of her (her little things) shows its colour instead of a flat grey disc */
        const amb = new T.AmbientLight(0xffffff, 1.1), sun = new T.DirectionalLight(0xffffff, 0.9); sun.position.set(0.4, 1, 1); scene.add(amb); scene.add(sun);
        const cam = new T.OrthographicCamera(f.l, f.r, f.t, f.b, 0.01, 100); cam.position.set(0, 0, 20); cam.lookAt(0, 0, 0);
        const tries = R.capabilities && R.capabilities.isWebGL2 ? [4, 0] : [0];
        let px = null;
        for (const samples of tries) {
            const rt = new T.WebGLRenderTarget(w, h, { depthBuffer: false, samples });
            const prevT = R.getRenderTarget(), prevC = new T.Color(), prevA = R.getClearAlpha(), prevAuto = R.autoClear; R.getClearColor(prevC);
            try {
                R.setRenderTarget(rt); R.setClearColor(0x000000, 0); R.autoClear = true; R.clear(true, true, true); R.render(scene, cam);
                px = new Uint8Array(w * h * 4); R.readRenderTargetPixels(rt, 0, 0, w, h, px);
            } catch (e) { px = null; } finally { R.setRenderTarget(prevT); R.setClearColor(prevC, prevA); R.autoClear = prevAuto; rt.dispose(); }
            if (px && inked(px)) break;
            px = null;
        }
        scene.remove(obj); scene.remove(amb); scene.remove(sun);
        if (!px) return null;   /* nothing drawn (lost context): the caller uses the companion picture */
        const P = W.LowiPortrait, un = P && P.unpremultiply ? P.unpremultiply : unpremultiply;
        const cv = D.createElement('canvas'); cv.width = w; cv.height = h;
        cv.getContext('2d').putImageData(new ImageData(un(px, w, h), w, h), 0, 0);
        return cv;
    }
    /* one form as a picture. o: { sign, look, art: { w, h } (card units), fig (her height in card units) } draws her on the size
       ladder at 1.2 px per unit; without art: o.w x o.h pixels, framed to fit (o.pad). -> { canvas, frame } or null */
    function shot(form, o) {
        o = o || {}; const g = gl(); if (!g) return null;
        const ladder = !!(o.art && o.fig), w = ladder ? Math.round(o.art.w * SC) : Math.max(16, Math.round(+o.w || 400)), h = ladder ? Math.round(o.art.h * SC) : Math.max(16, Math.round(+o.h || 500));
        let b = null;
        try { b = body(g, form, o); const f = o.frame || (ladder ? frameFor(b.box, o.art, o.fig) : fitBox(b.box, w / h, o.pad)); const canvas = snapScene(g, b.jelly.group, f, w, h); return canvas ? { canvas, frame: f, box: b.box } : null; }
        catch (e) { return null; } finally { if (b) { try { b.jelly.dispose(); } catch (e) { } } }
    }
    /* the evolution moment: the old and the new form in ONE frame (each at its size on Home), so the new one is clearly bigger.
       A new form is always drawn at least o.grow (1.45) times as tall as the one before, even where two forms sit at about the same
       size on Home (growTall). 15 Dec 2026, third round: 1.45 (was 1.35), so the jump you SEE stays at least 1.3x while the old form
       swells a little as she charges and her faint tentacle tips are not counted. */
    function pair(from, to, o) {
        o = Object.assign({ home: true, grow: 1.45 }, o || {}); const g = gl(); if (!g) return null;
        const w = Math.max(16, Math.round(+o.w || 400)), h = Math.max(16, Math.round(+o.h || 500));
        const tl = growTall(tallOf(from), tallOf(to), to > from ? o.grow : 1);
        let a = null, b = null;
        try {
            a = body(g, from, Object.assign({}, o, { tall: tl[0] })); b = body(g, to, Object.assign({}, o, { tall: tl[1] }));
            const f = fitBox(unionBox(a.box, b.box), w / h, o.pad == null ? 0.06 : o.pad);
            const ca = snapScene(g, a.jelly.group, f, w, h), cb = snapScene(g, b.jelly.group, f, w, h);
            const fh = f.t - f.b;
            return ca && cb ? { a: ca, b: cb, frame: f, ha: a.box.max[1] - a.box.min[1], hb: b.box.max[1] - b.box.min[1], ka: (a.box.max[1] - a.box.min[1]) / fh, kb: (b.box.max[1] - b.box.min[1]) / fh } : null;
        } catch (e) { return null; } finally { [a, b].forEach(x => { if (x) { try { x.jelly.dispose(); } catch (e) { } } }); }
    }

    /* ---------- without 3D: the companion picture (companion-portrait.js), else the form art as a clean standalone SVG ----------
       The path art leans on page CSS (face variants hidden with display:none, var() colours), and an <img> of an SVG sees none of it,
       so the art is mounted off screen once and every visible part gets its computed paint written inline. */
    const PAINT = ['fill', 'stroke', 'stroke-width', 'opacity', 'fill-opacity', 'stroke-opacity', 'stroke-linecap', 'stroke-linejoin', 'stroke-dasharray', 'stop-color', 'stop-opacity', 'mix-blend-mode'];
    function cleanSVG(html) {
        const host = D.createElement('div');
        host.setAttribute('aria-hidden', 'true');
        host.style.cssText = 'position:fixed;left:-10000px;top:0;width:320px;height:360px;overflow:hidden;pointer-events:none;contain:strict';
        host.innerHTML = html;
        D.body.appendChild(host);
        try {
            const svg = host.querySelector('svg');
            if (!svg) return '';
            const clone = svg.cloneNode(true), a = [svg].concat([].slice.call(svg.querySelectorAll('*'))), b = [clone].concat([].slice.call(clone.querySelectorAll('*'))), drop = [];
            for (let k = 0; k < a.length; k++) {
                const el = a[k], cl = b[k];
                if (!cl || !el) continue;
                /* WebKit refuses the whole image on one bad attribute name (the art ships a stray =""): keep only clean names */
                [].slice.call(cl.attributes).forEach(at => { if (!/^[a-zA-Z_][\w:.-]*$/.test(at.name) || /^on/i.test(at.name)) cl.removeAttribute(at.name); });
                if (/^(script|foreignObject|animate|animateTransform|animateMotion|set)$/i.test(el.tagName)) { drop.push(cl); continue; }
                const cs = W.getComputedStyle(el);
                if (k > 0 && (cs.display === 'none' || cs.visibility === 'hidden')) { drop.push(cl); continue; }
                if (/^(defs|title|desc|clipPath|mask|linearGradient|radialGradient|pattern|filter|symbol|metadata)$/i.test(el.tagName) && !/stop/i.test(el.tagName)) continue;
                let st = '';
                PAINT.forEach(p => { const v = cs.getPropertyValue(p); if (v && v !== 'normal' && !(p === 'mix-blend-mode')) st += p + ':' + v + ';'; });
                if (!el.hasAttribute('transform') && k > 0 && cs.transform && cs.transform !== 'none') st += 'transform:' + cs.transform + ';transform-origin:' + cs.transformOrigin + ';transform-box:' + (cs.transformBox || 'view-box') + ';';
                cl.setAttribute('style', st);
                cl.removeAttribute('class');
            }
            drop.forEach(n => n.parentNode && n.parentNode.removeChild(n));
            clone.removeAttribute('class');
            clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
            if (!clone.getAttribute('viewBox')) { const r = svg.getBBox ? svg.getBBox() : null; if (r && r.width) clone.setAttribute('viewBox', [r.x, r.y, r.width, r.height].join(' ')); }
            clone.setAttribute('width', '600'); clone.setAttribute('height', '600');
            clone.setAttribute('preserveAspectRatio', 'xMidYMid meet');
            return new W.XMLSerializer().serializeToString(clone);
        } catch (e) { return ''; }
        finally { host.remove(); }
    }
    function loadImg(src) { return new Promise(res => { const im = new Image(); im.decoding = 'async'; im.onload = () => res(im); im.onerror = () => res(null); im.src = src; }); }
    async function artLater(f, d) {
        try {
            const P = W.LowiPortrait;
            if (P && P.snap && P.keyOf) { const s = P.snap(P.keyOf(f.i, d.sign || '', d.look || '')); if (s) { const im = await loadImg(s); if (im) return im; } }
        } catch (e) { }
        if (!f.reached) return null;   /* a sealed form shows no painted art: its outline comes from 3D or its picture, else "?" */
        let html = ''; try { html = d.art ? d.art(f.i) : ''; } catch (e) { html = ''; }
        if (!html) return null;
        const svg = cleanSVG(html);
        return svg ? loadImg('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)) : null;
    }

    /* ---------- drawing the card (900 x 1260 units, drawn at 1.2x: a 1080 x 1512 picture) ---------- */
    const FONT = '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, system-ui, sans-serif';
    const GLYPH = '"Apple Symbols", "Segoe UI Symbol", "Noto Sans Symbols 2", "Noto Sans Symbols", "DejaVu Sans", ' + FONT;
    function rr(x, c, y, w, h, r) { x.beginPath(); x.moveTo(c + r, y); x.arcTo(c + w, y, c + w, y + h, r); x.arcTo(c + w, y + h, c, y + h, r); x.arcTo(c, y + h, c, y, r); x.arcTo(c, y, c + w, y, r); x.closePath(); }
    function fit(x, txt, max, size, weight, font) { let s = size; do { x.font = weight + ' ' + s + 'px ' + (font || FONT); if (x.measureText(txt).width <= max) break; s -= 2; } while (s > 16); return s; }
    function wrap(x, txt, max, lines) {
        const words = String(txt).split(/\s+/), out = []; let cur = '';
        words.forEach(w => { const t = cur ? cur + ' ' + w : w; if (x.measureText(t).width <= max || !cur) cur = t; else { out.push(cur); cur = w; } });
        if (cur) out.push(cur);
        if (out.length > lines) { const keep = out.slice(0, lines); let l = keep[lines - 1]; while (l && x.measureText(l + '…').width > max) l = l.slice(0, -1); keep[lines - 1] = l + '…'; return keep; }
        return out;
    }
    function spaced(x, px) { try { x.letterSpacing = px + 'px'; } catch (e) { } }
    /* her colour, faint: the colour itself solid (or fading to clear) and the strength in globalAlpha. The Dark look (true-black.js)
       turns faint blue-green paint grey, a solid bright colour never: so her tints stay hers in every theme. */
    function ga(x, a, paint) { const g0 = x.globalAlpha; x.globalAlpha = g0 * a; try { paint(); } finally { x.globalAlpha = g0; } }
    const clear = c => rgba(c, 0);
    function star(x, cx, cy, r, col) {   /* a four-point holo star */
        x.fillStyle = col; x.beginPath();
        for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 - Math.PI / 2, rad = k % 2 ? r * 0.28 : r; x.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad); }
        x.closePath(); x.fill();
    }
    /* foil: the frame's metal, a light band, a rainbow sheen from holo on, holo stars on gold */
    function foil(x, fr, X, Y, w, h, r) {
        const g = x.createLinearGradient(X, Y, X + w, Y + h);
        fr.c.forEach((c, k) => g.addColorStop(k / (fr.c.length - 1), c));
        x.fillStyle = g; rr(x, X, Y, w, h, r); x.fill();
        x.save(); rr(x, X, Y, w, h, r); x.clip();
        if (fr.tier !== 'sign') {
            const rb = x.createLinearGradient(X, Y + h, X + w, Y);
            ['#ff6b8b', '#ffd36b', '#7dffb0', '#6bd8ff', '#b28bff', '#ff6bd5', '#ffd36b'].forEach((c, k, a) => rb.addColorStop(k / (a.length - 1), c));
            x.globalCompositeOperation = 'overlay'; x.fillStyle = rb; ga(x, fr.tier === 'holo' ? 0.42 : 0.24, () => x.fillRect(X, Y, w, h)); x.globalCompositeOperation = 'source-over';
            /* her own colours stay in it: a soft wash of main and accent over the metal */
            const sw = x.createLinearGradient(X, Y, X + w, Y + h); sw.addColorStop(0, fr.a); sw.addColorStop(1, fr.b);
            x.fillStyle = sw; ga(x, fr.tier === 'gold' ? 0.16 : 0.3, () => x.fillRect(X, Y, w, h));
        }
        const band = x.createLinearGradient(X, Y, X + w, Y + h);
        band.addColorStop(0.28, 'rgba(255,255,255,0)'); band.addColorStop(0.4, 'rgba(255,255,255,.42)'); band.addColorStop(0.47, 'rgba(255,255,255,0)');
        band.addColorStop(0.62, 'rgba(255,255,255,0)'); band.addColorStop(0.68, 'rgba(255,255,255,.22)'); band.addColorStop(0.74, 'rgba(255,255,255,0)');
        x.fillStyle = band; x.fillRect(X, Y, w, h);
        x.restore();
    }
    function stars(x, fr, n, box, seed, col) {   /* fixed places: the same card always looks the same */
        let s = seed | 0 || 7; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
        for (let k = 0; k < n; k++) { const px = box.x + rnd() * box.w, py = box.y + rnd() * box.h, r = 6 + rnd() * 12; star(x, px, py, r, col || (k % 3 ? 'rgba(255,255,255,.85)' : rgba(k % 2 ? fr.a : fr.b, 0.95))); }
    }
    /* her sign's stars, faint, in a box (behind her, never over her: she is drawn after this) */
    function sky(x, fr, pts, box, alpha) {
        if (!pts.length) return;
        const s = Math.min(box.w, box.h), ox = box.x + (box.w - s) / 2, oy = box.y + (box.h - s) / 2, P = pts.map(p => [ox + p[0] * s, oy + p[1] * s]);
        x.save(); x.lineCap = 'round'; x.lineJoin = 'round';
        x.strokeStyle = mix(fr.a, '#ffffff', 0.35); x.lineWidth = Math.max(2, s / 170);
        x.beginPath(); P.forEach((p, k) => { if (k) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); }); ga(x, 0.32 * alpha, () => x.stroke());
        const seen = new Set();
        P.forEach(p => { const key = Math.round(p[0]) + ',' + Math.round(p[1]); if (seen.has(key)) return; seen.add(key);
            x.shadowColor = fr.a; x.shadowBlur = s / 30; x.fillStyle = rgba('#ffffff', 0.78 * alpha); x.beginPath(); x.arc(p[0], p[1], Math.max(3.5, s / 95), 0, 6.3); x.fill(); });
        x.restore();
    }
    /* the outer frame: the foil (sign, holo, gold), holo stars on the gold band, black under her world */
    function frameCard(x, fr, back) {
        const f2 = back ? Object.assign({}, fr, { tier: 'sign', c: [mix(fr.a, '#ffffff', 0.1), mix(fr.b, '#000000', 0.25), mix(fr.a, '#000000', 0.35), mix(fr.b, '#ffffff', 0.1)] }) : fr;
        foil(x, f2, 0, 0, CW, CH, 54);
        if (fr.tier === 'gold' && !back) {   /* holo stars on the gold band only (never on her) */
            x.save(); x.beginPath(); x.rect(0, 0, CW, 24); x.rect(0, CH - 24, CW, 24); x.rect(0, 0, 24, CH); x.rect(CW - 24, 0, 24, CH); x.clip();
            stars(x, fr, 40, { x: 0, y: 0, w: CW, h: CH }, 11); x.restore();
        }
        rr(x, 24, 24, CW - 48, CH - 48, 36); x.fillStyle = '#000'; x.fill();
    }
    function gem(x, cx, cy, r, fr, glyph) {
        const ring = x.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
        fr.c.forEach((c, k) => ring.addColorStop(k / (fr.c.length - 1), c));
        x.fillStyle = ring; x.beginPath(); x.arc(cx, cy, r, 0, 6.2832); x.fill();
        const core = x.createRadialGradient(cx - r * 0.3, cy - r * 0.35, 2, cx, cy, r * 0.86);
        core.addColorStop(0, mix(fr.a, '#ffffff', 0.35)); core.addColorStop(0.55, fr.a); core.addColorStop(1, mix(fr.b, '#000000', 0.35));
        x.fillStyle = core; x.beginPath(); x.arc(cx, cy, r * 0.84, 0, 6.2832); x.fill();
        x.fillStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.ellipse(cx - r * 0.28, cy - r * 0.4, r * 0.3, r * 0.14, -0.6, 0, 6.2832); x.fill();
        x.save(); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 ' + Math.round(r * 1.02) + 'px ' + GLYPH;
        x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = 8; x.fillStyle = '#ffffff'; x.fillText(String(glyph || '✦') + '︎', cx, cy + r * 0.04); x.restore();
    }
    function panel(x, fr, X, Y, w, h, r) { rr(x, X, Y, w, h, r); x.fillStyle = 'rgba(0,0,0,.5)'; x.fill(); x.fillStyle = fr.a; ga(x, DEEP.panel, () => x.fill()); x.lineWidth = 2; x.strokeStyle = rgba(fr.a, 0.42); x.stroke(); }
    /* where her picture sits in its window: the 3D picture is already framed on the ladder (the whole window); a stand-in picture is
       drawn at the ladder height, centred */
    function figRect(art, A, fig) {
        const aw = art.naturalWidth || art.width, ah = art.naturalHeight || art.height;
        if (art.__ladder) return { x: A.x, y: A.y, w: A.w, h: A.h };
        const s = Math.min((fig * 1.12) / ah, (A.w * 0.94) / aw, (A.h * 0.98) / ah), dw = aw * s, dh = ah * s;
        return { x: A.x + (A.w - dw) / 2, y: A.y + (A.h - dh) / 2, w: dw, h: dh };
    }
    /* her outline, solid and a little wider than her (her body is see-through glass): the stars and bubbles of her world are cut out of
       it, so they are always behind her and never show through her. null where the picture cannot be read */
    function cutOf(art) {
        try {
            const aw = art.naturalWidth || art.width, ah = art.naturalHeight || art.height, w = Math.max(8, Math.round(aw / 2)), h = Math.max(8, Math.round(ah / 2));
            const c = D.createElement('canvas'); c.width = w; c.height = h; const y = c.getContext('2d'); y.drawImage(art, 0, 0, w, h);
            const im = y.getImageData(0, 0, w, h), d = im.data; for (let i = 0; i < d.length; i += 4) { const on = d[i + 3] > 10; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = on ? 255 : 0; } y.putImageData(im, 0, 0);
            const o = D.createElement('canvas'); o.width = w; o.height = h; const z = o.getContext('2d'), g = Math.max(2, Math.round(Math.min(w, h) / 60));
            for (let k = 0; k < 12; k++) { const q = k * Math.PI / 6; z.drawImage(c, Math.cos(q) * g, Math.sin(q) * g); }
            z.drawImage(c, 0, 0); return o;
        } catch (e) { return null; }
    }
    /* fixed little random numbers: the same card always looks the same */
    function rng(seed) { let s = (seed | 0) % 2147483647 || 7; if (s < 0) s += 2147483646; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
    function hashOf(t) { let h = 7; String(t || '').split('').forEach(c => { h = (h * 31 + c.charCodeAt(0)) % 2147483647; }); return h; }
    /* light falling into her water from above, in her shine colour */
    function rays(x, sh, seed) {
        const r = rng(seed + 3), ox = CW * (0.36 + r() * 0.28), oy = -320, L = 1700;
        x.save(); x.globalCompositeOperation = 'screen';
        for (let k = 0; k < 7; k++) {
            const a = Math.PI / 2 + (k - 3) * 0.16 + (r() - 0.5) * 0.08, wdt = 0.03 + r() * 0.05;
            const g = x.createLinearGradient(0, 0, 0, CH * 0.82); g.addColorStop(0, sh); g.addColorStop(0.55, rgba(sh, 0.4)); g.addColorStop(1, clear(sh));
            x.fillStyle = g; x.beginPath(); x.moveTo(ox, oy);
            x.lineTo(ox + Math.cos(a - wdt) * L, oy + Math.sin(a - wdt) * L); x.lineTo(ox + Math.cos(a + wdt) * L, oy + Math.sin(a + wdt) * L); x.closePath();
            ga(x, 0.1 + r() * 0.1, () => x.fill());
        }
        x.restore();
    }
    /* her world, full bleed behind her (third round): deep water of her main colour, her accent glowing up from the floor, light from
       above in her shine colour, a glow of her colour behind her. Her constellation, bubbles in her accent and sparkles go on their
       own layer, cut out round her, so nothing is ever drawn on her. fig = where she is ({ x, y, w, h }, card units) or null. */
    function world(x, fr, sign, o) {
        o = o || {}; const X0 = 24, Y0 = 24, WW = CW - 48, HH = CH - 48, sh = fr.neutral ? '#f0ece4' : shineOf(sign), seed = (o.seed | 0) + 1;
        x.save(); rr(x, X0, Y0, WW, HH, 36); x.clip();
        x.fillStyle = '#000'; x.fillRect(X0, Y0, WW, HH);
        const g = x.createLinearGradient(0, Y0, 0, Y0 + HH); g.addColorStop(0, fr.a); g.addColorStop(0.55, rgba(fr.a, 0.6)); g.addColorStop(1, rgba(fr.a, 0.34));
        x.fillStyle = g; ga(x, 0.5, () => x.fillRect(X0, Y0, WW, HH));
        const fl = x.createRadialGradient(CW / 2, CH + 120, 40, CW / 2, CH + 120, 820); fl.addColorStop(0, fr.b); fl.addColorStop(1, clear(fr.b));
        x.fillStyle = fl; ga(x, 0.5, () => x.fillRect(X0, Y0, WW, HH));
        const hz = x.createRadialGradient(CW * 0.5, Y0 - 160, 20, CW * 0.5, Y0 - 160, 760); hz.addColorStop(0, sh); hz.addColorStop(1, clear(sh));
        x.fillStyle = hz; ga(x, 0.5, () => x.fillRect(X0, Y0, WW, HH));
        rays(x, sh, seed);
        const f = o.fig || { x: ART.x + ART.w * 0.2, y: ART.y + ART.h * 0.1, w: ART.w * 0.6, h: ART.h * 0.8 };
        const cx = f.x + f.w / 2, cy = f.y + f.h * 0.42, R = Math.max(f.w, f.h) * 0.66;
        const gg = x.createRadialGradient(cx, cy, 10, cx, cy, R); gg.addColorStop(0, fr.a); gg.addColorStop(0.5, rgba(fr.a, 0.32)); gg.addColorStop(1, clear(fr.a));
        x.fillStyle = gg; ga(x, 0.6, () => x.fillRect(X0, Y0, WW, HH));
        /* her stars, bubbles and sparkles: one layer, cut out round her */
        const L = D.createElement('canvas'); L.width = Math.round(WW * SC); L.height = Math.round(HH * SC);
        const y = L.getContext('2d');
        if (y) {
            y.setTransform(SC, 0, 0, SC, -X0 * SC, -Y0 * SC);
            const pts = constellation(sign), box = o.sky || { x: ART.x + 40, y: ART.y + 20, w: ART.w - 80, h: ART.h - 40 };
            if (pts.length) sky(y, fr, pts, box, o.back ? 0.5 : 1);
            const r = rng(seed * 7 + 11), bc = mix(fr.b, '#ffffff', 0.35);
            for (let k = 0; k < 18; k++) {
                const side = k % 2 ? 1 : -1, br = 5 + Math.pow(r(), 2) * 22, bx = CW / 2 + side * (150 + r() * 270), by = (o.back ? 60 : BAND) + br + 8 + r() * ((o.back ? CH - 120 : PANEL - BAND) - 2 * br - 16);
                y.lineWidth = Math.max(1.5, br / 7); y.strokeStyle = rgba(bc, 0.5 + r() * 0.3); y.fillStyle = rgba(fr.b, 0.1);
                y.beginPath(); y.arc(bx, by, br, 0, 6.2832); y.fill(); y.stroke();
                y.fillStyle = 'rgba(255,255,255,.75)'; y.beginPath(); y.arc(bx - br * 0.35, by - br * 0.35, Math.max(1.2, br * 0.18), 0, 6.2832); y.fill();
            }
            const n = fr.tier === 'sign' ? 14 : 24;
            for (let k = 0; k < n; k++) { const px = X0 + 20 + r() * (WW - 40), py = (o.back ? Y0 + 20 : BAND + 10) + r() * ((o.back ? HH - 40 : PANEL - BAND - 20)); y.fillStyle = rgba(k % 2 ? mix(fr.a, '#ffffff', 0.45) : '#ffffff', 0.35 + r() * 0.4); y.beginPath(); y.arc(px, py, 1.6 + r() * 2.6, 0, 6.2832); y.fill(); }
            if (fr.tier !== 'sign') for (let k = 0; k < (fr.tier === 'gold' ? 12 : 7); k++) star(y, X0 + 30 + r() * (WW - 60), BAND + 20 + r() * (PANEL - BAND - 40), 8 + r() * 9, rgba(fr.tier === 'gold' ? mix(fr.a, '#fff2c0', 0.55) : mix(fr.a, '#ffffff', 0.6), 0.85));
            const cut = o.art && o.rect ? cutOf(o.art) : null;
            if (cut) { y.globalCompositeOperation = 'destination-out'; y.drawImage(cut, o.rect.x, o.rect.y, o.rect.w, o.rect.h); y.globalCompositeOperation = 'source-over'; }
            x.drawImage(L, X0, Y0, WW, HH);
        }
        x.restore();
    }
    /* glass over her world: a band at the top for her name and level, a panel at the bottom for her words and numbers */
    function glass(x, fr, Y, H, down) {
        x.save(); rr(x, 24, 24, CW - 48, CH - 48, 36); x.clip();
        const g = x.createLinearGradient(0, Y, 0, Y + H); g.addColorStop(0, down ? 'rgba(0,0,0,.30)' : 'rgba(0,0,0,.62)'); g.addColorStop(1, down ? 'rgba(0,0,0,.66)' : 'rgba(0,0,0,.34)');
        x.fillStyle = g; x.fillRect(24, Y, CW - 48, H); x.fillStyle = fr.a; ga(x, 0.08, () => x.fillRect(24, Y, CW - 48, H));
        x.restore();
        x.lineWidth = 2.5; x.strokeStyle = rgba(fr.tier === 'sign' ? fr.sc : fr.ink, 0.75); x.beginPath(); x.moveTo(40, down ? Y : Y + H); x.lineTo(CW - 40, down ? Y : Y + H); x.stroke();
    }
    function figure(x, art, A, fig) {
        if (!art) return;
        const r = figRect(art, A, fig); x.drawImage(art, r.x, r.y, r.w, r.h);
    }
    /* the top band: the form's name and her name on the left; her level big on the right (like a trading card's HP, small "LV"),
       under it her type: her sign's glyph in a gem and her element ("♌ Fire") */
    function header(x, t, fr) {
        x.textBaseline = 'alphabetic';
        const R = CW - 56;
        x.font = '800 84px ' + FONT; const nw = x.measureText(t.lv).width; x.textAlign = 'right'; x.fillStyle = '#ffffff';
        x.save(); x.shadowColor = fr.a; x.shadowBlur = 18; x.fillText(t.lv, R, 102); x.restore();
        x.font = '800 26px ' + FONT; x.fillStyle = fr.sc; spaced(x, 2); x.fillText(t.lvK, R - nw - 10, 100); const kw = x.measureText(t.lvK).width + 4; spaced(x, 0);
        fit(x, t.type.text, 330, 26, '700'); const tw = x.measureText(t.type.text).width; x.fillStyle = 'rgba(255,255,255,.92)'; x.fillText(t.type.text, R, 148);
        const gx = R - tw - 32; gem(x, gx, 139, 21, fr, t.type.glyph);
        x.textAlign = 'left';
        const tmax = R - nw - kw - 44 - 56; fit(x, t.title, tmax, 54, '800'); x.fillStyle = '#ffffff'; x.fillText(wrap(x, t.title, tmax, 1)[0], 56, 94);
        x.font = '600 27px ' + FONT; x.fillStyle = 'rgba(255,255,255,.86)';
        const omax = gx - 21 - 28 - 56 - (t.now ? 120 : 0), ow = wrap(x, t.owner, Math.max(120, omax), 1)[0]; x.fillText(ow, 56, 148);
        if (t.now) {   /* "Now" beside her name, never over her */
            const w0 = x.measureText(ow).width; x.font = '800 19px ' + FONT; const cw = x.measureText(t.now).width + 28, cx0 = 56 + w0 + 14;
            x.fillStyle = fr.sc; rr(x, cx0, 148 - 25, cw, 32, 16); x.fill();
            x.fillStyle = '#05070d'; x.textAlign = 'center'; x.fillText(t.now, cx0 + cw / 2, 148 - 2); x.textAlign = 'left';
        }
    }
    function statTiles(x, t, fr, y, h) {
        const n = t.stats.length, gap = 12, cw = (CW - 112 - gap * (n - 1)) / n;
        t.stats.forEach((s, k) => {
            const cx = 56 + k * (cw + gap);
            panel(x, fr, cx, y, cw, h, 18);
            x.textAlign = 'center'; fit(x, s[1], cw - 24, 32, '800'); x.fillStyle = '#ffffff'; x.fillText(s[1], cx + cw / 2, y + 36);
            fit(x, s[0].toUpperCase(), cw - 20, 15, '700'); x.fillStyle = rgba(fr.sc, 0.95); spaced(x, 1.5); x.fillText(s[0].toUpperCase(), cx + cw / 2, y + 57); spaced(x, 0);
        });
    }
    function number(x, t, fr, y) { x.textBaseline = 'alphabetic'; x.font = '800 25px ' + FONT; x.fillStyle = fr.sc; x.textAlign = 'right'; x.fillText('No. ' + t.no, CW - 56, y); }
    /* the last line: LOWiSPIKE, her power (one pip per form, filled up to this one, in her colour on every tier) and No. 03/06 */
    function footer(x, t, fr, pipsToo) {
        const y = CH - 52;
        x.textBaseline = 'alphabetic';
        x.font = '800 22px ' + FONT; x.fillStyle = 'rgba(255,255,255,.86)'; x.textAlign = 'left';
        spaced(x, 4); x.fillText('LOWiSPIKE', 56, y); spaced(x, 0);
        number(x, t, fr, y);
        if (!pipsToo) return;
        const pips = t.tot || 10, gp = 30;
        x.font = '800 17px ' + FONT; spaced(x, 2); const lw = x.measureText(t.powerK.toUpperCase()).width; const total = lw + 18 + gp * (pips - 1) + 24, x0 = CW / 2 - total / 2 + 6;
        x.textAlign = 'left'; x.fillStyle = 'rgba(255,255,255,.8)'; x.fillText(t.powerK.toUpperCase(), x0, y); spaced(x, 0);
        const px0 = x0 + lw + 30;
        for (let k = 0; k < pips; k++) {
            x.beginPath(); x.arc(px0 + k * gp, y - 7, 11, 0, 6.3);
            if (k < t.power) { x.save(); x.shadowColor = fr.a; x.shadowBlur = 10; x.fillStyle = fr.sc; x.fill(); x.restore(); } else { x.lineWidth = 2.5; x.strokeStyle = rgba(fr.sc, 0.45); x.stroke(); }
        }
    }
    /* where she is drawn on her card (card units), for her glow and the cut-out of her world */
    function herRect(art, A, fig) {
        if (!art) return null;
        if (art.__fig) return art.__fig;
        return figRect(art, A, fig);
    }
    function drawFront(x, t, fr, art, lay, sign) {
        frameCard(x, fr, false);
        const A = lay.art, fig = herRect(art, A, lay.fig);
        world(x, fr, sign, { art, rect: art ? figRect(art, A, lay.fig) : null, fig, seed: lay.i * 13 + hashOf(sign) });
        figure(x, art, A, lay.fig);
        glass(x, fr, 24, lay.band - 24, false);
        glass(x, fr, lay.panel, CH - 24 - lay.panel, true);
        header(x, t, fr);
        /* under her: what she looks like in this form (DESC, the same words as her page and the evolution) and her own details */
        x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.fillStyle = '#ffffff';
        const max = CW - 112; fit(x, t.desc || t.grew, max, 32, '800'); x.fillText(wrap(x, t.desc || t.grew, max, 1)[0], 56, lay.desc);
        let sy = lay.stats;
        if (t.details) {
            x.fillStyle = mix(fr.sc, '#ffffff', 0.35);
            const s0 = fit(x, t.details, max, 25, '600');
            if (s0 >= 21) x.fillText(t.details, 56, lay.details);
            else { x.font = '600 22px ' + FONT; wrap(x, t.details, max, 2).forEach((l, k) => x.fillText(l, 56, lay.details - 4 + k * 28)); sy += 20; }
        }
        statTiles(x, t, fr, sy, lay.statsH);
        footer(x, t, fr, true);
    }
    /* a sealed form: a card back in her world, her constellation as its pattern and that form's own outline glowing in the middle */
    function silhouette(x, src, fr, box, fig) {
        if (!src) return false;
        const aw = src.width || src.naturalWidth, ah = src.height || src.naturalHeight; if (!aw || !ah) return false;
        const c = D.createElement('canvas'); c.width = aw; c.height = ah; const y = c.getContext('2d'); if (!y) return false;
        y.drawImage(src, 0, 0); y.globalCompositeOperation = 'source-in'; y.fillStyle = mix(fr.a, '#ffffff', 0.2); y.fillRect(0, 0, aw, ah);
        let dx = box.x, dy = box.y, dw = box.w, dh = box.h;
        if (!src.__ladder) { const s = Math.min((fig * 1.12) / ah, (box.w * 0.94) / aw, box.h / ah); dw = aw * s; dh = ah * s; dx = box.x + (box.w - dw) / 2; dy = box.y + (box.h - dh) / 2; }
        x.save(); x.shadowColor = fr.a; x.shadowBlur = 46; x.globalAlpha = 0.62; x.drawImage(c, dx, dy, dw, dh);
        x.shadowBlur = 14; x.globalAlpha = 0.35; x.drawImage(c, dx, dy, dw, dh); x.restore();
        return true;
    }
    function drawBack(x, t, fr, art, i, sign) {
        frameCard(x, fr, true);
        world(x, fr, sign, { back: true, seed: 101 + i * 7 + hashOf(sign), fig: { x: BACK.x + 60, y: BACK.y, w: BACK.w - 120, h: BACK.h }, sky: { x: 60, y: 60, w: CW - 120, h: CH - 120 } });
        x.save(); rr(x, 34, 34, CW - 68, CH - 68, 30); x.clip();
        x.strokeStyle = fr.a; x.lineWidth = 2;
        ga(x, 0.12, () => { for (let r = 80; r < 900; r += 56) { x.beginPath(); x.arc(CW / 2, BACK.y + BACK.h / 2, r, 0, 6.3); x.stroke(); } });
        x.restore();
        glass(x, fr, 24, BACK.y - 30 - 24, false);
        glass(x, fr, BACK.y + BACK.h + 14, CH - 24 - (BACK.y + BACK.h + 14), true);
        if (!silhouette(x, art, fr, BACK, backFig(i))) {
            x.fillStyle = 'rgba(255,255,255,.94)'; x.font = '800 200px ' + FONT; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('?', CW / 2, BACK.y + BACK.h / 2);
        }
        x.textBaseline = 'alphabetic'; x.textAlign = 'center';
        x.font = '800 22px ' + FONT; x.fillStyle = fr.sc; spaced(x, 3); x.fillText(t.kicker.toUpperCase(), CW / 2, 84); spaced(x, 0);
        x.font = '800 60px ' + FONT; x.fillStyle = '#ffffff'; x.fillText(t.title, CW / 2, 152);
        fit(x, t.owner, CW - 200, 28, '600'); x.fillStyle = 'rgba(255,255,255,.8)'; x.fillText(t.owner, CW / 2, 196);
        const ly = BACK.y + BACK.h + 72;
        fit(x, t.line1, CW - 160, 40, '800'); x.fillStyle = '#ffffff'; x.fillText(t.line1, CW / 2, ly);
        fit(x, t.line2, CW - 160, 30, '600'); x.fillStyle = 'rgba(255,255,255,.84)'; x.fillText(t.line2, CW / 2, ly + 48);
        gem(x, CW / 2, ly + 122, 36, Object.assign({}, fr, { c: [fr.a, fr.b, fr.a, fr.b] }), t.sign.glyph);
        footer(x, t, fr, false);
    }
    function paint(t, fr, art, cv, i, sign) {
        cv = cv || D.createElement('canvas'); cv.width = Math.round(CW * SC); cv.height = Math.round(CH * SC);
        const x = cv.getContext('2d'); if (!x) return null;
        x.setTransform(SC, 0, 0, SC, 0, 0); x.clearRect(0, 0, CW, CH);
        if (t.locked) drawBack(x, t, fr, art, i, sign); else drawFront(x, t, fr, art, layoutOf(i), sign);
        return cv;
    }
    function toBlob(cv) { return new Promise(res => { try { cv.toBlob(b => res(b), 'image/png'); } catch (e) { res(null); } }); }
    /* one card: drawn NOW (3D art when the world can draw her), then finished (the companion picture without 3D) and turned into a PNG.
       The same canvas becomes the saved picture, so what you see is what you save. */
    const CACHE = new Map();
    function keyOf(f, d) { return JSON.stringify([f.i, f.n, f.lv, f.to, f.name, f.trait, f.xp, f.left, !!f.reached, !!f.current, d.lang, d.owner, d.sign, d.look, d.level, d.xp, d.days, d.total]); }
    function make(f, d) {
        d = d || {}; const k = keyOf(f, d); if (CACHE.has(k)) return CACHE.get(k);
        const t = cardText(f, d), fr = frameOf(f.i, d.sign), lay = layoutOf(f.i);
        let art = null;
        const s = f.reached ? shot(f.i, { sign: d.sign, look: d.look, art: lay.art, fig: lay.fig }) : shot(f.i, { sign: d.sign, look: d.look, art: BACK, fig: backFig(f.i) });
        if (s && s.canvas) {
            art = s.canvas; art.__ladder = true;
            /* where her body is on the card (card units): her glow is centred on it, and her share of the window can be measured */
            const fb = s.frame, bx = s.box, A = f.reached ? lay.art : BACK;
            if (fb && bx && fb.s > 0) art.__fig = { x: A.x + (bx.min[0] - fb.l) * fb.s, y: A.y + (fb.t - bx.max[1]) * fb.s, w: (bx.max[0] - bx.min[0]) * fb.s, h: (bx.max[1] - bx.min[1]) * fb.s, share: (bx.max[1] - bx.min[1]) * fb.s / A.h };
        }
        const cv = paint(t, fr, art, null, f.i, d.sign);
        const r = { cv, t, ok: !!art || !f.reached, blob: null, url: '', three: !!art, fig: art && art.__fig ? art.__fig : null };
        r.ready = (async () => {
            if (cv && !art) { const im = await artLater(f, d); if (im) { paint(t, fr, im, cv, f.i, d.sign); r.ok = true; } }
            const blob = cv ? await toBlob(cv) : null;
            if (blob) { r.blob = blob; try { r.url = URL.createObjectURL(blob); } catch (e) { r.url = ''; } }
            return r;
        })();
        CACHE.set(k, r);
        while (CACHE.size > 14) { const old = CACHE.keys().next().value, o = CACHE.get(old); CACHE.delete(old); if (o && o.url && S.cards.indexOf(o) < 0) { try { URL.revokeObjectURL(o.url); } catch (e) { } } }
        return r;
    }
    /* a copy of a card canvas, for a page (the cached one never moves into the page) */
    function copy(cv, w) {
        if (!cv) return null; const c = D.createElement('canvas'); c.width = w ? Math.round(w) : cv.width; c.height = Math.round(c.width * cv.height / cv.width);
        const x = c.getContext('2d'); if (x) { x.imageSmoothingQuality = 'high'; x.drawImage(cv, 0, 0, c.width, c.height); } return c;
    }
    /* the card picture for one form, drawn now: { canvas (a copy), alt, ready } */
    function cardFor(f, d, w) { try { const r = make(f, d); return r && r.cv ? { canvas: copy(r.cv, w), alt: r.t.alt, ready: r.ready, three: r.three, fig: r.fig, again: () => copy(r.cv, w) } : null; } catch (e) { return null; } }
    /* kept for old callers: the finished picture as a blob */
    async function render(f, d) { const r = make(f, d || {}); await r.ready; return r.blob ? { blob: r.blob, url: r.url, t: r.t, ok: r.ok } : null; }

    /* ---------- the viewer ----------
       15 Dec 2026 (the owner: "the card is only 278 px wide ... the arrows cover the frame"): the card is about 92% of the screen wide,
       the arrows sit UNDER it on either side of "Form 2 of 6", Save under that; nothing overlaps the card. */
    const S = { ov: null, d: null, i: 0, busy: false, back: null, tok: 0, cards: [], tilt: null };
    const L = (en, de, es) => [en, de, es][li(S.d && S.d.lang)];
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    function shell() {
        const ov = D.createElement('div'), d = S.d || {}, to = String(d.backTo || '').slice(0, 24), fr = frameOf(0, d.sign);
        ov.className = 'evc-ov';
        ov.style.setProperty('--evc-a', fr.a); ov.style.setProperty('--evc-b', fr.b);
        ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', L('Her card', 'Ihre Karte', 'Su carta'));
        /* Back goes exactly one step: to her page (titled with her name) or, from the evolution moment, to Home where she swims.
           Nov 5 2026 callers without a name still get the old "‹ Look" */
        const lab = to || L('Look', 'Aussehen', 'Aspecto'), aria = to ? L('Back to ' + to, 'Zurück zu ' + to, 'Volver a ' + to) : L('Back to Look', 'Zurück zu Aussehen', 'Volver a Aspecto');
        ov.innerHTML = '<button type="button" class="evc-x evc-back" data-evc="close" data-bx-label="' + esc(lab) + '" aria-label="' + esc(aria) + '">‹ <span>' + esc(lab) + '</span></button>' +
            '<div class="evc-stage"><figure class="evc-card" data-evc="card"><span class="evc-cvh" aria-hidden="true"></span><img class="evc-img" alt="" draggable="false" hidden><span class="evc-shine" aria-hidden="true"></span></figure></div>' +
            '<div class="evc-navrow"><button type="button" class="evc-nav evc-prev" data-evc="prev" aria-label="' + esc(L('Previous form', 'Vorherige Form', 'Forma anterior')) + '">‹</button>' +
            '<p class="evc-pos" aria-live="polite"></p>' +
            '<button type="button" class="evc-nav evc-next" data-evc="next" aria-label="' + esc(L('Next form', 'Nächste Form', 'Forma siguiente')) + '">›</button></div>' +
            '<div class="evc-actions"><button type="button" class="evc-save" data-evc="save">' + esc(L('Save picture', 'Bild speichern', 'Guardar imagen')) + '</button></div>' +
            '<p class="evc-msg" role="status"></p>';
        return ov;
    }
    function msg(t) { const m = S.ov && S.ov.querySelector('.evc-msg'); if (m) m.textContent = t || ''; }
    function show(i, dir) {
        const d = S.d; if (!S.ov || !d) return;
        i = Math.max(0, Math.min(d.forms.length - 1, i | 0)); S.i = i;
        const f = d.forms[i], ov = S.ov, card = ov.querySelector('.evc-card'), img = ov.querySelector('.evc-img'), hold = ov.querySelector('.evc-cvh'), tok = ++S.tok;
        ov.querySelector('.evc-prev').disabled = i <= 0;
        ov.querySelector('.evc-next').disabled = i >= d.forms.length - 1;
        ov.querySelector('.evc-pos').textContent = L('Form ' + (i + 1) + ' of ' + d.forms.length, 'Form ' + (i + 1) + ' von ' + d.forms.length, 'Forma ' + (i + 1) + ' de ' + d.forms.length) + (f.reached ? '' : ' · ' + L('locked', 'gesperrt', 'bloqueada'));
        const save = ov.querySelector('.evc-save');
        save.hidden = !f.reached; msg('');
        /* third round (E-man: "Save goes straight to my photos"): Save is ready only once the picture is, so the share sheet opens
           inside the tap itself (iOS refuses it after a wait) */
        save.disabled = true; save.setAttribute('aria-busy', 'true');
        ov.classList.toggle('evc-sealed', !f.reached);
        card.classList.toggle('evc-locked', !f.reached);
        card.classList.remove('evc-foil-sign', 'evc-foil-holo', 'evc-foil-gold'); if (f.reached) card.classList.add('evc-foil-' + foilOf(f.i));
        card.classList.remove('evc-in-l', 'evc-in-r'); void card.offsetWidth;
        if (dir) card.classList.add(dir > 0 ? 'evc-in-r' : 'evc-in-l');
        let r = null; try { r = make(f, d); } catch (e) { r = null; }
        if (!r || !r.cv) { img.hidden = true; hold.textContent = ''; msg(L('This card could not be drawn here.', 'Diese Karte ließ sich hier nicht zeichnen.', 'No se pudo dibujar esta carta aquí.')); save.hidden = true; return; }
        if (S.cards.indexOf(r) < 0) S.cards.push(r);
        /* the card is on screen at once, already with her picture; the PNG of the same canvas replaces it when it is ready */
        img.hidden = true; img.removeAttribute('src'); hold.textContent = ''; const c = copy(r.cv); if (c) { c.className = 'evc-cv'; hold.appendChild(c); } hold.hidden = false;
        card.setAttribute('aria-label', r.t.alt); card.setAttribute('role', 'img');
        if (r.blob) { save.disabled = false; save.removeAttribute('aria-busy'); }
        r.ready.then(() => {
            if (tok !== S.tok || !S.ov) return;
            save.disabled = !r.blob; save.removeAttribute('aria-busy');
            if (r.url) { img.onload = () => { if (tok !== S.tok) return; img.hidden = false; hold.hidden = true; hold.textContent = ''; }; img.src = r.url; img.alt = r.t.alt; }
            /* the neighbours next, so a swipe shows them at once */
            setTimeout(() => { if (tok !== S.tok || !S.ov) return; [i + 1, i - 1].forEach(k => { if (k >= 0 && k < d.forms.length) { try { const n = make(d.forms[k], d); if (S.cards.indexOf(n) < 0) S.cards.push(n); } catch (e) { } } }); }, 80);
        });
    }
    /* Save: the share sheet (Save Image puts it in Photos) opened straight from the tap, the picture already made (no wait before
       navigator.share, which iOS refuses after an await); else the picture to hold (touch), else a download of the same PNG */
    function saveCard() {
        const d = S.d, f = d && d.forms[S.i];
        if (!f || !f.reached || S.busy) return;
        let r = null; try { r = make(f, d); } catch (e) { r = null; }
        if (!r) return;
        if (!r.blob) { msg(L('One moment, the picture is almost ready.', 'Einen Moment, das Bild ist gleich fertig.', 'Un momento, la imagen casi está lista.')); return; }
        const name = fileName(f, d.owner), file = (() => { try { return new File([r.blob], name, { type: 'image/png' }); } catch (e) { return null; } })();
        const hold = () => {
            const touch = (W.matchMedia && W.matchMedia('(pointer: coarse)').matches) || /iPhone|iPad|iPod|Android/i.test(navigator.userAgent || '');
            if (touch) { msg(L('Press and hold the card, then tap Save to Photos.', 'Halte die Karte gedrückt und tippe auf „In Fotos sichern“.', 'Mantén pulsada la carta y toca Guardar en Fotos.')); return; }
            const a = D.createElement('a'); a.href = r.url; a.download = name; D.body.appendChild(a); a.click(); a.remove();
            msg(L('Card saved as ' + name, 'Karte gespeichert als ' + name, 'Carta guardada como ' + name));
        };
        let can = false; try { can = !!(file && navigator.canShare && navigator.share && navigator.canShare({ files: [file] })); } catch (e) { can = false; }
        if (can) {
            S.busy = true;
            let p = null; try { p = navigator.share({ files: [file], title: r.t.title }); } catch (e) { p = null; }
            if (!p || !p.then) { S.busy = false; hold(); return; }
            p.then(() => { S.busy = false; msg(''); }, e => { S.busy = false; if (e && e.name === 'AbortError') return; hold(); });
            return;
        }
        hold();
    }
    function close() {
        if (!S.ov) return;
        const back = S.back, d = S.d; S.ov.remove(); S.ov = null; S.tok++;
        S.cards.forEach(r => { try { if (r.url) URL.revokeObjectURL(r.url); } catch (e) { } }); S.cards = []; CACHE.clear();
        D.documentElement.classList.remove('evc-open');
        if (S.tilt) { try { W.removeEventListener('deviceorientation', S.tilt); } catch (e) { } S.tilt = null; }
        try { if (d && typeof d.onClose === 'function') d.onClose(); } catch (e) { }
        if (back && back.isConnected) { try { back.focus({ preventScroll: true }); } catch (e) { } }
    }
    function onKey(e) {
        if (!S.ov) return;
        if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); e.stopImmediatePropagation(); show(S.i - 1, -1); }
        else if (e.key === 'ArrowRight') { e.preventDefault(); e.stopImmediatePropagation(); show(S.i + 1, 1); }
        else if (e.key === 'Tab') { /* keep focus inside the card viewer */
            /* the X is pressed through the app's bottom close button (bottom-close.js) when that one stands in for it */
            const f = [].slice.call(S.ov.querySelectorAll('button:not([disabled]):not([hidden])')).concat([].slice.call(D.querySelectorAll('.lw-bx.on'))).filter(b => b.offsetParent !== null && !b.classList.contains('lw-bx-src') && getComputedStyle(b).visibility !== 'hidden');
            if (!f.length) return; const a = D.activeElement, k = f.indexOf(a);
            if (e.shiftKey && (k <= 0)) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && (k === f.length - 1 || k < 0)) { e.preventDefault(); f[0].focus(); }
        }
    }
    function open(d) {
        if (!d || !Array.isArray(d.forms) || !d.forms.length) return false;
        if (S.ov) close();
        S.d = d; S.back = d.back || D.activeElement; S.cards = [];
        S.ov = shell(); D.body.appendChild(S.ov);
        D.documentElement.classList.add('evc-open');
        const ov = S.ov;
        ov.addEventListener('click', e => {
            const b = e.target.closest && e.target.closest('[data-evc]');
            const a = b && b.getAttribute('data-evc');
            if (e.target === ov || a === 'close') { e.stopPropagation(); close(); }
            else if (a === 'prev') { e.stopPropagation(); show(S.i - 1, -1); }
            else if (a === 'next') { e.stopPropagation(); show(S.i + 1, 1); }
            else if (a === 'save') { e.stopPropagation(); saveCard(); }
        });
        /* a quick flick left / right goes to the next form; a slower drag moves the light over the card (the shine), like turning a
           real card in your hand; a press-and-hold still reaches the picture for Save to Photos */
        let sx = 0, sy = 0, st = 0, on = false;
        const card = ov.querySelector('.evc-card');
        card.addEventListener('touchstart', e => { const t = e.touches[0]; if (!t || e.touches.length > 1) return; sx = t.clientX; sy = t.clientY; st = Date.now(); on = true; }, { passive: true });
        card.addEventListener('touchend', e => {
            if (!on) return; on = false; const t = e.changedTouches[0]; if (!t) return;
            const dx = t.clientX - sx, dy = t.clientY - sy;
            if (Date.now() - st < 380 && Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) show(S.i + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
        }, { passive: true });
        /* the shine (a layer of the viewer only, never in the saved picture): follows the finger or the mouse, and the phone's tilt where
           the phone already sends it (no motion permission is ever asked). Reduce Motion: the shine stays still, the card does not turn. */
        const still = W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches;
        let held = false, last = 0;
        const light = (px, py, turn) => {
            px = Math.max(0, Math.min(1, px)); py = Math.max(0, Math.min(1, py));
            card.style.setProperty('--evc-sx', (px * 100).toFixed(1) + '%'); card.style.setProperty('--evc-sy', (py * 100).toFixed(1) + '%');
            if (turn && !still) { card.style.setProperty('--evc-rx', (-(py - 0.5) * 10).toFixed(2) + 'deg'); card.style.setProperty('--evc-ry', ((px - 0.5) * 12).toFixed(2) + 'deg'); }
        };
        const at = e => { const r = card.getBoundingClientRect(); return r.width ? [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height] : null; };
        if (!still) {
            card.addEventListener('pointerdown', e => { const p = at(e); if (!p) return; held = true; light(p[0], p[1], true); });
            card.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' && !held) return; const p = at(e); if (p) { last = Date.now(); light(p[0], p[1], true); } });
            const letGo = () => { held = false; card.style.removeProperty('--evc-rx'); card.style.removeProperty('--evc-ry'); };
            card.addEventListener('pointerup', letGo); card.addEventListener('pointercancel', letGo); card.addEventListener('pointerleave', letGo);
            S.tilt = e => {
                if (held || Date.now() - last < 600 || e.gamma == null || e.beta == null) return;
                const g = Math.max(-30, Math.min(30, +e.gamma || 0)), b = Math.max(-30, Math.min(30, (+e.beta || 0) - 45));
                light(0.5 + g / 60, 0.5 + b / 60, true);
            };
            W.addEventListener('deviceorientation', S.tilt);
        }
        show(d.start | 0, 0);
        setTimeout(() => { try { if (S.ov !== ov) return; (ov.querySelector('.evc-save:not([hidden])') || ov.querySelector('.evc-next:not([disabled])') || ov.querySelector('.evc-prev:not([disabled])') || ov.querySelector('.evc-x')).focus({ preventScroll: true }); } catch (e) { } }, 120);
        return true;
    }
    W.addEventListener('keydown', onKey, true);
    W.LowiEvoCard = Object.assign({ open, close, render, cardFor, shot, pair, isOpen: () => !!S.ov, current: () => S.i }, core);
})(typeof window !== 'undefined' ? window : globalThis);
