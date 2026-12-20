/* back-swipe.js: Oct 20 (ship sweep). Safari's edge swipe back (and Android back) used to leave LOWiSPIKE (inside Community it
   left the app and reloaded it) and never closed a sheet; only the Move player handled back.
   One guard history entry ({lowiBack:1}) sits under the app once you have touched it. Back pops it, and then:
   1. the top sheet closes (every sheet already closes on Escape, so back sends Escape),
   2. else a page other than Today goes back to Today,
   3. else (Today with nothing open) back goes on and leaves, like before.
   The guard is put back on the next touch. The Move player keeps its own guard ({lowiMv:1}) on top of ours. */
(function (W, D) {
    'use strict';
    if (!W.history || !W.history.pushState || W.LowiBackSwipe) return;
    const H = D.documentElement;
    const ours = s => !!(s && (s.lowiBack || s.lowiMv || s.lowiSec));   /* Oct 21: section-nav.js's section entries are ours too */
    function guard() { try { if (!ours(history.state)) history.pushState({ lowiBack: 1 }, ''); } catch (e) { } }
    function activeTab() { const t = D.querySelector('.tab.active'); return t ? t.id.replace(/^tab-/, '') : 'home'; }
    function sig() {
        /* Oct 22: a closing sheet (.r2-ov) loses .on at once but stays in the page for its slide-out, so the union count alone
           did not change within 80 ms and back on Home with a scanned product (or any sheet) open left the app. Count open
           sheets on their own too.
           Oct 23 (bug hunt): the same for every other sheet that keeps role="dialog" / aria-modal while it slides out (the Gap
           view from the meal-gap bubble on Home): back left the app. Count the open markers (.on / .open / [open]) on their own. */
        return H.className + '|' + D.body.className + '|' + activeTab() + '|' +
            D.querySelectorAll('.on, .open, [open], .r2-ov, [role="dialog"], [aria-modal="true"]').length + '|' +
            D.querySelectorAll('.r2-ov.on').length + '|' +
            D.querySelectorAll('.on, .open, [open]').length + '|' +
            /* Oct 24 (button sweep): the Community chat is open while #cgThread has data-open. Back closed it through its own
               Escape handler, but this signature did not change, so section-nav.js closed Community for Home as well. */
            D.querySelectorAll('#cgThread[data-open]').length + '|' +
            /* Oct 24 17:02 (bug hunt): a small layer inside a sheet that closes on Escape without changing any open marker (the
               rename field on Misty's card) left the app: back cancelled the rename, nothing in this signature changed, so it
               went on and left. Such layers carry data-back-layer; one gone = back closed something. */
            D.querySelectorAll('[data-back-layer]').length + '|' +
            /* Oct 26 (bug hunt run 50): a panel that fades out as a ghost keeps role="dialog" but turns aria-hidden at once (the
               Sound panel, world-audio.js). Back closed it and nothing above changed, so back went on and left the app. */
            D.querySelectorAll('[role="dialog"]:not([aria-hidden="true"])').length + '|' +
            /* Oct 26 (bug hunt run 51): a layer that steps back inside itself on Escape (the starter interview, herb-start.js) keeps
               every open marker; it carries its current step in data-back-step, so a changed step = back did something. */
            Array.prototype.map.call(D.querySelectorAll('[data-back-step]') || [], e => e && e.getAttribute ? e.getAttribute('data-back-step') : '').join(',');
    }
    /* Oct 24 (back and close sweep): a layer can listen for Escape on itself only (keys on its own element). Escape sent to the
       document never reached it: back from Community went Home and left that layer on top of Home, and the next back left the
       app. Send Escape to the top open layer unless focus is already in it; it still bubbles up to the document, so layers that
       listen there close exactly as before. (The layer that showed this first, Circles, was removed on Oct 24 2026.) */
    function topLayer() {
        try {
            const all = Array.prototype.slice.call(D.querySelectorAll('[aria-modal="true"], dialog[open]') || []);
            let best = null, bz = -Infinity;
            all.forEach(e => {
                if (!e || !e.getBoundingClientRect || e.hidden || e.isConnected === false) return;
                /* Oct 24 21:02 (bug hunt): a sheet still sliding out (.r2-ov.off), a parked sheet or an inert layer is not the top
                   layer. My Recipe Book > Browse recipes closes the book (z 250) while All recipes (z 29) opens; back during the
                   book's slide-out sent Escape to the dying book, All recipes stayed open, back switched Cook to Home under it,
                   and the next back left the app. */
                try { if (typeof e.closest === 'function' && e.closest('.r2-ov.off, .r2-parked, [inert]')) return; } catch (x) { }
                const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return;
                const cs = typeof W.getComputedStyle === 'function' ? W.getComputedStyle(e) : null;
                if (cs && (cs.display === 'none' || cs.visibility === 'hidden')) return;
                const z = cs ? (parseInt(cs.zIndex, 10) || 0) : 0;
                if (z >= bz) { bz = z; best = e; }
            });
            return best;
        } catch (e) { return null; }
    }
    function escape() {
        const a = D.activeElement && D.activeElement !== D.body ? D.activeElement : null;
        const top = topLayer();
        const t = top && !(a && typeof top.contains === 'function' && top.contains(a)) ? top : (a || D);
        try { t.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', keyCode: 27, bubbles: true, cancelable: true })); } catch (e) { }
    }
    function home() {
        /* Oct 21: no menu bar any more; section-nav.js brings Home back exactly as it was */
        if (W.LowiSections && typeof W.LowiSections.close === 'function') W.LowiSections.close(); else if (typeof W.goTab === 'function') W.goTab('home');
    }
    let closedEvt = null;
    const layers = g => g.split('|').slice(2).join('|');
    function onPop(e) {
        if (ours(history.state)) return;
        /* Oct 22: section-nav.js dropping a section's entry quietly is not a back; acting on it left the app */
        /* Oct 29 19:02 (bug hunt): that quiet drop lands on the bare app entry with no guard under it, and the guard only came back
           on the next touch. Settings > My day goes Home (dropping Community's entry) and opens the My day sheet; one back before
           any touch left LOWiSPIKE. Put the guard back once the drop has landed (the same state the next touch would leave). */
        try { if (W.LowiSections && W.LowiSections.swallowed && W.LowiSections.swallowed(e)) { setTimeout(guard, 0); return; } } catch (x) { }                 /* the Move player's own entry popped down to ours: not for us */
        if (D.querySelector('#mv-player.on')) return;      /* the Move player handles its own back */
        const before = sig();
        /* Oct 24 12:40 (back and close sweep): Body stats and Weight journey (body-stats.js) keep role=dialog / aria-modal and
           add .bs-out while they fade, and use no .on marker, so the signature did not change: the sheet closed and back left the
           app too (open Body stats, back, open it again, back = out of LOWiSPIKE). Shop finds (grocery-hunt.js) the same: its
           aria-modal card sits in an overlay that swaps .in for .out. The top layer itself tells: once Escape closed it, it is
           gone, it or a box around it changed its classes (.bs-out, .out, lost .on) or it is no longer on top. */
        const chain = el => { let s = '', n = el, k = 0; while (n && n !== D.body && n !== H && k++ < 12) { s += '|' + String(n.className); n = n.parentElement || n.parentNode; } return s; };
        const top0 = topLayer(), cls0 = top0 ? chain(top0) : '';
        const topClosed = () => { try { return !!top0 && (top0.isConnected === false || chain(top0) !== cls0 || topLayer() !== top0); } catch (x) { return false; } };
        escape();
        /* Oct 23 (bug hunt): tell section-nav.js (its popstate runs after this one) that this back already closed a layer,
           so it keeps the section open. It reads the page after this Escape, saw nothing open any more, and closed Cook for
           Home under a sheet just closed (the add-a-meal sheet over Shop it). */
        /* only the open layers count here, not the page's classes: any key press adds a class (nm-f) to the page */
        try { if (layers(sig()) !== layers(before) || topClosed()) closedEvt = e; } catch (x) { }
        setTimeout(() => {
            if (sig() !== before || topClosed()) { guard(); return; }
            /* 9 Dec 2026 (back-stack.js): nothing closed, but a screen sits over the one before (a door from a Home bubble): one step */
            try { const S = W.LowiBackStack; if (S && S.size() && S.back()) { guard(); return; } } catch (x) { }
            /* 20 Dec 2026 (chat first): the screen the app opened on is the bottom of the pile, Back there leaves (section-nav.js root) */
            let root = ''; try { root = W.LowiSections && W.LowiSections.root ? W.LowiSections.root() : ''; } catch (x) { }
            if (activeTab() !== 'home' && activeTab() !== root) { home(); guard(); return; }
            try { history.back(); } catch (e) { }            /* Today with nothing open: back leaves, as it always did */
        }, 80);
    }
    W.addEventListener('popstate', onPop);
    D.addEventListener('pointerdown', guard, true);
    W.LowiBackSwipe = { guard, onPop, sig, escape, topLayer, closed: e => !!e && e === closedEvt };
})(window, document);
