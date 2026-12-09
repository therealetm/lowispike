/* cycle-door.js (9 Dec 2026, Emmanuel: "the period tracker ... needs to be somewhere more visible, not hidden ... I don't want to add a
   bubble or remove a bubble ... In interval fasten, they can click on the interval fasten and just switch to period tracker, and then
   interval fasten is at the back ... for the girls, the interval fasting is at the back, you know, and for the guys, it's just interval
   fasting." And: "How do I have a Zyklus when I'm a man? ... That shouldn't be a thing for men.")
   The Period page: what the Home timer bubble opens when Period is in front, built like the Intermittent fasting page (fast-door.js,
   lowi-design.css .ld-* only): a switch at the top (Period | Intermittent fasting, one tap flips which page the bubble opens), one
   hero card with the cycle day, one-tap glass tiles for "When did your period start?", how she feels today, two stat tiles, calm meal
   ideas and the full cycle view (calendar, settings, delete) that already exists (cycle-world.js).
   - Who sees it: everyone except people who chose "man" in their profile (the same rule as My cycle, LowiCycleWorld.eligible). Men get
     fasting only: no switch, no Period page, no cycle anywhere (index.html LowiCycle.enabled is false for them since 9 Dec 2026).
   - Which page is in front: her own pick (localStorage lowi.timer.front = 'cycle' | 'fast'); without a pick, women who never used the
     fasting timer get Period first, everyone else fasting first.
   - The bubble shows which one is in front: spirit.js paintFast asks face() and draws a drop with the cycle day instead of the timer.
   No new store for cycle data, no server change, no XP: every save goes through LowiCycle (index.html) as My cycle does. Health data stays
   on the phone (cloud backup strips health; cycle sync stays the separate explicit switch in My cycle). Qualitative only: an estimate
   from her own dates, no fertility or contraception claim, no diagnosis.
   EN / DE / ES. API window.LowiCycleDoor = { open(), close(), isOpen(), paint(), front(), setFront(k), canUse(), face(), switchHTML(cur), flip(k) } */
(function (root) {
  'use strict';
  var W = root, D = W.document;
  var PREF = 'lowi.timer.front', FAST = 'lowi_fast_v1';
  var ALL = {
    en: { title: 'Period', sw: 'Which page this bubble opens', swC: 'Period', swF: 'Intermittent fasting', why: 'Know where you are in your cycle and how you feel.',
      dayL: 'Cycle day', day: 'Cycle day {d}', of: 'of {n}', next: 'Next period around {a} – {b}', late: '{n} days past the expected start', est: 'Only an estimate from the dates you logged.', irr: 'Your cycle looks irregular, so the window is wider.',
      none: 'No start logged yet', noneS: 'Tap the day your period started and the app counts along.', off: 'Track your period?', offS: 'See your cycle day and the next period. Private on this phone.', on: 'Yes, track it',
      startQ: 'When did your period start?', today: 'Today', yest: 'Yesterday', ago: 'days ago', start: 'start', other: 'Other day', otherS: 'pick a date',
      startAt: 'Period started {d}', saved: 'Saved: started {d}.', logged: 'started', feel: 'How do you feel today?', feelS: 'Tap everything that fits.',
      F: { good: 'Good', cramps: 'Cramps', strong: 'Strong pain', tired: 'Tired', bloat: 'Bloated', crave: 'Cravings', head: 'Headache', low: 'Low mood', anx: 'Anxious', skip: 'Nothing today' },
      cyc: 'days a cycle on average', per: 'days a period on average', meals: 'Calm meal ideas', mealsS: 'For any day. Not medical advice.',
      M: [['Protein first', 'Eggs, yogurt, fish, chicken or tofu as the base of each meal.'], ['Half the plate vegetables', 'Eat the salad or roasted veg first, then the rest.'], ['When cravings hit', 'Greek yogurt with berries and nuts instead of sweets.'], ['Warm and filling', 'A soup with lentils or beans keeps you full for long.'], ['Drink enough', 'Water or unsweetened tea instead of juice or soda.']],
      full: 'Calendar and settings', fullS: 'Every day, cycle length, sync and deleting your data',
      note: 'An estimate from your own dates, not medical advice and not birth control. If something worries you, talk to a doctor.',
      aria: 'Period: cycle day {d}. Next period around {a}.', aria0: 'Period tracker', ariaOff: 'Period tracker, not set up yet' },
    de: { title: 'Periode', sw: 'Welche Seite diese Blase öffnet', swC: 'Periode', swF: 'Intervallfasten', why: 'Wisse, wo du in deinem Zyklus bist und wie es dir geht.',
      dayL: 'Zyklustag', day: 'Zyklustag {d}', of: 'von {n}', next: 'Nächste Periode ungefähr {a} – {b}', late: '{n} Tage über dem erwarteten Start', est: 'Nur eine Schätzung aus deinen eingetragenen Tagen.', irr: 'Dein Zyklus wirkt unregelmäßig, das Fenster ist deshalb breiter.',
      none: 'Noch kein Start eingetragen', noneS: 'Tipp den Tag an, an dem deine Periode angefangen hat, dann rechnet die App mit.', off: 'Periode verfolgen?', offS: 'Sieh deinen Zyklustag und die nächste Periode. Privat auf diesem Handy.', on: 'Ja, verfolgen',
      startQ: 'Wann hat deine Periode angefangen?', today: 'Heute', yest: 'Gestern', ago: 'Tage her', start: 'Start', other: 'Anderer Tag', otherS: 'Datum wählen',
      startAt: 'Periode hat am {d} angefangen', saved: 'Gespeichert: Start am {d}.', logged: 'eingetragen', feel: 'Wie fühlst du dich heute?', feelS: 'Tipp alles an, was passt.',
      F: { good: 'Gut', cramps: 'Krämpfe', strong: 'Starke Schmerzen', tired: 'Müde', bloat: 'Aufgebläht', crave: 'Heißhunger', head: 'Kopfweh', low: 'Niedergeschlagen', anx: 'Unruhig', skip: 'Heute nichts' },
      cyc: 'Tage pro Zyklus im Schnitt', per: 'Tage pro Periode im Schnitt', meals: 'Ruhige Essensideen', mealsS: 'Für jeden Tag. Keine medizinische Empfehlung.',
      M: [['Eiweiß zuerst', 'Ei, Joghurt, Fisch, Hähnchen oder Tofu als Basis jeder Mahlzeit.'], ['Gemüse auf den halben Teller', 'Salat oder Ofengemüse zuerst essen, dann den Rest.'], ['Bei Heißhunger', 'Griechischer Joghurt mit Beeren und Nüssen statt Süßigkeiten.'], ['Warm und sättigend', 'Eine Suppe mit Linsen oder Bohnen hält lange satt.'], ['Genug trinken', 'Wasser oder ungesüßter Tee statt Saft oder Limo.']],
      full: 'Kalender und Einstellungen', fullS: 'Jeder Tag, Zykluslänge, Sync und Daten löschen',
      note: 'Eine Schätzung aus deinen eigenen Daten, keine medizinische Empfehlung und keine Verhütung. Wenn dir etwas Sorgen macht, sprich mit einer Ärztin oder einem Arzt.',
      aria: 'Periode: Zyklustag {d}. Nächste Periode ungefähr {a}.', aria0: 'Periodentracker', ariaOff: 'Periodentracker, noch nicht eingerichtet' },
    es: { title: 'Regla', sw: 'Qué página abre esta burbuja', swC: 'Regla', swF: 'Ayuno intermitente', why: 'Sabe en qué punto de tu ciclo estás y cómo te sientes.',
      dayL: 'Día del ciclo', day: 'Día {d} del ciclo', of: 'de {n}', next: 'Próxima regla hacia el {a} – {b}', late: '{n} días después del inicio esperado', est: 'Solo una estimación con las fechas que apuntaste.', irr: 'Tu ciclo parece irregular, por eso la ventana es más amplia.',
      none: 'Aún no hay inicio apuntado', noneS: 'Toca el día en que empezó tu regla y la app cuenta contigo.', off: '¿Seguir tu regla?', offS: 'Mira tu día del ciclo y la próxima regla. Privado en este móvil.', on: 'Sí, seguirla',
      startQ: '¿Cuándo empezó tu regla?', today: 'Hoy', yest: 'Ayer', ago: 'días antes', start: 'inicio', other: 'Otro día', otherS: 'elegir fecha',
      startAt: 'La regla empezó el {d}', saved: 'Guardado: empezó el {d}.', logged: 'apuntado', feel: '¿Cómo te sientes hoy?', feelS: 'Toca todo lo que encaje.',
      F: { good: 'Bien', cramps: 'Calambres', strong: 'Dolor fuerte', tired: 'Cansada', bloat: 'Hinchada', crave: 'Antojos', head: 'Dolor de cabeza', low: 'Desanimada', anx: 'Inquieta', skip: 'Nada hoy' },
      cyc: 'días por ciclo de media', per: 'días por regla de media', meals: 'Ideas de comida tranquilas', mealsS: 'Para cualquier día. No es consejo médico.',
      M: [['Primero proteína', 'Huevo, yogur, pescado, pollo o tofu como base de cada comida.'], ['Medio plato de verdura', 'Come primero la ensalada o la verdura asada, luego el resto.'], ['Cuando llegan los antojos', 'Yogur griego con frutos rojos y nueces en vez de dulces.'], ['Caliente y saciante', 'Una sopa de lentejas o alubias te sacia durante mucho rato.'], ['Bebe suficiente', 'Agua o té sin azúcar en vez de zumo o refresco.']],
      full: 'Calendario y ajustes', fullS: 'Cada día, duración del ciclo, sincronización y borrar tus datos',
      note: 'Una estimación con tus propias fechas, no es consejo médico ni sirve como anticonceptivo. Si algo te preocupa, habla con un médico.',
      aria: 'Regla: día {d} del ciclo. Próxima regla hacia el {a}.', aria0: 'Seguimiento de la regla', ariaOff: 'Seguimiento de la regla, aún sin configurar' }
  };
  function lang() {
    try { var l = String((W.LowiLang && W.LowiLang.get && W.LowiLang.get()) || W.localStorage.getItem('lowispike.lang') || (D && D.documentElement.lang) || 'en').slice(0, 2).toLowerCase(); return ALL[l] ? l : 'en'; } catch (e) { return 'en'; }
  }
  var L = 'en', T = ALL.en, LOC = 'en-GB';
  function relang() { L = lang(); T = ALL[L]; LOC = L === 'de' ? 'de-DE' : L === 'es' ? 'es-ES' : 'en-GB'; }
  /* a German date ends in a dot ("7. Dez."): never two dots at the end of a sentence */
  function f(k, o) { var s = T[k] == null ? ALL.en[k] : T[k]; if (o) { Object.keys(o).forEach(function (x) { s = String(s).split('{' + x + '}').join(o[x]); }); s = s.replace(/\.\./g, '.'); } return s; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function ico(n, c) { var X = W.LowiDesign; return X && X.icon ? X.icon(n, c) : ''; }
  var DROP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 3.2c3.3 4 5.6 7.2 5.6 10.3a5.6 5.6 0 0 1-11.2 0c0-3.1 2.3-6.3 5.6-10.3z"/><path d="M9.4 14.2a2.7 2.7 0 0 0 2.2 2.6"/></svg>';
  function p2(n) { return (n < 10 ? '0' : '') + n; }
  function keyOf(t) { var d = new Date(t); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); }
  function todayK() { return keyOf(Date.now()); }
  function agoK(n) { var d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - n); return keyOf(d); }
  function nice(k) { if (!k) return ''; try { var p = k.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString(LOC, { day: 'numeric', month: 'short' }); } catch (e) { return k; } }
  function daysBetween(a, b) { var x = a.split('-'), y = b.split('-'); return Math.round((Date.UTC(+y[0], +y[1] - 1, +y[2]) - Date.UTC(+x[0], +x[1] - 1, +x[2])) / 864e5); }

  /* ---------- who and which (pure: pass the state / store for node tests) ---------- */
  function state() { try { return W.LowiR2 && W.LowiR2.S ? W.LowiR2.S() : null; } catch (e) { return null; } }
  function genderOf(st) { return st && st.user ? String(st.user.gender || '') : ''; }
  /* everyone but "man" (the profile's Geschlecht); the same people My cycle is offered to */
  function canUse(st) { if (st === undefined) st = state(); if (!st || !st.user) return false; return genderOf(st) !== 'm'; }
  function fastUsed(fs) {
    if (fs === undefined) { try { fs = JSON.parse(W.localStorage.getItem(FAST) || '{}'); } catch (e) { fs = {}; }
      if (!fs || typeof fs !== 'object') fs = {}; }
    return !!(fs && ((Array.isArray(fs.hist) && fs.hist.length) || (!fs.off && +fs.last > 0)));
  }
  function readPref() { try { var v = W.localStorage.getItem(PREF); return v === 'cycle' || v === 'fast' ? v : ''; } catch (e) { return ''; } }
  /* 'cycle' or 'fast': her own pick; without one, women who never used the fasting timer get Period first */
  function front(st, pref, fs) {
    if (st === undefined) st = state();
    if (!canUse(st)) return 'fast';
    if (pref === undefined) pref = readPref();
    if (pref) return pref;
    return genderOf(st) === 'f' && !fastUsed(fs) ? 'cycle' : 'fast';
  }
  function setFront(k) {
    if (k !== 'cycle' && k !== 'fast') return false;
    if (k === 'cycle' && !canUse()) return false;
    try { W.localStorage.setItem(PREF, k); } catch (e) { }
    repaintBubble();
    return true;
  }
  function repaintBubble() {
    try { if (W.LowiSpirit && W.LowiSpirit.refresh) W.LowiSpirit.refresh(); } catch (e) { }
    try { if (W.LowiFast && W.LowiFast.refresh) W.LowiFast.refresh(); } catch (e) { }
  }

  /* ---------- cycle data (all through LowiCycle, index.html) ---------- */
  function C() { return W.LowiCycle || null; }
  function on() { try { return !!(C() && C().enabled && C().enabled()); } catch (e) { return false; } }
  function model() { try { return C() && C().model ? C().model() : null; } catch (e) { return null; } }
  function data() { try { return C() && C().data ? C().data() : null; } catch (e) { return null; } }

  /* the Home bubble's face while Period is in front: a drop and the cycle day (only numbers and symbols on a bubble) */
  function face() {
    relang();
    if (front() !== 'cycle') return null;
    var m = on() ? model() : null, has = !!(m && m.has && m.day);
    return {
      html: '<span class="o8-ico o8-ico-l cyd-drop">' + DROP + '</span><small>' + esc(f('swC')) + '</small><b>' + (has ? esc(m.day) : '') + '</b>',
      aria: !on() ? f('ariaOff') : has ? f('aria', { d: m.day, a: nice(m.from) }) : f('aria0'),
      fill: has ? Math.max(4, Math.min(100, Math.round(m.day / m.len * 100))) : 0
    };
  }
  /* the switch at the top of both pages; nothing for men, nothing in the PMOS Tracker app (?door=pmos is Period only) */
  function switchHTML(cur) {
    relang();
    if (!canUse() || (D && D.documentElement.getAttribute('data-door') === 'pmos')) return '';
    return '<div class="ld-seg cyd-seg" role="tablist" aria-label="' + esc(f('sw')) + '">' +
      [['cycle', f('swC')], ['fast', f('swF')]].map(function (x) {
        var sel = x[0] === cur;
        return '<button type="button" role="tab" data-cyc-front="' + x[0] + '" aria-selected="' + sel + '"' + (sel ? ' class="is-on"' : '') + '>' + esc(x[1]) + '</button>';
      }).join('') + '</div>';
  }
  /* one tap on the switch: that page comes to the front of the bubble and replaces this one in the same place (no second layer, so
     Back and Home still take one step: the timer bubble's door, door-live.js, sees one page open the whole time) */
  var fastApi = null;
  function flip(k) {
    var cur = isOpen() ? 'cycle' : 'fast';
    if (k === cur || !setFront(k)) return false;
    try { if (W.navigator && W.navigator.vibrate) W.navigator.vibrate(8); } catch (e) { }
    var hasX = !!(D && D.querySelector('#fstDoor .hb2-app-x, #cycDoor .hb2-app-x'));
    if (k === 'cycle') { open(); if (fastApi) fastApi.close(); } else { if (fastApi) fastApi.open(); close(); }
    if (hasX) addX(k === 'cycle' ? 'cycDoor' : 'fstDoor');
    return true;
  }
  /* the Home ring's close button (home-blooms-v2.js inApp) moves along with the page when it was there */
  function addX(id) {
    var tries = 0;
    (function go() {
      var box = D.getElementById(id); if (!box) { if (++tries < 30) setTimeout(go, 100); return; }
      if (box.querySelector('.hb2-app-x')) return;
      var x = D.createElement('button'); x.type = 'button'; x.className = 'ld-icon-btn hb2-app-x';
      x.setAttribute('aria-label', L === 'de' ? 'Zurück zur Welt' : L === 'es' ? 'Volver al mundo' : 'Back to the world');
      x.innerHTML = W.LowiDesign && W.LowiDesign.icon ? W.LowiDesign.icon('close') : '\u00d7';
      x.style.cssText = 'position:fixed;top:calc(env(safe-area-inset-top,0px) + 12px);right:14px;z-index:2147483001';
      x.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); if (id === 'cycDoor') close(); else if (fastApi) fastApi.close(); });
      box.appendChild(x);
    })();
  }
  /* The timer bubble's page is LowiFastDoor for everyone who opens it (Home ring, door-live.js, door-mode.js gap door, the tour). With
     Period in front its open() shows the Period page instead, isOpen() counts either page and close() closes both, so every caller and
     the one-step Back keep working without knowing about Period. Men: front() is always 'fast', nothing changes for them. */
  function wrapFast() {
    var F = W.LowiFastDoor;
    if (!F || F.__cyd || typeof F.open !== 'function') return !!(F && F.__cyd);
    fastApi = { open: F.open, close: F.close, isOpen: F.isOpen };
    F.open = function (opts) { if (front() === 'cycle') { if (fastApi.isOpen()) fastApi.close(); return open(); } return fastApi.open.call(F, opts); };
    F.isOpen = function () { return !!fastApi.isOpen.call(F) || isOpen(); };
    F.close = function () { close(); return fastApi.close.call(F); };
    F.__cyd = true;
    return true;
  }
  if (D) D.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('[data-cyc-front]') : null;
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    flip(b.getAttribute('data-cyc-front'));
  }, true);

  /* ---------- page ---------- */
  var el = null, col = null, wantOpen = false, loading = false, msg = '', pend = '';
  var CSS = '[data-ld-door="pmos"]{--ld-accent:#ff86b8;--ld-accent-2:#d9467f;--ld-accent-rgb:255,134,184;--ld-on-accent:#ffffff}' +
    '.ld-seg.cyd-seg{margin:0 0 var(--ld-s4)}.ld-seg.cyd-seg>button{min-height:44px}' +
    '#cycDoor .cyd-hero{display:flex;align-items:center;gap:var(--ld-s5)}' +
    '#cycDoor .cyd-ring{flex:none;position:relative;width:84px;height:84px;border-radius:50%;display:grid;place-items:center;' +
      'background:conic-gradient(var(--ld-accent) calc(var(--cyd-p,0) * 1%),rgba(255,255,255,.10) 0)}' +
    '#cycDoor .cyd-ring::before{content:"";position:absolute;inset:7px;border-radius:50%;background:rgba(40,8,28,.78);box-shadow:inset 0 1px 0 rgba(255,255,255,.14)}' +
    '#cycDoor .cyd-ring svg{position:relative;width:36px;height:36px;color:var(--ld-accent)}' +
    '#cycDoor .cyd-tx{flex:1 1 auto;min-width:0}#cycDoor .cyd-tx .ld-sub{margin:var(--ld-s1) 0 0}#cycDoor .cyd-tx .ld-progress{margin-top:var(--ld-s3)}' +
    '#cycDoor .cyd-tx .ld-cap{display:block;margin-top:var(--ld-s2)}#cycDoor .cyd-num small{font-size:20px;font-weight:var(--ld-w-semi);color:var(--ld-ink-2);margin-left:6px}' +
    '#cycDoor .cyd-why{margin:var(--ld-s3) var(--ld-s1) 0;font-size:var(--ld-fs-sub);color:var(--ld-ink-2);text-align:center}' +
    '#cycDoor .cyd-other{position:relative;overflow:hidden}#cycDoor .cyd-other input{position:absolute;inset:0;width:100%;height:100%;opacity:0;border:0;padding:0;margin:0;cursor:pointer;font-size:16px}' +
    '#cycDoor .cyd-msg{margin:var(--ld-s3) 0 0}#cycDoor .cyd-msg:empty{display:none}#cycDoor .cyd-go{margin-top:var(--ld-s3)}' +
    '#cycDoor .ld-list{margin-top:var(--ld-s3)}#cycDoor .ld-stats{margin-top:var(--ld-s2)}#cycDoor .ld-chips{margin-top:var(--ld-s2)}#cycDoor .cyd-meal b{display:block}' +
    '#cycDoor .cyd-w b{font-size:clamp(17px,5.4vw,24px);letter-spacing:-.01em;overflow-wrap:anywhere}#cycDoor .cyd-on{margin-top:var(--ld-s4)}html.cyd-open .cw-ov{z-index:2147483001!important}' +
    '#spFast .cyd-drop{display:block;color:#ff9cc6!important}#spFast .cyd-drop svg{width:100%;height:100%}';

  function ensureDesign(cb) {
    if (W.LowiDesign && D.querySelector('link[href*="lowi-design.css"]')) return cb();
    var v = ''; try { var s = D.querySelector('script[src*="cycle-door.js"]'); var mm = s && /[?&]v=([^&]+)/.exec(s.getAttribute('src')); v = mm ? '?v=' + mm[1] : ''; } catch (e) { }
    if (!D.querySelector('link[href*="lowi-design.css"]')) { var l = D.createElement('link'); l.rel = 'stylesheet'; l.href = 'lowi-design.css' + v; D.head.appendChild(l); }
    if (W.LowiDesign) return cb();
    if (loading) return; loading = true;
    var j = D.querySelector('script[src*="lowi-design.js"]');
    if (!j) { j = D.createElement('script'); j.src = 'lowi-design.js' + v; D.head.appendChild(j); }
    j.addEventListener('load', function () { loading = false; cb(); });
  }
  function css() { if (D && !D.getElementById('cycDoorCss')) { var s = D.createElement('style'); s.id = 'cycDoorCss'; s.textContent = CSS; D.head.appendChild(s); } }
  function mount() {
    if (el) return el;
    css();
    var sh = W.LowiDesign.shell({ door: 'pmos', title: f('title'), back: false, id: 'cycDoor' });
    el = sh.root; el.setAttribute('data-noi18n', ''); el.setAttribute('role', 'main'); el.setAttribute('data-xtp', 'off');
    col = sh.col;
    D.body.appendChild(el);
    D.documentElement.classList.add('cyd-open');
    el.addEventListener('click', onClick);
    el.addEventListener('change', onChange);
    return el;
  }
  function tile(attrs, big, small, cls) {
    return '<button type="button" class="ld-choice' + (cls ? ' ' + cls : '') + '" ' + attrs + '><b>' + esc(big) + '</b><small>' + esc(small) + '</small></button>';
  }
  function heroHTML(m) {
    if (!on()) return '<section class="ld-card ld-card--hero ld-card--rim"><div class="cyd-hero"><div class="cyd-ring" aria-hidden="true">' + DROP + '</div>' +
      '<div class="cyd-tx"><h2 class="ld-h2">' + esc(f('off')) + '</h2><p class="ld-sub">' + esc(f('offS')) + '</p></div></div>' +
      '<button type="button" class="ld-btn ld-btn--primary ld-btn--block ld-btn--lg cyd-on" data-cyd="on">' + esc(f('on')) + '</button></section>';
    var has = !!(m && m.has && m.day), pct = has ? Math.max(2, Math.min(100, Math.round(m.day / m.len * 100))) : 0;
    var body = has ? '<div class="ld-num cyd-num">' + esc(m.day) + '<small>' + esc(f('of', { n: m.len })) + '</small></div>' +
        '<p class="ld-sub">' + esc(m.lateBy ? f('late', { n: m.lateBy }) : f('next', { a: nice(m.from), b: nice(m.to) })) + '</p>' +
        '<div class="ld-progress" role="progressbar" aria-label="' + esc(f('day', { d: m.day })) + '" aria-valuemin="1" aria-valuemax="' + m.len + '" aria-valuenow="' + Math.min(m.day, m.len) + '"><i style="--ld-p:' + pct + '%"></i></div>' +
        '<span class="ld-cap">' + esc(f('est') + (m.irregular ? ' ' + f('irr') : '')) + '</span>'
      : '<div class="ld-num cyd-num">–</div><p class="ld-sub">' + esc(f('none')) + '</p><span class="ld-cap">' + esc(f('noneS')) + '</span>';
    return '<section class="ld-card ld-card--hero ld-card--rim cyd-hero" aria-live="polite"><div class="cyd-ring" style="--cyd-p:' + pct + '" aria-hidden="true">' + DROP + '</div>' +
      '<div class="cyd-tx">' + (has ? '<span class="ld-label" style="margin:0">' + esc(f('dayL')) + '</span>' : '') + body + '</div></section>';
  }
  function startHTML(m) {
    if (!on()) return '';
    var last = m && m.last, list = [[0, f('today'), f('start')], [1, f('yest'), f('start')], [2, '2', f('ago')], [3, '3', f('ago')]];
    return '<p class="ld-label" id="cydQ">' + esc(f('startQ')) + '</p><div class="ld-tiles" role="group" aria-labelledby="cydQ">' +
      list.map(function (c) {
        var k = agoK(c[0]), is = last === k;
        return tile('data-cyd="start" data-k="' + k + '" aria-pressed="' + is + '" aria-label="' + esc(f('startAt', { d: nice(k) })) + '"', c[1], is ? '✓ ' + f('logged') : c[2], (is ? 'is-on' : '') + (c[0] < 2 ? ' cyd-w' : ''));
      }).join('') +
      '<label class="ld-choice cyd-other"><b>' + ico('plus') + '</b><small>' + esc(f('other')) + '</small>' +
      '<input type="date" data-cyd="when" aria-label="' + esc(f('other')) + '" max="' + todayK() + '" min="' + agoK(120) + '" value="' + (pend || todayK()) + '"></label></div>' +
      (pend ? '<button type="button" class="ld-btn ld-btn--primary ld-btn--lg ld-btn--block cyd-go" data-cyd="startpend">' + esc(f('startAt', { d: nice(pend) })) + '</button>' : '') +
      '<p class="ld-cap cyd-msg" role="status">' + esc(msg) + '</p>';
  }
  function feelHTML() {
    var X = W.LowiCycleCare, c = data();
    if (!X || !c || !on()) return '';
    var day = (c.days || {})[todayK()] || {};
    var ids = ['good'].concat(X.FEELS.map(function (x) { return x.id; })).concat(['skip']);
    return '<p class="ld-label" id="cydF">' + esc(f('feel')) + '</p><div class="ld-chips" role="group" aria-labelledby="cydF">' +
      ids.map(function (id) { var o = false; try { o = !!X.feelOn(day, id); } catch (e) { }
        return '<button type="button" class="ld-chip' + (o ? ' is-on' : '') + '" aria-pressed="' + o + '" data-cyd="feel" data-v="' + id + '">' + esc((T.F[id]) || ALL.en.F[id] || id) + '</button>'; }).join('') + '</div>';
  }
  function statsHTML(m) {
    /* only from her own cycles (two starts or more), never the 28-day default shown as if it were hers */
    if (!on() || !m || !m.has || !m.lens || !m.lens.length) return '';
    var avg = Math.round(m.lens.reduce(function (a, b) { return a + b; }, 0) / m.lens.length);
    return '<div class="ld-stats"><div class="ld-stat"><b>' + esc(avg) + '</b><small>' + esc(f('cyc')) + '</small></div>' +
      '<div class="ld-stat"><b>' + esc(m.plen) + '</b><small>' + esc(f('per')) + '</small></div></div>';
  }
  function mealsHTML() {
    return '<p class="ld-label">' + esc(f('meals')) + '</p><div class="ld-list" style="margin-top:0">' +
      T.M.map(function (r) { return '<div class="ld-row cyd-meal" role="group"><span class="ld-row-tx"><b>' + esc(r[0]) + '</b><small>' + esc(r[1]) + '</small></span></div>'; }).join('') +
      '</div><p class="ld-cap">' + esc(f('mealsS')) + '</p>';
  }
  function fullHTML() {
    if (!W.LowiCycleWorld || !on()) return '';
    return '<div class="ld-list"><button type="button" class="ld-row" data-cyd="full"><span class="ld-row-ico">' + ico('settings') + '</span><span class="ld-row-tx"><b>' + esc(f('full')) + '</b><small>' + esc(f('fullS')) + '</small></span>' + ico('chev', 'ld-chev') + '</button></div>';
  }
  function paint() {
    if (!el || !col) return;
    relang();
    var ht = el.querySelector('.ld-head-title'); if (ht && ht.textContent !== f('title')) ht.textContent = f('title');
    var m = on() ? model() : null, keep = el.querySelector('.ld-main'), top = keep ? keep.scrollTop : 0;
    col.innerHTML = switchHTML('cycle') + heroHTML(m) + '<p class="cyd-why">' + esc(f('why')) + '</p>' + startHTML(m) + feelHTML() + statsHTML(m) +
      mealsHTML() + fullHTML() + '<p class="ld-note">' + esc(f('note')) + '</p>';
    if (keep) keep.scrollTop = top;
  }
  function save(k) {
    var Cy = C(); if (!Cy || !Cy.markStart || !k || k > todayK()) return;
    var m = model(), fix = !!(m && m.last && m.last !== k && Math.abs(daysBetween(m.last, k)) <= 7);
    if (Cy.markStart(k, fix) !== false) msg = f('saved', { d: nice(k) });
    pend = '';
    repaintBubble();
  }
  function onChange(e) {
    var i = e.target; if (!i || i.getAttribute('data-cyd') !== 'when') return;
    var v = String(i.value || ''); if (!/^\d{4}-\d\d-\d\d$/.test(v) || v > todayK()) return;
    pend = v; msg = ''; paint();
  }
  function onClick(e) {
    var b = e.target && e.target.closest ? e.target.closest('[data-cyd]') : null;
    if (!b || b.disabled) return;
    var k = b.getAttribute('data-cyd'), Cy = C();
    if (k === 'when') { try { if (b.showPicker) b.showPicker(); } catch (x) { } return; }
    try {
      if (k === 'on' && Cy && Cy.setShow) { var c0 = data(); if (c0) delete c0.na; Cy.setShow(true); repaintBubble(); }
      else if (k === 'start') save(b.getAttribute('data-k'));
      else if (k === 'startpend') save(pend);
      else if (k === 'feel') {
        var c = data(), X = W.LowiCycleCare; if (!c || !X || !Cy) return;
        c.days = c.days || {}; var t = todayK(), d = X.applyFeel(c.days[t], b.getAttribute('data-v'));
        if (Object.keys(d).length) c.days[t] = d; else delete c.days[t];
        Cy.save();
      } else if (k === 'full' && W.LowiCycleWorld) { W.LowiCycleWorld.open(); return; }
    } catch (x) { }
    try { if (W.navigator && W.navigator.vibrate) W.navigator.vibrate(8); } catch (x) { }
    paint();
  }
  /* My cycle (the full view) opens over this page; when it closes, show the fresh numbers */
  var cwWas = false;
  function isOpen() {
    var o = !!(el && D.body.contains(el));
    if (o && W.LowiCycleWorld && W.LowiCycleWorld.isOpen) { var w = !!W.LowiCycleWorld.isOpen(); if (cwWas && !w) paint(); cwWas = w; }
    return o || (wantOpen && loading);
  }
  function open() {
    relang();
    if (!canUse()) { if (W.LowiFastDoor && W.LowiFastDoor.open) return W.LowiFastDoor.open(); return false; }
    wantOpen = true; msg = ''; pend = '';
    if (el) { paint(); return true; }
    ensureDesign(function () { if (!wantOpen || el || !W.LowiDesign) return; mount(); paint(); });
    return true;
  }
  function close() { wantOpen = false; if (el) { el.remove(); el = null; col = null; } if (D) D.documentElement.classList.remove('cyd-open'); return true; }
  if (D) {
    css(); W.addEventListener('storage', function (e) { if (e && e.key === PREF) repaintBubble(); });
    if (!wrapFast()) { D.addEventListener('DOMContentLoaded', wrapFast); W.addEventListener('load', wrapFast); }
  }
  var api = { open: open, close: close, isOpen: isOpen, paint: paint, front: front, setFront: setFront, canUse: canUse, face: face, switchHTML: switchHTML, flip: flip,
    _all: ALL, _fastUsed: fastUsed, PREF: PREF };
  relang();
  if (typeof module === 'object' && module.exports) module.exports = api; else root.LowiCycleDoor = api;
})(typeof window !== 'undefined' ? window : globalThis);
