/* meal-day.js (9 Dec 2026). "My day": enter a whole day of meals in one go, in the evening, without a photo.
   A user of 80 has no phone with her during the day. She enters everything once, at night, and cannot take photos of meals
   that are already eaten. For her the way in has to be obvious and the time has to be one big tap.
   One full page (lowi-design shell, no sheet):
   - Today / Yesterday at the top.
   - "What did you eat?" one big field. "When?" four big tiles with their clock time (Breakfast 08:00, Lunch 12:30,
     Afternoon 15:30, Dinner 19:00) and "Exact time" (the phone's own time wheel). Times that have not come yet are dimmed.
     The next free time of day is picked already, so a day is: type, Save, type, Save.
   - Save keeps the page open, says "Saved: ... 08:00" and lists the day in the order it was eaten.
   - A tap on an entry changes its name or time, or deletes it.
   - Under the form, the Gap: eating never moves it by itself (28 Oct decoupling), so the page says what one tap does with the
     entered times: "Start Gap at 19:00" (none running), or "Update my Gap" (it still runs from last night although she ate since:
     it ends at her first meal after that start and starts again at her last meal). gapPlan is pure and tested.
   No new store: it logs through LowiVitalsBridge.logMeal with the picked time (LowiMealCtx 'when', the same way Log meal does),
   changes through .editMeal({anyDay}) and deletes through .deleteMeal, so XP rules, the meal cap, Gap, day lists and sync are the
   same story. Opens from Log meal ("Enter my whole day", any element with data-md-open) and LowiMealDay.open().
   Pure helpers (slots, pickDefault, atFor, dayLogs, parse) are tested in tests/meal-day.test.cjs. EN / DE / ES. */
(function (root) {
  'use strict';
  var W = root, D = W.document, MIN = 60000, DAY = 864e5;
  var SLOTS = [['breakfast', 8, 0], ['lunch', 12, 30], ['afternoon', 15, 30], ['dinner', 19, 0]];
  var ALL = {
    en: { title: 'My day', today: 'Today', yesterday: 'Yesterday', what: 'What did you eat?', ph: 'e.g. bread with cheese', when: 'When?',
      breakfast: 'Breakfast', lunch: 'Lunch', afternoon: 'Afternoon', dinner: 'Dinner', exact: 'Exact time', exactS: 'Pick the time', time: 'Time',
      save: 'Save meal', saved: 'Saved: {m}, {t}', changed: 'Changed: {m}, {t}', deleted: 'Deleted: {m}', needWhat: 'Type what you ate first.', needWhen: 'Pick when you ate.',
      future: 'That time has not come yet. Pick an earlier time.', dup: 'Already in your list: {m}, {t}', fail: 'That did not save. Please try again.',
      listT: 'Entered for today', listY: 'Entered for yesterday', noneT: 'Nothing entered for today yet.', noneY: 'Nothing entered for yesterday yet.', noneS: 'Type a meal below and tap Save meal.',
      add: 'Add a meal', edit: 'Change this meal', saveEdit: 'Save changes', del: 'Delete this meal', delSure: 'Tap again to delete', cancel: 'Back to adding',
      last: 'Last meal: {t}', gapH: 'Intermittent fasting', gapStart: 'Start my fast at {t}', gapStartS: 'Your fast counts the hours from your last meal.', gapOk: 'Your fast counts from {t}.', gapRun: 'Your fast runs since {s}. You ate at {f}.', gapUpd: 'Update my fast', gapUpdS: 'It ends at {f} and starts again at {l}.', gapDone: 'Fast ended at {f}: {h} h. New fast from {l}.', gapGo: 'Fast started at {t}.', back: 'Back', open: 'Enter my whole day', openS: 'Several meals, no photo needed', tapEdit: 'Change {m}, {t}', yest: 'yesterday, {t}' },
    de: { title: 'Mein Tag', today: 'Heute', yesterday: 'Gestern', what: 'Was hast du gegessen?', ph: 'z. B. Brot mit Käse', when: 'Wann?',
      breakfast: 'Frühstück', lunch: 'Mittag', afternoon: 'Nachmittag', dinner: 'Abendessen', exact: 'Genaue Uhrzeit', exactS: 'Uhrzeit wählen', time: 'Uhrzeit',
      save: 'Mahlzeit speichern', saved: 'Gespeichert: {m}, {t}', changed: 'Geändert: {m}, {t}', deleted: 'Gelöscht: {m}', needWhat: 'Tippe zuerst, was du gegessen hast.', needWhen: 'Wähle, wann du gegessen hast.',
      future: 'Diese Zeit ist noch nicht vorbei. Wähle eine frühere Zeit.', dup: 'Steht schon in deiner Liste: {m}, {t}', fail: 'Das wurde nicht gespeichert. Bitte versuch es noch einmal.',
      listT: 'Heute eingetragen', listY: 'Gestern eingetragen', noneT: 'Für heute ist noch nichts eingetragen.', noneY: 'Für gestern ist noch nichts eingetragen.', noneS: 'Tippe unten eine Mahlzeit ein und dann auf Mahlzeit speichern.',
      add: 'Mahlzeit eintragen', edit: 'Diese Mahlzeit ändern', saveEdit: 'Änderung speichern', del: 'Diese Mahlzeit löschen', delSure: 'Zum Löschen noch einmal tippen', cancel: 'Zurück zum Eintragen',
      last: 'Letzte Mahlzeit: {t}', gapH: 'Intervallfasten', gapStart: 'Fasten ab {t} starten', gapStartS: 'Dein Fasten zählt die Stunden ab deiner letzten Mahlzeit.', gapOk: 'Dein Fasten zählt ab {t}.', gapRun: 'Dein Fasten läuft seit {s}. Du hast um {f} gegessen.', gapUpd: 'Mein Fasten anpassen', gapUpdS: 'Endet um {f}, startet neu um {l}.', gapDone: 'Fasten um {f} beendet: {h} Std. Neues Fasten ab {l}.', gapGo: 'Fasten ab {t} gestartet.', back: 'Zurück', open: 'Meinen ganzen Tag eintragen', openS: 'Mehrere Mahlzeiten, ohne Foto', tapEdit: '{m}, {t} ändern', yest: 'gestern, {t}' },
    es: { title: 'Mi día', today: 'Hoy', yesterday: 'Ayer', what: '¿Qué comiste?', ph: 'p. ej. pan con queso', when: '¿Cuándo?',
      breakfast: 'Desayuno', lunch: 'Almuerzo', afternoon: 'Tarde', dinner: 'Cena', exact: 'Hora exacta', exactS: 'Elige la hora', time: 'Hora',
      save: 'Guardar comida', saved: 'Guardado: {m}, {t}', changed: 'Cambiado: {m}, {t}', deleted: 'Borrado: {m}', needWhat: 'Primero escribe qué comiste.', needWhen: 'Elige cuándo comiste.',
      future: 'Esa hora aún no ha llegado. Elige una hora anterior.', dup: 'Ya está en tu lista: {m}, {t}', fail: 'No se guardó. Inténtalo otra vez.',
      listT: 'Anotado hoy', listY: 'Anotado ayer', noneT: 'Aún no hay nada anotado para hoy.', noneY: 'Aún no hay nada anotado para ayer.', noneS: 'Escribe una comida abajo y toca Guardar comida.',
      add: 'Añadir una comida', edit: 'Cambiar esta comida', saveEdit: 'Guardar cambios', del: 'Borrar esta comida', delSure: 'Toca otra vez para borrar', cancel: 'Volver a añadir',
      last: 'Última comida: {t}', gapH: 'Ayuno intermitente', gapStart: 'Empezar mi ayuno a las {t}', gapStartS: 'Tu ayuno cuenta las horas desde tu última comida.', gapOk: 'Tu ayuno cuenta desde las {t}.', gapRun: 'Tu ayuno corre desde las {s}. Comiste a las {f}.', gapUpd: 'Ajustar mi ayuno', gapUpdS: 'Termina a las {f} y empieza de nuevo a las {l}.', gapDone: 'Ayuno terminado a las {f}: {h} h. Nuevo ayuno desde las {l}.', gapGo: 'Ayuno iniciado a las {t}.', back: 'Atrás', open: 'Anotar todo mi día', openS: 'Varias comidas, sin foto', tapEdit: 'Cambiar {m}, {t}', yest: 'ayer, {t}' }
  };
  function lang() { try { var l = (W.LowiLang && W.LowiLang.get && W.LowiLang.get()) || (D && D.documentElement.lang) || 'en'; l = String(l).slice(0, 2).toLowerCase(); return ALL[l] ? l : 'en'; } catch (e) { return 'en'; } }
  function fill(s, v) { Object.keys(v || {}).forEach(function (k) { s = s.split('{' + k + '}').join(v[k]); }); return s; }
  function p2(n) { return (n < 10 ? '0' : '') + n; }
  function hm(t) { var d = new Date(+t); return p2(d.getHours()) + ':' + p2(d.getMinutes()); }
  function dayKey(t) { var d = new Date(+t); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* ---------- pure ---------- */
  /* the moment `h:m` on the day `back` days before `now` (0 = today, 1 = yesterday) */
  function atFor(now, back, h, m) { var d = new Date(+now); d.setDate(d.getDate() - (back || 0)); d.setHours(h, m, 0, 0); return d.getTime(); }
  /* the four times of day for that day: {k, at, time, future} */
  function slots(now, back) { return SLOTS.map(function (s) { var at = atFor(now, back, s[1], s[2]); return { k: s[0], at: at, time: hm(at), future: at > +now }; }); }
  /* "HH:MM" on that day -> {at} or {err: 'invalid' | 'future'} */
  function parse(now, back, hhmm) {
    var m = /^(\d{1,2}):(\d{2})/.exec(String(hhmm || '')); if (!m || +m[1] > 23 || +m[2] > 59) return { err: 'invalid' };
    var at = atFor(now, back, +m[1], +m[2]); return at > +now + MIN ? { err: 'future' } : { at: Math.min(at, +now) };
  }
  /* that day's meals in the order they were eaten */
  function dayLogs(logs, now, back) {
    var k = dayKey(atFor(now, back, 12, 0));
    return (logs || []).filter(function (l) { return l && (l.t || l.n) && +l.ts && dayKey(+l.ts) === k; }).sort(function (a, b) { return (+a.ts || 0) - (+b.ts || 0); });
  }
  /* which time of day is picked before she taps anything: the first one that has passed and lies after the day's last entry */
  function pickDefault(now, back, logs) {
    var list = dayLogs(logs, now, back), lastTs = list.length ? +list[list.length - 1].ts : 0;
    var free = slots(now, back).filter(function (s) { return !s.future && s.at > lastTs + 30 * MIN; });
    return free.length ? free[0].k : (list.length || !slots(now, back).some(function (s) { return !s.future; }) ? 'exact' : '');
  }
  function lastMeal(logs, now) { var b = null; (logs || []).forEach(function (l) { if (l && +l.ts && +l.ts <= +now + MIN && (!b || +l.ts > +b.ts)) b = l; }); return b; }

  /* the Gap after the entered meals (today and yesterday). Since 28 Oct eating never moves the Gap by itself; this only says what
     one tap on this page would do. start = the running Gap's start (0 = none).
     {k:'start', t: last meal}             no Gap running: start it at the last meal
     {k:'ok', t: start}                    it already counts from the last meal, or every meal was before it started
     {k:'end', s, f: first meal after the start, l: last meal}   it still runs from before meals that came later: end it at the
                                           first of them and start again at the last one */
  function gapPlan(logs, now, start) {
    var list = dayLogs(logs, now, 1).concat(dayLogs(logs, now, 0)).filter(function (l) { return +l.ts <= +now + MIN; });
    if (!list.length) return null;
    var last = +list[list.length - 1].ts;
    if (!(+start > 0)) return { k: 'start', t: last };
    if (Math.abs(+start - last) < MIN) return { k: 'ok', t: +start };
    var after = list.filter(function (l) { return +l.ts > +start + MIN; });
    return after.length ? { k: 'end', s: +start, f: +after[0].ts, l: last } : { k: 'ok', t: +start };
  }

  var core = { gapPlan: gapPlan, SLOTS: SLOTS, ALL: ALL, atFor: atFor, slots: slots, parse: parse, dayLogs: dayLogs, pickDefault: pickDefault, lastMeal: lastMeal, hm: hm, dayKey: dayKey, fill: fill };
  if (typeof module === 'object' && module.exports) { module.exports = core; if (!D) return; }
  if (!D) return;

  /* ---------- the page ---------- */
  var el = null, col = null, T = ALL.en, L = 'en';
  var st = { back: 0, pick: '', exact: '', edit: '', say: '', bad: false, sure: false, draft: '' };
  var CSS = '#mdPage{z-index:calc(var(--ld-z-shell, 900) + 2)}' +
    '#mdPage .md-seg{margin-bottom:var(--ld-s4)}#mdPage .md-seg>button{min-height:48px;font-size:17px;font-weight:var(--ld-w-semi)}' +
    '#mdPage .md-q{display:block;margin:var(--ld-s4) 0 var(--ld-s2);font-size:19px;line-height:1.25;font-weight:var(--ld-w-bold)}#mdPage .md-q:first-child,#mdPage .md-say+.md-q{margin-top:0}' +
    '#mdPage .md-in{min-height:58px;font-size:19px}' +
    '#mdPage .md-grid{display:grid;grid-template-columns:1fr 1fr;gap:var(--ld-s2)}' +
    '#mdPage .md-grid .ld-choice{min-height:76px;align-items:flex-start;padding:var(--ld-s3) var(--ld-s4);text-align:left;font-size:18px;font-weight:var(--ld-w-bold)}' +
    '#mdPage .md-grid .ld-choice small{font-size:17px;font-weight:var(--ld-w-semi);color:var(--ld-ink-2);font-variant-numeric:tabular-nums}' +
    '#mdPage .md-grid .ld-choice[aria-pressed=true]{border-color:rgba(var(--ld-accent-rgb),.8);background:rgba(var(--ld-accent-rgb),.24);box-shadow:inset 0 1px 0 rgba(255,255,255,.18)}' +
    '#mdPage .md-grid .ld-choice[aria-pressed=true] b::after{content:" \\2713"}' +
    '#mdPage .md-grid .ld-choice[disabled]{opacity:.38;pointer-events:none}' +
    '#mdPage .md-grid .md-wide{grid-column:1 / -1;flex-direction:row;align-items:center;justify-content:space-between;min-height:64px}' +
    '#mdPage .md-time{display:flex;align-items:center;gap:var(--ld-s3);margin-top:var(--ld-s2)}#mdPage .md-time[hidden]{display:none}' +
    '#mdPage .md-time span{font-size:17px;font-weight:var(--ld-w-semi)}#mdPage .md-time input{flex:1 1 auto;min-width:0;min-height:58px;font-size:22px;font-weight:var(--ld-w-semi);font-variant-numeric:tabular-nums}' +
    '#mdPage .md-save{margin-top:var(--ld-s4)}' +
    '#mdPage .md-say{margin:0 0 var(--ld-s3);padding:var(--ld-s3) var(--ld-s4);border-radius:var(--ld-r-sm);font-size:17px;line-height:1.3;font-weight:var(--ld-w-semi);background:rgba(120,230,150,.16);border:1.5px solid rgba(120,230,150,.5)}' +
    '#mdPage .md-say.bad{background:rgba(255,150,120,.14);border-color:rgba(255,150,120,.55)}#mdPage .md-say[hidden]{display:none}' +
    '#mdPage .md-row{min-height:60px;color:inherit;font:inherit;text-align:left}#mdPage .md-row time{flex:none;min-width:58px;font-size:19px;font-weight:var(--ld-w-bold);font-variant-numeric:tabular-nums;color:var(--ld-accent)}' +
    '#mdPage .md-row b{font-size:17px;overflow-wrap:anywhere}#mdPage .md-row.is-on{background:rgba(var(--ld-accent-rgb),.18)}' +
    '#mdPage .md-acts{display:grid;gap:var(--ld-s2);margin-top:var(--ld-s3)}' +
    '#mdPage .md-last{margin-top:var(--ld-s4)}@media (max-width:350px){#mdPage .md-grid .ld-choice{padding:var(--ld-s3)}#mdPage .md-grid .ld-choice b{font-size:17px}}#mdPage .md-last b{display:block;font-size:18px}#mdPage .md-last small{display:block;margin-top:var(--ld-s1);color:var(--ld-ink-2);font-size:15px}#mdPage .md-last .ld-btn{margin-top:var(--ld-s3)}';

  function bridge() { var B = W.LowiVitalsBridge; return B && typeof B.logMeal === 'function' && typeof B.state === 'function' ? B : null; }
  function logs() { var B = bridge(), S = B && B.state(); return (S && S.logs) || []; }
  function label(t) { return dayKey(t) === dayKey(Date.now()) ? hm(t) : dayKey(t) === dayKey(Date.now() - DAY) ? fill(T.yest, { t: hm(t) }) : new Date(+t).toLocaleDateString(L === 'de' ? 'de-DE' : L === 'es' ? 'es-ES' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) + ', ' + hm(t); }
  function logId(l) { return String(l.id || l.eventId || l.ts); }
  function find(id) { return logs().filter(function (l) { return l && logId(l) === String(id); })[0] || null; }
  function uid() { try { if (W.crypto && W.crypto.randomUUID) return W.crypto.randomUUID(); } catch (e) { } return 'md-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }

  function ensureDesign(cb) {
    if (W.LowiDesign && D.querySelector('link[href*="lowi-design.css"]')) return cb();
    var v = ''; try { var s = D.querySelector('script[src*="meal-day.js"]'), m = s && /[?&]v=([^&]+)/.exec(s.getAttribute('src')); v = m ? '?v=' + m[1] : ''; } catch (e) { }
    if (!D.querySelector('link[href*="lowi-design.css"]')) { var l = D.createElement('link'); l.rel = 'stylesheet'; l.href = 'lowi-design.css' + v; D.head.appendChild(l); }
    if (W.LowiDesign) return cb();
    var j = D.querySelector('script[src*="lowi-design.js"]');
    if (!j) { j = D.createElement('script'); j.src = 'lowi-design.js' + v; D.head.appendChild(j); }
    j.addEventListener('load', function () { cb(); });
  }
  function mount() {
    if (el) return;
    if (!D.getElementById('mdPageCss')) { var s = D.createElement('style'); s.id = 'mdPageCss'; s.textContent = CSS; D.head.appendChild(s); }
    var sh = W.LowiDesign.shell({ door: 'kitchen', id: 'mdPage', title: T.title, backLabel: T.back, back: function () { close(); } });
    el = sh.root; col = sh.col; el.setAttribute('data-noi18n', ''); el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', T.title);
    D.body.appendChild(el);
    el.addEventListener('click', onClick);
    el.addEventListener('submit', function (e) { e.preventDefault(); save(); });
    el.addEventListener('input', function (e) { var t = e.target; if (t && t.id === 'mdWhat') st.draft = t.value; if (t && t.id === 'mdTime') { st.exact = t.value; st.pick = 'exact'; } });
    el.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
    /* 9 Dec 2026 (LS-NO-POPUPS-2): a page the phone's Back can find (back-swipe.js sends Escape to the top aria-modal layer); before,
       Escape with the focus outside the page did nothing and the phone's Back left the app */
    el.setAttribute('aria-modal', 'true');
    if (!mount.keyed) { mount.keyed = 1; D.addEventListener('keydown', function (e) {
      if (!el || e.key !== 'Escape' || e.defaultPrevented) return;
      try { var B = W.LowiBackSwipe, top = B && B.topLayer ? B.topLayer() : null; if (top && top !== el && !el.contains(top)) return; } catch (x) { }
      e.preventDefault(); close(); }); }
  }
  function say(txt, bad) { st.say = txt || ''; st.bad = !!bad; var p = el && el.querySelector('.md-say'); if (p) { p.textContent = st.say; p.hidden = !st.say; p.classList.toggle('bad', st.bad); } }
  function paint(keepFocus) {
    if (!el) return;
    var now = Date.now(), list = dayLogs(logs(), now, st.back), sl = slots(now, st.back), ed = st.edit ? find(st.edit) : null;
    if (st.edit && !ed) st.edit = '';
    if (!st.pick) st.pick = ed ? '' : pickDefault(now, st.back, logs());
    if (ed && !st.pick) { var hit = sl.filter(function (s) { return Math.abs(s.at - +ed.ts) < MIN; })[0]; st.pick = hit ? hit.k : 'exact'; if (!hit) st.exact = hm(+ed.ts); }
    if (st.pick === 'exact' && !st.exact) st.exact = hm(st.back ? atFor(now, st.back, 12, 0) : now);
    var seg = '<div class="ld-seg md-seg" role="tablist">' + [0, 1].map(function (b) { return '<button type="button" role="tab" data-md="day" data-b="' + b + '" aria-selected="' + (st.back === b) + '">' + esc(b ? T.yesterday : T.today) + '</button>'; }).join('') + '</div>';
    var rows = list.length ? '<div class="ld-list">' + list.map(function (l) {
      var id = logId(l), on = id === st.edit;
      return '<button type="button" class="ld-row md-row' + (on ? ' is-on' : '') + '" data-md="row" data-id="' + esc(id) + '" aria-pressed="' + on + '" aria-label="' + esc(fill(T.tapEdit, { m: l.t || l.n, t: hm(l.ts) })) + '"><time>' + esc(hm(l.ts)) + '</time><span class="ld-row-tx"><b>' + esc(l.t || l.n) + '</b></span>' + (W.LowiDesign.icon('chev', 'ld-chev') || '') + '</button>';
    }).join('') + '</div>' : '<div class="ld-card ld-card--flat ld-empty"><b>' + esc(st.back ? T.noneY : T.noneT) + '</b>' + esc(T.noneS) + '</div>';
    var tiles = sl.map(function (s) { return '<button type="button" class="ld-choice" data-md="slot" data-k="' + s.k + '" aria-pressed="' + (st.pick === s.k) + '"' + (s.future ? ' disabled aria-disabled="true"' : '') + '><b>' + esc(T[s.k]) + '</b><small>' + esc(s.time) + '</small></button>'; }).join('') +
      '<button type="button" class="ld-choice md-wide" data-md="slot" data-k="exact" aria-pressed="' + (st.pick === 'exact') + '" aria-expanded="' + (st.pick === 'exact') + '"><b>' + esc(T.exact) + '</b><small>' + esc(st.pick === 'exact' && st.exact ? st.exact : T.exactS) + '</small></button>';
    var lm = lastMeal(logs(), now);
    col.innerHTML = seg +
      '<p class="ld-label">' + esc(st.back ? T.listY : T.listT) + '</p>' + rows +
      '<p class="ld-label">' + esc(ed ? T.edit : T.add) + '</p>' +
      '<form class="ld-card md-form" novalidate>' +
      '<p class="md-say' + (st.bad ? ' bad' : '') + '" role="status" aria-live="polite"' + (st.say ? '' : ' hidden') + '>' + esc(st.say) + '</p>' +
      '<label class="md-q" for="mdWhat">' + esc(T.what) + '</label>' +
      '<input id="mdWhat" class="ld-field md-in" name="what" maxlength="100" autocomplete="off" autocapitalize="sentences" enterkeyhint="done" data-mic="1" placeholder="' + esc(T.ph) + '" value="' + esc(ed ? (st.draft || ed.t || ed.n || '') : st.draft) + '">' +
      '<span class="md-q" id="mdWhenQ">' + esc(T.when) + '</span>' +
      '<div class="md-grid" role="group" aria-labelledby="mdWhenQ">' + tiles + '</div>' +
      '<label class="md-time"' + (st.pick === 'exact' ? '' : ' hidden') + '><span>' + esc(T.time) + '</span><input id="mdTime" class="ld-field" type="time" step="60" value="' + esc(st.exact) + '"></label>' +
      '<div class="md-acts"><button type="submit" class="ld-btn ld-btn--primary ld-btn--lg ld-btn--block md-save">' + esc(ed ? T.saveEdit : T.save) + '</button>' +
      (ed ? '<button type="button" class="ld-btn ld-btn--danger ld-btn--block" data-md="del">' + esc(st.sure ? T.delSure : T.del) + '</button><button type="button" class="ld-btn ld-btn--glass ld-btn--block" data-md="cancel">' + esc(T.cancel) + '</button>' : '') + '</div>' +
      '</form>' +
      gapHTML(now, lm);
    try { if (W.LowiMic && W.LowiMic.scan) W.LowiMic.scan(el); } catch (e) { }
    if (keepFocus) { var i = el.querySelector('#mdWhat'); if (i) try { i.focus({ preventScroll: true }); } catch (e) { } }
  }
  /* the Gap card under the form (the fasting timer, LowiFastStop): one explicit tap, like the Gap bubble's Last meal */
  function fast() { var F = W.LowiFastStop; return F && typeof F.startOf === 'function' && typeof F.firstMeal === 'function' && typeof F.end === 'function' ? F : null; }
  function gapNow(now) { var F = fast(); if (!F) return null; var s = 0; try { s = +F.startOf() || 0; } catch (e) { return null; } return gapPlan(logs(), now, s); }
  function gapHTML(now, lm) {
    var g = gapNow(now);
    if (!g) return lm ? '<div class="ld-card ld-card--flat md-last"><b>' + esc(fill(T.last, { t: label(+lm.ts) })) + '</b></div>' : '';
    var body = g.k === 'ok' ? '<b>' + esc(fill(T.gapOk, { t: label(g.t) })) + '</b>' :
      g.k === 'start' ? '<b>' + esc(fill(T.last, { t: label(g.t) })) + '</b><small>' + esc(T.gapStartS) + '</small><button type="button" class="ld-btn ld-btn--glass ld-btn--block" data-md="gap">' + esc(fill(T.gapStart, { t: hm(g.t) })) + '</button>' :
      '<b>' + esc(fill(T.gapRun, { s: label(g.s), f: label(g.f) })) + '</b><small>' + esc(fill(T.gapUpdS, { f: hm(g.f), l: hm(g.l) })) + '</small><button type="button" class="ld-btn ld-btn--glass ld-btn--block" data-md="gap">' + esc(T.gapUpd) + '</button>';
    return '<p class="ld-label">' + esc(T.gapH) + '</p><div class="ld-card ld-card--flat md-last" data-md-gap="' + g.k + '">' + body + '</div>';
  }
  function gapTap() {
    var F = fast(), now = Date.now(), g = gapNow(now); if (!F || !g || g.k === 'ok') return;
    try {
      if (g.k === 'start') { if (F.firstMeal(g.t) === false) { say(T.fail, true); return; } say(fill(T.gapGo, { t: label(+F.startOf() || g.t) })); }
      else {
        var r = F.end(g.f, { keep: true, quiet: true, reward: false });
        if (!r || r.err) { say(T.fail, true); return; }
        if (g.l > g.f + MIN) F.firstMeal(g.l); else F.firstMeal(g.f);
        say(fill(T.gapDone, { f: hm(g.f), h: Math.floor(Math.max(0, (g.f - g.s) / 36e5)), l: hm(+F.startOf() || g.l) }));
      }
    } catch (e) { say(T.fail, true); return; }
    try { if (W.LowiFast && W.LowiFast.refresh) W.LowiFast.refresh(); } catch (e) { }
    paint();
  }
  /* the time that is picked right now: {at} or {err} */
  function picked() {
    var now = Date.now();
    if (!st.pick) return { err: 'needWhen' };
    if (st.pick === 'exact') { var t = el.querySelector('#mdTime'); var r = parse(now, st.back, (t && t.value) || st.exact); return r.err === 'invalid' ? { err: 'needWhen' } : r; }
    var s = slots(now, st.back).filter(function (x) { return x.k === st.pick; })[0];
    return !s ? { err: 'needWhen' } : s.future ? { err: 'future' } : { at: s.at };
  }
  function save() {
    var B = bridge(); if (!B || !el) return;
    var inp = el.querySelector('#mdWhat'), what = String((inp && inp.value) || '').trim();
    if (!what) { say(T.needWhat, true); if (inp) inp.focus(); return; }
    var p = picked(); if (p.err) { say(T[p.err] || T.needWhen, true); return; }
    var r = null, ed = st.edit ? find(st.edit) : null;
    if (ed) {
      try { r = B.editMeal({ id: ed.id || ed.eventId || String(ed.ts), t: what, ts: p.at, anyDay: true }); } catch (e) { r = null; }
      if (!r || !r.log) { say(T.fail, true); return; }
      st.edit = ''; st.draft = ''; st.pick = ''; st.exact = ''; st.sure = false;
      say(fill(T.changed, { m: r.log.t || what, t: label(+r.log.ts) })); paint(); return;
    }
    /* the picked time travels the way Log meal sends it: logMeal reads LowiMealCtx 'when' once and puts the meal on that day */
    var keep = W.LowiMealCtx;
    try { W.LowiMealCtx = { from: 'when', ateAt: p.at, at: Date.now() }; r = B.logMeal({ id: uid(), t: what, slot: 'meal', via: 'day' }); } catch (e) { r = null; }
    try { if (W.LowiMealCtx && W.LowiMealCtx.from === 'when' && W.LowiMealCtx.ateAt === p.at) W.LowiMealCtx = keep && keep.from === 'gap' ? keep : null; } catch (e) { }
    if (r && r.dup) { var tw = r.twin || r.log; say(fill(T.dup, { m: (tw && (tw.t || tw.n)) || what, t: tw && +tw.ts ? label(+tw.ts) : '' }), true); return; }
    if (!r || !r.log) { say(T.fail, true); return; }
    st.draft = ''; st.pick = ''; st.exact = '';
    say(fill(T.saved, { m: r.log.t || what, t: label(+r.log.ts) })); paint(true);
    try { var sp = el.querySelector('.md-say'); if (sp && sp.scrollIntoView) sp.scrollIntoView({ block: 'center' }); } catch (e) { }
  }
  function onClick(e) {
    var b = e.target && e.target.closest ? e.target.closest('[data-md]') : null; if (!b || !el.contains(b) || b.disabled) return;
    var a = b.getAttribute('data-md');
    if (a === 'day') { st.back = +b.getAttribute('data-b') ? 1 : 0; st.pick = ''; st.exact = ''; st.edit = ''; st.sure = false; say(''); paint(); return; }
    if (a === 'slot') {
      st.pick = b.getAttribute('data-k'); st.sure = false; if (st.bad) say('');
      paint();
      if (st.pick === 'exact') { var t = el.querySelector('#mdTime'); if (t) try { t.focus({ preventScroll: true }); if (t.showPicker && W.matchMedia && W.matchMedia('(pointer: fine)').matches) t.showPicker(); } catch (x) { } }
      return;
    }
    if (a === 'row') { var id = b.getAttribute('data-id'); st.edit = st.edit === id ? '' : id; st.pick = ''; st.exact = ''; st.draft = ''; st.sure = false; say(''); paint(); var f = el.querySelector('.md-form'); if (f && st.edit) try { f.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (x) { } return; }
    if (a === 'gap') { gapTap(); return; }
    if (a === 'cancel') { st.edit = ''; st.pick = ''; st.exact = ''; st.draft = ''; st.sure = false; say(''); paint(); return; }
    if (a === 'del') {
      if (!st.sure) { st.sure = true; b.textContent = T.delSure; return; }
      var ed = find(st.edit), B = bridge(), ok = false;
      try { ok = !!(ed && B && B.deleteMeal(ed.id || ed.eventId)); } catch (x) { ok = false; }
      st.sure = false;
      if (!ok) { say(T.fail, true); return; }
      st.edit = ''; st.pick = ''; st.exact = ''; st.draft = '';
      say(fill(T.deleted, { m: ed.t || ed.n || '' })); paint();
    }
  }
  function open(o) {
    if (!bridge()) return false;
    L = lang(); T = ALL[L];
    st = { back: o && o.yesterday ? 1 : 0, pick: '', exact: '', edit: '', say: '', bad: false, sure: false, draft: '' };
    ensureDesign(function () { if (!W.LowiDesign) return; if (el) { el.remove(); el = null; } mount(); paint(); });
    return true;
  }
  function close() { if (el) { el.remove(); el = null; col = null; } try { W.dispatchEvent(new CustomEvent('lowi:state', { detail: { mealDay: 'closed' } })); } catch (e) { } return true; }
  /* any element with data-md-open opens the page; a sheet it sits in closes first */
  D.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('[data-md-open]') : null; if (!b) return;
    e.preventDefault(); e.stopPropagation();
    var ov = b.closest('.r2-ov'), x = ov && ov.querySelector('[data-r2="close"]');
    if (!open({ yesterday: b.getAttribute('data-md-open') === 'yesterday' })) return;
    if (x) setTimeout(function () { try { x.click(); } catch (er) { } }, 0);
  }, true);
  /* the button other screens show: one big row */
  function buttonHTML() { var l = lang(), t = ALL[l]; return '<button type="button" class="md-open" data-md-open data-noi18n><span class="md-open-t"><b>' + esc(t.open) + '</b><small>' + esc(t.openS) + '</small></span><span class="md-open-a" aria-hidden="true">›</span></button>'; }
  W.LowiMealDay = Object.assign({ open: open, close: close, isOpen: function () { return !!el; }, buttonHTML: buttonHTML }, core);
})(typeof window !== 'undefined' ? window : globalThis);
