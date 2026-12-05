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
    hTx: ['From your videos', 'Aus deinen Videos', 'De tus vídeos'], hPdf: ['PDFs', 'PDFs', 'PDFs'],
    note: ['Misty answers from everything here. Channels and videos you turn into words in Profile › Words from a video show up here by themselves.', 'Misty antwortet aus allem hier. Kanäle und Videos, die du in Profil › Text aus Video umwandelst, erscheinen hier von selbst.', 'Misty responde con todo lo que hay aquí. Los canales y vídeos que pasas a texto en Perfil › Texto de un vídeo aparecen aquí solos.'],
    noTx: ['No transcripts yet.', 'Noch keine Transkripte.', 'Aún no hay transcripciones.'], noPdf: ['No PDFs yet.', 'Noch keine PDFs.', 'Aún no hay PDFs.'],
    loading: ['Loading…', 'Lädt…', 'Cargando…'], fail: ['Could not load. Try again.', 'Konnte nicht laden. Versuch es nochmal.', 'No se pudo cargar. Inténtalo de nuevo.'],
    videos: ['{n} videos', '{n} Videos', '{n} vídeos'], videos1: ['1 video', '1 Video', '1 vídeo'], pages: ['{n} pages', '{n} Seiten', '{n} páginas'], pages1: ['1 page', '1 Seite', '1 página'],
    running: ['still adding', 'wird noch ergänzt', 'aún añadiendo'], hidden: ['hidden from Misty', 'für Misty ausgeblendet', 'oculto para Misty'],
    noText: ['no readable text (a scan): Misty can’t read it', 'kein lesbarer Text (ein Scan): Misty kann ihn nicht lesen', 'sin texto legible (escaneado): Misty no puede leerlo'],
    pdf: ['PDF', 'PDF', 'PDF'], making: ['Making PDF…', 'PDF wird erstellt…', 'Creando PDF…'], ask1: ['Ask', 'Fragen', 'Preguntar'],
    del: ['Delete', 'Löschen', 'Eliminar'], hide: ['Hide', 'Ausblenden', 'Ocultar'], show: ['Show', 'Einblenden', 'Mostrar'],
    delQ: ['Delete this PDF from Knowledge?', 'Dieses PDF aus Wissen löschen?', '¿Eliminar este PDF de Conocimiento?'],
    big: ['That PDF is over 25 MB.', 'Das PDF ist größer als 25 MB.', 'Ese PDF supera los 25 MB.'], notPdf: ['That isn’t a PDF.', 'Das ist kein PDF.', 'Eso no es un PDF.'],
    added: ['Added. Misty can read it now.', 'Hinzugefügt. Misty kann es jetzt lesen.', 'Añadido. Misty ya puede leerlo.'],
    addedScan: ['Added, but it has no text Misty can read (it looks like a scan).', 'Hinzugefügt, aber ohne Text, den Misty lesen kann (sieht aus wie ein Scan).', 'Añadido, pero no tiene texto que Misty pueda leer (parece escaneado).'],
    chat: ['Misty · Content', 'Misty · Content', 'Misty · Contenido'], back: ['Back', 'Zurück', 'Atrás'],
    hello: ['Ask me anything about content. I answer only from your Knowledge, and the small numbers show where each point comes from.', 'Frag mich alles zu Content. Ich antworte nur aus deinem Wissen, und die kleinen Zahlen zeigen, woher jeder Punkt kommt.', 'Pregúntame lo que quieras sobre contenido. Respondo solo con tu Conocimiento, y los números pequeños muestran de dónde viene cada punto.'],
    helloOne: ['Ask me about “{t}”. I answer from this source only.', 'Frag mich zu „{t}“. Ich antworte nur aus dieser Quelle.', 'Pregúntame sobre «{t}». Respondo solo con esta fuente.'],
    empty: ['There’s nothing in Knowledge for me to read yet. Turn a channel into words in Profile › Words from a video, or add a PDF.', 'Im Wissen gibt es noch nichts zum Lesen. Wandle in Profil › Text aus Video einen Kanal in Text um oder füge ein PDF hinzu.', 'Aún no hay nada en Conocimiento que pueda leer. Pasa un canal a texto en Perfil › Texto de un vídeo o añade un PDF.'],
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
      (owner() ? (isPdf ? '<button class="pill" data-kn="del" data-id="' + esc(s.id) + '"' + (b ? ' disabled' : '') + '>' + esc(t('del')) + '</button>' : '<button class="pill" data-kn="hide" data-id="' + esc(s.id) + '"' + (b ? ' disabled' : '') + '>' + esc(s.hidden ? t('show') : t('hide')) + '</button>') : '') + '</div></div></div>';
  }
  function paint() {
    if (!ROOT || S.tab() !== 'knowledge') return;
    var first = !ST.level && !ST.err;
    ROOT.innerHTML = '<div class="btns lkbar kn-top"><button class="btn pri" data-kn="talk">💬 ' + esc(t('talk')) + '</button>' +
      (owner() ? '<button class="btn" data-kn="add"' + (ST.adding ? ' disabled' : '') + '>' + (ST.adding ? '<span class="vw-spin"></span>' + esc(ST.adding) : '＋ ' + esc(t('add'))) + '</button><input type="file" id="knfile" accept="application/pdf,.pdf" hidden>' : '') + '</div>' +
      '<p class="note kn-note">' + esc(t('note')) + '</p>' +
      (first ? '<div class="empty">' + esc(t('loading')) + '</div>' : ST.err ? '<div class="empty">' + esc(t('fail')) + '</div>' :
        '<h3 class="kn-h">' + esc(t('hTx')) + '</h3>' + (ST.tx.length ? ST.tx.map(row).join('') : '<p class="note">' + esc(t('noTx')) + '</p>') +
        '<h3 class="kn-h">' + esc(t('hPdf')) + '</h3>' + (ST.pdf.length ? ST.pdf.map(row).join('') : '<p class="note">' + esc(t('noPdf')) + '</p>'));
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
  var CHATS = {};
  function page() {
    var el = D.getElementById('knchat');
    if (!el) {
      el = D.createElement('section'); el.id = 'knchat'; el.className = 'view kn-chat'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); D.body.appendChild(el);
      el.addEventListener('click', onChat);
      el.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && e.target.id === 'knq') { e.preventDefault(); ask(); } });
      el.addEventListener('input', function (e) { if (e.target.id === 'knq') grow(e.target); });
      if (W.visualViewport) { W.visualViewport.addEventListener('resize', fit); W.visualViewport.addEventListener('scroll', fit); }
    }
    return el;
  }
  function grow(q) { q.style.height = 'auto'; q.style.height = Math.min(140, q.scrollHeight) + 'px'; }
  function fit() {   /* the chat takes the visible part of the screen, so the input bar sits right on the keyboard with no band under it */
    var el = D.getElementById('knchat'), vv = W.visualViewport; if (!el || !el.classList.contains('on') || !vv) return;
    var kb = W.innerHeight - vv.height > 120;
    el.classList.toggle('kb', kb); el.style.height = kb ? vv.height + 'px' : ''; el.style.top = kb ? vv.offsetTop + 'px' : ''; el.style.bottom = kb ? 'auto' : '';
    var lg = el.querySelector('#knlog'); if (lg && kb) lg.scrollTop = lg.scrollHeight;
  }
  function linkify(s, cites) {   /* the answer as safe text: **bold**, bullets, and each [n] as a small number after the punctuation */
    var ok = {}; (cites || []).forEach(function (c) { ok[c.n] = 1; });
    var x = String(s || '').replace(/[ \t]*((?:\[\d{1,3}(?:\s*,\s*\d{1,3})*\][ \t]*)+)([.,!?;:)])/g, function (m, refs, p) { return p + refs.trim(); })
      .replace(/^[ \t]*[*\-][ \t]+/gm, '• ');
    return esc(x).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\[(\d{1,3}(?:\s*,\s*\d{1,3})*)\]/g, function (m, l) { return l.split(',').map(function (x) { x = x.trim(); return ok[x] ? '<sup class="kn-n">' + x + '</sup>' : ''; }).join(''); })
      .replace(/<\/sup>\s*<sup class="kn-n">/g, ',').replace(/\n/g, '<br>');
  }
  function srcList(cites) {   /* one line per video or PDF, with all the numbers that point at it */
    var g = [], by = {};
    (cites || []).forEach(function (c) { var k = c.sid + '|' + (c.sub || ''); if (!by[k]) { by[k] = {ns: [], name: c.sub ? c.sub.replace(/ \(caption only\)$/, '') : c.title, from: c.sub ? c.title : '', url: c.url}; g.push(by[k]); } by[k].ns.push(c.n); });
    return g;
  }
  function bubble(m, i) {
    if (m.role === 'me') return '<div class="kn-b me">' + esc(m.text) + '</div>';
    if (m.role === 'sys') return '<div class="kn-b sys">' + esc(m.text) + '</div>';
    var g = srcList(m.cites), one = CHAT && CHAT.only;
    var src = g.map(function (s) { var name = esc(s.name); return '<li><span class="kn-ns">' + s.ns.join(', ') + '</span><span class="kn-sn">' + (s.url ? '<a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + name + '</a>' : name) + (s.from && !one ? '<small>' + esc(s.from) + '</small>' : '') + '</span></li>'; }).join('');
    return '<div class="kn-b misty"><div class="kn-a">' + linkify(m.text, m.cites) + '</div>' +
      (src ? '' : '<p class="kn-nc">' + esc(t('noCite')) + '</p>') +
      '<div class="kn-ft">' + (src ? '<details class="kn-src"><summary>' + esc(t('srcN', g.length)) + '</summary><ul>' + src + '</ul></details>' : '') +
      '<button class="kn-cp" data-kn="cp" data-i="' + i + '">' + esc(t('copy')) + '</button></div></div>';
  }
  function hello() { return {role: 'sys', text: !CHAT.n ? t('empty') : CHAT.only ? t('helloOne', 0, CHAT.onlyTitle) : t('hello', CHAT.n)}; }
  function paintChat(keepInput) {
    if (!CHAT) return; var el = page(), q = el.querySelector('#knq'), v = keepInput && q ? q.value : '';
    var sub = CHAT.only ? CHAT.onlyTitle : t('srcN', CHAT.n);
    el.innerHTML = '<header class="kn-hd"><button class="kn-ib" data-kn="close" aria-label="' + esc(t('back')) + '"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg></button>' +
      '<div class="kn-who"><span class="kn-av" aria-hidden="true">✦</span><span class="kn-wt"><b>' + esc(t('chat')) + '</b><small>' + esc(sub) + '</small></span></div>' +
      '<button class="kn-ib" data-kn="new" aria-label="' + esc(t('newChat')) + '" title="' + esc(t('newChat')) + '"' + (CHAT.busy || !CHAT.msgs.length ? ' disabled' : '') + '><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg></button></header>' +
      '<div class="vbody kn-log" id="knlog">' + [hello()].concat(CHAT.msgs).map(function (m, i) { return bubble(m, i - 1); }).join('') +
      (!CHAT.loaded ? '<div class="kn-b sys"><span class="vw-spin"></span>' + esc(t('loading')) + '</div>' : '') +
      (CHAT.busy ? '<div class="kn-b sys"><span class="vw-spin"></span>' + esc(t('think')) + '</div>' : '') + '</div>' +
      '<div class="kn-in"><div class="kn-box"><textarea id="knq" rows="1" maxlength="1500" placeholder="' + esc(t('ph')) + '"' + (CHAT.busy ? ' disabled' : '') + '></textarea>' +
      '<button class="kn-go" data-kn="send"' + (CHAT.busy ? ' disabled' : '') + ' aria-label="' + esc(t('send')) + '"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5"/><path d="M5 12l7-7 7 7"/></svg></button></div></div>';
    el.classList.add('on'); D.body.style.overflow = 'hidden'; D.body.classList.add('kn-open');
    var nq = el.querySelector('#knq'); if (nq) { nq.value = v; grow(nq); if (!CHAT.busy && keepInput !== 'nofocus') try { nq.focus({preventScroll: true}); } catch (e) {} }
    var lg = el.querySelector('#knlog'); if (lg) lg.scrollTop = lg.scrollHeight;
    fit();
  }
  function openChat(only) {
    if (!ST.level) return load().then(function () { if (ST.level) openChat(only); });
    if (!member()) return gate();
    var srcs = ST.tx.filter(function (s) { return !s.hidden; }).concat(ST.pdf.filter(function (s) { return s.status === 'ready'; })), one = only ? find(only) : null, key = only || 'all';
    CHAT = CHATS[key] || (CHATS[key] = {only: only || '', onlyTitle: one ? one.title : '', busy: false, loaded: false, msgs: []});
    CHAT.n = srcs.length; if (one) CHAT.onlyTitle = one.title;
    paintChat('nofocus');
    var c = CHAT;
    call({action: 'history', only: c.only}).then(function (j) { if (!c.busy) c.msgs = (j.msgs || []).filter(function (m) { return m && (m.role === 'me' || m.role === 'misty'); }).concat(c.msgs.filter(function (m) { return m.role === 'sys'; }).slice(-1)); },
      function (e) { if (e.status === 401 || e.status === 403) { closeChat(); gate(); } })
      .then(function () { c.loaded = true; if (CHAT === c && D.getElementById('knchat').classList.contains('on')) paintChat('nofocus'); });
  }
  function closeChat() {
    var el = D.getElementById('knchat'); if (el) { el.classList.remove('on', 'kb'); el.style.height = el.style.top = el.style.bottom = ''; }
    D.body.style.overflow = ''; D.body.classList.remove('kn-open');
  }
  function newChat() {
    if (!CHAT || CHAT.busy || !CHAT.msgs.length || !W.confirm(t('newQ'))) return;
    var c = CHAT, keep = c.msgs; c.msgs = []; paintChat('nofocus');
    call({action: 'clear', only: c.only}).catch(function () { c.msgs = keep; S.toast(t('fail')); if (CHAT === c) paintChat('nofocus'); });
  }
  function waitWords(iso) {
    var ms = iso ? new Date(iso).getTime() - Date.now() : 60000; if (!(ms > 0)) ms = 60000;
    return ms < 3600000 ? t('inMin', Math.max(1, Math.ceil(ms / 60000))) : t('at', new Date(Date.now() + ms).toLocaleTimeString(['en-GB', 'de-DE', 'es-ES'][I], {hour: '2-digit', minute: '2-digit'}));
  }
  function ask() {
    var el = page(), q = el.querySelector('#knq'), text = q ? q.value.trim() : ''; if (!text || !CHAT || CHAT.busy) return;
    var history = CHAT.msgs.filter(function (m) { return m.role === 'me' || m.role === 'misty'; }).slice(-6).map(function (m) { return {role: m.role, text: m.text}; });
    CHAT.msgs = CHAT.msgs.filter(function (m) { return m.role !== 'sys'; });   /* an old error line goes away with the next question */
    CHAT.msgs.push({role: 'me', text: text}); CHAT.busy = true; CHAT.loaded = true; q.value = ''; paintChat();
    var c = CHAT;
    call({action: 'ask', q: text, history: history, only: c.only, lang: S.L}).then(function (j) {
      c.msgs.push(j.empty ? {role: 'sys', text: t('empty')} : {role: 'misty', text: j.answer, cites: j.cites || []});
    }, function (e) {
      if (e.status === 401 || e.status === 403) { c.msgs.pop(); gate(); return; }
      c.msgs.push({role: 'sys', text: e.message === 'daily' ? t('daily') : e.message === 'limit' ? t('limit').replace('{w}', waitWords(e.data && e.data.retry_at)) : t('aFail')});
    }).then(function () { c.busy = false; if (CHAT === c) paintChat(); });
  }
  function onChat(e) {
    var b = e.target.closest('[data-kn]'); if (!b) return; var k = b.dataset.kn;
    if (k === 'close') return closeChat(); if (k === 'send') return ask(); if (k === 'new') return newChat();
    if (k === 'cp') { var m = CHAT && CHAT.msgs[+b.dataset.i]; if (!m) return; var plain = m.text + ((m.cites || []).length ? '\n\n' + m.cites.map(function (c) { return '[' + c.n + '] ' + c.title + (c.sub ? ' – ' + c.sub : '') + (c.url ? ' ' + c.url : ''); }).join('\n') : '');
      try { navigator.clipboard.writeText(plain).then(function () { b.textContent = t('copied'); }); } catch (x) {} }
  }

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
