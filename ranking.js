/* ranking.js (23 Oct 2026): the Community Ranking tab, a companion leaderboard. Layout from the reference E-man sent (Spazier Club
   "Rangliste"): a period switch, a highlighted Your place card, a podium of the top 3 (2nd left, 1st centre and raised, 3rd
   right), then a numbered list. In LOWiSPIKE's own look (brand blues and cyan on glass) and with companions instead of people:
   each entry shows the owner's companion in its evolution form and the owner's name small under it.
   23 Oct 2026, 15:00 (Eman: "too much text ... it should be very easy to understand. Use more symbols and animations, a gaming
   type of ranking ... only if I click on someone do I see the comparison of the stats"): no title, question or explainer
   sentences on the board any more. Symbols say it: a sun or XP chip for what counts, an hourglass for the days left, an ⓘ that
   opens the short rules, ▲▼ for places won or lost since your last day here. Game animations: the podium rises, rows slide in,
   switching Week / Month / All time sorts every companion into its new place and counts the numbers up, your own entry glows.
   Tapping a companion opens a compact versus view (mirrored bars, one "what it takes" line); your own entry opens the levels.
   Rules (periods, scores, privacy) live in ranking-core.js. community-rooms-ui.js shows this page when the Ranking tab is open
   (LowiRanking.render(box)); the Community top bar above it is the same shared bar as on every other tab. */
(function () {
    'use strict';
    const W = window, D = document, K = W.LowiRankingCore;
    if (!K) return;
    const T = {
        title: ['Ranking', 'Rangliste', 'Clasificación'],
        w: ['Week', 'Woche', 'Semana'], m: ['Month', 'Monat', 'Mes'], all: ['All time', 'Gesamt', 'Total'],
        periods: ['Period', 'Zeitraum', 'Periodo'],
        yourPlace: ['Your place', 'Dein Platz', 'Tu puesto'],
        notYet: ['Not ranked yet', 'Noch nicht dabei', 'Aún sin puesto'],
        notYetW: ['Log anything for ☀', 'Trag etwas ein für ☀', 'Registra algo para ☀'],
        notYetA: ['No place yet', 'Noch kein Platz', 'Aún sin puesto'],   /* 27 Dec 2026: it said "Log anything for XP"; not everything gives XP, and the box under it says what does */
        you: ['you', 'du', 'tú'],
        hidden: ['Hidden companion', 'Versteckter Begleiter', 'Compañero oculto'],
        hiddenMe: ['Only you see it', 'Nur du siehst ihn', 'Solo tú lo ves'],
        lv: ['Lv {n}', 'Lv {n}', 'Nv {n}'],
        sun: ['sunbeams', 'Sonnenstrahlen', 'rayos de sol'], xp: ['XP', 'XP', 'XP'],
        place: ['Place {n}', 'Platz {n}', 'Puesto {n}'],
        up: ['up {n}', '{n} hoch', 'sube {n}'], down: ['down {n}', '{n} runter', 'baja {n}'],
        empty: ['No one here yet. Be the first.', 'Noch niemand da. Sei der Erste.', 'Aún no hay nadie. Sé el primero.'],
        /* 26 Oct 2026 (Emmanuel, Monday 05:33: "Why have you broken the weekly leaderboard?"): right after the Monday reset the Week
           board is empty on purpose (everyone starts at 0), so it says so and offers the month's board, where everyone still is */
        emptyW: ['New week, everyone starts at 0 ☀. Log anything to take 1st place.', 'Neue Woche, alle starten bei 0 ☀. Trag etwas ein und hol dir Platz 1.', 'Semana nueva, todos empiezan en 0 ☀. Registra algo y toma el 1.er puesto.'],
        emptyM: ['New month, everyone starts at 0 ☀. Log anything to take 1st place.', 'Neuer Monat, alle starten bei 0 ☀. Trag etwas ein und hol dir Platz 1.', 'Mes nuevo, todos empiezan en 0 ☀. Registra algo y toma el 1.er puesto.'],
        seeM: ['See this month', 'Diesen Monat ansehen', 'Ver este mes'],
        open: ['Open {name}', '{name} öffnen', 'Abrir {name}'],
        levels: ['Levels', 'Level', 'Niveles'],
        left1: ['Last day', 'Letzter Tag', 'Último día'],
        leftN: ['{n} days left', 'Noch {n} Tage', 'Quedan {n} días'],
        forever: ['Forever', 'Für immer', 'Para siempre'],
        ladT: ['Levels', 'Level', 'Niveles'],
        ladLv: ['Level {n}', 'Level {n}', 'Nivel {n}'],
        ladNext: ['{x} XP to level {n}', 'Noch {x} XP bis Level {n}', '{x} XP para el nivel {n}'],
        ladMax: ['Top level reached', 'Höchstes Level erreicht', 'Nivel máximo alcanzado'],
        ladPct: ['{p}% of players', '{p}% der Spieler', '{p}% de los jugadores'],
        ladFew: ['under 1% of players', 'unter 1% der Spieler', 'menos del 1% de los jugadores'],
        ladEvo: ['Evolution', 'Entwicklung', 'Evolución'],
        ladYou: ['You are here', 'Du bist hier', 'Estás aquí'],
        ladLock: ['Locked', 'Gesperrt', 'Bloqueado'],
        ladFoot: ['Out of {n} players, real accounts only. Each person counts once.', 'Von {n} Spielern, nur echte Konten. Jede Person zählt einmal.', 'De {n} jugadores, solo cuentas reales. Cada persona cuenta una vez.'],
        close: ['Close', 'Schließen', 'Cerrar'],
        /* the rules, behind the ⓘ: one short line each */
        info: ['How it works', 'So funktioniert es', 'Cómo funciona'],
        members: ['Members', 'Mitglieder', 'Miembros'],
        /* 27 Dec 2026 (Emmanuel: "This window here is confusing to an 8-year-old ... needs to be easily understandable before you get
           points ... What are the things that give you points?"): one line says how you win, one box shows what gives ☀ */
        winW: ['Most ☀ by Sunday wins', 'Wer bis Sonntag die meisten ☀ hat, gewinnt', 'Gana quien tenga más ☀ el domingo'],
        winM: ['Most ☀ by {d} wins', 'Wer bis {d} die meisten ☀ hat, gewinnt', 'Gana quien tenga más ☀ el {d}'],
        winOne: ['#1 on {d} wins the month', 'Platz 1 am {d} gewinnt den Monat', 'El n.º 1 el {d} gana el mes'],
        iOne1: ['Your XP adds up for as long as you play. It never starts again', 'Deine XP zählen immer weiter. Sie beginnen nie neu', 'Tus XP se suman siempre. Nunca se reinician'],
        iOne2: ['Whoever is #1 on the last day of a month wins that month', 'Wer am letzten Tag eines Monats auf Platz 1 steht, gewinnt den Monat', 'Quien sea n.º 1 el último día del mes gana ese mes'],
        iOne3: ['XP also makes your companion level up', 'Mit XP steigt auch dein Begleiter im Level', 'Con XP tu compañero también sube de nivel'],
        iGame: ['The game: 20 XP for every game you finish, plus 1 XP for every 100 light, up to 60. Play as often as you like', 'Das Spiel: 20 XP für jedes Spiel, das du schaffst, plus 1 XP je 100 Licht, bis 60. Spiel so oft du willst', 'El juego: 20 XP por cada partida que terminas, más 1 XP por cada 100 de luz, hasta 60. Juega cuanto quieras'],
        iBody: ['Play with your head, eyes or hand: XP counts twice. On the treadmill: three times', 'Spiel mit Kopf, Augen oder Hand: XP zählen doppelt. Auf dem Laufband: dreifach', 'Juega con la cabeza, los ojos o la mano: los XP cuentan doble. En la cinta: triple'],
        /* 27 Dec 2026 (night): "500 XP, the most you can get every day" was read as a limit of 500 XP a day (a player asked for it
           to be removed). There is no limit on XP a day; the sentence now says what it meant, and iNoCap says the rest. */
        iNoCap: ['There is no limit on XP a day. The game pays every time you play', 'Es gibt kein Tageslimit für XP. Das Spiel zählt bei jedem Spielen', 'No hay límite de XP al día. El juego cuenta cada vez que juegas'],
        /* 29 Dec 2026 (Emmanuel: "if you have 100%, you should be getting, I would say 500 points ... depending on your percentage"): a food
           photo pays its percent of 500, the best one of the day counts (food-points-core.js) */
        iPic: ['Post your food in the Community: 100 % gives {x} XP, 50 % gives {h} XP. Your best photo of the day counts', 'Poste dein Essen in der Community: 100 % geben {x} XP, 50 % geben {h} XP. Dein bestes Foto des Tages zählt', 'Publica tu comida en la comunidad: 100 % da {x} XP, 50 % da {h} XP. Cuenta tu mejor foto del día'],
        iPicNo: ['Pictures without food and AI pictures give no XP', 'Bilder ohne Essen und KI-Bilder geben keine XP', 'Las fotos sin comida y las imágenes de IA no dan XP'],
        /* 30 Dec 2026 (Emmanuel: "one apple is not really a meal ... they just get the point as if they went grocery shopping") */
        iPicOne: ['Just one food, like an apple, is a snack: {x} XP, once a day', 'Nur ein Lebensmittel, zum Beispiel ein Apfel, ist ein Snack: {x} XP, einmal am Tag', 'Un solo alimento, como una manzana, es un tentempié: {x} XP, una vez al día'],
        iBest: ['Beat your best in the game: up to 100 XP more. Reach its top three: 10 XP more', 'Schlag deine Bestleistung im Spiel: bis zu 100 XP mehr. Unter die besten drei: 10 XP mehr', 'Supera tu mejor marca en el juego: hasta 100 XP más. Entra en los tres mejores: 10 XP más'],
        iTieA: ['Same XP: the higher level is ahead', 'Gleiche XP: das höhere Level liegt vorn', 'Mismos XP: va delante el nivel más alto'],
        winA: ['Most XP ever wins. It never starts again', 'Wer je die meisten XP hat, gewinnt. Es beginnt nie neu', 'Gana quien tenga más XP. Nunca se reinicia'],
        getT: ['Do this, get ☀', 'Dafür gibt es ☀', 'Haz esto, gana ☀'],
        getA: ['Do this, get XP', 'Dafür gibt es XP', 'Haz esto, gana XP'],
        today: ['Today {a} of {b}', 'Heute {a} von {b}', 'Hoy {a} de {b}'],
        k_food: ['Photograph your food', 'Dein Essen fotografieren', 'Fotografiar tu comida'],
        k_shop: ['Scan in the shop', 'Im Laden scannen', 'Escanear en la tienda'],
        k_pic: ['Post your food', 'Dein Essen posten', 'Publicar tu comida'],
        k_move: ['Move', 'Bewegen', 'Moverte'], k_meal: ['Log a meal', 'Essen eintragen', 'Anotar comida'], k_scan: ['Scan food', 'Essen scannen', 'Escanear comida'], k_fast: ['Fasting', 'Fasten', 'Ayunar'],
        k_macro: ['Food goal', 'Essensziel', 'Meta de comida'], k_water: ['Drink water', 'Wasser trinken', 'Beber agua'], k_other: ['Play the game', 'Das Spiel spielen', 'Jugar al juego'],
        capD: ['up to {n} a day', 'bis zu {n} am Tag', 'hasta {n} al día'],
        /* 27 Dec 2026 (Emmanuel: "How many points do you even get? ... you should clearly see how many points you got. Constantly ...
           not just in total, but how many you just added ... and at what time"): the box says how much each thing gives, the line under
           your place says what you just got, and Your XP lists every one. There is no limit on XP a day: the grey words beside a
           thing say which ones count ("one a day counts": one picture a day counts), never a cap on XP. */
        k_work: ['Finish a workout', 'Ein Training schaffen', 'Terminar un entreno'],
        w_pic: ['100 % = {x} XP', '100 % = {x} XP', '100 % = {x} XP'],
        upto: ['up to {n}', 'bis {n}', 'hasta {n}'],
        w_game: ['every game', 'jedes Spiel', 'cada partida'],
        w_food: ['{n} a day count', '{n} am Tag zählen', 'cuentan {n} al día'],
        w_shop: ['every find', 'jeder Fund', 'cada hallazgo'],
        w_work: ['{n} a day count', '{n} am Tag zählen', 'cuentan {n} al día'],
        rng: ['{a} to {b}', '{a} bis {b}', '{a} a {b}'],
        iFood: ['Your food: {x} XP a meal for the first {n} different meals each day. The first good meal of the day gives {q} XP more', 'Dein Essen: {x} XP pro Mahlzeit für die ersten {n} verschiedenen Mahlzeiten am Tag. Die erste gute Mahlzeit des Tages gibt {q} XP mehr', 'Tu comida: {x} XP por comida en las primeras {n} comidas distintas del día. La primera comida buena del día da {q} XP más'],
        iShop: ['In the shop: {a} to {b} XP for every find, up to {d} XP from finds each day. The first to add a new product gets {p} XP', 'Im Laden: {a} bis {b} XP für jeden Fund, bis zu {d} XP aus Funden am Tag. Wer ein neues Produkt zuerst hinzufügt, bekommt {p} XP', 'En la tienda: {a} a {b} XP por cada hallazgo, hasta {d} XP de hallazgos al día. Quien añade primero un producto nuevo recibe {p} XP'],
        iWork: ['A workout: {b} XP for finishing and {p} XP for every minute, up to {m} minutes. It counts from {n} minutes of moving, for the first {d} workouts each day', 'Ein Training: {b} XP fürs Schaffen und {p} XP für jede Minute, bis {m} Minuten. Es zählt ab {n} Minuten Bewegung, für die ersten {d} Trainings am Tag', 'Un entreno: {b} XP por terminar y {p} XP por cada minuto, hasta {m} minutos. Cuenta desde {n} minutos de movimiento, en los primeros {d} entrenos del día'],
        iCam: ['When the camera counts your moves, the workout gives double', 'Zählt die Kamera deine Bewegungen mit, gibt das Training das Doppelte', 'Si la cámara cuenta tus movimientos, el entreno da el doble'],
        lastNone: ['No XP yet today', 'Heute noch keine XP', 'Hoy aún sin XP'],
        lastDo: ['Post your food: up to {x} XP', 'Poste dein Essen: bis {x} XP', 'Publica tu comida: hasta {x} XP'],
        todayX: ['Today', 'Heute', 'Hoy'], yest: ['Yesterday', 'Gestern', 'Ayer'],
        xpT: ['Your XP', 'Deine XP', 'Tus XP'],
        xpNone: ['Nothing here yet. Do one of these and it shows up here', 'Hier steht noch nichts. Mach eins davon, dann steht es hier', 'Aún no hay nada. Haz una de estas cosas y aparecerá aquí'],
        xpFoot: ['These are your newest {n}', 'Das sind deine neuesten {n}', 'Estos son tus {n} más recientes'],
        minN: ['{n} min', '{n} Min', '{n} min'],
        /* what an entry was, in plain words (K.xpKind names the kind). Old things that pay nothing now keep their words. */
        xw_pen: ['Same meal posted twice', 'Zweimal dasselbe Essen', 'La misma comida dos veces'], xw_penback: ['Same meal twice, given back', 'Zweimal dasselbe Essen, zurückbekommen', 'Misma comida dos veces, devueltos'],
        xw_pic: ['Posted a picture', 'Bild gepostet', 'Publicaste una foto'],
        xw_picfood: ['Food photo', 'Essensfoto', 'Foto de comida'],
        xw_one: ['Snack', 'Snack', 'Tentempié'], xw_snack: ['Photo counts as a snack', 'Foto zählt als Snack', 'La foto cuenta como tentempié'], xw_snackback: ['Snack photo, given back', 'Snack-Foto, zurückbekommen', 'Foto de tentempié, devueltos'],
        xw_game: ['Played the game', 'Spiel gespielt', 'Jugaste al juego'],
        xw_best: ['New best in the game', 'Neue Bestleistung im Spiel', 'Nuevo récord en el juego'],
        xw_foodphoto: ['Photographed your food', 'Dein Essen fotografiert', 'Fotografiaste tu comida'],
        xw_foodscan: ['Scanned your food', 'Dein Essen gescannt', 'Escaneaste tu comida'],
        xw_food: ['Logged your food', 'Dein Essen eingetragen', 'Anotaste tu comida'],
        xw_meal1: ['First good meal of the day', 'Erste gute Mahlzeit des Tages', 'Primera comida buena del día'],
        xw_shop: ['Scanned in the shop', 'Im Laden gescannt', 'Escaneaste en la tienda'],
        xw_firstadd: ['Added a new product', 'Neues Produkt hinzugefügt', 'Añadiste un producto nuevo'],
        xw_workout: ['Finished a workout', 'Training geschafft', 'Entreno terminado'],
        xw_workoutcam: ['Finished a workout, the camera counted', 'Training geschafft, die Kamera hat mitgezählt', 'Entreno terminado, la cámara contó'],
        xw_aftermeal: ['Moved after a meal', 'Nach dem Essen bewegt', 'Te moviste después de comer'],
        xw_walk: ['Walk after a meal', 'Spaziergang nach dem Essen', 'Paseo después de comer'],
        xw_steps: ['Steps', 'Schritte', 'Pasos'],
        xw_water: ['Drank water', 'Wasser getrunken', 'Bebiste agua'],
        xw_fast: ['Fasting', 'Fasten', 'Ayuno'],
        xw_goal: ['Food goal', 'Essensziel', 'Meta de comida'],
        xw_sunfull: ['Day goal reached', 'Tagesziel erreicht', 'Meta del día lograda'],
        xw_streak: ['Streak bonus', 'Serien-Bonus', 'Bono de racha'],
        xw_discover: ['Found something new', 'Etwas Neues entdeckt', 'Descubriste algo nuevo'],
        xw_care: ['Sent care', 'Zuwendung geschickt', 'Enviaste cariño'],
        xw_post: ['Shared a post', 'Beitrag geteilt', 'Compartiste una publicación'],
        xw_aftercheck: ['After-meal checklist', 'Checkliste nach dem Essen', 'Lista de después de comer'],
        xw_birthday: ['Birthday', 'Geburtstag', 'Cumpleaños'],
        xw_quest: ['Quest done', 'Aufgabe geschafft', 'Misión hecha'],
        xw_swap: ['Saved a swap', 'Tausch gespeichert', 'Guardaste un cambio'],
        xw_tap: ['Exploring', 'Entdecken', 'Explorar'],
        xw_checkin: ['Checked in', 'Eingecheckt', 'Registro del día'],
        xw_glow: ['Weekly check-in', 'Wochen-Check-in', 'Registro semanal'],
        xw_craving: ['Handled a craving', 'Heißhunger gemeistert', 'Antojo superado'],
        xw_other: ['XP', 'XP', 'XP'],
        doneT: ['full for today', 'für heute voll', 'completo por hoy'],
        iFull: ['12 ☀ is a full day. More than that does not count', '12 ☀ sind ein voller Tag. Mehr zählt nicht', '12 ☀ es un día completo. Más no cuenta'],
        iNew: ['Week starts again on Monday, Month on the 1st', 'Die Woche beginnt montags neu, der Monat am 1.', 'La semana empieza el lunes, el mes el día 1'],
        iXp: ['The same things also give XP. XP makes your companion level up', 'Dasselbe gibt auch XP. Mit XP steigt dein Begleiter im Level', 'Lo mismo también da XP. Con XP tu compañero sube de nivel'],
        iMove: ['Places won or lost since your last day here', 'Plätze gewonnen oder verloren seit deinem letzten Tag hier', 'Puestos ganados o perdidos desde tu último día aquí'],
        iTie: ['Same score: more full-sun days wins, then level', 'Gleichstand: mehr volle Sonnentage gewinnen, dann das Level', 'Empate: gana quien tenga más días de sol lleno, luego el nivel'],
        iHid: ['Hidden orb: the owner keeps the companion private', 'Verdeckte Kugel: der Besitzer zeigt den Begleiter nicht', 'Esfera oculta: su dueño mantiene al compañero en privado'],
        iTap: ['Tap a companion to compare', 'Tipp auf einen Begleiter zum Vergleichen', 'Toca un compañero para comparar'],
        /* the versus view: a companion tapped */
        vsT: ['You vs {n}', 'Du vs. {n}', 'Tú vs. {n}'],
        vs: ['VS', 'VS', 'VS'],
        profile: ['Profile', 'Profil', 'Perfil'],
        profileL: ['Open {n}\'s profile', 'Profil von {n} öffnen', 'Abrir el perfil de {n}'],
        fullDays: ['Full-sun days', 'Volle Sonnentage', 'Días de sol lleno'],
        lvRow: ['Level', 'Level', 'Nivel'],
        goal: ['What it takes', 'Was es braucht', 'Lo que hace falta'],
        totals: ['{n} shares totals only', '{n} teilt nur die Summen', '{n} solo comparte totales'],
        s_meal: ['Meals', 'Mahlzeiten', 'Comidas'], s_scan: ['Scans', 'Scans', 'Escaneos'], s_move: ['Moves', 'Moves', 'Moves'], s_fast: ['Fasting', 'Fasten', 'Ayuno'],
        s_macro: ['Macro goals', 'Makroziele', 'Metas de macros'], s_water: ['Water', 'Wasser', 'Agua'], s_other: ['Other', 'Sonstiges', 'Otros'],
        /* what it takes, one short line (K.gap does the math) */
        gPass: ['+{x} ☀ by {d}', '+{x} ☀ bis {d}', '+{x} ☀ para el {d}'],
        gToday: ['{acts} today does it', 'Heute reicht {acts}', 'Hoy basta {acts}'],
        gDay1: ['≈ 1 day', '≈ 1 Tag', '≈ 1 día'], gDays: ['≈ {n} days', '≈ {n} Tage', '≈ {n} días'],
        gNo: ['Out of reach until {d}', 'Bis {d} nicht mehr drin', 'Fuera de alcance hasta el {d}'],
        gLead: ['Ahead by {x} ☀', '{x} ☀ vorne', '{x} ☀ por delante'],
        gCatch: ['{n} needs +{y} by {d}', '{n} braucht +{y} bis {d}', '{n} necesita +{y} para el {d}'],
        gSafe: ['safe until {d}', 'sicher bis {d}', 'a salvo hasta el {d}'],
        gPassA: ['+{x} XP', '+{x} XP', '+{x} XP'],
        gLeadA: ['Ahead by {x} XP', '{x} XP vorne', '{x} XP por delante'],
        gTie: ['Tie · you win on {why}', 'Gleichstand · du gewinnst durch {why}', 'Empate · ganas por {why}'],
        tb_full: ['full-sun days', 'volle Sonnentage', 'días de sol lleno'],
        tb_lv: ['level', 'das Level', 'nivel'],
        tb_name: ['name', 'den Namen', 'nombre'],
        gIn: ['+1 ☀ by {d} puts you on', '+1 ☀ bis {d} bringt dich rein', '+1 ☀ para el {d} te mete'],
        gInA: ['Any XP puts you on', 'Jede XP bringt dich rein', 'Cualquier XP te mete'],
        gAlone: ['Only you so far', 'Bisher nur du', 'Por ahora solo tú'],
        a_move: ['a Move', 'ein Move', 'un Move'], a_meal: ['a meal', 'eine Mahlzeit', 'una comida'], a_scan: ['a scan', 'ein Scan', 'un escaneo'],
        a_water: ['a glass of water', 'ein Glas Wasser', 'un vaso de agua'], a_fast: ['a fasting milestone', 'ein Fasten-Meilenstein', 'un hito de ayuno'], a_macro: ['a macro goal', 'ein Makroziel', 'una meta de macros'],
        n_move: ['{n} Moves', '{n} Moves', '{n} Moves'], n_meal: ['{n} meals', '{n} Mahlzeiten', '{n} comidas'], n_scan: ['{n} scans', '{n} Scans', '{n} escaneos'],
        n_water: ['{n} glasses of water', '{n} Gläser Wasser', '{n} vasos de agua'], n_fast: ['{n} fasting milestones', '{n} Fasten-Meilensteine', '{n} hitos de ayuno'], n_macro: ['{n} macro goals', '{n} Makroziele', '{n} metas de macros']
    };
    function lang() { try { return Math.max(0, ['en', 'de', 'es'].indexOf((W.LowiLang && W.LowiLang.get()) || localStorage.getItem('lowispike.lang') || 'en')); } catch (e) { return 0; } }
    /* a short date that ends in a dot ("19. Okt.") followed by the sentence's own dot gave "19. Okt.." in German: one dot */
    function tr(k, v) { let s = (T[k] || [k])[lang()] || T[k][0]; for (const x in v || {}) s = s.split('{' + x + '}').join(String(v[x])); return v ? s.replace(/(^|[^.])\.\.(?!\.)/g, '$1.') : s; }
    /* BH-006 name chain (same helper as companion.js / misty-hub.js): own companion > a typed name > Misty */
    function companionName() { const pick = v => { v = v == null ? '' : String(v).trim(); return v ? v.slice(0, 24) : ''; }; let auto = ''; try { auto = pick(W.LowiHerbIdentity && W.LowiHerbIdentity.autoName && W.LowiHerbIdentity.autoName()); } catch (e) { } const typed = v => { v = pick(v); return v && v !== auto ? v : ''; }; let n = ''; try { const B = W.LowiBirthCompanion; if (B && B.has && B.has()) { const c = B.get(); n = pick(c && c.name); } } catch (e) { } if (!n) try { const t = W.LowiHerbTamagotchi, p = t && t.readPrefs && t.readPrefs(); n = typed(p && p.name); } catch (e) { } if (!n) try { const R = W.LowiR2, s = R && R.S && R.S(); n = typed(s && s.herb && s.herb.name); } catch (e) { } return n || (typeof window !== 'undefined' && window.LowiDefaultName ? window.LowiDefaultName() : 'Misty'); }
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    /* 28 Oct 2026 (Emmanuel: "When I open Rangliste ... I would like it to open at week because it always opens at Gesamt. Barely
       anyone cares about Gesamt. They care about month, but they more care about this week ... that's just where it opens."):
       every visit starts on Woche. The old code kept the last period forever (localStorage 'lowispike.ranking.period'), so one look
       at Gesamt made every later visit open on Gesamt. Now Woche / Monat / Gesamt is only kept while you stay on the board; opening
       the Ranking tab again or coming back to Community starts on the week. Only a board asked for on purpose (Misty's rank pill,
       setPeriod) opens that one board, once. The stale saved choice is cleared. */
    const KEY = 'lowispike.ranking.period';
    try { localStorage.removeItem(KEY); } catch (e) { }
    /* 27 Dec 2026 (night, Emmanuel: "It's still very confusing. I think we need to remove weekly and monthly. Because this is all about
       all time ... whoever's in the highest spot in that month gets the win ... And it still has the sun bean and then the XP points.
       That's very confusing."): ONE board (all time) and ONE kind of points (XP). No period switch, no sunbeams on the Ranking. The
       week and month code stays behind this switch; false brings the three boards back. */
    const ONE = true;
    let per = ONE ? 'all' : 'w', asked = null;   /* asked: { k, t } a board asked for on purpose, good for the visit that opens in the next 3 s */
    let box = null, looks = {}, fetchedAt = 0, fetching = false;
    const CC = () => W.LowiCompanionCore, LC = () => W.LowiCompanion, R3 = () => W.LowiR3;
    function people() { try { const r = R3(); return (r && r.everyone) ? r.everyone() : []; } catch (e) { return []; } }
    function myCare() { try { const r = R3(), m = r && r.me && r.me(); return m && m.care; } catch (e) { return null; } }
    function allLooks() { let f = {}; try { f = (LC() && LC().friendLooks && LC().friendLooks()) || {}; } catch (e) { } return Object.assign({}, f, looks); }
    async function fetchLooks(uids) {
        uids = uids.filter(u => u && !/^bot:/.test(u));
        if (fetching || !uids.length || Date.now() - fetchedAt < 120000) return;
        const X = W.LOWI_CLOUD_X; if (!X || !X.client) return;
        try { const st = X.state(); if (!st || !st.live) return; } catch (e) { return; }
        fetching = true;
        try {
            const sb = await X.client();
            const r = await sb.from('profiles').select('id,look').in('id', uids.slice(0, 60));
            if (!r.error && Array.isArray(r.data)) {
                const next = {}, C = CC();
                r.data.forEach(row => { if (row && row.look && (!C || C.decode(row.look))) next[row.id] = row.look; });
                looks = next; fetchedAt = Date.now();
                await fetchMixes(sb, uids);
                if (box && box.isConnected) render(box);
                if (cmpEl) drawCmp();
            }
        } catch (e) { } finally { fetching = false; }
    }
    /* the companion of one entry: genome + title, or null when it is hidden */
    function companion(p, lv) {
        const C = CC(); if (!C) return null;
        const L = lang();
        if (p.me) {
            let g = null, name = '';
            try { g = LC() && LC().genome ? LC().genome() : null; } catch (e) { }
            /* Bug hunt Oct 23: your own row shows the name Misty's card shows (BH-006 chain: own companion > a typed name > Misty),
               never the old herb auto name ("Sunny Leaf" for a Leo) */
            try { const B = W.LowiBirthCompanion; if (B && B.displayName) name = B.displayName(); } catch (e) { }
            if (!name) name = companionName();
            return { g, name: name || (typeof window !== 'undefined' && window.LowiDefaultName ? window.LowiDefaultName() : 'Misty'), form: g ? C.formName(g.st, g.el, L) : '', named: true, me: true };
        }
        const code = K.lookFor(p, allLooks()), g = code ? C.decode(code) : null;
        if (!g) return null;
        /* 23 Oct 2026 (Eman: "show their name, the names they chose for their companions. And beneath that, the ranks."): the
           chosen name when the owner's app has shared it, else the evolution form as before */
        const form = C.formName(g.st, g.el, L);
        /* 24 Oct 2026 (Eman: "What does Tide Radiant even mean? ... Ideally we only see the names of their companion and their own
           names"): "Tide Radiant", "Breeze Drifter" are the evolution form (element word + stage word, companion-core.js formName).
           Ranking and the compare sheet no longer print the form as an extra line: each person is their companion's name and their
           own name, plus the level. A companion whose owner never shared a name still shows its form here, once, as its name. */
        return g.nm ? { g, name: g.nm, form, named: true } : { g, name: form, form: '', named: false };
    }
    function art(c, key, big, lv) {
        /* 9 Dec 2026 (Emmanuel: "the companions still look like the old design ... check if everyone got a companion update"): every
           companion on the board is the new body (companion-portrait.js), drawn for the level it shows; yours is yours. Someone who
           shares no look gets the same body in calm default colours instead of a grey ball. */
        const P = W.LowiPortrait;
        if (!c || !c.g) {
            if (c && c.me && P && P.own) { try { return '<span class="rk-orb" aria-hidden="true">' + P.own(key, { level: lv }) + '</span>'; } catch (e) { } }
            let h = ''; try { h = P && P.svg ? P.svg(null, key, { level: lv }) : ''; } catch (e) { h = ''; }
            return '<span class="rk-orb rk-hid' + (h ? ' rk-hid-lp' : '') + '" aria-hidden="true">' + (h || '<i></i>') + '</span>';
        }
        let s = '';
        try { if (P && P.svg) s = c.me && P.own ? P.own(key, { level: lv }) : P.svg(c.g, key, { level: lv }); } catch (e) { s = ''; }
        if (!s) try { s = big && LC() && LC().friendSVG ? LC().friendSVG(c.g, key) : CC().miniSVG(c.g, key); } catch (e) { s = ''; }
        if (!s) { try { s = CC().miniSVG(c.g, key); } catch (e) { } }
        return '<span class="rk-orb" aria-hidden="true">' + s + '</span>';
    }
    function score(x) { return K.fmt(x.pts, lang()); }
    function unitLong() { return per === 'all' ? tr('xp') : tr('sun'); }
    /* the app's own icons (lowi-icons.js), labelled when they carry meaning; without them (offline tests) a plain character */
    function ico(name, label, cls, fb) {
        const I = W.LowiIcons;
        if (I && typeof I.svg === 'function') { try { const s = I.svg(name, { label: label || '', cls: cls || '' }); if (s) return s; } catch (e) { } }
        return '<i class="rk-fb ' + (cls || '') + '"' + (label ? ' role="img" aria-label="' + esc(label) + '"' : ' aria-hidden="true"') + '>' + (fb || '') + '</i>';
    }
    /* what a number counts: a golden sun (Week, Month) or a small XP tag (All time) */
    function uIco(k) { return k === 'all' ? '<i class="rk-xp" role="img" aria-label="XP">XP</i>' : ico('sun', tr('sun'), 'rk-sun', '\u2600'); }
    function pIco(k) { return k === 'all' ? ico('star', '', 'rk-star', '\u2605') : k === 'm' ? ico('calendar', '', 'rk-cal', '\u25a6') : ico('sun', '', 'rk-sun', '\u2600'); }
    /* under the companion's name: a small level chip and the owner (the evolution form is in the versus view and the levels) */
    function ownerLine(p, lv, c) {
        const o = ownerOf(p);
        return '<small class="rk-own"><span class="rk-lv num">' + esc(tr('lv', { n: lv })) + '</span>' + (o ? '<span class="rk-ownr">' + esc(o) + '</span>' : '') + '</small>';
    }
    /* 24 Oct 2026 (Eman: "when you read your own, it just says you ... If I'm looking at my own self, it should say my name"): your own
       entry shows your name like everyone else's: the profile name, else the account's user name (the part of the sign-in email before
       the @), never "you" / "du" / "tú". With neither, the owner line is left out. Your row keeps its glow. */
    function myName(p) {
        const ok = v => { v = v == null ? '' : String(v).trim(); return v && !/^(you|du|t\u00fa|tu)$/i.test(v) ? v.slice(0, 32) : ''; };
        let n = '';
        try { const S = W.LowiR2 && W.LowiR2.S && W.LowiR2.S(); n = ok(S && S.user && S.user.name); } catch (e) { }
        if (!n) n = ok(p && p.n);
        if (!n) try { const X = W.LOWI_CLOUD_X, st = X && X.state && X.state(); n = ok(st && st.email ? String(st.email).split('@')[0] : ''); } catch (e) { }
        return n;
    }
    function ownerOf(p) { return p && p.me ? myName(p) : String((p && p.n) || ''); }
    /* ▲▼: places won or lost since your last day on this board (kept on this phone, per board and period) */
    const MV = 'lowispike.ranking.moves';
    const idOf = p => p && p.me ? 'me' : p && p.uid ? 'u:' + p.uid : 'n:' + String((p && p.n) || '').toLowerCase();
    function dayKey(t) { const d = new Date(t); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
    function moves(k, list, now) {
        const sp = K.span(k, now), pk = k + ':' + (sp ? +sp.start : 'all'), today = dayKey(now);
        let all = {}; try { all = (o => o && typeof o === "object" ? o : {})(JSON.parse(localStorage.getItem(MV) || '{}')); } catch (e) { all = {}; }
        let s = all[k]; if (!s || s.pk !== pk || typeof s.cur !== 'object') s = { pk, day: today, cur: {}, prev: null };
        if (s.day !== today) { s.prev = s.cur; s.day = today; }
        const cur = {}; list.forEach(x => { cur[idOf(x.p)] = x.rank; });
        s.cur = cur; all[k] = s;
        try { localStorage.setItem(MV, JSON.stringify(all)); } catch (e) { }
        const out = {}; if (s.prev) list.forEach(x => { const was = +s.prev[idOf(x.p)]; if (was && was !== x.rank) out[idOf(x.p)] = was - x.rank; });
        return out;
    }
    function mvHTML(d) { return d > 0 ? '<span class="rk-mv up" aria-hidden="true">\u25b2' + d + '</span>' : d < 0 ? '<span class="rk-mv dn" aria-hidden="true">\u25bc' + (-d) + '</span>' : ''; }
    function attrs(x, c, d) {
        const p = x.p, nm = c ? c.name : tr('hidden');
        return ' data-rk="open" data-key="' + esc(idOf(p)) + '" data-who="' + esc(p.n || '') + '"' + (p.uid ? ' data-uid="' + esc(p.uid) + '"' : '') + (p.me ? ' data-me="1"' : '') +
            ' aria-label="' + esc(tr('place', { n: x.rank }) + ', ' + nm + ', ' + tr('lv', { n: x.lv }) + (ownerOf(p) ? ', ' + ownerOf(p) : '') + ', ' + score(x) + ' ' + unitLong() + (d ? ', ' + tr(d > 0 ? 'up' : 'down', { n: Math.abs(d) }) : '')) + '"';
    }
    function ptsHTML(x) { return '<span class="rk-pts"><b class="num" data-v="' + x.pts + '">' + score(x) + '</b>' + uIco(per) + '</span>'; }
    function podHTML(x, slot, mv) {
        const c = companion(x.p, x.lv), d = mv[idOf(x.p)];
        return '<button type="button" class="rk-pod-i rk-p' + x.rank + (x.p.me ? ' me' : '') + '"' + attrs(x, c, d) + '>' +
            (x.rank === 1 ? '<span class="rk-crown" aria-hidden="true">' + ico('crown', '', 'rk-crown-i', '\u265b') + '</span>' : '') +
            '<span class="rk-pod-art">' + art(c, 'rkp' + slot, true, x.lv) + mvHTML(d) + '</span>' +
            '<b class="rk-cn">' + esc(c ? c.name : tr('hidden')) + '</b>' + ownerLine(x.p, x.lv, c) + ptsHTML(x) +
            '<span class="rk-step" aria-hidden="true"><b class="rk-medal m' + x.rank + '">' + x.rank + '</b></span></button>';
    }
    function rowHTML(x, i, mv) {
        const c = companion(x.p, x.lv), d = mv[idOf(x.p)];
        return '<li><button type="button" class="rk-row' + (x.p.me ? ' me' : '') + '"' + attrs(x, c, d) + '><span class="rk-n"><b class="num">' + x.rank + '</b>' + mvHTML(d) + '</span>' + art(c, 'rkl' + i, false, x.lv) +
            '<span class="rk-who"><b class="rk-cn">' + esc(c ? c.name : tr('hidden')) + '</b>' + ownerLine(x.p, x.lv, c) + '</span>' + ptsHTML(x) + '</button></li>';
    }
    /* your level and how far to the next one, for the ring around the level number */
    function myLevel() {
        try { const d = K.ladder(people()), lo = d.my > 1 ? d.steps[d.my - 1].xp : 0; return { lv: d.my, prog: d.next == null ? 1 : Math.max(0, Math.min(1, (d.xp - lo) / Math.max(1, d.next - lo))) }; } catch (e) { return null; }
    }
    function meHTML(list, mv) {
        const x = K.mine(list), self = people().find(p => p && p.me) || { me: true, n: '' }, L = myLevel(), lv = x ? x.lv : (L ? L.lv : K.level(self)), c = companion(self, lv), d = x ? mv.me : 0;
        const ring = '<span class="rk-lvr" style="--p:' + (L ? L.prog : 0).toFixed(3) + '" aria-hidden="true"><b class="num">' + lv + '</b></span>';
        const sub = !x ? '<small class="rk-own"><span class="rk-ownr">' + sunHTML(esc(per === 'all' ? tr('notYetA') : tr('notYetW'))) + '</span></small>' :
            '<small class="rk-own"><span class="rk-lv num">' + esc(tr('lv', { n: lv })) + '</span>' + (shared() ? (myName(self) ? '<span class="rk-ownr">' + esc(myName(self)) + '</span>' : '') : '<span class="rk-ownr">' + ico('eye', '', 'rk-eye', '') + esc(tr('hiddenMe')) + '</span>') + '</small>';
        /* 27 Dec 2026: your place and the line "what you just got" under it are one card (rk-mine) */
        return '<div class="rk-mine"><button type="button" class="rk-me' + (x ? '' : ' off') + '" data-rk="ladder" data-me="1" data-key="_me" aria-haspopup="dialog" aria-label="' + esc(tr('yourPlace') + ', ' + (x ? '#' + x.rank + ', ' + score(x) + ' ' + unitLong() : tr('notYet')) + ', ' + (c ? c.name : (typeof window !== 'undefined' && window.LowiDefaultName ? window.LowiDefaultName() : 'Misty')) + ', ' + tr('lv', { n: lv }) + (d ? ', ' + tr(d > 0 ? 'up' : 'down', { n: Math.abs(d) }) : '') + ', ' + tr('levels')) + '" data-who="' + esc(self.n || '') + '">' +
            '<span class="rk-me-rk"><b class="num">' + (x ? '#' + x.rank : '\u2013') + '</b>' + mvHTML(d) + '</span>' +
            '<span class="rk-me-art">' + art(c, 'rkme', false, lv) + ring + '</span>' +
            '<span class="rk-who"><b class="rk-cn">' + esc(c ? c.name : (typeof window !== 'undefined' && window.LowiDefaultName ? window.LowiDefaultName() : 'Misty')) + '</b>' + sub + '</span>' +
            (x ? ptsHTML(x) : '') + '<span class="rk-me-go" aria-hidden="true">' + ico('chevron', '', 'rk-chev', '\u203a') + '</span></button>' + (ONE ? lastHTML() : '') + '</div>';
    }
    /* what gives points: the sun meter's own numbers (sun-meter.js PTS, CAP), biggest first. 'other' is the ride (1 a ride). A tile that
       gave all it can today is ticked. The whole box opens How it works. */
    const GET = [['move', 'move', '\u2191'], ['meal', 'plate', '\u25cf'], ['scan', 'scan', '\u25a3'], ['fast', 'hourglass', '\u231b'], ['macro', 'target', '\u25ce'], ['water', 'water', '\u25cf'], ['other', 'wave', '\u223f']];
    const GETX = [['pic', 'camera', '\u25a3'], ['other', 'wave', '\u223f'], ['food', 'plate', '\u25cf'], ['shop', 'scan', '\u25a3'], ['move', 'move', '\u2191']];   /* the one board (XP): a picture in the Community comes first, it pays the most */
    const sunPts = s => ((W.LowiSun && W.LowiSun.PTS) || { meal: 3, scan: 3, move: 4, fast: 3, macro: 2, water: 1, other: 1 })[s];
    const sunCap = s => ((W.LowiSun && W.LowiSun.CAP) || { meal: 9, scan: 6, move: 8, fast: 6, macro: 4, water: 4, other: 3 })[s];
    function getHTML() {
        if (ONE) return boxHTML();
        const all = per === 'all', mx = all ? null : myMix(per), G = (W.LowiSun && W.LowiSun.GOAL) || 12, live = !!(mx && mx.key);
        return '<button type="button" class="rk-get" data-rk="info" aria-haspopup="dialog"><span class="rk-get-h"><b>' + sunHTML(esc(tr(all ? 'getA' : 'getT'))) + '</b>' +
            (live ? '<small class="num">' + esc(tr('today', { a: mx.today, b: G })) + '</small>' : '') + '</span>' +
            (live ? '<span class="rk-get-bar" aria-hidden="true"><i style="width:' + Math.round(100 * mx.today / G) + '%"></i></span>' : '') +
            '<span class="rk-get-g">' + (ONE ? GETX : GET).map(g => { const full = live && mx.today < G && !mx.room[g[0]];
                return '<span class="rk-get-i' + (full ? ' full' : '') + '">' + ico(g[1], '', 'rk-get-ic', g[2]) + '<span>' + esc(tr('k_' + g[0])) + '</span>' + (all ? '' : full ? '<b role="img" aria-label="' + esc(tr('doneT')) + '">\u2713</b>' : '<b class="num">+' + sunPts(g[0]) + '</b>') + '</span>'; }).join('') + '</span></button>';
    }
    /* ---------- 27 Dec 2026 (Emmanuel: "what is moving? How many points do you even get? ... you should clearly see how many points
       you got. Constantly ... not just in total, but how many you just added ... and at what time"; a report that a workout
       seemed to give no points): the box says how much each thing gives, the line under your place says what you just got and today's
       sum, and a tap on it lists every XP you got (Your XP). Every number is read from the code that pays it, so the board cannot
       say another one; where that code is not loaded yet the same number stands here and tests/xp-visible-20261227.test.cjs holds
       the two together. There is no limit on XP a day. ---------- */
    /* the game's numbers are stream-ride.js payRide's (it exports none): lo for finishing and 1 XP per `per` light, hi at most; with the body x body, on the
       treadmill x tread; a new best up to `best` more, its top three `top` more */
    const RIDE_XP = { lo: 20, hi: 60, per: 100, body: 2, tread: 3, best: 100, top: 10 };
    function xpNums() {
        const mf = W.LowiMoveFinishCore, g = W.LowiGroceryCore, vb = W.LowiVitalsBridge, cm = W.LowiCommunity, pf = W.LowiPathfinder;
        const gx = (g && g.XP) || { hintBarcode: 12, hintPhoto: 6, ownBarcode: 5, ownPhoto: 3, find: 4 };
        const finds = [gx.hintBarcode, gx.hintPhoto, gx.ownBarcode, gx.ownPhoto, gx.find].map(Number).filter(n => n > 0);
        const wr = mf && mf.range ? mf.range(false) : { min: 53, max: 80 };
        let q = 0; try { q = vb && vb.mealFirstXp ? +vb.mealFirstXp() || 0 : 0; } catch (e) { q = 0; }
        const fp = W.LowiFoodPoints;
        return { pic: (cm && +cm.PHOTO_XP) || 500, one: (fp && +fp.ONE) || 10, gameLo: RIDE_XP.lo, gameHi: RIDE_XP.hi, food: (vb && +vb.MEAL_XP) || 15, foodDay: (vb && +vb.MEAL_CAP) || 8, foodFirst: q || 30,
            shopLo: Math.min.apply(null, finds), shopHi: Math.max.apply(null, finds), shopDay: (g && +g.XP_DAY_CAP) || 60, firstAdd: (pf && +pf.XP) || 100,
            workLo: wr.min, workHi: wr.max, workDay: (mf && +mf.PER_DAY) || 3, workFrom: (mf && +mf.MIN_MIN) || 3, workTo: (mf && +mf.MAX_MIN) || 30, workBase: (mf && +mf.BASE) || 50, workPer: (mf && +mf.PER_MIN) || 1 };
    }
    /* the five things, biggest first: symbol, plain name, a few grey words (which ones count), the XP at the right */
    function gxRows() {
        const n = xpNums(), rng = (a, b) => '+' + tr('rng', { a: fmt(a), b: fmt(b) });
        return [
            { ic: ['camera', '\u25a3'], name: tr('k_pic'), how: tr('w_pic', { x: fmt(n.pic) }), amt: tr('upto', { n: fmt(n.pic) }) },
            { ic: ['wave', '\u223f'], name: tr('k_other'), how: tr('w_game'), amt: rng(n.gameLo, n.gameHi) },
            { ic: ['plate', '\u25cf'], name: tr('k_food'), how: tr('w_food', { n: n.foodDay }), amt: '+' + fmt(n.food) },
            { ic: ['scan', '\u25a3'], name: tr('k_shop'), how: tr('w_shop'), amt: rng(n.shopLo, n.shopHi) },
            { ic: ['move', '\u2191'], name: tr('k_work'), how: tr('w_work', { n: n.workDay }), amt: rng(n.workLo, n.workHi) }
        ];
    }
    function gxHTML() {
        return '<span class="rk-gx">' + gxRows().map(r => '<span class="rk-gx-i">' + ico(r.ic[0], '', 'rk-get-ic', r.ic[1]) + '<span class="rk-gx-w"><b>' + esc(r.name) + '</b> <small>' + esc(r.how) + '</small></span>' +
            '<span class="rk-gx-a"><b class="num">' + esc(r.amt) + '</b>' + uIco('all') + '</span></span>').join('') + '</span>';
    }
    function boxHTML() {
        return '<button type="button" class="rk-get rk-getx" data-rk="info" aria-haspopup="dialog"><span class="rk-get-h"><b>' + esc(tr('getA')) + '</b><span class="rk-get-go" aria-hidden="true">' + ico('chevron', '', 'rk-chev', '\u203a') + '</span></span>' +
            '<span class="rk-get-g">' + gxHTML() + '</span></button>';
    }
    /* an entry in plain words: its kind's words, a workout with its minutes; an unknown kind shows the label it was stored with,
       and a label that looks like an internal name shows plain "XP" */
    function mealLogs() { try { const S = W.LowiR2 && W.LowiR2.S && W.LowiR2.S(); return S && Array.isArray(S.logs) ? S.logs : []; } catch (e) { return []; } }
    function xpWords(e) {
        if (!e) return tr('xw_other');
        let log = null; if (e.eventId && (/^meal/.test(String(e.src || '')) || /^(meal|plan-meal):/.test(String(e.eventId)))) log = mealLogs().find(l => l && l.eventId === e.eventId) || null;
        const k = K.xpKind(e, log);
        if (k && T['xw_' + k]) { const m = /^workout/.test(k) ? K.xpMin(e) : 0, p = k === 'pic' && e.pct != null && Number.isFinite(+e.pct) ? Math.round(+e.pct) : null; if (p != null) return tr('xw_picfood') + ' \u00b7 ' + p + '\u202f%'; return tr('xw_' + k) + (m ? ' \u00b7 ' + tr('minN', { n: m }) : ''); }
        const lab = String(e.label || '').trim();
        return lab && !/^[\w.-]*[:_][\w:.-]*$/.test(lab) ? lab : tr('xw_other');
    }
    function tm(ts) { try { return new Date(+ts).toLocaleTimeString(LOC[lang()], { hour: lang() ? '2-digit' : 'numeric', minute: '2-digit' }); } catch (e) { const d = new Date(+ts); return d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0'); } }
    /* the line under your place: what you just got (amount, plain words, time) and today's sum; nothing yet today says so and what
       to do. A tap opens Your XP. */
    const sgn = n => (+n < 0 ? '\u2212' + fmt(-n) : '+' + fmt(n));
    function lastHTML() {
        const L = ledger(), now = Date.now(), sum = K.xpToday(L, now), top = K.xpLast(L), last = top && (sum > 0 || (top.amt < 0 && K.xpDay(top.ts) === K.xpDay(now))) ? top : null, n = xpNums();
        const words = last ? xpWords(last.e) : '', todo = tr('lastDo', { x: fmt(n.pic) });
        const label = tr('xpT') + ': ' + (last ? sgn(last.amt) + ' XP, ' + words + ', ' + tm(last.ts) + '. ' + tr('todayX') + ' ' + sgn(sum) + ' XP' : tr('lastNone') + '. ' + todo);
        return '<button type="button" class="rk-last' + (last ? '' : ' none') + '" data-rk="xp" aria-haspopup="dialog" aria-label="' + esc(label) + '">' +
            '<span class="rk-last-a">' + (last ? '<b class="num">' + sgn(last.amt) + ' XP</b> <span>' + esc(words) + '</span>' : '<b>' + esc(tr('lastNone')) + '</b>') + '</span>' +
            '<span class="rk-last-b">' + (last ? '<time class="num">' + esc(tm(last.ts)) + '</time><span class="rk-last-t"><small>' + esc(tr('todayX')) + '</small><b class="num">' + sgn(sum) + '</b>' + uIco('all') + '</span>' : '<span>' + esc(todo) + '</span>') + '</span>' +
            '<span class="rk-last-go" aria-hidden="true">' + ico('chevron', '', 'rk-chev', '\u203a') + '</span></button>';
    }
    function html() {
        const now = Date.now(), list = K.rows(people(), per, now, myCare()), top = list.slice(0, 3), rest = K.board(list).slice(3), mv = moves(per, list, now), sp = K.span(per, now);
        const msp = ONE ? K.span('m', now) : sp, left = msp ? msp.left + 1 : 0;
        const win = '<p class="rk-win">' + sunHTML(esc(ONE ? tr('winOne', { d: dShort(msp.end) }) : per === 'all' ? tr('winA') : per === 'm' ? tr('winM', { d: dShort(sp.end) }) : tr('winW'))) + '</p>';
        let h = '<div class="rk-top' + (ONE ? ' rk-one' : '') + '">' + (ONE ? win : '<div class="rk-seg" role="tablist" aria-label="' + esc(tr('title') + ', ' + tr('periods')) + '" style="--rk-i:' + K.PERIODS.indexOf(per) + '">' +
            K.PERIODS.map(k => '<button type="button" role="tab" class="rk-segb" data-rk="per" data-k="' + k + '" aria-selected="' + (k === per) + '" tabindex="' + (k === per ? 0 : -1) + '">' + esc(tr(k)) + '</button>').join('') + '</div>') +
            /* 5 Nov 2026 (owner: "move the members to ranking ... that round button there becomes members, we can see everyone and who is
               online, so the chat doesn't become a snitch"): the round button opens People (people-directory.js: everyone, with Online
               right now at the top), which used to open from the Community heading. How it works moved next to the XP / Forever chips. */
            '<button type="button" class="rk-info rk-mem" data-rk="members" aria-haspopup="dialog" aria-label="' + esc(tr('members')) + '">' + ico('users', '', 'rk-info-i', '\u25cf') + '</button></div>' +
            (ONE ? '' : win) + '<div class="rk-chips">' +
            '<span class="rk-chip">' + (msp ? ico('hourglass', '', 'rk-hg', '\u231b') : '<b class="rk-inf8" aria-hidden="true">\u221e</b>') + '<span>' + esc(msp ? (left <= 1 ? tr('left1') : tr('leftN', { n: left })) : tr('forever')) + '</span></span>' +
            '<button type="button" class="rk-chip rk-how" data-rk="info" aria-haspopup="dialog">' + ico('info', '', 'rk-how-i', 'i') + (ONE ? '<span class="rk-how-x">' + esc(tr('getA')) + '</span>' : '') + '<span class="rk-how-t">' + esc(tr('info')) + '</span></button></div>' +
            meHTML(list, mv) + getHTML();
        if (!list.length) h += '<p class="rk-empty">' + ico('trophy', '', 'rk-empty-i', '') + '<span>' + sunHTML(esc(tr(per === 'w' ? 'emptyW' : per === 'm' ? 'emptyM' : 'empty'))) + '</span>' +
            (per === 'w' && K.rows(people(), 'm', now, myCare()).length ? '<button type="button" class="rk-seem" data-rk="per" data-k="m">' + esc(tr('seeM')) + '</button>' : '') + '</p>';
        else {
            h += '<div class="rk-pod n' + top.length + '">' + K.podium(list).map((x, i) => podHTML(x, i, mv)).join('') + '</div>';
            if (rest.length) h += '<ol class="rk-list">' + rest.map((x, i) => rowHTML(x, i, mv)).join('') + '</ol>';
        }
        return { h, uids: list.map(x => x.p && x.p.uid).filter(Boolean) };
    }
    /* People needs a signed-in account (people-directory.js returns null otherwise): then the button says so in place of opening nothing */
    function openMembers(t) {
        const P = W.LowiPeopleDir;
        let ok = null; try { ok = P && typeof P.open === 'function' ? P.open({ at: 'here' }) : null; } catch (e) { ok = null; }
        if (!ok && t) { t.classList.remove('rk-nudge'); void t.offsetWidth; t.classList.add('rk-nudge'); }
    }
    function wire(b) {
        if (b.__rk) return; b.__rk = 1;
        b.addEventListener('click', e => {
            const t = e.target.closest('[data-rk]'); if (!t || !b.contains(t)) return;
            if (t.dataset.rk === 'per') { if (ONE) return; per = K.period(t.dataset.k); render(b); const n = b.querySelector('.rk-segb[aria-selected="true"]'); if (n) n.focus({ preventScroll: true }); return; }
            if (t.dataset.rk === 'info') { openInfo(t); return; }
            if (t.dataset.rk === 'xp') { openXp(t); return; }
            if (t.dataset.rk === 'members') { openMembers(t); return; }
            if (t.dataset.rk === 'ladder') { openLadder(t); return; }
            /* 23 Oct, 15:00 (Eman: "only if I click on someone do I see the comparison of the stats"): a companion opens You vs them,
               your own entry opens your levels */
            if (t.dataset.rk === 'open') { if (t.dataset.me === '1') openLadder(t); else openCmp({ uid: t.dataset.uid || '', n: t.dataset.who || '' }, t); }
        });
        b.addEventListener('keydown', e => {
            if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return; const s = e.target.closest('.rk-segb'); if (!s) return;
            const i = K.PERIODS.indexOf(per), n = K.PERIODS[(i + (e.key === 'ArrowRight' ? 1 : K.PERIODS.length - 1)) % K.PERIODS.length];
            e.preventDefault(); const nb = b.querySelector('.rk-segb[data-k="' + n + '"]'); if (nb) nb.click();
        });
    }
    let ladEl = null, ladBack = null;
    function stepName(st) { const n = st.n; return Array.isArray(n) ? (n[lang()] || n[0]) : ''; }
    function ladderHTML() {
        const d = K.ladder(people()), self = people().find(p => p && p.me) || { me: true, n: '' }, c = companion(self, d.my);
        const next = d.next == null ? '<p class="rk-lad-next">' + esc(tr('ladMax')) + '</p>' :
            '<p class="rk-lad-next">' + esc(tr('ladNext', { x: K.fmt(d.toNext, lang()), n: d.my + 1 })) + '</p>';
        const lo = d.my > 1 ? d.steps[d.my - 1].xp : 0, prog = d.next == null ? 1 : Math.max(0, Math.min(1, (d.xp - lo) / Math.max(1, d.next - lo)));
        let h = '<div class="rk-lad-h">' + art(c, 'rklad', true, d.my) +
            '<div class="rk-lad-hw"><b class="rk-lad-cn">' + esc(c ? c.name : (typeof window !== 'undefined' && window.LowiDefaultName ? window.LowiDefaultName() : 'Misty')) + '</b><span class="rk-lad-lv">' + esc(tr('ladLv', { n: d.my })) + '</span>' + next +
            '<span class="rk-lad-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.round(prog * 100) + '"><i style="width:' + (prog * 100).toFixed(1) + '%"></i></span></div>' +
            '<button type="button" class="rk-lad-x" data-lad="close" aria-label="' + esc(tr('close')) + '">\u00d7</button></div>';
        h += '<ol class="rk-lad-l">' + d.steps.map(st => {
            const pct = st.some && st.pct < 1 ? tr('ladFew') : tr('ladPct', { p: st.pct });
            const cls = 'rk-lad-i' + (st.reached ? ' on' : ' off') + (st.now ? ' now' : '') + (st.evo ? ' evo' : '');
            return '<li class="' + cls + '"' + (st.now ? ' aria-current="step"' : '') + '><span class="rk-lad-b" aria-hidden="true"><b class="num">' + st.lv + '</b>' + (st.reached ? '' : '<i class="rk-lock"></i>') + '</span>' +
                '<span class="rk-lad-w"><b>' + esc(tr('ladLv', { n: st.lv })) + (stepName(st) ? '<span class="rk-sep"> \u00b7 </span>' + esc(stepName(st)) : '') + (st.evo ? ' <em class="rk-lad-evo">' + esc(tr('ladEvo')) + '</em>' : '') + '</b>' +
                '<small>' + esc(pct) + (st.now ? '<span class="rk-sep"> \u00b7 </span>' + esc(tr('ladYou')) : st.reached ? '' : '<span class="rk-sep"> \u00b7 </span>' + esc(tr('ladLock'))) + '</small></span></li>';
        }).join('') + '</ol>';
        h += '<p class="rk-lad-foot">' + esc(tr('ladFoot', { n: d.total })) + '</p>';
        return h;
    }
    function closeLadder() {
        if (!ladEl) return;
        const el = ladEl, back = ladBack; ladEl = null; ladBack = null;
        el.classList.remove('in'); D.removeEventListener('keydown', ladKey, true);
        setTimeout(() => { try { el.remove(); } catch (e) { } }, 220);
        try { if (back && back.focus) back.focus({ preventScroll: true }); } catch (e) { }
    }
    function ladKey(e) { if (e.key === 'Escape') { e.preventDefault(); closeLadder(); } }
    function openLadder(from) {
        if (ladEl) closeLadder();
        const el = D.createElement('div');
        el.className = 'rk-lad-wrap'; el.setAttribute('data-noi18n', '');
        el.innerHTML = '<div class="rk-lad" role="dialog" aria-modal="true" aria-label="' + esc(tr('ladT')) + '">' + ladderHTML() + '</div>';
        el.addEventListener('click', e => { if (e.target === el || e.target.closest('[data-lad="close"]')) closeLadder(); });
        D.body.appendChild(el); ladEl = el; ladBack = from || null;
        D.addEventListener('keydown', ladKey, true);
        requestAnimationFrame(() => { el.classList.add('in'); const now = el.querySelector('.rk-lad-i.now'); try { if (now) now.scrollIntoView({ block: 'center' }); } catch (e) { } const x = el.querySelector('.rk-lad-x'); if (x) x.focus({ preventScroll: true }); });
    }
    /* ---------- 23 Oct 2026 (Eman: "it has to be clear WHY ... a top 3 stats comparison, so the All time #1 can also look at
       Weekly and see exactly what he would have to do, and in what time frame, to beat the other person") ---------- */
    const LOC = ['en-US', 'de-DE', 'es-ES'];
    function dShort(d) { try { return d.toLocaleDateString(LOC[lang()], { day: 'numeric', month: 'short' }); } catch (e) { return d.getDate() + '.' + (d.getMonth() + 1) + '.'; } }
    function dDay(d) { try { return d.toLocaleDateString(LOC[lang()], { weekday: 'long', day: 'numeric', month: 'short' }); } catch (e) { return dShort(d); } }
    function listOf(a) { try { return new Intl.ListFormat(LOC[lang()], { style: 'long', type: 'conjunction' }).format(a); } catch (e) { return a.join(', '); } }
    const fmt = n => K.fmt(n, lang());
    function ledger() { try { const S = W.LowiR2 && W.LowiR2.S && W.LowiR2.S(); return S && Array.isArray(S.ledger) ? S.ledger : []; } catch (e) { return []; } }
    const mixMemo = {};
    function myMix(k) {
        const L = ledger(), last = L.length ? ((L[L.length - 1] || {}).ts || 0) : 0, key = L.length + '|' + last + '|' + new Date().toDateString();
        if (mixMemo[k] && mixMemo[k].key === key) return mixMemo[k].v;
        let v = null; try { v = K.mix(L, k, Date.now(), W.LowiSun); } catch (e) { v = null; }
        mixMemo[k] = { key, v }; return v;
    }
    function shared() { try { const pr = LC() && LC().prefs && LC().prefs(); return !(pr && pr.share === false); } catch (e) { return true; } }
    /* the breakdown other phones share (optional care_mix column); until the column exists every read and write stops quietly */
    let mixes = {}, mixCol = (function () { try { return sessionStorage.getItem('lowispike.rk.mixcol') || ''; } catch (e) { return ''; } })(), mixSent = '', mixBusy = false;
    const noCol = er => /42703|PGRST204|care_mix/.test(String((er && ((er.code || '') + ' ' + (er.message || ''))) || ''));
    function colMissing() { mixCol = 'no'; try { sessionStorage.setItem('lowispike.rk.mixcol', 'no'); } catch (e) { } }
    async function fetchMixes(sb, uids) {
        if (mixCol === 'no' || !uids.length) return;
        try {
            const r = await sb.from('profiles').select('id,care_mix').in('id', uids.slice(0, 60));
            if (r.error) { if (noCol(r.error)) colMissing(); return; }
            const next = {}; (r.data || []).forEach(row => { if (row && typeof row.care_mix === 'string') next[row.id] = row.care_mix; }); mixes = next;
        } catch (e) { }
    }
    async function pushMix() {
        if (mixCol === 'no' || mixBusy || (D.hidden)) return;
        const X = W.LOWI_CLOUD_X; if (!X || !X.client) return;
        let st = null; try { st = X.state(); } catch (e) { return; } if (!st || !st.live || !st.uid) return;
        const w = myMix('w'), m = myMix('m'); if (!w || !m || !w.key) return;
        const v = shared() ? K.mixTag(w, m) : null, key = st.uid + '|' + v;
        if (key === mixSent) return;
        mixBusy = true;
        try { const sb = await X.client(); const r = await sb.from('profiles').update({ care_mix: v }).eq('id', st.uid); if (r.error) { if (noCol(r.error)) colMissing(); } else mixSent = key; } catch (e) { } finally { mixBusy = false; }
    }
    if (typeof setTimeout === 'function' && typeof setInterval === 'function') { setTimeout(pushMix, 9000); setInterval(pushMix, 90000); }

    /* ---------- the rules, behind the ⓘ (23 Oct, 15:00: off the board, one short line each) ---------- */
    let infEl = null, infBack = null;
    function infoHTML() {
        const row = (icon, a, b) => '<li><span class="rk-inf-i" aria-hidden="true">' + icon + '</span><span class="rk-inf-w"><b>' + sunHTML(esc(a)) + '</b>' + (b ? '<small>' + esc(b) + '</small>' : '') + '</span></li>';
        const N = ONE ? xpNums() : null;   /* 27 Dec 2026: the rules start with the box's own five rows (the same numbers by construction), then one line each */
        return '<div class="rk-lad-h rk-inf-h"><span class="rk-inf-hi" aria-hidden="true">' + ico('info', '', '', 'i') + '</span><h3 class="rk-cmp-t">' + esc(tr('info')) + '</h3>' +
            '<button type="button" class="rk-lad-x" data-inf="close" aria-label="' + esc(tr('close')) + '">\u00d7</button></div><ul class="rk-inf">' +
            (ONE ? '<li class="rk-inf-gx"><b class="rk-inf-gt">' + esc(tr('getA')) + '</b>' + gxHTML() + '</li>' +
                row(ico('camera', '', '', '\u25a3'), tr('iPic', { x: fmt(N.pic), h: fmt(N.pic / 2) }), tr('iPicOne', { x: fmt(N.one) }) + '. ' + tr('iPicNo')) + row(ico('wave', '', '', '\u223f'), tr('iGame'), '') + row(ico('star', '', 'rk-star', '\u2605'), tr('iNoCap'), '') + row(ico('move', '', '', '\u2191'), tr('iBody'), '') + row(ico('medal', '', '', '\u2605'), tr('iBest'), '') +
                row(ico('plate', '', '', '\u25cf'), tr('iFood', { x: N.food, n: N.foodDay, q: N.foodFirst }), '') + row(ico('scan', '', '', '\u25a3'), tr('iShop', { a: N.shopLo, b: N.shopHi, d: N.shopDay, p: N.firstAdd }), '') +
                row(ico('move', '', '', '\u2191'), tr('iWork', { b: N.workBase, p: N.workPer, m: N.workTo, n: N.workFrom, d: N.workDay }), tr('iCam')) +
                row(ico('trophy', '', '', '\u2605'), tr('iOne2'), '') + row(ico('calendar', '', '', '\u25a6'), tr('iOne1'), '') + row(ico('sparkle', '', '', '\u2726'), tr('iOne3'), '') :
            GET.map(g => row(ico(g[1], '', '', g[2]), tr('k_' + g[0]) + ': +' + sunPts(g[0]) + ' \u2600', tr('capD', { n: sunCap(g[0]) }))).join('') +
            row(pIco('w'), tr('iFull'), '') + row(ico('calendar', '', '', '\u25a6'), tr('iNew'), '') + row(ico('star', '', 'rk-star', '\u2605'), tr('iXp'), '')) +
            row('<span class="rk-mv up">\u25b2</span><span class="rk-mv dn">\u25bc</span>', tr('iMove'), '') +
            row(ico('medal', '', '', '\u2605'), tr(ONE ? 'iTieA' : 'iTie'), '') +
            row('<span class="rk-orb rk-hid"><i></i></span>', tr('iHid'), '') +
            row(ico('hand', '', '', '\u261d'), tr('iTap'), '') + '</ul>';
    }
    function closeInfo() {
        if (!infEl) return;
        const el = infEl, back = infBack; infEl = null; infBack = null;
        el.classList.remove('in'); D.removeEventListener('keydown', infKey, true);
        setTimeout(() => { try { el.remove(); } catch (e) { } }, 220);
        try { if (back && back.focus && back.isConnected) back.focus({ preventScroll: true }); } catch (e) { }
    }
    function infKey(e) { if (e.key === 'Escape') { e.preventDefault(); closeInfo(); } }
    function openInfo(from) {
        if (infEl) closeInfo();
        const el = D.createElement('div');
        el.className = 'rk-lad-wrap rk-inf-wrap'; el.setAttribute('data-noi18n', '');
        el.innerHTML = '<div class="rk-lad rk-infs" role="dialog" aria-modal="true" aria-label="' + esc(tr('info')) + '">' + infoHTML() + '</div>';
        el.addEventListener('click', e => { if (e.target === el || e.target.closest('[data-inf="close"]')) closeInfo(); });
        D.body.appendChild(el); infEl = el; infBack = from || null;
        D.addEventListener('keydown', infKey, true);
        requestAnimationFrame(() => { el.classList.add('in'); const x = el.querySelector('.rk-lad-x'); if (x) x.focus({ preventScroll: true }); });
    }

    /* ---------- 27 Dec 2026 Your XP: every XP you got, newest first, by day (Today / Yesterday / the date): the time, plain words,
       the amount. Opens from the line under your place; X, Back and Escape close exactly this sheet. Your own XP only. ---------- */
    let xpEl = null, xpBack = null;
    function xpHTML() {
        const L = ledger(), now = Date.now(), groups = K.xpList(L, now, K.XP_LIST_MAX), sum = K.xpToday(L, now);
        let h = '<div class="rk-lad-h rk-xps-h"><span class="rk-inf-hi" aria-hidden="true">' + ico('star', '', 'rk-star', '\u2605') + '</span>' +
            '<div class="rk-xps-hw"><h3 class="rk-cmp-t">' + esc(tr('xpT')) + '</h3><p class="rk-xps-sum">' + (sum ? '<span>' + esc(tr('todayX')) + '</span> <b class="num">' + sgn(sum) + '</b>' + uIco('all') : '<span>' + esc(tr('lastNone')) + '</span>') + '</p></div>' +
            '<button type="button" class="rk-lad-x" data-xp="close" aria-label="' + esc(tr('close')) + '">\u00d7</button></div><div class="rk-xps-b">';
        if (!groups.length) h += '<p class="rk-xps-none">' + esc(tr('xpNone')) + '</p><div class="rk-xps-gx">' + gxHTML() + '</div>';
        h += groups.map(g => '<section class="rk-xps-g"><h4><span>' + esc(g.when === 'today' ? tr('todayX') : g.when === 'yesterday' ? tr('yest') : dDay(new Date(g.ts))) + '</span><b class="num">' + sgn(g.sum) + ' XP</b></h4><ul>' +
            g.rows.map(e => '<li' + (+e.pen > 0 ? ' class="rk-xps-pen"' : '') + '><time class="num">' + esc(tm(e.ts)) + '</time><span>' + (+e.pen > 0 && !e.back && e.src !== 'snack' ? '<button type="button" class="rk-xps-go" data-lpp="open" data-lpp-id="' + esc(String(e.eventId || '').replace(/^penalty:|:\d+$/g, '')) + '">' + esc(xpWords(e)) + ' ' + ico('chevron', '', 'rk-chev', '\u203a') + '</button>' : esc(xpWords(e))) + '</span><b class="num">' + (+e.pen > 0 ? (e.back ? '0' : sgn(-e.pen)) : sgn(e.amt)) + '</b></li>').join('') + '</ul></section>').join('');
        if (groups.shown < groups.total) h += '<p class="rk-lad-foot">' + esc(tr('xpFoot', { n: groups.shown })) + '</p>';
        return h + '</div>';
    }
    function closeXp() {
        if (!xpEl) return;
        const el = xpEl, back = xpBack; xpEl = null; xpBack = null;
        el.classList.remove('in'); D.removeEventListener('keydown', xpKey, true);
        setTimeout(() => { try { el.remove(); } catch (e) { } }, 220);
        try { if (back && back.focus && back.isConnected) back.focus({ preventScroll: true }); else if (box && box.isConnected) { const b = box.querySelector('.rk-last'); if (b) b.focus({ preventScroll: true }); } } catch (e) { }
    }
    function xpKey(e) { if (e.key === 'Escape') { e.preventDefault(); closeXp(); } }
    function openXp(from) {
        if (ladEl) closeLadder();
        if (infEl) closeInfo();
        if (cmpEl) closeCmp();
        if (xpEl) closeXp();
        const el = D.createElement('div');
        el.className = 'rk-lad-wrap rk-xps-wrap'; el.setAttribute('data-noi18n', '');
        el.innerHTML = '<div class="rk-lad rk-xps" role="dialog" aria-modal="true" aria-label="' + esc(tr('xpT')) + '">' + xpHTML() + '</div>';
        el.addEventListener('click', e => { if (e.target === el || e.target.closest('[data-xp="close"]')) closeXp(); });
        D.body.appendChild(el); xpEl = el; xpBack = from || null;
        D.addEventListener('keydown', xpKey, true);
        requestAnimationFrame(() => { el.classList.add('in'); const x = el.querySelector('.rk-lad-x'); if (x) x.focus({ preventScroll: true }); });
    }
    /* XP arrived (index.html award() fires lowi:reward) or was taken back (lowi:state with unaward): the line under your place and
       an open Your XP show it at once */
    function onXp(e) {
        if (!ONE || (e && e.type === 'lowi:state' && !(e.detail && e.detail.unaward))) return;
        try { if (box && box.isConnected) render(box); } catch (x) { }
        try { if (xpEl) { const d = xpEl.querySelector('.rk-xps'), sc = d && d.querySelector('.rk-xps-b'), top = sc ? sc.scrollTop : 0; if (d) { d.innerHTML = xpHTML(); const s2 = d.querySelector('.rk-xps-b'); if (s2) s2.scrollTop = top; } } } catch (x) { }
    }
    try { W.addEventListener('lowi:reward', onXp); W.addEventListener('lowi:state', onXp); } catch (e) { }

    /* ---------- You vs them: only when a companion is tapped (23 Oct, 15:00: a versus screen, mirrored bars, one line) ---------- */
    let cmpEl = null, cmpBack = null, cmpWho = null, cmpK = 'w';
    const nameOf = p => p && p.me ? tr('you') : String((p && p.n) || tr('hidden'));
    function actsText(acts) { const a = []; ['move', 'meal', 'scan', 'water', 'fast', 'macro'].forEach(s => { const n = acts && acts[s]; if (n) a.push(n === 1 ? tr('a_' + s) : tr('n_' + s, { n })); }); return listOf(a); }
    /* the sun in a line of text: the app's emoji pass (spirit.js symbols) swaps a bare \u2600 for an unlabelled icon, so put the
       app's own sun in, golden and labelled "sunbeams". Without the icon set (offline tests) it stays the plain \u2600. */
    function sunHTML(h) {
        const I = W.LowiIcons; if (!I || typeof I.svg !== 'function') return h;
        let s = ''; try { s = I.svg('sun', { label: tr('sun'), cls: 'rk-sun' }); } catch (e) { return h; }
        return s ? String(h).split('\u2600').join(s) : h;
    }
    function dWk(d) { try { return d.toLocaleDateString(LOC[lang()], { weekday: 'short' }).replace(/\.$/, ''); } catch (e) { return dShort(d); } }
    const endTxt = (k, d) => k === 'w' ? dWk(d) : dShort(d);
    /* "what it takes", one short line: "+4 \u2600 by Sun \u00b7 a Move today does it", "+358 XP \u00b7 \u2248 4 days" (K.gap does the math) */
    function goalText(me, them, k) {
        const now = Date.now(), mx = k === 'all' ? null : myMix(k);
        if (!them) { if (me) return tr('gAlone'); const sp = K.span(k, now); return k === 'all' ? tr('gInA') : tr('gIn', { d: endTxt(k, sp.end) }); }
        const g = K.gap(me, them, k, now, { mix: mx, pace: K.pace(ledger(), now), PTS: W.LowiSun && W.LowiSun.PTS }), nm = nameOf(them.p);
        if (!g || g.self) return '';
        const days = n => n <= 1 ? tr('gDay1') : tr('gDays', { n });
        if (g.ahead && g.tie) return tr('gTie', { why: tr('tb_' + g.why) });
        if (g.ahead) return k === 'all' ? tr('gLeadA', { x: fmt(g.lead) }) : tr('gLead', { x: fmt(g.lead) }) + ' \u00b7 ' + (g.theyCan ? tr('gCatch', { n: nm, y: fmt(g.theyNeed), d: endTxt(k, g.end) }) : tr('gSafe', { d: endTxt(k, g.end) }));
        if (g.unit === 'xp') return tr('gPassA', { x: fmt(g.need) }) + (g.days ? ' \u00b7 ' + days(g.days) : '');
        if (!g.possible) return tr('gNo', { d: endTxt(k, g.end) });
        let s = tr('gPass', { x: fmt(g.need), d: endTxt(k, g.end) });
        if (!g.rest && g.today && g.today.pts) s += ' \u00b7 ' + tr('gToday', { acts: actsText(g.today.acts) });
        else if (g.rest) s += ' \u00b7 ' + days((g.restDays || 0) + (g.today && g.today.pts ? 1 : 0));
        return s;
    }
    function segHTML() {
        if (ONE) return '';
        return '<div class="rk-seg rk-cmp-seg" role="tablist" aria-label="' + esc(tr('periods')) + '" style="--rk-i:' + K.PERIODS.indexOf(cmpK) + '">' +
            K.PERIODS.map(k => '<button type="button" role="tab" class="rk-segb" data-cmp="per" data-k="' + k + '" aria-selected="' + (k === cmpK) + '" tabindex="' + (k === cmpK ? 0 : -1) + '">' + esc(tr(k)) + '</button>').join('') + '</div>';
    }
    /* one mirrored row: your bar grows left, theirs right, the longer one glows */
    function mirRow(r) {
        const max = r.max || Math.max(1, r.a || 0, r.b == null ? 0 : r.b), w = v => Math.round((v || 0) / max * 100);
        const side = (v, cls, win) => '<span class="rk-mir-v ' + cls + (win ? ' win' : '') + '">' + (v == null ? '<b class="num off">\u2013</b>' : '<b class="num">' + fmt(v) + '</b><span class="rk-mb"><i style="--w:' + w(v) + '%"></i></span>') + '</span>';
        return '<li class="rk-mir-r' + (r.cur ? ' cur' : '') + '" aria-label="' + esc(r.l + ': ' + tr('you') + ' ' + fmt(r.a || 0) + ', ' + r.nm + ' ' + (r.b == null ? '\u2013' : fmt(r.b))) + '">' +
            side(r.a || 0, 'me', r.b != null && (r.a || 0) > r.b) + '<span class="rk-mir-l" aria-hidden="true">' + r.i + '<small>' + esc(r.l) + '</small></span>' + side(r.b, 'them', r.b != null && r.b > (r.a || 0)) + '</li>';
    }
    const SRC_I = { meal: ['plate', '\u25cf'], scan: ['scan', '\u25a3'], move: ['move', '\u27a4'], fast: ['hourglass', '\u231b'], macro: ['target', '\u25ce'], water: ['drop', '\u25cf'], other: ['sparkle', '\u2726'] };
    function srcHTML(k, them, tp, cT, nm) {
        if (k === 'all') return '';
        const mm = myMix(k), ts = them && cT && tp && tp.uid ? K.mixOf(mixes[tp.uid], k, Date.now(), them.pts) : null;
        const mine = mm ? mm.src : {}, rowsS = K.SRC.filter(s => (mine[s] || 0) || (ts && ts[s]));
        if (!rowsS.length) return '';
        const max = Math.max(1, ...rowsS.map(s => Math.max(mine[s] || 0, ts ? ts[s] || 0 : 0)));
        let h = '<ul class="rk-mir rk-src">' + rowsS.map(s => {
            const ic = SRC_I[s] || SRC_I.other;
            return mirRow({ i: ico(ic[0], '', 'rk-src-i', ic[1]), l: tr('s_' + s), a: mine[s] || 0, b: ts ? ts[s] || 0 : null, nm, max });
        }).join('') + '</ul>';
        if (!ts && them && !tp.me) h += '<p class="rk-tot">' + ico('lock', '', 'rk-lock-i', '') + '<span>' + esc(tr('totals', { n: nm })) + '</span></p>';
        return h;
    }
    function pairHTML(who) {
        const k = ONE ? 'all' : cmpK, now = Date.now(), mc = myCare(), ppl = people(), list = K.rows(ppl, k, now, mc), me = K.mine(list);
        const them = list.find(x => K.same(x.p, who)) || null, tp = them ? them.p : (ppl.find(p => K.same(p, who)) || Object.assign({ n: '' }, who));
        const self = ppl.find(p => p && p.me) || { me: true, n: '' }, lvM = me ? me.lv : K.level(self), lvT = them ? them.lv : K.level(tp), cM = companion(self, lvM), cT = companion(tp, lvT);
        const nm = nameOf(tp), aM = K.across(ppl, now, mc, self), aT = K.across(ppl, now, mc, tp), sp = K.span(k, now);
        const side = (c, key, owner, lv, cls) => '<div class="rk-vs-s ' + cls + '">' + art(c, key, true, lv) + '<b class="rk-cn">' + esc(c ? c.name : tr('hidden')) + '</b>' +
            '<small class="rk-own"><span class="rk-lv num">' + esc(tr('lv', { n: lv })) + '</span><span class="rk-ownr">' + esc(owner) + '</span></small></div>';
        let h = '<div class="rk-vs-h">' + side(cM, 'rkcm', myName(self) || tr('you'), lvM, 'me') + '<b class="rk-vs-b" aria-hidden="true">' + esc(tr('vs')) + '</b>' + side(cT, 'rkct', nm, lvT, 'them') +
            '<button type="button" class="rk-lad-x" data-cmp="close" aria-label="' + esc(tr('close')) + '">\u00d7</button></div>';
        const a = aM[k] || { pts: 0 }, b = aT[k] || { pts: 0 }, sum = a.pts + b.pts, share = sum ? a.pts / sum : .5;
        const duelV = (x, cls, win) => '<span class="rk-duel-v ' + cls + (win ? ' win' : '') + '"><small class="rk-rk num">' + (x.rank ? '#' + x.rank : '\u2013') + '</small><span class="rk-duel-n"><b class="num" data-v="' + x.pts + '">' + fmt(x.pts) + '</b>' + uIco(k) + '</span></span>';
        h += '<div class="rk-cmp-b">' + segHTML() +
            '<div class="rk-duel" style="--a:' + share.toFixed(3) + '" aria-label="' + esc(tr(k) + ': ' + tr('you') + ' ' + fmt(a.pts) + (a.rank ? ' #' + a.rank : '') + ', ' + nm + ' ' + fmt(b.pts) + (b.rank ? ' #' + b.rank : '') + ' ' + (k === 'all' ? tr('xp') : tr('sun'))) + '">' +
            duelV(a, 'me', a.pts > b.pts) + '<span class="rk-duel-bar" aria-hidden="true"><i class="me"></i><i class="them"></i></span>' + duelV(b, 'them', b.pts > a.pts) + '</div>';
        const goal = goalText(me, them, k);
        if (goal) h += '<p class="rk-goal">' + ico('target', tr('goal'), 'rk-goal-i', '\u25ce') + '<span>' + sunHTML(esc(goal)) + '</span></p>';
        /* 27 Dec 2026 (the one board counts XP only): no Week or Month row and no sunbeam row here; XP stands above, the level below */
        const rows = ONE ? [] : K.PERIODS.map(kk => ({ i: pIco(kk), l: tr(kk), a: (aM[kk] || {}).pts || 0, b: (aT[kk] || {}).pts || 0, cur: kk === k, nm }));
        rows.push({ i: ico('medal', '', 'rk-medal-i', '\u2605'), l: tr('lvRow'), a: lvM, b: lvT, nm });
        if (sp && !ONE) rows.push({ i: ico('sun', '', 'rk-sun full', '\u2600'), l: tr('fullDays'), a: a.full || 0, b: b.full || 0, nm });
        h += '<ul class="rk-mir">' + rows.map(mirRow).join('') + '</ul>' + srcHTML(k, them, tp, cT, nm);
        if (tp && (tp.uid || tp.n)) h += '<button type="button" class="rk-pf" data-cmp="profile" data-uid="' + esc(tp.uid || '') + '" data-who="' + esc(tp.n || '') + '" aria-label="' + esc(tr('profileL', { n: nm })) + '">' + ico('user', '', 'rk-pf-i', '') + '<span>' + esc(tr('profile')) + '</span><b aria-hidden="true">\u203a</b></button>';
        return h + '</div>';
    }
    function drawCmp(focusSel) {
        if (!cmpEl || !cmpWho) return; const d = cmpEl.querySelector('.rk-cmp'); if (!d) return;
        const old = {}; d.querySelectorAll('.rk-duel-v [data-v]').forEach((e, i) => { old[i] = +e.dataset.v; });
        d.setAttribute('aria-label', tr('vsT', { n: cmpWho.n || tr('hidden') }));
        d.innerHTML = pairHTML(cmpWho);
        if (!calm()) d.querySelectorAll('.rk-duel-v [data-v]').forEach((e, i) => countUp(e, old[i] != null ? old[i] : 0, +e.dataset.v));
        if (focusSel) { const f = d.querySelector(focusSel); if (f) f.focus({ preventScroll: true }); }
    }
    function closeCmp() {
        if (!cmpEl) return;
        const el = cmpEl, back = cmpBack; cmpEl = null; cmpBack = null;
        el.classList.remove('in'); D.removeEventListener('keydown', cmpKey, true);
        setTimeout(() => { try { el.remove(); } catch (e) { } }, 220);
        try { if (back && back.focus && back.isConnected) back.focus({ preventScroll: true }); } catch (e) { }
    }
    function cmpKey(e) { if (e.key === 'Escape') { e.preventDefault(); closeCmp(); } }
    function openCmp(who, from) {
        if (!who || !(who.uid || who.n)) return;
        if (xpEl) closeXp();
        if (ladEl) closeLadder();
        if (infEl) closeInfo();
        if (cmpEl) closeCmp();
        cmpWho = { uid: who.uid || '', n: who.n || '' }; cmpK = ONE ? 'all' : per;
        const el = D.createElement('div');
        el.className = 'rk-lad-wrap rk-cmp-wrap'; el.setAttribute('data-noi18n', '');
        el.innerHTML = '<div class="rk-lad rk-cmp fresh" role="dialog" aria-modal="true"></div>';
        el.addEventListener('click', e => {
            /* BH-035: a card that is closing stays on screen for 220 ms; a double tap on "Profile" pressed it twice and stacked two
               profiles of the same person (live Chromium 390, taps 60-120 ms apart). Only the open card acts. */
            if (el !== cmpEl) return;
            if (e.target === el) { closeCmp(); return; }
            const t = e.target.closest('[data-cmp]'); if (!t) return;
            const a = t.dataset.cmp;
            if (a === 'close') closeCmp();
            else if (a === 'per') { const c = el.querySelector('.rk-cmp'); if (c) c.classList.remove('fresh'); if (ONE) return; cmpK = K.period(t.dataset.k); drawCmp('.rk-segb[aria-selected="true"]'); }
            else if (a === 'profile') { const q = { uid: t.dataset.uid || '', name: t.dataset.who || '' }; closeCmp(); try { const r = R3(); if (r && r.open) r.open(q); } catch (er) { console.error(er); } }
        });
        el.addEventListener('keydown', e => {
            if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return; const s = e.target.closest('.rk-segb'); if (!s) return;
            const i = K.PERIODS.indexOf(cmpK), n = K.PERIODS[(i + (e.key === 'ArrowRight' ? 1 : K.PERIODS.length - 1)) % K.PERIODS.length];
            e.preventDefault(); const nb = el.querySelector('.rk-segb[data-k="' + n + '"]'); if (nb) nb.click();
        });
        D.body.appendChild(el); cmpEl = el; cmpBack = from || null;
        drawCmp();
        D.addEventListener('keydown', cmpKey, true);
        requestAnimationFrame(() => { el.classList.add('in'); const x = el.querySelector('.rk-lad-x'); if (x) x.focus({ preventScroll: true }); });
    }

    /* ---------- game motion: the board sorts itself, numbers count up (23 Oct, 15:00) ---------- */
    function calm() { try { return !!(W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } }
    const raf = f => (typeof requestAnimationFrame === 'function' ? requestAnimationFrame(f) : setTimeout(() => f(Date.now()), 16));
    const nowMs = () => (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now());
    function countUp(el, from, to) {
        if (!el || from === to || !isFinite(from) || !isFinite(to)) return;
        const t0 = nowMs(), dur = 700, L = lang();
        el.textContent = K.fmt(from, L);
        const step = () => { if (!el.isConnected) return; const k = Math.min(1, (nowMs() - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = K.fmt(Math.round(from + (to - from) * e), L); if (k < 1) raf(step); };
        raf(step);
    }
    function snap(b) {
        const m = {};
        b.querySelectorAll('[data-key]').forEach(e => { const r = e.getBoundingClientRect(); if (!r.width) return; const v = e.querySelector('[data-v]'); m[e.dataset.key] = { x: r.left, y: r.top, v: v ? +v.dataset.v : null }; });
        return m;
    }
    /* first: the boxes before the change (null for the first look: the CSS intro runs and the numbers count up from 0) */
    function play(b, first) {
        if (calm()) return;
        b.querySelectorAll('[data-key]').forEach(el => {
            const f = first && first[el.dataset.key], v = el.querySelector('[data-v]');
            if (v) { const to = +v.dataset.v; countUp(v, f && f.v != null ? f.v : (first && !f ? to : 0), to); }
            if (!first) return;
            if (!f) { el.classList.add('rk-in'); return; }
            const r = el.getBoundingClientRect(), dx = f.x - r.left, dy = f.y - r.top;
            if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
            el.style.transition = 'none'; el.style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px)';
            void el.offsetWidth;
            raf(() => {
                el.style.transition = 'transform .6s cubic-bezier(.2,.9,.25,1.06)'; el.style.transform = '';
                setTimeout(() => { el.style.transition = ''; }, 650);
            });
        });
    }
    /* fresh: the tab was just shown (community-rooms-ui.js).
       24 Oct 2026 (Eman: "this page right here doesn't need any animation ... it slows it down when it's opening ... I would rather
       focus on speed of opening"; then: "when I go from week to month to Gesamt ... that's fine actually. I just don't want, when I
       enter that room, some weird animation going on"): opening the Ranking draws the finished board at once: no podium rise, no
       slide-in, no numbers counting up from 0, no layout read before it is drawn. Only a Week / Month / All time switch on a board
       already on screen keeps its motion (rows sort into their new places, the numbers count to the new values). A repaint for any
       other reason (looks or bots arriving, a language change) swaps the board in place without motion. */
    function render(b, fresh) {
        if (!b) return; box = b; wire(b);
        if (fresh) { per = ONE ? 'all' : asked && Date.now() - asked.t < 3000 ? asked.k : 'w'; asked = null; }
        const r = html(), key = per + '|' + lang() + '|' + r.h.length + '|' + r.h;
        if (b.__rkH !== key) {
            const sw = !fresh && !!b.__rkH && b.__rkPer != null && b.__rkPer !== per && !!b.querySelector('.rk');
            const first = sw && b.isConnected && b.getClientRects && b.getClientRects().length ? snap(b) : null;
            b.__rkH = key; b.__rkPer = per; b.innerHTML = '<div class="rk" data-noi18n>' + r.h + '</div>';
            if (first) play(b, first);
        }
        fetchLooks(r.uids);
    }
    /* 23 Oct (E-man: "we have a care board and some XP board ... nuke them"): Ranking is the one board. Every old way in (Profile's
       board row, "See leaderboard", the Settings row, the old Move card) lands here: Community, Ranking tab. */
    function open() {
        try { const R2 = W.LowiR2; if (R2 && R2.top && R2.top() && R2.closeAll) R2.closeAll(); } catch (e) { }
        try { const sw = D.getElementById('sheetwrap'); if (sw && sw.classList.contains('open') && typeof W.closeSheet === 'function') W.closeSheet(); } catch (e) { }
        /* BH-034: Ranking was asked for, so the first-tab rule and the warp into the galaxy leave it (community-tab-order.js want()),
           and Ranking is set in this same task, before the browser draws. A 60 ms timer (late by up to 2.5 s on a busy phone) let
           the galaxy show first, and a tap meant for Ranking picked the person under the finger as the one you talk to. */
        try { const T = W.LowiCommunityTabs; if (T && T.want) T.want(); } catch (e) { }
        try { if (typeof W.goTab === 'function') W.goTab('foryou'); } catch (e) { console.error(e); }
        let n = 0;
        const go = () => {
            const U = W.LowiRoomsUI;
            try { if (U && U.showView && D.getElementById('cmPaneChat')) { U.showView('rank'); if (U.view && U.view() === 'rank') return; } } catch (e) { console.error(e); }
            if (++n < 25) setTimeout(go, 120);
        };
        go();
    }
    /* the server bot list arrived or changed (bot-accounts.js): repaint an open board so bots drop out at once */
    try { W.addEventListener('lowi-bots', () => { if (box && box.isConnected) render(box); }); } catch (e) { }
    /* leaving Community resets the board to the week (the Ranking pane is kept between visits, so its tab may not count as freshly
       opened next time); drawn again at once, hidden, so the next visit shows the week without the switch motion */
    function left() { asked = null; if (ONE || per === 'w') return; per = 'w'; if (box && box.isConnected) render(box, true); }
    (function watchCommunity(n) {
        try {
            const p = D.getElementById && D.getElementById('tab-foryou');
            if (!p || typeof W.MutationObserver !== 'function') { if (p == null && n < 40 && W.setTimeout) setTimeout(() => watchCommunity(n + 1), 500); return; }
            let was = p.classList.contains('active');
            new W.MutationObserver(() => { const on = p.classList.contains('active'); if (was && !on) left(); was = on; }).observe(p, { attributes: true, attributeFilter: ['class'] });
        } catch (e) { }
    })(0);
    W.LowiRanking = { render, open, period: () => per, setPeriod: k => { per = ONE ? 'all' : K.period(k); asked = { k: per, t: Date.now() }; if (box && box.isConnected) render(box); }, _left: left, _html: () => html().h, openLadder, closeLadder, _ladder: () => ladderHTML(),
        openInfo, closeInfo, _info: () => infoHTML(),
        openXp, closeXp, _xp: () => xpHTML(), _last: () => lastHTML(), _box: () => boxHTML(), _nums: () => xpNums(), _words: e => xpWords(e), RIDE_XP,
        openCompare: openCmp, closeCompare: closeCmp, _compare: (who, k) => { if (!who) return ''; const a = cmpWho, b = cmpK; cmpWho = who; cmpK = K.period(k || per); try { return pairHTML(who); } finally { cmpWho = a; cmpK = b; } }, _mixes: m => { if (m) mixes = m; return mixes; } };
})();
