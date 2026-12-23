/* LOWiSPIKE keyboard fit (20 Dec 2026). The owner: "Testet zusätzlich auch bitte alle Tastaturen, denn irgendwie funktionieren
   ganz viele nicht. Vor allem, wenn man schreibt, sieht man einfach nicht, was man schreibt. Und wenn man was abschickt, dann
   schickt es manchmal gar nicht ab." One shared place for what every text field needs from the phone's keyboard:
   - the keyboard's place: on the iPhone the keyboard does not shrink the page, it covers its lower part and may pan the visible part
     up (visualViewport). This file sets on <html>:
       --kb      px from the page's bottom edge to the top of the keyboard (0 when it is down): `bottom: var(--kb)` puts a composer on it
       --kb-h    the keyboard's own height (0 when it is down)
       --vv-top / --vv-h  the part of the page you see (top and height)
       class kb-open while a text field has focus and the keyboard is up (Android, where the page itself gets shorter, too)
   - the Studio frame (studio-frame.js, an iframe): a frame never learns about the keyboard, so while you type in it the frame
     itself becomes exactly the part you see (html.kb-frame) and its own composers sit on the keyboard like any page's.
   - the field you type in stays in view: inside a scrolling sheet it is scrolled up above the keyboard once the keyboard is there.
   - a send tap is never lost: on iOS the first touch on a button blurs the field, the keyboard drops, everything moves down and the
     tap lands on whatever is there now (the tab bar). A press on a send button next to the focused field keeps the focus
     (pointerdown/mousedown preventDefault), so the button stays where the finger is and its click sends; and two clicks on the same
     send button within 450 ms send once.
   Loaded by the app (index.html) and the Studio page (studio/index.html); idempotent. API: window.LowiKeyboardFit
   { state(), refresh(), isSend(button), _pure: { isEditable, sendLike, inset, near, shortPage } } */
(function (root) {
    'use strict';
    /* ---------- pure parts (tests run these without a page) ---------- */
    const NOT_TEXT = /^(checkbox|radio|file|range|hidden|color|submit|button|image|reset|date|time|datetime-local|month|week)$/i;
    function isEditable(t) {
        if (!t || t.nodeType !== 1) return false;
        if (t.isContentEditable) return true;
        const n = String(t.tagName || '').toUpperCase();
        if (n === 'TEXTAREA') return !t.readOnly && !t.disabled;
        if (n === 'INPUT') return !t.readOnly && !t.disabled && !NOT_TEXT.test(t.type || 'text');
        return false;
    }
    /* how far the keyboard reaches into the page. ih: the page's height (innerHeight), v: { height, offsetTop } of what you see */
    function inset(ih, v) {
        if (!v || !(ih > 0)) return { kb: 0, h: 0, top: 0, vh: ih || 0 };
        const top = Math.max(0, Math.round(v.offsetTop || 0)), vh = Math.round(Math.min(v.height || ih, ih));
        return { kb: Math.max(0, Math.round(ih - vh - top)), h: Math.max(0, Math.round(ih - vh)), top, vh };
    }
    /* 21 Dec 2026 (the owner's iPhone screenshots: a black band the height of the status bar under the tab bar, app open from the
       Home Screen): a known WebKit quirk in Home Screen apps leaves the page that much shorter than the screen after the keyboard or a
       return from the background. True when the page is short like that and nothing is being typed (portrait, Home Screen app only). */
    function shortPage(o) {
        if (!o || !o.standalone || o.editing || !(o.ih > 0) || !(o.sh > 0) || !(o.iw > 0) || o.iw > o.ih) return false;
        const gap = o.sh - o.ih;
        return gap >= 20 && gap <= 90;
    }
    /* a send button: marked data-kb-send, the submit button of the field's own form, or named Send / Senden / Enviar / Post */
    const SEND_WORDS = /^(send|send message|send it|senden|nachricht senden|abschicken|enviar|enviar mensaje|post|posten|publicar|say|sagen|decir)$/i;
    function sendLike(b, field) {
        if (!b || b.disabled) return false;
        if (b.hasAttribute && b.hasAttribute('data-kb-send')) return true;
        if (b.hasAttribute && b.hasAttribute('data-kb-nosend')) return false;
        const type = String((b.getAttribute && b.getAttribute('type')) || '').toLowerCase();
        if (field && field.form && b.form === field.form && (type === 'submit' || (String(b.tagName).toUpperCase() === 'BUTTON' && !type))) return true;
        const lab = String((b.getAttribute && (b.getAttribute('aria-label') || b.getAttribute('title'))) || '').trim();
        if (SEND_WORDS.test(lab)) return true;
        const txt = String(b.textContent || '').trim(); if (txt && txt.length <= 24 && SEND_WORDS.test(txt)) return true;
        const ds = b.dataset || {}; for (const k in ds) if (/^(send|submit)$/i.test(String(ds[k]))) return true;
        const cls = String(b.className && b.className.baseVal != null ? b.className.baseVal : b.className || '');
        return /(^|[\s_-])(send|sendbtn|submit)([\s_-]|$)/i.test(cls) || /[a-z](Send|Submit)\b/.test(cls);
    }
    /* the button belongs to the field's composer: the same form, or a shared box at most five levels up from the field and four from it */
    function near(field, b) {
        if (!field || !b) return false;
        if (field.form && b.form === field.form) return true;
        let p = field.parentElement;
        for (let i = 0; p && i < 5; i++, p = p.parentElement) {
            if (!p.contains(b)) continue;
            if (/^(BODY|HTML)$/.test(String(p.tagName).toUpperCase())) return false;
            let d = 0; for (let q = b.parentElement; q && q !== p; q = q.parentElement) d++;
            return d < 4;   /* the button sits in the same small box, not somewhere else on the screen */
        }
        return false;
    }
    const pure = { isEditable, sendLike, inset, near, shortPage };
    if (typeof module === 'object' && module.exports) module.exports = pure;

    const W = root, D = W && W.document;
    if (!D || W.LowiKeyboardFit) return;
    const H = D.documentElement;
    let framed = false; try { framed = W.top !== W; } catch (e) { framed = true; }

    const S = { kb: 0, h: 0, top: 0, vh: 0, open: false, frame: false, maxIH: 0, maxW: 0, raf: 0, revealed: null };
    /* the focused field, also inside a frame of ours */
    function deepActive() {
        let a = D.activeElement;
        try { while (a && a.tagName === 'IFRAME' && a.contentDocument) a = a.contentDocument.activeElement; } catch (e) { }
        return a;
    }
    function setVar(k, v) { if (H.style.getPropertyValue(k) !== v) H.style.setProperty(k, v); }

    function measure() {
        S.raf = 0;
        const vv = W.visualViewport, ih = W.innerHeight || 0, iw = W.innerWidth || 0;
        if (Math.abs(iw - S.maxW) > 80) { S.maxW = iw; S.maxIH = ih; }   /* turned the phone: start over */
        const a = deepActive(), ed = isEditable(a);
        if (!ed) S.maxIH = Math.max(S.maxIH, ih);
        const m = inset(ih, vv || { height: ih, offsetTop: 0 });
        /* the keyboard is up: a field has focus and something took the lower part (iOS: what you see got shorter; Android: the page did) */
        const open = ed && (m.h > 110 || S.maxIH - ih > 110);
        S.kb = open ? m.kb : 0; S.h = open ? Math.max(m.h, S.maxIH - ih) : 0; S.top = m.top; S.vh = m.vh; S.open = open;
        setVar('--kb', S.kb + 'px'); setVar('--kb-h', S.h + 'px'); setVar('--vv-top', m.top + 'px'); setVar('--vv-h', m.vh + 'px');
        const cls = open || (framed && outer.open); if (H.classList.contains('kb-open') !== cls) H.classList.toggle('kb-open', cls);
        frame(open && a && a.ownerDocument !== D);
        if (open && ed && a.ownerDocument === D) reveal(a); else S.revealed = null;
        if (!ed) { heal(); if (H.classList.contains('kb-tall')) { const px = (W.innerHeight || ih) + 'px'; if (D.body.style.height !== px) D.body.style.height = px; if (W.scrollY || W.pageYOffset) W.scrollTo(0, 0); } }   /* only the root is taller: the app itself keeps the height you see, and nothing stays scrolled */
        tellFrames();
    }
    /* the repair for shortPage(): back to the top, then the viewport is set again so WebKit measures the screen anew; at most every 3 s */
    let healAt = 0, heals = 0;
    function heal() {
        let st = false; try { st = W.navigator.standalone === true; } catch (e) { }   /* iOS only: Android's screen counts its own bars */
        const sc = W.screen || {}, iw = W.innerWidth || 0, ih = W.innerHeight || 0;
        const sh = iw <= ih ? Math.max(sc.height || 0, sc.width || 0) : Math.min(sc.height || 0, sc.width || 0);
        if (!shortPage({ standalone: st, editing: isEditable(deepActive()), ih, iw, sh })) return;
        const now = Date.now(); if (now - healAt < 3000 || heals > 20) return; healAt = now; heals++;
        /* 23 Dec 2026, third try (the band was still there at 17:03): the first two asked WebKit to measure again. What is reported for
           Home Screen apps with a see-through status bar is that WebKit gives the page the screen MINUS the status bar until the page
           itself is at least that much taller. So the root is made taller by the missing part and stays so (html overflow is hidden,
           nothing scrolls); only if the page is still short 3 seconds later do the older two run. */
        if (!H.classList.contains('kb-tall')) {
            H.classList.add('kb-tall'); H.style.setProperty('min-height', 'calc(100% + ' + (sh - ih) + 'px)');
            setTimeout(soon, 400); setTimeout(soon, 3200); return;
        }
        try { if (W.scrollY || W.pageYOffset) W.scrollTo(0, 0); } catch (e) { }
        /* 21 Dec 2026, second try (the band was still there on the owner's phone): what is reported to work for this WebKit state is
           taking a full-height box out of the layout and putting it back in the same task, so the page is measured again. Nothing is
           drawn in between; the scroll places a hidden box loses are put back. */
        try {
            const b = D.body, keep = [];
            D.querySelectorAll('*').forEach(e => { if (e.scrollTop || e.scrollLeft) keep.push([e, e.scrollTop, e.scrollLeft]); });
            const was = b.style.display; b.style.display = 'none'; void b.offsetHeight; b.style.display = was; void b.offsetHeight;
            keep.forEach(k => { try { k[0].scrollTop = k[1]; k[0].scrollLeft = k[2]; } catch (e) { } });
        } catch (e) { }
        const m = D.querySelector('meta[name="viewport"]'); if (!m) return;
        const c = m.getAttribute('content') || '';
        m.setAttribute('content', c + ', height=device-height');
        (W.requestAnimationFrame || setTimeout)(() => { m.setAttribute('content', c); setTimeout(soon, 120); });
    }
    function soon() { if (!S.raf) S.raf = (W.requestAnimationFrame || setTimeout)(measure); }

    /* ---------- the Studio frame becomes the part you see while you type in it ---------- */
    function frame(on) {
        const wrap = D.getElementById('rdStudio');
        if (!wrap) { if (S.frame) { S.frame = false; H.classList.remove('kb-frame'); } return; }
        on = !!on && D.activeElement && wrap.contains(D.activeElement);
        if (on) {
            wrap.style.top = S.top + 'px'; wrap.style.bottom = 'auto'; wrap.style.height = S.vh + 'px';
            if (!S.frame) { S.frame = true; H.classList.add('kb-frame'); }
        } else if (S.frame) {
            S.frame = false; H.classList.remove('kb-frame');
            wrap.style.top = ''; wrap.style.bottom = ''; wrap.style.height = '';
        }
    }
    /* a frame of ours learns that the keyboard is up (its own page cannot see it): it sets html.kb-open too */
    function tellFrames() {
        const f = D.activeElement; if (!f || f.tagName !== 'IFRAME') return;
        try { if (f.contentWindow && f.contentWindow.LowiKeyboardFit) f.contentWindow.LowiKeyboardFit._outer({ open: S.open, h: S.h }); } catch (e) { }
    }
    let outer = { open: false, h: 0 };

    /* ---------- the field stays in view ---------- */
    function scroller(el) {
        for (let p = el.parentElement; p && p !== D.body && p !== H; p = p.parentElement) {
            const cs = W.getComputedStyle(p);
            if (/(auto|scroll)/.test(cs.overflowY) && p.scrollHeight > p.clientHeight + 4) return p;
            if (cs.position === 'fixed') return null;   /* a composer on its own: it follows --kb itself */
        }
        return null;
    }
    function reveal(a) {
        if (!a.getBoundingClientRect) return;
        const f = a.getBoundingClientRect(), bottom = S.top + S.vh - 12, top = S.top + 8;
        /* its send button right under it comes into view with it, when both fit */
        let r = { top: f.top, bottom: f.bottom, height: f.height };
        const b = sendNear(a); if (b) { const q = b.getBoundingClientRect(); if (q.height > 0 && q.top >= f.top && Math.max(f.bottom, q.bottom) - f.top <= bottom - top) r = { top: f.top, bottom: Math.max(f.bottom, q.bottom), height: 1 }; }
        if (f.height <= 0 || (r.bottom <= bottom && r.top >= top)) return;
        const sc = scroller(a); if (!sc) return;
        if (r.bottom > bottom) sc.scrollTop += Math.ceil(Math.min(r.bottom - bottom, r.top - top));
        else if (r.top < top) sc.scrollTop -= Math.ceil(top - r.top);
        S.revealed = a;
    }

    /* the send button of a field: in its form, or in the small box around it */
    function sendNear(a) {
        let box = a.form || a.parentElement;
        for (let i = 0; box && i < 4; i++, box = box.parentElement) {
            const bs = box.querySelectorAll ? box.querySelectorAll('button,[role="button"],[data-kb-send]') : [];
            for (const b of bs) if (sendLike(b, a) && near(a, b)) return b;
            if (a.form) break;
        }
        return null;
    }
    /* ---------- a send tap is never lost ---------- */
    function sendFor(t) {
        const b = t && t.closest && t.closest('button,[role="button"],[data-kb-send]'); if (!b) return null;
        const a = D.activeElement; if (!isEditable(a)) return null;
        return sendLike(b, a) && near(a, b) ? b : null;
    }
    function hold(e) {
        if (e.button > 0) return;
        if (sendFor(e.target)) e.preventDefault();   /* the field keeps the focus: the keyboard stays, the button stays under the finger */
    }
    let lastBtn = null, lastAt = 0;
    function once(e) {
        const b = e.target && e.target.closest && e.target.closest('button,[role="button"],[data-kb-send]'); if (!b) return;
        const a = D.activeElement, now = Date.now();
        const isS = b.hasAttribute('data-kb-send') || (isEditable(a) && sendLike(b, a) && near(a, b)) || (b === lastBtn);
        if (!isS) return;
        if (b === lastBtn && now - lastAt < 450) { e.preventDefault(); e.stopImmediatePropagation(); return; }
        lastBtn = b; lastAt = now;
    }

    function init() {
        /* no gesture of its own (tests/tutorial-gestures scans for gesture handlers): it only keeps the focus on a send press */
        D.addEventListener('pointerdown', hold, true); D.addEventListener('mousedown', hold, true);
        D.addEventListener('click', once, true);
        D.addEventListener('focusin', () => { soon(); setTimeout(soon, 320); }, true);
        D.addEventListener('focusout', () => setTimeout(soon, 60), true);
        const vv = W.visualViewport;
        if (vv && vv.addEventListener) { vv.addEventListener('resize', soon); vv.addEventListener('scroll', soon); }
        W.addEventListener('resize', soon);
        W.addEventListener('orientationchange', () => setTimeout(soon, 300));
        /* a field inside a frame of ours: its focus never reaches this document as focusin */
        W.addEventListener('blur', () => setTimeout(soon, 0));
        W.addEventListener('focus', () => setTimeout(soon, 60));
        W.addEventListener('pageshow', () => setTimeout(soon, 120));
        D.addEventListener('visibilitychange', () => { if (!D.hidden) setTimeout(soon, 250); });
        measure();
    }
    W.LowiKeyboardFit = {
        state: () => ({ open: S.open || outer.open, kb: S.kb, h: S.h || outer.h, top: S.top, vh: S.vh, frame: S.frame }),
        refresh: () => measure(),
        isSend: b => { const a = D.activeElement; return !!(b && sendLike(b, a) && (!isEditable(a) || near(a, b))); },
        /* the app around this frame says the keyboard is up (studio-frame.js frame) */
        _outer: o => {
            outer = { open: !!(o && o.open), h: Math.max(0, +(o && o.h) || 0) };
            if (framed) { H.classList.toggle('kb-open', outer.open || S.open); setVar('--kb-h', (outer.open ? outer.h : S.h) + 'px'); }
            if (outer.open) { const a = D.activeElement; if (isEditable(a)) setTimeout(() => { measure(); if (isEditable(D.activeElement)) { S.top = 0; S.vh = W.innerHeight; reveal(D.activeElement); } }, 120); }
        },
        _pure: pure
    };
    if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', init, { once: true }); else init();
})(typeof window !== 'undefined' ? window : globalThis);
