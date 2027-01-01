/* LOWiSPIKE praise pool (Oct 15, 2026): after every action the XP ledger counted, the herb says one short line in
   first person. 12 lines each in de/en/es, never the same line twice in a row. A "First time!" tag shows only on the
   first-ever action of each type (meal, scan, water, move, fasting, macro goal), read from the whole ledger and kept
   in S.praise.first. The toast stays up its reading time (read-time-core.js; Oct 18: it was 1.7 s, too fast to read) and (misty-say, Oct 22) takes taps only while it is up: open a long line, close it. One line at a time, the rest queue. Pure parts are tested in
   tests/praise.test.cjs. */
(function () {
    'use strict';
    const W = typeof window !== 'undefined' ? window : globalThis, D = W.document;
    if (W.LowiPraise) return;
    /* how long the line stays: its reading time (about 200 words a minute plus a lead, never under 4.5 s). SHOW_MS is the
       floor for the shortest line; longer lines (Misty's hints come through here too) stay longer. */
    const RT = () => W.LowiReadTime || (typeof require === 'function' ? require('./read-time-core.js') : null);
    const SHOW_MS = 4500;
    function showMs(text) { const r = RT(); return r ? r.ms(text) : Math.max(SHOW_MS, 2000 + String(text || '').length * 60); }
    const POOL = {
        en: ['I’m so proud of you!', 'That made my bubble glow.', 'You and me, we’re on a roll.', 'I felt that one right in my core!', 'Look at us grow!', 'Another sunbeam for me, thank you!', 'You take such good care of us.', 'My bubble is wobbling with joy.', 'Tiny step, big glow.', 'I knew you’d do it.', 'Stars are jealous of us today.', 'That’s my human!'],
        de: ['Ich bin so stolz auf dich!', 'Davon glüht meine Blase.', 'Wir zwei sind gerade richtig gut drauf.', 'Das spür ich bis in meinen Kern!', 'Schau, wie wir wachsen!', 'Noch ein Sonnenstrahl für mich, danke!', 'Du kümmerst dich so gut um uns.', 'Meine Blase wackelt vor Freude.', 'Kleiner Schritt, großes Leuchten.', 'Ich wusste, dass du das schaffst.', 'Die Sterne sind heute neidisch auf uns.', 'Das ist mein Mensch!'],
        es: ['¡Qué orgullo me das!', 'Eso hizo brillar mi burbuja.', 'Tú y yo vamos con todo.', '¡Eso lo sentí hasta en mi núcleo!', '¡Mira cómo crecemos!', 'Otro rayito de sol para mí, ¡gracias!', 'Nos cuidas muy bien.', 'Mi burbuja tiembla de alegría.', 'Paso pequeño, brillo grande.', 'Sabía que lo lograrías.', 'Hoy las estrellas nos envidian.', '¡Ese es mi humano!']
    };
    const FIRST = { en: 'First time!', de: 'Zum ersten Mal!', es: '¡Primera vez!' };
    const TYPES = ['meal', 'scan', 'water', 'move', 'fast', 'macro'];
    /* next line index: random, but never the one shown last */
    function pick(n, lastIdx, rnd) {
        rnd = typeof rnd === 'function' ? rnd : Math.random;
        if (n <= 1) return 0;
        let i = Math.floor(rnd() * (n - 1));
        if (lastIdx >= 0 && lastIdx < n && i >= lastIdx) i++;
        return Math.min(n - 1, Math.max(0, i));
    }
    /* first-ever action of this type: no earlier counted ledger entry of the type and not recorded before */
    function isFirst(type, entry, ledger, seen, classify) {
        if (TYPES.indexOf(type) < 0) return false;
        if (seen && seen[type]) return false;
        return !(ledger || []).some(e => e && e !== entry && +e.amt > 0 && classify(e) === type);
    }
    /* the speech bubble's spot next to Misty (a: {x, top, bottom}): above her unless that covers the Daily Quest or leaves the
       screen; kept on screen sideways, the tail (px from the bubble's left) always points back at her.
       obs (bug hunt BH-003, Oct 19): the controls it must never cover, as rects ({left, top, right, bottom}): the ring bubbles and
       the joystick. On the 8-bubble ring the spot above Misty's head is on Settings, Water and Fuel, so when neither above nor below
       her is clear of them, the line docks at the top or bottom of the screen with no tail (dock: true), like Misty's nudge. */
    function place(a, b, quest, view, gap, obs) {
        gap = gap || 14;
        const m = 10, l = Math.max(m, Math.min(view.w - m - b.w, a.x - b.w / 2));
        const upT = a.top - gap - b.h, downT = a.bottom + gap;
        const hits = t => !!quest && t < quest.bottom && t + b.h > quest.top && l < quest.right && l + b.w > quest.left;
        const ov = (L, t, o) => Math.max(0, Math.min(L + b.w, o.right) - Math.max(L, o.left)) * Math.max(0, Math.min(t + b.h, o.bottom) - Math.max(t, o.top));
        const list = (obs || []).filter(Boolean);
        const blocked = (L, t) => list.some(o => ov(L, t, o) > 0);
        let up = upT >= (view.top || 8) && !hits(upT);
        if (!up && (hits(downT) || downT + b.h > view.h - 8) && upT >= (view.top || 8)) up = true; /* below is worse: stay above */
        const tail = Math.max(18, Math.min(b.w - 18, a.x - l));
        if (!list.length || !blocked(l, up ? upT : downT)) return { l, t: up ? upT : downT, up, tail, dock: false };
        /* the other side of Misty, if that one is clear and on screen */
        const alt = up ? downT : upT;
        if (alt >= (view.top || 8) && alt + b.h <= view.h - 8 && !hits(alt) && !blocked(l, alt)) return { l, t: alt, up: !up, tail, dock: false };
        /* dock: top or bottom of the screen, centred on Misty's side, whichever covers the least (Daily Quest counts too) */
        const dl = Math.max(m, Math.min(view.w - m - b.w, a.x - b.w / 2));
        const all = quest ? list.concat([quest]) : list;
        const cost = t => all.reduce((c, o) => c + ov(dl, t, o), 0);
        let best = null;
        for (const t of [Math.max(56, (view.top || 8) + 8), view.h - b.h - 28]) { const c = cost(t); if (!best || c < best.c) best = { t, c }; }
        if (best.c > 0) {
            /* misty-say (Oct 22): both docks touch something (small phones): look for a free spot, every 12 px down the screen at
               the left, centre and right, the one nearest Misty wins; nothing free keeps the dock that covers the least */
            const costAt = (L, t) => all.reduce((c, o) => c + ov(L, t, o), 0), top = Math.max(56, (view.top || 8) + 8), bot = view.h - b.h - 28;
            let free = null;
            for (let t = top; t <= bot; t += 12) for (const L of [dl, m, view.w - m - b.w]) {
                if (L < m - .5 || costAt(L, t) > 0) continue;
                const d = Math.abs(t + b.h / 2 - (a.top + a.bottom) / 2) + Math.abs(L + b.w / 2 - a.x) * .5;
                if (!free || d < free.d) free = { L, t, d };
            }
            if (free) return { l: free.L, t: free.t, up: false, tail, dock: true };
        }
        return { l: dl, t: best.t, up: false, tail, dock: true };
    }
    const core = { POOL, FIRST, TYPES, SHOW_MS, showMs, pick, isFirst, place };
    if (!D) {
        if (typeof module !== 'undefined' && module.exports) module.exports = core;
        return;
    }
    const lang = () => { let l = 'de'; try { l = (W.LowiLang.get() || 'de').slice(0, 2); } catch (e) { l = ((D.documentElement.lang) || 'de').slice(0, 2); } return POOL[l] ? l : 'en'; };
    let lastIdx = -1;
    try { lastIdx = +localStorage.getItem('lowi.praise.last'); if (!Number.isFinite(lastIdx)) lastIdx = -1; } catch (e) {}
    let el = null, timer = 0;
    function visRect(q) {
        const r = q && q.getBoundingClientRect();
        if (!r || r.height < 4 || r.width < 4 || r.bottom <= 0 || r.top >= W.innerHeight) return null;
        const cs = getComputedStyle(q); if (cs.visibility === 'hidden' || cs.display === 'none') return null;
        if (q.checkVisibility && !q.checkVisibility({ opacityProperty: true })) return null;
        return r;
    }
    function safeTop() { try { return parseFloat(getComputedStyle(D.documentElement).getPropertyValue('--sat')) || 0; } catch (e) { return 0; } }
    /* where Misty is on screen: flying inside a world, else her bubble on Today; null when she is not visible */
    function mistyAt(vw, vh) {
        try { const MF = W.LowiMistyFlight, m = MF && MF.screen ? MF.screen() : null; if (m && m.x > 0 && m.x < vw && m.y > 0 && m.y < vh) return { x: m.x, top: m.y - 40, bottom: m.y + 40 }; } catch (e) { }
        const b = D.getElementById('spBubble'), r = visRect(b && (b.querySelector('.tmg-plant') || b));
        return r ? { x: r.left + r.width / 2, top: r.top, bottom: r.bottom } : null;
    }
    show.mistyAt = mistyAt;
    /* the controls the line must never cover (BH-003): the ring bubbles that are showing, and the joystick even while it is faded
       (it comes straight back under the thumb). Padded 4 px so the line never touches a rim. */
    function controls() {
        const out = [];
        D.querySelectorAll('[data-orbit], #whPad, #whHint.on').forEach(e => {
            const r = e.getBoundingClientRect(); if (r.width < 4 || r.height < 4 || r.bottom <= 0 || r.top >= W.innerHeight) return;
            const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return;
            if (e.id !== 'whPad' && e.checkVisibility && !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return;
            out.push({ left: r.left - 4, top: r.top - 4, right: r.right + 4, bottom: r.bottom + 4 });
        });
        return out;
    }
    /* misty-say (Oct 22, Emmanuel: "Misty's bubbles look bad. They don't fit the UI and they're so big."): one line at a time.
       A new line while one is showing (or while Misty's nudge, misty-hub.js #mhNudge, or a world guide, region-pals.js, is
       talking) waits in a short queue instead of stacking on it: at most QUEUE_MAX lines, the same line never twice, a line that
       waited longer than QUEUE_TTL is dropped (it is stale by then). The bubble shows two lines; a tap on a longer one opens it in
       full, the next tap (or its reading time) closes it and the next line follows after a short gap. */
    const QUEUE_MAX = 3, QUEUE_TTL = 25000, GAP_MS = 450;
    let queue = [], waitT = 0;
    const isOn = () => !!(el && el.isConnected && el.classList.contains('on'));
    function othersTalking() {
        const n = D.getElementById('mhNudge'); if (n && n.classList.contains('on')) return true;
        const p = D.getElementById('rpPal'); return !!(p && p.classList.contains('rp-talk'));
    }
    function talking() { return isOn() || queue.length > 0; }
    function fresh() { const now = Date.now(); queue = queue.filter(q => now - q.at < QUEUE_TTL); }
    function show(text, tag) {
        text = String(text == null ? '' : text).trim(); if (!text) return;
        /* 12 Dec 2026 (redesign, lead): her lines belong to her tab. On the Community tab (html.rd-com, redesign-p1.js) she is not on
           screen, so a line from a scan or a reward there is dropped, not queued (it would pop up on Home later, out of context). */
        try { if (D && D.documentElement && D.documentElement.classList.contains('rd-com')) return; } catch (e) { }
        /* 29 Dec 2026 (today-quiet): the same on Today and its rooms (html.rd-wardon) and in the Studio: she is not on screen, and the
           line lay over the top bar and the XP card right after a photo. */
        try { const c = D.documentElement.classList; if (c.contains('rd-wardon') || c.contains('rd-studon')) return; } catch (e) { }
        fresh();
        if (isOn() && el.dataset.text === text) return; /* the same line is already up */
        queue = queue.filter(q => q.text !== text);
        queue.push({ text, tag: tag || '', at: Date.now() });
        while (queue.length > QUEUE_MAX) queue.shift();
        pump();
    }
    function pump() {
        clearTimeout(waitT); fresh();
        if (!queue.length) return;
        if (isOn() || othersTalking()) { waitT = setTimeout(pump, 500); return; }
        const q = queue.shift(); render(q.text, q.tag);
    }
    function hide() {
        clearTimeout(timer);
        if (el) el.classList.remove('on', 'lp-open');
        clearTimeout(waitT); waitT = setTimeout(pump, GAP_MS);
    }
    function onTap(e) {
        if (!isOn()) return;
        try { e.preventDefault(); e.stopPropagation(); } catch (x) { }
        /* a clamped line opens in full on the first tap and gets its reading time again; any other tap closes it */
        if (el.classList.contains('lp-more') && !el.classList.contains('lp-open')) {
            el.classList.add('lp-open'); position();
            clearTimeout(timer); timer = setTimeout(hide, showMs(el.dataset.text) + 1500);
            return;
        }
        hide();
    }
    function position() {
        /* cell-guide (Oct 17, E-man: "that bubble is not even a speech bubble that comes out of her ... covering the Daily Quest"):
           it is Misty talking, so it is a speech bubble coming out of Misty: above her (below when that would cover the Daily Quest
           or leave the screen), with a tail pointing at her. Only when she is nowhere on screen does it fall back to top centre,
           and even then never on the Daily Quest. */
        el.style.top = ''; el.style.left = ''; el.classList.remove('lp-said', 'lp-up', 'lp-down', 'lp-page', 'lp-dock');
        /* 9 Dec 2026 (every sheet is a page, sheet-page.css): Misty is behind a full page, so the line is no speech bubble out of
           her there; it sits at the bottom centre of the page and never on its title (the product name after a scan) */
        /* LS-NO-POPUPS-2 (same day): at the bottom it covered a page's last row on a small phone (320 px: the buttons under the
           product). On a page it now sits in the page's top band, to the right of Back, where no content is (pages start 66 px
           down, sheet-page.css): one line, two at most, never over a button or the title. Full-screen pages with their own top
           controls (recipe, cook mode) keep the bottom centre. */
        try {
            if (D.querySelector('body > .r2-ov.r2-page.on:not(.off):not(.r2-parked):not(.full), #sheetwrap.open, body > :is(.cf-ov, .hs-ov, .stp-ov.in, .fe-ov.in), #rsSheet.open, body > .r2-ov.r2-page.on:not(.off):not(.r2-parked) .cb-box')) {   /* 1 Jan 2027: recipe and cook mode are bento pages with a free top band too; at the bottom the line lay on "I'll eat this" */
                el.classList.add('lp-page'); return;   /* place: sheet-page.css .lp-praise.lp-page */
            }
            if (D.querySelector('body > .r2-ov.r2-page.on:not(.off):not(.r2-parked)')) {
                const h = el.offsetHeight, sb = parseFloat(getComputedStyle(D.documentElement).getPropertyValue('--sab')) || 0;
                el.style.top = Math.round(W.innerHeight - sb - h - 18) + 'px';   /* left stays the stylesheet's centre (sun-meter.css) */
                return;
            }
        } catch (e) { }
        try {
            const vw = W.innerWidth, vh = W.innerHeight, quest = visRect(D.getElementById('f3Board')), obs = controls();
            const a = mistyAt(vw, vh);
            if (a) {
                el.classList.add('lp-said');
                const w = el.offsetWidth, h = el.offsetHeight, gap = 12;
                const p = place(a, { w, h }, quest, { w: vw, h: vh, top: 8 + safeTop() }, gap, obs);
                el.style.left = Math.round(p.l) + 'px'; el.style.top = Math.round(p.t) + 'px';
                el.style.setProperty('--tail', Math.round(p.tail) + 'px'); el.classList.add(p.dock ? 'lp-dock' : (p.up ? 'lp-up' : 'lp-down'));
            } else if (quest) {
                const t = el.getBoundingClientRect(); if (t.bottom > quest.top && t.top < quest.bottom) el.style.top = Math.round(quest.bottom + 8) + 'px';
            }
        } catch (e) { }
    }
    function render(text, tag) {
        if (!el || !el.isConnected) {
            el = D.createElement('div');
            el.id = 'lpPraise';
            el.className = 'lp-praise';
            el.setAttribute('role', 'status');
            el.setAttribute('aria-live', 'polite');
            el.addEventListener('click', onTap);
            D.body.appendChild(el);
        }
        el.innerHTML = '<i class="lp-dot" aria-hidden="true"></i><span class="lp-tx"></span>' + (tag ? '<b class="lp-tag"></b>' : '');
        el.querySelector('.lp-tx').textContent = text;
        el.dataset.text = text;
        if (tag) el.querySelector('.lp-tag').textContent = tag;
        el.classList.remove('lp-open', 'lp-more');
        position();
        try { const tx = el.querySelector('.lp-tx'); el.classList.toggle('lp-more', tx.scrollHeight > tx.clientHeight + 2); } catch (e) { }
        el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
        clearTimeout(timer);
        timer = setTimeout(hide, showMs(text));
    }
    function praise(type, first) {
        const pool = POOL[lang()], i = pick(pool.length, lastIdx);
        lastIdx = i;
        try { localStorage.setItem('lowi.praise.last', String(i)); } catch (e) {}
        show(pool[i], first ? FIRST[lang()] : '');
        return { i, first: !!first };
    }
    W.addEventListener('lowi:reward', e => {
        try {
            const entry = e.detail && e.detail.entry;
            if (!entry || !(+entry.amt > 0)) return;
            const C = W.LowiSun;
            const type = C ? C.classify(entry) : 'other';
            if (type === 'sun' || type === 'quest') return;
            const S = W.LowiVitalsBridge ? LowiVitalsBridge.state() : {};
            S.praise = S.praise || {};
            S.praise.first = S.praise.first || {};
            const first = C ? isFirst(type, entry, S.ledger, S.praise.first, C.classify) : false;
            if (TYPES.indexOf(type) >= 0 && !S.praise.first[type]) { S.praise.first[type] = entry.ts || Date.now(); try { LowiVitalsBridge.save(); } catch (x) {} }
            setTimeout(() => praise(type, first), 250);
        } catch (x) {}
    });
    W.LowiPraise = Object.assign({}, core, { praise, say: t => show(t, ''), talking, hide, queued: () => (fresh(), queue.map(q => q.text)) });
    if (typeof module !== 'undefined' && module.exports) module.exports = W.LowiPraise;
})();
