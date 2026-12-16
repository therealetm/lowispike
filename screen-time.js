/* screen-time.js (16 Dec 2026, Emmanuel: "it tracks how long you've been on other apps ... which app ... is damaging you the most ...
   the mood as a clock, and then in that clock red spots that shows exactly when you were active at night").
   The Screen time room of the widget room (redesign-ward.js EMB.screen, the same pattern as water-door.js: the app's own screen,
   moved into its widget). Never on Home. Look: lowi-design.css (.ld-*) plus screen-time.css (.st-*).
   Rules and numbers: screen-time-core.js. Store: localStorage[lowi.screentime.v1], this phone only (not in the cloud backup).

   What a web app can know: it cannot read other apps or block them. So a day is typed in from the phone's own Screen Time page;
   this file itself only notes the minutes LOWiSPIKE was open in the night window (23:00 to 06:00).

   THE READER PLUG: READER is the one place a screenshot reader goes. It takes the picture (a File) and resolves to
   { apps: [{ name, minutes, kind?, hours? }] }; core.fromReader makes it safe and the day is filled in. It is null today: no
   existing server function reads a Screen Time screenshot (see DECISIONS.md, 16 Dec 2026), so the button is not shown.
   serverReader below is the client half, ready for a `screentime` action of the lowi-ai function; nothing calls it yet.

   Speech: she says one short line in the room when it opens (a new one per opening, never on navigation). No XP anywhere.
   API: window.LowiScreenTime = { open, close, isOpen, world(), store(), setReader(fn), paint } */
(function (root) {
  'use strict';
  var D = root.document, C = root.LowiScreenTimeCore || (typeof require === 'function' ? require('./screen-time-core.js') : null);
  if (!C) return;
  var READER = null;
  var el = null, wantOpen = false, loading = false, sel = '', form = null, seed = 0, note = '', busy = false;
  var LS = function () { try { return root.localStorage; } catch (e) { return null; } };
  function lang() { try { var l = String((root.LowiLang && root.LowiLang.get && root.LowiLang.get()) || LS().getItem('lowispike.lang') || D.documentElement.lang || 'en').slice(0, 2); return l === 'de' || l === 'es' ? l : 'en'; } catch (e) { return 'en'; } }
  var TX = {
    en: { title: 'Screen time', today: 'Today', yest: 'Yesterday', total: 'on your phone', typed: 'typed in by you', shot: 'from your screenshot', dmg: 'damage', dmgOf: 'damage of 100',
      apps: 'What cost you most', allowed: 'allowed', nolimit: 'no limit', over: 'over from', overBy: 'over by', inside: 'inside your time', change: 'Change',
      night: 'Last night', free: 'phone-free', freeLong: 'Phone-free night', unknown: 'nothing known yet', nightNone: 'No phone use seen between 23:00 and 06:00.', nightRule: 'Night is 23:00 to 06:00 for everyone. Red marks the minutes the phone was on.',
      legWin: 'Night, 23:00 to 06:00', legOn: 'Phone on at night', legCross: 'An app went over', min: 'min',
      week: 'Last 7 days', weekHint: 'Tap a day to see it.',
      emptyB: 'No screen time for this day yet', emptyP: 'Open Screen Time on your phone (Settings, then Screen Time; on Android: Digital Wellbeing). Then type in your top apps here.',
      add: 'Add an app', addMore: 'Add another app', readShot: 'Read a screenshot', reading: 'Reading your screenshot…', readFail: 'That picture could not be read. Type it in instead.',
      fAdd: 'Add an app', fName: 'Which app?', fNamePh: 'Another app', fKind: 'What kind of app is it?', fTime: 'How long today?', fTimeDay: 'How long that day?', fH: 'hours', fM: 'minutes',
      fLim: 'Allowed each day', usual: 'usual', fWhen: 'When did you use it? (optional)', fWhenHint: 'Tap the hours. Then you see when it went over, and night hours count extra.',
      save: 'Save', cancel: 'Cancel', remove: 'Remove', needName: 'Give the app a name.', needTime: 'How many minutes? Type a number.', saved: 'Saved.', removed: 'Removed.',
      rule: 'Damage is this game\'s score, not a health measurement. It counts only the minutes over your allowed time, and phone use at night. It never takes XP or levels away.',
      how: 'This app cannot see your other apps. It knows what you type in, and when LOWiSPIKE itself was open at night.',
      aria: 'allowed', hour: 'o\'clock' },
    de: { title: 'Bildschirmzeit', today: 'Heute', yest: 'Gestern', total: 'am Handy', typed: 'von dir eingetippt', shot: 'aus deinem Screenshot', dmg: 'Schaden', dmgOf: 'Schaden von 100',
      apps: 'Was dich am meisten gekostet hat', allowed: 'erlaubt', nolimit: 'kein Limit', over: 'drüber ab', overBy: 'drüber um', inside: 'in deiner Zeit', change: 'Ändern',
      night: 'Letzte Nacht', free: 'handyfrei', freeLong: 'Handyfreie Nacht', unknown: 'noch nichts bekannt', nightNone: 'Zwischen 23:00 und 06:00 keine Handynutzung gesehen.', nightRule: 'Nacht ist für alle 23:00 bis 06:00. Rot zeigt die Minuten, in denen das Handy an war.',
      legWin: 'Nacht, 23:00 bis 06:00', legOn: 'Handy nachts an', legCross: 'Eine App ging drüber', min: 'Min',
      week: 'Letzte 7 Tage', weekHint: 'Tippe einen Tag an, um ihn zu sehen.',
      emptyB: 'Für diesen Tag fehlt die Bildschirmzeit', emptyP: 'Öffne die Bildschirmzeit auf deinem Handy (Einstellungen, dann Bildschirmzeit; bei Android: Digital Wellbeing). Dann tipp deine Top-Apps hier ein.',
      add: 'App hinzufügen', addMore: 'Noch eine App', readShot: 'Screenshot lesen', reading: 'Dein Screenshot wird gelesen…', readFail: 'Das Bild ließ sich nicht lesen. Tipp es stattdessen ein.',
      fAdd: 'App hinzufügen', fName: 'Welche App?', fNamePh: 'Andere App', fKind: 'Was für eine App ist es?', fTime: 'Wie lange heute?', fTimeDay: 'Wie lange an dem Tag?', fH: 'Stunden', fM: 'Minuten',
      fLim: 'Erlaubt pro Tag', usual: 'üblich', fWhen: 'Wann hast du sie genutzt? (freiwillig)', fWhenHint: 'Tippe die Stunden an. Dann siehst du, ab wann es drüber ging, und Nachtstunden zählen extra.',
      save: 'Speichern', cancel: 'Abbrechen', remove: 'Entfernen', needName: 'Gib der App einen Namen.', needTime: 'Wie viele Minuten? Tipp eine Zahl ein.', saved: 'Gespeichert.', removed: 'Entfernt.',
      rule: 'Schaden ist die Punktzahl dieses Spiels, keine Gesundheitsmessung. Er zählt nur die Minuten über deiner erlaubten Zeit und Handynutzung in der Nacht. Er nimmt nie XP oder Level weg.',
      how: 'Diese App kann deine anderen Apps nicht sehen. Sie weiß, was du eintippst und wann LOWiSPIKE selbst nachts offen war.',
      aria: 'erlaubt', hour: 'Uhr' },
    es: { title: 'Tiempo de pantalla', today: 'Hoy', yest: 'Ayer', total: 'en el móvil', typed: 'escrito por ti', shot: 'de tu captura', dmg: 'daño', dmgOf: 'daño de 100',
      apps: 'Lo que más te costó', allowed: 'permitido', nolimit: 'sin límite', over: 'pasado desde', overBy: 'pasado por', inside: 'dentro de tu tiempo', change: 'Cambiar',
      night: 'Anoche', free: 'sin móvil', freeLong: 'Noche sin móvil', unknown: 'aún no se sabe', nightNone: 'No se vio uso del móvil entre las 23:00 y las 06:00.', nightRule: 'La noche es de 23:00 a 06:00 para todos. El rojo marca los minutos con el móvil encendido.',
      legWin: 'Noche, de 23:00 a 06:00', legOn: 'Móvil encendido de noche', legCross: 'Una app se pasó', min: 'min',
      week: 'Últimos 7 días', weekHint: 'Toca un día para verlo.',
      emptyB: 'Falta el tiempo de pantalla de este día', emptyP: 'Abre Tiempo de uso en tu móvil (Ajustes, luego Tiempo de uso; en Android: Bienestar digital). Después escribe aquí tus apps más usadas.',
      add: 'Añadir una app', addMore: 'Añadir otra app', readShot: 'Leer una captura', reading: 'Leyendo tu captura…', readFail: 'No se pudo leer la imagen. Escríbelo a mano.',
      fAdd: 'Añadir una app', fName: '¿Qué app?', fNamePh: 'Otra app', fKind: '¿Qué tipo de app es?', fTime: '¿Cuánto tiempo hoy?', fTimeDay: '¿Cuánto tiempo ese día?', fH: 'horas', fM: 'minutos',
      fLim: 'Permitido cada día', usual: 'habitual', fWhen: '¿Cuándo la usaste? (opcional)', fWhenHint: 'Toca las horas. Así ves cuándo se pasó, y las horas de noche cuentan extra.',
      save: 'Guardar', cancel: 'Cancelar', remove: 'Quitar', needName: 'Ponle un nombre a la app.', needTime: '¿Cuántos minutos? Escribe un número.', saved: 'Guardado.', removed: 'Quitado.',
      rule: 'El daño es la puntuación de este juego, no una medida de salud. Solo cuenta los minutos por encima de tu tiempo permitido y el uso del móvil de noche. Nunca quita XP ni niveles.',
      how: 'Esta app no puede ver tus otras apps. Sabe lo que escribes y cuándo LOWiSPIKE estuvo abierta de noche.',
      aria: 'permitido', hour: 'h' }
  };
  var L = 'en', T = TX.en;
  function relang() { var l = lang(); if (l !== L || !T) { L = l; T = TX[L]; if (el) { el.remove(); el = null; } } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var ix = function () { return C.li(L); };

  /* ---------- the store ---------- */
  function load() { try { return C.clean(JSON.parse(LS().getItem(C.KEY) || 'null'), Date.now()); } catch (e) { return C.blank(); } }
  function save(s, quiet) {
    try { LS().setItem(C.KEY, JSON.stringify(s)); } catch (e) { return false; }
    if (!quiet) { try { root.dispatchEvent(new root.CustomEvent('lowi:screentime')); } catch (e) { } }
    return true;
  }
  function world() { return C.world(load(), Date.now()); }
  /* this app is open: inside the night window that minute is remembered (the red spots of the clock) */
  function tick() { try { if (!D || D.hidden) return; var s = load(); if (C.note(s, Date.now())) save(s); } catch (e) { } }

  /* ---------- the reader plug (see the top of this file) ---------- */
  function toB64(file) {
    return new Promise(function (res, rej) {
      var img = new root.Image(), url = root.URL.createObjectURL(file);
      img.onload = function () { try { var k = Math.min(1, 1800 / Math.max(img.naturalWidth, img.naturalHeight)), c = D.createElement('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); var d = c.toDataURL('image/jpeg', 0.85); root.URL.revokeObjectURL(url); res(d.split(',')[1]); } catch (e) { rej(e); } };
      img.onerror = function () { root.URL.revokeObjectURL(url); rej(new Error('image')); };
      img.src = url;
    });
  }
  /* NOT CONNECTED: needs the `screentime` action on the lowi-ai function (owner's go). Plug it in with READER = serverReader. */
  function serverReader(file) {
    var A = root.LowiAsk; if (!A || !A.call) return Promise.reject(new Error('no reader'));
    return toB64(file).then(function (b64) { return A.call({ action: 'screentime', image: b64, lang: L }); });
  }
  function readShot(file) {
    if (!READER || !file || busy) return;
    busy = true; note = T.reading; paint();
    Promise.resolve().then(function () { return READER(file); }).then(function (j) {
      var apps = C.fromReader(j); if (!apps.length) throw new Error('empty');
      var s = load(); apps.forEach(function (a) { C.putApp(s, sel, a); }); if (s.days[sel]) s.days[sel].src = 'shot';
      save(s); busy = false; say(T.saved);
    }).catch(function () { busy = false; say(T.readFail); });
  }

  /* ---------- drawing ---------- */
  var MOODC = { none: 'var(--st-none)', clear: 'var(--st-clear)', hazy: 'var(--st-hazy)', heavy: 'var(--st-heavy)' };
  function pt(min, r) { var a = (min / 1440) * Math.PI * 2; return [110 + r * Math.sin(a), 110 - r * Math.cos(a)]; }
  function arc(from, to, r) {
    var span = ((to - from) % 1440 + 1440) % 1440 || 1440; if (span >= 1440) span = 1439.9;
    var a = pt(from, r), b = pt(from + span, r);
    return 'M' + a[0].toFixed(2) + ' ' + a[1].toFixed(2) + 'A' + r + ' ' + r + ' 0 ' + (span > 720 ? 1 : 0) + ' 1 ' + b[0].toFixed(2) + ' ' + b[1].toFixed(2);
  }
  /* the night clock: one turn is 24 hours, midnight on top. The ring wears the day's mood; the thick arc is the night window;
     red is where the phone was on in it; a small red diamond inside the ring is the moment an app went over its time. */
  function dial(d) {
    var R = 84, col = MOODC[d.mood], sp = d.night.spots, known = d.has || sp.length > 0;
    var s = '<svg class="st-dial" viewBox="0 0 220 220" role="img" aria-label="' + esc(T.night + ': ' + (known ? T.freeLong + ' ' + C.dur(d.night.free, L) : T.unknown) + (sp.length ? '. ' + sp.map(function (x) { return C.clock(x.from) + ' ' + C.dur(x.min, L); }).join(', ') : '')) + '">';
    s += '<circle cx="110" cy="110" r="' + R + '" fill="none" stroke="' + col + '" stroke-opacity=".26" stroke-width="10"/>';
    s += '<path d="' + arc(C.NIGHT.start, C.NIGHT.end, R) + '" fill="none" stroke="' + col + '" stroke-width="18" stroke-linecap="round"/>';
    sp.forEach(function (x) {
      var len = Math.max(x.min, 9), mid = x.from + x.min / 2, a = mid - len / 2, b = mid + len / 2;   /* at least 9 minutes long on the dial so one minute is still seen */
      s += '<path d="' + arc(a, b, R) + '" fill="none" stroke="var(--st-bg)" stroke-width="22"/><path d="' + arc(a, b, R) + '" fill="none" stroke="var(--st-red)" stroke-width="18"/>';
    });
    d.apps.forEach(function (a) { if (a.cross == null) return; var p = pt(a.cross, R - 20); s += '<rect x="' + (p[0] - 4).toFixed(1) + '" y="' + (p[1] - 4).toFixed(1) + '" width="8" height="8" rx="1.5" fill="var(--st-red)" stroke="var(--st-bg)" stroke-width="1.5" transform="rotate(45 ' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ')"/>'; });
    [0, 6, 12, 18].forEach(function (h) { var p = pt(h * 60, R + 19); s += '<text x="' + p[0].toFixed(1) + '" y="' + (p[1] + 4).toFixed(1) + '" class="st-dial-h">' + (h < 10 ? '0' : '') + h + '</text>'; });
    for (var h = 0; h < 24; h++) { if (h % 6 === 0) continue; var a1 = pt(h * 60, R + 13), a2 = pt(h * 60, R + 16); s += '<path d="M' + a1[0].toFixed(1) + ' ' + a1[1].toFixed(1) + 'L' + a2[0].toFixed(1) + ' ' + a2[1].toFixed(1) + '" class="st-dial-t"/>'; }
    s += '<text x="110" y="' + (known ? 108 : 114) + '" class="st-dial-n">' + esc(known ? C.dur(d.night.free, L) : '–') + '</text>';
    s += '<text x="110" y="128" class="st-dial-c">' + esc(known ? T.free : '') + '</text></svg>';
    return s;
  }
  function her() {
    try { var P = root.LowiPortrait; if (P && P.own) return P.own('st', { size: 52, cls: 'st-her' }) || ''; } catch (e) { }
    return '<span class="st-her st-blob" aria-hidden="true"></span>';
  }
  function dayName(k) {
    var today = C.dayKey(Date.now()); if (k === today) return T.today; if (k === C.shift(today, -1)) return T.yest;
    try { return C.noon(k).toLocaleDateString(L === 'de' ? 'de-DE' : L === 'es' ? 'es-ES' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'short' }); } catch (e) { return k; }
  }
  function limText(lim) { return lim == null ? T.nolimit : C.dur(lim, L) + ' ' + T.allowed; }
  function appRow(a, max) {
    var w = Math.max(6, Math.round(a.m / max * 100)), ok = a.limit == null ? a.m : Math.min(a.m, a.limit), okW = Math.round(ok / a.m * 100);
    var tickAt = a.limit != null && a.limit > 0 && a.limit < max ? Math.round(a.limit / max * 100) : -1;
    var sub = a.over > 0 ? (a.cross != null ? T.over + ' ' + C.clock(a.cross) : T.overBy + ' ' + C.dur(a.over, L)) : (a.limit == null ? '' : T.inside);
    var k = C.KINDS[a.c] || C.KINDS.other;
    return '<button type="button" class="st-app' + (a.over > 0 ? ' is-over' : '') + '" data-st="edit" data-n="' + esc(a.n) + '" aria-label="' + esc(a.n + ': ' + C.dur(a.m, L) + ', ' + limText(a.limit) + (sub ? ', ' + sub : '') + ', ' + T.dmg + ' ' + Math.round(a.dmg) + '. ' + T.change) + '">' +
      '<span class="st-app-top"><span class="st-ico" aria-hidden="true">' + k.i + '</span><b>' + esc(a.n) + '</b><span class="st-dmg"><b>' + Math.round(a.dmg) + '</b><small>' + esc(T.dmg) + '</small></span></span>' +
      '<span class="st-track" aria-hidden="true"><span class="st-fill" style="width:' + w + '%"><i class="ok" style="width:' + okW + '%"></i>' + (okW < 100 ? '<i class="over"></i>' : '') + '</span>' + (tickAt >= 0 ? '<u style="left:' + tickAt + '%"></u>' : '') + '</span>' +
      '<span class="st-app-sub"><span>' + esc(C.dur(a.m, L) + ' · ' + limText(a.limit)) + '</span>' + (sub ? '<span class="st-when">' + esc(sub) + '</span>' : '') + '</span></button>';
  }
  /* 16 Dec 2026 (owner's screenshots: the keyboard up at once, iOS offering to fill in his contact name, a long form): the usual apps are one tap */
  var QUICK = ['TikTok', 'Instagram', 'YouTube', 'WhatsApp', 'Snapchat', 'Facebook', 'Netflix', 'Safari', 'X', 'Spotify'];
  function formHtml(s, d) {
    var edit = form.mode === 'edit', a = edit ? d.apps.filter(function (x) { return x.n === form.was; })[0] : null;
    if (edit && !a) { form = null; return ''; }
    var kind = a ? a.c : 'other', own = a ? s.limits[C.appId(a.n)] : undefined, lim = own === undefined ? 'def' : own === -1 ? 'none' : String(own);
    var hrs = {}; if (a && a.h) a.h.forEach(function (m, h) { if (m > 0) hrs[h] = 1; });
    var K = C.KINDS[kind], chips = [15, 30, 45, 60, 90, 120];
    if (lim !== 'def' && lim !== 'none' && chips.indexOf(+lim) < 0) { chips.push(+lim); chips.sort(function (x, y) { return x - y; }); }
    var usual = function (k) { var x = C.KINDS[k]; return (x.limit == null ? T.nolimit : C.dur(x.limit, L)) + ' (' + T.usual + ')'; };
    return '<form class="ld-card st-form" data-stf="app" novalidate>' +
      '<p class="st-ftitle">' + esc(edit ? a.n : T.fAdd) + '</p>' +
      '<label class="st-lab" for="stApp">' + esc(T.fName) + '</label>' + (edit ? '' : '<div class="ld-chips st-quick" role="group" aria-label="' + esc(T.fName) + '">' + QUICK.map(function (q) { return '<button type="button" class="ld-chip" data-st="quick" aria-pressed="false" data-v="' + esc(q) + '">' + esc(q) + '</button>'; }).join('') + '</div>') +
      '<input class="ld-field" id="stApp" name="stapp" type="text" maxlength="28" autocomplete="off" autocorrect="off" spellcheck="false" data-form-type="other" autocapitalize="words" enterkeyhint="done" placeholder="' + esc(T.fNamePh) + '" value="' + esc(a ? a.n : '') + '">' +
      '<p class="st-lab" id="stKindL">' + esc(T.fKind) + '</p><div class="ld-chips st-kinds" role="group" aria-labelledby="stKindL">' + C.KIND_IDS.map(function (k) { var x = C.KINDS[k]; return '<button type="button" class="ld-chip" data-st="kind" data-v="' + k + '" aria-pressed="' + (k === kind) + '"><span aria-hidden="true">' + x.i + '</span>' + esc(x.n[ix()]) + '</button>'; }).join('') + '</div>' +
      '<p class="st-lab" id="stTimeL">' + esc(sel === C.dayKey(Date.now()) ? T.fTime : T.fTimeDay) + '</p><div class="st-time" role="group" aria-labelledby="stTimeL">' +
      '<label><input class="ld-field" name="h" type="number" inputmode="numeric" min="0" max="24" step="1" value="' + (a ? Math.floor(a.m / 60) : '') + '" placeholder="0"><span>' + esc(T.fH) + '</span></label>' +
      '<label><input class="ld-field" name="m" type="number" inputmode="numeric" min="0" max="59" step="1" value="' + (a ? a.m % 60 : '') + '" placeholder="0"><span>' + esc(T.fM) + '</span></label></div>' +
      '<div class="ld-chips st-tq" role="group" aria-labelledby="stTimeL">' + [15, 30, 60, 120, 180, 240].map(function (m) { return '<button type="button" class="ld-chip" data-st="tq" aria-pressed="false" data-v="' + m + '">' + esc(C.dur(m, L)) + '</button>'; }).join('') + '</div>' +
      '<p class="st-lab" id="stLimL">' + esc(T.fLim) + '</p><div class="ld-chips st-lims" role="group" aria-labelledby="stLimL">' +
      '<button type="button" class="ld-chip" data-st="lim" data-v="def" aria-pressed="' + (lim === 'def') + '">' + esc(usual(kind)) + '</button>' +
      chips.map(function (m) { return '<button type="button" class="ld-chip" data-st="lim" data-v="' + m + '" aria-pressed="' + (lim === String(m)) + '">' + esc(C.dur(m, L)) + '</button>'; }).join('') +
      '<button type="button" class="ld-chip" data-st="lim" data-v="none" aria-pressed="' + (lim === 'none') + '">' + esc(T.nolimit) + '</button></div>' +
      '<p class="st-why">' + esc(K.why[ix()]) + '</p>' +
      '<details class="st-when"' + (Object.keys(hrs).length ? ' open' : '') + '><summary class="st-lab" id="stWhenL">' + esc(T.fWhen) + '</summary><div class="st-hours" role="group" aria-labelledby="stWhenL">' + Array.apply(null, { length: 24 }).map(function (_, h) { return '<button type="button" class="st-hr' + (h >= 23 || h < 6 ? ' is-night' : '') + '" data-st="hr" data-v="' + h + '" aria-pressed="' + (!!hrs[h]) + '" aria-label="' + h + ' ' + esc(T.hour) + '">' + h + '</button>'; }).join('') + '</div>' +
      '<p class="st-why">' + esc(T.fWhenHint) + '</p></details>' +
      '<p class="st-err" role="alert"></p>' +
      '<div class="st-fbtns"><button type="submit" class="ld-btn ld-btn--primary">' + esc(T.save) + '</button><button type="button" class="ld-btn ld-btn--glass" data-st="cancel">' + esc(T.cancel) + '</button>' +
      (edit ? '<button type="button" class="ld-btn ld-btn--danger" data-st="remove">' + esc(T.remove) + '</button>' : '') + '</div></form>';
  }
  function paint() {
    if (!el) return;
    var s = load(), today = C.dayKey(Date.now()); if (!sel) sel = today;
    var d = C.day(s, sel), wk = C.week(s, today), max = d.apps.reduce(function (m, a) { return Math.max(m, a.m, a.limit || 0); }, 1);
    var h = '';
    /* her line and the day's numbers */
    h += '<section class="ld-card ld-card--hero ld-card--rim st-hero" data-mood="' + d.mood + '">' +
      '<div class="st-say">' + her() + '<p>' + esc(C.line(d, L, seed)) + '</p></div>' +
      '<p class="st-day">' + esc(dayName(sel)) + '</p>' +
      (d.has ? '<div class="st-nums"><div><div class="ld-num">' + esc(C.dur(d.total, L)) + '</div><p class="ld-sub">' + esc(T.total + ' · ' + (d.src === 'shot' ? T.shot : T.typed)) + '</p></div>' +
        '<div class="st-score" aria-label="' + esc(d.damage + ' ' + T.dmgOf + ', ' + C.MOOD[d.mood][ix()]) + '"><b>' + d.damage + '</b><small>' + esc(T.dmg) + '</small><span class="st-mood"><i aria-hidden="true"></i>' + esc(C.MOOD[d.mood][ix()]) + '</span></div></div>'
        : '<div class="st-empty"><b>' + esc(T.emptyB) + '</b><p>' + esc(T.emptyP) + '</p></div>') +
      '</section>';
    /* the apps, the most costly first */
    if (d.has) h += '<p class="ld-label">' + esc(T.apps) + '</p><div class="st-apps">' + d.apps.map(function (a) { return appRow(a, max) + (form && form.mode === 'edit' && form.was === a.n ? formHtml(s, d) : ''); }).join('') + '</div>';
    /* adding */
    h += form && form.mode === 'add' ? formHtml(s, d) :
      '<div class="st-add">' + '<button type="button" class="ld-btn ' + (d.has ? 'ld-btn--glass' : 'ld-btn--primary') + ' ld-btn--block" data-st="add">+ ' + esc(d.has ? T.addMore : T.add) + '</button>' +
      (READER ? '<label class="ld-btn ld-btn--glass ld-btn--block st-shot">' + esc(T.readShot) + '<input type="file" accept="image/*" data-stf="shot" hidden></label>' : '') + '</div>';
    h += '<p class="st-note" role="status">' + esc(note) + '</p>';
    /* the night clock */
    h += '<p class="ld-label">' + esc(T.night) + '</p><section class="ld-card st-night" data-mood="' + d.mood + '">' + dial(d) +
      '<ul class="st-legend"><li><i class="win" aria-hidden="true"></i>' + esc(T.legWin) + '</li><li><i class="on" aria-hidden="true"></i>' + esc(T.legOn) + '</li><li><i class="cross" aria-hidden="true"></i>' + esc(T.legCross) + '</li></ul>' +
      (d.night.spots.length ? '<ul class="st-spots">' + d.night.spots.map(function (x) { return '<li><i aria-hidden="true"></i><span>' + C.clock(x.from) + ' – ' + C.clock(x.to) + ' · ' + esc(C.dur(x.min, L)) + '</span><b>' + Math.round(x.dmg) + '<small> ' + esc(T.dmg) + '</small></b></li>'; }).join('') + '</ul>'
        : '<p class="st-nonight">' + esc(T.nightNone) + '</p>') +
      '<p class="st-fine">' + esc(T.nightRule) + '</p></section>';
    /* the week */
    var DL = [['S', 'M', 'T', 'W', 'T', 'F', 'S'], ['S', 'M', 'D', 'M', 'D', 'F', 'S'], ['D', 'L', 'M', 'X', 'J', 'V', 'S']][ix()];
    h += '<p class="ld-label">' + esc(T.week) + '</p><div class="st-week" role="group" aria-label="' + esc(T.week) + '">' + wk.map(function (x) {
      return '<button type="button" class="st-wd' + (x.day === sel ? ' is-on' : '') + '" data-st="day" data-v="' + x.day + '" data-mood="' + x.mood + '" aria-pressed="' + (x.day === sel) + '" aria-label="' + esc(dayName(x.day) + ': ' + (x.any ? x.damage + ' ' + T.dmg + ', ' + C.MOOD[x.mood][ix()] : C.MOOD.none[ix()])) + '">' +
        '<span>' + (x.any ? x.damage : '–') + '</span><i style="--p:' + (x.any ? Math.max(4, x.damage) : 0) + '%"></i><small>' + DL[C.noon(x.day).getDay()] + '</small></button>';
    }).join('') + '</div><p class="st-fine st-c">' + esc(T.weekHint) + '</p>';
    h += '<p class="ld-note">' + esc(T.rule) + '</p><p class="ld-note">' + esc(T.how) + '</p>';
    el._col.innerHTML = h;
  }
  function say(t) { note = t; paint(); root.clearTimeout(say.t); say.t = root.setTimeout(function () { note = ''; if (el) { var n = el.querySelector('.st-note'); if (n) n.textContent = ''; } }, 3200); }

  /* ---------- actions ---------- */
  function press(group, b) { Array.prototype.forEach.call(group.querySelectorAll('[aria-pressed]'), function (x) { x.setAttribute('aria-pressed', String(x === b)); }); }
  function closeForm(focusSel) { form = null; paint(); if (focusSel) { try { var f = el.querySelector(focusSel); if (f) f.focus({ preventScroll: true }); } catch (e) { } } }
  function onClick(e) {
    var b = e.target && e.target.closest ? e.target.closest('[data-st]') : null; if (!b || !el.contains(b)) return;
    var k = b.getAttribute('data-st'), v = b.getAttribute('data-v'), f = b.closest('form');
    if (k === 'quick') { var qi = f.elements.stapp; qi.value = v; press(b.parentNode, b); form.kindSet = false; onInput({ target: qi }); return; }
    if (k === 'tq') { f.elements.h.value = Math.floor(+v / 60) || ''; f.elements.m.value = +v % 60 || ''; press(b.parentNode, b); return; }
    if (k === 'kind') {
      press(b.parentNode, b);
      var K = C.KINDS[v], def = f.querySelector('[data-st="lim"][data-v="def"]'), why = f.querySelector('.st-why');
      if (def) def.textContent = (K.limit == null ? T.nolimit : C.dur(K.limit, L)) + ' (' + T.usual + ')'; if (why) why.textContent = K.why[ix()];
      return;
    }
    if (k === 'lim') { press(b.parentNode, b); if (form) form.limSet = true; return; }
    if (k === 'hr') { b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); return; }
    if (k === 'add') { form = { mode: 'add' }; paint(); var i = el.querySelector('#stApp'); if (i) { try { i.closest('form').scrollIntoView({ block: 'nearest' }); } catch (er) { } }   /* 16 Dec: no keyboard at once; the quick picks come first */ return; }
    if (k === 'edit') { var n = b.getAttribute('data-n'); if (form && form.mode === 'edit' && form.was === n) { closeForm(); return; } form = { mode: 'edit', was: n }; paint(); var fm = el.querySelector('.st-form'); if (fm) { try { fm.scrollIntoView({ block: 'nearest' }); } catch (er) { } } return; }
    if (k === 'cancel') { var was = form && form.was; closeForm(was ? null : '[data-st="add"]'); return; }
    if (k === 'remove') { var s = load(); C.dropApp(s, sel, form.was); form = null; save(s); say(T.removed); return; }
    if (k === 'day') { sel = v; form = null; paint(); return; }
  }
  /* typing a name picks its kind once, while the person has not chosen one */
  function onInput(e) {
    var i = e.target; if (!i || i.name !== 'stapp' || !form || form.mode !== 'add' || form.kindSet) return;
    var f = i.closest('form'), g = C.guessKind(i.value), b = f.querySelector('[data-st="kind"][data-v="' + g + '"]');
    if (b && b.getAttribute('aria-pressed') !== 'true') { press(b.parentNode, b); var K = C.KINDS[g], def = f.querySelector('[data-st="lim"][data-v="def"]'), why = f.querySelector('.st-why'); if (def) def.textContent = (K.limit == null ? T.nolimit : C.dur(K.limit, L)) + ' (' + T.usual + ')'; if (why) why.textContent = K.why[ix()]; }
  }
  function onSubmit(e) {
    var f = e.target && e.target.closest ? e.target.closest('[data-stf="app"]') : null; if (!f) return;
    e.preventDefault();
    var err = f.querySelector('.st-err'), n = C.name(f.elements.stapp.value), m = Math.max(0, Math.round(+f.elements.h.value || 0)) * 60 + Math.max(0, Math.round(+f.elements.m.value || 0));
    if (!n) { err.textContent = T.needName; f.elements.stapp.focus(); return; }
    if (!(m > 0)) { err.textContent = T.needTime; f.elements.m.focus(); return; }
    var on = function (q) { var x = f.querySelector(q + '[aria-pressed="true"]'); return x ? x.getAttribute('data-v') : ''; };
    var hours = Array.prototype.map.call(f.querySelectorAll('[data-st="hr"][aria-pressed="true"]'), function (x) { return +x.getAttribute('data-v'); });
    var s = load(), app = { n: n, c: on('[data-st="kind"]') || C.guessKind(n), m: m }, hh = C.spread(m, hours); if (hh) app.h = hh;
    if (!C.putApp(s, sel, app, form && form.was)) { err.textContent = T.needTime; return; }
    var lim = on('[data-st="lim"]');
    if (form && form.was && C.appId(form.was) !== C.appId(n)) C.setLimit(s, form.was, undefined);
    /* a new entry keeps the allowed time this app already has, unless one was chosen here */
    if ((form && form.mode === 'edit') || (form && form.limSet)) C.setLimit(s, n, lim === 'none' ? null : lim === 'def' || !lim ? undefined : +lim);
    form = null; save(s); say(T.saved);
  }
  function onChange(e) { var i = e.target; if (i && i.getAttribute && i.getAttribute('data-stf') === 'shot' && i.files && i.files[0]) readShot(i.files[0]); }

  /* ---------- the room ---------- */
  function ensureDesign(cb) {
    if (root.LowiDesign && D.querySelector('link[href*="lowi-design.css"]')) return cb();
    var v = ''; try { var sc = D.querySelector('script[src*="screen-time.js"]'); var m = sc && /[?&]v=([^&]+)/.exec(sc.getAttribute('src')); v = m ? '?v=' + m[1] : ''; } catch (e) { }
    if (!D.querySelector('link[href*="lowi-design.css"]')) { var l = D.createElement('link'); l.rel = 'stylesheet'; l.href = 'lowi-design.css' + v; D.head.appendChild(l); }
    if (root.LowiDesign) return cb();
    if (loading) return; loading = true;
    var j = D.querySelector('script[src*="lowi-design.js"]');
    if (!j) { j = D.createElement('script'); j.src = 'lowi-design.js' + v; D.head.appendChild(j); }
    j.addEventListener('load', function () { loading = false; cb(); });
  }
  function css() {
    if (D.querySelector('link[href*="screen-time.css"]')) return;
    var v = ''; try { var sc = D.querySelector('script[src*="screen-time.js"]'); var m = sc && /[?&]v=([^&]+)/.exec(sc.getAttribute('src')); v = m ? '?v=' + m[1] : ''; } catch (e) { }
    var l = D.createElement('link'); l.rel = 'stylesheet'; l.href = 'screen-time.css' + v; D.head.appendChild(l);
  }
  function mount() {
    if (el) return el;
    css();
    var sh = root.LowiDesign.shell({ door: 'screen', title: T.title, back: false, id: 'stDoor' });
    el = sh.root; el.setAttribute('data-noi18n', ''); el.setAttribute('role', 'main'); el._col = sh.col;
    D.body.appendChild(el);
    el.addEventListener('click', onClick); el.addEventListener('submit', onSubmit); el.addEventListener('input', onInput); el.addEventListener('change', onChange);
    el.addEventListener('click', function (e) { if (form && e.target.closest && e.target.closest('[data-st="kind"]')) form.kindSet = true; }, true);
    return el;
  }
  function open() {
    relang(); wantOpen = true; tick();
    if (el) { paint(); return true; }
    seed = Math.floor(Date.now() / 1000); sel = C.dayKey(Date.now()); form = null; note = '';
    ensureDesign(function () { if (!wantOpen || el || !root.LowiDesign) return; mount(); paint(); });
    return true;
  }
  function close() { wantOpen = false; form = null; if (el) { el.remove(); el = null; } return true; }
  var api = { open: open, close: close, isOpen: function () { return !!el || (wantOpen && loading); }, paint: paint, world: world, store: load, setReader: function (fn) { READER = typeof fn === 'function' ? fn : null; if (el) paint(); },
    _serverReader: serverReader, _strings: TX, _tick: tick, _form: function () { return form; } };
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (!D || !root.addEventListener) return;
  /* 16 Dec 2026 (the owner: "hide the whole thing ... there's no point of punishing people to be on our app ... if it's only about the
     times people have been on our app, then they're gonna stop being on our app even at night"): OFF until the phone can fill it by
     itself (a store app with the screen-time permission). No room, no night minutes counted, nothing dims her world. */
  var OFF = true;
  if (OFF) return;
  root.LowiScreenTime = api;
  /* Escape (and the phone's Back, which sends it) closes the open form first: one step, the room and the widget room stay */
  root.addEventListener('keydown', function (e) { if (e.key !== 'Escape' || !el || !form) return; e.stopPropagation(); e.preventDefault(); var was = form.was; closeForm(was ? '.st-app[data-n="' + String(was).replace(/"/g, '\\"') + '"]' : '[data-st="add"]'); }, true);
  ['storage', 'lowi:lang'].forEach(function (n) { root.addEventListener(n, function () { if (!el) return; if (n === 'lowi:lang') { var keep = wantOpen, host = el.parentNode; relang(); if (!el && keep) { mount(); if (host && host !== D.body) { el.setAttribute('data-w3emb', 'screen'); host.appendChild(el); } } } if (!form) paint(); }); });
  /* night minutes: when the app comes to the front, and once a minute while it stays there */
  D.addEventListener('visibilitychange', tick);
  root.setInterval(tick, 60000);
  tick();
})(typeof window !== 'undefined' ? window : globalThis);
