/* LOWiSPIKE Studio > Profile > Spoken (30 Nov 2026). Emmanuel, with Davi's talking videos (a man in his car, one viral line on top):
   "for the people who do the spoken videos ... we click on spoken, and we immediately see text on screen. Perfectly already placed. With
   the thumbnail that the user already uploaded of themselves ... every day I basically see how my video would look like ... on my
   profile, just like Davi's account ... I like a text on screen ... I click on it ... our own camera opens, which the text doesn't
   disappear ... a microphone button ... reads the text on screen to me, so I can memorize it ... press on it and it records, and when I
   remove my thumb it stops ... or I can just long press ... save the video ... the best quality ... with the text on screen on it ...
   see the transcript of my own video and edit based on the transcript ... auto cut pauses or auto cut filler words ... the person can
   just record ... and yap ... you would direct the yapping and cut it to ... a nice 61-second video ... after they've recorded it, they
   can just swipe to the next one ... kick out like 6 videos ... a button to press new text on screen".
   The parts:
   - Grid: the account's texts on screen over the person's own photo (9:16, the place they film in), like a profile of finished videos.
     "✨ New texts" writes new ones (studio-ai "spoken": in the creator's voice and in the exact shape of the viral examples: the account's
     inspo and its own viral videos), "＋" lets them write one. The photo is kept on this phone only (IndexedDB lowi-spoken).
   - Recorder: our own camera, the text stays on top. Tap the round button: it records until the next tap; hold it: it records while held.
     Pauses are free (one video). The speaker reads the text aloud (never while recording). Swipe left / right for the next text.
     The text is drawn into the video itself (canvas + MediaRecorder, 1080x1920, 10 Mbit/s, the sound of the microphone).
   - Review: play it back, Save (the phone's share sheet / download), Edit, Next text, Retake.
   - Edit (like Descript): the phone finds every pause itself (the sound's loudness, 20 ms steps), the words come from studio-ai
     "transcribe" (one part of at most ~60 s at a time), each spoken piece is a tap-to-cut chip. Cut pauses, Cut fillers,
     "✨ ~61 s" (studio-ai "edit" picks and orders the pieces; it never adds words), Preview, Save the cut video.
   Nothing is uploaded except the sound for the transcript; videos stay on the phone. */
(function () {
  'use strict';
  var S = window.STUDIO; if (!S || window.StudioSpoken) return;
  var W = window, D = document, esc = S.esc, L = S.L;
  var T = {
    photo: ['Your photo', 'Dein Foto', 'Tu foto'], aiPhoto: ['✨ AI photo', '✨ KI-Foto', '✨ Foto IA'], photoAdd: ['Add a photo of you the way you film (car, desk). It shows under every text.', 'Füg ein Foto von dir hinzu, so wie du filmst (Auto, Schreibtisch). Es liegt unter jedem Text.', 'Añade una foto tuya como grabas (coche, escritorio). Sale debajo de cada texto.'],
    photoBtn: ['Choose a photo', 'Foto wählen', 'Elegir foto'], newT: ['✨ New texts', '✨ Neue Texte', '✨ Textos nuevos'], write: ['＋ Write', '＋ Schreiben', '＋ Escribir'], writing: ['Writing…', 'Schreibe…', 'Escribiendo…'],
    empty: ['No texts yet. Tap ✨ New texts: they are written in your style, from your inspo and your own viral videos.', 'Noch keine Texte. Tipp auf ✨ Neue Texte: sie werden in deinem Stil geschrieben, aus deiner Inspo und deinen eigenen viralen Videos.', 'Aún no hay textos. Toca ✨ Textos nuevos: se escriben en tu estilo, con tu inspo y tus vídeos virales.'],
    viral: ['Your viral videos', 'Deine viralen Videos', 'Tus vídeos virales'], viralSub: ['Paste links of videos that went viral (yours or ones to copy), one per line. Their text on screen teaches the AI your style.', 'Füg Links von Videos ein, die viral gingen (deine oder welche zum Nachmachen), einer pro Zeile. Ihr Text bringt der KI deinen Stil bei.', 'Pega enlaces de vídeos virales (tuyos o para copiar), uno por línea. Su texto enseña tu estilo a la IA.'],
    viralGo: ['Read them', 'Einlesen', 'Leer'], viralN: ['{n} videos learned', '{n} Videos gelernt', '{n} vídeos aprendidos'], reading: ['Reading {a} of {b}…', 'Lese {a} von {b}…', 'Leyendo {a} de {b}…'],
    del: ['Delete', 'Löschen', 'Borrar'], done: ['Done', 'Fertig', 'Listo'], cancel: ['Cancel', 'Abbrechen', 'Cancelar'], save: ['Save', 'Speichern', 'Guardar'],
    camNo: ['The camera did not open. Allow camera and microphone for this app.', 'Die Kamera ging nicht auf. Erlaube Kamera und Mikrofon für diese App.', 'La cámara no se abrió. Permite cámara y micrófono.'],
    moveHint: ['Drag the text where it does not cover your face. A− / A+ or two fingers change its size.', 'Zieh den Text dorthin, wo er dein Gesicht nicht verdeckt. A− / A+ oder zwei Finger ändern die Größe.', 'Arrastra el texto donde no tape tu cara. A− / A+ o dos dedos cambian el tamaño.'],
    smaller: ['Smaller text', 'Kleinerer Text', 'Texto más pequeño'], bigger: ['Bigger text', 'Größerer Text', 'Texto más grande'],
    camWhy: ['The camera did not open ({e}). On iPhone: Settings > Safari > Camera and Microphone > Allow, then open the app again.', 'Die Kamera ging nicht auf ({e}). Auf dem iPhone: Einstellungen > Safari > Kamera und Mikrofon > Erlauben, dann die App neu öffnen.', 'La cámara no se abrió ({e}). En iPhone: Ajustes > Safari > Cámara y Micrófono > Permitir, y abre la app otra vez.'],
    noMic: ['The microphone is blocked, so this video has no sound. Allow the microphone to record your voice.', 'Das Mikrofon ist gesperrt, dieses Video hat keinen Ton. Erlaube das Mikrofon, damit deine Stimme drauf ist.', 'El micrófono está bloqueado, este vídeo no tendrá sonido. Permite el micrófono para grabar tu voz.'],
    tapHold: ['Tap to record, tap to pause. Or hold.', 'Tippen: aufnehmen, tippen: Pause. Oder halten.', 'Toca para grabar y pausar. O mantén.'],
    read: ['Read it to me', 'Vorlesen', 'Léemelo'], flip: ['Flip camera', 'Kamera drehen', 'Girar cámara'], asPhoto: ['Use as my photo', 'Als mein Foto', 'Usar como foto'], photoSet: ['Photo saved', 'Foto gespeichert', 'Foto guardada'],
    finish: ['Done ✓', 'Fertig ✓', 'Listo ✓'], retake: ['Retake', 'Neu aufnehmen', 'Repetir'], next: ['Next text ›', 'Nächster Text ›', 'Siguiente ›'], edit: ['✂︎ Edit', '✂︎ Schneiden', '✂︎ Editar'],
    saveV: ['Save video', 'Video speichern', 'Guardar vídeo'], saved: ['Saved ✓', 'Gespeichert ✓', 'Guardado ✓'], noRec: ['This phone cannot record here.', 'Dieses Handy kann hier nicht aufnehmen.', 'Este móvil no puede grabar aquí.'],
    listen: ['Finding the pauses…', 'Suche die Pausen…', 'Buscando las pausas…'], tx: ['Writing down what you said… {p}%', 'Schreibe auf, was du gesagt hast… {p}%', 'Escribiendo lo que dijiste… {p}%'],
    noSound: ['Could not read the sound of this video.', 'Der Ton dieses Videos ließ sich nicht lesen.', 'No se pudo leer el sonido.'],
    cutP: ['Cut pauses', 'Pausen raus', 'Quitar pausas'], cutF: ['Cut fillers', 'Füllwörter raus', 'Quitar muletillas'], ai61: ['✨ ~61 s', '✨ ~61 s', '✨ ~61 s'], prev: ['▶ Preview', '▶ Vorschau', '▶ Ver'],
    stopP: ['■ Stop', '■ Stopp', '■ Parar'], saveCut: ['Save the cut video', 'Geschnittenes Video speichern', 'Guardar vídeo editado'], making: ['Making… {p}%', 'Erstelle… {p}%', 'Creando… {p}%'],
    edHelp: ['Tap a piece to cut it out, tap again to keep it.', 'Tipp ein Stück an, um es rauszuschneiden, nochmal tippen zum Behalten.', 'Toca un trozo para quitarlo, otra vez para dejarlo.'],
    aiFail: ['The AI did not answer. Try again.', 'Die KI hat nicht geantwortet. Nochmal versuchen.', 'La IA no respondió. Inténtalo otra vez.'], signIn: ['Sign in to the app to use the AI.', 'Melde dich in der App an, um die KI zu nutzen.', 'Inicia sesión en la app para usar la IA.'],
    limit: ['That is enough AI for today. Try again tomorrow.', 'Für heute ist genug KI genutzt. Morgen wieder.', 'Ya usaste bastante IA hoy. Mañana otra vez.'], newText: ['Your text on screen', 'Dein Text im Video', 'Tu texto en pantalla'],
    sec: ['{s} s', '{s} s', '{s} s'], kept: ['Kept: {s}', 'Behalten: {s}', 'Queda: {s}'], back: ['Back', 'Zurück', 'Atrás']
  };
  var li = L === 'de' ? 1 : L === 'es' ? 2 : 0;
  var t = function (k, v) { var s = (T[k] || [k])[li] || T[k][0]; if (v) for (var q in v) s = s.split('{' + q + '}').join(v[q]); return s; };
  var A = null, HOST = null, THUMB = '', REC = null, BUSY = false;
  /* where the text sits and how big it is (30 Nov 2026, Emmanuel: "I need ... to size the text, and move it a bit around, because this one
     is covering my face"): per account, x / y as fractions of the 9:16 video (y = the top of the text), size in px at 390 px wide;
     Davi's spot by default. The grid, the camera and the saved video all read this one place. */
  var POS0 = {x: 0.5, y: 0.17, s: 21};
  function POS() { var p = (A && A.spPos) || POS0; return {x: +p.x || 0.5, y: +p.y || 0.17, s: +p.s || 21}; }
  function setPos(p) { A.spPos = {x: Math.round(p.x * 1000) / 1000, y: Math.round(p.y * 1000) / 1000, s: Math.round(p.s * 10) / 10}; }

  /* ---------- the photo, on this phone only ---------- */
  var dbP = null;
  function db() { return dbP || (dbP = new Promise(function (ok, no) { var r = W.indexedDB.open('lowi-spoken', 1); r.onupgradeneeded = function () { r.result.createObjectStore('thumb'); }; r.onsuccess = function () { ok(r.result); }; r.onerror = function () { no(r.error); }; })); }
  function thumbGet(id) { return db().then(function (d) { return new Promise(function (ok) { var q = d.transaction('thumb').objectStore('thumb').get(id); q.onsuccess = function () { ok(q.result || null); }; q.onerror = function () { ok(null); }; }); }).catch(function () { return null; }); }
  function thumbPut(id, blob) { return db().then(function (d) { return new Promise(function (ok) { var tx = d.transaction('thumb', 'readwrite'); tx.objectStore('thumb').put(blob, id); tx.oncomplete = ok; tx.onerror = ok; }); }).catch(function () { }); }
  function toThumb(src) {   /* any picture -> 1080x1920 cover, JPEG */
    return new Promise(function (ok, no) {
      var draw = function (el, w, h) { var c = D.createElement('canvas'); c.width = 1080; c.height = 1920; var x = c.getContext('2d'), s = Math.max(1080 / w, 1920 / h); x.drawImage(el, (1080 - w * s) / 2, (1920 - h * s) / 2, w * s, h * s); c.toBlob(function (b) { b ? ok(b) : no(new Error('jpg')); }, 'image/jpeg', 0.86); };
      if (src instanceof HTMLVideoElement) return draw(src, src.videoWidth, src.videoHeight);
      var im = new Image(); im.onload = function () { draw(im, im.naturalWidth, im.naturalHeight); URL.revokeObjectURL(im.src); }; im.onerror = no; im.src = URL.createObjectURL(src);
    });
  }
  function setThumb(blob) { return thumbPut(A.id, blob).then(function () { if (THUMB) URL.revokeObjectURL(THUMB); THUMB = URL.createObjectURL(blob); paint(); }); }

  /* ---------- texts ---------- */
  function texts() { A.spoken = A.spoken || []; return A.spoken; }
  function save() { try { W.StudioAcc.save(); } catch (e) { } }
  function aiErr(e) { var m = String(e && e.message || ''); S.toast(m === 'sign_in' ? t('signIn') : m === 'limit' ? t('limit') : t('aiFail')); }
  function more(btn) {
    if (BUSY) return; BUSY = true; if (btn) { btn.disabled = true; btn.textContent = t('writing'); }
    var ex = W.StudioAcc.examplesOf ? W.StudioAcc.examplesOf(A) : [], bio = W.StudioAcc.style ? W.StudioAcc.style() : '';
    S.ai({action: 'spoken', bio: bio, examples: ex, n: 6, avoid: texts().slice(-30).map(function (x) { return x.text; }), lang: L}).then(function (j) {
      (j.texts || []).forEach(function (s) { texts().unshift({id: 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), text: s, at: Date.now()}); });
      save();
    }).catch(aiErr).then(function () { BUSY = false; paint(); });
  }
  /* the text as it sits on the video (DOM): white, bold, a dark outline, centred near the top */
  function overlay(s) { var P = POS(); return '<div class="sp-tx" style="left:' + (P.x * 100) + '%;top:' + (P.y * 100) + '%;font-size:' + (P.s / 3.9).toFixed(2) + 'cqw"><span>' + esc(s).replace(/\n/g, '<br>') + '</span></div>'; }

  /* ---------- the grid ---------- */
  function paint() {
    if (!HOST || !HOST.isConnected) return;
    var list = texts(), learned = (A.myViral || []).length;
    /* 30 Nov 2026 (Emmanuel: "too messy"): one main button, ＋ to write, ⋯ for the photo, the AI photo and your viral videos */
    HOST.innerHTML = '<div class="sp-bar"><button class="btn pri" data-sp="more">' + esc(t('newT')) + '</button><button class="btn sp-sq" data-sp="write" aria-label="' + esc(t('write')) + '">＋</button><button class="btn sp-sq" data-sp="tools" aria-label="' + esc(t('photo')) + '">⋯</button></div>' +
      (THUMB ? '' : '<button class="sp-photo" data-sp="photo"><b>📷 ' + esc(t('photoBtn')) + '</b><small>' + esc(t('photoAdd')) + '</small></button>') +
      (list.length ? '<div class="grid sp-grid">' + list.map(function (x, i) {
        return '<button class="tile sp-tile' + (x.done ? ' sp-done' : '') + '" data-sp="rec" data-i="' + i + '" aria-label="' + esc(x.text) + '"><div class="sp-cv"' + (THUMB ? ' style="background-image:url(&quot;' + THUMB + '&quot;)"' : '') + '>' + overlay(x.text) + '</div>' + (x.done ? '<span class="sp-ok">✓</span>' : '') + '</button>';
      }).join('') + '</div>' : '<div class="empty">' + esc(t('empty')) + '</div>');
  }
  function pickPhoto() {
    var f = D.createElement('input'); f.type = 'file'; f.accept = 'image/*';
    f.onchange = function () { var x = f.files && f.files[0]; if (x) toThumb(x).then(setThumb).catch(function () { }); };
    f.click();
  }
  function writeDlg(i) {
    var x = i != null ? texts()[i] : null;
    S.dlg('<h2>' + esc(t('newText')) + '</h2><textarea id="spW" style="min-height:140px">' + esc(x ? x.text : '') + '</textarea><div class="btns">' + (x ? '<button class="btn" data-sp="wdel" data-i="' + i + '">' + esc(t('del')) + '</button>' : '<button class="btn" data-sp="wcancel">' + esc(t('cancel')) + '</button>') + '<button class="btn pri" data-sp="wsave" data-i="' + (i == null ? '' : i) + '">' + esc(t('save')) + '</button></div>');
  }
  /* "Your viral videos": paste many links at once; each one is read (studio-ai "words": its text on screen and spoken words) */
  function viralDlg() {
    var n = (A.myViral || []).length;
    S.dlg('<h2>' + esc(t('viral')) + '</h2><p class="note">' + esc(t('viralSub')) + '</p><textarea id="spV" inputmode="url" autocapitalize="off" style="min-height:120px" placeholder="https://www.tiktok.com/@…"></textarea>' +
      (n ? '<p class="note">' + esc(t('viralN', {n: n})) + '</p>' : '') + '<p class="note" id="spVp"></p><div class="btns"><button class="btn" data-sp="wcancel">' + esc(t('done')) + '</button><button class="btn pri" data-sp="vgo">' + esc(t('viralGo')) + '</button></div>');
  }
  function viralGo(btn) {
    var links = String((D.getElementById('spV') || {}).value || '').split(/\s+/).filter(function (u) { return /^https:\/\/([a-z0-9-]+\.)*(tiktok\.com|instagram\.com)\//i.test(u); }).slice(0, 30);
    if (!links.length) return; btn.disabled = true; A.myViral = A.myViral || [];
    var have = {}, i = 0; A.myViral.forEach(function (v) { have[v.link] = 1; });
    var p = D.getElementById('spVp');
    links.reduce(function (pr, u) { return pr.then(function () { i++; if (p) p.textContent = t('reading', {a: i, b: links.length}); if (have[u]) return;
      return S.ai({action: 'words', link: u}).then(function (j) { if (j.onscreen || j.transcript || j.caption) A.myViral.push({link: u, onscreen: j.onscreen || '', hook: (j.onscreen || j.caption || '').split('\n')[0].slice(0, 200), transcript: (j.transcript || '').slice(0, 1000), at: Date.now()}); }).catch(function (e) { if (/limit|sign_in/.test(String(e && e.message))) { aiErr(e); throw e; } }); }); }, Promise.resolve())
      .catch(function () { }).then(function () { A.myViral = A.myViral.slice(-60); save(); S.dlgClose(); paint(); });
  }

  /* ---------- the recorder ---------- */
  function recMime() { var M = W.MediaRecorder; if (!M) return ''; return ['video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].filter(function (m) { try { return M.isTypeSupported(m); } catch (e) { return false; } })[0] || ''; }
  function wrap(x, s, maxW) { var out = []; String(s || '').split('\n').forEach(function (para) { var line = ''; para.split(/\s+/).forEach(function (w) { var tryL = line ? line + ' ' + w : w; if (x.measureText(tryL).width > maxW && line) { out.push(line); line = w; } else line = tryL; }); out.push(line); }); return out; }
  var FONT = '700 {s}px system-ui, -apple-system, "SF Pro Display", "Helvetica Neue", sans-serif';
  function drawText(x, s, w, h) {
    var P = POS(), fs = P.s * w / 390, lh = fs * 1.22; x.font = FONT.replace('{s}', fs); x.textAlign = 'center'; x.textBaseline = 'middle';
    var ls = wrap(x, s, w * 0.86), y0 = P.y * h + lh / 2;
    x.lineJoin = 'round'; x.lineWidth = fs * 0.14; x.strokeStyle = 'rgba(0,0,0,.6)'; x.fillStyle = '#fff';
    ls.forEach(function (l, i) { var y = y0 + i * lh; x.shadowColor = 'rgba(0,0,0,.55)'; x.shadowBlur = fs * 0.35; x.strokeText(l, P.x * w, y); x.shadowBlur = 0; x.fillText(l, P.x * w, y); });
  }
  function cover(x, v, w, h, mirror) { var vw = v.videoWidth || w, vh = v.videoHeight || h, s = Math.max(w / vw, h / vh); x.save(); if (mirror) { x.translate(w, 0); x.scale(-1, 1); } x.drawImage(v, (w - vw * s) / 2, (h - vh * s) / 2, vw * s, vh * s); x.restore(); }
  function lang(s) { return /[äöüßÄÖÜ]|\b(ich|nicht|und|du|das|ist)\b/i.test(s) ? 'de-DE' : /[ñ¿¡]|\b(que|el|los|las|una|por)\b/i.test(s) ? 'es-ES' : (L === 'de' ? 'de-DE' : L === 'es' ? 'es-ES' : 'en-US'); }
  function say(s) { try { var u = new SpeechSynthesisUtterance(s); u.lang = lang(s); u.rate = 0.95; W.speechSynthesis.cancel(); W.speechSynthesis.speak(u); } catch (e) { } }

  function openRec(i) {
    if (!recMime() || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { S.toast(t('noRec')); return; }
    closeRec();
    var el = D.createElement('section'); el.id = 'spRec'; el.className = 'sp-rec'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); D.body.appendChild(el);
    REC = {el: el, i: i, face: 'user', stream: null, rec: null, parts: [], state: 'idle', ms: 0, t0: 0, cv: D.createElement('canvas'), v: D.createElement('video'), raf: 0, hold: 0, down: 0, blob: null, url: ''};
    REC.v.playsInline = true; REC.v.muted = true; REC.v.setAttribute('playsinline', ''); REC.cv.width = 1080; REC.cv.height = 1920;
    recPaint(); startCam();
  }
  function cur() { return texts()[REC.i] || {text: ''}; }
  function recPaint() {
    var R = REC, el = R.el, n = texts().length, live = R.state === 'rec'; el.classList.toggle('sp-idle', R.state === 'idle');
    el.innerHTML = '<div class="sp-stage"><div class="sp-cam"></div>' + overlay(cur().text) + '</div>' +
      '<div class="sp-top"><button class="ib" data-sp="rclose" aria-label="' + esc(t('back')) + '">✕</button><span class="sp-n">' + (R.i + 1) + ' / ' + n + '</span>' +
      (R.state !== 'idle' ? '' : '<button class="ib sp-a" data-sp="tsize" data-d="-1.5" aria-label="' + esc(t('smaller')) + '">A−</button><button class="ib sp-a" data-sp="tsize" data-d="1.5" aria-label="' + esc(t('bigger')) + '">A+</button>') +
      '<button class="ib" data-sp="read" aria-label="' + esc(t('read')) + '"' + (live ? ' disabled' : '') + '>🔊</button><button class="ib" data-sp="flip" aria-label="' + esc(t('flip')) + '"' + (R.state !== 'idle' ? ' disabled' : '') + '>⟲</button></div>' +
      '<div class="sp-bot"><div class="sp-time">' + clock(R.ms + (live ? Date.now() - R.t0 : 0)) + '</div>' +
      '<div class="sp-row">' + (R.state === 'idle' ? '<button class="sp-small" data-sp="asphoto">' + esc(t('asPhoto')) + '</button>' : '<button class="sp-small" data-sp="retake">' + esc(t('retake')) + '</button>') +
      '<button class="sp-btn' + (live ? ' on' : '') + '" data-sp="shoot" aria-label="' + esc(t('tapHold')) + '"><i></i></button>' +
      (R.state === 'paused' ? '<button class="sp-small sp-fin" data-sp="finish">' + esc(t('finish')) + '</button>' : '<span class="sp-small sp-ghost"></span>') + '</div>' +
      '<p class="sp-hint">' + esc(R.state === 'idle' ? t('moveHint') : t('tapHold')) + '</p></div>';
    if (R.v) el.querySelector('.sp-cam').appendChild(R.v);
    el.querySelector('.sp-cam').classList.toggle('mir', R.face === 'user');
  }
  function clock(ms) { var s = Math.floor(ms / 1000); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  function startCam() {
    var R = REC; stopTracks();
    /* 30 Nov 2026 (Emmanuel: "why isn't the camera working here?"): asking for camera AND microphone at once fails completely when only the
       microphone is blocked (or a phone dislikes the size wish). Now step by step: both with the wished size, both plain, camera only
       (recorded without sound, and it says so); the reason is shown when even that fails. play() refusing is not a failure. */
    var GU = function (c) { return navigator.mediaDevices.getUserMedia(c); };
    var vid = {facingMode: R.face, width: {ideal: 1080}, height: {ideal: 1920}, frameRate: {ideal: 30}};
    GU({video: vid, audio: {echoCancellation: true, noiseSuppression: true}})
      .catch(function () { return GU({video: {facingMode: R.face}, audio: true}); })
      .catch(function () { return GU({video: {facingMode: R.face}}).then(function (s) { R.noMic = true; S.toast(t('noMic')); return s; }); })
      .catch(function () { return GU({video: true}); })
      .then(function (s) {
        if (REC !== R) { s.getTracks().forEach(function (k) { k.stop(); }); return; }
        R.stream = s; R.v.srcObject = s; R.v.setAttribute('autoplay', ''); R.v.setAttribute('muted', ''); R.v.setAttribute('playsinline', '');
        var pr = R.v.play(); if (pr && pr.catch) pr.catch(function () { });
      }, function (e) { S.toast(t('camWhy', {e: (e && (e.name || e.message)) || '?'})); closeRec(); });
  }
  function stopTracks() { var R = REC; if (R && R.stream) { R.stream.getTracks().forEach(function (k) { k.stop(); }); R.stream = null; } }
  function draw() {
    var R = REC; if (!R) return; var x = R.cv.getContext('2d');
    if (R.v.readyState >= 2) { cover(x, R.v, 1080, 1920, false); drawText(x, cur().text, 1080, 1920); }
    var tm = R.el.querySelector('.sp-time'); if (tm) tm.textContent = clock(R.ms + (R.state === 'rec' ? Date.now() - R.t0 : 0));
    if (R.state === 'rec' && R.ms + Date.now() - R.t0 > 300000) { pause(); finish(); return; }   /* 5 minutes at most */
    R.raf = W.requestAnimationFrame(draw);
  }
  function begin() {
    var R = REC; if (!R.stream) return;
    if (!R.rec) {
      var vs = R.cv.captureStream(30), au = R.stream.getAudioTracks()[0]; if (au) vs.addTrack(au);
      var mt = recMime(); R.rec = new MediaRecorder(vs, {mimeType: mt, videoBitsPerSecond: 10e6, audioBitsPerSecond: 128000}); R.mt = mt.split(';')[0]; R.parts = [];
      R.rec.ondataavailable = function (e) { if (e.data && e.data.size) R.parts.push(e.data); };
      R.rec.onstop = function () { R.blob = new Blob(R.parts, {type: R.mt}); review(); };
      W.cancelAnimationFrame(R.raf); draw(); R.rec.start(1000);
    } else if (R.rec.state === 'paused') R.rec.resume();
    try { W.speechSynthesis.cancel(); } catch (e) { }
    R.state = 'rec'; R.t0 = Date.now(); recPaint();
  }
  function pause() { var R = REC; if (!R || R.state !== 'rec') return; try { R.rec.pause(); } catch (e) { } R.ms += Date.now() - R.t0; R.state = 'paused'; recPaint(); }
  function finish() { var R = REC; if (!R || !R.rec) return; if (R.state === 'rec') pause(); R.state = 'done'; try { R.rec.stop(); } catch (e) { } }
  function closeRec() { if (!REC) return; var R = REC; REC = null; W.cancelAnimationFrame(R.raf); try { if (R.rec && R.rec.state !== 'inactive') { R.rec.onstop = null; R.rec.stop(); } } catch (e) { } if (R.stream) R.stream.getTracks().forEach(function (k) { k.stop(); }); try { W.speechSynthesis.cancel(); } catch (e) { } if (R.url) URL.revokeObjectURL(R.url); R.el.remove(); paint(); }
  function go(d) { var R = REC, n = texts().length; if (!R || R.state !== 'idle' || n < 2) return; R.i = (R.i + d + n) % n; recPaint(); }

  /* ---------- review and save ---------- */
  function review() {
    var R = REC; if (!R) return; W.cancelAnimationFrame(R.raf); stopTracks();
    R.url = URL.createObjectURL(R.blob);
    R.el.innerHTML = '<div class="sp-stage"><video class="sp-play" src="' + R.url + '" playsinline controls autoplay></video></div>' +
      '<div class="sp-top"><button class="ib" data-sp="rclose" aria-label="' + esc(t('back')) + '">✕</button><span class="sp-n">' + clock(R.ms) + '</span></div>' +
      '<div class="sp-bot sp-rev"><button class="btn pri" data-sp="savev">' + esc(t('saveV')) + '</button><button class="btn" data-sp="edit">' + esc(t('edit')) + '</button>' +
      '<button class="btn" data-sp="retake">' + esc(t('retake')) + '</button>' + (texts().length > 1 ? '<button class="btn" data-sp="nexttext">' + esc(t('next')) + '</button>' : '') + '</div>';
  }
  function fileOf(b, tag) { var ext = /mp4/.test(b.type) ? 'mp4' : 'webm'; return new File([b], 'lowispike-spoken-' + tag + '.' + ext, {type: b.type}); }
  function share(f) {
    if (navigator.canShare && navigator.canShare({files: [f]})) return navigator.share({files: [f]}).then(function () { return true; }, function () { return false; });
    var a = D.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; D.body.appendChild(a); a.click(); a.remove(); return Promise.resolve(true);
  }
  function markDone() { var x = texts()[REC.i]; if (x) { x.done = Date.now(); save(); } }

  /* ---------- edit by transcript (like Descript) ---------- */
  /* the speech in a recording: 20 ms loudness steps; quiet for 0.25 s or more is a pause; pieces shorter than 0.15 s are noise */
  function islands(buf) {
    var ch = buf.numberOfChannels, n = buf.length, sr = buf.sampleRate, step = Math.round(sr * 0.02), m = Math.floor(n / step), rms = new Float32Array(m), data = [];
    for (var c = 0; c < ch; c++) data.push(buf.getChannelData(c));
    for (var i = 0; i < m; i++) { var s = 0; for (var j = i * step; j < (i + 1) * step; j += 2) { var v = 0; for (var c2 = 0; c2 < ch; c2++) v += data[c2][j]; v /= ch; s += v * v; } rms[i] = Math.sqrt(s / (step / 2)); }
    var sorted = Array.prototype.slice.call(rms).sort(function (a, b) { return a - b; }), floor = sorted[Math.floor(m * 0.12)] || 0, peak = sorted[Math.floor(m * 0.95)] || 0.1;
    var th = Math.max(0.008, floor * 2.2, floor + (peak - floor) * 0.12), out = [], on = -1, quiet = 0;
    for (var k = 0; k < m; k++) {
      if (rms[k] > th) { if (on < 0) on = k; quiet = 0; }
      else if (on >= 0) { quiet++; if (quiet >= 13) { out.push([on, k - quiet + 1]); on = -1; quiet = 0; } }
    }
    if (on >= 0) out.push([on, m]);
    return {rms: rms, step: 0.02, list: out.filter(function (q) { return (q[1] - q[0]) * 0.02 >= 0.15; }).map(function (q) { return {s: Math.max(0, q[0] * 0.02 - 0.08), e: Math.min(buf.duration, q[1] * 0.02 + 0.1), t: '', f: false}; })};
  }
  /* 16 kHz mono WAV, base64 (what studio-ai "transcribe" takes), for one stretch of the sound */
  function wavB64(buf, s, e) {
    var sr = 16000, n = Math.max(1, Math.floor((e - s) * sr)), ch = buf.numberOfChannels, src = [], r = buf.sampleRate / sr, out = new DataView(new ArrayBuffer(44 + n * 2));
    for (var c = 0; c < ch; c++) src.push(buf.getChannelData(c));
    var str = function (o, x) { for (var i = 0; i < x.length; i++) out.setUint8(o + i, x.charCodeAt(i)); };
    str(0, 'RIFF'); out.setUint32(4, 36 + n * 2, true); str(8, 'WAVE'); str(12, 'fmt '); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 1, true); out.setUint32(24, sr, true); out.setUint32(28, sr * 2, true); out.setUint16(32, 2, true); out.setUint16(34, 16, true); str(36, 'data'); out.setUint32(40, n * 2, true);
    var o0 = Math.floor(s * buf.sampleRate);
    for (var i = 0; i < n; i++) { var k = o0 + Math.floor(i * r), v = 0; for (var c3 = 0; c3 < ch; c3++) v += (src[c3][k] || 0); v /= ch; out.setInt16(44 + i * 2, Math.max(-1, Math.min(1, v)) * 32767, true); }
    var b = new Uint8Array(out.buffer), bin = ''; for (var q = 0; q < b.length; q += 0x8000) bin += String.fromCharCode.apply(null, b.subarray(q, q + 0x8000));
    return btoa(bin);
  }
  var ED = null;
  function edit() {
    var R = REC; if (!R || !R.blob) return;
    ED = {pieces: [], cutP: true, playing: false, buf: null};
    R.el.innerHTML = '<div class="sp-ed"><div class="sp-edtop"><button class="ib" data-sp="edback" aria-label="' + esc(t('back')) + '">‹</button><b>' + esc(t('edit')) + '</b><span id="spDur"></span></div>' +
      '<video class="sp-edv" src="' + R.url + '" playsinline></video><p class="note" id="spEdSt">' + esc(t('listen')) + '</p><div id="spEdBody"></div></div>';
    R.blob.arrayBuffer().then(function (ab) { var AC = W.AudioContext || W.webkitAudioContext, ac = new AC(); return new Promise(function (ok, no) { ac.decodeAudioData(ab, ok, no); }).then(function (b) { try { ac.close(); } catch (e) { } return b; }); })
      .then(function (buf) {
        ED.buf = buf; var I = islands(buf); ED.rms = I.rms; ED.pieces = I.list.length ? I.list : [{s: 0, e: buf.duration, t: '', f: false}];   /* no pause found: one piece */
        /* the words: parts of at most ~60 s cut at pauses, two at a time */
        var parts = [], st0 = 0;
        ED.pieces.forEach(function (p, k) { if (p.e - st0 > 58 && k) { parts.push([st0, ED.pieces[k - 1].e]); st0 = p.s; } });
        parts.push([st0, buf.duration]);
        var done = 0, segs = [], stEl = D.getElementById('spEdSt');
        var one = function (pt) { return S.ai({action: 'transcribe', audio: wavB64(buf, pt[0], pt[1])}).then(function (j) { (j.segs || []).forEach(function (g) { segs.push({s: g.s + pt[0], e: g.e + pt[0], t: g.t, f: g.f}); }); }).catch(function (e) { if (/limit|sign_in/.test(String(e && e.message))) aiErr(e); }).then(function () { done++; if (stEl) stEl.textContent = t('tx', {p: Math.round(done / parts.length * 100)}); }); };
        var q = parts.slice(), run = function () { var p = q.shift(); return p ? one(p).then(run) : Promise.resolve(); };
        if (stEl) stEl.textContent = t('tx', {p: 0});
        return Promise.all([run(), run()]).then(function () { attach(segs); edPaint(); });
      })
      .catch(function () { var s = D.getElementById('spEdSt'); if (s) s.textContent = t('noSound'); });
  }
  /* each phrase goes to the piece it is in; a long piece with several phrases is split at the quietest moment near each phrase edge */
  function attach(segs) {
    var P = ED.pieces, out = [];
    P.forEach(function (p) {
      var inP = segs.filter(function (g) { var mid = (g.s + g.e) / 2; return mid >= p.s - 0.3 && mid <= p.e + 0.3; }).sort(function (a, b) { return a.s - b.s; });
      if (inP.length > 1 && p.e - p.s > 6) {
        var cuts = [p.s];
        inP.slice(1).forEach(function (g) { var a = Math.max(p.s + 0.3, g.s - 0.4), b = Math.min(p.e - 0.3, g.s + 0.4), best = a, bv = 1e9; for (var x = a; x <= b; x += 0.02) { var v = ED.rms[Math.floor(x / 0.02)] || 0; if (v < bv) { bv = v; best = x; } } if (best > cuts[cuts.length - 1] + 0.4) cuts.push(best); });
        cuts.push(p.e);
        for (var k = 0; k < cuts.length - 1; k++) { var s0 = cuts[k], e0 = cuts[k + 1], gs = inP.filter(function (g) { var mid = (g.s + g.e) / 2; return mid >= s0 - 0.2 && mid < e0 + 0.2; });
          out.push({s: s0, e: e0, t: gs.map(function (g) { return g.t; }).join(' '), f: gs.length > 0 && gs.every(function (g) { return g.f; }), on: true}); }
      } else out.push({s: p.s, e: p.e, t: inP.map(function (g) { return g.t; }).join(' '), f: inP.length > 0 && inP.every(function (g) { return g.f; }), on: true});
    });
    ED.pieces = out; ED.order = out.map(function (_p, i) { return i; });
  }
  /* the ranges that make the cut video: kept pieces in their order; with Cut pauses each pause shrinks to a short breath */
  function ranges() {
    var P = ED.pieces, out = [];
    ED.order.forEach(function (i) { var p = P[i]; if (!p.on) return; var last = out[out.length - 1];
      if (!ED.cutP && last && last.i === i - 1) { last.e = p.e; last.i = i; return; }
      out.push({s: p.s, e: p.e, i: i}); });
    if (ED.cutP) out.forEach(function (r) { r.s = Math.max(0, r.s); });
    return out;
  }
  function total() { return ranges().reduce(function (a, r) { return a + r.e - r.s; }, 0); }
  function edPaint() {
    var b = D.getElementById('spEdBody'), st0 = D.getElementById('spEdSt'); if (!b) return;
    if (st0) st0.textContent = t('edHelp');
    var P = ED.pieces;
    b.innerHTML = '<div class="sp-tools"><button class="pill' + (ED.cutP ? ' acc' : '') + '" data-sp="cutp">' + esc(t('cutP')) + '</button><button class="pill" data-sp="cutf">' + esc(t('cutF')) + '</button><button class="pill acc" data-sp="ai61">' + esc(t('ai61')) + '</button><button class="pill" data-sp="prev">' + esc(ED.playing ? t('stopP') : t('prev')) + '</button></div>' +
      '<div class="sp-chips">' + ED.order.map(function (i) { var p = P[i]; return '<button class="sp-chip' + (p.on ? '' : ' off') + (p.f ? ' fil' : '') + '" data-sp="chip" data-i="' + i + '">' + esc(p.t || '…') + ' <small>' + (p.e - p.s).toFixed(1) + 's</small></button>'; }).join('') + '</div>' +
      '<button class="btn pri sp-savecut" data-sp="savecut">' + esc(t('saveCut')) + '</button>';
    var d = D.getElementById('spDur'); if (d) d.textContent = t('kept', {s: Math.round(total()) + ' s'});
  }
  function preview() {
    var v = REC.el.querySelector('.sp-edv'); if (!v) return;
    if (ED.playing) { ED.playing = false; v.pause(); return edPaint(); }
    var rs = ranges(), k = 0; if (!rs.length) return; ED.playing = true; edPaint();
    var goTo = function () { if (!ED || !ED.playing) return; if (k >= rs.length) { ED.playing = false; v.pause(); return edPaint(); } v.currentTime = rs[k].s; v.play().catch(function () { }); };
    v.ontimeupdate = function () { if (!ED || !ED.playing) return; if (v.currentTime >= rs[k].e) { k++; goTo(); } };
    goTo();
  }
  /* the cut video: the kept stretches played one after the other into a canvas, with their own sound (Web Audio), recorded in real time */
  function exportCut(btn) {
    var rs = ranges(); if (!rs.length) return; var mt = recMime(); if (!mt) { S.toast(t('noRec')); return; }
    btn.disabled = true;
    var v = D.createElement('video'); v.playsInline = true; v.setAttribute('playsinline', ''); v.src = REC.url;
    var AC = W.AudioContext || W.webkitAudioContext, ac = new AC(), srcN = ac.createMediaElementSource(v), dest = ac.createMediaStreamDestination(); srcN.connect(dest);
    var cv = D.createElement('canvas'); cv.width = 1080; cv.height = 1920; var x = cv.getContext('2d');
    var stream = cv.captureStream(30); dest.stream.getAudioTracks().forEach(function (k) { stream.addTrack(k); });
    var rec = new MediaRecorder(stream, {mimeType: mt, videoBitsPerSecond: 10e6, audioBitsPerSecond: 128000}), parts = [], k = 0, raf = 0, all = total(), doneS = 0;
    rec.ondataavailable = function (e) { if (e.data && e.data.size) parts.push(e.data); };
    rec.onstop = function () { W.cancelAnimationFrame(raf); try { ac.close(); } catch (e) { } var b = new Blob(parts, {type: mt.split(';')[0]}); btn.disabled = false; btn.textContent = t('saveCut'); share(fileOf(b, 'cut')).then(function (ok) { if (ok) { markDone(); S.toast(t('saved')); } }); };
    var tick = function () { if (v.readyState >= 2) cover(x, v, 1080, 1920, false); var r = rs[k]; if (r) { var p = Math.round((doneS + Math.max(0, v.currentTime - r.s)) / all * 100); btn.textContent = t('making', {p: Math.min(99, p)}); }
      if (r && v.currentTime >= r.e) { v.pause(); doneS += r.e - r.s; k++; if (rec.state === 'recording') rec.pause(); return next(); } raf = W.requestAnimationFrame(tick); };
    var next = function () { if (k >= rs.length) { if (rec.state !== 'inactive') rec.stop(); return; } v.onseeked = function () { v.onseeked = null; cover(x, v, 1080, 1920, false); if (rec.state === 'inactive') rec.start(1000); else if (rec.state === 'paused') rec.resume(); v.play().then(function () { raf = W.requestAnimationFrame(tick); }, function () { rec.stop(); }); }; v.currentTime = rs[k].s; };
    v.onloadedmetadata = function () { ac.resume().then(next, next); };
  }
  function ai61(btn) {
    btn.disabled = true; btn.textContent = t('writing');
    var keepable = ED.order.filter(function (i) { return ED.pieces[i].t; });
    S.ai({action: 'edit', segs: keepable.map(function (i) { var p = ED.pieces[i]; return {t: p.t, d: p.e - p.s}; }), target: 61, hook: (texts()[REC.i] || {}).text || '', bio: W.StudioAcc.style ? W.StudioAcc.style() : '', examples: W.StudioAcc.examplesOf ? W.StudioAcc.examplesOf(A).slice(0, 12) : []})
      .then(function (j) { var keep = (j.keep || []).map(function (n) { return keepable[n]; }).filter(function (i) { return i != null; }); if (!keep.length) throw new Error('ai'); ED.pieces.forEach(function (p) { p.on = false; }); keep.forEach(function (i) { ED.pieces[i].on = true; });
        ED.order = keep.concat(ED.pieces.map(function (_p, i) { return i; }).filter(function (i) { return keep.indexOf(i) < 0; })); ED.cutP = true; })
      .catch(aiErr).then(edPaint);
  }

  /* ---------- taps ---------- */
  function onClick(e) {
    var b = e.target.closest('[data-sp]'); if (!b) return; var k = b.dataset.sp;
    if (k === 'more') return more(b);
    if (k === 'write') return writeDlg(null);
    if (k === 'tools') return S.dlg('<div class="ig-sheet"><button class="ig-row2" data-sp="photo"><span>📷</span><b>' + esc(t('photo')) + '</b></button>' + (W.StudioAiMedia ? '<button class="ig-row2" data-sp="aiphoto"><span>✨</span><b>' + esc(t('aiPhoto')) + '</b></button>' : '') + '<button class="ig-row2" data-sp="viral"><span>🔥</span><b>' + esc(t('viral')) + ((A.myViral || []).length ? ' · ' + A.myViral.length : '') + '</b></button></div><div class="btns"><button class="btn" data-sp="wcancel">' + esc(t('cancel')) + '</button></div>');
    if (k === 'photo') { S.dlgClose(); return pickPhoto(); }
    if (k === 'aiphoto') { S.dlgClose(); } if (k === 'aiphoto') return W.StudioAiMedia.openMe({onUse: function (bl) { toThumb(bl).then(setThumb); }});
    if (k === 'viral') { S.dlgClose(); return viralDlg(); }
    if (k === 'vgo') return viralGo(b);
    if (k === 'wcancel') return S.dlgClose();
    if (k === 'wsave') { var v = String((D.getElementById('spW') || {}).value || '').trim(); if (v) { if (b.dataset.i !== '') texts()[+b.dataset.i].text = v; else texts().unshift({id: 's' + Date.now().toString(36), text: v, at: Date.now()}); save(); } S.dlgClose(); return paint(); }
    if (k === 'wdel') { texts().splice(+b.dataset.i, 1); save(); S.dlgClose(); return paint(); }
    if (k === 'rec') return openRec(+b.dataset.i);
    if (!REC) return;
    if (k === 'rclose') return closeRec();
    if (k === 'read') return say(cur().text);
    if (k === 'tsize') return txSize(+b.dataset.d || 0);
    if (k === 'flip') { REC.face = REC.face === 'user' ? 'environment' : 'user'; recPaint(); return startCam(); }
    if (k === 'asphoto') { if (REC.v.readyState >= 2) toThumb(REC.v).then(setThumb).then(function () { S.toast(t('photoSet')); }); return; }
    if (k === 'retake') { var i = REC.i; closeRec(); return openRec(i); }
    if (k === 'finish') return finish();
    if (k === 'savev') { b.disabled = true; return share(fileOf(REC.blob, 'raw')).then(function (ok) { b.disabled = false; if (ok) { markDone(); b.textContent = t('saved'); } }); }
    if (k === 'nexttext') { var n = (REC.i + 1) % texts().length; closeRec(); return openRec(n); }
    if (k === 'edit') return edit();
    if (k === 'edback') { ED = null; return review(); }
    if (!ED) return;
    if (k === 'chip') { var p = ED.pieces[+b.dataset.i]; p.on = !p.on; return edPaint(); }
    if (k === 'cutp') { ED.cutP = !ED.cutP; return edPaint(); }
    if (k === 'cutf') { ED.pieces.forEach(function (p2) { if (p2.f || !p2.t) p2.on = false; }); return edPaint(); }
    if (k === 'ai61') return ai61(b);
    if (k === 'prev') return preview();
    if (k === 'savecut') return exportCut(b);
  }
  /* the round button: a tap starts / pauses; holding it records while held */
  /* move the text with a finger, size it with two fingers (or A− / A+); never while recording */
  var DR = null;
  function txDown(e) {
    if (!REC || REC.state !== 'idle' || !e.target.closest || !e.target.closest('.sp-rec .sp-tx')) return false;
    var st = REC.el.querySelector('.sp-stage'), r = st.getBoundingClientRect(), P = POS();
    DR = {id: e.pointerId, x0: e.clientX, y0: e.clientY, p0: P, w: r.width, h: r.height, pts: {}}; DR.pts[e.pointerId] = [e.clientX, e.clientY];
    try { e.target.closest('.sp-tx').setPointerCapture(e.pointerId); } catch (x) { } e.preventDefault(); return true;
  }
  function txMove(e) {
    if (!DR || !REC) return; DR.pts[e.pointerId] = [e.clientX, e.clientY];
    var tx = REC.el.querySelector('.sp-tx'), P;
    if (e.pointerId === DR.id) P = {x: Math.max(0.2, Math.min(0.8, DR.p0.x + (e.clientX - DR.x0) / DR.w)), y: Math.max(0.06, Math.min(0.85, DR.p0.y + (e.clientY - DR.y0) / DR.h)), s: POS().s};
    else return;
    setPos(P); if (tx) { tx.style.left = (P.x * 100) + '%'; tx.style.top = (P.y * 100) + '%'; }
  }
  function txUp(e) { if (!DR) return; if (e.pointerId === DR.id) { DR = null; save(); } }
  function txSize(d) { var P = POS(); P.s = Math.max(12, Math.min(40, P.s + d)); setPos(P); save(); var tx = REC && REC.el.querySelector('.sp-tx'); if (tx) tx.style.fontSize = (P.s / 3.9).toFixed(2) + 'cqw'; }
  var PZ = null;
  function pzStart(e) { if (!REC || REC.state !== 'idle' || !e.touches || e.touches.length !== 2) return; var a = e.touches[0], b = e.touches[1]; PZ = {d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1, s: POS().s}; }
  function pzMove(e) { if (!PZ || !e.touches || e.touches.length !== 2) return; var a = e.touches[0], b = e.touches[1], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); var P = POS(); P.s = Math.max(12, Math.min(40, PZ.s * d / PZ.d)); setPos(P); var tx = REC.el.querySelector('.sp-tx'); if (tx) tx.style.fontSize = (P.s / 3.9).toFixed(2) + 'cqw'; }
  function pzEnd() { if (PZ) { PZ = null; save(); } }
  function onDown(e) { if (txDown(e)) return; var b = e.target.closest('[data-sp="shoot"]'); if (!b || !REC) return; e.preventDefault(); REC.down = Date.now(); REC.was = REC.state; if (REC.state !== 'rec') begin(); }
  function onUp(e) { if (!REC || !REC.down) return; var held = Date.now() - REC.down; REC.down = 0; if (held > 350 && REC.state === 'rec') pause(); else if (REC.was === 'rec' && held <= 350) pause(); }
  /* swipe left / right (before recording) for the next text */
  var sx = 0, sy = 0;
  function onTs(e) { if (!REC || !e.touches[0]) return; sx = e.touches[0].clientX; sy = e.touches[0].clientY; }
  function onTe(e) { if (!REC || REC.state !== 'idle' || !e.changedTouches[0] || (e.target.closest && e.target.closest('.sp-tx')) || PZ) return; var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? 1 : -1); }
  D.addEventListener('click', onClick);
  D.addEventListener('pointerdown', onDown); D.addEventListener('pointerup', function (e) { txUp(e); onUp(e); }); D.addEventListener('pointercancel', function (e) { txUp(e); onUp(e); });
  D.addEventListener('pointermove', txMove);
  D.addEventListener('touchstart', pzStart, {passive: true}); D.addEventListener('touchmove', pzMove, {passive: true}); D.addEventListener('touchend', pzEnd, {passive: true});
  D.addEventListener('touchstart', onTs, {passive: true}); D.addEventListener('touchend', onTe, {passive: true});
  D.addEventListener('keydown', function (e) { if (!REC) return; if (e.key === 'Escape') closeRec(); else if (REC.state === 'idle' && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) go(e.key === 'ArrowRight' ? 1 : -1); });

  var css = D.createElement('style');
  css.textContent = '.sp-bar{display:flex;gap:8px;margin:10px 4px}.sp-bar .btn{flex:1 1 auto}.sp-bar .sp-sq{flex:none;width:52px;justify-content:center;padding:0;font-size:20px}' +
    '.sp-photo{display:flex;flex-direction:column;gap:4px;width:calc(100% - 24px);margin:0 12px 12px;padding:14px;border-radius:16px;border:1.5px dashed rgba(120,180,255,.6);background:rgba(120,180,255,.08);color:inherit;font:inherit;text-align:left;cursor:pointer}.sp-photo b{font-size:17px}.sp-photo small{opacity:.8;font-size:14px;line-height:1.35}' +
    '.sp-tile{position:relative;padding:0;border:0;background:#111;aspect-ratio:9/16;overflow:hidden}.sp-cv{position:absolute;inset:0;background:#1b2233 center/cover no-repeat}' +
    '.sp-cv,.sp-stage{container-type:inline-size}.sp-tx{position:absolute;width:86%;transform:translateX(-50%);text-align:center;pointer-events:none;line-height:1.22}.sp-tx span{display:inline-block;color:#fff;font:700 1em/1.22 system-ui,-apple-system,"SF Pro Display",sans-serif;text-shadow:0 0 3px rgba(0,0,0,.85),0 1px 2px rgba(0,0,0,.9);-webkit-text-stroke:.2px rgba(0,0,0,.5)}' +
    '.sp-ok{position:absolute;right:6px;bottom:6px;width:24px;height:24px;border-radius:50%;background:#3dffa0;color:#04261a;font-weight:800;display:grid;place-items:center}.sp-done .sp-cv{opacity:.7}' +
    '.sp-rec{position:fixed;inset:0;z-index:2147483000;background:#000;color:#fff;touch-action:pan-y;-webkit-user-select:none;user-select:none}' +
    '.sp-stage{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(100vw,calc(100dvh * 9 / 16));aspect-ratio:9/16;overflow:hidden;background:#000}.sp-cam{position:absolute;inset:0}.sp-cam video{width:100%;height:100%;object-fit:cover}.sp-cam.mir video{transform:scaleX(-1)}' +
    '.sp-rec .sp-tx span{-webkit-text-stroke:.6px rgba(0,0,0,.6);text-shadow:0 0 6px rgba(0,0,0,.8),0 1px 3px rgba(0,0,0,.9)}.sp-rec .sp-tx{pointer-events:auto;touch-action:none;cursor:move;border-radius:10px;outline:1.5px dashed rgba(255,255,255,0);transition:outline-color .2s}.sp-rec.sp-idle .sp-tx{outline-color:rgba(255,255,255,.55)}.sp-a{font-size:15px!important;font-weight:800}' +
    '.sp-play{width:100%;height:100%;object-fit:contain;background:#000}' +
    '.sp-top{position:absolute;left:0;right:0;top:0;display:flex;align-items:center;gap:10px;padding:calc(env(safe-area-inset-top,0px) + 10px) 14px 0;z-index:2}.sp-top .ib{width:46px;height:46px;border-radius:50%;border:0;background:rgba(0,0,0,.45);color:#fff;font-size:20px}.sp-top .ib:disabled{opacity:.35}.sp-n{flex:1;text-align:center;font-weight:700;text-shadow:0 1px 3px #000}' +
    '.sp-bot{position:absolute;left:0;right:0;bottom:0;padding:0 16px calc(env(safe-area-inset-bottom,0px) + 18px);z-index:2;text-align:center}.sp-time{font:700 17px system-ui;margin-bottom:10px;text-shadow:0 1px 3px #000}' +
    '.sp-row{display:flex;align-items:center;justify-content:space-between;gap:10px}.sp-small{flex:1;min-height:46px;border-radius:23px;border:0;background:rgba(0,0,0,.5);color:#fff;font:600 14px system-ui;padding:6px 10px}.sp-ghost{background:none}.sp-fin{background:#3dffa0;color:#04261a}' +
    '.sp-btn{flex:none;width:86px;height:86px;border-radius:50%;border:5px solid #fff;background:transparent;display:grid;place-items:center;touch-action:none}.sp-btn i{width:66px;height:66px;border-radius:50%;background:#ff3b5c;transition:all .18s}.sp-btn.on i{width:34px;height:34px;border-radius:9px}' +
    '.sp-hint{margin:10px 0 0;font-size:13px;opacity:.85;text-shadow:0 1px 3px #000}.sp-rev{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}.sp-rev .btn{flex:1 1 40%}' +
    '.sp-ed{position:absolute;inset:0;overflow-y:auto;background:#0b0f18;padding:calc(env(safe-area-inset-top,0px) + 10px) 14px calc(env(safe-area-inset-bottom,0px) + 30px)}.sp-edtop{display:flex;align-items:center;gap:10px;margin-bottom:8px}.sp-edtop b{flex:1;font-size:18px}.sp-edtop .ib{width:44px;height:44px;border-radius:50%;border:0;background:rgba(255,255,255,.1);color:#fff;font-size:22px}' +
    '.sp-edv{display:block;width:46%;margin:0 auto 8px;aspect-ratio:9/16;object-fit:cover;border-radius:14px;background:#000}.sp-tools{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}.sp-chips{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 14px}' +
    '.sp-chip{border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.07);color:#fff;border-radius:10px;padding:7px 9px;font:500 15px/1.3 system-ui;text-align:left}.sp-chip small{opacity:.55;font-size:11px}.sp-chip.fil{border-color:rgba(255,200,90,.5)}.sp-chip.off{opacity:.38;text-decoration:line-through}.sp-savecut{width:100%}';
  D.head.appendChild(css);

  function mount(host, acc) {
    HOST = host; A = acc;
    thumbGet(A.id).then(function (b) { if (THUMB) { URL.revokeObjectURL(THUMB); THUMB = ''; } if (b) THUMB = URL.createObjectURL(b); paint(); });
    paint();
  }
  W.StudioSpoken = {mount: mount, _islands: islands, _wav: wavB64, _ed: function () { return ED; }};
})();
