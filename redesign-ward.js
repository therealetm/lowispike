/* LOWiSPIKE, the fourth tab: ONE interface with a small menu bar and exactly one room on screen (24 Dec 2026).
   The owner: "We need to redesign widget completely ... It's difficult to use on an iPad and on a phone. Maybe we should just make it an
   interface ... just like ChatGPT or Claude ... there's a widget room, but the widget room has a little menu bar where you can switch
   ... An 80-year-old person would know how to use it, and an 8-year-old."
   The frame: a top menu bar under the safe area (a centred pill with the rooms Today, Kitchen, Workout and, for whom it is for, Cycle;
   a round gear at the right end = Settings) and one room that fills the space down to the tab bar. Only the room you see is built and
   docked; the others are given back to where they live, so nothing runs hidden. Switching is instant, each room keeps its scroll
   position, and the last room is remembered (localStorage lowi.rooms.last; Settings is never the remembered room).
   What is in a room: Today = My days (my-stats.js, LowiMyStats.mount), Kitchen = the fridge (#kgOv, fridge-kitchen.js), Workout = the
   gym (#mv-screen, gym-room.js; its pages go on the stage, see STAGE below), Cycle = the cycle widget (cycle-widget.js), Settings = the
   one Settings page (#cmePage, community-me.js). The app's own elements are moved in, never copied: no listener is lost, nothing is
   stored twice. Nothing new is stored but the name of the last room.
   A page a room opens (a recipe, a sheet, Your details ...) opens as its own full page over the room with its own Back. Back, Escape
   and the phone's Back are one step: such a page closes; from Settings you are back in the room you came from; from a room with
   nothing open you leave the fourth tab.
   This replaces the long page of cards of 11 to 20 Dec 2026 (the in-place widgets, the Settings row with its chips, pages "adopted"
   under a widget): all of that is gone from this file.
   Switch: lowi.redesign.ward (default on), ?rdward=0 turns it off and the Phase 2 wardrobe (redesign-p2.js) comes back.
   API: window.LowiWardV3 = { on, show(v), isOpen, close, paint, dock, hosts(), focus(k) (switch to the room k: 'days' | 'kitchen' |
   'move' | 'cycle' | 'settings'), focused() and room() (the room on screen), rooms() (the rooms in the bar) } */
(function () {
    'use strict';
    const W = typeof window !== 'undefined' ? window : null, D = typeof document !== 'undefined' ? document : null;
    if (!W || !D || W.LowiWardV3) return;
    const H = D.documentElement;
    const flag = (() => {
        try { const q = new URLSearchParams(location.search).get('rdward'); if (q === '0' || q === '1') { localStorage.setItem('lowi.redesign.ward', q); } return localStorage.getItem('lowi.redesign.ward') !== '0'; } catch (e) { return true; }
    })();
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const li = () => { try { const l = String((W.LowiLang && W.LowiLang.get && W.LowiLang.get()) || localStorage.getItem('lowispike.lang') || H.lang || 'en').slice(0, 2); return l === 'de' ? 1 : l === 'es' ? 2 : 0; } catch (e) { return 0; } };
    const L = (en, de, es) => [en, de, es][li()];
    const tryv = (f, d) => { try { const v = f(); return v == null ? d : v; } catch (e) { return d; } };
    const call = (o, f, ...a) => { try { const x = W[o]; if (x && typeof x[f] === 'function') { const r = x[f](...a); return r === undefined ? true : r; } } catch (e) { console.error(e); } return false; };

    let el = null, body = null, bar = null, tick = 0;

    /* ---------- the rooms ----------
       ROOMS is the order in the bar (the order of a day: what you did, what you eat, how you move, your cycle); Settings is the gear.
       The Cycle room is listed only while the cycle widget would draw something (not for people who chose "man" or said "Not for me"). */
    const ROOMS = ['days', 'kitchen', 'move', 'cycle'];
    const NAME = {
        days: ['Today', 'Heute', 'Hoy'], kitchen: ['Kitchen', 'Küche', 'Cocina'], move: ['Workout', 'Training', 'Ejercicio'],
        cycle: ['Cycle', 'Zyklus', 'Ciclo'], settings: ['Settings', 'Einstellungen', 'Ajustes']
    };
    /* other names a caller may use for a room */
    const ALIAS = { today: 'days', stats: 'days', fridge: 'kitchen', workout: 'move', gym: 'move', lab: 'move', period: 'cycle', set: 'settings' };
    const LAST = 'lowi.rooms.last';
    const GEAR = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>';
    const cycleOn = () => tryv(() => { const C = W.LowiCycleWidget; if (!C) return false; return typeof C.canShow === 'function' ? !!C.canShow() : !!C.html(); }, false);
    const rooms = () => ROOMS.filter(k => k !== 'cycle' || cycleOn());
    const known = k => k === 'settings' || rooms().indexOf(k) >= 0;
    const lastRoom = () => { const k = tryv(() => localStorage.getItem(LAST), ''); return ROOMS.indexOf(k) >= 0 && known(k) ? k : 'days'; };
    /* room: the room on screen ('' until the fourth tab was opened once); from: the room the gear was tapped in; want: a room asked for
       while the fourth tab was closed (focus(k)); scrollOf: where each room was scrolled to */
    let room = '', from = 'days', want = '';
    const scrollOf = {};

    /* ---------- the app's own screens, moved into their rooms ----------
       Each of these rooms is the app's own screen (the same element, the same buttons, the same saving), moved into the room while it is
       on screen and given back when you switch away or leave the tab: the Workout (the Move screen with the gym, gym-room.js), the
       Kitchen with the fridge (fridge-kitchen.js) and Settings (community-me.js). */
    const byId = id => () => D.getElementById(id);
    const EMB = {
        move: { root: byId('mv-screen'), open: moveOpen, close: moveClose },
        kitchen: { root: byId('kgOv'), open: () => call('LowiKitchen', 'open'), close: () => call('LowiKitchen', 'close') },
        settings: { root: byId('cmePage'), open: () => call('LowiCommunityMe', 'open'), close: () => call('LowiCommunityMe', 'close') }
    };
    /* 16 Dec 2026 (Emmanuel: "it tracks how long you've been on other apps ... and that affects your inner world and your companion"):
       Screen time is one more room (screen-time.js, its own screen, moved in). Never on Home. */
    EMB.screen = { root: byId('stDoor'), open: () => call('LowiScreenTime', 'open'), close: () => call('LowiScreenTime', 'close') };
    NAME.screen = ['Screen time', 'Bildschirmzeit', 'Tiempo de pantalla'];
    const SCREEN_ROOM = false;   /* 16 Dec 2026 (the owner: "hide the whole thing"): the room is not listed until it fills itself */
    if (SCREEN_ROOM) ROOMS.push('screen');
    const embOn = k => flag && !!EMB[k] && !emb.off[k];
    const emb = { asked: {}, had: {}, off: {}, mvHome: null, mvMade: false, pHome: null, iv: 0 };
    function moveOpen() {
        let s = D.getElementById('mv-screen');
        if (!s) { s = D.createElement('div'); s.id = 'mv-screen'; emb.mvMade = true; (D.getElementById('app') || D.body).appendChild(s); }
        s.classList.add('on');
        try { if (W.MOVE && W.MOVE.refresh) W.MOVE.refresh(); } catch (e) { console.error(e); }
        return true;
    }
    function moveClose() {
        const s = D.getElementById('mv-screen'); if (!s) return true;
        try { if (W.LowiGym && W.LowiGym.closeCard) W.LowiGym.closeCard(); } catch (e) { }
        if (emb.mvHome && emb.mvHome.isConnected) emb.mvHome.appendChild(s); else (D.getElementById('app') || D.body).appendChild(s);
        if (!s.classList.contains('tabmode')) s.classList.remove('on');
        return true;
    }
    /* 13 Dec 2026, fourth pass (Emmanuel: "either the widget becomes bigger and the other stuff collapse away ... it needs to be intuitive
       and take you right to the right place ... a grandma and an 8-year-old"): every room is one small card (its symbol, name, what it
       gives you, today's number). A tap opens that room right there: it fills the widget room from the top, the other cards step away,
       and ‹ brings them back. Only the open room is built, so the page is short and light. */
    let focus = '';
    /* 14 Dec 2026 (Emmanuel: "the mirroring workouts don't work. It breaks ... most of the stuff in the workout lab takes you to a
       different window, which I specifically said I don't want. Everything happens in the same window, which is the widget"): every page
       of the Workout Lab plays inside its widget again, in the stage at the top of the widget (data-slot="player", see STAGE below). This
       replaces the fourth pass's "a workout and Mirror mode play full screen". One line (false) brings full screen back. */
    const PLAYER_IN = true;
    /* 13 Dec 2026, fifth pass (Emmanuel: "even just one click is too much ... I wanted everything to be on widget in the same interface,
       and all they have to do is scroll down, almost like a checklist"): the cards are parked (TILES false, one line brings them back);
       every room stands open in its widget, one under the other, in the order of a day. What stays from the fourth pass: no shopping
       list, cookbook or library, a workout and Mirror play full screen, the long histories sit behind one "History" row. */
    /* 24 Dec 2026: one room at a time. The section is the room itself (no card, no title in a box: the lit tab says where you are).
       The Workout room keeps its stage (data-slot="player") as its first child. The Cycle section carries no data-w3: the cycle widget
       draws its own [data-w3="cycle"] element inside the slot and redraws it in place. */
    const roomHTML = k => '<section class="w3-room"' + (k === 'cycle' ? '' : ' data-w3="' + k + '"') + ' data-room="' + k + '">' + (k === 'move' ? '<div class="w3-slot w3-pslot" data-slot="player"></div>' : '') + '<div class="w3-slot" data-slot="' + k + '" data-wait="' + esc(L('Opening …', 'Wird geöffnet …', 'Abriendo …')) + '"></div></section>';
    const slotOf = k => (body ? body.querySelector('.w3-slot[data-slot="' + k + '"]') : null);
    /* put each room into its widget (called after every paint and every 700 ms while the widget room is open: a room that draws itself
       a moment later, a night that starts or ends, a workout that starts or ends) */
    /* 14 Dec 2026: the Workout Lab's stage. Each page the lab opens (the workout player with its done screen, Mirror mode with its
       chooser, set-up, camera, run and done sheet, the coach's pages, the finish celebration laid over the page it ends) is moved into
       the stage at the top of the Workout Lab widget, the same element, so its listeners, camera and timers stay. The machines step aside
       while a page is there (redesign-ward.css); the page's own X, Back or Done is the one step back to them, and the widget room is
       scrolled back to where it was. A page never goes into a machine card (POP_NEVER): that was the Mirror break (adopt() put Mirror mode
       inside the card that was tapped, the card closes itself on Start, and Mirror mode was thrown away with it until the app reloaded). */
    const STAGE = [
        ['player', () => { const p = D.getElementById('mv-player'); return p && p.classList.contains('on') ? p : null; }, () => D.getElementById('mv-player')],
        ['mirror', () => { const m = D.getElementById('mmOv'); return m && H.classList.contains('mm-open') && !m.hidden ? m : null; }, () => D.getElementById('mmOv')],
        ['coach', () => D.querySelector('.co-ov'), () => D.querySelector('.co-ov')],
        ['finish', () => D.querySelector('.mf-celebrate:not(.mf-out)'), () => null]   /* the celebration fades out and removes itself where it is */
    ];
    const STAGE_SEL = '#mv-player,#mmOv,.co-ov,.mf-celebrate';
    const hosts = () => PLAYER_IN && isOpen() && embOn('move') && !!(body && body.querySelector('[data-slot="player"]'));
    function unstage(k, n) {
        n.removeAttribute('data-w3emb');
        if (k === 'player') (emb.pHome && emb.pHome.isConnected ? emb.pHome : (D.getElementById('app') || D.body)).appendChild(n);
        else D.body.appendChild(n);
    }
    function pageKey(n) {
        const tx = q => { const e = n.querySelector(q); return e ? (e.textContent || '').trim().slice(0, 40) : ''; };
        if (n.id === 'mv-player') return n.querySelector('.mv-done') ? 'done' : 'play';
        if (n.id === 'mmOv') { const st = n.querySelector('.mm-stage'); return (st && !st.hidden ? 'run' : 'sheet') + ':' + tx('.mm-sheet h2, .mm-sheet h3, .mm-sheet b'); }
        if (n.classList.contains('co-ov')) return 'coach:' + tx('h2');
        return 'finish';
    }
    function stage() {
        const ps = body && body.querySelector('[data-slot="player"]'); if (!ps) return;
        const was = ps.children.length > 0;
        for (const [k, live, any] of STAGE) {
            const n = live();
            if (n && hosts()) {
                if (n.parentNode !== ps) { if (k === 'player' && !emb.pHome && !el.contains(n)) emb.pHome = n.parentNode; n.setAttribute('data-w3emb', k); ps.appendChild(n); }
            } else { const m = any(); if (m && el.contains(m)) unstage(k, m); }
        }
        const now = ps.children.length > 0, key = now ? Array.prototype.map.call(ps.children, pageKey).join('/') : '';
        if (now && !was) { const st = body.querySelector('.gy-st.on'); emb.stageY = body.scrollTop; emb.stageK = st ? st.getAttribute('data-k') : ''; }
        /* a page that opens, or the next page of it (Mirror's set-up, its camera, its done sheet; the coach's next step; the done screen),
           starts at the top of the window */
        /* (on a short screen, below 700 px, the window itself goes to the top and the widget's title scrolls away: more room for the figure) */
        if (now && key !== emb.pageKey) { const sec = (W.innerHeight || 800) < 700 ? ps : ps.closest('.w3'); try { if (sec && sec.scrollIntoView) sec.scrollIntoView({ block: 'start', behavior: 'auto' }); } catch (e) { } }
        emb.pageKey = key;
        if (!now && was) {
            stage.off = Date.now();   /* the Back that closed the page (the player's own history step) is that one step, not the room */
            /* back to the machine that was tapped (the lab has drawn itself again by now), else to where the page was */
            const st = emb.stageK && body.querySelector('.gy-st[data-k="' + emb.stageK + '"]');
            if (st && st.scrollIntoView) { try { st.scrollIntoView({ block: 'center', behavior: 'auto' }); } catch (e) { } }
            else if (emb.stageY != null) body.scrollTop = emb.stageY;
            emb.stageY = null; emb.stageK = '';
        }
    }
    /* while a workout or Mirror mode plays full screen, the widget room steps aside (it stays open underneath) */
    function cover() {
        const p = D.getElementById('mv-player'), m = D.getElementById('mmOv');
        const on = isOpen() && !!((p && p.classList.contains('on') && !el.contains(p)) || (m && H.classList.contains('mm-open') && !m.hidden && !el.contains(m)));
        if (!on && H.classList.contains('w3-cover')) cover.off = Date.now();
        H.classList.toggle('w3-cover', on);
    }
    function dock() {
        if (!isOpen()) { cover(); return; }
        const k = room, slot = slotOf(k);
        if (slot && embOn(k)) {
            let r = EMB[k].root();
            /* asked once; a room closed by its own close button opens again in its room. Settings is not asked for while one of its own
               pages is up (it comes back by itself when that page closes, community-me.js track) */
            const away = k === 'settings' && (call('LowiCommunityMe', 'returning') === true || touring());
            if (!r && !away && (!emb.asked[k] || emb.had[k])) { emb.asked[k] = 1; emb.had[k] = 0; EMB[k].open(); r = EMB[k].root(); }
            if (r) {
                if (k === 'move' && r.parentNode !== slot && !emb.mvHome && r.parentNode && !el.contains(r)) emb.mvHome = r.parentNode;
                if (r.parentNode !== slot) {
                    const f = D.activeElement, keep = f && r.contains(f) ? f : null;
                    r.setAttribute('data-w3emb', k); slot.appendChild(r);
                    if (keep) { try { keep.focus({ preventScroll: true }); } catch (e) { } }
                    /* Settings is back from one of its pages: the list stands where it was */
                    if (k === 'settings') { slot.style.minHeight = ''; if (emb.setY != null) { body.scrollTop = emb.setY; emb.setY = null; } }
                }
                emb.had[k] = 1;
                if (k === 'move' && !r.classList.contains('on')) r.classList.add('on');
            }
        }
        /* the Cycle room has nothing to draw any more ("Not for me"), or a room appeared or left: the bar and the room follow */
        if ((k === 'cycle' && slot && !slot.firstElementChild) || rooms().join() !== (bar && bar.dataset.rooms)) { if (!dock.busy) { dock.busy = 1; try { paint(); } finally { dock.busy = 0; } return; } }
        /* 13 Dec 2026, fourth pass: a started workout and Mirror mode played full screen over the widget room (PLAYER_IN false).
           14 Dec 2026: they play in the Workout Lab widget again, with the coach and the finish celebration (stage() above). */
        stage();
        cover();
        measure();
    }
    function undockMirror() { const m = D.getElementById('mmOv'); if (!m || !el || !el.contains(m)) return; m.removeAttribute('data-w3emb'); D.body.appendChild(m); }
    function undockPlayer() {
        const p = D.getElementById('mv-player'); if (!p || !el || !el.contains(p)) return;
        p.removeAttribute('data-w3emb'); (emb.pHome && emb.pHome.isConnected ? emb.pHome : (D.getElementById('app') || D.body)).appendChild(p);
    }
    /* the room on screen is given back: its screen goes where it lives (a workout that is still running goes on full screen). Called
       when you switch rooms and when you leave the tab. */
    function undock() {
        for (const k in EMB) {
            const r = EMB[k].root();
            if (r && el && el.contains(r)) { r.removeAttribute('data-w3emb'); if (k === 'move') moveClose(); else { EMB[k].close(); const r2 = EMB[k].root(); if (r2 && el.contains(r2)) D.body.appendChild(r2); } }
        }
        if (EMB.settings.root() === null && call('LowiCommunityMe', 'returning') === true) call('LowiCommunityMe', 'close');   /* a Settings page was up: Settings does not come back over another room */
        undockPlayer(); undockMirror();
        /* 14 Dec 2026: a coach page or a celebration still on the stage goes on full screen, as it was made */
        for (const n of [D.querySelector('.co-ov'), D.querySelector('.mf-celebrate')]) if (n && el && el.contains(n)) { n.removeAttribute('data-w3emb'); D.body.appendChild(n); }
        emb.asked = {}; emb.had = {}; emb.stageY = null; emb.stageK = ''; emb.pageKey = ''; emb.setY = null;
    }
    const touring = () => tryv(() => !!(W.LowiTutorial && W.LowiTutorial.isOpen && W.LowiTutorial.isOpen()), false);
    /* how tall a room is (between the bar and the tab bar), for a room that fills it exactly (the fridge): --w3-room-h on #rdWard3 */
    function measure() {
        if (!body) return;
        let h = 0; try { const cs = getComputedStyle(body); h = Math.round(body.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)); } catch (e) { }
        if (h > 0 && h !== measure.h) { measure.h = h; el.style.setProperty('--w3-room-h', h + 'px'); }
    }

    /* ---------- the menu bar ----------
       One tablist: the pill with the rooms and, at the right end, the gear (Settings). Left and Right move through all of them, Home
       and End jump to the first and the last; the room follows at once. */
    const tabId = k => 'w3t-' + k;
    function barHTML(rs) {
        const tab = k => { const on = k === room; return '<button type="button" role="tab" class="w3-tab' + (on ? ' on' : '') + '" id="' + tabId(k) + '" data-w3a="room" data-k="' + k + '" aria-selected="' + on + '" aria-controls="w3Room" tabindex="' + (on ? 0 : -1) + '">' + esc(NAME[k][li()]) + '</button>'; };
        const on = room === 'settings';
        return '<span class="w3-bar-l" aria-hidden="true"></span><div class="w3-tabs" role="presentation">' + rs.map(tab).join('') + '</div>' +
            '<button type="button" role="tab" class="w3-gear' + (on ? ' on' : '') + '" id="' + tabId('settings') + '" data-w3a="room" data-k="settings" aria-selected="' + on + '" aria-controls="w3Room" tabindex="' + (on ? 0 : -1) + '" aria-label="' + esc(NAME.settings[li()]) + '" title="' + esc(NAME.settings[li()]) + '">' + GEAR + '</button>';
    }
    function drawBar() {
        const rs = rooms(), sig = li() + '|' + rs.join() + '|' + room;
        if (bar.dataset.sig === sig) return;
        const had = bar.contains(D.activeElement);
        bar.dataset.sig = sig; bar.dataset.rooms = rs.join();
        bar.setAttribute('aria-label', L('Rooms', 'Räume', 'Salas')); el.setAttribute('aria-label', L('Your rooms', 'Deine Räume', 'Tus salas'));
        bar.innerHTML = barHTML(rs);
        body.setAttribute('aria-labelledby', tabId(room));
        const cur = bar.querySelector('[aria-selected="true"]');
        if (cur && had) { try { cur.focus({ preventScroll: true }); } catch (e) { } }
        /* the pill scrolls sideways when the words do not fit (large text): the lit room stays in view */
        const pill = bar.querySelector('.w3-tabs');
        if (cur && pill && pill.scrollWidth > pill.clientWidth + 1 && cur.classList.contains('w3-tab')) pill.scrollLeft = Math.max(0, cur.offsetLeft - (pill.clientWidth - cur.offsetWidth) / 2);
    }

    /* ---------- the room ---------- */
    function fill() {
        const slot = slotOf(room); if (!slot) return;
        if (room === 'days') call('LowiMyStats', 'mount', slot);   /* My days, the self-care stats (my-stats.js) */
        else if (room === 'cycle') {
            const C = W.LowiCycleWidget; if (!C) return;
            if (typeof C.mount === 'function') { tryv(() => C.mount(slot), 0); return; }
            /* the widget redraws itself in place (its own paint()); here it is only put in, and drawn again in another language */
            if (!slot.firstElementChild || slot.dataset.li !== String(li())) { slot.innerHTML = tryv(() => C.html(), ''); slot.dataset.li = String(li()); }
        }
    }
    function paint() {
        if (!el || !el.classList.contains('on')) return;
        if (!known(room)) room = lastRoom();
        const sec = body.firstElementChild;
        if (!sec || sec.getAttribute('data-room') !== room) { body.innerHTML = roomHTML(room); body.scrollTop = 0; }
        drawBar(); fill(); dock();
    }
    /* switch to the room k: instant, no slide. The room that was on screen is given back first; each room comes back where it was
       scrolled to. Returns true when k is a room of this person. */
    function go(k, o) {
        k = ALIAS[k] || k;
        if (!known(k)) return false;
        if (!isOpen()) { want = k; return true; }
        if (k === room) { paint(); return true; }
        if (room) scrollOf[room] = body.scrollTop;
        if (k === 'settings') from = room && room !== 'settings' ? room : from;
        undock(); room = k; body.innerHTML = '';
        if (ROOMS.indexOf(k) >= 0) { try { localStorage.setItem(LAST, k); } catch (e) { } }
        paint();
        const y = scrollOf[k] || 0; body.scrollTop = y;
        if (y) setTimeout(() => { if (room === k && isOpen() && !body.scrollTop) body.scrollTop = y; }, 80);   /* a room that draws itself a moment later */
        if (o && o.key) { const t = bar.querySelector('#' + tabId(k)); if (t) { try { t.focus({ preventScroll: true }); } catch (e) { } } }
        return true;
    }

    /* ---------- what stands over the room ----------
       A page a room opened (a recipe, a sheet, the camera, Your details ...) is its own full page over the room. Its own Back, Escape or
       the phone's Back closes it: that is the one step, and the room stays. */
    const OVER = '.r2-ov, #sheetwrap.open, [role="dialog"], [role="alertdialog"], [aria-modal="true"], .ld-shell';
    function over() {
        try {
            for (const x of D.querySelectorAll(OVER)) {
                if (x === el || el.contains(x) || x.contains(el) || x.hidden || !x.isConnected) continue;
                if (x.closest('.off, .r2-parked, [inert], [aria-hidden="true"], #rdDock')) continue;
                const r = x.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue;
                const cs = getComputedStyle(x); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < .05) continue;
                return true;
            }
        } catch (e) { }
        return false;
    }
    let backN = 0, sheetSync = () => { };
    function build() {
        if (el) return el;
        el = D.createElement('div'); el.id = 'rdWard3'; el.setAttribute('data-rda', 'skip');   /* 13 Dec 2026: a tab, so no extra round Back (index.html LowiBackAll) */ el.setAttribute('aria-label', L('Your rooms', 'Deine Räume', 'Tus salas'));
        /* 24 Dec 2026: a tab's page, not a dialog over the app (role region, no aria-modal). As a modal dialog it counted as "a layer above"
           for every sheet opened from it, so Escape and the phone's Back never closed such a sheet (index.html sheetwrap-escape). */
        el.setAttribute('role', 'region');
        /* 24 Dec 2026: the menu bar on top, the one room under it. No close button and no grab bar: this is a tab. */
        el.innerHTML = '<nav class="w3-bar" role="tablist" aria-orientation="horizontal"></nav><div class="w3-body" id="w3Room" role="tabpanel" tabindex="-1"></div>';
        D.body.appendChild(el); bar = el.querySelector('.w3-bar'); body = el.querySelector('.w3-body');
        /* the gear tapped again closes Settings: back to the room you came from */
        bar.addEventListener('click', e => { const b = e.target.closest('[data-w3a="room"]'); if (!b || !bar.contains(b)) return; const k = b.dataset.k; go(k === 'settings' && room === 'settings' ? (known(from) && from !== 'settings' ? from : 'days') : k, { key: e.detail === 0 }); });
        bar.addEventListener('keydown', e => {
            const ts = Array.prototype.slice.call(bar.querySelectorAll('[role="tab"]')), i = ts.indexOf(D.activeElement); if (i < 0) return;
            const n = e.key === 'ArrowRight' ? (i + 1) % ts.length : e.key === 'ArrowLeft' ? (i + ts.length - 1) % ts.length : e.key === 'Home' ? 0 : e.key === 'End' ? ts.length - 1 : -1;
            if (n < 0) return;
            e.preventDefault(); e.stopPropagation(); go(ts[n].dataset.k, { key: true });
        });
        /* Today's "Buy from your list" lives in the Kitchen: the Kitchen room is on screen before its list opens (my-stats.js go('shop')) */
        el.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-ms="go"][data-k="shop"]')) go('kitchen'); }, true);
        /* Settings: a row that opens its own page takes the list away for that time; the room keeps its height and its place, so the list
           stands where it was when you come back. The guided tour walks the app from Home, so it leaves the fourth tab. */
        el.addEventListener('click', e => {
            const r = e.target.closest && e.target.closest('#cmePage [data-cme]'); if (!r || room !== 'settings') return;
            const s = slotOf('settings'); if (s) s.style.minHeight = s.offsetHeight + 'px'; emb.setY = body.scrollTop;
            if (r.getAttribute('data-cme') === 'tutorial') setTimeout(() => { if (isOpen()) show(false); }, 0);
        }, true);
        /* the Workout in its room: a machine's card opens under the machines, so it is brought into view */
        el.addEventListener('click', e => { if (!e.target.closest('[data-gym="st"],[data-gym="min"],[data-gym="drawer"]')) return; setTimeout(() => { const c = el.querySelector('.gy-card'); if (c && c.scrollIntoView) c.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 60); });
        el.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-cyc-front]')) setTimeout(dock, 0); });
        try {
            new MutationObserver(rs => {
                if (!isOpen()) return;
                /* 14 Dec 2026: a Workout Lab page that was just made (Mirror mode, a coach page, the celebration) goes on the stage at once;
                   24 Dec 2026: so does Settings when it comes back from one of its pages (before it is painted over the room) */
                if (rs.some(r => Array.prototype.some.call(r.addedNodes, n => n.nodeType === 1 && n.matches && n.matches(STAGE_SEL)))) dock();
                else if (room === 'settings' && rs.some(r => Array.prototype.some.call(r.addedNodes, n => n.id === 'cmePage'))) dock();
            }).observe(D.body, { childList: true });
        } catch (e) { }
        /* 13 Dec 2026: no swipe-up-to-close: the widget room is a tab, the tabs below change rooms */
        /* 14 Dec 2026: Escape (and the phone's Back, which sends it) is one step: while a page of the Workout Lab is on its stage or a
           machine card is open, that page's own Escape closes it and the widget room stays. Read before them (capture). */
        D.addEventListener('keydown', e => {
            if (e.key !== 'Escape' || !el.classList.contains('on')) return;
            /* 20 Dec 2026 (lead): a page opened over the room (a recipe, My cycle) closes alone: one step */
            try { if (W.LowiR2 && W.LowiR2.openCount && W.LowiR2.openCount() > 0) return; } catch (x) { }
            const ps = body.querySelector('[data-slot="player"]');
            if ((ps && ps.children.length) || el.querySelector('.gy-card') || D.querySelector('.mf-celebrate')) return;
            if (H.classList.contains('w3-cover') || Date.now() - (cover.off || 0) < 1500 || Date.now() - (stage.off || 0) < 1500) return; /* the Back that ended a workout is that one step */
            /* 19 Dec 2026: the same one step in the Kitchen. Its open sheet (shopping list, a food, spending) or its scene (Cook, the
               market) goes back to the fridge first; before, this Escape closed the whole widget room from the Cook page. */
            const kg = D.getElementById('kgOv');
            if (kg && el.contains(kg)) {
                const sh = kg.querySelector('.kg-sheet:not([hidden])');
                const bk = sh ? (sh.querySelector('.kg-sh-h .kg-bk2') || sh.querySelector('[data-kg="shut"]')) : kg.querySelector('.kg-hud .kg-x:not([data-kg="close"])');
                if (bk) { e.preventDefault(); e.stopPropagation(); bk.click(); el.setAttribute('data-back-step', String(++backN)); return; }
            }
            /* 24 Dec 2026: any other page that stands over the room closes itself with this press (its own Escape), the room stays */
            if (over() || Date.now() - (over.off || 0) < 400) { over.off = Date.now(); return; }
            if (room === 'settings') {
                /* the delete question answers No by itself (community-me.js); a Settings page that is up closes itself */
                if (el.querySelector('.cme-del') || call('LowiCommunityMe', 'returning') === true) return;
                /* Back from Settings: the room you came from. One step. */
                e.preventDefault(); e.stopPropagation(); const key = bar.contains(D.activeElement) || body.contains(D.activeElement);
                go(known(from) && from !== 'settings' ? from : 'days', { key }); el.setAttribute('data-back-step', String(++backN)); return;
            }
            /* a room with nothing open: Back leaves the fourth tab */
            show(false);
        }, true);
        const soon = () => [0, 60, 300].forEach(ms => setTimeout(dock, ms));
        D.addEventListener('click', e => { if (!isOpen() || !e.target.closest || !e.target.closest('[data-mv],[data-mm],[data-mmx],[data-coach]')) return; soon(); }, true);
        /* 14 Dec 2026: a page closed by Escape or the phone's Back leaves the stage at once too */
        D.addEventListener('keydown', e => { if (e.key === 'Escape' && isOpen()) soon(); });
        W.addEventListener('popstate', () => { if (isOpen()) soon(); });
        W.addEventListener('resize', () => { if (isOpen()) measure(); });
        /* a classic bottom sheet (#sheetwrap: Notifications, About ...) lives inside #app, in a layer under this page, and cannot stand
           over it (before, such a sheet opened unseen behind the room and only its round Back showed). While one is open the room steps
           aside (html.w3-sheet) so the sheet is seen, and comes back when it closes. */
        try { const sw = D.getElementById('sheetwrap'); sheetSync = () => H.classList.toggle('w3-sheet', isOpen() && !!sw && sw.classList.contains('open')); if (sw) new MutationObserver(sheetSync).observe(sw, { attributes: true, attributeFilter: ['class'] }); } catch (e) { }
        return el;
    }
    function show(v) {
        build();
        if (v) {
            if (isOpen()) { paint(); return true; }   /* already open (a workout ended, a tab tapped again): the room stays where you were */
            room = want && known(want) ? want : (room && room !== 'settings' && known(room) ? room : lastRoom()); want = '';
            if (ROOMS.indexOf(room) >= 0) { try { localStorage.setItem(LAST, room); } catch (e) { } }
            H.classList.remove('rd-p1-plus'); el.classList.add('on'); H.classList.add('rd-wardon'); body.innerHTML = ''; bar.dataset.sig = ''; paint();
            body.scrollTop = scrollOf[room] || 0;
            clearInterval(emb.iv); emb.iv = setInterval(dock, 700); sheetSync();
            clearInterval(tick); tick = setInterval(() => { if (!D.hidden) paint(); }, 30000);
        } else {
            if (isOpen() && room) scrollOf[room] = body.scrollTop;
            undock(); clearInterval(emb.iv); emb.iv = 0; H.classList.remove('w3-cover'); H.classList.remove('w3-sheet');
            el.classList.remove('on'); H.classList.remove('rd-wardon'); clearInterval(tick); tick = 0; body.innerHTML = '';
            if (room === 'settings') room = known(from) && from !== 'settings' ? from : '';   /* Settings is never the room you come back to */
        }
        return true;
    }
    const isOpen = () => !!(el && el.classList.contains('on'));
    ['lowi:state', 'lowi:kitchen'].forEach(n => W.addEventListener(n, () => { if (isOpen()) setTimeout(paint, 50); }));
    D.addEventListener('lowi:lang', () => { if (isOpen()) setTimeout(paint, 50); });
    try { new MutationObserver(() => { if (isOpen()) setTimeout(paint, 50); }).observe(H, { attributes: true, attributeFilter: ['lang'] }); } catch (e) { }
    W.LowiWardV3 = { on: () => flag, show, isOpen, close: () => show(false), paint, dock, hosts, focus: k => go(k || lastRoom()), focused: () => (isOpen() ? room : ''), room: () => room || want || lastRoom(), rooms, _html: k => roomHTML(k || room || 'days'), _bar: () => barHTML(rooms()), _emb: EMB };
})();
