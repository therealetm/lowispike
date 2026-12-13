/* LOWiSPIKE play first (13 Dec 2026, Emmanuel: "I want them to be able to open the link of my app and immediately be able to
   play the game. If they try to go into any other room, that's where we hit them with the App Store ... it says Register. When
   they play the game once we hit them with the App Store and then they'll register").
   A new visitor in a browser (store-page.js marks the phone: localStorage lowi.playfirst = "1", lowi.gate = "try"):
   1. no page before the app, no setup: Home loads and Misty invites them to tap the stream to start the ride (stream-ride.js);
      since 13 Dec 2026, later, the game no longer starts by itself, and the four tabs show Community, Studio and the widget room
      to look at (a tap inside, scrolling up in the chat or down the widget room asks for the account);
   2. leaving the ride, finishing it (Again or Back on its score card), or a tap on the bar opens the store page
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
    let started = false, shown = false, poll = 0, tries = 0, hint = null, touchT = 0;
    /* 13 Dec 2026, later (Emmanuel: "when they go on my link, the game starts immediately. That's annoying ... they're met with the
       companion. That tells them, click the stream behind me to start the game ... they can click into the menu bar and take a peek at
       the community ... the moment they scroll up in the chat, then they get hit with the register ... the studio ... the moment they
       want to click on something, register ... same with the widget room. They can see it, the moment they scroll down or click on
       something, register"): the game no longer starts by itself. Misty invites them; the tabs show each room to look at only. */
    const TX = { en: 'Tap the stream behind me to start the game', de: 'Tipp auf den Strom hinter mir, dann startet das Spiel', es: 'Toca la corriente detrás de mí para empezar el juego' };
    const lang = () => { const l = (H.lang || 'en').slice(0, 2); return TX[l] ? l : 'en'; };
    function store() {
        if (!active()) return false;
        clearInterval(poll); poll = 0; shown = true; set('played'); showHint(false);
        try { const R = W.LowiStreamRide; if (R && R.look && R.look().on && R.exit) R.exit(); } catch (e) { }
        try { if (W.LowiStudioFrame && W.LowiStudioFrame.isOpen && W.LowiStudioFrame.isOpen()) W.LowiStudioFrame.close(); } catch (e) { }
        try { if (W.LowiWardV3 && W.LowiWardV3.isOpen && W.LowiWardV3.isOpen()) W.LowiWardV3.close(); } catch (e) { }
        try { if (W.LowiStorePage && W.LowiStorePage.open) { W.LowiStorePage.open({ register: true }); return true; } } catch (e) { }
        return false;
    }
    function rideOn() { return H.classList.contains('lr-on') || H.classList.contains('lr-wait'); }
    const onHome = () => H.classList.contains('rd-home') && !H.classList.contains('rd-studon') && !H.classList.contains('rd-wardon');
    function showHint(on) {
        if (!on) { if (hint) hint.classList.remove('pf-in'); return; }
        if (!hint) {
            hint = D.createElement('button'); hint.type = 'button'; hint.id = 'pfHint'; hint.className = 'pf-hint';
            hint.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); start(); });
            const st = D.createElement('style'); st.id = 'pfHintCss';
            st.textContent = '.pf-hint{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 78px);z-index:60;transform:translate(-50%,-6px);max-width:min(300px,calc(100vw - 48px));padding:11px 16px;border-radius:20px;border:1px solid rgba(94,234,212,.38);background:linear-gradient(160deg,rgba(28,96,104,.62),rgba(10,40,52,.7));-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);color:#f2fbff;font:600 15px/1.3 -apple-system,BlinkMacSystemFont,"SF Pro Text",system-ui,sans-serif;text-align:center;box-shadow:0 0 22px rgba(94,234,212,.22);opacity:0;pointer-events:none;transition:opacity .4s ease,transform .4s ease}'
                + '.pf-hint::after{content:"";position:absolute;left:50%;bottom:-7px;width:12px;height:12px;margin-left:-6px;transform:rotate(45deg);background:rgba(14,52,64,.9);border-right:1px solid rgba(94,234,212,.38);border-bottom:1px solid rgba(94,234,212,.38)}'
                + '.pf-hint.pf-in{opacity:1;pointer-events:auto;transform:translate(-50%,0);animation:pfBob 3.2s ease-in-out infinite}'
                + '@keyframes pfBob{50%{transform:translate(-50%,4px)}}@media (prefers-reduced-motion:reduce){.pf-hint,.pf-hint.pf-in{animation:none;transition:none}}';
            D.head.appendChild(st); D.body.appendChild(hint);
        }
        hint.textContent = TX[lang()];
        hint.classList.add('pf-in');
    }
    function start() { try { const R = W.LowiStreamRide; if (R && R.canRide && R.canRide() && R.tap()) { started = true; showHint(false); } } catch (e) { } }
    function tick() {
        if (!active() || shown) { clearInterval(poll); poll = 0; showHint(false); return; }
        if (rideOn()) { started = true; showHint(false); return; }
        let can = false; try { const R = W.LowiStreamRide; can = !!(R && R.canRide && R.canRide()); } catch (e) { }
        if (!can) { if (++tries > 60 && !started) store(); return; }   /* about 25 s and no game (no 3D, reduced motion, Calm): the store page */
        showHint(onHome() && !D.querySelector('.lsp'));
    }
    function boot() {
        if (!active()) return;
        H.classList.add('pf-on');
        if (get() === 'played') { store(); return; }
        poll = setInterval(tick, 420); frameWatch();
        /* the ride ended or was left: the store page */
        try {
            new MutationObserver(() => {
                if (!active()) { H.classList.remove('pf-on'); showHint(false); return; }
                if (H.classList.contains('lr-on')) { started = true; return; }
                if (started && !shown && !rideOn()) store();
            }).observe(H, { attributes: true, attributeFilter: ['class'] });
        } catch (e) { }
    }
    /* a look at the rooms: the four tabs work; anything else in the bar, a tap inside Community, the widget room or the Studio, and
       Again on the score card open the store page with Register */
    const block = e => { e.preventDefault(); e.stopPropagation(); store(); };
    D.addEventListener('click', e => {
        if (!active() || shown) return;
        const t = e.target && e.target.closest ? e.target : null; if (!t) return;
        if (t.closest('#pfHint')) return;
        if (t.closest('#rdDock')) { if (!t.closest('.rd-t')) block(e); return; }
        if (t.closest('.lr-again') || t.closest('#tab-foryou') || t.closest('#rdWard3')) { block(e); return; }
    }, true);
    /* scrolling: up in the chat (older messages) or down the widget room is "wanting more": Register. Only a scroll that follows a
       touch or the wheel counts, never the chat sticking itself to the bottom. */
    const touched = () => { touchT = Date.now(); };
    for (const ev of ['touchstart', 'touchmove', 'wheel', 'pointerdown']) D.addEventListener(ev, touched, { capture: true, passive: true });
    const tops = new WeakMap();
    D.addEventListener('scroll', e => {
        if (!active() || shown) return;
        const t = e.target; if (!t || t.nodeType !== 1) return;
        const y = t.scrollTop, was = tops.has(t) ? tops.get(t) : y; tops.set(t, y);
        if (Date.now() - touchT > 1200) return;
        if (t.id === 'cmList') { if (y < was - 24) store(); return; }
        if (t.closest && t.closest('#rdWard3') && y > 40) store();
    }, true);
    /* the Studio is a page in a frame: a tap inside it is caught there (watched only on a play-first visit, boot) */
    const frameWatch = () => setInterval(() => {
        if (!active() || shown) return;
        const f = D.querySelector('#rdStudio iframe'); let d = null; try { d = f && f.contentDocument; } catch (e) { }
        if (!d || d.__pf) return; d.__pf = 1;
        d.addEventListener('click', e => { if (active() && !shown) block(e); }, true);
    }, 500);
    /* Back on the account form: back to the store page, not to the old start screen */
    D.addEventListener('click', e => {
        if (!active()) return;
        const t = e.target && e.target.closest ? e.target : null;
        if (t && t.closest('#r2gate [data-r2a="home"]')) { e.preventDefault(); e.stopPropagation(); try { W.LowiR2.hideGate(true); } catch (x) { } shown = false; store(); }
    }, true);
    /* the account exists: this phone is done with play first. When its setup is done, the Home Screen question (account-ask.js) */
    W.addEventListener('lowi:setup-done', () => {
        const f = get(); if ((f !== '1' && f !== 'played') || !account()) return;
        set('done'); H.classList.remove('pf-on');
        try { if (W.LowiAccountAsk && W.LowiAccountAsk.afterSignup) W.LowiAccountAsk.afterSignup(); } catch (e) { }
    });
    W.LowiPlayFirst = { active, store, start, state: () => ({ flag: get(), started, shown }), _want: want, _tx: TX };
    if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', boot); else boot();
})(typeof window !== 'undefined' ? window : null, typeof document !== 'undefined' ? document : null);
