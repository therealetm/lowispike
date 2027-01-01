/* LOWiSPIKE: the Kitchen (1 Jan 2027). The owner: "For the user who cannot be bothered. THE USER TALKS ONCE", and the app does everything
   else. Not a shop, not a cooking game, not a recipe browser. At most three compartments:
     1 teal    Just talk: say once what you eat. Afterwards a small row, Tell more.
     2 amber   Next meal: ONE meal, what you usually have at this time as its like-for-like alternative. One button: Show me how.
     3 violet  Your day, two ways: what you usually eat and the friendly version, and one line about this week. Its page has day, week,
               month and year, every meal with its alternative, what is still missing, and the two ways (strict, gentle).
   Before the first talk there is only compartment 1 and one quiet line: no example numbers, no empty bars.
   The engine is eat-core.js, the recipes eat-recipes.js, the pictures eat-pics.js, the reading supabase/functions/lowi-ai (action eat).
   The profile lives in S.health.eat: with the health data, on this phone, never in the cloud copy. No XP here. Nothing opens by itself.
   window.LowiKitchen keeps its name, so every old door (the cart, the links, the challenge link) lands here. */
(function (root) {
    'use strict';
    const S = {
        talk: ['Just talk.', 'Erzähl einfach.', 'Solo cuéntalo.'], talkS: ['Say once what you eat. The rest is done for you.', 'Sag einmal, was du isst. Den Rest macht die App.', 'Di una vez lo que comes. El resto lo hace la app.'],
        hintH: ['Say it all in one go, in your own words:', 'Sag alles auf einmal, in deinen Worten:', 'Dilo todo de una vez, con tus palabras:'],
        h1: ['What you eat and drink on a normal day', 'Was du an einem normalen Tag isst und trinkst', 'Qué comes y bebes en un día normal'], h2: ['Where you buy it and what it costs', 'Wo du es kaufst und was es kostet', 'Dónde lo compras y cuánto cuesta'],
        h3: ['Allergies, medicine, what you never eat', 'Allergien, Medikamente, was du nie isst', 'Alergias, medicinas, lo que nunca comes'], h4: ['Your goal and your food money per week', 'Dein Ziel und dein Essensgeld pro Woche', 'Tu meta y tu dinero para comida a la semana'],
        mic: ['Start talking', 'Jetzt erzählen', 'Empezar a hablar'], stop: ['Done talking', 'Fertig erzählt', 'Ya está'], listen: ['I am listening', 'Ich höre zu', 'Te escucho'], drop: ['Stop and throw away', 'Abbrechen und löschen', 'Cancelar y borrar'],
        or: ['Or instead:', 'Oder so:', 'O bien:'], type: ['Type it', 'Tippen', 'Escribir'], shot: ['Receipt photo', 'Foto vom Kassenbon', 'Foto del ticket'], file: ['Bank file', 'Datei der Bank', 'Archivo del banco'],
        limit: ['Free, up to {n} times a day, 3 minutes each.', 'Kostenlos, bis zu {n}-mal am Tag, je 3 Minuten.', 'Gratis, hasta {n} veces al día, 3 minutos cada vez.'],
        priv: ['An AI from Google reads it. What it finds is kept on this phone only.', 'Eine KI von Google liest es. Was sie findet, bleibt nur auf diesem Handy.', 'Lo lee una IA de Google. Lo que encuentra se queda solo en este móvil.'],
        fileS: ['CSV from your bank. Your phone keeps only food shops, added up; the rest is never sent.', 'CSV von deiner Bank. Dein Handy nimmt nur Lebensmittelläden, zusammengezählt; der Rest wird nie gesendet.', 'CSV de tu banco. Tu móvil solo toma tiendas de comida, sumadas; el resto nunca se envía.'],
        typeP: ['For example: two rolls with cheese in the morning, a döner at noon, pasta at night, cola every day …', 'Zum Beispiel: morgens zwei Brötchen mit Käse, mittags ein Döner, abends Nudeln, jeden Tag Cola …', 'Por ejemplo: dos panecillos con queso, un döner al mediodía, pasta de noche, cola cada día …'], send: ['Done', 'Fertig', 'Listo'],
        work: ['Reading what you told me. This takes a few seconds.', 'Ich lese, was du erzählt hast. Das dauert ein paar Sekunden.', 'Leo lo que me contaste. Tarda unos segundos.'],
        quiet: ['Your meals show up here after that.', 'Danach stehen hier deine Mahlzeiten.', 'Después verás aquí tus comidas.'], more: ['Tell more', 'Mehr erzählen', 'Contar más'],
        next: ['Next meal', 'Nächste Mahlzeit', 'Próxima comida'], inst: ['instead of {n}', 'statt {n}', 'en vez de {n}'], how: ['Show me how', 'Zeig mir, wie', 'Enséñame cómo'],
        two: ['Your day, two ways', 'Dein Tag, zweimal', 'Tu día, de dos formas'], usual: ['Usual', 'Wie immer', 'Como siempre'], fr: ['Friendly', 'Besser', 'Mejor'], est: ['estimates', 'geschätzt', 'estimado'],
        wkOn: ['This week: {k} · on track', 'Diese Woche: {k} · auf Kurs', 'Esta semana: {k} · vas bien'], wkSame: ['This week: {k} · steady', 'Diese Woche: {k} · stabil', 'Esta semana: {k} · estable'], wkUp: ['This week: {k} · that is normal now and then', 'Diese Woche: {k} · das ist mal normal', 'Esta semana: {k} · a veces es normal'], wkFast: ['This week: {k} · that is fast, eat enough', 'Diese Woche: {k} · das ist schnell, iss genug', 'Esta semana: {k} · es rápido, come suficiente'], wk: ['This week: {k}', 'Diese Woche: {k}', 'Esta semana: {k}'],
        qAge: ['How old are you?', 'Wie alt bist du?', '¿Cuántos años tienes?'], qAgeS: ['Who is still growing never gets less food here.', 'Wer noch wächst, bekommt hier nie weniger zu essen.', 'Quien aún crece nunca recibe aquí menos comida.'], ageY: ['Under 18', 'Unter 18', 'Menos de 18'], ageA: ['18 or older', '18 oder älter', '18 o más'],
        little: ['That is too little for a whole day. Tell more of what you eat, or take a bigger portion.', 'Das ist zu wenig für einen ganzen Tag. Erzähl mehr von deinem Essen oder nimm eine größere Portion.', 'Es muy poco para un día entero. Cuenta más de lo que comes o sírvete una ración más grande.'],
        wkNone: ['No weight this week yet', 'Diese Woche noch kein Gewicht', 'Esta semana aún sin peso'],
        d: ['Day', 'Tag', 'Día'], w: ['Week', 'Woche', 'Semana'], m: ['Month', 'Monat', 'Mes'], y: ['Year', 'Jahr', 'Año'], span: ['Show a day, a week, a month or a year', 'Tag, Woche, Monat oder Jahr zeigen', 'Ver día, semana, mes o año'],
        kcal: ['Calories', 'Kalorien', 'Calorías'], carbs: ['Carbs', 'Kohlenhydrate', 'Hidratos'], eur: ['Cost', 'Kosten', 'Coste'], min: ['Time', 'Zeit', 'Tiempo'],
        allEst: ['All numbers are estimates.', 'Alle Zahlen sind geschätzt.', 'Todos los números son estimaciones.'], meals: ['Your meals', 'Deine Mahlzeiten', 'Tus comidas'], perW: ['{n}x a week', '{n}x pro Woche', '{n}x por semana'],
        fine: ['Good as it is', 'Passt so', 'Está bien así'], noAlt: ['No alternative that suits you yet', 'Noch keine Alternative, die zu dir passt', 'Aún sin alternativa para ti'],
        way: ['How strict?', 'Wie streng?', '¿Cómo de estricto?'], strict: ['Strict', 'Streng', 'Estricto'], slow: ['Gentle', 'Sanft', 'Suave'], strictS: ['About 66 g of carbs a day, no starch.', 'Etwa 66 g Kohlenhydrate am Tag, keine Stärke.', 'Unos 66 g de hidratos al día, sin almidón.'], slowS: ['About 120 g of carbs a day. Lentils or sweet potato with meals, little cheese.', 'Etwa 120 g Kohlenhydrate am Tag. Linsen oder Süßkartoffel dazu, wenig Käse.', 'Unos 120 g de hidratos al día. Lentejas o boniato, poco queso.'],
        strictNo: ['Strict only together with your doctor, because of what you told me.', 'Streng nur zusammen mit deinem Arzt, wegen dem, was du erzählt hast.', 'Estricto solo con tu médico, por lo que me contaste.'],
        doc: ['You take medicine, are pregnant or have a kidney illness? Ask your doctor before you change what you eat.', 'Du nimmst Medikamente, bist schwanger oder hast eine Nierenkrankheit? Frag deinen Arzt, bevor du dein Essen umstellst.', '¿Tomas medicinas, estás embarazada o tienes una enfermedad renal? Pregunta a tu médico antes de cambiar lo que comes.'],
        house: ['No pork, alcohol, keto sweets or zero drinks: that is our house rule, not a fact about blood sugar.', 'Kein Schwein, Alkohol, Keto-Süßes und keine Zero-Getränke: Das ist unsere Hausregel, keine Tatsache über Blutzucker.', 'Sin cerdo, alcohol, dulces keto ni bebidas zero: es nuestra regla de casa, no un hecho sobre el azúcar en sangre.'],
        miss: ['Still missing: {l}', 'Es fehlt noch: {l}', 'Aún falta: {l}'], answer: ['Answer now', 'Jetzt beantworten', 'Responder ahora'], mAvoid: ['allergies', 'Allergien', 'alergias'], mCare: ['medicine', 'Medikamente', 'medicinas'], mGoal: ['your goal', 'dein Ziel', 'tu meta'], mNever: ['what you never eat', 'was du nie isst', 'lo que nunca comes'], mBudget: ['food money per week', 'Essensgeld pro Woche', 'dinero para comida'], mBlood: ['blood results', 'Blutwerte', 'análisis de sangre'],
        bOk: ['Friendly costs about {c} a week. Your limit is {b}.', 'Besser kostet etwa {c} pro Woche. Deine Grenze ist {b}.', 'Mejor cuesta unos {c} a la semana. Tu límite es {b}.'], bOver: ['Friendly costs about {c} a week, more than your {b}.', 'Besser kostet etwa {c} pro Woche, mehr als deine {b}.', 'Mejor cuesta unos {c} a la semana, más que tus {b}.'],
        got: ['This is what I understood', 'Das habe ich verstanden', 'Esto es lo que entendí'], gotS: ['Tap the X if something is wrong.', 'Tipp auf das X, wenn etwas nicht stimmt.', 'Toca la X si algo está mal.'], rm: ['Remove {n}', '{n} entfernen', 'Quitar {n}'],
        ask: ['A few things, asked only once', 'Ein paar Fragen, nur einmal', 'Unas preguntas, solo una vez'], qAvoid: ['What must not be in your food?', 'Was darf nicht in dein Essen?', '¿Qué no puede llevar tu comida?'], qCare: ['Is one of these true for you?', 'Trifft etwas davon auf dich zu?', '¿Te pasa algo de esto?'], qGoal: ['What do you want?', 'Was möchtest du?', '¿Qué quieres?'], qBudget: ['Food money per week', 'Essensgeld pro Woche', 'Dinero para comida a la semana'], qNever: ['What do you never eat?', 'Was isst du nie?', '¿Qué no comes nunca?'], qBlood: ['Blood results, if you have some', 'Blutwerte, wenn du welche hast', 'Análisis de sangre, si tienes'],
        none: ['Nothing', 'Nichts', 'Nada'], bloodP: ['for example HbA1c 5.9', 'zum Beispiel HbA1c 5,9', 'por ejemplo HbA1c 5,9'], neverP: ['for example mushrooms, olives', 'zum Beispiel Pilze, Oliven', 'por ejemplo champiñones, aceitunas'], save: ['Show my meals', 'Zeig mir meine Mahlzeiten', 'Ver mis comidas'],
        milk: ['Milk', 'Milch', 'Leche'], egg: ['Egg', 'Ei', 'Huevo'], nuts: ['Nuts', 'Nüsse', 'Frutos secos'], gluten: ['Gluten', 'Gluten', 'Gluten'], fish: ['Fish', 'Fisch', 'Pescado'], shellfish: ['Seafood', 'Meeresfrüchte', 'Marisco'], soy: ['Soy', 'Soja', 'Soja'], beef: ['Beef', 'Rind', 'Ternera'], meat: ['Meat', 'Fleisch', 'Carne'],
        peanut: ['Peanut', 'Erdnuss', 'Cacahuete'], sesame: ['Sesame', 'Sesam', 'Sésamo'], celery: ['Celery', 'Sellerie', 'Apio'], mustard: ['Mustard', 'Senf', 'Mostaza'], coconut: ['Coconut', 'Kokos', 'Coco'], poultry: ['Poultry', 'Geflügel', 'Ave'], pork: ['Pork', 'Schwein', 'Cerdo'], lamb: ['Lamb', 'Lamm', 'Cordero'], mushroom: ['Mushrooms', 'Pilze', 'Champiñones'], vegetarian: ['Vegetarian', 'Vegetarisch', 'Vegetariano'], vegan: ['Vegan', 'Vegan', 'Vegano'], seafood: ['All from the sea', 'Alles aus dem Meer', 'Todo del mar'],
        sugarmeds: ['Blood sugar medicine', 'Medikamente für Blutzucker', 'Medicina para el azúcar'], meds: ['Other medicine', 'Andere Medikamente', 'Otra medicina'], pregnant: ['Pregnant or breastfeeding', 'Schwanger oder stillend', 'Embarazo o lactancia'], kidney: ['Kidney illness', 'Nierenkrankheit', 'Enfermedad renal'], cnone: ['None of it', 'Nichts davon', 'Nada de esto'],
        lose: ['Lose weight', 'Abnehmen', 'Perder peso'], sugar: ['Calmer blood sugar', 'Ruhiger Blutzucker', 'Azúcar más estable'], keep: ['Stay as I am', 'So bleiben', 'Seguir como estoy'],
        yH: ['Your meal, made better', 'Dein Essen, noch besser', 'Tu comida, aún mejor'], yS: ['Keep it whole. Add two handfuls of vegetables, and water to drink.', 'Iss es ganz. Dazu zwei Handvoll Gemüse und Wasser.', 'Cómela entera. Añade dos puñados de verdura y agua.'], yTwo: ['Nothing is counted for you here. You need enough food, with its rice, pasta or bread. More vegetables and fruit, fewer sweet drinks.', 'Für dich wird hier nichts gezählt. Du brauchst genug zu essen, mit Reis, Nudeln oder Brot. Mehr Gemüse und Obst, weniger süße Getränke.', 'Aquí no se cuenta nada para ti. Necesitas comer suficiente, con arroz, pasta o pan. Más verdura y fruta, menos bebidas dulces.'],
        y1: ['Cook or buy it the way you always do.', 'Koch oder kauf es, wie du es immer machst.', 'Cocínala o cómprala como siempre.'], y2: ['Put two handfuls of vegetables beside it: cucumber, peppers, carrots, peas.', 'Leg zwei Handvoll Gemüse dazu: Gurke, Paprika, Möhren, Erbsen.', 'Añade dos puñados de verdura: pepino, pimiento, zanahoria, guisantes.'], y3: ['Water to drink. Fruit if you want something sweet after it.', 'Dazu Wasser. Obst, wenn du danach etwas Süßes willst.', 'Agua para beber. Fruta si quieres algo dulce después.'], veg: ['Vegetables', 'Gemüse', 'Verdura'], water: ['Water', 'Wasser', 'Agua'], fruit: ['Fruit', 'Obst', 'Fruta'], hand: ['2 handfuls', '2 Handvoll', '2 puñados'],
        kids: ['For the children: the same, with rice, pasta or bread beside it. Nobody cuts anything for children.', 'Für die Kinder: dasselbe, mit Reis, Nudeln oder Brot dazu. Bei Kindern wird nichts weggelassen.', 'Para los niños: lo mismo, con arroz, pasta o pan. A los niños no se les quita nada.'],
        perP: ['Estimate for one portion: {k}', 'Geschätzt für eine Portion: {k}', 'Estimado por ración: {k}'], side: ['With it: {n}', 'Dazu: {n}', 'Con: {n}'], allergy: ['With an allergy, read every label too.', 'Bei einer Allergie lies auch jedes Etikett.', 'Si tienes alergia, lee también cada etiqueta.'],
        per: ['Your period: dinners with more iron. Low energy these days is normal.', 'Deine Periode: abends mehr Eisen. Wenig Energie ist an diesen Tagen normal.', 'Tu regla: cenas con más hierro. Tener poca energía estos días es normal.'],
        week: ['Fakeaway week', 'Fakeaway-Woche', 'Semana fakeaway'], weekS: ['7 days of burger, pizza and co. One shopping trip.', '7 Tage Burger, Pizza und Co. Einmal einkaufen.', '7 días de hamburguesa, pizza y más. Una sola compra.'], del: ['Delete what you know about my food', 'Lösche, was du über mein Essen weißt', 'Borrar lo que sabes de mi comida'], del2: ['Tap again to delete it for good', 'Nochmal tippen: endgültig löschen', 'Toca otra vez para borrarlo del todo'],
        vid: ['Make a video of it', 'Mach ein Video daraus', 'Haz un vídeo de esto'], vidS: ['Your day before and after, with you in it', 'Dein Tag vorher und nachher, mit dir darin', 'Tu día antes y después, contigo dentro'],
        vidW: ['Your video is not finished yet', 'Dein Video ist noch nicht fertig', 'Tu vídeo aún no está listo'], vidWS: ['See where it stands', 'Schau nach, wie weit es ist', 'Mira cómo va'], vidP: ['Your preview is here', 'Deine Vorschau ist da', 'Tu vista previa está aquí'], vidPS: ['Look at it and say yes or no', 'Schau sie an und sag Ja oder Nein', 'Mírala y di sí o no'],
        vidT: ['What I eat in a day', 'Was ich an einem Tag esse', 'Lo que como en un día'], vidO: ['Open it in the Studio', 'Im Studio öffnen', 'Abrirlo en el Studio'], vidC: ['Your meals have changed since this video.', 'Deine Mahlzeiten haben sich seit diesem Video geändert.', 'Tus comidas han cambiado desde este vídeo.'], vidN: ['Make a new video', 'Neues Video machen', 'Hacer un vídeo nuevo'],
        x: ['Close', 'Schließen', 'Cerrar'], ok: ['OK', 'OK', 'OK'], again: ['Try again', 'Nochmal versuchen', 'Probar otra vez'], eMic: ['The microphone is off for this app. Allow it in your phone settings, or type instead.', 'Das Mikrofon ist für diese App aus. Erlaub es in den Handy-Einstellungen oder tipp es.', 'El micrófono está apagado para esta app. Permítelo en los ajustes o escríbelo.'], eNet: ['That did not go through. What you said is still here.', 'Das kam nicht durch. Was du gesagt hast, ist noch da.', 'No se pudo enviar. Lo que dijiste sigue aquí.'],
        eLimit: ['That was enough for today. Tomorrow it is free again.', 'Für heute ist Schluss. Morgen geht es wieder.', 'Por hoy es suficiente. Mañana puedes otra vez.'], eBusy: ['Too many people are talking right now. Try again in a few minutes.', 'Gerade erzählen zu viele. Versuch es in ein paar Minuten nochmal.', 'Ahora hay demasiada gente. Prueba en unos minutos.'], eSign: ['Sign in first, then I can listen.', 'Melde dich zuerst an, dann kann ich zuhören.', 'Entra primero y podré escucharte.'], eFood: ['I found no food in that. Tell me what you eat on a normal day.', 'Darin habe ich kein Essen gefunden. Sag mir, was du an einem normalen Tag isst.', 'No encontré comida ahí. Dime qué comes en un día normal.'], eFile: ['I cannot read that file. I need the CSV file from your bank, or take a photo of the list.', 'Diese Datei kann ich nicht lesen. Ich brauche die CSV-Datei deiner Bank, oder fotografier die Liste.', 'No puedo leer ese archivo. Necesito el CSV de tu banco, o haz una foto de la lista.'], eShort: ['That was very short. Tell me a bit more.', 'Das war sehr kurz. Erzähl mir etwas mehr.', 'Fue muy corto. Cuéntame un poco más.'], signin: ['Sign in', 'Anmelden', 'Entrar']
    };
    const LIMIT = 6, MAX = 180;   /* how often a day and how many seconds (supabase/functions/lowi-ai LIMITS.eat) */
    const core = { S, LIMIT, MAX };
    if (typeof module === 'object' && module.exports) { module.exports = core; return; }

    const W = root, D = W && W.document; if (!D || W.LowiKitchen) return; const H = D.documentElement;
    const E = W.LowiEat, RX = W.LowiEatRecipes; if (!E || !RX) return;
    const li = () => { let l = ''; try { l = String((W.LowiLang && W.LowiLang.get && W.LowiLang.get()) || localStorage.getItem('lowispike.lang') || H.lang || 'en').slice(0, 2); } catch (e) { } return l === 'de' ? 1 : l === 'es' ? 2 : 0; };
    const lg = () => ['en', 'de', 'es'][li()], LOC = ['en-GB', 'de-DE', 'es-ES'];
    const t = (k, v) => { let s = S[k][li()]; if (v) Object.keys(v).forEach(n => { s = s.split('{' + n + '}').join(v[n]); }); return s; };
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
    const askAge = () => '<h2>' + esc(t('qAge')) + '</h2><p class="ek-sub">' + esc(t('qAgeS')) + '</p>' + chips('qAge', [['young', t('ageY')], ['adult', t('ageA')]], [{ true: 'adult', false: 'young' }[String(prof().adult)] || '']);
    function period() { try { const X = W.LowiCycleFood, C = W.LowiCycle, V = W.LowiCycleWidget, s = st(); if (!X || !C || !V || !V.canShow()) return false; const m = C.model(); return !!(m && m.has) && X.phaseOf(m, (s.health.cyc || {}).days || {}, X.dayKey()) === 'period'; } catch (e) { return false; } }
    const opt = () => ({ who: who(), period: period() ? 1 : 0 });

    /* ---------- recipes ---------- */
    const pic = id => { try { return (W.LowiFoodPics && W.LowiFoodPics.src(id)) || ''; } catch (e) { return ''; } };
    function fawRec(id) {
        const F = W.FAW, T = W.FAW_TX, A = W.FAWAPP, r = F && F.RECIPES[id], x = r && ((T.REC[id] || {})[lg()] || (T.REC[id] || {}).en); if (!x || !A) return null;
        const strip = h => { const d = D.createElement('div'); d.innerHTML = h; return d.textContent.replace(/\s+/g, ' ').trim(); };
        return { steps: (x.steps || []).map(s => strip(A.stepHtml(s, id, 1, 1))), ing: r.ing.map(e => { const I = F.ITEMS[e[0]] || {}, n = I[lg()] || I.en || e[0]; let q = ''; try { q = A.fmt(e[0], e[1]).am; } catch (er) { } return { k: String(n).toLowerCase(), n, q, g: '', e: '', p: e[0] === 'salt' ? 0 : .5 }; }) };
    }
    function recipe(id, side) {
        const a = E.alt(id), P = W.LowiP2; if (!a || !P) return false; const p = prof(); let b = null;
        if (a.recipe === 'own') b = { steps: RX.steps(id, li()), ing: RX.parts(id, li()).map(x => ({ k: x.n.toLowerCase(), n: x.n, q: x.q, g: '', e: '', p: x.p })) };
        else if (/^faw:/.test(a.recipe)) b = fawRec(a.recipe.slice(4));
        else { const r = P.rec(a.recipe); if (r) b = { steps: r.steps, ing: r.ing }; }
        if (!b) return false;
        const note = [t('perP', { k: numbers(a) + ' · ' + mins(a.min) }) + '.'].concat(side ? [t('side', { n: side.n[li()] }) + '.'] : [], p.kids ? [t('kids')] : [], p.avoid && p.avoid[0] !== 'none' ? [t('allergy')] : []).join(' ');
        const rec = { id: 'eat_' + id + '_' + lg(), n: a.n[li()], e: '', img: pic(id), sub: '', note, mins: a.min, extra: '', book: false, r: 'ja', steps: b.steps, ing: b.ing };
        P.register(rec); return P.open(rec.id);
    }
    function youngRecipe(x) {
        const P = W.LowiP2; if (!P) return false; const rec = { id: 'eat_young_' + lg(), n: x.n, e: '', img: '', sub: '', note: t('yS'), mins: '', extra: '', book: false, r: 'ja', steps: [t('y1'), t('y2'), t('y3')], ing: [[x.n, '1'], [t('veg'), t('hand')], [t('water'), ''], [t('fruit'), '1']].map(y => ({ k: y[0].toLowerCase(), n: y[0], q: y[1], g: '', e: '', p: 1 })) };
        P.register(rec); return P.open(rec.id);
    }
    const names = id => { const a = E.A[id]; if (!a) return []; if (a[7] === 'own') return RX.parts(id, 0).concat(RX.parts(id, li())).map(x => x.n); try { const r = /^faw:/.test(a[7]) ? fawRec(a[7].slice(4)) : W.LowiP2.rec(a[7]); return r ? r.ing.map(i => i.n) : []; } catch (e) { return []; } };

    /* ---------- talking ---------- */
    const SV = (p, s) => '<svg viewBox="0 0 24 24" width="' + (s || 24) + '" height="' + (s || 24) + '" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
    const IC = { mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/>', go: '<path d="M9 5l7 7-7 7"/>', stop: '<rect x="6.5" y="6.5" width="11" height="11" rx="2.5"/>', pen: '<path d="M4 20l4-1L19 8l-3-3L5 16z"/>', cam: '<path d="M4 8h3l1.6-2.5h6.8L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.2" r="3.4"/>', file: '<path d="M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', back: '<path d="M15 5l-7 7 7 7"/>', ok: '<path d="M5 12.5l4.5 4.5L19 7.5"/>' };
    /* T: the one talk. mode '' | 'rec' | 'work' | 'type'; err: a key of S; keep: what is sent again after a failure */
    const T = { mode: '', err: '', keep: null, text: '', rec: null, at: 0, tick: 0, gen: 0 };
    let ov = null, sheet = null, sheetKind = '', span = 'd', sure = 0;
    const clock = () => { const s = Math.min(MAX, Math.floor((Date.now() - T.at) / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
    function talkHTML() {
        const B = W.LowiNotice && W.LowiNotice.box, err = T.err && B ? B({ text: t(T.err), button: T.err === 'eSign' ? t('signin') : T.keep && /^(eNet|eBusy)$/.test(T.err) ? t('again') : t('ok'), attr: 'data-ek="' + (T.err === 'eSign' ? 'signin' : T.keep && /^(eNet|eBusy)$/.test(T.err) ? 'again' : 'clear') + '"' }) : '';
        if (T.mode === 'work') return '<p class="ek-work" role="status"><i class="ek-spin" aria-hidden="true"></i>' + esc(t('work')) + '</p>';
        if (T.mode === 'rec') return '<div class="ek-rec"><p role="status"><i class="ek-dot" aria-hidden="true"></i>' + esc(t('listen')) + ' <b class="ek-clock">' + clock() + '</b></p><span class="ek-lev" aria-hidden="true"><i></i></span><button type="button" class="bx-btn ek-mic" data-ek="stop">' + SV(IC.stop) + '<span>' + esc(t('stop')) + '</span></button><button type="button" class="ek-link" data-ek="drop">' + esc(t('drop')) + '</button></div>' + hints();
        if (T.mode === 'type') return err + '<label class="ek-lab" for="ekText">' + esc(t('hintH')) + '</label><textarea id="ekText" class="ek-in" rows="6" maxlength="8000" placeholder="' + esc(t('typeP')) + '">' + esc(T.text) + '</textarea><button type="button" class="bx-btn" data-ek="send">' + esc(t('send')) + '</button><button type="button" class="ek-link" data-ek="speak">' + esc(t('mic')) + '</button>' + small();
        return err + '<button type="button" class="bx-btn ek-mic" data-ek="mic">' + SV(IC.mic) + '<span>' + esc(t('mic')) + '</span></button>' + hints() +
            '<div class="ek-or" role="group" aria-label="' + esc(t('or')) + '"><button type="button" data-ek="type">' + SV(IC.pen, 20) + '<span>' + esc(t('type')) + '</span></button><button type="button" data-ek="shot">' + SV(IC.cam, 20) + '<span>' + esc(t('shot')) + '</span></button><button type="button" data-ek="file">' + SV(IC.file, 20) + '<span>' + esc(t('file')) + '</span></button></div>' + small();
    }
    const hints = () => '<div class="ek-hints"><p>' + esc(t('hintH')) + '</p><ul>' + ['h1', 'h2', 'h3', 'h4'].map(k => '<li>' + esc(t(k)) + '</li>').join('') + '</ul></div>';
    const small = () => '<p class="ek-small">' + esc(t('limit', { n: LIMIT })) + ' ' + esc(t('priv')) + '</p>';
    function talkDraw() { D.querySelectorAll('[data-ek-talk]').forEach(el => { el.innerHTML = talkHTML(); }); }
    const mime = () => { const M = W.MediaRecorder; if (!M || !M.isTypeSupported) return ''; return ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus'].filter(x => { try { return M.isTypeSupported(x); } catch (e) { return false; } })[0] || ''; };
    function micStart() {
        if (T.mode === 'rec' || T.mode === 'work') return; T.err = ''; T.keep = null; const gen = ++T.gen, nav = W.navigator;
        if (!nav.mediaDevices || !nav.mediaDevices.getUserMedia || !W.MediaRecorder) { T.err = 'eMic'; T.mode = 'type'; talkDraw(); return; }
        let AC = null; try { const A = W.AudioContext || W.webkitAudioContext; AC = A ? new A() : null; if (AC && AC.resume) AC.resume().catch(() => { }); } catch (e) { AC = null; }
        try { if (W.LowiMicSession && W.LowiMicSession.begin) W.LowiMicSession.begin(); } catch (e) { }
        nav.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }).then(s => {
            if (gen !== T.gen) { s.getTracks().forEach(x => x.stop()); return; }
            const mt = mime(); let mr; try { mr = mt ? new W.MediaRecorder(s, { mimeType: mt, audioBitsPerSecond: 48000 }) : new W.MediaRecorder(s); } catch (e) { mr = new W.MediaRecorder(s); }
            const r = { mr, s, ac: AC, parts: [], mt: mr.mimeType || mt || 'audio/mp4', drop: false, raf: 0 }; T.rec = r; T.mode = 'rec'; T.at = Date.now();
            mr.ondataavailable = e => { if (e.data && e.data.size) r.parts.push(e.data); };
            mr.onstop = () => { const secs = (Date.now() - T.at) / 1000; free(r); if (r.drop) { T.mode = ''; talkDraw(); return; } if (secs < 2 || !r.parts.length) { T.mode = ''; T.err = 'eShort'; talkDraw(); return; } const b = new Blob(r.parts, { type: r.mt }); b64(b).then(x => read({ audio: x, mime: r.mt })); };
            mr.start(500); talkDraw(); level(r); clearInterval(T.tick); T.tick = setInterval(() => { D.querySelectorAll('.ek-clock').forEach(c => { c.textContent = clock(); }); if ((Date.now() - T.at) / 1000 >= MAX) micStop(false); }, 500);
        }).catch(() => { if (gen !== T.gen) return; try { if (AC) AC.close(); } catch (e) { } try { W.LowiMicSession.end(); } catch (e) { } T.err = 'eMic'; T.mode = ''; talkDraw(); });
    }
    /* the line that moves is the real loudness: still when nobody speaks */
    function level(r) {
        if (!r.ac) return; let an; try { an = r.ac.createAnalyser(); an.fftSize = 512; r.ac.createMediaStreamSource(r.s).connect(an); } catch (e) { return; } const buf = new Uint8Array(an.fftSize);
        (function step() { if (T.rec !== r) return; an.getByteTimeDomainData(buf); let sum = 0; for (let i = 0; i < buf.length; i++) { const v = (buf[i] - 128) / 128; sum += v * v; } const w = Math.round(Math.min(1, Math.sqrt(sum / buf.length) * 5) * 100); D.querySelectorAll('.ek-lev i').forEach(i => { i.style.transform = 'scaleX(' + Math.max(.02, w / 100) + ')'; }); r.raf = requestAnimationFrame(step); })();
    }
    function free(r) { clearInterval(T.tick); cancelAnimationFrame(r.raf); try { r.s.getTracks().forEach(x => x.stop()); } catch (e) { } try { if (r.ac) r.ac.close(); } catch (e) { } try { W.LowiMicSession.end(); } catch (e) { } if (T.rec === r) T.rec = null; }
    function micStop(drop) { const r = T.rec; T.gen++; if (!r) return; r.drop = !!drop; try { if (r.mr.state !== 'inactive') r.mr.stop(); else r.mr.onstop(); } catch (e) { free(r); T.mode = ''; talkDraw(); } }
    const b64 = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result || '').split(',')[1] || ''); r.onerror = () => no(r.error); r.readAsDataURL(b); });
    function choose(kind) {
        const i = D.createElement('input'); i.type = 'file'; i.accept = kind === 'shot' ? 'image/*' : '.csv,.txt,text/csv,text/plain'; i.style.display = 'none'; D.body.appendChild(i);
        i.onchange = () => { const f = i.files && i.files[0]; i.remove(); if (!f) return; if (kind === 'shot') shrink(f).then(x => read({ image: x })).catch(() => fail('eFile')); else if (f.size > 8e6) fail('eFile'); else f.text().then(x => { const b = E.bank(x); if (b) read({ text: b.text }); else fail('eFile'); }).catch(() => fail('eFile')); };
        i.click();
    }
    function shrink(f) { return new Promise((ok, no) => { const u = URL.createObjectURL(f), im = new Image(); im.onload = () => { const k = Math.min(1, 1800 / Math.max(im.naturalWidth, im.naturalHeight)), c = D.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); const d = c.toDataURL('image/jpeg', .85).split(',')[1]; if (d) ok(d); else no(new Error('image')); }; im.onerror = () => { URL.revokeObjectURL(u); no(new Error('image')); }; im.src = u; }); }
    function fail(k) { T.err = k; T.mode = T.text && k !== 'eFile' ? 'type' : ''; talkDraw(); }
    async function read(body) {
        T.keep = body; T.err = ''; T.mode = 'work'; talkDraw(); const gen = ++T.gen;
        const A = W.LowiAsk, call = A && A.call; let j = null, code = '';
        try { j = call ? await Promise.race([call(Object.assign({ action: 'eat', lang: lg() }, body)), new Promise((ok, no) => setTimeout(() => no(Object.assign(new Error('slow'), { code: 'slow' })), 75000))]) : null; if (!j) code = 'fail'; } catch (e) { code = String(e && e.code || 'fail'); }
        if (gen !== T.gen) return;
        if (!j) { T.mode = ''; fail(code === 'limit' ? 'eLimit' : code === 'busy' || code === 'not_configured' ? 'eBusy' : code === 'sign_in' ? 'eSign' : 'eNet'); return; }
        const was = prof(), had = E.ready(was), h = E.clean(j.heard), some = h.items.length || h.avoid || h.care || h.goal || h.budget != null || h.blood || h.never;
        if (!h.items.length && !had || !some) { T.keep = null; fail('eFood'); return; }
        T.keep = null; T.text = ''; T.mode = ''; put(E.merge(was, j.heard, Date.now())); paint(); gotOpen();
    }

    /* ---------- the screen ---------- */
    /* a day under 1,200 kcal is never shown as the good one without a word */
    const little = pl => pl.friendly.kcal / (E.DAYS[pl.span] || 1) < 1200;
    const bars = pl => { const m = Math.max(1, pl.usual.kcal, pl.friendly.kcal); return ['usual', 'friendly'].map(k => '<span class="ek-b ek-b-' + k + '"><span class="ek-bt"><b>' + esc(t(k === 'usual' ? 'usual' : 'fr')) + '</b><em>' + fmt(pl[k].kcal) + ' kcal</em></span><span class="ek-bar" aria-hidden="true"><i style="width:' + Math.max(2, Math.round(100 * pl[k].kcal / m)) + '%"></i></span><small>' + esc(carbs(pl[k].carbs) + ' · ' + eur(pl[k].eur) + ' · ' + mins(pl[k].min)) + '</small></span>').join(''); };
    function weekLine(p) {
        const s = st(), b = s && s.health && s.health.body || {}, w = E.week(b.weights, p.goal, Date.now()); if (!w) return t('wkNone'); const lb = b.journey && b.journey.unit === 'lb', v = lb ? Math.round(w.kg / .45359237 * 10) / 10 : w.kg;
        const k = (v > 0 ? '+' : v < 0 ? '\u2212' : '\u00b1') + String(Math.abs(v)).replace('.', li() ? ',' : '.') + '\u00a0' + (lb ? 'lb' : 'kg'); return t({ on: 'wkOn', same: 'wkSame', up: p.goal === 'lose' ? 'wkUp' : 'wk', down: 'wk', fast: 'wkFast' }[w.state], { k });
    }
    function html() {
        const p = prof(), ok = E.ready(p), close = '<button type="button" class="ek-x" data-ek="close" aria-label="' + esc(t('x')) + '">' + SV(IC.back, 22) + '</button>';
        if (!ok) return '<div class="ek">' + close + '<div class="bx ek-box"><section class="bx-t bx-high bx-top bx-end bx-k-teal ek-talk"><h2>' + esc(t('talk')) + '</h2><p class="ek-lead">' + esc(t('talkS')) + '</p><div data-ek-talk>' + talkHTML() + '</div></section></div><p class="ek-quiet">' + esc(t('quiet')) + '</p></div>';
        const o = Object.assign(opt(), { names }), way = E.wayOf(p, o.who), n = E.next(p, Date.now(), o), young = way === 'young', pl = young ? null : E.plan(p, o);
        const src = n && n.alt ? pic(n.alt.id) : '', moreRow = '<button type="button" class="bx-t bx-low bx-top bx-k-teal ek-more" data-ek="more" aria-haspopup="dialog"><i class="bx-i" aria-hidden="true">' + SV(IC.mic) + '</i><b>' + esc(t('more')) + '</b>' + SV(IC.go, 20) + '</button>';
        if (o.who.age == null) return '<div class="ek">' + close + '<div class="bx ek-box">' + moreRow + '<section class="bx-t bx-mid bx-end bx-k-amber ek-next ek-q">' + askAge() + '</section></div></div>';
        const two = n ? '<section class="bx-t bx-high bx-k-amber ek-next"><h2>' + esc(young ? t('yH') : t('next')) + '</h2>' + (src ? '<img class="ek-pic" src="' + esc(src) + '" alt="" decoding="async">' : '') + '<p class="ek-name">' + esc(young ? n.x.n : n.alt.n[li()]) + '</p>' + (young ? '<p class="ek-sub">' + esc(t('yS')) + '</p>' : '<p class="ek-nums">' + esc(numbers(n.alt)) + '</p><p class="ek-sub">' + esc(t('inst', { n: n.x.n }) + ' · ' + t('est')) + '</p>') + (o.period && !young ? '<p class="ek-sub">' + esc(t('per')) + '</p>' : '') +
            '<button type="button" class="bx-btn" data-ek="how">' + esc(t('how')) + '</button></section>' : '';
        const three = young ? '<section class="bx-t bx-mid bx-end bx-k-violet ek-two"><p class="ek-sub">' + esc(t('yTwo')) + '</p><button type="button" class="ek-link" data-ek="day">' + esc(t('meals')) + '</button></section>'
            : '<button type="button" class="bx-t bx-mid bx-end bx-k-violet ek-two" data-ek="day" aria-haspopup="dialog"><span class="ek-h"><b>' + esc(t('two')) + '</b><small>' + esc(t('est')) + '</small>' + SV(IC.go, 20) + '</span>' + bars(pl) + '<span class="ek-wk">' + esc(little(pl) ? t('little') : weekLine(p)) + '</span></button>';
        return '<div class="ek">' + close + '<div class="bx ek-box">' + moreRow + two + three + '</div></div>';
    }
    let sig = '';
    function paint() { if (!ov) return; const h = html(); if (h === sig) return; sig = h; ov.innerHTML = h; }

    /* ---------- pages over the screen (one Back each) ---------- */
    function page(kind, h) {
        const R = R2(); if (!R || !R.sheet) return null; if (sheet && sheetKind === kind) { const b = sheet.querySelector('.ek-page'); if (b) b.innerHTML = h; return sheet; } shut();
        css(); sheet = R.sheet('<div class="ek ek-page" data-noi18n>' + h + '</div>', { full: true, cls: 'ek-ov', onClose: () => { if (sheetKind === 'talk' && T.rec) micStop(true); sheet = null; sheetKind = ''; sure = 0; paint(); } }); sheetKind = kind; if (R.xBottom) R.xBottom(sheet); return sheet;
    }
    function shut() { if (sheet) { try { R2().close(sheet); } catch (e) { } sheet = null; sheetKind = ''; } }
    const head = (k, s) => '<div class="bx-h ek-ph"><h2>' + esc(t(k)) + '</h2></div>' + (s ? '<p class="ek-lead ek-pl">' + esc(s) + '</p>' : '');
    function talkOpen() { T.err = ''; if (T.mode !== 'work') T.mode = ''; page('talk', head('talk', t('talkS')) + '<div class="bx ek-box"><section class="bx-t bx-high bx-top bx-end bx-k-teal ek-talk" data-ek-talk>' + talkHTML() + '</section></div>'); }

    /* what was understood, and what nobody has said yet: each asked once, all on one page, nothing has to be answered */
    const chips = (q, list, on, many) => '<div class="ek-chips" role="group" aria-label="' + esc(t(q)) + '">' + list.map(x => '<button type="button" class="ek-chip' + (on.indexOf(x[0]) >= 0 ? ' on' : '') + '" data-ek="pick" data-q="' + q + '" data-v="' + esc(x[0]) + '" aria-pressed="' + (on.indexOf(x[0]) >= 0) + '"' + (many ? ' data-many="1"' : '') + '>' + esc(x[1]) + '</button>').join('') + '</div>';
    let asked = [];
    function gotHTML() {
        const p = prof(), q = (k, h) => '<section class="bx-t bx-low bx-k-blue ek-q"><h3>' + esc(t(k)) + '</h3>' + h + '</section>', has = k => asked.indexOf(k) >= 0;
        const tags = ['milk', 'egg', 'nuts', 'gluten', 'fish', 'shellfish', 'soy', 'beef', 'meat'], more = (p.avoid || []).filter(x => x !== 'none' && tags.indexOf(x) < 0);
        return head('got', t('gotS')) + '<div class="bx ek-box"><section class="bx-t bx-mid bx-top bx-k-teal ek-list">' + p.items.map(x => '<div class="ek-it"><span><b>' + esc(x.n) + '</b><small>' + esc(t('perW', { n: amount(x.week) }) + ' · ' + fmt(x.kcal) + ' kcal') + '</small></span><button type="button" data-ek="rm" data-id="' + esc(x.id) + '" aria-label="' + esc(t('rm', { n: x.n })) + '">' + SV(IC.x, 20) + '</button></div>').join('') + '<p class="ek-small">' + esc(t('allEst')) + '</p></section>' +
            (asked.length ? '<div class="bx-h"><h3>' + esc(t('ask')) + '</h3></div>' : '') +
            (bday() == null ? '<section class="bx-t bx-low bx-k-blue ek-q">' + askAge().replace(/h2>/g, 'h3>') + '</section>' : '') +
            (has('avoid') ? q('qAvoid', chips('qAvoid', tags.concat(more).map(x => [x, t(x)]).concat([['none', t('none')]]), p.avoid || [], true)) : '') +
            (has('care') ? q('qCare', chips('qCare', E.CARE.map(x => [x, t(x)]).concat([['none', t('cnone')]]), p.care || [], true)) : '') +
            (has('goal') ? q('qGoal', chips('qGoal', ['lose', 'sugar', 'keep'].map(x => [x, t(x)]), [p.goal])) : '') +
            (has('budget') ? q('qBudget', chips('qBudget', [30, 50, 80, 120, 180].map(x => [String(x), li() ? x + ' €' : '€' + x]), [String(p.budget)])) : '') +
            (has('never') ? q('qNever', '<input class="ek-in" id="ekNever" maxlength="160" autocomplete="off" aria-label="' + esc(t('qNever')) + '" placeholder="' + esc(t('neverP')) + '" value="' + esc(p.never) + '">') : '') +
            (has('blood') ? q('qBlood', '<input class="ek-in" id="ekBlood" maxlength="200" autocomplete="off" aria-label="' + esc(t('qBlood')) + '" placeholder="' + esc(t('bloodP')) + '" value="' + esc(p.blood || '') + '">') : '') +
            '<button type="button" class="bx-btn bx-end" data-ek="done">' + esc(t('save')) + '</button></div>';
    }
    const amount = n => String(Math.round(n * 10) / 10).replace('.', li() ? ',' : '.');
    function gotOpen() { asked = E.missing(prof()); page('got', gotHTML()); }
    function words() { const a = D.getElementById('ekNever'), b = D.getElementById('ekBlood'); if (!a && !b) return; const p = prof(); if (a) p.never = a.value; if (b) p.blood = b.value || null; put(E.clean(p)); }
    function pickOne(b) {
        words(); const p = prof(), q = b.getAttribute('data-q'), v = b.getAttribute('data-v'), flip = l => { l = (l || []).slice(); if (v === 'none') return l.indexOf('none') >= 0 ? null : ['none']; l = l.filter(x => x !== 'none'); const i = l.indexOf(v); if (i >= 0) l.splice(i, 1); else l.push(v); return l.length ? l : null; };
        if (q === 'qAvoid') p.avoid = flip(p.avoid); else if (q === 'qCare') p.care = flip(p.care); else if (q === 'qGoal') p.goal = p.goal === v ? '' : v; else if (q === 'qBudget') p.budget = p.budget === +v ? null : +v; else if (q === 'way') p.way = v; else if (q === 'qAge') p.adult = v === 'adult';
        put(E.clean(p)); redraw(b);
    }
    function redraw(b) { const key = b && ['data-ek', 'data-q', 'data-v', 'data-id'].map(k => b.getAttribute(k) ? '[' + k + '="' + CSS.escape(b.getAttribute(k)) + '"]' : '').join(''), sc = sheet && sheet.querySelector('.r2-sh'), y = sc ? sc.scrollTop : 0; if (sheetKind === 'got') page('got', gotHTML()); else if (sheetKind === 'day') page('day', dayHTML()); if (sc) sc.scrollTop = y; if (key && sheet) { const n = sheet.querySelector(key); if (n) n.focus({ preventScroll: true }); } paint(); }

    function dayHTML() {
        const p = prof(), o = Object.assign(opt(), { names, span }), way = E.wayOf(p, o.who), young = way === 'young', pl = E.plan(p, o), miss = E.missing(p).filter(k => !young || /^(avoid|care|never)$/.test(k)).map(k => t('m' + k[0].toUpperCase() + k.slice(1))), bd = young ? null : E.budget(p, E.plan(p, Object.assign({}, o, { span: 'd' })));
        const rowOf = k => '<tr><th scope="row">' + esc(t(k)).replace('Kohlenhydrate', 'Kohlen&shy;hydrate') + '</th><td>' + esc({ kcal: fmt, carbs: g, eur, min: mins }[k](pl.usual[k])) + '</td><td class="ek-good">' + esc({ kcal: fmt, carbs: g, eur, min: mins }[k](pl.friendly[k])) + '</td></tr>';
        const list = pl.rows.map(r => '<li><span class="ek-from"><b>' + esc(r.x.n) + '</b><small>' + esc(t('perW', { n: amount(r.x.week) }) + (young ? '' : ' · ' + numbers(r.now) + ' · ' + mins(r.now.min))) + '</small></span>' + (young ? '' : r.alt ? '<button type="button" data-ek="rec" data-id="' + esc(r.alt.id) + '" data-side="' + (r.side ? r.x.slot : '') + '">' + (pic(r.alt.id) ? '<img src="' + esc(pic(r.alt.id)) + '" alt="" loading="lazy" decoding="async">' : '') + '<span><b>' + esc(r.alt.n[li()]) + '</b><small>' + esc(numbers(r.alt) + ' · ' + mins(r.alt.min)) + '</small>' + (r.side ? '<small>' + esc(t('side', { n: r.side.n[li()] })) + '</small>' : '') + '</span>' + SV(IC.go, 20) + '</button>' : '<span class="ek-keep">' + (r.keep ? SV(IC.ok, 18) : '') + esc(t(r.keep ? 'fine' : 'noAlt')) + '</span>') + '</li>').join('');
        return head(young ? 'meals' : 'two') + '<div class="bx ek-box">' + (young ? '' : '<div class="ek-film0" data-ek-film>' + filmHTML() + '</div><section class="bx-t bx-high bx-top bx-k-violet"><div class="ek-seg" role="tablist" aria-label="' + esc(t('span')) + '">' + ['d', 'w', 'm', 'y'].map(k => '<button type="button" role="tab" aria-selected="' + (k === span) + '" class="' + (k === span ? 'on' : '') + '" data-ek="span" data-v="' + k + '">' + esc(t(k)) + '</button>').join('') + '</div><table class="ek-tab"><thead><tr><td></td><th scope="col">' + esc(t('usual')) + '</th><th scope="col">' + esc(t('fr')) + '</th></tr></thead><tbody>' + ['kcal', 'carbs', 'eur', 'min'].map(rowOf).join('') + '</tbody></table><p class="ek-small">' + esc(t('allEst')) + (little(pl) ? ' ' + esc(t('little')) : '') + (bd ? ' ' + esc(t(bd.ok ? 'bOk' : 'bOver', { c: eur(bd.cost), b: eur(bd.week) })) : '') + '</p>' + (W.LowiBodyStats && W.LowiBodyStats.open ? '<button type="button" class="ek-wkb" data-ek="weight"><span>' + esc(weekLine(p)) + '</span>' + SV(IC.go, 20) + '</button>' : '') + '</section>') +
            (miss.length ? '<section class="bx-t bx-low bx-k-blue ek-miss"><p>' + esc(t('miss', { l: miss.join(', ') })) + '</p><button type="button" class="bx-btn is-ghost" data-ek="answer">' + esc(t('answer')) + '</button></section>' : '') +
            '<section class="bx-t bx-mid bx-k-amber ek-pairs"><h3>' + esc(t('meals')) + '</h3><ul>' + list + '</ul></section>' +
            (young ? '' : '<section class="bx-t bx-low bx-k-teal ek-q"><h3>' + esc(t('way')) + '</h3>' + (E.strictOk(p) ? chips('way', [['strict', t('strict')], ['slow', t('slow')]], [way]) : '') + '<p class="ek-sub">' + esc(!E.strictOk(p) ? t('strictNo') + ' ' + t('slowS') : t(way + 'S')) + '</p></section>') +
            '<section class="bx-t bx-low bx-k-grey ek-notes"><p>' + esc(t('doc')) + '</p>' + (young ? '' : '<p>' + esc(t('house')) + '</p>') + '</section>' +
            (!young && W.LowiChallenge && W.LowiChallenge.mount ? '<button type="button" class="bx-t bx-low bx-k-pink ek-row" data-ek="week"><span><b>' + esc(t('week')) + '</b><small>' + esc(t('weekS')) + '</small></span>' + SV(IC.go, 20) + '</button>' : '') +
            '<button type="button" class="bx-t bx-low bx-end bx-k-red ek-row" data-ek="del"><span><b>' + esc(t(sure > Date.now() ? 'del2' : 'del')) + '</b></span></button></div>';
    }
    /* ---------- 1 Jan 2027: the day as one video (studio/day-film.js). It is made in the Studio; here stands where it is, and the finished one plays ---------- */
    let FILM = null, filmAt = 0, filmWho = '';
    const SF = () => { const F = W.LowiStudioFrame; return F && F.day && F.on && F.on() ? F : null; };
    const film = () => E.film(prof(), Object.assign(opt(), { names, li: li() }));
    const fRow = (a, k, ks) => '<button type="button" class="bx-t bx-low bx-k-amber ek-row" data-ek="' + a + '" aria-haspopup="dialog"><span><b>' + esc(t(k)) + '</b><small>' + esc(t(ks)) + '</small></span>' + SV(IC.go, 20) + '</button>';
    function filmHTML() {
        if (!SF()) return ''; const f = film(), v = FILM;
        if (v && v.url && v.done) return '<section class="bx-t bx-mid bx-k-amber ek-film"><h3>' + esc(t('vidT')) + '</h3><video controls playsinline preload="metadata" src="' + esc(v.url) + '" aria-label="' + esc(t('vidT')) + '"></video>' + (f.day && f.key !== v.key ? '<p class="ek-sub">' + esc(t('vidC')) + '</p><button type="button" class="bx-btn" data-ek="film">' + esc(t('vidN')) + '</button>' : '') + '<button type="button" class="ek-link" data-ek="filmjob">' + esc(t('vidO')) + '</button></section>';
        if (v && v.id && !v.done) return v.state === 'preview_ready' ? fRow('filmjob', 'vidP', 'vidPS') : fRow('filmjob', 'vidW', 'vidWS');
        return f.day ? fRow('film', 'vid', 'vidS') : '';
    }
    /* asked when the page opens and when the Studio closes again, only for somebody with an account */
    function filmLoad(force) {
        let a = null; try { a = JSON.parse(localStorage.getItem('lowi.auth') || 'null'); } catch (e) { } const u = a && a.user; if (!SF() || !u || !u.id || u.is_anonymous || !a.access_token) { FILM = null; return; }
        if (filmWho !== u.id) { FILM = null; filmAt = 0; filmWho = u.id; } if (!force && Date.now() - filmAt < 60000) return; filmAt = Date.now();
        fetch(API, { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + a.access_token }, body: JSON.stringify({ action: 'day_film' }) }).then(r => (r.ok ? r.json() : null)).then(j => {
            if (!j || filmWho !== u.id) return; const was = JSON.stringify(FILM && [FILM.id, FILM.state, FILM.done]); FILM = j.film && j.film.id ? j.film : null; if (JSON.stringify(FILM && [FILM.id, FILM.state, FILM.done]) === was) return;
            const b = sheet && sheetKind === 'day' && sheet.querySelector('[data-ek-film]'); if (b) b.innerHTML = filmHTML();
        }).catch(() => { });
    }
    const API = 'https://vnfwmifmsfecascwaody.supabase.co/functions/v1/studio-mcp';
    W.addEventListener('lowi:studio-frame', e => { if (e.detail && e.detail.open === false && sheetKind === 'day') filmLoad(true); });
    const dayOpen = () => { page('day', dayHTML()); filmLoad(); };
    /* the Fakeaway week: its own page, one Back */
    function openChallenge() {
        const R = R2(), C = W.LowiChallenge; if (!R || !R.sheet || !C || !C.mount) return false; if (D.getElementById('cwkPane')) return true; css();
        const s = R.sheet('<div class="ek-chal" data-noi18n></div>', { full: true, cls: 'ek-chov', onClose: () => { try { C.unmount(); } catch (e) { } } }); if (R.xBottom) R.xBottom(s);
        C.mount(s.querySelector('.ek-chal')); return true;
    }
    function act(a, b) {
        if (a === 'mic' || a === 'speak') { const x = D.getElementById('ekText'); if (x) T.text = x.value; T.mode = ''; micStart(); } else if (a === 'stop') micStop(false); else if (a === 'drop') micStop(true);
        else if (a === 'type') { T.mode = 'type'; T.err = ''; talkDraw(); const x = D.getElementById('ekText'); if (x) x.focus(); }
        else if (a === 'send') { const x = D.getElementById('ekText'); T.text = x ? x.value.trim() : ''; if (T.text.length < 8) fail('eShort'); else read({ text: T.text }); }
        else if (a === 'shot' || a === 'file') choose(a); else if (a === 'again') { if (T.keep) read(T.keep); } else if (a === 'clear') { T.err = ''; talkDraw(); }
        else if (a === 'signin') { try { W.LowiOneDoor.open({ why: 'start' }); } catch (e) { } }
        else if (a === 'more') talkOpen(); else if (a === 'day') dayOpen(); else if (a === 'film') { const F = SF(), f = film(); if (F && f.day) F.day({ day: f.day, key: f.key }, { from: b }); } else if (a === 'filmjob') { const F = SF(); if (F && FILM) F.day({ job: FILM.id }, { from: b }); } else if (a === 'answer') gotOpen(); else if (a === 'week') openChallenge(); else if (a === 'close') close();
        else if (a === 'how') { const p = prof(), n = E.next(p, Date.now(), Object.assign(opt(), { names })); if (!n) return; if (n.alt) recipe(n.alt.id, n.way === 'slow' ? sideOf(n.slot) : null); else youngRecipe(n.x); }
        else if (a === 'rec') recipe(b.getAttribute('data-id'), sideOf(b.getAttribute('data-side'))); else if (a === 'span') { span = b.getAttribute('data-v'); redraw(b); } else if (a === 'pick') pickOne(b);
        else if (a === 'rm') { const p = prof(), id = b.getAttribute('data-id'); p.items = p.items.filter(x => x.id !== id); words(); const q = prof(); q.items = p.items; put(q); if (!q.items.length) { shut(); paint(); } else redraw(null); }
        else if (a === 'done') { words(); shut(); paint(); } else if (a === 'weight') { try { W.LowiBodyStats.open(); } catch (e) { } }
        else if (a === 'del') { if (sure > Date.now()) { sure = 0; put(null); shut(); paint(); } else { sure = Date.now() + 6000; redraw(b); } }
    }
    const sideOf = s => (s && E.SIDE[s] ? { n: E.SIDE[s][0] } : null);
    D.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-ek]'); if (!b || !b.closest('#fdOv,.ek-ov')) return; e.preventDefault(); act(b.getAttribute('data-ek'), b); });
    function open() { if (ov) return true; css(); sig = ''; ov = D.createElement('section'); ov.id = 'fdOv'; ov.className = 'ek-ovl'; ov.setAttribute('data-noi18n', ''); ov.setAttribute('aria-label', ['Kitchen', 'Küche', 'Cocina'][li()]); D.body.appendChild(ov); if (T.mode !== 'work') { T.mode = ''; T.err = ''; } paint(); return true; }
    function close() { if (!ov) return; if (T.rec && !sheet) micStop(true); ov.remove(); ov = null; sig = ''; }
    D.addEventListener('keydown', e => { if (e.key !== 'Escape' || !ov || ov.hasAttribute('data-w3emb') || e.defaultPrevented) return; try { if (R2() && R2().openCount && R2().openCount() > 0) return; } catch (x) { } e.preventDefault(); close(); });
    W.addEventListener('lowi:lang', () => { sig = ''; paint(); if (sheetKind === 'day' || sheetKind === 'got') redraw(null); });
    ['focus', 'lowi:state'].forEach(n => W.addEventListener(n, () => { if (ov && !T.rec && T.mode !== 'type') setTimeout(paint, 60); }));
    /* a photo of a meal makes the estimates better. It is never needed, and nothing is asked for it */
    W.addEventListener('lowi:meal-logged', e => { const d = e && e.detail || {}, m = d.macros || {}; if (!d.photo && d.via !== 'chat') return; const kcal = m.kcal != null ? m.kcal : m.cal, carbs = m.carbs != null ? m.carbs : m.net; if (kcal == null) return; const p = prof(); if (!E.ready(p)) return; const q = E.photo(p, { t: d.title, kcal, carbs }, Date.now()); if (q.seen.length !== p.seen.length || q.seen.length === 60) { put(q); setTimeout(paint, 60); } });
    W.LowiKitchen = { open, close, isOpen: () => !!ov, openChallenge, day: dayOpen, talk: talkOpen, state: () => ({ ready: E.ready(prof()), mode: T.mode, err: T.err, page: sheetKind }), _put: put, _read: read };
})(typeof window !== 'undefined' ? window : null);
