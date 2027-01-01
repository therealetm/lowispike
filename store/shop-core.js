/* store/shop-core.js (31 Dec 2026, Emmanuel: "the app itself becomes the shop, the affiliate system and the payout tracker"). The words and
   the sums of the shop: the product page (store/), the seller's page and the owner's list (store/seller.js, also inside the Studio).
   The database decides every number (supabase/tx/shop_20261231.sql shop_rate); ladder() draws the same steps.
   Honest copy only: nothing here says that the PDF was tested, what somebody earns, or how many bought. */
(function (R) {
  'use strict';
  /* sold BEFORE a sale -> that sale's share */
  var STEPS = [{at: 0, rate: 10}, {at: 10, rate: 15}, {at: 50, rate: 25}, {at: 150, rate: 45}], WAIVE = 2, REF_MS = 30 * 864e5;
  var PRODUCT = {cents: 4900, currency: 'usd'}, DOOR = {cents: 0, list: 0, currency: 'eur'};
  var MUSE = {code: 'W73XF8', url: 'https://muse.ai/join'};
  function rate(sold) { var r = 10; STEPS.forEach(function (s) { if ((+sold || 0) >= s.at) r = s.rate; }); return r; }
  function ladder(sold) {
    var n = Math.max(0, Math.floor(+sold || 0)), i = 0; STEPS.forEach(function (s, k) { if (n >= s.at) i = k; });
    var a = STEPS[i], b = STEPS[i + 1] || null;
    return {rate: a.rate, step: i, next: b, left: b ? b.at - n : 0, part: b ? (n - a.at) / (b.at - a.at) : 1};
  }
  function lang(l) { return l === 'de' ? 1 : l === 'es' ? 2 : 0; }
  function money(cents, cur, l) {
    var n = (Number(cents) || 0) / 100, k = String(cur || 'usd').toUpperCase(), d = n % 1 ? 2 : 0;
    try { var s = n.toLocaleString(l === 'de' ? 'de-DE' : l === 'es' ? 'es-ES' : 'en-IE', {minimumFractionDigits: d, maximumFractionDigits: d}); return k === 'USD' ? (l === 'de' || l === 'es' ? s + '\u00a0US$' : 'US$' + s) : k === 'EUR' ? (l === 'de' || l === 'es' ? s + '\u00a0€' : '€' + s) : s + '\u00a0' + k; } catch (e) { return k + ' ' + n; }
  }
  /* the seller behind a link: kept on the phone for 30 days, the newest link wins */
  function refOf(search) { var m = /[?&]s=([A-Za-z0-9]{8})(?:&|$)/.exec(String(search || '')); return m ? m[1].toLowerCase() : ''; }
  function kept(raw, now) { try { var j = JSON.parse(raw || 'null'); return j && /^[a-z0-9]{8}$/.test(j.c) && now - j.at >= 0 && now - j.at < REF_MS ? j.c : ''; } catch (e) { return ''; } }
  function link(code) { return 'https://lowispike.com/store/?s=' + code; }
  var TX = {
    /* the page. A heading is a list of lines: each line stays whole on a phone 320 wide, so no word stands alone */
    hook: [['18 posts a week.', 'No filming,', 'no editing.'], ['18 Posts pro Woche.', 'Ohne filmen,', 'ohne schneiden.'], ['18 posts por semana.', 'Sin grabar,', 'sin editar.']],
    prod: ['Mach Videos wie meine', 'Mach Videos wie meine', 'Mach Videos wie meine'],
    prodS: ['My system as a PDF, with the start message for your AI.', 'Mein System als PDF, mit der Startnachricht für deine KI.', 'Mi sistema en PDF, con el mensaje de inicio para tu IA.'],
    get: ['Get it', 'Holen', 'Conseguirlo'], getsH: ['What you get', 'Das kriegst du', 'Lo que recibes'],
    gets: [['The whole system as a PDF', 'The start message to copy', '18 scenes in a fixed order', 'How your AI makes the pictures', 'How voice and edit come together', 'One selfie of you is enough to start'],
      ['Das ganze System als PDF', 'Die Startnachricht zum Kopieren', '18 Szenen in fester Reihenfolge', 'So macht deine KI die Bilder', 'So geht Stimme und Schnitt', 'Ein Selfie von dir reicht zum Start'],
      ['Todo el sistema en PDF', 'El mensaje de inicio para copiar', '18 escenas en orden fijo', 'Cómo hace tu IA las imágenes', 'Cómo se unen voz y edición', 'Con un selfie tuyo ya empiezas']],
    facts: [['10 sales = PDF paid off.', 'Free plan.', 'No call.', 'Instant download.'], ['10 Verkäufe = PDF bezahlt.', 'Free Plan.', 'Kein Call.', 'Sofort-Download.'], ['10 ventas = PDF pagado.', 'Plan gratis.', 'Sin llamada.', 'Descarga inmediata.']],
    museH: [['First get', 'Muse for free.'], ['Hol dir zuerst', 'Muse gratis.'], ['Primero consigue', 'Muse gratis.']],
    museS: ['Muse is the AI that builds your videos. With my code you get 1 billion tokens for free.', 'Muse ist die KI, die deine Videos baut. Mit meinem Code kriegst du 1 Milliarde Tokens gratis.', 'Muse es la IA que crea tus vídeos. Con mi código recibes mil millones de tokens gratis.'],
    code: ['My code', 'Mein Code', 'Mi código'], copy: ['Copy', 'Kopieren', 'Copiar'], copied: ['Copied', 'Kopiert', 'Copiado'], museGo: ['Get Muse', 'Muse holen', 'Conseguir Muse'],
    buyH: [['Now', 'the PDF.'], ['Jetzt', 'das PDF.'], ['Ahora', 'el PDF.']], once: ['once', 'einmalig', 'una vez'],
    acc: ['Your account keeps the download for you.', 'Dein Konto hebt den Download für dich auf.', 'Tu cuenta guarda la descarga.'],
    name: ['First name', 'Vorname', 'Nombre'], mail: ['Your email', 'Deine E-Mail', 'Tu correo'], idl: ['Email or username', 'E-Mail oder Benutzername', 'Correo o usuario'], pw: ['Password', 'Passwort', 'Contraseña'], pwS: ['At least 6 characters', 'Mindestens 6 Zeichen', 'Mínimo 6 caracteres'],
    have: ['I already have an account', 'Ich habe schon ein Konto', 'Ya tengo cuenta'], fresh: ['I am new here', 'Ich bin neu hier', 'Es mi primera vez'], inAs: ['Signed in.', 'Du bist angemeldet.', 'Has iniciado sesión.'],
    agree: ['Send me the download right away. I know that I then cannot withdraw from the purchase any more.', 'Schickt mir den Download sofort. Ich weiß, dass ich den Kauf dann nicht mehr widerrufen kann.', 'Enviadme la descarga ya. Sé que entonces ya no puedo desistir de la compra.'],
    buy: ['Buy for {p}', 'Für {p} kaufen', 'Comprar por {p}'], pay: ['You pay on Stripe’s safe page.', 'Du zahlst auf der sicheren Seite von Stripe.', 'Pagas en la página segura de Stripe.'],
    soon: ['Not for sale yet.', 'Noch nicht zu kaufen.', 'Aún no está a la venta.'], soonS: ['It opens here very soon.', 'Es geht hier bald los.', 'Muy pronto aquí.'],
    wait: ['One moment…', 'Einen Moment…', 'Un momento…'],
    eName: ['Type your first name.', 'Tipp deinen Vornamen ein.', 'Escribe tu nombre.'], eMail: ['That email does not look right.', 'Diese E-Mail sieht nicht richtig aus.', 'Ese correo no parece correcto.'], ePw: ['The password needs at least 6 characters.', 'Das Passwort braucht mindestens 6 Zeichen.', 'La contraseña necesita al menos 6 caracteres.'],
    eAgree: ['Tap the box above first.', 'Tipp zuerst das Kästchen oben an.', 'Toca primero la casilla de arriba.'], eHas: ['This email already has an account. Type its password.', 'Zu dieser E-Mail gibt es schon ein Konto. Tipp das Passwort dazu ein.', 'Este correo ya tiene cuenta. Escribe su contraseña.'],
    eWrong: ['Email or password is wrong.', 'E-Mail oder Passwort ist falsch.', 'Correo o contraseña incorrectos.'], eFail: ['That did not work. Nothing was charged. Try again.', 'Das hat nicht geklappt. Es wurde nichts abgebucht. Versuch es noch mal.', 'No ha funcionado. No se ha cobrado nada. Inténtalo otra vez.'],
    eLoad: ['That did not work. Try again.', 'Das hat nicht geklappt. Versuch es noch mal.', 'No ha funcionado. Inténtalo otra vez.'], again: ['Try again', 'Noch mal versuchen', 'Reintentar'],
    /* after paying */
    yoursH: [['It is yours.'], ['Gehört dir.'], ['Es tuyo.']], yoursS: ['Save both files. You find them here again any time.', 'Speicher beide Dateien. Du findest sie hier jederzeit wieder.', 'Guarda los dos archivos. Aquí los encuentras siempre.'],
    dlPdf: ['Download the PDF', 'PDF herunterladen', 'Descargar el PDF'], dlPrompt: ['Download the start message', 'Startnachricht herunterladen', 'Descargar el mensaje de inicio'],
    slow: ['Your payment is still on its way.', 'Deine Zahlung ist noch unterwegs.', 'Tu pago aún está en camino.'], slowS: ['Your files appear here as soon as it has arrived.', 'Deine Dateien stehen hier, sobald sie da ist.', 'Tus archivos aparecerán aquí en cuanto llegue.'],
    signFiles: ['Sign in to see your files.', 'Melde dich an, dann siehst du deine Dateien.', 'Inicia sesión para ver tus archivos.'], signIn: ['Sign in', 'Anmelden', 'Iniciar sesión'],
    /* the app, the step after the PDF */
    appH: [['And then:', 'the app.'], ['Und danach:', 'die App.'], ['Y después:', 'la app.']], appS: ['The Creator Studio in LOWiSPIKE.', 'Das Creator Studio in LOWiSPIKE.', 'El Creator Studio en LOWiSPIKE.'],
    app: [['Your own Muse inside the app', 'Pick a viral video', 'Make the text yours', 'See every picture before the video', 'Creator School', 'Creator Community'], ['Dein eigenes Muse in der App', 'Such dir ein virales Video aus', 'Mach den Text zu deinem', 'Schau jedes Bild vor dem Video an', 'Creator School', 'Creator Community'], ['Tu propio Muse en la app', 'Elige un vídeo viral', 'Toma el texto y hazlo tuyo', 'Mira cada imagen antes del vídeo', 'Creator School', 'Creator Community']],
    month: ['a month', 'im Monat', 'al mes'], credit: ['A free Muse account is enough to start.', 'Zum Anfangen reicht ein kostenloses Muse-Konto.', 'Para empezar basta una cuenta gratis de Muse.'], freeApp: ['The rest of the app is free.', 'Der Rest der App ist gratis.', 'El resto de la app es gratis.'], appGo: ['Look around the Studio', 'Im Studio umschauen', 'Mirar el Studio'],
    /* selling */
    sellH: [['Sell more.', 'Earn more.'], ['Verkauf mehr.', 'Verdien mehr.'], ['Vende más.', 'Gana más.']], sellS: ['Your performance decides your share.', 'Deine Performance bestimmt deinen Anteil.', 'Tu rendimiento decide tu parte.'],
    sStart: ['Start', 'Start', 'Inicio'], sN: ['{n} sales', '{n} Verkäufe', '{n} ventas'], sFee: ['Monthly fee gone', 'Monatsgebühr weg', 'Sin cuota mensual'], sFeeS: ['2 sales in one month', '2 Verkäufe in einem Monat', '2 ventas en un mes'], ofEach: ['of every sale', 'von jedem Verkauf', 'de cada venta'],
    rule: ['A new share starts with the next sale after the milestone.', 'Neue Provision gilt ab dem nächsten Verkauf nach Erreichen des Milestones.', 'La nueva comisión vale desde la siguiente venta tras alcanzar la meta.'], linkGo: ['Get my link', 'Meinen Link holen', 'Conseguir mi enlace'],
    /* the seller's page */
    myT: ['Sell and earn', 'Verkaufen und verdienen', 'Vender y ganar'], myRow: ['Your link, your sales, your share', 'Dein Link, deine Verkäufe, dein Anteil', 'Tu enlace, tus ventas, tu parte'],
    myLink: ['Your link', 'Dein Link', 'Tu enlace'], copyL: ['Copy link', 'Link kopieren', 'Copiar enlace'], myShare: ['Your share', 'Dein Anteil', 'Tu parte'], toNext: ['{n} more sales, then {r}%', 'Noch {n} Verkäufe, dann {r} %', 'Faltan {n} ventas para el {r} %'], toNext1: ['1 more sale, then {r}%', 'Noch 1 Verkauf, dann {r} %', 'Falta 1 venta para el {r} %'], top: ['You are at the top.', 'Du bist ganz oben.', 'Estás en lo más alto.'],
    sold: ['Sales', 'Verkäufe', 'Ventas'], ofWhich: ['{n} from before', '{n} von früher', '{n} de antes'], earned: ['Earned', 'Verdient', 'Ganado'], open: ['Still to come', 'Kommt noch', 'Por cobrar'], paidOut: ['Paid out', 'Ausgezahlt', 'Pagado'],
    fee: ['Monthly fee', 'Monatsgebühr', 'Cuota mensual'], feeM: ['Your monthly fee, this month', 'Deine Gebühr, diesen Monat', 'Tu cuota, este mes'], fee0: ['{n} of 2 sales', '{n} von 2 Verkäufen', '{n} de 2 ventas'], feeYes: ['Gone this month', 'Diesen Monat weg', 'Gratis este mes'], feeCr: ['{p} come off your next payment.', '{p} gehen von deiner nächsten Zahlung ab.', '{p} menos en tu próximo pago.'], feeNo: ['It counts when you are a Studio member.', 'Zählt, wenn du Mitglied im Studio bist.', 'Cuenta si eres miembro del Studio.'],
    lastH: ['Your last sales', 'Deine letzten Verkäufe', 'Tus últimas ventas'], none: ['No sale yet.', 'Noch kein Verkauf.', 'Aún no hay ventas.'], noneS: ['Copy your link and put it in your bio.', 'Kopier deinen Link und stell ihn in deine Bio.', 'Copia tu enlace y ponlo en tu bio.'], back: ['Refunded', 'Zurückgezahlt', 'Devuelto'], how: ['The payout comes from Emmanuel by hand.', 'Die Auszahlung macht Emmanuel von Hand.', 'Emmanuel paga a mano.'], seePage: ['See the page', 'Seite ansehen', 'Ver la página'],
    /* the owner's page */
    ownT: ['Shop and sellers', 'Shop und Verkäufer', 'Tienda y vendedores'], ownRow: ['Files, sales, what you owe', 'Dateien, Verkäufe, was du schuldest', 'Archivos, ventas, lo que debes'], fPdf: ['The PDF', 'Das PDF', 'El PDF'], fPrompt: ['The start message', 'Die Startnachricht', 'El mensaje de inicio'], fVideo: ['Your sales video', 'Dein Verkaufsvideo', 'Tu vídeo de venta'], fNone: ['Missing. Nobody can buy without it.', 'Fehlt. Ohne kann niemand kaufen.', 'Falta. Sin él nadie puede comprar.'], fVid0: ['None yet. The page works without it.', 'Noch keins. Die Seite geht auch ohne.', 'Aún no. La página funciona sin él.'], put: ['Choose file', 'Datei wählen', 'Elegir archivo'], swap: ['Replace', 'Ersetzen', 'Cambiar'], putting: ['Uploading…', 'Lädt hoch…', 'Subiendo…'],
    owe: ['You owe', 'Du schuldest', 'Debes'], allSold: ['Sold in total', 'Insgesamt verkauft', 'Vendido en total'], sellers: ['Sellers', 'Verkäufer', 'Vendedores'], noSell: ['Nobody has a link yet.', 'Noch niemand hat einen Link.', 'Nadie tiene enlace todavía.'], startN: ['Sales from before', 'Verkäufe von früher', 'Ventas de antes'], save: ['Save', 'Speichern', 'Guardar'], saved: ['Saved', 'Gespeichert', 'Guardado'], pay1: ['I paid {p}', 'Ich habe {p} ausgezahlt', 'He pagado {p}'], pay2: ['Tap again to confirm', 'Zum Bestätigen noch mal tippen', 'Toca otra vez para confirmar'], undo: ['Refunded in Stripe', 'In Stripe zurückgezahlt', 'Devuelto en Stripe'], addB: ['Add', 'Hinzufügen', 'Añadir'], add: ['Add a seller', 'Verkäufer hinzufügen', 'Añadir vendedor'], addS: ['Name or email. They need an account.', 'Name oder E-Mail. Die Person braucht ein Konto.', 'Nombre o correo. Necesita una cuenta.'], nobody: ['Nobody found.', 'Niemanden gefunden.', 'No se encontró a nadie.'], noName: ['No name', 'Ohne Namen', 'Sin nombre'], feeGone: ['Fee waived', 'Gebühr erlassen', 'Cuota perdonada']
  };
  function t(k, l, v) { var a = TX[k], s = a ? a[lang(l)] : k; if (typeof s === 'string' && v) Object.keys(v).forEach(function (x) { s = s.replace('{' + x + '}', v[x]); }); return s; }
  var core = {STEPS: STEPS, WAIVE: WAIVE, REF_MS: REF_MS, PRODUCT: PRODUCT, DOOR: DOOR, MUSE: MUSE, TX: TX, rate: rate, ladder: ladder, money: money, refOf: refOf, kept: kept, link: link, t: t};
  if (typeof module === 'object' && module.exports) module.exports = core; else R.LowiShopCore = core;
})(typeof window === 'object' ? window : this);
