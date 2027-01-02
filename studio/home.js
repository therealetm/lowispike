/* studio/home.js (10 Dec 2026, owner message 13: "one interface ... sleek like the Workout Lab or the Sleep page ... a live window that
   shows what it's doing ... generating replaces the texts on the B-roll parts ... the companion never falls asleep in the camera").
   The Studio's one screen and its pages, in the design of the Sleep page and the Workout Lab (lowi-design.css, the Studio's gold):
   - main: the account (hero), On-screen text | Talking, which video, how long each part is, the Live window (studio/live.js), the
     parts (drawn by the same canvas code as the saved video, studio/video-machine.js), Save all, the rows, and a dock at the bottom
     with the one field (a wish, a pasted viral text or a question) and the one gold button;
   - pages (studio/pages.js, each with the round Back): Part, About you, Accounts, Your texts, This B-roll, Recordings, AI pictures,
     Knowledge (studio/knowledge.js); Swipe file and Agent file come from studio/index.html, Members from member.js.
   Write replaces the texts of every part of the shown B-roll (saved ones too); only a ♥ like is taste, a save is not. */
(function (W, D) {
  'use strict';
  var S = W.STUDIO; if (!S || W.StudioHome) return;
  var C = W.StudioLiveCore, P = W.StudioPages, LV = W.StudioLive;
  var L = S.L, I = {en: 0, de: 1, es: 2}[L] || 0, esc = S.esc;
  var T = {
    title: ['Studio', 'Studio', 'Studio'],
    camGo: ['Open the camera', 'Kamera öffnen', 'Abrir la cámara'],
    wCam: ['Camera', 'Kamera', 'Cámara'], wOpen: ['Open', 'Öffnen', 'Abrir'], wStart: ['Start', 'Starten', 'Empezar'], wUpload: ['Upload a video', 'Video hochladen', 'Subir un vídeo'],
    wVideos: ['{n} videos', '{n} Videos', '{n} vídeos'], wTexts: ['{n} texts', '{n} Texte', '{n} textos'], wViews: ['{n} views', '{n} Aufrufe', '{n} vistas'], mCamS: ['Film a photo, a B-roll or yourself talking', 'Film ein Foto, ein B-Roll oder dich beim Sprechen', 'Graba una foto, un B-roll o a ti hablando'],
    mText: ['Text on a video', 'Text auf ein Video', 'Texto sobre un vídeo'], mTextS: ['Upload a clip. Your AI writes a text on every part.', 'Lade einen Clip hoch. Deine KI schreibt auf jeden Teil einen Text.', 'Sube un clip. Tu IA escribe un texto en cada parte.'],
    mTalk: ['Talking', 'Sprechen', 'Hablando'], mTalkS: ['Your AI writes what you say to the camera', 'Deine KI schreibt, was du in die Kamera sagst', 'Tu IA escribe lo que dices a la cámara'],
    segA: ['On-screen text', 'Text im Bild', 'Texto en pantalla'], segB: ['Talking', 'Sprechen', 'Hablando'], segAria: ['What you make', 'Was du machst', 'Qué haces'],
    whichV: ['Which video?', 'Welches Video?', '¿Qué vídeo?'], addAria: ['Add a B-roll video', 'B-Roll-Video hinzufügen', 'Añadir un vídeo B-roll'],
    lenQ: ['How long is each part?', 'Wie lang ist jeder Teil?', '¿Cuánto dura cada parte?'], secU: ['seconds', 'Sekunden', 'segundos'], lenNow: ['now {s} s', 'jetzt {s} s', 'ahora {s} s'],
    grid: ['Your {n} parts', 'Deine {n} Teile', 'Tus {n} partes'], moreB: ['B-roll options', 'B-Roll-Optionen', 'Opciones del B-roll'], emptyTile: ['No text yet', 'Noch kein Text', 'Aún sin texto'],
    howMany: ['How many texts?', 'Wie viele Texte?', '¿Cuántos textos?'], readTalk: ['Read, then talk', 'Lies, dann sprich', 'Lee y luego habla'],
    talkEmpty: ['No texts to say yet. Tap the big button below and the AI writes them.', 'Noch keine Texte zum Sprechen. Tippe unten auf den großen Knopf, dann schreibt die KI sie.', 'Aún no hay textos para decir. Toca el botón grande de abajo y la IA los escribe.'],
    heroStat: ['{n} parts · {l} liked', '{n} Teile · {l} gemocht', '{n} partes · {l} te gustan'], heroTalk: ['{n} texts · {l} liked', '{n} Texte · {l} gemocht', '{n} textos · {l} te gustan'],
    followers: ['{n} followers', '{n} Follower', '{n} seguidores'], noHandle: ['Tap your picture to add your TikTok', 'Tippe auf dein Bild und füg dein TikTok hinzu', 'Toca tu foto para añadir tu TikTok'],
    emptyT: ['Add a video to write on', 'Füg ein Video hinzu, auf das geschrieben wird', 'Añade un vídeo para escribir encima'],
    emptyS: ['Upload a calm video, 10 to 60 seconds. It is cut into parts and each part gets a text.', 'Lade ein ruhiges Video hoch, 10 bis 60 Sekunden. Es wird in Teile geschnitten und jeder Teil bekommt einen Text.', 'Sube un vídeo tranquilo, de 10 a 60 segundos. Se corta en partes y cada parte recibe un texto.'],
    field: ['Optional: a topic, or paste a viral text', 'Optional: ein Thema oder ein viraler Text', 'Opcional: un tema o pega un texto viral'], fieldS: ['A topic, or a viral text', 'Thema oder viraler Text', 'Un tema o un texto viral'],
    mic: ['Speak', 'Sprechen', 'Hablar'], clear: ['Clear', 'Leeren', 'Borrar'],
    note: ['AI writes these from your Swipe file. Read them before you post.', 'Die KI schreibt sie aus deiner Swipe-Datei. Lies sie, bevor du postest.', 'La IA los escribe a partir de tu archivo de swipe. Léelos antes de publicar.'],
    saveAll: ['Save all {n} videos', 'Alle {n} Videos sichern', 'Guardar los {n} vídeos'], making: ['Making {k} of {n}…', 'Mache {k} von {n}…', 'Creando {k} de {n}…'], share: ['Save {n} to your phone', '{n} aufs Handy sichern', 'Guardar {n} en tu móvil'],
    adding: ['Reading the video…', 'Lese das Video…', 'Leyendo el vídeo…'],
    partT: ['Part {k} · {s} s', 'Teil {k} · {s} s', 'Parte {k} · {s} s'], partA: ['Part {k}', 'Teil {k}', 'Parte {k}'],
    prevP: ['Previous part', 'Vorheriger Teil', 'Parte anterior'], nextP: ['Next part', 'Nächster Teil', 'Parte siguiente'],
    textPh: ['Tap to change the text', 'Tippen, um den Text zu ändern', 'Toca para cambiar el texto'],
    like: ['Like', 'Gefällt mir', 'Me gusta'], newT: ['New text', 'Neuer Text', 'Texto nuevo'], save: ['Save', 'Sichern', 'Guardar'],
    why: ['Why this text', 'Warum dieser Text', 'Por qué este texto'],
    whyBody: ['Structure from {who} ({views} views): {pattern}{beats}. The point: {p}.', 'Aufbau von {who} ({views} Aufrufe): {pattern}{beats}. Die Pointe: {p}.', 'Estructura de {who} ({views} vistas): {pattern}{beats}. El mensaje: {p}.'],
    whyEd: ['Editor: sense {a} · punchline {b} · niche {c}', 'Lektor: Sinn {a} · Pointe {b} · Nische {c}', 'Editor: sentido {a} · remate {b} · nicho {c}'],
    look: ['Look', 'Aussehen', 'Estilo'], plain: ['Plain', 'Schlicht', 'Simple'], box: ['Box', 'Kasten', 'Caja'], smaller: ['Smaller text', 'Kleinere Schrift', 'Texto más pequeño'], bigger: ['Bigger text', 'Größere Schrift', 'Texto más grande'],
    topLine: ['Line on top', 'Zeile oben', 'Línea arriba'], topNone: ['Write it in About you', 'Schreib sie unter Über dich', 'Escríbela en Sobre ti'], on: ['On', 'An', 'Sí'], off: ['Off', 'Aus', 'No'],
    lookNote: ['Drag the text to move it. Size and look count for every part.', 'Zieh den Text, um ihn zu verschieben. Größe und Look gelten für jeden Teil.', 'Arrastra el texto para moverlo. El tamaño y el estilo valen para todas las partes.'],
    recSay: ['Record yourself saying it', 'Nimm dich auf, wie du es sagst', 'Grábate diciéndolo'], record: ['Record', 'Aufnehmen', 'Grabar'],
    rAbout: ['About you', 'Über dich', 'Sobre ti'], rAboutS: ['Your niche and voice: the AI reads this', 'Deine Nische und Stimme: das liest die KI', 'Tu nicho y tu voz: la IA lo lee'],
    rSwipe: ['Swipe file', 'Swipe-Datei', 'Archivo de swipe'], rSwipeS: ['Viral videos it learns from', 'Virale Videos, von denen sie lernt', 'Vídeos virales de los que aprende'],
    rKnow: ['Knowledge', 'Wissen', 'Conocimiento'], rKnowS: ['Books and channels it knows', 'Bücher und Kanäle, die sie kennt', 'Libros y canales que conoce'],
    rTexts: ['Your texts', 'Deine Texte', 'Tus textos'], rTextsS: ['{l} liked · {s} saved', '{l} gemocht · {s} gesichert', '{l} te gustan · {s} guardados'],
    rPics: ['AI pictures', 'KI-Bilder', 'Imágenes IA'], rPicsS: ['A photo of you, food videos', 'Ein Foto von dir, Food-Videos', 'Una foto tuya, vídeos de comida'],
    rAgent: ['Agent file', 'Agent-Datei', 'Archivo de agente'], rAgentS: ['Your prompts for other AIs', 'Deine Prompts für andere KIs', 'Tus prompts para otras IA'],
    rAiUse: ['AI use', 'KI-Nutzung', 'Uso de IA'], rAiUseS: ['Today’s AI runs', 'KI-Läufe heute', 'Usos de IA de hoy'],
    rRec: ['Your recordings · {n}', 'Deine Aufnahmen · {n}', 'Tus grabaciones · {n}'], rRecS: ['Videos you filmed with a text', 'Videos, die du mit Text gefilmt hast', 'Vídeos que grabaste con texto'],
    rFilm: ['Film with {name}', 'Mit {name} filmen', 'Grabar con {name}'], rFilmS: ['{name} sits on your shoulder and brings you things', '{name} sitzt auf deiner Schulter und bringt dir Sachen', '{name} se sienta en tu hombro y te trae cosas'],
    recT: ['Your recordings', 'Deine Aufnahmen', 'Tus grabaciones'], recEmpty: ['Nothing filmed yet. Tap Record on a text in Talking.', 'Noch nichts gefilmt. Tippe in Sprechen bei einem Text auf Aufnahme.', 'Aún no has grabado nada. Toca Grabar en un texto de Hablando.'],
    aboutT: ['About you', 'Über dich', 'Sobre ti'], ttLink: ['TikTok link', 'TikTok-Link', 'Enlace de TikTok'], refresh: ['Refresh from TikTok', 'Von TikTok aktualisieren', 'Actualizar desde TikTok'],
    refreshS: ['Name, picture, bio and followers', 'Name, Bild, Bio und Follower', 'Nombre, foto, bio y seguidores'],
    name: ['Name', 'Name', 'Nombre'], handle: ['@handle', '@Handle', '@usuario'], bio: ['Bio', 'Bio', 'Bio'],
    howWrite: ['How you write', 'Wie du schreibst', 'Cómo escribes'],
    howWritePh: ['Who you are, who you talk to, how you sound. Example: I lost a lot of weight with diabetes. I talk to people starting from zero. Short, honest, a bit funny.', 'Wer du bist, mit wem du sprichst, wie du klingst. Beispiel: Ich habe mit Diabetes viel abgenommen. Ich spreche mit Leuten, die bei null anfangen. Kurz, ehrlich, ein bisschen lustig.', 'Quién eres, a quién hablas, cómo suenas. Ejemplo: Perdí mucho peso con diabetes. Hablo con gente que empieza de cero. Breve, honesto, un poco gracioso.'],
    best: ['Your best videos', 'Deine besten Videos', 'Tus mejores vídeos'], bestPh: ['Paste links to your own best TikToks (up to 10)', 'Füg Links zu deinen besten TikToks ein (bis zu 10)', 'Pega enlaces de tus mejores TikToks (hasta 10)'],
    bestN: ['{n} of your videos read', '{n} deiner Videos gelesen', '{n} de tus vídeos leídos'], reading: ['Reading {k} of {n}…', 'Lese {k} von {n}…', 'Leyendo {k} de {n}…'],
    textsIn: ['Texts in', 'Texte auf', 'Textos en'], lineTop: ['Line on top of every video', 'Zeile oben auf jedem Video', 'Línea arriba en cada vídeo'],
    lineTopPh: ['For example: Day 12 of eating out', 'Zum Beispiel: Tag 12 Essen gehen', 'Por ejemplo: Día 12 comiendo fuera'],
    knows: ['What the AI knows about you', 'Was die KI über dich weiß', 'Lo que la IA sabe de ti'], knowsNote: ['Change the text above to change this', 'Ändere den Text oben, um das zu ändern', 'Cambia el texto de arriba para cambiar esto'],
    knowsNone: ['Nothing yet. It learns this on your first run.', 'Noch nichts. Das lernt sie bei deinem ersten Lauf.', 'Nada aún. Lo aprende en tu primera ronda.'],
    niche: ['Niche', 'Nische', 'Nicho'], proof: ['Proof', 'Beweis', 'Prueba'], audience: ['Audience', 'Publikum', 'Público'], angles: ['Angles', 'Blickwinkel', 'Ángulos'],
    saveB: ['Save', 'Sichern', 'Guardar'], savedT: ['Saved', 'Gesichert', 'Guardado'],
    delAcc: ['Delete this account', 'Diesen Account löschen', 'Borrar esta cuenta'], again: ['Tap again to delete', 'Nochmal tippen zum Löschen', 'Toca otra vez para borrar'],
    accounts: ['Accounts', 'Accounts', 'Cuentas'], addAcc: ['Add an account', 'Account hinzufügen', 'Añadir una cuenta'], shareP: ['Share profile', 'Profil teilen', 'Compartir perfil'],
    addAccPh: ['Paste a TikTok or Instagram profile link', 'Füg einen TikTok- oder Instagram-Profillink ein', 'Pega un enlace de perfil de TikTok o Instagram'], addB: ['Add', 'Hinzufügen', 'Añadir'],
    current: ['Current account', 'Aktueller Account', 'Cuenta actual'],
    linkBad: ['Paste a TikTok or Instagram link', 'Füg einen TikTok- oder Instagram-Link ein', 'Pega un enlace de TikTok o Instagram'], profFail: ['Couldn’t read that profile. Try again.', 'Das Profil ließ sich nicht lesen. Versuch es nochmal.', 'No se pudo leer ese perfil. Inténtalo de nuevo.'],
    yourTexts: ['Your texts', 'Deine Texte', 'Tus textos'], liked: ['Liked', 'Gemocht', 'Me gustan'], saved: ['Saved', 'Gesichert', 'Guardados'], noteTag: ['Note', 'Notiz', 'Nota'],
    copy: ['Copy', 'Kopieren', 'Copiar'], copied: ['Copied ✓', 'Kopiert ✓', 'Copiado ✓'],
    textsEmpty: ['Tap ♥ on a text you like. It shows up here.', 'Tipp ♥ bei einem Text, der dir gefällt. Er erscheint hier.', 'Toca ♥ en un texto que te guste. Aparece aquí.'],
    savedEmpty: ['Save a video and its text shows up here.', 'Sichere ein Video, dann erscheint sein Text hier.', 'Guarda un vídeo y su texto aparece aquí.'],
    thisB: ['This B-roll', 'Dieses B-Roll', 'Este B-roll'], delB: ['Delete this B-roll and its {n} parts', 'Dieses B-Roll und seine {n} Teile löschen', 'Borrar este B-roll y sus {n} partes'],
    delBS: ['Saved videos stay in your gallery', 'Gesicherte Videos bleiben in deiner Galerie', 'Los vídeos guardados se quedan en tu galería'],
    storeMB: ['Your B-rolls use {n} MB on this phone. Made videos go to your gallery, not here.', 'Deine B-Rolls belegen {n} MB auf diesem Handy. Fertige Videos landen in deiner Galerie, nicht hier.', 'Tus B-rolls ocupan {n} MB en este móvil. Los vídeos hechos van a tu galería, no aquí.'],
    picsT: ['AI pictures', 'KI-Bilder', 'Imágenes IA'], pMe: ['AI photo of me', 'KI-Foto von mir', 'Foto IA de mí'], pMeS: ['You in a new place, your face kept', 'Du an einem neuen Ort, dein Gesicht bleibt', 'Tú en otro lugar, tu cara se mantiene'],
    pFood: ['Food video (AI)', 'Essens-Video (KI)', 'Vídeo de comida (IA)'], pFoodS: ['Your meal photo becomes a video', 'Aus deinem Essensfoto wird ein Video', 'Tu foto de comida se vuelve vídeo'],
    pCred: ['AI credits', 'KI-Credits', 'Créditos IA'], pCredS: ['A picture costs 1 credit', 'Ein Bild kostet 1 Credit', 'Una imagen cuesta 1 crédito'],
    writing: ['Writing a new text…', 'Schreibe einen neuen Text…', 'Escribiendo un texto nuevo…'], noAlt: ['No other text yet', 'Noch kein anderer Text', 'Aún no hay otro texto'],
    whyPass: ['Editor: passed', 'Lektor: bestanden', 'Editor: aprobado'],
    /* 13 Dec 2026, fourth pass (Emmanuel: a top bar like Community's: Swipe file, Camera, Download; big symbols so people understand) */
    tSwipe: ['Swipe file', 'Swipe-Datei', 'Archivo de swipe'], tCam: ['Studio', 'Studio', 'Studio'], tDl: ['Download', 'Download', 'Descargar'],
    tYou: ['You and your work', 'Du und deine Arbeit', 'Tú y tu trabajo'], tBar: ['Studio', 'Studio', 'Studio'],
    /* 20 Dec 2026: the fourth tab, and the Swipe file's short name on its tab (Spanish "Archivo de swipe" does not fit four tabs at 320 px;
       the tab's spoken label and the page keep the full name) */
    tSchool: ['SKL', 'SKL', 'SKL'], tSwipeT: ['Swipe file', 'Swipe-Datei', 'Swipe'],
    yWork: ['Your work', 'Deine Arbeit', 'Tu trabajo'], yOwner: ['Only you', 'Nur du', 'Solo tú'],
    dlL: ['Paste a link: YouTube, TikTok or Instagram', 'Link einfügen: YouTube, TikTok oder Instagram', 'Pega un enlace: YouTube, TikTok o Instagram'],
    dlL2: ['Paste a video link', 'Videolink einfügen', 'Pega el enlace de un vídeo'],
    dlPh: ['Paste the link here', 'Link hier einfügen', 'Pega el enlace aquí'], dlPaste: ['Paste', 'Einfügen', 'Pegar'], dlClear: ['Clear the link', 'Link löschen', 'Borrar el enlace'], dlOther: ['Another link', 'Anderer Link', 'Otro enlace'],
    dChan: ['A YouTube channel or playlist', 'Ein YouTube-Kanal oder eine Playlist', 'Un canal o lista de YouTube'], dOne: ['A {p} video', 'Ein {p}-Video', 'Un vídeo de {p}'],
    dMany: ['{n} videos', '{n} Videos', '{n} vídeos'], dBad: ['That is not a YouTube, TikTok or Instagram link.', 'Das ist kein YouTube-, TikTok- oder Instagram-Link.', 'Eso no es un enlace de YouTube, TikTok o Instagram.'],
    dYt: ['A whole channel is only for the owner. Paste the link of one video.', 'Ein ganzer Kanal geht nur für den Besitzer. Füg den Link eines Videos ein.', 'Un canal entero es solo para el dueño. Pega el enlace de un vídeo.'],
    dProf: ['A profile: paste a video link instead.', 'Ein Profil: füg lieber einen Videolink ein.', 'Un perfil: pega mejor el enlace de un vídeo.'],
    chT: ['A whole YouTube channel', 'Ein ganzer YouTube-Kanal', 'Un canal de YouTube entero'],
    chS: ['Get the words of every video. Then ask it anything.', 'Hol dir die Worte aus jedem Video. Dann frag ihn alles.', 'Saca las palabras de cada vídeo. Luego pregúntale lo que quieras.'],
    chGo: ['Download the channel', 'Kanal herunterladen', 'Descargar el canal'], chTalk: ['Ask your channels', 'Frag deine Kanäle', 'Pregunta a tus canales'],
    txT: ['Transcript of any video', 'Transkript von jedem Video', 'Transcripción de cualquier vídeo'],
    txS: ['YouTube, TikTok or Instagram: everything that is said, as text.', 'YouTube, TikTok oder Instagram: alles, was gesagt wird, als Text.', 'YouTube, TikTok o Instagram: todo lo que se dice, en texto.'],
    txS2: ['TikTok, Instagram or YouTube: everything that is said, as text. YouTube: the first 15 minutes.', 'TikTok, Instagram oder YouTube: alles, was gesagt wird, als Text. YouTube: die ersten 15 Minuten.', 'TikTok, Instagram o YouTube: todo lo que se dice, en texto. YouTube: los primeros 15 minutos.'],
    txGo: ['Get the words', 'Text holen', 'Sacar el texto'],
    vT: ['Download any video', 'Jedes Video herunterladen', 'Descargar cualquier vídeo'],
    vS: ['YouTube, TikTok or Instagram: saved to your phone.', 'YouTube, TikTok oder Instagram: auf dein Handy gespeichert.', 'YouTube, TikTok o Instagram: guardado en tu móvil.'],
    vGo: ['Save the video', 'Video speichern', 'Guardar el vídeo'],
    kRow: ['Your transcripts and PDFs', 'Deine Transkripte und PDFs', 'Tus transcripciones y PDFs'], kRowS: ['What the AI reads when you ask', 'Was die KI liest, wenn du fragst', 'Lo que lee la IA cuando preguntas'],
    askS: ['Ask anything. The answer comes only from your downloaded channels and PDFs. The small numbers show where each point is from.', 'Frag alles. Die Antwort kommt nur aus deinen geladenen Kanälen und PDFs. Die kleinen Zahlen zeigen, woher jeder Punkt kommt.', 'Pregunta lo que quieras. La respuesta sale solo de tus canales y PDFs descargados. Los números pequeños muestran de dónde viene cada punto.'],
    askPh: ['For example: How do they start their videos?', 'Zum Beispiel: Wie fangen sie ihre Videos an?', 'Por ejemplo: ¿Cómo empiezan sus vídeos?'], askGo: ['Ask', 'Fragen', 'Preguntar']
  };
  function t(k, o) { var a = T[k], s = a ? a[I] : k; if (o) s = s.replace(/\{(\w+)\}/g, function (m, n) { return o[n] != null ? o[n] : m; }); return s; }
  var SVG = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
  var IC = {
    about: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/>',
    swipe: '<rect x="3" y="4" width="7" height="12" rx="2"/><rect x="14" y="4" width="7" height="12" rx="2"/><path d="M6 20h12"/>',
    know: '<path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z"/><path d="M5 19.5A1.5 1.5 0 0 0 6.5 21H19"/>',
    texts: '<path d="M12 20s-7-4.4-7-9.5A4 4 0 0 1 12 8a4 4 0 0 1 7 2.5C19 15.6 12 20 12 20z"/>',
    pics: '<rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="9" cy="10" r="1.8"/><path d="M21 16l-5-5-8 8"/>',
    agent: '<rect x="5" y="8" width="14" height="11" rx="3"/><path d="M12 8V4.5M9.5 13v1.5M14.5 13v1.5"/>',
    price: '<rect x="3" y="6" width="18" height="12.5" rx="2.5"/><path d="M3 10.5h18M7 15h4"/>',
    aiuse: '<path d="M4 19V10M10 19V5M16 19v-7M22 19H2"/>',
    rec: '<rect x="3" y="6" width="13" height="12" rx="3"/><path d="M16 10.5l5-3v9l-5-3z"/>',
    film: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3" fill="currentColor"/>',
    trash: '<path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13"/>',
    refresh: '<path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>',
    down: '<path d="M12 4v12M6.5 10.5L12 16l5.5-5.5M5 20h14"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
    remix: '<path d="M4 9a5 5 0 0 1 5-5h7M13.5 1.5 16 4l-2.5 2.5M20 15a5 5 0 0 1-5 5H8M10.5 22.5 8 20l2.5-2.5"/><path d="M10.5 9.6v4.8l4-2.4z" fill="currentColor"/>',
    pkey: '<circle cx="8" cy="15" r="3.6"/><path d="M10.7 12.3L18.5 4.5M15 8l2.6 2.6M17.6 5.4l2 2"/>',
    credits: '<circle cx="12" cy="12" r="8.5"/><path d="M14.5 9.2A3 3 0 0 0 12 8c-1.7 0-3 1-3 2.2s1.3 1.8 3 1.8 3 .6 3 1.8-1.3 2.2-3 2.2a3 3 0 0 1-2.5-1.2M12 6.5V8M12 16v1.5"/>',
    food: '<path d="M7 3v8M5 3v4a2 2 0 0 0 4 0V3M7 11v10M16.5 3c-1.9 0-3 2.2-3 5.5 0 2 1 3 3 3V21"/>',
    /* the Download tab's big symbols: a channel (stacked videos), a transcript (a page of words), a video coming down onto the phone */
    chan: '<rect x="3" y="7" width="18" height="13" rx="3"/><path d="M10.5 11v5l4.2-2.5z"/><path d="M6 4h12"/>',
    words: '<path d="M6 3h8.5L19 7.5V21H6z"/><path d="M14 3v5h5M9 12h7M9 15.5h7M9 19h4"/>',
    phone: '<rect x="6" y="2.5" width="12" height="19" rx="3"/><path d="M12 7v7.5M9 11.5l3 3 3-3M10.5 18.5h3"/>',
    ask: '<path d="M4 6a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-5l-5 4v-4a3 3 0 0 1-3-3z"/><path d="M9.5 8.5a2.5 2.5 0 1 1 3.4 2.3c-.6.3-.9.7-.9 1.2M12 14h.01"/>'
  };
  function ic(n, cls) { return IC[n] ? '<svg ' + SVG + (cls ? ' class="' + cls + '"' : '') + '>' + IC[n] + '</svg>' : (W.LowiDesign ? W.LowiDesign.icon(n, cls) : ''); }
  function chev() { return W.LowiDesign ? W.LowiDesign.icon('chev', 'ld-chev') : '<span class="ld-chev" aria-hidden="true">›</span>'; }
  function row(k, icon, title, sub, extra) { return '<button type="button" class="bx-t bx-low ld-row st-row" data-h="' + k + '"' + (extra || '') + '><span class="bx-i ld-row-ico">' + ic(icon) + '</span><span class="ld-row-tx"><b>' + esc(title) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span>' + chev() + '</button>'; }
  /* 20 Dec 2026 Creator School (studio/school.js; Emmanuel: "let's build that into our app. Maybe in the section of Creator Studio"):
     its one door. On the Studio's own page it is the first of the rows. Changed 20 Dec 2026 (Emmanuel: "Creator School is so random.
     Why didn't you just put it in the menu bar next to Swipe File, Studio, and Download?"): in the tab it is no longer a full-width row
     under the top bar but the bar's fourth tab, School (railHTML, hubPaint; studio/school.js mount draws its front page there). */
  function schoolRow() { var SC = W.StudioSchool; if (!SC || !SC.open) return ''; IC.school = IC.school || SC.icon(); return row('school', 'school', SC.title(), SC.sub()); }
  var REDUCED = W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- state ---------- */
  function A() { return W.StudioAcc ? W.StudioAcc.cur() : null; }
  function VM() { return W.StudioVM || null; }
  function mode() { var a = A(); return a && a.mode === 'talk' ? 'talk' : 'broll'; }
  function talkN() { var a = A(), n = a && +a.talkN; return [3, 6, 9].indexOf(n) >= 0 ? n : 6; }
  function saveAcc() { try { W.StudioAcc.save(); } catch (e) { } }
  function owner() { return !!(S.owner && S.owner()) || !!(W.StudioMember && W.StudioMember.owner && W.StudioMember.owner()); }
  function herName() { try { var m = W.LowiCompanionCam && W.LowiCompanionCam.me && W.LowiCompanionCam.me(); if (m && m.name) return m.name; } catch (e) { } try { return (W.LowiDefaultName && W.LowiDefaultName()) || 'Misty'; } catch (e) { return 'Misty'; } }
  function rid() { var v = VM(); return v ? v.sel() : ''; }
  function parts() { var v = VM(); return v ? v.parts() : []; }
  function hasRoll() { return !!(VM() && rid() && parts().length); }
  function talkTexts() { var a = A(); return a ? (a.spoken = a.spoken || []) : []; }
  function liked(a) { return (a && Array.isArray(a.liked)) ? a.liked.length : 0; }
  function swipePool() {
    var sw = S.sw ? S.sw() : [], pls = S.lists ? S.lists() : [], by = {};
    pls.forEach(function (q) { (q.items || []).forEach(function (id) { (by[id] = by[id] || []).push(q.name); }); });
    return sw.map(function (x) { return by[x.id] ? Object.assign({}, x, {pl: by[x.id]}) : x; });
  }
  var ROOT = null, MAIN = null, DOCK = null, LIVEH = null, FLASH = {}, WAIT = null, QUEUE = null, RUNI = 0, ONE = null, PARTI = -1, MANUAL = false, PEND = 0, FORCE = '', ACCID = '';
  /* a phone's soft keyboard has no Shift: there Enter is a new line and only the gold button sends (review, 10 Dec 2026) */
  var COARSE = !!(W.matchMedia && W.matchMedia('(pointer: coarse)').matches);

  /* ---------- the main screen ---------- */
  /* 13 Dec 2026 (Emmanuel: "make that the studio ... the content camera can just be in the studio somewhere"): inside the app the
     third tab opens this screen (studio/?hub=1); the camera is its first, big button and opens full screen (studio/ without hub) */
  function hub() { return /[?&]hub=1/.test(W.location.search || ''); }
  /* 13 Dec 2026, later (Emmanuel: the Studio "looks bad ... really confusing to use"): in the tab the Studio opens on a menu of big
     tiles, one per thing you can do (studio/hub.css). Camera is the wide first tile; "Text on a video" and "Talking" open the work
     screen below in that mode, with one Back to the menu; the other tiles open the pages the rows opened. */
  var HV = 'menu';
  /* changed 13 Dec 2026, fourth pass (Emmanuel: "the most valuable thing about our creator space is the swipe file. And you've hidden
     it again ... There should be a menu, like a top bar menu bar ... just like in the community ... So in Creator, what do we have? We
     have the swipe file ... Or you can also click on the camera button. Then we should have the whole downloading transcript ... and
     then below that somewhere downloading videos ... we use big symbols so people understand ... there are multiple doors that get you
     to the same destination ... remove those"). The widget menu of the third pass is gone. In the tab the Studio is a top bar like
     Community's (studio/hub.css .st-tabs): Swipe file (open at once: every thumbnail and playlist; studio/index.html draws them into
     SWH), Camera (the one door to the camera: it opens it straight away), Download (a whole YouTube channel and asking it, the
     transcript of any video, saving any video to the phone), and the round picture at its end: You (the account, About you, your
     work, the owner's tools). AI pictures are not offered here any more: they need Google billing, which is off (DECISIONS 30 Nov). */
  var HT = 'swipe', HUBEL = null, SWH = null, DLH = null, TALKW = null;
  /* 29 Dec 2026 (the owner: "I put swipe file at number 4, I click on creator and then it still opens swipe file instead of opening the
     thing that's at number 1"): the Studio opens on the FIRST tab of your own order (bar-order.js keeps it), like Community and Cook.
     The tab you were on (hubtab) is only for coming back from the camera, inside one visit. */
  function firstTab() {
    var l = []; try { l = JSON.parse(W.localStorage.getItem('lowispike.bar.studio-top') || '[]'); } catch (e) { }
    l = (Array.isArray(l) ? l : []).filter(function (k) { return k === 'swipe' || k === 'me' || k === 'dl' || (k === 'school' && !!(W.StudioSchool && W.StudioSchool.mount)); });
    return l[0] || 'swipe';
  }
  HT = firstTab();
  try { var ht0 = W.sessionStorage.getItem('lowi.studio.hubtab'); if (ht0 === 'swipe' || ht0 === 'dl' || ht0 === 'you' || ht0 === 'me' || ht0 === 'school') HT = ht0; } catch (e) { }
  /* 16 Dec 2026 (Emmanuel: "the camera is fine, but we don't actually have a creator space ... turn camera into creator ... Turn it to
     studio. And then have it look like a TikTok account ... with a big record button ... the red thingy. So when they click on that,
     obviously then the camera opens"): the middle tab is "Studio" (HT 'me') and no longer the door to the camera. It shows the
     person's creator space (studio/space.js: picture, name, four real numbers that are its sub-tabs, a grid of what they made and
     are working on) and one round red record button at the bottom, which opens the camera the way the Camera tab did (camgo). The
     tab and its sub-tab are remembered for the visit, so the camera's X comes back to this page. */
  var FROMF = '';   /* the folder an editor was opened from: Back from the editor is that folder again (29 Dec 2026) */
  function wb(k, label, pri, cls) { return '<button type="button" class="st-wb' + (pri ? ' pri' : '') + (cls ? ' ' + cls : '') + '" data-h="' + k + '">' + esc(label) + '</button>'; }
  function tabB(k, label, aria) { var on = HT === k; return '<button type="button" class="st-tab' + (on ? ' is-on' : '') + '" role="tab" aria-selected="' + on + '" data-h="tab" data-t="' + k + '"' + (aria ? ' aria-label="' + esc(aria) + '"' : '') + '>' + esc(label) + '</button>'; }
  function school() { return !!(W.StudioSchool && W.StudioSchool.mount); }
  function railHTML() {
    var a = A() || {}, on = HT === 'you';
    return '<div class="st-tabs" role="presentation">' + tabB('swipe', t('tSwipeT'), t('tSwipeT') !== t('tSwipe') ? t('tSwipe') : '') +
      tabB('me', t('tCam')) + tabB('dl', t('tDl')) + (school() ? tabB('school', t('tSchool'), W.StudioSchool.title()) : '') + '</div>' +
      '<button type="button" class="st-pf' + (on ? ' is-on' : '') + '" role="tab" aria-selected="' + on + '" data-h="tab" data-t="you" aria-label="' + esc(t('tYou')) + '">' + (W.StudioAcc ? W.StudioAcc.avatar(a, 40) : ic('about')) + '</button>';
  }
  /* the Swipe file tab: one element for the whole visit, so the search keeps its text and focus when the screen repaints */
  function swipeHost() {
    if (SWH) return SWH;
    SWH = D.createElement('div'); SWH.className = 'bx st-sw st-hubsw'; SWH.id = 'stHubSw';
    SWH.innerHTML = '<div class="st-sw-top"></div><div class="st-prog" hidden></div><div class="st-list"></div>';
    return SWH;
  }
  /* 20 Dec 2026: the School tab: one element for the visit; studio/school.js draws its front page into it */
  var SCH = null;
  function schoolHost() { if (!SCH) { SCH = D.createElement('div'); SCH.className = 'st-school'; } return SCH; }
  /* ---- the Download tab: one field for the link, then one card per thing you can do, each with a big symbol ---- */
  function dlHost() {
    if (DLH) return DLH;
    DLH = D.createElement('div'); DLH.className = 'bx st-dl';
    var paste = !!(navigator.clipboard && navigator.clipboard.readText);
    DLH.innerHTML = '<div class="bx-t bx-top bx-k-blue st-dl-top"><label class="st-dl-l" for="stDlIn"></label><div class="st-dl-f' + (paste ? '' : ' no-p') + '"><input id="stDlIn" class="st-dl-in" type="url" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" placeholder="' + esc(t('dlPh')) + '">' +
      '<button type="button" class="st-dl-x" data-h="dlClear" aria-label="' + esc(t('dlClear')) + '" hidden>×</button>' + (paste ? '<button type="button" class="st-dl-p" data-h="dlPaste">' + esc(t('dlPaste')) + '</button>' : '') + '</div>' +
      '<p class="st-dl-det" role="status"></p><div class="st-dl-go" hidden></div><div class="st-dl-no" hidden></div></div><div class="bx-g st-dl-c"></div>';
    var f = DLH.querySelector('#stDlIn');
    f.addEventListener('input', function () { DLSEEN = false; dlPaint(); }); f.addEventListener('change', function () { DLSEEN = true; dlPaint(); });
    f.addEventListener('paste', function (e) { var cd = e.clipboardData, s = cd && cd.getData ? cd.getData('text') : ''; if (!/[\r\n]/.test(s)) return; e.preventDefault(); f.value = oneLine((f.value ? f.value + ' ' : '') + s); dlPaint(); });
    f.addEventListener('keydown', function (e) { if (e.key !== 'Enter' || e.isComposing) return; e.preventDefault(); DLSEEN = true; dlPaint(); var d = dlDet(dlLink()), own = owner(); if (d.lists.length && own) dlPage('ch'); else if (d.videos.some(function (q) { return own || q.pf !== 'YouTube'; })) dlPage('tx'); });
    return DLH;
  }
  function dlLink() { var f = DLH && DLH.querySelector('#stDlIn'); return f ? f.value.trim() : ''; }
  function dlDet(v) { var SWd = W.StudioWords; return SWd && SWd.detect ? SWd.detect(v) : {videos: [], lists: [], profiles: []}; }
  /* 29 Dec 2026 (the bento box, ../bento.css): the whole compartment is the button; before, a card held a button that said the same again */
  function dcard(k, icon, title, sub, act, go, off, cls) {
    return '<button type="button" class="bx-t bx-low st-dc st-dcb' + (cls || '') + (off ? ' is-off' : '') + '" data-dc="' + k + '" data-h="' + act + '" aria-label="' + esc(title + ': ' + go) + '"><span class="bx-i st-dc-i" aria-hidden="true">' + ic(icon) + '</span>' +
      '<span class="st-dc-tx"><b>' + esc(title) + '</b><small>' + esc(sub) + '</small></span></button>';
  }
  function dgo(act, icon, label, main) { return '<button type="button" class="st-dl-b' + (main ? ' is-main' : '') + '" data-h="' + act + '">' + ic(icon) + '<span>' + esc(label) + '</span></button>'; }
  var DLSEEN = false;   /* the person is done typing (Enter, or left the field) */
  function dlPaint() {
    if (!DLH) return;
    var own = owner(), v = dlLink(), d = dlDet(v), any = !!v;
    /* A whole YouTube channel runs on the owner's queue only (supabase/functions/tx); everyone else gets the words of one TikTok,
       Instagram or YouTube video (studio-ai "words"; YouTube the first 15 minutes) */
    var yt = !own && d.lists.length > 0;   /* 27 Dec 2026 (night): one YouTube video is for everyone now; a whole channel stays the owner's */
    if (!own) d = {videos: d.videos.slice(0, 1), lists: [], profiles: d.profiles};
    var ch = d.lists.length > 0, vid = d.videos.length > 0;
    DLH.querySelector('.st-dl-l').textContent = t(own ? 'dlL' : 'dlL2');
    var x = DLH.querySelector('.st-dl-x'); if (x) x.hidden = !any;
    var pf = d.videos.length ? d.videos[0].pf : '', det = !any ? '' : ch ? t('dChan') : d.videos.length > 1 ? t('dMany', {n: d.videos.length}) : vid ? t('dOne', {p: pf}) : yt ? t('dYt') : d.profiles.length ? t('dProf') : t('dBad');
    /* 30 Dec 2026 (Emmanuel: "I added a link and there was no press button, you know. There was just a paste and then I had to kind of press
       the button"): once a link is in, Paste goes away and what you can do with it stands right under it as big buttons; the cards that
       say the same are gone while it is there. A link that cannot be used is a red box with a red button. */
    var ready = ch || vid, bad = any && !ready && (DLSEEN || /\s|\.[a-z]{2,}\/|^.{24,}/i.test(v));
    var dl = DLH.querySelector('.st-dl-det'); dl.textContent = ready ? '✓ ' + det : '';
    DLH.querySelector('.st-dl-f').classList.toggle('has-l', any);
    var go = DLH.querySelector('.st-dl-go'), g = !ready ? '' : (ch ? dgo('dlCh', 'chan', t('chGo'), true) : '') + (vid ? dgo('dlTx', 'words', t('txGo'), !ch) + (own ? dgo('dlVid', 'phone', t('vGo'), false) : '') : '');
    if (go.__k !== g) { go.__k = g; go.innerHTML = g; } go.hidden = !g;
    var no = DLH.querySelector('.st-dl-no'), n = bad && W.LowiNotice ? W.LowiNotice.box({text: det, button: t('dlOther'), attr: 'data-h="dlClear"'}) : '';
    if (no.__k !== n) { no.__k = n; no.innerHTML = n; } no.hidden = !n;
    /* 19 Dec 2026 (Emmanuel: "organize it way better ... click on the creator's face ... instead of the videos, there's a chat"): the
       first card is the door to the creators (studio/creators.js draws it into its own slot, so its faces keep their place when this
       list repaints); the "Ask your channels" button is gone with it (one door: the Everything face) */
    var CRS = W.StudioCreators, crOn = !!(own && CRS && CRS.mountCard);
    /* 23 Dec 2026 (Emmanuel: "put all the videos into my app ... a button that I press, and it turns everything into a PDF"): the
       owner's prepared lists of links come first, one card each with Start, then PDF (studio/inbox.js draws them into its own slot) */
    var INB = W.StudioInbox, inOn = !!(own && INB && INB.mountCard);
    var card = !ready && !bad, h = (own && card ? dcard('ch', 'chan', t('chT'), t('chS'), 'dlCh', t('chGo'), any && !ch, ' bx-3 bx-k-red') : '') +
      (!card ? '' : dcard('tx', 'words', t('txT'), t(own ? 'txS' : 'txS2'), 'dlTx', t('txGo'), any && !vid, own ? ' bx-3 bx-k-teal' : ' bx-end is-wide bx-k-teal')) +
      (own ? (!card ? '' : dcard('vid', 'phone', t('vT'), t('vS'), 'dlVid', t('vGo'), any && !vid, ' bx-3 bx-k-violet')) + row('know', 'know', t('kRow'), t('kRowS')).replace('bx-low', 'bx-low ' + (!card ? '' : 'bx-3 ') + 'st-dcb bx-k-green') : '');
    /* 29 Dec 2026, night: what you can do with the link stands right under the link; the prepared lists and the creators come after it */
    if (inOn) h += '<div class="st-dl-inb"></div>'; if (crOn) h += '<div class="st-dl-cr"></div>';
    var c = DLH.querySelector('.st-dl-c'); if (c.__k !== h) { c.__k = h; c.innerHTML = h; }
    if (crOn) CRS.mountCard(c.querySelector('.st-dl-cr'));
    if (inOn) INB.mountCard(c.querySelector('.st-dl-inb'));
  }
  /* 23 Dec 2026: a list of links copied with one link per line. The field has one line, and a one-line field drops the line breaks, so
     ninety links arrived glued into one long "link" and counted as a single video. Line breaks become spaces before the text goes in
     (the Paste button and a paste by hand); the detection splits at spaces. */
  function oneLine(s) { return String(s || '').trim().replace(/\s*[\r\n]+\s*/g, ' '); }
  function dlPaste() {
    var f = DLH && DLH.querySelector('#stDlIn'); if (!f) return;
    try { navigator.clipboard.readText().then(function (s) { s = oneLine(s); if (s) { f.value = s; DLSEEN = true; dlPaint(); } else f.focus(); }, function () { f.focus(); }); } catch (e) { f.focus(); }
  }
  /* each card opens its own page with the link already in (studio/video-words.js does the work, as on the owner's Knowledge page):
     the transcript and the video start by themselves; a channel first asks Long videos or Shorts and how many */
  function dlPage(kind, at) {
    var SWd = W.StudioWords; if (!SWd || !SWd.mount) return;
    var link = at || dlLink(), host = null, title = t(kind === 'ch' ? 'chT' : kind === 'tx' ? 'txT' : 'vT');
    P.push('dl' + kind, {title: title, cls: 'st-dlpg', onClose: function () { if (host && SWd.host() === host) SWd.unmount(); }, render: function (body) {
      host = D.createElement('div'); host.className = 'st-dlw'; body.appendChild(host);
      /* 19 Dec 2026: no flat job list on these pages; what was started goes to its creator, and the creators open so its progress shows there */
      var CRS = owner() && W.StudioCreators;
      SWd.mount(host, null, {link: link, save: kind === 'vid', only: kind === 'vid' ? 'save' : '', auto: kind !== 'ch', note: owner() ? '' : t('txS2'), jobs: CRS ? false : undefined,
        onStarted: CRS ? function () { var f = DLH && DLH.querySelector('#stDlIn'); if (f) { f.value = ''; dlPaint(); } P.close('dl' + kind); CRS.open(); } : null});
    }});
  }
  /* "Ask your channels": the question goes to the owner's Knowledge (knowledge {action:"ask"}) and the answer, with its numbered
     sources, shows in the live window (studio/live.js), moved onto this page */
  function talkPage() {
    P.push('talk', {title: t('chTalk'), cls: 'st-dlpg st-talkpg', html: '<p class="st-dl-note">' + esc(t('askS')) + '</p>' +
      '<textarea id="stTalkIn" class="ld-field st-talk-in" rows="2" maxlength="500" placeholder="' + esc(t('askPh')) + '" aria-label="' + esc(t('chTalk')) + '"></textarea>' +
      '<button type="button" class="st-wb pri st-wgo" data-h="talkGo">' + ic('ask') + '<span>' + esc(t('askGo')) + '</span></button><div class="st-talk-a"></div>',
      onClose: function () { TALKW = null; }, render: function (body) { TALKW = body.querySelector('.st-talk-a'); if (LV.state().kind === 'ask' && LIVEH) TALKW.appendChild(LIVEH); setTimeout(function () { try { body.querySelector('#stTalkIn').focus(); } catch (e) { } }, 60); }});
  }
  function talkGo() {
    var f = D.getElementById('stTalkIn'), q = f ? f.value.trim() : ''; if (!q) { if (f) f.focus(); return; }
    if (LV.running() || !gateOk()) return;
    LV.ask(q); if (TALKW && LIVEH) TALKW.appendChild(LIVEH);
  }
  /* the You tab: who you are, your work (one row each), and the owner's own tools */
  /* 27 Dec 2026 (Remix, studio/remix.js; Emmanuel about a video he sent of a program that remakes working videos for your own
     product: "that's exactly what I want the AI version of our Creator Studio to also do"): the AI group. Remix is its first row,
     with what you get from it; the credits its pictures and videos cost are the row under it. The words are studio/remix-core.js. */
  /* 27 Dec 2026 (evening), "Connect your AI" (studio/connect.js): its one row goes right after "Make a video (AI)", before the credits row */
  function connectRow(rows) {
    var CN = W.StudioConnect; if (!CN || !CN.open) return rows;
    var k = rows.indexOf(' data-h="pcred"'), at = k < 0 ? rows.length : rows.lastIndexOf('<button', k); IC.connect = IC.connect || CN.icon();
    return rows.slice(0, at) + row('connect', 'connect', CN.title(), CN.sub()) + rows.slice(at);
  }
  /* 29 Dec 2026 (one door; Emmanuel: "four confusing AI doors ... A normal person does not know which one to tap ... Collapse this to
     one obvious door"): the AI group is ONE row that works for everyone with nothing set up, "Make a food video" (studio/food-video.js),
     and one row "More AI" that opens a page with what needs something first: a video of you, your own assistant, credits, your own key. */
  function aiMoreRows() {
    var R = W.StudioRemix, RC = W.StudioRemixCore; if (!R || !RC) return '';
    /* 29 Dec 2026, later (Emmanuel: the talking video and the cooking video are "the essential things that should go into the Creator
       Studio"): the video of you is a main row now (aiRows), no longer behind "More AI" */
    /* 30 Dec 2026: no credits row any more: the app makes no picture and no video of its own, so there is nothing credits could buy */
    var rows = connectRow('');
    /* 27 Dec 2026 (night), "Your own key" (studio/own-key.js): its one row, under the credits it replaces for a member who has one */
    var OK = W.StudioOwnKey; if (OK && OK.open) rows += row('pkey', 'pkey', OK.title(), OK.sub());
    return rows;
  }
  function aiRows(group) {
    var FC = W.StudioFoodCore, RC = W.StudioRemixCore, more = aiMoreRows(); if (!FC) return group && more ? aiBox(RC.t('group', L), more) : more;
    var R = W.StudioRemix, rows = (R && RC ? row('remix', 'remix', R.title(), R.sub()) : '') + row('pfood', 'food', FC.t('rowT', L), FC.t('rowS', L)) + (W.StudioAxiom && W.StudioAxiom.on() ? row('axiom', 'film', W.StudioAxiom.title(), W.StudioAxiom.sub()) : '') + (more ? row('aimore', 'credits', FC.t('moreT', L), FC.t('moreS', L)) : '');
    return group ? aiBox(RC ? RC.t('group', L) : 'AI', rows) : rows;
  }
  function aiBox(name, rows) { return '<section class="bx-k-violet st-ai"><div class="bx-h"><h3>' + esc(name) + '</h3></div><div class="bx-g bx-rows">' + rows + '</div></section>'; }
  function aiMorePage() { var FC = W.StudioFoodCore; P.push('aimore', {title: FC.t('moreT', L), html: '<div class="bx bx-k-violet st-ai">' + aiMoreRows() + '</div>'}); }
  function youHTML() {
    var a = A() || {}, h = a.handle || '', f = +a.followers || 0, l2 = h ? h + (f ? ' · ' + t('followers', {n: S.fmtViews(f)}) : '') : t('noHandle');
    var v = VM(), nr = v ? v.rolls().length : 0, nt = talkTexts().length, open = !!(W.StudioMember && W.StudioMember.isOpen && W.StudioMember.isOpen());
    var o = '<div class="bx st-you">' +
      '<button type="button" class="bx-t bx-top ld-row st-acc" data-h="accounts" aria-label="' + esc(t('accounts') + ': ' + (a.name || h)) + '"><span class="st-acc-av">' + (W.StudioAcc ? W.StudioAcc.avatar(a, 40) : '') + '</span>' +
      '<span class="ld-row-tx"><b>' + esc(a.name || h || t('accounts')) + '</b><small>' + esc(l2) + '</small></span>' + chev() + '</button><div class="bx-g bx-rows">' +
      row('about', 'about', t('rAbout'), t('rAboutS')) + (W.StudioMe ? (IC.meVid = IC.meVid || W.StudioMe.icon(), row('meVid', 'meVid', W.StudioMe.title(), W.StudioMe.sub())) : '') + '</div>' + aiRows(true) +
      '<section class="bx-k-pink"><div class="bx-h"><h3>' + esc(t('yWork')) + '</h3></div><div class="bx-g bx-rows">' +
      row('mWork', 'film', t('mText'), nr ? t('wVideos', {n: nr}) : t('mTextS')) + row('mTalk', 'mic', t('mTalk'), nt ? t('wTexts', {n: nt}) : t('mTalkS')) +
      (W.StudioCreatorCommunity ? (IC.ccom = IC.ccom || W.StudioCreatorCommunity.icon(), row('ccom', 'ccom', W.StudioCreatorCommunity.title(), W.StudioCreatorCommunity.sub())) : '') + sellRow() +
      row('texts', 'texts', t('rTexts'), t('rTextsS', {l: liked(a), s: (a.wins || []).length})) + '</div></section>';
    if (mineRow()) o += '<section class="bx-k-grey"><div class="bx-g bx-rows">' + mineRow() + '</div></section>';
    if (owner()) o += '<section class="bx-k-grey"><div class="bx-h"><h3>' + esc(t('yOwner')) + '</h3></div><div class="bx-g bx-rows">' + priceRow() + inviteRow() + shopRow() + row('agent', 'agent', t('rAgent'), t('rAgentS')) + row('aiuse', 'aiuse', t('rAiUse'), t('rAiUseS')) + '</div></section>';
    return o + '</div>';
  }
  /* 14 Dec 2026: the three tab names fit their capsule in every language. Like an iPhone segmented control the text gets a little
     smaller (half a pixel at a time, down to 11 px) instead of being cut: in Spanish at 375 px it read "Archivo de s… / Cám… / Descar…".
     All three keep one size. Returns false while the bar is not laid out yet (hidden), so the next paint or a resize tries again. */
  function fitTabs(top) {
    var bs = top ? top.querySelectorAll('.st-tab') : [], i, fs, over;
    for (i = 0; i < bs.length; i++) bs[i].style.fontSize = '';
    if (!bs.length || !bs[0].clientWidth) return false;
    fs = parseFloat(W.getComputedStyle(bs[0]).fontSize) || 14;
    for (;;) {
      over = false;
      for (i = 0; i < bs.length; i++) if (bs[i].scrollWidth > bs[i].clientWidth + 0.5) { over = true; break; }
      if (!over || fs <= 11) return true;
      fs -= 0.5; for (i = 0; i < bs.length; i++) bs[i].style.fontSize = fs + 'px';
    }
  }
  if (W.addEventListener) W.addEventListener('resize', function () { var tp = HUBEL && HUBEL.querySelector('.st-top'); if (tp && tp.isConnected && fitTabs(tp)) tp.__fw = W.innerWidth; });
  function hubPaint() {
    if (DOCK) DOCK.style.display = 'none';
    D.documentElement.classList.add('st-menu');
    if (!HUBEL) { HUBEL = D.createElement('div'); HUBEL.className = 'st-hubw'; HUBEL.innerHTML = '<div class="st-top" role="tablist" aria-label="' + esc(t('tBar')) + '"></div><div class="mg-host"></div><div class="stt-host"></div><div class="st-pane" role="tabpanel"></div>'; }
    if (HUBEL.parentNode !== MAIN || MAIN.childNodes.length !== 1) { MAIN.innerHTML = ''; MAIN.appendChild(HUBEL); }
    var top = HUBEL.querySelector('.st-top'), pane = HUBEL.querySelector('.st-pane'), rh = railHTML();
    if (top.__k !== rh && W.LowiCommunityTabs && W.LowiCommunityTabs.busy && W.LowiCommunityTabs.busy()) setTimeout(soon, 600);   /* a tab in the air is not drawn away under the finger (29 Dec 2026) */
    else if (top.__k !== rh) { top.__k = rh; top.innerHTML = rh; top.__fw = 0; }
    if (top.__fw !== W.innerWidth && fitTabs(top)) top.__fw = W.innerWidth;
    /* 30 Dec 2026: "How the Studio works" (studio/tour.js): the first thing a new person sees here, on whatever tab; gone once started or put away */
    var th = HUBEL.querySelector('.stt-host'), tt = W.StudioTour ? W.StudioTour.topHTML() : ''; if (th.__k !== tt) { th.__k = tt; th.innerHTML = tt; }
    /* 2 Jan 2027: the invite code, on every tab, until it is put away or the assistant has worked for them (invite.js) */
    var mh = HUBEL.querySelector('.mg-host'), mt = W.LowiInvite ? W.LowiInvite.strip() : ''; if (mh.__k !== mt) { mh.__k = mt; mh.innerHTML = mt; }
    if (HT === 'school' && !school()) HT = firstTab();
    HUBEL.setAttribute('data-tab', HT);
    pane.setAttribute('aria-label', HT === 'you' ? t('tYou') : HT === 'dl' ? t('tDl') : HT === 'me' ? t('tCam') : HT === 'school' ? W.StudioSchool.title() : t('tSwipe'));
    var el = HT === 'swipe' ? swipeHost() : HT === 'dl' ? dlHost() : HT === 'school' ? schoolHost() : null;
    if (el) { if (pane.firstChild !== el || pane.childNodes.length !== 1) { pane.innerHTML = ''; pane.__k = ''; pane.appendChild(el); if (HT === 'swipe' && S.render) S.render(); } if (HT === 'dl') dlPaint(); if (HT === 'school') W.StudioSchool.mount(el); return; }
    var SP = HT === 'me' ? W.StudioSpace : null; if (SP) SP.load(A()); if (SP && W.StudioShelf) W.StudioShelf.load();
    var yh = SP ? SP.html(A()) : youHTML(); if (pane.__k !== yh) { pane.__k = yh; pane.innerHTML = yh; }
  }
  function camHTML() {
    if (!hub()) return '';
    return '<button type="button" class="st-mback" data-h="mMenu">' + '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>' + esc(t('title')) + '</button>';
  }
  function heroHTML() {
    var a = A() || {}, v = VM(), n = mode() === 'talk' ? talkTexts().length : parts().length, h = a.handle || '', f = +a.followers || 0;
    var l2 = h ? h + (f ? ' · ' + t('followers', {n: S.fmtViews(f)}) : '') : t('noHandle');
    return '<section class="ld-card ld-card--hero ld-card--rim st-hero">' +
      '<button type="button" class="st-av" data-h="about" aria-label="' + esc(t('aboutT')) + '">' + (W.StudioAcc ? W.StudioAcc.avatar(a, 56) : '') + '</button>' +
      '<div class="st-hero-tx"><button type="button" class="st-name" data-h="accounts" aria-label="' + esc(t('accounts') + ': ' + (a.name || h)) + '"><b>' + esc(a.name || h || '') + '</b><span aria-hidden="true">▾</span></button>' +
      '<small class="st-l2">' + esc(l2) + '</small><small class="st-l3">' + esc(t(mode() === 'talk' ? 'heroTalk' : 'heroStat', {n: v || mode() === 'talk' ? n : 0, l: liked(a)})) + '</small></div></section>';
  }
  function segHTML() {
    var m = mode();
    return '<div class="ld-seg st-seg" role="tablist" aria-label="' + esc(t('segAria')) + '">' + [['broll', 'segA'], ['talk', 'segB']].map(function (x) {
      return '<button type="button" role="tab" data-h="mode" data-m="' + x[0] + '" aria-selected="' + (m === x[0]) + '" class="' + (m === x[0] ? 'is-on' : '') + '">' + esc(t(x[1])) + '</button>'; }).join('') + '</div>';
  }
  function stripHTML() {
    var v = VM(), sel = rid(), rs = v ? v.rolls() : [], add = v && v.adding ? v.adding() : 0;
    return '<p class="ld-label">' + esc(t('whichV')) + '</p><div class="st-strip" role="list">' +
      '<button type="button" class="st-rt st-rt-add" role="listitem" data-h="add" aria-label="' + esc(t('addAria')) + '">' + (W.LowiDesign ? W.LowiDesign.icon('plus') : '＋') + '</button>' +
      (add ? '<span class="st-rt st-rt-wait" role="listitem" aria-label="' + esc(t('adding')) + '"><i class="st-spin" aria-hidden="true"></i></span>' : '') +
      rs.map(function (r) { var on = r.id === sel, d = Math.round(r.dur || 0);
        return '<button type="button" class="st-rt' + (on ? ' is-on' : '') + '" role="listitem" data-h="roll" data-id="' + esc(r.id) + '" aria-pressed="' + on + '" aria-label="' + esc((r.name || 'B-roll') + ' · ' + d + ' s') + '"' + (r.thumb ? ' style="background-image:url(&quot;' + esc(r.thumb) + '&quot;)"' : '') + '>' + (on ? '<span class="st-dur">' + d + ' s</span>' : '') + '</button>'; }).join('') + '</div>';
  }
  function secsHTML() {
    var v = VM(), s = v ? v.secOf(rid()) : 7, cs = parts(), now = cs.length ? cs[0].sec : 0, odd = [5, 7, 10, 15].indexOf(s) < 0;
    return '<p class="ld-label">' + esc(t('lenQ')) + (odd && now ? ' <span class="st-now">' + esc(t('lenNow', {s: now})) + '</span>' : '') + '</p><div class="ld-choices st-secs">' + [5, 7, 10, 15].map(function (n) {
      var on = !odd && s === n; return '<button type="button" class="ld-choice' + (on ? ' is-on' : '') + '" data-h="sec" data-s="' + n + '" aria-pressed="' + on + '"><b>' + n + '</b><small>' + esc(t('secU')) + '</small></button>'; }).join('') + '</div>';
  }
  function tileHTML(c, i) {
    var v = VM(), txt = String(c.text || '').trim(), wait = WAIT && WAIT.rid === rid() && WAIT.idx[i], fl = FLASH[i] && Date.now() - FLASH[i] < 900;
    return '<div class="st-tile' + (wait ? ' is-wait' : '') + (fl ? ' is-new ld-in' : '') + '" data-i="' + i + '"><button type="button" class="st-tbtn" data-h="part" data-i="' + i + '" aria-label="' + esc(t('partA', {k: i + 1}) + ': ' + (txt || t('emptyTile'))) + '"><canvas width="228" height="406" aria-hidden="true"></canvas>' +
      (txt ? '' : '<span class="st-empty-t">' + esc(c.why && c.why.kept ? C.w('keptTile', L) : t('emptyTile')) + '</span>') + '</button>' +
      (v && v.isSaved(i) ? '<span class="st-saved" title="' + esc(t('savedT')) + '">' + ic('down') + '</span>' : '') +
      (txt && W.StudioAcc ? W.StudioAcc.likeBtn('data-h', 'data-i="' + i + '"', txt) : '') + '</div>';
  }
  function saveHTML() {
    var v = VM(), s = v ? v.saveState() : {n: 0}; if (!s.n) return '';
    var lbl = s.making ? t('making', {k: s.k, n: s.n}) : s.ready >= s.n ? t('share', {n: s.n}) : t('saveAll', {n: s.n});
    return '<button type="button" class="ld-btn ld-btn--glass ld-btn--block st-saveall" data-h="saveall"' + (s.making ? ' aria-busy="true"' : '') + '>' + ic('down') + '<span>' + esc(lbl) + '</span></button>';
  }
  function cardHTML(x, i) {
    var sp = W.StudioSpoken, k = sp && sp.takes ? sp.takes(x.id) : 0, ol = outlineOf(x), fl = FLASH['t' + i] && Date.now() - FLASH['t' + i] < 900;
    return '<article class="ld-card ld-card--flat st-card' + (fl ? ' is-new ld-in' : '') + '" data-i="' + i + '"><p class="st-ct">' + esc(x.text) + '</p>' + (ol.length ? '<div class="st-co">' + ol.map(function (b) { return '<span>' + esc(b) + '</span>'; }).join('') + '</div>' : '') +
      '<div class="st-cr">' + (W.StudioAcc ? W.StudioAcc.likeBtn('data-h', 'data-t="' + i + '"', x.text) : '') + (k ? '<button type="button" class="ld-chip st-play" data-h="tfeed" data-i="' + i + '">▶ ' + k + '</button>' : '') +
      '<span class="st-sp1"></span><button type="button" class="st-rec" data-h="rec" data-i="' + i + '" aria-label="' + esc(t('record') + ': ' + x.text.slice(0, 60)) + '"><i aria-hidden="true"></i></button></div></article>';
  }
  function outlineOf(x) { var o = x && x.outline; if (!o) return []; if (typeof o === 'string') return o.split(/\n+/).map(function (s) { return s.trim(); }).filter(Boolean).slice(0, 6); return (Array.isArray(o) ? o : []).map(function (b) { return typeof b === 'string' ? b : b && (b.text || b.line || '') ; }).filter(Boolean).slice(0, 6); }
  /* 30 Dec 2026: the monthly price of the Creator Studio, the owner's first tile (studio/member.js) */
  function priceRow() { var M = W.StudioMember; return M && M.priceLine ? row('members', 'price', M.priceTitle(), M.priceLine()) : ''; }
  /* 30 Dec 2026: someone who pays sees it and ends it themselves (studio/member.js mine) */
  function mineRow() { var M = W.StudioMember; return M && M.paid && M.paid() ? row('mine', 'price', M.text('mineT'), M.text('mineS')) : ''; }
  /* 31 Dec 2026: the shop (studio/shop.js): selling is for everyone, the files and the sellers are the owner's */
  function sellRow() { var X = W.StudioShop; if (!X) return ''; IC.shop = IC.shop || X.icon(); return row('sell', 'shop', X.title(), X.sub()); }
  function shopRow() { var X = W.StudioShop; if (!X) return ''; IC.shop = IC.shop || X.icon(); return row('sellers', 'shop', X.ownTitle(), X.ownSub()); }
  /* the owner's invite code (invite.js, 2 Jan 2027) */
  function inviteRow() { var I = W.LowiInvite; return I ? row('invite', 'agent', I.ownTitle(), I.ownSub()) : ''; }
  function rowsHTML() {
    var a = A() || {}, h = '', sp = W.StudioSpoken, n = sp && sp.recorded ? sp.recorded(a) : 0, nm = herName();
    if (mode() === 'talk') h += row('recs', 'rec', t('rRec', {n: n}), t('rRecS')) + row('film', 'film', t('rFilm', {name: nm}), t('rFilmS', {name: nm}));
    /* changed 13 Dec 2026, fourth pass (Emmanuel: "all that stuff that don't work ... remove it"): no AI pictures row (Google billing is off) */
    h += schoolRow() + aiRows(false) + row('about', 'about', t('rAbout'), t('rAboutS')) + row('swipe', 'swipe', t('rSwipe'), t('rSwipeS')) + row('know', 'know', t('rKnow'), t('rKnowS')) +
      row('texts', 'texts', t('rTexts'), t('rTextsS', {l: liked(a), s: (a.wins || []).length}));
    h += sellRow() + mineRow();
    if (owner()) h += priceRow() + inviteRow() + shopRow() + row('agent', 'agent', t('rAgent'), t('rAgentS')) + row('aiuse', 'aiuse', t('rAiUse'), t('rAiUseS'));
    return '<div class="ld-list st-rows">' + h + '</div>';
  }
  function paint() {
    PEND = 0; if (!MAIN) return;
    if (hub() && HV === 'menu') { var y0 = W.scrollY; hubPaint(); if (W.scrollY !== y0) W.scrollTo(0, y0); return; }   /* changed 13 Dec 2026, fourth pass: the top bar and its tabs */
    D.documentElement.classList.remove('st-menu');
    if (DOCK) DOCK.style.display = '';
    var y = W.scrollY, m = mode(), h = camHTML() + heroHTML() + segHTML();
    if (m === 'broll') {
      if (!hasRoll()) h += (VM() && VM().rolls().length ? stripHTML() : '') + '<div class="ld-card ld-card--flat st-empty"><span class="st-empty-ic" aria-hidden="true">' + ic('rec') + '</span><b>' + esc(t('emptyT')) + '</b><p>' + esc(t('emptyS')) + '</p></div><div class="st-live-slot"></div>';
      else {
        var cs = parts();
        h += stripHTML() + secsHTML() + '<div class="st-live-slot"></div>' +
          '<div class="st-gh"><p class="ld-label">' + esc(t('grid', {n: cs.length})) + '</p><button type="button" class="ld-icon-btn st-more" data-h="broll" aria-label="' + esc(t('moreB')) + '">' + (W.LowiDesign ? W.LowiDesign.icon('more') : '⋯') + '</button></div>' +
          '<div class="st-grid">' + cs.map(tileHTML).join('') + '</div>' + saveHTML();
      }
    } else {
      var tx = talkTexts();
      h += '<p class="ld-label">' + esc(t('howMany')) + '</p><div class="ld-choices st-secs st-many">' + [3, 6, 9].map(function (n) { var on = talkN() === n; return '<button type="button" class="ld-choice' + (on ? ' is-on' : '') + '" data-h="many" data-n="' + n + '" aria-pressed="' + on + '"><b>' + n + '</b></button>'; }).join('') + '</div>' +
        '<div class="st-live-slot"></div><p class="ld-label">' + esc(t('readTalk')) + '</p>' +
        (tx.length ? '<div class="st-cards">' + tx.slice(0, 9).map(cardHTML).join('') + '</div>' : '<div class="ld-card ld-card--flat st-empty st-empty-talk"><p>' + esc(t('talkEmpty')) + '</p></div>');
    }
    h += (hub() ? '' : rowsHTML()) + '<p class="ld-note st-note">' + esc(t('note')) + '</p>';   /* in the tab the rows are the menu's tiles */
    MAIN.innerHTML = h;
    var slot = MAIN.querySelector('.st-live-slot'); if (slot && LIVEH) slot.replaceWith(LIVEH);
    /* the last log belongs to its mode: a B-roll run's log is not shown in Talking and the other way round */
    if (LIVEH) { var lk = LV.state().kind; LIVEH.setAttribute('data-other', !LV.running() && ((lk === 'broll' && m === 'talk') || (lk === 'spoken' && m === 'broll')) ? '1' : ''); }
    drawTiles(); if (VM() && m === 'broll') VM().frames();
    W.scrollTo(0, y); paintGo();
  }
  if (W.addEventListener) W.addEventListener('lowi:invite', soon);
  function soon() { if (!PEND) PEND = (W.requestAnimationFrame || setTimeout)(paint); }
  function drawTiles() { var v = VM(); if (!v || !MAIN) return; MAIN.querySelectorAll('.st-tile canvas').forEach(function (cv) { var i = +cv.closest('.st-tile').dataset.i; v.drawPart(cv, i); }); }

  /* ---------- the dock: the one field and the one gold button ---------- */
  function fieldEl() { return D.getElementById('stAsk'); }
  function fieldVal() { var f = fieldEl(); return f ? f.value.trim() : ''; }
  function dockHTML() {
    var mic = !!(W.SpeechRecognition || W.webkitSpeechRecognition);
    /* the three chips say what the gold button will do with the field and let you change it (review, 10 Dec 2026: a copied viral text
       starting with "how" or "is" went to Knowledge, a long topic went to Remix, and nothing let you say otherwise) */
    return '<div class="st-intent" role="radiogroup" aria-label="' + esc(C.w('fWhat', L)) + '" hidden>' + [['write', 'fTopic'], ['remix', 'fViral'], ['ask', 'fAsk']].map(function (x) {
        return '<button type="button" class="ld-chip" role="radio" data-h="intent" data-v="' + x[0] + '" aria-checked="false">' + esc(C.w(x[1], L)) + '</button>'; }).join('') + '</div>' +
      '<div class="st-fwrap' + (mic ? ' has-mic' : '') + '"><textarea id="stAsk" class="ld-field st-field" rows="1" maxlength="2000" enterkeyhint="' + (COARSE ? 'enter' : 'go') + '" placeholder="' + esc(t(W.innerWidth && W.innerWidth < 360 ? 'fieldS' : 'field')) + '" aria-label="' + esc(t('field')) + '"></textarea>' +
      '<button type="button" class="st-fx st-clear" data-h="clear" aria-label="' + esc(t('clear')) + '" hidden>' + (W.LowiDesign ? W.LowiDesign.icon('close') : '×') + '</button>' +
      (mic ? '<button type="button" class="st-fx st-mic" data-h="mic" aria-label="' + esc(t('mic')) + '">' + ic('mic') + '</button>' : '') + '</div>' +
      '<button type="button" class="st-go" data-h="go"><span class="st-go-tx"><b></b><small></small></span><span class="st-go-d" aria-hidden="true"></span></button>';
  }
  function paintGo() {
    if (!DOCK) return;
    var st = LV ? LV.state() : {}, m = mode(), noRoll = m === 'broll' && !hasRoll(), a = A() || {};
    var n = m === 'talk' ? talkN() : parts().length, txt = fieldVal(), intent = C.intentOf(txt, {force: FORCE});
    var rn = st.n || n, rd = st.ready || 0;
    if (st.running && QUEUE && QUEUE.length > 1) { rn = 0; rd = st.ready || 0; QUEUE.forEach(function (q, k) { rn += q.length; if (k < RUNI) rd += q.length; }); }
    var g = C.goLabel(intent, {n: st.running ? rn : n, noRoll: noRoll && !st.running, running: st.running, ready: rd, secs: st.secs, kind: st.running && st.kind === 'ask' ? 'ask' : m === 'talk' ? 'spoken' : 'broll', textLang: a.lang || L}, L);
    var b = DOCK.querySelector('.st-go'); b.querySelector('b').textContent = g.title; b.querySelector('small').textContent = g.sub; b.querySelector('.st-go-d').textContent = g.glyph;
    b.setAttribute('aria-label', g.title + '. ' + g.sub); b.classList.toggle('is-stop', !!st.running);
    var fw = DOCK.querySelector('.st-fwrap'); fw.hidden = noRoll && !st.running;
    var cl = DOCK.querySelector('.st-clear'); if (cl) cl.hidden = !txt;
    var ch = DOCK.querySelector('.st-intent'); if (ch) { ch.hidden = !txt || !!st.running || (noRoll && !st.running); ch.querySelectorAll('[data-v]').forEach(function (x) { var on = x.dataset.v === intent; x.classList.toggle('is-on', on); x.setAttribute('aria-checked', on); }); }
    DOCK.classList.toggle('is-tall', D.activeElement === fieldEl());
  }
  /* the typed text stays readable after the keyboard goes down too: one line cut in half read as a broken field (walk at 320x568, 10 Dec 2026) */
  function grow() { var f = fieldEl(); if (!f) return; f.style.height = ''; if (D.activeElement === f || f.value) { f.style.height = Math.min(f.scrollHeight, 4 * 22 + 20) + 'px'; if (D.activeElement !== f) f.scrollTop = 0; } }
  var REC = null;
  function micTap() {
    var SR = W.SpeechRecognition || W.webkitSpeechRecognition, f = fieldEl(); if (!SR || !f) return;
    if (REC) { try { REC.stop(); } catch (e) { } REC = null; DOCK.classList.remove('is-mic'); return; }
    try { REC = new SR(); REC.lang = {en: 'en-US', de: 'de-DE', es: 'es-ES'}[L] || 'en-US'; REC.interimResults = false;
      REC.onresult = function (e) { var s = ''; for (var i = e.resultIndex; i < e.results.length; i++) s += e.results[i][0].transcript; if (s) { f.value = (f.value ? f.value.replace(/\s+$/, '') + ' ' : '') + s.trim(); grow(); paintGo(); } };
      REC.onend = function () { REC = null; DOCK.classList.remove('is-mic'); }; REC.start(); DOCK.classList.add('is-mic'); } catch (e) { REC = null; }
  }

  /* ---------- Write, Remix, Ask, Stop ---------- */
  function gateOk() { if (W.StudioMember && W.StudioMember.ok && W.StudioMember.ok() === false) { W.StudioMember.sheet('ai'); return false; } return true; }
  function avoidOf(a) { return (a.vmSeen || []).slice(0, 40); }   /* the last 40 replaced; live-core puts the texts now on the targets first, ≤60 in all */
  /* the texts now on the roll's OTHER parts (not being rewritten) go first into avoid: two parts of one roll never get the same words
     (integration, 10 Dec 2026: run 2 of a 13-part Write and a Part page "New text" could pick a text another part already shows) */
  function othersOf(skip) { return parts().map(function (c, i) { return skip[i] ? '' : String(c.text || '').trim(); }).filter(Boolean); }
  function avoidFor(a, skip) { return othersOf(skip).concat(avoidOf(a)); }
  function go() {
    if (LV.running()) { LV.stop(); return; }
    var m = mode(), txt = fieldVal(), intent = C.intentOf(txt, {force: FORCE});
    if (m === 'broll' && !hasRoll()) return pickFiles();
    if (!gateOk()) return;
    if (intent === 'ask') { LV.ask(txt); afterStart(); return; }
    write({ask: intent === 'write' ? txt : '', paste: intent === 'remix' ? txt : ''});
  }
  function write(o) {
    var a = A(); if (!a || LV.running()) return;
    if (!gateOk()) return;
    var m = mode(), pool = C.poolOf(a, swipePool(), m === 'talk' ? 'spoken' : 'broll');
    if (m === 'talk') { QUEUE = null; ONE = null; if (LV.run({kind: 'spoken', n: talkN(), ask: o.ask, paste: o.paste, account: a, pool: pool, avoid: talkTexts().map(function (x) { return x.text; }).concat(avoidOf(a)), lang: a.lang})) { TALKRUN = ''; afterStart(); } return; }
    var r = rid(), cs = parts(), all = cs.map(function (c, i) { return {id: r + ':' + i, sec: c.sec || Math.round(c.end - c.start) || 7, text: c.text || '', i: i}; });
    if (!all.length) return;
    QUEUE = []; for (var k = 0; k < all.length; k += 12) QUEUE.push(all.slice(k, k + 12));
    RUNI = 0; QUEUE.o = o; QUEUE.rid = r; QUEUE.sum = {n: 0, r: 0, ms: 0}; ONE = null; nextRun();
  }
  function nextRun() {
    var a = A(), b = QUEUE && QUEUE[RUNI]; if (!a || !b) { QUEUE = null; return; }
    WAIT = {rid: QUEUE.rid, idx: {}}; b.forEach(function (x) { WAIT.idx[x.i] = 1; });
    var ok = LV.run({kind: 'broll', targets: b, ask: QUEUE.o.ask, paste: QUEUE.o.paste, account: a, pool: C.poolOf(a, swipePool(), 'broll'), avoid: avoidFor(a, WAIT.idx), lang: a.lang, rollId: QUEUE.rid, sig: VM().sig(QUEUE.rid), runOf: QUEUE.length > 1 ? {i: RUNI + 1, k: QUEUE.length, n: QUEUE.sum.n, r: QUEUE.sum.r, ms: QUEUE.sum.ms, w: !!QUEUE.sum.w, kept: QUEUE.sum.kept || 0} : null});
    if (!ok) { WAIT = null; QUEUE = null; return; }
    afterStart();
  }
  function afterStart() {
    MANUAL = false; soon();
    var tries = 0;
    (function look() {
      if (MANUAL || P.count() || !LIVEH) return;
      if ((LIVEH.hidden || !LIVEH.isConnected) && ++tries < 12) { setTimeout(look, 80); return; }
      if (LIVEH.hidden) return;
      var y = LIVEH.getBoundingClientRect().top + W.scrollY - (10 + 46 + 12);
      try { W.scrollTo({top: Math.max(0, y), behavior: REDUCED ? 'auto' : 'smooth'}); } catch (e) { W.scrollTo(0, Math.max(0, y)); }
    })();
  }
  var TALKRUN = '';
  /* a text's "why": its structure, the point the Editor read and its scores. Each alternative carries its own (alt[text]): an alternative
     never shows the scores of the text it replaces (review, 10 Dec 2026) */
  function why1(d, base) {
    var vm = LV.state().vm, dn = d.donor && d.donor.id ? d.donor : base && base.donor || null, ex = dn && vm && vm.ex ? vm.ex[dn.id] : null;
    return {donor: dn, pattern: d.pattern || (base && base.pattern) || (ex && ex.pattern) || '', beats: (ex && ex.beats) || (base && base.beats) || [], point: d.point || '', s: d.s || {}, checked: d.checked !== false};
  }
  function whyOf(d) {
    var y = why1(d), alt = {};
    (d.alts || []).forEach(function (x) { if (x && typeof x === 'object' && x.text) alt[String(x.text).trim()] = why1(x, y); });
    y.alt = alt; return y;
  }
  /* the why of alternative `txt` of a part whose why is `y` */
  function altWhy(y, txt) { var a = y && y.alt && y.alt[String(txt || '').trim()]; if (!a) return null; var o = Object.assign({}, a), rest = {}; for (var k in y.alt) if (k !== String(txt).trim()) rest[k] = y.alt[k]; o.alt = rest; return o; }
  function altsOf(d) { return (d.alts || []).map(function (x) { return typeof x === 'string' ? x : x && x.text; }).filter(Boolean).slice(0, 6); }
  function mkTalk(d) { return {id: 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), text: String(d.text || '').trim(), at: Date.now(), outline: outlineOf(d), why: whyOf(d), alts: altsOf(d)}; }
  /* a text from the run lands on its part (the cut was checked by live.js) or on the Talking list */
  function landText(d, run) {
    var a = A(); if (!a || (run.account && a.id !== run.account)) return;
    if (run.kind === 'broll') {
      var m = String(d.target || '').match(/^(.*):(\d+)$/); if (!m) return; var i = +m[2];
      if (VM().setText(m[1], i, d.text, {why: whyOf(d), alts: altsOf(d)})) { FLASH[i] = Date.now(); if (WAIT && WAIT.idx) delete WAIT.idx[i];
        /* the open Part page shows the new words in its field too (else leaving the field would put the old words back) */
        var pt = PARTI === i && m[1] === rid() ? D.getElementById('stPtx') : null; if (pt && D.activeElement !== pt) pt.value = d.text; if (PARTI === i) partWhy(); }
      return;
    }
    var l = talkTexts();
    if (ONE && ONE.run === run.id) {   /* one new text for the camera's ↻ at the end of the list */
      var j = -1; l.forEach(function (x, k) { if (x.id === ONE.id) j = k; }); var nx = mkTalk(d);
      if (j >= 0 && !(W.StudioSpoken && W.StudioSpoken.takes(l[j].id))) { if (l[j].text) W.StudioAcc.seen(l[j].text); l[j] = nx; } else l.unshift(nx);
      saveAcc(); var cb = ONE.done; ONE = null; if (cb) try { cb(); } catch (e) { } soon(); return;
    }
    if (TALKRUN !== run.id) {   /* the first text of a run replaces the cards that have no recording; recorded takes keep their own text */
      TALKRUN = run.id; var keep = [], sp0 = W.StudioSpoken, known = !(sp0 && sp0.loaded) || sp0.loaded(a.id);
      /* this account's recordings not read from the phone yet (an account switch a moment ago): nothing is dropped this time (review, 10 Dec 2026) */
      l.forEach(function (x) { if (!known || (sp0 && sp0.takes(x.id))) keep.push(x); else if (x.text) W.StudioAcc.seen(x.text); });
      l.length = 0; keep.forEach(function (x) { l.push(x); }); a.talkNew = 0;
    }
    var pos = a.talkNew || 0; l.splice(pos, 0, mkTalk(d)); a.talkNew = pos + 1; FLASH['t' + pos] = Date.now(); saveAcc();
  }
  /* done.texts brought more alternatives for a text that already landed (a passing spare added at the pick) */
  function landAlts(d, run) {
    var a = A(); if (!a || (run.account && a.id !== run.account)) return;
    if (run.kind === 'broll') {
      var m = String(d.target || '').match(/^(.*):(\d+)$/), cs = m && VM() && VM().partsOf ? VM().partsOf(m[1]) : null, c = cs && cs[+m[2]];
      if (!c || String(c.text || '').trim() !== String(d.text || '').trim() || !VM().setWhy) return;
      VM().setWhy(m[1], +m[2], Object.assign({}, c.why || {}, {alt: whyOf(d).alt}), altsOf(d)); return;
    }
    talkTexts().forEach(function (x) { if (String(x.text || '').trim() === String(d.text || '').trim()) { x.alts = altsOf(d); x.why = Object.assign({}, x.why || {}, {alt: whyOf(d).alt}); } }); saveAcc();
  }
  function runDone(fin, run) {
    var a = A();
    /* changed 10 Dec 2026 (review): the DNA's angles are no longer written into account.angles (they changed the server's DNA key, so
       the DNA was made again on nearly every run and the niche drifted), and a DNA the server only guessed (its call failed) is not shown */
    if (fin && fin.dna && a && !fin.dna.fallback) { var d = fin.dna; a.dnaView = {niche: d.niche || '', proof: d.proof || '', audience: d.audience || '', angles: (d.angles || []).slice(0, 8)}; saveAcc(); }
    var lvm0 = LV.state().vm;
    if (fin && run.kind === 'broll' && Array.isArray(fin.kept) && VM() && VM().setWhy) fin.kept.forEach(function (k) {
      var m = String(k).match(/^(.*):(\d+)$/), sl = lvm0 && lvm0.plan && (lvm0.plan.slots || []).filter(function (x) { return x.target === k; })[0]; if (!m) return;
      VM().setWhy(m[1], +m[2], {kept: true, code: sl ? C.slotFail(lvm0, sl.slot) : ''});
    });
    WAIT = null; if (a) delete a.talkNew;
    if (ONE && ONE.run === run.id) { var cb = ONE.done; ONE = null; if (cb) try { cb(); } catch (e) { } }
    var lvm = LV.state().vm || {};
    if (QUEUE && run.kind === 'broll' && RUNI + 1 < QUEUE.length && (run.state === 'ok' || run.state === 'warn') && !lvm.error) {
      QUEUE.sum.n += Object.keys(lvm.tiles || {}).length; QUEUE.sum.r += (fin && fin.rewritten) || 0; QUEUE.sum.ms += (fin && fin.ms) || 0; QUEUE.sum.w = QUEUE.sum.w || run.state === 'warn'; QUEUE.sum.kept = (QUEUE.sum.kept || 0) + ((fin && fin.kept) || []).length;
      RUNI++; setTimeout(nextRun, 400);
    }
    else { QUEUE = null; if (run.kind === 'broll' && (run.state === 'ok' || run.state === 'warn')) setTimeout(showParts, 450); }
    soon(); partLine();
  }
  /* 10 Dec 2026 (review of owner message 13): at 320x568 the finished Write left every part below the dock; the first row of parts
     scrolls up into view once, only when it is hidden and no page is open */
  function showParts() {
    var g = D.querySelector('.st-gh'), dk = D.querySelector('.st-dock'); if (!g || (W.StudioPages && StudioPages.count && StudioPages.count())) return;
    var lim = (dk ? dk.getBoundingClientRect().top : W.innerHeight) - 110; if (g.getBoundingClientRect().top <= lim) return;
    try { g.scrollIntoView({block: 'center', behavior: REDUCED ? 'auto' : 'smooth'}); } catch (e) { }
  }
  /* ↻ in the Spoken camera and its feed: the next text of the Talking list, no AI call; after the last one, a 1-text run */
  function talkNext(id, done) {
    var l = talkTexts(), i = -1; l.forEach(function (x, k) { if (x.id === id) i = k; }); if (i < 0) { if (done) done(); return; }
    var sp = W.StudioSpoken, j = -1; for (var k = i + 1; k < l.length && j < 0; k++) if (!(sp && sp.takes(l[k].id))) j = k;
    if (j > 0) { var x = l[i]; l[i] = l[j]; l[j] = x; saveAcc(); soon(); if (done) done(); return; }
    var a = A(); if (!a || LV.running() || !gateOk()) { if (done) done(); return; }
    S.toast(t('writing'));
    if (LV.run({kind: 'spoken', n: 1, account: a, pool: C.poolOf(a, swipePool(), 'spoken'), avoid: avoidOf(a).concat(l.map(function (x) { return x.text; })), lang: a.lang})) ONE = {id: id, done: done, run: lastRunId()};
    else if (done) done();
  }
  function lastRunId() { try { var o = JSON.parse(localStorage.getItem(LV.KEY) || 'null'); return o && o.id || ''; } catch (e) { return ''; } }

  /* ---------- B-rolls ---------- */
  var FILE = null;
  function pickFiles() {
    if (!FILE) { FILE = D.createElement('input'); FILE.type = 'file'; FILE.accept = 'video/*'; FILE.multiple = true; FILE.hidden = true; FILE.id = 'stFile'; D.body.appendChild(FILE);
      FILE.addEventListener('change', function () { if (FILE.files && FILE.files.length && VM()) VM().add(FILE.files); FILE.value = ''; }); }
    FILE.click();
  }

  /* ---------- the Part page ---------- */
  function partPage(i) {
    var cs = parts(), c = cs[i]; if (!c) return; PARTI = i; var r = rid(), v = VM(), sec = c.sec || Math.round(c.end - c.start);
    var pf = v.pref(), ttl = v.title(), txt = String(c.text || ''), on = W.StudioAcc.isLiked(txt), why = whyText(c);
    var html = '<div class="st-pp"><div class="st-pnav' + (cs.length < 2 ? ' is-one' : '') + '"><button type="button" class="ld-icon-btn st-pflip" data-p="prev" aria-label="' + esc(t('prevP')) + '"' + (i ? '' : ' disabled') + '>' + (W.LowiDesign ? W.LowiDesign.icon('back') : '‹') + '</button>' +
      '<div class="st-prev"><canvas id="stPcv" width="472" height="840" aria-label="' + esc(t('partA', {k: i + 1})) + '"></canvas></div>' +
      '<button type="button" class="ld-icon-btn st-pflip" data-p="next" aria-label="' + esc(t('nextP')) + '"' + (i < cs.length - 1 ? '' : ' disabled') + '>' + (W.LowiDesign ? W.LowiDesign.icon('chev') : '›') + '</button></div>' +
      '<p class="st-pline" aria-live="polite" hidden></p>' +
      '<textarea id="stPtx" class="ld-field st-ptext" name="st-onscreen-text" autocomplete="off" rows="3" maxlength="600" placeholder="' + esc(t('textPh')) + '" aria-label="' + esc(t('textPh')) + '">' + esc(txt) + '</textarea>' +
      '<div class="st-pacts"><button type="button" class="st-pa' + (on ? ' is-on' : '') + '" data-p="like" aria-pressed="' + on + '"><i aria-hidden="true">' + (on ? '♥' : '♡') + '</i><small>' + esc(t('like')) + '</small></button>' +
      '<button type="button" class="st-pa" data-p="new"><i aria-hidden="true">↻</i><small>' + esc(t('newT')) + '</small></button>' +
      '<button type="button" class="st-pa" data-p="save"><i aria-hidden="true">' + ic('down') + '</i><small>' + esc(t('save')) + '</small></button>' +
      /* 16 Dec 2026 (creator-style): this part's text written like a creator of the Swipe file (hidden while the server does not know it) */
      '<button type="button" class="st-pa" data-p="style"' + (W.StudioStyle && W.StudioStyle.ok() ? '' : ' hidden') + '><i aria-hidden="true">✎</i><small>' + esc(W.StudioStyle ? W.StudioStyle.t('rowL') : '') + '</small></button></div>' +
      '<button type="button" class="ld-row st-why" data-p="why" aria-expanded="false"' + (why ? '' : ' hidden') + '><span class="ld-row-tx"><b>' + esc(t('why')) + '</b></span>' + chev() + '</button><p class="st-whyb" hidden>' + esc(why) + '</p>' +
      '<p class="ld-label">' + esc(t('look')) + '</p><div class="ld-seg" role="tablist">' + ['plain', 'box'].map(function (k) { var o = (pf.look || 'plain') === k; return '<button type="button" role="tab" data-p="' + k + '" aria-selected="' + o + '" class="' + (o ? 'is-on' : '') + '">' + esc(t(k)) + '</button>'; }).join('') + '</div>' +
      '<div class="ld-fine"><button type="button" class="ld-btn ld-btn--glass" data-p="smaller" aria-label="' + esc(t('smaller')) + '">A−</button><button type="button" class="ld-btn ld-btn--glass" data-p="bigger" aria-label="' + esc(t('bigger')) + '">A+</button></div>' +
      '<div class="ld-row st-toprow"><span class="ld-row-tx"><b>' + esc(t('topLine')) + '</b><small>' + esc(String(ttl.text || '').trim() || t('topNone')) + '</small></span><button type="button" class="ld-chip' + (ttl.on ? ' is-on' : '') + '" data-p="top" aria-pressed="' + !!ttl.on + '"' + (String(ttl.text || '').trim() ? '' : ' disabled') + '>' + esc(t(ttl.on ? 'on' : 'off')) + '</button></div>' +
      '<p class="ld-note">' + esc(t('lookNote')) + '</p>' +
      '<div class="ld-list"><button type="button" class="ld-row st-row" data-p="rec"' + (txt.trim() ? '' : ' disabled') + '><span class="ld-row-ico">' + ic('rec') + '</span><span class="ld-row-tx"><b>' + esc(t('recSay')) + '</b></span>' + chev() + '</button></div></div>';
    P.push('part', {title: t('partT', {k: i + 1, s: sec}), html: html, cls: 'st-partpg', onClose: function () { PARTI = -1; soon(); }, render: function (body) { wirePart(body, r, i); }});
    if (v.frames) v.frames();      /* 30 Dec 2026: opened from a finished AI video the grid was never drawn, so the part had no picture */
    partLine();
  }
  /* "Why this text" from the part's own why: built again whenever its text changes (review, 10 Dec 2026: it kept the old text's donor
     and point after New text). A part the run kept says that nothing passed the Editor, and the most common reason. */
  function whyText(c) {
    var y = c && c.why; if (!y) return '';
    if (y.kept) { var rs = String(y.code ? C.reasonText(y.code, L, {s: c.sec || ''}) || '' : '').replace(/[\s.]+$/, '').trim(); return rs ? C.w('keptWhy', L).replace('{why}', rs) : C.w('keptWhy0', L); }
    var sc = y.s || {}, beats = (y.beats || []).map(function (b) { return C.beatText(typeof b === 'string' ? b : b && b.role, L); }).join(' → ');
    var why = y.donor ? t('whyBody', {who: y.donor.who || '', views: C.fmtViews(y.donor.views || 0), pattern: C.patternText(y.pattern, L), beats: beats ? ' · ' + beats : '', p: y.point || ''}) : '';
    return why + (why ? ' ' : '') + (!y.checked ? C.w('notChecked', L) : sc.sense ? t('whyEd', {a: sc.sense || '–', b: sc.payoff || '–', c: sc.niche || '–'}) : t('whyPass'));
  }
  function partWhy() {
    var pg = D.getElementById('pg-part'); if (!pg || PARTI < 0) return;
    var c = parts()[PARTI], w0 = whyText(c), row = pg.querySelector('.st-why'), box = pg.querySelector('.st-whyb'); if (!row || !box) return;
    box.textContent = w0; row.hidden = !w0; if (!w0) { box.hidden = true; row.setAttribute('aria-expanded', 'false'); }
  }
  function partDraw() { var cv = D.getElementById('stPcv'), v = VM(); if (cv && v && PARTI >= 0) v.drawPart(cv, PARTI); }
  /* changed 10 Dec 2026 (walk at 320x568): the line shows only while THIS part is being written; a second run of a long Write (part 13)
     said "Writing a new text…" on Part 1, which already had its text */
  function partLine() {
    var el = D.querySelector('#pg-part .st-pline'); if (!el) return;
    var st = LV.state(), run = st.running && st.kind === 'broll' && !!(WAIT && WAIT.rid === rid() && WAIT.idx[PARTI]), vm = st.vm, cur = vm && vm.steps.filter(function (s) { return s.state === 'run'; }).pop();
    el.hidden = !run; el.textContent = run ? (cur && cur.title || t('writing')) : '';
  }
  function wirePart(body, r, i) {
    var cv = body.querySelector('#stPcv'), tx = body.querySelector('#stPtx'), v = VM(), tm = 0;
    partDraw();
    var own = function () { var c0 = parts()[i]; return c0 && c0.why && c0.why.kept ? {why: null} : undefined; };   /* your own words: "nothing passed" no longer applies */
    tx.addEventListener('input', function () { clearTimeout(tm); var val = tx.value; tm = setTimeout(function () { v.setText(r, i, val, own()); partDraw(); partWhy(); }, 350); });
    tx.addEventListener('blur', function () { clearTimeout(tm); if (String((parts()[i] || {}).text || '') !== tx.value) v.setText(r, i, tx.value); });
    /* drag the text to move it (place, size and look count for every part) */
    var drag = null;
    function pos(e) { var b = cv.getBoundingClientRect(); return {x: Math.min(1, Math.max(0, (e.clientX - b.left) / b.width)), y: Math.min(1, Math.max(0, (e.clientY - b.top) / b.height))}; }
    /* the drag of the old editor, moved here: a 6 px dead zone (a tap goes to the text field), magnets on the centre lines (a small
       buzz where the phone can), kept inside the safe zone */
    var snap = (W.StudioVMCore && W.StudioVMCore.snap) || function (q) { return q; };
    cv.addEventListener('pointerdown', function (e) { var c = parts()[i]; if (!c || !String(c.text || '').trim()) return; var p = pos(e); drag = {dx: c.x - p.x, dy: c.y - p.y, sx: e.clientX, sy: e.clientY, moved: false}; try { cv.setPointerCapture(e.pointerId); } catch (x) { } e.preventDefault(); });
    cv.addEventListener('pointermove', function (e) { if (!drag) return; if (!drag.moved) { if (Math.abs(e.clientX - drag.sx) < 6 && Math.abs(e.clientY - drag.sy) < 6) return; drag.moved = true; }
      var c = parts()[i], p = pos(e), x = snap(p.x + drag.dx, 0.5, 0.035), y = snap(p.y + drag.dy, 0.5, 0.03);
      if ((x === 0.5 && c.x !== 0.5) || (y === 0.5 && c.y !== 0.5)) { try { if (navigator.vibrate) navigator.vibrate(6); } catch (x2) { } }
      c.x = x; c.y = y; v.clampClip(c); partDraw(); });
    var end = function (e) { if (!drag) return; var moved = drag.moved; drag = null; if (!moved) { if (e && e.type === 'pointerup') try { tx.focus(); } catch (x3) { } return; } var c = parts()[i], x = c.x, y = c.y; v.look(function (q) { q.x = x; q.y = y; }); partDraw(); };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    body.addEventListener('click', function (e) {
      var b = e.target.closest('[data-p]'); if (!b || b.disabled) return; var k = b.dataset.p, c = parts()[i]; if (!c) return;
      if (k === 'prev' || k === 'next') { tx.blur(); return partPage(i + (k === 'next' ? 1 : -1)); }
      if (k === 'like') { if (!String(c.text || '').trim()) return; var on = W.StudioAcc.like(c.text, 'clip'); b.classList.toggle('is-on', !!on); b.setAttribute('aria-pressed', !!on); b.querySelector('i').textContent = on ? '♥' : '♡'; return; }
      if (k === 'new') {
        var sk = {}; sk[i] = 1; var others = othersOf(sk);
        var alts = (c.alts || []).filter(function (s) { return s && s !== c.text && others.indexOf(String(s).trim()) < 0; });
        if (alts.length) { v.setText(r, i, alts[0], {alts: alts.slice(1), why: altWhy(c.why, alts[0])}); tx.value = alts[0]; partDraw(); partWhy(); return; }
        if (LV.running() || !gateOk()) return; var a = A(); if (!a) return;
        if (LV.run({kind: 'broll', targets: [{id: r + ':' + i, sec: c.sec || 7, text: c.text || '', i: i}], account: a, pool: C.poolOf(a, swipePool(), 'broll'), avoid: others.concat(avoidOf(a)), lang: a.lang, rollId: r, sig: v.sig(r)})) { WAIT = {rid: r, idx: {}}; WAIT.idx[i] = 1; partLine(); }
        return;
      }
      if (k === 'save') { tx.blur(); return v.saveOne(i); }
      if (k === 'style') { tx.blur(); return W.StudioStyle && W.StudioStyle.open({text: tx.value, from: 'part', use: function (s) { v.setText(r, i, s, own()); tx.value = s; partDraw(); partWhy(); }}); }
      if (k === 'why') { var wb = body.querySelector('.st-whyb'), o = wb.hidden; wb.hidden = !o; b.setAttribute('aria-expanded', o); return; }
      if (k === 'plain' || k === 'box') { v.pref().look = k; v.look(function (q) { q.look = k; }); body.querySelectorAll('[data-p="plain"],[data-p="box"]').forEach(function (x) { var o2 = x.dataset.p === k; x.classList.toggle('is-on', o2); x.setAttribute('aria-selected', o2); }); return partDraw(); }
      if (k === 'smaller' || k === 'bigger') { var s = Math.max(14, Math.min(40, (c.size || 24) + (k === 'bigger' ? 2 : -2))); v.pref().size = s; v.look(function (q) { q.size = s; }); return partDraw(); }
      if (k === 'top') { var tt = v.title(); tt.on = !tt.on; v.keep(); b.classList.toggle('is-on', tt.on); b.setAttribute('aria-pressed', tt.on); b.textContent = t(tt.on ? 'on' : 'off'); v.look(function () { }); return partDraw(); }
      if (k === 'rec') { tx.blur(); return v.recPart(i, r); }
    });
  }

  /* ---------- pages ---------- */
  function field(id, label, val, ph, o) { o = o || {};
    return '<label class="ld-label st-fl" for="' + id + '">' + esc(label) + '</label>' + (o.area ? '<textarea id="' + id + '" class="ld-field st-area" rows="' + (o.rows || 4) + '" maxlength="' + (o.max || 4000) + '" placeholder="' + esc(ph || '') + '">' + esc(val || '') + '</textarea>'
      : '<input id="' + id + '" class="ld-field" type="' + (o.type || 'text') + '" maxlength="' + (o.max || 300) + '" autocomplete="off" placeholder="' + esc(ph || '') + '" value="' + esc(val || '') + '">'); }
  function aboutPage() {
    var a = A() || {}, dna = a.dnaView, v = VM(), ttl = v ? v.title() : {text: ''}, best = (a.myViral || []).length;
    var knows = dna && (dna.niche || dna.audience || (dna.angles || []).length) ? '<div class="ld-card ld-card--flat st-dna">' + [['niche', dna.niche], ['proof', dna.proof], ['audience', dna.audience], ['angles', (dna.angles || []).slice(0, 4).join(' · ')]].filter(function (x) { return x[1]; }).map(function (x) { return '<p><b>' + esc(t(x[0])) + '</b> ' + esc(x[1]) + '</p>'; }).join('') + '</div>' : '<p class="ld-fine st-dna0">' + esc(t('knowsNone')) + '</p>';
    var html = field('abLink', t('ttLink'), a.link || '', 'https://www.tiktok.com/@…', {type: 'url'}) +
      '<div class="ld-list st-gap"><button type="button" class="ld-row st-row" data-ab="refresh"><span class="ld-row-ico">' + ic('refresh') + '</span><span class="ld-row-tx"><b>' + esc(t('refresh')) + '</b><small>' + esc(t('refreshS')) + '</small></span>' + chev() + '</button></div>' +
      field('abName', t('name'), a.name || '', '') + field('abHandle', t('handle'), a.handle || '', '@') + field('abBio', t('bio'), a.bio || '', '', {area: true, rows: 2, max: 400}) +
      field('abAbout', t('howWrite'), a.about || '', t('howWritePh'), {area: true, rows: 6}) +
      field('abBest', t('best'), '', t('bestPh'), {area: true, rows: 2, max: 3000}) + '<p class="ld-fine st-bestn">' + esc(best ? t('bestN', {n: best}) : '') + '</p>' +
      '<p class="ld-label">' + esc(t('textsIn')) + '</p><div class="ld-choices st-lang">' + ['en', 'de', 'es'].map(function (l) { var on = (a.lang || L) === l; return '<button type="button" class="ld-choice' + (on ? ' is-on' : '') + '" data-ab="lang" data-l="' + l + '" aria-pressed="' + on + '"><b>' + l.toUpperCase() + '</b><small>' + esc(C.w(l, L)) + '</small></button>'; }).join('') + '</div>' +
      field('abTop', t('lineTop'), ttl.text || '', t('lineTopPh'), {max: 120}) +
      '<p class="ld-label">' + esc(t('knows')) + '</p>' + knows + '<p class="ld-fine">' + esc(t('knowsNote')) + '</p>' +
      '<button type="button" class="ld-btn ld-btn--primary ld-btn--block st-absave" data-ab="save">' + esc(t('saveB')) + '</button>' +
      '<button type="button" class="st-quiet" data-ab="del">' + esc(t('delAcc')) + '</button>';
    P.push('about', {title: t('aboutT'), html: html, render: function (body) {
      var lang = a.lang || L, sure = false;
      body.addEventListener('click', function (e) {
        var b = e.target.closest('[data-ab]'); if (!b) return; var k = b.dataset.ab;
        if (k === 'lang') { lang = b.dataset.l; body.querySelectorAll('[data-ab="lang"]').forEach(function (x) { var o = x.dataset.l === lang; x.classList.toggle('is-on', o); x.setAttribute('aria-pressed', o); }); return; }
        if (k === 'refresh') { var ln = body.querySelector('#abLink').value.trim(); if (!ln) return S.toast(t('linkBad')); b.disabled = true;
          return W.StudioAcc.fetchProfile(ln).then(function (p) { ['name', 'handle', 'bio'].forEach(function (f) { if (p[f]) body.querySelector('#ab' + f.charAt(0).toUpperCase() + f.slice(1)).value = p[f]; });
            W.StudioAcc.update(a.id, {link: ln, avatar: p.avatar || a.avatar, followers: p.followers || a.followers || 0, likes: p.likes || a.likes || 0}); }, function () { S.toast(t('profFail')); }).then(function () { b.disabled = false; }); }
        if (k === 'save') return aboutSave(body, a, lang, b);
        if (k === 'del') { if (!sure) { sure = true; b.textContent = t('again'); b.classList.add('is-sure'); return; } W.StudioAcc.remove(a.id); P.back(); soon(); }
      });
    }});
  }
  function aboutSave(body, a, lang, btn) {
    var g = function (id) { return body.querySelector('#' + id).value; };
    W.StudioAcc.update(a.id, {link: g('abLink').trim(), name: g('abName').trim(), handle: g('abHandle').trim(), bio: g('abBio').trim(), about: g('abAbout').trim().slice(0, 4000), lang: lang});
    var v = VM(); if (v) { var tt = v.title(), nt = g('abTop').trim(); if (nt !== String(tt.text || '')) { tt.text = nt; if (!nt) tt.on = false; v.keep(); v.look(function () { }); } }
    var links = (g('abBest').match(/https:\/\/[^\s]+/g) || []).filter(function (u) { return /^https:\/\/([a-z0-9-]+\.)*(tiktok\.com|instagram\.com)\//i.test(u); }).slice(0, 10);
    if (!links.length) { S.toast(t('savedT')); soon(); return; }
    var acc = A(), have = {}, n = 0, out = body.querySelector('.st-bestn'); acc.myViral = acc.myViral || []; acc.myViral.forEach(function (x) { have[x.link] = 1; });
    btn.disabled = true;
    links.reduce(function (p, u) { return p.then(function () { n++; if (out) out.textContent = t('reading', {k: n, n: links.length}); if (have[u]) return;
      return S.ai({action: 'words', link: u}).then(function (j) { if (j && (j.onscreen || j.transcript || j.caption)) acc.myViral.push({link: u, onscreen: j.onscreen || '', hook: (j.onscreen || j.caption || '').split('\n')[0].slice(0, 200), transcript: (j.transcript || '').slice(0, 1000), at: Date.now()}); }, function () { }); }); }, Promise.resolve())
      .then(function () { acc.myViral = acc.myViral.slice(-10); saveAcc(); btn.disabled = false; body.querySelector('#abBest').value = ''; if (out) out.textContent = t('bestN', {n: acc.myViral.length}); S.toast(t('savedT')); soon(); });
  }
  function accountsPage() {
    var a = A(), l = W.StudioAcc.list();
    var html = '<div class="ld-list">' + l.map(function (x) { var on = a && x.id === a.id;
      return '<button type="button" class="ld-row st-acc' + (on ? ' is-on' : '') + '" data-ac="use" data-id="' + esc(x.id) + '"' + (on ? ' aria-current="true"' : '') + '>' + W.StudioAcc.avatar(x, 40) + '<span class="ld-row-tx"><b>' + esc(x.name || x.handle || '') + '</b><small>' + esc(x.handle || '') + '</small></span>' + (on ? '<span class="st-check" aria-label="' + esc(t('current')) + '">' + (W.LowiDesign ? W.LowiDesign.icon('check') : '✓') + '</span>' : '') + '</button>'; }).join('') + '</div>' +
      '<p class="ld-label">' + esc(t('addAcc')) + '</p><input id="acLink" class="ld-field" type="url" autocomplete="off" placeholder="' + esc(t('addAccPh')) + '">' +
      '<button type="button" class="ld-btn ld-btn--glass ld-btn--block st-gap" data-ac="add">' + (W.LowiDesign ? W.LowiDesign.icon('plus') : '') + esc(t('addAcc')) + '</button>' +
      '<button type="button" class="ld-btn ld-btn--glass ld-btn--block st-gap" data-ac="share">' + (W.LowiDesign ? W.LowiDesign.icon('share') : '') + esc(t('shareP')) + '</button>';
    P.push('accounts', {title: t('accounts'), html: html, render: function (body) {
      body.addEventListener('click', function (e) {
        var b = e.target.closest('[data-ac]'); if (!b) return; var k = b.dataset.ac;
        if (k === 'use') { W.StudioAcc.use(b.dataset.id); var a2 = A(); if (a2 && a2.id !== ACCID) { ACCID = a2.id; if (W.StudioSpoken && W.StudioSpoken.load) W.StudioSpoken.load(a2); } P.back(); return soon(); }
        if (k === 'add') { var ln = body.querySelector('#acLink').value.trim(), hm = ln.match(/@([A-Za-z0-9._]{2,30})/);
          if (!/^https:\/\/([a-z0-9-]+\.)*(tiktok\.com|instagram\.com)\//i.test(ln)) return S.toast(t('linkBad')); b.disabled = true;
          return W.StudioAcc.fetchProfile(ln).then(function (p) { return p; }, function () { return {}; }).then(function (p) {
            W.StudioAcc.update(null, {link: ln, name: p.name || (hm ? hm[1] : ''), handle: p.handle || (hm ? '@' + hm[1] : ''), bio: p.bio || '', avatar: p.avatar || '', followers: p.followers || 0, likes: p.likes || 0});
            P.back(); soon(); }); }
        if (k === 'share') { var cur = A() || {}, url = cur.link && /^https:\/\//.test(cur.link) ? cur.link : location.origin + location.pathname;
          if (navigator.share) return navigator.share({title: cur.name || 'Studio', url: url}).catch(function () { });
          try { navigator.clipboard.writeText(url).then(function () { S.toast(t('copied')); }); } catch (x) { } }
      });
    }});
  }
  function textsPage(tab) {
    var a = A() || {}; tab = tab || 'liked';
    var items = tab === 'liked' ? (a.liked || []).map(function (x) { return {t: x.t, src: x.s}; })
      : (a.wins || []).map(function (x) { return {t: x.t, src: x.s}; }).concat((a.drafts || []).map(function (x) { return {t: x.text, note: true}; }));
    var html = '<div class="ld-seg" role="tablist">' + ['liked', 'saved'].map(function (k) { var o = tab === k; return '<button type="button" role="tab" data-tx="tab" data-k="' + k + '" aria-selected="' + o + '" class="' + (o ? 'is-on' : '') + '">' + esc(t(k)) + '</button>'; }).join('') + '</div>' +
      (items.length ? '<div class="ld-list st-gap">' + items.map(function (x, i) { return '<div class="ld-card ld-card--flat st-txc">' + (x.note ? '<span class="ld-chip st-tag">' + esc(t('noteTag')) + '</span>' : '') + '<p>' + esc(x.t) + '</p><div class="st-cr"><button type="button" class="ld-chip" data-tx="copy" data-i="' + i + '">' + ic('copy') + esc(t('copy')) + '</button><span class="st-sp1"></span>' + W.StudioAcc.likeBtn('data-tx', 'data-i="' + i + '"', x.t) + '</div></div>'; }).join('') + '</div>'
        : '<div class="ld-card ld-card--flat st-empty st-gap"><p>' + esc(t(tab === 'liked' ? 'textsEmpty' : 'savedEmpty')) + '</p></div>');
    P.push('texts', {title: t('yourTexts'), html: html, render: function (body) {
      body.addEventListener('click', function (e) {
        var b = e.target.closest('[data-tx]'); if (!b) return; var k = b.dataset.tx, x = items[+b.dataset.i];
        if (k === 'tab') return textsPage(b.dataset.k);
        if (k === 'copy' && x) { try { navigator.clipboard.writeText(x.t).then(function () { b.textContent = t('copied'); }); } catch (er) { } return; }
        if (k === 'like' && x) { W.StudioAcc.like(x.t, x.src === 'spoken' ? 'spoken' : 'clip'); textsPage(tab); soon(); }
      });
    }});
  }
  function brollPage() {
    var n = parts().length, r = rid(), sure = false; if (!r) return;
    var html = '<div class="ld-list"><button type="button" class="ld-row st-row st-red" data-br="del"><span class="ld-row-ico">' + ic('trash') + '</span><span class="ld-row-tx"><b>' + esc(t('delB', {n: n})) + '</b><small>' + esc(t('delBS')) + '</small></span></button></div><p class="ld-note st-store" hidden></p>';
    P.push('broll', {title: t('thisB'), html: html, render: function (body) {
      /* only B-rolls use space on the phone (made videos go to the gallery): say how much, beside the one way to free it */
      try { if (navigator.storage && navigator.storage.estimate) navigator.storage.estimate().then(function (e) { var p0 = body.querySelector('.st-store'); if (!p0 || !e || e.usage == null) return; p0.textContent = t('storeMB', {n: Math.max(1, Math.round(e.usage / 1048576))}); p0.hidden = false; }, function () { }); } catch (er) { }
      body.addEventListener('click', function (e) { var b = e.target.closest('[data-br]'); if (!b) return;
        if (!sure) { sure = true; b.querySelector('b').textContent = t('again'); b.classList.add('is-sure'); return; }
        VM().del(r).then(function () { P.back(); soon(); }); });
    }});
  }
  function recsPage() {
    var a = A(); if (!a || !W.StudioSpoken) return;
    P.push('recs', {title: t('recT'), render: function (body) {
      /* the empty line sits beside the grid, not in it: spoken.js repaints its host when the takes load and wiped a line inside it (walk, 10 Dec 2026) */
      var none = D.createElement('div'); none.className = 'ld-card ld-card--flat st-empty'; none.innerHTML = '<p>' + esc(t('recEmpty')) + '</p>'; body.appendChild(none);
      var host = D.createElement('div'); host.className = 'st-recs'; body.appendChild(host); W.StudioSpoken.mount(host, a, true);
      var sync = function () { none.hidden = !!W.StudioSpoken.recorded(a); }; sync();
      if (W.MutationObserver) new W.MutationObserver(sync).observe(host, {childList: true});
    }});
  }
  function picsPage() {
    var html = '<div class="ld-list">' + row('pfood', 'food', t('pFood'), t('pFoodS')) + '</div>';
    P.push('pics', {title: t('picsT'), html: html});
  }
  function knowPage() { P.push('know', {title: t('rKnow'), render: function (body) { if (W.StudioKnowledge) W.StudioKnowledge.render(body); }}); }

  /* an editor lives in the page itself: the folder above it closes, and Back from the editor opens it again */
  function outOfFold() { var s = W.StudioSpace; FROMF = s && s.folded ? s.folded() : ''; if (FROMF && P.get('folder')) P.close('folder'); }
  /* ---------- taps ---------- */
  function onTap(e) {
    var b = e.target.closest('[data-h]'); if (!b || !ROOT) return;
    var inMain = ROOT.contains(b), inPics = b.closest('#pg-pics, #pg-talk, #pg-aimore, #pg-folder, #pg-aivids, #pg-mine, #pg-more'); if (!inMain && !inPics) return;   /* 29 Dec 2026: the More AI page too; its rows sat outside the menu and a tap did nothing */
    var k = b.dataset.h, v = VM(), a = A();
    if (k === 'about') return aboutPage();
    if (k === 'meVid') return W.StudioMe && W.StudioMe.open();
    if (k === 'sell') return W.StudioShop && W.StudioShop.open();
    if (k === 'invite') return W.LowiInvite && owner() && W.LowiInvite.owner();
    if (k === 'sellers') return W.StudioShop && owner() && W.StudioShop.owner();
    if (k === 'ccom') return W.StudioCreatorCommunity && W.StudioCreatorCommunity.open();
    if (k === 'accounts') return accountsPage();
    if (k === 'mode') { if (!a || a.mode === b.dataset.m) return; W.StudioAcc.update(a.id, {mode: b.dataset.m}); W.scrollTo(0, 0); return paint(); }
    if (k === 'add') return pickFiles();
    if (k === 'roll') { if (v && v.pick(b.dataset.id)) paint(); return; }
    if (k === 'sec') { if (!v || LV.running()) return; var s = +b.dataset.s; if (s === v.secOf(rid())) return; v.cut(s); FLASH = {}; return paint(); }
    if (k === 'many') { if (!a) return; a.talkN = +b.dataset.n; saveAcc(); return paint(); }
    if (k === 'part') return partPage(+b.dataset.i);
    if (k === 'like') { var x = b.dataset.t != null ? talkTexts()[+b.dataset.t] : parts()[+b.dataset.i]; if (!x || !x.text) return; W.StudioAcc.like(x.text, b.dataset.t != null ? 'spoken' : 'clip'); return paint(); }
    if (k === 'broll') return brollPage();
    if (k === 'saveall') return saveAll();
    if (k === 'rec') { var tx = talkTexts()[+b.dataset.i]; if (!tx || !W.StudioSpoken) return; var ol = outlineOf(tx); return W.StudioSpoken.record(a, {text: tx.text, notes: ol.join('\n')}); }
    if (k === 'tfeed') return W.StudioSpoken && W.StudioSpoken.feed(a, +b.dataset.i);
    if (k === 'camgo') { try { W.location.href = W.location.pathname; } catch (er) { } return; }
    /* 16 Dec 2026: the creator space (studio/space.js). Each tile opens the thing with the screen that already shows or edits it */
    if (k === 'csMine' || k === 'csMore') return W.StudioSpace && W.StudioSpace.door(a, k === 'csMine' ? 'mine' : 'more');
    if (k === 'csFold') return W.StudioSpace && W.StudioSpace.fold(a, b.dataset.s);
    if (k === 'aiJob') return W.StudioShelf && W.StudioShelf.open(b.dataset.id);
    if (k === 'aiAll') return W.StudioShelf && W.StudioShelf.page();
    if (k === 'csMade') return W.StudioSpace && W.StudioSpace.openMade(b.dataset.id);
    if (k === 'csTray') return W.StudioSpace && W.StudioSpace.useTray(b.dataset.k, b.dataset.id);
    if (k === 'csCard') return S.openCard && S.openCard(b.dataset.id);
    if (k === 'csText') { if (b.dataset.k !== 'talk') return textsPage(b.dataset.k); outOfFold(); HV = 'work'; if (a && a.mode !== 'talk') W.StudioAcc.update(a.id, {mode: 'talk'}); W.scrollTo(0, 0); return paint(); }
    if (k === 'csRoll') { outOfFold(); HV = 'work'; if (a && a.mode !== 'broll') W.StudioAcc.update(a.id, {mode: 'broll'}); if (v) v.pick(b.dataset.id); W.scrollTo(0, 0); return paint(); }
    if (k === 'csTake') { var ci = -1, cd = W.StudioSpace ? W.StudioSpace.data().takes.filter(function (q) { return q.id === b.dataset.id; })[0] : null; talkTexts().forEach(function (q, n) { if (cd && q.id === cd.textId) ci = n; });
      if (ci >= 0 && W.StudioSpace && ci < 9 && W.StudioSpoken && W.StudioSpoken.feed) return W.StudioSpoken.feed(a, ci); return recsPage(); }
    /* 13 Dec 2026, fourth pass: the top bar's tabs and the Download tab */
    if (k === 'tab') { var nt = b.dataset.t; if (P.get('folder')) P.close('folder'); W.scrollTo(0, 0); if (nt === HT) return; HT = nt; try { W.sessionStorage.setItem('lowi.studio.hubtab', HT); } catch (er) { } return paint(); }
    if (k === 'dlPaste') return dlPaste();
    if (k === 'dlClear') { var dx = D.getElementById('stDlIn'); if (dx) { dx.value = ''; dlPaint(); try { dx.focus(); } catch (er) { } } return; }
    if (k === 'dlCh' || k === 'dlTx' || k === 'dlVid') {
      /* a link that this card cannot use (a dimmed card): back to the field, whose line under it says why */
      if (b.closest('.st-dc.is-off')) { var df = D.getElementById('stDlIn'); if (df) try { df.focus(); } catch (er) { } return; }
      return dlPage(k === 'dlCh' ? 'ch' : k === 'dlTx' ? 'tx' : 'vid');
    }
    if (k === 'dlTalk') return W.StudioCreators && W.StudioCreators.openAll ? W.StudioCreators.openAll() : talkPage();   /* 19 Dec 2026: the chat with everything, history kept (studio/creators.js) */
    if (k === 'talkGo') return talkGo();
    if (k === 'mUp') { HV = 'work'; if (a && a.mode !== 'broll') W.StudioAcc.update(a.id, {mode: 'broll'}); W.scrollTo(0, 0); paint(); return pickFiles(); }   /* the widget's Upload: the work screen, then the file picker */
    if (k === 'mMenu') { HV = 'menu'; W.scrollTo(0, 0); paint(); var ff = FROMF; FROMF = ''; if (ff && HT === 'me' && W.StudioSpace) W.StudioSpace.fold(a, ff); return; }
    if (k === 'mWork' || k === 'mTalk') { HV = 'work'; var wm = k === 'mTalk' ? 'talk' : 'broll'; if (a && a.mode !== wm) W.StudioAcc.update(a.id, {mode: wm}); W.scrollTo(0, 0); return paint(); }
    if (k === 'recs') return recsPage();
    if (k === 'film') { try { W.LowiCompanionCam.open(); } catch (er) { } return; }
    if (k === 'swipe') return S.openSwipe && S.openSwipe();
    if (k === 'know') return knowPage();
    if (k === 'texts') return textsPage();
    if (k === 'pics') return picsPage();
    if (k === 'agent') return S.openAgent && S.openAgent();
    if (k === 'school') return W.StudioSchool && W.StudioSchool.open();
    if (k === 'mine') return W.StudioMember && W.StudioMember.mine && W.StudioMember.mine();
    if (k === 'members') return W.StudioMember && W.StudioMember.admin && W.StudioMember.admin();
    if (k === 'aiuse') return W.StudioAiUse && W.StudioAiUse.open();
    if (k === 'aimore') return aiMorePage();
    if (k === 'remix') return W.StudioRemix && W.StudioRemix.open({format: 'talk'});
    if (k === 'remixt') return W.StudioRemix && W.StudioRemix.open({format: 'text'});   /* 30 Dec 2026: nobody talks, the text says it */
    if (k === 'connect') return W.StudioConnect && W.StudioConnect.open();
    if (k === 'pme') return W.StudioAiMedia && W.StudioAiMedia.openMe();
    if (k === 'pfood') return W.StudioAiMedia && W.StudioAiMedia.openFood();
    if (k === 'axiom') return W.StudioAxiom && W.StudioAxiom.open();   /* 1 Jan 2027: drawn only once there is an engine */
    if (k === 'pcred') return W.StudioAiMedia && W.StudioAiMedia.buy();
    if (k === 'pkey') return W.StudioOwnKey && W.StudioOwnKey.open();
    if (k === 'go') return go();
    if (k === 'clear') { var f = fieldEl(); f.value = ''; FORCE = ''; grow(); paintGo(); try { f.focus(); } catch (er) { } return; }
    if (k === 'intent') { FORCE = b.dataset.v; paintGo(); return; }
    if (k === 'mic') return micTap();
  }
  function saveAll() {
    var v = VM(); if (!v) return; var s = v.saveState(); if (!s.n || s.making) return;
    if (s.ready >= s.n) return v.saveAll().then(function () { soon(); });
    v.makeAll().then(function () { soon(); });
  }

  /* ---------- start ---------- */
  function mount(root) {
    ROOT = root; MAIN = root.querySelector('#stMain'); DOCK = root.querySelector('#stDock');
    if (!MAIN) { MAIN = D.createElement('div'); MAIN.id = 'stMain'; MAIN.className = 'st-main'; root.appendChild(MAIN); }
    if (!DOCK) { DOCK = D.createElement('div'); DOCK.id = 'stDock'; root.appendChild(DOCK); }
    DOCK.className = 'st-dock'; DOCK.innerHTML = dockHTML();
    LIVEH = D.createElement('div'); LIVEH.className = 'st-live'; LIVEH.hidden = true;
    LV.mount(LIVEH);
    LV.hook({sig: function (r, kind) { return kind === 'broll' && VM() ? VM().sig(r) : ''; }, text: function (d, run) { landText(d, run); soon(); partDraw(); }, alts: function (d, run) { landAlts(d, run); soon(); },
      done: runDone, gate: function () { if (W.StudioMember) W.StudioMember.sheet('ai'); }, askWrite: function (q) { var f = fieldEl(); if (f) { f.value = q; grow(); } write({ask: q}); }});
    LV.on(function () { paintGo(); partLine(); });
    setInterval(function () { if (LV.running()) paintGo(); }, 1000);
    D.addEventListener('click', onTap);
    var f = fieldEl();
    f.addEventListener('input', function () { if (!f.value.trim()) FORCE = ''; grow(); paintGo(); });
    f.addEventListener('focus', function () { grow(); paintGo(); });
    f.addEventListener('blur', function () { setTimeout(function () { grow(); paintGo(); }, 120); });
    /* changed 10 Dec 2026 (review): Enter (or the keyboard's Go) never stops a running Write, and on a phone Enter is a new line */
    f.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && !COARSE) { e.preventDefault(); if (!LV.running()) go(); } });
    W.addEventListener('wheel', function () { if (LV.running()) MANUAL = true; }, {passive: true});
    W.addEventListener('touchmove', function () { if (LV.running()) MANUAL = true; }, {passive: true});
    if (VM()) VM().on(function (k) { if (k === 'frame') { drawTiles(); partDraw(); return; } if (k === 'save' || k === 'make' || k === 'pc') { var sb = MAIN.querySelector('.st-saveall'); if (sb) sb.outerHTML = saveHTML(); else soon(); return; } if (k === 'text' && PARTI >= 0) { partDraw(); } soon(); });
    /* another account: its recordings are read from the phone at once (review, 10 Dec 2026: a Talking Write right after a switch saw
       the old account's takes and dropped the new account's recorded cards) */
    if (W.StudioAcc) { W.StudioAcc.onChange(function () { var a1 = A(); if (a1 && a1.id !== ACCID) { ACCID = a1.id; if (W.StudioSpoken && W.StudioSpoken.load) W.StudioSpoken.load(a1); } soon(); }); W.StudioAcc.onLikes(soon); }
    if (W.StudioSpace) W.StudioSpace.on(soon);
    if (W.StudioShelf) W.StudioShelf.on(function () { if (HT === 'me') soon(); });
    if (W.StudioStyle) W.StudioStyle.on(function () { soon(); var wl = D.querySelector('#pg-part [data-p="style"]'); if (wl) wl.hidden = !W.StudioStyle.ok(); });   /* 16 Dec 2026 (creator-style): the server answered, or another creator was chosen */
    paint();
    if (VM()) VM().ready().then(function () { var v = VM(); if (!v.sel() && v.rolls().length) v.pick(v.rolls()[0].id); deep(); soon(); }); else deep();
    LV.init();
    var a = A(); if (a) ACCID = a.id; if (a && W.StudioSpoken && W.StudioSpoken.load) W.StudioSpoken.load(a);
  }
  /* #rec: Talking and the camera on the first text without a take · #broll / #clip: On-screen text · #spoken: Talking */
  function deep() {
    var h = (location.hash || '').slice(1), a = A(); if (!a || !/^(rec|broll|clip|spoken)$/.test(h)) return;
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { }
    var want = h === 'broll' || h === 'clip' ? 'broll' : 'talk'; if (a.mode !== want) W.StudioAcc.update(a.id, {mode: want});
    paint();
    if (h === 'rec' && W.StudioSpoken) { var l = talkTexts(), i = -1; l.forEach(function (x, k) { if (i < 0 && !W.StudioSpoken.takes(x.id)) i = k; }); if (i >= 0) setTimeout(function () { W.StudioSpoken.record(a, {text: l[i].text, notes: outlineOf(l[i]).join('\n')}); }, 300); }
  }
  /* changed 13 Dec 2026, fourth pass: the Swipe file draws itself into the tab (swipeHost, studio/index.html listEl), so a new list
     repaints nothing here */
  W.StudioHome = {mount: mount, words: function (link) { dlPage('tx', String(link || '')); }, repaint: function (why) { if (why === 'swipe') return; soon(); }, talkNext: talkNext, part: partPage, write: write, t: t, _T: T,
    swipeHost: function () { return SWH && SWH.isConnected ? SWH : null; }, space: function () { if (HT === 'me') soon(); }, tab: function () { return hub() && HV === 'menu' ? HT : ''; },
    /* 29 Dec 2026: the Studio's own tab in the bottom bar was tapped (../studio-frame.js): the first tab of your order, unless a page
       or an editor is open here (it stays as you left it) */
    openFirst: function () {
      if (!hub() || HV !== 'menu' || (P && P.count && P.count())) return false;
      var k = firstTab(); try { W.sessionStorage.setItem('lowi.studio.hubtab', k); } catch (er) { }
      if (k === HT) return true;
      HT = k; if (MAIN) { W.scrollTo(0, 0); paint(); } return true;
    },
    /* 20 Dec 2026: another file opens a tab of the top bar (studio/school.js: the School is a tab) */
    showTab: function (k) { if (!hub() || ['swipe', 'me', 'dl', 'school', 'you'].indexOf(k) < 0) return; HV = 'menu'; HT = k; try { W.sessionStorage.setItem('lowi.studio.hubtab', HT); } catch (er) { } if (MAIN) { W.scrollTo(0, 0); paint(); } }};
  /* 10 Dec 2026 (phase 6): with the camera screen on (studio/cam.js), this old screen is the owner's tools page (studio/owner.html,
     ?owner) only; members never get it, and nothing here reads the phone's B-rolls or recordings at open */
  var R0 = D.getElementById('st'); if (R0 && !R0.__home && !(W.StudioCam && W.StudioCam.on())) { R0.__home = 1; mount(R0); }
})(window, document);
