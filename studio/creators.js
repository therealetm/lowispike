/* LOWiSPIKE Studio · creators (19 Dec 2026).
   Emmanuel: "when it comes to the section to download, I need you to organize it way better ... I want to be able to click on the
   creator's face, which then opens their profile, that looks like YouTube, but instead of the videos, there's a chat, and now I can chat
   with the YouTuber based on this knowledge ... there could be an overall section where I can talk to the knowledge of everything, but
   I also want to have it all specifically, and every new YouTube video that I send in gets automatically organized and put into whoever
   channel it belongs to." / "when I chat with a YouTuber ... I should still maintain the chat history ... I can scroll up to see what I
   already asked it, instead of it just disappearing once I leave it." / "sometimes downloading transcript doesn't work, but downloading
   the video works. So ... after I've downloaded the video, I transcribe the video."
   Three pages, each one step deep (studio/pages.js, so Back goes exactly one step: chat -> creators -> Studio):
   - the creators: "Everything" first, then one round face per creator (the channel's picture when the server has it, else initials),
     the name and how many videos are known. Work that is still running shows on its creator as one line ("43 of 50") with Stop;
   - one creator: a head like a channel page (face, name, handle, videos known, the door to the video list) and below it the chat with
     that creator's knowledge only. "Everything" is the same chat over all of them;
   - the creator's videos: each opens the video; Copy text and PDF as before (studio/video-words.js builds them); what could not be
     read offers "Get the words from the video" (supabase/functions/tx "fromvideo").
   The server (supabase/functions/knowledge "creators" / "creator" / "creatortext", and ask / history / clear with only:"cr:<key>")
   works the creators out from the saved transcripts every time, so old downloads are filed like new ones. The chat is kept per
   account on the server (public.knowledge_chats, as the Knowledge chat already was) and a copy on the phone, so it is there at once
   and survives a reload. With an older server the creators are grouped here from the Knowledge list and each chat reads its download. */
(function (W, D) {
  'use strict';
  var S = W.STUDIO, C = W.StudioCreatorsCore; if (!S || !C || W.StudioCreators) return;
  var L = S.L === 'de' || S.L === 'es' ? S.L : 'en', I = {en: 0, de: 1, es: 2}[L];
  var T = {
    place: ['Your creators', 'Deine Creator', 'Tus creadores'],
    all: ['Everything', 'Alles', 'Todo'], allS: ['All creators together', 'Alle Creator zusammen', 'Todos los creadores juntos'],
    vids: ['%n videos', '%n Videos', '%n vídeos'], vid1: ['1 video', '1 Video', '1 vídeo'], vid0: ['No videos yet', 'Noch keine Videos', 'Aún sin vídeos'],
    of: ['%d of %t', '%d von %t', '%d de %t'], finding: ['Finding the videos…', 'Suche die Videos…', 'Buscando los vídeos…'], stop: ['Stop', 'Stopp', 'Parar'],
    stopL: ['Stop the download of %s', 'Download von %s stoppen', 'Parar la descarga de %s'],
    wait: ['A short break. It goes on by itself.', 'Kurze Pause. Es geht von selbst weiter.', 'Una pausa corta. Sigue solo.'],
    add: ['Add', 'Hinzufügen', 'Añadir'], addL: ['Add a channel or a video', 'Kanal oder Video hinzufügen', 'Añadir un canal o un vídeo'],
    empty: ['No creators here yet. Paste a YouTube channel or a video link on Download. It is filed under its creator by itself.', 'Noch keine Creator hier. Füg bei Download einen YouTube-Kanal oder einen Videolink ein. Er wird von selbst beim richtigen Creator abgelegt.', 'Aún no hay creadores. Pega un canal de YouTube o el enlace de un vídeo en Descargar. Se guarda solo con su creador.'],
    loading: ['Loading your creators…', 'Lade deine Creator…', 'Cargando tus creadores…'], again: ['Try again', 'Nochmal versuchen', 'Reintentar'],
    loadFail: ['Could not load your creators. Check your connection.', 'Deine Creator ließen sich nicht laden. Prüf deine Verbindung.', 'No se pudieron cargar tus creadores. Revisa tu conexión.'],
    signIn: ['Sign in to LOWiSPIKE to see your creators.', 'Melde dich bei LOWiSPIKE an, um deine Creator zu sehen.', 'Inicia sesión en LOWiSPIKE para ver tus creadores.'],
    other: ['Other videos', 'Andere Videos', 'Otros vídeos'], playlist: ['Playlist', 'Playlist', 'Lista'],
    openL: ['Chat with %s', 'Mit %s chatten', 'Chatear con %s'],
    list: ['Videos', 'Videos', 'Vídeos'], listL: ['The videos of %s', 'Die Videos von %s', 'Los vídeos de %s'],
    ph: ['Ask anything', 'Frag irgendwas', 'Pregunta lo que quieras'], send: ['Send', 'Senden', 'Enviar'],
    hello: ['Ask %s anything. The answers come only from what is said in the %n saved videos.', 'Frag %s irgendwas. Die Antworten kommen nur aus dem, was in den %n gespeicherten Videos gesagt wird.', 'Pregunta a %s lo que quieras. Las respuestas salen solo de lo que se dice en los %n vídeos guardados.'],
    helloAll: ['Ask anything. The answers come from all your saved videos and PDFs.', 'Frag irgendwas. Die Antworten kommen aus all deinen gespeicherten Videos und PDFs.', 'Pregunta lo que quieras. Las respuestas salen de todos tus vídeos y PDFs guardados.'],
    hello0: ['The first videos are still being written down. You can ask as soon as one is ready.', 'Die ersten Videos werden noch aufgeschrieben. Du kannst fragen, sobald eins fertig ist.', 'Los primeros vídeos aún se están transcribiendo. Podrás preguntar en cuanto haya uno listo.'],
    think: ['Reading the videos…', 'Lese die Videos…', 'Leyendo los vídeos…'], src: ['Sources', 'Quellen', 'Fuentes'],
    clear: ['Clear chat', 'Chat leeren', 'Borrar chat'], clearQ: ['Clear this chat? The conversation will be deleted. The videos stay.', 'Diesen Chat leeren? Das Gespräch wird gelöscht. Die Videos bleiben.', '¿Borrar este chat? La conversación se eliminará. Los vídeos se quedan.'],
    cleared: ['Chat cleared', 'Chat geleert', 'Chat borrado'],
    daily: ['That is enough questions for today. Tomorrow again.', 'Das sind genug Fragen für heute. Morgen wieder.', 'Son suficientes preguntas por hoy. Mañana otra vez.'],
    limit: ['The free AI limit says wait a moment. Your question is still in the box.', 'Das kostenlose KI-Limit sagt: kurz warten. Deine Frage steht noch im Feld.', 'El límite gratis de la IA pide esperar un momento. Tu pregunta sigue en el cuadro.'],
    fail: ['That did not work. Your question is still in the box.', 'Das hat nicht geklappt. Deine Frage steht noch im Feld.', 'No funcionó. Tu pregunta sigue en el cuadro.'],
    onPhone: ['Saved on this phone only for now.', 'Vorerst nur auf diesem Handy gespeichert.', 'Por ahora guardado solo en este móvil.'],
    copy: ['Copy text', 'Text kopieren', 'Copiar texto'], pdf: ['PDF', 'PDF', 'PDF'], busy: ['One moment…', 'Einen Moment…', 'Un momento…'],
    known: ['Written down', 'Aufgeschrieben', 'Transcritos'], capOnly: ['caption only', 'nur Beschreibung', 'solo descripción'],
    failed: ['Could not be read', 'Ließen sich nicht lesen', 'No se pudieron leer'],
    fromVid: ['Get the words from the video', 'Text aus dem Video holen', 'Sacar el texto del vídeo'],
    fromVidS: ['The server fetches the video itself and writes down what is said. Works up to 18 MB of sound (about 45 minutes on YouTube).', 'Der Server holt das Video selbst und schreibt auf, was gesagt wird. Geht bis 18 MB Ton (etwa 45 Minuten bei YouTube).', 'El servidor descarga el vídeo y escribe lo que se dice. Funciona hasta 18 MB de sonido (unos 45 minutos en YouTube).'],
    fromVidOn: ['Started. It shows up under its creator when it is ready.', 'Gestartet. Es erscheint bei seinem Creator, sobald es fertig ist.', 'Empezado. Aparecerá con su creador cuando esté listo.'],
    fromVidOld: ['This is not ready on the server yet. Try again later.', 'Das ist auf dem Server noch nicht bereit. Versuch es später nochmal.', 'Esto aún no está listo en el servidor. Inténtalo más tarde.'],
    fromVidTried: ['Tried from the video too', 'Auch aus dem Video versucht', 'También se intentó desde el vídeo'],
    ownerOnly: ['This is only open for the app owner for now.', 'Das ist vorerst nur für den App-Besitzer offen.', 'Por ahora solo está abierto para el dueño de la app.'],
    noVids: ['No videos written down yet.', 'Noch keine Videos aufgeschrieben.', 'Aún no hay vídeos transcritos.'],
    cardT: ['Your creators', 'Deine Creator', 'Tus creadores'], cardS: ['Tap a face and chat with what they said.', 'Tipp ein Gesicht an und chatte mit dem, was sie gesagt haben.', 'Toca una cara y chatea con lo que dijeron.'],
    cardGo: ['See all', 'Alle ansehen', 'Ver todos'], cardAll: ['Ask everything', 'Alles fragen', 'Preguntar a todo']
  };
  function t(k, o) { var s = T[k][I]; if (o) Object.keys(o).forEach(function (n) { s = s.replace('%' + n, o[n]); }); return s; }
  var esc = C.esc, P = function () { return W.StudioPages; };
  var LIST = null, LEVEL = '', OLD = false, WAIT = null, ERR = '', POLL = 0, TOTAL = 0, LOADING = false, STOPPING = {};
  var CUR = null, SEQ = 0, MSGS = [], PENDING = false, NOTE = '', ONPHONE = false, VID = null, VBUSY = '';
  var ls = (function () { try { return W.localStorage; } catch (e) { return null; } })() || {getItem: function () { return null; }, setItem: function () { }};

  function call(body) {
    return S.tok().then(function (tk) { return fetch(S.SBURL + '/functions/v1/knowledge', {method: 'POST', headers: {apikey: S.PUBKEY, Authorization: 'Bearer ' + tk, 'Content-Type': 'application/json'}, body: JSON.stringify(body)}); })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || !j.ok) { var e = new Error(j && j.error || 'failed'); e.data = j; e.status = r.status; throw e; } return j; }); });
  }
  function owner() { return LEVEL === 'owner' || !!(S.owner && S.owner()) || !!(W.StudioMember && W.StudioMember.owner && W.StudioMember.owner()); }
  function nameOf(c) { return !c ? '' : c.key === 'all' ? t('all') : c.key === 'xx:other' ? t('other') : c.name || c.handle || ''; }
  function countLine(n) { return n === 1 ? t('vid1') : n > 0 ? t('vids', {n: n}) : t('vid0'); }
  function face(c, size) {
    var st = 'width:' + size + 'px;height:' + size + 'px;font-size:' + Math.round(size * 0.36) + 'px';
    if (c.key === 'all') return '<span class="cr-face cr-face-all" style="' + st + '" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="8.5" cy="9" r="4.2"/><circle cx="15.5" cy="9" r="4.2"/><circle cx="12" cy="15" r="4.2"/></svg></span>';
    var av = C.avatarOk(c.avatar), ini = c.key === 'xx:other' ? '…' : C.initials(nameOf(c));
    return '<span class="cr-face" style="' + st + ';--cr-h:' + C.hue(c.key) + '" aria-hidden="true"><i>' + esc(ini) + '</i>' + (av ? '<img alt="" loading="lazy" referrerpolicy="no-referrer" src="' + esc(av) + '">' : '') + '</span>';
  }
  /* a picture that does not load leaves the initials under it */
  D.addEventListener('error', function (e) { var el = e.target; if (el && el.tagName === 'IMG' && el.parentNode && el.parentNode.classList && el.parentNode.classList.contains('cr-face')) el.remove(); }, true);

  /* ---------- the creators ---------- */
  function load() {
    if (LOADING) return LOADING;
    LOADING = call({action: 'creators'}).then(function (j) {
      OLD = false; ERR = ''; LEVEL = j.level || LEVEL; WAIT = j.wait || null; LIST = j.creators || []; TOTAL = Number(j.videos) || 0;
    }, function (e) {
      var m = String(e && e.message || '');
      if (m !== 'bad_action' && m !== 'bad_request') { if (!LIST) ERR = m === 'sign_in' || m === 'members_only' ? 'sign' : 'fail'; return; }
      /* an older server: the Knowledge list, grouped here */
      return call({action: 'list'}).then(function (j) { OLD = true; ERR = ''; LEVEL = j.level || LEVEL; LIST = C.groupOld(j.tx); TOTAL = LIST.reduce(function (a, c) { return a + c.videos; }, 0); }, function () { if (!LIST) ERR = 'fail'; });
    }).then(function () { LOADING = false; paintPlace(); paintHead(); paintCard(); schedule(); });
    return LOADING;
  }
  function schedule() {
    clearTimeout(POLL);
    var on = P() && (P().get('crplace') || P().get('crchat') || P().get('crvids'));
    if (on && LIST && LIST.some(function (c) { return c.running; })) POLL = setTimeout(load, D.hidden ? 30000 : 5000);
  }
  /* a row is always full (../bento.css): "Everything" is as wide as the places that would stay empty */
  function wide(n) { return n % 3 === 2 ? ' bx-w2' : n % 3 === 1 ? ' bx-w3' : ''; }
  function tile(c, all) {
    var n = nameOf(c), pr = C.progress(c), sub = c.key === 'all' ? countLine(TOTAL) : countLine(c.videos);
    var run = '';
    if (pr) run = '<span class="cr-run" role="status"><span class="cr-bar' + (WAIT ? '' : ' run') + '"><i style="width:' + pr.pct + '%"></i></span><span class="cr-runl">' + esc(pr.finding ? t('finding') : t('of', {d: pr.done, t: pr.total})) + '</span></span>';
    return '<div class="bx-t bx-low cr-tile' + (pr ? ' is-run' : '') + (c.key === 'all' ? wide(all) : '') + '" role="listitem"><button type="button" class="cr-open" data-cr="open" data-key="' + esc(c.key) + '" aria-label="' + esc(t('openL', {s: n}) + ', ' + (c.list ? t('playlist') + ', ' : '') + sub) + '">' + face(c, 72) +
      '<b>' + esc(n) + '</b><small>' + esc(sub) + '</small>' + run + '</button>' +
      (pr && owner() && !OLD ? '<button type="button" class="cr-stop" data-cr="stop" data-key="' + esc(c.key) + '"' + (STOPPING[c.key] ? ' disabled' : '') + ' aria-label="' + esc(t('stopL', {s: n})) + '">' + esc(t('stop')) + '</button>' : '') + '</div>';
  }
  /* 30 Dec 2026: what did not work is the app's red box with a red button (../notice.js) */
  function red(o) { return W.LowiNotice ? W.LowiNotice.box(o) : '<p class="cr-empty" role="alert">' + esc(o.text || o.title || '') + '</p>'; }
  function placeHTML() {
    if (!LIST) return ERR ? red({text: t(ERR === 'sign' ? 'signIn' : 'loadFail'), button: ERR === 'sign' ? '' : t('again'), attr: 'data-cr="reload"'})
      : '<p class="cr-empty" role="status"><span class="vw-spin" aria-hidden="true"></span>' + esc(t('loading')) + '</p>';
    var h = '';
    if (WAIT && LIST.some(function (c) { return c.running; })) h += WAIT.kind === 'connect' && W.StudioHelper ? red({text: W.StudioHelper.why('connect_first'), button: W.StudioHelper.word('hoAdd'), attr: 'data-cr="joinai"'}) : '<p class="cr-wait" role="status">⏳ ' + esc(W.StudioHelper && W.StudioHelper.pause(WAIT) || t('wait')) + '</p>';
    h += '<div class="bx bx-fill bx-k-pink cr-grid" role="list">' + tile({key: 'all'}, 1 + LIST.length + (owner() ? 1 : 0)) + LIST.map(function (c) { return tile(c); }).join('') +
      (owner() ? '<div class="bx-t bx-low cr-tile" role="listitem"><button type="button" class="cr-open cr-addb" data-cr="add" aria-label="' + esc(t('addL')) + '"><span class="cr-face cr-face-add" style="width:72px;height:72px" aria-hidden="true">+</span><b>' + esc(t('add')) + '</b><small>' + esc(t('addL')) + '</small></button></div>' : '') + '</div>';
    if (!LIST.length) h += '<p class="cr-empty">' + esc(t('empty')) + '</p>';
    return h;
  }
  function paintPlace() { var el = P() && P().get('crplace'); if (!el) return; var b = el.querySelector('.cr-place'); if (b) { var h = placeHTML(); if (b.__h !== h) { b.__h = h; b.innerHTML = h; } } }
  function open() {
    if (!P()) return;
    P().push('crplace', {title: t('place'), cls: 'st-dlpg cr-pg', html: '<div class="cr-place"></div>', onClose: function () { schedule(); }, render: function (body) { wire(body); }});
    paintPlace(); load();
  }
  function find(key) { if (key === 'all') return {key: 'all'}; return (LIST || []).filter(function (c) { return c.key === key; })[0] || null; }
  function stop(key) {
    var c = find(key), pr = c && C.progress(c); if (!pr || STOPPING[key]) return;
    STOPPING[key] = 1; paintPlace();
    Promise.all(pr.ids.map(function (id) { return S.tx({action: 'stop', id: id}); })).then(function () { delete STOPPING[key]; LOADING = false; load(); }, function () { delete STOPPING[key]; paintPlace(); S.toast(t('fail').split('.')[0] + '.'); });
  }

  /* ---------- one creator: the head and the chat ---------- */
  function headHTML() {
    var c = CUR; if (!c) return '';
    var all = c.key === 'all', n = all ? TOTAL : c.videos, pr = all ? null : C.progress(c);
    var meta = all ? [t('allS'), countLine(n)] : [c.handle && c.handle !== nameOf(c) ? c.handle : '', countLine(n)].filter(Boolean);
    return '<div class="cr-head">' + face(c, 84) + '<h2 class="cr-name">' + esc(nameOf(c)) + '</h2><p class="cr-meta">' + meta.map(esc).join(' · ') + '</p>' +
      (pr ? '<p class="cr-meta cr-meta-run" role="status"><span class="vw-spin" aria-hidden="true"></span>' + esc(pr.finding ? t('finding') : t('of', {d: pr.done, t: pr.total})) + '</p>' : '') +
      '<div class="cr-acts">' + (all || OLD ? '' : '<button type="button" class="cr-pill" data-cr="vids" aria-label="' + esc(t('listL', {s: nameOf(c)})) + '">' + esc(t('list')) + ' ›</button>') +
      (MSGS.length ? '<button type="button" class="cr-pill" data-cr="clear">' + esc(t('clear')) + '</button>' : '') + '</div></div>';
  }
  function chips(cites) {
    var seen = {}, cs = (cites || []).filter(function (c) { if (!c || !c.n || seen[c.n]) return false; seen[c.n] = 1; return true; }).sort(function (a, b) { return a.n - b.n; });
    if (!cs.length) return '';
    return '<div class="cr-src" aria-label="' + esc(t('src')) + '">' + cs.map(function (c) {
      var label = '<span class="cr-srcn">' + c.n + '</span><span class="cr-srct">' + esc(c.sub || c.title || '') + '</span>', u = C.linkOk(c.url);
      return u ? '<a class="cr-chip" href="' + esc(u) + '" target="_blank" rel="noopener noreferrer">' + label + '</a>' : '<span class="cr-chip">' + label + '</span>';
    }).join('') + '</div>';
  }
  function logHTML() {
    var c = CUR; if (!c) return '';
    if (!MSGS.length && !PENDING) {
      var all = c.key === 'all', n = all ? TOTAL : c.videos;
      return '<p class="cr-hello">' + esc(all ? t('helloAll') : n ? t('hello', {s: nameOf(c), n: n}) : t('hello0')) + '</p>';
    }
    return MSGS.map(function (m) {
      return m.role === 'me' ? '<div class="cr-m cr-me"><p>' + esc(m.text).replace(/\n/g, '<br>') + '</p></div>' : '<div class="cr-m cr-it">' + C.md(m.text) + chips(m.cites) + '</div>';
    }).join('') + (PENDING ? '<div class="cr-m cr-it cr-think" role="status"><span class="cr-dots" aria-hidden="true"><i></i><i></i><i></i></span>' + esc(t('think')) + '</div>' : '');
  }
  function chatEl() { return P() && P().get('crchat'); }
  function paintHead() { var el = chatEl(); if (!el || !CUR) return; if (CUR.key !== 'all') CUR = find(CUR.key) || CUR; var h = el.querySelector('.cr-headw'); if (h) { var x = headHTML(); if (h.__h !== x) { h.__h = x; h.innerHTML = x; } } }
  function paintLog(stick) {
    var el = chatEl(); if (!el) return; var lg = el.querySelector('.cr-log'); if (!lg) return;
    lg.innerHTML = logHTML();
    var nt = el.querySelector('.cr-note'); if (nt) { var tx = NOTE || (ONPHONE && MSGS.length ? t('onPhone') : ''); nt.textContent = tx; nt.hidden = !tx; nt.classList.toggle('is-err', !!NOTE); }
    var b = el.querySelector('[data-cr="send"]'); if (b) b.disabled = PENDING;
    if (stick !== false) toEnd();
  }
  function toEnd() { var el = chatEl(); if (!el) return; var go = function () { el.scrollTop = el.scrollHeight; }; go(); try { W.requestAnimationFrame(go); } catch (e) { } }
  /* 20 Dec 2026 (the owner: "wenn man schreibt, sieht man einfach nicht, was man schreibt"): a chat that was at its newest message
     stays there while its page changes size: the faces in the head load, an answer grows, the keyboard comes up (the frame gets
     shorter, keyboard-fit.js). Scrolled up to read, it stays where you are. */
  function stick(el) {
    if (!el || el.__crStick || !W.ResizeObserver) return; el.__crStick = 1; var end = true;
    el.addEventListener('scroll', function () { end = el.scrollHeight - el.scrollTop - el.clientHeight < 48; }, {passive: true});
    var ro = new W.ResizeObserver(function () { if (end) el.scrollTop = el.scrollHeight; });
    ro.observe(el); for (var c = el.firstElementChild; c; c = c.nextElementSibling) ro.observe(c);
    var lg = el.querySelector('.cr-log'); if (lg) ro.observe(lg);
  }
  function grow(f) { if (!f) return; f.style.height = 'auto'; f.style.height = Math.min(132, Math.max(44, f.scrollHeight)) + 'px'; }
  function openCreator(key) {
    var c = find(key); if (!c || !P()) return;
    CUR = c; SEQ++; PENDING = false; NOTE = ''; ONPHONE = false; MSGS = C.load(ls, C.scopeOf(c));   /* SEQ: this visit of this chat (CUR itself is refreshed when the list reloads) */
    P().push('crchat', {title: nameOf(c), cls: 'st-dlpg cr-pg cr-chatpg', onClose: function () { CUR = null; SEQ++; PENDING = false; schedule(); },
      html: '<div class="cr-headw"></div><div class="cr-log" role="log" aria-live="polite"></div><p class="cr-note" role="status" hidden></p>' +
        '<form class="cr-form" data-cr-form><textarea class="cr-in" rows="1" maxlength="1500" enterkeyhint="send" placeholder="' + esc(t('ph')) + '" aria-label="' + esc(t('ph')) + '"></textarea>' +
        '<button type="submit" class="cr-send" data-cr="send" aria-label="' + esc(t('send')) + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5"/><path d="M5.5 11.5 12 5l6.5 6.5"/></svg></button></form>',
      render: function (body) {
        wire(body);
        var f = body.querySelector('.cr-in'), form = body.querySelector('.cr-form');
        form.addEventListener('submit', function (e) { e.preventDefault(); ask(); });
        f.addEventListener('input', function () { grow(f); });
        f.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && !(W.matchMedia && W.matchMedia('(pointer:coarse)').matches)) { e.preventDefault(); ask(); } });
      }});
    paintHead(); paintLog(); stick(chatEl());
    /* the account's copy of this chat (kept by the server); the longer or later one stays */
    var scope = C.scopeOf(c), my = SEQ;
    call({action: 'history', only: scope === 'all' ? '' : scope}).then(function (j) {
      if (SEQ !== my || PENDING) return;
      var best = C.newer(MSGS, j.msgs); if (JSON.stringify(best) !== JSON.stringify(MSGS)) { MSGS = best; C.save(ls, scope, MSGS); paintHead(); paintLog(); }
    }, function () { });
    schedule();
  }
  function ask() {
    var el = chatEl(), f = el && el.querySelector('.cr-in'), q = f ? f.value.trim() : ''; if (!CUR || PENDING) return;
    if (!q) { if (f) try { f.focus(); } catch (e) { } return; }
    var my = SEQ, scope = C.scopeOf(CUR), hist = C.turns(MSGS), at = new Date().toISOString();
    MSGS.push({role: 'me', text: q, at: at}); PENDING = true; NOTE = ''; f.value = ''; grow(f); paintHead(); paintLog();
    call({action: 'ask', q: q.slice(0, 1500), only: scope === 'all' ? '' : scope, lang: L, history: hist}).then(function (j) {
      if (SEQ !== my) { var kept = C.load(ls, scope); kept.push({role: 'me', text: q, at: at}, {role: 'misty', text: j.answer || '', cites: j.cites || [], at: new Date().toISOString()}); C.save(ls, scope, kept); return; }
      PENDING = false; MSGS.push({role: 'misty', text: String(j.answer || ''), cites: j.cites || [], at: new Date().toISOString()}); MSGS = C.clean(MSGS);
      ONPHONE = j.saved === false; C.save(ls, scope, MSGS); paintHead(); paintLog();
    }, function (e) {
      if (SEQ !== my) return;
      var m = String(e && e.message || ''); PENDING = false; MSGS.pop();
      if ((m === 'members_only' || m === 'sign_in') && W.StudioMember && W.StudioMember.sheet) { try { W.StudioMember.sheet('ai'); } catch (er) { } }
      NOTE = (W.StudioHelper && W.StudioHelper.why(e)) || (m === 'daily' ? t('daily') : m === 'limit' ? t('limit') : m === 'sign_in' || m === 'members_only' ? t('signIn') : t('fail'));
      if (f && !f.value) { f.value = q; grow(f); }
      paintHead(); paintLog();
    });
  }
  function clearChat() {
    if (!CUR || PENDING || !MSGS.length) return;
    if (!W.confirm(t('clearQ'))) return;
    var scope = C.scopeOf(CUR); MSGS = []; NOTE = ''; C.save(ls, scope, []); paintHead(); paintLog(); S.toast(t('cleared'));
    call({action: 'clear', only: scope === 'all' ? '' : scope}).catch(function () { });
  }

  /* ---------- the creator's videos ---------- */
  function vidsHTML() {
    var c = CUR; if (!c) return '';
    if (!VID) return '<p class="cr-empty" role="status"><span class="vw-spin" aria-hidden="true"></span>' + esc(t('busy')) + '</p>';
    if (VID === 'fail') return red({text: t('loadFail'), button: t('again'), attr: 'data-cr="vreload"'});
    var W2 = W.StudioWords, can = W2 && W2.copyData && VID.items.length;
    var h = can ? '<div class="cr-vb"><button type="button" class="cr-pill acc" data-cr="vcopy"' + (VBUSY ? ' disabled' : '') + '>' + esc(VBUSY === 'copy' ? t('busy') : t('copy')) + '</button><button type="button" class="cr-pill acc" data-cr="vpdf"' + (VBUSY ? ' disabled' : '') + '>' + esc(VBUSY === 'pdf' ? t('busy') : t('pdf')) + '</button></div>' : '';
    h += '<p class="ld-label">' + esc(t('known')) + ' · ' + VID.items.length + '</p>';
    h += VID.items.length ? '<div class="cr-vl">' + VID.items.map(function (it) {
      var ti = String(it.title || it.url), tail = ' · ' + nameOf(c); if (ti.length > tail.length && ti.slice(-tail.length) === tail) ti = ti.slice(0, -tail.length);   /* "Title · Channel" on the channel's own page: the title */
      var u = C.linkOk(it.url), tx = esc(ti) + (it.how === 'caption' ? ' <small>(' + esc(t('capOnly')) + ')</small>' : '');
      return u ? '<a class="cr-v" href="' + esc(u) + '" target="_blank" rel="noopener noreferrer"><span>' + tx + '</span><i aria-hidden="true">›</i></a>' : '<span class="cr-v"><span>' + tx + '</span></span>';
    }).join('') + '</div>' : '<p class="cr-empty">' + esc(t('noVids')) + '</p>';
    if (VID.failed && VID.failed.length) {
      h += '<p class="ld-label">' + esc(t('failed')) + ' · ' + VID.failed.length + '</p><p class="note cr-fs">' + esc(t('fromVidS')) + '</p><div class="cr-vl">' + VID.failed.map(function (it, i) {
        var u = C.linkOk(it.url);
        return '<div class="cr-v cr-vf"><span>' + (u ? '<a href="' + esc(u) + '" target="_blank" rel="noopener noreferrer">' + esc(it.title || it.url) + '</a>' : esc(it.title || it.url)) + '<small>' + esc(W.StudioInbox && W.StudioInbox.why ? W.StudioInbox.why({status: 'failed', error: it.error}) : '') + '</small>' +
          (it.how === 'fetch' ? '<small>' + esc(t('fromVidTried')) + '</small>' : '<button type="button" class="cr-pill acc" data-cr="fromvid" data-i="' + i + '"' + (it.busy ? ' disabled' : '') + '>' + esc(it.busy ? t('busy') : t('fromVid')) + '</button>') + '</span></div>';
      }).join('') + '</div>';
    }
    return h;
  }
  function paintVids() { var el = P() && P().get('crvids'); if (!el) return; var b = el.querySelector('.cr-vids'); if (b) b.innerHTML = vidsHTML(); }
  function loadVids() { var my = SEQ; VID = null; paintVids(); call({action: 'creator', key: CUR.key}).then(function (j) { if (SEQ !== my) return; VID = {items: j.items || [], failed: j.failed || []}; paintVids(); }, function () { if (SEQ !== my) return; VID = 'fail'; paintVids(); }); }
  function openVids() {
    if (!CUR || CUR.key === 'all' || !P()) return;
    P().push('crvids', {title: nameOf(CUR), cls: 'st-dlpg cr-pg', html: '<div class="cr-vids"></div>', onClose: function () { VID = null; VBUSY = ''; }, render: function (body) { wire(body); }});
    loadVids();
  }
  function vText(kind) {
    var W2 = W.StudioWords; if (!W2 || !CUR || VBUSY) return;
    VBUSY = kind; paintVids();
    var p = call({action: 'creatortext', key: CUR.key}), done = function () { VBUSY = ''; paintVids(); };
    (kind === 'copy' ? W2.copyData(p) : W2.pdfData(p)).then(done, done);
  }
  /* "Get the words from the video": the queue fetches the file itself (supabase/functions/tx FROMVIDEO) */
  function fromFailed(i) {
    var it = VID && VID.failed && VID.failed[i]; if (!it || it.busy) return;
    it.busy = true; paintVids();
    S.tx({action: 'fromvideo', id: it.job, url: it.url}).then(function () { S.toast(t('fromVidOn')); LOADING = false; load(); loadVids(); }, function (e) {
      it.busy = false; paintVids(); var m = String(e && e.message || ''); S.toast(m === 'bad_action' ? t('fromVidOld') : m === 'owner_only' ? t('ownerOnly') : t('fail').split('.')[0] + '.');
    });
  }
  function fromVideo(link, quiet) {
    link = String(link || '').trim(); if (!link) return Promise.resolve(false);
    return S.tx({action: 'start', text: link, how: 'video'}).then(function (j) { if (j.how !== 'video') S.toast(t('fromVidOld')); else if (!quiet) S.toast(t('fromVidOn')); LOADING = false; if (LIST) load(); return j.how === 'video'; }, function (e) {
      var m = String(e && e.message || ''); S.toast(m === 'owner_only' ? t('ownerOnly') : t('fail').split('.')[0] + '.'); return false;
    });
  }

  /* ---------- the door on the Download tab (studio/home.js puts cardHTML() there) ---------- */
  function cardHTML() {
    var cs = (LIST || []).slice(0, (LIST || []).length > 5 ? 4 : 5), more = LIST ? LIST.length - cs.length : 0;
    var faces = '<button type="button" class="bx-t bx-low cr-mini' + wide(1 + cs.length + (more > 0 ? 1 : 0)) + '" data-cr="openall" aria-label="' + esc(t('openL', {s: t('all')})) + '">' + face({key: 'all'}, 52) + '<small>' + esc(t('all')) + '</small></button>' +
      cs.map(function (c) { var pr = C.progress(c); return '<button type="button" class="bx-t bx-low cr-mini' + (pr ? ' is-run' : '') + '" data-cr="open" data-key="' + esc(c.key) + '" aria-label="' + esc(t('openL', {s: nameOf(c)})) + '">' + face(c, 52) + '<small>' + esc(pr && pr.total ? pr.done + '/' + pr.total : nameOf(c)) + '</small></button>'; }).join('') +
      (more > 0 ? '<button type="button" class="bx-t bx-low cr-mini" data-cr="place" aria-label="' + esc(t('place')) + '"><span class="cr-face cr-face-add" style="width:52px;height:52px" aria-hidden="true">+' + more + '</span><small>' + esc(t('place')) + '</small></button>' : '');
    return '<section class="cr-card bx-k-pink" data-dc="cr" aria-label="' + esc(t('cardT')) + '"><div class="bx-h cr-card-h"><h2>' + esc(t('cardT')) + '</h2><button type="button" class="cs-all" data-cr="place" aria-label="' + esc(t('place')) + '">' + esc(t('cardGo')) + ' ›</button></div>' +
      '<p class="cr-card-s">' + esc(t('cardS')) + '</p><div class="bx-g bx-fill cr-row">' + faces + '</div></section>';
  }
  function paintCard() { var el = D.querySelector('.cr-cardw'); if (el) { var h = cardHTML(); if (el.__h !== h) { el.__h = h; el.innerHTML = h; } } }
  function mountCard(host) { if (!host) return; host.classList.add('cr-cardw'); wire(host); paintCard(); if (!LIST && !LOADING) load(); }
  /* from the Download tab a face opens the creators first, then the chat on top of it, so Back still goes one step at a time */
  function openVia(key) { open(); if (find(key)) openCreator(key); else if (LOADING) LOADING.then(function () { if (P().get('crplace') && !P().get('crchat') && find(key)) openCreator(key); }); }

  function wire(el) {
    if (!el || el.__cr) return; el.__cr = 1;
    el.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-cr]'); if (!b || !el.contains(b)) return; var k = b.getAttribute('data-cr');
      if (k === 'open') return el.classList.contains('cr-cardw') ? openVia(b.getAttribute('data-key')) : openCreator(b.getAttribute('data-key'));
      if (k === 'openall') return openVia('all');
      if (k === 'place') return open();
      if (k === 'stop') return stop(b.getAttribute('data-key'));
      if (k === 'joinai') { if (W.StudioHelper) W.StudioHelper.connect().then(function (on) { if (on) load(); }); return; }
      if (k === 'reload') { LOADING = false; ERR = ''; paintPlace(); return load(); }
      if (k === 'add') { P().back(); setTimeout(function () { var f = D.getElementById('stDlIn'); if (f) try { f.focus(); } catch (er) { } }, 80); return; }
      if (k === 'vids') return openVids();
      if (k === 'clear') return clearChat();
      if (k === 'vreload') return loadVids();
      if (k === 'vcopy') return vText('copy');
      if (k === 'vpdf') return vText('pdf');
      if (k === 'fromvid') return fromFailed(Number(b.getAttribute('data-i')));
    });
  }
  D.addEventListener('visibilitychange', function () { if (!D.hidden && P() && P().get('crplace')) { LOADING = false; load(); } });
  W.StudioCreators = {open: open, openCreator: openVia, openAll: function () { openVia('all'); }, mountCard: mountCard, fromVideo: fromVideo, reload: function () { LOADING = false; return load(); },
    canFetch: function () { return owner(); }, label: function (k) { return T[k] ? t(k) : ''; }, _T: T};
})(window, document);
