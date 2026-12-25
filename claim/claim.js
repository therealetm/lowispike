/* claim/claim.js: the hand-over page (25 Dec 2026; claim/index.html says what it is for). Steps:
   1. take the link's token out of the address (after the #, or ?t=) and clear the address bar at once; it lives only in this page's
      memory from here on, is never stored and never written to a log (this file has no log line);
   2. ask the server what the link is for (action "peek": a name, and whether the page is public). An unknown, used or replaced link
      gets one answer, and this page says "This link no longer works";
   3. the creator types an e-mail and a password and taps the one button (action "claim");
   4. then this phone signs in with exactly that e-mail and password and opens the app. If another account is signed in on this phone,
      nothing here signs in: the page says to sign out there first. The app starts a freshly claimed account from that account's own
      saved copy and nothing else (index.html, the data wall: the mark lowi.acct.enter). */
(function () {
    'use strict';
    var CFG = { url: 'https://vnfwmifmsfecascwaody.supabase.co', key: 'sb_publishable_iVA3wCYxzfWu2q8SSgieWw_adXbx4Qd' };   /* the app's public client id (index.html LOWI_CFG) */
    var C = window.LowiPrepCore, root = document.getElementById('clRoot');
    var l = (navigator.language || 'en').slice(0, 2).toLowerCase(); l = l === 'de' || l === 'es' ? l : 'en';
    document.documentElement.lang = l;
    var T = {
        en: { wait: 'One moment…', readyT: 'Your page is ready', readyN: 'Your page is ready, {n}', readyP: 'It was built for you. Set your e-mail and a password, and it is yours.',
            look: 'Look at the page', soon: 'You will see your page right after this step.', emailL: 'Your e-mail', pwL: 'Password', pwRule: 'At least 8 characters. Pick one only you know.',
            show: 'Show', hide: 'Hide', go: 'This is my page now', fine: 'After this, only you can sign in.', busy: 'One moment…',
            badT: 'This link no longer works', badP: 'It was already used, or a newer link replaced it. Ask the person who sent it for a new one.', home: 'Open LOWiSPIKE',
            netT: 'No connection', netP: 'Check your internet, then try again.', retry: 'Try again',
            e_email: 'That e-mail doesn’t look right.', e_password: 'The password needs 8 to 72 characters.',
            e_taken: 'This e-mail already has a LOWiSPIKE account. Use another e-mail here, or sign in to that account instead.', signin: 'Sign in instead',
            e_limit: 'Too many tries. Wait an hour, then try again.', e_busy: 'One moment. Then tap again.', e_fail: 'That didn’t work. Try again.',
            doneT: 'It’s yours', doneP: 'Opening your page…', otherP: 'This phone is signed in to another account. Sign out there first, then sign in with your new e-mail and password.',
            laterP: 'Now sign in with your new e-mail and password.', title: 'Your page is ready' },
        de: { wait: 'Einen Moment…', readyT: 'Deine Seite ist fertig', readyN: 'Deine Seite ist fertig, {n}', readyP: 'Sie wurde für dich gebaut. Leg deine E-Mail und ein Passwort fest, dann gehört sie dir.',
            look: 'Seite ansehen', soon: 'Deine Seite siehst du gleich nach diesem Schritt.', emailL: 'Deine E-Mail', pwL: 'Passwort', pwRule: 'Mindestens 8 Zeichen. Nimm eins, das nur du kennst.',
            show: 'Zeigen', hide: 'Verbergen', go: 'Das ist jetzt meine Seite', fine: 'Danach kannst nur noch du dich anmelden.', busy: 'Einen Moment…',
            badT: 'Dieser Link geht nicht mehr', badP: 'Er wurde schon benutzt oder durch einen neueren ersetzt. Bitte die Person, die ihn geschickt hat, um einen neuen.', home: 'LOWiSPIKE öffnen',
            netT: 'Keine Verbindung', netP: 'Prüf dein Internet und versuch es nochmal.', retry: 'Nochmal versuchen',
            e_email: 'Diese E-Mail sieht nicht richtig aus.', e_password: 'Das Passwort braucht 8 bis 72 Zeichen.',
            e_taken: 'Zu dieser E-Mail gibt es schon ein LOWiSPIKE-Konto. Nimm hier eine andere E-Mail oder melde dich stattdessen in dem Konto an.', signin: 'Stattdessen anmelden',
            e_limit: 'Zu viele Versuche. Warte eine Stunde und versuch es dann nochmal.', e_busy: 'Einen Moment. Dann tipp nochmal.', e_fail: 'Das hat nicht geklappt. Versuch es nochmal.',
            doneT: 'Sie gehört dir', doneP: 'Deine Seite wird geöffnet…', otherP: 'Auf diesem Handy ist ein anderes Konto angemeldet. Melde dich dort zuerst ab und dann mit deiner neuen E-Mail und deinem Passwort an.',
            laterP: 'Melde dich jetzt mit deiner neuen E-Mail und deinem Passwort an.', title: 'Deine Seite ist fertig' },
        es: { wait: 'Un momento…', readyT: 'Tu página está lista', readyN: 'Tu página está lista, {n}', readyP: 'Se construyó para ti. Pon tu correo y una contraseña, y es tuya.',
            look: 'Ver la página', soon: 'Verás tu página justo después de este paso.', emailL: 'Tu correo', pwL: 'Contraseña', pwRule: 'Al menos 8 caracteres. Elige una que solo tú conozcas.',
            show: 'Mostrar', hide: 'Ocultar', go: 'Ahora esta página es mía', fine: 'Después de esto, solo tú puedes entrar.', busy: 'Un momento…',
            badT: 'Este enlace ya no funciona', badP: 'Ya se usó, o un enlace más nuevo lo reemplazó. Pide uno nuevo a quien te lo envió.', home: 'Abrir LOWiSPIKE',
            netT: 'Sin conexión', netP: 'Revisa tu internet e inténtalo de nuevo.', retry: 'Intentar de nuevo',
            e_email: 'Ese correo no parece correcto.', e_password: 'La contraseña necesita de 8 a 72 caracteres.',
            e_taken: 'Este correo ya tiene una cuenta de LOWiSPIKE. Usa otro correo aquí o entra en esa cuenta.', signin: 'Entrar en esa cuenta',
            e_limit: 'Demasiados intentos. Espera una hora e inténtalo de nuevo.', e_busy: 'Un momento. Luego toca otra vez.', e_fail: 'No funcionó. Inténtalo de nuevo.',
            doneT: 'Es tuya', doneP: 'Abriendo tu página…', otherP: 'Este teléfono tiene otra cuenta abierta. Sal de ella primero y luego entra con tu nuevo correo y contraseña.',
            laterP: 'Ahora entra con tu nuevo correo y contraseña.', title: 'Tu página está lista' }
    }[l];
    document.title = T.title + ' · LOWiSPIKE';

    /* 1. the token: out of the address, into memory */
    var token = C ? C.tokenFrom(location.hash, location.search) : '';
    try { history.replaceState(null, '', location.pathname); } catch (e) { }

    function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
    function card() { root.textContent = ''; var c = el('section', 'cl-card'); root.appendChild(c); root.appendChild(el('p', 'cl-brand', 'LOWiSPIKE')); return c; }
    function link(cls, text, href) { var a = el('a', cls, text); a.href = href; return a; }
    function post(body) {
        return fetch(CFG.url + '/functions/v1/creator-prep', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: CFG.key }, body: JSON.stringify(body), referrerPolicy: 'no-referrer', cache: 'no-store' })
            .then(function (r) { return r.json().catch(function () { return { ok: false, why: 'fail' }; }); });
    }
    function bad() { var c = card(); c.appendChild(el('h1', '', T.badT)); c.appendChild(el('p', '', T.badP)); c.appendChild(link('cl-btn', T.home, '../')); }
    function net(again) { var c = card(); c.appendChild(el('h1', '', T.netT)); c.appendChild(el('p', '', T.netP)); var b = el('button', 'cl-btn', T.retry); b.type = 'button'; b.addEventListener('click', again); c.appendChild(b); }
    /* the app's own sign-in sheet, opened at the password with the e-mail already in (one-door.js reads this wish once, 30 minutes) */
    function toSignIn(email) { try { localStorage.setItem('lowi.door.go', JSON.stringify({ at: Date.now(), then: null, why: 'signin', n: '', email: email })); } catch (e) { } location.href = '../'; }
    function accountHere() { try { var j = JSON.parse(localStorage.getItem('lowi.auth') || 'null'), u = j && j.user; return !!(u && u.id && !u.is_anonymous && u.email); } catch (e) { return false; } }

    function done(page, email, how) {
        var c = card(); c.appendChild(el('h1', '', T.doneT));
        if (how === 'open') { c.appendChild(el('p', '', T.doneP)); return; }
        c.appendChild(el('p', '', how === 'other' ? T.otherP : T.laterP));
        var b = el('button', 'cl-btn', T.home); b.type = 'button';
        b.addEventListener('click', function () { if (how === 'other') location.href = '../'; else toSignIn(email); });
        c.appendChild(b);
    }
    function signIn(page, email, password) {
        if (accountHere()) { done(page, email, 'other'); return; }
        done(page, email, 'open');
        var go = function () { location.replace('../' + (page.handle ? '?u=' + encodeURIComponent(page.handle) : '')); };
        try {
            var sb = window.supabase.createClient(CFG.url, CFG.key, { auth: { persistSession: true, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'lowi.auth', storage: window.localStorage } });
            sb.auth.signInWithPassword({ email: email, password: password }).then(function (r) {
                if (r.error || !r.data || !r.data.user) { done(page, email, 'later'); return; }
                /* the app starts this account from its own saved copy and from nothing that lies on this phone (index.html, the data wall) */
                try { localStorage.setItem('lowi.acct.enter', r.data.user.id); localStorage.setItem('lowi.gate', 'done'); } catch (e) { }
                go();
            }, function () { done(page, email, 'later'); });
        } catch (e) { done(page, email, 'later'); }
    }

    function ready(page) {
        var c = card(), name = String(page.name || '').trim();
        c.appendChild(el('h1', '', name ? T.readyN.replace('{n}', name) : T.readyT));
        c.appendChild(el('p', '', T.readyP));
        if (page.public && page.handle && /^[a-z0-9][a-z0-9._]{2,23}$/.test(page.handle)) {
            var src = '../u/?' + page.handle + '&as=visitor', box = el('div', 'cl-peek'), f = document.createElement('iframe');
            f.src = src; f.title = T.look; f.setAttribute('tabindex', '-1'); f.setAttribute('aria-hidden', 'true'); f.setAttribute('loading', 'lazy'); f.setAttribute('referrerpolicy', 'no-referrer');
            box.appendChild(f); c.appendChild(box);
            var fit = function () { var w = box.clientWidth; if (w) f.style.transform = 'scale(' + (w / 390) + ')'; };
            fit(); window.addEventListener('resize', fit);
            var a = link('cl-look', T.look, src); a.target = '_blank'; a.rel = 'noopener noreferrer'; c.appendChild(a);
        } else c.appendChild(el('p', '', T.soon));
        var form = el('form'); form.noValidate = true;
        var le = el('label', 'cl-fl'); le.appendChild(el('span', '', T.emailL)); var ie = el('input'); ie.name = 'email'; ie.type = 'email'; ie.inputMode = 'email'; ie.autocomplete = 'username'; ie.autocapitalize = 'off'; ie.spellcheck = false; le.appendChild(ie);
        var lp = el('label', 'cl-fl pw'); lp.appendChild(el('span', '', T.pwL)); var ip = el('input'); ip.name = 'password'; ip.type = 'password'; ip.autocomplete = 'new-password'; ip.maxLength = 72; lp.appendChild(ip);
        var eye = el('button', 'cl-eye', T.show); eye.type = 'button'; eye.setAttribute('aria-pressed', 'false');
        eye.addEventListener('click', function () { var on = ip.type === 'password'; ip.type = on ? 'text' : 'password'; eye.textContent = on ? T.hide : T.show; eye.setAttribute('aria-pressed', String(on)); });
        lp.appendChild(eye);
        var err = el('p', 'cl-err'); err.setAttribute('role', 'alert');
        var alt = el('button', 'cl-btn ghost', T.signin); alt.type = 'button'; alt.hidden = true;
        alt.addEventListener('click', function () { toSignIn(String(ie.value || '').trim().toLowerCase()); });
        var go = el('button', 'cl-btn', T.go); go.type = 'submit';
        form.appendChild(le); form.appendChild(lp); form.appendChild(el('p', 'cl-rule', T.pwRule)); form.appendChild(err); form.appendChild(alt); form.appendChild(go); form.appendChild(el('p', 'cl-fine', T.fine));
        c.appendChild(form);
        var busy = false;
        form.addEventListener('submit', function (e) {
            e.preventDefault(); if (busy) return;
            var email = String(ie.value || '').trim().toLowerCase(), password = ip.value;
            alt.hidden = true;
            if (!C.mailOk(email)) { err.textContent = T.e_email; ie.focus(); return; }
            if (!C.passOk(password)) { err.textContent = T.e_password; ip.focus(); return; }
            busy = true; go.disabled = true; go.textContent = T.busy; err.textContent = '';
            var back = function (m, taken) { busy = false; go.disabled = false; go.textContent = T.go; err.textContent = m; alt.hidden = !taken; };
            post({ action: 'claim', t: token, email: email, password: password }).then(function (r) {
                if (r && r.ok) { token = ''; signIn(page, email, password); return; }
                var why = r && r.why;
                if (why === 'link') { token = ''; bad(); return; }
                back(T['e_' + why] || T.e_fail, why === 'taken');
            }, function () { back(T.netP, false); });
        });
    }

    /* 2. what is this link for? */
    function start() {
        if (!C || !C.hasToken(token)) { bad(); return; }
        root.textContent = ''; root.appendChild(el('p', 'cl-wait', T.wait));
        post({ action: 'peek', t: token }).then(function (r) {
            if (r && r.ok) ready({ name: String(r.name || '').slice(0, 60), handle: String(r.handle || ''), public: r.public === true });
            else if (r && r.why === 'limit') { var c = card(); c.appendChild(el('h1', '', T.netT)); c.appendChild(el('p', '', T.e_limit)); }
            else bad();
        }, function () { net(start); });
    }
    start();
    /* a second link pasted into this same tab changes only the part after "#", which loads nothing by itself: read it afresh */
    window.addEventListener('hashchange', function () { if (C && C.hasToken(C.tokenFrom(location.hash, ''))) location.reload(); });
})();
