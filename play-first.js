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
   20 Dec 2026 (one-door; Emmanuel: "You need to check every door that leads to signing up and registering, you know when they see
   the App Store and when they see the sign on, and we need to make a universal because it's getting too much and annoying ... I like
   how higgsfield does it"): the visitor is inside the app as before, but what used to "hit them with the App Store" now opens the
   ONE sign-up sheet (one-door.js) with a line that says why; closing it leaves them where they were, and the guard stays on. The
   store page, the account form and the old start screen no longer open from here. A visitor is now everyone without an account who
   is not using the app as a guest: also on a deep link, in the Home Screen app, and on a phone whose account went away (index.html
   R2.visitor, the same rule). Scrolling up in the chat asks once per visit, not every time.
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
    const guest = () => { try { const g = localStorage.getItem('lowi.gate'); return g === 'try' || g === 'skip'; } catch (e) { return false; } };
    /* pure: is this visit a visitor's visit? (20 Dec 2026: no longer limited to a plain link in a browser; o.guest = using the app as a guest) */
    function want(o) { return !o.account && o.flag !== '0' && (o.flag === '1' || o.flag === 'played' || !o.guest); }
    const active = () => want({ flag: get(), account: account(), guest: guest() });
    let started = false, shown = false, poll = 0, tries = 0, hint = null, touchT = 0;
    /* 13 Dec 2026, later (Emmanuel: "when they go on my link, the game starts immediately. That's annoying ... they're met with the
       companion. That tells them, click the stream behind me to start the game ... they can click into the menu bar and take a peek at
       the community ... the moment they scroll up in the chat, then they get hit with the register ... the studio ... the moment they
       want to click on something, register ... same with the widget room. They can see it, the moment they scroll down or click on
       something, register"): the game no longer starts by itself. Misty invites them; the tabs show each room to look at only. */
    const TX = { en: 'Tap the stream behind me to start the game', de: 'Tipp auf den Strom hinter mir, dann startet das Spiel', es: 'Toca la corriente detrás de mí para empezar el juego' };
    const lang = () => { const l = (H.lang || 'en').slice(0, 2); return TX[l] ? l : 'en'; };
    /* what the visitor reached for decides the one line of the sheet */
    function whyOf(t) {
        if (!t || !t.closest) return 'start';
        if (t.closest('.lr-again')) return 'start';
        if (t.closest('#rdStudio')) return 'studio';
        if (t.closest('#rdWard3')) return 'start';
        if (t.closest('[data-chat="react"], [data-cm="react"], .cm-heart, [data-chat="heart"], [data-chat="like"]')) return 'heart';
        if (t.closest('[data-pp="meal"], .cmp-card, .chat-meal, [data-chat="meal"], [data-lm="recipe"]')) return 'recipe';
        if (t.closest('[data-lm="save"]')) return 'save';
        if (t.closest('[data-pp="follow"], [data-fm="follow"], .lm-follow')) return 'follow';
        if (t.closest('.rm-tab') && !t.closest('.rm-tab[data-rm="chat"]')) return 'start';   /* 27 Dec 2026: a tap on For You, Ranking or Feed is not "Join the chat" */
        if (t.closest('#tab-foryou')) return 'chat';
        return 'start';
    }
    function store(why) {
        if (!active()) return false;
        showHint(false);
        try { const R = W.LowiStreamRide; if (R && R.look && R.look().on && R.exit) R.exit(); } catch (e) { }
        try { const Dr = W.LowiOneDoor; if (Dr && Dr.open) { if (!Dr.isOpen()) Dr.open({ why: typeof why === 'string' ? why : 'start' }); return true; } } catch (e) { }
        try { if (W.LowiR2 && W.LowiR2.showGate) { W.LowiR2.showGate('signup'); return true; } } catch (e) { }
        return false;
    }
    function rideOn() { return H.classList.contains('lr-on') || H.classList.contains('lr-wait'); }
    const onHome = () => H.classList.contains('rd-home') && !H.classList.contains('rd-studon') && !H.classList.contains('rd-wardon');
    /* 15 Dec 2026 (Emmanuel: "the bubble that tells them to click on the stream behind them should be the bubble coming from the
       companion ... There's no point on having extra bubbles"): no bubble of our own any more. She says it herself, in her own
       speech bubble (jelly-talk.js pin), again and again until the ride starts; a tap on her bubble starts it. */
    function showHint(on) {
        const J = W.LowiJellyTalk; if (!J || !J.pin) return;
        try { if (on) { J.pin(TX[lang()], start); hint = true; } else if (hint) { J.pin(''); hint = null; } } catch (e) { }
    }
    function start() { try { const R = W.LowiStreamRide; if (R && R.canRide && R.canRide() && R.tap()) { started = true; showHint(false); } } catch (e) { } }
    function tick() {
        if (!active() || shown) { clearInterval(poll); poll = 0; showHint(false); return; }
        if (rideOn()) { started = true; showHint(false); return; }
        let can = false; try { const R = W.LowiStreamRide; can = !!(R && R.canRide && R.canRide()); } catch (e) { }
        if (!can) return;   /* no game on this phone (no 3D, reduced motion, Calm): nothing opens by itself any more; the Chat shows the way to the account */
        showHint(onHome() && !D.querySelector('.lsp'));
    }
    function boot() {
        if (!active()) return;
        H.classList.add('pf-on');
        poll = setInterval(tick, 420); frameWatch();
        /* the ride ended or was left: the store page */
        try {
            new MutationObserver(() => {
                if (!active()) { H.classList.remove('pf-on'); showHint(false); return; }
                if (H.classList.contains('lr-on')) { started = true; return; }
                if (started && !shown && !rideOn()) { started = false; store('start'); }   /* the ride ended or was left: the sheet, once */
            }).observe(H, { attributes: true, attributeFilter: ['class'] });
        } catch (e) { }
    }
    /* a look at the rooms: the four tabs work; anything else in the bar, a tap inside Community, the widget room or the Studio, and
       Again on the score card open the store page with Register */
    const block = e => { e.preventDefault(); e.stopPropagation(); store(whyOf(e.target)); };
    D.addEventListener('click', e => {
        if (!active() || shown) return;
        if (e.isTrusted === false) return;   /* 20 Dec 2026: only a real tap asks; the app's own clicks (the chat opening its tab at start) pass */
        const t = e.target && e.target.closest ? e.target : null; if (!t) return;
        if (t.closest('#jtBubble') || t.closest('#odSheet, .od-scrim, [data-od-door]')) return;   /* her bubble with the invite; the sheet and a room's own account buttons (27 Dec 2026, one-door.js accountHTML) */
        if (t.closest('.pp-ov, .lm-page')) { if (t.closest('[data-pp="follow"], [data-pp="more"], [data-lm="save"], [data-lm="recipe"], .lm-follow, [data-fm]')) block(e); return; }   /* a person's page and a meal are free to look at */
        if (t.closest('#rdDock')) { if (!t.closest('.rd-t')) block(e); return; }
        if (t.closest('.lr-again') || t.closest('#tab-foryou') || t.closest('#rdWard3')) { block(e); return; }
    }, true);
    /* scrolling: up in the chat (older messages) or down the widget room is "wanting more": Register. Only a scroll that follows a
       touch or the wheel counts, never the chat sticking itself to the bottom. */
    const touched = () => { touchT = Date.now(); };
    for (const ev of ['touchstart', 'touchmove', 'wheel', 'pointerdown']) D.addEventListener(ev, touched, { capture: true, passive: true });
    const tops = new WeakMap(); let asked = false;
    D.addEventListener('scroll', e => {
        if (!active() || shown) return;
        const t = e.target; if (!t || t.nodeType !== 1) return;
        const y = t.scrollTop, was = tops.has(t) ? tops.get(t) : y; tops.set(t, y);
        if (Date.now() - touchT > 1200) return;
        if (asked) return;   /* scrolling asks once per visit */
        if (t.id === 'cmList') { if (y < was - 24) { asked = true; store('chat'); } return; }
        if (t.closest && t.closest('#rdWard3') && y > 40) { asked = true; store('start'); }
    }, true);
    /* the Studio is a page in a frame: a tap inside it is caught there (watched only on a play-first visit, boot) */
    const frameWatch = () => setInterval(() => {
        if (!active() || shown) return;
        const f = D.querySelector('#rdStudio iframe'); let d = null; try { d = f && f.contentDocument; } catch (e) { }
        if (!d || d.__pf) return; d.__pf = 1;
        d.addEventListener('click', e => { if (active() && !shown) { e.preventDefault(); e.stopPropagation(); store('studio'); } }, true);
    }, 500);
    /* the account exists: this phone is done with play first. When its setup is done, the Home Screen question (account-ask.js) */
    W.addEventListener('lowi:setup-done', () => {
        if (!account()) return; const f = get();
        if (f === '1' || f === 'played') set('done');
        H.classList.remove('pf-on');
        /* the one automatic install offer: once per phone, after the account (index.html R2.installOnce) */
        try { if (W.LowiR2 && W.LowiR2.installOnce) W.LowiR2.installOnce(); } catch (e) { }
    });
    W.LowiPlayFirst = { active, store, start, state: () => ({ flag: get(), started, shown }), _want: want, _tx: TX };
    if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', boot); else boot();
})(typeof window !== 'undefined' ? window : null, typeof document !== 'undefined' ? document : null);
