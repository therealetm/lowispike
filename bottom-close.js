/* bottom-close.js: Oct 28 2026, owner request 14 (Emmanuel, iPhone: "the back button and x button should always be in the middle
   down, basically the home button, so it's convenient to use for one hand").
   Design rule (MAYA-HANDOFF section 5): every back button and every X / close button sits at the bottom center of the screen.
   One round glass button, always in the same spot, above the home indicator. It stands in for the back or close button of the
   layer on top (a page, a sheet, a panel, an overlay): the original button stays in the page, hidden, and a tap here presses it,
   so every screen keeps its own close logic (history, trail, reopen, Escape). The original top-left arrows and top-corner X
   buttons are hidden while this button stands in for them.
   It never covers a text field, the chat composer, the kitchen bin or another control at the bottom: it rises just above them.
   While the keyboard is up (a text field has focus) it steps away. */
(function (W, D) {
    'use strict';
    if (W.LowiBottomClose) return;
    const H = D.documentElement;
    const CLOSE_RE = /^\s*(close|schlie(ß|ss)en|cerrar|dismiss|ausblenden|x)\b/i;
    const CLOSE_ANY = /(^|\s)(close|schlie(ß|ss)en|cerrar)\b/i;
    const BACK_RE = /^\s*(back|zur(ü|u)ck|atr(á|a)s|volver)\b/i;
    /* close / back controls known by class (some carry no label); per-item remove buttons (a snack, a photo, a list row) never match */
    /* Nov 8 2026 (Emmanuel: "so many pages don't have a back button. You just click on X and then ... you have to start again"): a
       sheet opened on top of another has its Back (.r2-pback, R2's stack); it comes later in the sheet than the X, so the round
       bottom button takes Back, not the X. */
    const KNOWN = '.r2-pback,#secX,.sec-x,.gv-x,.stp-close,.kg-back,.kg-qx,.sh-back,.hs-back,.hs-x,.ss2-back,.ss2-page-x,.r5-sback,.f2-back,.f2-x,.gb-x,.bs-close,.ap-close,.sz-close,.tmg-close,.cf-back,.cf-x,.cf-aura-close,.rm-back,.rm-x,.r2-back,.r2-x,.cr-back,.cr-x,.a1-back,.a1-x,.mv-back,.nm-back,.yd-back,.g1-back,.wb-back,.bw3-x,.ck-out-x,.ltp-x,.hq-x,.e1-x,.ec-x,.fai-x,.pd-x,.mp-x,.ig-x,.cs-x,.dr-x,.r3a-x,[data-close],[data-bx]';
    /* Nov 9 2026: the start gate (#r2gate) keeps its own back buttons; the round button never shows over it, so taking them hid the
       only way back from Create account to the name screen */
    const NEVER = '#r2gate *,.lc-banner *,.cs-mic-card .cs-photo-x,#n1B *,.stp-snack-x,.mr-add-x,.cg-photo-x,.rk-lad-x,.lw-bx,[data-no-bx],#ltTour *,.lt-tour *,#rdWard3 [data-w3emb] *';   /* 13 Dec 2026: a room inside a widget keeps its own buttons */
    const SRC = 'lw-bx-src';
    const BACKDROP = el => { if (/(^|\s|-)(scrim|backdrop)(\s|$)/.test(String(el.className && el.className.baseVal != null ? el.className.baseVal : el.className || ''))) return true; const r = el.getBoundingClientRect(); return r.width * r.height > innerWidth * innerHeight * 0.5; };
    const obs = [];
    let btn = null, target = null, raf = 0, last = '', bottomPx = 0, shownAt = 0;
    const T = (en, de, es) => { const l = (H.lang || 'en').slice(0, 2); return l === 'de' ? de : l === 'es' ? es : en; };
    const ICON = {
        back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
        close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'
    };
    const stackSize = () => { try { const S = W.LowiBackStack; return S && typeof S.size === 'function' ? S.size() : 0; } catch (e) { return 0; } };
    const labelOf = el => ((el.getAttribute('aria-label') || el.getAttribute('title') || '') + '').trim();
    function kindOf(el) {
        const l = labelOf(el), c = String(el.className && el.className.baseVal != null ? el.className.baseVal : el.className || '') + ' ' + (el.id || '');
        if (BACK_RE.test(l)) return 'back';
        if (CLOSE_RE.test(l)) return 'close';
        if (/back/i.test(c) || el.id === 'secX') return 'back';
        return 'close';
    }
    function isCandidate(el) {
        if (!el || el === btn) return false;
        /* 14 Dec 2026 (found profiling the app's opening): the cheap label checks come first. This runs for every button in the page
           on each DOM change (up to 4 times a frame), and the backdrop check measures the element (getBoundingClientRect, a forced
           layout) and NEVER is a long selector; asked first for every button they cost about a second of the opening. Same answer:
           a candidate must pass the label check, sit outside NEVER and not be a backdrop. */
        if (!closeLike(el) || el.closest(NEVER)) return false;
        /* 29 Nov 2026 (Emmanuel: "if I click anywhere else on the screen that isn't the bubble, that should also close the bubbles"):
           a backdrop labelled "Close" (the bubble bloom's scrim) is the tap-anywhere-to-close surface, not a close button. Taking it
           over switched it off (.lw-bx-src = pointer-events none), so only a second tap on the same bubble closed a bloom. */
        return !BACKDROP(el);
    }
    function closeLike(el) {
        if (el.matches(KNOWN)) {
            if (el.matches('#secX,[data-close],[data-bx]')) return true;
            const l = labelOf(el);
            if (l) return CLOSE_ANY.test(l) || BACK_RE.test(l);
            return /^[\s×✕✖‹←<xX]*$/.test(el.textContent || '');   /* an icon-only X or arrow, never a "Remove" text button */
        }
        const l = labelOf(el); if (!l || l.length > 40) return false;
        return CLOSE_RE.test(l) && !/\b(tip|hinweis|consejo)\b/i.test(l) || /^(back|zur(ü|u)ck|atr(á|a)s|volver)( to| zur| al)?\b/i.test(l) && l.split(/\s+/).length <= 4;
    }
    /* shown = laid out on screen, not hidden, no ancestor faded out (its own fade is ours, so it is skipped) */
    function shown(el) {
        const r = el.getBoundingClientRect();
        if (r.width < 4 || r.height < 4 || r.bottom < 0 || r.right < 0 || r.top > innerHeight || r.left > innerWidth) return false;
        const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none') return false;
        if (el.closest('#main>.tab:not(.active),.holo-under')) return false;   /* Home drawn under a rising panel is not the layer on top */
        /* Oct 29 2026 bug hunt: a sheet on its way out (.r2-ov.off, still sliding down for about two seconds) is not the layer on
           top. Settings > Your details: the closing Settings sheet (z 250) took the button from Your details (z 240), so a tap on
           the X right after opening Your details pressed the closing sheet's X and nothing happened. */
        if (el.closest('.r2-ov.off')) return false;
        for (let a = el.parentElement; a && a !== D.body; a = a.parentElement) {
            const s = getComputedStyle(a);
            if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity < 0.08 || a.hidden || a.getAttribute('aria-hidden') === 'true' && !a.matches('#main,#app')) return false;
        }
        return true;
    }
    /* the layer a control belongs to: its outermost ancestor under body / #app, with that layer's z-index */
    function layerZ(el) {
        let z = 0, best = 0;
        for (let a = el; a && a !== D.body && a !== H; a = a.parentElement) {
            const s = getComputedStyle(a); if (s.position !== 'static' && s.zIndex !== 'auto') { z = +s.zIndex || 0; best = z; }
        }
        return best;
    }
    function pick() {
        const all = D.querySelectorAll('button,[role="button"],a[aria-label]');
        let top = null, topZ = -1e9, hide = [];
        for (const el of all) {
            if (!isCandidate(el)) continue;
            const wasSrc = el.classList.contains(SRC);
            if (!shown(el)) { if (wasSrc) el.classList.remove(SRC); continue; }
            hide.push(el);
            /* the page's own back (#secX) is the floor: a sheet, a zoomed shelf or an overlay on that page closes first */
            /* 9 Dec 2026 (back-stack.js, Emmanuel: "the back button ... is always sending me directly into the home page"): the Home
               pill of a door (home-back.js, "Back to the world", z near the top of everything) is the floor under even #secX: it took
               every Back inside Kitchen, Water, Sleep, Fasting and the gym straight to Home. Now the screen's own Back goes first. */
            const z = el.matches('[data-bx-floor]') ? -2 : el.matches('#secX,.sec-x') ? -1 : layerZ(el);
            /* same layer: a Back wins over an X (Nov 8 2026, one step back instead of closing everything) */
            if (z > topZ || (z === topZ && (kindOf(el) === 'back' || !top || kindOf(top) !== 'back'))) { top = el; topZ = z; }
        }
        return { top, hide };
    }
    function ensureBtn() {
        if (btn && btn.isConnected) return btn;
        btn = D.getElementById('lwBX') || D.createElement('button');
        btn.id = 'lwBX'; btn.type = 'button'; btn.className = 'lw-bx'; btn.setAttribute('data-noi18n', '');
        btn.addEventListener('click', e => {
            e.preventDefault(); e.stopPropagation();
            /* Oct 29 2026 bug hunt: tapped while the X waits out of sight for a page sliding in (bx-catch, see update): the tap is
               kept and pressed the moment that motion ends, on the layer then on top */
            if (btn.classList.contains('bx-settle')) { pendingPress = performance.now(); schedule(); return; }
            pressTop();
        });
        D.body.appendChild(btn);
        return btn;
    }
    let pendingPress = 0;
    function pressTop() {
        /* Oct 29 2026 bug hunt: press the layer on top right now, not the one picked a frame or more ago (a page that just
           opened, e.g. Settings > Your details, can still be listed under the page behind it) */
        let t = null; try { t = pick().top; } catch (x) { }
        if (!t || !t.isConnected) t = target;
        /* 9 Dec 2026: a screen with no Back of its own: one step back through the shared list (back-stack.js) */
        if ((!t || !t.isConnected) && stackSize()) { try { W.LowiBackStack.back(); } catch (x) { } setTimeout(schedule, 60); setTimeout(schedule, 360); return; }
        if (!t || !t.isConnected) { schedule(); return; }
        try { if (navigator.vibrate) navigator.vibrate(8); } catch (x) { }
        /* press the screen's own back / close, so its own logic runs */
        t.click();
        setTimeout(schedule, 60); setTimeout(schedule, 360);
    }
    const typing = () => { const a = D.activeElement; return !!(a && a !== D.body && (a.matches('textarea,select,[contenteditable=""],[contenteditable="true"]') || a.matches('input') && !/^(button|checkbox|radio|range|submit|reset|color|file|image)$/i.test(a.type || 'text'))); };
    /* rise above whatever sits at the bottom center: a text field, the chat composer, the bin, any control */
    let cardBlock = false;
    /* a text field or the voice-message bar always lifts the button, wherever it sits */
    const FIELD = o => o.matches('textarea,input,select,[contenteditable="true"],[role="textbox"],.cs-rec');
    function clearance(b) {
        const base = 14, size = 56, cx = innerWidth / 2;
        let lift = 0; obs.length = 0; cardBlock = false;
        const prev = b.style.pointerEvents; b.style.pointerEvents = 'none';
        try {
            for (let i = 0; i < 8; i++) {
                const y0 = innerHeight - safeBottom() - base - lift - size, hits = [];
                for (const dx of [-26, 0, 26]) for (const y of [y0 + 4, y0 + size / 2, y0 + size - 4]) { const e = D.elementFromPoint(cx + dx, y); if (e) hits.push(e); }
                let ob = hits.map(e => e.closest('.cs-rec,textarea,input:not([type=hidden]),select,[contenteditable="true"],button,a[href],[role="button"],[role="textbox"],.kg-bin,.cc-composer,.cmp,.chat-composer,form'))
                    .filter(o => o && o !== b && !o.classList.contains(SRC) && !isCandidate(o))
                    .sort((p, q) => (FIELD(q) ? 1 : 0) - (FIELD(p) ? 1 : 0))[0];
                /* Oct 28 (owner: the X sat on the "Mikrofon ist aus" card's text): a card, popup, hint or plain text that stays put
                   at the bottom lifts it too. Take whichever obstacle reaches lowest under the button. */
                const R = { l: cx - 30, r: cx + 30, t: y0, b: y0 + 56 };
                const cards = hits.map(e => contentBox(e, R)).filter(o => o && o !== b && !b.contains(o) && anchored(o)).concat(ghostToasts(R));
                let isCard = false;
                if (cards.length) {
                    const low = cards.reduce((m, o) => (o.getBoundingClientRect().top > m.getBoundingClientRect().top ? o : m));
                    if (!ob || !(anchored(ob) || FIELD(ob))) { ob = low; isCard = true; }
                }
                if (!ob || !(anchored(ob) || FIELD(ob))) break;
                const r = ob.getBoundingClientRect(); obs.push((ob.id || String(ob.className).slice(0, 40) || ob.tagName) + '@' + Math.round(r.top) + '-' + Math.round(r.bottom));
                const need = innerHeight - safeBottom() - base - r.top + 10;
                /* a card it cannot clear without floating up the middle of the screen: the button steps aside instead (the card
                   has its own close, and the button comes back when the card goes) */
                /* Oct 28 (owner: nothing overlapping at any moment): the same for anything else it would have to climb past
                   (stacked obstacles used to leave it on the last one it could not clear, e.g. a galaxy body above the
                   voice-message bar on a small phone) */
                if (need > innerHeight * 0.3) { cardBlock = true; break; }
                if (need <= lift) break;
                lift = need;
            }
        } finally { b.style.pointerEvents = prev; }
        return lift;
    }
    /* Oct 28: fixed toasts that let taps through (pointer-events: none, e.g. the dictation hint ".mic-hint") never come back from
       elementFromPoint, so look for them directly */
    function ghostToasts(R) {
        const out = [];
        for (const el of D.querySelectorAll('.mic-hint.on,[role="status"].on,.toast.on,.lw-toast.on,.cs-rec-hint')) {
            if (el === btn || el.classList.contains(SRC)) continue;
            const cs = getComputedStyle(el);
            /* the voice-message hint ("Loslassen zum Senden") sits above the recording bar, also see-through for taps */
            if ((cs.position !== 'fixed' && !el.classList.contains('cs-rec-hint')) || cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.05) continue;
            if (hitR(el.getBoundingClientRect(), R)) out.push(el);
        }
        return out;
    }
    /* a card / popup / hint / toast around a hit, or the hit itself when text, a picture or a control of it lies under the
       button (R = the button's box); never a whole screen or layer */
    const BOX_RE = /(^|[\s_-])(card|toast|hint|popup|notice|banner|snack|tip|alert|bubble)([\s_-]|$)/i;
    const hitR = (q, R) => q.width > 0 && q.height > 0 && q.right > R.l && q.left < R.r && q.bottom > R.t && q.top < R.b;
    function inkUnder(e, R) {
        let k = 0;
        for (const el of [e, ...e.querySelectorAll('img,svg,video,input,textarea,select,button,[role="button"]')]) {
            if (++k > 60) break;
            if (el !== e && el.matches('img,svg,video,input,textarea,select,button,[role="button"]') && hitR(el.getBoundingClientRect(), R)) return el;
        }
        const w = D.createTreeWalker(e, NodeFilter.SHOW_TEXT); let n; k = 0;
        while ((n = w.nextNode()) && ++k < 120) {
            if (!n.nodeValue.trim()) continue;
            const pe = n.parentElement; if (!pe || (btn && btn.contains(pe))) continue;
            const cs = getComputedStyle(pe); if (cs.visibility === 'hidden' || +cs.opacity === 0) continue;
            const rg = D.createRange(); rg.selectNodeContents(n);
            for (const q of rg.getClientRects()) if (hitR(q, R)) return pe;
        }
        return null;
    }
    function contentBox(e, R) {
        if (!e || e === H || e === D.body || (btn && (e === btn || btn.contains(e)))) return null;
        const vw = innerWidth, vh = innerHeight;
        for (let a = e, k = 0; a && a !== D.body && a !== H && k < 7; a = a.parentElement, k++) {
            const r = a.getBoundingClientRect();
            if (r.height > vh * 0.5 || r.width * r.height > vw * vh * 0.55) break;
            const role = a.getAttribute('role') || '', cls = typeof a.className === 'string' ? a.className : '';
            if (/^(alert|alertdialog|status|tooltip)$/.test(role) || BOX_RE.test(cls)) return a;
        }
        const ink = inkUnder(e, R);
        if (!ink) return null;
        const r = e.getBoundingClientRect();
        return (r.height > vh * 0.3) ? ink : e;
    }
    /* an obstacle counts when it stays put at the bottom (fixed or sticky, like a composer or a camera shutter); content that
       scrolls under the button does not lift it (the panels end with room for it) */
    function anchored(el) {
        for (let a = el; a && a !== D.body && a !== H; a = a.parentElement) {
            const s = getComputedStyle(a);
            /* a scrolling panel (even a fixed one, like Profile on a small phone) carries its content past the button */
            if (a !== el && /(auto|scroll)/.test(s.overflowY) && a.scrollHeight > a.clientHeight + 2) return false;
            if (s.position === 'fixed' || s.position === 'sticky') return true;
        }
        return false;
    }
    let sb = null;
    function safeBottom() {
        if (sb == null) { const p = D.createElement('div'); p.style.cssText = 'position:fixed;bottom:0;height:env(safe-area-inset-bottom,0px);width:0;visibility:hidden'; D.body.appendChild(p); sb = p.getBoundingClientRect().height || 0; p.remove(); }
        return sb;
    }
    function tourOver(b, lift) {
        const t = D.querySelector('#ltTour,.lt-tour');
        if (!t) return false;
        const prev = b.style.pointerEvents; b.style.pointerEvents = 'none';
        try {
            const e = D.elementFromPoint(innerWidth / 2, innerHeight - safeBottom() - 14 - lift - 28);
            return !!(e && (e === t || t.contains(e)));
        } finally { b.style.pointerEvents = prev; }
    }
    function update() {
        raf = 0;
        if (!D.body) return;
        /* 12 Dec 2026 (rd-launch): while the launch cover is up nothing under it can be tapped, and the page is still being built, so
           every DOM change measured the whole screen again (about a third of the main thread during launch). It measures once the cover
           lifts (lowi:boot-ready). */
        if (H.classList.contains('lw-boot')) return;
        const { top, hide } = pick();
        D.querySelectorAll('.' + SRC).forEach(el => { if (!hide.includes(el)) el.classList.remove(SRC); });
        hide.forEach(el => el.classList.add(SRC));
        const b = ensureBtn();
        target = top;
        const viaStack = !top && stackSize() > 0;
        /* 13 Dec 2026 (four tabs, Emmanuel: "look at how the chat room looks", like ChatGPT): the Community chat room is a tab now, the
           tab row is the way out, so its room Back, the Community X and the widget room's X get no round button (it stays hidden; a sheet opened on top still gets one) */
        if (top && !viaStack && H.classList.contains('rd-p1') && ((H.classList.contains('rd-com') && (top.id === 'cgClose' || top.id === 'secX')) || (H.classList.contains('rd-wardon') && top.classList && top.classList.contains('w3-close')))) { b.classList.remove('on'); H.classList.remove('lw-bx-on'); return; }
        /* 9 Dec 2026: while the keyboard is up the round Back steps away, so the screen's own Back shows again (the barcode field's Back) */
        if (typing()) hide.forEach(el => el.classList.remove(SRC));
        if ((!top && !viaStack) || typing()) { b.classList.remove('on'); H.classList.toggle('lw-bx-on', !!top || viaStack); return; }
        H.classList.add('lw-bx-on');
        const k = top ? kindOf(top) : 'back', lab = (top && labelOf(top)) || (k === 'back' ? T('Back', 'Zurück', 'Atrás') : T('Close', 'Schließen', 'Cerrar'));
        /* Nov 5 2026 (Misty sheet plan): a child screen names where Back goes ("\u2039 Misty"): data-bx-label on its own back button */
        const named = k === 'back' && top ? String(top.getAttribute('data-bx-label') || '').trim().slice(0, 18) : '';
        const sig = k + '|' + lab + '|' + named;
        if (sig !== last) {
            /* 22 Nov 2026 (Emmanuel: "make it a back button just like the other ones ... move all the other ones to the same corner, so
               it's universal"): one back arrow in the top-left corner for every screen, whether the screen's own control was a Back or an X */
            b.innerHTML = ICON.back + (named ? '<span class="lw-bx-lab">' + named.replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';') + '</span>' : '');
            b.classList.toggle('lw-bx-named', !!named);
            b.setAttribute('aria-label', lab); b.dataset.kind = k; last = sig;
        }
        b.classList.add('on');
        /* 28 Dec 2026: on a profile page (profile-page.js) the arrow stands inside the header box instead of across its corner */
        b.classList.toggle('bx-in', !!(top && top.closest && top.closest('.pp-ov.pb-ov')));
        /* top-left corner (22 Nov 2026): nothing at the bottom to climb over, so no lift, no waiting for bottom cards or the tour */
        const lift = 0; cardBlock = false;
        /* Oct 28 (owner: the X must never lag behind a card or field that appears): while something around the bottom center
           is still sliding, fading or growing in, the X is measured against a layout that is about to change, so it stays out
           of sight until that motion ends and then appears in its final place (no slide, see bottom-close.css) */
        const moving = false;
        b.classList.toggle('bx-settle', moving);
        /* Oct 28: the talking tutorial lies over the screen the X would close: the tour has its own buttons, so the X waits */
        const veiled = false;
        b.classList.toggle('bx-aside', cardBlock || veiled);
        /* Oct 29 2026 bug hunt (Settings > Your details, iPhone SE): the X was on screen a moment ago and only waits out of sight
           while the new page slides in, so a tap on its spot still belongs to it, not to the row of the new page under it (that
           opened Edit profile instead of closing Your details). It takes the tap and presses it once the motion ends. */
        const now = performance.now();
        if (!moving && !cardBlock && !veiled) shownAt = now;
        b.classList.toggle('bx-catch', moving && !cardBlock && !veiled && now - shownAt < 1200);
        if (pendingPress && !moving) { const p = pendingPress; pendingPress = 0; if (now - p < 2000 && !cardBlock && !veiled) pressTop(); }
        /* stepped aside: the screen's own back / close shows again meanwhile, so there is always a way out */
        if (cardBlock) hide.forEach(el => el.classList.remove(SRC));
        if (lift !== bottomPx) { bottomPx = lift; b.style.setProperty('--bx-lift', lift + 'px'); }
    }
    /* 2 Jan 2027: a phone that was asleep may never run the frame it was asked for; then the button would stay away for good */
    let asked = 0;
    function schedule() { const n = Date.now(); if (raf && n - asked > 600) { cancelAnimationFrame(raf); raf = 0; } if (!raf) { asked = n; raf = requestAnimationFrame(update); } }
    /* a finite CSS animation / transition still running on something that reaches the zone the X sits in (the button's column,
       from its lifted spot down to the bottom), e.g. a card fading in, a pane sliding, the composer changing height. Looping
       glows never count. Hidden at most 1.5 s in a row, so a busy screen can never lose its way out. */
    let settleSince = 0, settleWait = null;
    function settling(b, lift) {
        if (!D.getAnimations) return false;
        const cx = innerWidth / 2, top = innerHeight - safeBottom() - 14 - lift - 56 - 12, now = performance.now();
        let list;
        try { list = D.getAnimations(); } catch (e) { return false; }
        const running = list.filter(a => {
            if (a.playState !== 'running') return false;
            const t = a.effect && a.effect.target;
            if (!t || !t.getBoundingClientRect || t === b || b.contains(t) || t.contains(b)) return false;
            /* Oct 29 2026 bug hunt: a sheet on its way out (.r2-ov.off, its scrim fading) is leaving, so the X does not wait for it.
               Settings > Your details: the closing Settings scrim kept the X hidden for 0.3 s or more, and a tap on its spot
               went through to a Your details row and opened Edit profile instead of closing the page. */
            if (t.closest && t.closest('.r2-ov.off')) return false;
            let tm; try { tm = a.effect.getComputedTiming(); } catch (e) { return false; }
            if (!isFinite(tm.endTime) || tm.iterations === Infinity || tm.endTime > 2500) return false;
            const r = t.getBoundingClientRect();
            if (r.width < 1 || r.height < 1) return false;
            return r.right > cx - 40 && r.left < cx + 40 && r.bottom > top;
        });
        if (!running.length) { settleSince = 0; return false; }
        if (!settleSince) settleSince = now;
        if (now - settleSince > 1500) return false;
        /* look again the moment the motion ends, and every frame meanwhile */
        const w = running.map(a => a.finished.catch(() => { }));
        if (settleWait !== w.length) { settleWait = w.length; Promise.all(w).then(() => { settleWait = null; update(); }); }
        schedule();
        return true;
    }
    /* a DOM change measures at once (in the same frame the card / field appears), at most 4 times a frame, else next frame */
    let syncN = 0, syncReset = 0;
    function syncUpdate() {
        if (!syncReset) syncReset = requestAnimationFrame(() => { syncN = 0; syncReset = 0; });
        if (++syncN > 4) { schedule(); return; }
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
        try { update(); } catch (e) { schedule(); }
    }
    function start() {
        ensureBtn();
        new MutationObserver(ms => { for (const m of ms) { const t = m.target; if (t === btn || btn && btn.contains(t)) continue; if (m.type === 'attributes' && t.classList && m.attributeName === 'class' && t.classList.contains(SRC) && String(m.oldValue || '').replace(SRC, '').trim() === String(t.className).replace(SRC, '').trim()) continue; syncUpdate(); return; } }).observe(D.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style', 'hidden', 'aria-hidden', 'open'], attributeOldValue: true });
        ['resize', 'orientationchange', 'focusin', 'focusout', 'transitionend', 'animationend', 'scroll'].forEach(ev => W.addEventListener(ev, schedule, true));
        /* a card, pane or composer starting to move: hide the X in that same frame */
        ['transitionstart', 'transitionrun', 'animationstart'].forEach(ev => W.addEventListener(ev, e => { if (!btn || e.target === btn || btn.contains(e.target)) return; syncUpdate(); }, true));
        if (W.visualViewport) W.visualViewport.addEventListener('resize', schedule);
        setInterval(schedule, 700);
        W.addEventListener('lowi:boot-ready', schedule);
        schedule();
        requestAnimationFrame(guard);
    }
    /* Oct 28: last line of defence, every frame while the X is showing: if a text field or the voice-message bar has moved
       under it without any event (a pane scrolling, the field growing), measure again before that frame is painted */
    let guardSig = '';
    function guard() {
        requestAnimationFrame(guard);
        const b = btn;
        if (!b || !D.elementsFromPoint || !b.classList.contains('on') || b.classList.contains('bx-aside') || b.classList.contains('bx-settle')) { guardSig = ''; return; }
        const r = b.getBoundingClientRect();
        if (r.width < 2) return;
        let sig = '';
        for (const y of [r.top + 3, r.top + r.height / 2, r.bottom - 3]) for (const x of [r.left + 6, r.left + r.width / 2, r.right - 6]) {
            const e = D.elementsFromPoint(x, y).find(el => el !== b && !b.contains(el));
            const o = e && e.closest && e.closest('.cs-rec,.cs-rec-hint,textarea,input:not([type=hidden]),select,[contenteditable="true"],[role="textbox"]');
            if (o) sig += (o.id || o.className || o.tagName) + '|';
        }
        if (sig && sig !== guardSig) { guardSig = sig; update(); } else if (!sig) guardSig = '';
    }
    W.LowiBottomClose = { update: () => update(), get target() { return target; }, get lifted() { return obs.slice(); }, isCandidate };
    if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', start); else start();
})(window, document);
