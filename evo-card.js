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
    const li = lang => ({ de: 1, es: 2 }[String(lang || 'en').slice(0, 2)] || 0);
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
    /* ---------- one size ladder for all six cards (units of the 900 x 1260 card; the saved picture is 1.2x) ----------
       FIG = how tall her body is drawn on each form's card, head to tentacle tips: about 55% of the window on the Jellybud card,
       taller every form, over 900 px of the picture on the gold full-art cards. Forms 3-4 get a taller window (at least 700 px),
       forms 5-6 are full-art: from under the name to above the numbers. */
    const CW = 900, CH = 1260, SC = 1.2;
    const FIG = [306, 383, 467, 558, 770, 830];
    const LAY = {
        sign: { art: { x: 54, y: 192, w: 792, h: 556 }, type: 764, typeH: 54, grow: 832, growH: 146, lines: 2, stats: 994, statsH: 92 },
        holo: { art: { x: 54, y: 192, w: 792, h: 620 }, type: 826, typeH: 50, grow: 888, growH: 90, lines: 1, stats: 992, statsH: 88 },
        gold: { art: { x: 42, y: 176, w: 816, h: 858 }, full: true, cap: 1080, stats: 1098, statsH: 62 }
    };
    function layoutOf(i) { const tier = foilOf(i); return Object.assign({ tier, i: ix6(i), fig: FIG[ix6(i)] }, LAY[tier]); }
    /* the sealed back: that form's silhouette in the middle, also a little bigger each form */
    const BACK = { x: 150, y: 286, w: 600, h: 556 };
    function backFig(i) { return Math.round(300 + 250 * (FIG[ix6(i)] - FIG[0]) / (FIG[5] - FIG[0])); }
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
        const at = f.lv ? L('level ' + f.lv, 'Level ' + f.lv, 'nivel ' + f.lv) : nf(f.xp, lang) + ' XP';
        if (!f.reached) {
            const left = Math.max(0, Math.ceil(+f.left || 0)), kicker = L('Form ', 'Form ', 'Forma ') + n + ' · ' + L('Sealed', 'Versiegelt', 'Sellada');
            return {
                locked: true, no, title: '???', owner, sign, kicker, sub: kicker,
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
            locked: false, no, title: String(f.name || ''), owner, sign, sub: owner + (sign.line ? ' · ' + sign.line : ''),
            tier: foilOf(f.i), power: n, tot, stats,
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
    const core = { thingTint, foilOf, frameOf, toneOf, DEEP, signInfo, constellation, describe, DESC, FIG, LAY, layoutOf, BACK, backFig, frameFor, fileName, cardText, slug, fitBox, unionBox, homeScale, growTall, unpremultiply, mix, rgba, NEUTRAL, ELEMENT, CW, CH, SC };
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
        try { b = body(g, form, o); const f = o.frame || (ladder ? frameFor(b.box, o.art, o.fig) : fitBox(b.box, w / h, o.pad)); const canvas = snapScene(g, b.jelly.group, f, w, h); return canvas ? { canvas, frame: f } : null; }
        catch (e) { return null; } finally { if (b) { try { b.jelly.dispose(); } catch (e) { } } }
    }
    /* the evolution moment: the old and the new form in ONE frame (each at its size on Home), so the new one is clearly bigger.
       A new form is always drawn at least o.grow (1.35) times as tall as the one before, even where two forms sit at about the same
       size on Home (growTall). */
    function pair(from, to, o) {
        o = Object.assign({ home: true, grow: 1.35 }, o || {}); const g = gl(); if (!g) return null;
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
    function frameCard(x, fr, back) {
        const f2 = back ? Object.assign({}, fr, { tier: 'sign', c: [mix(fr.a, '#ffffff', 0.1), mix(fr.b, '#000000', 0.25), mix(fr.a, '#000000', 0.35), mix(fr.b, '#ffffff', 0.1)] }) : fr;
        foil(x, f2, 0, 0, CW, CH, 54);
        if (fr.tier === 'gold' && !back) {   /* holo stars on the gold band only (never on her) */
            x.save(); x.beginPath(); x.rect(0, 0, CW, 24); x.rect(0, CH - 24, CW, 24); x.rect(0, 0, 24, CH); x.rect(CW - 24, 0, 24, CH); x.clip();
            stars(x, fr, 40, { x: 0, y: 0, w: CW, h: CH }, 11); x.restore();
        }
        /* the body: deep shades of her own colour from top to bottom, a glow of her colour in the middle (never black) */
        rr(x, 24, 24, CW - 48, CH - 48, 36); x.fillStyle = '#000'; x.fill();
        const g = x.createLinearGradient(0, 24, 0, CH - 24); g.addColorStop(0, fr.a); g.addColorStop(0.55, rgba(fr.a, DEEP.mid / DEEP.top)); g.addColorStop(1, rgba(fr.a, DEEP.bot / DEEP.top));
        x.fillStyle = g; ga(x, DEEP.top, () => x.fill());
        x.save(); rr(x, 24, 24, CW - 48, CH - 48, 36); x.clip();
        const w1 = x.createRadialGradient(CW / 2, CH * 0.42, 20, CW / 2, CH * 0.42, 700); w1.addColorStop(0, fr.a); w1.addColorStop(1, clear(fr.a));
        x.fillStyle = w1; ga(x, 0.22, () => x.fillRect(0, 0, CW, CH));
        const w2 = x.createRadialGradient(CW / 2, CH, 20, CW / 2, CH, 640); w2.addColorStop(0, fr.b); w2.addColorStop(1, clear(fr.b));
        x.fillStyle = w2; ga(x, 0.18, () => x.fillRect(0, 0, CW, CH)); x.restore();
        /* the inner border in her colour on every tier (gold too) */
        x.lineWidth = 3; x.strokeStyle = rgba(fr.sc, 0.7); rr(x, 34, 34, CW - 68, CH - 68, 30); x.stroke();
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
    /* the window's water: a deep shade of her colour, her glow behind her and her constellation, faint */
    /* where her picture sits in its window: the 3D picture is already framed on the ladder (the whole window); a stand-in picture is
       drawn at the ladder height, centred */
    function figRect(art, A, fig) {
        const aw = art.naturalWidth || art.width, ah = art.naturalHeight || art.height;
        if (art.__ladder) return { x: A.x, y: A.y, w: A.w, h: A.h };
        const s = Math.min((fig * 1.12) / ah, (A.w * 0.94) / aw, (A.h * 0.98) / ah), dw = aw * s, dh = ah * s;
        return { x: A.x + (A.w - dw) / 2, y: A.y + (A.h - dh) / 2, w: dw, h: dh };
    }
    /* her outline, solid and a little wider than her (her body is see-through glass): the stars of the water are cut out of it, so
       her constellation is always behind her and never shows through her. null where the picture cannot be read */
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
    /* the window's water: a deep shade of her colour and her glow behind her; her constellation and a few sparkles on their own layer,
       cut out round her. deco = where the sparkles go (on the full-art cards: her window, never the name or the numbers) */
    function water(x, fr, box, sign, full, art, rect, deco) {
        x.fillStyle = '#000'; x.fillRect(box.x, box.y, box.w, box.h);
        const bg = x.createLinearGradient(0, box.y, 0, box.y + box.h); bg.addColorStop(0, fr.a); bg.addColorStop(1, rgba(fr.b, DEEP.artLo / DEEP.art));
        x.fillStyle = bg; ga(x, DEEP.art, () => x.fillRect(box.x, box.y, box.w, box.h));
        const cx = box.x + box.w / 2, cy = box.y + box.h * 0.46, R = Math.max(box.w, box.h) * 0.62;
        const gl2 = x.createRadialGradient(cx, cy, 10, cx, cy, R); gl2.addColorStop(0, fr.a); gl2.addColorStop(0.45, rgba(fr.a, 0.36)); gl2.addColorStop(1, clear(fr.a));
        x.fillStyle = gl2; ga(x, 0.55, () => x.fillRect(box.x, box.y, box.w, box.h));
        const dz = deco || box, L = D.createElement('canvas'); L.width = Math.max(1, Math.round(dz.w * SC)); L.height = Math.max(1, Math.round(dz.h * SC));
        const y = L.getContext('2d'); if (!y) return;
        y.setTransform(SC, 0, 0, SC, -dz.x * SC, -dz.y * SC);
        const pts = constellation(sign);
        if (pts.length) sky(y, fr, pts, { x: dz.x + dz.w * 0.06, y: dz.y + dz.h * 0.06, w: dz.w * 0.88, h: dz.h * 0.88 }, full ? 1 : 0.9);
        /* a few fixed sparkles in the water: more on the holo forms, holo stars on gold */
        const P = [[.08, .12], [.9, .1], [.06, .7], [.94, .62], [.16, .92], [.84, .9], [.5, .05], [.97, .36], [.03, .4], [.3, .06], [.7, .95]];
        P.slice(0, fr.tier === 'sign' ? 6 : 11).forEach((p, k) => { y.fillStyle = rgba(k % 2 ? mix(fr.a, '#ffffff', 0.4) : '#ffffff', 0.4 + (k % 3) * 0.12); y.beginPath(); y.arc(dz.x + p[0] * dz.w, dz.y + p[1] * dz.h, 2.5 + (k % 3), 0, 6.3); y.fill(); });
        if (fr.tier === 'gold') P.forEach((p, k) => { if (k % 2) star(y, dz.x + p[0] * dz.w, dz.y + (1 - p[1]) * dz.h, 9 + (k % 3) * 3, rgba(mix(fr.a, '#fff2c0', 0.5), 0.9)); });
        const cut = art && rect ? cutOf(art) : null;
        if (cut) { y.setTransform(SC, 0, 0, SC, -dz.x * SC, -dz.y * SC); y.globalCompositeOperation = 'destination-out'; y.drawImage(cut, rect.x, rect.y, rect.w, rect.h); y.globalCompositeOperation = 'source-over'; }
        x.drawImage(L, dz.x, dz.y, dz.w, dz.h);
    }
    function figure(x, art, A, fig) {
        if (!art) return;
        const r = figRect(art, A, fig); x.drawImage(art, r.x, r.y, r.w, r.h);
    }
    function header(x, t, fr, full) {
        x.textBaseline = 'alphabetic';
        const gx = CW - 104, gy = full ? 88 : 96, gr = full ? 40 : 46; gem(x, gx, gy, gr, fr, t.sign.glyph);
        if (t.sign.colour) { x.textAlign = 'center'; fit(x, t.sign.colour, 210, full ? 20 : 22, '700'); x.fillStyle = fr.sc; const cw0 = x.measureText(t.sign.colour).width; x.fillText(t.sign.colour, Math.min(gx, CW - 58 - cw0 / 2), gy + (full ? 68 : 78)); }   /* under the gem, never past the frame (Meeresschaum) */
        x.textAlign = 'left';
        const tw = CW - 62 - 190, ty = full ? 116 : 110, oy = full ? 158 : 154;
        if (full) { x.font = '800 18px ' + FONT; x.fillStyle = rgba(fr.sc, 0.95); spaced(x, 5); x.fillText('LOWiSPIKE', 64, 62); spaced(x, 0); }
        x.fillStyle = '#ffffff'; fit(x, t.title, tw, full ? 58 : 60, '800'); x.fillText(wrap(x, t.title, tw, 1)[0], 62, ty);
        x.font = '600 28px ' + FONT; x.fillStyle = 'rgba(255,255,255,.84)';
        const ow = wrap(x, t.owner, tw - (t.now ? 130 : 0), 1)[0]; x.fillText(ow, 62, oy);
        if (t.now) {   /* "Now" beside her name, never over her */
            const w0 = x.measureText(ow).width; x.font = '800 20px ' + FONT; const cw = x.measureText(t.now).width + 30, cx0 = 62 + w0 + 16;
            x.fillStyle = fr.sc; rr(x, cx0, oy - 26, cw, 34, 17); x.fill();
            x.fillStyle = '#05070d'; x.textAlign = 'center'; x.fillText(t.now, cx0 + cw / 2, oy - 2); x.textAlign = 'left';
        }
    }
    function statTiles(x, t, fr, y, h) {
        const n = t.stats.length, gap = 14, cw = (CW - 108 - gap * (n - 1)) / n, big = h >= 80;
        t.stats.forEach((s, k) => {
            const cx = 54 + k * (cw + gap);
            panel(x, fr, cx, y, cw, h, 20);
            x.textAlign = 'center'; fit(x, s[1], cw - 24, big ? 38 : 30, '800'); x.fillStyle = '#ffffff'; x.fillText(s[1], cx + cw / 2, y + (big ? 48 : 36));
            fit(x, s[0].toUpperCase(), cw - 20, big ? 17 : 15, '700'); x.fillStyle = rgba(fr.sc, 0.95); spaced(x, 1.5); x.fillText(s[0].toUpperCase(), cx + cw / 2, y + (big ? 77 : 55)); spaced(x, 0);
        });
    }
    /* power: one pip per form, filled up to this one, in her colour on every tier */
    function powerRow(x, t, fr, y, maxX) {
        x.textAlign = 'left'; x.font = '800 21px ' + FONT; x.fillStyle = 'rgba(255,255,255,.8)'; spaced(x, 3);
        x.fillText(t.powerK.toUpperCase(), 62, y + 8); const pw = x.measureText(t.powerK.toUpperCase()).width; spaced(x, 0);
        const pips = t.tot || 10, px0 = Math.max(232, 62 + pw + 44), gp = Math.min(76, ((maxX || CW - 90) - px0) / Math.max(1, pips - 1));   /* one pip per form */
        for (let k = 0; k < pips; k++) {
            x.beginPath(); x.arc(px0 + k * gp, y, 15, 0, 6.3);
            if (k < t.power) { x.save(); x.shadowColor = fr.a; x.shadowBlur = 12; x.fillStyle = fr.sc; x.fill(); x.restore(); } else { x.lineWidth = 3; x.strokeStyle = rgba(fr.sc, 0.4); x.stroke(); }
        }
    }
    function number(x, t, fr, y) { x.textBaseline = 'alphabetic'; x.font = '800 26px ' + FONT; x.fillStyle = fr.sc; x.textAlign = 'right'; x.fillText('No. ' + t.no, CW - 62, y); }
    function footer(x, t, fr) {
        x.textBaseline = 'alphabetic';
        x.font = '800 26px ' + FONT; x.fillStyle = 'rgba(255,255,255,.86)'; x.textAlign = 'left';
        spaced(x, 4); x.fillText('LOWiSPIKE', 62, CH - 56); spaced(x, 0);
        number(x, t, fr, CH - 56);
    }
    function drawFront(x, t, fr, art, lay, sign) {
        frameCard(x, fr, false);
        const A = lay.art;
        if (lay.full) {
            /* full-art (forms 5-6): her water fills the whole card body; the name and the numbers sit on glass bands, she sits between them */
            x.save(); rr(x, 24, 24, CW - 48, CH - 48, 36); x.clip();
            water(x, fr, { x: 24, y: 24, w: CW - 48, h: CH - 48 }, sign, true, art, art ? figRect(art, A, lay.fig) : null, A);
            const top = x.createLinearGradient(0, 24, 0, A.y + 8); top.addColorStop(0, 'rgba(0,0,0,.62)'); top.addColorStop(1, 'rgba(0,0,0,.38)');
            x.fillStyle = top; x.fillRect(24, 24, CW - 48, A.y - 24); x.fillStyle = fr.a; ga(x, 0.1, () => x.fillRect(24, 24, CW - 48, A.y - 24));
            const bot = x.createLinearGradient(0, A.y + A.h, 0, CH); bot.addColorStop(0, 'rgba(0,0,0,.38)'); bot.addColorStop(1, 'rgba(0,0,0,.66)');
            x.fillStyle = bot; x.fillRect(24, A.y + A.h, CW - 48, CH - A.y - A.h); x.fillStyle = fr.a; ga(x, 0.1, () => x.fillRect(24, A.y + A.h, CW - 48, CH - A.y - A.h));
            x.restore();
            x.lineWidth = 2.5; x.strokeStyle = rgba(fr.ink, 0.75); x.beginPath(); x.moveTo(44, A.y); x.lineTo(CW - 44, A.y); x.moveTo(44, A.y + A.h); x.lineTo(CW - 44, A.y + A.h); x.stroke();
            figure(x, art, A, lay.fig);
            header(x, t, fr, true);
            /* what she looks like now, one line under her */
            x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillStyle = '#ffffff'; fit(x, t.grew, CW - 140, 32, '700'); x.fillText(wrap(x, t.grew, CW - 140, 1)[0], CW / 2, lay.cap);
            statTiles(x, t, fr, lay.stats, lay.statsH);
            powerRow(x, t, fr, 1196, CW - 250);
            number(x, t, fr, 1206);
            return;
        }
        header(x, t, fr, false);
        x.save(); rr(x, A.x, A.y, A.w, A.h, 30); x.clip();
        water(x, fr, A, sign, false, art, art ? figRect(art, A, lay.fig) : null);
        figure(x, art, A, lay.fig);
        x.restore();
        x.lineWidth = 4; x.strokeStyle = rgba(fr.tier === 'sign' ? fr.sc : fr.ink, 0.85); rr(x, A.x, A.y, A.w, A.h, 30); x.stroke();
        x.lineWidth = 1.5; x.strokeStyle = 'rgba(255,255,255,.22)'; rr(x, A.x + 6, A.y + 6, A.w - 12, A.h - 12, 25); x.stroke();
        /* type line: her sign and element, and when this form came */
        const ty = lay.type, th = lay.typeH; panel(x, fr, 54, ty, CW - 108, th, th / 2);
        const room = CW - 108 - 56;
        let ls = 25, rs = 23;
        for (let k = 0; k < 6; k++) { x.font = '700 ' + ls + 'px ' + FONT; const a = t.sign.line ? x.measureText(t.sign.line).width : 0; x.font = '600 ' + rs + 'px ' + FONT; const b = x.measureText(t.reached).width; if (a + b + 30 <= room) break; ls -= 1; rs -= 1; }
        const tb = ty + th / 2 + 9;
        if (t.sign.line) { x.font = '700 ' + ls + 'px ' + FONT; x.fillStyle = '#ffffff'; x.textAlign = 'left'; x.fillText(t.sign.line, 82, tb); }
        x.font = '600 ' + rs + 'px ' + FONT; x.fillStyle = 'rgba(255,255,255,.82)'; x.textAlign = t.sign.line ? 'right' : 'left'; x.fillText(t.reached, t.sign.line ? CW - 82 : 82, tb);
        /* what is new at this form (one line from form 3 on, so her window can grow) */
        const by = lay.grow, bh = lay.growH; panel(x, fr, 54, by, CW - 108, bh, 24);
        x.textAlign = 'left'; x.font = '800 21px ' + FONT; x.fillStyle = fr.sc; spaced(x, 3); x.fillText(t.grewK.toUpperCase(), 82, by + (lay.lines > 1 ? 38 : 32)); spaced(x, 0);
        x.fillStyle = '#ffffff';
        if (lay.lines > 1) { x.font = '700 34px ' + FONT; wrap(x, t.grew, CW - 164, 2).forEach((l, k) => x.fillText(l, 82, by + 84 + k * 42)); }
        else { fit(x, t.grew, CW - 164, 32, '700'); x.fillText(wrap(x, t.grew, CW - 164, 1)[0], 82, by + 72); }
        statTiles(x, t, fr, lay.stats, lay.statsH);
        powerRow(x, t, fr, 1132);
        footer(x, t, fr);
    }
    /* a sealed form: a card back in her colours, her constellation as its pattern and that form's outline glowing in the middle */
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
        const pts = constellation(sign);
        x.save(); rr(x, 34, 34, CW - 68, CH - 68, 30); x.clip();
        x.strokeStyle = fr.a; x.lineWidth = 2;
        ga(x, 0.1, () => { for (let r = 80; r < 900; r += 56) { x.beginPath(); x.arc(CW / 2, 566, r, 0, 6.3); x.stroke(); } });
        /* her constellation as the card back's pattern */
        if (pts.length) for (let row = 0; row < 4; row++) for (let col = 0; col < 3; col++) sky(x, fr, pts, { x: 40 + col * 280 + (row % 2) * 60, y: 40 + row * 300, w: 220, h: 220 }, 0.45);
        x.restore();
        const g = x.createRadialGradient(CW / 2, 566, 10, CW / 2, 566, 300); g.addColorStop(0, fr.a); g.addColorStop(0.7, rgba(fr.b, 0.36)); g.addColorStop(1, clear(fr.b));
        x.fillStyle = g; x.beginPath(); x.arc(CW / 2, 566, 300, 0, 6.3); ga(x, 0.42, () => x.fill());
        if (!silhouette(x, art, fr, BACK, backFig(i))) {
            x.fillStyle = 'rgba(255,255,255,.94)'; x.font = '800 200px ' + FONT; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('?', CW / 2, 578);
        }
        x.textBaseline = 'alphabetic'; x.textAlign = 'center';
        x.font = '800 22px ' + FONT; x.fillStyle = fr.sc; spaced(x, 3); x.fillText(t.kicker.toUpperCase(), CW / 2, 112); spaced(x, 0);
        x.font = '800 64px ' + FONT; x.fillStyle = '#ffffff'; x.fillText(t.title, CW / 2, 190);
        fit(x, t.owner, CW - 200, 30, '600'); x.fillStyle = 'rgba(255,255,255,.8)'; x.fillText(t.owner, CW / 2, 236);
        fit(x, t.line1, CW - 160, 42, '800'); x.fillStyle = '#ffffff'; x.fillText(t.line1, CW / 2, 912);
        fit(x, t.line2, CW - 160, 32, '600'); x.fillStyle = 'rgba(255,255,255,.82)'; x.fillText(t.line2, CW / 2, 964);
        gem(x, CW / 2, 1066, 40, Object.assign({}, fr, { c: [fr.a, fr.b, fr.a, fr.b] }), t.sign.glyph);
        footer(x, t, fr);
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
        if (s && s.canvas) { art = s.canvas; art.__ladder = true; }
        const cv = paint(t, fr, art, null, f.i, d.sign);
        const r = { cv, t, ok: !!art || !f.reached, blob: null, url: '', three: !!art };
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
    function cardFor(f, d, w) { try { const r = make(f, d); return r && r.cv ? { canvas: copy(r.cv, w), alt: r.t.alt, ready: r.ready, three: r.three, again: () => copy(r.cv, w) } : null; } catch (e) { return null; } }
    /* kept for old callers: the finished picture as a blob */
    async function render(f, d) { const r = make(f, d || {}); await r.ready; return r.blob ? { blob: r.blob, url: r.url, t: r.t, ok: r.ok } : null; }

    /* ---------- the viewer ----------
       15 Dec 2026 (the owner: "the card is only 278 px wide ... the arrows cover the frame"): the card is about 92% of the screen wide,
       the arrows sit UNDER it on either side of "Form 2 of 6", Save under that; nothing overlaps the card. */
    const S = { ov: null, d: null, i: 0, busy: false, back: null, tok: 0, cards: [] };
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
        r.ready.then(() => {
            if (tok !== S.tok || !S.ov) return;
            if (r.url) { img.onload = () => { if (tok !== S.tok) return; img.hidden = false; hold.hidden = true; hold.textContent = ''; }; img.src = r.url; img.alt = r.t.alt; }
            /* the neighbours next, so a swipe shows them at once */
            setTimeout(() => { if (tok !== S.tok || !S.ov) return; [i + 1, i - 1].forEach(k => { if (k >= 0 && k < d.forms.length) { try { const n = make(d.forms[k], d); if (S.cards.indexOf(n) < 0) S.cards.push(n); } catch (e) { } } }); }, 80);
        });
    }
    async function saveCard() {
        const d = S.d, f = d && d.forms[S.i];
        if (!f || !f.reached || S.busy) return;
        let r = null; try { r = make(f, d); } catch (e) { r = null; }
        if (!r) return;
        S.busy = true;
        try {
            await r.ready;
            if (!r.blob) { msg(L('This card could not be drawn here.', 'Diese Karte ließ sich hier nicht zeichnen.', 'No se pudo dibujar esta carta aquí.')); return; }
            const name = fileName(f, d.owner), file = (() => { try { return new File([r.blob], name, { type: 'image/png' }); } catch (e) { return null; } })();
            /* same order as the Misty photo (spirit.js): the share sheet (Save Image / Photos), else the picture to hold, else a download */
            if (file && navigator.canShare && navigator.share && navigator.canShare({ files: [file] })) {
                try { await navigator.share({ files: [file], title: r.t.title }); msg(''); return; }
                catch (e) { if (e && e.name === 'AbortError') return; }
            }
            const touch = (W.matchMedia && W.matchMedia('(pointer: coarse)').matches) || /iPhone|iPad|iPod|Android/i.test(navigator.userAgent || '');
            if (touch) { msg(L('Press and hold the card, then tap Save to Photos.', 'Halte die Karte gedrückt und tippe auf „In Fotos sichern“.', 'Mantén pulsada la carta y toca Guardar en Fotos.')); return; }
            const a = D.createElement('a'); a.href = r.url; a.download = name; D.body.appendChild(a); a.click(); a.remove();
            msg(L('Card saved as ' + name, 'Karte gespeichert als ' + name, 'Carta guardada como ' + name));
        } finally { S.busy = false; }
    }
    function close() {
        if (!S.ov) return;
        const back = S.back, d = S.d; S.ov.remove(); S.ov = null; S.tok++;
        S.cards.forEach(r => { try { if (r.url) URL.revokeObjectURL(r.url); } catch (e) { } }); S.cards = []; CACHE.clear();
        D.documentElement.classList.remove('evc-open');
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
        /* swipe left / right between forms; a press-and-hold still reaches the picture for Save to Photos */
        let sx = 0, sy = 0, on = false;
        const card = ov.querySelector('.evc-card');
        card.addEventListener('touchstart', e => { const t = e.touches[0]; if (!t || e.touches.length > 1) return; sx = t.clientX; sy = t.clientY; on = true; }, { passive: true });
        card.addEventListener('touchend', e => {
            if (!on) return; on = false; const t = e.changedTouches[0]; if (!t) return;
            const dx = t.clientX - sx, dy = t.clientY - sy;
            if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) show(S.i + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
        }, { passive: true });
        /* a gentle tilt that follows the finger, like turning a real card in the light (off with Reduce Motion) */
        const still = W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (!still) {
            const tilt = (cx, cy) => { const r = card.getBoundingClientRect(); if (!r.width) return; const px = (cx - r.left) / r.width - .5, py = (cy - r.top) / r.height - .5; card.style.setProperty('--evc-rx', (-py * 10).toFixed(2) + 'deg'); card.style.setProperty('--evc-ry', (px * 12).toFixed(2) + 'deg'); card.style.setProperty('--evc-sx', ((px + .5) * 100).toFixed(1) + '%'); };
            card.addEventListener('pointermove', e => tilt(e.clientX, e.clientY));
            card.addEventListener('pointerleave', () => { card.style.removeProperty('--evc-rx'); card.style.removeProperty('--evc-ry'); card.style.removeProperty('--evc-sx'); });
        }
        show(d.start | 0, 0);
        setTimeout(() => { try { if (S.ov !== ov) return; (ov.querySelector('.evc-save:not([hidden])') || ov.querySelector('.evc-next:not([disabled])') || ov.querySelector('.evc-prev:not([disabled])') || ov.querySelector('.evc-x')).focus({ preventScroll: true }); } catch (e) { } }, 120);
        return true;
    }
    W.addEventListener('keydown', onKey, true);
    W.LowiEvoCard = Object.assign({ open, close, render, cardFor, shot, pair, isOpen: () => !!S.ov, current: () => S.i }, core);
})(typeof window !== 'undefined' ? window : globalThis);
