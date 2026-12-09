/* LOWiSPIKE Studio > Profile > Spoken (30 Nov 2026). Emmanuel, with Davi's talking videos (a man in his car, one viral line on top):
   "for the people who do the spoken videos ... we click on spoken, and we immediately see text on screen. Perfectly already placed. With
   the thumbnail that the user already uploaded of themselves ... every day I basically see how my video would look like ... on my
   profile, just like Davi's account ... I like a text on screen ... I click on it ... our own camera opens, which the text doesn't
   disappear ... a microphone button ... reads the text on screen to me, so I can memorize it ... press on it and it records, and when I
   remove my thumb it stops ... or I can just long press ... save the video ... the best quality ... with the text on screen on it ...
   see the transcript of my own video and edit based on the transcript ... auto cut pauses or auto cut filler words ... the person can
   just record ... and yap ... you would direct the yapping and cut it to ... a nice 61-second video ... after they've recorded it, they
   can just swipe to the next one ... kick out like 6 videos ... a button to press new text on screen".
   The parts:
   - Grid: the account's texts on screen over the person's own photo (9:16, the place they film in), like a profile of finished videos.
     "✨ New texts" writes new ones (studio-ai "spoken": in the creator's voice and in the exact shape of the viral examples: the account's
     inspo and its own viral videos), "＋" lets them write one. The photo is kept on this phone only (IndexedDB lowi-spoken).
   - Recorder: our own camera, the text stays on top. Tap the round button: it records until the next tap; hold it: it records while held.
     Pauses are free (one video). The speaker reads the text aloud (never while recording). Swipe left / right for the next text.
     The camera itself is recorded with the microphone; the text is burned in when the video is made for saving (see "the recorder").
   - Review: play it back, Save (the phone's share sheet / download), Edit, Next text, Retake.
   - Edit (like Descript): the phone finds every pause itself (the sound's loudness, 20 ms steps), the words come from studio-ai
     "transcribe" (one part of at most ~60 s at a time), each spoken piece is a tap-to-cut chip. Cut pauses, Cut fillers,
     "✨ ~61 s" (studio-ai "edit" picks and orders the pieces; it never adds words), Preview, Save the cut video.
   Nothing is uploaded except the sound for the transcript; videos stay on the phone. */
(function () {
  'use strict';
  var S = window.STUDIO; if (!S || window.StudioSpoken) return;
  var W = window, D = document, esc = S.esc, L = S.L;
  var T = {
    photo: ['Your photo', 'Dein Foto', 'Tu foto'], aiPhoto: ['✨ AI photo', '✨ KI-Foto', '✨ Foto IA'], photoAdd: ['Add a photo of you the way you film (car, desk). It shows under every text.', 'Füg ein Foto von dir hinzu, so wie du filmst (Auto, Schreibtisch). Es liegt unter jedem Text.', 'Añade una foto tuya como grabas (coche, escritorio). Sale debajo de cada texto.'],
    photoBtn: ['Choose a photo', 'Foto wählen', 'Elegir foto'], newT: ['✨ New texts', '✨ Neue Texte', '✨ Textos nuevos'], write: ['＋ Write', '＋ Schreiben', '＋ Escribir'], writing: ['Writing…', 'Schreibe…', 'Escribiendo…'],
    /* 1 Dec 2026 (Emmanuel: "Spoken ... should work like Clips ... thumbnails on the phone instead of B-rolls ... up to nine videos ... these
       stay ... I click on it ... the ones I want new text ... the one I haven't clicked on doesn't change") */
    thumbs: ['Your thumbnails', 'Deine Thumbnails', 'Tus miniaturas'], addThumb: ['Add thumbnail', 'Thumbnail hinzufügen', 'Añadir miniatura'], delThumb: ['Delete this thumbnail?', 'Dieses Thumbnail löschen?', '¿Borrar esta miniatura?'],
    tick: ['Pick for ✨ New texts', 'Für ✨ Neue Texte wählen', 'Elegir para ✨ Textos nuevos'], reOne: ['New text for this one', 'Neuer Text für diesen', 'Texto nuevo para este'], noText: ['No text yet', 'Noch kein Text', 'Sin texto aún'],
    full: ['All nine places are taken. Tick the video this text should replace.', 'Alle neun Plätze sind belegt. Hake das Video an, das dieser Text ersetzen soll.', 'Los nueve lugares están ocupados. Marca el vídeo que este texto debe reemplazar.'], pickNote: ['✨ New texts changes only the ticked videos (and fills empty ones). Unticked ones keep their text.', '✨ Neue Texte ändert nur die angehakten Videos (und füllt leere). Nicht angehakte behalten ihren Text.', '✨ Textos nuevos cambia solo los vídeos marcados (y rellena los vacíos). Los no marcados conservan su texto.'],
    empty: ['No texts yet. Tap ✨ New texts: they are written in your style, from your inspo and your own viral videos.', 'Noch keine Texte. Tipp auf ✨ Neue Texte: sie werden in deinem Stil geschrieben, aus deiner Inspo und deinen eigenen viralen Videos.', 'Aún no hay textos. Toca ✨ Textos nuevos: se escriben en tu estilo, con tu inspo y tus vídeos virales.'],
    viral: ['Your viral videos', 'Deine viralen Videos', 'Tus vídeos virales'], viralSub: ['Paste links of videos that went viral (yours or ones to copy), one per line. Their text on screen teaches the AI your style.', 'Füg Links von Videos ein, die viral gingen (deine oder welche zum Nachmachen), einer pro Zeile. Ihr Text bringt der KI deinen Stil bei.', 'Pega enlaces de vídeos virales (tuyos o para copiar), uno por línea. Su texto enseña tu estilo a la IA.'],
    viralGo: ['Read them', 'Einlesen', 'Leer'], viralN: ['{n} videos learned', '{n} Videos gelernt', '{n} vídeos aprendidos'], reading: ['Reading {a} of {b}…', 'Lese {a} von {b}…', 'Leyendo {a} de {b}…'],
    del: ['Delete', 'Löschen', 'Borrar'], done: ['Done', 'Fertig', 'Listo'], cancel: ['Cancel', 'Abbrechen', 'Cancelar'], save: ['Save', 'Speichern', 'Guardar'],
    camNo: ['The camera did not open. Allow camera and microphone for this app.', 'Die Kamera ging nicht auf. Erlaube Kamera und Mikrofon für diese App.', 'La cámara no se abrió. Permite cámara y micrófono.'],
    moveHint: ['Drag the text where it does not cover your face. A− / A+ or two fingers change its size.', 'Zieh den Text dorthin, wo er dein Gesicht nicht verdeckt. A− / A+ oder zwei Finger ändern die Größe.', 'Arrastra el texto donde no tape tu cara. A− / A+ o dos dedos cambian el tamaño.'],
    smaller: ['Smaller text', 'Kleinerer Text', 'Texto más pequeño'], bigger: ['Bigger text', 'Größerer Text', 'Texto más grande'],
    camWhy: ['The camera did not open ({e}). On iPhone: Settings > Safari > Camera and Microphone > Allow, then open the app again.', 'Die Kamera ging nicht auf ({e}). Auf dem iPhone: Einstellungen > Safari > Kamera und Mikrofon > Erlauben, dann die App neu öffnen.', 'La cámara no se abrió ({e}). En iPhone: Ajustes > Safari > Cámara y Micrófono > Permitir, y abre la app otra vez.'],
    noMic: ['The microphone is blocked, so this video has no sound. Allow the microphone to record your voice.', 'Das Mikrofon ist gesperrt, dieses Video hat keinen Ton. Erlaube das Mikrofon, damit deine Stimme drauf ist.', 'El micrófono está bloqueado, este vídeo no tendrá sonido. Permite el micrófono para grabar tu voz.'],
    tapHold: ['Tap to record, tap to pause. Or hold.', 'Tippen: aufnehmen, tippen: Pause. Oder halten.', 'Toca para grabar y pausar. O mantén.'],
    read: ['Read it to me', 'Vorlesen', 'Léemelo'], flip: ['Flip camera', 'Kamera drehen', 'Girar cámara'], asPhoto: ['Use as my photo', 'Als mein Foto', 'Usar como foto'], photoSet: ['Photo saved', 'Foto gespeichert', 'Foto guardada'],
    finish: ['Done ✓', 'Fertig ✓', 'Listo ✓'], retake: ['Retake', 'Neu aufnehmen', 'Repetir'], next: ['Next text ›', 'Nächster Text ›', 'Siguiente ›'], edit: ['✂︎ Edit', '✂︎ Schneiden', '✂︎ Editar'],
    saveV: ['Save video', 'Video speichern', 'Guardar vídeo'], saved: ['Saved ✓', 'Gespeichert ✓', 'Guardado ✓'], noRec: ['This phone cannot record here.', 'Dieses Handy kann hier nicht aufnehmen.', 'Este móvil no puede grabar aquí.'],
    listen: ['Finding the pauses…', 'Suche die Pausen…', 'Buscando las pausas…'], tx: ['Writing down what you said… {p}%', 'Schreibe auf, was du gesagt hast… {p}%', 'Escribiendo lo que dijiste… {p}%'],
    noSound: ['Could not read the sound of this video.', 'Der Ton dieses Videos ließ sich nicht lesen.', 'No se pudo leer el sonido.'],
    cutP: ['Cut pauses', 'Pausen raus', 'Quitar pausas'], cutF: ['Cut fillers', 'Füllwörter raus', 'Quitar muletillas'], ai61: ['✨ ~61 s', '✨ ~61 s', '✨ ~61 s'], prev: ['▶ Preview', '▶ Vorschau', '▶ Ver'],
    stopP: ['■ Stop', '■ Stopp', '■ Parar'], saveCut: ['Save the cut video', 'Geschnittenes Video speichern', 'Guardar vídeo editado'], making: ['Making… {p}%', 'Erstelle… {p}%', 'Creando… {p}%'],
    edHelp: ['Tap a word or the space between two words, then Delete. Or ✂︎ at the start, swipe, ✂︎ at the end.', 'Tipp ein Wort oder die Lücke zwischen zwei Wörtern, dann Löschen. Oder ✂︎ am Anfang, wischen, ✂︎ am Ende.', 'Toca una palabra o el espacio entre dos, luego Borrar. O ✂︎ al inicio, desliza, ✂︎ al final.'],
    aiFail: ['The AI did not answer. Try again.', 'Die KI hat nicht geantwortet. Nochmal versuchen.', 'La IA no respondió. Inténtalo otra vez.'], signIn: ['Sign in to the app to use the AI.', 'Melde dich in der App an, um die KI zu nutzen.', 'Inicia sesión en la app para usar la IA.'],
    limit: ['That is enough AI for today. Try again tomorrow.', 'Für heute ist genug KI genutzt. Morgen wieder.', 'Ya usaste bastante IA hoy. Mañana otra vez.'], newText: ['Your text on screen', 'Dein Text im Video', 'Tu texto en pantalla'],
    flash: ['Flash', 'Blitz', 'Flash'], herT: ['Companion', 'Begleiterin', 'Compañera'], notes: ['Notes', 'Notizen', 'Notas'], notesPh: ['One point per line, or your whole script', 'Ein Punkt pro Zeile, oder dein ganzes Skript', 'Un punto por línea, o tu guion entero'],
    notes0: ['No notes yet. Tap Edit and add bullet points or your script. Only you see them, they are not in the video.', 'Noch keine Notizen. Tipp auf Bearbeiten und schreib Stichpunkte oder dein Skript. Nur du siehst sie, sie sind nicht im Video.', 'Aún no hay notas. Toca Editar y escribe puntos o tu guion. Solo tú las ves, no salen en el vídeo.'],
    nEdit: ['Edit', 'Bearbeiten', 'Editar'], nHide: ['Hide notes', 'Notizen zu', 'Ocultar notas'], allT: ['All texts', 'Alle Texte', 'Todos los textos'], up: ['Higher', 'Höher', 'Más arriba'], down: ['Lower', 'Tiefer', 'Más abajo'], left: ['Further left', 'Weiter links', 'Más a la izquierda'], right: ['Further right', 'Weiter rechts', 'Más a la derecha'], reset: ['Back to the start place', 'Zurück an den Anfang', 'Volver al sitio inicial'],
    textB: ['Text', 'Text', 'Texto'], readS: ['Read', 'Vorlesen', 'Leer'], photoS: ['My photo', 'Mein Foto', 'Mi foto'], swipeHint: ['Swipe for the next text. Drag the text off your face.', 'Wisch zum nächsten Text. Zieh den Text weg vom Gesicht.', 'Desliza para el siguiente texto. Aparta el texto de tu cara.'],
    noTorch: ['This camera has no light. The front camera lights your face with the screen.', 'Diese Kamera hat kein Licht. Die Frontkamera leuchtet dein Gesicht mit dem Bildschirm an.', 'Esta cámara no tiene luz. La cámara frontal ilumina tu cara con la pantalla.'],
    saveFail: ['This phone could not make the video. Try again.', 'Dieses Handy konnte das Video nicht machen. Nochmal versuchen.', 'Este móvil no pudo crear el vídeo. Inténtalo otra vez.'],
    savedRaw: ['Saved with your voice. This phone could not put the text in: add it on TikTok.', 'Mit deiner Stimme gespeichert. Den Text konnte dieses Handy nicht einbauen: füg ihn auf TikTok hinzu.', 'Guardado con tu voz. Este móvil no pudo poner el texto: añádelo en TikTok.'],
    undo: ['Undo', 'Zurück', 'Deshacer'], cutHere: ['Cut here', 'Hier schneiden', 'Cortar aquí'], words: ['Your words', 'Deine Wörter', 'Tus palabras'], pause: ['Pause', 'Pause', 'Pausa'],
    cutB: ['Swipe to the end of the part, then ✂︎ again.', 'Wisch zum Ende des Teils, dann nochmal ✂︎.', 'Desliza hasta el final de la parte y toca ✂︎ otra vez.'], cutSame: ['Swipe first, then ✂︎ again.', 'Erst wischen, dann nochmal ✂︎.', 'Desliza primero y luego ✂︎ otra vez.'], noPause: ['No pause there.', 'Da ist keine Pause.', 'Ahí no hay pausa.'],
    auto: ['Auto-edit', 'Auto-Schnitt', 'Auto-edición'], fillersN: ['Fillers', 'Füllwörter', 'Muletillas'], pausesN: ['Pauses', 'Pausen', 'Pausas'],
    autoDone: ['Cut {n}: fillers, pauses, stutters and repeated takes. Undo brings it all back.', 'Geschnitten: {n}. Füllwörter, Pausen, Stotterer und doppelte Takes. Zurück holt alles wieder.', 'Cortado: {n}. Muletillas, pausas, tartamudeos y tomas repetidas. Deshacer lo recupera todo.'],
    autoNone: ['Nothing to cut. It already sounds clean.', 'Nichts zu schneiden. Klingt schon sauber.', 'Nada que cortar. Ya suena limpio.'],
    filDone: ['{n} fillers removed.', '{n} Füllwörter entfernt.', '{n} muletillas quitadas.'], pauDone: ['{n} pauses shortened.', '{n} Pausen gekürzt.', '{n} pausas acortadas.'],
    allGone: ['Already removed.', 'Schon entfernt.', 'Ya quitado.'], edBigger: ['Show more words', 'Mehr Wörter zeigen', 'Ver más palabras'], edSmaller: ['Show the video bigger', 'Video größer zeigen', 'Ver el vídeo más grande'],   /* 10 Dec 2026: own names; as "bigger"/"smaller" they replaced the text-size labels above */
    keyHint: ['Yellow: filler · Red: said twice, the better take stays · ❚❚ long pause', 'Gelb: Füllwort · Rot: doppelt gesagt, der bessere Take bleibt · ❚❚ lange Pause', 'Amarillo: muletilla · Rojo: dicho dos veces, se queda la mejor toma · ❚❚ pausa larga'],
    setS: ['Settings', 'Einstellungen', 'Ajustes'],
    /* 1 Dec 2026, late (Emmanuel: "the whole interface looks completely different to spoken ... it should just look the same"): Clip's words */
    storeN: ['Thumbnails on this phone: {n}', 'Thumbnails auf diesem Handy: {n}', 'Miniaturas en este móvil: {n}'], usedMB: ['{n} MB used', '{n} MB belegt', '{n} MB usados'],
    saveImage: ['Save image', 'Bild speichern', 'Guardar imagen'], imageShared: ['Image shared', 'Bild geteilt', 'Imagen compartida'], imageDownloaded: ['Image downloaded', 'Bild heruntergeladen', 'Imagen descargada'], imageFail: ['Could not save this image. Try again.', 'Dieses Bild konnte nicht gespeichert werden. Versuch es noch einmal.', 'No se pudo guardar la imagen. Inténtalo otra vez.'],
    recN: ['🎙 Record {n} videos', '🎙 {n} Videos aufnehmen', '🎙 Grabar {n} vídeos'], rec1: ['🎙 Record 1 video', '🎙 1 Video aufnehmen', '🎙 Grabar 1 vídeo'], saveN: ['📲 Save {n}', '📲 {n} speichern', '📲 Guardar {n}'],
    pickV: ['Tick the videos you want', 'Hak die Videos an, die du willst', 'Marca los vídeos que quieres'], more2: ['More', 'Mehr', 'Más'],
    /* 1 Dec 2026 (Emmanuel: "just duplicate the one from clips and put it into spoken"): the same words as the Clip remote */
    learn: ['Learn the style from', 'Stil lernen von', 'Aprender el estilo de'], inspoDef: ['⭐ Inspo', '⭐ Inspo', '⭐ Inspo'], plN: ['{p} videos', '{p} Videos', '{p} vídeos'], swAll: ['Whole Swipe file', 'Ganzes Swipe file', 'Todo el Swipe file'],
    ttl: ['Title on screen', 'Titel im Bild', 'Título en pantalla'], ttlPh: ['e.g. 342 lbs - 01/26 | 216 lbs - 11/26', 'z. B. 155 kg - 01/26 | 98 kg - 11/26', 'p. ej. 155 kg - 01/26 | 98 kg - 11/26'],
    ttlOn: ['On every video', 'Auf jedem Video', 'En cada vídeo'], ttlOff: ['Off', 'Aus', 'No'], ttlCol: ['Black', 'Schwarz', 'Negro'], ttlColW: ['White', 'Weiß', 'Blanco'],
    newStyle: ['＋ New style', '＋ Neuer Stil', '＋ Nuevo estilo'], styleName: ['Name (e.g. the account)', 'Name (z. B. der Account)', 'Nombre (p. ej. la cuenta)'], saveStyle: ['Save', 'Speichern', 'Guardar'], delStyle: ['Delete style', 'Stil löschen', 'Eliminar estilo'],
    stylePh: ['Who you are, your message, who you talk to, how you sound. E.g. “I lost 57 kg eating insulin-friendly food. I talk to people who are tired of diets. Short, honest, a bit funny.”', 'Wer du bist, deine Botschaft, mit wem du sprichst, wie du klingst. Z. B. „Ich habe 57 kg mit insulinfreundlichem Essen verloren. Ich spreche mit Leuten, die Diäten satt haben. Kurz, ehrlich, ein bisschen witzig.“', 'Quién eres, tu mensaje, a quién hablas, cómo suenas.'], myStyle: ['My style', 'Mein Stil', 'Mi estilo'], textLang: ['Text language', 'Textsprache', 'Idioma del texto'], allTx: ['All texts', 'Alle Texte', 'Todos los textos'], sizeN: ['Size {n}', 'Größe {n}', 'Tamaño {n}'],
    editS: ['Edit', 'Schneiden', 'Editar'], nextS: ['Next text', 'Nächster Text', 'Siguiente'], where: ['Where in the video', 'Stelle im Video', 'Momento del vídeo'],
    handOnly: ['No sound found. Cut by hand: ✂︎ at the start, swipe the strip, ✂︎ at the end.', 'Kein Ton gefunden. Schneide von Hand: ✂︎ am Anfang, Leiste wischen, ✂︎ am Ende.', 'No hay sonido. Corta a mano: ✂︎ al inicio, desliza la barra, ✂︎ al final.'],
    aiHand: ['The AI could not write the words. Cut on the strip: ✂︎ at the start, swipe, ✂︎ at the end.', 'Die KI konnte die Wörter nicht schreiben. Schneide auf der Leiste: ✂︎ am Anfang, wischen, ✂︎ am Ende.', 'La IA no pudo escribir las palabras. Corta en la barra: ✂︎ al inicio, desliza, ✂︎ al final.'],
    split: ['✂︎ Cut here', '✂︎ Hier schneiden', '✂︎ Cortar aquí'], splitNo: ['Move to the middle of a piece first.', 'Geh erst in die Mitte eines Stücks.', 'Ve primero al medio de un trozo.'], keepAll: ['Keep all', 'Alles behalten', 'Dejar todo'],
    newS: ['New text', 'Neuer Text', 'Texto nuevo'], likeS: ['Like', 'Like', 'Me gusta'], uploadS: ['Upload', 'Hochladen', 'Subir'], phoneCam: ['Phone camera', 'Handy-Kamera', 'Cámara del móvil'],
    micOn: ['Microphone on', 'Mikrofon an', 'Micrófono encendido'], micOff: ['Microphone off: this video records no sound', 'Mikrofon aus: dieses Video nimmt keinen Ton auf', 'Micrófono apagado: este vídeo no graba sonido'], micNone: ['No microphone. Tap to allow it.', 'Kein Mikrofon. Tippen zum Erlauben.', 'Sin micrófono. Toca para permitirlo.'],
    micOnS: ['Mic on', 'Mikro an', 'Micro sí'], micOffS: ['Mic off', 'Mikro aus', 'Micro no'], micNoneS: ['Allow mic', 'Mikro erlauben', 'Permitir micro'], recS: ['Record', 'Aufnehmen', 'Grabar'], saveS: ['Save', 'Sichern', 'Guardar'], bgShort: ['Making…', 'Wird gemacht…', 'Creando…'],
    vGrid: ['▦ Grid', '▦ Raster', '▦ Cuadrícula'], vFeed: ['▶ For You', '▶ Für dich', '▶ Para ti'], tapSound: ['Tap for sound', 'Tippen für Ton', 'Toca para sonido'],
    saveAll: ['Save all ({n})', 'Alle sichern ({n})', 'Guardar todo ({n})'], saveRaw: ['Save the original', 'Original sichern', 'Guardar el original'],
    bgNote: ['It is kept and finished in the background. Record the next one, save later.', 'Es wird behalten und im Hintergrund fertig gemacht. Nimm das nächste auf, sichere später.', 'Se guarda y se termina en segundo plano. Graba el siguiente y guarda después.'],
    bgSave: ['Still finishing it in the background. Record the next one, it saves later.', 'Wird noch im Hintergrund fertig gemacht. Nimm das nächste auf, gesichert wird später.', 'Aún se está terminando en segundo plano. Graba el siguiente, se guarda luego.'],
    readyTap: ['Ready. Tap Save once more.', 'Fertig. Tipp nochmal auf Sichern.', 'Listo. Toca Guardar otra vez.'],
    noVoice: ['No voice was recorded. Check that the microphone is allowed for this app and not used by another app, then record again.', 'Es wurde keine Stimme aufgenommen. Prüf, ob das Mikrofon für diese App erlaubt ist und keine andere App es nutzt, dann nimm nochmal auf.', 'No se grabó la voz. Comprueba que el micrófono está permitido para esta app y que ninguna otra lo usa, y graba otra vez.'],
    less: ['Fewer tools', 'Weniger', 'Menos'], moreT: ['More tools', 'Mehr Werkzeuge', 'Más herramientas'],
    micBad: ['Your phone blocks the microphone', 'Dein Handy sperrt das Mikrofon', 'Tu móvil bloquea el micrófono'],
    phoneCamGo: ['Phone camera', 'Handy-Kamera', 'Cámara del móvil'], howFix: ['How to allow', 'So erlaubst du es', 'Cómo permitirlo'], close: ['Close', 'Schließen', 'Cerrar'],
    micHelpT: ['Allow the microphone', 'Mikrofon erlauben', 'Permitir el micrófono'],
    micWhy: ['Your phone answered "{e}": it said no without asking you. Only you can change that in the phone settings.', 'Dein Handy hat „{e}“ geantwortet: es hat Nein gesagt, ohne dich zu fragen. Das kannst nur du in den Einstellungen ändern.', 'Tu móvil respondió "{e}": dijo que no sin preguntarte. Solo tú puedes cambiarlo en los ajustes.'],
    micSteps: ['iPhone: open Settings › Apps › Safari › Microphone › choose Ask or Allow|Also in Safari: tap aA next to the address › Website Settings › Microphone › Allow|Android: tap the lock next to the address › Permissions › Microphone › Allow|Close this app completely and open it again|Or film with the phone camera now: it always has sound', 'iPhone: Einstellungen › Apps › Safari › Mikrofon › Fragen oder Erlauben|In Safari auch: aA neben der Adresse › Website-Einstellungen › Mikrofon › Erlauben|Android: Schloss neben der Adresse › Berechtigungen › Mikrofon › Erlauben|App ganz schließen und neu öffnen|Oder jetzt mit der Handy-Kamera filmen: die hat immer Ton', 'iPhone: Ajustes › Apps › Safari › Micrófono › Preguntar o Permitir|En Safari también: aA junto a la dirección › Ajustes del sitio web › Micrófono › Permitir|Android: candado junto a la dirección › Permisos › Micrófono › Permitir|Cierra la app del todo y ábrela otra vez|O graba ya con la cámara del móvil: siempre tiene sonido'],
    micBusy: ['Microphone is busy', 'Mikrofon ist belegt', 'El micrófono está ocupado'], micBadS2: ['Videos would have no sound', 'Videos hätten keinen Ton', 'Los vídeos no tendrían sonido'],
    micBusyS: ['Another app is using it', 'Eine andere App nutzt es', 'Otra app lo está usando'], tryAgain: ['Try again', 'Nochmal', 'Reintentar'],
    micBusyWhy: ['Your iPhone did not say no: the microphone could not start ({e}). Something else is holding it.', 'Dein iPhone hat nicht Nein gesagt: das Mikrofon konnte nicht starten ({e}). Etwas anderes hält es fest.', 'Tu iPhone no dijo que no: el micrófono no pudo arrancar ({e}). Otra cosa lo está usando.'],
    micBusySteps: ['Screen recording with the microphone on takes it: stop the recording, or long-press the record button in Control Center and turn Microphone off|End a call or FaceTime, and close other apps or tabs that use the microphone or camera|Then tap Try again|Still nothing: close this app completely (swipe it away) and open it again|Or film with the phone camera now: it always has sound', 'Bildschirmaufnahme mit Mikrofon belegt es: Aufnahme stoppen, oder im Kontrollzentrum lange auf den Aufnahme-Knopf drücken und Mikrofon ausschalten|Anruf oder FaceTime beenden, andere Apps oder Tabs mit Mikrofon oder Kamera schließen|Dann auf Nochmal tippen|Immer noch nichts: diese App ganz schließen (wegwischen) und neu öffnen|Oder jetzt mit der Handy-Kamera filmen: die hat immer Ton', 'La grabación de pantalla con micrófono lo ocupa: detenla, o mantén pulsado el botón de grabar en el Centro de control y apaga el micrófono|Termina la llamada o FaceTime y cierra otras apps o pestañas que usen micrófono o cámara|Luego toca Reintentar|Si sigue igual: cierra esta app del todo (deslízala) y ábrela otra vez|O graba ya con la cámara del móvil: siempre tiene sonido'],
    delPart: ['Delete the last part', 'Letzten Teil löschen', 'Borrar la última parte'], partsHint: ['Tap to film the next part · ⌫ deletes the last part', 'Tippen für den nächsten Teil · ⌫ löscht den letzten', 'Toca para la siguiente parte · ⌫ borra la última'],
    joining: ['Putting the parts together…', 'Teile werden zusammengefügt…', 'Uniendo las partes…'], joinFail: ['Could not join the parts, the first part is kept', 'Teile ließen sich nicht verbinden, der erste bleibt', 'No se pudieron unir, queda la primera parte'],
    playTake: ['Play your video', 'Dein Video abspielen', 'Ver tu vídeo'], delAll: ['Delete this recording and start again?', 'Diese Aufnahme löschen und neu anfangen?', '¿Borrar esta grabación y empezar de nuevo?'],
    /* 2 Dec 2026: what ✨ New texts really used */
    stRead: ['Reading {s} · {n} videos', 'Lese {s} · {n} Videos', 'Leyendo {s} · {n} vídeos'], stTaste: ['Your likes & saves as taste · {n}', 'Deine Likes & Gespeicherten als Geschmack · {n}', 'Tus likes y guardados como gusto · {n}'],
    stSkip: ['Skipping {n} texts you already have', 'Überspringe {n} Texte, die du schon hast', 'Saltando {n} textos que ya tienes'], stWrite: ['Writing {n} new…', 'Schreibe {n} neue…', 'Escribiendo {n} nuevos…'],
    stAgain: ['{n} repeats thrown out · writing again…', '{n} Wiederholungen aussortiert · schreibe nochmal…', '{n} repeticiones descartadas · escribiendo otra vez…'],
    built: ['Built from', 'Entstanden aus', 'Hecho con'], kSrc: ['Examples', 'Beispiele', 'Ejemplos'], kStyle: ['Style', 'Stil', 'Estilo'], kTaste: ['Taste', 'Geschmack', 'Gusto'], kNew: ['New', 'Neu', 'Nuevos'], kLang: ['Language', 'Sprache', 'Idioma'], kNot: ['Not used', 'Nicht genutzt', 'No usado'],
    srcEx: ['{s}: {n} videos with text on screen or hook', '{s}: {n} Videos mit Text im Bild oder Hook', '{s}: {n} vídeos con texto en pantalla o gancho'], srcOf: ['(of {n}, they take turns)', '(von {n}, wechseln sich ab)', '(de {n}, se turnan)'],
    srcOwn: ['incl. {n} of your viral videos', 'inkl. {n} deiner viralen Videos', 'incl. {n} de tus vídeos virales'], srcNone: ['so only your style was used', 'also nur dein Stil', 'así que solo tu estilo'],
    povOne: ['Same for all', 'Für alle gleich', 'Igual para todos'],
    srcStyle: ['My style: {s}', 'Mein Stil: {s}', 'Mi estilo: {s}'], srcNoStyle: ['No style written yet', 'Noch kein Stil geschrieben', 'Aún sin estilo'], allTp: ['all topics', 'alle Themen', 'todos los temas'],
    srcTaste: ['{n} liked & saved texts: voice only, never copied', '{n} gelikte & gespeicherte Texte: nur der Ton, nie kopiert', '{n} textos con like y guardados: solo el tono, nunca copiados'],
    srcMade: ['{n} new · checked against {h} you have', '{n} neu · geprüft gegen {h}, die du hast', '{n} nuevos · comparados con {h} que tienes'], srcDrop: ['{n} repeats thrown out', '{n} Wiederholungen aussortiert', '{n} repeticiones descartadas'],
    srcNot: ['Agent file, full transcripts', 'Agent-Datei, ganze Transkripte', 'Archivo Agent, transcripciones completas'],
    fewNew: ['{n} new · {m} kept their text (the AI only repeated)', '{n} neu · {m} behalten ihren Text (die KI hat nur wiederholt)', '{n} nuevos · {m} conservan su texto (la IA solo repetía)'],
    noNew: ['Only repeats came back, your texts stay. Try another source or topic.', 'Es kamen nur Wiederholungen, deine Texte bleiben. Probier eine andere Quelle oder ein anderes Thema.', 'Solo volvieron repeticiones, tus textos se quedan. Prueba otra fuente o tema.'],
    sec: ['{s} s', '{s} s', '{s} s'], kept: ['Kept: {s}', 'Behalten: {s}', 'Queda: {s}'], back: ['Back', 'Zurück', 'Atrás']
  };
  var li = L === 'de' ? 1 : L === 'es' ? 2 : 0;
  var t = function (k, v) { var s = (T[k] || [k])[li] || T[k][0]; if (v) for (var q in v) s = s.split('{' + q + '}').join(v[q]); return s; };
  var A = null, HOST = null, THUMB = '', REC = null, BUSY = false, VIEW = 'grid';
  /* where the text sits and how big it is (30 Nov 2026, Emmanuel: "I need ... to size the text, and move it a bit around, because this one
     is covering my face"): per account, x / y as fractions of the 9:16 video (y = the top of the text), size in px at 390 px wide;
     Davi's spot by default. The grid, the camera and the saved video all read this one place. */
  var POS0 = {x: 0.5, y: 0.17, s: 21};
  function POS() { var p = (A && A.spPos) || POS0, q = {x: +p.x || 0.5, y: +p.y || 0.17, s: +p.s || 21}; if (ttlOn()) q.ttl = {text: String(TTL().text).trim(), col: TTL().col || '#000000'}; return q; }
  /* 1 Dec 2026: the title on screen, like in Clip: one saved line per account, on or off, black or white, small at the top of every video.
     The first time, the line already written in Clip is filled in (off until you turn it on). */
  function TTL() { if (!A) return {text: '', on: false, col: '#000000'}; if (!A.spTitle || typeof A.spTitle !== 'object') { var v = ''; try { var c = JSON.parse(localStorage.getItem('lowi.vm.v1') || '{}'); v = String((c.title && c.title.text) || ''); } catch (e) { } A.spTitle = {text: v.slice(0, 80), on: false, col: '#000000'}; } return A.spTitle; }
  function ttlOn() { var x = TTL(); return !!(x.on && String(x.text || '').trim()); }
  function setPos(p) { A.spPos = {x: Math.round(p.x * 1000) / 1000, y: Math.round(p.y * 1000) / 1000, s: Math.round(p.s * 10) / 10}; }

  /* ---------- the photo, on this phone only ---------- */
  var dbP = null;
  function db() { return dbP || (dbP = new Promise(function (ok, no) { var r = W.indexedDB.open('lowi-spoken', 2); r.onupgradeneeded = function () { var d = r.result; if (!d.objectStoreNames.contains('thumb')) d.createObjectStore('thumb'); if (!d.objectStoreNames.contains('takes')) d.createObjectStore('takes'); }; r.onsuccess = function () { ok(r.result); }; r.onerror = function () { no(r.error); }; })); }
  /* 30 Nov 2026, night (Emmanuel: "when you finish recording, it gets saved on the app ... somewhere in the back, and then you just can go
     onto the next one ... and then when you come back, you can then ... actually save it, or bulk save"): every take is kept on this
     phone (IndexedDB lowi-spoken / takes: the recording as it was, and the finished 9:16 video once it is made in the background) */
  function takesLoad(acc) { return db().then(function (d) { return new Promise(function (ok) { var out = [], q = d.transaction('takes').objectStore('takes').openCursor(); q.onsuccess = function () { var c = q.result; if (!c) return ok(out); if (c.value && c.value.acc === acc) out.push(c.value); c.continue(); }; q.onerror = function () { ok(out); }; }); }).catch(function () { return []; }); }
  function takePut(tk) { return db().then(function (d) { return new Promise(function (ok) { var tx = d.transaction('takes', 'readwrite'); tx.objectStore('takes').put(tk, tk.id); tx.oncomplete = ok; tx.onerror = ok; }); }).catch(function () { }); }
  function takeDel(id) { return db().then(function (d) { return new Promise(function (ok) { var tx = d.transaction('takes', 'readwrite'); tx.objectStore('takes').delete(id); tx.oncomplete = ok; tx.onerror = ok; }); }).catch(function () { }); }
  function thumbGet(id) { return db().then(function (d) { return new Promise(function (ok) { var q = d.transaction('thumb').objectStore('thumb').get(id); q.onsuccess = function () { ok(q.result || null); }; q.onerror = function () { ok(null); }; }); }).catch(function () { return null; }); }
  function thumbPut(id, blob) { return db().then(function (d) { return new Promise(function (ok) { var tx = d.transaction('thumb', 'readwrite'); tx.objectStore('thumb').put(blob, id); tx.oncomplete = ok; tx.onerror = ok; }); }).catch(function () { }); }
  function toThumb(src) {   /* any picture -> 1080x1920 cover, JPEG */
    return new Promise(function (ok, no) {
      var draw = function (el, w, h) { var c = D.createElement('canvas'); c.width = 1080; c.height = 1920; var x = c.getContext('2d'), s = Math.max(1080 / w, 1920 / h); x.drawImage(el, (1080 - w * s) / 2, (1920 - h * s) / 2, w * s, h * s); c.toBlob(function (b) { b ? ok(b) : no(new Error('jpg')); }, 'image/jpeg', 0.86); };
      if (src instanceof HTMLVideoElement) return draw(src, src.videoWidth, src.videoHeight);
      var im = new Image(); im.onload = function () { draw(im, im.naturalWidth, im.naturalHeight); URL.revokeObjectURL(im.src); }; im.onerror = no; im.src = URL.createObjectURL(src);
    });
  }
  /* 1 Dec 2026 (Emmanuel: "B-rolls on the phone ... by Spoken it should have been thumbnails on the phone ... I can pick one"): a shelf of
     thumbnails like Clip's B-roll shelf (on this phone only); the picked one sits under every text. A new photo is added and picked; the
     photo uploaded before keeps its old place (key = the account's id, shelf id 'main'). */
  var THS = {};   /* shelf id -> picture URL */
  function thList() { if (!A) return []; if (!Array.isArray(A.spThumbs)) A.spThumbs = []; return A.spThumbs; }
  function thKey(id) { return id === 'main' ? A.id : A.id + ':' + id; }
  function thumbDel(id) { return db().then(function (d) { return new Promise(function (ok) { var tx = d.transaction('thumb', 'readwrite'); tx.objectStore('thumb').delete(id); tx.oncomplete = ok; tx.onerror = ok; }); }).catch(function () { }); }
  var THB = {};   /* each thumbnail's size, for "Thumbnails on this phone: 3 · 0.4 MB used" like Clip's B-roll line */
  function thMB() { var b = 0; Object.keys(THB).forEach(function (k) { if (THS[k]) b += THB[k]; }); var m = b / 1048576; return m >= 10 ? String(Math.round(m)) : (Math.round(m * 10) / 10).toFixed(1); }
  function thShelf() { return thList().filter(function (x) { return THS[x.id]; }).sort(function (a, b) { return (b.at || 0) - (a.at || 0); }); }
  function thPick() { var l = thShelf(); if (!l.some(function (x) { return x.id === A.spThumbSel; })) A.spThumbSel = l.length ? l[0].id : ''; THUMB = THS[A.spThumbSel] || ''; }
  function thLoad() {
    var acc = A.id; Object.keys(THS).forEach(function (k) { URL.revokeObjectURL(THS[k]); }); THS = {}; THB = {}; THUMB = '';
    return thumbGet(acc).then(function (b0) {
      if (!A || A.id !== acc) return;
      var l = thList(); if (b0 && !l.some(function (x) { return x.id === 'main'; })) { l.push({id: 'main', at: 1}); save(); }
      return Promise.all(l.map(function (x) { return (x.id === 'main' ? Promise.resolve(b0) : thumbGet(thKey(x.id))).then(function (b) { if (b && A && A.id === acc) { THS[x.id] = URL.createObjectURL(b); THB[x.id] = b.size || 0; } }); }));
    }).then(function () { if (!A || A.id !== acc) return; thPick(); paint(); });
  }
  function setThumb(blob) {
    var id = 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    return thumbPut(thKey(id), blob).then(function () { thList().push({id: id, at: Date.now()}); A.spThumbSel = id; THS[id] = URL.createObjectURL(blob); THB[id] = blob.size || 0; save(); thPick(); paint(); });
  }
  function thRemove(id) { var u = THS[id]; delete THS[id]; delete THB[id]; if (u) URL.revokeObjectURL(u); A.spThumbs = thList().filter(function (x) { return x.id !== id; }); save(); thPick(); paint(); return thumbDel(thKey(id)); }
  function thFocus(sh) { var mid = sh.getBoundingClientRect().left + sh.clientWidth / 2; sh.querySelectorAll('.vm-cd').forEach(function (c) { var r = c.getBoundingClientRect(), d = Math.abs(r.left + r.width / 2 - mid); c.style.setProperty('--k', Math.max(0, 1 - d / (sh.clientWidth * 0.6)).toFixed(3)); }); }

  /* ---------- texts ---------- */
  /* 1 Dec 2026 (Emmanuel: "spoken only generates me English"): the texts' language is the account's pick, like in Clip */
  function SL() { return (A && A.spLang) || L; }
  function setHTML() {
    var Y = W.StudioAcc && StudioAcc.styles ? StudioAcc.styles() : {list: [], sel: ''}, pls = S.lists ? S.lists() : [], pl = (A && A.spPl) || '', TT = TTL(), P = POS();
    if (pl && pl !== '*' && !pls.some(function (q) { return q.id === pl; })) pl = '';
    var nIn = W.StudioAcc && StudioAcc.items ? StudioAcc.items(S.sw() || []).length : 0;
    return '<details class="vm-set sp-set"' + (SETO ? ' open' : '') + '><summary>⚙︎ ' + esc(t('setS')) + '</summary>' +
      '<div class="vm-row2"><span class="vm-l2">' + esc(t('myStyle')) + '</span></div><div class="vm-chips vm-plc">' + Y.list.map(function (x) { return '<button class="pill' + (x.id === Y.sel ? ' acc' : '') + '" data-sp="sty" data-id="' + esc(x.id) + '" aria-pressed="' + (x.id === Y.sel) + '" title="' + esc(String(x.text || '').slice(0, 200)) + '">' + (x.id === Y.sel ? '✓ ' : '') + esc(x.name) + '</button>'; }).join('') +
        '<button class="pill" data-sp="sty" data-id="">' + esc(t('newStyle')) + '</button></div>' + (W.StudioAcc && StudioAcc.pocketRow ? StudioAcc.pocketRow('data-sp') : '') + (W.StudioAcc && StudioAcc.povRow ? StudioAcc.povRow('data-sp') : '') +
      '<div class="vm-row2"><span class="vm-l2">' + esc(t('learn')) + '</span></div>' +
      '<div class="vm-chips vm-plc"><button class="pill' + (!pl ? ' acc' : '') + '" data-sp="sppl" data-id="" aria-pressed="' + !pl + '">' + esc(t('inspoDef')) + ' <small>' + esc(t('plN', {p: nIn})) + '</small></button>' +
        '<button class="pill' + (pl === '*' ? ' acc' : '') + '" data-sp="sppl" data-id="*" aria-pressed="' + (pl === '*') + '">' + esc(t('swAll')) + ' <small>' + esc(t('plN', {p: (S.sw() || []).length})) + '</small></button>' + pls.map(function (q) { var n = (q.items || []).length; return '<button class="pill' + (pl === q.id ? ' acc' : '') + '" data-sp="sppl" data-id="' + esc(q.id) + '" aria-pressed="' + (pl === q.id) + '">' + esc(q.name) + ' <small>' + esc(t('plN', {p: n})) + '</small></button>'; }).join('') + '</div>' +
      '<div class="vm-lang"><span>' + esc(t('textLang')) + '</span>' + ['en', 'de', 'es'].map(function (l) { return '<button class="pill' + (SL() === l ? ' acc' : '') + '" data-sp="splang" data-l="' + l + '" aria-pressed="' + (SL() === l) + '">' + l.toUpperCase() + '</button>'; }).join('') + '</div>' +
      '<div class="vm-ttl"><span class="vm-l2">' + esc(t('ttl')) + '</span><input id="spTtl" class="vm-ttlin" maxlength="80" autocomplete="off" enterkeyhint="done" placeholder="' + esc(t('ttlPh')) + '" aria-label="' + esc(t('ttl')) + '">' +
        '<div class="vm-ttlb"><button class="pill' + (TT.on ? ' acc' : '') + '" data-sp="spttlon" aria-pressed="' + !!TT.on + '">' + esc(TT.on ? '✓ ' + t('ttlOn') : t('ttlOff')) + '</button>' +
        '<button class="pill" data-sp="spttlcol">' + esc((TT.col || '#000000') === '#000000' ? '● ' + t('ttlCol') : '○ ' + t('ttlColW')) + '</button></div></div>' +
      (DOCK() ? '' : allRemoteHTML()) +
      '<div class="vm-row2"><span class="vm-l2">' + esc(t('more2')) + '</span></div><div class="vm-chips vm-plc"><button class="pill" data-sp="write">' + esc(t('write')) + '</button>' + (W.StudioAiMedia ? '<button class="pill" data-sp="aiphoto">' + esc(t('aiPhoto')) + '</button>' : '') + '<button class="pill" data-sp="viral">🔥 ' + esc(t('viral')) + ((A && A.myViral || []).length ? ' · ' + A.myViral.length : '') + '</button></div></details>';
  }
  /* 10 Dec 2026 (Emmanuel: "that remote should maybe be below the speaking bubble ... The interfaces need to look the same"): size and place
     of all texts, the same remote as Clip's. With the chat on the page it sits under the chat; without it, in Settings as before. */
  function DOCK() { return !!(W.StudioChat && StudioChat.remote && HOST && HOST.__dock); }
  function allRemoteHTML() { var P = POS();
    return '<div class="vm-all"><span class="vm-l2">' + esc(t('allTx')) + '</span><div class="vm-asz"><button class="pill" data-sp="spsz" data-d="-2" aria-label="A−">A−</button><span>' + esc(t('sizeN', {n: Math.round(P.s)})) + '</span><button class="pill" data-sp="spsz" data-d="2" aria-label="A+">A+</button></div>' +
        '<div class="vm-joy" role="group" aria-label="' + esc(t('allTx')) + '"><button data-sp="spmv" data-dx="0" data-dy="-1" aria-label="↑">↑</button><button data-sp="spmv" data-dx="-1" data-dy="0" aria-label="←">←</button><button data-sp="spmv" data-c="1" aria-label="●">●</button><button data-sp="spmv" data-dx="1" data-dy="0" aria-label="→">→</button><button data-sp="spmv" data-dx="0" data-dy="1" aria-label="↓">↓</button></div></div>';
  }
  /* what the AI learns from: the account's Inspo (default) or one playlist, like in Clip; your own viral videos always count too.
     1 Dec 2026: through the shared text brain (accounts.js), like Clip: own viral first, then by views, each as its pattern. */
  function learnEx() {
    var pl = A && A.spPl, q = pl && S.lists ? S.lists().filter(function (z) { return z.id === pl; })[0] : null;
    if (pl === '*' && W.StudioAcc.examplesOf) return W.StudioAcc.examplesOf(A, S.sw() || [], 120, 400, 200);   /* 10 Dec 2026: the whole Swipe file */
    if (!q) return W.StudioAcc.examplesOf ? W.StudioAcc.examplesOf(A, null, 120) : [];
    var ids = {}; (q.items || []).forEach(function (i) { ids[i] = 1; });
    if (W.StudioAcc.examplesOf) return W.StudioAcc.examplesOf(A, (S.sw() || []).filter(function (x) { return ids[x.id]; }), 120, 400, 200);
    return (S.sw() || []).filter(function (x) { return ids[x.id]; }).concat(A.myViral || []).filter(function (x) { return x.onscreen || x.hook || x.transcript; }).slice(0, 30)
      .map(function (x) { return {screen: String(x.onscreen || '').slice(0, 400), hook: x.hook || '', text: String(x.transcript || '').slice(0, 200)}; });
  }
  function styleDlg(x) {
    if (!S.dlg) return; x = x || {id: '', name: '', text: ''};
    S.dlg('<h2>' + esc(t('myStyle')) + '</h2><input id="spStN" class="vm-tx" style="min-height:0" maxlength="40" placeholder="' + esc(t('styleName')) + '" value="' + esc(x.name) + '">' +
      '<textarea id="spStT" class="vm-tx" rows="7" placeholder="' + esc(t('stylePh')) + '">' + esc(x.text) + '</textarea>' + (StudioAcc.pocketField ? StudioAcc.pocketField('spStP', x) : '') +
      '<div class="vm-acts vm-st-acts"><button class="btn pri" id="spStS">' + esc(t('saveStyle')) + '</button>' + (x.id ? '<button class="btn" id="spStD">' + esc(t('delStyle')) + '</button>' : '') + '</div>');
    var g = function (id) { return D.getElementById(id); };
    if (g('spStS')) g('spStS').onclick = function () { StudioAcc.styleSave({id: x.id, name: g('spStN').value, text: g('spStT').value, pockets: g('spStP') ? g('spStP').value : undefined}); S.dlgClose(); S.toast('✓'); SETO = true; paint(); };
    if (g('spStD')) g('spStD').onclick = function () { if (!confirm(t('delStyle') + '?')) return; StudioAcc.styleDel(x.id); S.dlgClose(); SETO = true; paint(); };
    setTimeout(function () { var e = g(x.id ? 'spStT' : 'spStN'); if (e) e.focus(); }, 60);
  }
  var SETO = false;
  function texts() { A.spoken = A.spoken || []; return A.spoken; }
  function save() { try { W.StudioAcc.save(); } catch (e) { } }
  function aiErr(e) { var m = String(e && e.message || ''); if ((m === 'members_only' || m === 'sign_in') && W.StudioMember) return StudioMember.sheet('ai');   /* 3 Dec 2026: the full sheet, not a toast */ S.toast(m === 'sign_in' ? t('signIn') : m === 'limit' ? t('limit') : t('aiFail')); }
  function more(btn) {
    if (BUSY) return;
    /* 1 Dec 2026 (Emmanuel: "just like in Clips"): new words only on the ticked videos, each in its own place; empty places (up to nine) are
       filled; unticked videos keep their text. 2 Dec 2026: written by gen() (no repeats, the steps shown under the button). */
    var l = texts(), ids = selIds().slice(0, 12), empty = Math.min(12 - ids.length, Math.max(0, CAP - l.length)), n = ids.length + empty;
    if (!n) return paint();
    BUSY = true; srcPaint();
    gen(n).then(function (got) {
      var made = got.length;
      ids.forEach(function (id) { if (!got.length) return; var k = idxOf(id); if (k < 0) return; seen(l[k].text); var nx = mkText(got.shift(), GEN.pk); l.splice(k, 1, nx); if (SPSEL && SPSEL[id]) { delete SPSEL[id]; SPSEL[nx.id] = 1; } });
      got.slice(0, Math.max(0, CAP - l.length)).forEach(function (s) { l.push(mkText(s, GEN.pk)); });
      save(); if (made < n) S.toast(made ? t('fewNew', {n: made, m: n - made}) : t('noNew'));
    }).catch(aiErr).then(function () { BUSY = false; if (GEN) GEN.live = false; paint(); });
  }
  /* 2 Dec 2026 (Eman: "Every time I click on new text, I'm reading a few of them that are old ... Some of the ones that I saved are in
     there ... I'm not sure if it's actually extracting it from the playlist or from the swipe file ... some sort of transparent preview
     mechanism"). Before: the liked and saved texts went to the AI as "my taste" but were not on its do-not-repeat list (only the first 40
     Spoken texts were), nothing checked what came back, and the same 30 examples went every time, so old and kept texts came back.
     Now, one path for ✨ New texts and ↻:
     - Everything you already have is known: the Spoken texts (also those past nine), every text a new one replaced (A.spSeen, the last
       400), your liked texts and your saved ones (Clip and Spoken). The AI is told not to repeat them (the 40 most likely to come back:
       liked and saved first), and every answer is checked: the same text, or nearly the same (most of the words, or the same letters
       inside), is thrown out, also two alike in one batch. It asks for 3 more than needed, and once more if too many were thrown out.
       If still short, the rest keep their text and a note says so; nothing old is put back.
     - Liked and saved texts still go as your taste (voice and level), never as text to copy.
     - The examples take turns when the source has more than the AI reads at once (30), so each batch sees others.
     - GEN / A.spLast: what was really sent, shown live while writing and afterwards under "Built from". */
  var GEN = null, WISH = null;
  function nk(s) { return String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim(); }
  function nkW(k) { var o = {}; k.split(' ').forEach(function (w) { if (w) o[w] = 1; }); return o; }
  function nkG(k) { var o = {}, c = k.replace(/ /g, ''); for (var i = 0; i < c.length - 2; i++) o[c.substr(i, 3)] = 1; return o; }
  function sim(a, b) { var n = 0, x = 0, k; for (k in a) { x++; if (b[k]) n++; } for (k in b) if (!a[k]) x++; return x ? n / x : 0; }
  function mkK(s) { var k = nk(s); return {k: k, w: nkW(k), g: nkG(k)}; }
  /* the same, or nearly: one inside the other, most of the words, or most of the letters in the same order */
  function same(p, q) { if (!p.k || !q.k) return false; if (p.k === q.k) return true;
    var sh = p.k.length < q.k.length ? p.k : q.k, lo = sh === p.k ? q.k : p.k; if (sh.split(' ').length >= 4 && lo.indexOf(sh) >= 0) return true;
    return sim(p.w, q.w) >= 0.6 || sim(p.g, q.g) >= 0.7; }
  function seen(s) { var k = String(s || '').trim().slice(0, 300); if (!k) return; A.spSeen = (A.spSeen || []).filter(function (x) { return x !== k; }); A.spSeen.unshift(k); A.spSeen = A.spSeen.slice(0, 400); }
  /* what you already have, the ones most likely to come back first: liked and saved (sent to the AI as taste), then the nine, then the rest */
  function known() { var out = [], by = {}, add = function (s) { s = String(s || '').trim(); var k = nk(s); if (!k || by[k]) return; by[k] = 1; out.push(s); };
    (A.liked || []).forEach(function (x) { add(x.t); }); (A.wins || []).forEach(function (x) { add(x.t); });
    vis().forEach(function (x) { add(x.text); }); texts().forEach(function (x) { add(x.text); }); (A.spSeen || []).forEach(add); return out; }
  /* the AI reads 30 examples at once; with more in the source they take turns (your own viral videos always first) */
  function ownN() { return Math.min(10, (A.myViral || []).slice(-10).filter(function (x) { return x && (x.onscreen || x.hook || x.transcript || (Array.isArray(x.strategy) && x.strategy.length)); }).length); }
  function pickEx(pool) { if (pool.length <= 30) return pool;
    var own = ownN(), rest = pool.slice(own), m = 30 - own, r = (A.spRot || 0) % rest.length;
    A.spRot = r + m; return pool.slice(0, own).concat(rest.slice(r).concat(rest.slice(0, r)).slice(0, m)); }
  function srcName() { var pl = A && A.spPl, q = pl && S.lists ? S.lists().filter(function (z) { return z.id === pl; })[0] : null;
    if (pl === '*') return {name: t('swAll'), n: (S.sw() || []).length};
    return q ? {name: q.name, n: (q.items || []).length} : {name: t('inspoDef'), n: W.StudioAcc && StudioAcc.items ? StudioAcc.items(S.sw() || []).length : 0}; }
  function gen(want, pk0) {
    /* 10 Dec 2026: asked for in the chat, today's request (or the text to remix) leads the brief; a remix is written in the language of
       the pasted text, and its versions may be close to each other (remembered by their exact words only, so only the very same one
       twice is thrown out) */
    var wish = WISH, lang = (wish && wish.lang) || SL(), rmx = !!(wish && wish.mode === 'remix' && wish.paste);
    var ex = pickEx(learnEx()), bio = W.StudioAcc.brief ? W.StudioAcc.brief(pk0) : W.StudioAcc.style ? W.StudioAcc.style() : '', pk = W.StudioAcc.lastPk ? W.StudioAcc.lastPk() : '';
    if (wish && W.StudioChat) bio = StudioChat.core.brief(bio, wish);
    var have = known(), hk, got = [], gk = [], back = [], n = Math.min(12, want + 3), calls = 0; if (rmx) have.unshift(String(wish.paste)); hk = have.map(mkK);
    var Y = W.StudioAcc.styles ? StudioAcc.styles() : {list: [], sel: ''}, st = Y.list.filter(function (x) { return x.id === Y.sel; })[0], src = srcName(), ti = bio.indexOf('my taste');
    GEN = {live: true, at: Date.now(), src: src.name, srcN: src.n, ex: ex.filter(function (e) { return String(e.screen || '').trim() || String(e.hook || '').trim(); }).length,
      own: Math.min(ex.length, ownN()), style: st ? st.name : '', pk: pk, pkAll: !pk && (st && (st.pockets || []).length) ? 1 : 0,
      taste: ti < 0 ? 0 : bio.slice(ti).split('\n- ').length - 1, have: have.length, avoid: Math.min(40, have.length), want: want, made: 0, drop: 0, lang: lang, one: W.StudioAcc.mixOn && !W.StudioAcc.mixOn() ? 1 : 0};
    srcPaint();
    var round = function () { calls++;
      var avoid = back.concat(got, have).slice(0, 40);
      /* 9 Dec 2026: the parts of the brief, today's ask and the text to remix go separately (studio-ai/write.ts builds one clear prompt) */
      var P = W.StudioAcc.parts ? W.StudioAcc.parts(pk) : {brief: bio, pocket: '', onePov: false, taste: []};
      return S.ai({action: 'spoken', bio: bio, brief: P.brief, pocket: P.pocket, onePov: P.onePov, taste: P.taste, say: (wish && wish.say) || '', paste: rmx ? String(wish.paste).slice(0, 1200) : '',
        examples: ex, n: n, avoid: avoid.map(function (x) { return String(x || '').replace(/\s+/g, ' ').trim().slice(0, 200); }), lang: lang}).then(function (j) {
        (j.texts || []).forEach(function (s) { s = String(s || '').trim(); if (!s) return; var q = mkK(s);
          if (hk.some(function (h) { return same(q, h); }) || gk.some(function (h) { return same(q, h); })) { GEN.drop++; back.unshift(s); return; }
          got.push(s); gk.push(rmx ? {k: q.k, w: {}, g: {}} : q); });
        if (got.length < want && calls < 2) { srcPaint(); return round(); }
      }); };
    return round().then(function () { got = got.slice(0, want); GEN.made = got.length; GEN.calls = calls; GEN.live = false; A.spLast = Object.assign({}, GEN); delete A.spLast.live; return got; },
      function (e) { GEN.live = false; GEN.fail = 1; throw e; });
  }
  /* the grid holds up to nine videos; which ones ✨ New texts rewrites: the ticked ones; with nothing ticked by hand, the ones not filmed
     yet (all nine once all are filmed), like Clip's parts not saved yet */
  var CAP = 9, SPSEL = null;
  function mkText(s, pk) { var o = {id: 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), text: s, at: Date.now()}; if (pk) o.pk = pk; return o; }
  /* a saved video's text is a win: the text brain sends it back as your taste next time */
  function won(x) { if (x && x.text && W.StudioAcc.win) W.StudioAcc.win(x.text, 'spoken', x.pk); }
  /* only the nine in the grid are shown anywhere (grid, For You, camera arrows); 1 Dec 2026 Emmanuel removed Older texts */
  function vis() { return texts().slice(0, CAP); }
  if (W.StudioAcc && W.StudioAcc.onLikes) W.StudioAcc.onLikes(function () { paint(); });   /* a like removed in Your texts redraws the hearts */
  function idxOf(id) { var l = texts(); for (var k = 0; k < l.length; k++) if (l[k].id === id) return k; return -1; }
  function selIds0() { var l = texts().slice(0, CAP), w = l.filter(function (x) { return !x.done && !takeOf(x.id); }); return (w.length ? w : l).map(function (x) { return x.id; }); }
  function selIds() { if (!SPSEL) return selIds0(); return texts().filter(function (x) { return SPSEL[x.id]; }).map(function (x) { return x.id; }); }
  /* 30 Nov 2026, night (Emmanuel: "generate new text whilst I'm in the camera mode. Just like in the B-roll ... click on the refresh"):
     one new text in the account's style takes this text's place (its notes go with the old text) */
  function newText(i, done) {
    if (BUSY) return; var x = texts()[i]; if (!x) return; BUSY = true; S.toast(t('writing')); srcPaint();
    gen(1, x.pk || undefined).then(function (got) {
      var nt = got[0]; if (!nt) return S.toast(t('noNew'));
      var k = idxOf(x.id); if (k < 0) return; seen(x.text); var nx = mkText(nt, GEN.pk); texts().splice(k, 1, nx); if (SPSEL && SPSEL[x.id]) { delete SPSEL[x.id]; SPSEL[nx.id] = 1; } save();
    }).catch(aiErr).then(function () { BUSY = false; if (done) done(); paint(); });
  }
  /* the text as it sits on the video (DOM): white, bold, a dark outline, centred near the top */
  function ttlHTML() { if (!ttlOn()) return ''; var x = TTL(); return '<div class="sp-ttl' + (isLt(x.col) ? ' lt' : '') + '" style="color:' + esc(x.col || '#000000') + '"><span>' + esc(String(x.text).trim()) + '</span></div>'; }
  function isLt(c) { return /^#?f{3,6}$/i.test(String(c || '').trim()); }
  function overlay(s) { var P = POS(); return ttlHTML() + '<div class="sp-tx" style="left:' + (xFor(s, P) * 100).toFixed(2) + '%;top:' + (P.y * 100) + '%;font-size:' + (P.s / 3.9).toFixed(2) + 'cqw"><span>' + esc(s).replace(/\n/g, '<br>') + '</span></div>'; }

  /* 1 Dec 2026, late: the same two buttons as Clip. ✨ New texts (n) for the ticked videos; next to it what comes next for them, the way
     Clip's 🎬 Make → 📲 Save does: 📲 Save n while recorded takes wait to be saved, else 🎙 Record n (opens the camera on the first ticked
     video not recorded yet). ＋ Write, AI photo and your viral videos moved into ⚙︎ Settings › More. */
  function spBar() {
    var top = texts().slice(0, CAP), sel = selIds(), nSel = sel.length, ids = {}; sel.forEach(function (id) { ids[id] = 1; });
    var a = '<button class="btn pri" data-sp="more"' + (BUSY ? ' disabled' : '') + '>' + esc(BUSY ? t('writing') : t('newT')) + (SPSEL && !BUSY ? ' (' + nSel + ')' : '') + '</button>';
    var ns = TAKES.filter(function (k) { return k.out && !k.saved; }).length;
    var toRec = top.filter(function (x) { return ids[x.id] && x.text && !takeOf(x.id); }), b;
    if (ns) b = '<button class="btn pri" id="spSaveAll" data-sp="saveall">' + esc(t('saveN', {n: ns})) + '</button>';
    else if (toRec.length) b = '<button class="btn" data-sp="recsel">' + esc(toRec.length === 1 ? t('rec1') : t('recN', {n: toRec.length})) + '</button>';
    else b = '<button class="btn" disabled>' + esc(t('pickV')) + '</button>';
    return '<div class="vm-acts sp-acts">' + a + b + '</div>';
  }
  /* 2 Dec 2026 (Eman: "like when ChatGPT or Claude is working and you see what's happening"): under ✨ New texts, while writing, the steps
     really taken; afterwards "Built from", closed, with what was really sent. Nothing here is a guess: the numbers are GEN's. */
  var SRCO = false;
  function srcHTML() {
    var g = GEN && GEN.live ? GEN : (GEN && !GEN.fail ? GEN : A && A.spLast); if (!g) return '';
    var exL = t('srcEx', {s: g.src, n: g.ex}), stL = g.style ? t('srcStyle', {s: g.style}) + (g.pk ? ' · ' + g.pk : g.pkAll ? ' · ' + t('allTp') : '') : t('srcNoStyle'); if (g.one) stL += ' · ' + t('povOne');
    if (g.live) {
      var r = function (ok, s) { return '<li class="' + (ok ? 'ok' : 'go') + '"><i>' + (ok ? '✓' : '') + '</i>' + esc(s) + '</li>'; };
      return '<div class="sp-src sp-live" role="status" aria-live="polite"><ul>' + r(1, t('stRead', {s: g.src, n: g.ex})) + r(1, stL) + (g.taste ? r(1, t('stTaste', {n: g.taste})) : '') +
        r(1, t('stSkip', {n: g.have})) + r(0, g.drop ? t('stAgain', {n: g.drop}) : t('stWrite', {n: g.want})) + '</ul></div>';
    }
    var row = function (k, v) { return '<li><b>' + esc(k) + '</b><span>' + esc(v) + '</span></li>'; };
    return '<details class="sp-src"' + (SRCO ? ' open' : '') + '><summary><span>' + esc(t('built')) + '</span><em>' + esc(g.src + ' · ' + t('plN', {p: g.ex}) + ' · ' + String(g.lang || '').toUpperCase()) + '</em></summary><ul>' +
      row(t('kSrc'), exL + (g.srcN > g.ex ? ' ' + t('srcOf', {n: g.srcN}) : '') + (g.own ? ' · ' + t('srcOwn', {n: g.own}) : '') + (g.ex ? '' : ' · ' + t('srcNone'))) +
      row(t('kStyle'), stL) +
      row(t('kTaste'), g.taste ? t('srcTaste', {n: g.taste}) : '—') +
      row(t('kNew'), t('srcMade', {n: g.made, h: g.have}) + (g.drop ? ' · ' + t('srcDrop', {n: g.drop}) : '')) +
      row(t('kLang'), String(g.lang || '').toUpperCase()) +
      row(t('kNot'), t('srcNot')) + '</ul></details>';
  }
  function srcPaint() {
    if (!HOST || !HOST.isConnected) return;
    var bar = HOST.querySelector('.sp-acts'); if (bar) bar.outerHTML = spBar();
    var o = HOST.querySelector('.sp-src'), h = srcHTML();
    if (o) { if (h) o.outerHTML = h; else o.remove(); } else if (h) { bar = HOST.querySelector('.sp-acts'); if (bar) bar.insertAdjacentHTML('afterend', h); }
  }
  /* ---------- the grid ---------- */
  /* 9 Dec 2026 (Emmanuel: "make it all one thing ... There doesn't need to be a spoken section"): in the one profile this file is the
     camera, the review, the Descript-style edit and the videos you recorded. Its grid there shows only recorded videos, as more tiles of
     the same profile grid; the thumbnail shelf, its settings, its own ✨ New texts and its chat dock are not drawn. */
  var ONE = false;
  function paintOne() {
    var rec = []; texts().forEach(function (x, i) { var tk = takeOf(x.id); if (tk) rec.push([x, i, tk]); });
    HOST.innerHTML = rec.length ? '<div class="vm-grid one-grid sp-grid one-rec">' + rec.map(function (q) { var x = q[0], tk = q[2], bg = thumbUrl(tk) || THUMB;
      return '<button class="vm-tile sp-tile sp-hastake" data-sp="tfeed" data-i="' + q[1] + '" aria-label="' + esc(t('playTake') + ': ' + x.text) + '"><div class="sp-cv"' + (bg ? ' style="background-image:url(&quot;' + bg + '&quot;)"' : '') + '>' + overlay(x.text) + '</div><span class="sp-play1" aria-hidden="true">▶</span><span class="sp-tb" data-take="' + tk.id + '"></span></button>'; }).join('') + '</div>' : '';
    TAKES.forEach(function (tk) { HOST.querySelectorAll('[data-take="' + tk.id + '"]').forEach(function (el) { takeBadge(el, tk); }); });
  }
  /* Record from a part of a B-roll: the hook is the text on screen, the rest are the notes (open when there are any). The text goes to
     the front of this account's spoken texts; one not filmed yet makes room at the end, so the list stays at nine. */
  function record(acc, o) {
    if (acc) A = acc; if (!A) return false; var txt = String(o && o.text || '').trim(); if (!txt) return false;
    var l = texts(), i = -1; l.forEach(function (x, k) { if (i < 0 && x.text === txt && !takeOf(x.id)) i = k; });
    if (i < 0) { var x0 = mkText(txt, o.pk); l.unshift(x0); i = 0; for (var k = l.length - 1; k > 0 && l.length > CAP; k--) if (!takeOf(l[k].id) && !l[k].done) l.splice(k, 1); }
    if (o.notes) l[i].notes = String(o.notes).slice(0, 2000); save();
    openRec(i); if (REC && l[i].notes) { REC.notes = true; recPaint(); } return !!REC;
  }
  function paint() {
    if (!HOST || !HOST.isConnected) return;
    if (ONE) return paintOne();
    var list = texts(), learned = (A.myViral || []).length;
    /* 1 Dec 2026 (Emmanuel: "Spoken ... look and work like Clips"): the thumbnail shelf on top (like the B-roll shelf), the settings, ✨ New
       texts for the ticked videos, ＋ to write, ⋯ for the AI photo and your viral videos; then up to nine videos, each with its tick and ↻.
       Tapping a video still opens the camera (or plays your take). 1 Dec 2026, late (Emmanuel: "I don't need that mechanism ... I'm not going to swipe through that"): no Older texts list; texts
       beyond nine from before stay saved but are not shown. */
    var on = {}; selIds().forEach(function (id) { on[id] = 1; });
    var shelf = thShelf(), nSel = selIds().length, top = list.slice(0, CAP);
    if (DOCK()) StudioChat.remote('spoken', allRemoteHTML());
    var tile = function (x, i) {
      var tk = takeOf(x.id), bg = (tk && thumbUrl(tk)) || THUMB;
      return '<div class="vm-t2 sp-t2' + (on[x.id] ? ' on' : '') + (tk || x.done ? ' used' : '') + '"><button class="vm-tile sp-tile' + (x.done && !tk ? ' sp-done' : '') + (tk ? ' sp-hastake' : '') + '" data-sp="' + (tk ? 'tfeed' : 'rec') + '" data-i="' + i + '" aria-label="' + esc((tk ? t('playTake') + ': ' : '') + x.text) + '"><div class="sp-cv"' + (bg ? ' style="background-image:url(&quot;' + bg + '&quot;)"' : '') + '>' + overlay(x.text) + '</div>' +
        (tk ? '<span class="sp-play1" aria-hidden="true">▶</span><span class="sp-tb" data-take="' + tk.id + '"></span>' : x.done ? '<span class="sp-ok">✓</span>' : '') + '</button>' +
        '<div class="vm-tb"><button class="vm-sel" data-sp="tsel" data-id="' + esc(x.id) + '" aria-pressed="' + !!on[x.id] + '" aria-label="' + esc(t('tick')) + '"><span>' + (on[x.id] ? '✓' : '') + '</span></button>' +
        (W.StudioAcc && W.StudioAcc.likeBtn ? W.StudioAcc.likeBtn('data-sp', 'data-id="' + esc(x.id) + '"', x.text) : '') +
        '<button class="vm-re" data-sp="reone" data-i="' + i + '" aria-label="' + esc(t('reOne')) + '"' + (BUSY ? ' disabled' : '') + '>↻</button></div>' +
        '<button class="sp-image-save" data-sp="saveimg" data-i="' + i + '" aria-label="' + esc(t('saveImage')) + '"' + (bg ? '' : ' disabled') + '>' + esc(t('saveImage')) + '</button></div>';
    };
    var ph = '';
    for (var e = top.length; e < CAP; e++) ph += '<div class="vm-t2 sp-t2 sp-ph"><button class="vm-tile sp-tile" data-sp="write" aria-label="' + esc(t('write')) + '"><div class="sp-cv"' + (THUMB ? ' style="background-image:url(&quot;' + THUMB + '&quot;)"' : '') + '></div><b class="vm-nt">' + esc(t('noText')) + '</b></button><div class="vm-tb" aria-hidden="true"><button class="vm-sel" tabindex="-1" disabled><span></span></button>' + (W.StudioAcc && W.StudioAcc.likeBtn ? '<button class="vm-lk" tabindex="-1" disabled>♡</button>' : '') + '<button class="vm-re" tabindex="-1" disabled>↻</button></div></div>';
    var sh0 = HOST.querySelector('.vm-shelf'), sl = sh0 ? sh0.scrollLeft : -1;
    HOST.innerHTML = '<p class="vm-store">' + esc(t('storeN', {n: shelf.length}) + (shelf.length ? ' · ' + t('usedMB', {n: thMB()}) : '')) + '</p>' +
      '<div class="vm-shelf sp-shelf" aria-label="' + esc(t('thumbs')) + '"><label class="vm-cd vm-add"><input type="file" accept="image/*" hidden id="spFileP"><span>＋</span><b>' + esc(t('addThumb')) + '</b></label>' +
        shelf.map(function (x) { return '<button class="vm-cd' + (x.id === A.spThumbSel ? ' on' : '') + '" data-sp="thsel" data-id="' + esc(x.id) + '" aria-pressed="' + (x.id === A.spThumbSel) + '"><img alt="" src="' + esc(THS[x.id]) + '"><em data-sp="thrm" data-id="' + esc(x.id) + '" aria-label="✕">✕</em></button>'; }).join('') + '</div>' +
      (shelf.length ? '' : '<p class="note sp-thn">' + esc(t('photoAdd')) + '</p>') +
      setHTML() +
      spBar() + srcHTML() +
      (list.length ? '<div class="vm-views" role="group"><button class="pill acc" data-sp="vgrid" aria-pressed="true">' + esc(t('vGrid')) + '</button><button class="pill" data-sp="vfeed" aria-pressed="false">' + esc(t('vFeed')) + '</button>' + (W.StudioAcc && W.StudioAcc.likesPill ? W.StudioAcc.likesPill('data-sp') : '') + '</div>' : '<p class="note sp-thn">' + esc(t('empty')) + '</p>') +
      '<div class="vm-grid vm-g2 sp-grid">' + top.map(function (x, i) { return tile(x, i); }).join('') + ph + '</div>' +
      (list.length ? '<p class="note sp-thn">' + esc(t('pickNote')) + '</p>' : '');
    var sh = HOST.querySelector('.vm-shelf');
    if (sh) { sh.onscroll = function () { thFocus(sh); }; if (sl >= 0) sh.scrollLeft = sl; else { var onc = sh.querySelector('.vm-cd.on'); if (onc) sh.scrollLeft = Math.max(0, onc.offsetLeft - (sh.clientWidth - onc.offsetWidth) / 2); } thFocus(sh); }
    var fp = D.getElementById('spFileP'); if (fp) fp.onchange = function () { var x = fp.files && fp.files[0]; fp.value = ''; if (x) toThumb(x).then(setThumb).catch(function () { }); };
    var sd = HOST.querySelector('.sp-set'); if (sd) sd.ontoggle = function () { SETO = sd.open; };
    var sr = HOST.querySelector('details.sp-src'); if (sr) sr.ontoggle = function () { SRCO = sr.open; };
    var ti = D.getElementById('spTtl'); if (ti) { ti.value = TTL().text || ''; ti.oninput = function () { TTL().text = ti.value.slice(0, 80); save(); HOST.querySelectorAll('.sp-ttl span').forEach(function (s0) { s0.textContent = TTL().text.trim(); }); };
      ti.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); ti.blur(); } }; ti.onchange = function () { var x = TTL(); if (x.text.trim() && !x.on) x.on = true; save(); SETO = true; paint(); }; }
    TAKES.forEach(function (tk) { HOST.querySelectorAll('[data-take="' + tk.id + '"]').forEach(function (el) { takeBadge(el, tk); }); });
  }
  function pickPhoto() {
    var f = D.createElement('input'); f.type = 'file'; f.accept = 'image/*';
    f.onchange = function () { var x = f.files && f.files[0]; if (x) toThumb(x).then(setThumb).catch(function () { }); };
    f.click();
  }
  function writeDlg(i) {
    var x = i != null ? texts()[i] : null;
    S.dlg('<h2>' + esc(t('newText')) + '</h2><textarea id="spW" style="min-height:120px">' + esc(x ? x.text : '') + '</textarea><p class="note">' + esc(t('notes') + ': ' + t('notesPh')) + '</p><textarea id="spWn" style="min-height:90px">' + esc(x ? x.notes || '' : '') + '</textarea><div class="btns">' + (x ? '<button class="btn" data-sp="wdel" data-i="' + i + '">' + esc(t('del')) + '</button>' : '<button class="btn" data-sp="wcancel">' + esc(t('cancel')) + '</button>') + '<button class="btn pri" data-sp="wsave" data-i="' + (i == null ? '' : i) + '">' + esc(t('save')) + '</button></div>');
  }
  /* "Your viral videos": paste many links at once; each one is read (studio-ai "words": its text on screen and spoken words) */
  function viralDlg() {
    var n = (A.myViral || []).length;
    S.dlg('<h2>' + esc(t('viral')) + '</h2><p class="note">' + esc(t('viralSub')) + '</p><textarea id="spV" inputmode="url" autocapitalize="off" style="min-height:120px" placeholder="https://www.tiktok.com/@…"></textarea>' +
      (n ? '<p class="note">' + esc(t('viralN', {n: n})) + '</p>' : '') + '<p class="note" id="spVp"></p><div class="btns"><button class="btn" data-sp="wcancel">' + esc(t('done')) + '</button><button class="btn pri" data-sp="vgo">' + esc(t('viralGo')) + '</button></div>');
  }
  function viralGo(btn) {
    var links = String((D.getElementById('spV') || {}).value || '').split(/\s+/).filter(function (u) { return /^https:\/\/([a-z0-9-]+\.)*(tiktok\.com|instagram\.com)\//i.test(u); }).slice(0, 30);
    if (!links.length) return; btn.disabled = true; A.myViral = A.myViral || [];
    var have = {}, i = 0; A.myViral.forEach(function (v) { have[v.link] = 1; });
    var p = D.getElementById('spVp');
    links.reduce(function (pr, u) { return pr.then(function () { i++; if (p) p.textContent = t('reading', {a: i, b: links.length}); if (have[u]) return;
      return S.ai({action: 'words', link: u}).then(function (j) { if (j.onscreen || j.transcript || j.caption) A.myViral.push({link: u, onscreen: j.onscreen || '', hook: (j.onscreen || j.caption || '').split('\n')[0].slice(0, 200), transcript: (j.transcript || '').slice(0, 1000), at: Date.now()}); }).catch(function (e) { if (/limit|sign_in/.test(String(e && e.message))) { aiErr(e); throw e; } }); }); }, Promise.resolve())
      .catch(function () { }).then(function () { A.myViral = A.myViral.slice(-60); save(); S.dlgClose(); paint(); });
  }

  /* ---------- For You (30 Nov 2026, night). Emmanuel: "I also want the FYP view for the spoken words ... scroll through it, look at it,
     read it, click to record, or keep swiping ... scroll, swipe, and save ... save each video individually". Every text full screen, one
     under the other: your take plays where there is one (sound on a tap), else your photo with the text. On the right like TikTok:
     Record, New text, Save. ---------- */
  var FD = null;
  function feedOpen(start) {
    if (FD || !texts().length) return;
    var ov = D.createElement('div'); ov.className = 'sp-feed'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', t('vFeed'));
    FD = {ov: ov, cur: -1, io: null, muted: true};
    feedPaint(); D.body.appendChild(ov); D.documentElement.classList.add('sp-feed-on');
    var list = ov.querySelector('.sf-list'), s0 = ov.querySelector('.sf-s[data-i="' + (start || 0) + '"]'); if (s0) list.scrollTop = s0.offsetTop;
    ov.addEventListener('click', function (e) {
      var b = e.target.closest('[data-sf]');
      if (!b) { if (e.target.closest('.sf-fr')) { FD.muted = !FD.muted; ov.querySelectorAll('video').forEach(function (v) { v.muted = FD.muted; }); var v0 = ov.querySelector('.sf-s.on video'); if (v0 && !FD.muted) v0.play().catch(function () { }); ov.classList.add('snd'); } return; }
      var k = b.dataset.sf, i = +b.dataset.i, x = texts()[i];
      if (k === 'x') return feedClose();
      if (k === 'rec') { feedClose(); return openRec(i); }
      if (k === 'renew') { b.classList.add('spin'); return newText(i, function () { if (FD) { var keep = FD.cur; FD.cur = -1; feedPaint(); var sc = FD.ov.querySelector('.sf-s[data-i="' + i + '"]'); if (sc) FD.ov.querySelector('.sf-list').scrollTop = sc.offsetTop; feedPlay(i); } }); }
      if (k === 'like') { if (x && x.text && W.StudioAcc && W.StudioAcc.like) { var on1 = W.StudioAcc.like(x.text, 'spoken', x.pk); b.classList.toggle('on', on1); b.setAttribute('aria-pressed', on1); b.querySelector('span').textContent = on1 ? '♥' : '♡'; paint(); } return; }
      if (k === 'saveimg') return saveImageFor(vis()[i]);
      if (k === 'save') return saveTakes([x && takeOf(x.id)]).then(function () { if (FD) feedPaint(true); });
    });
    ov.addEventListener('keydown', function (e) { if (e.key === 'Escape') feedClose(); });
    feedPlay(start || 0);
    try { ov.querySelector('.sf-x').focus({preventScroll: true}); } catch (e) { }
  }
  function feedPaint(keepScroll) {
    if (!FD) return; var list0 = FD.ov.querySelector('.sf-list'), top = list0 ? list0.scrollTop : 0;
    FD.ov.innerHTML = '<div class="sf-list">' + vis().map(function (x, i) {
      var tk = takeOf(x.id), st = takeState(tk), imageSrc = THUMB || (tk && tk.thumb) || '';
      return '<section class="sf-s" data-i="' + i + '"><div class="sf-fr"><div class="sp-cv"' + (THUMB ? ' style="background-image:url(&quot;' + THUMB + '&quot;)"' : '') + '>' + (tk && tk.out ? '' : overlay(x.text)) + '</div></div>' +
        '<div class="sf-side"><button class="sf-b" data-sf="saveimg" data-i="' + i + '" aria-label="' + esc(t('saveImage')) + '"' + (imageSrc ? '' : ' disabled') + '><span>⇩</span><small>' + esc(t('saveImage')) + '</small></button>' +
        '<button class="sf-b" data-sf="rec" data-i="' + i + '"><span>🎙</span><small>' + esc(t('recS')) + '</small></button>' +
        (W.StudioAcc && W.StudioAcc.isLiked ? '<button class="sf-b sf-lk' + (W.StudioAcc.isLiked(x.text) ? ' on' : '') + '" data-sf="like" data-i="' + i + '" aria-pressed="' + W.StudioAcc.isLiked(x.text) + '"><span>' + (W.StudioAcc.isLiked(x.text) ? '♥' : '♡') + '</span><small>' + esc(t('likeS')) + '</small></button>' : '') +
        '<button class="sf-b" data-sf="renew" data-i="' + i + '"><span>↻</span><small>' + esc(t('newS')) + '</small></button>' +
        (tk ? '<button class="sf-b sf-save" data-sf="save" data-i="' + i + '"><span data-take="' + tk.id + '"></span><small>' + esc(st === 'saved' ? t('saved') : st === 'making' ? t('bgShort') : t('saveS')) + '</small></button>' : '') + '</div>' +
        '<p class="sf-meta">' + (i + 1) + ' / ' + vis().length + (x.done ? ' · ✓' : '') + '</p></section>';
    }).join('') + '</div><button class="sf-x" data-sf="x" aria-label="' + esc(t('back')) + '">‹</button><p class="sf-snd">🔇 ' + esc(t('tapSound')) + '</p>';
    TAKES.forEach(function (tk) { FD.ov.querySelectorAll('[data-take="' + tk.id + '"]').forEach(function (el) { takeBadge(el, tk); }); });
    var list = FD.ov.querySelector('.sf-list'); if (keepScroll) list.scrollTop = top;
    try { if (FD.io) FD.io.disconnect(); FD.io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting && e.intersectionRatio > 0.6) feedPlay(+e.target.dataset.i); }); }, {root: list, threshold: [0.6]}); FD.ov.querySelectorAll('.sf-s').forEach(function (x) { FD.io.observe(x); }); } catch (e) { }
    if (keepScroll && FD.cur >= 0) { var c = FD.cur; FD.cur = -1; feedPlay(c); }
  }
  /* only the slide in view plays its take */
  function feedPlay(i) {
    if (!FD || FD.cur === i) return; FD.cur = i;
    FD.ov.querySelectorAll('.sf-s').forEach(function (sc) {
      var on = +sc.dataset.i === i; sc.classList.toggle('on', on); var v = sc.querySelector('video');
      if (!on) { if (v) { v.pause(); v.removeAttribute('src'); v.load(); v.remove(); } return; }
      var x = texts()[i], tk = x && takeOf(x.id); if (!tk) return;
      if (!tk.url) tk.url = URL.createObjectURL(tk.raw); if (tk.out && !tk.outUrl) tk.outUrl = URL.createObjectURL(tk.out);
      v = D.createElement('video'); v.className = 'sf-v' + (!tk.out && tk.mir ? ' mir' : ''); v.playsInline = true; v.setAttribute('playsinline', ''); v.loop = true; v.muted = FD.muted; v.src = tk.out ? tk.outUrl : tk.url;
      var cv = sc.querySelector('.sp-cv'); cv.insertBefore(v, cv.firstChild); v.play().catch(function () { });
    });
  }
  function feedClose() {
    if (!FD) return; var f = FD; FD = null; try { f.io && f.io.disconnect(); } catch (e) { }
    f.ov.querySelectorAll('video').forEach(function (v) { try { v.pause(); v.removeAttribute('src'); v.load(); } catch (e) { } });
    f.ov.remove(); D.documentElement.classList.remove('sp-feed-on'); VIEW = 'grid'; paint();
  }

  /* ---------- the recorder ---------- */
  /* ---------- the recorder (rebuilt 30 Nov 2026, evening) ----------
     Emmanuel: "the voice doesn't work at all. I recorded myself and there was no voice ... the quality needs to be immaculate ... better
     than TikTok and even the Apple camera ... the format ... is not actually TikTok format ... a front camera flashlight, just like
     Snapchat ... bullet points or transcript ... appear from the bottom ... sticky notes ... reach with one thumb ... the universal remote
     ... missing from the spoken text ... beautifully placed, just like Apple would do it, or TikTok".
     What changed:
     - The camera itself is recorded (its own picture and the microphone, 12 Mbit/s, 192 kbit/s sound), no longer a drawing of it: the
       drawn copy lost the sound on iPhones. The microphone is raw (no call filters: those make a voice thin and wobbly).
     - Saving makes the finished video: 1080x1920, the text burned in where it sits, the sound cleaned like a studio voice (low rumble
       out, a little presence, a gentle compressor, loudness to -1 dB). It is made in the background while the take plays, so Save is
       one tap. Where a phone cannot, it falls back step by step and never saves a video without the voice.
     - The camera fills the screen like TikTok: what a tall phone shows of a 9:16 video; the text stays inside what TikTok shows.
     - Tools on the right like TikTok (flip, flash, read aloud, text, photo); notes bottom left under the thumb; the round button in the
       middle. */
  function recMime() { var M = W.MediaRecorder; if (!M) return ''; return ['video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].filter(function (m) { try { return M.isTypeSupported(m); } catch (e) { return false; } })[0] || ''; }
  function wrap(x, s, maxW) { var out = []; String(s || '').split('\n').forEach(function (para) { var line = ''; para.split(/\s+/).forEach(function (w) { var tryL = line ? line + ' ' + w : w; if (x.measureText(tryL).width > maxW && line) { out.push(line); line = w; } else line = tryL; }); out.push(line); }); return out; }
  var FONT = '700 {s}px system-ui, -apple-system, "SF Pro Display", "Helvetica Neue", sans-serif';
  var TXW = 0.78;   /* the text's width in the 9:16 frame: a tall phone shows ~82 % of a TikTok video's width */
  /* 10 Dec 2026 (Emmanuel: "the remote, where I can move the text ... middle, left, right, center, text size ... The interfaces need to
     look the same"): the text moves as far as it fits, like in Clip. Its place is one for all texts (A.spPos); each text keeps by its own
     widest line inside the part of the frame a tall phone shows (TikTok crops a 9:16 video's sides there: about 82 % stays, see TXW), so a
     short text can sit left or right and a long one stays where all of it shows. Before, the whole 78 % block could be moved to 0.42-0.58
     whatever the text, which let a wide line run off a tall phone's screen; such a text now comes back into view. */
  var XL = 0.095, XR = 0.905, MX = null;
  function wide(s, size) {   /* the widest line of the wrapped text, as a part of the frame's width */
    try { MX = MX || D.createElement('canvas').getContext('2d'); MX.font = FONT.replace('{s}', size); var m = 0; wrap(MX, s, 390 * TXW).forEach(function (l) { m = Math.max(m, MX.measureText(l).width); }); return Math.max(0.02, Math.min(TXW, m / 390)); } catch (e) { return TXW; }
  }
  function xIn(x, w) { var lo = XL + w / 2, hi = XR - w / 2; return lo >= hi ? 0.5 : Math.max(lo, Math.min(hi, x)); }
  function xFor(s, P) { return xIn(P.x, wide(s, P.s)); }
  /* one step of any remote (the joystick under the chat, the camera's row, the chat's words). The shared place goes as far as the
     narrowest text can (s0: only this text, in the camera, where it is the one you see), so a press never goes into nothing. */
  function nudge(dx, dy, s0) {
    var P = POS(), w = TXW; (s0 != null ? [{text: s0}] : texts()).forEach(function (x) { if (x && String(x.text || '').trim()) w = Math.min(w, wide(x.text, P.s)); });
    var lo = XL + w / 2, hi = XR - w / 2; P.x = Math.max(lo, Math.min(hi, Math.max(lo, Math.min(hi, P.x)) + dx)); P.y = Math.max(0.06, Math.min(0.85, P.y + dy)); setPos(P);
  }
  function drawText(x, s, w, h, P0) {
    var P = P0 || POS(), fs = P.s * w / 390, lh = fs * 1.22; x.font = FONT.replace('{s}', fs); x.textAlign = 'center'; x.textBaseline = 'middle';
    var ls = wrap(x, s, w * TXW), y0 = P.y * h + lh / 2, mw = 0; ls.forEach(function (l) { mw = Math.max(mw, x.measureText(l).width); });
    var cx = xIn(P.x, Math.max(0.02, Math.min(TXW, mw / w))) * w;   /* 10 Dec 2026: as far left or right as this text fits */
    x.lineJoin = 'round'; x.lineWidth = fs * 0.14; x.strokeStyle = 'rgba(0,0,0,.6)'; x.fillStyle = '#fff';
    ls.forEach(function (l, i) { var y = y0 + i * lh; x.shadowColor = 'rgba(0,0,0,.55)'; x.shadowBlur = fs * 0.35; x.strokeText(l, cx, y); x.shadowBlur = 0; x.fillText(l, cx, y); });
    if (P.ttl && P.ttl.text) drawTtl(x, P.ttl, w, h);
  }
  /* the title on screen, drawn exactly like Clip draws it: small, centred, at the top (under TikTok's Following | For You) */
  var TTL_Y = 0.113, TTL_SIZE = 13;
  function drawTtl(x, T0, w, h) {
    var fs = TTL_SIZE * w / 390, col = T0.col || '#000000';
    x.save(); x.font = FONT.replace('700', '600').replace('{s}', fs); x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowBlur = 0; x.lineWidth = 0;
    var ls = wrap(x, T0.text, w * 0.86).slice(0, 2), lh = fs * 1.2, y0 = TTL_Y * h - (ls.length - 1) * lh / 2;
    if (!isLt(col)) { x.shadowColor = 'rgba(255,255,255,.35)'; x.shadowBlur = fs * 0.25; } else { x.shadowColor = 'rgba(0,0,0,.55)'; x.shadowBlur = fs * 0.25; }
    x.fillStyle = col; ls.forEach(function (l, k) { x.fillText(l, w / 2, y0 + k * lh); }); x.restore();
  }
  function cover(x, v, w, h, mirror) { var vw = v.videoWidth || w, vh = v.videoHeight || h, s = Math.max(w / vw, h / vh); x.save(); if (mirror) { x.translate(w, 0); x.scale(-1, 1); } x.drawImage(v, (w - vw * s) / 2, (h - vh * s) / 2, vw * s, vh * s); x.restore(); }
  function lang(s) { return /[äöüßÄÖÜ]|\b(ich|nicht|und|du|das|ist)\b/i.test(s) ? 'de-DE' : /[ñ¿¡]|\b(que|el|los|las|una|por)\b/i.test(s) ? 'es-ES' : (L === 'de' ? 'de-DE' : L === 'es' ? 'es-ES' : 'en-US'); }
  function say(s) { if (W.StudioMember && StudioMember.ok() === false) return StudioMember.sheet('ai');   /* 3 Dec 2026: read-aloud is for members */
    try { var u = new SpeechSynthesisUtterance(s); u.lang = lang(s); u.rate = 0.95; W.speechSynthesis.cancel(); W.speechSynthesis.speak(u); } catch (e) { } }
  var IC = {
    flip: '<svg viewBox="0 0 24 24"><path d="M4 9a8 8 0 0 1 14.5-3.5L20 7M20 3v4h-4M20 15a8 8 0 0 1-14.5 3.5L4 17M4 21v-4h4"/></svg>',
    flash: '<svg viewBox="0 0 24 24"><path d="M13 2 5 14h6l-1 8 8-12h-6z"/></svg>',
    read: '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9zM16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>',
    text: '<svg viewBox="0 0 24 24"><path d="M4 7V5h16v2M12 5v14M9 19h6"/></svg>',
    photo: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-8 8"/></svg>',
    notes: '<svg viewBox="0 0 24 24"><path d="M5 4h14v11l-5 5H5z"/><path d="M14 20v-5h5M8.5 9h7M8.5 12.5h4"/></svg>',
    renew: '<svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5"/></svg>',
    upload: '<svg viewBox="0 0 24 24"><path d="M12 16V4M7 9l5-5 5 5M5 20h14"/></svg>',
    phone: '<svg viewBox="0 0 24 24"><rect x="6" y="2.5" width="12" height="19" rx="2.5"/><circle cx="12" cy="11" r="3"/><path d="M10 18.5h4"/></svg>',
    mic: '<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>',
    her: '<svg viewBox="0 0 24 24"><path d="M12 3.5c4.4 0 7.5 3.2 7.5 7.2 0 3.6-2.5 6.3-5.6 6.3h-3.8C7 17 4.5 14.3 4.5 10.7c0-4 3.1-7.2 7.5-7.2z"/><circle cx="9.6" cy="10.5" r="1.1" fill="currentColor" stroke="none"/><circle cx="14.4" cy="10.5" r="1.1" fill="currentColor" stroke="none"/><path d="M8.5 17l-1 3.5M12 17v3.5M15.5 17l1 3.5"/></svg>'
  };
  /* 9 Dec 2026 (Emmanuel: "That add companion / activate companion is in our main camera, but also in the Spoken camera and the content
     creator"): her face in the rail puts her on your shoulder in this camera too (companion-cam.js, the same her as the Studio camera).
     Off until you turn her on; the choice is shared with the other cameras. With her on, the take records the picture with her in it,
     already turned like the screen shows it (so the finished video is not turned again). She is switched only before the first part. */
  function herOK() { return !!W.LowiCompanionCam; }
  function herLbl() { var n = ''; try { n = W.LowiCompanionCam.me().name; } catch (e) { } return n || t('herT'); }
  function herOn(R) { return !!(R && R.cc && R.cc.want); }
  function herPref() { try { return localStorage.getItem(W.LowiCompanionCam.ON_KEY) === '1'; } catch (e) { return false; } }

  function openRec(i) {
    if (!recMime() || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { S.toast(t('noRec')); return; }
    closeRec();
    var el = D.createElement('section'); el.id = 'spRec'; el.className = 'sp-rec'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); D.body.appendChild(el);
    el.addEventListener('scroll', function () { if (el.scrollLeft || el.scrollTop) el.scrollLeft = el.scrollTop = 0; });   /* the wider-than-screen frame never slides */
    REC = {el: el, i: i, face: 'user', stream: null, rec: null, parts: [], state: 'idle', ms: 0, t0: 0, v: D.createElement('video'), clk: 0, down: 0, blob: null, url: '', flash: false, notes: false, nedit: false, remote: false};
    REC.v.playsInline = true; REC.v.muted = true; REC.v.setAttribute('playsinline', ''); REC.v.setAttribute('muted', '');
    /* the meter's sound reader starts on this tap (phones only start sound from a tap) */
    try { var AC = W.AudioContext || W.webkitAudioContext; REC.ac = new AC(); if (REC.ac.resume) REC.ac.resume(); } catch (e) { }
    recPaint(); startCam();
  }
  function cur() { return texts()[REC.i] || {text: ''}; }
  function rb(k, lbl, on, dis) { return '<button class="sp-rb' + (on ? ' on' : '') + '" data-sp="' + k + '" aria-label="' + esc(lbl) + '"' + (on != null ? ' aria-pressed="' + !!on + '"' : '') + (dis ? ' disabled' : '') + '><small>' + esc(lbl) + '</small>' + IC[k === 'tremote' ? 'text' : k === 'asphoto' ? 'photo' : k] + '</button>'; }
  /* the notes card (1 Dec 2026, like TikTok's teleprompter: "You can move it around ... and even change the sizes"): drag it by its top
     bar, size it with the corner, A− / A+ for the letters; where it sits is kept per account. Never in the video. */
  /* 9 Dec 2026: by default the notes start under the hook (above it when the hook sits low), so they never cover it */
  function NP() { var p = (A && A.spNotesPos) || {}, hy = POS().y; return {x: p.x != null ? +p.x : 0.06, y: p.y != null ? +p.y : (hy < 0.5 ? Math.min(0.6, hy + 0.17) : 0.1), w: +p.w || 0.72, h: +p.h || 0.3, fs: +p.fs || 19}; }
  function notesHTML() {
    var R = REC, x = cur(), nt = String(x.notes || '').trim(), P = NP();
    if (!R.notes) return '';
    var body = R.nedit ? '<textarea id="spNt" class="sp-nta" placeholder="' + esc(t('notesPh')) + '">' + esc(x.notes || '') + '</textarea>'
      : nt ? '<ul>' + nt.split('\n').filter(function (l) { return l.trim(); }).map(function (l) { return '<li>' + esc(l.replace(/^\s*[-•*]\s*/, '')) + '</li>'; }).join('') + '</ul>'
      : '<p class="sp-n0">' + esc(t('notes0')) + '</p>';
    return '<div class="sp-notes" role="region" aria-label="' + esc(t('notes')) + '" style="left:' + (P.x * 100) + '%;top:' + (P.y * 100) + '%;width:' + (P.w * 100) + '%;height:' + (P.h * 100) + '%;font-size:' + P.fs + 'px">' +
      '<div class="sp-nh" data-ndrag="1"><span class="sp-ngrip" aria-hidden="true">⋮⋮</span><span class="sp-nsp"></span><button class="sp-nb" data-sp="nfs" data-d="-2" aria-label="' + esc(t('smaller')) + '">A−</button><button class="sp-nb" data-sp="nfs" data-d="2" aria-label="' + esc(t('bigger')) + '">A+</button><button class="sp-nb" data-sp="nedit">' + esc(R.nedit ? t('done') : t('nEdit')) + '</button><button class="sp-nb sp-nx" data-sp="notes" aria-label="' + esc(t('nHide')) + '">✕</button></div>' +
      '<div class="sp-nbody">' + body + '</div><span class="sp-nrs" data-nsize="1" aria-hidden="true"></span></div>';
  }
  var NDR = null;
  function nDown(e) {
    if (!REC || !e.target.closest) return false; var hd = e.target.closest('[data-ndrag],[data-nsize]'); if (!hd || e.target.closest('button')) return false;
    var card = hd.closest('.sp-notes'), r = card.getBoundingClientRect(); NDR = {id: e.pointerId, size: !!hd.dataset.nsize, x0: e.clientX, y0: e.clientY, l: r.left, t: r.top, w: r.width, h: r.height, card: card};
    try { hd.setPointerCapture(e.pointerId); } catch (x) { } e.preventDefault(); return true;
  }
  function nMove(e) {
    if (!NDR || e.pointerId !== NDR.id) return; var W0 = W.innerWidth, H0 = W.innerHeight, dx = e.clientX - NDR.x0, dy = e.clientY - NDR.y0, c = NDR.card;
    if (NDR.size) { c.style.width = Math.max(160, Math.min(W0 - NDR.l, NDR.w + dx)) + 'px'; c.style.height = Math.max(90, Math.min(H0 - NDR.t, NDR.h + dy)) + 'px'; }
    else { c.style.left = Math.max(0, Math.min(W0 - 80, NDR.l + dx)) + 'px'; c.style.top = Math.max(0, Math.min(H0 - 60, NDR.t + dy)) + 'px'; }
  }
  function nUp(e) {
    if (!NDR || e.pointerId !== NDR.id) return; var r = NDR.card.getBoundingClientRect(), W0 = W.innerWidth, H0 = W.innerHeight, P = NP(); NDR = null;
    A.spNotesPos = {x: Math.round(r.left / W0 * 1000) / 1000, y: Math.round(r.top / H0 * 1000) / 1000, w: Math.round(r.width / W0 * 1000) / 1000, h: Math.round(r.height / H0 * 1000) / 1000, fs: P.fs}; save();
  }
  function remoteHTML() {
    return '<div class="sp-remote" role="group" aria-label="' + esc(t('allT')) + '"><span>' + esc(t('allT')) + '</span><div>' +
      '<button data-sp="tsize" data-d="-2" aria-label="' + esc(t('smaller')) + '">A−</button><button data-sp="tsize" data-d="2" aria-label="' + esc(t('bigger')) + '">A+</button><i></i>' +
      '<button data-sp="tmove" data-dx="-0.03" aria-label="' + esc(t('left')) + '">←</button><button data-sp="tmove" data-dy="-0.025" aria-label="' + esc(t('up')) + '">↑</button><button data-sp="tmove" data-dy="0.025" aria-label="' + esc(t('down')) + '">↓</button><button data-sp="tmove" data-dx="0.03" aria-label="' + esc(t('right')) + '">→</button><i></i>' +
      '<button data-sp="treset" aria-label="' + esc(t('reset')) + '">⟲</button></div></div>';
  }
  /* 1 Dec 2026 (Emmanuel, with TikTok's camera: "see how the buttons, all they're tucked in very nicely ... They even have the microphone
     where when you talk, you can see that the talking is going through"): the tools stand in one column on the right like TikTok (the
     first five, the arrow opens the rest with their names), the microphone among them with its sound wave; under the thumb the phone's
     own camera, the round button, delete the last part and done. Parts like TikTok: every tap records a part, ⌫ takes the last one away. */
  function railHTML(R, idle, live) {
    var open = !!R.railOpen, items = [
      ['flip', t('flip'), null, !idle], ['flash', t('flash'), R.flash], ['mic'], ['notes', t('notes'), R.notes], ['read', t('readS'), null, live],
      ['renew', t('newS'), null, !idle], ['tremote', t('textB'), R.remote, !idle], ['upload', t('uploadS'), null, !idle], ['asphoto', t('photoS'), null, !idle]];
    if (herOK()) items.splice(1, 0, ['her', herLbl(), herOn(R), !idle]);   /* her face, right under Flip camera */
    return '<div class="sp-rail' + (open ? ' open' : '') + '">' + items.slice(0, open ? items.length : herOK() ? 5 : 4).map(function (x) { return x[0] === 'mic' ? micHTML() : rb(x[0], x[1], x[2], x[3]); }).join('') +
      '<button class="sp-rb sp-more" data-sp="railx" aria-expanded="' + open + '" aria-label="' + esc(open ? t('less') : t('moreT')) + '"><svg viewBox="0 0 24 24"><path d="' + (open ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6') + '"/></svg></button></div>';
  }
  function segBar(R) {
    var segs = R.segs || [], live = R.state === 'rec', tot = segs.reduce(function (a, g) { return a + g.ms; }, 0) + (live ? Date.now() - R.t0 : 0), max = Math.max(60000, tot * 1.15);
    return '<div class="sp-segs" aria-hidden="true">' + segs.map(function (g) { return '<i style="width:' + (g.ms / max * 100).toFixed(2) + '%"></i>'; }).join('') + (live ? '<i class="now" style="width:' + ((Date.now() - R.t0) / max * 100).toFixed(2) + '%"></i>' : '') + '</div>';
  }
  function recPaint() {
    var R = REC, el = R.el, n = texts().length, idle = R.state === 'idle', live = R.state === 'rec', x = cur(), parts = (R.segs || []).length, any = parts > 0 || R.state === 'paused';
    el.className = 'sp-rec' + (idle ? ' sp-idle' : '') + (live ? ' sp-live' : '') + (R.notes ? ' sp-nopen' : '');
    /* 1 Dec 2026, night (Emmanuel: "when I click on the sidebar, all of a sudden there's a black bar around it ... And then it freezes"):
       every repaint used to rebuild the whole screen and move the camera's video into a new box. iPhone WebKit then rebuilds the live
       video layer: the picture stalls and, for a moment, shows in a smaller box with black bars. The camera now sits in its own layer
       that a repaint never touches (same size and place as the frame); only the buttons and texts above it are drawn again. */
    var cl = el.firstElementChild, ui = cl && cl.nextElementSibling;
    if (!cl || !cl.classList.contains('sp-camL') || !ui || !ui.classList.contains('sp-ui')) {
      el.innerHTML = '<div class="sp-stage sp-camL" aria-hidden="true"><div class="sp-cam"></div></div><div class="sp-ui"></div>';
      cl = el.firstElementChild; ui = cl.nextElementSibling;
    }
    var cm = cl.firstElementChild; cm.className = 'sp-cam' + (R.face === 'user' ? ' mir' : '');
    if (R.v.parentNode !== cm) cm.appendChild(R.v);
    if (herOK() && (!R.cc || R.cc.dead)) { try { R.cc = W.LowiCompanionCam.attach(R.v, cm, {mirror: R.face === 'user', inset: {t: 60, b: 190, r: 62}});   /* never under the buttons */ if (herPref()) R.cc.on(true); } catch (e) { R.cc = null; } }
    if (R.cc) R.cc.mirror(R.face === 'user');
    ui.innerHTML = '<div class="sp-stage">' + (R.flash && R.face === 'user' ? '<div class="sp-flash" aria-hidden="true"></div>' : '') + overlay(x.text) + '</div>' +
      segBar(R) +
      '<div class="sp-top"><button class="sp-ic" data-sp="rclose" aria-label="' + esc(t('back')) + '">✕</button>' +
      '<span class="sp-n">' + (idle && !R.ms ? (R.i + 1) + ' / ' + n : '<span class="sp-pill' + (live ? ' on' : '') + '"><b></b><span class="sp-time">' + clock(R.ms + (live ? Date.now() - R.t0 : 0)) + '</span></span>') + '</span><span class="sp-ic sp-ghost"></span></div>' +
      railHTML(R, idle, live) +
      (R.remote && idle ? remoteHTML() : '') + notesHTML() +
      (!micTrack() && R.stream && !live && !R.micBadX ? '<div class="sp-micbad" role="alert"><span class="sp-mbt"><b>🎙 ' + esc(t(micDenied() ? 'micBad' : 'micBusy')) + '</b><small>' + esc(t(micDenied() ? 'micBadS2' : 'micBusyS')) + '</small></span>' +
        '<button class="sp-mbg" data-sp="micretry">' + esc(t('tryAgain')) + '</button><button class="sp-mbg" data-sp="michelp">?</button><button class="sp-mbx" data-sp="mbx" aria-label="' + esc(t('close')) + '">✕</button></div>' : '') +
      '<div class="sp-bot"><div class="sp-row">' +
      (idle ? '<button class="sp-side sp-native" data-sp="native">' + IC.phone + '<small>' + esc(t('phoneCam')) + '</small></button>' : '<span class="sp-side sp-ghost"></span>') +
      '<button class="sp-btn' + (live ? ' on' : '') + '" data-sp="shoot" aria-label="' + esc(t('tapHold')) + '"><i></i></button>' +
      '<span class="sp-side2">' + (any && !live ? '<button class="sp-del" data-sp="delseg" aria-label="' + esc(t('delPart')) + '">⌫</button><button class="sp-fin2" data-sp="finish" aria-label="' + esc(t('done')) + '">✓</button>' : '') + '</span></div>' +
      '<p class="sp-hint">' + esc(idle ? (n > 1 ? t('swipeHint') : t('moveHint')) : live ? t('tapHold') : t('partsHint')) + '</p></div>';
    el.scrollLeft = el.scrollTop = 0;
    if (R.v.paused && R.v.srcObject) { var pr = R.v.play(); if (pr && pr.catch) pr.catch(function () { }); }
    var ta = D.getElementById('spNt'); if (ta) { ta.oninput = function () { var y = cur(); y.notes = ta.value.slice(0, 2000); save(); }; ta.focus(); }
  }
  /* 30 Nov 2026, late (Emmanuel: "There should be a microphone button somewhere ... where I clearly can see that it's on or off"): the
     button shows On (green, bars that move with your voice), Off (you turned it off, red) or No microphone (tap to allow it). The bars
     are read from the very sound track that is recorded, so if they move, your voice is in the video. */
  /* 1 Dec 2026, the real reason the microphone never worked on any iPhone (Emmanuel: "It's not working on any phone, nobody's phone"):
     the app's sound unlock sets navigator.audioSession.type = 'ambient' (app sounds mix with the user's music, mic-session.js) and Studio
     opens in the same tab, so the page keeps that type. While it is 'ambient' iPhone WebKit refuses every microphone request at once,
     without asking (InvalidStateError, his screenshot), and plays videos by the silent switch (the silent reviews). Studio never wants
     'ambient': the type goes back to 'auto' when Studio loads and again right before every microphone request (always written: the page
     can read 'auto' while the phone still holds the old setting); if the phone still answers InvalidStateError, once more as
     'play-and-record', the type made for recording. */
  function micSess(ty) { try { var as = navigator.audioSession; if (as) as.type = ty || 'auto'; } catch (e) { } }
  micSess('auto');
  function gum(c) {
    var md = navigator.mediaDevices; if (c && c.audio) micSess('auto');
    return md.getUserMedia(c).catch(function (e) {
      if (!c || !c.audio || !e || e.name !== 'InvalidStateError' || !navigator.audioSession) throw e;
      micSess('play-and-record'); return md.getUserMedia(c);
    });
  }
  function micTrack() { var R = REC; return R && R.stream && R.stream.getAudioTracks().filter(function (k) { return k.readyState === 'live'; })[0] || null; }
  function micHTML() {
    var at = micTrack(), st = !at ? 'none' : at.enabled ? 'on' : 'off';
    return '<button class="sp-rb sp-mic ' + st + '" data-sp="mic" aria-pressed="' + (st === 'on') + '" aria-label="' + esc(st === 'on' ? t('micOn') : st === 'off' ? t('micOff') : t('micNone')) + '"><small>' + esc(st === 'on' ? t('micOnS') : st === 'off' ? t('micOffS') : t('micNoneS')) + '</small>' +
      '<span class="sp-micic">' + IC.mic + '<span class="sp-lv" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span></span></button>';
  }
  function meter() {
    var R = REC; if (!R) return; var at = micTrack(); if (!at || R.mtr === at) return; R.mtr = at;
    try { var AC = W.AudioContext || W.webkitAudioContext; R.ac = R.ac || new AC(); if (R.ac.resume) R.ac.resume();
      if (R.msrc) try { R.msrc.disconnect(); } catch (e) { }
      R.msrc = R.ac.createMediaStreamSource(new MediaStream([at])); var an = R.ac.createAnalyser(); an.fftSize = 512; R.msrc.connect(an); R.an = an;
      var buf = new Float32Array(an.fftSize);
      var loop = function () { if (REC !== R || R.an !== an) return; an.getFloatTimeDomainData(buf); var sum = 0; for (var i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
        var lv = Math.min(1, Math.sqrt(sum / buf.length) * 9), bars = R.el.querySelectorAll('.sp-lv i');
        for (var j = 0; j < bars.length; j++) bars[j].style.transform = 'scaleY(' + Math.max(0.18, Math.min(1, lv * (1.4 - Math.abs(j - 2) * 0.25))).toFixed(2) + ')';
        R.mraf = W.requestAnimationFrame(loop); };
      W.cancelAnimationFrame(R.mraf); loop();
    } catch (e) { }
  }
  function micTap() {
    var R = REC, at = micTrack();
    if (at) { at.enabled = !at.enabled; S.toast(at.enabled ? t('micOn') : t('micOff')); return recPaint(); }
    gum({audio: true}).then(function (ms) {
      if (REC !== R || !R.stream) { ms.getTracks().forEach(function (k) { k.stop(); }); return; }
      ms.getAudioTracks().forEach(function (k) { R.stream.addTrack(k); }); R.micErr = ''; R.mtr = null; meter(); recPaint(); S.toast(t('micOn'));
    }, function (e) { R.micErr = (e && e.name) || 'NotAllowedError'; recPaint(); micHelp(); });
  }
  /* the phone said no: what it said, how to allow it, and the way that always has sound */
  /* 1 Dec 2026 (Emmanuel's iPhone said InvalidStateError, not "no"): only NotAllowedError / SecurityError mean the phone refused; anything
     else means the microphone could not start (another app has it: screen recording with the microphone on, a call, FaceTime, another
     tab), so the card says busy and Try again asks again from the tap */
  function micDenied() { var e = (REC && REC.micErr) || ''; return e === 'NotAllowedError' || e === 'SecurityError' || e === 'PermissionDeniedError'; }
  function micHelp() {
    var e = (REC && REC.micErr) || '?', den = micDenied();
    S.dlg('<h2>🎙 ' + esc(t(den ? 'micHelpT' : 'micBusy')) + '</h2><p class="note">' + esc(t(den ? 'micWhy' : 'micBusyWhy', {e: e})) + '</p><ol class="sp-steps">' + t(den ? 'micSteps' : 'micBusySteps').split('|').map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>' +
      '<div class="btns"><button class="btn" data-sp="wcancel">' + esc(t('close')) + '</button><button class="btn pri" data-sp="nativedlg">📱 ' + esc(t('phoneCamGo')) + '</button></div>');
  }
  /* the phone's own camera (or a video from Photos): it records with full quality and sound; the app puts the text on it */
  function nativePick(capture) {
    var R = REC, inp = D.createElement('input'); inp.type = 'file'; inp.accept = 'video/*'; if (capture) inp.setAttribute('capture', R.face === 'user' ? 'user' : 'environment');
    inp.style.display = 'none'; D.body.appendChild(inp);
    inp.onchange = function () { var fl = inp.files && inp.files[0]; inp.remove(); if (!fl || REC !== R) return; fromFile(fl); };
    /* this tap also unlocks sound on the review player (phones only allow sound from a tap) */
    try { if (R.stream) R.stream.getAudioTracks().forEach(function (k) { k.stop(); }); if (navigator.audioSession && navigator.audioSession.type !== 'auto') micSess('auto'); R.v.muted = false; var pr = R.v.play(); if (pr && pr.catch) pr.catch(function () { }); } catch (e) { }
    inp.click();
  }
  function fromFile(fl) {
    var R = REC; if (!R) return; clearInterval(R.clk); stopTracks();
    R.blob = fl; R.mt = fl.type || 'video/mp4'; R.mir = false; R.ms = 0; R.native = true; R.state = 'done';
    review();
  }
  function clock(ms) { var s = Math.floor(ms / 1000); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  function startCam() {
    var R = REC; stopTracks();
    /* 30 Nov 2026 (Emmanuel: "why isn't the camera working here?"): asking for camera AND microphone at once fails completely when only the
       microphone is blocked (or a phone dislikes the size wish). Now step by step: both with the wished size, both plain, camera only
       (recorded without sound, and it says so); the reason is shown when even that fails. play() refusing is not a failure.
       Evening: the microphone is asked raw (echo cancelling, noise filters and auto volume are for calls and make a voice thin). */
    var GU = gum;
    /* 30 Nov 2026, night (Emmanuel: "the format is still wrong"): phones list their camera sizes the landscape way; asking 1080 x 1920
       found no match and gave a 3:4 picture. 1920 x 1080 is the 16:9 size every phone camera has; held upright it is 9:16. */
    var vid = {facingMode: R.face, width: {ideal: 1920}, height: {ideal: 1080}, frameRate: {ideal: 30}};
    var errA = '';
    GU({video: vid, audio: {echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: {ideal: 1}, sampleRate: {ideal: 48000}}})
      .catch(function (e) { errA = (e && e.name) || errA; return GU({video: {facingMode: R.face}, audio: true}); })
      .catch(function (e) { errA = (e && e.name) || errA; return GU({video: {facingMode: R.face}}); })
      .catch(function () { return GU({video: true}); })
      .then(function (s) {
        if (REC !== R) { s.getTracks().forEach(function (k) { k.stop(); }); return; }
        R.stream = s; R.v.srcObject = s; R.v.setAttribute('autoplay', ''); R.mtr = null; meter();
        /* 1 Dec 2026 (Emmanuel: "The microphone still doesn't work ... Clicking on allow does nothing ... add a fallback method"): when the
           camera came without the microphone, the microphone is asked on its own (some phones refuse the pair but give each one); if the
           phone still says no, the reason stays on screen with the way out: the phone's own camera, which always records sound */
        if (!s.getAudioTracks().length) GU({audio: true}).then(function (ms) { if (REC !== R || !R.stream) { ms.getTracks().forEach(function (k) { k.stop(); }); return; } ms.getAudioTracks().forEach(function (k) { R.stream.addTrack(k); }); R.micErr = ''; R.mtr = null; meter(); recPaint(); },
          function (e) { R.micErr = (e && e.name) || errA || 'NotAllowedError'; recPaint(); });
        else { R.micErr = ''; recPaint(); }
        var pr = R.v.play(); if (pr && pr.catch) pr.catch(function () { });
        if (R.flash && R.face !== 'user') torch(true);
      }, function (e) { S.toast(t('camWhy', {e: (e && (e.name || e.message)) || '?'})); closeRec(); });
  }
  function stopTracks() { var R = REC; if (R && R.stream) { R.stream.getTracks().forEach(function (k) { k.stop(); }); R.stream = null; } if (R && R.mic) { R.mic.getTracks().forEach(function (k) { k.stop(); }); R.mic = null; } }
  /* the flash: the back camera's own light where the phone allows it; the front camera lights the face with the screen (like Snapchat) */
  function torch(on) {
    var tr = REC && REC.stream && REC.stream.getVideoTracks()[0], caps = null;
    try { caps = tr && tr.getCapabilities ? tr.getCapabilities() : null; } catch (e) { }
    if (!caps || !caps.torch) { if (on) S.toast(t('noTorch')); return false; }
    tr.applyConstraints({advanced: [{torch: !!on}]}).catch(function () { });
    return true;
  }
  function tickClock() {
    var R = REC; clearInterval(R.clk);
    R.clk = setInterval(function () {
      if (REC !== R || R.state !== 'rec') return clearInterval(R.clk);
      var ms = R.ms + Date.now() - R.t0, tm = R.el.querySelector('.sp-time'); if (tm) tm.textContent = clock(ms);
      if (ms > 300000) { pause(); finish(); }   /* 5 minutes at most */
    }, 250);
  }
  /* 30 Nov 2026, night (Emmanuel: "the voice, the mic still doesn't work"): on iPhones the microphone of the camera stream can go silent
     (after the phone spoke the text aloud, after a call, after the app was in the background). Every take now opens the microphone
     fresh at the moment of recording and records it with the camera's picture. */
  function freshMic() {
    var GU = gum;
    return GU({audio: {echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: {ideal: 1}}}).catch(function () { return GU({audio: true}); });
  }
  function begin() {
    var R = REC; if (!R.stream || R.starting) return;
    try { W.speechSynthesis.cancel(); } catch (e) { }
    if (!R.rec) {
      R.starting = true; R.remote = false; R.state = 'rec'; R.t0 = Date.now(); recPaint(); tickClock();
      var vt = R.stream.getVideoTracks()[0], live = micTrack();
      /* with her on: the picture with her in it, turned like the screen (companion-cam.js) */
      R.ccRec = false; if (herOn(R) && R.cc.state().ready) { var ct = R.cc.track({mirror: R.face === 'user'}); if (ct) { vt = ct; R.ccRec = true; } }
      /* the microphone the button shows is the one recorded; it is only opened again when it is gone (ended after the phone spoke,
         a call, the phone's own camera) */
      (live ? Promise.resolve(null) : freshMic().then(function (ms) { return ms; }, function () { return null; })).then(function (ms) {
        R.starting = false; if (REC !== R) { if (ms) ms.getTracks().forEach(function (k) { k.stop(); }); return; }
        var at = live || (ms && ms.getAudioTracks()[0]);
        if (ms && at) { R.stream.getAudioTracks().forEach(function (k) { R.stream.removeTrack(k); }); R.stream.addTrack(at); R.mtr = null; meter(); }
        var rs = new MediaStream([vt].concat(at ? [at] : [])); R.rs = rs; R.mir = R.face === 'user' && !R.ccRec; R.hasMic = !!at;
        if (segMode()) { R.segs = R.segs || []; startSeg(R); R.t0 = Date.now(); if (R.state !== 'rec') stopSeg(R); return; }
        /* the camera's own picture and the microphone, recorded as they are */
        var mt = recMime(); try { R.rec = new MediaRecorder(rs, {mimeType: mt, videoBitsPerSecond: 12e6, audioBitsPerSecond: 192000}); } catch (e) { R.rec = new MediaRecorder(rs); }
        R.mt = String(R.rec.mimeType || mt).split(';')[0] || 'video/mp4'; R.parts = [];
        R.rec.ondataavailable = function (e) { if (e.data && e.data.size) R.parts.push(e.data); };
        R.rec.onstop = function () { R.blob = new Blob(R.parts, {type: R.mt}); review(); };
        R.rec.start(1000); R.t0 = Date.now();
        if (R.state !== 'rec') { try { R.rec.pause(); } catch (e) { } }   /* let go before the microphone was ready: a short pause */
      });
      return;
    } else if (R.segs) { if (!micTrack() && R.rs && !R.rs.getAudioTracks().length) { /* keeps going: the parts before had none too */ } startSeg(R); }
    else if (R.rec.state === 'paused') R.rec.resume();
    R.remote = false; R.state = 'rec'; R.t0 = Date.now(); recPaint(); tickClock();
  }
  function segMode() { return /mp4/.test(recMime()) && decOK(); }
  /* one part: its own recorder from the same camera and microphone; it ends when the round button lets go */
  function startSeg(R) {
    var mt = recMime(), rec; try { rec = new MediaRecorder(R.rs, {mimeType: mt, videoBitsPerSecond: 12e6, audioBitsPerSecond: 192000}); } catch (e) { rec = new MediaRecorder(R.rs); }
    var parts = [], seg = {ms: 0, blob: null}; R.mt = String(rec.mimeType || mt).split(';')[0] || 'video/mp4';
    rec.ondataavailable = function (e) { if (e.data && e.data.size) parts.push(e.data); };
    rec.onstop = function () { seg.blob = new Blob(parts, {type: R.mt}); if (REC === R && R.finishing) doFinish(); };
    rec.start(1000); R.rec = rec; R.seg = seg;
  }
  function stopSeg(R) { var seg = R.seg; if (!seg) return; seg.ms = Math.max(200, Date.now() - R.t0); R.segs.push(seg); R.seg = null; try { R.rec.stop(); } catch (e) { } }
  function pause() {
    var R = REC; if (!R || R.state !== 'rec') return;
    if (R.segs) stopSeg(R); else try { R.rec.pause(); } catch (e) { }
    R.ms += Date.now() - R.t0; R.state = 'paused'; clearInterval(R.clk); recPaint();
  }
  /* ⌫: the last part goes, again and again, like TikTok */
  function delSeg() {
    var R = REC; if (!R || R.state === 'rec') return;
    if (!R.segs) { if (!confirm(t('delAll'))) return; var i = R.i; closeRec(); return openRec(i); }
    var g = R.segs.pop(); if (!g) return; R.ms = Math.max(0, R.ms - g.ms); if (!R.segs.length) { R.ms = 0; R.state = 'idle'; } recPaint();
  }
  function finish() {
    var R = REC; if (!R || !R.rec) return; if (R.state === 'rec') pause(); if (R.segs && !R.segs.length) return; R.state = 'done';
    /* this tap unlocks sound for the camera's own video element (phones only allow sound from a tap): the review plays in it, with sound */
    try { if (R.stream) R.stream.getAudioTracks().forEach(function (k) { k.stop(); }); if (navigator.audioSession && navigator.audioSession.type !== 'auto') micSess('auto'); R.v.muted = false; var pr = R.v.play(); if (pr && pr.catch) pr.catch(function () { }); } catch (e) { }
    if (R.segs) { R.finishing = true; return doFinish(); }
    try { R.rec.stop(); } catch (e) { }
  }
  /* all parts in: one file, joined without making the video again (the pictures and the sound are copied) */
  function doFinish() {
    var R = REC; if (!R || !R.finishing || R.joining) return; if (R.segs.some(function (g) { return !g.blob; })) return;
    R.joining = true; clearInterval(R.clk); var st = R.el.querySelector('.sp-hint'); if (st) st.textContent = t('joining');
    (R.segs.length === 1 ? Promise.resolve(R.segs[0].blob) : joinParts(R.segs.map(function (g) { return g.blob; }))).then(function (b) { R.blob = b; review(); }, function () {
      S.toast(t('joinFail')); R.blob = R.segs[0].blob; review(); });
  }
  function joinParts(blobs) {
    return loadMux().then(function () { return Promise.all(blobs.map(demux)); }).then(function (ds) {
      var d0 = ds[0], vt = d0.vt, at = d0.at, M = W.Mp4Muxer, tgt = new M.ArrayBufferTarget();
      var vc = /^avc/.test(vt.codec) ? 'avc' : /^(hvc|hev)/.test(vt.codec) ? 'hevc' : /^vp09/.test(vt.codec) ? 'vp9' : /^av01/.test(vt.codec) ? 'av1' : '';
      var ac = at ? (/^mp4a/.test(at.codec) ? 'aac' : /^opus/i.test(at.codec) ? 'opus' : '') : '';
      if (!vc) throw new Error('vcodec');
      var mo = {target: tgt, video: {codec: vc, width: vt.video.width, height: vt.video.height, rotation: rotOf(vt)}, fastStart: 'in-memory', firstTimestampBehavior: 'offset'};
      if (ac) mo.audio = {codec: ac, numberOfChannels: at.audio.channel_count, sampleRate: at.audio.sample_rate};
      var mux = new M.Muxer(mo), off = 0, firstV = true, firstA = true;
      ds.forEach(function (d) {
        var v = d.vt, ts = v.timescale, end = 0, v0 = d.vs.length ? d.vs[0].dts : 0;
        d.vs.forEach(function (sm) { var dt = (sm.dts - v0) / ts, ct = (sm.cts - v0) / ts;
          mux.addVideoChunkRaw(new Uint8Array(sm.data), sm.is_sync ? 'key' : 'delta', Math.round((off + dt) * 1e6), Math.round(sm.duration / ts * 1e6), firstV ? {decoderConfig: {codec: v.codec, codedWidth: v.video.width, codedHeight: v.video.height, description: vDesc(d.f, v), colorSpace: {primaries: 'bt709', transfer: 'bt709', matrix: 'bt709', fullRange: false}}} : undefined, Math.round((ct - dt) * 1e6));
          firstV = false; end = Math.max(end, ct + sm.duration / ts); });
        if (ac && d.at) { var a = d.at, ats = a.timescale, a0 = d.as.length ? d.as[0].cts : 0;
          d.as.forEach(function (sm) { var t0 = (sm.cts - a0) / ats; mux.addAudioChunkRaw(new Uint8Array(sm.data), 'key', Math.round((off + t0) * 1e6), Math.round(sm.duration / ats * 1e6), firstA ? {decoderConfig: {codec: ac === 'aac' ? 'mp4a.40.2' : 'opus', sampleRate: a.audio.sample_rate, numberOfChannels: a.audio.channel_count, description: aDesc(d.f, a)}} : undefined); firstA = false;
            end = Math.max(end, t0 + sm.duration / ats); }); }
        off += end;
      });
      mux.finalize(); return new Blob([tgt.buffer], {type: 'video/mp4'});
    });
  }
  function closeRec() {
    if (!REC) return; var R = REC; REC = null; ED = null; clearInterval(R.clk); W.cancelAnimationFrame(R.mraf); try { if (R.ac) R.ac.close(); } catch (e) { }
    try { if (R.rec && R.rec.state !== 'inactive') { R.rec.onstop = null; R.rec.stop(); } } catch (e) { }
    if (R.stream) R.stream.getTracks().forEach(function (k) { k.stop(); }); if (R.mic) R.mic.getTracks().forEach(function (k) { k.stop(); }); try { W.speechSynthesis.cancel(); } catch (e) { }
    if (navigator.audioSession && navigator.audioSession.type !== 'auto') micSess('auto');
    if (R.cc) { try { R.cc.detach(); } catch (e) { } R.cc = null; }
    try { R.v.pause(); R.v.removeAttribute('src'); R.v.load(); } catch (e) { } R.el.remove(); paint();
  }
  function go(d) { var R = REC, n = vis().length; if (!R || R.state !== 'idle' || n < 2) return; R.i = (R.i + d + n) % n; recPaint(); }

  /* ---------- the finished video: text burned in, studio voice, 1080x1920 ---------- */
  var FPS = 30, OW = 1080, OH = 1920;
  function wcOK() { return !!(W.VideoEncoder && W.VideoFrame && W.HTMLVideoElement && 'requestVideoFrameCallback' in W.HTMLVideoElement.prototype); }
  var muxP = null;
  function loadMux() { if (W.Mp4Muxer) return Promise.resolve(); return muxP || (muxP = new Promise(function (res, rej) { var sc = D.createElement('script'); sc.src = '../vendor/mp4-muxer-5.1.3.js'; sc.onload = res; sc.onerror = function () { muxP = null; rej(new Error('mux')); }; D.head.appendChild(sc); })); }
  /* the recording's sound as numbers (null: it has none, or this phone cannot read it) */
  function audioOf(R) {
    return R.abP || (R.abP = R.blob.arrayBuffer().then(function (ab) {
      return new Promise(function (ok, no) { var AC = W.AudioContext || W.webkitAudioContext, ac = new AC(), end = function () { try { ac.close(); } catch (e) { } };
        var p = ac.decodeAudioData(ab, function (b) { end(); ok(b); }, function (e) { end(); no(e || new Error('decode')); }); if (p && p.catch) p.catch(function () { }); });
    }).then(function (b) { return b && b.length ? b : null; }).catch(function () { return null; }));
  }
  function peakOf(b) { var m = 0; for (var c = 0; c < b.numberOfChannels; c++) { var d = b.getChannelData(c); for (var i = 0; i < d.length; i += 4) { var v = d[i] < 0 ? -d[i] : d[i]; if (v > m) m = v; } } return m; }
  /* the studio voice: the kept stretches joined (5 ms fades, no clicks), low rumble out, less boom, a little presence and air, a gentle
     compressor, then loudness up to -1 dB (at most x4) */
  function voice(buf, rs) {
    var sr = buf.sampleRate, ch = Math.min(2, buf.numberOfChannels), len = 0;
    rs.forEach(function (r) { len += Math.max(0, Math.round((r.e - r.s) * sr)); });
    var OAC = W.OfflineAudioContext || W.webkitOfflineAudioContext; if (!OAC || len < sr * 0.2) return Promise.reject(new Error('short'));
    var oc = new OAC(ch, len, sr), src = oc.createBuffer(ch, len, sr), o = 0, fd = Math.round(sr * 0.005);
    rs.forEach(function (r) { var a = Math.max(0, Math.floor(r.s * sr)), n = Math.round((r.e - r.s) * sr);
      for (var c = 0; c < ch; c++) { var d = buf.getChannelData(Math.min(c, buf.numberOfChannels - 1)).subarray(a, Math.min(buf.length, a + n)), out = src.getChannelData(c); out.set(d, o);
        for (var f = 0; f < fd && f < d.length; f++) { out[o + f] *= f / fd; out[o + d.length - 1 - f] *= f / fd; } }
      o += n; });
    var bs = oc.createBufferSource(); bs.buffer = src;
    var f = function (type, fr, g, q) { var b = oc.createBiquadFilter(); b.type = type; b.frequency.value = fr; if (g != null) b.gain.value = g; if (q != null) b.Q.value = q; return b; };
    var hp = f('highpass', 80, null, 0.7), mud = f('peaking', 250, -2, 1), pres = f('peaking', 3200, 2.5, 0.9), air = f('highshelf', 10000, 1.5), cmp = oc.createDynamicsCompressor();
    cmp.threshold.value = -22; cmp.knee.value = 10; cmp.ratio.value = 3.5; cmp.attack.value = 0.004; cmp.release.value = 0.2;
    bs.connect(hp); hp.connect(mud); mud.connect(pres); pres.connect(air); air.connect(cmp); cmp.connect(oc.destination); bs.start(0);
    var norm = function (out) { var pk = peakOf(out); if (pk > 1e-4) { var g = Math.min(4, 0.84 / pk); for (var c = 0; c < out.numberOfChannels; c++) { var d = out.getChannelData(c); for (var i = 0; i < d.length; i++) d[i] *= g; } } return out; };
    return new Promise(function (ok, no) { oc.oncomplete = function (e) { ok(norm(e.renderedBuffer)); }; var p = oc.startRendering(); if (p && p.then) p.then(function (b) { ok(norm(b)); }, no); });
  }
  /* WebCodecs (iPhone iOS 16.4+, Chrome): every frame on its own 1/30 s step, the sound encoded as AAC, both written into one MP4 */
  /* AAC needs its 2-byte AudioSpecificConfig in the MP4; some encoders (Safari) leave it out of the first chunk's metadata */
  function asc(sr, ch) { var F = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000], fi = Math.max(0, F.indexOf(sr)); return new Uint8Array([(2 << 3) | (fi >> 1), ((fi & 1) << 7) | (ch << 3)]); }
  function bakeWC(R, rs, aud, txt, onP) {
    var vcfg = {codec: 'avc1.640028', width: OW, height: OH, bitrate: 12e6, framerate: FPS, avc: {format: 'avc'}};
    var OP = !!W.__spOpusTest, acfg = aud ? {codec: OP ? 'opus' : 'mp4a.40.2', sampleRate: aud.sampleRate, numberOfChannels: aud.numberOfChannels, bitrate: 192000} : null;
    return loadMux().then(function () { return W.VideoEncoder.isConfigSupported(vcfg); }).then(function (sup) {
      if (!sup || !sup.supported) { vcfg.codec = 'avc1.42002a'; return W.VideoEncoder.isConfigSupported(vcfg); } return sup; }).then(function (sup) {
      if (!sup || !sup.supported) throw new Error('nocodec');
      if (!acfg) return null;
      if (!W.AudioEncoder || !W.AudioData) throw new Error('noaenc');
      return W.AudioEncoder.isConfigSupported(acfg).then(function (s) { if (!s || !s.supported) throw new Error('noaenc'); });
    }).then(function () { return new Promise(function (res, rej) {
      var M = W.Mp4Muxer, tgt = new M.ArrayBufferTarget(), mo = {target: tgt, video: {codec: 'avc', width: OW, height: OH, frameRate: FPS}, fastStart: 'in-memory', firstTimestampBehavior: 'offset'};
      if (acfg) mo.audio = {codec: OP ? 'opus' : 'aac', numberOfChannels: acfg.numberOfChannels, sampleRate: acfg.sampleRate};
      var mux = new M.Muxer(mo), dead = false, v = D.createElement('video'), cb = 0, wd = 0;
      var fail = function (e) { if (dead) return; dead = true; clearInterval(wd); try { v.pause(); v.removeAttribute('src'); v.load(); } catch (x) { } try { venc.close(); } catch (x) { } rej(e); };
      var venc = new W.VideoEncoder({output: function (c, m) { mux.addVideoChunk(c, m); }, error: fail}); venc.configure(vcfg);
      var aP = Promise.resolve();
      if (acfg) {
        var aenc = new W.AudioEncoder({output: function (c, m) {
          if (!OP && m && (!m.decoderConfig || !m.decoderConfig.description)) m = {decoderConfig: {codec: 'mp4a.40.2', sampleRate: acfg.sampleRate, numberOfChannels: acfg.numberOfChannels, description: asc(acfg.sampleRate, acfg.numberOfChannels)}};
          mux.addAudioChunk(c, m); }, error: fail}); aenc.configure(acfg);
        var N = 4096, chn = aud.numberOfChannels, sr = aud.sampleRate;
        for (var o = 0; o < aud.length; o += N) { var n = Math.min(N, aud.length - o), data = new Float32Array(n * chn);
          for (var c = 0; c < chn; c++) data.set(aud.getChannelData(c).subarray(o, o + n), c * n);
          var ad = new W.AudioData({format: 'f32-planar', sampleRate: sr, numberOfFrames: n, numberOfChannels: chn, timestamp: Math.round(o * 1e6 / sr), data: data}); aenc.encode(ad); ad.close(); }
        aP = aenc.flush().then(function () { aenc.close(); });
      }
      v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); v.preload = 'auto';
      var cv = D.createElement('canvas'); cv.width = OW; cv.height = OH; var x = cv.getContext('2d');
      var total = rs.reduce(function (a, r) { return a + r.e - r.s; }, 0), TOT = Math.max(1, Math.round(total * FPS)), k = 0, ri = 0, off = 0;
      var put = function (upTo) {
        while (k < TOT && k / FPS <= upTo + 1e-6) { cover(x, v, OW, OH, R.mir); drawText(x, txt, OW, OH, R.pos); var fr = new W.VideoFrame(cv, {timestamp: Math.round(k * 1e6 / FPS), duration: Math.round(1e6 / FPS)}); venc.encode(fr, {keyFrame: k % (FPS * 2) === 0}); fr.close(); k++; }
        if (onP) onP(Math.min(99, Math.round(k / TOT * 100)));
      };
      var done = function () { if (dead) return; dead = true; clearInterval(wd); try { v.pause(); if (cb && v.cancelVideoFrameCallback) v.cancelVideoFrameCallback(cb); } catch (e) { }
        venc.flush().then(function () { venc.close(); return aP; }).then(function () { mux.finalize(); res(new Blob([tgt.buffer], {type: 'video/mp4'})); }, function (e) { rej(e); }); };
      var tick = function (_n, md) {
        if (dead) return; if (R.dead && R.dead()) return fail(new Error('cancel'));
        /* never while the camera records: the phone's power goes to the recording; it goes on right after */
        if (recording()) { v.pause(); var hold = function () { if (dead) return; if (recording()) { lastT = Date.now(); return setTimeout(hold, 500); } v.play().then(function () { cb = v.requestVideoFrameCallback(tick); }, fail); }; return hold(); }
        var r = rs[ri], tt = (md && md.mediaTime != null ? md.mediaTime : v.currentTime);
        put(off + Math.max(0, Math.min(tt - r.s, r.e - r.s)));
        if (v.ended && tt < r.e - 0.5 / FPS) { TOT = Math.min(TOT, Math.round((off + Math.max(0, tt - r.s)) * FPS)); total = TOT / FPS; ri = rs.length; return nextR(); }
        if (tt >= r.e - 1.5 / FPS) { off += r.e - r.s; put(off - 0.5 / FPS); ri++; return nextR(); }
        if (venc.encodeQueueSize > 6) { v.pause(); var wait = function () { if (dead) return; if (venc.encodeQueueSize > 2) return setTimeout(wait, 30); v.play().then(function () { cb = v.requestVideoFrameCallback(tick); }, fail); }; return wait(); }
        cb = v.requestVideoFrameCallback(tick);
      };
      var nextR = function () {
        if (ri >= rs.length) { put(total); return done(); }
        var r = rs[ri], went = false, start = function () { if (went || dead) return; went = true; v.onseeked = null; v.play().then(function () { cb = v.requestVideoFrameCallback(tick); }, fail); };
        v.pause(); v.onseeked = start; v.currentTime = r.s; setTimeout(start, 1500);
      };
      /* iPhones pause videos while the app is in the background; it goes on when it is back, and a real stall stops with a reason */
      var lastK = -1, lastT = Date.now();
      wd = setInterval(function () { if (dead) return; if (D.visibilityState !== 'visible') { lastT = Date.now(); return; }
        if (k !== lastK) { lastK = k; lastT = Date.now(); return; } if (v.ended) return atEnd(); if (Date.now() - lastT > 3000 && v.paused && venc.encodeQueueSize <= 2) v.play().catch(function () { }); if (Date.now() - lastT > 15000) fail(new Error('stall')); }, 1000);
      /* 30 Nov 2026, night (Emmanuel: "after it hits 100 or even 99, it gets almost like stuck"): at the very end of the file the
         video stops giving frames, so the last stretch never closed and the whole save timed out. The end of the video closes it now. */
      var atEnd = function () { if (dead || ri >= rs.length) return; var r = rs[ri], tt = Math.min(r.e, v.duration || v.currentTime || r.e);
        TOT = Math.min(TOT, Math.max(k, Math.round((off + Math.max(0, tt - r.s)) * FPS))); total = TOT / FPS; ri = rs.length; nextR(); };
      v.onended = atEnd;
      v.onerror = function () { fail(new Error('video')); };
      v.onloadedmetadata = function () { v.onloadedmetadata = null; nextR(); };
      v.src = R.url;
    }); });
  }
  /* older phones: the stretches played into a canvas in real time, their sound through the same studio voice, recorded together */
  function bakeRec(R, rs, txt, onP) {
    return new Promise(function (res, rej) {
      var mt = recMime(); if (!mt) return rej(new Error('norec'));
      var v = D.createElement('video'); v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto'; v.src = R.url;
      var AC = W.AudioContext || W.webkitAudioContext, ac = new AC(), srcN = ac.createMediaElementSource(v), dest = ac.createMediaStreamDestination();
      var hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 80; var pres = ac.createBiquadFilter(); pres.type = 'peaking'; pres.frequency.value = 3200; pres.gain.value = 2.5;
      var cmp = ac.createDynamicsCompressor(); cmp.threshold.value = -22; cmp.ratio.value = 3.5; var g = ac.createGain(), lim = ac.createDynamicsCompressor(); g.gain.value = 1.25; lim.threshold.value = -3; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.05;
      srcN.connect(hp); hp.connect(pres); pres.connect(cmp); cmp.connect(g); g.connect(lim); lim.connect(dest);
      var cv = D.createElement('canvas'); cv.width = OW; cv.height = OH; var x = cv.getContext('2d');
      var stream = cv.captureStream(30); dest.stream.getAudioTracks().forEach(function (k) { stream.addTrack(k); });
      var rec = new MediaRecorder(stream, {mimeType: mt, videoBitsPerSecond: 12e6, audioBitsPerSecond: 192000}), parts = [], k = 0, raf = 0, all = rs.reduce(function (a, r) { return a + r.e - r.s; }, 0), doneS = 0;
      rec.ondataavailable = function (e) { if (e.data && e.data.size) parts.push(e.data); };
      rec.onstop = function () { W.cancelAnimationFrame(raf); try { ac.close(); } catch (e) { } res(new Blob(parts, {type: mt.split(';')[0]})); };
      var paintF = function () { if (v.readyState >= 2) { cover(x, v, OW, OH, R.mir); drawText(x, txt, OW, OH, R.pos); } };
      var tick = function () { if (R.dead && R.dead()) { try { rec.onstop = null; rec.stop(); ac.close(); } catch (e) { } return rej(new Error('cancel')); }
        paintF(); var r = rs[k]; if (r && onP) onP(Math.min(99, Math.round((doneS + Math.max(0, v.currentTime - r.s)) / all * 100)));
        if (r && (v.currentTime >= r.e || v.ended)) { v.pause(); doneS += r.e - r.s; k++; if (rec.state === 'recording') rec.pause(); return next(); } raf = W.requestAnimationFrame(tick); };
      var next = function () { if (k >= rs.length) { if (rec.state !== 'inactive') rec.stop(); return; }
        v.onseeked = function () { v.onseeked = null; paintF(); if (rec.state === 'inactive') rec.start(1000); else if (rec.state === 'paused') rec.resume(); v.play().then(function () { raf = W.requestAnimationFrame(tick); }, function (e) { try { rec.stop(); } catch (x2) { } rej(e); }); };
        v.currentTime = rs[k].s; };
      v.onerror = function () { rej(new Error('video')); };
      v.onloadedmetadata = function () { v.onloadedmetadata = null; ac.resume().then(next, next); };
    });
  }
  /* ---------- the exact way (30 Nov 2026, late). Emmanuel: "It's lagging when I save ... very, very low quality. And there's no sound ...
     Find a better solution". Playing the take in real time and filming the screen dropped frames on a phone, and the sound depended on the
     phone's sound encoder. Now the file itself is read (vendor mp4box.js): every picture is decoded, gets the text, and is encoded again
     at full size; the sound is copied as it is, byte for byte, never recorded again. Works on the app's own takes (MP4) and on iPhone
     camera videos (MOV, H.264 or HEVC, turned upright). ---------- */
  var boxP = null;
  function loadBox() { if (W.MP4Box) return Promise.resolve(); return boxP || (boxP = new Promise(function (res, rej) { var sc = D.createElement('script'); sc.src = '../vendor/mp4box-0.5.3.min.js'; sc.onload = res; sc.onerror = function () { boxP = null; rej(new Error('box')); }; D.head.appendChild(sc); })); }
  function decOK() { return !!(W.VideoDecoder && W.VideoEncoder && W.VideoFrame && W.EncodedVideoChunk); }
  function isBox(b) { return b.slice(0, 12).arrayBuffer().then(function (ab) { var s = String.fromCharCode.apply(null, new Uint8Array(ab).subarray(4, 8)); return s === 'ftyp' || s === 'moov' || s === 'wide' || s === 'mdat' || s === 'free'; }).catch(function () { return false; }); }
  /* the file's tracks and every sample (pictures and sound), read in one go */
  function demux(blob) {
    return Promise.all([loadBox(), blob.arrayBuffer()]).then(function (x) { return new Promise(function (res, rej) {
      var ab = x[1], f = W.MP4Box.createFile(), out = {vs: [], as: [], vt: null, at: null, f: f}, ready = false;
      f.onError = function (e) { rej(new Error('demux')); };
      f.onReady = function (info) { ready = true; out.info = info; out.vt = info.videoTracks[0] || null; out.at = info.audioTracks[0] || null;
        if (out.vt) f.setExtractionOptions(out.vt.id, 'v', {nbSamples: 1e9}); if (out.at) f.setExtractionOptions(out.at.id, 'a', {nbSamples: 1e9}); f.start(); };
      f.onSamples = function (id, user, samples) { Array.prototype.push.apply(user === 'v' ? out.vs : out.as, samples); };
      try { ab.fileStart = 0; f.appendBuffer(ab); f.flush(); } catch (e) { return rej(new Error('demux')); }
      setTimeout(function () { if (!ready || !out.vt) return rej(new Error('demux')); res(out); }, 0);
    }); });
  }
  function boxBytes(box) { var s = new W.DataStream(undefined, 0, W.DataStream.BIG_ENDIAN); box.write(s); return new Uint8Array(s.buffer, 8); }
  function vDesc(f, tr) { var trak = f.getTrackById(tr.id), es = trak.mdia.minf.stbl.stsd.entries; for (var i = 0; i < es.length; i++) { var b = es[i].avcC || es[i].hvcC || es[i].vpcC || es[i].av1C; if (b) return boxBytes(b); } return undefined; }
  function aDesc(f, tr) { try { var e = f.getTrackById(tr.id).mdia.minf.stbl.stsd.entries[0]; if (e.esds) return e.esds.esd.descs[0].descs[0].data; } catch (x) { } return undefined; }
  function rotOf(tr) { var m = tr.matrix; if (!m) return 0; var r = Math.round(Math.atan2(m[1], m[0]) * 180 / Math.PI); return ((r % 360) + 360) % 360; }
  /* a picture into the 9:16 frame: turned upright, cropped to fill, mirrored for the front camera */
  function coverF(x, fr, w, h, rot, mirror) {
    var fw = fr.displayWidth || fr.codedWidth, fh = fr.displayHeight || fr.codedHeight, side = rot % 180 !== 0, vw = side ? fh : fw, vh = side ? fw : fh, s = Math.max(w / vw, h / vh);
    x.save(); x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.translate(w / 2, h / 2); if (mirror) x.scale(-1, 1); if (rot) x.rotate(rot * Math.PI / 180);
    x.drawImage(fr, -fw * s / 2, -fh * s / 2, fw * s, fh * s); x.restore();
  }
  function bakeDec(R, rs, txt, onP) {
    return Promise.all([loadMux(), demux(R.blob)]).then(function (x) {
      var D0 = x[1], f = D0.f, vt = D0.vt, at = D0.at, tsV = vt.timescale;
      var dcfg = {codec: vt.codec, codedWidth: vt.video.width, codedHeight: vt.video.height, description: vDesc(f, vt)};
      var OWx = OW, OHx = OH, ecfg = {codec: 'avc1.640028', width: OWx, height: OHx, bitrate: 10e6, framerate: 30, avc: {format: 'avc'}};
      var acodec = at ? (/^mp4a/.test(at.codec) ? 'aac' : /^opus/i.test(at.codec) ? 'opus' : '') : '';
      return W.VideoDecoder.isConfigSupported(dcfg).then(function (s) { if (!s || !s.supported) throw new Error('nodec'); return W.VideoEncoder.isConfigSupported(ecfg); })
        .then(function (s) { if (s && s.supported) return s; ecfg.codec = 'avc1.42002a'; return W.VideoEncoder.isConfigSupported(ecfg); })
        .then(function (s) { if (s && s.supported) return s; OWx = ecfg.width = 720; OHx = ecfg.height = 1280; ecfg.bitrate = 6e6; return W.VideoEncoder.isConfigSupported(ecfg); })
        .then(function (s) { if (!s || !s.supported) throw new Error('nocodec');
          if (at && !acodec) throw new Error('acodec');   /* a sound we cannot copy: the other way keeps it */
          return new Promise(function (res, rej) {
            var M = W.Mp4Muxer, tgt = new M.ArrayBufferTarget(), mo = {target: tgt, video: {codec: 'avc', width: OWx, height: OHx}, fastStart: 'in-memory', firstTimestampBehavior: 'offset'};
            if (acodec) mo.audio = {codec: acodec, numberOfChannels: at.audio.channel_count, sampleRate: at.audio.sample_rate};
            var mux = new M.Muxer(mo), dead = false, rot = rotOf(vt), cv = D.createElement('canvas'); cv.width = OWx; cv.height = OHx; var cx = cv.getContext('2d');
            var fail = function (e) { if (dead) return; dead = true; try { dec.close(); } catch (q) { } try { enc.close(); } catch (q) { } rej(e); };
            var enc = new W.VideoEncoder({output: function (c, m) { mux.addVideoChunk(c, m); }, error: fail}); enc.configure(ecfg);
            var dur = (vt.duration / tsV) || (D0.info.duration / D0.info.timescale) || 0;
            var R2 = rs.map(function (r) { return {s: r.s, e: Math.min(r.e, dur || r.e)}; }).filter(function (r) { return r.e - r.s > 0.04; });
            var total = R2.reduce(function (a, r) { return a + r.e - r.s; }, 0), off = 0, cur = null, done = 0, lastOut = -1, kf = 0;
            /* the sound: every sample inside the kept stretches, copied as it is */
            if (acodec) { var ats = at.timescale, first = true, ad = aDesc(f, at), aOff = 0;
              R2.forEach(function (r) { D0.as.forEach(function (sm) { var t0 = sm.cts / ats; if (t0 < r.s - 1e-3 || t0 >= r.e) return;
                var meta = first ? {decoderConfig: {codec: acodec === 'aac' ? 'mp4a.40.2' : 'opus', sampleRate: at.audio.sample_rate, numberOfChannels: at.audio.channel_count, description: ad || (acodec === 'aac' ? asc(at.audio.sample_rate, at.audio.channel_count) : undefined)}} : undefined;
                mux.addAudioChunkRaw(new Uint8Array(sm.data), 'key', Math.round((aOff + t0 - r.s) * 1e6), Math.round(sm.duration / ats * 1e6), meta); first = false; }); aOff += r.e - r.s; }); }
            var dec = new W.VideoDecoder({output: function (fr) {
              try { var t = fr.timestamp / 1e6;
                if (cur && t >= cur.s - 1e-3 && t < cur.e) { var ot = Math.round((off + t - cur.s) * 1e6); if (ot <= lastOut) ot = lastOut + 1; lastOut = ot;
                  coverF(cx, fr, OWx, OHx, rot, R.mir); drawText(cx, txt, OWx, OHx, R.pos);
                  var nf = new W.VideoFrame(cv, {timestamp: ot, duration: fr.duration || Math.round(1e6 / 30)}); enc.encode(nf, {keyFrame: ot >= kf}); if (ot >= kf) kf = ot + 2e6; nf.close();
                  done += 1; if (onP) onP(Math.min(99, Math.round((off + t - cur.s) / Math.max(0.1, total) * 100))); }
              } finally { fr.close(); } }, error: fail});
            dec.configure(dcfg);
            var vs = D0.vs, wait = function () { return new Promise(function (ok) { var w = function () { if (dead) return ok(); if (recording() || dec.decodeQueueSize > 8 || enc.encodeQueueSize > 8) return setTimeout(w, recording() ? 400 : 8); ok(); }; w(); }); };
            /* each kept stretch: from the key picture before it to its end, in the order the cut asks for */
            var run = function (ri) {
              if (dead) return; if (R.dead && R.dead()) return fail(new Error('cancel'));
              if (ri >= R2.length) return enc.flush().then(function () { enc.close(); dec.close(); mux.finalize(); dead = true; res(new Blob([tgt.buffer], {type: 'video/mp4'})); }, fail);
              cur = R2[ri]; var k0 = 0; for (var i = 0; i < vs.length; i++) { if (vs[i].cts / tsV > cur.s + 1e-3) break; if (vs[i].is_sync) k0 = i; }
              var j = k0, step = function () {
                if (dead) return; if (R.dead && R.dead()) return fail(new Error('cancel'));
                if (j >= vs.length || vs[j].dts / tsV > cur.e + 0.5) return dec.flush().then(function () { off += cur.e - cur.s; run(ri + 1); }, fail);
                var sm = vs[j++]; dec.decode(new W.EncodedVideoChunk({type: sm.is_sync ? 'key' : 'delta', timestamp: Math.round(sm.cts / tsV * 1e6), duration: Math.round(sm.duration / tsV * 1e6), data: sm.data}));
                wait().then(step);
              };
              step();
            };
            run(0);
          });
        });
    });
  }
  /* is there sound in this file at all (a track), without reading all of it */
  function soundTrack(blob) { return isBox(blob).then(function (ok) { if (!ok) return null; return demux(blob).then(function (d) { return d.at ? {codec: d.at.codec, n: d.as.length} : false; }); }).catch(function () { return null; }); }

  /* one finished video for these stretches. bg = made without a tap (only the WebCodecs way can: the other one needs the sound to play).
     A result that lost the voice is never used: then the original recording (with its voice) is saved and the person is told. */
  function bake(R, rs, onP, bg) {
    var txt = R.text != null ? R.text : (texts()[R.i] || {}).text || '';
    var old = function () { return bakeOld(R, rs, onP, bg, txt); };
    if (!decOK()) return old();
    return isBox(R.blob).then(function (box) {
      if (!box) return old();
      W.__spPath = 'dec';
      return bakeDec(R, rs.map(function (r) { return {s: Math.max(0, r.s), e: r.e}; }), txt, onP).catch(function (e) { if (e && e.message === 'cancel') throw e; W.__spWhy = String(e && e.message || e); return old(); });
    });
  }
  function bakeOld(R, rs, onP, bg, txt) {
    return audioOf(R).then(function (buf) {
      var hasA = !!buf && peakOf(buf) > 1e-3, dur = buf ? buf.duration : R.ms / 1000;
      rs = rs.map(function (r) { return {s: Math.max(0, r.s), e: Math.min(r.e, dur)}; }).filter(function (r) { return r.e - r.s > 0.05; });
      if (!rs.length) throw new Error('empty');
      return (hasA ? voice(buf, rs).catch(function () { return null; }) : Promise.resolve(null)).then(function (aud) {
        var viaRec = function () {
          if (bg) throw new Error('tap');
          W.__spPath = 'rec'; return bakeRec(R, rs, txt, onP).then(function (b) {
            if (!hasA) return b;
            return audioOf({blob: b}).then(function (ob) { if (!ob || peakOf(ob) < 1e-3) throw new Error('nosound'); return b; });
          });
        };
        W.__spPath = wcOK() && (aud || !hasA) ? 'wc' : 'rec';
        if (wcOK() && (aud || !hasA)) return bakeWC(R, rs, aud, txt, onP).catch(function (e) { if (e && (e.message === 'cancel' || e.message === 'stall')) throw e; return viaRec(); });
        return viaRec();
      });
    });
  }
  /* a job: a finished video being made (the cut from Edit); Save shares it with a fresh tap (phones only share right after a tap) */
  function job(R, rs, bg, btnId) {
    var J = {p: 0, blob: null, raw: false, err: '', run: null, btn: btnId};
    var show = function () { var b = D.getElementById(J.btn); if (b) jobBtn(b, J); };
    J.run = bake(R, rs, function (p) { J.p = p; show(); }, bg).then(function (b) { J.blob = b; }, function (e) {
      var m = String(e && e.message || '');
      if (m === 'cancel') return; if (m === 'tap') { J.wait = true; J.run = null; return; }
      J.err = m;
    }).then(show);
    return J;
  }
  function jobBtn(b, J) {
    var lbl = J.blob ? t('saveV') : J.err ? t('saveFail') : J.wait ? t('saveV') : t('making', {p: J.p});
    b.classList.toggle('busy', !J.blob && !J.err && !J.wait); b.classList.toggle('ready', !!J.blob);
    b.style.setProperty('--p', (J.blob ? 100 : J.p) + '%'); var s = b.querySelector('span'); if (s) s.textContent = lbl;
  }
  function saveJob(b, J, tag) {
    if (J.blob) return share([fileOf(J.blob, tag)]).then(function (ok) { if (ok) { markDone(); S.toast(t('saved')); } });
    if (J.err && !J.blob) { S.toast(t('saveFail')); return; }
  }

  /* ---------- takes: kept on the phone, made into the finished video in the background, saved one by one or all at once ---------- */
  var TAKES = [], BQ = null;
  function recording() { return !!(REC && REC.state === 'rec'); }
  function takeOf(textId) { var l = TAKES.filter(function (k) { return k.textId === textId; }); return l[l.length - 1] || null; }
  function srcOf(tk) { if (!tk.url) tk.url = URL.createObjectURL(tk.raw); return {blob: tk.raw, url: tk.url, mir: tk.mir, text: tk.text, pos: tk.pos, ms: tk.ms, dead: function () { return TAKES.indexOf(tk) < 0; }}; }
  function takeState(tk) { return !tk ? '' : tk.saved ? 'saved' : tk.out ? 'ready' : tk.err ? 'err' : tk.wait ? 'wait' : 'making'; }
  /* one at a time, oldest first; never while the camera records (bakeWC waits) */
  function bgRun() {
    if (BQ) return; var tk = TAKES.filter(function (k) { return !k.out && !k.err && !k.wait; })[0]; if (!tk) return;
    BQ = tk; tk.p = 0;
    bake(srcOf(tk), [{s: 0, e: 1e6}], function (p) { tk.p = p; showTake(tk); }, true).then(function (b) { tk.out = b; tk.p = 100; return takePut(tk); }, function (e) {
      var m = String(e && e.message || ''); if (m === 'cancel') return; if (m === 'tap') tk.wait = true; else tk.err = m || 'x';
    }).then(function () { BQ = null; showTake(tk); setTimeout(bgRun, 300); });
  }
  /* where a take shows its progress: the Save button on the review, its tile, its For You slide */
  function showTake(tk) {
    var b = D.getElementById('spSave'); if (b && REC && REC.take === tk) takeBtn(b, tk);
    D.querySelectorAll('[data-take="' + tk.id + '"]').forEach(function (el) { takeBadge(el, tk); });
    var bar = HOST && HOST.isConnected && HOST.querySelector('.sp-acts'); if (bar) { var nb = spBar(); if (bar.outerHTML !== nb) bar.outerHTML = nb; }   /* 📲 Save n / 🎙 Record n follow the takes */
  }
  function takeBtn(b, tk) {
    var st = takeState(tk), lbl = st === 'ready' ? t('saveV') : st === 'saved' ? t('saved') : st === 'err' ? t('saveRaw') : st === 'wait' ? t('saveV') : t('making', {p: tk.p || 0});
    b.classList.toggle('busy', st === 'making'); b.classList.toggle('ready', st === 'ready' || st === 'saved');
    b.style.setProperty('--p', (st === 'making' ? tk.p || 0 : 100) + '%'); var sp = b.querySelector('span'); if (sp) sp.textContent = lbl;
  }
  function takeBadge(el, tk) { var st = takeState(tk); el.dataset.st = st; el.textContent = st === 'ready' ? '⬇' : st === 'saved' ? '✓' : st === 'err' ? '!' : st === 'wait' ? '⬇' : (tk.p || 0) + '%'; }
  /* Save: the finished video, or (if this phone could not make it) the recording as it was, with its voice */
  function saveTakes(list) {
    list = list.filter(Boolean); if (!list.length) return Promise.resolve(false);
    var wait = list.filter(function (k) { return !k.out && !k.err && !k.wait; });
    if (wait.length === list.length) { S.toast(t('bgSave')); return Promise.resolve(false); }
    var need = list.filter(function (k) { return k.wait && !k.out; });
    if (need.length) { need.forEach(function (k) { k.wait = false; }); return makeNow(need[0]); }
    var ready = list.filter(function (k) { return k.out || k.err; });
    return share(ready.map(function (k, i) { return fileOf(k.out || k.raw, k.out ? 'video' + (i + 1) : 'original' + (i + 1)); })).then(function (ok) {
      if (!ok) return false; ready.forEach(function (k) { k.saved = Date.now(); takePut(k); var x = texts().filter(function (y) { return y.id === k.textId; })[0]; if (x) { x.done = Date.now(); won(x); } showTake(k); });
      save(); S.toast(ready.some(function (k) { return !k.out; }) ? t('savedRaw') : t('saved')); paint(); return true; });
  }
  /* a phone without the background way: made now, from this tap (it plays the sound), then Save is one more tap */
  function makeNow(tk) {
    BQ = tk; tk.p = 0;
    return bake(srcOf(tk), [{s: 0, e: 1e6}], function (p) { tk.p = p; showTake(tk); }, false).then(function (b) { tk.out = b; return takePut(tk); }, function (e) { tk.err = String(e && e.message || 'x'); })
      .then(function () { BQ = null; showTake(tk); S.toast(t('readyTap')); setTimeout(bgRun, 300); return false; });
  }
  function addTake(R) {
    var x = cur(), tk = {id: 'k' + Date.now().toString(36), acc: A.id, textId: x.id, text: x.text, pos: POS(), mir: R.mir, ms: R.ms, raw: R.blob, out: null, at: Date.now(), saved: 0};
    TAKES.push(tk); takePut(tk); R.take = tk; tk.url = R.url; setTimeout(bgRun, 600); return tk;
  }
  /* 1 Dec 2026 (Emmanuel: "I X out and I don't see the video ... the thumbnail is then replaced with the video"): a small picture from the
     take goes on its tile in the grid, kept with the take; tapping that tile plays it in For You, where it can be saved */
  function takeThumb(tk, v) {
    if (!tk || tk.thumb || !v.videoWidth) return;
    try { var c = D.createElement('canvas'); c.width = 270; c.height = 480; var x = c.getContext('2d'), w = v.videoWidth, h = v.videoHeight, k = Math.max(270 / w, 480 / h);
      if (tk.mir) { x.translate(270, 0); x.scale(-1, 1); } x.drawImage(v, (270 - w * k) / 2, (480 - h * k) / 2, w * k, h * k);
      c.toBlob(function (b) { if (!b) return; tk.thumb = b; takePut(tk); if (HOST && !REC) paint(); }, 'image/jpeg', 0.8); } catch (e) { }
  }
  function thumbUrl(tk) { if (!tk.thumb) return ''; if (!tk.turl) tk.turl = URL.createObjectURL(tk.thumb); return tk.turl; }
  function dropTake(tk) { if (!tk) return; TAKES = TAKES.filter(function (k) { return k !== tk; }); takeDel(tk.id); if (tk.url) try { URL.revokeObjectURL(tk.url); } catch (e) { } }

  /* ---------- review: hear yourself at once (the camera's own video element, unlocked by the tap that stopped it) ---------- */
  function review() {
    var R = REC; if (!R) return; clearInterval(R.clk); stopTracks();
    if (!R.blob || !R.blob.size) { S.toast(t('noRec')); var i0 = R.i; closeRec(); return openRec(i0); }
    R.url = URL.createObjectURL(R.blob); R.state = 'done'; R.abP = null;
    addTake(R); revPaint();
    /* honest about the sound: a take with no voice in it says so straight away */
    soundTrack(R.blob).then(function (st) {
      if (REC !== R) return; if (st === false) return silent(R);   /* the file has no sound track at all */
      audioOf(R).then(function (b) { if (REC !== R) return; if (st === null && !b) return silent(R); if (b && peakOf(b) < 2e-3) silent(R); });
    });
  }
  function silent(R) { R.silent = true; S.toast(t('noVoice')); var p = R.el.querySelector('.sp-pill'); if (p) { p.classList.add('mute'); p.textContent = '🔇 ' + clock(R.ms); } }
  function revPaint() {
    var R = REC, n = texts().length;
    R.el.className = 'sp-rec sp-review';
    R.el.innerHTML = '<div class="sp-stage" data-sp="pp"><div class="sp-cam' + (R.mir ? ' mir' : '') + '"></div>' + overlay(cur().text) + '<span class="sp-ppi" aria-hidden="true">▶</span></div>' +
      '<div class="sp-top"><button class="sp-ic" data-sp="rclose" aria-label="' + esc(t('back')) + '">✕</button><span class="sp-n"><span class="sp-pill">' + clock(R.ms) + '</span></span><span class="sp-ic sp-ghost"></span></div>' +
      '<div class="sp-bot sp-revb"><p class="sp-bgnote">' + esc(t('bgNote')) + '</p><div class="sp-acts"><button class="sp-act" data-sp="retake"><span>↺</span><small>' + esc(t('retake')) + '</small></button>' +
      '<button class="sp-act" data-sp="edit"><span>✂︎</span><small>' + esc(t('editS')) + '</small></button>' +
      (n > 1 ? '<button class="sp-act sp-next" data-sp="nexttext"><span>›</span><small>' + esc(t('nextS')) + '</small></button>' : '') + '</div>' +
      '<button class="sp-save" id="spSave" data-sp="savev"><span>' + esc(t('saveV')) + '</span></button></div>';
    var v = R.v, st = R.el.querySelector('.sp-stage');
    try { v.srcObject = null; } catch (e) { } v.removeAttribute('autoplay'); v.src = R.url; v.loop = true; v.muted = false;
    R.el.querySelector('.sp-cam').appendChild(v);
    v.onplay = function () { st.classList.remove('paused'); }; v.onpause = function () { st.classList.add('paused'); };
    v.onloadeddata = function () { setTimeout(function () { if (R.take) takeThumb(R.take, v); }, 350); };
    v.onloadedmetadata = function () { if (!R.ms && isFinite(v.duration)) { R.ms = Math.round(v.duration * 1000); if (R.take) R.take.ms = R.ms; var p = R.el.querySelector('.sp-pill'); if (p && !R.silent) p.textContent = clock(R.ms); } };
    var pr = v.play(); if (pr && pr.catch) pr.catch(function () { st.classList.add('paused'); });
    if (R.take) takeBtn(D.getElementById('spSave'), R.take);
  }
  function fileOf(b, tag) { var ext = /mp4/.test(b.type) ? 'mp4' : 'webm'; return new File([b], 'lowispike-spoken-' + tag + '-' + Date.now().toString(36) + '.' + ext, {type: b.type || 'video/mp4'}); }
  function thumbnailImage(src, text, pos) {
    return new Promise(function (ok, no) {
      var image = new Image(), temp = '';
      var fail = function (e) { if (temp) URL.revokeObjectURL(temp); no(e); };
      image.onerror = function () { fail(new Error('image')); };
      image.onload = function () {
        try {
          var c = D.createElement('canvas'); c.width = 1080; c.height = 1920;
          var ctx = c.getContext('2d'); if (!ctx || !image.naturalWidth || !image.naturalHeight) return fail(new Error('canvas'));
          var scale = Math.max(c.width / image.naturalWidth, c.height / image.naturalHeight);
          ctx.drawImage(image, (c.width - image.naturalWidth * scale) / 2, (c.height - image.naturalHeight * scale) / 2, image.naturalWidth * scale, image.naturalHeight * scale);
          drawText(ctx, text, 1080, 1920, pos);
          c.toBlob(function (blob) { if (temp) URL.revokeObjectURL(temp); blob ? ok(blob) : no(new Error('png')); }, 'image/png');
        } catch (e) { fail(e); }
      };
      if (src && typeof src === 'object' && typeof src.size === 'number') { temp = URL.createObjectURL(src); image.src = temp; }
      else image.src = src;
    });
  }
  function shareImage(file) {
    var download = function () {
      var url = URL.createObjectURL(file), a = D.createElement('a'); a.href = url; a.download = file.name; D.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000); return Promise.resolve('downloaded');
    };
    var canShare = false;
    try { canShare = !!(navigator.share && navigator.canShare && navigator.canShare({files: [file]})); } catch (e) { canShare = false; }
    if (canShare) return navigator.share({files: [file]}).then(function () { return 'shared'; }, function (e) {
      if (e && e.name === 'AbortError') return 'cancelled';
      if (e && e.name === 'NotAllowedError') return download();
      throw e;
    });
    return download();
  }
  function saveImageFor(x) {
    if (!x) return Promise.resolve(false);
    var tk = takeOf(x.id), src = THUMB || (tk && tk.thumb) || ''; if (!src) return Promise.resolve(false);
    return thumbnailImage(src, x.text, POS()).then(function (blob) {
      var file = new File([blob], 'lowispike-spoken-image-' + Date.now().toString(36) + '.png', {type: 'image/png'});
      return shareImage(file);
    }).then(function (result) {
      if (result === 'shared') { S.toast(t('imageShared')); return true; }
      if (result === 'downloaded') { S.toast(t('imageDownloaded')); return true; }
      return false;
    }).catch(function () { S.toast(t('imageFail')); return false; });
  }
  function saveImage(i) { return saveImageFor(texts()[i]); }
  /* one file or many at once (the phone's share sheet: Save to Photos), else a download each */
  function share(files) {
    files = [].concat(files);
    var dl = function () { files.forEach(function (f) { var a = D.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; D.body.appendChild(a); a.click(); a.remove(); }); return true; };
    if (navigator.canShare && navigator.canShare({files: files})) return navigator.share({files: files}).then(function () { return true; }, function (e) { return e && e.name === 'NotAllowedError' ? dl() : false; });
    return Promise.resolve(dl());
  }
  function markDone() { var x = REC && texts()[REC.i]; if (x) { x.done = Date.now(); won(x); save(); } }

  /* ---------- edit by transcript (like Descript), and by hand when the AI or the sound is missing ---------- */
  /* the speech in a recording: 20 ms loudness steps; quiet for 0.25 s or more is a pause; pieces shorter than 0.15 s are noise */
  function islands(buf) {
    var ch = buf.numberOfChannels, n = buf.length, sr = buf.sampleRate, step = Math.round(sr * 0.02), m = Math.floor(n / step), rms = new Float32Array(m), data = [];
    for (var c = 0; c < ch; c++) data.push(buf.getChannelData(c));
    for (var i = 0; i < m; i++) { var s = 0; for (var j = i * step; j < (i + 1) * step; j += 2) { var v = 0; for (var c2 = 0; c2 < ch; c2++) v += data[c2][j]; v /= ch; s += v * v; } rms[i] = Math.sqrt(s / (step / 2)); }
    var sorted = Array.prototype.slice.call(rms).sort(function (a, b) { return a - b; }), floor = sorted[Math.floor(m * 0.12)] || 0, peak = sorted[Math.floor(m * 0.95)] || 0.1;
    var th = Math.max(0.008, floor * 2.2, floor + (peak - floor) * 0.12), out = [], on = -1, quiet = 0;
    for (var k = 0; k < m; k++) {
      if (rms[k] > th) { if (on < 0) on = k; quiet = 0; }
      else if (on >= 0) { quiet++; if (quiet >= 13) { out.push([on, k - quiet + 1]); on = -1; quiet = 0; } }
    }
    if (on >= 0) out.push([on, m]);
    return {rms: rms, step: 0.02, list: out.filter(function (q) { return (q[1] - q[0]) * 0.02 >= 0.15; }).map(function (q) { return {s: Math.max(0, q[0] * 0.02 - 0.08), e: Math.min(buf.duration, q[1] * 0.02 + 0.1), t: '', f: false}; })};
  }
  /* 16 kHz mono WAV, base64 (what studio-ai "transcribe" takes), for one stretch of the sound */
  function wavB64(buf, s, e) {
    var sr = 16000, n = Math.max(1, Math.floor((e - s) * sr)), ch = buf.numberOfChannels, src = [], r = buf.sampleRate / sr, out = new DataView(new ArrayBuffer(44 + n * 2));
    for (var c = 0; c < ch; c++) src.push(buf.getChannelData(c));
    var str = function (o, x) { for (var i = 0; i < x.length; i++) out.setUint8(o + i, x.charCodeAt(i)); };
    str(0, 'RIFF'); out.setUint32(4, 36 + n * 2, true); str(8, 'WAVE'); str(12, 'fmt '); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 1, true); out.setUint32(24, sr, true); out.setUint32(28, sr * 2, true); out.setUint16(32, 2, true); out.setUint16(34, 16, true); str(36, 'data'); out.setUint32(40, n * 2, true);
    var o0 = Math.floor(s * buf.sampleRate);
    for (var i = 0; i < n; i++) { var k = o0 + Math.floor(i * r), v = 0; for (var c3 = 0; c3 < ch; c3++) v += (src[c3][k] || 0); v /= ch; out.setInt16(44 + i * 2, Math.max(-1, Math.min(1, v)) * 32767, true); }
    var b = new Uint8Array(out.buffer), bin = ''; for (var q = 0; q < b.length; q += 0x8000) bin += String.fromCharCode.apply(null, b.subarray(q, q + 0x8000));
    return btoa(bin);
  }
  var ED = null, PX = 36;   /* timeline: one 36 px picture a second */
  /* the edit screen (1 Dec 2026, Emmanuel): the video on top, the words as flowing text, one timeline strip with a fixed centre playhead.
     ✂︎ once where the bad part starts, swipe, ✂︎ again where it ends: the part between is gone and the gap closes. Tap a word or the space
     between two words, then Delete. Undo takes back the last cut. Cuts are kept as source-time ranges; the kept video is everything else. */
  function edit() {
    var R = REC; if (!R || !R.blob) return;
    ED = {words: [], cuts: [], hist: [], sel: null, mark: null, buf: null, rms: null, pcs: null, an: null, big: false, st: t('listen'), J: null, dur: R.ms / 1000};
    R.el.className = 'sp-rec sp-editing';
    R.el.innerHTML = '<div class="sp-ed"><div class="sp-edtop"><button class="sp-ic" data-sp="edback" aria-label="' + esc(t('back')) + '">‹</button><span id="spDur"></span><span class="sp-ic sp-ghost"></span></div>' +
      '<div class="sp-edvw" data-sp="edpp"><div class="sp-cam' + (R.mir ? ' mir' : '') + '"><video class="sp-edv" src="' + R.url + '" playsinline preload="auto"></video></div>' + overlay(cur().text) + '<span class="sp-ppi" aria-hidden="true">▶</span></div>' +
      '<div class="sp-wbox"><div class="sp-words" id="spWords" role="group" aria-label="' + esc(t('words')) + '"></div><button class="sp-wbig" data-sp="edbig" id="spBig" aria-label="' + esc(t('edBigger')) + '">⤢</button></div>' +
      '<div class="sp-ai" id="spAi"><button class="sp-auto" data-sp="edauto" id="spAuto" disabled><span>✨</span>' + esc(t('auto')) + '</button><button class="sp-chip" data-sp="edfil" id="spFil" disabled>' + esc(t('fillersN')) + ' <b>0</b></button><button class="sp-chip" data-sp="edpau" id="spPau" disabled>❚❚ ' + esc(t('pausesN')) + ' <b>0</b></button></div>' +
      '<div class="sp-edpl"><button class="sp-pl" data-sp="edpp" id="spPl" aria-label="▶">▶</button><span id="spTm">0:00 / 0:00</span></div>' +
      '<div class="sp-tl"><div class="sp-tls" id="spTl" aria-label="' + esc(t('where')) + '"><div class="sp-tli" id="spTli"></div></div><i class="sp-tlph" aria-hidden="true"></i></div>' +
      '<div class="sp-edbar"><button class="sp-eb" data-sp="edundo" id="spUndo" aria-label="' + esc(t('undo')) + '"><span>↶</span><small>' + esc(t('undo')) + '</small></button>' +
      '<button class="sp-eb sp-cut" data-sp="edcut" id="spCut" aria-label="' + esc(t('cutHere')) + '"><span>✂︎</span></button>' +
      '<button class="sp-eb" data-sp="eddel" id="spDel" aria-label="' + esc(t('del')) + '"><span>⌫</span><small>' + esc(t('del')) + '</small></button></div>' +
      '<p class="sp-edst" id="spEdSt" role="status">' + esc(t('listen')) + '</p>' +
      '<div class="sp-edfoot"><button class="sp-save" id="spSaveCut" data-sp="savecut"><span>' + esc(t('saveCut')) + '</span></button></div></div>';
    var v = R.el.querySelector('.sp-edv'), tl = D.getElementById('spTl'), vw = R.el.querySelector('.sp-edvw');
    var pl = D.getElementById('spPl'); v.onplay = function () { vw.classList.remove('paused'); pl.textContent = '❚❚'; edLoop(); }; v.onpause = function () { vw.classList.add('paused'); pl.textContent = '▶'; };
    frames(R.url);
    v.onloadedmetadata = function () { if (ED && !ED.buf && isFinite(v.duration)) { ED.dur = v.duration; edPaint(); } };
    vw.classList.add('paused');
    tl.addEventListener('scroll', function () { if (!ED) return; if (ED.auto) { ED.auto = false; return; } if (!v.paused) v.pause(); v.currentTime = srcT(tl.scrollLeft / PX); hiWord(v.currentTime); });
    edPaint();
    audioOf(R).then(function (buf) {
      if (!ED) return;
      if (!buf) { ED.st = t('handOnly'); return edPaint(); }
      ED.buf = buf; ED.dur = buf.duration; var I = islands(buf); ED.rms = I.rms; ED.pcs = I.list.map(function (p) { return {s: p.s + 0.08, e: p.e - 0.1}; }); ED.st = t('tx', {p: 0}); edPaint();
      /* the words: parts of at most ~60 s cut at pauses, two at a time */
      var parts = [], st0 = 0, P = I.list;
      P.forEach(function (p, k) { if (p.e - st0 > 58 && k) { parts.push([st0, P[k - 1].e]); st0 = p.s; } });
      parts.push([st0, buf.duration]);
      var done = 0, ok = 0, segs = [];
      var one = function (pt) { return S.ai({action: 'transcribe', audio: wavB64(buf, pt[0], pt[1])}).then(function (j) { ok++; (j.segs || []).forEach(function (g) { segs.push({s: g.s + pt[0], e: g.e + pt[0], t: g.t, f: g.f}); }); }).catch(function (e) { if (/limit|sign_in/.test(String(e && e.message))) aiErr(e); }).then(function () { done++; if (ED) { ED.st = t('tx', {p: Math.round(done / parts.length * 100)}); stLine(); } }); };
      var q = parts.slice(), run = function () { var p = q.shift(); return p ? one(p).then(run) : Promise.resolve(); };
      return Promise.all([run(), run()]).then(function () { if (!ED) return; ED.words = wordsOf(segs); edAnalyze(); ED.st = ED.words.length ? t('edHelp') : ok ? t('edHelp') : t('aiHand'); edPaint(); });
    });
  }
  /* film strip: one small picture a second, taken from the take itself (like TikTok / CapCut) */
  function frames(url) {
    var v = D.createElement('video'), out = [], i = 0, E0 = ED; v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto'; v.src = url;
    var next = function () { if (ED !== E0) return; var d = ED.dur || v.duration || 0; if (i > d || i > 180) { v.removeAttribute('src'); return; } v.currentTime = Math.min(i + 0.05, Math.max(0, d - 0.05)); };
    v.onseeked = function () { if (ED !== E0) return; try { var c = D.createElement('canvas'); c.width = 36; c.height = 64; var x = c.getContext('2d'), vw = v.videoWidth || 9, vh = v.videoHeight || 16, k = Math.max(36 / vw, 64 / vh); x.drawImage(v, (36 - vw * k) / 2, (64 - vh * k) / 2, vw * k, vh * k); out[i] = c; ED.fr = out; } catch (e) { } i++; if (i % 4 === 0 || i > ED.dur) edPaint(); next(); };
    v.onloadeddata = next; v.onerror = function () { };
  }
  /* phrases -> words; each word gets a share of its phrase's time by its length */
  function wordsOf(segs) {
    var out = [];
    segs.sort(function (a, b) { return a.s - b.s; }).forEach(function (g, gi) {
      var ws = String(g.t || '').trim().split(/\s+/).filter(Boolean); if (!ws.length) return;
      var n = ws.reduce(function (a, w) { return a + w.length + 1; }, 0), d = g.e - g.s, at = g.s;
      ws.forEach(function (w) { var e = at + d * (w.length + 1) / n; out.push({s: at, e: e, t: w, f: !!g.f, g: gi}); at = e; });
    });
    return out;
  }
  /* cuts: merged, sorted source-time ranges; the kept video is what is left */
  function addCut(s, e) { return addCuts([[s, e]]) > 0; }
  /* many cuts as one step: one Undo takes all of them back. Returns how many of them cut something new. */
  function addCuts(list) {
    var add = list.map(function (c) { return [Math.max(0, c[0]), Math.min(ED.dur, c[1])]; }).filter(function (c) { return c[1] - c[0] >= 0.04 && !covered(c); });
    if (!add.length) return 0;
    ED.hist.push(ED.cuts.map(function (c) { return c.slice(); }));
    var all = ED.cuts.concat(add).sort(function (a, b) { return a[0] - b[0]; }), m = [];
    all.forEach(function (c) { var l = m[m.length - 1]; if (l && c[0] <= l[1] + 0.02) l[1] = Math.max(l[1], c[1]); else m.push(c.slice()); });
    ED.cuts = m; ED.J = null; return add.length;
  }
  function covered(c) { return ED.cuts.some(function (x) { return c[0] >= x[0] - 0.01 && c[1] <= x[1] + 0.01; }); }
  /* fillers, long pauses, stutters and repeated takes, found on the phone from the words and the sound (studio/spoken-edit.js, no AI cost) */
  function edAnalyze() { var X = W.StudioSpokenEdit; ED.an = X && ED.words.length ? X.analyze(ED.words, ED.pcs, ED.dur, ED.rms) : null; }
  function ranges() {
    var out = [], at = 0;
    ED.cuts.forEach(function (c) { if (c[0] > at) out.push({s: at, e: c[0]}); at = Math.max(at, c[1]); });
    if (ED.dur > at) out.push({s: at, e: ED.dur});
    return out.filter(function (r) { return r.e - r.s > 0.04; });
  }
  function total() { return ranges().reduce(function (a, r) { return a + r.e - r.s; }, 0); }
  function isCut(tm) { return ED.cuts.some(function (c) { return tm >= c[0] && tm < c[1]; }); }
  /* timeline time (gaps closed) <-> video time */
  function srcT(o) { var rs = ranges(), at = 0; for (var i = 0; i < rs.length; i++) { var d = rs[i].e - rs[i].s; if (o <= at + d) return rs[i].s + (o - at); at += d; } return rs.length ? rs[rs.length - 1].e : 0; }
  function outT(s) { var rs = ranges(), at = 0; for (var i = 0; i < rs.length; i++) { if (s < rs[i].s) return at; if (s <= rs[i].e) return at + s - rs[i].s; at += rs[i].e - rs[i].s; } return at; }
  /* while playing: jump over the cuts, keep the strip under the playhead */
  function edLoop() {
    var v = REC && REC.el.querySelector('.sp-edv'); if (!ED || !v || v.paused) return;
    /* a seek can land a hair before the cut's end (frame times): leave 30 ms slack and never re-seek while a seek runs, or it stalls */
    var c = v.seeking ? null : ED.cuts.filter(function (x) { return v.currentTime >= x[0] && v.currentTime < x[1] - 0.03; })[0];
    if (c) { if (c[1] >= ED.dur - 0.05) { v.pause(); v.currentTime = srcT(0); } else v.currentTime = c[1] + 0.01; }
    edSync(v.currentTime); W.requestAnimationFrame(edLoop);
  }
  function edSync(tm) { var tl = D.getElementById('spTl'), tmEl = D.getElementById('spTm'); if (tmEl) tmEl.textContent = clockS(outT(tm)).replace(/\.\d$/, '') + ' / ' + clockS(total()).replace(/\.\d$/, ''); if (!tl) return; var x = Math.round(outT(tm) * PX); if (Math.abs(tl.scrollLeft - x) > 0.5) { ED.auto = true; tl.scrollLeft = x; } hiWord(tm); }
  function hiWord(tm) { var el = D.getElementById('spWords'); if (!el) return; Array.prototype.forEach.call(el.querySelectorAll('.sp-w'), function (b) { var w = ED.words[+b.dataset.i]; b.classList.toggle('now', !!w && tm >= w.s && tm < w.e); }); }
  function stLine() { var s = D.getElementById('spEdSt'); if (s && ED) s.textContent = ED.mark != null ? t('cutB') : ED.st; }
  function edPaint() {
    if (!ED || !REC) return; var wd = D.getElementById('spWords'), tli = D.getElementById('spTli'), v = REC.el.querySelector('.sp-edv');
    if (wd) wd.innerHTML = ED.words.map(function (w, i) {
      var nx = ED.words[i + 1], gs = w.e, ge = nx ? nx.s : w.e, gap = nx ? '<button class="sp-gp' + (ED.sel && ED.sel.g && ED.sel.i === i ? ' sel' : '') + (ge - gs > 0.04 && isCut((gs + ge) / 2) ? ' off' : '') + (ge - gs >= 0.3 ? ' big' : '') + (ge - gs >= 0.6 ? ' long' : '') + '" data-sp="edgap" data-i="' + i + '" aria-label="' + esc(t('pause')) + '">' + (ge - gs >= 0.3 ? '❚❚ ' + (ge - gs).toFixed(1) + 's' : '') + '</button>' : '';
      var an = ED.an; return '<button class="sp-w' + (an && (an.fil[i] || an.stu[i]) ? ' fil' : '') + (an && an.retake[i] ? ' rt' : '') + (isCut((w.s + w.e) / 2) ? ' off' : '') + (ED.sel && !ED.sel.g && ED.sel.i === i ? ' sel' : '') + '" data-sp="edword" data-i="' + i + '">' + esc(w.t) + '</button>' + gap;
    }).join('');
    if (tli) {
      var rs = ranges(), tot = total(), w = Math.max(1, Math.round(tot * PX));
      tli.style.width = w + 'px';
      tli.innerHTML = rs.map(function (r) { return '<i class="sp-tlk" style="width:' + Math.max(1, (r.e - r.s) * PX).toFixed(1) + 'px"></i>'; }).join('') +
        (ED.mark != null ? '<b class="sp-tlm" style="left:' + (outT(ED.mark) * PX).toFixed(1) + 'px"></b>' : '');
      for (var r2 = 0; r2 <= tot; r2 += 2) tli.insertAdjacentHTML('beforeend', '<span class="sp-tlr" style="left:' + (r2 * PX) + 'px">' + clockS(r2).replace(/\.\d$/, '') + '</span>');
      if (ED.fr && ED.fr.length) { var fc = D.createElement('canvas'); fc.width = Math.min(w, 16000); fc.height = 64; fc.className = 'sp-tlw'; var fx = fc.getContext('2d');
        for (var fp = 0; fp < fc.width; fp += 36) { var sT = srcT((fp + 18) / PX), f = ED.fr[Math.floor(sT)] || ED.fr[Math.floor(sT) - 1]; if (f) fx.drawImage(f, fp, 0); }
        tli.appendChild(fc); } else
      if (ED.rms) { var cv = D.createElement('canvas'), h = 44; cv.width = Math.min(w, 16000); cv.height = h; cv.className = 'sp-tlw'; var x = cv.getContext('2d'), mx = 0; for (var q = 0; q < ED.rms.length; q++) mx = Math.max(mx, ED.rms[q]); x.fillStyle = 'rgba(255,255,255,.55)';
        for (var px = 0; px < cv.width; px += 3) { var s0 = srcT(px / PX), a = ED.rms[Math.floor(s0 / 0.02)] || 0, bh = Math.max(2, Math.sqrt(a / (mx || 1)) * (h - 8)); x.fillRect(px, (h - bh) / 2, 2, bh); }
        tli.appendChild(cv); }
    }
    var cutB = D.getElementById('spCut'); if (cutB) { cutB.classList.toggle('armed', ED.mark != null); cutB.setAttribute('aria-pressed', ED.mark != null); }
    var del = D.getElementById('spDel'); if (del) del.disabled = !ED.sel;
    var ed0 = REC.el.querySelector('.sp-ed'); if (ed0) ed0.classList.toggle('big', !!ED.big);
    var bg = D.getElementById('spBig'); if (bg) { bg.textContent = ED.big ? '⤡' : '⤢'; bg.setAttribute('aria-label', t(ED.big ? 'edSmaller' : 'edBigger')); bg.setAttribute('aria-expanded', !!ED.big); }
    var an = ED.an, left = function (list) { return an ? list.filter(function (c) { return !covered(c); }).length : 0; };
    var nf = an ? left(an.cuts.fillers) : 0, np = an ? left(an.cuts.pauses) : 0, na = an ? left(window.StudioSpokenEdit.autoCuts(an)) : 0;
    var cf = D.getElementById('spFil'); if (cf) { cf.disabled = !nf; cf.querySelector('b').textContent = nf; }
    var cp = D.getElementById('spPau'); if (cp) { cp.disabled = !np; cp.querySelector('b').textContent = np; }
    var au = D.getElementById('spAuto'); if (au) au.disabled = !na;
    var un = D.getElementById('spUndo'); if (un) un.disabled = !ED.hist.length && ED.mark == null;
    stLine();
    var d = D.getElementById('spDur'); if (d) d.textContent = clockS(total());
    var b = D.getElementById('spSaveCut'); if (b && ED.J) jobBtn(b, ED.J);
    if (v) edSync(v.currentTime);
  }
  function clockS(s) { s = Math.max(0, s); return Math.floor(s / 60) + ':' + ('0' + Math.floor(s % 60)).slice(-2) + (s < 60 ? '.' + Math.floor(s * 10 % 10) : ''); }
  function edTap(k, b, v) {
    if (k === 'edcut') { var now = v ? v.currentTime : 0; if (v && !v.paused) v.pause();
      if (ED.mark == null) { ED.mark = now; } else { var a = ED.mark; ED.mark = null; if (!addCut(Math.min(a, now), Math.max(a, now))) S.toast(t('cutSame')); else { ED.sel = null; if (v) v.currentTime = srcT(outT(Math.min(a, now))); } }
      return edPaint(); }
    if (k === 'edbig') { ED.big = !ED.big; edPaint(); var sw = D.getElementById('spWords'), nw = sw && sw.querySelector('.sp-w.now,.sp-w.sel'); if (nw) nw.scrollIntoView({block: 'center'}); return; }
    if ((k === 'edauto' || k === 'edfil' || k === 'edpau') && ED.an) { if (v && !v.paused) v.pause(); ED.mark = null; ED.sel = null;
      var X = W.StudioSpokenEdit, an = ED.an, list = k === 'edauto' ? X.autoCuts(an) : k === 'edfil' ? an.cuts.fillers.concat(an.cuts.stutters) : an.cuts.pauses;
      var before = total(), n = addCuts(list), cut = before - total();
      S.toast(!n ? t(k === 'edauto' ? 'autoNone' : 'allGone') : k === 'edauto' ? t('autoDone', {n: cut.toFixed(1) + ' s'}) : t(k === 'edfil' ? 'filDone' : 'pauDone', {n: n}));
      if (n && v) v.currentTime = srcT(0); return edPaint(); }
    if (k === 'edundo') { if (ED.mark != null) ED.mark = null; else if (ED.hist.length) { ED.cuts = ED.hist.pop(); ED.J = null; } return edPaint(); }
    if (k === 'edword' || k === 'edgap') { var i = +b.dataset.i, g = k === 'edgap'; if (!ED.big) ED.big = true; ED.sel = ED.sel && ED.sel.i === i && !!ED.sel.g === g ? null : {i: i, g: g};
      if (ED.sel && v) { v.pause(); var w = ED.words[i]; v.currentTime = g ? w.e : w.s; } return edPaint(); }
    if (k === 'eddel') { if (!ED.sel) return; var W0 = ED.words[ED.sel.i], N0 = ED.words[ED.sel.i + 1];
      if (ED.sel.g) { if (!N0 || !addCut(W0.e, N0.s)) S.toast(t('noPause')); } else addCut(W0.s, N0 && N0.s - W0.e < 0.6 ? N0.s : W0.e);
      ED.sel = null; return edPaint(); }
  }

  /* ---------- taps ---------- */
  function onClick(e) {
    var b = e.target.closest('[data-sp]'); if (!b) return; var k = b.dataset.sp;
    if (k === 'more') return more(b);
    if (k === 'sty') { var Y2 = StudioAcc.styles ? StudioAcc.styles() : {list: [], sel: ''}, sid = b.dataset.id, sx = Y2.list.filter(function (x) { return x.id === sid; })[0];
      if (!sid) return styleDlg(null); if (sid === Y2.sel) return styleDlg(sx); if (StudioAcc.styleUse) StudioAcc.styleUse(sid); SETO = true; return paint(); }
    if (k === 'sppl') { A.spPl = b.dataset.id || ''; save(); SETO = true; return paint(); }
    if (k === 'pk') { if (StudioAcc.pocketUse) StudioAcc.pocketUse(b.dataset.id); SETO = true; return paint(); }
    if (k === 'pov') { if (StudioAcc.mixSet) StudioAcc.mixSet(b.dataset.id !== 'one'); SETO = true; return paint(); }
    if (k === 'spttlon') { var T1 = TTL(); T1.on = !T1.on; save(); SETO = true; return paint(); }
    if (k === 'spttlcol') { var T2 = TTL(); T2.col = (T2.col || '#000000') === '#000000' ? '#ffffff' : '#000000'; save(); SETO = true; return paint(); }
    if (k === 'spmv') { var P2 = POS(); if (b.dataset.c === '1') { P2.x = POS0.x; P2.y = POS0.y; } else { nudge((+b.dataset.dx || 0) * 0.03, (+b.dataset.dy || 0) * 0.025); P2 = POS(); } setPos(P2); save(); if (!DOCK()) SETO = true;   /* under the chat a press must not open Settings over the videos */ return paint(); }
    if (k === 'splang') { A.spLang = b.dataset.l; save(); SETO = true; return paint(); }
    if (k === 'spsz') { var P1 = POS(); P1.s = Math.max(12, Math.min(40, P1.s + (+b.dataset.d || 0))); setPos(P1); save(); if (!DOCK()) SETO = true; return paint(); }
    if (k === 'vgrid' || k === 'vfeed') { VIEW = k === 'vfeed' ? 'feed' : 'grid'; if (VIEW === 'feed') return feedOpen(0); return paint(); }
    if (k === 'saveall') return saveTakes(TAKES.filter(function (x) { return (x.out || x.err) && !x.saved; }));
    if (k === 'write') return writeDlg(null);
    if (k === 'recsel') { var rs = {}; selIds().forEach(function (id) { rs[id] = 1; }); var li = texts().slice(0, CAP); for (var ri = 0; ri < li.length; ri++) if (rs[li[ri].id] && li[ri].text && !takeOf(li[ri].id)) return openRec(ri); return; }
    if (k === 'tsel') { var sid0 = b.dataset.id; if (!SPSEL) { SPSEL = {}; selIds0().forEach(function (x) { SPSEL[x] = 1; }); } if (SPSEL[sid0]) delete SPSEL[sid0]; else SPSEL[sid0] = 1; return paint(); }
    if (k === 'reone') return newText(+b.dataset.i);
    if (k === 'like') { var lx = texts().filter(function (q) { return q.id === b.dataset.id; })[0]; if (lx && lx.text && W.StudioAcc && W.StudioAcc.like) { W.StudioAcc.like(lx.text, 'spoken', lx.pk); paint(); } return; }
    if (k === 'liked') return W.StudioAcc && W.StudioAcc.libOpen && W.StudioAcc.libOpen();
    if (k === 'thsel') { A.spThumbSel = b.dataset.id; save(); thPick(); return paint(); }
    if (k === 'thrm') { e.stopPropagation(); if (!confirm(t('delThumb'))) return; return thRemove(b.dataset.id); }
    if (k === 'tools') return S.dlg('<div class="ig-sheet"><button class="ig-row2" data-sp="photo"><span>📷</span><b>' + esc(t('photo')) + '</b></button>' + (W.StudioAiMedia ? '<button class="ig-row2" data-sp="aiphoto"><span>✨</span><b>' + esc(t('aiPhoto')) + '</b></button>' : '') + '<button class="ig-row2" data-sp="viral"><span>🔥</span><b>' + esc(t('viral')) + ((A.myViral || []).length ? ' · ' + A.myViral.length : '') + '</b></button></div><div class="btns"><button class="btn" data-sp="wcancel">' + esc(t('cancel')) + '</button></div>');
    if (k === 'photo') { S.dlgClose(); return pickPhoto(); }
    if (k === 'aiphoto') { S.dlgClose(); } if (k === 'aiphoto') return W.StudioAiMedia.openMe({onUse: function (bl) { toThumb(bl).then(setThumb); }});
    if (k === 'viral') { S.dlgClose(); return viralDlg(); }
    if (k === 'vgo') return viralGo(b);
    if (k === 'wcancel') return S.dlgClose();
    if (k === 'wsave') { var v = String((D.getElementById('spW') || {}).value || '').trim(), nt = String((D.getElementById('spWn') || {}).value || '').trim().slice(0, 2000); if (v) { if (b.dataset.i !== '') { texts()[+b.dataset.i].text = v; texts()[+b.dataset.i].notes = nt; } else { var nw = {id: 's' + Date.now().toString(36), text: v, notes: nt, at: Date.now()}; if (texts().length < CAP) texts().push(nw); else { var rk = SPSEL ? vis().map(function (y, j) { return SPSEL[y.id] ? j : -1; }).filter(function (j) { return j >= 0; })[0] : undefined; if (rk == null) { S.toast(t('full')); return; } delete SPSEL[texts()[rk].id]; texts().splice(rk, 1, nw); } } save(); } S.dlgClose(); return paint(); }
    if (k === 'wdel') { texts().splice(+b.dataset.i, 1); save(); S.dlgClose(); return paint(); }
    if (k === 'rec') return openRec(+b.dataset.i);
    if (k === 'tfeed') { VIEW = 'feed'; return feedOpen(+b.dataset.i); }
    if (k === 'saveimg') return saveImage(+b.dataset.i);
    if (!REC) return;
    if (k === 'rclose') return closeRec();
    if (k === 'read') { REC.spoke = true; return say(cur().text); }
    if (k === 'tsize') return txSize(+b.dataset.d || 0);
    if (k === 'tmove') { nudge(+b.dataset.dx || 0, +b.dataset.dy || 0, cur().text); save(); return txApply(); }   /* 10 Dec 2026: the same steps as the joystick, left and right too */
    if (k === 'treset') { setPos(POS0); save(); return txApply(); }
    if (k === 'tremote') { REC.remote = !REC.remote; return recPaint(); }
    if (k === 'notes') { REC.notes = !REC.notes; REC.nedit = false; return recPaint(); }
    if (k === 'nedit') { REC.nedit = !REC.nedit; return recPaint(); }
    if (k === 'flash') { REC.flash = !REC.flash; if (REC.face !== 'user' && !torch(REC.flash)) REC.flash = false; return recPaint(); }
    if (k === 'her') {
      var hc = REC.cc; if (!hc || REC.state !== 'idle') return;
      var hon = hc.on(!hc.want); try { localStorage.setItem(W.LowiCompanionCam.ON_KEY, hon ? '1' : '0'); } catch (e) { }
      if (REC.rec && !(REC.segs && REC.segs.length)) { REC.rec = null; REC.rs = null; REC.segs = null; REC.ms = 0; }   /* the next part starts from the new picture */
      return recPaint();
    }
    if (k === 'flip') { if (REC.face !== 'user' && REC.flash) torch(false); REC.face = REC.face === 'user' ? 'environment' : 'user'; recPaint(); return startCam(); }
    if (k === 'asphoto') { if (REC.v.readyState >= 2) toThumb(REC.v).then(setThumb).then(function () { S.toast(t('photoSet')); }); return; }
    if (k === 'retake') { var i = REC.i; dropTake(REC.take); closeRec(); return openRec(i); }
    if (k === 'finish') return finish();
    if (k === 'pp') { var pv = REC.el.querySelector('.sp-play'); if (pv) { pv.muted = false; if (pv.paused) pv.play().catch(function () { }); else pv.pause(); } return; }
    if (k === 'savev') return saveTakes([REC.take]);
    if (k === 'renew') return newText(REC.i, function () { if (REC && REC.state === 'idle') recPaint(); });
    if (k === 'mic') return micTap();
    if (k === 'michelp') return micHelp();
    if (k === 'micretry') { REC.micErr = ''; REC.micBadX = false; return startCam(); }
    if (k === 'mbx') { REC.micBadX = true; return recPaint(); }
    if (k === 'nativedlg') { S.dlgClose(); return nativePick(true); }
    if (k === 'railx') { REC.railOpen = !REC.railOpen; return recPaint(); }
    if (k === 'delseg') return delSeg();
    if (k === 'nfs') { var NP0 = NP(); NP0.fs = Math.max(13, Math.min(34, NP0.fs + (+b.dataset.d || 0))); A.spNotesPos = NP0; save(); var nc = REC.el.querySelector('.sp-notes'); if (nc) nc.style.fontSize = NP0.fs + 'px'; return; }
    if (k === 'native') return nativePick(true);
    if (k === 'upload') return nativePick(false);
    if (k === 'nexttext') { var n = (REC.i + 1) % vis().length; closeRec(); return openRec(n); }
    if (k === 'edit') return edit();
    if (k === 'edback') { ED = null; return revPaint(); }
    if (!ED) return;
    var ev = REC.el.querySelector('.sp-edv');
    if (k === 'edpp') { if (ev) { if (ev.paused) { if (isCut(ev.currentTime) || ev.currentTime >= ED.dur - 0.05) ev.currentTime = srcT(0); ev.play().catch(function () { }); } else ev.pause(); } return; }
    if (/^ed(cut|undo|word|gap|del|big|auto|fil|pau)$/.test(k)) return edTap(k, b, ev);
    if (k === 'savecut') { var rs = ranges(); if (!rs.length) return; if (!ED.J || (ED.J.wait && !ED.J.run)) { ED.J = job(REC, rs, false, 'spSaveCut'); return edPaint(); } return saveJob(b, ED.J, 'cut'); }
  }
  /* the round button: a tap starts / pauses; holding it records while held */
  /* move the text with a finger, size it with two fingers (or the text remote); never while recording */
  var DR = null;
  function txApply() { var P = POS(), tx = REC && REC.el.querySelector('.sp-tx'); if (tx) { tx.style.left = (xFor(cur().text, P) * 100).toFixed(2) + '%'; tx.style.top = (P.y * 100) + '%'; tx.style.fontSize = (P.s / 3.9).toFixed(2) + 'cqw'; } }
  function txDown(e) {
    if (!REC || REC.state !== 'idle' || !e.target.closest || !e.target.closest('.sp-rec .sp-tx')) return false;
    var st = REC.el.querySelector('.sp-ui>.sp-stage') || REC.el.querySelector('.sp-stage'), r = st.getBoundingClientRect(), P = POS();
    var wd = wide(cur().text, P.s); P.x = xIn(P.x, wd);   /* starts where the text shows, and goes as far as it fits */
    DR = {id: e.pointerId, x0: e.clientX, y0: e.clientY, p0: P, w: r.width, h: r.height, wd: wd, pts: {}}; DR.pts[e.pointerId] = [e.clientX, e.clientY];
    try { e.target.closest('.sp-tx').setPointerCapture(e.pointerId); } catch (x) { } e.preventDefault(); return true;
  }
  function txMove(e) {
    if (!DR || !REC) return; DR.pts[e.pointerId] = [e.clientX, e.clientY];
    if (e.pointerId !== DR.id) return;
    setPos({x: xIn(DR.p0.x + (e.clientX - DR.x0) / DR.w, DR.wd), y: Math.max(0.06, Math.min(0.85, DR.p0.y + (e.clientY - DR.y0) / DR.h)), s: POS().s}); txApply();
  }
  function txUp(e) { if (!DR) return; if (e.pointerId === DR.id) { DR = null; save(); } }
  function txSize(d) { var P = POS(); P.s = Math.max(12, Math.min(40, P.s + d)); setPos(P); save(); txApply(); }
  var PZ = null;
  function pzStart(e) { if (!REC || REC.state !== 'idle' || !e.touches || e.touches.length !== 2) return; var a = e.touches[0], b = e.touches[1]; PZ = {d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1, s: POS().s}; }
  function pzMove(e) { if (!PZ || !e.touches || e.touches.length !== 2) return; var a = e.touches[0], b = e.touches[1], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); var P = POS(); P.s = Math.max(12, Math.min(40, PZ.s * d / PZ.d)); setPos(P); txApply(); }
  function pzEnd() { if (PZ) { PZ = null; save(); } }
  function onDown(e) { if (nDown(e) || txDown(e)) return; var b = e.target.closest('[data-sp="shoot"]'); if (!b || !REC || !REC.stream) return; e.preventDefault(); REC.down = Date.now(); REC.was = REC.state; if (REC.state !== 'rec') begin(); }
  function onUp(e) { if (!REC || !REC.down) return; var held = Date.now() - REC.down; REC.down = 0; if (held > 350 && REC.state === 'rec') pause(); else if (REC.was === 'rec' && held <= 350) pause(); }
  /* swipe left / right (before recording) for the next text */
  var sx = 0, sy = 0;
  function onTs(e) { if (!REC || !e.touches[0]) return; sx = e.touches[0].clientX; sy = e.touches[0].clientY; }
  function onTe(e) { if (!REC || REC.state !== 'idle' || !e.changedTouches[0] || (e.target.closest && e.target.closest('.sp-tx,.sp-notes,.sp-remote')) || PZ) return; var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? 1 : -1); }
  D.addEventListener('click', onClick);
  D.addEventListener('pointerdown', onDown); D.addEventListener('pointerup', function (e) { nUp(e); txUp(e); onUp(e); }); D.addEventListener('pointercancel', function (e) { nUp(e); txUp(e); onUp(e); });
  D.addEventListener('pointermove', function (e) { nMove(e); txMove(e); });
  D.addEventListener('touchstart', pzStart, {passive: true}); D.addEventListener('touchmove', pzMove, {passive: true}); D.addEventListener('touchend', pzEnd, {passive: true});
  D.addEventListener('touchstart', onTs, {passive: true}); D.addEventListener('touchend', onTe, {passive: true});
  D.addEventListener('keydown', function (e) { if (!REC || (e.target && /TEXTAREA|INPUT/.test(e.target.tagName))) return; if (e.key === 'Escape') closeRec(); else if (REC.state === 'idle' && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) go(e.key === 'ArrowRight' ? 1 : -1); });

  var css = D.createElement('style');
  css.textContent = '.sp-shelf{margin-top:4px}.sp-thn{margin:4px 14px;font-size:13px;opacity:.75;text-align:center}.sp-ph .vm-tile{opacity:.6}.sp-ph .vm-tb{visibility:hidden}.sp-t2 .sp-tile{width:100%}' +
    '.sp-src{margin:0 12px 8px;border-radius:14px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.05);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);font-size:13px;line-height:1.35}.sp-src ul{list-style:none;margin:0;padding:4px 12px 10px}.sp-live ul{padding:8px 12px}.sp-src li{display:flex;gap:8px;padding:3px 0}.sp-src li i{flex:none;width:14px;font-style:normal;color:#7be0a0;text-align:center}.sp-src li.go{opacity:.95}.sp-src li.go i::before{content:"";display:inline-block;width:9px;height:9px;border-radius:50%;border:2px solid rgba(255,255,255,.35);border-top-color:#fff;animation:spSpin .8s linear infinite}.sp-src li.ok{opacity:.72}' +
    '.sp-src>summary{min-height:40px;display:flex;align-items:center;gap:8px;padding:0 12px;cursor:pointer;list-style:none}.sp-src>summary::-webkit-details-marker{display:none}.sp-src>summary span{font-weight:700;flex:none}.sp-src>summary span::before{content:"›";display:inline-block;margin-right:6px;transition:transform .2s}.sp-src[open]>summary span::before{transform:rotate(90deg)}.sp-src>summary em{font-style:normal;opacity:.7;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sp-src li b{flex:none;width:86px;font-weight:600;opacity:.6}.sp-src li span{min-width:0}@keyframes spSpin{to{transform:rotate(360deg)}}' +
    '.sp-acts{display:flex;gap:8px;padding:6px 12px}.sp-acts .btn{flex:1 1 0;min-width:0;justify-content:center}.sp-prof > .sp-acts{position:sticky;bottom:0;z-index:5;margin:0 -4px;padding:10px 12px calc(env(safe-area-inset-bottom,0px) + 10px);background:linear-gradient(rgba(5,9,18,0),rgba(5,9,18,.92) 30%)}' +
    '.sp-photo{display:flex;flex-direction:column;gap:4px;width:calc(100% - 24px);margin:0 12px 12px;padding:14px;border-radius:16px;border:1.5px dashed rgba(120,180,255,.6);background:rgba(120,180,255,.08);color:inherit;font:inherit;text-align:left;cursor:pointer}.sp-photo b{font-size:17px}.sp-photo small{opacity:.8;font-size:14px;line-height:1.35}' +
    '.sp-tile{position:relative;padding:0;border:0;background:#111;aspect-ratio:9/16;overflow:hidden}.sp-image-save{width:100%;min-height:44px;border-radius:10px;border:1px solid var(--line2);background:rgba(255,255,255,.06);color:inherit;font:inherit;font-weight:800;cursor:pointer;touch-action:manipulation}.sp-image-save:disabled{opacity:.35;cursor:default}.sp-cv{position:absolute;inset:0;background:#1b2233 center/cover no-repeat}' +
    '.sp-cv,.sp-stage,.sp-edvw{container-type:inline-size}.sp-ttl{position:absolute;left:7%;right:7%;top:11.3%;transform:translateY(-50%);text-align:center;pointer-events:none;z-index:1;font:600 3.33cqw/1.2 system-ui,-apple-system,"SF Pro Display",sans-serif;text-shadow:0 0 .25em rgba(255,255,255,.35)}.sp-ttl span{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.sp-ttl.lt{text-shadow:0 0 .25em rgba(0,0,0,.55)}.sp-tx{position:absolute;width:max-content;max-width:78%;transform:translateX(-50%);text-align:center;pointer-events:none;line-height:1.22}.sp-tx span{display:inline-block;color:#fff;font:700 1em/1.22 system-ui,-apple-system,"SF Pro Display",sans-serif;text-shadow:0 0 3px rgba(0,0,0,.85),0 1px 2px rgba(0,0,0,.9);-webkit-text-stroke:.2px rgba(0,0,0,.5)}' +
    '.sp-play1{position:absolute;left:6px;top:6px;width:26px;height:26px;border-radius:50%;background:rgba(0,0,0,.55);color:#fff;font-size:11px;display:grid;place-items:center}' +
    '.sp-ok{position:absolute;right:6px;bottom:6px;width:24px;height:24px;border-radius:50%;background:#3dffa0;color:#04261a;font-weight:800;display:grid;place-items:center}.sp-done .sp-cv{opacity:.7}' +
    '.sp-rec{position:fixed;inset:0;z-index:2147483000;background:#000;color:#fff;overflow:hidden;overflow:clip;touch-action:pan-y;-webkit-user-select:none;user-select:none;font-family:system-ui,-apple-system,sans-serif}' +
    /* the camera fills a phone screen like TikTok (the 9:16 frame covers the screen; a tall phone shows its middle) */
    '.sp-stage{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:max(100vw,calc(100dvh * 9 / 16));aspect-ratio:9/16;overflow:hidden;background:#000}' +
    '@media (min-aspect-ratio:10/16){.sp-stage{width:min(100vw,calc(100dvh * 9 / 16))}}' +
    '.sp-cam{position:absolute;inset:0}.sp-cam video{width:100%;height:100%;object-fit:cover;display:block}.sp-cam.mir video{transform:scaleX(-1)}' +
    '.sp-rec .sp-tx span{-webkit-text-stroke:.6px rgba(0,0,0,.6);text-shadow:0 0 6px rgba(0,0,0,.8),0 1px 3px rgba(0,0,0,.9)}.sp-rec .sp-tx{pointer-events:auto;touch-action:none;cursor:move;border-radius:10px;outline:1.5px dashed rgba(255,255,255,0);transition:outline-color .2s}.sp-rec.sp-idle .sp-tx{outline-color:rgba(255,255,255,.55)}' +
    '.sp-flash{position:absolute;top:0;bottom:0;left:max(0px,calc((100% - 100vw) / 2));right:max(0px,calc((100% - 100vw) / 2));pointer-events:none;box-shadow:inset 0 0 0 13vmin rgba(255,244,228,.97),inset 0 0 22vmin 18vmin rgba(255,244,228,.55)}' +
    '.sp-top{position:absolute;left:0;right:0;top:0;display:flex;align-items:center;gap:10px;padding:calc(env(safe-area-inset-top,0px) + 10px) 12px 0;z-index:3}' +
    '.sp-ic{flex:none;width:44px;height:44px;border-radius:50%;border:0;background:rgba(0,0,0,.38);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);color:#fff;font-size:19px;display:grid;place-items:center;cursor:pointer}.sp-ic.sp-ghost{background:none;-webkit-backdrop-filter:none;backdrop-filter:none}' +
    '.sp-n{flex:1;text-align:center;font-weight:700;font-size:15px;text-shadow:0 1px 3px #000}.sp-pill{display:inline-flex;align-items:center;gap:7px;padding:6px 13px;border-radius:99px;background:rgba(0,0,0,.42);font-variant-numeric:tabular-nums;text-shadow:none}.sp-pill b{width:9px;height:9px;border-radius:50%;background:#bbb}.sp-pill.on{background:#ff3b5c}.sp-pill.on b{background:#fff;animation:spBlink 1s steps(2) infinite}@keyframes spBlink{50%{opacity:.2}}' +
    /* the tools stand in one column on the right like TikTok; folded they show only their pictures, open they show their names */
    '.sp-rail{position:absolute;right:8px;top:max(calc(env(safe-area-inset-top,0px) + 64px),27dvh);z-index:4;display:flex;flex-direction:column;align-items:flex-end;gap:8px;max-height:calc(73dvh - env(safe-area-inset-bottom,0px) - 200px);overflow-y:auto;scrollbar-width:none;padding:2px}' +
    '.sp-rb{border:0;background:none;color:#fff;display:flex;align-items:center;justify-content:flex-end;gap:8px;padding:0;cursor:pointer;font:700 13px/1.15 system-ui;text-shadow:0 1px 3px rgba(0,0,0,.9);min-height:44px}' +
    '.sp-rb small{display:none;font-size:13px;padding:5px 10px;border-radius:12px;background:rgba(0,0,0,.42);white-space:nowrap}.sp-rail.open .sp-rb small{display:block}' +
    '.sp-ui{display:contents}.sp-ui>.sp-stage{background:none}' +
    '.sp-more svg{padding:6px !important;width:18px !important;height:18px !important;background:rgba(0,0,0,.28) !important}' +
    '.sp-rb svg,.sp-side svg{width:22px;height:22px;fill:none;stroke:#fff;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;box-sizing:content-box;padding:9px;border-radius:50%;background:rgba(0,0,0,.36);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)}' +
    '.sp-rb.on svg{background:#ffd60a;stroke:#1a1400}.sp-rb[data-sp=flash].on svg{fill:#1a1400}.sp-rb:disabled{opacity:.35}' +
    /* the text remote: size and place of every text */
    '.sp-remote{position:absolute;left:12px;right:12px;max-width:440px;margin:0 auto;top:calc(env(safe-area-inset-top,0px) + 66px);z-index:3;padding:8px 10px 10px;border-radius:18px;background:rgba(20,20,24,.62);-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px)}' +
    '.sp-remote>span{display:block;font:700 12px system-ui;opacity:.8;margin:0 0 6px 4px}.sp-remote>div{display:flex;align-items:center;gap:6px}.sp-remote button{flex:1;min-width:0;height:42px;border:0;border-radius:12px;background:rgba(255,255,255,.14);color:#fff;font:800 16px system-ui;cursor:pointer}.sp-remote i{width:1px;height:24px;background:rgba(255,255,255,.25)}' +
    /* notes: a card like TikTok's teleprompter, moved by its bar, sized by its corner */
    '.sp-notes{position:absolute;z-index:5;min-width:160px;min-height:90px;display:flex;flex-direction:column;border-radius:18px;background:rgba(16,16,20,.66);-webkit-backdrop-filter:blur(20px);backdrop-filter:blur(20px);box-shadow:0 10px 30px rgba(0,0,0,.35);animation:spUp .22s cubic-bezier(.2,.9,.3,1);box-sizing:border-box}@keyframes spUp{from{transform:translateY(24px);opacity:0}}' +
    '.sp-ngrip{font-size:14px;opacity:.7;letter-spacing:-2px}.sp-nsp{flex:1}.sp-nrs{position:absolute;right:0;bottom:0;width:30px;height:30px;touch-action:none;cursor:nwse-resize;background:linear-gradient(135deg,transparent 55%,rgba(255,255,255,.6) 55%,rgba(255,255,255,.6) 62%,transparent 62%,transparent 72%,rgba(255,255,255,.6) 72%,rgba(255,255,255,.6) 79%,transparent 79%);border-bottom-right-radius:18px}' +
    '.sp-nh{display:flex;align-items:center;gap:4px;padding:6px 6px 4px 10px;touch-action:none;cursor:move;flex:none}.sp-nb{min-height:34px;min-width:34px;border:0;border-radius:17px;padding:0 9px;background:rgba(255,255,255,.14);color:#fff;font:700 14px system-ui;cursor:pointer}.sp-nx{width:40px;padding:0;font-size:20px}' +
    '.sp-nbody{flex:1;min-height:0;overflow-y:auto;padding:2px 14px 18px;-webkit-user-select:text;user-select:text}.sp-nbody ul{margin:4px 0;padding-left:1.1em}.sp-nbody li{font:600 1em/1.35 system-ui;margin:4px 0}.sp-n0{font-size:15px;opacity:.8;margin:6px 0}' +
    '.sp-nta{width:100%;height:100%;min-height:60px;box-sizing:border-box;border:0;border-radius:12px;padding:10px;background:rgba(255,255,255,.1);color:#fff;font:600 17px/1.35 system-ui;resize:none}' +
    '.sp-bot{position:absolute;left:0;right:0;bottom:0;padding:22px 14px calc(env(safe-area-inset-bottom,0px) + 14px);z-index:3;text-align:center;background:linear-gradient(transparent,rgba(0,0,0,.35))}' +
    '.sp-row{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:10px}.sp-side{justify-self:center;border:0;background:none;color:#fff;display:flex;flex-direction:column;align-items:center;gap:4px;font:600 12px system-ui;cursor:pointer;min-width:64px;text-shadow:0 1px 3px #000}.sp-side.on svg{background:#fff;stroke:#111}.sp-side.sp-ghost{visibility:hidden}' +
    '.sp-fin span{width:46px;height:46px;border-radius:50%;background:#3dffa0;color:#04261a;font:800 22px system-ui;display:grid;place-items:center}' +
    '.sp-btn{flex:none;width:84px;height:84px;border-radius:50%;border:5px solid rgba(255,255,255,.95);background:transparent;display:grid;place-items:center;touch-action:none;cursor:pointer;padding:0}.sp-btn i{width:66px;height:66px;border-radius:50%;background:#ff3b5c;transition:all .18s}.sp-btn.on i{width:32px;height:32px;border-radius:8px}' +
    '.sp-hint{margin:8px 0 0;font-size:13px;opacity:.85;text-shadow:0 1px 3px #000}.sp-live .sp-hint{opacity:0}.sp-live .sp-rb:disabled{visibility:hidden}.sp-live .sp-more{visibility:hidden}' +
    /* review: tap the video to pause; three round actions and one big Save under the thumb */
    '.sp-ppi{position:absolute;left:50%;top:50%;width:76px;height:76px;margin:-38px 0 0 -38px;border-radius:50%;background:rgba(0,0,0,.45);display:grid;place-items:center;font-size:30px;opacity:0;transition:opacity .15s;pointer-events:none}.sp-stage.paused .sp-ppi{opacity:1}' +
    '.sp-revb{padding-top:40px;background:linear-gradient(transparent,rgba(0,0,0,.55))}.sp-acts{display:flex;justify-content:center;gap:26px;margin-bottom:12px}.sp-act{border:0;background:none;color:#fff;display:flex;flex-direction:column;align-items:center;gap:5px;font:600 12px system-ui;cursor:pointer;min-width:64px}' +
    '.sp-act span{width:50px;height:50px;border-radius:50%;background:rgba(255,255,255,.16);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);display:grid;place-items:center;font-size:22px}' +
    '.sp-save{--p:0%;position:relative;overflow:hidden;width:100%;max-width:440px;height:54px;border:0;border-radius:27px;background:rgba(255,255,255,.18);color:#fff;font:800 17px system-ui;cursor:pointer}.sp-save::before{content:"";position:absolute;inset:0;width:var(--p);background:#ff3b5c;transition:width .3s}.sp-save.ready::before{width:100%}.sp-save span{position:relative}' +
    /* edit */
    '.sp-ed{position:absolute;inset:0;display:flex;flex-direction:column;background:#0b0d12;padding:calc(env(safe-area-inset-top,0px) + 6px) 14px 0}.sp-edtop{display:flex;align-items:center;justify-content:space-between;margin-bottom:6px}.sp-edtop span{font:700 15px system-ui;font-variant-numeric:tabular-nums}' +
    '.sp-edvw{position:relative;flex:none;height:min(38dvh,92vw);aspect-ratio:9/16;margin:0 auto;border-radius:16px;overflow:hidden;background:#000;cursor:pointer}.sp-edvw .sp-tx{pointer-events:none;outline:0}.sp-edvw .sp-ppi{opacity:0}.sp-edvw.paused .sp-ppi{opacity:1}' +
    '.sp-edvw{transition:height .28s cubic-bezier(.2,.8,.2,1)}.sp-ed.big .sp-edvw{height:min(19dvh,46vw)}.sp-ed.big .sp-tl{height:64px}.sp-ed.big .sp-edst{display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden}' +
    '.sp-wbox{position:relative;flex:1;min-height:56px;display:flex}.sp-wbox .sp-words{flex:1;min-height:0}.sp-ed.big .sp-wbox{background:rgba(255,255,255,.04);border-radius:14px;margin-top:8px}.sp-ed.big .sp-words{padding:10px 40px 10px 10px}' +
    '.sp-wbig{position:absolute;top:8px;right:2px;width:34px;height:34px;border-radius:50%;border:0;background:rgba(255,255,255,.12);color:#fff;font-size:17px;cursor:pointer}' +
    '.sp-w.rt{color:#ff8a9a;text-decoration:underline wavy rgba(255,90,110,.6);text-underline-offset:4px}.sp-w.fil{background:rgba(255,210,122,.12)}.sp-gp.long{background:rgba(255,210,122,.18);color:#ffd27a}' +
    '.sp-ai{flex:none;display:flex;gap:8px;align-items:center;margin-top:8px;overflow-x:auto;scrollbar-width:none}.sp-ai::-webkit-scrollbar{display:none}' +
    '.sp-auto{flex:none;display:inline-flex;align-items:center;gap:5px;height:36px;padding:0 13px;border:0;border-radius:19px;background:linear-gradient(135deg,#ffd27a,#ff9f5a);color:#1a1205;font:700 13.5px system-ui;cursor:pointer}' +
    '.sp-chip{flex:none;height:34px;padding:0 10px;border:1px solid rgba(255,255,255,.16);border-radius:17px;background:rgba(255,255,255,.06);color:#fff;font:600 12.5px system-ui;cursor:pointer}.sp-chip b{color:#ffd27a;margin-left:3px}' +
    '.sp-auto:disabled,.sp-chip:disabled{opacity:.38;cursor:default}.sp-w.off.fil,.sp-w.off.rt{background:none;text-decoration:line-through;text-decoration-color:#ff5a6e}' +
    '.sp-words{flex:1;min-height:56px;overflow-y:auto;padding:12px 2px 6px;font:400 19px/1.75 system-ui,-apple-system,sans-serif;color:rgba(255,255,255,.82)}' +
    '.sp-w{display:inline;border:0;background:none;color:inherit;font:inherit;padding:4px 1px;margin:0;border-radius:6px;cursor:pointer}.sp-w.fil{color:#ffd27a}.sp-w.now{color:#ff3b5c}.sp-w.off{opacity:.4;text-decoration:line-through;text-decoration-color:#ff5a6e}.sp-w.sel{background:#28457a;color:#fff;box-shadow:0 0 0 1px #4d74c4}' +
    '.sp-gp{display:inline-block;width:12px;height:1.3em;vertical-align:middle;border:0;background:none;padding:0 4px;margin:0 -2px;border-radius:5px;cursor:pointer;position:relative}.sp-gp::after{content:"";position:absolute;inset:-10px -4px}.sp-gp.big{width:auto;height:auto;padding:1px 7px;margin:0 3px;border-radius:7px;background:rgba(255,255,255,.1);color:#fff;font:600 12px ui-monospace,monospace;vertical-align:1px}.sp-gp.sel{background:#28457a;box-shadow:0 0 0 1px #4d74c4}.sp-gp.off{opacity:.35;text-decoration:line-through}' +
    '.sp-edpl{flex:none;display:flex;align-items:center;gap:12px;margin-top:8px}.sp-pl{width:48px;height:48px;border-radius:50%;border:0;background:#fff;color:#0b0d12;font:800 18px system-ui;cursor:pointer}#spTm{font:600 14px ui-monospace,monospace;opacity:.85}' +
    '.sp-tl{position:relative;flex:none;height:92px;margin:6px -14px 0;border-block:1px solid rgba(255,255,255,.1)}.sp-tls{height:100%;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;padding:0 50%;box-sizing:border-box;touch-action:pan-x}.sp-tls::-webkit-scrollbar{display:none}' +
    '.sp-tli{position:relative;height:64px;margin-top:22px;display:flex;gap:0}.sp-tlk{display:block;height:100%;background:rgba(255,255,255,.12);border-right:2px solid #0b0d12;box-sizing:border-box}.sp-tlw{position:absolute;left:0;top:0;height:64px;pointer-events:none;border-radius:8px}.sp-tlr{position:absolute;top:-19px;font:500 11px ui-monospace,monospace;opacity:.55;transform:translateX(-50%)}' +
    '.sp-tlm{position:absolute;top:-6px;bottom:-6px;width:3px;margin-left:-1px;background:#ffd27a;border-radius:2px}.sp-tlph{position:absolute;left:50%;top:0;bottom:0;width:3px;margin-left:-1.5px;background:#fff;border-radius:2px;box-shadow:0 0 6px rgba(0,0,0,.6);pointer-events:none}' +
    '.sp-edbar{flex:none;display:flex;align-items:center;justify-content:space-around;padding:10px 0 2px}.sp-eb{min-width:72px;min-height:64px;border:0;border-radius:20px;background:rgba(255,255,255,.1);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font:700 24px system-ui;cursor:pointer}.sp-eb small{font:600 12px system-ui;opacity:.8}.sp-eb:disabled{opacity:.3}' +
    '.sp-eb.sp-cut{width:84px;height:84px;border-radius:50%;background:#fff;color:#0b0d12;font-size:36px}.sp-eb.sp-cut.armed{background:#ffd27a;box-shadow:0 0 0 4px rgba(255,210,122,.35)}.sp-edst{margin:4px 2px 0;font-size:13px;opacity:.75;text-align:center;min-height:1.2em}' +
    '.sp-edfoot{flex:none;padding:8px 0 calc(env(safe-area-inset-bottom,0px) + 10px);display:flex;justify-content:center}' +
    /* takes on the grid, Save all, the review's note, For You */
    '.sp-tb{position:absolute;right:6px;bottom:6px;min-width:30px;height:30px;padding:0 6px;border-radius:15px;background:rgba(0,0,0,.6);color:#fff;font:800 13px system-ui;display:grid;place-items:center;font-variant-numeric:tabular-nums}.sp-tb[data-st=ready]{background:#ff3b5c}.sp-tb[data-st=saved]{background:#3dffa0;color:#04261a}.sp-tb[data-st=err]{background:#ffb020;color:#2a1a00}' +
    /* the microphone button: green with moving bars when it hears you, red when off, amber when there is none */
    '.sp-micic{position:relative;display:block}.sp-mic.on svg{stroke:#3dffa0;background:rgba(0,0,0,.36);box-shadow:inset 0 0 0 2px #3dffa0}.sp-mic.off svg{background:#e0484f}.sp-mic.none svg{background:#ffb020;stroke:#2a1a00}' +
    '.sp-lv{position:absolute;left:50%;bottom:-10px;transform:translateX(-50%);display:flex;align-items:center;gap:2px;height:16px;padding:1px 5px;border-radius:8px;background:rgba(0,0,0,.6)}.sp-lv i{display:block;width:3px;height:14px;border-radius:2px;background:#3dffa0;transform:scaleY(.2);transform-origin:center;transition:transform 60ms linear}.sp-mic:not(.on) .sp-lv{display:none}' +
    /* the microphone said no: what it said and the way that always has sound */
    /* the microphone card sits low in the middle, above the round button: it never covers the text or the face */
    '.sp-micbad{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom,0px) + 150px);z-index:4;width:min(calc(100% - 24px),400px);box-sizing:border-box;display:flex;align-items:center;gap:6px;padding:7px 7px 7px 14px;border-radius:24px;background:rgba(20,20,24,.72);-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px);color:#fff;box-shadow:inset 0 0 0 1.5px rgba(255,176,32,.8)}' +
    '.sp-mbt{flex:1;min-width:0;display:flex;flex-direction:column}.sp-mbt b{font-size:13px;color:#ffc24d}.sp-mbt small{font-size:12px;opacity:.85;line-height:1.25}' +
    '.sp-micbad button{flex:none;height:38px;border:0;border-radius:19px;padding:0 12px;background:#ffb020;color:#2a1a00;font:700 13px system-ui;cursor:pointer}.sp-micbad .sp-mbg+.sp-mbg{width:38px;padding:0;background:rgba(255,255,255,.16);color:#fff}.sp-micbad .sp-mbx{width:30px;height:30px;padding:0;background:none;color:#fff;opacity:.7}.sp-nopen .sp-micbad,.sp-live .sp-micbad{display:none}' +
    /* dialogs and toasts opened from the camera or For You come above them (they opened behind before: "How to allow" looked dead) */
    'body:has(.sp-rec) #dlg,body:has(.sp-feed) #dlg{z-index:2147483200}body:has(.sp-rec) .toast,body:has(.sp-feed) .toast{z-index:2147483300}' +
    '.sp-steps{margin:8px 0 12px;padding-left:22px;line-height:1.45}' +
    /* parts like TikTok: a bar at the top, ⌫ the last one, ✓ done */
    '.sp-segs{position:absolute;left:12px;right:12px;top:calc(env(safe-area-inset-top,0px) + 4px);z-index:4;height:4px;border-radius:2px;background:rgba(255,255,255,.22);display:flex;gap:2px;overflow:hidden}.sp-segs i{display:block;height:100%;background:#ff3b5c}.sp-segs i.now{background:#ff8fa3}' +
    '.sp-side2{justify-self:center;display:flex;align-items:center;gap:12px;min-width:64px}.sp-del,.sp-fin2{width:46px;height:46px;border-radius:50%;border:0;cursor:pointer;font:800 20px system-ui;display:grid;place-items:center}.sp-del{background:rgba(255,255,255,.2);color:#fff;-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)}.sp-fin2{background:#3dffa0;color:#04261a}' +
    '.sp-native svg{background:rgba(255,255,255,.18)}' +
    '.sp-bgnote{margin:0 0 10px;font-size:13px;opacity:.85;text-shadow:0 1px 3px #000}.sp-pill.mute{background:#ffb020;color:#2a1a00}' +
    'html.sp-feed-on,html.sp-feed-on body{overflow:hidden}.sp-feed{position:fixed;inset:0;z-index:2147482900;background:#000;color:#fff}' +
    '.sf-list{position:absolute;inset:0;overflow-y:auto;scroll-snap-type:y mandatory;overscroll-behavior:contain;scrollbar-width:none}.sf-list::-webkit-scrollbar{display:none}' +
    '.sf-s{position:relative;height:100dvh;scroll-snap-align:start;scroll-snap-stop:always;overflow:hidden}.sf-fr{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(100vw,calc(100dvh * 9 / 16));aspect-ratio:9/16}' +
    '@media (max-aspect-ratio:10/16){.sf-fr{width:max(100vw,calc(100dvh * 9 / 16))}}.sf-fr .sp-cv{border-radius:0}.sf-v{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.sf-v.mir{transform:scaleX(-1)}.sf-fr .sp-tx{z-index:1}' +
    '.sf-side{position:absolute;right:8px;bottom:calc(env(safe-area-inset-bottom,0px) + 90px);display:flex;flex-direction:column;gap:14px;z-index:2}' +
    '.sf-lk.on span{color:#ff4d6d}' +
    '.sf-b{border:0;background:none;color:#fff;display:flex;flex-direction:column;align-items:center;gap:3px;min-width:60px;cursor:pointer;font:600 12px system-ui;text-shadow:0 1px 3px rgba(0,0,0,.8)}.sf-b:disabled{opacity:.4;cursor:default}.sf-b span{width:52px;height:52px;border-radius:50%;background:rgba(0,0,0,.4);display:grid;place-items:center;font-size:24px;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}.sf-b.spin span{animation:spSpin 1s linear infinite}@keyframes spSpin{to{transform:rotate(360deg)}}' +
    '.sf-save span[data-st=ready]{background:#ff3b5c}.sf-save span[data-st=saved]{background:#3dffa0;color:#04261a}.sf-save span[data-st=making]{font-size:14px;font-weight:800}' +
    '.sf-meta{position:absolute;left:16px;bottom:calc(env(safe-area-inset-bottom,0px) + 22px);margin:0;font:700 14px system-ui;text-shadow:0 1px 3px #000;z-index:2}' +
    '.sf-x{position:absolute;left:12px;top:calc(env(safe-area-inset-top,0px) + 10px);z-index:3;width:46px;height:46px;border-radius:50%;border:0;background:rgba(0,0,0,.45);color:#fff;font-size:26px;cursor:pointer}' +
    '.sf-snd{position:absolute;left:50%;top:calc(env(safe-area-inset-top,0px) + 18px);transform:translateX(-50%);margin:0;padding:6px 12px;border-radius:14px;background:rgba(0,0,0,.45);font:600 13px system-ui;z-index:3;pointer-events:none;transition:opacity .3s}.sp-feed.snd .sf-snd{opacity:0}' +
    '@media (prefers-reduced-motion:reduce){.sp-notes{animation:none}.sp-pill.on b{animation:none}.sp-btn i,.sp-save::before{transition:none}}';
  D.head.appendChild(css);

  /* ---------- the chat (10 Dec 2026): what this screen does when asked ---------- */
  var CHAT = {
    ctx: function () { var Y = W.StudioAcc && StudioAcc.styles ? StudioAcc.styles() : {list: []};
      return {kind: 'spoken', lists: (S.lists ? S.lists() : []).map(function (q) { return {id: q.id, name: q.name}; }), styles: (Y.list || []).map(function (x) { return {id: x.id, name: x.name}; })}; },
    run: chatRun
  };
  /* one understood ask (StudioChat.core.parse): what it learns from / style / language, the remote, then the text: yours as it is (one
     video: a free place, or the first ticked one not filmed yet), new versions of a text you pasted, or new ones. Cuts and B-roll
     numbers are Clip's. Answers with what really happened and a way back (Undo). */
  function chatRun(it) {
    var C = W.StudioChat, c = C.t, lines = [], touched = false;
    if (!A) return Promise.resolve({lines: []});
    if (BUSY) return Promise.resolve({lines: [c('busy')]});
    var before = {sp: JSON.stringify(texts()), pl: A.spPl || '', lang: A.spLang || '', pos: JSON.stringify(A.spPos || null), sty: W.StudioAcc && StudioAcc.styles ? StudioAcc.styles().sel : '', acc: A.id};
    var undo = function () {
      if (!A || A.id !== before.acc) return;
      try { A.spoken = JSON.parse(before.sp); var p0 = JSON.parse(before.pos); if (p0) A.spPos = p0; else delete A.spPos; } catch (e) { }
      A.spPl = before.pl; if (before.lang) A.spLang = before.lang; else delete A.spLang;
      if (before.sty && StudioAcc.styleUse && StudioAcc.styles().sel !== before.sty) StudioAcc.styleUse(before.sty);
      SPSEL = null; save(); paint();
    };
    if (it.list !== undefined) { A.spPl = it.list; touched = true; var sn = srcName(); lines.push(it.list === '*' ? c('rSwipe', {n: sn.n}) : it.list === '' ? c('rInspo', {n: sn.n}) : c('rList', {s: sn.name, n: sn.n})); }
    if (it.style && W.StudioAcc && StudioAcc.styleUse) { StudioAcc.styleUse(it.style); touched = true; lines.push(c('rStyle', {s: it.styleName || ''})); }
    if (it.lang) { A.spLang = it.lang; touched = true; lines.push(c('rLang', {s: C.langName(it.lang)})); }
    if (it.size || it.sizeTo) { var P1 = POS(); P1.s = Math.max(12, Math.min(40, it.sizeTo || P1.s + it.size)); setPos(P1); touched = true; lines.push(c('rSize', {n: Math.round(P1.s)})); }
    if (it.center) { var P2 = POS(); P2.x = POS0.x; P2.y = POS0.y; setPos(P2); touched = true; lines.push(c('rCenter')); }
    else if (it.move) { nudge(it.move.dx * 0.06, it.move.dy * 0.05); touched = true; lines.push(c('rMove')); }
    if (it.cut || it.rolls || it.rollsN || it.pick) lines.push(c('rClipOnly'));
    if (touched) { save(); paint(); }
    var end = function () { return {lines: lines, undo: touched ? undo : null}; };
    var free = function (x) { return !x.done && !takeOf(x.id); };
    /* your own text, exactly as you wrote it, as one video */
    if (it.mode === 'use' && it.paste) {
      var txt = String(it.paste).trim().slice(0, 600), l = texts(), nw = mkText(txt), k = -1;
      if (Array.isArray(it.where) && l[it.where[0] - 1]) k = it.where[0] - 1;
      else if (l.length >= CAP) { var tick = {}; selIds().forEach(function (id) { tick[id] = 1; }); k = vis().findIndex(function (x) { return tick[x.id] && free(x); }); if (k < 0) k = vis().findIndex(free); if (k < 0) { lines.push(c('rFull')); return Promise.resolve(end()); } }
      if (k >= 0) { seen(l[k].text); if (SPSEL && SPSEL[l[k].id]) { delete SPSEL[l[k].id]; SPSEL[nw.id] = 1; } l.splice(k, 1, nw); lines.push(c('rPutSwap')); } else { l.push(nw); lines.push(c('rPutNew')); }
      touched = true; save(); paint(); lines.push(c('rNextSp'));
      return Promise.resolve(end());
    }
    /* new texts, or new versions of the text you pasted (in its language) */
    if (it.mode === 'write' || it.mode === 'remix') {
      var rmx = it.mode === 'remix' && !!it.paste, lg = rmx ? (C.core.langOf(it.paste) || SL()) : SL(), l2 = texts();
      var room = Math.max(0, CAP - l2.length), ids = selIds().filter(function (id) { var x = l2[idxOf(id)]; return x && (!it.count && !rmx || free(x)); }), want;
      if (it.count || rmx) { want = Math.min(12, it.count || 3); var e2 = Math.min(want, room); ids = ids.slice(0, want - e2); want = e2 + ids.length; }
      else { ids = ids.slice(0, 12); want = ids.length + Math.min(12 - ids.length, room); }
      if (!want) { lines.push(c('rFull')); return Promise.resolve(end()); }
      WISH = rmx ? {mode: 'remix', paste: String(it.paste).slice(0, 1200), say: it.wish || '', lang: lg} : {mode: 'write', say: it.wish || '', lang: lg};
      BUSY = true; srcPaint();
      return gen(want).then(function (got) {
        var made = got.length;
        ids.forEach(function (id) { if (!got.length) return; var q = idxOf(id); if (q < 0) return; seen(l2[q].text); var nx = mkText(got.shift(), GEN.pk); l2.splice(q, 1, nx); if (SPSEL && SPSEL[id]) { delete SPSEL[id]; SPSEL[nx.id] = 1; } });
        got.slice(0, Math.max(0, CAP - l2.length)).forEach(function (s) { l2.push(mkText(s, GEN.pk)); });
        save(); touched = touched || !!made;
        if (!made) lines.push(c('rNone'));
        else { lines.push(rmx ? (made === 1 ? c('rRemixed1', {s: C.langName(lg)}) : c('rRemixed', {n: made, s: C.langName(lg)})) : (made === 1 ? c('rWrote1') : c('rWrote', {n: made}))); if (made < want) lines.push(c('rFew', {m: want - made})); lines.push(c('rNextSp')); }
      }, function (e) { var m = String(e && e.message || ''); if ((m === 'members_only' || m === 'sign_in') && W.StudioMember) { StudioMember.sheet('ai'); lines.push(c('rStop')); } else lines.push(m === 'limit' ? t('limit') : t('aiFail')); })
        .then(function () { WISH = null; BUSY = false; if (GEN) GEN.live = false; paint(); return end(); });
    }
    return Promise.resolve(end());
  }
  function mount(host, acc, one) {
    HOST = host; A = acc; ONE = !!one;
    /* 10 Dec 2026: the chat sits right above this box, with the remote under it (its taps reach the page's own tap handler); 9 Dec 2026: not in the one profile */
    if (!ONE && W.StudioChat && StudioChat.place) { StudioChat.place('spoken', host, CHAT); host.__dock = 1; }
    if (HOST.__acc !== A.id) SPSEL = null; HOST.__acc = A.id; thLoad();
    if (TAKES.acc !== A.id) { var acc0 = A.id; takesLoad(acc0).then(function (l) { if (!A || A.id !== acc0) return; var have = {}; TAKES.forEach(function (k) { have[k.id] = 1; }); TAKES = TAKES.filter(function (k) { return k.acc === acc0; }).concat(l.filter(function (k) { return !have[k.id]; })).sort(function (a, b) { return a.at - b.at; }); TAKES.acc = acc0; paint(); setTimeout(bgRun, 1200); }); }
    paint();
  }
  /* Home's Record bubble: the next text not filmed yet (the grid tells what to do when there are none) */
  function openNext() { if (!A) return false; var l = vis(); if (!l.length) return false; var i = 0; for (var k = 0; k < l.length; k++) if (!l[k].done) { i = k; break; } openRec(i); return true; }
  W.StudioSpoken = {mount: mount, open: openNext, record: record, _bake: bake, _sound: soundTrack, _islands: islands, _join: joinParts, _wav: wavB64, _ed: function () { return ED; }};
})();
