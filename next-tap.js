/* next-tap.js (2 Jan 2027): the button you need next glows at its edge and gives a small nudge, without a word.
   The owner: "we don't assume that they know where to click. We highlight where they have to click ... with a glowing button because their
   eyes are just drifting ... it should feel like an AI is inside of the interface and telling you what to do without talking to you."
   DECISIONS.md "The next tap glows". One file for the app and the Studio (studio/index.html loads ../next-tap.js).
   When: nobody has touched the screen for WAIT. What: ONE thing. First whatever a screen marks itself with data-next="1", else the one
   filled button that is on the screen, enabled and not covered. Two filled buttons at once = no guess, nothing glows.
   How: a ring drawn OVER the button (never in the way of a tap, not read aloud), a slow breath of light, and NUDGES small nudges, then
   only the light. Any touch, key or scroll takes it away. With Reduce Motion the ring just stands there, nothing moves.
   Never: on a waiting screen (aria-busy), on a button that deletes, on top of a field being typed in. It opens nothing and says nothing. */
(function (root, factory) {
    const C = factory(); if (typeof module === 'object' && module.exports) module.exports = C;
    if (root && root.document) C.start(root);
})(typeof window !== 'undefined' ? window : null, function () {
    'use strict';
    const OFF = false, WAIT = 2200, TICK = 700, EVERY = 6000, NUDGES = 4;
    /* the filled button of each kit: bento, the app's pages and sheets, the meal page and popup, the chat */
    const MAIN = ['.bx-btn:not(.is-ghost)', '.ld-btn--primary', '.r2-btn.pri', '.btn.pri', '.btn.primary', '.fm-pri', '.lm-pri', '.kg-pri', '.smp-share', '.smp-done', '.wb-cta', '.ls-cta', '.mg-go', '.ek-go'];
    const NOT = '[disabled],[aria-disabled="true"],[aria-busy="true"],[data-next="0"],.is-danger,.danger';
    /* marks: the elements a screen named itself, mains: its filled buttons, both already checked (seen, enabled, not covered) */
    const choose = (marks, mains) => (marks.length ? marks[0] : mains.length === 1 ? mains[0] : null);
    function start(W) {
        const D = W.document; if (OFF || W.LowiNextTap) return;
        let last = Date.now(), ring = null, el = null, at = '', n = 0, when = 0;
        const calm = () => { try { return W.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
        function seen(b) {
            if (b.closest(NOT) || b.closest('[inert],[aria-hidden="true"]') || b.closest('[data-next-off]')) return false;
            const r = b.getBoundingClientRect(), w = W.innerWidth, h = W.innerHeight; if (r.width < 24 || r.height < 24 || r.left < -2 || r.right > w + 2) return false;
            const y = Math.min(r.bottom, h) - Math.max(r.top, 0); if (y < Math.min(r.height * 0.8, 120)) return false;   /* mostly on the screen */
            const x = D.elementFromPoint(r.left + r.width / 2, Math.max(r.top, 0) + y / 2); return !!x && (x === b || b.contains(x));
        }
        const all = q => { try { return Array.from(D.querySelectorAll(q)).filter(seen); } catch (e) { return []; } };
        function pick() {
            const a = D.activeElement, m = all('[data-next="1"]').filter(x => !x.contains(a) || !/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName));
            return choose(m, m.length ? [] : all(MAIN.join(',')));
        }
        function hide() { if (ring) ring.classList.remove('on'); el = null; at = ''; n = 0; }
        function place(b) {
            const r = b.getBoundingClientRect(), k = [r.left, r.top, r.width, r.height].map(Math.round).join(); if (k === at) return; at = k;
            if (!ring) { ring = D.createElement('i'); ring.className = 'nx-ring'; ring.setAttribute('aria-hidden', 'true'); }
            if (ring.parentNode !== D.body) D.body.appendChild(ring);
            const rad = parseFloat(W.getComputedStyle(b).borderTopLeftRadius) || 0, s = ring.style; s.left = r.left - 4 + 'px'; s.top = r.top - 4 + 'px'; s.width = r.width + 8 + 'px'; s.height = r.height + 8 + 'px'; s.borderRadius = Math.min(rad, r.height / 2) + 4 + 'px';
        }
        function nudge(b) {
            if (calm() || !b.animate || n >= NUDGES || b.querySelector('textarea,input')) return; n++; when = Date.now();
            try { b.animate([0, -3, 3, -2, 2, 0].map(x => ({ transform: 'translateX(' + x + 'px)' })), { duration: 460, easing: 'ease-in-out', composite: 'add' }); ring.animate([0, -3, 3, -2, 2, 0].map(x => ({ transform: 'translateX(' + x + 'px)' })), { duration: 460, easing: 'ease-in-out' }); } catch (e) { }
        }
        function tick() {
            if (D.hidden || Date.now() - last < WAIT) return; const b = pick(); if (!b) return hide();
            if (b !== el) { hide(); el = b; } place(b); if (!ring.classList.contains('on')) { ring.classList.add('on'); when = Date.now() - EVERY + 500; }
            if (Date.now() - when >= EVERY) nudge(b);
        }
        const touched = () => { last = Date.now(); if (el) hide(); };
        ['pointerdown', 'keydown', 'wheel', 'touchmove', 'input', 'scroll'].forEach(k => W.addEventListener(k, touched, { capture: true, passive: true })); W.addEventListener('resize', touched);
        W.setInterval(tick, TICK); W.LowiNextTap = { on: () => el, pick, hide };
    }
    return { OFF, WAIT, NUDGES, MAIN, NOT, choose, start };
});
