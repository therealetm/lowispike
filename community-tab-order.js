/* community-tab-order.js (21 Oct 2026, Eman: "Make it so that people can long press on the sidebar under Community, so if they
   want Chat to be the first one they move Chat ... they can move Chat, Room, Creation, Affiliate").

   - Hold any Community tab (Room, Chat, Creation, Affiliates) for HOLD_MS: the row starts to wiggle, the tab lifts (haptic tap
     where the phone allows it), follow the finger left/right, let go to drop. A plain tap still just switches tabs.
   - Moving the finger more than SLOP px (or the page scrolling) before the hold ends cancels it: no accidental reorder.
   - The order is saved in localStorage under KEY. Every lowispike.* key is backed up to the user's account (user_state) and
     restored at sign-in, so a signed-in user gets the same order on every device.
   - Every time Community opens, it opens on the FIRST tab of the saved order (unless something opened a chat or a deep link).
   - While Community is open, html gets .cm-open: community-tab-order.css hides Cook and Move from the bottom bar there
     (both live on Home: Fuel's bloom has Cook, and holding Move opens the Move page).
   community-rooms-ui.js builds the tabs in this order (window.LowiCommunityTabs.order()). The pure helpers are exported for
   tests/community-tab-order.test.cjs. */
(function (root) {
    'use strict';
    /* 23 Oct: + Ranking (ranking.js); a saved order without it gets it at the end.
       24 Oct 2026 (Emmanuel: "Let's put the fyp here. And fuse Erstellen & Affiliates zusammen"): For You ('fy') moved here from
       Cook, and Creation + Affiliates are one tab, Studio ('studio'), with a small Affiliates | Creation switch inside. Still five
       tabs. A saved order from before keeps its places: 'create' / 'aff' become 'studio' where the first of them was, and For You
       goes right before Studio (rank, chat, room, aff, create -> rank, chat, room, fy, studio). */
    /* 4 Nov 2026: Studio (Affiliates + Creation) is removed from the app. A saved order that still has 'studio', 'create' or
       'aff' simply drops it; the other tabs keep their places. Four tabs now. */
    /* 29 Dec 2026 (the owner: "when I resort it anywhere, it then snaps back"): the row shows Chat, For You, Ranking and Feed since
       13 Dec, but Feed was not in this list and order() put Chat and For You before everything else, so Feed and Ranking jumped
       back the next time Community opened. Every tab of the row is in the list now and stays where it is dropped. */
    const IDS = ['room', 'chat', 'fy', 'rank', 'feed'];
    const LEGACY = {};
    const KEY = 'lowispike.community.tabs';
    const HOLD_MS = 450, SLOP = 10;
    function normalize(list) {
        const src = Array.isArray(list) ? list : [], out = [];
        src.forEach(k => { k = LEGACY[k] || k; if (IDS.includes(k) && !out.includes(k)) out.push(k); });
        if (src.length && !src.includes('fy')) { const i = src.findIndex(k => k === 'studio' || k === 'aff' || k === 'create'); if (i >= 0) out.splice(Math.min(out.length, src.slice(0, i).filter(k => IDS.includes(k)).length), 0, 'fy'); }
        IDS.forEach(k => { if (!out.includes(k)) out.push(k); });
        return out;
    }
    /* the tab a view belongs to: Affiliates and Creation are the two halves of Studio */
    function tabOf(view) { return view; }
    function parse(raw) { try { return normalize(JSON.parse(raw || 'null')); } catch (e) { return IDS.slice(); } }
    /* move the tab `id` to position `to` (0-based, clamped) */
    function moveTo(list, id, to) {
        const a = normalize(list).filter(k => k !== id);
        if (!IDS.includes(id)) return normalize(list);
        const i = Math.max(0, Math.min(a.length, to | 0));
        a.splice(i, 0, id);
        return a;
    }
    /* slot of a dragged tab: how many of the OTHER tabs' centres lie left of x */
    function slotAt(centers, x) { return centers.filter(c => c < x).length; }
    /* Oct 22 (item 33): what opening Community does, as a pure function so the rule is tested.
       first: the first tab of the order; view: LowiRoomsUI.view() ('' = Room or the chat room, 'aff', 'create'; 'chans' was the old
       Chat landing, gone since item 36: Chat IS the galaxy chat room now);
       room: the chat room (thread) is open; fresh: something opened that chat room for this very visit (a reply from a Home
       visit, a comment link), not a chat room left open on the last visit; deep: a #community/... link.
       Returns null (leave it) or the call to make: 'room' | 'chat' | a view id. */
    const FRESH_MS = 1500;
    function firstAction(first, view, room, fresh, deep) {
        if (deep) return null;
        if (room && fresh) return null;
        first = IDS.includes(LEGACY[first] || first) ? (LEGACY[first] || first) : IDS[0];
        if (first === 'room') return room || view !== '' ? 'room' : null;
        if (first === 'chat') return room ? null : 'chat';   /* item 36: Chat opens the galaxy chat itself, no channel list first */
        return room || tabOf(view) !== first ? first : null;
    }
    const core = { IDS, LEGACY, KEY, HOLD_MS, SLOP, FRESH_MS, normalize, parse, moveTo, slotAt, firstAction, tabOf };
    if (typeof module === 'object' && module.exports) module.exports = core;
    if (!root || !root.document) return;

    const W = root, D = W.document;
    /* 23 Nov 2026 (Emmanuel): Circle and Ranking left the top bar, so Community opens on Chat or For You (whichever comes first in
       the saved order); Circle and Ranking keep their place after them */
    /* 29 Dec 2026: every tab a person sees keeps the place it was given. Only the Room (Circle, which has no tab in the row any more)
       goes last, so it is never the one Community opens on. */
    const SEEN = k => k !== 'room';
    function order() { let o; try { o = parse(W.localStorage.getItem(KEY)); } catch (e) { o = IDS.slice(); } return o.filter(SEEN).concat(o.filter(k => !SEEN(k))); }
    function moved() { try { const o = order(), u = IDS.filter(SEEN).concat(IDS.filter(k => !SEEN(k))); return !!W.localStorage.getItem(KEY) && o.join() !== u.join(); } catch (e) { return false; } }
    function save(list) {
        const v = JSON.stringify(normalize(list));
        try { if (W.localStorage.getItem(KEY) !== v) W.localStorage.setItem(KEY, v); } catch (e) { }
    }
    function tabsEl() { return D.querySelector('#cmPaneChat .rm-tabs'); }
    /* a row of tabs the hold-and-drag can arrange. Community's is the first; Cook's game switch (cook-tab-order.js) registers
       a second one with LowiCommunityTabs.row(), so both rows share this one engine (MAYA-HANDOFF 0.29) */
    const CM = { tab: '.rm-tab', id: b => b.dataset.rm, save: l => save(l), apply: () => apply(), move: moveTo, after: () => { try { W.LowiRoomsUI && W.LowiRoomsUI.paint && W.LowiRoomsUI.paint(); } catch (e) { } }, hint: () => 'Hold a tab to move it' };
    function domOrder(t, r) { r = r || CM; return [...t.querySelectorAll(r.tab)].map(r.id); }
    function apply() {
        const t = tabsEl(); if (!t || t.classList.contains('rm-arranging')) return;
        /* 1 Dec 2026: only the tabs that are in the row count, and a tab that is not one of IDS (Feed) stays last */
        const dom = domOrder(t), want = order().filter(id => dom.includes(id)), extra = dom.filter(id => !IDS.includes(id));
        if (dom.join() === want.concat(extra).join()) return;
        want.concat(extra).forEach(id => { const b = t.querySelector('.rm-tab[data-rm="' + id + '"]'); if (b) t.appendChild(b); });
        try { W.LowiRoomsUI && W.LowiRoomsUI.paint && W.LowiRoomsUI.paint(); } catch (e) { }
    }

    /* haptics: Android vibrates; iOS Safari (18+) gives a tap when a switch checkbox toggles, so toggle a hidden one */
    let hapIn = null, hapLb = null;
    function haptic(ms) {
        try { if (W.navigator.vibrate && W.navigator.vibrate(ms)) return; } catch (e) { }
        try {
            if (!hapLb) {
                hapLb = D.createElement('label'); hapLb.setAttribute('aria-hidden', 'true');
                hapLb.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none';
                hapIn = D.createElement('input'); hapIn.type = 'checkbox'; hapIn.setAttribute('switch', ''); hapIn.tabIndex = -1;
                hapLb.appendChild(hapIn); D.body.appendChild(hapLb);
            }
            hapLb.click();
        } catch (e) { }
    }

    /* 27 Dec 2026 (tabs move everywhere, bar-order.js): each move is said out loud once (a polite live region), by the tab's own
       name and its new place: "Studio, place 2 of 4". Community, Cook and every bar of bar-order.js share it. */
    const SAY = ['{n}, place {i} of {m}', '{n}, Platz {i} von {m}', '{n}, lugar {i} de {m}'];
    const langI = () => { let l = ''; try { l = W.localStorage.getItem('lowispike.lang') || ''; } catch (e) { } l = String(l || (D.documentElement && D.documentElement.lang) || 'en').slice(0, 2); return l === 'de' ? 1 : l === 'es' ? 2 : 0; };
    let sayEl = null;
    function say(t, b, r) {
        try {
            const list = [...t.querySelectorAll(r.tab)], i = list.indexOf(b); if (i < 0) return;
            const n = String(b.getAttribute('aria-label') || b.textContent || '').replace(/\s+/g, ' ').trim();
            if (!sayEl) {
                sayEl = D.createElement('div'); sayEl.id = 'tabMoveSay'; sayEl.setAttribute('role', 'status'); sayEl.setAttribute('aria-live', 'polite');
                sayEl.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;pointer-events:none';
                D.body.appendChild(sayEl);
            }
            sayEl.textContent = SAY[langI()].replace('{n}', n).replace('{i}', i + 1).replace('{m}', list.length);
        } catch (e) { }
    }

    /* ---- the hold-and-drag ---- */
    let g = null, swallowUntil = 0;
    /* 27 Dec 2026: while a tab is lifted nothing else reacts. A see-through sheet lies over the whole page for that time (and a moment
       after the drop), so another finger lands on it and not on a button; the lifted tab keeps its own finger (pointer capture). */
    let shield = null, shieldT = 0;
    function shieldOn(on) {
        clearTimeout(shieldT);
        if (!on) { shieldT = setTimeout(() => { if (shield && shield.parentNode) shield.parentNode.removeChild(shield); }, 350); return; }
        if (!shield) { shield = D.createElement('div'); shield.id = 'tabMoveShield'; shield.setAttribute('aria-hidden', 'true');
            /* not a window of the app: the round Back that every new full-screen layer gets (index.html LowiBackAll) skips it */
            shield.setAttribute('data-rda', 'skip');
            shield.style.cssText = 'position:fixed;left:0;top:0;right:0;bottom:0;z-index:2147483647;background:transparent;opacity:0;touch-action:none;-webkit-tap-highlight-color:transparent'; }
        if (!shield.parentNode && D.body) D.body.appendChild(shield);
    }
    function centersOf(t, except, r) {
        const left = t.getBoundingClientRect().left;
        return [...t.querySelectorAll(r.tab)].filter(b => b !== except).map(b => left + b.offsetLeft + b.offsetWidth / 2);
    }
    function flip(t, fn, except, r) {
        const others = [...t.querySelectorAll(r.tab)].filter(b => b !== except);
        const before = new Map(others.map(b => [b, b.offsetLeft]));
        fn();
        others.forEach(b => {
            const dx = before.get(b) - b.offsetLeft; if (!dx) return;
            b.style.transition = 'none'; b.style.transform = 'translateX(' + dx + 'px)';
            void b.offsetWidth;
            b.style.transition = ''; b.style.transform = '';
        });
    }
    function follow(x) {
        const t = g.t, b = g.b, r = g.r, tr = t.getBoundingClientRect();
        /* 27 Dec 2026: only the tabs on screen count. A hidden tab (Community hides the ones a person may not see) has no width and
           sat at the row's left edge in this sum, so a hold on the first tab, with no move at all, already put it behind the second
           (seen in a walk: hold Chat, For You jumped under it). */
        const vis = [...t.querySelectorAll(r.tab)].filter(o => o !== b && o.offsetWidth > 0);
        const slot = slotAt(vis.map(o => tr.left + o.offsetLeft + o.offsetWidth / 2), x);
        const now = vis.filter(o => o.compareDocumentPosition(b) & 4).length;
        if (slot !== now) {
            flip(t, () => { const last = vis[vis.length - 1]; t.insertBefore(b, vis[slot] || (last ? last.nextSibling : null)); }, b, r);
            g.moved = true; haptic(6);
        }
        let want = x - tr.left - g.grab;
        want = Math.max(-4, Math.min(tr.width - b.offsetWidth + 4, want));
        b.style.transform = 'translateX(' + Math.round(want - b.offsetLeft) + 'px) scale(1.08)';
    }
    function lift() {
        if (!g || g.lifted) return;
        /* 27 Dec 2026: the hold ends on the next picture, not inside the timer. The browser hands finger moves over once per picture,
           so on a slow picture (a busy 3D world) a scroll that began in time could arrive after the timer and the tab lifted under a
           moving finger. Waiting for the picture lets that move cancel first. */
        if (!g.framed && typeof W.requestAnimationFrame === 'function') { g.framed = true; const me = g; W.requestAnimationFrame(() => { if (g === me) lift(); }); return; }
        g.lifted = true;
        const t = g.t, b = g.b;
        g.grab = g.x0 - b.getBoundingClientRect().left;
        t.classList.add('rm-arranging'); b.classList.add('rm-lifted');
        try { b.setPointerCapture && b.setPointerCapture(g.id); } catch (e) { }
        shieldOn(true);
        haptic(14);
        follow(g.x0);
    }
    function end(commit) {
        if (!g) return;
        const { t, b, r, lifted, moved } = g;
        clearTimeout(g.timer);
        g = null;
        listen(false);
        if (!lifted) return;
        swallowUntil = Date.now() + 450;
        shieldOn(false);
        b.classList.remove('rm-lifted'); b.style.transform = '';
        t.classList.remove('rm-arranging');
        if (commit) { r.save(domOrder(t, r)); haptic(8); }
        else r.apply(t);
        r.after(t);
        if (commit && moved) say(t, b, r);
    }
    /* the move/up listeners sit on window (capture) for the length of one press, so nothing on the page (the galaxy, the
       page slider) sees the drag first; the row itself is .no-page-swipe */
    function onMove(e) {
        if (!g || e.pointerId !== g.id) return;
        if (!g.lifted) { if (Math.hypot(e.clientX - g.x0, e.clientY - g.y0) > SLOP) end(false); return; }
        e.preventDefault();
        e.stopPropagation();
        follow(e.clientX);
    }
    function onUp(e) { if (g && e.pointerId === g.id) { if (g.lifted) e.stopPropagation(); end(true); } }
    function onCancel(e) { if (g && e.pointerId === g.id) end(!!g.lifted); }
    function onTouchMove(e) { if (g && g.lifted && e.cancelable) e.preventDefault(); }
    /* BH-024 (bug hunt run 25): a second finger before the tab lifts (a pinch on the galaxy with a thumb resting on a tab) is not a hold */
    function onOther(e) { if (g && e.pointerId !== g.id && !g.lifted) end(false); }
    /* 27 Dec 2026: while a tab is lifted nothing else reacts: another finger's press and the tap it would make stop here */
    function onOtherLifted(e) { if (g && g.lifted && (e.type === 'click' || e.pointerId !== g.id)) { e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation(); } }
    function listen(on) {
        const f = on ? 'addEventListener' : 'removeEventListener';
        W[f]('pointermove', onMove, true); W[f]('pointerup', onUp, true); W[f]('pointercancel', onCancel, true); W[f]('pointerdown', onOther, true);
        W[f]('pointerdown', onOtherLifted, true); W[f]('click', onOtherLifted, true);
        W[f]('touchmove', onTouchMove, { capture: true, passive: false });
    }
    function wire(t, r) {
        r = r || CM;
        if (!t || t.dataset.order === '1') return;
        t.dataset.order = '1';
        t.classList.add('no-page-swipe');   /* liquid-glass.js: a drag that starts on the tabs never slides to the next page */
        t.setAttribute('aria-description', r.hint());
        t.addEventListener('pointerdown', e => {
            const b = e.target.closest && e.target.closest(r.tab);
            if (!b || !t.contains(b) || (e.pointerType === 'mouse' && e.button !== 0) || g) return;
            g = { t, b, r, id: e.pointerId, x0: e.clientX, y0: e.clientY, sy: W.scrollY, lifted: false, moved: false };
            g.timer = setTimeout(lift, HOLD_MS);
            listen(true);
        });
        t.addEventListener('contextmenu', e => { if (g || Date.now() < swallowUntil) e.preventDefault(); });
        /* 29 Dec 2026 (the owner's iPhone: a moved tab "snaps back"): an iPhone decides at the first touch whether a page may hold a
           finger's moves. The listener that listen() adds comes after that touch, so the phone could take the drag for a scroll, cancel
           it, and the tab fell back. This one is on the row from the start; it stops nothing unless a tab is lifted. */
        t.addEventListener('touchmove', onTouchMove, { passive: false });
        /* the click that follows a drop must not also switch tabs */
        t.addEventListener('click', e => {
            if (Date.now() < swallowUntil) { e.preventDefault(); e.stopPropagation(); swallowUntil = 0; }
        }, true);
        /* keyboard: Alt + Left/Right moves the focused tab */
        t.addEventListener('keydown', e => {
            if (!e.altKey || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
            const b = e.target.closest && e.target.closest(r.tab); if (!b || !t.contains(b)) return;
            e.preventDefault(); e.stopPropagation();
            const list = domOrder(t, r), i = list.indexOf(r.id(b)), step = e.key === 'ArrowLeft' ? -1 : 1;
            /* one press passes the next tab on screen: a hidden one in between is passed with it */
            const all = [...t.querySelectorAll(r.tab)]; let to = i + step;
            while (all[to] && all[to] !== b && !(all[to].offsetWidth > 0) && all[to + step]) to += step;
            r.save(r.move(list, r.id(b), to));
            r.apply(t); r.after(t); const nb = [...t.querySelectorAll(r.tab)].find(x => r.id(x) === r.id(b)) || b; nb.focus(); say(t, nb, r);
        }, true);
    }
    /* 27 Dec 2026: a scroll of the page, or of any box the row sits in (a pane, the row itself), before the hold ends cancels it */
    W.addEventListener('scroll', e => { if (!g || g.lifted) return; const s = e && e.target; if (Math.abs(W.scrollY - g.sy) > 2 || (s && s.nodeType === 1 && s.contains(g.t))) end(false); }, { passive: true, capture: true });

    /* ---- opening Community: .cm-open + the first tab of the order ---- */
    /* Oct 22 (item 33, E-man: "it always opens the chat. And then after that it opens what I set my first page to be"). Root causes:
       (1) index.html rebuilt the whole Community page a moment after it opened (fixed there: it is kept now); (2) a chat room left
       open on the last visit counted as "something opened a chat", so the first tab was skipped and the old chat showed; (3) on the
       first visit of a session the tabs were not built yet, so the first tab waited for a 100 ms retry while the default showed.
       Now the first tab is set inside the class change itself (a MutationObserver runs before the browser draws the next frame),
       the tab bar is built on the spot if it is missing, and only a chat room opened for this visit (stamped below) is kept. */
    let wasOpen = false, roomStamp = 0, wantStamp = 0;
    function isOpen() { const p = D.getElementById('tab-foryou'); return !!(p && p.classList.contains('active')); }
    function stampWrap() {
        const C = W.LowiCommunity; if (!C || C.__tabStamp) return;
        const th0 = C.thread, om0 = C.openMessage;
        if (typeof th0 === 'function') C.thread = function (o) { if (o && !isOpen()) roomStamp = Date.now(); return th0.apply(this, arguments); };
        if (typeof om0 === 'function') C.openMessage = function () { roomStamp = Date.now(); return om0.apply(this, arguments); };
        try { Object.defineProperty(C, '__tabStamp', { value: 1 }); } catch (e) { C.__tabStamp = 1; }
    }
    function openFirst(deep) {
        let tries = 0;
        (function tryIt() {
            const R = W.LowiRoomsUI;
            if (!isOpen()) return;
            let t = tabsEl();
            if (R && !t && R.paint) { try { R.paint(); } catch (e) { } t = tabsEl(); }
            if (!R || !t) { if (++tries < 40) setTimeout(tryIt, 100); return; }
            wire(t); apply();
            const th = D.getElementById('cgThread'), room = !!(th && th.hasAttribute('data-open'));
            let act = firstAction(order()[0], R.view ? R.view() : null, room, Date.now() - roomStamp < FRESH_MS, deep || Date.now() - wantStamp < FRESH_MS * 2);
            /* 25 Oct 2026 (Emmanuel: "I keep losing the for you page"): left from For You less than 30 minutes ago, back to For You.
               BH-034: not when a tab was asked for (want(): Ranking from Misty's card), which is now set before this runs */
            /* 29 Dec 2026: someone who put the tabs in their own order gets number 1, always; the way back to For You is for the usual order */
            if (!deep && !moved() && W.LowiForYouStay && W.LowiForYouStay.back && !(Date.now() - wantStamp < FRESH_MS * 2) && W.LowiForYouStay.back()) act = (R.view && R.view() === 'fy') ? null : 'fy';
            try {
                if (act === 'room') R.setTab(false);
                else if (act === 'chat') R.setTab(true, true);   /* opened as the first tab: back from it leaves Community */
                else if (act) R.showView(act);
                else if (R.paint) R.paint();   /* already on it: still repaint, Creation/Affiliates are loaded again (they are freed on leaving) */
                /* the page is kept between visits now, so the first section also starts at its top, as a rebuilt one did */
                const pane = D.getElementById('cmPaneChat'), ch = pane && pane.querySelector(':scope>.rm-chans');
                if (pane && pane.scrollTop && !(th && th.hasAttribute('data-open'))) pane.scrollTop = 0;
                if (ch && ch.scrollTop) ch.scrollTop = 0;
            } catch (e) { console.error(e); }
        })();
    }
    /* 5 Nov 2026 (Emmanuel, iPhone: "When I'm in Circle and I click on shuffle and I say I go back to Billiard, then it just takes me
       to chat ... Or it just crashes and restarts"): Mischen / Swipen raise Kochen as a panel over Circle (section-nav.js holo: the
       Community page stays drawn underneath with .holo-under). Coming back to Billard then counted as "Community opened", so the
       first-tab rule ran and switched to the first tab (Chat when Chat is first, For You after a recent For You visit) and, on a big
       account, built the whole chat list again under the game. Community held under the Kochen panel never closed: no first-tab rule. */
    function heldUnder() { const p = D.getElementById('tab-foryou'); return !!(p && p.classList.contains('holo-under')); }
    function check() {
        stampWrap();
        const open = isOpen();
        D.documentElement.classList.toggle('cm-open', open);
        if (open && !wasOpen) openFirst(/^#community\//i.test(W.location.hash || ''));
        wasOpen = open || heldUnder();
        const t = tabsEl(); if (t) { wire(t); apply(); }
    }
    function boot() {
        const p = D.getElementById('tab-foryou');
        /* 27 Dec 2026: the Studio page loads this file for the hold-and-drag only (bar-order.js); it has no Community, so nothing waits for one */
        if (!p) { if (D.getElementById('main') || !D.body) setTimeout(boot, 300); return; }
        new MutationObserver(check).observe(p, { attributes: true, attributeFilter: ['class'] });
        check();
        setInterval(() => { stampWrap(); const t = tabsEl(); if (t && t.dataset.order !== '1') { wire(t); apply(); } }, 1500);
    }
    W.addEventListener('storage', e => { if (e.key === KEY) apply(); });
    /* something opens one tab on purpose (For You after posting, Settings > For You): the first-tab rule leaves it alone */
    function want() { wantStamp = Date.now(); }
    /* BH-034: one tab was asked for this very moment (Ranking from Misty's card, For You): galaxy-zoom.js skips the warp into the
       galaxy, which you are not going to see */
    function wanted() { return Date.now() - wantStamp < FRESH_MS * 2; }
    /* row(el, cfg): arrange another tab row with this same engine. cfg = { tab, id(b), save(list), apply(el), after(el), move(list,id,to), hint() } */
    /* 29 Dec 2026: Community tapped in the bottom bar while the widget room or the Studio stood over it (redesign-p1.js): that is opening
       Community too, so it opens on the first tab */
    W.LowiCommunityTabs = Object.assign({ order, save, apply, haptic, want, wanted, openFirst: () => { if (isOpen()) openFirst(false); }, row: (t, r) => wire(t, Object.assign({}, CM, r)), busy: () => !!(g && g.lifted) || Date.now() < swallowUntil, say, _drag: () => g && { id: g.id, lifted: g.lifted, rm: g.r.id(g.b) } }, core);
    if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', boot); else boot();
})(typeof window !== 'undefined' ? window : null);
