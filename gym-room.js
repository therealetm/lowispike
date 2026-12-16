/* LOWiSPIKE Gym (29 Nov 2026), the top of the Move screen (renderScreen in index.html calls LowiGym.html).
   Emmanuel: "That main page for the workout looks bad. It looks confusing. An 8-year-old doesn't understand it. Make it look like an actual
   gym. Gamify it just like you gamified the kitchen. So it's very simple, and a stupid person, a slow person will understand, you know, where
   to click and what to do ... the UI design all needs to be the same ... if you're gonna use emojis, create emojis for them, just like you did
   with the kitchen."
   - A dark gym in the kitchen's black, brass and walnut: a brass scoreboard on the wall (minutes this week, the 7 days, the streak), the big
     mirror (Mirror mode, camera), and the machines standing on a wooden floor, each drawn in the same flat style as the kitchen food and the
     Challenge dishes: a chair (Desk Spike Breaker), a bench with dumbbells (Seated Strength), a treadmill (walk), dumbbells to carry (Walk and
     Lift), a bed (In-Bed Training), a barbell (Deadlift, camera).
   - Tap a machine: it lights up and one card rises: its picture, one plain sentence, how long (5 to 30 min, big buttons), and one big Start.
     Start uses the Move screen's own actions (data-mv="quick" / data-mm), so the timer, the coach, saving and XP are unchanged.
   - Nothing else to read first. The old lists below stay for gear, steps and history. */
(function (W, D) {
    'use strict';
    if (!W || !D || W.LowiGym) return;
    const li = () => { let l = 'en'; try { l = (W.LowiLang && W.LowiLang.get && W.LowiLang.get()) || localStorage.getItem('lowispike.lang') || D.documentElement.lang || 'en'; } catch (e) { } l = String(l).slice(0, 2); return l === 'de' ? 1 : l === 'es' ? 2 : 0; };
    const S = {
        title: ['Gym', 'Fitnessraum', 'Gimnasio'], week: ['Today', 'Heute', 'Hoy'], min: ['min', 'Min', 'min'], streak: ['days in a row', 'Tage am Stück', 'días seguidos'],
        tap: ['Tap a machine to start', 'Tipp auf ein Gerät, um zu starten', 'Toca una máquina para empezar'], howLong: ['How long?', 'Wie lange?', '¿Cuánto tiempo?'],
        start: ['Start', 'Starten', 'Empezar'], close: ['Close', 'Schließen', 'Cerrar'], back: ['Back', 'Zurück', 'Atrás'], cam: ['Uses your camera. Nothing is recorded.', 'Nutzt deine Kamera. Nichts wird aufgenommen.', 'Usa tu cámara. No se graba nada.'],
        ate: ['Just ate? Move 10 minutes now', 'Gerade gegessen? Jetzt 10 Minuten bewegen', '¿Acabas de comer? Muévete 10 minutos'], ateGo: ['Go', 'Los', 'Vamos'], isNew: ['New', 'Neu', 'Nuevo'],
        mirror: ['Mirror', 'Spiegel', 'Espejo'], mirrorN: ['Mirror mode', 'Spiegel-Modus', 'Modo espejo'], mirrorS: ['Copy the moves in the mirror. Your coach counts with you.', 'Mach die Bewegungen im Spiegel nach. Dein Coach zählt mit.', 'Copia los movimientos en el espejo. Tu coach cuenta contigo.'],
        desk: ['Chair', 'Stuhl', 'Silla'], deskS: ['Sit on your chair. No equipment. Best right after a meal.', 'Auf deinem Stuhl. Ohne Geräte. Am besten direkt nach dem Essen.', 'En tu silla. Sin material. Mejor justo después de comer.'],
        seat: ['Bench', 'Bank', 'Banco'], seatS: ['Sit down and move arms and legs. Weights if you have them.', 'Im Sitzen Arme und Beine bewegen. Gewichte, wenn du welche hast.', 'Sentado, mueve brazos y piernas. Pesas si tienes.'],
        walk: ['Treadmill', 'Laufband', 'Cinta'], walkS: ['Walk easy, then a bit faster. At home works too.', 'Locker gehen, dann etwas schneller. Geht auch zu Hause.', 'Camina suave y luego un poco más rápido. También en casa.'],
        lift: ['Dumbbells', 'Hanteln', 'Mancuernas'], liftS: ['Walk and lift your arms. Light weights or water bottles.', 'Gehen und die Arme heben. Leichte Gewichte oder Wasserflaschen.', 'Camina y levanta los brazos. Pesas ligeras o botellas de agua.'],
        bed: ['Bed', 'Bett', 'Cama'], bedS: ['Lie down. Gentle legs, hips and arms. No getting up.', 'Hinlegen. Sanft Beine, Hüfte und Arme. Ohne Aufstehen.', 'Tumbado. Piernas, cadera y brazos suaves. Sin levantarte.'],
        hinge: ['Barbell', 'Langhantel', 'Barra'], hingeN: ['Deadlift', 'Kreuzheben', 'Peso muerto'], hingeS: ['Learn the deadlift with the camera watching your back.', 'Lern Kreuzheben, die Kamera achtet auf deinen Rücken.', 'Aprende el peso muerto con la cámara vigilando tu espalda.']
    };
    const t = k => (S[k] ? S[k][li()] || S[k][0] : k);
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    const tr = s => { try { return W.LowiLang && W.LowiLang.t ? W.LowiLang.t(s) : s; } catch (e) { return s; } };

    /* ---------- the machines, flat like the kitchen food (warm grey #d9d2c0, brass #d9b26a, walnut, steel, no outlines) ---------- */
    const SV = (inner, vb) => '<svg class="gy-svg" viewBox="' + (vb || '0 0 100 100') + '" aria-hidden="true">' + inner + '</svg>';
    const ART = {
        mirror: () => SV('<rect x="14" y="4" width="72" height="92" rx="10" fill="#b7893c"/><rect x="19" y="9" width="62" height="82" rx="7" fill="#2a3446"/><path d="M24 14l18 0-22 30z" fill="#fff" opacity=".12"/>' +
            '<g fill="#f3d99c"><circle cx="50" cy="30" r="7"/><rect x="45" y="38" width="10" height="24" rx="5"/><rect x="31" y="40" width="16" height="6" rx="3" transform="rotate(-25 39 43)"/><rect x="53" y="40" width="16" height="6" rx="3" transform="rotate(25 61 43)"/><rect x="43" y="60" width="6" height="22" rx="3" transform="rotate(10 46 60)"/><rect x="51" y="60" width="6" height="22" rx="3" transform="rotate(-10 54 60)"/></g>'),
        desk: () => SV('<ellipse cx="50" cy="92" rx="34" ry="5" fill="#000" opacity=".25"/><rect x="22" y="10" width="44" height="44" rx="10" fill="#8a5a33"/><rect x="26" y="14" width="36" height="36" rx="8" fill="#a8743f"/>' +
            '<rect x="18" y="52" width="62" height="14" rx="7" fill="#d9b26a"/><rect x="24" y="64" width="6" height="28" rx="3" fill="#6b4428"/><rect x="68" y="64" width="6" height="28" rx="3" fill="#6b4428"/><rect x="44" y="64" width="6" height="22" rx="3" fill="#553620"/>'),
        seat: () => SV('<ellipse cx="50" cy="92" rx="40" ry="5" fill="#000" opacity=".25"/><rect x="10" y="52" width="80" height="14" rx="7" fill="#2b2b2e"/><rect x="12" y="50" width="76" height="10" rx="5" fill="#c9404c"/>' +
            '<rect x="20" y="64" width="6" height="26" rx="3" fill="#8d8d94"/><rect x="74" y="64" width="6" height="26" rx="3" fill="#8d8d94"/>' +
            '<g><rect x="24" y="30" width="22" height="5" rx="2.5" fill="#c3c9d1"/><rect x="18" y="24" width="8" height="17" rx="3" fill="#2b2b2e"/><rect x="44" y="24" width="8" height="17" rx="3" fill="#2b2b2e"/></g>' +
            '<g><rect x="56" y="30" width="22" height="5" rx="2.5" fill="#c3c9d1"/><rect x="50" y="24" width="8" height="17" rx="3" fill="#2b2b2e"/><rect x="76" y="24" width="8" height="17" rx="3" fill="#2b2b2e"/></g>'),
        walk: () => SV('<ellipse cx="50" cy="93" rx="42" ry="5" fill="#000" opacity=".25"/><path d="M8 84l70-6 14 8-72 6z" fill="#2b2b2e"/><path d="M12 82l64-6 10 5-64 6z" fill="#4a4a50"/>' +
            '<rect x="70" y="20" width="6" height="60" rx="3" fill="#8d8d94" transform="rotate(8 73 50)"/><rect x="60" y="14" width="30" height="12" rx="4" fill="#2b2b2e"/><rect x="64" y="17" width="14" height="6" rx="2" fill="#6cc3f0"/>' +
            '<rect x="56" y="30" width="26" height="5" rx="2.5" fill="#c3c9d1"/>'),
        lift: () => SV('<ellipse cx="50" cy="92" rx="38" ry="5" fill="#000" opacity=".25"/>' +
            [28, 52, 76].map((y, i) => '<g transform="translate(0 ' + (i * 0) + ')"><rect x="22" y="' + (y - 3) + '" width="56" height="6" rx="3" fill="#c3c9d1"/><rect x="12" y="' + (y - 11) + '" width="14" height="22" rx="4" fill="' + ['#e5533d', '#4a90d9', '#2b2b2e'][i] + '"/><rect x="74" y="' + (y - 11) + '" width="14" height="22" rx="4" fill="' + ['#e5533d', '#4a90d9', '#2b2b2e'][i] + '"/></g>').join('')),
        bed: () => SV('<ellipse cx="50" cy="92" rx="44" ry="5" fill="#000" opacity=".25"/><rect x="6" y="36" width="10" height="52" rx="4" fill="#8a5a33"/><rect x="84" y="56" width="10" height="32" rx="4" fill="#8a5a33"/>' +
            '<rect x="10" y="58" width="82" height="18" rx="6" fill="#ece7dc"/><rect x="16" y="48" width="24" height="12" rx="6" fill="#fbfaf7"/><rect x="38" y="52" width="54" height="16" rx="6" fill="#4a90d9"/><rect x="10" y="74" width="82" height="8" rx="3" fill="#6b4428"/>'),
        hinge: () => SV('<ellipse cx="50" cy="92" rx="44" ry="5" fill="#000" opacity=".25"/><rect x="8" y="72" width="84" height="5" rx="2.5" fill="#c3c9d1"/>' +
            '<rect x="10" y="56" width="10" height="38" rx="3" fill="#2b2b2e"/><rect x="20" y="62" width="7" height="26" rx="3" fill="#e5533d"/><rect x="80" y="56" width="10" height="38" rx="3" fill="#2b2b2e"/><rect x="73" y="62" width="7" height="26" rx="3" fill="#e5533d"/>' +
            '<rect x="42" y="66" width="16" height="16" rx="3" fill="#d9b26a" opacity=".0"/>'),
        flame: () => SV('<path d="M50 8c4 20 30 28 30 56a30 30 0 0 1-60 0c0-14 8-22 14-28 2 10 8 16 14 18-4-16 0-34 2-46z" fill="#ff8a3d"/><path d="M50 50c2 10 14 14 14 26a14 14 0 0 1-28 0c0-8 6-12 8-16 2 6 4 8 6 8-2-6-2-12 0-18z" fill="#ffd25a"/>')
    };
    const MIN = [5, 10, 15, 20, 30];
    let pick = '', mins = 10, ctxCache = null;
    function station(k, label, opt) {
        opt = opt || {};
        return '<button type="button" class="gy-st gy-' + k + (pick === k ? ' on' : '') + '" data-gym="st" data-k="' + k + '" aria-label="' + esc(tr(opt.name || label)) + '">' +   /* 14 Dec 2026: the format names (ctx.name) are English; the dictionary has them in German and Spanish */
            '<span class="gy-art">' + ART[k]() + '</span><span class="gy-plate"><b>' + esc(label) + '</b>' + (opt.badge ? '<em>' + esc(opt.badge) + '</em>' : '') + '</span>' + (opt.cam ? '<i class="gy-cam" aria-hidden="true">●</i>' : '') + '</button>';
    }
    /* ctx (from index.html renderScreen): {name(k), mins, moved, goal, streak, days:[{l,on,now}], meal, hinge, has(k)} */
    function html(ctx) {
        ctxCache = ctx || {}; const c = ctxCache;
        if (!pick) mins = [5, 10, 15, 20, 30].indexOf(+c.mins) >= 0 ? +c.mins : 10;
        const days = (c.days || []).map(d => '<i class="' + (d.on ? 'on' : '') + (d.now ? ' now' : '') + '">' + esc(d.l) + '</i>').join('');
        /* 30 Nov 2026 ("Start my day" spec): the TODAY card's target is today's planned coach session when the coach is set up */
        const cg = W.LowiCoach && W.LowiCoach.goal ? +W.LowiCoach.goal() || 0 : 0; if (cg) c.goal = cg;
        const pct = Math.max(0, Math.min(100, Math.round((+c.moved || 0) / Math.max(1, +c.goal || 150) * 100)));
        let h = '<section class="gy" data-emoji aria-label="' + esc(t('title')) + '">' +
            '<div class="gy-wall"><div class="gy-board"><div class="gy-bl"><small>' + esc(t('week')) + '</small><b>' + (+c.moved || 0) + '<span>/' + (+c.goal || 150) + ' ' + esc(t('min')) + '</span></b><span class="gy-bar"><i style="width:' + pct + '%"></i></span></div>' +
            '<div class="gy-days">' + days + '</div>' + (c.streak ? '<div class="gy-str"><span class="gy-fl">' + ART.flame() + '</span><b>' + c.streak + '</b><small>' + esc(t('streak')) + '</small></div>' : '') + '</div></div>' +
            (c.meal ? '<button type="button" class="gy-ate" data-mv="quick" data-fmt="desk" data-min="10"><span class="gy-dot"></span><b>' + esc(t('ate')) + '</b><em>' + esc(t('ateGo')) + ' ›</em></button>' : '') +
            (W.LowiCoach && W.LowiCoach.heroHTML ? W.LowiCoach.heroHTML() : '') +   /* the big gold Start my day (coach.js) above the machines */
            '<p class="gy-tap">' + esc(t('tap')) + '</p>' +
            '<div class="gy-mirrorrow">' + station('mirror', t('mirror'), { name: t('mirrorN'), cam: true }) + '</div>' +
            '<div class="gy-floor">' + station('desk', t('desk'), { name: c.name && c.name('desk') }) + station('seat', t('seat'), { name: c.name && c.name('seat') }) + station('walk', t('walk'), { name: c.name && c.name('walk') }) +
            station('lift', t('lift'), { name: c.name && c.name('lift') }) + station('bed', t('bed'), { name: c.name && c.name('bed') }) + (c.hinge ? station('hinge', t('hinge'), { name: t('hingeN'), cam: true, badge: t('isNew') }) : '') + '</div>' +
            '</section>';
        return h;
    }
    function cardHTML(k) {
        const c = ctxCache || {}, cam = k === 'mirror' || k === 'hinge';
        const name = k === 'mirror' ? t('mirrorN') : k === 'hinge' ? t('hingeN') : (c.name ? tr(c.name(k)) : k);
        return '<div class="gy-card" role="dialog" aria-modal="true" aria-label="' + esc(name) + '"><div class="gy-cin">' +
            '<button type="button" class="gy-x" data-gym="x" aria-label="' + esc(t('back')) + '">‹</button>' +
            '<div class="gy-cart">' + ART[k]() + '</div><h3>' + esc(name) + '</h3><p>' + esc(t(k + 'S')) + '</p>' +
            (cam ? '<p class="gy-camn">📷 ' + esc(t('cam')) + '</p><button type="button" class="gy-go" data-mm="' + (k === 'hinge' ? 'hinge' : 'open') + '">▶ ' + esc(t('start')) + '</button>'
                : '<p class="gy-q">' + esc(t('howLong')) + '</p><div class="gy-mins">' + MIN.map(n => '<button type="button" class="gy-m' + (n === mins ? ' on' : '') + '" data-gym="min" data-n="' + n + '" aria-pressed="' + (n === mins) + '"><b>' + n + '</b><small>' + esc(t('min')) + '</small></button>').join('') + '</div>' +
                '<button type="button" class="gy-go" data-mv="quick" data-fmt="' + k + '" data-min="' + mins + '">▶ ' + esc(t('start')) + ' · ' + mins + ' ' + esc(t('min')) + '</button>') +
            '</div></div>';
    }
    /* ---------- the shelf: gear, the audiobook, steps and history, each one brass button that opens its own card ---------- */
    Object.assign(S, {
        gear: ['My gear', 'Meine Geräte', 'Mi material'], book: ['Audiobook', 'Hörbuch', 'Audiolibro'], steps: ['Steps', 'Schritte', 'Pasos'], history: ['History', 'Verlauf', 'Historial'],
        gearS: ['Tell the gym what you have at home', 'Sag dem Fitnessraum, was du zu Hause hast', 'Dile al gimnasio qué tienes en casa'], bookS: ['A spoken book while you move', 'Ein Hörbuch beim Bewegen', 'Un libro hablado mientras te mueves'],
        stepsS: ['Type your steps from your step counter', 'Trag deine Schritte vom Schrittzähler ein', 'Escribe tus pasos del contador'], historyS: ['Your last workouts', 'Deine letzten Trainings', 'Tus últimos entrenos'],
        none: ['No workouts yet. Tap a machine to start your first.', 'Noch kein Training. Tipp auf ein Gerät für dein erstes.', 'Aún no hay entrenos. Toca una máquina para el primero.'], on: ['on', 'an', 'sí'], off: ['off', 'aus', 'no']
    });
    const SH = {
        gear: () => SV('<rect x="20" y="44" width="60" height="12" rx="6" fill="#c3c9d1"/><rect x="8" y="28" width="18" height="44" rx="6" fill="#2b2b2e"/><rect x="74" y="28" width="18" height="44" rx="6" fill="#2b2b2e"/><rect x="2" y="36" width="10" height="28" rx="4" fill="#e5533d"/><rect x="88" y="36" width="10" height="28" rx="4" fill="#e5533d"/>'),
        book: () => SV('<path d="M20 58a30 30 0 0 1 60 0" fill="none" stroke="#2b2b2e" stroke-width="9"/><rect x="12" y="52" width="20" height="32" rx="9" fill="#d9b26a"/><rect x="68" y="52" width="20" height="32" rx="9" fill="#d9b26a"/>'),
        steps: () => SV('<path d="M18 70c-2-18 6-40 18-42s16 14 12 28c-3 10-6 16-6 22-2 8-22 8-24-8z" fill="#f3e4c4"/><path d="M58 50c-2-18 6-36 16-36s14 14 10 26c-3 10-6 14-6 20-2 8-18 6-20-10z" fill="#d9b26a"/>'),
        history: () => SV('<circle cx="50" cy="52" r="36" fill="#2b2b2e"/><circle cx="50" cy="52" r="30" fill="#fbf5e6"/><path d="M50 30v24l14 8" stroke="#c9404c" stroke-width="7" stroke-linecap="round" fill="none"/>')
    };
    let drawer = '';
    function shelf(parts, info) {
        info = info || {};
        const val = { gear: (info.gear || 0) + '', book: '', steps: info.steps ? Number(info.steps).toLocaleString() : '0', history: (info.sessions || 0) + '' };
        return '<div class="gy-shelf">' + ['gear', 'book', 'steps', 'history'].map(k => '<button type="button" class="gy-sb" data-gym="drawer" data-k="' + k + '"><span class="gy-sbi">' + SH[k]() + '</span><b>' + esc(t(k)) + '</b>' + (val[k] ? '<small>' + esc(val[k]) + '</small>' : '') + '</button>').join('') + '</div>' +
            '<div class="gy-drawers" hidden>' + ['gear', 'book', 'steps', 'history'].map(k => '<section class="gy-dr" data-dr="' + k + '">' + (parts[k] || (k === 'history' ? '<p class="gy-none">' + esc(t('none')) + '</p>' : '')) + '</section>').join('') + '</div>';
    }
    function openDrawer(k) {
        closeCard(); const src = D.querySelector('#mv-screen .gy-dr[data-dr="' + k + '"]'); if (!src) return; drawer = k;
        put('<div class="gy-card gy-drawer" role="dialog" aria-modal="true" aria-label="' + esc(t(k)) + '"><div class="gy-cin"><button type="button" class="gy-x" data-gym="x" aria-label="' + esc(t('back')) + '">‹</button><div class="gy-cart sm">' + SH[k]() + '</div><h3>' + esc(t(k)) + '</h3><p>' + esc(t(k + 'S')) + '</p><div class="gy-dbody"></div></div></div>');
        const body = D.querySelector('.gy-drawer .gy-dbody'); while (src.firstChild) body.appendChild(src.firstChild); body.dataset.k = k;
    }
    /* after the Move screen draws again (a step count, a gear tick), the open card shows the new content */
    function after(s) { if (drawer && !D.querySelector('.gy-drawer')) { const k = drawer; drawer = ''; openDrawer(k); } }
    function host() { return D.querySelector('#mv-screen .gy'); }
    /* 13 Dec 2026, later (Emmanuel: taps in the widget room "scroll up or down"): inside the widget room a machine's card or a
       drawer opens right under the row that was tapped, not at the end of the Move screen far below it */
    let lastBtn = null;
    function put(h) {
        const scr = D.getElementById('mv-screen'), ward = D.getElementById('rdWard3');
        const row = lastBtn && lastBtn.isConnected && ward && ward.contains(lastBtn) && lastBtn.parentElement;
        if (row && row !== scr) { row.insertAdjacentHTML('afterend', h); return; }
        (scr || D.body).insertAdjacentHTML('beforeend', h);
    }
    function openCard(k) { closeCard(); pick = k; const g = host(); if (!g) return; g.querySelectorAll('.gy-st').forEach(b => b.classList.toggle('on', b.dataset.k === k)); put(cardHTML(k)); sfx('tap'); }
    function closeCard() { const c = D.querySelector('.gy-card'); if (c) { const body = c.querySelector('.gy-dbody'), dst = body && D.querySelector('#mv-screen .gy-dr[data-dr="' + body.dataset.k + '"]'); if (body && dst) while (body.firstChild) dst.appendChild(body.firstChild); c.remove(); drawer = ''; } pick = ''; D.querySelectorAll('.gy-st.on').forEach(b => b.classList.remove('on')); }
    function sfx(n) { try { if (W.LowiSFX && W.LowiSFX.play) W.LowiSFX.play(n); } catch (e) { } }
    D.addEventListener('click', e => {
        const card = e.target.closest && e.target.closest('.gy-card');
        /* 9 Dec 2026 (LS-NO-POPUPS-3): the card is a full page now (sheet-page.css): no backdrop to tap; Back, Escape and the phone's Back close it */
        if (card && e.target.closest('[data-mv="quick"],[data-mm]')) { setTimeout(closeCard, 0); return; }
        const b = e.target.closest && e.target.closest('[data-gym]'); if (!b) return;
        const a = b.dataset.gym; if (a === 'st' || a === 'drawer') lastBtn = b;
        if (a === 'st') { openCard(b.dataset.k); return; }
        if (a === 'drawer') { openDrawer(b.dataset.k); sfx('tap'); return; }
        if (a === 'x') { closeCard(); return; }
        if (a === 'min') { mins = +b.dataset.n || 10; const k = pick; closeCard(); pick = k; put(cardHTML(k)); D.querySelectorAll('.gy-st').forEach(x => x.classList.toggle('on', x.dataset.k === k)); sfx('tap'); return; }
    });
    D.addEventListener('keydown', e => { if (e.key === 'Escape' && D.querySelector('.gy-card')) closeCard(); });
    W.LowiGym = { html, shelf, after, ART, openCard, openDrawer, closeCard, _S: S };
})(typeof window !== 'undefined' ? window : null, typeof document !== 'undefined' ? document : null);
