/* LOWiSPIKE Studio · the owner's lists of links, one tap each (23 Dec 2026).
   Emmanuel: "I want you to put all the videos into my app ... and create a button that I press, and it turns everything into a PDF so
   I can send it. I want this simple way." / "the knowledge of the links lives in my app ... you can tap the person's profile name and
   all their videos are there ... and then one simple tap to export the whole knowledge." / "Mach es so effizient wie möglich."
   studio/inbox.json holds the lists an assistant prepared for him: [{id, title:{en,de,es}, how, links:[...]}]. Each list is one card
   at the top of the Download tab (owner only, studio/home.js gives the slot):
   - Start: the links go to his queue (supabase/functions/tx "start", how:"full": caption, what is said, text on screen and what is
     shown). The server works through them while the app is closed, and the creators (studio/creators.js) file every video under the
     person who made it, as with a YouTube channel.
   - while it works: "37 of 91 done", Google's wait when the free limit says so;
   - finished: "PDF of everything" and "Copy text" for exactly this list (tx "text", built by studio/video-words.js), "Try the failed
     again" when some could not be read, and Delete (30 Dec 2026, before: "Hide this card").
   - 23 Dec 2026, evening ("Let me be able to click in and see which video it's been stuck at. So maybe I can cancel so it just
     continues the other rest. Or I can retry."): a tap on the card's head opens the list's own page: what it is doing now, what did not
     work and why, what is waiting and what is done, each video with Skip or Try again (tx "items", "skip", "retry" with the url).
   - 30 Dec 2026 ("make it so I can delete it"): Delete, then the same button once more. The card is gone for good, on every device of the
     account (lowispike.studio.gone.v1 travels with it). What the app learned from the videos stays: the words under each creator, and
     the recipes in Kitchen > Cook (video-recipes.js).
   The page never starts anything by itself: the owner's tap does. The phone remembers which job belongs to a list
   (localStorage lowi.studio.inbox.v1 = {<list id>: {job, hidden}}); on another phone the running job is found again by its first link
   and its size, so a second tap never starts the same list twice. */
(function (W, D) {
  'use strict';
  var S = W.STUDIO; if (!S || W.StudioInbox) return;
  var I = {en: 0, de: 1, es: 2}[S.L] || 0, esc = S.esc, KEY = 'lowi.studio.inbox.v1', GONE = 'lowispike.studio.gone.v1', MAX = 500;
  var T = {
    sub: ['One tap turns every video into text: the caption, what is said, the text on screen and what is shown.', 'Ein Tipp macht aus jedem Video Text: die Beschreibung, was gesagt wird, den Text im Bild und was gezeigt wird.', 'Un toque convierte cada vídeo en texto: la descripción, lo que se dice, el texto en pantalla y lo que se muestra.'],
    go: ['Start', 'Starten', 'Empezar'], starting: ['Starting…', 'Starte…', 'Empezando…'],
    of: ['%d of %t done', '%d von %t fertig', '%d de %t listos'], failed: ['%f could not be read', '%f ließen sich nicht lesen', '%f no se pudieron leer'],
    wait: ['A short break. It goes on by itself.', 'Kurze Pause. Es geht von selbst weiter.', 'Una pausa corta. Sigue solo.'],
    bg: ['Keeps going when you close the app.', 'Läuft weiter, auch wenn du die App schließt.', 'Sigue aunque cierres la app.'],
    done: ['Finished. Every video is filed under its creator.', 'Fertig. Jedes Video liegt bei seinem Creator.', 'Terminado. Cada vídeo está con su creador.'],
    stopped: ['Stopped.', 'Gestoppt.', 'Detenido.'], load: ['One moment…', 'Einen Moment…', 'Un momento…'],
    pdf: ['PDF of everything', 'PDF von allem', 'PDF de todo'], copy: ['Copy text', 'Text kopieren', 'Copiar texto'], del: ['Delete', 'Löschen', 'Eliminar'], delSure: ['Tap again to delete', 'Nochmal tippen zum Löschen', 'Toca otra vez para eliminar'], delDone: ['Deleted. The recipes stay in Kitchen, under Cook.', 'Gelöscht. Die Rezepte bleiben in der Küche unter Kochen.', 'Eliminado. Las recetas siguen en Cocina, en Cocinar.'],
    again: ['Try the failed again', 'Fehlgeschlagene nochmal', 'Reintentar fallidos'], goOn: ['Go on', 'Weiter', 'Seguir'],
    fail: ['That did not work. Try again in a moment.', 'Das hat nicht geklappt. Versuch es gleich nochmal.', 'No funcionó. Inténtalo de nuevo en un momento.'],
    see: ['See every video', 'Alle Videos ansehen', 'Ver todos los vídeos'],
    gNow: ['Working on it now', 'Jetzt in Arbeit', 'En curso ahora'], gBad: ['Did not work', 'Hat nicht geklappt', 'No funcionó'], gWait: ['Waiting', 'Wartet', 'En espera'], gDone: ['Done', 'Fertig', 'Listo'],
    skip: ['Skip', 'Überspringen', 'Saltar'], one: ['Try again', 'Nochmal', 'Reintentar'], skipped: ['You skipped it.', 'Von dir übersprungen.', 'Lo saltaste.'],
    tried: ['Tried %n times', '%n Mal versucht', '%n intentos'], capOnly: ['Only the caption was saved.', 'Nur die Beschreibung wurde gespeichert.', 'Solo se guardó la descripción.'],
    noShare: ['The site did not share this video.', 'Die Seite hat dieses Video nicht geteilt.', 'La web no compartió este vídeo.'], oops: ['This video could not be read.', 'Dieses Video ließ sich nicht lesen.', 'No se pudo leer este vídeo.'],
    video: ['Video %n', 'Video %n', 'Vídeo %n'], open: ['Open the video', 'Video öffnen', 'Abrir el vídeo'],
    owner: ['This is only open for the app owner for now.', 'Das ist vorerst nur für den App-Besitzer offen.', 'Por ahora solo está abierto para el dueño de la app.']
  };
  var t = function (k) { return T[k][I]; };
  var ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 6h12M8 12h12M8 18h12"/><path d="M3.5 6l.9.9L6 5.2M3.5 12l.9.9L6 11.2M3.5 18l.9.9L6 17.2"/></svg>';
  var CHEV = '<svg class="in-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
  var LISTS = null, LOADING = null, JOBS = null, WAIT = null, HOST = null, PAGE = null, POLL = 0, BUSY = {}, ASK = {}, ST = read(KEY);

  function read(k) { try { var o = JSON.parse(W.localStorage.getItem(k) || '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (e) { return {}; } }
  function save() { try { W.localStorage.setItem(KEY, JSON.stringify(ST)); } catch (e) { } }
  /* only what a list may hold reaches the page: an id of plain signs, https links, at most 500 */
  function clean(raw) {
    var seen = {}, out = [];
    (Array.isArray(raw) ? raw : []).forEach(function (x) {
      if (!x || typeof x.id !== 'string' || !/^[\w-]{1,60}$/.test(x.id) || seen[x.id] || !Array.isArray(x.links)) return;
      if (x.done === true) return;   /* 31 Dec 2026 (the owner: "do we still need it? ... you can remove it from there. I think that was like a one-time thing"): a finished list has no card any more; its words and recipes stay */
      var links = [], have = {};
      x.links.forEach(function (l) { l = String(l || '').trim(); if (/^https:\/\/[^\s<>"']{4,300}$/.test(l) && !have[l]) { have[l] = 1; links.push(l); } });
      if (!links.length) return;
      links = links.slice(0, MAX); seen[x.id] = 1;
      var ti = x.title && typeof x.title === 'object' ? x.title : {}, name = String(ti[S.L] || ti.en || '').slice(0, 80);
      out.push({id: x.id, title: name || links.length + ' videos', how: x.how === 'full' ? 'full' : '', links: links});
    });
    return out;
  }
  function loadLists() {
    if (LISTS) return Promise.resolve(LISTS);
    if (LOADING) return LOADING;
    LOADING = W.fetch('inbox.json?t=' + Date.now(), {cache: 'no-store'}).then(function (r) { return r.ok ? r.json() : []; }).then(clean, function () { return []; })
      .then(function (l) { LISTS = l; LOADING = null; return l; });
    return LOADING;
  }
  function shown() { var g = read(GONE); return (LISTS || []).filter(function (l) { return !(ST[l.id] && ST[l.id].hidden) && !g[l.id]; }); }
  function isOn(j) { return !!j && (j.status === 'listing' || j.status === 'working'); }
  /* the job of a list: the one this phone started, else the one on the server with the same first link and the same size */
  function jobOf(l) {
    if (!JOBS) return null;
    var st = ST[l.id], id = st && st.job ? String(st.job) : '', i;
    for (i = 0; id && i < JOBS.length; i++) if (String(JOBS[i].id) === id) return JOBS[i];
    for (i = 0; i < JOBS.length; i++) { var j = JOBS[i]; if (j.kind === 'links' && j.source === l.links[0] && Number(j.total) === l.links.length) return j; }
    return null;
  }
  function btn(k, id, label, pri, off) { return '<button type="button" class="st-wb' + (pri ? ' pri' : '') + '" data-in="' + k + '" data-id="' + esc(id) + '"' + (off ? ' disabled' : '') + '>' + esc(label) + '</button>'; }
  function del(l, b) { return btn('del', l.id, t(ASK[l.id] ? 'delSure' : 'del'), false, !!b); }
  function card(l) {
    var j = jobOf(l), b = BUSY[l.id], sub = t('sub'), bar = '', btns = '', line = '';
    if (!JOBS && ST[l.id] && ST[l.id].job) { sub = t('load'); }
    else if (!j) btns = btn('go', l.id, b === 'go' ? t('starting') : t('go'), true, !!b) + del(l, b);
    else {
      var tot = Number(j.total) || l.links.length, done = Number(j.done) || 0, bad = Number(j.failed) || 0, on = isOn(j), w = WAIT && Date.parse(WAIT.until) > Date.now();
      line = t('of').replace('%d', done).replace('%t', tot) + (bad && on ? ' · ' + t('failed').replace('%f', bad) : '');
      bar = '<div class="vw-bar' + (on && !w ? ' run' : '') + '"><i style="width:' + Math.max(0, Math.min(100, Math.round((done + bad) / tot * 100))) + '%"></i></div>';
      sub = on ? (w ? w.kind === 'connect' && window.StudioHelper ? window.StudioHelper.why('connect_first') : W.StudioHelper && W.StudioHelper.pause(w) || t('wait') : t('bg')) : j.status === 'stopped' ? t('stopped') : t('done');
      if (!on) btns = (done ? btn('pdf', l.id, b === 'pdf' ? t('load') : t('pdf'), true, !!b) + btn('copy', l.id, b === 'copy' ? t('load') : t('copy'), false, !!b) : '') +
        (j.status === 'stopped' ? btn('retry', l.id, t('goOn'), !done, !!b) : '') + del(l, b);
      if (bad && !on && W.LowiNotice) bar += W.LowiNotice.box({title: t('failed').replace('%f', bad), button: b === 'retry' ? t('starting') : t('again'), attr: 'data-in="retry" data-id="' + esc(l.id) + '"'});   /* 30 Dec 2026: red, with a red button */
    }
    return '<section class="bx-t bx-high bx-k-amber st-dc in-card" aria-label="' + esc(l.title) + '">' + (j ? '<button type="button" class="st-dc-h in-open" data-in="see" data-id="' + esc(l.id) + '">' : '<div class="st-dc-h">') + '<span class="bx-i st-dc-i" aria-hidden="true">' + ICON + '</span>' +
      '<span class="st-dc-tx"><b>' + esc(l.title) + '</b><small>' + esc(sub) + '</small>' + (line ? '<small role="status">' + esc(line) + '</small>' : '') + (j ? '<small class="in-see">' + esc(t('see')) + '</small>' : '') + '</span>' + (j ? CHEV + '</button>' : '</div>') + bar +
      (btns ? '<div class="st-dc-b">' + btns + '</div>' : '') + '</section>';
  }
  function paint() {
    if (!HOST) return;
    var l = shown(), h = l.map(card).join('');
    HOST.hidden = !h; HOST.style.display = h ? 'flex' : 'none'; HOST.style.flexDirection = 'column'; HOST.style.gap = '12px';
    if (HOST.__k !== h) { HOST.__k = h; HOST.innerHTML = h; }
  }
  function live() { return !!(HOST && D.body && D.body.contains(HOST)); }
  function schedule() {
    clearTimeout(POLL); if (!live()) return;
    if (shown().some(function (l) { return isOn(jobOf(l)); })) POLL = setTimeout(loadJobs, D.hidden ? 30000 : 5000);
  }
  function loadJobs() {
    if (!shown().length) return Promise.resolve();
    return S.tx({action: 'list'}).then(function (j) { JOBS = j.jobs || []; WAIT = j.wait || null; paint(); schedule(); }, function () { JOBS = JOBS || []; paint(); });
  }
  function find(id) { var l = LISTS || []; for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; }
  function start(l) {
    if (BUSY[l.id] || jobOf(l)) return;
    BUSY[l.id] = 'go'; paint();
    S.tx({action: 'start', text: l.links.join('\n'), want: 0, how: l.how || undefined}).then(function (j) {
      var ids = j && j.jobs || [], id = ids.length ? String(ids[ids.length - 1]) : '';
      delete BUSY[l.id]; if (id) { ST[l.id] = {job: id}; save(); }
      loadJobs(); try { if (W.StudioCreators && W.StudioCreators.reload) W.StudioCreators.reload(); } catch (e) { }
    }, function (e) { delete BUSY[l.id]; paint(); S.toast(String(e && e.message) === 'owner_only' ? t('owner') : t('fail')); });
  }
  /* the PDF and the copy must begin inside the tap (iPhone), so the text is handed over as a promise (studio/video-words.js) */
  function text(l, kind) {
    var j = jobOf(l), W2 = W.StudioWords; if (!j || !W2 || BUSY[l.id]) return;
    BUSY[l.id] = kind; paint();
    var p = S.tx({action: 'text', id: j.id}).then(function (d) { d.job = d.job || {}; d.job.title = l.title; return d; }), end = function () { delete BUSY[l.id]; paint(); };
    (kind === 'copy' ? W2.copyData(p) : W2.pdfData(p)).then(end, end);
  }
  /* ---------- the list's own page: every video and how it stands ---------- */
  function groups(d) {
    var g = {now: [], bad: [], wait: [], done: []};
    (d.items || []).forEach(function (x) { (x.status === 'done' ? g.done : x.status === 'failed' ? g.bad : d.now && x.pos === d.now ? g.now : g.wait).push(x); });
    return g;
  }
  /* why, in plain words; the server's own sentence is English, so only its kind is used */
  function why(x) {
    if (x.error === 'skipped') return t('skipped');
    if (x.how === 'caption') return t('capOnly');
    if (x.status === 'failed') return /did not share/.test(x.error || '') ? t('noShare') : t('oops');
    return x.status === 'pending' && x.tries > 1 ? t('tried').replace('%n', x.tries) : '';
  }
  function row(x) {
    var m = /^(@[^:\s]{1,40}):\s*([\s\S]*)$/.exec(x.title || ''), name = (m ? m[2] : x.title || '').replace(/\s+/g, ' ').trim() || t('video').replace('%n', x.pos), sub = [m ? m[1] : '', why(x)].filter(Boolean).join(' · ');
    var act = x.status === 'pending' ? 'skip' : x.status === 'failed' || x.how === 'caption' ? 'one' : '', busy = PAGE && PAGE.busy[x.url];
    var href = /^https:\/\//.test(x.url) ? x.url : '';
    return '<li class="in-row"><a class="in-v" href="' + esc(href) + '" target="_blank" rel="noopener" aria-label="' + esc(t('open') + ': ' + name) + '"><i>' + x.pos + '</i><span><b>' + esc(name) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span></a>' +
      (act ? '<button type="button" class="st-wb in-act" data-iv="' + act + '" data-u="' + esc(x.url) + '" aria-label="' + esc(t(act) + ': ' + name) + '"' + (busy ? ' disabled' : '') + '>' + esc(t(act)) + '</button>' : '') + '</li>';
  }
  function pageHtml() {
    var d = PAGE.d; if (!d) return PAGE.err && W.LowiNotice ? W.LowiNotice.box({text: t('fail')}) : '<p class="note">' + esc(PAGE.err ? t('fail') : t('load')) + '</p>';
    var g = groups(d);
    return [['now', 'gNow'], ['bad', 'gBad'], ['wait', 'gWait'], ['done', 'gDone']].map(function (k) {
      var a = g[k[0]]; return a.length ? '<section class="in-g"><h2>' + esc(t(k[1])) + (k[0] === 'now' ? '' : ' <i>' + a.length + '</i>') + '</h2><ul>' + a.map(row).join('') + '</ul></section>' : '';
    }).join('');
  }
  function paintPage() { if (!PAGE || !PAGE.box) return; var h = pageHtml(); if (PAGE.k !== h) { PAGE.k = h; PAGE.box.innerHTML = h; } }
  function loadPage() {
    var p = PAGE; if (!p) return Promise.resolve(); clearTimeout(p.poll);
    return S.tx({action: 'items', id: p.job}).then(function (d) { p.d = d; p.err = false; }, function () { p.err = true; }).then(function () {
      if (PAGE !== p) return; paintPage();
      if (!p.d || p.d.status === 'working' || p.d.status === 'listing') p.poll = setTimeout(loadPage, D.hidden ? 30000 : 5000);
    });
  }
  function see(l) {
    var j = jobOf(l), P = W.StudioPages; if (!j || !P) return;
    PAGE = {job: j.id, d: null, busy: {}, box: null, k: null, poll: 0};
    P.push('inlist', {title: l.title, cls: 'st-dlpg in-pg', html: '<div class="in-list" aria-live="off"></div>', onClose: function () { if (PAGE) clearTimeout(PAGE.poll); PAGE = null; loadJobs(); },
      render: function (b) { PAGE.box = b.querySelector('.in-list'); PAGE.box.addEventListener('click', onRow); }});
    paintPage(); loadPage();
  }
  function onRow(e) {
    var b = e.target && e.target.closest && e.target.closest('[data-iv]'), p = PAGE; if (!b || b.disabled || !p) return;
    var u = b.getAttribute('data-u'); p.busy[u] = 1; paintPage();
    S.tx({action: b.getAttribute('data-iv') === 'skip' ? 'skip' : 'retry', id: p.job, url: u}).then(null, function (x) { if (String(x && x.message) !== 'done') S.toast(t('fail')); }).then(function () { delete p.busy[u]; if (PAGE === p) return loadPage(); });
  }
  function onClick(e) {
    var b = e.target && e.target.closest && e.target.closest('[data-in]'); if (!b || b.disabled) return;
    var l = find(b.getAttribute('data-id')), k = b.getAttribute('data-in'); if (!l) return;
    if (k === 'see') return see(l);
    if (k === 'go') return start(l);
    if (k === 'pdf' || k === 'copy') return text(l, k);
    if (k === 'del') {
      if (!ASK[l.id]) { ASK[l.id] = setTimeout(function () { delete ASK[l.id]; paint(); }, 5000); return paint(); }
      clearTimeout(ASK[l.id]); delete ASK[l.id];
      var g = read(GONE); g[l.id] = Date.now(); try { W.localStorage.setItem(GONE, JSON.stringify(g)); } catch (e2) { ST[l.id] = ST[l.id] || {}; ST[l.id].hidden = true; }
      if (ST[l.id]) delete ST[l.id].job; save(); S.toast(t('delDone')); return paint();
    }
    if (k === 'retry') { var j = jobOf(l); if (j) S.tx({action: 'retry', id: j.id}).then(loadJobs, function () { S.toast(t('fail')); }); }
  }
  function mountCard(host) {
    if (!host) return;
    if (HOST !== host) { HOST = host; if (!host.__in) { host.__in = 1; host.addEventListener('click', onClick); } }
    paint();
    if (!LISTS) loadLists().then(function () { paint(); loadJobs(); }); else if (!JOBS) loadJobs(); else schedule();
  }
  D.addEventListener('visibilitychange', function () { if (!D.hidden && live() && LISTS) loadJobs(); if (!D.hidden && PAGE) loadPage(); });
  W.StudioInbox = {mountCard: mountCard, why: why, reload: function () { return loadJobs(); }, _clean: clean, _T: T, _KEY: KEY};
})(window, document);
