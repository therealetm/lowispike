/* LOWiSPIKE Studio · Knowledge (5 Dec 2026, Emmanuel: "We have profile, swipe file, agent file. And then ... another thing called
   knowledge. And that's where then all the PDFs live ... that anyone can also just download ... another button ... talk to Misty ...
   about content ... that accesses this knowledge, and then we can click on that, and that opens the chat.")
   The 4th Studio tab. It lists every channel / video batch made with "Words from a video" and the PDFs the owner adds here. Everyone
   sees the list (titles and counts, no text); members download the PDFs and use the chat; the owner adds, deletes and hides.
   "Talk to Misty about content" opens a chat of its own (supabase/functions/knowledge), not the food chat: Misty answers only from these
   sources and puts [1], [2] after each point, with the video or PDF each number comes from. The server checks every rule again. */
(function (W, D) {
  'use strict';
  var S = W.STUDIO; if (!S || W.StudioKnowledge) return;
  var I = {en: 0, de: 1, es: 2}[S.L] || 0, esc = S.esc;
  var T = {
    talk: ['Talk to Misty about content', 'Mit Misty über Content reden', 'Hablar con Misty sobre contenido'],
    add: ['Add PDF', 'PDF hinzufügen', 'Añadir PDF'], adding: ['Reading PDF…', 'PDF wird gelesen…', 'Leyendo PDF…'],
    saving: ['Saving…', 'Speichert…', 'Guardando…'],
    hTx: ['From your videos', 'Aus deinen Videos', 'De tus vídeos'], hWords: ['Words from a video', 'Text aus Video', 'Texto de un vídeo'], hPdf: ['PDFs', 'PDFs', 'PDFs'],
    note: ['Misty answers from everything here. Paste video or channel links below: they turn into words here and Misty can use them.', 'Misty antwortet aus allem hier. Füg unten Video- oder Kanal-Links ein: Sie werden hier zu Text und Misty kann sie nutzen.', 'Misty responde con todo lo que hay aquí. Pega abajo enlaces de vídeos o canales: se pasan a texto aquí y Misty puede usarlos.'],
    noTx: ['No transcripts yet.', 'Noch keine Transkripte.', 'Aún no hay transcripciones.'], noPdf: ['No PDFs yet.', 'Noch keine PDFs.', 'Aún no hay PDFs.'],
    loading: ['Loading…', 'Lädt…', 'Cargando…'], fail: ['Could not load. Try again.', 'Konnte nicht laden. Versuch es nochmal.', 'No se pudo cargar. Inténtalo de nuevo.'],
    videos: ['{n} videos', '{n} Videos', '{n} vídeos'], videos1: ['1 video', '1 Video', '1 vídeo'], pages: ['{n} pages', '{n} Seiten', '{n} páginas'], pages1: ['1 page', '1 Seite', '1 página'],
    running: ['still adding', 'wird noch ergänzt', 'aún añadiendo'], hidden: ['hidden from Misty', 'für Misty ausgeblendet', 'oculto para Misty'],
    noText: ['no readable text (a scan): Misty can’t read it', 'kein lesbarer Text (ein Scan): Misty kann ihn nicht lesen', 'sin texto legible (escaneado): Misty no puede leerlo'],
    pdf: ['PDF', 'PDF', 'PDF'], making: ['Making PDF…', 'PDF wird erstellt…', 'Creando PDF…'], ask1: ['Ask', 'Fragen', 'Preguntar'],
    del: ['Delete', 'Löschen', 'Eliminar'], hide: ['Hide', 'Ausblenden', 'Ocultar'], show: ['Show', 'Einblenden', 'Mostrar'],
    delQ: ['Delete this PDF? Misty stops using it.', 'Dieses PDF löschen? Misty nutzt es dann nicht mehr.', '¿Eliminar este PDF? Misty dejará de usarlo.'],
    delPdf: ['Delete PDF', 'PDF löschen', 'Eliminar PDF'],
    big: ['That PDF is over 25 MB.', 'Das PDF ist größer als 25 MB.', 'Ese PDF supera los 25 MB.'], notPdf: ['That isn’t a PDF.', 'Das ist kein PDF.', 'Eso no es un PDF.'],
    added: ['Added. Misty can read it now.', 'Hinzugefügt. Misty kann es jetzt lesen.', 'Añadido. Misty ya puede leerlo.'],
    addedScan: ['Added, but it has no text Misty can read (it looks like a scan).', 'Hinzugefügt, aber ohne Text, den Misty lesen kann (sieht aus wie ein Scan).', 'Añadido, pero no tiene texto que Misty pueda leer (parece escaneado).'],
    chat: ['Misty · Content', 'Misty · Content', 'Misty · Contenido'], back: ['Back', 'Zurück', 'Atrás'],
    hello: ['Ask me anything about content. I answer only from your Knowledge, and the small numbers show where each point comes from.', 'Frag mich alles zu Content. Ich antworte nur aus deinem Wissen, und die kleinen Zahlen zeigen, woher jeder Punkt kommt.', 'Pregúntame lo que quieras sobre contenido. Respondo solo con tu Conocimiento, y los números pequeños muestran de dónde viene cada punto.'],
    helloOne: ['Ask me about “{t}”. I answer from this source only.', 'Frag mich zu „{t}“. Ich antworte nur aus dieser Quelle.', 'Pregúntame sobre «{t}». Respondo solo con esta fuente.'],
    empty: ['There’s nothing in Knowledge for me to read yet. Paste a channel link in Knowledge, or add a PDF.', 'Im Wissen gibt es noch nichts zum Lesen. Füg im Wissen einen Kanal-Link ein oder ein PDF hinzu.', 'Aún no hay nada en Conocimiento que pueda leer. Pega un enlace de canal en Conocimiento o añade un PDF.'],
    ph: ['Ask about hooks, scripts, formats…', 'Frag nach Hooks, Skripten, Formaten…', 'Pregunta por hooks, guiones, formatos…'], send: ['Send', 'Senden', 'Enviar'],
    think: ['Misty is reading your sources…', 'Misty liest deine Quellen…', 'Misty está leyendo tus fuentes…'],
    from: ['Sources', 'Quellen', 'Fuentes'], part: ['part {n}', 'Teil {n}', 'parte {n}'], copy: ['Copy', 'Kopieren', 'Copiar'], copied: ['Copied', 'Kopiert', 'Copiado'],
    noCite: ['No source numbers in this answer: it isn’t from your Knowledge.', 'Keine Quellennummern in dieser Antwort: sie stammt nicht aus deinem Wissen.', 'Sin números de fuente en esta respuesta: no viene de tu Knowledge.'],
    limit: ['Google’s free AI limit is reached. Try again {w}.', 'Googles kostenloses KI-Limit ist erreicht. Versuch es {w} nochmal.', 'Se alcanzó el límite gratuito de IA de Google. Inténtalo {w}.'],
    daily: ['That’s today’s 30 questions. More tomorrow.', 'Das waren die 30 Fragen für heute. Morgen geht’s weiter.', 'Esas fueron las 30 preguntas de hoy. Más mañana.'],
    aFail: ['Misty couldn’t answer. Try again.', 'Misty konnte nicht antworten. Versuch es nochmal.', 'Misty no pudo responder. Inténtalo de nuevo.'],
    newChat: ['New chat', 'Neuer Chat', 'Nuevo chat'],
    newQ: ['Start a new chat? This conversation will be deleted.', 'Neuen Chat starten? Dieses Gespräch wird gelöscht.', '¿Empezar un chat nuevo? Esta conversación se borrará.'],
    srcN: ['{n} sources', '{n} Quellen', '{n} fuentes'], srcN1: ['1 source', '1 Quelle', '1 fuente'],
    inMin: ['in {n} min', 'in {n} Min.', 'en {n} min'], at: ['at {n}', 'um {n}', 'a las {n}']
  };
  var t = function (k, n, x) { if (n === 1 && T[k + '1']) k = k + '1'; return T[k][I].replace('{n}', n).replace('{t}', x || ''); };
  var ST = {level: '', tx: [], pdf: [], err: false, busy: {}, adding: ''}, CHAT = null;

  /* ---- talking to the knowledge function (same sign-in as the rest of Studio) ---- */
  function call(body) {
    return S.tok().then(function (tk) {
      var form = body instanceof FormData, h = {apikey: S.PUBKEY, Authorization: 'Bearer ' + tk}; if (!form) h['Content-Type'] = 'application/json';
      return fetch(S.SBURL + '/functions/v1/knowledge', {method: 'POST', headers: h, body: form ? body : JSON.stringify(body)});
    }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || !j.ok) { var e = new Error(j && j.error || 'failed'); e.data = j; e.status = r.status; throw e; } return j; }); });
  }
  var member = function () { return ST.level === 'owner' || ST.level === 'member'; }, owner = function () { return ST.level === 'owner'; };
  function gate() { if (W.StudioMember) StudioMember.sheet('view'); }
  function load() {
    return call({action: 'list'}).then(function (j) { ST.level = j.level; ST.tx = j.tx || []; ST.pdf = j.pdf || []; ST.err = false; }, function () { ST.err = true; }).then(paint);
  }

  /* ---- the tab ---- */
  var ROOT = null;
  function render(main) { ROOT = main; paint(); load(); }
  function size(b) { return b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB'; }
  function row(s) {
    var isPdf = s.kind === 'pdf', b = ST.busy[s.id];
    var meta = isPdf ? [s.count ? t('pages', s.count) : '', size(s.bytes || 0)] : [t('videos', s.count), s.running ? t('running') : ''];
    if (s.hidden) meta.push(t('hidden')); if (isPdf && s.status === 'no_text') meta.push(t('noText'));
    var ask = !s.hidden && !(isPdf && s.status !== 'ready');
    return '<div class="kn-it' + (s.hidden ? ' off' : '') + '"><div class="kn-ic" aria-hidden="true">' + (isPdf ? '📄' : s.kind === 'channel' ? '📺' : '🎬') + '</div><div class="kn-tx"><b>' + esc(s.title) + '</b><small>' + esc(meta.filter(Boolean).join(' · ')) + '</small>' +
      '<div class="kn-bt"><button class="pill" data-kn="dl" data-id="' + esc(s.id) + '"' + (b ? ' disabled' : '') + '>' + (b === 'dl' ? '<span class="vw-spin"></span>' + esc(t('making')) : '↓ ' + esc(t('pdf'))) + '</button>' +
      (ask ? '<button class="pill" data-kn="one" data-id="' + esc(s.id) + '">' + esc(t('ask1')) + '</button>' : '') +
      (owner() ? (isPdf ? '<button class="pill kn-del" data-kn="del" data-id="' + esc(s.id) + '"' + (b ? ' disabled' : '') + '>🗑 ' + esc(t('delPdf')) + '</button>' : '<button class="pill" data-kn="hide" data-id="' + esc(s.id) + '"' + (b ? ' disabled' : '') + '>' + esc(s.hidden ? t('show') : t('hide')) + '</button>') : '') + '</div></div></div>';
  }
  /* 5 Dec 2026: for the owner, "Words from a video" (the paste box and Your transcripts) lives here, so a channel shows once: its job card
     carries Ask and Hide, and "From your videos" only lists what has no job card. WHOST is kept between repaints so typing survives. */
  var WHOST = null, RELOAD = 0;
  function jobExtra(j) {
    var s = find('tx:' + j.id), b = s && ST.busy[s.id];
    if (!s) { if ((j.done || 0) > 0 && !RELOAD) RELOAD = setTimeout(function () { RELOAD = 0; load(); }, 4000); return ''; }
    return (s.hidden ? '' : '<button class="pill" data-kn="one" data-id="' + esc(s.id) + '">' + esc(t('ask1')) + '</button>') +
      '<button class="pill" data-kn="hide" data-id="' + esc(s.id) + '"' + (b ? ' disabled' : '') + '>' + esc(s.hidden ? t('show') : t('hide')) + '</button>';
  }
  var LASTJ = '';
  W.addEventListener('studio-words', function () { var ids = StudioWords.jobIds().join(','); if (ids !== LASTJ) { LASTJ = ids; paint(); } });
  function words() { return owner() && W.StudioWords && StudioWords.mount; }
  function paint() {
    if (!ROOT || S.tab() !== 'knowledge') return;
    var first = !ST.level && !ST.err, wd = words(), jobIds = wd && StudioWords.jobIds ? StudioWords.jobIds() : null;
    var txList = ST.tx.filter(function (s) { return !jobIds || jobIds.indexOf(String(s.id).replace(/^tx:/, '')) < 0; });
    ROOT.innerHTML = '<div class="btns lkbar kn-top"><button class="btn pri" data-kn="talk">💬 ' + esc(t('talk')) + '</button>' +
      (owner() ? '<button class="btn" data-kn="add"' + (ST.adding ? ' disabled' : '') + '>' + (ST.adding ? '<span class="vw-spin"></span>' + esc(ST.adding) : '＋ ' + esc(t('add'))) + '</button><input type="file" id="knfile" accept="application/pdf,.pdf" hidden>' : '') + '</div>' +
      '<p class="note kn-note">' + esc(t('note')) + '</p>' +
      (first ? '<div class="empty">' + esc(t('loading')) + '</div>' : ST.err ? '<div class="empty">' + esc(t('fail')) + '</div>' :
        (wd ? '<h3 class="kn-h">' + esc(t('hWords')) + '</h3><div id="knWords"></div>' + (txList.length ? '<h3 class="kn-h">' + esc(t('hTx')) + '</h3>' + txList.map(row).join('') : '') :
        '<h3 class="kn-h">' + esc(t('hTx')) + '</h3>' + (ST.tx.length ? ST.tx.map(row).join('') : '<p class="note">' + esc(t('noTx')) + '</p>')) +
        '<h3 class="kn-h">' + esc(t('hPdf')) + '</h3>' + (ST.pdf.length ? ST.pdf.map(row).join('') : '<p class="note">' + esc(t('noPdf')) + '</p>'));
    var slot = wd && D.getElementById('knWords');
    if (slot) { WHOST = WHOST || D.createElement('div'); WHOST.className = 'kn-words'; slot.replaceWith(WHOST); if (StudioWords.host() !== WHOST) StudioWords.mount(WHOST, jobExtra); else StudioWords.repaint(); }
  }

  /* ---- PDFs: the owner adds one; its text is read here on the phone with pdf.js (Apache-2.0, vendor/pdfjs-3.11.174) ---- */
  function pdfjs() {
    if (W.pdfjsLib) return Promise.resolve(W.pdfjsLib);
    return new Promise(function (ok, no) { var sc = D.createElement('script'); sc.src = '../vendor/pdfjs-3.11.174/pdf.min.js'; sc.onload = function () { W.pdfjsLib.GlobalWorkerOptions.workerSrc = '../vendor/pdfjs-3.11.174/pdf.worker.min.js'; ok(W.pdfjsLib); }; sc.onerror = no; D.head.appendChild(sc); });
  }
  function readPdf(file) {
    return Promise.all([pdfjs(), file.arrayBuffer()]).then(function (r) {
      return r[0].getDocument({data: new Uint8Array(r[1]), isEvalSupported: false}).promise.then(function (doc) {
        var pages = [], n = Math.min(doc.numPages, 1500), i = 1;
        var next = function () {
          if (i > n) return {pages: doc.numPages, text: pages.join('\n\n')};
          return doc.getPage(i).then(function (p) { return p.getTextContent(); }).then(function (c) {
            var s = '', lastY = null; c.items.forEach(function (it) { var y = it.transform ? it.transform[5] : null; if (lastY != null && y != null && Math.abs(y - lastY) > 2) s += '\n'; else if (s && !/\s$/.test(s)) s += ' '; s += it.str; lastY = y; });
            pages.push(s.replace(/[ \t]+\n/g, '\n').trim()); i++; return next();
          });
        };
        return next();
      });
    });
  }
  function addPdf(file) {
    if (!file) return; if (file.size > 25 * 1024 * 1024) return S.toast(t('big'));
    if (!/pdf$/i.test(file.type || '') && !/\.pdf$/i.test(file.name || '')) return S.toast(t('notPdf'));
    ST.adding = t('adding'); paint();
    readPdf(file).catch(function () { return {pages: 0, text: ''}; }).then(function (r) {
      ST.adding = t('saving'); paint();
      var f = new FormData(); f.append('file', file, file.name || 'document.pdf'); f.append('text', r.text || ''); f.append('pages', String(r.pages || 0)); f.append('title', (file.name || '').replace(/\.pdf$/i, ''));
      return call(f).then(function () { S.toast((r.text || '').replace(/\s/g, '').length >= 200 ? t('added') : t('addedScan')); });
    }).catch(function (e) { S.toast(e && e.message === 'not_pdf' ? t('notPdf') : e && e.message === 'too_big' ? t('big') : t('fail')); })
      .then(function () { ST.adding = ''; return load(); });
  }
  function jspdf() { if (W.jspdf) return Promise.resolve(W.jspdf); return new Promise(function (ok, no) { var sc = D.createElement('script'); sc.src = '../vendor/jspdf-2.5.2.umd.min.js'; sc.onload = function () { ok(W.jspdf); }; sc.onerror = no; D.head.appendChild(sc); }); }
  function latin(x) { return String(x || '').replace(/[\u2018\u2019\u201a]/g, "'").replace(/[\u201c\u201d\u201e]/g, '"').replace(/[\u2013\u2014]/g, '-').replace(/\u2026/g, '...').normalize('NFC').replace(/[^\x09\x0a\x0d\x20-\x7e\xa0-\xff]/g, ''); }
  function find(id) { return ST.tx.concat(ST.pdf).filter(function (s) { return s.id === id; })[0]; }
  function download(id) {
    if (!member()) return gate();
    var s = find(id); if (!s) return; ST.busy[id] = 'dl'; paint();
    var done = function () { delete ST.busy[id]; paint(); };
    if (s.kind === 'pdf') {   /* the PDF as it was added, through a 5-minute private link */
      return call({action: 'file', id: id}).then(function (j) { var a = D.createElement('a'); a.href = j.url; a.download = j.name || 'document.pdf'; a.rel = 'noopener'; a.target = '_blank'; D.body.appendChild(a); a.click(); a.remove(); }, function (e) { if (e.status === 403 || e.status === 401) gate(); else S.toast(t('fail')); }).then(done);
    }
    /* a channel or video batch: the same PDF layout as Words from a video */
    Promise.all([call({action: 'text', id: id}), jspdf()]).then(function (r) {
      var d = r[0], doc = new r[1].jsPDF({unit: 'pt', format: 'a4'}), M = 54, Wd = 595 - 2 * M, y = M, H = 842, lat = latin;
      var line = function (txt, sz, bold, gap, color) { doc.setFont('helvetica', bold ? 'bold' : 'normal'); doc.setFontSize(sz); doc.setTextColor(color || 20); doc.splitTextToSize(lat(txt), Wd).forEach(function (l) { if (y + sz > H - M) { doc.addPage(); y = M; } doc.text(l, M, y + sz); y += sz * 1.38; }); y += gap || 0; };
      line(d.source.title, 20, true, 4); line(d.source.source || '', 9, false, 2, 90); line(d.items.length + ' transcripts · ' + new Date().toISOString().slice(0, 10), 9, false, 14, 90);
      if (d.items.length > 1) { line('Contents', 12, true, 4); d.items.forEach(function (it, n) { line((n + 1) + '. ' + (it.title || it.url), 9, false, 0, 60); }); doc.addPage(); y = M; }
      d.items.forEach(function (it, n) { if (n && y > H - M - 120) { doc.addPage(); y = M; } else if (n) y += 18; line((n + 1) + '. ' + (it.title || it.url), 13, true, 2); line(it.url + (it.how === 'caption' ? ' - caption only, not the spoken words' : ''), 8.5, false, 8, 90); String(it.text || '-').split(/\n{2,}/).forEach(function (p) { line(p, 10.5, false, 6); }); });
      doc.save((lat(d.source.title).replace(/[^\w\- ]+/g, '').trim().slice(0, 60).replace(/\s+/g, '-') || 'transcripts') + '.pdf');
    }).catch(function (e) { if (e && (e.status === 403 || e.status === 401)) gate(); else S.toast(t('fail')); }).then(done);
  }
  function ownerAct(k, id) {
    var s = find(id); if (!s || !owner()) return;
    if (k === 'del' && !W.confirm(t('delQ'))) return;
    ST.busy[id] = k; paint();
    call(k === 'del' ? {action: 'remove', id: id} : {action: 'hide', id: id, hide: !s.hidden}).catch(function () { S.toast(t('fail')); }).then(function () { delete ST.busy[id]; return load(); });
  }

  /* ---- the chat: a full page of its own ----
     5 Dec 2026 (Emmanuel: "there's no chat history. It disappears ... I wanna sometimes just leave or go back into the chat. Also, the
     interface looks a bit weird."): the chat is saved on the server per user and per scope (the whole Knowledge, or one source opened
     with Ask) and comes back when you reopen it, also after closing the app. "New chat" starts over. The header with Back sits on top,
     the world's Home pill is hidden while the chat is open, the input bar sits flush on the safe area and follows the keyboard, the
     [n] numbers are small and come after the punctuation, and the sources fold into one line per answer. */
  /* 5 Dec 2026, later (Emmanuel: "Look at how the chatbot food looks compared to my chatbot for the content. That one looks shit, so we
     already have something that looks good."): the content chat now wears the food chat's design. Its CSS is generated from the food chat's
     own CSS (scripts/kn-chat-css.js -> kn-chat.css, #lwAsk renamed #knchat), and the markup uses the same ak-* pieces: the companion and its
     name in the middle, back on the left, share / chats / new chat on the right, the blurred colour background, glass bubbles with the
     companion beside Misty's answers, quick questions above the box, and the rounded "Ask Misty…" box with mic and send. Only the words
     are about content, and the answers still come only from Knowledge with source numbers. The food chat itself is not touched.
     Voice (Emmanuel: "talk on the phone with it, with the AI, just like ChatGPT or Gemini ... I can click on speak and then it speaks the
     text. Or even better, it sends me voice notes"): under each answer Speak (the phone's own voice, free, nothing sent anywhere) and Voice
     note (Google's natural voice through knowledge-voice, a player you can replay and save); the mic writes what you say into the box;
     the phone button starts a hands-free call: you talk, Misty answers out loud from Knowledge, then listens again. iPhone home-screen
     apps have no speech recognition (WebKit bug 225298), so the mic and the call record short clips and Gemini writes them down. */
  var CHATS = {}, VIEW = 'chat', NOTES = {}, VMODE = false;
  try { VMODE = localStorage.getItem('knVoiceMode') === '1'; } catch (e) {}
  /* 5 Dec 2026 (Emmanuel: "the voice note should only appear when we specifically ask the AI to send a voice note ... Or when I click on the
     button that activates a voice note chat, which means every message that comes back is always a voice note"): no Voice note button
     under answers any more. A reply comes back as a voice note when the question asks for one, or while the voice-note button by the
     box is on; the words stay as small text under the player. */
  var VOICE_ASK = /voice[\s-]?(note|message|memo|msg)|audio (note|message)|sprach(nachricht|notiz|memo|aufnahme)|als (audio|sprach)|vorlesen lassen|nota de voz|mensaje de voz|audio de voz/i;
  var IC = {back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>', send: '<svg viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
    mic: '<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
    share: '<svg viewBox="0 0 24 24"><path d="M12 3v12M7 8l5-5 5 5M5 13v6h14v-6"/></svg>', chats: '<svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h10"/></svg>',
    neu: '<svg viewBox="0 0 24 24"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>',
    phone: '<svg viewBox="0 0 24 24"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/></svg>',
    spk: '<svg viewBox="0 0 24 24"><path d="M11 5L6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/></svg>',
    stop: '<svg viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>', wave: '<svg viewBox="0 0 24 24"><path d="M3 12h2M7 8v8M11 5v14M15 8v8M19 11v2"/></svg>'};
  var V = {
    hi: ['Hi! I’m Misty for content. Ask me about hooks, scripts and what worked, and I answer only from your Knowledge.', 'Hi! Ich bin Misty für Content. Frag mich nach Hooks, Skripten und was funktioniert hat. Ich antworte nur aus deinem Wissen.', '¡Hola! Soy Misty para contenido. Pregúntame por hooks, guiones y qué funcionó; respondo solo con tu Knowledge.'],
    c1: ['Hook ideas', 'Hook-Ideen', 'Ideas de hooks'], q1: ['Give me 5 hook ideas from my Knowledge.', 'Gib mir 5 Hook-Ideen aus meinem Wissen.', 'Dame 5 ideas de hooks de mi Knowledge.'],
    c2: ['What worked for founders', 'Was bei Gründern funktioniert hat', 'Qué funcionó a los fundadores'], q2: ['What worked for the founders in my Knowledge to get users and money?', 'Was hat bei den Gründern in meinem Wissen funktioniert, um Nutzer und Geld zu bekommen?', '¿Qué les funcionó a los fundadores de mi Knowledge para conseguir usuarios y dinero?'],
    c3: ['Turn this into a script', 'Mach daraus ein Skript', 'Conviértelo en guion'], q3: ['Turn the strongest idea in my Knowledge into a 30-second video script.', 'Mach aus der stärksten Idee in meinem Wissen ein 30-Sekunden-Videoskript.', 'Convierte la idea más fuerte de mi Knowledge en un guion de vídeo de 30 segundos.'],
    c4: ['Best formats', 'Beste Formate', 'Mejores formatos'], q4: ['Which video formats come up most in my Knowledge?', 'Welche Videoformate kommen in meinem Wissen am häufigsten vor?', '¿Qué formatos de vídeo aparecen más en mi Knowledge?'],
    ph: ['Ask Misty…', 'Frag Misty…', 'Pregunta a Misty…'], sub: ['Content', 'Content', 'Contenido'],
    chats: ['Your chats', 'Deine Chats', 'Tus chats'], all: ['All your Knowledge', 'Dein ganzes Wissen', 'Todo tu Knowledge'], share: ['Share', 'Teilen', 'Compartir'], shared: ['Copied the chat', 'Chat kopiert', 'Chat copiado'],
    speak: ['Speak', 'Vorlesen', 'Leer'], stopS: ['Stop', 'Stopp', 'Parar'], note: ['Voice note', 'Sprachnachricht', 'Nota de voz'], making: ['Making voice note…', 'Sprachnachricht wird erstellt…', 'Creando nota de voz…'],
    save: ['Save', 'Speichern', 'Guardar'], noteDay: ['That’s today’s voice notes. More tomorrow, or tap Speak.', 'Das waren die Sprachnachrichten für heute. Morgen wieder, oder tippe auf Vorlesen.', 'Esas fueron las notas de voz de hoy. Más mañana, o toca Leer.'],
    noteFail: ['Couldn’t make the voice note. Tap Speak instead.', 'Sprachnachricht ging nicht. Tippe stattdessen auf Vorlesen.', 'No se pudo crear la nota de voz. Toca Leer.'],
    vmode: ['Voice-note replies', 'Antworten als Sprachnachricht', 'Respuestas en nota de voz'], vmOn: ['Voice-note replies on: Misty answers with voice notes.', 'Sprachnachrichten an: Misty antwortet mit Sprachnachrichten.', 'Notas de voz activadas: Misty responde con notas de voz.'],
    vmOff: ['Voice-note replies off.', 'Sprachnachrichten aus.', 'Notas de voz desactivadas.'],
    noVoice: ['This phone has no voice for reading aloud.', 'Dieses Handy hat keine Vorlesestimme.', 'Este móvil no tiene voz para leer.'],
    noMic: ['Allow the microphone for LOWiSPIKE in Settings, then try again.', 'Erlaube LOWiSPIKE das Mikrofon in den Einstellungen und versuch es nochmal.', 'Permite el micrófono para LOWiSPIKE en Ajustes y vuelve a intentarlo.'],
    rec: ['Listening… tap the mic to stop', 'Hört zu… tippe aufs Mikro zum Stoppen', 'Escuchando… toca el micrófono para parar'], writing: ['Writing it down…', 'Wird aufgeschrieben…', 'Escribiendo…'], heardNone: ['I didn’t catch that.', 'Das hab ich nicht verstanden.', 'No lo entendí.'],
    call: ['Call Misty', 'Misty anrufen', 'Llamar a Misty'], cListen: ['Listening…', 'Hört zu…', 'Escuchando…'], cHear: ['Got it…', 'Verstanden…', 'Entendido…'], cThink: ['Reading your sources…', 'Liest deine Quellen…', 'Leyendo tus fuentes…'],
    cSpeak: ['Speaking · tap to interrupt', 'Spricht · tippen zum Unterbrechen', 'Hablando · toca para interrumpir'], cEnd: ['End', 'Beenden', 'Colgar'], cMute: ['Mute', 'Stumm', 'Silenciar'], cMuted: ['Muted · tap Mute to talk', 'Stumm · tippe auf Stumm zum Reden', 'Silenciado · toca Silenciar para hablar'],
    cHint: ['Talk when you’re ready. Your words and Misty’s answers are saved in this chat.', 'Sprich, wenn du bereit bist. Deine Worte und Mistys Antworten werden in diesem Chat gespeichert.', 'Habla cuando quieras. Tus palabras y las respuestas de Misty se guardan en este chat.']
  };
  var v = function (k) { return V[k][I]; };
  function css() {
    if (D.getElementById('knChatCss')) return;
    var l = D.createElement('link'); l.id = 'knChatCss'; l.rel = 'stylesheet'; l.href = 'kn-chat.css?v=1'; D.head.appendChild(l);
    var s = D.createElement('style'); s.textContent = '#knchat:not(.on){display:none}#knchat .ak-m.a{white-space:normal}#knchat .ak-t small{display:block;font-size:11.5px;color:rgba(255,255,255,.55);font-weight:500;line-height:1.2;max-width:52vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
      '#knchat .kn-n{font-size:10.5px;font-weight:700;color:#bfe6ff;opacity:.85;margin-left:1px;line-height:0}#knchat .kn-nc{margin:8px 0 0;font-size:12px;color:rgba(255,255,255,.5)}' +
      '#knchat .kn-src{margin-top:8px;font-size:13px}#knchat .kn-src summary{cursor:pointer;color:#bfe6ff;font-weight:600;list-style:none}#knchat .kn-src summary::-webkit-details-marker{display:none}#knchat .kn-src ul{margin:6px 0 0;padding:0;list-style:none;display:flex;flex-direction:column;gap:6px}' +
      '#knchat .kn-src li{display:flex;gap:8px}#knchat .kn-ns{flex:none;min-width:22px;color:#bfe6ff;font-weight:700}#knchat .kn-sn{min-width:0}#knchat .kn-sn a{color:#fff}#knchat .kn-sn small{display:block;color:rgba(255,255,255,.5)}' +
      '#knchat .kn-acts{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 0 38px}#knchat .kn-act{display:inline-flex;align-items:center;gap:5px;min-height:34px;padding:0 12px;border-radius:999px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.08);color:#dff1ff;font:inherit;font-size:13px;font-weight:600;cursor:pointer;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}' +
      '#knchat .kn-act svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}#knchat .kn-act.on{background:rgba(159,216,255,.3)}#knchat .kn-act:disabled{opacity:.5}' +
      '#knchat .kn-vn{display:flex;align-items:center;gap:8px;margin:6px 0 0 38px;max-width:min(86%,460px)}#knchat .kn-vn audio{flex:1;min-width:0;height:40px}#knchat .kn-sys{align-self:center;max-width:92%;padding:4px 10px;color:rgba(255,255,255,.6);font-size:13.5px;text-align:center}' +
      '#knchat .ak-bar .ak-i.vm.on{background:rgba(159,216,255,.35);border-color:rgba(159,216,255,.6);color:#fff}#knchat .kn-vbox{display:flex;align-items:center;gap:8px;min-width:min(62vw,300px)}#knchat .kn-vbox audio{flex:1;min-width:0;height:40px}#knchat .kn-vt{margin-top:6px;font-size:12.5px;line-height:1.4;color:rgba(255,255,255,.62)}' +
      '#knchat .ak-bar .ak-i.m.on{background:#ff5a5f;border-color:#ff5a5f}#knchat .ak-bar .ak-i.ph{color:#9fffc9}#knchat .kn-recn{padding:0 16px 4px;font-size:12.5px;color:#ffb3b5;text-align:center}' +
      '#knchat .kn-call{position:absolute;inset:0;z-index:6;overflow:hidden;isolation:isolate;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:calc(env(safe-area-inset-top,0px) + 40px) 24px calc(env(safe-area-inset-bottom,0px) + 30px);background:#05070c}' +
      '#knchat .kn-call>*{position:relative;z-index:1}#knchat .kn-call>.kn-cbg{position:absolute;inset:-70px;z-index:0;background:radial-gradient(60% 40% at 50% 38%,rgba(70,120,220,.35),transparent 70%),radial-gradient(40% 30% at 20% 80%,rgba(60,200,170,.18),transparent 70%),#070a14 center/cover no-repeat;filter:blur(26px) saturate(1.5) brightness(1.15);transform:scale(1.08)}' +
      '#knchat .kn-call>.kn-cveil{position:absolute;inset:0;z-index:0;background:radial-gradient(70% 45% at 50% 32%,transparent,rgba(5,7,12,.35) 75%),linear-gradient(rgba(5,7,12,.08),rgba(5,7,12,.3) 55%,rgba(5,7,12,.75))}' +
      /* Misty in her bubble, like on Home: the same clear membrane (rim #3a9fe0 -> #9b87d2 -> #8fe7ff, float, swell, morph as world-home.css) */
      '#knchat .kn-cav{position:relative;width:min(64vw,270px);height:min(64vw,270px);margin:10px 0 0;border-radius:50%;border:1.5px solid rgba(225,248,255,.42);background:radial-gradient(circle at 30% 22%,rgba(255,255,255,.18),transparent 40%),radial-gradient(circle,transparent 56%,rgba(58,159,224,.14) 72%,rgba(155,135,210,.24) 87%,rgba(143,231,255,.36) 100%);box-shadow:inset 0 0 26px rgba(143,231,255,.22),0 0 34px rgba(58,159,224,.22);transition:transform .15s,box-shadow .4s;animation:knWhFloat 6s ease-in-out infinite,knMemSwell 3.9s ease-in-out infinite,knMemMorph 5.7s ease-in-out infinite}' +
      '#knchat .kn-mart{position:absolute;inset:11%;display:grid;place-items:center;transform-origin:50% 75%}#knchat .kn-mart svg{display:block;width:100%;height:100%;overflow:visible;filter:drop-shadow(0 0 7px color-mix(in srgb,var(--tmg-a,#8fe7ff) 34%,transparent))}#knchat .kn-mart .ak-orb{width:46%;height:46%}' +
      '#knchat .kn-call.speak .kn-cav{box-shadow:inset 0 0 34px rgba(143,231,255,.34),0 0 54px rgba(120,190,255,.42)}#knchat .kn-call.speak .kn-mart{animation:knTalk .55s cubic-bezier(.3,.7,.4,1) infinite}#knchat .kn-call.think .kn-mart{animation:knThink 2.4s ease-in-out infinite}' +
      '@keyframes knWhFloat{0%,100%{translate:0 0}50%{translate:0 -5px}}@keyframes knMemSwell{0%,100%{scale:1}50%{scale:1.025}}@keyframes knMemMorph{0%,100%{border-radius:50%}33%{border-radius:52% 48% 51% 49%/48% 52% 49% 51%}66%{border-radius:48% 52% 49% 51%/51% 49% 52% 48%}}' +
      '@keyframes knTalk{0%,100%{transform:translateY(0) scale(1,1)}30%{transform:translateY(-7px) scale(.97,1.04)}60%{transform:translateY(0) scale(1.04,.96)}}@keyframes knThink{0%,100%{transform:rotate(0)}25%{transform:rotate(-4deg)}75%{transform:rotate(4deg)}}' +
      '@media (prefers-reduced-motion:reduce){#knchat .kn-cav,#knchat .kn-call .kn-mart{animation:none!important}}' +
      '#knchat .kn-cname{margin-top:18px;font-size:22px;font-weight:700;text-align:center}#knchat .kn-cst{margin-top:6px;min-height:22px;color:#bfe6ff;font-size:15px;text-align:center}#knchat .kn-cq{margin-top:14px;max-width:420px;min-height:44px;color:rgba(255,255,255,.75);font-size:15px;text-align:center;overflow:hidden;display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical}' +
      '#knchat .kn-cbt{display:flex;gap:28px}#knchat .kn-cb{display:flex;flex-direction:column;align-items:center;gap:6px;border:0;background:none;color:#fff;font:inherit;font-size:13px;cursor:pointer}#knchat .kn-cb i{width:68px;height:68px;border-radius:50%;display:grid;place-items:center;background:rgba(255,255,255,.14)}#knchat .kn-cb.end i{background:#ff3b30}#knchat .kn-cb.on i{background:#fff;color:#05070c}#knchat .kn-cb svg{width:28px;height:28px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}' +
      '#knchat .kn-chint{margin-top:10px;font-size:12.5px;color:rgba(255,255,255,.5);text-align:center;max-width:340px}';
    D.head.appendChild(s);
  }
  function page() {
    var el = D.getElementById('knchat');
    if (!el) {
      css(); el = D.createElement('section'); el.id = 'knchat'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); D.body.appendChild(el);
      el.addEventListener('click', onChat);
      el.addEventListener('play', function (e) { if (e.target && e.target.tagName === 'AUDIO') { session('playback'); stopSpeak(); try { if (PLAYER && !PLAYER.paused) PLAYER.pause(); } catch (x) {} el.querySelectorAll('audio').forEach(function (a) { if (a !== e.target) try { a.pause(); } catch (x) {} }); } }, true);
      el.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && e.target.id === 'knq') { e.preventDefault(); ask(); } });
      el.addEventListener('input', function (e) { if (e.target.id === 'knq') { grow(e.target); el.classList.toggle('ak-has', !!e.target.value.trim()); } });
      if (W.visualViewport) { W.visualViewport.addEventListener('resize', fit); W.visualViewport.addEventListener('scroll', fit); }
    }
    return el;
  }
  function grow(q) { q.style.height = 'auto'; q.style.height = Math.min(168, q.scrollHeight) + 'px'; }
  function fit() {   /* the chat takes the visible part of the screen, so the box sits right on the keyboard */
    var el = D.getElementById('knchat'), vv = W.visualViewport; if (!el || !el.classList.contains('on') || !vv) return;
    var kb = W.innerHeight - vv.height > 120;
    el.classList.toggle('ak-kb', kb); el.style.height = kb ? vv.height + 'px' : ''; el.style.top = kb ? vv.offsetTop + 'px' : ''; el.style.bottom = kb ? 'auto' : '';
    var lg = el.querySelector('#knlog'); if (lg && kb) lg.scrollTop = lg.scrollHeight;
  }
  function linkify(s, cites) {   /* the answer as safe text: **bold**, bullets, and each [n] as a small number after the punctuation */
    var ok = {}; (cites || []).forEach(function (c) { ok[c.n] = 1; });
    var x = String(s || '').replace(/[ \t]*((?:\[\d{1,3}(?:\s*,\s*\d{1,3})*\][ \t]*)+)([.,!?;:)])/g, function (m, refs, p) { return p + refs.trim(); })
      .replace(/^[ \t]*[*\-][ \t]+/gm, '• ');
    return esc(x).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\[(\d{1,3}(?:\s*,\s*\d{1,3})*)\]/g, function (m, l) { return l.split(',').map(function (x) { x = x.trim(); return ok[x] ? '<sup class="kn-n">' + x + '</sup>' : ''; }).join(''); })
      .replace(/<\/sup>\s*<sup class="kn-n">/g, ',').replace(/\n/g, '<br>');
  }
  function speakable(s) { return String(s || '').replace(/\s*\[\d{1,3}(?:\s*,\s*\d{1,3})*\]/g, '').replace(/\*\*/g, '').replace(/^[ \t]*[*\-•][ \t]+/gm, '').replace(/\n{2,}/g, '\n').trim(); }
  function srcList(cites) {   /* one line per video or PDF, with all the numbers that point at it */
    var g = [], by = {};
    (cites || []).forEach(function (c) { var k = c.sid + '|' + (c.sub || ''); if (!by[k]) { by[k] = {ns: [], name: c.sub ? c.sub.replace(/ \(caption only\)$/, '') : c.title, from: c.sub ? c.title : '', url: c.url}; g.push(by[k]); } by[k].ns.push(c.n); });
    return g;
  }
  function avatar() { return '<i class="ak-orb" aria-hidden="true"></i>'; }
  function bubble(m, i, lastA) {
    if (m.role === 'me') return '<div class="ak-m u">' + esc(m.text) + '</div>';
    if (m.role === 'sys') return '<div class="kn-sys">' + esc(m.text) + '</div>';
    if (m.role === 'hello') return '<div class="ak-row"><span class="ak-av">' + avatar() + '</span><div class="ak-m a">' + esc(m.text) + '</div></div>';
    var g = srcList(m.cites), one = CHAT && CHAT.only, n = NOTES[noteKey(m)], spk = SPK.i === i && SPK.on;
    var src = g.map(function (s) { var name = esc(s.name); return '<li><span class="kn-ns">' + s.ns.join(', ') + '</span><span class="kn-sn">' + (s.url ? '<a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + name + '</a>' : name) + (s.from && !one ? '<small>' + esc(s.from) + '</small>' : '') + '</span></li>'; }).join('');
    var body = linkify(m.text, m.cites);
    if (m.voice) body = '<div class="kn-vbox">' + (n && n.url ? '<audio controls preload="auto" playsinline src="' + n.url + '"></audio><button class="kn-act" data-kn="vsave" data-i="' + i + '">↓ ' + esc(v('save')) + '</button>' : '<span class="vw-spin"></span>' + esc(v('making'))) + '</div><div class="kn-vt">' + body + '</div>';
    return '<div class="ak-row"><span class="ak-av">' + (i === lastA ? avatar() : '') + '</span><div class="ak-m a">' + body +
      (src ? '<details class="kn-src"><summary>' + esc(t('srcN', g.length)) + '</summary><ul>' + src + '</ul></details>' : '<p class="kn-nc">' + esc(t('noCite')) + '</p>') + '</div></div>' +
      '<div class="kn-acts"><button class="kn-act' + (spk ? ' on' : '') + '" data-kn="spk" data-i="' + i + '">' + (spk ? IC.stop + esc(v('stopS')) : IC.spk + esc(v('speak'))) + '</button>' +
      '<button class="kn-act" data-kn="cp" data-i="' + i + '">' + esc(t('copy')) + '</button></div>';
  }
  function hello() { return {role: 'hello', text: !CHAT.n ? t('empty') : CHAT.only ? t('helloOne', 0, CHAT.onlyTitle) : v('hi')}; }
  function chatList() {   /* "Your chats": the whole Knowledge, then each source (each keeps its own saved chat) */
    var srcs = ST.tx.filter(function (s) { return !s.hidden; }).concat(ST.pdf.filter(function (s) { return s.status === 'ready'; }));
    return '<div class="ak-r"><button class="ak-ro" data-kn="pick" data-id=""><b>' + esc(v('all')) + '</b><small>' + esc(t('srcN', srcs.length)) + '</small></button></div>' +
      srcs.map(function (s) { return '<div class="ak-r"><button class="ak-ro" data-kn="pick" data-id="' + esc(s.id) + '"><b>' + esc(s.title || '') + '</b><small>' + esc(s.kind === 'pdf' ? 'PDF' : t('videos', s.count)) + '</small></button></div>'; }).join('');
  }
  function paintChat(keepInput) {
    if (!CHAT) return; var el = page(), q = el.querySelector('#knq'), val = keepInput && q ? q.value : '';
    var msgs = [hello()].concat(CHAT.msgs), lastA = -1; msgs.forEach(function (m, i) { if (m.role === 'misty') lastA = i - 1; });
    var empty = !CHAT.msgs.length, busy = CHAT.busy || REC.on;
    el.classList.toggle('ak-list', VIEW === 'list'); el.classList.toggle('ak-empty', empty);
    el.innerHTML = '<div class="ak-h"><button type="button" class="ak-b" data-kn="close" aria-label="' + esc(t('back')) + '">' + IC.back + '<span></span></button>' +
      '<b class="ak-t"><span class="ak-hav">' + avatar() + '</span><em>Misty</em><small>' + esc(CHAT.only ? CHAT.onlyTitle : v('sub')) + '</small></b>' +
      '<div class="ak-ic"><button type="button" class="ak-new" data-kn="share" aria-label="' + esc(v('share')) + '"' + (empty ? ' disabled' : '') + '>' + IC.share + '</button>' +
      '<button type="button" class="ak-new' + (VIEW === 'list' ? ' on' : '') + '" data-kn="chats" aria-label="' + esc(v('chats')) + '">' + IC.chats + '</button>' +
      '<button type="button" class="ak-new" data-kn="new" aria-label="' + esc(t('newChat')) + '"' + (CHAT.busy || empty ? ' disabled' : '') + '>' + IC.neu + '</button></div></div>' +
      '<div class="ak-l" id="knlog" aria-live="polite">' + (VIEW === 'list' ? chatList() : msgs.map(function (m, i) { return bubble(m, i - 1, lastA); }).join('') +
        (!CHAT.loaded ? '<div class="kn-sys"><span class="vw-spin"></span>' + esc(t('loading')) + '</div>' : '') +
        (CHAT.busy ? '<div class="ak-row ak-think"><span class="ak-av">' + avatar() + '</span><div class="ak-m a"><span class="ak-dots" aria-label="' + esc(t('think')) + '"><i></i><i></i><i></i></span></div></div>' : '')) + '</div>' +
      '<div class="ak-c">' + ['1', '2', '3', '4'].map(function (n) { return '<button type="button" data-kn="chip" data-c="' + n + '">' + esc(v('c' + n)) + '</button>'; }).join('') + '</div>' +
      (REC.on && !CALL ? '<p class="kn-recn">' + esc(REC.busy ? v('writing') : v('rec')) + '</p>' : '') +
      '<div class="ak-f"><div class="ak-box"><textarea id="knq" rows="1" maxlength="1500" enterkeyhint="send" placeholder="' + esc(v('ph')) + '"' + (busy ? ' disabled' : '') + '></textarea>' +
      '<div class="ak-bar"><button type="button" class="ak-i ph" data-kn="call" aria-label="' + esc(v('call')) + '" title="' + esc(v('call')) + '"' + (CHAT.busy || !CHAT.n ? ' disabled' : '') + '>' + IC.phone + '</button><span class="ak-sp"></span>' +
      '<button type="button" class="ak-i vm' + (VMODE ? ' on' : '') + '" data-kn="vmode" aria-pressed="' + VMODE + '" aria-label="' + esc(v('vmode')) + '" title="' + esc(v('vmode')) + '">' + IC.wave + '</button>' +
      '<button type="button" class="ak-i m' + (REC.on && !CALL ? ' on' : '') + '" data-kn="mic" aria-label="' + esc(v('speak')) + '"' + (CHAT.busy || REC.busy ? ' disabled' : '') + '>' + IC.mic + '</button>' +
      '<button type="button" class="ak-i s" data-kn="send" aria-label="' + esc(t('send')) + '"' + (busy ? ' disabled' : '') + '>' + IC.send + '</button></div></div></div>' + (CALL ? callHtml() : '');
    el.classList.add('on'); D.body.style.overflow = 'hidden'; D.body.classList.add('kn-open');
    var nq = el.querySelector('#knq'); if (nq) { nq.value = val; grow(nq); el.classList.toggle('ak-has', !!val.trim()); if (!busy && !CALL && VIEW === 'chat' && keepInput !== 'nofocus') try { nq.focus({preventScroll: true}); } catch (e) {} }
    var lg = el.querySelector('#knlog'); if (lg && VIEW === 'chat') lg.scrollTop = lg.scrollHeight;
    fit();
  }
  function openChat(only) {
    if (!ST.level) return load().then(function () { if (ST.level) openChat(only); });
    if (!member()) return gate();
    var srcs = ST.tx.filter(function (s) { return !s.hidden; }).concat(ST.pdf.filter(function (s) { return s.status === 'ready'; })), one = only ? find(only) : null, key = only || 'all';
    CHAT = CHATS[key] || (CHATS[key] = {only: only || '', onlyTitle: one ? one.title : '', busy: false, loaded: false, msgs: []});
    CHAT.n = srcs.length; if (one) CHAT.onlyTitle = one.title; VIEW = 'chat';
    paintChat('nofocus');
    var c = CHAT; if (c.loaded) return;
    call({action: 'history', only: c.only}).then(function (j) { if (!c.busy) c.msgs = (j.msgs || []).filter(function (m) { return m && (m.role === 'me' || m.role === 'misty'); }).concat(c.msgs.filter(function (m) { return m.role === 'sys'; }).slice(-1)); },
      function (e) { if (e.status === 401 || e.status === 403) { closeChat(); gate(); } })
      .then(function () { c.loaded = true; if (CHAT === c && D.getElementById('knchat').classList.contains('on')) paintChat('nofocus'); });
  }
  function closeChat() {
    endCall(); stopSpeak(); recCancel();
    var el = D.getElementById('knchat'); if (el) { el.classList.remove('on', 'ak-kb'); el.style.height = el.style.top = el.style.bottom = ''; }
    D.body.style.overflow = ''; D.body.classList.remove('kn-open');
  }
  function newChat() {
    if (!CHAT || CHAT.busy || !CHAT.msgs.length || !W.confirm(t('newQ'))) return;
    stopSpeak(); var c = CHAT, keep = c.msgs; c.msgs = []; paintChat('nofocus');
    call({action: 'clear', only: c.only}).catch(function () { c.msgs = keep; S.toast(t('fail')); if (CHAT === c) paintChat('nofocus'); });
  }
  function waitWords(iso) {
    var ms = iso ? new Date(iso).getTime() - Date.now() : 60000; if (!(ms > 0)) ms = 60000;
    return ms < 3600000 ? t('inMin', Math.max(1, Math.ceil(ms / 60000))) : t('at', new Date(Date.now() + ms).toLocaleTimeString(['en-GB', 'de-DE', 'es-ES'][I], {hour: '2-digit', minute: '2-digit'}));
  }
  /* one question to Misty; resolves with her answer's text (or '' when there is none) so the call can speak it */
  function ask(given) {
    var el = page(), q = el.querySelector('#knq'), text = given != null ? String(given).trim() : q ? q.value.trim() : ''; if (!text || !CHAT || CHAT.busy) return Promise.resolve('');
    var history = CHAT.msgs.filter(function (m) { return m.role === 'me' || m.role === 'misty'; }).slice(-6).map(function (m) { return {role: m.role, text: m.text}; });
    CHAT.msgs = CHAT.msgs.filter(function (m) { return m.role !== 'sys'; });   /* an old error line goes away with the next question */
    var voice = !CALL && (VMODE || VOICE_ASK.test(text)); if (voice) audioOn('playback');   /* inside the tap, so the note can play later */
    CHAT.msgs.push({role: 'me', text: text}); CHAT.busy = true; CHAT.loaded = true; VIEW = 'chat'; if (q && given == null) q.value = ''; paintChat(CALL ? 'nofocus' : '');
    var c = CHAT, said = '';
    return call({action: 'ask', q: text, history: history, only: c.only, lang: S.L}).then(function (j) {
      if (j.empty) { c.msgs.push({role: 'sys', text: t('empty')}); said = t('empty'); } else { c.msgs.push({role: 'misty', text: j.answer, cites: j.cites || [], voice: voice}); said = speakable(j.answer); if (voice) NOTES[noteKey(c.msgs[c.msgs.length - 1])] = {busy: true}; }
    }, function (e) {
      if (e.status === 401 || e.status === 403) { c.msgs.pop(); gate(); return; }
      said = e.message === 'daily' ? t('daily') : e.message === 'limit' ? t('limit').replace('{w}', waitWords(e.data && e.data.retry_at)) : t('aFail');
      c.msgs.push({role: 'sys', text: said});
    }).then(function () {
      c.busy = false; var last = c.msgs[c.msgs.length - 1];
      if (CHAT === c) paintChat(CALL ? 'nofocus' : last && last.voice ? 'nofocus' : '');
      if (last && last.voice) makeNote(c, last);
      return said;
    });
  }

  /* ---- sound on iPhone (5 Dec 2026, Emmanuel: the call and Speak made no sound): with the silent switch on, iOS mutes web sound unless
     the page's audio session is "playback". So every tap that will make sound calls audioOn(): it sets navigator.audioSession (Safari 17+),
     starts a silent looping <audio> (keeps the session in playback while the phone voice speaks) and wakes the one player that later
     plays voice notes, all inside the tap, because iOS only lets sound start from a tap. ---- */
  var KEEP = null, PLAYER = null, SILENT = '';
  function silentUrl() {
    if (SILENT) return SILENT; var n = 4000, b = new ArrayBuffer(44 + n * 2), d = new DataView(b), w = function (o, x) { for (var i = 0; i < x.length; i++) d.setUint8(o + i, x.charCodeAt(i)); };
    w(0, 'RIFF'); d.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, 8000, true); d.setUint32(28, 16000, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); w(36, 'data'); d.setUint32(40, n * 2, true);
    SILENT = URL.createObjectURL(new Blob([b], {type: 'audio/wav'})); return SILENT;
  }
  function session(type) { try { if (navigator.audioSession && navigator.audioSession.type !== type) navigator.audioSession.type = type; } catch (e) {} }
  function audioOn(type) {
    session(type || 'playback');
    try { if (!KEEP) { KEEP = new Audio(); KEEP.loop = true; KEEP.setAttribute('playsinline', ''); KEEP.src = silentUrl(); } var p = KEEP.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {}
    try { if (!PLAYER) { PLAYER = new Audio(); PLAYER.setAttribute('playsinline', ''); PLAYER.preload = 'auto'; } if (PLAYER.paused) { PLAYER.src = silentUrl(); var q = PLAYER.play(); if (q && q.catch) q.catch(function () {}); } } catch (e) {}
  }
  function keepOff() { try { if (KEEP) KEEP.pause(); } catch (e) {} }
  function playNote(url) {
    if (!PLAYER) { PLAYER = new Audio(); PLAYER.setAttribute('playsinline', ''); }
    session('playback'); pauseNotes(); try { PLAYER.src = url; var p = PLAYER.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {}
  }
  if (W.speechSynthesis) { try { speechSynthesis.getVoices(); speechSynthesis.addEventListener('voiceschanged', function () { speechSynthesis.getVoices(); }); } catch (e) {} }

  /* ---- Speak: the phone's own voice (speechSynthesis), free and on the phone only ---- */
  var SPK = {i: -1, on: false};
  function voiceFor(lang) {
    var vs = (W.speechSynthesis && speechSynthesis.getVoices()) || [], want = lang === 'de' ? 'de' : lang === 'es' ? 'es' : 'en';
    var mine = vs.filter(function (x) { return String(x.lang || '').toLowerCase().indexOf(want) === 0; });
    /* the phone's own default voice for the language: a listed premium or enhanced voice may not be downloaded on the iPhone, and then it says nothing */
    return mine.filter(function (x) { return x.default; })[0] || mine.filter(function (x) { return x.localService && !/premium|enhanced|siri|eloquence|novelty/i.test(x.name + ' ' + (x.voiceURI || '')); })[0] || null;
  }
  var SAYU = null;   /* the utterance being spoken is kept here: iOS can drop one that nothing holds, and then it never ends */
  function say(text, done) {   /* speaks text in short sentences (long single utterances stall on iOS); done(true) when finished */
    if (!W.speechSynthesis || !W.SpeechSynthesisUtterance) { S.toast(v('noVoice')); if (done) done(false); return; }
    if (!CALL) audioOn('playback');
    try { if (speechSynthesis.speaking || speechSynthesis.pending) speechSynthesis.cancel(); if (speechSynthesis.paused) speechSynthesis.resume(); } catch (e) {}
    var parts = String(text || '').replace(/\n+/g, '. ').match(/[^.!?…]+[.!?…]*\s*/g) || [], chunks = [], cur = '', token = {}; SAY = token;
    parts.forEach(function (p) { if ((cur + p).length > 220 && cur) { chunks.push(cur); cur = ''; } cur += p; }); if (cur.trim()) chunks.push(cur);
    var vo = voiceFor(S.L), k = 0;
    var finish = function (ok) { if (SAY !== token) return; SAY = null; SAYU = null; if (!CALL) keepOff(); if (done) done(ok); };
    var next = function () {
      if (SAY !== token) return; if (k >= chunks.length) return finish(true);
      var u = new SpeechSynthesisUtterance(chunks[k++].trim()), started = false; SAYU = u; if (vo) u.voice = vo; u.lang = vo ? vo.lang : ({de: 'de-DE', es: 'es-ES'}[S.L] || 'en-US'); u.rate = 1.02; u.volume = 1;
      u.onstart = function () { started = true; };
      u.onend = function () { if (SAYU === u) { SAYU = null; setTimeout(next, 60); } };   /* WebKit: a speak() straight inside onend never ends, so the next part waits a moment */ u.onerror = function (e) { if (SAYU === u && !(e && e.error === 'interrupted')) finish(false); };
      speechSynthesis.speak(u);
      setTimeout(function () { if (SAYU === u && !started && !speechSynthesis.speaking) finish(false); }, 4000);   /* never started: don't hang */
      /* the end event can go missing (seen in WebKit): once the voice has gone quiet, go on to the next part */
      var idle = 0, poll = setInterval(function () { if (SAYU !== u) return clearInterval(poll); if (started && !speechSynthesis.speaking && !speechSynthesis.pending) { if (++idle >= 2) { clearInterval(poll); SAYU = null; next(); } } else idle = 0; }, 700);
    };
    next();
  }
  var SAY = null;
  function stopSpeak() { SAY = null; SAYU = null; keepOff(); try { if (W.speechSynthesis && (speechSynthesis.speaking || speechSynthesis.pending)) speechSynthesis.cancel(); } catch (e) {} if (SPK.on) { SPK.on = false; SPK.i = -1; if (CHAT && !CALL) paintChat('nofocus'); } }
  function speakMsg(i) {
    var m = CHAT && CHAT.msgs[i]; if (!m) return;
    if (SPK.on && SPK.i === i) return stopSpeak();
    stopSpeak(); pauseNotes(); audioOn('playback'); SPK.i = i; SPK.on = true; paintChat('nofocus');
    say(speakable(m.text), function () { if (SPK.i === i) { SPK.on = false; SPK.i = -1; if (CHAT && !CALL) paintChat('nofocus'); } });
  }

  /* ---- Voice note: Google's natural voice (knowledge-voice), a WAV you can replay and save; kept while the app is open ---- */
  function noteKey(m) { return (m.text || '').length + ':' + (m.text || '').slice(0, 60); }
  function voiceCall(body) {
    return S.tok().then(function (tk) { return fetch(S.SBURL + '/functions/v1/knowledge-voice', {method: 'POST', headers: {apikey: S.PUBKEY, Authorization: 'Bearer ' + tk, 'Content-Type': 'application/json'}, body: JSON.stringify(body)}); })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || !j.ok) { var e = new Error(j && j.error || 'failed'); e.data = j; e.status = r.status; throw e; } return j; }); });
  }
  function b64blob(b64, type) { var bin = atob(b64), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new Blob([u], {type: type}); }
  function pauseNotes() { var el = D.getElementById('knchat'); if (el) el.querySelectorAll('audio').forEach(function (a) { try { a.pause(); } catch (e) {} }); try { if (PLAYER && PLAYER.src !== SILENT) PLAYER.pause(); } catch (e) {} }
  function makeNote(c, m) {   /* the answer m as a voice note (Google's voice); plays at once through the player woken in the tap */
    var key = noteKey(m); if (NOTES[key] && NOTES[key].url) return; NOTES[key] = {busy: true};
    voiceCall({action: 'note', text: m.text, lang: S.L}).then(function (j) {
      var blob = b64blob(j.audio, j.mime || 'audio/wav'); NOTES[key] = {url: URL.createObjectURL(blob), blob: blob};
      if (CHAT === c && !CALL) paintChat('nofocus');
      var open = D.getElementById('knchat'); if (CHAT === c && !CALL && open && open.classList.contains('on')) { stopSpeak(); playNote(NOTES[key].url); }
    }, function (e) {
      delete NOTES[key]; m.voice = false;
      if (e.status === 401 || e.status === 403) return gate();
      S.toast(e.message === 'daily' ? v('noteDay') : e.message === 'limit' ? t('limit').replace('{w}', waitWords(e.data && e.data.retry_at)) : v('noteFail'));
      if (CHAT === c && !CALL) paintChat('nofocus');
    });
  }
  function saveNote(i) {
    var m = CHAT && CHAT.msgs[i], n = m && NOTES[noteKey(m)]; if (!n || !n.blob) return;
    var name = 'Misty-' + new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-') + '.wav';
    try { var f = new File([n.blob], name, {type: 'audio/wav'}); if (navigator.canShare && navigator.canShare({files: [f]})) return navigator.share({files: [f]}).catch(function () {}); } catch (e) {}
    var a = D.createElement('a'); a.href = n.url; a.download = name; D.body.appendChild(a); a.click(); a.remove();
  }

  /* ---- recording: the mic button (words into the box) and the call share it; Gemini writes the clip down ---- */
  var REC = {on: false, busy: false}, MIC = null;
  function micStream() {
    if (MIC && MIC.stream && MIC.stream.getAudioTracks().some(function (t) { return t.readyState === 'live'; })) return Promise.resolve(MIC);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !W.MediaRecorder) return Promise.reject(new Error('no_mic'));
    session('play-and-record');   /* iOS: without it the mic can record silence while the page is in playback */
    var keepCtx = MIC && MIC.ctx && MIC.ctx.state !== 'closed' ? MIC.ctx : CTX && CTX.state !== 'closed' ? CTX : null;
    return navigator.mediaDevices.getUserMedia({audio: {echoCancellation: true, noiseSuppression: true, autoGainControl: true}}).then(function (stream) {
      var AC = W.AudioContext || W.webkitAudioContext, ctx = keepCtx || (AC ? new AC() : null), an = null;
      if (ctx) { an = ctx.createAnalyser(); an.fftSize = 1024; ctx.createMediaStreamSource(stream).connect(an); }
      MIC = {stream: stream, ctx: ctx, an: an}; return MIC;
    });
  }
  /* the call pauses the mic while Misty talks: with the mic open, iOS sends web sound to the quiet earpiece or mutes it. The audio
     context woken in the call's tap is kept, so listening works again without a tap. */
  function micPause() { if (!MIC || !MIC.stream) return; try { MIC.stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {} MIC.stream = null; session('playback'); }
  function micOff() { if (!MIC) return; try { MIC.stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {} try { if (MIC.ctx) MIC.ctx.close(); } catch (e) {} if (CTX === MIC.ctx) CTX = null; MIC = null; session('auto'); }
  /* the level meter's audio context: iOS starts one made outside a tap suspended, and then the call hears only silence and never sends */
  var CTX = null;
  function wakeCtx() {
    try { var AC = W.AudioContext || W.webkitAudioContext; if (!AC) return; if (!CTX || CTX.state === 'closed') CTX = (MIC && MIC.ctx && MIC.ctx.state !== 'closed') ? MIC.ctx : new AC(); if (CTX.state !== 'running') { var p = CTX.resume(); if (p && p.catch) p.catch(function () {}); } } catch (e) {}
  }
  function level() { if (!MIC || !MIC.an) return 0; var a = new Uint8Array(MIC.an.fftSize); MIC.an.getByteTimeDomainData(a); var s = 0; for (var i = 0; i < a.length; i++) { var x = (a[i] - 128) / 128; s += x * x; } return Math.sqrt(s / a.length); }
  function mimeOk() { var c = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg']; for (var i = 0; i < c.length; i++) if (W.MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(c[i])) return c[i]; return ''; }
  /* records one clip; opts.auto: stops by itself after a pause in speech (the call); resolves with the text */
  function recordClip(opts) {
    return micStream().then(function (mic) {
      if (mic.ctx && mic.ctx.state === 'suspended') try { mic.ctx.resume(); } catch (e) {}
      return new Promise(function (ok, no) {
        var type = mimeOk(), rec, parts = [], started = Date.now(), spoke = 0, quietSince = 0, timer = 0, base = 0.012, samples = 0, peak = 0;
        try { rec = type ? new MediaRecorder(mic.stream, {mimeType: type}) : new MediaRecorder(mic.stream); } catch (e) { return no(e); }
        REC.stop = function (cancel) { clearInterval(timer); REC.cancelled = !!cancel; try { if (rec.state !== 'inactive') rec.stop(); } catch (e) {} };
        rec.ondataavailable = function (e) { if (e.data && e.data.size) parts.push(e.data); };
        rec.onstop = function () {
          clearInterval(timer); REC.stop = null; var cancelled = REC.cancelled; REC.cancelled = false;
          if (cancelled || (opts.auto && !spoke)) return ok('');
          var blob = new Blob(parts, {type: rec.mimeType || type || 'audio/mp4'}); if (blob.size < 1500) return ok('');
          if (opts.onSent) opts.onSent();
          var fr = new FileReader(); fr.onload = function () { var b64 = String(fr.result).split(',')[1] || '';
            voiceCall({action: 'hear', audio: b64, mime: (blob.type || 'audio/mp4').split(';')[0], lang: S.L}).then(function (j) { ok(j.text || ''); }, no); };
          fr.onerror = no; fr.readAsDataURL(blob);
        };
        rec.start(250);
        timer = setInterval(function () {
          var lv = level(), now = Date.now(); peak = Math.max(peak, lv);
          /* meter gives nothing at all (its audio context is not running): don't wait for a pause that can't be seen, send what was said */
          if (opts.auto && !peak && now - started > 7000 && !(mic.ctx && mic.ctx.state === 'running')) { spoke = spoke || started; REC.stop(); return; }
          if (now - started < 600) { base = Math.max(base, lv * 1.6); samples++; return; }   /* the room's noise in the first moment sets the bar */
          var loud = lv > Math.max(0.02, base * 1.8);
          if (opts.onLevel) opts.onLevel(lv);
          if (loud) { spoke = spoke || now; quietSince = 0; } else if (spoke && !quietSince) quietSince = now;
          if (opts.auto && spoke && quietSince && now - quietSince > 1300) REC.stop();
          if (opts.auto && !spoke && now - started > 15000) REC.stop();           /* nobody spoke: listen again */
          if (now - started > (opts.auto ? 30000 : 120000)) REC.stop();
          if (opts.muted && opts.muted()) REC.stop(true);
        }, 100);
      });
    });
  }
  function recCancel() { if (REC.stop) REC.stop(true); REC.on = false; REC.busy = false; if (!CALL) micOff(); }
  function micErr(e) { var m = String(e && e.message || ''); if (e && (e.status === 401 || e.status === 403)) return gate(); S.toast(/NotAllowed|Permission|denied|no_mic/i.test(m + ' ' + (e && e.name)) ? v('noMic') : m === 'daily' ? t('daily') : m === 'limit' ? t('limit').replace('{w}', waitWords(e.data && e.data.retry_at)) : v('heardNone')); }
  function micTap() {
    if (REC.on) { if (REC.stop) REC.stop(); return; }
    stopSpeak(); pauseNotes(); wakeCtx(); REC.on = true; REC.busy = false; paintChat('nofocus');
    recordClip({auto: false, onSent: function () { REC.busy = true; paintChat('nofocus'); }}).then(function (text) {
      REC.on = false; REC.busy = false; micOff(); var q = D.getElementById('knq'); var cur = q ? q.value : '';
      paintChat('nofocus'); q = D.getElementById('knq');
      if (!text) return S.toast(v('heardNone'));
      if (q) { q.value = (cur ? cur.replace(/\s*$/, ' ') : '') + text; grow(q); page().classList.add('ak-has'); try { q.focus({preventScroll: true}); } catch (e) {} }
    }, function (e) { REC.on = false; REC.busy = false; micOff(); paintChat('nofocus'); micErr(e); });
  }

  /* ---- the call: listen, write down, ask, speak, listen again ---- */
  var CALL = null;
  /* Misty as Home draws her (home-doors.js keeps her drawing and a small picture of the world, lowispike.mistysnap.v1) */
  function mistySnap() { try { var o = JSON.parse(localStorage.getItem('lowispike.mistysnap.v1') || 'null'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
  function callArt() {
    var o = mistySnap(), svg = typeof o.svg === 'string' && /^<svg[\s>]/.test(o.svg) && !/<script|\son\w+=/i.test(o.svg) ? o.svg : '';
    if (svg && o.kf) { var st = D.getElementById('knMistyKf'); if (!st) { st = D.createElement('style'); st.id = 'knMistyKf'; D.head.appendChild(st); } if (st.textContent !== o.kf) st.textContent = String(o.kf); }
    var bg = typeof o.bg === 'string' && /^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(o.bg) ? o.bg : '';
    return { bg: '<i class="kn-cbg" aria-hidden="true"' + (bg ? ' style="background-image:url(' + bg + ')"' : '') + '></i><i class="kn-cveil" aria-hidden="true"></i>', misty: '<div class="kn-mart">' + (svg || avatar()) + '</div>' };
  }
  function callHtml() {
    var c = CALL, st = c.muted ? v('cMuted') : c.state === 'speak' ? v('cSpeak') : c.state === 'think' ? v('cThink') : c.state === 'hear' ? v('cHear') : v('cListen');
    var art = callArt();
    return '<div class="kn-call ' + c.state + '" data-kn="cint">' + art.bg + '<div style="display:flex;flex-direction:column;align-items:center"><div class="kn-cav" id="kncav">' + art.misty + '</div><div class="kn-cname">Misty</div><div class="kn-cst" role="status">' + esc(st) + '</div>' +
      '<div class="kn-cq">' + esc(c.line || '') + '</div><p class="kn-chint">' + esc(v('cHint')) + '</p></div>' +
      '<div class="kn-cbt"><button class="kn-cb' + (c.muted ? ' on' : '') + '" data-kn="cmute"><i>' + IC.mic + '</i>' + esc(v('cMute')) + '</button><button class="kn-cb end" data-kn="cend"><i>' + IC.phone + '</i>' + esc(v('cEnd')) + '</button></div></div>';
  }
  function callPaint() { var el = D.getElementById('knchat'), box = el && el.querySelector('.kn-call'); if (!CALL || !box) return paintChat('nofocus'); var tmp = D.createElement('div'); tmp.innerHTML = callHtml(); var nb = tmp.firstChild;
    /* keep Misty and the background as they are, so her idle loops do not restart on every change of state */
    ['.kn-mart', '.kn-cbg'].forEach(function (q) { var a = box.querySelector(q), b = nb.querySelector(q); if (a && b) b.replaceWith(a); });
    var oc = box.querySelector('#kncav'), ncv = nb.querySelector('#kncav'); if (oc && ncv && oc.style.transform) ncv.style.transform = oc.style.transform;
    box.replaceWith(nb); }
  function startCall() {
    if (CALL || !CHAT || CHAT.busy) return; stopSpeak(); pauseNotes(); recCancel();
    /* iPhone: voice and sound may only start from a tap, so they are woken here, inside the tap */
    audioOn('play-and-record'); wakeCtx();
    try { if (W.speechSynthesis) { var u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } } catch (e) {}
    CALL = {state: 'listen', muted: false, line: '', id: Date.now()}; paintChat('nofocus');
    micStream().then(function (mic) { if (mic.ctx && mic.ctx.state === 'suspended') mic.ctx.resume(); listenTurn(CALL.id); }, function (e) { endCall(); micErr(e); });
  }
  function listenTurn(id) {
    if (!CALL || CALL.id !== id) return;
    if (CALL.muted) { CALL.state = 'listen'; callPaint(); return; }
    CALL.state = 'listen'; callPaint();
    var cav = function (lv) { var a = D.getElementById('kncav'); if (a) a.style.transform = 'scale(' + (1 + Math.min(0.25, lv * 3)).toFixed(3) + ')'; };
    recordClip({auto: true, onLevel: cav, muted: function () { return !CALL || CALL.id !== id || CALL.muted; }, onSent: function () { if (CALL && CALL.id === id) { CALL.state = 'hear'; callPaint(); } } }).then(function (text) {
      if (!CALL || CALL.id !== id) return; cav(0);
      if (!text) return listenTurn(id);
      CALL.state = 'think'; CALL.line = '“' + text + '”'; callPaint();
      return ask(text).then(function (said) {
        if (!CALL || CALL.id !== id) return;
        CALL.state = 'speak'; CALL.line = said.length > 220 ? said.slice(0, 220) + '…' : said; paintChat('nofocus');
        micPause(); try { if (KEEP) KEEP.play().catch(function () {}); } catch (x) {}
        say(said || v('heardNone'), function () { if (CALL && CALL.id === id) listenTurn(id); });
      });
    }, function (e) {
      if (!CALL || CALL.id !== id) return;
      var m = String(e && e.message || ''); if (e && (e.status === 401 || e.status === 403)) { endCall(); return gate(); }
      if (m === 'daily' || m === 'limit') { var msg = m === 'daily' ? t('daily') : t('limit').replace('{w}', waitWords(e.data && e.data.retry_at)); endCall(); return S.toast(msg); }
      CALL.state = 'speak'; CALL.line = v('heardNone'); callPaint(); micPause(); say(v('heardNone'), function () { listenTurn(id); });
    });
  }
  function endCall() { if (!CALL) return; CALL = null; SAY = null; SAYU = null; keepOff(); session('auto'); try { if (W.speechSynthesis) speechSynthesis.cancel(); } catch (e) {} if (REC.stop) REC.stop(true); micOff(); if (D.getElementById('knchat')) paintChat('nofocus'); }
  function shareChat() {
    if (!CHAT || !CHAT.msgs.length) return;
    var txt = 'Misty · ' + (CHAT.only ? CHAT.onlyTitle : v('sub')) + '\n\n' + CHAT.msgs.filter(function (m) { return m.role === 'me' || m.role === 'misty'; }).map(function (m) {
      return (m.role === 'me' ? '• ' : 'Misty: ') + speakable(m.text) + ((m.cites || []).length ? '\n' + m.cites.map(function (c) { return '  [' + c.n + '] ' + c.title + (c.sub ? ' – ' + c.sub : '') + (c.url ? ' ' + c.url : ''); }).join('\n') : '');
    }).join('\n\n');
    if (navigator.share) return navigator.share({title: 'Misty · ' + v('sub'), text: txt}).catch(function () {});
    try { navigator.clipboard.writeText(txt).then(function () { S.toast(v('shared')); }); } catch (x) {}
  }
  function onChat(e) {
    var b = e.target.closest('[data-kn]'); if (!b) return; var k = b.dataset.kn;
    if (k === 'cint') { if (CALL && CALL.state === 'speak' && !e.target.closest('.kn-cb')) { SAY = null; try { speechSynthesis.cancel(); } catch (x) {} listenTurn(CALL.id); } return; }
    if (k === 'cend') return endCall();
    if (k === 'cmute') { if (!CALL) return; CALL.muted = !CALL.muted; callPaint(); if (!CALL.muted && CALL.state === 'listen') listenTurn(CALL.id); return; }
    if (k === 'close') { if (VIEW === 'list') { VIEW = 'chat'; return paintChat('nofocus'); } return closeChat(); }
    if (k === 'send') return ask(); if (k === 'new') return newChat(); if (k === 'share') return shareChat();
    if (k === 'chats') { VIEW = VIEW === 'list' ? 'chat' : 'list'; return paintChat('nofocus'); }
    if (k === 'pick') { stopSpeak(); return openChat(b.dataset.id || ''); }
    if (k === 'chip') return ask(v('q' + b.dataset.c));
    if (k === 'vmode') { VMODE = !VMODE; try { localStorage.setItem('knVoiceMode', VMODE ? '1' : ''); } catch (x) {} if (VMODE) audioOn('playback'); S.toast(v(VMODE ? 'vmOn' : 'vmOff')); return paintChat('nofocus'); }
    if (k === 'mic') return micTap(); if (k === 'call') return startCall();
    if (k === 'spk') return speakMsg(+b.dataset.i); if (k === 'vsave') return saveNote(+b.dataset.i);
    if (k === 'cp') { var m = CHAT && CHAT.msgs[+b.dataset.i]; if (!m) return; var plain = m.text + ((m.cites || []).length ? '\n\n' + m.cites.map(function (c) { return '[' + c.n + '] ' + c.title + (c.sub ? ' – ' + c.sub : '') + (c.url ? ' ' + c.url : ''); }).join('\n') : '');
      try { navigator.clipboard.writeText(plain).then(function () { b.textContent = t('copied'); }); } catch (x) {} }
  }
  D.addEventListener('visibilitychange', function () { if (D.hidden) { endCall(); stopSpeak(); recCancel(); } });

  /* ---- the tab's buttons ---- */
  D.addEventListener('click', function (e) {
    if (!ROOT || !ROOT.contains(e.target)) return; var b = e.target.closest('[data-kn]'); if (!b) return; var k = b.dataset.kn, id = b.dataset.id;
    e.preventDefault(); e.stopPropagation();
    if (k === 'talk') return openChat('');
    if (k === 'one') return openChat(id);
    if (k === 'add') { var f = D.getElementById('knfile'); if (f) { f.value = ''; f.onchange = function () { addPdf(f.files && f.files[0]); }; f.click(); } return; }
    if (k === 'dl') return download(id);
    if (k === 'del' || k === 'hide') return ownerAct(k, id);
  }, true);
  W.StudioKnowledge = {render: render, label: function () { return t('talk'); }, open: openChat};
})(window, document);
