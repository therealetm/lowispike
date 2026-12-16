/* sleep-door.js (4 Dec 2026, Emmanuel: "sleep doesn't have one ... go ahead and make sleep its own app").
   The Sleep door (?door=sleep, sleep/): a foreground sleep mode. The phone lies next to you, charging, with LOWiSPIKE open all night.
   - Screen Wake Lock (navigator.wakeLock) so the phone does not lock; asked again whenever the page comes back. Where the phone
     does not allow it, the screen says so plainly (the night is still recorded, but a locked phone stops the recording).
   - A dimmed sleep screen: black, a faint clock, hold anywhere for a second to wake up and stop.
   - Sounds (only when you switch it on, each night): the mic level is watched on this phone; a loud moment saves a short clip
     (about 8 s). Clips stay on this phone (IndexedDB), never uploaded.
   - Gaps are written down, never hidden: the timer keeps a heartbeat; time when the app was left, the screen locked, the mic was
     interrupted (a call, Siri) or the app was closed is saved as a gap "no data from .. to .., why" and shown in the morning.
   - Morning: every clip can be played and labelled by you (Snoring, Talking, Coughing, Noise, Not sure). A label is only a
     suggestion until you tap "That's right"; you can change it any time. Nothing is deleted unless you delete that clip yourself.
     AI sorting is shown but switched off: sending sounds to a server needs Emmanuel's decision on where they are analysed, the
     sleeper's consent and the real cost first. A voice is never taken as proof of who snored.
   - By hand (9 Dec 2026, Emmanuel: "maybe I didn't use the sleep tracker. I just want to track it ... just like the water tracker"):
     the top of the page is one big number and six one-tap choices (4 to 9 hours, half an hour more or less), for last night or any
     of the last 7 nights. No new store: it writes the same one-entry-a-night record the Home Sleep bubble uses
     (S.health.sleepDays through LowiHomeSettingsSleepV2.sleep.setHours / clear), so the bubble, the ring and this page agree.
     A recorded night can be taken over with one tap. No goal, no bar that fills, no XP: sleeping longer earns nothing.
   EN / DE / ES.
   API: window.LowiSleepDoor = { open, close, isOpen, _gapsFrom, _strings, _all, _week, _lang } */
(function (root) {
  'use strict';
  var W = root, D = W.document;
  var NKEY = 'lowi.sleep.nights.v1', RUN = 'lowi.sleep.run.v1', DB = 'lowi-sleep', ST = 'clips';
  var BEAT = 15000, GAP_MS = 45000, CLIP_MS = 8000, COOL_MS = 20000, MAX_CLIPS = 80;
  var LABELS = ['snore', 'talk', 'cough', 'noise', 'unsure'];
  function lang() { try { var l = String((D && D.documentElement.lang) || (W.navigator && W.navigator.language) || 'en').slice(0, 2).toLowerCase(); return l === 'de' || l === 'es' ? l : 'en'; } catch (e) { return 'en'; } }
  var L = lang(), de = L === 'de', LOC = de ? 'de-DE' : L === 'es' ? 'es-ES' : 'en-GB';
  var ALL = {
    de: {
      title: 'Schlaf', sub: 'Lass LOWiSPIKE die Nacht über offen, das Handy am Ladekabel neben dir.',
      start: 'Schlafmodus starten', snd: 'Geräusche aufnehmen (heute Nacht)', sndNote: 'Kurze Clips bei lauten Momenten. Sie bleiben nur auf diesem Handy.',
      nights: 'Aufgezeichnete Nächte', none: 'Noch keine Nacht.', hold: 'Gedrückt halten zum Aufwachen', lockNo: 'Dieses Handy lässt den Bildschirm nicht wach halten. Stell Automatische Sperre auf Nie, sonst stoppt die Aufnahme.',
      micNo: 'Kein Mikrofon: die Nacht läuft ohne Geräusche.', review: 'Dein Morgen', clips: 'Clips', gaps: 'Lücken (keine Daten)',
      noGaps: 'Keine Lücken: die ganze Nacht aufgezeichnet.', noClips: 'Keine Clips.', play: 'Abspielen', ok: 'Stimmt so', checked: 'Von dir bestätigt', guess: 'Vorschlag, noch nicht bestätigt',
      del: 'Löschen', delQ: 'Diesen Clip löschen?', back: 'Zurück', ai: 'Mit KI sortieren', aiOff: 'KI-Sortierung ist aus. Bevor sie an geht: wo die Clips ausgewertet werden, deine Zustimmung, Töne zu senden, und die echten Kosten.',
      why: { left: 'App verlassen', paused: 'Handy gesperrt oder pausiert', screen: 'Bildschirm ging aus', mic: 'Mikrofon unterbrochen', closed: 'App geschlossen' },
      L: { snore: 'Schnarchen', talk: 'Sprechen', cough: 'Husten', noise: 'Geräusch', unsure: 'Unsicher' }, slept: 'aufgezeichnet', open: 'unvollständig', on: 'An', off: 'Aus', span: 'Von – bis', noneSub: 'Starte heute Abend den Schlafmodus. Morgens siehst du hier deine Nacht.',
      ask: 'Wie lange hast du geschlafen?', hrs: 'Stunden', lastNight: 'letzte Nacht', nightTo: 'Nacht auf {d}', notYet: 'Noch nicht eingetragen', half: '½ Std.', less: '½ Std. weniger', more: '½ Std. mehr',
      remove: 'Eintrag löschen', removeS: 'Nimmt die Stunden dieser Nacht zurück', removeNone: 'Für diese Nacht ist nichts eingetragen.', useRec: 'Aufzeichnung übernehmen', week: 'Letzte 7 Nächte', weekS: 'Tippe eine Nacht an, um sie zu ändern.',
      avg: 'Stunden im Schnitt', logged: 'Nächte eingetragen', note: 'Ungefähr reicht. Deine Schlafdaten bleiben auf diesem Handy.', tracker: 'Nacht aufzeichnen', trackTitle: 'Schlafmodus', pickNight: 'Nacht auf {d}: {v}', nothing: 'nichts eingetragen'
    },
    es: {
      title: 'Sueño', sub: 'Deja LOWiSPIKE abierta toda la noche, con el móvil cargando a tu lado.',
      start: 'Empezar modo sueño', snd: 'Grabar sonidos (esta noche)', sndNote: 'Clips cortos de los momentos ruidosos. Se quedan solo en este móvil.',
      nights: 'Noches grabadas', none: 'Aún no hay noches.', hold: 'Mantén pulsado para despertar', lockNo: 'Este móvil no deja la pantalla encendida. Pon el bloqueo automático en Nunca o la grabación se para.',
      micNo: 'Sin micrófono: la noche sigue sin sonidos.', review: 'Tu mañana', clips: 'Clips', gaps: 'Huecos (sin datos)',
      noGaps: 'Sin huecos: se grabó toda la noche.', noClips: 'Sin clips.', play: 'Reproducir', ok: 'Es correcto', checked: 'Confirmado por ti', guess: 'Sugerencia, sin confirmar',
      del: 'Borrar', delQ: '¿Borrar este clip?', back: 'Atrás', ai: 'Ordenar con IA', aiOff: 'La IA está apagada. Antes de encenderla: dónde se analizan los clips, tu permiso para enviar sonidos y el coste real.',
      why: { left: 'saliste de la app', paused: 'móvil bloqueado o en pausa', screen: 'la pantalla se apagó', mic: 'micrófono interrumpido', closed: 'app cerrada' },
      L: { snore: 'Ronquidos', talk: 'Hablar', cough: 'Tos', noise: 'Ruido', unsure: 'No sé' }, slept: 'grabado', open: 'incompleta', on: 'Sí', off: 'No', span: 'De – a', noneSub: 'Empieza el modo sueño esta noche. Por la mañana verás aquí tu noche.',
      ask: '¿Cuánto dormiste?', hrs: 'horas', lastNight: 'anoche', nightTo: 'noche del {d}', notYet: 'Aún sin anotar', half: '½ h', less: '½ h menos', more: '½ h más',
      remove: 'Borrar entrada', removeS: 'Quita las horas de esta noche', removeNone: 'No hay nada anotado para esta noche.', useRec: 'Usar mi grabación', week: 'Últimas 7 noches', weekS: 'Toca una noche para cambiarla.',
      avg: 'horas de media', logged: 'noches anotadas', note: 'Aproximado vale. Tus datos de sueño se quedan en este móvil.', tracker: 'Grabar la noche', trackTitle: 'Modo sueño', pickNight: 'Noche del {d}: {v}', nothing: 'nada anotado'
    },
    en: {
      title: 'Sleep', sub: 'Keep LOWiSPIKE open all night, phone charging next to you.',
      start: 'Start sleep mode', snd: 'Record sounds (tonight)', sndNote: 'Short clips of loud moments. They stay on this phone only.',
      nights: 'Recorded nights', none: 'No nights yet.', hold: 'Hold to wake up', lockNo: 'This phone won\'t keep the screen awake. Set Auto-Lock to Never, or recording stops when it locks.',
      micNo: 'No microphone: the night runs without sounds.', review: 'Your morning', clips: 'Clips', gaps: 'Gaps (no data)',
      noGaps: 'No gaps: the whole night was recorded.', noClips: 'No clips.', play: 'Play', ok: 'That\'s right', checked: 'Checked by you', guess: 'Suggestion, not checked yet',
      del: 'Delete', delQ: 'Delete this clip?', back: 'Back', ai: 'Sort with AI', aiOff: 'AI sorting is off. Before it goes on: where clips are analysed, your OK to send sounds, and the real cost.',
      why: { left: 'app left', paused: 'phone locked or paused', screen: 'screen went off', mic: 'mic interrupted', closed: 'app closed' },
      L: { snore: 'Snoring', talk: 'Talking', cough: 'Coughing', noise: 'Noise', unsure: 'Not sure' }, slept: 'recorded', open: 'incomplete', on: 'On', off: 'Off', span: 'From – to', noneSub: 'Start sleep mode tonight. Your night shows up here in the morning.',
      ask: 'How long did you sleep?', hrs: 'hours', lastNight: 'last night', nightTo: 'night to {d}', notYet: 'Not logged yet', half: '½ h', less: '½ h less', more: '½ h more',
      remove: 'Remove entry', removeS: 'Takes back the hours for this night', removeNone: 'Nothing is logged for this night.', useRec: 'Use my recording', week: 'Last 7 nights', weekS: 'Tap a night to change it.',
      avg: 'hours on average', logged: 'nights logged', note: 'Rough is fine. Your sleep data stays on this phone.', tracker: 'Record the night', trackTitle: 'Sleep mode', pickNight: 'Night to {d}: {v}', nothing: 'nothing logged'
    }
  };
  var T = ALL[L];
  /* the language can change while the app runs (Settings): the page reads it again each time it opens */
  function relang() { var l = lang(); if (l === L) return; L = l; de = L === 'de'; LOC = de ? 'de-DE' : L === 'es' ? 'es-ES' : 'en-GB'; T = ALL[L]; api._strings = T; if (el && !run) { el.remove(); el = null; col = null; } }

  /* ---------- storage ---------- */
  function readJ(k, d) { try { var v = JSON.parse(W.localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } }
  function writeJ(k, v) { try { if (v == null) W.localStorage.removeItem(k); else W.localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  function nights() { var n = readJ(NKEY, []); return Array.isArray(n) ? n : []; }
  function saveNight(n) { var a = nights().filter(function (x) { return x.id !== n.id; }); a.unshift(n); writeJ(NKEY, a.slice(0, 60)); }
  var dbp = null;
  function db() {
    if (dbp) return dbp;
    dbp = new Promise(function (ok, no) {
      try { var r = W.indexedDB.open(DB, 1); r.onupgradeneeded = function () { var s = r.result.createObjectStore(ST, { keyPath: 'id' }); s.createIndex('night', 'night'); };
        r.onsuccess = function () { ok(r.result); }; r.onerror = function () { no(r.error); }; } catch (e) { no(e); }
    });
    return dbp;
  }
  function tx(mode, fn) { return db().then(function (d) { return new Promise(function (ok, no) { var t = d.transaction(ST, mode), s = t.objectStore(ST), out = fn(s); t.oncomplete = function () { ok(out && out.result !== undefined ? out.result : out); }; t.onerror = function () { no(t.error); }; }); }); }
  function putClip(c) { return tx('readwrite', function (s) { return s.put(c); }); }
  function delClip(id) { return tx('readwrite', function (s) { return s.delete(id); }); }
  function clipsOf(night) { return tx('readonly', function (s) { return s.index('night').getAll(night); }); }

  /* ---------- gaps ---------- */
  /* A night that never got its end (the app was closed or killed): it ended at its last heartbeat, and the rest is a gap. */
  function closeStale() {
    var r = readJ(RUN, null); if (!r || !r.id) return;
    if (run && run.id === r.id) return;
    var n = r; n.end = n.lastBeat || n.start; n.gaps = (n.gaps || []).concat([{ from: n.end, to: null, why: 'closed' }]); n.incomplete = true;
    saveNight(n); writeJ(RUN, null);
  }
  function gapsFrom(beats, gapMs) { var g = []; for (var i = 1; i < beats.length; i++) if (beats[i] - beats[i - 1] > gapMs) g.push({ from: beats[i - 1], to: beats[i], why: 'paused' }); return g; }

  /* ---------- the night ---------- */
  var el = null, run = null, wl = null, lockOk = null, stream = null, ac = null, an = null, rec = null, timers = [], last = 0, openGap = null, holdT = 0;
  var lvlBase = 0, hot = 0, lastClip = 0, rafT = 0;
  function now() { return Date.now(); }
  function hm(t) { var d = new Date(t); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  function dur(ms) { var m = Math.max(0, Math.round(ms / 60000)); return Math.floor(m / 60) + ' h ' + ('0' + (m % 60)).slice(-2) + ' min'; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function persist() { if (run) { run.lastBeat = last; writeJ(RUN, run); } }
  function gapOpen(why) { if (!run || openGap) return; openGap = { from: now(), to: null, why: why }; run.gaps.push(openGap); persist(); }
  function gapClose() { if (!openGap) return; openGap.to = now(); openGap = null; last = now(); persist(); }

  function askLock() {
    if (!run) return;
    if (!(W.navigator.wakeLock && W.navigator.wakeLock.request)) { lockOk = false; paintNight(); return; }
    W.navigator.wakeLock.request('screen').then(function (l) {
      wl = l; lockOk = true; paintNight();
      l.addEventListener('release', function () { if (run && wl === l) { wl = null; if (D.visibilityState === 'visible') askLock(); } });
    }).catch(function () { lockOk = false; paintNight(); });
  }
  function tick() {
    if (!run) return;
    var t = now();
    if (last && t - last > GAP_MS && !openGap) run.gaps.push({ from: last, to: t, why: 'paused' });   /* timers were frozen: the phone slept */
    last = t; persist();
  }
  function onVis() {
    if (!run) return;
    if (D.visibilityState === 'hidden') gapOpen('left');
    else { gapClose(); tick(); askLock(); if (ac && ac.state !== 'running') ac.resume().catch(function () { }); }
  }
  function onAudioState() {
    if (!run || !ac) return;
    if (ac.state === 'running') { if (openGap && openGap.why === 'mic') gapClose(); }
    else if (D.visibilityState === 'visible') gapOpen('mic');
  }

  function pickType() { var M = W.MediaRecorder; if (!M) return ''; var c = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm']; for (var i = 0; i < c.length; i++) if (M.isTypeSupported && M.isTypeSupported(c[i])) return c[i]; return ''; }
  function startSound() {
    if (!(W.navigator.mediaDevices && W.navigator.mediaDevices.getUserMedia)) { run.micNo = true; return Promise.resolve(); }
    if (W.LowiMicSession && !run.sess) { W.LowiMicSession.begin(); run.sess = true; }   /* iOS audio session for the mic, like every other recorder */
    return W.navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }).then(function (s) {
      stream = s; var A = W.AudioContext || W.webkitAudioContext; ac = new A(); ac.onstatechange = onAudioState;
      var src = ac.createMediaStreamSource(s); an = ac.createAnalyser(); an.fftSize = 2048; src.connect(an);
      s.getAudioTracks().forEach(function (tr) { tr.onended = function () { gapOpen('mic'); }; tr.onmute = function () { gapOpen('mic'); }; tr.onunmute = function () { gapClose(); }; });
      var buf = new Float32Array(an.fftSize);
      timers.push(setInterval(function () {
        if (!an || !run) return;
        an.getFloatTimeDomainData(buf); var sum = 0; for (var i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
        var rms = Math.sqrt(sum / buf.length);
        lvlBase = lvlBase ? (rms < lvlBase * 2 ? lvlBase * 0.98 + rms * 0.02 : lvlBase * 0.999 + rms * 0.001) : rms;
        hot = rms > Math.max(lvlBase * 3, 0.02) ? hot + 1 : 0;
        if (hot >= 2 && !rec && now() - lastClip > COOL_MS && (run.clips || 0) < MAX_CLIPS) clip();
      }, 200));
    }).catch(function () { run.micNo = true; });
  }
  function clip() {
    var M = W.MediaRecorder; if (!M || !stream) return;
    var type = pickType(), parts = [], at = now();
    try { rec = type ? new M(stream, { mimeType: type }) : new M(stream); } catch (e) { rec = null; return; }
    lastClip = at;
    rec.ondataavailable = function (e) { if (e.data && e.data.size) parts.push(e.data); };
    rec.onstop = function () {
      var r = rec; rec = null; if (!parts.length || !run) return;
      var blob = new Blob(parts, { type: (r && r.mimeType) || type || 'audio/mp4' });
      run.clips = (run.clips || 0) + 1; persist();
      putClip({ id: run.id + '-' + at, night: run.id, at: at, dur: now() - at, blob: blob, label: '', verified: false }).catch(function () { });
    };
    rec.start(); setTimeout(function () { try { if (rec && rec.state !== 'inactive') rec.stop(); } catch (e) { } }, CLIP_MS);
  }

  function begin(withSound) {
    closeStale();
    var t = now();
    run = { id: 'n' + t, start: t, end: 0, gaps: [], clips: 0, sound: !!withSound, lastBeat: t };
    last = t; openGap = null; persist();
    D.addEventListener('visibilitychange', onVis);
    timers.push(setInterval(tick, BEAT));
    timers.push(setInterval(paintClock, 20000));
    askLock();
    (withSound ? startSound() : Promise.resolve()).then(paintNight);
    paintNight();
  }
  function finish() {
    if (!run) return;
    gapClose(); tick();
    var n = run; n.end = now();
    try { if (rec && rec.state !== 'inactive') rec.stop(); } catch (e) { }
    var stopAll = function () {
      timers.forEach(clearInterval); timers = [];
      try { if (stream) stream.getTracks().forEach(function (tr) { tr.stop(); }); } catch (e) { }
      try { if (ac) ac.close(); } catch (e) { }
      try { if (n.sess && W.LowiMicSession) W.LowiMicSession.end(); } catch (e) { } delete n.sess;
      try { if (wl) { var l = wl; wl = null; l.release(); } } catch (e) { }
      stream = ac = an = null; lvlBase = 0; hot = 0;
      D.removeEventListener('visibilitychange', onVis);
      saveNight(n); run = null; writeJ(RUN, null);
      showReview(n.id);
    };
    setTimeout(stopAll, rec ? 600 : 0);
  }

  /* ---------- screens ---------- */
  /* Look (4 Dec 2026, Emmanuel: "it looks wrong"): built only from the shared design system (lowi-design.css / lowi-design.js,
     DESIGN_SYSTEM.md). Root is .ld-shell[data-ld-door="sleep"]; everything below uses .ld-* components and --ld-* tokens.
     The only door-specific styling is the dark night screen, and it uses tokens too. Behaviour above is unchanged. */
  var CSS = '#slpDoor .sd-night{display:none}' +
    '#slpDoor.night{background:var(--ld-bg-deep);background-image:none;user-select:none;-webkit-user-select:none;touch-action:none}' +
    '#slpDoor.night>.ld-head,#slpDoor.night>.ld-main{display:none}' +
    '#slpDoor.night .sd-night{display:flex;flex:1 1 auto;flex-direction:column;align-items:center;justify-content:center;gap:var(--ld-s3);opacity:.32}' +
    '#slpDoor .sd-clock{font-size:72px;font-weight:200;letter-spacing:.04em;color:var(--ld-ink-3);font-variant-numeric:tabular-nums}' +
    '#slpDoor .sd-ring{width:88px;height:88px;margin-top:var(--ld-s5);border-radius:50%;border:2px solid var(--ld-rim);display:grid;place-items:center;color:var(--ld-ink-3);transition:border-color var(--ld-med),box-shadow var(--ld-med)}' +
    '#slpDoor .sd-ring svg{width:30px;height:30px}' +
    '#slpDoor.night.holding .sd-night{opacity:1}#slpDoor.night.holding .sd-ring{border-color:var(--ld-accent);color:var(--ld-accent);box-shadow:var(--ld-glow);transition:border-color 1.2s,box-shadow 1.2s}' +
    '#slpDoor .sd-hint{font-size:var(--ld-fs-sub);color:var(--ld-ink-3)}' +
    '#slpDoor .sd-warn{position:absolute;left:var(--ld-gutter);right:var(--ld-gutter);bottom:calc(var(--ld-safe-b) + var(--ld-s6));max-width:var(--ld-max);margin:0 auto;font-size:var(--ld-fs-cap);color:var(--ld-ink-3);text-align:center}' +
    '#slpDoor .sd-moon{width:56px;height:56px;margin-bottom:var(--ld-s3);border-radius:50%;display:grid;place-items:center;color:var(--ld-accent);background:rgba(var(--ld-accent-rgb),.14);border:1px solid rgba(var(--ld-accent-rgb),.4)}' +
    '#slpDoor .sd-moon svg{width:28px;height:28px}' +
    '#slpDoor .sd-hero .ld-btn{margin-top:var(--ld-s5)}#slpDoor .sd-hero .ld-sub{color:var(--ld-ink-2)}' +
    '#slpDoor .ld-row{color:inherit;font:inherit;text-align:left}' +
    '#slpDoor .sd-gap-ico{color:var(--ld-mid)}' +
    '#slpDoor .sd-clip audio{display:block;width:100%;height:40px;margin:var(--ld-s3) 0}' +
    '#slpDoor .sd-clip-head{display:flex;align-items:baseline;justify-content:space-between;gap:var(--ld-s3)}' +
    '#slpDoor .sd-clip-head b{font-size:17px;font-variant-numeric:tabular-nums}' +
    '#slpDoor .sd-clip .ld-chips{margin:var(--ld-s2) 0 var(--ld-s3)}' +
    '#slpDoor .sd-acts{display:flex;gap:var(--ld-s2)}#slpDoor .sd-acts .ld-btn{flex:1 1 0;min-height:var(--ld-tap)}' +
    '#slpDoor .sd-ai{margin-bottom:var(--ld-s3)}' +
    /* by hand (9 Dec 2026): the number, six choices, half an hour more or less, the last 7 nights */
    '#slpDoor .sl-hero{display:flex;align-items:center;gap:var(--ld-s5)}#slpDoor .sl-hero .sd-moon{flex:none;width:84px;height:84px;margin:0}#slpDoor .sl-hero .sd-moon svg{width:42px;height:42px}' +
    '#slpDoor .sl-hero-tx{flex:1 1 auto;min-width:0}#slpDoor .sl-hero-tx .ld-sub{margin:var(--ld-s1) 0 0}#slpDoor .sl-hero-tx .ld-cap{display:block;margin-top:var(--ld-s2)}' +
    '#slpDoor .sl-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:var(--ld-s2)}' +
    '#slpDoor .sl-grid .ld-choice{min-height:84px}#slpDoor .sl-grid .ld-choice b{font-size:30px;line-height:1;font-weight:var(--ld-w-bold,700);font-variant-numeric:tabular-nums}' +
    '#slpDoor .ld-choice.is-on{border-color:rgba(var(--ld-accent-rgb),.75);background:rgba(var(--ld-accent-rgb),.22);box-shadow:inset 0 1px 0 rgba(255,255,255,.18)}' +
    '#slpDoor .sl-fine{display:grid;grid-template-columns:1fr 1fr;gap:var(--ld-s2);margin-top:var(--ld-s2)}#slpDoor .sl-fine .ld-btn{min-height:56px}' +
    '#slpDoor .ld-row[disabled],#slpDoor .ld-btn[disabled]{opacity:.45;pointer-events:none}' +
    '#slpDoor .sl-list{margin-top:var(--ld-s3)}' +
    '#slpDoor .sl-bars .ld-bar{border:0;background:none;padding:0;font:inherit;font-size:11px;color:var(--ld-ink-2);cursor:pointer;min-width:0;-webkit-tap-highlight-color:transparent}' +
    '#slpDoor .sl-bars .ld-bar>span{white-space:nowrap}#slpDoor .sl-bars .ld-bar>i{opacity:.55}#slpDoor .sl-bars .ld-bar.is-sel>i{opacity:1}' +
    '#slpDoor .sl-bars .ld-bar.is-sel{color:var(--ld-ink);font-weight:var(--ld-w-semi)}#slpDoor .sl-bars .ld-bar.is-none>i{background:var(--ld-rim-strong);height:3px}' +
    '#slpDoor .sl-weeknote{margin:var(--ld-s2) 0 0}#slpDoor .ld-stats{margin-top:var(--ld-s2)}' +
    '#slpDoor .sl-track{display:block}#slpDoor .sl-track .ld-h2{margin:0 0 var(--ld-s1)}#slpDoor .sl-track .ld-sub{margin:0;color:var(--ld-ink-2)}#slpDoor .sl-track .ld-btn{margin-top:var(--ld-s4)}';
  var LD = function () { return W.LowiDesign; };
  function ico(n) { var d = LD(); return d && d.icon ? d.icon(n) : ''; }
  var col = null, sndOn = false;
  function mount() {
    if (el) return el;
    if (!D.getElementById('slpDoorCss')) { var s = D.createElement('style'); s.id = 'slpDoorCss'; s.textContent = CSS; D.head.appendChild(s); }
    var sh = LD().shell({ door: 'sleep', id: 'slpDoor', title: T.title, backLabel: T.back, back: function () { reviewing = ''; showHome(); } });
    el = sh.root; col = sh.col;
    el.setAttribute('data-noi18n', ''); el.setAttribute('role', 'application');
    var night = D.createElement('div'); night.className = 'sd-night'; el.appendChild(night);
    D.body.appendChild(el);
    el.addEventListener('click', onClick);
    return el;
  }
  function screen(isHome) {
    el.className = 'ld-shell'; el.onpointerdown = el.onpointerup = el.onpointercancel = el.onpointerleave = null;
    var b = el.querySelector('.ld-head .ld-back'); if (b) b.style.visibility = isHome ? 'hidden' : '';
    var t = el.querySelector('.ld-head-title'); if (t) t.textContent = T.title;
    var m = el.querySelector('.ld-main'); if (m) m.scrollTop = 0;
  }
  function dayLabel(t) { return new Date(t).toLocaleDateString(LOC, { weekday: 'short', day: 'numeric', month: 'short' }); }

  /* ---------- hours by hand ---------- */
  var CHOICES = [4, 5, 6, 7, 8, 9], STEP = 0.5, selDay = '';
  function dayKey(t) { var d = new Date(t == null ? now() : t), p = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
  function dayAt(k) { var a = String(k).split('-'); return new Date(+a[0], +a[1] - 1, +a[2], 12).getTime(); }
  function SL() { var S = W.LowiHomeSettingsSleepV2; return S && S.sleep && typeof S.sleep.setHours === 'function' && typeof S.sleep.get === 'function' ? S : null; }
  function num(h) { var n = String(Math.round(h * 100) / 100); return L === 'en' ? n : n.replace('.', ','); }
  var BAND_TX = { under6: '<6', '6to7': '6–7', '7plus': '7+' }, BAND_H = { under6: 5, '6to7': 6.5, '7plus': 7.5 };
  /* what is logged for the night that ended on `day`: {hours|null, band|null, text, approx} */
  function entry(day) {
    var S = SL(), e = S ? S.sleep.get(day) : null;
    if (!e || !e.band) return { hours: null, band: null, text: '', approx: 0 };
    if (e.hours != null) return { hours: e.hours, band: e.band, text: num(e.hours), approx: e.hours };
    return { hours: null, band: e.band, text: BAND_TX[e.band], approx: BAND_H[e.band] };
  }
  /* the longest recorded night that ended on that day, in hours (time from start to wake-up) */
  function recorded(day, list) {
    var best = 0; (list || nights()).forEach(function (n) { if (n && n.end && n.start && dayKey(n.end) === day) best = Math.max(best, n.end - n.start); });
    return best >= 30 * 60000 ? Math.round(best / 3600000 * 4) / 4 : 0;
  }
  /* the last 7 nights, oldest first, keyed by the morning they ended on */
  function week(at, read) {
    var out = [], t0 = dayAt(dayKey(at));
    for (var i = 6; i >= 0; i--) { var k = dayKey(t0 - i * 864e5), e = read(k); out.push({ k: k, t: dayAt(k), text: e.text, approx: e.approx, logged: !!e.band }); }
    var got = out.filter(function (x) { return x.logged; }), sum = got.reduce(function (a, x) { return a + x.approx; }, 0);
    return { days: out, logged: got.length, avg: got.length ? Math.round(sum / got.length * 10) / 10 : null };
  }
  function setHours(h) {
    var S = SL(); if (!S) return false;
    var C = W.LowiHomeSettingsSleepV2, lo = C.HOURS_MIN || 0.5, hi = C.HOURS_MAX || 16;
    return S.sleep.setHours(Math.max(lo, Math.min(hi, h)), selDay);
  }
  function manualHTML() {
    if (!SL()) return '';
    var today = dayKey(); if (!selDay || dayAt(selDay) > dayAt(today) || dayAt(today) - dayAt(selDay) > 6.5 * 864e5) selDay = today;
    var e = entry(selDay), rec = recorded(selDay), cur = e.hours != null ? e.hours : (e.band ? BAND_H[e.band] : 7);
    var when = selDay === today ? T.lastNight : T.nightTo.replace('{d}', dayLabel(dayAt(selDay)));
    return '<section class="ld-card ld-card--hero ld-card--rim sl-hero"><div class="sd-moon" aria-hidden="true">' + ico('sleep') + '</div>' +
      '<div class="sl-hero-tx" aria-live="polite"><div class="ld-num">' + esc(e.band ? e.text : '–') + '</div><p class="ld-sub">' + esc(T.hrs + ' · ' + when) + '</p>' +
      (e.band ? '' : '<span class="ld-cap">' + esc(T.notYet) + '</span>') + '</div></section>' +
      '<p class="ld-label" id="slAsk">' + esc(T.ask) + '</p>' +
      '<div class="sl-grid ld-tiles" role="group" aria-labelledby="slAsk">' + CHOICES.map(function (h) {
        var on = e.hours === h;
        return '<button type="button" class="ld-choice' + (on ? ' is-on' : '') + '" data-sd="hours" data-h="' + h + '" aria-pressed="' + on + '" aria-label="' + h + ' ' + esc(T.hrs) + '"><b>' + h + '</b> <small>' + esc(T.hrs) + '</small></button>';   /* 14 Dec 2026: the space keeps the read-out name ("4 hours") the same as the label (axe label-content-name-mismatch) */
      }).join('') + '</div>' +
      '<div class="sl-fine ld-fine"><button type="button" class="ld-btn ld-btn--glass" data-sd="step" data-d="-' + STEP + '"' + (cur - STEP < 0.5 ? ' disabled' : '') + ' aria-label="' + esc(T.less) + '">\u2212 ' + esc(T.half) + '</button>' +
      '<button type="button" class="ld-btn ld-btn--glass" data-sd="step" data-d="' + STEP + '"' + (cur + STEP > 16 ? ' disabled' : '') + ' aria-label="' + esc(T.more) + '">+ ' + esc(T.half) + '</button></div>' +
      '<div class="ld-list sl-list">' +
      (rec && rec !== e.hours ? '<button type="button" class="ld-row" data-sd="userec" data-h="' + rec + '"><span class="ld-row-ico">' + ico('sleep') + '</span><span class="ld-row-tx"><b>' + esc(T.useRec) + '</b><small>' + esc(num(rec) + ' ' + T.hrs) + '</small></span></button>' : '') +
      '<button type="button" class="ld-row" data-sd="clear"' + (e.band ? '' : ' disabled') + '><span class="ld-row-ico">' + ico('undo') + '</span><span class="ld-row-tx"><b>' + esc(T.remove) + '</b><small>' + esc(e.band ? T.removeS : T.removeNone) + '</small></span></button></div>' +
      '<p class="ld-note">' + esc(T.note) + '</p>';
  }
  /* 13 Dec 2026, fifth pass (Emmanuel: the widget room is one page you scroll like a checklist): the last 7 nights and the recorded
     nights wait behind one History row at the end, as in Fasting, so the page stays short */
  var histOn = false, HIST = { en: 'History', de: 'Verlauf', es: 'Historial' };
  function weekHTML() {
    if (!SL()) return '';
    var wk = week(now(), entry);
    return '<p class="ld-label">' + esc(T.week) + '</p>' +
      '<div class="ld-bars sl-bars">' + wk.days.map(function (x) {
        var sel = x.k === selDay, d = new Date(x.t);
        return '<button type="button" class="ld-bar' + (sel ? ' is-sel' : '') + (x.logged ? '' : ' is-none') + '" data-sd="day" data-k="' + x.k + '" aria-pressed="' + sel + '" aria-label="' +
          esc(T.pickNight.replace('{d}', dayLabel(x.t)).replace('{v}', x.logged ? x.text + ' ' + T.hrs : T.nothing)) + '"><span>' + esc(x.logged ? x.text : '–') + '</span><i style="--ld-p:' + Math.round(Math.min(1, x.approx / 10) * 100) + '%"></i>' +
          esc(d.toLocaleDateString(LOC, { weekday: 'short' }).replace('.', '')) + '</button>';
      }).join('') + '</div>' +
      '<p class="ld-note sl-weeknote">' + esc(T.weekS) + '</p>' +
      '<div class="ld-stats"><div class="ld-stat"><b>' + esc(wk.avg == null ? '–' : num(wk.avg)) + '</b><small>' + esc(T.avg) + '</small></div>' +
      '<div class="ld-stat"><b>' + wk.logged + '/7</b><small>' + esc(T.logged) + '</small></div></div>';
  }
  var atHome = false;
  function showHome(keep) {
    if (!el) return;
    var m = el.querySelector('.ld-main'), top = keep && m ? m.scrollTop : 0;
    screen(true); atHome = true;
    var ns = nights().slice(0, 14), man = manualHTML(), wk = weekHTML();
    col.innerHTML = man + (man ? '<p class="ld-label">' + esc(T.tracker) + '</p>' : '') +
      '<section class="ld-card sl-track' + (man ? '' : ' ld-card--hero sd-hero ld-in') + '">' + (man ? '' : '<div class="sd-moon">' + ico('sleep') + '</div>') +
      '<h2 class="' + (man ? 'ld-h2' : 'ld-display') + '">' + esc(man ? T.trackTitle : T.title) + '</h2><p class="ld-sub">' + esc(T.sub) + '</p>' +
      '<button type="button" class="ld-btn ld-btn--primary ld-btn--lg ld-btn--block" data-sd="start">' + esc(T.start) + '</button></section>' +
      '<div class="ld-list" style="margin-top:var(--ld-s3)"><button type="button" class="ld-row" data-sd="snd" aria-pressed="' + sndOn + '">' +
      '<span class="ld-row-tx"><b>' + esc(T.snd) + '</b><small>' + esc(T.sndNote) + '</small></span>' +
      '<span class="ld-chip' + (sndOn ? ' is-on' : '') + '">' + esc(sndOn ? T.on : T.off) + '</span></button></div>' +
      '<div class="ld-list" style="margin-top:var(--ld-s3)"><button type="button" class="ld-row sl-histbtn" data-sd="hist" aria-expanded="' + histOn + '"><span class="ld-row-ico">' + ico('undo') + '</span>' +
      '<span class="ld-row-tx"><b>' + esc(HIST[L] || HIST.en) + '</b><small>' + esc((wk ? T.week + ' · ' : '') + T.nights) + '</small></span><span class="ld-chev">' + ico('chev') + '</span></button></div>' +
      (!histOn ? '' : wk + '<p class="ld-label">' + esc(T.nights) + '</p>' + (ns.length ? '<div class="ld-list">' + ns.map(function (n) {
        var g = (n.gaps || []).length;
        return '<button type="button" class="ld-row" data-sd="night" data-id="' + esc(n.id) + '"><span class="ld-row-ico">' + ico('sleep') + '</span>' +
          '<span class="ld-row-tx"><b>' + esc(dayLabel(n.start)) + ' · ' + esc(hm(n.start)) + '–' + esc(hm(n.end || n.start)) + '</b><small>' + esc(dur((n.end || n.start) - n.start)) + ' ' + esc(T.slept) +
          (g ? ' · ' + g + ' ' + esc(T.gaps.split(' (')[0]) : '') + (n.sound ? ' · ' + (n.clips || 0) + ' ' + esc(T.clips) : '') + (n.incomplete ? ' · ' + esc(T.open) : '') + '</small></span>' +
          '<span class="ld-chev">' + ico('chev') + '</span></button>';
      }).join('') + '</div>' : '<div class="ld-card ld-card--flat ld-empty"><b>' + esc(T.none) + '</b>' + esc(T.noneSub) + '</div>'));
    if (keep && m) m.scrollTop = top;
  }
  function paintClock() { var c = el && el.querySelector('.sd-clock'); if (c) c.textContent = hm(now()); }
  function paintNight() {
    if (!el || !run) return;
    atHome = false; el.className = 'ld-shell night';
    var warn = lockOk === false ? T.lockNo : (run.sound && run.micNo ? T.micNo : '');
    var nb = el.querySelector('.sd-night');
    nb.innerHTML = '<div class="sd-clock"></div><div class="sd-hint">' + esc(T.hold) + '</div><div class="sd-ring">' + ico('sleep') + '</div>' + (warn ? '<div class="sd-warn">' + esc(warn) + '</div>' : '');
    paintClock();
    var down = function (e) { e.preventDefault(); el.classList.add('holding'); clearTimeout(holdT); holdT = setTimeout(function () { el.classList.remove('holding'); finish(); }, 1200); };
    var up = function () { clearTimeout(holdT); if (el) el.classList.remove('holding'); };
    el.onpointerdown = down; el.onpointerup = up; el.onpointercancel = up; el.onpointerleave = up;
  }
  function showReview(id) {
    if (!el) return;
    var n = nights().filter(function (x) { return x.id === id; })[0]; if (!n) { showHome(); return; }
    screen(false); atHome = false;
    var gl = n.gaps || [];
    var gaps = gl.map(function (g) { return '<div class="ld-row"><span class="ld-row-ico sd-gap-ico">' + ico('gap') + '</span><span class="ld-row-tx"><b>' + esc(hm(g.from)) + '–' + esc(g.to ? hm(g.to) : '?') + '</b><small>' + esc(T.why[g.why] || g.why) + '</small></span></div>'; }).join('');
    col.innerHTML = '<div class="ld-hero ld-in"><h2 class="ld-display">' + esc(T.review) + '</h2><p class="ld-sub">' + esc(dayLabel(n.start)) + '</p></div>' +
      '<div class="ld-stats"><div class="ld-stat"><b>' + esc(dur((n.end || n.start) - n.start)) + '</b><small>' + esc(T.slept) + '</small></div>' +
      '<div class="ld-stat"><b>' + esc(hm(n.start)) + '–' + esc(hm(n.end || n.start)) + '</b><small>' + esc(T.span) + '</small></div>' +
      '<div class="ld-stat"><b>' + gl.length + '</b><small>' + esc(T.gaps.split(' (')[0]) + '</small></div></div>' +
      '<p class="ld-label">' + esc(T.gaps) + '</p>' + (gaps ? '<div class="ld-list">' + gaps + '</div>' : '<div class="ld-card ld-card--flat"><p class="ld-sub" style="margin:0">' + esc(T.noGaps) + '</p></div>') +
      (n.sound ? '<p class="ld-label">' + esc(T.clips) + '</p><div class="ld-card ld-card--flat sd-ai"><button type="button" class="ld-btn ld-btn--glass ld-btn--block" disabled>' + esc(T.ai) + '</button><p class="ld-note" style="margin-bottom:0">' + esc(T.aiOff) + '</p></div><div id="sdClips"></div>' : '');
    if (!n.sound) return;
    clipsOf(id).then(function (cs) {
      var box = el && el.querySelector('#sdClips'); if (!box) return;
      cs.sort(function (a, b) { return a.at - b.at; });
      if (!cs.length) { box.innerHTML = '<div class="ld-card ld-card--flat ld-empty"><b>' + esc(T.noClips) + '</b></div>'; return; }
      box.innerHTML = cs.map(function (c) {
        return '<div class="ld-card sd-c sd-clip" data-id="' + esc(c.id) + '"><div class="sd-clip-head"><b>' + esc(hm(c.at)) + '</b><span class="ld-cap">' + esc(c.verified ? T.checked : (c.label ? T.guess : '')) + '</span></div>' +
          '<audio controls preload="none"></audio><div class="ld-chips">' + LABELS.map(function (k) { return '<button type="button" data-sd="label" data-k="' + k + '" class="ld-chip' + (c.label === k ? ' is-on' : '') + '" aria-pressed="' + (c.label === k) + '">' + esc(T.L[k]) + '</button>'; }).join('') + '</div>' +
          '<div class="sd-acts"><button type="button" class="ld-btn ld-btn--glass" data-sd="verify"' + (c.label && !c.verified ? '' : ' disabled') + '>' + ico('check') + esc(T.ok) + '</button><button type="button" class="ld-btn ld-btn--danger" data-sd="del">' + esc(T.del) + '</button></div></div>';
      }).join('');
      cs.forEach(function (c) { var a = box.querySelector('[data-id="' + c.id + '"] audio'); if (a && c.blob) a.src = URL.createObjectURL(c.blob); });
      box._clips = cs;
    }).catch(function () { });
  }
  function clipFrom(btn) { var card = btn.closest('.sd-c'), box = el.querySelector('#sdClips'); if (!card || !box || !box._clips) return null; var id = card.getAttribute('data-id'); return box._clips.filter(function (c) { return c.id === id; })[0] || null; }
  var reviewing = '';
  function onClick(e) {
    var b = e.target.closest('[data-sd]'); if (!b || !el.contains(b)) return;
    var a = b.getAttribute('data-sd');
    if (a === 'start') { begin(sndOn); return; }
    if (a === 'snd') { sndOn = !sndOn; showHome(true); return; }
    if (a === 'hist') { histOn = !histOn; if (!histOn) selDay = ''; showHome(true); return; }
    if (a === 'home') { reviewing = ''; showHome(); return; }
    /* hours by hand: one tap writes the night that is picked; the same tap again changes it (one entry per night) */
    if (a === 'hours' || a === 'userec') { setHours(+b.getAttribute('data-h')); showHome(true); return; }
    if (a === 'step') { var e0 = entry(selDay), base = e0.hours != null ? e0.hours : (e0.band ? BAND_H[e0.band] : 7); setHours(base + (+b.getAttribute('data-d') || 0)); showHome(true); return; }
    if (a === 'clear') { var S0 = SL(); if (S0) S0.sleep.clear(selDay); showHome(true); return; }
    if (a === 'day') { selDay = b.getAttribute('data-k') || ''; showHome(true); return; }
    if (a === 'night') { reviewing = b.getAttribute('data-id'); showReview(reviewing); return; }
    var c = clipFrom(b); if (!c) return;
    if (a === 'label') { c.label = b.getAttribute('data-k'); c.verified = false; putClip(c).then(function () { showReview(c.night); }); return; }
    if (a === 'verify') { if (!c.label) return; c.verified = true; putClip(c).then(function () { showReview(c.night); }); return; }
    if (a === 'del') { if (!W.confirm(T.delQ)) return; delClip(c.id).then(function () { showReview(c.night); }); }
  }

  /* the Home Sleep bubble changed last night's answer while this page is up: show the same thing */
  if (D && D.addEventListener) D.addEventListener('lowi:sleep', function () { if (el && atHome && !run) showHome(true); });
  function open() { relang(); mount(); closeStale(); selDay = ''; if (run) paintNight(); else showHome(); return true; }
  function close() { if (run) return false; if (el) { el.remove(); el = null; col = null; } return true; }
  var api = { open: open, close: close, isOpen: function () { return !!el; }, _gapsFrom: gapsFrom, _strings: T, _all: ALL, _week: week, _recorded: recorded, _lang: lang, _choices: CHOICES,
    /* 11 Dec redesign: the Sleep widget logs in place (same path as the page) */
    entry: entry, setHours: function (h, day) { selDay = day || dayKey(); return setHours(h); }, dayKey: function (t) { return dayKey(t); } };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.LowiSleepDoor = api;
})(typeof window !== 'undefined' ? window : globalThis);
