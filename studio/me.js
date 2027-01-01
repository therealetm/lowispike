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
   29 Dec 2026, night: and the place it is filmed in (up to four, photos or a short video, or a described one) and the voices to listen to.
   StudioMe.placeNote(job)  "no place yet", with the way to add one; StudioMe.offerHTML()  the voices offered right now, to play and take
   Nothing here opens by itself. Style: studio/connect.css (.me-*). The words never name the assistant ({n} is filled in). */
(function () {
  'use strict';
  var W = window, D = document, S = W.STUDIO, C = W.StudioConnectCore, P = W.StudioPages, CN = W.StudioConnect;
  if (!S || !C || !P || !CN || W.StudioMe) return;
  var L = C.langOf(S.L), LI = {en: 0, de: 1, es: 2}[L], esc = S.esc, PID = 'me', PERS = C.PERS, MP = '../vendor/mediapipe-0.10.14/';
  var T = {
    title: ['You in your videos', 'Du in deinen Videos', 'Tú en tus vídeos'],
    rowS: ['Your photos, your place, your voice', 'Deine Fotos, dein Ort, deine Stimme', 'Tus fotos, tu lugar, tu voz'],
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
    used: ['Your last video had the voice “{v}”. With the next one you listen to three voices and tap one.', 'Dein letztes Video hatte die Stimme „{v}“. Beim nächsten hörst du drei Stimmen und tippst eine an.', 'Tu último vídeo tenía la voz «{v}». Con el siguiente escuchas tres voces y tocas una.'],
    vMine: ['Your voice is “{v}”. Every video takes it.', 'Deine Stimme ist „{v}“. Jedes Video nimmt sie.', 'Tu voz es «{v}». Todos los vídeos la usan.'],
    vSoon: ['With your next video {n} suggests three voices. You listen and tap one.', 'Beim nächsten Video schlägt {n} dir drei Stimmen vor. Du hörst sie an und tippst eine an.', 'Con tu próximo vídeo {n} te propone tres voces. Las escuchas y tocas una.'],
    vPick: ['Which voice should it be?', 'Welche Stimme soll es sein?', '¿Qué voz quieres?'], vPlay: ['Listen to {v}', '{v} anhören', 'Escuchar {v}'], vTake: ['Take it', 'Nehmen', 'Elegir'],
    vOthers: ['None of these: others please', 'Keine davon: bitte andere', 'Ninguna: otras, por favor'], vWait: ['{n} is looking for other voices. They show up here.', '{n} sucht andere Stimmen aus. Sie erscheinen hier.', '{n} busca otras voces. Aparecerán aquí.'],
    place: ['Your place', 'Dein Ort', 'Tu lugar'], askPlace: ['Where is it filmed?', 'Wo wird gefilmt?', '¿Dónde se graba?'],
    plNone: ['No place yet: {n} makes one up.', 'Noch kein Ort: {n} denkt sich einen aus.', 'Aún sin lugar: {n} se inventa uno.'],
    plTipK: ['From the front, the worktop, the stove. Best without people.', 'Von vorn, die Arbeitsplatte, der Herd. Am besten ohne Leute.', 'De frente, la encimera, los fogones. Mejor sin gente.'],
    plTip: ['Two or three photos from different sides. Best without people.', 'Zwei oder drei Fotos von verschiedenen Seiten. Am besten ohne Leute.', 'Dos o tres fotos desde distintos lados. Mejor sin gente.'],
    plPics: ['Choose photos or a video', 'Fotos oder Video wählen', 'Elegir fotos o un vídeo'], plCam: ['Take a photo', 'Foto machen', 'Hacer una foto'],
    plOr: ['No photos? Pick one of these:', 'Keine Fotos? Such dir einen aus:', '¿Sin fotos? Elige uno:'], plMore: ['+ Another place', '+ Weiterer Ort', '+ Otro lugar'], plStop: ['Cancel', 'Abbrechen', 'Cancelar'],
    plDel: ['Delete this place', 'Diesen Ort löschen', 'Borrar este lugar'], plTalk: ['For talking videos', 'Für Sprechvideos', 'Para vídeos hablando'], plLead: ['So it looks like your place, not somebody else’s.', 'Damit es nach dir aussieht und nicht nach irgendwem.', 'Para que se vea tu lugar y no el de otra persona.'],
    plNext: ['For the next video', 'Fürs nächste Video', 'Para el próximo vídeo'], plBusy: ['Taking over the pictures …', 'Bilder werden übernommen …', 'Guardando las imágenes …'],
    plWas: ['The place in this video is made up.', 'Der Ort in diesem Video ist ausgedacht.', 'El lugar de este vídeo es inventado.'], plAdd: ['Add your place', 'Deinen Ort festlegen', 'Añadir tu lugar'],
    k_kitchen: ['Kitchen', 'Küche', 'Cocina'], k_car: ['Car', 'Auto', 'Coche'], k_living: ['Living room', 'Wohnzimmer', 'Salón'], k_gym: ['Gym', 'Gym', 'Gimnasio'], k_outside: ['Outside', 'Draußen', 'Fuera'], k_other: ['Other', 'Anderer', 'Otro'],
    s_dark: ['Dark, modern', 'Dunkel, modern', 'Oscura, moderna'], s_bright: ['Bright, white', 'Hell, weiß', 'Clara, blanca'], s_wood: ['Country, wood', 'Landhaus, Holz', 'Rústica, madera'], s_day: ['By day', 'Am Tag', 'De día'], s_night: ['At night', 'Bei Nacht', 'De noche'],
    s_cosy: ['Cosy, evening', 'Gemütlich, abends', 'Acogedor, noche'], s_studio: ['With weights', 'Mit Gewichten', 'Con pesas'], s_home: ['At home', 'Zu Hause', 'En casa'], s_garden: ['Garden', 'Garten', 'Jardín'], s_street: ['Street', 'Straße', 'Calle'],
    cMade: ['place made up', 'Ort ausgedacht', 'lugar inventado'],
    other: ['Take another voice', 'Andere Stimme nehmen', 'Usar otra voz'], otherOk: ['With the next video you choose again.', 'Beim nächsten Video wählst du neu.', 'Con el próximo vídeo eliges otra vez.'],
    fine: ['Only for your videos. {n} gets all this only when you have a video made. Everything can be deleted here at any time.', 'Nur für deine Videos. {n} bekommt das alles nur, wenn du ein Video machen lässt. Löschen kannst du hier jederzeit alles.', 'Solo para tus vídeos. {n} recibe todo esto solo cuando mandas hacer un vídeo. Aquí puedes borrarlo todo cuando quieras.'],
    wipe: ['Delete all photos and my voice', 'Alle Fotos und meine Stimme löschen', 'Borrar todas las fotos y mi voz'], wipeSure: ['Really delete everything?', 'Wirklich alles löschen?', '¿Borrarlo todo de verdad?'], wiped: ['Deleted.', 'Gelöscht.', 'Borrado.'],
    isYou: ['Is this really you? If not, delete it and take another one.', 'Bist das wirklich du? Wenn nicht, lösch es und nimm ein anderes.', '¿Eres tú de verdad? Si no, bórrala y elige otra.'],
    needP: ['First take a photo of you.', 'Nimm zuerst ein Foto von dir.', 'Primero elige una foto tuya.'], needV: ['Tap how the voice should sound.', 'Tipp an, wie die Stimme klingen soll.', 'Toca cómo debe sonar la voz.'],
    next: ['Go on', 'Weiter', 'Seguir'], alone: ['Without me: only the food', 'Ohne mich: nur das Essen', 'Sin mí: solo la comida'],
    fail: ['That did not work. Please try again.', 'Das hat nicht geklappt. Bitte noch mal.', 'No ha funcionado. Inténtalo otra vez.'],
    signIn: ['Sign in to save your photos and your voice.', 'Melde dich an, um Fotos und Stimme zu speichern.', 'Inicia sesión para guardar tus fotos y tu voz.'], signB: ['Sign in', 'Anmelden', 'Iniciar sesión'],
    fT: ['More photos of you', 'Mehr Fotos von dir', 'Más fotos tuyas'], fS: ['And of your kitchen, so AI videos are really yours.', 'Und von deiner Küche, damit KI-Videos wirklich deine sind.', 'Y de tu cocina, para que los vídeos con IA sean tuyos.'],
    fGo: ['+ Photo', '+ Foto', '+ Foto'], fFull: ['Your photos', 'Deine Fotos', 'Tus fotos'],
    cT: ['You in the video', 'Du im Video', 'Tú en el vídeo'], cEdit: ['Change', 'Ändern', 'Cambiar'], cNone: ['Add your photo and voice', 'Foto und Stimme festlegen', 'Añade tu foto y tu voz'],
    c1: ['1 photo', '1 Foto', '1 foto'], cN: ['{i} photos', '{i} Fotos', '{i} fotos'],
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
  var OFFER = null, TOOK = '', ME = null, KNOWN = false, LOADING = null, LIS = [];
  function took(j) { var m = j && j.me || {}; ME = {photos: Array.isArray(m.photos) ? m.photos : [], who: m.voice && m.voice.who || '', type: m.voice && m.voice.type || '', sample: m.sample || null, used: m.used || null, places: Array.isArray(m.places) ? m.places : [], place: m.place || '', scan: m.scan || null, talk: m.talk || null}; OFFER = m.offer || null; KNOWN = true; cards(); return ME; }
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
  /* the pictures of a place out of a short video: spread over its length, each the sharper one of two that lie close together */
  function sharp(c) {
    var k = D.createElement('canvas'), w = k.width = 96, h = k.height = Math.max(8, Math.round(96 * c.height / c.width)), x = k.getContext('2d', {willReadFrequently: true}), d, i, o = 0; x.drawImage(c, 0, 0, w, h); d = x.getImageData(0, 0, w, h).data;
    for (i = 0; i + 4 * w + 6 < d.length; i += 4) o += Math.abs(d[i + 1] - d[i + 5]) + Math.abs(d[i + 1] - d[i + 4 * w + 1]); return o;
  }
  function framesOf(b, n) {
    return new Promise(function (ok, no) {
      var v = D.createElement('video'), u = URL.createObjectURL(b), out = [], i = -1, best = null, end = function () { clearTimeout(tm); URL.revokeObjectURL(u); if (best) { out.push(best); best = null; } if (out.length) ok(out); else no(new Error('img')); }, tm = setTimeout(end, 40000);
      var go = function () { i++; if (i >= n * 2) return end(); var len = isFinite(v.duration) && v.duration > 0 ? v.duration : 1; v.currentTime = Math.min(len - 0.05, len * ((i >> 1) + 0.5) / n + (i % 2) * 0.3); };
      v.muted = true; v.playsInline = true; v.preload = 'auto'; v.onloadeddata = function () { v.onloadeddata = null; go(); }; v.onerror = end;
      v.onseeked = function () { var c = draw(v, v.videoWidth, v.videoHeight); c.sharp = sharp(c); if (!best || c.sharp > best.sharp) best = c; if (i % 2) { out.push(best); best = null; } go(); }; v.src = u;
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
  var TK = 'lowi.me.took', NO = 'lowi.me.noauto', PL = 'lowi.me.place';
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
  var SV = '<svg viewBox="0 0 24 24" aria-hidden="true">', TICK = '<svg class="ho-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.500"/></svg>';
  var PLAYI = SV + '<path fill="currentColor" d="M8 5.500v13l11-6.500z"/></svg>', STOPI = SV + '<rect x="7" y="6" width="4" height="12" rx="1" fill="currentColor"/><rect x="13.500" y="6" width="4" height="12" rx="1" fill="currentColor"/></svg>', PIN = SV + '<path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" d="M12 21c4-4.500 6-7.700 6-10.500a6 6 0 1 0-12 0C6 13.300 8 16.500 12 21z"/><circle cx="12" cy="10.500" r="2.200" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>';
  var ST = null, REC = null, recT = 0, sureT = 0;
  function body() { var el = P.get(PID); return el ? el.querySelector('.st-pg-b') : null; }
  function btn(k, label, cls, off, extra) { return '<button type="button" class="ld-btn ' + cls + '" data-me="' + k + '"' + (off ? ' disabled' : '') + (extra || '') + '><span>' + esc(label) + '</span></button>'; }
  function msg(id) { var x = ST.msg && ST.at === id ? ST.msg : ''; return '<p class="cx-msg' + (x ? ' is-on' : '') + '" role="status">' + esc(x) + '</p>'; }
  /* 30 Dec 2026 (the bento box): the photos, the places and the voice are three compartments of the tray, each with its colour and sign */
  var ICS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">',
    ICF = ICS + '<circle cx="12" cy="8.5" r="4"/><path d="M4.5 20c1.2-3.8 4-5.6 7.5-5.6s6.3 1.8 7.5 5.6"/></svg>', ICV = ICS + '<path d="M5 10v4M9 6.5v11M13 4v16M17 8v8M21 10.5v3"/></svg>';
  function facesHTML() {
    var full = ME.photos.length >= PERS.photos, hv = full ? [] : ST.have;
    return '<section class="me-s bx-t bx-top bx-k-violet"><h2 class="me-h"><i class="bx-i" aria-hidden="true">' + ICF + '</i><span>' + esc(t(ST.ask && !ME.photos.length ? 'askFace' : 'face')) + '</span></h2>' +
      (ME.photos.length ? '<div class="me-row">' + ME.photos.map(function (p, i) { var s = ST.sure === 'p' + i; return '<figure class="me-pic"><img alt="' + esc(t('photoN', {i: i + 1})) + '" src="' + esc(p.url) + '"><button type="button" class="me-del' + (s ? ' is-sure' : '') + '" data-me="pdel" data-i="' + i + '" aria-label="' + esc(t('photoN', {i: i + 1}) + ': ' + t(s ? 'sure' : 'del1')) + '">' + esc(t(s ? 'sure' : 'del1')) + '</button></figure>'; }).join('') + '</div>' : '') +
      (ST.busy === 'photo' ? '<p class="ho-state" role="status"><span class="st-spin ho-spin" aria-hidden="true"></span><span>' + esc(t('looking')) + '</span></p>' : msg('photo')) +
      (hv.length && ST.busy !== 'photo' ? '<p class="cx-note">' + esc(t('have')) + '</p><div class="me-row me-have">' + hv.map(function (x, i) { return '<button type="button" class="me-pick" data-me="have" data-i="' + i + '" aria-label="' + esc(x.label) + '"><img alt="" loading="lazy" src="' + esc(x.img) + '"></button>'; }).join('') + '</div>' : '') +
      (full ? '' : '<div class="cx-acts me-two">' + btn('selfie', t('selfie'), ME.photos.length || hv.length ? 'ld-btn--glass' : 'ld-btn--primary', !!ST.busy) + btn('pick', t('pick'), 'ld-btn--glass', !!ST.busy) + '</div>') +
      '<p class="cx-note">' + esc(t('faceTip')) + '</p></section>';
  }
  /* ---------- the place ---------- */
  function rawPlaces() { return ME.places.map(function (x) { return {id: x.id, kind: x.kind, style: x.style, photos: x.photos.map(function (p) { return p.name; })}; }); }
  function plName(x) { var l = ME.places.filter(function (y) { return y.kind === x.kind; }), i = l.indexOf(x); return t('k_' + x.kind) + (i > 0 ? ' ' + (i + 1) : ''); }
  function plSub(x) { return x.photos.length ? x.photos.length === 1 ? t('c1') : t('cN', {i: x.photos.length}) : t('s_' + x.style); }
  function nextPlace(m) { var id = C.placeFor(m, 'food_video'); return m.places.filter(function (x) { return x.id === id; })[0] || null; }
  function newId() { var a = new Uint8Array(4), o = 'p-'; W.crypto.getRandomValues(a); a.forEach(function (x) { o += ('0' + x.toString(16)).slice(-2); }); return o; }
  function plPic(x) { return '<span class="me-plp"' + (x.photos.length ? ' style="background-image:url(&quot;' + esc(x.photos[0].url) + '&quot;)"' : '') + ' aria-hidden="true">' + (x.photos.length ? '' : PIN) + '</span>'; }
  function placeHTML() {
    var l = ME.places, add = !l.length || ST.add, room = l.length < PERS.places, busy = !!ST.busy, tapped = !ST.askP || !!ST.pk, k = ST.pk || (tapped ? 'kitchen' : ''), off = busy ? ' disabled' : '';
    var h = '<section class="me-s me-where bx-t bx-k-amber"><h2 class="me-h"><i class="bx-i" aria-hidden="true">' + PIN + '</i><span>' + esc(t(ST.askP && !l.length ? 'askPlace' : 'place')) + '</span></h2>' + (l.length || (ST.askP && ST.pk && ST.pk !== 'other') ? '' : '<p class="cx-note me-plnone">' + esc(t('plNone')) + '</p>');
    if (l.length) h += '<div class="me-pls" role="group" aria-label="' + esc(t('plNext')) + '">' + l.map(function (x, i) {
      var on = x.id === ME.place && !ST.add;
      return '<div class="me-pl' + (on ? ' is-on' : '') + '"><button type="button" class="me-plb" data-me="pl" data-i="' + i + '" aria-pressed="' + on + '"' + off + '>' + plPic(x) + '<span class="me-tx"><b>' + esc(plName(x)) + '</b><small>' + esc(plSub(x) + (on && (x.kind === 'car' || x.kind === 'gym') ? ' · ' + t('plTalk') : on && l.length > 1 ? ' · ' + t('plNext') : '')) + '</small></span>' + (on ? TICK : '') + '</button>' +
        (on ? (x.photos.length ? '<div class="me-row">' + x.photos.map(function (p, n) { var s = ST.sure === 'l' + n; return '<figure class="me-pic"><img alt="' + esc(plName(x) + ', ' + t('photoN', {i: n + 1})) + '" src="' + esc(p.url) + '"><button type="button" class="me-del' + (s ? ' is-sure' : '') + '" data-me="pldel" data-i="' + n + '" aria-label="' + esc(t('photoN', {i: n + 1}) + ': ' + t(s ? 'sure' : 'del1')) + '"' + off + '>' + esc(t(s ? 'sure' : 'del1')) + '</button></figure>'; }).join('') + '</div>' : '') +
          (x.photos.length < PERS.photos ? '<div class="cx-acts me-two">' + btn('plpics', t('plPics'), 'ld-btn--glass', busy) + btn('plcam', t('plCam'), 'ld-btn--glass', busy) + '</div>' : '') +
          '<button type="button" class="st-quiet' + (ST.sure === 'pl' ? ' is-sure' : '') + '" data-me="plgone"' + off + '>' + esc(t(ST.sure === 'pl' ? 'sure' : 'plDel')) + '</button>' : '') + '</div>'; }).join('') + '</div>';
    if (ST.busy === 'place') h += '<p class="ho-state" role="status"><span class="st-spin ho-spin" aria-hidden="true"></span><span>' + esc(t('plBusy')) + '</span></p>'; else h += msg('place');
    if (add) {
      var st = k ? Object.keys(C.PLACES[k].styles) : [];      /* 31 Dec 2026: asked before a video, no place looks chosen until it is tapped, and one tap is enough (keepPlace) */
      h += '<div class="me-chips" role="group" aria-label="' + esc(t('askPlace')) + '">' + Object.keys(C.PLACES).map(function (x) { return '<button type="button" data-me="pk" data-k="' + x + '" class="' + (x === k ? 'is-on' : '') + '" aria-pressed="' + (x === k) + '"' + off + '>' + esc(t('k_' + x)) + '</button>'; }).join('') + '</div>' +
        (tapped ? '<div class="cx-acts me-two">' + btn('plpics', t('plPics'), ST.askP ? 'ld-btn--glass' : ME.photos.length || ST.only ? 'ld-btn--primary' : 'ld-btn--glass', busy) + btn('plcam', t('plCam'), 'ld-btn--glass', busy) + '</div><p class="cx-note">' + esc(t(k === 'kitchen' ? 'plTipK' : 'plTip')) + '</p>' : '') +
        (st.length ? '<p class="cx-note">' + esc(t('plOr')) + '</p><div class="me-chips me-styles">' + st.map(function (x) { return '<button type="button" data-me="plst" data-k="' + x + '"' + off + '>' + esc(t('s_' + x)) + '</button>'; }).join('') + '</div>' : '') +
        (l.length ? '<button type="button" class="st-quiet" data-me="plstop">' + esc(t('plStop')) + '</button>' : '');
    } else if (room) h += btn('plnew', t('plMore'), 'ld-btn--glass ld-btn--block', busy);
    return h + '</section>';
  }
  /* files into the open place, or into a new one of the chosen kind */
  function placeIn(files) {
    var was = !ST.add && ME.places.filter(function (x) { return x.id === ME.place; })[0], room = PERS.photos - (was ? was.photos.length : 0), kind = ST.pk || 'kitchen', got = [];
    return files.reduce(function (p, f, i) { return p.then(function () { if (got.length >= room) return; var left = Math.ceil((room - got.length) / Math.max(1, files.length - i)); return (/^video\//.test(f.type) || /\.(mov|mp4|m4v|webm)$/i.test(f.name || '') ? framesOf(f, left) : ofBlob(f).then(function (c) { return [c]; })).then(function (l) { got = got.concat(l); }); }); }, Promise.resolve())
      .then(function () { return got.slice(0, room).reduce(function (p, c) { return p.then(function (names) { return Promise.all([jpg(c), CN.call({action: 'me_add', what: 'place'})]).then(function (r) { return put(r[1].url, r[0], 'image/jpeg').then(function () { return names.concat([r[1].name]); }); }); }); }, Promise.resolve([])); })
      .then(function (names) { var l = rawPlaces(), id = was ? was.id : newId(); if (was) l.forEach(function (x) { if (x.id === id) { x.photos = x.photos.concat(names); x.style = ''; } }); else l.push({id: id, kind: kind, style: '', photos: names}); return set({places: l, place: id}); })
      .then(function () { if (ST) ST.add = false; });
  }

  /* ---------- the voices the assistant offered ---------- */
  var AU = null, AUI = -1;
  function hush() { if (AU) { try { AU.pause(); } catch (e) { } AU = null; } AUI = -1; }
  function offerIn() {
    if (TOOK) return '<p class="ho-state is-done" role="status">' + TICK + '<span>' + esc(t('vMine', {v: TOOK})) + '</span></p>'; if (!OFFER || !OFFER.list || !OFFER.list.length) return '';
    if (OFFER.more) return '<p class="ho-state" role="status"><span class="st-spin ho-spin" aria-hidden="true"></span><span>' + esc(t('vWait')) + '</span></p>';
    return '<h2>' + esc(t('vPick')) + '</h2>' + OFFER.list.map(function (x, i) {
      return '<div class="me-v">' + (x.url ? '<button type="button" class="me-vp" data-mev="play" data-i="' + i + '" aria-label="' + esc(t('vPlay', {v: x.name})) + '" aria-pressed="' + (AUI === i) + '">' + (AUI === i ? STOPI : PLAYI) + '</button>' : '') + '<span class="me-tx"><b>' + esc(x.name) + '</b>' + (x.about ? '<small>' + esc(x.about) + '</small>' : '') + '</span><button type="button" class="ld-btn ld-btn--glass me-vt" data-mev="take" data-i="' + i + '" aria-label="' + esc(x.name + ': ' + t('vTake')) + '">' + esc(t('vTake')) + '</button></div>'; }).join('') +
      '<button type="button" class="st-quiet" data-mev="others">' + esc(t('vOthers')) + '</button><p class="cx-msg" role="status"></p>';
  }
  function offerHTML() { return '<section class="me-offer">' + offerIn() + '</section>'; }
  function offers() { D.querySelectorAll('.me-offer').forEach(function (e) { e.innerHTML = offerIn(); }); }
  function offerKey() { return TOOK || (OFFER ? JSON.stringify([OFFER.more, (OFFER.list || []).map(function (x) { return x.name; })]) : ''); }
  D.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-mev]') : null; if (!b) return; var k = b.getAttribute('data-mev'), i = +b.getAttribute('data-i'), x = OFFER && OFFER.list[i], box = b.closest('.me-offer');
    if (k === 'play') { var was = AUI; hush(); if (was !== i && x) { AUI = i; AU = new Audio(x.url); var me = AU, end = function () { if (AU === me) { hush(); offers(); } }; me.onended = me.onerror = end; var p = me.play(); if (p && p.catch) p.catch(end); } offers(); var f = box && box.querySelector('[data-mev="play"][data-i="' + i + '"]'); if (f) f.focus({preventScroll: true}); return; }
    hush(); if (box) box.querySelectorAll('button').forEach(function (z) { z.disabled = true; });
    set(k === 'take' && x ? {pick: x.name} : {others: true}).then(function () { if (k === 'take') TOOK = x.name; offers(); if (ST) paint(); }, function () { offers(); D.querySelectorAll('.me-offer .cx-msg').forEach(function (m) { m.textContent = t('fail'); m.classList.add('is-on'); }); });
  });
  function voiceHTML() {
    var o = '<section class="me-s bx-t bx-k-teal"><h2 class="me-h"><i class="bx-i" aria-hidden="true">' + ICV + '</i><span>' + esc(t('askVoice')) + '</span></h2><div class="ld-seg me-seg" role="group" aria-label="' + esc(t('askVoice')) + '">' + PERS.who.map(function (k) { return '<button type="button" data-me="who" data-k="' + k + '" class="' + (ME.who === k ? 'is-on' : '') + '" aria-pressed="' + (ME.who === k) + '">' + esc(t(k)) + '</button>'; }).join('') + '</div>' + msg('who');
    if (OFFER && !ME.sample) o += offerHTML();
    else if (ME.used) o += '<div class="me-used"><p class="cx-note">' + esc(t(ME.used.chosen || ME.used.kind === 'own' ? 'vMine' : 'used', {v: ME.used.name})) + '</p>' + (ME.used.url ? '<audio controls preload="none" src="' + esc(ME.used.url) + '"></audio>' : '') + (ME.used.chosen || ME.used.kind === 'own' ? btn('other', t('other'), 'ld-btn--glass ld-btn--block', !!ST.busy) : '') + '</div>';
    else if (!ME.sample) o += '<p class="cx-note">' + esc(t('vSoon')) + '</p>';
    if (ST.ask && !ME.sample) return o + '</section>';      /* 31 Dec 2026 ("so overwhelming"): before a video only what it needs; the own voice is on the page itself, behind More */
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
    if (ST.step === 'in') return '<p class="cx-lead me-si">' + esc(t('signIn')) + '</p>' + btn('sign', t('signB'), 'ld-btn--primary ld-btn--block');
    if (ST.step === 'fail') return '<p class="cx-msg is-on" role="status">' + esc(t('fail')) + '</p>' + btn('again', t('next'), 'ld-btn--primary ld-btn--block');
    var some = ME.photos.length || ME.sample || ME.places.length;
    return '<p class="cx-lead">' + esc(t(ST.only ? 'plLead' : 'lead')) + '</p>' + (ST.only ? placeHTML() : ST.ask ? (ST.voice1 ? voiceHTML() + (ST.needFace === false ? '' : facesHTML()) : facesHTML() + (ST.mute ? '' : voiceHTML())) + (ST.askP ? placeHTML() : '') : (W.StudioScan ? W.StudioScan.card() : '') + facesHTML() + placeHTML() + voiceHTML() + (W.StudioTalk ? W.StudioTalk.card() : '')) + '<p class="ho-fine">' + esc(t('fine')) + '</p>' +
      (some && !ST.ask ? '<button type="button" class="st-quiet' + (ST.sure === 'all' ? ' is-sure' : '') + '" data-me="wipe">' + esc(t(ST.sure === 'all' ? 'wipeSure' : 'wipe')) + '</button>' : '') + msg('all') +
      (ST.ask ? '<div class="cx-foot">' + btn('next', t('next'), 'ld-btn--primary ld-btn--block', !!ST.busy || !!REC) + (ST.needFace === false || ST.only ? '' : '<button type="button" class="st-quiet me-alone" data-me="alone">' + esc(t('alone')) + '</button>') + '</div>' : '');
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
    return p.then(function () { if (ST !== me) return true; me.busy = ''; paint(); return true; }, function (e) { if (ST !== me) return false; me.busy = ''; var m = String(e && e.message || ''); if (gate(e)) { me.step = 'in'; paint(); return false; } say(at === 'pl' ? 'place' : at, t({many: 'many', noFace: 'noFace', short: 'short', quiet: 'quiet', noSound: 'noSound'}[m] || 'fail')); return false; });
  }
  function sure(k) { clearTimeout(sureT); if (ST.sure === k) { ST.sure = ''; return true; } ST.sure = k; ST.msg = ''; paint(); var me = ST; sureT = setTimeout(function () { if (ST === me && me.sure === k) { me.sure = ''; paint(); } }, 4000); return false; }
  function choose(accept, cam, many, side) {
    return new Promise(function (ok) { var i = D.createElement('input'); i.type = 'file'; i.accept = accept; if (cam) i.setAttribute('capture', side || 'user'); if (many) i.multiple = true; i.style.display = 'none'; i.onchange = function () { ok(Array.prototype.slice.call(i.files || [])); i.remove(); }; D.body.appendChild(i); i.click(); });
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
    if (k === 'next') { var mP = ST.needFace !== false && !ME.photos.length, mV = !ST.mute && !ME.who; if (!mP && !mV) { if (ST.busy) return; return keepPlace().then(function (ok) { if (ok && ST) finish({alone: false}); }); } say(mP ? 'photo' : 'who', t(mP ? 'needP' : 'needV')); var s = body().querySelectorAll('.me-s')[(mP ? 0 : 1) ^ (ST.voice1 ? 1 : 0)]; if (s) s.scrollIntoView({block: 'center'}); return; }
    if (k === 'sign') return W.StudioMember && W.StudioMember.sheet('ai');
    if (k === 'again') return fill();
    if (k === 'rec') return rec();
    if (ST.busy) return;
    if (k === 'selfie' || k === 'pick') return choose('image/*', k === 'selfie', k === 'pick').then(function (l) { if (l.length && ST) work('photo', photosIn(l)); });
    if (k === 'have') { var x = ST.have[i]; if (x) work('photo', x.get().then(add).then(function () { took1(x.img); if (ST) ST.have = haves(); })); return; }
    if (k === 'pdel') { if (!sure('p' + i)) return; var l = names(); l.splice(i, 1); ls(NO, '1'); return work('photo', set({photos: l}).then(function () { if (ST) ST.have = haves(); })).then(function (ok) { if (ok && ST && l.length && i === 0) ofUrl(ME.photos[0].url).then(count).then(function (n) { if (n === 0 && ST) say('photo', t('noFaceLeft')); }, function () { }); }); }
    if (k === 'who') return work('who', set({voice: {who: b.getAttribute('data-k'), type: typeOf()}}));
    if (k === 'pk') { ST.pk = b.getAttribute('data-k'); return paint(); }
    if (k === 'plnew' || k === 'plstop') { ST.add = k === 'plnew'; ST.msg = ''; return paint(); }
    if (k === 'plpics' || k === 'plcam') return choose(k === 'plcam' ? 'image/*' : 'image/*,video/*', k === 'plcam', k === 'plpics', 'environment').then(function (l) { if (l.length && ST) work('place', placeIn(l)); });
    if (k === 'plst') { var nid = newId(); return work('pl', set({places: rawPlaces().concat([{id: nid, kind: ST.pk || 'kitchen', style: b.getAttribute('data-k'), photos: []}]), place: nid}).then(function () { if (ST) ST.add = false; })); }
    if (k === 'pl') { ST.add = false; var one = ME.places[i]; if (!one || one.id === ME.place) return paint(); return work('pl', set({place: one.id})); }
    if (k === 'pldel') { if (!sure('l' + i)) return; return work('pl', set({places: rawPlaces().map(function (x) { if (x.id === ME.place) x.photos.splice(i, 1); return x; })})); }
    if (k === 'plgone') { if (!sure('pl')) return; return work('pl', set({places: rawPlaces().filter(function (x) { return x.id !== ME.place; })})); }
    if (k === 'other') TOOK = '';
    if (k === 'other') return work('who', set({used: null})).then(function (ok) { if (ok) say('who', t('otherOk')); });
    if (k === 'own') { ST.own = true; ST.msg = ''; return paint(); }
    if (k === 'note') { if (!ST.yes) return say('voice', t('yesFirst')); return choose('audio/*,.m4a,.mp3,.ogg,.opus,.wav,.aac').then(function (l) { if (l[0] && ST) work('voice', keepVoice(l[0])); }); }
    if (k === 'vdel') { if (!sure('v')) return; ST.own = false; ST.yes = false; return work('voice', set({sample: null})); }
    if (k === 'wipe') { if (!sure('all')) return; ST.own = false; ST.yes = false; ls(NO, '1'); return work('all', CN.call({action: 'me_clear'}).then(took).then(function () { var AM = W.StudioAiMedia; if (AM && AM.setFaces) AM.setFaces([]); if (ST) ST.have = haves(); })).then(function (ok) { if (ok) say('all', t('wiped')); }); }
  }
  /* the next page opens first, then this one goes from under it: no flash of the room in between, and the phone's Back keeps its count */
  function keepPlace() {
    var st = ST.askP && !ME.places.length && ST.pk ? Object.keys(C.PLACES[ST.pk].styles)[0] : '', id = newId();
    return st ? work('pl', set({places: [{id: id, kind: ST.pk, style: st, photos: []}], place: id})) : Promise.resolve(true);
  }
  function finish(r) { if (ST && ST.ask && ST.needFace !== false && !r.alone && names()[0]) ls(OK1, names()[0]); var f = ST && ST.done; if (ST) ST.done = null; if (f) f(r); setTimeout(function () { P.close(PID); }, 0); }
  function fill() {
    var me = ST; me.step = 'busy'; paint();
    var SP = W.StudioSpace, a = W.StudioAcc && W.StudioAcc.cur && W.StudioAcc.cur();
    Promise.all([load(true), SP && SP.load && a ? SP.load(a).catch(function () { }) : null]).then(function () { if (ST !== me) return; me.have = haves(); me.voice1 = me.ask && !me.mute && !ME.who && (ME.photos.length > 0 || me.needFace === false); me.step = 'on'; if (!ME.who && whoOf()) return set({voice: {who: whoOf(), type: typeOf()}}).then(function () { if (ST === me) paint(); }, function () { if (ST === me) paint(); }); paint(); if (me.go === 'place') { me.go = ''; var w = body().querySelector('.me-where'); if (w) w.scrollIntoView({block: 'start'}); } },
      function (e) { if (ST !== me) return; me.step = gate(e) ? 'in' : 'fail'; paint(); });
  }
  /* o: {ask: true, face: false} from ready(); nothing: just the page */
  function open(o) {
    o = o || {}; if (ST) P.close(PID);
    ST = {step: 'busy', ask: o.ask === true, needFace: o.face !== false, have: [], busy: '', msg: o.msg || '', at: o.msg ? 'photo' : '', sure: '', own: false, yes: false, done: o.done || null, askP: o.place === true, mute: o.voice === false, only: o.only === true, add: false, pk: o.place === true ? '' : 'kitchen', go: o.at || ''};
    P.push(PID, {title: t('title'), html: '', cls: 'cx-page me-page', onClose: function () { hush(); stopRec(true); clearTimeout(sureT); var f = ST && ST.done; ST = null; if (f) f(null); }, render: function (b) { b.addEventListener('click', tap); }});
    fill();
  }

  /* ---------- the row in the rooms ---------- */
  function cardIn() {
    var m = ME, who = m && m.who || whoOf(), pic = m && m.photos.length ? m.photos[0].url : '';
    var ph = m && m.photos.length ? (m.photos.length === 1 ? t('c1') : t('cN', {i: m.photos.length}))   : '', vo = m && m.sample ? t('cOwn') : who ? t('cV', {v: t(who)}) : ph ? t('cNoV') : '';
    var np = m && nextPlace(m), line = [ph, vo, m ? (np ? t('k_' + np.kind) : t('cMade')) : ''].filter(Boolean).join(' · '); if (!ph) line = t('cNone'); line = line.charAt(0).toUpperCase() + line.slice(1);
    return '<span class="me-th' + (pic ? '" style="background-image:url(&quot;' + esc(pic) + '&quot;)"' : ' is-none"') + ' aria-hidden="true">' + (pic ? '' : '<svg viewBox="0 0 24 24"><circle cx="12" cy="8.4" r="3.6"/><path d="M4.8 20c.8-3.9 3.7-6 7.2-6s6.4 2.1 7.2 6"/></svg>') + '</span><span class="me-tx"><b>' + esc(t('cT')) + '</b><small>' + esc(line) + '</small></span><span class="me-go">' + esc(t('cEdit')) + '</span>';
  }
  function card() { if (!KNOWN && !LOADING) load().catch(function () { }); return '<button type="button" class="me-card" data-me-card="1">' + cardIn() + '</button>'; }
  /* the same door on the Studio's front page, right under "Make a video with AI" (29 Dec 2026, the owner: "where do I even see the upload
     more image so your AI can clone you button"). It names what it is for, shows the pictures there are, and says "Add" while there is
     room for more. The server is asked only once the page is really on screen, and at most once a minute. */
  var ASKAT = 0, MISS = 0;
  function onScreen() { if (D.hidden) return false; try { var f = W.parent !== W ? W.frameElement : null; if (f && f.parentNode && f.parentNode.classList.contains('rdsf-pre')) return false; } catch (e) { } return true; }
  function frontIn() {
    var m = ME, l = m && m.photos.length ? m.photos.map(function (p) { return p.url; }) : [], full = !!(m && m.photos.length >= PERS.photos);
    var n = m && m.photos.length ? (m.photos.length === 1 ? t('c1') : t('cN', {i: m.photos.length})) + (m.sample ? ' · ' + t('cOwn') : '') : '';
    return '<span class="me-ths n' + Math.min(3, l.length) + '" aria-hidden="true">' + (l.length ? l.slice(0, 3).reverse().map(function (u) { return '<i style="background-image:url(&quot;' + esc(u) + '&quot;)"></i>'; }).join('') : '<i class="is-none">' + W.StudioMe.icon() + '</i>') + '</span>' +
      '<span class="me-tx"><b>' + esc(t(full ? 'fFull' : 'fT')) + '</b>' + (full ? '' : '<small>' + esc(t('fS')) + '</small>') + (n ? '<small class="me-n">' + esc(n) + '</small>' : '') + '</span><span class="me-go">' + esc(t(full ? 'cEdit' : 'fGo')) + '</span>';
  }
  function front() {
    if (!KNOWN && !LOADING && onScreen() && Date.now() - ASKAT > 60000) { ASKAT = Date.now(); load().catch(function () { if (MISS++ < 5) ASKAT = 0; }); }   /* right after the start the sign-in is not ready yet: the next paint of the page asks again */
    return '<button type="button" class="bx-t bx-low bx-k-violet me-card me-front" data-me-card="1">' + frontIn() + '</button>';
  }
  /* on the page of one video (studio/handoff.js): the place is made up, before it is sent and when the preview is here */
  function placeNote(j, after) {
    if (!j || !j.payload || j.payload.place !== '') return '';
    return '<div class="me-noplace"><p>' + esc(t(after ? 'plWas' : 'plNone')) + '</p><button type="button" class="ld-btn ld-btn--glass" data-me-place="1">' + esc(t('plAdd')) + '</button></div>';
  }
  D.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-me-place]')) open({at: 'place'}); });
  function cards() { offers(); D.querySelectorAll('.me-card').forEach(function (e) { e.innerHTML = e.classList.contains('me-front') ? frontIn() : cardIn(); }); LIS.forEach(function (f) { try { f(ME); } catch (e) { } }); }
  D.addEventListener('click', function (e) { var b = e.target.closest ? e.target.closest('[data-me-card]') : null; if (b) open(); });

  /* ---------- right before a video is sent ---------- */
  /* takes what the person chose as "you" in "Make a video" without a question. 1 Jan 2027, night ("some people have a different profile
     picture, not of themselves"): the profile picture is never taken by itself any more; it is offered under "Already in your app" */
  function auto(face) {
    var AM = W.StudioAiMedia, step = Promise.resolve();
    if (face && !ME.photos.length && !ls(NO)) {
      var l = (AM && AM.faces ? AM.faces() : []).slice(0, 3).map(function (b) { return /^data:/.test(b) ? b : 'data:image/jpeg;base64,' + b; });
      if (l.length) step = l.reduce(function (p, u) { return p.then(function () { return ofUrl(u).then(add).then(function () { took1(u); }).catch(function () { }); }); }, step);
    }
    return step.then(function () { if (!ME.who && whoOf()) return set({voice: {who: whoOf(), type: typeOf()}}).catch(function () { }); });
  }
  /* a photo that was taken from the profile picture by itself, before 1 Jan 2027, and that nobody has looked at since: asked about once */
  var OK1 = 'lowi.me.sure', LK = 'lowi.me.looks';
  function doubt() { var n = names()[0], pr = profile(), m = takenMap(); return !!(n && pr.length && m[n] && m[n] === sig(pr[pr.length - 1]) && ls(OK1) !== n && !Object.keys(lookMap()).some(function (k) { return lookMap()[k] === n; })); }
  function ready(o) {
    o = o || {}; var face = o.face !== false;
    return load(true).then(function () { return auto(face); }).then(function () {
      /* night: where it is filmed is asked once; after that the card and the page of the video say it */
      /* 1 Jan 2027: voice: false = nobody speaks in this video (the film of a day), so no voice is asked for */
      var ask1 = face && doubt(), rest = (!face || ME.photos.length > 0) && !ask1 && (o.voice === false || !!ME.who), askP = o.place !== false && !ME.places.length && !ls(PL);
      if (o.quiet || (rest && !askP)) return {alone: face && (!ME.photos.length || ask1)};
      if (askP) ls(PL, '1'); return new Promise(function (ok) { open({ask: true, face: face, place: askP, only: rest, voice: o.voice, done: ok, msg: ask1 ? t('isYou') : ''}); });
    }, function () { return {alone: false}; });      /* signed out, no member, no net: the page that sends says so in its own words */
  }
  /* ---------- 1 Jan 2027, night: the pictures a person chooses of themselves for the food vlog (studio/day-film.js) ----------
     front (needed), side, body: which saved photo is which stands on this phone; the photos themselves are the same ones as on this page,
     in this order, so the film takes exactly them (connect-core.js meFor). */
  var SLOT = ['front', 'side', 'body'];
  function lookMap() { var m = {}, o = {}, l = names(); try { m = JSON.parse(ls(LK) || '{}') || {}; } catch (e) { } SLOT.forEach(function (k) { if (l.indexOf(m[k]) >= 0) o[k] = m[k]; }); return o; }
  function looks() {
    var m = lookMap(), at = function (n) { return ME.photos.filter(function (p) { return p.name === n; })[0]; }, o = {have: {}, old: [], keys: []}; if (!ME) return o;
    SLOT.forEach(function (k) { if (m[k]) { o.have[k] = at(m[k]).url; o.keys.push(k); } }); o.old = ME.photos.filter(function (p) { return !SLOT.some(function (k) { return m[k] === p.name; }); }).map(function (p) { return {name: p.name, url: p.url}; }); if (o.keys[0] !== 'front') o.keys = []; return o;
  }
  function order(m, drop) { var l = SLOT.map(function (k) { return m[k]; }).filter(Boolean), rest = names().filter(function (n) { return l.indexOf(n) < 0 && n !== drop; }); ls(LK, JSON.stringify(m)); return set({photos: l.concat(rest)}); }
  /* one picture into its place. x: a file or a canvas, or {name} for a saved photo. The one that stood there goes */
  function lookPut(k, x) {
    var m = lookMap(), was = m[k] || ''; if (x && x.name && x.url && !x.type) { m[k] = x.name; SLOT.forEach(function (o) { if (o !== k && m[o] === x.name) delete m[o]; }); return order(m, ''); }
    return (x && x.getContext ? Promise.resolve(x) : ofBlob(x)).then(function (c) { return count(c).then(function (n) {
      if (n > 1) throw new Error('many'); if (n === 0 && k === 'front') throw new Error('noFace'); if (names().length >= PERS.photos && !was) throw new Error('full');
      return Promise.all([jpg(c), CN.call({action: 'me_add', what: 'photo'})]).then(function (r) { return put(r[1].url, r[0], 'image/jpeg').then(function () { var l = names().filter(function (q) { return q !== was; }); m[k] = r[1].name; var lst = SLOT.map(function (o) { return m[o]; }).filter(Boolean), rest = l.filter(function (q) { return lst.indexOf(q) < 0; }); return set({photos: lst.concat(rest)}).then(function (z) { ls(LK, JSON.stringify(m)); return z; }); }); });
    }); });
  }
  function lookDrop(name) { var m = lookMap(); SLOT.forEach(function (k) { if (m[k] === name) delete m[k]; }); return order(m, name); }
  function lookUrl(k) { return lookMap()[k] || ''; }
  /* the stored photos as files, for the room "Make a video" on a new phone */
  function files() { return load().then(function () { return Promise.all(ME.photos.slice(0, 3).map(function (p) { return ofUrl(p.url).then(function (c) { return c.toDataURL('image/jpeg', 0.9).split(',')[1]; }); })); }).catch(function () { return []; }); }
  /* 30 Dec 2026: the saved places for the room "Make a video": name and picture, and the one that counts for the next video */
  function places() { if (!ME) return {on: '', list: []}; return {on: ME.place, list: ME.places.map(function (x) { return {id: x.id, name: plName(x), pic: x.photos.length ? x.photos[0].url : ''}; })}; }
  /* 31 Dec 2026: what studio/scan.js needs from here: the face finder, the store, the age */
  var kit = {finder: finder, call: CN.call, put: put, set: set, load: load, state: function () { return ME; }, minor: minor};
  W.StudioMe = {kit: kit, vlog: {get: looks, put: lookPut, drop: lookDrop, name: lookUrl, load: load, haves: function () { return haves(); }, choose: choose, took: took1, err: function (e) { var m = String(e && e.message || ''); return gate(e) ? 'gate' : t({many: 'many', noFace: 'noFace'}[m] || 'fail'); }, looking: function () { return t('looking'); }}, places: places, known: function () { return load(); }, placeNote: placeNote, offerHTML: offerHTML, offerKey: offerKey, tookOffer: function (o) { OFFER = o || null; if (OFFER) TOOK = ''; }, open: open, card: card, front: front, ready: ready, files: files, on: function (f) { LIS.push(f); }, title: function () { return t('title'); }, sub: function () { return t('rowS'); }, icon: function () { return '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.6"/><path d="M5 19.500c.8-3.800 3.500-5.700 7-5.700s6.200 1.900 7 5.700"/></svg>'; }, _T: T, _plain: plain};
})();
