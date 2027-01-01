/* lowi-ampel.js: the LOWiSCORE, one module for every place a meal shows (window.LowiAmpel; the file keeps its name).
   20 Dec 2026, the owner: "let's not rate something red - insulin spike. Only % wise. So when one thing in the meal is not insulin
   safe it will single it out like an allergy which is replaced by an alternative that's safer & logically makes sense."
   So the LOWiSCORE is a PERCENT, 0 to 100: how much of this plate is insulin-friendly. No letters, no red, no verdict word on a whole
   meal. High is mint, lower is honey, lowest is warm amber. In the chat and in lists it is just the number ("86 %") beside a small
   ring; the meal page says in one line what it means and singles out the one or two foods that pull it down (meal-detail-core.js).
   How a meal becomes a number (deterministic, every reader recomputes it from what the post stores, nothing is trusted from the poster):
     1. the label everyone already saw sets the band: low 80 to 100, mid 50 to 79, high 10 to 49. A meal never leaves its band, so an
        old low post is always above every mid post, and every mid post above every high one;
     2. inside the band two things place it, each from 0 to 1, averaged when both are known:
        - the plate: the share of its foods that are an everyday choice (JA 1, SELTEN one half, NEIN 0); without rated foods the
          meal's own verdict stands in;
        - the load: the app's blood sugar score of the photo's totals (LowiMealSnap.bloodSugar), 0 to 20 inside low, 20 to 40 inside
          mid, 40 to 80 inside high; a lower score sits higher in the band;
     3. a sugary drink is the bottom of the high band; a plate with a food that is not an everyday choice never reads 100;
     4. nothing known but the label (older posts): low 90, mid 65, high 30;
     5. no label (a plain photo, not food): no score.
   It is an estimate from the photo: no glucose numbers, no medical claims.
   API (window.LowiAmpel; node: require):
     pct(md, lvl)  -> integer 0..100 | null      md = the whitelisted photo-check detail (LowiMealDetailCore.clean), lvl = the label
     of(md, lvl, name) -> 'snack' | pct | null    what a card shows; raw() is the percent of a snack too (its points, photo-penalty.js)
     tone(pct)     -> 'hi' (80 and more) | 'mid' (50 to 79) | 'lo'
     text(pct)     -> '86 %'
     html(x, {size:'xs'|'s'|'m', l}) -> string (escaped, data-noi18n); x = a number, or {md, lvl}, or {pct}
     kcal(md) -> about kcal (0 when unknown); label(pct, l) -> the spoken label; lang(l); NAME, COLORS, BANDS
   Tested in tests/score-pct-20261220.test.cjs. The look is lowi-ampel.css. */
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    if (root && root.document) root.LowiAmpel = api;
})(typeof window !== 'undefined' ? window : globalThis, function (root) {
    'use strict';
    const NAME = 'LOWiSCORE';
    /* the three tones (the same in lowi-ampel.css and on the share picture); never red */
    const COLORS = { hi: '#5eead4', mid: '#f3d37a', lo: '#f4a864', track: 'rgba(255,255,255,.22)', ink: '#04222a' };
    const BANDS = { low: [80, 100], mid: [50, 79], high: [10, 49] }, OLD = { low: 90, mid: 65, high: 30 };
    const SHARE = { JA: 1, SELTEN: 0.5, NEIN: 0 };
    const LABEL = {
        en: '{n} {p} percent: how much of this plate is insulin-friendly',
        de: '{n} {p} Prozent: so viel von diesem Teller ist insulinfreundlich',
        es: '{n} {p} por ciento: la parte de este plato apta para la insulina'
    };
    const lang = l => {
        try { l = l || (root.LowiLang && root.LowiLang.get && root.LowiLang.get()) || (root.localStorage && root.localStorage.getItem('lowispike.lang')) || (root.document && root.document.documentElement.lang) || 'en'; } catch (e) { l = 'en'; }
        l = String(l).slice(0, 2).toLowerCase(); return LABEL[l] ? l : 'en';
    };
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    const lvlOf = v => { v = v === 'medium' ? 'mid' : String(v || ''); return v === 'low' || v === 'mid' || v === 'high' ? v : ''; };
    const clamp01 = v => Math.max(0, Math.min(1, v));
    function snap() { try { if (root && root.LowiMealSnap) return root.LowiMealSnap; return typeof require === 'function' ? require('./meal-photo.js') : null; } catch (e) { return null; } }
    function scoreOf(md) {
        if (!md || !md.total || typeof md.total !== 'object') return null;
        const S = snap(); if (!S || !S.bloodSugar) return null;
        try { const b = S.bloodSugar(md.total, Array.isArray(md.items) ? md.items : []); return b && isFinite(+b.score) ? +b.score : null; } catch (e) { return null; }
    }
    /* the plate: the share of its rated foods that are an everyday choice; null when nothing is rated */
    function plateOf(md) {
        if (!md) return null;
        const vs = (Array.isArray(md.items) ? md.items : []).map(x => x && SHARE[x.v]).filter(v => v != null);
        if (vs.length) return vs.reduce((a, b) => a + b, 0) / vs.length;
        return SHARE[md.verdict] != null ? SHARE[md.verdict] : null;
    }
    /* 1 Jan 2027 (the owner, about one food after the other posted for points: no percent on them): one plain food alone is a snack. It has no
       percent anywhere (so it is in no average either), its card says the word. By the mark on the post (snack: the photo check said so, or the
       owner did), by its one food, or, without details, by its name. */
    const SNACK = { en: 'Snack', de: 'Snack', es: 'Tentempi\u00e9' };
    function foods() { try { if (root && root.LowiFoodPoints) return root.LowiFoodPoints; return typeof require === 'function' ? require('./food-points-core.js') : null; } catch (e) { return null; } }
    function snack(md, name) {
        md = md && typeof md === 'object' && !Array.isArray(md) ? md : null; if (md && md.snack === true) return true;
        const F = foods(); if (!F || !F.one) return false;
        return md && Array.isArray(md.items) && md.items.length ? F.one({ items: md.items }) : F.oneName(name || (md && md.name) || '');
    }
    const word = l => SNACK[lang(l)];
    /* what a card shows: 'snack', the percent, or null. html(), label() and text() take all three */
    const of = (md, lvl, name) => (snack(md, name) ? 'snack' : raw(md, lvl));
    const LOAD = { low: [0, 20], mid: [20, 40], high: [40, 80] };
    const pct = (md, lvl, name) => (snack(md, name) ? null : raw(md, lvl));
    function raw(md, lvl) {
        md = md && typeof md === 'object' && !Array.isArray(md) ? md : null;
        lvl = lvlOf(lvl) || (md ? lvlOf(md.lvl) : '');
        if (!lvl) return null;
        if (md && md.drink === true) return BANDS.high[0];
        const band = BANDS[lvl], plate = plateOf(md), score = scoreOf(md);
        const load = score == null ? null : clamp01(1 - (score - LOAD[lvl][0]) / (LOAD[lvl][1] - LOAD[lvl][0]));
        if (plate == null && load == null) return OLD[lvl];
        const pos = plate != null && load != null ? (plate + load) / 2 : plate != null ? plate : load;
        let p = Math.round(band[0] + pos * (band[1] - band[0]));
        if (plate != null && plate < 1) p = Math.min(p, 99);
        return p;
    }
    const tone = p => (p >= 80 ? 'hi' : p >= 50 ? 'mid' : 'lo');
    /* a narrow no-break space before the sign, in every language */
    const text = (p, l) => (p === 'snack' ? word(l) : Math.round(p) + '\u202f%');
    const isSnack = x => x === 'snack' || !!(x && typeof x === 'object' && !Array.isArray(x) && !('pct' in x) && snack(x.md, x.name));
    function kcal(md) {
        const k = md && md.total && +md.total.kcal;
        if (!k || !isFinite(k) || k <= 0) return 0;
        return k >= 100 ? Math.round(k / 10) * 10 : Math.round(k);
    }
    function num(x) {
        if (x == null || x === '' || typeof x === 'boolean') return null;
        if (typeof x === 'object') { if (Array.isArray(x)) return null; if ('pct' in x) return num(x.pct); return 'md' in x || 'lvl' in x ? pct(x.md, x.lvl, x.name) : null; }
        const n = +x; return isFinite(n) ? Math.max(0, Math.min(100, Math.round(n))) : null;
    }
    function label(x, l) { if (isSnack(x)) return word(l); const p = num(x); return p == null ? '' : LABEL[lang(l)].replace('{n}', NAME).replace('{p}', p); }
    function html(x, o) {
        o = o || {};
        if (isSnack(x)) return '<span class="la la-' + (['xs', 's', 'm'].includes(o.size) ? o.size : 's') + ' la-snack" role="img" aria-label="' + esc(word(o.l)) + '" data-noi18n><b class="la-n" aria-hidden="true">' + esc(word(o.l)) + '</b></span>';
        const p = num(x); if (p == null) return '';
        const l = lang(o.l), size = ['xs', 's', 'm'].includes(o.size) ? o.size : 's', t = tone(p);
        const head = '<span class="la la-' + size + ' la-' + t + '" role="img" aria-label="' + esc(label(p, l)) + '" data-noi18n data-pct="' + p + '" style="--p:' + p + '">';
        /* m (the meal page): the big number over a slim bar; xs and s: a small ring and the number */
        if (size === 'm') return head + '<b class="la-n" aria-hidden="true">' + p + '<small>\u202f%</small></b><span class="la-bar" aria-hidden="true"><i></i></span></span>';
        return head + '<i class="la-ring" aria-hidden="true"></i><b class="la-n" aria-hidden="true">' + esc(text(p)) + '</b></span>';
    }
    return { NAME, COLORS, BANDS, pct, raw, of, snack, tone, text, kcal, label, html, lang };
});
