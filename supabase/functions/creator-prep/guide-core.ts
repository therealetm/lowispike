// @ts-nocheck
// DO NOT EDIT HERE: this is page-guide-core.js, unchanged, written by scripts/sync-creator-prep-core.cjs.
import KIT from "./kit-core.ts";
const module = { exports: {} }, require = (_name) => KIT;
/* page-guide-core.js, 24 Dec 2026: "My page" is a guide (DECISIONS.md "My page is a guide, and links come over from Linktree").
   Emmanuel, 24 Dec 2026, about the long form of the same morning: "The UI is confusing and overwhelming. I need you to simplify it.
   Ideally, so that a grandma can do this, or an 8-year-old, step by step ... we shouldn't do things that make the person have to
   think." Pure rules, no DOM (the screens: page-guide.js; the kit's own rules: page-kit-core.js; tests/page-guide-20261224.test.cjs):
   - sort(): where a pasted or imported thing goes BY ITSELF: a button, a round icon, the contact e-mail, the Impressum, the privacy
     link. Its picture, its first title, its "Ad" marker are decided here too. Nobody is asked "what is it?".
   - next(): the order of the questions and what a Skip or an answer leads to.
   - the draft that stays on this phone while the guide is not finished (KEY), so nothing is lost and nobody is asked "discard?".
   - the guide's words (EN / DE / ES). Never shown: kit, featured, kind, social, pin. */
(function (root) {
    'use strict';
    const K = typeof module === 'object' && module.exports ? require('./page-kit-core.js') : root.LowiPageKitCore;

    /* ---------------- words ---------------- */
    const TX = {
        title: ['My page', 'Meine Seite', 'Mi página'],
        step: ['Step {n} of {m}', 'Schritt {n} von {m}', 'Paso {n} de {m}'],
        next: ['Next', 'Weiter', 'Siguiente'],
        back: ['Back', 'Zurück', 'Atrás'],
        skip: ['Skip', 'Überspringen', 'Saltar'],
        save: ['Save', 'Speichern', 'Guardar'],
        yes: ['Yes', 'Ja', 'Sí'],
        no: ['No', 'Nein', 'No'],
        loading: ['Loading your page…', 'Deine Seite lädt…', 'Cargando tu página…'],
        loadErr: ['Your page did not load. Check your connection.', 'Deine Seite hat nicht geladen. Prüf deine Verbindung.', 'Tu página no cargó. Revisa tu conexión.'],
        retry: ['Try again', 'Nochmal versuchen', 'Reintentar'],
        soon: ['This part is coming in a moment. Please try again later.', 'Dieser Teil kommt gleich. Bitte versuch es später noch einmal.', 'Esta parte llega enseguida. Inténtalo más tarde.'],
        signIn: ['Sign in to do that', 'Melde dich dafür an', 'Inicia sesión para hacerlo'],
        saving: ['Saving…', 'Speichert…', 'Guardando…'],
        saved: ['Saved', 'Gespeichert', 'Guardado'],
        notSaved: ['Not saved. Try again in a moment.', 'Nicht gespeichert. Versuch es gleich noch einmal.', 'No se guardó. Inténtalo de nuevo en un momento.'],
        resumed: ['Welcome back. You can go on where you stopped.', 'Schön, dass du wieder da bist. Mach einfach weiter, wo du warst.', 'Qué bien que vuelves. Sigue donde lo dejaste.'],
        /* step 1 */
        haveQ: ['Do you already have a page with your links?', 'Hast du schon eine Seite mit deinen Links?', '¿Ya tienes una página con tus enlaces?'],
        haveS: ['Then I bring them over for you.', 'Dann hole ich sie für dich rüber.', 'Entonces te los traigo.'],
        haveLt: ['Yes, on Linktree', 'Ja, bei Linktree', 'Sí, en Linktree'],
        haveBe: ['Yes, on Beacons', 'Ja, bei Beacons', 'Sí, en Beacons'],
        haveNo: ['No, start fresh', 'Nein, neu anfangen', 'No, empezar de cero'],
        pasteQ: ['Paste the link to your {s} page', 'Füge den Link zu deiner {s}-Seite ein', 'Pega el enlace de tu página de {s}'],
        pasteL: ['Your {s} link or name', 'Dein {s}-Link oder Name', 'Tu enlace o nombre de {s}'],
        pasteLtP: ['linktr.ee/yourname', 'linktr.ee/deinname', 'linktr.ee/tunombre'],
        pasteBeP: ['beacons.ai/yourname', 'beacons.ai/deinname', 'beacons.ai/tunombre'],
        bring: ['Bring my links over', 'Meine Links rüberholen', 'Traer mis enlaces'],
        reading: ['Reading your page…', 'Ich lese deine Seite…', 'Leyendo tu página…'],
        readingS: ['I am reading your {s} page. This takes a few seconds.', 'Ich lese deine {s}-Seite. Das dauert ein paar Sekunden.', 'Estoy leyendo tu página de {s}. Tarda unos segundos.'],
        onBe: ['My page is on Beacons', 'Meine Seite ist bei Beacons', 'Mi página está en Beacons'],
        onLt: ['My page is on Linktree', 'Meine Seite ist bei Linktree', 'Mi página está en Linktree'],
        skipOwn: ['Add my links myself', 'Links selbst hinzufügen', 'Añadir mis enlaces yo'],
        impBad: ['I could not read that page. Check the link, or add your links one at a time.', 'Ich konnte diese Seite nicht lesen. Prüf den Link oder füge deine Links einzeln hinzu.', 'No pude leer esa página. Revisa el enlace o añade tus enlaces uno a uno.'],
        impLink: ['That is not a {s} link. It looks like {p}.', 'Das ist kein {s}-Link. Er sieht so aus: {p}.', 'Eso no es un enlace de {s}. Se ve así: {p}.'],
        impEmpty: ['Paste your link first.', 'Füge zuerst deinen Link ein.', 'Pega primero tu enlace.'],
        impOff: ['Bringing links over is not working right now. Add your links here, one at a time.', 'Das Rüberholen klappt gerade nicht. Füge deine Links hier einzeln hinzu.', 'Traer los enlaces no funciona ahora mismo. Añádelos aquí, uno a uno.'],
        impLimit: ['That was a lot of tries. Try again in an hour, or add your links here, one at a time.', 'Das waren viele Versuche. Versuch es in einer Stunde noch einmal oder füge deine Links hier einzeln hinzu.', 'Han sido muchos intentos. Prueba en una hora o añade tus enlaces aquí, uno a uno.'],
        foundQ: ['I found this. Add it to your page?', 'Das habe ich gefunden. Auf deine Seite damit?', 'He encontrado esto. ¿Lo añado a tu página?'],
        foundS: ['Take the tick away from anything you do not want.', 'Nimm den Haken bei allem weg, was du nicht willst.', 'Quita la marca de lo que no quieras.'],
        foundAdd: ['Add these to my page', 'Auf meine Seite damit', 'Añadir a mi página'],
        /* 25 Dec 2026: the pictures of the ticked links come over into our storage; one calm line while that runs */
        picsOver: ['Bringing your pictures over…', 'Deine Bilder kommen mit…', 'Trayendo tus imágenes…'],
        foundNone: ['Add none of them', 'Nichts davon hinzufügen', 'No añadir nada'],
        foundTick: ['Add {t}', '{t} hinzufügen', 'Añadir {t}'],
        foundMore: ['{n} more links did not fit. A page holds 24.', '{n} weitere Links passen nicht mehr. Eine Seite fasst 24.', '{n} enlaces más no caben. Una página admite 24.'],
        asBio: ['Your sentence', 'Dein Satz', 'Tu frase'],
        asMail: ['Your e-mail for “Contact”', 'Deine E-Mail für „Kontakt“', 'Tu correo para «Contacto»'],
        asLegal: ['Your Impressum, at the bottom of your page', 'Dein Impressum, ganz unten auf deiner Seite', 'Tu aviso legal, al final de tu página'],
        asPrivacy: ['Your privacy link, at the bottom of your page', 'Dein Datenschutz-Link, ganz unten auf deiner Seite', 'Tu enlace de privacidad, al final de tu página'],
        asSocial: ['A channel tile on your page', 'Eine Kanal-Kachel auf deiner Seite', 'Una casilla de canal en tu página'],
        asAd: ['Marked “Ad”, because you earn with it', 'Als „Anzeige“ markiert, weil du damit verdienst', 'Marcado «Anuncio», porque ganas con él'],
        asDup: ['You already have this one.', 'Den hast du schon.', 'Este ya lo tienes.'],
        /* step 2 */
        addQ: ['Add a link', 'Füge einen Link hinzu', 'Añade un enlace'],
        addQ2: ['Anything else to add?', 'Noch etwas hinzufügen?', '¿Algo más que añadir?'],
        addS: ['Instagram, your shop, a newsletter: anything.', 'Instagram, dein Shop, ein Newsletter: alles geht.', 'Instagram, tu tienda, un boletín: lo que quieras.'],
        addHave: ['You have {n} links.', 'Du hast {n} Links.', 'Tienes {n} enlaces.'],
        addHave1: ['You have 1 link.', 'Du hast 1 Link.', 'Tienes 1 enlace.'],
        addL: ['Paste a link', 'Link einfügen', 'Pega un enlace'],
        addP: ['instagram.com/yourname', 'instagram.com/deinname', 'instagram.com/tunombre'],
        addBtn: ['Add this link', 'Diesen Link hinzufügen', 'Añadir este enlace'],
        addMailBtn: ['Add this e-mail', 'Diese E-Mail hinzufügen', 'Añadir este correo'],
        addTitleL: ['What it says on the button', 'Was auf dem Knopf steht', 'Lo que dice el botón'],
        addNeed: ['Paste a link first.', 'Füge zuerst einen Link ein.', 'Pega primero un enlace.'],
        addBad: ['That is not a link I can use. It looks like instagram.com/yourname.', 'Diesen Link kann ich nicht nehmen. Er sieht so aus: instagram.com/deinname.', 'No puedo usar ese enlace. Se ve así: instagram.com/tunombre.'],
        addFull: ['You have 24 links. Remove one to add another.', 'Du hast 24 Links. Entferne einen, um einen neuen hinzuzufügen.', 'Tienes 24 enlaces. Quita uno para añadir otro.'],
        added: ['Added', 'Hinzugefügt', 'Añadido'],
        codeQ: ['Do you have a discount code for your followers?', 'Hast du einen Rabattcode für deine Follower?', '¿Tienes un código de descuento para tus seguidores?'],
        codeS: ['People tap it to copy it.', 'Leute tippen darauf, um ihn zu kopieren.', 'La gente lo toca para copiarlo.'],
        code2Q: ['Which shop, and what is the code?', 'Welcher Shop, und wie heißt der Code?', '¿Qué tienda y cuál es el código?'],
        code2More: ['Add another code', 'Noch einen Code hinzufügen', 'Añadir otro código'],
        cBrand: ['Shop', 'Shop', 'Tienda'],
        cBrandP: ['Knife shop', 'Messerladen', 'Tienda de cuchillos'],
        cCode: ['Code', 'Code', 'Código'],
        cCodeP: ['LENA10', 'LENA10', 'LENA10'],
        cNote: ['What people get', 'Was man bekommt', 'Qué recibe la gente'],
        cNoteP: ['10 % off', '10 % Rabatt', '10 % de descuento'],
        cUrl: ['Link to the shop', 'Link zum Shop', 'Enlace a la tienda'],
        codeAdd: ['Add this code', 'Diesen Code hinzufügen', 'Añadir este código'],
        codeNeed: ['Type the shop and the code.', 'Tippe den Shop und den Code ein.', 'Escribe la tienda y el código.'],
        codesFull: ['You have 8 codes. Remove one to add another.', 'Du hast 8 Codes. Entferne einen, um einen neuen hinzuzufügen.', 'Tienes 8 códigos. Quita uno para añadir otro.'],
        /* step 3 */
        bioQ: ['One sentence about you', 'Ein Satz über dich', 'Una frase sobre ti'],
        bioS: ['Tap an example or write your own.', 'Tippe auf ein Beispiel oder schreib deinen eigenen.', 'Toca un ejemplo o escribe la tuya.'],
        bioL: ['Your sentence', 'Dein Satz', 'Tu frase'],
        bioEx1: ['Low-carb dinners in 20 minutes.', 'Low-Carb-Abendessen in 20 Minuten.', 'Cenas bajas en carbohidratos en 20 minutos.'],
        bioEx2: ['Family food that keeps you full.', 'Familienessen, das lange satt macht.', 'Comida familiar que sacia de verdad.'],
        bioEx3: ['I cook what I eat. No diet talk.', 'Ich koche, was ich selbst esse. Ohne Diät-Gerede.', 'Cocino lo que como. Sin hablar de dietas.'],
        bioExA: ['Use this sentence: {t}', 'Diesen Satz nehmen: {t}', 'Usar esta frase: {t}'],
        /* step 4 */
        earnQ: ['Do you earn money with your page?', 'Verdienst du mit deiner Seite Geld?', '¿Ganas dinero con tu página?'],
        earnS: ['Ads, links to shops, brand deals.', 'Werbung, Links zu Shops, Kooperationen.', 'Anuncios, enlaces a tiendas, colaboraciones.'],
        earnNoS: ['Then you need no Impressum.', 'Dann brauchst du kein Impressum.', 'Entonces no necesitas aviso legal.'],
        earnYesS: ['Then your page needs an Impressum.', 'Dann braucht deine Seite ein Impressum.', 'Entonces tu página necesita un aviso legal.'],
        hasQ: ['Do you already have an Impressum?', 'Hast du schon ein Impressum?', '¿Ya tienes un aviso legal (Impressum)?'],
        hasS: ['It says who runs the page. German law asks for it when you earn money. This is not legal advice.', 'Es sagt, wer die Seite betreibt. Das deutsche Recht verlangt es, wenn du Geld verdienst. Das ist keine Rechtsberatung.', 'Dice quién lleva la página. La ley alemana lo pide cuando ganas dinero. Esto no es asesoría legal.'],
        hasLink: ['Yes, I will paste its link', 'Ja, ich füge den Link ein', 'Sí, pego su enlace'],
        hasMake: ['No, make one for me', 'Nein, mach eins für mich', 'No, créame uno'],
        impLQ: ['Paste the link to your Impressum', 'Füge den Link zu deinem Impressum ein', 'Pega el enlace de tu aviso legal'],
        impLL: ['Link to your Impressum', 'Link zu deinem Impressum', 'Enlace a tu aviso legal'],
        impLP: ['yourwebsite.com/impressum', 'deinewebsite.de/impressum', 'tuweb.com/aviso-legal'],
        gNameQ: ['What is your full name?', 'Wie heißt du mit vollem Namen?', '¿Cuál es tu nombre completo?'],
        gNameS: ['Your real first and last name. The law asks for it.', 'Dein echter Vor- und Nachname. Das Gesetz verlangt ihn.', 'Tu nombre y apellido reales. La ley lo pide.'],
        gNameL: ['First and last name', 'Vor- und Nachname', 'Nombre y apellido'],
        gStreetQ: ['Where can letters reach you?', 'Wo erreicht dich Post?', '¿Dónde te llegan las cartas?'],
        gStreetL: ['Street and number', 'Straße und Hausnummer', 'Calle y número'],
        gCoL: ['c/o, only with an address service', 'c/o, nur mit Adress-Service', 'c/o, solo con servicio de dirección'],
        gCoS: ['Home address private? An address service is allowed. Type its address here.', 'Wohnadresse privat halten? Ein Adress-Service ist erlaubt. Tippe hier dessen Adresse ein.', '¿Dirección privada? Un servicio de dirección está permitido. Escribe aquí su dirección.'],
        gCityQ: ['Postcode and city', 'Postleitzahl und Ort', 'Código postal y ciudad'],
        gZipL: ['Postcode', 'PLZ', 'Código postal'],
        gCityL: ['City', 'Ort', 'Ciudad'],
        gMailQ: ['Which e-mail belongs on your Impressum?', 'Welche E-Mail gehört in dein Impressum?', '¿Qué correo va en tu aviso legal?'],
        gMailS: ['People must be able to reach you fast.', 'Man muss dich schnell erreichen können.', 'La gente debe poder contactarte rápido.'],
        gMailL: ['E-mail', 'E-Mail', 'Correo'],
        gMailP: ['you@example.com', 'du@example.com', 'tu@example.com'],
        gVatQ: ['Do you charge VAT?', 'Berechnest du Umsatzsteuer?', '¿Cobras IVA?'],
        gVatSmall: ['No, I am a small business', 'Nein, ich bin Kleinunternehmer', 'No, soy pequeño empresario'],
        gVatSmallS: ['Kleinunternehmer, § 19 UStG', 'nach § 19 UStG', 'Kleinunternehmer, § 19 UStG'],
        gVatYes: ['Yes, I have a VAT ID', 'Ja, ich habe eine Umsatzsteuer-ID', 'Sí, tengo NIF-IVA'],
        gVatUnsure: ['I am not sure', 'Ich bin nicht sicher', 'No estoy seguro'],
        gVatUnsureS: ['Then nothing about VAT is printed.', 'Dann steht nichts zur Umsatzsteuer drin.', 'Entonces no se imprime nada sobre el IVA.'],
        gVatIdQ: ['What is your VAT ID?', 'Wie lautet deine Umsatzsteuer-ID?', '¿Cuál es tu NIF-IVA?'],
        gVatIdL: ['VAT ID', 'Umsatzsteuer-ID', 'NIF-IVA'],
        gVatIdP: ['DE123456789', 'DE123456789', 'DE123456789'],
        /* step 5 */
        doneQ: ['This is your page', 'Das ist deine Seite', 'Esta es tu página'],
        doneSave: ['Save and show my page', 'Speichern und meine Seite zeigen', 'Guardar y ver mi página'],
        doneChange: ['Change something', 'Etwas ändern', 'Cambiar algo'],
        doneEmpty: ['Nothing on it yet. You can add things any time.', 'Noch nichts drauf. Du kannst jederzeit etwas hinzufügen.', 'Aún no hay nada. Puedes añadir cosas cuando quieras.'],
        donePrev: ['How visitors see your page', 'So sehen Besucher deine Seite', 'Así ven tu página los visitantes'],
        doneHalf: ['Your Impressum is not finished, so it is not shown yet.', 'Dein Impressum ist nicht fertig, deshalb wird es noch nicht gezeigt.', 'Tu aviso legal no está terminado, así que aún no se muestra.'],
        privLine: ['Your page is private. Only members see it.', 'Deine Seite ist privat. Nur Mitglieder sehen sie.', 'Tu página es privada. Solo la ven los miembros.'],
        privSw: ['Let everyone see my page', 'Alle dürfen meine Seite sehen', 'Que todos vean mi página'],
        privWhere: ['Your page is private. To open it for everyone: Edit profile, “Who can see my page”.', 'Deine Seite ist privat. Für alle öffnen: Profil bearbeiten, „Wer meine Seite sieht“.', 'Tu página es privada. Para abrirla a todos: Editar perfil, «Quién ve mi página».'],
        /* the list: the profile's one home (24 Dec 2026, "one profile editor") */
        listQ: ['Your profile', 'Dein Profil', 'Tu perfil'],
        gSee: ['What people see', 'Was andere sehen', 'Lo que ven los demás'],
        gAbout: ['About you', 'Über dich', 'Sobre ti'],
        gWho: ['Who sees what', 'Wer was sieht', 'Quién ve qué'],
        rMe: ['Photo and name', 'Foto und Name', 'Foto y nombre'],
        rNoName: ['Add your name', 'Namen hinzufügen', 'Añade tu nombre'],
        rExtras: ['Codes, e-mail, Impressum', 'Codes, E-Mail, Impressum', 'Códigos, correo, aviso legal'],
        extrasS: ['For people who earn with their page.', 'Für alle, die mit ihrer Seite verdienen.', 'Para quien gana dinero con su página.'],
        ctaS: ['Your page has no links yet.', 'Deine Seite hat noch keine Links.', 'Tu página aún no tiene enlaces.'],
        rPageErr: ['Your links did not load', 'Deine Links haben nicht geladen', 'Tus enlaces no cargaron'],
        rBday: ['Birthday', 'Geburtstag', 'Cumpleaños'],
        rNotSet: ['Not set', 'Nicht angegeben', 'Sin indicar'],
        rGoals: ['Goals', 'Ziele', 'Objetivos'],
        rType: ['Personality type', 'Persönlichkeitstyp', 'Tipo de personalidad'],
        rHealth: ['Health notes', 'Gesundheitsnotizen', 'Notas de salud'],
        rHealthS: ['Only on this phone', 'Nur auf diesem Handy', 'Solo en este móvil'],
        rPub: ['Who can see my page', 'Wer meine Seite sieht', 'Quién ve mi página'],
        rPubOn: ['Everyone', 'Alle', 'Todos'],
        rPubOff: ['Only members', 'Nur Mitglieder', 'Solo miembros'],
        rWeight: ['Weight in Community', 'Gewicht in der Community', 'Peso en la Comunidad'],
        rWeightNone: ['Add your weight first', 'Erst Gewicht eintragen', 'Añade antes tu peso'],
        rOn: ['On', 'An', 'Sí'],
        rOff: ['Off', 'Aus', 'No'],
        rSettings: ['Settings', 'Einstellungen', 'Ajustes'],
        rSettingsS: ['Privacy, quiet hours, account', 'Privatsphäre, Ruhezeiten, Konto', 'Privacidad, horas de silencio, cuenta'],
        /* the profile's small screens (the sections of the old Edit profile form) */
        meQ: ['Your photo and name', 'Dein Foto und dein Name', 'Tu foto y tu nombre'],
        mePhoto: ['Change photo', 'Foto ändern', 'Cambiar foto'],
        mePhotoAdd: ['Add a photo', 'Foto hinzufügen', 'Añadir una foto'],
        mePhotoRm: ['Remove photo', 'Foto entfernen', 'Quitar foto'],
        mePhotoGone: ['Photo removed', 'Foto entfernt', 'Foto quitada'],
        meName: ['Name', 'Name', 'Nombre'],
        meNameP: ['Your first name', 'Dein Vorname', 'Tu nombre'],
        bdayQ: ['When is your birthday?', 'Wann hast du Geburtstag?', '¿Cuándo es tu cumpleaños?'],
        bdayS: ['It shows on your profile with your age and sign.', 'Er steht mit Alter und Sternzeichen auf deinem Profil.', 'Aparece en tu perfil con tu edad y tu signo.'],
        bdaySignNone: ['Add your birthday to see your star sign', 'Trag deinen Geburtstag ein, um dein Sternzeichen zu sehen', 'Añade tu cumpleaños para ver tu signo'],
        goalsQ: ['What are your goals?', 'Was sind deine Ziele?', '¿Cuáles son tus objetivos?'],
        goalsS: ['Tap all that fit.', 'Tippe auf alles, was passt.', 'Toca todo lo que encaje.'],
        healthQ: ['Anything we should look out for?', 'Worauf sollen wir achten?', '¿Algo que debamos tener en cuenta?'],
        healthS: ['Optional. It only changes your tips.', 'Freiwillig. Es ändert nur deine Tipps.', 'Opcional. Solo cambia tus consejos.'],
        healthHint: ['Stays on this phone. A note for you, not medical advice.', 'Bleibt auf diesem Handy. Eine Notiz für dich, keine medizinische Beratung.', 'Se queda en este móvil. Es una nota para ti, no un consejo médico.'],
        healthNone: ['None of these', 'Nichts davon', 'Nada de esto'],
        ownL: ['Your own', 'Eigenes', 'Lo tuyo'],
        typeQ: ['Your personality type', 'Dein Persönlichkeitstyp', 'Tu tipo de personalidad'],
        typeS: ['Shown on your profile, so people who tick like you find you. Optional.', 'Steht auf deinem Profil, damit dich Leute finden, die ticken wie du. Freiwillig.', 'Aparece en tu perfil para que te encuentre gente como tú. Opcional.'],
        typeRm: ['Remove it', 'Entfernen', 'Quitarlo'],
        weightQ: ['Show your weight in Community?', 'Dein Gewicht in der Community zeigen?', '¿Mostrar tu peso en la Comunidad?'],
        weightS: ['Optional. Off until you switch it on.', 'Freiwillig. Aus, bis du es einschaltest.', 'Opcional. Desactivado hasta que lo actives.'],
        weightSw: ['Show my weight in Community', 'Mein Gewicht in der Community zeigen', 'Mostrar mi peso en la Comunidad'],
        weightOn: ['On · others see it next to your name', 'An · andere sehen es neben deinem Namen', 'Sí · los demás lo ven junto a tu nombre'],
        weightOff: ['Off · only you see it', 'Aus · nur du siehst es', 'No · solo tú lo ves'],
        weightNeed: ['Add your weight in Profile first', 'Trag zuerst dein Gewicht im Profil ein', 'Añade primero tu peso en el Perfil'],
        weightAdd: ['Add my weight', 'Mein Gewicht eintragen', 'Añadir mi peso'],
        pubQ: ['Who can see your page?', 'Wer kann deine Seite sehen?', '¿Quién puede ver tu página?'],
        pubOnS: ['Everyone with your link sees your page.', 'Alle mit deinem Link sehen deine Seite.', 'Todos los que tengan tu enlace ven tu página.'],
        pubOffS: ['Off · only members see you', 'Aus · nur Mitglieder sehen dich', 'Desactivada · solo los miembros te ven'],
        /* "Change something" at the end of the guide, and the rows the list shares with it */
        homeS: ['Tap what you want to change.', 'Tippe auf das, was du ändern willst.', 'Toca lo que quieras cambiar.'],
        hBio: ['Your sentence', 'Dein Satz', 'Tu frase'],
        hLinks: ['Your links ({n})', 'Deine Links ({n})', 'Tus enlaces ({n})'],
        hCodes: ['Your codes', 'Deine Codes', 'Tus códigos'],
        hMail: ['Contact e-mail', 'Kontakt-E-Mail', 'Correo de contacto'],
        hLegal: ['Impressum', 'Impressum', 'Aviso legal'],
        hNone: ['Not added yet', 'Noch nicht hinzugefügt', 'Aún sin añadir'],
        hLegalForm: ['Made here, with your name', 'Hier erstellt, mit deinem Namen', 'Creado aquí, con tu nombre'],
        hImport: ['Bring links over from Linktree', 'Links von Linktree rüberholen', 'Traer enlaces de Linktree'],
        hImportS: ['Or from Beacons', 'Oder von Beacons', 'O de Beacons'],
        hSee: ['See my page', 'Meine Seite ansehen', 'Ver mi página'],
        linksQ: ['Your links', 'Deine Links', 'Tus enlaces'],
        /* 24 Dec 2026 (night): the page is one bento box, the first link is its one big tile */
        linksS: ['The first one is shown big on your page. The others follow in this order.', 'Der erste steht groß auf deiner Seite. Die anderen folgen in dieser Reihenfolge.', 'El primero sale en grande en tu página. Los demás siguen en este orden.'],
        linksNone: ['No links yet. Add your first one.', 'Noch keine Links. Füge deinen ersten hinzu.', 'Aún no hay enlaces. Añade el primero.'],
        linksIcons: ['Your channels', 'Deine Kanäle', 'Tus canales'],
        addA: ['Add a link', 'Link hinzufügen', 'Añadir un enlace'],
        up: ['Move {t} up', '{t} nach oben', 'Subir {t}'],
        down: ['Move {t} down', '{t} nach unten', 'Bajar {t}'],
        remove: ['Remove', 'Entfernen', 'Quitar'],
        removeA: ['Remove {t}', '{t} entfernen', 'Quitar {t}'],
        removed: ['Removed.', 'Entfernt.', 'Quitado.'],
        undo: ['Undo', 'Rückgängig', 'Deshacer'],
        change: ['Change {t}', '{t} ändern', 'Cambiar {t}'],
        linkQ: ['Change this link', 'Diesen Link ändern', 'Cambiar este enlace'],
        lTitle: ['What it says on the button', 'Was auf dem Knopf steht', 'Lo que dice el botón'],
        lUrl: ['Link', 'Link', 'Enlace'],
        more: ['More', 'Mehr', 'Más'],
        less: ['Less', 'Weniger', 'Menos'],
        lSub: ['Second line', 'Zweite Zeile', 'Segunda línea'],
        lSubP: ['Podcast · every Friday', 'Podcast · jeden Freitag', 'Pódcast · cada viernes'],
        lPic: ['Picture', 'Bild', 'Imagen'],
        picAuto: ['The symbol', 'Das Symbol', 'El símbolo'],
        /* 25 Dec 2026 (Emmanuel: "We call it recipe"): the photos are the person's shared recipes */
        picMeal: ['Use this recipe photo', 'Dieses Rezeptfoto nehmen', 'Usar esta foto de receta'],
        /* 25 Dec 2026, "every tile can have a picture": ONE row "Picture" with three choices, and the small label of the big link */
        picFile: ['Choose a photo', 'Foto auswählen', 'Elegir una foto'],
        picRecipe: ['One of my recipes', 'Eins meiner Rezepte', 'Una de mis recetas'],
        picNone: ['No picture', 'Kein Bild', 'Sin imagen'],
        picIsOwn: ['Your own photo is on this link.', 'Dein eigenes Foto ist auf diesem Link.', 'Tu propia foto está en este enlace.'],
        picIsRecipe: ['A photo from your recipes is on this link.', 'Ein Foto aus deinen Rezepten ist auf diesem Link.', 'Una foto de tus recetas está en este enlace.'],
        picIsNone: ['No picture: the symbol is shown.', 'Kein Bild: Das Symbol wird gezeigt.', 'Sin imagen: se muestra el símbolo.'],
        /* 25 Dec 2026 ("our own design for network tiles"): a network's tile on the page shows its symbol, never a photo; the picture of
           one of its channels shows where it tells channels apart, in the box that opens when the network has several */
        picNet: ['On your page {s} shows its symbol. A picture shows when {s} opens with several channels.', 'Auf deiner Seite zeigt {s} sein Symbol. Ein Bild erscheint, wenn {s} mit mehreren Kanälen aufgeht.', 'En tu página {s} muestra su símbolo. Una imagen aparece cuando {s} se abre con varios canales.'],
        picWhich: ['Which recipe photo?', 'Welches Rezeptfoto?', '¿Qué foto de receta?'],
        picNoRecipes: ['You have not shared a recipe with a photo yet. Choose a photo instead.', 'Du hast noch kein Rezept mit Foto geteilt. Wähl stattdessen ein Foto aus.', 'Aún no has compartido una receta con foto. Elige una foto.'],
        picUp: ['Uploading your photo…', 'Foto wird hochgeladen…', 'Subiendo tu foto…'],
        picDone: ['Photo added. Save to keep it.', 'Foto hinzugefügt. Speichern, damit es bleibt.', 'Foto añadida. Guarda para conservarla.'],
        picRetry: ['Try again', 'Noch einmal versuchen', 'Intentar de nuevo'],
        e_picType: ['That is not a picture. Please choose a photo.', 'Das ist kein Bild. Bitte wähl ein Foto aus.', 'Eso no es una imagen. Elige una foto.'],
        e_picBig: ['This photo is too big. Please choose a smaller one.', 'Dieses Foto ist zu groß. Bitte wähl ein kleineres aus.', 'Esta foto es demasiado grande. Elige una más pequeña.'],
        e_picNet: ['No connection. Check your internet and try again.', 'Keine Verbindung. Prüf dein Internet und versuch es noch einmal.', 'Sin conexión. Revisa tu internet e inténtalo de nuevo.'],
        e_picUp: ['The photo did not upload. Please try again.', 'Das Foto wurde nicht hochgeladen. Bitte versuch es noch einmal.', 'La foto no se subió. Inténtalo de nuevo.'],
        lTag: ['Small label', 'Kleines Etikett', 'Etiqueta pequeña'],
        lTagP: ['My brand', 'Meine Marke', 'Mi marca'],
        lTagS: ['Shown on your big link', 'Steht auf deinem großen Link', 'Se muestra en tu enlace grande'],
        adSw: ['This is advertising', 'Das ist Werbung', 'Esto es publicidad'],
        adS: ['Shows “Ad”. Needed when you earn money with the link.', 'Zeigt „Anzeige“. Nötig, wenn du mit dem Link Geld verdienst.', 'Muestra «Anuncio». Necesario si ganas dinero con el enlace.'],
        /* 25 Dec 2026, "a link can open like a box": what is inside a link. One row on "Change this link", one small screen with
           the things, one sheet for a thing (Name, Link, the same Picture row, More: second line and Ad). */
        inRow: ['What is inside? (optional)', 'Was ist drin? (freiwillig)', '¿Qué hay dentro? (opcional)'],
        inQ: ['What is inside?', 'Was ist drin?', '¿Qué hay dentro?'],
        inS: ['For example your shop and your best product. People tap the link and see them.', 'Zum Beispiel dein Shop und dein bestes Produkt. Wer auf den Link tippt, sieht sie.', 'Por ejemplo tu tienda y tu mejor producto. Quien toca el enlace los ve.'],
        inNone: ['Nothing yet', 'Noch nichts', 'Nada aún'],
        inN: ['{n} inside', '{n} drin', '{n} dentro'],
        inAdd: ['Add something', 'Etwas hinzufügen', 'Añadir algo'],
        inFull: ['A link holds 6 things. Remove one to add another.', 'In einen Link passen 6 Dinge. Entferne eins, um ein neues hinzuzufügen.', 'En un enlace caben 6 cosas. Quita una para añadir otra.'],
        inPageFull: ['Your page holds 24 things inside links. Remove one to add another.', 'Auf deine Seite passen 24 Dinge in Links. Entferne eins, um ein neues hinzuzufügen.', 'En tu página caben 24 cosas dentro de enlaces. Quita una para añadir otra.'],
        inSee: ['People see these when they tap {t}.', 'Das sieht man, wenn man auf {t} tippt.', 'Esto se ve al tocar {t}.'],
        inFirst: ['People see these when they tap {t}. The first three show on its tile.', 'Das sieht man, wenn man auf {t} tippt. Die ersten drei stehen auf der Kachel.', 'Esto se ve al tocar {t}. Las tres primeras salen en su ficha.'],
        thingAddQ: ['Add something', 'Etwas hinzufügen', 'Añadir algo'],
        thingQ: ['Change this', 'Das hier ändern', 'Cambiar esto'],
        inName: ['Name', 'Name', 'Nombre'],
        inNameP: ['Shop', 'Shop', 'Tienda'],
        inLinkP: ['https://your-shop.com', 'https://dein-shop.de', 'https://tu-tienda.com'],
        inSubP: ['Best seller', 'Am beliebtesten', 'Lo más vendido'],
        inAskRm: ['Remove {t}?', '{t} entfernen?', '¿Quitar {t}?'],
        inKeep: ['Keep', 'Behalten', 'Conservar'],
        inBring: ['Bring them over from Linktree', 'Von Linktree rüberholen', 'Traerlas de Linktree'],
        inFoundQ: ['I found this. What goes inside?', 'Das habe ich gefunden. Was kommt rein?', 'He encontrado esto. ¿Qué va dentro?'],
        inFoundS: ['Tick what belongs inside {t}. {n} more fit.', 'Hake an, was in {t} gehört. {n} passen noch rein.', 'Marca lo que va dentro de {t}. Caben {n} más.'],
        inFoundS1: ['Tick what belongs inside {t}. 1 more fits.', 'Hake an, was in {t} gehört. 1 passt noch rein.', 'Marca lo que va dentro de {t}. Cabe 1 más.'],
        inFoundAdd: ['Put these inside', 'Das kommt rein', 'Poner esto dentro'],
        inFoundNone: ['Put none of them inside', 'Nichts davon', 'No poner nada'],
        inFoundFull: ['That is all that fits. Take a tick away first.', 'Mehr passt nicht rein. Nimm erst einen Haken weg.', 'No cabe más. Quita antes una marca.'],
        inFoundTick: ['Put {t} inside', '{t} kommt rein', 'Poner {t} dentro'],
        inFoundNothing: ['Nothing new on that page to put inside.', 'Auf der Seite ist nichts Neues zum Reinlegen.', 'En esa página no hay nada nuevo que poner dentro.'],
        toTop: ['Move to the top', 'Ganz nach oben', 'Mover arriba del todo'],   /* = the first link, the one big tile of the page */
        toTopS: ['The first link is shown big on your page.', 'Der erste Link steht groß auf deiner Seite.', 'El primer enlace sale en grande en tu página.'],
        isTopS: ['This is your first link: it is shown big on your page.', 'Das ist dein erster Link: Er steht groß auf deiner Seite.', 'Este es tu primer enlace: sale en grande en tu página.'],
        codesQ: ['Your codes', 'Deine Codes', 'Tus códigos'],
        codesNone: ['No codes yet.', 'Noch keine Codes.', 'Aún no hay códigos.'],
        codeA: ['Add a code', 'Code hinzufügen', 'Añadir un código'],
        mailQ: ['Where can people write to you?', 'Wohin kann man dir schreiben?', '¿Dónde te pueden escribir?'],
        mailS: ['Shows as a “Contact” tile on your page.', 'Erscheint als Kachel „Kontakt“ auf deiner Seite.', 'Aparece como casilla «Contacto» en tu página.'],
        mailShow: ['Show the address itself, not only “Contact”', 'Die Adresse selbst zeigen, nicht nur „Kontakt“', 'Mostrar la dirección, no solo «Contacto»'],
        impQ: ['Your Impressum', 'Dein Impressum', 'Tu aviso legal'],
        impIsLink: ['It opens your own Impressum:', 'Es öffnet dein eigenes Impressum:', 'Abre tu propio aviso legal:'],
        impIsForm: ['Made here from your answers.', 'Hier aus deinen Antworten erstellt.', 'Creado aquí con tus respuestas.'],
        impChange: ['Start again', 'Neu ausfüllen', 'Empezar de nuevo'],
        impSee: ['See my Impressum', 'Mein Impressum ansehen', 'Ver mi aviso legal'],
        impRemove: ['Remove my Impressum', 'Mein Impressum entfernen', 'Quitar mi aviso legal'],
        gStage: ['Stage name', 'Künstlername', 'Nombre artístico'],
        gCountry: ['Country', 'Land', 'País'],
        gPhone: ['Phone', 'Telefon', 'Teléfono'],
        gResp: ['Responsible for the content', 'Verantwortlich für den Inhalt', 'Responsable del contenido'],
        gPriv: ['Link to your privacy policy', 'Link zu deiner Datenschutzerklärung', 'Enlace a tu política de privacidad'],
        gMailShow: ['Show my e-mail on the Impressum', 'Meine E-Mail im Impressum zeigen', 'Mostrar mi correo en el aviso legal'],
        /* errors, in words at the field */
        e_bdayChk: ['Check your birthday.', 'Prüf deinen Geburtstag.', 'Revisa tu cumpleaños.'],
        e_bdayNeed: ['Your birthday is needed.', 'Dein Geburtstag wird gebraucht.', 'Hace falta tu cumpleaños.'],
        e_ownFull: ['That\'s six already. Remove one to add another.', 'Das sind schon sechs. Entferne einen, um einen neuen hinzuzufügen.', 'Ya hay seis. Quita uno para añadir otro.'],
        e_url: ['That is not a link I can use. It looks like https://example.com', 'Diesen Link kann ich nicht nehmen. Er sieht so aus: https://example.com', 'No puedo usar ese enlace. Se ve así: https://example.com'],
        e_mail: ['That does not look like an e-mail address.', 'Das sieht nicht wie eine E-Mail-Adresse aus.', 'Eso no parece una dirección de correo.'],
        e_need: ['Please fill this in.', 'Bitte füll das aus.', 'Rellena este campo.'],
        e_long: ['That is too long. Please shorten it.', 'Das ist zu lang. Bitte kürze es.', 'Es demasiado largo. Acórtalo.'],
        e_many: ['Too many. Please remove some.', 'Zu viele. Bitte entferne ein paar.', 'Demasiados. Quita algunos.'],
        e_photo: ['Please choose one of your own pictures.', 'Bitte wähl eines deiner eigenen Bilder.', 'Elige una de tus propias imágenes.'],
        e_other: ['Something here is not right. Please check it.', 'Hier stimmt etwas nicht. Bitte prüf es.', 'Algo no está bien aquí. Revísalo.'],
        e_notallowed: ['Your account cannot have a public page.', 'Dein Konto kann keine öffentliche Seite haben.', 'Tu cuenta no puede tener una página pública.']
    };
    const SRC_NAME = { linktree: 'Linktree', beacons: 'Beacons' };
    const t = (k, l, v) => K.t(k, l, v, TX);

    /* ---------------- the automatic sorting ---------------- */
    const clone = o => JSON.parse(JSON.stringify(o == null ? {} : o));
    /* text cut to n characters, at a word where there is one */
    function cut(s, n) {
        s = K.txt(String(s == null ? '' : s)); const a = Array.from(s); if (a.length <= n) return s;
        const c = a.slice(0, n).join(''), i = c.lastIndexOf(' ');
        return (i > n * 0.6 ? c.slice(0, i) : c).trim();
    }
    const LEGAL_RE = /(^|[^a-z])(impressum|imprint|legal[\s_-]?notice|site[\s_-]?notice|aviso[\s_-]?legal|anbieterkennzeichnung)([^a-z]|$)/i;
    const PRIV_RE = /(^|[^a-z])(privacy|datenschutz|datenschutzerkl(ä|ae)rung|privacidad|data[\s_-]?protection)([^a-z]|$)/i;
    /* an address or a title that means "I earn with this": a shop host, a referral or affiliate address, a title that says so */
    const AFF_URL = /[?&](ref|referral|tag|aff|aff_id|affiliate|partner|coupon|promo|rfsn|sca_ref|irclickid|awc|utm_medium=affiliate)=|\/(ref|aff|invite|referral|partner)\/|^https:\/\/(www\.)?amzn\.(to|eu)\//i;
    const AFF_TITLE = /(^|[^a-z])(affiliate|referral|rabatt|rabattcode|discount|gutschein|coupon|cup[oó]n|descuento|bonus|werbung|anzeige|sponsored|gesponsert|patrocinado)([^a-z]|$)|%\s?(off|rabatt)/i;
    const KIND_TITLE = [[/(^|[^a-z])(podcast|p[oó]dcast)([^a-z]|$)/i, 'podcast'], [/(^|[^a-z])(newsletter|bolet[ií]n)([^a-z]|$)/i, 'news'], [/(^|[^a-z])(shop|store|storefront|tienda|laden)([^a-z]|$)/i, 'shop']];
    /* a person's own account on a network: the test lives in page-kit-core.js since 24 Dec 2026 (the page draws by it too) */
    const parts = K.urlParts, profileOf = K.profileOf;
    /* two addresses that lead to the same place */
    const same = (a, b) => { const n = s => String(s || '').toLowerCase().replace(/^https:\/\/(www\.|m\.)?/, '').replace(/[?#].*$/, '').replace(/\/+$/, ''); return !!a && n(a) === n(b); };
    const pathOf = K.pathOf;
    function isLegal(title, u) { return LEGAL_RE.test(String(title || '')) || LEGAL_RE.test(pathOf(u)); }
    function isPrivacy(title, u) { return PRIV_RE.test(String(title || '')) || PRIV_RE.test(pathOf(u)); }
    function isAd(title, u) { const kn = K.known(u); return !!(kn && kn.i === 'shop') || AFF_URL.test(String(u || '')) || AFF_TITLE.test(String(title || '')); }
    function kindOf(title, u) {
        const kn = K.known(u), i = kn ? kn.i : '';
        if (K.KINDS.indexOf(i) >= 0) return i;
        for (const r of KIND_TITLE) if (r[0].test(String(title || ''))) return r[1];
        if (!kn) for (const r of KIND_TITLE) if (r[0].test(pathOf(u))) return r[1];
        return '';
    }
    const KIND_NAME = { podcast: 'Podcast', news: 'Newsletter', shop: 'Shop' };
    const plainTitle = K.plainTitle;

    /* look(raw, kit, o) -> what ONE pasted or imported thing is, without changing anything:
       { as: 'link' | 'social' | 'mail' | 'legal' | 'privacy' | 'dup' | 'bad' | 'full' | 'none', u, t, s, k, ad, net, icon }
       raw: a string (what was pasted) or {t, u, sub} (from an import); o.from: 'paste' | 'import'. */
    function look(raw, kit, o) {
        o = o || {}; const k = kit || {}, item = typeof raw === 'string' ? { u: raw } : raw || {};
        const typed = String(item.u == null ? '' : item.u).trim(); if (!typed) return { as: 'none' };
        const mail = typed.replace(/^mailto:/i, '').replace(/\?.*$/, '').trim();
        if (K.okMail(mail)) return k.contact && k.contact.email === mail ? { as: 'dup', icon: 'mail', t: mail } : { as: 'mail', u: mail, t: mail, icon: 'mail' };
        const u = K.fixUrl(typed); if (!u || !/\.[a-z]{2,24}($|[/?#:])/i.test(u.slice(8))) return { as: 'bad' };
        const given = cut(item.t, K.LIM.title), g = k.legal || {};
        if (isLegal(given, u) && !K.hasLegal(k)) return { as: 'legal', u, t: K.t('imprint', 'de'), icon: 'link' };
        if (isLegal(given, u) && g.mode === 'link' && same(g.url, u)) return { as: 'dup', icon: 'link', t: given || K.suggestTitle(u) };
        if (isPrivacy(given, u) && !g.privacy_url && !isLegal(given, u)) return { as: 'privacy', u, t: given || K.t('privacy', 'en'), icon: 'link' };
        const net = profileOf(u), soc = k.social || {};
        if (net) {
            if (soc[net] && same(soc[net], u) && (o.from !== 'import' || plainTitle(given, net, u))) return { as: 'dup', icon: net, t: K.socialName(net, 'en') };
            if (!soc[net] && (o.from !== 'import' || plainTitle(given, net, u))) return { as: 'social', u, net, icon: net, t: K.socialName(net, 'en') };
        }
        if ((k.links || []).some(x => same(x.u, u))) return { as: 'dup', icon: K.iconOf({ u }), t: given || K.suggestTitle(u) };
        if ((k.links || []).length >= K.LIM.links) return { as: 'full' };
        const kind = kindOf(given + ' ' + K.txt(String(item.sub == null ? '' : item.sub)), u), title = given || (kind && !K.known(u) ? KIND_NAME[kind] : '') || K.suggestTitle(u) || K.hostOf(u), ad = isAd(given, u), s = cut(item.sub, K.LIM.sub);
        const l = { as: 'link', u, t: title, s: s && s !== title ? s : '', k: kind, ad, icon: K.iconOf({ u, k: kind }) };
        return l;
    }
    /* sort(kit, raw, o) -> { kit (a new one, the thing filed where it belongs), as, ... } ; o.t: a title the person typed over the suggestion */
    function sort(kit, raw, o) {
        o = o || {}; const k = clone(kit), r = look(raw, k, o);
        if (r.as === 'mail') { k.contact = Object.assign({}, k.contact, { email: r.u }); }
        else if (r.as === 'legal') { k.legal = Object.assign({}, k.legal && k.legal.privacy_url ? { privacy_url: k.legal.privacy_url } : {}, { mode: 'link', url: r.u }); }
        else if (r.as === 'privacy') { k.legal = Object.assign({ mode: 'none' }, k.legal, { privacy_url: r.u }); }
        else if (r.as === 'social') { k.social = Object.assign({}, k.social); k.social[r.net] = r.u; }
        else if (r.as === 'link') {
            const l = { t: cut(o.t, K.LIM.title) || r.t, u: r.u }; if (r.s) l.s = r.s; if (r.k) l.k = r.k; if (r.ad || isAd(l.t, r.u)) l.ad = true;
            k.links = (k.links || []).concat([l]); r.t = l.t;
        }
        return Object.assign(r, { kit: k });
    }
    /* what an import found, as the tick list: [{ id, as, t, sub, icon, raw }] in the order of the other page. Nothing is filed yet. */
    function found(imp, kit) {
        const out = [], d = imp || {}; let k = clone(kit), n = 0, over = 0;
        const bio = typeof d.bio === 'string' ? cut(d.bio, K.LIM.bio) : '';
        if (bio && !k.bio) out.push({ id: 'bio', as: 'bio', t: bio, icon: 'pen', raw: bio });
        const push = (raw, from, i, pic) => {
            const r = sort(k, raw, { from: 'import' });
            if (r.as === 'full') { over++; return; }
            /* 25 Dec 2026: the same account as a symbol AND as a button with a picture is one thing on our page; its picture is kept for the symbol's tile */
            if (r.as === 'dup' && pic) { const u = K.fixUrl(String(raw.u || '')), e = out.find(x => x.as === 'social' && !x.pic && same(K.fixUrl(String(x.raw.u || '')), u)); if (e) e.pic = pic; }
            if (r.as === 'bad' || r.as === 'dup' || r.as === 'none') return;
            const it = { id: from + i, as: r.as, t: r.as === 'legal' ? 'Impressum' : r.t, sub: r.as === 'link' ? K.hostOf(r.u) : '', ad: !!r.ad, icon: r.icon, raw };
            /* the picture the other page showed on this link: only its ADDRESS, for the one bring-over call (page-guide.js). It is never drawn. */
            if (pic && (r.as === 'link' || r.as === 'social')) it.pic = pic;
            k = r.kit; out.push(it);
        };
        if (typeof d.email === 'string' && d.email) push({ u: String(d.email) }, 'm', n++);
        (Array.isArray(d.social) ? d.social : []).forEach((x, i) => { if (x && typeof x.u === 'string') push({ u: x.u }, 's', i); });
        (Array.isArray(d.links) ? d.links : []).forEach((x, i) => { if (x && typeof x.u === 'string') push({ u: x.u, t: x.t, sub: x.sub }, 'l', i, typeof x.pic === 'string' && x.pic.length <= PIC.url ? x.pic : ''); });
        return { items: out, over };
    }
    /* file the ticked ones: absorb(kit, items, {id: false} for the unticked, pics) -> kit.
       pics (25 Dec 2026): { the other page's picture address: the copy in OUR storage } from picMap(). A link whose picture came
       over carries it as p. A network account that would become that network's symbol stays a link when it brought a picture
       (the symbol has no place for one), so its tile on the page can wear it; K.promote() leaves a link with a picture alone. */
    function absorb(kit, items, off, pics) {
        let k = clone(kit); off = off || {}; pics = pics || {};
        for (const it of items || []) {
            if (off[it.id]) continue;
            if (it.as === 'bio') { if (!k.bio) k.bio = cut(it.raw, K.LIM.bio); continue; }
            const to = it.pic && Object.prototype.hasOwnProperty.call(pics, it.pic) ? pics[it.pic] : '', p = typeof to === 'string' && K.PIC_RE.test(to) ? to : '';
            const r = sort(k, it.raw, { from: 'import' });
            if (p && r.as === 'link') r.kit.links[r.kit.links.length - 1].p = p;
            if (p && r.as === 'social' && (k.links || []).length < K.LIM.links) { k.links = (k.links || []).concat([{ t: cut(it.raw && it.raw.t, K.LIM.title) || r.t, u: r.u, p }]); continue; }
            k = r.kit;
        }
        return k;
    }

    /* ---------------- 25 Dec 2026: a link's own picture (DECISIONS.md "every tile can have a picture") ---------------- */
    /* A photo the person chooses is made small and written new ON THE PHONE before it leaves it: longest side `side` at most
       (never made bigger), JPEG at `q`. While the result is over `max` bytes the next step is tried; when the last one is still
       too big the photo is refused in words. Writing it new also drops where and with which camera it was taken.
       src: the biggest file that is opened at all; ms: how long an upload or the bring-over's picture call may take;
       n: how many pictures one bring-over call may carry (the server's limit); url: the longest address that is sent. */
    const PIC = { side: 800, q: 0.85, max: 400000, src: 25000000, ms: 25000, n: 24, url: 500,
        steps: [[800, 0.85], [800, 0.75], [800, 0.65], [640, 0.7], [480, 0.7]] };
    /* the size a w x h photo is drawn at so its longest side is `side` at most */
    function picFit(w, h, side) {
        w = Math.max(1, Math.round(+w || 0)); h = Math.max(1, Math.round(+h || 0)); const f = Math.min(1, (side || PIC.side) / Math.max(w, h));
        return { w: Math.max(1, Math.round(w * f)), h: Math.max(1, Math.round(h * f)) };
    }
    /* is this file a picture we open? 'ok' | 'type' (not a picture) | 'big' */
    function picKind(file) {
        if (!file || typeof file.type !== 'string' || !/^image\/[a-z0-9.+-]+$/i.test(file.type)) return 'type';
        if (!(file.size > 0)) return 'type';
        return file.size > PIC.src ? 'big' : 'ok';
    }
    /* 20 hex characters from 10 random bytes: the file's name is nothing a person typed and says nothing about the photo */
    const picId = bytes => Array.prototype.map.call(bytes || [], b => ('0' + (b & 255).toString(16)).slice(-2)).join('').slice(0, 20);
    /* where it goes in the bucket `media`: <my member id>/link-<id>.jpg ('' when either part is not what it must be) */
    function picPath(uid, id) { return /^[A-Za-z0-9_-]{6,64}$/.test(String(uid || '')) && /^[a-f0-9]{20}$/.test(String(id || '')) ? uid + '/link-' + id + '.jpg' : ''; }
    /* the address our storage answers for that path; only this exact address may become the link's picture */
    const picIs = (url, uid, path) => { const m = typeof url === 'string' ? K.PIC_RE.exec(url) : null; return !!m && !!uid && m[1] === uid && (!path || url.slice(-path.length - 1) === '/' + path); };
    /* the bring-over: the picture addresses of the TICKED links, each once, at most 24, only those `ok` lets through
       (LowiPageImportCore.picUrl: https, the other service's own picture host, a picture file) */
    function picAsk(items, off, ok) {
        const out = []; off = off || {};
        for (const it of items || []) {
            if (!it || off[it.id] || typeof it.pic !== 'string' || !it.pic) continue;
            const u = typeof ok === 'function' ? ok(it.pic) : ''; if (!u || u !== it.pic || out.indexOf(u) >= 0) continue;
            if (out.length < PIC.n) out.push(u);
        }
        return out;
    }
    /* the answer of that one call -> { map: { from: to }, asked, copied, failed }. Only an answer for an address that was asked,
       and only a `to` in OUR storage and in MY folder, counts; everything else (a `why`, an error, no answer) is "no picture". */
    function picMap(ans, asked, uid) {
        const map = {}; asked = asked || []; let copied = 0;
        const a = ans && ans.ok === true && Array.isArray(ans.pics) ? ans.pics : [];
        for (const x of a) {
            if (!x || typeof x.from !== 'string' || asked.indexOf(x.from) < 0 || Object.prototype.hasOwnProperty.call(map, x.from)) continue;
            if (picIs(x.to, uid)) { map[x.from] = x.to; copied++; }
        }
        return { map, asked: asked.length, copied, failed: asked.length - copied };
    }
    /* the tidy form of a stored page: a link pinned by the old editor moves to the first place and the pin goes; a button that is
       nothing but a network account becomes that network's symbol (K.promote). The page draws it so anyway; the next save stores it. */
    function tidy(kit) {
        const k = clone(kit), a = k.links;
        if (Array.isArray(a)) { const i = a.findIndex(x => x && x.f); if (i > 0) a.unshift(a.splice(i, 1)[0]); a.forEach(x => { if (x) delete x.f; }); }
        return clone(K.promote(k));
    }
    /* before the one Save: an Impressum form that was left half-way is not shown (and nothing is refused because of it) */
    function finish(kit) {
        const k = tidy(kit), g = k.legal;
        if (g && g.mode === 'form' && !(g.name && g.street && g.zip && g.city)) g.mode = 'none';
        if (g && g.mode === 'link' && !g.url) g.mode = 'none';
        if (g && g.vat) delete g.small;
        if (Array.isArray(k.codes)) k.codes = k.codes.filter(c => c && c.brand && c.code);
        return k;
    }
    const halfLegal = kit => { const g = kit && kit.legal; return !!g && g.mode === 'form' && !(g.name && g.street && g.zip && g.city); };
    const moveLink = (kit, i, j) => { const k = clone(kit), a = k.links || []; if (i < 0 || j < 0 || i >= a.length || j >= a.length) return k; const x = a.splice(i, 1)[0]; a.splice(j, 0, x); a.forEach(y => { delete y.f; }); return k; };

    /* ---------------- 25 Dec 2026: what is inside a link (DECISIONS.md "a link can open like a box") ----------------
       A link may hold 1 to 6 things (K.LIM.inside), 24 on the whole page (K.LIM.insideAll); a thing is {t, u, s?, p? | m?, ad?}
       and never holds things itself. page-kit-core.js clean() and the server check the same; these only keep the editor from
       building what would be refused. Every function returns a NEW kit. */
    const insideOf = (kit, i) => { const x = ((kit && kit.links) || [])[i]; return x && Array.isArray(x.c) ? x.c : []; };
    const insideN = kit => ((kit && kit.links) || []).reduce((n, x) => n + (x && Array.isArray(x.c) ? x.c.length : 0), 0);
    /* how many more things link i takes */
    const insideRoom = (kit, i) => Math.max(0, Math.min(K.LIM.inside - insideOf(kit, i).length, K.LIM.insideAll - insideN(kit)));
    /* why "Add something" rests: '' | 'link' (6 in this link) | 'page' (24 on the page) */
    const insideFull = (kit, i) => (insideOf(kit, i).length >= K.LIM.inside ? 'link' : insideN(kit) >= K.LIM.insideAll ? 'page' : '');
    /* a name for a thing whose Name was left empty: the last word of its address when that is a word ("/shop" -> "Shop",
       "/cast-iron-pan" -> "Cast iron pan"); '' for a number, a code or a file */
    function thingName(u) {
        let seg = ''; try { seg = decodeURIComponent(String(pathOf(u) || '').replace(/\/+$/, '').split('/').pop() || ''); } catch (e) { seg = ''; }
        seg = seg.replace(/[-_+]+/g, ' ').trim();
        if (seg.length < 3 || seg.length > 40 || /\d{3,}|[.=&%@]/.test(seg) || !/^[\p{L}\d ]+$/u.test(seg)) return '';
        return seg.charAt(0).toUpperCase() + seg.slice(1);
    }
    /* what a thing's sheet makes of its fields v {t, u, s, ad, p, m}: { thing } or { at, why } (the field to show the reason at).
       A name left empty takes one from the address (a service we know by its name, else thingName, else the site's); o.fresh: a new thing whose address or name says "I earn with this"
       is marked Ad by itself, as "Add a link" does. */
    function thingOf(v, o) {
        v = v || {}; const raw = String(v.u == null ? '' : v.u).trim(), u = K.fixUrl(raw);
        if (!u || !/\.[a-z]{2,24}($|[/?#:])/i.test(u.slice(8))) return { at: 'u', why: raw ? 'e_url' : 'e_need' };
        const t = cut(v.t, K.LIM.title) || cut((K.known(u) ? '' : thingName(u)) || K.suggestTitle(u) || K.hostOf(u), K.LIM.title); if (!t) return { at: 't', why: 'e_need' };
        const th = { t, u }, s = cut(v.s, K.LIM.sub); if (s && s !== t) th.s = s;
        if (v.ad || (o && o.fresh && isAd(t, u))) th.ad = true;
        if (v.p && K.PIC_RE.test(String(v.p))) th.p = v.p; else if (v.m && K.MEAL_RE.test(String(v.m))) th.m = v.m;
        return { thing: th };
    }
    /* put a thing into link i: at place j, or as a new last one when j is not a place (refused, the same kit, when nothing fits) */
    function setThing(kit, i, j, th) {
        const k = clone(kit), x = (k.links || [])[i]; if (!x || !th) return k;
        const c = Array.isArray(x.c) ? x.c : [];
        if (j >= 0 && j < c.length) c[j] = th; else { if (!insideRoom(k, i)) return k; c.push(th); }
        x.c = c; return k;
    }
    function dropThing(kit, i, j) { const k = clone(kit), x = (k.links || [])[i]; if (!x || !Array.isArray(x.c)) return k; x.c.splice(j, 1); if (!x.c.length) delete x.c; return k; }
    function moveIn(kit, i, a, b) { const k = clone(kit), c = insideOf(k, i); if (a < 0 || b < 0 || a >= c.length || b >= c.length) return k; c.splice(b, 0, c.splice(a, 1)[0]); return k; }
    /* the bring-over INTO a link: what the other page has, as a tick list of things. Links and accounts alike are plain things
       here (a symbol has no place inside a link); the link itself, what is inside already and a second copy are left out, and so
       are an e-mail address, an Impressum and a privacy page. The first `room` are ticked, the rest start without a tick.
       -> { items: [{ id, as: 'thing', t, sub, ad, icon, pic, thing }], off: { id: true }, room } */
    function foundIn(imp, kit, i) {
        const out = [], off = {}, d = imp || {}, x = ((kit && kit.links) || [])[i]; if (!x) return { items: out, off, room: 0 };
        const room = insideRoom(kit, i), have = [x.u].concat(insideOf(kit, i).map(y => y.u));
        const push = (raw, id, pic) => {
            const r = look(raw, {}, { from: 'import' }); if (r.as !== 'link' && r.as !== 'social') return;
            if (have.some(h => same(h, r.u))) return; have.push(r.u);
            const given = cut(raw.t, K.LIM.title), th = thingOf({ t: given || r.t, u: r.u, s: r.as === 'link' ? r.s : '', ad: r.as === 'link' && r.ad }, { fresh: true }).thing; if (!th) return;
            const it = { id, as: 'thing', t: th.t, sub: K.hostOf(th.u), ad: !!th.ad, icon: r.icon, thing: th };
            if (pic) it.pic = pic;
            if (out.length >= room) off[id] = true;
            out.push(it);
        };
        (Array.isArray(d.links) ? d.links : []).forEach((y, n) => { if (y && typeof y.u === 'string') push({ u: y.u, t: y.t, sub: y.sub }, 'l' + n, typeof y.pic === 'string' && y.pic.length <= PIC.url ? y.pic : ''); });
        (Array.isArray(d.social) ? d.social : []).forEach((y, n) => { if (y && typeof y.u === 'string') push({ u: y.u }, 's' + n, ''); });
        return { items: out, off, room };
    }
    /* file the ticked ones inside link i, in their order, as long as they fit. pics: picMap()'s { from: to } */
    function absorbIn(kit, i, items, off, pics) {
        let k = clone(kit); off = off || {}; pics = pics || {};
        for (const it of items || []) {
            if (!it || off[it.id] || !it.thing || !insideRoom(k, i)) continue;
            const th = clone(it.thing), to = it.pic && Object.prototype.hasOwnProperty.call(pics, it.pic) ? pics[it.pic] : '';
            if (typeof to === 'string' && K.PIC_RE.test(to)) th.p = to;
            k = setThing(k, i, -1, th);
        }
        return k;
    }

    /* ---------------- the order of the questions ---------------- */
    const VIEWS = { have: 1, paste: 1, found: 1, add: 2, code: 2, code2: 2, bio: 3, earn: 4, hasimp: 4, implink: 4, gname: 4, gstreet: 4, gcity: 4, gmail: 4, gvat: 4, gvatid: 4, done: 5 };
    const STEPS = 5, FIRST = 'have';
    /* next(view, answer, kit) -> the next view. answer: 'next' | 'skip' or the choice made on that screen. */
    function next(view, a, kit) {
        const afterBio = () => (K.hasLegal(kit || {}) ? 'done' : 'earn');
        switch (view) {
            case 'have': return a === 'linktree' || a === 'beacons' ? 'paste' : 'add';
            case 'paste': return a === 'found' ? 'found' : 'add';
            case 'found': return 'add';
            case 'add': return 'code';
            case 'code': return a === 'yes' ? 'code2' : 'bio';
            case 'code2': return 'bio';
            case 'bio': return afterBio();
            case 'earn': return a === 'yes' ? 'hasimp' : 'done';
            case 'hasimp': return a === 'link' ? 'implink' : a === 'make' ? 'gname' : 'done';
            case 'implink': return 'done';
            case 'gname': return a === 'skip' ? 'done' : 'gstreet';
            case 'gstreet': return a === 'skip' ? 'done' : 'gcity';
            case 'gcity': return a === 'skip' ? 'done' : 'gmail';
            case 'gmail': return 'gvat';
            case 'gvat': return a === 'vat' ? 'gvatid' : 'done';
            case 'gvatid': return 'done';
            default: return 'done';
        }
    }
    /* the small flows a row of the simple home opens; a view outside its flow ends it (back on the home, saved) */
    const FLOWS = { bio: ['bio'], code2: ['code2'], mail: ['mail'], hasimp: ['hasimp', 'implink', 'gname', 'gstreet', 'gcity', 'gmail', 'gvat', 'gvatid'], paste: ['paste', 'found'] };
    const inFlow = (start, view) => (FLOWS[start] || [start]).indexOf(view) >= 0;

    /* ---------------- the draft on this phone ---------------- */
    const KEY = 'lowi.pagekit.draft.v1', DRAFT_DAYS = 30;
    /* pack(state) -> the text that is stored; read(text, uid, now) -> the state or null (another person's, too old or broken: null) */
    function pack(st) {
        const stack = (st.stack || []).filter(v => VIEWS[v] || v === 'home');
        return JSON.stringify({ v: 1, uid: String(st.uid || ''), at: +st.at || 0, kit: st.kit || {}, ans: st.ans || {}, stack: stack.length ? stack : [FIRST] });
    }
    function read(text, uid, now) {
        let d = null; try { d = JSON.parse(text); } catch (e) { return null; }
        if (!d || typeof d !== 'object' || d.v !== 1 || !uid || d.uid !== String(uid)) return null;
        if (!(+d.at > 0) || (now || Date.now()) - d.at > DRAFT_DAYS * 864e5) return null;
        if (!d.kit || typeof d.kit !== 'object' || Array.isArray(d.kit)) return null;
        let stack = Array.isArray(d.stack) ? d.stack.filter(v => typeof v === 'string' && (VIEWS[v] || v === 'home')).slice(0, 40) : [];
        /* what was found on the other page is not kept: she lands on the question before it */
        while (stack.length && stack[stack.length - 1] === 'found') stack.pop();
        if (!stack.length) stack = [FIRST];
        const ans = d.ans && typeof d.ans === 'object' && !Array.isArray(d.ans) ? d.ans : {};
        return { kit: d.kit, ans: { src: ans.src === 'beacons' ? 'beacons' : ans.src === 'linktree' ? 'linktree' : '', imported: ans.imported === true, note: '' }, stack, at: d.at };
    }

    const BIO_EX = ['bioEx1', 'bioEx2', 'bioEx3'];
    const core = { TX, SRC_NAME, t, cut, look, sort, found, absorb, PIC, picFit, picKind, picId, picPath, picIs, picAsk, picMap, insideOf, insideN, insideRoom, insideFull, thingName, thingOf, setThing, dropThing, moveIn, foundIn, absorbIn, tidy, finish, halfLegal, moveLink, profileOf, isLegal, isPrivacy, isAd, kindOf, same, VIEWS, STEPS, FIRST, next, FLOWS, inFlow, KEY, DRAFT_DAYS, pack, read, BIO_EX, clone };
    if (typeof module === 'object' && module.exports) module.exports = core;
    else root.LowiPageGuideCore = core;
})(typeof window !== 'undefined' ? window : globalThis);

export default module.exports;
