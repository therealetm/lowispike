/* one-door.js · 20 Dec 2026: ONE door into LOWiSPIKE.
   Emmanuel, 20 Dec 2026: "Also why are still these pages appearing? Aren't they old? You need to check every door that leads to
   signing up and registering, you know when they see the App Store and when they see the sign on, and we need to make a universal
   because it's getting too much and annoying. / I've had an example, maybe we should use it. / I like how higgsfield does it".
   So: the visitor is already inside (the visitor page, the app's chat), and everything that needs an account opens this ONE sheet
   with one line that says why:

       LowiOneDoor.open({ why: 'recipe', then: { k: 'meal', h: 'lena', id: '123' } })

   (window.LowiDoor is taken by the focused doors of door-mode.js, hence LowiOneDoor.)

   why   a key of WHY below ('start', 'recipe', 'save', 'chat', 'follow', 'heart', 'companion', 'signin' ...) or {en,de,es}; n = a name
   then  what the person wanted. A plain object {k: kind, ...} survives the reload a sign-in makes: after the account is there the
         app calls LowiOneDoor.resume() and the handler registered with LowiOneDoor.handle(kind, fn) gets it. A function runs once,
         only when no reload happened in between.

   Two ways to work, never two sign-up paths:
   - inside the app (index.html sets window.LowiOneDoorHost = {signin(form), signup(form), online(), name(), oauth(p), settings()}):
     email -> password. The sheet first tries to sign in with the app's own doSignin; when nothing matches it asks the first name and
     creates the account with the app's own doSignup (profile, star sign, setup, invite codes: all theirs). "Forgot password?" is
     pw-reset.js (the same data-r2a="forgot" button). Apple / Google buttons show only for providers the server's public auth
     settings report as enabled (host.settings(), cached 6 h): never a dead button.
   - anywhere else (the visitor page u/index.html): the same sheet with the same email field. Continue remembers the wish and the
     email (localStorage lowi.door.go, 30 minutes) and goes to the app, where the sheet is open again at the password. One flow.
   No XP. Nothing is sent anywhere by this file except through the host. Reduced motion: no slide (one-door.css).
   27 Dec 2026 (door-fit; Emmanuel: "there's this weird button that says, I think sign in or register or whatever, that just doesn't
   fit in my app. Don't just throw ugly stuff at the wall."): the floating "Get started" pill (#odPill) is gone. The way to the
   account now stands where a room's content would be: accountHTML() gives a room its two buttons ("Create free account" and "I have
   an account"), and the room says in its own words what it is (community-chat.js draws them in the empty Chat). Any element with
   data-od-door="<why>" opens the sheet. Still one sheet, one flow. */
(function (W, D) {
    'use strict';
    if (W.LowiOneDoor) return;
    const GO = 'lowi.door.go', PROV = 'lowi.door.prov', GO_MS = 30 * 60 * 1000, PROV_MS = 6 * 3600 * 1000;
    const WHY = {
        start: ['Join LOWiSPIKE', 'Mach mit bei LOWiSPIKE', 'Únete a LOWiSPIKE'],
        signin: ['Log in or sign up', 'Anmelden oder registrieren', 'Inicia sesión o regístrate'],
        recipe: ['Read the recipe', 'Rezept lesen', 'Leer la receta'],
        save: ['Save this meal', 'Diese Mahlzeit speichern', 'Guardar esta comida'],
        chat: ['Join the chat', 'Im Chat mitreden', 'Únete al chat'],
        follow: ['Follow {n}', '{n} folgen', 'Seguir a {n}'],
        heart: ['Send a heart', 'Ein Herz senden', 'Enviar un corazón'],
        companion: ['Meet your companion', 'Lerne deinen Begleiter kennen', 'Conoce a tu compañero'],
        scan: ['Scan your food', 'Dein Essen scannen', 'Escanea tu comida'],
        cook: ['Cook with LOWiSPIKE', 'Mit LOWiSPIKE kochen', 'Cocina con LOWiSPIKE'],
        move: ['Start moving', 'Loslegen mit Bewegung', 'Empieza a moverte'],
        shop: ['Open the shop', 'Den Shop öffnen', 'Abrir la tienda'],
        profile: ['Make your profile', 'Dein Profil anlegen', 'Crea tu perfil'],
        studio: ['Open the Studio', 'Das Studio öffnen', 'Abrir el Studio'],
        post: ['Post your food', 'Dein Essen posten', 'Publica tu comida'],
        keep: ['Save your progress', 'Fortschritt sichern', 'Guarda tu progreso']
    };
    const TX = {
        /* 27 Dec 2026 (door-fit): the line under the why says what you get (before: "Free. One account for everything.") */
        sub: ['Free. It keeps your things and you can talk to people.', 'Kostenlos. Es sichert deine Sachen, und du kannst mit anderen reden.', 'Gratis. Guarda tus cosas y puedes hablar con la gente.'],
        subRecipe: ['Join free and it opens right here.', 'Kostenlos dabei sein, dann öffnet es sich hier.', 'Únete gratis y se abre aquí mismo.'],
        subStudio: ['Free. You go straight back to the Studio.', 'Kostenlos. Danach geht es direkt zurück ins Studio.', 'Gratis. Después vuelves directo al Studio.'],
        subKeep: ['Free. Everything you did so far moves into your account.', 'Kostenlos. Alles, was du bisher gemacht hast, kommt in dein Konto.', 'Gratis. Todo lo que has hecho pasa a tu cuenta.'],
        subBack: ['Your account brings everything back.', 'Dein Konto bringt alles zurück.', 'Tu cuenta lo trae todo de vuelta.'],
        /* 25 Dec 2026 (Creator pages): a prepared account signs in with a username, so the one field takes either */
        email: ['Email or username', 'E-Mail oder Benutzername', 'Correo o usuario'],
        go: ['Continue', 'Weiter', 'Continuar'],
        or: ['or', 'oder', 'o'],
        apple: ['Continue with Apple', 'Mit Apple fortfahren', 'Continuar con Apple'],
        google: ['Continue with Google', 'Mit Google fortfahren', 'Continuar con Google'],
        fine: ['By continuing you agree to the {a}Legal notice{z} and the {b}Privacy policy{z}.', 'Mit „Weiter“ stimmst du dem {a}Impressum{z} und dem {b}Datenschutz{z} zu.', 'Al continuar aceptas el {a}Aviso legal{z} y la {b}Privacidad{z}.'],
        pwT: ['Your password', 'Dein Passwort', 'Tu contraseña'],
        pwFor: ['For {e}', 'Für {e}', 'Para {e}'],
        pw: ['Password', 'Passwort', 'Contraseña'],
        pwHint: ['New here? Pick one with 8 or more characters.', 'Neu hier? Wähl eins mit mindestens 8 Zeichen.', '¿Nuevo aquí? Elige una de 8 caracteres o más.'],
        show: ['Show password', 'Passwort zeigen', 'Mostrar contraseña'],
        forgot: ['Forgot password?', 'Passwort vergessen?', '¿Olvidaste la contraseña?'],
        newT: ['Nice to meet you', 'Schön, dass du da bist', 'Encantados de conocerte'],
        newS: ['No account for {e} yet. Your first name and you are in.', 'Für {e} gibt es noch kein Konto. Dein Vorname, und du bist drin.', 'Aún no hay cuenta para {e}. Tu nombre y ya estás dentro.'],
        name: ['First name', 'Vorname', 'Nombre'],
        create: ['Create my free account', 'Mein kostenloses Konto anlegen', 'Crear mi cuenta gratis'],
        have: ['I have an account: try the password again', 'Ich habe ein Konto: Passwort nochmal versuchen', 'Ya tengo cuenta: probar la contraseña otra vez'],
        badMail: ['That email doesn’t look right.', 'Diese E-Mail sieht nicht richtig aus.', 'Ese correo no parece correcto.'],
        short: ['No account matches yet. A new password needs 8 or more characters.', 'Noch kein passendes Konto. Ein neues Passwort braucht mindestens 8 Zeichen.', 'Aún no coincide ninguna cuenta. Una contraseña nueva necesita 8 caracteres o más.'],
        userWrong: ['That username and password don’t match.', 'Benutzername und Passwort passen nicht zusammen.', 'Ese usuario y esa contraseña no coinciden.'],
        wrong: ['This email has an account, and that password didn’t match.', 'Zu dieser E-Mail gibt es ein Konto, aber das Passwort passt nicht.', 'Este correo ya tiene cuenta y esa contraseña no coincide.'],
        offline: ['No connection. Check your internet and try again.', 'Keine Verbindung. Prüf dein Internet und versuch es nochmal.', 'Sin conexión. Revisa tu internet e inténtalo de nuevo.'],
        close: ['Close', 'Schließen', 'Cerrar'],
        back: ['Back', 'Zurück', 'Atrás'],
        /* 27 Dec 2026 (door-fit): the two buttons a room shows a person without an account (accountHTML). "Get started" said nothing. */
        make: ['Create free account', 'Kostenloses Konto anlegen', 'Crear cuenta gratis'],
        haveAcc: ['I have an account', 'Ich habe schon ein Konto', 'Ya tengo cuenta'],
        wait: ['One moment…', 'Einen Moment…', 'Un momento…']
    };
    const li = l => (l === 'de' ? 1 : l === 'es' ? 2 : 0);
    function lang() {
        let l = '';
        try { l = (W.LowiLang && W.LowiLang.get && W.LowiLang.get()) || ''; } catch (e) { l = ''; }
        if (!l) { try { l = D.documentElement.lang || ''; } catch (e) { l = ''; } }
        l = String(l).slice(0, 2).toLowerCase(); return l === 'de' || l === 'es' ? l : 'en';
    }
    function fill(s, v) { return String(s).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] != null ? v[k] : m)); }
    function t(k, v, l) { const r = TX[k]; return r ? fill(r[li(l || lang())], v) : k; }
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    /* the one line that says why: a key, or {en,de,es}; anything else is the plain "Join LOWiSPIKE" */
    function whyText(why, n, l) {
        l = l || lang(); const name = String(n == null ? '' : n).trim().slice(0, 40);
        if (why && typeof why === 'object') { const s = why[l] || why.en || ''; if (s) return fill(String(s).slice(0, 60), { n: name }); }
        let r = WHY[String(why || '')] || WHY.start;
        if (r === WHY.follow && !name) r = WHY.start;
        return fill(r[li(l)], { n: name });
    }
    const mailOk = s => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(s || '').trim());
    /* 25 Dec 2026 (Creator pages): a username (creator-prep-core.js holds the same rule; a test compares them). Text without @:
       small letters and numbers with single . _ - in between, 3 to 30. A username can sign in; it can never create an account. */
    const USER_RE = /^[a-z0-9]+(?:[._-][a-z0-9]+)*$/;
    const userOk = s => { s = String(s || '').trim().toLowerCase(); return s.indexOf('@') < 0 && s.length >= 3 && s.length <= 30 && USER_RE.test(s); };
    const idOk = s => mailOk(s) || userOk(s);
    /* which sign-in buttons may show: only providers the server's public settings say are on, and only ones this sheet can draw */
    function providers(settings) {
        const x = settings && settings.external; if (!x || typeof x !== 'object') return [];
        return ['apple', 'google'].filter(p => x[p] === true);
    }
    /* what a failed sign-in / sign-up means for the next step */
    function kind(err) {
        const m = String(err && (err.message || err.error_description || err) || '');
        if (/already (been )?registered|already exists|email_exists|user_already_exists/i.test(m)) return 'exists';
        if (/invalid login|invalid credentials|invalid_grant/i.test(m)) return 'nomatch';
        return 'other';
    }
    /* a wish that may be kept across a page load: a small plain object with a kind, nothing else */
    function cleanThen(th) {
        if (!th || typeof th !== 'object' || typeof th.k !== 'string' || !/^[a-z][a-z0-9-]{0,23}$/.test(th.k)) return null;
        const o = { k: th.k };
        for (const key of Object.keys(th)) { if (key === 'k' || !/^[a-z][a-zA-Z0-9]{0,11}$/.test(key)) continue; const v = th[key]; if (typeof v === 'string' ? v.length <= 200 : typeof v === 'number' && isFinite(v) || typeof v === 'boolean') o[key] = v; }
        return o;
    }
    /* 27 Dec 2026 (door-fit): the way to the account as part of a room's own content: one main button and one quiet line under it.
       The room wraps it in its own card and says what the room is; a tap opens the one sheet with the room's why line. */
    function accountHTML(o, l) {
        o = o || {}; l = l || lang(); const why = /^[a-z]{2,12}$/.test(String(o.why || '')) && WHY[o.why] ? o.why : 'start';
        return '<div class="od-entry" data-noi18n data-sfx="none"><button type="button" class="od-entry-go" data-od-door="' + why + '">' + esc(t('make', null, l)) + '</button>' +
            '<button type="button" class="od-entry-have" data-od-door="signin">' + esc(t('haveAcc', null, l)) + '</button></div>';
    }
    const core = { WHY, TX, accountHTML, whyText, mailOk, userOk, idOk, USER_RE, providers, kind, cleanThen, t, li };
    if (typeof module !== 'undefined' && module.exports) { module.exports = core; }
    if (!D.createElement) return;

    const IC = {
        x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18"/></svg>',
        back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M15 5l-7 7 7 7"/></svg>',
        eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M2 12s3.600-7 10-7 10 7 10 7-3.600 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
        apple: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M16.4 12.7c0-2.300 1.900-3.400 2-3.500-1.100-1.600-2.800-1.800-3.400-1.800-1.400-.1-2.800.9-3.500.9s-1.800-.8-3-.8c-1.500 0-3 .9-3.800 2.300-1.600 2.800-.4 7 1.200 9.300.8 1.100 1.700 2.400 2.900 2.300 1.200 0 1.600-.7 3-.7s1.800.7 3 .7 2-1.100 2.800-2.300c.9-1.300 1.200-2.500 1.300-2.600-.1 0-2.500-1-2.500-3.800zM14.100 5.900c.6-.8 1.100-1.900 1-3-.9 0-2.100.6-2.800 1.400-.6.7-1.100 1.800-1 2.900 1.100.1 2.100-.5 2.800-1.300z"/></svg>',
        google: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="#4285F4" d="M22.500 12.200c0-.7-.1-1.400-.2-2H12v3.900h5.900a5 5 0 0 1-2.200 3.300v2.700h3.500c2.100-1.900 3.300-4.700 3.300-7.900z"/><path fill="#34A853" d="M12 23c3 0 5.500-1 7.300-2.700l-3.500-2.700c-1 .7-2.300 1.100-3.800 1.100-2.900 0-5.300-1.900-6.200-4.600H2.200v2.800A11 11 0 0 0 12 23z"/><path fill="#FBBC05" d="M5.800 14.100a6.600 6.600 0 0 1 0-4.200V7.100H2.200a11 11 0 0 0 0 9.800l3.600-2.800z"/><path fill="#EA4335" d="M12 5.400c1.600 0 3.100.6 4.200 1.600l3.100-3.100A11 11 0 0 0 2.200 7.100l3.600 2.800C6.700 7.300 9.100 5.400 12 5.400z"/></svg>'
    };
    const host = () => W.LowiOneDoorHost || null;
    const reduced = () => { try { return W.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
    /* the app's folder from wherever this file runs (u/ sits one folder down): the folder one-door.js itself was loaded from */
    const HERE = (() => { try { const s = D.currentScript && D.currentScript.src; return s ? new URL('.', s).href : ''; } catch (e) { return ''; } })();
    function appHref(extra) { try { return new URL(extra || '', HERE || W.location.href).href; } catch (e) { return extra || './'; } }

    let cur = null;        /* the open sheet: {el, scrim, opts, step, email, pw, fn, last} */
    let memThen = null;    /* a function wish, for a sign-up without reload */
    const handlers = {};

    function keep(th, why, n, email) {
        const c = cleanThen(th);
        try { W.localStorage.setItem(GO, JSON.stringify({ at: Date.now(), then: c, why: typeof why === 'string' ? why : '', n: String(n || '').slice(0, 40), email: idOk(email) ? String(email).trim().toLowerCase().slice(0, 120) : '' })); } catch (e) { }
    }
    function kept() {
        try { const j = JSON.parse(W.localStorage.getItem(GO) || 'null'); if (j && Date.now() - (+j.at || 0) < GO_MS) return j; if (j) W.localStorage.removeItem(GO); } catch (e) { }
        return null;
    }
    function forget() { try { W.localStorage.removeItem(GO); } catch (e) { } }

    /* ---- providers: asked once, cached; nothing is drawn until the answer says a provider is on ---- */
    let provList = null, provAsk = null;
    function provCached() { try { const j = JSON.parse(W.localStorage.getItem(PROV) || 'null'); if (j && Array.isArray(j.l) && Date.now() - (+j.at || 0) < PROV_MS) return j.l.filter(p => p === 'apple' || p === 'google'); } catch (e) { } return null; }
    function loadProviders() {
        if (provList) return Promise.resolve(provList);
        const c = provCached(); if (c) { provList = c; return Promise.resolve(c); }
        const h = host(); if (!h || typeof h.settings !== 'function' || typeof h.oauth !== 'function') return Promise.resolve([]);
        if (!provAsk) provAsk = Promise.resolve().then(() => h.settings()).then(s => { provList = providers(s); try { W.localStorage.setItem(PROV, JSON.stringify({ at: Date.now(), l: provList })); } catch (e) { } return provList; }, () => { provAsk = null; return []; });
        return provAsk;
    }
    function provHTML(list, l) { return list.map(p => '<button type="button" class="od-btn ' + p + '" data-od="oauth" data-p="' + p + '">' + IC[p] + '<span>' + esc(t(p, null, l)) + '</span></button>').join(''); }

    /* ---- the sheet ---- */
    function html(o, l) {
        const inApp = !!host(), why = whyText(o.why, o.n, l), sub = o.sub ? whyText(o.sub, o.n, l) : t(o.why === 'recipe' ? 'subRecipe' : o.why === 'studio' ? 'subStudio' : o.why === 'signin' ? 'subBack' : o.why === 'keep' ? 'subKeep' : 'sub', null, l);
        const fine = fill(TX.fine[li(l)], { a: '<a href="' + esc(appHref('impressum.html')) + '" target="_blank" rel="noopener">', b: '<a href="' + esc(appHref('privacy.html')) + '" target="_blank" rel="noopener">', z: '</a>' });
        let h = '<div class="od-grab" aria-hidden="true"></div>' +
            '<button type="button" class="od-bk" data-od="back" hidden aria-label="' + esc(t('back', null, l)) + '">' + IC.back + '</button>' +
            '<button type="button" class="od-x" data-od="close" aria-label="' + esc(t('close', null, l)) + '">' + IC.x + '</button>' +
            '<div class="od-logo"><img alt="" width="30" height="30" src="' + esc(appHref('icon-192.png')) + '"><span>LOW<i>i</i>SPIKE</span></div>' +
            '<h2 class="od-why" id="odWhy" data-why="' + esc(why) + '">' + esc(why) + '</h2><p class="od-sub" id="odSub" data-sub="' + esc(sub) + '">' + esc(sub) + '</p>';
        if (!inApp) {
            /* outside the app: the same email field; Continue takes the wish and the email along to the app */
            return h + '<div class="od-body"><form class="od-form" novalidate action="' + esc(o.app || appHref('./')) + '">' +
                '<label class="od-fl"><span>' + esc(t('email', null, l)) + '</span><input class="od-in" name="email" type="email" inputmode="email" autocomplete="username" autocapitalize="off" spellcheck="false" placeholder="' + esc(t('email', null, l)) + '" required></label>' +
                '<div class="od-err" role="alert"></div><button class="od-btn pri" type="submit">' + esc(t('go', null, l)) + '</button></form></div><p class="od-fine">' + fine + '</p>';
        }
        h += '<div class="od-body">' +
            '<div class="od-step" data-step="email"><div class="od-prov" id="odProv"></div><div class="od-or" id="odOr" hidden>' + esc(t('or', null, l)) + '</div></div>' +
            /* one form for all steps: the app's own doSignin / doSignup read form.name, form.email, form.password and write into .r2-err;
               pw-reset.js finds form.r2-form and its email field. Fields of other steps are only hidden, so the values stay. */
            '<form class="od-form r2-form" novalidate autocomplete="on">' +
            '<label class="od-fl od-step" data-step="email"><span>' + esc(t('email', null, l)) + '</span><input class="od-in" name="email" type="email" inputmode="email" autocomplete="username" autocapitalize="off" spellcheck="false" placeholder="' + esc(t('email', null, l)) + '" required></label>' +
            '<label class="od-fl pw od-step" data-step="pw" hidden><span>' + esc(t('pw', null, l)) + '</span><input class="od-in" name="password" type="password" autocomplete="current-password" placeholder="' + esc(t('pw', null, l)) + '" required>' +
            '<button type="button" class="od-eye" data-od="eye" aria-label="' + esc(t('show', null, l)) + '">' + IC.eye + '</button></label>' +
            '<p class="od-hint od-step" data-step="pw" hidden>' + esc(t('pwHint', null, l)) + '</p>' +
            '<label class="od-fl od-step" data-step="new" hidden><span>' + esc(t('name', null, l)) + '</span><input class="od-in" name="name" autocomplete="given-name" maxlength="40" placeholder="' + esc(t('name', null, l)) + '"></label>' +
            '<div class="od-err r2-err" role="alert"></div>' +
            '<button class="od-btn pri" type="submit" data-go="' + esc(t('go', null, l)) + '" data-create="' + esc(t('create', null, l)) + '">' + esc(t('go', null, l)) + '</button>' +
            '</form>' +
            '<div class="od-links od-step" data-step="pw" hidden><button type="button" class="od-link" data-r2a="forgot">' + esc(t('forgot', null, l)) + '</button></div>' +
            '<div class="od-links od-step" data-step="new" hidden><button type="button" class="od-link" data-od="retry">' + esc(t('have', null, l)) + '</button></div>' +
            '<div class="od-extra od-step" data-step="email">' + (o.__extra || '') + '</div>' +
            '</div><p class="od-fine od-step" data-step="email">' + fine + '</p>';
        return h;
    }
    function setStep(s, step) {
        s.step = step; const el = s.el, l = s.l;
        el.querySelectorAll('.od-step').forEach(n => { n.hidden = n.getAttribute('data-step') !== step; });
        const why = el.querySelector('#odWhy'), sub = el.querySelector('#odSub'), bk = el.querySelector('.od-bk'), go = el.querySelector('button[type="submit"]'), f = el.querySelector('form');
        const em = f ? f.email.value.trim() : '';
        if (bk) bk.hidden = step === 'email';
        if (why) why.textContent = step === 'pw' ? t('pwT', null, l) : step === 'new' ? t('newT', null, l) : why.getAttribute('data-why');
        if (sub) { if (step === 'pw') sub.innerHTML = fill(esc(TX.pwFor[li(l)]), { e: '<b>' + esc(em) + '</b>' }); else if (step === 'new') sub.innerHTML = fill(esc(TX.newS[li(l)]), { e: '<b>' + esc(em) + '</b>' }); else sub.textContent = sub.getAttribute('data-sub'); }
        if (go) { go.textContent = step === 'new' ? go.getAttribute('data-create') : go.getAttribute('data-go'); go.disabled = false; go.classList.remove('busy'); }
        if (f) { f.password.autocomplete = step === 'new' ? 'new-password' : 'current-password'; f.name.required = step === 'new'; }
        say(s, '');
        const foc = step === 'email' ? f && f.email : step === 'pw' ? f && f.password : f && f.name;
        if (foc && s.focus !== false) setTimeout(() => { try { foc.focus({ preventScroll: true }); } catch (e) { } }, reduced() ? 0 : 360);
    }
    function say(s, m) { const e = s.el.querySelector('.od-err'); if (e) { e.textContent = m || ''; e.style.color = ''; } }

    async function submit(s) {
        const h = host(), f = s.el.querySelector('form'), l = s.l; if (!h || !f || s.busy) return;
        const em = f.email.value.trim().toLowerCase(); f.email.value = em;
        if (s.step === 'email') { if (!idOk(em)) { say(s, t('badMail', null, l)); f.email.focus(); return; } setStep(s, 'pw'); return; }
        if (h.online && !h.online()) { say(s, t('offline', null, l)); return; }
        s.busy = true; f.__r2err = null; f.__r2ok = false;
        try {
            if (s.step === 'pw') {
                if (!f.password.value) { f.password.focus(); return; }
                await h.signin(f);                       /* a match reloads the app signed in (index.html doSignin) */
                const k = f.__r2err ? kind(f.__r2err) : '';
                if (k === 'nomatch') {
                    /* a username belongs to a prepared account: a wrong one never leads to "create an account" */
                    if (userOk(em)) { say(s, t('userWrong', null, l)); return; }
                    if (f.password.value.length < 8) { say(s, t('short', null, l)); return; }
                    let nm = ''; try { nm = String((h.name && h.name()) || '').trim(); } catch (e) { nm = ''; }
                    f.name.value = f.name.value || nm;
                    setStep(s, 'new');
                }
                return;
            }
            if (!f.name.value.trim()) { f.name.focus(); return; }
            await h.signup(f);                           /* index.html doSignup: the account, the profile, then setup */
            if (f.__r2err && kind(f.__r2err) === 'exists') { setStep(s, 'pw'); say(s, t('wrong', null, l)); return; }
            if (f.__r2ok) done(s);                      /* validation that did not pass leaves the form's own message up */
        } finally { s.busy = false; }
    }
    /* the account is there and the page did not reload: close, then what they wanted */
    function done(s) {
        const fn = memThen; memThen = null;
        shut(s, true);
        try { D.dispatchEvent(new W.CustomEvent('lowi:door-done')); } catch (e) { }
        if (typeof fn === 'function') { forget(); setTimeout(() => { try { fn(); } catch (e) { } }, 420); }
    }

    function open(o) {
        o = o || {};
        if (cur) shut(cur, true);
        const h = host();
        if (h && h.signedIn && h.signedIn()) { if (typeof o.then === 'function') { try { o.then(); } catch (e) { } } else if (o.then) run(cleanThen(o.then)); return null; }
        const l = lang();
        const scrim = D.createElement('div'); scrim.className = 'od-scrim'; scrim.setAttribute('data-od', 'close');
        const el = D.createElement('div'); el.className = 'od-sheet'; el.id = 'odSheet'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'odWhy'); el.setAttribute('data-noi18n', ''); el.setAttribute('data-sfx', 'none');
        let extra = ''; try { extra = h && h.extra ? String(h.extra() || '') : ''; } catch (e) { extra = ''; }
        el.innerHTML = html(Object.assign({}, o, { __extra: extra }), l);
        const s = cur = { el, scrim, opts: o, l, step: 'email', busy: false, last: D.activeElement, focus: o.focus };
        memThen = typeof o.then === 'function' ? o.then : null;
        keep(o.then, o.why, o.n);
        D.body.appendChild(scrim); D.body.appendChild(el);
        D.documentElement.classList.add('od-open');
        const f = el.querySelector('form');
        if (f && !h) {
            f.addEventListener('submit', e => {
                e.preventDefault(); e.stopPropagation();
                const em = f.email.value.trim().toLowerCase();
                if (!idOk(em)) { say(s, t('badMail', null, l)); f.email.focus(); return; }
                keep(o.then, o.why, o.n, em); s.going = true;
                W.location.href = o.app || appHref('./');
            });
            if (s.focus !== false) setTimeout(() => { try { f.email.focus({ preventScroll: true }); } catch (e) { } }, reduced() ? 0 : 360);
        }
        if (f && h) {
            f.__door = true;
            f.addEventListener('submit', e => { e.preventDefault(); e.stopPropagation(); submit(s); });
            if (o.email && idOk(o.email)) f.email.value = String(o.email).trim().toLowerCase();
            setStep(s, f.email.value && o.step === 'pw' ? 'pw' : 'email');
            loadProviders().then(list => { if (cur !== s || !list.length) return; const p = el.querySelector('#odProv'), or = el.querySelector('#odOr'); if (p) p.innerHTML = provHTML(list, l); if (or) or.hidden = false; });
        }
        el.addEventListener('click', e => {
            const b = e.target && e.target.closest && e.target.closest('[data-od]'); if (!b) return;
            const a = b.getAttribute('data-od');
            if (a === 'close') { e.preventDefault(); close(); }
            else if (a === 'back') { e.preventDefault(); setStep(s, s.step === 'new' ? 'pw' : 'email'); }
            else if (a === 'retry') { e.preventDefault(); f.password.value = ''; setStep(s, 'pw'); }
            else if (a === 'eye') { e.preventDefault(); const i = f.password; i.type = i.type === 'password' ? 'text' : 'password'; b.setAttribute('aria-pressed', String(i.type === 'text')); }
            else if (a === 'oauth') { e.preventDefault(); const hh = host(); if (hh && hh.oauth) { b.disabled = true; Promise.resolve().then(() => hh.oauth(b.getAttribute('data-p'))).catch(() => { b.disabled = false; say(s, t('offline', null, l)); }); } }
        });
        scrim.addEventListener('click', () => close());
        s.key = e => {
            if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (s.step !== 'email' && host()) setStep(s, s.step === 'new' ? 'pw' : 'email'); else close(); return; }
            if (e.key !== 'Tab') return;
            const els = Array.prototype.filter.call(el.querySelectorAll('button, a[href], input'), n => !n.disabled && n.offsetParent !== null); if (!els.length) return;
            const first = els[0], last = els[els.length - 1];
            if (e.shiftKey && D.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && D.activeElement === last) { e.preventDefault(); first.focus(); } else if (!el.contains(D.activeElement)) { e.preventDefault(); first.focus(); }
        };
        W.addEventListener('keydown', s.key, true);   /* window first: Escape closes this sheet, not the page under it */
        const show = () => { scrim.classList.add('on'); el.classList.add('on'); };
        if (reduced()) show(); else { void el.offsetWidth; (W.requestAnimationFrame || setTimeout)(show); }
        try { D.dispatchEvent(new W.CustomEvent('lowi:door-open', { detail: { why: typeof o.why === 'string' ? o.why : '' } })); } catch (e) { }
        return el;
    }
    function shut(s, quiet) {
        if (!s || cur !== s) return; cur = null;
        W.removeEventListener('keydown', s.key, true);
        D.documentElement.classList.remove('od-open');
        s.scrim.classList.remove('on'); s.el.classList.remove('on');
        const rm = () => { s.scrim.remove(); s.el.remove(); };
        if (reduced()) rm(); else setTimeout(rm, 360);
        if (!quiet) { try { if (s.last && s.last.focus && s.last.isConnected) s.last.focus({ preventScroll: true }); } catch (e) { } }
        try { if (typeof s.opts.onClose === 'function') s.opts.onClose(!!quiet); } catch (e) { }
    }
    /* closing the sheet is one step back: whatever was under it stays exactly as it was, and the wish is dropped */
    let closedAt = 0;
    function close() { if (!cur) return false; memThen = null; if (!cur.going) forget(); closedAt = Date.now(); shut(cur, false); return true; }

    /* ---- after the account is there ---- */
    function handle(k, fn) { if (typeof k === 'string' && typeof fn === 'function') handlers[k] = fn; }
    function run(th) { if (!th || !handlers[th.k]) return false; try { handlers[th.k](th); } catch (e) { } return true; }
    /* the app calls this once it is signed in and ready (index.html): the wish kept before the reload is carried out once */
    function resume() { const j = kept(); if (!j) return false; forget(); return j.then ? run(j.then) : false; }
    /* the app calls this when nobody is signed in: someone who came from the visitor page gets the sheet at once */
    function pending() { const j = kept(); return j ? { why: j.why || 'start', n: j.n || '', then: j.then || null, email: j.email || '' } : null; }

    /* ---- a person without an account ---- */
    /* 27 Dec 2026 (door-fit): there is no pill any more. The app marks the page while nobody is signed in (html.od-visitor), and
       the rooms draw their own entry (accountHTML). Any [data-od-door="<why>"] opens the sheet: one listener, for every room. */
    function visitor(on) { try { D.documentElement.classList.toggle('od-visitor', !!on); } catch (e) { } const old = D.getElementById('odPill'); if (old) old.remove(); }
    D.addEventListener('click', e => {
        const b = e.target && e.target.closest && e.target.closest('[data-od-door]'); if (!b || b.disabled) return;
        e.preventDefault(); const why = b.getAttribute('data-od-door') || 'start';
        const h = host();
        if (h && h.signedIn && h.signedIn()) return;   /* a leftover button on a page that now has its account: nothing to ask */
        open({ why: WHY[why] ? why : 'start' });
    });
    D.addEventListener('lowi:door-done', () => visitor(false));
    /* setup is done (it comes right after a new account): now what they wanted goes on */
    W.addEventListener('lowi:setup-done', () => setTimeout(() => { try { const h = host(); if (h && h.signedIn && h.signedIn()) resume(); } catch (e) { } }, 600));

    W.LowiOneDoor = { open, close, isOpen: () => !!cur, closedAt: () => closedAt, handle, resume, pending, accountHTML, visitor, providers: loadProviders, core, _keep: keep, _kept: kept };
})(typeof window !== 'undefined' ? window : {}, typeof document !== 'undefined' ? document : {});
