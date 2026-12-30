/* tutorial.js: the replayable tutorial (Oct 19 2026, Emmanuel: "a tutorial button [in Settings] ... our companion takes you through
   everything from the beginning, as if you were new. Obviously, you can skip if you already know this.").
   Settings > Tutorial calls LowiTutorial.start(). The user's own companion (LowiBirthCompanion.svg/get, Misty until they have one)
   walks them through the steps in tutorial-steps.js: a spotlight on the real Home control plus one glass card.
   - Plays as if new, but reads and writes NO app data. Its only key is localStorage 'lowi.tutorial.v1' {v, at, done, skipped}.
   - Every step: Back, Skip (the rest of this part), Next; Skip all on every step; Esc = Skip all, arrow keys move.
   - 30 Dec 2026: eight cards, one walk. The finger taps the real button in the bar, the real room opens under the card (OPEN, room:
     true) and stays open until a card belongs somewhere else; the card sits low, just above the bar (step.low).
   - Never covers or blocks anything else (bug hunt round 8 lesson): while setup / the sign-in gate, any other dialog or sheet
     (any visible [aria-modal=true], the Day card's BUSY list) or Misty's flight is up, the tour hides itself completely and comes
     back where it was once things are quiet. It never opens panels itself, so it can't get stuck behind one.
   API: window.LowiTutorial = { start(opts), stop(reason), isOn(), step(), core } ; window event 'lowi:tutorial' {on, step, reason}. */
(function () {
    'use strict';
    const W = window, D = document, H = D.documentElement, S = W.LowiTutorialSteps;
    if (!S || W.LowiTutorial) return;
    const KEY = 'lowi.tutorial.v1';
    const $ = s => D.querySelector(s);
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const lang = () => { let l = 'en'; try { l = (W.LowiLang && LowiLang.get && LowiLang.get()) || H.lang || 'en'; } catch (e) { } l = String(l).slice(0, 2); return l === 'de' || l === 'es' ? l : jaPhone() ? 'ja' : 'en'; };
    /* 30 Dec 2026: a phone that is set to Japanese gets the tour in Japanese (the app itself speaks EN, DE, ES) */
    const jaPhone = () => { try { return /^ja\b/i.test(navigator.language || ''); } catch (e) { return false; } };
    const reduced = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
    const vis = el => { if (!el || !el.isConnected) return false; const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false; const cs = getComputedStyle(el); return cs.display !== 'none' && cs.visibility !== 'hidden' && +cs.opacity > 0.05; };
    const BC = () => W.LowiBirthCompanion || null;
    const companionName = () => { try { const B = BC(), c = B && B.get && B.get(); return (c && c.name) || (typeof window !== 'undefined' && window.LowiDefaultName ? window.LowiDefaultName() : 'Misty'); } catch (e) { return (typeof window !== 'undefined' && window.LowiDefaultName ? window.LowiDefaultName() : 'Misty'); } };
    const companionArt = () => { try { const B = BC(); if (B && B.svg) return B.svg(null, { size: 64 }); } catch (e) { } return ''; };
    const store = { get() { try { return (o => o && typeof o === "object" ? o : {})(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch (e) { return {}; } }, set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { } } };

    /* what the tour gives way to: setup / sign-in, every other dialog, the Day card's list of sheets, Misty in flight */
    const OWN = '#ltTour';
    /* a sheet that is already on its way out (LowiR2 marks it .off at once; the Gap sheet drops .on) is not a panel to wait for: the
       You sheet's close animation took 4.6 s in the short tour, and the next card stayed hidden behind it (Oct 25 2026) */
    /* Nov 5 2026 (new tutorial): Shop's panel (store-picks.js close(): .stp-ov loses .in, gets .out, is removed after 260 ms) counts as
       closing too, so leaving the Supermarket card does not hide the next card for two ticks */
    const closing = el => { try { return !!(el.closest('.r2-ov.off') || el.closest('.stp-ov.out') || (el.closest('#gvSheet, .gv-ov') && !el.closest('#gvSheet, .gv-ov').classList.contains('on'))); } catch (e) { return false; } };
    function busyBy() {
        const stg = stage(), mine = el => !!(el.closest(OWN) || (stg && el.closest(stg)) || closing(el));
        if (H.classList.contains('gate-up') || H.classList.contains('gate-boot')) return 'setup';
        if (vis($('#r2ob')) || vis($('.hs-ivov.on'))) return 'setup';
        if (H.classList.contains('mf-on')) return 'flight';
        /* the scanner camera (opened by the user, never by the tour): wait behind it, come back once it is closed (Oct 22 2026) */
        if (H.classList.contains('b3-camon') || vis($('#b3Cam'))) return 'camera';
        const list = (W.LowiRitualCore && LowiRitualCore.BUSY) || [];
        /* the Day card's BUSY list names the tour itself ('#ltTour:not(.lt-held)', so the Day card waits for it): never count our own
           overlay, or the tour hides itself, finds nothing, shows again, and flickers every tick (Oct 19 2026, Emmanuel's iPhone) */
        for (const s of list) { let el = null; try { el = $(s); } catch (e) { } if (el && !mine(el) && vis(el)) return s; }
        for (const el of D.querySelectorAll('[aria-modal="true"], [role="dialog"].on, [role="dialog"].open')) { if (mine(el)) continue; if (vis(el)) return '#' + (el.id || el.className || 'dialog'); }
        if (H.classList.contains('ss2-open')) return 'settings';
        return '';
    }

    /* What's New as a mini tour (Oct 23 2026, Emmanuel: "take them to the place where you updated it and show them around ...
       They can skip it or go through that mini tour"). mode 'news' plays only the release's own steps from part 'new' with
       new-intro first, in this same card. It never touches the tour's saved place (store) and its events carry news: true, so
       tutorial-auto / tutorial-resume ignore it. A step's `open` names a route below: the tour opens that place once when the
       card comes up, the place's own sheet is its stage (busyBy does not wait behind it, the card sits above it), and the place
       is closed again when the next card does not need it or the tour ends; then the user is back on Home. */
    let mode = 'tour', opened = '';
    const OPEN = {
        move: { go() { if (typeof W.goTab === 'function') W.goTab('move'); }, stage: '', back() { goHome(); } },
        shop: { go() { const P = W.LowiStorePicks; if (!P) return; goHome(); if (!P.isOpen()) P.open('tour'); try { P.setTab('sz'); } catch (e) { } }, stage: '.stp-card', back() { try { if (W.LowiStorePicks && LowiStorePicks.isOpen()) LowiStorePicks.close(); } catch (e) { } } },
        /* Oct 26 (MAYA-HANDOFF 0.21): Shop opened on the Supermarket tab, for the Shop from home step (new-week-shop) */
        supermarket: { go() { const P = W.LowiStorePicks; if (!P) return; goHome(); if (!P.isOpen()) P.open('tour'); try { P.setTab('shop'); } catch (e) { } }, stage: '.stp-card', back() { try { if (W.LowiWeekBasket && W.LowiWeekBasket.isOpen()) W.LowiWeekBasket.close(); } catch (e) { } try { if (W.LowiStorePicks && LowiStorePicks.isOpen()) LowiStorePicks.close(); } catch (e) { } } },
        /* Oct 28 2026: the Kitchen game was removed (Emmanuel: "schmeiß die Küche raus"); this route opens Cook on its games (Shuffle | Swipe) */
        cook: { go() { if (W.lowiKitchen && W.lowiKitchen()) return; if (typeof W.goTab === 'function') W.goTab('shelf'); }, stage: '', back() { goHome(); } },
    };
    function stage() {
        const s = step(), r = isRoom(opened) ? opened : s && (s.open || (s.demo && mode !== 'news' && s.demo.open));   /* a demo card's page is its stage too; a room stays the stage for the next card */
        return (on && r && opened === r && OPEN[r] && OPEN[r].stage) || '';
    }
    /* the short base tour's demo routes (Oct 25 2026): the finger taps or holds the real bubble, then the tour opens the real place
       read-only through the same API the bubble uses. Only open/close calls: never a log, a water, a sleep or a meal entry. */
    const bloom = k => ({ stage: '#hb2Bloom', go: () => { if (W.LowiHomeBloomsV2) W.LowiHomeBloomsV2.open(k); }, back: () => { if (W.LowiHomeBloomsV2) W.LowiHomeBloomsV2.close(); } });
    Object.assign(OPEN, {
        /* 9 Dec 2026 (bug sweep): her card became a page (r2-page) the same day, and world-home's closeTop() leaves pages alone, so
           Next on "Hi, I'm ..." left her card open and the next card waited behind it for "Continue tutorial": close it itself */
        'misty-card': { stage: '.wh-ms-ov', go: () => { if (W.LowiWorldHome && W.LowiWorldHome.openMisty) W.LowiWorldHome.openMisty('aura'); }, back: () => { const M = W.LowiMistyHub, h = $('.r2-ov:not(.off) #mistyHub'); if (h && M && M.close) { M.close(); return; } if (vis($('.wh-ms-ov')) && W.LowiWorldHome && W.LowiWorldHome.closeTop) W.LowiWorldHome.closeTop(); } },
        /* 10 Dec 2026: Water opens its own page since 4 Dec (water-door.js); the Day card's demo opens and closes that page. Opening logs nothing. */
        'water-page': { stage: '#watDoor', go: () => { if (W.LowiWaterDoor) W.LowiWaterDoor.open(); }, back: () => { if (W.LowiWaterDoor) W.LowiWaterDoor.close(); } },
        'gap-view': { stage: '#fstDoor', go: () => { if (W.LowiFastDoor) W.LowiFastDoor.open(); else if (W.LowiGapView) W.LowiGapView.open(); }, back: () => { if (W.LowiFastDoor) W.LowiFastDoor.close(); if (W.LowiGapView) W.LowiGapView.close(); } },
        /* Oct 28 2026 food plan: the old Fuel bubble is Einkaufen, its demo opens Shop read-only */
        'home-shop': { stage: '.stp-card', go: () => { const P = W.LowiStorePicks; if (P && !P.isOpen()) P.open('tour'); }, back: () => { try { if (W.LowiStorePicks && LowiStorePicks.isOpen()) LowiStorePicks.close(); } catch (e) { } } },
        /* 24 Nov 2026: Shopping is the Grocery Run game (grocery-run.js); the demo opens its start screen and closes it again */
        /* 28 Nov 2026: the kitchen game (fridge-kitchen.js) */
        /* 29 Nov 2026: the Tree of Life (life-tree.js), on its family tree */
        'tree': { stage: '.tol-ov', go: () => { if (W.LowiLifeTree && !W.LowiLifeTree.isOpen()) W.LowiLifeTree.open({ tab: 'tree' }); }, back: () => { if (W.LowiLifeTree) W.LowiLifeTree.close(); } },
        'kitchen': { stage: '.kg', go: () => { if (W.LowiKitchen && !W.LowiKitchen.isOpen()) W.LowiKitchen.open(); }, back: () => { if (W.LowiKitchen) W.LowiKitchen.close(); } },
        'grocery-run': { stage: '.gr', go: () => { if (W.LowiGroceryRun && !W.LowiGroceryRun.isOpen()) W.LowiGroceryRun.open(); }, back: () => { if (W.LowiGroceryRun) W.LowiGroceryRun.close(); } },
        'fuel-bloom': bloom('fuel'), 'gap-bloom': bloom('gap') /* Oct 28 2026, 22:54: Gap blooms Letzte / Erste Mahlzeit */, 'water-bloom': bloom('water'), 'move-bloom': bloom('move'), 'sleep-bloom': bloom('sleep'),
        'community-tab': { room: true, stage: '', go: () => { if (!barTap('foryou') && typeof W.goTab === 'function') W.goTab('foryou'); }, back: herTab },
        /* Nov 25 2026: the Studio card's demo shows For You's feed, where the Create circle sits (index.html fyToolsHTML) */
        'foryou-feed': { stage: '', go: () => { if (typeof W.goTab === 'function') W.goTab('foryou'); setTimeout(() => { try { if (typeof W.cmSeg === 'function') W.cmSeg('feed'); } catch (e) { } }, 120); }, back: goHome },
        /* Nov 5 2026: the Mirror card's demo opens the real Move page (what holding Move does), then back Home */
        'move-page': { stage: '', go: () => { if (W.LowiMoveBubble && W.LowiMoveBubble.page) W.LowiMoveBubble.page(); }, back: goHome },
        'settings-sheet': { stage: '.cme-ov', go: () => { if (W.LowiCommunityMe) W.LowiCommunityMe.open(); }, back: () => { if (W.LowiCommunityMe) W.LowiCommunityMe.close(); } },
        /* 30 Dec 2026, the rooms of today's app: the same bar and the same tabs a finger taps. room: the next card may stay in here, so
           leaving one room for another never goes through Home (leave()). back = her tab, which closes whatever is open. */
        'room-today': { room: true, stage: '#rdWard3', go: () => ward('today'), back: herTab },
        'room-kitchen': { room: true, stage: '#rdWard3', go: () => ward('kitchen'), back: herTab },
        'room-workout': { room: true, stage: '#rdWard3', go: () => ward('gym'), back: herTab },
        'room-studio': { room: true, stage: '#rdStudio', go: () => { if (!H.classList.contains('rd-studon')) barTap('studio'); }, back: herTab },
        /* never the camera: the mocked Scan screen inside the tour's own layer (tutorial-demo.js) */
        'scan-demo': { stage: '.lt-scan', go: () => { if (W.LowiTutorialDemo && root) W.LowiTutorialDemo.scanOpen(root, lang()); }, back: () => { if (W.LowiTutorialDemo) W.LowiTutorialDemo.scanClose(); } }
    });
    /* 29 Nov 2026 ("remove every old design. So nobody can access it from the app."): every old shop route opens the kitchen */
    ['shop', 'supermarket', 'home-shop', 'grocery-run'].forEach(k => { OPEN[k] = OPEN.kitchen; });
    /* the bar at the bottom: its own button, so everything it does for a finger happens here too */
    function barTap(k) { const b = $('#rdDock .rd-t[data-rd="' + k + '"]'); if (!b) return false; b.click(); return true; }
    function herTab() { if (!barTap('home')) goHome(); }
    function ward(k) { const R = W.LowiWardV3; if (!R) return; if (H.classList.contains('rd-studon')) barTap('widgets'); if (!R.isOpen()) barTap('widgets'); if (!R.isOpen()) R.show(true); R.focus(k); }
    const isRoom = r => !!(r && OPEN[r] && OPEN[r].room);
    function leave() { const o = opened; opened = ''; if (o && OPEN[o]) { try { OPEN[o].back(); } catch (e) { } } }
    function openFor(s) {
        if (opened && (!s || s.open !== opened) && !(isRoom(opened) && s && s.demo && isRoom(s.demo.open))) leave();
        if (s && s.open && OPEN[s.open] && opened !== s.open) { opened = s.open; try { OPEN[s.open].go(); } catch (e) { } }
        if (root) root.classList.toggle('lt-staged', !!(s && (s.open || (s.demo && opened && opened === s.demo.open && !s.low))));
        if (!(s && s.open) && !(s && s.demo && opened)) room('');
    }
    let on = false, list = [], i = 0, root = null, timer = 0, held = false, lastFocus = null, startedAt = 0;
    let secUntil = 0;
    /* hands-free (Oct 22 2026, Emmanuel: "would be nice if I don't have to press the next button every time. If I did turn on the
       mic, I should be able to just place my phone somewhere and just listen as it goes, by itself"): with the speaker on, each card
       moves on by itself a short pause after it was read to the end. Next / Back still work. Pause on the card stops the voice and
       the moving on until Play (or the speaker) is tapped. Narration still only ever starts from a tap (iOS); a card the browser
       would not play (no tap yet) never moves on by itself. The last card waits for the user. */
    const AUTO = { GAP: 1200 };
    let paused = false, autoT = 0, wake = null;
    const voiceOn = () => { try { return !!(W.LowiTutorialVoice && W.LowiTutorialVoice.isOn()); } catch (e) { return false; } };
    const clearT = id => { try { if (id) (W.clearTimeout || clearTimeout)(id); } catch (e) { } };
    const step = () => list[i] || null;
    /* Oct 26 2026 (Emmanuel: "one part of the tutorial doesn't have a speaker. Why is that removed?"): nothing was removed. The
       speaker comes from tutorial-voice.js, which loads on its own after the page; a card already on screen when it arrived (or
       when it failed to load on a slow connection right after an update) never got its speaker. voicePaint() is the one painter:
       every render calls it, and so does the voice file the moment it arrives. */
    let voiceCard = null;
    function voicePaint() {
        const v = voiceCard; if (!v || !W.LowiTutorialVoice || !on || !v.card || !v.card.isConnected || v.card.querySelector('.lt-speak')) return;
        const card = v.card, s = v.s;
        try { W.LowiTutorialVoice.render(card, s, Object.assign({}, v.o, { quiet: paused })); } catch (e) { }
        try { if (root) root.classList.toggle('lt-voice', voiceOn()); } catch (e) { }
    }
    function emit(extra) { try { W.dispatchEvent(new CustomEvent('lowi:tutorial', { detail: Object.assign({ on, step: step() && step().id }, mode === 'news' ? { news: true } : {}, extra || {}) })); } catch (e) { } }

    function target(s) {
        for (const sel of (s && s.target) || []) { let el = null; try { el = $(sel); } catch (e) { } if (el && vis(el)) { let r = el.getBoundingClientRect(); if (r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth) return el;
            /* Oct 26 (day recap): a step with scroll: true scrolls its target into view inside its sheet (e.g. the companion card's lower bubbles) */
            if (s.scroll) { try { el.scrollIntoView({ block: 'center', inline: 'nearest' }); } catch (e) { } r = el.getBoundingClientRect(); if (r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth) return el; } } }
        return null;
    }
    function ensureRoot() {
        if (root && root.isConnected) return root;
        root = D.createElement('div'); root.id = 'ltTour'; root.className = 'lt-tour'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true');
        root.setAttribute('aria-labelledby', 'ltTitle'); root.setAttribute('aria-describedby', 'ltText'); root.setAttribute('data-noi18n', '');
        root.setAttribute('data-rda', 'skip');   /* the card has its own Back and Skip all: no round Back on top of the room's tabs (30 Dec 2026) */
        root.innerHTML = '<div class="lt-hole" aria-hidden="true"></div><div class="lt-card" tabindex="-1"></div>';
        root.classList.toggle('lt-voice', voiceOn());
        D.body.appendChild(root);
        root.addEventListener('click', onClick);
        root.addEventListener('keydown', onKey);
        return root;
    }
    function render() {
        const s = step(); if (!s || !root) return;
        const l = lang() === 'ja' && !(s.text && s.text.ja) ? 'en' : lang(), U = S.UI[l] || S.UI.en, vars = { name: companionName() }, last = i === list.length - 1;
        const news = mode === 'news';
        const cta = s.cta ? S.text(s, 'cta', l, vars) : (last && news ? (U.newsDone || U.next) : U.next);
        const card = root.querySelector('.lt-card');
        card.innerHTML =
            '<div class="lt-top"><span class="lt-guide" aria-label="' + esc(U.guide) + ': ' + esc(vars.name) + '">' + companionArt() + '</span>' +
            '<span class="lt-meta"><small class="lt-count">' + esc((news ? (U.newsLabel || U.label) : U.label) + ' \u00b7 ' + S.fill(U.of, { i: i + 1, n: list.length })) + '</small>' +
            '<b class="lt-title" id="ltTitle">' + esc(S.text(s, 'title', l, vars)) + '</b></span>' +
            (last ? '' : '<button type="button" class="lt-skipall" data-lt="skipall">' + esc(news ? (U.newsSkip || U.skip) : U.skipAll) + '</button>') + '</div>' +
            '<p class="lt-text" id="ltText">' + esc(S.text(s, 'text', l, vars)) + '</p>' + peekHtml(s, U) + laterHtml(s, U) +
            '<div class="lt-btns"><span class="lt-left">' +
            (i > 0 ? '<button type="button" class="lt-btn lt-ghost" data-lt="back">' + esc(U.back) + '</button>' : '') +
            '<button type="button" class="lt-btn lt-ghost lt-pause" data-lt="pause" aria-pressed="' + paused + '" aria-label="' + esc(paused ? (U.play || 'Play') : (U.pause || 'Pause')) + '">' + (paused ? PLAY_SVG : PAUSE_SVG) + '</button></span>' +
            '<span class="lt-right">' +
            /* Nov 25 2026 (Emmanuel: "send out a new notification so everyone can choose to go thru the new tutorial"): the update card
               offers the whole tour from the start; Got it just closes */
            (news && last && U.newsFull ? '<button type="button" class="lt-btn lt-ghost lt-full" data-lt="full">' + esc(U.newsFull) + '</button>' : '') +
            '<button type="button" class="lt-btn lt-go" data-lt="next">' + esc(cta) + '</button></span></div>';
        /* Bug hunt 56 (P-VIEW-SWAP): the card is swapped in place, so fresh-scrim saw no new overlay. A double tap on Next moved
           two steps (live WebKit iPhone 13: hello -> fuel, 169 ms apart), and a double tap on Back went back two. mark() gives the new
           card the same-spot rule. */
        try { if (W.LowiFreshScrim && W.LowiFreshScrim.mark) W.LowiFreshScrim.mark(card); } catch (e) { }
        root.setAttribute('data-step', s.id); root.classList.toggle('lt-news', news);
        root.classList.toggle('lt-later-on', !!(s && s.later));
        if (!(s.demo && mode !== 'news')) { try { if (W.LowiTutorialShow) W.LowiTutorialShow.render(card, s, root); } catch (e) { } }   /* item 42: finger, lit spots, card picture */
        else { try { if (W.LowiTutorialShow && W.LowiTutorialShow.clear) W.LowiTutorialShow.clear(root); } catch (e) { } }
        demoStart(s);
        root.classList.toggle('lt-voice', voiceOn()); root.classList.toggle('lt-paused', paused);
        place();
        /* tutorial-voice.js: the companion picture is the speaker; reads the card aloud when sound is on (Oct 21 2026); onEnd = hands-free */
        voiceCard = { card, s, o: { lang: l, name: vars.name, next: list.slice(i + 1, i + 3), onEnd: said, quiet: paused } };
        voicePaint();
        try { (card.querySelector(focusSel || '[data-lt="next"]') || card).focus({ preventScroll: true }); } catch (e) { }
        focusSel = '';
        keepAwake();
    }
    /* a picture of a screen the tour does not open (Scan: opening it starts the camera and iOS asks for permission) */
    function peekHtml(s, U) {
        const k = s && s.peek; if (!k || k.kind !== 'scan') return '';
        const P = U.peek || S.UI.en.peek, m = k.mark || '';
        return '<div class="lt-peek" data-peek="scan" data-mark="' + esc(m) + '" aria-hidden="true">' +
            '<div class="ltp-top"><span class="ltp-x"></span><b>' + esc(P.title) + '</b></div>' +
            '<div class="ltp-frame"><span class="ltp-c c1"></span><span class="ltp-c c2"></span><span class="ltp-c c3"></span><span class="ltp-c c4"></span><span class="ltp-bars"></span><span class="ltp-laser"></span></div>' +
            '<div class="ltp-hint">' + esc(P.aim) + '</div>' +
            '<div class="ltp-field"><span>' + esc(P.field) + '</span><span class="ltp-dot"></span></div>' +
            '<div class="ltp-acts"><span class="ltp-pill">' + esc(P.barcode) + '</span></div>' +
            '<div class="ltp-deep"><b>' + esc(P.deep) + '</b><small>' + esc(P.deepS) + '</small></div>' +
            '</div><p class="lt-peeknote">' + esc(P.note) + '</p>';
    }
    /* item 38 (Oct 22 2026, Emmanuel: "In tutorial it tells the person to do stuff but then you can't actually do the stuff so either make
       sure they understand they can play after tutorial or let them actually do the gesture"). later: a small looping hand showing the motion, tagged
       "After the tour", on cards whose text says it is done after the tour. */
    const HAND = '<span class="lt-hand" aria-hidden="true"><span class="lt-hand1"></span><span class="lt-hand2"></span></span>';
    function laterHtml(s, U) {
        const how = s && s.later; if (!how || s.peek) return '';
        return '<div class="lt-later" data-how="' + esc(how) + '" aria-hidden="true"><span class="lt-latertag">' + esc(U.laterTag || S.UI.en.laterTag) + '</span>' +
            '<span class="lt-laterbox"><span class="lt-obj"></span>' + HAND + '</span></div>';
    }
    const PAUSE_SVG = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><rect x="6" y="5" width="4" height="14" rx="1.2" fill="currentColor"/><rect x="14" y="5" width="4" height="14" rx="1.2" fill="currentColor"/></svg>';
    const PLAY_SVG = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg>';
    let focusSel = '';
    /* hands-free: the card was read to the end; move on after a short pause unless something changed meanwhile */
    /* ---------- the auto demo (Oct 25 2026, Emmanuel: "the tour auto-advances when the voice and demo finish. Pause, Back and Skip must
       stop cleanly"). Each base card: the finger (tutorial-demo.js) taps or holds the real bubble, the real place opens read-only, and
       the card moves on by itself once BOTH the demo has shown the page (demoDone) AND the card was read: the voice ended (voiceDone)
       or, with the speaker off, the reading time passed (readDone). A page the user closes is never opened again on the same card
       (demoAt), and the next card waits DEMO.CLOSE_PAUSE after a page closed, so the tour never jumps straight into the next demo. */
    const DEMO = { CLOSE_PAUSE: 650, READ_MIN: 2600, READ_PER_CHAR: 55, START: 450 };
    let demoAt = -1, demoDone = -1, voiceDone = -1, readDone = -1, readT = 0, demoT = 0, demoWait = 0, demoOpened = -1;
    const Demo = () => W.LowiTutorialDemo || null;
    function demoReset() {
        clearT(readT); clearT(demoT); readT = demoT = 0;
        demoAt = demoDone = voiceDone = readDone = demoOpened = -1;
        try { if (Demo()) Demo().stop(); } catch (e) { }
    }
    function readMs(s) { const t = S.text(s, 'text', lang(), { name: companionName() }) || ''; return Math.max(DEMO.READ_MIN, t.length * DEMO.READ_PER_CHAR); }
    function demoOpen(s) {
        const r = s && s.demo && s.demo.open; if (!r || !OPEN[r]) return;
        if (opened && opened !== r && !(isRoom(opened) && isRoom(r))) leave();
        if (opened !== r) { opened = r; try { OPEN[r].go(); } catch (e) { } }
        demoOpened = i;
        if (root && !isRoom(r) && !s.low) root.classList.add('lt-staged');
        roomWaitAt = 0; stageSeenAt = 0; place(); for (const ms of [60, 160, 380, 800, 1300, 2000]) setTimeout(place, ms);   /* the page animates in: settle the card on its real pieces */
    }
    function demoStart(s) {
        if (!s || !s.demo || mode === 'news' || !on || held || paused) return;
        if (demoAt === i) return;   /* a re-render (language, speaker, coming back from hidden) never restarts the demo */
        demoAt = i; const at = i;
        readAfter(at, readMs(s) + (demoWait || 0) + (voiceOn() ? 1500 : 0));
        clearT(demoT);
        let tries = 0;
        demoT = setTimeout(function begin() {
            demoT = 0; if (!on || held || paused || i !== at) return;
            const D2 = Demo(), el = target(s);
            /* its control is still faded out behind the page that is closing (iPad: the pad comes back ~2 s after the You sheet,
               Oct 25 2026): wait for it, up to 3 s, instead of showing no finger */
            if (D2 && !el && s.target && s.target.length && ++tries <= 10) { demoT = setTimeout(begin, 300); return; }
            if (!D2) { demoOpen(s); demoDone = at; demoGo(); return; }
            D2.run({
                root, el, g: s.demo.g,
                onGesture: () => { if (on && i === at && !paused) demoOpen(s); },
                then: s.demo.open === 'scan-demo' ? (done, m) => D2.scanThen(done, m) : null,
                /* a slow phone can take seconds to draw the page it opened (WebKit iPad, Oct 25 2026: the You sheet showed 2.4 s late and
                   only for 2 s): the card counts its show time from when the page is really visible, at least 1.8 s, waiting at most 6 s */
                onShown: function fin(t0) {
                    if (!on || i !== at || paused) return;
                    t0 = typeof t0 === 'number' ? t0 : Date.now();
                    const r = s.demo.open, slow = r && !isRoom(r) && opened === r && Date.now() - t0 < 6000;
                    if (slow && (!stageSeenAt || Date.now() - stageSeenAt < 1800)) { setTimeout(() => fin(t0), 250); return; }
                    demoDone = at; demoGo();
                }
            });
        }, DEMO.START + (demoWait || 0));
        demoWait = 0;
    }
    /* the reading time: with the speaker off it is what moves the card on; with the speaker on it is the safety net for a voice the
       browser blocked (no tap yet) and waits while a clip is still playing, so a card is never cut off mid-sentence */
    function readAfter(at, ms) {
        clearT(readT);
        readT = setTimeout(function chk() {
            readT = 0; if (!on || i !== at || paused) return;
            let talking = false; try { talking = voiceOn() && !!(W.LowiTutorialVoice && W.LowiTutorialVoice.playing()); } catch (e) { }
            if (talking) { readT = setTimeout(chk, 500); return; }
            readDone = at; demoGo();
        }, ms);
    }
    function demoGo() {
        const s = step(), at = i;
        if (!on || held || paused || !s || !s.demo || mode === 'news' || at >= list.length - 1) return;
        if (demoDone !== at || (voiceDone !== at && readDone !== at)) return;
        if (autoT) return;
        const wait = AUTO.GAP, card = root && root.querySelector('.lt-card');
        if (card && !reduced()) { card.style.setProperty('--lt-auto', wait + 'ms'); card.classList.remove('lt-autogo'); void card.offsetWidth; card.classList.add('lt-autogo'); }
        autoT = setTimeout(() => { autoT = 0; if (on && !held && !paused && i === at) go(at + 1, 'auto'); }, wait);
        emit({ auto: s.id, wait, demo: true });
    }
    function demoPause(p) {
        const s = step(); if (!s || !s.demo) return;
        clearT(readT); readT = 0; clearT(demoT); demoT = 0;
        if (p) {
            try { if (Demo()) Demo().stop(); } catch (e) { }
            /* the page stays as it is: already shown counts as shown; a demo cut off before the page opened plays again on Play */
            if (demoOpened === i) demoDone = i; else demoAt = -1;
            return;
        }
        if (demoAt === i && readDone !== i) readAfter(i, DEMO.READ_MIN);
        if (demoAt === i) demoGo();
    }
    /* where the card sits while a page is open: the free edge, and the page gives it room (tutorial-demo.css) */
    /* the sheet the tour opened gets its height capped inline (important), so it starts below the card: the stylesheet rule lost to
       the sheets' own max-height on the r2 sheets (Oct 25 2026, card covered 33% of Misty's card) */
    let sizedEl = null, sizedPx = 0, roomWaitAt = 0, stageSeenAt = 0;
    function sized(el, px) {
        if (sizedEl && sizedEl !== el) { try { sizedEl.style.removeProperty('max-height'); } catch (e) { } sizedEl = null; }
        if (el) { try { sizedPx = Math.max(160, Math.round(px)); el.style.setProperty('max-height', sizedPx + 'px', 'important'); sizedEl = el; } catch (e) { } }
    }
    /* the visible pieces of the page the tour opened, without full-screen backdrops (the bloom's tap-away layer is a button too) */
    function stageBoxes() {
        const r = opened && OPEN[opened]; if (!r || !r.stage) return [];
        let el = null; try { el = $(r.stage); } catch (e) { } if (!el || !vis(el)) return [];
        const vw = H.clientWidth || innerWidth, vh = innerHeight, out = [];
        for (const c of el.querySelectorAll('.r2-sh, .gv-card, button, .lts-frame, .lts-verdict')) {
            if (!vis(c) || closing(c)) continue; const q = c.getBoundingClientRect();
            if (q.width < 4 || q.height < 4 || q.width * q.height > 0.6 * vw * vh) continue;
            out.push(q);
        }
        return out;
    }
    function room(where) {
        try {
            H.classList.toggle('lt-room-top', where === 'top'); H.classList.toggle('lt-room-bottom', where === 'bottom');
            if (!where) { H.style.removeProperty('--lt-ch'); sized(null); }
        } catch (e) { }
    }
    function said() {
        clearT(autoT); autoT = 0;
        const s = step(), at = i;
        if (s && s.demo && mode !== 'news') { voiceDone = at; demoGo(); return; }
        if (!on || held || paused || !s || !voiceOn() || at >= list.length - 1) return;
        const wait = AUTO.GAP;
        const card = root && root.querySelector('.lt-card');
        if (card && !reduced()) { card.style.setProperty('--lt-auto', wait + 'ms'); card.classList.remove('lt-autogo'); void card.offsetWidth; card.classList.add('lt-autogo'); }
        autoT = setTimeout(() => { autoT = 0; if (on && !held && !paused && i === at && voiceOn()) go(at + 1, 'auto'); }, wait);
        emit({ auto: s.id, wait });
    }
    function cancelAuto() { clearT(autoT); autoT = 0; const c = root && root.querySelector('.lt-card'); if (c) c.classList.remove('lt-autogo'); }
    function setPaused(v) {
        paused = !!v; cancelAuto();
        if (paused) { try { if (W.LowiTutorialVoice) W.LowiTutorialVoice.stop(); } catch (e) { } }
        demoPause(paused);
        focusSel = '[data-lt="pause"]';
        if (on && !held) render();
        emit({ paused });
    }
    /* keep the screen on while it reads by itself (phone put down); best effort, Safari 16.4+ */
    function keepAwake() {
        const want = on && !held && !paused && voiceOn() && !D.hidden;
        try {
            if (want && !wake && navigator.wakeLock && navigator.wakeLock.request) {
                wake = 'asking';
                navigator.wakeLock.request('screen').then(w => { if (wake !== 'asking') { try { w.release(); } catch (e) { } return; } wake = w; w.addEventListener && w.addEventListener('release', () => { if (wake === w) wake = null; }); }, () => { wake = null; });
            } else if (!want && wake) { const w = wake; wake = null; if (w !== 'asking' && w.release) w.release().catch(() => { }); }
        } catch (e) { wake = null; }
    }
    /* spotlight on the target; the card below it, or above when there is no room, always fully on screen */
    function place() {
        if (!root || held) return;
        const s = step(), el = target(s), hole = root.querySelector('.lt-hole'), card = root.querySelector('.lt-card');
        const vw = H.clientWidth || innerWidth, vh = innerHeight, m = 12;
        const cw = Math.min(360, vw - 2 * m); card.style.width = cw + 'px';
        const ch = card.offsetHeight || 200;
        const sd = s && s.demo && mode !== 'news' && opened && opened === s.demo.open && !isRoom(opened);
        /* 30 Dec 2026: the card sits low, just above the bar; the room above it stays in plain sight (no dim), a ring marks the button */
        const low = !!(s && s.low && mode !== 'news'); root.classList.toggle('lt-low', low);
        const mine = (k, v) => { if (root.style && root.style.setProperty) root.style.setProperty(k, v); };   /* on the tour itself: gone with it */
        if (low) {
            const hs = getComputedStyle(H), sab = parseFloat(hs.getPropertyValue ? hs.getPropertyValue('--sab') : 0) || 0, dk = $('#rdDock'), q = dk && vis(dk) ? [...dk.children].filter(vis).map(c => c.getBoundingClientRect()).filter(r => r.height > 8) : [];
            /* the pretend Scan stands in front of her talk bar, so only the row of tabs counts there; it stays in sight below the card */
            /* a card with no button to show (hello, all set) also goes down onto her talk bar: on a small phone she needs that room above it */
            const over = opened === 'scan-demo' || !(s.target && s.target.length), row = over && dk && dk.querySelector('.rd-t'), rt = row && vis(row) ? row.getBoundingClientRect().top - 5 : 0;
            const floor = rt || (q.length ? Math.min(...q.map(r => r.top)) : vh - sab);
            if (rt) mine('--lt-bar', Math.round(vh - rt) + 'px');
            root.classList.remove('lt-center'); card.classList.remove('lt-roomwait'); room('');
            card.style.left = Math.round((vw - cw) / 2) + 'px'; card.style.top = Math.round(Math.max(m, floor - ch - 10)) + 'px'; card.setAttribute('data-room', 'bottom');
            if (el) { const r = el.getBoundingClientRect(), g = 4; hole.style.cssText = 'left:' + Math.round(r.left - g) + 'px;top:' + Math.round(r.top - g) + 'px;width:' + Math.round(r.width + 2 * g) + 'px;height:' + Math.round(r.height + 2 * g) + 'px'; }
            else hole.style.cssText = 'display:none';
            if (sd) hole.style.cssText = 'display:none';
            mine('--lt-low', Math.round((rt || vh) - Math.max(m, floor - ch - 10)) + 'px');   /* the pretend Scan keeps clear of the card */
            return;
        }
        if (sd) {
            /* a page is open: the card slides to the free edge (top unless the page's content sits in the upper half) */
            const sat = parseFloat(getComputedStyle(H).getPropertyValue('--sat')) || 0, sab = parseFloat(getComputedStyle(H).getPropertyValue('--sab')) || 0;
            const need = Math.round(ch + 2 * m + 8), boxes = stageBoxes();
            const sheet = (() => { const r = OPEN[opened]; let st = null; try { st = r && r.stage && $(r.stage); } catch (e) { } const sh = st && st.querySelector('.r2-sh, .gv-card'); return sh && vis(sh) && !closing(sh) ? sh : null; })();
            let where = 'top';
            /* nothing of the page is visible yet (a bloom still at opacity 0 in its bubble, a slow phone): the card stays hidden instead
               of fading in at the top and sitting on bubbles that then fan up under it (WebKit, Oct 25 2026: Fuel covered 100% for 2.6 s).
               tick() and the settle timers place again; after 2.5 s it shows at the top anyway */
            const waiting = opened !== 'foryou-feed' && opened !== 'move-page' && !sheet && !boxes.length && Date.now() - (roomWaitAt || (roomWaitAt = Date.now())) < 2500;
            card.classList.toggle('lt-roomwait', waiting);
            if ((sheet || boxes.length) && !stageSeenAt) stageSeenAt = Date.now();
            if (!waiting && (sheet || boxes.length)) roomWaitAt = 0;
            /* Nov 5 2026 (new tutorial): Shop fills the screen, so the free band was a coin toss and the card sat on its header and its
               Supermarkt / Meine Woche planen tabs in DE / ES (98 %); like Community, the card goes to the bottom and the top stays readable */
            /* Nov 5 2026 (tutorial sentences): the Move page's Mirror mode card sits at the top (measured 50 to 289 px on a 390 x 844 phone),
               and the tour card at the top covered 88 % of it while saying "Mirror mode is the first card there": the card goes to the bottom */
            if (opened === 'foryou-feed' || opened === 'supermarket' || opened === 'move-page') where = 'bottom';
            else if (sheet) {
                /* the sheet shrinks until it starts below the card: measured, not guessed (the You sheet is centred, Misty's card sits
                   24 px above the bottom), so each placement takes off what still overlaps; a centred sheet loses it twice */
                where = 'top';
                const q = sheet.getBoundingClientRect(), cardBot = Math.max(m, m + sat) + ch + 10, over = cardBot - q.top;
                const centred = q.bottom < vh - sab - 30, cur = sizedEl === sheet ? sizedPx : Math.min(q.height, vh - need - sat);
                sized(sheet, over > 0 ? cur - over * (centred ? 2 : 1) : cur);
            }
            else if (boxes.length) {
                /* free bands above and below the page's pieces; the card takes the bigger one (bloom bubbles fan up or down) */
                const top = Math.min(...boxes.map(q => q.top)), bot = Math.max(...boxes.map(q => q.bottom));
                where = (vh - sab - bot) > (top - sat) ? 'bottom' : 'top';
            }
            if (!sheet) sized(null);
            H.style.setProperty('--lt-ch', need + 'px'); room(where);
            root.classList.remove('lt-center'); hole.style.cssText = '';
            card.style.left = Math.round((vw - cw) / 2) + 'px';
            card.style.top = Math.round(where === 'top' ? Math.max(m, m + sat) : vh - ch - m - sab) + 'px';
            card.setAttribute('data-room', where);
            return;
        }
        card.removeAttribute('data-room'); card.classList.remove('lt-roomwait'); roomWaitAt = 0;
        if (!el) {
            root.classList.add('lt-center'); hole.style.cssText = '';
            card.style.left = Math.round((vw - cw) / 2) + 'px'; card.style.top = Math.round(Math.max(m, (vh - ch) / 2)) + 'px';
            show(null, s);
            return;
        }
        root.classList.remove('lt-center');
        const r = el.getBoundingClientRect(), pad = 8, d = Math.max(r.width, r.height) + pad * 2;
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        hole.style.cssText = 'left:' + Math.round(cx - d / 2) + 'px;top:' + Math.round(cy - d / 2) + 'px;width:' + Math.round(d) + 'px;height:' + Math.round(d) + 'px';
        const below = cy + d / 2 + 12, above = cy - d / 2 - 12 - ch;
        let top = below + ch <= vh - m ? below : above >= m ? above : Math.max(m, Math.min(vh - ch - m, below));
        /* a big target (Misty) with no room on either side: the card sits at the bottom edge, clear of the safe area */
        if (top < m) top = m;
        const left = Math.round(Math.max(m, Math.min(vw - cw - m, cx - cw / 2)));
        card.style.left = left + 'px'; card.style.top = Math.round(top) + 'px';
        show(el, s);
    }
    function show(el, s) { try { if (W.LowiTutorialShow) W.LowiTutorialShow.place(root, el, s); } catch (e) { } }
    function hold(why) { if (held || !root) return; cancelAuto(); try { if (W.LowiTutorialVoice) W.LowiTutorialVoice.stop(); } catch (e) { } held = true; root.classList.add('lt-held'); root.setAttribute('aria-hidden', 'true'); root.setAttribute('data-held', why || ''); }
    function unhold() {
        if (!held || !root) return; held = false; root.classList.remove('lt-held'); root.removeAttribute('aria-hidden'); root.removeAttribute('data-held');
        render();
    }

    /* ---------- sections (Oct 21 2026, Emmanuel: "taking us to honestly every section ... Pinch, click, long
       click, press, all this stuff, how are people supposed to know?") ----------
       A step's `where` / `rm` say which screen it belongs on; the tour takes the user there for a moment after each step change
       and then leaves them alone. (Try it now and the practice pads were retired with the long tour on Oct 25 2026: the demo finger
       shows each gesture instead, so the tour no longer listens to the user's touches at all.) */
    /* No 'scan' here on purpose: goTab('scan') opens the scanner camera at once, and the tour calls goSection on every tick for
       2.5 s, so it kept opening the camera and iOS kept asking for permission; a tour left on a Scan card reopened it on the next
       start (Emmanuel's iPhone, Oct 21 2026). The Scan cards show a picture of the inside instead (peek). */
    const TAB_OF = { home: 'home', community: 'foryou' };
    function goSection(s) {
        if (!s) return;
        try {
            const tab = TAB_OF[s.where || 'home'] || 'home', pane = D.getElementById('tab-' + tab);
            if (pane && !pane.classList.contains('active')) {
                if (tab === 'home') goHome();
                else if (typeof W.goTab === 'function') W.goTab(tab);
                else { const b = $('#tabbar .tb[data-tab="' + tab + '"]'); if (b) b.click(); }
                return;
            }
            if (s.rm) { const b = $('.rm-tab[data-rm="' + s.rm + '"]'); if (b && b.getAttribute('aria-selected') !== 'true' && !b.classList.contains('on')) b.click(); else if (!b && W.LowiRoomsUI && W.LowiRoomsUI.showView && W.LowiRoomsUI.view() !== s.rm) W.LowiRoomsUI.showView(s.rm); /* Creation / Affiliates: halves of the Studio tab since 24 Oct 2026 */ }
        } catch (e) { }
    }
    /* hide at once, but come back only after QUIET_TICKS quiet ticks in a row, so a sheet's closing animation can't blink it */
    const QUIET_TICKS = 2;
    let quiet = 0;
    function tick() {
        if (!on) return;
        const why = busyBy();
        if (why) { quiet = 0; hold(why); }
        else if (held) { if (++quiet >= QUIET_TICKS) { quiet = 0; unhold(); } }
        else { const s = step(); if (Date.now() < secUntil && !(s && s.open) && !(s && s.demo)) goSection(s); place(); }
    }
    function go(n, how) {
        if (n >= list.length) { stop('finished'); return; }
        cancelAuto();
        i = Math.max(0, n); held = false; if (root) { root.classList.remove('lt-held'); root.removeAttribute('aria-hidden'); }
        if (mode !== 'news') { const st = store.get(); st.last = step().id; store.set(st); }
        secUntil = Date.now() + 2500;
        const wasOpen = !!opened && !isRoom(opened); demoReset(); demoWait = wasOpen ? DEMO.CLOSE_PAUSE : 0;
        openFor(step()); if (!step().open) goSection(step());
        emit({ how });
        if (busyBy()) { hold(busyBy()); return; }
        render();
    }
    function onClick(e) {
        const b = e.target.closest('[data-lt]');
        e.stopPropagation();
        if (!b) return;
        const a = b.getAttribute('data-lt');
        if (a === 'next') go(i + 1, 'next');
        else if (a === 'back') go(i - 1, 'back');
        else if (a === 'skipall') stop('skipped');
        else if (a === 'full') { stop('news-full'); setTimeout(() => { try { start({ from: 'news' }); } catch (x) { } }, 250); }
        else if (a === 'pause') setPaused(!paused);
    }
    function onKey(e) {
        if (held) return;
        /* Escape / back-swipe leaves the card, it does not end the tour: the "Continue tutorial" button (tutorial-resume.js) brings it back. Skip all ends it. */
        if (e.key === 'Escape') { e.preventDefault(); stop('left'); }
        else if (e.key === 'ArrowRight' && !/^(INPUT|TEXTAREA)$/.test((e.target || {}).tagName)) { e.preventDefault(); go(i + 1, 'key'); }
        else if (e.key === 'ArrowLeft' && i > 0) { e.preventDefault(); go(i - 1, 'key'); }
        else if (e.key === 'Tab') {
            const f = Array.from(root.querySelectorAll('.lt-card button')); if (!f.length) return;
            const k = f.indexOf(D.activeElement);
            if (e.shiftKey && k <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && k === f.length - 1) { e.preventDefault(); f[0].focus(); }
        }
    }
    function goHome() {
        try {
            const home = D.getElementById('tab-home');
            if (home && !home.classList.contains('active') && typeof window.goTab === 'function') window.goTab('home');
        } catch (e) { }
    }
    function start(opts) {
        if (S.OFF) return false;   /* Oct 29 2026: tutorial removed for now (tutorial-steps.js OFF) */
        const o = opts || {};
        if (on) stop('restart');
        mode = 'tour'; opened = '';
        list = S.plan({});
        if (!list.length) return false;
        on = true; i = 0; held = false; startedAt = Date.now(); paused = false;
        lastFocus = D.activeElement;
        herTab();
        ensureRoot();
        H.classList.add('lt-on'); if (reduced()) root.classList.add('lt-rm');
        store.set(Object.assign(store.get(), { v: S.VERSION, at: new Date().toISOString(), done: false, from: o.from || '' }));
        clearInterval(timer); timer = setInterval(tick, 350);
        /* opts.at: begin at that step id (tutorial-auto.js: continue a tour that was left halfway) */
        let at = 0; const want = S.moved ? S.moved(o.at) : o.at; if (want) {   /* Nov 5 2026: an old step id (water / move / sleep) continues on the card that took it over */
            const k = list.findIndex(x => x.id === want); if (k > 0) at = k;
        }
        { const st0 = store.get(); if (st0.resume && st0.resume.via === 'tryit') { delete st0.resume.via; store.set(st0); } }   /* picked up once */
        go(at, 'start');
        return true;
    }
    /* news: version.json's news entry. Plays new-intro + its tour steps, or one card with its own text (a fix). false when the
       full tour is running (it already ends with part 'new') or there is nothing to show. */
    function news(n) {
        if (on || !n) return false;
        const ids = S.tourOf ? S.tourOf(n) : [], byId = id => S.STEPS.find(x => x.id === id);
        /* Oct 28 2026 (Emmanuel, slim structure T-23..T-35: "one card instead of 13"): What's New is at most ONE card, the release's own
           short text (newsCard), else the 'new-intro' card; the per-feature tour steps no longer play one by one */
        let l = [];
        if (S.newsCard) { const c = S.newsCard(n); if (c && c.text && c.text.en) l = [c]; }
        if (!l.length && ids.length) { const intro = byId('new-intro'); if (intro) l = [intro]; }
        if (!l.length) return false;
        mode = 'news'; opened = ''; list = l;
        on = true; i = 0; held = false; startedAt = Date.now(); paused = false;
        lastFocus = D.activeElement;
        goHome();
        ensureRoot();
        H.classList.add('lt-on'); if (reduced()) root.classList.add('lt-rm');
        clearInterval(timer); timer = setInterval(tick, 350);
        go(0, 'news');
        return true;
    }
    function stop(reason) {
        if (!on) return;
        on = false; clearInterval(timer); timer = 0; cancelAuto(); paused = false; keepAwake();
        demoReset(); room('');
        if (mode !== 'news') { const st = store.get(); st.done = reason === 'finished'; st.skipped = reason === 'skipped' ? (step() && step().id) || '' : ''; st.v = S.VERSION; st.end = new Date().toISOString(); store.set(st); }
        emit({ reason, news: mode === 'news' });
        if (opened) { leave(); herTab(); } else if (mode === 'news') goHome();
        mode = 'tour';
        const r = root; root = null; H.classList.remove('lt-on');
        if (r) { r.classList.add('lt-out'); setTimeout(() => r.remove(), reduced() ? 0 : 220); }
        try { if (lastFocus && lastFocus.isConnected && lastFocus.focus) lastFocus.focus({ preventScroll: true }); } catch (e) { }
    }
    W.addEventListener('resize', () => { if (on) place(); });
    W.addEventListener('lowi:lang', () => { if (on && !held) render(); });
    W.addEventListener('lowi:companion', () => { if (on && !held) render(); });
    /* the speaker turned on / off on the card: show or hide Pause; turning it on again also ends a pause */
    W.addEventListener('lowi:tutorial-voice', e => {
        const d = e.detail || {}; if (!on || !root) return;
        if (d.state === 'off') { cancelAuto(); if (paused) { paused = false; focusSel = '.lt-speak'; if (!held) render(); } }
        if (d.state === 'on' && paused) { paused = false; root.classList.remove('lt-paused'); const b = root.querySelector('[data-lt="pause"]'); if (b) { b.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-label', ((S.UI[lang()] || S.UI.en).pause) || 'Pause'); b.innerHTML = PAUSE_SVG; } }
        root.classList.toggle('lt-voice', voiceOn()); keepAwake();
    });
    try { D.addEventListener('visibilitychange', () => { if (D.hidden) cancelAuto(); keepAwake(); }); } catch (e) { }
    if (!D.getElementById('ltCss') && !D.querySelector('link[href^="tutorial.css"]')) { const m = $('meta[name="lowi-build"]'), l = D.createElement('link'); l.id = 'ltCss'; l.rel = 'stylesheet'; l.href = 'tutorial.css?v=' + encodeURIComponent(m ? m.content : '1'); D.head.appendChild(l); }
    /* tutorial-auto.js (new accounts get the tour once) loads from here, so index.html's versioned script list stays untouched */
    if (!S.OFF && !W.LowiTutorialAuto && !D.querySelector('script[src^="tutorial-auto.js"]')) { const m = $('meta[name="lowi-build"]'), sc = D.createElement('script'); sc.src = 'tutorial-auto.js?v=' + encodeURIComponent((m && m.content) || '1'); sc.defer = true; D.head.appendChild(sc); }
    /* tutorial-voice.js (the speaker on every card) loads the same way */
    /* Oct 26: when it arrives, the card on screen gets its speaker (voicePaint); a failed load is tried again, up to 3 times */
    if (!W.LowiTutorialVoice && !D.querySelector('script[src^="tutorial-voice.js"]')) {
        const m = $('meta[name="lowi-build"]'), b = encodeURIComponent((m && m.content) || '1');
        const load = (n) => { const sc = D.createElement('script'); sc.src = 'tutorial-voice.js?v=' + b + (n ? '&retry=' + n : ''); sc.defer = true;
            sc.onload = () => voicePaint();
            sc.onerror = () => { try { sc.remove(); } catch (e) { } if (n < 3 && !W.LowiTutorialVoice) setTimeout(() => load(n + 1), 2000 * (n + 1)); /* try again */ };
            D.head.appendChild(sc); };
        load(0);
    }
    /* tutorial-show.js (item 42: the finger on the real control, lit spots, the picture of what opens) loads the same way */
    if (!W.LowiTutorialShow && !D.querySelector('script[src^="tutorial-show.js"]')) { const m = $('meta[name="lowi-build"]'), sc = D.createElement('script'); sc.src = 'tutorial-show.js?v=' + encodeURIComponent((m && m.content) || '1'); sc.defer = true; D.head.appendChild(sc); }
    /* tutorial-resume.js (the floating "Continue tutorial" button until the tour is finished or skipped) loads the same way */
    if (!S.OFF && !W.LowiTutorialResume && !D.querySelector('script[src^="tutorial-resume.js"]')) { const m = $('meta[name="lowi-build"]'), sc = D.createElement('script'); sc.src = 'tutorial-resume.js?v=' + encodeURIComponent((m && m.content) || '1'); sc.defer = true; D.head.appendChild(sc); }
    /* tutorial-demo.js (the short tour's brown finger and the mocked Scan) and tutorial-flight.js (her first real autopilot flight after
       the first finished tour) load the same way */
    ['tutorial-demo.js', 'tutorial-flight.js'].forEach(f => { if (!D.querySelector('script[src^="' + f + '"]')) { const m = $('meta[name="lowi-build"]'), sc = D.createElement('script'); sc.src = f + '?v=' + encodeURIComponent((m && m.content) || '1'); sc.defer = true; D.head.appendChild(sc); } });
    W.LowiTutorial = { off: !!S.OFF, start, news, mode: () => (on ? mode : ''), opened: () => opened, stage: () => stage(), stop, isOn: () => on, step: () => (step() || {}).id || null, held: () => held, busyBy, core: S, ids: () => list.map(x => x.id),
        paused: () => paused, pause: v => setPaused(v == null ? true : v), auto: () => !!autoT,
        demo: () => ({ at: demoAt, shown: demoDone, voice: voiceDone, read: readDone, opened: demoOpened }) };
})();
