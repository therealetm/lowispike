/* LOWiSPIKE creator room inside the app (13 Dec 2026, Emmanuel: "The menu bar disappears when you go into the camera room").
   The third tab no longer leaves the app for studio/: the Studio opens in a frame above Misty's world, and the four-tab bar stays
   under it like in ChatGPT. Another tab closes the frame (the camera stops with it). Studio's own way out (its X or Back) asks the
   app to close the frame (postMessage {lowiStudio:'close'}); if the Studio ever navigates away from studio/ inside the frame,
   the frame closes too, so the app never shows inside itself.
   Off: localStorage lowi.redesign.studframe = '0' (or ?rdsf=0): the tab goes to studio/ as a page again.
   API: window.LowiStudioFrame = { on, open, close, isOpen } */
(function () {
    'use strict';
    const W = typeof window !== 'undefined' ? window : null, D = typeof document !== 'undefined' ? document : null;
    if (!W || !D || W.LowiStudioFrame) return;
    const H = D.documentElement;
    const flag = (() => {
        try { const q = new URLSearchParams(location.search).get('rdsf'); if (q === '0' || q === '1') localStorage.setItem('lowi.redesign.studframe', q); return localStorage.getItem('lowi.redesign.studframe') !== '0'; } catch (e) { return true; }
    })();
    let wrap = null, fr = null;
    const isOpen = () => !!(wrap && H.classList.contains('rd-studon'));
    /* the frame ends just above the tab capsule */
    function fit() {
        if (!wrap) return;
        const t = D.querySelector('#rdDock .rd-tabs'), r = t && t.getBoundingClientRect();
        const gap = r && r.height ? Math.max(0, Math.round(innerHeight - r.top + 8)) : 72;
        wrap.style.setProperty('--rdsf-b', gap + 'px');
    }
    function open() {
        if (!flag) return false;
        if (isOpen()) return true;
        try { sessionStorage.setItem('lowi.quick', String(Date.now())); } catch (e) { }
        wrap = D.createElement('div'); wrap.id = 'rdStudio'; wrap.setAttribute('data-rda', 'skip'); wrap.setAttribute('data-no-bx', '');
        fr = D.createElement('iframe');
        fr.src = 'studio/?hub=1'; fr.title = 'Studio';   /* the Studio screen first; its camera button opens the camera full screen */
        fr.setAttribute('allow', 'camera; microphone; fullscreen; autoplay; clipboard-write');
        fr.addEventListener('load', () => {
            /* the Studio left studio/ inside the frame (an old link back to the app): close the frame instead */
            try { const p = fr.contentWindow.location.pathname || ''; if (!/\/studio\//.test(p)) return close(); } catch (e) { }
            /* the camera fills the screen (no tab bar under its record button); the Studio screen keeps the tabs */
            try { H.classList.toggle('rd-studcam', !/[?&]hub=1/.test(fr.contentWindow.location.search || '') && !/[?&](owner|s=)/.test(fr.contentWindow.location.search || '')); } catch (e) { }
        });
        wrap.appendChild(fr); D.body.appendChild(wrap);
        H.classList.add('rd-studon'); fit();
        return true;
    }
    function close() {
        if (!wrap) { H.classList.remove('rd-studon'); return true; }
        const w = wrap; wrap = null; fr = null;
        H.classList.remove('rd-studon', 'rd-studcam');
        try { const f = w.querySelector('iframe'); if (f) f.src = 'about:blank'; } catch (e) { }   /* stops the camera at once */
        w.remove();
        try { W.dispatchEvent(new CustomEvent('lowi:studio-frame', { detail: { open: false } })); } catch (e) { }
        return true;
    }
    W.addEventListener('message', e => {
        if (e.origin !== location.origin || !e.data || e.data.lowiStudio !== 'close') return;
        if (fr && e.source !== fr.contentWindow) return;
        close();
    });
    W.addEventListener('resize', fit);
    D.addEventListener('keydown', e => { if (e.key === 'Escape' && isOpen()) close(); });
    W.LowiStudioFrame = { on: () => flag, open, close, isOpen, _fit: fit };
})();
