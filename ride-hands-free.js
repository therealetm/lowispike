/* LOWiSPIKE · play without hands (9 Dec 2026). Emmanuel: "When I double click on it, on the companion ... after the bubbles have
   disappeared, that should turn on my camera so that the camera can see my motion ... for disabled people, for like me, my left arm
   is paralyzed ... I want to be able to control my companion ... with my eyes, or with my head, or with my hands not touching the
   screen ... I can pick on eyes, I can select the sensitivity."
   Second round, same day (his video from bed): "the person has to look off screen ... just like Apple, how the Face ID thingy ...
   to make the person notice that, okay, this is actually working. I know you've got like this little thing down there, but I
   didn't even notice it ... show 5 fingers, do the high five first ... handprint ID ... a finger option".

   - 10 Dec 2026 (third round): three quick taps on her at Home (jelly-home.js), menu up or not, turn it on at once with the way used
     last: the camera, the lock-in with a timer, and it closes by itself. Turning it on never starts the ride: she follows you at Home;
     the ride starts with a tap on the stream, by saying "play" (the browser's speech recognition, only while the camera is on), or,
     where that cannot listen, the fast move held for two seconds. The pill's way button opens a switcher (Head, Eyes, Hand, Finger,
     Settings) right there, in the ride too; a new way is locked in on the spot. The full page (#hfPage, not a pop-up) is Settings:
     what you steer with, how small a move is enough (1 to 5), Start. One tap on her is what it always was.
   - Start turns the FRONT camera on. Its pictures are read on this phone by MediaPipe (vendor/mediapipe-0.10.14: the face model for
     Head and Eyes, the hand model for Hand and Finger) and thrown away at once: nothing is sent, nothing is saved, no picture is
     ever shown. Only the way and the sensitivity are remembered (lowi.handsfree.v1).
   - Then the lock-in (#hfScan), like Face ID: the whole screen, a ring of ticks that fills while it scans, the points the model
     found drawn as glowing dots (never the picture), then "Locked in". Head: hold still a moment. Eyes: follow five dots on the
     screen (the middle and the corners), so it learns where on the SCREEN you look. Hand: a high five. Finger: point one finger.
     The maths is ride-hands-free-core.js (calib, fitGaze, pickHand).
   - While it is on, a pill at the top of the screen (#hfDot: green light, the way's icon, Stop) shows it, at Home and in the ride,
     always in view. One tap stops the camera. Eyes: a faint ring shows where it thinks you look.
   - In the stream ride it steers her (LowiStreamRide.steer: left, right, faster, slower; she jumps the red cells by herself; the
     fast move held on the score card rides again). At Home she swims to the side you steer (Eyes: to where you look), and the fast
     move held for a second starts the ride (LowiJellyHome.ride, the same as the long press). No XP for any of it.
   - The camera is let go whenever the app is in the background or you are neither at Home nor in the ride, and comes back by itself
     (the lock-in of this session is kept, so it does not ask again). Probe: LowiHandsFree.look().
   - 15 Dec 2026, a fifth way, Treadmill (Emmanuel: "I want to sell it to gyms ... the speed of the companion is in sync with you,
     you're walking and you're running ... like 10 times faster ... when you're holding weights on the treadmill, that becomes a
     shield in front of you ... these red things ... don't hurt you"). The phone (or the gym's screen) stands in front of you on the
     treadmill. The legs are not in the picture, so the pace is read from your head: every step bobs it up and down, and the face
     model (the one Head uses) gives its height several times a second; ride-hands-free-core.js tread() finds the step rate and the
     bounce in it and makes a pace 0..1 (standing 0, walking about 0.4, a fast run 1). Lean your head left or right to dodge, as with
     Head. In the ride the pace sets her speed (LowiStreamRide.pace: walking she rides as fast as the fastest swipe, running she
     flies) and her swim beat; at Home, where "play" cannot be heard, walking for two seconds starts the ride. The weights: a
     dumbbell is not something these models know, so the hand model (loaded after the lock-in, read only a few times a second beside
     the face, and if it does not load the treadmill works without it) looks for two fists held up side by side at chest height
     (holdingWeights); held half a second, a shield is up (guard; LowiStreamRide.shield): red cells bounce off it with a spark, she
     loses nothing; let go 0.4 s and it is down. The pill shows a shield while it is up. Lock-in: "Start walking", the head seen for
     2.5 s (its height and this camera's jitter, calib). No XP for any of it; the camera rules are the same. */
(function () {
    'use strict';
    const W = window, D = document, H = D.documentElement;
    if (W.LowiHandsFree) return;
    const C = W.LowiHandsFreeCore; if (!C) return;
    const MP_BASE = 'vendor/mediapipe-0.10.14/', KEY = 'lowi.handsfree.v1';
    const lang = () => { try { return String((W.LowiLang && W.LowiLang.get && W.LowiLang.get()) || H.lang || 'en').slice(0, 2); } catch (e) { return 'en'; } };
    const T = (en, de, es) => ({ de, es })[lang()] || en;
    const RM = () => { try { return !!(W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } };
    const tx = () => ({
        title: T('Play without hands', 'Ohne Hände spielen', 'Jugar sin manos'),
        sub: T('Steer her with your head, your eyes, a hand or one finger in front of the camera.', 'Lenk sie mit dem Kopf, den Augen, einer Hand oder einem Finger vor der Kamera.', 'Guíala con la cabeza, los ojos, una mano o un dedo frente a la cámara.'),
        q1: T('What do you steer with?', 'Womit lenkst du?', '¿Con qué la guías?'),
        q2: T('How small a move is enough?', 'Wie klein darf die Bewegung sein?', '¿Qué tan pequeño puede ser el movimiento?'),
        big: T('Big moves', 'Große Bewegung', 'Movimiento grande'), small: T('Small moves', 'Kleine Bewegung', 'Movimiento pequeño'),
        mode: { head: T('Head', 'Kopf', 'Cabeza'), eyes: T('Eyes', 'Augen', 'Ojos'), hand: T('Hand', 'Hand', 'Mano'), finger: T('Finger', 'Finger', 'Dedo'), treadmill: T('Treadmill', 'Laufband', 'Cinta de correr') },
        /* 15 Dec 2026: what the treadmill gives, beside its name on the page and in the switcher */
        ben: T('Walk or run: she goes ten times as fast. Hold your weights up: a shield.', 'Geh oder lauf: sie ist zehnmal so schnell. Halt deine Hanteln hoch: ein Schild.', 'Camina o corre: ella va diez veces más rápido. Levanta tus pesas: un escudo.'),
        shieldOn: T('Shield up', 'Schild an', 'Escudo activo'),
        how: {
            head: T('Tilt your head left or right. Lean in: faster. Lean back: slower.', 'Neig den Kopf nach links oder rechts. Näher ran: schneller. Zurück: langsamer.', 'Inclina la cabeza a la izquierda o a la derecha. Acércate: más rápido. Atrás: más lento.'),
            eyes: T('She goes where you look on the screen. Squint: faster. Eyes wide: slower. First you follow five dots, so it learns your eyes.', 'Sie schwimmt dahin, wo du auf den Bildschirm schaust. Augen schmal: schneller. Weit auf: langsamer. Zuerst folgst du fünf Punkten, damit es deine Augen lernt.', 'Va adonde miras en la pantalla. Entrecierra los ojos: más rápido. Muy abiertos: más lento. Primero sigues cinco puntos para que aprenda tus ojos.'),
            hand: T('First a high five. Then move your hand left or right, the fingers don\'t matter. Closer: faster. Back: slower.', 'Zuerst High Five. Dann die Hand nach links oder rechts, die Finger sind egal. Näher: schneller. Zurück: langsamer.', 'Primero choca esos cinco. Luego mueve la mano a la izquierda o a la derecha, los dedos dan igual. Más cerca: más rápido. Atrás: más lento.'),
            finger: T('Point one finger. Move it left or right. Forward: faster. Back: slower.', 'Zeig mit einem Finger. Nach links oder rechts. Nach vorn: schneller. Zurück: langsamer.', 'Señala con un dedo. A la izquierda o a la derecha. Adelante: más rápido. Atrás: más lento.'),
            treadmill: T('Put the phone where it sees your face. Tilt your head to steer. Weights up in front of your chest: a shield.', 'Stell das Handy so, dass es dein Gesicht sieht. Neig den Kopf zum Lenken. Hanteln vor der Brust hoch: ein Schild.', 'Pon el móvil donde vea tu cara. Inclina la cabeza para guiar. Pesas arriba delante del pecho: un escudo.')
        },
        fast: { head: T('lean in', 'beug dich vor', 'acércate'), eyes: T('squint', 'mach die Augen schmal', 'entrecierra los ojos'), hand: T('push your hand closer', 'schieb die Hand näher', 'acerca la mano'), finger: T('point forward', 'zeig nach vorn', 'señala hacia delante'), treadmill: T('walk', 'geh', 'camina') },
        start: T('Start', 'Start', 'Empezar'), off: T('Turn camera off', 'Kamera ausschalten', 'Apagar la cámara'), again: T('Lock in again', 'Neu einlesen', 'Volver a fijar'), back: T('Back', 'Zurück', 'Volver'),
        priv: T('Uses the front camera on this phone only. Nothing is sent, nothing is saved.', 'Nutzt nur die Frontkamera auf diesem Handy. Nichts wird gesendet, nichts gespeichert.', 'Usa solo la cámara frontal de este móvil. No se envía ni se guarda nada.'),
        tips: T('She jumps the red cells by herself. On the score card, hold the fast move to ride again.', 'Über die roten Zellen springt sie von selbst. Auf der Ergebniskarte: die Schnell-Bewegung halten, dann fährt sie nochmal.', 'Ella salta sola las células rojas. En la tarjeta de resultado, mantén el gesto rápido para otro viaje.'),
        tryIt: T('Try it: the dot follows you', 'Probier es: der Punkt folgt dir', 'Pruébalo: el punto te sigue'),
        asking: T('Starting the camera…', 'Kamera startet…', 'Iniciando la cámara…'),
        loading: T('Getting ready. The first time takes a moment.', 'Wird vorbereitet. Beim ersten Mal dauert es kurz.', 'Preparando. La primera vez tarda un momento.'),
        see: f => T('Locked in. She follows you. To ride: tap the stream, say “play”, or ' + f + ' for two seconds.', 'Eingelesen. Sie folgt dir. Zum Fahren: tipp auf den Strom, sag „spielen“ oder ' + f + ' zwei Sekunden lang.', 'Fijado. Te sigue. Para correr: toca la corriente, di «jugar» o ' + f + ' dos segundos.'),
        /* 10 Dec 2026: what starts the ride once it sees you (never turning it on by itself) */
        playV: T('Say “play” to ride.', 'Sag „spielen“, dann fährt sie los.', 'Di «jugar» para correr.'),
        playG: f => T('To ride, ' + f + ' for two seconds.', 'Zum Fahren ' + f + ' zwei Sekunden lang.', 'Para correr, ' + f + ' dos segundos.'),
        left: n => T(n + ' s', n + ' Sek.', n + ' s'), wait: T('Waiting for you', 'Ich warte auf dich', 'Te espero'),
        sw: T('Steer with', 'Lenken mit', 'Guiar con'), more: T('Settings', 'Einstellungen', 'Ajustes'),
        swA: T('Change how you steer', 'Ändern, womit du lenkst', 'Cambiar con qué guías'),
        mic: T('Listening for “play”', 'Hört auf „spielen“', 'Escucha «jugar»'),
        micP: T('While the camera is on, your browser\'s speech recognition listens for “play”; your browser may use its own online service for that. LOWiSPIKE keeps nothing.', 'Solange die Kamera an ist, hört die Spracherkennung deines Browsers auf „spielen“; dein Browser nutzt dafür eventuell seinen eigenen Online-Dienst. LOWiSPIKE speichert nichts.', 'Mientras la cámara está encendida, el reconocimiento de voz de tu navegador escucha «jugar»; tu navegador puede usar su propio servicio en línea para ello. LOWiSPIKE no guarda nada.'),
        lost: { head: T('I can\'t see your face. Hold the phone in front of you.', 'Ich sehe dein Gesicht nicht. Halt das Handy vor dich.', 'No veo tu cara. Pon el móvil delante de ti.'), hand: T('I can\'t see your hand. Hold it up in front of the camera.', 'Ich sehe deine Hand nicht. Halt sie vor die Kamera.', 'No veo tu mano. Ponla delante de la cámara.'),
            tread: T('I can\'t see your face. Put the phone where it sees you.', 'Ich sehe dein Gesicht nicht. Stell das Handy so, dass es dich sieht.', 'No veo tu cara. Pon el móvil donde te vea.') },
        /* the lock-in: per way, what to do (t), the line under it (s); need: what is missing right now */
        scan: {
            head: { t: T('Look at the screen', 'Schau auf den Bildschirm', 'Mira la pantalla'), s: T('Hold still. Scanning your face…', 'Halt still. Dein Gesicht wird eingelesen…', 'Quédate quieto. Escaneando tu cara…') },
            eyes: { t: T('Follow the dot with your eyes', 'Folge dem Punkt mit den Augen', 'Sigue el punto con los ojos'), s: T('Keep your head still.', 'Den Kopf still halten.', 'No muevas la cabeza.') },
            hand: { t: T('High five!', 'High Five!', '¡Choca esos cinco!'), s: T('Show your open hand to the camera.', 'Zeig der Kamera deine offene Hand.', 'Muestra tu mano abierta a la cámara.') },
            finger: { t: T('Point one finger', 'Zeig einen Finger', 'Señala con un dedo'), s: T('Hold up your index finger.', 'Halt den Zeigefinger hoch.', 'Levanta el dedo índice.') },
            treadmill: { t: T('Start walking', 'Geh los', 'Empieza a caminar'), s: T('Look at the screen. It learns how your head moves.', 'Schau auf den Bildschirm. Es lernt, wie dein Kopf sich bewegt.', 'Mira la pantalla. Aprende cómo se mueve tu cabeza.') }
        },
        need: {
            open: T('Open all five fingers.', 'Alle fünf Finger auf.', 'Abre los cinco dedos.'),
            point: T('Just one finger, the others down.', 'Nur ein Finger, die anderen runter.', 'Solo un dedo, los demás abajo.')
        },
        locked: T('Locked in', 'Eingelesen', 'Fijado'),
        use: {
            head: T('Tilt to steer. Lean in: faster. Lean back: slower.', 'Neigen zum Lenken. Vor: schneller. Zurück: langsamer.', 'Inclina para guiar. Adelante: más rápido. Atrás: más lento.'),
            eyes: T('Look where she should go. Squint: faster. Eyes wide: slower.', 'Schau, wohin sie soll. Augen schmal: schneller. Weit auf: langsamer.', 'Mira adonde debe ir. Ojos entrecerrados: más rápido. Muy abiertos: más lento.'),
            hand: T('Move your hand left or right. Closer: faster. Back: slower.', 'Hand nach links oder rechts. Näher: schneller. Zurück: langsamer.', 'Mano a la izquierda o a la derecha. Más cerca: más rápido. Atrás: más lento.'),
            finger: T('Finger left or right. Forward: faster. Back: slower.', 'Finger nach links oder rechts. Vor: schneller. Zurück: langsamer.', 'Dedo a la izquierda o a la derecha. Adelante: más rápido. Atrás: más lento.'),
            treadmill: T('Walk or run: she speeds up with you. Tilt your head to steer. Weights up: a shield.', 'Geh oder lauf: sie wird mit dir schneller. Kopf neigen zum Lenken. Hanteln hoch: ein Schild.', 'Camina o corre: acelera contigo. Inclina la cabeza para guiar. Pesas arriba: un escudo.')
        },
        retryT: T('Let\'s try that again', 'Nochmal, bitte', 'Probemos otra vez'),
        retryS: T('Follow each dot with your eyes, not your head.', 'Folge jedem Punkt mit den Augen, nicht mit dem Kopf.', 'Sigue cada punto con los ojos, no con la cabeza.'),
        retry: T('Try again', 'Nochmal', 'Otra vez'), cancel: T('Cancel', 'Abbrechen', 'Cancelar'),
        err: {
            rm: T('The ride is off while "Reduce Motion" is on, so there is nothing to steer.', 'Die Fahrt ist aus, solange „Bewegung reduzieren“ an ist. Dann gibt es nichts zu lenken.', 'El viaje está apagado mientras «Reducir movimiento» esté activo; no hay nada que guiar.'),
            unsupported: T('This browser gives the app no camera.', 'Dieser Browser gibt der App keine Kamera.', 'Este navegador no da cámara a la app.'),
            denied: T('The camera is not allowed. Allow it for this app in your phone\'s settings, then tap Start again.', 'Die Kamera ist nicht erlaubt. Erlaube sie für diese App in den Einstellungen und tipp nochmal auf Start.', 'La cámara no está permitida. Permítela para esta app en los ajustes y toca Empezar otra vez.'),
            nocam: T('No front camera found on this device.', 'Auf diesem Gerät wurde keine Frontkamera gefunden.', 'No se encontró cámara frontal en este dispositivo.'),
            busy: T('Another app is using the camera. Close it, then tap Start again.', 'Eine andere App nutzt die Kamera. Schließ sie und tipp nochmal auf Start.', 'Otra app usa la cámara. Ciérrala y toca Empezar otra vez.'),
            load: T('That did not load. Check your internet, then tap Start again.', 'Das hat nicht geladen. Prüf dein Internet und tipp nochmal auf Start.', 'No se cargó. Revisa tu internet y toca Empezar otra vez.'),
            fail: T('The camera did not start. Tap Start again.', 'Die Kamera ist nicht gestartet. Tipp nochmal auf Start.', 'La cámara no se inició. Toca Empezar otra vez.')
        },
        stop: T('Stop', 'Stopp', 'Parar'),
        dot: T('Camera on, steering without hands', 'Kamera an, Lenken ohne Hände', 'Cámara encendida, guiar sin manos'),
        stopA: T('Stop the camera', 'Kamera stoppen', 'Parar la cámara'),
        offToast: T('Camera off.', 'Kamera aus.', 'Cámara apagada.')
    });
    const ICON = {
        head: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="9" r="5"/><path d="M4.5 21c1-4 4-5.5 7.5-5.5s6.5 1.5 7.5 5.5"/></svg>',
        eyes: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z"/><circle cx="12" cy="12" r="2.6"/></svg>',
        hand: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 12V5.500a1.5 1.5 0 013 0V11m0-6.500a1.5 1.5 0 013 0V11m0-5a1.5 1.5 0 013 0v8c0 4-2.5 7-6.5 7-3 0-4.5-1.5-6-4l-2-3.500a1.4 1.4 0 012.4-1.400L8 14"/></svg>',
        finger: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 13V4.5a1.5 1.5 0 013 0V12l4 .8c1.200.3 2 1.300 1.900 2.500L18.500 19c-.3 1.300-1.400 2-2.700 2H12c-1 0-1.900-.5-2.400-1.300L6.300 15a1.400 1.400 0 012.200-1.700z"/></svg>',
        treadmill: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="15" cy="4.5" r="2"/><path d="M8.5 9.5l5-1.500 2.500 2.500M13.500 8l-2 5 3 2.500-1 3.500M11.500 13l-2 3.500H6.500M3 21.500h18"/></svg>',
        shield: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7 2.800v5.400c0 4.400-3 7.900-7 9.300-4-1.400-7-4.900-7-9.300V5.800z"/></svg>',
        mic: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21"/></svg>',
        cam: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l1.5-2h7L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.2"/></svg>'
    };
    const LS = { get() { try { return C.prefs(JSON.parse(W.localStorage.getItem(KEY) || 'null')); } catch (e) { return C.prefs(null); } }, set(v) { try { W.localStorage.setItem(KEY, JSON.stringify(C.prefs(v))); } catch (e) { } } };
    const toast = m => { try { if (W.LowiR2 && W.LowiR2.toast) W.LowiR2.toast(m); } catch (e) { } };
    const JH = () => W.LowiJellyHome || null, SR = () => W.LowiStreamRide || null;
    const riding = () => H.classList.contains('lr-on');
    const atHome = () => { try { const j = JH(), t = D.querySelector('.tab.active'); return !!(j && j.state && j.state().on) && (!t || t.id === 'tab-home'); } catch (e) { return false; } };

    const pref = LS.get();
    /* phase: off | asking | loading | on | paused (wanted, but the camera is let go: background, or another screen) */
    const S = { open: false, phase: 'off', err: '', steer: C.create(pref), out: { x: 0, go: false, slow: false, seen: false, ready: false, g: 0 }, m: null, raw: null, pts: null, fake: false,
        stream: null, video: null, mp: null, files: null, models: {}, gen: 0, raf: 0, last: 0, detT: 0, vt: -1, cost: 30, away: 0, goT: 0, cool: 0, mine: false, closedAt: 0, page: null, dot: null,
        cal: null, cr: null, scan: null, doneT: 0, keep: null, track: null, gz: null, sw: null,
        /* 15 Dec 2026, Treadmill: the pace (pc), the shield (gd), what the hand model last saw (hold, at holdT) and its own timing */
        pc: C.tread(), gd: C.guard(), hold: null, holdT: -1e9, hdT: 0, hvt: -1, hcost: 30, hLoad: false, hErr: false,
        v: { rec: null, want: false, on: false, ok: null, last: 0, tries: 0, heard: '' } };

    /* ---------- the camera and the model: only on this phone ---------- */
    function camOff() {
        if (S.stream) { S.stream.getTracks().forEach(t => { try { t.stop(); } catch (e) { } }); S.stream = null; }
        if (S.video) { try { S.video.pause(); } catch (e) { } S.video.srcObject = null; }
    }
    async function camOn(gen) {
        const md = navigator.mediaDevices;
        if (!W.isSecureContext || !md || !md.getUserMedia) { const e = new Error('unsupported'); e.name = 'Unsupported'; throw e; }
        const s = await md.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 480 }, height: { ideal: 360 }, frameRate: { ideal: 24, max: 30 } } });
        if (gen !== S.gen) { s.getTracks().forEach(t => { try { t.stop(); } catch (e) { } }); const e = new Error('stale'); e.name = 'Stale'; throw e; }
        S.stream = s;
        if (!S.video) { const v = D.createElement('video'); v.id = 'hfVideo'; v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true'); D.body.appendChild(v); S.video = v; }   /* never shown: 2 px, clear (an iPhone stops a video that is not in the page) */
        S.video.srcObject = s; try { await S.video.play(); } catch (e) { }
    }
    const mode = () => S.steer.state().mode;
    const handy = m => m === 'hand' || m === 'finger';
    const tread = m => m === 'treadmill';
    const lostK = m => handy(m) ? 'hand' : tread(m) ? 'tread' : 'head';   /* which "I can't see you" to say */
    /* the way's name, and for the treadmill what it gives (15 Dec 2026), on the page and in the switcher */
    const wayHtml = (m, t) => ICON[m] + (tread(m) ? '<span class="hf-mt"><b>' + (t ? t.mode[m] : '') + '</b><small>' + (t ? t.ben : '') + '</small></span>' : '<b>' + (t ? t.mode[m] : '') + '</b>');
    async function model(kind) {
        if (S.models[kind]) return S.models[kind];
        const base = new URL(MP_BASE, D.baseURI).href;
        if (!S.mp) { S.mp = await import(base + 'vision_bundle.mjs'); S.files = await S.mp.FilesetResolver.forVisionTasks(base + 'wasm'); }
        /* the hand model, not the face, for Hand and Finger: a face in the picture (in bed it always is) is never taken for a hand */
        const mk = del => kind === 'face'
            ? S.mp.FaceLandmarker.createFromOptions(S.files, { baseOptions: { modelAssetPath: base + 'face_landmarker.task', delegate: del }, runningMode: 'VIDEO', numFaces: 1, outputFaceBlendshapes: true })
            : S.mp.HandLandmarker.createFromOptions(S.files, { baseOptions: { modelAssetPath: base + 'hand_landmarker.task', delegate: del }, runningMode: 'VIDEO', numHands: 2, minHandDetectionConfidence: 0.35, minHandPresenceConfidence: 0.35, minTrackingConfidence: 0.35 });
        let m; try { m = await mk('GPU'); } catch (e) { m = await mk('CPU'); }
        S.models[kind] = m; return m;
    }
    /* one camera picture: what the way's reader makes of it (S.m for steering, S.raw for the lock-in) and the points to draw (S.pts) */
    function measure(now) {
        const v = S.video, md = mode(), m = S.models[C.kindOf(md)];
        if (!v || !m || v.readyState < 2 || !v.videoWidth) return;
        if (tread(md)) weights(now);
        /* never more than the phone can do beside the ride; the treadmill needs the head often enough to see a running step (15 Dec 2026) */
        if (v.currentTime === S.vt || now - S.detT < (tread(md) ? Math.max(40, Math.min(90, S.cost * 2)) : Math.max(50, Math.min(170, S.cost * 2.5)))) return;
        S.vt = v.currentTime; S.detT = now;
        const asp = v.videoWidth / v.videoHeight, t0 = performance.now();
        try {
            const r = m.detectForVideo(v, now);
            if (handy(md)) {
                const hs = C.read.hands(r && r.landmarks, r && r.handedness, asp), h = C.pickHand(hs, S.cal ? null : S.track);
                if (h) S.track = { cx: h.cx, cy: h.cy, palm: h.palm, side: h.side };
                S.raw = h; S.m = C.handM(h, md);
                S.pts = S.scan && h && r.landmarks ? r.landmarks[(r.landmarks || []).findIndex(l => l && l[0] && Math.abs(((l[0].x + l[5].x + l[9].x + l[13].x + l[17].x) / 5) - h.cx) < 1e-6)] || null : null;
            } else {
                const lm = r && r.faceLandmarks && r.faceLandmarks[0];
                S.m = !lm ? null : md !== 'eyes' ? C.read.head(lm, asp) : C.read.eyes(lm, r.faceBlendshapes && r.faceBlendshapes[0] ? C.blendMap(r.faceBlendshapes[0].categories) : null, asp);
                if (tread(md) && !S.cal) S.pc.feed(S.m, now / 1000);   /* the head's height: the pace */
                S.raw = S.m; S.pts = S.scan && lm ? lm : null;
            }
        } catch (e) { S.m = null; S.raw = null; S.pts = null; }
        S.cost += (performance.now() - t0 - S.cost) * 0.2;
    }
    /* 15 Dec 2026, Treadmill: the weights. The hand model is loaded after the lock-in and read a few times a second beside the face
       (the face matters more); if it cannot load, the treadmill works on without the shield */
    function weights(now) {
        const v = S.video, h = S.models.hand;
        if (S.cal || S.fake) return;
        if (!h) { if (!S.hLoad && !S.hErr && S.phase === 'on') { S.hLoad = true; const gen = S.gen; model('hand').then(() => { S.hLoad = false; }, () => { S.hLoad = false; if (gen === S.gen) S.hErr = true; }); } return; }
        if (v.currentTime === S.hvt || now - S.hdT < Math.max(180, Math.min(400, S.hcost * 6))) return;
        S.hvt = v.currentTime; S.hdT = now; const t0 = performance.now();
        try { const r = h.detectForVideo(v, now); S.hold = C.holdingWeights(r && r.landmarks, { asp: v.videoWidth / v.videoHeight, face: S.m && isFinite(S.m.y) ? { y: S.m.y, size: S.m.size } : null }); S.holdT = now; }
        catch (e) { S.hold = null; }
        S.hcost += (performance.now() - t0 - S.hcost) * 0.2;
    }
    /* every frame: the pace eased, the shield up or down; walking is the treadmill's "go" (at Home, where "play" cannot be heard,
       walking two seconds starts the ride) */
    function treadStep(dt, now) {
        const p = S.pc.step(dt), g = S.gd.step(now - S.holdT < 700 ? S.hold : null, dt);
        S.out.pace = p.pace; S.out.hz = p.hz; S.out.shield = g.up; S.out.go = p.pace >= 0.3; S.out.slow = false;
    }
    function errOf(e) { const n = (e && e.name) || ''; return n === 'Unsupported' ? 'unsupported' : n === 'NotAllowedError' || n === 'SecurityError' ? 'denied' : n === 'NotFoundError' || n === 'OverconstrainedError' ? 'nocam' : n === 'NotReadableError' || n === 'AbortError' ? 'busy' : 'fail'; }
    async function start(quiet) {
        if (S.phase === 'asking' || S.phase === 'loading' || S.phase === 'on') return;
        if (RM()) { S.err = 'rm'; S.phase = 'off'; paint(); return; }
        const gen = ++S.gen; S.err = ''; S.phase = 'asking'; paint(); if (!quiet && !S.open) scanOpen();   /* from three taps: the lock-in screen at once, saying what it waits for */
        try { if (!S.fake) await camOn(gen); }
        catch (e) { if (gen !== S.gen) return; camOff(); scanClose(); S.phase = 'off'; S.err = errOf(e); paint(); if (quiet) toast(tx().err[S.err]); else if (!S.open) open(); return; }
        S.phase = 'loading'; paint();
        try { if (!S.fake) await model(C.kindOf(mode())); }
        catch (e) { if (gen !== S.gen) return; camOff(); scanClose(); S.phase = 'off'; S.err = 'load'; paint(); if (!quiet && !S.open) open(); return; }
        if (gen !== S.gen) return;
        S.phase = 'on'; S.steer.reset(); S.m = null; S.raw = null; S.away = 0; S.goT = 0; S.last = 0;
        /* this session's lock-in is kept (back from another screen, or the background): no new scan; otherwise the scan */
        S.pc.reset(); S.gd.reset(); S.hold = null; S.hErr = false;
        if (S.keep && S.keep.mode === mode()) { S.steer.lock(S.keep.rest, S.keep.gaze); S.pc.lock(S.keep.rest); S.track = S.keep.track || null; }
        else if (!quiet && !(S.scan && S.scan.md === mode())) scanOpen();
        else if (!quiet) { S.cal = C.calib(mode(), CALO); S.cr = S.cal.out(); S.doneT = 0; }
        paint(); kick();
    }
    function letGo() { try { const r = SR(); if (r && r.steer) r.steer(null); if (r && r.pace) r.pace(null); if (r && r.shield) r.shield(false); } catch (e) { } if (S.mine) { S.mine = false; try { JH().play(null); } catch (e) { } } }
    function off(say) {
        S.gen++; const was = S.phase !== 'off'; camOff(); voiceOff(); swClose(); letGo(); scanClose(); S.phase = 'off'; S.m = null; S.raw = null; S.keep = null; S.track = null; S.steer.reset(); S.out = S.steer.out(); paint(); gazePaint();
        if (say && was) toast(tx().offToast);
    }
    function pause() { if (S.phase !== 'on') return; S.gen++; camOff(); voiceOff(); swClose(); letGo(); scanClose(); S.phase = 'paused'; S.m = null; S.raw = null; S.steer.reset(); S.out = S.steer.out(); paint(); gazePaint(); }
    function resume() { if (S.phase !== 'paused') return; S.phase = 'off'; start(true); }

    /* ---------- "play": the browser's own speech recognition, only while the camera is on (10 Dec 2026) ----------
       Emmanuel: "What should activate the stream if you're not using your hands at all? Maybe saying the words play." The words are
       matched here; nothing is recorded or kept by the app. Where the browser has no speech recognition (or it is refused), the fast
       move held for two seconds starts the ride instead. */
    /* the recognizer comes from the app's one shared mic (mic-dictate.js LowiMic.recognizer): null where in-page recognition is missing or broken */
    const SRec = () => { try { return W.LowiMic && W.LowiMic.engine && W.LowiMic.engine() === 'native' && W.LowiMic.recognizer ? W.LowiMic : null; } catch (e) { return null; } };
    const voiceOk = () => S.v.ok !== false && !!SRec();
    function voiceOn() {
        const V = S.v; V.want = true; if (V.on || !voiceOk()) return;
        let r = V.rec;
        if (!r) {
            try { r = SRec().recognizer(); } catch (e) { r = null; } if (!r) { V.ok = false; dotPaint(); return; }
            r.continuous = true; r.interimResults = true; r.maxAlternatives = 3;
            /* not processLocally: in tests (Chromium, 10 Dec 2026) asking for on-device words crashed the whole page; the browser's own recognition is used as it is */
            r.onresult = e => { for (let i = e.resultIndex; i < e.results.length; i++) for (let j = 0; j < e.results[i].length; j++) { const tx = e.results[i][j].transcript || ''; if (C.heard(tx, lang())) { V.heard = tx; said(); return; } } };
            r.onerror = e => { const n = e && e.error;
                if (n === 'not-allowed' || n === 'service-not-allowed' || n === 'language-not-supported' || n === 'network') { V.ok = false; V.want = false; dotPaint(); } };
            r.onend = () => { V.on = false; dotPaint(); if (V.want && voiceOk() && S.phase === 'on' && ++V.tries < 200) setTimeout(() => { if (V.want && !V.on && S.phase === 'on') voiceOn(); }, 400); };
            r.onstart = () => { V.on = true; V.ok = true; dotPaint(); };
            V.rec = r;
        }
        try { r.lang = ({ de: 'de-DE', es: 'es-ES' })[lang()] || 'en-US'; r.start(); V.on = true; } catch (e) { }
        dotPaint();
    }
    function voiceOff() { const V = S.v; V.want = false; V.tries = 0; if (V.rec && V.on) { try { V.rec.abort(); } catch (e) { } } V.on = false; }
    /* "play" heard: at Home, the ride begins (the same as the long press on the water); in the ride's score card, ride again */
    function said() {
        const now = performance.now(); if (now - S.v.last < 3000) return; S.v.last = now;
        if (S.cal || S.open) return;
        if (riding()) { const a = D.querySelector('#lwRide .lr-again'); if (a && a.offsetParent && H.classList.contains('lr-on')) { try { a.click(); } catch (e) { } } return; }   /* only its own Again button, on the score card */
        const j = JH(); if (S.mine) { S.mine = false; try { j.play(null); } catch (e) { } }
        try { if (j && j.ride) j.ride(); } catch (e) { }
    }

    /* ---------- every frame while it is on ---------- */
    function kick() { if (!S.raf && S.phase === 'on') S.raf = requestAnimationFrame(loop); }
    function loop(now) {
        S.raf = 0; if (S.phase !== 'on') return;
        const dt = S.last ? Math.min(0.1, (now - S.last) / 1000) : 0; S.last = now;
        if (!S.fake) { const k = C.kindOf(mode()); if (S.models[k]) measure(now); }
        if (S.cal) { scanStep(dt, now); dotPaint(); kick(); return; }
        if (!S.v.want && !S.open) voiceOn();
        S.out = S.steer.step(S.m, dt);
        if (tread(mode())) treadStep(dt, now);
        const here = S.open || riding() || atHome();
        if (here || !S.away) S.away = here ? 0 : now;
        if (S.away && now - S.away > 3000) { pause(); return; }   /* another screen: the camera is let go until you are back */
        if (S.open) tryPaint(); else drive(dt, now);
        dotPaint(); gazePaint();
        kick();
    }
    function drive(dt, now) {
        const o = S.out, r = SR();
        /* the treadmill in the ride: the tilt steers, your pace is her speed, the weights her shield (never the fast move: the pace is the speed) */
        if (riding() && tread(mode())) { S.goT = 0; S.mine = false; try { if (r && r.steer) { r.steer(o.seen ? { x: o.x, go: false, slow: false } : null); if (r.pace) r.pace(o.pace != null ? { v: o.pace } : null); if (r.shield) r.shield(!!o.shield); } } catch (e) { } return; }
        if (riding()) { S.goT = 0; if (S.mine) { S.mine = false; } try { if (r && r.steer) r.steer(o.seen ? { x: o.x, go: o.go, slow: o.slow } : null); } catch (e) { } return; }
        const j = JH(); let st = null; try { st = j && j.state ? j.state() : null; } catch (e) { st = null; }
        if (!st || !st.on || st.holo || !o.seen) { S.goT = 0; if (S.mine) { S.mine = false; try { j.play(null); } catch (e) { } } return; }
        /* at Home she swims to the side you steer; with the eyes, to the spot you look at (never against a scene with one of her things) */
        if (o.sx != null && (!st.play || S.mine)) {
            const asp = Math.max(0.3, (W.innerWidth || 390) / Math.max(1, W.innerHeight || 844));
            const to = [Math.max(-asp * 0.85, Math.min(asp * 0.85, (o.sx * 2 - 1) * asp)), Math.max(-0.7, Math.min(0.7, 1 - o.sy * 2)), Math.min(0.8, Math.max(-0.5, st.p[2]))];
            try { if (!S.mine && j.awake) j.awake(25); j.play({ to, want: o.go ? 0.9 : o.slow ? 0.25 : 0.5, near: 0.06 }); S.mine = true; } catch (e) { }
        } else if (o.sx == null && Math.abs(o.x) > 0.2 && (!st.play || S.mine)) { try { if (!S.mine && j.awake) j.awake(25); j.play({ to: [st.p[0] + o.x * 0.5, st.p[1], Math.min(0.8, Math.max(-0.5, st.p[2]))], want: 0.3 + 0.4 * Math.abs(o.x), near: 0.03 }); S.mine = true; } catch (e) { } }
        else if (S.mine && o.sx == null) { S.mine = false; try { j.play(null); } catch (e) { } }
        /* 10 Dec 2026 (Emmanuel: "sometimes I just want to activate it and interact with it ... the only time it starts the game is
           when you actually tap on the stream"): turning it on never starts the ride. Where "play" cannot be heard, the fast move held
           for two seconds is the way to start it without hands (not in the first moments after the page or the lock-in closed) */
        S.goT = !voiceOk() && o.go && now - S.closedAt > 1500 && now > S.cool ? S.goT + dt : 0;
        if (S.goT > 2) { S.goT = 0; S.cool = now + 4000; if (S.mine) { S.mine = false; try { j.play(null); } catch (e) { } } try { if (j.ride) j.ride(); } catch (e) { } }
    }

    /* ---------- the lock-in: full screen, like Face ID ---------- */
    const TICKS = 60;
    /* 10 Dec 2026: the holds the lock-in asks for (seconds), with a timer on the screen: Head 2.5, Hand and Finger 2; Eyes: five dots */
    const CALO = { hold: 2.5, handHold: 2 };
    function scanOpen() {
        css(); scanClose();
        const md = mode(), t = tx(), sc = D.createElement('div');
        sc.id = 'hfScan'; sc.setAttribute('role', 'dialog'); sc.setAttribute('aria-modal', 'true'); sc.setAttribute('aria-label', t.scan[md].t); sc.className = 'm-' + md;
        let ticks = ''; for (let i = 0; i < TICKS; i++) { const a = i / TICKS * Math.PI * 2; ticks += '<line x1="' + (100 + Math.sin(a) * 84).toFixed(1) + '" y1="' + (100 - Math.cos(a) * 84).toFixed(1) + '" x2="' + (100 + Math.sin(a) * 96).toFixed(1) + '" y2="' + (100 - Math.cos(a) * 96).toFixed(1) + '"/>'; }
        sc.innerHTML = '<button type="button" class="hf-back hfs-x" data-bx></button>' +
            '<div class="hfs-stage"><svg class="hfs-ring" viewBox="0 0 200 200" aria-hidden="true">' + ticks + '</svg><div class="hfs-glass"><span class="hfs-glyph">' + ICON[md] + '</span><canvas width="300" height="300"></canvas><i class="hfs-sweep"></i></div>' +
            '<svg class="hfs-ok" viewBox="0 0 52 52" aria-hidden="true"><path d="M14 27l8 8 16-18"/></svg></div>' +
            '<div class="hfs-dot" aria-hidden="true"><svg viewBox="0 0 60 60"><circle class="hfs-dr" cx="30" cy="30" r="26"/></svg><i></i></div>' +
            '<div class="hfs-txt"><p class="hfs-time" aria-hidden="true"></p><h2></h2><p class="hfs-s"></p><p class="hfs-need" role="status" aria-live="polite"></p><button type="button" class="hfs-retry" hidden></button></div>';
        const q = s => sc.querySelector(s);
        S.scan = { root: sc, ticks: [...sc.querySelectorAll('.hfs-ring line')], cv: q('canvas'), h: q('h2'), s: q('.hfs-s'), need: q('.hfs-need'), retry: q('.hfs-retry'), dot: q('.hfs-dot'), dr: q('.hfs-dr'), time: q('.hfs-time'), x: q('.hfs-x'), stage: q('.hfs-stage'), lit: -1, txt: q('.hfs-txt'), md };
        S.scan.x.setAttribute('aria-label', t.cancel); S.scan.x.textContent = '‹';
        S.scan.x.addEventListener('click', () => { off(false); });
        S.scan.retry.textContent = t.retry; S.scan.retry.addEventListener('click', () => { S.cal = C.calib(mode(), CALO); S.scan.root.classList.remove('fail'); S.scan.retry.hidden = true; });
        sc.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); off(false); } });
        D.body.appendChild(sc);
        S.cal = C.calib(md, CALO); S.cr = S.cal.out(); S.doneT = 0; S.track = null; letGo();
        sc.style.pointerEvents = 'none'; setTimeout(() => { sc.style.pointerEvents = ''; }, 450);   /* the tap that opened it never presses what is under it */
        scanText();
        try { S.scan.x.focus({ preventScroll: true }); } catch (e) { }
    }
    function scanClose() { S.cal = null; S.cr = null; if (S.scan) { S.scan.root.remove(); S.scan = null; } }
    function scanText() {
        const K = S.scan; if (!K) return; const t = tx(), md = K.md, r = S.cr || {};
        let h = t.scan[md].t, s = t.scan[md].s, n = '', tm = '';
        if (r.done) { h = t.locked; s = t.use[md] + ' ' + (voiceOk() ? t.playV : t.playG(t.fast[md])); }
        else if (r.fail) { h = t.retryT; s = t.retryS; }
        else if (S.phase === 'asking') n = t.asking;
        else if (S.phase === 'loading') n = t.loading;
        else if (r.need === 'see') { n = t.lost[lostK(md)]; tm = t.wait; }
        else if (r.need === 'open' || r.need === 'point') n = t.need[r.need];
        if (K.h.textContent !== h) K.h.textContent = h;
        if (K.s.textContent !== s) K.s.textContent = s;
        if (K.need.textContent !== n) K.need.textContent = n;
        K.need.classList.toggle('hf-wait', S.phase === 'asking' || S.phase === 'loading');   /* 13 Dec 2026: the loading sign while it waits */
        /* the timer: the seconds still to hold, counting down while it sees you (10 Dec 2026, "like Apple") */
        if (!r.done && !r.fail && S.phase === 'on' && !tm) tm = t.left(Math.max(1, Math.ceil((r.left != null ? r.left : 0) - 1e-6)));
        if (K.time.textContent !== tm) K.time.textContent = tm;
        K.time.classList.toggle('w', !r.seen);
    }
    function scanStep(dt, now) {
        const K = S.scan; if (!K || !S.cal) return;
        if (!S.cr || !S.cr.done) S.cr = S.cal.step(S.raw, dt);
        const r = S.cr;
        /* the ring: how far it is, lit tick by tick */
        const lit = Math.round((r.done ? 1 : K.md === 'eyes' ? r.p : r.p) * TICKS);
        if (lit !== K.lit) { K.lit = lit; K.ticks.forEach((l, i) => l.classList.toggle('on', i < lit)); }
        K.root.classList.toggle('seen', !!r.seen); K.root.classList.toggle('done', !!r.done); K.root.classList.toggle('fail', !!r.fail);
        K.retry.hidden = !r.fail;
        /* the eyes: the dot to look at, where it is on the screen; its own ring fills while you look */
        if (K.md === 'eyes' && r.dot && !r.done) {
            const x = r.dot[0] * W.innerWidth, y = r.dot[1] * W.innerHeight;
            K.dot.style.transform = 'translate(' + x.toFixed(0) + 'px,' + y.toFixed(0) + 'px)';
            K.dr.style.strokeDashoffset = (163.4 * (1 - r.dp)).toFixed(1);
            K.root.classList.toggle('mid', r.i === 0);
            K.txt.classList.toggle('low', r.dot[1] < 0.6 && r.i !== 0);
        }
        drawPts();
        scanText();
        if (r.done) {
            if (!S.doneT) { S.doneT = now; S.steer.lock(r.rest, r.gaze); S.pc.lock(r.rest); S.keep = { mode: K.md, rest: r.rest, gaze: r.gaze, track: r.track || S.track }; if (r.track) S.track = r.track; try { if (navigator.vibrate) navigator.vibrate(30); } catch (e) { } }
            else if (now - S.doneT > 1800) { scanClose(); S.closedAt = now; close(); }   /* it closes by itself: you are back where you were */
        }
    }
    /* the points the model found, as glowing dots in the ring (mirrored, as in a mirror): never the camera picture itself */
    function drawPts() {
        const K = S.scan; if (!K) return; const cv = K.cv, g = cv.getContext && cv.getContext('2d'); if (!g) return;
        g.clearRect(0, 0, 300, 300);
        const lm = S.pts; if (!lm || !lm.length) return;
        let x0 = 1, x1 = 0, y0 = 1, y1 = 0; for (const p of lm) { if (!p) continue; if (p.x < x0) x0 = p.x; if (p.x > x1) x1 = p.x; if (p.y < y0) y0 = p.y; if (p.y > y1) y1 = p.y; }
        const k = 190 / Math.max(1e-3, Math.max(x1 - x0, y1 - y0)), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
        const P = p => [150 - (p.x - cx) * k, 150 + (p.y - cy) * k];
        g.fillStyle = S.cr && S.cr.done ? '#7dffb0' : '#8ff4ff'; g.shadowColor = g.fillStyle; g.shadowBlur = 6;
        const step = lm.length > 100 ? 4 : 1;
        for (let i = 0; i < lm.length; i += step) { const p = lm[i]; if (!p) continue; const q = P(p); g.beginPath(); g.arc(q[0], q[1], lm.length > 100 ? 1.3 : 3.2, 0, 6.3); g.fill(); }
        if (lm.length === 21) {
            g.strokeStyle = 'rgba(143,244,255,.55)'; g.lineWidth = 2; g.shadowBlur = 0;
            [[0, 1, 2, 3, 4], [0, 5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [0, 17, 18, 19, 20], [5, 9, 13, 17]].forEach(ch => { g.beginPath(); ch.forEach((i, j) => { const q = P(lm[i]); if (j) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); g.stroke(); });
        }
    }

    /* ---------- the page, the pill and the gaze ring ---------- */
    function css() {
        if (D.getElementById('hfCss')) return;
        const s = D.createElement('style'); s.id = 'hfCss';
        s.textContent = '#hfVideo{position:fixed;left:0;top:0;width:2px;height:2px;opacity:.01;pointer-events:none;z-index:-1}' +
            '#hfPage{position:fixed;inset:0;z-index:100200;overflow:auto;-webkit-overflow-scrolling:touch;background:rgba(5,10,22,.9);-webkit-backdrop-filter:blur(20px);backdrop-filter:blur(20px);color:#e8f6ff;font:500 16px/1.4 -apple-system,system-ui,sans-serif}' +
            '#hfPage .hf-in{box-sizing:border-box;max-width:460px;min-height:100%;margin:0 auto;padding:calc(env(safe-area-inset-top,0px) + 64px) 18px calc(env(safe-area-inset-bottom,0px) + 22px);display:flex;flex-direction:column;gap:10px}' +
            '#hfPage h2{margin:0;font-size:24px;line-height:1.15;font-weight:700;color:#fff}#hfPage p{margin:0}#hfPage .hf-sub{color:#b9d3e4}' +
            '#hfPage .hf-q{margin-top:6px;font-weight:700;color:#fff}' +
            '#hfPage .hf-modes{display:grid;grid-template-columns:1fr 1fr;gap:8px}' +
            '#hfPage .hf-mode{display:flex;align-items:center;gap:10px;min-height:56px;padding:8px 12px;border-radius:20px;border:0;cursor:pointer;font:inherit;color:#e8f6ff;background:rgba(255,255,255,.07);box-shadow:inset 0 0 0 1px rgba(200,240,255,.16)}' +
            '#hfPage .hf-mode svg{width:30px;height:30px;flex:none;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}' +
            '#hfPage .hf-mode b{font-size:17px}' +
            '#hfPage .hf-mode[aria-checked="true"]{background:rgba(120,230,255,.16);box-shadow:inset 0 0 0 2px #7ef6ff,0 0 22px rgba(90,220,255,.25);color:#fff}' +
            /* 15 Dec 2026: the treadmill, a whole row with what it gives under its name (on the page and in the switcher) */
            '#hfPage .hf-mode[data-mode="treadmill"]{grid-column:1/-1;text-align:left}.hf-mt{display:flex;flex-direction:column;gap:2px;min-width:0}.hf-mt small{font-size:13px;line-height:1.25;font-weight:500;color:#b9d3e4}' +
            '#hfPage .hf-how{font-size:15px;line-height:1.35;color:#d6ecf7;min-height:2.7em}' +
            '#hfPage .hf-sens{display:grid;grid-template-columns:1fr;gap:2px}#hfPage .hf-sens input{width:100%;height:40px;margin:0;accent-color:#7ef6ff}' +
            '#hfPage .hf-ends{display:flex;justify-content:space-between;font-size:14px;color:#b9d3e4}' +
            '#hfPage .hf-try{padding:12px 14px;border-radius:20px;background:rgba(255,255,255,.06);box-shadow:inset 0 0 0 1px rgba(200,240,255,.14)}#hfPage .hf-try[hidden]{display:none}' +
            '#hfPage .hf-tl{display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:14px;color:#b9d3e4;margin-bottom:10px}' +
            '#hfPage .hf-lamp{width:14px;height:14px;border-radius:50%;background:rgba(255,255,255,.16);flex:none}#hfPage .hf-lamp.on{background:#ffe08a;box-shadow:0 0 14px #ffd060}#hfPage .hf-lamp.slow{background:#8fb8ff;box-shadow:0 0 14px #6f9cff}' +
            '#hfPage .hf-bar{position:relative;height:26px;border-radius:99px;background:rgba(255,255,255,.1)}#hfPage .hf-bar::before{content:"";position:absolute;left:50%;top:4px;bottom:4px;width:2px;margin-left:-1px;background:rgba(255,255,255,.3)}' +
            '#hfPage .hf-knob{position:absolute;top:2px;left:50%;width:22px;height:22px;margin-left:-11px;border-radius:50%;background:#7ef6ff;box-shadow:0 0 14px rgba(126,246,255,.8);will-change:transform}#hfPage .hf-knob.no{background:#ffb866;box-shadow:none}' +
            '#hfPage .hf-state{min-height:1.4em;color:#fff}#hfPage .hf-state.err{color:#ffc3b8}#hfPage .hf-state:empty{display:none}' +
            '#hfPage .hf-go{min-height:54px;border-radius:99px;border:0;cursor:pointer;font:inherit;font-weight:700;font-size:18px;color:#03202a;background:linear-gradient(180deg,#a6f6ff,#3cc9e0);box-shadow:inset 0 1px 0 rgba(255,255,255,.65),0 6px 24px rgba(60,200,230,.35)}' +
            '#hfPage .hf-go.off{color:#fff;background:rgba(255,255,255,.1);box-shadow:inset 0 0 0 1px rgba(255,255,255,.3)}#hfPage .hf-go:disabled{opacity:.6}#hfPage .hf-go[hidden]{display:none}' +
            '#hfPage .hf-priv,#hfPage .hf-more{font-size:14px;color:#b9d3e4}' +
            '#hfPage button:focus-visible,#hfPage input:focus-visible,#hfDot:focus-visible,#hfScan button:focus-visible{outline:2px solid #9ff6ff;outline-offset:3px}' +
            '#hfPage .hf-back,#hfScan .hf-back{position:absolute;z-index:3;left:calc(env(safe-area-inset-left,0px) + 14px);top:calc(env(safe-area-inset-top,0px) + 10px);width:44px;height:44px;border-radius:50%;border:0;cursor:pointer;color:#fff;background:rgba(255,255,255,.12);font-size:22px}' +
            /* the pill: at the top, in view at Home and in the ride (below the ride's own top rows), never under a finger's way */
            '#hfDot{position:fixed;z-index:100150;left:50%;top:calc(env(safe-area-inset-top,0px) + 12px);transform:translateX(-50%);display:flex;align-items:center;gap:8px;height:44px;padding:0 14px 0 12px;border-radius:99px;border:0;cursor:pointer;color:#fff;font:700 15px/1 -apple-system,system-ui,sans-serif;background:rgba(6,14,26,.62);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);box-shadow:inset 0 0 0 1px rgba(125,255,176,.45),0 0 18px rgba(93,255,155,.25);white-space:nowrap}' +
            'html.lr-on #hfDot{top:calc(env(safe-area-inset-top,0px) + 104px)}' +
            '#hfDot[hidden]{display:none}#hfDot i{width:10px;height:10px;border-radius:50%;background:#5dff9b;box-shadow:0 0 10px #5dff9b;animation:hfLive 1.6s ease-in-out infinite}#hfDot.no{box-shadow:inset 0 0 0 1px rgba(255,184,102,.5)}#hfDot.no i{background:#ffb866;box-shadow:0 0 10px #ffb866}' +
            '#hfDot svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linejoin:round;stroke-linecap:round}#hfDot .hf-stop{display:flex;align-items:center;gap:6px;padding-left:8px;border-left:1px solid rgba(255,255,255,.25)}#hfDot .hf-stop::before{content:"";width:9px;height:9px;border-radius:2px;background:#fff}' +
            '@keyframes hfLive{50%{opacity:.45}}' +
            /* 10 Dec 2026: the pill's two buttons (the way: opens the switcher; Stop), the switcher under it, the lock-in timer */
            '#hfDot>button{all:unset;box-sizing:border-box;display:flex;align-items:center;gap:8px;height:44px;cursor:pointer;color:#fff;font:inherit}#hfDot .hf-swb{padding-right:2px}#hfDot .hf-mic{display:flex;color:#9ff6ff}#hfDot .hf-mic[hidden]{display:none}#hfDot .hf-mic svg{width:16px;height:16px}' +
            '#hfDot>button:focus-visible{outline:2px solid #9ff6ff;outline-offset:2px;border-radius:99px}' +
            '#hfSw{position:fixed;z-index:100160;left:50%;top:calc(env(safe-area-inset-top,0px) + 62px);transform:translateX(-50%);width:min(92vw,380px);box-sizing:border-box;padding:12px;border-radius:24px;color:#fff;font:600 14px/1.2 -apple-system,system-ui,sans-serif;background:rgba(6,14,26,.82);-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px);box-shadow:inset 0 0 0 1px rgba(200,240,255,.22),0 12px 40px rgba(0,0,0,.45)}' +
            'html.lr-on #hfSw{top:calc(env(safe-area-inset-top,0px) + 154px)}' +
            '#hfSw .hfw-q{margin:0 2px 8px;color:#b9d3e4;font-weight:600}#hfSw .hfw-row{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}' +
            '#hfSw .hfw-m{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;min-height:64px;padding:6px 2px;border:0;border-radius:16px;cursor:pointer;color:#e8f6ff;font:inherit;background:rgba(255,255,255,.07);box-shadow:inset 0 0 0 1px rgba(200,240,255,.16)}' +
            '#hfSw .hfw-m svg{width:26px;height:26px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}#hfSw .hfw-m b{font-size:13px}' +
            '#hfSw .hfw-m[aria-pressed="true"]{background:rgba(120,230,255,.16);box-shadow:inset 0 0 0 2px #7ef6ff;color:#fff}' +
            '#hfSw .hfw-m[data-mode="treadmill"]{grid-column:1/-1;flex-direction:row;justify-content:flex-start;gap:10px;min-height:56px;padding:8px 12px;text-align:left}#hfSw .hfw-m[data-mode="treadmill"] small{font-size:12px}' +
            '#hfDot .hf-sh{display:flex;color:#9ff6ff;filter:drop-shadow(0 0 6px #5fe6ff)}#hfDot .hf-sh[hidden]{display:none}#hfDot .hf-sh svg{width:18px;height:18px}' +
            '#hfSw .hfw-more{display:block;width:100%;min-height:44px;margin-top:8px;border:0;border-radius:14px;cursor:pointer;color:#cfe8f5;font:inherit;background:rgba(255,255,255,.05)}' +
            '#hfSw button:focus-visible{outline:2px solid #9ff6ff;outline-offset:2px}' +
            '#hfScan .hfs-time{margin:0 0 4px;min-height:1.2em;font:750 34px/1.1 -apple-system,system-ui,sans-serif;color:#8ff4ff;font-variant-numeric:tabular-nums;letter-spacing:.02em}#hfScan .hfs-time.w{font-size:17px;color:#ffd9a0}#hfScan.done .hfs-time{visibility:hidden}' +
            '#hfGaze{position:fixed;z-index:100140;left:0;top:0;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;pointer-events:none;box-shadow:inset 0 0 0 2px rgba(143,244,255,.55),0 0 16px rgba(143,244,255,.35);will-change:transform;transition:opacity .3s}#hfGaze[hidden]{display:none}' +
            /* the lock-in */
            '#hfScan{position:fixed;inset:0;z-index:100300;overflow:hidden;color:#eafaff;font:500 16px/1.4 -apple-system,system-ui,sans-serif;background:radial-gradient(70% 45% at 50% 42%,rgba(60,190,230,.30) 0%,rgba(40,120,180,.14) 45%,rgba(0,0,0,0) 80%),#02060d}' +
            '#hfScan::before{content:"";position:absolute;inset:-20%;background:radial-gradient(40% 30% at 28% 26%,rgba(90,220,255,.3),transparent 70%),radial-gradient(35% 28% at 74% 70%,rgba(170,120,255,.3),transparent 70%),radial-gradient(30% 22% at 70% 18%,rgba(120,255,220,.12),transparent 70%);animation:hfDrift 9s ease-in-out infinite alternate;pointer-events:none}' +
            '@keyframes hfDrift{to{transform:translate(4%,-3%) scale(1.06)}}' +
            '#hfScan .hfs-stage{position:absolute;left:50%;top:40%;width:min(72vw,300px,46vh);aspect-ratio:1;transform:translate(-50%,-50%);transition:opacity .4s,transform .5s}' +
            '#hfScan .hfs-ring{position:absolute;inset:0;width:100%;height:100%}#hfScan .hfs-ring line{stroke:rgba(200,240,255,.2);stroke-width:3.2;stroke-linecap:round;transition:stroke .25s}#hfScan .hfs-ring line.on{stroke:#8ff4ff;filter:drop-shadow(0 0 3px #5fe6ff)}' +
            '#hfScan.done .hfs-ring line{stroke:#7dffb0;filter:drop-shadow(0 0 4px #4dff94)}' +
            '#hfScan .hfs-glass{position:absolute;inset:16%;border-radius:50%;overflow:hidden;background:radial-gradient(circle at 35% 30%,rgba(255,255,255,.16),rgba(120,220,255,.05) 45%,rgba(4,16,30,.6) 75%);box-shadow:inset 0 0 0 1px rgba(200,240,255,.25),inset 0 -12px 30px rgba(90,220,255,.12),0 0 40px rgba(90,220,255,.15)}' +
            '#hfScan .hfs-glass canvas{position:absolute;inset:0;width:100%;height:100%}' +
            '#hfScan .hfs-glyph{position:absolute;inset:22%;opacity:.35;transition:opacity .4s}#hfScan.seen .hfs-glyph{opacity:.08}#hfScan .hfs-glyph svg{width:100%;height:100%;fill:none;stroke:#bff6ff;stroke-width:1.2;stroke-linecap:round;stroke-linejoin:round}' +
            '#hfScan .hfs-sweep{position:absolute;left:0;right:0;top:0;height:22%;background:linear-gradient(180deg,transparent,rgba(143,244,255,.28) 80%,rgba(200,255,255,.7));animation:hfSweep 1.8s cubic-bezier(.45,0,.55,1) infinite}#hfScan.done .hfs-sweep{display:none}' +
            '@keyframes hfSweep{0%{transform:translateY(-100%)}100%{transform:translateY(460%)}}' +
            '#hfScan .hfs-ok{position:absolute;left:50%;top:50%;width:34%;height:34%;transform:translate(-50%,-50%) scale(.6);opacity:0;transition:opacity .3s,transform .45s cubic-bezier(.2,1.4,.4,1)}#hfScan .hfs-ok path{fill:none;stroke:#7dffb0;stroke-width:4.5;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:44;stroke-dashoffset:44;transition:stroke-dashoffset .5s .15s ease-out;filter:drop-shadow(0 0 6px #4dff94)}' +
            '#hfScan.done .hfs-ok{opacity:1;transform:translate(-50%,-50%) scale(1)}#hfScan.done .hfs-ok path{stroke-dashoffset:0}#hfScan.done canvas{opacity:.25}' +
            '#hfScan .hfs-txt{position:absolute;left:0;right:0;top:calc(40% + min(36vw,150px,23vh) + 18px);padding:0 24px;text-align:center;transition:top .4s}' +
            '#hfScan h2{margin:0 0 6px;font-size:26px;line-height:1.15;font-weight:750;color:#fff}#hfScan p{margin:0}#hfScan .hfs-s{color:#bcd8e8}#hfScan .hfs-need{min-height:1.4em;margin-top:8px;color:#ffd9a0;font-weight:600}' +
            /* 13 Dec 2026 (Emmanuel: "it says this might take a few minutes, and there's never a loading mechanism, like a loading sign"):
               while the camera starts and the model loads, a turning ring sits before the words (the app's .lw-spin look) */
            '#hfScan .hfs-need.hf-wait::before,#hfPage .hf-state.hf-wait::before{content:"";display:inline-block;width:20px;height:20px;margin-right:10px;box-sizing:border-box;border-radius:50%;border:2.5px solid rgba(255,255,255,.22);border-top-color:#8ff4ff;vertical-align:-4px;animation:hfSpin .8s linear infinite}' +
            '@keyframes hfSpin{to{transform:rotate(360deg)}}@media (prefers-reduced-motion:reduce){:root #hfScan .hfs-need.hf-wait::before,:root #hfPage .hf-state.hf-wait::before{animation:hfSpin 2.4s linear infinite!important}}' +
            '#hfScan .hfs-retry{margin-top:14px;min-height:50px;padding:0 28px;border-radius:99px;border:0;cursor:pointer;font:inherit;font-weight:700;font-size:17px;color:#03202a;background:linear-gradient(180deg,#a6f6ff,#3cc9e0)}#hfScan .hfs-retry[hidden]{display:none}' +
            '#hfScan .hfs-dot{display:none;position:absolute;left:0;top:0;width:60px;height:60px;margin:-30px 0 0 -30px;transition:transform .55s cubic-bezier(.3,.9,.3,1)}' +
            '#hfScan .hfs-dot i{position:absolute;inset:17px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,#9ff6ff 40%,#2bb8d8 75%);box-shadow:0 0 18px #5fe6ff,0 0 40px rgba(95,230,255,.5);animation:hfPulse 1.1s ease-in-out infinite}' +
            '#hfScan .hfs-dot svg{position:absolute;inset:0;transform:rotate(-90deg)}#hfScan .hfs-dot circle{fill:none;stroke:#8ff4ff;stroke-width:3;stroke-linecap:round;stroke-dasharray:163.4;stroke-dashoffset:163.4}' +
            '@keyframes hfPulse{50%{transform:scale(.8)}}' +
            /* the eyes: the dots take the screen; the ring comes back for "Locked in" */
            '#hfScan.m-eyes .hfs-stage{top:50%}#hfScan.m-eyes .hfs-dot{display:block;z-index:2}#hfScan.m-eyes:not(.done):not(.mid) .hfs-stage{opacity:0;transform:translate(-50%,-50%) scale(.8)}#hfScan.m-eyes.mid .hfs-glyph{display:none}#hfScan.m-eyes.done .hfs-dot,#hfScan.m-eyes.fail .hfs-dot{display:none}' +
            '#hfScan.m-eyes:not(.done):not(.fail) .hfs-txt{top:calc(50% - 3.2em)}#hfScan.m-eyes.mid:not(.done):not(.fail) .hfs-txt{top:calc(50% + min(36vw,150px,23vh) + 18px)}#hfScan.m-eyes.done .hfs-txt{top:calc(50% + min(36vw,150px,23vh) + 18px)}' +
            '#hfScan.m-eyes.fail .hfs-txt{top:40%}' +
            '@media (max-height:700px){#hfPage .hf-in{padding-top:calc(env(safe-area-inset-top,0px) + 56px);gap:7px}#hfPage h2{font-size:20px}#hfPage .hf-sub,#hfPage .hf-priv,#hfPage .hf-how{font-size:14px;line-height:1.3}#hfPage .hf-q{margin-top:2px}#hfPage .hf-mode{min-height:48px;padding:6px 12px}#hfPage .hf-sens input{height:34px}#hfPage .hf-go{min-height:48px}#hfScan h2{font-size:22px}#hfPage .hf-mt small{display:none}}' +
            /* 15 Dec 2026: with the fifth way (Treadmill) Start still fits a small phone without scrolling: on a short screen its row is
               just its name like the other four (what it does is the line under the ways), and on the smallest the gaps close up a little */
            '@media (max-height:600px){#hfPage .hf-in{gap:5px}#hfPage .hf-modes{gap:6px}#hfPage .hf-mode{min-height:44px}}' +
            '@media (max-height:500px){#hfScan .hfs-stage{left:32%;top:50%;width:min(38vw,72vh)}#hfScan .hfs-txt{left:52%;right:0;top:50%!important;transform:translateY(-50%);text-align:left}#hfScan.m-eyes:not(.done):not(.fail) .hfs-txt{left:0;text-align:center;top:50%!important}#hfDot{top:calc(env(safe-area-inset-top,0px) + 8px)}html.lr-on #hfDot{top:calc(env(safe-area-inset-top,0px) + 62px)}}';
        (D.head || H).appendChild(s);
    }
    function build() {
        css();
        const p = D.createElement('div'); p.id = 'hfPage'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-modal', 'true');
        p.innerHTML = '<div class="hf-in"><button type="button" class="hf-back" data-bx>‹</button><h2></h2><p class="hf-sub"></p>' +
            '<p class="hf-q hf-q1" id="hfQ1"></p><div class="hf-modes" role="radiogroup" aria-labelledby="hfQ1">' + C.MODES.map(m => '<button type="button" class="hf-mode" role="radio" data-mode="' + m + '">' + wayHtml(m) + '</button>').join('') + '</div><p class="hf-how" aria-live="polite"></p>' +
            '<p class="hf-q hf-q2" id="hfQ2"></p><div class="hf-sens"><input type="range" min="1" max="5" step="1" aria-labelledby="hfQ2"><div class="hf-ends" aria-hidden="true"><span class="hf-e1"></span><span class="hf-e2"></span></div></div>' +
            '<div class="hf-try" hidden><div class="hf-tl"><span></span><i class="hf-lamp"></i></div><div class="hf-bar" aria-hidden="true"><i class="hf-knob"></i></div></div>' +
            '<p class="hf-state" role="status" aria-live="polite"></p><button type="button" class="hf-go"></button><button type="button" class="hf-go off hf-re" hidden></button><p class="hf-priv"></p><p class="hf-more"></p></div>';
        const q = s => p.querySelector(s);
        S.page = { root: p, h: q('h2'), sub: q('.hf-sub'), q1: q('.hf-q1'), q2: q('.hf-q2'), modes: [...p.querySelectorAll('.hf-mode')], how: q('.hf-how'), range: q('input'), e1: q('.hf-e1'), e2: q('.hf-e2'), tr: q('.hf-try'), trL: q('.hf-tl span'), lamp: q('.hf-lamp'), knob: q('.hf-knob'), state: q('.hf-state'), go: q('.hf-go'), re: q('.hf-re'), more: q('.hf-more'), priv: q('.hf-priv'), back: q('.hf-back') };
        S.page.back.addEventListener('click', close);
        S.page.modes.forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));
        S.page.range.addEventListener('input', () => { pref.sens = C.sens(S.page.range.value); S.steer.set({ sens: pref.sens }); LS.set(pref); paint(); });
        S.page.go.addEventListener('click', () => { if (S.phase === 'off') start(false); else off(false); });
        S.page.re.addEventListener('click', () => { if (S.phase === 'on') { S.keep = null; S.steer.reset(); scanOpen(); } });
        p.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
        D.body.appendChild(p);
    }
    async function setMode(m) {
        if (C.MODES.indexOf(m) < 0 || m === pref.mode) return;
        pref.mode = m; LS.set(pref); S.m = null; S.raw = null; S.keep = null; S.track = null; S.steer.set({ mode: m }); S.pc.reset(); S.gd.reset(); S.hold = null; letGo(); paint();
        if (S.phase === 'on' && !S.fake && !S.models[C.kindOf(m)]) {   /* the other model: a moment */
            const gen = S.gen; S.phase = 'loading'; paint();
            try { await model(C.kindOf(m)); } catch (e) { if (gen === S.gen) { camOff(); S.phase = 'off'; S.err = 'load'; paint(); } return; }
            if (gen === S.gen && S.phase === 'loading') { S.phase = 'on'; S.last = 0; paint(); kick(); }
        }
    }
    function paint() {
        dotPaint(); if (S.scan) scanText();   /* the lock-in screen follows the phase too (asking -> loading) */
        const P = S.page; if (!P || !S.open) return;
        const t = tx(), md = pref.mode;
        P.root.setAttribute('aria-label', t.title); P.h.textContent = t.title; P.sub.textContent = t.sub; P.q1.textContent = t.q1; P.q2.textContent = t.q2;
        P.back.setAttribute('aria-label', t.back);
        P.modes.forEach(b => { const m = b.dataset.mode; b.setAttribute('aria-checked', m === md ? 'true' : 'false'); b.querySelector('b').textContent = t.mode[m]; const sm = b.querySelector('small'); if (sm) sm.textContent = t.ben; });
        P.how.textContent = t.how[md];
        P.range.value = pref.sens; P.range.setAttribute('aria-valuetext', pref.sens + ' / 5'); P.e1.textContent = t.big; P.e2.textContent = t.small;
        const live = S.phase === 'on';
        P.tr.hidden = !live; P.trL.textContent = t.tryIt;
        P.go.textContent = S.phase === 'off' ? t.start : t.off; P.go.classList.toggle('off', S.phase !== 'off'); P.go.disabled = RM() && S.phase === 'off';
        P.re.hidden = !live; P.re.textContent = t.again;
        P.more.textContent = t.tips + ' ' + t.micP; P.priv.textContent = t.priv;
        statePaint();
    }
    function statePaint() {
        const P = S.page; if (!P || !S.open) return; const t = tx(), md = pref.mode;
        let s = '', err = false;
        if (RM() && S.phase === 'off') { s = t.err.rm; err = true; }
        else if (S.phase === 'off' && S.err) { s = t.err[S.err] || t.err.fail; err = true; }
        else if (S.phase === 'asking') s = t.asking;
        else if (S.phase === 'loading') s = t.loading;
        else if (S.phase === 'on') s = !S.out.seen ? t.lost[lostK(md)] : !S.out.ready ? t.scan[md].s : t.see(t.fast[md]);
        if (P.state.textContent !== s) P.state.textContent = s;
        P.state.classList.toggle('hf-wait', S.phase === 'asking' || S.phase === 'loading');
        P.state.classList.toggle('err', err);
    }
    function tryPaint() {
        const P = S.page; if (!P) return; const o = S.out, w = P.knob.parentNode.clientWidth || 300;
        P.knob.style.transform = 'translateX(' + (o.x * (w / 2 - 13)).toFixed(1) + 'px)'; P.knob.classList.toggle('no', !o.seen);
        P.lamp.classList.toggle('on', !!o.go); P.lamp.classList.toggle('slow', !!o.slow); statePaint();
    }
    /* the pill (10 Dec 2026, Emmanuel: "click on ... the profile label, not stop ... change the control to eyes or to fingers ... not always
       having to go back"): the way's icon and name open the switcher right there; Stop turns the camera off. A small mic shows while it
       listens for "play". */
    function dotPaint() {
        const show = S.phase === 'on' && !S.open;
        if (!S.dot) {
            if (!show) return; css();
            const b = D.createElement('div'); b.id = 'hfDot'; b.setAttribute('role', 'group'); b.setAttribute('data-no-bx', '');
            b.innerHTML = '<button type="button" class="hf-swb" aria-haspopup="true" aria-expanded="false"><i></i><span class="hf-ic"></span><span class="hf-way"></span><span class="hf-sh" hidden>' + ICON.shield + '</span><span class="hf-mic" hidden>' + ICON.mic + '</span></button><button type="button" class="hf-stop"></button>';
            b.querySelector('.hf-stop').addEventListener('click', e => { e.stopPropagation(); off(true); });
            b.querySelector('.hf-swb').addEventListener('click', e => { e.stopPropagation(); if (S.sw) swClose(); else swOpen(); });
            b.addEventListener('pointerdown', e => e.stopPropagation());   /* never a jump, a crumb or a steer */
            D.body.appendChild(b); S.dot = b;
        }
        if (S.dot.hidden === show) S.dot.hidden = !show;
        if (!show) { swClose(); return; }
        const no = !S.out.seen; if (S.dot.classList.contains('no') !== no) S.dot.classList.toggle('no', no);
        const t = tx(), md = mode(), sw = S.dot.querySelector('.hf-swb'), ic = S.dot.querySelector('.hf-ic'), way = S.dot.querySelector('.hf-way'), st = S.dot.querySelector('.hf-stop'), mic = S.dot.querySelector('.hf-mic');
        if (S.dot.getAttribute('aria-label') !== t.dot) S.dot.setAttribute('aria-label', t.dot);
        const shUp = tread(md) && !!S.out.shield, sh = S.dot.querySelector('.hf-sh');
        if (sh.hidden === shUp) sh.hidden = !shUp;   /* 15 Dec 2026: the weights' shield is up */
        const sl = t.swA + ': ' + t.mode[md] + (shUp ? '. ' + t.shieldOn : '') + (S.v.on ? '. ' + t.mic : ''); if (sw.getAttribute('aria-label') !== sl) sw.setAttribute('aria-label', sl);
        if (ic.dataset.m !== md) { ic.dataset.m = md; ic.innerHTML = ICON[md]; }
        if (way.textContent !== t.mode[md]) way.textContent = t.mode[md];
        if (mic.hidden === !!S.v.on) mic.hidden = !S.v.on;
        if (st.textContent !== t.stop) { st.textContent = t.stop; st.setAttribute('aria-label', t.stopA); }
    }
    function swOpen() {
        if (S.sw || !S.dot) return; css();
        const t = tx(), md = mode(), p = D.createElement('div'); p.id = 'hfSw'; p.setAttribute('role', 'group'); p.setAttribute('aria-label', t.swA);
        p.innerHTML = '<p class="hfw-q">' + t.sw + '</p><div class="hfw-row">' + C.MODES.map(m => '<button type="button" class="hfw-m" data-mode="' + m + '" aria-pressed="' + (m === md) + '">' + wayHtml(m, t) + '</button>').join('') + '</div><button type="button" class="hfw-more">' + t.more + '</button>';
        p.addEventListener('pointerdown', e => e.stopPropagation());
        p.addEventListener('click', e => { e.stopPropagation(); const b = e.target.closest('button'); if (!b) return; if (b.classList.contains('hfw-more')) { swClose(); open(); return; } pickWay(b.dataset.mode); });
        p.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); swClose(); } });
        D.body.appendChild(p); S.sw = p;
        S.dot.querySelector('.hf-swb').setAttribute('aria-expanded', 'true');
        try { (p.querySelector('[aria-pressed="true"]') || p.querySelector('button')).focus({ preventScroll: true }); } catch (e) { }
        setTimeout(() => D.addEventListener('pointerdown', swAway, true), 0);
    }
    function swAway(e) { if (S.sw && !S.sw.contains(e.target) && !(S.dot && S.dot.contains(e.target))) swClose(); }
    function swClose() { D.removeEventListener('pointerdown', swAway, true); if (!S.sw) return; S.sw.remove(); S.sw = null; if (S.dot) S.dot.querySelector('.hf-swb').setAttribute('aria-expanded', 'false'); }
    /* another way while it is on: only that way is locked in, right where you are (at Home or in the ride) */
    async function pickWay(m) {
        swClose(); if (C.MODES.indexOf(m) < 0 || m === pref.mode) return;
        await setMode(m);
        if (S.phase === 'on' && pref.mode === m) { S.keep = null; S.steer.reset(); scanOpen(); }
    }
    /* where it thinks you look (eyes, locked): a faint ring, so you can see it follows */
    function gazePaint() {
        const o = S.out, show = S.phase === 'on' && !S.open && !S.cal && o.seen && o.sx != null && !RM();
        if (!S.gz) { if (!show) return; css(); const g = D.createElement('i'); g.id = 'hfGaze'; g.setAttribute('aria-hidden', 'true'); D.body.appendChild(g); S.gz = g; }
        if (S.gz.hidden === show) S.gz.hidden = !show;
        if (show) S.gz.style.transform = 'translate(' + (Math.max(0, Math.min(1, o.sx)) * W.innerWidth).toFixed(0) + 'px,' + (Math.max(0, Math.min(1, o.sy)) * W.innerHeight).toFixed(0) + 'px)';
    }
    function open(o) {
        if (S.open) return true;
        if (riding() && !(o && o.ride)) return false;   /* in the ride only from its own three taps on her (stream-ride.js), which hold the ride */
        try { if (W.LowiTutorial && W.LowiTutorial.isOn && W.LowiTutorial.isOn()) return false; } catch (e) { }
        letGo();
        if (!S.page) build();
        /* the second of the two taps that opened it must not press what appears under the finger */
        { const r = S.page.root; r.style.pointerEvents = 'none'; setTimeout(() => { r.style.pointerEvents = ''; }, 450); }
        S.open = true; S.page.root.hidden = false; if (S.phase === 'paused') resume();
        paint(); kick();
        try { (S.page.modes.find(b => b.dataset.mode === pref.mode) || S.page.go).focus({ preventScroll: true }); } catch (e) { }
        return true;
    }
    /* three quick taps on her (jelly-home.js, 10 Dec 2026): straight on with the way used last (Head the first time): the camera, the
       lock-in with its timer, then back at Home where she follows you. Already on: its settings page. A problem (no camera, refused,
       Reduce Motion): the page, which says it in words. */
    function quick() {
        if (riding()) return false;
        try { if (W.LowiTutorial && W.LowiTutorial.isOn && W.LowiTutorial.isOn()) return false; } catch (e) { }
        if (S.phase === 'on' || S.phase === 'asking' || S.phase === 'loading') return open();
        if (S.phase === 'paused') { resume(); return true; }
        if (RM()) return open();
        letGo(); start(false); return true;
    }
    function close() {
        if (!S.open) return;
        if (S.cal) { off(false); }   /* Back during the lock-in: nothing half on */
        S.open = false; S.closedAt = performance.now(); S.goT = 0;
        if (S.page) { S.page.root.remove(); S.page = null; }   /* gone from the page: nothing left open for Back to find */
        dotPaint();
        try { W.dispatchEvent(new CustomEvent('lowi:hf-closed')); } catch (e) { }   /* a ride held for it goes on */
    }
    D.addEventListener('visibilitychange', () => { if (D.hidden) pause(); else resume(); });
    /* back at Home or in the ride: the camera comes back by itself */
    setInterval(() => { if (S.phase === 'paused' && !D.hidden && (riding() || atHome())) resume(); }, 1500);
    W.addEventListener('lowi:lang', () => { paint(); scanText(); });
    W.addEventListener('pagehide', () => off(false));

    W.LowiHandsFree = { open, quick, close, start: () => start(false), off: () => off(false), setMode, isOn: () => S.phase === 'on',
        look: () => ({ open: S.open, phase: S.phase, err: S.err, mode: pref.mode, sens: pref.sens, out: Object.assign({}, S.out), cam: !!S.stream, cost: Math.round(S.cost), models: Object.keys(S.models), dot: !!(S.dot && !S.dot.hidden), sw: !!S.sw, voice: { ok: S.v.ok, on: S.v.on, can: !!SRec(), heard: S.v.heard }, mine: S.mine,
            scan: S.cal ? Object.assign({}, S.cr, { rest: undefined, gaze: undefined, track: undefined, gazeOk: !!(S.cr && S.cr.gaze) }) : null, locked: !!S.keep,
            tread: tread(pref.mode) ? Object.assign(S.pc.out(), { shield: !!S.out.shield, hold: S.hold, hand: !!S.models.hand, handErr: S.hErr }) : null }),
        /* tests and probes: what a camera picture would have given (read.<mode>'s result, or for Hand / Finger the hand from
           read.hands), with no camera at all; _pts: points to draw in the lock-in ring */
        _fake: on => { S.fake = !!on; }, _feed: m => { S.raw = m; S.m = m && handy(mode()) && isFinite(m.cx) ? C.handM(m, mode()) : m; }, _pts: p => { S.pts = p; }, _said: () => said(),
        /* 15 Dec 2026, Treadmill: one camera picture's head (read.head's result, its time in seconds) for the pace, and one picture's
           hands (the hand model's landmark lists) for the shield, with no camera */
        _bob: (m, t) => { S.m = m; S.raw = m; if (!S.cal) S.pc.feed(m, t); }, _hands: list => { S.hold = C.holdingWeights(list, { asp: 4 / 3, face: S.m && isFinite(S.m.y) ? { y: S.m.y, size: S.m.size } : null }); S.holdT = performance.now(); } };
})();
