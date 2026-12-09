/* LOWiSPIKE · play without hands (9 Dec 2026). Emmanuel: "When I double click on it, on the companion ... after the bubbles have
   disappeared, that should turn on my camera so that the camera can see my motion ... for disabled people, for like me, my left arm
   is paralyzed ... I want to be able to control my companion ... with my eyes, or with my head, or with my hands not touching the
   screen ... I can pick on eyes, I can select the sensitivity."

   - Two quick taps on her at Home, with the menu gone (jelly-home.js), open one full page (#hfPage, not a pop-up): what do you steer
     with (Head, Eyes, Hand), how small a move is enough (1 to 5), Start. One tap on her is what it always was.
   - Start turns the FRONT camera on. Its pictures are read on this phone by the model the Move mirror already uses (MediaPipe,
     vendor/mediapipe-0.10.14: the face model for Head and Eyes, the body model for Hand) and thrown away at once: nothing is sent,
     nothing is saved, no picture is ever shown. Only the way and the sensitivity are remembered (lowi.handsfree.v1).
   - While it is on a small dot with a camera sits at the bottom left (green: it sees you, amber: it does not). A tap on it turns
     the camera off at once. The page has the same switch.
   - The page shows a try-out bar: a dot that follows you, and a light for the fast move. Way and sensitivity change live.
   - In the stream ride it steers her (LowiStreamRide.steer: left, right, fly fast; she jumps the red cells by herself; the fast
     move held on the score card rides again). At Home she swims to the side you steer, and the fast move held for a second starts
     the ride (LowiJellyHome.ride, the same as the long press). No XP for any of it.
   - The camera is let go whenever the app is in the background or you are neither at Home nor in the ride, and comes back by itself.
   The maths (dead zone, sensitivity, smoothing, the fast move) is ride-hands-free-core.js.
   Honest limits: Eyes reads left, right and narrowed eyes, not the spot you look at. Probe: LowiHandsFree.look(). */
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
        sub: T('Steer her in the ride with your head, your eyes or a hand held up.', 'Lenk sie bei der Fahrt mit dem Kopf, den Augen oder einer erhobenen Hand.', 'Guíala en el viaje con la cabeza, los ojos o una mano levantada.'),
        q1: T('What do you steer with?', 'Womit lenkst du?', '¿Con qué la guías?'),
        q2: T('How small a move is enough?', 'Wie klein darf die Bewegung sein?', '¿Qué tan pequeño puede ser el movimiento?'),
        big: T('Big moves', 'Große Bewegung', 'Movimiento grande'), small: T('Small moves', 'Kleine Bewegung', 'Movimiento pequeño'),
        sens: T('Sensitivity', 'Empfindlichkeit', 'Sensibilidad'),
        mode: { head: T('Head', 'Kopf', 'Cabeza'), eyes: T('Eyes', 'Augen', 'Ojos'), hand: T('Hand', 'Hand', 'Mano') },
        how: {
            head: T('Tilt your head a little left or right. Lean forward to go fast.', 'Neig den Kopf ein wenig nach links oder rechts. Beug dich vor: schneller.', 'Inclina un poco la cabeza a la izquierda o a la derecha. Inclínate hacia delante: más rápido.'),
            eyes: T('Look left or right. Narrow your eyes to go fast. It reads left and right, not the exact spot, and needs good light.', 'Schau nach links oder rechts. Augen schmal machen: schneller. Es erkennt links und rechts, nicht den genauen Punkt, und braucht gutes Licht.', 'Mira a la izquierda o a la derecha. Entrecierra los ojos: más rápido. Reconoce izquierda y derecha, no el punto exacto, y necesita buena luz.'),
            hand: T('Hold a hand up and move it left or right. Push it towards the phone to go fast.', 'Halt eine Hand hoch und beweg sie nach links oder rechts. Schieb sie zum Handy: schneller.', 'Levanta una mano y muévela a la izquierda o a la derecha. Empújala hacia el móvil: más rápido.')
        },
        fast: { head: T('lean forward', 'beug dich vor', 'inclínate hacia delante'), eyes: T('narrow your eyes', 'mach die Augen schmal', 'entrecierra los ojos'), hand: T('push your hand forward', 'schieb die Hand nach vorn', 'empuja la mano hacia delante') },
        start: T('Start', 'Start', 'Empezar'), off: T('Turn camera off', 'Kamera ausschalten', 'Apagar la cámara'), back: T('Back', 'Zurück', 'Volver'),
        priv: T('Uses the front camera on this phone only. Nothing is sent, nothing is saved.', 'Nutzt nur die Frontkamera auf diesem Handy. Nichts wird gesendet, nichts gespeichert.', 'Usa solo la cámara frontal de este móvil. No se envía ni se guarda nada.'),
        more: T('She jumps the red cells by herself. On the score card, hold the fast move to ride again.', 'Über die roten Zellen springt sie von selbst. Auf der Ergebniskarte: die Schnell-Bewegung halten, dann fährt sie nochmal.', 'Ella salta sola las células rojas. En la tarjeta de resultado, mantén el gesto rápido para otro viaje.'),
        tryIt: T('Try it: the dot follows you', 'Probier es: der Punkt folgt dir', 'Pruébalo: el punto te sigue'),
        asking: T('Starting the camera…', 'Kamera startet…', 'Iniciando la cámara…'),
        loading: T('Getting ready. The first time takes a moment.', 'Wird vorbereitet. Beim ersten Mal dauert es kurz.', 'Preparando. La primera vez tarda un momento.'),
        hold: T('Hold still for a moment…', 'Halt kurz still…', 'Quédate quieto un momento…'),
        see: f => T('I see you. Go back, then ' + f + ' for a second to start the ride.', 'Ich sehe dich. Geh zurück, dann ' + f + ' eine Sekunde lang: die Fahrt beginnt.', 'Te veo. Vuelve y ' + f + ' un segundo: empieza el viaje.'),
        lost: { head: T('I can\'t see your face. Hold the phone in front of you.', 'Ich sehe dein Gesicht nicht. Halt das Handy vor dich.', 'No veo tu cara. Pon el móvil delante de ti.'), hand: T('I can\'t see a raised hand. Hold one up beside your shoulder.', 'Ich sehe keine erhobene Hand. Halt eine neben die Schulter.', 'No veo una mano levantada. Levanta una junto al hombro.') },
        err: {
            rm: T('The ride is off while "Reduce Motion" is on, so there is nothing to steer.', 'Die Fahrt ist aus, solange „Bewegung reduzieren“ an ist. Dann gibt es nichts zu lenken.', 'El viaje está apagado mientras «Reducir movimiento» esté activo; no hay nada que guiar.'),
            unsupported: T('This browser gives the app no camera.', 'Dieser Browser gibt der App keine Kamera.', 'Este navegador no da cámara a la app.'),
            denied: T('The camera is not allowed. Allow it for this app in your phone\'s settings, then tap Start again.', 'Die Kamera ist nicht erlaubt. Erlaube sie für diese App in den Einstellungen und tipp nochmal auf Start.', 'La cámara no está permitida. Permítela para esta app en los ajustes y toca Empezar otra vez.'),
            nocam: T('No front camera found on this device.', 'Auf diesem Gerät wurde keine Frontkamera gefunden.', 'No se encontró cámara frontal en este dispositivo.'),
            busy: T('Another app is using the camera. Close it, then tap Start again.', 'Eine andere App nutzt die Kamera. Schließ sie und tipp nochmal auf Start.', 'Otra app usa la cámara. Ciérrala y toca Empezar otra vez.'),
            load: T('That did not load. Check your internet, then tap Start again.', 'Das hat nicht geladen. Prüf dein Internet und tipp nochmal auf Start.', 'No se cargó. Revisa tu internet y toca Empezar otra vez.'),
            fail: T('The camera did not start. Tap Start again.', 'Die Kamera ist nicht gestartet. Tipp nochmal auf Start.', 'La cámara no se inició. Toca Empezar otra vez.')
        },
        dot: T('Camera on, steering without hands. Tap to turn it off', 'Kamera an, Lenken ohne Hände. Tippen zum Ausschalten', 'Cámara encendida, guiar sin manos. Toca para apagarla'),
        offToast: T('Camera off.', 'Kamera aus.', 'Cámara apagada.')
    });
    const ICON = {
        head: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="9" r="5"/><path d="M4.5 21c1-4 4-5.5 7.5-5.5s6.5 1.5 7.5 5.5"/></svg>',
        eyes: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z"/><circle cx="12" cy="12" r="2.6"/></svg>',
        hand: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 12V5.500a1.5 1.5 0 013 0V11m0-6.500a1.5 1.5 0 013 0V11m0-5a1.5 1.5 0 013 0v8c0 4-2.5 7-6.5 7-3 0-4.5-1.5-6-4l-2-3.500a1.4 1.4 0 012.4-1.400L8 14"/></svg>',
        cam: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l1.5-2h7L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.2"/></svg>'
    };
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    const LS = { get() { try { return C.prefs(JSON.parse(W.localStorage.getItem(KEY) || 'null')); } catch (e) { return C.prefs(null); } }, set(v) { try { W.localStorage.setItem(KEY, JSON.stringify(C.prefs(v))); } catch (e) { } } };
    const toast = m => { try { if (W.LowiR2 && W.LowiR2.toast) W.LowiR2.toast(m); } catch (e) { } };
    const JH = () => W.LowiJellyHome || null, SR = () => W.LowiStreamRide || null;
    const riding = () => H.classList.contains('lr-on');
    const atHome = () => { try { const j = JH(), t = D.querySelector('.tab.active'); return !!(j && j.state && j.state().on) && (!t || t.id === 'tab-home'); } catch (e) { return false; } };

    const pref = LS.get();
    /* phase: off | asking | loading | on | paused (wanted, but the camera is let go: background, or another screen) */
    const S = { open: false, phase: 'off', err: '', steer: C.create(pref), out: { x: 0, go: false, seen: false, ready: false, g: 0 }, m: null, fake: false,
        stream: null, video: null, mp: null, files: null, models: {}, gen: 0, raf: 0, last: 0, detT: 0, vt: -1, cost: 30, away: 0, goT: 0, cool: 0, mine: false, closedAt: 0, page: null, dot: null };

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
    const kindOf = mode => mode === 'hand' ? 'pose' : 'face';
    async function model(kind) {
        if (S.models[kind]) return S.models[kind];
        const base = new URL(MP_BASE, D.baseURI).href;
        if (!S.mp) { S.mp = await import(base + 'vision_bundle.mjs'); S.files = await S.mp.FilesetResolver.forVisionTasks(base + 'wasm'); }
        const mk = del => kind === 'face'
            ? S.mp.FaceLandmarker.createFromOptions(S.files, { baseOptions: { modelAssetPath: base + 'face_landmarker.task', delegate: del }, runningMode: 'VIDEO', numFaces: 1, outputFaceBlendshapes: true })
            : S.mp.PoseLandmarker.createFromOptions(S.files, { baseOptions: { modelAssetPath: base + 'pose_landmarker_lite.task', delegate: del }, runningMode: 'VIDEO', numPoses: 1 });
        let m; try { m = await mk('GPU'); } catch (e) { m = await mk('CPU'); }
        S.models[kind] = m; return m;
    }
    function measure(now) {
        const v = S.video, mode = S.steer.state().mode, m = S.models[kindOf(mode)];
        if (!v || !m || v.readyState < 2 || !v.videoWidth) return;
        if (v.currentTime === S.vt || now - S.detT < Math.max(50, Math.min(170, S.cost * 2.5))) return;   /* never more than the phone can do beside the ride */
        S.vt = v.currentTime; S.detT = now;
        const asp = v.videoWidth / v.videoHeight, t0 = performance.now();
        try {
            const r = m.detectForVideo(v, now);
            if (mode === 'hand') S.m = C.read.hand(r && r.landmarks && r.landmarks[0], asp);
            else { const lm = r && r.faceLandmarks && r.faceLandmarks[0]; S.m = !lm ? null : mode === 'head' ? C.read.head(lm, asp) : C.read.eyes(lm, r.faceBlendshapes && r.faceBlendshapes[0] ? C.blendMap(r.faceBlendshapes[0].categories) : null, asp); }
        } catch (e) { S.m = null; }
        S.cost += (performance.now() - t0 - S.cost) * 0.2;
    }
    function errOf(e) { const n = (e && e.name) || ''; return n === 'Unsupported' ? 'unsupported' : n === 'NotAllowedError' || n === 'SecurityError' ? 'denied' : n === 'NotFoundError' || n === 'OverconstrainedError' ? 'nocam' : n === 'NotReadableError' || n === 'AbortError' ? 'busy' : 'fail'; }
    async function start(quiet) {
        if (S.phase === 'asking' || S.phase === 'loading' || S.phase === 'on') return;
        if (RM()) { S.err = 'rm'; S.phase = 'off'; paint(); return; }
        const gen = ++S.gen; S.err = ''; S.phase = 'asking'; paint();
        try { if (!S.fake) await camOn(gen); }
        catch (e) { if (gen !== S.gen) return; camOff(); S.phase = 'off'; S.err = errOf(e); paint(); if (quiet) toast(tx().err[S.err]); return; }
        S.phase = 'loading'; paint();
        try { if (!S.fake) await model(kindOf(S.steer.state().mode)); }
        catch (e) { if (gen !== S.gen) return; camOff(); S.phase = 'off'; S.err = 'load'; paint(); return; }
        if (gen !== S.gen) return;
        S.phase = 'on'; S.steer.reset(); S.m = null; S.away = 0; S.goT = 0; S.last = 0; paint(); kick();
    }
    function letGo() { try { const r = SR(); if (r && r.steer) r.steer(null); } catch (e) { } if (S.mine) { S.mine = false; try { JH().play(null); } catch (e) { } } }
    function off(say) {
        S.gen++; const was = S.phase !== 'off'; camOff(); letGo(); S.phase = 'off'; S.m = null; S.steer.reset(); S.out = S.steer.out(); paint();
        if (say && was) toast(tx().offToast);
    }
    function pause() { if (S.phase !== 'on') return; S.gen++; camOff(); letGo(); S.phase = 'paused'; S.m = null; S.steer.reset(); S.out = S.steer.out(); paint(); }
    function resume() { if (S.phase !== 'paused') return; S.phase = 'off'; start(true); }

    /* ---------- every frame while it is on ---------- */
    function kick() { if (!S.raf && S.phase === 'on') S.raf = requestAnimationFrame(loop); }
    function loop(now) {
        S.raf = 0; if (S.phase !== 'on') return;
        const dt = S.last ? Math.min(0.1, (now - S.last) / 1000) : 0; S.last = now;
        if (!S.fake) { const k = kindOf(S.steer.state().mode); if (S.models[k]) measure(now); }
        S.out = S.steer.step(S.m, dt);
        const here = S.open || riding() || atHome();
        if (here || !S.away) S.away = here ? 0 : now;
        if (S.away && now - S.away > 3000) { pause(); return; }   /* another screen: the camera is let go until you are back */
        if (S.open) tryPaint(); else drive(dt, now);
        dotPaint();
        kick();
    }
    function drive(dt, now) {
        const o = S.out, r = SR();
        if (riding()) { S.goT = 0; if (S.mine) { S.mine = false; } try { if (r && r.steer) r.steer(o.seen ? { x: o.x, go: o.go } : null); } catch (e) { } return; }
        const j = JH(); let st = null; try { st = j && j.state ? j.state() : null; } catch (e) { st = null; }
        if (!st || !st.on || st.holo || !o.seen) { S.goT = 0; if (S.mine) { S.mine = false; try { j.play(null); } catch (e) { } } return; }
        /* at Home she swims to the side you steer (never against a scene with one of her things) */
        if (Math.abs(o.x) > 0.2 && (!st.play || S.mine)) { try { if (!S.mine && j.awake) j.awake(25); j.play({ to: [st.p[0] + o.x * 0.5, st.p[1], Math.min(0.8, Math.max(-0.5, st.p[2]))], want: 0.3 + 0.4 * Math.abs(o.x), near: 0.03 }); S.mine = true; } catch (e) { } }
        else if (S.mine) { S.mine = false; try { j.play(null); } catch (e) { } }
        /* the fast move held for a second starts the ride (not in the first moments after the page closed) */
        S.goT = o.go && now - S.closedAt > 1500 && now > S.cool ? S.goT + dt : 0;
        if (S.goT > 0.9) { S.goT = 0; S.cool = now + 4000; if (S.mine) { S.mine = false; try { j.play(null); } catch (e) { } } try { if (j.ride) j.ride(); } catch (e) { } }
    }

    /* ---------- the page and the dot ---------- */
    function css() {
        if (D.getElementById('hfCss')) return;
        const s = D.createElement('style'); s.id = 'hfCss';
        s.textContent = '#hfVideo{position:fixed;left:0;top:0;width:2px;height:2px;opacity:.01;pointer-events:none;z-index:-1}' +
            '#hfPage{position:fixed;inset:0;z-index:100200;overflow:auto;-webkit-overflow-scrolling:touch;background:rgba(5,10,22,.9);-webkit-backdrop-filter:blur(20px);backdrop-filter:blur(20px);color:#e8f6ff;font:500 16px/1.4 -apple-system,system-ui,sans-serif}' +
            '#hfPage .hf-in{box-sizing:border-box;max-width:460px;min-height:100%;margin:0 auto;padding:calc(env(safe-area-inset-top,0px) + 64px) 18px calc(env(safe-area-inset-bottom,0px) + 22px);display:flex;flex-direction:column;gap:10px}' +
            '#hfPage h2{margin:0;font-size:24px;line-height:1.15;font-weight:700;color:#fff}#hfPage p{margin:0}#hfPage .hf-sub{color:#b9d3e4}' +
            '#hfPage .hf-q{margin-top:8px;font-weight:700;color:#fff}' +
            '#hfPage .hf-modes{display:flex;flex-direction:column;gap:8px}' +
            '#hfPage .hf-mode{display:grid;grid-template-columns:40px 1fr;gap:2px 12px;align-items:center;text-align:left;min-height:64px;padding:10px 14px;border-radius:20px;border:0;cursor:pointer;font:inherit;color:#e8f6ff;background:rgba(255,255,255,.07);box-shadow:inset 0 0 0 1px rgba(200,240,255,.16)}' +
            '#hfPage .hf-mode svg{grid-row:1 / 3;width:34px;height:34px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}' +
            '#hfPage .hf-mode b{font-size:17px}#hfPage .hf-mode span{grid-column:2;font-size:14px;line-height:1.3;color:#b9d3e4}' +
            '#hfPage .hf-mode[aria-checked="true"]{background:rgba(120,230,255,.16);box-shadow:inset 0 0 0 2px #7ef6ff,0 0 22px rgba(90,220,255,.25);color:#fff}' +
            '#hfPage .hf-sens{display:grid;grid-template-columns:1fr;gap:4px}#hfPage .hf-sens input{width:100%;height:44px;margin:0;accent-color:#7ef6ff}' +
            '#hfPage .hf-ends{display:flex;justify-content:space-between;font-size:14px;color:#b9d3e4}' +
            '#hfPage .hf-try{padding:12px 14px;border-radius:20px;background:rgba(255,255,255,.06);box-shadow:inset 0 0 0 1px rgba(200,240,255,.14)}#hfPage .hf-try[hidden]{display:none}' +
            '#hfPage .hf-tl{display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:14px;color:#b9d3e4;margin-bottom:10px}' +
            '#hfPage .hf-lamp{width:14px;height:14px;border-radius:50%;background:rgba(255,255,255,.16);flex:none}#hfPage .hf-lamp.on{background:#ffe08a;box-shadow:0 0 14px #ffd060}' +
            '#hfPage .hf-bar{position:relative;height:26px;border-radius:99px;background:rgba(255,255,255,.1)}#hfPage .hf-bar::before{content:"";position:absolute;left:50%;top:4px;bottom:4px;width:2px;margin-left:-1px;background:rgba(255,255,255,.3)}' +
            '#hfPage .hf-knob{position:absolute;top:2px;left:50%;width:22px;height:22px;margin-left:-11px;border-radius:50%;background:#7ef6ff;box-shadow:0 0 14px rgba(126,246,255,.8);will-change:transform}#hfPage .hf-knob.no{background:#ffb866;box-shadow:none}' +
            '#hfPage .hf-state{min-height:1.4em;color:#fff}#hfPage .hf-state.err{color:#ffc3b8}' +
            '#hfPage .hf-go{min-height:54px;margin-top:4px;border-radius:99px;border:0;cursor:pointer;font:inherit;font-weight:700;font-size:18px;color:#03202a;background:linear-gradient(180deg,#a6f6ff,#3cc9e0);box-shadow:inset 0 1px 0 rgba(255,255,255,.65),0 6px 24px rgba(60,200,230,.35)}' +
            '#hfPage .hf-go.off{color:#fff;background:rgba(255,255,255,.1);box-shadow:inset 0 0 0 1px rgba(255,255,255,.3)}#hfPage .hf-go:disabled{opacity:.6}' +
            '#hfPage .hf-priv,#hfPage .hf-more{font-size:14px;color:#b9d3e4}' +
            '#hfPage button:focus-visible,#hfPage input:focus-visible,#hfDot:focus-visible{outline:2px solid #9ff6ff;outline-offset:3px}' +
            '#hfPage .hf-back{position:absolute;left:calc(env(safe-area-inset-left,0px) + 14px);top:calc(env(safe-area-inset-top,0px) + 10px);width:44px;height:44px;border-radius:50%;border:0;cursor:pointer;color:#fff;background:rgba(255,255,255,.12);font-size:22px}' +
            '#hfDot{position:fixed;z-index:100150;left:calc(env(safe-area-inset-left,0px) + 12px);bottom:calc(env(safe-area-inset-bottom,0px) + 76px);display:flex;align-items:center;gap:6px;height:44px;padding:0 12px;border-radius:99px;border:0;cursor:pointer;color:#fff;background:rgba(6,14,26,.55);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);box-shadow:inset 0 0 0 1px rgba(200,240,255,.22)}' +
            '#hfDot[hidden]{display:none}#hfDot i{width:10px;height:10px;border-radius:50%;background:#5dff9b;box-shadow:0 0 10px #5dff9b}#hfDot.no i{background:#ffb866;box-shadow:0 0 10px #ffb866}' +
            '#hfDot svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linejoin:round}' +
            '@media (max-height:700px){#hfPage .hf-in{padding-top:calc(env(safe-area-inset-top,0px) + 56px);gap:6px}#hfPage h2{font-size:20px}#hfPage .hf-sub,#hfPage .hf-priv{font-size:14px;line-height:1.3}#hfPage .hf-q{margin-top:3px}#hfPage .hf-mode{min-height:52px;padding:6px 12px}#hfPage .hf-mode span{font-size:13px;line-height:1.25}#hfPage .hf-sens input{height:36px}#hfPage .hf-go{min-height:48px;margin-top:0}}';
        (D.head || H).appendChild(s);
    }
    function build() {
        css();
        const p = D.createElement('div'); p.id = 'hfPage'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-modal', 'true');
        p.innerHTML = '<div class="hf-in"><button type="button" class="hf-back" data-bx>‹</button><h2></h2><p class="hf-sub"></p><p class="hf-priv"></p>' +
            '<p class="hf-q hf-q1" id="hfQ1"></p><div class="hf-modes" role="radiogroup" aria-labelledby="hfQ1">' + C.MODES.map(m => '<button type="button" class="hf-mode" role="radio" data-mode="' + m + '">' + ICON[m] + '<b></b><span></span></button>').join('') + '</div>' +
            '<p class="hf-q hf-q2" id="hfQ2"></p><div class="hf-sens"><input type="range" min="1" max="5" step="1" aria-labelledby="hfQ2"><div class="hf-ends" aria-hidden="true"><span class="hf-e1"></span><span class="hf-e2"></span></div></div>' +
            '<div class="hf-try" hidden><div class="hf-tl"><span></span><i class="hf-lamp"></i></div><div class="hf-bar" aria-hidden="true"><i class="hf-knob"></i></div></div>' +
            '<p class="hf-state" role="status" aria-live="polite"></p><button type="button" class="hf-go"></button><p class="hf-more"></p></div>';
        const q = s => p.querySelector(s);
        S.page = { root: p, h: q('h2'), sub: q('.hf-sub'), q1: q('.hf-q1'), q2: q('.hf-q2'), modes: [...p.querySelectorAll('.hf-mode')], range: q('input'), e1: q('.hf-e1'), e2: q('.hf-e2'), tr: q('.hf-try'), trL: q('.hf-tl span'), lamp: q('.hf-lamp'), knob: q('.hf-knob'), state: q('.hf-state'), go: q('.hf-go'), more: q('.hf-more'), priv: q('.hf-priv'), back: q('.hf-back') };
        S.page.back.addEventListener('click', close);
        S.page.modes.forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));
        S.page.range.addEventListener('input', () => { pref.sens = C.sens(S.page.range.value); S.steer.set({ sens: pref.sens }); LS.set(pref); paint(); });
        S.page.go.addEventListener('click', () => { if (S.phase === 'off') start(false); else off(false); });
        p.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
        D.body.appendChild(p);
    }
    async function setMode(m) {
        if (C.MODES.indexOf(m) < 0 || m === pref.mode) return;
        pref.mode = m; LS.set(pref); S.m = null; S.steer.set({ mode: m }); paint();
        if (S.phase === 'on' && !S.fake && !S.models[kindOf(m)]) {   /* the other model: a moment */
            const gen = S.gen; S.phase = 'loading'; paint();
            try { await model(kindOf(m)); } catch (e) { if (gen === S.gen) { camOff(); S.phase = 'off'; S.err = 'load'; paint(); } return; }
            if (gen === S.gen && S.phase === 'loading') { S.phase = 'on'; S.last = 0; paint(); kick(); }
        }
    }
    function paint() {
        dotPaint();
        const P = S.page; if (!P || !S.open) return;
        const t = tx(), mode = pref.mode;
        P.root.setAttribute('aria-label', t.title); P.h.textContent = t.title; P.sub.textContent = t.sub; P.q1.textContent = t.q1; P.q2.textContent = t.q2;
        P.back.setAttribute('aria-label', t.back);
        P.modes.forEach(b => { const m = b.dataset.mode; b.setAttribute('aria-checked', m === mode ? 'true' : 'false'); b.querySelector('b').textContent = t.mode[m]; b.querySelector('span').textContent = t.how[m]; });
        P.range.value = pref.sens; P.range.setAttribute('aria-valuetext', pref.sens + ' / 5'); P.e1.textContent = t.big; P.e2.textContent = t.small;
        const live = S.phase === 'on';
        P.tr.hidden = !live; P.trL.textContent = t.tryIt;
        P.go.textContent = S.phase === 'off' ? t.start : t.off; P.go.classList.toggle('off', S.phase !== 'off'); P.go.disabled = RM() && S.phase === 'off';
        P.more.textContent = t.more; P.priv.textContent = t.priv;
        statePaint();
    }
    function statePaint() {
        const P = S.page; if (!P || !S.open) return; const t = tx(), mode = pref.mode;
        let s = '', err = false;
        if (RM() && S.phase === 'off') { s = t.err.rm; err = true; }
        else if (S.phase === 'off' && S.err) { s = t.err[S.err] || t.err.fail; err = true; }
        else if (S.phase === 'asking') s = t.asking;
        else if (S.phase === 'loading') s = t.loading;
        else if (S.phase === 'on') s = !S.out.seen ? t.lost[mode === 'hand' ? 'hand' : 'head'] : !S.out.ready ? t.hold : t.see(t.fast[mode]);
        if (P.state.textContent !== s) P.state.textContent = s;
        P.state.classList.toggle('err', err);
    }
    function tryPaint() {
        const P = S.page; if (!P) return; const o = S.out, w = P.knob.parentNode.clientWidth || 300;
        P.knob.style.transform = 'translateX(' + (o.x * (w / 2 - 13)).toFixed(1) + 'px)'; P.knob.classList.toggle('no', !o.seen);
        P.lamp.classList.toggle('on', !!o.go); statePaint();
    }
    function dotPaint() {
        const show = S.phase === 'on' && !S.open;
        if (!S.dot) {
            if (!show) return; css();
            const b = D.createElement('button'); b.id = 'hfDot'; b.type = 'button'; b.setAttribute('data-no-bx', ''); b.innerHTML = '<i></i>' + ICON.cam;
            b.addEventListener('click', e => { e.stopPropagation(); off(true); });
            b.addEventListener('pointerdown', e => e.stopPropagation());   /* never a jump, a crumb or a steer */
            D.body.appendChild(b); S.dot = b;
        }
        if (S.dot.hidden === show) S.dot.hidden = !show;
        if (show) { const no = !S.out.seen; if (S.dot.classList.contains('no') !== no) S.dot.classList.toggle('no', no); const l = tx().dot; if (S.dot.getAttribute('aria-label') !== l) S.dot.setAttribute('aria-label', l); }
    }
    function open() {
        if (S.open) return true;
        if (riding()) return false;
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
    function close() {
        if (!S.open) return;
        S.open = false; S.closedAt = performance.now(); S.goT = 0;
        if (S.page) { S.page.root.remove(); S.page = null; }   /* gone from the page: nothing left open for Back to find */
        if (S.phase === 'asking' || S.phase === 'loading') { /* it goes on starting; the dot shows when it is on */ }
        dotPaint();
    }
    D.addEventListener('visibilitychange', () => { if (D.hidden) pause(); else resume(); });
    /* back at Home or in the ride: the camera comes back by itself */
    setInterval(() => { if (S.phase === 'paused' && !D.hidden && (riding() || atHome())) resume(); }, 1500);
    W.addEventListener('lowi:lang', () => paint());
    W.addEventListener('pagehide', () => off(false));

    W.LowiHandsFree = { open, close, start: () => start(false), off: () => off(false), setMode, isOn: () => S.phase === 'on',
        look: () => ({ open: S.open, phase: S.phase, err: S.err, mode: pref.mode, sens: pref.sens, out: Object.assign({}, S.out), cam: !!S.stream, cost: Math.round(S.cost), models: Object.keys(S.models), dot: !!(S.dot && !S.dot.hidden), mine: S.mine }),
        /* tests and probes: what a camera picture would have given (read.<mode>'s result), with no camera at all */
        _fake: on => { S.fake = !!on; }, _feed: m => { S.m = m; } };
})();
