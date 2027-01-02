/* LOWiSPIKE Workout room (24 Dec 2026), the page of the Move screen (renderScreen in index.html calls LowiGym.html / shelf / after).
   The owner: "We need to redesign widget completely ... It's difficult to use on an iPad and on a phone ... when doing the gym workouts,
   you don't see yourself. It doesn't really work accordingly. It's all very broken ... I'm telling you to redesign it so it works. An
   80-year-old person would know how to use it, and an 8-year-old ... when an 8-year-old turns it on, they can perfectly work out."
   This replaces the 29 Nov gym picture (a 2D gym with a mirror and machines, brass and walnut, red dots, a card under the machine):
   - ONE calm page in the rooms' glass: today (minutes of the goal, the week, the days in a row), ONE big "Start my day", then every
     workout once, as a tile with a picture and plain words (what you do, how long). No "machines", no "Mirror" nobody understands:
     the camera workout is called what it is ("With my camera").
   - A tile opens its own page inside the room (picture, one sentence, "How long?", one Start); Back is one step. The camera workouts
     open their own full screen at once (mirror-move.js).
   - Under the tiles, plain rows: one part of my day, steps today (three ranges, the owner's "step tracker alternative" of 23 Oct), my
     workouts, what I have at home, my body, my plan, a book while you move, safety. Each is one page in the room.
   - Start uses the Move screen's own actions (data-mv="quick" / data-mm / data-coach), so the timer, saving and XP are unchanged.
   Look: workout-room.css. Names kept for the code that calls in: LowiGym.html, shelf, after, openCard, openDrawer, closeCard, ART. */
(function (W, D) {
    'use strict';
    if (!W || !D || W.LowiGym) return;
    const li = () => { let l = 'en'; try { l = (W.LowiLang && W.LowiLang.get && W.LowiLang.get()) || localStorage.getItem('lowispike.lang') || D.documentElement.lang || 'en'; } catch (e) { } l = String(l).slice(0, 2); return l === 'de' ? 1 : l === 'es' ? 2 : 0; };
    const S = {
        title: ['Gym', 'Gym', 'Gym'], today: ['Today', 'Heute', 'Hoy'],
        ofMin: ['{a} of {b} minutes', '{a} von {b} Minuten', '{a} de {b} minutos'], goalDone: ['Goal reached', 'Ziel erreicht', 'Meta lograda'],
        row1: ['1 day in a row', '1 Tag am Stück', '1 día seguido'], rowN: ['{n} days in a row', '{n} Tage am Stück', '{n} días seguidos'],
        weekA: ['This week: you moved on {n} of 7 days', 'Diese Woche: an {n} von 7 Tagen bewegt', 'Esta semana: te moviste {n} de 7 días'],
        startDay: ['Start my day', 'Mein Tag starten', 'Empezar mi día'],
        startDayS: ['A voice tells you every move · {n} min', 'Eine Stimme sagt dir jede Übung · {n} Min', 'Una voz te dice cada ejercicio · {n} min'],
        startDayR: ['A voice tells you every move', 'Eine Stimme sagt dir jede Übung', 'Una voz te dice cada ejercicio'],
        startDayNew: ['6 short questions, then 4 quick checks', '6 kurze Fragen, dann 4 kurze Checks', '6 preguntas cortas y 4 pruebas rápidas'],
        pick: ['Or pick a workout', 'Oder such dir ein Training aus', 'O elige un entreno'], more: ['More', 'Mehr', 'Más'],
        ate: ['You just ate. Move 10 minutes now', 'Gerade gegessen. Jetzt 10 Minuten bewegen', 'Acabas de comer. Muévete 10 minutos'], ateS: ['On a chair · 10 min', 'Auf dem Stuhl · 10 Min', 'En una silla · 10 min'],
        howLong: ['How long?', 'Wie lange?', '¿Cuánto tiempo?'], min: ['min', 'Min', 'min'], start: ['Start', 'Starten', 'Empezar'], back: ['Back', 'Zurück', 'Atrás'],
        camTag: ['Camera', 'Kamera', 'Cámara'], isNew: ['New', 'Neu', 'Nuevo'],
        desk: ['On a chair', 'Auf dem Stuhl', 'En una silla'], deskT: ['Sitting · no equipment', 'Im Sitzen · ohne Geräte', 'Sentado · sin material'], deskS: ['Sit on a chair and move your feet and legs. Best right after eating.', 'Setz dich auf einen Stuhl und beweg Füße und Beine. Am besten direkt nach dem Essen.', 'Siéntate en una silla y mueve pies y piernas. Mejor justo después de comer.'],
        seat: ['Strong arms', 'Starke Arme', 'Brazos fuertes'], seatT: ['Sitting · weights if you have them', 'Im Sitzen · Gewichte, wenn du hast', 'Sentado · pesas si tienes'], seatS: ['Sit down and move your arms and legs. With weights or water bottles, or with nothing.', 'Setz dich und beweg Arme und Beine. Mit Gewichten oder Wasserflaschen, oder ohne alles.', 'Siéntate y mueve brazos y piernas. Con pesas o botellas de agua, o sin nada.'],
        walk: ['Walk', 'Gehen', 'Caminar'], walkT: ['Outside, at home or on a treadmill', 'Draußen, zu Hause oder auf dem Laufband', 'Fuera, en casa o en la cinta'], walkS: ['Walk easy, then a bit faster, then easy again. On the spot works too.', 'Geh locker, dann etwas schneller, dann wieder locker. Geht auch auf der Stelle.', 'Camina suave, luego un poco más rápido y otra vez suave. También en el sitio.'],
        bike: ['Bike', 'Fahrrad', 'Bicicleta'], bikeT: ['At home on an exercise bike', 'Zu Hause auf dem Heimtrainer', 'En casa, en la bici estática'], bikeS: ['Ride easy, then a bit faster, then easy again. Sit up, hands on the bar.', 'Fahr locker, dann etwas schneller, dann wieder locker. Sitz aufrecht, Hände an den Lenker.', 'Pedalea suave, luego un poco más rápido y otra vez suave. Espalda recta, manos en el manillar.'],
        lift: ['Walk and lift', 'Gehen und heben', 'Caminar y levantar'], liftT: ['Walking · light weights', 'Im Gehen · leichte Gewichte', 'Caminando · pesas ligeras'], liftS: ['Walk and lift your arms now and then. Light weights or water bottles.', 'Geh und heb ab und zu die Arme. Leichte Gewichte oder Wasserflaschen.', 'Camina y levanta los brazos de vez en cuando. Pesas ligeras o botellas de agua.'],
        bed: ['In bed', 'Im Bett', 'En la cama'], bedT: ['Lying down · gentle', 'Im Liegen · sanft', 'Tumbado · suave'], bedS: ['Stay lying down. Gentle moves for legs, hips and arms.', 'Bleib liegen. Sanfte Bewegungen für Beine, Hüfte und Arme.', 'Quédate tumbado. Movimientos suaves para piernas, cadera y brazos.'],
        mirror: ['With my camera', 'Mit meiner Kamera', 'Con mi cámara'], mirrorT: ['See yourself and copy the moves', 'Sieh dich selbst und mach nach', 'Mírate y copia los movimientos'],
        hinge: ['Deadlift', 'Kreuzheben', 'Peso muerto'], hingeT: ['The camera counts your lifts', 'Die Kamera zählt mit', 'La cámara cuenta contigo'],
        parts: ['One part of my day', 'Ein Teil von meinem Tag', 'Una parte de mi día'], partsS: ['Only the bed, the chair, the wall …', 'Nur Bett, Stuhl, Wand …', 'Solo la cama, la silla, la pared …'], partsQ: ['Which part do you want to do?', 'Welchen Teil möchtest du machen?', '¿Qué parte quieres hacer?'],
        steps: ['Steps today', 'Schritte heute', 'Pasos hoy'], stepsQ: ['How many steps did you walk today?', 'Wie viele Schritte bist du heute gegangen?', '¿Cuántos pasos diste hoy?'],
        stepsHow: ['Look at the step counter on your phone or watch, then tap one. You can change it later today.', 'Schau auf den Schrittzähler von Handy oder Uhr und tipp eins an. Du kannst es heute noch ändern.', 'Mira el contador de pasos del móvil o del reloj y toca uno. Puedes cambiarlo hoy más tarde.'],
        stepsNo: ['Not said yet', 'Noch nichts gesagt', 'Aún sin decir'], stepsSaved: ['Saved for today: {r}.', 'Für heute gespeichert: {r}.', 'Guardado para hoy: {r}.'],
        stepsFull: ['Your workout already filled today, so no extra XP for steps.', 'Dein Training hat heute schon alles gefüllt, darum gibt es für Schritte keine extra XP.', 'Tu entreno ya llenó el día, así que los pasos no dan XP extra.'],
        stepsNote: ['LOWiSPIKE does not count your steps. It takes your word.', 'LOWiSPIKE zählt deine Schritte nicht. Es glaubt dir.', 'LOWiSPIKE no cuenta tus pasos. Se fía de ti.'],
        casual: ['Under 5,000', 'Unter 5.000', 'Menos de 5.000'], steady: ['5,000 to 10,000', '5.000 bis 10.000', 'De 5.000 a 10.000'], epic: ['More than 10,000', 'Mehr als 10.000', 'Más de 10.000'],
        casualS: ['A calm day', 'Ein ruhiger Tag', 'Un día tranquilo'], steadyS: ['A good day', 'Ein guter Tag', 'Un buen día'], epicS: ['A big day', 'Ein großer Tag', 'Un gran día'],
        history: ['My workouts', 'Meine Trainings', 'Mis entrenos'], historyS: ['Nothing yet', 'Noch nichts', 'Aún nada'], historyQ: ['Your last workouts', 'Deine letzten Trainings', 'Tus últimos entrenos'], none: ['No workouts yet. Start one and it shows up here.', 'Noch kein Training. Starte eins, dann steht es hier.', 'Aún no hay entrenos. Empieza uno y aparecerá aquí.'], pickOne: ['Pick a workout', 'Training aussuchen', 'Elegir un entreno'],
        dToday: ['Today', 'Heute', 'Hoy'], dYest: ['Yesterday', 'Gestern', 'Ayer'], nMin: ['{n} min', '{n} Min', '{n} min'], under1: ['Under 1 min', 'Unter 1 Min', 'Menos de 1 min'], nOnes: ['{n} so far', 'bisher {n}', '{n} hasta ahora'],
        gear: ['What I have at home', 'Was ich zu Hause habe', 'Lo que tengo en casa'], gearQ: ['What do you have at home?', 'Was hast du zu Hause?', '¿Qué tienes en casa?'], gearS: ['Tap what you have. The workouts use it.', 'Tipp an, was du hast. Die Trainings nutzen es.', 'Toca lo que tienes. Los entrenos lo usan.'],
        g_none: ['Just my body', 'Nur mein Körper', 'Solo mi cuerpo'], g_db: ['Dumbbells or water bottles', 'Hanteln oder Wasserflaschen', 'Mancuernas o botellas de agua'], g_aw: ['Weights for ankles or wrists', 'Gewichte für Fuß oder Handgelenk', 'Pesas de tobillo o muñeca'], g_tread: ['Treadmill or walking pad', 'Laufband oder Walking Pad', 'Cinta o plataforma para caminar'], g_bike: ['Bike at home', 'Fahrrad zu Hause', 'Bicicleta en casa'],
        yes: ['Yes', 'Ja', 'Sí'], no: ['No', 'Nein', 'No'],
        body: ['My body', 'Mein Körper', 'Mi cuerpo'], bodyS: ['How strong and steady you are', 'Wie stark und sicher du bist', 'Lo fuerte y estable que estás'],
        plan: ['My plan', 'Mein Plan', 'Mi plan'], planS: ['Goal, level and the voice', 'Ziel, Stufe und die Stimme', 'Meta, nivel y la voz'],
        book: ['A book while you move', 'Ein Hörbuch beim Bewegen', 'Un libro mientras te mueves'], bookS: ['Someone reads to you during the workout', 'Jemand liest dir beim Training vor', 'Alguien te lee durante el entreno'],
        gotIt: ['Got it', 'Verstanden', 'Entendido'],
        safe1: ['Beginner moves, your pace. Stop if anything hurts, or if you feel dizzy, faint, short of breath or get chest pain.', 'Übungen für Einsteiger, in deinem Tempo. Hör auf, wenn etwas weh tut oder wenn dir schwindelig wird, du dich schwach fühlst, schlecht Luft bekommst oder Schmerzen in der Brust hast.', 'Ejercicios para principiantes, a tu ritmo. Para si algo duele, o si te mareas, te sientes débil, te falta el aire o te duele el pecho.'],
        safe2: ['Pregnant, recovering from surgery or an injury, or living with a heart, blood pressure or joint condition? Check with your doctor first.', 'Schwanger, nach einer Operation oder Verletzung, oder mit einer Herz-, Blutdruck- oder Gelenkerkrankung? Sprich vorher mit deiner Ärztin oder deinem Arzt.', '¿Embarazada, recuperándote de una operación o una lesión, o con un problema de corazón, tensión o articulaciones? Consulta antes con tu médico.'],
        safe3: ['On insulin or tablets that lower blood sugar? Moving after meals lowers blood sugar too. Ask your doctor how to stay safe from lows.', 'Nimmst du Insulin oder Tabletten, die den Blutzucker senken? Bewegung nach dem Essen senkt den Blutzucker auch. Frag deine Ärztin oder deinen Arzt, wie du Unterzucker vermeidest.', '¿Usas insulina o pastillas que bajan el azúcar en sangre? Moverte después de comer también la baja. Pregunta a tu médico cómo evitar las bajadas.'],
        safe4: ['Treadmill: clip the safety key, start slow, no incline with weights. Arm moves only at an easy walking speed with light weights (1–2 kg). Hold the rail whenever you feel unsteady.', 'Laufband: Sicherheitsclip anstecken, langsam starten, keine Steigung mit Gewichten. Armübungen nur bei lockerem Gehtempo und mit leichten Gewichten (1–2 kg). Halt dich am Griff fest, sobald du dich unsicher fühlst.', 'Cinta: engancha la llave de seguridad, empieza despacio, sin inclinación con pesas. Ejercicios de brazos solo a paso tranquilo y con pesas ligeras (1–2 kg). Agárrate a la barra siempre que te sientas inestable.'],
        safe5: ['Chair: sturdy, ideally without wheels. Feet flat on the floor.', 'Stuhl: stabil, am besten ohne Rollen. Füße flach auf dem Boden.', 'Silla: firme, mejor sin ruedas. Pies planos en el suelo.'],
        safety: ['Safety notes', 'Sicherheitshinweise', 'Notas de seguridad'], safetyS: ['Read once before you start', 'Einmal lesen, bevor du startest', 'Léelas una vez antes de empezar'],
        lvlUp: ['Ready for the next level?', 'Bereit für die nächste Stufe?', '¿Listo para el siguiente nivel?'], lvlUpS: ['You did your last workouts with ease.', 'Deine letzten Trainings gingen leicht.', 'Tus últimos entrenos fueron fáciles.'], notYet: ['Not yet', 'Noch nicht', 'Aún no'], lvlYes: ['Yes, one level up', 'Ja, eine Stufe höher', 'Sí, un nivel más']
    };
    const t = (k, v) => { let s = (S[k] ? S[k][li()] || S[k][0] : k); if (v) for (const q in v) s = s.split('{' + q + '}').join(v[q]); return s; };
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    const tr = s => { try { return W.LowiLang && W.LowiLang.t ? W.LowiLang.t(s) : s; } catch (e) { return s; } };

    /* ---------- pictures: one line figure doing the thing, 2 px lines in the text colour (no fills, no gradients, no emoji) ---------- */
    const SV = (inner, vb) => '<svg class="wk-svg" viewBox="' + (vb || '0 0 48 48') + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + inner + '</svg>';
    const ART = {
        desk: () => SV('<circle cx="21" cy="9" r="4"/><path d="M21 14v13h10v13M21 27h-8M12 19v21M31 40h3"/><path d="M21 18l7 5"/>'),
        seat: () => SV('<circle cx="20" cy="9" r="4"/><path d="M20 14v13h10v13M20 27h-8M11 19v21"/><path d="M20 18l8-5"/><path d="M26 10l5 5M24.5 12.5l4 4" stroke-width="3.2"/>'),
        walk: () => SV('<circle cx="24" cy="8" r="4"/><path d="M24 13v13l-6 13M24 26l7 12M24 17l-7 6M24 17l7 5"/><path d="M7 43h34"/>'),
        bike: () => SV('<circle cx="27" cy="8" r="4"/><path d="M25 13l-7 12 10 4-3 9M23 17l6 5h6"/><path d="M13 26h9M17 26l4 13M36 20l-3 19M10 43h30"/><circle cx="31" cy="36" r="6"/>'),
        lift: () => SV('<circle cx="22" cy="8" r="4"/><path d="M22 13v13l-6 13M22 26l7 12M22 17l-6 6M22 17l9-3"/><path d="M31 10v8M34.5 11.5v5" stroke-width="3"/><path d="M7 43h34"/>'),
        bed: () => SV('<path d="M5 14v26M5 33h38v7M5 28h38"/><circle cx="13" cy="21" r="4"/><path d="M20 24h15a8 8 0 0 1 8 4"/>'),
        mirror: () => SV('<rect x="5" y="5" width="38" height="38" rx="8"/><circle cx="24" cy="16" r="4"/><path d="M24 21v10M24 24l-7 4M24 24l7 4M24 31l-4 8M24 31l4 8"/><circle cx="36.5" cy="11.5" r="1.4" fill="currentColor" stroke="none"/>'),
        hinge: () => SV('<circle cx="33" cy="10" r="4"/><path d="M30 14L17 21l3 9-3 12M17 21l-3 9 4 12M28 16l-1 13"/><path d="M18 30h18"/><circle cx="18" cy="30" r="5"/><circle cx="36" cy="30" r="5"/>'),
        play: () => SV('<path d="M9 5.5v13l11-6.5z" fill="currentColor" stroke="none"/>', '0 0 24 24'),
        back: () => SV('<path d="M15 5l-7 7 7 7"/>', '0 0 24 24'),
        go: () => SV('<path d="M9 5l7 7-7 7"/>', '0 0 24 24'),
        check: () => SV('<path d="M5 12.5l4.5 4.5L19 7.5"/>', '0 0 24 24'),
        cam: () => SV('<rect x="3" y="6.5" width="13" height="11" rx="3"/><path d="M16 10.5l5-3v9l-5-3"/>', '0 0 24 24'),
        flame: () => SV('<path d="M12 3c.5 3.5 5 5.6 5 10.5a5 5 0 0 1-10 0c0-2.4 1.2-3.9 2.5-5 .2 1.7 1 2.8 2 3.2C11 9.3 11 6 12 3z"/>', '0 0 24 24'),
        parts: () => SV('<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>', '0 0 24 24'),
        steps: () => SV('<path d="M7 20c-2 0-3-1.500-3-4 0-3 1-7 3.500-7S10 12 10 14.500c0 3-1 5.500-3 5.500zM16.500 15c-2 0-3-2.500-3-5.500S14.500 4 16.500 4s3.500 3 3.500 6-1.500 5-3.500 5z"/>', '0 0 24 24'),
        history: () => SV('<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>', '0 0 24 24'),
        gear: () => SV('<path d="M6 8v8M3.500 10v4M18 8v8M20.500 10v4M6 12h12"/>', '0 0 24 24'),
        body: () => SV('<circle cx="12" cy="5" r="2.500"/><path d="M12 8v7M7 11l5-2 5 2M9 21l3-6 3 6"/>', '0 0 24 24'),
        plan: () => SV('<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>', '0 0 24 24'),
        book: () => SV('<path d="M5 13a7 7 0 0 1 14 0"/><rect x="3.500" y="13" width="4" height="6.500" rx="1.800"/><rect x="16.500" y="13" width="4" height="6.500" rx="1.800"/>', '0 0 24 24'),
        safety: () => SV('<path d="M12 3l7.500 3v5.500c0 4.500-3 8-7.500 9.500-4.500-1.500-7.500-5-7.500-9.500V6z"/><path d="M9 12l2.200 2.200L15 10.500"/>', '0 0 24 24'),
        meal: () => SV('<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>', '0 0 24 24')
    };
    const WORK = ['desk', 'seat', 'walk', 'bike', 'lift', 'bed'], MIN = [5, 10, 15, 20, 30];
    let view = '', mins = 10, ctxCache = null, lastKey = '';

    /* ---------- what the room knows (all of it read, nothing kept here) ---------- */
    const mstate = () => { try { return (W.MOVE && W.MOVE._t && W.MOVE._t.state && W.MOVE._t.state()) || {}; } catch (e) { return {}; } };
    const pad = n => String(n).padStart(2, '0');
    const dayKey = d => { d = d || new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
    const coach = () => { try { return W.LowiCoach && W.LowiCoach.front ? W.LowiCoach.front() : null; } catch (e) { return null; } };
    /* steps: the three ranges of 23 Oct 2026 (move-estimate-core.js, saved through move-bubble.js pick). On a day a workout already
       filled, a range pays nothing and writes no ledger entry; what was tapped is then remembered for that day only (SAID), so the
       page still shows it and nobody taps a button that seems to do nothing. */
    const SAID = 'lowi.steps.said.v1';
    function stepsNow() {
        const day = dayKey(); let lvl = '', paid = false;
        try { const C = W.LowiMoveEstimateCore, st = W.LowiVitalsBridge && W.LowiVitalsBridge.state(), v = C && st ? C.view(st.ledger || [], day) : null; if (v && v.level) { lvl = v.level; paid = true; } } catch (e) { }
        /* what the person said last today wins over what the ledger could book (found in the walk: with "5,000 to 10,000" saved and the
           day then filled by a workout, a tap on "10,000 or more" changed nothing on the page) */
        try { const s = JSON.parse(localStorage.getItem(SAID) || 'null'); if (s && s.day === day && S[s.lvl]) lvl = s.lvl; } catch (e) { }
        return { lvl, paid };
    }
    function stepsPick(id) {
        if (['casual', 'steady', 'epic'].indexOf(id) < 0) return;
        try { localStorage.setItem(SAID, JSON.stringify({ day: dayKey(), lvl: id })); } catch (e) { }
        try { if (W.LowiMoveBubble && W.LowiMoveBubble.pick) W.LowiMoveBubble.pick(id); } catch (e) { }
        redraw();
    }

    /* today's minutes and goal, exactly as the Today room counts them (my-stats-core.js collect + MOVE_MIN). Without the core (an old
       page, a test) the same rule is done here: sum(moved seconds / 60) of today's sessions, rounded; goal 20. */
    function todayMove(c) {
        const C = W.LowiMyStatsCore, now = Date.now(), day = dayKey(new Date(now));
        let mv = mstate();
        if (!mv || !Array.isArray(mv.sessions)) { try { mv = JSON.parse(localStorage.getItem('lowispike.move.v1') || 'null'); } catch (e) { mv = null; } }
        if (!mv || !Array.isArray(mv.sessions)) return { moved: Math.max(0, Math.round(+(c && c.moved) || 0)), goal: (C && +C.MOVE_MIN) || 20 };
        /* 24 Dec 2026: Today's own public rule first (whole minutes really moved, floored), so the two pages cannot differ */
        try { if (C && C.moveToday) { let led = null; try { led = W.LowiVitalsBridge.state().ledger; } catch (e) { } const t = C.moveToday(mv, now, led); return { moved: +t.min || 0, goal: +t.goal || 20 }; } } catch (e) { }
        try { if (C && C.collect) { const d = C.collect({ move: mv }, now).days[C.dayKey(now)]; return { moved: d ? +d.moveMin || 0 : 0, goal: +C.MOVE_MIN || 20 }; } } catch (e) { }
        let min = 0;
        for (const s of mv.sessions) { if (!s) continue; const k = /^\d{4}-\d\d-\d\d$/.test(s.day || '') ? s.day : (+s.ts > 0 ? dayKey(new Date(+s.ts)) : ''); if (k === day && +s.moved > 0) min += +s.moved / 60; }
        return { moved: Math.floor(min), goal: 20 };
    }

    /* ---------- the page ---------- */
    const pic = (k, cls) => '<span class="wk-pic' + (cls ? ' ' + cls : '') + '" aria-hidden="true">' + ART[k]() + '</span>';
    function tile(k, c) {
        const cam = k === 'mirror' || k === 'hinge';
        const act = k === 'mirror' ? 'data-mm="open"' : k === 'hinge' ? 'data-mm="hinge"' : 'data-gym="st"';
        return '<button type="button" class="wk-tile" ' + act + ' data-k="' + k + '">' + pic(k) +
            '<span class="wk-tx"><b>' + esc(t(k)) + '</b><small>' + esc(t(k + 'T')) + '</small></span>' +
            (cam ? '<em class="wk-tag">' + ART.cam() + esc(t('camTag')) + '</em>' : '') + '</button>';
    }
    function todayHTML(c) {
        /* 24 Dec 2026 (tester: "3 of 10 minutes" here, "Move 4 of 20 minutes" on Today): ONE number and ONE goal. Today's rule
           (my-stats-core.js) is the rule: every saved session of the day, seconds to minutes, summed, rounded; the goal is its MOVE_MIN. */
        const tm = todayMove(c), moved = tm.moved, goal = tm.goal, pct = Math.max(0, Math.min(100, Math.round(moved / goal * 100)));
        const days = c.days || [], on = days.filter(d => d.on).length, n = +c.streak || 0;
        return '<div class="wk-today"><div class="wk-tl"><small>' + esc(t('today')) + '</small><b class="wk-num">' + esc(t('ofMin', { a: moved, b: goal })) + '</b>' +
            '<span class="wk-bar" role="progressbar" aria-valuemin="0" aria-valuemax="' + goal + '" aria-valuenow="' + Math.min(moved, goal) + '" aria-label="' + esc(t('today') + ': ' + t('ofMin', { a: moved, b: goal })) + '"><i style="width:' + pct + '%"></i></span></div>' +
            '<div class="wk-tr"><div class="wk-days" role="img" aria-label="' + esc(t('weekA', { n: on })) + '">' + days.map(d => '<i class="' + (d.on ? 'on' : '') + (d.now ? ' now' : '') + '">' + (d.on ? ART.check() : esc(d.l)) + '</i>').join('') + '</div>' +
            (n ? '<p class="wk-streak">' + ART.flame() + '<span>' + esc(n === 1 ? t('row1') : t('rowN', { n })) + '</span></p>' : '') + '</div></div>';
    }
    /* ctx (from index.html renderScreen): {name(k), mins, moved, goal, streak, days:[{l,on,now}], meal, hinge} */
    function html(ctx) {
        ctxCache = ctx || {}; const c = ctxCache, co = coach();
        if (view.slice(0, 3) !== 'st:') mins = MIN.indexOf(+c.mins) >= 0 ? +c.mins : 10;
        const sub = co && co.ready ? (co.min ? t('startDayS', { n: co.min }) : t('startDayR')) : t('startDayNew');
        let h = '<section class="wk" aria-label="' + esc(t('title')) + '"><div class="wk-front"><div class="wk-head">' + todayHTML(c) +
            '<button type="button" class="wk-pri wk-day" data-coach="start">' + ART.play() + '<span><b>' + esc(t('startDay')) + '</b><small>' + esc(sub) + '</small></span></button></div>' +
            (co && co.lvlDue ? '<div class="wk-note"><b>' + esc(t('lvlUp')) + '</b><p>' + esc(t('lvlUpS')) + '</p><div class="wk-two"><button type="button" class="wk-sec" data-coach="lvno">' + esc(t('notYet')) + '</button><button type="button" class="wk-sec wk-acc" data-coach="lvyes">' + esc(t('lvlYes')) + '</button></div></div>' : '') +
            '<h3 class="wk-h">' + esc(t('pick')) + '</h3>' +
            (c.meal ? '<button type="button" class="wk-ate" data-mv="quick" data-fmt="desk" data-min="10">' + pic('meal', 'sm') + '<span class="wk-tx"><b>' + esc(t('ate')) + '</b><small>' + esc(t('ateS')) + '</small></span>' + ART.go() + '</button>' : '') +
            '<div class="wk-tiles">' + WORK.map(k => tile(k, c)).join('') + tile('mirror', c) + (c.hinge ? tile('hinge', c) : '') + '</div>';
        return h;   /* the front's rows and the open page follow in shelf(); the section is closed there */
    }
    const row = (k, val, attr) => '<button type="button" class="wk-row" ' + (attr || 'data-gym="drawer" data-k="' + k + '"') + '>' + pic(k, 'sm') + '<span class="wk-tx"><b>' + esc(t(k)) + '</b><small>' + esc(val || t(k + 'S')) + '</small></span>' + ART.go() + '</button>';
    const fmtName = f => S[f] ? t(f) : '';
    function sessName(r) { return fmtName(r.fmt) || (r.fmt === 'coach' && /^(Start my day)$/i.test(r.name || '') ? t('startDay') : tr(r.name || '')) || t('title'); }
    function dayWord(ts) {
        const d = new Date(ts), k = dayKey(d), y = new Date(); y.setDate(y.getDate() - 1);
        if (k === dayKey()) return t('dToday'); if (k === dayKey(y)) return t('dYest');
        try { return d.toLocaleDateString(['en', 'de', 'es'][li()], { weekday: 'short', day: 'numeric', month: 'short' }); } catch (e) { return k; }
    }
    function viewBody(k, parts) {
        const M = mstate(), co = coach();
        if (k.slice(0, 3) === 'st:') {
            const f = k.slice(3);
            return '<div class="wk-set">' + pic(f, 'big') + '<div class="wk-setx"><h2>' + esc(t(f)) + '</h2><p>' + esc(t(f + 'S')) + '</p>' +
                '<p class="wk-q" id="wkHow">' + esc(t('howLong')) + '</p><div class="wk-mins" role="group" aria-labelledby="wkHow">' + MIN.map(n => '<button type="button" class="wk-m' + (n === mins ? ' on' : '') + '" data-gym="min" data-n="' + n + '" aria-pressed="' + (n === mins) + '"><b>' + n + '</b><small>' + esc(t('min')) + '</small></button>').join('') + '</div>' +
                '<button type="button" class="wk-pri" data-mv="quick" data-fmt="' + f + '" data-min="' + mins + '">' + ART.play() + '<span><b>' + esc(t('start')) + ' · ' + mins + ' ' + esc(t('min')) + '</b></span></button></div></div>';
        }
        if (k === 'steps') {
            const s = stepsNow();
            return '<h2>' + esc(t('stepsQ')) + '</h2><p>' + esc(t('stepsHow')) + '</p><div class="wk-opts" role="group" aria-label="' + esc(t('stepsQ')) + '">' +
                ['casual', 'steady', 'epic'].map(id => '<button type="button" class="wk-opt' + (s.lvl === id ? ' on' : '') + '" data-gym="steps" data-k="' + id + '" aria-pressed="' + (s.lvl === id) + '"><b>' + esc(t(id)) + '</b><small>' + esc(t(id + 'S')) + '</small><i aria-hidden="true">' + ART.check() + '</i></button>').join('') + '</div>' +
                '<p class="wk-say" role="status">' + esc(s.lvl ? t('stepsSaved', { r: t(s.lvl) }) + (s.paid ? '' : ' ' + t('stepsFull')) : '') + '</p><p class="wk-fine">' + esc(t('stepsNote')) + '</p>';
        }
        if (k === 'history') {
            const L = (M.sessions || []).slice(0, 12);
            return '<h2>' + esc(t('historyQ')) + '</h2>' + (L.length ? '<ul class="wk-list">' + L.map(r => { const m = Math.floor((+r.moved || 0) / 60); return '<li><span class="wk-tx"><b>' + esc(sessName(r)) + '</b><small>' + esc(dayWord(r.ts)) + '</small></span><span class="wk-val">' + esc(m ? t('nMin', { n: m }) : t('under1')) + '</span></li>'; }).join('') + '</ul>'
                : '<p class="wk-empty">' + esc(t('none')) + '</p><button type="button" class="wk-pri" data-gym="x">' + '<span><b>' + esc(t('pickOne')) + '</b></span></button>');
        }
        if (k === 'gear') {
            const eq = M.eq || ['none'];
            return '<h2>' + esc(t('gearQ')) + '</h2><p>' + esc(t('gearS')) + '</p><div class="wk-opts" role="group" aria-label="' + esc(t('gearQ')) + '">' +
                ['none', 'db', 'aw', 'tread', 'bike'].map(g => { const on = eq.indexOf(g) >= 0; return '<button type="button" class="wk-opt' + (on ? ' on' : '') + '" data-mv="eq" data-k="' + g + '" aria-pressed="' + on + '"><b>' + esc(t('g_' + g)) + '</b><i aria-hidden="true">' + ART.check() + '</i></button>'; }).join('') + '</div>';
        }
        if (k === 'parts') {
            return '<h2>' + esc(t('partsQ')) + '</h2><div class="wk-opts">' + ((co && co.parts) || []).map(p => '<button type="button" class="wk-opt wk-go" data-coach="part" data-v="' + esc(p.k) + '"><b>' + esc(p.label) + '</b><small>' + esc(t('nMin', { n: p.min })) + '</small><i aria-hidden="true">' + ART.play() + '</i></button>').join('') + '</div>';
        }
        /* 24 Dec 2026: the safety notes are a page of the room. They opened the app's old sheet, which lies UNDER the rooms: the row seemed
           to do nothing, and Escape then closed the room. The five notes are index.html's SAFETY, now in the three languages. */
        if (k === 'safety') return '<h2>' + esc(t('safety')) + '</h2><ul class="wk-notes">' + [1, 2, 3, 4, 5].map(i => '<li>' + ART.check() + '<span>' + esc(t('safe' + i)) + '</span></li>').join('') + '</ul><button type="button" class="wk-pri" data-gym="x"><span><b>' + esc(t('gotIt')) + '</b></span></button>';
        if (k === 'book') return '<h2>' + esc(t('book')) + '</h2><div class="wk-book">' + ((parts && parts.book) || '') + '</div>';   /* 24 Dec 2026: the page's own words come with the part (index.html R3W.roomHTML) */
        return '';
    }
    /* the rows under the tiles and the open page (parts: {book} from index.html; info is not needed any more, the room reads it itself) */
    function shelf(parts) {
        const M = mstate(), co = coach(), s = stepsNow(), n = (M.sessions || []).length, eq = (M.eq || ['none']).filter(g => S['g_' + g]);
        let h = '<h3 class="wk-h">' + esc(t('more')) + '</h3><div class="wk-rows">' +
            (co && co.ready && co.parts && co.parts.length ? row('parts') : '') +
            row('steps', s.lvl ? t(s.lvl) : t('stepsNo')) +
            row('history', n ? t('nOnes', { n }) : '') +
            row('gear', eq.map(g => t('g_' + g)).join(', ')) +
            (co && co.ready ? row('body', '', 'data-coach="body"') + row('plan', '', 'data-coach="settings"') : '') +
            (parts && parts.book ? row('book') : '') +
            row('safety') + '</div></div>';   /* closes .wk-front */
        if (view) {
            const st = view.slice(0, 3) === 'st:', name = st ? t(view.slice(3)) : t(view);
            h += '<div class="wk-view" data-view="' + esc(view) + '" role="group" aria-label="' + esc(name) + '"><button type="button" class="wk-back" data-gym="x">' + ART.back() + '<span>' + esc(t('back')) + '</span></button>' +
                '<div class="wk-vbody">' + viewBody(view, parts) + '</div></div>';
        }
        return h + '</section>';
    }
    /* after the Move screen has drawn itself: the open page is in front, the rest is out of the way; focus follows a new page */
    function after(s) {
        const scr = s || D.getElementById('mv-screen'); if (!scr || !scr.classList) return;
        scr.classList.toggle('wk-inview', !!view);
        if (view !== lastKey) {
            const was = lastKey; lastKey = view;
            try {
                if (view) { const b = scr.querySelector('.wk-back'); if (b) b.focus({ preventScroll: true }); const sc = scroller(scr); if (sc) sc.scrollTop = 0; else if (scr.scrollIntoView) scr.scrollIntoView({ block: 'start' }); }
                else if (was) { const k = was.slice(0, 3) === 'st:' ? was.slice(3) : was, b = scr.querySelector('[data-gym][data-k="' + k + '"]'); if (b) { b.focus({ preventScroll: true }); if (b.scrollIntoView) b.scrollIntoView({ block: 'nearest' }); } }
            } catch (e) { }
        }
    }
    /* the box that scrolls the room: the room's own frame (redesign-ward.js) or the Move screen itself */
    function scroller(scr) { let n = scr; while (n && n !== D.body && n.nodeType === 1) { let cs = null; try { cs = getComputedStyle(n); } catch (e) { } if (cs && /(auto|scroll)/.test(cs.overflowY) && n.scrollHeight > n.clientHeight + 4) return n; n = n.parentElement; } return null; }
    function redraw() { try { if (W.MOVE && W.MOVE.refresh) W.MOVE.refresh(); } catch (e) { } }
    function setView(v) { if (v === view) return; view = v || ''; redraw(); sfx('tap'); }
    function openCard(k) { if (k === 'mirror' || k === 'hinge' || WORK.indexOf(k) < 0) return; setView('st:' + k); }
    function openDrawer(k) { if (['steps', 'history', 'gear', 'parts', 'book', 'safety'].indexOf(k) >= 0) setView(k); }
    function closeCard() { if (!view) return false; setView(''); return true; }
    function sfx(n) { try { if (W.LowiSFX && W.LowiSFX.play) W.LowiSFX.play(n); } catch (e) { } }
    D.addEventListener('click', e => {
        const tg = e.target; if (!tg || !tg.closest) return;
        /* a workout, the camera or the coach starts from a page of the room: the page closes under it, so Done lands on the front */
        if (view && tg.closest('.wk-view') && tg.closest('[data-mv="quick"],[data-coach="part"]')) { view = ''; lastKey = ''; setTimeout(redraw, 0); return; }
        const b = tg.closest('[data-gym]'); if (!b) return;
        const a = b.dataset.gym;
        if (a === 'st') return openCard(b.dataset.k);
        if (a === 'drawer') return openDrawer(b.dataset.k);
        if (a === 'x') { closeCard(); return; }
        if (a === 'min') { mins = +b.dataset.n || 10; redraw(); sfx('tap'); const on = D.querySelector('#mv-screen .wk-m.on'); if (on) try { on.focus({ preventScroll: true }); } catch (x) { } return; }
        if (a === 'steps') { stepsPick(b.dataset.k); const on = D.querySelector('#mv-screen .wk-opt.on'); if (on) try { on.focus({ preventScroll: true }); } catch (x) { } return; }
    });
    /* Escape and the phone's Back: one step, the open page first (the room stays) */
    D.addEventListener('keydown', e => {
        if (e.key !== 'Escape' || !view || !D.querySelector('#mv-screen .wk-view')) return;
        if (D.querySelector('#mv-player.on, #mmOv:not([hidden]), .co-ov, .mf-celebrate')) return;   /* a full-screen page is in front: its own Escape */
        e.preventDefault(); e.stopImmediatePropagation(); closeCard();   /* read before the room's frame (capture, registered first): the room stays open */
    }, true);
    W.LowiGym = { html, shelf, after, todayMove, ART, openCard, openDrawer, closeCard, back: closeCard, view: () => view, nameOf: f => fmtName(f), stepsNow, _S: S };
})(typeof window !== 'undefined' ? window : null, typeof document !== 'undefined' ? document : null);
