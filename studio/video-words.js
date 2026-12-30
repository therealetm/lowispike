/* LOWiSPIKE Studio · video to words (23 Nov 2026, Emmanuel: "another function inside of every profile, which is that I send a link
   of a video that I'm about to copy, and it then gives me the transcript, if there is a transcript, or the text on the screen, if
   there's a text on the screen, and the bio. And then I can translate it in any language I want to. For example, German or Spanish.")
   A full page (like the idea page): paste the link, "Get the words". studio-ai action "words" (every signed-in person since 25 Nov 2026, 10 a day) returns the spoken words,
   the text on screen and the caption; each has Copy. Translate into English, German, Spanish or any language typed in the box
   (studio-ai "translate"); "Show original" goes back. "Save as idea" keeps it as a draft on the current account. TikTok videos give
   the spoken words; for Instagram (or when TikTok refuses the file) only the caption comes back, and the page says so. */
/* 4 Dec 2026 (Emmanuel: "I can also just send in bulk videos ... I can also just send a profile link, and then that happens in the backend,
   and creates me the PDF ... the option to either download or copy the transcript of the YouTube channel. Do it smart"; "no platform
   selector"; "no loading indicators ... add clear loading states"): ONE box that reads whatever is pasted. One TikTok or Instagram link
   works as before (words, screen text, caption, translate). A YouTube video, several links at once, or a YouTube channel / playlist go to
   the owner's queue (supabase/functions/tx): the server works through it while the app is closed. Only for a channel or playlist the
   page asks how many of the newest videos (50, 100, 200, all). Each job is one card: a moving bar while it works, the count, what it is on
   now, Google's free-limit timer (the daily reset when Google says it is the daily limit, else the next try), and two buttons, Copy text
   and PDF, so a whole channel never has to be scrolled through. Owner only: the server refuses everyone else. */
(function (W, D) {
  'use strict';
  var S = W.STUDIO; if (!S || W.StudioWords) return;
  var L = S.L === 'de' || S.L === 'es' ? S.L : 'en', I = {en: 0, de: 1, es: 2}[L];
  var T = {
    btn: ['Video link → words', 'Videolink → Text', 'Enlace de vídeo → texto'],
    title: ['Words from a video', 'Text aus einem Video', 'Texto de un vídeo'],
    sub: ['Paste the link of a TikTok you want to copy. You get what is said, the text on screen and the caption.', 'Füg den Link eines TikToks ein, das du nachmachen willst. Du bekommst, was gesagt wird, den Text im Bild und die Beschreibung.', 'Pega el enlace de un TikTok que quieras copiar. Recibes lo que se dice, el texto en pantalla y la descripción.'],
    ph: ['https://www.tiktok.com/@…/video/…', 'https://www.tiktok.com/@…/video/…', 'https://www.tiktok.com/@…/video/…'],
    go: ['Get the words', 'Text holen', 'Sacar el texto'], wait: ['Watching the video… (up to a minute)', 'Schaue das Video… (bis zu einer Minute)', 'Viendo el vídeo… (hasta un minuto)'],
    said: ['What is said', 'Was gesagt wird', 'Lo que se dice'], screen: ['Text on screen', 'Text im Bild', 'Texto en pantalla'], cap: ['Caption', 'Beschreibung', 'Descripción'],
    none: ['Nothing here', 'Nichts da', 'No hay nada'], copy: ['Copy', 'Kopieren', 'Copiar'], copied: ['Copied', 'Kopiert', 'Copiado'],
    noVideoT: ['The video did not open', 'Das Video ging nicht auf', 'El vídeo no se abrió'],
    noVideo: ['Only its caption is here, not what is said.', 'Hier steht nur die Beschreibung, nicht was gesagt wird.', 'Aquí solo está la descripción, no lo que se dice.'],
    again: ['Try again', 'Nochmal versuchen', 'Intentar otra vez'], other: ['Another link', 'Anderer Link', 'Otro enlace'],
    tr: ['Translate into', 'Übersetzen in', 'Traducir a'], any: ['Any language, e.g. Italian', 'Jede Sprache, z. B. Italienisch', 'Cualquier idioma, p. ej. italiano'], trGo: ['Translate', 'Übersetzen', 'Traducir'],
    trWait: ['Translating…', 'Übersetze…', 'Traduciendo…'], orig: ['Show original', 'Original zeigen', 'Ver original'], save: ['Save as idea', 'Als Idee speichern', 'Guardar como idea'], saved: ['Saved in Drafts', 'In Entwürfen gespeichert', 'Guardado en borradores'],
    back: ['Back', 'Zurück', 'Atrás'], bad: ['Paste a TikTok, Instagram or YouTube video link.', 'Füg einen TikTok-, Instagram- oder YouTube-Videolink ein.', 'Pega un enlace de vídeo de TikTok, Instagram o YouTube.'],
    ytWait: ['Listening to the video… (up to two minutes)', 'Höre das Video an… (bis zu zwei Minuten)', 'Escuchando el vídeo… (hasta dos minutos)'],
    ytNo: ['YouTube did not let us hear this video (private, age-limited or too new). Try another one.', 'YouTube hat uns dieses Video nicht hören lassen (privat, mit Altersgrenze oder zu neu). Versuch ein anderes.', 'YouTube no nos dejó oír este vídeo (privado, con límite de edad o demasiado nuevo). Prueba con otro.'],
    oneOnly: ['One video at a time: paste one link.', 'Ein Video nach dem anderen: füg einen Link ein.', 'Un vídeo cada vez: pega un enlace.'],
    chOwner: ['A whole channel is only for the app owner. Paste the link of one video.', 'Ein ganzer Kanal geht nur für den App-Besitzer. Füg den Link eines Videos ein.', 'Un canal entero es solo para el dueño de la app. Pega el enlace de un vídeo.'],
    limit: ['That is enough for today. Try again tomorrow.', 'Für heute ist genug. Morgen wieder.', 'Por hoy es suficiente. Mañana otra vez.'], fail: ['That did not work. Try again in a moment.', 'Das hat nicht geklappt. Versuch es gleich nochmal.', 'No funcionó. Inténtalo de nuevo en un momento.'],
    sub2: ['Paste one link, many links, or a YouTube channel or playlist. TikTok, YouTube and Instagram are found by themselves.', 'Füg einen Link, viele Links oder einen YouTube-Kanal oder eine Playlist ein. TikTok, YouTube und Instagram werden von selbst erkannt.', 'Pega un enlace, varios enlaces o un canal o lista de YouTube. TikTok, YouTube e Instagram se reconocen solos.'],
    ph2: ['Paste link(s) here', 'Link(s) hier einfügen', 'Pega el enlace o los enlaces aquí'],
    dOne: ['%p video', '%p-Video', 'Vídeo de %p'], dMany: ['%n videos · %p', '%n Videos · %p', '%n vídeos · %p'], dCh: ['YouTube channel', 'YouTube-Kanal', 'Canal de YouTube'], dPl: ['YouTube playlist', 'YouTube-Playlist', 'Lista de YouTube'],
    dProf: ['TikTok and Instagram profiles cannot be read in one go yet. Paste the video links instead (as many as you like).', 'TikTok- und Instagram-Profile lassen sich noch nicht am Stück lesen. Füg stattdessen die Videolinks ein (so viele du willst).', 'Los perfiles de TikTok e Instagram aún no se pueden leer de una vez. Pega los enlaces de los vídeos (los que quieras).'],
    newest: ['Newest videos', 'Neueste Videos', 'Vídeos más nuevos'], which: ['From the channel', 'Vom Kanal', 'Del canal'], long: ['Long videos', 'Lange Videos', 'Vídeos largos'], shorts: ['Shorts', 'Shorts', 'Shorts'], all: ['All', 'Alle', 'Todos'],
    start: ['Start', 'Starten', 'Empezar'], starting: ['Starting…', 'Starte…', 'Empezando…'],
    jobs: ['Your transcripts', 'Deine Transkripte', 'Tus transcripciones'], bg: ['Keeps going when you close the app.', 'Läuft weiter, auch wenn du die App schließt.', 'Sigue aunque cierres la app.'],
    finding: ['Finding the videos…', 'Suche die Videos…', 'Buscando los vídeos…'], working: ['Writing down', 'Schreibe auf', 'Escribiendo'], queued: ['Waiting for its turn', 'Wartet, bis es dran ist', 'Esperando su turno'],
    doneOf: ['%d of %t done', '%d von %t fertig', '%d de %t listos'], failedN: ['%f could not be read', '%f ließen sich nicht lesen', '%f no se pudieron leer'], skippedN: ['skipped %s already done', '%s schon fertige übersprungen', '%s ya hechos omitidos'],
    fin: ['Finished', 'Fertig', 'Terminado'], stopped: ['Stopped', 'Gestoppt', 'Detenido'],
    /* 30 Dec 2026: the person's own assistant writes the videos down now; a pause is short and has nothing to do with a free limit */
    reset: ['A short break. Goes on by itself in %c.', 'Kurze Pause. Geht von selbst weiter in %c.', 'Una pausa corta. Sigue solo en %c.'],
    retryIn: ['A short break. Next try in %c.', 'Kurze Pause. Nächster Versuch in %c.', 'Una pausa corta. Próximo intento en %c.'],
    copyAll: ['Copy text', 'Text kopieren', 'Copiar texto'], pdf: ['PDF', 'PDF', 'PDF'], making: ['Making PDF…', 'PDF wird erstellt…', 'Creando PDF…'], loadingTx: ['Loading text…', 'Lade Text…', 'Cargando texto…'],
    retry: ['Try the failed again', 'Fehlgeschlagene nochmal', 'Reintentar fallidos'], stop: ['Stop', 'Stopp', 'Parar'], remove: ['Remove', 'Entfernen', 'Quitar'], goOn: ['Go on', 'Weiter', 'Seguir'],
    why: ['Why some failed', 'Warum manche fehlten', 'Por qué fallaron'], capOnly: ['caption only', 'nur Beschreibung', 'solo descripción'], partial: ['incomplete', 'unvollständig', 'incompleto'],
    ownerOnly: ['This is only open for the app owner for now.', 'Das ist vorerst nur für den App-Besitzer offen.', 'Por ahora solo está abierto para el dueño de la app.'],
    rmAsk: ['Remove this transcript?', 'Dieses Transkript entfernen?', '¿Quitar esta transcripción?'],
    owner: ['Sign in to LOWiSPIKE first, then try again.', 'Melde dich zuerst bei LOWiSPIKE an und versuch es dann nochmal.', 'Inicia sesión en LOWiSPIKE primero y vuelve a intentarlo.']
  };
  var t = function (k) { return T[k][I]; }, esc = S.esc;
  var R = null, SHOW = null, SHOWL = '', busy = false;   /* R: the original words; SHOW: what is on screen now (original or a translation) */
  var LANGS = [['en', 'English'], ['de', 'Deutsch'], ['es', 'Español']];
  /* 5 Dec 2026 (Emmanuel: "It's quite annoying having to skip from one place to another. Then I can just stay in Knowledge to paste in all
     the stuff and talk to Misty about content."): the same tool also lives inside Studio › Knowledge (mount); there it has no top bar or
     Back, and each finished transcript gets Knowledge's Ask and Hide buttons (EXTRA), so a channel shows once. */
  var HOST = null, EXTRA = null;
  /* 13 Dec 2026 (Emmanuel: the Studio's Download tab, one card per job: "the whole downloading transcript, downloading the whole YouTube
     ... and then below that somewhere downloading videos"): mount(host, extra, o) takes o.link (the link pasted on the tab), o.auto
     (start at once when it is one or more videos), o.save (false: no "Save the video" box under the field) and o.only = 'save' (just
     the field and that box: the "Download any video" card). Knowledge's Add page mounts it as before (no o). */
  var OPT = {};
  function saveBox() { return OPT.save === false ? '' : W.StudioSave ? W.StudioSave.html() : ''; }   /* the save box under the link box, unless the page says no (13 Dec 2026: the Download tab's transcript page) */
  function hostOn(el) { if (el.__vw) return; el.__vw = 1; el.addEventListener('input', function (e) { if (e.target && e.target.id === 'vwLink') { NOGO = false; var dt = D.getElementById('vwDet'); if (dt) dt.innerHTML = detHtml(e.target.value); } }); el.addEventListener('click', onClick); D.addEventListener('visibilitychange', function () { if (OPEN && HOST && !D.hidden) load(); }); }
  function page() {
    if (HOST) return HOST;
    var el = D.getElementById('vwords'); if (!el) { el = D.createElement('section'); el.id = 'vwords'; el.className = 'view'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); D.body.appendChild(el); el.addEventListener('input', function (e) { if (e.target && e.target.id === 'vwLink') { NOGO = false; var dt = D.getElementById('vwDet'); if (dt) dt.innerHTML = detHtml(e.target.value); } }); D.addEventListener('visibilitychange', function () { if (OPEN && !D.hidden) load(); }); el.addEventListener('click', onClick); }
    return el;
  }
  /* 19 Dec 2026 (Emmanuel: "sometimes downloading transcript doesn't work, but downloading the video works ... I transcribe the video"):
     when the words did not come, the owner's queue can fetch the video itself and write them down (studio/creators.js fromVideo) */
  function noVideoBox() { var CR = W.StudioCreators, own = !!(CR && CR.canFetch && CR.canFetch() && R && R.link);
    return red({title: t('noVideoT'), text: t('noVideo'), button: own ? CR.label('fromVid') : t('again'), attr: 'data-vw="' + (own ? 'fromvid' : 'go') + '"'}); }
  function block(k, txt) {
    return '<div class="vw-b"><div class="vw-bh"><b>' + esc(t(k)) + '</b>' + (txt ? '<button type="button" class="pill" data-vw="copy" data-k="' + k + '">' + esc(t('copy')) + '</button>' : '') + '</div>' +
      (txt ? '<p class="vw-tx" data-k="' + k + '">' + esc(txt) + '</p>' : '<p class="note">' + esc(t('none')) + '</p>') + '</div>';
  }
  /* 30 Dec 2026 (Emmanuel: "when something doesn't work, it needs to be a red disclaimer, red button"): the app's red box (../notice.js) */
  function red(o) { return W.LowiNotice ? W.LowiNotice.box(o) : '<p class="note" role="alert">' + esc((o.title ? o.title + '. ' : '') + (o.text || '')) + '</p>'; }
  var NOGO = false;   /* the red box has the same button: the one above it steps aside until the link is changed */
  function statusHtml(status, bad) {
    if (!status) return ''; if (!bad) return '<p class="vw-st" role="status">' + (busy ? '<span class="vw-spin" aria-hidden="true"></span>' : '') + esc(status) + '</p>';
    var d = detect((D.getElementById('vwLink') || {}).value || ''), ok = d.videos.length || d.lists.length, end = status === t('limit');
    return red({text: status, button: end ? '' : t(ok && status !== t('ytNo') && status !== t('chOwner') && status !== t('oneOnly') ? 'again' : 'other'), attr: 'data-vw="' + (ok && status !== t('ytNo') && status !== t('chOwner') && status !== t('oneOnly') ? 'go' : 'clear') + '"'});
  }
  function paint(status, bad) {
    var el = page(), link = (D.getElementById('vwLink') || {}).value || (R && R.link) || ''; NOGO = false; status = statusHtml(status, bad); NOGO = /data-vw="go"/.test(status) || !!(SHOW && !R.transcribed);
    var res = '';
    if (SHOW) {
      res = (R.thumb || R.author ? '<div class="vw-who">' + (R.thumb ? '<img alt="" src="' + esc(R.thumb) + '">' : '') + '<b>' + esc(R.author || '') + '</b></div>' : '') +
        (R.transcribed ? '' : noVideoBox()) +
        (R.transcribed ? block('said', SHOW.transcript) + block('screen', SHOW.onscreen) : '') + block('cap', SHOW.caption) +
        /* 19 Dec 2026 (any language, studio/langs.js): the same picker as the saved video card: quick chips and "Your language" with
           type-ahead. Without langs.js the three chips and the free field stay as they were. */
        (W.StudioLangs && StudioLangs.html ? StudioLangs.html({id: 'vwLang', attr: 'data-vw="lang"', on: SHOW !== R ? SHOWL : '', title: StudioLangs.T.title[{en: 0, de: 1, es: 2}[S.L] || 0]}) :
          '<div class="vw-tr"><b>' + esc(t('tr')) + '</b><div class="vw-chips">' + LANGS.map(function (x) { return '<button type="button" class="pill" data-vw="lang" data-l="' + x[0] + '">' + esc(x[1]) + '</button>'; }).join('') + '</div>' +
          '<div class="vw-any"><input id="vwAny" type="text" autocomplete="off" placeholder="' + esc(t('any')) + '"><button type="button" class="btn" data-vw="any">' + esc(t('trGo')) + '</button></div></div>') +
        (SHOW !== R ? '<button type="button" class="btn vw-orig" data-vw="orig">' + esc(t('orig')) + '</button>' : '');
    }
    var saveB = SHOW && W.StudioAcc && StudioAcc.addDraft ? '<button class="btn pri" data-vw="save">' + esc(t('save')) + '</button>' : '';
    if (HOST && OPT.only === 'save') { el.innerHTML = '<div class="vw-in vw-in2"><textarea id="vwLink" rows="2" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="' + esc(t('ph2')) + '" aria-label="' + esc(t('ph2')) + '">' + esc(link) + '</textarea></div>' + saveBox(); return; }
    if (HOST) { el.innerHTML = '<p class="note">' + esc(OPT.note || t('sub2')) + '</p><div class="vw-in vw-in2"><textarea id="vwLink" rows="2" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="' + esc(t('ph2')) + '" aria-label="' + esc(t('ph2')) + '">' + esc(link) + '</textarea></div>' +
      '<div id="vwDet">' + detHtml(link) + '</div>' + saveBox() + status + res + (saveB ? '<div class="btns">' + saveB + '</div>' : '') + '<div id="vwJobs">' + jobsHtml() + '</div>'; return; }
    el.innerHTML = '<div class="vtop"><button class="ib" data-vw="close" aria-label="' + esc(t('back')) + '">‹</button><span class="cnt">' + esc(t('title')) + '</span><span style="width:46px"></span></div>' +
      '<div class="vbody"><p class="note">' + esc(t('sub2')) + '</p><div class="vw-in vw-in2"><textarea id="vwLink" rows="2" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="' + esc(t('ph2')) + '">' + esc(link) + '</textarea></div>' +
      '<div id="vwDet">' + detHtml(link) + '</div>' + (W.StudioSave ? W.StudioSave.html() : '') + status + res + '<div id="vwJobs">' + jobsHtml() + '</div></div>' +
      '<div class="vnav"><button class="btn" data-vw="close">' + esc(t('back')) + '</button>' + (SHOW && W.StudioAcc && StudioAcc.addDraft ? '<button class="btn pri" data-vw="save">' + esc(t('save')) + '</button>' : '') + '</div>';
  }
  function err(e) { var m = String(e && e.message || ''); if ((m === 'members_only' || m === 'sign_in') && window.StudioMember) { StudioMember.sheet('ai'); return ''; }   /* 3 Dec 2026 */ var hp = window.StudioHelper && window.StudioHelper.why(e); return hp ? hp : m === 'limit' ? t('limit') : m === 'yt_unreadable' ? t('ytNo') : m === 'bad_link' ? t('bad') : (m === 'owner_only' || m === 'sign_in') ? t('owner') : t('fail'); }
  /* ---- 4 Dec 2026: one box, everything detected (the server reads the same way: supabase/functions/tx parse()) ---- */
  var WANT = 50, WHAT = 'long', JOBS = null, WAIT = null, SKEW = 0, POLL = 0, TICK = 0, OPEN = false, STARTING = false, BUSYJOB = {};
  function detect(text) {
    var found = String(text || '').match(/(?:https?:\/\/)?(?:[a-z0-9-]+\.)*(?:youtube\.com|youtu\.be|tiktok\.com|instagram\.com)\/[^\s<>"']*/gi) || [];
    var r = {videos: [], lists: [], profiles: []}, seen = {};
    found.forEach(function (raw) {
      raw = raw.replace(/[),.;!?]+$/, ''); if (!/^https?:/i.test(raw)) raw = 'https://' + raw;
      var u; try { u = new URL(raw); } catch (e) { return; }
      var h = u.hostname.replace(/^(www|m|music)\./, ''), p = u.pathname, m, pf = '', key = '';
      if (h === 'youtu.be' && /^\/[\w-]{11}/.test(p)) { pf = 'YouTube'; key = p.slice(1, 12); }
      else if (/youtube\.com$/.test(h)) {
        var id = u.searchParams.get('v') || ((m = /^\/(?:shorts|live|embed|v)\/([\w-]{11})/.exec(p)) ? m[1] : '');
        if (/^[\w-]{11}$/.test(id)) { pf = 'YouTube'; key = id; }
        else if (u.searchParams.get('list')) { if (!seen['l' + u.searchParams.get('list')]) { seen['l' + u.searchParams.get('list')] = 1; r.lists.push('pl'); } return; }
        else if (/^\/(@[\w.\-%]+|channel\/UC[\w-]{22}|c\/[\w.\-%]+|user\/[\w.\-%]+)/.test(p)) { var k = 'c' + p.toLowerCase().split('/').slice(0, 3).join('/'); if (!seen[k]) { seen[k] = 1; r.lists.push('ch'); } return; }
      } else if (/tiktok\.com$/.test(h)) {
        if ((m = /^\/@[\w.]+\/(?:video|photo)\/(\d+)/.exec(p))) { pf = 'TikTok'; key = m[1]; }
        else if (/^(vm|vt)\./.test(u.hostname) || /^\/t\/\w+/.test(p)) { pf = 'TikTok'; key = p; }
        else if (/^\/@[\w.]+\/?$/.test(p)) { r.profiles.push(raw); return; }
      } else if (/instagram\.com$/.test(h)) {
        if ((m = /^\/(?:[\w.]+\/)?(?:reel|reels|p|tv)\/([\w-]+)/.exec(p))) { pf = 'Instagram'; key = m[1]; }
        else if (/^\/[\w.]+\/?$/.test(p)) { r.profiles.push(raw); return; }
      }
      if (pf && !seen[pf + key]) { seen[pf + key] = 1; r.videos.push({pf: pf, url: raw}); }
    });
    return r;
  }
  /* 27 Dec 2026 (night): one YouTube video is for every member now (studio-ai "words", the first 15 minutes); the owner's
     YouTube keeps going to the queue, which reads the whole video */
  function own() { return !!(S.owner && S.owner()) || !!(W.StudioMember && W.StudioMember.owner && W.StudioMember.owner()); }
  function isSingleWords(d) { return d.lists.length === 0 && d.videos.length === 1 && (d.videos[0].pf !== 'YouTube' || !own()); }
  function detHtml(text) {
    var d = detect(text), parts = [], pfs = [];
    if (!String(text || '').trim()) return '';
    d.videos.forEach(function (v) { if (pfs.indexOf(v.pf) < 0) pfs.push(v.pf); });
    if (d.videos.length === 1) parts.push(t('dOne').replace('%p', pfs[0]));
    else if (d.videos.length > 1) parts.push(t('dMany').replace('%n', d.videos.length).replace('%p', pfs.join(', ')));
    var ch = d.lists.filter(function (x) { return x === 'ch'; }).length, pl = d.lists.length - ch;
    if (ch) parts.push((ch > 1 ? ch + ' × ' : '') + t('dCh')); if (pl) parts.push((pl > 1 ? pl + ' × ' : '') + t('dPl'));
    var h = parts.length ? '<p class="vw-det">' + esc(parts.join(' · ')) + '</p>' : '';
    if (ch) h += '<div class="vw-want"><b>' + esc(t('which')) + '</b><div class="vw-chips">' + ['long', 'shorts'].map(function (w) { return '<button type="button" class="pill" data-vw="what" data-w="' + w + '" aria-pressed="' + (WHAT === w) + '">' + esc(t(w)) + '</button>'; }).join('') + '</div></div>';
    if (d.lists.length) h += '<div class="vw-want"><b>' + esc(t('newest')) + '</b><div class="vw-chips">' + [50, 100, 200, 0].map(function (n) { return '<button type="button" class="pill" data-vw="want" data-n="' + n + '" aria-pressed="' + (WANT === n) + '">' + (n ? n : esc(t('all'))) + '</button>'; }).join('') + '</div></div>';
    if (d.profiles.length) h += red({text: t('dProf'), button: t('other'), attr: 'data-vw="clear"'});
    if ((d.videos.length || d.lists.length) && !NOGO) h += '<button type="button" class="btn pri vw-go" data-vw="go"' + (busy || STARTING ? ' disabled' : '') + '>' + esc(isSingleWords(d) ? t('go') : t('start')) + '</button>';
    return h;
  }
  function cd(ms) { var x = Math.max(0, Math.round(ms / 1000)), hh = Math.floor(x / 3600), mm = Math.floor(x % 3600 / 60), ss = x % 60; return hh ? hh + ' h ' + (mm < 10 ? '0' : '') + mm + ' min' : mm ? mm + ' min ' + (ss < 10 ? '0' : '') + ss + ' s' : ss + ' s'; }
  function nowMs() { return Date.now() + SKEW; }
  function jobsHtml() {
    if (OPT.jobs === false) return '';   /* 19 Dec 2026: the Download tab's pages show no flat list any more; each job lives on its creator (studio/creators.js) */
    if (!JOBS || !JOBS.length) return '';
    var active = JOBS.filter(function (j) { return j.status === 'listing' || j.status === 'working'; }), first = active.length ? active[active.length - 1].id : '';
    var w = WAIT && Date.parse(WAIT.until) > nowMs() ? WAIT : null;
    return '<div class="vw-jh"><b>' + esc(t('jobs')) + '</b>' + (active.length ? '<span class="note">' + esc(t('bg')) + '</span>' : '') + '</div>' + JOBS.map(function (j) {
      var kindTag = j.kind === 'channel' ? ' · ' + t(j.what === 'shorts' ? 'shorts' : 'long') : '';
      var on = j.status === 'listing' || j.status === 'working', pct = j.total ? Math.round((j.done + j.failed) / j.total * 100) : 0, name = j.title || j.source;
      var line = j.status === 'listing' ? t('finding') + (j.total ? ' ' + j.total : '') : j.total ? t('doneOf').replace('%d', j.done).replace('%t', j.total) : '';
      var now = '';
      if (on && w && w.kind === 'connect' && window.StudioHelper) now = red({text: window.StudioHelper.why('connect_first'), button: window.StudioHelper.word('hoAdd'), attr: 'data-vw="joinai"'});
      else if (on && w) now = '<p class="vw-wait" data-until="' + esc(w.until) + '" data-k="' + esc(w.kind) + '">⏳ ' + esc((w.kind === 'reset' ? t('reset') : t('retryIn')).replace('%c', cd(Date.parse(w.until) - nowMs()))) + '</p>';
      else if (on && j.id === first) now = '<p class="vw-now"><span class="vw-spin" aria-hidden="true"></span>' + esc(j.status === 'listing' ? t('finding') : t('working') + (j.note ? ': ' + j.note : '…')) + '</p>';
      else if (on) now = '<p class="vw-now note">' + esc(t('queued')) + '</p>';
      var b = BUSYJOB[j.id];
      var btns = (j.done ? '<button type="button" class="pill acc" data-vw="jcopy" data-id="' + j.id + '"' + (b ? ' disabled' : '') + '>' + (b === 'copy' ? '<span class="vw-spin"></span>' + esc(t('loadingTx')) : esc(t('copyAll'))) + '</button><button type="button" class="pill acc" data-vw="jpdf" data-id="' + j.id + '"' + (b ? ' disabled' : '') + '>' + (b === 'pdf' ? '<span class="vw-spin"></span>' + esc(t('making')) : esc(t('pdf'))) + '</button>' : '') +
        (j.status === 'stopped' ? '<button type="button" class="pill" data-vw="jretry" data-id="' + j.id + '">' + esc(t('goOn')) + '</button>' : '') +
        (on ? '<button type="button" class="pill" data-vw="jstop" data-id="' + j.id + '">' + esc(t('stop')) + '</button>' : '<button type="button" class="pill" data-vw="jrm" data-id="' + j.id + '">' + esc(t('remove')) + '</button>');
      var fails = !j.failed ? '' : red({title: t('failedN').replace('%f', j.failed), button: t('retry'), attr: 'data-vw="jretry" data-id="' + j.id + '"'}) + (!(j.failedItems || []).length ? '' : '<details class="vw-why"><summary>' + esc(t('why')) + '</summary>' + j.failedItems.map(function (f) { return '<p><a href="' + esc(f.url) + '" target="_blank" rel="noopener">' + esc(f.title || f.url) + '</a><br><span class="note">' + esc(W.StudioInbox && W.StudioInbox.why ? W.StudioInbox.why({status: 'failed', error: f.error}) : '') + '</span></p>'; }).join('') + '</details>');
      return '<div class="vw-job' + (on ? ' on' : '') + '"><div class="vw-jt"><b>' + esc(name + kindTag) + '</b><span class="note">' + esc(on ? '' : j.status === 'stopped' ? t('stopped') : t('fin')) + '</span></div>' +
        (j.total || on ? '<div class="vw-bar' + (on && !w ? ' run' : '') + '"><i style="width:' + (j.status === 'listing' ? 0 : pct) + '%"></i></div>' : '') + (line || j.skipped ? '<p class="note vw-jl">' + esc(line) + (j.failed && on ? ' · ' + esc(t('failedN').replace('%f', j.failed)) : '') + (j.skipped ? (line ? ' · ' : '') + esc(t('skippedN').replace('%s', j.skipped)) : '') + '</p>' : '') +
        now + '<div class="vw-jb">' + btns + (EXTRA ? EXTRA(j) : '') + '</div>' + (on ? '' : fails) + '</div>';
    }).join('');
  }
  function paintJobs() { var el = D.getElementById('vwJobs'); if (el) el.innerHTML = jobsHtml(); }
  function load() {
    return S.tx({action: 'list'}).then(function (j) {
      SKEW = Date.parse(j.now) - Date.now(); JOBS = j.jobs || []; WAIT = j.wait; paintJobs(); schedule(); if (HOST) try { W.dispatchEvent(new Event('studio-words')); } catch (e) {}
    }, function (e) { if (String(e && e.message) === 'owner_only') JOBS = null; schedule(); });
  }
  function schedule() {
    clearTimeout(POLL); if (HOST && !D.body.contains(HOST)) unmount(); if (!OPEN) return;
    var act = JOBS && JOBS.some(function (j) { return j.status === 'listing' || j.status === 'working'; });
    if (act) POLL = setTimeout(load, D.hidden ? 30000 : 5000);
  }
  function tick() {   /* the countdowns move every second without asking the server */
    var els = D.querySelectorAll('#vwJobs .vw-wait'); for (var i = 0; i < els.length; i++) { var u = Date.parse(els[i].dataset.until), left = u - nowMs();
      if (left <= 0) { WAIT = null; load(); break; } els[i].textContent = '⏳ ' + (els[i].dataset.k === 'reset' ? t('reset') : t('retryIn')).replace('%c', cd(left)); }
  }
  function startQueue(text) {
    STARTING = true; busy = true; paint(t('starting'));
    S.tx({action: 'start', text: text, want: WANT, what: WHAT}).then(function (j0) {
      busy = false; STARTING = false; var i = D.getElementById('vwLink'); if (i) i.value = ''; paint(''); load(); if (OPT.onStarted) try { OPT.onStarted(j0); } catch (e) { }
    }, function (e) { busy = false; STARTING = false; var m = String(e && e.message || ''); paint(m === 'owner_only' ? t('ownerOnly') : m === 'profile' ? t('dProf') : m === 'bad_link' ? t('bad') : t('fail'), true); });
  }
  function getText(id) { return S.tx({action: 'text', id: id}); }
  function plain(d) {
    var J = d.job, out = [(J.title || J.source), J.source, ''];
    d.items.forEach(function (it, n) {
      out.push('### ' + (n + 1) + '. ' + (it.title || it.url)); out.push(it.url + (it.how === 'caption' ? ' (' + t('capOnly') + ')' : it.how === 'partial' ? ' (' + t('partial') + ')' : '')); out.push(''); out.push(it.text || '—'); out.push('');
    });
    return out.join('\n');
  }
  function jobCopy(id) { BUSYJOB[id] = 'copy'; paintJobs(); var end = function () { delete BUSYJOB[id]; paintJobs(); }; copyData(getText(id)).then(end, end); }
  /* 19 Dec 2026: the same Copy text for any set of transcripts (a creator's videos, studio/creators.js): d = a promise of {job, items} */
  function copyData(d) {
    var fin, res = new Promise(function (ok) { fin = ok; });
    /* iPhone: the copy must start inside the tap, so the text is handed over as a promise */
    var p = d.then(plain), done = function () { S.toast(t('copied')); fin(true); }, bad = function () { S.toast(t('fail')); fin(false); };
    try {
      if (W.ClipboardItem && navigator.clipboard && navigator.clipboard.write) navigator.clipboard.write([new ClipboardItem({'text/plain': p.then(function (x) { return new Blob([x], {type: 'text/plain'}); })})]).then(done, function () { p.then(function (x) { return navigator.clipboard.writeText(x); }).then(done, bad); });
      else p.then(function (x) { return navigator.clipboard.writeText(x); }).then(done, bad);
    } catch (e) { bad(); }
    return res;
  }
  function jspdf() {
    if (W.jspdf) return Promise.resolve(W.jspdf);
    return new Promise(function (ok, no) { var sc = D.createElement('script'); sc.src = '../vendor/jspdf-2.5.2.umd.min.js'; sc.onload = function () { ok(W.jspdf); }; sc.onerror = no; D.head.appendChild(sc); });
  }
  function latin(x) {   /* the PDF's built-in font holds Latin letters (German umlauts and ß included); other signs become their closest form or go */
    return String(x || '').replace(/[\u2018\u2019\u201a]/g, "'").replace(/[\u201c\u201d\u201e]/g, '"').replace(/[\u2013\u2014]/g, '-').replace(/\u2026/g, '...').normalize('NFC').replace(/[^\x09\x0a\x0d\x20-\x7e\xa0-\xff]/g, '');
  }
  function jobPdf(id) { BUSYJOB[id] = 'pdf'; paintJobs(); var end = function () { delete BUSYJOB[id]; paintJobs(); }; pdfData(getText(id)).then(end, end); }
  function pdfData(d) {
    return Promise.all([d, jspdf()]).then(function (r) {
      var d = r[0], doc = new r[1].jsPDF({unit: 'pt', format: 'a4'}), M = 54, Wd = 595 - 2 * M, y = M, H = 842;
      var line = function (txt, size, bold, gap, color) {
        doc.setFont('helvetica', bold ? 'bold' : 'normal'); doc.setFontSize(size); doc.setTextColor(color || 20);
        doc.splitTextToSize(latin(txt), Wd).forEach(function (l) { if (y + size > H - M) { doc.addPage(); y = M; } doc.text(l, M, y + size); y += size * 1.38; });
        y += gap || 0;
      };
      var J = d.job, title = J.title || J.source;
      line(title, 20, true, 4); line(J.source, 9, false, 2, 90);
      line(d.items.length + ' transcripts' + (J.failed ? ' · ' + J.failed + ' could not be read' : '') + ' · ' + new Date().toISOString().slice(0, 10), 9, false, 14, 90);
      if (d.items.length > 1) { line('Contents', 12, true, 4); d.items.forEach(function (it, n) { line((n + 1) + '. ' + (it.title || it.url), 9, false, 0, 60); }); doc.addPage(); y = M; }
      d.items.forEach(function (it, n) {
        if (n && y > H - M - 120) { doc.addPage(); y = M; } else if (n) y += 18;
        line((n + 1) + '. ' + (it.title || it.url), 13, true, 2);
        line(it.url + (it.how === 'caption' ? ' - caption only, not the spoken words' : it.how === 'partial' ? ' - incomplete: ' + (it.error || '') : ''), 8.5, false, 8, 90);
        String(it.text || '-').split(/\n{2,}/).forEach(function (para) { line(para, 10.5, false, 6); });
      });
      var name = latin(title).replace(/[^\w\- ]+/g, '').trim().slice(0, 60).replace(/\s+/g, '-') || 'transcripts';
      doc.save(name + '.pdf'); return true;
    }).catch(function () { S.toast(t('fail')); return false; });
  }
  function jobAct(k, id) {
    if (k === 'jrm' && !W.confirm(t('rmAsk'))) return;
    S.tx({action: k === 'jretry' ? 'retry' : k === 'jstop' ? 'stop' : 'remove', id: id}).then(load, function () { S.toast(t('fail')); });
  }
  function go() {
    var raw = String((D.getElementById('vwLink') || {}).value || ''), d = detect(raw);
    if (!d.videos.length && !d.lists.length) return paint(d.profiles.length ? '' : t('bad'), true);
    if (!isSingleWords(d)) return own() ? startQueue(raw) : paint(t(d.lists.length ? 'chOwner' : 'oneOnly'), true);
    var link = d.videos[0].url, isYt = d.videos[0].pf === 'YouTube';
    busy = true; R = null; SHOW = null; paint(t(isYt ? 'ytWait' : 'wait'));
    S.ai({action: 'words', link: link}).then(function (j) {
      busy = false; R = {link: link, transcript: j.transcript || '', onscreen: j.onscreen || '', caption: j.caption || '', author: j.author || '', thumb: j.thumb || '', transcribed: !!j.transcribed}; SHOW = R; paint('');
    }, function (e) { busy = false; paint(err(e), true); });
  }
  function translate(to) {
    if (!R || busy || !String(to || '').trim()) return;
    /* 19 Dec 2026: a language of studio/langs.js (a code from a chip or a match, or a name typed into the old field). en / de / es go
       out as before, every other language by its English name; a name that is not a language of the list is said in words. */
    var LG = W.StudioLangs, row = LG && LG.resolve ? LG.resolve(to) : null, code = row ? row.c : String(to); if (row) to = LG.wire(row.c);
    var parts = [R.transcript, R.onscreen, R.caption], SEP = '\n§§§\n', all = parts.join(SEP);
    busy = true; paint(t('trWait'));
    var one = function (x) { return x ? S.ai({action: 'translate', text: x.slice(0, 6000), to: to}).then(function (j) { return j.text || ''; }) : Promise.resolve(''); };
    var p = all.length <= 5900 ? one(all).then(function (x) { var o = x.split(/\s*§§§\s*/); return o.length === 3 ? o : Promise.all(parts.map(one)); }) : Promise.all(parts.map(one));
    p.then(function (o) { busy = false; SHOW = {transcript: o[0], onscreen: o[1], caption: o[2]}; SHOWL = code; if (row && LG.remember) LG.remember(code); paint(''); }, function (e) {
      busy = false; var m = String(e && e.message);
      paint((m === 'bad_lang' || m === 'bad_request') && row && LG.notYet && LG.CORE.indexOf(code) < 0 ? LG.notYet(code) : err(e), true);
    });
  }
  function copy(k, b) {
    var x = SHOW && (k === 'said' ? SHOW.transcript : k === 'screen' ? SHOW.onscreen : SHOW.caption) || '';
    var done = function () { b.textContent = t('copied'); setTimeout(function () { b.textContent = t('copy'); }, 1400); };
    try { navigator.clipboard.writeText(x).then(done, done); } catch (e) { done(); }
  }
  function onClick(e) {
    var b = e.target.closest && e.target.closest('[data-vw]'); if (!b) return; var k = b.dataset.vw;
    if (k === 'close') return close(); if (k === 'go') return go();
    if (k === 'clear') { var lf = D.getElementById('vwLink'); if (lf) lf.value = ''; if (R) R.link = ''; paint(''); lf = D.getElementById('vwLink'); if (lf) lf.focus(); return; }
    if (k === 'what') { WHAT = b.dataset.w === 'shorts' ? 'shorts' : 'long'; var dw = D.getElementById('vwDet'); if (dw) dw.innerHTML = detHtml((D.getElementById('vwLink') || {}).value); return; }
    if (k === 'want') { WANT = Number(b.dataset.n) || 0; var dt = D.getElementById('vwDet'); if (dt) dt.innerHTML = detHtml((D.getElementById('vwLink') || {}).value); return; }
    if (k === 'jcopy') return jobCopy(b.dataset.id); if (k === 'jpdf') return jobPdf(b.dataset.id);
    if (k === 'jretry' || k === 'jstop' || k === 'jrm') return jobAct(k, b.dataset.id); if (k === 'lang') return translate(b.dataset.l);
    if (k === 'joinai') { if (W.StudioHelper) W.StudioHelper.connect().then(function (on) { if (on) load(); }); return; }
    if (k === 'any') return translate((D.getElementById('vwAny') || {}).value); if (k === 'orig') { SHOW = R; return paint(''); }
    if (k === 'fromvid') { if (W.StudioCreators && R) { b.disabled = true; W.StudioCreators.fromVideo(R.link).then(function () { b.disabled = false; }); } return; }
    if (k === 'copy') return copy(b.dataset.k, b);
    if (k === 'save' && SHOW) { var txt = [SHOW.transcript ? t('said') + ':\n' + SHOW.transcript : '', SHOW.onscreen ? t('screen') + ':\n' + SHOW.onscreen : '', SHOW.caption ? t('cap') + ':\n' + SHOW.caption : '', R.link].filter(Boolean).join('\n\n');
      StudioAcc.addDraft(txt); S.toast(t('saved')); }
  }
  function open() { R = null; SHOW = null; busy = false; OPEN = true; paint(''); load(); clearInterval(TICK); TICK = setInterval(tick, 1000); page().classList.add('on'); D.body.style.overflow = 'hidden'; setTimeout(function () { var i = D.getElementById('vwLink'); try { if (i) i.focus(); } catch (e) { } }, 60); }
  function mount(host, extra, o) {
    if (!host) return; var same = HOST === host; HOST = host; EXTRA = extra || null; OPT = o || {}; hostOn(host);
    if (OPT.link != null) { R = null; SHOW = null; }
    if (!same || !host.firstChild) { R = R || null; busy = false; paint(''); } else paintJobs();
    if (OPT.link) { var tl = D.getElementById('vwLink'); if (tl) tl.value = OPT.link; var dt0 = D.getElementById('vwDet'); if (dt0) dt0.innerHTML = detHtml(OPT.link); }
    OPEN = OPT.only !== 'save'; if (OPEN) { load(); clearInterval(TICK); TICK = setInterval(tick, 1000); }
    /* the card's job starts by itself when the link is one or more videos (a channel first asks Long videos or Shorts and how many) */
    if (OPT.auto && OPT.link) {
      var d = detect(OPT.link);
      if (OPT.only === 'save') { if (d.videos.length) setTimeout(function () { var g = host.querySelector('[data-vs="go"]'); if (g) g.click(); }, 0); }
      else if (d.videos.length && !d.lists.length && !busy && !STARTING) go();
    }
    if (!OPT.link) setTimeout(function () { var i = D.getElementById('vwLink'); try { if (i && HOST === host) i.focus(); } catch (e) { } }, 80);
  }
  function unmount() { if (!HOST) return; HOST = null; EXTRA = null; OPT = {}; OPEN = false; clearTimeout(POLL); clearInterval(TICK); }
  function close() { if (HOST) return; OPEN = false; clearTimeout(POLL); clearInterval(TICK); var el = D.getElementById('vwords'); if (el) el.classList.remove('on'); D.body.style.overflow = ''; }
  W.StudioWords = {open: open, close: close, mount: mount, detect: detect, unmount: unmount, repaint: paintJobs, copyData: copyData, pdfData: pdfData, host: function () { return HOST; }, jobIds: function () { return (JOBS || []).map(function (j) { return String(j.id); }); }, label: function () { return t('btn'); }, _T: T};
})(window, document);
