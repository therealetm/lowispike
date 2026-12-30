/* LOWiSPIKE Studio · save the video from a link (11 Dec 2026, Emmanuel: "In my creator studio I can download transcripts, right? I need
   there to be able to download YouTube videos and Instagram videos and TikTok videos, by simply sending in a link.").
   Sits under the link box of "Words from a video" (video-words.js puts StudioSave.html() there), so it is the owner's like the
   transcripts. Takes the first video link in the box, asks supabase/functions/dl what the site offers, fetches the file in 8 MB pieces
   through that function (three at a time, with a bar), joins YouTube's separate picture and sound on the phone (mp4-mux-core.js), then
   "Save" opens the iPhone share sheet (Save Video puts it in Photos) or downloads it where sharing files is not possible. */
(function (W, D) {
  'use strict';
  var S = W.STUDIO; if (!S || W.StudioSave) return;
  var I = {en: 0, de: 1, es: 2}[S.L] || 0;
  var T = {
    h: ['Save the video', 'Video speichern', 'Guardar el vídeo'],
    sub: ['YouTube, TikTok or Instagram: the first video link in the box. TikTok comes without the watermark.', 'YouTube, TikTok oder Instagram: der erste Videolink im Feld. TikTok kommt ohne Wasserzeichen.', 'YouTube, TikTok o Instagram: el primer enlace de vídeo del cuadro. TikTok sale sin marca de agua.'],
    q720: ['720p', '720p', '720p'], q1080: ['1080p', '1080p', '1080p'], qa: ['Sound only', 'Nur Ton', 'Solo audio'],
    go: ['Get the video', 'Video holen', 'Sacar el vídeo'], none: ['Paste a YouTube, TikTok or Instagram video link above first.', 'Füg oben zuerst einen YouTube-, TikTok- oder Instagram-Videolink ein.', 'Primero pega arriba un enlace de vídeo de YouTube, TikTok o Instagram.'],
    ask: ['Asking the site…', 'Frage die Seite…', 'Preguntando al sitio…'], dl: ['Downloading', 'Lade', 'Descargando'], join: ['Joining picture and sound…', 'Füge Bild und Ton zusammen…', 'Uniendo imagen y sonido…'],
    ready: ['Ready', 'Fertig', 'Listo'], save: ['Save', 'Speichern', 'Guardar'], hint: ['Then tap “Save Video” to put it in Photos.', 'Dann „Video sichern“ tippen, dann ist es in Fotos.', 'Luego toca «Guardar vídeo» para tenerlo en Fotos.'],
    again: ['Another link', 'Anderer Link', 'Otro enlace'], retry: ['Try again', 'Nochmal versuchen', 'Intentar otra vez'], stop: ['Stop', 'Stopp', 'Parar'],
    fail: ['That did not work. Try again in a moment.', 'Das hat nicht geklappt. Versuch es gleich nochmal.', 'No funcionó. Inténtalo de nuevo en un momento.'],
    owner: ['This is only open for the app owner.', 'Das ist nur für den App-Besitzer offen.', 'Solo está abierto para el dueño de la app.'],
    big: ['This video is very long (%s MB). It may be too big for the phone’s memory; Sound only or 720p is safer.', 'Dieses Video ist sehr lang (%s MB). Es kann zu groß für den Speicher des Handys sein; Nur Ton oder 720p ist sicherer.', 'Este vídeo es muy largo (%s MB). Puede ser demasiado para la memoria del móvil; Solo audio o 720p es más seguro.']
  };
  var t = function (k) { return T[k][I]; }, esc = S.esc;
  var Q = '720', ST = null;   /* ST: {link, info, got, total, done, file, err, stop} */
  var RX = /https?:\/\/[^\s<>"']*(?:youtube\.com\/(?:watch|shorts\/|live\/)|youtu\.be\/|tiktok\.com\/|instagram\.com\/(?:[\w.]+\/)?(?:reel|reels|p|tv)\/)[^\s<>"']*/i;
  function firstLink() { var el = D.getElementById('vwLink'), m = RX.exec(el ? el.value : ''); return m ? m[0] : ''; }
  function mb(n) { return (n / 1048576).toFixed(n < 10485760 ? 1 : 0); }
  function body() {
    if (ST && ST.err) return W.LowiNotice.box({text: ST.err, button: t(firstLink() ? 'retry' : 'again'), attr: 'data-vs="' + (firstLink() ? 'go' : 'reset') + '"'}) + (firstLink() ? '<div class="btns"><button type="button" class="btn" data-vs="reset">' + esc(t('again')) + '</button></div>' : '');   /* 30 Dec 2026: the red box and its red button (../notice.js) */
    if (ST && ST.file) return '<p class="vs-st" role="status"><b>' + esc(t('ready')) + '</b> · ' + esc(ST.file.name) + ' · ' + mb(ST.file.size) + ' MB</p><p class="note">' + esc(t('hint')) + '</p>' +
      '<div class="btns"><button type="button" class="btn pri" data-vs="save">' + esc(t('save')) + '</button><button type="button" class="btn" data-vs="reset">' + esc(t('again')) + '</button></div>' + wordsBox();
    if (ST) { var pc = ST.total ? Math.min(100, Math.round(ST.done / ST.total * 100)) : 0;
      return '<p class="vs-st" role="status"><span class="vw-spin" aria-hidden="true"></span>' + esc(ST.phase === 'join' ? t('join') : ST.total ? t('dl') + ' ' + mb(ST.done) + ' / ' + mb(ST.total) + ' MB' : t('ask')) + '</p>' +
        (ST.info && ST.info.title ? '<p class="note vs-ti">' + esc(ST.info.title) + '</p>' : '') + (ST.warn ? '<p class="note vw-warn">' + esc(ST.warn) + '</p>' : '') +
        '<div class="vs-bar"><i style="width:' + pc + '%"></i></div><div class="btns"><button type="button" class="btn" data-vs="stop">' + esc(t('stop')) + '</button></div>'; }
    return '<div class="vw-chips">' + [['720', 'q720'], ['1080', 'q1080'], ['audio', 'qa']].map(function (x) { return '<button type="button" class="pill" data-vs="q" data-q="' + x[0] + '" aria-pressed="' + (Q === x[0]) + '">' + esc(t(x[1])) + '</button>'; }).join('') + '</div>' +
      '<div class="btns"><button type="button" class="btn pri" data-vs="go">⬇︎ ' + esc(t('go')) + '</button></div>';
  }
  /* 19 Dec 2026 (Emmanuel: "sometimes downloading transcript doesn't work, but downloading the video works. So ... after I've downloaded
     the video, I transcribe the video"): once the video is here, one more button. The owner's queue fetches the video itself and
     writes down what is said (studio/creators.js fromVideo, supabase/functions/tx FROMVIDEO); the text is filed under its creator. */
  function wordsBox() {
    var CR = W.StudioCreators; if (!CR || !CR.fromVideo) return '';
    return '<div class="vs-words"><div class="btns"><button type="button" class="btn" data-vs="words"' + (ST.words ? ' disabled' : '') + '>' + esc(CR.label('fromVid')) + '</button>' +
      (ST.words === 'on' ? '<button type="button" class="btn" data-vs="creators">' + esc(CR.label('place')) + '</button>' : '') + '</div>' +
      '<p class="note">' + esc(ST.words === 'on' ? CR.label('fromVidOn') : CR.label('fromVidS')) + '</p></div>';
  }
  function html() { return '<div class="vs-box" id="vsBox"><b>' + esc(t('h')) + '</b><p class="note">' + esc(t('sub')) + '</p><div id="vsBody">' + body() + '</div></div>'; }
  function paint() { var el = D.getElementById('vsBody'); if (el) el.innerHTML = body(); }
  function call(payload) {
    return S.tok().then(function (tk) { return fetch(S.SBURL + '/functions/v1/dl', {method: 'POST', headers: {'Content-Type': 'application/json', apikey: S.PUBKEY, Authorization: 'Bearer ' + tk}, body: JSON.stringify(payload), cache: 'no-store'}); });
  }
  function info(link) { return call({action: 'info', u: link, q: Q}).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) { var m = j && j.error; throw new Error(m === 'owner_only' ? t('owner') : m === 'bad_link' ? t('none') : m && m !== 'fail' ? m : t('fail')); } return j; }); }); }
  function piece(run, k, from, to, tries) {
    return call({action: 'get', u: run.link, q: run.q, k: k, from: from, to: to}).then(function (r) {
      if (!r.ok) throw new Error('piece ' + r.status); return r.arrayBuffer();
    }).then(function (b) { if (!b.byteLength || b.byteLength > to - from + 1) throw new Error('short'); return b; })
      .catch(function (e) { if (run.stop) throw e; if ((tries || 0) < 2) return new Promise(function (ok) { setTimeout(ok, 1500); }).then(function () { return piece(run, k, from, to, (tries || 0) + 1); }); throw e; });
  }
  var PIECE = 8 * 1048576;
  function part(run, p) {   /* all bytes of one part, three pieces at a time; a piece shorter than asked is followed by the rest */
    var bufs = [], at = 0, active = 0;
    return new Promise(function (ok, no) {
      var jobs = []; for (var f = 0; f < p.size; f += PIECE) jobs.push(f); var next = 0, failed = false;
      function more() {
        if (failed) return; if (run.stop) { failed = true; return no(new Error('stopped')); }
        if (next >= jobs.length && !active) return ok(bufs);
        while (active < 3 && next < jobs.length) (function (n) { var from = jobs[n], to = Math.min(p.size, from + PIECE) - 1; active++;
          fill(from, to).then(function (list) { bufs[n] = list; active--; more(); }, function (e) { failed = true; no(e); }); })(next++);
      }
      function fill(from, to) { var got = []; var step = function (f) { return piece(run, p.k, f, to).then(function (b) { got.push(b); run.st.done += b.byteLength; paint(); return f + b.byteLength <= to ? step(f + b.byteLength) : got; }); }; return step(from); }
      more();
    }).then(function (lists) { var flat = []; lists.forEach(function (l) { flat.push.apply(flat, l); }); return new Blob(flat); });
  }
  function loadMux() { return W.Mp4Mux ? Promise.resolve() : new Promise(function (ok, no) { var s = D.createElement('script'); s.src = 'mp4-mux-core.js?v=1'; s.onload = ok; s.onerror = no; D.head.appendChild(s); }); }
  function fname(i, ext) { var n = String(i.title || i.platform || 'video').replace(/[\\/:*?"<>|#\n\r]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60) || 'video'; return n + '.' + ext; }
  function go() {
    var link = firstLink(); if (!link) { S.toast(t('none')); return; }
    var run = {link: link, q: Q, stop: false, st: {link: link, total: 0, done: 0}}; ST = run.st; ST.run = run; paint();
    info(link).then(function (i) {
      if (run.stop) return; ST.info = i; ST.total = i.parts.reduce(function (a, p) { return a + p.size; }, 0); if (ST.total > 400 * 1048576) ST.warn = t('big').replace('%s', mb(ST.total)); paint();
      var vids = i.parts.filter(function (p) { return p.k === 'v'; }), auds = i.parts.filter(function (p) { return p.k === 'a'; });
      return Promise.all(i.parts.map(function (p) { return part(run, p); })).then(function (blobs) {
        if (run.stop) return;
        if (vids.length && auds.length) { ST.phase = 'join'; paint();
          return Promise.all([blobs[0].arrayBuffer(), blobs[1].arrayBuffer(), loadMux()]).then(function (ab) { return new File([W.Mp4Mux.mux(ab[0], ab[1])], fname(i, 'mp4'), {type: 'video/mp4'}); }); }
        if (auds.length && !vids.length) return Promise.all([blobs[0].arrayBuffer(), loadMux()]).then(function (ab) { return new File([W.Mp4Mux.mux(null, ab[0])], fname(i, 'm4a'), {type: 'audio/mp4'}); });
        return new File([blobs[0]], fname(i, 'mp4'), {type: 'video/mp4'});
      });
    }).then(function (file) { if (run.stop || !file) return; ST.file = file; ST.phase = ''; paint(); },
      function (e) { if (run.stop) return; ST.err = String(e && e.message || '') && !/^(piece|short|Failed|Load|NetworkError)/.test(e.message) ? e.message : t('fail'); paint(); });
  }
  function save() {   /* the share sheet needs this tap; where files cannot be shared, a normal download */
    var f = ST && ST.file; if (!f) return;
    if (navigator.canShare && navigator.share && navigator.canShare({files: [f]})) { navigator.share({files: [f]}).catch(function (e) { if (e && e.name !== 'AbortError') dl(f); }); return; }
    dl(f);
  }
  function dl(f) { var u = URL.createObjectURL(f), a = D.createElement('a'); a.href = u; a.download = f.name; D.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 60000); }
  D.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('[data-vs]'); if (!b) return; var k = b.getAttribute('data-vs');
    if (k === 'q') { Q = b.getAttribute('data-q'); paint(); }
    else if (k === 'go') go();
    else if (k === 'stop') { if (ST && ST.run) ST.run.stop = true; ST = null; paint(); }
    else if (k === 'save') save();
    else if (k === 'words') { var st0 = ST; if (!st0 || st0.words || !W.StudioCreators) return; st0.words = 'busy'; paint(); W.StudioCreators.fromVideo(st0.link, true).then(function (ok) { st0.words = ok ? 'on' : ''; if (ST === st0) paint(); }); }
    else if (k === 'creators') { if (W.StudioCreators) W.StudioCreators.open(); }
    else if (k === 'reset') { ST = null; paint(); }
  });
  if (!D.getElementById('vsCss')) { var c = D.createElement('style'); c.id = 'vsCss'; c.textContent = '.vs-box{margin:14px 0;padding:12px 14px;border-radius:16px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1)}.vs-box>b{display:block;margin-bottom:2px}.vs-box .btns{margin-top:10px}.vs-st{margin:8px 0 4px;display:flex;align-items:center;gap:8px;flex-wrap:wrap}.vs-ti{margin:2px 0 6px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.vs-bar{height:8px;border-radius:8px;background:rgba(255,255,255,.12);overflow:hidden}.vs-bar i{display:block;height:100%;background:linear-gradient(90deg,#f5c542,#ff8a3d);transition:width .3s}.vs-words{margin-top:12px;padding-top:12px;border-top:1px solid rgba(255,255,255,.1)}.vs-words .btns{margin-top:0}.vs-words .note{margin:8px 0 0}'; D.head.appendChild(c); }
  W.StudioSave = {html: html, repaint: paint};
})(window, document);
