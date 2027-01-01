/* member.js (3 Dec 2026, Emmanuel). First version locked the whole Studio at the door. Changed the same day ("Studio looks open ...
   when they tap a video, that's when Become a member appears"; shared links: "Sign in or register to view", not the payment page):
   - Everyone browses the Swipe file (playlists, thumbnails, views, creators). The data behind it is the preview from the server
     (studio_preview(), supabase/proposals/studio_open_preview_20261203.sql); the full strategy only reaches members and the owner.
   - Tapping a video as a non-member shows the start of it and this gate: Become a member (Stripe, price set by the owner).
   - Someone who came through a link the owner shared (?s=1 or a video link) gets "Sign in or register to view"; signed in, they read
     that access is being set up (the owner lets them in free under Members), with Become a member as the second option.
   Owner only: "Members" button with the monthly price (saved in Stripe, new checkouts use it at once) and free access per person.
   8 Dec 2026 (Emmanuel: "Do I even have the power to just unlock it? Give me the power ... I want to be able to click on the button
   that locks it in the payment, or turn it off, and then it's open for everyone else"; and: "the minimum payment subscription ...
   in the text where I have to write the price ... like faded ... so I can see what's the minimum"):
   - Members > Payment lock: the owner's own switch. On = members only (as before). Off = everyone with a real account uses the
     Studio free (the server reads the switch in every membership check; guest sessions stay outside). Turning it off asks once.
   - The price field carries the lowest sensible price, faded, inside it ("min. 9") and one line that says where it comes from.
   changed 10 Dec 2026 (owner message 13: one Studio screen, no pop-ups): the member gate is a full page (#mlock: hero, one primary
   button, a note; the round Back closes it, no centred card and no "Not now"), and Members is a row on the main screen
   (studio/home.js calls StudioMember.admin), not a pill.
   changed 20 Dec 2026 (Emmanuel: "creator studio can be viewed but only used by members who pay (let me set the price)"):
   - sheet() hands over to the Studio's one paywall sheet (studio/paywall.js) when it is there; the page below stays as its fallback.
   - The server's members_only answer opens the sheet only right after a tap: a background request (a check whether the server knows a
     feature) no longer puts the lock over the Studio the moment a non-member opens it.
   - Members > price: one field and the currency (EUR, USD, GBP, CHF), saved on the server (public.studio_settings, written by the
     member function after Stripe made the price; supabase/tx/studio_price_20261220.sql). The paywall shows that price.
   - The checkout leaves the app's frame (Stripe does not open inside a frame) and the paywall keeps the wish, so the person continues
     where they were.
   changed 30 Dec 2026 (the owner: "the only payment that I set up is monthly subscription for the Creator Studio and everything in the
   Creator Studio interface ... when I click on my profile ... I should be able to set a monthly subscription ... make it easy for me"):
   - The page is "Monthly price", the first tile under "Only you": the price on top, then one switch "People have to pay". Saving a
     price while the Studio is free asks at once whether people should pay it from now on.
   - The School belongs to the same subscription (studio/school.js, functions/school); its own one-time price page is gone. */
(function () {
  'use strict';
  /* ---- what a member can cost, and the lowest monthly price that still covers it ---- */
  var COST = {
    DAY: 60,            /* AI requests a day one paying member adds to the app's daily stop (ai_take, supabase/tx/studio_lock_20261208.sql) */
    CALL_EUR: 0.0035,   /* one text request on Google's paid plan, rounded up: Gemini 3.5 Flash-Lite, $0.30 per million tokens in and $2.50
                           out (ai.google.dev/gemini-api/docs/pricing, read 8 Dec 2026), about 3,000 tokens in and 900 out */
    STRIPE_PCT: 0.029, STRIPE_FIX: 0.30,   /* the highest usual card fee */
    VAT: 0.19           /* German VAT, in case the price includes it */
  };
  /* { ai: euros of AI a month for a member who uses their whole share every day, min: the lowest whole-euro price that pays for
       that after Stripe's fee and VAT, cents: the same in cents } */
  function floor(c) {
    c = c || COST; var ai = c.DAY * 30 * c.CALL_EUR, min = Math.ceil((ai + c.STRIPE_FIX) / (1 / (1 + c.VAT) - c.STRIPE_PCT) - 1e-9);
    return {ai: Math.round(ai * 100) / 100, min: min, cents: min * 100};
  }
  if (typeof module === 'object' && module.exports) { module.exports = {COST: COST, floor: floor}; return; }
  var D = document, W = window, H = D.documentElement;
  var FN = 'https://vnfwmifmsfecascwaody.supabase.co/functions/v1/member', PUBKEY = 'sb_publishable_iVA3wCYxzfWu2q8SSgieWw_adXbx4Qd';
  var L = (function () { var l = ''; try { l = localStorage.getItem('lowispike.lang') || ''; } catch (e) {} l = String(l || navigator.language || 'en').slice(0, 2).toLowerCase(); return l === 'de' || l === 'es' ? l : 'en'; })();
  var TX = {
    title: ['Members only', 'Nur für Mitglieder', 'Solo para miembros'],
    full: ['Become a member to see the full strategy, the transcript and why it works.', 'Werde Mitglied und sieh die ganze Strategie, das Transkript und warum es wirkt.', 'Hazte miembro para ver la estrategia completa, la transcripción y por qué funciona.'],
    sTitle: ['Sign in or register to view', 'Melde dich an oder registriere dich', 'Inicia sesión o regístrate para verlo'],
    sBody: ['It’s free. You come straight back here after.', 'Das ist kostenlos. Danach bist du direkt wieder hier.', 'Es gratis. Después vuelves directo aquí.'],   /* 10 Dec 2026: door-return.js brings them back, nothing to open again */
    sGo: ['Sign in or register', 'Anmelden oder registrieren', 'Iniciar sesión o registrarse'],
    /* 10 Dec 2026: the owner has the payment lock off, so someone without an account only needs a free one */
    oBody: ['The Studio is open for everyone right now. A free account is all you need.', 'Das Studio ist gerade für alle offen. Ein kostenloses Konto genügt.', 'El Studio está abierto para todos ahora. Basta con una cuenta gratuita.'],
    pTitle: ['Your access is being set up', 'Dein Zugang wird eingerichtet', 'Estamos activando tu acceso'],
    pBody: ['You’re signed in. Eman is letting you in. Open this link again in a little while.', 'Du bist angemeldet. Eman schaltet dich frei. Öffne den Link gleich noch einmal.', 'Ya has iniciado sesión. Eman te está dando acceso. Abre el enlace de nuevo en un rato.'],
    orBuy: ['Or become a member · {p} per month', 'Oder Mitglied werden · {p} pro Monat', 'O hazte miembro · {p} al mes'],
    body: ['Become a member to unlock the Swipe file, AI fill-in and your Agent file.', 'Werde Mitglied und schalte die Swipe-Datei, das KI-Ausfüllen und deine Agent-Datei frei.', 'Hazte miembro para desbloquear el archivo de swipe, el relleno con IA y tu archivo de agente.'],
    per: ['{p} per month', '{p} pro Monat', '{p} al mes'],
    go: ['Become a member', 'Mitglied werden', 'Hazte miembro'],
    back: ['Back to the app', 'Zurück zur App', 'Volver a la app'],
    checking: ['Checking…', 'Wird geprüft…', 'Comprobando…'],
    signin: ['Sign in to the app first, then come back here.', 'Melde dich zuerst in der App an und komm dann hierher zurück.', 'Inicia sesión en la app primero y vuelve aquí.'],
    fail: ['That didn’t work. Please try again.', 'Das hat nicht geklappt. Bitte versuch es noch einmal.', 'No ha funcionado. Inténtalo de nuevo.'],
    opening: ['Opening checkout…', 'Kasse wird geöffnet…', 'Abriendo el pago…'],
    members: ['Monthly price', 'Monatspreis', 'Precio mensual'],
    mLocked: ['Members · locked', 'Mitglieder · gesperrt', 'Miembros · bloqueado'], mOpen: ['Members · open', 'Mitglieder · offen', 'Miembros · abierto'],
    lock: ['People have to pay', 'Die Leute müssen zahlen', 'Hay que pagar'],
    lockOn: ['On: the Creator Studio and its School are for people who pay. Looking around stays free.', 'An: Das Creator Studio und seine School sind für Leute, die zahlen. Umschauen bleibt gratis.', 'Activado: el Creator Studio y su School son para quien paga. Mirar sigue siendo gratis.'],
    lockOff: ['Off: everyone with an account uses it free, and their AI use is on you.', 'Aus: Alle mit Konto nutzen es gratis, und ihre KI-Nutzung zahlst du.', 'Desactivado: cualquiera con cuenta lo usa gratis y su uso de IA lo pagas tú.'],
    openQ: ['Make the Creator Studio free for everyone?', 'Das Creator Studio für alle gratis machen?', '¿Hacer gratis el Creator Studio para todos?'],
    openYes: ['Yes, free for everyone', 'Ja, gratis für alle', 'Sí, gratis para todos'], openNo: ['No, keep the price', 'Nein, Preis behalten', 'No, mantener el precio'],
    lockSaved: ['Done. From now on people pay {p} a month.', 'Fertig. Ab jetzt zahlen die Leute {p} im Monat.', 'Listo. Desde ahora se paga {p} al mes.'],
    /* the pages can be live before the server knows the switch: then the card says so and the switch rests */
    lockWait: ['Not ready yet: the server update is waiting for your OK.', 'Noch nicht bereit: Das Server-Update wartet auf dein OK.', 'Aún no está listo: la actualización del servidor espera tu OK.'],
    openSaved: ['Done. The Creator Studio is free for everyone with an account.', 'Fertig. Das Creator Studio ist gratis für alle mit Konto.', 'Listo. El Creator Studio es gratis para cualquiera con cuenta.'],
    minTag: ['min. {p}', 'mind. {p}', 'mín. {p}'],
    minWhy: ['From {p} a month you never lose money, even if someone uses the AI all day, every day (up to {a} a month).', 'Ab {p} im Monat machst du nie Verlust, auch wenn jemand die KI jeden Tag voll nutzt (bis {a} im Monat).', 'Desde {p} al mes nunca pierdes dinero, aunque alguien use la IA a tope cada día (hasta {a} al mes).'],
    low: ['Below {p} a heavy user costs you more than they pay.', 'Unter {p} kostet dich ein Vielnutzer mehr, als er zahlt.', 'Por debajo de {p}, un usuario intensivo te cuesta más de lo que paga.'],
    price: ['Monthly price in €', 'Monatspreis in €', 'Precio mensual en €'],
    save: ['Save price', 'Preis speichern', 'Guardar precio'],
    find: ['Search name or email', 'Name oder E-Mail suchen', 'Buscar nombre o correo'],
    letIn: ['Let in free', 'Gratis freischalten', 'Dar acceso gratis'],
    remove: ['Free access on · remove', 'Gratis frei · entfernen', 'Acceso gratis · quitar'],
    paid: ['Paid', 'Bezahlt', 'Pagado'],
    close: ['Close', 'Schließen', 'Cerrar'], pgBack: ['Back', 'Zurück', 'Atrás'],
    noName: ['No name yet', 'Noch kein Name', 'Sin nombre'],
    vTitle: ['Sign in or register to view more', 'Melde dich an oder registriere dich, um mehr zu sehen', 'Inicia sesión o regístrate para ver más'],
    vBody: ['Members see every video, the full strategy and the transcript.', 'Mitglieder sehen jedes Video, die ganze Strategie und das Transkript.', 'Los miembros ven cada vídeo, la estrategia completa y la transcripción.'],
    aTitle: ['Sign in or register to use the AI', 'Melde dich an oder registriere dich, um die KI zu nutzen', 'Inicia sesión o regístrate para usar la IA'],
    /* changed 10 Dec 2026 (review): it named "New texts" and "Generate", buttons the one-screen Studio no longer has */
    aBody: ['The big Write button, AI pictures and read-aloud are for members.', 'Der große Schreiben-Knopf, KI-Bilder und Vorlesen sind für Mitglieder.', 'El botón grande Escribir, las imágenes con IA y la lectura en voz alta son para miembros.'],
    notNow: ['Not now', 'Jetzt nicht', 'Ahora no'],
    /* 20 Dec 2026: the price with its currency, and a look at the paywall as people see it */
    priceC: ['Monthly price', 'Monatspreis', 'Precio mensual'], curL: ['Currency', 'Währung', 'Moneda'],
    pvBtn: ['See what people see', 'Ansehen, was die Leute sehen', 'Ver lo que ve la gente'],
    /* 30 Dec 2026 (the owner: "I should be able to set a monthly subscription, you know, that they then pay ... make it easy for me so I can set it"):
       the page asks for the price first; after saving it one tap makes people pay it */
    startQ: ['Should people pay it from now on?', 'Sollen die Leute das ab jetzt zahlen?', '¿Quieres que se pague desde ahora?'],
    startYes: ['Yes, start now', 'Ja, jetzt starten', 'Sí, empezar ya'], startNo: ['Not yet', 'Noch nicht', 'Todavía no'],
    needPrice: ['Type a price first.', 'Schreib zuerst einen Preis.', 'Escribe primero un precio.'],
    money: ['Stripe pays the money straight to you. Everything else in the app stays free.', 'Stripe zahlt das Geld direkt an dich. Alles andere in der App bleibt gratis.', 'Stripe te paga el dinero directamente. Todo lo demás en la app sigue gratis.'],
    freeH: ['Let someone in free', 'Jemanden gratis reinlassen', 'Dejar entrar gratis a alguien'],
    /* 30 Dec 2026: what someone who pays sees and does about it themselves (row "Your membership" under You) */
    mineT: ['Your membership', 'Deine Mitgliedschaft', 'Tu membresía'], mineS: ['See it or end it', 'Ansehen oder kündigen', 'Verla o cancelarla'],
    mineNext: ['Next payment: {p}', 'Nächste Zahlung: {p}', 'Próximo pago: {p}'], mineEnd: ['End membership', 'Mitgliedschaft kündigen', 'Cancelar membresía'],
    mineAsk: ['End it? You can use everything until {p}. After that you pay nothing.', 'Wirklich kündigen? Du kannst alles noch bis zum {p} nutzen. Danach zahlst du nichts mehr.', '¿Cancelarla? Puedes usarlo todo hasta el {p}. Después no pagas nada.'],
    mineYes: ['Yes, end it', 'Ja, kündigen', 'Sí, cancelar'], mineNo: ['Keep it', 'Behalten', 'Mantenerla'],
    mineGoneH: ['Ended', 'Gekündigt', 'Cancelada'], mineGone: ['You can use everything until {p}. Nothing more is charged.', 'Du kannst alles noch bis zum {p} nutzen. Es wird nichts mehr abgebucht.', 'Puedes usarlo todo hasta el {p}. No se cobra nada más.'],
    mineBack: ['Keep it after all', 'Doch behalten', 'Mantenerla después de todo'], mineNone: ['No membership is running. Nothing is charged.', 'Es läuft keine Mitgliedschaft. Es wird nichts abgebucht.', 'No hay ninguna membresía activa. No se cobra nada.'],
    mineFail: ['That did not work', 'Das hat nicht geklappt', 'No ha funcionado'], mineFailS: ['Your membership is as it was.', 'Deine Mitgliedschaft ist noch wie vorher.', 'Tu membresía sigue como antes.'], again: ['Try again', 'Noch mal versuchen', 'Reintentar'],
    /* 1 Jan 2027 (the owner: "I changed the price, but it didn't change the price on the main page"): each price had its own Save button and only
       the second one was pressed. One form now: price, crossed-out price, what people will see, one button */
    listC: ['Crossed-out price (if you like)', 'Durchgestrichener Preis (wenn du magst)', 'Precio tachado (si quieres)'],
    listLow: ['The crossed-out price has to be higher than {p}. Or leave it empty.', 'Der durchgestrichene Preis muss höher sein als {p}. Oder lass ihn leer.', 'El precio tachado tiene que ser mayor que {p}. O déjalo vacío.'],
    seeNow: ['People see this now', 'Das sehen die Leute jetzt', 'Esto ve la gente ahora'], seeNew: ['Not saved yet. This is what people will see', 'Noch nicht gespeichert. Das werden die Leute sehen', 'Aún sin guardar. Esto verá la gente'], month: ['a month', 'im Monat', 'al mes'],
    savedAll: ['Saved. People see it right away. Whoever already pays keeps their old price.', 'Gespeichert. Die Leute sehen es sofort. Wer schon zahlt, behält seinen alten Preis.', 'Guardado. La gente lo ve al momento. Quien ya paga mantiene su precio.'], tooMuch: ['The highest price is {p}.', 'Der höchste Preis ist {p}.', 'El precio máximo es {p}.'],
    already: ['You already have a membership. You find it under You, Your membership.', 'Du hast schon eine Mitgliedschaft. Du findest sie unter Du, Deine Mitgliedschaft.', 'Ya tienes una membresía. La encuentras en Tú, Tu membresía.'],
    pUnset: ['Not set yet', 'Noch nicht festgelegt', 'Aún sin fijar'], pFree: ['{p} · still free for everyone', '{p} · noch gratis für alle', '{p} · aún gratis para todos'],
    pOn: ['People pay {p} a month', 'Die Leute zahlen {p} im Monat', 'Se paga {p} al mes'], pNone: ['On, but no price yet', 'An, aber noch kein Preis', 'Activado, pero sin precio']
  };
  function t(k, p, a2) { var a = TX[k]; return String(a[L === 'de' ? 1 : L === 'es' ? 2 : 0]).replace('{p}', p || '').replace('{a}', a2 || ''); }
  var CURS = ['eur', 'usd', 'gbp', 'chf'], CUR = 'eur';
  function money(c, cur) { var n = (c || 0) / 100, k = CURS.indexOf(String(cur || '').toLowerCase()) >= 0 ? String(cur).toUpperCase() : 'EUR'; try { return n.toLocaleString(L === 'de' ? 'de-DE' : L === 'es' ? 'es-ES' : 'en-IE', {style: 'currency', currency: k, minimumFractionDigits: n % 1 ? 2 : 0}); } catch (e) { return k + ' ' + n; } }
  function eur(c) { var n = (c || 0) / 100; try { return n.toLocaleString(L === 'de' ? 'de-DE' : L === 'es' ? 'es-ES' : 'en-IE', {style: 'currency', currency: 'EUR', minimumFractionDigits: n % 1 ? 2 : 0}); } catch (e) { return '€' + n; } }
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]; }); };
  var CENTS = 0, LIST = 0, SBC = null, SIGNED = (function () { try { return !!localStorage.getItem('lowi.auth'); } catch (e) { return false; } })(), DONE = false, BUSY = false, MSG = '';
  var OPEN = false;   /* the owner's payment lock is off: everyone with a real account is in */
  var PAID = false;   /* has paid before: gets the row "Your membership" (30 Dec 2026) */
  var HAS = false;    /* the server knows the switch (its status answers "open"); before its update is live the card says "not ready yet" */

  /* 30 Dec 2026 (Emmanuel): under every price what it is for, and that the AI is the person's own (the words: studio/connect-core.js lmPrice) */
  function sepHTML() { var c = W.StudioConnectCore; return c ? '<p class="ld-note ml-sep">' + esc(c.t('lmPrice', L, {n: c.HELPER.name})) + '</p>' : ''; }
  /* the gate inside a video page (index.html open() calls this for non-members) */
  function gate(shared) {
    var price = CENTS ? money(CENTS, CUR) : '', h, body, btns;
    if (!SIGNED) { h = t('sTitle'); body = t(OPEN ? 'oBody' : 'sBody'); btns = '<a class="ml-go ld-btn ld-btn--primary ld-btn--block" href="../?door=studio">' + esc(t('sGo')) + '</a>'; }
    else if (shared) { h = t('pTitle'); body = t('pBody'); btns = '<button class="ml-go2 ld-btn ld-btn--glass ld-btn--block" data-mg="buy"' + (BUSY ? ' disabled' : '') + '>' + esc(BUSY ? t('opening') : price ? t('orBuy', price) : t('go')) + '</button>'; }
    else { h = t('title'); body = t('full'); btns = (price ? '<p class="ml-price">' + esc(t('per', price)) + '</p>' : '') + sepHTML() + '<button class="ml-go ld-btn ld-btn--primary ld-btn--block" data-mg="buy"' + (BUSY || !DONE ? ' disabled' : '') + '>' + esc(BUSY ? t('opening') : DONE ? t('go') : t('checking')) + '</button>'; }
    return '<div class="pv-gate" id="mgate" role="region" aria-labelledby="mgh"><div class="ml-ic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/></svg></div>' +
      '<h2 id="mgh">' + esc(h) + '</h2><p class="ml-body">' + esc(body) + '</p>' + btns + (MSG ? '<p class="ml-note">' + esc(MSG) + '</p>' : '') + '</div>';
  }
  /* 3 Dec 2026 evening (Emmanuel: a proper full sheet, not the small toast): one sheet on screen for "view more" and for the AI */
  var MEM = null, SK = 'view';
  function sheetHTML() {
    var price = CENTS ? money(CENTS, CUR) : '', ai = SK === 'ai', shared = !ai && W.StudioShared && W.StudioShared(), h, body, btns;
    if (!SIGNED) { h = t(ai ? 'aTitle' : 'vTitle'); body = t(OPEN ? 'oBody' : ai ? 'aBody' : 'vBody'); btns = '<a class="ml-go ld-btn ld-btn--primary ld-btn--block" href="../?door=studio">' + esc(t('sGo')) + '</a>'; }
    else if (shared) { h = t('pTitle'); body = t('pBody'); btns = '<button class="ml-go ld-btn ld-btn--primary ld-btn--block" data-mg="buy"' + (BUSY ? ' disabled' : '') + '>' + esc(BUSY ? t('opening') : price ? t('orBuy', price) : t('go')) + '</button>'; }
    else { h = t('title'); body = t(ai ? 'aBody' : 'full'); btns = '<button class="ml-go ld-btn ld-btn--primary ld-btn--block" data-mg="buy"' + (BUSY || !DONE ? ' disabled' : '') + '>' + esc(BUSY ? t('opening') : DONE ? t('go') : t('checking')) + '</button>'; }
    if (price && SIGNED && !shared) btns += '<p class="ld-note ml-price">' + esc(t('per', price)) + '</p>' + sepHTML();
    return '<div class="ml-pg" role="region" aria-labelledby="mlh"><div class="ld-card ld-card--hero ml-hero"><span class="ml-ic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/></svg></span>' +
      '<h1 id="mlh" class="ml-h">' + esc(h) + '</h1><p class="ml-body">' + esc(body) + '</p></div>' + btns + (MSG ? '<p class="ld-note ml-note">' + esc(MSG) + '</p>' : '') + '</div>';
  }
  function sheet(kind) { SK = kind === 'ai' ? 'ai' : 'view'; MSG = ''; if (W.StudioPaywall) return W.StudioPaywall.show(SK, {force: true}); var m = D.getElementById('mlock'); if (!m) { m = D.createElement('section'); m.id = 'mlock'; m.className = 'st-page'; m.setAttribute('data-ld-door', 'studio'); D.body.appendChild(m); }
    m.hidden = false; m.innerHTML = sheetHTML(); var g = m.querySelector('.ml-go'); if (g) try { g.focus(); } catch (e) {} }
  function sheetRedraw() { if (W.StudioPaywall && W.StudioPaywall.redraw()) return; var m = D.getElementById('mlock'); if (m && !m.hidden && !m.classList.contains('pw')) m.innerHTML = sheetHTML(); }
  /* the sign-in page for someone without an account where the app's one sign-up sheet is not around (studio/ on its own) */
  function doorSheet(kind) { SK = kind === 'ai' ? 'ai' : 'view'; MSG = ''; var m = D.getElementById('mlock'); if (!m) { m = D.createElement('section'); m.id = 'mlock'; D.body.appendChild(m); } m.className = 'st-page'; m.setAttribute('data-ld-door', 'studio');
    m.hidden = false; m.innerHTML = sheetHTML(); var g = m.querySelector('.ml-go'); if (g) try { g.focus(); } catch (e) {} }
  /* 20 Dec 2026: only right after a tap (studio/paywall.js tapped); a background request the server refuses opens nothing */
  /* 30 Dec 2026: never over the guided tour (studio/tour.js shows "Make a video" to everybody; its own taps are no wish to pay) */
  function gateNow() { if (W.StudioTour && W.StudioTour.isOn()) return false; return !W.StudioPaywall || W.StudioPaywall.tapped(); }
  /* the page closes with the Studio's round Back (studio/pages.js), the phone's Back or Escape: one step */
  /* the AI (studio-ai, ai-media) answers members and the owner only; the server checks too. Non-members get the sheet, no call. */
  var F0 = W.fetch && W.fetch.bind(W);
  function aiCall(u, init) { if (!/\/functions\/v1\/(studio-ai|ai-media)(\?|$)/.test(u)) return false; var a = ''; try { a = JSON.parse(init && init.body || '{}').action || ''; } catch (e) {} return a !== 'profile' && a !== 'credits' && a !== 'plan'; }   /* 29 Dec 2026: 'plan' (reading a meal photo for the food video) opens no sheet: the food video is for everyone. 30 Dec 2026: the person's own assistant reads it, so it is for members; everybody else writes down what is on the plate (studio/ai-media.js) */
  function denied(st) { return new Response(JSON.stringify({ok: false, error: st === 401 ? 'sign_in' : 'members_only'}), {status: st, headers: {'Content-Type': 'application/json'}}); }
  if (F0) W.fetch = function (u, init) { var url = typeof u === 'string' ? u : u && u.url || '';
    if (!aiCall(url, init)) return F0(u, init);
    if (MEM === false) { if (gateNow()) sheet('ai'); return Promise.resolve(denied(SIGNED ? 403 : 401)); }
    return F0(u, init).then(function (r) { if (r.status === 403 || r.status === 401) r.clone().json().then(function (j) { if (j && (j.error === 'members_only' || j.error === 'sign_in')) { if (j.error === 'sign_in') SIGNED = false; MEM = false; if (gateNow()) sheet('ai'); } }, function () {}); return r; }); };
  function redraw() { sheetRedraw(); var g = D.getElementById('mgate'); if (!g) return; var shared = g.getAttribute('data-shared') === '1'; var w = D.createElement('div'); w.innerHTML = gate(shared); var n = w.firstChild; n.setAttribute('data-shared', shared ? '1' : '0'); g.replaceWith(n); }
  /* 4 Dec 2026 focused doors: "Sign in or register" goes to the app's one sign-in (../). Remember this exact page (a shared strategy keeps
     its key) so door-return.js on the app page brings the person straight back here once they hold an account. */
  D.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('a.ml-go'); if (!a || String(a.getAttribute('href') || '').indexOf('../') !== 0) return;
    try { localStorage.setItem('lowi.door.return', JSON.stringify({u: location.href, at: Date.now()})); } catch (x) {} }, true);
  D.addEventListener('click', function (e) { var b = e.target.closest('[data-mg="buy"]'); if (b) { e.preventDefault(); buy(); } }, true);
  function session() {   /* the Studio's own Supabase client (index.html sets window.__studioSB), so tokens are refreshed in one place */
    if (!SIGNED) return Promise.resolve(null);
    return new Promise(function (ok) { var n = 0; (function wait() { if (W.__studioSB) { SBC = W.__studioSB; return SBC.auth.getSession().then(function (r) { ok(r && r.data && r.data.session || null); }).catch(function () { ok(null); }); } if (++n > 150) return ok(null); setTimeout(wait, 100); })(); });
  }
  function call(body) {
    return session().then(function (s) { if (!s) throw new Error('sign_in');
      return fetch(FN, {method: 'POST', headers: {'Content-Type': 'application/json', apikey: PUBKEY, Authorization: 'Bearer ' + s.access_token}, body: JSON.stringify(body)}); })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j && j.error || 'http'); return j; }); });
  }
  /* someone without a session cannot ask "member": the switch's public yes/no (studio_open, readable by everyone) tells the sheet
     whether to say "members" or "it is open, a free account is all you need" */
  function openAsk() { if (!F0) return;
    F0(FN.replace('/functions/v1/member', '/rest/v1/rpc/studio_open'), {method: 'POST', headers: {'Content-Type': 'application/json', apikey: PUBKEY, Authorization: 'Bearer ' + PUBKEY}, body: '{}'})
      .then(function (r) { return r.ok ? r.json() : false; }).then(function (j) { if ((j === true) !== OPEN) { OPEN = j === true; redraw(); } }).catch(function () {}); }
  function check() {
    call({action: 'status'}).then(function (j) { CENTS = j.cents || 0; LIST = j.list || 0; CUR = CURS.indexOf(String(j.currency || '').toLowerCase()) >= 0 ? String(j.currency).toLowerCase() : 'eur'; DONE = true; MEM = !!(j.member || j.owner); OPEN = !!j.open; HAS = typeof j.open === 'boolean';
      if (j.anon && !MEM) SIGNED = false;   /* a guest session is not an account: the sheets say "Sign in or register", never "Become a member" */
      if (j.member || j.owner) { var p = j.refresh && SBC ? SBC.auth.refreshSession().catch(function () {}) : Promise.resolve(); p.then(function () { if (W.StudioMemberReady) W.StudioMemberReady(); }); }
      if (/^#member-ok$/.test(location.hash)) { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} }
      PAID = !!j.paid && !j.owner; if (PAID && W.StudioHome && W.StudioHome.repaint) W.StudioHome.repaint('member');
      if (j.owner) adminButton(); redraw(); settle(); })
      .catch(function (e) { DONE = true; if (String(e && e.message) === 'sign_in') { SIGNED = false; MEM = false; openAsk(); } redraw(); settle(); });
  }
  /* someone signed in or registered through the app's one sign-up sheet (the page around the Studio tab): the same site's storage
     changes here too, so the Studio asks again and the paywall follows */
  W.addEventListener('storage', function (e) { if (e.key !== 'lowi.auth') return; var s = false; try { var a = JSON.parse(e.newValue || 'null'); s = !!(a && a.user && !a.user.is_anonymous); } catch (x) {}
    if (s && !SIGNED) { SIGNED = true; MEM = null; DONE = false; check(); } else if (!s && SIGNED && !e.newValue) { SIGNED = false; MEM = false; } });
  function settle() { if (W.StudioPaywall) try { W.StudioPaywall.settle(); } catch (e) {} }
  /* 20 Dec 2026: Stripe's page does not open inside the app's frame: the whole window goes there, and comes back to the Studio */
  function buy() {
    if (BUSY) return; BUSY = true; MSG = ''; redraw();
    call({action: 'checkout'}).then(function (j) { if (!j || !/^https:\/\//.test(j.url || '')) throw new Error('http'); if (W.StudioPaywall) W.StudioPaywall.leaving(); try { (W.top && W.top !== W ? W.top : W).location.href = j.url; } catch (e) { location.href = j.url; } })
      .catch(function (e) { BUSY = false; if (String(e && e.message) === 'sign_in') SIGNED = false; MSG = !SIGNED ? '' : String(e && e.message) === 'already' ? t('already') : t('fail'); redraw(); });
  }

  /* ---- owner only ---- */
  function adminButton() { OWN = true; if (W.StudioHome && W.StudioHome.repaint) W.StudioHome.repaint('owner'); }
  function pillText() { if (W.StudioHome && W.StudioHome.repaint) W.StudioHome.repaint('lock'); }   /* the Members row shows the lock's state */
  var OWN = false;
  function admin() {
    var old = D.querySelector('.ml-admin'); if (old) old.remove();
    var s = D.createElement('section'), F = floor(), minP = eur(F.cents); s.className = 'ml-admin st-page'; s.setAttribute('data-ld-door', 'studio'); s.setAttribute('role', 'region'); s.setAttribute('aria-label', t('members'));
    /* 9 Dec 2026 (LS-NO-POPUPS-2): the members sheet is a page: Back top left and Escape close it; 10 Dec 2026: the round Back, the phone's Back and Escape go through studio/pages.js */
    s.innerHTML = '<div class="ml-sheet"><header class="st-pg-h"><span class="st-pg-sp" aria-hidden="true"></span><h1 class="ld-head-title st-pg-t">' + esc(t('members')) + '</h1><span class="st-pg-sp"></span></header><div class="ml-b bx-pgb">' +
      '<label class="ml-lab" for="mlpr">' + esc(t('priceC')) + '</label><span class="ml-pr"><select id="mlcur" class="ml-cur" aria-label="' + esc(t('curL')) + '">' + CURS.map(function (c) { return '<option value="' + c + '"' + (c === CUR ? ' selected' : '') + '>' + c.toUpperCase() + '</option>'; }).join('') + '</select>' +
      '<span class="ml-in"><input id="mlpr" type="number" min="1" step="0.5" inputmode="decimal" placeholder="' + F.min + '" value="' + (CENTS ? CENTS / 100 : '') + '"><i class="ml-min" aria-hidden="true">' + esc(t('minTag', String(F.min))) + '</i></span></span>' +
      '<label class="ml-lab" for="mllp">' + esc(t('listC')) + '</label><span class="ml-pr"><span class="ml-in"><input id="mllp" type="number" min="1" step="1" inputmode="decimal" value="' + (LIST ? LIST / 100 : '') + '"></span></span>' +
      '<div class="ml-see" id="mlsee" aria-live="polite"></div>' +
      '<button type="button" class="ld-btn ld-btn--primary ld-btn--block ml-save" id="mlps">' + esc(t('save')) + '</button><p class="ml-msg ml-say" id="mlpm" role="status"></p><p class="ml-msg" id="mlmin">' + esc(t('minWhy', minP, eur(Math.round(F.ai * 100)))) + '</p>' +
      '<div class="ml-lock"><span><b id="mlkh">' + esc(t('lock')) + '</b><small id="mlks"></small></span><button type="button" class="ml-sw" id="mlk" role="switch" aria-labelledby="mlkh" aria-describedby="mlks"><i></i></button></div>' +
      '<div class="ml-ask" id="mlka" hidden><b id="mlkq"></b><span><button type="button" class="ld-btn ld-btn--primary" id="mlky"></button><button type="button" class="ld-btn ld-btn--glass" id="mlkn"></button></span></div><p class="ml-msg ml-say" id="mlkm" role="status"></p>' +
      '<p class="ml-msg">' + esc(t('money')) + '</p>' +
      (W.StudioPaywall ? '<button type="button" class="ld-btn ld-btn--glass ld-btn--block ml-pv" id="mlpv">' + esc(t('pvBtn')) + '</button>' : '') +
      '<h2 class="ml-lab ml-fh">' + esc(t('freeH')) + '</h2><input class="ml-find" id="mlf" type="search" placeholder="' + esc(t('find')) + '" aria-label="' + esc(t('find')) + '"><div class="ml-list" id="mll"><p class="ml-msg">' + esc(t('checking')) + '</p></div></div></div>';
    D.body.appendChild(s); var US = []; try { D.getElementById('mlk').focus({preventScroll: true}); } catch (e) {}
    /* the switch: on = people pay. Making people pay is one tap (it needs a price); making it free for everyone asks once, because their
       AI use is then the owner's. The same small card asks after a new price whether people should pay it from now on. */
    var sw = D.getElementById('mlk'), ask = D.getElementById('mlka'), km = D.getElementById('mlkm'), want = false;
    function lockPaint() { sw.setAttribute('aria-checked', OPEN ? 'false' : 'true'); D.getElementById('mlks').textContent = t(OPEN ? 'lockOff' : 'lockOn') + (HAS ? '' : ' ' + t('lockWait')); if (!HAS) sw.disabled = true; pillText(); }
    function lockSet(open) { sw.disabled = true; ask.hidden = true; km.textContent = '';
      call({action: 'lock', open: open}).then(function (j) { OPEN = !!j.open; km.textContent = t(OPEN ? 'openSaved' : 'lockSaved', money(CENTS, CUR)); })
        .catch(function () { km.textContent = t('fail'); }).then(function () { sw.disabled = false; lockPaint(); }); }
    function question(open) { want = open; D.getElementById('mlkq').textContent = t(open ? 'openQ' : 'startQ'); D.getElementById('mlky').textContent = t(open ? 'openYes' : 'startYes'); D.getElementById('mlkn').textContent = t(open ? 'openNo' : 'startNo'); km.textContent = ''; ask.hidden = false; try { D.getElementById(open ? 'mlkn' : 'mlky').focus({preventScroll: true}); ask.scrollIntoView({block: 'nearest'}); } catch (e) {} }
    sw.onclick = function () { if (!HAS) return; if (!OPEN) return question(true); if (!CENTS) { km.textContent = t('needPrice'); try { D.getElementById('mlpr').focus(); } catch (e) {} return; } lockSet(false); };
    D.getElementById('mlky').onclick = function () { lockSet(want); };
    D.getElementById('mlkn').onclick = function () { ask.hidden = true; try { sw.focus(); } catch (e) {} };
    lockPaint();
    /* 20 Dec 2026: the amount and its currency. 1 Jan 2027: both prices with one button, and a picture of what people see while typing. The
       crossed-out one is display only and never touches Stripe; "saved: false" (the page's price was not kept) counts as not saved */
    var $p = D.getElementById('mlpr'), $l = D.getElementById('mllp'), $c = D.getElementById('mlcur'), num = function (x) { return Math.round(Number(String(x.value).replace(',', '.')) * 100) || 0; }, MAX = 100000;
    function see() {
      var c = num($p) || CENTS, l = num($l), cur = $c.value, same = CENTS > 0 && c === CENTS && cur === CUR && l === LIST;
      D.getElementById('mlsee').innerHTML = c ? '<small>' + esc(t(same ? 'seeNow' : 'seeNew')) + '</small><span>' + (l > c ? '<s>' + esc(money(l, cur)) + '</s> ' : '') + '<b>' + esc(money(c, cur)) + '</b> ' + esc(t('month')) + '</span>' : '';
      D.getElementById('mlsee').classList.toggle('is-new', !same);
    }
    $p.oninput = $l.oninput = $c.onchange = function () { D.getElementById('mlpm').textContent = ''; see(); }; see();
    D.getElementById('mlps').onclick = function () {
      var c = num($p), l = num($l), cur = $c.value, m = D.getElementById('mlpm'), me = this, stop = function (x, w) { m.textContent = w; try { x.focus(); } catch (e) {} };
      if (c < 100) return stop($p, t('needPrice'));
      if (c > MAX || l > MAX) return stop(c > MAX ? $p : $l, t('tooMuch', money(MAX, cur)));
      if (l && l <= c) return stop($l, t('listLow', money(c, cur)));
      me.disabled = true; m.textContent = '';
      (c === CENTS && cur === CUR ? Promise.resolve() : call({action: 'price', euros: c / 100, amount: c / 100, currency: cur}).then(function (j) { if (!j || j.saved === false || j.cents !== c) throw new Error('price'); CENTS = j.cents; CUR = String(j.currency || 'eur').toLowerCase(); }))
        .then(function () { return l === LIST ? null : call(l ? {action: 'list', amount: l / 100} : {action: 'list', clear: true}).then(function (j) { if (!j || !j.ok || (j.list || 0) !== l) throw new Error('list'); LIST = l; }); })
        .then(function () { m.textContent = t('savedAll') + (CENTS < F.cents ? ' ' + t('low', minP) : ''); if (OPEN && HAS) question(false); })
        .catch(function () { m.textContent = t('fail'); })
        .then(function () { me.disabled = false; see(); if (W.StudioPaywall) W.StudioPaywall.redraw(); pillText(); });
    };
    var pv = D.getElementById('mlpv'); if (pv) pv.onclick = function () { W.StudioPaywall.show('ai', {preview: true}); };
    function list() { var q = String(D.getElementById('mlf').value || '').toLowerCase();
      D.getElementById('mll').innerHTML = US.filter(function (u) { return !q || (u.name + ' ' + u.email).toLowerCase().indexOf(q) >= 0; }).slice(0, 200).map(function (u) {
        return '<div class="ml-u">' + (u.avatar && /^https:\/\//.test(u.avatar) ? '<img class="ml-av" src="' + esc(u.avatar) + '" alt="" loading="lazy">' : '<i class="ml-av">' + esc(String(u.name || u.email || '?').charAt(0).toUpperCase()) + '</i>') + '<span><b>' + esc(u.name || u.email || t('noName')) + '</b><small>' + esc(u.name ? u.email : '') + (u.paid ? ' · ' + esc(t('paid')) : '') + '</small></span>' +
          '<button class="ld-chip' + (u.grant ? ' is-on' : '') + '" data-u="' + esc(u.id) + '">' + esc(u.grant ? t('remove') : t('letIn')) + '</button></div>'; }).join(''); }
    D.getElementById('mlf').oninput = list;
    D.getElementById('mll').onclick = function (e) { var b = e.target.closest('[data-u]'); if (!b) return; var u = US.filter(function (x) { return x.id === b.getAttribute('data-u'); })[0]; if (!u) return; b.disabled = true;
      call({action: 'grant', uid: u.id, on: !u.grant}).then(function (j) { if (j.ok) u.grant = !u.grant; list(); }).catch(function () { b.disabled = false; }); };
    call({action: 'users'}).then(function (j) { US = (j.users || []).sort(function (a, b) { return (b.grant - a.grant) || String(a.name || a.email).localeCompare(String(b.name || b.email)); }); list(); })
      .catch(function () { D.getElementById('mll').innerHTML = '<p class="ml-msg">' + esc(t('fail')) + '</p>'; });
  }
  /* ---- 30 Dec 2026: the person's own membership. Before, someone could start paying here but not stop. What it shows is what Stripe
     answers (functions/v1/member "mine" / "cancel"), so "Ended" is only ever said once it is. */
  function day(iso) { var d = new Date(iso || ''); if (isNaN(d)) return ''; try { return d.toLocaleDateString(L === 'de' ? 'de-DE' : L === 'es' ? 'es-ES' : 'en-GB', {day: 'numeric', month: 'long', year: 'numeric'}); } catch (e) { return String(iso).slice(0, 10); } }
  /* j: the server's answer, null while it is asked, false when it did not answer. st: '' | 'ask' | 'busy' | 'bad' */
  function mineHTML(j, st) {
    var red = function (title, text, act) { return W.LowiNotice ? W.LowiNotice.box({title: title, text: text, button: t('again'), attr: 'data-mm="' + act + '"'}) : '<p class="ml-msg" role="alert">' + esc(title) + '</p><button type="button" class="ld-btn ld-btn--primary ld-btn--block" data-mm="' + act + '">' + esc(t('again')) + '</button>'; };
    if (j === null) return '<p class="ml-msg" role="status">' + esc(t('checking')) + '</p>';
    if (j === false) return red(t('mineFail'), '', 'load');
    if (!j.running) return '<p class="mm-line" role="status">' + esc(t('mineNone')) + '</p>';
    var u = day(j.until), head = '<div class="ld-card mm-card"><b class="mm-p">' + esc(j.ending ? t('mineGoneH') : t('per', money(j.cents, j.currency))) + '</b><span class="mm-line" role="status">' + esc(t(j.ending ? 'mineGone' : 'mineNext', u)) + '</span></div>';
    var bad = st === 'bad' ? red(t('mineFail'), t('mineFailS'), j.ending ? 'keep' : 'end') : '', off = st === 'busy' ? ' disabled aria-busy="true"' : '';
    if (j.ending) return head + bad + (bad ? '' : '<button type="button" class="ld-btn ld-btn--glass ld-btn--block" data-mm="keep"' + off + '>' + esc(t('mineBack')) + '</button>');
    if (st === 'ask' || st === 'busy') return head + '<div class="ml-ask"><b>' + esc(t('mineAsk', u)) + '</b><span><button type="button" class="ld-btn ld-btn--danger" data-mm="end"' + off + '>' + esc(t('mineYes')) + '</button><button type="button" class="ld-btn ld-btn--glass" data-mm="no"' + off + '>' + esc(t('mineNo')) + '</button></span></div>';
    return head + bad + (bad ? '' : '<button type="button" class="ld-btn ld-btn--glass ld-btn--block" data-mm="ask">' + esc(t('mineEnd')) + '</button>');
  }
  function mine() {
    var old = D.querySelector('.ml-admin'); if (old) old.remove();
    var s = D.createElement('section'), J = null; s.className = 'ml-admin ml-mine st-page'; s.setAttribute('data-ld-door', 'studio'); s.setAttribute('role', 'region'); s.setAttribute('aria-label', t('mineT'));
    s.innerHTML = '<div class="ml-sheet"><header class="st-pg-h"><span class="st-pg-sp" aria-hidden="true"></span><h1 class="ld-head-title st-pg-t">' + esc(t('mineT')) + '</h1><span class="st-pg-sp"></span></header><div class="ml-b bx-pgb" id="mmb"></div></div>';
    D.body.appendChild(s); var box = s.querySelector('#mmb');
    function draw(st) { box.innerHTML = mineHTML(J, st || ''); var f = st === 'ask' && box.querySelector('[data-mm="no"]'); if (f) try { f.focus({preventScroll: true}); } catch (e) { } }
    function load() { J = null; draw(); call({action: 'mine'}).then(function (j) { J = j && typeof j.running === 'boolean' ? j : false; draw(); }).catch(function () { J = false; draw(); }); }
    function set(on) { draw('busy'); call({action: 'cancel', on: on}).then(function (j) { if (!j || typeof j.running !== 'boolean') throw new Error('http'); J = j; draw(); }).catch(function () { draw('bad'); }); }
    box.onclick = function (e) { var b = e.target.closest('[data-mm]'), k = b && b.getAttribute('data-mm'); if (!b || b.disabled) return; if (k === 'load') load(); else if (k === 'ask') draw('ask'); else if (k === 'no') draw(); else set(k === 'end'); };
    load();
  }
  /* the owner's row under "Only you": the price and whether people pay it */
  function priceLine() { if (!DONE) return t('checking'); var p = CENTS ? money(CENTS, CUR) : ''; return p ? t(OPEN ? 'pFree' : 'pOn', p) : t(OPEN ? 'pUnset' : 'pNone'); }
  W.StudioMember = {mine: mine, paid: function () { return PAID; }, mineHTML: mineHTML, priceTitle: function () { return t('members'); }, priceLine: priceLine, check: check, sheet: sheet, admin: admin, doorSheet: doorSheet, text: function (k) { return t(k); },
    state: function () { return {signed: SIGNED, member: MEM === true ? true : MEM === false ? false : null, owner: OWN, open: OPEN, done: DONE, busy: BUSY, msg: MSG, cents: CENTS, currency: CUR, listCents: LIST}; }, owner: function () { return OWN; }, lockText: function () { return t(OPEN ? 'mOpen' : 'mLocked'); }, isOpen: function () { return !!OPEN; }, ok: function () { return MEM; }, server: function () { return HAS; }, gate: function (shared) { return gate(shared).replace('id="mgate"', 'id="mgate" data-shared="' + (shared ? 1 : 0) + '"'); }};
  check();
})();
