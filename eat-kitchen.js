/* LOWiSPIKE: the Kitchen (1 Jan 2027). The owner: "For the user who cannot be bothered", and the same afternoon: "it's always their coins
   being used", "too many clicks to get to it ... ideally have everything in the bento box style that's in the main page ... Ideally for
   an 8-year-old or an 80-year-old." So there is one page, one tray, and everything lies in it:
     nothing known yet   food tiles to tap (no AI, nothing leaves the phone), or the person's own assistant writes it down
     after that          0 the day as an AI video, first and brightest ("the most special thing about this whole interface")
                         + the shopping list of the week, one tap (eat-shop.js)
                         1 Next meal (Show me how, Another one)   2 one question at a time   3 Your day two ways, day to year
                         4 every meal with its better version, a tap is the recipe   5 strict or gentle, weight, money,
                         change my meals, tell more   6 the doctor's line, delete
   Only two things open over it: a recipe, and Change my meals. The app's own AI is not asked here (eat-talk.js keeps that way, switched off).
   The engine is eat-core.js, the recipes eat-recipes.js, the pictures eat-pics.js, the assistant's way in supabase/functions/eat-in.
   The profile lives in S.health.eat: with the health data, on this phone, never in the cloud copy. No XP here. Nothing opens by itself.
   window.LowiKitchen keeps its name, so every old door (the cart, the links) lands here. */
(function (root) {
    'use strict';
    const S = {
        pickH: ['What do you eat?', 'Was isst du?', '¿Qué comes?'], pickS: ['Tap what is normal for you. Then you get a better version of each.', 'Tipp an, was für dich normal ist. Dann bekommst du zu allem eine bessere Version.', 'Toca lo que es normal para ti. Luego tienes una versión mejor de cada cosa.'],
        gb: ['In the morning', 'Morgens', 'Por la mañana'], gm: ['Lunch and dinner', 'Mittags und abends', 'Comida y cena'], gs: ['In between', 'Zwischendurch', 'Entre horas'], gx: ['Drinks', 'Getränke', 'Bebidas'], moreF: ['More to choose', 'Mehr zur Auswahl', 'Más para elegir'],
        save: ['Show my meals', 'Zeig mir meine Mahlzeiten', 'Ver mis comidas'], done: ['Done', 'Fertig', 'Listo'], notNow: ['Not now', 'Jetzt nicht', 'Ahora no'], other1: ['Another one', 'Eine andere', 'Otra'],
        mH: ['Or just tell {n}', 'Oder erzähl es {n}', 'O cuéntaselo a {n}'], mS: ['Call it and talk. {n} asks and fills it in.', 'Ruf an und rede. {n} fragt dich und trägt es ein.', 'Llama y habla. {n} pregunta y lo rellena.'],
        mGet: ['No {n} yet? Get it free, code {c}', 'Noch kein {n}? Gratis holen, Code {c}', '¿Aún sin {n}? Gratis, código {c}'], mPriv: ['It comes through our server and is deleted there as soon as it is on your phone.', 'Es kommt über unseren Server und wird dort gelöscht, sobald es auf deinem Handy ist.', 'Pasa por nuestro servidor y se borra allí en cuanto está en tu móvil.'],
        m1: ['The message is copied. Paste it in {n} and send it.', 'Die Nachricht ist kopiert. Füg sie in {n} ein und schick sie ab.', 'El mensaje está copiado. Pégalo en {n} y envíalo.'], m1No: ['Copy this message and send it to {n}:', 'Kopier diese Nachricht und schick sie an {n}:', 'Copia este mensaje y envíaselo a {n}:'], m2: ['Tap the phone at the top of {n} and just talk. Or send a voice message.', 'Tipp bei {n} oben auf den Hörer und erzähl einfach. Oder schick eine Sprachnachricht.', 'Toca el teléfono arriba en {n} y habla. O manda un mensaje de voz.'], m3: ['Come back. Your meals stand here then.', 'Komm zurück. Dann stehen deine Mahlzeiten hier.', 'Vuelve. Entonces tus comidas están aquí.'],
        mOpen: ['{n} has not opened it yet.', '{n} hat es noch nicht geöffnet.', '{n} aún no lo ha abierto.'], mSeen: ['{n} opened it at {t}.', '{n} hat es um {t} geöffnet.', '{n} lo abrió a las {t}.'], mAgain: ['Copy and open again', 'Nochmal kopieren und öffnen', 'Copiar y abrir otra vez'], mStop: ['Stop this', 'Abbrechen', 'Cancelar'], mNoApp: ['{n} did not open. Tap once more.', '{n} ging nicht auf. Tipp nochmal.', '{n} no se abrió. Toca otra vez.'],
        mNew: ['{n} wrote down {c} meals', '{n} hat {c} Mahlzeiten eingetragen', '{n} anotó {c} comidas'], mLook: ['Look if everything is right', 'Schau, ob alles stimmt', 'Mira si todo está bien'], mNet: ['That did not go through. Tap the button again.', 'Das kam nicht durch. Tipp nochmal auf den Knopf.', 'No se pudo enviar. Toca el botón otra vez.'], mSign: ['Sign in first, then {n} can send it here.', 'Melde dich zuerst an, dann kann {n} es hierher schicken.', 'Entra primero y {n} podrá enviarlo aquí.'],
        big: ['Talk to me in very big, short words: one heading, one line, and always what I do next.', 'Sprich mit mir in ganz großen, kurzen Worten: eine Überschrift, eine Zeile, und immer, was ich als Nächstes mache.', 'Háblame con palabras muy grandes y cortas: un título, una línea y siempre lo que hago ahora.'],
        msg: ['Open {u} and do what it says: write down what I eat for my LOWiSPIKE app. I will call you or send a voice message. Ask me one small question after the other.', 'Öffne {u} und mach, was dort steht: Schreib für meine LOWiSPIKE-App auf, was ich esse. Ich rufe dich an oder spreche es ein. Stell mir kleine Fragen, eine nach der anderen.', 'Abre {u} y haz lo que dice: anota lo que como para mi app LOWiSPIKE. Te llamo o te mando un mensaje de voz. Hazme una pregunta pequeña tras otra.'],
        mine: ['Change my meals', 'Meine Mahlzeiten ändern', 'Cambiar mis comidas'], mineS: ['More, less, gone', 'Öfter, seltener, weg', 'Más, menos, fuera'], tellM: ['Tell {n} more', '{n} mehr erzählen', 'Contar más a {n}'], tellMS: ['It writes it in here', 'Es trägt es hier ein', 'Lo anota aquí'], less: ['{n}: less often', '{n}: seltener', '{n}: menos a menudo'], moreO: ['{n}: more often', '{n}: öfter', '{n}: más a menudo'], add: ['Add food', 'Essen dazu', 'Añadir comida'],
        stays: ['Stays as it is for now', 'Bleibt erst mal so', 'Por ahora se queda así'], all: ['Show all {n}', 'Alle {n} zeigen', 'Ver las {n}'], avg: ['Your average day.', 'Dein Tag im Durchschnitt.', 'Tu día de media.'], weight: ['Weight', 'Gewicht', 'Peso'], wkNone: ['Weigh yourself once a week', 'Einmal pro Woche wiegen', 'Pésate una vez por semana'], money: ['Food money a week', 'Essensgeld pro Woche', 'Comida por semana'], was: ['before {c}', 'vorher {c}', 'antes {c}'],
        next: ['Next meal', 'Nächste Mahlzeit', 'Próxima comida'], inst: ['instead of {n}', 'statt {n}', 'en vez de {n}'], how: ['Show me how', 'Zeig mir, wie', 'Enséñame cómo'], two: ['Your day, two ways', 'Dein Tag, zweimal', 'Tu día, de dos formas'], usual: ['Usual', 'Wie immer', 'Como siempre'], fr: ['Friendly', 'Besser', 'Mejor'], est: ['estimates', 'geschätzt', 'estimado'],
        wkOn: ['This week: {k} · on track', 'Diese Woche: {k} · auf Kurs', 'Esta semana: {k} · vas bien'], wkSame: ['This week: {k} · steady', 'Diese Woche: {k} · stabil', 'Esta semana: {k} · estable'], wkUp: ['This week: {k} · that is normal now and then', 'Diese Woche: {k} · das ist mal normal', 'Esta semana: {k} · a veces es normal'], wkFast: ['This week: {k} · that is fast, eat enough', 'Diese Woche: {k} · das ist schnell, iss genug', 'Esta semana: {k} · es rápido, come suficiente'], wk: ['This week: {k}', 'Diese Woche: {k}', 'Esta semana: {k}'], qAge: ['How old are you?', 'Wie alt bist du?', '¿Cuántos años tienes?'], qAgeS: ['Who is still growing never gets less food here.', 'Wer noch wächst, bekommt hier nie weniger zu essen.', 'Quien aún crece nunca recibe aquí menos comida.'], ageY: ['Under 18', 'Unter 18', 'Menos de 18'], ageA: ['18 or older', '18 oder älter', '18 o más'], little: ['That is too little for a whole day. Tell more of what you eat, or take a bigger portion.', 'Das ist zu wenig für einen ganzen Tag. Erzähl mehr von deinem Essen oder nimm eine größere Portion.', 'Es muy poco para un día entero. Cuenta más de lo que comes o sírvete una ración más grande.'],
        d: ['Day', 'Tag', 'Día'], w: ['Week', 'Woche', 'Semana'], m: ['Month', 'Monat', 'Mes'], y: ['Year', 'Jahr', 'Año'], span: ['Show a day, a week, a month or a year', 'Tag, Woche, Monat oder Jahr zeigen', 'Ver día, semana, mes o año'], kcal: ['Calories', 'Kalorien', 'Calorías'], carbs: ['Carbs', 'Kohlenhydrate', 'Hidratos'], eur: ['Cost', 'Kosten', 'Coste'], min: ['Time', 'Zeit', 'Tiempo'], allEst: ['All numbers are estimates.', 'Alle Zahlen sind geschätzt.', 'Todos los números son estimaciones.'], meals: ['Your meals', 'Deine Mahlzeiten', 'Tus comidas'], perW: ['{n}x a week', '{n}x pro Woche', '{n}x por semana'], fine: ['Good as it is', 'Passt so', 'Está bien así'],
        way: ['How strict?', 'Wie streng?', '¿Cómo de estricto?'], strict: ['Strict', 'Streng', 'Estricto'], slow: ['Gentle', 'Sanft', 'Suave'], strictS: ['About 66 g of carbs a day, no starch.', 'Etwa 66 g Kohlenhydrate am Tag, keine Stärke.', 'Unos 66 g de hidratos al día, sin almidón.'], slowS: ['About 120 g of carbs a day. Lentils or sweet potato with meals, little cheese.', 'Etwa 120 g Kohlenhydrate am Tag. Linsen oder Süßkartoffel dazu, wenig Käse.', 'Unos 120 g de hidratos al día. Lentejas o boniato, poco queso.'], strictNo: ['Strict only together with your doctor, because of what you told me.', 'Streng nur zusammen mit deinem Arzt, wegen dem, was du erzählt hast.', 'Estricto solo con tu médico, por lo que me contaste.'], doc: ['You take medicine, are pregnant or have a kidney illness? Ask your doctor before you change what you eat.', 'Du nimmst Medikamente, bist schwanger oder hast eine Nierenkrankheit? Frag deinen Arzt, bevor du dein Essen umstellst.', '¿Tomas medicinas, estás embarazada o tienes una enfermedad renal? Pregunta a tu médico antes de cambiar lo que comes.'], house: ['No pork, alcohol, keto sweets or zero drinks: that is our house rule, not a fact about blood sugar.', 'Kein Schwein, Alkohol, Keto-Süßes und keine Zero-Getränke: Das ist unsere Hausregel, keine Tatsache über Blutzucker.', 'Sin cerdo, alcohol, dulces keto ni bebidas zero: es nuestra regla de casa, no un hecho sobre el azúcar en sangre.'], bOk: ['Friendly costs about {c} a week. Your limit is {b}.', 'Besser kostet etwa {c} pro Woche. Deine Grenze ist {b}.', 'Mejor cuesta unos {c} a la semana. Tu límite es {b}.'], bOver: ['Friendly costs about {c} a week, more than your {b}.', 'Besser kostet etwa {c} pro Woche, mehr als deine {b}.', 'Mejor cuesta unos {c} a la semana, más que tus {b}.'],
        ask: ['A few things, asked only once', 'Ein paar Fragen, nur einmal', 'Unas preguntas, solo una vez'], qAvoid: ['What must not be in your food?', 'Was darf nicht in dein Essen?', '¿Qué no puede llevar tu comida?'], qCare: ['Is one of these true for you?', 'Trifft etwas davon auf dich zu?', '¿Te pasa algo de esto?'], qGoal: ['What do you want?', 'Was möchtest du?', '¿Qué quieres?'], qBudget: ['Food money per week', 'Essensgeld pro Woche', 'Dinero para comida a la semana'], qNever: ['What do you never eat?', 'Was isst du nie?', '¿Qué no comes nunca?'], qBlood: ['Blood results, if you have some', 'Blutwerte, wenn du welche hast', 'Análisis de sangre, si tienes'], none: ['Nothing', 'Nichts', 'Nada'], bloodP: ['for example HbA1c 5.9', 'zum Beispiel HbA1c 5,9', 'por ejemplo HbA1c 5,9'], neverP: ['for example mushrooms, olives', 'zum Beispiel Pilze, Oliven', 'por ejemplo champiñones, aceitunas'], rm: ['Remove {n}', '{n} entfernen', 'Quitar {n}'],
        milk: ['Milk', 'Milch', 'Leche'], egg: ['Egg', 'Ei', 'Huevo'], nuts: ['Nuts', 'Nüsse', 'Frutos secos'], gluten: ['Gluten', 'Gluten', 'Gluten'], fish: ['Fish', 'Fisch', 'Pescado'], shellfish: ['Seafood', 'Meeresfrüchte', 'Marisco'], soy: ['Soy', 'Soja', 'Soja'], beef: ['Beef', 'Rind', 'Ternera'], meat: ['Meat', 'Fleisch', 'Carne'],
        peanut: ['Peanut', 'Erdnuss', 'Cacahuete'], sesame: ['Sesame', 'Sesam', 'Sésamo'], celery: ['Celery', 'Sellerie', 'Apio'], mustard: ['Mustard', 'Senf', 'Mostaza'], coconut: ['Coconut', 'Kokos', 'Coco'], poultry: ['Poultry', 'Geflügel', 'Ave'], pork: ['Pork', 'Schwein', 'Cerdo'], lamb: ['Lamb', 'Lamm', 'Cordero'], mushroom: ['Mushrooms', 'Pilze', 'Champiñones'], vegetarian: ['Vegetarian', 'Vegetarisch', 'Vegetariano'], vegan: ['Vegan', 'Vegan', 'Vegano'], seafood: ['All from the sea', 'Alles aus dem Meer', 'Todo del mar'],
        sugarmeds: ['Blood sugar medicine', 'Medikamente für Blutzucker', 'Medicina para el azúcar'], meds: ['Other medicine', 'Andere Medikamente', 'Otra medicina'], pregnant: ['Pregnant or breastfeeding', 'Schwanger oder stillend', 'Embarazo o lactancia'], kidney: ['Kidney illness', 'Nierenkrankheit', 'Enfermedad renal'], cnone: ['None of it', 'Nichts davon', 'Nada de esto'], lose: ['Lose weight', 'Abnehmen', 'Perder peso'], sugar: ['Calmer blood sugar', 'Ruhiger Blutzucker', 'Azúcar más estable'], keep: ['Stay as I am', 'So bleiben', 'Seguir como estoy'],
        yH: ['Your meal, made better', 'Dein Essen, noch besser', 'Tu comida, aún mejor'], yS: ['Keep it whole. Add two handfuls of vegetables, and water to drink.', 'Iss es ganz. Dazu zwei Handvoll Gemüse und Wasser.', 'Cómela entera. Añade dos puñados de verdura y agua.'], yTwo: ['Nothing is counted for you here. You need enough food, with its rice, pasta or bread. More vegetables and fruit, fewer sweet drinks.', 'Für dich wird hier nichts gezählt. Du brauchst genug zu essen, mit Reis, Nudeln oder Brot. Mehr Gemüse und Obst, weniger süße Getränke.', 'Aquí no se cuenta nada para ti. Necesitas comer suficiente, con arroz, pasta o pan. Más verdura y fruta, menos bebidas dulces.'], y1: ['Cook or buy it the way you always do.', 'Koch oder kauf es, wie du es immer machst.', 'Cocínala o cómprala como siempre.'], y2: ['Put two handfuls of vegetables beside it: cucumber, peppers, carrots, peas.', 'Leg zwei Handvoll Gemüse dazu: Gurke, Paprika, Möhren, Erbsen.', 'Añade dos puñados de verdura: pepino, pimiento, zanahoria, guisantes.'], y3: ['Water to drink. Fruit if you want something sweet after it.', 'Dazu Wasser. Obst, wenn du danach etwas Süßes willst.', 'Agua para beber. Fruta si quieres algo dulce después.'], veg: ['Vegetables', 'Gemüse', 'Verdura'], water: ['Water', 'Wasser', 'Agua'], fruit: ['Fruit', 'Obst', 'Fruta'], hand: ['2 handfuls', '2 Handvoll', '2 puñados'],
        kids: ['For the children: the same, with rice, pasta or bread beside it. Nobody cuts anything for children.', 'Für die Kinder: dasselbe, mit Reis, Nudeln oder Brot dazu. Bei Kindern wird nichts weggelassen.', 'Para los niños: lo mismo, con arroz, pasta o pan. A los niños no se les quita nada.'], perP: ['Estimate for one portion: {k}', 'Geschätzt für eine Portion: {k}', 'Estimado por ración: {k}'], side: ['With it: {n}', 'Dazu: {n}', 'Con: {n}'], allergy: ['With an allergy, read every label too.', 'Bei einer Allergie lies auch jedes Etikett.', 'Si tienes alergia, lee también cada etiqueta.'], per: ['Your period: dinners with more iron. Low energy these days is normal.', 'Deine Periode: abends mehr Eisen. Wenig Energie ist an diesen Tagen normal.', 'Tu regla: cenas con más hierro. Tener poca energía estos días es normal.'], del: ['Delete what you know about my food', 'Lösche, was du über mein Essen weißt', 'Borrar lo que sabes de mi comida'], del2: ['Tap again to delete it for good', 'Nochmal tippen: endgültig löschen', 'Toca otra vez para borrarlo del todo'],
        vid: ['Your food vlog: before and after', 'Dein Essens-Vlog: vorher und nachher', 'Tu vlog de comida: antes y después'], vidS: ['One day with you in it: first what you eat now, then the better plate.', 'Ein Tag mit dir: erst, was du jetzt isst, dann der bessere Teller.', 'Un día contigo: primero lo que comes ahora, luego el plato mejor.'], vidGo: ['Make my vlog', 'Meinen Vlog machen', 'Hacer mi vlog'], vidB: ['Before', 'Vorher', 'Antes'], vidA: ['After', 'Nachher', 'Después'], vidLook: ['Look and approve', 'Ansehen und freigeben', 'Ver y aprobar'], vidX: ['This is not the real video yet', 'Das ist noch nicht das richtige Video', 'Este aún no es el vídeo de verdad'], vidXS: ['It only has pictures. In the real one you move and eat, before and after, with all the numbers.', 'Es hat nur Bilder. Im richtigen bewegst du dich und isst, vorher und nachher, mit allen Zahlen.', 'Solo tiene imágenes. En el de verdad te mueves y comes, antes y después, con todos los números.'], vidXG: ['Make the real video', 'Richtiges Video machen', 'Hacer el vídeo de verdad'], vidXO: ['See the one with pictures', 'Das mit Bildern ansehen', 'Ver el de imágenes'],
        baN: ['You eat this now', 'Das isst du jetzt', 'Esto comes ahora'], baB: ['Eat this instead', 'Iss lieber das', 'Mejor come esto'], baH: ['Your food, made better', 'Dein Essen, besser gemacht', 'Tu comida, mejorada'], baS: ['Left is what you eat now. Right is what you eat instead. Tap it for the recipe.', 'Links steht, was du jetzt isst. Rechts, was du stattdessen isst. Tipp drauf für das Rezept.', 'A la izquierda, lo que comes ahora. A la derecha, lo que comes en su lugar. Toca para ver la receta.'],
        adH: ['Do you eat other things too?', 'Isst du noch etwas anderes?', '¿Comes algo más?'], adS: ['Tell {n}. Then it shows up here, with the better version beside it.', 'Erzähl es {n}. Dann steht es hier, mit der besseren Version daneben.', 'Cuéntaselo a {n}. Después aparece aquí, con la versión mejor al lado.'], adG: ['Tell {n}', '{n} erzählen', 'Contárselo a {n}'], adM: ['Or change it here yourself', 'Oder hier selbst ändern', 'O cámbialo aquí tú'], vidW: ['Your vlog is not finished yet', 'Dein Vlog ist noch nicht fertig', 'Tu vlog aún no está listo'], vidWS: ['You have nothing to do now.', 'Du musst jetzt nichts tun.', 'Ahora no tienes que hacer nada.'], vidWG: ['See where it stands', 'Schau nach, wie weit es ist', 'Mira cómo va'], vidQ: ['Your vlog waits for {h}', 'Dein Vlog wartet auf {h}', 'Tu vlog espera a {h}'], vidQS: ['Send it to {h}, then it starts.', 'Schick ihn an {h}, dann geht es los.', 'Envíalo a {h} y empieza.'], vidQG: ['Send it now', 'Jetzt schicken', 'Enviarlo ahora'], vidF: ['Add one more meal, then you can make it.', 'Noch eine Mahlzeit, dann kannst du ihn machen.', 'Añade una comida más y podrás hacerlo.'], vidFG: ['Add a meal', 'Mahlzeit dazu', 'Añadir comida'], vidH: ['Pick two meals. Then you can make your food vlog: before and after.', 'Tipp zwei Mahlzeiten an. Dann kannst du deinen Essens-Vlog machen: vorher und nachher.', 'Elige dos comidas. Luego puedes hacer tu vlog de comida: antes y después.'], vidP: ['This is only the preview', 'Das ist nur die Vorschau', 'Esto es solo la vista previa'], vidPS: ['Look at it and tap Approve. Then {h} makes the real video.', 'Schau sie an und tipp auf Freigeben. Dann macht {h} das richtige Video.', 'Mírala y toca Aprobar. Después {h} hace el vídeo de verdad.'], vidO: ['Save it or post it', 'Sichern oder posten', 'Guardarlo o publicarlo'], vidC: ['Your meals have changed since this vlog.', 'Deine Mahlzeiten haben sich seit diesem Vlog geändert.', 'Tus comidas han cambiado desde este vlog.'], vidN: ['Make a new vlog', 'Neuen Vlog machen', 'Hacer un vlog nuevo'], x: ['Close', 'Schließen', 'Cerrar'], ok: ['OK', 'OK', 'OK'], signin: ['Sign in', 'Anmelden', 'Entrar']
    };
    /* the one most people here have; the same line as HELPER in studio/connect-core.js (tests/food-room-20270101.test.cjs compares them) */
    const HELPER = { name: 'Muse', open: 'https://muse.ai/chat', app: 'hatch://chat', get: 'https://muse.ai/join', code: 'W73XF8' };
    const core = { S, HELPER };
    if (typeof module === 'object' && module.exports) { module.exports = core; return; }

    const W = root, D = W && W.document; if (!D || W.LowiKitchen) return; const H = D.documentElement;
    const E = W.LowiEat, RX = W.LowiEatRecipes; if (!E || !RX) return;
    const li = () => { let l = ''; try { l = String((W.LowiLang && W.LowiLang.get && W.LowiLang.get()) || localStorage.getItem('lowispike.lang') || H.lang || 'en').slice(0, 2); } catch (e) { } return l === 'de' ? 1 : l === 'es' ? 2 : 0; };
    const lg = () => ['en', 'de', 'es'][li()], LOC = ['en-GB', 'de-DE', 'es-ES'];
    const t = (k, v) => { let s = S[k][li()].split('{n}').join(v && v.n != null ? v.n : HELPER.name); if (v) Object.keys(v).forEach(n => { s = s.split('{' + n + '}').join(v[n]); }); return s; };
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const fmt = n => { try { return Math.round(n).toLocaleString(LOC[li()], { useGrouping: 'always' }); } catch (e) { return String(Math.round(n)); } };
    const eur = n => { const big = n >= 1000, s = big ? fmt(n) : n.toFixed(2); return li() ? (big ? s : s.replace('.', ',')) + '\u00a0€' : '€' + s; };
    const mins = n => (n < 120 ? fmt(n) + '\u00a0min' : fmt(n / 60) + '\u00a0h'), g = n => fmt(n) + '\u00a0g';
    const carbs = n => g(n) + ' ' + (li() === 1 ? t('carbs') : t('carbs').toLowerCase()), numbers = v => fmt(v.kcal) + ' kcal · ' + carbs(v.carbs) + ' · ' + eur(v.eur);
    const VER = (/[?&]v=([\w-]+)/.exec((D.currentScript && D.currentScript.src) || '') || [])[1] || '';
    function css() { if (D.querySelector('link[href*="bento.css"]')) return; const b = D.createElement('link'); b.rel = 'stylesheet'; b.href = 'bento.css' + (VER ? '?v=' + VER : ''); D.head.appendChild(b); }

    /* ---------- the profile: with the health data, on this phone ---------- */
    const R2 = () => W.LowiR2 || null, st = () => { try { return R2() && R2().S ? R2().S() : null; } catch (e) { return null; } };
    const prof = () => { const s = st(); return E.clean(s && s.health && s.health.eat); };
    function put(p) { const s = st(); if (!s) return false; s.health = s.health || {}; if (p) s.health.eat = p; else delete s.health.eat; try { R2().save(); } catch (e) { } return true; }
    const bday = () => { const s = st(); return E.ageOf(s && s.user && s.user.bday, Date.now()); };
    /* the birthday of the profile counts; without one the Kitchen asks once, before it shows anybody less food */
    const who = () => { const a = bday(), g2 = prof().adult; return { age: a != null ? a : g2 === true ? 30 : g2 === false ? 12 : null }; };
    const askAge = () => '<h3>' + esc(t('qAge')) + '</h3><p class="ek-sub">' + esc(t('qAgeS')) + '</p>' + chips('qAge', [['young', t('ageY')], ['adult', t('ageA')]], [{ true: 'adult', false: 'young' }[String(prof().adult)] || '']);
    function period() { try { const X = W.LowiCycleFood, C = W.LowiCycle, V = W.LowiCycleWidget, s = st(); if (!X || !C || !V || !V.canShow()) return false; const m = C.model(); return !!(m && m.has) && X.phaseOf(m, (s.health.cyc || {}).days || {}, X.dayKey()) === 'period'; } catch (e) { return false; } }
    const opt = () => ({ who: who(), period: period() ? 1 : 0 });

    /* ---------- recipes ---------- */
    const pic = id => { try { return (W.LowiFoodPics && W.LowiFoodPics.src(id)) || ''; } catch (e) { return ''; } };
    function fawRec(id) {
        const F = W.FAW, T = W.FAW_TX, A = W.FAWAPP, r = F && F.RECIPES[id], x = r && ((T.REC[id] || {})[lg()] || (T.REC[id] || {}).en); if (!x || !A) return null;
        const strip = h => { const d = D.createElement('div'); d.innerHTML = h; return d.textContent.replace(/\s+/g, ' ').trim(); };
        return { steps: (x.steps || []).map(s => strip(A.stepHtml(s, id, 1, 1))), ing: r.ing.map(e => { const I = F.ITEMS[e[0]] || {}, n = String(I[lg()] || I.en || e[0]).replace(/\s*\([^)]*\)$/, ''); let q = ''; try { q = A.fmt(e[0], e[1]).am; } catch (er) { } return { k: String(n).toLowerCase(), n, q, g: '', e: RX.signFor(I.en || e[0]), p: e[0] === 'salt' ? 0 : .5 }; }) };
    }
    function recipe(id, side) {
        const a = E.alt(id), P = W.LowiP2; if (!a || !P) return false; const p = prof(); let b = null, pk = id;   /* pk: the name its step photos carry (docs/COOK-PICTURES.md) */
        if (a.recipe === 'own') b = { steps: RX.steps(id, li()), ing: RX.parts(id, li()).map(x => ({ k: x.n.toLowerCase(), n: x.n, q: x.q, g: '', e: x.e, p: x.p })) };
        else if (/^faw:/.test(a.recipe)) { pk = 'faw_' + a.recipe.slice(4); b = fawRec(a.recipe.slice(4)); }
        else { const r = P.rec(a.recipe); if (r) { pk = r.id; b = { steps: r.steps, ing: r.ing }; } }
        if (!b) return false;
        const note = [t('perP', { k: numbers(a) + ' · ' + mins(a.min) }) + '.'].concat(side ? [t('side', { n: side.n[li()] }) + '.'] : [], p.kids ? [t('kids')] : [], p.avoid && p.avoid[0] !== 'none' ? [t('allergy')] : []).join(' ');
        const rec = { id: 'eat_' + id + '_' + lg(), pk, n: a.n[li()], e: '', img: pic(id), sub: '', note, mins: a.min, extra: '', book: false, r: 'ja', steps: b.steps, ing: b.ing };
        P.register(rec); return P.open(rec.id);
    }
    function youngRecipe(x) {
        const P = W.LowiP2; if (!P) return false; const rec = { id: 'eat_young_' + lg(), n: x.n, e: '', img: '', sub: '', note: t('yS'), mins: '', extra: '', book: false, r: 'ja', steps: [t('y1'), t('y2'), t('y3')], ing: [[x.n, '1'], [t('veg'), t('hand')], [t('water'), ''], [t('fruit'), '1']].map(y => ({ k: y[0].toLowerCase(), n: y[0], q: y[1], g: '', e: '', p: 1 })) };
        P.register(rec); return P.open(rec.id);
    }
    const names = id => { const a = E.A[id]; if (!a) return []; if (a[7] === 'own') return RX.parts(id, 0).concat(RX.parts(id, li())).map(x => x.n); try { const r = /^faw:/.test(a[7]) ? fawRec(a[7].slice(4)) : W.LowiP2.rec(a[7]); return r ? r.ing.map(i => i.n) : []; } catch (e) { return []; } };

    /* ---------- parts ---------- */
    const SV = (p, s) => '<svg viewBox="0 0 24 24" width="' + (s || 24) + '" height="' + (s || 24) + '" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
    const IC = { go: '<path d="M9 5l7 7-7 7"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', back: '<path d="M15 5l-7 7 7 7"/>', ok: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', turn: '<path d="M4 11a8 8 0 0 1 13.7-5.3L20 8M20 4v4h-4M20 13a8 8 0 0 1-13.7 5.3L4 16M4 20v-4h4"/>', say: '<path d="M4 5h16v11H10l-5 4v-4H4z"/>', film: '<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><path d="M10 9l5 3-5 3z"/>', pen: '<path d="M4 20l4-1L19 8l-3-3L5 16z"/>', kg: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 9a6 6 0 0 1 8 0l-3 3h-2z"/>', eur: '<path d="M17.5 7A6.5 6.5 0 1 0 17.5 17M4 10.5h9M4 13.5h9"/>', bag: '<path d="M5 8h14l-1 12H6zM9 8a3 3 0 0 1 6 0"/>' };
    let ov = null, sheet = null, sheetKind = '', span = 'd', sure = 0, skip = 0, asking = '', all = false;
    const wide = {}, sel = [];   /* groups of tiles opened up; what is tapped before the first "Show my meals" */
    const small = (a, k, ks, col, ic) => '<button type="button" class="bx-t bx-3 bx-low bx-k-' + col + ' ek-s" data-ek="' + a + '"><i class="bx-i" aria-hidden="true">' + SV(ic) + '</i><b>' + esc(k in S ? t(k) : k) + '</b><small>' + esc(ks in S ? t(ks) : ks) + '</small></button>';
    const chips = (q, list, on) => '<div class="ek-chips" role="group" aria-label="' + esc(t(q)) + '">' + list.map(x => '<button type="button" class="ek-chip' + (on.indexOf(x[0]) >= 0 ? ' on' : '') + '" data-ek="pick" data-q="' + q + '" data-v="' + esc(x[0]) + '" aria-pressed="' + (on.indexOf(x[0]) >= 0) + '">' + esc(x[1]) + '</button>').join('') + '</div>';
    /* the food tiles: a symbol and its name, six of a group at once */
    const tiles = on => E.TILES.map(g => { const l = E.PICK.filter(x => x.group === g), rest = wide[g] || l.length <= 7 || l.slice(6).some(x => on.indexOf(x.id) >= 0) ? l.length : 6;
        return '<div class="bx-h ek-gh"><h3>' + esc(t('g' + g)) + '</h3></div><div class="bx-g bx-fill ek-tiles" role="group" aria-label="' + esc(t('g' + g)) + '">' + l.slice(0, rest).map(x => '<button type="button" class="bx-t bx-low bx-k-' + ({ b: 'yellow', m: 'amber', s: 'pink', x: 'blue' }[g]) + ' ek-f' + (on.indexOf(x.id) >= 0 ? ' on' : '') + '" data-ek="tile" data-id="' + x.id + '" aria-pressed="' + (on.indexOf(x.id) >= 0) + '"><i data-emoji aria-hidden="true">' + x.sign + '</i><b>' + esc(x.n[li()]) + '</b></button>').join('') +
            (rest < l.length ? '<button type="button" class="bx-t bx-low bx-k-grey bx-w3 ek-fm" data-ek="wide" data-v="' + g + '">' + esc(t('moreF')) + '</button>' : '') + '</div>'; }).join('');

    /* ---------- the person's own assistant writes it down (supabase/functions/eat-in) ----------
       The phone makes the address itself, so that one tap copies the message and opens the assistant. The server knows only a hash of it.
       S.health.eatAsk: { k: the secret part, at, reg: the server has it, seen: when the assistant opened it, got: how many meals came, no: 1 = copy failed } */
    const DOOR = 'https://vnfwmifmsfecascwaody.supabase.co/functions/v1/eat-in', KEY = 'sb_publishable_iVA3wCYxzfWu2q8SSgieWw_adXbx4Qd';
    let err = '', busy = false, timer = 0, webUntil = 0;
    const ask = () => { const s = st(), a = s && s.health && s.health.eatAsk; return a && typeof a === 'object' ? a : null; };
    const askPut = a => { const s = st(); if (!s) return; s.health = s.health || {}; if (a) s.health.eatAsk = a; else delete s.health.eatAsk; try { R2().save(); } catch (e) { } };
    const live = () => { const a = ask(); return a && typeof a.k === 'string' && /^[\w-]{43}$/.test(a.k) && Date.now() - a.at < 864e5 ? a : null; };
    const message = a => t('msg', { u: DOOR + '/' + a.k });
    const fresh = () => { const b = new Uint8Array(32); W.crypto.getRandomValues(b); return btoa(String.fromCharCode.apply(null, b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
    const hash = async k => Array.from(new Uint8Array(await W.crypto.subtle.digest('SHA-256', new TextEncoder().encode(k)))).map(b => b.toString(16).padStart(2, '0')).join('');
    const within = (p, ms) => Promise.race([p, new Promise(r => setTimeout(() => r(null), ms))]);
    async function session() {
        try { const x = R2() && R2().X && R2().X(), sb = x && await within(x.client(), 2500), r = sb && await within(sb.auth.getSession(), 2500), s = r && r.data && r.data.session; if (s && s.access_token) return s.access_token; } catch (e) { }
        try { const a = JSON.parse(localStorage.getItem('lowi.auth') || 'null'); return a && a.access_token || ''; } catch (e) { return ''; }
    }
    async function door(action, k) {
        const tk = await session(); if (!tk) return { error: 'sign_in' };
        try { const r = await fetch(DOOR, { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json', apikey: KEY, Authorization: 'Bearer ' + tk }, body: JSON.stringify({ action, hash: await hash(k), lang: lg() }) }), j = await r.json().catch(() => ({})); return r.ok && j.ok ? j : { error: j.error || 'net' }; } catch (e) { return { error: 'net' }; }
    }
    async function register(a) { const j = await door('open', a.k), n = live(); if (!n || n.k !== a.k) return; if (j.ok) { n.reg = 1; err = ''; } else err = j.error === 'sign_in' ? 'mSign' : 'mNet'; askPut(n); paint(); look(); }
    /* asked while the Kitchen is on the screen and somebody has sent the message: when it opens, when the phone comes back to it, every 15 s */
    async function look() {
        clearTimeout(timer); const a = live(); if (!a || !ov || D.visibilityState === 'hidden') return; timer = setTimeout(look, 15000); if (busy) return; busy = true;
        try {
            if (!a.reg) { busy = false; return /^(mNet|mSign)$/.test(err) ? undefined : void await register(a); }
            const j = await door('get', a.k), n = live(); if (!n || n.k !== a.k || !j.ok) return;
            if (j.state === 'gone') { askPut(null); paint(); } else if (j.state === 'seen' && !n.seen) { n.seen = Date.parse(j.seen_at) || Date.now(); askPut(n); paint(); }
            else if (j.state === 'here' && j.heard) { const c = E.clean(j.heard).items.length; if (c) { put(E.merge(prof(), j.heard, Date.now())); askPut({ got: c }); } else askPut(null); skip = 0; paint(); door('done', a.k); }
        } finally { busy = false; }
    }
    /* inside the tap: copy, then the link opens the assistant. The iPhone's Home Screen app opens the installed one by its own address */
    const homeApp = () => { const n = W.navigator; let on = false; try { on = n.standalone === true || W.matchMedia('(display-mode: standalone)').matches; } catch (e) { } return on && (/iPhone|iPad|iPod/.test(n.userAgent || '') || n.platform === 'MacIntel' && n.maxTouchPoints > 1); };
    function copy(x, then) { const old = () => { const a = D.createElement('textarea'); a.value = x; a.setAttribute('readonly', ''); a.style.cssText = 'position:fixed;top:0;left:0;opacity:0'; D.body.appendChild(a); a.select(); let ok = false; try { ok = D.execCommand('copy'); } catch (e) { } a.remove(); return ok; }; try { W.navigator.clipboard.writeText(x).then(() => then(true), () => then(old())); } catch (e) { then(old()); } }
    /* 1 Jan 2027, night ("they don't actually understand that they have copied something"): the tap copies, then the page "Copied! Now paste it"
       (copied.js) says so, and only its button opens the assistant */
    function app(e, failed) {
        if (!homeApp()) return; if (Date.now() < webUntil) { webUntil = 0; return; }
        e.preventDefault(); let left = false; const off = () => { if (D.visibilityState === 'hidden') left = true; }; D.addEventListener('visibilitychange', off); W.location.href = HELPER.app;
        setTimeout(() => { D.removeEventListener('visibilitychange', off); if (left || D.visibilityState === 'hidden') return; webUntil = Date.now() + 30000; failed(); }, 2500);
    }
    function tell() {
        err = ''; let a = live(); if (!a) { a = { k: fresh(), at: Date.now() }; askPut(a); } const me = a.k;
        W.LowiCopied.show({ text: message(a) + '\n' + t('big'), n: HELPER.name, lang: lg(), href: HELPER.open, get: HELPER.get, code: HELPER.code, talk: true, open: app,
            copy: x => new Promise(r => copy(x, r)).then(ok => { const n = live(); if (x !== HELPER.code && n && n.k === me && !!n.no === ok) { if (ok) delete n.no; else n.no = 1; askPut(n); paint(); } return ok; }),
            put: h => { const p = page('copied', h), q = p && p.querySelector('.r2-sh'); if (q) q.scrollTop = 0; }, close: shut });
        if (!a.reg) register(a); setTimeout(paint, 0);
    }
    const hm = ms => { try { return new Date(ms).toLocaleTimeString(LOC[li()], { hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } };
    const goBtn = k => '<a class="bx-btn is-ghost" data-ek="tell" href="' + HELPER.open + '" target="_blank" rel="noopener">' + esc(t(k)) + '</a>';
    function tellHTML() {
        const a = live(), B = W.LowiNotice && W.LowiNotice.box, e = err && B ? B({ text: t(err), button: err === 'mSign' ? t('signin') : t('ok'), attr: 'data-ek="' + (err === 'mSign' ? 'signin' : 'clear') + '"' }) : '', c = '<section class="bx-t bx-mid bx-k-violet ek-tell">';
        if (!a) return (e ? c + e + '</section>' : '') + '<a class="bx-t bx-low bx-k-violet ek-row ek-tell0" data-ek="tell" href="' + HELPER.open + '" target="_blank" rel="noopener"><i class="bx-i" aria-hidden="true">' + SV(IC.say) + '</i><span><b>' + esc(t('mH')) + '</b><small>' + esc(t('mS')) + '</small></span>' + SV(IC.go, 20) + '</a>';
        const row = (n, x, more) => '<li><i class="bx-i" aria-hidden="true">' + n + '</i><span>' + esc(x) + (more || '') + '</span></li>';
        return c + e + '<ol class="ek-steps">' + row(1, t(a.no ? 'm1No' : 'm1'), a.no ? '<q class="ek-msg">' + esc(message(a)) + '</q>' : '') + row(2, t('m2')) + row(3, t('m3')) + '</ol><p class="ek-stand" role="status">' + esc(a.seen ? t('mSeen', { t: hm(a.seen) }) : t('mOpen')) + '</p>' + goBtn('mAgain') + (a.seen ? '' : '<button type="button" class="ek-link" data-ek="get">' + esc(t('mGet', { c: HELPER.code })) + '</button>') + '<button type="button" class="ek-link" data-ek="untell">' + esc(t('mStop')) + '</button><p class="ek-small">' + esc(t('mPriv')) + '</p></section>';
    }

    /* ---------- the page ---------- */
    /* a day under 1,200 kcal is never shown as the good one without a word */
    const little = pl => pl.friendly.kcal / (E.DAYS[pl.span] || 1) < 1200, amount = n => String(Math.round(n * 10) / 10).replace('.', li() ? ',' : '.');
    function weekLine(p) {
        const s = st(), b = s && s.health && s.health.body || {}, w = E.week(b.weights, p.goal, Date.now()); if (!w) return ''; const lb = b.journey && b.journey.unit === 'lb', v = lb ? Math.round(w.kg / .45359237 * 10) / 10 : w.kg;
        const k = (v > 0 ? '+' : v < 0 ? '\u2212' : '\u00b1') + String(Math.abs(v)).replace('.', li() ? ',' : '.') + '\u00a0' + (lb ? 'lb' : 'kg'); return t({ on: 'wkOn', same: 'wkSame', up: p.goal === 'lose' ? 'wkUp' : 'wk', down: 'wk', fast: 'wkFast' }[w.state], { k });
    }
    const TAGS = ['milk', 'egg', 'nuts', 'gluten', 'fish', 'shellfish', 'soy', 'beef', 'meat'], Q = { avoid: 'qAvoid', care: 'qCare', goal: 'qGoal', budget: 'qBudget', never: 'qNever', blood: 'qBlood' };
    function question(k, p) {
        const more = (p.avoid || []).filter(x => x !== 'none' && TAGS.indexOf(x) < 0);
        return k === 'avoid' ? chips('qAvoid', TAGS.concat(more).map(x => [x, t(x)]).concat([['none', t('none')]]), p.avoid || []) : k === 'care' ? chips('qCare', E.CARE.map(x => [x, t(x)]).concat([['none', t('cnone')]]), p.care || [])
            : k === 'goal' ? chips('qGoal', ['lose', 'sugar', 'keep'].map(x => [x, t(x)]), [p.goal]) : k === 'budget' ? chips('qBudget', [30, 50, 80, 120, 180].map(x => [String(x), li() ? x + ' €' : '€' + x]), [String(p.budget)])
                : '<input class="ek-in" id="' + (k === 'never' ? 'ekNever' : 'ekBlood') + '" maxlength="160" autocomplete="off" aria-label="' + esc(t(Q[k])) + '" placeholder="' + esc(t(k === 'never' ? 'neverP' : 'bloodP')) + '" value="' + esc(k === 'never' ? p.never : p.blood || '') + '">';
    }
    /* one question at a time, in place, each only once; the two that are written stand under "Change my meals" */
    function askHTML(p, young) {
        const open = E.missing(p).filter(k => /^(avoid|care|goal|budget)$/.test(k) && p.skip.indexOf(k) < 0 && !(young && /^(goal|budget)$/.test(k))), k = asking || open[0]; if (!k) return '';
        const many = /^(avoid|care)$/.test(k) && p[k] && p[k][0] !== 'none';
        return '<section class="bx-t bx-mid bx-k-blue ek-q"><h3>' + esc(t(Q[k])) + '</h3>' + question(k, p) + '<button type="button" class="' + (many ? 'bx-btn is-ghost' : 'ek-link') + '" data-ek="' + (many ? 'asked' : 'later') + '" data-v="' + k + '">' + esc(t(many ? 'done' : 'notNow')) + '</button></section>';
    }
    /* the next dish that is really another one (0 = there is none, then there is no button) */
    function turn(p, o) { const now = E.next(p, Date.now(), Object.assign({}, o, { skip })); if (!now || !now.alt) return 0; for (let i = 1; i <= 24; i++) { const n = E.next(p, Date.now(), Object.assign({}, o, { skip: skip + i })); if (n && n.alt && n.alt.id !== now.alt.id) return i; } return 0; }
    function nextHTML(p, o, young, calm) {
        const n = E.next(p, Date.now(), Object.assign({}, o, { skip })); if (!n) return ''; const src = n.alt ? pic(n.alt.id) : '';
        return '<section class="bx-t ' + (calm ? 'bx-mid' : 'bx-high bx-top') + ' bx-k-amber ek-next"><h2>' + esc(t(young ? 'yH' : 'next')) + '</h2>' + (src ? '<img class="ek-pic" src="' + esc(src) + '" alt="" decoding="async"><p class="ek-name">' + esc(n.alt.n[li()]) + '</p>' : '<div class="ek-nx"><i class="ek-sg" data-emoji aria-hidden="true">' + (n.alt && !young ? altSign(n.alt.id) : signOf(n.x)) + '</i><p class="ek-name">' + esc(young ? n.x.n : n.alt.n[li()]) + '</p></div>') +
            (young ? '<p class="ek-sub">' + esc(t('yS')) + '</p>' : '<p class="ek-nums">' + esc(numbers(n.alt)) + '</p><p class="ek-sub">' + esc(t('inst', { n: n.x.n }) + ' · ' + t('est')) + '</p>') + (o.period && !young ? '<p class="ek-sub">' + esc(t('per')) + '</p>' : '') +
            '<div class="ek-do"><button type="button" class="bx-btn' + (calm ? ' is-ghost' : '') + '" data-ek="how">' + esc(t('how')) + '</button>' + (!young && turn(p, o) ? '<button type="button" class="bx-btn is-ghost" data-ek="turn">' + SV(IC.turn, 20) + '<span>' + esc(t('other1')) + '</span></button>' : '') + '</div></section>';
    }
    function twoHTML(pl) {
        const f = { kcal: fmt, carbs: g, eur, min: mins }, rowOf = k => '<tr><th scope="row">' + esc(t(k)).replace('Kohlenhydrate', 'Kohlen&shy;hydrate') + '</th><td>' + esc(f[k](pl.usual[k])) + '</td><td class="ek-good">' + esc(f[k](pl.friendly[k])) + '</td></tr>';
        return '<section class="bx-t bx-mid bx-k-violet ek-two"><h3>' + esc(t('two')) + '</h3><div class="ek-seg" role="group" aria-label="' + esc(t('span')) + '">' + ['d', 'w', 'm', 'y'].map(k => '<button type="button" aria-pressed="' + (k === span) + '" class="' + (k === span ? 'on' : '') + '" data-ek="span" data-v="' + k + '">' + esc(t(k)) + '</button>').join('') + '</div><table class="ek-tab"><thead><tr><td></td><th scope="col">' + esc(t('usual')) + '</th><th scope="col">' + esc(t('fr')) + '</th></tr></thead><tbody>' + ['kcal', 'carbs', 'eur', 'min'].map(rowOf).join('') + '</tbody></table>' +
            '<p class="ek-small">' + (span === 'd' ? esc(t('avg')) + ' ' : '') + esc(t('allEst')) + '</p>' + (little(pl) ? '<p class="ek-sub">' + esc(t('little')) + '</p>' : '') + '</section>';
    }
    /* a dish without a picture yet: its symbol, as big as a picture, so every box looks like the next one. What is kept as it is: known by its name */
    const ownTile = x => E.PICK.filter(q => q.k === 'ok' && q.n.indexOf(x.n) >= 0)[0], ownPic = x => { try { return W.LowiFoodPics.own(x.n); } catch (e) { return ''; } };
    const usualPic = x => { try { return W.LowiFoodPics.usual(x.k); } catch (e) { return ''; } };   /* what people eat now, as a photo (docs/COOK-PICTURES.md) */
    const altSign = id => { try { return W.LowiFoodPics.sign(id) || PLATE; } catch (e) { return PLATE; } };
    const PLATE = '\u{1F37D}\uFE0F', signOf = x => { const q = x.k === 'ok' ? ownTile(x) : E.PICK.filter(y => y.k === x.k)[0]; return q ? q.sign : PLATE; };
    function mealsHTML(pl, young) {
        /* one dish, one box (1 Jan 2027, night: "why are there so many images repeating?"): eat-core.js share() gives every meal a dish of its own; where there are more meals than fitting dishes, they stand in one box. The same "With it" line is not said twice either */
        const l = [], by = {}, said = {}; pl.rows.forEach(r => { const k = r.alt && !young ? r.alt.id : ''; if (k && by[k]) { by[k].also.push(r.x.n); return; } const q = Object.assign({ also: [r.x.n] }, r); if (k) by[k] = q; l.push(q); });
        const n = all || l.length <= 7 ? l.length : 6, sideOnce = r => { const s = r.side ? r.side.n[li()] : ''; if (!s || said[s]) return ''; said[s] = 1; return '<small>' + esc(t('side', { n: s })) + '</small>'; };
        /* 2 Jan 2027 (the owner: "people don't understand what they're seeing ... I had to manually explain it to her"): said in words above it, and every meal is
           one box with both plates: left what they eat now, right what they eat instead */
        const half = (src, k, n, x) => '<span class="ek-h' + (src ? '' : ' is-w') + '"><em>' + esc(t(k)) + '</em>' + (src ? '<img src="' + esc(src) + '" alt="" loading="lazy" decoding="async">' : '') + '<b>' + esc(n) + '</b><small>' + esc(fmt(x.kcal) + ' kcal · ' + eur(x.eur)) + '</small></span>';
        return '<div class="ek-bah"><h2>' + esc(t(young ? 'meals' : 'baH')) + '</h2>' + (young ? '' : '<p>' + esc(t('baS')) + '</p>') + '</div>' + l.slice(0, n).map(r => {
            if (young || !r.alt) { const src = ownPic(r.x) || usualPic(r.x); return '<div class="bx-t bx-3 bx-low bx-k-grey ek-m">' + (src ? '<img src="' + esc(src) + '" alt="" loading="lazy" decoding="async">' : '<i class="ek-sg" data-emoji aria-hidden="true">' + signOf(r.x) + '</i>') + '<span class="ek-was"><span>' + esc(t('perW', { n: amount(r.x.week) })) + '</span></span><b>' + esc(r.x.n) + '</b>' + (young ? '' : '<small>' + (r.keep ? SV(IC.ok, 16) : '') + esc(t(r.keep ? 'fine' : 'stays')) + '</small>') + '</div>'; }
            return '<button type="button" class="bx-t bx-low bx-k-amber ek-ba" data-ek="rec" data-id="' + esc(r.alt.id) + '" data-side="' + (r.side ? esc(r.side.n[0]) : '') + '">' + half(usualPic(r.x), 'baN', r.also.join(', '), r.x) + '<i class="ek-to" aria-hidden="true">' + SV(IC.go, 26) + '</i>' + half(pic(r.alt.id), 'baB', r.alt.n[li()], r.alt) + sideOnce(r) + '</button>';
        }).join('') + (n < l.length ? '<button type="button" class="bx-t bx-low bx-k-amber ek-fm" data-ek="all">' + esc(t('all', { n: l.length })) + '</button>' : '');
    }
    /* right under the meals: how more of them come in */
    const addHTML = () => (live() || err ? tellHTML() + '<button type="button" class="ek-link ek-adm" data-ek="mine">' + esc(t('adM')) + '</button>' : '<section class="bx-t bx-mid bx-k-violet ek-add"><h3>' + esc(t('adH')) + '</h3><p class="ek-sub">' + esc(t('adS')) + '</p><a class="bx-btn is-ghost" data-ek="tell" href="' + HELPER.open + '" target="_blank" rel="noopener">' + SV(IC.say, 22) + '<span>' + esc(t('adG')) + '</span></a><button type="button" class="ek-link" data-ek="mine">' + esc(t('adM')) + '</button></section>');
    /* small boxes stand in pairs; an odd one takes the whole row */
    const pairs = l => { l = l.filter(Boolean); return l.length % 2 ? l.slice(0, -1).join('') + l[l.length - 1].replace(' bx-3 ', ' ') : l.join(''); };
    function html() {
        const p = prof(), close = '<button type="button" class="ek-x" data-ek="close" aria-label="' + esc(t('x')) + '">' + SV(IC.back, 22) + '</button>', wrap = h => '<div class="ek">' + close + '<div class="bx ek-box">' + h + '</div></div>', a = ask();
        if (!E.ready(p)) return wrap('<section class="bx-t bx-high bx-top bx-k-teal ek-start"><h2>' + esc(t('pickH')) + '</h2><p class="ek-lead">' + esc(t('pickS')) + '</p></section>' + hint(p) + tellHTML() + tiles(sel) + '<div class="ek-go' + (live() ? ' is-still' : '') + '"' + (sel.length ? '' : ' hidden') + '><button type="button" class="bx-btn" data-ek="save">' + esc(t('save')) + '</button></div>');
        const o = Object.assign(opt(), { names }), young = E.wayOf(p, o.who) === 'young', way = E.wayOf(p, o.who), news = a && a.got ? '<button type="button" class="bx-t bx-low bx-k-violet ek-row" data-ek="mine"><i class="bx-i" aria-hidden="true">' + SV(IC.ok) + '</i><span><b>' + esc(t('mNew', { c: a.got })) + '</b><small>' + esc(t('mLook')) + '</small></span>' + SV(IC.go, 20) + '</button>' : '';
        if (o.who.age == null) return wrap('<section class="bx-t bx-high bx-top bx-k-amber ek-q">' + askAge() + '</section>' + hint(p) + news + small('mine', 'mine', 'mineS', 'teal', IC.pen).replace(' bx-3 ', ' bx-end '));
        const pl = E.plan(p, Object.assign({}, o, { span })), wk = young ? null : E.plan(p, Object.assign({}, o, { span: 'w' })), fh = young ? '' : filmHTML(pl), calm = / bx-high /.test(fh), w = weekLine(p);
        const money = wk ? '<div class="bx-t bx-3 bx-low bx-k-green ek-s"><i class="bx-i" aria-hidden="true">' + SV(IC.eur) + '</i><b>' + esc(eur(wk.friendly.eur)) + '</b><small>' + esc(t('money') + ', ' + t('was', { c: eur(wk.usual.eur) })) + '</small></div>' : '', bd = wk ? E.budget(p, wk) : null;
        const weigh = !young && W.LowiBodyStats && W.LowiBodyStats.open ? small('weight', w ? w.split(' · ')[0] : t('weight'), w ? w.split(' · ')[1] || '' : t('wkNone'), 'blue', IC.kg) : '';
        const shop = W.LowiShop ? W.LowiShop.box() : '';   /* 1 Jan 2027: the shopping list of the week, one tap (eat-shop.js) */
        const gift = W.LowiEatGift ? W.LowiEatGift.box() : '';   /* somebody filled this Kitchen in: look through it, or take it instead of your own (eat-gift.js) */
        return wrap(fh + (calm ? gift + shop : '') + nextHTML(p, o, young, calm) + (calm ? '' : gift + shop) + mealsHTML(pl, young) + addHTML() + news + askHTML(p, young) + (young ? '<section class="bx-t bx-mid bx-k-violet ek-two"><p class="ek-sub">' + esc(t('yTwo')) + '</p></section>' : twoHTML(pl)) +
            (young ? '' : '<section class="bx-t bx-mid bx-k-teal ek-q"><h3>' + esc(t('way')) + '</h3>' + (E.strictOk(p) ? chips('way', [['slow', t('slow')], ['strict', t('strict')]], [way]) : '') + '<p class="ek-sub">' + esc(!E.strictOk(p) ? t('strictNo') + ' ' + t('slowS') : t(way + 'S')) + '</p></section>') +
            pairs([weigh, money]) +
            '<section class="bx-t bx-low bx-k-grey ek-notes"><p>' + esc(t('doc')) + '</p>' + (young ? '' : '<p>' + esc(t('house')) + '</p>') + (bd ? '<p>' + esc(t(bd.ok ? 'bOk' : 'bOver', { c: eur(bd.cost), b: eur(bd.week) })) + '</p>' : '') + '</section>' +
            '<button type="button" class="bx-t bx-low bx-end bx-k-red ek-row" data-ek="del"><span><b>' + esc(t(sure > Date.now() ? 'del2' : 'del')) + '</b></span></button>');
    }
    /* before there are meals: what they lead to */
    const hint = p => (SF() && E.wayOf(p, opt().who) !== 'young' ? '<p class="bx-t bx-low bx-k-pink ek-hint">' + SV(IC.film, 26) + '<span>' + esc(t('vidH')) + '</span></p>' : '');
    let sig = '';
    function paint() { if (!ov) return; const h = html(); if (h === sig) return; sig = h; const a = D.activeElement, key = a && ov.contains(a) ? keyOf(a) : ''; ov.innerHTML = h; if (key) { const n = ov.querySelector(key); if (n) n.focus({ preventScroll: true }); } }
    const keyOf = b => (b.getAttribute('data-ek') ? ['data-ek', 'data-q', 'data-v', 'data-id'].map(k => (b.getAttribute(k) ? '[' + k + '="' + CSS.escape(b.getAttribute(k)) + '"]' : '')).join('') : '');

    /* ---------- the one page over it: Change my meals ---------- */
    function page(kind, h) {
        const R = R2(); if (!R || !R.sheet) return null; if (sheet && sheetKind === kind) { const b = sheet.querySelector('.ek-page'); if (b) b.innerHTML = h; return sheet; } shut();
        css(); sheet = R.sheet('<div class="ek ek-page" data-noi18n>' + h + '</div>', { full: true, cls: 'ek-ov', onClose: () => { words(); if (kind === 'copied' && W.LowiCopied) W.LowiCopied.gone(); sheet = null; sheetKind = ''; paint(); } }); sheetKind = kind; if (R.xBottom) R.xBottom(sheet); return sheet;
    }
    function shut() { if (sheet) { try { R2().close(sheet); } catch (e) { } sheet = null; sheetKind = ''; } }
    function mineHTML() {
        const p = prof(), q = k => '<section class="bx-t bx-low bx-k-blue ek-q"><h3>' + esc(t(Q[k])) + '</h3>' + question(k, p) + '</section>';
        return '<div class="bx-h ek-ph"><h2>' + esc(t('meals')) + '</h2></div><div class="bx ek-box"><section class="bx-t bx-mid bx-top bx-k-teal ek-list">' + p.items.map(x => '<div class="ek-it"><span><b>' + esc(x.n) + '</b><small>' + esc(t('perW', { n: amount(x.week) }) + ' · ' + fmt(x.kcal) + ' kcal') + '</small></span>' + [['less', '\u2212', 'less'], ['moreO', '+', 'more']].map(y => '<button type="button" data-ek="' + y[2] + '" data-id="' + esc(x.id) + '" aria-label="' + esc(t(y[0], { n: x.n })) + '">' + y[1] + '</button>').join('') + '<button type="button" class="ek-rm" data-ek="rm" data-id="' + esc(x.id) + '" aria-label="' + esc(t('rm', { n: x.n })) + '">' + SV(IC.x, 20) + '</button></div>').join('') + '</section>' +
            '<div class="bx-h ek-ph"><h2>' + esc(t('add')) + '</h2></div>' + tiles(p.items.map(E.tileOf)) + '<div class="bx-h ek-ph"><h2>' + esc(t('ask')) + '</h2></div>' + (bday() == null ? '<section class="bx-t bx-low bx-k-blue ek-q">' + askAge() + '</section>' : '') + ['avoid', 'never', 'care', 'goal', 'budget', 'blood'].map(q).join('') +
            '<button type="button" class="bx-btn" data-ek="done">' + esc(t('done')) + '</button></div>';
    }
    function mine() { const a = ask(); if (a && a.got) askPut(null); page('mine', mineHTML()); }
    /* what stands in the two fields; they are only read when the page is there */
    function words() { const a = D.getElementById('ekNever'), b = D.getElementById('ekBlood'); if (!a && !b) return; const p = prof(); if (!E.ready(p)) return; if (a) p.never = a.value; if (b) p.blood = b.value || null; put(E.clean(p)); }
    function pickOne(b) {
        words(); const p = prof(), q = b.getAttribute('data-q'), v = b.getAttribute('data-v'), flip = l => { l = (l || []).slice(); if (v === 'none') return l.indexOf('none') >= 0 ? null : ['none']; l = l.filter(x => x !== 'none'); const i = l.indexOf(v); if (i >= 0) l.splice(i, 1); else l.push(v); return l.length ? l : null; };
        if (q === 'qAvoid') p.avoid = flip(p.avoid); else if (q === 'qCare') p.care = flip(p.care); else if (q === 'qGoal') p.goal = p.goal === v ? '' : v; else if (q === 'qBudget') p.budget = p.budget === +v ? null : +v; else if (q === 'way') p.way = v; else if (q === 'qAge') p.adult = v === 'adult';
        /* several can be true: the question stays until Done; "Nothing" ends it */
        const k = q === 'qAvoid' ? 'avoid' : q === 'qCare' ? 'care' : ''; if (k && !sheet) asking = p[k] && p[k][0] !== 'none' ? k : ''; put(E.clean(p)); redraw();
    }
    function redraw() { if (sheetKind === 'mine') { const sc = sheet.querySelector('.r2-sh'), y = sc ? sc.scrollTop : 0, a = D.activeElement, key = a && sheet.contains(a) ? keyOf(a) : ''; page('mine', mineHTML()); if (sc) sc.scrollTop = y; if (key) { const n = sheet.querySelector(key); if (n) n.focus({ preventScroll: true }); } } paint(); }
    /* ---------- 1 Jan 2027: the day as one video (studio/day-film.js). It is made in the Studio; here stands where it is, and the finished one plays ---------- */
    let FILM = null, filmAt = 0, filmWho = '';
    const SF = () => { const F = W.LowiStudioFrame; return F && F.day && F.on && F.on() ? F : null; };
    /* only for the page on this phone that asks "how do you want to look?" (studio/day-film.js): the numbers stand there already, nothing of it is sent */
    const bodyNow = () => { const h = (W.S && W.S.health) || {}; return { kg: +h.weight || '', cm: +h.heightCm || '' }; };
    const film = () => E.film(prof(), Object.assign(opt(), { names, li: li() }));
    /* 1 Jan 2027, night ("the vlog part is confusing ... did you remove it? That's the main thing people want to use"): this box always stands first
       for an adult, whatever state the vlog is in, and always says the one next thing. The brightest box of the page and its one filled button: what the film shows, in two frames (before: the usual meal, after: the picture of the better one) */
    function frames(pl) {
        const r = (pl ? pl.rows : []).filter(x => x.alt && pic(x.alt.id) && x.x.slot !== 'x').sort((a, b) => (a.x.slot === 'd' ? 0 : 1) - (b.x.slot === 'd' ? 0 : 1) || b.x.week - a.x.week)[0]; if (!r) return '';
        /* 2 Jan 2027 ("Why is there still an emoji?"): without a photo of the usual meal the good one stands alone, wide; two photos or one, never a symbol */
        if (!usualPic(r.x)) return '<div class="ek-fr is-one" aria-hidden="true"><span><img src="' + esc(pic(r.alt.id)) + '" alt="" decoding="async"></span></div>';
        return '<div class="ek-fr" aria-hidden="true"><span><img src="' + esc(usualPic(r.x)) + '" alt="" decoding="async"><em>' + esc(t('vidB')) + '</em></span><span><img src="' + esc(pic(r.alt.id)) + '" alt="" decoding="async"><em>' + esc(t('vidA')) + '</em></span></div>';
    }
    const fBox = (a, k, ks, go, pl, more) => '<section class="bx-t bx-high bx-top bx-k-pink ek-film is-new"><h2>' + SV(IC.film, 26) + '<span>' + esc(t(k, { h: HELPER.name })) + '</span></h2>' + frames(pl) + '<p class="ek-sub">' + esc(t(ks, { h: HELPER.name })) + '</p><button type="button" class="bx-btn" data-ek="' + a + '">' + esc(t(go)) + '</button>' + (more || '') + '</section>';
    function filmHTML(pl) {
        const G = W.LowiEatGift, f = film(), v = SF() ? FILM : null, gv = G && !(v && v.url && v.done) ? G.film(!!(SF() && f.day && !(v && v.id))) : '';   /* a film that was put here for this person (eat-gift.js) stands where their own would, until they have their own */
        if (gv) return gv + (v && v.id ? '<button type="button" class="bx-t bx-mid bx-k-pink ek-row" data-ek="filmjob"><i class="bx-i" aria-hidden="true">' + SV(IC.film) + '</i><span><b>' + esc(t(v.state === 'preview_ready' ? 'vidP' : 'vidW')) + '</b></span>' + SV(IC.go, 20) + '</button>' : '');
        if (!SF()) return '';
        if (v && v.done && v.pics && f.day) return fBox('film', 'vidX', 'vidXS', 'vidXG', pl, '<button type="button" class="ek-link" data-ek="filmjob">' + esc(t('vidXO')) + '</button>');   /* 2 Jan 2027: a film of pictures had been taken as the finished one */
        if (v && v.url && v.done) return '<section class="bx-t bx-high bx-top bx-k-pink ek-film"><h3>' + esc(t('vid')) + '</h3><video controls playsinline preload="metadata" src="' + esc(v.url) + '" aria-label="' + esc(t('vid')) + '"></video><button type="button" class="bx-btn" data-ek="filmjob">' + esc(t('vidO')) + '</button>' + (f.day ? (f.key !== v.key ? '<p class="ek-sub">' + esc(t('vidC')) + '</p>' : '') + '<button type="button" class="ek-link" data-ek="film">' + esc(t('vidN')) + '</button>' : '') + '</section>';
        if (v && v.id && !v.done) return v.state === 'preview_ready' ? fBox('filmjob', 'vidP', 'vidPS', 'vidLook', pl) : fBox('filmjob', ...(v.state === 'queued' ? ['vidQ', 'vidQS', 'vidQG'] : ['vidW', 'vidWS', 'vidWG']), pl, f.day && f.key !== v.key ? '<button type="button" class="ek-link" data-ek="film">' + esc(t('vidN')) + '</button>' : '');
        return f.day ? fBox('film', 'vid', 'vidS', 'vidGo', pl) : f.why === 'few' || f.why === 'little' ? fBox('mine', 'vid', 'vidF', 'vidFG', pl) : '';
    }
    /* asked when the Kitchen opens and when the Studio closes again, only for somebody with an account */
    function filmLoad(force) {
        let a = null; try { a = JSON.parse(localStorage.getItem('lowi.auth') || 'null'); } catch (e) { } const u = a && a.user; if (!SF() || !u || !u.id || u.is_anonymous || !a.access_token) { FILM = null; return; }
        if (filmWho !== u.id) { FILM = null; filmAt = 0; filmWho = u.id; } if (!force && Date.now() - filmAt < 60000) return; filmAt = Date.now();
        fetch(API, { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + a.access_token }, body: JSON.stringify({ action: 'day_film' }) }).then(r => (r.ok ? r.json() : null)).then(j => {
            if (!j || filmWho !== u.id) return; const was = JSON.stringify(FILM && [FILM.id, FILM.state, FILM.done]); FILM = j.film && j.film.id ? j.film : null; if (FILM && W.LowiInvite) W.LowiInvite.usedBy([FILM]); if (JSON.stringify(FILM && [FILM.id, FILM.state, FILM.done]) === was) return;
            paint();
        }).catch(() => { });
    }
    const API = 'https://vnfwmifmsfecascwaody.supabase.co/functions/v1/studio-mcp';
    W.addEventListener('lowi:studio-frame', e => { if (e.detail && e.detail.open === false && ov) filmLoad(true); });
    function act(a, b, e) {
        const id = b.getAttribute('data-id'), v = b.getAttribute('data-v');
        if (a === 'tile') { if (sheet) { words(); put(E.toggleTile(prof(), id, li())); return gone(); } const i = sel.indexOf(id), on = i < 0; if (on) sel.push(id); else sel.splice(i, 1); b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); const s = ov.querySelector('.ek-go'); if (s) s.hidden = !sel.length; sig = ''; }
        else if (a === 'wide') { wide[v] = 1; redraw(); } else if (a === 'save') { if (!sel.length) return; const p = prof(); p.items = E.fromTiles(sel, li()); p.at = Date.now(); sel.length = 0; put(E.clean(p)); paint(); top(); }
        else if (a === 'tell') tell(); else if (a === 'untell') { const x = live(); askPut(null); err = ''; paint(); if (x && x.reg) door('done', x.k); } else if (a === 'get') { const I = W.LowiInvite; if (I) return I.open(); copy(HELPER.code, () => { }); W.open(HELPER.get, '_blank', 'noopener'); } else if (a === 'clear') { err = ''; paint(); } else if (a === 'signin') { err = ''; try { W.LowiOneDoor.open({ why: 'start' }); } catch (x) { } }
        else if (a === 'how') { const p = prof(), n = E.next(p, Date.now(), Object.assign(opt(), { names, skip })); if (!n) return; if (n.alt) recipe(n.alt.id, n.way === 'slow' ? sideFor(n.x) : null); else youngRecipe(n.x); }
        else if (a === 'turn') { skip += turn(prof(), Object.assign(opt(), { names })); paint(); } else if (a === 'rec') recipe(id, sideOf(b.getAttribute('data-side'))); else if (a === 'span') { span = v; paint(); } else if (a === 'all') { all = true; paint(); } else if (a === 'pick') pickOne(b);
        else if (a === 'asked') { asking = ''; paint(); } else if (a === 'later') { asking = ''; const p = prof(); p.skip.push(v); put(E.clean(p)); paint(); } else if (a === 'mine') mine(); else if (a === 'done') shut(); else if (a === 'weight') { try { W.LowiBodyStats.open(); } catch (x) { } }
        else if (a === 'less' || a === 'more') { words(); put(E.step(prof(), id, a === 'more' ? 1 : -1)); redraw(); } else if (a === 'rm') { words(); const p = prof(); p.items = p.items.filter(x => x.id !== id); put(p); gone(); }
        else if (a === 'film') { const F = SF(), f = film(); if (F && f.day) F.day({ day: f.day, key: f.key, life: f.life, body: bodyNow() }, { from: b }); } else if (a === 'filmjob') { const F = SF(); if (F && FILM) F.day({ job: FILM.id }, { from: b }); } else if (a === 'close') close();
        else if (a === 'del') { if (sure > Date.now()) { const x = live(); sure = 0; skip = 0; all = false; put(null); askPut(null); if (W.LowiEatGift) W.LowiEatGift.gone(); paint(); top(); if (x && x.reg) door('done', x.k); } else { sure = Date.now() + 6000; paint(); setTimeout(paint, 6100); } }
    }
    /* the last meal taken away: the food tiles again */
    function gone() { if (!E.ready(prof())) { shut(); paint(); top(); } else redraw(); }
    function top() { if (!ov) return; let n = ov; while (n && n !== D.documentElement) { if (n.scrollTop) n.scrollTop = 0; n = n.parentElement; } }
    const sideOf = s => { let y = null; Object.keys(E.SIDE).forEach(k => E.SIDE[k].forEach(z => { if (s && z[0][0] === s) y = z; })); return y ? { n: y[0] } : null; };
    const sideFor = x => { const r = E.plan(prof(), Object.assign(opt(), { names })).rows.filter(q => q.x.id === x.id)[0]; return r && r.side ? { n: r.side.n } : null; };
    D.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-ek]'); if (!b || !b.closest('#fdOv,.ek-ov')) return; const a = b.getAttribute('data-ek'); e.preventDefault(); act(a, b, e); });
    function open() { if (ov) return true; css(); sig = ''; err = ''; asking = ''; ov = D.createElement('section'); ov.id = 'fdOv'; ov.className = 'ek-ovl'; ov.setAttribute('data-noi18n', ''); ov.setAttribute('aria-label', ['Kitchen', 'Küche', 'Cocina'][li()]); D.body.appendChild(ov); paint(); look(); filmLoad(); if (W.LowiEatGift) W.LowiEatGift.look(); return true; }
    function close() { if (!ov) return; clearTimeout(timer); ov.remove(); ov = null; sig = ''; }
    /* the day two ways, for a door that asks for it */
    function day() { open(); const x = ov && ov.querySelector('.ek-two'); if (x) x.scrollIntoView({ block: 'start' }); }
    D.addEventListener('keydown', e => { if (e.key !== 'Escape' || !ov || ov.hasAttribute('data-w3emb') || e.defaultPrevented) return; try { if (R2() && R2().openCount && R2().openCount() > 0) return; } catch (x) { } e.preventDefault(); close(); });
    W.addEventListener('lowi:lang', () => { sig = ''; redraw(); });
    ['focus', 'lowi:state'].forEach(n => W.addEventListener(n, () => { if (ov) setTimeout(() => { paint(); if (n === 'focus') look(); }, 60); })); D.addEventListener('visibilitychange', () => { if (ov && D.visibilityState === 'visible') look(); });
    /* a photo of a meal makes the estimates better. It is never needed, and nothing is asked for it */
    W.addEventListener('lowi:meal-logged', e => { const d = e && e.detail || {}, m = d.macros || {}; if (!d.photo && d.via !== 'chat') return; const kcal = m.kcal != null ? m.kcal : m.cal, carbs = m.carbs != null ? m.carbs : m.net; if (kcal == null) return; const p = prof(); if (!E.ready(p)) return; const q = E.photo(p, { t: d.title, kcal, carbs }, Date.now()); if (q.seen.length !== p.seen.length || q.seen.length === 60) { put(q); setTimeout(paint, 60); } });
    /* what the shopping list (eat-shop.js) needs of this page: the same words, prices, pictures and the same plan */
    const week = () => { const p = prof(), o = Object.assign(opt(), { names }); return { plan: E.ready(p) && o.who.age != null ? E.plan(p, Object.assign({}, o, { span: 'w' })) : null, young: E.wayOf(p, o.who) === 'young' }; };
    const kit = { li, esc, eur, fmt, SV, css, pic, copy, prof, week, ownPic: x => (x ? ownPic(x) : ''), sign: d => (d.alt ? altSign(d.alt.id) : signOf(d.x)), recipe: id => recipe(id, null), tiles, mine, wide: g => { wide[g] = 1; }, paint: () => { sig = ''; paint(); }, allergy: () => { const a = prof().avoid; return a && a[0] !== 'none' ? t('allergy') : ''; } };
    W.LowiKitchen = { open, close, isOpen: () => !!ov, day, kit, state: () => ({ ready: E.ready(prof()), ask: live() ? live().seen ? 'seen' : live().reg ? 'open' : 'new' : '', err, page: sheetKind }), _put: put, _look: look };
})(typeof window !== 'undefined' ? window : null);
