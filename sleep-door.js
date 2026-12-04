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
   API: window.LowiSleepDoor = { open, close, isOpen, _gapsFrom } */
(function (root) {
  'use strict';
  var W = root, D = W.document;
  var NKEY = 'lowi.sleep.nights.v1', RUN = 'lowi.sleep.run.v1', DB = 'lowi-sleep', ST = 'clips';
  var BEAT = 15000, GAP_MS = 45000, CLIP_MS = 8000, COOL_MS = 20000, MAX_CLIPS = 80;
  var LABELS = ['snore', 'talk', 'cough', 'noise', 'unsure'];
  var de = /^de/i.test((D && D.documentElement.lang) || (W.navigator && W.navigator.language) || '');
  var T = de ? {
    title: 'Schlaf', sub: 'Lass LOWiSPIKE die Nacht über offen, das Handy am Ladekabel neben dir.',
    start: 'Schlafmodus starten', snd: 'Geräusche aufnehmen (heute Nacht)', sndNote: 'Kurze Clips bei lauten Momenten. Sie bleiben nur auf diesem Handy.',
    nights: 'Letzte Nächte', none: 'Noch keine Nacht.', hold: 'Gedrückt halten zum Aufwachen', lockNo: 'Dieses Handy lässt den Bildschirm nicht wach halten. Stell Automatische Sperre auf Nie, sonst stoppt die Aufnahme.',
    micNo: 'Kein Mikrofon: die Nacht läuft ohne Geräusche.', review: 'Dein Morgen', clips: 'Clips', gaps: 'Lücken (keine Daten)',
    noGaps: 'Keine Lücken: die ganze Nacht aufgezeichnet.', noClips: 'Keine Clips.', play: 'Abspielen', ok: 'Stimmt so', checked: 'Von dir bestätigt', guess: 'Vorschlag, noch nicht bestätigt',
    del: 'Löschen', delQ: 'Diesen Clip löschen?', back: 'Zurück', ai: 'Mit KI sortieren', aiOff: 'KI-Sortierung ist aus. Bevor sie an geht: wo die Clips ausgewertet werden, deine Zustimmung, Töne zu senden, und die echten Kosten.',
    why: { left: 'App verlassen', paused: 'Handy gesperrt oder pausiert', screen: 'Bildschirm ging aus', mic: 'Mikrofon unterbrochen', closed: 'App geschlossen' },
    L: { snore: 'Schnarchen', talk: 'Sprechen', cough: 'Husten', noise: 'Geräusch', unsure: 'Unsicher' }, slept: 'aufgezeichnet', open: 'unvollständig', on: 'An', off: 'Aus', span: 'Von – bis', noneSub: 'Starte heute Abend den Schlafmodus. Morgens siehst du hier deine Nacht.'
  } : {
    title: 'Sleep', sub: 'Keep LOWiSPIKE open all night, phone charging next to you.',
    start: 'Start sleep mode', snd: 'Record sounds (tonight)', sndNote: 'Short clips of loud moments. They stay on this phone only.',
    nights: 'Last nights', none: 'No nights yet.', hold: 'Hold to wake up', lockNo: 'This phone won\'t keep the screen awake. Set Auto-Lock to Never, or recording stops when it locks.',
    micNo: 'No microphone: the night runs without sounds.', review: 'Your morning', clips: 'Clips', gaps: 'Gaps (no data)',
    noGaps: 'No gaps: the whole night was recorded.', noClips: 'No clips.', play: 'Play', ok: 'That\'s right', checked: 'Checked by you', guess: 'Suggestion, not checked yet',
    del: 'Delete', delQ: 'Delete this clip?', back: 'Back', ai: 'Sort with AI', aiOff: 'AI sorting is off. Before it goes on: where clips are analysed, your OK to send sounds, and the real cost.',
    why: { left: 'app left', paused: 'phone locked or paused', screen: 'screen went off', mic: 'mic interrupted', closed: 'app closed' },
    L: { snore: 'Snoring', talk: 'Talking', cough: 'Coughing', noise: 'Noise', unsure: 'Not sure' }, slept: 'recorded', open: 'incomplete', on: 'On', off: 'Off', span: 'From – to', noneSub: 'Start sleep mode tonight. Your night shows up here in the morning.'
  };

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
    '#slpDoor .sd-ai{margin-bottom:var(--ld-s3)}';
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
    var t = el.querySelector('.ld-head-title'); if (t) t.textContent = isHome ? '' : T.title;
    var m = el.querySelector('.ld-main'); if (m) m.scrollTop = 0;
  }
  function dayLabel(t) { return new Date(t).toLocaleDateString(de ? 'de-DE' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short' }); }
  function showHome() {
    if (!el) return; screen(true);
    var ns = nights().slice(0, 14);
    col.innerHTML = '<section class="ld-card ld-card--hero sd-hero ld-in"><div class="sd-moon">' + ico('sleep') + '</div>' +
      '<h2 class="ld-display">' + esc(T.title) + '</h2><p class="ld-sub">' + esc(T.sub) + '</p>' +
      '<button type="button" class="ld-btn ld-btn--primary ld-btn--lg ld-btn--block" data-sd="start">' + esc(T.start) + '</button></section>' +
      '<div class="ld-list" style="margin-top:var(--ld-s3)"><button type="button" class="ld-row" data-sd="snd" aria-pressed="' + sndOn + '">' +
      '<span class="ld-row-tx"><b>' + esc(T.snd) + '</b><small>' + esc(T.sndNote) + '</small></span>' +
      '<span class="ld-chip' + (sndOn ? ' is-on' : '') + '">' + esc(sndOn ? T.on : T.off) + '</span></button></div>' +
      '<p class="ld-label">' + esc(T.nights) + '</p>' + (ns.length ? '<div class="ld-list">' + ns.map(function (n) {
        var g = (n.gaps || []).length;
        return '<button type="button" class="ld-row" data-sd="night" data-id="' + esc(n.id) + '"><span class="ld-row-ico">' + ico('sleep') + '</span>' +
          '<span class="ld-row-tx"><b>' + esc(dayLabel(n.start)) + ' · ' + esc(hm(n.start)) + '–' + esc(hm(n.end || n.start)) + '</b><small>' + esc(dur((n.end || n.start) - n.start)) + ' ' + esc(T.slept) +
          (g ? ' · ' + g + ' ' + esc(T.gaps.split(' (')[0]) : '') + (n.sound ? ' · ' + (n.clips || 0) + ' ' + esc(T.clips) : '') + (n.incomplete ? ' · ' + esc(T.open) : '') + '</small></span>' +
          '<span class="ld-chev">' + ico('chev') + '</span></button>';
      }).join('') + '</div>' : '<div class="ld-card ld-card--flat ld-empty"><b>' + esc(T.none) + '</b>' + esc(T.noneSub) + '</div>');
  }
  function paintClock() { var c = el && el.querySelector('.sd-clock'); if (c) c.textContent = hm(now()); }
  function paintNight() {
    if (!el || !run) return;
    el.className = 'ld-shell night';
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
    screen(false);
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
    if (a === 'snd') { sndOn = !sndOn; showHome(); return; }
    if (a === 'home') { reviewing = ''; showHome(); return; }
    if (a === 'night') { reviewing = b.getAttribute('data-id'); showReview(reviewing); return; }
    var c = clipFrom(b); if (!c) return;
    if (a === 'label') { c.label = b.getAttribute('data-k'); c.verified = false; putClip(c).then(function () { showReview(c.night); }); return; }
    if (a === 'verify') { if (!c.label) return; c.verified = true; putClip(c).then(function () { showReview(c.night); }); return; }
    if (a === 'del') { if (!W.confirm(T.delQ)) return; delClip(c.id).then(function () { showReview(c.night); }); }
  }

  function open() { mount(); closeStale(); if (run) paintNight(); else showHome(); return true; }
  function close() { if (run) return false; if (el) { el.remove(); el = null; col = null; } return true; }
  var api = { open: open, close: close, isOpen: function () { return !!el; }, _gapsFrom: gapsFrom, _strings: T };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.LowiSleepDoor = api;
})(typeof window !== 'undefined' ? window : globalThis);
