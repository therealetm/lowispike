/* her-level.js, 15 Dec 2026 (the owner: "I can't even check where the information about my companion is. There used to be this
   section where I could check ... the levels ... it looked like a Pokemon card, which you could even save. That's completely gone.")
   One round glass button top left on Home: her level number and a thin ring of her way to the next level, in her sign's main
   colour (a full gold ring at the top level). One tap opens her page (LowiCompanion.open), where her card is.
   - No words on it: Home bubbles show numbers and symbols only (AGENTS.md); what it is lives in its spoken label.
   - Shown only on Home while her world is up and nothing else is on top (ride, ask screen, sheets, cards, the evolution moment,
     the tutorial, widgets, Studio, Community, the keyboard).
   - Opening it earns no XP and changes nothing: it only reads her XP (LowiHerbTamagotchi.current) and her level
     (LowiWorldHomeCore.stage, the one level source).
   Second round, 15 Dec 2026 (the owner: "the little 5 sits half over that glass ball in the corner, it looks like a glitch"): it
   sits in a clear spot right of the world's glass orb (left 66 px, 34 px under the safe area), clear of the pull handle at the top
   middle, and it steps aside (fades, not tappable) while she or her speech bubble swims under it (aside, pure). */
(function (root) {
    'use strict';
    const GOLD = '#f8dc7c', NEUTRAL = '#e9edf5';
    const R = 21, CIRC = 2 * Math.PI * R;
    const LABEL = {
        en: '{n}, level {l}. Open her card',
        de: '{n}, Level {l}. Ihre Karte öffnen',
        es: '{n}, nivel {l}. Abrir su carta'
    };
    /* her level and how far she is to the next one (0..1; the top level is a full ring) */
    function lvOf(xp, K) {
        xp = Math.max(0, +xp || 0);
        let st = null; try { st = K && K.stage ? K.stage(xp, true) : null; } catch (e) { st = null; }
        const max = (K && K.MAX_LEVEL) || 25;
        if (!st) return { level: 1, pct: 0, top: false, max };
        const level = Math.max(1, Math.min(max, (st.index | 0) + 1)), top = level >= max || !st.next;
        return { level, pct: top ? 1 : Math.max(0, Math.min(1, +st.pct || 0)), top, max };
    }
    function label(name, level, lang) {
        const t = LABEL[lang] || LABEL.en;
        return t.replace('{n}', String(name || '').trim() || 'Misty').replace('{l}', String(level | 0));
    }
    /* the ring's colour: her sign's main colour (companion-birth-core SIGNS, the one source); gold at the top level */
    function colourOf(sign, level, B, max) {
        if ((level | 0) >= (max || 25)) return GOLD;
        try { const S = B && B.SIGNS && B.SIGNS[sign]; if (S && S[3]) return S[3]; } catch (e) { }
        return NEUTRAL;
    }
    /* where the ring sits (px from the top safe area / left edge), and whether a rect (her body, her speech bubble) covers it */
    const SPOT = { left: 66, top: 34, size: 48 };
    function overlaps(a, b, pad) { pad = pad || 0; return !!(a && b) && a.left < b.right + pad && a.right > b.left - pad && a.top < b.bottom + pad && a.bottom > b.top - pad; }
    /* her body on screen from LowiJellyHome.px() ({ x, y, h }: her middle and height in px) and her form's width (K.WIDE / K.TALL) */
    function herRect(q, ratio) {
        if (!q || !(q.h > 0)) return null;
        const hw = Math.max(36, q.h * (ratio > 0 ? ratio : 0.6)), hh = q.h * 0.58 + 12;
        return { left: q.x - hw, right: q.x + hw, top: q.y - hh, bottom: q.y + hh };
    }
    /* round 2, 15 Dec 2026 (the simulated owner's review: the ring kept fading away): her HEAD as Home draws it (LowiJellyHome.px().head: { x, y, r } px) is
       what may not cover the ring; Home keeps it out of this corner (jelly-home.js clearRing), so the ring stays put. herRect stays for
       where Home does not say where her head is */
    function headRect(h) { return h && h.r > 0 && isFinite(h.x) && isFinite(h.y) ? { left: h.x - h.r, right: h.x + h.r, top: h.y - h.r, bottom: h.y + h.r } : null; }
    function aside(ring, rects) { return (rects || []).some(r => overlaps(ring, r, 2)); }   /* touching is fine, covering is not */
    /* stroke-dashoffset for a ring this far along (0 = full ring drawn) */
    function dashOf(pct) { return +(CIRC * (1 - Math.max(0, Math.min(1, +pct || 0)))).toFixed(2); }
    const api = { lvOf, label, colourOf, dashOf, overlaps, herRect, headRect, aside, SPOT, R, CIRC, GOLD, NEUTRAL, LABEL };
    if (typeof module === 'object' && module.exports) module.exports = api;
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    /* 16 Dec 2026 (the owner: "we don't put nothing in our homepage. Why is there number 9 in a bubble? Everything is gesture based.
       We already have the double tap on the companion ... that circle, remove it"): the ring is off. Two taps on her open her page.
       The switch stays so the code and its tests keep; nothing is built, no element, no listener. */
    const OFF = true;
    if (OFF) return;

    const W = window, D = document, H = D.documentElement;
    if (W.LowiHerLevel) return;
    /* hidden while any of these is up */
    const HIDE = ['lr-on', 'lr-wait', 'rd-wardon', 'rd-typing', 'rd-com', 'rd-studon', 'rd-camon', 'rd-chat', 'rd-hist', 'evc-open', 'herb-evolving'];
    const BUSY = '.r2-ov:not(.off), .cf-ov, .evc-ov, #lhEvolution, #jtForm, #ltTour:not(.lt-held)';
    const lang = () => { try { const l = localStorage.getItem('lowispike.lang'); return l === 'de' || l === 'es' ? l : 'en'; } catch (e) { return 'en'; } };
    const still = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
    function herName() {
        try { const B = W.LowiBirthCompanion; if (B && B.has && B.has()) { const c = B.get(); const n = c && String(c.name || '').trim(); if (n) return n.slice(0, 24); } } catch (e) { }
        try { if (W.LowiDefaultName) return W.LowiDefaultName(); } catch (e) { }
        return 'Misty';
    }
    function herSign() { try { const B = W.LowiBirthCompanion, c = B && B.get && B.get(); return (c && !c.misty && c.sign) || ''; } catch (e) { return ''; } }   /* round 2: no birthday yet (the stand-in): no sign, the neutral ring */
    function herXp() {
        try { const T = W.LowiHerbTamagotchi, c = T && T.current && T.current(); if (c && c.m && c.m.xp != null) return +c.m.xp || 0; } catch (e) { }
        return null;
    }
    const CSS = '#herLevel{position:fixed;z-index:39;top:calc(env(safe-area-inset-top,0px) + ' + SPOT.top + 'px);left:calc(env(safe-area-inset-left,0px) + ' + SPOT.left + 'px);width:48px;height:48px;margin:0;padding:0;border-radius:50%;' +
        'border:1px solid var(--rd-glass-line,rgba(94,234,212,.38));background:var(--rd-glass,rgba(10,52,58,.55));box-shadow:var(--rd-glow,0 0 18px rgba(45,212,191,.28),inset 0 1px 0 rgba(255,255,255,.14)),0 6px 18px rgba(0,0,0,.3);' +
        '-webkit-backdrop-filter:blur(22px) saturate(1.3);backdrop-filter:blur(22px) saturate(1.3);color:#fff;display:grid;place-items:center;cursor:pointer;-webkit-tap-highlight-color:transparent;' +
        'touch-action:manipulation;transition:transform .16s ease,opacity .2s ease}' +
        '#herLevel[hidden]{display:none}' +
        '#herLevel.hl-aside{opacity:0;pointer-events:none}' +
        '#herLevel:active{transform:scale(.92)}' +
        '#herLevel:focus-visible{outline:3px solid #fff;outline-offset:3px}' +
        '#herLevel svg{position:absolute;inset:0;width:100%;height:100%;transform:rotate(-90deg);pointer-events:none}' +
        '#herLevel .hl-track{fill:none;stroke:rgba(255,255,255,.2);stroke-width:3}' +
        '#herLevel .hl-fill{fill:none;stroke:var(--hl-c,' + NEUTRAL + ');stroke-width:3;stroke-linecap:round;filter:drop-shadow(0 0 3px var(--hl-c,' + NEUTRAL + '));transition:stroke-dashoffset .6s ease}' +
        '#herLevel.hl-top .hl-fill{stroke-width:3.5}' +
        '#herLevel b{position:relative;font:800 19px/1 -apple-system,BlinkMacSystemFont,"SF Pro Rounded","SF Pro Display",system-ui,sans-serif;font-variant-numeric:tabular-nums;letter-spacing:-.02em;text-shadow:0 1px 4px rgba(0,16,40,.7)}' +
        '#herLevel.hl-top b{color:' + GOLD + '}' +
        '@media (prefers-reduced-motion:reduce){#herLevel,#herLevel .hl-fill{transition:none}#herLevel:active{transform:none}}';
    let el = null, last = '', timer = 0;
    function build() {
        if (el && el.isConnected) return el;
        if (!D.body) return null;
        if (!D.getElementById('herLevelCss')) { const s = D.createElement('style'); s.id = 'herLevelCss'; s.textContent = CSS; D.head.appendChild(s); }
        el = D.getElementById('herLevel');
        if (!el) {
            el = D.createElement('button'); el.type = 'button'; el.id = 'herLevel'; el.hidden = true;
            el.innerHTML = '<svg viewBox="0 0 48 48" aria-hidden="true"><circle class="hl-track" cx="24" cy="24" r="' + R + '"/><circle class="hl-fill" cx="24" cy="24" r="' + R + '" stroke-dasharray="' + CIRC.toFixed(2) + '" stroke-dashoffset="' + CIRC.toFixed(2) + '"/></svg><b aria-hidden="true">1</b>';
            el.addEventListener('click', tap);
            D.body.appendChild(el);
        }
        return el;
    }
    function want() {
        const c = H.classList;
        /* her world: the live aquarium, or its still picture (reduced motion, no 3D), where this is the one way to her card */
        if (D.hidden || !c.contains('rd-home') || !(c.contains('aq-on') || c.contains('wh-home'))) return false;
        for (const k of HIDE) if (c.contains(k)) return false;
        try { if (D.querySelector(BUSY)) return false; } catch (e) { }
        return true;
    }
    function paint() {
        const b = build(); if (!b) return;
        const xp = herXp(), show = xp != null && want();
        if (b.hidden === show) b.hidden = !show;
        if (!show) return;
        step();
        const K = W.LowiWorldHomeCore, s = lvOf(xp, K), col = colourOf(herSign(), s.level, W.LowiBirthCompanionCore, s.max), nm = herName(), lg = lang();
        const key = [s.level, s.pct.toFixed(3), col, nm, lg].join('|');
        if (key === last) return;
        last = key;
        b.style.setProperty('--hl-c', col);
        b.classList.toggle('hl-top', s.top);
        b.querySelector('b').textContent = String(s.level);
        const f = b.querySelector('.hl-fill'); if (f) f.setAttribute('stroke-dashoffset', String(dashOf(s.pct)));
        b.setAttribute('aria-label', label(nm, s.level, lg));
    }
    /* she (or her speech bubble) swims under the ring: it steps aside until she has passed */
    function step() {
        const b = el; if (!b || b.hidden) return;
        let hide = false;
        try {
            const ring = b.getBoundingClientRect(), rs = [], J = W.LowiJellyHome, q = J && J.px ? J.px() : null;
            if (q && q.head) rs.push(headRect(q.head));
            else if (q) { let ratio = 0.6; try { const K = J.K, st = J.state ? J.state() : null, f = st && st.form >= 0 ? st.form : -1; if (K && K.WIDE && K.TALL && f >= 0) ratio = K.WIDE[f] / K.TALL[f]; } catch (e) { } rs.push(herRect(q, ratio)); }
            const bub = D.getElementById('jtBubble'); if (bub && bub.classList.contains('on')) rs.push(bub.getBoundingClientRect());
            hide = aside(ring, rs.filter(Boolean));
        } catch (e) { hide = false; }
        if (b.classList.contains('hl-aside') !== hide) b.classList.toggle('hl-aside', hide);
    }
    function tap(e) {
        if (e) e.preventDefault();
        if (!still()) { try { if (W.LowiHaptics && W.LowiHaptics.tap) W.LowiHaptics.tap(); else if (navigator.vibrate) navigator.vibrate(8); } catch (x) { } }
        try { const C = W.LowiCompanion; if (C && C.open) { C.open(); } } catch (x) { }
        paint();
    }
    const soon = () => { if (timer) return; timer = setTimeout(() => { timer = 0; paint(); }, 60); };
    function start() {
        build(); paint();
        try { new MutationObserver(soon).observe(H, { attributes: true, attributeFilter: ['class'] }); } catch (e) { }
        try { new MutationObserver(soon).observe(D.body, { childList: true }); } catch (e) { }
        W.addEventListener('lowi:reward', soon);
        W.addEventListener('lowi:cell-state', soon);
        D.addEventListener('visibilitychange', soon);
        /* sheets that only flip a class on themselves (.r2-ov.off) and a late start of her world: a light check now and then */
        setInterval(() => { if (!D.hidden) paint(); }, 1500);
        setInterval(() => { if (!D.hidden && el && !el.hidden) step(); }, 300);
    }
    W.LowiHerLevel = Object.assign({ paint, el: () => el }, api);
    if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', start, { once: true }); else start();
})(typeof window !== 'undefined' ? window : globalThis);
