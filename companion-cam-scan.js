/* LOWiSPIKE companion-cam-scan (9 Dec 2026, Emmanuel: "That add companion / activate companion is in our main camera, but also in the
   Spoken camera and the content creator. Everywhere where you can record yourself."). The app's main camera (Scan's live camera,
   #b3Cam, dressed by scan-glass.js) gets one more tile in its tool row: Video, with her face. A tap lets the scan camera go and opens
   the companion camera page (companion-cam.js, loaded on this first tap, not at start); its round Back comes back to the scan camera.
   Barcode, Snap, Type number, Photo and Focus stay exactly as they are: this file only adds the tile and never touches index.html. */
(function () {
    'use strict';
    const W = window, D = document;
    if (W.LowiCompanionCamScan) return;
    const SRC = (D.currentScript && D.currentScript.src) || '';
    const BASE = SRC ? SRC.replace(/[^/]*$/, '') : '';
    const VER = (SRC.match(/[?&]v=([^&]+)/) || [])[1] || '';
    const TX = {
        en: ['Video', 'Record a video with her on your shoulder'],
        de: ['Video', 'Ein Video mit ihr auf deiner Schulter aufnehmen'],
        es: ['Vídeo', 'Grabar un vídeo con ella en tu hombro']
    };
    const lang = () => { let l = 'en'; try { l = (W.LowiLang && W.LowiLang.get && W.LowiLang.get()) || D.documentElement.lang || 'en'; } catch (e) { } l = String(l).slice(0, 2).toLowerCase(); return TX[l] ? l : 'en'; };
    const ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.5c4.4 0 7.5 3.2 7.5 7.2 0 3.6-2.5 6.3-5.6 6.3h-3.8C7 17 4.5 14.3 4.5 10.7c0-4 3.1-7.2 7.5-7.2z"/><circle cx="9.6" cy="10.5" r="1.1" fill="currentColor" stroke="none"/><circle cx="14.4" cy="10.5" r="1.1" fill="currentColor" stroke="none"/><path d="M8.5 17l-1 3.5M12 17v3.5M15.5 17l1 3.5"/></svg>';
    let loading = null;
    function q(u) { return BASE + u + (VER ? '?v=' + VER : ''); }
    function js(u) { return new Promise((ok, no) => { const s = D.createElement('script'); s.src = q(u); s.async = false; s.onload = ok; s.onerror = no; D.head.appendChild(s); }); }
    /* the camera page's files come on the first tap (nothing extra at app start) */
    function load() {
        if (W.LowiCompanionCam) return Promise.resolve(W.LowiCompanionCam);
        if (loading) return loading;
        if (!D.getElementById('ccamCss')) { const l = D.createElement('link'); l.id = 'ccamCss'; l.rel = 'stylesheet'; l.href = q('companion-cam.css'); D.head.appendChild(l); }
        loading = (W.LowiCompanionCamCore ? Promise.resolve() : js('companion-cam-core.js')).then(() => js('companion-cam.js')).then(() => W.LowiCompanionCam)
            .catch(() => null).finally(() => { loading = null; });
        return loading;
    }
    /* the scanner's own X (index.html closeScanner: its camera stops) */
    function shutScan() { const cam = D.getElementById('b3Cam'), x = cam && cam.querySelector('[data-b3="camclose"]'); if (x) x.click(); }
    /* one step back: the live scan camera again, the way Home's Scan opens it */
    function backToScan() {
        try { if (W.LowiLiving && W.LowiLiving.scan) W.LowiLiving.scan('live'); else if (W.LowiDex && W.LowiDex.scan) W.LowiDex.scan('live'); } catch (e) { }
    }
    function go() {
        load().then(CC => {
            if (!CC) return;
            shutScan();   /* the scan camera lets go first: one camera at a time */
            CC.open({ onClose: backToScan });
        });
    }
    function dress(cam) {
        const row = cam && cam.querySelector('.sj-row'); if (!row || row.querySelector('.sj-her') || cam.classList.contains('b3-livebc')) return;   /* 1 Jan 2027: not on the barcode scanner (one job per screen); the Studio's cameras keep it */
        const T = TX[lang()], b = D.createElement('button'); b.type = 'button'; b.className = 'sj-b sj-her';
        b.setAttribute('aria-label', T[1]); b.innerHTML = ICON + '<span>' + T[0] + '</span>';
        b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); go(); });
        row.appendChild(b);
    }
    let tries = 0;
    function sync() {
        const cam = D.getElementById('b3Cam'); if (!cam) { tries = 0; return; }
        if (cam.querySelector('.sj-row')) { dress(cam); tries = 0; return; }
        if (cam.classList.contains('b3-livebc') && tries++ < 8) setTimeout(sync, 120);   /* scan-glass.js builds the row a moment later */
    }
    function boot() {
        sync();
        new MutationObserver(sync).observe(D.body, { childList: true });
        new MutationObserver(sync).observe(D.documentElement, { attributes: true, attributeFilter: ['class'] });
    }
    if (D.body) boot(); else D.addEventListener('DOMContentLoaded', boot, { once: true });
    W.LowiCompanionCamScan = { sync, load, open: go };
})();
