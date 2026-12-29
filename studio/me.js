/* studio/me.js (29 Dec 2026, night): "You in your videos": the person's own photos and voice, kept once and sent along with every
   video their assistant makes (the owner's brief of that evening: "The person's face comes from the app. Never a random person",
   "The voice must fit the person, or be their own cloned voice", "People must not have to upload their image into" the assistant).
   - Photos: up to five. The first one shows the face. Taken here, chosen here, or with one tap from what the app already has: the
     profile picture, the photos for "Make a video", the person's own Studio videos (a sharp picture out of the video).
     A small face finder on this phone looks before anything goes up: nobody on it, or several people, is said at once.
   - Voice: woman, man or neutral (from the profile where it says so), with the personality type; or the person's own voice from
     half a minute read aloud here or a voice message, only after their tick, only from 18.
   - Both lie in the person's private file store (supabase/functions/studio-mcp: me_get, me_add, me_set, me_clear) and go along with
     a job as person-1.jpg, person-2.jpg, voice.wav. "Delete everything" empties it; deleting the account does too.
   StudioMe.card()    the row that says who is in the video, for the rooms
   StudioMe.front()   the same row on the Studio's front page: "More photos of you"
   StudioMe.ready(o)  right before a video is sent: takes the profile picture by itself if it shows one face; asks only for what is
                      missing. Resolves {alone: true} for a video without a person, null when the person went back.
   Nothing here opens by itself. Style: studio/connect.css (.me-*). The words never name the assistant ({n} is filled in). */
(function () {
  'use strict';
  var W = window, D = document, S = W.STUDIO, C = W.StudioConnectCore, P = W.StudioPages, CN = W.StudioConnect;
  if (!S || !C || !P || !CN || W.StudioMe) return;
  var L = C.langOf(S.L), LI = {en: 0, de: 1, es: 2}[L], esc = S.esc, PID = 'me', PERS = C.PERS, MP = '../vendor/mediapipe-0.10.14/';
  var T = {
    title: ['You in your videos', 'Du in deinen Videos', 'Tú en tus vídeos'],
    rowS: ['Your photos and your voice', 'Deine Fotos und deine Stimme', 'Tus fotos y tu voz'],
    lead: ['So it is really you in the video, not somebody else.', 'Damit wirklich du im Video bist und nicht irgendwer.', 'Para que en el vídeo salgas tú de verdad y no otra persona.'],
    askFace: ['Which photo shows you?', 'Auf welchem Foto bist du?', '¿En qué foto sales tú?'],
    askVoice: ['How should the voice sound?', 'Wie soll die Stimme klingen?', '¿Cómo debe sonar la voz?'],
    face: ['Your photos', 'Deine Fotos', 'Tus fotos'],
    faceTip: ['Your face from the front, in daylight. A second one with your hands helps too.', 'Dein Gesicht von vorn, bei Tageslicht. Ein zweites mit deinen Händen hilft auch.', 'Tu cara de frente, con luz de día. Otra con tus manos también ayuda.'],
    selfie: ['Take a selfie', 'Selfie machen', 'Hacer un selfi'], pick: ['Choose a photo', 'Foto wählen', 'Elegir una foto'],
    have: ['Already in your app. Tap to use it:', 'Schon in deiner App. Antippen zum Nehmen:', 'Ya en tu app. Toca para usarla:'],
    del1: ['Delete', 'Löschen', 'Borrar'], sure: ['Really?', 'Sicher?', '¿Seguro?'], photoN: ['Photo {i}', 'Foto {i}', 'Foto {i}'],
    aProf: ['Your profile picture', 'Dein Profilbild', 'Tu foto de perfil'], aOwn: ['One of your pictures', 'Eins deiner Bilder', 'Una de tus imágenes'],
    looking: ['Looking at the photo …', 'Ich schaue das Foto an …', 'Miro la foto …'],
    noFace: ['No face to see on this one. Take one where you are easy to see.', 'Darauf ist kein Gesicht zu sehen. Nimm eins, auf dem man dich gut sieht.', 'Ahí no se ve ninguna cara. Elige una en la que se te vea bien.'],
    many: ['Several people are on this one. Take one with only you.', 'Darauf sind mehrere Leute. Nimm eins, auf dem nur du bist.', 'Ahí salen varias personas. Elige una en la que salgas solo tú.'],
    noFaceLeft: ['Your face is on none of the photos that are left. Add one with your face.', 'Auf den übrigen Fotos ist dein Gesicht nicht zu sehen. Nimm eins mit Gesicht dazu.', 'En las fotos que quedan no se ve tu cara. Añade una con tu cara.'],
    voice: ['Your voice', 'Deine Stimme', 'Tu voz'],
    woman: ['Woman', 'Frau', 'Mujer'], man: ['Man', 'Mann', 'Hombre'], neutral: ['Neutral', 'Neutral', 'Neutra'],
    own: ['Your own voice', 'Deine eigene Stimme', 'Tu propia voz'],
    ownS: ['Read half a minute aloud. {n} tries to copy your voice from it. If it cannot do that for free, it takes one that fits you and tells you.', 'Lies eine halbe Minute vor. {n} versucht, deine Stimme danach nachzumachen. Geht das nicht kostenlos, nimmt es eine passende und sagt es dir.', 'Lee medio minuto en voz alta. {n} intenta copiar tu voz con eso. Si no puede hacerlo gratis, usa una que te vaya bien y te lo dice.'],
    ownStart: ['Use my own voice', 'Meine eigene Stimme nehmen', 'Usar mi propia voz'],
    yes: ['This is my voice. It may be copied for my videos.', 'Das ist meine Stimme. Sie darf für meine Videos nachgemacht werden.', 'Esta es mi voz. Se puede copiar para mis vídeos.'],
    yesFirst: ['Tick the box first.', 'Setz zuerst den Haken.', 'Marca primero la casilla.'],
    readT: ['Read this aloud:', 'Lies das laut vor:', 'Lee esto en voz alta:'],
    read: ['Hi, this is my own voice. It may be copied for my cooking videos and for nothing else. Today I am making something easy. First I cut the vegetables, then the pan gets hot. Do you know that moment when the whole kitchen suddenly smells good? That is my favourite part. Then I sit down, take the first bite, and for a minute nobody is allowed to talk to me. And what are you eating tonight?',
      'Hallo, das ist meine eigene Stimme. Sie darf für meine Kochvideos nachgemacht werden und für nichts anderes. Heute mache ich etwas Einfaches. Erst schneide ich das Gemüse, dann wird die Pfanne heiß. Kennst du den Moment, wenn es plötzlich in der ganzen Küche gut riecht? Den mag ich am liebsten. Dann setze ich mich hin, nehme den ersten Bissen, und eine Minute lang darf mich keiner ansprechen. Und was gibt es heute bei dir?',
      'Hola, esta es mi propia voz. Se puede copiar para mis vídeos de cocina y para nada más. Hoy hago algo fácil. Primero corto las verduras y luego se calienta la sartén. ¿Conoces ese momento en el que de repente toda la cocina huele bien? Es mi parte favorita. Después me siento, doy el primer bocado y durante un minuto nadie me puede hablar. ¿Y tú, qué cenas hoy?'],
    rec: ['Record', 'Aufnehmen', 'Grabar'], stop: ['Stop', 'Stopp', 'Parar'], note: ['Choose a voice message', 'Sprachnachricht wählen', 'Elegir un mensaje de voz'],
    saving: ['Saving …', 'Wird gespeichert …', 'Guardando …'], have1: ['Your voice is saved ({s} seconds).', 'Deine Stimme ist gespeichert ({s} Sekunden).', 'Tu voz está guardada ({s} segundos).'],
    delV: ['Delete my voice', 'Meine Stimme löschen', 'Borrar mi voz'],
    short: ['That was too short. Read at least ten seconds.', 'Das war zu kurz. Lies mindestens zehn Sekunden.', 'Ha sido muy corto. Lee al menos diez segundos.'],
    quiet: ['Nothing could be heard. Go closer to the phone and try again.', 'Es war nichts zu hören. Geh näher ans Handy und versuch es noch mal.', 'No se ha oído nada. Acércate al móvil e inténtalo otra vez.'],
    noMic: ['The microphone is off for this app. Choose a voice message instead.', 'Das Mikrofon ist für diese App aus. Wähl stattdessen eine Sprachnachricht.', 'El micrófono está desactivado para esta app. Elige un mensaje de voz.'],
    noSound: ['This file has no sound that works here. Choose another one.', 'Diese Datei geht hier nicht. Nimm eine andere Aufnahme.', 'Este archivo no funciona aquí. Elige otra grabación.'],
    from18: ['Your own voice works from 18.', 'Die eigene Stimme geht ab 18.', 'La voz propia funciona a partir de los 18.'],
    used: ['Your last video had the voice “{v}”. The next one takes it again.', 'Dein letztes Video hatte die Stimme „{v}“. Das nächste nimmt sie wieder.', 'Tu último vídeo tenía la voz «{v}». El siguiente la usa otra vez.'],
    other: ['Take another voice', 'Andere Stimme nehmen', 'Usar otra voz'], otherOk: ['The next video gets a new one.', 'Das nächste Video bekommt eine neue.', 'El siguiente vídeo tendrá una nueva.'],
    fine: ['Only for your videos. {n} gets your photos and your voice only when you have a video made. Everything can be deleted here at any time.', 'Nur für deine Videos. {n} bekommt deine Fotos und deine Stimme nur, wenn du ein Video machen lässt. Löschen kannst du hier jederzeit alles.', 'Solo para tus vídeos. {n} recibe tus fotos y tu voz solo cuando mandas hacer un vídeo. Aquí puedes borrarlo todo cuando quieras.'],
    wipe: ['Delete all photos and my voice', 'Alle Fotos und meine Stimme löschen', 'Borrar todas las fotos y mi voz'], wipeSure: ['Really delete everything?', 'Wirklich alles löschen?', '¿Borrarlo todo de verdad?'], wiped: ['Deleted.', 'Gelöscht.', 'Borrado.'],
    needP: ['First take a photo of you.', 'Nimm zuerst ein Foto von dir.', 'Primero elige una foto tuya.'], needV: ['Tap how the voice should sound.', 'Tipp an, wie die Stimme klingen soll.', 'Toca cómo debe sonar la voz.'],
    next: ['Go on', 'Weiter', 'Seguir'], alone: ['Without me: only the food', 'Ohne mich: nur das Essen', 'Sin mí: solo la comida'],
    fail: ['That did not work. Please try again.', 'Das hat nicht geklappt. Bitte noch mal.', 'No ha funcionado. Inténtalo otra vez.'],
    signIn: ['Sign in to save your photos and your voice.', 'Melde dich an, um Fotos und Stimme zu speichern.', 'Inicia sesión para guardar tus fotos y tu voz.'], signB: ['Sign in', 'Anmelden', 'Iniciar sesión'],
    fT: ['More photos of you', 'Mehr Fotos von dir', 'Más fotos tuyas'], fS: ['So it is really you in your AI videos.', 'Damit in KI-Videos wirklich du zu sehen bist.', 'Para que en tus vídeos con IA salgas tú.'],
    fGo: ['+ Photo', '+ Foto', '+ Foto'], fFull: ['Your photos', 'Deine Fotos', 'Tus fotos'],
    cT: ['You in the video', 'Du im Video', 'Tú en el vídeo'], cEdit: ['Change', 'Ändern', 'Cambiar'], cNone: ['Add your photo and voice', 'Foto und Stimme festlegen', 'Añade tu foto y tu voz'],
    c1: ['1 photo', '1 Foto', '1 foto'], cN: ['{i} photos', '{i} Fotos', '{i} fotos'], cP: ['your profile picture', 'dein Profilbild', 'tu foto de perfil'],
    cV: ['voice: {v}', 'Stimme: {v}', 'voz: {v}'], cOwn: ['your own voice', 'deine eigene Stimme', 'tu propia voz'], cNoV: ['voice still open', 'Stimme noch offen', 'voz por elegir']
  };
  function t(k, o) { var x = T[k] ? T[k][LI] : k; o = o || {}; o.n = C.HELPER.name; return x.replace(/\{(\w+)\}/g, function (m, a) { return o[a] == null ? m : String(o[a]); }); }
  function top() { try { return W.parent && W.parent !== W && W.parent.location.origin === W.location.origin ? W.parent : W; } catch (e) { return W; } }
  function user() { try { var r = top().LowiR2, s = r && r.S && r.S(); return s && s.user || {}; } catch (e) { return {}; } }
  function typeOf() { try { var m = top().LowiMbti, x = m && m.get ? String(m.get() || '').toUpperCase() : ''; return /^[EI][NS][TF][JP]$/.test(x) ? x : ''; } catch (e) { return ''; } }
  function whoOf() { return {f: 'woman', m: 'man'}[user().gender] || ''; }
  /* from 18: a birthday that says younger closes the own voice; no birthday known: the tick stands for it */
  function minor() { var b = String(user().bday || ''), d = b ? new Date(b + (b.length === 10 ? 'T12:00:00' : '')) : null; if (!d || isNaN(d)) return false; var e = new Date(); e.setFullYear(e.getFullYear() - 18); return d > e; }

  /* ---------- what the server keeps ---------- */
  var ME = null, KNOWN = false, LOADING = null, LIS = [];
  function took(j) { var m = j && j.me || {}; ME = {photos: Array.isArray(m.photos) ? m.photos : [], who: m.voice && m.voice.who || '', type: m.voice && m.voice.type || '', sample: m.sample || null, used: m.used || null}; KNOWN = true; cards(); return ME; }
  function load(again) {
    if (LOADING) return LOADING; if (KNOWN && !again) return Promise.resolve(ME);
    LOADING = CN.call({action: 'me_get'}).then(function (j) { LOADING = null; return took(j); }, function (e) { LOADING = null; throw e; }); return LOADING;
  }
  function set(patch) { return CN.call(Object.assign({action: 'me_set'}, patch)).then(took); }
  function put(url, blob, type) { return fetch(url, {method: 'PUT', headers: {'Content-Type': type, 'x-upsert': 'true'}, body: blob}).then(function (r) { if (!r.ok) throw new Error('fail'); }); }
  function names() { return ME ? ME.photos.map(function (p) { return p.name; }) : []; }

  /* ---------- pictures ---------- */
  function img(src) { return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { no(new Error('img')); }; i.src = src; }); }
  function draw(i, w, h) { var k = Math.min(1, 1440 / Math.max(w, h, 1)), c = D.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); return c; }
  function jpg(c) { return new Promise(function (ok, no) { c.toBlob(function (b) { if (b) ok(b); else no(new Error('img')); }, 'image/jpeg', 0.9); }); }
  function ofBlob(b) { var u = URL.createObjectURL(b); return img(u).then(function (i) { var c = draw(i, i.naturalWidth, i.naturalHeight); URL.revokeObjectURL(u); return c; }, function (e) { URL.revokeObjectURL(u); throw e; }); }
  function ofUrl(u) { return /^(data|blob):/.test(u) ? img(u).then(function (i) { return draw(i, i.naturalWidth, i.naturalHeight); }) : fetch(u).then(function (r) { if (!r.ok) throw new Error('img'); return r.blob(); }).then(ofBlob); }
  /* a sharp picture out of the person's own video: three places are tried until one shows exactly one face */
  function ofFilm(b) {
    return new Promise(function (ok, no) {
      var v = D.createElement('video'), u = URL.createObjectURL(b), at = [0.12, 0.35, 0.6], i = -1, first = null, done = function (f, x) { clearTimeout(tm); URL.revokeObjectURL(u); f(x); }, tm = setTimeout(function () { if (first) done(ok, first); else done(no, new Error('img')); }, 20000);
      var go = function () { i++; if (i >= at.length) return first ? done(ok, first) : done(no, new Error('img')); v.currentTime = Math.max(0.05, (v.duration || 1) * at[i]); };
      v.muted = true; v.playsInline = true; v.preload = 'auto'; v.onloadeddata = function () { v.onloadeddata = null; go(); }; v.onerror = function () { done(no, new Error('img')); };
      v.onseeked = function () { var c = draw(v, v.videoWidth, v.videoHeight); first = first || c; count(c).then(function (n) { if (n === 1 || n === -1) done(ok, c); else go(); }); }; v.src = u;
    });
  }
  /* how many faces: on this phone only. -1 = the finder did not start (an old phone): then the person's own eye counts */
  var FIND = null;
  function finder() {
    return FIND || (FIND = import(new URL(MP + 'vision_bundle.mjs', D.baseURI).href).then(function (mp) {
      return mp.FilesetResolver.forVisionTasks(new URL(MP + 'wasm', D.baseURI).href).then(function (f) { return mp.FaceLandmarker.createFromOptions(f, {baseOptions: {modelAssetPath: new URL(MP + 'face_landmarker.task', D.baseURI).href, delegate: 'CPU'}, runningMode: 'IMAGE', numFaces: 3, minFaceDetectionConfidence: 0.5}); });
    }).catch(function (e) { FIND = null; throw e; }));
  }
  function widths(f, c) { var r = f.detect(c); return (r && r.faceLandmarks || []).map(function (l) { var a = 1, b = 0; l.forEach(function (p) { a = Math.min(a, p.x); b = Math.max(b, p.x); }); return {w: (b - a) * c.width, x: (a + b) / 2 * c.width, y: (l[1] || l[0]).y * c.height}; }); }
  /* somebody a few steps away is too small for the finder in the whole photo: then it looks at six overlapping parts */
  function parts(f, c) {
    var out = [], k = 0.62, w = Math.round(c.width * k), h = Math.round(c.height * k);
    [[0, 0], [1, 0], [0.5, 0], [0, 1], [1, 1], [0.5, 0.5]].forEach(function (p) {
      var x = Math.round((c.width - w) * p[0]), y = Math.round((c.height - h) * p[1]), d = D.createElement('canvas'); d.width = w; d.height = h; d.getContext('2d').drawImage(c, x, y, w, h, 0, 0, w, h);
      widths(f, d).forEach(function (a) { a.x += x; a.y += y; if (!out.some(function (b) { return Math.abs(a.x - b.x) < Math.max(a.w, b.w) && Math.abs(a.y - b.y) < Math.max(a.w, b.w); })) out.push(a); }); });
    return out;
  }
  /* people far in the background do not count: only faces at least half as big as the biggest one */
  function count(c) {
    var late = new Promise(function (ok) { setTimeout(function () { ok(-1); }, 20000); });
    return Promise.race([finder().then(function (f) { var l = widths(f, c); if (!l.length) l = parts(f, c); if (!l.length) return 0; var m = Math.max.apply(null, l.map(function (a) { return a.w; })); return l.filter(function (a) { return a.w >= m / 2; }).length; }), late]).catch(function () { return -1; });
  }
  /* which picture of the app became which photo (it is not offered twice), and that the person deleted one: then nothing is taken by itself any more */
  var TK = 'lowi.me.took', NO = 'lowi.me.noauto';
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k) || ''; if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) { } return ''; }
  function sig(u) { var h = 5381, i, st = Math.max(1, Math.floor(u.length / 400)); for (i = 0; i < u.length; i += st) h = (h * 33 ^ u.charCodeAt(i)) >>> 0; return u.length + '.' + h.toString(36); }
  function takenMap() { try { return JSON.parse(ls(TK) || '{}') || {}; } catch (e) { return {}; } }
  function took1(img) { var m = takenMap(), l = names(), o = {}; l.forEach(function (n) { if (m[n]) o[n] = m[n]; }); if (l.length) o[l[l.length - 1]] = sig(img); ls(TK, JSON.stringify(o)); }
  function isTaken(img) { var m = takenMap(), g = sig(img); return names().some(function (n) { return m[n] === g; }); }
  /* one photo in: looked at, then up. The first must show one face; later ones may show hands or the whole person */
  function add(canvas) {
    return count(canvas).then(function (n) {
      if (n > 1) throw new Error('many'); if (n === 0 && !ME.photos.length) throw new Error('noFace');
      return Promise.all([jpg(canvas), CN.call({action: 'me_add', what: 'photo'})]).then(function (r) { return put(r[1].url, r[0], 'image/jpeg').then(function () { ls(NO, ''); return set({photos: names().concat([r[1].name])}); }); });
    });
  }
  /* the profile picture, the sharpest there is */
  function profile() {
    var u = user(), a = String(u.avatarUrl || ''), l = [];
    if (/^https:\/\//.test(a)) { var m = /^(.+\/avatar-\d+-hd)(?:-\d+x\d+)?\.jpg$/.exec(a); if (m) l.push(m[1] + '-big.jpg'); l.push(a);   /* 29 Dec 2026: the whole photo, as it was uploaded (avatar-photo.js) */ }
    if (/^data:image\//.test(u.avatar || '')) l.push(u.avatar);
    return l;
  }
  function firstOf(l) { return l.length ? ofUrl(l[0]).catch(function () { return firstOf(l.slice(1)); }) : Promise.reject(new Error('img')); }
  /* what the app already has: the profile picture, the photos of "Make a video", the person's own Studio pictures */
  function haves() {
    var out = [], pr = profile(), AM = W.StudioAiMedia, SP = W.StudioSpace, V = W.StudioVM, seen = {};
    if (pr.length) out.push({k: 'prof', img: pr[pr.length - 1], label: t('aProf'), get: function () { return firstOf(pr); }});
    (AM && AM.faces ? AM.faces() : []).forEach(function (b) { var u = /^data:/.test(b) ? b : 'data:image/jpeg;base64,' + b; out.push({k: 'face', img: u, label: t('aOwn'), get: function () { return ofUrl(u); }}); });
    try { var a = W.StudioAcc && W.StudioAcc.cur && W.StudioAcc.cur() || {}, l = SP && SP.lists ? SP.lists(a) : {vid: [], pho: []};
      l.pho.concat(l.vid).forEach(function (x) { if (!x || !x.img || seen[x.img] || out.length >= 14) return; seen[x.img] = 1;
        out.push({k: x.k, img: x.img, label: x.label || t('aOwn'), get: function () { return x.k === 'roll' && V && V.blob ? V.blob(x.id).then(function (b) { return b ? ofFilm(b) : ofUrl(x.img); }) : ofUrl(x.img); }}); }); } catch (e) { }
    return out.filter(function (x) { return !isTaken(x.img); });
  }

  /* ---------- sound ---------- */
  function wav(ch, rate) {
    var n = ch.length, b = new DataView(new ArrayBuffer(44 + n * 2)), w = function (o, x) { for (var i = 0; i < x.length; i++) b.setUint8(o + i, x.charCodeAt(i)); };
    w(0, 'RIFF'); b.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, rate, true); b.setUint32(28, rate * 2, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); w(36, 'data'); b.setUint32(40, n * 2, true);
    for (var i = 0; i < n; i++) { var v = Math.max(-1, Math.min(1, ch[i])); b.setInt16(44 + i * 2, v < 0 ? v * 32768 : v * 32767, true); }
    return new Blob([b.buffer], {type: 'audio/wav'});
  }
  /* whatever the phone recorded or the person chose becomes one plain sound file: one channel, 24 kHz, two minutes at most */
  function plain(blob) {
    var A = W.AudioContext || W.webkitAudioContext, O = W.OfflineAudioContext || W.webkitOfflineAudioContext; if (!A || !O) return Promise.reject(new Error('noSound'));
    var ac = new A();
    return blob.arrayBuffer().then(function (b) { return new Promise(function (ok, no) { var p = ac.decodeAudioData(b, ok, no); if (p && p.then) p.then(ok, no); }); }).then(function (au) {
      try { ac.close(); } catch (e) { } var sec = Math.min(PERS.secMax, au.duration); if (sec < PERS.secMin) throw new Error('short');
      var oc = new O(1, Math.ceil(sec * 24000), 24000), src = oc.createBufferSource(); src.buffer = au; src.connect(oc.destination); src.start();
      return new Promise(function (ok, no) { oc.oncomplete = function (e) { ok(e.renderedBuffer); }; var p = oc.startRendering(); if (p && p.then) p.then(ok, no); }).then(function (r) {
        var ch = r.getChannelData(0), loud = 0, step = 2400, i, k, m; for (i = 0; i < ch.length; i += step) { m = 0; for (k = i; k < Math.min(ch.length, i + step); k++) m = Math.max(m, Math.abs(ch[k])); if (m > 0.02) loud++; }
        if (loud * step / 24000 < PERS.secMin / 2) throw new Error('quiet');
        return {blob: wav(ch, 24000), sec: Math.round(sec)};
      });
    }, function () { try { ac.close(); } catch (e) { } throw new Error('noSound'); });
  }
  function keepVoice(blob) {
    return plain(blob).then(function (x) { return CN.call({action: 'me_add', what: 'voice', ext: 'wav'}).then(function (r) { return put(r.url, x.blob, 'audio/wav').then(function () { return set({sample: {name: r.name, sec: x.sec}, yes: true}); }); }); });
  }

  /* ---------- the page ---------- */
  var ST = null, REC = null, recT = 0, sureT = 0;
  function body() { var el = P.get(PID); return el ? el.querySelector('.st-pg-b') : null; }
  function btn(k, label, cls, off, extra) { return '<button type="button" class="ld-btn ' + cls + '" data-me="' + k + '"' + (off ? ' disabled' : '') + (extra || '') + '><span>' + esc(label) + '</span></button>'; }
  function msg(id) { var x = ST.msg && ST.at === id ? ST.msg : ''; return '<p class="cx-msg' + (x ? ' is-on' : '') + '" role="status">' + esc(x) + '</p>'; }
  function facesHTML() {
    var full = ME.photos.length >= PERS.photos, hv = full ? [] : ST.have;
    return '<section class="me-s"><h2 class="ld-label">' + esc(t(ST.ask && !ME.photos.length ? 'askFace' : 'face')) + '</h2>' +
      (ME.photos.length ? '<div class="me-row">' + ME.photos.map(function (p, i) { var s = ST.sure === 'p' + i; return '<figure class="me-pic"><img alt="' + esc(t('photoN', {i: i + 1})) + '" src="' + esc(p.url) + '"><button type="button" class="me-del' + (s ? ' is-sure' : '') + '" data-me="pdel" data-i="' + i + '" aria-label="' + esc(t('photoN', {i: i + 1}) + ': ' + t(s ? 'sure' : 'del1')) + '">' + esc(t(s ? 'sure' : 'del1')) + '</button></figure>'; }).join('') + '</div>' : '') +
      (ST.busy === 'photo' ? '<p class="ho-state" role="status"><span class="st-spin ho-spin" aria-hidden="true"></span><span>' + esc(t('looking')) + '</span></p>' : msg('photo')) +
      (hv.length && ST.busy !== 'photo' ? '<p class="cx-note">' + esc(t('have')) + '</p><div class="me-row me-have">' + hv.map(function (x, i) { return '<button type="button" class="me-pick" data-me="have" data-i="' + i + '" aria-label="' + esc(x.label) + '"><img alt="" loading="lazy" src="' + esc(x.img) + '"></button>'; }).join('') + '</div>' : '') +
      (full ? '' : '<div class="cx-acts me-two">' + btn('selfie', t('selfie'), ME.photos.length || hv.length ? 'ld-btn--glass' : 'ld-btn--primary', !!ST.busy) + btn('pick', t('pick'), 'ld-btn--glass', !!ST.busy) + '</div>') +
      '<p class="cx-note">' + esc(t('faceTip')) + '</p></section>';
  }
  function voiceHTML() {
    var o = '<section class="me-s"><h2 class="ld-label">' + esc(t('askVoice')) + '</h2><div class="ld-seg me-seg" role="group" aria-label="' + esc(t('askVoice')) + '">' + PERS.who.map(function (k) { return '<button type="button" data-me="who" data-k="' + k + '" class="' + (ME.who === k ? 'is-on' : '') + '" aria-pressed="' + (ME.who === k) + '">' + esc(t(k)) + '</button>'; }).join('') + '</div>' + msg('who');
    if (ME.used) o += '<div class="me-used"><p class="cx-note">' + esc(t('used', {v: ME.used.name})) + '</p>' + btn('other', t('other'), 'ld-btn--glass ld-btn--block', !!ST.busy) + '</div>';
    o += '<div class="ld-card me-own"><b>' + esc(t('own')) + '</b>';
    if (ME.sample) return o + '<p class="cx-note">' + esc(t('have1', {s: ME.sample.sec})) + '</p>' + (ME.sample.url ? '<audio controls preload="none" src="' + esc(ME.sample.url) + '"></audio>' : '') + msg('voice') + btn('vdel', t(ST.sure === 'v' ? 'sure' : 'delV'), 'ld-btn--glass ld-btn--block' + (ST.sure === 'v' ? ' is-sure' : ''), !!ST.busy) + '</div></section>';
    if (minor()) return o + '<p class="cx-note">' + esc(t('from18')) + '</p></div></section>';
    if (!ST.own) return o + '<p class="cx-note">' + esc(t('ownS')) + '</p>' + msg('voice') + btn('own', t('ownStart'), 'ld-btn--glass ld-btn--block', !!ST.busy) + '</div></section>';
    return o + '<label class="me-yes"><input type="checkbox" data-me="yes"' + (ST.yes ? ' checked' : '') + (REC ? ' disabled' : '') + '><span>' + esc(t('yes')) + '</span></label>' +
      '<p class="cx-note">' + esc(t('readT')) + '</p><p class="me-read">' + esc(t('read')) + '</p>' + msg('voice') +
      (ST.busy === 'voice' ? '<p class="ho-state" role="status"><span class="st-spin ho-spin" aria-hidden="true"></span><span>' + esc(t('saving')) + '</span></p>'
        : btn('rec', REC ? t('stop') : t('rec'), 'ld-btn--primary ld-btn--block me-rec' + (REC ? ' is-on' : '')) + (REC ? '<p class="me-clock" id="meClock" role="timer">0:00</p>' : btn('note', t('note'), 'ld-btn--glass ld-btn--block'))) + '</div></section>';
  }
  function html() {
    if (ST.step === 'busy') return '<p class="ho-state" role="status"><span class="st-spin ho-spin" aria-hidden="true"></span><span>…</span></p>';
    if (ST.step === 'in') return '<p class="cx-lead">' + esc(t('signIn')) + '</p>' + btn('sign', t('signB'), 'ld-btn--primary ld-btn--block');
    if (ST.step === 'fail') return '<p class="cx-msg is-on" role="status">' + esc(t('fail')) + '</p>' + btn('again', t('next'), 'ld-btn--primary ld-btn--block');
    var some = ME.photos.length || ME.sample;
    return '<p class="cx-lead">' + esc(t('lead')) + '</p>' + (ST.voice1 ? voiceHTML() + (ST.needFace === false ? '' : facesHTML()) : facesHTML() + voiceHTML()) + '<p class="ho-fine">' + esc(t('fine')) + '</p>' +
      (some && !ST.ask ? '<button type="button" class="st-quiet' + (ST.sure === 'all' ? ' is-sure' : '') + '" data-me="wipe">' + esc(t(ST.sure === 'all' ? 'wipeSure' : 'wipe')) + '</button>' : '') + msg('all') +
      (ST.ask ? '<div class="cx-foot">' + btn('next', t('next'), 'ld-btn--primary ld-btn--block', !!ST.busy || !!REC) + (ST.needFace === false ? '' : '<button type="button" class="st-quiet me-alone" data-me="alone">' + esc(t('alone')) + '</button>') + '</div>' : '');
  }
  function paint() {
    var b = body(); if (!b || !ST) return; var y = b.closest('.st-page'), at = y ? y.scrollTop : 0, a = D.activeElement && b.contains(D.activeElement) ? D.activeElement.getAttribute('data-me') : '', k = a ? D.activeElement.getAttribute('data-k') || D.activeElement.getAttribute('data-i') : '';
    b.innerHTML = '<div class="cx me">' + html() + '</div>'; if (y) y.scrollTop = at;
    if (a) { var f = b.querySelector('[data-me="' + a + '"]' + (k ? '[data-k="' + k + '"],[data-me="' + a + '"][data-i="' + k + '"]' : '')) || b.querySelector('[data-me="' + a + '"]'); if (f) try { f.focus({preventScroll: true}); } catch (e) { } }
  }
  function say(at, m) { if (!ST) return; ST.at = at; ST.msg = m; paint(); }
  function gate(e) { var m = String(e && e.message || ''); return m === 'members_only' || m === 'sign_in'; }
  function work(at, p) {
    var me = ST; me.busy = at; me.msg = ''; me.sure = ''; paint();
    return p.then(function () { if (ST !== me) return true; me.busy = ''; paint(); return true; }, function (e) { if (ST !== me) return false; me.busy = ''; var m = String(e && e.message || ''); if (gate(e)) { me.step = 'in'; paint(); return false; } say(at, t({many: 'many', noFace: 'noFace', short: 'short', quiet: 'quiet', noSound: 'noSound'}[m] || 'fail')); return false; });
  }
  function sure(k) { clearTimeout(sureT); if (ST.sure === k) { ST.sure = ''; return true; } ST.sure = k; ST.msg = ''; paint(); var me = ST; sureT = setTimeout(function () { if (ST === me && me.sure === k) { me.sure = ''; paint(); } }, 4000); return false; }
  function choose(accept, cam, many) {
    return new Promise(function (ok) { var i = D.createElement('input'); i.type = 'file'; i.accept = accept; if (cam) i.setAttribute('capture', 'user'); if (many) i.multiple = true; i.style.display = 'none'; i.onchange = function () { ok(Array.prototype.slice.call(i.files || [])); i.remove(); }; D.body.appendChild(i); i.click(); });
  }
  function photosIn(l) { return l.slice(0, PERS.photos - ME.photos.length).reduce(function (p, f) { return p.then(function () { return ofBlob(f).then(add); }); }, Promise.resolve()); }
  function stopRec(drop) { var r = REC; if (!r) return; REC = null; clearInterval(recT); r.drop = !!drop; try { r.m.stop(); } catch (e) { } r.s.getTracks().forEach(function (x) { x.stop(); }); }
  function rec() {
    if (REC) { stopRec(false); return paint(); }
    if (!ST.yes) return say('voice', t('yesFirst'));
    var md = navigator.mediaDevices, me = ST; if (!md || !md.getUserMedia || !W.MediaRecorder) return say('voice', t('noMic'));
    md.getUserMedia({audio: {echoCancellation: false, noiseSuppression: true, autoGainControl: true}}).then(function (s) {
      if (ST !== me) return s.getTracks().forEach(function (x) { x.stop(); });
      var m = new MediaRecorder(s), parts = [], r = {m: m, s: s, at: Date.now(), drop: false};
      m.ondataavailable = function (e) { if (e.data && e.data.size) parts.push(e.data); };
      m.onstop = function () { if (r.drop || ST !== me) return; if (!parts.length) return say('voice', t('quiet')); work('voice', keepVoice(new Blob(parts, {type: m.mimeType || 'audio/webm'}))); };
      m.start(1000); REC = r; me.msg = ''; paint();
      recT = setInterval(function () { var c = D.getElementById('meClock'), x = Math.floor((Date.now() - r.at) / 1000); if (c) c.textContent = Math.floor(x / 60) + ':' + ('0' + x % 60).slice(-2); if (x >= PERS.secMax) { stopRec(false); paint(); } }, 500);
    }, function () { if (ST === me) say('voice', t('noMic')); });
  }
  function tap(e) {
    var b = e.target.closest ? e.target.closest('[data-me]') : null; if (!b || !ST) return; var k = b.getAttribute('data-me'), i = +b.getAttribute('data-i');
    if (k === 'yes') { ST.yes = b.checked === true; if (ST.yes && ST.msg) say('voice', ''); return; }
    if (k === 'alone') return finish({alone: true});
    if (k === 'next') { var mP = ST.needFace !== false && !ME.photos.length, mV = !ME.who; if (!mP && !mV) return finish({alone: false}); say(mP ? 'photo' : 'who', t(mP ? 'needP' : 'needV')); var s = body().querySelectorAll('.me-s')[(mP ? 0 : 1) ^ (ST.voice1 ? 1 : 0)]; if (s) s.scrollIntoView({block: 'center'}); return; }
    if (k === 'sign') return W.StudioMember && W.StudioMember.sheet('ai');
    if (k === 'again') return fill();
    if (k === 'rec') return rec();
    if (ST.busy) return;
    if (k === 'selfie' || k === 'pick') return choose('image/*', k === 'selfie', k === 'pick').then(function (l) { if (l.length && ST) work('photo', photosIn(l)); });
    if (k === 'have') { var x = ST.have[i]; if (x) work('photo', x.get().then(add).then(function () { took1(x.img); if (ST) ST.have = haves(); })); return; }
    if (k === 'pdel') { if (!sure('p' + i)) return; var l = names(); l.splice(i, 1); ls(NO, '1'); return work('photo', set({photos: l}).then(function () { if (ST) ST.have = haves(); })).then(function (ok) { if (ok && ST && l.length && i === 0) ofUrl(ME.photos[0].url).then(count).then(function (n) { if (n === 0 && ST) say('photo', t('noFaceLeft')); }, function () { }); }); }
    if (k === 'who') return work('who', set({voice: {who: b.getAttribute('data-k'), type: typeOf()}}));
    if (k === 'other') return work('who', set({used: null})).then(function (ok) { if (ok) say('who', t('otherOk')); });
    if (k === 'own') { ST.own = true; ST.msg = ''; return paint(); }
    if (k === 'note') { if (!ST.yes) return say('voice', t('yesFirst')); return choose('audio/*,.m4a,.mp3,.ogg,.opus,.wav,.aac').then(function (l) { if (l[0] && ST) work('voice', keepVoice(l[0])); }); }
    if (k === 'vdel') { if (!sure('v')) return; ST.own = false; ST.yes = false; return work('voice', set({sample: null})); }
    if (k === 'wipe') { if (!sure('all')) return; ST.own = false; ST.yes = false; ls(NO, '1'); return work('all', CN.call({action: 'me_clear'}).then(took).then(function () { var AM = W.StudioAiMedia; if (AM && AM.setFaces) AM.setFaces([]); if (ST) ST.have = haves(); })).then(function (ok) { if (ok) say('all', t('wiped')); }); }
  }
  /* the next page opens first, then this one goes from under it: no flash of the room in between, and the phone's Back keeps its count */
  function finish(r) { var f = ST && ST.done; if (ST) ST.done = null; if (f) f(r); setTimeout(function () { P.close(PID); }, 0); }
  function fill() {
    var me = ST; me.step = 'busy'; paint();
    var SP = W.StudioSpace, a = W.StudioAcc && W.StudioAcc.cur && W.StudioAcc.cur();
    Promise.all([load(true), SP && SP.load && a ? SP.load(a).catch(function () { }) : null]).then(function () { if (ST !== me) return; me.have = haves(); me.voice1 = me.ask && !ME.who && (ME.photos.length > 0 || me.needFace === false); me.step = 'on'; if (!ME.who && whoOf()) return set({voice: {who: whoOf(), type: typeOf()}}).then(function () { if (ST === me) paint(); }, function () { if (ST === me) paint(); }); paint(); },
      function (e) { if (ST !== me) return; me.step = gate(e) ? 'in' : 'fail'; paint(); });
  }
  /* o: {ask: true, face: false} from ready(); nothing: just the page */
  function open(o) {
    o = o || {}; if (ST) P.close(PID);
    ST = {step: 'busy', ask: o.ask === true, needFace: o.face !== false, have: [], busy: '', msg: o.msg || '', at: o.msg ? 'photo' : '', sure: '', own: false, yes: false, done: o.done || null};
    P.push(PID, {title: t('title'), html: '', cls: 'cx-page me-page', onClose: function () { stopRec(true); clearTimeout(sureT); var f = ST && ST.done; ST = null; if (f) f(null); }, render: function (b) { b.addEventListener('click', tap); }});
    fill();
  }

  /* ---------- the row in the rooms ---------- */
  function cardIn() {
    var pr = profile(), m = ME, who = m && m.who || whoOf(), pic = m && m.photos.length ? m.photos[0].url : pr.length ? pr[pr.length - 1] : '';
    var ph = m && m.photos.length ? (m.photos.length === 1 ? t('c1') : t('cN', {i: m.photos.length})) : pr.length ? t('cP') : '', vo = m && m.sample ? t('cOwn') : who ? t('cV', {v: t(who)}) : ph ? t('cNoV') : '';
    var line = [ph, vo].filter(Boolean).join(' · '); if (!ph) line = t('cNone'); line = line.charAt(0).toUpperCase() + line.slice(1);
    return '<span class="me-th"' + (pic ? ' style="background-image:url(&quot;' + esc(pic) + '&quot;)"' : '') + ' aria-hidden="true"></span><span class="me-tx"><b>' + esc(t('cT')) + '</b><small>' + esc(line) + '</small></span><span class="me-go">' + esc(t('cEdit')) + '</span>';
  }
  function card() { if (!KNOWN && !LOADING) load().catch(function () { }); return '<button type="button" class="me-card" data-me-card="1">' + cardIn() + '</button>'; }
  /* the same door on the Studio's front page, right under "Make a video with AI" (29 Dec 2026, the owner: "where do I even see the upload
     more image so your AI can clone you button"). It names what it is for, shows the pictures there are, and says "Add" while there is
     room for more. The server is asked only once the page is really on screen, and at most once a minute. */
  var ASKAT = 0, MISS = 0;
  function onScreen() { if (D.hidden) return false; try { var f = W.parent !== W ? W.frameElement : null; if (f && f.parentNode && f.parentNode.classList.contains('rdsf-pre')) return false; } catch (e) { } return true; }
  function frontIn() {
    var pr = profile(), m = ME, l = m && m.photos.length ? m.photos.map(function (p) { return p.url; }) : pr.length ? [pr[pr.length - 1]] : [], full = !!(m && m.photos.length >= PERS.photos);
    var n = m && m.photos.length ? (m.photos.length === 1 ? t('c1') : t('cN', {i: m.photos.length})) + (m.sample ? ' · ' + t('cOwn') : '') : '';
    return '<span class="me-ths n' + Math.min(3, l.length) + '" aria-hidden="true">' + (l.length ? l.slice(0, 3).reverse().map(function (u) { return '<i style="background-image:url(&quot;' + esc(u) + '&quot;)"></i>'; }).join('') : '<i class="is-none">' + W.StudioMe.icon() + '</i>') + '</span>' +
      '<span class="me-tx"><b>' + esc(t(full ? 'fFull' : 'fT')) + '</b>' + (full ? '' : '<small>' + esc(t('fS')) + '</small>') + (n ? '<small class="me-n">' + esc(n) + '</small>' : '') + '</span><span class="me-go">' + esc(t(full ? 'cEdit' : 'fGo')) + '</span>';
  }
  function front() {
    if (!KNOWN && !LOADING && onScreen() && Date.now() - ASKAT > 60000) { ASKAT = Date.now(); load().catch(function () { if (MISS++ < 5) ASKAT = 0; }); }   /* right after the start the sign-in is not ready yet: the next paint of the page asks again */
    return '<button type="button" class="me-card me-front" data-me-card="1">' + frontIn() + '</button>';
  }
  function cards() { D.querySelectorAll('.me-card').forEach(function (e) { e.innerHTML = e.classList.contains('me-front') ? frontIn() : cardIn(); }); LIS.forEach(function (f) { try { f(ME); } catch (e) { } }); }
  D.addEventListener('click', function (e) { var b = e.target.closest ? e.target.closest('[data-me-card]') : null; if (b) open(); });

  /* ---------- right before a video is sent ---------- */
  /* takes what the app has without a question: the photos for "Make a video" first (the person chose them as "you"), then the profile picture */
  function auto(face) {
    var AM = W.StudioAiMedia, step = Promise.resolve();
    if (face && !ME.photos.length && !ls(NO)) {
      var l = (AM && AM.faces ? AM.faces() : []).slice(0, 3).map(function (b) { return /^data:/.test(b) ? b : 'data:image/jpeg;base64,' + b; }), pr = profile();
      if (l.length) step = l.reduce(function (p, u) { return p.then(function () { return ofUrl(u).then(add).then(function () { took1(u); }).catch(function () { }); }); }, step);
      step = step.then(function () { if (ME.photos.length || !pr.length) return; return firstOf(pr).then(function (c) { return count(c).then(function (n) { if (n === 1) return add(c).then(function () { took1(pr[pr.length - 1]); }); }); }).catch(function () { }); });
    }
    return step.then(function () { if (!ME.who && whoOf()) return set({voice: {who: whoOf(), type: typeOf()}}).catch(function () { }); });
  }
  function ready(o) {
    o = o || {}; var face = o.face !== false;
    return load(true).then(function () { return auto(face); }).then(function () {
      if (o.quiet || ((!face || ME.photos.length) && ME.who)) return {alone: face && !ME.photos.length};
      return new Promise(function (ok) { open({ask: true, face: face, done: ok}); });
    }, function () { return {alone: false}; });      /* signed out, no member, no net: the page that sends says so in its own words */
  }
  /* the stored photos as files, for the room "Make a video" on a new phone */
  function files() { return load().then(function () { return Promise.all(ME.photos.slice(0, 3).map(function (p) { return ofUrl(p.url).then(function (c) { return c.toDataURL('image/jpeg', 0.9).split(',')[1]; }); })); }).catch(function () { return []; }); }
  W.StudioMe = {open: open, card: card, front: front, ready: ready, files: files, on: function (f) { LIS.push(f); }, title: function () { return t('title'); }, sub: function () { return t('rowS'); }, icon: function () { return '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.6"/><path d="M5 19.500c.8-3.800 3.500-5.700 7-5.700s6.200 1.900 7 5.700"/></svg>'; }, _T: T, _plain: plain};
})();
