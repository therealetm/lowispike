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
   - a sealed card is a real card back: her colour's foil, her constellation as its pattern and a soft glow in her
     colour the size of that form (blurred: 16 Dec 2026, no part of the next form can be read), then "Unlocks at level 10" and the XP to go.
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
    /* a colour's hue (0..360, -1 for a grey) and a colour from hue, saturation and lightness */
    function hueOf(h) {
        h = hex(h, '#ffffff'); const r = parseInt(h.slice(1, 3), 16) / 255, g = parseInt(h.slice(3, 5), 16) / 255, b = parseInt(h.slice(5, 7), 16) / 255;
        const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (d < 0.02) return -1;
        const hu = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return (hu * 60 + 360) % 360;
    }
    function hsl(hu, s, l) {
        const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((hu / 60) % 2 - 1)), m = l - c / 2;
        const [R, G, B] = hu < 60 ? [c, x, 0] : hu < 120 ? [x, c, 0] : hu < 180 ? [0, c, x] : hu < 240 ? [0, x, c] : hu < 300 ? [x, 0, c] : [c, 0, x];
        return '#' + [R, G, B].map(v => { const n = Math.round((v + m) * 255); return (n < 16 ? '0' : '') + n.toString(16); }).join('');
    }
    /* a richer, more saturated shade of a colour (same hue), for the deep water of her card: her colour at a strength over black */
    function richOf(h) { const hu = hueOf(h); return hu < 0 ? hex(h, '#ffffff') : hsl(hu, 0.78, 0.5); }
    /* the aurora's second colour: her accent where it is clearly another colour, else her colour turned well round the wheel (a gold Leo
       gets a violet-blue ribbon beside her gold one, not two golds that read as one haze); a pearl card (no sign) stays pearl and silver */
    function secondOf(a, b) {
        const ha = hueOf(a), hb = hueOf(b); if (ha < 0) return mix(hex(b, '#a9b3c7'), '#ffffff', 0.1);
        const d = hb < 0 ? 0 : Math.min(Math.abs(ha - hb), 360 - Math.abs(ha - hb));
        return d >= 45 ? mix(hex(b, '#ffffff'), '#ffffff', 0.1) : hsl((ha + 150) % 360, 0.72, 0.64);
    }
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
       (ART), never under a panel. The foil (sign, holo, gold) still rises.
       Fourth round, same day (E-man: "Card 1, the little Jellybud, has the BIGGEST face of all six ... You measured her whole body
       box, but nobody looks at tentacle tips, you know, you look at her head and her face"): every card is sized by her HEAD, the
       dome, bell or ball that carries her face (never her petals, arms or crown). HEADK = her head's width as a share of the card's
       width on each form; on every flip her head and the span of her eyes are at least GROW (9%) bigger than on the card before, so
       form 6 is at least 1.5x form 1. Where a big form has to be drawn smaller to stay whole (crown to tentacle tips), every card before
       it shrinks with it (ladder), so the growth always holds. Form 1 is smaller than before: the room round her is her world. */
    const CW = 900, CH = 1260, SC = 1.2;
    const BAND = 164, PANEL = 968;
    const ART = { x: 24, y: BAND, w: CW - 48, h: PANEL - BAND };
    const HEADK = [0.28, 0.31, 0.34, 0.37, 0.41, 0.45], GROW = 1.09;
    /* without 3D (the companion picture stands in): its height as a share of the art window, a little bigger every form */
    const FALLK = [0.44, 0.54, 0.63, 0.72, 0.82, 0.92];
    const FIG = FALLK.map(k => Math.round(ART.h * k));
    const LAY0 = { art: ART, full: true, band: BAND, panel: PANEL, desc: PANEL + 46, details: PANEL + 84, stats: PANEL + 108, statsH: 68, foot: CH - 54 };
    const LAY = { sign: LAY0, holo: LAY0, gold: LAY0 };
    function layoutOf(i) { const tier = foilOf(i); return Object.assign({ tier, i: ix6(i), fig: FIG[ix6(i)], headK: HEADK[ix6(i)], world: layersOf(i) }, LAY[tier]); }
    /* her world levels up with her (fourth round, E-man: "all six cards have the same background, so nothing tells me card 6 is the
       legendary one except the gold frame"): form 1 calm water and a few bubbles; form 2 adds light from above; form 3 petals of her
       colour drifting round her; form 4 a trail of starlight sweeping behind her; form 5 a sunburst behind her head; form 6 aurora
       ribbons across the top in her two colours. Each form keeps what the one before had. */
    const LAYERS = ['water', 'rays', 'petals', 'trail', 'sunburst', 'aurora'];
    function layersOf(i) { return LAYERS.slice(0, ix6(i) + 1); }
    /* how many bubbles and sparkles float in her water on each form (a few on the Jellybud card, more every form) */
    const BUBBLES = [5, 8, 10, 12, 14, 16], SPARKS = [6, 10, 14, 18, 22, 28];
    /* a sealed form (16 Dec 2026, the owner: "we're revealing a little bit too much when it comes to the shape ... a bit more mysterious.
       Blurring it, so they see a little bit but not too much"): a soft glow in her colour. You sense that something is there and about
       how big it is; no crown, wing or petal can be read. Her pixels in or out (alpha over cut), then blurred: soft = the blur of her
       glow, aura = the wider light round it, pad = the room the light needs on every side (all as a share of her size), core = the
       bright heart inside. Drawn once into a picture: nothing is blurred while you watch.
       (This replaces the fourth round's crisp secret: a dark fill with a sharp outline, which showed every part of the next form.) */
    const MIST = { cut: 40, soft: 0.055, aura: 0.13, pad: 0.36, core: 0.55, sparks: 12 };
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
    /* the biggest scale (card units per world unit) at which all of her (crown to tentacle tips, her things) fits the window */
    const wOf = b => Math.max(1e-3, b.max[0] - b.min[0]), hOf = b => Math.max(1e-3, b.max[1] - b.min[1]);
    function capOf(m, art) { return m && m.box ? Math.min(art.w * 0.96 / wOf(m.box), art.h * 0.97 / hOf(m.box)) : Infinity; }
    /* her six cards' scales from her measured parts (ms[i] = { box, hw, es } in world units: her body box, her head's width, the span
       of her eyes, partsOf()). Forward: the head target of each form, and at least GROW times the head and the eye span of the card
       before; backward: where a form had to be drawn smaller to stay whole, the cards before it shrink so every flip still grows.
       A form not measured (null) is skipped. Pure. -> [s0..s5] */
    function ladder(ms, art, cw) {
        art = art || ART; cw = cw || CW; const n = ms.length, s = new Array(n).fill(0);
        let ph = 0, pe = 0;
        for (let i = 0; i < n; i++) {
            const m = ms[i]; if (!m || !(m.hw > 0)) continue;
            let v = HEADK[Math.min(5, i)] * cw / m.hw;
            if (ph) v = Math.max(v, GROW * ph / m.hw);
            if (pe && m.es > 0) v = Math.max(v, GROW * pe / m.es);
            s[i] = Math.min(v, capOf(m, art)); ph = m.hw * s[i]; pe = m.es > 0 ? m.es * s[i] : 0;
        }
        for (let i = n - 2; i >= 0; i--) {
            const m = ms[i], q = ms[i + 1]; if (!m || !q || !(s[i] > 0) || !(s[i + 1] > 0)) continue;
            s[i] = Math.min(s[i], q.hw * s[i + 1] / (GROW * m.hw), m.es > 0 && q.es > 0 ? q.es * s[i + 1] / (GROW * m.es) : Infinity);
        }
        return s;
    }
    /* the frame that draws her body box at scale s in the art window: centred left to right, her middle a little above the window's
       middle (yk), always whole. Pure. */
    function frameAt(box, art, s, yk) {
        s = Math.max(1e-3, Math.min(+s || 1, capOf({ box }, art)));
        const fw = art.w / s, fh = art.h / s, cx = (box.max[0] + box.min[0]) / 2, cy = (box.max[1] + box.min[1]) / 2;
        let t = cy + fh * (yk == null ? 0.48 : yk);
        t = Math.max(box.max[1], Math.min(t, box.min[1] + fh));
        return { l: cx - fw / 2, r: cx + fw / 2, t, b: t - fh, s };
    }
    /* where a part of her (world box) lands on the card (card units), for a frame drawn into art window A */
    function onCard(b, fr, A) { return b ? { x: A.x + (b.min[0] - fr.l) * fr.s, y: A.y + (fr.t - b.max[1]) * fr.s, w: (b.max[0] - b.min[0]) * fr.s, h: (b.max[1] - b.min[1]) * fr.s } : null; }
    /* her parts, measured on her 3D body (world units; T = three.js): her body box (her meshes, never the soft lights round her or the
       drifting starlight), her head (the part marked head, else her main body: the Jellybud's dome, the Bloomedusa's bell) and her two
       eyes (dark spheres, outer edge to outer edge). The same function measures her in the tests. */
    const EYE_INK = 0x1b1840;
    function partsOf(T, group) {
        group.updateMatrixWorld(true);
        const b = new T.Box3(), bx = new T.Box3(), eb = new T.Box3(); let head = null, main = null;
        group.traverse(o => {
            if (!o.isMesh || !o.visible || !o.geometry || o.geometry.type === 'PlaneGeometry') return;
            if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
            bx.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld); b.union(bx);
            const u = o.userData || {}; if (u.head && !head) head = o; else if (u.main && !main) main = o;
            if (o.geometry.type === 'SphereGeometry' && o.material && o.material.color && o.material.color.getHex && o.material.color.getHex() === EYE_INK) eb.union(bx);
        });
        if (b.isEmpty()) b.setFromObject(group);
        const two = q => ({ min: [q.min.x, q.min.y], max: [q.max.x, q.max.y] });
        const h = head || main; let hb = null;
        if (h) { if (!h.geometry.boundingBox) h.geometry.computeBoundingBox(); hb = two(new T.Box3().copy(h.geometry.boundingBox).applyMatrix4(h.matrixWorld)); }
        const box = two(b), eyes = eb.isEmpty() ? null : two(eb);
        const hw = hb ? wOf(hb) : wOf(box) * 0.6;
        return { box, head: hb, eyes, hw, es: eyes ? wOf(eyes) : hw * 0.44 };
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
    /* fourth round (E-man: "'4 stars' on the card reads like a rating ... A card that says 'long glowing arms' and then 'few short
       arms' right under it is just lazy"): her things say where they are ("4 stars around her"), and her arms are not in the line at
       all: the line is the same on all six cards while her arms grow in number and length with every form, so any arm word would
       argue with one of her pictures or with the form's own words above it */
    const THINGS = { pearl: ['pearls', 'Perlen', 'perlas'], star: ['stars', 'Sterne', 'estrellas'], crystal: ['crystals', 'Kristalle', 'cristales'], ring: ['rings', 'Ringe', 'anillos'] };
    const AROUND = [' around her', ' um sie', ' a su alrededor'];
    const third = (v, lo, hi) => (v < lo ? 0 : v > hi ? 2 : 1);
    function details(lookKey, sign, lang) {
        const i = li(lang), J = jellyCore(), s = signInfo(sign, lang), out = [];
        let k = null; try { k = J && J.look ? J.look(lookKey || '') : null; } catch (e) { k = null; }
        if (s && s.element) out.push(s.element);
        if (!k) return out.join(' · ');
        const o = k.orb || {}; if (o.n > 0) out.push(o.n + ' ' + (THINGS[o.kind] || THINGS.pearl)[i] + AROUND[i]);
        const ey = third(+k.eye || 1, 0.967, 1.053), sp = third(+k.gap || 1, 0.967, 1.033);
        out.push([
            ['small', 'round', 'big'][ey] + (sp === 1 ? '' : ' ' + ['close-set', '', 'wide-set'][sp]) + ' eyes',
            ['kleine', 'runde', 'große'][ey] + ' Augen' + (sp === 1 ? '' : ', ' + ['eng beieinander', '', 'weit auseinander'][sp]),
            'ojos ' + ['pequeños', 'redondos', 'grandes'][ey] + (sp === 1 ? '' : ' y ' + ['juntos', '', 'separados'][sp])
        ][i]);
        return out.join(' · ');
    }
    /* her colour as light (the rays from above in her world): cell-jelly-3d.js shine(), the same light her crown and veils glow in */
    function shineOf(sign) {
        const J = jellyCore(); let c = null; try { c = J && J.shine ? J.shine(sign) : null; } catch (e) { c = null; }
        if (!Array.isArray(c) || c.length < 3) { const s = signInfo(sign); return s ? mix(s.main, '#ffffff', 0.45) : '#f0ece4'; }
        return '#' + c.slice(0, 3).map(v => { const n = Math.max(0, Math.min(255, Math.round(+v * 255))); return (n < 16 ? '0' : '') + n.toString(16); }).join('');
    }
    const core = { richOf, secondOf, hueOf, MIST, thingTint, details, shineOf, foilOf, frameOf, toneOf, DEEP, signInfo, constellation, describe, DESC, FIG, FALLK, HEADK, GROW, ART, LAY, layoutOf, layersOf, LAYERS, BUBBLES, SPARKS, BACK, backFig, frameFor, frameAt, ladder, capOf, partsOf, onCard, EYE_INK, fileName, cardText, slug, fitBox, unionBox, homeScale, growTall, unpremultiply, mix, rgba, NEUTRAL, ELEMENT, CW, CH, SC };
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
    function bodyBox(T, group) { return partsOf(T, group).box; }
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
    const POSE = { t: 1.3, pulse: 0.35, speed: 0, vel: [0, 0, 0], sleep: 0 };
    function body(g, form, o) {
        const jelly = g.J.make(g.T, { form: ix6(form), sign: o.sign || '', look: o.look || '', renderOrder: 1 });
        jelly.update(0.016, POSE);
        if (o.home) jelly.group.scale.setScalar(homeScale(o.tall > 0 ? o.tall : (tallOf(form) || 0.5), jelly.height));
        litThings(g.T, jelly.group, o.sign);
        /* a sealed form is drawn from her body alone: the soft lights round her (flat squares) and her drifting starlight (points)
           are left out of its picture (the glow of a sealed form is made from her shape, evo-card.js mist) */
        if (o.sil) jelly.group.traverse(m => { if ((m.isMesh && m.geometry && m.geometry.type === 'PlaneGeometry') || m.isPoints) m.visible = false; });
        const parts = partsOf(g.T, jelly.group);
        return { jelly, box: parts.box, parts };
    }
    /* her six forms measured once per look (her head, her eyes, all of her), for the head ladder of her cards */
    const MEAS = new Map();
    function measures(sign, look) {
        const g = gl(); if (!g) return null;
        const key = (sign || '') + '|' + (look || ''); if (MEAS.has(key)) return MEAS.get(key);
        const ms = [];
        for (let f = 0; f < 6; f++) {
            let j = null;
            try { j = g.J.make(g.T, { form: f, sign: sign || '', look: look || '', renderOrder: 1 }); j.update(0.016, POSE); ms.push(partsOf(g.T, j.group)); }
            catch (e) { ms.push(null); } finally { if (j) { try { j.dispose(); } catch (e) { } } }
        }
        if (ms.some(Boolean)) { MEAS.set(key, ms); if (MEAS.size > 8) MEAS.delete(MEAS.keys().next().value); }
        return ms;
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
    /* one form as a picture. o: { sign, look, art: { w, h } (card units), scale (card units per world unit, her head ladder) or fig
       (her height in card units) } draws her at 1.2 px per unit; without art: o.w x o.h pixels, framed to fit (o.pad); o.sil leaves
       her soft lights out (her body alone, for the glow of a sealed form). -> { canvas, frame, box, parts } or null */
    function shot(form, o) {
        o = o || {}; const g = gl(); if (!g) return null;
        const ladder = !!(o.art && (o.fig || o.scale > 0)), w = ladder ? Math.round(o.art.w * SC) : Math.max(16, Math.round(+o.w || 400)), h = ladder ? Math.round(o.art.h * SC) : Math.max(16, Math.round(+o.h || 500));
        let b = null;
        try {
            b = body(g, form, o);
            const f = o.frame || (o.art && o.scale > 0 ? frameAt(b.box, o.art, o.scale) : ladder ? frameFor(b.box, o.art, o.fig) : fitBox(b.box, w / h, o.pad));
            const canvas = snapScene(g, b.jelly.group, f, w, h); return canvas ? { canvas, frame: f, box: b.box, parts: b.parts } : null;
        } catch (e) { return null; } finally { if (b) { try { b.jelly.dispose(); } catch (e) { } } }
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
    /* her 3D still from the companion picture (companion-portrait.js): drawn already, or asked for and waited for a few seconds (it is
       drawn between the world's frames, or with a renderer of its own where the world has none, e.g. Reduce Motion) */
    function portrait(k, ms) {
        const P = W.LowiPortrait; if (!P || !P.snap) return Promise.resolve('');
        const now = () => { try { return (P.snapBig && P.snapBig(k)) || P.snap(k) || ''; } catch (e) { return ''; } };
        const s0 = now(); if (s0 || !P.ask) return Promise.resolve(s0);
        return new Promise(res => {
            let done = false; const end = () => { if (done) return; done = true; W.removeEventListener('lowi:portrait', on); clearTimeout(t); res(now()); };
            const on = e => { if (e && e.detail && e.detail.key === k) end(); }, t = setTimeout(end, ms || 4500);
            W.addEventListener('lowi:portrait', on);
            try { P.ask(k); } catch (e) { end(); }
        });
    }
    async function artLater(f, d) {
        try {
            const P = W.LowiPortrait;
            if (P && P.snap && P.keyOf) { const s = await portrait(P.keyOf(f.i, d.sign || '', d.look || '')); if (s) { const im = await loadImg(s); if (im) return im; } }
        } catch (e) { }
        if (!f.reached) return null;   /* a sealed form shows no painted art: its glow comes from 3D or its picture, else a plain glow */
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
    /* light falling into her water from above, in her shine colour (k: how strong, a little more every form) */
    function rays(x, sh, seed, k) {
        const r = rng(seed + 3), ox = CW * (0.36 + r() * 0.28), oy = -320, L = 1700; k = k || 1;
        x.save(); x.globalCompositeOperation = 'screen';
        for (let n = 0; n < 7; n++) {
            const a = Math.PI / 2 + (n - 3) * 0.16 + (r() - 0.5) * 0.08, wdt = 0.03 + r() * 0.05;
            const g = x.createLinearGradient(0, 0, 0, CH * 0.82); g.addColorStop(0, sh); g.addColorStop(0.55, rgba(sh, 0.4)); g.addColorStop(1, clear(sh));
            x.fillStyle = g; x.beginPath(); x.moveTo(ox, oy);
            x.lineTo(ox + Math.cos(a - wdt) * L, oy + Math.sin(a - wdt) * L); x.lineTo(ox + Math.cos(a + wdt) * L, oy + Math.sin(a + wdt) * L); x.closePath();
            ga(x, (0.1 + r() * 0.1) * k, () => x.fill());
        }
        x.restore();
    }
    /* form 3 on: petals of her colour drifting round her (a pointed leaf, her main colour to an accent tip) */
    function petal(x, px, py, len, rot, fr, a) {
        x.save(); x.translate(px, py); x.rotate(rot);
        const g = x.createLinearGradient(0, -len / 2, 0, len / 2); g.addColorStop(0, mix(fr.b, '#ffffff', 0.25)); g.addColorStop(0.5, fr.a); g.addColorStop(1, mix(fr.a, '#ffffff', 0.35));
        x.fillStyle = g; x.shadowColor = fr.a; x.shadowBlur = len * 0.35; x.globalAlpha = a;
        x.beginPath(); x.moveTo(0, -len / 2); x.quadraticCurveTo(len * 0.36, 0, 0, len / 2); x.quadraticCurveTo(-len * 0.36, 0, 0, -len / 2); x.fill();
        x.shadowBlur = 0; x.globalAlpha = a * 0.6; x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(0, -len * 0.4); x.lineTo(0, len * 0.4); x.stroke();
        x.restore();
    }
    /* form 4 on: a trail of starlight sweeping behind her, from low on one side up past her to the top of the other */
    function trail(x, fr, sh, seed, f) {
        const r = rng(seed * 5 + 17), A = ART, left = r() < 0.5, sx = left ? A.x + 20 : A.x + A.w - 20, ex = left ? A.x + A.w - 30 : A.x + 30;
        const p0 = [sx, A.y + A.h * 0.94], p3 = [ex, A.y + 30], mid = f ? f.y + f.h * 0.5 : A.y + A.h * 0.5;
        const p1 = [left ? A.x + A.w * 0.2 : A.x + A.w * 0.8, mid + 60], p2 = [left ? A.x + A.w * 0.75 : A.x + A.w * 0.25, mid - 140];
        const at = t => { const u = 1 - t; return [u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]; };
        const path = () => { x.beginPath(); x.moveTo(p0[0], p0[1]); x.bezierCurveTo(p1[0], p1[1], p2[0], p2[1], p3[0], p3[1]); };
        x.save(); x.lineCap = 'round'; x.globalCompositeOperation = 'screen';
        const lg = x.createLinearGradient(p0[0], p0[1], p3[0], p3[1]); lg.addColorStop(0, rgba(sh, 0.4)); lg.addColorStop(0.5, rgba(sh, 0.7)); lg.addColorStop(1, sh);
        x.strokeStyle = lg; x.shadowColor = sh; x.shadowBlur = 40;
        path(); x.lineWidth = 60; ga(x, 0.2, () => x.stroke());
        path(); x.lineWidth = 18; ga(x, 0.42, () => x.stroke());
        const cg = x.createLinearGradient(p0[0], p0[1], p3[0], p3[1]); cg.addColorStop(0, 'rgba(255,255,255,.4)'); cg.addColorStop(0.4, 'rgba(255,255,255,.7)'); cg.addColorStop(1, 'rgba(255,255,255,.95)');
        x.strokeStyle = cg; x.shadowBlur = 12; path(); x.lineWidth = 4; x.stroke();
        x.shadowBlur = 10;
        for (let k = 0; k < 64; k++) {
            const t = Math.pow(r(), 0.7), p = at(t), off = (r() - 0.5) * (18 + 46 * (1 - t)), rad = 1.6 + t * (3 + r() * 3);
            const al = 0.5 + 0.5 * t;
            if (k % 7 === 0) ga(x, al, () => star(x, p[0] + off * 0.6, p[1] + off, rad * 3.2, '#ffffff'));
            else { x.fillStyle = k % 3 ? '#ffffff' : sh; x.beginPath(); x.arc(p[0] + off * 0.6, p[1] + off, rad, 0, 6.2832); ga(x, al, () => x.fill()); }
        }
        x.restore();
    }
    /* form 5 on: a sunburst behind her head (narrow rays of her light, long and short in turn) */
    function burst(x, sh, hd) {
        const cx = hd.x + hd.w / 2, cy = hd.y + hd.h / 2, R0 = hd.w * 0.42, R1 = hd.w * 1.35, n = 28;
        x.save(); x.globalCompositeOperation = 'screen';
        const g = x.createRadialGradient(cx, cy, R0, cx, cy, R1); g.addColorStop(0, '#ffffff'); g.addColorStop(0.25, sh); g.addColorStop(1, clear(sh));
        x.fillStyle = g;
        for (let k = 0; k < n; k++) {
            const a = k / n * Math.PI * 2, L = k % 2 ? R1 * 0.72 : R1, w = k % 2 ? 0.045 : 0.07;
            x.beginPath(); x.moveTo(cx + Math.cos(a - w) * R0, cy + Math.sin(a - w) * R0); x.lineTo(cx + Math.cos(a) * L, cy + Math.sin(a) * L); x.lineTo(cx + Math.cos(a + w) * R0, cy + Math.sin(a + w) * R0); x.closePath();
            ga(x, k % 2 ? 0.55 : 0.8, () => x.fill());
        }
        x.restore();
    }
    /* form 6: aurora ribbons across the top third, her main colour and her second colour */
    function aurora(x, fr, seed) {
        const r = rng(seed * 3 + 29), top = BAND - 70, X0 = 24, WW = CW - 48;
        x.save(); x.globalCompositeOperation = 'screen'; x.lineCap = 'round';
        const c2 = fr.neutral ? mix(fr.b, '#ffffff', 0.1) : secondOf(fr.a, fr.b);
        [[mix(fr.a, '#ffffff', 0.15), 0], [c2, 1], [mix(fr.a, '#ffffff', 0.3), 2]].forEach(([c, n]) => {
            const base = top + 40 + n * 70 + r() * 30, amp = 34 + r() * 26, f1 = 0.006 + r() * 0.004, f2 = 0.017 + r() * 0.008, p1 = r() * 6.3, p2 = r() * 6.3, len = 130 + r() * 70, a = n === 2 ? 0.4 : 0.66;
            for (let px = X0; px <= X0 + WW; px += 4) {
                const y0 = base + amp * Math.sin(px * f1 + p1) + amp * 0.35 * Math.sin(px * f2 + p2), l = len * (0.65 + 0.35 * Math.sin(px * f2 * 0.7 + p1));
                const g = x.createLinearGradient(0, y0, 0, y0 + l); g.addColorStop(0, clear(c)); g.addColorStop(0.08, '#ffffff'); g.addColorStop(0.16, c); g.addColorStop(0.45, rgba(c, 0.55)); g.addColorStop(1, clear(c));
                x.strokeStyle = g; x.lineWidth = 5; x.beginPath(); x.moveTo(px, y0); x.lineTo(px, y0 + l); ga(x, a, () => x.stroke());
            }
        });
        x.restore();
    }
    /* her world, full bleed behind her. Fourth round (E-man: "make the background darker and richer so she pops ... she is gold on muddy
       olive, green on green, teal on teal"): black with her colour over it, a mid tone right behind her, a deep dark shade at the bottom
       of the art window, her accent only as a soft glow from the floor; then what her form has reached (layersOf). Her constellation,
       bubbles, petals, the starlight trail, the sunburst rays and the aurora go on one layer cut out round her, so nothing is ever drawn
       on her. o = { form, back, fig: where she is, head: where her head is (card units), art + rect: her picture for the cut-out } */
    function world(x, fr, sign, o) {
        o = o || {}; const X0 = 24, Y0 = 24, WW = CW - 48, HH = CH - 48, sh = fr.neutral ? '#f0ece4' : shineOf(sign), seed = (o.seed | 0) + 1;
        const lay = o.back ? ['water'] : layersOf(o.form), has = k => lay.indexOf(k) >= 0, F = o.back ? 1 : ix6(o.form);
        const f = o.fig || { x: ART.x + ART.w * 0.3, y: ART.y + ART.h * 0.25, w: ART.w * 0.4, h: ART.h * 0.5 };
        const hd = o.head || { x: f.x + f.w * 0.2, y: f.y, w: f.w * 0.6, h: f.w * 0.6 };
        const cx = f.x + f.w / 2, cy = Math.max(hd.y + hd.h / 2, Math.min(f.y + f.h * 0.42, hd.y + hd.h));
        x.save(); rr(x, X0, Y0, WW, HH, 36); x.clip();
        x.fillStyle = '#000'; x.fillRect(X0, Y0, WW, HH);
        /* every tint is her bright colour at a strength (globalAlpha), its gradients only solid or clear: the Dark look (true-black.js)
           turns faint blue-green paint grey, never a bright colour */
        const rc = fr.neutral ? fr.a : richOf(fr.a), wash = (paint, a) => ga(x, a, () => { x.fillStyle = paint; x.fillRect(X0, Y0, WW, HH); });
        const yb = o.back ? Y0 + HH : ART.y + ART.h, kc = Math.max(0.08, Math.min(0.9, (cy - Y0) / (yb - Y0)));
        wash(rc, 0.07);   /* the deep shade of her colour everywhere (the bottom of the art window and the panel under it) */
        const g = x.createLinearGradient(0, Y0, 0, yb); g.addColorStop(0, rgba(rc, 0.4)); g.addColorStop(kc, rc); g.addColorStop(1, clear(rc));
        wash(g, 0.17);    /* rising to a mid tone behind her */
        const R = Math.max(f.w, f.h) * 0.62 + 120, gg = x.createRadialGradient(cx, cy, 10, cx, cy, R);
        gg.addColorStop(0, fr.a); gg.addColorStop(0.55, rgba(fr.a, 0.4)); gg.addColorStop(1, clear(fr.a));
        wash(gg, 0.26);
        const fl = x.createRadialGradient(CW / 2, CH + 160, 40, CW / 2, CH + 160, 760); fl.addColorStop(0, fr.b); fl.addColorStop(1, clear(fr.b));
        wash(fl, 0.16);
        const hz = x.createRadialGradient(CW * 0.5, Y0 - 200, 20, CW * 0.5, Y0 - 200, 640); hz.addColorStop(0, sh); hz.addColorStop(1, clear(sh));
        wash(hz, 0.22);
        if (has('rays')) rays(x, sh, seed, 0.8 + 0.12 * F);
        if (has('sunburst')) {   /* the core of her sunburst glows through her glass a little: her head is lit from behind */
            const bx = hd.x + hd.w / 2, by = hd.y + hd.h / 2, bg = x.createRadialGradient(bx, by, hd.w * 0.2, bx, by, hd.w * 1.15);
            bg.addColorStop(0, sh); bg.addColorStop(0.5, rgba(sh, 0.4)); bg.addColorStop(1, clear(sh));
            wash(bg, 0.75);
        }
        /* her world's things: one layer, cut out round her */
        const L = D.createElement('canvas'); L.width = Math.round(WW * SC); L.height = Math.round(HH * SC);
        const y = L.getContext('2d');
        if (y) {
            y.setTransform(SC, 0, 0, SC, -X0 * SC, -Y0 * SC);
            if (has('aurora')) aurora(y, fr, seed);
            const pts = constellation(sign), box = o.sky || { x: ART.x + 40, y: ART.y + 20, w: ART.w - 80, h: ART.h - 40 };
            if (pts.length) sky(y, fr, pts, box, o.back ? 0.5 : 0.55 + 0.09 * F);
            if (has('trail')) trail(y, fr, sh, seed, f);
            if (has('sunburst')) burst(y, sh, hd);
            const r = rng(seed * 7 + 11), bc = mix(fr.b, '#ffffff', 0.35), y0 = o.back ? 60 : BAND, y1 = o.back ? CH - 60 : PANEL;
            if (has('petals')) for (let k = 0; k < 9 + F; k++) {
                const side = k % 2 ? 1 : -1, px = CW / 2 + side * (f.w * 0.42 + 40 + r() * Math.max(60, CW / 2 - f.w * 0.42 - 90)), py = y0 + 40 + r() * (y1 - y0 - 80);
                petal(y, Math.max(X0 + 30, Math.min(X0 + WW - 30, px)), py, 26 + r() * 26, r() * 6.28, fr, 0.55 + r() * 0.3);
            }
            const nb = o.back ? 10 : BUBBLES[F];
            for (let k = 0; k < nb; k++) {
                const side = k % 2 ? 1 : -1, br = 5 + Math.pow(r(), 2) * 22, bx = CW / 2 + side * (150 + r() * 270), by = y0 + br + 8 + r() * (y1 - y0 - 2 * br - 16);
                y.lineWidth = Math.max(1.5, br / 7); y.strokeStyle = rgba(bc, 0.5 + r() * 0.3); y.fillStyle = fr.b;
                y.beginPath(); y.arc(bx, by, br, 0, 6.2832); ga(y, 0.1, () => y.fill()); y.stroke();
                y.fillStyle = 'rgba(255,255,255,.75)'; y.beginPath(); y.arc(bx - br * 0.35, by - br * 0.35, Math.max(1.2, br * 0.18), 0, 6.2832); y.fill();
            }
            const n = o.back ? 14 : SPARKS[F];
            for (let k = 0; k < n; k++) { const px = X0 + 20 + r() * (WW - 40), py = (o.back ? Y0 + 20 : BAND + 10) + r() * ((o.back ? HH - 40 : PANEL - BAND - 20)); y.fillStyle = k % 2 ? mix(fr.a, '#ffffff', 0.45) : '#ffffff'; y.beginPath(); y.arc(px, py, 1.6 + r() * 2.6, 0, 6.2832); ga(y, 0.35 + r() * 0.4, () => y.fill()); }
            if (!o.back && fr.tier !== 'sign') for (let k = 0; k < (fr.tier === 'gold' ? 12 : 7); k++) star(y, X0 + 30 + r() * (WW - 60), BAND + 20 + r() * (PANEL - BAND - 40), 8 + r() * 9, rgba(fr.tier === 'gold' ? mix(fr.a, '#fff2c0', 0.55) : mix(fr.a, '#ffffff', 0.6), 0.85));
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
    /* where her head is on the card: measured on the 3D picture, else (the stand-in picture) the upper middle of her */
    function headRect(art, A, fig) {
        if (art && art.__head) return art.__head;
        const r = herRect(art, A, fig); if (!r) return null;
        const w = Math.min(r.w * 0.62, r.h * 0.5); return { x: r.x + (r.w - w) / 2, y: r.y + r.h * 0.04, w, h: w };
    }
    function drawFront(x, t, fr, art, lay, sign) {
        frameCard(x, fr, false);
        const A = lay.art, fig = herRect(art, A, lay.fig);
        world(x, fr, sign, { art, rect: art ? figRect(art, A, lay.fig) : null, fig, head: headRect(art, A, lay.fig), form: lay.i, seed: lay.i * 13 + hashOf(sign) });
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
    /* a sealed form: a card back in her world, her constellation as its pattern and, in the middle, a soft glow in her colour the
       size of that form (16 Dec 2026, the owner: "a bit more mysterious. Blurring it, so they see a little bit but not too much").
       Her picture is drawn without her soft lights (shot o.sil) and only its shape is used, so no face and no part can be read. */
    function maskOf(src, w, h) {
        const c = D.createElement('canvas'); c.width = w; c.height = h; const y = c.getContext('2d'); if (!y) return null;
        y.drawImage(src, 0, 0, w, h);
        const im = y.getImageData(0, 0, w, h), d = im.data; for (let i = 0; i < d.length; i += 4) { const on = d[i + 3] > MIST.cut; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = on ? 255 : 0; }
        y.putImageData(im, 0, 0); return c;
    }
    /* a soft blur without a canvas filter (not every phone has one) and with no cost while you watch: the shape is drawn small (so
       the blur is about two pixels wide there), blurred by hand (a few thousand pixels), then drawn back up in smooth steps.
       r = how wide the blur is, in pixels of src. -> a white picture of src's size whose alpha is the blurred shape */
    function soften(src, r) {
        const mk = (w, h) => { const c = D.createElement('canvas'); c.width = Math.max(2, w); c.height = Math.max(2, h); return c; };
        const put = (c, to) => { const y = to.getContext('2d'); y.imageSmoothingEnabled = true; y.imageSmoothingQuality = 'high'; y.drawImage(c, 0, 0, to.width, to.height); return to; };
        const k = Math.min(1, 2 / Math.max(2, r)), w = Math.max(6, Math.round(src.width * k)), h = Math.max(6, Math.round(src.height * k));
        let c = src; while (c.width > w * 2) c = put(c, mk(Math.ceil(c.width / 2), Math.ceil(c.height / 2)));
        c = put(c, mk(w, h));
        const y = c.getContext('2d'), im = y.getImageData(0, 0, w, h), d = im.data, sg = Math.max(0.8, r * k), R = Math.ceil(sg * 2.6), K = [];
        let sum = 0; for (let i = -R; i <= R; i++) { const v = Math.exp(-i * i / (2 * sg * sg)); K.push(v); sum += v; }
        const A = new Float32Array(w * h), B = new Float32Array(w * h);
        for (let i = 0; i < w * h; i++) A[i] = d[i * 4 + 3];
        for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) { let t = 0; for (let i = -R; i <= R; i++) { const q = xx + i; if (q >= 0 && q < w) t += A[yy * w + q] * K[i + R]; } B[yy * w + xx] = t / sum; }
        for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) { let t = 0; for (let i = -R; i <= R; i++) { const q = yy + i; if (q >= 0 && q < h) t += B[q * w + xx] * K[i + R]; } const o = (yy * w + xx) * 4; d[o] = d[o + 1] = d[o + 2] = 255; d[o + 3] = Math.round(t / sum); }
        y.putImageData(im, 0, 0);
        while (c.width * 2 < src.width) c = put(c, mk(c.width * 2, c.height * 2));
        return put(c, mk(src.width, src.height));
    }
    function tinted(c, col) { const o = D.createElement('canvas'); o.width = c.width; o.height = c.height; const y = o.getContext('2d'); y.drawImage(c, 0, 0); y.globalCompositeOperation = 'source-in'; y.fillStyle = col; y.fillRect(0, 0, o.width, o.height); return o; }
    /* the glow of a sealed form. src: her picture (only its shape is used), drawn w x h pixels; colour: her sign's main colour;
       o: { seed, sparks }. -> a canvas `pad` pixels bigger on every side (canvas.__pad), or null. Wide light, a soft body of light,
       a bright heart and a few small sparkles drifting round it; her parts cannot be read. */
    function mist(src, w, h, colour, o) {
        o = o || {};
        try {
            w = Math.max(8, Math.round(w)); h = Math.max(8, Math.round(h));
            const m = maskOf(src, w, h); if (!m) return null;
            /* her size: the box her shape fills in the picture (a card's picture has room round her), so the blur is a share of HER */
            const md = m.getContext('2d').getImageData(0, 0, w, h).data; let x0 = w, y0 = h, x1 = -1, y1 = -1;
            for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) if (md[(yy * w + xx) * 4 + 3]) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (yy < y0) y0 = yy; if (yy > y1) y1 = yy; }
            if (x1 < 0) return null;
            const size = Math.sqrt((x1 - x0 + 1) * (y1 - y0 + 1)), pad = Math.round(size * MIST.pad), W2 = w + 2 * pad, H2 = h + 2 * pad, cx = pad + (x0 + x1 + 1) / 2, cy = pad + (y0 + y1 + 1) / 2, bw = x1 - x0 + 1, bh = y1 - y0 + 1;
            const base = D.createElement('canvas'); base.width = W2; base.height = H2; base.getContext('2d').drawImage(m, pad, pad);
            const body = soften(base, size * MIST.soft), aura = soften(base, size * MIST.aura);
            const out = D.createElement('canvas'); out.width = W2; out.height = H2; const z = out.getContext('2d');
            const col = hex(colour, '#e9edf5');
            z.globalAlpha = 0.55; z.drawImage(tinted(aura, col), 0, 0);
            z.globalAlpha = 0.9; z.drawImage(tinted(body, mix(col, '#ffffff', 0.12)), 0, 0);
            /* her bright heart: the same soft light, smaller, a little above the middle */
            const k = MIST.core, hw = W2 * k, hh = H2 * k;
            z.globalCompositeOperation = 'lighter'; z.globalAlpha = 0.4; z.drawImage(tinted(aura, mix(col, '#ffffff', 0.5)), cx - cx * k, cy - cy * k - bh * 0.06, hw, hh);
            /* small sparkles round her (a four-point star each), the same every time for the same form */
            const R = rng((o.seed | 0) + 13), n = o.sparks == null ? MIST.sparks : o.sparks | 0;
            for (let q = 0; q < n; q++) {
                const an = R() * Math.PI * 2, d = 0.52 + R() * 0.5, sx = cx + Math.cos(an) * (bw / 2 + pad * 0.5) * d, sy = cy + Math.sin(an) * (bh / 2 + pad * 0.5) * d, r = size * (0.012 + R() * 0.02);
                z.globalAlpha = 0.5 + R() * 0.45; z.fillStyle = mix(col, '#ffffff', 0.75);
                z.beginPath(); for (let a = 0; a < 8; a++) { const rr2 = a % 2 ? r * 0.28 : r, t = a * Math.PI / 4; z[a ? 'lineTo' : 'moveTo'](sx + Math.cos(t) * rr2, sy + Math.sin(t) * rr2); } z.closePath(); z.fill();
            }
            z.globalAlpha = 1; z.globalCompositeOperation = 'source-over';
            out.__pad = pad; out.__w = w; out.__h = h;
            return out;
        } catch (e) { return null; }
    }
    /* without any picture of her (no 3D, no portrait): a plain drop of light of that form's size, never a "?" */
    function plainShape(fig) {
        const h = Math.max(40, Math.round(fig * 0.9)), w = Math.round(h * 0.62), c = D.createElement('canvas'); c.width = w; c.height = h; const y = c.getContext('2d'); if (!y) return null;
        y.fillStyle = '#fff'; y.beginPath(); y.ellipse(w / 2, h * 0.36, w * 0.5, h * 0.36, 0, 0, Math.PI * 2); y.fill();
        y.beginPath(); y.ellipse(w / 2, h * 0.66, w * 0.3, h * 0.34, 0, 0, Math.PI * 2); y.fill();
        return c;
    }
    function silhouette(x, src, fr, box, fig, seed) {
        if (!src) return false;
        const aw = src.width || src.naturalWidth, ah = src.height || src.naturalHeight; if (!aw || !ah) return false;
        let dx = box.x, dy = box.y, dw = box.w, dh = box.h;
        if (!src.__ladder) { const s = Math.min((fig * 1.12) / ah, (box.w * 0.94) / aw, box.h / ah); dw = aw * s; dh = ah * s; dx = box.x + (box.w - dw) / 2; dy = box.y + (box.h - dh) / 2; }
        /* the glow is soft, so it is made at half size and drawn up (a quarter of the pixels to work through) */
        const pw = Math.max(8, Math.round(dw * SC / 2)), ph = Math.max(8, Math.round(dh * SC / 2));
        const o = mist(src, pw, ph, fr.a, { seed }); if (!o) return false;
        const k = dw / pw, px = o.__pad;   /* card units per pixel of the glow */
        x.save(); x.imageSmoothingEnabled = true; x.drawImage(o, dx - px * k, dy - px * k, o.width * k, o.height * k); x.restore();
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
        if (!silhouette(x, art, fr, BACK, backFig(i), 31 + i * 17)) { const pl = plainShape(backFig(i)); if (pl) silhouette(x, pl, fr, BACK, backFig(i), 31 + i * 17); }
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
        /* fourth round: her six cards on one HEAD ladder (her head and eyes bigger on every flip), from her six forms measured once */
        const ms = f.reached ? measures(d.sign, d.look) : null, sc = ms ? ladder(ms, lay.art) : null;
        const s = f.reached ? (sc && sc[f.i] > 0 ? shot(f.i, { sign: d.sign, look: d.look, art: lay.art, scale: sc[f.i] }) : null) : shot(f.i, { sign: d.sign, look: d.look, art: BACK, fig: backFig(f.i), sil: true });
        if (s && s.canvas) {
            art = s.canvas; art.__ladder = true;
            /* where her body, her head and her eyes are on the card (card units): her glow and her sunburst are centred on them, the shine
               keeps off her face, and the growth from card to card can be measured */
            const fb = s.frame, bx = s.box, A = f.reached ? lay.art : BACK, P = s.parts || {};
            if (fb && bx && fb.s > 0) {
                art.__fig = Object.assign(onCard(bx, fb, A), { share: (bx.max[1] - bx.min[1]) * fb.s / A.h });
                art.__head = onCard(P.head, fb, A); art.__eyes = onCard(P.eyes, fb, A);
            }
        }
        const cv = paint(t, fr, art, null, f.i, d.sign);
        const r = { cv, t, ok: !!art || !f.reached, blob: null, url: '', three: !!art, fig: art && art.__fig ? art.__fig : null, head: art && art.__head ? art.__head : null, eyes: art && art.__eyes ? art.__eyes : null };
        r.ready = (async () => {
            if (cv && !art) { const im = await artLater(f, d); if (im) { paint(t, fr, im, cv, f.i, d.sign); r.ok = true; r.head = headRect(im, lay.art, lay.fig); } }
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
    function cardFor(f, d, w) { try { const r = make(f, d); return r && r.cv ? { canvas: copy(r.cv, w), alt: r.t.alt, ready: r.ready, three: r.three, fig: r.fig, head: r.head, eyes: r.eyes, again: () => copy(r.cv, w) } : null; } catch (e) { return null; } }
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
            '<div class="evc-actions"><button type="button" class="evc-save" data-evc="save">' + esc(L('Save picture', 'Bild speichern', 'Guardar imagen')) + '</button></div>';
        return ov;
    }
    /* fourth round (E-man: "On desktop the 'Card saved as …' toast sits over the Save button for several seconds"): no toast. Saving
       turns the button itself into "Saved ✓" for 2 s; a hint (hold the card to save it) takes the place of "Form 2 of 6" under the card
       for a few seconds, so nothing ever covers the card or the button */
    const SAVE_T = ['Save picture', 'Bild speichern', 'Guardar imagen'], SAVED_T = ['Saved ✓', 'Gespeichert ✓', 'Guardada ✓'];
    let msgT = 0, savedT = 0;
    function posText() { const d = S.d, f = d && d.forms[S.i]; if (!f) return ''; return L('Form ' + (S.i + 1) + ' of ' + d.forms.length, 'Form ' + (S.i + 1) + ' von ' + d.forms.length, 'Forma ' + (S.i + 1) + ' de ' + d.forms.length) + (f.reached ? '' : ' · ' + L('locked', 'gesperrt', 'bloqueada')); }
    function msg(t) {
        const m = S.ov && S.ov.querySelector('.evc-pos'); if (!m) return;
        clearTimeout(msgT); m.classList.toggle('evc-hint', !!t); m.textContent = t || posText();
        if (t) msgT = setTimeout(() => { if (S.ov && m.isConnected) { m.classList.remove('evc-hint'); m.textContent = posText(); } }, 5000);
    }
    function saved() {
        const b = S.ov && S.ov.querySelector('.evc-save'); if (!b) return;
        clearTimeout(savedT); b.textContent = L(SAVED_T[0], SAVED_T[1], SAVED_T[2]); b.classList.add('evc-saved');
        savedT = setTimeout(() => { if (!b.isConnected) return; b.textContent = L(SAVE_T[0], SAVE_T[1], SAVE_T[2]); b.classList.remove('evc-saved'); }, 2000);
    }
    function show(i, dir) {
        const d = S.d; if (!S.ov || !d) return;
        i = Math.max(0, Math.min(d.forms.length - 1, i | 0)); S.i = i;
        const f = d.forms[i], ov = S.ov, card = ov.querySelector('.evc-card'), img = ov.querySelector('.evc-img'), hold = ov.querySelector('.evc-cvh'), tok = ++S.tok;
        ov.querySelector('.evc-prev').disabled = i <= 0;
        ov.querySelector('.evc-next').disabled = i >= d.forms.length - 1;
        const save = ov.querySelector('.evc-save');
        save.hidden = !f.reached; msg(''); clearTimeout(savedT); save.textContent = L(SAVE_T[0], SAVE_T[1], SAVE_T[2]); save.classList.remove('evc-saved');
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
        face(card, r);
        if (r.blob) { save.disabled = false; save.removeAttribute('aria-busy'); }
        r.ready.then(() => {
            if (tok !== S.tok || !S.ov) return;
            save.disabled = !r.blob; save.removeAttribute('aria-busy'); face(card, r);
            if (r.url) { img.onload = () => { if (tok !== S.tok) return; img.hidden = false; hold.hidden = true; hold.textContent = ''; }; img.src = r.url; img.alt = r.t.alt; }
            /* the neighbours next, so a swipe shows them at once */
            setTimeout(() => { if (tok !== S.tok || !S.ov) return; [i + 1, i - 1].forEach(k => { if (k >= 0 && k < d.forms.length) { try { const n = make(d.forms[k], d); if (S.cards.indexOf(n) < 0) S.cards.push(n); } catch (e) { } } }); }, 80);
        });
    }
    /* the shine keeps off her face: where her head is on this card, as shares of the card (CSS mask, evo-card.css) */
    function face(card, r) {
        const h = r && r.head; if (!h) { ['--evc-fx', '--evc-fy', '--evc-fw', '--evc-fh'].forEach(k => card.style.removeProperty(k)); return; }
        card.style.setProperty('--evc-fx', ((h.x + h.w / 2) / CW * 100).toFixed(1) + '%'); card.style.setProperty('--evc-fy', ((h.y + h.h / 2) / CH * 100).toFixed(1) + '%');
        card.style.setProperty('--evc-fw', (h.w * 0.62 / CW * 100 + 3).toFixed(1) + '%'); card.style.setProperty('--evc-fh', (h.h * 0.62 / CH * 100 + 2.2).toFixed(1) + '%');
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
            saved();
        };
        let can = false; try { can = !!(file && navigator.canShare && navigator.share && navigator.canShare({ files: [file] })); } catch (e) { can = false; }
        if (can) {
            S.busy = true;
            let p = null; try { p = navigator.share({ files: [file], title: r.t.title }); } catch (e) { p = null; }
            if (!p || !p.then) { S.busy = false; hold(); return; }
            p.then(() => { S.busy = false; saved(); }, e => { S.busy = false; if (e && e.name === 'AbortError') return; hold(); });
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
    /* what the card on screen measures (card units, 900 wide): where her body, head and eyes are; for checks and the QA walks */
    function shown() { const d = S.d, f = d && d.forms[S.i]; if (!S.ov || !f) return null; let r = null; try { r = make(f, d); } catch (e) { r = null; } return r ? { i: S.i, form: f.i, reached: !!f.reached, three: r.three, fig: r.fig, head: r.head, eyes: r.eyes, file: f.reached ? fileName(f, d.owner) : '' } : null; }
    W.LowiEvoCard = Object.assign({ open, close, render, cardFor, shot, mist, pair, measures, isOpen: () => !!S.ov, current: () => S.i, shown }, core);
})(typeof window !== 'undefined' ? window : globalThis);
