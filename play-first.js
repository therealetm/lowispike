/* LOWiSPIKE play first (13 Dec 2026, Emmanuel: "I want them to be able to open the link of my app and immediately be able to
   play the game. If they try to go into any other room, that's where we hit them with the App Store ... it says Register. When
   they play the game once we hit them with the App Store and then they'll register").
   A new visitor in a browser (store-page.js marks the phone: localStorage lowi.playfirst = "1", lowi.gate = "try"):
   1. no page before the app, no setup: Home loads and the ride (stream-ride.js) starts by itself as soon as the world is ready;
   2. leaving the ride, finishing it (Again or Back on its score card), or a tap on the bar or the tabs opens the store page
      (store-page.js) with Register; the mark becomes "played", so a later visit opens on that page;
   3. Register opens the account form; Back on the form returns to the store page. After the account, setup runs as always, and
      when it is done the Home Screen question comes (account-ask.js afterSignup: which phone, which browser, then the guide).
   Where the ride cannot run (reduced motion, no 3D, Calm mode) the store page opens after a short wait instead.
   Never in the installed app, never with an account, never on a deep link. Off: localStorage lowi.playfirst = "0".
   API: window.LowiPlayFirst = { active, state, store } */
(function (W, D) {
    'use strict';
    if (!W || !D || W.LowiPlayFirst) return;
    const H = D.documentElement, KEY = 'lowi.playfirst';
    const get = () => { try { return localStorage.getItem(KEY) || ''; } catch (e) { return ''; } };
    const set = v => { try { localStorage.setItem(KEY, v); } catch (e) { } };
    const standalone = () => { try { return !!(navigator.standalone || (W.matchMedia && matchMedia('(display-mode: standalone)').matches)); } catch (e) { return false; } };
    const account = () => { try { const j = JSON.parse(localStorage.getItem('lowi.auth') || 'null'); return !!(j && j.user && !j.user.is_anonymous && j.user.email); } catch (e) { return false; } };
    const deep = () => { try { return !!(W.LowiStorePage && W.LowiStorePage.deep && W.LowiStorePage.deep()); } catch (e) { return false; } };
    /* pure: is this visit a play-first visit? */
    function want(o) { return (o.flag === '1' || o.flag === 'played') && !o.account && !o.standalone && !o.deep; }
    const active = () => want({ flag: get(), account: account(), standalone: standalone(), deep: deep() });
    let started = false, shown = false, poll = 0, tries = 0;
    function store() {
        if (!active()) return false;
        clearInterval(poll); poll = 0; shown = true; set('played');
        try { const R = W.LowiStreamRide; if (R && R.look && R.look().on && R.exit) R.exit(); } catch (e) { }
        try { if (W.LowiStorePage && W.LowiStorePage.open) { W.LowiStorePage.open({ register: true }); return true; } } catch (e) { }
        return false;
    }
    function rideOn() { return H.classList.contains('lr-on') || H.classList.contains('lr-wait'); }
    function tryStart() {
        if (!active() || started || shown) { clearInterval(poll); poll = 0; return; }
        tries++;
        if (rideOn()) { started = true; clearInterval(poll); poll = 0; return; }
        let ok = false;
        try { const R = W.LowiStreamRide; ok = !!(R && R.canRide && R.canRide() && R.tap()); } catch (e) { ok = false; }
        if (ok) { started = true; clearInterval(poll); poll = 0; return; }
        if (tries > 60) store();   /* about 25 s and no game (no 3D, reduced motion, Calm): the store page is the way in */
    }
    function boot() {
        if (!active()) return;
        H.classList.add('pf-on');
        if (get() === 'played') { store(); return; }
        poll = setInterval(tryStart, 420);
        /* the ride ended or was left: the store page */
        try {
            new MutationObserver(() => {
                if (!active()) { H.classList.remove('pf-on'); return; }
                if (H.classList.contains('lr-on')) { started = true; return; }
                if (started && !shown && !rideOn()) store();
            }).observe(H, { attributes: true, attributeFilter: ['class'] });
        } catch (e) { }
    }
    /* any other room: the bar and the tabs (before the ride begins they are on screen), and Again on the score card */
    D.addEventListener('click', e => {
        if (!active()) return;
        const t = e.target && e.target.closest ? e.target : null; if (!t) return;
        if (t.closest('#rdDock') || t.closest('.lr-again')) { e.preventDefault(); e.stopPropagation(); store(); return; }
        /* Back on the account form: back to the store page, not to the old start screen */
        if (t.closest('#r2gate [data-r2a="home"]')) { e.preventDefault(); e.stopPropagation(); try { W.LowiR2.hideGate(true); } catch (x) { } shown = false; store(); }
    }, true);
    /* the account exists: this phone is done with play first. When its setup is done, the Home Screen question (account-ask.js) */
    W.addEventListener('lowi:setup-done', () => {
        const f = get(); if ((f !== '1' && f !== 'played') || !account()) return;
        set('done'); H.classList.remove('pf-on');
        try { if (W.LowiAccountAsk && W.LowiAccountAsk.afterSignup) W.LowiAccountAsk.afterSignup(); } catch (e) { }
    });
    W.LowiPlayFirst = { active, store, state: () => ({ flag: get(), started, shown }), _want: want };
    if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', boot); else boot();
})(typeof window !== 'undefined' ? window : null, typeof document !== 'undefined' ? document : null);
