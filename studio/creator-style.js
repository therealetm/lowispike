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
   server refuses before it counts anything). */
(function (W, D) {
  'use strict';
  var S = W.STUDIO, C = W.StudioStyleCore; if (!S || !C || W.StudioStyle) return;
  var I = {en: 0, de: 1, es: 2}[S.L] || 0, esc = S.esc;
  var T = {
    title: ['Write like', 'Schreiben wie', 'Escribir como'], back: ['Back', 'Zurück', 'Atrás'],
    q: ['Whose style should your text get?', 'In wessen Stil soll dein Text stehen?', '¿Con el estilo de quién quieres tu texto?'],
    rowL: ['Write like', 'Schreiben wie', 'Escribir como'],
    none: ['Nobody (my text as is)', 'Niemand (mein Text, wie er ist)', 'Nadie (mi texto tal cual)'], noneShort: ['Nobody', 'Niemand', 'Nadie'],
    meta: ['{n} videos · up to {v} views', '{n} Videos · bis zu {v} Aufrufe', '{n} vídeos · hasta {v} vistas'], metaN: ['{n} videos', '{n} Videos', '{n} vídeos'], meta1: ['1 video', '1 Video', '1 vídeo'],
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
    lScreen: ['Text on screen', 'Text im Bild', 'Texto en pantalla'], lSaid: ['What is said', 'Was gesagt wird', 'Lo que se dice'], lCap: ['Caption', 'Beschreibung', 'Descripción'], lViews: ['views', 'Aufrufe', 'vistas']
  };
  function t(k, o) { var s = T[k][I]; if (o) for (var q in o) s = s.split('{' + q + '}').join(o[q]); return s; }
  var WKEY = 'lowi.studio.style.words.v1', OKKEY = 'lowi.studio.style.ok', NOKEY = 'lowi.studio.style.no', WMAX = 250;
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
    ST.opts = []; ST.err = ''; tell(); return true;
  }
  function who(s) { s = s || sel(); return s ? s.name : ''; }
  function metaOf(g) { return g.n === 1 && !g.top ? t('meta1') : g.top ? t('meta', {n: g.n, v: S.fmtViews ? S.fmtViews(g.top) : C.fmt(g.top)}) : t('metaN', {n: g.n}); }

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
  var ST = {text: '', opts: [], busy: false, err: '', n: 0, who: '', use: null, from: ''}, PAGE = null;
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
    o += '<p class="note sty-from">' + esc(t('from', {n: ST.n, h: ST.who || h})) + (ST.from === 'space' ? ' ' + esc(t('useCam')) : '') + '</p>';
    return o;
  }
  function goLabel() { var s = sel(); return s ? t('go', {h: who(s)}) : t('choose'); }
  function paintPage() {
    if (!PAGE || !PAGE.isConnected) return;
    var r = PAGE.querySelector('.sty-rows'), o = PAGE.querySelector('.sty-out'), b = PAGE.querySelector('[data-sty="go"]');
    if (r) r.innerHTML = rowsHTML(); if (o) o.innerHTML = outHTML();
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
      '<div class="sty-out" aria-live="polite"></div></div>';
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
    var body = C.request(txt, s, C.cardsOf(s, sw(), pls()), store());
    if (!body.examples.length) { ST.err = t('noEx', {h: who(s)}); ST.opts = []; return paintPage(); }
    if (!gateOk()) return;
    ST.busy = true; ST.err = ''; ST.opts = []; paintPage();
    return S.ai(body).then(function (j) {
      ST.busy = false; ST.opts = C.options(j, body.examples, txt); ST.n = body.examples.length; ST.who = who(s); ST.asked = txt;
      if (!ST.opts.length) ST.err = t('fail');
      paintPage(); var o = PAGE && PAGE.querySelector('.sty-out'); try { if (o && ST.opts.length && o.scrollIntoView) o.scrollIntoView({block: 'nearest', behavior: 'auto'}); } catch (e) { }
    }, function (e) {
      ST.busy = false; var m = String(e && e.message || '');
      if (m === 'bad_action') return off();
      if ((m === 'members_only' || m === 'sign_in') && W.StudioMember) { paintPage(); W.StudioMember.sheet('ai'); return; }
      ST.err = m === 'limit' ? t('limit') : t('fail'); paintPage();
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
    o += '<p class="note sty-hon">' + esc(g.k === 'pl' ? t('getSP') : t('getS', {h: h})) + '</p>';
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
    var key = g.key + '|' + g.n + '|' + g.words + '|' + (RUN ? RUN.i : -1) + '|' + (MSG[g.key] || '') + '|' + ok() + '|' + (who() || '');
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
    return '<button type="button" class="cs-wl" data-sty="open" data-from="space" aria-label="' + esc(t('spT') + ': ' + (s ? t('spS', {h: who(s)}) : t('spS0'))) + '"><span class="cs-wl-i">' + PEN + '</span><span class="cs-wl-tx"><b>' + esc(t('spT')) + '</b><small>' + esc(s ? t('spS', {h: who(s)}) : t('spS0')) + '</small>' +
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
    D.head.appendChild(st); }
  W.StudioStyle = {ok: ok, on: function (f) { if (typeof f === 'function') LIS.push(f); }, sel: sel, setSel: setSel, label: label, rowHTML: rowHTML, open: open, pick: pick, write: write,
    mountSwipe: mountSwipe, srcHTML: srcHTML, getWords: getWords, groups: groups, store: store, t: t, _T: T, _state: function () { return ST; }, _reset: function () { OK = null; STORE = null; RUN = null; }};
  probe();
})(window, document);
