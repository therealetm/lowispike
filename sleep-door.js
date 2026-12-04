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
    L: { snore: 'Schnarchen', talk: 'Sprechen', cough: 'Husten', noise: 'Geräusch', unsure: 'Unsicher' }, slept: 'aufgezeichnet', open: 'unvollständig'
  } : {
    title: 'Sleep', sub: 'Keep LOWiSPIKE open all night, phone charging next to you.',
    start: 'Start sleep mode', snd: 'Record sounds (tonight)', sndNote: 'Short clips of loud moments. They stay on this phone only.',
    nights: 'Last nights', none: 'No nights yet.', hold: 'Hold to wake up', lockNo: 'This phone won\'t keep the screen awake. Set Auto-Lock to Never, or recording stops when it locks.',
    micNo: 'No microphone: the night runs without sounds.', review: 'Your morning', clips: 'Clips', gaps: 'Gaps (no data)',
    noGaps: 'No gaps: the whole night was recorded.', noClips: 'No clips.', play: 'Play', ok: 'That\'s right', checked: 'Checked by you', guess: 'Suggestion, not checked yet',
    del: 'Delete', delQ: 'Delete this clip?', back: 'Back', ai: 'Sort with AI', aiOff: 'AI sorting is off. Before it goes on: where clips are analysed, your OK to send sounds, and the real cost.',
    why: { left: 'app left', paused: 'phone locked or paused', screen: 'screen went off', mic: 'mic interrupted', closed: 'app closed' },
    L: { snore: 'Snoring', talk: 'Talking', cough: 'Coughing', noise: 'Noise', unsure: 'Not sure' }, slept: 'recorded', open: 'incomplete'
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
  var CSS = '#slpDoor{position:fixed;inset:0;z-index:2147483000;background:#050912;color:#e8ecf6;font:16px/1.4 -apple-system,system-ui,sans-serif;overflow:auto;-webkit-overflow-scrolling:touch;' +
    'padding:calc(env(safe-area-inset-top,0px) + 18px) 18px calc(env(safe-area-inset-bottom,0px) + 24px)}' +
    '#slpDoor h1{font-size:30px;margin:6px 0 4px}#slpDoor h2{font-size:18px;margin:26px 0 8px;color:#b9a8ff}#slpDoor p{color:#a8b0c6;margin:6px 0}' +
    '#slpDoor .sd-go{display:block;width:100%;margin:22px 0 10px;padding:18px;border:0;border-radius:18px;background:linear-gradient(135deg,#8e72ff,#5b46d6);color:#fff;font-size:19px;font-weight:700}' +
    '#slpDoor .sd-row{display:flex;gap:12px;align-items:flex-start;padding:12px;border-radius:14px;background:#0d1426;margin:8px 0}' +
    '#slpDoor .sd-row input{width:24px;height:24px;margin-top:2px;accent-color:#8e72ff}' +
    '#slpDoor .sd-n{display:block;width:100%;text-align:left;border:0;color:inherit;font:inherit;padding:14px;border-radius:14px;background:#0d1426;margin:8px 0}' +
    '#slpDoor .sd-n small,#slpDoor .sd-c small{display:block;color:#8a93ab;font-size:13px}' +
    '#slpDoor .sd-c{padding:12px;border-radius:14px;background:#0d1426;margin:10px 0}#slpDoor .sd-c audio{width:100%;margin:8px 0}' +
    '#slpDoor .sd-chips{display:flex;flex-wrap:wrap;gap:8px;margin:6px 0}#slpDoor .sd-chips button,#slpDoor .sd-b{border:1px solid #2a3554;background:#121b33;color:#dfe5f5;border-radius:999px;padding:8px 12px;font:inherit;font-size:14px}' +
    '#slpDoor .sd-chips button.on{background:#8e72ff;border-color:#8e72ff;color:#fff}#slpDoor .sd-b.ok{border-color:#3fb67f;color:#7fe0b0}#slpDoor .sd-b.del{border-color:#5a2a33;color:#ff9aa8}' +
    '#slpDoor .sd-b[disabled]{opacity:.45}#slpDoor .sd-gap{color:#ffcf7a;font-size:14px;margin:4px 0}' +
    '#slpDoor.night{background:#000;display:flex;flex-direction:column;align-items:center;justify-content:center;user-select:none;-webkit-user-select:none;touch-action:none}' +
    '#slpDoor.night .sd-clock{font-size:64px;font-weight:200;color:#2a2a35;letter-spacing:2px}#slpDoor.night .sd-hint{color:#1f1f29;font-size:14px;margin-top:10px}' +
    '#slpDoor.night .sd-warn{position:absolute;left:18px;right:18px;bottom:calc(env(safe-area-inset-bottom,0px) + 22px);color:#5a4a2a;font-size:13px;text-align:center}' +
    '#slpDoor.night .sd-ring{width:88px;height:88px;border-radius:50%;border:2px solid #22222c;margin-top:26px;transition:border-color .2s}#slpDoor.night.holding .sd-ring{border-color:#6d5bd0}';
  function mount() {
    if (el) return el;
    if (!D.getElementById('slpDoorCss')) { var s = D.createElement('style'); s.id = 'slpDoorCss'; s.textContent = CSS; D.head.appendChild(s); }
    el = D.createElement('div'); el.id = 'slpDoor'; el.setAttribute('data-noi18n', ''); el.setAttribute('role', 'main');
    D.body.appendChild(el);
    el.addEventListener('click', onClick);
    return el;
  }
  function showHome() {
    if (!el) return; el.className = '';
    var ns = nights().slice(0, 14);
    el.innerHTML = '<h1>' + esc(T.title) + '</h1><p>' + esc(T.sub) + '</p>' +
      '<button type="button" class="sd-go" data-sd="start">' + esc(T.start) + '</button>' +
      '<label class="sd-row"><input type="checkbox" id="sdSnd"><span>' + esc(T.snd) + '<small style="display:block;color:#8a93ab;font-size:13px">' + esc(T.sndNote) + '</small></span></label>' +
      '<h2>' + esc(T.nights) + '</h2>' + (ns.length ? ns.map(function (n) {
        var g = (n.gaps || []).length;
        return '<button type="button" class="sd-n" data-sd="night" data-id="' + esc(n.id) + '"><b>' + esc(new Date(n.start).toLocaleDateString(de ? 'de-DE' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short' })) +
          ' · ' + esc(hm(n.start)) + '–' + esc(hm(n.end || n.start)) + '</b><small>' + esc(dur((n.end || n.start) - n.start)) + ' ' + esc(T.slept) +
          (g ? ' · ' + g + ' ' + esc(T.gaps.split(' (')[0]) : '') + (n.sound ? ' · ' + (n.clips || 0) + ' ' + esc(T.clips) : '') + (n.incomplete ? ' · ' + esc(T.open) : '') + '</small></button>';
      }).join('') : '<p>' + esc(T.none) + '</p>');
  }
  function paintClock() { var c = el && el.querySelector('.sd-clock'); if (c) c.textContent = hm(now()); }
  function paintNight() {
    if (!el || !run) return;
    el.className = 'night';
    var warn = lockOk === false ? T.lockNo : (run.sound && run.micNo ? T.micNo : '');
    el.innerHTML = '<div class="sd-clock"></div><div class="sd-ring"></div><div class="sd-hint">' + esc(T.hold) + '</div>' + (warn ? '<div class="sd-warn">' + esc(warn) + '</div>' : '');
    paintClock();
    var down = function (e) { e.preventDefault(); el.classList.add('holding'); clearTimeout(holdT); holdT = setTimeout(function () { el.classList.remove('holding'); finish(); }, 1200); };
    var up = function () { clearTimeout(holdT); if (el) el.classList.remove('holding'); };
    el.onpointerdown = down; el.onpointerup = up; el.onpointercancel = up; el.onpointerleave = up;
  }
  function showReview(id) {
    if (!el) return; el.className = ''; el.onpointerdown = el.onpointerup = el.onpointercancel = el.onpointerleave = null;
    var n = nights().filter(function (x) { return x.id === id; })[0]; if (!n) { showHome(); return; }
    var gaps = (n.gaps || []).map(function (g) { return '<div class="sd-gap">' + esc(hm(g.from)) + '–' + esc(g.to ? hm(g.to) : '?') + ' · ' + esc(T.why[g.why] || g.why) + '</div>'; }).join('');
    el.innerHTML = '<button type="button" class="sd-b" data-sd="home">‹ ' + esc(T.back) + '</button><h1>' + esc(T.review) + '</h1>' +
      '<p>' + esc(hm(n.start)) + '–' + esc(hm(n.end || n.start)) + ' · ' + esc(dur((n.end || n.start) - n.start)) + ' ' + esc(T.slept) + '</p>' +
      '<h2>' + esc(T.gaps) + '</h2>' + (gaps || '<p>' + esc(T.noGaps) + '</p>') +
      (n.sound ? '<h2>' + esc(T.clips) + '</h2><button type="button" class="sd-b" disabled>' + esc(T.ai) + '</button><p style="font-size:13px">' + esc(T.aiOff) + '</p><div id="sdClips"></div>' : '');
    if (!n.sound) return;
    clipsOf(id).then(function (cs) {
      var box = el && el.querySelector('#sdClips'); if (!box) return;
      cs.sort(function (a, b) { return a.at - b.at; });
      if (!cs.length) { box.innerHTML = '<p>' + esc(T.noClips) + '</p>'; return; }
      box.innerHTML = cs.map(function (c) {
        return '<div class="sd-c" data-id="' + esc(c.id) + '"><b>' + esc(hm(c.at)) + '</b><small>' + esc(c.verified ? T.checked : (c.label ? T.guess : '')) + '</small>' +
          '<audio controls preload="none"></audio><div class="sd-chips">' + LABELS.map(function (k) { return '<button type="button" data-sd="label" data-k="' + k + '" class="' + (c.label === k ? 'on' : '') + '">' + esc(T.L[k]) + '</button>'; }).join('') + '</div>' +
          '<button type="button" class="sd-b ok" data-sd="verify"' + (c.label && !c.verified ? '' : ' disabled') + '>' + esc(T.ok) + '</button> <button type="button" class="sd-b del" data-sd="del">' + esc(T.del) + '</button></div>';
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
    if (a === 'start') { var s = el.querySelector('#sdSnd'); begin(!!(s && s.checked)); return; }
    if (a === 'home') { reviewing = ''; showHome(); return; }
    if (a === 'night') { reviewing = b.getAttribute('data-id'); showReview(reviewing); return; }
    var c = clipFrom(b); if (!c) return;
    if (a === 'label') { c.label = b.getAttribute('data-k'); c.verified = false; putClip(c).then(function () { showReview(c.night); }); return; }
    if (a === 'verify') { if (!c.label) return; c.verified = true; putClip(c).then(function () { showReview(c.night); }); return; }
    if (a === 'del') { if (!W.confirm(T.delQ)) return; delClip(c.id).then(function () { showReview(c.night); }); }
  }

  function open() { mount(); closeStale(); if (run) paintNight(); else showHome(); return true; }
  function close() { if (run) return false; if (el) { el.remove(); el = null; } return true; }
  var api = { open: open, close: close, isOpen: function () { return !!el; }, _gapsFrom: gapsFrom, _strings: T };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.LowiSleepDoor = api;
})(typeof window !== 'undefined' ? window : globalThis);
