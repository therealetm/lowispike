/* cook-slides.js (1 Jan 2027). The owner: "when you go through the recipe cooking thingy ... image by image by image, like a carousel ...
   like the ones that go viral on Instagram or TikTok, so people feel like they're swiping through a carousel."
   Cooking is one carousel: the dish, what to put out, one slide a step, done. Swipe, or tap Next. Nothing moves by itself.
   - A step that has its own photo (eat-pics.js step()) shows it big, the words stand under it, never on it.
   - A step without one is a slide of words on a colour: big, with the amounts it needs. Never the dish again, never a borrowed picture.
   - Back is one slide back (R2.sheet guard); the X at the top leaves. A timer runs on while you swipe and rings wherever you are.
   The swipe itself is the browser's own (scroll-snap): it follows the finger, can be caught and turned round at any moment.
   window.LowiCook = { open(recipe), slides(recipe), minutes(text), needs(recipe) }   recipe: the one shape of index.html LowiP2 */
(function (root, make) { const o = make(root); if (typeof module === 'object' && module.exports) module.exports = o; if (root && root.document) root.LowiCook = o; })(typeof window !== 'undefined' ? window : null, function (W) {
    'use strict';
    const T = {
        swipe: ['Swipe', 'Wischen', 'Desliza'], go: ["Let's cook", "Los geht's", 'A cocinar'], next: ['Next', 'Weiter', 'Siguiente'], last: ['Done', 'Fertig', 'Listo'],
        out: ['Put this out first', 'Leg das zuerst bereit', 'Ten esto a mano'], step: ['Step {i} of {n}', 'Schritt {i} von {n}', 'Paso {i} de {n}'], steps: ['{n} steps', '{n} Schritte', '{n} pasos'], min: ['{m} min', '{m} Min.', '{m} min'],
        timer: ['Start {m} min', '{m} Min. starten', 'Iniciar {m} min'], stop: ['{t} left. Tap to stop', 'Noch {t}. Tippen zum Stoppen', 'Quedan {t}. Toca para parar'], rang: ["Time's up", 'Die Zeit ist um', 'Se acabó el tiempo'],
        enjoy: ['Enjoy your meal', 'Guten Appetit', 'Buen provecho'], close: ['Stop cooking', 'Kochen beenden', 'Dejar de cocinar'], done: ['Done', 'Fertig', 'Listo']
    };
    const COLS = ['amber', 'green', 'pink', 'blue', 'yellow', 'violet'];
    /* minutes named in a step (the longer one of "5 to 7 minutes"); an hour counts as 60; more than 90 is no timer */
    function minutes(t) {
        const m = /(\d+)(?:\s*(?:[–-]|to|bis|a)\s*(\d+))?\s*min/i.exec(t || ''), h = /(\d+)\s*(?:hours?|stunden?|horas?)\b/i.exec(t || ''), v = m ? +(m[2] || m[1]) : h ? +h[1] * 60 : 0; return v <= 90 ? v : 0;
    }
    const plain = s => String(s || '').toLowerCase().replace(/(salt|salz|sal)\s*(&|and|und|y)\s*(black\s+)?(pepper|pfeffer|pimienta)/g, 'salt');
    /* the words of an ingredient's name that say which one it is ("lean beef mince" -> beef, mince) */
    const ANY = /^(salt|water|wasser|agua|lean|fresh|large|small|plain|added|sugar|free|with|without|powder|sauce|extra|frozen|cooked|ohne|zucker|zusatz|mager\w*|frisch\w*|klein\w*|große?\w*|sin|azúcar|añadid\w*|magr\w*|fresc\w*|pequeñ\w*|grande\w*|salsa|polvo|unsweetened|ungesüß\w*|taste|nach|geschmack|gusto)$/;
    const stems = n => plain(n).replace(/\([^)]*\)/g, ' ').split(',')[0].split(/[^a-zäöüßáéíóúñ]+/).filter(x => x.length > 3 && !ANY.test(x));
    /* which ingredient a step is the first to use: [[index, ...] a step]. Every one stands on one slide only */
    function needs(r) {
        const seen = {}; return (r.steps || []).map(s => { const x = ' ' + plain(s), out = []; (r.ing || []).forEach((g, i) => { if (!g.q || seen[i]) return; if (stems(g.n).some(w => x.search(new RegExp('[^a-zäöüßáéíóúñ]' + w.slice(0, Math.max(4, w.length - 2)))) >= 0)) { seen[i] = 1; out.push(i); } }); return out.slice(0, 4); });
    }
    /* the slides as plain data: what the page draws and what the tests read */
    function slides(r, pics) {
        const P = pics || (W && W.LowiFoodPics), key = r.pk || r.id, n = r.steps.length, need = needs(r), used = {}, one = s => { if (!s || used[s]) return ''; used[s] = 1; return s; }; let c = -1;
        const cover = one(r.img || ''), out = [{ k: 'cover', img: cover }]; if ((r.ing || []).length) out.push({ k: 'out', col: 'teal' });
        r.steps.forEach((s, i) => { const img = one(P && P.step ? P.step(key, i, n) : ''); out.push({ k: 'step', i, text: s, img, col: COLS[(++c) % COLS.length], min: minutes(s), need: need[i] }); });
        out.push({ k: 'done', img: '', col: 'teal' }); return out;
    }
    const core = { slides, minutes, needs, T };
    const D = W && W.document; if (!D) return core;

    const lang = () => { let l = ''; try { l = (W.LowiLang && W.LowiLang.get && W.LowiLang.get()) || D.documentElement.lang || 'en'; } catch (e) { l = 'en'; } l = String(l).slice(0, 2); return l === 'de' ? 1 : l === 'es' ? 2 : 0; };
    const t = (k, v) => { let s = T[k][lang()]; Object.keys(v || {}).forEach(x => { s = s.replace('{' + x + '}', v[x]); }); return s; };
    /* the recipes of the book are written in English and the page translator knows their lines; a line in the person's language stays as it is */
    const tr = s => { try { return (W.LowiLang && W.LowiLang.t && W.LowiLang.t(String(s))) || s; } catch (e) { return s; } };
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const SV = (p, s) => '<svg viewBox="0 0 24 24" width="' + s + '" height="' + s + '" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
    const IC = { go: '<path d="M5 12h14M13 6l6 6-6 6"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', clock: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9 2.5h6"/>', ok: '<path d="M5 12.5l4.5 4.5L19 7.5"/>' };
    const buzz = p => { try { if (W.navigator.vibrate) W.navigator.vibrate(p); } catch (e) { } }, sound = n => { try { if (W.LowiSFX) W.LowiSFX.play(n); } catch (e) { } };
    const size = s => (s.length > 105 ? ' is-long' : s.length > 62 ? ' is-mid' : ''), name = r => tr(r.swapName || r.n);
    let C = null;

    function slideHTML(r, s, n) {
        const pic = s.img ? '<div class="cks-pic"><img src="' + esc(s.img) + '" alt="" decoding="async"' + (s.k === 'cover' ? '' : ' loading="lazy"') + '></div>' : '', cls = 'cks-s is-' + s.k + (s.img ? ' has-pic' : ' no-pic') + (s.col ? ' c-' + s.col : '');
        let b = '';
        if (s.k === 'cover') b = '<h2 class="cks-h' + size(name(r)) + '">' + esc(name(r)) + '</h2><p class="cks-sub">' + [r.mins ? t('min', { m: r.mins }) : '', t('steps', { n })].filter(Boolean).map(esc).join(' · ') + '</p><p class="cks-sw" aria-hidden="true">' + esc(t('swipe')) + SV(IC.go, 26) + '</p>';
        else if (s.k === 'out') b = '<h2 class="cks-h">' + esc(t('out')) + '</h2><ul class="cks-l">' + r.ing.map(g => '<li><b>' + esc(tr(g.n)) + '</b>' + (g.q ? '<span>' + esc(tr(g.q)) + '</span>' : '') + '</li>').join('') + '</ul>';
        else if (s.k === 'step') b = '<p class="cks-k">' + esc(t('step', { i: s.i + 1, n })) + '</p><h2 class="cks-h' + size(tr(s.text)) + '">' + esc(tr(s.text)) + '</h2>' +
            (s.need.length ? '<ul class="cks-n">' + s.need.map(i => '<li><b>' + esc(tr(r.ing[i].q)) + '</b> ' + esc(tr(r.ing[i].n)) + '</li>').join('') + '</ul>' : '') + (s.min ? '<button type="button" class="cks-t" data-cks="timer" data-i="' + s.i + '" data-m="' + s.min + '">' + SV(IC.clock, 26) + '<span>' + esc(t('timer', { m: s.min })) + '</span></button>' : '');
        else b = '<i class="cks-ok" aria-hidden="true">' + SV(IC.ok, 54) + '</i><h2 class="cks-h">' + esc(t('enjoy')) + '</h2><p class="cks-sub">' + esc(name(r)) + '</p>';
        return '<section class="' + cls + '" aria-label="' + esc(s.k === 'step' ? t('step', { i: s.i + 1, n }) : s.k === 'cover' ? name(r) : t(s.k === 'out' ? 'out' : 'enjoy')) + '">' + (s.k === 'step' && !s.img ? '<i class="cks-no" aria-hidden="true">' + (s.i + 1) + '</i>' : '') + pic + '<div class="cks-tx">' + b + '</div></section>';
    }
    function navHTML() {
        const s = C.s[C.at]; if (s.k === 'done') return W.LowiAte && C.r.n ? W.LowiAte.doneNav(C.r) : '<button type="button" class="bx-btn" data-cks="close">' + esc(t('done')) + '</button>';
        return '<button type="button" class="bx-btn cks-next" data-cks="next"><span>' + esc(t(s.k === 'cover' && C.s[1].k === 'step' || s.k === 'out' ? 'go' : C.at === C.s.length - 2 ? 'last' : 'next')) + '</span>' + SV(IC.go, 24) + '</button>';
    }
    /* what belongs to the slide that is there now: the bar, the button under it, and which slides can be reached with a keyboard */
    function at(i) {
        const was = C.at; C.at = i; C.box.querySelectorAll('.cks-bar i').forEach((b, k) => { b.className = k < i ? 'done' : k === i ? 'on' : ''; }); [].forEach.call(C.track.children, (x, k) => { x.inert = k !== i; });
        if (was === i) return; const s = C.s[i], nav = C.box.querySelector('.cks-nav'), kind = s.k === 'done'; if (kind || C.s[was].k === 'done' || was <= 1 || i <= 1 || i >= C.s.length - 2 || was >= C.s.length - 2) { const f = nav.contains(D.activeElement); nav.innerHTML = navHTML(); if (f) { const n = nav.querySelector('button'); if (n) n.focus({ preventScroll: true }); } }
        C.box.querySelector('.cks-live').textContent = s.k === 'step' ? t('step', { i: s.i + 1, n: C.r.steps.length }) + '. ' + tr(s.text) : s.k === 'done' ? t('enjoy') : ''; buzz(8);
        if (kind && !C.paid) { C.paid = 1; buzz([12, 60, 20]); sound('workoutDone'); try { if (W.LowiVitalsBridge) W.LowiVitalsBridge.complete('bloom', 'recipe:' + C.r.id, { amt: 20, perDay: 3, label: 'Recipe finished' }); } catch (e) { } } else if (i > was) sound('step');
        try { if (kind && W.LowiFreshScrim && W.LowiFreshScrim.mark) W.LowiFreshScrim.mark(nav); } catch (e) { }
    }
    const still = () => { try { return W.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
    /* one slide on or back. The second tap of a double tap never skips a step */
    function go(d) { if (!C) return false; const now = Date.now(), i = Math.max(0, Math.min(C.s.length - 1, (C.to == null ? C.at : C.to) + d)); if (i === C.at && C.to == null || now - C.tap < 340) return false; C.tap = now; C.to = i; C.track.scrollTo({ left: i * C.track.clientWidth, behavior: still() ? 'auto' : 'smooth' }); return true; }
    const clock = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
    /* the timers count against the clock, so they are right after the phone was locked */
    function tick() {
        if (!C) return; const now = Date.now(); Object.keys(C.timers).forEach(i => {
            const end = C.timers[i], b = C.box.querySelector('.cks-t[data-i="' + i + '"]'), left = Math.max(0, Math.ceil((end - now) / 1000)); if (!b) return; b.classList.add('run'); b.lastChild.textContent = t('stop', { t: clock(left) });
            if (!left) { delete C.timers[i]; b.classList.remove('run'); b.classList.add('rang'); b.lastChild.textContent = t('rang'); sound('timer'); buzz([200, 100, 200]); try { W.LowiNotice.show(t('rang'), { kind: 'ok' }); } catch (e) { } }
        }); if (!Object.keys(C.timers).length) { clearInterval(C.iv); C.iv = 0; }
    }
    function timer(b) { const i = b.getAttribute('data-i'); b.classList.remove('rang'); if (C.timers[i]) { delete C.timers[i]; b.classList.remove('run'); b.lastChild.textContent = t('timer', { m: b.getAttribute('data-m') }); return; } C.timers[i] = Date.now() + b.getAttribute('data-m') * 6e4; if (!C.iv) C.iv = setInterval(tick, 500); tick(); }
    function awake() { try { if (C && W.navigator.wakeLock && !C.wake) W.navigator.wakeLock.request('screen').then(w => { if (C) { C.wake = w; w.addEventListener('release', () => { if (C) C.wake = null; }); } else w.release(); }).catch(() => { }); } catch (e) { } }
    function open(r) {
        const R = W.LowiR2; if (!r || !(r.steps || []).length || !R || !R.sheet || C) return false; const s = slides(r), n = r.steps.length, c = { r, s, at: 0, to: null, tap: 0, timers: {}, iv: 0, wake: null };
        const ov = R.sheet('<div class="cks" data-noi18n><div class="cks-top"><div class="cks-bar" aria-hidden="true">' + s.map((x, k) => '<i' + (k ? '' : ' class="on"') + '></i>').join('') + '</div><button type="button" class="cks-x" data-cks="close" data-no-bx aria-label="' + esc(t('close')) + '">' + SV(IC.x, 22) + '</button></div><div class="cks-track" tabindex="-1">' + s.map(x => slideHTML(r, x, n)).join('') + '</div><div class="cks-nav"></div><p class="cks-live" role="status"></p></div>',
            { full: true, cls: 'cks-ov', guard: () => !(C && C.at > 0 && (go(-1) || true)), onClose: () => { clearInterval(c.iv); try { if (c.wake) c.wake.release(); } catch (e) { } D.removeEventListener('keydown', c.key); D.removeEventListener('visibilitychange', awake); W.removeEventListener('resize', c.fit); C = null; } });
        C = c; c.ov = ov; c.box = ov.querySelector('.cks'); c.track = ov.querySelector('.cks-track'); c.box.querySelector('.cks-nav').innerHTML = navHTML(); at(0); awake(); D.addEventListener('visibilitychange', awake);
        let raf = 0; c.track.addEventListener('scroll', () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; if (C !== c) return; const i = Math.round(c.track.scrollLeft / (c.track.clientWidth || 1)); if (i === c.to) c.to = null; if (i !== c.at && c.s[i]) at(i); }); }, { passive: true });
        c.track.addEventListener('pointerdown', () => { c.to = null; }, { passive: true });
        /* turned or resized: the same slide stays */
        c.fit = () => { c.track.scrollTo({ left: c.at * c.track.clientWidth, behavior: 'auto' }); }; W.addEventListener('resize', c.fit);
        c.key = e => { if (e.key === 'ArrowRight') { e.preventDefault(); go(1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); } }; D.addEventListener('keydown', c.key);
        c.box.addEventListener('click', e => {
            const b = e.target.closest('[data-cks]'), a = b && b.getAttribute('data-cks'); if (a === 'next') return void go(1); if (a === 'timer') return timer(b); if (a === 'close') return void R.close(ov);
            if (b || e.target.closest('button,a,.cks-l') || !e.target.closest('.cks-track')) return; const q = c.track.getBoundingClientRect(); go(e.clientX - q.left < q.width * .33 ? -1 : 1);   /* a tap on the slide, like in a story */
        });
        /* a photo that does not load leaves a slide of words, never a hole */
        c.box.querySelectorAll('.cks-pic img').forEach(im => im.addEventListener('error', () => { const x = im.closest('.cks-s'); im.parentNode.remove(); x.classList.remove('has-pic'); x.classList.add('no-pic'); if (!/ c-/.test(x.className)) x.classList.add('c-amber'); }));
        return true;
    }
    return Object.assign(core, { open, _at: () => (C ? { at: C.at, n: C.s.length } : null) });
});
