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
  /* 16 Dec 2026 (swipe-share): a video shared into the app (share_target: ?url= / ?text= / ?title=) opens the Swipe file, not the camera */
  if (!OLD_ROUTE && /[?&](url|text|title)=/.test(W.location.search || '')) OLD_ROUTE = true;
  var ON = flagOn() && !OLD_ROUTE && !!LY && !!CC;
  var API = W.StudioCam = {on: function () { return ON; }, flag: FLAG};
  if (OLD_ROUTE && /[?&]owner/.test(W.location.search) && flagOn()) ownerGuard();
  if (!ON) return;

  var L = S.L, I = {en: 0, de: 1, es: 2}[L] || 0, esc = S.esc;
  var T = {
    close: ['Close', 'Schließen', 'Cerrar'], done: ['Done', 'Fertig', 'Listo'],
    photo: ['PHOTO', 'FOTO', 'FOTO'], broll: ['B-ROLL', 'B-ROLL', 'B-ROLL'], talk: ['TALK', 'SPRECHEN', 'HABLAR'], modes: ['What you make', 'Was du machst', 'Qué haces'],
    newT: ['New text', 'Neuer Text', 'Texto nuevo'], pack: ['Many texts', 'Viele Texte', 'Muchos textos'], packA: ['Fetch many texts at once', 'Viele Texte auf einmal holen', 'Traer muchos textos de una vez'], packW: ['On their way', 'Unterwegs', 'En camino'],
    left: ['{n} waiting', '{n} warten', '{n} esperan'], left1: ['1 waiting', '1 wartet', '1 espera'], got: ['{n} new texts are here. Tap ✦', '{n} neue Texte sind da. Tippe ✦', 'Hay {n} textos nuevos. Toca ✦'], got1: ['1 new text is here. Tap ✦', '1 neuer Text ist da. Tippe ✦', 'Hay 1 texto nuevo. Toca ✦'], edit: ['Edit', 'Bearbeiten', 'Editar'], d3: ['3D', '3D', '3D'], dual: ['Dual', 'Dual', 'Dual'], flip: ['Flip', 'Drehen', 'Girar'],
    newTA: ['Write a new hook', 'Neuen Hook schreiben', 'Escribir un gancho nuevo'], editA: ['Change the text', 'Text ändern', 'Cambiar el texto'],
    d3A: ['Put {name} in your video', '{name} ins Video setzen', 'Poner a {name} en tu vídeo'], dualA: ['Record TikTok 9:16 and YouTube 16:9 at once', 'TikTok 9:16 und YouTube 16:9 zugleich aufnehmen', 'Grabar TikTok 9:16 y YouTube 16:9 a la vez'],
    out: ['Zoom out', 'Zoom raus', 'Alejar'], outA: ['Zoom out: show everything the camera sees', 'Zoom raus: alles zeigen, was die Kamera sieht', 'Alejar: ver todo lo que ve la cámara'], outN: ['Fill', 'Füllen', 'Llenar'], outNA: ['Fill the frame, as TikTok does', 'Bild füllen, wie TikTok', 'Llenar la imagen, como TikTok'],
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
    gallery: ['Pick from your phone', 'Vom Handy wählen', 'Elegir del móvil'], trayP: ['Your pictures', 'Deine Bilder', 'Tus fotos'], trayB: ['Your B-rolls', 'Deine B-Rolls', 'Tus B-rolls'],
    trayN: ['Number {n}', 'Nummer {n}', 'Número {n}'], trayX: ['Take this one out', 'Dieses rausnehmen', 'Quitar este'], trayAdd: ['Add more', 'Mehr hinzufügen', 'Añadir más'],
    shoot: ['Take the photo', 'Foto machen', 'Hacer la foto'], recA: ['Record', 'Aufnehmen', 'Grabar'], stopA: ['Stop', 'Stopp', 'Parar'], makeA: ['Make the video', 'Video machen', 'Hacer el vídeo'],
    rec: ['REC', 'REC', 'REC'], dualPill: ['Dual: TikTok + YouTube', 'Dual: TikTok + YouTube', 'Dual: TikTok + YouTube'], ytFrame: ['YouTube', 'YouTube', 'YouTube'],
    stkPill: ['3D {name} is in your video', '3D {name} ist in deinem Video', '3D {name} está en tu vídeo'], stkHint: ['Drag · pinch · tap 3D to take {name} out', 'Ziehen · zwei Finger · 3D nimmt {name} raus', 'Arrastra · pellizca · 3D quita a {name}'],
    noDual: ['This phone makes the 9:16 video only.', 'Dieses Handy macht nur das 9:16-Video.', 'Este móvil solo hace el vídeo 9:16.'],
    noRec: ['This browser cannot record video here.', 'Dieser Browser kann hier kein Video aufnehmen.', 'Este navegador no puede grabar vídeo aquí.'],
    noMic: ['No microphone: this take has no sound.', 'Kein Mikrofon: diese Aufnahme hat keinen Ton.', 'Sin micrófono: esta toma no tiene sonido.'],
    secs: ['{s} s', '{s} s', '{s} s'], secsA: ['Seconds of the clip. Tap to change', 'Sekunden des Clips. Tippen zum Ändern', 'Segundos del clip. Toca para cambiar'], frameA: ['Drag the gold frame to choose the part', 'Zieh den goldenen Rahmen auf den Teil, den du willst', 'Arrastra el marco dorado a la parte que quieres'],
    auto: ['Your video', 'Dein Video', 'Tu vídeo'], zoomA: ['Widest lens. Tap for the normal lens', 'Weitester Winkel. Tippen für das normale Objektiv', 'Lo más ancho. Toca para la lente normal'], zoomN: ['Normal lens. Tap for the widest', 'Normales Objektiv. Tippen für den weitesten Winkel', 'Lente normal. Toca para lo más ancho'],
    wideYT: ['YouTube 16:9: as if you turned the phone', 'YouTube 16:9: als hättest du das Handy gedreht', 'YouTube 16:9: como si giraras el móvil'], listen: ['Reading your words… {p}\u00a0%', 'Lese deine Worte… {p}\u00a0%', 'Leyendo tus palabras… {p}\u00a0%'],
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
    pipA: ['Your YouTube video, wide and without text. Drag it anywhere, pinch or tap twice to change its size', 'Dein YouTube-Video, breit und ohne Text. Zieh es, wohin du willst; zwei Finger oder zweimal tippen ändert die Größe', 'Tu vídeo de YouTube, ancho y sin texto. Arrástralo donde quieras; pellizca o toca dos veces para cambiar su tamaño'],
    wideHint: ['The small window is your YouTube video: wide, without text. Drag it wherever you like.', 'Das kleine Fenster ist dein YouTube-Video: breit, ohne Text. Zieh es, wohin du willst.', 'La ventana pequeña es tu vídeo de YouTube: ancho, sin texto. Arrástrala donde quieras.'],
    ytDrag: ['Drag the picture up or down: that part goes on YouTube', 'Zieh das Bild hoch oder runter: dieser Teil kommt auf YouTube', 'Arrastra la imagen arriba o abajo: esa parte va a YouTube'],
    pageA: ['Which video', 'Welches Video', 'Qué vídeo'], pagesHint: ['Swipe for your YouTube video', 'Wisch für dein YouTube-Video', 'Desliza para tu vídeo de YouTube'],
    hideT: ['Hide text', 'Text weg', 'Sin texto'], hideTA: ['Hide text: your videos are saved without it', 'Text weg: Deine Videos werden ohne ihn gesichert', 'Sin texto: tus vídeos se guardan sin él'], hidden: ['Text is off. “Show text” on the right brings it back.', 'Text ist aus. „Text zeigen“ rechts holt ihn zurück.', 'Sin texto. «Ver texto» a la derecha lo trae de vuelta.'], showT: ['Show text', 'Text zeigen', 'Ver texto'], showTA: ['Show text again', 'Text zeigen, wie vorher', 'Ver texto otra vez'],
    both: ['Save both', 'Beide sichern', 'Guardar los 2'], bothOk: ['Both videos are shared', 'Beide Videos sind raus', 'Los dos vídeos están listos'],
    ttOn: ['Text on', 'Text an', 'Texto sí'], ttOff: ['Text off', 'Text aus', 'Texto no'], ttA: ['The hook on the TikTok video. Tap to switch it on or off', 'Der Hook im TikTok-Video. Tippen zum An- oder Ausschalten', 'El gancho en el vídeo de TikTok. Toca para ponerlo o quitarlo'],
    ytCopied: ['Your hook is copied: paste it as the YouTube title', 'Dein Hook ist kopiert: füg ihn als YouTube-Titel ein', 'Tu gancho está copiado: pégalo como título de YouTube'],
    post: ['Post', 'Posten', 'Publicar'], making: ['Making your video… {p}\u00a0%', 'Dein Video entsteht… {p}\u00a0%', 'Creando tu vídeo… {p}\u00a0%'], ready: ['Save to phone', 'Aufs Handy', 'Al móvil'], postNow: ['Post now', 'Jetzt posten', 'Publicar ya'],
    madeFail: ['The video could not be made. Try again.', 'Das Video ließ sich nicht machen. Versuch es nochmal.', 'No se pudo hacer el vídeo. Inténtalo otra vez.'],
    retake: ['Retake', 'Nochmal', 'Repetir'], again: ['Tap again to throw it away', 'Nochmal tippen zum Verwerfen', 'Toca otra vez para descartarla'],
    play: ['Play or pause with sound', 'Mit Ton abspielen oder anhalten', 'Reproducir o pausar con sonido'],
    shared: ['Done ✓', 'Fertig ✓', 'Listo ✓'], words: ['Your words', 'Deine Worte', 'Tus palabras'], wave: ['Sound of the take', 'Ton der Aufnahme', 'Sonido de la toma'],
    fitA: ['The page got enlarged. Tap for the normal size', 'Die Seite wurde vergrößert. Tippen für die normale Größe', 'La página se amplió. Toca para el tamaño normal'],
    shorterAsk: ['Say this in fewer words, same meaning and voice: ', 'Sag das mit weniger Worten, gleiche Aussage und Stimme: ', 'Dilo con menos palabras, mismo sentido y voz: ']
  };
  function t(k, o) { var a = T[k], s = a ? a[I] : k; if (o) s = s.replace(/\{(\w+)\}/g, function (m, n) { return o[n] != null ? o[n] : m; }); return s; }
  var SVG = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
  var IC = {
    x: '<path d="M6 6l12 12M18 6L6 18"/>', stack: '<path d="M12 4l8.5 4.3L12 12.600 3.500 8.300z"/><path d="M4 12.200l8 4 8-4M4 16l8 4 8-4"/>', spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/>',
    aa: '<path d="M3 18l4.5-12L12 18M4.6 14h5.8"/><path d="M14.5 11.5a3 3 0 0 1 5.5 1.5V18M20 15.2c-3.4-.6-5.6.2-5.6 1.6 0 1.6 2.6 1.9 5.6-.2"/>',
    cube: '<path d="M12 2.8l8 4.5v9.4l-8 4.5-8-4.5V7.3z"/><path d="M4 7.3l8 4.5 8-4.5M12 11.8v9.4"/>',
    dual: '<rect x="3" y="4.5" width="7" height="15" rx="1.8"/><rect x="12.5" y="8" width="8.5" height="8" rx="1.5"/>',
    noTx: '<path d="M5 7V5h11M10.5 5v14M8 19h5M4 4l16 16"/>', tx: '<path d="M5 7V5h14v2M12 5v14M9 19h6"/>',
    out: '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>', outN: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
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
  var ST = {mode: 'talk', text: '', look: 'classic', color: '#ffffff', dual: false, face: 'user', stk: {on: false, x: 0.74, y: 0.6, s: 1}, hy: 0.4, cut: {pauses: true, fillers: true, repeats: true}, q: {user: 'auto', environment: 'auto'}, wideSeen: 0,
    /* 14 Dec 2026: ttx = the hook on the TikTok video (Text on / off); pip = where the creator put the YouTube window and how big
       ({x, y} 0..1 of the free space, s = its width as a part of the screen's), null = its first place */
    ttx: true, pip: null, pgSeen: 0,
    /* 31 Dec 2026 (Emmanuel: "where is my zooming out? ... There should be a button so I can always zoom out"): the camera's whole picture
       in the frame instead of the cut that fills it; stays as it was left */
    out: false};
  try { var o0 = JSON.parse(W.localStorage.getItem(SKEY) || 'null'); if (o0 && typeof o0 === 'object') { var d0 = ST; ST = Object.assign({}, d0, o0); ST.stk = Object.assign({}, d0.stk, o0.stk || {}); ST.cut = Object.assign({}, d0.cut, o0.cut || {}); ST.q = Object.assign({}, d0.q, o0.q || {}); } } catch (e) { }
  if (MODES.indexOf(ST.mode) < 0) ST.mode = 'talk'; if (LOOKS.indexOf(ST.look) < 0) ST.look = 'classic';
  if (!(ST.hy >= 0 && ST.hy <= 1)) ST.hy = 0.4;
  if (ST.pip && !(ST.pip.x >= 0 && ST.pip.x <= 1 && ST.pip.y >= 0 && ST.pip.y <= 1 && ST.pip.s > 0)) ST.pip = null;
  /* 13 Dec 2026 (Emmanuel: "The 3D companion isn't alive ... let's even take that out ... I want people to actually use it now"): no 3D
     button and no sticker; the code below stays for later */
  ST.stk.on = false; if (ST.wide !== false) ST.wide = true;
  /* 13 Dec 2026 ("Let's just dual record"): every take makes both videos, TikTok and YouTube, unless the creator switches Dual off */
  if (!ST.dual13) { ST.dual = true; ST.dual13 = 1; }
  function keep() { try { W.localStorage.setItem(SKEY, JSON.stringify(ST)); } catch (e) { } }
  function A() { return W.StudioAcc ? W.StudioAcc.cur() : null; }
  function accLang() { var a = A(); return a && ['en', 'de', 'es'].indexOf(a.lang) >= 0 ? a.lang : L; }
  function herName() { try { var m = W.LowiCompanionCam && W.LowiCompanionCam.me && W.LowiCompanionCam.me(); if (m && m.name) return m.name; } catch (e) { } try { return (W.LowiDefaultName && W.LowiDefaultName()) || ''; } catch (e) { return ''; } }
  /* the first hook: the one kept here, else the account's first spoken text (a member who already wrote texts in the old screen) */
  if (!ST.text) { var a0 = A(), sp0 = a0 && Array.isArray(a0.spoken) && a0.spoken[0]; if (sp0 && sp0.text) ST.text = String(sp0.text); }

  /* ---------- the screen ---------- */
  var EL = null, STAGE = null, CAMV = null, CLIPV = null, STILL = null, TXT = null, FILE = null, WIDE = null, WIDEC = null, OV = null, OVX = null;
  var RT = {stream: null, starting: false, camErr: '', micErr: '', rec: null, clip: null, still: '', take: null, edit: false, busy: false, review: null, stkImg: null, made: null, mtr: null, lv: 0, raf: 0, pipT: 0, maxOK: false, sq: false, sqTry: false, sqBad: {}, camReady: false};
  var CAM = {w: 0, h: 0};   /* the camera picture as it comes, upright */
  function html() {
    var name = herName() || '';
    return '<canvas class="cm-back" id="cmBack" width="27" height="58" hidden aria-hidden="true"></canvas><div class="cm-stage" id="cmStage">' +
      '<video class="cm-v' + (ST.face === 'user' ? ' mir' : '') + '" id="cmV" playsinline muted autoplay aria-hidden="true"></video>' +
      '<video class="cm-clip" id="cmClip" playsinline muted loop hidden aria-hidden="true"></video>' +
      '<img class="cm-still" id="cmStill" alt="" hidden>' +
      '<div class="cm-off" id="cmOff" hidden><button type="button" class="cm-on" data-cm="camon">' + ic('cam') + '<b>' + esc(t('camOff')) + '</b></button><small>' + esc(t('camOffS')) + '</small><p class="cm-err" id="cmErr" hidden></p></div>' +
      '<canvas class="cm-ov" id="cmOv" hidden aria-hidden="true"></canvas>' +

      '<div class="cm-text" id="cmText"><div class="cm-tx" id="cmTx" role="textbox" tabindex="0" aria-label="' + esc(t('textA')) + '"></div><button type="button" class="cm-txx" data-cm="hide" id="cmTxX" hidden aria-label="' + esc(t('hideTA')) + '">' + ic('x') + '</button></div>' +
      '</div>' +
      '<div class="cm-top"><button type="button" class="cm-ib" data-cm="close" aria-label="' + esc(t('close')) + '">' + ic('x') + '</button><span class="cm-pill" id="cmPill" hidden></span>' +
      '<span class="cm-tr"><button type="button" class="cm-q" data-cm="q" id="cmQ" hidden></button>' +
      '<button type="button" class="cm-mic" data-cm="mic" id="cmMic" hidden><span class="cm-mi"></span><span class="cm-lv" aria-hidden="true"><i></i><i></i><i></i></span></button>' +
      '<button type="button" class="cm-snd" data-cm="snd" id="cmSnd" hidden></button>' +
      '<button type="button" class="cm-done" data-cm="done" hidden>' + esc(t('done')) + '</button></span></div>' +
      '<div class="cm-tools" id="cmTools" hidden><div class="cm-looks" role="radiogroup" aria-label="' + esc(t('styleA')) + '">' + LOOKS.map(function (k) { return '<button type="button" class="cm-look cm-l-' + k + '" data-cm="look" data-v="' + k + '" role="radio">' + esc(t(k === 'type' ? 'type' : k)) + '</button>'; }).join('') + '</div>' +
      '<div class="cm-cols" role="radiogroup" aria-label="' + esc(t('colA')) + '">' + COLS.map(function (c) { return '<button type="button" class="cm-col" data-cm="col" data-v="' + c + '" role="radio" aria-label="' + c + '" style="--c:' + c + '"></button>'; }).join('') + '</div></div>' +
      '<div class="cm-rail" id="cmRail">' +
      rb('new', 'spark', 'newT', 'newTA') + rb('pack', 'stack', 'pack', 'packA') + rb('edit', 'aa', 'edit', 'editA') + rb('hide', 'noTx', 'hideT', 'hideTA') + rb('dual', 'dual', 'dual', 'dualA') + rb('out', 'out', 'out', 'outA') + rb('flip', 'flip', 'flip', 'flipA') + '</div>' +
      '<button type="button" class="cm-zoom" data-cm="zoom" id="cmZoom" hidden></button>' +
      '<div class="cm-tray" id="cmTray" hidden role="group"></div>' +
      '<div class="cm-pick" id="cmPick" hidden><div class="cm-strip" id="cmStrip" aria-label="' + esc(t('frameA')) + '"><div class="cm-frames" id="cmFrames"></div><div class="cm-frame" id="cmFrame" role="slider" tabindex="0" aria-label="' + esc(t('frameA')) + '"></div></div><button type="button" class="cm-secs" data-cm="secs" aria-label="' + esc(t('secsA')) + '"></button></div>' +
      '<div class="cm-wide cm-wide-pip" id="cmWide" hidden role="img" aria-label="' + esc(t('pipA')) + '"><canvas id="cmWideC" width="432" height="243"></canvas><span>' + esc(t('ytFrame')) + '</span></div>' +
      '<div class="cm-bottom" id="cmBottom"><div class="cm-modes" role="tablist" aria-label="' + esc(t('modes')) + '">' + MODES.map(function (m) { return '<button type="button" role="tab" class="cm-mode" data-cm="mode" data-v="' + m + '">' + esc(t(m)) + '</button>'; }).join('') + '</div>' +
      '<div class="cm-row"><button type="button" class="cm-side" data-cm="gallery" aria-label="' + esc(t('gallery')) + '">' + ic('pics') + '</button><button type="button" class="cm-shutter" data-cm="shutter" id="cmShut"><i></i><span class="cm-prog" id="cmProg" hidden></span></button><button type="button" class="cm-side cm-heart" data-cm="like" aria-label="' + esc(t('like')) + '">' + ic('heart') + '</button></div></div>' +
      '<div class="cm-kb" id="cmKb" hidden><button type="button" class="cm-chip is-gold" data-cm="new">' + ic('spark') + esc(t('newT')) + '</button><button type="button" class="cm-chip" data-cm="shorter">' + esc(t('shorter')) + '</button><button type="button" class="cm-chip" data-cm="lang" id="cmLang"></button><button type="button" class="cm-chip" data-cm="style" id="cmStyle" hidden></button><button type="button" class="cm-chip cm-ichip" data-cm="like" aria-label="' + esc(t('like')) + '">' + ic('heart') + '</button><button type="button" class="cm-chip cm-ichip" data-cm="savetext" aria-label="' + esc(t('save')) + '">' + ic('save') + '</button></div>' +
      '<section class="cm-after" id="cmAfter" hidden aria-label="' + esc(t('auto')) + '"></section>' +
      '<div class="cm-review" id="cmReview" hidden></div>' +
      '<p class="cm-toast" id="cmHint" role="status" aria-live="polite" hidden></p>' +
      '<button type="button" class="cm-fit" data-cm="fit" id="cmFit" hidden aria-label="' + esc(t('fitA')) + '">1×</button>' +
      '<input type="file" id="cmFile" hidden>';
  }
  /* 14 Dec 2026 (axe check, label-content-name-mismatch): the spoken name starts with the word on the button ("Flip: Switch camera"),
     so Voice Control's "Tap Flip" works and VoiceOver says the same word the eye sees */
  function rb(k, icon, lbl, aria, o) { var v = t(lbl, o), a = t(aria, o), al = a.toLowerCase().indexOf(v.toLowerCase()) === 0 ? a : v + ': ' + a; return '<button type="button" class="cm-rb cm-rb-' + k + '" data-cm="' + k + '" aria-label="' + esc(al) + '"><span class="cm-rbi">' + ic(icon) + '</span><small>' + esc(v) + '</small></button>'; }
  function $(id) { return D.getElementById(id); }
  /* the whole picture or the one that fills: a finished take keeps what it was filmed with */
  function isOut() { var tk = RT.take; return tk ? !!tk.out && !tk.picked : !!ST.out; }
  function outBtn(cam) {
    var b = EL.querySelector('.cm-rb-out'), on = !!ST.out; if (!b) return; EL.classList.toggle('is-out', isOut()); b.hidden = !cam; if (b.getAttribute('aria-pressed') === String(on)) return;
    b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', t(on ? 'outNA' : 'outA')); b.querySelector('.cm-rbi').innerHTML = ic(on ? 'outN' : 'out'); b.querySelector('small').textContent = t(on ? 'outN' : 'out');
  }

  /* 31 Dec 2026 (Emmanuel: "Add a button so I can remove the text on screen"): one tap takes the hook off the screen and off everything that
     is saved, in every mode; it stays that way. New text, a picked text or the button itself bring it back. */
  function hideBtn() {
    var b = EL.querySelector('.cm-rb-hide'), off = ST.ttx === false; EL.classList.toggle('is-textoff', off); if (!b || b.getAttribute('aria-pressed') === String(off)) return;
    b.setAttribute('aria-pressed', off); b.setAttribute('aria-label', t(off ? 'showTA' : 'hideTA')); b.querySelector('.cm-rbi').innerHTML = ic(off ? 'tx' : 'noTx'); b.querySelector('small').textContent = t(off ? 'showT' : 'hideT');
  }
  function showText() { if (ST.ttx === false) { ST.ttx = true; keep(); if (EL) paint(); } }

  function mount() {
    if (EL) return;
    D.documentElement.classList.add('st-camone');
    EL = D.createElement('main'); EL.id = 'cam'; EL.className = 'cm'; EL.setAttribute('data-ld-door', 'studio'); EL.innerHTML = html();
    D.body.appendChild(EL);
    STAGE = $('cmStage'); CAMV = $('cmV'); CLIPV = $('cmClip'); STILL = $('cmStill'); TXT = $('cmTx'); FILE = $('cmFile'); WIDE = $('cmWide'); WIDEC = $('cmWideC'); OV = $('cmOv');
    try { if ((W.navigator.standalone || (W.matchMedia && W.matchMedia('(display-mode: standalone)').matches)) && !D.referrer) EL.classList.add('is-solo'); } catch (e) { }
    EL.addEventListener('click', onTap);
    TXT.addEventListener('click', function () { if (!RT.edit && !RT.take && !RT.review) editOn(); });
    STAGE.addEventListener('click', function () { if (RT.take && !RT.edit && Date.now() - (RT.swiped || 0) > 450) playPause(); });
    TXT.addEventListener('keydown', function (e) { if (!RT.edit && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); editOn(); } else if (RT.edit && e.key === 'Escape') { e.preventDefault(); editOff(); } });
    TXT.addEventListener('input', function () { if (RT.edit) { ST.text = plain(TXT); keep(); } });
    FILE.addEventListener('change', onFile);
    CLIPV.addEventListener('timeupdate', clipTime); CLIPV.addEventListener('ended', function () { if (RT.take) takeLoop(); });
    wireSwipe(); wirePick(); wireFlip(); wireWide();
    CAMV.addEventListener('resize', camSize); CAMV.addEventListener('loadedmetadata', camSize);
    CLIPV.addEventListener('loadedmetadata', function () { var tk = RT.take; if (tk) fitCam(tk, CLIPV.videoWidth, CLIPV.videoHeight); });
    W.addEventListener('resize', geom); W.addEventListener('resize', placeText); W.addEventListener('resize', framed);
    framed(); noPageZoom();
    ENV.stage = STAGE; ENV.video = CAMV;
    try { LY.mount(ENV); } catch (e) { }
    D.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !RT.edit) { if (backOne()) e.preventDefault(); } });
    W.addEventListener('popstate', function () { if (HIST > 0) { HIST--; backOne(true); } });
    if (W.StudioStyle) W.StudioStyle.on(paint);   /* 16 Dec 2026 (creator-style): the chip shows once the server answered, and names the chosen creator */
    D.addEventListener('visibilitychange', function () { if (D.hidden) { if (RT.rec) stopRec(); if (RT.stream) { stopCam(); RT.wasOn = true; } } else { if (RT.wasOn) { RT.wasOn = false; startCam(); } if (RT.take && !RT.take.job && CLIPV.paused) playTake(); } });
    if (W.visualViewport) { var vv = W.visualViewport, kb = function () { var k = $('cmKb'); if (!k) return; var off = Math.max(0, W.innerHeight - (vv.height + vv.offsetTop)); k.style.bottom = 'calc(' + Math.round(off) + 'px + ' + (off > 40 ? '8px' : 'env(safe-area-inset-bottom,0px) + 14px') + ')'; }; vv.addEventListener('resize', kb); vv.addEventListener('scroll', kb); }
    if (W.StudioLive) W.StudioLive.hook({text: onText, alts: onAlts, done: onDone, gate: function () { if (RT.bg && !RT.writing) return; if (W.StudioMember) W.StudioMember.sheet('ai'); }, sig: function () { return ''; }});
    paint();
    /* the picture picked for PHOTO stays until another one is picked (13 Dec 2026: "every time I open the camera, the thumbnail is gone") */
    trayLoad();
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
    placeText();
  }
  /* 16 Dec 2026: the hook inside the part of a video TikTok leaves free (cam-core SAFE): its middle at 22 % of the frame, and a
     long hook starts at the 8 % line instead of climbing to the top edge. The same place as in the photo and the videos (drawHook). */
  function placeText() {
    var bx = TXT && TXT.parentNode; if (!bx || !STAGE) return;
    offX(bx); if (RT.edit) { bx.style.top = ''; return; }
    var sh = STAGE.clientHeight, th = TXT.getBoundingClientRect().height; if (!(sh > 0)) return;
    bx.style.top = (CC.hookMid(sh, th) / sh * 100).toFixed(2) + '%';
  }
  /* 1 Jan 2027, night (Emmanuel, with the camera open: "where's the button to turn off the AI text ... put it there"): an X at the corner of the
     text itself does what Hide text in the rail does. Not while filming, typing, or when there is no text. */
  function offX(bx) {
    var x = $('cmTxX'); if (!x) return; x.hidden = !(ST.text && ST.ttx !== false && !RT.writing && !RT.edit && !RT.rec && !RT.take && !RT.review); if (x.hidden) return;
    var b = bx.getBoundingClientRect(), r = TXT.getBoundingClientRect(), vw = W.innerWidth || 390;
    x.style.left = Math.round(Math.min(r.right, vw - 46) - b.left) + 'px'; x.style.top = Math.round(r.top - b.top - 6) + 'px';
  }
  /* the YouTube window the creator moved stays where it is; only when a longer text reaches under it, it is shown a little smaller above the text, and without room there at its first place, low on the left */
  function offText(tp, h, low) {
    if (WDRAG || RT.edit || RT.take || ST.ttx === false || !ST.text || !TXT) return null; var r = TXT.getBoundingClientRect(); if (!(r.height > 0) || tp >= r.bottom || tp + h <= r.top - 4) return null;
    var free = r.top - 6 - low; return free >= 78 ? {h: Math.min(h, free), top: Math.min(tp, r.top - 6 - Math.min(h, free))} : {};
  }
  /* 16 Dec 2026: opened inside the app (studio-frame.js) the frame already starts under the status bar, and the phone tells the
     page inside the frame the same safe area again, so everything at the top sat one status bar too low. What is still covered
     at the top of THIS page: the phone's safe area minus where the frame starts (cam.css .cm.is-framed uses --cm-st). */
  function framed() {
    if (!EL) return; var fe = null; try { fe = W.parent !== W ? W.frameElement : null; } catch (e) { fe = null; }
    EL.classList.toggle('is-framed', !!fe); if (!fe) return;
    var top = 0, safe = 0;
    try { top = Math.max(0, fe.getBoundingClientRect().top); } catch (e) { top = 0; }
    try { var pr = D.createElement('div'); pr.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;padding-top:env(safe-area-inset-top,0px)'; D.body.appendChild(pr); safe = parseFloat(W.getComputedStyle(pr).paddingTop) || 0; pr.remove(); } catch (e) { safe = 0; }
    EL.style.setProperty('--cm-st', Math.max(0, Math.round(safe - top)) + 'px');
  }
  /* 16 Dec 2026 (owner: "it then zooms in ... I have no button that can zoom out again"): the camera page is never enlarged as a
     page. Two fingers on it do nothing to the page (cam.css touch-action, and the iPhone's own gesture events are refused here).
     Should a phone enlarge it anyway (its own accessibility zoom, a text field), the page is set back by itself, and while it is
     larger a 1x chip shows in the middle of what is visible: one tap makes it normal again. */
  var VP0 = null;
  function pageScale() { var vv = W.visualViewport; return vv && vv.scale > 0 ? vv.scale : 1; }
  function fitPage() {
    try {
      var m = D.querySelector('meta[name=viewport]'); if (!m) return;
      if (VP0 == null) VP0 = m.getAttribute('content') || '';
      /* written twice on purpose: a browser only looks at the scale again when the line changes */
      m.setAttribute('content', 'width=device-width, initial-scale=1, minimum-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover');
      setTimeout(function () { try { m.setAttribute('content', VP0); } catch (e) { } paintFit(); }, 320);
    } catch (e) { }
  }
  function paintFit() {
    var b = $('cmFit'); if (!b) return; var sc = pageScale(), big = sc > 1.02, vv = W.visualViewport;
    b.hidden = !big; if (!big || !vv) return;
    b.style.left = Math.round(vv.offsetLeft + vv.width / 2) + 'px'; b.style.top = Math.round(vv.offsetTop + vv.height / 2) + 'px';
    b.style.transform = 'translate(-50%,-50%) scale(' + (1 / sc).toFixed(3) + ')';
  }
  function noPageZoom() {
    ['gesturestart', 'gesturechange', 'gestureend'].forEach(function (k) { try { D.addEventListener(k, function (e) { if (EL) e.preventDefault(); }, {passive: false}); } catch (e) { } });
    var vv = W.visualViewport, tm = 0; if (!vv) return;
    var see = function () { paintFit(); clearTimeout(tm); if (pageScale() > 1.02 && !RT.edit) tm = setTimeout(function () { if (pageScale() > 1.02 && !RT.edit) fitPage(); }, 700); };
    vv.addEventListener('resize', see); vv.addEventListener('scroll', see);
  }
  function paint() {
    if (!EL) return;
    var m = ST.mode, live = !!RT.rec, after = !!RT.take, rev = !!RT.review, ed = RT.edit;
    EL.dataset.mode = m; EL.classList.toggle('is-rec', live); EL.classList.toggle('is-edit', ed); EL.classList.toggle('is-after', after); EL.classList.toggle('is-review', rev);
    EL.classList.toggle('is-notext', !!(after ? RT.take.page === 'tt' && !RT.take.txt : ST.ttx === false && !ed)); hideBtn();   /* Text off hides the hook only on that take's TikTok page */
    paintText();
    EL.querySelectorAll('[data-cm=mode]').forEach(function (b) { var on = b.dataset.v === m; b.classList.toggle('is-on', on); b.setAttribute('aria-selected', on); });
    EL.querySelectorAll('[data-cm=look]').forEach(function (b) { var on = b.dataset.v === ST.look; b.classList.toggle('is-on', on); b.setAttribute('aria-checked', on); });
    EL.querySelectorAll('[data-cm=col]').forEach(function (b) { var on = b.dataset.v === ST.color; b.classList.toggle('is-on', on); b.setAttribute('aria-checked', on); });
    var liked = !!(ST.text && W.StudioAcc && W.StudioAcc.isLiked && W.StudioAcc.isLiked(ST.text));
    EL.querySelectorAll('[data-cm=like]').forEach(function (b) { b.classList.toggle('is-on', liked); b.setAttribute('aria-pressed', liked); b.disabled = !ST.text; });
    var du = EL.querySelector('.cm-rb-dual'), duOn = dualOn() && m === 'talk'; du.classList.toggle('is-on', duOn); du.setAttribute('aria-pressed', duOn); du.disabled = m !== 'talk';
    var nw = EL.querySelector('.cm-rb-new'); nw.classList.toggle('is-busy', !!RT.writing); nw.setAttribute('aria-busy', !!RT.writing); paintStack();
    $('cmLang').textContent = T.lang[(['en', 'de', 'es'].indexOf(accLang()) + 1) % 3];   /* the chip names the language it writes in next */
    var sy = $('cmStyle'), SY = W.StudioStyle; if (sy) { sy.hidden = !(SY && SY.ok()); sy.textContent = SY ? SY.label() : ''; }   /* 16 Dec 2026 (creator-style): "Like @creator" */
    /* the background: a picked photo or clip, the camera, or the way to turn it on */
    var hasClip = m === 'broll' && RT.clip, hasStill = m === 'photo' && RT.still && !RT.stillOff;
    /* 13 Dec 2026 ("if I set the thumbnail once, it should be set for everything, spoken, B-roll ... so I can read the text better"):
       the kept picture is also behind the text in B-roll and Talk while the camera is not on */
    var bgStill = !!(RT.still && !RT.stillOff && !hasClip && !after && !rev && !RT.stream && !RT.starting);
    STILL.hidden = !(hasStill || bgStill); if (!STILL.hidden && STILL.getAttribute('src') !== RT.still) STILL.src = RT.still;
    CLIPV.hidden = !(hasClip || after);
    CAMV.hidden = !!(hasClip || hasStill || after || rev);
    $('cmOff').hidden = !!(RT.stream || RT.starting || hasClip || hasStill || after || rev);
    var er = $('cmErr'); er.hidden = !RT.camErr; er.textContent = RT.camErr ? t('camErr') : '';
    $('cmPick').hidden = !(hasClip && !after && !rev); EL.classList.toggle('is-pick', !$('cmPick').hidden);
    paintTray(m, !!(after || rev || ed || live));
    $('cmTools').hidden = !ed; $('cmKb').hidden = !ed; EL.querySelector('[data-cm=done]').hidden = !ed;
    $('cmAfter').hidden = !after; $('cmReview').hidden = !rev;
    var sh = $('cmShut'); sh.className = 'cm-shutter cm-s-' + (m === 'photo' ? 'photo' : hasClip ? 'make' : 'rec') + (live ? ' is-live' : '');
    sh.setAttribute('aria-label', t(m === 'photo' ? 'shoot' : hasClip ? 'makeA' : live ? 'stopA' : 'recA'));
    sh.disabled = !!RT.busy;
    var zm = $('cmZoom'), zOn = !!(RT.ultraId && ST.face === 'environment' && RT.stream && !after && !rev && !ed && !hasClip && !hasStill);
    zm.hidden = !zOn; if (zOn) { zm.textContent = ST.wide ? '0.5×' : '1×'; zm.classList.toggle('is-on', !!ST.wide); zm.setAttribute('aria-label', t(ST.wide ? 'zoomA' : 'zoomN')); zm.disabled = !!live; }
    outBtn(!!(RT.stream && !hasClip && !hasStill)); pill(); geom(); paintTop(); fitDual();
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
    /* 13 Dec 2026: the picked picture and clip stay (X leaves the camera; they were thrown away here, so they were gone next time) */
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
    if (k === 'pack') return PK().open();
    if (k === 'shorter') return newText({shorter: true});
    if (k === 'lang') { var ls = ['en', 'de', 'es'], nx = ls[(ls.indexOf(accLang()) + 1) % 3], a = A(); if (a && W.StudioAcc) { W.StudioAcc.update(a.id, {lang: nx}); } paint(); return newText({lang: nx}); }
    if (k === 'edit') return editOn();
    if (k === 'hide') { ST.ttx = ST.ttx === false; keep(); if (!ST.ttx) hint(t('hidden'), 3600); return paint(); }
    if (k === 'style') return styleOpen();
    if (k === 'look') { ST.look = b.dataset.v; keep(); paint(); return; }
    if (k === 'col') { ST.color = b.dataset.v; keep(); paint(); return; }
    if (k === 'like') { if (!ST.text || !W.StudioAcc) return; if (RT.edit) ST.text = plain(TXT) || ST.text; W.StudioAcc.like(ST.text, 'spoken'); paint(); return; }
    if (k === 'savetext') { if (!ST.text || !W.StudioAcc) return; ST.text = plain(TXT) || ST.text; keep(); W.StudioAcc.win(ST.text, 'spoken'); hint(t('savedT')); return; }
    if (k === 'dual') { if (!dualOK()) { hint(t('noDual')); return; } ST.dual = !ST.dual; keep(); if (ST.dual && ST.wideSeen < 2) { ST.wideSeen++; keep(); hint(t('wideHint'), 4600); } return paint(); }
    if (k === 'q') return qTap();
    if (k === 'fit') return fitPage();
    if (k === 'mic') return micTap();
    if (k === 'snd') return sndTap();
    if (k === 'traw') return rawOut();
    if (k === 'flip') return flip();
    if (k === 'out') { if (RT.rec) return; ST.out = !ST.out; keep(); return paint(); }
    if (k === 'zoom') { if (RT.rec) return; ST.wide = !ST.wide; keep(); if (RT.stream) startCam(); return; }
    if (k === 'gallery') { FILE.accept = ST.mode === 'photo' ? 'image/*' : 'video/*'; FILE.multiple = ST.mode !== 'talk'; FILE.value = ''; FILE.click(); return; }
    if (k === 'tray') return trayUse(ST.mode, b.dataset.i);
    if (k === 'trayx') return trayDrop(ST.mode, b.dataset.i);
    if (k === 'shutter') return shutter();
    if (k === 'secs') { var c = RT.clip; if (!c) return; var opts = SECS.filter(function (s) { return s <= Math.max(5, c.dur); }); c.sec = opts[(opts.indexOf(c.sec) + 1) % opts.length] || 5; c.start = Math.max(0, Math.min(c.start, c.dur - c.sec)); paintPick(); return; }
    if (k === 'page') return setPage(b.dataset.v);
    if (k === 'ttx') { var tk = RT.take; if (!tk) return; tk.txt = !tk.txt; ST.ttx = tk.txt; keep(); changed(tk, 'tiktok'); paintAfter(); paint(); return; }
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
    if (m === 'broll' && !RT.clip && RT.clipSel) { var x = TRAY.broll.filter(function (y) { return y.id === RT.clipSel; })[0]; if (x) useClip(x); }
    paint();
  }
  /* swipe sideways on the picture = the next mode, like the iPhone camera */
  function wireSwipe() {
    var sx = 0, sy = 0, st = 0;
    STAGE.addEventListener('touchstart', function (e) { if (e.touches.length !== 1) { sx = -1; return; } sx = e.touches[0].clientX; sy = e.touches[0].clientY; st = Date.now(); }, {passive: true});
    STAGE.addEventListener('touchend', function (e) {
      if (sx < 0 || RT.edit || RT.review || RT.rec) return; var p = e.changedTouches[0], dx = p.clientX - sx, dy = p.clientY - sy;
      if (!(Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.6 && Date.now() - st < 700)) return;
      /* after a take: a swipe either way shows the other video (TikTok / YouTube, 14 Dec 2026) */
      if (RT.take) { RT.swiped = Date.now(); return setPage(RT.take.page === 'yt' ? 'tt' : 'yt'); }
      var i = MODES.indexOf(ST.mode) + (dx < 0 ? 1 : -1); if (i >= 0 && i < MODES.length) setMode(MODES[i]);
    }, {passive: true});
  }

  /* ---------- the other camera: the Flip button, or two taps on the picture (13 Dec 2026, Emmanuel: "double tap on the screen for the
     screen to then show the other side ... and then double tap and then it shows the front side"). In PHOTO with a picked picture, the
     camera comes back (the picture stays kept for next time). ---------- */
  function flip() {
    if (RT.rec || RT.take || RT.review || RT.busy) return;
    if (ST.mode === 'photo' && RT.still && !RT.stillOff) { RT.stillOff = true; if (!RT.stream) startCam(true); paint(); return; }
    ST.face = ST.face === 'user' ? 'environment' : 'user'; keep(); CAMV.classList.toggle('mir', ST.face === 'user');
    if (RT.stream) startCam(); else startCam(true);
  }
  function wireFlip() {
    var t0 = 0, x0 = 0, y0 = 0;
    STAGE.addEventListener('pointerup', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (RT.edit || RT.take || RT.review || RT.rec) return;
      if (e.target.closest && e.target.closest('.cm-tx,button,.cm-wide')) return;
      if (ST.mode === 'broll' && RT.clip) return;
      var now = Date.now();
      if (now - t0 < 330 && Math.abs(e.clientX - x0) < 40 && Math.abs(e.clientY - y0) < 40) { t0 = 0; flip(); return; }
      t0 = now; x0 = e.clientX; y0 = e.clientY;
    });
  }
  /* the picked picture (and later the picked clips), kept on this phone in IndexedDB until another is picked */
  var KDB = null;
  function kdb() {
    if (KDB) return KDB;
    KDB = new Promise(function (ok) { try { var r = W.indexedDB.open('lowi-studio-cam', 1); r.onupgradeneeded = function () { try { r.result.createObjectStore('kv'); } catch (e) { } }; r.onsuccess = function () { ok(r.result); }; r.onerror = function () { ok(null); }; } catch (e) { ok(null); } });
    return KDB;
  }
  function keptGet(k) { return kdb().then(function (db) { if (!db) return null; return new Promise(function (ok) { try { var q = db.transaction('kv', 'readonly').objectStore('kv').get(k); q.onsuccess = function () { ok(q.result || null); }; q.onerror = function () { ok(null); }; } catch (e) { ok(null); } }); }); }
  function keptPut(k, v) { return kdb().then(function (db) { if (!db) return; return new Promise(function (ok) { try { var tx = db.transaction('kv', 'readwrite'), st = tx.objectStore('kv'); if (v == null) st.delete(k); else st.put(v, k); tx.oncomplete = tx.onerror = tx.onabort = function () { ok(); }; } catch (e) { ok(); } }); }); }

  /* the thumbnail the creator already set in Spoken (studio/spoken.js, IndexedDB lowi-spoken / thumb, the one chosen for this account):
     the camera starts with it when nothing was picked here yet */
  function spokenThumb() {
    var a = A(); if (!a || !a.id || !W.indexedDB) return Promise.resolve(null);
    var sel = a.spThumbSel || 'main', key = sel === 'main' ? a.id : a.id + ':' + sel;
    return new Promise(function (ok) {
      try {
        var r = W.indexedDB.open('lowi-spoken');
        r.onupgradeneeded = function () { try { r.transaction.abort(); } catch (e) { } ok(null); };   /* no Spoken store on this phone: make none */
        r.onsuccess = function () { var d = r.result; try { if (!d.objectStoreNames.contains('thumb')) { d.close(); return ok(null); } var q = d.transaction('thumb').objectStore('thumb').get(key); q.onsuccess = function () { d.close(); ok(q.result || null); }; q.onerror = function () { d.close(); ok(null); }; } catch (e) { ok(null); } };
        r.onerror = function () { ok(null); };
      } catch (e) { ok(null); }
    });
  }
  /* ---------- text editing in place ---------- */
  function editOn() { showText();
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
  /* 14 Dec 2026 (Emmanuel: "regenerating new ones taking extremely long. I don't know if it's still making like 6 in the back end ...
     You need to check that"): checked: one New text was a whole studio-ai write run (study the examples, the voice, write, judge,
     maybe fix and judge again: 30 to 90 seconds) for ONE hook, and the server wrote three (one and two spares) of which two were thrown
     away. Now one run asks for six; the first shows at once, the others wait on this phone (localStorage lowi.studio.cam.q.v1, per
     account and language, three days at most), so the next New texts are instant. When one or none is left, the next six are written
     quietly in the background (no waiting text, no member sheet). Shorter always asks for its own. */
  /* 30 Dec 2026 (Emmanuel: "you select a number. Then you send it over ... now all you have to do is stay in the app and click on next"):
     the stack lives in studio/pack.js now (up to 60 texts, a month), where a batch of 10, 20 or 30 from the person's own assistant lands on
     top. These three only name it for the text on the video. */
  function PK() { return W.StudioPack || {get: function () { return []; }, push: function () { return 0; }, pop: function () { return ''; }, running: function () { return false; }, open: function () { return false; }}; }
  function qGet(lang) { return PK().get(lang, ST.text); }
  function qPush(lang, texts) { return PK().push(lang, texts, ST.text); }
  function qPop(lang) { return PK().pop(lang, ST.text); }
  function altsOf(d) { return (d && d.alts || []).map(function (x) { return typeof x === 'string' ? x : x && x.text; }).filter(Boolean); }
  /* the run that fills the queue (fg: the creator waits for its first text) */
  function writeRun(lang, o) {
    var LV = W.StudioLive, C = W.StudioLiveCore; if (!LV || !C) return false;
    var a = A() || {}, avoid = (a.vmSeen || []).slice(0, 40); if (ST.text) avoid.unshift(ST.text);
    if (!o.ask) avoid = qGet(lang).concat(avoid).slice(0, 52);
    var run = {kind: 'spoken', n: o.ask ? 1 : 6, account: a, pool: C.poolOf(a, swipePool(), 'spoken'), avoid: avoid, lang: lang};
    if (o.ask) run.ask = o.ask;
    if (!LV.run(run)) return false;
    RT.qrun = {lang: lang, shorter: !!o.ask}; RT.bg = !!o.bg;
    return true;
  }
  function useText(s) { showText();
    var old = ST.text;
    /* New text replaces it; a liked or saved text stays in Your texts, every other one only teaches the next run to avoid it */
    if (old && W.StudioAcc && W.StudioAcc.seen && !(W.StudioAcc.isLiked && W.StudioAcc.isLiked(old))) W.StudioAcc.seen(old);
    ST.text = s; keep(); RT.writing = null; paint();
    if (!REDUCED) { TXT.classList.remove('is-new'); void TXT.offsetWidth; TXT.classList.add('is-new'); }
  }
  /* 16 Dec 2026 (Emmanuel: "I paste in my text, doesn't matter what it is, it will convert it into something he would write"): the
     chip above the keyboard opens "Write like" (studio/creator-style.js) with the text that is on the video now. Use puts the chosen
     version on the video; the camera stays in its text mode, so Done or one more edit follows as always. */
  function styleOpen() {
    var SY = W.StudioStyle; if (!SY || RT.writing) return;
    var v = RT.edit ? plain(TXT) : ST.text;
    SY.open({text: v, from: 'cam', use: function (s) { if (RT.edit) TXT.textContent = s; useText(s); }});
  }
  /* what lies in the stack shows on the button; the page of the stack is one tap below it */
  function paintStack() {
    if (!EL) return; var n = qGet(accLang()).length, b = EL.querySelector('.cm-rb-new'), m = EL.querySelector('.cm-rb-pack'), run = PK().running(); if (!b || !m) return;
    var g = b.querySelector('.cm-n'); if (!g) { g = D.createElement('em'); g.className = 'cm-n'; g.setAttribute('aria-hidden', 'true'); b.appendChild(g); } g.textContent = n > 99 ? '99' : String(n); g.hidden = !n;
    b.setAttribute('aria-label', t('newTA') + (n ? '. ' + t(n === 1 ? 'left1' : 'left', {n: n}) : '')); m.classList.toggle('is-wait', run); m.setAttribute('aria-label', t('packA') + (run ? '. ' + t('packW') : ''));
  }
  W.addEventListener('lowi:pack', function (e) { paintStack(); var d = e.detail || {}; if (d.what === 'got' && d.n && EL && !EL.hidden && !RT.rec && !(W.StudioPages && W.StudioPages.get('pack'))) hint(t(d.n === 1 ? 'got1' : 'got', {n: d.n}), 4200); });
  function refill(lang) { if (qGet(lang).length > 1 || RT.qrun || PK().running()) return; if (W.StudioMember && W.StudioMember.ok && W.StudioMember.ok() === false) return; writeRun(lang, {bg: true}); }
  function newText(o) {
    o = o || {}; var LV = W.StudioLive, C = W.StudioLiveCore; if (!LV || !C || RT.writing) return;
    if (RT.edit) { var v = plain(TXT); if (v) ST.text = v; }
    var lang = o.lang || accLang(), cur = ST.text, leave = function () { if (RT.edit) { RT.edit = false; TXT.removeAttribute('contenteditable'); try { TXT.blur(); } catch (e) { } dropStep(); } };
    if (!o.shorter) { var nx = qPop(lang); if (nx) { leave(); useText(nx); refill(lang); return; } }
    if (!gateOk()) return;
    var ask = o.shorter && cur ? t('shorterAsk') + cur : '';
    if (RT.qrun && !ask && RT.qrun.lang === lang) { RT.bg = false; RT.writing = {from: cur, got: false}; leave(); paint(); return; }   /* six are on their way: the first is this one */
    if (RT.qrun) { try { LV.stop(); } catch (e) { } RT.qrun = null; }
    if (!writeRun(lang, {ask: ask})) return;
    RT.writing = {from: cur, got: false};
    leave(); paint();
  }
  function onText(d, run) {
    if (run.kind !== 'spoken') return;
    var s = String(d && d.text || '').trim(), q = RT.qrun || {lang: accLang()}, alts = altsOf(d);
    if (RT.writing && !RT.writing.got && s) { RT.writing.got = true; if (!q.shorter) qPush(q.lang, alts); return useText(s); }
    if (!q.shorter) qPush(q.lang, [s].concat(alts));
  }
  function onAlts(d, run) { var q = RT.qrun; if (run.kind === 'spoken' && q && !q.shorter) qPush(q.lang, altsOf(d)); }
  function onDone(fin, run) {
    var q = RT.qrun; RT.qrun = null; RT.bg = false;
    if (q && !q.shorter && fin && Array.isArray(fin.texts)) qPush(q.lang, fin.texts.map(function (x) { return x && x.text; }));
    if (!RT.writing) return;
    /* the creator waited: a text that came only in the end, else the queue, else say so */
    var nx = q && !q.shorter ? qPop(q.lang) : '';
    if (nx) return useText(nx);
    var got = RT.writing.got; RT.writing = null; paint();
    /* today's free quick texts are used up, or the quick AI is full: the way without a limit opens, and says why */
    if (!got && run && /^(share_used|busy)$/.test(run.why || '') && PK().open({why: run.why})) return;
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
    stopCam(); RT.camReady = false; RT.sq = false; RT.up = false; RT.view = null; RT.starting = true; RT.camErr = ''; RT.micErr = ''; paint();
    /* step by step (30 Nov 2026: asking for camera and microphone at once fails completely when only the microphone is blocked, or
       when a phone dislikes the size wish): both with the wished size, both plain, the camera alone; the microphone is then asked
       on its own. The camera's whole 4:3 picture, never a 9:16 slice of it (9 Dec 2026: that slice was the "zoomed in" picture). */
    var vid = CC.ask(ST.face, 'hd'), plain = {facingMode: ST.face}, wantMic = ST.mode === 'talk' && !RT.take, errA = '';
    /* 13 Dec 2026 (Emmanuel: "the widest angle is actually the best ... no zooming in"): the back camera starts on its widest lens (the
       iPhone's ultra wide, 0.5×) where the phone has one; the chip next to the shutter switches to the normal lens (1×) and back */
    var ultra = ST.face === 'environment' && ST.wide && RT.ultraId ? RT.ultraId : '';
    if (ultra) { delete vid.facingMode; vid.deviceId = {exact: ultra}; }
    (wantMic ? gum({video: vid, audio: MIC}).catch(function (e) { errA = (e && e.name) || errA; return gum({video: plain, audio: true}); }).catch(function (e) { errA = (e && e.name) || errA; return gum({video: vid}); })
      : gum({video: vid}))
      .catch(function () { return gum({video: CC.askLow(ST.face)}); })   /* 16 Dec 2026: still 4:3 and sharp before "any picture at all" */
      .catch(function () { return gum({video: plain}); })
      .catch(function () { return gum({video: true}); })
      .then(function (s) {
        RT.starting = false;
        if (!EL || D.hidden) { s.getTracks().forEach(function (k) { k.stop(); }); return; }
        RT.stream = s; CAMV.srcObject = s; var pr = CAMV.play(); if (pr && pr.catch) pr.catch(function () { });
        var vt = s.getVideoTracks()[0];
        if (ultra) { var got = ''; try { got = (vt.getSettings && vt.getSettings().deviceId) || ''; } catch (e) { } if (got && got !== ultra) RT.ultraId = ''; }   /* the phone refused that lens: no chip */
        if (ST.face === 'environment' && RT.ultraId == null) lenses(s);
        if (wantMic && !s.getAudioTracks().length) { RT.micErr = errA; addMic(); } else meterOn();
        paint(); Promise.resolve(upright(vt)).then(function () { return RT.stream === s ? bigger(vt) : null; }).then(function () { if (RT.stream !== s) return; RT.camReady = true; viewKeep(vt); camLog('ready'); fitDual(); }, function () { });
      }, function (e) { RT.starting = false; RT.camErr = (e && e.name) || 'err'; paint(); });
  }
  /* the back camera's lenses, read once the phone allowed the camera (the names come only then): the ultra wide one is the widest; a
     phone without one (or one that names its lenses differently) gets no chip and keeps its lens at its widest zoom */
  var ULTRA = /ultra/i, FRONTL = /front|vorder|frontal|delantera|avant|user|selfie/i;
  function lenses(s) {
    RT.ultraId = '';
    var md = W.navigator.mediaDevices; if (!md || !md.enumerateDevices) return;
    md.enumerateDevices().then(function (ds) {
      var u = ds.filter(function (d) { return d.kind === 'videoinput' && d.label && ULTRA.test(d.label) && !FRONTL.test(d.label); })[0];
      RT.ultraId = u && u.deviceId ? u.deviceId : '';
      if (RT.ultraId && ST.wide && RT.stream === s && !RT.rec && ST.face === 'environment') startCam(); else paint();
    }, function () { });
  }
  /* 16 Dec 2026: a camera whose own frames are upright (not an iPhone: Safari turns the picture itself and wants the landscape
     numbers) answers the landscape wish with a square cut out of its picture. Seen: 1440 x 1440 from a 1440 x 1920 camera, so the
     top and the bottom of the picture were gone. Asked again the upright way, it gives its whole picture. */
  function upright(vt) {
    if (IOS || !vt || !vt.applyConstraints) return null; var caps = capsOf(vt), g = dims(vt);
    if (!CC.uprightCam(caps) || !g.w || g.h / g.w > 1.25) return null;
    RT.up = true; var c = CC.ask(ST.face, 'hd', true), z = zoomMin(caps); delete c.facingMode; if (z) c.advanced = z;
    try { return Promise.resolve(vt.applyConstraints(c)).then(function () { camSize(); }, function () { RT.up = false; }); } catch (e) { RT.up = false; return null; }
  }
  /* 16 Dec 2026 (owner: "every time I take a screenshot or I make a finished video, it then zooms in"): what the camera showed when
     it was ready (its size and the lens's zoom) is remembered; after a photo, a clip or a take closes, the camera is checked against
     it and put back when it changed (viewBack). A switch the user makes (HD, the lens chip, Flip, Dual) remembers the new view. */
  function viewOf(vt) { var g = null; try { g = vt && vt.getSettings ? vt.getSettings() : null; } catch (e) { } return g ? {w: g.width || 0, h: g.height || 0, zoom: g.zoom > 0 ? g.zoom : 0} : null; }
  function viewKeep(vt) { vt = vt || (RT.stream && RT.stream.getVideoTracks()[0]); RT.view = vt ? viewOf(vt) : null; }
  function viewBack() {
    var st = RT.stream, vt = st && st.getVideoTracks()[0], v0 = RT.view; if (!vt || !v0 || !vt.applyConstraints || RT.rec || RT.sqTry || RT.starting) return false;
    var v1 = viewOf(vt); if (!v1) return false;
    /* a phone that is tilted says the same picture the other way round: that is no change */
    var same = Math.max(v1.w, v1.h) === Math.max(v0.w, v0.h) && Math.min(v1.w, v1.h) === Math.min(v0.w, v0.h) && Math.abs((v1.zoom || 0) - (v0.zoom || 0)) < 0.01; if (same) return false;
    camLog('view changed ' + JSON.stringify(v0) + ' -> ' + JSON.stringify(v1));
    /* the same wish as before (never the remembered numbers themselves: an iPhone wants them the landscape way) */
    var caps = capsOf(vt), c;
    if (RT.sq) { c = CC.askWide(ST.face, caps); delete c.facingMode; var z = zoomMin(caps); if (z) c.advanced = z; } else c = normalAsk(caps);
    applyQuiet(vt, c); return true;
  }
  /* what the camera really gives (16 Dec 2026): kept for StudioCam.info(), and one line in the console per change */
  function camInfo() {
    var st = RT.stream, vt = st && st.getVideoTracks()[0], g = null, caps = null; if (!vt) return null;
    try { g = vt.getSettings ? vt.getSettings() : null; } catch (e) { } caps = capsOf(vt);
    var cut = CC.cut916(CAM.w || (g && g.width) || 0, CAM.h || (g && g.height) || 0), ph = CC.photoSize(cut.w);
    return {face: ST.face, label: vt.label || '', settings: g ? {width: g.width, height: g.height, frameRate: g.frameRate, zoom: g.zoom, resizeMode: g.resizeMode, facingMode: g.facingMode} : null,
      caps: caps ? {width: caps.width, height: caps.height, frameRate: caps.frameRate, zoom: caps.zoom, resizeMode: caps.resizeMode} : null,
      shown: {w: CAM.w, h: CAM.h}, tier: CAM.w ? CC.tierName(CAM.w, CAM.h) : '', maxOK: !!RT.maxOK, square: !!RT.sq, upright: !!RT.up,
      cut916: cut, photo: ph, recMime: recMime(), recBits: CAM.w ? (exactOK() ? CC.recBits(CAM.w, CAM.h) : Math.min(CC.recBits(CAM.w, CAM.h), preOK() ? 14e6 : 10e6)) : 0, pageScale: pageScale()};
  }
  function camLog(why) { try { var i = camInfo(); if (i && W.console && W.console.info) W.console.info('[studio cam] ' + why + ' ' + JSON.stringify({settings: i.settings, shown: i.shown, tier: i.tier, cut916: i.cut916, photo: i.photo, recMime: i.recMime, recBits: i.recBits})); } catch (e) { } }
  /* the lens at its widest, and the bigger picture where the camera has it and stays smooth (measured: 24 pictures a second or more) */
  function zoomMin(caps) { var z = caps && caps.zoom; return z && isFinite(z.min) ? [{zoom: z.min}] : null; }
  function bigger(vt) {
    if (!vt) return null; var caps = null, st = RT.stream; try { caps = vt.getCapabilities ? vt.getCapabilities() : null; } catch (e) { }
    var z = zoomMin(caps), max = CC.canMax(caps) && CC.maxWhole(caps); RT.maxOK = max;   /* 16 Dec 2026: never a bigger picture that is a cut of a 16:9 frame */
    var plainZoom = function () { if (z) try { var p0 = vt.applyConstraints({advanced: z}); if (p0 && p0.catch) p0.catch(function () { }); } catch (e) { } };
    if (!max || wantTier() !== 'max' || !vt.applyConstraints) { plainZoom(); paintTop(); return null; }
    var c = CC.ask(ST.face, 'max', RT.up); delete c.facingMode; if (z) c.advanced = z;
    var back = function (tell) { if (RT.stream !== st) return; ST.q[ST.face] = 'hd'; keep(); var h = CC.ask(ST.face, 'hd', RT.up); delete h.facingMode; if (z) h.advanced = z; try { var p1 = vt.applyConstraints(h); if (p1 && p1.catch) p1.catch(function () { }); } catch (e) { } if (tell) hint(t('qBack'), 4200); paintTop(); };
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
  function normalAsk(caps) { var c = CC.ask(ST.face, RT.maxOK && wantTier() === 'max' ? 'max' : 'hd', RT.up), z = zoomMin(caps); delete c.facingMode; if (z) c.advanced = z; return c; }
  function capsOf(vt) { try { return vt.getCapabilities ? vt.getCapabilities() : null; } catch (e) { return null; } }
  function applyQuiet(vt, c) { try { var p = vt.applyConstraints(c); if (p && p.catch) p.catch(function () { }); } catch (e) { } }
  /* the frame's size: what the track says (at once after a change; a phone may say it the landscape way, wideBetter does not mind),
     else what the picture shows */
  function dims(vt) { var g = null; try { g = vt.getSettings ? vt.getSettings() : null; } catch (e) { } return g && g.width > 0 && g.height > 0 ? {w: g.width, h: g.height} : {w: CAMV.videoWidth, h: CAMV.videoHeight}; }
  function wantWide() { return dualOn() && ST.mode === 'talk'; }
  function fitDual() {
    var st = RT.stream, vt = st && st.getVideoTracks()[0];
    if (!vt || !vt.applyConstraints || !RT.camReady || RT.sqTry || RT.rec || RT.starting) return;
    if (!wantWide()) { if (RT.sq) { RT.sq = false; applyQuiet(vt, normalAsk(capsOf(vt))); setTimeout(function () { if (RT.stream === st) { camSize(); viewKeep(vt); } }, 900); } return; }
    if (RT.sq || RT.sqBad[ST.face] || RT.take || !CAMV.videoWidth) return;
    var face = ST.face, caps = capsOf(vt), before = dims(vt), c = CC.askWide(face, caps), z = zoomMin(caps), pr;
    delete c.facingMode; if (z) c.advanced = z;
    var give = function () { RT.sqTry = false; RT.sqBad[face] = 1; };
    var g0 = grey(before.w, before.h, 32);   /* 16 Dec 2026: the picture before, to see whether the square is wider or only a cut */
    RT.sqTry = true;
    try { pr = vt.applyConstraints(c); } catch (e) { give(); return; }
    Promise.resolve(pr).then(function () { return fps(1300); }).then(function (n) {
      RT.sqTry = false; if (RT.stream !== st) return;
      var now = dims(vt), kind = 'unknown';
      if (CC.wideBetter(before, now)) { var g1 = grey(now.w, now.h, 32); if (g0 && g1 && g1.w === g1.h) kind = CC.squareKind(g0.d, g0.w, g0.h, g1.d, g1.w); }
      if (CC.wideBetter(before, now) && CC.keepSquare(before, now, kind, caps) && (n == null || CC.smooth(n, 1000))) { RT.sq = true; camSize(); viewKeep(vt); camLog('square ' + kind); return fitDual(); }
      RT.sqBad[face] = 1;
      if (!RT.rec) { var pb = null; try { pb = vt.applyConstraints(normalAsk(caps)); } catch (e) { } Promise.resolve(pb).then(function () { if (RT.stream === st) { camSize(); viewKeep(vt); camLog('square ' + kind + ': not kept'); } }, function () { }); }   /* never change the picture size while a take is filmed */
      else RT.sq = true;                              /* given back when Dual goes off */
    }, function () { give(); });                     /* OverconstrainedError and friends: the camera kept its picture */
  }
  /* the camera picture, small and grey: the longer side n points, its own shape (for cam-core squareKind) */
  var GREYC = null;
  function grey(w, h, n) {
    try {
      var vw = CAMV.videoWidth, vh = CAMV.videoHeight; if (!vw || !vh) return null;
      var gw = vw >= vh ? n : Math.max(1, Math.round(n * vw / vh)), gh = vh >= vw ? n : Math.max(1, Math.round(n * vh / vw));
      if (!GREYC) GREYC = D.createElement('canvas'); GREYC.width = gw; GREYC.height = gh;
      var x = GREYC.getContext('2d', {willReadFrequently: true}); x.drawImage(CAMV, 0, 0, gw, gh);
      var px = x.getImageData(0, 0, gw, gh).data, d = new Float32Array(gw * gh);
      for (var i = 0; i < d.length; i++) d[i] = 0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2];
      return {d: d, w: gw, h: gh};
    } catch (e) { return null; }
  }
  function camSize() {
    var w = CAMV.videoWidth, h = CAMV.videoHeight; if (!w || !h || (w === CAM.w && h === CAM.h)) return;
    CAM.w = w; CAM.h = h; EL.classList.toggle('is-widecam', w / h > 0.76); geom(); paintTop();
  }
  /* the badge: tap to change the picture size (when the camera has the bigger one), else it says what it films in */
  function qTap() {
    if (RT.rec || !RT.stream || !CAM.w) return;
    var nm = CC.tierName(CAM.w, CAM.h);
    if (!RT.maxOK) return hint(t('qOnly', {q: nm, w: CAM.w, h: CAM.h}), 3200);
    ST.q[ST.face] = CC.tierOf(CAM.w, CAM.h) === 'max' ? 'hd' : 'max'; keep(); if (RT.sq) { RT.sq = false; RT.sqBad[ST.face] = 1; }
    var vt = RT.stream.getVideoTracks()[0], st = RT.stream;
    if (ST.q[ST.face] === 'max') bigger(vt);
    else { var h = CC.ask(ST.face, 'hd', RT.up), z = zoomMin(capsOf(vt)); delete h.facingMode; if (z) h.advanced = z; try { var p = vt.applyConstraints(h); if (p && p.catch) p.catch(function () { }); } catch (e) { } }
    setTimeout(function () { if (RT.stream === st) { viewKeep(vt); camLog('badge'); } }, 1800);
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
  function dualOK() { return exactOK() || preOK() || (!!W.MediaRecorder && !!recMime() && !!(W.HTMLCanvasElement && W.HTMLCanvasElement.prototype.captureStream)); }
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
  function stageMap(sw, sh, mir) { var w = OV.width || 1, h = OV.height || 1; return LY.map(sw, sh, (isOut() ? LY.whole : LY.cover)(sw, sh, w, h), w, h, mir); }
  /* 31 Dec 2026 ("There are black bars somewhere"): the phone's screen is taller than a video, so there is room above and below the frame. It
     holds the same picture, tiny and drawn large (so it is soft), and the frame ends in the room instead of in black. Never in a file. */
  function drawBack(src, now) {
    var c = $('cmBack'), vw = src && (src.videoWidth || src.naturalWidth), vh = src && (src.videoHeight || src.naturalHeight); if (!c) return; if (!vw || !vh) { c.hidden = true; return; }
    if (now && now - (RT.backT || 0) < 120) return; RT.backT = now || 0; c.hidden = false;
    var x = c.getContext('2d'), w = c.width, h = c.height, s = Math.max(w / vw, h / vh), mir = src === CAMV ? ST.face === 'user' : src === CLIPV && CLIPV.classList.contains('mir'); x.setTransform(1, 0, 0, 1, 0, 0); if (mir) x.setTransform(-1, 0, 0, 1, w, 0);
    try { x.drawImage(src, (w - vw * s) / 2, (h - vh * s) / 2, vw * s, vh * s); } catch (e) { }
  }
  function anyLayer() { var l = LY.list(); for (var i = 0; i < l.length; i++) { try { if (l[i].on && l[i].on()) return true; } catch (e) { } } return false; }

  /* ---------- every frame while the camera or a take shows: the bars, the layers, the wide window ---------- */
  function loopOn() { if (!RT.raf && EL) RT.raf = W.requestAnimationFrame(loop); }
  function loop(now) {
    RT.raf = 0; if (!EL) return;
    var tk = RT.take, src = tk ? CLIPV : CAMV;
    if (!tk && (!RT.stream || RT.review)) { if (OV && !OV.hidden) OV.hidden = true; drawBack(!RT.review && !STILL.hidden && STILL.complete ? STILL : null); return; }   /* paint() starts it again */
    var sw = src.videoWidth, sh = src.videoHeight;
    if (sw && sh) {
      if (!tk) { if (sw !== CAM.w || sh !== CAM.h) camSize(); meterTick(); }
      else { fitCam(tk, sw, sh); sw = tk.cam.w; sh = tk.cam.h; }
      drawBack(tk ? src : !STILL.hidden && STILL.complete ? STILL : !CLIPV.hidden && CLIPV.videoWidth ? CLIPV : CAMV, now);
      try { layers(now, tk, sw, sh); } catch (e) { }
      var pc = !WIDE.hidden ? WIDEC : null;
      if (pc && now - RT.pipT > 30) { RT.pipT = now; try { drawWide(pc, src); } catch (e) { } }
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
  /* 14 Dec 2026 (Emmanuel: "the YouTube that it records needs to be as if I literally tilted my phone ... For YouTube, we don't do
     text on screen ... YouTube can actually be raw ... and you added blur bars"): the 16:9 window is the YouTube video as it will be:
     the picture's whole width (held upright, the widest the camera sees across; the ultra wide lens or a square frame make it as wide
     as a turned phone), a band of it at the height the creator chose, raw: no hook, nothing blurred, nothing added. */
  function bandOf(w, h, hy) { return LY.crops(w, h, {hy: hy}).h; }
  function drawWide(cv, src) {
    var x = cv.getContext('2d'), w = cv.width, h = cv.height, tk = RT.take, sw = src.videoWidth, sh = src.videoHeight; if (!sw || !sh) return;
    var c = bandOf(sw, sh, tk ? tk.hy : ST.hy), mir = src === CAMV ? ST.face === 'user' : !!(tk && tk.mir);
    x.save(); x.fillStyle = '#000'; x.fillRect(0, 0, w, h); if (mir) { x.translate(w, 0); x.scale(-1, 1); }
    x.imageSmoothingEnabled = true; try { x.imageSmoothingQuality = 'high'; } catch (e) { }
    x.drawImage(src, c.x, c.y, c.w, c.h, 0, 0, w, h); x.restore();
  }
  /* the window: while filming with Dual a small window the creator drags anywhere (it never covers the hook unless they put it there);
     after a take, on the YouTube page, the YouTube video big across the screen */
  function wideNow() {
    var tk = RT.take; if (RT.edit || RT.review) return null;
    if (tk) return tk.page === 'yt' ? {w: tk.fw || 0, h: tk.fh || 0, hy: tk.hy, page: true} : null;
    return dualOn() && ST.mode === 'talk' && RT.stream && CAM.w ? {w: CAM.w, h: CAM.h, hy: ST.hy} : null;
  }
  function geom() {
    if (!EL) return; var g = wideNow(), pg = !!(g && g.page);
    WIDE.hidden = !g; WIDE.classList.toggle('is-page', pg); EL.classList.toggle('is-ytpage', pg);
    var al = t(pg ? 'ytDrag' : 'pipA'); if (WIDE.getAttribute('aria-label') !== al) WIDE.setAttribute('aria-label', al);
    if (g) fitWide(pg);
  }
  var PIP_W = 0.58, WDRAG = false;
  function pipBox(vw, vh, w) { w = Math.max(140, Math.min(vw - 12, w)); return {w: w, h: w * 9 / 16}; }
  function fitWide(pg) {
    var vw = W.innerWidth || 390, vh = W.innerHeight || 844, w;
    if (pg) {   /* the YouTube page: across the screen, in the middle of the space between the top buttons and the sheet */
      w = vw; WIDE.style.left = WIDE.style.width = ''; WIDE.classList.remove('is-moved');
      var af = $('cmAfter'), bot = af && !af.hidden ? af.getBoundingClientRect().top : vh, top0 = 60, hh = w * 9 / 16;
      WIDE.style.top = bot > top0 + hh ? Math.round(Math.max(top0, (top0 + bot) / 2 - hh / 2)) + 'px' : '';
    }
    else {
      var p = ST.pip, b = pipBox(vw, vh, p ? p.s * vw : Math.min(300, PIP_W * vw)); w = b.w;
      WIDE.style.width = Math.round(w) + 'px';
      /* 31 Dec 2026: never under the buttons at the top */
      if (p) { var tp = $('cmPill'), low = tp && !tp.hidden ? tp.getBoundingClientRect().bottom + 8 : 0; var lx = p.x * Math.max(0, vw - b.w), ty = Math.max(low, p.y * Math.max(0, vh - b.h)), of = offText(ty, b.h, low); if (of && !of.h) { WIDE.style.left = WIDE.style.top = ''; WIDE.classList.remove('is-moved'); return sizeWide(w); } if (of) { w = of.h * 16 / 9; lx += (b.w - w) / 2; ty = Math.max(low, of.top); WIDE.style.width = Math.round(w) + 'px'; } WIDE.style.left = Math.round(lx) + 'px'; WIDE.style.top = Math.round(ty) + 'px'; WIDE.classList.add('is-moved'); }
      else { WIDE.style.left = WIDE.style.top = ''; WIDE.classList.remove('is-moved'); }
    }
    sizeWide(w);
  }
  function sizeWide(w) {
    var dpr = Math.min(3, W.devicePixelRatio || 1), cw = Math.min(1280, Math.max(320, Math.round(w * dpr / 2) * 2)), ch = Math.round(cw * 9 / 16);
    if (WIDEC.width !== cw) { WIDEC.width = cw; WIDEC.height = ch; }
  }
  /* one finger moves the window (live) or the YouTube picture up and down (after a take); two fingers or two taps change its size; a
     swipe sideways on the YouTube page goes back to TikTok; a tap there plays or pauses */
  function wireWide() {
    var P = {}, d = null, lastTap = 0;
    var vwh = function () { return {w: W.innerWidth || 390, h: W.innerHeight || 844}; };
    var place = function (l, tp, w) {
      var v = vwh(), b = pipBox(v.w, v.h, w); l = Math.max(6, Math.min(v.w - b.w - 6, l)); tp = Math.max(6, Math.min(v.h - b.h - 6, tp));
      ST.pip = {x: v.w > b.w ? l / (v.w - b.w) : 0, y: v.h > b.h ? tp / (v.h - b.h) : 0, s: b.w / v.w}; fitWide(false);
    };
    WIDE.addEventListener('pointerdown', function (e) {
      if (WIDE.hidden) return; e.preventDefault(); e.stopPropagation();
      try { WIDE.setPointerCapture(e.pointerId); } catch (x) { }
      P[e.pointerId] = {x: e.clientX, y: e.clientY};
      var ids = Object.keys(P), r = WIDE.getBoundingClientRect();
      if (ids.length === 1) d = {k: 'one', x0: e.clientX, y0: e.clientY, l: r.left, t: r.top, w: r.width, h: r.height, ax: '', hy: RT.take ? RT.take.hy : ST.hy};
      else if (ids.length === 2 && !RT.take) { var a = P[ids[0]], b = P[ids[1]]; d = {k: 'two', d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, w: r.width, cx: r.left + r.width / 2, cy: r.top + r.height / 2}; }
    });
    WIDE.addEventListener('pointermove', function (e) {
      if (!P[e.pointerId] || !d) return; P[e.pointerId] = {x: e.clientX, y: e.clientY};
      if (d.k === 'two') { var ids = Object.keys(P); if (ids.length < 2) return; var a = P[ids[0]], b = P[ids[1]], w = d.w * (Math.hypot(a.x - b.x, a.y - b.y) || 1) / d.d0; return place(d.cx - w / 2, d.cy - w * 9 / 32, w); }
      var dx = e.clientX - d.x0, dy = e.clientY - d.y0;
      if (!d.ax) { if (Math.abs(dx) + Math.abs(dy) < 8) return; d.ax = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'; }
      if (!RT.take) { WDRAG = true; return place(d.l + dx, d.t + dy, d.w); }
      if (d.ax === 'y') reframe(d, dy);
    });
    var up = function (e) {
      if (!P[e.pointerId]) return; var p = P[e.pointerId]; delete P[e.pointerId];
      if (Object.keys(P).length) return;   /* a finger is still on the window */
      var x = d; d = null; if (!x) return;
      if (x.k === 'two') return keep();
      var dx = p.x - x.x0, dy = p.y - x.y0, tk = RT.take;
      if (tk) {
        if (x.ax === 'x' && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) { tk.hy = x.hy; return setPage('tt'); }
        if (x.ax === 'y') return reframed(x);
        if (!x.ax) playPause();
        return;
      }
      if (x.ax) { WDRAG = false; fitWide(false); return keep(); }
      var now = Date.now();   /* two taps: small <-> big */
      if (now - lastTap < 340) { lastTap = 0; var v = vwh(), big = x.w < v.w * 0.75, w = big ? v.w * 0.94 : Math.min(300, PIP_W * v.w); place(x.l + x.w / 2 - w / 2, x.t + x.h / 2 - w * 9 / 32, w); keep(); }
      else lastTap = now;
    };
    WIDE.addEventListener('pointerup', up); WIDE.addEventListener('pointercancel', up);
  }
  /* the YouTube page: the picture follows the finger up and down (the band moves the other way), and the YouTube video is made again */
  function reframe(d, dy) {
    var tk = RT.take; if (!tk || !tk.fh) return;
    var c = bandOf(tk.fw, tk.fh, d.hy); if (c.h >= tk.fh - 2) return;   /* the whole picture is already the band */
    var lo = c.h / 2 / tk.fh, hi = 1 - lo;
    tk.hy = Math.max(lo, Math.min(hi, Math.max(lo, Math.min(hi, d.hy)) - dy * c.h / Math.max(1, d.h) / tk.fh));
  }
  function reframed(d) { var tk = RT.take; if (!tk) return; if (Math.abs(tk.hy - d.hy) < 1e-4) return; ST.hy = tk.hy; keep(); changed(tk, 'youtube'); paintAfter(); }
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
         (studio/cam-maker.js); the older maker holds the whole file in memory, so without it the bitrate stays at 10 Mbit/s.
         14 Dec 2026 ("the highest quality"): where the phone makes the videos frame by frame (WebCodecs, spoken.js), 14 Mbit/s:
         sharper, and a three-minute take still fits in the phone's memory */
      var bits = exactOK() ? CC.recBits(CAM.w, CAM.h) : Math.min(CC.recBits(CAM.w, CAM.h), preOK() ? 14e6 : 10e6), rec;
      try { rec = new MediaRecorder(new MediaStream(tracks), {mimeType: mt, videoBitsPerSecond: bits, audioBitsPerSecond: 192000}); } catch (e) { try { rec = new MediaRecorder(new MediaStream(tracks)); } catch (x) { hint(t('noRec')); return; } }
      var R = RT.rec = {r: rec, parts: [], t0: Date.now(), p0: W.performance.now(), mt: String(rec.mimeType || mt).split(';')[0], talk: talk, mic: !!at, dual: talk && dualOn(), mir: ST.face === 'user', max: talk ? 180 : 15, cam: {w: CAM.w, h: CAM.h}, hy: ST.hy, out: !!ST.out, bits: bits, pk: 0, tracks: null};
      rec.ondataavailable = function (e) { if (e.data && e.data.size) R.parts.push(e.data); };
      rec.onstop = function () { var blob = new Blob(R.parts, {type: R.mt}), ms = Date.now() - R.t0; if (RT.rec === R) { RT.rec = null; ENV.rec = null; if (!R.tracks && LY) R.tracks = LY.recStop(); } clearInterval(R.tick); paint(); if (!blob.size) return; if (R.talk) openTake({blob: blob, ms: ms, mir: R.mir, dual: R.dual, cam: R.cam, hy: R.hy, out: R.out, tracks: R.tracks}); else openBrollTake({blob: blob, ms: ms, mir: R.mir, out: R.out}); };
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
    /* 16 Dec 2026: the same place as on the screen (placeText): the middle at o.cy, a long hook starts at the 8 % line */
    var ls = wrapL(x, s, w * TXW), cx = o.cx * w, y0 = CC.hookMid(h, ls.length * lh, o.cy) - ls.length * lh / 2 + lh / 2;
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
  /* the 9:16 frame (1080 x 1920 or what the maker uses): the text where it is on screen (13 Dec 2026: no 3D sticker any more) */
  function drawOver916(text) { if (ST.ttx === false) return function () { }; var look = ST.look, color = ST.color; return function (x, s, w, h) { drawHook(x, w, h, {text: text != null ? text : s, look: look, color: color, cx: 0.5, cy: TY, fs: SIZE * w / 390}); }; }
  /* 13 Dec 2026 (Emmanuel: "every time I take a screenshot, it zooms in ... when I finish the video, it zooms in ... no zooming in"):
     every photo and video holds the camera's WHOLE picture; the space around it is the same picture blurred and dimmed (drawn tiny,
     then large: cheap and the same in every browser) */
  var BLURC = null;
  /* cr (14 Dec 2026): only that part of the picture (its own pixels), e.g. the upright 3:4 middle of a square take */
  function fitBlur(x, src, w, h, mirror, sw0, sh0, cr) {
    var vw = sw0 || src.videoWidth || src.naturalWidth || w, vh = sh0 || src.videoHeight || src.naturalHeight || h;
    if (!cr) cr = {x: 0, y: 0, w: vw, h: vh};
    var s = Math.min(w / cr.w, h / cr.h), dw = cr.w * s, dh = cr.h * s;
    x.fillStyle = '#000'; x.fillRect(0, 0, w, h);
    if (Math.abs(dw - w) > 2 || Math.abs(dh - h) > 2) {
      try {
        if (!BLURC) BLURC = D.createElement('canvas');
        var bw = 36, bh = Math.max(8, Math.round(bw * h / w)); if (BLURC.width !== bw || BLURC.height !== bh) { BLURC.width = bw; BLURC.height = bh; }
        var bx = BLURC.getContext('2d'), cs = Math.max(bw / cr.w, bh / cr.h), qw = bw / cs, qh = bh / cs;
        bx.save(); if (mirror) { bx.translate(bw, 0); bx.scale(-1, 1); } bx.drawImage(src, cr.x + (cr.w - qw) / 2, cr.y + (cr.h - qh) / 2, qw, qh, 0, 0, bw, bh); bx.restore();
        x.save(); x.imageSmoothingEnabled = true; try { x.imageSmoothingQuality = 'high'; } catch (e) { } x.drawImage(BLURC, 0, 0, w, h); x.fillStyle = 'rgba(0,0,0,.38)'; x.fillRect(0, 0, w, h); x.restore();
      } catch (e) { }
    }
    x.save(); if (mirror) { x.translate(w, 0); x.scale(-1, 1); } x.drawImage(src, cr.x, cr.y, cr.w, cr.h, (w - dw) / 2, (h - dh) / 2, dw, dh); x.restore();
  }
  function cover(x, src, w, h, mirror, sw0, sh0) { var vw = sw0 || src.videoWidth || src.naturalWidth || w, vh = sh0 || src.videoHeight || src.naturalHeight || h, s = Math.max(w / vw, h / vh); x.save(); if (mirror) { x.translate(w, 0); x.scale(-1, 1); } x.drawImage(src, (w - vw * s) / 2, (h - vh * s) / 2, vw * s, vh * s); x.restore(); }

  /* ---------- PHOTO: the still + the text, saved as a picture ---------- */
  function photo() {
    var src = null, mir = false;
    if (RT.still && !RT.stillOff && STILL.complete && STILL.naturalWidth) src = STILL;
    else if (RT.stream && CAMV.videoWidth) { src = CAMV; mir = ST.face === 'user'; }
    if (!src) { if (!RT.stream) startCam(true); return; }
    /* 16 Dec 2026 (owner: "the TikTok format needs to be ... it's not giving good quality"): the camera's photo is the 9:16 cut the
       screen shows (the picture's whole height, the middle of its width), in the camera's own pixels: from 1440 x 1920 exactly
       1080 x 1920, from 1920 x 2560 exactly 1440 x 2560, nothing scaled, nothing blurred around it.
       A picture picked from the phone keeps its whole self in the 9:16 picture (13 Dec 2026), as sharp as it is: 1080 to 2160 wide. */
    var sw = src.videoWidth || src.naturalWidth || 1080, sh = src.videoHeight || src.naturalHeight || 1920, cam = src === CAMV;
    var cut = cam && !ST.out ? CC.cut916(sw, sh) : null, sz = CC.photoSize(cut ? cut.w : Math.max(sw, sh * 9 / 16)), pw = sz.w, ph = sz.h;
    var cv = D.createElement('canvas'); cv.width = pw; cv.height = ph; var x = cv.getContext('2d');
    x.imageSmoothingEnabled = true; try { x.imageSmoothingQuality = 'high'; } catch (e) { }
    if (cut) { x.save(); if (mir) { x.translate(pw, 0); x.scale(-1, 1); } x.drawImage(src, cut.x, cut.y, cut.w, cut.h, 0, 0, pw, ph); x.restore(); }
    else fitBlur(x, src, pw, ph, mir); drawOver916(ST.text)(x, ST.text, pw, ph);
    if (!REDUCED) { EL.classList.remove('is-flash'); void EL.offsetWidth; EL.classList.add('is-flash'); }
    cv.toBlob(function (b) { if (!b) return hint(t('madeFail')); openReview({kind: 'photo', blob: b, url: URL.createObjectURL(b), w: pw, h: ph}); }, 'image/jpeg', 0.95);
  }

  /* ---------- the gallery ---------- */
  function onFile() {
    var fs = Array.prototype.slice.call(FILE.files || []); if (!fs.length) return;
    /* 13 Dec 2026 ("pick several B-rolls as before ... all the thumbnails are basically just the pictures that I can picture post"):
       PHOTO and B-ROLL take several at once; they wait in the tray, the first one is used */
    if (ST.mode === 'photo') { fs = fs.filter(function (f) { return /^image\//.test(f.type); }); if (fs.length) trayAdd('photo', fs); return; }
    var f = fs[0];
    if (!/^video\//.test(f.type) && !/\.(mov|mp4|webm|m4v)$/i.test(f.name || '')) return;
    if (ST.mode === 'talk') { var u = URL.createObjectURL(f), v = D.createElement('video'); v.preload = 'metadata'; v.muted = true; v.src = u; v.onloadedmetadata = function () { openTake({blob: f, ms: (v.duration || 0) * 1000, mir: false, dual: dualOn(), url: u, picked: true, cam: v.videoWidth ? {w: v.videoWidth, h: v.videoHeight} : null}); }; v.onerror = function () { hint(t('madeFail')); }; return; }
    fs = fs.filter(function (x) { return /^video\//.test(x.type) || /\.(mov|mp4|webm|m4v)$/i.test(x.name || ''); });
    trayAdd('broll', fs);
  }

  /* ---------- the trays: the pictures (PHOTO) and the clips (B-ROLL) picked from the phone, kept on it (IndexedDB lowi-studio-cam,
     keys tray.photo / tray.broll and the one in use sel.photo / sel.broll) until taken out; a small picture each, the one in use
     framed in gold ---------- */
  var TRAY = {photo: [], broll: []}, TRAY_MAX = {photo: 12, broll: 8}, KEEP_MAX = 500e6;
  function trayKeep(m) {
    var list = TRAY[m].filter(function (x) { return x.blob && x.blob.size <= KEEP_MAX; }).map(function (x) { return {id: x.id, blob: x.blob, thumb: x.thumb || ''}; });
    keptPut('tray.' + m, list);
  }
  function trayLoad() {
    Promise.all([keptGet('tray.photo'), keptGet('tray.broll'), keptGet('sel.photo'), keptGet('sel.broll'), keptGet('still')]).then(function (r) {
      if (!EL) return;
      ['photo', 'broll'].forEach(function (m, k) { var l = r[k]; if (Array.isArray(l)) TRAY[m] = l.filter(function (x) { return x && x.id && x.blob && x.blob.size; }).slice(0, TRAY_MAX[m]); });
      /* the one picture kept before the trays (13 Dec 2026, first pass), else the Spoken thumbnail */
      /* 16 Dec 2026 (space-delete): a tray that was emptied on purpose (its key is there, with nothing in it) stays empty */
      var first = TRAY.photo.length || Array.isArray(r[0]) ? null : (r[4] && r[4].size ? Promise.resolve(r[4]) : spokenThumb());
      return Promise.resolve(first).then(function (b) {
        if (b && b.size && !TRAY.photo.length) return trayAdd('photo', [b], true);
        var sp = TRAY.photo.filter(function (x) { return x.id === r[2]; })[0] || TRAY.photo[0];
        if (sp && !RT.still) { RT.still = urlOf(sp); RT.stillId = sp.id; }
        var sb = TRAY.broll.filter(function (x) { return x.id === r[3]; })[0]; RT.clipSel = sb ? sb.id : '';
        if (sb && !RT.clip && ST.mode === 'broll') useClip(sb);
        paint();
      });
    });
  }
  function urlOf(x) { if (!x.url) x.url = URL.createObjectURL(x.blob); return x.url; }
  /* a small picture for the tray, made once (a phone photo is far too big to show twelve times) */
  function thumbOf(m, blob) {
    return new Promise(function (ok) {
      var u = URL.createObjectURL(blob), done = function (src) { try { URL.revokeObjectURL(u); } catch (e) { } ok(src || ''); };
      var draw = function (src, w, h) { try { var cv = D.createElement('canvas'); cv.width = 96; cv.height = 170; cover(cv.getContext('2d'), src, 96, 170, false, w, h); return cv.toDataURL('image/jpeg', 0.7); } catch (e) { return ''; } };
      if (m === 'photo') { var im = new Image(); im.onload = function () { done(draw(im, im.naturalWidth, im.naturalHeight)); }; im.onerror = function () { done(''); }; im.src = u; return; }
      var v = D.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = u;
      v.onloadedmetadata = function () { v.currentTime = Math.min(0.5, (v.duration || 1) / 2); };
      v.onseeked = function () { var s0 = draw(v, v.videoWidth, v.videoHeight); try { v.removeAttribute('src'); v.load(); } catch (e) { } done(s0); };
      v.onerror = function () { done(''); }; setTimeout(function () { done(''); }, 8000);
    });
  }
  function trayAdd(m, files, quiet) {
    var items = files.map(function (f) { return {id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), blob: f, thumb: ''}; });
    TRAY[m] = items.concat(TRAY[m]);
    while (TRAY[m].length > TRAY_MAX[m]) { var o = TRAY[m].pop(); if (o.url) try { URL.revokeObjectURL(o.url); } catch (e) { } }
    trayUse(m, items[0].id, quiet);
    return Promise.all(items.map(function (x) { return thumbOf(m, x.blob).then(function (u) { x.thumb = u; }); })).then(function () { trayKeep(m); paint(); });
  }
  function trayUse(m, id, quiet) {
    var x = TRAY[m].filter(function (y) { return y.id === id; })[0]; if (!x || RT.rec || RT.take || RT.review || RT.busy) return;
    /* the one in use, tapped again: back to the camera (it stays in the tray) */
    if (!quiet && m === 'photo' && RT.stillId === id && !RT.stillOff) { RT.stillOff = true; if (!RT.stream) startCam(true); return paint(); }
    if (!quiet && m === 'broll' && RT.clip && RT.clipId === id) { dropClip(true); RT.clipId = ''; RT.clipSel = ''; keptPut('sel.broll', ''); if (!RT.stream) startCam(true); return paint(); }
    keptPut('sel.' + m, id);
    if (m === 'photo') { RT.still = urlOf(x); RT.stillId = id; RT.stillOff = false; }
    else { useClip(x); RT.clipSel = id; }
    paint();
  }
  function useClip(x) { pickClip(x.blob); RT.clipId = x.id; }
  function trayDrop(m, id) {
    var i = -1; TRAY[m].forEach(function (y, k) { if (y.id === id) i = k; }); if (i < 0) return;
    var x = TRAY[m].splice(i, 1)[0];
    if (m === 'photo' && RT.stillId === id) { RT.still = ''; RT.stillId = ''; var nx = TRAY.photo[Math.min(i, TRAY.photo.length - 1)]; if (nx) { RT.still = urlOf(nx); RT.stillId = nx.id; keptPut('sel.photo', nx.id); } }
    if (m === 'broll' && RT.clipId === id) { dropClip(true); RT.clipId = ''; }
    if (m === 'broll' && RT.clipSel === id) { RT.clipSel = ''; keptPut('sel.broll', ''); }
    if (x.url) setTimeout(function () { try { URL.revokeObjectURL(x.url); } catch (e) { } }, 1000);
    trayKeep(m); paint();
  }
  function paintTray(m, off) {
    var el = $('cmTray'); if (!el) return;
    var l = m === 'photo' || m === 'broll' ? TRAY[m] : [], on = m === 'photo' ? (RT.stillOff ? '' : RT.stillId) : RT.clip ? RT.clipId : '';
    el.hidden = off || !l.length; if (el.hidden) { if (el.dataset.k) { el.innerHTML = ''; el.dataset.k = ''; } return; }
    var key = m + '|' + on + '|' + l.map(function (x) { return x.id + (x.thumb ? '1' : '0'); }).join(',');
    if (el.dataset.k === key) return; el.dataset.k = key;
    el.setAttribute('aria-label', t(m === 'photo' ? 'trayP' : 'trayB'));
    el.innerHTML = '<button type="button" class="cm-ti cm-tadd" data-cm="gallery" aria-label="' + esc(t('trayAdd')) + '">+</button>' + l.map(function (x, k) {
      var sel = x.id === on;
      return '<span class="cm-tw' + (sel ? ' is-on' : '') + '"><button type="button" class="cm-ti' + (sel ? ' is-on' : '') + '" data-cm="tray" data-i="' + x.id + '" aria-pressed="' + sel + '" aria-label="' + esc(t('trayN', {n: k + 1})) + '"' + (x.thumb ? ' style="background-image:url(' + x.thumb + ')"' : '') + '></button>' +
        (sel ? '<button type="button" class="cm-tdel" data-cm="trayx" data-i="' + x.id + '" aria-label="' + esc(t('trayX')) + '">×</button>' : '') + '</span>';
    }).join('');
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
  function dropClip(quiet) { var c = RT.clip; if (!c) return; RT.clip = null; RT.clipId = ''; try { CLIPV.pause(); CLIPV.removeAttribute('src'); CLIPV.load(); } catch (e) { } try { URL.revokeObjectURL(c.url); } catch (e) { } if (!quiet) paint(); }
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
    renderTo({url: c.url, mir: c.mir, ranges: [{s: c.start, e: Math.min(c.dur || c.start + c.sec, c.start + c.sec)}], w: 1080, h: 1920, fit: true, bits: 12e6, sound: false, v: unlocked, draw: function (x, w, h) { drawOver916(ST.text)(x, ST.text, w, h); }, onP: busy})
      .then(function (b) { busy(-1); openReview({kind: 'video', blob: b, url: URL.createObjectURL(b)}); }, function () { busy(-1); hint(t('madeFail')); });
  }
  /* a filmed B-roll: no sound, the whole take (at most 15 s) with the text */
  function openBrollTake(tk) {
    var url = URL.createObjectURL(tk.blob), v = prime(url, true); busy(0);
    /* 16 Dec 2026: what the camera showed, the 9:16 cut (renderTo without fit: the picture covers) */
    var go = function (dur) { renderTo({url: url, mir: tk.mir, ranges: [{s: 0, e: dur}], w: 1080, h: 1920, fit: !!tk.out, bits: 12e6, sound: false, v: v, draw: function (x, w, h) { drawOver916(ST.text)(x, ST.text, w, h); }, onP: busy})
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
        if (o.fit) fitBlur(x, v, o.w, o.h, o.mir, 0, 0, cr ? {x: cr.x * f, y: cr.y * f, w: cr.w * f, h: cr.h * f} : null);
        else if (cr) { x.save(); if (o.mir) { x.translate(o.w, 0); x.scale(-1, 1); } x.drawImage(v, cr.x * f, cr.y * f, cr.w * f, cr.h * f, 0, 0, o.w, o.h); x.restore(); } else cover(x, v, o.w, o.h, o.mir);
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
  function closeReview(fromPop) { var r = RT.review; if (!r) return; RT.review = null; $('cmReview').innerHTML = ''; try { URL.revokeObjectURL(r.url); } catch (e) { } if (!fromPop) dropStep(); paint(); viewBack(); if (ST.mode === 'photo' && RT.still) { /* keep the picked photo for another try */ } }
  function reviewOut(post, b) {
    var r = RT.review; if (!r) return;
    var ext = r.kind === 'photo' ? 'jpg' : /mp4/.test(r.blob.type) ? 'mp4' : 'webm';
    var f = new File([r.blob], 'lowispike-' + (r.kind === 'photo' ? 'photo' : 'broll') + '-' + Date.now().toString(36) + '.' + ext, {type: r.blob.type || (r.kind === 'photo' ? 'image/jpeg' : 'video/mp4')});
    share([f], post).then(function (ok) { if (ok) { hint(t('shared')); if (ST.text && W.StudioAcc) W.StudioAcc.win(ST.text, 'spoken'); madeKeep(r, r.kind === 'photo' ? 'photo' : 'broll', $('cmReview').querySelector('.cm-rv'), false); } });
    void b;
  }
  /* 16 Dec 2026 (creator space, studio/space.js): a video or photo that was saved or posted leaves a small note on this phone
     (IndexedDB lowi-studio-cam 'made': a 180x320 picture, the text, the mode, the time; the newest 60), once per take, so the
     Studio tab can show what was made. The file itself still only goes to the phone (nothing new is stored of it). */
  var MADE_MAX = 60;
  function madeKeep(own, kind, el, mir) {
    if (!own || own.made) return Promise.resolve(); own.made = 1;
    var o = {id: 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), ts: Date.now(), kind: kind, text: String(ST.text || '').slice(0, 300), thumb: ''};
    try { if (el && (el.videoWidth || el.naturalWidth)) { var cv = D.createElement('canvas'); cv.width = 180; cv.height = 320; cover(cv.getContext('2d'), el, 180, 320, !!mir); o.thumb = cv.toDataURL('image/jpeg', 0.7); } } catch (e) { o.thumb = ''; }
    return keptGet('made').then(function (l) { return keptPut('made', [o].concat(Array.isArray(l) ? l : []).slice(0, MADE_MAX)); }).catch(function () { });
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
    if (EL) EL.classList.toggle('is-widetake', w / h > 0.76);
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
      tracks: o.tracks && LY.hasTrack(o.tracks) ? o.tracks : null, lay: null, words: [], an: null, mk: null, man: {cut: [], keep: []}, cuts: [], sp: null, st: 'ok', p: 0,
      dual: !!o.dual && dualOK(), page: 'tt', txt: ST.ttx !== false, outs: {}, bad: {}, note: '', job: null, want: '', big: false, picked: !!o.picked, out: !!o.out, snd: true, blocked: false};
    CLIPV.src = url; CLIPV.loop = false; CLIPV.classList.toggle('mir', tk.mir); CLIPV.muted = false; EL.classList.toggle('is-pickedtake', tk.picked);
    playTake();
    pushStep(); paintAfter(); paint();
    if (tk.tracks) LY.prepare(tk.tracks, {camW: camOf(tk).w, camH: camOf(tk).h, mir: tk.mir, dur: tk.dur}).then(function (ok) { if (RT.take === tk) tk.lay = LY.hasTrack(ok) ? ok : null; });
    /* 13 Dec 2026 (Emmanuel: "let's take out the AI edit ... it messes up the audio, the lip sync ... Let's just dual record"): the take is
       kept whole, nothing is cut or read; its videos start being made at once, so Save is quick */
    durOf(url, tk.dur).then(function (d) { if (RT.take !== tk) return; tk.dur = d; paintAfter(); schedPre(tk); });
    if (tk.dual && ST.pgSeen < 2) { ST.pgSeen++; keep(); setTimeout(function () { if (RT.take === tk && tk.page === 'tt') hint(t('pagesHint'), 3600); }, 900); }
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
    $('cmAfter').innerHTML = ''; EL.classList.remove('is-pickedtake'); if (!fromPop) dropStep(); paint();
    viewBack();   /* 16 Dec 2026: the camera after a take is the camera before it */
    /* the microphone again for the next take (it was let go so this one could play loud) */
    if (ST.mode === 'talk' && RT.stream && !micTrack()) addMic();
  }
  /* the stretches a take keeps: all of it (13 Dec 2026: no cuts any more) */
  function ranges(tk) { return CC.ranges(tk.cuts, tk.dur); }
  function kept(tk) { return ranges(tk).reduce(function (a, r) { return a + r.e - r.s; }, 0); }
  /* something a finished video depends on changed (the text switch, the YouTube band): that one is made again */
  function changed(tk, id) {
    if (tk.job && (!id || tk.job.id === id || tk.job.also === id)) stopJob(tk);
    if (id) delete tk.outs[id]; else tk.outs = {};
    if (!id || tk.want === id || tk.want === 'both') tk.want = '';
    tk.note = ''; if (RT.take === tk) schedPre(tk);
  }
  function stopJob(tk) {
    var j = tk.job; if (!j) return; j.dead = true; tk.job = null;
    try { if (j.ac) j.ac.close(); } catch (e) { }
    if (tk.held) { tk.held = false; if (RT.take === tk) playTake(); }
  }

  /* 14 Dec 2026 (Emmanuel: "swipe to the right and then you see your YouTube video ... If we have to save each video separately, then we
     will do that ... The text on screen is only on the TikTok format ... text on or text off"): after a take two pages, TikTok and
     YouTube (tap the tab or swipe); each has its own Save and Post. TikTok has Text on / off; YouTube is raw, and dragging its picture
     up or down chooses the part. Retake and Save the original stay below. */
  function idOf(pg) { return pg === 'yt' ? 'youtube' : 'tiktok'; }
  function setPage(pg) {
    var tk = RT.take; if (!tk || (pg !== 'tt' && pg !== 'yt') || tk.page === pg) return;
    if (pg === 'yt' && !dualOK()) { hint(t('noDual')); return; }
    tk.page = pg; paintAfter(); paint();
    if (!tk.job) schedPre(tk);
  }
  function paintAfter() {
    var tk = RT.take, el = $('cmAfter'); if (!tk || !el) return;
    var id = idOf(tk.page), j = tk.job, all = tk.want === 'both', mine = !!j && (j.id === id || j.also === id || all), making = mine && (!j.pre || tk.want === id || all), ready = !!readyOut(tk, id);
    var pgs = dualOK() ? '<div class="cm-pages" role="tablist" aria-label="' + esc(t('pageA')) + '">' + [['tt', 'tiktok'], ['yt', 'youtube']].map(function (x) { var on = tk.page === x[0]; return '<button type="button" role="tab" class="cm-pg' + (on ? ' is-on' : '') + '" data-cm="page" data-v="' + x[0] + '" aria-selected="' + on + '">' + esc(t(x[1])) + '</button>'; }).join('') + '</div>' : '<b class="cm-ah">' + esc(t('auto')) + '</b>';
    var tool = tk.page === 'tt' ? '<button type="button" class="cm-chip cm-ttx' + (tk.txt ? ' is-on' : '') + '" data-cm="ttx" aria-pressed="' + tk.txt + '" aria-label="' + esc(t('ttA')) + '">' + esc(t(tk.txt ? 'ttOn' : 'ttOff')) + '</button>' : '<small class="cm-ytn">' + esc(t('ytDrag')) + '</small>';
    var lab = function (post) { if (tk.dual && !post) return t(all && allReady(tk) ? 'ready' : 'both'); return ready && tk.want === id ? t(post ? 'postNow' : 'ready') : t(post ? 'post' : 'save'); };
    var jobS = mine ? t(making ? 'making' : 'getting', {p: Math.round(j.p || 0)}) : (tk.dual ? allReady(tk) : ready) ? t('isReady') : '';
    el.innerHTML = '<div class="cm-agrab" aria-hidden="true"></div><header class="cm-ahead">' + pgs + '<span class="cm-adur">' + clock(tk.dur * 1000) + '</span></header>' +
      '<div class="cm-arow">' + tool + '</div>' +
      '<p class="cm-ajob" id="cmJob" role="status"' + (jobS ? '' : ' hidden') + '><span>' + esc(jobS) + '</span>' + (mine ? '<i class="cm-bar"><b style="width:' + Math.round(j.p || 0) + '%"></b></i>' : '') + '</p>' +
      '<div class="cm-acts cm-acts2"><button type="button" class="cm-btn" data-cm="tsave"' + (making ? ' disabled' : '') + '>' + ic('down') + esc(lab(false)) + '</button><button type="button" class="cm-btn is-gold" data-cm="tpost"' + (making ? ' disabled' : '') + '>' + esc(lab(true)) + '</button></div>' +
      '<div class="cm-links"><button type="button" class="cm-link" data-cm="retake">' + esc(t('retake')) + '</button>' + (tk.picked ? '' : '<button type="button" class="cm-link" data-cm="traw" aria-label="' + esc(t('rawA')) + '">' + esc(t('raw')) + '</button>') + '</div>';
    EL.classList.toggle('is-notext', tk.page === 'tt' && !tk.txt);
    geom();
  }
  /* the numbers of a running job, without building the sheet again (a finger may be on it) */
  function paintJob(tk) {
    var el = $('cmAfter'), j = tk.job; if (!el || !j || RT.take !== tk || j.id !== idOf(tk.page) && j.also !== idOf(tk.page) && tk.want !== 'both') return;
    var s = el.querySelector('#cmJob span'), b = el.querySelector('#cmJob b'); if (!s || !b) return paintAfter();
    s.textContent = t(j.pre && tk.want !== idOf(tk.page) && tk.want !== 'both' ? 'getting' : 'making', {p: Math.round(j.p)}); b.style.width = Math.round(j.p) + '%';
  }
  /* the preview plays only what stays */
  function takeLoop() {
    var tk = RT.take; if (!tk) return; var tm = CLIPV.currentTime, rs = ranges(tk);
    for (var i = 0; i < rs.length; i++) { if (tm < rs[i].s - 0.05) { CLIPV.currentTime = rs[i].s; return; } if (tm < rs[i].e) return; }
    CLIPV.currentTime = rs[0].s; if (CLIPV.paused && !tk.job) playTake();
  }

  /* ---------- the finished videos: TikTok 9:16 and YouTube 16:9, both cut from the one take, each made on its own ---------- */
  /* 14 Dec 2026 ("the video quality needs to be the highest quality"): as big as the take allows, never blown up beyond it:
     TikTok 1440 x 2560 when the take is 1440 wide or more (the iPhone's bigger picture), else 1080 x 1920; it holds the take's whole
     upright picture (13 Dec 2026: no zooming in; a square or wide take gives its upright 3:4 middle, as the normal camera sees it).
     YouTube 1920 x 1080 (2560 x 1440 from a band 2400 wide or more): the band, raw. A long take gets fewer bits, so the phone can hold it. */
  function outFor(tk, id) {
    var c0 = camOf(tk), fw = tk.fw || c0.w, fh = tk.fh || c0.h, dur = Math.max(1, tk.dur || 30);
    var cap = function (b) { return Math.round(Math.min(b, Math.max(6e6, 1.6e9 / dur))); };
    if (id === 'youtube') { var c = bandOf(fw, fh, tk.hy), big = c.w >= 2400; return {id: id, w: big ? 2560 : 1920, h: big ? 1440 : 1080, bitrate: cap(big ? 24e6 : 16e6), crop: c, text: false}; }
    var up = fw / fh > 0.76 ? LY.box(fw, fh, 3 / 4) : null, pw = up ? up.w : fw, ph = up ? up.h : fh, hi = pw >= 1440 && ph >= 1920;
    /* 16 Dec 2026 (owner: "the TikTok format needs to be ..."): a take filmed here is saved as the screen showed it: the 9:16 cut
       of the picture (its whole height, the middle of its width), in its own pixels: 1080 x 1920 from 1440 x 1920, 1440 x 2560
       from 1920 x 2560, no bars, nothing scaled. A video picked from the phone keeps its whole picture (fitted, as before). */
    /* 31 Dec 2026: filmed with "Zoom out": the camera's whole picture, the room above and below it the same picture, soft */
    if (tk.out && !tk.picked) { var hiO = fw >= 1440 && fh >= 1920; return {id: 'tiktok', w: hiO ? 1440 : 1080, h: hiO ? 2560 : 1920, bitrate: cap(hiO ? 20e6 : 14e6), fit: true, crop: null, text: !!tk.txt}; }
    if (!tk.picked) { var c9 = CC.cut916(fw, fh), hi9 = c9.w >= 1440 && c9.h >= 2560; return {id: 'tiktok', w: hi9 ? 1440 : 1080, h: hi9 ? 2560 : 1920, bitrate: cap(hi9 ? 20e6 : 14e6), fit: false, crop: c9, text: !!tk.txt}; }
    return {id: 'tiktok', w: hi ? 1440 : 1080, h: hi ? 2560 : 1920, bitrate: cap(hi ? 20e6 : 14e6), fit: true, crop: up, text: !!tk.txt};
  }
  /* filmed with Dual: both videos belong to one Save */
  function idsOf(tk) { if (!tk.dual) return [idOf(tk.page)]; var l = ['tiktok', 'youtube'], ok = l.filter(function (id) { return tk.bad[id] !== keyOf(tk, id); }); return ok.length ? ok : l; }
  function allReady(tk) { return idsOf(tk).every(function (id) { return readyOut(tk, id); }); }
  function keyOf(tk, id) { return id === 'youtube' ? 'yt|' + Number(tk.hy).toFixed(4) : 'tt|' + (tk.txt ? [ST.text, ST.look, ST.color].join('|') : '-'); }
  function readyOut(tk, id) { var o = tk.outs[id]; return o && o.key === keyOf(tk, id) ? o : null; }
  function fileOf(id, blob) { var ty = blob.type || 'video/mp4'; return new File([blob], 'lowispike-' + id + '-' + Date.now().toString(36) + '.' + (/mp4/.test(ty) ? 'mp4' : 'webm'), {type: ty}); }
  /* Save / Post of the page that shows. Made already: the phone's share sheet opens at once (a phone opens it only right after a tap).
     Else it is made now (first), and the next tap shares it. Posting the YouTube video copies the hook for its title. */
  function takeOut(post) {
    if (RT.take && RT.take.dual && !post) return takeBoth();
    var tk = RT.take; if (!tk) return; var id = idOf(tk.page), o = readyOut(tk, id);
    if (o) {
      var cp = post && id === 'youtube' && copyHook();
      return share([o.file], post).then(function (ok) { if (ok) { hint(t(cp ? 'ytCopied' : 'shared'), cp ? 4200 : 2600); if (ST.text && W.StudioAcc) W.StudioAcc.win(ST.text, 'spoken'); madeKeep(tk, 'talk', CLIPV, tk.mir); } });
    }
    tk.want = id;
    if (tk.job) { if (tk.job.id === id || tk.job.also === id || !tk.job.pre) return paintAfter(); stopJob(tk); }
    clearTimeout(PRE_T); makeOut(tk, id, false);
  }
  /* 31 Dec 2026: one Save for the TikTok and the YouTube video of a take: the phone's own sheet gets both files at once */
  function takeBoth() {
    var tk = RT.take, ids = idsOf(tk), miss = ids.filter(function (id) { return !readyOut(tk, id); });
    if (!miss.length) return share(ids.map(function (id) { return readyOut(tk, id).file; }), false).then(function (ok) { if (ok) { hint(t(ids.length > 1 ? 'bothOk' : 'shared')); if (ST.text && tk.txt && W.StudioAcc) W.StudioAcc.win(ST.text, 'spoken'); madeKeep(tk, 'talk', CLIPV, tk.mir); } });
    tk.want = 'both'; if (tk.job) return paintAfter(); clearTimeout(PRE_T); makeOut(tk, miss[0], false);
  }
  function copyHook() { var s = String(ST.text || '').trim(), c = W.navigator.clipboard; if (!s || !c || !c.writeText) return false; try { var p = c.writeText(s); if (p && p.catch) p.catch(function () { }); return true; } catch (e) { return false; } }
  function rawOut() {
    var tk = RT.take; if (!tk) return; var ty = tk.blob.type || 'video/mp4';
    share([new File([tk.blob], 'lowispike-original-' + Date.now().toString(36) + '.' + (/webm/.test(ty) ? 'webm' : /quicktime/.test(ty) ? 'mov' : 'mp4'), {type: ty})], false).then(function (ok) { if (ok) hint(t('shared')); });
  }
  /* with the exact maker the videos are made while the creator watches the take: the page that shows first, then the other one (the
     YouTube one only when the take was filmed with Dual or its page was opened), so Save opens the share sheet with one tap */
  var PRE_T = 0;
  function nextOut(tk) {
    var order = tk.page === 'yt' ? ['youtube', 'tiktok'] : ['tiktok', 'youtube'];
    return order.filter(function (id) { return (id === 'tiktok' || tk.dual || tk.page === 'yt') && !readyOut(tk, id) && tk.bad[id] !== keyOf(tk, id); })[0] || '';
  }
  function schedPre(tk) {
    clearTimeout(PRE_T);
    if (!preOK()) return;
    PRE_T = setTimeout(function () { if (RT.take !== tk || tk.job || D.hidden) return; var id = nextOut(tk); if (id) makeOut(tk, id, true); }, 900);
  }
  /* spoken.js makes a video frame by frame from the file itself (WebCodecs), which needs no tap and no playing */
  function preOK() { var SP = W.StudioSpoken; return !!(SP && SP._bake && W.VideoDecoder && W.VideoEncoder && W.VideoFrame && W.EncodedVideoChunk); }
  /* pre: started by itself (no tap led here, so nothing that needs the take's sound to play can run).
     13 Dec 2026 (Emmanuel: "the video stutters ... the voice is not in sync ... Let's just dual record"): made the exact way
     (studio/spoken.js bake: every picture of the take decoded and drawn once, at its own time, its sound copied as it is), the whole
     take. Only where a phone cannot do that, the take plays into a canvas that a recorder films (renderTo). */
  function makeOut(tk, id, pre) {
    if (tk.job) return;
    var SP = W.StudioSpoken, text = ST.text, look = ST.look, color = ST.color;
    var job = tk.job = {id: id, dead: false, pre: !!pre, p: 0, ac: null, vs: []};
    var isDead = function () { return job.dead; };
    var prog = function (p) { if (job.dead) return; job.p = Math.max(0, Math.min(99, p || 0)); paintJob(tk); };
    /* 31 Dec 2026: the text is the same on every picture: drawn once (its shadow is slow), then laid on as one image */
    var lay = null, hook = function (x, w, h) {
      if (!lay || lay.width !== w || lay.height !== h) { lay = D.createElement('canvas'); lay.width = w; lay.height = h; drawHook(lay.getContext('2d'), w, h, {text: text, look: look, color: color, cx: 0.5, cy: TY, fs: SIZE * w / 390}); }
      x.drawImage(lay, 0, 0);
    };
    if (!pre) {
      /* inside the tap: where the exact way is missing, the video element and the sound context the slower way needs (an iPhone lets
         sound play only from a tap) */
      if (!preOK()) { job.vs.push(prime(tk.url, false)); try { var AC = W.AudioContext || W.webkitAudioContext; if (AC) { job.ac = new AC(); if (job.ac.resume) { var pr = job.ac.resume(); if (pr && pr.catch) pr.catch(function () { }); } } } catch (e) { job.ac = null; } }
      tk.held = !CLIPV.paused; try { CLIPV.pause(); } catch (e) { }   /* the phone works on the video, not on playing the take */
    }
    var key = '';
    var one = function () {
      var o = outFor(tk, id), rs = [{s: 0, e: tk.dur}], draw = o.text ? hook : function () { };
      key = keyOf(tk, id);
      /* the other video of a Dual take comes out of the same reading of the take */
      var oid = id === 'tiktok' ? 'youtube' : 'tiktok', more = null; if (tk.dual && !readyOut(tk, oid) && tk.bad[oid] !== keyOf(tk, oid)) { var o2 = outFor(tk, oid), key2 = keyOf(tk, oid);
        more = {size: {w: o2.w, h: o2.h}, bits: o2.bitrate, fit: !!o2.fit, crop: o2.crop || null, text: o2.text ? text : '', pos: {x: 0.5, y: TY, s: SIZE, draw: function (x, s, w, h) { if (o2.text) hook(x, w, h); }}, got: function (b) { if (!job.dead && RT.take === tk && b && b.size) tk.outs[oid] = {file: fileOf(oid, b), key: key2}; }}; job.also = oid; }
      var slow = function () { if (pre) return Promise.reject(new Error('tap')); return renderTo({url: tk.url, mir: tk.mir, ranges: rs, w: o.w, h: o.h, fit: !!o.fit, crop: o.crop, k: 1, sound: true, ac: job.ac, v: job.vs.shift(), bits: o.bitrate, dead: isDead, draw: function (x, w, h) { draw(x, w, h); }, onP: prog}); };
      if (!(SP && SP._bake)) return slow();
      return SP._bake({blob: tk.blob, url: tk.url, mir: tk.mir, ms: tk.ms, text: o.text ? text : '', dead: isDead, fit: !!o.fit, crop: o.crop || null, size: {w: o.w, h: o.h}, bits: o.bitrate, more: more, pos: {x: 0.5, y: TY, s: SIZE, draw: function (x, s, w, h) { draw(x, w, h); }}}, rs, prog, pre)
        .catch(function (e) { var m = String(e && e.message || ''); if (job.dead || m === 'cancel' || m === 'tap') throw e; return slow(); });
    };
    var fin = function (blob) {
      job.vs.forEach(function (v) { try { v.pause(); v.removeAttribute('src'); v.load(); } catch (e) { } });
      if (tk.job !== job) return;   /* cancelled: something changed meanwhile */
      tk.job = null; try { if (job.ac) job.ac.close(); } catch (e) { }
      if (RT.take !== tk) return;
      if (blob && blob.size) tk.outs[id] = {file: fileOf(id, blob), key: key};
      else { tk.bad[id] = key || keyOf(tk, id); if (!pre || tk.want === id || tk.want === 'both') hint(t('failRaw'), 5200); if (tk.want === id || !idsOf(tk).some(function (i) { return tk.bad[i] !== keyOf(tk, i); })) tk.want = ''; }
      if (tk.held) { tk.held = false; playTake(); }
      paintAfter(); schedPre(tk);
    };
    paintAfter();
    sized(tk).then(function () { if (job.dead) throw new Error('cancel'); return one(); }).then(function (b) { if (job.dead) throw new Error('cancel'); fin(b); }, function () { fin(null); });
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
    return {mode: ST.mode, text: ST.text, look: ST.look, color: ST.color, dual: dualOn(), stk: Object.assign({}, ST.stk), cam: !!RT.stream, camW: CAM.w, camH: CAM.h, wideFrame: !!RT.sq, out: isOut(), q: CAM.w ? CC.tierOf(CAM.w, CAM.h) : '', mic: !!at, level: RT.lv, hy: ST.hy, cut: Object.assign({}, ST.cut),
      rec: RT.rec ? {bits: RT.rec.bits, mic: RT.rec.mic, dual: RT.rec.dual} : null,
      take: tk ? {st: tk.st, words: tk.words.length, cuts: tk.cuts.length, kept: kept(tk), dur: tk.dur, page: tk.page, txt: tk.txt, dual: tk.dual, hy: tk.hy, cam: tk.cam, file: tk.fw ? {w: tk.fw, h: tk.fh, k: tk.k} : null, sound: tk.sp ? tk.sp.kind : '', snd: tk.snd && !tk.blocked, muted: CLIPV.muted, outs: ['tiktok', 'youtube'].map(function (id) { var o = readyOut(tk, id); return o ? {id: id, size: o.file.size, type: o.file.type, name: o.file.name} : null; }).filter(Boolean), want: tk.want, job: tk.job ? {id: tk.job.id, pre: tk.job.pre, p: tk.job.p} : null, note: tk.note} : null,
      review: RT.review ? RT.review.kind : '', edit: RT.edit, pageScale: pageScale(), framed: !!(EL && EL.classList.contains('is-framed'))};
  };
  API.info = camInfo;   /* 16 Dec 2026: what the camera really gives (size, zoom, what is saved) */
  /* from the page of the stack: this text, else the next one */
  API.take = function (s) { if (s) useText(s); else newText(); paintStack(); };
  API.setText = function (s) { ST.text = String(s || ''); keep(); paint(); };
  API._draw = {hook: drawHook, over916: drawOver916, ranges: ranges};
  API._made = function () { var tk = RT.take; if (!tk) return []; return ['tiktok', 'youtube'].map(function (id) { var o = readyOut(tk, id); return o && o.file; }).filter(Boolean); };
  API._out = function (id) { var tk = RT.take; return tk ? outFor(tk, id) : null; };
  API._page = function (pg) { setPage(pg); };
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', mount); else setTimeout(mount, 0);
})(window, document);
