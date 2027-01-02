/* one-door.js · ONE way into LOWiSPIKE, and it is ONE page.
   30 Dec 2026, Emmanuel (signing in on a second phone): "It was so complicated ... check that someone who's 80 or someone who's 8 can
   actually go through ... from being in the website, to having the app, to adding it to your home screen, to signing in ... the keyboard
   blocks where you have to write the password ... It needs to be like one continuous thing ... fast and efficient and simplistic."
   So this file draws one full page that asks one thing at a time, always at the top of the screen (above any keyboard), one big button
   right under the field, one Back that goes one step, a line that shows how far it is:

       new:   first name > birthday > email > password > the companion is born > what you want > on the Home Screen
       have:  email + password on one page (the phone fills both in with one tap) > on the Home Screen

   Nobody is guessed any more: the first choice is "I'm new here" or "I have an account" (before, a mistyped password of someone WITH an
   account led to "No account yet, what's your name?"). What does not work stands in the red box with the button that helps.
   The birthday comes before the account: it says who may not use the app, and nobody should type everything first and be told no then.
   Birthday, companion and wishes are the app's own setup (index.html R2.onboard), drawn into this page: LowiOneDoor.room() / head().
   The Home Screen step knows the phone and the browser (install-guide.js) and asks nothing; the sign-in travels along (index.html
   LowiHandoff: the icon carries a one-time code; "Paste sign-in" stays as the way back). In TikTok or Instagram the first page opens
   LOWiSPIKE in the real browser, because neither the account nor the Home Screen works in there.

       LowiOneDoor.open({ why: 'recipe', way: '', then: { k: 'meal', h: 'lena', id: '123' } })

   (window.LowiDoor is taken by the focused doors of door-mode.js, hence LowiOneDoor.)
   why   a key of WHY below ('start', 'recipe', 'save', 'chat', 'follow', 'heart', 'companion', 'signin' ...) or {en,de,es}; n = a name
   way   'new' | 'have': the choice is made already (the two buttons in the bar)
   then  what the person wanted. A plain object {k: kind, ...} survives the reload a sign-in makes: after the account is there the
         app calls LowiOneDoor.resume() and the handler registered with LowiOneDoor.handle(kind, fn) gets it. A function runs once,
         only when no reload happened in between.
   Someone without an account finds the way in where they would type: the chat's box and the bar on Home are two buttons for them,
   "Join free" and "Log in" (barHTML, visitor()). Any element with data-od-door="<why>" (data-od-way) opens the page.
   Inside the app index.html sets window.LowiOneDoorHost = {signin(form), signup(form), setup(), bday(root, next), online(), name(), oauth(p), settings()}:
   signing in and up are the app's own doSignin / doSignup. Anywhere else (the visitor page u/index.html) the page shows the two choices
   and goes to the app, where it goes on (localStorage lowi.door.go, 30 minutes). Apple / Google show only when the server has them on.
   No XP. Nothing is sent anywhere by this file except through the host. */
(function (W, D) {
    'use strict';
    if (W.LowiOneDoor) return;
    const GO = 'lowi.door.go', PROV = 'lowi.door.prov', GO_MS = 30 * 60 * 1000, PROV_MS = 6 * 3600 * 1000, ASKED = 'lowi.install.asked';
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
        /* the way in, where a person would type */
        join: ['Join free', 'Kostenlos mitmachen', 'Únete gratis'],
        login: ['Log in', 'Anmelden', 'Entrar'],
        /* the first page */
        sub: ['Free. It keeps your things and you can talk to people.', 'Kostenlos. Es sichert deine Sachen, und du kannst mit anderen reden.', 'Gratis. Guarda tus cosas y puedes hablar con la gente.'],
        subRecipe: ['Join free and it opens right here.', 'Kostenlos dabei sein, dann öffnet es sich hier.', 'Únete gratis y se abre aquí mismo.'],
        subStudio: ['Free. You go straight back to the Studio.', 'Kostenlos. Danach geht es direkt zurück ins Studio.', 'Gratis. Después vuelves directo al Studio.'],
        subKeep: ['Free. Everything you did so far moves into your account.', 'Kostenlos. Alles, was du bisher gemacht hast, kommt in dein Konto.', 'Gratis. Todo lo que has hecho pasa a tu cuenta.'],
        isNew: ['I’m new here', 'Ich bin neu hier', 'Es mi primera vez'],
        isNewS: ['Free, takes a minute', 'Kostenlos, dauert eine Minute', 'Gratis, en un minuto'],
        have: ['I have an account', 'Ich habe ein Konto', 'Ya tengo cuenta'],
        haveS: ['Log in', 'Anmelden', 'Entrar'],
        apple: ['Continue with Apple', 'Mit Apple fortfahren', 'Continuar con Apple'],
        google: ['Continue with Google', 'Mit Google fortfahren', 'Continuar con Google'],
        /* 1 Jan 2027: the Community's rules are agreed to here, once, instead of on a page of their own after signing up (community-rooms-ui.js) */
        fine: ['With an account you agree to the {a}Legal notice{z}, the {b}Privacy policy{z} and the {c}Community rules{y}.', 'Mit dem Konto stimmst du dem {a}Impressum{z}, dem {b}Datenschutz{z} und den {c}Community-Regeln{y} zu.', 'Con la cuenta aceptas el {a}Aviso legal{z}, la {b}Privacidad{z} y las {c}Normas de la comunidad{y}.'],
        rule1: ['Be kind. Everyone here is working on something hard.', 'Sei freundlich. Alle hier arbeiten an etwas Schwerem.', 'Sé amable. Todos aquí trabajan en algo difícil.'],
        rule2: ['Share experience, not medical advice.', 'Teile Erfahrungen, keine medizinischen Ratschläge.', 'Comparte experiencias, no consejos médicos.'],
        rule3: ['No spam, no selling and no promotion.', 'Kein Spam, kein Verkaufen und keine Werbung.', 'Nada de spam, ni ventas, ni promoción.'],
        rule4: ['Keep it real: no fake results or edited before-and-afters.', 'Bleib echt: keine falschen Ergebnisse oder bearbeiteten Vorher-nachher-Bilder.', 'Sé real: nada de resultados falsos ni antes y después editados.'],
        rule5: ['If someone bothers you, block them from their message.', 'Wenn dich jemand stört, blockiere ihn über seine Nachricht.', 'Si alguien te molesta, bloquéalo desde su mensaje.'],
        /* inside TikTok, Instagram ... */
        outT: ['Open LOWiSPIKE in {b}', 'Öffne LOWiSPIKE in {b}', 'Abre LOWiSPIKE en {b}'],
        outS: ['There you stay logged in and can put the app on your phone.', 'Dort bleibst du angemeldet und kannst dir die App aufs Handy legen.', 'Ahí sigues dentro y puedes poner la app en tu móvil.'],
        outGo: ['Open in {b}', 'In {b} öffnen', 'Abrir en {b}'],
        /* 2 Jan 2027: an iPhone in Chrome, Firefox or Edge: to Safari, where the app goes on the phone like an app */
        outSa: ['There LOWiSPIKE goes on your phone like an app.', 'Dort kommt LOWiSPIKE wie eine App auf dein Handy.', 'Ahí LOWiSPIKE se pone en tu móvil como una app.'],
        outSi: ['There LOWiSPIKE goes on your phone like an app. Log in once more with the same email.', 'Dort kommt LOWiSPIKE wie eine App auf dein Handy. Melde dich dort noch einmal mit derselben E-Mail an.', 'Ahí LOWiSPIKE se pone en tu móvil como una app. Entra otra vez con el mismo correo.'],
        outCp: ['Copy the link', 'Link kopieren', 'Copiar el enlace'], outOk: ['Copied. Now open Safari and paste it at the top.', 'Kopiert. Öffne jetzt Safari und füg ihn oben ein.', 'Copiado. Abre Safari y pégalo arriba.'], outNo: ['Copying did not work. Open Safari and type lowispike.com', 'Kopieren ging nicht. Öffne Safari und tippe lowispike.com ein.', 'No se pudo copiar. Abre Safari y escribe lowispike.com'],
        outBadC: ['It did not open. Tap “Copy the link”, open Safari and paste it at the top.', 'Es ging nicht auf. Tippe auf „Link kopieren“, öffne Safari und füg ihn oben ein.', 'No se abrió. Toca «Copiar el enlace», abre Safari y pégalo arriba.'],
        safT: ['Open LOWiSPIKE in Safari', 'Öffne LOWiSPIKE in Safari', 'Abre LOWiSPIKE en Safari'], safS: ['Then you can put it on your phone like an app', 'Dann kommt es wie eine App auf dein Handy', 'Así lo pones en tu móvil como una app'], safX: ['Put this away', 'Das hier wegräumen', 'Quitar esto'],
        outStay: ['Stay here', 'Hier weitermachen', 'Seguir aquí'],
        outBad: ['It did not open. Tap ••• at the top, then “Open in browser”.', 'Es ging nicht auf. Tippe oben auf ••• und dann auf „Im Browser öffnen“.', 'No se abrió. Toca ••• arriba y luego «Abrir en el navegador».'],
        /* new */
        nameT: ['What’s your name?', 'Wie heißt du?', '¿Cómo te llamas?'],
        nameS: ['Your first name is enough.', 'Dein Vorname reicht.', 'Con tu nombre basta.'],
        name: ['First name', 'Vorname', 'Nombre'],
        mailT: ['Your email', 'Deine E-Mail', 'Tu correo'],
        mailS: ['With it you get back in on any phone.', 'Damit kommst du auf jedem Handy wieder rein.', 'Con él vuelves a entrar en cualquier móvil.'],
        mail: ['Email', 'E-Mail', 'Correo'],
        pwT: ['Choose a password', 'Denk dir ein Passwort aus', 'Elige una contraseña'],
        pwS: ['8 characters or more.', 'Mindestens 8 Zeichen.', 'Mínimo 8 caracteres.'],
        pw: ['Password', 'Passwort', 'Contraseña'],
        more: ['{n} more', 'Noch {n}', 'Faltan {n}'],
        enough: ['Long enough', 'Lang genug', 'Suficiente'],
        go: ['Continue', 'Weiter', 'Continuar'],
        create: ['Create my account', 'Konto anlegen', 'Crear mi cuenta'],
        making: ['Creating your account…', 'Dein Konto wird angelegt…', 'Creando tu cuenta…'],
        /* have */
        loginT: ['Welcome back', 'Willkommen zurück', 'Qué bien verte de nuevo'],
        loginS: ['Your account brings everything back.', 'Dein Konto bringt alles zurück.', 'Tu cuenta lo trae todo de vuelta.'],
        /* 25 Dec 2026 (Creator pages): a prepared account signs in with a username, so the one field takes either */
        email: ['Email or username', 'E-Mail oder Benutzername', 'Correo o usuario'],
        getting: ['Getting your things…', 'Deine Sachen werden geholt…', 'Trayendo tus cosas…'],
        show: ['Show', 'Zeigen', 'Ver'],
        hide: ['Hide', 'Verbergen', 'Ocultar'],
        forgot: ['Forgot password?', 'Passwort vergessen?', '¿Olvidaste la contraseña?'],
        forgotS: ['You get a link by email. Tap it and choose a new password.', 'Du bekommst einen Link per E-Mail. Tippe darauf und such dir ein neues Passwort aus.', 'Te llega un enlace por correo. Tócalo y elige una contraseña nueva.'],
        send: ['Send me the link', 'Link schicken', 'Enviarme el enlace'],
        sending: ['Sending…', 'Wird geschickt…', 'Enviando…'],
        sentT: ['Look in your emails', 'Schau in deine E-Mails', 'Mira tu correo'],
        sentS: ['If {e} has an account, the link is on its way. Look in spam too.', 'Wenn es zu {e} ein Konto gibt, ist der Link unterwegs. Schau auch im Spam nach.', 'Si {e} tiene cuenta, el enlace ya va en camino. Mira también en spam.'],
        sentGo: ['Back to log in', 'Zurück zum Anmelden', 'Volver a entrar'],
        /* the app's setup, on the same page */
        bdayT: ['When is your birthday?', 'Wann hast du Geburtstag?', '¿Cuándo es tu cumpleaños?'],
        bdayS: ['Your companion is born from it.', 'Daraus entsteht dein Begleiter.', 'De ahí nace tu compañero.'],
        goalT: ['What do you want?', 'Was möchtest du?', '¿Qué quieres?'],
        goalS: ['Tap what fits. You can change it any time.', 'Tippe an, was passt. Ändern geht jederzeit.', 'Toca lo que encaje. Puedes cambiarlo cuando quieras.'],
        /* on the Home Screen */
        homeT: ['Put LOWiSPIKE on your phone', 'Leg LOWiSPIKE auf dein Handy', 'Pon LOWiSPIKE en tu móvil'],
        homeS: ['Then it opens like any app, and you stay logged in.', 'Dann öffnet es sich wie jede App, und du bleibst angemeldet.', 'Así se abre como cualquier app y sigues dentro.'],
        homeGo: ['Show me how', 'Zeig mir, wie', 'Muéstrame cómo'],
        homeNow: ['Put it there now', 'Jetzt drauflegen', 'Ponerla ahora'],
        later: ['Later', 'Später', 'Más tarde'],
        howT: ['This is how', 'So geht’s', 'Así se hace'],
        howS: ['Your login comes along. If the app asks, tap “Paste sign-in”.', 'Deine Anmeldung kommt mit. Falls die App fragt, tippe auf „Anmeldung einfügen“.', 'Tu sesión va contigo. Si la app pregunta, toca «Pegar acceso».'],
        howP: ['Follow the picture, step by step.', 'Mach es Schritt für Schritt wie im Bild.', 'Sigue la imagen paso a paso.'],
        done: ['Done', 'Fertig', 'Listo'],
        waitT: ['One moment…', 'Einen Moment…', 'Un momento…'],
        waitS: ['You are being logged in.', 'Du wirst angemeldet.', 'Estamos iniciando tu sesión.'],
        /* what did not work */
        noName: ['Type your first name.', 'Tipp deinen Vornamen ein.', 'Escribe tu nombre.'],
        badMail: ['That email doesn’t look right. It needs an @, like name@mail.com.', 'Diese E-Mail sieht nicht richtig aus. Sie braucht ein @, zum Beispiel name@mail.de.', 'Ese correo no parece correcto. Necesita una @, como nombre@mail.com.'],
        badId: ['Type your email or your username.', 'Tipp deine E-Mail oder deinen Benutzernamen ein.', 'Escribe tu correo o tu usuario.'],
        noPw: ['Type your password.', 'Tipp dein Passwort ein.', 'Escribe tu contraseña.'],
        short: ['Your password needs 8 characters or more.', 'Dein Passwort braucht mindestens 8 Zeichen.', 'Tu contraseña necesita 8 caracteres o más.'],
        weak: ['That password is too easy to guess. Pick another one.', 'Dieses Passwort ist zu leicht zu erraten. Nimm ein anderes.', 'Esa contraseña es muy fácil de adivinar. Elige otra.'],
        hasAcc: ['This email already has an account. Type its password.', 'Zu dieser E-Mail gibt es schon ein Konto. Tipp das Passwort dazu ein.', 'Este correo ya tiene cuenta. Escribe su contraseña.'],
        userWrong: ['That username and password don’t match.', 'Benutzername und Passwort passen nicht zusammen.', 'Ese usuario y esa contraseña no coinciden.'],
        wrong: ['Email and password don’t match.', 'E-Mail und Passwort passen nicht zusammen.', 'El correo y la contraseña no coinciden.'],
        userReset: ['A username has no email for a link. Ask the person who made this page for you for a new password.', 'Ein Benutzername hat keine E-Mail für einen Link. Frag die Person, die diese Seite für dich gemacht hat, nach einem neuen Passwort.', 'Un usuario no tiene correo para un enlace. Pide una contraseña nueva a quien te hizo esta página.'],
        rate: ['Too many tries. Wait a minute, then try again.', 'Zu viele Versuche. Warte eine Minute, dann geht es wieder.', 'Demasiados intentos. Espera un minuto y prueba otra vez.'],
        offline: ['No connection. Check your internet and try again.', 'Keine Verbindung. Prüf dein Internet und versuch es nochmal.', 'Sin conexión. Revisa tu internet e inténtalo de nuevo.'],
        failed: ['That did not work. Try again.', 'Das hat nicht geklappt. Versuch es nochmal.', 'No funcionó. Inténtalo de nuevo.'],
        codeOld: ['The login from Safari is too old. Log in here once.', 'Die Anmeldung aus Safari ist zu alt. Melde dich hier einmal an.', 'La sesión de Safari ya caducó. Entra aquí una vez.'],
        make: ['New here? Create an account', 'Neu hier? Konto anlegen', '¿Primera vez? Crea una cuenta'],
        back: ['Back', 'Zurück', 'Atrás']
    };
    const li = l => (l === 'de' ? 1 : l === 'es' ? 2 : 0);
    function lang() {
        let l = '';
        try { l = (W.LowiLang && W.LowiLang.get && W.LowiLang.get()) || ''; } catch (e) { l = ''; }
        if (!l) { try { l = W.localStorage.getItem('lowispike.lang') || ''; } catch (e) { l = ''; } }   /* a person's page (u/) has no LowiLang: the language picked in the app, like profile-page.js */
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
        if (/rate|too many/i.test(m)) return 'rate';
        if (/fetch|network|failed to load|load failed|timed out|offline/i.test(m)) return 'offline';
        if (/password/i.test(m) && /(6|8|short|weak|least|guess|pwned|easy)/i.test(m)) return 'weak';
        if (/email/i.test(m) && /invalid|valid/i.test(m)) return 'badMail';
        return 'other';
    }
    /* a wish that may be kept across a page load: a small plain object with a kind, nothing else */
    function cleanThen(th) {
        if (!th || typeof th !== 'object' || typeof th.k !== 'string' || !/^[a-z][a-z0-9-]{0,23}$/.test(th.k)) return null;
        const o = { k: th.k };
        for (const key of Object.keys(th)) { if (key === 'k' || !/^[a-z][a-zA-Z0-9]{0,11}$/.test(key)) continue; const v = th[key]; if (typeof v === 'string' ? v.length <= 200 : typeof v === 'number' && isFinite(v) || typeof v === 'boolean') o[key] = v; }
        return o;
    }
    /* the two buttons a person without an account finds where they would type (chat, Home): the room says what it is, this is the way in */
    function barHTML(o, l) {
        o = o || {}; l = l || lang(); const why = /^[a-z]{2,12}$/.test(String(o.why || '')) && WHY[o.why] ? o.why : 'start';
        return '<div class="od-bar" data-noi18n data-sfx="none"><button type="button" class="od-bar-go" data-od-door="' + why + '" data-od-way="new">' + esc(t('join', null, l)) + '</button>' +
            '<button type="button" class="od-bar-in" data-od-door="signin" data-od-way="have">' + esc(t('login', null, l)) + '</button></div>';
    }
    /* how far it is: the steps of someone new; home only where the Home Screen step exists */
    function steps(home) { return ['name', 'bday', 'mail', 'pw', 'meet', 'goal'].concat(home ? ['home'] : []); }
    function progress(step, home) { const l = steps(home), at = step === 'how' ? 'home' : step, i = l.indexOf(at); return i < 0 ? null : { i: i + 1, n: l.length }; }
    const core = { WHY, TX, barHTML, whyText, mailOk, userOk, idOk, USER_RE, providers, kind, cleanThen, steps, progress, t, li };
    if (typeof module !== 'undefined' && module.exports) { module.exports = core; }
    if (!D.createElement) return;

    const IC = {
        back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M15 5l-7 7 7 7"/></svg>',
        next: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M9 5l7 7-7 7"/></svg>',
        apple: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M16.4 12.7c0-2.300 1.900-3.400 2-3.500-1.100-1.600-2.800-1.800-3.400-1.800-1.400-.1-2.800.9-3.500.9s-1.800-.8-3-.8c-1.500 0-3 .9-3.800 2.300-1.600 2.800-.4 7 1.200 9.300.8 1.100 1.700 2.400 2.900 2.300 1.200 0 1.600-.7 3-.7s1.800.7 3 .7 2-1.100 2.800-2.300c.9-1.300 1.200-2.500 1.300-2.600-.1 0-2.500-1-2.500-3.800zM14.100 5.900c.6-.8 1.100-1.900 1-3-.9 0-2.100.6-2.800 1.400-.6.7-1.100 1.800-1 2.900 1.100.1 2.100-.5 2.800-1.300z"/></svg>',
        google: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="#4285F4" d="M22.500 12.200c0-.7-.1-1.400-.2-2H12v3.900h5.900a5 5 0 0 1-2.200 3.300v2.700h3.500c2.100-1.900 3.300-4.700 3.300-7.900z"/><path fill="#34A853" d="M12 23c3 0 5.500-1 7.300-2.700l-3.500-2.700c-1 .7-2.300 1.100-3.800 1.100-2.900 0-5.300-1.900-6.200-4.600H2.200v2.800A11 11 0 0 0 12 23z"/><path fill="#FBBC05" d="M5.800 14.100a6.600 6.600 0 0 1 0-4.200V7.100H2.200a11 11 0 0 0 0 9.800l3.600-2.800z"/><path fill="#EA4335" d="M12 5.400c1.600 0 3.100.6 4.200 1.600l3.100-3.100A11 11 0 0 0 2.200 7.100l3.600 2.800C6.700 7.300 9.100 5.400 12 5.400z"/></svg>'
    };
    const host = () => W.LowiOneDoorHost || null;
    /* the app's folder from wherever this file runs (u/ sits one folder down): the folder one-door.js itself was loaded from */
    const HERE = (() => { try { const s = D.currentScript && D.currentScript.src; return s ? new URL('.', s).href : ''; } catch (e) { return ''; } })();
    function appHref(extra) { try { return new URL(extra || '', HERE || W.location.href).href; } catch (e) { return extra || './'; } }
    const env = () => { try { return (W.LowiIG && W.LowiIG.env && W.LowiIG.env()) || {}; } catch (e) { return {}; } };
    const standalone = () => { try { return !!(W.LIS_NATIVE || W.navigator.standalone || (W.matchMedia && W.matchMedia('(display-mode: standalone)').matches)); } catch (e) { return false; } };
    const phone = () => { const d = env().device; return d === 'ios' || d === 'android'; };
    const canHome = () => !!host() && !standalone() && phone() && !env().inapp;
    /* 2 Jan 2027 ("Wir müssen die Leute wieder lenken zu Safari"): an iPhone or iPad in another browser than Safari */
    const away = () => { const e = env(); return e.device === 'ios' && /^(crios|iosother)$/.test(e.browser || '') && !standalone(); };
    const fresh = () => { const v = W.LowiR2 && W.LowiR2.visitor; try { return v ? !!v() : true; } catch (e) { return true; } };   /* a guest's own things would stay behind in this browser: they make the account here first */
    const wasAsked = () => { try { return !!W.localStorage.getItem(ASKED); } catch (e) { return false; } };
    const setAsked = () => { try { W.localStorage.setItem(ASKED, String(Date.now())); } catch (e) { } };
    const signed = () => { const h = host(); try { return !!(h && h.signedIn && h.signedIn()); } catch (e) { return false; } };

    let cur = null;        /* the open page: {el, opts, step, hist, busy, last} */
    let memThen = null;    /* a function wish, for a sign-up without reload */
    const handlers = {};

    function keep(th, why, n, email, way) {
        const c = cleanThen(th);
        try { W.localStorage.setItem(GO, JSON.stringify({ at: Date.now(), then: c, why: typeof why === 'string' ? why : '', n: String(n || '').slice(0, 40), email: idOk(email) ? String(email).trim().toLowerCase().slice(0, 120) : '', way: way === 'new' || way === 'have' ? way : '' })); } catch (e) { }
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

    /* ---- the page ---- */
    const on = (steps, inner, cls, tag) => '<' + (tag || 'div') + ' class="od-on' + (cls ? ' ' + cls : '') + '" data-noi18n data-on="' + steps + '" hidden>' + inner + '</' + (tag || 'div') + '>';
    function html(l) {
        const fine = fill(TX.fine[li(l)], { a: '<a href="' + esc(appHref('impressum.html')) + '" target="_blank" rel="noopener">', b: '<a href="' + esc(appHref('privacy.html')) + '" target="_blank" rel="noopener">', z: '</a>', c: '<button type="button" class="od-rl" data-od="rules" aria-expanded="false" aria-controls="odRules">', y: '</button>' });
        const pick = (a, k, k2, cls) => '<button type="button" class="od-pick' + (cls || '') + '" data-od="' + a + '"><span><b>' + esc(t(k, null, l)) + '</b><small>' + esc(t(k2, null, l)) + '</small></span>' + IC.next + '</button>';
        const fl = (label, input) => '<span class="od-lab">' + esc(label) + '</span>' + input;
        return '<div class="od-col"><header class="od-top" data-noi18n><button type="button" class="od-bk" data-no-bx data-od="back" aria-label="' + esc(t('back', null, l)) + '">' + IC.back + '</button><div class="od-prog" role="progressbar" aria-valuemin="0"><i></i></div>' +
            '<img class="od-logo" alt="LOWiSPIKE" width="34" height="34" src="' + esc(appHref('icon-192.png')) + '"></header>' +
            '<main class="od-main"><h2 class="od-why" id="odWhy" tabindex="-1" data-noi18n></h2><p class="od-sub" id="odSub" data-noi18n></p>' +
            on('start', '<div class="od-extra"></div>' + pick('new', 'isNew', 'isNewS', ' pri') + pick('have', 'have', 'haveS') + '<div class="od-prov" id="odProv"></div>', 'od-start') +
            on('out', '<button type="button" class="od-btn pri" data-od="out">' + esc(t('outGo', { b: brow() }, l)) + '</button>' + (away() ? '<button type="button" class="od-btn" data-od="outcopy">' + esc(t('outCp', null, l)) + '</button><p class="od-said" role="status"></p>' : '') + '<button type="button" class="od-btn quiet" data-od="stay">' + esc(t('outStay', null, l)) + '</button>') +
            /* one form for every step: the app's own doSignin / doSignup read form.name, form.email and form.password. Fields of other
               steps are only hidden, so what was typed stays and the phone can offer to save the password. */
            '<form class="od-form r2-form od-on" data-noi18n data-on="name mail pw login forgot" novalidate autocomplete="on" hidden>' +
            on('name', fl(t('name', null, l), '<input class="od-in" name="name" type="text" data-mic="off" autocomplete="given-name" autocapitalize="words" maxlength="40" enterkeyhint="next">'), 'od-fl', 'label') +
            on('mail login forgot', fl('', '<input class="od-in" name="email" type="email" inputmode="email" autocomplete="username" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="next">'), 'od-fl', 'label') +
            on('pw login', fl(t('pw', null, l), '<span class="od-pwr"><input class="od-in" name="password" type="password" autocomplete="current-password" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go"><button type="button" class="od-eye" data-od="eye" aria-pressed="false">' + esc(t('show', null, l)) + '</button></span>'), 'od-fl', 'label') +
            on('pw', '', 'od-count', 'p') +
            '<div class="od-err r2-err" role="alert"></div><div class="od-fix"></div>' +
            '<button class="od-btn pri od-go" type="submit"></button>' +
            on('login', '<button type="button" class="od-link od-lf" data-od="forgot">' + esc(t('forgot', null, l)) + '</button><button type="button" class="od-link" data-od="new">' + esc(t('make', null, l)) + '</button>', 'od-links') +
            '</form>' +
            on('sent', '<button type="button" class="od-btn pri" data-od="login">' + esc(t('sentGo', null, l)) + '</button>') +
            /* the app's own setup: its words come through the app's word pass, so this part is not marked data-noi18n */
            '<div class="od-room od-on" id="odRoom" data-on="bday meet goal" hidden></div>' +
            '<div class="od-home od-on" id="odHome" data-noi18n data-on="home how" hidden></div>' +
            on('wait', '<i class="od-spin" aria-hidden="true"></i>', 'od-wait') +
            on('start pw', fine, 'od-fine', 'p') +
            on('start pw', '<ol class="od-rules" id="odRules" hidden>' + [1, 2, 3, 4, 5].map(i => '<li>' + esc(TX['rule' + i][li(l)]) + '</li>').join('') + '</ol>') +
            '</main></div>';
    }
    const brow = () => (env().device === 'android' ? 'Chrome' : 'Safari');
    const HEAD = { out: ['outT', 'outS'], name: ['nameT', 'nameS'], mail: ['mailT', 'mailS'], pw: ['pwT', 'pwS'], login: ['loginT', 'loginS'], forgot: ['forgot', 'forgotS'], sent: ['sentT', 'sentS'], bday: ['bdayT', 'bdayS'], goal: ['goalT', 'goalS'], home: ['homeT', 'homeS'], how: ['howT', 'howP'], wait: ['waitT', 'waitS'] };
    function subOf(o, l) { return o.sub ? whyText(o.sub, o.n, l) : t(o.why === 'recipe' ? 'subRecipe' : o.why === 'studio' ? 'subStudio' : o.why === 'keep' ? 'subKeep' : 'sub', null, l); }
    /* Back goes one step. Behind the new account there is nothing to go back to, so there is no Back there. */
    const stuck = s => /^(meet|goal|wait)$/.test(s.step) || (s.step === 'bday' && !s.hist.length);
    /* show one step. o.focus === false: no keyboard by itself; o.push === false: Back does not come back here */
    function setStep(s, step, o) {
        o = o || {}; const el = s.el, l = s.l, f = el.querySelector('form.od-form');
        if (o.push !== false && s.step && s.step !== step) s.hist.push(s.step);
        s.step = step; el.setAttribute('data-step', step); el.setAttribute('data-back-step', step);   /* back-swipe.js: the phone's own Back went one step, not out of the page */
        if (/^(login|forgot|sent)$/.test(step)) s.way = 'have'; else if (/^(name|mail|pw)$/.test(step)) s.way = 'new'; else if (step === 'start') s.way = '';
        el.querySelectorAll('.od-on').forEach(n => { n.hidden = (' ' + n.getAttribute('data-on') + ' ').indexOf(' ' + step + ' ') < 0; });
        const why = el.querySelector('#odWhy'), sub = el.querySelector('#odSub'), k = HEAD[step], v = { b: brow(), e: f.email.value.trim() };
        if (step === 'start') { why.textContent = whyText(s.opts.why, s.opts.n, l); sub.textContent = subOf(s.opts, l); }
        else if (k) { why.textContent = t(k[0], v, l); sub.innerHTML = fill(esc(TX[step === 'how' && s.carry ? 'howS' : step === 'out' && away() ? (signed() ? 'outSi' : 'outSa') : k[1]][li(l)]), { b: esc(v.b), e: '<b>' + esc(v.e) + '</b>' }); }
        why.hidden = step === 'meet'; sub.hidden = step === 'meet' || !sub.textContent;
        const pr = progress(step, (canHome() && !wasAsked()) || step === 'home' || step === 'how'), bar = el.querySelector('.od-prog'), show = !!pr && s.way !== 'have' && !s.alone;
        bar.classList.toggle('off', !show);
        if (show) { bar.style.setProperty('--n', pr.n); bar.style.setProperty('--i', pr.i); bar.setAttribute('aria-valuemax', pr.n); bar.setAttribute('aria-valuenow', pr.i); }
        el.querySelector('.od-bk').classList.toggle('off', stuck(s));
        const mail = f.email, id = step === 'login';
        mail.closest('.od-fl').querySelector('.od-lab').textContent = t(id ? 'email' : 'mail', null, l);
        mail.autocomplete = id ? 'username' : 'email'; mail.setAttribute('enterkeyhint', step === 'forgot' ? 'send' : 'next');
        f.password.autocomplete = id ? 'current-password' : 'new-password';
        const go = el.querySelector('.od-go'); go.textContent = t(step === 'pw' ? 'create' : id ? 'login' : step === 'forgot' ? 'send' : 'go', null, l); go.disabled = false; go.classList.remove('busy');
        say(s, ''); if (step === 'pw') count(s);
        try { el.scrollTop = 0; } catch (e) { }
        const foc = o.focus === false ? null : step === 'name' ? f.name : step === 'mail' || step === 'forgot' ? mail : step === 'pw' ? f.password : id ? (mail.value ? f.password : mail) : step === 'bday' ? Array.prototype.find.call(el.querySelectorAll('#odRoom input'), i => !i.value) : null;
        /* at once, inside the tap: the iPhone opens the keyboard only then, and it stays up from one question to the next */
        if (foc) { try { foc.focus({ preventScroll: true }); } catch (e) { } }
        else { try { const a = D.activeElement; if (a && el.contains(a) && a.blur) a.blur(); if (o.focus !== false) why.focus({ preventScroll: true }); } catch (e) { } }
        if (step === 'home' || step === 'how') paintHome(s);
        fit();
    }
    /* what did not work: the red box and the button that helps. The keyboard goes down, so all of it is seen. */
    function say(s, m, fixes) {
        const e = s.el.querySelector('.od-err'), x = s.el.querySelector('.od-fix'); if (e) { e.textContent = m || ''; e.style.color = ''; }
        const c = s.el.querySelector('.od-count'); if (c && s.step === 'pw') c.hidden = !!m;   /* the red box says it already */
        if (x) x.innerHTML = (fixes || []).map(k => '<button type="button" class="od-btn bad" data-od="' + k + '">' + esc(t(k, null, s.l)) + '</button>').join('');
        if (m && fixes && fixes.length) { try { const a = D.activeElement; if (a && s.el.contains(a)) a.blur(); } catch (z) { } }
    }
    function count(s) {
        const f = s.el.querySelector('form.od-form'), c = s.el.querySelector('.od-count'), n = 8 - f.password.value.length; if (!c) return;
        c.classList.toggle('ok', n <= 0); c.textContent = n > 0 ? t('more', { n }, s.l) : '✓ ' + t('enough', null, s.l);
    }
    function busy(s, k) { s.busy = !!k; const b = s.el.querySelector('.od-go'); if (!b || !k) return; b.disabled = true; b.classList.add('busy'); b.textContent = t(k, null, s.l); }
    /* the part of the screen you see: above the keyboard. The page is exactly that high, so nothing of it is ever under the keys. */
    function fit() {
        if (!cur) return; const v = W.visualViewport, ih = W.innerHeight, h = v ? Math.min(v.height, ih) : ih, st = cur.el.style;
        const up = !!v && ih - h > 80;
        st.height = up ? Math.round(h) + 'px' : ''; st.top = up ? Math.round(v.offsetTop || 0) + 'px' : ''; st.bottom = up ? 'auto' : '';
        cur.el.classList.toggle('od-tight', h < 380);
    }

    /* ---- the Home Screen step: this phone, this browser, no questions ---- */
    function paintHome(s) {
        const h = s.el.querySelector('#odHome'), l = s.l, IG = W.LowiIG, now = env().device === 'android' && IG && IG.canInstall && IG.canInstall();
        if (s.step === 'home') h.innerHTML = '<div class="od-screen" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><span><img alt="" src="' + esc(appHref('icon-192.png')) + '"><b>LOWiSPIKE</b></span><i></i><i></i></div>' +
            '<button type="button" class="od-btn pri" data-od="' + (now ? 'install' : 'how') + '">' + esc(t(now ? 'homeNow' : 'homeGo', null, l)) + '</button><button type="button" class="od-btn quiet" data-od="later">' + esc(t('later', null, l)) + '</button>';
        else { h.innerHTML = (IG && IG.player ? IG.player({ cls: 'ig-inov' }) : '') + '<button type="button" class="od-btn pri" data-od="done">' + esc(t('done', null, l)) + '</button>'; }
    }
    /* the tap on "Show me how" copies the one-time sign-in (index.html LowiHandoff: it must happen inside the tap) and lets the icon carry it */
    function how(s) {
        const H = W.LowiHandoff; s.carry = false;
        try { if (H && H.want && H.want()) { s.carry = true; H.copy(); if (H.carry) H.carry(true); } } catch (e) { }
        setStep(s, 'how');
    }
    function uncarry() { try { const H = W.LowiHandoff; if (H && H.carry) H.carry(false); } catch (e) { } }

    /* the birthday, drawn by the app into this page (index.html); already known (someone who used the app as a guest) means not asked */
    function born(s, o) {
        const h = host(); let asks = false;
        try { asks = !!(h && h.bday && h.bday(s.el.querySelector('#odRoom'), () => { if (cur === s) setStep(s, 'mail'); })); } catch (e) { }
        setStep(s, asks ? 'bday' : 'mail', o);
    }
    async function submit(s) {
        const h = host(), f = s.el.querySelector('form.od-form'), l = s.l; if (!h || !f || s.busy) return;
        const em = f.email.value.trim().toLowerCase(), step = s.step; if (step !== 'name') f.email.value = em;
        if (step === 'name') { if (!f.name.value.trim()) { say(s, t('noName', null, l)); f.name.focus(); return; } born(s); return; }
        if (step === 'mail') { if (!mailOk(em)) { say(s, t('badMail', null, l)); f.email.focus(); return; } setStep(s, 'pw'); return; }
        if (step === 'login' && !idOk(em)) { say(s, t('badId', null, l)); f.email.focus(); return; }
        if (step === 'login' && !f.password.value) { say(s, em ? '' : t('noPw', null, l)); f.password.focus(); return; }
        if (step === 'pw' && f.password.value.length < 8) { say(s, t('short', null, l)); f.password.focus(); return; }
        if (step === 'forgot' && !mailOk(em)) { say(s, t(userOk(em) ? 'userReset' : 'badMail', null, l)); if (!userOk(em)) f.email.focus(); return; }
        if (h.online && !h.online()) { say(s, t('offline', null, l)); return; }
        say(s, ''); f.password.type = 'password'; f.__r2err = null; f.__r2ok = false;
        try { if (D.activeElement && s.el.contains(D.activeElement)) D.activeElement.blur(); } catch (e) { }
        busy(s, step === 'pw' ? 'making' : step === 'forgot' ? 'sending' : 'getting');
        let after = null;
        try {
            if (step === 'forgot') {
                const r = await W.LowiPwReset.send(em); s.busy = false;
                if (r === 'ok') setStep(s, 'sent', { push: false }); else { setStep(s, 'forgot', { push: false, focus: false }); say(s, t(r === 'user' ? 'userReset' : r === 'rate' ? 'rate' : 'offline', null, l)); }
                return;
            }
            if (step === 'pw') {
                await h.signup(f);                       /* index.html doSignup: the account and the profile */
                if (f.__r2ok) after = () => made(s);
                else if (kind(f.__r2err) === 'exists') {
                    /* they have an account and typed its password: that is a sign-in, no question asked */
                    f.__r2err = null; busy(s, 'getting'); await h.signin(f);
                    if (!f.__r2ok) after = () => { f.password.value = ''; s.hist = ['start']; setStep(s, 'login', { push: false, focus: false }); say(s, t('hasAcc', null, l), ['forgot']); };
                } else after = () => bad(s, step, kind(f.__r2err));
            } else {
                await h.signin(f);                       /* a match reloads the app signed in (index.html doSignin) */
                if (!f.__r2ok) after = () => bad(s, step, kind(f.__r2err));
            }
        } catch (e) { after = () => bad(s, step, kind(e)); } finally { s.busy = false; }
        if (cur === s && after) after();
    }
    function bad(s, step, k) {
        const f = s.el.querySelector('form.od-form'), l = s.l, user = userOk(f.email.value);
        setStep(s, step, { push: false, focus: false });
        if (k === 'nomatch') say(s, t(user ? 'userWrong' : 'wrong', null, l), user ? [] : ['forgot']);   /* a username belongs to a prepared account: no email, no link */
        else if (k === 'badMail') { setStep(s, 'mail', { push: false, focus: false }); say(s, t('badMail', null, l)); }
        else say(s, t(k === 'rate' || k === 'offline' || k === 'weak' ? k : 'failed', null, l));
    }
    /* the account is there and the page did not reload: the app's setup goes on right here, then the Home Screen, then what they wanted */
    function made(s) { s.hist = []; const h = host(); let more = false; try { more = !!(h && h.setup && h.setup()); } catch (e) { } if (!more) after(); }
    function after() {
        const s = cur; if (!s) return; s.hist = [];
        if (canHome() && signed() && !wasAsked() && !s.homeSeen) { s.homeSeen = true; setAsked(); setStep(s, 'home', { push: false }); return; }
        leave(s);
    }
    function leave(s) {
        const fn = memThen; memThen = null; uncarry(); shut(s, true);
        try { D.dispatchEvent(new W.CustomEvent('lowi:door-done')); } catch (e) { }
        if (typeof fn === 'function') { forget(); setTimeout(() => { try { fn(); } catch (e) { } }, 60); } else if (signed()) setTimeout(resume, 60);
    }

    /* the bare page; the caller shows the first step */
    function build(o) {
        if (cur) shut(cur, true);
        const l = lang(), el = D.createElement('div'); el.className = 'od-sheet od-page'; el.id = 'odSheet';
        el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'odWhy'); el.setAttribute('data-sfx', 'none');
        el.innerHTML = html(l);
        const s = cur = { el, opts: o, l, step: '', way: o.way || '', hist: [], busy: false, last: D.activeElement };
        const f = el.querySelector('form.od-form'); f.__door = true;
        f.addEventListener('submit', e => { e.preventDefault(); e.stopPropagation(); submit(s); });
        f.password.addEventListener('input', () => count(s));
        f.addEventListener('input', () => { if (el.querySelector('.od-err').textContent) say(s, ''); });
        el.addEventListener('click', e => { const b = e.target && e.target.closest && e.target.closest('[data-od]'); if (b && el.contains(b) && !b.disabled) { e.preventDefault(); act(s, b.getAttribute('data-od'), b); } });
        s.key = e => {
            if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); back(s); return; }
            if (e.key !== 'Tab') return;
            const els = Array.prototype.filter.call(el.querySelectorAll('button, a[href], input, select, summary'), n => !n.disabled && n.offsetParent !== null); if (!els.length) return;
            const first = els[0], last = els[els.length - 1];
            if (e.shiftKey && D.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && D.activeElement === last) { e.preventDefault(); first.focus(); } else if (!el.contains(D.activeElement)) { e.preventDefault(); first.focus(); }
        };
        W.addEventListener('keydown', s.key, true);   /* window first: Escape is this page's Back, not the page's under it */
        const vv = W.visualViewport; s.fit = fit; if (vv) { vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); } W.addEventListener('resize', fit);
        D.body.appendChild(el); D.documentElement.classList.add('od-open');
        try { D.dispatchEvent(new W.CustomEvent('lowi:door-open', { detail: { why: typeof o.why === 'string' ? o.why : '' } })); } catch (e) { }
        return s;
    }
    function act(s, a, b) {
        const f = s.el.querySelector('form.od-form'), h = host();
        if (s.busy && a !== 'back') return;
        if (a === 'back') back(s);
        else if (a === 'new' || a === 'have') {
            if (!h) { keep(s.opts.then, s.opts.why, s.opts.n, '', a); s.going = true; W.location.href = s.opts.app || appHref('./'); return; }
            s.way = a; begin(s);
        }
        else if (a === 'login') { s.hist = ['start']; setStep(s, 'login', { push: false }); }
        else if (a === 'forgot') setStep(s, 'forgot');
        else if (a === 'stay') { s.stay = true; begin(s); }
        else if (a === 'out') out(s);
        else if (a === 'outcopy') { const p = s.el.querySelector('.od-said'), say1 = ok => { if (p) p.textContent = t(ok ? 'outOk' : 'outNo', null, s.l); }; try { W.navigator.clipboard.writeText(joinUrl()).then(() => say1(true), () => say1(false)); } catch (e) { say1(false); } }
        else if (a === 'here') setStep(s, 'home');
        else if (a === 'rules') { const r = s.el ? s.el.querySelector('.od-rules') : b.closest('.od-page').querySelector('.od-rules'), on = r.hidden; r.hidden = !on; b.setAttribute('aria-expanded', String(on)); if (on) try { r.scrollIntoView({ block: 'nearest' }); } catch (e) { } }
        else if (a === 'eye') { const i = f.password, see = i.type === 'password'; i.type = see ? 'text' : 'password'; b.setAttribute('aria-pressed', String(see)); b.textContent = t(see ? 'hide' : 'show', null, s.l); try { i.focus({ preventScroll: true }); } catch (e) { } }
        else if (a === 'oauth') { if (h && h.oauth) { b.disabled = true; Promise.resolve().then(() => h.oauth(b.getAttribute('data-p'))).catch(() => { b.disabled = false; say(s, t('offline', null, s.l)); }); } }
        else if (a === 'how') how(s);
        else if (a === 'install') { try { W.LowiIG.prompt(); } catch (e) { } leave(s); }
        else if (a === 'later' || a === 'done') leave(s);
    }
    /* the first question of the way they are on */
    function begin(s) {
        if (host() && !s.stay && (env().inapp || (away() && fresh()))) return setStep(s, 'out');
        const f = s.el.querySelector('form.od-form');
        if (s.way === 'have') return setStep(s, 'login', { focus: s.opts.focus });
        if (s.way === 'new') { let nm = ''; try { nm = String((host() && host().name && host().name()) || '').trim(); } catch (e) { } if (nm) { f.name.value = nm; return born(s, { focus: s.opts.focus }); } return setStep(s, 'name', { focus: s.opts.focus }); }
        setStep(s, 'start');
    }
    /* TikTok, Instagram ...: the same address in the phone's own browser. Some of them block the jump: then the way by hand stands in the red box */
    const joinUrl = () => appHref('./').split('#')[0] + '#join';
    function out(s) {
        const u = joinUrl();
        try { W.location.href = env().device === 'android' ? 'intent://' + u.replace(/^https?:\/\//, '').replace('#join', '') + '#Intent;scheme=https;package=com.android.chrome;end' : 'x-safari-' + u; } catch (e) { }
        setTimeout(() => { if (cur !== s || s.step !== 'out' || D.hidden) return; const p = s.el.querySelector('[data-on="out"]'); if (p && !p.querySelector('.od-err')) { const e = D.createElement('div'); e.className = 'od-err'; e.setAttribute('role', 'alert'); e.textContent = t(away() ? 'outBadC' : 'outBad', null, s.l); p.insertBefore(e, p.firstChild); } }, 1600);
    }
    function back(s) {
        if (!s || cur !== s) return;
        if (s.busy || stuck(s)) { s.nb = (s.nb || 0) + 1; s.el.setAttribute('data-back-step', s.step + s.nb); return; }   /* nothing to go back to: the phone's Back stays here too, it does not leave the app */
        if (s.step === 'home' || (s.step === 'how' && !s.hist.length)) return leave(s);
        if (s.step === 'how') uncarry();
        const p = s.hist.pop(); if (!p) return void close();
        if (p === 'bday') return born(s, { push: false });
        setStep(s, p, { push: false });
    }

    function open(o) {
        o = Object.assign({}, o || {});
        if (signed()) { if (typeof o.then === 'function') { try { o.then(); } catch (e) { } } else if (o.then) run(cleanThen(o.then)); return null; }
        const s = build(o), f = s.el.querySelector('form.od-form'), h = host();
        memThen = typeof o.then === 'function' ? o.then : null;
        keep(o.then, o.why, o.n, o.email, o.way);
        if (o.email && idOk(o.email)) f.email.value = String(o.email).trim().toLowerCase();
        if (h) {
            try { if (h.extra) s.el.querySelector('.od-extra').innerHTML = String(h.extra() || ''); } catch (e) { }
            loadProviders().then(list => { if (cur !== s || !list.length) return; const p = s.el.querySelector('#odProv'); if (p) p.innerHTML = provHTML(list, s.l); });
        }
        if (o.wait) setStep(s, 'wait'); else begin(s);
        return s.el;
    }
    /* the sign-in that came along with the icon did not work any more: the first page, and why */
    function arrived() { const s = cur; if (!s || s.step !== 'wait') return; setStep(s, 'start', { push: false }); const x = s.el.querySelector('.od-start'), e = D.createElement('div'); e.className = 'od-err'; e.setAttribute('role', 'alert'); e.textContent = t('codeOld', null, s.l); x.insertBefore(e, x.firstChild); }
    /* the app's setup draws here (index.html R2.onboard / paintOb); without an open page one opens */
    function room() { if (!cur) build({}); return cur.el.querySelector('#odRoom'); }
    function head(step, title, sub) {
        if (!cur || !/^(bday|meet|goal)$/.test(step)) return; cur.hist = []; setStep(cur, step, { push: false });
        if (title) cur.el.querySelector('#odWhy').textContent = title; if (sub) cur.el.querySelector('#odSub').textContent = sub;
    }
    /* the Home Screen page alone: Settings > Put it on your Home Screen, and after signing in on a new phone (once: only when never shown) */
    function install(once) {
        if (!host() || standalone() || !phone() || (once && (wasAsked() || env().inapp))) return false;
        if (cur) return false;
        const s = build({}); s.alone = true; s.homeSeen = true; if (once) setAsked();
        if (env().inapp || away()) { s.alone = true; s.stay = false; setStep(s, 'out', { push: false }); const st = s.el.querySelector('[data-od="stay"]'); if (st) { const aw = away(); st.setAttribute('data-od', aw ? 'here' : 'later'); st.textContent = t(aw ? 'outStay' : 'later', null, s.l); } }
        else setStep(s, 'home', { push: false });
        return true;
    }
    /* one slim box at the top of Today for who uses the app on an iPhone outside Safari; a tap opens the page, its X puts it away for good */
    const SAF = 'lowi.safari.box';
    function safBox() {
        let no = false; try { no = W.localStorage.getItem(SAF) === '0'; } catch (e) { } if (no || !away() || !host()) return '';
        return '<div class="od-saf" data-noi18n><button type="button" class="od-saf-go" data-od-saf="go"><b>' + esc(t('safT')) + '</b><small>' + esc(t('safS')) + '</small></button><button type="button" class="od-saf-x" data-od-saf="x" aria-label="' + esc(t('safX')) + '">' + '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>';
    }
    D.addEventListener('click', e => { const b = e.target && e.target.closest && e.target.closest('[data-od-saf]'); if (!b) return; e.preventDefault(); if (b.getAttribute('data-od-saf') === 'x') { try { W.localStorage.setItem(SAF, '0'); } catch (x) { } const p = b.closest('.od-saf'); if (p) p.remove(); } else install(); });
    function shut(s, quiet) {
        if (!s || cur !== s) return; cur = null;
        W.removeEventListener('keydown', s.key, true);
        const vv = W.visualViewport; if (vv) { vv.removeEventListener('resize', s.fit); vv.removeEventListener('scroll', s.fit); } W.removeEventListener('resize', s.fit);
        try { const a = D.activeElement; if (a && s.el.contains(a)) a.blur(); } catch (e) { }
        D.documentElement.classList.remove('od-open'); s.el.remove();
        if (!quiet) { try { if (s.last && s.last.focus && s.last.isConnected) s.last.focus({ preventScroll: true }); } catch (e) { } }
        try { if (typeof s.opts.onClose === 'function') s.opts.onClose(!!quiet); } catch (e) { }
    }
    /* closing the page is one step back: whatever was under it stays exactly as it was, and the wish is dropped */
    let closedAt = 0;
    function close() { if (!cur) return false; memThen = null; uncarry(); if (!cur.going) forget(); closedAt = Date.now(); shut(cur, false); return true; }

    /* ---- after the account is there ---- */
    function handle(k, fn) { if (typeof k === 'string' && typeof fn === 'function') handlers[k] = fn; }
    function run(th) { if (!th || !handlers[th.k]) return false; try { handlers[th.k](th); } catch (e) { } return true; }
    /* the app calls this once it is signed in and ready (index.html): the wish kept before the reload is carried out once */
    function resume() { if (cur) return false; const j = kept(); if (!j) return false; forget(); return j.then ? run(j.then) : false; }
    /* the app calls this when nobody is signed in: someone who came from the visitor page goes on at once */
    function pending() { const j = kept(); return j ? { why: j.why || 'start', n: j.n || '', then: j.then || null, email: j.email || '', way: j.way || '' } : null; }

    /* ---- a person without an account ---- */
    /* The app marks the page while nobody is signed in (html.od-visitor). The box they would type in (chat, Home) then holds the two
       buttons: the way in is always in sight, at the same place, and nothing floats (27 Dec 2026, door-fit: no pill). */
    const BARS = [['.cm-compose', 'chat'], ['#rdDock .rd-bar', 'start']];
    let barT = 0;
    function bars() {
        const on = D.documentElement.classList.contains('od-visitor'), l = lang();
        for (const b of BARS) { const el = D.querySelector(b[0]); if (!el) continue; const old = el.querySelector(':scope > .od-bar'); if (!on) { if (old) old.remove(); continue; } if (old && old.getAttribute('data-l') === l) continue; if (old) old.remove(); el.insertAdjacentHTML('beforeend', barHTML({ why: b[1] }, l)); const n = el.querySelector(':scope > .od-bar'); if (n) n.setAttribute('data-l', l); }
    }
    function visitor(on) {
        try { D.documentElement.classList.toggle('od-visitor', !!on); } catch (e) { }
        clearInterval(barT); barT = 0; if (D.querySelector) { bars(); if (on) barT = setInterval(bars, 1000); }
        try { D.dispatchEvent(new W.CustomEvent('lowi:visitor')); } catch (e) { }   /* after the two buttons came or went: the chat and the bar on Home fit their words */
    }
    D.addEventListener('click', e => {
        const b = e.target && e.target.closest && e.target.closest('[data-od-door]'); if (!b || b.disabled) return;
        e.preventDefault(); e.stopPropagation(); const why = b.getAttribute('data-od-door') || 'start';
        if (signed()) return;   /* a leftover button on a page that now has its account: nothing to ask */
        open({ why: WHY[why] ? why : 'start', way: b.getAttribute('data-od-way') || '' });
    });
    D.addEventListener('lowi:door-done', () => visitor(!signed()));
    /* setup is done (it comes right after a new account): what they wanted goes on when this page is through */
    W.addEventListener('lowi:setup-done', () => setTimeout(() => { if (!cur && signed()) resume(); }, 600));

    W.LowiOneDoor = { open, close, isOpen: () => !!cur, step: () => (cur ? cur.step : ''), closedAt: () => closedAt, handle, resume, pending, barHTML, visitor, room, head, after, install, arrived, safBox, away, providers: loadProviders, core, _keep: keep, _kept: kept };
})(typeof window !== 'undefined' ? window : {}, typeof document !== 'undefined' ? document : {});
