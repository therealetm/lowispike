/* creator-prep-core.js: Creator pages, the rules and the words (25 Dec 2026; DECISIONS.md "the owner prepares a creator's page and
   hands it over"). The owner: "I do everything for them, almost like web designers do everything for their clients ... I should be
   able to just simply sign in with her username and a password that you just make me, and then check manually if everything looks
   well before I pass it along."
   A prepared account has no e-mail of its own yet: it signs in with a USERNAME. For the server that is the address
   <username>@prep.lowispike.com, an address of ours with no mailbox (supabase/functions/creator-prep/handler.ts holds the same DOMAIN
   and USER_RE; a test compares them). Pure: no DOM, no network. creator-prep.js draws with it, index.html doSignin / doSignup and
   pw-reset.js ask it what a typed sign-in name means. */
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    if (root) root.LowiPrepCore = api;
})(typeof window !== 'undefined' ? window : null, function () {
    'use strict';
    const DOMAIN = 'prep.lowispike.com';
    /* small letters and numbers, with single . _ - in between; 3 to 30 */
    const USER_RE = /^[a-z0-9]+(?:[._-][a-z0-9]+)*$/;
    const MAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;   /* the app's sign-up rule */
    const norm = v => String(v == null ? '' : v).trim().toLowerCase();
    const usernameOk = s => typeof s === 'string' && s.length >= 3 && s.length <= 30 && USER_RE.test(s);
    /* what was typed into the sign-in field is a username: no @, and it fits the rule */
    const isUsername = typed => { const s = norm(typed); return s.indexOf('@') < 0 && usernameOk(s); };
    /* what the sign-in sends for what was typed: an e-mail stays exactly as it is, a username becomes its placeholder address */
    function signInId(typed) { const s = norm(typed); return isUsername(s) ? s + '@' + DOMAIN : s; }
    /* one of our placeholder addresses: nobody may register or reset with it */
    function isPrepEmail(e) { const s = norm(e), at = s.lastIndexOf('@'); if (at < 0) return false; const h = s.slice(at + 1).replace(/\.+$/, ''); return h === DOMAIN || h.slice(-(DOMAIN.length + 1)) === '.' + DOMAIN; }
    const usernameOf = e => { const s = norm(e); return isPrepEmail(s) && s.slice(s.lastIndexOf('@') + 1) === DOMAIN && usernameOk(s.slice(0, s.lastIndexOf('@'))) ? s.slice(0, s.lastIndexOf('@')) : ''; };
    /* her own address at hand-over: the sign-up rule, and never a placeholder */
    const mailOk = e => { const s = norm(e); return s.length <= 254 && MAIL_RE.test(s) && !isPrepEmail(s); };
    const passOk = p => typeof p === 'string' && p.length >= 8 && p.length <= 72;
    const labelOk = v => { const s = String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); return s.length >= 1 && s.length <= 60 ? s : ''; };
    /* a username to start from, made from the name the owner typed: "Lena Kocht" -> "lena.kocht" */
    function suggest(label) {
        let s = String(label == null ? '' : label).toLowerCase();
        try { s = s.replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch (e) { }
        s = s.replace(/[^a-z0-9]+/g, '.').replace(/^\.+|\.+$/g, '').slice(0, 30).replace(/\.+$/, '');
        if (s.length < 3) s = (s ? s + '.' : '') + 'page';
        return usernameOk(s) ? s : 'page';
    }
    /* is this session a prepared account that is not handed over yet? Only the server can set app_metadata. */
    function prepOf(user) {
        const m = user && user.app_metadata;
        if (!m || m.lowi_prep !== true) return null;
        return { label: String(m.lowi_prep_label || '').slice(0, 60), username: usernameOf(user.email) };
    }
    const hasToken = t => typeof t === 'string' && /^[A-Za-z0-9_-]{43}$/.test(t);
    /* the hand-over link's token from an address: the part after # (or ?t=, for a messenger that breaks the #) */
    function tokenFrom(hash, search) {
        const pick = s => { const m = /(?:^|[#?&])t=([A-Za-z0-9_-]{43})(?:&|$)/.exec(String(s || '')); return m ? m[1] : ''; };
        return pick(hash) || pick(search);
    }

    const TXT = {
        en: {
            card: 'Creator pages', cardSub: 'Only you: build a finished page for someone', open: 'Open',
            title: 'Creator pages', intro: 'You build the page in an account of its own. When it looks right, you hand the account over.',
            make: 'New creator page', empty: 'No creator pages yet. Tap “New creator page” to make the first one.', loading: 'Loading…',
            ready: 'Not handed over yet', link: 'Link made, not used yet', handed: d => 'Handed over ' + d, user: u => 'Username: ' + u,
            newT: 'New creator page', nameL: 'Name', namePh: 'For example Lena', nameHint: 'Only you see this name.',
            treeL: 'Linktree (optional)', treePh: 'linktr.ee/name', treeHint: 'The links and their pictures come over by themselves.', go: 'Make the page', goBusy: 'Making the page…',
            pageReady: n => (n === 1 ? 'Page ready: 1 link' : 'Page ready: ' + n + ' links'), pageBare: 'Page ready. Sign in to add the links.',
            treeNo: 'The page is made, but the links did not come over. Sign in and tap “Bring my links over” there.', treeNone: 'The page is made, but no Linktree page with that name was found.',
            signT: 'Sign in', userRow: 'Username', passRow: 'Password', copy: 'Copy', copied: 'Copied', share: 'Share',
            signHow: 'Sign in with this username and password to build and check the page.',
            signOutFirst: 'Sign out of your own account first. Nothing of yours goes into this page.',
            pwOnce: 'Shown only now. Copy it or save it.', pwHidden: 'The password was shown once. Lost it? Make a new one.',
            newPass: 'Make a new password', newPassDone: 'New password made. The old one no longer works.',
            handT: 'Hand over', handGo: 'Make the hand-over link', handNew: 'Make a new link',
            handHow: 'The creator opens this link once and sets their own e-mail and password. After that only they can sign in.',
            handStill: 'Until they make it theirs, this username and password still work.',
            handOut: 'A link is out. It can’t be shown again: make a new one (the old one stops working) or take it back.',
            handAlt: 'Or just send the username and password. In the app, “Make this account yours” does the same.',
            cancel: 'Take the link back', cancelled: 'The link no longer works.',
            shareText: 'Your LOWiSPIKE page is ready. Open this link to make it yours:',
            remove: 'Remove this page', removeQ: n => 'Remove ' + n + '’s page?', removeP: 'The account and everything built in it are deleted. This can’t be undone.',
            removeGo: 'Remove for good', back: 'Cancel', removed: 'Page removed.',
            handedP: 'Only the creator can sign in now. There is nothing left to do here.',
            e_name: 'Add a name (up to 60 characters).', e_username: 'That username doesn’t fit. Small letters and numbers, 3 to 30.', e_link: 'That is not a Linktree address. It looks like linktr.ee/name.',
            e_taken: 'That username is taken. Try another one.', e_full: '20 pages are waiting to be handed over. Hand one over or remove one first.',
            e_limit: 'Too many tries. Wait a bit and try again.', e_fail: 'That didn’t work. Try again.', e_offline: 'No connection. Try again.',
            e_no: 'Only the app owner can do that.', e_missing: 'This tool isn’t set up on the server yet.', e_state: 'This page was already handed over or removed.',
            prepLine: n => 'Prepared page: ' + n, prepLineNo: 'Prepared page',
            mine: 'Make this account yours', mineSub: 'Set your own e-mail and password. After that only you can sign in.',
            mineP: 'This page signs in with a username that was made for you. Put in your own e-mail and a new password. After that only you can sign in.',
            emailL: 'Your e-mail', pwL: 'New password', pwHint: 'At least 8 characters.', show: 'Show password', mineGo: 'This is my account now',
            mineDone: 'Done. This account is yours now.',
            m_email: 'That e-mail doesn’t look right.', m_password: 'The password needs 8 to 72 characters.',
            m_taken: 'This e-mail already has an account. Use another e-mail.', m_busy: 'One moment. Then tap again.', m_no: 'This account is already yours.',
            userWrong: 'That username and password don’t match.',
            userForgot: 'A username has no email for a reset. Ask the person who made this page for you for a new password.'
        },
        de: {
            card: 'Creator-Seiten', cardSub: 'Nur du: eine fertige Seite für jemanden bauen', open: 'Öffnen',
            title: 'Creator-Seiten', intro: 'Du baust die Seite in einem eigenen Konto. Wenn alles gut aussieht, gibst du das Konto ab.',
            make: 'Neue Creator-Seite', empty: 'Noch keine Creator-Seiten. Tippe auf „Neue Creator-Seite“ für die erste.', loading: 'Wird geladen…',
            ready: 'Noch nicht abgegeben', link: 'Link erstellt, noch nicht benutzt', handed: d => 'Abgegeben am ' + d, user: u => 'Benutzername: ' + u,
            newT: 'Neue Creator-Seite', nameL: 'Name', namePh: 'Zum Beispiel Lena', nameHint: 'Diesen Namen siehst nur du.',
            treeL: 'Linktree (optional)', treePh: 'linktr.ee/name', treeHint: 'Die Links und ihre Bilder kommen von selbst mit.', go: 'Seite anlegen', goBusy: 'Seite wird angelegt…',
            pageReady: n => (n === 1 ? 'Seite fertig: 1 Link' : 'Seite fertig: ' + n + ' Links'), pageBare: 'Seite fertig. Melde dich an, um die Links hinzuzufügen.',
            treeNo: 'Die Seite ist angelegt, aber die Links kamen nicht mit. Melde dich an und tipp dort auf „Meine Links rüberholen“.', treeNone: 'Die Seite ist angelegt, aber unter dem Namen gibt es keine Linktree-Seite.',
            signT: 'Anmelden', userRow: 'Benutzername', passRow: 'Passwort', copy: 'Kopieren', copied: 'Kopiert', share: 'Teilen',
            signHow: 'Melde dich mit diesem Benutzernamen und Passwort an, um die Seite zu bauen und zu prüfen.',
            signOutFirst: 'Melde dich zuerst aus deinem eigenen Konto ab. Nichts von dir kommt in diese Seite.',
            pwOnce: 'Nur jetzt sichtbar. Kopier es oder speicher es.', pwHidden: 'Das Passwort wurde einmal gezeigt. Verloren? Mach ein neues.',
            newPass: 'Neues Passwort machen', newPassDone: 'Neues Passwort gemacht. Das alte geht nicht mehr.',
            handT: 'Abgeben', handGo: 'Übergabe-Link erstellen', handNew: 'Neuen Link erstellen',
            handHow: 'Die Person öffnet diesen Link einmal und legt ihre eigene E-Mail und ihr Passwort fest. Danach kann nur noch sie sich anmelden.',
            handStill: 'Bis sie das Konto übernimmt, funktionieren Benutzername und Passwort weiter.',
            handOut: 'Ein Link ist unterwegs. Er lässt sich nicht nochmal zeigen: Mach einen neuen (der alte geht dann nicht mehr) oder nimm ihn zurück.',
            handAlt: 'Oder schick einfach Benutzername und Passwort. In der App macht „Mach dieses Konto zu deinem“ dasselbe.',
            cancel: 'Link zurücknehmen', cancelled: 'Der Link geht nicht mehr.',
            shareText: 'Deine LOWiSPIKE-Seite ist fertig. Öffne diesen Link, dann gehört sie dir:',
            remove: 'Diese Seite entfernen', removeQ: n => 'Die Seite von ' + n + ' entfernen?', removeP: 'Das Konto und alles, was darin gebaut wurde, wird gelöscht. Das lässt sich nicht rückgängig machen.',
            removeGo: 'Für immer entfernen', back: 'Abbrechen', removed: 'Seite entfernt.',
            handedP: 'Jetzt kann sich nur noch die Person selbst anmelden. Hier gibt es nichts mehr zu tun.',
            e_name: 'Gib einen Namen ein (höchstens 60 Zeichen).', e_username: 'Dieser Benutzername passt nicht. Kleine Buchstaben und Zahlen, 3 bis 30.', e_link: 'Das ist keine Linktree-Adresse. Sie sieht so aus: linktr.ee/name.',
            e_taken: 'Diesen Benutzernamen gibt es schon. Nimm einen anderen.', e_full: '20 Seiten warten auf die Übergabe. Gib zuerst eine ab oder entferne eine.',
            e_limit: 'Zu viele Versuche. Warte kurz und versuch es nochmal.', e_fail: 'Das hat nicht geklappt. Versuch es nochmal.', e_offline: 'Keine Verbindung. Versuch es nochmal.',
            e_no: 'Das kann nur der Besitzer der App.', e_missing: 'Dieses Werkzeug ist auf dem Server noch nicht eingerichtet.', e_state: 'Diese Seite wurde schon abgegeben oder entfernt.',
            prepLine: n => 'Vorbereitete Seite: ' + n, prepLineNo: 'Vorbereitete Seite',
            mine: 'Mach dieses Konto zu deinem', mineSub: 'Leg deine eigene E-Mail und dein Passwort fest. Danach kannst nur noch du dich anmelden.',
            mineP: 'Diese Seite meldet sich mit einem Benutzernamen an, der für dich gemacht wurde. Gib deine eigene E-Mail und ein neues Passwort ein. Danach kannst nur noch du dich anmelden.',
            emailL: 'Deine E-Mail', pwL: 'Neues Passwort', pwHint: 'Mindestens 8 Zeichen.', show: 'Passwort zeigen', mineGo: 'Das ist jetzt mein Konto',
            mineDone: 'Fertig. Dieses Konto gehört jetzt dir.',
            m_email: 'Diese E-Mail sieht nicht richtig aus.', m_password: 'Das Passwort braucht 8 bis 72 Zeichen.',
            m_taken: 'Zu dieser E-Mail gibt es schon ein Konto. Nimm eine andere E-Mail.', m_busy: 'Einen Moment. Dann tipp nochmal.', m_no: 'Dieses Konto gehört dir schon.',
            userWrong: 'Benutzername und Passwort passen nicht zusammen.',
            userForgot: 'Zu einem Benutzernamen gibt es keine E-Mail zum Zurücksetzen. Frag die Person, die diese Seite für dich gemacht hat, nach einem neuen Passwort.'
        },
        es: {
            card: 'Páginas de creadores', cardSub: 'Solo tú: construye una página lista para alguien', open: 'Abrir',
            title: 'Páginas de creadores', intro: 'Construyes la página en una cuenta propia. Cuando se vea bien, entregas la cuenta.',
            make: 'Nueva página de creador', empty: 'Aún no hay páginas de creadores. Toca «Nueva página de creador» para hacer la primera.', loading: 'Cargando…',
            ready: 'Aún no entregada', link: 'Enlace creado, aún sin usar', handed: d => 'Entregada el ' + d, user: u => 'Usuario: ' + u,
            newT: 'Nueva página de creador', nameL: 'Nombre', namePh: 'Por ejemplo Lena', nameHint: 'Este nombre solo lo ves tú.',
            treeL: 'Linktree (opcional)', treePh: 'linktr.ee/nombre', treeHint: 'Los enlaces y sus fotos vienen solos.', go: 'Crear la página', goBusy: 'Creando la página…',
            pageReady: n => (n === 1 ? 'Página lista: 1 enlace' : 'Página lista: ' + n + ' enlaces'), pageBare: 'Página lista. Entra para añadir los enlaces.',
            treeNo: 'La página está creada, pero los enlaces no vinieron. Entra y toca «Traer mis enlaces» allí.', treeNone: 'La página está creada, pero no hay ninguna página de Linktree con ese nombre.',
            signT: 'Entrar', userRow: 'Usuario', passRow: 'Contraseña', copy: 'Copiar', copied: 'Copiado', share: 'Compartir',
            signHow: 'Entra con este usuario y esta contraseña para construir y revisar la página.',
            signOutFirst: 'Primero sal de tu propia cuenta. Nada tuyo pasa a esta página.',
            pwOnce: 'Solo se ve ahora. Cópiala o guárdala.', pwHidden: 'La contraseña se mostró una vez. ¿La perdiste? Crea una nueva.',
            newPass: 'Crear contraseña nueva', newPassDone: 'Contraseña nueva creada. La anterior ya no sirve.',
            handT: 'Entregar', handGo: 'Crear el enlace de entrega', handNew: 'Crear un enlace nuevo',
            handHow: 'La persona abre este enlace una vez y pone su propio correo y contraseña. Después solo ella puede entrar.',
            handStill: 'Hasta que la haga suya, este usuario y esta contraseña siguen funcionando.',
            handOut: 'Hay un enlace enviado. No se puede mostrar otra vez: crea uno nuevo (el anterior deja de servir) o retíralo.',
            handAlt: 'O envía solo el usuario y la contraseña. En la app, «Haz tuya esta cuenta» hace lo mismo.',
            cancel: 'Retirar el enlace', cancelled: 'El enlace ya no sirve.',
            shareText: 'Tu página de LOWiSPIKE está lista. Abre este enlace para hacerla tuya:',
            remove: 'Quitar esta página', removeQ: n => '¿Quitar la página de ' + n + '?', removeP: 'Se borran la cuenta y todo lo que se construyó en ella. No se puede deshacer.',
            removeGo: 'Quitar para siempre', back: 'Cancelar', removed: 'Página quitada.',
            handedP: 'Ahora solo la persona puede entrar. Aquí ya no queda nada por hacer.',
            e_name: 'Pon un nombre (hasta 60 caracteres).', e_username: 'Ese usuario no vale. Letras minúsculas y números, de 3 a 30.', e_link: 'Eso no es una dirección de Linktree. Es así: linktr.ee/nombre.',
            e_taken: 'Ese usuario ya existe. Prueba otro.', e_full: 'Hay 20 páginas esperando la entrega. Entrega una o quita una primero.',
            e_limit: 'Demasiados intentos. Espera un poco e inténtalo de nuevo.', e_fail: 'No funcionó. Inténtalo de nuevo.', e_offline: 'Sin conexión. Inténtalo de nuevo.',
            e_no: 'Solo el dueño de la app puede hacer eso.', e_missing: 'Esta herramienta aún no está preparada en el servidor.', e_state: 'Esta página ya se entregó o se quitó.',
            prepLine: n => 'Página preparada: ' + n, prepLineNo: 'Página preparada',
            mine: 'Haz tuya esta cuenta', mineSub: 'Pon tu propio correo y contraseña. Después solo tú puedes entrar.',
            mineP: 'Esta página entra con un usuario que se creó para ti. Pon tu propio correo y una contraseña nueva. Después solo tú puedes entrar.',
            emailL: 'Tu correo', pwL: 'Contraseña nueva', pwHint: 'Al menos 8 caracteres.', show: 'Mostrar contraseña', mineGo: 'Ahora esta cuenta es mía',
            mineDone: 'Listo. Esta cuenta ya es tuya.',
            m_email: 'Ese correo no parece correcto.', m_password: 'La contraseña necesita de 8 a 72 caracteres.',
            m_taken: 'Este correo ya tiene una cuenta. Usa otro correo.', m_busy: 'Un momento. Luego toca otra vez.', m_no: 'Esta cuenta ya es tuya.',
            userWrong: 'Ese usuario y esa contraseña no coinciden.',
            userForgot: 'Un usuario no tiene correo para restablecer. Pide una contraseña nueva a quien hizo esta página para ti.'
        }
    };
    const lang3 = l => { l = String(l || '').slice(0, 2).toLowerCase(); return l === 'de' || l === 'es' ? l : 'en'; };
    const words = l => TXT[lang3(l)];
    /* the words for a server answer's why (owner tool: e_; "Make this account yours": m_, then e_) */
    /* the n-th try for a username that is taken: lena.kocht, lena.kocht.2, lena.kocht.3 ... (still inside the rule) */
    function nth(base, n) { const b = usernameOk(base) ? base : 'page'; return n <= 1 ? b : b.slice(0, 30 - String(n).length - 1).replace(/[._-]+$/, '') + '.' + n; }
    /* what the owner reads after a page was made: "Page ready: 10 links", or why the links did not come */
    function madeText(l, res) { const t = words(l), n = res && typeof res.links === 'number' ? res.links : 0; if (n > 0) return t.pageReady(n); if (res && res.why) return res.why === 'notfound' ? t.treeNone : t.treeNo; return res && res.asked ? t.treeNo : ''; }
    function why(l, code, mine) { const t = words(l), c = String(code || 'fail'); return (mine && t['m_' + c]) || t['e_' + c] || t.e_fail; }
    /* the state of one row, in words */
    function stateText(l, p, day) { const t = words(l); return p && p.state === 'handed' ? t.handed(day || '') : p && p.state === 'link' ? t.link : t.ready; }

    return { DOMAIN, USER_RE, usernameOk, isUsername, signInId, isPrepEmail, usernameOf, mailOk, passOk, labelOk, suggest, nth, madeText, prepOf, hasToken, tokenFrom, TXT, lang3, words, why, stateText };
});
