/* LOWiSPIKE day-night atmosphere (Oct 15, 2026). E-man: "Not just a light or dark click, a scale like the volume,
   like controlling the world in a timelapse: morning mists, sunnier, golden hour, bluish mists, night stars."
   - Look & Ton: the old Night / Cloud / Sunrise card becomes "Day & night": quick Day | Night | Auto buttons and a
     volume-style slider over the whole timelapse. Dragging repaints the sky every frame (no snapping).
   - Top bar moon/sun button: one tap Day <-> Night (top-bar.js asks LowiAtmos.quick when it is here).
   - The sky: the base gradient is painted on #app (also restored in <head> before first paint), #atmSky (first
     child of #app, before #wxSky) adds sun/moon glow, mist bands and stars. In a manual look only the weather's
     time-of-day pieces (.wx-tint/.wx-orb/.wx-stars) step aside; clouds, rain, fog, frost and #ssnSky stay.
   - UI theme: lowi.theme is kept in sync (manual p < THRESH -> light, else dark; Auto -> 'sunrise', the old automatic,
     untouched). A change of lowi.theme from anywhere else wins and the slider follows (reconcile in the core).
   - 3D hub: haze + light lerp toward the chosen time of day after season.js, hub only, same renderer.
   Reduced motion: no twinkle, no mist drift. Pure maths lives in atmosphere-core.js. */
(function () {
    'use strict';
    if (window.LowiAtmos) return;
    const H = document.documentElement, C = window.LowiAtmosCore;
    if (!C) return;
    const RM = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
    const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }, del(k) { try { localStorage.removeItem(k); } catch (e) {} } };
    const lang = () => { const l = (H.lang || ls.get('lowispike.lang') || 'en').slice(0, 2); return C.LANGS.includes(l) ? l : 'en'; };
    const wnm = s => { try { const B = (typeof window !== 'undefined' ? window : globalThis).LowiBirthCompanion; return s && B && B.withName ? B.withName(s) : s; } catch (e) { return s; } }; /* BH-045: the user's own companion name, never the default "Misty" */
    const W = k => wnm(C.word(k, lang()));
    const R2 = () => window.LowiR2;

    (function css() {
        if (document.querySelector('link[data-atm-css]')) return;
        const base = (document.querySelector('script[src*="atmosphere.js"]') || {}).src || '';
        const l = document.createElement('link'); l.rel = 'stylesheet'; l.setAttribute('data-atm-css', '');
        l.href = base ? base.replace(/atmosphere\.js(\?.*)?$/, 'atmosphere.css$1') : 'atmosphere.css';
        document.head.appendChild(l);
    })();

    let state = C.reconcile(C.parse(ls.get(C.KEY), ls.get('lowi.theme')), ls.get('lowi.theme'));
    let busy = false, painted = null, raf = 0, pendingP = null;

    /* ---------- painting ---------- */
    /* the ground behind the boxes, for this page and (through storage) for the Studio's own page; the head paints it before anything else */
    function paintGround() {
        const TB = window.LowiTrueBlack, black = !TB || TB.kind() === 'black', c = C.ground(shownP(), black);
        if (H.style.getPropertyValue('--gr') !== c) H.style.setProperty('--gr', c);
        if (ls.get(C.GR_KEY) !== c) ls.set(C.GR_KEY, c);
        const m = document.querySelector('meta[name="theme-color"]'); if (m && m.getAttribute('content') !== c) m.setAttribute('content', c);
    }
    const VAR_NAMES = Object.keys(C.vars(0));
    function paint(p) {
        const v = C.vars(p);
        for (const k of VAR_NAMES) H.style.setProperty(k, v[k]);
        H.setAttribute('data-atm', 'manual');
        const k = C.look(p);
        H.setAttribute('data-atm-stars', k.star > 0.02 ? '1' : '0');
        H.setAttribute('data-atm-mist', k.mistA > 0.03 ? '1' : '0');
        H.setAttribute('data-atm-mark', k.mark);
        painted = k.p;
        setTheme(k.theme);
        paintGround();
        updateUI();
    }
    function unpaint() {
        for (const k of VAR_NAMES) H.style.removeProperty(k);
        ['data-atm', 'data-atm-stars', 'data-atm-mist', 'data-atm-mark'].forEach(a => H.removeAttribute(a));
        painted = null;
    }
    function setTheme(t) {
        const r = R2();
        if (!r || !r.applyTheme) { if (t !== 'sunrise') H.toggleAttribute('data-day', t === 'light'); ls.set('lowi.theme', t); return; }
        if (r.theme() === t && (t === 'sunrise' || H.hasAttribute('data-day') === (t === 'light'))) return;
        busy = true; try { r.applyTheme(t); } finally { busy = false; }
    }
    function save() {
        ls.set(C.KEY, C.serialize(state));
        if (state.mode === 'manual') ls.set(C.CSS_KEY, C.cssText(state.p)); else ls.del(C.CSS_KEY);
    }
    function apply(next, opts) {
        state = next.mode === 'auto' ? { mode: 'auto', p: null } : { mode: 'manual', p: C.clampP(next.p) };
        if (state.mode === 'manual') paint(state.p);
        else { unpaint(); setTheme('sunrise'); paintGround(); updateUI(); }
        if (!opts || opts.save !== false) save();
        try { window.dispatchEvent(new CustomEvent('lowi:atmos', { detail: { mode: state.mode, p: state.p } })); } catch (e) {}
    }
    /* while dragging: paint at most once per frame, save on release */
    function scrub(p) {
        pendingP = p;
        if (raf) return;
        raf = requestAnimationFrame(() => { raf = 0; const q = pendingP; pendingP = null; state = { mode: 'manual', p: C.clampP(q) }; paint(state.p); });
    }

    /* ---------- the Look & Ton card ---------- */
    function ico(n) { const r = R2(); return (r && r.ico && r.ico[n]) || ''; }
    /* Nov 5 2026 (owner: "have the app theme be inside of the time of day and weather ... put it in there logically, like Apple
       would"): in the sheet that Settings opens (.atm-sheet) the same controls sit in three grouped sections with small headers,
       like iOS Settings: Look (Day / Dark / Night / Auto, with one line saying what the choice does), Time of day (the slider),
       World (live weather, world speed). Home's small pop-up keeps the compact card. */
    function quickSeg(label) {
        return '<div class="r2-seg atm-quick" role="group" aria-label="' + label + '">' +
            '<button type="button" data-atm-quick="day">' + ico('sun') + '<span>' + W('day') + '</span></button>' +
            '<button type="button" data-atm-quick="black">' + ico('moon') + '<span>' + W('dark') + '</span></button>' +
            '<button type="button" data-atm-quick="night">' + ico('moon') + '<span>' + W('night') + '</span></button>' +
            '<button type="button" data-atm-quick="auto">' + ico('sunrise') + '<span>' + W('auto') + '</span></button></div>';
    }
    function lookFoot() {
        const TB = window.LowiTrueBlack, nightKind = TB && TB.kind() === 'night';
        if (state.mode === 'auto') return W(nightKind ? 'footAutoNight' : 'footAutoBlack');
        if (state.p !== C.DAY && state.p !== C.NIGHT) return C.markWord(C.look(state.p).mark, lang()) + ': ' + W('footSlider');
        if (C.themeFor(state.p) === 'light') return W('footDay');
        return W(nightKind ? 'footNight' : 'footBlack');
    }
    function groupedHTML() {
        const l = lang();
        const marks = C.MARKS.map(m => '<button type="button" class="atm-mark" data-atm-goto="' + m.p + '">' + C.markWord(m.id, l) + '</button>').join('');
        const sec = (id, head, body, foot) => '<section class="atm-sec" aria-labelledby="atmSec' + id + '"><h3 class="atm-sech" id="atmSec' + id + '">' + head + '</h3><div class="atm-grp">' + body + '</div>' + (foot || '') + '</section>';
        return '<h2 class="atm-title">' + W('sheetTitle') + '</h2>' +
            sec('Look', W('secLook'), quickSeg(W('secLook')), '<small class="atm-foot" data-atm-lookfoot aria-live="polite">' + lookFoot() + '</small>') +
            sec('Time', W('secTime'), '<div class="atm-slider"><div class="atm-now" aria-hidden="true"></div>' +
                '<div class="atm-trackwrap"><div class="atm-track" style="background:' + C.trackGradient() + '"></div>' +
                '<input class="atm-range" type="range" min="0" max="100" step="0.5" aria-label="' + W('slider') + '"></div>' +
                '<div class="atm-marks">' + marks + '</div><small class="atm-autonote">' + W('autoLong') + '</small></div>',
                '<small class="atm-foot">' + W('sub') + '</small>') +
            sec('World', W('secWorld'),
                (window.LowiSky ? '<button type="button" class="wx-toggle atm-wx" role="switch" data-atm-wx aria-checked="' + skyOn() + '"><span><b>' + W('wx') + '</b><small>' + W('wxNote') + '</small></span><i aria-hidden="true"></i></button>' : '') +
                '<div class="atm-speed"><div class="atm-speedhd"><b>' + W('speed') + '</b><output class="atm-spdout">' + speedWord(worldSpeed()) + '</output></div>' +
                '<div class="atm-speedrow"><span aria-hidden="true">🐢</span><input class="atm-spd" type="range" min="0.25" max="3" step="0.05" value="' + worldSpeed() + '" aria-label="' + W('speed') + '"><span aria-hidden="true">🐇</span></div>' +
                '<small class="atm-spdnote">' + W('speedNote') + '</small></div>');
    }
    function cardHTML() {
        const l = lang();
        const marks = C.MARKS.map(m => '<button type="button" class="atm-mark" data-atm-goto="' + m.p + '">' + C.markWord(m.id, l) + '</button>').join('');
        return '<div class="r2-lookrow"><div><b>' + W('title') + '</b><small>' + W('sub') + '</small></div>' +
            '<div class="r2-seg atm-quick" role="group" aria-label="' + W('title') + '">' +
            '<button type="button" data-atm-quick="day">' + ico('sun') + '<span>' + W('day') + '</span></button>' +
            '<button type="button" data-atm-quick="black">' + ico('moon') + '<span>' + W('dark') + '</span></button>' +
            '<button type="button" data-atm-quick="night">' + ico('moon') + '<span>' + W('night') + '</span></button>' +
            '<button type="button" data-atm-quick="auto">' + ico('sunrise') + '<span>' + W('auto') + '</span></button></div></div>' +
            '<div class="atm-slider"><div class="atm-now" aria-hidden="true"></div>' +
            '<div class="atm-trackwrap"><div class="atm-track" style="background:' + C.trackGradient() + '"></div>' +
            '<input class="atm-range" type="range" min="0" max="100" step="0.5" aria-label="' + W('slider') + '"></div>' +
            '<div class="atm-marks">' + marks + '</div><small class="atm-autonote">' + W('autoLong') + '</small></div>' +
            /* Oct 16 (E-man): a speed slider right next to the day-night control: how fast the world moves (Misty keeps her pace) */
            '<div class="atm-speed"><div class="atm-speedhd"><b>' + W('speed') + '</b><output class="atm-spdout">' + speedWord(worldSpeed()) + '</output></div>' +
            '<div class="atm-speedrow"><span aria-hidden="true">🐢</span><input class="atm-spd" type="range" min="0.25" max="3" step="0.05" value="' + worldSpeed() + '" aria-label="' + W('speed') + '"><span aria-hidden="true">🐇</span></div>' +
            '<small class="atm-spdnote">' + W('speedNote') + '</small></div>' +
            /* Nov 5: the live-weather switch lived only in the old Appearance sheet, which has no entry any more; it sits here now */
            (window.LowiSky ? '<button type="button" class="wx-toggle atm-wx" role="switch" data-atm-wx aria-checked="' + skyOn() + '"><span><b>' + W('wx') + '</b><small>' + W('wxNote') + '</small></span><i aria-hidden="true"></i></button>' : '');
    }
    function skyOn() { try { return localStorage.getItem('lowi.sky.off') !== '1'; } catch (e) { return true; } }
    const SPD_KEY = 'lowi.world.speed.v1';
    function worldSpeed() { let v = 1; try { v = +localStorage.getItem(SPD_KEY) || 1; } catch (e) { } return Math.min(3, Math.max(0.25, v)); }
    function speedWord(v) { return (Math.round(v * 100) / 100).toString().replace(/\.?0+$/, '') + '×'; }
    function setSpeed(v) { v = Math.min(3, Math.max(0.25, +v || 1)); if (Math.abs(v - 1) < 0.06) v = 1; window.LowiWorldSpeed = v; try { localStorage.setItem(SPD_KEY, String(v)); } catch (e) { } document.querySelectorAll('.atm-spdout').forEach(o => { o.textContent = speedWord(v); }); }
    try { window.LowiWorldSpeed = worldSpeed(); } catch (e) { }
    function shownP() { return state.mode === 'manual' ? state.p : C.clockP(Date.now()); }
    function updateUI() {
        document.querySelectorAll('[data-atm-card]').forEach(card => {
            const p = shownP(), k = C.look(p), l = lang();
            const r = card.querySelector('.atm-range');
            if (r && document.activeElement !== r && Math.abs(+r.value - p) > 0.01) r.value = String(p);
            if (r) { r.setAttribute('aria-valuetext', C.markWord(k.mark, l)); r.style.setProperty('--fill', p + '%'); }
            const now = card.querySelector('.atm-now'); if (now) { now.textContent = C.markWord(k.mark, l); now.style.setProperty('--x', p + '%'); }
            const blk = window.LowiTrueBlack && window.LowiTrueBlack.kind() === 'black'; /* Nov 5: Dark (true black) vs Night (blue) */
            const q = state.mode === 'auto' ? 'auto' : state.p === C.DAY ? 'day' : state.p === C.NIGHT ? (blk ? 'black' : 'night') : '';
            card.querySelectorAll('[data-atm-quick]').forEach(b => { const on = b.getAttribute('data-atm-quick') === q; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
            card.querySelectorAll('.atm-mark').forEach(b => b.classList.toggle('on', state.mode === 'manual' && b.getAttribute('data-atm-goto') === String(k.mark === 'night' ? C.NIGHT : (C.MARKS.find(m => m.id === k.mark) || {}).p)));
            card.classList.toggle('atm-is-auto', state.mode === 'auto');
            const lf = card.querySelector('[data-atm-lookfoot]'); if (lf) { const t = lookFoot(); if (lf.textContent !== t) lf.textContent = t; }
            const wx = card.querySelector('[data-atm-wx]'); if (wx) { const onWx = skyOn(); wx.setAttribute('aria-checked', String(onWx)); wx.setAttribute('aria-pressed', String(onWx)); }
        });
    }
    function mountCard() {
        document.querySelectorAll('.r2-look:not([data-atm-card])').forEach(card => {
            card.setAttribute('data-atm-card', ''); card.setAttribute('data-noi18n', ''); card.setAttribute('lang', lang());
            const grouped = !!card.closest('.atm-sheet');
            if (grouped) card.classList.add('atm-grouped');
            card.innerHTML = grouped ? groupedHTML() : cardHTML();
            const r = card.querySelector('.atm-range');
            r.addEventListener('input', () => scrub(+r.value));
            r.addEventListener('change', () => { if (raf) { cancelAnimationFrame(raf); raf = 0; } apply({ mode: 'manual', p: +r.value }); });
            const sp = card.querySelector('.atm-spd');
            if (sp) { sp.addEventListener('input', () => setSpeed(+sp.value)); sp.addEventListener('change', () => { setSpeed(+sp.value); sp.value = String(window.LowiWorldSpeed); }); }
        });
        updateUI();
    }
    function toast(k) { const r = R2(); if (r && r.toast) r.toast(W(k)); }
    function quick(which, opts) {
        /* Nov 5 2026: Dark and Night both go to the night stop; Dark is true black, Night the blue night look. The choice is kept
           (lowi.theme.dark), so the top-bar moon, Auto after sunset and the slider's night side use the same one. */
        const TB = window.LowiTrueBlack;
        if ((which === 'black' || which === 'night') && TB) TB.set(which, { byHand: !!(opts && opts.byHand) });
        if (which === 'auto') apply({ mode: 'auto' });
        else apply({ mode: 'manual', p: which === 'day' ? C.DAY : C.NIGHT });
        const nightWord = TB && TB.kind() === 'black' ? 'blackOn' : 'nightOn';
        if (!opts || opts.toast !== false) toast(which === 'auto' ? 'autoOn' : which === 'day' ? 'dayOn' : nightWord);
        updateUI();
    }
    document.addEventListener('click', e => {
        const q = e.target.closest && e.target.closest('[data-atm-quick]');
        if (q) { quick(q.getAttribute('data-atm-quick'), { byHand: true }); return; }
        const wx = e.target.closest && e.target.closest('[data-atm-wx]');
        if (wx && window.LowiSky && typeof window.LowiSky.setEnabled === 'function') { window.LowiSky.setEnabled(!skyOn()); updateUI(); return; }
        const g = e.target.closest && e.target.closest('[data-atm-goto]');
        if (g) apply({ mode: 'manual', p: +g.getAttribute('data-atm-goto') });
    });

    /* ---------- the sky layer ---------- */
    function mountSky() {
        const app = document.getElementById('app');
        if (!app) return;
        let sky = document.getElementById('atmSky');
        if (!sky) {
            sky = document.createElement('div'); sky.id = 'atmSky'; sky.setAttribute('aria-hidden', 'true');
            sky.innerHTML = '<i class="atm-glow"></i><i class="atm-stars"></i><i class="atm-stars atm-stars2"></i><i class="atm-mist atm-mist1"></i><i class="atm-mist atm-mist2"></i>';
        }
        if (app.firstElementChild !== sky) app.insertBefore(sky, app.firstChild);
    }

    /* ---------- something else changed the theme (older switch, Auto timer): follow it ---------- */
    function hookTheme() {
        const r = R2();
        if (!r || !r.applyTheme || r.applyTheme.__atm) return !!(r && r.applyTheme && r.applyTheme.__atm);
        const orig = r.applyTheme;
        const wrapped = function () {
            const out = orig.apply(this, arguments);
            if (!busy) {
                const next = C.reconcile(state, r.theme());
                if (next.mode !== state.mode || next.p !== state.p) apply(next);
                else paintGround();
            }
            return out;
        };
        wrapped.__atm = true; r.applyTheme = wrapped;
        return true;
    }

    /* ---------- 3D hub: haze + light toward the chosen time of day (after season.js) ---------- */
    let hooked3d = false, hazeCol = null, tintCol = null;
    const lightBase = new WeakMap();
    function inRegion(a) { try { return !!(a.hub && a.camera && !a.hub.layers.test(a.camera.layers)); } catch (e) { return false; } }
    function frame3d() {
        const a = window.LowiWorld3D;
        if (!a || !a.scene) return;
        const on = state.mode === 'manual' && !inRegion(a);
        /* the world's own continuous curve (C.world), not the sky's theme-split one, so the hue never snaps.
           Oct 16: while the slider is being dragged/animated, state.p moves in half steps; the world follows it smoothly */
        const k = on ? (C.world ? C.world(smoothP()) : C.look(state.p)) : null;
        const kids = a.scene.children;
        for (let i = 0; i < kids.length; i++) {
            const o = kids[i];
            if (!o || !(o.isHemisphereLight || o.isDirectionalLight || o.isAmbientLight)) continue;
            /* Oct 16: the light itself also takes the time-of-day colour (golden = orange light, blue mist = blue light), so the
               slider swings the whole world's hue, not just the far haze */
            if (on) { if (!o.userData.atmOn) { lightBase.set(o, { i: o.intensity, c: o.color ? o.color.clone() : null }); o.userData.atmOn = true; } const b0 = lightBase.get(o); o.intensity = b0.i * k.light; if (b0.c && o.color && a.THREE) { tintCol = tintCol || new a.THREE.Color(); tintCol.set(k.tint || '#ffffff'); o.color.copy(b0.c).lerp(tintCol, k.tintA || 0); } }
            else if (o.userData.atmOn) { const b0 = lightBase.get(o); o.intensity = b0.i; if (b0.c && o.color) o.color.copy(b0.c); o.userData.atmOn = false; }
        }
        if (!on || !a.THREE) return;
        hazeCol = hazeCol || new a.THREE.Color();
        hazeCol.set(k.haze);
        const bg = a.scene.background, f = a.scene.fog;
        if (bg && bg.isColor) { bg.lerp(hazeCol, k.amt); if (f && f.color) f.color.copy(bg); }
    }
    /* the 3D world eases toward the chosen time over ~1 s (exponential follow), so even a tap on a named stop
       (Day / Night quick buttons) glides like a timelapse instead of cutting */
    let curP = null, lastT = 0;
    function smoothP() {
        const target = state.p == null ? C.DAY : state.p, now = (typeof performance !== 'undefined' ? performance.now() : Date.now());
        if (curP == null) { curP = target; lastT = now; return curP; }
        const dt = Math.min(0.1, Math.max(0, (now - lastT) / 1000)); lastT = now;
        curP += (target - curP) * (1 - Math.exp(-dt * 3.2));
        if (Math.abs(target - curP) < 0.05) curP = target;
        return curP;
    }
    function hook3d() {
        const a = window.LowiWorld3D;
        if (hooked3d || !a || typeof a.onFrame !== 'function') return;
        hooked3d = true;
        a.onFrame(() => { try { frame3d(); } catch (e) {} });
    }

    /* ---------- boot ---------- */
    function tick() {
        mountSky();
        hookTheme();
        hook3d();
        mountCard();
    }
    const API = {
        state: () => ({ mode: state.mode, p: state.p }),
        look: () => (state.mode === 'manual' ? C.look(state.p) : null),
        set: p => apply({ mode: 'manual', p }),
        auto: () => apply({ mode: 'auto' }),
        quick, scrub,
        /* Oct 16: the Day & night adjuster on its own (Oct 17: three taps on the moon/sun button). mountCard fills the .r2-look.
           Oct 17 fix: a closed sheet that never finished leaving (.off) no longer blocks the next one, which is why the menu
           did not appear again. A tap anywhere outside the sheet closes it. */
        openSheet: () => {
            const r = R2(); if (!r || typeof r.sheet !== 'function') return null;
            document.querySelectorAll('.atm-ov.off').forEach(o => o.remove());
            const old = document.querySelector('.atm-ov:not(.off)'); if (old) return old;
            const ov = r.sheet('<div class="atm-sheet" data-noi18n><div class="r2-look"></div></div>', { cls: 'atm-ov cme-sub' });
            mountCard(); updateUI();
            const away = e => {
                if (!ov.isConnected || ov.classList.contains('off')) { document.removeEventListener('pointerdown', away, true); return; }
                const sh = ov.querySelector('.r2-sh');
                if (sh && sh.contains(e.target)) return;
                if (e.target && e.target.closest && e.target.closest('#tbTheme')) return;
                /* 9 Dec 2026 (Back audit): the round Back (bottom-close.js #lwBX) presses this page's own Back; closing here as well made
                   one tap two Backs (Settings closed too, Community went Home) */
                if (e.target && e.target.closest && e.target.closest('#lwBX, .lw-bx')) return;
                document.removeEventListener('pointerdown', away, true);
                try { r.close(ov); } catch (x) { ov.remove(); }
            };
            setTimeout(() => document.addEventListener('pointerdown', away, true), 0);
            return ov;
        },
        isNight: () => (state.mode === 'manual' ? C.themeFor(state.p) === 'dark' : !H.hasAttribute('data-day')),
        clockP: () => C.clockP(Date.now())
    };
    window.LowiAtmos = API;
    function start() {
        tick();
        apply(state, { save: !!C.parse(ls.get(C.KEY), ls.get('lowi.theme')).legacy || ls.get(C.KEY) !== C.serialize(state) });
        let pending = false;
        new MutationObserver(() => { if (pending) return; pending = true; requestAnimationFrame(() => { pending = false; if (!document.getElementById('atmSky') || document.querySelector('.r2-look:not([data-atm-card])')) tick(); else { hookTheme(); hook3d(); } }); })
            .observe(document.body, { childList: true, subtree: true });
        if (RM.addEventListener) RM.addEventListener('change', updateUI);
        setInterval(() => { if (state.mode === 'auto') { paintGround(); updateUI(); } hook3d(); }, 60000);
        document.addEventListener('visibilitychange', () => { if (!document.hidden && state.mode === 'auto') paintGround(); });
        new MutationObserver(() => { document.querySelectorAll('[data-atm-card]').forEach(c => c.removeAttribute('data-atm-card')); mountCard(); }).observe(H, { attributes: true, attributeFilter: ['lang'] });
    }
    if (document.body) start(); else document.addEventListener('DOMContentLoaded', start, { once: true });
})();
