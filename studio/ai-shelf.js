/* studio/ai-shelf.js (29 Dec 2026, evening): the AI videos on the Studio's front page.
   Emmanuel, 29 Dec 2026, after his assistant had sent the first video back: "we just made an AI video, which is like literally the
   highlight of this whole app, but it takes too many clicks to find it. It should be in the main page of the Creator Studio."
   What the person's assistant sent back (studio/connect.js jobList) stands on the front page as a row of upright pictures, the
   finished ones first; one tap plays it (studio/handoff.js). What still waits is a quiet tile at the end of the row.
   - The list is kept for the next visit (per person, on this phone) so the row is there at once; the server is asked when the page is
     seen, and again every 20 s only while something younger than three hours waits AND the page is on screen.
   - A finished video's picture is taken once from the video itself and kept (240 x 427, the newest 16): an iPhone draws no first
     frame by itself, which is why the first one was a black box.
   - "New" stays on a finished video until it was opened.
   29 Dec 2026, night (preview first, then the OK): a preview that waits for "Approve" comes first and says so. A video that is being
   made shows its bar, the step and the running time on its tile (connect-core.js barOf), over the preview's own picture once there is
   one. The list says who is on its way, so video-ready.js knows when to ask.
   Data and HTML only; the taps are home.js's (data-h aiJob / aiAll). Nothing here opens by itself. */
(function (W, D) {
  'use strict';
  var S = W.STUDIO; if (!S || W.StudioShelf) return;
  var I = {en: 0, de: 1, es: 2}[S.L] || 0, esc = S.esc, C = W.StudioConnectCore || {}, NAME = C.HELPER && C.HELPER.name || '';
  var T = {
    title: ['AI videos', 'KI-Videos', 'Vídeos con IA'], all: ['See all', 'Alle ansehen', 'Ver todos'],
    none: ['Your finished AI videos show up here.', 'Deine fertigen KI-Videos erscheinen hier.', 'Tus vídeos con IA terminados aparecen aquí.'],
    isNew: ['New', 'Neu', 'Nuevo'], more: ['New video', 'Neues Video', 'Nuevo vídeo'], ok: ['Preview', 'Vorschau', 'Vista previa'], okA: ['Watch and approve', 'Ansehen und freigeben', 'Mirar y aprobar'], wait: ['Not sent to {n} yet', 'Noch nicht bei {n}', 'Aún sin enviar a {n}'], tell: ['Tell {n} yes', 'Sag {n} Ja', 'Dile que sí a {n}'],
    play: ['Play: {t}', 'Abspielen: {t}', 'Reproducir: {t}'], open: ['Open: {t}', 'Öffnen: {t}', 'Abrir: {t}'], food: ['Cooking video', 'Kochvideo', 'Vídeo de cocina'], talk: ['Talking video', 'Sprechvideo', 'Vídeo hablando']
  };
  function t(k, o) { var s = T[k][I].replace('{n}', NAME); if (o) for (var q in o) s = s.replace('{' + q + '}', o[q]); return s; }
  var HOUR = 3600000, FRESH = 3 * HOUR, URL_OK = 50 * 60000, ROW = 3, PICS = 16, PK = 'pics3';   /* pics3 (31 Dec 2026): never a dark frame (a video that fades in had a black picture); the old ones are not used any more */
  var JOBS = null, WHO = '', URLS = {}, LIS = [], AT = 0, BUSY = false, OFF = 0, EXP = null, SKEW = 0, AL = false, LINE = null, USED = null, WAITS = 0, FAILS = 0, timer = 0, taking = {};
  var PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>';
  function who() { try { var u = JSON.parse(W.localStorage.getItem('lowi.auth') || 'null'); u = u && u.user; return u && u.id && !u.is_anonymous ? String(u.id) : ''; } catch (e) { return ''; } }
  function get(k) { var o = null; try { o = JSON.parse(W.localStorage.getItem('lowi.studio.ai.' + k + '.v1') || 'null'); } catch (e) { } return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; }
  function put(k, v) { try { W.localStorage.setItem('lowi.studio.ai.' + k + '.v1', JSON.stringify(v)); } catch (e) { } }
  /* another person on this phone never sees the row of the one before */
  try { ['pics', 'pics2'].forEach(function (k) { W.localStorage.removeItem('lowi.studio.ai.' + k + '.v1'); }); } catch (e) { }
  function mine() { var u = who(); if (u === WHO && JOBS) return; WHO = u; URLS = {}; AT = 0; WAITS = 0; FAILS = 0; OFF = 0; var l = u ? get('list') : {}; JOBS = u && l.u === u && Array.isArray(l.l) ? l.l : []; }
  /* the finished video before its preview */
  function film(fs) { var l = fs.filter(function (f) { return f.kind === 'video'; }); return l.filter(function (f) { return f.of === 'official'; })[0] || l[0]; }
  function slim(j) {
    var fs = (j.files || []).filter(function (f) { return f && f.kind; }), v = film(fs), p = fs.filter(function (f) { return f.kind === 'image'; })[0];
    return {xz: !!C.axZoom && C.axZoom(j), xm: ((((j.reports || {}).preview || {}).ax) || {}).minutes || 0 /* an overnight render: its minutes */, lk: C.reviewOf && C.reviewOf(j) || null /* Retry was tapped */, ed: C.editOf && C.editOf(j) || null /* Edit was tapped */, ee: C.editedOf && (C.editedOf(j) || {}).at || '' /* a cut is here */, pv: j.preview_at || '', sn: j.reports && j.reports.sent || '' /* told by the person */, c: C.bornOf ? C.bornOf(j) : j.created_at /* a preview that is made again starts its own clock */, s: j.started_at || null, a: j.approved_at || null, o: j.official_started_at || null, n: j.seen_at || null, p: j.progress && j.progress.stage ? j.progress : null, r: j.reports && j.reports.redo && +j.reports.redo.n || 0 /* 30 Dec 2026: sent back this many times */, id: String(j.id), kind: String(j.kind || ''), state: String(j.state || ''), title: String(j.title || '').slice(0, 120), at: String(j.created_at || ''), video: !!v, still: !!p, off: !!(v && v.of === 'official')};
  }
  function keep() { put('list', {u: WHO, l: JOBS.slice(0, 60), al: AL}); }
  /* just sent to the assistant: the tile is there before the server is asked again */
  function sent(j) { mine(); if (!WHO || !j || !j.id) return; JOBS = [slim({id: j.id, kind: j.kind, state: 'queued', title: j.title, created_at: new Date().toISOString()})].concat(JOBS.filter(function (x) { return x.id !== j.id; })); keep(); tell(); }
  /* sent back to be made again: it is new once more when it comes */
  function again(id) { var o = get('seen'); if (o[id]) { delete o[id]; put('seen', o); } }
  /* sent back in the assistant's chat (31 Dec 2026, night): the note "your video is ready" may come once more too */
  function fresh(was, is) { is.forEach(function (j) { if (j.ee && was.some(function (x) { return x.id === j.id && x.ee !== j.ee; })) again(j.id); if (j.state !== 'approved' || !j.r || !was.some(function (x) { return x.id === j.id && x.state === 'official_ready'; })) return; again(j.id); try { var k = 'lowi.studio.ai.told.v1', o = JSON.parse(localStorage.getItem(k) || 'null'); if (o && o[j.id + ':official']) { delete o[j.id + ':official']; localStorage.setItem(k, JSON.stringify(o)); } } catch (e) { } }); }
  function age(j) { var a = Date.now() - new Date(j.at).getTime(); return isFinite(a) ? a : FRESH; }
  function done(j) { return (C.DONE_STATES || ['ready', 'posted']).indexOf(j.state) >= 0 && (j.video || j.still); }
  function asks(j) { return j.state === 'preview_ready' && j.video; }
  function waits(j) { return j.state === 'queued' || j.state === 'working' || j.state === 'approved'; }
  function barOf(j) { return C.barOf ? C.barOf({kind: j.kind, minutes: j.xm, zoom: j.xz, sent: j.sn, state: j.state, created_at: j.c || j.at, started_at: j.s, approved_at: j.a, official_started_at: j.o, seen_at: j.n, progress: j.p}, Date.now() + SKEW, EXP) : null; }
  /* what needs the person's OK first, then what is being made right now, then the finished ones, then what waits */
  function list() {
    mine(); var by = function (a, b) { return a.at < b.at ? 1 : a.at > b.at ? -1 : 0; };
    var on = function (j) { var b = waits(j) && barOf(j); return !!(b && b.on); };
    return JOBS.filter(asks).sort(by).concat(JOBS.filter(on).sort(by), JOBS.filter(done).sort(by), JOBS.filter(function (j) { return waits(j) && !on(j); }).sort(by));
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
  /* the first picture of the video, also while it is being made; never the card with the writing on it (source-card.png) or the collage */
  function firstPic(fs) { return fs.filter(function (f) { return f.kind === 'image' && !/^(source-card|collage)/.test(f.name || ''); }).sort(function (a, b) { return C.picRank(a.name) - C.picRank(b.name); })[0]; }
  /* an answer of the server, whoever asked for it (the hand-off page asks every few seconds): the row follows at once */
  function took(r) {
    mine(); if (!r || !r.ok || !WHO || r.took) return; r.took = true;
    AT = Date.now(); FAILS = 0;
    var now = Date.now(); (r.jobs || []).forEach(function (j) {      /* an address works for an hour: the one in use stays until it is nearly over, so nothing reloads */
      var fs = (j.files || []).filter(function (f) { return f && f.url; }), v = film(fs), p = firstPic(fs), o = URLS[j.id], k = v ? (v.path || v.name || '') + (j.official_at ? '|' + j.official_at : '') : '';
      if ((v || p) && (!o || o.k !== k || !!p !== !!o.p || now - o.at > URL_OK)) URLS[j.id] = {k: k, v: v ? v.url : '', p: p ? p.url : '', at: now};
    });
    var d = Date.parse(r.now || '') - now; SKEW = isFinite(d) && Math.abs(d) > 3000 ? d : 0; EXP = r.expect || EXP; AL = r.always === true; LINE = r.line || null; if (C.usedOf && 'hour' in r) USED = {jobs: (r.jobs || []).map(function (j) { var p = (j.reports || {}).preview || {}; return {id: j.id, preview_at: j.preview_at, official_at: j.official_at, reports: {preview: {images: +p.images || (j.files || []).filter(function (f) { return f && f.kind === 'image' && /^still-\d/.test(f.name || ''); }).length}, clips: (j.reports || {}).clips}}; }), hour: r.hour || null}; else USED = null;
    if (W.LowiInvite && W.LowiInvite.usedBy) W.LowiInvite.usedBy(r.jobs);
    fresh(JOBS || [], JOBS = (r.jobs || []).filter(function (j) { return j && j.id; }).map(slim)); keep();
    tell(); if (JOBS.some(function (j) { return waits(j) && age(j) < FRESH || (j.o && waits(j)); })) later(JOBS.some(function (j) { var b = barOf(j); return b && b.on; }) ? 10000 : 20000);
  }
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
      took(r); return true;
    }, function () { BUSY = false; return missed(); });
  }
  /* the picture of a video, once, from the video itself.
     29 Dec 2026, night (Emmanuel, with a screenshot of this row: "the other video says something I can't even read, that's weird"): the
     picture was one frame near the start, with the words burnt into the video half typed ("Once my"). Five places are looked at now: the
     first one without words is taken; if every one has words, the picture is cut to the biggest part that has none. */
  function pk(j) { return j.id + (j.off ? '-o' + (j.r || '') : ''); }      /* the finished video gets its own picture, not the preview's */
  var AT5 = [.1, .3, .5, .7, .88], TW = 240, TH = 427;
  /* rows with written words: many jumps between white and dark next to each other (a plate or a window has two or three a row) */
  function wordRows(d, w, h) {
    var hit = [], out = [], x, y, i, n, l = function (p) { return .3 * d[p] + .59 * d[p + 1] + .11 * d[p + 2]; };
    for (y = 0; y < h; y++) { n = 0; for (x = 2; x < w - 2; x++) { i = (y * w + x) * 4; if (l(i) > 205 && (l(i - 8) < 100 || l(i + 8) < 100)) { n++; x += 1; } } hit[y] = n >= 6 ? 1 : 0; }
    for (y = 0; y < h; y++) { n = 0; for (i = -3; i <= 3; i++) n += hit[y + i] || 0; out[y] = n >= 3; }
    return out;
  }
  /* the longest part from top to bottom without words: {y, h} */
  function freeBand(rows) { var best = {y: 0, h: 0}, y0 = 0, y; for (y = 0; y <= rows.length; y++) if (y === rows.length || rows[y]) { if (y - y0 > best.h) best = {y: y0, h: y - y0}; y0 = y + 1; } return best; }
  /* the tops and tails of letters reach a little further than the rows found: that much less at a side where words are */
  function clear(b, h) { var m = Math.round(h * .03), top = b.y > 0 ? m : 0, end = b.y + b.h < h ? m : 0; return {y: b.y + top, h: Math.max(0, b.h - top - end)}; }
  /* the cut in a w x h picture: the whole picture without words, an upright part of 9:16 beside them, or the whole one if too little is left */
  function cutOf(band, w, h) { if (band.h >= h * .97 || band.h < h * .42) return {x: 0, y: 0, w: w, h: h}; var cw = Math.min(w, band.h * 9 / 16); return {x: (w - cw) / 2, y: band.y, w: cw, h: band.h}; }
  /* a frame that is nearly black: a fade-in, or the phone drew nothing yet */
  function dark(d) { var s = 0, n = 0, i; for (i = 0; i < d.length; i += 1600) { s += .3 * d[i] + .59 * d[i + 1] + .11 * d[i + 2]; n++; } return s / n < 20; }
  function take(j) {
    var id = pk(j), u = URLS[j.id]; if (!u || !u.v || taking[id] || get(PK)[id]) return; taking[id] = 1;
    var v = D.createElement('video'), over = false, best = null, n = 0, end = setTimeout(stop, 25000);
    function stop() {
      if (over) return; over = true; clearTimeout(end); try { v.removeAttribute('src'); v.load(); v.remove(); } catch (e) { }
      if (!best) return;
      try {
        var c = D.createElement('canvas'), q = cutOf(best.band, best.c.width, best.c.height); c.width = TW; c.height = TH; var g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(best.c, q.x, q.y, q.w, q.h, 0, 0, TW, TH);
        var d = c.toDataURL('image/jpeg', .74); if (!/^data:image\/jpeg/.test(d) || d.length < 900) return;
        var all = get(PK); all[id] = d; Object.keys(all).slice(0, -PICS).forEach(function (k) { delete all[k]; }); put(PK, all); tell();
      } catch (e) { }
    }
    function snap() {
      if (over || !v.videoWidth) return;
      try {
        var c = D.createElement('canvas'), w = 360, h = 640, r = Math.max(w / v.videoWidth, h / v.videoHeight), x = v.videoWidth * r, y = v.videoHeight * r, s = D.createElement('canvas'); c.width = w; c.height = h; s.width = 180; s.height = 320;
        c.getContext('2d').drawImage(v, (w - x) / 2, (h - y) / 2, x, y); var g = s.getContext('2d'); g.drawImage(c, 0, 0, 180, 320);
        var px = g.getImageData(0, 0, 180, 320).data; if (dark(px)) { if (++n < AT5.length) v.currentTime = Math.max(.1, (v.duration || 2) * AT5[n]); else stop(); return; }
        var b = freeBand(wordRows(px, 180, 320)); b = clear({y: b.y * 2, h: b.h * 2}, 640);
        if (!best || b.h > best.band.h) best = {c: c, band: b};
        if (b.h < h * .97 && ++n < AT5.length) { v.currentTime = Math.max(.1, (v.duration || 2) * AT5[n]); return; }
      } catch (e) { }
      stop();
    }
    v.crossOrigin = 'anonymous'; v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); v.preload = 'auto';
    v.style.cssText = 'position:fixed;left:-9px;top:0;width:2px;height:2px;opacity:.01;pointer-events:none';
    v.addEventListener('loadeddata', function () { if (v.__go) return; v.__go = 1; try { v.currentTime = Math.max(.1, (v.duration || 2) * AT5[0]); } catch (e) { snap(); } });
    v.addEventListener('seeked', function () { setTimeout(snap, 60); }); v.addEventListener('error', stop);
    D.body.appendChild(v); v.src = u.v; try { v.load(); var pl = v.play(); if (pl && pl.then) pl.then(function () { v.pause(); }, function () { }); } catch (e) { }   /* an iPhone loads nothing before it plays: silent, out of sight, stopped at once */
  }
  /* a title as a person would write it: no "[", no "Hook:", no quotes left open ("[My parents raised a" -> "My parents raised a") */
  function tidy(s) {
    var a = String(s || ''), cut = a.replace(/^\s*(?:[\[({<][^\])}>]{0,24}[\])}>]\s*[:–-]?\s*)+/, ''); if (cut.trim().length >= 3) a = cut;
    return a.replace(/[\[\]{}<>*_#`|]+/g, ' ').replace(/\s+/g, ' ').replace(/^(?:hook|title|titel|título|scene \d+|szene \d+)\s*[:–-]\s*/i, '').replace(/^[\s"'“”„«»‘’:;.,–—-]+/, '').replace(/[\s"“„«»:;,–—-]+$/, '').trim();
  }
  function nameOf(j) { return tidy(j.title) || (j.kind === 'axiom_video' && W.StudioAxiom ? W.StudioAxiom.title() : t(j.kind === 'talk_video' ? 'talk' : 'food')); }
  function tile(j, pics, old) {
    var ask = asks(j), ok = done(j) || ask, u = URLS[j.id] || {}, img = pics[pk(j)] || pics[j.id] || u.p || '', nm = nameOf(j), inner, b = ok ? null : barOf(j), stop = !!(b && b.on && (b.stopped || b.wait || b.silent));
    /* being made: the picture of the preview if there is one, the bar, the step and the running time */
    /* 29 Dec 2026 (evening): nothing heard for ten minutes: it says so instead of the step, so nobody waits an hour for something that hangs */
    /* 30 Dec 2026: it stopped, by its own word or without one: it says so and no clock runs. Before: "Takes longer than usual" beside a running clock. */
    var ns = b && b.on ? C.newsOf(b, C.langOf(S.L), Date.now() + SKEW) : null, says = ns ? ns.head + (ns.sub ? ' · ' + ns.sub : '') : '';
    /* 30 Dec 2026 (night): while it works, the card also says when its last word came ("…, last word 2 min ago") */
    if (b && b.on) return '<button type="button" class="cs-ait is-making' + (stop && !b.wait ? ' is-slow' : '') + '" data-h="aiJob" data-id="' + esc(j.id) + '" aria-label="' + esc(t('open', {t: nm}) + ', ' + says) + '">' + (img ? '<span class="cs-im" style="background-image:url(&quot;' + esc(img) + '&quot;)"></span>' : '') +
      '<span class="cs-aim"><small>' + esc(says) + '</small>' + (stop ? '' : '<span class="cs-aib"><i style="width:' + b.pct + '%"></i></span>') + '</span><b>' + esc(nm) + '</b></button>';
    /* opened four minutes ago and nothing since: nobody is on it */
    var idle = !!(b && b.opened), wt = t(j.state === 'approved' ? 'tell' : 'wait');   /* 31 Dec 2026: nothing is "waited for" here: the person has not told it yet */
    if (!ok) return '<button type="button" class="cs-ait is-wait' + (idle ? ' is-slow' : '') + '" data-h="aiJob" data-id="' + esc(j.id) + '" aria-label="' + esc(t('open', {t: nm}) + ', ' + wt) + '"><span class="cs-aiw">' + '<small>' + esc(wt) + '</small></span><b>' + esc(nm) + '</b></button>';
    if (img) inner = '<span class="cs-im" style="background-image:url(&quot;' + esc(img) + '&quot;)"></span>';
    else inner = '<span class="cs-im is-none"></span>';      /* 31 Dec 2026: no picture yet: a plain coloured tile, never the video itself (an iPhone draws it black) */
    if (!pics[pk(j)] && u.v) setTimeout(function () { take(j); }, 0);
    return '<button type="button" class="cs-ait" data-h="aiJob" data-id="' + esc(j.id) + '" aria-label="' + esc(t(j.video ? 'play' : 'open', {t: nm}) + (ask ? ', ' + t('okA') : old[j.id] ? '' : ', ' + t('isNew'))) + '">' + inner + (j.video ? '<span class="cs-aip">' + PLAY + '</span>' : '') + (ask ? '<i class="cs-ain is-ask">' + esc(t('ok')) + '</i>' : old[j.id] ? '' : '<i class="cs-ain">' + esc(t('isNew')) + '</i>') + (ask ? '<span class="cs-ait2"><b>' + esc(nm) + '</b><small>' + esc(t('okA')) + '</small></span>' : '<b>' + esc(nm) + '</b>') + '</button>';
  }
  function tiles(l) { var pics = get(PK), old = get('seen'); return l.map(function (j) { return tile(j, pics, old); }).join(''); }
  /* 29 Dec 2026, night (the bento box, ../bento.css): a row is always full. Three videos across; with one or two the last place is the
     door to the next one. The rest is one tap away under "See all" (before: eight in a strip that ran out of the box) */
  function plus(wide) { return W.StudioRemix && W.StudioRemix.open ? '<button type="button" class="cs-ait cs-aiplus' + (wide ? ' w' + wide : '') + '" data-h="remix"><span class="bx-i" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></span><b>' + esc(t('more')) + '</b></button>' : ''; }
  function html() {
    /* 31 Dec 2026 (late): what is being made or needs the person stands in the report on top, once; this row is what can be watched, and what the report no longer names */
    var l = list(), up = {}; liveOf().forEach(function (x) { if (x.s.k !== 'done') up[x.j.id] = 1; }); var fr = l.filter(function (j) { return !up[j.id]; }), n = Math.min(fr.length, ROW); if (!n) return '<section class="cs-ai is-0" hidden></section>';   /* 31 Dec 2026: an empty box says nothing */
    return '<section class="cs-ai bx-k-violet" aria-label="' + esc(t('title')) + '"><div class="bx-h cs-sec"><h2>' + esc(t('title')) + '</h2>' + (l.length > n ? '<button type="button" class="cs-all" data-h="aiAll">' + esc(t('all')) + ' <span>' + l.length + '</span> ›</button>' : '') + '</div>' +
      '<div class="bx-g cs-aish n' + n + '">' + tiles(fr.slice(0, ROW)) + '</div></section>';
  }
  function open(id) {
    var H = W.StudioHandoff, j = list().filter(function (x) { return x.id === id; })[0]; if (!H || !id) return false;
    j = j || {id: id, state: ''};      /* from a note (video-ready.js): this phone may not know the video yet */
    if (done(j)) { var o = get('seen'); if (!o[id]) { o[id] = 1; put('seen', o); } }
    var back = function () { tell(); load(true); };
    H.open({job: id, ready: done(j) || !!asks(j), poster: get(PK)[pk(j)] || '', onClose: back, onGone: function () { JOBS = JOBS.filter(function (x) { return x.id !== id; }); back(); }}); return true;
  }
  /* ---------- "Your next step" (31 Dec 2026, Emmanuel: "There isn't a clear list of things that you should be doing and going through") ----------
     The one thing to do now, on top of the Studio, with the four steps of every video. One card, never a list: what needs the person first.
     Something nobody touched for four days is not nagged about any more; it stays in the row below. */
  function nextOf() { return liveOf()[0] || null; }
  /* everything that is going on, what needs the person first */
  function liveOf() {
    var old = get('seen'), out = [], rank = {look: 0, stop: 1, retry: 2, edit: 2, tell: 2, give: 3, done: 4, make: 5};
    mine(); JOBS.slice().sort(function (a, b) { return a.at < b.at ? 1 : a.at > b.at ? -1 : 0; }).forEach(function (j) {
      var s = C.stepOf ? C.stepOf({look: j.lk, edit: j.ed, sent: j.sn, state: j.state, created_at: j.c || j.at, started_at: j.s, approved_at: j.a, official_started_at: j.o, seen_at: j.n, progress: j.p}, Date.now() + SKEW, EXP) : null;
      if (!s || s.k === 'done' && (old[j.id] || !done(j)) || s.k === 'look' && !j.video) return; if (s.k !== 'make' && s.k !== 'retry' && s.k !== 'edit' && age(j) > 96 * HOUR) return;
      out.push({j: j, s: s});
    });
    return out.map(function (x, i) { return [x, i]; }).sort(function (a, b) { var r = function (x) { return x.s.k === 'edit' && !x.s.mine ? 5 : rank[x.s.k]; }; return r(a[0]) - r(b[0]) || a[1] - b[1]; }).map(function (x) { return x[0]; });
  }
  function nextHTML() {
    var x = nextOf(); if (!x) return ''; var j = x.j, s = x.s, L0 = C.langOf(S.L), w = function (k, o) { o = o || {}; o.n = NAME; return C.t(k, L0, o); }, pics = get(PK), img = pics[pk(j)] || pics[j.id] || (URLS[j.id] || {}).p || '', b = s.k === 'make' || s.k === 'stop' ? barOf(j) : null, en = s.k === 'edit' ? C.editNews(j.ed, L0, Date.now() + SKEW) : null, off = !!b && (b.wait || b.silent || b.stopped), bar = '', i;
    for (i = 1; i <= 4; i++) bar += '<i class="' + (i < s.n ? 'is-was' : i === s.n ? 'is-now' : '') + '"></i>';
    return '<section class="bx-t cs-next bx-k-teal' + (s.mine ? '' : ' is-calm') + '" data-v="' + esc(j.id) + '" aria-label="' + esc(w(s.mine ? 'nxT' : 'nxOff')) + '"><small class="cs-nx0">' + esc(w(s.mine ? 'nxT' : 'nxOff')) + '</small><div class="cs-nx1">' + (img ? '<span class="cs-nxp" style="background-image:url(&quot;' + esc(img) + '&quot;)"></span>' : '') +
      '<div><h2>' + esc(en ? en.head : b && s.k === 'make' ? w(C.headOf(b), {m: C.GEN}) : off ? w(C.headOf(b), {m: C.GEN}) : w('nx_' + s.k)) + '</h2><p>' + esc(en ? en.sub : !b || s.k === 'stop' ? w('nxS_' + s.k) : !off ? C.newsOf(b, L0, Date.now() + SKEW).sub || w('nx_make') : b.wait && b.back ? '\u0001' : b.wait ? w('gnWN') : b.told ? C.toldSay(b, L0, Date.now() + SKEW) : w('pgLast', {t: C.hmOf(b.last, L0)})).replace('\u0001', function () { return esc(w(b.cap === 'week' ? 'tkTill' : 'tkTillH')) + ' <b>' + C.timerHTML(b.back, true) + '</b>'; }) + '</p><p class="cs-nxn">' + esc(nameOf(j)) + '</p></div></div>' +
      (b && !off ? '<div class="cs-nxb"><span class="cs-aib" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + b.pct + '"><i style="width:' + b.pct + '%"></i></span><b>' + b.pct + ' %</b></div>' : '') + '<div class="ho-path"><span aria-hidden="true">' + bar + '</span><small>' + esc(w('paN', {a: s.n}) + ': ' + (b && b.told ? w('st_told') : b && s.k === 'make' ? w('paM' + s.n) : b ? w(C.headOf(b), {m: C.GEN}) : w('pa' + s.n))) + '</small></div>' +
      '<button type="button" class="bx-btn" data-h="aiJob" data-id="' + esc(j.id) + '">' + esc(w(s.k === 'make' || en && !s.mine ? 'pgLook' : s.k === 'look' || s.k === 'done' ? 'nxB_look' : 'nxB_do')) + '</button></section>';
  }
  /* ---------- the report under it (31 Dec 2026, late, Emmanuel: "There should be an overview of everything that's happening in the backend,
     like a status report") ---------- every other video with its step, how much is done, the time left or the last word; the texts that are
     being written; then the assistant's last word and the seconds of the week. One line each, a tap opens it. Only what is known. */
  var RLIM = 5, FILM = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="3.500" width="12" height="17" rx="3"/><path d="M10.500 9.500v5l4-2.500z"/></svg>';
  function rowHTML(x, pics, w, L0) {
    var j = x.j, s = x.s, b = barOf(j), on = !!(b && b.on), img = pics[pk(j)] || pics[j.id] || (URLS[j.id] || {}).p || '', off = on && (b.wait || b.silent || b.stopped), ns = on ? C.newsOf(b, L0, Date.now() + SKEW) : {head: w('nx_' + s.k), sub: w(s.k === 'done' ? 'nxS_done' : 'pa' + s.n)}, nm = nameOf(j);
    if (s.k === 'edit') ns = C.editNews(j.ed, L0, Date.now() + SKEW); else if (!on && s.k !== 'done') ns.sub = w('paN', {a: s.n});
    return '<button type="button" class="cs-nwr" data-h="aiJob" data-id="' + esc(j.id) + '"><span class="cs-nwp"' + (img ? ' style="background-image:url(&quot;' + esc(img) + '&quot;)">' : '>' + FILM) + '</span><span class="cs-nwx"><small class="cs-nwn"><span>' + esc(nm) + '</span>' + (s.mine ? '<em>' + esc(w('nwYou')) + '</em>' : '') + '</small><b>' + esc(ns.head) + '</b>' + (ns.sub ? '<small>' + esc(ns.sub) + '</small>' : '') + (on && !off ? '<span class="cs-aib"><i style="width:' + b.pct + '%"></i></span>' : '') + '</span>' + '<i class="cs-nwg" aria-hidden="true">›</i></button>';
  }
  function asksOf() { var H = W.StudioHelper; return H && H.list ? H.list() : []; }
  /* ---------- what was used (31 Dec 2026, late, Emmanuel: "my hourly thingy got reset, but I'm not ... seeing that it got a reset ... I want
     everything to be tracked, like a status bar") ---------- the clips of this hour, the seconds of the week, the last 24 hours. A tap: how it adds up. */
  /* 1 Jan 2027 (Emmanuel: "so a normal adult understands it in 5 seconds"): how much you get, how much is left, what it buys. Free and Power
     each show only their own numbers; Power has no number of seconds, because the assistant names none. */
  function usedHTML(w, L0, f, page) {
    var P = W.StudioPlan, known = !!(P && P.known && P.known()), p = known ? P.get() : null, pro = !!(p && p.more), at = Date.now() + SKEW, mine = USED ? USED.jobs.filter(function (j) { return !p || !p.others || p.others.indexOf(String(j.id)) < 0; }) : [], o = '', hr = '', hm = function (x) { return C.hmOf(x, L0, at); }, h, u, nb;
    if (!USED && !known && (!page || !f.length)) return '';
    var line = function (name, val, pct, note, cls) { return '<span class="cs-usr' + (cls ? ' ' + cls : '') + '"><span><b>' + esc(name) + '</b><b>' + esc(val) + '</b></span>' + (pct == null ? '' : '<span class="cs-aib"><i style="width:' + Math.min(100, Math.round(pct)) + '%"></i></span>') + (note ? '<small>' + esc(note) + '</small>' : '') + '</span>'; };
    if (USED) { u = C.usedOf(mine, USED.hour, at, p && p.clips); h = u.hour; hr = line(w('usH'), pro ? w('usHn', {d: h.n, a: h.max}) : String(h.wait ? C.usedOf(mine, null, at, p && p.clips).hour.n : h.n), pro ? h.n / h.max * 100 : null, h.wait ? w('usWait', {t: hm(h.back)}) : h.free ? w('usFree', {t: hm(h.free)}) : !pro ? '' : h.back ? w('usNext', {t: hm(h.back)}) : w('usAll'), h.wait ? 'is-full' : h.free ? 'is-free' : ''); }
    /* 1 Jan 2027, later: the last seven days; no bar, because nobody publishes how big that week is */
    var sv = p && p.seven, fl = p && p.full, wk = sv || fl ? line(w('wkH'), !sv ? '' : pro ? w(sv.n === 1 ? 'wkN1' : 'wkN', {c: sv.n, s: sv.sec}) : w('usClips') + ': ' + sv.n, null, !fl ? '' : fl.back ? w('wkFull', {t: hm(fl.back / 1000)}) : w('wkFull0'), fl ? 'is-full' : '') : '';
    if (sv && sv.out) wk += '<small>' + esc(w('wkOut', {c: sv.out})) + '</small>';      /* 1 Jan 2027, night: reported from other chats */
    if (pro) {
      o = hr + wk;      /* the numbers first, what they mean under them */
      if (u) o += '<span class="cs-usd"><small>' + esc(w('usD')) + '</small><span>' + [['clips', 'usClips'], ['prev', 'usPrev'], ['done', 'usDone'], ['pics', 'usPics']].map(function (k) { return '<span><b>' + u.day[k[0]] + '</b><small>' + esc(w(k[1])) + '</small></span>'; }).join('') + '</span></span>';
      o += '<small>' + esc(w('vsP', {x: C.GEN, a: C.HOUR, k: C.WEEKS})) + '</small><small>' + esc(w('wkP')) + '</small>';
    } else {
      nb = function (x) { return x.replace(/(\d) /g, '$1\u00a0'); }; o = '<p class="cs-vs1"><b>' + esc(nb(w('vs1'))) + '</b> ' + esc(nb(w('vs2'))) + '</p>';   /* a number keeps its unit on its line */
      if (p) { var d = Math.min(p.used, p.week); o += '<div class="cs-usr cs-vsl' + (p.left <= 0 ? ' is-full' : '') + '"><span class="cs-aib"><i style="width:' + Math.round(d / p.week * 100) + '%"></i></span><b>' + esc(nb(w('vsUse', {u: d, l: p.left}))) + '</b></div>'; }
      o += '<div class="cs-vsq"><b>' + esc(w('vsQ')) + '</b><ul>' + ['vsa', 'vsb', 'vsc', 'vsd'].map(function (k) { return '<li><b>' + esc(w(k)) + '</b> <small>(' + esc(w(k + 'W')) + ')</small><span>' + esc(w(k + 'S')) + '</span></li>'; }).join('') + '</ul></div><p class="cs-vst">' + esc(w('vsTip')) + '</p>' + hr + wk + '<small>' + esc(w('wkEst')) + '</small>';
    }
    /* 1 Jan 2027, late (Emmanuel: "this page is overwhelming because of the text ... The focus should be on a timer"): on the front page one big
       thing: the time that is left, or that they can start. Every number and every sentence above is one tap away under "Read more". */
    var r = C.roomOf(p, h), big = r.k === 'go' ? '<b class="cs-tkgo">' + esc(w('tkGo')) + '</b>' : r.at ? C.timerHTML(r.at) : '', say = r.k === 'go' ? h && h.free ? w('usFree', {t: hm(h.free)}) : p && !pro ? w('tkLeft', {l: p.left}) : w('tkGoS') : !r.at ? w('tkNo') : w(r.k === 'week' ? 'tkTill' : r.k === 'sec' ? 'tkTillS' : 'tkTillH');
    if (page) return (r.k === 'go' ? '' : '<div class="cs-tk is-' + r.k + '"><small>' + esc(say) + '</small>' + big + (W.StudioAxiom && W.StudioAxiom.on() ? '<small>' + esc(w('tkCode')) + '</small>' : '') + '</div>') + o + (f.length ? '<small>' + esc(f.join(' · ')) + '</small>' : '');
    return '<section class="bx-t bx-low cs-used cs-tkb is-' + r.k + (h && h.free ? ' is-free' : '') + '"><div class="cs-tkh"><strong>' + esc(w(r.k === 'week' ? 'tkW' : r.k === 'hour' ? 'tkH' : r.k === 'sec' ? 'tkS' : 'usT')) + '</strong>' + (P && P.pickHTML ? P.pickHTML() : '') + '</div><div class="cs-tkr">' + (r.k === 'go' ? '<div class="cs-tk is-go">' + big + '<small>' + esc(say) + '</small></div>' : '<small>' + esc(say) + '</small>') + '<button type="button" class="cs-nwm cs-tkm" data-h="plan">' + esc(w('vsMore')) + ' ›</button></div>' + (r.k !== 'go' && big ? '<div class="cs-tk is-' + r.k + '">' + big + '</div>' : '') + '</section>';
  }
  function nowHTML() {
    var l = liveOf(), L0 = C.langOf ? C.langOf(S.L) : 'en', w = function (k, o) { o = o || {}; o.n = NAME; return C.t(k, L0, o); }, q = WHO ? asksOf() : [], rest = l.slice(1), run = function (x) { var b = barOf(x.j); return !b || !b.on ? 2 : b.wait || b.silent || b.stopped ? 1 : 0; };
    rest = [0, 1, 2].reduce(function (a, k) { return a.concat(rest.filter(function (x) { return run(x) === k; })); }, []);      /* the box above asks; the report begins with what is being made */
    var pics = get(PK), f = lastWord(w, L0); if (!rest.length && !q.length) return '';
    return '<section class="bx-t bx-low cs-now" aria-label="' + esc(w('nwT')) + '">' + '<h2>' + esc(w('nwT')) + '</h2>' + rest.slice(0, RLIM).map(function (x) { return rowHTML(x, pics, w, L0); }).join('') +
      q.map(function (x) { return '<div class="cs-nwr is-text"><span class="cs-nwp"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 7h14M5 12h14M5 17h8"/></svg></span><span class="cs-nwx"><small class="cs-nwn">' + esc(x.title) + '</small><b>' + esc(x.say) + '</b></span></div>'; }).join('') +
      (rest.length > RLIM ? '<button type="button" class="cs-nwm" data-h="aiAll">' + esc(w('nwAll', {a: rest.length - RLIM})) + ' ›</button>' : '') + (f.length ? '<small class="cs-nwl">' + esc(f.join(' · ')) + '</small>' : '') + '</section>';
  }
  /* the last word of the assistant: in the report, and on the page behind "Read more" */
  function lastWord(w, L0) { var last = 0, f = []; if (WHO) liveOf().forEach(function (x) { var b = barOf(x.j); if (b && b.on && !b.told && b.last > last) last = b.last; }); if (LINE && LINE.state === 'on') f.push(w('nwHere')); else if (last) f.push(w('pgLast', {t: C.hmOf(last, L0)}).replace(/\.$/, '')); return f; }
  function wordsOf() { var l = C.langOf ? C.langOf(S.L) : 'en'; return [function (k, o) { o = o || {}; o.n = NAME; return C.t(k, l, o); }, l]; }
  function roomHTML() { if (!WHO || !(JOBS.length || W.StudioPlan && W.StudioPlan.known())) return ''; var x = wordsOf(); return usedHTML(x[0], x[1], []); }
  /* is this video named in the two boxes on top, with nothing over them? (video-ready.js) */
  /* 'hour': the message that the break is over (video-ready.js): the box "What you used" says it */
  function shows(id) { return id === 'hour' ? !D.documentElement.classList.contains('st-paged') && seen() && !!D.querySelector('.cs-used.is-free,.cs-used .is-free') : !D.documentElement.classList.contains('st-paged') && seen() && [].some.call(D.querySelectorAll('.cs-next [data-id],.cs-now [data-id]'), function (e) { return e.getAttribute('data-id') === String(id); }); }
  /* every AI video on one page, three across like the clips */
  function pageHTML() { var l = list(), k = l.length % 3; return tiles(l) + (k ? plus(k === 1 ? 2 : 1) : ''); }
  function page() {
    var P = W.StudioPages; if (!P) return false;
    P.push('aivids', {title: t('title'), cls: 'cs-fpg', html: '<div class="bx bx-k-violet cs-aig">' + pageHTML() + '</div>'}); return true;
  }
  function repage() { var P = W.StudioPages, el = P && P.get('aivids'), g = el && el.querySelector('.cs-aig'); if (!g) return; var h = pageHTML(); if (g.__k !== h) { g.__k = h; g.innerHTML = h || '<p class="bx-t bx-low cs-ai0">' + esc(t('none')) + '</p>'; } }
  LIS.push(repage);
  /* the bars move between two answers of the server */
  setInterval(function () { if (JOBS && JOBS.some(function (j) { var b = waits(j) && barOf(j); return b && b.on; }) && (seen() || D.querySelector('.cs-aig'))) JOBS.forEach(function (j) { var b = waits(j) && barOf(j); if (b && b.on) [].forEach.call(D.querySelectorAll('.cs-ait.is-making[data-id="' + j.id + '"],.cs-nwr[data-id="' + j.id + '"],.cs-next[data-v="' + j.id + '"]'), function (e) { var i = e.querySelector('.cs-aib i'); if (!i) return; if (b.stopped || b.wait || b.silent) return tell(); i.style.width = b.pct + '%'; if ((i = e.querySelector('.cs-nxb>b'))) i.textContent = b.pct + ' %'; }); }); }, 1000);
  if (W.addEventListener) W.addEventListener('studio-asks', tell);   /* studio/helper.js: a text started, moved on or came back */
  if (D.addEventListener) D.addEventListener('visibilitychange', function () { if (!D.hidden && AT) load(); });
  /* the picture of one video, for the page that makes them (studio/remix.js "Earlier"): the one kept on this phone, else its first picture */
  function pic(id) { mine(); var p = get(PK), j = JOBS.filter(function (x) { return x.id === id; })[0]; return (j && p[pk(j)]) || p[id] || (URLS[id] || {}).p || ''; }
  /* the clips of this hour, for the page that asks for the yes (plan.js); null: not known */
  function hourNow() { var P = W.StudioPlan, p = P && P.known && P.known() ? P.get() : null, at = Date.now() + SKEW; return USED ? C.usedOf(USED.jobs.filter(function (j) { return !p || !p.others || p.others.indexOf(String(j.id)) < 0; }), USED.hour, at, p && p.clips).hour : null; }
  W.StudioShelf = {redraw: tell, pic: pic, sent: sent, again: again, took: took, tidy: tidy, html: html, nextHTML: nextHTML, nowHTML: nowHTML, shows: shows, hour: hourNow, roomHTML: roomHTML, usedPage: function () { var x = wordsOf(); return usedHTML(x[0], x[1], lastWord(x[0], x[1]), true); }, load: load, list: list, open: open, page: page, on: function (f) { if (typeof f === 'function') LIS.push(f); }, t: t, _T: T, _pic: {wordRows: wordRows, freeBand: freeBand, clear: clear, cutOf: cutOf}};
})(window, document);
