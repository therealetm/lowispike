/* LOWiSPIKE Scan in the shared Liquid Glass design (Oct 16, E-man: "when I click on the scan, the scan looks very different to
   everything else ... has to be fixed and aligned"). scan-glass.css restyles the camera layer; this glue keeps the app's glass
   dock visible over the camera, like on every other page:
   - the full-screen scanner (body > .b3-cam, opened by the Scan button) moves into #app, so the dock (#tabbar) can sit above it.
     #main stops being its own layer while the camera is open (html.sg-dock) and the dock is lifted over the camera.
   - --sg-dock on the scanner = space the dock takes at the bottom, so the capture panel ends just above it.
   - a tap on another tab closes the camera first and then goes there; a tap on Scan keeps the camera; the dock does not page.
   Only with the glass design (html.lg) and a horizontal dock (phone/tablet). The camera, permissions, capture and food logging
   stay in index.html untouched: this file only moves the layer and closes it through its own X. */
(() => {
    'use strict';
    const D = document, H = D.documentElement;
    if (!H.classList.contains('lg') && !D.querySelector('script[src*="liquid-glass.js"]')) return;
    const app = () => D.getElementById('app');
    const bar = () => D.getElementById('tabbar');
    function dockFlat() {
        const b = bar(); if (!b) return false;
        const r = b.getBoundingClientRect(), s = getComputedStyle(b);
        return r.width > r.height && s.display !== 'none' && s.visibility !== 'hidden';
    }
    function measure(cam) {
        const b = bar(); if (!cam || !b) return;
        const cr = cam.getBoundingClientRect(), br = b.getBoundingClientRect();
        const gap = Math.max(0, Math.round(cr.bottom - br.top));
        cam.style.setProperty('--sg-dock', gap + 'px');
    }
    function adopt(cam) {
        if (!cam || cam.__sg) return;
        if (!H.classList.contains('lg') || !dockFlat()) return;
        const a = app(); if (!a) return;
        cam.__sg = 1;
        a.appendChild(cam);   /* same node: its listeners and the camera state stay with it */
        cam.classList.add('sg-docked');
        H.classList.add('sg-dock');
        const b = bar(); if (b) b.classList.add('no-page-swipe');
        measure(cam);
        requestAnimationFrame(() => measure(cam));
    }
    /* Oct 18 (Emmanuel, Home decisions: "Scanner: X bottom right. Keep barcode, snap, flash and manual barcode entry."): the X leaves
       the top bar and sits at the bottom right of the capture panel, at the right end of the Deep analyze row, where the thumb is.
       Same node, so the app's data-b3="camclose" tap, its label and the tab-bar close above keep working. The torch stays in the top
       bar. Not inside Misty's world (#spWorld hides this X; the world has its own close). Once per scanner (openScanner builds a new one). */
    function dockX(cam) {
        if (!cam || cam.__sgx) return;
        if (cam.closest && cam.closest('#spWorld')) return;
        const x = cam.querySelector('.b3-cx[data-b3="camclose"]'), bot = cam.querySelector('.b3-cbot');
        if (!x || !bot || !D.createElement) return;
        cam.__sgx = 1;
        const row = D.createElement('div'); row.className = 'sg-xrow';
        const deep = bot.querySelector('.b3-deep');
        if (deep && deep.parentElement === bot) { bot.insertBefore(row, deep); row.appendChild(deep); } else bot.appendChild(row);
        row.appendChild(x);
        cam.classList.add('sg-xbot');
    }
    /* Oct 29 2026 (bug hunt, iPhone SE): the photo-first card (.b3-pickbox in .b3-cmsg) is centred in a box that ended a fixed
       236-250px above the bottom, but the typing panel (.b3-cbot) is taller than that, and taller still with the bottom X lifted
       (bottom-close.css). On short screens the card ran over the panel and, being on top (z 4), took the taps: the barcode field,
       Check, the food-name field and Analyze by name all hit From photos / Live barcode scan. --b3-cbot-top is the panel's real
       top, measured from the scanner's bottom, so the card's box ends just above it (scan-glass.css). */
    function fitPick(cam) {
        if (!cam || !cam.querySelector || !cam.getBoundingClientRect || !cam.style || !cam.style.setProperty) return;
        const bot = cam.querySelector('.b3-cbot'); if (!bot || !bot.getBoundingClientRect) return;
        const cr = cam.getBoundingClientRect(), br = bot.getBoundingClientRect();
        if (!br || !cr || !br.height || !cr.height) return;
        const v = Math.max(0, Math.round(cr.bottom - br.top)) + 'px';
        if (cam.__sgcb !== v) { cam.__sgcb = v; cam.style.setProperty('--b3-cbot-top', v); }
    }
    function watchPick(cam) {
        if (!cam || cam.__sgfit) return;
        const bot = cam.querySelector('.b3-cbot'); if (!bot) return;
        cam.__sgfit = 1;
        fitPick(cam);
        if (typeof ResizeObserver === 'function') { const ro = new ResizeObserver(() => fitPick(cam)); ro.observe(bot); ro.observe(cam); }
        requestAnimationFrame(() => fitPick(cam));
    }
    /* 9 Dec 2026 (Emmanuel: "The interface of the camera just looks bad ... doesn't fit all the other designs"). What was wrong on the
       phone: Snap and Focus were placed next to the old bottom X; since the universal Back moved to the top left (22 Nov) Snap sat
       off screen and Focus on top of the title, over a big empty panel. Now the live camera has one glass dock at the bottom:
       the hint, then a row of tiles (Snap, Type number, Photo, Focus) built like the tiles on the Water page. Snap and Focus are the
       same nodes (their taps stay in index.html); Photo is the app's own data-b3="livephoto"; Type number shows the app's own barcode
       field (#b3BcF, same submit) inside the dock, so the number can be typed without leaving the camera, with or without permission.
       Look: scan-glass.css, block "sj". */
    const SJ_TX = {
        en: { bcT: 'Type the number under the barcode', nmT: 'Type what you ate or want to check', type: 'Type number', photo: 'Take a photo', cam: 'Back to camera', row: 'Camera tools' },
        de: { bcT: 'Tippe die Nummer unter dem Strichcode', nmT: 'Tippe, was du gegessen hast oder prüfen willst', type: 'Nummer tippen', photo: 'Foto machen', cam: 'Zurück zur Kamera', row: 'Kamera-Werkzeuge' },
        es: { bcT: 'Escribe el número bajo el código de barras', nmT: 'Escribe lo que comiste o quieres comprobar', type: 'Escribir número', photo: 'Hacer foto', cam: 'Volver a la cámara', row: 'Herramientas de cámara' }
    };
    const SJ_IC = {
        type: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="6" width="18" height="12" rx="3"/><path d="M7 10h.01M11 10h.01M15 10h.01M7.5 14h9"/></svg>',
        photo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.2l1.2-1.8h6.2L16.3 6h1.2A2.5 2.5 0 0 1 20 8.5v8A2.5 2.5 0 0 1 17.5 19h-11A2.5 2.5 0 0 1 4 16.5z"/><circle cx="12" cy="12.5" r="3.2"/></svg>',
        back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>'
    };
    function sjLang() { let l = 'en'; try { l = (window.LowiLang && window.LowiLang.get && window.LowiLang.get()) || H.lang || 'en'; } catch (e) { } l = String(l).slice(0, 2); return SJ_TX[l] ? l : 'en'; }
    function sjTyping(cam, on) {
        if (!cam) return;
        cam.classList.toggle('sj-typing', !!on);
        const i = cam.querySelector('#b3Bc');
        if (on) { if (i) setTimeout(() => { try { i.focus(); } catch (e) { } }, 60); }
        else { try { if (i) i.blur(); } catch (e) { } cam.classList.remove('typing', 'kb'); if (cam.style && cam.style.removeProperty) cam.style.removeProperty('--b3kb'); }
    }
    function dress(cam) { try { dress1(cam); } catch (e) { } }
    function dress1(cam) {
        if (!cam || cam.__sj || !cam.classList || !D.createElement || typeof cam.addEventListener !== 'function') return;
        cam.__sj = 1; cam.classList.add('sj');
        const bot = cam.querySelector('.b3-cbot'); if (!bot) return;
        const T = SJ_TX[sjLang()], hint = bot.querySelector('#b3Hint');
        /* every typing field says in words what goes in it (grandma test): a line above the barcode field and the food-name field */
        [['#b3BcF', 'sj-q sj-q-bc', T.bcT, 'b3Bc'], ['#b3NmF', 'sj-q sj-q-nm', T.nmT, 'b3Nm']].forEach(x => {
            const f = bot.querySelector(x[0]); if (!f || f.parentElement !== bot) return;
            const l = D.createElement('label'); l.className = x[1]; l.htmlFor = x[3]; l.textContent = x[2]; bot.insertBefore(l, f);
        });
        if (!cam.classList.contains('b3-livebc')) return;
        const row = D.createElement('div'); row.className = 'sj-row'; row.setAttribute('role', 'group'); row.setAttribute('aria-label', T.row);
        const mk = (cls, ic, label) => { const b = D.createElement('button'); b.type = 'button'; b.className = 'sj-b ' + cls; b.innerHTML = ic + '<span>' + label + '</span>'; return b; };
        const snap = cam.querySelector('#b3Snap'), focus = cam.querySelector('#b3Focus');
        const type = mk('sj-type', SJ_IC.type, T.type); type.setAttribute('data-sj', 'type');
        const photo = mk('sj-photo', SJ_IC.photo, T.photo); photo.setAttribute('data-b3', 'livephoto');
        /* 1 Jan 2027: one way to take a photo at a time. While the camera reads it is Snap (this very picture), paused or without the camera it is
           the phone's own camera (scan-glass.css, block "bento") */
        row.appendChild(type); if (snap) row.appendChild(snap); row.appendChild(photo);
        if (focus) row.appendChild(focus);
        if (hint && hint.parentElement === bot) bot.insertBefore(row, hint.nextSibling); else bot.insertBefore(row, bot.firstChild);
        const back = mk('sj-untype', SJ_IC.back, T.cam); back.setAttribute('data-sj', 'untype');
        const form = bot.querySelector('.sj-q-bc') || bot.querySelector('#b3BcF'); if (form && form.parentElement === bot) bot.insertBefore(back, form); else bot.appendChild(back);
        /* a result is up (a typed number was found): the typing field has done its job, the tiles are back for the next product */
        try { new MutationObserver(() => { if (cam.classList.contains('held') && cam.classList.contains('sj-typing')) { cam.classList.remove('sj-typing'); const i = cam.querySelector('#b3Bc'); if (i) { i.value = ''; try { i.blur(); } catch (e) { } } } }).observe(cam, { attributes: true, attributeFilter: ['class'] }); } catch (e) { }
        cam.addEventListener('click', e => {
            /* the app's own "Type the number" buttons (no barcode found, camera off) open the same field in the dock */
            const ct = e.target && e.target.closest && e.target.closest('[data-b3="camtype"]'); if (ct) { sjTyping(cam, true); return; }
            const b = e.target && e.target.closest && e.target.closest('[data-sj]'); if (!b) return;
            e.preventDefault(); sjTyping(cam, b.getAttribute('data-sj') === 'type');
        });
    }
    function sync() {
        const cam = D.getElementById('b3Cam');
        if (cam && !cam.__sj) dress(cam);
        if (cam && cam.parentElement === D.body) adopt(cam);
        if (cam && !cam.__sgx) dockX(cam);
        if (cam) { watchPick(cam); fitPick(cam); }
        const docked = !!(cam && cam.classList.contains('sg-docked') && H.classList.contains('b3-camon'));
        /* Scan is the current page while the camera is open (the lit tab is scan-glass.css) */
        const sb = D.querySelector('#tabbar .tb.scan'), open = !!(cam && H.classList.contains('b3-camon'));
        if (sb && (sb.getAttribute('aria-current') === 'page') !== open) { if (open) sb.setAttribute('aria-current', 'page'); else sb.removeAttribute('aria-current'); }
        if (!docked) {
            /* only when set: classList.remove always rewrites the attribute, which would wake the class observer again */
            if (H.classList.contains('sg-dock')) H.classList.remove('sg-dock');
            const b = bar(); if (b && b.classList.contains('no-page-swipe')) b.classList.remove('no-page-swipe');
        }
    }
    /* a tab tapped while the camera is open: Scan keeps it, any other tab closes it through its own X and then opens */
    D.addEventListener('click', e => {
        if (!H.classList.contains('sg-dock')) return;
        const tb = e.target && e.target.closest && e.target.closest('#tabbar .tb, #tabbar button');
        if (!tb) return;
        const cam = D.getElementById('b3Cam'); if (!cam) return;
        const isScan = tb.classList.contains('scan') || tb.dataset.tab === 'scan';
        if (isScan) { e.preventDefault(); e.stopPropagation(); return; }
        const x = cam.querySelector('[data-b3="camclose"]');
        if (x) x.click();
        if (H.classList.contains('sg-dock')) H.classList.remove('sg-dock');
    }, true);
    /* liquid-glass.js moves its sheet to the end of <body> on load; this sheet follows it so Scan's rules keep the last word */
    function lastSheet() {
        const l = D.getElementById('sgCss');
        if (l && D.body && D.body.lastElementChild !== l) D.body.appendChild(l);
    }
    function boot() {
        sync(); lastSheet();
        window.addEventListener('load', lastSheet, { once: true });
        new MutationObserver(sync).observe(D.body, { childList: true });
        new MutationObserver(sync).observe(H, { attributes: true, attributeFilter: ['class'] });
        const re = () => { const cam = D.getElementById('b3Cam'); if (cam) fitPick(cam); if (cam && cam.classList.contains('sg-docked')) measure(cam); };
        window.addEventListener('resize', re);
        window.addEventListener('orientationchange', () => setTimeout(re, 250));
    }
    if (D.body) boot(); else D.addEventListener('DOMContentLoaded', boot, { once: true });
    window.LowiScanGlass = { sync, measure, dockX, fitPick, dress, typing: sjTyping, TX: SJ_TX };
})();
