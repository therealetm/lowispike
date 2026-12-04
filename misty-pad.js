/* LOWiSPIKE bubble controller (Oct 16, E-man: a little bubble controller to move Misty around the world; double-tap it
   and Misty flies through the world by herself, so you can watch her adventure while falling asleep, or steer her yourself).
   One small round liquid-glass thumbpad on Home, centred just above Today. Drag it: Misty leaves her cell and you steer her.
   Oct 17 (E-man, misty-turn.js): hold it still in the middle = Misty flies straight ahead into the world; double tap = she backs
   up for a moment; tap once, then hold = she keeps backing up; while holding, slide it to steer (left/right turns her, up/down climbs/dives). THREE quick taps = autopilot
   (was a double-tap; two taps now start the back hold). Triple-tap it: autopilot, she flies her own adventure (adventure.js: slow aquarium tour with finds; a slow, sleepy drift
   when her energy is low). Touch it again: you steer again. Let go and leave her: after 20 s she floats back into her cell. Tapping her empty cell calls her home too.
   On the controller: the ring around it is Misty's energy (same energy as her face and her trips), the centre shows the mode.
   The 3D flight itself lives in world-home.js (LowiWorldHome.pad). Loads misty-pad.css itself. */
/* Oct 17 (E-man): out in the world the controller stays put on the screen, it never moves with Misty. Its spot is a screen point
   (the middle of the controller, its bottom edge), measured above Today only while Misty rests at home. As soon as she is out
   (you steer, autopilot, inside a world, out in the galaxy) that point is held, whatever the camera, the zoom, Misty or the
   faded bubbles do; only a new screen size (turning the phone, iPad split view) measures it again, once. Pure rules below,
   tested in tests/misty-pad-anchor.test.cjs. */
(function (root) {
    'use strict';
    const MARGIN = 8, SETTLE_MS = 700, FLY_CLS = ['wh-padfly', 'mf-on', 'mf-in', 'mf-galaxy'];
    const num = v => (typeof v === 'number' && isFinite(v) ? v : NaN);
    const A = {
        MARGIN, SETTLE_MS, FLY_CLS,
        /* one spot per screen size (a phone turned on its side is another screen) */
        key: (vw, vh) => Math.round(+vw || 0) + 'x' + Math.round(+vh || 0),
        /* Misty is out: a controller mode, or the page says she flies / is inside a world / out in the galaxy */
        flying(mode, has) { if (mode) return true; if (typeof has !== 'function') return false; for (let i = 0; i < FLY_CLS.length; i++) if (has(FLY_CLS[i])) return true; return false; },
        /* the resting spot, centred above Today: today = { cx, top } in screen px */
        measure(today, gap) { if (!today || !(num(today.cx) >= 0) || !isFinite(num(today.top))) return null; return { x: today.cx, y: today.top - (+gap || 0) }; },
        /* no Today to measure: the middle of the HUD, as high as the stylesheet puts it above the thumb row */
        fallback(hud, tb) { const l = num(hud && hud.left), r = num(hud && hud.right), b = num(hud && hud.bottom); if (!isFinite(l) || !isFinite(r) || !isFinite(b) || r <= l) return null; return { x: (l + r) / 2, y: b - (Math.max(0, +tb || 0) + 76) }; },
        /* always whole and touchable on the screen */
        clamp(p, vw, vh, size) {
            if (!p) return null; const z = +size || 60, w = +vw || 0, v = +vh || 0;
            let x = p.x, y = p.y;
            if (w > z + 2 * MARGIN) x = Math.min(w - MARGIN - z / 2, Math.max(MARGIN + z / 2, x));
            if (v > 2 * z + 2 * MARGIN) y = Math.min(v - MARGIN, Math.max(MARGIN + 2 * z, y)); /* room for the pad and its chip */
            return { x: Math.round(x), y: Math.round(y) };
        },
        /* which spot to use now. saved = { key, x, y } | null; i = { vw, vh, size, flying, settling, today: { cx, top } | null, gap, hud, tb }
           returns { x, y, key, held } and the caller keeps it as the new saved spot */
        pick(saved, i) {
            i = i || {}; const key = A.key(i.vw, i.vh), same = !!(saved && saved.key === key);
            if (i.flying && same && !i.settling) return { x: saved.x, y: saved.y, key, held: true };
            const m = A.measure(i.today, i.gap);
            let p = m;
            if (!p && same) return { x: saved.x, y: saved.y, key, held: true };
            if (!p) p = A.fallback(i.hud, i.tb);
            if (!p) return saved ? { x: saved.x, y: saved.y, key: saved.key, held: true } : null;
            const c = A.clamp(p, i.vw, i.vh, i.size);
            return { x: c.x, y: c.y, key, held: false };
        },
        /* the screen point, written as left / bottom inside the HUD box (the HUD fills the screen; if it ever shifts, the point stays) */
        css(p, hud) { if (!p || !hud) return null; return { left: Math.round(p.x - (+hud.left || 0)), bottom: Math.round((+hud.bottom || 0) - p.y) }; },
        /* bug hunt Oct 23 2026: the one-time "New: drag here to fly" hint showed 2.5 s after Home came up, even while a new user's
           setup sheet (or any sheet, dialog or the tour) covered Home, and was then marked seen, so nobody ever saw it. It waits
           now until Home is up and nothing covers it: c = { live, home, seen, busy, tour, mode }. 'show', 'wait' or 'never'. */
        hint(c) { c = c || {}; if (c.seen) return 'never'; if (!c.live || !c.home || c.busy || c.tour || c.mode) return 'wait'; return 'show'; },
        /* Nov 5 2026 (owner handoff): a long press on the HOME joystick opens every bubble (bloom-ring.js toggleAll), not Sleep and not
           the old back-up hold. It lives side by side with the old still hold (forward after HOLD_MS, faded while it runs:
           tests/ui-joystick-fade.test.cjs, ui-joystick-vanish.test.cjs); where the thumb lands and where the companion is decide:
           - a press on the MIDDLE of the stick (centred(): the inner CENTRE_K of its radius, the dashed well round the knob, 21 of
             30 px) while the companion rests at home (no controller mode, not flying / in a world / in the galaxy / away), held
             LONG_MS (the app's long press, misty-turn.js K.LONG_MS) within DRIFT px (misty-turn.js K.TAP_PX): every bubble opens;
           - a press on the RIM (the stick tilted, forward or to a side), or any press while she is out: the old hold, as before;
           - Calm mode (galaxy-still-core navOff, html.cm-nav: the joystick stays as the open-all control, dragging is inert): any press.
           A drift past DRIFT px cancels it (then it is a drag); lift, cancel, lost capture, blur, a hidden page and pagehide clear
           its timer. tests/ui-joystick-open-all.test.cjs */
        LONG_MS: 520, DRIFT: 10, CENTRE_K: 0.7,
        /* p = { x, y } in screen px, r = the joystick's box (getBoundingClientRect, so a scaled Home scales the middle too).
           No box to measure: the middle. */
        centred(p, r) {
            if (!p || !r || !(+r.width > 0) || !(+r.height > 0)) return true;
            const R = Math.min(+r.width, +r.height) / 2;
            return Math.hypot(+p.x - (+r.left + r.width / 2), +p.y - (+r.top + r.height / 2)) <= A.CENTRE_K * R;
        },
        /* mode = the controller's mode, calmNav = Calm turned navigation off, centred = centred() (not given: the middle),
           out = the page says she is out (flying() classes or wh-away) */
        longArmed(mode, calmNav, centred, out) { return !!calmNav || (!mode && !out && centred !== false); },
        press(held, moved) { return (+moved || 0) > A.DRIFT ? 'drag' : (+held || 0) >= A.LONG_MS ? 'long' : 'tap'; }
    };
    if (typeof module === 'object' && module.exports) module.exports = A;
    if (root) root.LowiPadAnchor = A;
})(typeof window !== 'undefined' ? window : null);
(function () {
    'use strict';
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    const W = window, D = document, H = D.documentElement;
    if (W.LowiPad) return;
    const lang = () => { try { return ((W.LowiLang && W.LowiLang.get && W.LowiLang.get()) || H.lang || 'de').slice(0, 2); } catch (e) { return 'de'; } };
    const T = (en, de, es) => ({ de, es })[lang()] || en;
    const HINT_KEY = 'lowi.pad.hint';
    if (!D.getElementById('mpCss')) {
        const me = D.currentScript || D.querySelector('script[src*="misty-pad.js"]'), l = D.createElement('link'); l.id = 'mpCss'; l.rel = 'stylesheet';
        l.href = me && me.getAttribute('src') ? me.getAttribute('src').replace('misty-pad.js', 'misty-pad.css') : 'misty-pad.css';
        D.head.appendChild(l);
    }
    const ICON = {
        drive: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l2.4 2.6M12 3.5L9.6 6.1M12 20.5l2.4-2.6M12 20.5l-2.4-2.6M3.5 12l2.6-2.4M3.5 12l2.6 2.4M20.5 12l-2.6-2.4M20.5 12l-2.6 2.4"/><circle cx="12" cy="12" r="2.6"/></svg>',
        auto: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 12c-2.2-3-6.6-3-6.6 0s4.4 3 6.6 0 6.6-3 6.6 0-4.4 3-6.6 0z"/><circle cx="18.6" cy="12" r="1.3" class="mp-dot"/></svg>',
        sleepy: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9h5l-5 6h5M13 6h4l-4 4.5h4"/></svg>'
    };
    const st = { el: null, knob: null, chip: null, mode: '', id: null, x0: 0, y0: 0, moved: false, lastUp: 0, taps: 0, holdT: 0, backT: 0, thr: 0, downT: 0, ignoreDbl: 0, chipT: 0, enT: 0, tier: '', value: 0, R: 22, hinted: false, fade: false, gone: false, goneT: 0, longT: 0, longFired: false, eatUntil: 0, eatDone: false };
    const VANISH_MS = 1500; /* steering this long without a break: the joystick is gone (Oct 19) */
    const EAT_MS = 450;     /* after a hold that opened the bubbles: how long the one click its lift makes is waited for */
    const wh = () => W.LowiWorldHome && W.LowiWorldHome.pad ? W.LowiWorldHome : null;
    function send(cmd) { const w = wh(); if (!w) return null; try { return w.pad(cmd); } catch (e) { return null; } }
    function low() { return st.tier === 'weak' || st.tier === 'tired'; }
    /* Calm mode level 1+ (galaxy-still.js): navigation is off, the joystick only opens all bubbles */
    function calmNav() { return H.classList.contains('cm-nav'); }
    /* she is out without a controller mode (a World map trip, inside a world, out in the galaxy): a still press flies, as before */
    function outNow() { const P = W.LowiPadAnchor; return H.classList.contains('wh-away') || !!(P && P.flying('', c => H.classList.contains(c))); }
    function longCancel() { if (st.longT) { clearTimeout(st.longT); st.longT = 0; } if (st.el) st.el.classList.remove('mp-longing'); }
    /* the lift of a hold that opened the bubbles makes one click (iOS even after a long press). The bubbles' backdrop is on top by
       then and would fold them again at once, so that click is eaten: on touch by cancelling its touchend (then no click comes and
       nothing is waited for), with a mouse or pen by eating the one click that follows within EAT_MS (window, capture phase). */
    function eating() { return !!st.eatUntil && performance.now() < st.eatUntil; }
    W.addEventListener('click', e => {
        if (!eating()) return;
        st.eatUntil = 0;
        e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation();
    }, true);
    function longFire() {
        st.longT = 0; if (st.el) st.el.classList.remove('mp-longing');
        if (st.id == null || st.moved) return;
        const R = W.LowiBloomRing; let ok = false;
        try { ok = !!(R && R.toggleAll && R.toggleAll()); } catch (e) { ok = false; }
        if (!ok) return;
        st.longFired = true; clearTimeout(st.holdT); if (st.thr) thrust(0);
        try { navigator.vibrate && navigator.vibrate(10); } catch (e) { }
    }

    function build() {
        const hud = D.getElementById('whHud'); if (!hud) return null;
        let b = D.getElementById('whPad');
        if (!b) {
            b = D.createElement('button'); b.type = 'button'; b.id = 'whPad'; b.className = 'wh-pad no-page-swipe'; b.setAttribute('data-noi18n', '');
            b.innerHTML = '<i class="mp-ring" aria-hidden="true"></i><i class="mp-well" aria-hidden="true"></i><span class="mp-knob" aria-hidden="true"></span>';
            wire(b);
        }
        let c = D.getElementById('whPadChip');
        if (!c) { c = D.createElement('span'); c.id = 'whPadChip'; c.className = 'wh-pad-chip'; c.setAttribute('aria-live', 'polite'); c.setAttribute('data-noi18n', ''); }
        hud.appendChild(b); hud.appendChild(c);
        st.el = b; st.knob = b.querySelector('.mp-knob'); st.chip = c; st.fade = b.classList.contains('mp-steer'); st.gone = b.classList.contains('mp-gone');
        delete b.dataset.icon; paint(); energy(true);
        return b;
    }
    /* Oct 19 (aura-rename task): the lines say the user's companion's own name, not always "Misty" */
    function nm(t) { try { const B = window.LowiBirthCompanion; return B && B.withName ? B.withName(t) : t; } catch (e) { return t; } }
    function label() { return nm(label0()); }
    function label0() {
        if (st.mode === 'auto') return low() ? T('Autopilot, Misty is drifting sleepily. Tap to steer', 'Autopilot, Misty treibt m\u00fcde. Tippen zum Steuern', 'Piloto autom\u00e1tico, Misty flota con sue\u00f1o. Toca para dirigir') : T('Autopilot, Misty flies on its own. Tap to steer', 'Autopilot, Misty fliegt allein. Tippen zum Steuern', 'Piloto autom\u00e1tico, Misty vuela por su cuenta. Toca para dirigir');
        return T('Controller: drag to fly Misty, hold the middle to open all bubbles, while flying hold the middle to go forward, tap then hold to go back, three taps for autopilot. While you hold it, double tap the world with another finger to shoot energy', 'Steuerung: ziehen, um Misty zu fliegen, Mitte halten \u00f6ffnet alle Bubbles, im Flug Mitte halten f\u00fcr vorw\u00e4rts, tippen und halten f\u00fcr r\u00fcckw\u00e4rts, dreimal tippen f\u00fcr Autopilot. W\u00e4hrend du sie h\u00e4ltst, mit einem anderen Finger zweimal auf die Welt tippen f\u00fcr einen Energiesto\u00df', 'Control: arrastra para volar con Misty, mant\u00e9n el centro para abrir todas las burbujas, en vuelo mant\u00e9n el centro para avanzar, toca y mant\u00e9n para retroceder, tres toques para piloto autom\u00e1tico. Mientras lo mantienes, toca dos veces el mundo con otro dedo para disparar energ\u00eda');
    }
    function paint() {
        const b = st.el; if (!b) return;
        const icon = st.mode === 'auto' ? (low() ? 'sleepy' : 'auto') : 'drive';
        if (b.dataset.icon !== icon) { b.dataset.icon = icon; st.knob.innerHTML = ICON[icon]; }
        b.dataset.mode = st.mode || 'idle';
        b.setAttribute('aria-pressed', st.mode === 'auto' ? 'true' : 'false');
        b.setAttribute('aria-label', label());
    }
    function autoText() { return low() ? T('Autopilot \u00b7 sleepy', 'Autopilot \u00b7 m\u00fcde', 'Autom\u00e1tico \u00b7 con sue\u00f1o') : T('Autopilot', 'Autopilot', 'Autom\u00e1tico'); }
    function chip(text, ms) {
        const c = st.chip; if (!c) return;
        clearTimeout(st.chipT);
        if (!text) { c.classList.remove('on'); return; }
        c.textContent = text; c.classList.add('on');
        if (ms) st.chipT = setTimeout(() => { if (st.mode === 'auto') chip(autoText()); else c.classList.remove('on'); }, ms);
    }
    /* the energy ring: same energy as Misty's face, flight and trips (sun-meter.js) */
    function energy(force) {
        let en = null; try { en = W.LowiSun && W.LowiSun.energyNow && W.LowiSun.energyNow(); } catch (e) { }
        const v = en ? Math.max(0, Math.min(1, +en.value || 0)) : 0.6, tier = en ? en.tier : 'ok';
        if (!force && v === st.value && tier === st.tier) return;
        const was = st.tier; st.value = v; st.tier = tier;
        if (st.el) { st.el.style.setProperty('--mp-en', v.toFixed(3)); st.el.dataset.tier = tier; }
        if (was !== tier) { paint(); if (st.mode === 'auto') chip(autoText()); }
    }
    function setMode(m, quiet) {
        if (m === st.mode) return;
        st.mode = m;
        send({ mode: m, vx: 0, vy: 0 });
        paint();
        if (quiet) return;
        if (m === 'auto') chip(autoText());
        else if (m === 'drive') chip(T('You steer', 'Du steuerst', 'T\u00fa diriges'), 1400);
        else chip('');
    }
    /* the controller is the one place adventures start and stop (no extra button on Today): autopilot you chose = adventure */
    function userMode(m) {
        setMode(m);
        const A = W.LowiAdventure; if (!A) return;
        try { if (m === 'auto') A.start(); else if (A.on) A.stop('abort'); } catch (e) { }
    }
    /* Oct 18 (Emmanuel, Home handoff "Joystick": fades while you steer but keeps working, comes back afterwards): while a finger
       actively steers (a drag past the dead zone, or the forward / back hold) the controller turns see-through (.mp-steer,
       misty-pad.css) and keeps taking input. Lifting, a cancelled or lost pointer, the app hidden or the window blurred bring it
       back. A tap, the keyboard (focus stays visible) and the back burst after the finger is gone never fade it. Look only.
       Written only when it changes (compared with the last written value). tests/ui-joystick-fade.test.cjs */
    function fade(on) {
        on = !!(on && st.el);
        if (st.fade === on) return;
        st.fade = on; if (st.el) st.el.classList.toggle('mp-steer', on);
        clearTimeout(st.goneT); st.goneT = 0;
        if (on) st.goneT = setTimeout(() => { st.goneT = 0; gone(st.fade && st.id != null); }, VANISH_MS); else gone(false);
    }
    /* Oct 19 (Emmanuel: "And also with it disappearing"): after VANISH_MS of steering without a break the see-through joystick is
       gone completely (.mp-gone, opacity 0, misty-pad.css). It stays under the finger and keeps steering; everything that ends
       steering (fade(false)) brings it back at once. Written only when it changes. tests/ui-joystick-vanish.test.cjs */
    function gone(on) {
        on = !!(on && st.el);
        if (st.gone === on) return;
        st.gone = on; if (st.el) st.el.classList.toggle('mp-gone', on);
    }
    function knob(dx, dy) { if (st.knob) st.knob.style.transform = dx || dy ? 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px)' : ''; }
    function steer(dx, dy) {
        const R = st.R, d = Math.hypot(dx, dy), k = d > R ? R / d : 1, kx = dx * k, ky = dy * k;
        knob(kx, ky);
        let vx = kx / R, vy = -ky / R; const m = Math.hypot(vx, vy);
        if (m < 0.14) { vx = vy = 0; } else { const s = (m - 0.14) / 0.86 / m; vx *= s; vy *= s; }
        send({ vx, vy });
    }
    /* misty-turn: forward / back while the controller is held (misty-turn.js flies her along her heading) */
    const MT = () => W.LowiMistyTurn || null;
    function thrust(v) {
        st.thr = v; const t = MT(); try { if (t && t.thrust) t.thrust(v); } catch (e) { }
        if (st.el) { st.el.classList.toggle('mp-fwd', v > 0); st.el.classList.toggle('mp-back', v < 0); }
    }
    function startHold(v) {
        if (st.mode !== 'drive') setMode('drive', true);
        try { if (W.LowiAdventure && W.LowiAdventure.on) W.LowiAdventure.stop('steer'); } catch (e) { }
        thrust(v); hintDone(); if (st.id != null) fade(true);
        try { navigator.vibrate && navigator.vibrate(10); } catch (e) { }
        chip(v > 0 ? T('Forward', 'Vorw\u00e4rts', 'Adelante') : T('Backwards', 'R\u00fcckw\u00e4rts', 'Atr\u00e1s'), 1200);
    }
    /* misty-turn: double tap = a short reverse (BACK_MS); any new touch on the controller ends it */
    function backBurst() {
        const ms = (W.LowiMistyTurn && W.LowiMistyTurn.core ? W.LowiMistyTurn.core.K.BACK_MS : 1200);
        startHold(-1); clearTimeout(st.backT);
        st.backT = setTimeout(() => { if (st.id == null && st.thr < 0) thrust(0); }, ms);
    }
    function hintDone() { try { localStorage.setItem(HINT_KEY, '1'); } catch (e) { } }
    /* is Home clear for the one-time hint? (setup, sign-in gate, starter questions, any sheet or dialog, the tour: not yet) */
    function hintNow() {
        let seen = false, busy = false, tour = false;
        try { seen = !!localStorage.getItem(HINT_KEY); } catch (e) { }
        try {
            const LT = W.LowiTutorial;
            if (LT && LT.busyBy) busy = !!LT.busyBy();
            else busy = H.classList.contains('gate-up') || H.classList.contains('gate-boot') || !!D.querySelector('#r2ob, .hs-ivov.on, .r2-ov.on');
            tour = !!(LT && LT.isOn && LT.isOn()) || !!D.querySelector('#ltTour:not(.lt-held)');
        } catch (e) { }
        const A = W.LowiPadAnchor;
        const c = { live: H.classList.contains('wh-world-live'), home: H.classList.contains('wh-home'), seen, busy, tour, mode: st.mode };
        return A && A.hint ? A.hint(c) : (seen ? 'never' : (c.live && c.home && !busy && !tour && !st.mode ? 'show' : 'wait'));
    }
    function wire(b) {
        /* the world (look-around drag, pinch, taps on places) and the tab pager never see a touch that starts here */
        ['touchstart', 'mousedown'].forEach(n => b.addEventListener(n, e => e.stopPropagation(), { passive: true }));
        b.addEventListener('pointerdown', e => {
            if (e.button != null && e.button !== 0) return;
            e.stopPropagation(); e.preventDefault();
            st.id = e.pointerId; st.x0 = e.clientX; st.y0 = e.clientY; st.moved = false;
            try { b.setPointerCapture(e.pointerId); } catch (er) { }
            b.classList.add('mp-down');
            /* autopilot: any touch hands control back to you (and that touch never counts towards the taps) */
            const t0 = performance.now(); st.downT = t0;
            longCancel(); st.longFired = false; st.eatUntil = 0; st.eatDone = false;
            const PA0 = W.LowiPadAnchor;
            let box = null; try { box = b.getBoundingClientRect(); } catch (er) { }
            if (PA0 && PA0.longArmed(st.mode, calmNav(), PA0.centred({ x: e.clientX, y: e.clientY }, box), outNow())) {
                /* the middle at home, or Calm: a still hold opens all bubbles; it never starts the forward / back hold
                   (a new touch still ends a back burst, as below) */
                clearTimeout(st.holdT); clearTimeout(st.backT); if (st.thr < 0) thrust(0);
                b.classList.add('mp-longing'); const lid = e.pointerId;
                st.longT = setTimeout(() => { if (st.id === lid) longFire(); else longCancel(); }, PA0.LONG_MS);
                return;
            }
            if (st.mode === 'auto') { st.ignoreDbl = t0 + 450; userMode('drive'); }
            /* misty-turn: held still in the middle = straight ahead; right after a tap = back */
            clearTimeout(st.holdT); clearTimeout(st.backT); if (st.thr < 0 && st.id === e.pointerId) thrust(0);
            const dir = t0 < st.ignoreDbl ? 1 : (W.LowiMistyTurn && W.LowiMistyTurn.core ? W.LowiMistyTurn.core.holdDir(st.lastUp, t0) : 1), id = e.pointerId;
            st.holdT = setTimeout(() => { if (st.id === id && !st.moved && !st.thr) startHold(dir); }, (W.LowiMistyTurn && W.LowiMistyTurn.core ? W.LowiMistyTurn.core.K.HOLD_MS : 280));
        });
        b.addEventListener('pointermove', e => {
            if (e.pointerId !== st.id) return;
            e.stopPropagation(); if (e.cancelable) e.preventDefault();
            const dx = e.clientX - st.x0, dy = e.clientY - st.y0;
            if (st.longFired) return; /* the hold opened the bubbles: the rest of this press does nothing */
            /* the long press waits: a still thumb may wobble up to DRIFT px; past it the long press is off and this is a drag */
            if (st.longT) { if (W.LowiPadAnchor.press(0, Math.hypot(dx, dy)) !== 'drag') return; longCancel(); }
            if (calmNav()) { if (Math.hypot(dx, dy) >= 6) st.moved = true; return; } /* navigation off: dragging is inert */
            if (!st.moved && Math.hypot(dx, dy) < 6) return;
            if (!st.moved) { st.moved = true; clearTimeout(st.holdT); if (st.mode !== 'drive') setMode('drive'); hintDone(); }
            fade(true); steer(dx, dy);
        }, { passive: false });
        const up = e => {
            if (e.pointerId !== st.id) return;
            e.stopPropagation();
            st.id = null; fade(false); b.classList.remove('mp-down'); knob(0, 0); clearTimeout(st.holdT); longCancel();
            if (st.longFired || calmNav()) { /* the hold opened the bubbles / Calm: no tap actions */
                if (st.longFired && !st.eatDone) st.eatUntil = performance.now() + EAT_MS; /* its click: eating() */
                st.longFired = false; st.lastUp = 0; st.taps = 0; if (st.thr) thrust(0); return;
            }
            send({ vx: 0, vy: 0 });
            const held = !!st.thr; if (held) thrust(0);
            if (held || st.moved || e.type === 'pointercancel') { st.lastUp = 0; st.taps = 0; return; }
            const now = performance.now();
            if (now < st.ignoreDbl) { st.lastUp = 0; st.taps = 0; return; }
            st.taps = now - st.lastUp < 340 ? st.taps + 1 : 1; st.lastUp = now;
            /* three quick taps: autopilot on / off (two taps are the start of the back hold) */
            if (st.taps >= 3) { st.lastUp = 0; st.taps = 0; userMode(st.mode === 'auto' ? 'drive' : 'auto'); hintDone(); return; }
            /* one tap on a resting controller, or two taps and no hold: a short how-to */
            const n = st.taps;
            setTimeout(() => {
                if (st.lastUp !== now || st.id != null) return;
                if (n === 1 && !st.mode) chip(T('Drag to fly \u00b7 hold: all bubbles \u00b7 2 taps: back \u00b7 3 taps: autopilot', 'Ziehen zum Fliegen \u00b7 halten: alle Bubbles \u00b7 2\u00d7: zur\u00fcck \u00b7 3\u00d7: Autopilot', 'Arrastra para volar \u00b7 mant\u00e9n: todas las burbujas \u00b7 2 toques: atr\u00e1s \u00b7 3: autom\u00e1tico'), 2600);
                /* misty-turn: a plain double tap = she backs up for a moment (tap, then hold = keep backing up) */
                else if (n === 2) backBurst();
            }, 360);
        };
        b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
        b.addEventListener('lostpointercapture', e => { if (e.pointerId === st.id) up({ pointerId: e.pointerId, type: 'pointercancel', stopPropagation() { } }); });
        /* the touch that ends a hold that opened the bubbles makes no click (see eating()); touchend comes before or after pointerup */
        b.addEventListener('touchend', e => { if ((st.longFired || eating()) && e.cancelable) { e.preventDefault(); st.eatUntil = 0; st.eatDone = true; } }, { passive: false });
        /* the app hidden or left: nothing that is still pending starts in the background (the long press, the forward / back hold,
           a double tap's back burst); leaving (pagehide, maybe into the back-forward cache) also ends the press itself */
        const drop = () => { longCancel(); clearTimeout(st.holdT); st.lastUp = 0; st.taps = 0; };
        D.addEventListener('visibilitychange', () => { if (D.hidden) { drop(); fade(false); if (st.thr) thrust(0); } });
        W.addEventListener('pagehide', () => { if (st.id != null) up({ pointerId: st.id, type: 'pointercancel', stopPropagation() { } }); drop(); fade(false); if (st.thr) thrust(0); });
        b.addEventListener('click', e => { e.stopPropagation(); e.preventDefault(); });
        b.addEventListener('dblclick', e => { e.stopPropagation(); e.preventDefault(); });
        b.addEventListener('contextmenu', e => e.preventDefault());
        /* keyboard: Enter / Space toggles autopilot, arrow keys steer, W / S hold = forward / back */
        const keys = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
        b.addEventListener('keydown', e => {
            if (calmNav()) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); try { W.LowiBloomRing && W.LowiBloomRing.toggleAll && W.LowiBloomRing.toggleAll(); } catch (er) { } } return; }
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); userMode(st.mode === 'auto' ? 'drive' : 'auto'); return; }
            const fk = e.key === 'w' || e.key === 'W' ? 1 : e.key === 's' || e.key === 'S' ? -1 : 0;
            if (fk) { e.preventDefault(); if (st.thr !== fk) startHold(fk); return; }
            const k = keys[e.key]; if (!k) return; e.preventDefault();
            if (st.mode !== 'drive') setMode('drive', true);
            send({ vx: k[0], vy: k[1] });
        });
        b.addEventListener('keyup', e => { if (keys[e.key]) send({ vx: 0, vy: 0 }); if (/^[wWsS]$/.test(e.key) && st.thr) thrust(0); });
    }

    /* while Misty is out on the controller her cell is empty: tapping it calls her home (no petting an empty cell) */
    function callHome(e) {
        if (!st.mode || !H.classList.contains('wh-padfly')) return;
        const t = e.target; if (!t || !t.closest || !t.closest('#spBubble')) return;
        e.stopPropagation(); if (e.cancelable) e.preventDefault();
        if (e.type === 'pointerdown') { const A = W.LowiAdventure; let rec = false; if (A && A.on) { try { A.stop('recall'); rec = true; } catch (er) { } } if (!rec) setMode('home', true); chip(nm(T('Misty is flying home', 'Misty fliegt nach Hause', 'Misty vuelve a casa')), 1600) /* BH-045 */; }
    }
    ['pointerdown', 'click'].forEach(n => D.addEventListener(n, callHome, true));
    W.addEventListener('blur', () => { longCancel(); fade(false); }); /* the window lost focus: the joystick comes back (a finger still moving fades it again) */
    /* BH-004: a language switch without a reload repaints the joystick's VoiceOver label and the autopilot chip */
    W.addEventListener('lowi:companion', () => paint()); /* Oct 19: a rename shows in the controller's label */
    W.addEventListener('lowi:lang', () => { paint(); if (st.mode === 'auto' && st.chip && st.chip.classList.contains('on')) chip(autoText()); });
    W.addEventListener('lowi:pad', e => { const m = e.detail ? e.detail.mode : null; if (m != null && m !== st.mode) { st.mode = m; paint(); if (!m) chip(''); } });

    /* placement: centred above Today, clear of Sound, VR, World map, Kometa's gift, fasting and water.
       Oct 17 (E-man): that spot is measured only while Misty rests at home; while she is out it is a fixed screen point
       (LowiPadAnchor above), so the controller never wanders with her, the camera, the zoom or the faded bubbles. */
    const PA = W.LowiPadAnchor;
    let spot = null, resizeT = -1e9;
    function place() {
        const b = st.el, hud = D.getElementById('whHud'); if (!b || !hud || !PA) return;
        const hr = hud.getBoundingClientRect(); if (!hr.height || !hr.width) return;
        const today = hud.querySelector('.wh-todaybtn'), tr = today ? today.getBoundingClientRect() : null;
        const size = b.offsetWidth || 60, gap = innerHeight < 700 ? 10 : 14;
        const fly = PA.flying(st.mode, c => H.classList.contains(c));
        const tb = parseFloat(H.style.getPropertyValue('--wh-tb')) || 0;
        const p = PA.pick(spot, { vw: innerWidth, vh: innerHeight, size, flying: fly, settling: performance.now() - resizeT < PA.SETTLE_MS,
            today: tr && tr.width ? { cx: tr.left + tr.width / 2, top: tr.top } : null, gap, hud: { left: hr.left, right: hr.right, bottom: hr.bottom }, tb });
        if (!p) return;
        spot = p; { const an = p.held ? 'held' : 'home'; if (b.dataset.anchor !== an) b.dataset.anchor = an; } /* Oct 18 game-perf: every 500 ms, write only on change */
        const c = PA.css(p, hr), bottom = c.bottom, left = c.left;
        if (b.style.bottom !== bottom + 'px') b.style.bottom = bottom + 'px';
        if (b.style.left !== left + 'px') b.style.left = left + 'px';
        if (st.chip) { const cb = (bottom + size + 8) + 'px', cl = left + 'px'; if (st.chip.style.bottom !== cb) st.chip.style.bottom = cb; if (st.chip.style.left !== cl) st.chip.style.left = cl; }
    }
    function tick() {
        const hud = D.getElementById('whHud');
        if (hud && (!st.el || !st.el.isConnected || st.el.parentNode !== hud)) build();
        if (!st.el) return;
        if (st.fade && st.id == null) fade(false); /* never left faded without a finger on it */
        place();
        const now = Date.now(); if (now - st.enT > 2000) { st.enT = now; energy(); }
        /* the world can end a flight itself (she floated home): keep the controller in step */
        const s = send(null); if (s && s.mode !== st.mode && st.id == null) { st.mode = s.mode; paint(); if (!s.mode) chip(''); }
        if (!st.hinted) {
            const h = hintNow();
            if (h === 'never') st.hinted = true;
            else if (h === 'show') {
                st.hinted = true;
                /* still clear 2.5 s later? then show it and mark it seen; covered again (setup, a sheet, the tour)? try again later */
                setTimeout(() => { if (hintNow() !== 'show') { st.hinted = false; return; } chip(nm(T('New: drag here to fly Misty', 'Neu: hier ziehen, um mit Misty zu fliegen', 'Nuevo: arrastra aqu\u00ed para volar con Misty')), 5200); hintDone(); }, 2500);
            }
        }
    }
    setInterval(tick, 500);
    /* a new screen size (turning the phone, iPad split view) measures the spot again, once it has settled */
    const resized = () => { resizeT = performance.now(); setTimeout(place, 60); setTimeout(place, PA ? PA.SETTLE_MS - 100 : 600); };
    W.addEventListener('resize', resized);
    W.addEventListener('orientationchange', resized);
    if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', tick); else tick();
    /* Oct 17 energy shot (misty-turn.js): a short word on the controller when it fires, heals a world or is still charging */
    let shotSaid = 0;
    W.addEventListener('lowi:misty-shot', e => {
        const d = e.detail || {}, t = Date.now();
        if (!d.ok) { if (d.why === 'cooldown' && t - shotSaid > 1500) { shotSaid = t; chip(T('Energy is charging', 'Energie l\u00e4dt', 'La energ\u00eda se est\u00e1 cargando'), 1000); } return; }
        shotSaid = t;
        chip(d.healed > 0 ? T('Energy shot \u00b7 the world heals', 'Energiesto\u00df \u00b7 die Welt heilt', 'Disparo de energ\u00eda \u00b7 el mundo sana') : T('Energy shot', 'Energiesto\u00df', 'Disparo de energ\u00eda'), 1100);
    });
    W.LowiPad = { state: () => Object.assign({ pad: st.mode, tier: st.tier, energy: +st.value.toFixed(2), held: st.id != null, faded: st.fade, gone: st.gone }, send(null) || {}), mode: m => setMode(m), steer: (vx, vy) => send({ vx, vy }), thrust: v => (v ? startHold(v > 0 ? 1 : -1) : thrust(0)),
        /* a finger is on the controller right now (dragging or held still): body-world-3d.js turns a double tap into the energy shot */
        held: () => st.id != null,
        /* 4 Dec 2026 (Emmanuel: "when you want to move, you simply touch the companion ... keep holding it, and then you move the
           companion around"): the joystick bubble is gone from Home; a drag that starts on Misty steers her (misty-turn.js calls
           drag(dx, dy) with the finger's offset from where it landed, dragEnd() on lift). Same drive mode and speed curve as the stick,
           over a finger-sized radius (DRAG_R px) instead of the stick's 22 px. */
        drag: (dx, dy) => {
            st.mDrag = true;
            if (st.mode === 'auto') userMode('drive'); else if (st.mode !== 'drive') setMode('drive', true);
            hintDone();
            const R = 64, d = Math.hypot(dx, dy), k = d > R ? R / d : 1;
            let vx = dx * k / R, vy = -dy * k / R; const m = Math.hypot(vx, vy);
            if (m < 0.14) { vx = vy = 0; } else { const s = (m - 0.14) / 0.86 / m; vx *= s; vy *= s; }
            return send({ vx, vy });
        },
        dragEnd: () => { st.mDrag = false; return send({ vx: 0, vy: 0 }); } };
})();
