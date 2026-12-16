/* studio/space.js (16 Dec 2026, Emmanuel: "the camera is fine, but we don't actually have a creator space. We have a swipe file, we
   have download, we don't have a creator space. So maybe turn camera into creator ... Turn it to studio. And then have it look like a
   TikTok account, basically someone's TikTok profile, with a big record button like TikTok, Snapchat has it, the red thingy. So when
   they click on that, obviously then the camera opens. But now we actually have a creator space for people to get to work and have an
   overview of what they're doing").
   The middle tab of the Studio's top bar (studio/home.js, HT 'me') is the person's creator space: their picture, name and @name
   (studio/accounts.js), four real numbers that are also the sub-tabs, a grid of 9:16 tiles (3 across) and one round red record
   button at the bottom that opens the camera (studio/ without hub, as the Camera tab did). Data only and its HTML live here; the
   taps are home.js's (data-h). Every number is counted from what this phone / account really holds:
   - Videos: videos made with the camera (a small picture and the text, kept when one is saved or posted: IndexedDB lowi-studio-cam
     'made', written by studio/cam.js madeKeep; the video file itself goes to the phone's gallery), Talking recordings kept on the
     phone (IndexedDB lowi-spoken / takes), B-rolls on the phone (studio/video-machine.js) and the camera's clip tray (tray.broll);
   - Photos: the camera's picture tray (tray.photo) and photos made with the camera;
   - Ideas: texts to film (account.spoken without a recording), saved texts (wins, drafts) and liked texts (♥);
   - Saved: the videos the person saved into the Swipe file from a link (studio/swipe-share.js, "Saved by you").
   Nothing is invented: no views, likes or follower numbers unless the account's own profile link gave one (followers).
   This file only reads; it never creates a database (an open that would create one is aborted). */
(function (W, D) {
  'use strict';
  var S = W.STUDIO; if (!S || W.StudioSpace) return;
  var I = {en: 0, de: 1, es: 2}[S.L] || 0, esc = S.esc;
  var T = {
    rec: ['Record', 'Aufnehmen', 'Grabar'], work: ['Your work', 'Deine Arbeit', 'Tu trabajo'],
    vid: ['Videos', 'Videos', 'Vídeos'], pho: ['Photos', 'Fotos', 'Fotos'], idea: ['Ideas', 'Ideen', 'Ideas'], sav: ['Saved', 'Gespeichert', 'Guardados'],
    noHandle: ['Add your @name', 'Füg dein @name hinzu', 'Añade tu @nombre'], followers: ['{n} followers', '{n} Follower', '{n} seguidores'],
    switchA: ['Switch account', 'Account wechseln', 'Cambiar de cuenta'],
    eVidT: ['No videos yet', 'Noch keine Videos', 'Aún no hay vídeos'],
    eVidS: ['Tap the red button to film your first one. Videos you save show up here.', 'Tipp auf den roten Knopf und nimm dein erstes auf. Gespeicherte Videos erscheinen hier.', 'Toca el botón rojo y graba el primero. Los vídeos que guardes aparecen aquí.'],
    ePhoT: ['No photos yet', 'Noch keine Fotos', 'Aún no hay fotos'],
    ePhoS: ['The red button opens the camera. Pictures you pick or take there show up here.', 'Der rote Knopf öffnet die Kamera. Bilder, die du dort wählst oder machst, erscheinen hier.', 'El botón rojo abre la cámara. Las fotos que elijas o hagas allí aparecen aquí.'],
    eIdeaT: ['No ideas yet', 'Noch keine Ideen', 'Aún no hay ideas'],
    eIdeaS: ['Texts you like (♥) or save in the camera show up here. The red button opens the camera.', 'Texte, die du likst (♥) oder in der Kamera speicherst, erscheinen hier. Der rote Knopf öffnet die Kamera.', 'Los textos que te gustan (♥) o guardas en la cámara aparecen aquí. El botón rojo abre la cámara.'],
    eSavT: ['Nothing saved yet', 'Noch nichts gespeichert', 'Aún no hay nada guardado'],
    eSavS: ['Paste a video link in the Swipe file and it is kept here.', 'Füg in der Swipe-Datei einen Videolink ein, dann liegt er hier.', 'Pega un enlace de vídeo en el archivo de swipe y se guarda aquí.'],
    eSavB: ['Open the Swipe file', 'Swipe-Datei öffnen', 'Abrir el archivo de swipe'],
    aMade: ['Video you made', 'Dein Video', 'Tu vídeo'], aPhoto: ['Photo you made', 'Dein Foto', 'Tu foto'], aTake: ['Recording', 'Aufnahme', 'Grabación'], aRoll: ['B-roll', 'B-Roll', 'B-roll'],
    aClip: ['Camera clip {n}', 'Kamera-Clip {n}', 'Clip de cámara {n}'], aPic: ['Picture {n}', 'Bild {n}', 'Foto {n}'],
    aLiked: ['Liked text', 'Gelikter Text', 'Texto con me gusta'], aSaved: ['Saved text', 'Gespeicherter Text', 'Texto guardado'], aTalk: ['Text to film', 'Text zum Aufnehmen', 'Texto para grabar'],
    madeT: ['Your video', 'Dein Video', 'Tu vídeo'], madeP: ['Your photo', 'Dein Foto', 'Tu foto'],
    madeN: ['The file itself is in your phone\'s gallery.', 'Die Datei selbst liegt in der Galerie deines Handys.', 'El archivo está en la galería de tu móvil.'],
    again: ['Film it again', 'Nochmal aufnehmen', 'Grabar otra vez'], noText: ['No text on this one.', 'Ohne Text.', 'Sin texto.']
  };
  function t(k, o) { var s = T[k][I]; if (o) for (var q in o) s = s.replace('{' + q + '}', o[q]); return s; }
  var SUBS = ['vid', 'pho', 'idea', 'sav'];
  var ICO = {
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke="none"/></svg>',
    film: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="14" rx="3"/><path d="M8 5v14M16 5v14M3.5 12h4.5M16 12h4.5"/></svg>',
    mic: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3.5" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/></svg>',
    pic: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="3"/><circle cx="9" cy="10" r="1.6"/><path d="M4 17l5-4.5 4 3.5 3-2.5 4 3.5"/></svg>',
    heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.3a4.3 4.3 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20z" fill="currentColor" stroke="none"/></svg>',
    mark: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10a1 1 0 0 1 1 1v15l-6-4-6 4V5a1 1 0 0 1 1-1z"/></svg>',
    cam: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.300l1.200-1.800h6L16.200 6h1.300A2.5 2.5 0 0 1 20 8.5v8a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5z"/><circle cx="12" cy="12.5" r="3.4"/></svg>'
  };

  /* ---------- what this phone keeps (read only) ---------- */
  var DATA = {acc: '', made: [], takes: [], trayP: [], trayB: []}, LOADING = '', LIS = [], URLS = {};
  /* open a database only if it is there already: one that would be created now is aborted, so reading leaves no trace */
  function openOld(name) {
    return new Promise(function (ok) {
      try {
        if (!W.indexedDB) return ok(null);
        var r = W.indexedDB.open(name);
        r.onupgradeneeded = function () { try { r.transaction.abort(); } catch (e) { } };
        r.onsuccess = function () { ok(r.result); }; r.onerror = function () { ok(null); }; r.onblocked = function () { ok(null); };
      } catch (e) { ok(null); }
    });
  }
  function kvGet(db, k) { return new Promise(function (ok) { try { if (!db || !db.objectStoreNames.contains('kv')) return ok(null); var q = db.transaction('kv', 'readonly').objectStore('kv').get(k); q.onsuccess = function () { ok(q.result || null); }; q.onerror = function () { ok(null); }; } catch (e) { ok(null); } }); }
  function takesOf(db, acc) { return new Promise(function (ok) { var out = []; try { if (!db || !db.objectStoreNames.contains('takes')) return ok(out); var q = db.transaction('takes', 'readonly').objectStore('takes').openCursor(); q.onsuccess = function () { var c = q.result; if (!c) return ok(out); var v = c.value; if (v && v.acc === acc) out.push({id: v.id, textId: v.textId, text: v.text || '', at: v.at || 0, thumb: v.thumb || null}); c.continue(); }; q.onerror = function () { ok(out); }; } catch (e) { ok(out); } }); }
  function arr(x) { return Array.isArray(x) ? x : []; }
  function load(a, again) {
    var id = a && a.id || ''; if (!id || LOADING === id || (DATA.acc === id && !again)) return Promise.resolve(DATA);
    LOADING = id;
    return Promise.all([openOld('lowi-studio-cam'), openOld('lowi-spoken')]).then(function (dbs) {
      var cam = dbs[0], sp = dbs[1];
      return Promise.all([kvGet(cam, 'made'), kvGet(cam, 'tray.photo'), kvGet(cam, 'tray.broll'), takesOf(sp, id)]).then(function (r) {
        try { if (cam) cam.close(); if (sp) sp.close(); } catch (e) { }
        var keep = function (x) { return x && x.id; };
        DATA = {acc: id, made: arr(r[0]).filter(keep), trayP: arr(r[1]).filter(keep).map(slim), trayB: arr(r[2]).filter(keep).map(slim), takes: r[3]};
        LOADING = ''; LIS.forEach(function (f) { try { f(); } catch (e) { } });
        return DATA;
      });
    }).catch(function () { LOADING = ''; return DATA; });
  }
  function slim(x) { return {id: x.id, thumb: typeof x.thumb === 'string' ? x.thumb : ''}; }
  /* a tray id starts with the time it was picked (studio/cam.js trayAdd) */
  function idTime(id) { var n = parseInt(String(id).slice(0, -4), 36); return n > 1e12 && n < 1e14 ? n : 0; }
  function blobUrl(key, b) { if (!b || !b.size) return ''; if (!URLS[key]) { try { URLS[key] = URL.createObjectURL(b); } catch (e) { return ''; } } return URLS[key]; }
  function norm(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }

  /* ---------- the four lists ---------- */
  function videos(a) {
    var out = [], d = DATA.acc === (a && a.id) ? DATA : {made: [], takes: [], trayB: []}, v = W.StudioVM;
    d.made.forEach(function (m) { if (m.kind !== 'photo') out.push({k: 'made', id: m.id, ts: m.ts || 0, img: m.thumb || '', text: m.text || '', ico: 'play', label: t('aMade') + (m.text ? ': ' + m.text : '')}); });
    d.takes.forEach(function (k) { out.push({k: 'take', id: k.id, ts: k.at, img: blobUrl('t' + k.id, k.thumb), text: k.text, ico: 'mic', label: t('aTake') + (k.text ? ': ' + k.text : ''), textId: k.textId}); });
    (v && v.rolls ? v.rolls() : []).forEach(function (r) { var s = Math.round(+r.dur || 0); out.push({k: 'roll', id: r.id, ts: r.ts || 0, img: typeof r.thumb === 'string' ? r.thumb : '', text: '', ico: 'film', num: s ? Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2) : '', label: t('aRoll') + (r.name ? ': ' + r.name : '')}); });
    d.trayB.forEach(function (x, i) { out.push({k: 'clip', id: x.id, ts: idTime(x.id), img: x.thumb, text: '', ico: 'cam', label: t('aClip', {n: i + 1})}); });
    return out.sort(function (p, q) { return q.ts - p.ts; });
  }
  function photos(a) {
    var out = [], d = DATA.acc === (a && a.id) ? DATA : {made: [], trayP: []};
    d.made.forEach(function (m) { if (m.kind === 'photo') out.push({k: 'made', id: m.id, ts: m.ts || 0, img: m.thumb || '', text: m.text || '', ico: 'pic', label: t('aPhoto') + (m.text ? ': ' + m.text : '')}); });
    d.trayP.forEach(function (x, i) { out.push({k: 'pic', id: x.id, ts: idTime(x.id), img: x.thumb, text: '', ico: 'cam', label: t('aPic', {n: i + 1})}); });
    return out.sort(function (p, q) { return q.ts - p.ts; });
  }
  function ideas(a) {
    var out = [], seen = {}, has = {}; a = a || {};
    if (DATA.acc === a.id) DATA.takes.forEach(function (k) { has[k.textId] = 1; });
    var add = function (k, text, ts, ico, lab, id) { var n = norm(text), key = n.toLowerCase(); if (!n || seen[key]) return; seen[key] = 1; out.push({k: k, id: id || '', ts: ts || 0, img: '', text: n, ico: ico, label: t(lab) + ': ' + n}); };
    arr(a.spoken).forEach(function (x) { if (x && x.text && !has[x.id]) add('talk', x.text, x.ts || x.at || 0, 'mic', 'aTalk', x.id); });
    arr(a.wins).forEach(function (x) { if (x) add('saved', x.t, x.ts, 'mark', 'aSaved'); });
    arr(a.drafts).forEach(function (x) { if (x) add('saved', x.text, x.ts, 'mark', 'aSaved'); });
    arr(a.liked).forEach(function (x) { if (x) add('liked', x.t, x.ts, 'heart', 'aLiked'); });
    return out;
  }
  function saved() {
    var sw = S.sw ? S.sw() : [];
    return sw.filter(function (x) { return x && !x.hide && (x.own || x.src === 'share'); }).sort(function (p, q) { return (q.ts || 0) - (p.ts || 0); })
      .map(function (x) { return {k: 'card', id: x.id, ts: x.ts || 0, card: x, text: '', ico: '', num: x.views ? S.fmtViews(x.views) : '', label: (x.creator || x.hook || t('sav')) + ''}; });
  }
  function lists(a) { return {vid: videos(a), pho: photos(a), idea: ideas(a), sav: saved()}; }
  function counts(a) { var l = lists(a); return {vid: l.vid.length, pho: l.pho.length, idea: l.idea.length, sav: l.sav.length}; }

  /* ---------- the page ---------- */
  var ACT = {made: 'csMade', take: 'csTake', roll: 'csRoll', clip: 'csTray', pic: 'csTray', talk: 'csText', saved: 'csText', liked: 'csText', card: 'csCard'};
  function tile(x) {
    var at = ' data-h="' + ACT[x.k] + '" data-id="' + esc(x.id) + '" data-k="' + x.k + '"', inner;
    if (x.card) inner = S.cover(x.card);
    else if (x.img) inner = '<span class="cs-im" style="background-image:url(&quot;' + esc(x.img) + '&quot;)"></span>';
    else inner = '<span class="cs-tx' + (x.text ? '' : ' is-none') + '"><q>' + esc(x.text) + '</q></span>';
    return '<button type="button" class="cs-tile cs-' + x.k + '"' + at + ' aria-label="' + esc(String(x.label).slice(0, 140)) + '">' + inner +
      (x.ico || x.num ? '<span class="cs-bd">' + (x.ico ? ICO[x.ico] : S.EYE || '') + (x.num ? '<i>' + esc(x.num) + '</i>' : '') + '</span>' : '') + '</button>';
  }
  function empty(sub) {
    var K = {vid: 'eVid', pho: 'ePho', idea: 'eIdea', sav: 'eSav'}[sub];
    return '<div class="cs-empty"><span class="cs-empty-ic">' + ICO[sub === 'sav' ? 'mark' : sub === 'idea' ? 'heart' : sub === 'pho' ? 'pic' : 'play'] + '</span><b>' + esc(t(K + 'T')) + '</b><p>' + esc(t(K + 'S')) + '</p>' +
      (sub === 'sav' ? '<button type="button" class="cs-eb" data-h="tab" data-t="swipe">' + esc(t('eSavB')) + '</button>' : '') + '</div>';
  }
  function html(a, sub) {
    a = a || {}; if (SUBS.indexOf(sub) < 0) sub = 'vid';
    var l = lists(a), h = a.handle || '', f = +a.followers || 0, nm = a.name || h || '';
    var acc = W.StudioAcc && W.StudioAcc.list ? W.StudioAcc.list().length : 1;
    var o = '<section class="cs" data-sub="' + sub + '">' +
      '<header class="cs-head"><button type="button" class="cs-av" data-h="accounts" aria-label="' + esc(t('switchA') + (nm ? ': ' + nm : '')) + '">' + (W.StudioAcc ? W.StudioAcc.avatar(a, 84) : '') + '</button>' +
      '<div class="cs-who"><button type="button" class="cs-name" data-h="accounts" aria-label="' + esc(t('switchA') + (nm ? ': ' + nm : '')) + '"><b>' + esc(nm) + '</b>' + (acc ? '<span aria-hidden="true">▾</span>' : '') + '</button>' +
      (h ? '<p class="cs-handle">' + esc(h) + (f ? ' · ' + esc(t('followers', {n: S.fmtViews(f)})) : '') + '</p>' : '<button type="button" class="cs-handle cs-add" data-h="accounts">' + esc(t('noHandle')) + '</button>') +
      (a.bio ? '<p class="cs-bio">' + esc(a.bio) + '</p>' : '') + '</div></header>' +
      '<div class="cs-stats" role="tablist" aria-label="' + esc(t('work')) + '">' + SUBS.map(function (k) { var on = k === sub, n = l[k].length;
        return '<button type="button" class="cs-stat' + (on ? ' is-on' : '') + '" role="tab" aria-selected="' + on + '" data-h="csSub" data-s="' + k + '" aria-label="' + esc(t(k) + ': ' + n) + '"><b>' + n + '</b><small>' + esc(t(k)) + '</small></button>'; }).join('') + '</div>' +
      '<div class="cs-pane" role="tabpanel" aria-label="' + esc(t(sub)) + '">' + (l[sub].length ? '<div class="cs-grid">' + l[sub].map(tile).join('') + '</div>' : empty(sub)) + '</div></section>' +
      '<div class="cs-recw"><button type="button" class="cs-rec" data-h="camgo" aria-label="' + esc(t('rec')) + '"><span aria-hidden="true"></span></button></div>';
    return o;
  }

  /* ---------- a video or photo made with the camera: its picture, its text, and the way to film it again ---------- */
  var SKEY = 'lowi.studio.cam.v1';
  function toCam(o) {
    try { var st = JSON.parse(W.localStorage.getItem(SKEY) || 'null'); st = st && typeof st === 'object' ? st : {};
      if (o && o.text != null) st.text = String(o.text); if (o && /^(talk|photo|broll)$/.test(o.mode || '')) st.mode = o.mode;
      W.localStorage.setItem(SKEY, JSON.stringify(st)); } catch (e) { }
  }
  function go() { try { W.location.href = W.location.pathname; } catch (e) { } }
  function openMade(id) {
    var m = DATA.made.filter(function (x) { return x.id === id; })[0], P = W.StudioPages; if (!m || !P) return false;
    var when = ''; try { when = new Date(m.ts).toLocaleDateString(S.L, {day: 'numeric', month: 'long', year: 'numeric'}); } catch (e) { }
    P.push('made', {title: t(m.kind === 'photo' ? 'madeP' : 'madeT'), cls: 'cs-mpg', html:
      '<div class="cs-m">' + (m.thumb ? '<img class="cs-m-im" src="' + esc(m.thumb) + '" alt="">' : '') +
      '<p class="cs-m-tx' + (m.text ? '' : ' is-none') + '">' + esc(m.text || t('noText')) + '</p>' +
      '<p class="cs-m-n">' + (when ? esc(when) + ' · ' : '') + esc(t('madeN')) + '</p>' +
      '<button type="button" class="ld-btn ld-btn--primary ld-btn--block" data-cs="again">' + esc(t('again')) + '</button></div>',
      render: function (body) { body.addEventListener('click', function (e) { if (!e.target.closest('[data-cs="again"]')) return; toCam({text: m.text, mode: m.kind}); P.close('made'); setTimeout(go, 90); }); }});
    return true;
  }
  /* a picture or clip of the camera's tray: the camera opens with it in use (the tray's own keys, studio/cam.js trayUse) */
  function useTray(kind, id) {
    var m = kind === 'pic' ? 'photo' : 'broll';
    return openOld('lowi-studio-cam').then(function (db) {
      return new Promise(function (ok) { try { if (!db || !db.objectStoreNames.contains('kv')) return ok(); var tx = db.transaction('kv', 'readwrite'); tx.objectStore('kv').put(id, 'sel.' + m); tx.oncomplete = tx.onerror = tx.onabort = function () { try { db.close(); } catch (e) { } ok(); }; } catch (e) { ok(); } });
    }).then(function () { toCam({mode: m}); go(); });
  }
  W.StudioSpace = {html: html, load: load, counts: counts, lists: lists, openMade: openMade, useTray: useTray, subs: SUBS, t: t, _T: T,
    on: function (f) { if (typeof f === 'function') LIS.push(f); }, data: function () { return DATA; }};
})(window, document);
