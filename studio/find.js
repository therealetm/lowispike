/* studio/find.js (31 Dec 2026): "Missing texts": saved videos without a text, one errand to the person's assistant, the texts land with the videos.
   Emmanuel, 31 Dec 2026: "some of them don't even have the whole entire script ... it should give me something that I take to [the assistant]
   ... it will say it can't, but maybe it can guess ... But it has to say it ... hey, just go get [the] TikTok link and send it to me."
   Works like studio/pack.js: one tap copies the job and opens the assistant, the same job lies on the server (studio-ai "find"), the answer
   comes by itself, also after the app was closed; without the address the person copies the answer and taps Paste.
     found   kept with the video like any text the app read itself (pick-video.js keep)
     guess   kept apart on this phone and always called a guess; never used as somebody's real words (creator-style.js never sees it)
     link    the row has a field: the person pastes the right link, the app reads it at once
   Opened by a tap on data-fd="open" (pick-video.js, handoff.js, creator-style.js). Job: find-core.js. Style: connect.css (.pk-, .fd-). */
(function (W, D) {
  'use strict';
  var C = W.StudioFindCore, S = W.STUDIO, PV = W.StudioPickVideo; if (!C || !S || !PV || W.StudioFind) return;
  var RKEY = 'lowi.studio.find.v1', GKEY = 'lowi.studio.find.got.v1', PG = 'find', KEEP = 300;
  var T = {
    title: ['Missing texts', 'Fehlende Texte', 'Textos que faltan'],
    lead: ['{x} videos have no text yet. {n} looks for it.', '{x} Videos haben noch keinen Text. {n} sucht ihn.', '{x} vídeos aún no tienen texto. {n} lo busca.'], lead1: ['1 video has no text yet. {n} looks for it.', '1 Video hat noch keinen Text. {n} sucht ihn.', '1 vídeo aún no tiene texto. {n} lo busca.'],
    first: ['The {x} most watched come first.', 'Die {x} meistgesehenen kommen zuerst.', 'Primero van los {x} más vistos.'], honest: ['When {n} only guesses, it says so here.', 'Wenn {n} nur rät, steht das hier dabei.', 'Si {n} solo lo supone, lo verás aquí.'],
    none: ['Every video here has its text.', 'Hier hat jedes Video seinen Text.', 'Aquí todos los vídeos tienen su texto.'],
    go: ['Copy to {n}', 'Zu {n} kopieren', 'Copiar a {n}'], goS: ['Copies the job and opens {n}', 'Kopiert den Auftrag und öffnet {n}', 'Copia el encargo y abre {n}'],
    s1: ['Copied, {n} is open', 'Kopiert, {n} ist offen', 'Copiado, {n} está abierto'], s2: ['In {n}: paste it and send', 'In {n}: einfügen und senden', 'En {n}: pégalo y envíalo'], s3: ['The texts come here by themselves', 'Die Texte kommen von selbst hierher', 'Los textos llegan aquí solos'],
    away: ['You can close this page.', 'Du kannst die Seite schließen.', 'Puedes cerrar esta página.'], again: ['Copy again', 'Nochmal kopieren', 'Copiar otra vez'], stop: ['Stop', 'Stopp', 'Parar'],
    pasteT: ['{n} wrote it in the chat?', '{n} hat es in den Chat geschrieben?', '¿{n} lo escribió en el chat?'], pasteS: ['Copy its answer there, then tap here.', 'Kopier dort die Antwort, dann tipp hier.', 'Copia allí su respuesta y toca aquí.'], paste: ['Paste', 'Einfügen', 'Pegar'], box: ['Paste the answer here', 'Antwort hier einfügen', 'Pega aquí la respuesta'], take: ['Take it', 'Übernehmen', 'Usar'],
    empty: ['There were no texts in it. Copy the whole answer in {n}, then try again.', 'Da waren keine Texte drin. Kopier in {n} die ganze Antwort und versuch es nochmal.', 'No había textos. Copia toda la respuesta en {n} e inténtalo otra vez.'], same: ['That is still your job. Copy the answer of {n}.', 'Das ist noch dein Auftrag. Kopier die Antwort von {n}.', 'Eso es todavía tu encargo. Copia la respuesta de {n}.'],
    old: ['No answer came back. Tap the button to try again.', 'Es kam keine Antwort. Tipp auf den Knopf und versuch es nochmal.', 'No llegó respuesta. Toca el botón para intentarlo otra vez.'],
    got: ['{x} texts are here', '{x} Texte sind da', 'Han llegado {x} textos'], got1: ['1 text is here', '1 Text ist da', 'Ha llegado 1 texto'], got0: ['No text found this time', 'Diesmal kein Text gefunden', 'Esta vez no hay ningún texto'],
    found: ['Found', 'Gefunden', 'Encontrado'], guess: ['Only a guess', 'Nur geraten', 'Solo supuesto'], link: ['Needs the link', 'Braucht den Link', 'Falta el enlace'],
    linkP: ['Paste the link to the video', 'Link zum Video einfügen', 'Pega el enlace del vídeo'], readB: ['Read', 'Lesen', 'Leer'], reading: ['Reading the video…', 'Lese das Video…', 'Leyendo el vídeo…'], bad: ['That is not a link to a TikTok or Instagram video.', 'Das ist kein Link zu einem TikTok- oder Instagram-Video.', 'Eso no es un enlace a un vídeo de TikTok o Instagram.'], noRead: ['There were no words in this video.', 'In diesem Video waren keine Worte.', 'No había palabras en este vídeo.'],
    row: ['{x} videos without text', '{x} Videos ohne Text', '{x} vídeos sin texto'], row1: ['1 video without text', '1 Video ohne Text', '1 vídeo sin texto'], rowB: ['Let {n} look for it', '{n} suchen lassen', 'Que {n} lo busque'], runs: ['{n} has the job', '{n} hat den Auftrag', '{n} tiene el encargo'], look: ['Open', 'Öffnen', 'Abrir'],
    isGuess: ['This text is only a guess by {n}. Watch the video before you use it.', 'Dieser Text ist nur geraten von {n}. Schau das Video an, bevor du ihn nimmst.', 'Este texto es solo una suposición de {n}. Mira el vídeo antes de usarlo.']
  };
  var MSG = '', BOX = false, LINK = '', ASKED = false, AC = null, SEND = 0, LIST = [], NEW = null, BUSY = '';
  function H() { var K = W.StudioConnectCore; return K ? K.HELPER : {name: 'AI', open: ''}; }
  function L() { return ['en', 'de', 'es'].indexOf(S.L) >= 0 ? S.L : 'en'; }
  function t(k, o) { o = o || {}; o.n = H().name; return T[k][{de: 1, es: 2}[L()] || 0].replace(/\{(\w+)\}/g, function (m, x) { return o[x] == null ? '' : String(o[x]); }); }
  function tn(k, x) { return t(x === 1 ? k + '1' : k, {x: x}); }
  function s(v) { return String(v == null ? '' : v); }
  function esc(x) { return s(x).replace(/[&<>"']/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]; }); }
  function get(k) { var o = null; try { o = JSON.parse(W.localStorage.getItem(k) || 'null'); } catch (e) { } return o && typeof o === 'object' && !Array.isArray(o) ? o : null; }
  function put(k, v) { try { if (v == null) W.localStorage.removeItem(k); else W.localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  function run() { var r = get(RKEY); return r && r.body && Array.isArray(r.ids) && Date.now() - r.at < 36 * 3600e3 ? r : null; }

  /* ---------- what is known about a video without words ---------- */
  function got(id) { return (get(GKEY) || {})[id] || null; }
  function guess(id) { var g = got(id); return g && g.s === 'guess' ? s(g.t) : ''; }
  function gotPut(id, e) { var o = get(GKEY) || {}, k; if (e) { e.at = Date.now(); o[id] = e; } else delete o[id]; k = Object.keys(o); if (k.length > KEEP) k.sort(function (a, b) { return o[a].at - o[b].at; }).slice(0, k.length - KEEP).forEach(function (x) { delete o[x]; }); put(GKEY, o); }
  /* without any text, not even a guess, and something to look for */
  function bare(x) { if (PV.textOf(x)) return false; var c = PV.srcOf(x); return !!(c.link || c.handle || c.creator); }
  function missing(cards) { return cards.filter(function (x) { return bare(x) && !got(x.id); }); }

  /* ---------- the errand (as in studio/pack.js) ---------- */
  function make(cards) {
    var l = cards.slice(0, C.MAX), v = l.map(function (x) { var c = PV.srcOf(x); return {who: c.handle || c.creator, hook: c.hook, link: c.link}; });
    return {at: Date.now(), ids: l.map(function (x) { return s(x.id); }), body: {action: 'find', n: l.length, job: C.job(v, L()), lang: L()}};
  }
  function send() {
    var r = run(); if (!r || AC) return; var my = ++SEND, ac = AC = W.AbortController ? new AbortController() : {signal: undefined, abort: function () { }};
    S.pack(r.body, ac.signal).then(function (j) { if (my !== SEND) return; AC = null; land(C.clean(j && j.videos, r.ids.length), r); }, function (e) {
      if (my !== SEND) return; AC = null; var m = s(e && e.message); if (e && e.name === 'AbortError') return;
      if (/^(helper_failed|stopped|ai_failed)$/.test(m)) { put(RKEY, null); MSG = m === 'stopped' ? '' : t('old'); } else if (/^(helper_full|helper_day)$/.test(m) && W.StudioHelper) MSG = W.StudioHelper.why(e);
      paint();
    });
  }
  function end() { SEND++; if (AC) { try { AC.abort(); } catch (e) { } AC = null; } put(RKEY, null); }
  function land(l, r) {
    if (!l.length) { put(RKEY, null); MSG = t('empty'); return paint(); }
    put(RKEY, null); BOX = false; MSG = ''; NEW = []; var found = [];
    l.forEach(function (a) {
      var id = r.ids[a.n - 1], x = PV.find(id); if (!x) return; NEW.push({id: id, s: a.state, t: a.text, note: a.note});
      if (a.state === 'found') { gotPut(id, null); found.push({x: x, t: a.text}); } else gotPut(id, {s: a.state, t: a.text, note: a.note});
    });
    var n = NEW.filter(function (a) { return a.s !== 'link'; }).length, done = function () { paint(); tell(); if (!el() && S.toast) S.toast(n ? tn('got', n) : t('got0')); };
    return PV.keep(found).then(done, done);
  }
  function took(raw) {
    var r = run(); if (!r) return; raw = s(raw); if (raw.indexOf(r.body.job.slice(0, 60)) >= 0) { MSG = t('same'); return paint(); }
    var l = C.read(raw, r.ids.length); if (!l.length) { MSG = t('empty'); BOX = true; return paint(); }
    end(); land(l, r);
  }
  function tell() { try { W.dispatchEvent(new CustomEvent('lowi:find')); } catch (e) { } }

  /* ---------- the page ---------- */
  function P() { return W.StudioPages; }
  function el() { return P() ? P().get(PG) || null : null; }
  function goBtn(label, cls) { return '<a class="ld-btn ld-btn--block ' + cls + '" data-fd="go" href="' + esc(H().open) + '" target="_blank" rel="noopener"><span>' + esc(label) + '</span></a>'; }
  function rowHTML(a) {
    var x = PV.find(a.id); if (!x) return ''; var c = PV.srcOf(x);
    return '<li class="pk-f-r"><div class="pk-f-h"><b>' + esc(c.handle || c.creator || c.hook) + '</b><i class="pk-f-s is-' + a.s + '">' + esc(t(a.s)) + '</i></div>' + (a.t ? '<p class="pk-f-t">' + esc(a.t) + '</p>' : '') + (a.note ? '<p class="pk-note">' + esc(a.note) + '</p>' : '') +
      (a.s === 'link' ? BUSY === a.id ? '<p class="pk-note" role="status">' + esc(t('reading')) + '</p>' : '<div class="pk-f-l"><input class="ld-field" data-fdl="' + esc(a.id) + '" type="url" inputmode="url" autocomplete="off" placeholder="' + esc(t('linkP')) + '" aria-label="' + esc(t('linkP')) + '"><button type="button" class="ld-btn ld-btn--glass" data-fd="read" data-v="' + esc(a.id) + '">' + esc(t('readB')) + '</button></div>' : '') + '</li>';
  }
  function html() {
    var r = run(), say = MSG ? '<p class="cx-msg pk-msg" role="status">' + esc(MSG) + '</p>' : '', m = missing(LIST), o = '', open = LIST.filter(function (x) { return !PV.textOf(x) && got(x.id) && got(x.id).s === 'link'; }).map(function (x) { var g = got(x.id); return {id: s(x.id), s: 'link', t: '', note: g.note}; });
    var rows = NEW || open, k = (NEW || []).filter(function (a) { return a.s !== 'link'; }).length;
    if (r) {
      o += '<section class="ho-al pk-run"><ol class="sh-st"><li class="is-ok"><i aria-hidden="true">✓</i><span>' + esc(t('s1')) + '</span></li><li><i aria-hidden="true">2</i><span>' + esc(t('s2')) + '</span></li><li><i aria-hidden="true">3</i><span>' + esc(t('s3')) + '</span></li></ol><p class="pk-note">' + esc(t('away')) + '</p><div class="pk-two">' + goBtn(t('again'), 'ld-btn--glass') + '<button type="button" class="ld-btn ld-btn--glass" data-fd="stop">' + esc(t('stop')) + '</button></div></section>' +
        '<section class="ho-al pk-paste"><b>' + esc(t('pasteT')) + '</b><p class="pk-note">' + esc(t('pasteS')) + '</p>' + say + (BOX ? '<textarea id="fdBox" class="ld-field st-area" rows="5" placeholder="' + esc(t('box')) + '" aria-label="' + esc(t('box')) + '"></textarea><button type="button" class="ld-btn ld-btn--primary ld-btn--block" data-fd="take">' + esc(t('take')) + '</button>' : '<button type="button" class="ld-btn ld-btn--glass ld-btn--block" data-fd="paste">' + esc(t('paste')) + '</button>') + '</section>';
    } else {
      if (NEW) o += '<section class="ho-al pk-got" role="status"><b>' + esc(k ? tn('got', k) : t('got0')) + '</b></section>';
      var list = rows.length ? '<ul class="pk-f-list">' + rows.map(rowHTML).join('') + '</ul>' : ''; if (NEW) o += list;   /* what just came stands first */
      if (m.length) o += '<section class="ho-al">' + say + '<p class="pk-lead">' + esc(tn('lead', m.length)) + '</p><p class="pk-note">' + esc((m.length > C.MAX ? t('first', {x: C.MAX}) + ' ' : '') + t('honest')) + '</p>' + goBtn(t('go'), 'ld-btn--primary') + '<p class="pk-note pk-c">' + esc(t('goS')) + '</p></section>'; else o += say || (rows.length ? '' : '<p class="pk-lead">' + esc(t('none')) + '</p>');
      if (!NEW) o += list;
    }
    return '<div class="cx ho pk fd">' + o + '</div>';
  }
  function paint() {
    var e = el(), b = e && e.querySelector('.fd'), v; if (!b) return; var was = {}; b.querySelectorAll('[data-fdl]').forEach(function (i) { was[i.getAttribute('data-fdl')] = i.value; }); v = D.getElementById('fdBox'); v = v ? v.value : '';
    b.outerHTML = html(); e.querySelectorAll('[data-fdl]').forEach(function (i) { i.value = was[i.getAttribute('data-fdl')] || ''; }); if (v && D.getElementById('fdBox')) D.getElementById('fdBox').value = v;
  }
  function link() { if (LINK || ASKED || !W.StudioHelper || !W.StudioHelper.pass) return; ASKED = true; W.StudioHelper.pass().then(function (u) { LINK = u || ''; ASKED = false; }, function () { ASKED = false; }); }
  function open(cards) {
    if (!P()) return; LIST = cards || []; if (!run()) NEW = null; MSG = ''; BOX = false; link(); send();
    P().push(PG, {title: t('title'), cls: 'pk-pg', html: html(), onClose: function () { NEW = null; MSG = ''; BOX = false; tell(); }, render: function (body) { if (!body.__fd) { body.__fd = 1; body.addEventListener('click', tap); } }});
  }
  function gate() { if (W.StudioMember && W.StudioMember.ok && W.StudioMember.ok() === false) { W.StudioMember.sheet('ai'); return true; } return false; }
  function readLink(id) {
    var i = D.querySelector('[data-fdl="' + String(id).replace(/["\\]/g, '\\$&') + '"]'), u = i ? i.value.trim() : '', x = PV.find(id); if (!x || BUSY) return; u = (/https:\/\/[^\s<>"']+/.exec(u) || [''])[0];
    if (!/^https:\/\/([a-z0-9-]+\.)*(tiktok|instagram)\.com\/./i.test(u)) { MSG = t('bad'); return paint(); }
    BUSY = id; MSG = ''; paint();
    PV.read(x, u).then(function (w) { BUSY = ''; if (w) { gotPut(id, null); NEW = (NEW || []).filter(function (a) { return a.id !== id; }); NEW.unshift({id: id, s: 'found', t: w, note: ''}); tell(); } else MSG = t('noRead'); paint(); },
      function (e) { BUSY = ''; MSG = W.StudioHelper && W.StudioHelper.why(e) || t('noRead'); paint(); });
  }
  function tap(e) {
    var b = e.target.closest ? e.target.closest('[data-fd]') : null; if (!b) return; var k = b.getAttribute('data-fd');
    if (k === 'go') {
      if (gate()) return e.preventDefault(); var r = run(); if (!r) { var m = missing(LIST); if (!m.length) { e.preventDefault(); return paint(); } r = make(m); put(RKEY, r); }
      if (S.copy) S.copy(C.order(L(), r.body.job, LINK)); MSG = ''; NEW = null; send(); if (W.StudioHandoff && W.StudioHandoff.app) W.StudioHandoff.app(e); setTimeout(paint, 60); return;
    }
    if (k === 'stop') { end(); MSG = ''; BOX = false; return paint(); }
    if (k === 'paste') { var c = W.navigator.clipboard, box = function () { BOX = true; paint(); var x = D.getElementById('fdBox'); if (x) try { x.focus(); } catch (z) { } }; if (!c || !c.readText) return box(); return c.readText().then(function (x) { if (s(x).trim()) took(x); else box(); }, box); }
    if (k === 'take') { var v = D.getElementById('fdBox'); return took(v ? v.value : ''); }
    if (k === 'read') return readLink(b.getAttribute('data-v'));
  }
  /* the line in front of a list of videos: how many have no text, and one button. one: only this video */
  function line(cards, pl, one) {
    var r = run(), m = missing(cards), k = cards.filter(function (x) { return bare(x) && !guess(x.id); }).length; if (!k) return '';
    return '<div class="pk-f-line"><span>' + esc(r ? t('runs') : tn('row', k)) + '</span><button type="button" class="ld-btn ld-btn--glass" data-fdopen="' + esc(pl || '') + '"' + (one ? ' data-one="' + esc(one) + '"' : '') + '>' + esc(t(r || !m.length ? 'look' : 'rowB')) + '</button></div>';
  }
  D.addEventListener('click', function (e) { var b = e.target.closest ? e.target.closest('[data-fdopen]') : null; if (!b) return; var one = b.getAttribute('data-one'), x = one && PV.find(one); e.preventDefault(); if (x) gotPut(x.id, null); open(x ? [x] : PV.cards(b.getAttribute('data-fdopen'))); });
  W.StudioFind = {open: open, line: line, guess: guess, guessSay: function () { return t('isGuess'); }, running: function () { return !!run(); }, _took: took};
  if (run()) setTimeout(send, 1100);
})(window, document);
