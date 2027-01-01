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
        under(gap);
    }
    /* 13 Dec 2026, norm (Emmanuel's drawing: the bottom navigation "muss auf Bibliothek und Settings denselben Frosted-Glass-Effekt
       erhalten. Der tatsächliche Hintergrund bleibt sichtbar ... Sie darf nicht wie eine deckende Fläche aussehen"): while the Studio
       menu is what you see, the frame runs to the bottom edge and the menu scrolls under the frosted navigation (the menu keeps that
       much room below its last widget, studio/hub.css --nav-b). A page opened from the menu keeps the frame above the navigation,
       so none of its own bottom buttons end up under it. */
    let fullT = 0;
    function under(gap) {
        if (!wrap || !fr) return;
        let menu = false;
        try {
            const d = fr.contentDocument, w = fr.contentWindow;
            if (d && isOpen() && d.documentElement.classList.contains('st-hub') && d.querySelector('.st-hubw')) {
                const e = d.elementFromPoint(w.innerWidth / 2, Math.min(w.innerHeight - 4, innerHeight * .45));
                menu = !!(e && e.closest && (e.closest('.st-hubw,.st-set,#stTourUI') && !d.documentElement.classList.contains('stt-page') || (e.closest('#st') && !e.closest('.ld-page,.st-page,#view'))));
                d.documentElement.style.setProperty('--nav-b', (gap || 72) + 'px');
            }
        } catch (e) { menu = false; }
        wrap.classList.toggle('rdsf-full', menu);
    }
    const HUB = 'studio/?hub=1';
    /* 13 Dec 2026 (Emmanuel: "when you go from the chat to Studio ... it goes white for a second"): the frame is made once, early and
       hidden (rdsf-pre), and kept when another tab is chosen, so the third tab shows a page that has already painted. The page itself
       stays invisible until it has loaded (rdsf-wait), so a frame that is still loading shows the app's veil, never white. */
    let tries = 0, again = 0;
    function studioIn(f) { try { const w = f.contentWindow; return !!w.STUDIO; } catch (e) { return true; } }
    function retry() {
        clearTimeout(again);
        const ms = Math.min(30000, 2000 * Math.pow(2, Math.min(tries, 4))); tries++;
        again = setTimeout(() => { if (fr) { try { fr.src = HUB; } catch (e) { } } }, ms);
    }
    function first() { try { const S = fr && fr.contentWindow && fr.contentWindow.StudioHome; if (S && S.openFirst) S.openFirst(); } catch (e) { } }
    function make() {
        if (wrap) return;
        wrap = D.createElement('div'); wrap.id = 'rdStudio'; wrap.className = 'rdsf-pre'; wrap.setAttribute('data-rda', 'skip'); wrap.setAttribute('data-no-bx', '');
        fr = D.createElement('iframe'); fr.className = 'rdsf-wait';
        fr.src = HUB; fr.title = 'Studio';   /* the Studio screen first; its camera button opens the camera full screen */
        fr.setAttribute('allow', 'camera; microphone; fullscreen; autoplay; clipboard-read; clipboard-write');
        const f = fr;
        f.addEventListener('load', () => {
            /* the Studio left studio/ inside the frame (an old link back to the app): close the frame instead */
            try { const p = f.contentWindow.location.pathname || ''; if (!/\/studio\//.test(p)) return destroy(); } catch (e) { }
            /* 16 Dec 2026 (the owner, a screenshot of GitHub's "unicorn" error page inside the Studio tab: "Wtf?"): the host had a short
               outage while the frame loaded, and the kept frame then showed that error page for good. A page without the Studio in it
               is never shown: the veil stays and the frame asks again (2, 4, 8 ... up to 30 s); the next open of the tab also asks again. */
            if (!studioIn(f)) { f.classList.add('rdsf-wait'); retry(); return; }
            tries = 0;
            f.classList.remove('rdsf-wait');
            cam();
        });
        wrap.appendChild(fr); D.body.appendChild(wrap);
    }
    /* the camera fills the screen (no tab bar under its record button); the Studio screen keeps the tabs */
    function cam() {
        let on = false;
        try { const q = fr && fr.contentWindow.location.search || ''; on = isOpen() && !/[?&]hub=1/.test(q) && !/[?&](owner|s=)/.test(q); } catch (e) { }
        H.classList.toggle('rd-studcam', on);
    }
    function open() {
        if (!flag) return false;
        if (isOpen()) return true;
        try { sessionStorage.setItem('lowi.quick', String(Date.now())); } catch (e) { }
        /* 29 Dec 2026: the Studio opens on the first tab of your own order: a fresh page reads the order itself, a kept one is asked */
        if (!wrap) { try { sessionStorage.removeItem('lowi.studio.hubtab'); } catch (e) { } }
        make(); first();
        if (tries && fr) { tries = 0; clearTimeout(again); try { fr.src = HUB; } catch (e) { } }   /* a frame left on an error page asks again at once */
        wrap.classList.remove('rdsf-pre');
        H.classList.add('rd-studon'); fit(); cam();
        clearInterval(fullT); fullT = setInterval(() => { if (isOpen()) fit(); }, 400);
        return true;
    }
    /* 28 Dec 2026, "Turn into AI cooking video" in the chat's stats popup: the Studio's Food video with the meal already in it.
       o = {photo: Blob, title, steps: [food, ...]}. The frame may still be loading; it is asked until its tool is there (20 s). */
    let askT = 0;
    /* 30 Dec 2026 (cook-film.js, "any dish becomes a video with you in it"): how = {from: element}: the Studio opens over the page that
       element is on, full height and above it, instead of as the Studio tab. The page underneath stays exactly as it was, and Back (the
       page's own, the phone's, Escape) closes only this. */
    let over = false;
    function lay(from) {
        let z = 245; try { for (let e = from; e && e !== D.body; e = e.parentElement) { const v = parseInt(W.getComputedStyle(e).zIndex, 10); if (v >= z && v < 100000) z = v; } } catch (e) { }
        try { if (W.LowiMeal && W.LowiMeal.topZ) z = Math.max(z, W.LowiMeal.topZ() - 1); } catch (e) { }
        over = true; wrap.classList.add('rdsf-over'); wrap.style.zIndex = String(z + 1); wrap.setAttribute('role', 'dialog'); wrap.setAttribute('aria-modal', 'true');
        try { if (W.LowiBackStack) W.LowiBackStack.push('studio:over', () => close()); } catch (e) { }
    }
    function lift() {
        if (!over) return; over = false; try { if (W.LowiBackStack) W.LowiBackStack.drop('studio:over'); } catch (e) { }
        if (wrap) { wrap.classList.remove('rdsf-over'); wrap.style.zIndex = ''; wrap.removeAttribute('role'); wrap.removeAttribute('aria-modal'); }
    }
    D.addEventListener('keydown', e => { if (over && e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); } }, true);
    function food(o, how) {
        if (!open()) return false; if (how && wrap) { lay(how.from); o = Object.assign({ back: true }, o); }
        clearInterval(askT); let n = 0;
        const go = () => { if (!isOpen() || ++n > 80) { clearInterval(askT); return; } try { const M = fr && fr.contentWindow && fr.contentWindow.StudioAiMedia; if (M && M.openFood && !fr.classList.contains('rdsf-wait')) { clearInterval(askT); M.openFood(o); } } catch (e) { clearInterval(askT); } };
        askT = setInterval(go, 250); go(); return true;
    }
    /* 29 Dec 2026, "your video is ready" (video-ready.js): the Studio with that video open. The same waiting as food() */
    function video(id) {
        if (!open()) return false; clearInterval(askT); let n = 0;
        const go = () => { if (!isOpen() || ++n > 80) { clearInterval(askT); return; } try { const V = fr && fr.contentWindow && fr.contentWindow.StudioShelf; if (V && V.open && !fr.classList.contains('rdsf-wait')) { clearInterval(askT); V.open(String(id)); } } catch (e) { clearInterval(askT); } };
        askT = setInterval(go, 250); go(); return true;
    }
    /* 1 Jan 2027, "What I eat in a day" (the Kitchen): o = {day, key} or {job: id}, always over the page it came from */
    function day(o, how) {
        if (!open()) return false; if (wrap) lay(how && how.from); clearInterval(askT); let n = 0;
        const go = () => { if (!isOpen() || ++n > 80) { clearInterval(askT); return; } try { const M = fr && fr.contentWindow && fr.contentWindow.StudioDayFilm; if (M && M.open && !fr.classList.contains('rdsf-wait')) { clearInterval(askT); M.open(o); } } catch (e) { clearInterval(askT); } };
        askT = setInterval(go, 250); go(); return true;
    }
    /* 29 Dec 2026, "More photos of you" under your own profile picture: the Studio with that page open */
    function me() {
        if (!open()) return false; clearInterval(askT); let n = 0;
        const go = () => { if (!isOpen() || ++n > 80) { clearInterval(askT); return; } try { const M = fr && fr.contentWindow && fr.contentWindow.StudioMe; if (M && M.open && !fr.classList.contains('rdsf-wait')) { clearInterval(askT); M.open(); } } catch (e) { clearInterval(askT); } };
        askT = setInterval(go, 250); go(); return true;
    }
    function close() {
        clearInterval(askT);
        H.classList.remove('rd-studon', 'rd-studcam'); clearInterval(fullT); fullT = 0; lift();
        if (!wrap) return true;
        wrap.classList.add('rdsf-pre');
        /* the camera (or any page opened from a tile) stops at once: the frame goes back to the Studio screen */
        try { const q = fr.contentWindow.location.search || ''; if (!/^\?hub=1$/.test(q)) { fr.classList.add('rdsf-wait'); fr.src = HUB; } } catch (e) { try { fr.src = HUB; } catch (x) { } }
        try { W.dispatchEvent(new CustomEvent('lowi:studio-frame', { detail: { open: false } })); } catch (e) { }
        return true;
    }
    function destroy() {
        H.classList.remove('rd-studon', 'rd-studcam'); lift();
        if (!wrap) return true;
        const w = wrap; wrap = null; fr = null;
        try { const f = w.querySelector('iframe'); if (f) f.src = 'about:blank'; } catch (e) { }   /* stops the camera at once */
        w.remove();
        try { W.dispatchEvent(new CustomEvent('lowi:studio-frame', { detail: { open: false } })); } catch (e) { }
        return true;
    }
    /* made in the background once the app is calm (not during the game, not for a first-time visitor still on the gate) */
    function warm() {
        if (!flag || wrap || !H.classList.contains('rd-p1') || H.classList.contains('lr-on') || D.hidden) return;
        if (!D.getElementById('main') || D.getElementById('main').classList.contains('hidden')) return;
        try { sessionStorage.removeItem('lowi.studio.hubtab'); } catch (e) { }   /* a new visit: the first tab, not the one of the last one */
        try { make(); } catch (e) { }
    }
    if (D.readyState === 'complete') setTimeout(warm, 4000); else W.addEventListener('load', () => setTimeout(warm, 4000));
    W.addEventListener('lowi:setup-done', () => setTimeout(warm, 4000));
    /* 20 Dec 2026 (studio-pay): back from paying for the Studio, its tab opens by itself (studio/member.js sets lowi.studio.reopen) */
    try { const r = +localStorage.getItem('lowi.studio.reopen') || 0; if (r) { localStorage.removeItem('lowi.studio.reopen'); if (Date.now() - r < 120000) setTimeout(() => { const b = D.querySelector('#rdDock .rd-t[data-rd="studio"]'); if (b) b.click(); }, 1500); } } catch (e) { }
    W.addEventListener('message', e => {
        if (e.origin !== location.origin || !e.data || e.data.lowiStudio !== 'close') return;
        if (fr && e.source !== fr.contentWindow) return;
        close();
    });
    W.addEventListener('resize', fit);
    D.addEventListener('keydown', e => { if (e.key === 'Escape' && isOpen()) close(); });
    W.LowiStudioFrame = { on: () => flag, open, close, food, video, me, destroy, isOpen, warm, day, _fit: fit };
})();
