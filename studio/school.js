/* studio/school.js (20 Dec 2026): the Creator School, a page inside the Creator Studio.
   Emmanuel, 19 Dec 2026: "I want to sell the concept of make yourself your own everyday app ... people are always going to buy
   knowledge ... So let's build that into our app. Maybe in the section of Creator Studio ... the levels that we have is, we have the
   free section with the companion and the game. Then we have the pay if you want section with the food niche community. Then we
   have the low subscription based app, which is the Creator Studio. And then we have the more value-based ... your own video school,
   your own video course models, ever growing ... Maybe it should be a one-time purchase ... you buy it once and you own the keys
   forever to everything." / "Creator Studio is for content creation. Creator School is for money making. Redesigned 29 Dec 2026: recurring-intro daily series, voice-note lessons, proof card, stage map, every lesson ends in a Creator Studio action."
   Pages (studio/pages.js, so Back goes exactly one step):
   - the School: what you get in two lines, the ONE main button, the four levels, the lessons under their modules (a locked lesson
     shows its title and length, never its video) and, for the owner, three rows of tools;
   - one lesson: title, the video (it loads only when Play is tapped), a short text, "do this now" steps to tick, Done;
   - owner only: Lessons (add, edit, order), one lesson's form, Price and sale, Give access.
   The server (supabase/functions/school) decides who sees what: the first lesson is free for everyone, the rest reaches only people
   with the keys and the owner. Paying is one Stripe Checkout payment at the owner's price; the keys are a row in the database
   (public.school_access) written by the payment webhook, never by this page. While the owner has not opened the sale the button says
   "Tell me when it opens" and the wish stays on this phone. Lessons done and ticked steps stay on this phone too.
   With an older server (no "school" function yet) the School is shown empty and closed, and explains itself. */
(function (W, D) {
  'use strict';
  var C = W.StudioSchoolCore, P = W.StudioPages; if (!C || !P || W.StudioSchool) return;
  var FN = 'https://vnfwmifmsfecascwaody.supabase.co/functions/v1/school', MFN = FN.replace(/school$/, 'member'), PUBKEY = 'sb_publishable_iVA3wCYxzfWu2q8SSgieWw_adXbx4Qd';
  var L = (function () { var l = ''; try { l = localStorage.getItem('lowispike.lang') || ''; } catch (e) { } l = String(l || navigator.language || 'en').slice(0, 2).toLowerCase(); return l === 'de' || l === 'es' ? l : 'en'; })();
  var I = {en: 0, de: 1, es: 2}[L];
  var HUB = /[?&]hub=1/.test(W.location.search);
  var T = {
    name: ['Creator School', 'Creator School', 'Creator School'],
    back: ['Back', 'Zurück', 'Atrás'],
    sub: ['One daily series. No burnout.', 'Eine tägliche Serie. Kein Burnout.', 'Una serie diaria. Sin agotarte.'],
    h: ['Creator School', 'Creator School', 'Creator School'],
    p: ['Listen for a minute. Then do one small step.', 'Hör eine Minute zu (auf Englisch). Dann mach einen kleinen Schritt.', 'Escucha un minuto (en inglés). Luego da un pequeño paso.'],
    honest: ['You learn the steps. What you earn depends on you; nothing is promised.', 'Du lernst die Schritte. Was du verdienst, hängt von dir ab; versprochen wird nichts.', 'Aprendes los pasos. Lo que ganes depende de ti; no se promete nada.'],
    who: ['with {n}', 'mit {n}', 'con {n}'], whoN: ['Emmanuel Montag', 'Emmanuel Montag', 'Emmanuel Montag'],
    proof1: ['155 kg to 99 kg. Founder of LOWiSPIKE.', '155 kg auf 99 kg. Gründer von LOWiSPIKE.', 'De 155 kg a 99 kg. Fundador de LOWiSPIKE.'],
    s1: ['Start clean', 'Sauber starten', 'Empieza limpio'], s2: ['The daily series', 'Die tägliche Serie', 'La serie diaria'],
    s3: ['Make it in the Studio', 'Im Studio machen', 'Hazlo en el Studio'], s4: ['Sell without pitching', 'Verkaufen ohne Druck', 'Vender sin presionar'],
    voice: ['Voice note', 'Sprachnotiz', 'Nota de voz'],
    studio: ['Do it in the Studio', 'Mach es im Studio', 'Hazlo en el Studio'], pause: ['Pause', 'Pause', 'Pausa'], seek: ['Where you are in the voice note', 'Stelle in der Sprachnotiz', 'Punto de la nota de voz'],
    comes: ['One moment, the voice note is loading.', 'Einen Moment, die Sprachnachricht lädt.', 'Un momento, la nota de voz se está cargando.'],
    noPlay: ['It could not be played. Check your connection and tap again.', 'Das ließ sich nicht abspielen. Prüf deine Verbindung und tipp nochmal.', 'No se pudo reproducir. Revisa tu conexión y toca otra vez.'],
    levels: ['THE FOUR LEVELS', 'DIE VIER STUFEN', 'LOS CUATRO NIVELES'],
    l1: ['Free', 'Kostenlos', 'Gratis'], l1s: ['Your companion and the game', 'Dein Begleiter und das Spiel', 'Tu compañero y el juego'],
    l2: ['Pay what you want', 'Zahl, was du willst', 'Paga lo que quieras'], l2s: ['The food community', 'Die Food-Community', 'La comunidad de comida'],
    l3: ['Creator Studio', 'Creator Studio', 'Creator Studio'], l3s: ['Small monthly price: make your content', 'Kleiner Monatspreis: mach deine Inhalte', 'Pequeña cuota mensual: crea tu contenido'],
    l4: ['Creator School', 'Creator School', 'Creator School'], l4s: ['Pay once: learn to sell your own app', 'Einmal zahlen: lerne, deine eigene App zu verkaufen', 'Un solo pago: aprende a vender tu propia app'],
    here: ['You are here', 'Du bist hier', 'Estás aquí'],
    lessons: ['LESSONS', 'LEKTIONEN', 'LECCIONES'], lessonN: ['Lesson {n}', 'Lektion {n}', 'Lección {n}'],
    min: ['{n} min', '{n} Min.', '{n} min'], free: ['Free', 'Gratis', 'Gratis'], locked: ['locked', 'gesperrt', 'bloqueada'], doneA: ['done', 'erledigt', 'hecha'],
    lockMsg: ['This lesson opens when you get all lessons.', 'Diese Lektion öffnet sich, wenn du alle Lektionen holst.', 'Esta lección se abre cuando consigues todas las lecciones.'],
    empty: ['The first lessons are being recorded. They show up here.', 'Die ersten Lektionen werden gerade aufgenommen. Sie erscheinen hier.', 'Las primeras lecciones se están grabando. Aparecerán aquí.'],
    emptyO: ['No lessons yet. A lesson is a title, a short text and a voice-note link.', 'Noch keine Lektionen. Eine Lektion ist ein Titel, ein kurzer Text und ein Voice-Note-Link.', 'Aún no hay lecciones. Una lección es un título, un texto corto y un enlace de nota de voz.'],
    loading: ['Loading the School…', 'Lade die School…', 'Cargando la School…'],
    loadFail: ['The lessons could not be loaded. Check your connection.', 'Die Lektionen ließen sich nicht laden. Prüf deine Verbindung.', 'No se pudieron cargar las lecciones. Revisa tu conexión.'], again: ['Try again', 'Nochmal versuchen', 'Reintentar'],
    bAdd: ['Add your first lesson', 'Füg deine erste Lektion hinzu', 'Añade tu primera lección'],
    bStart: ['Start lesson 1', 'Lektion 1 starten', 'Empezar la lección 1'], bCont: ['Continue: lesson {n}', 'Weiter: Lektion {n}', 'Continuar: lección {n}'],
    bAgain: ['All done · listen again', 'Alles erledigt · nochmal anhören', 'Todo hecho · escuchar otra vez'],
    bFree: ['Listen to lesson 1 free', 'Lektion 1 gratis anhören', 'Escuchar la lección 1 gratis'],
    bBuy: ['Get all lessons · {p}', 'Alle Lektionen holen · {p}', 'Consigue todas las lecciones · {p}'], bBuy0: ['Get all lessons', 'Alle Lektionen holen', 'Consigue todas las lecciones'],
    buyNote: ['One payment. No subscription. Yours for good, with every new lesson.', 'Eine Zahlung. Kein Abo. Für immer deins, mit jeder neuen Lektion.', 'Un solo pago. Sin suscripción. Tuyo para siempre, con cada lección nueva.'],
    later: ['Founding price. Later {p}.', 'Gründerpreis. Später {p}.', 'Precio de fundador. Después {p}.'],
    bSign: ['Sign in or register', 'Anmelden oder registrieren', 'Iniciar sesión o registrarse'],
    signNote: ['A free account first. Then you can get all lessons with one payment.', 'Erst ein kostenloses Konto. Dann holst du alle Lektionen mit einer Zahlung.', 'Primero una cuenta gratis. Luego consigues todas las lecciones con un solo pago.'],
    bWish: ['Tell me when it opens', 'Sag mir, wenn es öffnet', 'Avísame cuando abra'], bWished: ['✓ Noted on this phone', '✓ Auf diesem Handy gemerkt', '✓ Anotado en este móvil'],
    wishNote: ['Not for sale yet.', 'Noch nicht zu kaufen.', 'Aún no está a la venta.'], wishedNote: ['When it opens, you see it right here.', 'Wenn es öffnet, siehst du es genau hier.', 'Cuando abra, lo verás aquí mismo.'],
    openNow: ['It is open now.', 'Jetzt ist es offen.', 'Ya está abierto.'],
    keys: ['You hold the keys. Every lesson is yours.', 'Du hast die Schlüssel. Jede Lektion gehört dir.', 'Tienes las llaves. Todas las lecciones son tuyas.'],
    prog: ['{d} of {t} lessons done', '{d} von {t} Lektionen erledigt', '{d} de {t} lecciones hechas'],
    opening: ['Opening checkout…', 'Kasse wird geöffnet…', 'Abriendo el pago…'], fail: ['That didn’t work. Please try again.', 'Das hat nicht geklappt. Bitte versuch es noch einmal.', 'No ha funcionado. Inténtalo de nuevo.'],
    paidWait: ['Thank you. The payment is still on its way; the lessons open here as soon as it arrives.', 'Danke. Die Zahlung ist noch unterwegs; die Lektionen öffnen sich hier, sobald sie da ist.', 'Gracias. El pago aún está en camino; las lecciones se abren aquí en cuanto llegue.'],
    paidOk: ['Welcome. Every lesson is yours now.', 'Willkommen. Jede Lektion gehört jetzt dir.', 'Bienvenido. Todas las lecciones son tuyas.'],
    play: ['Play the video', 'Video abspielen', 'Reproducir el vídeo'], openV: ['Open the video', 'Video öffnen', 'Abrir el vídeo'], playA: ['Play the voice note', 'Sprachnotiz abspielen', 'Reproducir la nota de voz'],
    doNow: ['Now do this', 'Mach das jetzt', 'Haz esto ahora'],
    bDone: ['Done · next lesson', 'Fertig · nächste Lektion', 'Hecho · siguiente lección'], bDone1: ['Done', 'Fertig', 'Hecho'], isDone: ['✓ Done', '✓ Erledigt', '✓ Hecha'], bNext: ['Next lesson', 'Nächste Lektion', 'Siguiente lección'],
    owner: ['Only you', 'Nur du', 'Solo tú'],
    oLess: ['Lessons', 'Lektionen', 'Lecciones'], oLessS: ['{n} lessons · add, edit, put in order', '{n} Lektionen · hinzufügen, ändern, ordnen', '{n} lecciones · añadir, editar, ordenar'],
    oPrice: ['Price', 'Preis', 'Precio'], oOpen: ['sale open', 'Verkauf offen', 'venta abierta'], oClosed: ['sale closed', 'Verkauf geschlossen', 'venta cerrada'],
    oGive: ['Give access', 'Zugang', 'Dar acceso'], oGiveS: ['Let someone in free', 'Jemanden gratis reinlassen', 'Deja entrar gratis a alguien'],
    notReady: ['Not ready yet: the server update is waiting.', 'Noch nicht bereit: Das Server-Update wartet.', 'Aún no está listo: la actualización del servidor está pendiente.'],
    add: ['Add a lesson', 'Lektion hinzufügen', 'Añadir una lección'], edit: ['Edit', 'Ändern', 'Editar'], editT: ['Edit lesson', 'Lektion ändern', 'Editar lección'],
    up: ['Move up', 'Nach oben', 'Subir'], down: ['Move down', 'Nach unten', 'Bajar'],
    fModule: ['Module (the chapter it belongs to)', 'Modul (das Kapitel, zu dem sie gehört)', 'Módulo (el capítulo al que pertenece)'], fTitle: ['Title', 'Titel', 'Título'], fBody: ['Short text', 'Kurzer Text', 'Texto corto'],
    fVideo: ['Voice-note or video link (https mp3, unlisted YouTube or Vimeo, or a video file)', 'Voice-Note- oder Videolink (https mp3, nicht gelistetes YouTube oder Vimeo, oder eine Videodatei)', 'Enlace de nota de voz o vídeo (mp3 https, YouTube o Vimeo oculto, o un archivo de vídeo)'],
    fMin: ['Length in minutes', 'Länge in Minuten', 'Duración en minutos'], fSteps: ['Do this now: one step per line (optional)', 'Mach das jetzt: ein Schritt pro Zeile (optional)', 'Haz esto ahora: un paso por línea (opcional)'],
    save: ['Save lesson', 'Lektion speichern', 'Guardar lección'], saving: ['Saving…', 'Speichere…', 'Guardando…'], del: ['Delete lesson', 'Lektion löschen', 'Eliminar lección'],
    delQ: ['Delete this lesson for everyone?', 'Diese Lektion für alle löschen?', '¿Eliminar esta lección para todos?'], delYes: ['Yes, delete', 'Ja, löschen', 'Sí, eliminar'], keep: ['Keep it', 'Behalten', 'Conservarla'],
    errTitle: ['Give the lesson a title.', 'Gib der Lektion einen Titel.', 'Ponle un título a la lección.'], errVideo: ['The video link must start with https://', 'Der Videolink muss mit https:// beginnen', 'El enlace del vídeo debe empezar por https://'],
    firstFree: ['The first lesson in the list is free for everyone.', 'Die erste Lektion der Liste ist für alle gratis.', 'La primera lección de la lista es gratis para todos.'],
    pPrice: ['Price, paid once', 'Preis, einmal bezahlt', 'Precio, un solo pago'], pCur: ['Currency', 'Währung', 'Moneda'],
    pLater: ['Later price (empty = not shown)', 'Späterer Preis (leer = nicht gezeigt)', 'Precio posterior (vacío = no se muestra)'],
    pSell: ['Sale open', 'Verkauf offen', 'Venta abierta'], pSellOn: ['On: people can buy now.', 'An: Man kann jetzt kaufen.', 'Activada: ya se puede comprar.'],
    pSellOff: ['Off: the button says “Tell me when it opens”.', 'Aus: Der Knopf sagt „Sag mir, wenn es öffnet“.', 'Desactivada: el botón dice «Avísame cuando abra».'],
    noStripe: ['Stripe is not connected on the server yet, so nobody can pay.', 'Stripe ist auf dem Server noch nicht verbunden, also kann niemand zahlen.', 'Stripe aún no está conectado en el servidor, así que nadie puede pagar.'],
    pSave: ['Save', 'Speichern', 'Guardar'], pSaved: ['Saved.', 'Gespeichert.', 'Guardado.'], errPrice: ['Type a price of at least 1.', 'Gib einen Preis von mindestens 1 ein.', 'Escribe un precio de al menos 1.'],
    pNote: ['Paid through your Stripe account, like the Studio membership. One payment, no subscription.', 'Bezahlt über dein Stripe-Konto, wie die Studio-Mitgliedschaft. Eine Zahlung, kein Abo.', 'Se paga con tu cuenta de Stripe, como la membresía del Studio. Un solo pago, sin suscripción.'],
    find: ['Search name or email', 'Name oder E-Mail suchen', 'Buscar nombre o correo'], gGive: ['Give access', 'Zugang geben', 'Dar acceso'], gHas: ['✓ Take back', '✓ Zurücknehmen', '✓ Quitar'], gHasL: ['{n} has access. Take it back', '{n} hat Zugang. Zurücknehmen', '{n} tiene acceso. Quitarlo'],
    gPaid: ['Paid', 'Bezahlt', 'Pagado'], noName: ['No name yet', 'Noch kein Name', 'Sin nombre'], gLoad: ['Loading…', 'Lade…', 'Cargando…']
  };
  function t(k, o) { var s = String((T[k] || [k])[I]); if (o) for (var x in o) s = s.split('{' + x + '}').join(o[x]); return s; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]; }); }
  var SVG = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
  var IC = {
    cap: '<path d="M2.5 9.5 12 5l9.5 4.5L12 14z"/><path d="M6.5 11.6V16c1.4 1.3 3.3 2 5.5 2s4.1-.7 5.5-2v-4.4"/><path d="M21.5 9.5v5"/>',
    lock: '<rect x="5" y="10.5" width="14" height="9.5" rx="2.5"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
    play: '<path d="M8 5.5v13l11-6.5z" fill="currentColor"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    pen: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>', up: '<path d="M6 14l6-6 6 6"/>', down: '<path d="M6 10l6 6 6-6"/>',
    list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>', tag: '<path d="M3.5 12.5V4.5h8l9 9-8 8z"/><path d="M8 8.5h.01"/>',
    pause: '<path d="M8 5.5v13M16 5.5v13" stroke-width="4"/>', film: '<rect x="3" y="6" width="12.5" height="12" rx="3"/><path d="M15.5 10.5 21 7.5v9l-5.5-3"/>',
    gift: '<rect x="4" y="11" width="16" height="9" rx="2"/><path d="M3 7.5h18V11H3zM12 7.5V20"/><path d="M12 7.5c-1.2-3-4.5-3.5-4.5-1.5s2.5 1.5 4.5 1.5zM12 7.5c1.2-3 4.5-3.5 4.5-1.5S14 7.5 12 7.5z"/>'
  };
  function ic(n, cls) { return '<svg ' + SVG + (cls ? ' class="' + cls + '"' : '') + '>' + IC[n] + '</svg>'; }
  function chev() { return W.LowiDesign ? W.LowiDesign.icon('chev', 'ld-chev') : '<span class="ld-chev" aria-hidden="true">›</span>'; }

  /* ---------- what stays on this phone ---------- */
  function lsGet(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  var K_DONE = 'lowi.school.done.v1', K_STEPS = 'lowi.school.steps.v1', K_WISH = 'lowi.school.wish', K_CACHE = 'lowi.school.cache.v1';
  var DONE = lsGet(K_DONE, {}), STEPS = lsGet(K_STEPS, {}), WISH = !!lsGet(K_WISH, 0);
  function uid() { try { var a = JSON.parse(localStorage.getItem('lowi.auth') || 'null'); return a && a.user && a.user.id || ''; } catch (e) { return ''; } }
  var SIGNED = !!uid();
  /* ST: the server's last answer. loaded: an answer is in (fresh, or this person's copy from the last visit); live: the fresh one;
     old: the server does not know the School yet; fail: the request did not get through */
  var ST = {loaded: false, live: false, old: false, fail: false, member: false, owner: false, signed: false, selling: false, open: false, stripe: false, cents: 0, currency: '', later: 0, lessons: []};
  (function () { var c = lsGet(K_CACHE, null); if (c && c.uid === uid() && c.a && Array.isArray(c.a.lessons)) take(c.a, true); })();
  function take(j, cached) {
    ST.loaded = true; ST.live = !cached; ST.old = false; ST.fail = false;
    ST.member = !!j.member; ST.owner = !!j.owner; ST.signed = !!j.signed; ST.selling = !!j.selling; ST.open = !!j.open; ST.stripe = !!j.stripe;
    ST.cents = +j.cents || 0; ST.currency = String(j.currency || ''); ST.later = +j.later || 0; ST.lessons = Array.isArray(j.lessons) ? j.lessons : [];
    if (!cached) { lsSet(K_CACHE, {uid: uid(), a: j}); var d = C.prune(DONE, ST.lessons); if (Object.keys(d).length !== Object.keys(DONE).length && ST.lessons.length) { DONE = d; lsSet(K_DONE, DONE); } }
  }
  var MSG = '', BUSY = false, HOT = false;   /* HOT: it opened for sale since the person asked to be told */

  /* ---------- the server ---------- */
  function token() {
    if (!SIGNED) return Promise.resolve('');
    return new Promise(function (ok) { var n = 0; (function wait() {
      if (W.__studioSB) return W.__studioSB.auth.getSession().then(function (r) { ok(r && r.data && r.data.session && r.data.session.access_token || ''); }).catch(function () { ok(''); });
      if (++n > 60) return ok(''); setTimeout(wait, 100); })(); });
  }
  function post(url, body) {
    return token().then(function (tk) {
      return fetch(url, {method: 'POST', headers: {'Content-Type': 'application/json', apikey: PUBKEY, Authorization: 'Bearer ' + (tk || PUBKEY)}, body: JSON.stringify(body)});
    }).then(function (r) { return r.json().then(function (j) { if (!r.ok) { var e = new Error(j && j.error || 'http'); e.status = r.status; throw e; } return j; }, function () { var e = new Error('http'); e.status = r.status; throw e; }); });
  }
  function call(body) { return post(FN, body); }
  /* an answer that means "this server does not have the School yet" (function or tables missing) */
  function isOld(e) { var m = String(e && e.message || ''); return m === 'bad_action' || m === 'not_ready' || (e && (e.status === 404 || e.status === 503)); }
  var LOADING = null;
  function load() {
    if (LOADING) return LOADING;
    LOADING = call({action: 'home'}).then(function (j) {
      take(j, false); HOT = ST.selling && WISH && !ST.member;
    }, function (e) { if (isOld(e)) { ST.old = true; ST.fail = false; if (!ST.live) { ST.loaded = true; ST.lessons = []; ST.member = ST.owner = ST.selling = false; } } else ST.fail = true; })
      .then(function () { LOADING = null; repaint(); });
    return LOADING;
  }

  /* every School page. On the Studio's own page the camera hides the Studio's round Back (cam.css: #st and #back are not shown),
     so a School page opened on top of it (back from the checkout or from sign-in) carries the same round Back itself. */
  function backFix() {
    if (!D.documentElement.classList.contains('st-camone')) return;
    Array.prototype.forEach.call(D.querySelectorAll('.sc-page .st-pg-h'), function (h) { var sp = h.querySelector('.st-pg-sp'); if (!sp || sp.querySelector('.sc-back')) return;
      sp.removeAttribute('aria-hidden'); sp.innerHTML = '<button type="button" class="sc-hbtn sc-back" data-sc="back" aria-label="' + esc(t('back')) + '">' + ic('back') + '</button>'; });
  }
  function page(id, o) { var el = P.push(id, o); backFix(); return el; }
  /* ---------- the School's front page ---------- */
  function priceNow() { return C.price(ST.cents, ST.currency, L); }
  function lessonById(id) { for (var i = 0; i < ST.lessons.length; i++) if (ST.lessons[i].id === id) return ST.lessons[i]; return null; }
  function numOf(id) { for (var i = 0; i < ST.lessons.length; i++) if (ST.lessons[i].id === id) return i + 1; return 0; }
  function btnHTML(kind, primary) {
    var cls = 'bx-btn ' + (primary ? 'sc-main' : 'is-ghost sc-second'), p = priceNow(), pr = C.progress(ST.lessons, DONE);
    if (!kind) return '';
    if (kind === 'signin') return '<a class="' + cls + '" data-sc="signin" href="../?door=studio"' + (HUB ? ' target="_top"' : '') + '>' + esc(t('bSign')) + '</a>';
    var label = kind === 'add' ? t('bAdd') : kind === 'start' ? t('bStart') : kind === 'continue' ? t('bCont', {n: numOf(pr.next && pr.next.id)}) : kind === 'again' ? t('bAgain') : kind === 'free' ? t('bFree') :
      kind === 'buy' ? (BUSY ? t('opening') : p ? t('bBuy', {p: p}) : t('bBuy0')) : kind === 'wished' ? t('bWished') : t('bWish');
    return '<button type="button" class="' + cls + '" data-sc="' + kind + '"' + (kind === 'buy' && BUSY ? ' disabled' : '') + (kind === 'wished' ? ' aria-pressed="true"' : kind === 'wish' ? ' aria-pressed="false"' : '') + '>' + esc(label) + '</button>';
  }
  /* 29 Dec 2026, the School as a bento box (../bento.css; Emmanuel: "The schoolroom looks absolutely garbage, and a lot of the image is
     not even working ... the voice notes have been made. That's the most important thing ... But the rest you can redesign, please").
     From top to bottom: who teaches and how far you are; ONE big tile that plays the next voice note's lesson; the chapters, each a row
     of tiles in its own colour with only a number and a title; the owner's three tools. Gone: the empty phone picture, the cut-off
     portrait, the "proof card", the chips, the stages (they said the chapters a second time) and the labels nobody could read. */
  var HUES = ['teal', 'pink', 'amber', 'violet', 'blue', 'green'];
  function hue(i) { return ' bx-k-' + HUES[i % HUES.length]; }
  function modAt(id) { var m = C.modules(ST.lessons), i; for (i = 0; i < m.length; i++) if (m[i].lessons.some(function (x) { return x.id === id; })) return {i: i, name: modName(m[i].name)}; return {i: 0, name: ''}; }
  /* "Module 1 · Start clean" reads "Start clean"; the four chapters the School opened with also speak German and Spanish */
  function modName(n) { var s = C.chapter(n); for (var i = 1; i <= 4; i++) if (T['s' + i][0].toLowerCase() === s.toLowerCase()) return t('s' + i); return s; }
  function headHTML(has, pr) {
    return '<header class="bx-t bx-top sc-head"><img class="sc-face" src="school-teacher.webp" alt="" width="84" height="84"><div class="sc-head-tx"><h2 class="sc-h">' + esc(t('h')) + '</h2><p class="sc-who">' + esc(t('who', {n: t('whoN')})) + '</p><p class="sc-pf">' + esc(t('proof1')) + '</p></div>' +
      '<p class="sc-p">' + esc(t('p')) + '</p>' + (has && pr.total ? '<div class="sc-pro"><div class="sc-bar" role="progressbar" aria-valuemin="0" aria-valuemax="' + pr.total + '" aria-valuenow="' + pr.done + '" aria-label="' + esc(t('prog', {d: pr.done, t: pr.total})) + '"><i style="width:' + Math.round(pr.done / pr.total * 100) + '%"></i></div><b aria-hidden="true">' + pr.done + '/' + pr.total + '</b></div>' : '') + '</header>';
  }
  /* the one big tile: the lesson that is next (the whole tile is the button) */
  function bigHTML(kind, x) {
    var m = modAt(x.id), n = numOf(x.id), s = C.clock(x.secs);
    var top = kind === 'continue' ? t('bCont', {n: n}) : kind === 'again' ? t('bAgain') : kind === 'free' ? t('bFree') : t('bStart');
    return '<button type="button" class="bx-t bx-high sc-big' + hue(m.i) + '" data-sc="' + kind + '"><span class="bx-i" aria-hidden="true">' + ic('play') + '</span><span class="sc-big-tx"><small>' + esc(top) + '</small><b>' + esc(x.title) + '</b>' +
      '<small class="sc-big-v">' + esc(t(C.video(x.video).kind === 'audio' ? 'voice' : 'lessonN', {n: n})) + (s ? ' · ' + s : '') + '</small></span></button>';
  }
  function lessonTile(x, span, cls) {
    var done = !!DONE[x.id], st = done ? 'done' : x.open ? 'open' : 'lock', say = t('lessonN', {n: x.n}) + ': ' + x.title + (st === 'lock' ? ', ' + t('locked') : done ? ', ' + t('doneA') : '');
    return '<button type="button" class="bx-t bx-low sc-l is-' + st + ' bx-' + span + cls + '" data-sc="lesson" data-id="' + esc(x.id) + '" aria-label="' + esc(say) + '"><span class="sc-l-h" aria-hidden="true"><i class="bx-i' + (done ? ' is-on' : '') + '">' + (done ? ic('check') : x.n) + '</i>' +
      (st === 'lock' ? ic('lock', 'sc-l-lock') : x.free && !ST.member ? '<em>' + esc(t('free')) + '</em>' : '') + '</span><b>' + esc(x.title) + '</b></button>';
  }
  function listHTML(last) {
    if (!ST.loaded) return '<p class="sc-empty" role="status">' + esc(t(ST.fail ? 'loadFail' : 'loading')) + '</p>' + (ST.fail ? '<button type="button" class="bx-btn is-ghost bx-end" data-sc="reload">' + esc(t('again')) + '</button>' : '');
    if (!ST.lessons.length) return '<p class="sc-empty">' + esc(t(ST.owner ? 'emptyO' : 'empty')) + '</p>';
    var ms = C.modules(ST.lessons);
    return ms.map(function (mo, k) {
      var sp = C.spans(mo.lessons.length), d = mo.lessons.filter(function (x) { return DONE[x.id]; }).length, n = sp.length, end = last && k === ms.length - 1, nm = modName(mo.name), sum = 0, row = [];
      sp.forEach(function (w, i) { row[i] = sum % 6; sum += w; }); var from = row.lastIndexOf(0);   /* the first tile of the chapter's last row */
      return '<section class="sc-m' + hue(k) + '"' + (nm ? ' aria-label="' + esc(nm) + '"' : '') + '><div class="bx-h"><h3>' + esc(nm) + '</h3><span aria-hidden="true">' + d + '/' + n + '</span></div><div class="bx-g">' +
        mo.lessons.map(function (x, i) { return lessonTile(x, sp[i], end ? (i === from ? ' bx-el' : '') + (i === n - 1 ? ' bx-er' : '') : ''); }).join('') + '</div></section>';
    }).join('');
  }
  function ownerHTML() {
    if (!ST.owner) return '';
    var p = priceNow();
    function r(k, icon, a, b, cls) { return '<button type="button" class="bx-t bx-low bx-2 sc-o' + cls + '" data-sc="' + k + '" aria-label="' + esc(a + ': ' + b) + '"><span class="bx-i" aria-hidden="true">' + ic(icon) + '</span><b>' + esc(a) + '</b></button>'; }
    return '<section class="sc-m bx-k-grey" aria-label="' + esc(t('owner')) + '"><div class="bx-h"><h3>' + esc(t('owner')) + '</h3></div><div class="bx-g">' + r('oLess', 'list', t('oLess'), t('oLessS', {n: ST.lessons.length}), ' bx-el') +
      r('oPrice', 'tag', t('oPrice'), (p ? p + ' · ' : '') + t(ST.open ? 'oOpen' : 'oClosed'), '') + r('oGive', 'gift', t('oGive'), t('oGiveS'), ' bx-er') + '</div></section>';
  }
  function frontHTML() {
    var b = C.button({lessons: ST.lessons, done: DONE, member: ST.member, owner: ST.owner, signed: ST.signed, selling: ST.selling, wished: WISH}), pr = C.progress(ST.lessons, DONE), has = ST.member || ST.owner;
    var get = b.second || b.main, note = '', lp = C.price(ST.later, ST.currency, L), plays = ['start', 'continue', 'again', 'free'].indexOf(b.main) >= 0;
    if (!has && ST.loaded) note = get === 'buy' ? t('buyNote') + (lp ? ' ' + t('later', {p: lp}) : '') : get === 'signin' ? t('signNote') : get === 'wished' ? t('wishedNote') : get === 'wish' ? t('wishNote') : '';
    var cta = (HOT && !has && ST.selling ? '<p class="sc-hot" role="status">' + esc(t('openNow')) + '</p>' : '') + (ST.loaded ? (plays ? '' : btnHTML(b.main, true)) + btnHTML(b.second, false) : '') + (note ? '<p class="ld-note sc-note">' + esc(note) + '</p>' : '') +
      (MSG ? '<p class="ld-note sc-msg" role="status">' + esc(MSG) + '</p>' : '') + (has || !ST.loaded ? '' : '<p class="ld-note sc-honest">' + esc(t('honest')) + '</p>') +
      (ST.old && W.StudioMember && W.StudioMember.owner && W.StudioMember.owner() ? '<p class="ld-note">' + esc(t('notReady')) + '</p>' : '');
    return '<div class="bx sc-pg">' + headHTML(has, pr) + (ST.loaded && plays && ST.lessons.length ? bigHTML(b.main, b.main === 'continue' ? pr.next : ST.lessons[0]) : '') + (cta ? '<div class="bx-t bx-low sc-cta">' + cta + '</div>' : '') +
      listHTML(!ST.owner) + ownerHTML() + '</div>';
  }
  /* 20 Dec 2026 (Emmanuel: "Creator School is so random. Why didn't you just put it in the menu bar next to Swipe File, Studio, and
     Download?"): in the app's third tab (studio/?hub=1) the School is the fourth tab of the Studio's top bar. Its front page draws into
     the tab's own element (studio/home.js hubPaint mounts it), not a page, so there is no Back on it: the tabs are the way around. The
     lesson and the owner's pages still open as pages on top, one Back step each. On the Studio's own page (no tab bar) it stays a page. */
  var TABEL = null;
  function tabHTML() { return frontHTML(); }
  function mount(host) {
    if (!host) return;
    TABEL = host; host.classList.add('sc-page', 'sc-tab');
    var h = tabHTML(); if (host.__k !== h) { host.__k = h; host.innerHTML = h; }
    if (!ST.loaded || !mount.__at || Date.now() - mount.__at > 60000) { mount.__at = Date.now(); load(); }
  }
  function repaint() {
    if (TABEL && TABEL.isConnected) { var th = tabHTML(); if (TABEL.__k !== th) { TABEL.__k = th; TABEL.innerHTML = th; } }
    var el = P.get('school');
    if (el) { var b = el.querySelector('.st-pg-b'), h = frontHTML(); if (b && b.__k !== h) { var y = el.scrollTop; b.__k = h; b.innerHTML = h; el.scrollTop = y; } }
    if (P.get('scman')) manPaint();
  }
  function open() {
    MSG = '';
    if (HUB) {   /* the tab, not a page; before the Studio screen is up (back from the checkout) the remembered tab opens it */
      try { W.sessionStorage.setItem('lowi.studio.hubtab', 'school'); } catch (e) { }
      if (W.StudioHome && W.StudioHome.showTab) W.StudioHome.showTab('school');
      return;
    }
    page('school', {title: t('name'), cls: 'sc-page', render: function (body) { var h = frontHTML(); body.__k = h; body.innerHTML = h; }});
    load();
  }
  function say(m) { MSG = m || ''; repaint(); }

  /* ---------- buying: one Stripe Checkout payment; the keys come from the server, never from this page ---------- */
  function buy() {
    if (BUSY) return; BUSY = true; MSG = ''; repaint();
    call({action: 'checkout'}).then(function (j) { if (!j || !/^https:\/\//.test(j.url || '')) throw new Error('http'); try { (HUB && W.top ? W.top : W).location.href = j.url; } catch (e) { W.location.href = j.url; } })
      .catch(function (e) { BUSY = false; var m = String(e && e.message); if (m === 'have' || m === 'closed' || m === 'sign_in') { MSG = ''; return load(); } say(t('fail')); });
  }
  /* back from Stripe (studio/?school_cs=...): the server reads the session from Stripe and gives the keys if it is paid */
  function comeBack() {
    var m = /[?&]school_cs=(cs_[A-Za-z0-9_]+)/.exec(W.location.search), hash = W.location.hash === '#school';
    if (!m && !hash) return;
    try { history.replaceState(null, '', W.location.pathname + W.location.search.replace(/([?&])school_cs=[^&]*&?/, '$1').replace(/[?&]$/, '')); } catch (e) { }
    open();
    [0, 400, 1500, 4000].forEach(function (ms) { setTimeout(backFix, ms); });   /* the camera mounts after this file */
    if (m) call({action: 'confirm', cs: m[1]}).then(function (j) { MSG = t(j && j.member ? 'paidOk' : 'paidWait'); return load(); }, function () { say(t('paidWait')); });
  }

  /* ---------- one lesson ---------- */
  function para(s) { return String(s || '').split(/\n{2,}/).map(function (p) { return p.trim() ? '<p>' + esc(p.trim()).replace(/\n/g, '<br>') + '</p>' : ''; }).join(''); }
  function nextOf(id) { var i = numOf(id); return i && ST.lessons[i] ? ST.lessons[i] : null; }
  function lessonHTML(x) {
    var v = C.video(x.video), done = !!DONE[x.id], nx = nextOf(x.id), ticks = STEPS[x.id] || [], m = modAt(x.id), k = hue(m.i);
    var h = '<div class="bx sc-pg sc-lesson' + k + '" data-id="' + esc(x.id) + '"><header class="bx-t bx-top sc-lh' + k + '">' + (m.name ? '<small>' + esc(m.name) + '</small>' : '') + '<h2 class="sc-lt">' + esc(x.title) + '</h2>' + (done ? '<p class="sc-lm">' + esc(t('isDone')) + '</p>' : '') + '</header>';
    if (v.kind === 'audio') h += '<div class="bx-t bx-high sc-audio' + k + '"><button type="button" class="bx-i sc-ap" data-sc="listen" aria-label="' + esc(t('playA')) + '">' + ic('play') + '</button><div class="sc-audio-tx"><b>' + esc(t('voice')) + '</b>' +
      '<input class="sc-seek" type="range" min="0" max="1000" value="0" step="1" aria-label="' + esc(t('seek')) + '"><span class="sc-time"><i class="sc-now">0:00</i><i class="sc-len">' + esc(C.clock(x.secs)) + '</i></span></div><p class="sc-aerr" role="status"></p></div>';
    else if (v.kind === 'link') h += '<a class="bx-t bx-high sc-vlink' + k + '" href="' + esc(v.src) + '" target="_blank" rel="noopener noreferrer"><span class="bx-i" aria-hidden="true">' + ic('play') + '</span><b>' + esc(t('openV')) + '</b></a>';
    else if (v.kind) h += '<div class="sc-video"><button type="button" class="sc-play' + k + '" data-sc="play" aria-label="' + esc(t('play')) + '"><span class="bx-i">' + ic('play') + '</span><b>' + esc(t('play')) + '</b></button></div>';
    h += '<div class="bx-t bx-low sc-body' + k + '">' + para(x.body) + '</div>';
    if (x.steps && x.steps.length) h += '<section class="sc-m' + k + '"><div class="bx-h"><h3>' + esc(t('doNow')) + '</h3></div><div class="bx-g sc-steps">' + x.steps.map(function (s, i) { var on = ticks.indexOf(i) >= 0;
      return '<button type="button" class="bx-t bx-low sc-step' + (on ? ' is-on' : '') + '" role="checkbox" aria-checked="' + on + '" data-sc="step" data-i="' + i + '"><span class="sc-box" aria-hidden="true">' + ic('check') + '</span><span>' + esc(s) + '</span></button>'; }).join('') +
      '</div></section>';
    h += '<button type="button" class="bx-t bx-low sc-studio' + k + '" data-sc="studio"><span class="bx-i" aria-hidden="true">' + ic('film') + '</span><b>' + esc(t('studio')) + '</b>' + chev() + '</button>' +
      (done ? (nx && nx.open ? '<button type="button" class="bx-btn bx-end" data-sc="next">' + esc(t('bNext')) + '</button>' : '') : '<button type="button" class="bx-btn bx-end" data-sc="done">' + esc(t(nx && nx.open ? 'bDone' : 'bDone1')) + '</button>') + '</div>';
    return h;
  }
  function openLesson(id) {
    var x = lessonById(id); if (!x) return;
    if (!x.open) { say(t('lockMsg')); var el = P.get('school'), b = el && el.querySelector('.sc-cta'); if (b) { try { b.scrollIntoView({block: 'center'}); } catch (e) { } var f = b.querySelector('.sc-main'); if (f) try { f.focus({preventScroll: true}); } catch (e) { } } return; }
    MSG = ''; hush(); var vo = C.video(x.video); if (vo && vo.src) note(vo.src);
    page('sclesson', {title: t('lessonN', {n: numOf(id)}), cls: 'sc-page', html: lessonHTML(x), onClose: hush,
      end: ST.owner ? '<button type="button" class="sc-hbtn" data-sc="edit" data-id="' + esc(id) + '" aria-label="' + esc(t('edit')) + '">' + ic('pen') + '</button>' : ''});
  }
  /* the voice note (29 Dec 2026): one <audio> without a face, played by the lesson's own big button. It starts only on a tap, stops when
     the lesson closes or another one opens. The ten recorded notes are files of the app (school-audio/lesson-N.mp3): the address in the
     database names them on the main domain, the page takes the copy next to it, so they play on every address of the app. */
  var AU = null;
  function hush() { if (AU) { try { AU.pause(); AU.removeAttribute('src'); AU.load(); } catch (e) { } AU = null; } }
  /* 30 Dec 2026: our address answers a sound file whole, never the piece that is asked for (no 206), and an iPhone does not play, and
     nobody can wind, a sound that comes like that. So the note is fetched whole when its lesson opens (quietly: it sounds only on a tap)
     and played from the phone's memory. A tap before it is here starts a breath of silence on the same player: that keeps the tap's
     permission to sound until the note is there. */
  var NOTES = {}, HUSH = '';
  function silence() { if (!HUSH) { var n = 400, b = new Uint8Array(44 + n), v = new DataView(b.buffer), w = function (o, x) { for (var i = 0; i < x.length; i++) b[o + i] = x.charCodeAt(i); };
    w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, n, true); b.fill(128, 44);
    HUSH = URL.createObjectURL(new Blob([b], {type: 'audio/wav'})); } return HUSH; }
  function note(u) {
    var src = voiceSrc(u), k = NOTES[src]; if (src === u || k) return k || null;
    k = NOTES[src] = {url: '', p: null};
    k.p = W.fetch(src).then(function (q) { if (!q.ok) throw new Error('http ' + q.status); return q.blob(); }).then(function (b) { return k.url = URL.createObjectURL(b.type && /^audio/.test(b.type) ? b : new Blob([b], {type: 'audio/mpeg'})); });
    k.p.catch(function () { delete NOTES[src]; });
    return k;
  }
  function voiceSrc(u) { var m = /\/studio\/(school-audio\/lesson-\d+\.mp3)$/.exec(String(u || '')); return m ? m[1] : u; }
  function listen(btn) {
    var box = btn.closest('.sc-audio'), pg = btn.closest('.sc-lesson'), x = pg && lessonById(pg.getAttribute('data-id')); if (!box || !x) return;
    if (AU && AU.__box === box) { if (AU.paused) AU.__tap(); else AU.pause(); return; }
    hush(); AU = new W.Audio(); AU.__box = box; AU.preload = 'auto'; var url = C.video(x.video).src, k = note(url), here = !k || !!k.url;
    var a = AU, r = box.querySelector('.sc-seek'), now = box.querySelector('.sc-now'), len = box.querySelector('.sc-len'), err = box.querySelector('.sc-aerr'), held = false;
    function face() { if (!here) return; var on = !a.paused && !a.ended; btn.innerHTML = ic(on ? 'pause' : 'play'); btn.setAttribute('aria-label', t(on ? 'pause' : 'playA')); }
    function tick() { if (!here || AU !== a) return; var d = a.duration || 0; if (!held && d) { r.value = Math.round(a.currentTime / d * 1000); r.style.setProperty('--at', r.value / 10 + '%'); } now.textContent = C.clock(a.currentTime) || '0:00'; if (d && isFinite(d)) len.textContent = C.clock(d); }
    function fail() { if (AU !== a || !here) return; err.textContent = t('noPlay'); AU = null; btn.innerHTML = ic('play'); btn.setAttribute('aria-label', t('playA')); }
    function start() { err.textContent = ''; var p = a.play(); if (p && p.catch) p.catch(function (e) { if (e && e.name !== 'AbortError') fail(); }); }
    a.__tap = function () { if (here) start(); }; ['play', 'pause', 'ended'].forEach(function (n) { a.addEventListener(n, face); }); ['timeupdate', 'loadedmetadata', 'ended'].forEach(function (n) { a.addEventListener(n, tick); }); a.addEventListener('error', fail);
    r.oninput = function () { held = true; r.style.setProperty('--at', r.value / 10 + '%'); if (a.duration) now.textContent = C.clock(r.value / 1000 * a.duration) || '0:00'; };
    r.onchange = function () { held = false; if (a.duration) a.currentTime = r.value / 1000 * a.duration; };
    if (here) { a.src = k ? k.url : url; start(); }
    else { a.src = silence(); var q0 = a.play(); if (q0 && q0.catch) q0.catch(function () { }); btn.innerHTML = '<span class="st-spin" aria-hidden="true"></span>'; err.textContent = t('comes'); k.p.then(function (v) { if (AU !== a) return; here = true; a.src = v; start(); }, function () { here = true; fail(); }); }
  }
  function playVideo(btn) {
    var pg = btn.closest('.sc-lesson'), x = pg && lessonById(pg.getAttribute('data-id')), v = x && C.video(x.video), box = btn.parentNode; if (!v || !v.kind) return;
    if (v.kind === 'file') { var vd = D.createElement('video'); vd.controls = true; vd.playsInline = true; vd.setAttribute('playsinline', ''); vd.autoplay = true; vd.src = v.src; vd.setAttribute('aria-label', x.title); box.innerHTML = ''; box.appendChild(vd); return; }
    var f = D.createElement('iframe'); f.src = v.src; f.title = x.title; f.setAttribute('allow', 'autoplay; fullscreen; picture-in-picture; encrypted-media'); f.setAttribute('allowfullscreen', ''); f.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
    box.innerHTML = ''; box.appendChild(f);
  }
  function markDone(id) { if (!DONE[id]) { DONE[id] = Date.now(); lsSet(K_DONE, DONE); } }

  /* ---------- owner: lessons, one lesson's form, price and sale, give access ---------- */
  function manHTML() {
    var h = '<div class="bx sc-man"><button type="button" class="bx-btn bx-top" data-sc="add">' + esc(t(ST.lessons.length ? 'add' : 'bAdd')) + '</button><p class="ld-note sc-msg" id="scManMsg" role="status"></p>';
    if (!ST.lessons.length) return h + '<p class="sc-empty">' + esc(t('emptyO')) + '</p></div>';
    h += ST.lessons.map(function (x, i) { var lab = t('lessonN', {n: i + 1}) + ': ' + x.title;
      return '<div class="bx-t bx-low sc-mrow' + hue(modAt(x.id).i) + '"><span class="bx-i" aria-hidden="true">' + (i + 1) + '</span><span class="sc-mtx"><b>' + esc(x.title) + '</b><small>' + esc(modName(x.module || '')) + '</small></span>' +
        '<button type="button" class="sc-mini" data-sc="up" data-id="' + esc(x.id) + '" aria-label="' + esc(t('up') + ': ' + lab) + '"' + (i ? '' : ' disabled') + '>' + ic('up') + '</button>' +
        '<button type="button" class="sc-mini" data-sc="down" data-id="' + esc(x.id) + '" aria-label="' + esc(t('down') + ': ' + lab) + '"' + (i < ST.lessons.length - 1 ? '' : ' disabled') + '>' + ic('down') + '</button>' +
        '<button type="button" class="sc-mini" data-sc="edit" data-id="' + esc(x.id) + '" aria-label="' + esc(t('edit') + ': ' + lab) + '">' + ic('pen') + '</button></div>'; }).join('') + '<p class="ld-note">' + esc(t('firstFree')) + '</p></div>';
    return h;
  }
  function manPaint() { var el = P.get('scman'), b = el && el.querySelector('.st-pg-b'); if (!b) return; var m = b.querySelector('#scManMsg'), keep = m ? m.textContent : ''; b.innerHTML = manHTML(); if (keep) b.querySelector('#scManMsg').textContent = keep; }
  function manOpen() { page('scman', {title: t('oLess'), cls: 'sc-page', html: manHTML()}); }
  function manMsg(s) { var m = D.getElementById('scManMsg'); if (m) m.textContent = s || ''; }
  function reorder(id, by) {
    var before = ST.lessons.slice(), ids = C.move(before.map(function (x) { return x.id; }), id, by);
    ST.lessons = ids.map(lessonById); manMsg(''); manPaint();
    call({action: 'order', ids: ids}).then(function () { return load(); }, function (e) { ST.lessons = before; manPaint(); manMsg(t(isOld(e) ? 'notReady' : 'fail')); });
  }
  function field(id, label, val, o) { o = o || {};
    return '<label class="sc-f" for="' + id + '">' + esc(label) + '</label>' + (o.area ? '<textarea class="ld-field" id="' + id + '" rows="' + o.area + '" maxlength="' + (o.max || 4000) + '">' + esc(val) + '</textarea>'
      : '<input class="ld-field" id="' + id + '" type="' + (o.type || 'text') + '"' + (o.mode ? ' inputmode="' + o.mode + '"' : '') + (o.list ? ' list="' + o.list + '"' : '') + ' maxlength="' + (o.max || 200) + '" value="' + esc(val) + '" autocomplete="off">'); }
  function editOpen(id) {
    var x = id ? lessonById(id) : null, mods = [], last = ST.lessons.length ? ST.lessons[ST.lessons.length - 1].module : '';
    ST.lessons.forEach(function (l) { if (l.module && mods.indexOf(l.module) < 0) mods.push(l.module); });
    var h = '<form class="bx sc-form" novalidate data-id="' + esc(x ? x.id : '') + '">' + field('scfTitle', t('fTitle'), x ? x.title : '', {max: 120}) + field('scfMod', t('fModule'), x ? x.module : last, {max: 80, list: 'scfMods'}) +
      '<datalist id="scfMods">' + mods.map(function (m) { return '<option value="' + esc(m) + '">'; }).join('') + '</datalist>' +
      field('scfVideo', t('fVideo'), x ? x.video : '', {type: 'url', mode: 'url', max: 500}) + field('scfMin', t('fMin'), x && x.secs ? String(Math.round(x.secs / 6) / 10) : '', {mode: 'decimal', max: 6}) +
      field('scfBody', t('fBody'), x ? x.body : '', {area: 5, max: 4000}) + field('scfSteps', t('fSteps'), x ? (x.steps || []).join('\n') : '', {area: 4, max: 2600}) +
      '<p class="ld-note sc-msg" id="scfMsg" role="alert"></p><button type="submit" class="bx-btn" id="scfSave">' + esc(t('save')) + '</button>' +
      (x ? '<button type="button" class="ld-btn ld-btn--quiet ld-btn--block sc-del" data-sc="del">' + esc(t('del')) + '</button><div class="sc-ask" id="scfAsk" hidden><b>' + esc(t('delQ')) + '</b><span><button type="button" class="ld-btn ld-btn--danger" data-sc="delYes">' + esc(t('delYes')) + '</button><button type="button" class="ld-btn ld-btn--glass" data-sc="delNo">' + esc(t('keep')) + '</button></span></div>' : '') + '</form>';
    page('scedit', {title: t(x ? 'editT' : 'add'), cls: 'sc-page', html: h});
  }
  function g(id) { var e = D.getElementById(id); return e ? e.value : ''; }
  function editSave(form) {
    var r = C.lesson({id: form.getAttribute('data-id'), title: g('scfTitle'), module: g('scfMod'), video: g('scfVideo'), minutes: g('scfMin'), body: g('scfBody'), steps: g('scfSteps')}), msg = D.getElementById('scfMsg'), b = D.getElementById('scfSave');
    if (!r.ok) { msg.textContent = t(r.why === 'video' ? 'errVideo' : 'errTitle'); try { D.getElementById(r.why === 'video' ? 'scfVideo' : 'scfTitle').focus(); } catch (e) { } return; }
    b.disabled = true; b.textContent = t('saving'); msg.textContent = '';
    call({action: 'save', lesson: r.lesson}).then(function () { return load(); }).then(function () { P.close('scedit'); var id = r.lesson.id; if (id && P.get('sclesson')) { var el = P.get('sclesson'), x = lessonById(id), bd = el.querySelector('.st-pg-b'); if (x && bd && bd.querySelector('.sc-lesson[data-id="' + id + '"]')) bd.innerHTML = lessonHTML(x); } },
      function (e) { b.disabled = false; b.textContent = t('save'); msg.textContent = t(isOld(e) ? 'notReady' : 'fail'); });
  }
  function editDel(form) {
    var id = form.getAttribute('data-id'), msg = D.getElementById('scfMsg'); if (!id) return;
    call({action: 'del', id: id}).then(function () { return load(); }).then(function () { P.close('scedit'); if (P.get('sclesson')) P.close('sclesson'); }, function (e) { msg.textContent = t(isOld(e) ? 'notReady' : 'fail'); });
  }
  function priceOpen() {
    var h = '<form class="bx sc-form" novalidate id="scpForm">' + field('scpPrice', t('pPrice'), ST.cents ? String(ST.cents / 100) : '', {mode: 'decimal', max: 9}) +
      '<label class="sc-f" for="scpCur">' + esc(t('pCur')) + '</label><select class="ld-field" id="scpCur">' + C.CUR.map(function (c) { return '<option value="' + c + '"' + (c === (ST.currency || 'eur') ? ' selected' : '') + '>' + c.toUpperCase() + '</option>'; }).join('') + '</select>' +
      field('scpLater', t('pLater'), ST.later ? String(ST.later / 100) : '', {mode: 'decimal', max: 9}) +
      '<div class="sc-sw"><span><b id="scpSwH">' + esc(t('pSell')) + '</b><small id="scpSwS"></small></span><button type="button" class="ml-sw" id="scpSw" role="switch" aria-checked="' + (ST.open ? 'true' : 'false') + '" aria-labelledby="scpSwH" aria-describedby="scpSwS" data-sc="sellSw"><i></i></button></div>' +
      '<p class="ld-note sc-msg" id="scpMsg" role="status"></p><button type="submit" class="bx-btn" id="scpSave">' + esc(t('pSave')) + '</button><p class="ld-note">' + esc(t('pNote')) + '</p></form>';
    page('scprice', {title: t('oPrice'), cls: 'sc-page', html: h, render: swPaint});
  }
  function swPaint() { var sw = D.getElementById('scpSw'), s = D.getElementById('scpSwS'); if (!sw || !s) return; var on = sw.getAttribute('aria-checked') === 'true'; s.textContent = t(on ? 'pSellOn' : 'pSellOff') + (on && ST.live && !ST.stripe ? ' ' + t('noStripe') : ''); }
  function num(v) { return Math.round((Number(String(v).replace(',', '.')) || 0) * 100); }
  function priceSave() {
    var cents = num(g('scpPrice')), msg = D.getElementById('scpMsg'), b = D.getElementById('scpSave'); if (!(cents >= 100)) { msg.textContent = t('errPrice'); try { D.getElementById('scpPrice').focus(); } catch (e) { } return; }
    b.disabled = true; msg.textContent = '';
    call({action: 'settings', cents: cents, currency: g('scpCur'), later: num(g('scpLater')), selling: D.getElementById('scpSw').getAttribute('aria-checked') === 'true'})
      .then(function () { msg.textContent = t('pSaved'); return load(); }, function (e) { msg.textContent = t(isOld(e) ? 'notReady' : e && e.message === 'bad_price' ? 'errPrice' : 'fail'); }).then(function () { b.disabled = false; swPaint(); });
  }
  var US = [];
  function giveList() {
    var box = D.getElementById('scgList'); if (!box) return; var q = String(g('scgFind')).toLowerCase();
    box.innerHTML = US.filter(function (u) { return !q || (u.name + ' ' + u.email).toLowerCase().indexOf(q) >= 0; }).slice(0, 200).map(function (u) {
      return '<div class="ml-u">' + (u.avatar && /^https:\/\//.test(u.avatar) ? '<img class="ml-av" src="' + esc(u.avatar) + '" alt="" loading="lazy">' : '<i class="ml-av">' + esc(String(u.name || u.email || '?').charAt(0).toUpperCase()) + '</i>') +
        '<span><b>' + esc(u.name || u.email || t('noName')) + '</b><small>' + esc(u.name ? u.email : '') + '</small></span>' +
        (u.how === 'paid' ? '<i class="ld-chip is-on sc-paid">' + esc(t('gPaid')) + '</i>' : '<button type="button" class="ld-chip' + (u.how ? ' is-on' : '') + '" data-sc="give" data-u="' + esc(u.id) + '" aria-label="' + esc(u.how ? t('gHasL', {n: u.name || u.email}) : t('gGive') + ': ' + (u.name || u.email)) + '">' + esc(u.how ? t('gHas') : t('gGive')) + '</button>') + '</div>'; }).join('');
  }
  function giveOpen() {
    US = [];
    page('scgive', {title: t('oGive'), cls: 'sc-page', html: '<input class="ld-field ml-find" id="scgFind" type="search" placeholder="' + esc(t('find')) + '" aria-label="' + esc(t('find')) + '"><p class="ld-note sc-msg" id="scgMsg" role="status">' + esc(t('gLoad')) + '</p><div class="ml-list" id="scgList"></div>'});
    Promise.all([post(MFN, {action: 'users'}), call({action: 'people'})]).then(function (r) {
      var how = {}; (r[1].people || []).forEach(function (p) { how[p.id] = p.how; });
      US = (r[0].users || []).map(function (u) { return {id: u.id, name: u.name || '', email: u.email || '', avatar: u.avatar || '', how: how[u.id] || ''}; })
        .sort(function (a, b) { return (b.how ? 1 : 0) - (a.how ? 1 : 0) || String(a.name || a.email).localeCompare(String(b.name || b.email)); });
      var m = D.getElementById('scgMsg'); if (m) m.textContent = ''; giveList();
    }, function (e) { var m = D.getElementById('scgMsg'); if (m) m.textContent = t(isOld(e) ? 'notReady' : 'fail'); });
  }
  function give(btn) {
    var u = US.filter(function (x) { return x.id === btn.getAttribute('data-u'); })[0]; if (!u) return; btn.disabled = true;
    call({action: 'give', uid: u.id, on: !u.how}).then(function () { u.how = u.how ? '' : 'gift'; giveList(); }, function () { btn.disabled = false; var m = D.getElementById('scgMsg'); if (m) m.textContent = t('fail'); });
  }

  /* ---------- one listener for every School page ---------- */
  D.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-sc]'); if (!b || !b.closest('.sc-page')) return;
    var k = b.getAttribute('data-sc'), id = b.getAttribute('data-id') || '', pr, x;
    if (k === 'signin') { if (!HUB) try { localStorage.setItem('lowi.door.return', JSON.stringify({u: W.location.href.split('#')[0] + '#school', at: Date.now()})); } catch (er) { } return; }
    e.preventDefault();
    if (k === 'back') { P.back(); return; }
    if (k === 'reload') { ST.fail = false; repaint(); return load(); }
    if (k === 'lesson') return openLesson(id);
    if (k === 'free' || k === 'start' || k === 'again') return ST.lessons[0] && openLesson(ST.lessons[0].id);
    if (k === 'continue') { pr = C.progress(ST.lessons, DONE); return pr.next && openLesson(pr.next.id); }
    if (k === 'buy') return buy();
    if (k === 'wish' || k === 'wished') { WISH = k === 'wish'; if (WISH) lsSet(K_WISH, Date.now()); else try { localStorage.removeItem(K_WISH); } catch (er) { } MSG = ''; repaint(); var nb = D.querySelector('.sc-page [data-sc="' + (WISH ? 'wished' : 'wish') + '"]'); if (nb) try { nb.focus({preventScroll: true}); } catch (er) { } return; }
    if (k === 'studio') { var pg2 = b.closest('.sc-lesson'), n2 = pg2 ? numOf(pg2.getAttribute('data-id')) : 0, tab = [1, 5, 9].indexOf(n2) >= 0 ? 'swipe' : 'me';
      if (HUB && W.StudioHome && W.StudioHome.showTab) { P.close('sclesson'); W.StudioHome.showTab(tab); } else { try { W.sessionStorage.setItem('lowi.studio.hubtab', tab); } catch (er) { } W.location.href = './?hub=1'; } return; }
    if (k === 'play') return playVideo(b);
    if (k === 'listen') return listen(b);
    if (k === 'step') { var pg = b.closest('.sc-lesson'), lid = pg.getAttribute('data-id'), i = +b.getAttribute('data-i'), a = (STEPS[lid] || []).slice(), at = a.indexOf(i); if (at >= 0) a.splice(at, 1); else a.push(i); STEPS[lid] = a; lsSet(K_STEPS, STEPS);
      b.classList.toggle('is-on', at < 0); b.setAttribute('aria-checked', at < 0 ? 'true' : 'false'); return; }
    if (k === 'done' || k === 'next') { x = b.closest('.sc-lesson'); var cur = x.getAttribute('data-id'), nx = nextOf(cur); if (k === 'done') markDone(cur);
      if (nx && nx.open) { openLesson(nx.id); repaint(); } else { P.close('sclesson'); repaint(); } return; }
    if (k === 'add') return editOpen('');
    if (k === 'edit') return editOpen(id);
    if (k === 'up' || k === 'down') return reorder(id, k === 'up' ? -1 : 1);
    if (k === 'oLess') return manOpen();
    if (k === 'oPrice') return priceOpen();
    if (k === 'oGive') return giveOpen();
    if (k === 'sellSw') { b.setAttribute('aria-checked', b.getAttribute('aria-checked') === 'true' ? 'false' : 'true'); return swPaint(); }
    if (k === 'del') { var ask = D.getElementById('scfAsk'); if (ask) { ask.hidden = false; try { ask.querySelector('[data-sc="delNo"]').focus(); } catch (er) { } } return; }
    if (k === 'delNo') { D.getElementById('scfAsk').hidden = true; return; }
    if (k === 'delYes') return editDel(b.closest('form'));
    if (k === 'give') return give(b);
  });
  D.addEventListener('submit', function (e) { var f = e.target; if (!f || !f.closest || !f.closest('.sc-page')) return; e.preventDefault(); if (f.id === 'scpForm') priceSave(); else editSave(f); });
  D.addEventListener('input', function (e) { if (e.target && e.target.id === 'scgFind') giveList(); });

  W.StudioSchool = {open: open, load: load, mount: mount, title: function () { return t('name'); }, sub: function () { return t('sub'); }, icon: function () { return IC.cap; },
    state: function () { return {loaded: ST.loaded, member: ST.member, owner: ST.owner, selling: ST.selling, lessons: ST.lessons.length, done: C.progress(ST.lessons, DONE).done}; }};
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', comeBack); else comeBack();
})(window, document);
