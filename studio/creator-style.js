/* studio/creator-style.js (16 Dec 2026, Emmanuel: "I have a topic, right? A question that I'm answering in the video ... just having the
   question as a text on screen isn't smart ... There's one creator in the swipe file. I want to be able to select him so that now when
   I paste in my text, doesn't matter what it is, it will convert it into something he would write ... I can select the swipe file. Once
   I select it, it stays, obviously, only if I change it ... there should be a section that says extract all of his videos ... and then
   it turns that all into, I don't know, a PDF or something. So now when it does create a text for us, it's more of in his style").
   "Write like": one page (studio/pages.js) with
   - the row "Write like: @creator" that opens the picker: every creator of the person's Swipe file (grouped by @name, with how many
     videos and their top views), the playlists, and "Nobody (my text as is)". The choice is kept on the account (studio/accounts.js,
     `writeLike`), so it stays until it is changed, on every phone of that account;
   - the field for ANY text (a topic, a question, a rough sentence) and one button. studio-ai "style" gets the text and up to 25 real
     texts of that creator (creator-style-core.js) and answers three options, each with Copy and Use. The person's own text stays.
   - "Get the words": every video of that creator already in the Swipe file that has no words yet is read one after the other with
     the existing studio-ai "words" (the day's limit stops it; tap again to go on; a video is never read twice), then Copy everything
     and PDF. What was read is that creator's style source. A whole TikTok channel is NOT listed (TikTok's profile page gives no video
     list without its signed app requests, DECISIONS.md 16 Dec 2026), and the button says so.
   Opened from: the creator space (studio/space.js row; Use opens the camera with the text), the camera's text bar (studio/cam.js; Use
   puts it on the video), the Part page (studio/home.js; Use puts it on that part).
   An older server answers bad_action to "style": then nothing of the writing part is shown (asked once with an empty text, which the
   server refuses before it counts anything).
   Later the same day (Emmanuel, after trying it live: "some of the text didn't even make sense ... where can I past link to his channel
   ... click on the creator even after I have uploaded one of the videos and then it says upload the whole knowledge ... all of this
   upload on the background you know I can see like the loading thingy and how many"):
   - with fewer than 3 texts of a creator the page says so beside the button, offers "Add more videos" and, when the creator is in a
     playlist, the playlist's texts as weaker background (`near`, off until switched on); the answer's `voice` shows small as "How @x writes";
   - "Add more videos from @x" (the creator box, the creator's videos page, the picker, the note beside the button): a page to paste MANY
     links at once. They are read in the BACKGROUND one after the other with the same studio-ai "words" and saved with the same
     STUDIO.shareAdd as a pasted link (a normal card of that creator with its words; no second store). The queue is kept on the phone
     (lowi.studio.style.fill.v1), so it goes on after leaving and coming back; a link that is in the Swipe file is skipped; the day's
     limit stops it until the next day, then it goes on by itself. A small bar (#styPill, "@x: 7 of 40") under the top of the Studio
     shows how far it is. A PROFILE link lists nothing (TikTok gives no video list, DECISIONS.md): the page says so and keeps the
     @name, so the pasted videos are filed under that creator. */
(function (W, D) {
  'use strict';
  var S = W.STUDIO, C = W.StudioStyleCore; if (!S || !C || W.StudioStyle) return;
  var I = {en: 0, de: 1, es: 2}[S.L] || 0, esc = S.esc;
  var T = {
    title: ['Write like', 'Schreiben wie', 'Escribir como'], back: ['Back', 'Zurück', 'Atrás'],
    q: ['Whose style should your text get?', 'In wessen Stil soll dein Text stehen?', '¿Con el estilo de quién quieres tu texto?'],
    rowL: ['Write like', 'Schreiben wie', 'Escribir como'],
    none: ['Nobody (my text as is)', 'Niemand (mein Text, wie er ist)', 'Nadie (mi texto tal cual)'], noneShort: ['Nobody', 'Niemand', 'Nadie'],
    meta: ['{n} videos · up to {v} views', '{n} Videos · bis zu {v} Aufrufe', '{n} vídeos · hasta {v} vistas'], metaN: ['{n} videos', '{n} Videos', '{n} vídeos'], meta1: ['1 video', '1 Video', '1 vídeo'], meta1v: ['1 video · {v} views', '1 Video · {v} Aufrufe', '1 vídeo · {v} vistas'],
    gone: ['No videos saved any more', 'Keine Videos mehr gespeichert', 'Ya no hay vídeos guardados'],
    textL: ['Your text', 'Dein Text', 'Tu texto'],
    ph: ['Paste or type anything: a topic, a question, a rough sentence', 'Füg irgendwas ein oder tipp es: ein Thema, eine Frage, einen groben Satz', 'Pega o escribe lo que sea: un tema, una pregunta, una frase suelta'],
    go: ['Write it like {h}', 'Schreib es wie {h}', 'Escríbelo como {h}'], choose: ['Choose who to write like', 'Wähl, wie wer du schreibst', 'Elige como quién escribir'],
    wait: ['Writing 3 versions…', 'Schreibe 3 Versionen…', 'Escribiendo 3 versiones…'],
    optH: ['Pick one', 'Such dir eine aus', 'Elige una'], optN: ['Version {n}', 'Version {n}', 'Versión {n}'],
    copy: ['Copy', 'Kopieren', 'Copiar'], copied: ['Copied', 'Kopiert', 'Copiado'], use: ['Use', 'Nehmen', 'Usar'],
    mine: ['Your own text', 'Dein eigener Text', 'Tu propio texto'],
    from: ['Written from {n} real texts by {h} in your Swipe file. Read it before you post.', 'Geschrieben aus {n} echten Texten von {h} in deiner Swipe-Datei. Lies es, bevor du postest.', 'Escrito a partir de {n} textos reales de {h} en tu archivo de swipe. Léelo antes de publicar.'],
    useCam: ['Use opens the camera with this text.', 'Nehmen öffnet die Kamera mit diesem Text.', 'Usar abre la cámara con este texto.'],
    noText: ['Type or paste your text first.', 'Tipp oder füg zuerst deinen Text ein.', 'Primero escribe o pega tu texto.'],
    noEx: ['No text of {h} is saved yet. Get the words of the videos first.', 'Von {h} ist noch kein Text gespeichert. Hol zuerst den Text der Videos.', 'Aún no hay ningún texto de {h}. Primero lee el texto de los vídeos.'],
    emptyT: ['Save a few videos from someone first', 'Speicher zuerst ein paar Videos von jemandem', 'Primero guarda algunos vídeos de alguien'],
    emptyS: ['Paste a video link in the Swipe file. Then your texts can be written like that creator.', 'Füg in der Swipe-Datei einen Videolink ein. Dann können deine Texte wie dieser Creator geschrieben werden.', 'Pega un enlace de vídeo en el archivo de swipe. Así tus textos se escriben como ese creador.'],
    emptyB: ['Open the Swipe file', 'Swipe-Datei öffnen', 'Abrir el archivo de swipe'],
    secC: ['Creators in your Swipe file', 'Creator in deiner Swipe-Datei', 'Creadores en tu archivo de swipe'], secP: ['Playlists', 'Playlists', 'Listas'],
    limit: ['That is enough for today. Try again tomorrow.', 'Für heute ist genug. Morgen wieder.', 'Por hoy es suficiente. Mañana otra vez.'],
    fail: ['That did not work. Try again in a moment.', 'Das hat nicht geklappt. Versuch es gleich nochmal.', 'No funcionó. Inténtalo de nuevo en un momento.'],
    chip: ['Write like…', 'Schreiben wie…', 'Escribir como…'], chipH: ['Like {h}', 'Wie {h}', 'Como {h}'],
    spT: ['Text for a video', 'Text für ein Video', 'Texto para un vídeo'], spS: ['Written like {h}', 'Geschrieben wie {h}', 'Escrito como {h}'], spS0: ['Choose whose style it gets', 'Wähl, in wessen Stil', 'Elige con qué estilo'], spOne: ['Text like {h}', 'Text wie {h}', 'Texto como {h}'],
    /* the creator's videos and their words */
    srcT: ['Learn the style of {h}', 'Den Stil von {h} lernen', 'Aprender el estilo de {h}'],
    srcS: ['{n} videos saved · {w} with their words', '{n} Videos gespeichert · {w} mit Text', '{n} vídeos guardados · {w} con su texto'],
    srcRow: ['Videos of {h}', 'Videos von {h}', 'Vídeos de {h}'], srcRowS: ['{w} of {n} with their words', '{w} von {n} mit Text', '{w} de {n} con su texto'],
    get: ['Get the words of the other {n}', 'Text der anderen {n} holen', 'Leer el texto de los otros {n}'], getAll: ['Get the words of all {n} videos', 'Text aller {n} Videos holen', 'Leer el texto de los {n} vídeos'], get1: ['Get the words of 1 video', 'Text von 1 Video holen', 'Leer el texto de 1 vídeo'],
    getS: ['Only the videos you saved from {h}. A whole TikTok channel cannot be read yet: save the videos with Paste link.', 'Nur die Videos, die du von {h} gespeichert hast. Ein ganzer TikTok-Kanal lässt sich noch nicht lesen: speicher die Videos mit Link einfügen.', 'Solo los vídeos que guardaste de {h}. Un canal entero de TikTok aún no se puede leer: guarda los vídeos con Pegar enlace.'],
    getSP: ['Only the videos in this playlist. A whole TikTok channel cannot be read yet: save the videos with Paste link.', 'Nur die Videos in dieser Playlist. Ein ganzer TikTok-Kanal lässt sich noch nicht lesen: speicher die Videos mit Link einfügen.', 'Solo los vídeos de esta lista. Un canal entero de TikTok aún no se puede leer: guarda los vídeos con Pegar enlace.'],
    prog: ['Reading {i} of {n}…', 'Lese {i} von {n}…', 'Leyendo {i} de {n}…'], stop: ['Stop', 'Stopp', 'Parar'],
    capMsg: ['That is enough for today. Left for tomorrow: {n}. Tap again then.', 'Für heute ist genug. Für morgen übrig: {n}. Tipp dann nochmal.', 'Por hoy es suficiente. Quedan para mañana: {n}. Toca otra vez entonces.'],
    allRead: ['All videos are read.', 'Alle Videos sind gelesen.', 'Todos los vídeos están leídos.'],
    someNone: ['{k} had no words to read.', '{k} hatten keinen Text zum Lesen.', '{k} no tenían texto que leer.'],
    someFail: ['{k} could not be read. Tap again to retry.', '{k} ließen sich nicht lesen. Tipp nochmal.', '{k} no se pudieron leer. Toca otra vez.'],
    copyAll: ['Copy everything', 'Alles kopieren', 'Copiar todo'], pdf: ['PDF', 'PDF', 'PDF'], pdfWait: ['Making the PDF…', 'Erstelle das PDF…', 'Creando el PDF…'],
    setAs: ['Write like {h}', 'Schreiben wie {h}', 'Escribir como {h}'], isSet: ['Your texts are written like {h}', 'Deine Texte werden wie {h} geschrieben', 'Tus textos se escriben como {h}'],
    /* fewer than 3 texts; the playlist as background; how the creator writes */
    few1: ['Only 1 text from {h}. Save more of their videos for a closer match.', 'Nur 1 Text von {h}. Speicher mehr Videos von {h}, dann trifft es den Stil besser.', 'Solo 1 texto de {h}. Guarda más vídeos de {h} para acertar mejor el estilo.'],
    fewN: ['Only {n} texts from {h}. Save more of their videos for a closer match.', 'Nur {n} Texte von {h}. Speicher mehr Videos von {h}, dann trifft es den Stil besser.', 'Solo {n} textos de {h}. Guarda más vídeos de {h} para acertar mejor el estilo.'],
    few0: ['No text from {h} yet. Add videos, or get the words of the saved ones.', 'Noch kein Text von {h}. Füg Videos hinzu oder hol den Text der gespeicherten.', 'Aún no hay texto de {h}. Añade vídeos o lee el texto de los guardados.'],
    fewP: ['Only {n} of the videos in this playlist have text. More videos in it give a closer match.', 'Nur {n} der Videos in dieser Playlist haben Text. Mehr Videos darin treffen den Stil besser.', 'Solo {n} de los vídeos de esta lista tienen texto. Con más vídeos se acierta mejor el estilo.'],
    near: ['Also learn from the playlist {p}', 'Auch von der Playlist {p} lernen', 'Aprender también de la lista {p}'],
    nearS: ['{n} texts by other creators of the same kind. They count less than {h}.', '{n} Texte von anderen Creatorn derselben Art. Sie zählen weniger als {h}.', '{n} textos de otros creadores del mismo tipo. Cuentan menos que {h}.'],
    voiceH: ['How {h} writes', 'So schreibt {h}', 'Así escribe {h}'],
    from1: ['Written from 1 real text by {h} in your Swipe file. Read it before you post.', 'Geschrieben aus 1 echten Text von {h} in deiner Swipe-Datei. Lies es, bevor du postest.', 'Escrito a partir de 1 texto real de {h} en tu archivo de swipe. Léelo antes de publicar.'],
    fromNear: ['Background: {n} texts from the playlist.', 'Hintergrund: {n} Texte aus der Playlist.', 'Fondo: {n} textos de la lista.'],
    /* add more videos of a creator, in the background */
    add: ['Add more videos from {h}', 'Mehr Videos von {h} hinzufügen', 'Añadir más vídeos de {h}'],
    fT: ['Add videos', 'Videos hinzufügen', 'Añadir vídeos'], fH0: ['Add videos from a creator', 'Videos von einem Creator hinzufügen', 'Añadir vídeos de un creador'],
    fS: ['Paste as many video links as you like: one per line, or in the middle of other text. TikTok and Instagram.', 'Füg so viele Videolinks ein, wie du willst: einer pro Zeile oder mitten in anderem Text. TikTok und Instagram.', 'Pega todos los enlaces de vídeo que quieras: uno por línea o en medio de otro texto. TikTok e Instagram.'],
    fL: ['Video links', 'Videolinks', 'Enlaces de vídeo'], fPaste: ['Paste', 'Einfügen', 'Pegar'],
    fFound: ['{n} new videos found', '{n} neue Videos gefunden', '{n} vídeos nuevos encontrados'], fFound1: ['1 new video found', '1 neues Video gefunden', '1 vídeo nuevo encontrado'],
    fHave: ['already saved: {k}', 'schon gespeichert: {k}', 'ya guardados: {k}'], fMax: ['Only the first {n} are added now.', 'Jetzt kommen nur die ersten {n} dazu.', 'Ahora solo se añaden los primeros {n}.'],
    fNone: ['No video link in there yet.', 'Da ist noch kein Videolink drin.', 'Aún no hay ningún enlace de vídeo.'],
    fGo: ['Add {n} videos in the background', '{n} Videos im Hintergrund hinzufügen', 'Añadir {n} vídeos en segundo plano'], fGo1: ['Add 1 video in the background', '1 Video im Hintergrund hinzufügen', 'Añadir 1 vídeo en segundo plano'], fGo0: ['Add videos', 'Videos hinzufügen', 'Añadir vídeos'],
    fBg: ['You can do other things meanwhile. The small bar at the top shows how far it is.', 'Du kannst solange etwas anderes machen. Der kleine Balken oben zeigt, wie weit es ist.', 'Mientras tanto puedes hacer otra cosa. La barrita de arriba muestra cuánto falta.'],
    fProf: ['A whole channel cannot be listed by the app yet. The videos you paste are filed under {h}.', 'Einen ganzen Kanal kann die App noch nicht auflisten. Die Videos, die du einfügst, werden unter {h} abgelegt.', 'La app aún no puede listar un canal entero. Los vídeos que pegues se guardan con {h}.'],
    fHow: ['Many links fast: in TikTok open the profile, press and hold a video, then Copy link. On a computer, select the video links and copy them.', 'Viele Links schnell: in TikTok das Profil öffnen, ein Video gedrückt halten, dann Link kopieren. Am Computer die Videolinks markieren und kopieren.', 'Muchos enlaces rápido: en TikTok abre el perfil, mantén pulsado un vídeo y toca Copiar enlace. En un ordenador, selecciona los enlaces de los vídeos y cópialos.'],
    fOwn: ['Each video is filed under the creator it comes from.', 'Jedes Video wird bei seinem Creator abgelegt.', 'Cada vídeo se guarda con su creador.'],
    pill: ['{h}: {i} of {n}', '{h}: {i} von {n}', '{h}: {i} de {n}'], pillTom: ['tomorrow', 'morgen', 'mañana'], pillPause: ['paused', 'pausiert', 'en pausa'],
    pillA: ['Videos being added. Open', 'Videos werden hinzugefügt. Öffnen', 'Añadiendo vídeos. Abrir'],
    jRun: ['{i} of {n} added', '{i} von {n} hinzugefügt', '{i} de {n} añadidos'],
    jLimit: ['That is enough for today. Left: {n}. It goes on by itself tomorrow when the Studio is open.', 'Für heute ist genug. Übrig: {n}. Morgen geht es von selbst weiter, sobald das Studio offen ist.', 'Por hoy es suficiente. Quedan: {n}. Mañana sigue solo cuando el Studio esté abierto.'],
    jNet: ['No connection. It tries again by itself.', 'Keine Verbindung. Es versucht es von selbst wieder.', 'Sin conexión. Lo intenta de nuevo solo.'],
    jPause: ['Paused. Left: {n}.', 'Pausiert. Übrig: {n}.', 'En pausa. Quedan: {n}.'],
    jGate: ['Become a member to go on. Left: {n}.', 'Werde Mitglied, um weiterzumachen. Übrig: {n}.', 'Hazte miembro para seguir. Quedan: {n}.'],
    jSave: ['The videos could not be saved. Left: {n}.', 'Die Videos ließen sich nicht speichern. Übrig: {n}.', 'Los vídeos no se pudieron guardar. Quedan: {n}.'],
    jDone: ['Done: {s} saved with their words.', 'Fertig: {s} mit Text gespeichert.', 'Listo: {s} guardados con su texto.'], jDup: ['Already there: {k}.', 'Schon da: {k}.', 'Ya estaban: {k}.'], jFail: ['Could not be read: {k}.', 'Nicht lesbar: {k}.', 'No se pudieron leer: {k}.'],
    goOn: ['Go on', 'Weiter', 'Seguir'], drop: ['Drop the rest', 'Rest verwerfen', 'Descartar el resto'],
    lScreen: ['Text on screen', 'Text im Bild', 'Texto en pantalla'], lSaid: ['What is said', 'Was gesagt wird', 'Lo que se dice'], lCap: ['Caption', 'Beschreibung', 'Descripción'], lViews: ['views', 'Aufrufe', 'vistas']
  };
  function t(k, o) { var s = T[k][I]; if (o) for (var q in o) s = s.split('{' + q + '}').join(o[q]); return s; }
  var WKEY = 'lowi.studio.style.words.v1', OKKEY = 'lowi.studio.style.ok', NOKEY = 'lowi.studio.style.no', WMAX = 250, NEARKEY = 'lowi.studio.style.near';
  var FKEY = 'lowi.studio.style.fill.v1', FLOCK = 'lowi.studio.style.fill.run', FMAX = 200;
  var LIS = [], OK = null;   /* OK: does the server know "style"? null = not asked yet */
  function tell() { LIS.forEach(function (f) { try { f(); } catch (e) { } }); }
  function ls(k) { try { return W.localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { if (v == null) W.localStorage.removeItem(k); else W.localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  function P() { return W.StudioPages; }
  function acc() { return W.StudioAcc && W.StudioAcc.cur ? W.StudioAcc.cur() : null; }
  function sw() { return S.sw ? S.sw() : []; }
  function pls() { return S.lists ? S.lists() : []; }

  /* ---------- the words read from a creator's videos (this phone; the cards get them too where the person may change them) ---------- */
  var STORE = null;
  function store() { if (STORE) return STORE; try { var o = JSON.parse(ls(WKEY) || '{}'); STORE = o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (e) { STORE = {}; } return STORE; }
  function storePut(id, e) {
    var st = store(); st[id] = e;
    var ids = Object.keys(st); if (ids.length > WMAX) ids.sort(function (a, b) { return (st[a].at || 0) - (st[b].at || 0); }).slice(0, ids.length - WMAX).forEach(function (k) { delete st[k]; });
    if (!lsSet(WKEY, JSON.stringify(st))) { /* the phone is full: the oldest half goes, the newest stays */ ids = Object.keys(st).sort(function (a, b) { return (st[a].at || 0) - (st[b].at || 0); }); ids.slice(0, Math.ceil(ids.length / 2)).forEach(function (k) { if (k !== id) delete st[k]; }); lsSet(WKEY, JSON.stringify(st)); }
  }

  /* ---------- the choice, kept on the account ---------- */
  function raw() { var a = acc(), w = a && a.writeLike; return w && w.k && w.id ? {k: String(w.k), id: String(w.id), name: String(w.name || w.id)} : null; }
  function groups() { return {c: C.creators(sw(), store()), p: C.playlists(pls(), sw(), store())}; }
  function groupOf(sel) { if (!sel) return null; var g = groups(), all = g.c.concat(g.p); for (var i = 0; i < all.length; i++) if (C.sameSel(all[i], sel)) return all[i]; return null; }
  function sel() { return raw(); }
  function setSel(s) {
    var a = acc(); if (!a || !W.StudioAcc) return false;
    W.StudioAcc.update(a.id, {writeLike: s ? {k: s.k, id: s.id, name: s.name} : null});
    ST.opts = []; ST.err = ''; ST.voice = ''; tell(); return true;
  }
  function who(s) { s = s || sel(); return s ? s.name : ''; }
  function metaOf(g) { return g.n === 1 && !g.top ? t('meta1') : g.n === 1 ? t('meta1v', {v: S.fmtViews ? S.fmtViews(g.top) : C.fmt(g.top)}) : g.top ? t('meta', {n: g.n, v: S.fmtViews ? S.fmtViews(g.top) : C.fmt(g.top)}) : t('metaN', {n: g.n}); }

  /* ---------- does the server know "style"? ---------- */
  function probe() {
    if (OK !== null) return;
    OK = false;
    if (Date.now() - (+ls(OKKEY) || 0) < 24 * 3600e3) { OK = true; return; }
    if (Date.now() - (+ls(NOKEY) || 0) < 12 * 3600e3) return;
    var call = S.ai1 || S.ai; if (!call) return;
    var yes = function () { OK = true; lsSet(OKKEY, String(Date.now())); lsSet(NOKEY, null); tell(); };
    try { call({action: 'style', text: ''}).then(yes, function (e) {
      var m = String(e && e.message || '');
      if (m === 'bad_action') { lsSet(NOKEY, String(Date.now())); return; }
      if (m === 'bad_request') yes();
    }); } catch (e) { }
  }
  function off() { OK = false; lsSet(NOKEY, String(Date.now())); lsSet(OKKEY, null); if (P()) { P().close('styPick'); P().close('sty'); } tell(); }
  function ok() { if (OK === null) probe(); return OK === true; }

  /* ---------- the page ---------- */
  var ST = {text: '', opts: [], busy: false, err: '', n: 0, who: '', use: null, from: '', voice: '', nearN: 0}, PAGE = null;
  var chev = '<span class="ld-chev" aria-hidden="true">›</span>';
  /* over the camera the Studio's round Back is not there (studio/cam.css): these pages bring their own way back */
  function xBtn() { return D.documentElement.classList.contains('st-camone') ? '<button type="button" class="sty-x" data-sty="back" aria-label="' + esc(t('back')) + '">×</button>' : ''; }
  var PEN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.500 6.500l4 4"/></svg>';
  function rowsHTML() {
    var s = sel(), g = groupOf(s), h = who(s);
    var o = '<div class="ld-list"><button type="button" class="ld-row st-row sty-who" data-sty="pick" aria-label="' + esc(t('rowL') + ': ' + (s ? h : t('noneShort'))) + '"><span class="ld-row-tx"><b>' + esc(t('rowL') + ': ' + (s ? h : t('noneShort'))) + '</b><small>' + esc(s ? (g ? metaOf(g) : t('gone')) : t('q')) + '</small></span>' + chev + '</button>';
    if (s && g) o += '<button type="button" class="ld-row st-row" data-sty="src"><span class="ld-row-tx"><b>' + esc(t('srcRow', {h: h})) + '</b><small>' + esc(t('srcRowS', {w: g.words, n: g.n})) + '</small></span>' + chev + '</button>';
    return o + '</div>';
  }
  function outHTML() {
    var s = sel(), h = who(s), o = '';
    if (ST.busy) return '<p class="ss-st sty-st" role="status"><span class="vw-spin" aria-hidden="true"></span>' + esc(t('wait')) + '</p>';
    if (ST.err) o += '<p class="note sty-err" role="status">' + esc(ST.err) + '</p>';
    if (!ST.opts.length) return o;
    o += '<p class="ld-label">' + esc(t('optH')) + '</p>';
    ST.opts.forEach(function (x, i) {
      o += '<div class="vw-b sty-opt"><div class="vw-bh"><b>' + esc(t('optN', {n: i + 1})) + '</b><span class="sty-acts"><button type="button" class="pill" data-sty="copy" data-i="' + i + '">' + esc(t('copy')) + '</button><button type="button" class="pill sty-use" data-sty="use" data-i="' + i + '">' + esc(t('use')) + '</button></span></div><p class="vw-tx">' + esc(x) + '</p></div>';
    });
    if (ST.use) o += '<div class="vw-b sty-opt sty-mine"><div class="vw-bh"><b>' + esc(t('mine')) + '</b><span class="sty-acts"><button type="button" class="pill" data-sty="use" data-i="-1">' + esc(t('use')) + '</button></span></div><p class="vw-tx">' + esc(ST.asked || '') + '</p></div>';
    if (ST.voice) o += '<details class="sty-voice"><summary>' + esc(t('voiceH', {h: ST.who || h})) + '</summary><p class="vw-tx">' + esc(ST.voice) + '</p></details>';
    o += '<p class="note sty-from">' + esc(ST.n === 1 ? t('from1', {h: ST.who || h}) : t('from', {n: ST.n, h: ST.who || h})) + (ST.nearN ? ' ' + esc(t('fromNear', {n: ST.nearN})) : '') + (ST.from === 'space' ? ' ' + esc(t('useCam')) : '') + '</p>';
    return o;
  }
  /* fewer than 3 texts of the chosen creator: said beside the button, with the two ways to make it better */
  function nearInfo(s) {
    var r = {few: -1, texts: [], names: [], on: false}; if (!s) return r;
    var n = C.examples(C.cardsOf(s, sw(), pls()), store()).length; if (n >= C.FEW) return r;
    r.few = n; var nr = C.nearOf(s, sw(), pls()); r.texts = C.nearTexts(nr.cards, store()); r.names = nr.names; r.on = r.texts.length > 0 && ls(NEARKEY) === '1';
    return r;
  }
  function fewHTML() {
    var s = sel(), g = groupOf(s), i = nearInfo(s), h = who(s); if (!s || !g || i.few < 0) return '';
    var o = '<p class="note sty-fewp">' + esc(s.k === 'pl' ? t('fewP', {n: i.few}) : i.few === 0 ? t('few0', {h: h}) : i.few === 1 ? t('few1', {h: h}) : t('fewN', {n: i.few, h: h})) + '</p>';
    if (g.k === 'h') o += '<button type="button" class="pill sty-fewb" data-sty="fill">' + esc(t('add', {h: h})) + '</button>';
    if (i.texts.length) o += '<button type="button" class="pill sty-near' + (i.on ? ' is-on' : '') + '" data-sty="near" role="switch" aria-checked="' + i.on + '">' + (i.on ? '✓ ' : '') + esc(t('near', {p: i.names.join(', ')})) + '</button><p class="note sty-nears">' + esc(t('nearS', {n: i.texts.length, h: h})) + '</p>';
    return o;
  }
  function goLabel() { var s = sel(); return s ? t('go', {h: who(s)}) : t('choose'); }
  function paintPage() {
    if (!PAGE || !PAGE.isConnected) return;
    var r = PAGE.querySelector('.sty-rows'), o = PAGE.querySelector('.sty-out'), b = PAGE.querySelector('[data-sty="go"]');
    if (r) r.innerHTML = rowsHTML(); if (o) o.innerHTML = outHTML();
    var fw = PAGE.querySelector('.sty-few'); if (fw) { var fh = fewHTML(); if (fw.__h !== fh) { fw.__h = fh; fw.innerHTML = fh; } }
    if (b) { b.textContent = goLabel(); b.disabled = !!ST.busy; }
  }
  function open(o) {
    o = o || {}; if (!P()) return false;
    if (!ok()) return false;
    ST.use = typeof o.use === 'function' ? o.use : null; ST.from = o.from || '';
    if (o.text != null && String(o.text).trim() && String(o.text).trim() !== ST.text) { ST.text = String(o.text).trim(); ST.opts = []; ST.err = ''; }
    if (!ST.use && ST.from === 'space') ST.use = function (s) { if (W.StudioSpace && W.StudioSpace.film) W.StudioSpace.film(s); };
    var html = '<div class="sty"><div class="sty-rows"></div>' +
      '<label class="ld-label" for="styIn">' + esc(t('textL')) + '</label>' +
      '<textarea id="styIn" class="ld-field st-area sty-in" rows="4" maxlength="2000" placeholder="' + esc(t('ph')) + '">' + esc(ST.text) + '</textarea>' +
      '<button type="button" class="ld-btn ld-btn--primary ld-btn--block sty-go" data-sty="go"></button>' +
      '<div class="sty-few"></div><div class="sty-out" aria-live="polite"></div></div>';
    PAGE = P().push('sty', {title: t('title'), cls: 'sty-pg', end: xBtn(), html: html, onClose: function () { PAGE = null; }, render: function (body) {
      var f = body.querySelector('#styIn'); f.addEventListener('input', function () { ST.text = f.value; if (ST.err) { ST.err = ''; var e = body.querySelector('.sty-err'); if (e) e.remove(); } });
    }});
    paintPage();
    if (!sel() && !groups().c.length && !groups().p.length) pick();
    return true;
  }
  function field() { var f = D.getElementById('styIn'); if (f) ST.text = f.value; return String(ST.text || '').trim(); }

  /* ---------- the picker ---------- */
  function pick() {
    if (!P()) return;
    var g = groups(), s = sel();
    var row = function (x) { var on = C.sameSel(x, s); return '<button type="button" class="ld-row st-row sty-p' + (on ? ' is-on' : '') + '" role="radio" aria-checked="' + on + '" data-sty="choose" data-k="' + esc(x.k) + '" data-id="' + esc(x.id) + '"><span class="ld-row-tx"><b>' + esc(x.label) + '</b><small>' + esc((x.k === 'h' && x.name ? x.name + ' · ' : '') + metaOf(x)) + '</small></span><span class="sty-ck" aria-hidden="true">' + (on ? '✓' : '') + '</span></button>'; };
    var h = '<div class="sty" role="radiogroup" aria-label="' + esc(t('q')) + '"><p class="sty-q">' + esc(t('q')) + '</p>' +
      '<div class="ld-list"><button type="button" class="ld-row st-row sty-p' + (s ? '' : ' is-on') + '" role="radio" aria-checked="' + !s + '" data-sty="choose" data-k=""><span class="ld-row-tx"><b>' + esc(t('none')) + '</b></span><span class="sty-ck" aria-hidden="true">' + (s ? '' : '✓') + '</span></button></div>';
    if (!g.c.length && !g.p.length) h += '<div class="sty-empty"><b>' + esc(t('emptyT')) + '</b><p>' + esc(t('emptyS')) + '</p><button type="button" class="ld-btn ld-btn--glass" data-sty="toSwipe">' + esc(t('emptyB')) + '</button></div>';
    if (g.c.length) h += '<p class="ld-label">' + esc(t('secC')) + '</p><div class="ld-list">' + g.c.map(row).join('') + '</div>';
    if (g.p.length) h += '<p class="ld-label">' + esc(t('secP')) + '</p><div class="ld-list">' + g.p.map(row).join('') + '</div>';
    /* more of a creator's videos: for the chosen creator, else for whoever the pasted links name */
    var cg = s && s.k === 'h' ? groupOf(s) : null;
    h += '<div class="ld-list sty-padd"><button type="button" class="ld-row st-row" data-sty="' + (cg ? 'fill' : 'fillAny') + '"><span class="ld-row-tx"><b>' + esc(cg ? t('add', {h: cg.label}) : t('fH0')) + '</b><small>' + esc(t('fS').split(':')[0] + '.') + '</small></span>' + chev + '</button></div>';
    P().push('styPick', {title: t('title'), cls: 'sty-pg', end: xBtn(), html: h + '</div>'});
  }
  function choose(k, id) {
    var g = groups(), all = g.c.concat(g.p), x = null;
    if (k) for (var i = 0; i < all.length; i++) if (all[i].k === k && all[i].id === id) x = all[i];
    setSel(x ? C.selOf(x) : null);
    if (P()) P().close('styPick');
    paintPage();
  }

  /* ---------- write ---------- */
  function gateOk() { if (W.StudioMember && W.StudioMember.ok && W.StudioMember.ok() === false) { W.StudioMember.sheet('ai'); return false; } return true; }
  function write() {
    if (ST.busy) return;
    var s = sel(), txt = field();
    if (!s) return pick();
    if (!txt) { ST.err = t('noText'); ST.opts = []; paintPage(); var f = D.getElementById('styIn'); try { if (f) f.focus(); } catch (e) { } return; }
    var ni = nearInfo(s), body = C.request(txt, s, C.cardsOf(s, sw(), pls()), store(), null, ni.on ? ni.texts : null);
    if (!body.examples.length) { ST.err = t('noEx', {h: who(s)}); ST.opts = []; return paintPage(); }
    if (!gateOk()) return;
    ST.busy = true; ST.err = ''; ST.opts = []; ST.voice = ''; paintPage();
    return S.ai(body).then(function (j) {
      ST.busy = false; ST.opts = C.options(j, body.examples.concat(body.near || []), txt); ST.n = body.examples.length; ST.nearN = (body.near || []).length; ST.who = who(s); ST.asked = txt; ST.voice = ST.opts.length ? C.voice(j) : '';
      if (!ST.opts.length) ST.err = t('fail');
      paintPage(); var o = PAGE && PAGE.querySelector('.sty-out'); try { if (o && ST.opts.length && o.scrollIntoView) o.scrollIntoView({block: 'nearest', behavior: 'auto'}); } catch (e) { }
    }, function (e) {
      ST.busy = false; var m = String(e && e.message || '');
      if (m === 'bad_action') return off();
      if ((m === 'members_only' || m === 'sign_in') && W.StudioMember) { paintPage(); W.StudioMember.sheet('ai'); return; }
      ST.err = (W.StudioHelper && W.StudioHelper.why(e)) || (m === 'limit' ? t('limit') : t('fail')); paintPage();
    });
  }
  function useOpt(i) {
    var s = i < 0 ? (ST.asked || field()) : ST.opts[i]; if (!s) return;
    var u = ST.use;
    if (P()) P().close('sty');
    if (u) { try { u(s); } catch (e) { } } else if (S.copy) S.copy(s).then(function (okc) { if (okc !== false) S.toast(t('copied')); }, function () { });
  }
  function copyBtn(b, txt) {
    var lab = b.textContent, done = function () { b.textContent = t('copied'); setTimeout(function () { if (b.isConnected) b.textContent = lab; }, 1400); };
    (S.copy ? S.copy(txt) : W.navigator.clipboard.writeText(txt).then(function () { return true; })).then(function (okc) { if (okc !== false) done(); }, function () { });
  }

  /* ---------- a creator's videos: get their words, copy, PDF ---------- */
  var RUN = null, MSG = {};   /* RUN: {key, i, n, stop} while videos are read; MSG[key]: the line after a run */
  function selFromKey(key) { var g = groups(), all = g.c.concat(g.p); for (var i = 0; i < all.length; i++) if (all[i].key === key) return all[i]; return null; }
  function srcHTML(g) {
    if (!g) return '';
    var s = C.selOf(g), cards = C.cardsOf(s, sw(), pls()), miss = C.missing(cards, store()), run = RUN && RUN.key === g.key ? RUN : null, cur = sel(), on = C.sameSel(cur, s), h = g.label;
    var o = '<div class="sty-src" data-key="' + esc(g.key) + '"><div class="sty-src-h"><b>' + esc(t('srcT', {h: h})) + '</b><small>' + esc(t('srcS', {n: g.n, w: g.words})) + '</small></div>';
    if (run) o += '<p class="ss-st sty-st" role="status"><span class="vw-spin" aria-hidden="true"></span><span>' + esc(t('prog', {i: Math.min(run.n, run.i + 1), n: run.n})) + '</span><button type="button" class="pill" data-sty="stop">' + esc(t('stop')) + '</button></p>';
    else if (miss.length) o += '<button type="button" class="ld-btn ld-btn--primary ld-btn--block" data-sty="get"' + (RUN ? ' disabled' : '') + '>' + esc(miss.length === 1 ? t('get1') : g.words ? t('get', {n: miss.length}) : t('getAll', {n: miss.length})) + '</button>';
    if (!run && MSG[g.key]) o += '<p class="note sty-msg" role="status">' + esc(MSG[g.key]) + '</p>';
    if (!run && W.StudioFind && (g.k === 'pl' || MSG[g.key] || !miss.length)) o += W.StudioFind.line(cards, g.k === 'pl' ? g.id : g.key);   /* 31 Dec 2026: what the app cannot read, the person's own assistant looks for */
    o += '<p class="note sty-hon">' + esc(g.k === 'pl' ? t('getSP') : t('getS', {h: h})) + '</p>';
    if (g.k === 'h') o += '<button type="button" class="ld-btn ld-btn--glass ld-btn--block sty-addb" data-sty="fill">' + esc(t('add', {h: h})) + '</button>' + jobHTML(C.fillJob(fst(), g.key), true);
    o += '<div class="sty-src-a">' + (g.words ? '<button type="button" class="pill" data-sty="copyall">' + esc(t('copyAll')) + '</button><button type="button" class="pill" data-sty="pdf">' + esc(t('pdf')) + '</button>' : '') +
      (ok() ? '<button type="button" class="pill sty-set' + (on ? ' is-on' : '') + '" data-sty="setas" aria-pressed="' + on + '">' + (on ? '✓ ' : '') + esc(t('setAs', {h: h})) + '</button>' : '') + '</div></div>';
    return o;
  }
  function repaintSrc() {
    D.querySelectorAll('.sty-src[data-key]').forEach(function (el) { var g = selFromKey(el.getAttribute('data-key')); if (g) el.outerHTML = srcHTML(g); else el.remove(); });
    paintPage();
  }
  function srcPage(g) { if (!P() || !g) return; P().push('stySrc', {title: g.label, cls: 'sty-pg', end: xBtn(), html: '<div class="sty">' + srcHTML(g) + '</div>'}); }
  function getWords(key) {
    if (RUN) return Promise.resolve(null);
    var g = selFromKey(key); if (!g) return Promise.resolve(null);
    if (!gateOk()) return Promise.resolve(null);
    var queue = C.missing(C.cardsOf(C.selOf(g), sw(), pls()), store()); if (!queue.length) return Promise.resolve(null);
    var run = RUN = {key: key, i: 0, n: queue.length, stop: false}, keep = []; delete MSG[key]; repaintSrc();
    return C.extract(queue, {
      ai: function (link) { return S.ai({action: 'words', link: link}); },
      put: function (id, e, j) { storePut(id, e); if (!e.none) keep.push({id: id, p: {onscreen: e.o, transcript: e.t, caption: String(j.caption || '').slice(0, 2200) || undefined, transcribed: true}}); },
      step: function (i) { run.i = i; repaintSrc(); },
      stop: function () { return run.stop; }
    }).then(function (r) {
      RUN = null;
      var none = r.done - r.got - r.fail, left = C.missing(C.cardsOf(C.selOf(g), sw(), pls()), store()).length, m = [];
      if (r.stop === 'limit') m.push(t('capMsg', {n: left})); else if (r.stop !== 'gate' && r.stop !== 'stopped' && !left) m.push(t('allRead'));
      if (none > 0) m.push(t('someNone', {k: none})); if (r.fail > 0) m.push(t('someFail', {k: r.fail}));
      if (r.stop === 'connect' && W.StudioHelper) m.push(W.StudioHelper.why('connect_first'));
      MSG[key] = m.join(' ');
      /* the cards the person may change get their words too (the owner's Swipe file, a member's own saved videos): one save for all */
      var done = function () { repaintSrc(); tell(); if (r.stop === 'gate' && W.StudioMember) W.StudioMember.sheet('ai'); return r; };
      if (keep.length && S.cardWords) return Promise.resolve().then(function () { return S.cardWords(keep); }).then(done, done);
      return done();
    });
  }
  function labels() { return {screen: t('lScreen'), said: t('lSaid'), cap: t('lCap'), views: t('lViews')}; }
  function docOf(g) { return C.doc(C.cardsOf(C.selOf(g), sw(), pls()), store(), labels()); }
  /* the same PDF library and letters as the transcripts' PDF (studio/video-words.js): loaded only when PDF is tapped */
  function jspdf() {
    if (W.jspdf) return Promise.resolve(W.jspdf);
    return new Promise(function (ok, no) { var sc = D.createElement('script'); sc.src = '../vendor/jspdf-2.5.2.umd.min.js'; sc.onload = function () { ok(W.jspdf); }; sc.onerror = no; D.head.appendChild(sc); });
  }
  function latin(x) { return String(x || '').replace(/[\u2018\u2019\u201a]/g, "'").replace(/[\u201c\u201d\u201e]/g, '"').replace(/[\u2013\u2014]/g, '-').replace(/\u2026/g, '...').normalize('NFC').replace(/[^\x09\x0a\x0d\x20-\x7e\xa0-\xff]/g, ''); }
  function pdf(g, btn) {
    var d = docOf(g), lat = latin, lab = btn.textContent; btn.disabled = true; btn.textContent = t('pdfWait');
    var end = function () { if (btn.isConnected) { btn.disabled = false; btn.textContent = lab; } };
    jspdf().then(function (lib) {
      var doc = new lib.jsPDF({unit: 'pt', format: 'a4'}), M = 54, Wd = 595 - 2 * M, y = M, H = 842;
      var line = function (txt, size, bold, gap, color) {
        doc.setFont('helvetica', bold ? 'bold' : 'normal'); doc.setFontSize(size); doc.setTextColor(color || 20);
        doc.splitTextToSize(lat(txt), Wd).forEach(function (l) { if (y + size > H - M) { doc.addPage(); y = M; } doc.text(l, M, y + size); y += size * 1.38; });
        y += gap || 0;
      };
      line(g.label, 20, true, 4); line(t('srcS', {n: g.n, w: g.words}) + ' · ' + new Date().toISOString().slice(0, 10), 9, false, 14, 90);
      d.items.forEach(function (it, n) {
        if (n) y += 16;
        line((n + 1) + '. ' + it.title, 13, true, 2); if (it.url) line(it.url, 8.500, false, 8, 90);
        String(it.text || '-').split(/\n{2,}/).forEach(function (para) { line(para, 10.500, false, 6); });
      });
      doc.save((lat(g.label).replace(/[^\w\- ]+/g, '').trim().slice(0, 60).replace(/\s+/g, '-') || 'creator') + '.pdf'); end();
    }).catch(function () { end(); S.toast(t('fail')); });
  }


  /* ---------- add more videos of a creator: many links, read in the background ---------- */
  var FST = null, FBUSY = false, FTICK = 0, FWAKE = 0, FID = Math.random().toString(36).slice(2), FSEQ = 0, FREADY = false, FPG = null, FG = null, FTXT = '', FNOTE = '';
  function fst() { if (FST) return FST; try { FST = C.fillState(JSON.parse(ls(FKEY) || 'null')); } catch (e) { FST = C.fillState(null); } var day = Date.now() - 864e5; FST.jobs = FST.jobs.filter(function (j) { return C.fillCount(j).left || (!j.seen && j.at > day - 6 * 864e5); }); return FST; }
  function fKeep() { var st = fst(); lsSet(FKEY, st.jobs.length ? JSON.stringify(st) : null); }
  function lockFree() { try { var o = JSON.parse(ls(FLOCK) || 'null'); return !o || o.id === FID || Date.now() - o.t > 45000; } catch (e) { return true; } }
  function lockTake() { lsSet(FLOCK, JSON.stringify({id: FID, t: Date.now()})); }
  function lockDrop() { try { var o = JSON.parse(ls(FLOCK) || 'null'); if (o && o.id === FID) lsSet(FLOCK, null); } catch (e) { } }
  function have(l) { return !!(S.byLink && S.byLink(l)); }
  function running(job) { var nx = C.fillNext(fst(), Date.now()); return !!nx && nx.job === job; }
  function fillSig(key) { var j = C.fillJob(fst(), key); if (!j) return ''; var c = C.fillCount(j); return c.done + '/' + c.n + (j.stop ? 's' : '') + (j.why || '') + (running(j) ? 'r' : ''); }
  function jobMsg(job) {
    var c = C.fillCount(job), m = [];
    if (!c.left) { m.push(t('jDone', {s: c.saved})); }
    else if (job.stop && job.why === 'connect' && W.StudioHelper) m.push(W.StudioHelper.why('connect_first'));
    else if (job.stop) m.push(t(job.why === 'gate' ? 'jGate' : job.why === 'save' ? 'jSave' : 'jPause', {n: c.left}));
    else if (job.why === 'limit' && job.wait > Date.now()) m.push(t('jLimit', {n: c.left}));
    else if (job.why === 'net' && job.wait > Date.now()) m.push(t('jNet'));
    if (c.dup) m.push(t('jDup', {k: c.dup})); if (c.fail) m.push(t('jFail', {k: c.fail}));
    return m.join(' ');
  }
  function jobHTML(job, bare) {
    if (!job) return '';
    var c = C.fillCount(job), run = running(job), m = jobMsg(job), wait = c.left && !job.stop && !run;
    return '<div class="sty-fjob" data-fkey="' + esc(job.key) + '">' + (bare === true ? '' : '<b class="sty-fjn">' + esc(job.name || job.h || t('fT')) + '</b>') + '<p class="ss-st sty-st" role="status">' + (run ? '<span class="vw-spin" aria-hidden="true"></span>' : '') + '<span>' + esc(t('jRun', {i: c.done, n: c.n})) + '</span>' +
      (c.left ? '<button type="button" class="pill" data-sty="' + (job.stop || wait ? 'fon' : 'fstop') + '">' + esc(t(job.stop || wait ? 'goOn' : 'stop')) + '</button>' : '') + '</p>' +
      (m ? '<p class="note sty-msg" role="status">' + esc(m) + '</p>' : '') + (c.left && (job.stop || wait) ? '<button type="button" class="ss-link sty-drop" data-sty="fdrop">' + esc(t('drop')) + '</button>' : '') + '</div>';
  }
  /* the small bar: under the Studio's top bar, or under the title of the page that is open; never over the camera or a video */
  function pillText(job) { var c = C.fillCount(job), x = t('pill', {h: job.name || job.h || t('fT'), i: c.done, n: c.n}); return !c.left ? x + ' ✓' : job.stop ? x + ' · ' + t('pillPause') : job.why === 'limit' && job.wait > Date.now() ? x + ' · ' + t('pillTom') : x; }
  function paintFill() {
    var job = C.fillShown(fst(), Date.now()), root = D.documentElement, el = D.getElementById('styPill');
    try { if (root && root.classList && root.classList.toggle) root.classList.toggle('sty-fill', !!job); } catch (e) { }
    if (D.querySelectorAll) D.querySelectorAll('.sty-fjobs').forEach(function (b) { var h = fst().jobs.map(function (j) { return jobHTML(j); }).join(''); if (b.__h !== h) { b.__h = h; b.innerHTML = h; } });
    if (!D.body || !D.body.appendChild) return;
    if (!job) { if (el) el.remove(); return; }
    if (!el) { el = D.createElement('button'); el.type = 'button'; el.id = 'styPill'; el.setAttribute('data-sty', 'pill'); D.body.appendChild(el); }
    var txt = pillText(job), run = running(job), c = C.fillCount(job), h = (run ? '<span class="vw-spin" aria-hidden="true"></span>' : '') + '<span class="sty-pt">' + esc(txt) + '</span><span class="sty-pc">' + c.done + '/' + c.n + (c.left ? '' : ' ✓') + '</span>';
    if (el.__h !== h) { el.__h = h; el.innerHTML = h; el.setAttribute('aria-label', t('pillA') + ': ' + txt); }
    placePill(el);
  }
  function placePill(el) {
    el = el || D.getElementById('styPill'); if (!el) return;
    var top = P() && P().top ? P().top() : null, bar = null, hide = root_cam();
    if (top) { if (top.id === 'pg-styFill' || !top.classList.contains('st-page')) hide = true; else bar = top.querySelector('.st-pg-h'); }
    else bar = D.querySelector('.st-top');
    var r = bar && bar.getBoundingClientRect ? bar.getBoundingClientRect() : null;
    if (hide || !r || !r.height) { el.hidden = true; return; }
    /* on a page the bar is short ("7/40") and sits in the page's own title bar, so it never lies on what is being read */
    var pt = 0; if (top) { try { pt = parseFloat(W.getComputedStyle(bar).paddingTop) || 0; } catch (e) { } }
    el.hidden = false; el.classList.toggle('is-pg', !!top); el.style.top = Math.round(top ? r.top + pt + (r.height - pt - 26) / 2 : r.bottom) + 'px';
  }
  function root_cam() { return D.documentElement.classList.contains('st-camone'); }
  function fillTouched(job) { paintFill(); repaintSrc(); tell(); }
  /* reads the next link. One at a time, in this tab only (FLOCK); each result is kept at once, so closing the app loses nothing */
  function pump() {
    clearTimeout(FWAKE);
    if (FBUSY) return;
    var st = fst(), now = Date.now(), nx = C.fillNext(st, now);
    if (!nx) {
      var due = 0; st.jobs.forEach(function (j) { if (!j.stop && j.wait > now && C.fillCount(j).left) due = due ? Math.min(due, j.wait) : j.wait; });
      if (due) FWAKE = setTimeout(pump, Math.max(1000, Math.min(due - now + 500, 6e5)));
      return paintFill();
    }
    var rd = !FREADY && S.ready ? S.ready() : null;
    if (rd && rd.then) { rd.then(function () { FREADY = true; pump(); }, function () { }); return paintFill(); }   /* the Swipe file first: a link that is there is not read again */
    if ((W.navigator && W.navigator.onLine === false) || !lockFree()) { FWAKE = setTimeout(pump, 20000); return paintFill(); }
    var job = nx.job, it = nx.it;
    if (W.StudioMember && W.StudioMember.ok && W.StudioMember.ok() === false) { C.fillMark(job, it, 'gate'); fKeep(); fillTouched(job); return pump(); }
    if (have(it.l)) { C.fillMark(job, it, 'dup'); fKeep(); if (!C.fillCount(job).left) fillTouched(job); return pump(); }
    FBUSY = true; lockTake(); FTICK = setInterval(lockTake, 15000); paintFill();
    var fin = function (kind, o) { clearInterval(FTICK); FBUSY = false; C.fillMark(job, it, kind, o); fKeep(); lockDrop(); fillTouched(job); pump(); };
    Promise.resolve().then(function () { return S.ai({action: 'words', link: it.l}); }).then(function (j) {
      var o = C.fillCard(j, it.l, job, Date.now(), ++FSEQ);
      return Promise.resolve().then(function () { return S.shareAdd(o); }).then(function () { fin('saved', {id: o.id}); }, function () { fin('save'); });
    }, function (e) {
      var m = String(e && e.message || '');
      /* STUDIO.ai has tried a failing video three times already: it is not read a fourth time (each try counts for the day) */
      /* 30 Dec 2026: nobody reads it because no assistant is connected, or the person tapped Stop: the queue pauses, nothing is counted as failed */
      if (m === 'connect_first' || m === 'stopped') return fin(m === 'stopped' ? 'pause' : 'connect');
      if (m === 'helper_full' || m === 'helper_day') return fin(m === 'helper_day' ? 'limit' : 'net');
      fin(m === 'limit' ? 'limit' : m === 'members_only' || m === 'sign_in' ? 'gate' : m === 'bad_link' || (e && e.status) ? 'fail' : 'net', {bad: true});
    });
  }
  /* the page: paste many links */
  function found() {
    var p = C.pasted(FTXT), who = C.fillWho(FG, p), job = C.fillJob(fst(), who.key), q = {}, fresh = [], dup = 0;
    if (job) job.items.forEach(function (it) { if (it.s !== 3) q[C.linkKey(it.l)] = 1; });
    p.videos.forEach(function (l) { if (q[C.linkKey(l)] || have(l)) dup++; else fresh.push(l); });
    return {p: p, who: who, fresh: fresh, dup: dup};
  }
  function paintFound() {
    if (!FPG || !FPG.isConnected) return;
    var f = found(), n = Math.min(f.fresh.length, FMAX), box = FPG.querySelector('.sty-ffound'), b = FPG.querySelector('[data-sty="fgo"]'), o = '';
    var bits = []; if (f.fresh.length) bits.push(f.fresh.length === 1 ? t('fFound1') : t('fFound', {n: f.fresh.length})); if (f.dup) bits.push(t('fHave', {k: f.dup}));
    if (f.fresh.length > FMAX) bits.push(t('fMax', {n: FMAX}));
    if (!bits.length && String(FTXT).trim()) bits.push(t('fNone'));
    if (bits.length) o += '<p class="ss-st sty-fn" role="status">' + esc(bits.join(' · ')) + '</p>';
    if (f.p.profiles.length) o += '<p class="note sty-prof" role="status">' + esc(t('fProf', {h: f.p.profiles[0]})) + '</p>';
    if (FNOTE) o += '<p class="note sty-msg" role="status">' + esc(FNOTE) + '</p>';
    if (box && box.__h !== o) { box.__h = o; box.innerHTML = o; }
    if (b) { b.textContent = n > 1 ? t('fGo', {n: n}) : n === 1 ? t('fGo1') : t('fGo0'); b.disabled = !n; }
  }
  function fillPage(g) {
    if (!P()) return false;
    if (g && g.k !== 'h') g = null;
    if ((FG && FG.key) !== (g && g.key)) { FTXT = ''; FNOTE = ''; }
    FG = g || null;
    var html = '<div class="sty sty-fillpg"><p class="sty-q">' + esc(g ? t('add', {h: g.label}) : t('fH0')) + '</p><p class="note sty-fs">' + esc(t('fS')) + (g ? '' : ' ' + esc(t('fOwn'))) + '</p>' +
      '<label class="ld-label" for="styLinks">' + esc(t('fL')) + '</label>' +
      '<textarea id="styLinks" class="ld-field st-area sty-in sty-links" rows="5" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="https://www.tiktok.com/@…/video/…">' + esc(FTXT) + '</textarea>' +
      '<div class="sty-fa"><button type="button" class="pill" data-sty="fpaste">' + esc(t('fPaste')) + '</button></div>' +
      '<div class="sty-ffound" aria-live="polite"></div>' +
      '<button type="button" class="ld-btn ld-btn--primary ld-btn--block sty-go" data-sty="fgo" disabled></button>' +
      '<div class="sty-fjobs" aria-live="polite"></div>' +
      '<p class="note sty-hon">' + esc(t('fHow')) + '</p></div>';
    FPG = P().push('styFill', {title: g ? g.label : t('fT'), cls: 'sty-pg', end: xBtn(), html: html, onClose: function () { FPG = null; setTimeout(placePill, 0); }, render: function (body) {
      var f = body.querySelector('#styLinks'); if (f) f.addEventListener('input', function () { FTXT = f.value; FNOTE = ''; paintFound(); });
    }});
    fst().jobs.forEach(function (j) { if (!C.fillCount(j).left) j.seen = 1; }); fKeep();   /* a finished run is read here: its bar goes */
    paintFound(); paintFill();
    return true;
  }
  function linksField() { var f = D.getElementById('styLinks'); if (f) FTXT = f.value; return FTXT; }
  function fillPaste() {
    var cb = W.navigator && W.navigator.clipboard, f = D.getElementById('styLinks');
    if (!cb || !cb.readText) { try { if (f) f.focus(); } catch (e) { } return Promise.resolve(false); }
    var p; try { p = cb.readText(); } catch (e) { p = Promise.reject(e); }
    return Promise.resolve(p).then(function (txt) { linksField(); FTXT = (FTXT && String(txt || '').trim() ? FTXT.replace(/\s+$/, '') + '\n' : FTXT) + String(txt || ''); if (f) f.value = FTXT; FNOTE = ''; paintFound(); return true; }, function () { try { if (f) f.focus(); } catch (e) { } return false; });
  }
  function fillStart() {
    linksField(); var f = found(); if (!f.fresh.length) { paintFound(); return null; }
    if (!gateOk()) return null;
    var r = C.fillAdd(fst(), f.who, f.fresh.slice(0, FMAX), have, Date.now()); fKeep();
    FTXT = ''; var el = D.getElementById('styLinks'); if (el) el.value = '';
    FNOTE = t('fBg'); paintFound(); fillTouched(r.job); pump();
    return r;
  }
  function jobOf(b) { var x = b.closest && b.closest('.sty-fjob'); return x ? C.fillJob(fst(), x.getAttribute('data-fkey')) : null; }
  /* 30 Dec 2026: connected in the meantime: what waited only for that goes on by itself. A queue the person paused stays paused. */
  function fillJoined() { var H = W.StudioHelper, l = H && H.line; if (!l || l.state === 'off') return; var l1 = fst().jobs.filter(function (j) { return j.stop && j.why === 'connect'; }); if (l1.length && gateOk()) { l1.forEach(function (j) { j.stop = 0; j.wait = 0; j.why = ''; }); fKeep(); l1.forEach(fillTouched); pump(); } }
  if (W.addEventListener) W.addEventListener('studio-line', fillJoined);
  function fillStop(job) { if (!job) return; job.stop = 1; job.why = 'pause'; fKeep(); fillTouched(job); }
  function fillOn(job) { if (!job) return; if (!gateOk()) return; job.stop = 0; job.wait = 0; job.why = ''; job.netN = 0; fKeep(); fillTouched(job); pump(); }
  function fillDrop(job) { if (!job) return; job.items = job.items.filter(function (it) { return it.s !== 0; }); job.stop = 0; job.wait = 0; job.why = ''; job.seen = 1; if (!job.items.length) FST.jobs = FST.jobs.filter(function (j) { return j !== job; }); fKeep(); fillTouched(job); }
  function pillTap() { var job = C.fillShown(fst(), Date.now()); if (!job) return; fillPage(selFromKey(job.key)); }

  /* ---------- the Swipe file: on a playlist page, or when the search shows one creator ---------- */
  function swipeGroup() {
    var pl = S.pl ? S.pl() : '', q = String(S.q ? S.q() : '').trim().toLowerCase(), g = groups();
    if (pl) return g.p.filter(function (x) { return x.id === String(pl); })[0] || null;
    if (!q || q.length < 3) return null;
    var hit = g.c.filter(function (x) { return x.key.slice(2).indexOf(q) >= 0 || x.key.slice(2).replace(/^@/, '').indexOf(q.replace(/^@/, '')) === 0 || String(x.name).toLowerCase() === q; });
    return hit.length === 1 ? hit[0] : null;
  }
  function mountSwipe(list) {
    var p = list && list.parentNode; if (!p) return;
    var box = p.querySelector(':scope > .sty-swbox'), g = (S.tab ? S.tab() : 'swipe') === 'swipe' ? swipeGroup() : null;
    if (!g) { if (box) box.remove(); return; }
    var key = g.key + '|' + g.n + '|' + g.words + '|' + (RUN ? RUN.i : -1) + '|' + (MSG[g.key] || '') + '|' + ok() + '|' + (who() || '') + '|' + fillSig(g.key);
    if (!box) { box = D.createElement('div'); box.className = 'sty sty-swbox'; }
    if (box.__k !== key) { box.__k = key; box.innerHTML = srcHTML(g); }
    if (box.nextElementSibling !== list) p.insertBefore(box, list);
  }

  /* ---------- what the other screens show ---------- */
  function label() { var s = sel(); return s ? t('chipH', {h: who(s)}) : t('chip'); }
  function rowHTML() {
    if (!ok()) return '';
    var s = sel();
    /* a short phone has room for one line (.cs-wl-1): "Text for a video", or "Text like @creator" once one is chosen */
    return '<button type="button" class="bx-t bx-low bx-k-grey cs-wl" data-sty="open" data-from="space" aria-label="' + esc(t('spT') + ': ' + (s ? t('spS', {h: who(s)}) : t('spS0'))) + '"><span class="bx-i cs-wl-i">' + PEN + '</span><span class="cs-wl-tx"><b>' + esc(t('spT')) + '</b><small>' + esc(s ? t('spS', {h: who(s)}) : t('spS0')) + '</small>' +
      '<span class="cs-wl-1" aria-hidden="true">' + esc(s ? t('spOne', {h: who(s)}) : t('spT')) + '</span></span>' + chev + '</button>';
  }

  D.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('[data-sty]'); if (!b || b.disabled) return;
    var k = b.getAttribute('data-sty'), box = b.closest('.sty-src'), g = box ? selFromKey(box.getAttribute('data-key')) : null;
    if (k === 'open') return open({from: b.getAttribute('data-from') || ''});
    if (k === 'pick') return pick();
    if (k === 'back') { if (P()) P().back(); return; }
    if (k === 'choose') return choose(b.getAttribute('data-k'), b.getAttribute('data-id'));
    if (k === 'toSwipe') { if (P()) { P().close('styPick'); P().close('sty'); } var tb = D.querySelector('.st-tab[data-t="swipe"]'); if (tb) tb.click(); else if (S.openSwipe) S.openSwipe(); return; }
    if (k === 'go') return write();
    if (k === 'copy') return copyBtn(b, ST.opts[+b.getAttribute('data-i')] || '');
    if (k === 'use') return useOpt(+b.getAttribute('data-i'));
    if (k === 'src') return srcPage(groupOf(sel()));
    if (k === 'stop') { if (RUN) RUN.stop = true; return; }
    if (k === 'near') { lsSet(NEARKEY, ls(NEARKEY) === '1' ? null : '1'); return paintPage(); }
    if (k === 'fill') return fillPage(g || groupOf(sel()));
    if (k === 'fillAny') return fillPage(null);
    if (k === 'pill') return pillTap();
    if (k === 'fpaste') return fillPaste();
    if (k === 'fgo') return fillStart();
    if (k === 'fstop') return fillStop(jobOf(b));
    if (k === 'fon') return fillOn(jobOf(b));
    if (k === 'fdrop') return fillDrop(jobOf(b));
    if (!g) return;
    if (k === 'get') return getWords(g.key);
    if (k === 'copyall') return copyBtn(b, docOf(g).text);
    if (k === 'pdf') return pdf(g, b);
    if (k === 'setas') { var on = C.sameSel(sel(), C.selOf(g)); setSel(on ? null : C.selOf(g)); if (!on) S.toast(t('isSet', {h: g.label})); repaintSrc(); if (S.render) S.render(); return; }
  });
  if (W.StudioAcc && W.StudioAcc.onChange) W.StudioAcc.onChange(function () { paintPage(); });

  if (!D.getElementById('styCss')) { var st = D.createElement('style'); st.id = 'styCss'; st.textContent =
    '.sty-x{width:46px;height:46px;display:grid;place-items:center;padding:0;border-radius:50%;border:1px solid rgba(211,211,211,.3);background:rgba(28,28,30,.72);color:#f5f5f7;font:inherit;font-size:24px;line-height:1;cursor:pointer}' +
    '.sty-rows{margin-bottom:18px}.sty-opt .vw-bh b{white-space:nowrap}' +
    '@media (max-width:359px){.sty-acts{gap:6px}.sty-opt .pill{padding:0 11px;font-size:13px}}' +
    '.sty-pg .sty{padding-bottom:calc(28px + env(safe-area-inset-bottom,0px))}.sty-q{margin:4px 2px 12px;font-size:17px;font-weight:700;line-height:1.3}' +
    '.sty-in{width:100%;box-sizing:border-box;min-height:104px}.sty-go{margin-top:12px;min-height:52px;font-size:17px}.sty-go[disabled]{opacity:.6}' +
    '.sty-st{margin:14px 2px 0;display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:15px}.sty-err{margin:12px 2px 0;font-size:15px;color:#ffd9a8}' +
    '.sty-acts{display:flex;gap:8px;flex:none}.sty-opt .pill,.sty-src .pill{min-height:44px;height:auto;padding:0 16px;font-size:14px}.sty-opt .sty-use,.sty-src .pill.is-on{background:var(--st-gold,#e8bf5e);color:#111;border-color:transparent}' +
    '.sty-mine{opacity:.86}.sty-from{margin:10px 2px 0}.sty-ck{flex:none;width:24px;text-align:center;font-weight:800;color:var(--st-gold,#e8bf5e)}.sty-p.is-on b{color:var(--st-gold,#e8bf5e)}' +
    '.sty-empty{margin:22px 4px;text-align:center}.sty-empty b{display:block;font-size:18px;line-height:1.3}.sty-empty p{margin:8px 0 14px;color:rgba(235,235,245,.7);font-size:15px;line-height:1.4}.sty-empty .ld-btn{min-height:48px;padding:0 20px}' +
    '.sty-src{margin:4px 0 14px;padding:14px;border-radius:20px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.05)}.sty-src-h b{display:block;font-size:17px;line-height:1.25}.sty-src-h small{display:block;margin-top:2px;color:rgba(235,235,245,.7);font-size:14px}' +
    '.sty-src .ld-btn{margin-top:12px;min-height:50px}.sty-src .sty-st{margin-top:12px}.sty-src .sty-st .pill{margin-left:auto}.sty-hon,.sty-msg{margin:10px 0 0;font-size:13px;line-height:1.4}.sty-msg{color:#ffd9a8}' +
    '.sty-src-a{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}.sty-src-a:empty{display:none}.sty-swbox{margin:10px 0 4px}' +
    '.cs-wl{display:flex;align-items:center;gap:12px;width:100%;min-height:56px;margin:0 0 10px;padding:8px 14px;box-sizing:border-box;border-radius:18px;border:1px solid rgba(111,226,210,.28);background:rgba(255,255,255,.06);color:inherit;font:inherit;text-align:left;cursor:pointer}' +
    '.cs-wl-i{flex:none;width:36px;height:36px;display:grid;place-items:center;border-radius:50%;background:rgba(111,226,210,.16)}.cs-wl-i svg{width:20px;height:20px}.cs-wl-tx{flex:1;min-width:0}.cs-wl-tx b{display:block;font-size:16px;line-height:1.2}' +
    '.cs-wl-1{display:none}.cs-wl-tx small{display:block;margin-top:2px;font-size:13px;color:rgba(235,235,245,.72);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    /* a short phone: the row is one line, so the creator space's words stay above the record button */
    '@media (max-height:640px){.cs-head:has(+ .cs-wl){padding-bottom:2px}.cs-wl ~ .cs-pane .cs-empty{padding-top:4px}.cs-wl{min-height:44px;margin-bottom:0;padding:4px 12px;border-radius:16px}.cs-wl-i{width:30px;height:30px}.cs-wl-i svg{width:17px;height:17px}.cs-wl-tx b,.cs-wl-tx small{display:none}.cs-wl-1{display:block;font-size:15px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}}';
    st.textContent +=
      '.sty-few:empty{display:none}.sty-few{margin:12px 2px 0}.sty-fewp,.sty-nears{margin:0 0 8px;font-size:13px;line-height:1.4}.sty-nears{margin-top:6px}.sty-few .pill{min-height:44px;height:auto;padding:6px 16px;font-size:14px;margin:0 8px 8px 0;text-align:left;line-height:1.25}.sty-few .pill.is-on{background:var(--st-gold,#e8bf5e);color:#111;border-color:transparent}' +
      '.sty-voice{margin:12px 2px 0;font-size:13px;color:rgba(235,235,245,.78)}.sty-voice summary{min-height:44px;display:flex;align-items:center;cursor:pointer;font-weight:650}.sty-voice .vw-tx{margin:0 0 6px;font-size:13px;line-height:1.45;white-space:pre-line}' +
      '.sty-padd{margin-top:18px}.sty-src .sty-addb{margin-top:12px}.sty-fs{margin:0 2px 14px;font-size:14px;line-height:1.4}.sty-links{min-height:132px;font-size:14px;line-height:1.35;word-break:break-all}.sty-fa{display:flex;gap:8px;margin-top:8px}.sty-fa .pill{min-height:44px;padding:0 18px}' +
      '.sty-fn{margin:12px 2px 0;font-size:15px}.sty-prof{margin:10px 0 0;padding:10px 12px;border-radius:14px;border:1px solid rgba(255,217,168,.4);color:#ffd9a8;font-size:14px;line-height:1.4}' +
      '.sty-fjob{margin-top:14px;padding:12px 14px;border-radius:18px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.05)}.sty-fjn{display:block;margin-bottom:6px;font-size:15px}.sty-fjob .sty-st{margin:0;flex-wrap:nowrap}.sty-fjob .sty-st .pill{margin-left:auto;min-height:44px;padding:0 16px}.sty-fjob .sty-msg{margin-top:6px}.sty-drop{margin:4px 0 0}' +
      '.sty-fillpg .sty-hon{margin-top:18px}' +
      /* the small bar: 26 high, a 44 high place to tap; the Studio's top bar and an open page make room for it */
      '#styPill{position:fixed;left:50%;top:66px;transform:translateX(-50%);z-index:95;box-sizing:border-box;max-width:calc(100vw - 32px);height:26px;padding:0 12px;border-radius:13px;border:1px solid rgba(111,226,210,.45);background:#0b2a3a;color:#fff;font:inherit;font-size:13px;font-weight:650;line-height:1;display:flex;align-items:center;white-space:nowrap;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
      '#styPill[hidden],html.st-camone #styPill{display:none}#styPill::after{content:"";position:absolute;inset:-9px -8px}#styPill .sty-pt{overflow:hidden;text-overflow:ellipsis}#styPill .sty-pc,#styPill.is-pg .sty-pt{display:none}#styPill.is-pg .sty-pc{display:inline}#styPill.is-pg{left:auto;right:14px;transform:none;padding:0 9px}#styPill.is-pg .vw-spin{margin-right:5px}#styPill .vw-spin{flex:none;width:11px;height:11px;margin:0 7px 0 0}#styPill:focus-visible{outline:2px solid #6fe2d2;outline-offset:2px}' +
      'html.sty-fill.st-hub:not(.st-paged) .st-top{margin-bottom:40px}html.sty-fill.st-hub:not(.st-paged) .st-top::before{inset:0 0 -42px}@media (max-height:640px){html.sty-fill.st-hub:not(.st-paged) .cs{margin-top:-14px}}html.sty-fill .st-page:not(#pg-styFill) .st-pg-h .st-pg-sp:last-child{width:66px}';
    D.head.appendChild(st); }
  /* the queue goes on by itself: when the Studio opens, when the phone is online again, when the app comes back to the front */
  if (W.addEventListener) {
    W.addEventListener('online', function () { fst().jobs.forEach(function (j) { if (j.why === 'net' && !j.stop) { j.wait = 0; j.why = ''; } }); pump(); });
    W.addEventListener('pagehide', lockDrop);
    W.addEventListener('storage', function (e) { if (e && e.key === FKEY && !FBUSY) { FST = null; paintFill(); } });
    W.addEventListener('resize', function () { placePill(); });
    W.addEventListener('popstate', function () { setTimeout(placePill, 60); });
    D.addEventListener('visibilitychange', function () { if (!D.hidden) pump(); });
    D.addEventListener('click', function () { setTimeout(placePill, 60); setTimeout(placePill, 400); }, true);
  }
  W.StudioStyle = {ok: ok, on: function (f) { if (typeof f === 'function') LIS.push(f); }, sel: sel, setSel: setSel, label: label, rowHTML: rowHTML, open: open, pick: pick, write: write,
    mountSwipe: mountSwipe, srcHTML: srcHTML, keep: storePut, getWords: getWords, groups: groups, store: store, t: t, _T: T, _state: function () { return ST; }, _reset: function () { OK = null; STORE = null; RUN = null; },
    fillPage: fillPage, fillStart: fillStart, fillPaste: fillPaste, fillJobs: function () { return fst().jobs; }, pump: pump, pillText: pillText, jobHTML: jobHTML, fewHTML: fewHTML, _fill: function (txt) { if (txt != null) FTXT = String(txt); return {busy: FBUSY, text: FTXT, found: found()}; }};
  probe();
  if (fst().jobs.length) setTimeout(pump, 1200); else paintFill();
})(window, document);
