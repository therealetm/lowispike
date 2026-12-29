/* studio/ai-shelf.js (29 Dec 2026, evening): the AI videos on the Studio's front page.
   Emmanuel, 29 Dec 2026, after his assistant had sent the first video back: "we just made an AI video, which is like literally the
   highlight of this whole app, but it takes too many clicks to find it. It should be in the main page of the Creator Studio."
   What the person's assistant sent back (studio/connect.js jobList) stands on the front page as a row of upright pictures, the
   finished ones first; one tap plays it (studio/handoff.js). What still waits is a quiet tile at the end of the row.
   - The list is kept for the next visit (per person, on this phone) so the row is there at once; the server is asked when the page is
     seen, and again every 20 s only while something younger than three hours waits AND the page is on screen.
   - A finished video's picture is taken once from the video itself and kept (180 x 320, the newest 24): an iPhone draws no first
     frame by itself, which is why the first one was a black box.
   - "New" stays on a finished video until it was opened.
   Data and HTML only; the taps are home.js's (data-h aiJob / aiAll). Nothing here opens by itself. */
(function (W, D) {
  'use strict';
  var S = W.STUDIO; if (!S || W.StudioShelf) return;
  var I = {en: 0, de: 1, es: 2}[S.L] || 0, esc = S.esc, C = W.StudioConnectCore || {}, NAME = C.HELPER && C.HELPER.name || '';
  var T = {
    title: ['AI videos', 'KI-Videos', 'Vídeos con IA'], all: ['See all', 'Alle ansehen', 'Ver todos'],
    none: ['Your finished AI videos show up here.', 'Deine fertigen KI-Videos erscheinen hier.', 'Tus vídeos con IA terminados aparecen aquí.'],
    isNew: ['New', 'Neu', 'Nuevo'], wait: ['Waiting for {n}', 'Wartet auf {n}', 'Esperando a {n}'], work: ['{n} is on it', '{n} ist dran', '{n} está en ello'],
    play: ['Play: {t}', 'Abspielen: {t}', 'Reproducir: {t}'], open: ['Open: {t}', 'Öffnen: {t}', 'Abrir: {t}'], food: ['Cooking video', 'Kochvideo', 'Vídeo de cocina'], talk: ['Talking video', 'Sprechvideo', 'Vídeo hablando']
  };
  function t(k, o) { var s = T[k][I].replace('{n}', NAME); if (o) for (var q in o) s = s.replace('{' + q + '}', o[q]); return s; }
  var HOUR = 3600000, FRESH = 3 * HOUR, URL_OK = 50 * 60000, ROW = 8, PICS = 24;
  var JOBS = null, WHO = '', URLS = {}, LIS = [], AT = 0, BUSY = false, OFF = 0, WAITS = 0, FAILS = 0, timer = 0, taking = {};
  var PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>';
  function who() { try { var u = JSON.parse(W.localStorage.getItem('lowi.auth') || 'null'); u = u && u.user; return u && u.id && !u.is_anonymous ? String(u.id) : ''; } catch (e) { return ''; } }
  function get(k) { try { return JSON.parse(W.localStorage.getItem('lowi.studio.ai.' + k + '.v1') || 'null') || {}; } catch (e) { return {}; } }
  function put(k, v) { try { W.localStorage.setItem('lowi.studio.ai.' + k + '.v1', JSON.stringify(v)); } catch (e) { } }
  /* another person on this phone never sees the row of the one before */
  function mine() { var u = who(); if (u === WHO && JOBS) return; WHO = u; URLS = {}; AT = 0; WAITS = 0; FAILS = 0; OFF = 0; var l = u ? get('list') : {}; JOBS = u && l.u === u && Array.isArray(l.l) ? l.l : []; }
  function slim(j) {
    var fs = (j.files || []).filter(function (f) { return f && f.kind; }), v = fs.filter(function (f) { return f.kind === 'video'; })[0], p = fs.filter(function (f) { return f.kind === 'image'; })[0];
    return {id: String(j.id), kind: String(j.kind || ''), state: String(j.state || ''), title: String(j.title || '').slice(0, 120), at: String(j.created_at || ''), video: !!v, still: !!p};
  }
  function age(j) { var a = Date.now() - new Date(j.at).getTime(); return isFinite(a) ? a : FRESH; }
  function done(j) { return (j.state === 'ready' || j.state === 'posted') && (j.video || j.still); }
  function waits(j) { return j.state === 'queued' || j.state === 'working'; }
  /* finished first (newest first), then what waits */
  function list() {
    mine(); var by = function (a, b) { return a.at < b.at ? 1 : a.at > b.at ? -1 : 0; };
    return JOBS.filter(done).sort(by).concat(JOBS.filter(waits).sort(by));
  }
  function tell() { LIS.forEach(function (f) { try { f(); } catch (e) { } }); }
  /* the app keeps this page ready in a hidden frame: nothing is asked for a page nobody looks at */
  function seen() {
    if (D.hidden) return false;
    try { var fe = W.parent !== W ? W.frameElement : null; if (fe && fe.parentNode && fe.parentNode.classList.contains('rdsf-pre')) return false; } catch (e) { }
    return !!D.querySelector('.cs-ai');
  }
  function later(ms) { clearTimeout(timer); timer = setTimeout(function () { if (!seen()) return JOBS && JOBS.some(waits) || !AT ? later(3000) : undefined; load(true); }, ms); }
  /* it did not come: once more after 2, 6 and 20 seconds (right after the start the sign-in is not ready yet), then a minute's rest */
  function missed() { var s = [2000, 6000, 20000][FAILS++]; OFF = Date.now() + (s || 60000); if (s) later(s + 50); return false; }
  function load(force) {
    var CN = W.StudioConnect; mine(); if (!WHO || !CN || !CN.jobList) return Promise.resolve(false);
    if (BUSY || Date.now() < OFF || (!force && Date.now() - AT < 20000)) return Promise.resolve(false);
    if (!seen()) { later(1200); return Promise.resolve(false); }
    BUSY = true; var me = WHO;
    return CN.jobList().then(function (r) {
      BUSY = false; if (me !== who()) return false;
      /* the page is drawn before the app knows that this person may use the Studio: nothing was asked yet, so a moment later again */
      if (r && r.shut) { if (WAITS++ < 20) later(1500); return false; }
      WAITS = 0; if (!r || !r.ok) return missed();
      AT = Date.now(); FAILS = 0;
      var now = Date.now(); (r.jobs || []).forEach(function (j) {      /* an address works for an hour: the one in use stays until it is nearly over, so nothing reloads */
        var fs = (j.files || []).filter(function (f) { return f && f.url; }), v = fs.filter(function (f) { return f.kind === 'video'; })[0], p = fs.filter(function (f) { return f.kind === 'image'; })[0], o = URLS[j.id];
        if ((v || p) && (!o || now - o.at > URL_OK)) URLS[j.id] = {v: v ? v.url : '', p: p ? p.url : '', at: now};
      });
      JOBS = (r.jobs || []).filter(function (j) { return j && j.id; }).map(slim); put('list', {u: me, l: JOBS.slice(0, 60)});
      tell(); if (JOBS.some(function (j) { return waits(j) && age(j) < FRESH; })) later(20000);
      return true;
    }, function () { BUSY = false; return missed(); });
  }
  /* the picture of a finished video, once, from the video itself */
  function take(id) {
    var u = URLS[id]; if (!u || !u.v || taking[id] || get('pics')[id]) return; taking[id] = 1;
    var v = D.createElement('video'), over = false, end = setTimeout(stop, 15000);
    function stop() { if (over) return; over = true; clearTimeout(end); try { v.removeAttribute('src'); v.load(); v.remove(); } catch (e) { } }
    function snap() {
      if (over || !v.videoWidth) return;
      try {
        var c = D.createElement('canvas'), w = 180, h = 320, r = Math.max(w / v.videoWidth, h / v.videoHeight), x = v.videoWidth * r, y = v.videoHeight * r; c.width = w; c.height = h;
        c.getContext('2d').drawImage(v, (w - x) / 2, (h - y) / 2, x, y); var d = c.toDataURL('image/jpeg', .72);
        if (/^data:image\/jpeg/.test(d) && d.length > 900) { var all = get('pics'); all[id] = d; Object.keys(all).slice(0, -PICS).forEach(function (k) { delete all[k]; }); put('pics', all); stop(); return tell(); }
      } catch (e) { }
      stop();
    }
    v.crossOrigin = 'anonymous'; v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); v.preload = 'auto';
    v.style.cssText = 'position:fixed;left:-9px;top:0;width:2px;height:2px;opacity:.01;pointer-events:none';
    v.addEventListener('loadeddata', function () { try { v.currentTime = Math.min(.6, (v.duration || 2) / 3); } catch (e) { snap(); } });
    v.addEventListener('seeked', function () { setTimeout(snap, 60); }); v.addEventListener('error', stop);
    D.body.appendChild(v); v.src = u.v; try { v.load(); } catch (e) { }
  }
  function nameOf(j) { return j.title || t(j.kind === 'talk_video' ? 'talk' : 'food'); }
  function tile(j, pics, old) {
    var ok = done(j), u = URLS[j.id] || {}, img = pics[j.id] || u.p || '', nm = nameOf(j), inner;
    if (!ok) return '<button type="button" class="cs-ait is-wait" data-h="aiJob" data-id="' + esc(j.id) + '" aria-label="' + esc(t('open', {t: nm}) + ', ' + t(j.state === 'working' ? 'work' : 'wait')) + '"><span class="cs-aiw">' + (age(j) < FRESH ? '<span class="st-spin" aria-hidden="true"></span>' : '') + '<small>' + esc(t(j.state === 'working' ? 'work' : 'wait')) + '</small></span><b>' + esc(nm) + '</b></button>';
    if (img) inner = '<span class="cs-im" style="background-image:url(&quot;' + esc(img) + '&quot;)"></span>';
    else inner = u.v ? '<video class="cs-aiv" src="' + esc(u.v) + '#t=0.5" muted playsinline preload="metadata" tabindex="-1" aria-hidden="true"></video>' : '';
    if (!pics[j.id] && u.v) setTimeout(function () { take(j.id); }, 0);
    return '<button type="button" class="cs-ait" data-h="aiJob" data-id="' + esc(j.id) + '" aria-label="' + esc(t(j.video ? 'play' : 'open', {t: nm}) + (old[j.id] ? '' : ', ' + t('isNew'))) + '">' + inner + (j.video ? '<span class="cs-aip">' + PLAY + '</span>' : '') + (old[j.id] ? '' : '<i class="cs-ain">' + esc(t('isNew')) + '</i>') + '<b>' + esc(nm) + '</b></button>';
  }
  function tiles(l) { var pics = get('pics'), old = get('seen'); return l.map(function (j) { return tile(j, pics, old); }).join(''); }
  function html() {
    var l = list();
    return '<section class="cs-ai" aria-label="' + esc(t('title')) + '"><div class="cs-sec"><h2>' + esc(t('title')) + '</h2>' + (l.length > 2 ? '<button type="button" class="cs-all" data-h="aiAll">' + esc(t('all')) + ' <span>' + l.length + '</span> ›</button>' : '') + '</div>' +
      (l.length ? '<div class="cs-aish">' + tiles(l.slice(0, ROW)) + '</div>' : '<p class="cs-ai0">' + esc(t('none')) + '</p>') + '</section>';
  }
  function open(id) {
    var H = W.StudioHandoff, j = list().filter(function (x) { return x.id === id; })[0]; if (!H || !j) return false;
    if (done(j)) { var o = get('seen'); if (!o[id]) { o[id] = 1; put('seen', o); } }
    var back = function () { tell(); load(true); };
    H.open({job: id, ready: done(j), poster: get('pics')[id] || '', onClose: back, onGone: function () { JOBS = JOBS.filter(function (x) { return x.id !== id; }); back(); }}); return true;
  }
  /* every AI video on one page, three across like the clips */
  function page() {
    var P = W.StudioPages; if (!P) return false;
    P.push('aivids', {title: t('title'), cls: 'cs-fpg', html: '<div class="cs-aig">' + tiles(list()) + '</div>'}); return true;
  }
  function repage() { var P = W.StudioPages, el = P && P.get('aivids'), g = el && el.querySelector('.cs-aig'); if (!g) return; var h = tiles(list()); if (g.__k !== h) { g.__k = h; g.innerHTML = h || '<p class="cs-ai0">' + esc(t('none')) + '</p>'; } }
  LIS.push(repage);
  if (D.addEventListener) D.addEventListener('visibilitychange', function () { if (!D.hidden && AT) load(); });
  W.StudioShelf = {html: html, load: load, list: list, open: open, page: page, on: function (f) { if (typeof f === 'function') LIS.push(f); }, t: t, _T: T};
})(window, document);
