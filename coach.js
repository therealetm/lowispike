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
        daily: ['Daily', 'Täglich', 'Diario'], dayA: ['Day A · Legs', 'Tag A · Beine', 'Día A · Piernas'], dayB: ['Day B · Upper body', 'Tag B · Oberkörper', 'Día B · Tren superior'], min: ['min', 'Min', 'min'],
        body: ['My body', 'Mein Körper', 'Mi cuerpo'], settings: ['Coach', 'Coach', 'Coach'], next: ['Next', 'Weiter', 'Siguiente'], back: ['Back', 'Zurück', 'Atrás'], close: ['Close', 'Schließen', 'Cerrar'], skip: ['Skip', 'Überspringen', 'Saltar'],
        q1: ['What do you want?', 'Was willst du?', '¿Qué quieres?'], gHealthy: ['Healthy', 'Gesund', 'Sano'], gHealthyS: ['Strong, mobile, steady for life', 'Stark, beweglich, sicher fürs Leben', 'Fuerte, ágil y estable de por vida'],
        gLean: ['Lean', 'Schlank', 'Definido'], gLeanS: ['Move more, keep the muscle', 'Mehr Bewegung, Muskeln behalten', 'Moverte más y mantener músculo'], gMuscle: ['Max muscle', 'Maximal Muskeln', 'Máximo músculo'], gMuscleS: ['Build as much muscle as you can', 'So viele Muskeln wie möglich aufbauen', 'Ganar todo el músculo posible'],
        q2: ['About you', 'Über dich', 'Sobre ti'], q2s: ['The moves stay the same, only the dose changes.', 'Die Übungen bleiben gleich, nur die Menge ändert sich.', 'Los ejercicios son los mismos, solo cambia la dosis.'],
        age: ['Age', 'Alter', 'Edad'], height: ['Height (cm)', 'Größe (cm)', 'Altura (cm)'], weight: ['Weight (kg)', 'Gewicht (kg)', 'Peso (kg)'], waist: ['Waist (cm, optional)', 'Taille (cm, freiwillig)', 'Cintura (cm, opcional)'],
        q3: ['What do you have at home?', 'Was hast du zu Hause?', '¿Qué tienes en casa?'], q3s: ['Tap all that apply.', 'Tipp alles an, was passt.', 'Toca todo lo que tengas.'],
        e_none: ['Nothing', 'Nichts', 'Nada'], e_band: ['Resistance band', 'Widerstandsband', 'Banda elástica'], e_dumbbells: ['Dumbbells', 'Hanteln', 'Mancuernas'], e_barbell: ['Barbell', 'Langhantel', 'Barra'], e_treadmill: ['Treadmill', 'Laufband', 'Cinta'],
        q4: ['Anything that limits you?', 'Gibt es etwas, das dich einschränkt?', '¿Algo que te limite?'], q4s: ['Optional. Your session quietly uses moves that suit you.', 'Freiwillig. Deine Einheit nimmt dann still passende Übungen.', 'Opcional. Tu sesión usará en silencio ejercicios que te van.'],
        l_left_arm: ['Left arm', 'Linker Arm', 'Brazo izquierdo'], l_right_arm: ['Right arm', 'Rechter Arm', 'Brazo derecho'], l_legs: ['Legs', 'Beine', 'Piernas'], l_knees: ['Knees', 'Knie', 'Rodillas'], l_lower_back: ['Lower back', 'Unterer Rücken', 'Zona lumbar'], l_balance: ['Balance', 'Gleichgewicht', 'Equilibrio'], l_wheelchair: ['Wheelchair', 'Rollstuhl', 'Silla de ruedas'], l_none: ['None', 'Nichts', 'Nada'],
        q5: ['How do you want to train?', 'Wie willst du trainieren?', '¿Cómo quieres entrenar?'], mDaily: ['Daily', 'Täglich', 'Diario'], mDailyS: ['The same full-body session every day, about 22 min', 'Jeden Tag dieselbe Ganzkörper-Einheit, etwa 22 Min', 'La misma sesión de cuerpo entero cada día, unos 22 min'],
        mSplit: ['Split', 'Split', 'Dividido'], mSplitS: ['Day A legs, Day B upper body, taking turns', 'Tag A Beine, Tag B Oberkörper, im Wechsel', 'Día A piernas, Día B tren superior, alternando'],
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
        steps: ['Steps', 'Schritte', 'Pasos'], stepsFix: ['Counted by the phone. Change it if you counted yourself.', 'Vom Handy gezählt. Ändere es, wenn du selbst gezählt hast.', 'Contados por el móvil. Cámbialo si los contaste tú.'],
        results: ['Your checks', 'Deine Checks', 'Tus pruebas'], bStrength: ['Strength', 'Kraft', 'Fuerza'], bFloor: ['Floor', 'Boden', 'Suelo'], bBalance: ['Balance', 'Gleichgewicht', 'Equilibrio'], bCardio: ['Cardio', 'Ausdauer', 'Cardio'],
        level: ['Level', 'Level', 'Nivel'], levelS: ['Your start. Change it any time.', 'Dein Start. Jederzeit änderbar.', 'Tu inicio. Cámbialo cuando quieras.'], goSession: ['Start today\'s session', 'Heutige Einheit starten', 'Empezar la sesión de hoy'], later: ['Later', 'Später', 'Más tarde'],
        retest: ['Time for your monthly checks', 'Zeit für deine Monats-Checks', 'Toca tus pruebas del mes'], retestS: ['5 minutes, then you see before and after.', '5 Minuten, dann siehst du vorher und nachher.', '5 minutos y verás el antes y el después.'], doIt: ['Do them now', 'Jetzt machen', 'Hacerlas ahora'],
        before: ['Before', 'Vorher', 'Antes'], after: ['Now', 'Jetzt', 'Ahora'],
        set: ['Set {a} of {b}', 'Satz {a} von {b}', 'Serie {a} de {b}'], nextUp: ['Next up', 'Als Nächstes', 'Ahora viene'], rest: ['Rest', 'Pause', 'Descanso'], hold: ['Hold', 'Halten', 'Aguanta'], reps: ['reps', 'Wdh.', 'reps'],
        easy: ['Easy', 'Leicht', 'Fácil'], right: ['Right', 'Passend', 'Bien'], hard: ['Hard', 'Schwer', 'Difícil'], howWas: ['How was that set?', 'Wie war der Satz?', '¿Cómo fue la serie?'], repsDone: ['Reps done', 'Geschafft', 'Hechas'],
        pause: ['Pause', 'Pause', 'Pausa'], resume: ['Go on', 'Weiter', 'Seguir'], mute: ['Voice off', 'Stimme aus', 'Voz apagada'], unmute: ['Voice on', 'Stimme an', 'Voz encendida'], prevB: ['Previous', 'Vorherige', 'Anterior'], skipB: ['Skip', 'Überspringen', 'Saltar'], end: ['End', 'Beenden', 'Terminar'],
        sideL: ['Left side', 'Linke Seite', 'Lado izquierdo'], sideR: ['Right side', 'Rechte Seite', 'Lado derecho'], switchS: ['Switch sides', 'Seite wechseln', 'Cambia de lado'],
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
        return '<div class="co-hero"><button type="button" class="co-start" data-coach="start"><span class="co-sun" aria-hidden="true">' + SUN + '</span><span class="co-st"><b>' + esc(t('start')) + '</b><small>' + esc(sub) + '</small></span><span class="co-play" aria-hidden="true">▶</span></button>' +
            (ST.profile ? '<div class="co-links"><button type="button" data-coach="body">' + esc(t('body')) + '</button><button type="button" data-coach="settings">⚙︎ ' + esc(t('settings')) + '</button></div>' : '') + '</div>';
    }
    const SPK = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>', SPK0 = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 9l5 6M21 9l-5 6"/></svg>';
    const IPREV = '<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true"><rect x="5" y="5" width="2.6" height="14" rx="1"/><path d="M19 5v14L8.5 12z"/></svg>', INEXT = '<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true"><rect x="16.4" y="5" width="2.6" height="14" rx="1"/><path d="M5 5v14l10.5-7z"/></svg>';
    const SUN = '<svg viewBox="0 0 40 40"><circle cx="20" cy="24" r="9" fill="#1a1206"/><g stroke="#1a1206" stroke-width="3" stroke-linecap="round"><path d="M20 6v5M7 13l3.5 3M33 13l-3.5 3M3 30h6M31 30h6"/></g><path d="M3 34h34" stroke="#1a1206" stroke-width="3" stroke-linecap="round"/></svg>';

    /* ---------- one overlay for every coach screen ---------- */
    let OV = null;
    function ov(html, cls) {
        if (!OV) { OV = D.createElement('div'); OV.className = 'co-ov'; OV.setAttribute('role', 'dialog'); OV.setAttribute('aria-modal', 'true'); D.body.appendChild(OV); D.documentElement.classList.add('co-open'); }
        OV.className = 'co-ov' + (cls ? ' ' + cls : ''); OV.innerHTML = html; OV.scrollTop = 0;
        const f = OV.querySelector('h2, .co-name'); if (f) { f.setAttribute('tabindex', '-1'); try { f.focus({ preventScroll: true }); } catch (e) { } }
        return OV;
    }
    function ovClose() { stopLive(); if (OV) { OV.remove(); OV = null; } D.documentElement.classList.remove('co-open'); refreshGym(); }
    function refreshGym() { try { if (W.MOVE && W.MOVE.refresh) W.MOVE.refresh(); } catch (e) { } }
    const xBtn = () => '<button type="button" class="co-x" data-coach="close" aria-label="' + esc(t('close')) + '">✕</button>';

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
    const hush = () => { try { if (W.LowiVoice && W.LowiVoice.cancel) W.LowiVoice.cancel(); } catch (e) { } try { W.speechSynthesis.cancel(); } catch (e) { } };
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
        ov(xBtn() + dots + '<div class="co-pg">' + b + '</div><div class="co-foot">' + (i ? '<button type="button" class="co-b2" data-coach="obback">' + esc(t('back')) + '</button>' : '') +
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
            (TS.walkEnd ? '<label class="co-form1"><span>' + esc(t('steps')) + '</span><input type="number" inputmode="numeric" id="coSteps" value="' + (TS.stepsN || 0) + '"></label><p class="co-sub">' + esc(t('stepsFix')) + '</p><div class="co-foot"><button type="button" class="co-b1" data-coach="tnext">' + esc(t('next')) + '</button></div>'
                : TS.run ? '<p class="co-score">' + esc(t('steps')) + ' <b id="coCnt">' + (TS.stepsN || 0) + '</b></p>' : '<div class="co-foot"><button type="button" class="co-b1" data-coach="walkgo">' + esc(t('go')) + '</button></div>');
        if (k === 'results') {
            const age = (ST.profile || {}).age, s = C().testScores(TS.r, age), prev = ST.tests.length ? C().testScores(ST.tests[ST.tests.length - 1], age) : null; TS.sc = s;
            if (!TS.lvl) TS.lvl = s.level;
            b = '<h2>' + esc(t('results')) + '</h2>' + (prev ? '<p class="co-sub co-legend"><i class="old"></i>' + esc(t('before')) + ' <i></i>' + esc(t('after')) + '</p>' : '') + '<div class="co-bars">' + [['bStrength', 'strength'], ['bFloor', 'floor'], ['bBalance', 'balance'], ['bCardio', 'cardio']].map(([n, kk]) => tsBar(n, s.bars[kk], prev ? prev.bars[kk] : null)).join('') + '</div>' +
                '<p class="co-q">' + esc(t('level')) + '</p><div class="co-lv">' + [1, 2, 3].map(l => '<button type="button" class="co-ch' + (TS.lvl === l ? ' on' : '') + '" data-coach="tlvl" data-v="' + l + '" aria-pressed="' + (TS.lvl === l) + '"><b>L' + l + '</b></button>').join('') + '</div><p class="co-sub">' + esc(t('levelS')) + '</p>' +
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
        const on = () => { let last = 0, avg = 9.8, up = false; MOT = e => { const a = e.accelerationIncludingGravity; if (!a) return; const m = Math.sqrt((a.x || 0) ** 2 + (a.y || 0) ** 2 + (a.z || 0) ** 2); avg = avg * 0.9 + m * 0.1; const now = Date.now();
            if (!up && m > avg + 1.6 && now - last > 280) { up = true; last = now; TS.stepsN = (TS.stepsN || 0) + 1; const c = D.getElementById('coCnt'); if (c) c.textContent = TS.stepsN; } else if (up && m < avg) up = false; };
            W.addEventListener('devicemotion', MOT); };
        try { if (W.DeviceMotionEvent && typeof W.DeviceMotionEvent.requestPermission === 'function') W.DeviceMotionEvent.requestPermission().then(r => { if (r === 'granted') on(); }).catch(() => { }); else if (W.DeviceMotionEvent) on(); } catch (e) { }
    }
    function stopMotion() { if (MOT) { W.removeEventListener('devicemotion', MOT); MOT = null; } }
    function walkGo() {
        TS.run = true; TS.stepsN = 0; TS.t0 = Date.now(); startMotion(); tsPaint(); say(t('pBrisk'), true);
        TS.clk = setInterval(() => { const left = Math.max(0, 180 - (Date.now() - TS.t0) / 1000), el = D.getElementById('coBig'); if (el) el.textContent = Math.floor(left / 60) + ':' + ('0' + Math.floor(left % 60)).slice(-2);
            if (left <= 3 && left > 0 && Math.ceil(left) !== TS.lastS) { TS.lastS = Math.ceil(left); say(num(TS.lastS)); }
            if (left <= 0) { clearInterval(TS.clk); stopMotion(); TS.walkEnd = true; TS.run = false; say(t('done')); tsPaint(); } }, 250);
    }
    function tsSave(go) {
        const s = TS.sc || C().testScores(TS.r, (ST.profile || {}).age);
        if (Object.keys(TS.r).length) ST.tests.push(Object.assign({ at: Date.now() }, TS.r, { bars: s.bars }));
        ST.profile.level = TS.lvl || s.level; save();
        const after = TS.after; TS = null;
        if (go) return liveStart(); if (after) return after(); ovClose();
    }

    /* ---------- the station art (the gym's own pictures, plus a wall) ---------- */
    const ART = {
        wall: () => '<svg class="gy-svg" viewBox="0 0 100 100" aria-hidden="true"><rect x="10" y="12" width="80" height="76" rx="6" fill="#8a5a33"/>' + [0, 1, 2, 3, 4].map(r => [0, 1, 2].map(c => '<rect x="' + (13 + c * 26 - (r % 2 ? 13 : 0)) + '" y="' + (15 + r * 14.6) + '" width="24" height="12" rx="2" fill="#b0703f"/>').join('')).join('') + '<rect x="10" y="12" width="80" height="76" rx="6" fill="none" stroke="#d9b26a" stroke-width="2"/></svg>',
        check: () => '<svg class="gy-svg" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="40" fill="#2b251c" stroke="#d9b26a" stroke-width="4"/><path d="M30 52l14 14 26-30" fill="none" stroke="#f3d99c" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    };
    function stArt(k) { const G = W.LowiGym && W.LowiGym.ART, map = { bed: 'bed', mirror: 'mirror', chair: 'desk', dumbbells: 'lift', treadmill: 'walk' }; if (k === 'wall') return ART.wall(); return G && G[map[k]] ? G[map[k]]() : ART.wall(); }
    const DEMO = '<svg viewBox="0 0 120 90" class="co-demo-svg"><g class="co-fig" fill="#f3d99c"><circle cx="60" cy="14" r="7"/><rect x="55" y="22" width="10" height="26" rx="5"/><rect x="50" y="46" width="7" height="30" rx="3.5" class="co-l1"/><rect x="63" y="46" width="7" height="30" rx="3.5" class="co-l2"/></g><path d="M10 84h100" stroke="#d9b26a" stroke-width="3"/></svg>';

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
    function lightMuscles(root, prim, sec) { if (!root) return; root.querySelectorAll('.m').forEach(e => { const k = e.getAttribute('data-m'); e.classList.toggle('p', prim.indexOf(k) >= 0); e.classList.toggle('s', prim.indexOf(k) < 0 && sec.indexOf(k) >= 0); }); }
    function mapMuscles(root, week) { if (!root) return; root.querySelectorAll('.m').forEach(e => { const k = e.getAttribute('data-m'); e.setAttribute('data-c', C().setColor(week[k] || 0)); }); }

    /* ---------- the live coach ---------- */
    let LV = null, wake = null;
    function liveStart() {
        if (!LIB) { libLoad().then(l => { if (l) liveStart(); else { ovClose(); toast(t('noLib')); } }); return; }
        const s = today(); if (!s || !s.steps.length) { ovClose(); return; }
        LV = { s, q: plan(s), k: 0, t0: Date.now(), acc: 0, paused: false, log: s.steps.map(st => ({ id: st.id, sets: [], w: st.weight })), startAt: Date.now(), workS: 0, said: {}, rated: 0 };
        try { if (navigator.wakeLock) navigator.wakeLock.request('screen').then(w => { wake = w; }).catch(() => { }); } catch (e) { }
        ov('', 'co-live'); liveBuild(); say(t('welcome'), true); enter();
        LV.clk = setInterval(tick, 200);
    }
    /* every phase of the session in order: intro, work (per set and side), switch sides, rating, rest */
    function plan(s) {
        const q = [];
        s.steps.forEach((st, i) => {
            q.push({ k: 'intro', i, dur: i ? 9 : 7 });
            if (st.type === 'walk') { (st.phases || []).forEach(p => { if (p.insert) { if (C().can(X(p.insert), ST.profile)) q.push({ k: 'work', i, sub: 'heel', dur: 25 }); } else q.push({ k: 'work', i, pace: p.pace, dur: p.s }); }); return; }
            for (let set = 1; set <= st.sets; set++) {
                for (let side = 1; side <= st.sides; side++) { q.push({ k: 'work', i, set, side, dur: st.hold ? st.hold : Math.max(1, st.target) * st.tempo }); if (side < st.sides) q.push({ k: 'switch', i, set, dur: 4 }); }
                q.push({ k: 'rate', i, set, dur: 10 });
                if (set < st.sets) q.push({ k: 'rest', i, set, dur: st.rest || 20 });
            }
        });
        return q;
    }
    const cur = () => LV.q[LV.k], step = () => LV.s.steps[cur().i];
    function elapsed() { return LV.acc + (LV.paused ? 0 : (Date.now() - LV.t0) / 1000); }
    function liveBuild() {
        const order = ['bed', 'mirror', 'chair', 'wall', 'dumbbells', 'treadmill'], names = t('stations').split(','), used = {}; LV.s.steps.forEach(s => { used[s.station] = 1; });
        OV.innerHTML = '<div class="co-prog"><i id="coProg"></i></div><div class="co-top"><button type="button" class="co-x0" data-coach="end" aria-label="' + esc(t('end')) + '">✕</button>' +
            '<div class="co-sts" role="list">' + order.filter(k => used[k]).map(k => '<span class="co-sti" role="listitem" data-st="' + k + '" aria-label="' + esc(names[order.indexOf(k)]) + '">' + stArt(k) + '</span>').join('') + '</div>' +
            '<button type="button" class="co-x0" data-coach="mute" aria-pressed="' + !ST.voice + '" aria-label="' + esc(ST.voice ? t('mute') : t('unmute')) + '">' + (ST.voice ? SPK : SPK0) + '</button></div>' +
            '<div class="co-mid">' + avatarHTML() + '<div class="co-main"><p class="co-blk" id="coBlk"></p><h2 class="co-name" id="coName"></h2><p class="co-dose" id="coDose"></p>' +
            '<div class="co-ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" class="bg"/><circle cx="60" cy="60" r="52" class="fg" id="coArc" pathLength="100"/></svg><div class="co-num"><b id="coNum">0</b><small id="coUnit"></small></div></div>' +
            '<p class="co-set" id="coSet"></p></div></div><p class="co-cue" id="coCue"></p><div class="co-bot" id="coBot"></div>';
    }
    function enter() {
        const p = cur(); if (!p) return finish(true);
        LV.t0 = Date.now(); LV.acc = 0; LV.said = {}; LV.lastN = -1;
        const st = step(), ex = X(st.id) || {}, B = (LIB.blocks || {})[st.block] || {}, nm = exName(st.id);
        D.querySelectorAll('.co-sti').forEach(e => e.classList.toggle('on', e.getAttribute('data-st') === st.station));
        lightMuscles(OV.querySelector('.co-av'), ex.primary_muscles || [], ex.secondary_muscles || []);
        const blk = D.getElementById('coBlk'); if (blk) blk.textContent = (B.name && (B.name[LG()] || B.name.en)) || '';
        D.getElementById('coName').textContent = nm.split(/,| \(/)[0];   /* the short name; the rest is in the cue */
        const doseTxt = st.type === 'walk' ? '5 ' + t('min') : st.hold ? st.hold + ' s' + (st.sides > 1 ? ' × 2' : '') : (st.target + ' ' + t('reps') + (st.sides > 1 ? ' × 2' : '') + (st.dose.down ? ' · ' + st.dose.down + ' s ↓' : ''));
        D.getElementById('coDose').textContent = (st.sets > 1 ? st.sets + ' × ' : '') + doseTxt + (st.weight ? ' · ' + st.weight + ' ' + t('kg') : '');
        let cue = exCue(st.id); if (ex.pillar === 'mobility') cue += ' ' + t('mob'); if (st.support && (st.station === 'wall') && ex.pillar === 'balance') cue += ' ' + t('noWall');
        D.getElementById('coCue').textContent = p.k === 'intro' ? cue : p.sub === 'heel' ? t('heel') : p.pace ? (p.pace === 'brisk' ? t('pBrisk') : t('pEasy')) : cue;
        const setTxt = p.set && st.sets > 1 ? t('set', { a: p.set, b: st.sets }) : '', sideTxt = p.side && st.sides > 1 ? (p.side === 1 ? t('sideL') : t('sideR')) : '';
        D.getElementById('coSet').textContent = [setTxt, sideTxt, st.weight ? st.weight + ' ' + t('kg') : ''].filter(Boolean).join(' · ');
        bot();
        /* the voice for this phase */
        if (p.k === 'intro') {
            let line = t('nextUp') + ': ' + nm + '. ' + exCue(st.id);
            if (st.lo && st.hi && st.type === 'strength') line += ' ' + (st.weight ? t('target', { w: st.weight + ' kg ', n: nm.split(',')[0].toLowerCase(), r: st.target }) : t('targetBw', { r: st.target }));
            if (st.dose.down) line += ' ' + t('down', { s: num(st.dose.down) });
            say(line, LV.k > 0);
        } else if (p.k === 'work') { if (p.sub === 'heel') say(t('heel'), true); else if (p.pace) say(p.pace === 'brisk' ? t('pBrisk') : t('pEasy'), true); else if (st.hold) say(t('hold'), true); else say(p.set === st.sets && st.sets > 1 && p.side === 1 ? t('lastSet') : t('go'), true); }
        else if (p.k === 'switch') say(t('switchS'), true);
        else if (p.k === 'rest') { const nx = LV.q[LV.k + 1]; say(t('rest'), true); LV.nextSaid = nx; }
        else if (p.k === 'rate') say(t('howWas'), true);
        paintNum();
    }
    function bot() {
        const p = cur(), st = step(), b = D.getElementById('coBot'); if (!b) return;
        if (p.k === 'rate') {
            const strong = st.type === 'strength' && st.lo, w = LV.log[p.i].w;
            b.innerHTML = '<p class="co-q">' + esc(t('howWas')) + '</p>' + (strong ? '<div class="co-stp co-rep"><span>' + esc(t('repsDone')) + '</span><button type="button" data-coach="rd" data-d="-1">−</button><b id="coRd">' + (LV.rd = st.target) + '</b><button type="button" data-coach="rd" data-d="1">+</button></div>' : '') +
                '<div class="co-rate">' + ['easy', 'right', 'hard'].map(k => '<button type="button" class="co-r co-r-' + k + '" data-coach="rate" data-v="' + k + '">' + esc(t(k)) + '</button>').join('') + '</div>';
            return;
        }
        let wrow = '';
        if (p.k === 'intro' && st.type === 'strength' && (X(st.id).requires || []).indexOf('dumbbell') >= 0) wrow = '<div class="co-stp co-w"><span>' + esc(t('weightW')) + '</span><button type="button" data-coach="w" data-d="-1" aria-label="−">−</button><b id="coW">' + (LV.log[p.i].w || 0) + ' ' + esc(t('kg')) + '</b><button type="button" data-coach="w" data-d="1" aria-label="+">+</button></div>';
        b.innerHTML = wrow + '<div class="co-ctl"><button type="button" data-coach="prev" aria-label="' + esc(t('prevB')) + '">' + IPREV + '<small>' + esc(t('prevB')) + '</small></button><button type="button" class="co-pp" data-coach="pp" aria-label="' + esc(LV.paused ? t('resume') : t('pause')) + '">' + (LV.paused ? '▶' : '❚❚') + '<small>' + esc(LV.paused ? t('resume') : t('pause')) + '</small></button><button type="button" data-coach="skipx" aria-label="' + esc(t('skipB')) + '">' + INEXT + '<small>' + esc(t('skipB')) + '</small></button></div>';
    }
    function paintNum() {
        const p = cur(); if (!p || !OV) return; const st = step(), e = elapsed(), left = Math.max(0, p.dur - e);
        let n = '', unit = '', frac = Math.min(1, e / p.dur);
        if (p.k === 'work' && !st.hold && !p.pace && !p.sub) { n = Math.min(st.target, Math.floor(e / st.tempo)); unit = '/ ' + st.target; }
        else if (p.k === 'work' && (p.pace || p.sub)) { n = Math.floor(left / 60) + ':' + ('0' + Math.floor(left % 60)).slice(-2); unit = p.sub ? '' : (p.pace === 'brisk' ? t('pBrisk').split('.')[0] : t('pEasy')); }
        else if (p.k === 'rate') { n = '✓'; unit = ''; frac = 1; }
        else { n = Math.ceil(left); unit = p.k === 'rest' ? t('rest') : p.k === 'intro' ? t('nextUp') : p.k === 'switch' ? t('switchS') : 's'; }
        const nb = D.getElementById('coNum'), ub = D.getElementById('coUnit'), arc = D.getElementById('coArc'), pr = D.getElementById('coProg');
        if (nb) nb.textContent = n; if (ub) ub.textContent = unit; if (arc) arc.style.strokeDasharray = (frac * 100) + ' 100';
        if (pr) pr.style.width = Math.round(LV.k / LV.q.length * 100) + '%';
        OV.classList.toggle('co-resting', p.k === 'rest' || p.k === 'intro');
    }
    function tick() {
        if (!LV || LV.paused) return; const p = cur(); if (!p) return;
        const st = step(), e = elapsed(), left = p.dur - e;
        if (p.k === 'work' && !st.hold && !p.pace && !p.sub) { const n = Math.min(st.target, Math.floor(e / st.tempo)); if (n > LV.lastN) { if (n > 0) say(num(n), true); LV.lastN = n; } }
        else if (p.k !== 'rate') { const s = Math.ceil(left); if (s <= 3 && s >= 1 && !LV.said[s]) { LV.said[s] = 1; say(num(s), true); } }
        if (p.k === 'rest' && left < 8 && !LV.said.nx) { LV.said.nx = 1; const nx = LV.q.slice(LV.k + 1).find(x => x.k === 'work'); if (nx) say(t('nextUp') + ': ' + exName(LV.s.steps[nx.i].id), false); }
        if (p.k === 'work') LV.workS += 0.2;
        paintNum();
        if (left <= 0) { if (p.k === 'rate') return rate('right'); advance(); }
    }
    function advance() { LV.k++; if (LV.k >= LV.q.length) return finish(true); enter(); }
    function rate(v) {
        const p = cur(); if (!p || p.k !== 'rate') return; const st = step(), lg = LV.log[p.i];
        lg.sets.push({ reps: st.hold ? 0 : (st.type === 'strength' && st.lo ? LV.rd : st.target), w: lg.w || 0, rating: v, hold: st.hold || 0 });
        LV.rated++; advance();
    }
    function jump(dir) {
        const p = cur(); if (!p) return; hush();
        if (dir > 0) { const n = LV.q.findIndex((x, j) => j > LV.k && x.i > p.i); LV.k = n < 0 ? LV.q.length : n; }
        else { const first = LV.q.findIndex(x => x.i === p.i); if (LV.k > first) LV.k = first; else { const pi = Math.max(0, p.i - 1); LV.k = LV.q.findIndex(x => x.i === pi); } }
        LV.paused = false; if (LV.k >= LV.q.length) return finish(true); enter();
    }
    function pp() { if (LV.paused) { LV.paused = false; LV.t0 = Date.now(); } else { LV.acc = elapsed(); LV.paused = true; hush(); } bot(); }
    function stopLive() { if (LV) { clearInterval(LV.clk); hush(); } try { if (wake) wake.release(); } catch (e) { } wake = null; stopMotion(); if (TS) clearInterval(TS.clk); }

    /* ---------- the end: save once (progression, the split's next day, the Move screen's saving and XP), then the done screen ---------- */
    function finish(complete) {
        if (!LV || LV.done) return; LV.done = true; clearInterval(LV.clk); hush(); say(t('finished'));
        const dur = Math.round((Date.now() - LV.startAt) / 1000), items = LV.log.filter(x => x.sets.length), prs = [];
        let sets = 0, vol = 0;
        items.forEach(it => { sets += it.sets.length; it.sets.forEach(s => { vol += (s.w || 0) * (s.reps || 0); });
            const st = LV.s.steps.find(x => x.id === it.id), prev = ST.prog[it.id] || {};
            const best = it.sets.reduce((m, s) => Math.max(m, (s.w || 0) * 100 + (s.reps || 0)), 0), pb = +prev.best || 0;
            if (st && st.type === 'strength') { const np = C().progress(prev, Object.assign({}, st, { weight: it.w || st.weight }), it.sets); np.best = Math.max(pb, best); ST.prog[it.id] = np; if (best > pb && pb) prs.push(exName(it.id)); }
        });
        const enough = complete || LV.k >= LV.q.length * 0.5;
        const sess = { at: Date.now(), day: C().dayNumber(), kind: LV.s.kind, level: LV.s.level, dur, items: items.map(it => ({ id: it.id, sets: it.sets })) };
        if (items.length) { ST.sessions.push(sess); if (ST.sessions.length > 400) ST.sessions = ST.sessions.slice(-400); }
        if (enough && LV.s.kind !== 'daily') ST.splitNext = LV.s.kind === 'A' ? 'B' : 'A';   /* a missed day continues where it stopped */
        ST.shape = C().shape(ST.profile, C().weekSets(LIB, ST.sessions), ST.shape); save();
        const res = { dur, sets, vol: Math.round(vol), prs, kind: LV.s.kind };
        try { if (wake) wake.release(); } catch (e) { } wake = null; LV = null;
        const show = () => doneScreen(res);
        if (OV) OV.innerHTML = '';
        let r = null; try { if (W.MOVE && W.MOVE.record && dur >= 60) r = W.MOVE.record({ fmt: 'coach', name: 'Start my day', moved: Math.min(dur, 3600), complete: !!enough, voice: false, onClose: show }); } catch (e) { r = null; }
        if (!r) show();
    }
    function doneScreen(r) {
        const nx = today(), sk = C().streak(ST.sessions), up = ST.profile && C().suggestLevel(ST.sessions, ST.profile.level) && !(ST.lvlAsk && Date.now() - ST.lvlAsk < 7 * 864e5);
        DONE = r;
        ov(xBtn() + '<div class="co-pg co-done"><div class="co-art">' + ART.check() + '</div><h2>' + esc(t('dTitle')) + '</h2>' +
            '<div class="co-stats"><div><b>' + Math.round(r.dur / 60) + '</b><small>' + esc(t('dMin')) + '</small></div><div><b>' + r.sets + '</b><small>' + esc(t('dSets')) + '</small></div><div><b>' + r.vol + '</b><small>' + esc(t('dVol')) + '</small></div><div><b>🔥 ' + sk + '</b><small>' + esc(t('dStreak')) + '</small></div></div>' +
            (r.prs.length ? '<p class="co-pr"><b>' + esc(t('dPr')) + '</b> ' + esc(r.prs.join(', ')) + '</p>' : '') +
            (nx ? '<p class="co-tom"><span>' + esc(t('tomorrow')) + '</span><b>' + esc(label(nx)) + ' · ' + nx.min + ' ' + esc(t('min')) + '</b></p>' : '') +
            (up ? '<div class="co-lvup"><b>' + esc(t('lvlUp')) + '</b><small>' + esc(t('lvlUpS')) + '</small><div class="co-foot"><button type="button" class="co-b2" data-coach="lvno">' + esc(t('notYet')) + '</button><button type="button" class="co-b1" data-coach="lvyes">' + esc(t('yes')) + '</button></div></div>' : '') +
            '<div class="co-foot co-col"><button type="button" class="co-b1" data-coach="share">' + esc(t('share')) + '</button><button type="button" class="co-b2" data-coach="body">' + esc(t('body')) + '</button><button type="button" class="co-b2" data-coach="close">' + esc(t('done')) + '</button></div></div>', 'co-donev');
    }
    let DONE = null;
    /* the share card: 1080 x 1920, dark and gold, for TikTok / Instagram */
    function shareCard() {
        const r = DONE || { dur: 0, sets: 0, vol: 0, prs: [] }, cv = D.createElement('canvas'); cv.width = 1080; cv.height = 1920; const x = cv.getContext('2d');
        const g = x.createLinearGradient(0, 0, 0, 1920); g.addColorStop(0, '#2a2219'); g.addColorStop(0.5, '#15120e'); g.addColorStop(1, '#0a0908'); x.fillStyle = g; x.fillRect(0, 0, 1080, 1920);
        x.strokeStyle = '#d9b26a'; x.lineWidth = 6; x.strokeRect(60, 60, 960, 1800); x.lineWidth = 2; x.strokeRect(80, 80, 920, 1760);
        x.textAlign = 'center'; x.fillStyle = '#d9b26a'; x.font = '800 44px system-ui, sans-serif'; x.fillText(t('start').toUpperCase(), 540, 250);
        x.fillStyle = '#f3e4c4'; x.font = '700 64px ui-serif, Georgia, serif'; x.fillText(new Date().toLocaleDateString([LG()], { weekday: 'long', day: 'numeric', month: 'long' }), 540, 350);
        x.font = '900 300px ui-serif, Georgia, serif'; x.fillStyle = '#f3d99c'; x.fillText(String(Math.round(r.dur / 60)), 540, 760); x.font = '700 56px system-ui, sans-serif'; x.fillStyle = '#c9bca5'; x.fillText(t('dMin'), 540, 840);
        const row = [[r.sets, t('dSets')], [r.vol, t('dVol')], ['🔥 ' + C().streak(ST.sessions), t('dStreak')]];
        row.forEach((c, i) => { const cx = 220 + i * 320; x.fillStyle = '#f3e4c4'; x.font = '900 96px system-ui, sans-serif'; x.fillText(String(c[0]), cx, 1100); x.fillStyle = '#c9bca5'; x.font = '600 38px system-ui, sans-serif'; x.fillText(c[1], cx, 1160); });
        if (r.prs.length) { x.fillStyle = '#d9b26a'; x.font = '800 44px system-ui, sans-serif'; x.fillText(t('dPr') + ': ' + r.prs.slice(0, 2).join(', '), 540, 1320); }
        x.fillStyle = '#d9b26a'; x.font = '900 54px system-ui, sans-serif'; x.fillText('LOWiSPIKE', 540, 1720);
        cv.toBlob(b => { if (!b) return; const f = new File([b], 'lowispike-start-my-day.png', { type: 'image/png' });
            const dl = () => { const a = D.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; D.body.appendChild(a); a.click(); a.remove(); };
            if (navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f] }).catch(e => { if (e && e.name === 'NotAllowedError') dl(); }); else dl(); }, 'image/png');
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
            '<h3>' + esc(t('level')) + '</h3><div class="co-lv">' + [1, 2, 3].map(l => chip('slvl" data-v="' + l, (+p.level || 1) === l, 'L' + l)).join('') + '</div>' +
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
        liveStart();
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
                return ST.tests.length ? liveStart() : tests();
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
        if (a === 'retest') return tests(() => liveStart());
        if (a === 'retlater') { ST.retestLater = Date.now(); save(); return liveStart(); }
        /* live */
        if (LV) {
            if (a === 'end') return finish(false);
            if (a === 'mute') { ST.voice = !ST.voice; save(); if (!ST.voice) hush(); b.innerHTML = ST.voice ? SPK : SPK0; b.setAttribute('aria-pressed', String(!ST.voice)); b.setAttribute('aria-label', ST.voice ? t('mute') : t('unmute')); return; }
            if (a === 'pp') return pp();
            if (a === 'skipx') return jump(1);
            if (a === 'prev') return jump(-1);
            if (a === 'rate') return rate(v);
            if (a === 'rd') { LV.rd = Math.max(0, LV.rd + +b.getAttribute('data-d')); const n = D.getElementById('coRd'); if (n) n.textContent = LV.rd; LV.t0 = Date.now(); LV.acc = 0; return; }
            if (a === 'w') { const p = cur(), lg = LV.log[p.i], w = lg.w || 0, d = +b.getAttribute('data-d'); lg.w = Math.max(0, d > 0 ? w + C().incFor(w) : w - C().incFor(Math.max(0, w - 1))); LV.s.steps[p.i].weight = lg.w; const n = D.getElementById('coW'); if (n) n.textContent = lg.w + ' ' + t('kg'); LV.t0 = Date.now(); LV.acc = 0; return; }
        }
        if (a === 'share') return shareCard();
        if (a === 'lvyes') { ST.profile.level = Math.min(3, (+ST.profile.level || 1) + 1); ST.lvlAsk = Date.now(); save(); const el = OV && OV.querySelector('.co-lvup'); if (el) el.remove(); refreshGym(); return; }
        if (a === 'lvno') { ST.lvlAsk = Date.now(); save(); const el = OV && OV.querySelector('.co-lvup'); if (el) el.remove(); return; }
        /* settings */
        if (OV && OV.classList.contains('co-set')) {
            const p = ST.profile;
            if (a === 'smode') p.mode = v; if (a === 'slvl') p.level = +v; if (a === 'sgoal') p.goal = v; if (a === 'seq') p.equip = toggleIn(p.equip || [], v); if (a === 'slim') p.limits = toggleIn(p.limits || [], v);
            if (a === 'scool') p.cooldown = !p.cooldown; if (a === 'shang') p.hang = !p.hang; if (a === 'svoice') ST.voice = v === '1';
            if (a === 'ssave') { OV.querySelectorAll('.co-form input').forEach(n => { p[n.name] = n.value ? +n.value : ''; }); save(); return ovClose(); }
            if (/^s(mode|lvl|goal|eq|lim|cool|hang|voice)$/.test(a)) { const keep = {}; OV.querySelectorAll('.co-form input').forEach(n => { keep[n.name] = n.value; }); save(); settings(); OV.querySelectorAll('.co-form input').forEach(n => { if (keep[n.name] != null) n.value = keep[n.name]; }); }
        }
    });
    D.addEventListener('keydown', e => { if (e.key === 'Escape' && OV) { if (LV) finish(false); else ovClose(); } else if (LV && e.key === ' ' && !/INPUT|TEXTAREA/.test((e.target || {}).tagName || '')) { e.preventDefault(); pp(); } });
    D.addEventListener('visibilitychange', () => { if (D.visibilityState === 'visible' && LV && navigator.wakeLock && !wake) { try { navigator.wakeLock.request('screen').then(w => { wake = w; }).catch(() => { }); } catch (e) { } } });

    W.LowiCoach = { heroHTML, goal, start, body: bodyScreen, settings, today, _state: () => ST, _lib: () => LIB, _reload: () => { ST = load(); }, _T: T };
})(typeof window !== 'undefined' ? window : null, typeof document !== 'undefined' ? document : null);
