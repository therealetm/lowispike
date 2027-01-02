/* LOWiSPIKE "Start my day" (30 Nov 2026), Emmanuel's spec "Start my day – Daily-for-life Coach": one gold button on the gym (the Move
   screen) and a voice coach walks the person through the whole session, station by station (Bed, Mobility at the mirror, Chair, Wall,
   Dumbbells, Treadmill): timers, reps, rest, auto-advance, no decisions during the workout. Same moves for a 16-year-old, a 30-year-old
   and an 80-year-old, only the dose (level) changes; limitations swap moves silently (the coach never mentions them).
   - First tap: a 45-second setup (goal, body, gear, limitations, Daily or Split, the doctor note once), then 4 checks (~5 min): floor
     sit-and-rise, one-leg balance, 30-second sit-to-stand, 3-minute brisk walk -> 4 gold bars and the starting level. Again every 30 days,
     with a before / after screen.
   - The live coach: the station strip, the body (the muscles working now pulse gold), the move, reps or a countdown, Set X of Y, weight,
     one cue; the phone's voice speaks the intro, tempo, the last 3 seconds, rest and next up. After each set Easy / Right / Hard (one tap;
     no tap = Right), then rest, then on. Pause, back, skip, mute; the screen stays awake.
   - Done: minutes, sets, volume, records, the streak, tomorrow; Share makes a 9:16 card. Saved through the Move screen's own saving and
     XP (MOVE.record), so the week, history and rewards stay one.
   - My body: this week's muscle map (hard sets: grey < 5, light gold 5-9, gold 10-20, red > 20), the body shape (a simulation, always
     labelled, changes at most once a week), a monthly photo beside it, the checks over time.
   Everything stays on this phone (localStorage lowi.coach.v1). Content: coach-library.json. Rules: coach-core.js. */
(function (W, D) {
    'use strict';
    if (!W || !D || W.LowiCoach) return;
    const C = () => W.LowiCoachCore;
    const KEY = 'lowi.coach.v1', LKEY = 'lowi.coach.lib';
    const li = () => { let l = 'en'; try { l = (W.LowiLang && W.LowiLang.get && W.LowiLang.get()) || localStorage.getItem('lowispike.lang') || D.documentElement.lang || 'en'; } catch (e) { } l = String(l).slice(0, 2); return l === 'de' ? 1 : l === 'es' ? 2 : 0; };
    const LG = () => ['en', 'de', 'es'][li()];
    const T = {
        start: ['Start my day', 'Starte meinen Tag', 'Empezar mi día'], setup: ['Your coach in 45 seconds', 'Dein Coach in 45 Sekunden', 'Tu coach en 45 segundos'],
        daily: ['Daily', 'Täglich', 'Diario'], dayA: ['Legs day', 'Beine-Tag', 'Día de piernas'], dayB: ['Arms and back day', 'Arme-und-Rücken-Tag', 'Día de brazos y espalda'], min: ['min', 'Min', 'min'],
        body: ['My body', 'Mein Körper', 'Mi cuerpo'], onePart: ['Or one part', 'Oder ein Teil', 'O una parte'],
        part_bed: ['Bed', 'Bett', 'Cama'], part_mobility: ['Mobility', 'Beweglich', 'Movilidad'], part_chair: ['Chair', 'Stuhl', 'Silla'], part_wall: ['Wall', 'Wand', 'Pared'], part_weights: ['Weights', 'Hanteln', 'Pesas'], part_walk: ['Walk', 'Gehen', 'Caminar'], settings: ['Coach', 'Coach', 'Coach'], next: ['Next', 'Weiter', 'Siguiente'], back: ['Back', 'Zurück', 'Atrás'], close: ['Close', 'Schließen', 'Cerrar'], skip: ['Skip', 'Überspringen', 'Saltar'],
        q1: ['What do you want?', 'Was willst du?', '¿Qué quieres?'], gHealthy: ['Healthy', 'Gesund', 'Sano'], gHealthyS: ['Strong, mobile, steady for life', 'Stark, beweglich, sicher fürs Leben', 'Fuerte, ágil y estable de por vida'],
        gLean: ['Lean', 'Schlank', 'Definido'], gLeanS: ['Move more, keep the muscle', 'Mehr Bewegung, Muskeln behalten', 'Moverte más y mantener músculo'], gMuscle: ['Max muscle', 'Maximal Muskeln', 'Máximo músculo'], gMuscleS: ['Build as much muscle as you can', 'So viele Muskeln wie möglich aufbauen', 'Ganar todo el músculo posible'],
        q2: ['About you', 'Über dich', 'Sobre ti'], q2s: ['This tells us how much is right for you. Leave empty what you do not know.', 'So wissen wir, wie viel für dich passt. Lass leer, was du nicht weißt.', 'Así sabemos cuánto te va bien. Deja vacío lo que no sepas.'],
        age: ['Age', 'Alter', 'Edad'], height: ['Height (cm)', 'Größe (cm)', 'Altura (cm)'], weight: ['Weight (kg)', 'Gewicht (kg)', 'Peso (kg)'], waist: ['Around your belly (cm)', 'Bauchumfang (cm)', 'Contorno de barriga (cm)'],
        q3: ['What do you have at home?', 'Was hast du zu Hause?', '¿Qué tienes en casa?'], q3s: ['Tap all that apply.', 'Tipp alles an, was passt.', 'Toca todo lo que tengas.'],
        e_none: ['Nothing', 'Nichts', 'Nada'], e_band: ['Resistance band', 'Widerstandsband', 'Banda elástica'], e_dumbbells: ['Dumbbells', 'Hanteln', 'Mancuernas'], e_barbell: ['Barbell', 'Langhantel', 'Barra'], e_treadmill: ['Treadmill', 'Laufband', 'Cinta'], e_bike: ['Bike', 'Fahrrad', 'Bicicleta'],
        q4: ['Anything that limits you?', 'Gibt es etwas, das dich einschränkt?', '¿Algo que te limite?'], q4s: ['Optional. Your session quietly uses moves that suit you.', 'Freiwillig. Deine Einheit nimmt dann still passende Übungen.', 'Opcional. Tu sesión usará en silencio ejercicios que te van.'],
        l_left_arm: ['Left arm', 'Linker Arm', 'Brazo izquierdo'], l_right_arm: ['Right arm', 'Rechter Arm', 'Brazo derecho'], l_legs: ['Legs', 'Beine', 'Piernas'], l_knees: ['Knees', 'Knie', 'Rodillas'], l_lower_back: ['Lower back', 'Unterer Rücken', 'Zona lumbar'], l_balance: ['Balance', 'Gleichgewicht', 'Equilibrio'], l_wheelchair: ['Wheelchair', 'Rollstuhl', 'Silla de ruedas'], l_none: ['None', 'Nichts', 'Nada'],
        q5: ['How do you want to train?', 'Wie willst du trainieren?', '¿Cómo quieres entrenar?'], mDaily: ['Every day the same', 'Jeden Tag dasselbe', 'Cada día lo mismo'], mDailyS: ['Your whole body every day, about 22 minutes', 'Jeden Tag der ganze Körper, etwa 22 Minuten', 'Todo el cuerpo cada día, unos 22 minutos'],
        mSplit: ['Two days taking turns', 'Zwei Tage im Wechsel', 'Dos días que se turnan'], mSplitS: ['One day legs, the next day arms and back', 'Einen Tag Beine, am nächsten Arme und Rücken', 'Un día piernas, al siguiente brazos y espalda'],
        q6: ['Before you start', 'Bevor du anfängst', 'Antes de empezar'], disc: ['Check with your doctor before starting if you have heart, joint or balance problems. Stop if something hurts sharply.', 'Sprich vorher mit deiner Ärztin oder deinem Arzt, wenn du Herz-, Gelenk- oder Gleichgewichtsprobleme hast. Hör auf, wenn etwas stechend wehtut.', 'Consulta a tu médico antes de empezar si tienes problemas de corazón, articulaciones o equilibrio. Para si algo duele de forma aguda.'],
        ok: ['I understand', 'Verstanden', 'Entendido'],
        tIntro: ['4 quick checks', '4 kurze Checks', '4 pruebas rápidas'], tIntroS: ['About 5 minutes. They set your starting level, and every 30 days you see how far you came.', 'Etwa 5 Minuten. Sie legen dein Start-Level fest, und alle 30 Tage siehst du, wie weit du gekommen bist.', 'Unos 5 minutos. Fijan tu nivel inicial y cada 30 días ves cuánto has avanzado.'],
        tGo: ['Start the checks', 'Checks starten', 'Empezar las pruebas'], tPick: ['Skip, I pick my level', 'Überspringen, ich wähle mein Level', 'Saltar, elijo mi nivel'],
        tFloor: ['Floor sit-and-rise', 'Hinsetzen und Aufstehen vom Boden', 'Sentarse y levantarse del suelo'], tFloorS: ['Sit down on the floor and stand up again, slowly. Count what you used.', 'Setz dich auf den Boden und steh wieder auf, langsam. Zähl, was du gebraucht hast.', 'Siéntate en el suelo y levántate otra vez, despacio. Cuenta lo que usaste.'],
        hands: ['Hands or knees used', 'Hände oder Knie benutzt', 'Manos o rodillas usadas'], wobbles: ['Wobbles', 'Wackler', 'Tambaleos'], score: ['Score', 'Punkte', 'Puntos'],
        tBal: ['One-leg balance', 'Auf einem Bein stehen', 'Equilibrio a una pierna'], tBalS: ['Stand near a wall. Tap Start, lift one foot. Tap Foot down if you need to.', 'Stell dich nah an eine Wand. Tipp Start, heb einen Fuß. Tipp Fuß ab, wenn du musst.', 'Ponte cerca de una pared. Toca Empezar y levanta un pie. Toca Pie abajo si lo necesitas.'],
        leftLeg: ['Left leg', 'Linkes Bein', 'Pierna izquierda'], rightLeg: ['Right leg', 'Rechtes Bein', 'Pierna derecha'], go: ['Start', 'Start', 'Empezar'], footDown: ['Foot down', 'Fuß ab', 'Pie abajo'], passed: ['10 s, passed', '10 s, geschafft', '10 s, superado'],
        tSts: ['30-second sit-to-stand', '30 Sekunden Aufstehen', '30 segundos de sentarse y levantarse'], tStsS: ['Sit on a chair, arms crossed. Stand up fully and sit down, as many times as you can. Tap the big button each time you stand.', 'Setz dich auf einen Stuhl, Arme gekreuzt. Ganz aufstehen und hinsetzen, so oft du kannst. Tipp bei jedem Aufstehen auf den großen Knopf.', 'Siéntate en una silla, brazos cruzados. Levántate del todo y siéntate, todas las veces que puedas. Toca el botón grande cada vez que te levantes.'],
        stood: ['I stood up', 'Aufgestanden', 'Me levanté'],
        tWalk: ['3-minute brisk walk', '3 Minuten zügig gehen', '3 minutos caminando rápido'], tWalkS: ['Phone in your pocket, walk briskly for 3 minutes. The phone counts your steps if it can.', 'Handy in die Tasche, 3 Minuten zügig gehen. Das Handy zählt deine Schritte, wenn es kann.', 'Móvil en el bolsillo, camina rápido 3 minutos. El móvil cuenta tus pasos si puede.'],
        steps: ['Steps', 'Schritte', 'Pasos'], stepsFix: ['Counted by the phone. Change it if you counted yourself.', 'Vom Handy gezählt. Ändere es, wenn du selbst gezählt hast.', 'Contados por el móvil. Cámbialo si los contaste tú.'], stepsNone: ['This phone did not count your steps. Type how many you took, or leave 0 if you did not count.', 'Dieses Handy hat deine Schritte nicht gezählt. Tipp ein, wie viele es waren, oder lass 0 stehen, wenn du nicht gezählt hast.', 'Este móvil no contó tus pasos. Escribe cuántos diste, o deja 0 si no los contaste.'], stepsSelf: ['This phone is not counting. Count your steps yourself.', 'Dieses Handy zählt nicht mit. Zähl deine Schritte selbst.', 'Este móvil no está contando. Cuenta tus pasos tú.'],
        results: ['Your checks', 'Deine Checks', 'Tus pruebas'], bStrength: ['Strength', 'Kraft', 'Fuerza'], bFloor: ['Floor', 'Boden', 'Suelo'], bBalance: ['Balance', 'Gleichgewicht', 'Equilibrio'], bCardio: ['Cardio', 'Ausdauer', 'Cardio'],
        level: ['Level', 'Level', 'Nivel'], lv1: ['Gentle', 'Sanft', 'Suave'], lv2: ['Medium', 'Mittel', 'Medio'], lv3: ['Strong', 'Kräftig', 'Fuerte'], levelS: ['Your start. Change it any time.', 'Dein Start. Jederzeit änderbar.', 'Tu inicio. Cámbialo cuando quieras.'], goSession: ['Start today\'s session', 'Heutige Einheit starten', 'Empezar la sesión de hoy'], later: ['Later', 'Später', 'Más tarde'],
        retest: ['Time for your monthly checks', 'Zeit für deine Monats-Checks', 'Toca tus pruebas del mes'], retestS: ['5 minutes, then you see before and after.', '5 Minuten, dann siehst du vorher und nachher.', '5 minutos y verás el antes y el después.'], doIt: ['Do them now', 'Jetzt machen', 'Hacerlas ahora'],
        before: ['Before', 'Vorher', 'Antes'], after: ['Now', 'Jetzt', 'Ahora'],
        set: ['Set {a} of {b}', 'Satz {a} von {b}', 'Serie {a} de {b}'], nextUp: ['Next up', 'Als Nächstes', 'Ahora viene'], rest: ['Rest', 'Pause', 'Descanso'], hold: ['Hold', 'Halten', 'Aguanta'], reps: ['reps', 'Wdh.', 'reps'],
        easy: ['Easy', 'Leicht', 'Fácil'], right: ['Right', 'Passend', 'Bien'], hard: ['Hard', 'Schwer', 'Difícil'], howWas: ['How was that set?', 'Wie war der Satz?', '¿Cómo fue la serie?'], repsDone: ['Reps done', 'Geschafft', 'Hechas'],
        pause: ['Pause', 'Pause', 'Pausa'], resume: ['Go on', 'Weiter', 'Seguir'], mute: ['Voice off', 'Stimme aus', 'Voz apagada'], unmute: ['Voice on', 'Stimme an', 'Voz encendida'], prevB: ['Previous', 'Vorherige', 'Anterior'], skipB: ['Skip', 'Überspringen', 'Saltar'], end: ['End', 'Beenden', 'Terminar'],
        sideL: ['Left side', 'Linke Seite', 'Lado izquierdo'], sideR: ['Right side', 'Rechte Seite', 'Lado derecho'], switchS: ['Switch sides', 'Seite wechseln', 'Cambia de lado'],
        bEasy: ['Ride easy', 'Locker fahren', 'Pedalea suave'], bBrisk: ['A bit faster', 'Etwas schneller', 'Un poco más rápido'],
        pEasy: ['Easy pace', 'Locker gehen', 'Paso suave'], pBrisk: ['Brisk now. You can still talk.', 'Jetzt zügig. Du kannst noch reden.', 'Ahora rápido. Aún puedes hablar.'], heel: ['Heel-to-toe walk, ten steps, slowly', 'Seiltänzer-Gang, zehn Schritte, langsam', 'Talón-punta, diez pasos, despacio'],
        weightW: ['Weight', 'Gewicht', 'Peso'], kg: ['kg', 'kg', 'kg'], target: ['Today: {w}{n}. Beat {r} reps.', 'Heute: {w}{n}. Schaff {r} Wiederholungen.', 'Hoy: {w}{n}. Supera {r} repeticiones.'], targetBw: ['Today: beat {r} reps.', 'Heute: schaff {r} Wiederholungen.', 'Hoy: supera {r} repeticiones.'],
        down: ['{s} seconds down, drive up', '{s} Sekunden runter, hochdrücken', '{s} segundos abajo, empuja arriba'], lastSet: ['Last set', 'Letzter Satz', 'Última serie'], done: ['Done', 'Fertig', 'Listo'],
        dTitle: ['Day done', 'Tag geschafft', 'Día hecho'], dMin: ['minutes', 'Minuten', 'minutos'], dSets: ['sets', 'Sätze', 'series'], dVol: ['kg moved', 'kg bewegt', 'kg movidos'], dPr: ['New records', 'Neue Rekorde', 'Nuevos récords'], dStreak: ['days in a row', 'Tage am Stück', 'días seguidos'],
        tomorrow: ['Tomorrow', 'Morgen', 'Mañana'], share: ['Share', 'Teilen', 'Compartir'], lvlUp: ['Ready for the next level?', 'Bereit für das nächste Level?', '¿Listo para el siguiente nivel?'], lvlUpS: ['Most of your sets felt easy this week.', 'Die meisten Sätze waren diese Woche leicht.', 'La mayoría de tus series fueron fáciles esta semana.'], yes: ['Yes', 'Ja', 'Sí'], notYet: ['Not yet', 'Noch nicht', 'Todavía no'],
        sim: ['Simulation', 'Simulation', 'Simulación'], simS: ['A drawing from your numbers and your training, not a scan. It does not show real muscle growth.', 'Eine Zeichnung aus deinen Zahlen und deinem Training, kein Scan. Sie zeigt kein echtes Muskelwachstum.', 'Un dibujo hecho con tus datos y tu entreno, no un escáner. No muestra crecimiento muscular real.'],
        week: ['This week', 'Diese Woche', 'Esta semana'], weekS: ['Hard sets per muscle in the last 7 days', 'Harte Sätze pro Muskel in den letzten 7 Tagen', 'Series duras por músculo en los últimos 7 días'],
        cGray: ['under 5', 'unter 5', 'menos de 5'], cLight: ['5–9', '5–9', '5–9'], cGold: ['10–20', '10–20', '10–20'], cRed: ['over 20, too much', 'über 20, zu viel', 'más de 20, demasiado'],
        shapeT: ['Body shape', 'Körperform', 'Forma del cuerpo'], photo: ['This month\'s photo', 'Foto dieses Monats', 'Foto de este mes'], photoAdd: ['Add a photo (stays on this phone)', 'Foto hinzufügen (bleibt auf diesem Handy)', 'Añadir foto (se queda en este móvil)'],
        checks: ['Checks', 'Checks', 'Pruebas'], redo: ['Do the checks again', 'Checks wiederholen', 'Repetir las pruebas'], noWeek: ['No sessions this week yet. Tap Start my day.', 'Diese Woche noch keine Einheit. Tipp auf Starte meinen Tag.', 'Aún no hay sesiones esta semana. Toca Empezar mi día.'],
        sTitle: ['Coach settings', 'Coach-Einstellungen', 'Ajustes del coach'], goal: ['Goal', 'Ziel', 'Objetivo'], mode: ['Training', 'Training', 'Entreno'], equip: ['Gear', 'Geräte', 'Material'], limits: ['Limitations', 'Einschränkungen', 'Limitaciones'],
        opt: ['Extras (off by default)', 'Extras (normalerweise aus)', 'Extras (apagados por defecto)'], cool: ['Cooldown: legs up the wall, 2–3 min', 'Ausklang: Beine an die Wand, 2–3 Min', 'Vuelta a la calma: piernas en la pared, 2–3 min'], hang: ['Dead hang 20–30 s (level 2+)', 'Hängen 20–30 s (ab Level 2)', 'Colgarse 20–30 s (nivel 2+)'],
        voice: ['Coach voice', 'Coach-Stimme', 'Voz del coach'], on: ['On', 'An', 'Sí'], off: ['Off', 'Aus', 'No'], save: ['Save', 'Speichern', 'Guardar'], safety: ['Safety', 'Sicherheit', 'Seguridad'],
        mob: ['Helps joints and range of motion.', 'Hilft Gelenken und Beweglichkeit.', 'Ayuda a las articulaciones y la movilidad.'], noWall: ['Stand near a wall or a sturdy chair.', 'Stell dich nah an eine Wand oder einen stabilen Stuhl.', 'Ponte cerca de una pared o una silla firme.'],
        welcome: ['Good morning. Let\'s start your day.', 'Guten Morgen. Lass uns deinen Tag starten.', 'Buenos días. Empecemos tu día.'], finished: ['That\'s your day. Well done.', 'Das war dein Tag. Gut gemacht.', 'Ese fue tu día. Bien hecho.'],
        stations: ['Bed,Mobility,Chair,Wall,Dumbbells,Treadmill', 'Bett,Beweglichkeit,Stuhl,Wand,Hanteln,Laufband', 'Cama,Movilidad,Silla,Pared,Mancuernas,Cinta'],
        noLib: ['The workout could not load. Connect once to the internet, then it works offline too.', 'Das Training konnte nicht laden. Einmal mit dem Internet verbinden, dann geht es auch offline.', 'El entreno no se pudo cargar. Conéctate una vez a internet y luego funciona sin conexión.']
    };
    const t = (k, v) => { let s = (T[k] ? T[k][li()] || T[k][0] : k); if (v) for (const q in v) s = s.split('{' + q + '}').join(v[q]); return s; };
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

    /* ---------- state (this phone only) ---------- */
    function load() { try { return Object.assign({ profile: null, tests: [], sessions: [], prog: {}, splitNext: 'A', voice: true, shape: null, photos: [] }, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { return { profile: null, tests: [], sessions: [], prog: {}, splitNext: 'A', voice: true, photos: [] }; } }
    let ST = load();
    function save() { try { localStorage.setItem(KEY, JSON.stringify(ST)); } catch (e) { if (ST.photos && ST.photos.length) { ST.photos.shift(); try { localStorage.setItem(KEY, JSON.stringify(ST)); } catch (x) { } } } }

    /* ---------- the library: fresh from the server when online (editable without an update), else the last good copy ---------- */
    let LIB = null, libP = null;
    try { const c = JSON.parse(localStorage.getItem(LKEY) || 'null'); if (c && c.exercises) LIB = c; } catch (e) { }
    function libLoad() {
        if (libP) return libP;
        const base = (D.querySelector('script[src*="coach.js"]') || {}).src || 'coach.js';
        const url = new URL('coach-library.json', base).href;
        libP = fetch(url, { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error('lib'); return r.json(); }).then(j => { if (j && j.exercises) { LIB = j; try { localStorage.setItem(LKEY, JSON.stringify(j)); } catch (e) { } } return LIB; })
            .catch(() => LIB || fetch(url).then(r => r.json()).then(j => (LIB = j)).catch(() => null));
        return libP;
    }
    libLoad();
    const X = id => ((LIB && LIB.exercises) || []).find(e => e.id === id) || null;
    const exName = id => { const e = X(id); if (!e) return id; const tr = e.i18n && e.i18n[LG()]; return (tr && tr.name) || e.name; };
    const exCue = id => { const e = X(id); if (!e) return ''; const tr = e.i18n && e.i18n[LG()]; return (tr && tr.cue) || e.cue || ''; };

    /* ---------- today ---------- */
    function today() { if (!LIB || !ST.profile || !C()) return null; return C().build(LIB, ST.profile, ST, new Date()); }
    function label(s) { return s.kind === 'daily' ? t('daily') : s.kind === 'A' ? t('dayA') : t('dayB'); }
    function goal() { const s = today(); return s ? s.min : 0; }

    /* ---------- the button on the gym ---------- */
    function heroHTML() {
        const s = today(), sub = s ? label(s) + ' · ' + s.min + ' ' + t('min') : t('setup');
        return '<div class="co-hero"><button type="button" class="co-start" data-coach="start"><span class="co-sun" aria-hidden="true">' + SUN + '</span><span class="co-st"><b>' + esc(t('start')) + '</b><small>' + esc(sub) + '</small></span><span class="co-play" aria-hidden="true"></span></button>' +
            (s ? '<div class="co-parts" role="group" aria-label="' + esc(t('onePart')) + '"><span>' + esc(t('onePart')) + '</span>' + partsOf(s).map(k => { const m = Math.max(1, Math.round(C().estimate(partSteps(s, k)) / 60)); return '<button type="button" data-coach="part" data-v="' + k + '"><b>' + esc(t('part_' + k)) + '</b><small>' + m + ' ' + esc(t('min')) + '</small></button>'; }).join('') + '</div>' : '') +
            (ST.lvlDue ? '<div class="co-lvup"><b>' + esc(t('lvlUp')) + '</b><small>' + esc(t('lvlUpS')) + '</small><div class="co-foot"><button type="button" class="co-b2" data-coach="lvno">' + esc(t('notYet')) + '</button><button type="button" class="co-b1" data-coach="lvyes">' + esc(t('yes')) + '</button></div></div>' : '') +
            (ST.profile ? '<div class="co-links"><button type="button" data-coach="body">' + esc(t('body')) + '</button><button type="button" data-coach="settings">' + esc(t('settings')) + '</button></div>' : '') + '</div>';
    }
    /* 24 Dec 2026 (the rooms redesign): what the Workout room's front page needs to draw its own "Start my day" and rows (gym-room.js):
       ready = the questions are answered, min = today's minutes (0 until the exercise list has loaded), the parts of today, the level question */
    function front() {
        const s = today();
        return { ready: !!ST.profile, min: s ? s.min : 0, lvlDue: !!(ST.profile && ST.lvlDue),
            parts: s ? partsOf(s).map(k => ({ k, label: t('part_' + k), min: Math.max(1, Math.round(C().estimate(partSteps(s, k)) / 60)) })) : [] };
    }
    const SUN = '<svg viewBox="0 0 40 40"><circle cx="20" cy="24" r="9" fill="#1a1206"/><g stroke="#1a1206" stroke-width="3" stroke-linecap="round"><path d="M20 6v5M7 13l3.5 3M33 13l-3.5 3M3 30h6M31 30h6"/></g><path d="M3 34h34" stroke="#1a1206" stroke-width="3" stroke-linecap="round"/></svg>';

    /* ---------- one overlay for every coach screen ---------- */
    let OV = null;
    function ov(html, cls) {
        if (!OV) { OV = D.createElement('div'); OV.className = 'co-ov'; OV.setAttribute('role', 'dialog'); OV.setAttribute('aria-modal', 'true'); D.body.appendChild(OV); D.documentElement.classList.add('co-open'); }
        /* 24 Dec 2026: a tap on a choice paints the same page again; it used to jump back to the top and drop the focus, so on a phone
           every choice further down threw you to the start of the page. The same page keeps its place and the tapped choice its focus. */
        const same = OV.getAttribute('data-pg') === pgKey(cls), y = same ? OV.scrollTop : 0, a = same && D.activeElement && OV.contains(D.activeElement) ? D.activeElement : null,
            fk = a && a.getAttribute('data-coach') ? '[data-coach="' + a.getAttribute('data-coach') + '"]' + (a.getAttribute('data-v') != null ? '[data-v="' + a.getAttribute('data-v') + '"]' : '') + (a.getAttribute('data-k') ? '[data-k="' + a.getAttribute('data-k') + '"][data-d="' + a.getAttribute('data-d') + '"]' : '') : '';
        OV.className = 'co-ov' + (cls ? ' ' + cls : ''); OV.innerHTML = html; OV.setAttribute('data-pg', pgKey(cls)); OV.scrollTop = y;
        if (fk) { let n = null; try { n = OV.querySelector(fk); } catch (e) { } if (n) { try { n.focus({ preventScroll: true }); } catch (e) { } return OV; } }
        const f = OV.querySelector('h2, .co-name'); if (f) { f.setAttribute('tabindex', '-1'); try { f.focus({ preventScroll: true }); } catch (e) { } }
        return OV;
    }
    const pgKey = cls => (cls || '') + ':' + (cls === 'co-onb' && OB ? OB.i : cls === 'co-test' && TS ? TS.list[TS.i] + (TS.run ? 'r' : '') + (TS.walkEnd ? 'e' : '') : '');
    function ovClose() { stopMotion(); if (TS) { clearInterval(TS.clk); TS = null; } if (OV) { OV.remove(); OV = null; } D.documentElement.classList.remove('co-open'); refreshGym(); }
    function refreshGym() { try { if (W.MOVE && W.MOVE.refresh) W.MOVE.refresh(); } catch (e) { } }
    /* 24 Dec 2026 (tester: two Backs from page 2 of the questions, a round arrow and a worded "Back"): ONE Back per page. The corner
       button (the app's round arrow stands in for it, bottom-close.js) goes one question back from page 2; the worded one is gone. */
    const xBtn = back => '<button type="button" class="co-x" data-coach="' + (back ? 'obback' : 'close') + '" aria-label="' + esc(t(back ? 'back' : 'close')) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>';

    /* ---------- voice (the phone's own speech) ---------- */
    let VOICE = null;
    /* the app's own voice first (LowiVoice: the recorded neural voice where a clip exists, else the phone's voice), the phone's voice only
       when LowiVoice is not loaded */
    function say(s, now) {
        if (!ST.voice || !s) return;
        try { if (W.LowiVoice && W.LowiVoice.speak) { W.LowiVoice.speak(s, { lang: LG(), queue: !now }); return; } } catch (e) { }
        try { const S = W.speechSynthesis; if (!S) return; if (now) S.cancel(); const u = new SpeechSynthesisUtterance(s); u.lang = ['en-US', 'de-DE', 'es-ES'][li()]; u.rate = 1; if (VOICE) u.voice = VOICE; S.speak(u); } catch (e) { }
    }
    function pickVoice() { try { const v = W.speechSynthesis.getVoices().filter(x => x.lang && x.lang.slice(0, 2) === LG()); VOICE = v.find(x => /premium|enhanced|natural|neural/i.test(x.name)) || v.find(x => x.localService) || v[0] || null; } catch (e) { } }
    try { pickVoice(); W.speechSynthesis.onvoiceschanged = pickVoice; } catch (e) { }
    const NUM = [['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'], ['eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn'], ['uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez']];
    const num = n => (n >= 1 && n <= 10 ? NUM[li()][n - 1] : String(n));

    /* ---------- onboarding (first launch, ~45 s) ---------- */
    let OB = null;
    function onboard() {
        const P = ST.profile || {}; let age = P.age, h = P.height, w = P.weight;
        try { const s = JSON.parse(localStorage.getItem('lowispike.v2') || '{}'), u = s.user || {}; if (!age && u.bday) age = Math.max(10, Math.floor((Date.now() - new Date(u.bday).getTime()) / 3.15576e10)); if (!h && u.height) h = u.height; if (!w && u.weight) w = u.weight;
            if (!P.equip) { const mv = JSON.parse(localStorage.getItem('lowispike.move.v1') || 'null'); if (mv && mv.eq) P.equip = mv.eq.map(k => k === 'db' ? 'dumbbells' : k === 'tread' ? 'treadmill' : k).filter(k => C().EQUIP.indexOf(k) >= 0); } } catch (e) { }
        OB = { i: 0, p: Object.assign({ goal: 'healthy', age: age || '', height: h || '', weight: w || '', waist: '', equip: [], limits: [], mode: '' }, P) };
        obPaint();
    }
    function chip(k, on, lbl, sub) { return '<button type="button" class="co-ch' + (on ? ' on' : '') + '" data-coach="' + k + '" aria-pressed="' + !!on + '"><b>' + esc(lbl) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</button>'; }
    function obPaint() {
        const p = OB.p, i = OB.i, dots = '<div class="co-dots" aria-hidden="true">' + [0, 1, 2, 3, 4, 5].map(k => '<i class="' + (k <= i ? 'on' : '') + '"></i>').join('') + '</div>';
        let b = '';
        if (i === 0) b = '<h2>' + esc(t('q1')) + '</h2><div class="co-list">' + [['healthy', 'gHealthy'], ['lean', 'gLean'], ['muscle', 'gMuscle']].map(([k, n]) => chip('goal" data-v="' + k, p.goal === k, t(n), t(n + 'S'))).join('') + '</div>';
        if (i === 1) b = '<h2>' + esc(t('q2')) + '</h2><p class="co-sub">' + esc(t('q2s')) + '</p><div class="co-form">' + [['age', 10, 110], ['height', 100, 230], ['weight', 25, 300], ['waist', 40, 200]].map(([k, a, z]) => '<label><span>' + esc(t(k)) + '</span><input type="number" inputmode="decimal" min="' + a + '" max="' + z + '" name="' + k + '" value="' + esc(p[k] || '') + '"></label>').join('') + '</div>';
        if (i === 2) b = '<h2>' + esc(t('q3')) + '</h2><p class="co-sub">' + esc(t('q3s')) + '</p><div class="co-grid">' + C().EQUIP.map(k => chip('eq" data-v="' + k, k === 'none' ? !p.equip.length : p.equip.indexOf(k) >= 0, t('e_' + k))).join('') + '</div>';
        if (i === 3) b = '<h2>' + esc(t('q4')) + '</h2><p class="co-sub">' + esc(t('q4s')) + '</p><div class="co-grid">' + C().LIMITS.concat(['none']).map(k => chip('lim" data-v="' + k, k === 'none' ? !p.limits.length : p.limits.indexOf(k) >= 0, t('l_' + k))).join('') + '</div>';
        if (i === 4) { const m = p.mode || C().defaultMode(p.goal); b = '<h2>' + esc(t('q5')) + '</h2><div class="co-list">' + chip('mode" data-v="daily', m === 'daily', t('mDaily'), t('mDailyS')) + chip('mode" data-v="split', m === 'split', t('mSplit'), t('mSplitS')) + '</div>'; }
        if (i === 5) b = '<h2>' + esc(t('q6')) + '</h2><p class="co-disc">' + esc(t('disc')) + '</p>';
        ov(xBtn(i > 0) + dots + '<div class="co-pg">' + b + '</div><div class="co-foot">' +
            (i === 3 ? '<button type="button" class="co-b2" data-coach="obnext">' + esc(t('skip')) + '</button>' : '') + '<button type="button" class="co-b1" data-coach="obnext">' + esc(i === 5 ? t('ok') : t('next')) + '</button></div>', 'co-onb');
    }
    function obRead() { if (!OV || OB.i !== 1) return; OV.querySelectorAll('.co-form input').forEach(n => { OB.p[n.name] = n.value ? +n.value : ''; }); }

    /* ---------- baseline tests (day 1, then every 30 days) ---------- */
    let TS = null;
    function tests(after) {
        const lim = (ST.profile && ST.profile.limits) || [], wc = lim.indexOf('wheelchair') >= 0, kn = lim.indexOf('knees') >= 0;
        TS = { i: 0, r: {}, list: ['intro'].concat(wc || kn ? [] : ['floor'], wc ? [] : ['balance', 'sts', 'walk'], ['results']), after: after || null, hands: 0, wob: 0 };
        tsPaint();
    }
    function tsBar(k, v, old) { return '<div class="co-bar"><span>' + esc(t(k)) + '</span><i><b style="width:' + (v == null ? 0 : v) + '%"></b>' + (old != null ? '<em style="width:' + old + '%"></em>' : '') + '</i><small>' + (v == null ? '–' : v) + '</small></div>'; }
    function tsPaint() {
        const k = TS.list[TS.i]; clearInterval(TS.clk); let b = '';
        if (k === 'intro') b = '<div class="co-art">' + ART.check() + '</div><h2>' + esc(t('tIntro')) + '</h2><p class="co-sub">' + esc(t('tIntroS')) + '</p><div class="co-foot co-col"><button type="button" class="co-b1" data-coach="tnext">' + esc(t('tGo')) + '</button><button type="button" class="co-b2" data-coach="tpick">' + esc(t('tPick')) + '</button></div>';
        if (k === 'floor') { const sc = C().floorScore(TS.hands, TS.wob); b = '<div class="co-demo" aria-hidden="true">' + DEMO + '</div><h2>' + esc(t('tFloor')) + '</h2><p class="co-sub">' + esc(t('tFloorS')) + '</p>' +
            stepper('hands', TS.hands) + stepper('wob', TS.wob, 'wobbles') + '<p class="co-score">' + esc(t('score')) + ' <b>' + sc + '</b> / 10</p><div class="co-foot"><button type="button" class="co-b1" data-coach="tnext">' + esc(t('next')) + '</button></div>'; }
        if (k === 'balance') { const side = TS.r.balL == null ? 'L' : 'R', run = TS.run; b = '<h2>' + esc(t('tBal')) + '</h2><p class="co-sub">' + esc(t('tBalS')) + '</p><p class="co-leg">' + esc(t(side === 'L' ? 'leftLeg' : 'rightLeg')) + '</p>' +
            '<div class="co-big" id="coBig">' + (run ? '0' : '10') + '<small>s</small></div><div class="co-foot co-col">' + (run ? '<button type="button" class="co-b1 co-red" data-coach="footdown">' + esc(t('footDown')) + '</button>' : '<button type="button" class="co-b1" data-coach="balgo">' + esc(t('go')) + '</button>') + '</div>'; }
        if (k === 'sts') b = '<h2>' + esc(t('tSts')) + '</h2><p class="co-sub">' + esc(t('tStsS')) + '</p><div class="co-big" id="coBig">' + (TS.run ? '30' : '30') + '<small>s</small></div>' +
            (TS.run ? '<button type="button" class="co-tap" data-coach="stood"><b id="coCnt">' + (TS.cnt || 0) + '</b><span>' + esc(t('stood')) + '</span></button>' : '<div class="co-foot"><button type="button" class="co-b1" data-coach="stsgo">' + esc(t('go')) + '</button></div>');
        if (k === 'walk') b = '<h2>' + esc(t('tWalk')) + '</h2><p class="co-sub">' + esc(t('tWalkS')) + '</p><div class="co-big" id="coBig">' + (TS.walkEnd ? '0:00' : '3:00') + '</div>' +
            (TS.walkEnd ? '<label class="co-form1"><span>' + esc(t('steps')) + '</span><input type="number" inputmode="numeric" id="coSteps" value="' + (TS.stepsN || 0) + '"></label><p class="co-sub">' + esc(t(TS.stepsN ? 'stepsFix' : 'stepsNone')) + '</p><div class="co-foot"><button type="button" class="co-b1" data-coach="tnext">' + esc(t('next')) + '</button></div>'
                : TS.run ? '<p class="co-score">' + esc(t('steps')) + ' <b id="coCnt">' + (TS.stepsN || 0) + '</b></p><p class="co-sub" id="coMot" hidden>' + esc(t('stepsSelf')) + '</p>' : '<div class="co-foot"><button type="button" class="co-b1" data-coach="walkgo">' + esc(t('go')) + '</button></div>');
        if (k === 'results') {
            const age = (ST.profile || {}).age, s = C().testScores(TS.r, age), prev = ST.tests.length ? C().testScores(ST.tests[ST.tests.length - 1], age) : null; TS.sc = s;
            if (!TS.lvl) TS.lvl = s.level;
            b = '<h2>' + esc(t('results')) + '</h2>' + (prev ? '<p class="co-sub co-legend"><i class="old"></i>' + esc(t('before')) + ' <i></i>' + esc(t('after')) + '</p>' : '') + '<div class="co-bars">' + [['bStrength', 'strength'], ['bFloor', 'floor'], ['bBalance', 'balance'], ['bCardio', 'cardio']].map(([n, kk]) => tsBar(n, s.bars[kk], prev ? prev.bars[kk] : null)).join('') + '</div>' +
                '<p class="co-q">' + esc(t('level')) + '</p><div class="co-lv">' + [1, 2, 3].map(l => '<button type="button" class="co-ch' + (TS.lvl === l ? ' on' : '') + '" data-coach="tlvl" data-v="' + l + '" aria-pressed="' + (TS.lvl === l) + '"><b>' + l + '</b><small>' + esc(t('lv' + l)) + '</small></button>').join('') + '</div><p class="co-sub">' + esc(t('levelS')) + '</p>' +
                '<div class="co-foot co-col"><button type="button" class="co-b1" data-coach="tsave" data-go="1">' + esc(t('goSession')) + '</button><button type="button" class="co-b2" data-coach="tsave">' + esc(t('later')) + '</button></div>';
        }
        ov(xBtn() + '<div class="co-pg">' + b + '</div>', 'co-test');
    }
    function stepper(k, v, lbl) { return '<div class="co-stp"><span>' + esc(t(lbl || k)) + '</span><button type="button" data-coach="stp" data-k="' + k + '" data-d="-1" aria-label="−">−</button><b>' + v + '</b><button type="button" data-coach="stp" data-k="' + k + '" data-d="1" aria-label="+">+</button></div>'; }
    function tsNext() {
        const k = TS.list[TS.i];
        if (k === 'floor') TS.r.floor = C().floorScore(TS.hands, TS.wob);
        if (k === 'walk') { const n = D.getElementById('coSteps'); TS.r.steps = Math.max(0, +(n && n.value) || 0); stopMotion(); }
        TS.i++; TS.run = false; tsPaint();
    }
    function balGo() {
        TS.run = true; TS.t0 = Date.now(); tsPaint(); say(t('go'), true);
        TS.clk = setInterval(() => { const s = Math.min(10, (Date.now() - TS.t0) / 1000), el = D.getElementById('coBig'); if (el) el.innerHTML = Math.floor(s) + '<small>s</small>'; if (s >= 7 && s < 10 && Math.floor(s) !== TS.lastS) { TS.lastS = Math.floor(s); say(num(10 - TS.lastS)); } if (s >= 10) balEnd(true); }, 100);
    }
    function balEnd(pass) {
        clearInterval(TS.clk); const s = Math.min(10, Math.round((Date.now() - TS.t0) / 100) / 10), side = TS.r.balL == null ? 'L' : 'R';
        TS.r['bal' + side] = !!pass; TS.r['bal' + side + 's'] = pass ? 10 : s; TS.run = false; TS.lastS = -1; if (pass) say(t('passed'));
        if (side === 'R') { TS.i++; } tsPaint();
    }
    function stsGo() {
        TS.run = true; TS.cnt = 0; TS.t0 = Date.now(); tsPaint(); say(t('go'), true);
        TS.clk = setInterval(() => { const left = Math.max(0, 30 - (Date.now() - TS.t0) / 1000), el = D.getElementById('coBig'); if (el) el.innerHTML = Math.ceil(left) + '<small>s</small>';
            if (left <= 3 && left > 0 && Math.ceil(left) !== TS.lastS) { TS.lastS = Math.ceil(left); say(num(TS.lastS)); }
            if (left <= 0) { clearInterval(TS.clk); TS.r.sts = TS.cnt; TS.run = false; say(t('done')); TS.i++; tsPaint(); } }, 100);
    }
    /* steps from the phone's motion sensor (peaks of the acceleration), when the phone allows it */
    let MOT = null;
    function startMotion() {
        const on = () => { let last = 0, avg = 9.8, up = false; MOT = e => { const a = e.accelerationIncludingGravity; if (!a || (a.x == null && a.y == null && a.z == null)) return; if (TS) TS.motOk = true; const m = Math.sqrt((a.x || 0) ** 2 + (a.y || 0) ** 2 + (a.z || 0) ** 2); avg = avg * 0.9 + m * 0.1; const now = Date.now();
            if (!up && m > avg + 1.6 && now - last > 280) { up = true; last = now; TS.stepsN = (TS.stepsN || 0) + 1; const c = D.getElementById('coCnt'); if (c) c.textContent = TS.stepsN; } else if (up && m < avg) up = false; };
            W.addEventListener('devicemotion', MOT); };
        try { if (W.DeviceMotionEvent && typeof W.DeviceMotionEvent.requestPermission === 'function') W.DeviceMotionEvent.requestPermission().then(r => { if (r === 'granted') on(); }).catch(() => { }); else on(); } catch (e) { }   /* 24 Dec 2026: listen wherever the phone does not ask first; a phone that sends nothing is told to the person (stepsSelf) */
    }
    function stopMotion() { if (MOT) { W.removeEventListener('devicemotion', MOT); MOT = null; } }
    function walkGo() {
        TS.run = true; TS.stepsN = 0; TS.motOk = false; TS.t0 = Date.now(); startMotion(); tsPaint(); say(t('pBrisk'), true);
        TS.clk = setInterval(() => { const left = Math.max(0, 180 - (Date.now() - TS.t0) / 1000), el = D.getElementById('coBig');
            /* 24 Dec 2026 ("the step tracker ... hasn't even worked"): after 5 seconds without one reading from the motion sensor the page says so, instead of showing a 0 that never moves */
            { const mo = D.getElementById('coMot'); if (mo) mo.hidden = TS.motOk || left > 175; } if (el) el.textContent = Math.floor(left / 60) + ':' + ('0' + Math.floor(left % 60)).slice(-2);
            if (left <= 3 && left > 0 && Math.ceil(left) !== TS.lastS) { TS.lastS = Math.ceil(left); say(num(TS.lastS)); }
            if (left <= 0) { clearInterval(TS.clk); stopMotion(); TS.walkEnd = true; TS.run = false; say(t('done')); tsPaint(); } }, 250);
    }
    function tsSave(go) {
        const s = TS.sc || C().testScores(TS.r, (ST.profile || {}).age);
        if (Object.keys(TS.r).length) ST.tests.push(Object.assign({ at: Date.now() }, TS.r, { bars: s.bars }));
        ST.profile.level = TS.lvl || s.level; save();
        const after = TS.after; TS = null;
        if (go) return play(); if (after) return after(); ovClose();
    }

    /* ---------- the station art (the gym's own pictures, plus a wall) ---------- */
    const ART = {
        wall: () => '<svg class="gy-svg" viewBox="0 0 100 100" aria-hidden="true"><rect x="10" y="12" width="80" height="76" rx="6" fill="#0c3440"/>' + [0, 1, 2, 3, 4].map(r => [0, 1, 2].map(c => '<rect x="' + (13 + c * 26 - (r % 2 ? 13 : 0)) + '" y="' + (15 + r * 14.6) + '" width="24" height="12" rx="2" fill="#1b5d66"/>').join('')).join('') + '<rect x="10" y="12" width="80" height="76" rx="6" fill="none" stroke="#5eead4" stroke-width="2"/></svg>',
        check: () => '<svg class="gy-svg" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="40" fill="rgba(94,234,212,.16)" stroke="#5eead4" stroke-width="4"/><path d="M30 52l14 14 26-30" fill="none" stroke="#5eead4" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    };
    /* 30 Dec 2026: three real poses (standing, half way, sitting on the floor) instead of one body squashed flat */
    const DEMO = '<svg viewBox="0 0 120 90" class="co-demo-svg" fill="none" stroke="#5eead4" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><g class="co-fig co-p1"><circle cx="56" cy="13" r="7" fill="#5eead4" stroke="none"/><path d="M56 25v27M56 52l1 28h6M56 30l5 18"/></g><g class="co-fig co-p2"><circle cx="62" cy="28" r="7" fill="#5eead4" stroke="none"/><path d="M59 39 47 58M47 58l19 3-6 19h7M58 43l18 4"/></g><g class="co-fig co-p3"><circle cx="46" cy="34" r="7" fill="#5eead4" stroke="none"/><path d="M45 46l-1 32M44 78l20-18 9 20h7M45 52l18 10"/></g><path d="M10 84h100" stroke="rgba(255,255,255,.4)" stroke-width="3"/></svg>';

    /* ---------- the body (our own look: a glass figure with a gold glow; front and back) ---------- */
    const FRONT = [['shoulders', 'e', 28, 46, 7, 6], ['shoulders', 'e', 72, 46, 7, 6], ['chest', 'e', 41, 56, 9, 7], ['chest', 'e', 59, 56, 9, 7], ['biceps', 'e', 21, 68, 4.5, 9], ['biceps', 'e', 79, 68, 4.5, 9], ['core', 'r', 44, 66, 12, 34], ['obliques', 'e', 35.5, 84, 3.6, 11], ['obliques', 'e', 64.5, 84, 3.6, 11],
        ['hip_flexors', 'e', 42, 108, 4, 5], ['hip_flexors', 'e', 58, 108, 4, 5], ['abductors', 'e', 32, 121, 3, 8], ['abductors', 'e', 68, 121, 3, 8], ['adductors', 'e', 46.5, 133, 2.8, 12], ['adductors', 'e', 53.5, 133, 2.8, 12], ['quads', 'e', 39, 142, 6.5, 19], ['quads', 'e', 61, 142, 6.5, 19], ['tibialis', 'e', 39.5, 184, 3.2, 14], ['tibialis', 'e', 60.5, 184, 3.2, 14]];
    const BACK = [['shoulders', 'e', 28, 46, 7, 6], ['shoulders', 'e', 72, 46, 7, 6], ['upper_back', 'e', 50, 50, 15, 8], ['lats', 'e', 38, 72, 6, 14], ['lats', 'e', 62, 72, 6, 14], ['triceps', 'e', 21, 68, 4.5, 9], ['triceps', 'e', 79, 68, 4.5, 9], ['lower_back', 'e', 50, 94, 7.5, 8],
        ['glutes', 'e', 42, 116, 8, 8], ['glutes', 'e', 58, 116, 8, 8], ['hamstrings', 'e', 40, 146, 6, 18], ['hamstrings', 'e', 60, 146, 6, 18], ['calves', 'e', 40, 182, 5, 12], ['calves', 'e', 60, 182, 5, 12]];
    function figure(parts, cls, sh) {
        const f = sh ? sh.fat : 1, m = sh ? sh.muscle : 1, tw = 20 * f, hw = 17 * Math.max(0.95, f * 0.95);
        const sil = '<g class="co-sil"><circle cx="50" cy="18" r="10.5"/><rect x="45.5" y="27" width="9" height="8" rx="3"/>' +
            '<path d="M' + (50 - 24) + ' 40 Q50 34 ' + (50 + 24) + ' 40 L' + (50 + tw) + ' 98 Q' + (50 + hw + 2) + ' 112 ' + (50 + hw) + ' 124 L' + (50 - hw) + ' 124 Q' + (50 - hw - 2) + ' 112 ' + (50 - tw) + ' 98 Z"/>' +
            '<rect x="15.5" y="42" width="10" height="42" rx="5"/><rect x="74.5" y="42" width="10" height="42" rx="5"/><rect x="16.5" y="82" width="8" height="34" rx="4"/><rect x="75.5" y="82" width="8" height="34" rx="4"/>' +
            '<rect x="' + (50 - hw) + '" y="118" width="' + (hw - 1.5) + '" height="52" rx="7"/><rect x="51.5" y="118" width="' + (hw - 1.5) + '" height="52" rx="7"/><rect x="34" y="168" width="12" height="40" rx="5"/><rect x="54" y="168" width="12" height="40" rx="5"/></g>';
        const ms = parts.map(([k, sh2, x, y, a, b]) => sh2 === 'r' ? '<rect class="m" data-m="' + k + '" x="' + x + '" y="' + y + '" width="' + a + '" height="' + b + '" rx="4" style="transform:scale(' + m + ')"/>' : '<ellipse class="m" data-m="' + k + '" cx="' + x + '" cy="' + y + '" rx="' + a + '" ry="' + b + '" style="transform:scale(' + m + ')"/>').join('');
        return '<svg class="co-fig2 ' + cls + '" viewBox="0 0 100 216" aria-hidden="true">' + sil + ms + '</svg>';
    }
    function avatarHTML(opt) {
        opt = opt || {}; const sh = ST.shape;
        return '<div class="co-av' + (opt.big ? ' big' : '') + '" role="img" aria-label="' + esc(t('sim')) + '"><div class="co-avs">' + figure(FRONT, 'front', sh) + figure(BACK, 'back', sh) + '</div><span class="co-simt">' + esc(t('sim')) + '</span></div>';
    }
    function mapMuscles(root, week) { if (!root) return; root.querySelectorAll('.m').forEach(e => { const k = e.getAttribute('data-m'); e.setAttribute('data-c', C().setColor(week[k] || 0)); }); }

    /* ---------- the session plays in the gym's own player (30 Nov 2026, evening). Emmanuel: "what you made is ... so confusing. We
       already had a good one where we could actually see our coach basically doing the things ... just use what we already have ...
       the stick man ... We don't even have to read. We don't have to listen. We can just look ... and do the stuff ... if the people
       want to, they can do each one separately or the whole set ... If I update the muscle man, it updates for all of them". So the
       routine becomes the Move player's own timeline (MOVE.play): the same stick figure shows every move (its "figure" in
       coach-library.json names a move of index.html MOVES), the same timer, voice, pause, skip, +5, saving and XP. Start my day plays
       the whole routine; the part buttons under it play one station on its own. ---------- */
    const REST_OF = { bed: 'rest_bed', seat: 'rest_seat' };
    function figBase(id) { try { const M = W.LowiFig && W.LowiFig.MOVES, m = M && M[id]; return (m && m.base) || 'stand'; } catch (e) { return 'stand'; } }
    function figOf(id) { const e = X(id), f = e && e.figure, M = W.LowiFig && W.LowiFig.MOVES; return f && (!M || M[f]) ? f : 'rest_stand'; }
    function doseLine(st) {
        const parts = [];
        if (st.type === 'walk') return '';
        if (st.hold) parts.push(st.hold + ' s'); else if (st.target) parts.push(st.target + ' ' + t('reps'));
        if (st.dose && st.dose.down) parts.push(st.dose.down + ' s ↓');
        if (st.weight) parts.push(st.weight + ' ' + t('kg'));
        return parts.join(' · ');
    }
    /* one station's steps, or all of them, as the player's blocks: every set (and side) a block the figure shows, short rests between */
    function blocks(steps) {
        const B = [];
        steps.forEach((st, si) => {
            const nm = exName(st.id).split(/,| \(/)[0], cue = exCue(st.id), fig = figOf(st.id), base = figBase(fig), rest = REST_OF[base] || 'rest_stand', dl = doseLine(st);
            if (si) B.push({ type: 'rest', move: rest, dur: 8, n: nm, cue: (dl ? dl + '. ' : '') + cue });   /* get into place: the next move's name while resting */
            if (st.type === 'walk') { (st.phases || []).forEach(p => { if (p.insert) { const h = X(p.insert); if (h && C().can(h, ST.profile)) B.push({ type: 'work', move: figOf(p.insert), dur: 25, n: exName(p.insert), cue: exCue(p.insert), cid: p.insert }); }
                else B.push({ type: 'work', move: p.figure || (p.pace === 'brisk' ? 'walk_brisk' : 'walk_easy'), dur: p.s, n: st.id === 'bike_block' ? t(p.pace === 'brisk' ? 'bBrisk' : 'bEasy') : p.pace === 'brisk' ? t('pBrisk').split('.')[0] : t('pEasy'), cue: cue, cid: st.id }); }); return; }
            const one = st.hold ? st.hold : Math.max(1, st.target) * st.tempo;
            for (let set = 1; set <= st.sets; set++) {
                for (let side = 1; side <= st.sides; side++) {
                    const tag = [st.sets > 1 ? t('set', { a: set, b: st.sets }) : '', st.sides > 1 ? (side === 1 ? t('sideL') : t('sideR')) : ''].filter(Boolean).join(' · ');
                    B.push({ type: 'work', move: fig, dur: Math.round(one), n: nm + (tag ? ' · ' + tag : ''), cue: (dl ? dl + '. ' : '') + cue, cid: st.id, set, w: st.weight || 0, reps: st.hold ? 0 : st.target });
                    if (side < st.sides) B.push({ type: 'rest', move: rest, dur: 4, n: t('switchS'), cue: cue });
                }
                if (set < st.sets) B.push({ type: 'rest', move: rest, dur: st.rest || 20, n: t('rest'), cue: '' });
            }
        });
        return B;
    }
    const PARTS = [['bed', ['bed']], ['mobility', ['mobility', 'warmup']], ['chair', ['chair']], ['wall', ['wall', 'optional', 'cooldown']], ['weights', ['day_a', 'day_b']], ['walk', ['walk', 'finisher']]];
    function partSteps(s, k) { const bl = (PARTS.find(p => p[0] === k) || [k, [k]])[1]; return s.steps.filter(st => bl.indexOf(st.block) >= 0); }
    function partsOf(s) { return PARTS.filter(p => partSteps(s, p[0]).length).map(p => p[0]); }
    function play(part) {
        if (!LIB) { libLoad().then(l => { if (l) play(part); else toast(t('noLib')); }); return; }
        const s = today(); if (!s || !s.steps.length) return;
        const steps = part ? partSteps(s, part) : s.steps; if (!steps.length) return;
        if (!W.MOVE || !W.MOVE.play) { toast(t('noLib')); return; }
        ovClose();
        const B = blocks(steps), name = part ? t('part_' + part) : t('start');
        W.MOVE.play({ blocks: B }, name, r => played(s, steps, B, r, !part));
    }
    /* what was done (the blocks that ran) -> the coach's records: sets per muscle, progression, the next A/B day, the shape */
    function played(s, steps, B, r, whole) {
        const ran = B.filter(b => b.type === 'work' && b.cid && b.start + b.dur <= (r.elapsed || 0) + 1);
        const by = {}; ran.forEach(b => { if (b.set == null) return; (by[b.cid] = by[b.cid] || {}); by[b.cid][b.set] = { reps: b.reps || 0, w: b.w || 0, rating: 'right' }; });
        const items = Object.keys(by).map(id => ({ id, sets: Object.keys(by[id]).map(k => by[id][k]) }));
        items.forEach(it => { const st = steps.find(x => x.id === it.id); if (st && st.type === 'strength') { const prev = ST.prog[it.id] || {}, np = C().progress(prev, st, it.sets); np.best = Math.max(+prev.best || 0, it.sets.reduce((m, x) => Math.max(m, (x.w || 0) * 100 + (x.reps || 0)), 0)); ST.prog[it.id] = np; } });
        if (items.length) { ST.sessions.push({ at: Date.now(), day: C().dayNumber(), kind: s.kind, level: s.level, dur: Math.round(r.moved || 0), items }); if (ST.sessions.length > 400) ST.sessions = ST.sessions.slice(-400); }
        const total = B.reduce((a, b) => a + b.dur, 0);
        if (whole && s.kind !== 'daily' && (r.complete || (r.elapsed || 0) >= total * 0.5)) ST.splitNext = s.kind === 'A' ? 'B' : 'A';   /* a missed day continues */
        if (C().suggestLevel(ST.sessions, (ST.profile || {}).level) && !(ST.lvlAsk && Date.now() - ST.lvlAsk < 7 * 864e5)) ST.lvlDue = true;
        ST.shape = C().shape(ST.profile || {}, C().weekSets(LIB, ST.sessions), ST.shape); save();
    }

    /* ---------- my body: the week's muscle map, the shape (simulation), the monthly photo, the checks ---------- */
    function bodyScreen() {
        if (!LIB) { libLoad().then(l => { if (l) bodyScreen(); }); return; }
        const wk = C().weekSets(LIB, ST.sessions), any = Object.keys(wk).some(k => wk[k] > 0); ST.shape = C().shape(ST.profile || {}, wk, ST.shape); save();
        const ph = (ST.photos || [])[ST.photos.length - 1], due = !ph || Date.now() - ph.at > 30 * 864e5, last = ST.tests[ST.tests.length - 1];
        ov(xBtn() + '<div class="co-pg"><h2>' + esc(t('body')) + '</h2><h3>' + esc(t('week')) + '</h3><p class="co-sub">' + esc(any ? t('weekS') : t('noWeek')) + '</p>' + avatarHTML({ big: true }) +
            '<div class="co-legend2">' + [['gray', 'cGray'], ['light', 'cLight'], ['gold', 'cGold'], ['red', 'cRed']].map(([c, k]) => '<span><i data-c="' + c + '"></i>' + esc(t(k)) + '</span>').join('') + '</div>' +
            '<h3>' + esc(t('shapeT')) + '</h3><p class="co-sub"><b>' + esc(t('sim')) + '.</b> ' + esc(t('simS')) + '</p>' +
            '<div class="co-photo">' + (ph ? '<img alt="' + esc(t('photo')) + '" src="' + ph.img + '">' : '') + '<div class="co-avmini">' + avatarHTML() + '</div></div>' +
            (due ? '<label class="co-b2 co-file">' + esc(t('photoAdd')) + '<input type="file" accept="image/*" id="coPhoto" hidden></label>' : '') +
            '<h3>' + esc(t('checks')) + '</h3>' + (last ? '<div class="co-bars">' + [['bStrength', 'strength'], ['bFloor', 'floor'], ['bBalance', 'balance'], ['bCardio', 'cardio']].map(([n, k]) => tsBar(n, (last.bars || {})[k], ST.tests.length > 1 ? (ST.tests[0].bars || {})[k] : null)).join('') + '</div><p class="co-sub">' + esc(new Date(last.at).toLocaleDateString()) + '</p>' : '') +
            '<div class="co-foot co-col"><button type="button" class="co-b2" data-coach="retest">' + esc(t('redo')) + '</button></div></div>', 'co-bodyv');
        mapMuscles(OV.querySelector('.co-av.big'), wk);
        const f = D.getElementById('coPhoto'); if (f) f.onchange = () => { const file = f.files && f.files[0]; if (!file) return; const im = new Image(); im.onload = () => { const c = D.createElement('canvas'), s = 420 / Math.max(im.naturalWidth, im.naturalHeight); c.width = Math.round(im.naturalWidth * s); c.height = Math.round(im.naturalHeight * s); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); ST.photos = (ST.photos || []).concat([{ at: Date.now(), img: c.toDataURL('image/jpeg', 0.7) }]).slice(-6); save(); URL.revokeObjectURL(im.src); bodyScreen(); }; im.src = URL.createObjectURL(file); };
    }

    /* ---------- settings ---------- */
    function settings() {
        const p = ST.profile; if (!p) return onboard();
        ov(xBtn() + '<div class="co-pg"><h2>' + esc(t('sTitle')) + '</h2>' +
            '<h3>' + esc(t('mode')) + '</h3><div class="co-lv">' + chip('smode" data-v="daily', p.mode !== 'split', t('mDaily')) + chip('smode" data-v="split', p.mode === 'split', t('mSplit')) + '</div>' +
            '<h3>' + esc(t('level')) + '</h3><div class="co-lv">' + [1, 2, 3].map(l => chip('slvl" data-v="' + l, (+p.level || 1) === l, String(l), t('lv' + l))).join('') + '</div>' +
            '<h3>' + esc(t('goal')) + '</h3><div class="co-lv">' + [['healthy', 'gHealthy'], ['lean', 'gLean'], ['muscle', 'gMuscle']].map(([k, n]) => chip('sgoal" data-v="' + k, p.goal === k, t(n))).join('') + '</div>' +
            '<h3>' + esc(t('equip')) + '</h3><div class="co-grid">' + C().EQUIP.filter(k => k !== 'none').map(k => chip('seq" data-v="' + k, (p.equip || []).indexOf(k) >= 0, t('e_' + k))).join('') + '</div>' +
            '<h3>' + esc(t('limits')) + '</h3><div class="co-grid">' + C().LIMITS.map(k => chip('slim" data-v="' + k, (p.limits || []).indexOf(k) >= 0, t('l_' + k))).join('') + '</div>' +
            '<h3>' + esc(t('opt')) + '</h3><div class="co-list">' + chip('scool', !!p.cooldown, t('cool')) + chip('shang', !!p.hang, t('hang')) + '</div>' +
            '<h3>' + esc(t('voice')) + '</h3><div class="co-lv">' + chip('svoice" data-v="1', ST.voice, t('on')) + chip('svoice" data-v="0', !ST.voice, t('off')) + '</div>' +
            '<h3>' + esc(t('q2')) + '</h3><div class="co-form">' + ['age', 'height', 'weight', 'waist'].map(k => '<label><span>' + esc(t(k)) + '</span><input type="number" inputmode="decimal" name="' + k + '" value="' + esc(p[k] || '') + '"></label>').join('') + '</div>' +
            '<h3>' + esc(t('safety')) + '</h3><p class="co-disc">' + esc(t('disc')) + '</p>' +
            '<div class="co-foot co-col"><button type="button" class="co-b2" data-coach="retest">' + esc(t('redo')) + '</button><button type="button" class="co-b1" data-coach="ssave">' + esc(t('save')) + '</button></div></div>', 'co-set');
    }
    function toggleIn(arr, v) { const i = arr.indexOf(v); if (i >= 0) arr.splice(i, 1); else arr.push(v); return arr; }
    function toast(m) { try { if (W.toast) W.toast(m); } catch (e) { } }

    /* ---------- Start my day: the first time setup and the checks, then (and every day after) straight into the session ---------- */
    function start() {
        if (!C()) return;
        if (!ST.profile || !ST.profile.agreed) return onboard();
        if (!LIB) { libLoad().then(l => { if (l) start(); else toast(t('noLib')); }); return; }
        if (!ST.tests.length && !ST.profile.testSkip) return tests();
        if (C().retestDue(ST.tests) && !(ST.retestLater && Date.now() - ST.retestLater < 3 * 864e5)) {
            return ov(xBtn() + '<div class="co-pg"><div class="co-art">' + ART.check() + '</div><h2>' + esc(t('retest')) + '</h2><p class="co-sub">' + esc(t('retestS')) + '</p><div class="co-foot co-col"><button type="button" class="co-b1" data-coach="retest">' + esc(t('doIt')) + '</button><button type="button" class="co-b2" data-coach="retlater">' + esc(t('later')) + '</button></div></div>', 'co-test');
        }
        play();
    }

    D.addEventListener('click', e => {
        const b = e.target.closest && e.target.closest('[data-coach]'); if (!b) return;
        const a = b.getAttribute('data-coach'), v = b.getAttribute('data-v');
        if (a === 'start') return start();
        if (a === 'body') return bodyScreen();
        if (a === 'settings') return settings();
        if (a === 'close') return ovClose();
        /* onboarding */
        if (OB && OV && OV.classList.contains('co-onb')) {
            if (a === 'goal') { OB.p.goal = v; OB.p.mode = ''; return obPaint(); }
            if (a === 'eq') { if (v === 'none') OB.p.equip = []; else toggleIn(OB.p.equip, v); return obPaint(); }
            if (a === 'lim') { if (v === 'none') OB.p.limits = []; else toggleIn(OB.p.limits, v); return obPaint(); }
            if (a === 'mode') { OB.p.mode = v; return obPaint(); }
            if (a === 'obback') { obRead(); OB.i = Math.max(0, OB.i - 1); return obPaint(); }
            if (a === 'obnext') {
                obRead();
                if (OB.i === 1 && !(+OB.p.age > 0)) { const n = OV.querySelector('[name=age]'); if (n) n.focus(); return; }
                if (OB.i < 5) { OB.i++; return obPaint(); }
                const p = OB.p; p.mode = p.mode || C().defaultMode(p.goal); p.agreed = Date.now(); p.level = p.level || 1; ST.profile = p; OB = null; save(); refreshGym();
                return ST.tests.length ? play() : tests();
            }
        }
        /* checks */
        if (TS) {
            if (a === 'tnext') return tsNext();
            if (a === 'tpick') { TS.i = TS.list.indexOf('results'); TS.r = {}; return tsPaint(); }
            if (a === 'stp') { const k = b.getAttribute('data-k'), d = +b.getAttribute('data-d'); if (k === 'hands') TS.hands = Math.max(0, Math.min(8, TS.hands + d)); else TS.wob = Math.max(0, Math.min(8, TS.wob + d)); return tsPaint(); }
            if (a === 'balgo') return balGo();
            if (a === 'footdown') return balEnd(false);
            if (a === 'stsgo') return stsGo();
            if (a === 'stood') { TS.cnt = (TS.cnt || 0) + 1; const c = D.getElementById('coCnt'); if (c) c.textContent = TS.cnt; try { navigator.vibrate && navigator.vibrate(15); } catch (x) { } return; }
            if (a === 'walkgo') return walkGo();
            if (a === 'tlvl') { TS.lvl = +v; return tsPaint(); }
            if (a === 'tsave') { if (!Object.keys(TS.r).length && ST.profile) ST.profile.testSkip = Date.now(); return tsSave(!!b.getAttribute('data-go')); }
        }
        if (a === 'retest') return tests(() => play());
        if (a === 'retlater') { ST.retestLater = Date.now(); save(); return play(); }
        if (a === 'part') return play(v);
        if (a === 'lvyes') { ST.profile.level = Math.min(3, (+ST.profile.level || 1) + 1); ST.lvlAsk = Date.now(); ST.lvlDue = false; save(); refreshGym(); return; }
        if (a === 'lvno') { ST.lvlAsk = Date.now(); ST.lvlDue = false; save(); refreshGym(); return; }
        /* settings */
        if (OV && OV.classList.contains('co-set')) {
            const p = ST.profile;
            if (a === 'smode') p.mode = v; if (a === 'slvl') p.level = +v; if (a === 'sgoal') p.goal = v; if (a === 'seq') p.equip = toggleIn(p.equip || [], v); if (a === 'slim') p.limits = toggleIn(p.limits || [], v);
            if (a === 'scool') p.cooldown = !p.cooldown; if (a === 'shang') p.hang = !p.hang; if (a === 'svoice') ST.voice = v === '1';
            if (a === 'ssave') { OV.querySelectorAll('.co-form input').forEach(n => { p[n.name] = n.value ? +n.value : ''; }); save(); return ovClose(); }
            if (/^s(mode|lvl|goal|eq|lim|cool|hang|voice)$/.test(a)) { const keep = {}; OV.querySelectorAll('.co-form input').forEach(n => { keep[n.name] = n.value; }); save(); settings(); OV.querySelectorAll('.co-form input').forEach(n => { if (keep[n.name] != null) n.value = keep[n.name]; }); }
        }
    });
    /* 24 Dec 2026: Escape (and the browser's Back key on a keyboard) is one step: inside the questions it goes to the question before,
       else it closes this page, and it never reaches the room under it (capture + stop: the room's own Escape would close the room too) */
    D.addEventListener('keydown', e => { if (e.key !== 'Escape' || !OV) return; e.preventDefault(); e.stopImmediatePropagation(); if (OB && OV.classList.contains('co-onb') && OB.i > 0) { obRead(); OB.i--; obPaint(); } else ovClose(); }, true);

    W.LowiCoach = { heroHTML, front, goal, start, play, body: bodyScreen, settings, today, _blocks: blocks, _state: () => ST, _lib: () => LIB, _reload: () => { ST = load(); }, _T: T };
})(typeof window !== 'undefined' ? window : null, typeof document !== 'undefined' ? document : null);
