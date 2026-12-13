/* studio/cam.js (10 Dec 2026, redesign phase 6, handoff PDF section 5 and "Mockups 3: Studio (Apple camera style)").
   The Studio is ONE camera screen. The creator's hook text is the constant; only the background changes:
   - modes swiped under the shutter: PHOTO (a still + the text, saved as a picture) · B-ROLL (a silent clip: picked from the phone with
     a gold frame for the seconds, or filmed) · TALK (the front camera with the text; the user reads the hook, then freestyles).
   - right rail: New text (one hook from the existing studio-ai write run, studio/live.js; New text replaces it, ♥ and Save keep it) ·
     Edit · 3D (the user's own companion as a 2D sticker: drag and pinch; real 3D/AR is a TODO) · Dual (one take makes TikTok 9:16
     and YouTube 16:9; a big live 16:9 window at the top shows the wide picture while filming, 13 Dec 2026) · Flip.
   - text editing like Instagram: tap the text and type in place; Classic / Bold / Neon / Typewriter and colours on top; New text,
     Shorter and the language above the keyboard.
   - after a TALK take: it plays with its sound, the words come from studio-ai "transcribe", studio/spoken-edit.js finds fillers,
     pauses and repeats (cut words red, tap a word or a pause to keep or cut it, Edit manually opens them big), then Save / Post.
   - nothing heavy starts before the user acts: the camera starts at open only when the phone already allowed it, else on a tap; no
     B-roll, recording or made video is read from the phone at open (video-machine.js is dormant while this screen is on).
   The old Studio screen (home.js) and the owner's private tools (Swipe file, Agent file, accounts, Knowledge, About you) are the owner
   page: studio/owner.html (= studio/?owner), only for the owner. Flag: localStorage lowi.redesign.studioCam = "0" brings the old
   screen back for everyone (hide, don't delete).

   12 Dec 2026, after the owner's first real takes on his iPhone ("No voice in this take" although he spoke, "I couldn't hear the video
   back", "the video quality is extremely bad", "the YouTube version is my face zoomed in and cut", "the editing should be smart"):
   - the camera records its OWN picture, untouched: the sensor's whole 4:3 picture (held upright 1440 x 1920, or 1920 x 2560 where
     the phone has it and stays smooth), the lens at its widest, a high bitrate, the raw microphone. Nothing is drawn into that file.
   - TikTok 9:16 and YouTube 16:9 are both cut from that one take when it is saved. The wide one is the picture's whole width: a
     band the creator moves up and down, and sees live in a small 16:9 window (Dual) while filming. The hook, and whatever a layer
     adds (studio/cam-layers.js), are drawn into each video at that video's own size.
     Who makes them: window.StudioCamMaker (studio/cam-maker.js: every frame decoded and encoded again at full size, the voice made
     loud and clear) once that file is loaded. Until then (its script tag comes with it): the upright video by spoken.js's maker,
     the wide one and any video with a layer in it by renderTo() below (the take plays into a canvas that a recorder films), the
     sound copied as it is; and the take's recorder stays at 10 Mbit/s, because those makers hold a whole take in memory.
   - the microphone is opened the way the Talking camera learned it on real iPhones (studio/spoken.js: session 'auto', once more as
     'play-and-record', opened fresh for a take when it is gone); bars show that it hears you; after the take the microphone is let
     go so the take plays back with sound, loud.
   - where somebody speaks is measured against the take's own quiet (studio/cam-core.js), and pauses, ums and repeats are three
     switches; a word or a pause the creator taps always wins. */
(function (W, D) {
  'use strict';
  var S = W.STUDIO; if (!S || W.StudioCam) return;
  var LY = W.StudioCamLayers || null, CC = W.StudioCamCore || null;
  var FLAG = 'lowi.redesign.studioCam', SKEY = 'lowi.studio.cam.v1';
  function flagOn() { try { if (W.localStorage.getItem(FLAG) === '0') return false; } catch (e) { } return true; }
  /* the owner page and a shared Swipe-file link (?s=) keep the old screen */
  var OLD_ROUTE = /[?&](owner|s=|hub=1)/.test(W.location.search || '');   /* hub=1: the Studio screen of the app's third tab (13 Dec 2026) */
  var ON = flagOn() && !OLD_ROUTE && !!LY && !!CC;
  var API = W.StudioCam = {on: function () { return ON; }, flag: FLAG};
  if (OLD_ROUTE && /[?&]owner/.test(W.location.search) && flagOn()) ownerGuard();
  if (!ON) return;

  var L = S.L, I = {en: 0, de: 1, es: 2}[L] || 0, esc = S.esc;
  var T = {
    close: ['Close', 'Schließen', 'Cerrar'], done: ['Done', 'Fertig', 'Listo'],
    photo: ['PHOTO', 'FOTO', 'FOTO'], broll: ['B-ROLL', 'B-ROLL', 'B-ROLL'], talk: ['TALK', 'SPRECHEN', 'HABLAR'], modes: ['What you make', 'Was du machst', 'Qué haces'],
    newT: ['New text', 'Neuer Text', 'Texto nuevo'], edit: ['Edit', 'Bearbeiten', 'Editar'], d3: ['3D', '3D', '3D'], dual: ['Dual', 'Dual', 'Dual'], flip: ['Flip', 'Drehen', 'Girar'],
    newTA: ['Write a new hook', 'Neuen Hook schreiben', 'Escribir un gancho nuevo'], editA: ['Change the text', 'Text ändern', 'Cambiar el texto'],
    d3A: ['Put {name} in your video', '{name} ins Video setzen', 'Poner a {name} en tu vídeo'], dualA: ['Record TikTok 9:16 and YouTube 16:9 at once', 'TikTok 9:16 und YouTube 16:9 zugleich aufnehmen', 'Grabar TikTok 9:16 y YouTube 16:9 a la vez'],
    flipA: ['Switch camera', 'Kamera wechseln', 'Cambiar cámara'],
    textA: ['Your hook. Tap to change it', 'Dein Hook. Tippen zum Ändern', 'Tu gancho. Toca para cambiarlo'],
    empty: ['Tap ✦ for a hook, or tap here and type', 'Tippe ✦ für einen Hook, oder tippe hier und schreib', 'Toca ✦ para un gancho, o toca aquí y escribe'],
    writing: ['Writing a hook…', 'Schreibe einen Hook…', 'Escribiendo un gancho…'], noText: ['No new text this time. Try again.', 'Diesmal kein neuer Text. Versuch es nochmal.', 'Esta vez no hay texto nuevo. Inténtalo otra vez.'],
    shorter: ['Shorter', 'Kürzer', 'Más corto'], like: ['Like', 'Gefällt mir', 'Me gusta'], save: ['Save', 'Sichern', 'Guardar'], savedT: ['Saved to Your texts', 'In Deine Texte gesichert', 'Guardado en Tus textos'],
    lang: ['English', 'Deutsch', 'Español'],
    classic: ['Classic', 'Klassisch', 'Clásico'], bold: ['Bold', 'Fett', 'Negrita'], neon: ['Neon', 'Neon', 'Neón'], type: ['Typewriter', 'Schreibmaschine', 'Máquina'],
    colA: ['Text colour', 'Textfarbe', 'Color del texto'], styleA: ['Text style', 'Schriftstil', 'Estilo del texto'],
    camOff: ['Turn on the camera', 'Kamera einschalten', 'Encender la cámara'], camOffS: ['Or pick a photo or video from your phone', 'Oder nimm ein Foto oder Video vom Handy', 'O elige una foto o vídeo de tu móvil'],
    camErr: ['The camera did not start. Allow it in your browser, or pick from your phone.', 'Die Kamera startete nicht. Erlaube sie im Browser, oder nimm etwas vom Handy.', 'La cámara no arrancó. Permítela en el navegador o elige algo de tu móvil.'],
    gallery: ['Pick from your phone', 'Vom Handy wählen', 'Elegir del móvil'],
    shoot: ['Take the photo', 'Foto machen', 'Hacer la foto'], recA: ['Record', 'Aufnehmen', 'Grabar'], stopA: ['Stop', 'Stopp', 'Parar'], makeA: ['Make the video', 'Video machen', 'Hacer el vídeo'],
    rec: ['REC', 'REC', 'REC'], dualPill: ['Dual 9:16 + 16:9', 'Dual 9:16 + 16:9', 'Dual 9:16 + 16:9'], ytFrame: ['YouTube', 'YouTube', 'YouTube'],
    stkPill: ['3D {name} is in your video', '3D {name} ist in deinem Video', '3D {name} está en tu vídeo'], stkHint: ['Drag · pinch · tap 3D to take {name} out', 'Ziehen · zwei Finger · 3D nimmt {name} raus', 'Arrastra · pellizca · 3D quita a {name}'],
    noDual: ['This phone makes the 9:16 video only.', 'Dieses Handy macht nur das 9:16-Video.', 'Este móvil solo hace el vídeo 9:16.'],
    noRec: ['This browser cannot record video here.', 'Dieser Browser kann hier kein Video aufnehmen.', 'Este navegador no puede grabar vídeo aquí.'],
    noMic: ['No microphone: this take has no sound.', 'Kein Mikrofon: diese Aufnahme hat keinen Ton.', 'Sin micrófono: esta toma no tiene sonido.'],
    secs: ['{s} s', '{s} s', '{s} s'], secsA: ['Seconds of the clip. Tap to change', 'Sekunden des Clips. Tippen zum Ändern', 'Segundos del clip. Toca para cambiar'], frameA: ['Drag the gold frame to choose the part', 'Zieh den goldenen Rahmen auf den Teil, den du willst', 'Arrastra el marco dorado a la parte que quieres'],
    auto: ['Auto-edited by AI', 'Automatisch geschnitten (KI)', 'Editado por la IA'], listen: ['Reading your words… {p}\u00a0%', 'Lese deine Worte… {p}\u00a0%', 'Leyendo tus palabras… {p}\u00a0%'],
    cutHelp: ['Red = cut out. Tap a word or a pause to cut it or keep it.', 'Rot = rausgeschnitten. Tippe ein Wort oder eine Pause: schneiden oder behalten.', 'Rojo = cortado. Toca una palabra o una pausa para cortarla o mantenerla.'],
    noWords: ['The words could not be read this time.', 'Die Worte ließen sich diesmal nicht lesen.', 'Esta vez no se pudieron leer las palabras.'],
    noRead: ['The sound of this take could not be read here. Save keeps all of it.', 'Der Ton dieser Aufnahme ließ sich hier nicht lesen. Sichern behält alles.', 'El sonido de esta toma no se pudo leer aquí. Guardar la mantiene entera.'],
    noSound: ['No voice found in this take. Save keeps all of it.', 'Keine Stimme in dieser Aufnahme gefunden. Sichern behält alles.', 'No se encontró voz en esta toma. Guardar la mantiene entera.'],
    micSilent: ['The microphone was silent in this take. Save keeps the picture.', 'Das Mikrofon war in dieser Aufnahme stumm. Sichern behält das Bild.', 'El micrófono estuvo en silencio en esta toma. Guardar mantiene la imagen.'],
    tiktok: ['TikTok 9:16', 'TikTok 9:16', 'TikTok 9:16'], youtube: ['YouTube 16:9', 'YouTube 16:9', 'YouTube 16:9'],
    manual: ['Edit manually', 'Selbst schneiden', 'Editar a mano'],
    cutQ: ['Cut out:', 'Rausschneiden:', 'Quitar:'], kPauses: ['Pauses', 'Pausen', 'Pausas'], kFillers: ['Ums', 'Ähms', 'Muletillas'], kRepeats: ['Repeats', 'Doppeltes', 'Repetidos'],
    kA: ['{k}: {n} found. Tap to cut them out or keep them', '{k}: {n} gefunden. Tippen: rausschneiden oder behalten', '{k}: {n} encontrados. Toca para cortarlos o mantenerlos'],
    clean: ['Nothing to cut. A clean take ✓', 'Nichts zu schneiden. Saubere Aufnahme ✓', 'Nada que cortar. Toma limpia ✓'],
    pauseA: ['A pause of {s} seconds. Tap to cut it or keep it', 'Eine Pause von {s} Sekunden. Tippen: schneiden oder behalten', 'Una pausa de {s} segundos. Toca para cortarla o mantenerla'],
    sndOn: ['Sound is on. Tap to mute', 'Ton ist an. Tippen für stumm', 'El sonido está activado. Toca para silenciar'], sndOff: ['Sound is off. Tap to hear it', 'Ton ist aus. Tippen zum Hören', 'El sonido está apagado. Toca para oír'], tapSound: ['Tap for sound', 'Tippen für Ton', 'Toca para oír'],
    raw: ['Save the original', 'Original sichern', 'Guardar el original'], rawA: ['Save the take as the camera filmed it: nothing cut, no text', 'Die Aufnahme sichern, wie die Kamera sie gefilmt hat: nichts geschnitten, ohne Text', 'Guardar la toma como la grabó la cámara: sin cortes ni texto'],
    getting: ['Getting it ready… {p}\u00a0%', 'Wird vorbereitet… {p}\u00a0%', 'Preparando… {p}\u00a0%'], isReady: ['Ready ✓', 'Fertig ✓', 'Listo ✓'], studioS: ['studio sound', 'Studio-Ton', 'sonido de estudio'],
    failRaw: ['The video could not be made. Try again, or save the original.', 'Das Video ließ sich nicht machen. Versuch es nochmal oder sichere das Original.', 'No se pudo hacer el vídeo. Inténtalo otra vez o guarda el original.'],
    micOn: ['The microphone is on. The bars move when it hears you.', 'Das Mikrofon ist an. Die Balken bewegen sich, wenn es dich hört.', 'El micrófono está encendido. Las barras se mueven cuando te oye.'],
    micA: ['Microphone', 'Mikrofon', 'Micrófono'], micOffA: ['No microphone. Tap to turn it on', 'Kein Mikrofon. Tippen zum Einschalten', 'Sin micrófono. Toca para encenderlo'],
    micDenied: ['The phone blocks the microphone. Allow it for this app in the phone settings, then come back.', 'Das Handy sperrt das Mikrofon. Erlaube es für diese App in den Einstellungen und komm zurück.', 'El móvil bloquea el micrófono. Permítelo para esta app en los ajustes y vuelve.'],
    micBusy: ['The microphone is busy (a call or a screen recording?). Tap it to try again.', 'Das Mikrofon ist belegt (ein Anruf oder eine Bildschirmaufnahme?). Tippe es an für einen neuen Versuch.', 'El micrófono está ocupado (¿una llamada o una grabación de pantalla?). Tócalo para reintentar.'],
    micDead: ['The microphone hears nothing. Tap it to turn it on again.', 'Das Mikrofon hört nichts. Tippe es an, um es neu einzuschalten.', 'El micrófono no oye nada. Tócalo para encenderlo otra vez.'],
    qA: ['Picture quality {q}: {w} × {h}. Tap to change', 'Bildqualität {q}: {w} × {h}. Tippen zum Ändern', 'Calidad de imagen {q}: {w} × {h}. Toca para cambiar'],
    qNow: ['Filming in {q}: {w} × {h}', 'Du filmst in {q}: {w} × {h}', 'Grabas en {q}: {w} × {h}'], qOnly: ['This camera films in {q}: {w} × {h}', 'Diese Kamera filmt in {q}: {w} × {h}', 'Esta cámara graba en {q}: {w} × {h}'],
    qBack: ['HD+ is too much for this phone right now. Back to HD.', 'HD+ ist gerade zu viel für dieses Handy. Zurück zu HD.', 'HD+ es demasiado para este móvil ahora. De vuelta a HD.'],
    wideA: ['Your YouTube picture. Drag it up or down to choose the part', 'Dein YouTube-Bild. Zieh es hoch oder runter und wähl den Ausschnitt', 'Tu imagen de YouTube. Arrástrala arriba o abajo para elegir la parte'],
    wideHint: ['The picture at the top is your YouTube video. Drag it up or down.', 'Das Bild oben ist dein YouTube-Video. Zieh es hoch oder runter.', 'La imagen de arriba es tu vídeo de YouTube. Arrástrala arriba o abajo.'],
    post: ['Post', 'Posten', 'Publicar'], making: ['Making your video… {p}\u00a0%', 'Dein Video entsteht… {p}\u00a0%', 'Creando tu vídeo… {p}\u00a0%'], ready: ['Save to phone', 'Aufs Handy', 'Al móvil'], postNow: ['Post now', 'Jetzt posten', 'Publicar ya'],
    madeFail: ['The video could not be made. Try again.', 'Das Video ließ sich nicht machen. Versuch es nochmal.', 'No se pudo hacer el vídeo. Inténtalo otra vez.'],
    retake: ['Retake', 'Nochmal', 'Repetir'], again: ['Tap again to throw it away', 'Nochmal tippen zum Verwerfen', 'Toca otra vez para descartarla'],
    play: ['Play or pause with sound', 'Mit Ton abspielen oder anhalten', 'Reproducir o pausar con sonido'],
    shared: ['Done ✓', 'Fertig ✓', 'Listo ✓'], words: ['Your words', 'Deine Worte', 'Tus palabras'], wave: ['Sound of the take', 'Ton der Aufnahme', 'Sonido de la toma'],
    shorterAsk: ['Say this in fewer words, same meaning and voice: ', 'Sag das mit weniger Worten, gleiche Aussage und Stimme: ', 'Dilo con menos palabras, mismo sentido y voz: ']
  };
  function t(k, o) { var a = T[k], s = a ? a[I] : k; if (o) s = s.replace(/\{(\w+)\}/g, function (m, n) { return o[n] != null ? o[n] : m; }); return s; }
  var SVG = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
  var IC = {
    x: '<path d="M6 6l12 12M18 6L6 18"/>', spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/>',
    aa: '<path d="M3 18l4.5-12L12 18M4.6 14h5.8"/><path d="M14.5 11.5a3 3 0 0 1 5.5 1.5V18M20 15.2c-3.4-.6-5.6.2-5.6 1.6 0 1.6 2.6 1.9 5.6-.2"/>',
    cube: '<path d="M12 2.8l8 4.5v9.4l-8 4.5-8-4.5V7.3z"/><path d="M4 7.3l8 4.5 8-4.5M12 11.8v9.4"/>',
    dual: '<rect x="3" y="4.5" width="7" height="15" rx="1.8"/><rect x="12.5" y="8" width="8.5" height="8" rx="1.5"/>',
    flip: '<path d="M4 12a8 8 0 0 1 13.7-5.6L20 9M20 4v5h-5"/><path d="M20 12a8 8 0 0 1-13.7 5.6L4 15M4 20v-5h5"/>',
    pics: '<rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="9" cy="10" r="1.8"/><path d="M21 16l-5-5-8 8"/>',
    heart: '<path d="M12 20s-7-4.4-7-9.5A4 4 0 0 1 12 8a4 4 0 0 1 7 2.5C19 15.6 12 20 12 20z"/>', save: '<path d="M7 4h10v16l-5-3.5L7 20z"/>',
    cam: '<path d="M4 8h3l2-2.5h6L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>', play: '<path d="M8 5l11 7-11 7z"/>', down: '<path d="M12 4v12M6.5 10.5L12 16l5.5-5.5M5 20h14"/>',
    mic: '<path d="M12 3.5a2.8 2.8 0 0 1 2.8 2.8v5.2a2.8 2.8 0 0 1-5.6 0V6.3A2.8 2.8 0 0 1 12 3.5z"/><path d="M6.5 11.5a5.5 5.5 0 0 0 11 0M12 17v3.5"/>',
    micOff: '<path d="M12 3.5a2.8 2.8 0 0 1 2.8 2.8v5.2a2.8 2.8 0 0 1-5.6 0V6.3A2.8 2.8 0 0 1 12 3.5z"/><path d="M6.5 11.5a5.5 5.5 0 0 0 11 0M12 17v3.5M4.5 4.5l15 15"/>',
    snd: '<path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z"/><path d="M15.5 9.2a4 4 0 0 1 0 5.6M18 6.8a7.4 7.4 0 0 1 0 10.4"/>', sndOff: '<path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>'
  };
  function ic(n) { return '<svg ' + SVG + '>' + (IC[n] || '') + '</svg>'; }

  /* ---------- state (this phone only) ---------- */
  var LOOKS = ['classic', 'bold', 'neon', 'type'], COLS = ['#ffffff', '#111111', '#e8bf5e', '#8fe7ff', '#ff6fa8', '#8fa8ff'], MODES = ['photo', 'broll', 'talk'], SECS = [5, 7, 10, 15];
  /* hy: where the wide (YouTube) picture sits in the upright one, the middle of its band, 0..1 from the top (a little above the
     middle: a face is there). cut: the three switches of the auto-edit. q: the picture size per camera ('auto', 'hd' or 'max'). */
  var ST = {mode: 'talk', text: '', look: 'classic', color: '#ffffff', dual: false, face: 'user', stk: {on: false, x: 0.74, y: 0.6, s: 1}, hy: 0.4, cut: {pauses: true, fillers: true, repeats: true}, q: {user: 'auto', environment: 'auto'}, wideSeen: 0};
  try { var o0 = JSON.parse(W.localStorage.getItem(SKEY) || 'null'); if (o0 && typeof o0 === 'object') { var d0 = ST; ST = Object.assign({}, d0, o0); ST.stk = Object.assign({}, d0.stk, o0.stk || {}); ST.cut = Object.assign({}, d0.cut, o0.cut || {}); ST.q = Object.assign({}, d0.q, o0.q || {}); } } catch (e) { }
  if (MODES.indexOf(ST.mode) < 0) ST.mode = 'talk'; if (LOOKS.indexOf(ST.look) < 0) ST.look = 'classic';
  if (!(ST.hy >= 0 && ST.hy <= 1)) ST.hy = 0.4;
  function keep() { try { W.localStorage.setItem(SKEY, JSON.stringify(ST)); } catch (e) { } }
  function A() { return W.StudioAcc ? W.StudioAcc.cur() : null; }
  function accLang() { var a = A(); return a && ['en', 'de', 'es'].indexOf(a.lang) >= 0 ? a.lang : L; }
  function herName() { try { var m = W.LowiCompanionCam && W.LowiCompanionCam.me && W.LowiCompanionCam.me(); if (m && m.name) return m.name; } catch (e) { } try { return (W.LowiDefaultName && W.LowiDefaultName()) || ''; } catch (e) { return ''; } }
  /* the first hook: the one kept here, else the account's first spoken text (a member who already wrote texts in the old screen) */
  if (!ST.text) { var a0 = A(), sp0 = a0 && Array.isArray(a0.spoken) && a0.spoken[0]; if (sp0 && sp0.text) ST.text = String(sp0.text); }

  /* ---------- the screen ---------- */
  var EL = null, STAGE = null, CAMV = null, CLIPV = null, STILL = null, TXT = null, FILE = null, STK = null, WIDE = null, WIDEC = null, OV = null, OVX = null;
  var RT = {stream: null, starting: false, camErr: '', micErr: '', rec: null, clip: null, still: '', take: null, edit: false, busy: false, review: null, stkImg: null, made: null, mtr: null, lv: 0, raf: 0, pipT: 0, maxOK: false, sq: false, sqTry: false, sqBad: {}, camReady: false};
  var CAM = {w: 0, h: 0};   /* the camera picture as it comes, upright */
  function html() {
    var name = herName() || '';
    return '<div class="cm-stage" id="cmStage">' +
      '<video class="cm-v' + (ST.face === 'user' ? ' mir' : '') + '" id="cmV" playsinline muted autoplay aria-hidden="true"></video>' +
      '<video class="cm-clip" id="cmClip" playsinline muted loop hidden aria-hidden="true"></video>' +
      '<img class="cm-still" id="cmStill" alt="" hidden>' +
      '<div class="cm-off" id="cmOff" hidden><button type="button" class="cm-on" data-cm="camon">' + ic('cam') + '<b>' + esc(t('camOff')) + '</b></button><small>' + esc(t('camOffS')) + '</small><p class="cm-err" id="cmErr" hidden></p></div>' +
      '<canvas class="cm-ov" id="cmOv" hidden aria-hidden="true"></canvas>' +
      '<div class="cm-safe" id="cmSafe" hidden aria-hidden="true"></div>' +
      '<div class="cm-stk" id="cmStk" hidden><img alt="" draggable="false"></div>' +
      '<div class="cm-text" id="cmText"><div class="cm-tx" id="cmTx" role="textbox" tabindex="0" aria-label="' + esc(t('textA')) + '"></div></div>' +
      '</div>' +
      '<div class="cm-top"><button type="button" class="cm-ib" data-cm="close" aria-label="' + esc(t('close')) + '">' + ic('x') + '</button><span class="cm-pill" id="cmPill" hidden></span>' +
      '<span class="cm-tr"><button type="button" class="cm-q" data-cm="q" id="cmQ" hidden></button>' +
      '<button type="button" class="cm-mic" data-cm="mic" id="cmMic" hidden><span class="cm-mi"></span><span class="cm-lv" aria-hidden="true"><i></i><i></i><i></i></span></button>' +
      '<button type="button" class="cm-snd" data-cm="snd" id="cmSnd" hidden></button>' +
      '<button type="button" class="cm-done" data-cm="done" hidden>' + esc(t('done')) + '</button></span></div>' +
      '<div class="cm-tools" id="cmTools" hidden><div class="cm-looks" role="radiogroup" aria-label="' + esc(t('styleA')) + '">' + LOOKS.map(function (k) { return '<button type="button" class="cm-look cm-l-' + k + '" data-cm="look" data-v="' + k + '" role="radio">' + esc(t(k === 'type' ? 'type' : k)) + '</button>'; }).join('') + '</div>' +
      '<div class="cm-cols" role="radiogroup" aria-label="' + esc(t('colA')) + '">' + COLS.map(function (c) { return '<button type="button" class="cm-col" data-cm="col" data-v="' + c + '" role="radio" aria-label="' + c + '" style="--c:' + c + '"></button>'; }).join('') + '</div></div>' +
      '<div class="cm-rail" id="cmRail">' +
      rb('new', 'spark', 'newT', 'newTA') + rb('edit', 'aa', 'edit', 'editA') + rb('d3', 'cube', 'd3', 'd3A', {name: name || '3D'}) + rb('dual', 'dual', 'dual', 'dualA') + rb('flip', 'flip', 'flip', 'flipA') + '</div>' +
      '<div class="cm-pick" id="cmPick" hidden><div class="cm-strip" id="cmStrip" aria-label="' + esc(t('frameA')) + '"><div class="cm-frames" id="cmFrames"></div><div class="cm-frame" id="cmFrame" role="slider" tabindex="0" aria-label="' + esc(t('frameA')) + '"></div></div><button type="button" class="cm-secs" data-cm="secs" aria-label="' + esc(t('secsA')) + '"></button></div>' +
      '<div class="cm-wide cm-wide-top" id="cmWide" hidden role="slider" tabindex="0" aria-orientation="vertical" aria-valuemin="0" aria-valuemax="100" aria-label="' + esc(t('wideA')) + '"><canvas id="cmWideC" width="432" height="243"></canvas><span>' + esc(t('ytFrame')) + '</span></div>' +
      '<div class="cm-bottom" id="cmBottom"><div class="cm-modes" role="tablist" aria-label="' + esc(t('modes')) + '">' + MODES.map(function (m) { return '<button type="button" role="tab" class="cm-mode" data-cm="mode" data-v="' + m + '">' + esc(t(m)) + '</button>'; }).join('') + '</div>' +
      '<div class="cm-row"><button type="button" class="cm-side" data-cm="gallery" aria-label="' + esc(t('gallery')) + '">' + ic('pics') + '</button><button type="button" class="cm-shutter" data-cm="shutter" id="cmShut"><i></i><span class="cm-prog" id="cmProg" hidden></span></button><button type="button" class="cm-side cm-heart" data-cm="like" aria-label="' + esc(t('like')) + '">' + ic('heart') + '</button></div></div>' +
      '<div class="cm-kb" id="cmKb" hidden><button type="button" class="cm-chip is-gold" data-cm="new">' + ic('spark') + esc(t('newT')) + '</button><button type="button" class="cm-chip" data-cm="shorter">' + esc(t('shorter')) + '</button><button type="button" class="cm-chip" data-cm="lang" id="cmLang"></button><button type="button" class="cm-chip cm-ichip" data-cm="like" aria-label="' + esc(t('like')) + '">' + ic('heart') + '</button><button type="button" class="cm-chip cm-ichip" data-cm="savetext" aria-label="' + esc(t('save')) + '">' + ic('save') + '</button></div>' +
      '<section class="cm-after" id="cmAfter" hidden aria-label="' + esc(t('auto')) + '"></section>' +
      '<div class="cm-review" id="cmReview" hidden></div>' +
      '<p class="cm-toast" id="cmHint" role="status" aria-live="polite" hidden></p>' +
      '<input type="file" id="cmFile" hidden>';
  }
  function rb(k, icon, lbl, aria, o) { return '<button type="button" class="cm-rb cm-rb-' + k + '" data-cm="' + k + '" aria-label="' + esc(t(aria, o)) + '"><span class="cm-rbi">' + ic(icon) + '</span><small>' + esc(t(lbl, o)) + '</small></button>'; }
  function $(id) { return D.getElementById(id); }

  function mount() {
    if (EL) return;
    D.documentElement.classList.add('st-camone');
    EL = D.createElement('main'); EL.id = 'cam'; EL.className = 'cm'; EL.setAttribute('data-ld-door', 'studio'); EL.innerHTML = html();
    D.body.appendChild(EL);
    STAGE = $('cmStage'); CAMV = $('cmV'); CLIPV = $('cmClip'); STILL = $('cmStill'); TXT = $('cmTx'); FILE = $('cmFile'); STK = $('cmStk'); WIDE = $('cmWide'); WIDEC = $('cmWideC'); OV = $('cmOv');
    try { if ((W.navigator.standalone || (W.matchMedia && W.matchMedia('(display-mode: standalone)').matches)) && !D.referrer) EL.classList.add('is-solo'); } catch (e) { }
    EL.addEventListener('click', onTap);
    TXT.addEventListener('click', function () { if (!RT.edit && !RT.take && !RT.review) editOn(); });
    STAGE.addEventListener('click', function (e) { if (RT.take && !RT.edit && !(e.target.closest && e.target.closest('.cm-stk'))) playPause(); });
    TXT.addEventListener('keydown', function (e) { if (!RT.edit && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); editOn(); } else if (RT.edit && e.key === 'Escape') { e.preventDefault(); editOff(); } });
    TXT.addEventListener('input', function () { if (RT.edit) { ST.text = plain(TXT); keep(); } });
    FILE.addEventListener('change', onFile);
    CLIPV.addEventListener('timeupdate', clipTime); CLIPV.addEventListener('ended', function () { if (RT.take) takeLoop(); });
    wireSwipe(); wireSticker(); wirePick(); wireWide();
    CAMV.addEventListener('resize', camSize); CAMV.addEventListener('loadedmetadata', camSize);
    CLIPV.addEventListener('loadedmetadata', function () { var tk = RT.take; if (tk) fitCam(tk, CLIPV.videoWidth, CLIPV.videoHeight); });
    W.addEventListener('resize', geom);
    ENV.stage = STAGE; ENV.video = CAMV;
    try { LY.mount(ENV); } catch (e) { }
    D.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !RT.edit) { if (backOne()) e.preventDefault(); } });
    W.addEventListener('popstate', function () { if (HIST > 0) { HIST--; backOne(true); } });
    D.addEventListener('visibilitychange', function () { if (D.hidden) { if (RT.rec) stopRec(); if (RT.stream) { stopCam(); RT.wasOn = true; } } else { if (RT.wasOn) { RT.wasOn = false; startCam(); } if (RT.take && !RT.take.job && CLIPV.paused) playTake(); } });
    if (W.visualViewport) { var vv = W.visualViewport, kb = function () { var k = $('cmKb'); if (!k) return; var off = Math.max(0, W.innerHeight - (vv.height + vv.offsetTop)); k.style.bottom = 'calc(' + Math.round(off) + 'px + ' + (off > 40 ? '8px' : 'env(safe-area-inset-bottom,0px) + 14px') + ')'; }; vv.addEventListener('resize', kb); vv.addEventListener('scroll', kb); }
    if (W.StudioLive) W.StudioLive.hook({text: onText, done: onDone, gate: function () { if (W.StudioMember) W.StudioMember.sheet('ai'); }, sig: function () { return ''; }});
    paint();
    if (ST.stk.on) stickerOn(true);
    /* the camera at open only when the phone already said yes (no prompt, no heavy start); else the user taps "Turn on the camera" */
    allowed().then(function (yes) { if (yes) startCam(); else paint(); });
  }

  /* ---------- paint ---------- */
  function plain(el) { return String(el.innerText || el.textContent || '').replace(/ /g, ' ').replace(/\n{3,}/g, '\n\n').trim(); }
  function paintText() {
    var tx = ST.text, ed = RT.edit;
    TXT.className = 'cm-tx cm-l-' + ST.look + (!tx && !ed ? ' is-empty' : '') + (RT.writing ? ' is-writing' : '');
    TXT.style.setProperty('--c', ST.color);
    TXT.style.setProperty('--ink', isLight(ST.color) ? '#111' : '#fff');
    if (!ed) TXT.textContent = RT.writing ? t('writing') : (tx || t('empty'));
  }
  function paint() {
    if (!EL) return;
    var m = ST.mode, live = !!RT.rec, after = !!RT.take, rev = !!RT.review, ed = RT.edit;
    EL.dataset.mode = m; EL.classList.toggle('is-rec', live); EL.classList.toggle('is-edit', ed); EL.classList.toggle('is-after', after); EL.classList.toggle('is-review', rev);
    EL.classList.toggle('is-big', !!(after && RT.take.big));
    paintText();
    EL.querySelectorAll('[data-cm=mode]').forEach(function (b) { var on = b.dataset.v === m; b.classList.toggle('is-on', on); b.setAttribute('aria-selected', on); });
    EL.querySelectorAll('[data-cm=look]').forEach(function (b) { var on = b.dataset.v === ST.look; b.classList.toggle('is-on', on); b.setAttribute('aria-checked', on); });
    EL.querySelectorAll('[data-cm=col]').forEach(function (b) { var on = b.dataset.v === ST.color; b.classList.toggle('is-on', on); b.setAttribute('aria-checked', on); });
    var liked = !!(ST.text && W.StudioAcc && W.StudioAcc.isLiked && W.StudioAcc.isLiked(ST.text));
    EL.querySelectorAll('[data-cm=like]').forEach(function (b) { b.classList.toggle('is-on', liked); b.setAttribute('aria-pressed', liked); b.disabled = !ST.text; });
    var d3 = EL.querySelector('.cm-rb-d3'); d3.classList.toggle('is-on', !!ST.stk.on); d3.setAttribute('aria-pressed', !!ST.stk.on);
    var du = EL.querySelector('.cm-rb-dual'), duOn = dualOn() && m === 'talk'; du.classList.toggle('is-on', duOn); du.setAttribute('aria-pressed', duOn); du.disabled = m !== 'talk';
    var nw = EL.querySelector('.cm-rb-new'); nw.classList.toggle('is-busy', !!RT.writing); nw.setAttribute('aria-busy', !!RT.writing);
    $('cmLang').textContent = T.lang[(['en', 'de', 'es'].indexOf(accLang()) + 1) % 3];   /* the chip names the language it writes in next */
    /* the background: a picked photo or clip, the camera, or the way to turn it on */
    var hasClip = m === 'broll' && RT.clip, hasStill = m === 'photo' && RT.still;
    STILL.hidden = !hasStill; if (hasStill && STILL.getAttribute('src') !== RT.still) STILL.src = RT.still;
    CLIPV.hidden = !(hasClip || after);
    CAMV.hidden = !!(hasClip || hasStill || after || rev);
    $('cmOff').hidden = !!(RT.stream || RT.starting || hasClip || hasStill || after || rev);
    var er = $('cmErr'); er.hidden = !RT.camErr; er.textContent = RT.camErr ? t('camErr') : '';
    $('cmPick').hidden = !(hasClip && !after && !rev); EL.classList.toggle('is-pick', !$('cmPick').hidden);
    $('cmTools').hidden = !ed; $('cmKb').hidden = !ed; EL.querySelector('[data-cm=done]').hidden = !ed;
    $('cmAfter').hidden = !after; $('cmReview').hidden = !rev;
    STK.hidden = !ST.stk.on;
    var sh = $('cmShut'); sh.className = 'cm-shutter cm-s-' + (m === 'photo' ? 'photo' : hasClip ? 'make' : 'rec') + (live ? ' is-live' : '');
    sh.setAttribute('aria-label', t(m === 'photo' ? 'shoot' : hasClip ? 'makeA' : live ? 'stopA' : 'recA'));
    sh.disabled = !!RT.busy;
    pill(); geom(); paintTop(); fitDual();
    if (hasClip) paintPick();
    loopOn();
  }
  /* top right: the picture size, the microphone with its bars (TALK), and after a take the sound button */
  function paintTop() {
    if (!EL) return;
    var cam = !!RT.stream && !RT.take && !RT.review && !RT.edit, q = $('cmQ'), mic = $('cmMic'), snd = $('cmSnd');
    q.hidden = !(cam && CAM.w && !RT.rec);
    if (!q.hidden) { var nm = CC.tierName(CAM.w, CAM.h); q.textContent = nm; q.setAttribute('aria-label', t('qA', {q: nm, w: CAM.w, h: CAM.h})); q.classList.toggle('is-max', CC.tierOf(CAM.w, CAM.h) === 'max'); }
    mic.hidden = !(cam && ST.mode === 'talk');
    if (!mic.hidden) { var at = micTrack(), bad = !at || at.muted || !!(RT.mtr && RT.mtr.dead); mic.classList.toggle('is-off', bad); mic.querySelector('.cm-mi').innerHTML = ic(bad ? 'micOff' : 'mic'); mic.setAttribute('aria-label', t(bad ? 'micOffA' : 'micA')); mic.setAttribute('aria-pressed', String(!bad)); }
    snd.hidden = !RT.take || !!RT.edit;
    if (!snd.hidden) { var tk = RT.take, on = tk.snd && !tk.blocked; snd.innerHTML = ic(on ? 'snd' : 'sndOff') + (tk.blocked ? '<b>' + esc(t('tapSound')) + '</b>' : ''); snd.classList.toggle('is-off', !on); snd.classList.toggle('is-ask', !!tk.blocked); snd.setAttribute('aria-label', t(on ? 'sndOn' : 'sndOff')); snd.setAttribute('aria-pressed', String(!!on)); }
  }
  function pill() {
    var p = $('cmPill'); if (!p) return; var s = '';
    if (RT.rec) s = '<b class="cm-dot"></b>' + esc(t('rec')) + ' <span id="cmClock">' + clock(Date.now() - RT.rec.t0) + '</span>' + (RT.rec.dual ? ' <span class="cm-pd">' + esc(t('dualPill')) + '</span>' : '');
    else if (RT.take || RT.review || RT.edit) s = '';
    else if (dualOn() && ST.mode === 'talk') s = esc(t('dualPill'));
    else if (ST.stk.on) s = '<span class="cm-p3">3D</span>' + esc(t('stkPill', {name: herName() || '3D'}).replace(/^3D\s*/, ''));
    p.innerHTML = s; p.hidden = !s; p.classList.toggle('is-rec', !!RT.rec);
  }
  function clock(ms) { var s = Math.max(0, Math.floor(ms / 1000)); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  function isLight(c) { var m = /^#?([0-9a-f]{6})$/i.exec(c || ''); if (!m) return true; var n = parseInt(m[1], 16); return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) > 150; }
  var HINT_T = 0;
  function hint(s, ms) { var h = $('cmHint'); if (!h) return; h.textContent = s; h.hidden = !s; clearTimeout(HINT_T); if (s) HINT_T = setTimeout(function () { h.hidden = true; }, ms || 2600); }

  /* ---------- one step back: edit -> camera, after/review -> camera (twice to throw a take away), camera -> leave ---------- */
  var HIST = 0;
  function pushStep() { try { W.history.pushState({cam: 1}, '', W.location.href); HIST++; } catch (e) { } }
  function dropStep() { if (HIST > 0) { HIST--; SKIPPOP++; try { W.history.back(); } catch (e) { SKIPPOP--; } } }
  var SKIPPOP = 0;
  W.addEventListener('popstate', function (e) { if (SKIPPOP > 0) { SKIPPOP--; e.stopImmediatePropagation(); } }, true);
  function backOne(fromPop) {
    if (RT.edit) { editOff(fromPop); return true; }
    if (RT.take) { if (RT.take.big) { RT.take.big = false; paintAfter(); paint(); if (fromPop) pushStep(); return true; } closeTake(fromPop); return true; }
    if (RT.review) { closeReview(fromPop); return true; }
    if (RT.clip && ST.mode === 'broll') { dropClip(); return true; }
    if (RT.still && ST.mode === 'photo') { RT.still = ''; paint(); return true; }
    return false;
  }
  function leave() {
    stopCam();
    /* 13 Dec 2026: inside the app (studio-frame.js) the app closes the frame; never walk the app's history from here */
    if (W.parent !== W) {
      /* 13 Dec 2026: opened from the Studio screen of the third tab (studio/?hub=1): one step back is that screen */
      try { if (/[?&]hub=1/.test(new URL(D.referrer).search) && W.history.length > 1) { W.history.back(); return; } } catch (e) { }
      try { W.parent.postMessage({ lowiStudio: 'close' }, W.location.origin); return; } catch (e) { }
    }
    try { if (D.referrer && new URL(D.referrer).origin === W.location.origin && W.history.length > 1) { W.history.go(-(HIST + 1)); return; } } catch (e) { }
    W.location.href = '../';
  }

  /* ---------- taps ---------- */
  function onTap(e) {
    var b = e.target.closest('[data-cm]'); if (!b || !EL.contains(b) || b.disabled) return;
    var k = b.dataset.cm;
    if (k === 'close') { if (!backOne()) leave(); return; }
    if (k === 'done') return editOff();
    if (k === 'camon') return startCam(true);
    if (k === 'mode') return setMode(b.dataset.v);
    if (k === 'new') return newText();
    if (k === 'shorter') return newText({shorter: true});
    if (k === 'lang') { var ls = ['en', 'de', 'es'], nx = ls[(ls.indexOf(accLang()) + 1) % 3], a = A(); if (a && W.StudioAcc) { W.StudioAcc.update(a.id, {lang: nx}); } paint(); return newText({lang: nx}); }
    if (k === 'edit') return editOn();
    if (k === 'look') { ST.look = b.dataset.v; keep(); paint(); return; }
    if (k === 'col') { ST.color = b.dataset.v; keep(); paint(); return; }
    if (k === 'like') { if (!ST.text || !W.StudioAcc) return; if (RT.edit) ST.text = plain(TXT) || ST.text; W.StudioAcc.like(ST.text, 'spoken'); paint(); return; }
    if (k === 'savetext') { if (!ST.text || !W.StudioAcc) return; ST.text = plain(TXT) || ST.text; keep(); W.StudioAcc.win(ST.text, 'spoken'); hint(t('savedT')); return; }
    if (k === 'd3') return stickerOn(!ST.stk.on);
    if (k === 'dual') { if (!dualOK()) { hint(t('noDual')); return; } ST.dual = !ST.dual; keep(); if (ST.dual && ST.wideSeen < 2) { ST.wideSeen++; keep(); hint(t('wideHint'), 4600); } return paint(); }
    if (k === 'q') return qTap();
    if (k === 'mic') return micTap();
    if (k === 'snd') return sndTap();
    if (k === 'kind') return kindTap(b.dataset.v);
    if (k === 'pause') return pauseTap(+b.dataset.i);
    if (k === 'traw') return rawOut();
    if (k === 'flip') { ST.face = ST.face === 'user' ? 'environment' : 'user'; keep(); CAMV.classList.toggle('mir', ST.face === 'user'); if (RT.stream && !RT.rec) startCam(); return; }
    if (k === 'gallery') { FILE.accept = ST.mode === 'photo' ? 'image/*' : 'video/*'; FILE.value = ''; FILE.click(); return; }
    if (k === 'shutter') return shutter();
    if (k === 'secs') { var c = RT.clip; if (!c) return; var opts = SECS.filter(function (s) { return s <= Math.max(5, c.dur); }); c.sec = opts[(opts.indexOf(c.sec) + 1) % opts.length] || 5; c.start = Math.max(0, Math.min(c.start, c.dur - c.sec)); paintPick(); return; }
    if (k === 'word') return toggleWord(+b.dataset.i);
    if (k === 'fmt') { var tk = RT.take; if (!tk) return; if (b.dataset.v === 'h' && !dualOK()) { hint(t('noDual')); return; } tk.fmt[b.dataset.v] = !tk.fmt[b.dataset.v]; if (!tk.fmt.v && !tk.fmt.h) tk.fmt.v = true; changed(tk); paintAfter(); geom(); return; }
    if (k === 'manual') { if (!RT.take) return; RT.take.big = !RT.take.big; if (RT.take.big) pushStep(); else dropStep(); paintAfter(); paint(); return; }
    if (k === 'tsave' || k === 'tpost') return takeOut(k === 'tpost', b);
    if (k === 'retake') { if (!sure(b)) return; if (RT.take) closeTake(); else closeReview(); return; }
    if (k === 'rsave' || k === 'rpost') return reviewOut(k === 'rpost', b);
    if (k === 'pp') return playPause();
  }
  function sure(b) { if (b.dataset.sure === '1') { b.dataset.sure = ''; return true; } b.dataset.sure = '1'; var o = b.innerHTML; b.textContent = t('again'); setTimeout(function () { if (b.dataset.sure === '1') { b.dataset.sure = ''; b.innerHTML = o; } }, 4000); return false; }
  function setMode(m) {
    if (MODES.indexOf(m) < 0 || m === ST.mode || RT.rec || RT.take || RT.review || RT.busy) return;
    ST.mode = m; keep();
    if (m === 'talk' && RT.stream && !RT.stream.getAudioTracks().length) addMic();
    paint();
  }
  /* swipe sideways on the picture = the next mode, like the iPhone camera */
  function wireSwipe() {
    var sx = 0, sy = 0, st = 0;
    STAGE.addEventListener('touchstart', function (e) { if (e.touches.length !== 1) { sx = -1; return; } sx = e.touches[0].clientX; sy = e.touches[0].clientY; st = Date.now(); }, {passive: true});
    STAGE.addEventListener('touchend', function (e) {
      if (sx < 0 || RT.edit || RT.take || RT.review || RT.rec || DRAG) return; var p = e.changedTouches[0], dx = p.clientX - sx, dy = p.clientY - sy;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.6 && Date.now() - st < 700) { var i = MODES.indexOf(ST.mode) + (dx < 0 ? 1 : -1); if (i >= 0 && i < MODES.length) setMode(MODES[i]); }
    }, {passive: true});
  }

  /* ---------- text editing in place ---------- */
  function editOn() {
    if (RT.edit || RT.rec || RT.take || RT.review) return;
    RT.edit = true; paint();
    TXT.textContent = ST.text || '';
    try { TXT.setAttribute('contenteditable', 'plaintext-only'); if (TXT.contentEditable !== 'plaintext-only') TXT.setAttribute('contenteditable', 'true'); } catch (e) { TXT.setAttribute('contenteditable', 'true'); }
    TXT.focus();
    try { var r = D.createRange(); r.selectNodeContents(TXT); r.collapse(false); var s = W.getSelection(); s.removeAllRanges(); s.addRange(r); } catch (e) { }
    pushStep();
  }
  function editOff(fromPop) {
    if (!RT.edit) return;
    var v = plain(TXT); if (v !== ST.text) { ST.text = v; keep(); }
    RT.edit = false; TXT.removeAttribute('contenteditable'); try { TXT.blur(); } catch (e) { }
    if (!fromPop) dropStep();
    paint();
  }

  /* ---------- New text: one hook from the existing studio-ai write run (studio/live.js) ---------- */
  function swipePool() {
    var sw = S.sw ? S.sw() : [], pls = S.lists ? S.lists() : [], by = {};
    pls.forEach(function (q) { (q.items || []).forEach(function (id) { (by[id] = by[id] || []).push(q.name); }); });
    return sw.map(function (x) { return by[x.id] ? Object.assign({}, x, {pl: by[x.id]}) : x; });
  }
  function gateOk() { if (W.StudioMember && W.StudioMember.ok && W.StudioMember.ok() === false) { W.StudioMember.sheet('ai'); return false; } return true; }
  function newText(o) {
    o = o || {}; var LV = W.StudioLive, C = W.StudioLiveCore; if (!LV || !C || RT.writing) return;
    if (RT.edit) { var v = plain(TXT); if (v) ST.text = v; }
    if (!gateOk()) return;
    var a = A() || {}, cur = ST.text, avoid = (a.vmSeen || []).slice(0, 40); if (cur) avoid.unshift(cur);
    var run = {kind: 'spoken', n: 1, account: a, pool: C.poolOf(a, swipePool(), 'spoken'), avoid: avoid, lang: o.lang || accLang()};
    if (o.shorter && cur) run.ask = t('shorterAsk') + cur;
    if (!LV.run(run)) return;
    RT.writing = {from: cur, got: false};
    if (RT.edit) { RT.edit = false; TXT.removeAttribute('contenteditable'); try { TXT.blur(); } catch (e) { } dropStep(); }
    paint();
  }
  function onText(d, run) {
    if (!RT.writing || run.kind !== 'spoken' || RT.writing.got) return;
    var s = String(d && d.text || '').trim(); if (!s) return;
    var old = ST.text; RT.writing.got = true;
    /* New text replaces it; a liked or saved text stays in Your texts, every other one only teaches the next run to avoid it */
    if (old && W.StudioAcc && W.StudioAcc.seen && !(W.StudioAcc.isLiked && W.StudioAcc.isLiked(old))) W.StudioAcc.seen(old);
    ST.text = s; keep(); RT.writing = null; paint();
    if (!REDUCED) { TXT.classList.remove('is-new'); void TXT.offsetWidth; TXT.classList.add('is-new'); }
  }
  function onDone(fin, run) {
    if (!RT.writing) return;
    var got = RT.writing.got; RT.writing = null; paint();
    if (!got && run && run.state !== 'gate') hint(t('noText'));
  }
  var REDUCED = !!(W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ---------- the camera ---------- */
  function allowed() {
    try { if (W.navigator.permissions && W.navigator.permissions.query) return W.navigator.permissions.query({name: 'camera'}).then(function (p) { return p && p.state === 'granted'; }, function () { return false; }); } catch (e) { }
    return Promise.resolve(false);
  }
  /* The microphone, the way the Talking camera learned it on real iPhones (studio/spoken.js, 30 Nov and 1 Dec 2026): the app's sound
     unlock leaves navigator.audioSession on 'ambient', and then an iPhone refuses every microphone request at once. So the type goes
     to 'auto' right before each request; if the phone still answers InvalidStateError, once more as 'play-and-record'. It is asked
     raw (echo cancelling, noise filters and auto volume are for calls and make a voice thin); the saved video makes it loud. */
  function micSess(ty) { try { var as = W.navigator.audioSession; if (as) as.type = ty || 'auto'; } catch (e) { } }
  function gum(c) {
    var md = W.navigator.mediaDevices; if (c && c.audio) micSess('auto');
    return md.getUserMedia(c).catch(function (e) {
      if (!c || !c.audio || !e || e.name !== 'InvalidStateError' || !W.navigator.audioSession) throw e;
      micSess('play-and-record'); return md.getUserMedia(c);
    });
  }
  var MIC = {echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: {ideal: 1}, sampleRate: {ideal: 48000}};
  var IOS = /iPhone|iPad|iPod/.test(W.navigator.userAgent || '') || (W.navigator.platform === 'MacIntel' && W.navigator.maxTouchPoints > 1);
  /* the picture size to try on this camera: 'max' where the user chose it, or by itself on iPhones (their encoder is built for it);
     a size that was not smooth once is not tried again until the badge is tapped */
  function wantTier() { var q = ST.q[ST.face] || 'auto'; return q === 'max' || (q === 'auto' && IOS) ? 'max' : 'hd'; }
  function startCam() {
    var md = W.navigator.mediaDevices; if (!md || !md.getUserMedia) { RT.camErr = 'none'; return paint(); }
    stopCam(); RT.camReady = false; RT.sq = false; RT.starting = true; RT.camErr = ''; RT.micErr = ''; paint();
    /* step by step (30 Nov 2026: asking for camera and microphone at once fails completely when only the microphone is blocked, or
       when a phone dislikes the size wish): both with the wished size, both plain, the camera alone; the microphone is then asked
       on its own. The camera's whole 4:3 picture, never a 9:16 slice of it (9 Dec 2026: that slice was the "zoomed in" picture). */
    var vid = CC.ask(ST.face, 'hd'), plain = {facingMode: ST.face}, wantMic = ST.mode === 'talk' && !RT.take, errA = '';
    (wantMic ? gum({video: vid, audio: MIC}).catch(function (e) { errA = (e && e.name) || errA; return gum({video: plain, audio: true}); }).catch(function (e) { errA = (e && e.name) || errA; return gum({video: vid}); })
      : gum({video: vid}))
      .catch(function () { return gum({video: plain}); })
      .catch(function () { return gum({video: true}); })
      .then(function (s) {
        RT.starting = false;
        if (!EL || D.hidden) { s.getTracks().forEach(function (k) { k.stop(); }); return; }
        RT.stream = s; CAMV.srcObject = s; var pr = CAMV.play(); if (pr && pr.catch) pr.catch(function () { });
        var vt = s.getVideoTracks()[0];
        if (wantMic && !s.getAudioTracks().length) { RT.micErr = errA; addMic(); } else meterOn();
        paint(); Promise.resolve(bigger(vt)).then(function () { if (RT.stream !== s) return; RT.camReady = true; fitDual(); }, function () { });
      }, function (e) { RT.starting = false; RT.camErr = (e && e.name) || 'err'; paint(); });
  }
  /* the lens at its widest, and the bigger picture where the camera has it and stays smooth (measured: 24 pictures a second or more) */
  function zoomMin(caps) { var z = caps && caps.zoom; return z && isFinite(z.min) ? [{zoom: z.min}] : null; }
  function bigger(vt) {
    if (!vt) return null; var caps = null, st = RT.stream; try { caps = vt.getCapabilities ? vt.getCapabilities() : null; } catch (e) { }
    var z = zoomMin(caps), max = CC.canMax(caps); RT.maxOK = max;
    var plainZoom = function () { if (z) try { var p0 = vt.applyConstraints({advanced: z}); if (p0 && p0.catch) p0.catch(function () { }); } catch (e) { } };
    if (!max || wantTier() !== 'max' || !vt.applyConstraints) { plainZoom(); paintTop(); return null; }
    var c = CC.ask(ST.face, 'max'); delete c.facingMode; if (z) c.advanced = z;
    var back = function (tell) { if (RT.stream !== st) return; ST.q[ST.face] = 'hd'; keep(); var h = CC.ask(ST.face, 'hd'); delete h.facingMode; if (z) h.advanced = z; try { var p1 = vt.applyConstraints(h); if (p1 && p1.catch) p1.catch(function () { }); } catch (e) { } if (tell) hint(t('qBack'), 4200); paintTop(); };
    var pr; try { pr = vt.applyConstraints(c); } catch (e) { plainZoom(); return null; }
    return pr.then(function () { return fps(1300); }).then(function (n) {
      if (RT.stream !== st || D.hidden) return;
      var ok = CC.tierOf(CAMV.videoWidth, CAMV.videoHeight) === 'max';
      if (!ok) return;                          /* the camera stayed at its own size: nothing to undo */
      if (n != null && !CC.smooth(n, 1000)) return back(true);
      if (ST.q[ST.face] === 'auto') { ST.q[ST.face] = 'max'; keep(); }
      paintTop();
    }, function () { plainZoom(); });
  }
  /* pictures the camera shows in one second, counted after it settled (null: this browser cannot count them) */
  function fps(ms) {
    return new Promise(function (ok) {
      if (!CAMV.requestVideoFrameCallback) return ok(null);
      var n = 0, t0 = 0, done = false, cb = function (now) { if (done) return; if (!t0) { if (now >= start + (ms - 1000)) t0 = now; } else n++; if (t0 && now - t0 >= 1000) { done = true; return ok(n); } CAMV.requestVideoFrameCallback(cb); };
      var start = W.performance.now(); CAMV.requestVideoFrameCallback(cb);
      setTimeout(function () { if (!done) { done = true; ok(t0 ? n : 0); } }, ms + 1500);
    });
  }
  /* Dual: the widest, largest frame (a square one where the camera has it, cam-core askWide), tried once per camera while Dual is on
     and nothing is filmed; kept only when it is wider and still smooth, else the normal request comes back without a word. When Dual
     goes off, the normal request comes back too (the normal quality path never runs on the Dual frame). */
  function normalAsk(caps) { var c = CC.ask(ST.face, RT.maxOK && wantTier() === 'max' ? 'max' : 'hd'), z = zoomMin(caps); delete c.facingMode; if (z) c.advanced = z; return c; }
  function capsOf(vt) { try { return vt.getCapabilities ? vt.getCapabilities() : null; } catch (e) { return null; } }
  function applyQuiet(vt, c) { try { var p = vt.applyConstraints(c); if (p && p.catch) p.catch(function () { }); } catch (e) { } }
  /* the frame's size: what the track says (at once after a change; a phone may say it the landscape way, wideBetter does not mind),
     else what the picture shows */
  function dims(vt) { var g = null; try { g = vt.getSettings ? vt.getSettings() : null; } catch (e) { } return g && g.width > 0 && g.height > 0 ? {w: g.width, h: g.height} : {w: CAMV.videoWidth, h: CAMV.videoHeight}; }
  function wantWide() { return dualOn() && ST.mode === 'talk'; }
  function fitDual() {
    var st = RT.stream, vt = st && st.getVideoTracks()[0];
    if (!vt || !vt.applyConstraints || !RT.camReady || RT.sqTry || RT.rec || RT.starting) return;
    if (!wantWide()) { if (RT.sq) { RT.sq = false; applyQuiet(vt, normalAsk(capsOf(vt))); } return; }
    if (RT.sq || RT.sqBad[ST.face] || RT.take || !CAMV.videoWidth) return;
    var face = ST.face, caps = capsOf(vt), before = dims(vt), c = CC.askWide(face, caps), z = zoomMin(caps), pr;
    delete c.facingMode; if (z) c.advanced = z;
    var give = function () { RT.sqTry = false; RT.sqBad[face] = 1; };
    RT.sqTry = true;
    try { pr = vt.applyConstraints(c); } catch (e) { give(); return; }
    Promise.resolve(pr).then(function () { return fps(1300); }).then(function (n) {
      RT.sqTry = false; if (RT.stream !== st) return;
      var now = dims(vt);
      if (CC.wideBetter(before, now) && (n == null || CC.smooth(n, 1000))) { RT.sq = true; camSize(); return fitDual(); }
      RT.sqBad[face] = 1;
      if (!RT.rec) applyQuiet(vt, normalAsk(caps));   /* never change the picture size while a take is filmed */
      else RT.sq = true;                              /* given back when Dual goes off */
    }, function () { give(); });                     /* OverconstrainedError and friends: the camera kept its picture */
  }
  function camSize() {
    var w = CAMV.videoWidth, h = CAMV.videoHeight; if (!w || !h || (w === CAM.w && h === CAM.h)) return;
    CAM.w = w; CAM.h = h; geom(); paintTop();
  }
  /* the badge: tap to change the picture size (when the camera has the bigger one), else it says what it films in */
  function qTap() {
    if (RT.rec || !RT.stream || !CAM.w) return;
    var nm = CC.tierName(CAM.w, CAM.h);
    if (!RT.maxOK) return hint(t('qOnly', {q: nm, w: CAM.w, h: CAM.h}), 3200);
    ST.q[ST.face] = CC.tierOf(CAM.w, CAM.h) === 'max' ? 'hd' : 'max'; keep(); if (RT.sq) { RT.sq = false; RT.sqBad[ST.face] = 1; }
    var vt = RT.stream.getVideoTracks()[0], st = RT.stream;
    if (ST.q[ST.face] === 'max') bigger(vt);
    else { var h = CC.ask(ST.face, 'hd'); delete h.facingMode; try { var p = vt.applyConstraints(h); if (p && p.catch) p.catch(function () { }); } catch (e) { } }
    setTimeout(function () { if (RT.stream === st && CAM.w) hint(t('qNow', {q: CC.tierName(CAM.w, CAM.h), w: CAM.w, h: CAM.h}), 2600); }, 1900);
  }
  function micTrack() { return (RT.stream && RT.stream.getAudioTracks().filter(function (k) { return k.readyState === 'live'; })[0]) || null; }
  function micDenied() { var e = RT.micErr || ''; return e === 'NotAllowedError' || e === 'SecurityError' || e === 'PermissionDeniedError'; }
  /* the microphone on its own: at open when the pair was refused, fresh for a take when it is gone (after a call, the phone's own
     camera, the app in the background), and from a tap on its button */
  function addMic(tell) {
    var md = W.navigator.mediaDevices; if (!md || !RT.stream) return Promise.resolve(false);
    var st = RT.stream;
    return gum({audio: MIC}).catch(function () { return gum({audio: true}); }).then(function (ms) {
      if (RT.stream !== st) { ms.getTracks().forEach(function (k) { k.stop(); }); return false; }
      st.getAudioTracks().forEach(function (k) { try { k.stop(); } catch (e) { } try { st.removeTrack(k); } catch (e) { } });
      ms.getAudioTracks().forEach(function (k) { st.addTrack(k); });
      RT.micErr = ''; meterOn(); paintTop(); return true;
    }, function (e) { RT.micErr = (e && e.name) || 'NotAllowedError'; paintTop(); if (tell) hint(t(micDenied() ? 'micDenied' : 'micBusy'), 5200); return false; });
  }
  function micTap() {
    if (RT.rec && micTrack()) return;
    var at = micTrack(), Mt = RT.mtr;
    if (Mt && Mt.ac && Mt.ac.state === 'suspended') try { Mt.ac.resume(); } catch (e) { }
    if (at && !at.muted && !(Mt && Mt.dead)) return hint(t('micOn'), 3200);
    addMic(true);
  }
  /* the bars: read from the very sound track that is recorded, so if they move, your voice is in the video */
  function meterOn() {
    var at = micTrack(), Mt = RT.mtr; if (!at) return meterOff(); if (Mt && Mt.at === at) return;
    meterOff();
    try {
      var AC = W.AudioContext || W.webkitAudioContext; if (!AC) return;
      var ac = new AC(); if (ac.resume) { var p = ac.resume(); if (p && p.catch) p.catch(function () { }); }
      var src = ac.createMediaStreamSource(new MediaStream([at])), an = ac.createAnalyser(); an.fftSize = 1024; src.connect(an);
      RT.mtr = {at: at, ac: ac, src: src, an: an, buf: new Float32Array(an.fftSize), top: 0, dead: false};
      at.onmute = at.onunmute = function () { paintTop(); }; at.onended = function () { if (RT.mtr && RT.mtr.at === at) meterOff(); paintTop(); };
    } catch (e) { RT.mtr = null; }
  }
  function meterOff() { var Mt = RT.mtr; RT.lv = 0; if (!Mt) return; RT.mtr = null; try { Mt.src.disconnect(); } catch (e) { } try { Mt.ac.close(); } catch (e) { } }
  var BARS = null;
  function meterTick() {
    var Mt = RT.mtr; if (!Mt) { RT.lv = 0; return; }
    var b = Mt.buf, s = 0, pk = 0; try { Mt.an.getFloatTimeDomainData(b); } catch (e) { return; }
    for (var i = 0; i < b.length; i++) { var v = b[i]; s += v * v; if (v > pk) pk = v; else if (-v > pk) pk = -v; }
    /* on a decibel scale (-60 dB nothing, -15 dB full): a raw microphone is quiet, and its bars must still move when it hears you */
    var r = Math.sqrt(s / b.length); RT.lv = r > 1e-6 ? Math.max(0, Math.min(1, (20 * Math.log(r) / Math.LN10 + 60) / 45)) : 0; if (pk > Mt.top) Mt.top = pk;
    if (RT.rec && pk > RT.rec.pk) RT.rec.pk = pk;
    BARS = BARS || EL.querySelectorAll('#cmMic .cm-lv i');
    for (var j = 0; j < BARS.length; j++) BARS[j].style.transform = 'scaleY(' + Math.max(0.16, Math.min(1, RT.lv * (j === 1 ? 1.25 : 0.9))).toFixed(2) + ')';
  }
  function stopCam() { meterOff(); if (RT.stream) { RT.stream.getTracks().forEach(function (k) { try { k.stop(); } catch (e) { } }); RT.stream = null; } if (CAMV) CAMV.srcObject = null; CAM.w = CAM.h = 0; micSess('auto'); }
  function recMime() { var M = W.MediaRecorder; if (!M) return ''; return ['video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].filter(function (m) { try { return M.isTypeSupported(m); } catch (e) { return false; } })[0] || ''; }
  /* Dual: TikTok 9:16 and YouTube 16:9 from one take. Both are cut from the take when it is saved (12 Dec 2026: no second recorder
     while filming any more), so it needs a maker: the exact one (studio/cam-maker.js, WebCodecs) or a recorder with a canvas stream. */
  function exactOK() { return !!(W.StudioCamMaker && W.StudioCamMaker.make && W.VideoDecoder && W.VideoEncoder && W.VideoFrame); }
  function dualOK() { return exactOK() || (!!W.MediaRecorder && !!recMime() && !!(W.HTMLCanvasElement && W.HTMLCanvasElement.prototype.captureStream)); }
  function dualOn() { return !!ST.dual && dualOK(); }

  /* ---------- what a layer gets from the camera (studio/cam-layers.js): the stage, the picture, a canvas over it, the loudness ---------- */
  var ENV = {stage: null, video: null, lang: L, rec: null,
    overlay: function () { if (!OV) return null; if (!OVX) OVX = OV.getContext('2d'); ovSize(); OV.hidden = false; return OVX; },
    level: function () { return RT.lv || 0; }, hint: function (s, ms) { hint(String(s || ''), ms); },
    cam: function () { return {w: CAM.w, h: CAM.h, mir: ST.face === 'user'}; },
    crops: function () { return LY.crops(CAM.w || 1080, CAM.h || 1920, {hy: ST.hy}); },
    dual: function () { return dualOn() && ST.mode === 'talk'; }};
  function ovSize() { var dpr = Math.min(2, W.devicePixelRatio || 1), w = Math.round((STAGE.clientWidth || 1) * dpr), h = Math.round((STAGE.clientHeight || 1) * dpr); if (OV.width !== w || OV.height !== h) { OV.width = w; OV.height = h; } }
  /* camera pixels -> the stage on the screen (the picture covers the 9:16 stage, a selfie is mirrored) */
  function stageMap(sw, sh, mir) { var w = OV.width || 1, h = OV.height || 1; return LY.map(sw, sh, LY.cover(sw, sh, w, h), w, h, mir); }
  function anyLayer() { var l = LY.list(); for (var i = 0; i < l.length; i++) { try { if (l[i].on && l[i].on()) return true; } catch (e) { } } return false; }

  /* ---------- every frame while the camera or a take shows: the bars, the layers, the wide window ---------- */
  function loopOn() { if (!RT.raf && EL) RT.raf = W.requestAnimationFrame(loop); }
  function loop(now) {
    RT.raf = 0; if (!EL) return;
    var tk = RT.take, src = tk ? CLIPV : CAMV;
    if (!tk && (!RT.stream || RT.review)) { if (OV && !OV.hidden) OV.hidden = true; return; }   /* paint() starts it again */
    var sw = src.videoWidth, sh = src.videoHeight;
    if (sw && sh) {
      if (!tk) { if (sw !== CAM.w || sh !== CAM.h) camSize(); meterTick(); }
      else { fitCam(tk, sw, sh); sw = tk.cam.w; sh = tk.cam.h; }
      try { layers(now, tk, sw, sh); } catch (e) { }
      var pc = tk ? $('cmWideT') : (WIDE.hidden ? null : WIDEC);
      if (pc && now - RT.pipT > 30) { RT.pipT = now; try { drawWide(pc, src, sw, sh, tk ? tk.hy : ST.hy, tk ? tk.mir : ST.face === 'user', tk ? (tk.lay ? CLIPV.currentTime : -1) : -1, tk); } catch (e) { } }
    }
    RT.raf = W.requestAnimationFrame(loop);
  }
  function layers(now, tk, sw, sh) {
    if (tk) {   /* the take plays: what the layers did, drawn again from their tracks (not while the videos are made: one reader at a time) */
      if (!tk.lay || tk.job) { if (!OV.hidden) OV.hidden = true; return; }
      var x = ENV.overlay(); x.clearRect(0, 0, OV.width, OV.height); LY.draw(x, stageMap(sw, sh, tk.mir), CLIPV.currentTime, tk.lay); return;
    }
    if (!anyLayer()) { if (!OV.hidden) OV.hidden = true; return; }
    ENV.rec = RT.rec ? {t: (W.performance.now() - RT.rec.p0) / 1000} : null;
    if (OVX && !OV.hidden) { ovSize(); OVX.clearRect(0, 0, OV.width, OV.height); }
    LY.live(now, stageMap(sw, sh, ST.face === 'user'), ENV);
  }
  /* the small 16:9 window: the picture's whole width at the band, with the hook where the YouTube video has it */
  function drawWide(cv, src, sw, sh, hy, mir, tt, tk) {
    var x = cv.getContext('2d'), w = cv.width, h = cv.height, cr = LY.crops(sw, sh, {hy: hy}).h, f = (tk && tk.k) || 1;
    x.save(); if (mir) { x.translate(w, 0); x.scale(-1, 1); } x.drawImage(src, cr.x * f, cr.y * f, cr.w * f, cr.h * f, 0, 0, w, h); x.restore();
    if (tt >= 0 && tk && tk.lay && !tk.job) LY.draw(x, LY.map(sw, sh, cr, w, h, mir), tt, tk.lay);
    var vb = LY.crops(sw, sh, {hy: hy}).v, k = w / cr.w; drawStk(x, w, h, {x: (vb.x - cr.x) * k, y: (vb.y - cr.y) * k, w: vb.w * k, h: vb.h * k});
    drawHook(x, w, h, {text: ST.text, look: ST.look, color: ST.color, cx: 0.5, cy: 0.16, fs: h * 0.062});
  }
  /* where the wide picture is: its band on the stage (dashed) and the window. While filming: Dual. After a take: YouTube chosen. */
  function wideNow() {
    var tk = RT.take; if (RT.edit || RT.review) return null;
    if (tk) return tk.fmt.h && tk.cam && !tk.big ? {w: tk.cam.w, h: tk.cam.h, hy: tk.hy} : null;
    return dualOn() && ST.mode === 'talk' && RT.stream && CAM.w ? {w: CAM.w, h: CAM.h, hy: ST.hy} : null;
  }
  function geom() {
    if (!EL) return; var g = wideNow(), sf = $('cmSafe');
    sf.hidden = !g; WIDE.hidden = !g || !!RT.take;   /* after a take the window sits in the sheet */
    EL.classList.toggle('is-dualwin', !WIDE.hidden);   /* the big window shows the hook itself: the one on the stage would peek out */
    if (!g) return;
    var cr = LY.crops(g.w, g.h, {hy: g.hy}).h, sv = LY.cover(g.w, g.h, STAGE.clientWidth || 9, STAGE.clientHeight || 16);
    sf.style.top = ((cr.y - sv.y) / sv.h * 100).toFixed(2) + '%'; sf.style.height = (cr.h / sv.h * 100).toFixed(2) + '%';
    var room = g.h - cr.h, val = room > 0 ? Math.round(cr.y / room * 100) : 50, sl = RT.take ? $('cmWideS') : WIDE;
    if (sl) sl.setAttribute('aria-valuenow', String(val));
    if (!RT.take) fitWide();
  }
  /* the big 16:9 window at the top, like the iPhone's Dual: the screen's width minus 16 px each side, never down onto the right-side
     buttons (it gets narrower on a short screen), and its canvas as sharp as the screen (at most 1280 x 720) */
  function fitWide() {
    var rail = $('cmRail'), full = Math.max(120, (W.innerWidth || 390) - 32), top = WIDE.offsetTop || 0, w = full;
    if (rail && top) { var rr = rail.getBoundingClientRect(); if (rr.height) w = Math.min(full, Math.max(160, (rr.top - 10 - top) * 16 / 9)); }
    w = Math.round(w); if (WIDE.style.maxWidth !== w + 'px') WIDE.style.maxWidth = w + 'px';
    var dpr = Math.min(3, W.devicePixelRatio || 1), cw = Math.min(1280, Math.max(432, Math.round(w * dpr / 2) * 2)), ch = Math.round(cw * 9 / 16);
    if (WIDEC.width !== cw) { WIDEC.width = cw; WIDEC.height = ch; }
  }
  function setHy(v) { var tk = RT.take; ST.hy = v; keep(); if (tk) { if (Math.abs(tk.hy - v) > 1e-4) { tk.hy = v; changed(tk); } } geom(); }
  /* drag the window up or down (the picture follows the finger), or the arrow keys */
  function wireWide() {
    var drag = null;
    var win = function (e) { var el = e.target && e.target.closest ? e.target.closest('.cm-wide') : null; return el && EL.contains(el) ? el : null; };
    EL.addEventListener('pointerdown', function (e) { var el = win(e), g = wideNow(); if (!el || !g) return; var cr = LY.crops(g.w, g.h, {hy: g.hy}).h; drag = {id: e.pointerId, y: e.clientY, hy: g.hy, k: cr.w / Math.max(1, el.getBoundingClientRect().width), camH: g.h, bandH: cr.h}; try { el.setPointerCapture(e.pointerId); } catch (x) { } e.preventDefault(); });
    EL.addEventListener('pointermove', function (e) { if (!drag || e.pointerId !== drag.id) return; setHy(CC.pan(drag.hy, -(e.clientY - drag.y) * drag.k * 1.5, drag.camH, drag.bandH)); });
    var end = function (e) { if (drag && e.pointerId === drag.id) { drag = null; if (RT.take) paintAfter(); } }; EL.addEventListener('pointerup', end); EL.addEventListener('pointercancel', end);
    EL.addEventListener('keydown', function (e) { var el = win(e), g = wideNow(); if (!el || !g) return; var d = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0; if (!d) return; e.preventDefault(); setHy(CC.pan(g.hy, d * g.h * 0.04, g.h, LY.crops(g.w, g.h, {hy: g.hy}).h.h)); });
  }

  /* ---------- the shutter ---------- */
  function shutter() {
    if (RT.busy || RT.edit) return;
    var m = ST.mode;
    if (m === 'photo') return photo();
    if (m === 'broll' && RT.clip) return makeClip();
    if (RT.rec) return stopRec(true);
    if (!RT.stream) return startCam(true);
    startRec();
  }
  function startRec() {
    var mt = recMime(); if (!mt) { hint(t('noRec')); return; }
    if (RT.recWait) return;
    var talk = ST.mode === 'talk';
    var go = function () {
      RT.recWait = false; if (!RT.stream || RT.rec || RT.take || RT.review) return;
      var tracks = RT.stream.getVideoTracks().slice(), at = talk ? micTrack() : null; if (at) tracks.push(at);
      if (talk && !at) hint(t(micDenied() ? 'micDenied' : 'noMic'), 4200);
      /* the camera's own picture and the microphone, recorded as they are; nothing is drawn into this file */
      /* the high bitrate makes a long take a very large file: it needs the maker that reads a take piece by piece
         (studio/cam-maker.js); the older maker holds the whole file in memory, so without it the bitrate stays at 10 Mbit/s */
      var bits = exactOK() ? CC.recBits(CAM.w, CAM.h) : Math.min(CC.recBits(CAM.w, CAM.h), 10e6), rec;
      try { rec = new MediaRecorder(new MediaStream(tracks), {mimeType: mt, videoBitsPerSecond: bits, audioBitsPerSecond: 192000}); } catch (e) { try { rec = new MediaRecorder(new MediaStream(tracks)); } catch (x) { hint(t('noRec')); return; } }
      var R = RT.rec = {r: rec, parts: [], t0: Date.now(), p0: W.performance.now(), mt: String(rec.mimeType || mt).split(';')[0], talk: talk, mic: !!at, dual: talk && dualOn(), mir: ST.face === 'user', max: talk ? 180 : 15, cam: {w: CAM.w, h: CAM.h}, hy: ST.hy, bits: bits, pk: 0, tracks: null};
      rec.ondataavailable = function (e) { if (e.data && e.data.size) R.parts.push(e.data); };
      rec.onstop = function () { var blob = new Blob(R.parts, {type: R.mt}), ms = Date.now() - R.t0; if (RT.rec === R) { RT.rec = null; ENV.rec = null; if (!R.tracks && LY) R.tracks = LY.recStop(); } clearInterval(R.tick); paint(); if (!blob.size) return; if (R.talk) openTake({blob: blob, ms: ms, mir: R.mir, dual: R.dual, cam: R.cam, hy: R.hy, tracks: R.tracks}); else openBrollTake({blob: blob, ms: ms, mir: R.mir}); };
      try { rec.start(1000); } catch (e) { RT.rec = null; hint(t('noRec')); return; }
      R.t0 = Date.now(); R.p0 = W.performance.now();
      if (talk && LY) { try { LY.recStart({camW: CAM.w, camH: CAM.h, mir: R.mir}); } catch (e) { } }
      R.tick = setInterval(function () {
        var ms = Date.now() - R.t0, c = $('cmClock'); if (c) c.textContent = clock(ms);
        /* a microphone that gives nothing at all in the first seconds: say so while the take can still be saved */
        var Mt = RT.mtr; if (R.mic && !R.warned && ms > 2600 && Mt && Mt.ac && Mt.ac.state === 'running' && R.pk < 2e-5) { R.warned = true; Mt.dead = true; paintTop(); hint(t('micDead'), 5200); }
        if (ms > R.max * 1000) stopRec();
      }, 250);
      paint();
    };
    /* the microphone the bars show is the one recorded; it is only opened again when it is gone */
    if (talk && !micTrack()) { RT.recWait = true; addMic().then(go, go); } else go();
  }
  /* byTap: the user's tap ends the take. That tap also lets the take play back with sound (phones only allow sound from a tap). */
  function stopRec(byTap) {
    var R = RT.rec; if (!R) return;
    if (LY && !R.tracks) { try { R.tracks = LY.recStop(); } catch (e) { R.tracks = null; } } ENV.rec = null;
    try { if (R.r.state !== 'inactive') R.r.stop(); } catch (e) { }
    if (R.talk) letMicGo(byTap);
  }
  /* 12 Dec 2026 (owner: "when I finished I couldn't hear the video back"): while the microphone is open an iPhone plays quietly through
     the ear speaker. After a take the microphone is let go and the sound session goes back to 'auto', so the take plays loud. */
  function letMicGo(byTap) {
    meterOff();
    try { if (RT.stream) RT.stream.getAudioTracks().forEach(function (k) { try { k.stop(); } catch (e) { } try { RT.stream.removeTrack(k); } catch (e) { } }); } catch (e) { }
    try { if (W.navigator.audioSession && W.navigator.audioSession.type !== 'auto') micSess('auto'); } catch (e) { }
    if (byTap) { if (RT.clip) dropClip(true); try { CLIPV.muted = false; var p = CLIPV.play(); if (p && p.catch) p.catch(function () { }); } catch (e) { } }
  }

  /* ---------- what is drawn into every photo and video: the hook in its look, and her sticker ---------- */
  var FONT = '-apple-system, "SF Pro Display", system-ui, "Helvetica Neue", sans-serif', MONO = '"Courier New", ui-monospace, Menlo, monospace';
  var SIZE = 21, TY = 0.22, TXW = 0.78;
  function wrapL(x, s, maxW) { var out = []; String(s || '').split('\n').forEach(function (para) { var line = ''; para.split(/\s+/).filter(Boolean).forEach(function (w) { var tr = line ? line + ' ' + w : w; if (x.measureText(tr).width > maxW && line) { out.push(line); line = w; } else line = tr; }); out.push(line); }); return out; }
  function rrect(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
  /* o: {text, look, color, cx, cy (0..1 of the frame), fs (px)} */
  function drawHook(x, w, h, o) {
    var s = String(o.text || '').trim(); if (!s) return;
    var look = o.look || 'classic', col = o.color || '#ffffff', fs = o.fs, lh = fs * 1.24, mono = look === 'type';
    x.save(); x.font = (look === 'neon' ? '800 ' : '700 ') + fs + 'px ' + (mono ? MONO : FONT); x.textAlign = 'center'; x.textBaseline = 'middle';
    var ls = wrapL(x, s, w * TXW), cx = o.cx * w, y0 = o.cy * h - (ls.length - 1) * lh / 2 + lh / 2;
    ls.forEach(function (l, i) {
      var y = y0 + i * lh; if (!l) return;
      if (look === 'bold' || look === 'type') {
        var tw = x.measureText(l).width, px = fs * 0.32, bg = look === 'bold' ? col : '#ffffff', ink = look === 'bold' ? (isLight(col) ? '#111111' : '#ffffff') : (col === '#ffffff' ? '#111111' : col);
        x.fillStyle = bg; rrect(x, cx - tw / 2 - px, y - lh / 2 + fs * 0.04, tw + px * 2, lh, fs * 0.24); x.fill(); x.fillStyle = ink; x.fillText(l, cx, y);
      } else if (look === 'neon') {
        x.shadowColor = col; x.shadowBlur = fs * 0.7; x.fillStyle = col; x.fillText(l, cx, y); x.shadowBlur = fs * 0.25; x.fillStyle = '#ffffff'; x.globalAlpha = 0.55; x.fillText(l, cx, y); x.globalAlpha = 1; x.shadowBlur = 0;
      } else {
        x.lineJoin = 'round'; x.lineWidth = fs * 0.14; x.strokeStyle = isLight(col) ? 'rgba(0,0,0,.6)' : 'rgba(255,255,255,.7)'; x.shadowColor = isLight(col) ? 'rgba(0,0,0,.55)' : 'rgba(255,255,255,.4)'; x.shadowBlur = fs * 0.35; x.strokeText(l, cx, y); x.shadowBlur = 0; x.fillStyle = col; x.fillText(l, cx, y);
      }
    });
    x.restore();
  }
  function drawStk(x, w, h, box) {
    var im = RT.stkImg; if (!ST.stk.on || !im || !im.complete || !im.naturalWidth) return;
    box = box || {x: 0, y: 0, w: w, h: h};
    var sw = box.w * 0.3 * ST.stk.s, sh = sw * im.naturalHeight / im.naturalWidth, cx = box.x + ST.stk.x * box.w, cy = box.y + ST.stk.y * box.h;
    x.save(); if (RT.stkHue && 'filter' in x) x.filter = 'hue-rotate(' + RT.stkHue + 'deg)'; x.drawImage(im, cx - sw / 2, cy - sh / 2, sw, sh); x.restore();
  }
  /* the 9:16 frame (1080 x 1920 or what the maker uses): text where it is on screen, her where she is on screen */
  function drawOver916(text) { var look = ST.look, color = ST.color; return function (x, s, w, h) { drawStk(x, w, h); drawHook(x, w, h, {text: text != null ? text : s, look: look, color: color, cx: 0.5, cy: TY, fs: SIZE * w / 390}); }; }
  function cover(x, src, w, h, mirror, sw0, sh0) { var vw = sw0 || src.videoWidth || src.naturalWidth || w, vh = sh0 || src.videoHeight || src.naturalHeight || h, s = Math.max(w / vw, h / vh); x.save(); if (mirror) { x.translate(w, 0); x.scale(-1, 1); } x.drawImage(src, (w - vw * s) / 2, (h - vh * s) / 2, vw * s, vh * s); x.restore(); }

  /* ---------- PHOTO: the still + the text, saved as a picture ---------- */
  function photo() {
    var src = null, mir = false;
    if (RT.still && STILL.complete && STILL.naturalWidth) src = STILL;
    else if (RT.stream && CAMV.videoWidth) { src = CAMV; mir = ST.face === 'user'; }
    if (!src) { if (!RT.stream) startCam(true); return; }
    /* as large as the picture is (the 9:16 part of it), from 1080 x 1920 up to 2160 x 3840: nothing is thrown away */
    var bx = LY.box(src.videoWidth || src.naturalWidth || 1080, src.videoHeight || src.naturalHeight || 1920, 9 / 16), pw = Math.max(1080, Math.min(2160, bx.w)); pw -= pw % 2; var ph = Math.round(pw * 16 / 9);
    var cv = D.createElement('canvas'); cv.width = pw; cv.height = ph; var x = cv.getContext('2d');
    x.fillStyle = '#000'; x.fillRect(0, 0, pw, ph); cover(x, src, pw, ph, mir); drawOver916(ST.text)(x, ST.text, pw, ph);
    if (!REDUCED) { EL.classList.remove('is-flash'); void EL.offsetWidth; EL.classList.add('is-flash'); }
    cv.toBlob(function (b) { if (!b) return hint(t('madeFail')); openReview({kind: 'photo', blob: b, url: URL.createObjectURL(b)}); }, 'image/jpeg', 0.94);
  }

  /* ---------- the gallery ---------- */
  function onFile() {
    var f = FILE.files && FILE.files[0]; if (!f) return;
    if (ST.mode === 'photo' && /^image\//.test(f.type)) { if (RT.still) try { URL.revokeObjectURL(RT.still); } catch (e) { } RT.still = URL.createObjectURL(f); return paint(); }
    if (!/^video\//.test(f.type) && !/\.(mov|mp4|webm|m4v)$/i.test(f.name || '')) return;
    if (ST.mode === 'talk') { var u = URL.createObjectURL(f), v = D.createElement('video'); v.preload = 'metadata'; v.muted = true; v.src = u; v.onloadedmetadata = function () { openTake({blob: f, ms: (v.duration || 0) * 1000, mir: false, dual: dualOn(), url: u, picked: true, cam: v.videoWidth ? {w: v.videoWidth, h: v.videoHeight} : null}); }; v.onerror = function () { hint(t('madeFail')); }; return; }
    pickClip(f);
  }

  /* ---------- B-ROLL: a silent clip with the gold frame for the seconds (the one-clip picker of video-machine.js, on the camera) ---------- */
  function pickClip(f) {
    dropClip(true);
    var u = URL.createObjectURL(f), c = RT.clip = {file: f, url: u, dur: 0, start: 0, sec: 7, mir: false, frames: []};
    CLIPV.src = u; CLIPV.muted = true;
    CLIPV.onloadedmetadata = function () { if (RT.clip !== c) return; c.dur = CLIPV.duration || 0; var opts = SECS.filter(function (s) { return s <= Math.max(5, c.dur); }); if (opts.indexOf(c.sec) < 0) c.sec = opts[opts.length - 1] || 5; c.sec = Math.min(c.sec, Math.max(1, Math.floor(c.dur)) || c.sec); paint(); loopClip(); stripFrames(c); };
    CLIPV.onerror = function () { if (RT.clip === c) { dropClip(); hint(t('madeFail')); } };
    paint();
  }
  function loopClip() { var c = RT.clip; if (!c || RT.take) return; try { CLIPV.currentTime = c.start; var p = CLIPV.play(); if (p && p.catch) p.catch(function () { }); } catch (e) { } }
  function clipTime() { var c = RT.clip; if (RT.take) return takeLoop(); if (!c || ST.mode !== 'broll') return; if (CLIPV.currentTime >= c.start + c.sec - 0.05 || CLIPV.currentTime < c.start - 0.3) CLIPV.currentTime = c.start; }
  function dropClip(quiet) { var c = RT.clip; if (!c) return; RT.clip = null; try { CLIPV.pause(); CLIPV.removeAttribute('src'); CLIPV.load(); } catch (e) { } try { URL.revokeObjectURL(c.url); } catch (e) { } if (!quiet) paint(); }
  /* eight small pictures of the clip, read once after the user picked it (one hidden reader, then freed) */
  function stripFrames(c) {
    var v = D.createElement('video'), n = 8, i = 0; v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = c.url;
    var done = function () { try { v.removeAttribute('src'); v.load(); } catch (e) { } };
    v.onloadedmetadata = function () { next(); };
    var next = function () { if (RT.clip !== c || i >= n) return done(); v.currentTime = Math.min((i + 0.5) * c.dur / n, Math.max(0, c.dur - 0.05)); };
    v.onseeked = function () { try { var cv = D.createElement('canvas'); cv.width = 54; cv.height = 96; cover(cv.getContext('2d'), v, 54, 96); c.frames[i] = cv.toDataURL('image/jpeg', 0.6); } catch (e) { } i++; paintPick(); next(); };
    v.onerror = done; setTimeout(done, 20000);
  }
  function paintPick() {
    var c = RT.clip, fr = $('cmFrame'), st = $('cmStrip'); if (!c || !fr || !st) return;
    $('cmFrames').innerHTML = (c.frames.length ? c.frames : [0, 0, 0, 0, 0, 0, 0, 0]).map(function (u) { return '<i' + (u ? ' style="background-image:url(' + u + ')"' : '') + '></i>'; }).join('');
    var d = c.dur || c.sec, w = Math.max(0.08, Math.min(1, c.sec / d)), l = d ? c.start / d : 0;
    fr.style.left = (l * 100) + '%'; fr.style.width = (w * 100) + '%';
    fr.setAttribute('aria-valuemin', '0'); fr.setAttribute('aria-valuemax', String(Math.round(Math.max(0, d - c.sec)))); fr.setAttribute('aria-valuenow', String(Math.round(c.start)));
    EL.querySelector('[data-cm=secs]').textContent = t('secs', {s: c.sec});
  }
  function wirePick() {
    var st = $('cmStrip'), fr = $('cmFrame'), drag = null;
    var at = function (e) { var c = RT.clip, r = st.getBoundingClientRect(); if (!c || !c.dur) return; var p = (e.clientX - r.left) / r.width - (drag ? drag.off : 0); c.start = Math.max(0, Math.min(c.dur - c.sec, p * c.dur)); paintPick(); };
    st.addEventListener('pointerdown', function (e) { var c = RT.clip; if (!c || !c.dur) return; var r = st.getBoundingClientRect(), fl = c.start / c.dur, fw = c.sec / c.dur, p = (e.clientX - r.left) / r.width; drag = {off: p >= fl && p <= fl + fw ? p - fl : fw / 2}; try { st.setPointerCapture(e.pointerId); } catch (x) { } at(e); e.preventDefault(); });
    st.addEventListener('pointermove', function (e) { if (drag) at(e); });
    var end = function () { if (!drag) return; drag = null; loopClip(); }; st.addEventListener('pointerup', end); st.addEventListener('pointercancel', end);
    fr.addEventListener('keydown', function (e) { var c = RT.clip; if (!c) return; var d = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0; if (!d) return; e.preventDefault(); c.start = Math.max(0, Math.min(c.dur - c.sec, c.start + d)); paintPick(); loopClip(); });
  }
  function makeClip() {
    var c = RT.clip; if (!c || RT.busy) return;
    var unlocked = prime(c.url, true);
    busy(0);
    renderTo({url: c.url, mir: c.mir, ranges: [{s: c.start, e: Math.min(c.dur || c.start + c.sec, c.start + c.sec)}], w: 1080, h: 1920, sound: false, v: unlocked, draw: function (x, w, h) { drawOver916(ST.text)(x, ST.text, w, h); }, onP: busy})
      .then(function (b) { busy(-1); openReview({kind: 'video', blob: b, url: URL.createObjectURL(b)}); }, function () { busy(-1); hint(t('madeFail')); });
  }
  /* a filmed B-roll: no sound, the whole take (at most 15 s) with the text */
  function openBrollTake(tk) {
    var url = URL.createObjectURL(tk.blob), v = prime(url, true); busy(0);
    var go = function (dur) { renderTo({url: url, mir: tk.mir, ranges: [{s: 0, e: dur}], w: 1080, h: 1920, sound: false, v: v, draw: function (x, w, h) { drawOver916(ST.text)(x, ST.text, w, h); }, onP: busy})
      .then(function (b) { busy(-1); try { URL.revokeObjectURL(url); } catch (e) { } openReview({kind: 'video', blob: b, url: URL.createObjectURL(b)}); }, function () { busy(-1); hint(t('madeFail')); }); };
    durOf(url, tk.ms / 1000).then(go);
  }
  function durOf(url, guess) { return new Promise(function (ok) { var v = D.createElement('video'); v.preload = 'metadata'; v.muted = true; v.src = url; var d = function () { var x = v.duration; if (!isFinite(x) || !x) x = guess; try { v.removeAttribute('src'); v.load(); } catch (e) { } ok(Math.max(0.5, x || guess || 1)); }; v.onloadedmetadata = function () { if (isFinite(v.duration) && v.duration) return d(); v.currentTime = 1e6; v.ontimeupdate = function () { v.ontimeupdate = null; d(); }; }; v.onerror = function () { ok(guess || 1); }; setTimeout(function () { ok(guess || 1); }, 5000); }); }
  function busy(p) {
    RT.busy = p >= 0; var pr = $('cmProg'); if (pr) { pr.hidden = !(p >= 0); pr.textContent = p >= 0 ? t('making', {p: Math.round(p || 0)}) : ''; }
    var sh = $('cmShut'); if (sh) sh.disabled = !!RT.busy; if (p < 0) paint();
  }
  /* a video element unlocked inside the user's tap (iPhones refuse play() with sound later) */
  function prime(url, muted) { var v = D.createElement('video'); v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto'; v.muted = !!muted; v.src = url; try { var p = v.play(); if (p && p.catch) p.catch(function () { }); v.pause(); } catch (e) { } return v; }

  /* the maker for B-roll videos, and for a take's videos where the exact maker is missing: the take plays its kept parts into a
     canvas that a MediaRecorder films. o.crop: the part of the picture to show (camera pixels; o.k: the file's pixels for one camera
     pixel); without it the picture covers. */
  function renderTo(o) {
    return new Promise(function (res, rej) {
      var mt = recMime(), cv = D.createElement('canvas'); if (!mt || !cv.captureStream) return rej(new Error('norec'));
      cv.width = o.w; cv.height = o.h; var x = cv.getContext('2d'), v = o.v || prime(o.url, !o.sound);
      v.muted = !o.sound; v.loop = false;
      var stream = cv.captureStream(30), ac = null;
      if (o.sound) { try { var AC = W.AudioContext || W.webkitAudioContext; ac = o.ac || new AC(); var src = ac.createMediaElementSource(v), dest = ac.createMediaStreamDestination(); src.connect(dest); dest.stream.getAudioTracks().forEach(function (k) { stream.addTrack(k); }); } catch (e) { ac = null; } }
      var rec; try { rec = new MediaRecorder(stream, {mimeType: mt, videoBitsPerSecond: o.bits || (o.w >= 1080 ? 9e6 : 6e6), audioBitsPerSecond: 192000}); } catch (e) { return rej(e); }
      var parts = [], k = 0, raf = 0, all = o.ranges.reduce(function (a, r) { return a + r.e - r.s; }, 0) || 1, doneS = 0;
      rec.ondataavailable = function (e) { if (e.data && e.data.size) parts.push(e.data); };
      rec.onstop = function () { W.cancelAnimationFrame(raf); try { if (ac && !o.ac) ac.close(); } catch (e) { } try { v.pause(); v.removeAttribute('src'); v.load(); } catch (e) { } res(new Blob(parts, {type: mt.split(';')[0]})); };
      var cr = o.crop, f = o.k || 1, frame = function () { if (v.readyState < 2) return; x.fillStyle = '#000'; x.fillRect(0, 0, o.w, o.h);
        if (cr) { x.save(); if (o.mir) { x.translate(o.w, 0); x.scale(-1, 1); } x.drawImage(v, cr.x * f, cr.y * f, cr.w * f, cr.h * f, 0, 0, o.w, o.h); x.restore(); } else cover(x, v, o.w, o.h, o.mir);
        if (o.draw) o.draw(x, o.w, o.h, v.currentTime); };
      var tick = function () { if (o.dead && o.dead()) { try { rec.onstop = null; if (rec.state !== 'inactive') rec.stop(); } catch (e) { } try { v.pause(); } catch (e) { } return rej(new Error('cancel')); } frame(); var r = o.ranges[k]; if (r && o.onP) o.onP(Math.min(99, (doneS + Math.max(0, v.currentTime - r.s)) / all * 100));
        if (r && (v.currentTime >= r.e - 0.02 || v.ended)) { v.pause(); doneS += r.e - r.s; k++; if (rec.state === 'recording') try { rec.pause(); } catch (e) { } return next(); } raf = W.requestAnimationFrame(tick); };
      var next = function () { if (k >= o.ranges.length) { if (rec.state !== 'inactive') rec.stop(); return; }
        v.onseeked = function () { v.onseeked = null; frame(); if (rec.state === 'inactive') rec.start(500); else if (rec.state === 'paused') rec.resume(); var p = v.play(); (p && p.then ? p : Promise.resolve()).then(function () { raf = W.requestAnimationFrame(tick); }, function (e) { try { rec.stop(); } catch (x2) { } rej(e); }); };
        v.currentTime = Math.max(0, o.ranges[k].s); };
      v.onerror = function () { rej(new Error('video')); };
      var go = function () { (ac && ac.resume ? ac.resume() : Promise.resolve()).then(next, next); };
      if (v.readyState >= 1) go(); else v.onloadedmetadata = function () { v.onloadedmetadata = null; go(); };
    });
  }

  /* ---------- review (a photo or a B-roll video): Retake · Save · Post ---------- */
  function openReview(r) {
    RT.review = r; var el = $('cmReview');
    el.innerHTML = (r.kind === 'photo' ? '<img class="cm-rv" src="' + r.url + '" alt="">' : '<video class="cm-rv" src="' + r.url + '" playsinline muted loop autoplay></video>') +
      '<div class="cm-acts"><button type="button" class="cm-btn" data-cm="retake">' + esc(t('retake')) + '</button><button type="button" class="cm-btn" data-cm="rsave">' + ic('down') + esc(t('save')) + '</button><button type="button" class="cm-btn is-gold" data-cm="rpost">' + esc(t('post')) + '</button></div>';
    var v = el.querySelector('video'); if (v) { var p = v.play(); if (p && p.catch) p.catch(function () { }); }
    pushStep(); paint();
  }
  function closeReview(fromPop) { var r = RT.review; if (!r) return; RT.review = null; $('cmReview').innerHTML = ''; try { URL.revokeObjectURL(r.url); } catch (e) { } if (!fromPop) dropStep(); paint(); if (ST.mode === 'photo' && RT.still) { /* keep the picked photo for another try */ } }
  function reviewOut(post, b) {
    var r = RT.review; if (!r) return;
    var ext = r.kind === 'photo' ? 'jpg' : /mp4/.test(r.blob.type) ? 'mp4' : 'webm';
    var f = new File([r.blob], 'lowispike-' + (r.kind === 'photo' ? 'photo' : 'broll') + '-' + Date.now().toString(36) + '.' + ext, {type: r.blob.type || (r.kind === 'photo' ? 'image/jpeg' : 'video/mp4')});
    share([f], post).then(function (ok) { if (ok) { hint(t('shared')); if (ST.text && W.StudioAcc) W.StudioAcc.win(ST.text, 'spoken'); } });
    void b;
  }
  /* the phone's share sheet (iPhone: Save Video / Save Image, TikTok, Instagram); a computer downloads */
  function share(files, post) {
    var nav = W.navigator, o = {files: files}; if (post && ST.text) o.text = ST.text;
    var can = false; try { can = !!(nav.canShare && nav.canShare({files: files}) && nav.share); } catch (e) { can = false; }
    if (can) return nav.share(o).then(function () { return true; }, function (e) { if (e && e.name === 'AbortError') return false; return dl(); });
    return Promise.resolve(dl());
    function dl() { files.forEach(function (f) { var u = URL.createObjectURL(f), a = D.createElement('a'); a.href = u; a.download = f.name; D.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 60000); }); return true; }
  }

  /* ---------- TALK, after a take: it plays with its sound, the words are read, pauses, ums and repeats are marked and cut ---------- */
  function camOf(tk) { return tk.cam || {w: CLIPV.videoWidth || CAM.w || 1080, h: CLIPV.videoHeight || CAM.h || 1920}; }
  /* The file's own picture size, known once it plays. Some browsers save more pixels than the camera showed (a camera that is
     scaled down for the screen is recorded unscaled): same shape, so one number (tk.k) turns camera pixels into the file's. Where
     the file has another shape than the camera showed, the file counts. Crops and layers stay in camera pixels (tk.cam). */
  function fitCam(tk, w, h) {
    if (!w || !h || (tk.fw === w && tk.fh === h)) return;
    tk.fw = w; tk.fh = h; var c = tk.cam;
    if (!c || !c.w || !c.h || Math.abs(c.w / c.h - w / h) > 0.02) { tk.cam = {w: w, h: h}; tk.k = 1; } else tk.k = w / c.w;
    geom();
  }
  /* the take's picture size is needed before a video is made: wait for the file's first data (never long, never for ever) */
  function sized(tk) {
    var has = function () { if (CLIPV.videoWidth) fitCam(tk, CLIPV.videoWidth, CLIPV.videoHeight); return !!tk.fw; };
    if (has()) return Promise.resolve();
    return new Promise(function (ok) { var n = 0, iv = setInterval(function () { if (has() || RT.take !== tk || ++n > 30) { clearInterval(iv); ok(); } }, 100); });
  }
  function openTake(o) {
    var url = o.url || URL.createObjectURL(o.blob);
    var tk = RT.take = {blob: o.blob, url: url, ms: o.ms, mir: !!o.mir, dur: o.ms / 1000, cam: o.cam && o.cam.w ? o.cam : null, hy: o.hy != null ? o.hy : ST.hy,
      tracks: o.tracks && LY.hasTrack(o.tracks) ? o.tracks : null, lay: null, words: [], an: null, mk: null, man: {cut: [], keep: []}, cuts: [], sp: null, st: 'listen', p: 0,
      fmt: {v: true, h: !!o.dual && dualOK()}, made: null, note: '', job: null, want: false, big: false, picked: !!o.picked, snd: true, blocked: false};
    CLIPV.src = url; CLIPV.loop = false; CLIPV.classList.toggle('mir', tk.mir); CLIPV.muted = false;
    playTake();
    pushStep(); paintAfter(); paint();
    if (tk.tracks) LY.prepare(tk.tracks, {camW: camOf(tk).w, camH: camOf(tk).h, mir: tk.mir, dur: tk.dur}).then(function (ok) { if (RT.take === tk) tk.lay = LY.hasTrack(ok) ? ok : null; });
    listen(tk);
  }
  /* the take plays with its sound. A phone that refuses sound here (no tap led to it) plays it silent, and the sound button asks. */
  function playTake() {
    var tk = RT.take; if (!tk) return; var p; try { p = CLIPV.play(); } catch (e) { p = null; }
    if (p && p.catch) p.catch(function (e) {
      if (RT.take !== tk || !e || e.name !== 'NotAllowedError' || CLIPV.muted) return;
      tk.blocked = true; CLIPV.muted = true; var q = CLIPV.play(); if (q && q.catch) q.catch(function () { }); paintTop();
    });
  }
  function sndTap() {
    var tk = RT.take; if (!tk) return;
    if (tk.blocked || !tk.snd) { tk.blocked = false; tk.snd = true; CLIPV.muted = false; if (CLIPV.paused && !tk.job) playTake(); }
    else { tk.snd = false; CLIPV.muted = true; }
    paintTop();
  }
  function playPause() {
    var tk = RT.take; if (!tk) return;
    if (!CLIPV.paused) return CLIPV.pause();
    if (tk.blocked) { tk.blocked = false; CLIPV.muted = !tk.snd; paintTop(); }
    playTake();
  }
  function closeTake(fromPop) {
    var tk = RT.take; if (!tk) return; RT.take = null;
    clearTimeout(PRE_T); stopJob(tk);
    try { CLIPV.pause(); CLIPV.removeAttribute('src'); CLIPV.load(); } catch (e) { } CLIPV.classList.remove('mir'); CLIPV.muted = true;
    try { URL.revokeObjectURL(tk.url); } catch (e) { }
    if (tk.tracks) { try { LY.done(tk.tracks); } catch (e) { } }
    $('cmAfter').innerHTML = ''; if (!fromPop) dropStep(); paint();
    /* the microphone again for the next take (it was let go so this one could play loud) */
    if (ST.mode === 'talk' && RT.stream && !micTrack()) addMic();
  }
  function audioOf(blob) {
    return blob.arrayBuffer().then(function (ab) { return new Promise(function (ok, no) { var AC = W.AudioContext || W.webkitAudioContext; if (!AC) return no(new Error('noac')); var ac = new AC(), end = function () { try { ac.close(); } catch (e) { } }; var pr = ac.decodeAudioData(ab, function (b) { end(); ok(b); }, function (e) { end(); no(e || new Error('decode')); }); if (pr && pr.catch) pr.catch(function () { }); }); })
      .then(function (b) { return b && b.length ? b : null; }, function () { return null; });
  }
  /* the take's sound as numbers: the maker reads it piece by piece (a long take is too big to load whole); else the browser's own way */
  function soundOf(tk) {
    var MK = W.StudioCamMaker, big = tk.blob.size > 96e6, own = function () { return big ? null : audioOf(tk.blob); };
    if (MK && MK.sound) return MK.sound(tk.blob).then(function (b) { return b && b.length ? b : own(); }, own);
    return Promise.resolve(own());
  }
  function chansOf(buf) { var c = []; for (var i = 0; i < buf.numberOfChannels; i++) c.push(buf.getChannelData(i)); return c; }
  function wordsOf(segs) {
    var out = [];
    segs.sort(function (a, b) { return a.s - b.s; }).forEach(function (g, gi) {
      var ws = String(g.t || '').trim().split(/\s+/).filter(Boolean); if (!ws.length) return;
      var n = ws.reduce(function (a, w) { return a + w.length + 1; }, 0), d = g.e - g.s, at = g.s;
      ws.forEach(function (w) { var e = at + d * (w.length + 1) / n; out.push({s: at, e: e, t: w, f: !!g.f, g: gi}); at = e; });
    });
    return out;
  }
  /* 12 Dec 2026 ("No voice in this take" although the owner spoke): where somebody speaks is measured against the take's own quiet
     (studio/cam-core.js), and what the transcriber gets is made loud enough to read. The four ways it can end are told apart:
     words read, words not read, sound but no voice, a microphone that gave nothing. */
  function listen(tk) {
    var SE = W.StudioSpokenEdit, end = function (st) { if (RT.take !== tk) return; tk.st = st; recut(tk); paintAfter(); };
    soundOf(tk).then(function (buf) {
      if (RT.take !== tk) return;
      if (!buf) return end('cantread');
      var ch = chansOf(buf), sr = buf.sampleRate;
      tk.buf = buf; tk.dur = buf.duration || tk.dur; tk.rms = CC.rms(ch, sr);
      var sp = tk.sp = CC.speech(tk.rms, tk.dur); tk.pcs = sp.raw;
      if (sp.kind === 'silent') return end('silent');
      if (sp.kind === 'none') return end('nosound');
      if (SE) tk.an = SE.analyze([], tk.pcs, tk.dur, tk.rms);   /* the pauses are known before the words are */
      if (W.StudioMember && W.StudioMember.ok && W.StudioMember.ok() === false) { end('nowords'); W.StudioMember.sheet('ai'); return; }
      paintAfter();
      /* parts of at most ~60 s, cut at pauses, two at a time (as spoken.js reads a take) */
      var parts = [], st0 = 0, P = sp.list, g = sp.gain > 1.25 ? sp.gain : 1;
      P.forEach(function (p, k) { if (p.e - st0 > 58 && k) { parts.push([st0, P[k - 1].e]); st0 = p.s; } });
      parts.push([st0, tk.dur]);
      var done = 0, segs = [];
      var one = function (pt) { return S.ai({action: 'transcribe', audio: CC.wav(ch, sr, pt[0], pt[1], g)}).then(function (j) { (j.segs || []).forEach(function (q) { segs.push({s: q.s + pt[0], e: q.e + pt[0], t: q.t, f: q.f}); }); }, function (e) { if (/members_only|sign_in/.test(String(e && e.message)) && W.StudioMember) W.StudioMember.sheet('ai'); })
        .then(function () { done++; if (RT.take === tk) { tk.p = Math.round(done / parts.length * 100); paintAfter(true); } }); };
      var q = parts.slice(), run = function () { var p = q.shift(); return p ? one(p).then(run) : Promise.resolve(); };
      return Promise.all([run(), run()]).then(function () {
        if (RT.take !== tk) return;
        tk.words = wordsOf(segs);
        if (SE) tk.an = SE.analyze(tk.words, tk.pcs, tk.dur, tk.rms);
        end(tk.words.length ? 'ok' : 'nowords');
      });
    }).catch(function () { if (tk.st === 'listen') end('cantread'); });
  }

  /* ---------- the cuts: three switches (pauses, ums, repeats); a word or a pause the creator taps always wins ---------- */
  function recut(tk) { tk.cuts = CC.cuts(tk.an, ST.cut, tk.man); tk.mk = CC.marks(tk.an, tk.words); changed(tk); }
  function ranges(tk) { return CC.ranges(tk.cuts, tk.dur); }
  function kept(tk) { return ranges(tk).reduce(function (a, r) { return a + r.e - r.s; }, 0); }
  function kindTap(k) {
    var tk = RT.take; if (!tk || !(k in ST.cut)) return;
    ST.cut[k] = ST.cut[k] === false; keep(); recut(tk); paintAfter();
  }
  function toggleWord(i) {
    var tk = RT.take, w = tk && tk.words[i]; if (!w) return;
    tk.man = CC.toggle(tk.man, w.s, w.e, CC.isCut(tk.cuts, w.s, w.e)); recut(tk); paintAfter();
  }
  function pauseTap(i) {
    var tk = RT.take, p = tk && tk.mk && tk.mk.pauses[i]; if (!p) return;
    tk.man = CC.toggle(tk.man, p.s, p.e, CC.isCut(tk.cuts, p.s, p.e)); recut(tk); paintAfter();
  }
  /* something the finished videos depend on changed (the cuts, the formats, where the wide picture sits): what was made is not
     current any more */
  function changed(tk) { stopJob(tk); tk.made = null; tk.note = ''; tk.want = false; if (RT.take === tk) schedPre(tk); }
  function stopJob(tk) {
    var j = tk.job; if (!j) return; j.dead = true; tk.job = null;
    try { if (j.ac) j.ac.close(); } catch (e) { }
    if (tk.held) { tk.held = false; if (RT.take === tk) playTake(); }
  }

  function paintAfter(light) {
    var tk = RT.take, el = $('cmAfter'); if (!tk || !el) return;
    if (light && tk.st === 'listen') { var s0 = el.querySelector('.cm-ast'); if (s0) { s0.textContent = t('listen', {p: tk.p}); return; } }
    var n = CC.counts(tk.an), any = n.pauses + n.fillers + n.repeats, cutAny = tk.cuts.length > 0, mk = tk.mk || {kind: {}, pauses: []};
    var head = '<b class="cm-ah">' + (tk.st === 'ok' && cutAny ? '✓ ' + esc(t('auto')) : esc(t('words'))) + '</b>';
    var dur = '<span class="cm-adur">' + clock(tk.dur * 1000) + (cutAny ? ' → ' + clock(kept(tk) * 1000) : '') + '</span>';
    /* "Cut out:" the kinds that were found, each a switch */
    var kinds = '';
    if (tk.st !== 'listen' && any) kinds = '<div class="cm-kinds" role="group" aria-label="' + esc(t('cutQ')) + '"><span class="cm-kq">' + esc(t('cutQ')) + '</span>' +
      [['pauses', 'kPauses'], ['fillers', 'kFillers'], ['repeats', 'kRepeats']].filter(function (k) { return n[k[0]] > 0; }).map(function (k) { var on = ST.cut[k[0]] !== false;
        return '<button type="button" class="cm-chip cm-kind cm-k-' + k[0] + (on ? ' is-on' : '') + '" data-cm="kind" data-v="' + k[0] + '" aria-pressed="' + on + '" aria-label="' + esc(t('kA', {k: t(k[1]), n: n[k[0]]})) + '">' + esc(t(k[1])) + ' <b>' + n[k[0]] + '</b>' + (on ? ' ✓' : '') + '</button>'; }).join('') + '</div>';
    else if (tk.st === 'ok') kinds = '<p class="cm-clean">' + esc(t('clean')) + '</p>';
    var pz = {}; mk.pauses.forEach(function (p, i) { (pz[p.at] = pz[p.at] || []).push(i); });
    var pzB = function (i) { var p = mk.pauses[i], c = CC.isCut(tk.cuts, p.s, p.e), s = p.len.toFixed(1); return '<button type="button" class="cm-pz' + (c ? ' is-cut' : '') + '" data-cm="pause" data-i="' + i + '" aria-pressed="' + c + '" aria-label="' + esc(t('pauseA', {s: s})) + '">' + s + ' s</button>'; };
    var pzAt = function (i) { return (pz[i] || []).map(pzB).join(' '); };
    var body;
    if (tk.st === 'listen') body = '<p class="cm-ast" role="status">' + esc(t('listen', {p: tk.p})) + '</p><p class="cm-words cm-shim" aria-hidden="true"><i></i><i></i><i></i></p>';
    else if (tk.st === 'silent') body = '<p class="cm-ast">' + esc(t('micSilent')) + '</p>';
    else if (tk.st === 'nosound') body = '<p class="cm-ast">' + esc(t('noSound')) + '</p>';
    else if (tk.st === 'cantread') body = '<p class="cm-ast">' + esc(t('noRead')) + '</p>';
    else if (tk.st === 'nowords') body = '<p class="cm-ast">' + esc(t('noWords')) + '</p>' + (mk.pauses.length ? '<p class="cm-words" role="group" aria-label="' + esc(t('kPauses')) + '">' + mk.pauses.map(function (p, i) { return pzB(i); }).join(' ') + '</p>' : '');
    else body = '<p class="cm-words" role="group" aria-label="' + esc(t('words')) + '">' + tk.words.map(function (w, i) { var c = CC.isCut(tk.cuts, w.s, w.e), k = mk.kind[i]; return pzAt(i) + ' <button type="button" class="cm-w' + (c ? ' is-cut' : '') + (k ? ' is-' + k : '') + '" data-cm="word" data-i="' + i + '" aria-pressed="' + c + '">' + esc(w.t) + '</button>'; }).join(' ') + ' ' + pzAt(tk.words.length) + '</p><p class="cm-ahelp">' + esc(t('cutHelp')) + '</p>';
    /* the two videos; with YouTube chosen, its small picture (drag it up or down) */
    var wd = tk.fmt.h && !tk.big;
    var fm = '<div class="cm-fmt' + (wd ? ' has-wide' : '') + '"><div class="cm-fchips">' + [['v', 'tiktok'], ['h', 'youtube']].map(function (x) { var on = !!tk.fmt[x[0]]; return '<button type="button" class="cm-chip' + (on ? ' is-on' : '') + '" data-cm="fmt" data-v="' + x[0] + '" aria-pressed="' + on + '">' + esc(t(x[1])) + (on ? ' ✓' : '') + '</button>'; }).join('') + '</div>' +
      (wd ? '<div class="cm-wide cm-wide-s" id="cmWideS" role="slider" tabindex="0" aria-orientation="vertical" aria-valuemin="0" aria-valuemax="100" aria-label="' + esc(t('wideA')) + '"><canvas id="cmWideT" width="432" height="243"></canvas></div>' : '') + '</div>';
    var big = tk.big ? '<div class="cm-fmt"><button type="button" class="cm-chip" data-cm="pp">' + ic('play') + esc(t('play')) + '</button></div>' : '';
    var j = tk.job, making = !!j && (!j.pre || tk.want), ready = !!(tk.made && tk.made.length);
    var lab = function (post) { return ready && tk.want ? t(post ? 'postNow' : 'ready') : t(post ? 'post' : 'save'); };
    var jobS = j ? t(making ? 'making' : 'getting', {p: Math.round(j.p || 0)}) : ready ? t('isReady') + (tk.note ? ' · ' + tk.note : '') : '';
    var canEdit = tk.words.length || mk.pauses.length;
    el.innerHTML = '<div class="cm-agrab" aria-hidden="true"></div><header class="cm-ahead">' + head + dur + '</header>' + kinds + body +
      (tk.rms ? '<canvas class="cm-wave" id="cmWave" aria-label="' + esc(t('wave')) + '" role="img"></canvas>' : '') + fm + big +
      '<p class="cm-ajob" id="cmJob" role="status"' + (jobS ? '' : ' hidden') + '><span>' + esc(jobS) + '</span>' + (j ? '<i class="cm-bar"><b style="width:' + Math.round(j.p || 0) + '%"></b></i>' : '') + '</p>' +
      '<div class="cm-acts"><button type="button" class="cm-btn" data-cm="manual" aria-pressed="' + !!tk.big + '"' + (canEdit || tk.big ? '' : ' disabled') + '>' + esc(t(tk.big ? 'done' : 'manual')) + '</button><button type="button" class="cm-btn" data-cm="tsave"' + (making ? ' disabled' : '') + '>' + esc(lab(false)) + '</button><button type="button" class="cm-btn is-gold" data-cm="tpost"' + (making ? ' disabled' : '') + '>' + esc(lab(true)) + '</button></div>' +
      '<div class="cm-links"><button type="button" class="cm-link" data-cm="retake">' + esc(t('retake')) + '</button>' + (tk.picked ? '' : '<button type="button" class="cm-link" data-cm="traw" aria-label="' + esc(t('rawA')) + '">' + esc(t('raw')) + '</button>') + '</div>';
    wave(tk); geom();
  }
  /* the numbers of a running job, without building the sheet again (a finger may be on it) */
  function paintJob(tk) {
    var el = $('cmAfter'), j = tk.job; if (!el || !j || RT.take !== tk) return;
    var s = el.querySelector('#cmJob span'), b = el.querySelector('#cmJob b'); if (!s || !b) return paintAfter();
    s.textContent = t(j.pre && !tk.want ? 'getting' : 'making', {p: Math.round(j.p)}); b.style.width = Math.round(j.p) + '%';
  }
  function wave(tk) {
    var cv = $('cmWave'); if (!cv || !tk.rms) return; var r = cv.getBoundingClientRect(), dpr = Math.min(2, W.devicePixelRatio || 1), w = Math.max(10, Math.round(r.width * dpr)), h = Math.max(10, Math.round(r.height * dpr));
    cv.width = w; cv.height = h; var x = cv.getContext('2d'), n = Math.min(160, Math.max(40, Math.round(r.width / 3))), rms = tk.rms, per = rms.length / n, mx = 0;
    for (var i = 0; i < rms.length; i++) if (rms[i] > mx) mx = rms[i];
    for (var k = 0; k < n; k++) { var a = 0, j0 = Math.floor(k * per), j1 = Math.max(j0 + 1, Math.floor((k + 1) * per)); for (var j = j0; j < j1 && j < rms.length; j++) a = Math.max(a, rms[j]); var bh = Math.max(2 * dpr, (mx ? a / mx : 0) * h * 0.9), tm = (k + 0.5) / n * tk.dur;
      x.fillStyle = CC.isCut(tk.cuts, tm, tm) ? 'rgba(255,90,90,.75)' : '#e8bf5e'; x.fillRect(k * w / n + 0.5, (h - bh) / 2, Math.max(1, w / n - 1.5 * dpr), bh); }
  }
  /* the preview plays only what stays */
  function takeLoop() {
    var tk = RT.take; if (!tk) return; var tm = CLIPV.currentTime, rs = ranges(tk);
    for (var i = 0; i < rs.length; i++) { if (tm < rs[i].s - 0.05) { CLIPV.currentTime = rs[i].s; return; } if (tm < rs[i].e) return; }
    CLIPV.currentTime = rs[0].s; if (CLIPV.paused && !tk.job) playTake();
  }

  /* ---------- the finished videos: TikTok 9:16 and YouTube 16:9, both cut from the one take ---------- */
  /* the wide one is 1920 x 1080 when the camera's picture is wide enough for it (1440 or more), else 1280 x 720 */
  function outsOf(tk, cam) {
    var cr = LY.crops(cam.w, cam.h, {hy: tk.hy}), o = [];
    if (tk.fmt.v) o.push({id: 'tiktok', w: 1080, h: 1920, crop: cr.v, bitrate: 12e6});
    if (tk.fmt.h) { var full = cr.h.w >= 1440; o.push({id: 'youtube', w: full ? 1920 : 1280, h: full ? 1080 : 720, crop: cr.h, bitrate: full ? 12e6 : 8e6}); }
    return o;
  }
  function fileOf(id, blob) { var ty = blob.type || 'video/mp4'; return new File([blob], 'lowispike-' + id + '-' + Date.now().toString(36) + '.' + (/mp4/.test(ty) ? 'mp4' : 'webm'), {type: ty}); }
  /* Save / Post. Made already: the phone's share sheet opens at once (a phone opens it only right after a tap). Else the videos are
     made now, and the next tap shares them. */
  function takeOut(post) {
    var tk = RT.take; if (!tk) return;
    if (tk.made && tk.made.length) return share(tk.made.map(function (m) { return m.file; }), post).then(function (ok) { if (ok) { hint(t('shared')); if (ST.text && W.StudioAcc) W.StudioAcc.win(ST.text, 'spoken'); } });
    tk.want = true;
    if (tk.job) return paintAfter();
    clearTimeout(PRE_T); makeTake(tk, false);
  }
  function rawOut() {
    var tk = RT.take; if (!tk) return; var ty = tk.blob.type || 'video/mp4';
    share([new File([tk.blob], 'lowispike-original-' + Date.now().toString(36) + '.' + (/webm/.test(ty) ? 'webm' : /quicktime/.test(ty) ? 'mov' : 'mp4'), {type: ty})], false).then(function (ok) { if (ok) hint(t('shared')); });
  }
  /* with the exact maker and nothing in the take but the camera picture, the videos are made while the creator still reads the
     words, so Save opens the share sheet with one tap */
  var PRE_T = 0;
  function schedPre(tk) {
    clearTimeout(PRE_T);
    if (!exactOK() || tk.tracks || tk.preBad || tk.st === 'listen') return;
    PRE_T = setTimeout(function () { if (RT.take === tk && !tk.made && !tk.job && !tk.big && !D.hidden) makeTake(tk, true); }, 1200);
  }
  /* pre: started by itself (no tap led here, so nothing that needs the take's sound to play can run) */
  function makeTake(tk, pre) {
    if (tk.job) return;
    var MK = W.StudioCamMaker, SP = W.StudioSpoken, rs = ranges(tk), cam = camOf(tk), outs = [], f = 1, text = ST.text, look = ST.look, color = ST.color, lay = tk.lay, exact = exactOK();
    var job = tk.job = {dead: false, pre: !!pre, p: 0, ac: null, vs: []}, files = [], note = '';
    var isDead = function () { return job.dead; };
    var prog = function (p) { if (job.dead) return; job.p = Math.max(0, Math.min(99, p || 0)); paintJob(tk); };
    /* what lies over the camera picture in one finished video: the layers from their tracks, her sticker where she is in the upright
       picture, the hook (upright: where it is on screen; wide: at the top) */
    var cv = null;
    var plan = function () { cam = camOf(tk); f = tk.k || 1; outs = outsOf(tk, cam); cv = LY.crops(cam.w, cam.h, {hy: tk.hy}).v; };
    var over = function (x, o, M, tt) {
      if (lay && M) LY.draw(x, M, tt, lay);
      var k = o.w / o.crop.w, wide = o.w > o.h;
      drawStk(x, o.w, o.h, {x: (cv.x - o.crop.x) * k, y: (cv.y - o.crop.y) * k, w: cv.w * k, h: cv.h * k});
      drawHook(x, o.w, o.h, wide ? {text: text, look: look, color: color, cx: 0.5, cy: 0.16, fs: o.h * 0.062} : {text: text, look: look, color: color, cx: 0.5, cy: TY, fs: SIZE * o.w / 390});
    };
    if (!pre) {
      /* inside the tap: the video elements and the sound context the slower ways need (an iPhone lets sound play only from a tap) */
      var live = (tk.fmt.h ? 1 : 0) + (tk.fmt.v && (lay || !(SP && SP._bake)) ? 1 : 0); if (exact) live = 1;
      for (var i = 0; i < live; i++) job.vs.push(prime(tk.url, false));
      try { var AC = W.AudioContext || W.webkitAudioContext; if (AC && live) { job.ac = new AC(); if (job.ac.resume) { var pr = job.ac.resume(); if (pr && pr.catch) pr.catch(function () { }); } } } catch (e) { job.ac = null; }
      tk.held = !CLIPV.paused; try { CLIPV.pause(); } catch (e) { }   /* one reader of the take at a time */
    }
    var viaMaker = function () {
      /* the maker reads the file: it gets the crops in the file's pixels; what is drawn over the picture stays in camera pixels */
      var inFile = function (c) { return f === 1 ? c : {x: Math.round(c.x * f), y: Math.round(c.y * f), w: Math.round(c.w * f), h: Math.round(c.h * f)}; };
      var inCam = function (c) { return f === 1 ? c : {x: c.x / f, y: c.y / f, w: c.w / f, h: c.h / f}; };
      return MK.make({blob: tk.blob, url: tk.url, ranges: rs, mir: tk.mir, outs: outs.map(function (o) { return {id: o.id, w: o.w, h: o.h, crop: inFile(o.crop), bitrate: o.bitrate}; }),
        draw: function (x, o, M, tt) { var c = inCam((M && M.crop) || o.crop); over(x, {w: o.w, h: o.h, crop: c}, lay ? LY.map(cam.w, cam.h, c, o.w, o.h, tk.mir) : null, tt); }, seek: lay ? function (tt) { return LY.seek(tt, lay); } : null,
        audio: {buf: tk.buf && tk.buf.getChannelData ? tk.buf : null, studio: true}, onP: prog, dead: isDead, primed: job.vs[0] || undefined})
        .then(function (r) { ((r && r.files) || []).forEach(function (f) { files.push({id: f.id, file: fileOf(f.id, f.blob)}); }); if (!files.length) throw new Error('empty'); if (r.audio === 'studio') note = t('studioS'); });
    };
    /* without the maker (or when it fails): the upright video by spoken.js's maker (exact where the phone can), the wide one, and
       any video with a layer in it, played into a canvas that a recorder films */
    var viaOld = function () {
      files.length = 0; note = ''; var n = outs.length, k = 0;
      var one = function (o, base) {
        var onP = function (p) { prog(base + (p || 0) / n); };
        if (o.w < o.h && !lay && SP && SP._bake) return SP._bake({blob: tk.blob, url: tk.url, mir: tk.mir, ms: tk.ms, text: text, dead: isDead, pos: {x: 0.5, y: TY, s: SIZE, draw: function (x, s, w, h) { over(x, {w: w, h: h, crop: o.crop}, null, 0); }}}, rs, onP, pre);
        if (pre) return Promise.reject(new Error('tap'));
        return renderTo({url: tk.url, mir: tk.mir, ranges: rs, w: o.w, h: o.h, crop: o.crop, k: f, sound: true, ac: job.ac, v: job.vs.shift(), bits: o.bitrate, dead: isDead, draw: function (x, w, h, tt) { over(x, o, LY.map(cam.w, cam.h, o.crop, o.w, o.h, tk.mir), tt); }, onP: onP});
      };
      var next = function () { if (k >= n) return null; var o = outs[k], base = k / n * 100; k++; return one(o, base).then(function (blob) { if (job.dead) throw new Error('cancel'); if (blob) files.push({id: o.id, file: fileOf(o.id, blob)}); return next(); }); };
      return Promise.resolve().then(next);
    };
    var fin = function (ok) {
      job.vs.forEach(function (v) { try { v.pause(); v.removeAttribute('src'); v.load(); } catch (e) { } });
      if (tk.job !== job) return;   /* cancelled: something changed meanwhile */
      tk.job = null; try { if (job.ac) job.ac.close(); } catch (e) { }
      if (RT.take !== tk) return;
      if (ok && files.length) { tk.made = files; tk.note = note; }
      else { tk.made = files.length && !pre ? files : null; tk.preBad = true; if (!pre || tk.want) hint(t('failRaw'), 5200); tk.want = false; }
      if (tk.held) { tk.held = false; playTake(); }
      paintAfter();
    };
    paintAfter();
    sized(tk).then(function () {
      if (job.dead) throw new Error('cancel');
      plan();
      return exact ? viaMaker().catch(function (e) { if (job.dead || (e && e.message === 'cancel')) throw e; return viaOld(); }) : viaOld();
    }).then(function () { fin(true); }, function () { fin(false); });
  }

  /* ---------- 3D (phase 1): her as a 2D sticker, drag and pinch. TODO (handoff section 10, not decided): real 3D / AR. ---------- */
  var DRAG = null;
  function stickerOn(on) {
    ST.stk.on = !!on; keep();
    if (on) loadSticker().then(function () { paint(); placeStk(); });
    if (on && !RT.stkHinted) { RT.stkHinted = true; hint(t('stkHint', {name: herName() || '3D'}), 3200); }
    paint(); placeStk();
  }
  /* her picture: the 3D portrait the app already drew on this phone (companion-portrait.js keeps it), else his painted form in her
     sign's colour (cell-medusa.js, loaded only now) */
  var STK_P = null;
  function loadSticker() {
    if (STK_P) return STK_P;
    var me = {}; try { me = (W.LowiCompanionCam && W.LowiCompanionCam.me && W.LowiCompanionCam.me()) || {}; } catch (e) { }
    var form = Math.max(0, Math.min(5, +me.form || 0)), sign = String(me.sign || '').toLowerCase(), key = form + ':' + (sign || 'pisces');
    var snap = ''; try { var st = JSON.parse(W.localStorage.getItem('lowi.portrait.v1') || 'null'); snap = st && st.k && (st.k[key] || ''); } catch (e) { }
    var use = function (src, hue) { return new Promise(function (ok) { var im = new Image(); im.onload = function () { RT.stkImg = im; RT.stkHue = hue || 0; var i2 = STK.querySelector('img'); i2.src = src; i2.style.filter = hue ? 'hue-rotate(' + hue + 'deg)' : ''; ok(); }; im.onerror = function () { ok(); }; im.src = src; }); };
    STK_P = snap ? use(snap, 0) : new Promise(function (ok) {
      if (W.LowiCellMedusa && W.LowiCellMedusa.art) return ok();
      var sc = D.createElement('script'); sc.src = '../cell-medusa.js'; sc.onload = ok; sc.onerror = ok; D.head.appendChild(sc);
    }).then(function () { var M = W.LowiCellMedusa, a = M && M.art ? M.art(form) : null; if (a) return use(a[2], M.hueFor ? M.hueFor(sign) : 0); });
    return STK_P;
  }
  function placeStk() { if (!STK || STK.hidden) return; var w = STAGE.clientWidth; STK.style.left = (ST.stk.x * 100) + '%'; STK.style.top = (ST.stk.y * 100) + '%'; STK.style.width = Math.round(w * 0.3 * ST.stk.s) + 'px'; }
  function wireSticker() {
    var pts = {}, base = null;
    var rect = function () { return STAGE.getBoundingClientRect(); };
    STK.addEventListener('pointerdown', function (e) { if (RT.take || RT.review) return; pts[e.pointerId] = {x: e.clientX, y: e.clientY}; try { STK.setPointerCapture(e.pointerId); } catch (x) { } start(); e.preventDefault(); e.stopPropagation(); });
    STK.addEventListener('pointermove', function (e) { if (!pts[e.pointerId] || !base) return; pts[e.pointerId] = {x: e.clientX, y: e.clientY}; move(); });
    var up = function (e) { if (!pts[e.pointerId]) return; delete pts[e.pointerId]; if (Object.keys(pts).length) start(); else { base = null; DRAG = null; keep(); } };
    STK.addEventListener('pointerup', up); STK.addEventListener('pointercancel', up);
    function list() { return Object.keys(pts).map(function (k) { return pts[k]; }); }
    function mid(l) { var x = 0, y = 0; l.forEach(function (p) { x += p.x; y += p.y; }); return {x: x / l.length, y: y / l.length}; }
    function dist(l) { return l.length > 1 ? Math.hypot(l[0].x - l[1].x, l[0].y - l[1].y) : 0; }
    function start() { var l = list(); base = {m: mid(l), d: dist(l), x: ST.stk.x, y: ST.stk.y, s: ST.stk.s}; DRAG = true; }
    function move() { var l = list(), r = rect(), m = mid(l); ST.stk.x = Math.max(0.05, Math.min(0.95, base.x + (m.x - base.m.x) / r.width)); ST.stk.y = Math.max(0.08, Math.min(0.92, base.y + (m.y - base.m.y) / r.height));
      if (l.length > 1 && base.d) ST.stk.s = Math.max(0.4, Math.min(2.6, base.s * dist(l) / base.d)); placeStk(); }
    /* a trackpad or mouse wheel resizes too */
    STK.addEventListener('wheel', function (e) { e.preventDefault(); ST.stk.s = Math.max(0.4, Math.min(2.6, ST.stk.s * (e.deltaY < 0 ? 1.06 : 0.94))); placeStk(); keep(); }, {passive: false});
    W.addEventListener('resize', placeStk);
  }

  /* ---------- the owner page (?owner): only the owner stays; anyone else goes to the camera ---------- */
  function ownerGuard() {
    var hint0 = false; try { hint0 = !!(W.localStorage.getItem('lowi.studio.own') && W.localStorage.getItem('lowi.auth')); } catch (e) { }
    var tries = 0;
    var away = function () { try { W.location.replace('./'); } catch (e) { } };
    if (!hint0) { try { if (!W.localStorage.getItem('lowi.auth')) return away(); } catch (e) { return away(); } }
    (function check() { if (S.owner && S.owner()) return; if (++tries > 24) return away(); setTimeout(check, 500); })();
  }

  API.mount = mount;
  API.state = function () {
    var tk = RT.take, at = micTrack();
    return {mode: ST.mode, text: ST.text, look: ST.look, color: ST.color, dual: dualOn(), stk: Object.assign({}, ST.stk), cam: !!RT.stream, camW: CAM.w, camH: CAM.h, wideFrame: !!RT.sq, q: CAM.w ? CC.tierOf(CAM.w, CAM.h) : '', mic: !!at, level: RT.lv, hy: ST.hy, cut: Object.assign({}, ST.cut),
      rec: RT.rec ? {bits: RT.rec.bits, mic: RT.rec.mic, dual: RT.rec.dual} : null,
      take: tk ? {st: tk.st, words: tk.words.length, cuts: tk.cuts.length, kept: kept(tk), dur: tk.dur, fmt: Object.assign({}, tk.fmt), hy: tk.hy, cam: tk.cam, file: tk.fw ? {w: tk.fw, h: tk.fh, k: tk.k} : null, sound: tk.sp ? tk.sp.kind : '', snd: tk.snd && !tk.blocked, muted: CLIPV.muted, made: tk.made ? tk.made.map(function (m) { return {id: m.id, size: m.file.size, type: m.file.type}; }) : null, job: tk.job ? {pre: tk.job.pre, p: tk.job.p} : null, note: tk.note} : null,
      review: RT.review ? RT.review.kind : '', edit: RT.edit};
  };
  API.setText = function (s) { ST.text = String(s || ''); keep(); paint(); };
  API._draw = {hook: drawHook, over916: drawOver916, ranges: ranges};
  API._made = function () { return RT.take && RT.take.made ? RT.take.made.map(function (m) { return m.file; }) : []; };
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', mount); else setTimeout(mount, 0);
})(window, document);
