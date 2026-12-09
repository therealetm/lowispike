/* LOWiSPIKE Studio · Video machine, phase 1: text tweeters (24 Nov 2026, Emmanuel: "I want my own editing app inside of this, but like
   almost automated ... upload that 60-second video and it will automatically be cut into different length ... 5 seconds ... 8 ... 13
   ... 21 ... I should be able to see all the chopped up versions, just like a TikTok profile ... the text on screen was already on
   there ... so the text doesn't cover the profile picture or the like button ... click on the video and move it with my finger ...
   these magnets ... clicks into the center ... a text on screen bio, I can just talk in there, just ramble ... the AI is able to take
   that text as their memory ... one is in I form, one is in U form ... one is teaching, one is relatable ... funny ... save all the
   clips into my gallery ... my daily task simply becomes clicking a button ... like GTA ... the CDs ... swipe through them").
   - Your style: the creator's own words (typed or spoken), kept per Studio account (StudioAcc.style), the AI's memory.
   - B-rolls: videos from the phone, kept ON THIS PHONE only (IndexedDB 'lowi-studio' / 'broll'), on a swipe shelf like CDs.
   - Cut & write: the picked B-roll is cut into 8 / 13 / 5 / 21 s pieces (plan()), each with its own style (I, you, general,
     teaching, relatable, funny); studio-ai "captions" writes one text per piece from the style + the picked playlist's videos.
   - Clips: a TikTok-profile grid. A clip opens the editor: the piece loops with its text; drag the text (it snaps to the centre
     lines and stays inside the safe zone that TikTok's buttons, name and caption never cover); edit the words, size and look.
   - Save: the piece is drawn with its text into a 1080x1920 video on the phone (canvas + MediaRecorder, sound kept where the
     browser allows), then "Save to phone" opens the share sheet (iPhone: Save Video). Nothing is uploaded.
   Phase 2 (spoken tweeters: camera, teleprompter) and phase 3 (3 for today per playlist) follow.
   24 Nov 2026, evening (Emmanuel: "switch from inspo to storage ... my B-rolls at the top ... swipe to see all the B-rolls, and then
   below that, I see the cut version. So it doesn't have to always cut my B-rolls again and again ... click on the button, they're all
   filled ... save ... going and posting"): every B-roll is cut ONCE, when it is added, and keeps its parts (st.cuts, per B-roll, texts
   and positions included). Studio > Profile has Inspo | B-rolls: the B-roll shelf on top, the chosen one's parts below, ✨ Fill texts
   (new texts every tap) and Save all. Made videos are not kept in the app (they go to the phone's gallery); only B-rolls use space. */
(function (W, D) {
  'use strict';
  var S = W.STUDIO; if (!S || W.StudioVM) return;
  var I = {en: 0, de: 1, es: 2}[S.L] || 0, esc = S.esc;
  if (W.StudioAcc && StudioAcc.onLikes) StudioAcc.onLikes(function () { refresh0(); });   /* a like removed in Your texts redraws the hearts */
  var T = {
    btn: ['🎬 Video machine', '🎬 Videomaschine', '🎬 Máquina de vídeos'], title: ['Video machine', 'Videomaschine', 'Máquina de vídeos'],
    style: ['Your style', 'Dein Stil', 'Tu estilo'], styleEmpty: ['Tell the AI who you are, what you post about and for whom. Type or just talk.', 'Erzähl der KI, wer du bist, worüber du postest und für wen. Tippen oder einfach reden.', 'Cuéntale a la IA quién eres, de qué publicas y para quién. Escribe o habla.'],
    edit: ['Edit', 'Bearbeiten', 'Editar'], save: ['Save', 'Speichern', 'Guardar'], speak: ['Talk', 'Sprechen', 'Hablar'], stop: ['Stop', 'Stopp', 'Parar'],
    brolls: ['Your B-rolls', 'Deine B-Rolls', 'Tus B-rolls'], add: ['Add B-roll', 'B-Roll hinzufügen', 'Añadir B-roll'], onPhone: ['Kept on this phone only.', 'Nur auf diesem Handy gespeichert.', 'Solo se guarda en este móvil.'],
    learn: ['Learn the style from', 'Stil lernen von', 'Aprender el estilo de'], none: ['No playlist', 'Keine Playlist', 'Sin lista'], lang: ['Text language', 'Sprache der Texte', 'Idioma de los textos'],
    go: ['✂️ Cut & write', '✂️ Schneiden & texten', '✂️ Cortar y escribir'], pick: ['Pick a B-roll first.', 'Wähl zuerst eine B-Roll.', 'Elige primero un B-roll.'],
    writing: ['Cutting and writing…', 'Schneide und schreibe…', 'Cortando y escribiendo…'], aiFail: ['The AI could not write right now. You can type the texts yourself.', 'Die KI konnte gerade nicht schreiben. Du kannst die Texte selbst eintippen.', 'La IA no pudo escribir ahora. Puedes escribir los textos tú.'],
    clips: ['Your clips', 'Deine Clips', 'Tus clips'], again: ['↻ New texts', '↻ Neue Texte', '↻ Textos nuevos'], saveAll: ['📲 Save all', '📲 Alle speichern', '📲 Guardar todos'],
    make: ['🎞 Make video', '🎞 Video machen', '🎞 Hacer vídeo'], making: ['Making the video… {p}%', 'Video wird gemacht… {p} %', 'Haciendo el vídeo… {p}%'], toPhone: ['📲 Save to phone', '📲 Aufs Handy speichern', '📲 Guardar en el móvil'],
    ready: ['Ready', 'Fertig', 'Listo'], size: ['Size', 'Größe', 'Tamaño'], plain: ['Plain', 'Schlicht', 'Simple'], box: ['Box', 'Box', 'Caja'],
    safe: ['Safe zone: TikTok’s buttons, name and caption never cover what is inside.', 'Sicherer Bereich: TikToks Knöpfe, Name und Beschreibung verdecken nichts darin.', 'Zona segura: los botones, nombre y descripción de TikTok no tapan lo de dentro.'],
    noRec: ['This browser cannot make videos. Open Studio in Safari or Chrome.', 'Dieser Browser kann keine Videos machen. Öffne Studio in Safari oder Chrome.', 'Este navegador no puede hacer vídeos. Abre Studio en Safari o Chrome.'],
    del: ['Delete this B-roll from the phone?', 'Diese B-Roll vom Handy löschen?', '¿Borrar este B-roll del móvil?'], back: ['Back', 'Zurück', 'Atrás'], all: ['All clips', 'Alle Clips', 'Todos los clips'],
    setT: ['Settings', 'Einstellungen', 'Ajustes'],   /* 1 Dec 2026: one short name, same as in Spoken */
    fill: ['✨ Fill texts', '✨ Texte füllen', '✨ Rellenar textos'], storeN: ['B-rolls on this phone: {p}', 'B-Rolls auf diesem Handy: {p}', 'B-rolls en este móvil: {p}'], used: ['{p} MB used', '{p} MB belegt', '{p} MB usados'],
    noRolls: ['1. Add a video (a B-roll).  2. Tell the chat what to write on it.  3. 🎬 Make, then 📲 Save.', '1. Füg ein Video hinzu (eine B-Roll).  2. Sag dem Chat, was drauf stehen soll.  3. 🎬 Machen, dann 📲 Speichern.', '1. Añade un vídeo (un B-roll).  2. Dile al chat qué escribir encima.  3. 🎬 Hacer y luego 📲 Guardar.'],
    textPh: ['Text on screen', 'Text im Bild', 'Texto en pantalla'],
    pgBack: ['Back', 'Zurück', 'Atrás'], libNone: ['No texts yet. Save videos to your Swipe file first.', 'Noch keine Texte. Speichere zuerst Videos in deiner Swipe-Datei.', 'Aún no hay textos. Guarda primero vídeos en tu archivo Swipe.'], aiOne: ['↻ AI text', '↻ KI-Text', '↻ Texto IA'], lib: ['📚 Library', '📚 Bibliothek', '📚 Biblioteca'], libH: ['Pick a text from your Swipe file', 'Nimm einen Text aus deiner Swipe-Datei', 'Elige un texto de tu Swipe file'],
    openTT: ['Open on TikTok ↗', 'Auf TikTok öffnen ↗', 'Abrir en TikTok ↗'], use: ['Use', 'Nehmen', 'Usar'], tr: ['Translate', 'Übersetzen', 'Traducir'], undo: ['↩ Back', '↩ Zurück', '↩ Atrás'],
    prep: ['🎬 Making your videos: {p} done', '🎬 Videos werden gemacht: {p} fertig', '🎬 Haciendo tus vídeos: {p} listos'],
    tapMake: ['▶ Tap to make the videos', '▶ Tippen, um die Videos zu machen', '▶ Toca para hacer los vídeos'],
    blocked: ['Making the videos stopped (the phone needed its memory, Low Power Mode, or the app was in the background). Tap the button to go on.', 'Das Machen der Videos hat gestoppt (das Handy brauchte Speicher, Stromsparmodus oder die App war im Hintergrund). Tipp auf den Knopf, um weiterzumachen.', 'Los vídeos se detuvieron (el móvil necesitó memoria, modo ahorro o la app estaba en segundo plano). Toca el botón para seguir.'],
    newH: ['Not used yet', 'Noch nicht benutzt', 'Aún sin usar'], usedH: ['✓ Used', '✓ Benutzt', '✓ Usados'], usedOn: ['✓ Used {p}', '✓ Benutzt {p}', '✓ Usado {p}'],
    allUsed: ['✓ All used: tap ✨ New texts', '✓ Alle benutzt: tipp auf ✨ Neue Texte', '✓ Todos usados: toca ✨ Textos nuevos'],
    stylePh: ['Who you are, your message, who you talk to, how you sound. E.g. “I lost 57 kg eating insulin-friendly food. I talk to people who are tired of diets. Short, honest, a bit funny.”', 'Wer du bist, deine Botschaft, mit wem du sprichst, wie du klingst. Z. B. „Ich habe 57 kg mit insulinfreundlichem Essen verloren. Ich spreche mit Leuten, die Diäten satt haben. Kurz, ehrlich, ein bisschen witzig.“', 'Quién eres, tu mensaje, a quién hablas, cómo suenas.'],
    myStyle: ['My style', 'Mein Stil', 'Mi estilo'], newStyle: ['＋ New style', '＋ Neuer Stil', '＋ Nuevo estilo'], styleName: ['Name (e.g. the account)', 'Name (z. B. der Account)', 'Nombre (p. ej. la cuenta)'],
    styleTip: ['Tap a style to use it; tap it again to change it.', 'Tipp einen Stil an, um ihn zu nehmen; nochmal tippen, um ihn zu ändern.', 'Toca un estilo para usarlo; tócalo otra vez para cambiarlo.'], delStyle: ['Delete style', 'Stil löschen', 'Eliminar estilo'], saveStyle: ['Save', 'Speichern', 'Guardar'],
    inspoDef: ['⭐ Inspo', '⭐ Inspo', '⭐ Inspo'],
    noPl: ['No playlists yet: put viral videos into a playlist in the Swipe file.', 'Noch keine Playlists: Leg virale Videos in der Swipe-Datei in eine Playlist.', 'Aún no hay playlists: pon vídeos virales en una playlist del Swipe file.'],
    pickPl: ['Pick a playlist first, so the AI learns from its texts.', 'Wähl zuerst eine Playlist, damit die KI von ihren Texten lernt.', 'Elige primero una playlist para que la IA aprenda de sus textos.'],
    /* 29 Nov 2026: For You feed, Title on screen */
    vGrid: ['▦ Grid', '▦ Raster', '▦ Cuadrícula']   /* 1 Dec 2026: same words as Spoken */, vFeed: ['▶ For You', '▶ Für dich', '▶ Para ti'],
    vfLike: ['Keep', 'Behalten', 'Guardar'], vfNew: ['New text', 'Neuer Text', 'Texto nuevo'], vfEdit: ['Edit', 'Bearbeiten', 'Editar'], vfSave: ['Save', 'Sichern', 'Guardar'], vfMaking: ['Making…', 'Wird gemacht…', 'Creando…'], vfSaved: ['Saved ✓', 'Gesichert ✓', 'Guardado ✓'],
    /* 2 Dec 2026, night (Emmanuel: "I want to individually be able to save a B roll ... it saves all"): one video, the same words as Spoken's Bild speichern */
    saveVid: ['Save video', 'Video speichern', 'Guardar vídeo'], vidShared: ['Video shared', 'Video geteilt', 'Vídeo compartido'], vidDl: ['Video downloaded', 'Video heruntergeladen', 'Vídeo descargado'], vidFail: ['Could not save this video. Try again.', 'Dieses Video konnte nicht gespeichert werden. Versuch es noch einmal.', 'No se pudo guardar el vídeo. Inténtalo otra vez.'], vidReady: ['Video ready: tap Save video', 'Video fertig: tipp auf Video speichern', 'Vídeo listo: toca Guardar vídeo'], vfSound: ['Tap for sound', 'Tippen für Ton', 'Toca para sonido'],
    vfDone: ['❤ {p} · Make & save', '❤ {p} · Machen & speichern', '❤ {p} · Hacer y guardar'], vfNone: ['Swipe up for the next one', 'Wisch hoch für das nächste', 'Desliza hacia arriba para el siguiente'],
    ttl: ['Title on screen', 'Titel im Bild', 'Título en pantalla'], ttlPh: ['e.g. 342 lbs - 01/26 | 216 lbs - 11/26', 'z. B. 155 kg - 01/26 | 98 kg - 11/26', 'p. ej. 155 kg - 01/26 | 98 kg - 11/26'],
    ttlOn: ['On every video', 'Auf jedem Video', 'En cada vídeo'], ttlOff: ['Off', 'Aus', 'No'], ttlCol: ['Black', 'Schwarz', 'Negro'], ttlColW: ['White', 'Weiß', 'Blanco'],
    plN: ['{p} videos', '{p} Videos', '{p} vídeos'], newT: ['✨ New texts', '✨ Neue Texte', '✨ Textos nuevos'], allT: ['All texts', 'Alle Texte', 'Todos los textos'], sizeAll: ['Size', 'Größe', 'Tamaño'],
    makeN: ['🎬 Make {p} videos', '🎬 {p} Videos machen', '🎬 Hacer {p} vídeos'], make1: ['🎬 Make 1 video', '🎬 1 Video machen', '🎬 Hacer 1 vídeo'], saveN: ['📲 Save {p}', '📲 {p} speichern', '📲 Guardar {p}'],
    makingN: ['🎬 Making video {p}', '🎬 Video {p} wird gemacht', '🎬 Haciendo vídeo {p}'], goOn: ['▶ Tap to go on', '▶ Tippen, um weiterzumachen', '▶ Toca para seguir'], pickParts: ['Tick the parts you want', 'Hak die Teile an, die du willst', 'Marca las partes que quieres'],
    howMake: ['🎬 Make puts the text on the video (about as long as the clip, keep the app open). 📲 Save sends it to your phone and ticks it ✓.', '🎬 Machen legt den Text aufs Video (etwa so lang wie der Clip, App offen lassen). 📲 Speichern schickt es aufs Handy und hakt es ✓ ab.', '🎬 Hacer pone el texto en el vídeo (dura lo que el clip, deja la app abierta). 📲 Guardar lo envía al móvil y lo marca ✓.'],
    leftN: ['🎬 {p} left to make', '🎬 Noch {p} zu machen', '🎬 Faltan {p}'], nowMaking: ['🎬 Making a video for the {p} B-roll', '🎬 Video für die {p}-B-Roll wird gemacht', '🎬 Haciendo un vídeo del B-roll de {p}'],
    colorL: ['Colour', 'Farbe', 'Color'], alignL: ['Alignment', 'Ausrichtung', 'Alineación'],
    tapEdit: ['Tap the text to type on the video · drag it to move it', 'Tipp auf den Text, um im Video zu schreiben · zieh ihn, um ihn zu verschieben', 'Toca el texto para escribir en el vídeo · arrástralo para moverlo'], done: ['Done', 'Fertig', 'Listo'], addText: ['＋ Tap to add text', '＋ Tippen für Text', '＋ Toca para añadir texto'],
    saveAgain: ['📲 Save {p} again', '📲 {p} nochmal speichern', '📲 Guardar {p} otra vez'], sizeN: ['Size {p}', 'Größe {p}', 'Tamaño {p}'],
    saved: ['✓ Saved', '✓ Gespeichert', '✓ Guardado'], made: ['🎬 Made', '🎬 Gemacht', '🎬 Hecho'], noText: ['No text yet', 'Noch kein Text', 'Sin texto aún'], adding: ['Adding…', 'Wird hinzugefügt…', 'Añadiendo…'],
    reOne: ['New text for this part', 'Neuer Text für diesen Teil', 'Texto nuevo para esta parte'], tick: ['Use this part', 'Diesen Teil nehmen', 'Usar esta parte'],
    daysAgo: ['{p} d ago', 'vor {p} T.', 'hace {p} d'], firstTexts: ['Tell the chat above what to make, or tap ✨ New texts.', 'Sag dem Chat oben, was er machen soll, oder tipp auf ✨ Neue Texte.', 'Dile al chat de arriba qué hacer, o toca ✨ Textos nuevos.'],
    swAll: ['Whole Swipe file', 'Ganzes Swipe file', 'Todo el Swipe file'], rollN: ['B-roll {p}', 'B-Roll {p}', 'B-roll {p}'],
    ready: ['Ready', 'Fertig', 'Listo'], today: ['Today', 'Heute', 'Hoy'], yest: ['Yesterday', 'Gestern', 'Ayer'], textLang: ['Text language', 'Textsprache', 'Idioma del texto'],
    fillNote: ['✨ Fill texts writes new texts on every part. Videos you saved stay in ✓ Used below.', '✨ Texte füllen schreibt neue Texte auf alle Teile. Gespeicherte Videos bleiben unten in ✓ Benutzt.', '✨ Rellenar textos escribe textos nuevos en todas las partes. Los vídeos guardados siguen abajo en ✓ Usados.'],
    usedTap: ['Tap a video to make it again and save it for another platform.', 'Tipp ein Video an, um es nochmal zu machen und für eine andere Plattform zu speichern.', 'Toca un vídeo para hacerlo otra vez y guardarlo para otra plataforma.'],
    saveNew: ['📲 Save {p} new', '📲 {p} neue speichern', '📲 Guardar {p} nuevos'],
    usedNote: ['Saved videos move here, so you can post them again on another platform. Tap one to save it again.', 'Gespeicherte Videos landen hier, damit du sie auf einer anderen Plattform nochmal posten kannst. Tipp eins an, um es nochmal zu speichern.', 'Los vídeos guardados vienen aquí para publicarlos en otra plataforma. Toca uno para guardarlo otra vez.'], aiWhy: ['The AI did not answer: {p}. Tap ↻ to try again, or type your own.', 'Die KI hat nicht geantwortet: {p}. Tipp auf ↻ für einen neuen Versuch oder schreib selbst.', 'La IA no respondió: {p}. Toca ↻ para reintentar o escribe tú.'],
    busy: ['too many requests right now', 'gerade zu viele Anfragen', 'demasiadas solicitudes ahora'], limit: ['daily limit reached', 'Tageslimit erreicht', 'límite diario alcanzado'], owner: ['sign in to LOWiSPIKE first', 'melde dich zuerst bei LOWiSPIKE an', 'inicia sesión en LOWiSPIKE primero'], net: ['no connection', 'keine Verbindung', 'sin conexión'],
    noSound: ['Clips are saved without the B-roll’s own sound: add your sound on TikTok.', 'Clips werden ohne den Ton der B-Roll gespeichert: Füg deinen Sound auf TikTok hinzu.', 'Los clips se guardan sin el sonido del B-roll: añade tu sonido en TikTok.'],
    /* 2 Dec 2026: what ✨ New texts really used (the same words as Spoken) */
    stRead: ['Reading {s} · {n} videos', 'Lese {s} · {n} Videos', 'Leyendo {s} · {n} vídeos'], stTaste: ['Your likes & saves as taste · {n}', 'Deine Likes & Gespeicherten als Geschmack · {n}', 'Tus likes y guardados como gusto · {n}'],
    stSkip: ['Skipping {n} texts you already have', 'Überspringe {n} Texte, die du schon hast', 'Saltando {n} textos que ya tienes'], stWrite: ['Writing {n} new…', 'Schreibe {n} neue…', 'Escribiendo {n} nuevos…'],
    stAgain: ['{n} repeats thrown out · writing again…', '{n} Wiederholungen aussortiert · schreibe nochmal…', '{n} repeticiones descartadas · escribiendo otra vez…'],
    built: ['Built from', 'Entstanden aus', 'Hecho con'], kSrc: ['Examples', 'Beispiele', 'Ejemplos'], kStyle: ['Style', 'Stil', 'Estilo'], kTaste: ['Taste', 'Geschmack', 'Gusto'], kNew: ['New', 'Neu', 'Nuevos'], kLang: ['Language', 'Sprache', 'Idioma'], kNot: ['Not used', 'Nicht genutzt', 'No usado'],
    srcEx: ['{s}: {n} videos with text on screen, hook or words', '{s}: {n} Videos mit Text im Bild, Hook oder Worten', '{s}: {n} vídeos con texto en pantalla, gancho o palabras'], srcOf: ['(of {n}, they take turns)', '(von {n}, wechseln sich ab)', '(de {n}, se turnan)'],
    srcOwn: ['incl. {n} of your viral videos', 'inkl. {n} deiner viralen Videos', 'incl. {n} de tus vídeos virales'], srcNone: ['so only your style was used', 'also nur dein Stil', 'así que solo tu estilo'],
    povOne: ['Same for all', 'Für alle gleich', 'Igual para todos'],
    srcStyle: ['My style: {s}', 'Mein Stil: {s}', 'Mi estilo: {s}'], srcNoStyle: ['No style written yet', 'Noch kein Stil geschrieben', 'Aún sin estilo'], allTp: ['all topics', 'alle Themen', 'todos los temas'],
    srcTaste: ['{n} liked & saved texts: voice only, never copied', '{n} gelikte & gespeicherte Texte: nur der Ton, nie kopiert', '{n} textos con like y guardados: solo el tono, nunca copiados'],
    srcMade: ['{n} new · checked against {h} you have', '{n} neu · geprüft gegen {h}, die du hast', '{n} nuevos · comparados con {h} que tienes'], srcDrop: ['{n} repeats thrown out', '{n} Wiederholungen aussortiert', '{n} repeticiones descartadas'],
    srcNot: ['Agent file, full transcripts', 'Agent-Datei, ganze Transkripte', 'Archivo Agent, transcripciones completas'],
    fewNew: ['{n} new · {m} kept their text (the AI only repeated)', '{n} neu · {m} behalten ihren Text (die KI hat nur wiederholt)', '{n} nuevos · {m} conservan su texto (la IA solo repetía)'],
    noNew: ['Only repeats came back, your texts stay. Try another source or topic.', 'Es kamen nur Wiederholungen, deine Texte bleiben. Probier eine andere Quelle oder ein anderes Thema.', 'Solo volvieron repeticiones, tus textos se quedan. Prueba otra fuente o tema.'],
    /* 9 Dec 2026: one profile */
    upT: ['Start with a video', 'Fang mit einem Video an', 'Empieza con un vídeo'], upS: ['Your video is cut into short parts. Then one tap writes a text on each.', 'Dein Video wird in kurze Teile geschnitten. Dann schreibt ein Tipp einen Text auf jeden.', 'Tu vídeo se corta en partes cortas. Luego un toque escribe un texto en cada una.'],
    upB: ['＋ Upload a video', '＋ Video hochladen', '＋ Subir un vídeo'], upMany: ['One or many. They stay on this phone.', 'Eins oder mehrere. Sie bleiben auf diesem Handy.', 'Uno o varios. Se quedan en este móvil.'],
    lenL: ['Parts of', 'Teile von', 'Partes de'], lenMix: ['mixed', 'gemischt', 'mixto'], lenQ: ['How long is each part?', 'Wie lang ist jeder Teil?', '¿Cuánto dura cada parte?'], lenS: ['{p} s', '{p} s', '{p} s'], lenDone: ['Cut into parts of {p} s', 'In Teile von {p} s geschnitten', 'Cortado en partes de {p} s'],
    camB: ['Camera', 'Kamera', 'Cámara'], camA: ['Camera: record yourself with your companion', 'Kamera: nimm dich mit deinem Begleiter auf', 'Cámara: grábate con tu compañero'], chatB: ['AI chat', 'KI-Chat', 'Chat IA'], chatA: ['AI chat: type or speak, or paste your own text', 'KI-Chat: tippen oder sprechen, oder eigenen Text einfügen', 'Chat IA: escribe o habla, o pega tu propio texto'],
    chatSee: ['See my videos', 'Meine Videos ansehen', 'Ver mis vídeos'],
    chatHow: ['Say what you want, or paste a text you found: one video gets it word for word, the others get remixes.', 'Sag, was du willst, oder füg einen Text ein, den du gefunden hast: ein Video bekommt ihn Wort für Wort, die anderen Varianten.', 'Di lo que quieres o pega un texto que encontraste: un vídeo lo lleva palabra por palabra, los demás versiones.'],
    addA: ['Add another video', 'Noch ein Video hinzufügen', 'Añadir otro vídeo'], sizeA: ['Text size', 'Textgröße', 'Tamaño del texto'], moveA: ['Move all texts', 'Alle Texte verschieben', 'Mover todos los textos'], langA: ['Language of the texts', 'Sprache der Texte', 'Idioma de los textos'],
    mvL: ['Left', 'Links', 'Izquierda'], mvU: ['Up', 'Hoch', 'Arriba'], mvC: ['Centre', 'Mitte', 'Centro'], mvD: ['Down', 'Runter', 'Abajo'], mvR: ['Right', 'Rechts', 'Derecha'],
    pSaveV: ['Save video', 'Video speichern', 'Guardar vídeo'], pSaveP: ['Save picture', 'Bild speichern', 'Guardar imagen'], pRec: ['Record', 'Aufnehmen', 'Grabar'], pEdit: ['Edit', 'Bearbeiten', 'Editar'],
    pNew: ['↻ New text', '↻ Neuer Text', '↻ Texto nuevo'], pNoText: ['This part has no text yet. Tap ↻ New text, or Edit to write your own.', 'Dieser Teil hat noch keinen Text. Tipp auf ↻ Neuer Text oder auf Bearbeiten und schreib selbst.', 'Esta parte aún no tiene texto. Toca ↻ Texto nuevo, o Editar para escribir el tuyo.'],
    pRecS: ['The first line stays on screen. The rest becomes your notes.', 'Die erste Zeile bleibt im Bild. Der Rest wird zu deinen Notizen.', 'La primera línea queda en pantalla. El resto son tus notas.'],
    picShared: ['Picture shared', 'Bild geteilt', 'Imagen compartida'], picDl: ['Picture downloaded', 'Bild heruntergeladen', 'Imagen descargada'], picFail: ['Could not save this picture. Try again.', 'Dieses Bild konnte nicht gespeichert werden. Versuch es noch einmal.', 'No se pudo guardar la imagen. Inténtalo otra vez.'],
    picWait: ['Making the picture…', 'Bild wird gemacht…', 'Creando la imagen…'], noCam: ['The camera is not available here.', 'Die Kamera ist hier nicht verfügbar.', 'La cámara no está disponible aquí.'],
    delRoll: ['Delete this video', 'Dieses Video löschen', 'Borrar este vídeo'], vidsN: ['Videos', 'Videos', 'Vídeos'],
    autoSrc: ['Swipe file: text on screen', 'Swipe file: Text im Bild', 'Swipe file: texto en pantalla'],
    setH: ['Texts and style', 'Texte und Stil', 'Textos y estilo'], setLearn: ['Learn from', 'Lernen von', 'Aprender de'], setAuto: ['Auto', 'Auto', 'Auto'], setLook: ['Look of the texts', 'Aussehen der Texte', 'Aspecto de los textos'], setDone: ['Done', 'Fertig', 'Listo'],
    aiPlain: ['No new texts: {p}.', 'Keine neuen Texte: {p}.', 'Sin textos nuevos: {p}.'], aiMember: ['New texts are for members. Sign in or become a member, then tap again. You can still write your own text: open a part and tap Edit.', 'Neue Texte sind für Mitglieder. Melde dich an oder werde Mitglied, dann tipp nochmal. Eigene Texte gehen trotzdem: Teil öffnen und Bearbeiten tippen.', 'Los textos nuevos son para miembros. Inicia sesión o hazte miembro y toca otra vez. Aún puedes escribir tu texto: abre una parte y toca Editar.'],
    aiDown: ['the AI did not answer', 'die KI hat nicht geantwortet', 'la IA no respondió'],
    ST: {I: ['I', 'Ich', 'Yo'], you: ['You', 'Du', 'Tú'], general: ['General', 'Allgemein', 'General'], teaching: ['Teaching', 'Lehrreich', 'Enseña'], relatable: ['Relatable', 'Nachfühlbar', 'Identificable'], funny: ['Funny', 'Lustig', 'Gracioso']}
  };
  var t = function (k, p) { var s = T[k][I]; return p != null ? s.replace('{p}', p) : s; };
  var tv = function (k, v) { var s = T[k][I]; for (var q in v) s = s.split('{' + q + '}').join(v[q]); return s; };   /* named {s} {n}, like Spoken's t */
  var STYLES = ['I', 'you', 'general', 'teaching', 'relatable', 'funny'];
  /* ---------- pure: cut plan (Fibonacci lengths the feed likes) ---------- */
  var LENS = [8, 13, 5, 21];
  /* 10 Dec 2026 (Emmanuel: "what if I want to actually post the long B-roll video, like the 60 seconds of it, and just slap on a text on
     screen ... What if I want to variate the seconds of the videos that have been cut ... I have no control over that"): asked for, a
     B-roll stays whole (one video, up to WHOLE s) or is cut into the seconds you name (one length, or several in turn; a rest of at
     least half a part, 3 s or more, is kept as a last shorter part). With nothing asked it is cut as before. */
  var WHOLE = 120;
  function plan(dur, opt) {
    var out = [], at = 0, k = 0, guard = 0; dur = Math.max(0, +dur || 0);
    var piece = function (from, len) { return {start: Math.round(from * 100) / 100, end: Math.round((from + len) * 100) / 100, sec: Math.max(1, Math.round(len)), style: STYLES[out.length % STYLES.length]}; };
    if (opt && opt.whole) { if (dur >= 2) { out.push(piece(0, Math.min(dur, WHOLE))); out[0].style = 'general'; } return out; }
    if (opt && opt.lens && opt.lens.length) {
      var ls = opt.lens.map(function (x) { return Math.max(3, Math.min(60, Math.round(+x) || 0)); });
      while (guard++ < 60) { var want = ls[k % ls.length], rest = dur - at; if (rest < want) { if (out.length && rest >= Math.max(3, want / 2)) out.push(piece(at, rest)); break; } out.push(piece(at, want)); at += want; k++; }
      if (!out.length && dur >= 2) { out.push(piece(0, dur)); out[0].style = 'general'; }
      return out;
    }
    while (dur - at >= 5 && guard++ < 40) {
      var left = dur - at, len = 0;
      for (var j = 0; j < LENS.length; j++) { var c = LENS[(k + j) % LENS.length]; if (c <= left) { len = c; k = (k + j + 1) % LENS.length; break; } }
      if (!len) break;
      out.push({start: Math.round(at * 100) / 100, end: Math.round((at + len) * 100) / 100, sec: len, style: STYLES[out.length % STYLES.length]});
      at += len;
    }
    if (!out.length && dur >= 2) out.push({start: 0, end: dur, sec: Math.round(dur), style: 'general'});
    return out;
  }
  /* the safe zone, as shares of the 9:16 frame (TikTok / Reels: top tabs, right buttons, bottom name + caption) */
  var SAFE = {l: 0.08, r: 0.84, t: 0.14, b: 0.68};
  function snap(v, to, d) { return Math.abs(v - to) < d ? to : v; }
  /* 9 Dec 2026 (Emmanuel: "the magic number is probably 5 seconds ... they can pick 6 seconds or 7 ... 8 seconds or 10"): a new B-roll is cut
     into parts of 5 s; the row under the B-rolls cuts it into another length. */
  var LEN_DEF = 5, LEN_OPTS = [5, 6, 7, 8, 10];
  function wordsN(s) { return String(s || '').trim().split(/\s+/).filter(Boolean).length; }
  /* the server sizes a text by seconds (about 2.5 words a second minus one second): the seconds that give a text of n words */
  function secForWords(n) { return Math.max(3, Math.min(60, Math.round((+n || 0) / 2.5) + 1)); }
  /* n items of a list, starting at start and going round (so every tap takes the next ones) */
  function rotate(list, start, n) { var out = [], l = (list || []).length; if (!l) return out; start = ((+start || 0) % l + l) % l; for (var i = 0; i < n; i++) out.push(list[(start + i) % l]); return out; }
  /* 9 Dec 2026 (Emmanuel: "we don't want to create shitty text ... they're not really coming from how it's written in the swipe file ...
     the viral structure of the videos that are in the swipe file ... how it's written, the amount of text ... is the copy paste ... it
     will remix the ones that are already in the playlist ... rotate"). Why the texts were poor: the AI got up to 20 examples at once
     and a made-up "style" per part (I, you, teaching, funny), sized every text by the part's seconds (5 s = 10 words whatever the
     examples do), and each example's notes (structure, why it worked) were sent under the label "said". It averaged all of it.
     Now every text is a remix of ONE example: text 1 of example 1, text 2 of example 2, same lines, breaks, length and point of view,
     other words and the creator's own topics. This rule leads the brief (the phone controls the brief, the examples and each part's
     seconds; the server's own prompt still needs the change in TICKETS.md LS-STUDIO-REMIX-SERVER). */
  var REMIX_RULE = 'HOW TO WRITE THIS BATCH (this rule comes before every other rule): text number N is a remix of example number N, and of no other example. Keep that example\'s shape exactly: the same number of lines, the same line breaks, about the same number of words in each line, the same point of view, the same kind of first line and the same turn at the end. Change the subject and the words to my own topics (below), so that no phrase of the example is left and it does not read like a copy. If the style label or the seconds disagree with the example, the example wins. Plain everyday words. No hashtags, no emojis, no quotes around it.';
  /* Record: the hook stays on screen, the rest becomes notes as short bullet points to talk freely from */
  function hookNotes(text) {
    var s = String(text || '').replace(/\r/g, '').trim(); if (!s) return {hook: '', notes: ''};
    var lines = s.split(/\n+/).map(function (l) { return l.trim(); }).filter(Boolean), hook = '', rest = [];
    var sent = function (l) { l = l.replace(/(\d)\.(\d)/g, '$1\u2024$2'); return (l.match(/[^.!?…]+[.!?…]+["”’)]*|[^.!?…]+$/g) || [l]).map(function (x) { return x.trim().replace(/\u2024/g, '.'); }).filter(Boolean); };   /* 2.5 hours stays one sentence */
    if (lines.length > 1) { hook = lines[0]; lines.slice(1).forEach(function (l) { rest = rest.concat(sent(l)); }); }
    else { var ss = sent(lines[0]); if (ss.length > 1) { hook = ss[0]; rest = ss.slice(1); } else hook = lines[0]; }
    return {hook: hook, notes: rest.map(function (x) { return '• ' + x.replace(/[.…]+$/, ''); }).join('\n')};
  }
  var core = {plan: plan, SAFE: SAFE, snap: snap, LENS: LENS, STYLES: STYLES, WHOLE: WHOLE, LEN_DEF: LEN_DEF, LEN_OPTS: LEN_OPTS, wordsN: wordsN, secForWords: secForWords, rotate: rotate, REMIX_RULE: REMIX_RULE, hookNotes: hookNotes};
  W.StudioVMCore = core;

  /* ---------- the phone's own store for B-rolls ---------- */
  function db() { return new Promise(function (res, rej) { var r = W.indexedDB.open('lowi-studio', 2); r.onupgradeneeded = function () { var d = r.result; if (!d.objectStoreNames.contains('broll')) d.createObjectStore('broll', {keyPath: 'id'}); if (!d.objectStoreNames.contains('made')) d.createObjectStore('made', {keyPath: 'id'}); }; r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); }; }); }
  function tx(mode, fn, store) { return db().then(function (d) { return new Promise(function (res, rej) { var x = d.transaction(store || 'broll', mode), st = x.objectStore(store || 'broll'), out = fn(st); x.oncomplete = function () { res(out && out.result !== undefined ? out.result : out); }; x.onerror = function () { rej(x.error); }; }); }); }
  var bAll = function () { return tx('readonly', function (s) { return s.getAll(); }); };
  var bPut = function (o) { return tx('readwrite', function (s) { s.put(o); }); };
  var bDel = function (id) { return tx('readwrite', function (s) { s.delete(id); }).then(function () { return mDelRoll(id); }); };
  /* 24 Nov 2026, night (Emmanuel: "why is it that a done video, I have to always click on make video? This is already done"): a finished
     video is kept on the phone (one per part, replaced when the part changes), so after closing the app it is still one tap to save */
  var mAll = function () { return tx('readonly', function (s) { return s.getAll(); }, 'made'); };
  var mPut = function (rollId, i, m) { return tx('readwrite', function (s) { s.put({id: rollId + ':' + i, roll: rollId, i: i, k: m.k, b: m.b, ts: Date.now()}); }, 'made').catch(function () { }); };
  var mDelRoll = function (rollId) { return tx('readwrite', function (s) { var rq = s.openCursor(); rq.onsuccess = function () { var cu = rq.result; if (!cu) return; if (cu.value.roll === rollId) cu.delete(); cu.continue(); }; }, 'made').catch(function () { }); };
  var madeLoaded = false;
  function loadMade() { if (madeLoaded) return Promise.resolve(); madeLoaded = true; return mAll().then(function (l) { (l || []).forEach(function (o) { var m = MADE[o.roll] = MADE[o.roll] || {}; if (!m[o.i]) m[o.i] = {b: o.b, k: o.k}; }); }, function () { }); }

  /* ---------- state ---------- */
  var SKEY = 'lowi.vm.v1', st = {sel: '', pl: '', lang: S.L, sess: null, cuts: {}}, rolls = [], view = 'home', cur = -1, el = null, urls = {}, made = {}, busy = false, styleOpen = false, recog = null;
  try { var o = JSON.parse(localStorage.getItem(SKEY) || 'null'); if (o && typeof o === 'object') st = Object.assign(st, o); } catch (e) { }
  if (!st.cuts || typeof st.cuts !== 'object') st.cuts = {};
  /* 24 Nov 2026, evening (Emmanuel: "once I've saved something, that should be in a different folder ... repurpose them on different
     platforms ... tell which one has already been used"): every saved video is remembered as a recipe (B-roll, part, text, place, size),
     never as a file, so the Used folder costs no space and any used video can be made and saved again */
  if (!Array.isArray(st.used)) st.used = [];
  /* 25 Nov 2026 (Emmanuel: "it also saves my size and my positioning preference, so I don't have to redo them all the time") */
  if (!st.pref || typeof st.pref !== 'object') st.pref = {size: 24, x: 0.5, y: 0.42, look: 'plain'};
  /* 29 Nov 2026 (Emmanuel: "a title on screen section where I can write a title ... save it ... click on activate ... every time it
     generates me a text on screen, it will also generate me that title text ... at the top ... in black writing"): one saved line, on or
     off, drawn small at the top of every part (previews, editor, For You and the saved video) */
  if (!st.title || typeof st.title !== 'object') st.title = {text: '', on: false, col: '#000000'};
  if (LEN_OPTS.indexOf(+st.len) < 0) st.len = LEN_DEF;
  function titleOn() { return !!(st.title && st.title.on && String(st.title.text || '').trim()); }
  function ckey(c) { var k = [c.start, c.end, c.text, c.x, c.y, c.size, c.look]; if (c.font || c.color || c.align) k.push(c.font || '', c.color || '', c.align || ''); if (titleOn()) k.push('T', String(st.title.text).trim(), st.title.col || ''); return JSON.stringify(k); }
  /* the made video of part i, only while it still matches the part as it is now (24 Nov 2026 bug: a changed size saved the old video) */
  function got(i) { var c = st.sess && st.sess.clips[i], m = made[i]; return c && m && m.k === ckey(c) ? m.b : null; }
  function usedOf(id) { return st.used.filter(function (u) { return u.roll === id; }); }
  /* 25 Nov 2026 (Emmanuel: "if I save something, there can be a check mark that I've used it"): a part counts as saved while it shows
     a text you saved; moving or resizing it keeps the ✓ (only new words make it new) */
  function tkey(c) { return JSON.stringify([c.start, c.end, String(c.text || '').trim()]); }
  st.used.forEach(function (u) { if (u && u.c && !u.t) u.t = tkey(u.c); });
  function isUsed(c) { if (!c || !String(c.text || '').trim()) return false; var k = tkey(c), id = st.sess && st.sess.id; return st.used.some(function (u) { return u.roll === id && u.t === k; }); }
  function markUsed(idxs) { var now = Date.now(); idxs.forEach(function (i) { var c = st.sess.clips[i], k = ckey(c), tk = tkey(c); if (c && c.text && W.StudioAcc && StudioAcc.win) StudioAcc.win(c.text, 'clip', c.pk); if (st.used.some(function (u) { return u.roll === st.sess.id && u.t === tk; })) { st.used.forEach(function (u) { if (u.roll === st.sess.id && u.t === tk) u.ts = now; }); return; } st.used.unshift({roll: st.sess.id, k: k, t: tk, ts: now, c: JSON.parse(JSON.stringify(c))}); }); st.used = st.used.slice(0, 300); SELSET = null; keep(); refresh(); }
  if (st.sess && st.sess.id && !st.cuts[st.sess.id]) st.cuts[st.sess.id] = st.sess.clips;   /* the one session of the first version becomes that B-roll's parts */
  if (st.sess && st.cuts[st.sess.id]) st.sess = {id: st.sess.id, clips: st.cuts[st.sess.id]};
  function keep() { try { localStorage.setItem(SKEY, JSON.stringify({sel: st.sel, pl: st.pl, lang: st.lang, sess: st.sess ? {id: st.sess.id} : null, cuts: st.cuts, used: st.used, pref: st.pref, title: st.title, len: st.len})); } catch (e) { } }
  var MADE = {};
  /* the parts of one B-roll: cut once, then kept */
  function useRoll(id) {
    var r = roll(id); if (!r) return false;
    if (!st.cuts[id] || !st.cuts[id].length) st.cuts[id] = plan(r.dur, {lens: [st.len]}).map(dress);   /* 9 Dec 2026: parts of 5 s (or the length picked) */
    if (st.sel !== id) SELSET = null;
    st.sel = id; if (!st.sess || st.sess.id !== id || st.sess.clips !== st.cuts[id]) st.sess = {id: id, clips: st.cuts[id]}; made = MADE[id] = MADE[id] || {}; keep(); return true;
  }
  /* 10 Dec 2026: cut one B-roll again, whole or into other seconds (asked for in the chat). Its parts start empty in your size and place;
     videos already made from the old parts are dropped from the phone's store (they no longer match), saved ones stay in your gallery
     and in ✓ Used. */
  function dress(c) { return Object.assign(c, {text: '', x: st.pref.x, y: st.pref.y, size: st.pref.size, look: st.pref.look}, st.pref.font ? {font: st.pref.font} : {}, st.pref.color ? {color: st.pref.color} : {}, st.pref.align ? {align: st.pref.align} : {}); }
  function recut(id, opt) {
    var r = roll(id); if (!r) return null; var next = plan(r.dur, opt && (opt.whole || opt.lens) ? opt : undefined).map(dress); if (!next.length) return null;
    st.cuts[id] = next; JOBS = JOBS.filter(function (j) { return j.r !== id; }); Object.keys(WANT1).forEach(function (k) { if (k.indexOf(id + ':') === 0) delete WANT1[k]; });
    MADE[id] = {}; mDelRoll(id);
    if (st.sess && st.sess.id === id) { st.sess = {id: id, clips: next}; made = MADE[id]; FR = []; SELSET = null; }
    keep(); return next;
  }
  /* 25 Nov 2026 (Emmanuel: "I'm trying to change the text manually ... it's buggy ... keep snapping back or snapping out"): the editor is
     never drawn again from the background (a video being made, a save): that rebuilt the text box under the finger and closed the
     keyboard. Only its button follows; the editor's own buttons still redraw it. */
  /* the length of one B-roll's parts (0 = mixed or whole), and cutting it into another one: the texts stay, part by part */
  function lenOf(id) { var cs = st.cuts[id] || []; if (!cs.length) return st.len; var s0 = cs[0].sec; if (cs.length === 1) return LEN_OPTS.indexOf(s0) >= 0 && roll(id) && roll(id).dur < s0 * 1.5 ? s0 : 0; return cs.slice(0, -1).every(function (c) { return c.sec === s0; }) ? s0 : 0; }
  function cutTo(id, n) {
    n = +n; if (LEN_OPTS.indexOf(n) < 0) return null; st.len = n; var old = (st.cuts[id] || []).map(function (c) { return {text: c.text, pk: c.pk}; });
    if (!roll(id)) { keep(); return null; }
    var nx = recut(id, {lens: [n]}); if (!nx) { keep(); return null; }
    nx.forEach(function (c, i) { if (old[i] && old[i].text) { c.text = old[i].text; if (old[i].pk) c.pk = old[i].pk; clampClip(c); } });
    old.slice(nx.length).forEach(function (o) { if (o.text) seen(o.text); });
    keep(); return nx;
  }
  function refresh() { if (FEED) feedPaint(); refreshMain(); }   /* 29 Nov 2026: an open For You feed follows every change too */
  function refreshMain() { if (inPart()) { partSync(); if (HOST && HOST.isConnected) mountPaint(); return; } if (inEdit()) { mkSync(); if (HOST && HOST.isConnected) mountPaint(); return; } if (el && el.classList.contains('on')) paint(); if (HOST && HOST.isConnected) mountPaint(); }
  var url = function (r) { if (!r) return ''; if (!urls[r.id]) urls[r.id] = URL.createObjectURL(r.blob); return urls[r.id]; };
  var roll = function (id) { return rolls.filter(function (r) { return r.id === id; })[0] || null; };
  var mixOn = function () { return !(W.StudioAcc && StudioAcc.mixOn) || StudioAcc.mixOn(); };
  var styleText = function () { return W.StudioAcc && StudioAcc.style ? StudioAcc.style() : ''; };
  var fmt = function (s) { s = Math.round(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

  function page() {
    if (el) return el;
    el = D.createElement('section'); el.id = 'vmach'; el.className = 'view vm'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    el.addEventListener('click', onClick); D.body.appendChild(el); return el;
  }
  function top(title, backTo) { return '<div class="vtop"><button class="ib" data-vm="' + (backTo || 'close') + '" aria-label="' + esc(t('back')) + '">‹</button><span class="cnt">' + esc(title) + '</span><span style="width:46px"></span></div>'; }
  function paint() {
    var p = page();
    if (view === 'home') {
      var s = styleText(), pls = S.lists ? S.lists() : [];
      p.innerHTML = top(t('title')) + '<div class="vbody">' +
        '<div class="vm-card"><div class="vm-ch"><b>' + esc(t('style')) + '</b>' + (styleOpen ? '' : '<button class="pill" data-vm="style">' + esc(t('edit')) + '</button>') + '</div>' +
        (styleOpen ? '<textarea id="vmStyle" class="vm-style" placeholder="' + esc(t('styleEmpty')) + '">' + esc(s) + '</textarea><div class="vm-row">' + (W.SpeechRecognition || W.webkitSpeechRecognition ? '<button class="btn" data-vm="mic">🎙 ' + esc(recog ? t('stop') : t('speak')) + '</button>' : '') + '<button class="btn pri" data-vm="styleSave">' + esc(t('save')) + '</button></div>'
          : '<p class="vm-styletx' + (s ? '' : ' empty') + '">' + esc(s ? s.slice(0, 220) + (s.length > 220 ? '…' : '') : t('styleEmpty')) + '</p>') + '</div>' +
        '<div class="vm-ch vm-h"><b>' + esc(t('brolls')) + '</b><small>' + esc(t('onPhone')) + '</small></div>' +
        '<div class="vm-shelf" id="vmShelf"><label class="vm-cd vm-add"><input type="file" accept="video/*" multiple hidden id="vmFile"><span>＋</span><b>' + esc(t('add')) + '</b></label>' +
        rolls.map(function (r) { return '<button class="vm-cd' + (r.id === st.sel ? ' on' : '') + '" data-vm="sel" data-id="' + esc(r.id) + '">' + (r.thumb ? '<img alt="" src="' + esc(r.thumb) + '">' : '') + '<i>' + fmt(r.dur) + '</i><em data-vm="rm" data-id="' + esc(r.id) + '" aria-label="✕">✕</em></button>'; }).join('') + '</div>' +
        '<div class="vm-ch vm-h"><b>' + esc(t('learn')) + '</b></div><div class="vm-chips">' + [{id: '', name: t('none')}].concat(pls).map(function (q) { return '<button class="pill' + (st.pl === q.id ? ' acc' : '') + '" data-vm="pl" data-id="' + esc(q.id) + '">' + esc(q.name) + '</button>'; }).join('') + '</div>' +
        '<div class="vm-ch vm-h"><b>' + esc(t('lang')) + '</b></div><div class="vm-chips">' + [['en', 'English'], ['de', 'Deutsch'], ['es', 'Español']].map(function (l) { return '<button class="pill' + (st.lang === l[0] ? ' acc' : '') + '" data-vm="lang" data-l="' + l[0] + '">' + l[1] + '</button>'; }).join('') + '</div>' +
        (st.sess && roll(st.sess.id) ? '<button class="btn vm-wide" data-vm="clips">▦ ' + esc(t('clips')) + ' (' + st.sess.clips.length + ')</button>' : '') + '</div>' +
        '<div class="vnav"><button class="btn pri vm-wide" data-vm="go"' + (busy ? ' disabled' : '') + '>' + esc(busy ? t('writing') : t('go')) + '</button></div>';
      var f = D.getElementById('vmFile'); if (f) f.onchange = function () { addFiles(f.files); };
      var sh = D.getElementById('vmShelf'); if (sh) { sh.onscroll = cdFocus; setTimeout(function () { var on = sh.querySelector('.on'); if (on) on.scrollIntoView({inline: 'center', block: 'nearest'}); cdFocus(); }, 30); }
    } else if (view === 'clips') {
      var ss = st.sess;
      p.innerHTML = top(t('clips'), 'home') + '<div class="vbody">' + (st.aiNote ? '<p class="vm-note">' + esc(st.aiNote) + '</p>' : '') + (qErr ? '<p class="vm-note">' + esc(t('blocked')) + '</p>' : '') + '<div class="vm-grid">' + ss.clips.map(function (c, i) { return tile(c, i, 'open'); }).join('') +
        '</div><p class="note vm-ns">' + esc(t('noSound')) + '</p></div><div class="vnav"><button class="btn" data-vm="again"' + (busy ? ' disabled' : '') + '>' + esc(busy ? t('writing') : t('again')) + '</button>' + saveBtn('pri') + '</div>';
      frames(); setTimeout(queue, 300);
    } else if (view === 'part') {
      p.innerHTML = partHTML(); var bx0 = D.getElementById('ptBox'); if (bx0) bx0.__h = partActs(); partWire();
    } else if (view === 'edit') {
      var c = st.sess.clips[cur];
      p.innerHTML = top((cur + 1) + ' / ' + st.sess.clips.length, fromProf ? 'part' : 'clips') + '<div class="vbody vm-eb"><div class="vm-stage" id="vmStage"><video id="vmV" playsinline muted loop autoplay src="' + esc(url(roll(st.sess.id))) + '"></video>' +
        '<canvas class="vm-pv" id="vmC" aria-hidden="true"></canvas><div class="vm-safe" aria-hidden="true"></div><i class="vm-gx" aria-hidden="true"></i><i class="vm-gy" aria-hidden="true"></i>' +
        '<div class="vm-text ghost" id="vmT" style="left:' + (c.x * 100) + '%;top:' + (c.y * 100) + '%;--fs:' + c.size + '">' + lines(c.text) + '</div>' +
        '<textarea id="vmIn" class="vm-inl' + (c.look === 'box' ? ' box' : '') + '" hidden rows="1" name="vm-onscreen-text" autocomplete="off" autocorrect="on" autocapitalize="off" spellcheck="true" data-form-type="other" aria-label="' + esc(t('textPh')) + '"></textarea>' +
        '<button type="button" class="vm-done" id="vmDone" hidden>' + esc(t('done')) + '</button>' +
        '<div class="vm-vsz" id="vmVsz" hidden role="slider" aria-label="' + esc(t('size')) + '" aria-valuemin="14" aria-valuemax="48"><i></i></div></div>' +
        '<div class="vm-tbar" id="vmTbar" hidden role="toolbar"><button type="button" data-tb="font" aria-label="Aa">Aa</button><button type="button" data-tb="color" aria-label="' + esc(t('colorL')) + '"><i class="vm-dot"></i></button>' +
          '<button type="button" data-tb="align" aria-label="' + esc(t('alignL')) + '"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path class="al" d="M4 6h16M7 12h10M5 18h14"/></svg></button>' +
          '<button type="button" data-tb="box" aria-label="' + esc(t('box')) + '"><b class="vm-boxi">A</b></button></div>' +
        '<p class="note vm-tapn">' + esc(t('tapEdit')) + '</p>' +
        '<p class="note vm-safen">' + esc(t('safe')) + '</p>' +

        '<div class="vm-row"><span class="vm-l">' + esc(t('size')) + '</span><input type="range" id="vmSz" min="16" max="40" step="1" value="' + c.size + '"><button class="pill' + (c.look !== 'box' ? ' acc' : '') + '" data-vm="look" data-l="plain">' + esc(t('plain')) + '</button><button class="pill' + (c.look === 'box' ? ' acc' : '') + '" data-vm="look" data-l="box">' + esc(t('box')) + '</button></div>' +
        '<div class="vm-row"><button class="pill" data-vm="aione">' + esc(t('aiOne')) + '</button><button class="pill" data-vm="lib">' + esc(t('lib')) + '</button>' + ['en', 'de', 'es'].map(function (l) { return '<button class="pill" data-vm="trc" data-l="' + l + '">' + esc(t('tr')) + ' ' + l.toUpperCase() + '</button>'; }).join('') + (c.orig != null ? '<button class="pill" data-vm="trundo">' + esc(t('undo')) + '</button>' : '') + '</div>' +
        '<div id="vmOut"></div></div>' +
        '<div class="vnav"><button class="btn" data-vm="prev">‹</button><button class="btn pri vm-wide" data-vm="make" id="vmMk">' + esc(mkLabel()) + '</button><button class="btn" data-vm="next">›</button></div>';
      wireEditor();
    }
  }
  /* the editor's button says what is true now: ready to save, being made in the background (with %), or not made yet */
  function mkLabel() { return got(cur) ? t('toPhone') : (qRun && qNow === cur ? t('making', qPc) : t('make')); }
  function lines(s) { return esc(s || '').replace(/\n/g, '<br>'); }
  function cdFocus() { var sh = D.getElementById('vmShelf'); if (!sh) return; var mid = sh.getBoundingClientRect().left + sh.clientWidth / 2; sh.querySelectorAll('.vm-cd').forEach(function (c) { var r = c.getBoundingClientRect(), d = Math.abs(r.left + r.width / 2 - mid); c.style.setProperty('--k', Math.max(0, 1 - d / (sh.clientWidth * 0.6)).toFixed(3)); }); }

  /* ---------- B-rolls ---------- */
  function meta(file) {
    return new Promise(function (res) {
      var v = D.createElement('video'), u = URL.createObjectURL(file); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = u;
      var done = function (thumb) { res({dur: v.duration || 0, thumb: thumb || ''}); URL.revokeObjectURL(u); };
      v.onloadedmetadata = function () { v.currentTime = Math.min(1, (v.duration || 1) / 3); };
      v.onseeked = function () { try { var c = D.createElement('canvas'), k = 240 / Math.max(v.videoWidth, v.videoHeight); c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k); c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); done(c.toDataURL('image/jpeg', 0.7)); } catch (e) { done(''); } };
      v.onerror = function () { done(''); }; setTimeout(function () { done(''); }, 8000);
    });
  }
  /* 25 Nov 2026 (Emmanuel: "when I upload a B-roll, I don't see any loading ... it shouldn't just start generating"): a placeholder
     with a spinner shows on the shelf while each B-roll is read, stored and cut; no text is written until you tap ✨ New texts */
  function addFiles(list) {
    var files = Array.prototype.slice.call(list || []); if (!files.length) return;
    ADDING += files.length; refresh();
    files.reduce(function (p, f) { return p.then(function () { return meta(f).then(function (m) { var o = {id: 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name: f.name, blob: f, dur: m.dur, thumb: m.thumb, ts: Date.now()}; rolls.unshift(o); st.sel = o.id; return bPut(o).then(function () { useRoll(o.id); }); }).then(function () { ADDING = Math.max(0, ADDING - 1); refresh(); }, function (e) { ADDING = Math.max(0, ADDING - 1); throw e; }); }); }, Promise.resolve())
      .then(function () { keep(); refresh(); }, function () { ADDING = 0; S.toast('✕'); refresh(); });
  }

  /* ---------- AI ---------- */
  /* 25 Nov 2026 (Emmanuel: "wouldn't it make sense to have the default just be the AI learning from the inspo ... inspo as default
     knowledge and the playlist as selective ones"): with no playlist picked, the AI learns from the account's Inspo */
  function inspoIds() { var l = W.StudioAcc && StudioAcc.items ? StudioAcc.items(S.sw() || []) : []; return l.map(function (x) { return x.id; }); }
  /* 9 Dec 2026 (Emmanuel: "The default is the playlist text tweeters ... a text on the screen, they're not really talking"): with nothing
     picked, it learns from your own Inspo plus the Swipe file's text-on-screen videos: the playlist named after text tweets / text on
     screen when there is one, else every Swipe video that has text on screen. Before, the default was the account's Inspo alone (for a
     new person: nothing, so only the style was used). */
  function autoList() { var pls = S.lists ? S.lists() : []; return pls.filter(function (q) { return /text.?tweet|tweet|text.?on.?screen|on.?screen|text im bild|texto en pantalla/i.test(String(q && q.name || '')); })[0] || null; }
  function autoIds() { var ids = {}, q = autoList(); inspoIds().forEach(function (i) { ids[i] = 1; });
    if (q) (q.items || []).forEach(function (i) { ids[i] = 1; }); else (S.sw() || []).forEach(function (x) { if (x && String(x.onscreen || '').trim()) ids[x.id] = 1; });
    return ids; }
  /* the source's videos the AI can learn from (2 Dec 2026: up to 120, so the examples can take turns; pickEx sends 20 at a time) */
  function examples() {
    var ids = {};
    if (!st.pl) ids = autoIds();   /* 9 Dec 2026: the default is the text-on-screen strategy, see autoIds */
    else if (st.pl === '*') (S.sw() || []).forEach(function (x) { ids[x.id] = 1; });   /* 10 Dec 2026: "Learn from all of the swipe files, all of them" */
    else { var q = S.lists ? S.lists().filter(function (z) { return z.id === st.pl; })[0] : null; if (!q) return []; (q.items || []).forEach(function (i) { ids[i] = 1; }); }
    /* 25 Nov 2026 (Emmanuel: "how does it learn from the viral text in the playlists ... I don't want this to become a guessing game"):
       each playlist video gives the AI its text on screen first (for B-roll posts that IS the viral text), then its hook and what is
       said. Before, the text on screen was not sent at all. */
    /* 1 Dec 2026: through the shared text brain (accounts.js): your own viral videos, then the playlist by views, each as its pattern
       (text on screen, hook, structure + why it worked) instead of a raw transcript */
    var src = (S.sw() || []).filter(function (x) { return ids[x.id]; });
    if (W.StudioAcc && StudioAcc.examplesOf) return StudioAcc.examplesOf(null, src, 120, 500, 260);
    return src.filter(function (x) { return x.onscreen || x.hook || x.transcript; }).slice(0, 120).map(function (x) {
      return {screen: String(x.onscreen || '').slice(0, 500), hook: x.hook || '', text: (x.transcript || (x.strategy || []).join(' ') || '').slice(0, 260), views: x.views || 0}; });
  }
  /* what the AI is told about you for one batch: one pocket (picked or in turn), your style, and the texts you saved before */
  function brief() { return W.StudioAcc && StudioAcc.brief ? StudioAcc.brief() : styleText(); }
  /* 2 Dec 2026 (Eman: "Everything you do on Spoken, I want that also on B-roll ... put the transparent thingy in there and the mechanism.
     Cuz I feel like the B-roll section repeats itself also too often"). Before: the same 20 examples every tap, only the texts you saved
     went to the AI (as taste), and nothing checked what came back, so old texts came back. Now, one path for ✨ New texts, ↻ on a part,
     New text in For You and ✨ in the editor (the same as Spoken's New texts, 2 Dec 2026):
     - Everything you already have is known: every part's text on every B-roll, the videos you saved (✓ Used), every text a new one
       replaced (a.vmSeen, the last 400), your liked texts and your saved ones. Every answer is checked: the same text, or nearly the same,
       is thrown out, also two alike in one batch. Short hooks ("POV: …", under 8 words) need far more in common before they count as
       the same, so a shared pattern alone is not a repeat.
     - The AI gets up to 3 extra texts (same length as a part being written) to stand in for thrown-out ones, and one more try for the
       parts still empty. A part with no new text keeps its text and a note says so; nothing old is put back. Unticked parts keep theirs.
     - The texts most likely to come back (the ones being replaced, then the last replaced) ride along as "never repeat" when the brief
       has room (the texts you saved are already in it).
     - The examples take turns when the source has more than the AI reads at once (20), your own viral videos always first.
     - GEN / a.vmLast: what was really sent, shown live under the buttons while writing and afterwards under "Built from" (Spoken's panel). */
  var GEN = null, SRCO = false;
  function acc() { return W.StudioAcc && StudioAcc.cur ? StudioAcc.cur() : null; }
  function accSave() { try { if (W.StudioAcc && StudioAcc.save) StudioAcc.save(); } catch (e) { } }
  function nk(s) { return String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim(); }
  function nkW(k) { var o = {}; k.split(' ').forEach(function (w) { if (w) o[w] = 1; }); return o; }
  function nkG(k) { var o = {}, c = k.replace(/ /g, ''); for (var i = 0; i < c.length - 2; i++) o[c.substr(i, 3)] = 1; return o; }
  function sim(a, b) { var n = 0, x = 0, k; for (k in a) { x++; if (b[k]) n++; } for (k in b) if (!a[k]) x++; return x ? n / x : 0; }
  function mkK(s) { var k = nk(s); return {k: k, w: nkW(k), g: nkG(k), n: k ? k.split(' ').length : 0}; }
  /* the same, or nearly: one inside the other, most of the words, or most of the letters in the same order; short hooks need much more */
  function same(p, q) { if (!p.k || !q.k) return false; if (p.k === q.k) return true;
    var sh = p.k.length < q.k.length ? p.k : q.k, lo = sh === p.k ? q.k : p.k; if (sh.split(' ').length >= 4 && lo.indexOf(sh) >= 0) return true;
    if (Math.min(p.n, q.n) < 8) return sim(p.w, q.w) >= 0.8 || sim(p.g, q.g) >= 0.85;
    return sim(p.w, q.w) >= 0.6 || sim(p.g, q.g) >= 0.7; }
  function seen(s) { var a = acc(), k = String(s || '').trim().slice(0, 300); if (!a || !k) return; a.vmSeen = (a.vmSeen || []).filter(function (x) { return x !== k; }); a.vmSeen.unshift(k); a.vmSeen = a.vmSeen.slice(0, 400); }
  /* what you already have: liked and saved, the parts of every B-roll, the saved videos, the replaced ones */
  function known() { var out = [], by = {}, a = acc(), add = function (s) { s = String(s || '').trim(); var k = nk(s); if (!k || by[k]) return; by[k] = 1; out.push(s); };
    if (a) { (a.liked || []).forEach(function (x) { add(x && x.t); }); (a.wins || []).forEach(function (x) { add(x && x.t); }); }
    if (st.sess) st.sess.clips.forEach(function (c) { add(c.text); }); Object.keys(st.cuts || {}).forEach(function (id) { (st.cuts[id] || []).forEach(function (c) { add(c && c.text); }); });
    st.used.forEach(function (u) { add(u && u.c && u.c.text); }); if (a) (a.vmSeen || []).forEach(add); return out; }
  function ownN() { var a = acc(); return Math.min(10, ((a && a.myViral) || []).slice(-10).filter(function (x) { return x && (x.onscreen || x.hook || x.transcript || (Array.isArray(x.strategy) && x.strategy.length)); }).length); }
  function pickEx(pool) { if (pool.length <= 20) return pool; var a = acc() || {};
    var own = Math.min(ownN(), 10), rest = pool.slice(own), m = 20 - own, r = (a.vmRot || 0) % rest.length;
    a.vmRot = r + m; return pool.slice(0, own).concat(rest.slice(r).concat(rest.slice(0, r)).slice(0, m)); }
  function srcName() { if (st.pl === '*') return {name: t('swAll'), n: (S.sw() || []).length}; var q = st.pl && S.lists ? S.lists().filter(function (z) { return z.id === st.pl; })[0] : null; if (q) return {name: q.name, n: (q.items || []).length}; var aq = autoList(); return {name: aq ? aq.name : t('autoSrc'), n: Object.keys(autoIds()).length}; }
  /* new texts for these parts, in their order ('' = keeps its text) */
  function fresh(clips, pk0) {
    var pool0 = examples(), ex = pickEx(pool0), bio = W.StudioAcc && StudioAcc.brief ? StudioAcc.brief(pk0) : '', pk = W.StudioAcc && StudioAcc.lastPk ? StudioAcc.lastPk() : '';
    /* 10 Dec 2026: asked for in the chat, today's request (or the text to remix) leads the brief; a remix is written in the language of
       the pasted text and sized like it; a long part (a whole B-roll) still gets a short text, not a page */
    var wish = WISH, lang = (wish && wish.lang) || st.lang, rmx = !!(wish && wish.mode === 'remix' && wish.paste);
    if (wish && W.StudioChat) bio = StudioChat.core.brief(bio, wish);
    var secOf = function (c) { return wish && wish.sec ? wish.sec : c.sec > 21 ? 13 : c.sec; };
    /* one example per text, the next ones on every tap (a.vmTpl goes round the whole source) */
    /* 9 Dec 2026 (Emmanuel: "the text that it generates is nonsensical ... reimagine the whole thing"): no more "text N is a remix of
       example N" (it forced the subject into an unrelated text's exact lines); the examples are examples, the server writes one clear
       prompt from the parts (studio-ai/write.ts) and cleans and checks every text */
    var tpl = [], remix = false, a0 = acc() || {}, r0 = 0, P = W.StudioAcc && StudioAcc.parts ? StudioAcc.parts(pk) : {brief: bio, pocket: '', onePov: false, taste: []};
    var tOf = function (k, turn) { return tpl[(r0 + k + turn * (clips.length + 3)) % tpl.length]; };
    var have = known(); if (rmx) have.unshift(String(wish.paste));
    var hk = have.map(mkK), gk = [], back = [], out = clips.map(function () { return ''; }), need = clips.map(function (_c, i) { return i; }), calls = 0, a = acc();
    var one = !mixOn();   /* Point of view: Same for all (StudioAcc.povRow) */
    if (rmx) one = true;   /* versions of one text keep its point of view */
    var Y = W.StudioAcc && StudioAcc.styles ? StudioAcc.styles() : {list: [], sel: ''}, sy = Y.list.filter(function (x) { return x.id === Y.sel; })[0], src = srcName(), ti = bio.indexOf('my taste');
    GEN = {live: true, at: Date.now(), src: src.name, srcN: src.n, ex: ex.filter(function (e) { return String(e.screen || '').trim() || String(e.hook || '').trim() || String(e.text || '').trim(); }).length,
      own: Math.min(ex.length, ownN()), style: sy ? sy.name : '', pk: pk, pkAll: !pk && (sy && (sy.pockets || []).length) ? 1 : 0,
      taste: ti < 0 ? 0 : bio.slice(ti).split('\n- ').length - 1, have: have.length, want: clips.length, made: 0, drop: 0, lang: lang, one: one ? 1 : 0, remix: remix ? 1 : 0};
    if (remix) { GEN.ex = tpl.length; GEN.own = 0; }
    refresh();
    /* versions of one remixed text may be close to each other: they are remembered by their exact words only (rmx), so only the very
       same one twice, or one inside the other, is thrown out */
    var ok = function (s) { var q = mkK(s); if (!q.k) return null; if (hk.some(function (h) { return same(q, h); }) || gk.some(function (h) { return same(q, h); })) { GEN.drop++; back.unshift(s); return null; } gk.push(rmx ? {k: q.k, w: {}, g: {}, n: q.n} : q); return s; };
    var round = function () { calls++;
      /* the ones most likely to come back, when the brief has room (saved and liked texts are already in it as taste) */
      var room = 3000 - bio.length - 80, av = '', wl = {}; ((a && a.wins) || []).forEach(function (w) { wl[nk(w && w.t)] = 1; });
      back.concat(clips.map(function (c) { return c.text; }), (a && a.vmSeen) || []).some(function (s) { s = String(s || '').trim(); if (!s || wl[nk(s)]) return false; var l = '\n- ' + s.replace(/\s*\n+\s*/g, ' ').slice(0, 90); if (av.length + l.length > room) return true; av += l; return false; });
      var b2 = av ? bio + '\n\nTexts I already have (never repeat or reword them):' + av : bio, avoid = [];
      back.concat(clips.map(function (c) { return c.text; }), (a && a.vmSeen) || []).forEach(function (s) { s = String(s || '').replace(/\s+/g, ' ').trim(); if (s && avoid.length < 40 && avoid.indexOf(s) < 0) avoid.push(s.slice(0, 200)); });
      var now = need.slice(0, 12), later = need.slice(12), req = now.map(function (i) { return clips[i]; }), xn = Math.max(0, Math.min(3, 12 - req.length)), xs = [];
      for (var x = 0; x < xn; x++) xs.push(req[x % req.length]);
      /* remix: example k belongs to text k (the same order), only its text on screen is sent, and the seconds asked for are the ones
         that give a text as long as that example */
      var tps = remix ? now.map(function (i) { return tOf(i, calls - 1); }).concat(xs.map(function (_c, x) { return tOf(clips.length + x, calls - 1); })) : null;
      var pay = remix ? {action: 'captions', mode: 'remix', bio: b2, examples: tps.map(function (e) { return {screen: String(e.screen || e.hook || '').slice(0, 500), hook: '', text: '', views: e.views || 0}; }),
          clips: tps.map(function (e, k) { return {sec: secForWords(wordsN(e.screen || e.hook)), style: 'remix of example ' + (k + 1), like: k + 1}; }), lang: lang}
        : {action: 'captions', mode: 'write', brief: P.brief, pocket: P.pocket, onePov: one, taste: P.taste, avoid: avoid, say: (wish && wish.say) || '', paste: rmx ? String(wish.paste).slice(0, 1200) : '',
          bio: b2, examples: ex, clips: req.concat(xs).map(function (c) { return {sec: secOf(c), style: one ? 'same as every other text' : c.style}; }), lang: lang};
      return S.ai(pay).then(function (j) {
        var tx = (j.texts || []).map(function (s) { return String(s || '').trim(); }), left = [], spare = [];
        now.forEach(function (i, k) { var s = tx[k] && ok(tx[k]); if (s) out[i] = s; else left.push(i); });
        xs.forEach(function (c, k) { var s = tx[req.length + k] && ok(tx[req.length + k]); if (s) spare.push({sec: c.sec, s: s}); });
        /* a stand-in only for a part of about the same length (it must stay readable in the part's seconds) */
        need = left.filter(function (i) { var c = clips[i], m = -1; spare.forEach(function (p, k) { if (m < 0 && (remix || Math.abs(p.sec - c.sec) <= Math.max(2, c.sec * 0.3))) m = k; }); if (m < 0) return true; out[i] = spare.splice(m, 1)[0].s; return false; }).concat(later);
        if (need.length && calls < Math.ceil(clips.length / 12) + 1) { refresh(); return round(); }
      }); };
    return round().then(function () { GEN.made = out.filter(Boolean).length; GEN.calls = calls; GEN.live = false; if (a) { a.vmLast = Object.assign({}, GEN); delete a.vmLast.live; } accSave(); return {texts: out, pk: pk}; },
      function (e) { GEN.live = false; GEN.fail = 1; throw e; });
  }
  var WISH = null, WROTE = null, MEMB = false;
  function write(clips, pk0) {
    busy = true; WROTE = {made: 0, want: clips.length, err: ''}; var quiet = !!WISH; refresh();
    return fresh(clips, pk0).then(function (r) { st.aiNote = ''; MEMB = false; var made0 = 0;
      r.texts.forEach(function (x, i) { var c = clips[i]; if (!c || !x) return; made0++; if (c.text) seen(c.text); c.text = x; c.pk = r.pk; delete c.orig; clampClip(c); delete made[st.sess.clips.indexOf(c)]; });
      PICB = null;
      WROTE.made = made0; accSave(); if (made0 < clips.length && !quiet) S.toast(made0 ? tv('fewNew', {n: made0, m: clips.length - made0}) : t('noNew')); }, function (e) { WROTE.err = String(e && e.message || 'x'); MEMB = false; var wy = whyOf(e); st.aiNote = MEMB ? t('aiMember') : t('aiWhy', wy); if (!quiet && !MEMB) S.toast(st.aiNote); })
      .then(function () { busy = false; keep(); refresh(); return WROTE; });
  }
  /* under the buttons: while writing, the steps really taken; afterwards "Built from", closed (Spoken's panel and look, .sp-src) */
  function srcHTML() {
    var a = acc(), g = GEN && GEN.live ? GEN : (GEN && !GEN.fail ? GEN : a && a.vmLast); if (!g) return '';
    var stL = g.style ? tv('srcStyle', {s: g.style}) + (g.pk ? ' · ' + g.pk : g.pkAll ? ' · ' + t('allTp') : '') : t('srcNoStyle'); if (g.one) stL += ' · ' + t('povOne');
    if (g.live) {
      var r = function (ok, s) { return '<li class="' + (ok ? 'ok' : 'go') + '"><i>' + (ok ? '✓' : '') + '</i>' + esc(s) + '</li>'; };
      return '<div class="sp-src sp-live vm-src" role="status" aria-live="polite"><ul>' + r(1, tv('stRead', {s: g.src, n: g.ex})) + r(1, stL) + (g.taste ? r(1, tv('stTaste', {n: g.taste})) : '') +
        r(1, tv('stSkip', {n: g.have})) + r(0, g.drop ? tv('stAgain', {n: g.drop}) : tv('stWrite', {n: g.want})) + '</ul></div>';
    }
    var row = function (k, v) { return '<li><b>' + esc(k) + '</b><span>' + esc(v) + '</span></li>'; };
    return '<details class="sp-src vm-src"' + (SRCO ? ' open' : '') + '><summary><span>' + esc(t('built')) + '</span><em>' + esc(g.src + ' · ' + t('plN', g.ex) + ' · ' + String(g.lang || '').toUpperCase()) + '</em></summary><ul>' +
      row(t('kSrc'), tv('srcEx', {s: g.src, n: g.ex}) + (g.srcN > g.ex ? ' ' + tv('srcOf', {n: g.srcN}) : '') + (g.own ? ' · ' + tv('srcOwn', {n: g.own}) : '') + (g.ex ? '' : ' · ' + t('srcNone'))) +
      row(t('kStyle'), stL) +
      row(t('kTaste'), g.taste ? tv('srcTaste', {n: g.taste}) : '—') +
      row(t('kNew'), tv('srcMade', {n: g.made, h: g.have}) + (g.drop ? ' · ' + tv('srcDrop', {n: g.drop}) : '')) +
      row(t('kLang'), String(g.lang || '').toUpperCase()) +
      row(t('kNot'), t('srcNot')) + '</ul></details>';
  }
  function whyOf(e) { var m = String(e && e.message || ''); if (m === 'members_only' || m === 'sign_in') { MEMB = true; if (window.StudioMember) { StudioMember.sheet('ai'); return ''; } }
    if (m === 'ai' || m === 'ai_failed' || /^Unexpected|JSON|is not valid/i.test(m)) return t('aiDown');   /* 3 Dec 2026 */ return m === 'busy' ? t('busy') : m === 'limit' ? t('limit') : (m === 'owner_only' || m === 'sign_in') ? t('owner') : /fetch|network|load/i.test(m) ? t('net') : (e && e.detail ? String(e.detail).slice(0, 120) : m || 'error'); }
  function go() {
    if (!useRoll(st.sel)) return S.toast(t('pick'));
    write(st.sess.clips).then(function () { view = 'clips'; paint(); });
  }

  /* ---------- grid frames ---------- */
  function frames(inHost) {
    var r = roll(st.sess.id); if (!r) return;
    if (FR.id === st.sess.id + ':' + st.sess.clips.length && st.sess.clips.every(function (_c, k) { return FR[k]; })) return;
    var v = D.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = url(r);
    var cs = st.sess.clips, i = 0;
    if (FR.id !== st.sess.id + ':' + cs.length) { FR = []; FR.id = st.sess.id + ':' + cs.length; }
    /* 10 Dec 2026 (bug): two B-rolls added one after the other, or a quick switch, and the first part showed the other B-roll's picture:
       the reader of the B-roll before was still running and wrote into the new list. It now stops as soon as the list is not its own. */
    var mine = FR;
    var where = function () { return inHost ? HOST : el; };
    var next = function () { while (i < cs.length && FR[i]) i++; if (i >= cs.length || (!inHost && view !== 'clips')) return; v.currentTime = Math.min(cs[i].start + 0.2, (r.dur || 1) - 0.05); };
    v.onseeked = function () { if (FR !== mine || !cs[i]) return; var w0 = where(), box = w0 && w0.querySelector('[data-fr="' + i + '"]'); try { var c = D.createElement('canvas'); c.width = 270; c.height = 480; cover(c.getContext('2d'), v, 270, 480); FR[i] = c.toDataURL('image/jpeg', 0.75); FRK[r.id + ':' + cs[i].start] = FR[i];
        /* the cover taken right after the upload is often black on iPhones (a frame read before the phone has drawn it); the first
           part's picture replaces it once */
        if (inHost) drawTiles();
        if (i === 0 && !r.tf) { r.thumb = FR[0]; r.tf = 1; bPut(r).catch(function () { }); var cd = HOST && HOST.querySelector('.vm-cd[data-id="' + r.id + '"] img'); if (cd) cd.src = FR[0]; } if (box) box.innerHTML = '<img alt="" src="' + FR[i] + '">'; } catch (e) { } i++; next(); };
    v.onloadedmetadata = next;
  }
  function cover(ctx, v, w, h) { var vw = v.videoWidth || w, vh = v.videoHeight || h, k = Math.max(w / vw, h / vh), dw = vw * k, dh = vh * k; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h); ctx.drawImage(v, (w - dw) / 2, (h - dh) / 2, dw, dh); }

  /* ---------- editor: loop, drag with magnets, safe zone ---------- */
  function wireEditor() {
    var c = st.sess.clips[cur], v = D.getElementById('vmV'), tEl = D.getElementById('vmT'), stage = D.getElementById('vmStage'), cvp = D.getElementById('vmC');
    /* 24 Nov 2026, night (Emmanuel: "I changed the text size, and the one that it saved ... is not the one that I chose"): the text in
       the editor is drawn by the same drawText() that makes the video, on a canvas over the B-roll, so font, size and line breaks are
       exactly what gets saved. The element on top only catches the finger (same lines, invisible). */
    function pv() {
      var r = stage.getBoundingClientRect(); if (!r.width) return; var dpr = Math.min(3, W.devicePixelRatio || 1), cw = Math.round(r.width * dpr), ch = Math.round(r.height * dpr);
      if (cvp.width !== cw || cvp.height !== ch) { cvp.width = cw; cvp.height = ch; }
      var x = cvp.getContext('2d'); x.clearRect(0, 0, cw, ch); drawText(x, c, cw, ch);
      x.font = fontOf(c, c.size * cw / 390); tEl.innerHTML = wrap(x, c.text, cw * MAXW).map(esc).join('<br>') || esc(t('addText')); tEl.classList.toggle('empty', !String(c.text || '').trim());
    }
    v.addEventListener('loadedmetadata', function () { v.currentTime = c.start; v.play().catch(function () { }); });
    v.addEventListener('timeupdate', function () { if (v.currentTime >= c.end || v.currentTime < c.start - 0.3) v.currentTime = c.start; });
    /* 25 Nov 2026 (Emmanuel: "you made an extra box for it ... on Instagram or on TikTok, I can edit the text on the B-roll ... you know
       how that Instagram, when you're about to post a story, works"): tap the text on the video and type right there, in its own place,
       size and look (the video dims a little and shrinks to stay above the keyboard); Done or a tap outside ends it. Dragging still moves it. */
    var ta = D.getElementById('vmIn'), done = D.getElementById('vmDone'), vv = W.visualViewport, inl = false;
    var fit = function () { if (!el) return; el.style.setProperty('--vvh', Math.round(vv ? vv.height : W.innerHeight) + 'px'); el.style.setProperty('--kbtop', Math.round(vv ? vv.offsetTop + vv.height : W.innerHeight) + 'px'); };
    if (vv && !el.__vv) { el.__vv = 1; vv.addEventListener('resize', fit); }
    var grow = function () { ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 'px'; };
    /* 25 Nov 2026 (Emmanuel: "this still feels wonky and wiggly ... when I open it, the whole thing just disappears. With Instagram, we
       get a full screen ... it's fixed"): typing opens a full-screen layer, fixed to what you see: the video's picture fills the width
       behind it (dimmed) and never moves; the iPhone's own scrolling is cancelled (the layer follows the visible area), nothing shrinks
       or zooms. While you type, the text sits in the middle of the space above the keyboard; Done puts it back in its place. */
    var fs = null, fbg = null, ftx = null, ffr = null;
    function fsBuild() {
      D.querySelectorAll('.vm-fs').forEach(function (o) { o.remove(); });   /* a layer from the part opened before */
      fs = D.createElement('div'); fs.className = 'vm-fs'; fs.innerHTML = '<div class="fs-frame"><canvas class="fs-bg"></canvas><canvas class="fs-tx"></canvas></div>';
      D.body.appendChild(fs); ffr = fs.firstChild; fbg = ffr.children[0]; ftx = ffr.children[1];
      ffr.appendChild(ta); fs.appendChild(done); fs.appendChild(vsz); fs.appendChild(tb);
      fs.addEventListener('pointerdown', function (e) { if (e.target === fs || e.target === ffr || e.target === ftx || e.target === fbg) { e.preventDefault(); ta.blur(); } });
    }
    function fsTyY() { var fh = ffr.clientHeight || 1, room = (vv ? vv.height : W.innerHeight) - 72; return Math.max(0.12, Math.min(c.y, room / 2 / fh)); }
    function fsDraw() {
      if (!fs) return; var w = ffr.clientWidth, h = ffr.clientHeight, dpr = Math.min(3, W.devicePixelRatio || 1), cw = Math.round(w * dpr), ch = Math.round(h * dpr);
      if (ftx.width !== cw || ftx.height !== ch) { ftx.width = cw; ftx.height = ch; }
      /* 29 Nov 2026 (Emmanuel: "manually writing in there is still difficult ... the text isn't lining up ... trying to change a word,
         deleting, rewriting"): while you type, the words you see ARE the text box (real letters, real cursor, tap any word to put the
         cursor there, select, delete), no longer a drawing behind an invisible box whose line breaks never quite matched. Only the
         title on screen is drawn behind it. Done draws the video's own text again. */
      var x = ftx.getContext('2d'); x.clearRect(0, 0, cw, ch); drawTitle(x, cw, ch);
      ta.style.left = (c.x * 100) + '%'; ta.style.top = (fsTyY() * 100) + '%';
    }
    function fsPin() { if (!fs) return; var off = vv ? vv.offsetTop : 0, hh = vv ? vv.height : W.innerHeight; fs.style.transform = 'translateY(' + off + 'px)'; fs.style.setProperty('--fsh', hh + 'px'); fsDraw(); }
    function startInline() {
      if (inl) return; inl = true; if (!fs) fsBuild();
      var w = W.innerWidth, h = Math.round(w * 16 / 9); fbg.width = Math.round(w * Math.min(2, W.devicePixelRatio || 1)); fbg.height = Math.round(h * Math.min(2, W.devicePixelRatio || 1));
      try { cover(fbg.getContext('2d'), v, fbg.width, fbg.height); } catch (e) { }
      D.documentElement.classList.add('vm-fs-on'); fs.classList.add('on', 'typing');
      ta.style.setProperty('--fs', c.size); ta.value = c.text || ''; ta.hidden = false; done.hidden = false; tb.hidden = false; vsz.hidden = false; syncTa(); grow(); fsPin();
      ta.focus({preventScroll: true}); try { ta.setSelectionRange(ta.value.length, ta.value.length); } catch (e) { }
      [60, 250, 500, 800].forEach(function (ms) { setTimeout(function () { if (!inl) return; try { W.scrollTo(0, 0); } catch (e) { } fsPin(); }, ms); });
    }
    function endInline() {
      if (!inl) return; inl = false; c.text = ta.value.replace(/\s+$/, ''); delete c.orig;
      ta.hidden = true; done.hidden = true; tb.hidden = true; vsz.hidden = true; fs.classList.remove('on', 'typing'); D.documentElement.classList.remove('vm-fs-on');
      pv(); clampText(); keep(); mkSync();
    }
    PIN = fsPin; if (vv && !el.__vvs) { el.__vvs = 1; vv.addEventListener('scroll', function () { PIN && PIN(); }); vv.addEventListener('resize', function () { PIN && PIN(); }); }
    ta.addEventListener('input', function () { c.text = ta.value; grow(); pv(); fsDraw(); keep(); mkSync(); });
    var tb = D.getElementById('vmTbar'), vsz = D.getElementById('vmVsz');
    /* the see-through text box takes the part's font, size and alignment, so the cursor sits on the drawn words */
    function syncTa() { ta.style.setProperty('--fs', c.size); ta.style.fontFamily = fontFam(c); ta.style.fontWeight = (FONTS[c.font] || FONTS.sf)[0]; ta.style.textAlign = c.align || 'center';
      ta.style.caretColor = c.look === 'box' ? (isLight(c.color || '#ffffff') ? '#000' : '#fff') : (c.color || '#fff');
      ta.classList.toggle('box', c.look === 'box'); ta.style.setProperty('--tc', c.look === 'box' ? (isLight(c.color || '#ffffff') ? '#000' : '#fff') : (c.color || '#fff')); ta.style.setProperty('--tbg', c.color || '#ffffff');
      ta.style.setProperty('--tsh', c.look === 'box' ? 'none' : isLight(c.color || '#ffffff') ? '0 0 .3em rgba(0,0,0,.75), 0 1px 2px rgba(0,0,0,.8)' : '0 0 .3em rgba(255,255,255,.5)');
      var dot = tb.querySelector('.vm-dot'); if (dot) dot.style.background = c.color || '#ffffff'; var bi = tb.querySelector('.vm-boxi'); if (bi) bi.classList.toggle('on', c.look === 'box');
      var al = tb.querySelector('.al'); if (al) al.setAttribute('d', c.align === 'left' ? 'M4 6h16M4 12h10M4 18h14' : c.align === 'right' ? 'M4 6h16M10 12h10M6 18h14' : 'M4 6h16M7 12h10M5 18h14');
      tb.querySelector('[data-tb=font]').style.fontFamily = fontFam(c);
      var k = (c.size - 14) / 34; vsz.style.setProperty('--k', Math.max(0, Math.min(1, k))); vsz.setAttribute('aria-valuenow', c.size); }
    function styled() { st.pref.font = c.font || ''; st.pref.color = c.color || ''; st.pref.align = c.align || ''; st.pref.look = c.look; st.pref.size = c.size; syncTa(); grow(); pv(); fsDraw(); keep(); mkSync(); }
    tb.addEventListener('pointerdown', function (e) { e.preventDefault(); });   /* the keyboard stays open */
    tb.addEventListener('click', function (e) { var b = e.target.closest('[data-tb]'); if (!b) return; var k = b.dataset.tb;
      if (k === 'font') c.font = FORDER[(FORDER.indexOf(c.font || 'sf') + 1) % FORDER.length];
      if (k === 'color') c.color = COLORS[(COLORS.indexOf(c.color || '#ffffff') + 1) % COLORS.length];
      if (k === 'align') c.align = ALIGNS[(ALIGNS.indexOf(c.align || 'center') + 1) % ALIGNS.length];
      if (k === 'box') c.look = c.look === 'box' ? 'plain' : 'box';
      if (c.font === 'sf') delete c.font; if (c.color === '#ffffff') delete c.color; if (c.align === 'center') delete c.align;
      styled(); ta.focus(); });
    /* size: slide up or down along the left edge (bigger at the top), like Instagram */
    var vs = null;
    vsz.addEventListener('pointerdown', function (e) { e.preventDefault(); vsz.setPointerCapture(e.pointerId); vs = 1; size(e); });
    vsz.addEventListener('pointermove', function (e) { if (vs) size(e); });
    vsz.addEventListener('pointerup', function () { vs = null; styled(); ta.focus(); }); vsz.addEventListener('pointercancel', function () { vs = null; });
    function size(e) { var r = vsz.getBoundingClientRect(), k = 1 - Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)); c.size = Math.round(14 + k * 34); syncTa(); grow(); pv(); fsDraw(); }
    ta.addEventListener('blur', function () { setTimeout(endInline, 0); });
    done.addEventListener('pointerdown', function (e) { e.preventDefault(); }); done.addEventListener('click', function () { ta.blur(); endInline(); });
    D.getElementById('vmSz').addEventListener('input', function (e) { c.size = +e.target.value; tEl.style.setProperty('--fs', c.size); pv(); clampText(); keep(); mkSync(); });
    var drag = null;
    tEl.addEventListener('pointerdown', function (e) { e.preventDefault(); tEl.setPointerCapture(e.pointerId); var r = stage.getBoundingClientRect(); drag = {ox: e.clientX - c.x * r.width, oy: e.clientY - c.y * r.height, sx: e.clientX, sy: e.clientY, moved: false}; });
    tEl.addEventListener('pointermove', function (e) {
      if (!drag) return; if (!drag.moved) { if (Math.abs(e.clientX - drag.sx) < 6 && Math.abs(e.clientY - drag.sy) < 6) return; drag.moved = true; stage.classList.add('drag'); }
      var r = stage.getBoundingClientRect(), x = (e.clientX - drag.ox) / r.width, y = (e.clientY - drag.oy) / r.height;
      var sx = snap(x, 0.5, 0.035), sy = snap(y, 0.5, 0.03); stage.classList.toggle('gx', sx === 0.5); stage.classList.toggle('gy', sy === 0.5);
      if ((sx === 0.5 && x !== c.x && c.x !== 0.5) || (sy === 0.5 && y !== c.y && c.y !== 0.5)) { try { if (navigator.vibrate) navigator.vibrate(6); } catch (x2) { } }
      c.x = sx; c.y = sy; place(); clampText();
    });
    var end = function (e) { if (!drag) return; var tap = !drag.moved && e && e.type === 'pointerup'; drag = null; stage.classList.remove('drag', 'gx', 'gy'); keep(); mkSync(); if (tap) startInline(); };   /* a tap (no move) types, a move drags */
    tEl.addEventListener('pointerup', end); tEl.addEventListener('pointercancel', end);
    function place() { tEl.style.left = (c.x * 100) + '%'; tEl.style.top = (c.y * 100) + '%'; pv(); }
    function clampText() {
      var r = stage.getBoundingClientRect(), b = tEl.getBoundingClientRect(), hw = b.width / 2 / r.width, hh = b.height / 2 / r.height;
      var x = Math.min(SAFE.r - hw, Math.max(SAFE.l + hw, c.x)), y = Math.min(SAFE.b - hh, Math.max(SAFE.t + hh, c.y));
      if (hw * 2 > SAFE.r - SAFE.l) x = (SAFE.l + SAFE.r) / 2; x = Math.round(x * 1000) / 1000; y = Math.round(y * 1000) / 1000; if (Math.abs(x - c.x) > 0.002) c.x = x; if (Math.abs(y - c.y) > 0.002) c.y = y; place();
    }
    pv(); setTimeout(clampText, 50); try { if (D.fonts && D.fonts.ready) D.fonts.ready.then(pv); } catch (e) { }
  }

  /* ---------- making the video on the phone ---------- */
  function wrap(ctx, text, max) {
    var out = []; String(text || '').split('\n').forEach(function (para) {
      var words = para.split(/\s+/).filter(Boolean), line = ''; if (!words.length) { out.push(''); return; }
      words.forEach(function (w) { var test = line ? line + ' ' + w : w; if (ctx.measureText(test).width > max && line) { out.push(line); line = w; } else line = test; }); out.push(line);
    }); return out;
  }
  /* the same font for the editor and the saved video (iPhone canvases know system-ui; -apple-system alone could fall back to another font) */
  /* lines are at most this wide, so a centred text already sits inside the safe zone (8% left, 16% right) and opening a finished
     part never nudges it (a nudge counted as an edit and made the video again) */
  var MAXW = 2 * Math.min(0.5 - SAFE.l, SAFE.r - 0.5) * 0.97;
  var FONT = 'system-ui, -apple-system, "SF Pro Display", "Helvetica Neue", sans-serif';
  /* 25 Nov 2026 (Emmanuel, showing Instagram's story text editor: "This is exactly how it should feel"): fonts, colours, alignment and a
     box per paragraph, chosen in the toolbar above the keyboard; the video draws exactly this */
  var FONTS = {sf: ['700', null], serif: ['500', 'ui-serif, "New York", Georgia, "Times New Roman", serif'], round: ['800', 'ui-rounded, "SF Pro Rounded", system-ui, sans-serif'],
    mono: ['600', 'ui-monospace, "SF Mono", Menlo, "Courier New", monospace'], cond: ['800', '"Avenir Next Condensed", "Arial Narrow", system-ui, sans-serif']};
  var FORDER = ['sf', 'serif', 'round', 'mono', 'cond'], COLORS = ['#ffffff', '#000000', '#ffd84a', '#ff5fa2', '#5ac8fa', '#3dffa0', '#ff453a'], ALIGNS = ['center', 'left', 'right'];
  function fontFam(c) { var f = FONTS[c.font] || FONTS.sf; return f[1] || FONT; }
  function fontOf(c, fs) { var f = FONTS[c.font] || FONTS.sf; return f[0] + ' ' + fs + 'px ' + (f[1] || FONT); }
  function isLight(hex) { var m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return true; var n = parseInt(m[1], 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; return 0.299 * r + 0.587 * g + 0.114 * b > 150; }
  function drawText(ctx, c, w, h) {
    var fs = c.size * w / 390, lh = fs * 1.25, col = c.color || '#ffffff', al = c.align || 'center', bw = w * MAXW;
    ctx.font = fontOf(c, fs); ctx.textBaseline = 'middle';
    var ls = []; String(c.text || '').split('\n').forEach(function (para, pi) { wrap(ctx, para, bw).forEach(function (l) { ls.push({l: l, p: pi, w: ctx.measureText(l).width}); }); });
    var cx = c.x * w, left = cx - bw / 2, y0 = c.y * h - (ls.length - 1) * lh / 2, ax = al === 'left' ? left : al === 'right' ? left + bw : cx;
    ctx.textAlign = al;
    if (c.look === 'box') {
      var px = fs * 0.35, fg = isLight(col) ? '#000' : '#fff', i = 0;
      while (i < ls.length) {
        var j = i, pw = 0; while (j < ls.length && ls[j].p === ls[i].p) { pw = Math.max(pw, ls[j].w); j++; }
        if (pw > 0) { var bx = al === 'left' ? left - px : al === 'right' ? left + bw - pw - px : cx - pw / 2 - px; ctx.fillStyle = col; round(ctx, bx, y0 + i * lh - lh / 2 - fs * 0.08, pw + px * 2, (j - i) * lh + fs * 0.16, fs * 0.18); ctx.fill(); }
        i = j;
      }
      ctx.fillStyle = fg; ls.forEach(function (o, k) { if (o.l) ctx.fillText(o.l, ax, y0 + k * lh); });
    } else {
      var light = isLight(col);
      ls.forEach(function (o, k) { if (!o.l) return; var y = y0 + k * lh;
        if (light) { ctx.lineJoin = 'round'; ctx.lineWidth = fs * 0.12; ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = fs * 0.3; ctx.strokeText(o.l, ax, y); }
        else { ctx.shadowColor = 'rgba(255,255,255,.45)'; ctx.shadowBlur = fs * 0.25; }
        ctx.shadowBlur = light ? 0 : ctx.shadowBlur; ctx.fillStyle = col; ctx.fillText(o.l, ax, y); ctx.shadowBlur = 0; });
    }
    drawTitle(ctx, w, h);
  }
  /* the title on screen: small, centred, at the top (under TikTok's Following | For You, above the safe zone) */
  var TTL_Y = 0.113, TTL_SIZE = 13;
  function drawTitle(ctx, w, h) {
    if (!titleOn()) return; var fs = TTL_SIZE * w / 390, col = st.title.col || '#000000', txt = String(st.title.text).trim();
    ctx.save(); ctx.font = '600 ' + fs + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.shadowBlur = 0;
    var ls = wrap(ctx, txt, w * 0.86).slice(0, 2), lh = fs * 1.2, y0 = TTL_Y * h - (ls.length - 1) * lh / 2;
    if (!isLight(col)) { ctx.shadowColor = 'rgba(255,255,255,.35)'; ctx.shadowBlur = fs * 0.25; }
    ctx.fillStyle = col; ls.forEach(function (l, k) { ctx.fillText(l, w / 2, y0 + k * lh); }); ctx.restore();
  }
  function round(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function mime() { var M = W.MediaRecorder; if (!M) return ''; return ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].filter(function (m) { try { return M.isTypeSupported(m); } catch (e) { return false; } })[0] || ''; }
  /* one video element draws every clip. iPhones only let a video play by itself once a finger has started it (and never in Low Power
     Mode), so the first tap anywhere in Studio starts it once; from then on the clips are made in the background (24 Nov 2026 bug:
     "it keeps saying 0 out of 5") */
  /* 24 Nov 2026, night (Emmanuel: "You broke my app? Nothing is working after closing & opening", a black screen): making a video
     next to a 4K B-roll can use more memory than iOS allows; it then kills the app, and the app reopened straight into Studio and
     started again. Now nothing is made in the background until a finger touches Studio in this visit, and if the last visit died while
     making a video (the flag below is still there), it waits for the "Tap to make the videos" button. */
  var BUSY = 'lowi.vm.busy', CRASHED = false, TAPPED = false;
  try { CRASHED = !!localStorage.getItem(BUSY); localStorage.removeItem(BUSY); } catch (e) { }
  function busyOn() { try { localStorage.setItem(BUSY, String(Date.now())); } catch (e) { } }
  function busyOff() { try { localStorage.removeItem(BUSY); } catch (e) { } }
  var RV = null;
  function rv() { if (!RV) { RV = D.createElement('video'); RV.playsInline = true; RV.setAttribute('playsinline', ''); RV.preload = 'auto'; RV.muted = true; RV.setAttribute('muted', ''); } return RV; }
  function unlock() { if (!TAPPED) { TAPPED = true; if (!CRASHED) setTimeout(queue, 400); } var v = rv(); if (v.__ok) return; try { if (!v.getAttribute('src') && st.sess && roll(st.sess.id)) v.src = url(roll(st.sess.id)); var pr = v.play(); if (pr && pr.then) pr.then(function () { v.__ok = 1; if (!qRun) v.pause(); if (qErr) { qErr = 0; refresh(); setTimeout(queue, 50); } }, function () { }); } catch (e) { } }
  if (D.addEventListener) { D.addEventListener('touchend', unlock, true); D.addEventListener('click', unlock, true); }   /* the taps iPhones count as a real tap */
  /* 24 Nov 2026, night (Emmanuel: "the video ... stopping every like 2 seconds ... moving, stopping ... like a video with a bad
     connection"): recording the screen in real time (MediaRecorder) froze whenever the phone hiccuped. Where the phone can (WebCodecs:
     iPhone iOS 16.4+, Chrome), every frame is now built on its own exact 1/30 s timestamp and written into the MP4 (vendor mp4-muxer),
     so a slow moment only makes saving slower, never the video choppy. Older phones keep the old recorder. */
  var FPS = 30, CV = null, PIN = null;   /* one canvas for every video, not a new 8 MB one each time */
  function wcOK() { return !!(W.VideoEncoder && W.VideoFrame && W.HTMLVideoElement && 'requestVideoFrameCallback' in W.HTMLVideoElement.prototype); }
  function canMake() { return wcOK() || !!mime(); }
  var muxP = null;
  function loadMux() { if (W.Mp4Muxer) return Promise.resolve(); return muxP || (muxP = new Promise(function (res, rej) { var sc = D.createElement('script'); sc.src = '../vendor/mp4-muxer-5.1.3.js'; sc.onload = res; sc.onerror = function () { muxP = null; rej(new Error('mux')); }; D.head.appendChild(sc); })); }
  function render(c, onP, rid) {
    busyOn(); var done = function (x) { busyOff(); return x; }, bad = function (e) { busyOff(); throw e; };
    return render0(c, onP, rid).then(done, bad);
  }
  function render0(c, onP, rid) {
    if (!wcOK()) return renderRec(c, onP, rid);
    return renderWC(c, onP, rid).catch(function (e) { if (e && (e.name === 'NotAllowedError' || e.message === 'video')) throw e; return mime() ? renderRec(c, onP, rid) : Promise.reject(e); });
  }
  /* 10 Dec 2026: a part of up to 30 s as before (10 Mbit/s); longer ones (a whole B-roll, up to 2 min) with less, so the finished file
     stays under about 70 MB in the phone's memory */
  function rate(c) { var d = c.end - c.start; return d > 60 ? 4.5e6 : d > 30 ? 6e6 : 10e6; }
  function renderWC(c, onP, rid) {
    var W0 = 1080, H0 = 1920, cfg = {codec: 'avc1.640028', width: W0, height: H0, bitrate: rate(c), framerate: FPS, avc: {format: 'avc'}};
    return loadMux().then(function () { return W.VideoEncoder.isConfigSupported(cfg); }).then(function (sup) {
      if (!sup || !sup.supported) { cfg.codec = 'avc1.42002a'; return W.VideoEncoder.isConfigSupported(cfg); } return sup; }).then(function (sup) {
      if (!sup || !sup.supported) throw new Error('nocodec');
      return new Promise(function (res, rej) {
        var r = roll(rid || st.sess.id); if (!r) return rej(new Error('norec'));
        var M = W.Mp4Muxer, tgt = new M.ArrayBufferTarget(), mux = new M.Muxer({target: tgt, video: {codec: 'avc', width: W0, height: H0, frameRate: FPS}, fastStart: 'in-memory'});
        var dead = false, fail = function (e) { if (dead) return; dead = true; try { v.pause(); } catch (x) { } try { enc.close(); } catch (x) { } rej(e); };
        var enc = new W.VideoEncoder({output: function (ch, meta) { mux.addVideoChunk(ch, meta); }, error: fail}); enc.configure(cfg);
        var cv = CV || (CV = D.createElement('canvas')); cv.width = W0; cv.height = H0; var ctx = cv.getContext('2d');
        var dur = Math.max(0.2, c.end - c.start), total = Math.round(dur * FPS), k = 0, v = rv(), cb = 0;
        /* one frame per 1/30 s step of the B-roll's own time; a step the phone skipped repeats the picture before it */
        var put = function (upTo) {
          while (k < total && k / FPS <= upTo + 1e-6) { cover(ctx, v, W0, H0); drawText(ctx, c, W0, H0); var f = new W.VideoFrame(cv, {timestamp: Math.round(k * 1e6 / FPS), duration: Math.round(1e6 / FPS)}); enc.encode(f, {keyFrame: k % (FPS * 2) === 0}); f.close(); k++; }
          if (onP) onP(Math.min(99, Math.round(k / total * 100)));
        };
        /* 25 Nov 2026: iPhones pause the video when the app goes to the background; when it is back it plays on, and if nothing moves
           for 12 s the video stops with a reason (the button then says "Tap to go on") instead of hanging */
        var lastK = -1, lastT = Date.now(), wd = setInterval(function () { if (dead) return clearInterval(wd); if (D.visibilityState !== 'visible') { lastT = Date.now(); return; }
          if (k !== lastK) { lastK = k; lastT = Date.now(); return; } if (Date.now() - lastT > 3000 && v.paused && enc.encodeQueueSize <= 2) v.play().catch(function () { }); if (Date.now() - lastT > 12000) { clearInterval(wd); fail(new Error('stall')); } }, 1000);
        var finish = function () { clearInterval(wd); if (dead) return; dead = true; try { v.pause(); if (cb && v.cancelVideoFrameCallback) v.cancelVideoFrameCallback(cb); } catch (x) { }
          enc.flush().then(function () { enc.close(); mux.finalize(); res(new Blob([tgt.buffer], {type: 'video/mp4'})); }, function (e) { rej(e); }); };
        var tick = function (_now, md) {
          if (dead) return; var t = (md && md.mediaTime != null ? md.mediaTime : v.currentTime) - c.start; put(Math.min(t, dur));
          if (k >= total || v.ended || t >= dur) { put(dur); return finish(); }
          if (enc.encodeQueueSize > 6) { v.pause(); var wait = function () { if (dead) return; if (enc.encodeQueueSize > 2) return setTimeout(wait, 30); v.play().then(function () { cb = v.requestVideoFrameCallback(tick); }, fail); }; return wait(); }
          cb = v.requestVideoFrameCallback(tick);
        };
        v.onloadedmetadata = v.onseeked = v.onerror = null; v.onerror = function () { fail(new Error('video')); };
        var go = function () { v.onseeked = null; put(0); v.playbackRate = 0.75; cb = v.requestVideoFrameCallback(tick); v.play().then(function () { v.__ok = 1; }, fail); };
        var seek = function () { v.onseeked = go; v.currentTime = c.start; };
        if (v.getAttribute('src') !== url(r)) { v.onloadedmetadata = seek; v.src = url(r); } else if (v.readyState >= 1) setTimeout(seek, 0); else v.onloadedmetadata = seek;
      });
    });
  }
  function renderRec(c, onP, rid) {
    return new Promise(function (res, rej) {
      var mt = mime(), r = roll(rid || st.sess.id); if (!mt || !r) return rej(new Error('norec'));
      var W0 = 1080, H0 = 1920, cv = D.createElement('canvas'); cv.width = W0; cv.height = H0; var ctx = cv.getContext('2d');
      /* 24 Nov 2026 (Emmanuel: "it's not saving the videos"): iPhones refuse to play a video with sound unless a finger just
         tapped, so clips are drawn muted (they are made in the background now) and posted with a sound added on TikTok */
      var v = rv(); v.onloadedmetadata = v.onseeked = v.onerror = null; if (v.getAttribute('src') !== url(r)) v.src = url(r); else if (v.readyState >= 1) setTimeout(function () { v.currentTime = c.start; }, 0);
      var stream = cv.captureStream(30), ac = null;
      var rec = new MediaRecorder(stream, {mimeType: mt, videoBitsPerSecond: Math.min(8e6, rate(c))}), parts = [];
      rec.ondataavailable = function (e) { if (e.data && e.data.size) parts.push(e.data); };
      rec.onstop = function () { try { if (ac) ac.close(); } catch (e) { } res(new Blob(parts, {type: mt.split(';')[0]})); };
      var draw = function () { cover(ctx, v, W0, H0); drawText(ctx, c, W0, H0); if (onP) onP(Math.min(99, Math.round((v.currentTime - c.start) / (c.end - c.start) * 100))); if (v.currentTime >= c.end || v.ended) { v.pause(); if (rec.state !== 'inactive') rec.stop(); return; } requestAnimationFrame(draw); };
      v.onloadedmetadata = function () { v.currentTime = c.start; };
      v.onseeked = function () { if (rec.state !== 'inactive') return; v.onseeked = null; cover(ctx, v, W0, H0); drawText(ctx, c, W0, H0); rec.start(250); v.play().then(function () { v.__ok = 1; requestAnimationFrame(draw); }, function (e) { try { rec.stop(); } catch (x) { } rej(e); }); };
      v.onerror = function () { rej(new Error('video')); };
    });
  }
  /* the clips are made one after the other in the background as soon as they exist (and again after an edit), so Save is one tap */
  var JOBS = [], qRoll = '', SELSET = null, ADDING = 0, fromProf = false, qHold = 0, qNow = -1, qPc = 0, qRun = false, qErr = CRASHED ? 1 : 0, FR = [], HOST = null, rqT = 0;
  function inEdit() { return view === 'edit' && el && el.classList.contains('on'); }
  /* never redraw the editor from the background: it would drop the Save button and the text being typed */
  function soft() { if (inEdit()) { refresh0(); mkSync(); } else refresh(); }
  function mkSync() { var b = inEdit() && D.getElementById('vmMk'); if (b && !b.disabled) b.textContent = mkLabel(); }
  function refresh0() { if (HOST && HOST.isConnected) mountPaint(); }
  /* 25 Nov 2026 (Emmanuel: "I went to a different B-roll to save those ... is it now still showing me that it's saving the older stuff on
     the other B-roll? ... I should be able to multi-work, on all B-rolls ... move around the app without being stuck on just one thing"):
     one queue for every B-roll (JOBS: B-roll + part). It keeps making while you pick another B-roll or work elsewhere in Studio; each
     B-roll's cover says how many are left, and a line on top says which one is being made. Before, the list held only part numbers,
     so after switching B-roll they pointed at the other B-roll's parts. */
  function madeOf(rid, i) { var c = st.cuts[rid] && st.cuts[rid][i], m = MADE[rid] && MADE[rid][i]; return c && m && m.k === ckey(c) ? m.b : null; }
  function jobsLeft(rid) { return JOBS.filter(function (j) { return (!rid || j.r === rid) && st.cuts[j.r] && st.cuts[j.r][j.i] && st.cuts[j.r][j.i].text && roll(j.r) && !madeOf(j.r, j.i); }); }
  function wantCur() { return st.sess ? JOBS.filter(function (j) { return j.r === st.sess.id; }).map(function (j) { return j.i; }) : []; }
  function queue() {
    if (!TAPPED || qRun || qErr || qHold || !canMake()) return;
    JOBS = jobsLeft();   /* finished ones leave the list */
    var j = JOBS[0]; if (!j) return;
    var rid = j.r, i = j.i, c = st.cuts[rid][i], snap0 = ckey(c), mm = MADE[rid] = MADE[rid] || {};
    qRun = true; qNow = i; qRoll = rid; qPc = 0; refresh();
    render(c, function (pc) { qPc = pc; [el, HOST, FEED && FEED.ov].forEach(function (w0) { if (!w0) return; w0.querySelectorAll('[data-pc]').forEach(function (b) { b.textContent = pc + '%'; }); w0.querySelectorAll('[data-pc2]').forEach(function (b) { b.textContent = pc; }); }); mkSync(); }, rid)
      .then(function (blob) { mm[i] = {b: blob, k: snap0}; mPut(rid, i, mm[i]); if (WANT1[rid + ':' + i]) { delete WANT1[rid + ':' + i]; if (ckey(c) === snap0) S.toast(t('vidReady')); } }, function () { qErr = 1; delete WANT1[rid + ':' + i]; S.toast(t('vidFail')); })
      .then(function () { qRun = false; qNow = -1; qRoll = ''; soft(); setTimeout(queue, 50); });
  }
  function toSave() { var a = st.sess.clips.map(function (_c, i) { return i; }), n = a.filter(function (i) { return !isUsed(st.sess.clips[i]); }); return n.length ? n : a; }
  function saveBtn(cls) { if (st.sess.clips.every(isUsed)) return '<button class="btn ' + cls + '" disabled>' + esc(t('allUsed')) + '</button>'; var ix = toSave(), ready = ix.filter(function (i) { return got(i); }).length, all = ix.length === st.sess.clips.length && !st.sess.clips.some(isUsed);
    if (ready === ix.length) return '<button class="btn ' + cls + '" data-vm="saveAll">' + esc(all ? t('saveAll') + ' (' + ready + ')' : t('saveNew', ready)) + '</button>';
    if (qErr || !TAPPED || !canMake()) return '<button class="btn ' + cls + '" data-vm="kick">' + esc(t('tapMake')) + '</button>';
    return '<button class="btn ' + cls + '" disabled>' + esc(t('prep', ready + ' / ' + ix.length)) + '</button>'; }
  function tile(c, i, act) { var u = isUsed(c), m = got(i);
    return '<button class="vm-tile' + (u ? ' used' : '') + '" data-vm="' + act + '" data-i="' + i + '"><span class="vm-fr" data-fr="' + i + '">' + (FR[i] ? '<img alt="" src="' + FR[i] + '">' : '') + '</span><span class="vm-tt" style="top:' + (c.y * 100) + '%;left:' + (c.x * 100) + '%;--fs:' + c.size + '">' + esc(c.text).replace(/\n/g, '<br>') + '</span><i>' + fmt(c.sec) + '</i>' + (mixOn() ? '<em>' + esc(T.ST[c.style] ? T.ST[c.style][I] : c.style) + '</em>' : '') +
      (u ? '<b class="vm-used">✓</b>' : m ? '<b class="vm-ok vm-okp">✓ ' + esc(t('ready')) + '</b>' : (qNow === i ? '<b class="vm-pc" data-pc>' + qPc + '%</b>' : '')) + '</button>'; }
  function fileOf(blob, i) { var ext = /mp4/.test(blob.type) ? 'mp4' : 'webm'; return new File([blob], 'lowispike-clip-' + (i + 1) + '.' + ext, {type: blob.type}); }
  /* 2 Dec 2026, night: a share the phone refuses (iPhone: NotAllowedError) now downloads instead of doing nothing; a cancel stays a
     cancel; anything else says so. One video says "Video geteilt" like Spoken's Bild geteilt. */
  function share(files, wd) {
    wd = wd || {shared: t('vidShared'), dl: t('vidDl'), fail: t('vidFail')};
    if (!files.length) return Promise.resolve(false);
    var dl = function () { files.forEach(function (f) { var u = URL.createObjectURL(f), a = D.createElement('a'); a.href = u; a.download = f.name; D.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 60000); }); if (files.length === 1) S.toast(wd.dl); return true; };
    var can = false; try { can = !!(navigator.share && navigator.canShare && navigator.canShare({files: files})); } catch (e) { can = false; }
    if (can) return navigator.share({files: files}).then(function () { if (files.length === 1) S.toast(wd.shared); return true; }, function (e) { if (e && e.name === 'AbortError') return false; if (e && e.name === 'NotAllowedError') return dl(); S.toast(wd.fail); return false; });
    return Promise.resolve(dl());
  }
  /* one part on its own, from the grid or For You: made → the share sheet with only this video; not made yet → made first (it jumps the
     queue and clears a stuck "tap to make"), then the button says Save video again and a second tap saves it (iPhone only opens the
     share sheet right after a tap, and making takes about as long as the clip) */
  var WANT1 = {};
  function saveOne(i) {
    var ss = st.sess, c = ss && ss.clips[i]; if (!c || !String(c.text || '').trim()) return Promise.resolve(false);
    var gb = got(i); if (gb) return share([fileOf(gb, i)]).then(function (ok) { if (ok) markUsed([i]); return ok; });
    if (!canMake()) { S.toast(t('noRec')); return Promise.resolve(false); }
    var rid = ss.id; WANT1[rid + ':' + i] = 1;
    if (!(qRun && qRoll === rid && qNow === i)) { JOBS = JOBS.filter(function (j) { return !(j.r === rid && j.i === i); }); JOBS.unshift({r: rid, i: i}); }
    qErr = 0; CRASHED = false; TAPPED = true; unlock(); setTimeout(queue, 60); S.toast(t('vfMaking')); refresh(); return Promise.resolve(false);
  }
  function waiting1(i) { var rid = st.sess && st.sess.id; return !!(rid && (WANT1[rid + ':' + i] || (qRun && qRoll === rid && qNow === i))); }
  function save1Lab(i) { var c = st.sess.clips[i]; if (got(i)) return '⇩ ' + esc(t('saveVid')); if (qRun && qRoll === st.sess.id && qNow === i) return esc(t('vfMaking')) + ' <span data-pc>' + qPc + '%</span>'; if (waiting1(i)) return esc(t('vfMaking')); return '⇩ ' + esc(isUsed(c) ? t('saveVid') + ' ✓' : t('saveVid')); }
  function make(idxs, out) {
    if (!canMake()) { S.toast(t('noRec')); return; }
    busy = true; var files = [], n = 0; qHold++;
    /* one video player draws every clip: wait for the background one to finish first */
    var idle = new Promise(function (res) { (function w() { if (!qRun) res(); else setTimeout(w, 120); })(); });
    return idxs.reduce(function (p, i) { return p.then(function () { return render(st.sess.clips[i], function (pc) { if (out) out.textContent = t('making', Math.round((n * 100 + pc) / idxs.length)); }).then(function (b) { made[i] = {b: b, k: ckey(st.sess.clips[i])}; mPut(st.sess.id, i, made[i]); files.push(fileOf(b, i)); n++; }); }); }, idle)
      .then(function () { busy = false; qHold--; setTimeout(queue, 50); return files; }, function (e) { busy = false; qHold--; S.toast(t('noRec')); throw e; });
  }
  function readyBtn(box, files, idxs) { box._idx = idxs; box.innerHTML = '<button class="btn pri vm-wide" data-vm="share">' + esc(t('toPhone')) + (files.length > 1 ? ' (' + files.length + ')' : '') + '</button>'; box._files = files; }

  function onClick(e) {
    var b = e.target.closest('[data-vm]'); if (!b) return; var k = b.dataset.vm;
    if (k === 'close') return close();
    /* 9 Dec 2026: the one profile */
    if (k === 'len') { var ln = +b.dataset.n; if (st.sess && roll(st.sess.id)) { if (cutTo(st.sess.id, ln)) S.toast(t('lenDone', ln)); } else { st.len = LEN_OPTS.indexOf(ln) >= 0 ? ln : st.len; keep(); } lastHTML = ''; return refresh(); }
    if (k === 'cam') { try { W.LowiCompanionCam.open(); } catch (x) { } return; }
    if (k === 'chat') return chatOpen();
    if (k === 'chatx') return chatClose();
    if (k === 'setx') { if (S.dlgClose) S.dlgClose(); lastHTML = ''; return refresh(); }
    if (k === 'part') { view = 'part'; return paint(); }
    if (k === 'save1p') return saveOne(cur).then(partSync, partSync);
    if (k === 'savepic') return savePic(cur, b);
    if (k === 'recpart') return recPart(cur);
    if (k === 'home') { view = 'home'; return paint(); }
    if (k === 'clips') { view = 'clips'; return paint(); }
    if (k === 'style') { styleOpen = true; paint(); var ta = D.getElementById('vmStyle'); if (ta) ta.focus(); return; }
    if (k === 'styleSave') { micStop(); if (W.StudioAcc && StudioAcc.style) StudioAcc.style((D.getElementById('vmStyle') || {}).value || ''); styleOpen = false; S.toast('✓'); return paint(); }
    if (k === 'mic') return mic();
    if (k === 'rm') { e.stopPropagation(); if (!confirm(t('del'))) return; var id = b.dataset.id; rolls = rolls.filter(function (r) { return r.id !== id; }); if (st.sel === id) st.sel = ''; if (st.sess && st.sess.id === id) st.sess = null; delete st.cuts[id]; if (!st.sel && rolls[0]) useRoll(rolls[0].id); keep(); if (fromProf) { close(); bDel(id).then(refresh, refresh); return; } bDel(id).then(paint, paint); return; }
    if (k === 'sel') { useRoll(b.dataset.id); FR = []; refresh(); return; }
    if (k === 'pl') { st.pl = b.dataset.id; keep(); return refresh(); }
    if (k === 'pk') { if (StudioAcc.pocketUse) StudioAcc.pocketUse(b.dataset.id); return refresh(); }
    if (k === 'pov') { if (StudioAcc.mixSet) StudioAcc.mixSet(b.dataset.id !== 'one'); drawTiles(); return refresh(); }
    if (k === 'sty') { var A2 = StudioAcc.styles(), sid = b.dataset.id, sx = A2.list.filter(function (x) { return x.id === sid; })[0];
      if (!sid) return styleDlg(null); if (sid === A2.sel) return styleDlg(sx); StudioAcc.styleUse(sid); return refresh(); }
    if (k === 'tsel') { var ti = +b.dataset.i; if (!SELSET) { SELSET = {}; selIdx0().forEach(function (x) { SELSET[x] = 1; }); } if (SELSET[ti]) delete SELSET[ti]; else SELSET[ti] = 1; return refresh(); }
    /* ✨ New texts: the ticked parts; with nothing ticked by hand, every part you have not saved yet (all of them once all are saved) */
    if (k === 'newT') { if (busy) return;
      var all = st.sess.clips.map(function (_c, i) { return i; }), ix = SELSET ? selIdx() : all.filter(function (i) { return !isUsed(st.sess.clips[i]); }); if (!ix.length) ix = all;
      var sid0 = st.sess.id; JOBS = JOBS.filter(function (j) { return !(j.r === sid0 && ix.indexOf(j.i) >= 0); }); return write(ix.map(function (i) { return st.sess.clips[i]; })); }
    if (k === 'like') { var lc = st.sess && st.sess.clips[+b.dataset.i]; if (lc && lc.text && W.StudioAcc && StudioAcc.like) { StudioAcc.like(lc.text, 'clip', lc.pk); refresh(); } return; }
    if (k === 'liked') return W.StudioAcc && StudioAcc.libOpen && StudioAcc.libOpen();
    if (k === 'reone') { if (busy) return; var ri = +b.dataset.i, sid1 = st.sess.id; JOBS = JOBS.filter(function (j) { return !(j.r === sid1 && j.i === ri); }); return write([st.sess.clips[ri]]); }
    if (k === 'makeSel') { var mi = selIdx().filter(function (i) { return !got(i) && st.sess.clips[i].text; }); if (!mi.length) return; if (!canMake()) return S.toast(t('noRec')); mi.forEach(function (i) { if (!JOBS.some(function (j) { return j.r === st.sess.id && j.i === i; })) JOBS.push({r: st.sess.id, i: i}); }); qErr = 0; CRASHED = false; TAPPED = true; unlock(); setTimeout(queue, 60); return refresh(); }
    if (k === 'saveSel') { var si = selIdx().filter(function (i) { return got(i); }); return share(si.map(function (i) { return fileOf(got(i), i); })).then(function (ok) { if (ok) { var sid2 = st.sess.id; JOBS = JOBS.filter(function (j) { return j.r !== sid2 || si.indexOf(j.i) < 0; }); markUsed(si); } }); }
    if (k === 'amv') { var dx = +b.dataset.dx || 0, dy = +b.dataset.dy || 0, cen = b.dataset.c === '1'; allSet(function (c) { if (cen) { c.x = 0.5; c.y = (SAFE.t + SAFE.b) / 2; } else { c.x += dx * 0.03; c.y += dy * 0.025; } }); keep(); drawTiles(); return refresh(); }
    /* 25 Nov 2026: the size of all texts in steps of 2, with buttons (a slider got moved by accident while scrolling) */
    if (k === 'asz') { var nz = Math.max(14, Math.min(40, ((st.sess.clips[0] && st.sess.clips[0].size) || st.pref.size) + (+b.dataset.d || 0))); allSet(function (c) { c.size = nz; }); st.pref.size = nz; keep(); drawTiles(); return refresh(); }
    if (k === 'alook') { var lk = st.sess.clips[0] && st.sess.clips[0].look === 'box' ? 'plain' : 'box'; allSet(function (c) { c.look = lk; }); st.pref.look = lk; keep(); return refresh(); }
    if (k === 'lang') { st.lang = b.dataset.l; keep(); return refresh(); }
    if (k === 'ttlon') { st.title.on = !st.title.on; keep(); drawTiles(); return refresh(); }
    if (k === 'ttlcol') { st.title.col = (st.title.col || '#000000') === '#000000' ? '#ffffff' : '#000000'; keep(); drawTiles(); return refresh(); }
    if (k === 'vfeed') return feedOpen(0);
    if (k === 'go') return go();
    if (k === 'again') return write(st.sess.clips);
    if (k === 'open') { cur = +b.dataset.i; view = 'edit'; return paint(); }
    if (k === 'prev' || k === 'next') { var n = st.sess.clips.length; cur = (cur + (k === 'next' ? 1 : -1) + n) % n; return paint(); }
    if (k === 'aione' && view === 'part') { var cp = st.sess.clips[cur]; if (busy) return; return write([cp], cp.pk != null ? cp.pk : undefined).then(partSync); }
    if (k === 'aione') { var c1 = st.sess.clips[cur]; if (busy) return; b.disabled = true; b.textContent = t('writing'); return write([c1], c1.pk != null ? c1.pk : undefined).then(paint); }
    if (k === 'trc') { var c2 = st.sess.clips[cur]; if (!c2.text) return; var src = c2.orig != null ? c2.orig : c2.text; b.disabled = true; return S.ai({action: 'translate', text: src, to: b.dataset.l}).then(function (j) { if (c2.orig == null) c2.orig = c2.text; c2.text = j.text || c2.text; delete made[cur]; keep(); paint(); }, function (e) { S.toast(t('aiWhy', whyOf(e))); paint(); }); }
    if (k === 'trundo') { var c3 = st.sess.clips[cur]; if (c3.orig != null) { c3.text = c3.orig; delete c3.orig; delete made[cur]; keep(); } return paint(); }
    if (k === 'lib') return libOpen();
    if (k === 'libuse') { var c4 = st.sess.clips[cur]; c4.text = b.dataset.t; delete c4.orig; delete made[cur]; keep(); libClose(); return paint(); }
    if (k === 'libx') return libClose();
    if (k === 'look') { st.sess.clips[cur].look = b.dataset.l; keep(); delete made[cur]; return paint(); }
    if (k === 'make') { var box = D.getElementById('vmOut'); var i0 = cur; if (got(i0)) return share([fileOf(got(i0), i0)]).then(function (ok) { if (ok) markUsed([i0]); });
      if (qRun && qNow === i0) return S.toast(t('making', qPc));   /* already being made: the button turns into Save by itself */ b.disabled = true; var lab = b.textContent; make([i0], b).then(function (f) { b.disabled = false; b.textContent = lab; readyBtn(box, f, [i0]); }, function () { b.disabled = false; b.textContent = lab; }); return; }
    if (k === 'save1') return saveOne(+b.dataset.i);
    if (k === 'saveAll') { var ix = toSave(); return share(ix.map(function (i) { return fileOf(got(i), i); })).then(function (ok) { if (ok) markUsed(ix); }); }
    if (k === 'kick') { qErr = 0; CRASHED = false; TAPPED = true; unlock(); setTimeout(queue, 60); return refresh(); }
    if (k === 'share') { var holder = b.parentNode; return share(holder._files || []).then(function (ok) { if (ok && holder._idx) markUsed(holder._idx); }); }
  }
  /* the Swipe file as a library of texts: the chosen playlist first, then everything; each with its creator's TikTok */
  function libOpen() {
    var all = S.sw ? S.sw() || [] : [], ids = {}, q = st.pl && S.lists ? S.lists().filter(function (z) { return z.id === st.pl; })[0] : null;
    ((q && q.items) || []).forEach(function (i) { ids[i] = 1; });
    var list = all.filter(function (x) { return ids[x.id]; }).concat(all.filter(function (x) { return !ids[x.id]; })).filter(function (x) { return x.hook || x.onscreen; }).slice(0, 80);
    var d = D.createElement('div'); d.className = 'vm-lib'; d.id = 'vmLib';
    /* 9 Dec 2026 (LS-NO-POPUPS-2): the library is a page (Back top left, Escape), not a bottom sheet (studio/index.html .vm-lib) */
    d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', t('libH'));
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); libClose(); } });
    d.innerHTML = '<div class="vm-libin"><button type="button" class="pg-back" data-vm="libx" aria-label="' + esc(t('pgBack')) + '">\u2039</button><div class="vm-ch"><b>' + esc(t('libH')) + '</b><button class="ib" data-vm="libx" aria-label="✕">✕</button></div>' + list.map(function (x) {
      var txt = String(x.onscreen || x.hook || '');
      return '<div class="vm-li"><p>' + esc(txt).replace(/\n/g, '<br>') + '</p><div class="vm-row"><small>' + esc(x.creator || '') + '</small>' + (x.link ? '<a class="pill" href="' + esc(x.link) + '" target="_blank" rel="noopener">' + esc(t('openTT')) + '</a>' : '') + '<button class="pill acc" data-vm="libuse" data-t="' + esc(txt) + '">' + esc(t('use')) + '</button></div></div>';
    }).join('') + (list.length ? '' : '<p class="vm-ns">' + esc(t('libNone')) + '</p>') + '</div>';
    el.appendChild(d);
    try { d.querySelector('.pg-back').focus({preventScroll: true}); } catch (e) {}
  }
  function libClose() { var d = D.getElementById('vmLib'); if (d) d.remove(); }
  function mic() {
    if (recog) return micStop(); var SR = W.SpeechRecognition || W.webkitSpeechRecognition, ta = D.getElementById('vmStyle'); if (!SR || !ta) return;
    var base = ta.value ? ta.value.replace(/\s*$/, ' ') : '', r = new SR(); r.lang = st.lang === 'de' ? 'de-DE' : st.lang === 'es' ? 'es-ES' : 'en-US'; r.continuous = true; r.interimResults = true;
    r.onresult = function (e) { var s = ''; for (var i = 0; i < e.results.length; i++) s += e.results[i][0].transcript; ta.value = base + s; };
    r.onend = function () { if (recog === r) { recog = null; var b = el && el.querySelector('[data-vm=mic]'); if (b) b.textContent = '🎙 ' + t('speak'); } };
    recog = r; try { r.start(); } catch (e) { recog = null; return; } var mb = el.querySelector('[data-vm=mic]'); if (mb) mb.textContent = '■ ' + t('stop');
  }
  function micStop() { if (recog) { try { recog.stop(); } catch (e) { } recog = null; } }
  var LOADED = false;   /* the shelf was read from the phone at least once (so "no video yet" is known, not assumed) */
  function loadRolls() { return loadMade().then(bAll).then(function (l) { LOADED = true; rolls = (l || []).sort(function (a, b) { return b.ts - a.ts; }); Object.keys(st.cuts).forEach(function (id) { if (!roll(id)) delete st.cuts[id]; }); if (!roll(st.sel) && rolls[0]) st.sel = rolls[0].id; if (st.sel) useRoll(st.sel); }); }
  /* Studio > Profile > B-rolls: the shelf, the chosen B-roll's parts, Fill texts, Save all */
  /* keep a part's text inside the safe zone, measured the way the video draws it */
  var MC = null;
  function clampClip(c) {
    if (!c) return; var cx = (MC || (MC = D.createElement('canvas'))).getContext('2d'), w = 1080, h = 1920, fs = c.size * w / 390, lh = fs * 1.25;
    cx.font = fontOf(c, fs); var ls = wrap(cx, c.text, w * MAXW), mw = 0; ls.forEach(function (l) { mw = Math.max(mw, cx.measureText(l).width); });
    var hw = mw / 2 / w + 0.01, hh = ls.length * lh / 2 / h + 0.01;
    c.x = Math.round(Math.min(SAFE.r - hw, Math.max(SAFE.l + hw, c.x)) * 1000) / 1000; c.y = Math.round(Math.min(SAFE.b - hh, Math.max(SAFE.t + hh, c.y)) * 1000) / 1000;
    if (hw * 2 > SAFE.r - SAFE.l) c.x = (SAFE.l + SAFE.r) / 2;
  }
  /* each part's preview is the B-roll picture with the text drawn by the same drawText() as the video: what you see is what you save */
  var IMGS = {};
  function drawTiles() {
    if (!HOST || !st.sess) return;
    HOST.querySelectorAll('canvas[data-tc]').forEach(function (cv) {
      var i = +cv.getAttribute('data-tc'), c = st.sess.clips[i]; if (!c) return; var x = cv.getContext('2d'), w = cv.width, h = cv.height;
      x.fillStyle = '#111'; x.fillRect(0, 0, w, h);
      var src = FR[i]; if (src) { var im = IMGS[src]; if (!im) { im = IMGS[src] = new Image(); im.onload = drawTiles; im.src = src; } if (im.complete && im.naturalWidth) x.drawImage(im, 0, 0, w, h); }
      if (c.text) drawText(x, c, w, h); else drawTitle(x, w, h);
    });
  }
  /* 25 Nov 2026 (Emmanuel: "it's saved ... But now ... there's no place where I could click save all videos"): ticked by default are the
     parts not saved yet; when every part is saved, all of them, so "📲 Save all again" is one tap */
  function selIdx0() { if (!st.sess) return []; var w = st.sess.clips.map(function (_c, i) { return i; }).filter(function (i) { return st.sess.clips[i].text; }), n = w.filter(function (i) { return !isUsed(st.sess.clips[i]); }); return n.length ? n : w; }
  function selIdx() { if (!st.sess) return []; var all = st.sess.clips.map(function (_c, i) { return i; }); if (SELSET) return all.filter(function (i) { return SELSET[i]; }); return selIdx0(); }
  function tile2(c, i) { var u = isUsed(c), m = got(i), mk = qRun && qNow === i && qRoll === (st.sess && st.sess.id);
    return '<button class="vm-tile vm-tc' + (u ? ' used' : '') + '" data-vm="popen" data-i="' + i + '" aria-label="' + esc(fmt(c.sec) + ' ' + (c.text || t('noText'))) + '"><canvas data-tc="' + i + '" width="270" height="480"></canvas>' +
      '<i>' + fmt(c.sec) + '</i>' + (mk ? '<b class="vm-pc" data-pc>' + qPc + '%</b>' : u ? '<b class="vm-used">' + esc(t('saved')) + '</b>' : m ? '<b class="vm-ok vm-okp">' + esc(t('made')) + '</b>' : '') + '</button>'; }
  /* 1 Dec 2026, night: ♥ keeps the words of this part in your likes (accounts.js like); no text, no heart */
  function lkB(attr, val, txt) { return txt && W.StudioAcc && StudioAcc.likeBtn ? StudioAcc.likeBtn(attr, val, txt) : '<button class="vm-lk" tabindex="-1" disabled aria-hidden="true">♡</button>'; }
  function bar() {
    var sel = selIdx(), n = sel.length, ready = sel.filter(function (i) { return got(i); }).length, wantLeft = jobsLeft(st.sess.id).length, here = qRun && qRoll === st.sess.id;
    var a = '<button class="btn pri" data-vm="newT"' + (busy ? ' disabled' : '') + '>' + esc(busy ? t('writing') : t('newT')) + (n && n < st.sess.clips.length && !busy ? ' (' + n + ')' : '') + '</button>';
    return '<div class="vm-acts">' + a + barB() + '</div>';
  }
  /* 9 Dec 2026 (one profile): the second button of the old bar, alone under the grid: make every part with a text, then save them all in one go */
  function barB() {
    var sel = selIdx(), n = sel.length, ready = sel.filter(function (i) { return got(i); }).length, wantLeft = jobsLeft(st.sess.id).length, here = qRun && qRoll === st.sess.id, b;
    if (!n) b = '<button class="btn" disabled>' + esc(t('pickParts')) + '</button>';
    else if (ready === n) b = '<button class="btn pri" data-vm="saveSel">' + esc(sel.every(function (i) { return isUsed(st.sess.clips[i]); }) ? t('saveAgain', n) : t('saveN', n)) + '</button>';
    else if (qErr) b = '<button class="btn" data-vm="kick">' + esc(t('goOn')) + '</button>';
    else if (wantLeft) b = '<button class="btn" disabled>' + esc(t('leftN', wantLeft)) + (here ? ' · <span data-pc2>' + qPc + '</span>%' : '') + '</button>';
    else b = '<button class="btn" data-vm="makeSel">' + esc(n - ready === 1 ? t('make1') : t('makeN', n - ready)) + '</button>';
    return b;
  }
  function agoTxt(ts) { var d0 = new Date(); d0.setHours(0, 0, 0, 0); if (ts >= d0.getTime()) return t('today'); if (ts >= d0.getTime() - 864e5) return t('yest'); return t('daysAgo', Math.ceil((d0.getTime() - ts) / 864e5)); }
  var lastHTML = '', MB = '';
  /* Studio > Profile > B-rolls (25 Nov 2026, Emmanuel: "when I upload a B-roll, it shouldn't just start generating ... I can click on
     the playlist that I want the knowledge to go from ... and then click ... pick one by one which one I want to save ... resize them
     all ... a joystick ... it also saves my size and my positioning preference ... if I save something, there can be a check mark"):
     the B-roll shelf (a spinner while one is added; each cover says how many of its videos you saved and when you last did);
     Learn the style from (your playlists); Text language; ✨ New texts and 🎬 Make → 📲 Save for the ticked parts; one size and one
     joystick for all texts (remembered for every new part); and the parts, each with its tick, its ↻ and ✓ Saved once saved.
     It is drawn again only when something in it changed; the previews are canvases redrawn on their own. */
  /* 9 Dec 2026 (Emmanuel: "we're going to have to start on the foundation ... make it all one thing ... it should look like your own
     account"): one profile. accounts.js draws the head like a TikTok profile and leaves three places for this file to fill:
     #oneAct (where Follow / Message sit: ✨ New texts, the AI chat, ＋ for another video), #oneStrip (under the bio: text size, move
     all texts, language) and #oneN (how many videos). Below it, this box: a new person sees one action (upload a video, and how long
     each part is); with videos, the row of your B-rolls, the length of the parts, and the grid of the parts, each with its text on it.
     A tap on a part opens its page (Save video, Save picture, Record, Edit). Everything else (style, what it learns from, the title on
     screen, the look) is one page behind ☰. Gone from this screen: the CD shelf with its storage line, the Settings fold, the tick,
     heart and ↻ under every part, Grid | For You, "Built from", the sticky bar with Make / Save. */
  var MV = [['mvL', '←', -1, 0], ['mvU', '↑', 0, -1], ['mvC', '●', 0, 0], ['mvD', '↓', 0, 1], ['mvR', '→', 1, 0]];
  function lenRow(cur0) { return '<div class="one-len" role="group" aria-label="' + esc(t('lenQ')) + '"><span>' + esc(t('lenQ')) + '</span>' + LEN_OPTS.map(function (n) { return '<button class="pill' + (cur0 === n ? ' acc' : '') + '" data-vm="len" data-n="' + n + '" aria-pressed="' + (cur0 === n) + '">' + esc(t('lenS', n)) + '</button>'; }).join('') + '</div>'; }
  /* with videos, the length is the phone's own picker beside the B-rolls (one row, so the grid starts higher) */
  function lenPick(cur0) { return '<label class="one-lp"><span>' + esc(t('lenL')) + '</span><select id="oneLen" aria-label="' + esc(t('lenQ')) + '">' + (cur0 ? '' : '<option value="" selected>' + esc(t('lenMix')) + '</option>') + LEN_OPTS.map(function (n) { return '<option value="' + n + '"' + (cur0 === n ? ' selected' : '') + '>' + esc(t('lenS', n)) + '</option>'; }).join('') + '</select></label>'; }
  function headPaint(ss) {
    var act = D.getElementById('oneAct'), strip = D.getElementById('oneStrip'), nb = D.getElementById('oneN');
    if (nb) nb.textContent = String(rolls.reduce(function (m, r) { return m + (st.cuts[r.id] || []).length; }, 0));
    [act, strip].forEach(function (x) { if (x && !x.__vm) { x.__vm = 1; x.addEventListener('click', function (e) { if (e.target.closest('[data-vm]')) onClick(e); }); } });
    if (act) { var ah = (rolls.length || ADDING
        ? '<button class="tt-go" data-vm="newT"' + (busy || !ss ? ' disabled' : '') + '>' + esc(busy ? t('writing') : t('newT')) + '</button>'
        : '<label class="tt-go" for="vmFileP" role="button" tabindex="0">' + esc(t('upB')) + '</label>') +
        /* 9 Dec 2026 (Emmanuel: "the Creator Studio to have the camera ... access the camera without having to go through all that other
           stuff"): one tap opens the camera with her on your shoulder (../companion-cam.js), before the chat */
        (W.LowiCompanionCam ? '<button class="tt-b2 tt-cam" data-vm="cam" aria-label="' + esc(t('camA')) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 7.5h3l1.6-2.5h7.8l1.6 2.5h3v11h-17z"/><circle cx="12" cy="12.8" r="3.6"/></svg>' + esc(t('camB')) + '</button>' : '') +
        '<button class="tt-b2" data-vm="chat" aria-label="' + esc(t('chatA')) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5h16v10.5H10l-4.5 3.5V16H4z"/></svg>' + esc(t('chatB')) + '</button>' +
        (rolls.length ? '<label class="tt-sq" for="vmFileP" role="button" tabindex="0" aria-label="' + esc(t('addA')) + '">＋</label>' : '');
      if (act.__h !== ah) { act.__h = ah; act.innerHTML = ah; } }
    if (strip) { var sz = ss && ss.clips[0] ? ss.clips[0].size : st.pref.size;
      var sh = !ss ? '' : '<div class="tt-r1"><div class="tt-sz" role="group" aria-label="' + esc(t('sizeA')) + '"><button data-vm="asz" data-d="-2" aria-label="' + esc(t('sizeA')) + ' −">A−</button><b aria-hidden="true">' + sz + '</b><button data-vm="asz" data-d="2" aria-label="' + esc(t('sizeA')) + ' +">A+</button></div>' +
        '<div class="tt-lg" role="group" aria-label="' + esc(t('langA')) + '">' + ['en', 'de', 'es'].map(function (l) { return '<button data-vm="lang" data-l="' + l + '" aria-pressed="' + (st.lang === l) + '">' + l.toUpperCase() + '</button>'; }).join('') + '</div></div>' +
        '<div class="tt-mv" role="group" aria-label="' + esc(t('moveA')) + '">' + MV.map(function (m) { return '<button data-vm="amv"' + (m[0] === 'mvC' ? ' data-c="1"' : ' data-dx="' + m[2] + '" data-dy="' + m[3] + '"') + ' aria-label="' + esc(t(m[0])) + '">' + m[1] + '</button>'; }).join('') + '</div>';
      strip.hidden = !ss; if (strip.__h !== sh) { strip.__h = sh; strip.innerHTML = sh; } }
  }
  function mountPaint() {
    var h = HOST; if (!h) return; var ss = st.sess && roll(st.sess.id) ? st.sess : null;
    headPaint(ss);
    var file = '<input type="file" accept="video/*" multiple hidden id="vmFileP">', html;
    if (!rolls.length && !ADDING) html = file + (LOADED ? '<div class="one-empty"><span class="one-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="3" y="5" width="13" height="14" rx="3"/><path d="M16 10l5-3v10l-5-3"/></svg></span><h2>' + esc(t('upT')) + '</h2><p>' + esc(t('upS')) + '</p>' +
        '<small>' + esc(t('upMany')) + '</small>' + lenRow(st.len) + '</div>' : '');
    else html = file + (qRun && roll(qRoll) ? '<p class="vm-now" role="status">' + esc(t('nowMaking', fmt(roll(qRoll).dur))) + ' · <span data-pc2>' + qPc + '</span>% · ' + esc(t('leftN', jobsLeft().length)) + '</p>' : '') +
      '<div class="one-bar"><div class="one-rolls" id="vmShelfP">' + rolls.map(function (r, ri) { var jl = jobsLeft(r.id).length;
        return '<button class="one-roll' + (r.id === st.sel ? ' on' : '') + '" data-vm="sel" data-id="' + esc(r.id) + '" aria-pressed="' + (r.id === st.sel) + '" aria-label="' + esc(t('rollN', ri + 1) + ', ' + fmt(r.dur)) + '">' + (r.thumb ? '<img alt="" src="' + esc(r.thumb) + '">' : '') + '<i>' + fmt(r.dur) + '</i>' + (jl ? '<b>🎬 ' + jl + '</b>' : '') + '</button>'; }).join('') +
        new Array(ADDING + 1).join('<div class="one-roll vm-adding" role="status" aria-label="' + esc(t('adding')) + '"><span class="vm-spin" aria-hidden="true"></span></div>') + '</div>' + (ss ? lenPick(lenOf(ss.id)) : '') + '</div>' +
      (ss ? (st.aiNote ? '<p class="vm-note" role="status">' + esc(st.aiNote) + '</p>' : '') + (qErr ? '<p class="vm-note">' + esc(t('blocked')) + ' <button class="pill" data-vm="kick">' + esc(t('goOn')) + '</button></p>' : '') +
        (GEN && GEN.live ? srcHTML() : '') +
        '<div class="vm-grid one-grid">' + ss.clips.map(function (c, i) { return tile2(c, i); }).join('') + '</div>' + (selIdx().length ? '<div class="one-all">' + barB() + '</div>' : '') : '');
    if (html === lastHTML && h.firstChild) { drawTiles(); return; }   /* nothing changed: no redraw */
    var sh0 = D.getElementById('vmShelfP'), sl = sh0 ? sh0.scrollLeft : -1;
    lastHTML = html; h.innerHTML = html; h.__sel = st.sel;
    var f = D.getElementById('vmFileP'); if (f) f.onchange = function () { addFiles(f.files); f.value = ''; };
    var shp = D.getElementById('vmShelfP'); if (shp && sl >= 0) shp.scrollLeft = sl;
    var lp = D.getElementById('oneLen'); if (lp) lp.onchange = function () { var ln = +lp.value; if (!ln || !st.sess) return; if (cutTo(st.sess.id, ln)) S.toast(t('lenDone', ln)); lastHTML = ''; refresh(); };
    drawTiles();
    if (ss) frames(true); if (JOBS.length) setTimeout(queue, 300);
  }
  /* ☰ > Texts and style: what the texts learn from, your style and topics, the title on screen and the look. One page. */
  function setOpen() {
    if (!S.dlg) return; var pls = S.lists ? S.lists() : [], ss = st.sess, aq = autoList(), an = Object.keys(autoIds()).length;
    var pl = function (id, name, n) { return '<button class="pill' + (st.pl === id ? ' acc' : '') + '" data-vm="pl" data-id="' + esc(id) + '" aria-pressed="' + (st.pl === id) + '">' + esc(name) + ' <small>' + esc(t('plN', n)) + '</small></button>'; };
    S.dlg('<div class="one-set"><h2>' + esc(t('setH')) + '</h2>' +
      '<div class="vm-row2"><span class="vm-l2">' + esc(t('setLearn')) + '</span></div><div class="vm-chips vm-plc">' + pl('', t('setAuto') + ': ' + (aq ? aq.name : t('autoSrc')), an) + pl('*', t('swAll'), (S.sw() || []).length) + pls.map(function (q) { return pl(q.id, q.name, (q.items || []).length); }).join('') + '</div>' +
      styleRow() +
      '<div class="vm-ttl"><span class="vm-l2">' + esc(t('ttl')) + '</span><input id="vmTtl" class="vm-ttlin" maxlength="80" autocomplete="off" enterkeyhint="done" placeholder="' + esc(t('ttlPh')) + '" aria-label="' + esc(t('ttl')) + '">' +
        '<div class="vm-ttlb"><button class="pill' + (st.title.on ? ' acc' : '') + '" data-vm="ttlon" aria-pressed="' + !!st.title.on + '">' + esc(st.title.on ? '✓ ' + t('ttlOn') : t('ttlOff')) + '</button>' +
        '<button class="pill" data-vm="ttlcol">' + esc((st.title.col || '#000000') === '#000000' ? '● ' + t('ttlCol') : '○ ' + t('ttlColW')) + '</button></div></div>' +
      '<div class="vm-row2"><span class="vm-l2">' + esc(t('setLook')) + '</span></div><div class="vm-chips vm-plc"><button class="pill" data-vm="alook">' + esc(ss && ss.clips[0] && ss.clips[0].look === 'box' ? t('box') : t('plain')) + '</button></div>' +
      (GEN && GEN.live ? '' : srcHTML()) +
      '<div class="btns pin"><button class="btn pri" data-vm="setx">' + esc(t('setDone')) + '</button></div></div>');
    var dl = D.getElementById('dlg'); if (dl && !dl.__vm) { dl.__vm = 1; dl.addEventListener('click', function (e) { var b = e.target.closest('[data-vm]'); if (!b || !dl.querySelector('.one-set')) return; onClick(e); if (b.dataset.vm !== 'setx' && b.dataset.vm !== 'sty' && dl.classList.contains('on') && dl.querySelector('.one-set')) setOpen(); }); }
    var ti = D.getElementById('vmTtl'); if (ti) { ti.value = st.title.text || ''; ti.oninput = function () { st.title.text = ti.value.slice(0, 80); keep(); drawTiles(); };
      ti.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); ti.blur(); } }; ti.onchange = function () { if (st.title.text.trim() && !st.title.on) { st.title.on = true; keep(); setOpen(); } lastHTML = ''; refresh(); }; }
    var sr = D.querySelector('#dlg details.vm-src'); if (sr) sr.ontoggle = function () { SRCO = sr.open; };
  }
  /* the AI chat, its own page (the small button beside ✨ New texts): type or speak, or paste your own text or style */
  var CHATP = null;
  function chatOpen() {
    if (!W.StudioChat || !StudioChat.place) return;
    if (!CHATP) { CHATP = D.createElement('section'); CHATP.id = 'oneChat'; CHATP.className = 'view one-chat'; CHATP.setAttribute('role', 'dialog'); CHATP.setAttribute('aria-modal', 'true');
      CHATP.innerHTML = '<div class="vtop"><button class="ib" data-vm="chatx" aria-label="' + esc(t('back')) + '">‹</button><span class="cnt">' + esc(t('chatB')) + '</span><span style="width:46px"></span></div>' +
        '<div class="vbody"><p class="note one-chow">' + esc(t('chatHow')) + '</p><div id="oneChatHost"></div><button class="btn one-see" data-vm="chatx">' + esc(t('chatSee')) + '</button></div>';
      CHATP.addEventListener('click', function (e) { if (e.target.closest('[data-vm]')) onClick(e); }); D.body.appendChild(CHATP); }
    StudioChat.place('clip', D.getElementById('oneChatHost'), CHAT);
    CHATP.classList.add('on'); D.body.style.overflow = 'hidden';
  }
  function chatClose() { if (CHATP) CHATP.classList.remove('on'); D.body.style.overflow = ''; lastHTML = ''; if (HOST && HOST.isConnected) mountPaint(); }
  /* ---------- one part: Save video, Save picture, Record, Edit ---------- */
  function partHTML() {
    var c = st.sess.clips[cur], n = st.sess.clips.length, has = !!String(c.text || '').trim(), mk = waiting1(cur) && !got(cur);
    return top((cur + 1) + ' / ' + n, 'close') + '<div class="vbody vm-eb vm-part"><div class="vm-stage" id="vmStage"><video id="vmV" playsinline muted loop autoplay src="' + esc(url(roll(st.sess.id))) + '"></video><canvas class="vm-pv" id="vmC" aria-hidden="true"></canvas></div>' +
      '<div id="ptBox">' + partActs() + '</div></div>' +
      '<div class="vnav"><button class="btn" data-vm="prev" aria-label="‹"' + (n < 2 ? ' disabled' : '') + '>‹</button><button class="btn vm-wide" data-vm="aione"' + (busy ? ' disabled' : '') + '>' + esc(busy ? t('writing') : t('pNew')) + '</button><button class="btn" data-vm="next" aria-label="›"' + (n < 2 ? ' disabled' : '') + '>›</button></div>';
  }
  var PIC = {v: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19h14"/></svg>', p: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="14" rx="2.5"/><circle cx="9" cy="10" r="1.6"/><path d="M4 17l5-4.5 3.5 3 3-2.5 4.5 4"/></svg>',
    r: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.6" fill="currentColor"/></svg>', e: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4"/></svg>'};
  function partActs() {
    var c = st.sess.clips[cur], has = !!String(c.text || '').trim(), dis = has ? '' : ' disabled';
    var b = function (k, ic, lbl, extra) { return '<button class="pt-b' + (extra || '') + '" data-vm="' + k + '" data-i="' + cur + '"' + (k === 'open' ? '' : dis) + '><span>' + ic + '</span><small>' + lbl + '</small></button>'; };
    return (st.aiNote ? '<p class="vm-note" role="status">' + esc(st.aiNote) + '</p>' : '') + (has ? '' : '<p class="note pt-no">' + esc(t('pNoText')) + '</p>') +
      '<div class="pt-acts">' + b('save1p', PIC.v, has ? save1Lab(cur).replace(/^⇩ /, '') : esc(t('pSaveV')), got(cur) ? ' ok' : '') + b('savepic', PIC.p, esc(t('pSaveP'))) + b('recpart', PIC.r, esc(t('pRec'))) + b('open', PIC.e, esc(t('pEdit'))) + '</div>' +
      (has ? '<p class="note pt-rs">' + esc(t('pRecS')) + '</p>' : '') +
      '<div class="pt-more">' + lkB('data-vm', 'data-i="' + cur + '"', c.text) + '<button class="pill pt-del" data-vm="rm" data-id="' + esc(st.sess.id) + '">' + esc(t('delRoll')) + '</button></div>';
  }
  function partWire() {
    var c = st.sess.clips[cur], v = D.getElementById('vmV'), stage = D.getElementById('vmStage'), cvp = D.getElementById('vmC'); if (!v || !cvp) return;
    var pv = function () { var r = stage.getBoundingClientRect(); if (!r.width) return; var dpr = Math.min(3, W.devicePixelRatio || 1), cw = Math.round(r.width * dpr), ch = Math.round(r.height * dpr);
      if (cvp.width !== cw || cvp.height !== ch) { cvp.width = cw; cvp.height = ch; } var x = cvp.getContext('2d'); x.clearRect(0, 0, cw, ch); if (c.text) drawText(x, c, cw, ch); else drawTitle(x, cw, ch); };
    el.__pv = pv; pv(); setTimeout(pv, 120);
    v.addEventListener('loadedmetadata', function () { v.currentTime = c.start; v.play().catch(function () { }); });
    v.addEventListener('timeupdate', function () { if (v.currentTime >= c.end || v.currentTime < c.start - 0.3) v.currentTime = c.start; });
    picReady(cur);
  }
  /* the part page follows what happens in the background (a video being made, a new text) without starting its video again */
  function partSync() { var bx = D.getElementById('ptBox'); if (!bx || !st.sess || !st.sess.clips[cur]) return; var hh = partActs(); if (bx.__h !== hh) { bx.__h = hh; bx.innerHTML = hh; } if (el && el.__pv) el.__pv();
    var nb = el && el.querySelector('.vnav [data-vm="aione"]'); if (nb) { nb.disabled = !!busy; nb.textContent = busy ? t('writing') : t('pNew'); } }
  function inPart() { return view === 'part' && el && el.classList.contains('on'); }
  /* Save picture (9 Dec 2026, Emmanuel: "save a picture based on the video frame ... the thumbnail is saved with the text, so they can
     just post that into the story"): the part's frame with its text, drawn by the same drawText() as the video, 1080x1920. It is made
     when the part opens, so the tap itself can open the phone's share sheet. */
  var PICB = null;
  function grab(r, at) { return new Promise(function (res, rej) { var v = D.createElement('video'), done = false; v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto'; v.src = url(r);
    v.onloadedmetadata = function () { v.currentTime = Math.min(at, Math.max(0, (v.duration || r.dur || 1) - 0.05)); };
    v.onseeked = function () { if (done) return; done = true; try { var c = D.createElement('canvas'); c.width = 1080; c.height = 1920; cover(c.getContext('2d'), v, 1080, 1920); res(c); } catch (e) { rej(e); } };
    v.onerror = function () { rej(new Error('video')); }; setTimeout(function () { if (!done) { done = true; rej(new Error('slow')); } }, 9000); }); }
  function picMake(i) { var ss = st.sess, c = ss && ss.clips[i], r = ss && roll(ss.id); if (!c || !r || !String(c.text || '').trim()) return Promise.reject(new Error('text'));
    var k = ss.id + ':' + i + ':' + ckey(c); if (PICB && PICB.k === k) return PICB.p;
    var p = grab(r, c.start + 0.2).then(function (cv) { drawText(cv.getContext('2d'), c, 1080, 1920); return new Promise(function (res, rej) { cv.toBlob(function (b) { b ? res(new File([b], 'lowispike-picture-' + (i + 1) + '.jpg', {type: 'image/jpeg'})) : rej(new Error('blob')); }, 'image/jpeg', 0.92); }); });
    PICB = {k: k, p: p}; p.catch(function () { if (PICB && PICB.k === k) PICB = null; }); return p; }
  function picReady(i) { picMake(i).catch(function () { }); }
  function savePic(i, b) {
    if (b) { b.disabled = true; var sm = b.querySelector('small'); if (sm) sm.textContent = t('picWait'); }
    return picMake(i).then(function (file) { return share([file], {shared: t('picShared'), dl: t('picDl'), fail: t('picFail')}); }).then(function (ok) { if (ok && st.sess && st.sess.clips[i] && W.StudioAcc && StudioAcc.win) StudioAcc.win(st.sess.clips[i].text, 'clip', st.sess.clips[i].pk); return ok; }, function () { S.toast(t('picFail')); return false; })
      .then(function (ok) { partSync(); var b2 = el && el.querySelector('[data-vm="savepic"]'); if (b2) { b2.disabled = false; var s2 = b2.querySelector('small'); if (s2) s2.textContent = t('pSaveP'); } return ok; });
  }
  /* Record (9 Dec 2026, Emmanuel: "the camera opens ... The hook stays, and the rest will be put into that notes thingy ... in a bullet
     point way ... they can kind of like freestyle"): the Spoken camera with this part's first line on screen and the rest as notes */
  function recPart(i) { var c = st.sess && st.sess.clips[i]; if (!c || !String(c.text || '').trim()) return false;
    if (!W.StudioSpoken || !StudioSpoken.record || !acc()) { S.toast(t('noCam')); return false; }
    var hn = hookNotes(c.text); close(); return StudioSpoken.record(acc(), {text: hn.hook, notes: hn.notes, pk: c.pk}); }
  /* one change for every part of this B-roll (size, place, look), kept inside the safe zone and remembered for new parts */
  /* 25 Nov 2026: your style (core message) as one row you swipe sideways: tap one to use it, tap it again to change it, ＋ to add one.
     Styles belong to the account you are on, so each account writes in its own voice. */
  function styleRow() {
    var A = W.StudioAcc && StudioAcc.styles ? StudioAcc.styles() : null; if (!A) return '';
    return '<div class="vm-row2"><span class="vm-l2">' + esc(t('myStyle')) + '</span></div><div class="vm-chips vm-plc">' +
      A.list.map(function (x) { return '<button class="pill' + (x.id === A.sel ? ' acc' : '') + '" data-vm="sty" data-id="' + esc(x.id) + '" aria-pressed="' + (x.id === A.sel) + '" title="' + esc(x.text.slice(0, 200)) + '">' + (x.id === A.sel ? '✓ ' : '') + esc(x.name) + '</button>'; }).join('') +
      '<button class="pill" data-vm="sty" data-id="">' + esc(t('newStyle')) + '</button></div>' + (StudioAcc.pocketRow ? StudioAcc.pocketRow('data-vm') : '');   /* 9 Dec 2026: no Point of view row; with examples every text keeps its example's point of view */
  }
  function styleDlg(x) {
    if (!S.dlg) return; x = x || {id: '', name: '', text: ''};
    S.dlg('<h2>' + esc(t('myStyle')) + '</h2><input id="vmStN" class="vm-tx" style="min-height:0" maxlength="40" placeholder="' + esc(t('styleName')) + '" value="' + esc(x.name) + '">' +
      '<textarea id="vmStT" class="vm-tx" rows="7" placeholder="' + esc(t('stylePh')) + '">' + esc(x.text) + '</textarea>' + (StudioAcc.pocketField ? StudioAcc.pocketField('vmStP', x) : '') +
      '<div class="vm-acts vm-st-acts"><button class="btn pri" id="vmStS">' + esc(t('saveStyle')) + '</button>' + (x.id ? '<button class="btn" id="vmStD">' + esc(t('delStyle')) + '</button>' : '') + '</div>');
    var g = function (id) { return D.getElementById(id); };
    if (g('vmStS')) g('vmStS').onclick = function () { StudioAcc.styleSave({id: x.id, name: g('vmStN').value, text: g('vmStT').value, pockets: g('vmStP') ? g('vmStP').value : undefined}); S.dlgClose(); S.toast('✓'); refresh(); };
    if (g('vmStD')) g('vmStD').onclick = function () { if (!confirm(t('delStyle') + '?')) return; StudioAcc.styleDel(x.id); S.dlgClose(); refresh(); };
    setTimeout(function () { var e = g(x.id ? 'vmStT' : 'vmStN'); if (e) e.focus(); }, 60);
  }
  function allSet(fn) { if (!st.sess) return; st.sess.clips.forEach(function (c) { fn(c); clampClip(c); }); var n = st.sess.clips.length || 1;
    st.pref.x = Math.round(st.sess.clips.reduce(function (m, c) { return m + c.x; }, 0) / n * 1000) / 1000; st.pref.y = Math.round(st.sess.clips.reduce(function (m, c) { return m + c.y; }, 0) / n * 1000) / 1000; }
  function storeLine() { try { if (navigator.storage && navigator.storage.estimate) navigator.storage.estimate().then(function (e) { if (!e || e.usage == null) return; var m = t('used', Math.round(e.usage / 1048576)); if (m === MB) return; MB = m; var x = D.getElementById('vmStore'); if (x) x.textContent = t('storeN', rolls.length) + ' · ' + MB; lastHTML = ''; }); } catch (e) { } }
  var FRK = {};   /* thumbnails by start second, for the Used folder */
  function dShort(ts) { try { return new Date(ts).toLocaleDateString(['en-GB', 'de-DE', 'es-ES'][I] || 'en-GB', {day: 'numeric', month: 'short'}); } catch (e) { return ''; } }
  function cdFocusIn(sh) { var mid = sh.getBoundingClientRect().left + sh.clientWidth / 2; sh.querySelectorAll('.vm-cd').forEach(function (c) { var r = c.getBoundingClientRect(), d = Math.abs(r.left + r.width / 2 - mid); c.style.setProperty('--k', Math.max(0, 1 - d / (sh.clientWidth * 0.6)).toFixed(3)); }); }
  /* ---------- For You (29 Nov 2026) ----------
     Emmanuel: "a button ... that turns the view of all the B-rolls ... almost like I'm scrolling through my own TikTok For You page ...
     click on like, or I can favorite something for me to post later ... or ... the button that rewrites the text ... My own B-rolls
     become my For You page ... But I also want the Instagram profile button": ▦ Profile is the grid below, ▶ For You opens the parts
     full screen, one under the other, swipe up for the next (snap), the part plays with its text and the title on screen exactly as
     it will be saved. On the right like on TikTok: ❤ Keep (the same tick that Make & save uses), ↻ New text, ✎ Edit. A double tap
     keeps it too. The heart counter at the bottom goes back to the profile, where Make & save is. */
  var FEED = null;
  function feedOpen(start) {
    if (!st.sess || !roll(st.sess.id) || FEED) return;
    var ss = st.sess, ov = D.createElement('div'); ov.className = 'vm-feed'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', t('vFeed'));
    ov.innerHTML = '<div class="vf-list">' + ss.clips.map(function (c, i) {
      return '<section class="vf-s" data-i="' + i + '"><div class="vf-fr"><canvas class="vf-pic" width="540" height="960"></canvas><canvas class="vf-txt" width="540" height="960"></canvas></div>' +
        '<div class="vf-side"><button class="vf-b vf-save" data-vf="save" data-i="' + i + '" aria-label="' + esc(t('saveVid')) + '"><span>⇩</span><small>' + esc(t('saveVid')) + '</small></button>' +
        '<button class="vf-b vf-like" data-vf="like" data-i="' + i + '" aria-label="' + esc(t('vfLike')) + '"><span>❤</span><small>' + esc(t('vfLike')) + '</small></button>' +
        '<button class="vf-b" data-vf="re" data-i="' + i + '" aria-label="' + esc(t('vfNew')) + '"><span>↻</span><small>' + esc(t('vfNew')) + '</small></button>' +
        '<button class="vf-b" data-vf="edit" data-i="' + i + '" aria-label="' + esc(t('vfEdit')) + '"><span>✎</span><small>' + esc(t('vfEdit')) + '</small></button>' +
        /* 30 Nov 2026, night (Emmanuel: "I should be able to save each video individually on the FYP view"); 2 Dec: on top, like Spoken */
        '</div>' +
        '<div class="vf-meta"><b>' + fmt(c.sec) + '</b> · ' + (mixOn() ? esc(T.ST[c.style] ? T.ST[c.style][I] : c.style || '') : esc(t('povOne'))) + '<i class="vf-st"></i></div></section>';
    }).join('') + '</div><button class="vf-x" data-vf="x" aria-label="' + esc(t('back')) + '">‹</button><div class="vf-n" aria-live="polite"></div>' +
      '<button class="vf-go" data-vf="x"></button><p class="vf-snd">🔇 ' + esc(t('vfSound')) + '</p>';
    D.body.appendChild(ov); D.documentElement.classList.add('vm-feed-on');
    var v = D.createElement('video'); v.className = 'vf-v'; v.playsInline = true; v.setAttribute('playsinline', ''); v.muted = true; v.loop = false; v.preload = 'auto'; v.src = url(roll(ss.id));
    FEED = {ov: ov, v: v, cur: -1, ss: ss, io: null, last: 0};
    v.addEventListener('timeupdate', function () { var c = FEED && FEED.ss.clips[FEED.cur]; if (c && (v.currentTime >= c.end || v.currentTime < c.start - 0.3)) v.currentTime = c.start; });
    var list = ov.querySelector('.vf-list');
    try { FEED.io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting && e.intersectionRatio > 0.6) feedPlay(+e.target.dataset.i); }); }, {root: list, threshold: [0.6]}); ov.querySelectorAll('.vf-s').forEach(function (x) { FEED.io.observe(x); }); } catch (e) { }
    ov.addEventListener('click', function (e) {
      var b = e.target.closest('[data-vf]');
      if (!b) { if (e.target.closest('.vf-fr')) { var now = Date.now(); if (now - FEED.last < 320) { feedLike(FEED.cur, true); FEED.last = 0; return; } FEED.last = now; v.muted = !v.muted; ov.classList.add('snd'); if (!v.muted) v.play().catch(function () { }); } return; }
      var k = b.dataset.vf, i = +b.dataset.i;
      if (k === 'x') return feedClose();
      if (k === 'like') return feedLike(i);
      if (k === 're') { if (busy) return; JOBS = JOBS.filter(function (j) { return !(j.r === ss.id && j.i === i); }); b.classList.add('spin'); return write([ss.clips[i]]); }
      if (k === 'save') return saveOne(i).then(function () { feedPaint(); });
      if (k === 'edit') { feedClose(); fromProf = true; cur = i; page(); el.classList.add('on'); D.body.style.overflow = 'hidden'; view = 'edit'; paint(); }
    });
    ov.addEventListener('keydown', function (e) { if (e.key === 'Escape') feedClose(); });
    feedPaint(); frames(true);
    var s0 = ov.querySelector('.vf-s[data-i="' + (start || 0) + '"]'); if (s0) list.scrollTop = s0.offsetTop;
    feedPlay(start || 0);
    try { ov.querySelector('.vf-x').focus({preventScroll: true}); } catch (e) { }
  }
  function feedLike(i, only) {
    if (!SELSET) { SELSET = {}; selIdx0().forEach(function (x) { SELSET[x] = 1; }); }
    if (SELSET[i] && only) { feedHeart(i); return; }
    if (SELSET[i]) delete SELSET[i]; else SELSET[i] = 1;
    feedHeart(i); refreshMain(); feedPaint();
  }
  function feedHeart(i) { var b = FEED && FEED.ov.querySelector('.vf-like[data-i="' + i + '"]'); if (!b) return; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }
  function feedPlay(i) {
    if (!FEED || FEED.cur === i) return; var c = FEED.ss.clips[i], s0 = FEED.ov.querySelector('.vf-s[data-i="' + i + '"]'); if (!c || !s0) return;
    FEED.cur = i; var fr = s0.querySelector('.vf-fr'); fr.insertBefore(FEED.v, fr.querySelector('.vf-txt'));
    FEED.ov.querySelectorAll('.vf-s').forEach(function (x) { x.classList.toggle('on', +x.dataset.i === i); });
    try { FEED.v.currentTime = c.start; } catch (e) { } FEED.v.play().catch(function () { });
    FEED.ov.querySelector('.vf-n').textContent = (i + 1) + ' / ' + FEED.ss.clips.length;
  }
  /* every slide: the B-roll picture (until the video plays there) and, on top, the text and title exactly as drawText saves them */
  function feedPaint() {
    if (!FEED || !FEED.ov.isConnected) { FEED = null; return; }
    var ss = FEED.ss, sel = selIdx(), on = {}; sel.forEach(function (i) { on[i] = 1; });
    FEED.ov.querySelectorAll('.vf-s').forEach(function (sc) {
      var i = +sc.dataset.i, c = ss.clips[i]; if (!c) return;
      var pic = sc.querySelector('.vf-pic'), tx = sc.querySelector('.vf-txt'), px = pic.getContext('2d'), xx = tx.getContext('2d');
      var src = FR[i]; if (src) { var im = IMGS[src]; if (!im) { im = IMGS[src] = new Image(); im.onload = feedPaint; im.src = src; } if (im.complete && im.naturalWidth) px.drawImage(im, 0, 0, pic.width, pic.height); }
      xx.clearRect(0, 0, tx.width, tx.height); if (c.text) drawText(xx, c, tx.width, tx.height); else drawTitle(xx, tx.width, tx.height);
      var lb = sc.querySelector('.vf-like'); lb.classList.toggle('on', !!on[i]); lb.setAttribute('aria-pressed', !!on[i]);
      var re = sc.querySelector('[data-vf="re"]'); re.disabled = busy; if (!busy) re.classList.remove('spin');
      sc.querySelector('.vf-st').textContent = isUsed(c) ? ' · ' + t('saved') : got(i) ? ' · ' + t('made') : '';
      var sv = sc.querySelector('.vf-save'); if (sv) { var mk1 = !got(i) && waiting1(i); sv.classList.toggle('wait', mk1); sv.disabled = !String(c.text || '').trim(); sv.querySelector('small').innerHTML = got(i) || !mk1 ? esc(isUsed(c) && !got(i) ? t('saveVid') + ' ✓' : t('saveVid')) : esc(t('vfMaking')) + (qRun && qNow === i && qRoll === ss.id ? ' <span data-pc>' + qPc + '%</span>' : ''); }
    });
    var n = sel.length, go = FEED.ov.querySelector('.vf-go'); go.textContent = n ? t('vfDone', n) : t('vfNone'); go.classList.toggle('on', !!n);
  }
  function feedClose() {
    if (!FEED) return; var f = FEED; FEED = null; try { f.io && f.io.disconnect(); } catch (e) { } try { f.v.pause(); f.v.removeAttribute('src'); f.v.load(); } catch (e) { }
    f.ov.remove(); D.documentElement.classList.remove('vm-feed-on'); lastHTML = ''; mountPaint();   /* the page underneath never moved: you are back where you were */
  }
  /* ---------- the chat (10 Dec 2026): what this screen does when asked ---------- */
  function rollNo(id) { for (var i = 0; i < rolls.length; i++) if (rolls[i].id === id) return i + 1; return 0; }
  function cutsOf(id) { var r = roll(id); if (r && (!st.cuts[id] || !st.cuts[id].length)) st.cuts[id] = plan(r.dur, {lens: [st.len]}).map(dress); return st.cuts[id] || []; }
  var CHAT = {
    ctx: function () { var Y = W.StudioAcc && StudioAcc.styles ? StudioAcc.styles() : {list: []};
      return {kind: 'clip', lists: (S.lists ? S.lists() : []).map(function (q) { return {id: q.id, name: q.name}; }), styles: (Y.list || []).map(function (x) { return {id: x.id, name: x.name}; })}; },
    run: chatRun,
    hello: function () { return LOADED && !rolls.length && !ADDING ? W.StudioChat.t('helloNoRoll') : ''; },
    /* no video yet: the one ready-made ask is the first step itself (it opens the phone's video picker, like the ＋ card below) */
    tips: function () { return LOADED && !rolls.length && !ADDING ? [['add', '＋ ' + t('add'), 1]] : null; },
    tip: function (k) { if (k !== 'add') return false; var f = D.getElementById('vmFileP'); if (f) f.click(); return true; },
    paste: 'remix'   /* a pasted text with no ask: one video word for word, the others remixes (no question) */
  };
  /* one understood ask (StudioChat.core.parse), done in this order: which B-rolls, the cut, what it learns from / style / language, the
     remote, then the text (yours as it is, a remix of it, or new ones). Answers with what really happened and a way back (Undo). */
  function chatRun(it) {
    var C = W.StudioChat, c = C.t, lines = [], touched = false;
    if (!rolls.length) return Promise.resolve({lines: [c('noRolls')]});
    if (busy) return Promise.resolve({lines: [c('busy')]});
    var before = {cuts: JSON.stringify(st.cuts), sel: st.sel, pl: st.pl, lang: st.lang, pref: JSON.stringify(st.pref), sty: W.StudioAcc && StudioAcc.styles ? StudioAcc.styles().sel : ''};
    var undo = function () {
      try { st.cuts = JSON.parse(before.cuts); st.pref = JSON.parse(before.pref); } catch (e) { }
      st.pl = before.pl; st.lang = before.lang;
      if (before.sty && W.StudioAcc && StudioAcc.styleUse && StudioAcc.styles().sel !== before.sty) StudioAcc.styleUse(before.sty);
      JOBS = []; SELSET = null; FR = []; st.sess = null; if (!useRoll(roll(before.sel) ? before.sel : st.sel)) keep();
      lastHTML = ''; refresh();
    };
    /* which B-rolls */
    var ids = [], picked = false;
    if (it.rolls === 'all') ids = rolls.map(function (r) { return r.id; });
    else if (Array.isArray(it.rolls)) {
      it.rolls.forEach(function (n) { var r = n === -1 ? rolls[rolls.length - 1] : rolls[n - 1]; if (r) { if (ids.indexOf(r.id) < 0) ids.push(r.id); } else lines.push(c('noRoll', {n: n, m: rolls.length})); });
      if (!ids.length) return Promise.resolve({lines: lines});
    } else if (it.rollsN) ids = rolls.slice(0, it.rollsN).map(function (r) { return r.id; });
    else if (it.pick || it.dur) {
      if (it.dur) { var near = rolls.filter(function (r) { return Math.abs(r.dur - it.dur) <= it.dur * 0.35; }).sort(function (a, b) { return Math.abs(a.dur - it.dur) - Math.abs(b.dur - it.dur); }); if (near.length) ids = [near[0].id]; }
      if (!ids.length && it.pick) { var pool = rolls.filter(function (r) { return rolls.length === 1 || r.id !== st.sel; }), few = Math.min.apply(null, pool.map(function (r) { return usedOf(r.id).length; }));
        pool = pool.filter(function (r) { return usedOf(r.id).length === few; }); ids = [pool[Math.floor(Math.random() * pool.length)].id]; picked = true; }
      if (!ids.length) ids = [roll(st.sel) ? st.sel : rolls[0].id];
    } else ids = [roll(st.sel) ? st.sel : rolls[0].id];
    if (ids.indexOf(st.sel) < 0 || !st.sess || st.sess.id !== st.sel) { useRoll(ids[0]); FR = []; touched = true; if (ids.length === 1 && (picked || !it.cut)) lines.push(c(picked ? 'rPick' : 'rSel', {n: rollNo(ids[0])})); }
    /* whole, or cut into other seconds */
    var lost = false;
    if (it.cut) ids.forEach(function (id) {
      var r = roll(id), n = rollNo(id), had = (st.cuts[id] || []).some(function (x) { return x.text; }), nx = recut(id, it.cut.mixed ? null : it.cut);
      if (!nx) { lines.push(c('rShort', {n: n, t: fmt(r.dur)})); return; } touched = true; if (had) lost = true;
      if (it.cut.whole) lines.push(r.dur > WHOLE + 0.5 ? c('rWholeCut', {n: n, d: fmt(r.dur), t: fmt(WHOLE)}) : c('rWhole', {n: n, t: fmt(nx[0].end)}));
      else if (it.cut.mixed) lines.push(c('rMixed', {n: n, k: nx.length}));
      else lines.push(nx.length === 1 ? c('rCut1', {n: n, s: nx[0].sec}) : c('rCut', {n: n, k: nx.length, s: it.cut.lens.join(' · ')}));
    });
    if (lost) lines.push(c('rCutLost'));
    /* what it learns from, the style, the language */
    if (it.list !== undefined) { st.pl = it.list; touched = true; var sn = srcName(); lines.push(it.list === '*' ? c('rSwipe', {n: sn.n}) : it.list === '' ? c('rInspo', {n: sn.n}) : c('rList', {s: sn.name, n: sn.n})); }
    if (it.style && W.StudioAcc && StudioAcc.styleUse) { StudioAcc.styleUse(it.style); touched = true; lines.push(c('rStyle', {s: it.styleName || ''})); }
    if (it.lang) { st.lang = it.lang; touched = true; lines.push(c('rLang', {s: C.langName(it.lang)})); }
    /* the remote, by words (two steps of the joystick at a time) */
    if (st.sess && (it.size || it.sizeTo)) { var nz = Math.max(14, Math.min(40, it.sizeTo || (((st.sess.clips[0] && st.sess.clips[0].size) || st.pref.size) + it.size))); allSet(function (x) { x.size = nz; }); st.pref.size = nz; touched = true; lines.push(c('rSize', {n: nz})); }
    if (st.sess && it.center) { allSet(function (x) { x.x = 0.5; x.y = (SAFE.t + SAFE.b) / 2; }); touched = true; lines.push(c('rCenter')); }
    else if (st.sess && it.move) { allSet(function (x) { x.x += it.move.dx * 0.06; x.y += it.move.dy * 0.05; }); touched = true; lines.push(c('rMove')); }
    if (st.sess && it.look) { allSet(function (x) { x.look = it.look; }); st.pref.look = it.look; touched = true; lines.push(c('rLook', {s: t(it.look === 'box' ? 'box' : 'plain')})); }
    keep(); drawTiles(); lastHTML = ''; refresh();
    var end = function () { if (it.make) lines.push(chatMake() ? c('rMake') : c('rNoText')); return {lines: lines, undo: touched ? undo : null}; };
    /* your own text, exactly as you wrote it: on every part of the B-rolls you named (this one, if you named none), or on the part you named */
    if (it.mode === 'use' && it.paste) {
      var txt = String(it.paste).trim().slice(0, 600), n = 0;
      ids.forEach(function (id, k) {
        var cs = cutsOf(id), idx = Array.isArray(it.where) ? (k ? [] : it.where.map(function (q) { return q - 1; }).filter(function (q) { return cs[q]; })) : it.where === 'one' ? (k ? [] : [Math.max(0, cs.findIndex(function (x) { return !x.text; }))]) : cs.map(function (_x, q) { return q; });
        idx.forEach(function (q) { var x = cs[q]; if (!x) return; if (x.text && x.text !== txt) seen(x.text); x.text = txt; delete x.orig; delete x.pk; clampClip(x); if (MADE[id]) delete MADE[id][q]; n++; });
        JOBS = JOBS.filter(function (j) { return !(j.r === id && idx.indexOf(j.i) >= 0); });
      });
      if (!n) return Promise.resolve(end());
      touched = true; accSave(); keep(); drawTiles(); lastHTML = ''; refresh();
      lines.push(n === 1 ? c('rPut1') : c('rPut', {n: n})); if (!it.make) lines.push(c('rNext'));
      return Promise.resolve(end());
    }
    /* new texts, or new versions of the text you pasted (in its language); one B-roll after the other */
    if (it.mode === 'write' || it.mode === 'remix') {
      var rmx = it.mode === 'remix' && !!it.paste, lg = rmx ? (C.core.langOf(it.paste) || st.lang) : st.lang;
      var wish = rmx ? {mode: 'remix', paste: String(it.paste).slice(0, 1200), say: it.wish || '', lang: lg, sec: C.core.secFor(it.paste)} : {mode: 'write', say: it.wish || '', lang: lg};
      var total = {made: 0, want: 0, err: ''}, left = it.count || 0, back = st.sel, word = rmx && !Array.isArray(it.where);   /* 9 Dec 2026 (Emmanuel: "one video always has to be the word for word thing ... and the rest of them remixes") */
      var one = function (k) {
        if (k >= ids.length || total.err || (it.count && left <= 0)) return Promise.resolve();
        var id = ids[k]; if (st.sel !== id || !st.sess || st.sess.id !== id) { useRoll(id); FR = []; }
        var cs = st.sess.clips, all = cs.map(function (_x, i) { return i; }), ix;
        if (Array.isArray(it.where)) ix = k ? [] : it.where.map(function (q) { return q - 1; }).filter(function (q) { return cs[q]; });
        else if (id === back && SELSET && !it.count && ids.length === 1) ix = selIdx();
        else { ix = all.filter(function (i) { return !isUsed(cs[i]); }); if (!ix.length) ix = all; }
        if (it.where === 'one') ix = ix.slice(0, 1);
        if (it.count) { ix = ix.slice(0, left); left -= ix.length; }
        ix = ix.slice(0, 24); if (!ix.length) return one(k + 1);
        if (word) { word = false; var wc = cs[ix[0]], wt = String(it.paste).trim().slice(0, 600); if (wc.text && wc.text !== wt) seen(wc.text); wc.text = wt; delete wc.orig; delete wc.pk; clampClip(wc); if (MADE[id]) delete MADE[id][ix[0]]; JOBS = JOBS.filter(function (j) { return !(j.r === id && j.i === ix[0]); }); ix = ix.slice(1); touched = true; lines.push(c('rWord')); keep(); drawTiles(); if (!ix.length) return one(k + 1); }
        JOBS = JOBS.filter(function (j) { return !(j.r === id && ix.indexOf(j.i) >= 0); });
        WISH = wish; touched = true;
        return write(ix.map(function (i) { return cs[i]; })).then(function (w) { WISH = null; total.made += w.made; total.want += w.want; total.err = w.err; }, function (e) { WISH = null; total.err = String(e && e.message || e || 'x'); }).then(function () { return one(k + 1); });
      };
      return one(0).then(function () {
        if (ids.length > 1 && roll(back) && st.sel !== back) { useRoll(back); FR = []; lastHTML = ''; refresh(); }
        var why = /^(members_only|sign_in)$/.test(total.err) ? t('aiMember') : st.aiNote || c('rStop');   /* 9 Dec 2026: after "Not now" on the member sheet the chat itself says why, in plain words, and what still works */
        if (total.err && !total.made) lines.push(why);
        else if (!total.made) lines.push(c('rNone'));
        else {
          lines.push(rmx ? (total.made === 1 ? c('rRemixed1', {s: C.langName(lg)}) : c('rRemixed', {n: total.made, s: C.langName(lg)})) : (total.made === 1 ? c('rWrote1') : c('rWrote', {n: total.made})));
          if (total.made < total.want) lines.push(c('rFew', {m: total.want - total.made}));
          if (total.err) lines.push(why); if (!it.make) lines.push(c('rNext'));
        }
        return end();
      });
    }
    return Promise.resolve(end());
  }
  /* 🎬 for every part of this B-roll that has a text and no video yet (the same as the button) */
  function chatMake() {
    if (!st.sess || !canMake()) return false; var mi = st.sess.clips.map(function (_c, i) { return i; }).filter(function (i) { return st.sess.clips[i].text && !got(i); }); if (!mi.length) return false;
    mi.forEach(function (i) { if (!JOBS.some(function (j) { return j.r === st.sess.id && j.i === i; })) JOBS.push({r: st.sess.id, i: i}); });
    qErr = 0; CRASHED = false; TAPPED = true; unlock(); setTimeout(queue, 60); refresh(); return true;
  }
  function mount(host) {
    HOST = host; lastHTML = ''; if (!host.__vm) { host.__vm = 1; host.addEventListener('click', function (e) { var b = e.target.closest('[data-vm]'); if (!b) return;
      if (b.dataset.vm === 'popen') { fromProf = true; cur = +b.dataset.i; page(); el.classList.add('on'); D.body.style.overflow = 'hidden'; view = 'part'; paint(); return; }
      onClick(e); }); }
    mountPaint(); loadRolls().then(mountPaint, mountPaint);
  }
  /* Home's Record bubble (studio/#rec): the first part with a text that was not saved yet */
  function recNext() { if (!LOADED) { loadRolls().then(function () { if (HOST && HOST.isConnected) mountPaint(); if (LOADED) recNext(); }); return true; }   /* 9 Dec 2026: from Home the B-rolls are not read from the phone yet */
    if (!st.sess) return false; var cs = st.sess.clips, i = -1; cs.forEach(function (c, k) { if (i < 0 && c.text && !isUsed(c)) i = k; }); if (i < 0) cs.forEach(function (c, k) { if (i < 0 && c.text) i = k; }); return i >= 0 ? recPart(i) : false; }
  function open() { fromProf = false; page(); view = 'home'; loadRolls().then(paint, paint); paint(); el.classList.add('on'); D.body.style.overflow = 'hidden'; }
  function close() { micStop(); if (el) el.classList.remove('on'); D.body.style.overflow = ''; view = 'home'; if (HOST && HOST.isConnected) mountPaint(); }
  W.StudioVM = {open: open, close: close, mount: mount, settings: setOpen, chat: chatOpen, recNext: recNext, label: function () { return t('btn'); }, core: core, _T: T};
})(window, document);
