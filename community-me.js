/* community-me.js: your corner of Community (Oct 21 2026, Emmanuel: "Community holds the profile and everything we built; Settings
   is only the necessary stuff"). In Community, your picture (top right, #pfBtn) opens this panel instead of jumping to the Profile
   tab: you at the top, then Profile, Weight & BMI and Weight journey.
   Oct 22 2026 (Emmanuel: "remove the explore things and have the more important things in there"): the Explore list is gone (each place
   keeps its own way in, see EXPLORE_MOVED in home-settings-sleep-v2.js) and the Settings live here now: Day/night, Look & sound,
   Language, Tutorial, Account, then Delete account in red at the bottom and the version line. Every way to the old Settings sheet
   (the hold on the Community bubble, openSettings) opens this hub, so nothing lives in two places. World sound is not a row here: it
   moves inside Look & sound. Rows run through the same routes as Settings (home-settings-sleep-v2.js), so a route that is missing
   right now is simply not listed. Outside Community the picture still opens the Profile tab as before.
   Dark glass, glowing cyan edge, no emoji. Nothing here stores data.
   9 Dec 2026 (Emmanuel: "that profile icon where you get to settings ... make that an actual interface, not a pop-up ... I actually
   don't want any pop-ups anymore ... the back buttons don't work"): Settings is a real full page now (#cmePage, the design system's
   shell: lowi-design.css .ld-shell, Back top left), no bottom sheet, no grab handle, no scrim. A row that opens something closes
   this page, and when that thing is left (its Back, Escape, the phone's Back) this page comes back at the same scroll position
   (track()). A bottom sheet a row opens (My cycle, Privacy & quiet hours, Look / time of day, Notifications) is shown as a page as
   well (.cme-sub / html.cme-sub-host, community-me.css). Invite friends copies the link and stays here. */
(function (root) {
    'use strict';
    const TX = {
        en: { title: 'Settings', you: 'You', circle: 'Circle', settings: 'App', help: 'Help & info', account: 'Account', close: 'Close', back: 'Back', copied: 'Link copied', level: 'Level', guest: 'You', mine: 'Name, photo, weight, health, account' },
        de: { title: 'Einstellungen', you: 'Du', circle: 'Circle', settings: 'App', help: 'Hilfe & Info', account: 'Konto', close: 'Schlie\u00dfen', back: 'Zur\u00fcck', copied: 'Link kopiert', level: 'Level', guest: 'Du', mine: 'Name, Foto, Gewicht, Gesundheit, Konto' },
        es: { title: 'Ajustes', you: 'T\u00fa', circle: 'Circle', settings: 'App', help: 'Ayuda e info', account: 'Cuenta', close: 'Cerrar', back: 'Atr\u00e1s', copied: 'Enlace copiado', level: 'Nivel', guest: 'T\u00fa', mine: 'Nombre, foto, peso, salud, cuenta' }
    };
    /* the places that only work on Home (they press a Home control): go Home first, then run */
    /* Nov 5 2026 (owner: K\u00f6rperklang "opens in a weird place"; VR off was hard to find): worldSound and vr left HOME_FIRST.
       K\u00f6rperklang opens as a bottom sheet right over Settings, and VR is an on/off switch in its row that works in place */
    const HOME_FIRST = ['gift', 'myday'];  /* myday: its bubbles open Home's old day panels (index.html g2h); */
    const wnm = s => { try { const B = (typeof window !== 'undefined' ? window : globalThis).LowiBirthCompanion; return s && B && B.withName ? B.withName(s) : s; } catch (e) { return s; } }; /* BH-045: the user's own companion name, never the default "Misty" */
    const LABELS = {
        en: { presence: 'Privacy & quiet hours', swaps: 'My swaps', glow: 'Your glow', cycle: 'My cycle', todo: 'Finish your profile', people: 'People', posts: 'Posts & ranking', invite: 'Invite friends', rules: 'Circle rules', look: 'Look & sound', worldSound: 'Body sound', vr: 'VR', aura: 'Aura' },
        de: { presence: 'Privatsph\u00e4re & Ruhezeiten', swaps: 'Meine Swaps', glow: 'Dein Glow', cycle: 'Mein Zyklus', todo: 'Profil fertig machen', people: 'Leute', posts: 'Posts & Ranking', invite: 'Freunde einladen', rules: 'Regeln im Circle', look: 'Aussehen & Ton', worldSound: 'K\u00f6rperklang', vr: 'VR', aura: 'Aura' },
        es: { presence: 'Privacidad y horas de silencio', swaps: 'Mis swaps', glow: 'Tu glow', cycle: 'Mi ciclo', todo: 'Completa tu perfil', people: 'Gente', posts: 'Posts y ranking', invite: 'Invitar amigos', rules: 'Normas del Circle', look: 'Aspecto y sonido', worldSound: 'Sonido del cuerpo', vr: 'RV', aura: 'Aura' }
    };
    const P = 'stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"';
    const ICON = {
        sky: '<circle cx="9" cy="9" r="3.2" ' + P + '/><path d="M9 2.8v1.4M3 9h1.4M4.8 4.8l1 1M13.2 4.8l-1 1" ' + P + '/><path d="M8.5 19.5h9a3.5 3.5 0 0 0 .3-7 5 5 0 0 0-9.6 1.2A2.9 2.9 0 0 0 8.5 19.5z" ' + P + '/>',
        tabOrder: '<rect x="2.5" y="7.5" width="19" height="9" rx="4.5" ' + P + '/><path d="M9 12h6M10.8 10.2L9 12l1.8 1.8M13.2 10.2L15 12l-1.8 1.8" ' + P + '/>',   /* 27 Dec 2026: a bar with a tab that goes left or right */
        galaxyStill: '<circle cx="12" cy="12" r="2.6" ' + P + '/><path d="M3.5 12c2.2-4.6 14.8-4.6 17 0-2.2 4.6-14.8 4.6-17 0z" ' + P + '/><path d="M18 4.5v2.4M16.8 5.7h2.4" ' + P + '/>',
        presence: '<path d="M12 3l7 3v5.5c0 4.4-3 8-7 9.5-4-1.5-7-5.1-7-9.5V6z" ' + P + '/><path d="M9.2 12.2l2 2 3.8-4" ' + P + '/>',
        swaps: '<path d="M7 4h10a1 1 0 011 1v15l-6-4-6 4V5a1 1 0 011-1z" ' + P + '/>',
        glow: '<circle cx="12" cy="12" r="4" ' + P + '/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" ' + P + '/>',
        cycle: '<circle cx="12" cy="12" r="7.5" ' + P + '/><circle cx="10.6" cy="10.8" r="2.6" ' + P + '/><circle cx="15.3" cy="14.6" r="1" ' + P + '/>',
        todo: '<rect x="5" y="4" width="14" height="16.5" rx="2.5" ' + P + '/><path d="M8.5 10l2 2 4-4M8.5 16h7" ' + P + '/>',
        people: '<circle cx="9" cy="9" r="3.2" ' + P + '/><path d="M3.5 19.5a5.5 5.5 0 0 1 11 0" ' + P + '/><circle cx="16.8" cy="9.8" r="2.5" ' + P + '/><path d="M15.6 14.4a4.6 4.6 0 0 1 5.4 4.6" ' + P + '/>',
        posts: '<path d="M4 5.5h12a1.5 1.5 0 011.5 1.5v7a1.5 1.5 0 01-1.5 1.5H9l-4 3.5V7A1.5 1.5 0 014 5.5z" ' + P + '/><path d="M17.5 9H20a1 1 0 011 1v9.5L18 17h-6.5" ' + P + '/>',
        invite: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" ' + P + '/>',
        rules: '<path d="M6 4h9l3 3v13H6z" ' + P + '/><path d="M9 10h6M9 13.5h6M9 17h4" ' + P + '/>',
        aura: '<circle cx="12" cy="12" r="4" ' + P + '/><path d="M12 2.8v2M12 19.2v2M2.8 12h2M19.2 12h2M5.5 5.5l1.4 1.4M17.1 17.1l1.4 1.4M5.5 18.5l1.4-1.4M17.1 6.9l1.4-1.4" ' + P + '/>',
        vr: '<path d="M3.5 8.5h17a1 1 0 011 1v5a2 2 0 01-2 2h-3.6l-1.9-2.4a1.3 1.3 0 00-2 0l-1.9 2.4H4.5a2 2 0 01-2-2v-5a1 1 0 011-1z" ' + P + '/>',
        x: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11" ' + P + ' stroke-width="2.2"/>',
        back: '<path d="M15 5l-7 7 7 7" ' + P + '/>',
        chev: '<path d="M9.5 6l6 6-6 6" ' + P + '/>'
    };
    /* Oct 29 2026 (Emmanuel: "alles bei Community ... sinngemäß, richtig sortiert ... so wie Apple iOS mit der Einstellung", then
       "doppelt gemappte ... alles in einer Seite, schmeiß alles andere raus"): this is the ONE settings page. It opens from the
       Community name in the middle of the Circle header; the picture and the day/night button top right, the hold on the Community
       bubble, the Circle drop-down menu and the Profile tile grid are gone as ways in. Your picture card at the top opens Your details
       (name, photo, weight & BMI, health, email/password), so Profile, Weight & BMI and Account are no longer rows of their own.
       Heute nachtragen moved into My day. Each id is listed once, in one group, iOS style. */
    const GROUPS = [
        /* Dec 3 2026 (Emmanuel: "nobody uses My day ... hide it and put the support pay-what-you-want where My day goes"): the first row
           of You is Support LOWiSPIKE, a real link to his live Stripe pay-what-you-want page (SUPPORT_URL). My day is hidden here only;
           its route in home-settings-sleep-v2.js stays, so nothing else breaks. Support left Help & info so it shows once. */
        { key: 'you', ids: ['support', 'swaps', 'glow', 'cycle', 'todo'] },
        { key: 'circle', ids: ['presence', 'people', 'posts', 'invite'] },
        /* Nov 5 2026 (owner, Phase B item 4: "keep Körperklang and VR accessible from Settings"): neither had a row here (World sound sat in
           SKIP, VR was gone from every list), so the only way in was the Home HUD. Both are rows now and run Home's own controls. */
        /* Nov 5 2026: Still galaxy (galaxy-still.js, LowiGalaxyStill) sits right under the theme rows */
        /* 27 Dec 2026 (owner: "the menu bar below, I want to be able to move things ... almost every menu bar where it makes sense";
           DECISIONS.md "tabs move everywhere"): 'tabOrder' says how in one line and, once a tab was moved, puts every bar back.
           Nothing pops up about it anywhere: this line is where people read it. */
        { key: 'settings', ids: ['sky', 'galaxyStill', 'aura', 'language', 'notifications', 'look', 'worldSound', 'vr', 'tabOrder'] },
        { key: 'help', ids: ['tutorial', 'feedback', 'feedbackInbox', 'rules', 'about'] },
        { key: 'danger', ids: ['deleteAccount'] }
    ];
    const SKIP = ['catchUp', 'me', 'body', 'account'];
    /* the rows this page runs itself; every other id runs through the Settings routes (home-settings-sleep-v2.js) */
    const OWN = ['presence', 'swaps', 'glow', 'cycle', 'todo', 'people', 'posts', 'invite', 'rules', 'look'];
    const G2E = { swaps: 'swaps', glow: 'glow', todo: 'todo', posts: 'comm', look: 'look' };
    function groups(has) {
        return GROUPS.map(g => ({ key: g.key, ids: g.ids.filter(id => !SKIP.includes(id) && has(id)) })).filter(g => g.ids.length);
    }
    /* 29 Oct 2026 bug hunt: the XP under your name followed the phone's own locale (2,400 in a German app on an English phone) while
       Misty's card already formats by the app language (companion.js nf). Same rule here: de 2.400, es 2400, en 2,400. */
    const xpText = (n, l) => { let s; try { s = Number(n).toLocaleString({ de: 'de-DE', es: 'es-ES' }[l] || 'en-US'); } catch (e) { s = String(n); } return s + ' XP'; };
    const SUPPORT_URL = 'https://donate.stripe.com/14A7sMe8CchU9e23Gb4ZG05';
    const SUP = {
        en: { t: 'Support LOWiSPIKE', s: 'Pay what you want \u00b7 no credits or features' },
        de: { t: 'LOWiSPIKE unterst\u00fctzen', s: 'Zahl, was du willst \u00b7 keine Credits oder Extras' },
        es: { t: 'Apoyar LOWiSPIKE', s: 'Paga lo que quieras \u00b7 sin cr\u00e9ditos ni funciones' }
    };
    /* 9 Dec 2026, the full page. IN_PLACE: the row works on the page itself, the page stays. NO_RETURN: the row starts something
       that is not a page to come back from (the guided tour walks the app). Every other row opens a page or a sheet shown as a
       page; leaving it brings Settings back (track). */
    const IN_PLACE = ['support', 'language', 'aura', 'vr', 'invite', 'deleteAccount', 'tabOrder'], NO_RETURN = ['tutorial'];
    const PAGE = { id: 'cmePage', z: 250 };
    /* 27 Dec 2026: the tab-order line (bar-order.js). t: how, s: where, back: the action, done: said once it is done */
    const TABS_TX = {
        en: { t: 'Hold a tab to move it', s: 'The bottom bar and other menu bars', back: 'Put back the usual order', done: 'The usual order is back' },
        de: { t: 'Halte einen Tab, um ihn zu verschieben', s: 'Die Leiste unten und andere Men\u00fcleisten', back: 'Gewohnte Reihenfolge wiederherstellen', done: 'Die gewohnte Reihenfolge ist zur\u00fcck' },
        es: { t: 'Mant\u00e9n pulsada una pesta\u00f1a para moverla', s: 'La barra de abajo y otras barras de men\u00fa', back: 'Volver al orden habitual', done: 'El orden habitual ha vuelto' }
    };
    /* each language in its own words (24 Dec 2026) */
    const LANG_NAMES = [['en', 'English'], ['de', 'Deutsch'], ['es', 'Espa\u00f1ol']];
    /* what a row does to the Settings page: 'stay' | 'go' (leave, no return) | 'page' (leave, come back when that page closes) */
    function rowKind(id) { return IN_PLACE.includes(id) ? 'stay' : NO_RETURN.includes(id) ? 'go' : 'page'; }
    const core = { TX, HOME_FIRST, SKIP, OWN, GROUPS, G2E, groups, xpText, SUPPORT_URL, SUP, IN_PLACE, NO_RETURN, PAGE, LANG_NAMES, TABS_TX, rowKind };
    if (typeof module === 'object' && module.exports) module.exports = core;
    if (!root || !root.document) return;

    const D = root.document, H = D.documentElement;
    const lang = () => { const l = (H.lang || 'en').slice(0, 2); return TX[l] ? l : 'en'; };
    const S = () => root.LowiHomeSettingsSleepV2 || null;
    const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
    const svg = (k, cls) => '<svg class="' + (cls || 'cme-ico') + '" viewBox="0 0 24 24" aria-hidden="true">' + (ICON[k] || '') + '</svg>';
    let pg = null, el = null, lastFocus = null, asking = false, armed = false, openedAt = 0;
    const inCommunity = () => { const t = D.getElementById('tab-foryou'); return !!(t && (t.classList.contains('active') || t.classList.contains('on') || t.getBoundingClientRect().width > 2 && getComputedStyle(t).display !== 'none')) && !H.classList.contains('wh-home'); };
    const hasPresence = () => !!(root.LowiCommunity && typeof root.LowiCommunity.settings === 'function');
    function me() {
        let name = '', xp = 0;
        try { const s = JSON.parse(root.localStorage.getItem('lowispike.v2') || '{}'); name = (s.user && s.user.name) || ''; xp = +s.xp || 0; } catch (e) { }
        return { name, xp };
    }
    const sT = () => { const s = S(), l = lang(); return (s && s.TX && (s.TX[l] || s.TX.en)) || {}; };
    const THEME_W = { en: { t: 'App theme', day: 'Day', black: 'Dark', night: 'Night', auto: 'Auto' }, de: { t: 'App-Design', day: 'Tag', black: 'Dunkel', night: 'Nacht', auto: 'Auto' }, es: { t: 'Tema de la app', day: 'D\u00eda', black: 'Oscuro', night: 'Noche', auto: 'Auto' } };
    /* Nov 5 2026 (owner: "the App theme row is redundant, put it inside Time of day & weather, logically, like Apple would"):
       one row for the whole look. Its title names what is inside, the small line says which look is on now (like an iOS value),
       and the sheet it opens starts with the Look choice (atmosphere.js). The old separate App theme row is gone. */
    const SKY_W = { en: ['Look, time of day & weather', 'follows the sun'], de: ['Design, Tageszeit & Wetter', 'folgt der Sonne'], es: ['Aspecto, hora y tiempo', 'sigue al sol'] };
    function skySub(l) { const cur = themeNow(), W4 = THEME_W[l] || THEME_W.en, W2 = SKY_W[l] || SKY_W.en; return cur === 'auto' ? W4.auto + ' \u00b7 ' + W2[1] : W4[cur]; }
    /* which of the four is on: Auto while the day follows the clock, else Day, or the dark look that was chosen */
    function themeNow() {
        try { const A = root.LowiAtmos, st = A && A.state ? A.state() : null; if (st && st.mode === 'auto') return 'auto'; } catch (e) { }
        if (H.getAttribute('data-theme') === 'light' || H.getAttribute('data-theme') === 'sunrise') return 'day';
        const TB = root.LowiTrueBlack; return TB && TB.kind() === 'night' ? 'night' : 'black';
    }
    /* VR = Home's motion look-around (body-world-3d.js gyro). Off / On / not allowed / no sensor, said in words next to the switch */
    const VRT = { en: { on: 'On', off: 'Off', denied: 'Motion not allowed', none: 'No motion sensor here', nosig: 'No motion signal' }, de: { on: 'An', off: 'Aus', denied: 'Bewegung nicht erlaubt', none: 'Kein Bewegungssensor', nosig: 'Kein Bewegungssignal' }, es: { on: 'Activado', off: 'Desactivado', denied: 'Movimiento no permitido', none: 'Sin sensor de movimiento', nosig: 'Sin se\u00f1al de movimiento' } };
    let vrNote = '';
    function vrState() {
        const a = root.LowiWorld3D, g = a && a.gyro; if (!g) return { st: 'none' };
        let on = false, kind = 'none'; try { on = !!g.on(); kind = g.kind(); } catch (e) { }
        if (on) return { st: 'on' };
        if (kind === 'none') return { st: 'none' };
        return { st: vrNote === 'denied' ? 'denied' : vrNote === 'no' ? 'nosig' : 'off' };
    }
    /* inside the tap itself, so iPhone shows its motion permission prompt (the old row went to Home and tapped 700 ms later, outside the tap) */
    function vrToggle(b) {
        const a = root.LowiWorld3D, g = a && a.gyro; if (!g || vrState().st === 'none') return;
        const hud = D.querySelector('#whHud .wh-vr');
        let tgt = hud; if (!tgt) { tgt = D.createElement('button'); tgt.appendChild(D.createElement('span')); }
        const was = !!g.on(); vrNote = '';
        try { g.tap(tgt); } catch (e) { }
        const repaint = () => { if (!el || asking) return; if (tgt.dataset.state === 'denied' || tgt.dataset.state === 'no') vrNote = tgt.dataset.state; if (D.querySelector('.wa-panel.wa-sheet:not(.mb-ghost)')) return; const ae = D.activeElement, hit = ae && ae.closest && el.contains(ae) && ae.closest('[data-cme]'), id = hit ? hit.getAttribute('data-cme') : (!ae || ae === D.body ? 'vr' : ''); render(); const f = id && el.querySelector('[data-cme="' + id + '"]'); if (f) { try { f.focus({ preventScroll: true }); } catch (e) { } } };   /* focus stays where it was (the re-render rebuilds the rows) */
        setTimeout(repaint, 60); if (!was) { setTimeout(repaint, 900); setTimeout(repaint, 2800); }
    }
    function row(id) {
        const s = S(), l = lang(), ST = sT(), lab = wnm(LABELS[l] && LABELS[l][id]) || s.label(id);
        const ico = ICON[id] ? svg(id) : s.icon(id).replace('ss2-ico', 'cme-ico');
        /* 24 Dec 2026 (the owner: "the settings buttons and all that weird buttons"): the three languages are written out, each in its
           own language (English, Deutsch, Espa\u00f1ol), one tap changes it in place; before, three chips said EN, DE, ES */
        if (id === 'language') { return '<div class="cme-row cme-langrow" role="group" aria-label="' + esc(lab) + '">' + ico + '<span class="cme-tx"><b>' + esc(lab) + '</b></span><span class="cme-langs">' + LANG_NAMES.map(x => '<button type="button" data-lang="' + x[0] + '" lang="' + x[0] + '" aria-pressed="' + (x[0] === l) + '"' + (x[0] === l ? ' class="on"' : '') + '>' + x[1] + '</button>').join('') + '</span></div>'; }
        /* 24 Dec 2026: the row says in words whether notifications are on (the on/off switch is the first thing on its page) */
        if (id === 'notifications') { let on = null; try { const N = root.LowiN1; on = N && typeof N.get === 'function' ? N.get().on !== false : null; } catch (e) { on = null; } const stx = VRT[l] || VRT.en;
            return '<button type="button" class="cme-row" data-cme="notifications" aria-haspopup="dialog">' + ico + '<span class="cme-tx"><b>' + esc(lab) + '</b></span>' + (on == null ? '' : '<small class="cme-st' + (on ? ' cme-st-on' : '') + '" data-cme-notif>' + esc(on ? stx.on : stx.off) + '</small>') + svg('chev', 'cme-chev') + '</button>'; }
        if (id === 'sky') { const W2 = SKY_W[l] || SKY_W.en, now = skySub(l); return '<button type="button" class="cme-row" data-cme="sky" aria-haspopup="dialog" aria-label="' + esc(W2[0]) + ': ' + esc(now) + '">' + ico + '<span class="cme-tx"><b>' + esc(W2[0]) + '</b><small data-cme-look>' + esc(now) + '</small></span>' + svg('chev', 'cme-chev') + '</button>'; }
        if (id === 'vr') { const v = vrState(), stx = VRT[l] || VRT.en, txt = stx[v.st] || stx.off; /* Nov 5 2026: a real iOS switch with its state written beside it */
            return '<button type="button" class="cme-row cme-swrow" role="switch" data-cme="vr" aria-checked="' + (v.st === 'on') + '"' + (v.st === 'none' ? ' aria-disabled="true"' : '') + ' aria-label="' + esc(lab) + '" aria-describedby="cmeVrSt">' + ico + '<span class="cme-tx"><b>' + esc(lab) + '</b><small class="cme-sub" id="cmeVrSt">' + esc(txt) + '</small></span><span class="cme-sw" aria-hidden="true"><i></i></span></button>'; }
        if (id === 'worldSound') { const on = !!(root.LowiWorldAudio && root.LowiWorldAudio.on), stx = VRT[l] || VRT.en;
            return '<button type="button" class="cme-row" data-cme="worldSound" aria-haspopup="dialog">' + ico + '<span class="cme-tx"><b>' + esc(lab) + '</b></span><small class="cme-st">' + esc(on ? stx.on : stx.off) + '</small>' + svg('chev', 'cme-chev') + '</button>'; }
        /* Nov 5 2026 (owner: "can't even turn off the aura"): a plain iOS switch, the aura's name written under it while it is on */
        if (id === 'aura') { const Wh = root.LowiWorldHome, on = Wh.auraOn(), stx = VRT[l] || VRT.en; let nm = ''; try { const C2 = root.LowiWorldHomeCore, a = C2 && C2.aura(Wh.auraId()); nm = a && a.n ? (a.n[{ en: 0, de: 1, es: 2 }[l] || 0] || '') : ''; } catch (e) { }
            return '<button type="button" class="cme-row cme-swrow" role="switch" data-cme="aura" aria-checked="' + on + '" aria-label="' + esc(lab) + '" aria-describedby="cmeAuraSt">' + ico + '<span class="cme-tx"><b>' + esc(lab) + '</b><small class="cme-sub" id="cmeAuraSt">' + esc(on ? (nm ? stx.on + ' \u00b7 ' + nm : stx.on) : stx.off) + '</small></span><span class="cme-sw" aria-hidden="true"><i></i></span></button>'; }
        if (id === 'galaxyStill') { const G = root.LowiGalaxyStill, gl = G.label(l), gs = G.status(l); return '<button type="button" class="cme-row" data-cme="galaxyStill" aria-haspopup="dialog" aria-label="' + esc(gl) + ': ' + esc(gs) + '">' + ico + '<span class="cme-tx"><b>' + esc(gl) + '</b><small>' + esc(G.sub(l)) + '</small></span><small class="cme-st">' + esc(gs) + '</small></button>'; }
        if (id === 'support') { const T = SUP[l] || SUP.en; return '<a class="cme-row cme-support" data-cme="support" href="' + SUPPORT_URL + '" target="_blank" rel="noopener">' + ico + '<span class="cme-tx"><b>' + esc(T.t) + '</b><small class="cme-sub">' + esc(T.s) + '</small></span>' + svg('chev', 'cme-chev') + '</a>'; }
        /* 27 Dec 2026: a line to read (not a button: it does nothing), and under it the way back, only while a bar is not in its usual order */
        if (id === 'tabOrder') { const T = TABS_TX[l] || TABS_TX.en, moved = !!(root.LowiBarOrder && root.LowiBarOrder.changed());
            return '<div class="cme-row cme-inforow" data-cme-info="tabOrder" tabindex="-1">' + svg('tabOrder') + '<span class="cme-tx"><b>' + esc(T.t) + '</b><small class="cme-sub">' + esc(T.s) + '</small></span></div>' +
                (moved ? '<button type="button" class="cme-row cme-undo" data-cme="tabOrder"><span class="cme-ico" aria-hidden="true"></span><span class="cme-tx"><b>' + esc(T.back) + '</b></span></button>' : ''); }
        if (id === 'deleteAccount') return '<button type="button" class="cme-row cme-danger" data-cme="deleteAccount" aria-haspopup="dialog">' + ico + '<span class="cme-tx"><b>' + esc(lab) + '</b></span>' + svg('chev', 'cme-chev') + '</button>';
        return '<button type="button" class="cme-row" data-cme="' + id + '">' + ico + '<span class="cme-tx"><b>' + esc(lab) + '</b></span>' + svg('chev', 'cme-chev') + '</button>';
    }
    /* which rows exist right now: a Profile part only while Profile has it, My cycle only for whom it is on, Finish your profile only
       while steps are left */
    const PART = { swaps: '.r3a-saved', glow: '[data-act="glow"]', posts: '.r3-comm, .fy-prof', todo: '.r3-todo', look: '.r2-look, .sfx-card, .sfx-sec, [data-act=install]' };
    function hasRow(id) {
        const s = S();
        if (id === 'presence') return hasPresence();
        if (id === 'support') return !root.LIS_NATIVE;   /* same rule as before: no outside payment link inside a store build */
        if (id === 'sky') return !!(root.LowiAtmos && typeof root.LowiAtmos.openSheet === 'function');
        if (G2E[id]) { if (!(root.LowiG2E && typeof root.LowiG2E.direct === 'function')) return id === 'look' && s.has('look'); const t = D.getElementById('tab-profile'); if (t && !t.childElementCount && typeof root.renderProfile === 'function') { try { root.renderProfile(); } catch (e) { } } return !!(t && t.querySelector(PART[id])); }   /* 4 Dec 2026: the Profile page is never opened any more, so its parts are drawn (hidden) here */
        if (id === 'worldSound') return !!(root.LowiWorldAudio && typeof root.LowiWorldAudio.open === 'function');   /* Nov 5 2026: opens in place, no Home button needed */
        if (id === 'vr') return !!(root.LowiWorld3D && root.LowiWorld3D.gyro);
        if (id === 'cycle') { try { const C = root.LowiCycleWorld; return !!(C && typeof C.open === 'function' && (typeof C.eligible !== 'function' || C.eligible())); } catch (e) { return false; } }
        if (id === 'galaxyStill') { try { const G = root.LowiGalaxyStill; return !!(G && typeof G.available === 'function' && G.available()); } catch (e) { return false; } }
        if (id === 'tabOrder') return !!(root.LowiBarOrder && typeof root.LowiBarOrder.reset === 'function');
        if (id === 'aura') return !!(root.LowiWorldHome && typeof root.LowiWorldHome.setAuraOn === 'function');
        if (id === 'people') return !!(root.LowiPeopleDir && typeof root.LowiPeopleDir.open === 'function');
        if (id === 'invite') return !!(root.LowiRoomsUI && typeof root.LowiRoomsUI.invite === 'function');
        if (id === 'rules') return !!(root.LowiCommunityWelcome && typeof root.LowiCommunityWelcome.open === 'function');
        return s.has(id);
    }
    function render() {
        const s = S(), T = TX[lang()], m = me(), pf = D.getElementById('pfBtn');
        /* Nov 5 2026: draw the plain round photo at this row's own size (the header button's copy was 40 px and carried the old ring) */
        let av = ''; try { const R3 = root.LowiR3; if (R3 && typeof R3.bubble === 'function' && typeof R3.me === 'function') av = R3.bubble(R3.me(), 52); } catch (e) { }
        if (!av) av = pf ? pf.innerHTML : '';
        const gs = groups(hasRow), ver = s.version ? s.version() : '';
        const sec = g => g.key === 'danger'
            ? '<section class="cme-sec cme-sec-danger" aria-label="' + T.account + '"><div class="cme-list">' + g.ids.map(row).join('') + '</div></section>'
            : '<section class="cme-sec" aria-label="' + T[g.key] + '"><h3>' + T[g.key] + '</h3><div class="cme-list">' + g.ids.map(row).join('') + '</div></section>';
        /* iOS style: your card (picture, name, level) that opens Your details, then the groups. The title and Back are the page's
           own header (open()). */
        const h = pg && pg.querySelector('#cmeTitle'); if (h) h.textContent = T.title;
        const bk = pg && pg.querySelector('.cme-pg-back'); if (bk) bk.setAttribute('aria-label', T.back);
        el.innerHTML = '<div class="cme-body"><button type="button" class="cme-head cme-me" data-cme="me">' +
            '<span class="cme-av" aria-hidden="true">' + av + '</span>' +
            '<span class="cme-who"><b>' + esc(m.name || T.guest) + '</b><small>' + (m.xp ? xpText(m.xp, lang()) + ' \u00b7 ' : '') + esc(T.mine) + '</small></span>' + svg('chev', 'cme-chev') + '</button>' +
            gs.map(sec).join('') + (ver ? '<p class="cme-ver">' + esc(ver) + '</p>' : '') + '</div>';
    }
    /* Delete account asks first, inside the hub; only the server's ok clears the phone (home-settings-sleep-v2.js serverDelete) */
    function askDelete() {
        const s = S(), ST = sT(), signed = !!(s.signedIn && s.signedIn()), body = el && el.querySelector('.cme-body'); if (!body) return;
        asking = true;
        body.innerHTML = '<section class="cme-sec cme-del" role="alertdialog" aria-labelledby="cmeDelT" aria-describedby="cmeDelTx"><h3 id="cmeDelT">' + esc(ST.delTitle) + '</h3>' +
            '<p class="cme-del-tx" id="cmeDelTx">' + esc(signed ? ST.delBody : ST.delGuest) + '</p><div class="cme-list">' +
            '<button type="button" class="cme-row cme-danger cme-del-go" data-cme="delGo" data-guest="' + !signed + '"><span class="cme-tx"><b>' + esc(signed ? ST.delGo : ST.delGuestGo) + '</b></span></button>' +
            '<button type="button" class="cme-row" data-cme="delCancel"><span class="cme-tx"><b>' + esc(ST.delCancel) + '</b></span></button></div></section>';
        const c = body.querySelector('[data-cme="delCancel"]'); if (c) { try { c.focus({ preventScroll: true }); } catch (e) { } }
    }
    async function delGo(b) {
        const s = S(), ST = sT(); if (b.disabled) return;
        if (b.getAttribute('data-guest') === 'true') { s.wipeDevice(); return; }
        b.disabled = true; const lb = b.querySelector('b'); if (lb) lb.textContent = ST.delBusy;
        const r = await s.deleteAccount(); if (r === true) return;
        b.disabled = false; if (lb) lb.textContent = ST.delGo;
        const tx = el && el.querySelector('.cme-del-tx'); if (tx) { tx.textContent = r === 'owner' ? ST.delOwner : ST.delFail; tx.setAttribute('role', 'alert'); }
    }
    function open() {
        const s = S(); if (!s || typeof s.has !== 'function') return false;
        if (el) return true;
        stopTrack();
        lastFocus = D.activeElement; asking = false;
        /* opened by a hold, the finger is still down: the click that ends that hold must not close the page or press a row, so only a
           press that starts after it opened (or a keyboard click) counts */
        armed = false;
        const arm = () => { armed = true; };
        const T = TX[lang()];
        /* 9 Dec 2026: a full page in the design system's shell (lowi-design.css): header with Back top left, the title, one scrolling
           column. Not a sheet: no grab handle, no scrim, no slide-up, nothing to drag. */
        pg = D.createElement('div'); pg.id = PAGE.id; pg.className = 'cme-ov cme-pg ld-shell'; pg.setAttribute('data-ld-door', 'world');
        pg.setAttribute('role', 'dialog'); pg.setAttribute('aria-modal', 'true'); pg.setAttribute('aria-labelledby', 'cmeTitle');
        pg.innerHTML = '<header class="ld-head"><button type="button" class="ld-icon-btn ld-back cme-pg-back" data-cme="close" aria-label="' + esc(T.back) + '">' + svg('back') + '</button>' +
            '<h1 class="ld-head-title cme-h" id="cmeTitle">' + esc(T.title) + '</h1><span class="ld-spacer"></span></header>' +
            '<main class="ld-main cme-pg-main"><div class="ld-col"><div class="cme-in" id="cmeSheet"></div></div></main>';
        el = pg.querySelector('#cmeSheet');
        pg.addEventListener('pointerdown', arm, true);
        pg.addEventListener('click', e => { if (!armed && e.detail !== 0) { e.preventDefault(); e.stopPropagation(); return; } onClick(e); }, true);
        render(); openedAt = Date.now();
        D.body.appendChild(pg); H.classList.add('cme-open');
        if (keepScroll) { try { pg.querySelector('.cme-pg-main').scrollTop = keepScroll; } catch (e) { } keepScroll = 0; }
        const f = (keepRow && el.querySelector('[data-cme="' + keepRow + '"]')) || pg.querySelector('.cme-pg-back'); keepRow = '';
        if (f) { try { f.focus({ preventScroll: true }); } catch (e) { } }
        return true;
    }
    function close(refocus) {
        if (!el) return;
        const p = pg; pg = null; el = null; asking = false; H.classList.remove('cme-open');
        if (p) p.remove();
        if (refocus && lastFocus && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (e) { } }
    }
    /* ---- leaving for a row's own page, and coming back (9 Dec 2026) ----
       The row closed Settings and opened something of its own: a page (Your details, People, Feedback, About), or a bottom sheet
       (My cycle, Privacy & quiet hours, Look & time of day, Notifications). A sheet is shown as a page while it is up (.cme-sub on an
       R2 sheet, html.cme-sub-host for the classic sheet). When everything the row opened is gone again and you are still on the same
       screen, Settings comes back where it was. A row that changed the tab is brought back by section-nav (away()). */
    const LAYERS = '.r2-ov, #sheetwrap.open, [role="dialog"], [aria-modal="true"], .ld-shell';
    /* what a row can open that is shown as a page while it is up (marked before its first paint) */
    const SUBS = '.r2-ov, .pd-ov, .wa-panel, .rm-ob-card-wrap';
    let trackIv = 0, trackMo = null, keepScroll = 0, keepRow = '';
    function alive(x) {
        if (!x || !x.isConnected || x.hidden) return false;
        if (x.closest && x.closest('.off, .r2-parked, [inert], [aria-hidden="true"]')) return false;
        if (x.id === 'sheetwrap' && !x.classList.contains('open')) return false;
        const r = x.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false;
        const cs = getComputedStyle(x); return cs.display !== 'none' && cs.visibility !== 'hidden' && +cs.opacity > 0.05;
    }
    const layers = () => { try { return [...D.querySelectorAll(LAYERS)].filter(alive); } catch (e) { return []; } };
    const tabNow = () => { try { const L = root.LowiSections; if (L && typeof L.tab === 'function') return String(L.tab()); } catch (e) { } const t = D.querySelector('.tab.active'); return t ? t.id : ''; };
    const touring = () => { try { const T2 = root.LowiTutorial; return !!(T2 && typeof T2.isOpen === 'function' && T2.isOpen()); } catch (e) { return false; } };
    function asPage(x) {
        if (!x || !x.classList) return;
        if (x.id === 'sheetwrap') H.classList.add('cme-sub-host');
        else if (x.classList.contains('r2-sh')) { const o = x.closest('.r2-ov'); if (o) o.classList.add('cme-sub'); }
        else x.classList.add('cme-sub');   /* .r2-ov, the People list (.pd-ov), the Body sound panel, the Community rules card */
    }
    function stopTrack() {
        if (trackIv) { clearInterval(trackIv); trackIv = 0; }
        if (trackMo) { try { trackMo.disconnect(); } catch (e) { } trackMo = null; }
        H.classList.remove('cme-sub-host');
    }
    function track(before, tab0) {
        stopTrack();
        let mine = null, n = 0;
        /* a sheet is a page from its first frame: mark it the moment it is added, before it is painted */
        try {
            trackMo = new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(x => { if (x.nodeType === 1 && !before.has(x) && x.matches && (x.matches(SUBS) || x.querySelector(':scope > .rm-ob-card-wrap'))) asPage(x.classList.contains('rm-ob') ? x.querySelector('.rm-ob-card-wrap') || x : x); })));
            trackMo.observe(D.body, { childList: true });
        } catch (e) { trackMo = null; }
        trackIv = setInterval(() => {
            n++;
            if (el || tabNow() !== tab0) { stopTrack(); return; }   /* Settings is back already, or the row went to another screen */
            const now = layers().filter(x => !before.has(x));
            now.forEach(asPage);
            if (!mine) { if (now.length) { mine = now; return; } if (n < 14) return; }   /* nothing opened at all: Settings comes back */
            if (now.length) { mine = now; return; }                 /* still up, or it opened the next thing: wait for that too */
            stopTrack();
            if (touring()) return;
            open();
        }, 120);
    }
    /* the Day & night adjuster (atmosphere.js): Day / Dark / Night / Auto, the time-of-day slider, live weather, world speed.
       This page comes back when it closes (track). */
    function openSky() {
        const A = root.LowiAtmos; let sh = null;
        try { sh = A.openSheet(); } catch (x) { console.error(x); }
        if (!sh) { stopTrack(); open(); }
    }
    function leave(id) {
        const before = new Set(layers()), tab0 = tabNow(), m = pg && pg.querySelector('.cme-pg-main');
        keepScroll = m ? m.scrollTop : 0; keepRow = id; before.delete(pg);
        close(false);
        if (rowKind(id) === 'page') track(before, tab0); else { keepScroll = 0; keepRow = ''; }
    }
    function note(msg) {
        if (!pg) return;
        let n = pg.querySelector('.cme-note'); if (!n) { n = D.createElement('p'); n.className = 'cme-note'; n.setAttribute('role', 'status'); pg.appendChild(n); }
        n.textContent = msg; n.classList.remove('on'); void n.offsetWidth; n.classList.add('on');
        clearTimeout(note.t); note.t = setTimeout(() => { if (n.isConnected) n.remove(); }, 2600);
    }
    function onClick(e) {
        const b = e.target && e.target.closest && e.target.closest('[data-cme]'); if (!b) return;
        if (b.getAttribute('data-cme') === 'support') return;   /* a real link: the browser opens the Stripe page, Settings stays */
        e.preventDefault();
        const id = b.getAttribute('data-cme'), s = S();
        if (id === 'close') { close(true); return; }
        if (id === 'deleteAccount') { askDelete(); return; }
        if (id === 'delCancel') { asking = false; render(); const f = el && el.querySelector('[data-cme="deleteAccount"]'); if (f) { try { f.focus({ preventScroll: true }); } catch (e) { } } return; }
        if (id === 'delGo') { delGo(b); return; }
        /* 27 Dec 2026: every menu bar back in its usual order; the page stays, says so, and the line above keeps the focus */
        if (id === 'tabOrder') { try { root.LowiBarOrder.reset(); } catch (x) { } render(); note((TABS_TX[lang()] || TABS_TX.en).done); const f = el && el.querySelector('[data-cme-info="tabOrder"]'); if (f) { try { f.focus({ preventScroll: true }); } catch (x) { } } return; }
        /* switches work in place and the page stays open */
        if (id === 'vr') { vrToggle(b); return; }
        if (id === 'aura') { const Wh = root.LowiWorldHome; if (Wh && Wh.setAuraOn) Wh.setAuraOn(!Wh.auraOn()); render(); const f = el && el.querySelector('[data-cme="aura"]'); if (f) { try { f.focus({ preventScroll: true }); } catch (e) { } } return; }
        /* Body sound opens its own panel; it is shown as a page too and Settings comes back when it closes */
        if (id === 'worldSound') { const A = root.LowiWorldAudio; if (A && typeof A.open === 'function') { leave(id); A.open(); return; } }
        /* 9 Dec 2026: Invite friends copies the link; nothing opens, so the page stays and says so */
        if (id === 'invite') { try { root.LowiRoomsUI.invite(); } catch (x) { } note(TX[lang()].copied); return; }
        if (id === 'galaxyStill') { leave(id); try { root.LowiGalaxyStill.tap({ back: () => open() }); } catch (e) { } return; }
        leave(id);
        if (id === 'sky') { openSky(); return; }
        run(id);
    }
    /* one place that knows where each row goes; a page or sheet you open from here brings this page back when you leave it */
    function run(id) {
        const s = S();
        try {
            if (id === 'me') { const Y = root.LowiYourDetails; if (Y && typeof Y.open === 'function') Y.open({ onDone: () => open() }); else if (s) away(() => s.run('me')); return; }
            if (id === 'presence') { if (hasPresence()) root.LowiCommunity.settings(); return; }
            if (G2E[id] && root.LowiG2E && typeof root.LowiG2E.direct === 'function') { away(() => root.LowiG2E.direct(G2E[id])); return; }
            if (id === 'look') { away(() => s.run('look')); return; }
            if (id === 'cycle') { root.LowiCycleWorld.open(); return; }
            if (id === 'people') { root.LowiPeopleDir.open(); return; }
            if (id === 'rules') { root.LowiCommunityWelcome.open(); return; }
        } catch (x) { console.error(x); return; }
        if (HOME_FIRST.includes(id) && typeof root.goTab === 'function') { root.goTab('home'); setTimeout(() => s.run(id), 700); return; }
        away(() => s.run(id));
    }
    /* Oct 28 2026 (owner request 13, Emmanuel: Back from the full Profile went all the way to Home): a row that takes you to a
       page (Profile, Settings) asks the back path to bring this panel back where it was, so one Back returns here */
    function away(go) {
        const L = root.LowiSections, t0 = L && typeof L.tab === 'function' ? L.tab() : '';
        go();
        try { if (L && typeof L.reopen === 'function' && L.tab() !== t0) L.reopen(() => open()); } catch (x) { }
    }
    /* Oct 29 2026: the picture top right is gone; the Community name in the Circle header opens this page (community-rooms-ui.js) */
    D.addEventListener('keydown', e => {
        if (!el) return;
        if (D.querySelector('.wa-panel.wa-sheet:not(.mb-ghost)')) return;   /* Nov 5 2026: the K\u00f6rperklang sheet over Settings handles its own keys */
        /* the Escape (or phone Back) that closed a page opened from here brings Settings back inside that same key press: that press
           must not close Settings again */
        if (e.key === 'Escape') {
            if (Date.now() - openedAt < 250) return;
            /* Back on the delete question answers No and stays on Settings */
            if (asking) { asking = false; render(); const f = el && el.querySelector('[data-cme="deleteAccount"]'); if (f) { try { f.focus({ preventScroll: true }); } catch (x) { } } return; }
            close(true); return;
        }
        /* 24 Dec 2026: laid into the Settings room of the fourth tab (redesign-ward.js) this is part of that page, not a page over it:
           Tab leaves the list for the menu bar and the tab bar as on any page */
        if (e.key === 'Tab' && pg && !(pg.closest && pg.closest('#rdWard3'))) { const bs = [...pg.querySelectorAll('button, a[href]')]; const i = bs.indexOf(D.activeElement), last = bs.length - 1; if (e.shiftKey && i <= 0) { e.preventDefault(); bs[last].focus(); } else if (!e.shiftKey && (i === last || i < 0)) { e.preventDefault(); bs[0].focus(); } }
    });
    D.addEventListener('lowi:tab', () => close(false));
    /* 24 Dec 2026: the keyboard focus stays on the language that was just chosen (the redraw in the new language dropped it) */
    try { new MutationObserver(() => { if (!el || asking) return; const ae = D.activeElement, onLang = !!(ae && el.contains(ae) && ae.getAttribute && ae.getAttribute('data-lang')); render(); if (onLang) { const f = el.querySelector('.cme-langs button.on'); if (f) { try { f.focus({ preventScroll: true }); } catch (e) { } } } }).observe(H, { attributes: true, attributeFilter: ['lang'] }); } catch (e) { }
    root.LowiCommunityMe = Object.assign({}, core, { open, close: () => { stopTrack(); close(false); }, isOpen: () => !!el, returning: () => !!trackIv });
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : null));
