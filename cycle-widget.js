/* LOWiSPIKE cycle widget (20 Dec 2026). The owner: "Bring back the cycle for woman in widget for girls with pms. Go inform yourself how
   we can help them the best. For example when to eat what ... check the best period apps and what they do and let's do it better."
   Its own widget in the widget room (redesign-ward.js lists it first, WG.cycle), in the same teal glass as the other widgets:
   - one ring with today's day and the phase in plain words (Period / After your period / Middle of your cycle / Before your period),
     the next period estimate from her own dates;
   - one tap "Period started" / "Period ended" (and "Still on my period" to undo an end), the calendar and settings (My cycle) one tap away;
   - one tap "How do you feel?": cramps, bloated, cravings, low mood, tired, good (the existing check-in, cycle-care-core.js);
   - the heart: "Eat today", three of the app's own recipes with their photos and one line why, chosen by what she says first and the
     phase second (cycle-food-core.js), always protein, fibre and healthy fat first, little sugar; on a cravings day or before the
     period a smarter sweet swap. A tap opens the recipe (LowiP2.open, the app's recipe page);
   - after she taps a feeling, her companion says one gentle line in the widget (event-driven only, never on its own).
   Who: everyone with a profile except people who chose "man" (DECISIONS 9 Dec 2026); "Not for me" hides it (S.health.cyc.na, the same
   switch as My cycle's "Not relevant to me", which turns it back on). Data: only S.health.cyc through window.LowiCycle (index.html),
   private on the phone (cloud backup strips health; cycle sync stays the separate switch in My cycle). No new store, no server, no XP
   of its own (LowiCycle.markStart keeps its existing rules). Qualitative only: no numbers about blood sugar, no fertility, ovulation,
   hormone or birth-control claims, no diagnosis; one gentle doctor line on a cramps day.
   EN / DE / ES. API window.LowiCycleWidget = { html(), render(ctx), canShow(), paint(), act(a, v) } */
(function (root) {
    'use strict';
    const W = root, D = W.document;
    const F = () => W.LowiCycleFood || (typeof require === 'function' ? require('./cycle-food-core.js') : null);
    const STR = {
        en: { title: 'Your cycle', P: { period: 'Period', after: 'After your period', middle: 'Middle of your cycle', before: 'Before your period' },
            day: 'Day {d} of about {n}', dayW: 'day', next: 'Next period around {a} – {b}', late: 'Your period is {n} days later than expected',
            none: 'No start logged yet', noneS: 'Tap “Period started” on its first day.',
            off: 'Track your period?', offS: 'Your day, your phase and what to eat for it. Private on this phone.', yes: 'Yes, track it', no: 'Not for me',
            started: 'Period started', startedOk: 'Started today', ended: 'Period ended', still: 'Still on my period', cal: 'Calendar and settings',
            savedS: 'Saved. Day 1.', savedE: 'Saved. Period over.', savedU: 'Okay, still on your period.',
            feelQ: 'How do you feel?', F: { cramps: 'Cramps', bloat: 'Bloated', crave: 'Cravings', low: 'Low mood', tired: 'Tired', good: 'Good' },
            eat: 'Eat today', open: 'Open the recipe: {n}', swap: 'Sweet swap', swapL: 'Instead of {x}: {n}',
            doc: 'Very painful or very heavy periods? A doctor can help.',
            note: 'An estimate from your own dates. Not medical advice, not birth control.', comp: 'your companion' },
        de: { title: 'Dein Zyklus', P: { period: 'Periode', after: 'Nach der Periode', middle: 'Zyklusmitte', before: 'Vor der Periode' },
            day: 'Tag {d} von etwa {n}', dayW: 'Tag', next: 'Nächste Periode ungefähr {a} – {b}', late: 'Deine Periode ist {n} Tage später als erwartet',
            none: 'Noch kein Start eingetragen', noneS: 'Tipp am ersten Tag auf „Periode hat angefangen“.',
            off: 'Periode verfolgen?', offS: 'Dein Tag, deine Phase und was du dazu essen kannst. Privat auf diesem Handy.', yes: 'Ja, verfolgen', no: 'Nichts für mich',
            started: 'Periode hat angefangen', startedOk: 'Heute angefangen', ended: 'Periode ist vorbei', still: 'Doch noch Periode', cal: 'Kalender und Einstellungen',
            savedS: 'Gespeichert. Tag 1.', savedE: 'Gespeichert. Periode vorbei.', savedU: 'Okay, noch Periode.',
            feelQ: 'Wie fühlst du dich?', F: { cramps: 'Krämpfe', bloat: 'Aufgebläht', crave: 'Heißhunger', low: 'Traurig', tired: 'Müde', good: 'Gut' },
            eat: 'Heute essen', open: 'Rezept öffnen: {n}', swap: 'Süßer Tausch', swapL: 'Statt {x}: {n}',
            doc: 'Sehr starke Schmerzen oder sehr starke Blutung? Eine Ärztin oder ein Arzt kann helfen.',
            note: 'Eine Schätzung aus deinen eigenen Daten. Keine medizinische Beratung, keine Verhütung.', comp: 'dein Begleiter' },
        es: { title: 'Tu ciclo', P: { period: 'Regla', after: 'Después de la regla', middle: 'Mitad del ciclo', before: 'Antes de la regla' },
            day: 'Día {d} de unos {n}', dayW: 'día', next: 'Próxima regla hacia el {a} – {b}', late: 'Tu regla va {n} días más tarde de lo esperado',
            none: 'Aún no hay inicio apuntado', noneS: 'Toca «Me ha venido la regla» el primer día.',
            off: '¿Seguir tu regla?', offS: 'Tu día, tu fase y qué comer. Privado en este móvil.', yes: 'Sí, seguirla', no: 'No es para mí',
            started: 'Me ha venido la regla', startedOk: 'Empezó hoy', ended: 'Se me ha ido la regla', still: 'Sigo con la regla', cal: 'Calendario y ajustes',
            savedS: 'Guardado. Día 1.', savedE: 'Guardado. Regla terminada.', savedU: 'Vale, sigues con la regla.',
            feelQ: '¿Cómo te sientes?', F: { cramps: 'Calambres', bloat: 'Hinchada', crave: 'Antojos', low: 'Desanimada', tired: 'Cansada', good: 'Bien' },
            eat: 'Para comer hoy', open: 'Abrir la receta: {n}', swap: 'Cambio dulce', swapL: 'En vez de {x}: {n}',
            doc: '¿Dolor muy fuerte o regla muy abundante? Un médico puede ayudarte.',
            note: 'Una estimación con tus propias fechas. No es consejo médico ni anticonceptivo.', comp: 'tu compañero' }
    };
    const EMO = { cramps: '😣', bloat: '🎈', crave: '🍫', low: '🌧️', tired: '😴', good: '😊' };
    /* the feeling chips write the existing check-in keys through cycle-care-core.js applyFeel */
    const CARE_ID = { cramps: 'cramps', bloat: 'bloat', crave: 'crave', low: 'low', tired: 'tired', good: 'good' };
    const COL = { period: '#ff86b8', after: '#7fe0c4', middle: '#ffd27a', before: '#b79cff' };
    const LI = { en: 0, de: 1, es: 2 };

    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const fill = (s, o) => { s = String(s); Object.keys(o || {}).forEach(k => { s = s.split('{' + k + '}').join(o[k]); }); return s.replace(/\.\./g, '.'); };
    function lang() {
        try { const l = String((W.LowiLang && W.LowiLang.get && W.LowiLang.get()) || (W.localStorage && W.localStorage.getItem('lowispike.lang')) || (D && D.documentElement.lang) || 'en').slice(0, 2).toLowerCase(); return STR[l] ? l : 'en'; } catch (e) { return 'en'; }
    }
    function nice(k, lg) {
        if (!k) return '';
        try { const p = k.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString(lg === 'de' ? 'de-DE' : lg === 'es' ? 'es-ES' : 'en-GB', { day: 'numeric', month: 'short' }); } catch (e) { return k; }
    }
    const state = () => { try { return W.LowiR2 && W.LowiR2.S ? W.LowiR2.S() : null; } catch (e) { return null; } };
    const Cy = () => W.LowiCycle || null;
    const img = id => { try { return (W.LowiSpiritHost && W.LowiSpiritHost.recipeImage && W.LowiSpiritHost.recipeImage(id)) || ''; } catch (e) { return ''; } };

    let say = null, note = '', noteT = 0, sayT = 0;

    /* ---------- drawing (render is pure: tests call it with a made-up ctx) ---------- */
    function ring(m, ph) {
        const X = F(), size = 92, r = 38, cx = size / 2, C2 = 2 * Math.PI * r;
        const len = Math.max(21, Math.min(45, (m && m.len) || 28));
        const arcs = X.arcs(m || {}).map(a => {
            const frac = Math.max(0, a[2] - a[1]) / len, off = a[1] / len;
            return '<circle cx="' + cx + '" cy="' + cx + '" r="' + r + '" fill="none" stroke="' + COL[a[0]] + '" stroke-opacity="' + (a[0] === ph ? 1 : .38) + '" stroke-width="' + (a[0] === ph ? 9 : 6) +
                '" stroke-dasharray="' + Math.max(0, frac * C2 - 2).toFixed(1) + ' ' + C2.toFixed(1) + '" stroke-dashoffset="' + (-off * C2).toFixed(1) + '" transform="rotate(-90 ' + cx + ' ' + cx + ')"/>';
        }).join('');
        let dot = '';
        if (m && m.day) { const a = ((Math.min(m.day, len) - .5) / len) * 2 * Math.PI - Math.PI / 2; dot = '<circle cx="' + (cx + r * Math.cos(a)).toFixed(1) + '" cy="' + (cx + r * Math.sin(a)).toFixed(1) + '" r="6" fill="#fff" stroke="' + (COL[ph] || '#fff') + '" stroke-width="3"/>'; }
        return '<svg class="cyw-svg" viewBox="0 0 ' + size + ' ' + size + '" width="' + size + '" height="' + size + '" aria-hidden="true" focusable="false"><circle cx="' + cx + '" cy="' + cx + '" r="' + r + '" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="6"/>' + arcs + dot + '</svg>';
    }
    function foodBtn(f, T, lg, ctx, cls, label) {
        const X = F(), it = X.FOODS[f.k], n = it.n[LI[lg]], src = ctx.img(f.id);
        return '<button type="button" class="cyw-food' + (cls ? ' ' + cls : '') + '" data-cyw="food" data-id="' + esc(f.id) + '" aria-label="' + esc(fill(T.open, { n })) + '">' +
            (src ? '<img src="' + esc(src) + '" alt="" decoding="async" loading="lazy">' : '<span class="cyw-noimg" aria-hidden="true"></span>') +
            '<span class="cyw-ft"><b>' + esc(label || n) + '</b>' + (label ? '' : '<small>' + esc(it.t[LI[lg]]) + '</small>') + '</span></button>';
    }
    /* ctx: { st, on, m, days, today, lang, img(id), say: {feel, t} | null, note, portrait() } */
    function render(ctx) {
        const X = F(); if (!X || !X.canShow(ctx.st)) return '';
        const lg = STR[ctx.lang] ? ctx.lang : 'en', T = STR[lg], i = LI[lg];
        const head = '<header class="w3-ph"><span class="w3-i" aria-hidden="true">🌸</span><b>' + esc(T.title) + '</b>' +
            (ctx.on ? '<button type="button" class="cyw-cal" data-cyw="cal" aria-label="' + esc(T.cal) + '">📅</button>' : '') + '</header>';
        const foot = (ctx.note ? '<p class="w3-note" role="status">' + esc(ctx.note) + '</p>' : '');
        if (!ctx.on) {
            return '<section class="w3 w3-pane w3-solo cyw" data-w3="cycle">' + head +
                '<div class="cyw-off"><p class="cyw-q">' + esc(T.off) + '</p><p class="cyw-s">' + esc(T.offS) + '</p>' +
                '<div class="w3-row"><button type="button" class="w3-b pri" data-cyw="on">' + esc(T.yes) + '</button><button type="button" class="w3-b" data-cyw="no">' + esc(T.no) + '</button></div></div>' + foot + '</section>';
        }
        const m = ctx.m, days = ctx.days || {}, today = ctx.today, ph = X.phaseOf(m, days, today);
        const has = !!(m && m.has && m.day), day = days[today] || {};
        const center = has ? '<span class="cyw-c"><b>' + esc(m.day) + '</b><small>' + esc(T.dayW) + '</small></span>' : '<span class="cyw-c"><b>–</b></span>';
        const sub = has ? esc(fill(T.day, { d: m.day, n: m.len })) : esc(T.noneS);
        const nxt = has ? (m.lateBy ? fill(T.late, { n: m.lateBy }) : fill(T.next, { a: nice(m.from, lg), b: nice(m.to, lg) })) : '';
        const top = '<div class="cyw-top"><div class="cyw-ring"' + (ph ? ' style="--cyw:' + COL[ph] + '"' : '') + '>' + ring(m, ph) + center + '</div>' +
            '<div class="cyw-tx"><p class="cyw-ph"' + (ph ? ' style="color:' + COL[ph] + '"' : '') + '>' + esc(ph ? T.P[ph] : T.none) + '</p><p class="cyw-s">' + sub + '</p>' + (nxt ? '<p class="cyw-s cyw-next">' + esc(nxt) + '</p>' : '') + '</div></div>';
        /* the one tap: started / ended / still on it */
        const ended = has ? X.endedSince(days, m.last, today) : '';
        let main;
        if (ph === 'period') main = '<button type="button" class="w3-b pri cyw-main" data-cyw="end">' + esc(T.ended) + '</button>';
        else if (ended === today) main = '<button type="button" class="w3-b cyw-main" data-cyw="still">' + esc(T.still) + '</button>';
        else if (has && m.last === today) main = '<button type="button" class="w3-b cyw-main on" disabled>✓ ' + esc(T.startedOk) + '</button>';
        else main = '<button type="button" class="w3-b pri cyw-main" data-cyw="start">' + esc(T.started) + '</button>';
        const on = X.feelsOn(day);
        const feel = '<p class="cyw-lab" id="cywF">' + esc(T.feelQ) + '</p><div class="cyw-feels" role="group" aria-labelledby="cywF">' + X.FEELS.map(f => {
            const o = on.indexOf(f) >= 0;
            return '<button type="button" class="w3-b cyw-chip' + (o ? ' on' : '') + '" data-cyw="feel" data-v="' + f + '" aria-pressed="' + o + '"><span aria-hidden="true">' + EMO[f] + '</span> ' + esc(T.F[f]) + '</button>';
        }).join('') + '</div>';
        const talk = ctx.say && ctx.say.t ? '<div class="cyw-say" role="status">' + (ctx.portrait ? ctx.portrait() : '') + '<p>' + esc(ctx.say.t) + '</p></div>' : '';
        const doc = on.indexOf('cramps') >= 0 ? '<p class="cyw-doc">' + esc(T.doc) + '</p>' : '';
        const p = X.pick(ph, on, today);
        const eat = '<p class="cyw-lab">' + esc(T.eat) + '</p><p class="cyw-why">' + esc(p.why[i]) + '</p><div class="cyw-foods">' + p.foods.map(f => foodBtn(f, T, lg, ctx)).join('') + '</div>';
        const swap = p.swap ? (() => { const it = X.FOODS[p.swap.k]; return '<div class="cyw-swap"><p class="cyw-lab">🍫 ' + esc(T.swap) + '</p>' + foodBtn(p.swap, T, lg, ctx, 'cyw-wide', fill(T.swapL, { x: it.instead[i], n: it.n[i] })) + '</div>'; })() : '';
        return '<section class="w3 w3-pane w3-solo cyw" data-w3="cycle"' + (ph ? ' data-cyw-ph="' + ph + '"' : '') + '>' + head + top +
            '<div class="w3-row cyw-acts">' + main + '</div>' + foot + feel + talk + doc + eat + swap +
            '<p class="cyw-fine">' + esc(T.note) + '</p></section>';
    }

    /* ---------- live ---------- */
    function ctxNow() {
        const X = F(), c = (() => { try { return Cy() && Cy().data ? Cy().data() : null; } catch (e) { return null; } })();
        const on = (() => { try { return !!(Cy() && Cy().enabled && Cy().enabled()); } catch (e) { return false; } })();
        const m = on ? (() => { try { return Cy().model(); } catch (e) { return null; } })() : null;
        return { st: state(), on, m, days: (c && c.days) || {}, today: X.dayKey(), lang: lang(), img, say: say && say.until > Date.now() ? say : null, note: noteT > Date.now() ? note : '',
            portrait: () => { try { return W.LowiPortrait && W.LowiPortrait.own ? W.LowiPortrait.own('w3cyc', { size: 40, cls: 'cyw-me' }) : ''; } catch (e) { return ''; } } };
    }
    function html() { try { return render(ctxNow()); } catch (e) { try { console.error(e); } catch (x) { } return ''; } }
    function canShow() { const X = F(); return !!(X && X.canShow(state())); }
    /* repaint only this widget, in place (the widget room keeps its scroll), and keep the keyboard focus on the same button */
    function paint() {
        if (!D) return;
        const sec = D.querySelector('#rdWard3 [data-w3="cycle"]'); if (!sec) return;
        lift(sec);
        const a = D.activeElement, keep = a && sec.contains(a) ? (a.getAttribute('data-cyw') || '') + '|' + (a.getAttribute('data-v') || '') : '';
        const h = html();
        if (!h) { sec.remove(); return; }
        sec.outerHTML = h;
        if (keep) { const p = keep.split('|'); const b = D.querySelector('#rdWard3 [data-w3="cycle"] [data-cyw="' + p[0] + '"]' + (p[1] ? '[data-v="' + p[1] + '"]' : '')) || D.querySelector('#rdWard3 [data-w3="cycle"] .cyw-main'); try { if (b) b.focus({ preventScroll: true }); } catch (e) { } }
    }
    function tell(t) { note = t; noteT = Date.now() + 3200; clearTimeout(tell.h); tell.h = setTimeout(paint, 3300); }
    function act(a, v) {
        const X = F(), C = Cy(); if (!X || !C) return false;
        const c = C.data ? C.data() : null, T = STR[lang()], today = X.dayKey();
        const m = (() => { try { return C.model(); } catch (e) { return null; } })();
        switch (a) {
            case 'on': if (c) delete c.na; if (C.setShow) C.setShow(true); break;
            case 'no': if (c) c.na = 1; if (C.setShow) C.setShow(false); break;
            case 'start': if (C.markStart && C.markStart(today, false) !== false) tell(T.savedS); break;
            case 'end': if (!c || !m || !m.last) return false; c.days = X.markEnd(c.days, m.last, today, false); C.save(); tell(T.savedE); break;
            case 'still': if (!c) return false; c.days = X.markEnd(c.days, m && m.last, today, true); C.save(); tell(T.savedU); break;
            case 'feel': {
                const K = W.LowiCycleCare; if (!c || !K || !CARE_ID[v]) return false;
                c.days = c.days || {}; const was = X.feelsOn(c.days[today]).indexOf(v) >= 0;
                const d = K.applyFeel(c.days[today], CARE_ID[v]);
                if (Object.keys(d).length) c.days[today] = d; else delete c.days[today];
                C.save();
                /* her companion's one line, only right after she turned a feeling on */
                const line = !was && X.sayFor(v);
                if (line) { say = { feel: v, t: line[LI[lang()]], until: Date.now() + 7000 }; clearTimeout(sayT); sayT = setTimeout(paint, 7100); }
                else say = null;
                break;
            }
            case 'food': {
                if (!W.LowiP2 || !W.LowiP2.open) return false;
                let ok = false; try { ok = W.LowiP2.open(v) !== false; } catch (e) { ok = false; }
                if (ok) watch();
                return ok;
            }
            case 'cal': if (W.LowiCycleWorld && W.LowiCycleWorld.open && W.LowiCycleWorld.open() !== false) { watch(); return true; } return false;
            default: return false;
        }
        try { if (W.navigator && W.navigator.vibrate) W.navigator.vibrate(8); } catch (e) { }
        try { if (W.LowiCycleDoor && W.LowiCycleDoor.paint) W.LowiCycleDoor.paint(); } catch (e) { }
        try { if (W.LowiSpirit && W.LowiSpirit.refresh) W.LowiSpirit.refresh(); } catch (e) { }
        paint();
        return true;
    }

    /* The page a tap here opened (a recipe, My cycle) sits over the widget room. Back (Escape, the phone's Back) is ONE step: it closes
       that page and the widget room stays (the widget room's own Escape would close the room as well). Read first (window, capture).
       When the page is gone, the widget shows the fresh day (a start or a feeling changed in My cycle). */
    let mine = null, mineIv = 0;
    /* the widget room places a page opened by a tap right under the block that was tapped (redesign-ward.js adopt, a .w3-popwrap), which
       can be inside this widget. Redrawing the widget would then throw the open page away, so the page's wrap moves to right after the
       widget (the same place on screen) */
    function lift(sec) {
        sec = sec || (D && D.querySelector('#rdWard3 [data-w3="cycle"]')); if (!sec) return;
        const ws = sec.querySelectorAll('.w3-popwrap');
        for (let k = ws.length - 1; k >= 0; k--) sec.after(ws[k]);
    }
    function watch() {
        [0, 60, 250].forEach(ms => setTimeout(() => lift(), ms));
        const R2 = W.LowiR2; mine = R2 && R2.top ? R2.top() : null;
        clearInterval(mineIv);
        if (!mine) return;
        mineIv = setInterval(() => { if (mine && mine.isConnected && !mine.classList.contains('off')) return; clearInterval(mineIv); mineIv = 0; mine = null; paint(); }, 400);
    }
    function onKey(e) {
        if (e.key !== 'Escape' || !mine || !mine.isConnected || mine.classList.contains('off')) return;
        const R2 = W.LowiR2, ward = W.LowiWardV3;
        if (!R2 || !R2.top || !ward || !ward.isOpen || !ward.isOpen()) return;
        const top = R2.top(); if (!top || !(top === mine || mine.classList.contains('r2-parked'))) return;
        e.preventDefault(); e.stopImmediatePropagation(); e.stopPropagation();
        try { if (R2.pageBack) R2.pageBack(top); else R2.close(top); } catch (x) { }
    }

    const CSS = '#rdWard3 .cyw .w3-ph{display:flex;align-items:center;gap:7px;margin:-2px 0 10px}#rdWard3 .cyw .w3-ph b{flex:1}' +
        '#rdWard3 .cyw-cal{width:40px;height:40px;margin:-8px -6px -8px 0;border:0;border-radius:50%;background:rgba(255,255,255,.1);font-size:17px;cursor:pointer}' +
        '#rdWard3 .cyw-top{display:flex;align-items:center;gap:14px}' +
        '#rdWard3 .cyw-ring{position:relative;flex:none;width:92px;height:92px}#rdWard3 .cyw-svg{display:block}' +
        '#rdWard3 .cyw-c{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1}' +
        '#rdWard3 .cyw-c b{font-size:28px;font-weight:800}#rdWard3 .cyw-c small{font-size:11px;opacity:.7;margin-top:2px}' +
        '#rdWard3 .cyw-tx{flex:1;min-width:0}#rdWard3 .cyw-ph{margin:0;font-size:19px;font-weight:800;line-height:1.15}' +
        '#rdWard3 .cyw-s{margin:4px 0 0;font-size:13px;opacity:.78;line-height:1.3}#rdWard3 .cyw-next{opacity:.92}' +
        '#rdWard3 .cyw-q{margin:0;font-size:18px;font-weight:800}#rdWard3 .cyw-acts{margin-top:12px}#rdWard3 .cyw-main{flex:1;min-height:44px;font-size:15px}' +
        '#rdWard3 .cyw-lab{margin:14px 0 6px;font-size:13px;font-weight:700;opacity:.85}' +
        '#rdWard3 .cyw-feels{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}' +
        '#rdWard3 .cyw-chip{min-height:44px;padding:4px 6px;font-size:13px;line-height:1.15;white-space:normal;overflow-wrap:anywhere}' +
        /* the widget room's one look (norm.css) draws every .w3-b as a 32 px dark chip with !important: the cycle widget keeps 44 px taps,
           a teal primary and a clearly lit chosen feeling */
        'html:not([data-tb-keep]) #rdWard3 .cyw .w3-b{min-height:44px!important;height:auto}' +
        'html:not([data-tb-keep]) #rdWard3 .cyw .w3-b.cyw-chip{padding:4px 6px!important}' +
        'html:not([data-tb-keep]) #rdWard3 .cyw .w3-b.pri{background:linear-gradient(180deg,#5eead4,#22b8a6)!important;color:#04222a!important;border-color:transparent!important;font-weight:700}' +
        'html:not([data-tb-keep]) #rdWard3 .cyw .w3-b.on{background:rgba(94,234,212,.3)!important;border-color:#5eead4!important;color:#e9fffb!important}' +
        '#rdWard3 .cyw-say{display:flex;align-items:center;gap:8px;margin-top:10px}#rdWard3 .cyw-say svg,#rdWard3 .cyw-say .cyw-me{flex:none;width:40px;height:40px}' +
        '#rdWard3 .cyw-say p{margin:0;padding:8px 12px;border-radius:16px 16px 16px 4px;background:rgba(255,255,255,.14);font-size:13.5px;line-height:1.3}' +
        '#rdWard3 .cyw-doc{margin:8px 0 0;font-size:12.5px;opacity:.8}' +
        '#rdWard3 .cyw-why{margin:0 0 8px;font-size:13px;line-height:1.35;opacity:.85}' +
        '#rdWard3 .cyw-foods{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}' +
        '#rdWard3 .cyw-food{display:flex;flex-direction:column;padding:0;border:1px solid rgba(255,255,255,.14);border-radius:16px;overflow:hidden;background:rgba(255,255,255,.08);text-align:left;cursor:pointer;color:inherit;font:inherit;min-width:0}' +
        '#rdWard3 .cyw-food img,#rdWard3 .cyw-noimg{display:block;width:100%;aspect-ratio:1/1;object-fit:cover;background:rgba(255,255,255,.1)}' +
        '#rdWard3 .cyw-ft{display:block;padding:6px 8px 8px}#rdWard3 .cyw-ft b{display:block;font-size:12.5px;line-height:1.2;font-weight:700;overflow-wrap:anywhere}' +
        '#rdWard3 .cyw-ft small{display:inline-block;margin-top:4px;padding:1px 7px;border-radius:999px;background:rgba(43,212,176,.22);font-size:11px}' +
        '#rdWard3 .cyw-food.cyw-wide{flex-direction:row;align-items:center;width:100%}#rdWard3 .cyw-food.cyw-wide img,#rdWard3 .cyw-food.cyw-wide .cyw-noimg{width:64px;flex:none}' +
        '#rdWard3 .cyw-food.cyw-wide .cyw-ft b{font-size:13.5px}#rdWard3 .cyw-swap .cyw-lab{margin-top:12px}' +
        '#rdWard3 .cyw-fine{margin:12px 0 0;font-size:11.5px;opacity:.6}' +
        '#rdWard3 .cyw-food:active,#rdWard3 .cyw-chip:active{transform:scale(.97)}#rdWard3 .cyw-food,#rdWard3 .cyw-chip{transition:transform .12s}' +
        '@media (prefers-reduced-motion:reduce){#rdWard3 .cyw-food,#rdWard3 .cyw-chip{transition:none}#rdWard3 .cyw-food:active,#rdWard3 .cyw-chip:active{transform:none}}' +
        '@media (max-width:340px){#rdWard3 .cyw-top{gap:10px}#rdWard3 .cyw-ring{width:80px;height:80px}#rdWard3 .cyw-svg{width:80px;height:80px}#rdWard3 .cyw-ph{font-size:17px}#rdWard3 .cyw-chip{font-size:12px;padding:6px 4px}#rdWard3 .cyw-foods{gap:6px}}';
    function css() { if (D && D.head && !D.getElementById('cywCss')) { const s = D.createElement('style'); s.id = 'cywCss'; s.textContent = CSS; D.head.appendChild(s); } }

    if (D && D.addEventListener) {
        css();
        D.addEventListener('click', e => {
            const b = e.target && e.target.closest ? e.target.closest('[data-w3="cycle"] [data-cyw]') : null;
            if (!b || b.disabled) return;
            act(b.getAttribute('data-cyw'), b.getAttribute('data-v') || b.getAttribute('data-id') || '');
        });
        W.addEventListener('keydown', onKey, true);
        D.addEventListener('visibilitychange', () => { if (!D.hidden) paint(); });
    }
    const api = { html, render, canShow, paint, act, STR, _ctx: ctxNow };
    if (typeof module === 'object' && module.exports) module.exports = api; else root.LowiCycleWidget = api;
})(typeof window !== 'undefined' ? window : globalThis);
