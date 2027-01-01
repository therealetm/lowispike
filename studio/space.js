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
   It never creates a database (an open that would create one is aborted).
   16 Dec 2026, later (Emmanuel: "I need you to add a X toggle. When I click on the X toggle on any of these, it deletes the video
   because there's a lot of stuff there that I want to just delete ... When I want to delete it, it needs to be actually deleted"):
   every tile has a round X in its top right corner. One tap turns it red ("Delete?"), a second tap within 4 s deletes the thing
   at its source (see remove below), so it is gone after a reload and its room on the phone is free; a tap anywhere else cancels. */
(function (W, D) {
  'use strict';
  var S = W.STUDIO; if (!S || W.StudioSpace) return;
  var I = {en: 0, de: 1, es: 2}[S.L] || 0, esc = S.esc;
  var T = {
    work: ['Folders', 'Ordner', 'Carpetas'],
    vid: ['My clips', 'Meine Clips', 'Mis clips'], pho: ['Photos', 'Fotos', 'Fotos'], idea: ['Ideas', 'Ideen', 'Ideas'], sav: ['Saved', 'Gespeichert', 'Guardados'],
    noHandle: ['Add your @name', 'Füg dein @name hinzu', 'Añade tu @nombre'], followers: ['{n} followers', '{n} Follower', '{n} seguidores'],
    mkQ: ['What do you want to make?', 'Was willst du machen?', '¿Qué quieres hacer?'], mine: ['My things', 'Meine Sachen', 'Mis cosas'], mineS: ['Clips, photos, ideas', 'Clips, Fotos, Ideen', 'Clips, fotos, ideas'], more: ['More', 'Mehr', 'Más'], moreS: ['Photos of you, AI', 'Fotos von dir, deine KI', 'Fotos tuyas, tu IA'],   /* 31 Dec 2026 */
    mkT: ['Make a video', 'Video machen', 'Crear un vídeo'], film: ['Dual camera', 'Dual-Kamera', 'Cámara dual'], filmS: ['Film once: TikTok\u00a0+\u00a0YouTube', 'Einmal filmen: TikTok\u00a0+\u00a0YouTube', 'Graba una vez: TikTok\u00a0+\u00a0YouTube'],   /* 30 Dec 2026 (Emmanuel: "our camera within the studio is special because it is a dual camera, TikTok and YouTube. You just call it the camera as if it's nothing special") */
    mkText: ['Text video', 'Textvideo', 'Vídeo con texto'], mkTextS: ['AI, nobody talks', 'KI, niemand spricht', 'IA, nadie habla'],
    mkTalk: ['Talking video', 'Sprech-Video', 'Vídeo hablando'], mkTalkS: ['AI, from your selfie', 'KI, aus deinem Selfie', 'IA, con tu selfi'], mkFood: ['Cooking video', 'Kochvideo', 'Vídeo de cocina'], mkFoodS: ['AI voice over your meal', 'KI-Stimme über deinem Essen', 'Voz de IA sobre tu plato'],
    switchA: ['Switch account', 'Account wechseln', 'Cambiar de cuenta'],
    eVidT: ['No clips yet', 'Noch keine Clips', 'Aún no hay clips'],
    eVidS: ['Film your first one. Videos you save show up here.', 'Film dein erstes. Gespeicherte Videos erscheinen hier.', 'Graba el primero. Los vídeos que guardes aparecen aquí.'],
    ePhoT: ['No photos yet', 'Noch keine Fotos', 'Aún no hay fotos'],
    ePhoS: ['Pictures you pick or take with the camera show up here.', 'Bilder, die du in der Kamera wählst oder machst, erscheinen hier.', 'Las fotos que elijas o hagas con la cámara aparecen aquí.'],
    eIdeaT: ['No ideas yet', 'Noch keine Ideen', 'Aún no hay ideas'],
    eIdeaS: ['Texts you like (♥) or save in the camera show up here.', 'Texte, die du likst (♥) oder in der Kamera speicherst, erscheinen hier.', 'Los textos que te gustan (♥) o guardas en la cámara aparecen aquí.'],
    eSavT: ['Nothing saved yet', 'Noch nichts gespeichert', 'Aún no hay nada guardado'],
    eSavS: ['Paste a video link in the Swipe file and it is kept here.', 'Füg in der Swipe-Datei einen Videolink ein, dann liegt er hier.', 'Pega un enlace de vídeo en el archivo de swipe y se guarda aquí.'],
    eCam: ['Open the camera', 'Kamera öffnen', 'Abrir la cámara'],
    eSavB: ['Open the Swipe file', 'Swipe-Datei öffnen', 'Abrir el archivo de swipe'],
    aMade: ['Video you made', 'Dein Video', 'Tu vídeo'], aPhoto: ['Photo you made', 'Dein Foto', 'Tu foto'], aTake: ['Recording', 'Aufnahme', 'Grabación'], aRoll: ['B-roll', 'B-Roll', 'B-roll'],
    aClip: ['Camera clip {n}', 'Kamera-Clip {n}', 'Clip de cámara {n}'], aPic: ['Picture {n}', 'Bild {n}', 'Foto {n}'],
    aLiked: ['Liked text', 'Gelikter Text', 'Texto con me gusta'], aSaved: ['Saved text', 'Gespeicherter Text', 'Texto guardado'], aTalk: ['Text to film', 'Text zum Aufnehmen', 'Texto para grabar'],
    madeT: ['Your video', 'Dein Video', 'Tu vídeo'], madeP: ['Your photo', 'Dein Foto', 'Tu foto'],
    madeN: ['The file itself is in your phone\'s gallery.', 'Die Datei selbst liegt in der Galerie deines Handys.', 'El archivo está en la galería de tu móvil.'],
    again: ['Film it again', 'Nochmal aufnehmen', 'Grabar otra vez'], noText: ['No text on this one.', 'Ohne Text.', 'Sin texto.'],
    del: ['Delete', 'Löschen', 'Eliminar'], delQ: ['Delete?', 'Löschen?', '¿Eliminar?'], delAgain: ['Tap again to delete', 'Nochmal tippen zum Löschen', 'Toca otra vez para eliminar'],
    gone: ['Deleted', 'Gelöscht', 'Eliminado'], delFail: ['That did not delete. Try again.', 'Das Löschen hat nicht geklappt. Versuch es nochmal.', 'No se pudo eliminar. Inténtalo otra vez.']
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
    return '<div class="cs-cell"><button type="button" class="cs-tile cs-' + x.k + '"' + at + ' aria-label="' + esc(String(x.label).slice(0, 140)) + '">' + inner +
      (x.ico || x.num ? '<span class="cs-bd">' + (x.ico ? ICO[x.ico] : S.EYE || '') + (x.num ? '<i>' + esc(x.num) + '</i>' : '') + '</span>' : '') + '</button>' +
      /* the X is the tile's neighbour, not its child: it never opens the tile */
      '<button type="button" class="cs-x" data-csx="' + x.k + '" data-id="' + esc(x.id) + '"' + (x.card || !x.text ? '' : ' data-tx="' + esc(x.text) + '"') + ' aria-label="' + esc((t('del') + ': ' + x.label).slice(0, 150)) + '"><span>×</span></button></div>';
  }
  function empty(sub) {
    var K = {vid: 'eVid', pho: 'ePho', idea: 'eIdea', sav: 'eSav'}[sub];
    return '<div class="bx-t cs-empty"><span class="bx-i cs-empty-ic">' + ICO[sub === 'sav' ? 'mark' : sub === 'idea' ? 'heart' : sub === 'pho' ? 'pic' : 'play'] + '</span><b>' + esc(t(K + 'T')) + '</b><p>' + esc(t(K + 'S')) + '</p>' +
      (sub === 'sav' ? '<button type="button" class="bx-btn cs-eb" data-h="tab" data-t="swipe">' + esc(t('eSavB')) + '</button>' : '<button type="button" class="bx-btn cs-eb" data-h="camgo">' + esc(t('eCam')) + '</button>') + '</div>';
  }
  /* 27 Dec 2026 (Emmanuel, with a screenshot of this page: "Dude where is it all? Put it here so it's clearly visible & usable"):
     what the Studio can make stands here, not only behind the profile picture.
     29 Dec 2026, evening (Emmanuel, after the first AI video came back: "it takes too many clicks to find it ... design that Creator
     Studio in a way where it also has space for the AI stuff. We have the B-roll. Maybe put that into a playlist or folder or something
     that we can click to see all. Then the AI stuff, with the food and the talking head. You need to organize it properly"): the page
     from top to bottom is now: who you are; the two videos to make (Talking video, Cooking video); the AI videos (studio/ai-shelf.js);
     four folders with what was four tabs and a wall of tiles (My clips, Photos, Ideas, Saved), each opening as its own page; and the
     two helpers (a text for a video, the person's own assistant). */
  var SV = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
  var MKI = {
    talk: '<svg ' + SV + '><circle cx="9" cy="8" r="4"/><path d="M2.5 20c.6-3.800 3.200-5.800 6.500-5.800s5.900 2 6.500 5.800"/><path d="M17 6.500a4 4 0 0 1 0 4M19.600 4.500a7 7 0 0 1 0 8"/></svg>',
    text: '<svg ' + SV + '><rect x="5" y="2.500" width="14" height="19" rx="3"/><path d="M8.500 13h7M8.500 16.500h4.500M12 6v4M10 6h4"/></svg>',
    code: '<svg ' + SV + '><path d="M8 7l-5 5 5 5M16 7l5 5-5 5M13.500 4.500l-3 15"/></svg>',
    food: '<svg ' + SV + '><path d="M3 11h18a9 9 0 0 1-5.500 8.300V21h-7v-1.700A9 9 0 0 1 3 11z"/><path d="M8.500 7.500c-1-1.200 1-2.300 0-3.500M12.500 7.500c-1-1.200 1-2.300 0-3.500M16.500 7.500c-1-1.200 1-2.300 0-3.500"/></svg>'
  };
  /* 29 Dec 2026, night: the page is a bento box (../bento.css; Emmanuel: "you actually want the bento box design everywhere"). The three
     ways to make a video are one group (30 Dec 2026: four, the silent one with a text on it too): on the left the camera, a tall red compartment with the big round record button in it (it lay
     over the tiles at the foot of the page before and covered their names), on the right the two AI ones. */
  function mkCard(act, ico, a, b, hue) { return '<button type="button" class="bx-t bx-3 cs-mk bx-k-' + hue + '" data-h="' + act + '"><span class="bx-i cs-mk-i" aria-hidden="true">' + MKI[ico] + '</span><span class="cs-mk-tx"><b>' + esc(t(a)) + '</b><small>' + esc(t(b)) + '</small></span></button>'; }
  /* 31 Dec 2026 (Emmanuel, with this page: "everything about this is so overwhelming ... an 8-year-old would not know what to do here"): the page
     answers two questions and nothing else. What do I do now? (the card "Your next step", studio/ai-shelf.js) What do you want to make? (four equal
     boxes.) Under them the finished videos and two doors: My things (who you are, the four folders) and More (your photos, what is left this
     week, the text helper, your AI, how the Studio works). */
  function doing() {
    var R = W.StudioRemix, A = W.StudioAiMedia, mk = (A && A.openFood ? mkCard('pfood', 'food', 'mkFood', 'mkFoodS', 'amber') : '') + (R && R.open ? mkCard('remix', 'talk', 'mkTalk', 'mkTalkS', 'teal') + mkCard('remixt', 'text', 'mkText', 'mkTextS', 'yellow') : '');
    /* 1 Jan 2027 (night) (Emmanuel, with the engine: "The Code Animator goes where Dual camera is now ... Dual camera moves into the middle round"): four
       boxes and the camera in the middle. Later that night, with a screenshot ("I don't like how the words now look ... still a bento box button, but
       just in the middle ... cut around it"): the camera is a rounded square and the four boxes are really cut out around it (<cs-cut>, below) */
    var X = mk && W.StudioAxiom && W.StudioAxiom.on() ? W.StudioAxiom : null;
    var code = X ? '<button type="button" class="bx-t bx-3 cs-mk ax-door bx-k-violet" data-h="axiom"><span class="bx-i cs-mk-i" aria-hidden="true">' + MKI.code + '</span><span class="cs-mk-tx"><b>' + esc(X.title()) + '</b><small>' + esc(X.sub()) + '</small></span></button>' : '';
    var film = X ? '<button type="button" class="cs-mid" data-h="camgo" aria-label="' + esc(t('film') + '. ' + t('filmS')) + '"><span class="cs-rec" aria-hidden="true"><span></span></span><b aria-hidden="true">' + esc(t('film')) + '</b></button>' : '<button type="button" class="bx-t bx-3 bx-high cs-film cs-mk bx-k-red' + (mk ? '' : ' is-wide') + '" data-h="camgo"><span class="cs-rec" aria-hidden="true"><span></span></span><span class="cs-mk-tx"><b>' + esc(t('film')) + '</b><small>' + esc(t('filmS')) + '</small></span></button>';
    return '<section class="cs-do" aria-label="' + esc(t('mkQ')) + '"><div class="bx-h cs-sec"><h2>' + esc(t('mkQ')) + '</h2></div><div class="bx-g cs-mks' + (X ? ' is-five' : '') + '">' + (X ? '<cs-cut aria-hidden="true"></cs-cut>' : '') + mk + code + film + '</div></section>';
  }
  /* <cs-cut>: draws the four boxes of the grid it stands in as one picture behind the words, each with a rounded notch that follows the camera in
     the middle. Drawn again when the size changes. Without it (an old browser) the boxes keep their plain corners. */
  function cutPath(a, b, k) {   /* the box at the top left, a x b, its inner corner cut back by k */
    var R = 16, f = 9, q = 20, n = function (v) { return Math.round(v * 100) / 100; };
    return 'M' + R + ' 0H' + n(a - R) + 'Q' + n(a) + ' 0 ' + n(a) + ' ' + R + 'V' + n(b - k - f) + 'Q' + n(a) + ' ' + n(b - k) + ' ' + n(a - f) + ' ' + n(b - k) + 'H' + n(a - k + q) + 'Q' + n(a - k) + ' ' + n(b - k) + ' ' + n(a - k) + ' ' + n(b - k + q) + 'V' + n(b - f) + 'Q' + n(a - k) + ' ' + n(b) + ' ' + n(a - k - f) + ' ' + n(b) + 'H' + R + 'Q0 ' + n(b) + ' 0 ' + n(b - R) + 'V' + R + 'Q0 0 ' + R + ' 0Z';
  }
  (function () {
    if (!W.customElements || !W.HTMLElement || W.customElements.get('cs-cut')) return;
    function draw(e) {
      var g = e.parentNode, m = g && g.querySelector('.cs-mid'), B = g ? [].slice.call(g.querySelectorAll('.cs-mk')) : []; if (!m || B.length !== 4) return;
      var o = g.getBoundingClientRect(), w = o.width, r0 = B[0].getBoundingClientRect(), r2 = B[2].getBoundingClientRect(); if (!(w > 0) || !(r0.height > 0)) return;
      var top = r0.height, low = r2.height, a = r0.width, gy = r2.top - r0.bottom, h = top + gy + low, half = 48, sig = [w, top, low, a].join(); if (e.__sig === sig) return; e.__sig = sig;
      m.style.top = (top + gy / 2) + 'px'; var k = half + 7 - gy / 2;
      e.innerHTML = '<svg width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '"><defs>' + B.map(function (b, i) { var c = W.getComputedStyle(b), x = c.getPropertyValue('--bx-k').trim(); return '<radialGradient id="csf' + i + '" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="' + a * 1.15 + '"><stop offset="0" stop-color="' + x + '" stop-opacity=".34"/><stop offset="1" stop-color="' + x + '" stop-opacity=".05"/></radialGradient><linearGradient id="css' + i + '" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="' + a * .8 + '" y2="' + (i < 2 ? top : low) + '"><stop offset="0" stop-color="' + x + '"/><stop offset="1" stop-color="' + x + '" stop-opacity=".42"/></linearGradient>'; }).join('') + '</defs>' +
        B.map(function (b, i) { var R = i % 2, D2 = i > 1, d = cutPath(a, D2 ? low : top, k); return '<g transform="translate(' + (R ? w : 0) + ' ' + (D2 ? h : 0) + ') scale(' + (R ? -1 : 1) + ' ' + (D2 ? -1 : 1) + ')"><path d="' + d + '" fill="#101416"/><path d="' + d + '" fill="url(#csf' + i + ')" stroke="url(#css' + i + ')" stroke-width="1.5"/></g>'; }).join('') + '</svg>';
      g.classList.add('is-cut');
    }
    class C extends W.HTMLElement {
      connectedCallback() { var e = this; draw(e); if (W.ResizeObserver) { e.__ro = new W.ResizeObserver(function () { draw(e); }); e.__ro.observe(e.parentNode); } }
      disconnectedCallback() { if (this.__ro) this.__ro.disconnect(); }
    }
    W.customElements.define('cs-cut', C);
  })();
  function helpers() {
    var CN = W.StudioConnect, tx = W.StudioStyle && W.StudioStyle.rowHTML ? W.StudioStyle.rowHTML() : '';
    var cn = CN && CN.open ? '<button type="button" class="bx-t bx-low bx-k-grey cs-wl cs-cn" data-h="connect"><span class="bx-i cs-wl-i"><svg ' + SV + '>' + CN.icon() + '</svg></span><span class="cs-wl-tx"><span class="cs-wl-1">' + esc(CN.title()) + '</span></span></button>' : '';
    return tx || cn ? '<div class="bx-g cs-do2' + (tx && cn ? '' : ' is-one') + '">' + tx + cn + '</div>' : '';
  }
  function door(k, ico, a, b) { return '<button type="button" class="bx-t bx-low bx-3 bx-k-grey cs-door" data-h="' + k + '"><span class="bx-i" aria-hidden="true">' + ico + '</span><span class="cs-mk-tx"><b>' + esc(t(a)) + '</b><small>' + esc(t(b)) + '</small></span></button>'; }
  var DOTS = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="4" y="10" width="4" height="4" rx="1.300"/><rect x="10" y="10" width="4" height="4" rx="1.300"/><rect x="16" y="10" width="4" height="4" rx="1.300"/></svg>', BOXI = '<svg ' + SV + '><path d="M3.500 7.500A2 2 0 0 1 5.500 5.500h4l2 2.500h7a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/></svg>';
  /* one folder: up to three of its newest pictures like cards in a hand, its name and how much is in it */
  var FHUE = {vid: 'blue', pho: 'green', idea: 'yellow', sav: 'pink'};
  function folder(k, l, foot) {
    var n = l.length, pics = l.filter(function (x) { return x.img || x.card && !/^<div class="cv nf"/.test(S.cover(x.card)); }).slice(0, 3);   /* only real pictures */
    var art = pics.length ? pics.map(function (x) { return x.card ? '<span class="cs-fc">' + S.cover(x.card) + '</span>' : '<span class="cs-fc" style="background-image:url(&quot;' + esc(x.img) + '&quot;)"></span>'; }).reverse().join('') : '<span class="bx-i cs-fi">' + ICO[k === 'sav' ? 'mark' : k === 'idea' ? 'heart' : k === 'pho' ? 'pic' : 'film'] + '</span>';
    return '<button type="button" class="bx-t bx-low bx-3 cs-fold bx-k-' + FHUE[k] + (foot && k === 'idea' ? ' bx-el' : foot && k === 'sav' ? ' bx-er' : '') + '" data-h="csFold" data-s="' + k + '" aria-label="' + esc(t(k) + ': ' + n) + '"><span class="cs-fa n' + pics.length + '" aria-hidden="true">' + art + '</span><span class="cs-ft"><b>' + esc(t(k)) + '</b><small>' + n + '</small></span></button>';
  }
  function headHTML(a) {
    var h = a.handle || '', f = +a.followers || 0, nm = a.name || h || '', acc = W.StudioAcc && W.StudioAcc.list ? W.StudioAcc.list().length : 1;
    return '<header class="bx-t bx-top cs-head"><button type="button" class="cs-av" data-h="accounts" aria-label="' + esc(t('switchA') + (nm ? ': ' + nm : '')) + '">' + (W.StudioAcc ? W.StudioAcc.avatar(a, 84) : '') + '</button>' +
      '<div class="cs-who"><button type="button" class="cs-name" data-h="accounts" aria-label="' + esc(t('switchA') + (nm ? ': ' + nm : '')) + '"><b>' + esc(nm) + '</b>' + (acc ? '<span aria-hidden="true">▾</span>' : '') + '</button>' +
      (h ? '<p class="cs-handle">' + esc(h) + (f ? ' · ' + esc(t('followers', {n: S.fmtViews(f)})) : '') + '</p>' : '<button type="button" class="cs-handle cs-add" data-h="accounts">' + esc(t('noHandle')) + '</button>') +
      (a.bio ? '<p class="cs-bio">' + esc(a.bio) + '</p>' : '') + '</div></header>';
  }
  function html() {
    var SH = W.StudioShelf;
    /* 1 Jan 2027, late (Emmanuel: "when someone opens the app, they see everything ... without having to scroll down ... more impressive things ...
       at the top"): what you can make, your videos, the time, the two doors: all on one phone screen. What needs the person, or is being made, comes first */
    return '<section class="bx cs cs-one">' + (SH && SH.nextHTML ? SH.nextHTML() + (SH.nowHTML ? SH.nowHTML() : '') : '') + doing() + (SH ? SH.html() + (SH.roomHTML ? SH.roomHTML() : '') : '') + '<div class="bx-g cs-doors">' + door('csMine', BOXI, 'mine', 'mineS') + door('csMore', DOTS, 'more', 'moreS') + '</div></section>';
  }
  /* the two doors */
  function mineHTML(a) { a = a || {}; var l = lists(a); return '<div class="bx cs">' + headHTML(a) + '<div class="bx-g cs-fg">' + SUBS.map(function (k) { return folder(k, l[k], true); }).join('') + '</div></div>'; }
  function moreHTML() { return '<div class="bx cs"><div class="bx-g">' + (W.StudioMe && W.StudioMe.front ? W.StudioMe.front() : '') + (W.StudioPlan ? W.StudioPlan.aiHTML() + W.StudioPlan.tileHTML() : '') + '</div>' + helpers() + (W.StudioTour ? W.StudioTour.endHTML() : '') + '</div>'; }
  function doorPage(a, k) { var P = W.StudioPages; if (!P) return false; P.push(k, {title: t(k), cls: 'cs-fpg', html: k === 'mine' ? mineHTML(a) : moreHTML()}); return true; }
  /* a folder opened: its own page with every tile, each with its X; it stays true while something is deleted or arrives */
  var FOLD = '';
  function foldHTML(a, sub) { if (SUBS.indexOf(sub) < 0) sub = 'vid'; var l = lists(a || {})[sub]; return '<div class="bx cs" data-sub="' + sub + '">' + (l.length ? '<div class="bx-g cs-grid">' + l.map(tile).join('') + '</div>' : empty(sub)) + '</div>'; }
  function openFold(a, sub) {
    var P = W.StudioPages; if (!P || SUBS.indexOf(sub) < 0) return false; FOLD = sub;
    P.push('folder', {title: t(sub), cls: 'cs-fpg', html: foldHTML(a, sub), onClose: function () { FOLD = ''; }}); return true;
  }
  function refold() {
    var P = W.StudioPages, el = P && P.get && FOLD ? P.get('folder') : null, b = el && el.querySelector('.st-pg-b'); if (!b) return;
    var h = foldHTML(W.StudioAcc && W.StudioAcc.cur ? W.StudioAcc.cur() : null, FOLD); if (b.__k !== h) { b.__k = h; b.innerHTML = h; }
  }
  LIS.push(refold);
  LIS.push(function () { var P = W.StudioPages, el = P && P.get && P.get('mine'), b = el && el.querySelector('.st-pg-b'); if (b) b.innerHTML = mineHTML(W.StudioAcc && W.StudioAcc.cur ? W.StudioAcc.cur() : null); });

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
      '<button type="button" class="bx-btn" data-cs="again">' + esc(t('again')) + '</button></div>',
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
  /* ---------- the X: really delete one thing, at its source ---------- */
  /* one write to the camera's own store (lowi-studio-cam / kv): fn gets the store and may put or delete in it */
  function kvEdit(fn) {
    return openOld('lowi-studio-cam').then(function (db) {
      return new Promise(function (ok) { var done = false; try { if (!db || !db.objectStoreNames.contains('kv')) return ok(false); var tx = db.transaction('kv', 'readwrite'); fn(tx.objectStore('kv'), function () { done = true; });
        tx.oncomplete = function () { try { db.close(); } catch (e) { } ok(done); }; tx.onerror = tx.onabort = function () { try { db.close(); } catch (e) { } ok(false); }; } catch (e) { ok(false); } });
    });
  }
  /* a note of a video or photo made with the camera: out of the list 'made' (the file in the phone's gallery is not the app's to touch) */
  function rmMade(id) {
    return kvEdit(function (st, hit) { var q = st.get('made'); q.onsuccess = function () { var l = arr(q.result), k = l.filter(function (x) { return !x || x.id !== id; }); if (k.length === l.length) return; st.put(k, 'made'); hit(); }; });
  }
  /* a picture or clip of the camera's tray, with its file: what the tray's own X does (studio/cam.js trayDrop). The one in use goes
     with it: the next picture is in use then, a clip leaves none in use. The last picture also takes the old single picture ('still') */
  function rmTray(kind, id) {
    var m = kind === 'pic' ? 'photo' : 'broll';
    return kvEdit(function (st, hit) { var q = st.get('tray.' + m); q.onsuccess = function () {
      var l = arr(q.result), i = -1; l.forEach(function (x, n) { if (x && x.id === id) i = n; }); if (i < 0) return;
      l.splice(i, 1); st.put(l, 'tray.' + m); hit(); if (m === 'photo' && !l.length) st.delete('still');
      var s = st.get('sel.' + m); s.onsuccess = function () { if (s.result !== id) return; var nx = m === 'photo' ? l[Math.min(i, l.length - 1)] : null; if (nx && nx.id) st.put(nx.id, 'sel.photo'); else if (m === 'photo') st.delete('sel.photo'); else st.put('', 'sel.broll'); }; }; });
  }
  /* a Talking recording: the phone's copy (lowi-spoken / takes: the video, its finished copy, its picture). studio/spoken.js drops its
     own copy too, so the feed and the cards agree; without it the record is deleted here */
  function rmTake(id) {
    var sp = W.StudioSpoken, own = function () { return openOld('lowi-spoken').then(function (db) { return new Promise(function (ok) { try { if (!db || !db.objectStoreNames.contains('takes')) return ok(); var tx = db.transaction('takes', 'readwrite'); tx.objectStore('takes').delete(id); tx.oncomplete = tx.onerror = tx.onabort = function () { try { db.close(); } catch (e) { } ok(); }; } catch (e) { ok(); } }); }); };
    return Promise.resolve(sp && sp.drop ? sp.drop(id) : own()).then(function () { return openOld('lowi-spoken'); }).then(function (db) {   /* read back: gone? */
      return new Promise(function (ok) { try { if (!db || !db.objectStoreNames.contains('takes')) return ok(true); var q = db.transaction('takes', 'readonly').objectStore('takes').get(id); q.onsuccess = function () { try { db.close(); } catch (e) { } ok(!q.result); }; q.onerror = function () { ok(false); }; } catch (e) { ok(false); } }); });
  }
  /* a text: every liked, saved and noted copy of it and the texts to film with these words that have no recording, on the account
     (studio/accounts.js textDel: saved, sent to the cloud copy, and marked so another phone cannot bring it back) */
  function rmText(a, text) {
    var acc = W.StudioAcc, has = {}, key = norm(text).toLowerCase(); if (!acc || !acc.textDel || !key) return false;
    if (DATA.acc === (a && a.id)) DATA.takes.forEach(function (k) { has[k.textId] = 1; });
    var sids = arr(a && a.spoken).filter(function (x) { return x && x.id && !has[x.id] && norm(x.text).toLowerCase() === key; }).map(function (x) { return x.id; });
    return acc.textDel(text, sids) > 0;
  }
  function remove(a, k, id, text) {
    var v = W.StudioVM, p;
    try {
      if (k === 'made') p = rmMade(id);
      else if (k === 'clip' || k === 'pic') p = rmTray(k, id);
      else if (k === 'take') p = rmTake(id);
      /* a B-roll: its video file, its cut parts and its place on the shelf (studio/video-machine.js del) */
      else if (k === 'roll') p = v && v.del ? v.del(id).then(function () { return !v.rolls().some(function (r) { return r.id === id; }); }) : false;
      else if (k === 'talk' || k === 'saved' || k === 'liked') p = rmText(a, text);
      /* a Saved video: out of the person's own Swipe file (studio/index.html shareDel) */
      else if (k === 'card') p = S.shareDel ? S.shareDel(id) : false;
    } catch (e) { p = false; }
    return Promise.resolve(p).then(function (ok) {
      if (!ok) return false;
      ['t' + id].forEach(function (u) { if (URLS[u]) { try { URL.revokeObjectURL(URLS[u]); } catch (e) { } delete URLS[u]; } });
      if (k === 'roll' || k === 'talk' || k === 'saved' || k === 'liked' || k === 'card') { LIS.forEach(function (f) { try { f(); } catch (e) { } }); return true; }
      return load(a, true).then(function () { return true; });   /* read the phone again: the tile only leaves when the thing is gone */
    }, function () { return false; });
  }
  /* one tap arms the X (red, "Delete?"), a second one within 4 s deletes; any other tap, Escape or the 4 s take the red away */
  var ARM = null, ARM_T = 0, BUSY = false, ARM_MS = 4000;
  function disarm() { clearTimeout(ARM_T); var b = ARM; ARM = null; if (!b) return; b.classList.remove('is-sure'); if (b.__lab) b.setAttribute('aria-label', b.__lab); var s = b.querySelector('span'); if (s) s.textContent = '×'; }
  function arm(b) { disarm(); ARM = b; b.__lab = b.getAttribute('aria-label'); b.classList.add('is-sure'); b.setAttribute('aria-label', t('delAgain')); var s = b.querySelector('span'); if (s) s.textContent = t('delQ'); ARM_T = setTimeout(disarm, ARM_MS); }
  function later(f) { setTimeout(function () { (W.requestAnimationFrame || setTimeout)(function () { setTimeout(f, 0); }); }, 0); }
  function tapX(b) {
    if (BUSY) return; if (ARM !== b) return arm(b);
    var grid = b.closest('.cs-grid'), cell = b.closest('.cs-cell'), at = grid && cell ? Array.prototype.indexOf.call(grid.children, cell) : 0;
    var a = W.StudioAcc && W.StudioAcc.cur ? W.StudioAcc.cur() : null, k = b.getAttribute('data-csx'), id = b.getAttribute('data-id') || '', tx = b.getAttribute('data-tx') || '';
    disarm(); BUSY = true; b.disabled = true;
    remove(a, k, id, tx).then(function (ok) {
      BUSY = false; if (b.isConnected) b.disabled = false;
      if (S.toast) S.toast(t(ok ? 'gone' : 'delFail'));
      if (!ok) return;
      /* the tile that took its place (else the last one, else the tab) gets the focus, without the page jumping */
      later(function () { var g = D.querySelector('.cs .cs-grid'), n = g ? g.children.length : 0, c = n ? g.children[Math.min(at, n - 1)] : null, el = c ? c.querySelector('.cs-tile') : D.getElementById('back'); if (el) try { el.focus({preventScroll: true}); } catch (e) { } });
    });
  }
  if (D.addEventListener) {
    D.addEventListener('click', function (e) { var b = e.target && e.target.closest ? e.target.closest('.cs-x') : null; if (!b) { if (ARM) disarm(); return; } e.preventDefault(); e.stopPropagation(); tapX(b); }, true);
    D.addEventListener('keydown', function (e) { if (e.key === 'Escape' && ARM) disarm(); });
  }
  W.StudioSpace = {html: html, fold: openFold, foldHTML: foldHTML, folded: function () { return FOLD; }, load: load, counts: counts, lists: lists, openMade: openMade, useTray: useTray, remove: remove, _tapX: tapX, door: doorPage, mineHTML: mineHTML, moreHTML: moreHTML, subs: SUBS, t: t, _T: T,
    on: function (f) { if (typeof f === 'function') LIS.push(f); }, data: function () { return DATA; },
    /* 16 Dec 2026 (creator-style): the camera opens with this text on the video */
    film: function (text) { toCam({text: text}); go(); }};
})(window, document);
