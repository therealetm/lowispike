/* lowi-ampel.js, 20 Dec 2026: the LOWiSCORE strip (r20 food design, SPEC section 2; the owner, 20 Dec 2026: "instead of it saying
   insulin friendly, I would rather have a scoreboard, where we see all those colors, just like the health scoreboard. But ours is
   based on insulin friendly. Using an Ampel.").
   Five joined colours A to E like the Nutri-Score on a cereal box, but for insulin: A is best, E is a likely spike. All five always
   show; the one that applies is lifted (bigger, ringed, its letter larger) and its word sits beside it in its own colour. Colour is
   never the only signal: the letter is printed, the lit step is bigger and ringed, the word is printed, position (left = good).
   How a meal maps to a step (deterministic, every reader recomputes it, nothing is trusted from the poster):
     1. with the photo check's totals (md.total): score = LowiMealSnap.bloodSugar(md.total, md.items).score;
        under 8 A, 8-19 B, 20-29 C, 30-39 D, 40 and more E (20 and 40 are the app's low / mid / high lines);
     2. kept inside the band of the label everyone already saw: low -> A or B, mid -> C or D, high -> E;
     3. the food verdict can only make it worse: SELTEN at least C, NEIN at least D, NEIN for glucose.high or a sugary drink E;
     4. no totals (older posts): low B, mid C, high E;
     5. no label (a plain photo, not food): no strip.
   One estimate: about kcal from md.total.kcal (rounded to 10 from 100). No glucose numbers, no medical claims.
   API (window.LowiAmpel; node: require):
     step(md, lvl)  -> {step:'A'..'E', i:0..4, word, score|null} | null
     html(stepOrMeal, {size:'xs'|'s'|'m'|'l', word:bool, l})  -> string (escaped, data-noi18n)
     kcal(md) -> number (0 when unknown); label(step, l) -> the spoken label; word(step, l); COLORS, WORDS, STEPS, NAME
   Tested in tests/meal-label-20261220.test.cjs. The look is lowi-ampel.css. */
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    if (root && root.document) root.LowiAmpel = api;
})(typeof window !== 'undefined' ? window : globalThis, function (root) {
    'use strict';
    const NAME = 'LOWiSCORE';
    const STEPS = ['A', 'B', 'C', 'D', 'E'];
    /* seg: the segment colour; word: the word's colour on the dark glass */
    const COLORS = {
        A: { seg: '#1fae5f', word: '#5fe08f' }, B: { seg: '#8ccf3c', word: '#b4e66c' }, C: { seg: '#ffd23a', word: '#ffd23a' },
        D: { seg: '#ff9b33', word: '#ffb066' }, E: { seg: '#ff5b4f', word: '#ff8a80' }, ink: '#061018'
    };
    /* U+2011 (a hyphen that never breaks) in "insulin-friendly" */
    const WORDS = {
        en: { A: 'Very insulin\u2011friendly', B: 'Insulin\u2011friendly', C: 'Small rise', D: 'Bigger rise', E: 'Spike likely' },
        de: { A: 'Sehr insulinfreundlich', B: 'Insulinfreundlich', C: 'Kleiner Anstieg', D: 'Größerer Anstieg', E: 'Spike wahrscheinlich' },
        es: { A: 'Muy apto para la insulina', B: 'Apto para la insulina', C: 'Subida pequeña', D: 'Subida mayor', E: 'Pico probable' }
    };
    const LABEL = {
        en: '{n} {s} (A is best, E is a spike): {w}',
        de: '{n} {s} (A ist am besten, E ist ein Spike): {w}',
        es: '{n} {s} (A es lo mejor, E es un pico): {w}'
    };
    const lang = l => {
        try { l = l || (root.LowiLang && root.LowiLang.get && root.LowiLang.get()) || (root.localStorage && root.localStorage.getItem('lowispike.lang')) || (root.document && root.document.documentElement.lang) || 'en'; } catch (e) { l = 'en'; }
        l = String(l).slice(0, 2).toLowerCase(); return WORDS[l] ? l : 'en';
    };
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    const lvlOf = v => { v = v === 'medium' ? 'mid' : String(v || ''); return v === 'low' || v === 'mid' || v === 'high' ? v : ''; };
    function snap() { try { if (root && root.LowiMealSnap) return root.LowiMealSnap; return typeof require === 'function' ? require('./meal-photo.js') : null; } catch (e) { return null; } }
    function scoreOf(md) {
        if (!md || typeof md !== 'object' || !md.total || typeof md.total !== 'object') return null;
        const S = snap(); if (!S || !S.bloodSugar) return null;
        try { const b = S.bloodSugar(md.total, Array.isArray(md.items) ? md.items : []); return b && isFinite(+b.score) ? +b.score : null; } catch (e) { return null; }
    }
    const raw = s => s < 8 ? 0 : s < 20 ? 1 : s < 30 ? 2 : s < 40 ? 3 : 4;
    const BAND = { low: [0, 1], mid: [2, 3], high: [4, 4] }, OLD = { low: 1, mid: 2, high: 4 };
    function word(s, l) { const w = WORDS[lang(l)]; return (w && w[s]) || WORDS.en[s] || ''; }
    /* step(md, lvl): md = the whitelisted photo-check detail (LowiMealDetailCore.clean), lvl = the label in the post's body */
    function step(md, lvl, l) {
        md = md && typeof md === 'object' && !Array.isArray(md) ? md : null;
        lvl = lvlOf(lvl) || (md ? lvlOf(md.lvl) : '');
        if (!lvl) return null;
        const score = scoreOf(md);
        let i;
        if (score != null) { const b = BAND[lvl]; i = Math.min(b[1], Math.max(b[0], raw(score))); }
        else i = OLD[lvl];
        if (md) {
            if (md.verdict === 'SELTEN') i = Math.max(i, 2);
            if (md.verdict === 'NEIN') i = Math.max(i, md.rule === 'glucose.high' ? 4 : 3);
            if (md.drink === true) i = 4;
        }
        const s = STEPS[i];
        return { step: s, i, word: word(s, l), score };
    }
    function kcal(md) {
        const k = md && md.total && +md.total.kcal;
        if (!k || !isFinite(k) || k <= 0) return 0;
        return k >= 100 ? Math.round(k / 10) * 10 : Math.round(k);
    }
    function label(s, l) { s = STEPS.includes(s) ? s : 'C'; return LABEL[lang(l)].replace('{n}', NAME).replace('{s}', s).replace('{w}', word(s, l)); }
    /* x: 'A'..'E', a step() answer, or {md, lvl} */
    function pick(x, l) {
        if (!x) return null;
        if (typeof x === 'string') { const s = x.toUpperCase(); return STEPS.includes(s) ? { step: s, i: STEPS.indexOf(s), word: word(s, l), score: null } : null; }
        if (typeof x === 'object' && STEPS.includes(x.step)) return { step: x.step, i: STEPS.indexOf(x.step), word: word(x.step, l), score: x.score == null ? null : x.score };
        if (typeof x === 'object' && ('md' in x || 'lvl' in x)) return step(x.md, x.lvl, l);
        return null;
    }
    function html(x, o) {
        o = o || {}; const l = lang(o.l), p = pick(x, l); if (!p) return '';
        const size = ['xs', 's', 'm', 'l'].includes(o.size) ? o.size : 's', lo = p.step.toLowerCase();
        const segs = size === 'xs' ? '<i class="la-seg la-' + lo + ' on">' + p.step + '</i>'
            : STEPS.map(s => '<i class="la-seg la-' + s.toLowerCase() + (s === p.step ? ' on' : '') + '">' + s + '</i>').join('');
        return '<span class="la la-' + size + ' la-is-' + lo + '" role="img" aria-label="' + esc(label(p.step, l)) + '" data-noi18n data-step="' + p.step + '">' +
            '<span class="la-bar" aria-hidden="true">' + segs + '</span>' +
            (o.word ? '<span class="la-w la-w-' + lo + '" aria-hidden="true">' + esc(p.word) + '</span>' : '') + '</span>';
    }
    /* the word alone, in its colour (for layouts that place it apart from the strip) */
    function wordHTML(x, o) { o = o || {}; const l = lang(o.l), p = pick(x, l); return p ? '<span class="la-w la-w-' + p.step.toLowerCase() + '" aria-hidden="true">' + esc(p.word) + '</span>' : ''; }
    return { NAME, STEPS, COLORS, WORDS, step, kcal, label, word, html, wordHTML, lang, pick };
});
